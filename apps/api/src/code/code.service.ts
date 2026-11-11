import { InjectQueue } from '@nestjs/bullmq';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AttemptStatus, CodeRunMode, JudgeStatus, Role, SubmissionStatus } from '@prisma/client';
import { Queue } from 'bullmq';
import { ClassesService } from '../classes/classes.service';
import { JwtUser } from '../common/decorators/current-user.decorator';
import { applyLatePenalty, isLateSubmission, round2, weightedScore } from '../common/utils/score';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { AdjustScoreDto, RunCodeDto, UpsertCodeProblemDto } from './dto/code.dto';
import { Judge0Client } from './judge0.client';
import {
  DEFAULT_TEMPLATES,
  JUDGE0_LANGUAGE_IDS,
  mapJudge0Status,
  overallStatus,
} from './judge.util';

export const JUDGE_QUEUE = 'judge';

const studentSelect = { id: true, firstName: true, lastName: true, studentId: true, email: true };

@Injectable()
export class CodeService {
  constructor(
    private prisma: PrismaService,
    private classes: ClassesService,
    private notifications: NotificationsService,
    private rt: RealtimeGateway,
    private judge0: Judge0Client,
    @InjectQueue(JUDGE_QUEUE) private queue: Queue,
  ) {}

  // ---------- helpers ----------
  private async getProblemOrThrow(id: string) {
    const p = await this.prisma.codeProblem.findUnique({
      where: { id },
      include: {
        testCases: { orderBy: { order: 'asc' } },
        assignment: true,
        examQuestion: { include: { exam: { select: { id: true, classId: true } } } },
      },
    });
    if (!p) throw new NotFoundException('ไม่พบโจทย์');
    return p;
  }

  private classIdOf(p: {
    assignment: { classId: string } | null;
    examQuestion: { exam: { classId: string } } | null;
  }) {
    return p.assignment?.classId ?? p.examQuestion?.exam.classId;
  }

  private maxScoreOf(p: {
    assignment: { maxScore: number } | null;
    examQuestion: { points: number } | null;
  }) {
    return p.assignment?.maxScore ?? p.examQuestion?.points ?? 0;
  }

  /** หา attempt ที่กำลังทำอยู่ของนิสิต (สำหรับโจทย์ในข้อสอบ) */
  private async activeAttemptFor(examId: string, studentId: string) {
    return this.prisma.examAttempt.findFirst({
      where: { examId, studentId, status: AttemptStatus.IN_PROGRESS },
      orderBy: { attemptNo: 'desc' },
    });
  }

  // ---------- teacher: problem ----------
  async upsertForAssignment(assignmentId: string, user: JwtUser, dto: UpsertCodeProblemDto) {
    const a = await this.prisma.assignment.findUnique({ where: { id: assignmentId } });
    if (!a) throw new NotFoundException('ไม่พบงาน');
    await this.classes.assertOwner(a.classId, user);
    if (a.type !== 'CODE')
      await this.prisma.assignment.update({ where: { id: assignmentId }, data: { type: 'CODE' } });

    const existing = await this.prisma.codeProblem.findUnique({ where: { assignmentId } });
    const data = {
      statement: dto.statement,
      languages: dto.languages,
      timeLimitSec: dto.timeLimitSec ?? 2,
      memoryLimitMb: dto.memoryLimitMb ?? 128,
    };
    const problem = existing
      ? await this.prisma.codeProblem.update({ where: { id: existing.id }, data })
      : await this.prisma.codeProblem.create({ data: { ...data, assignmentId } });
    await this.replaceTestCases(problem.id, dto.testCases);
    return this.getProblemOrThrow(problem.id);
  }

  /** ใช้ร่วมกับ ExamsService เมื่อสร้างคำถามแบบ CODE */
  async upsertForQuestion(examQuestionId: string, dto: UpsertCodeProblemDto) {
    const existing = await this.prisma.codeProblem.findUnique({ where: { examQuestionId } });
    const data = {
      statement: dto.statement,
      languages: dto.languages,
      timeLimitSec: dto.timeLimitSec ?? 2,
      memoryLimitMb: dto.memoryLimitMb ?? 128,
    };
    const problem = existing
      ? await this.prisma.codeProblem.update({ where: { id: existing.id }, data })
      : await this.prisma.codeProblem.create({ data: { ...data, examQuestionId } });
    await this.replaceTestCases(problem.id, dto.testCases);
    return problem;
  }

  private async replaceTestCases(problemId: string, cases: UpsertCodeProblemDto['testCases']) {
    await this.prisma.$transaction([
      this.prisma.testCase.deleteMany({ where: { problemId } }),
      this.prisma.testCase.createMany({
        data: cases.map((c, i) => ({
          problemId,
          input: c.input,
          expectedOutput: c.expectedOutput,
          isSample: c.isSample ?? false,
          weight: c.weight ?? 1,
          order: c.order ?? i,
        })),
      }),
    ]);
  }

  async getProblem(id: string, user: JwtUser) {
    const p = await this.getProblemOrThrow(id);
    const classId = this.classIdOf(p);
    if (!classId) throw new NotFoundException('โจทย์ไม่ได้ผูกกับงานหรือข้อสอบ');
    const { isOwner } = await this.classes.assertMember(classId, user);
    const { assignment, examQuestion, ...rest } = p;
    return {
      ...rest,
      classId,
      maxScore: this.maxScoreOf(p),
      assignment: assignment
        ? {
            id: assignment.id,
            title: assignment.title,
            dueAt: assignment.dueAt,
            allowLate: assignment.allowLate,
            latePenaltyPct: assignment.latePenaltyPct,
            maxScore: assignment.maxScore,
          }
        : null,
      examQuestionId: examQuestion?.id ?? null,
      testCases: isOwner ? p.testCases : p.testCases.filter((t) => t.isSample),
      templates: DEFAULT_TEMPLATES,
    };
  }

  // ---------- student: run / submit ----------
  async enqueue(problemId: string, user: JwtUser, dto: RunCodeDto, mode: CodeRunMode) {
    if (user.role !== Role.STUDENT) throw new ForbiddenException('เฉพาะนิสิต');
    const p = await this.getProblemOrThrow(problemId);
    const classId = this.classIdOf(p);
    if (!classId) throw new NotFoundException('โจทย์ไม่ได้ผูกกับงานหรือข้อสอบ');
    await this.classes.assertMember(classId, user);
    if (!p.languages.includes(dto.language))
      throw new BadRequestException('ภาษานี้ไม่ได้รับอนุญาตในโจทย์นี้');

    if (p.assignment) {
      if (!p.assignment.published) throw new NotFoundException('ไม่พบงาน');
      if (mode === CodeRunMode.SUBMIT) {
        const existing = await this.prisma.submission.findUnique({
          where: { assignmentId_studentId: { assignmentId: p.assignment.id, studentId: user.id } },
        });
        const now = new Date();
        const pastDue = !!p.assignment.dueAt && now > p.assignment.dueAt;
        if (pastDue && !p.assignment.allowLate)
          throw new ForbiddenException('เลยกำหนดส่งและงานนี้ไม่รับงานส่งช้า');
        if (
          existing?.status === SubmissionStatus.GRADED &&
          existing.gradedAt &&
          existing.feedback
        ) {
          // อาจารย์ปรับคะแนน/ให้ feedback แล้ว → ไม่ให้ส่งทับ
          throw new ForbiddenException('งานนี้ถูกอาจารย์ตรวจแล้ว ส่งใหม่ไม่ได้');
        }
      }
    }
    if (p.examQuestion) {
      const attempt = await this.activeAttemptFor(p.examQuestion.exam.id, user.id);
      if (!attempt)
        throw new ForbiddenException('ไม่มีการสอบที่กำลังทำอยู่ (อาจถูกล็อกหรือส่งแล้ว)');
    }

    const sub = await this.prisma.codeSubmission.create({
      data: {
        problemId,
        studentId: user.id,
        mode,
        language: dto.language,
        sourceCode: dto.sourceCode,
        status: JudgeStatus.QUEUED,
        total: (mode === CodeRunMode.RUN ? p.testCases.filter((t) => t.isSample) : p.testCases)
          .length,
      },
    });
    await this.queue.add(
      'judge',
      { submissionId: sub.id },
      { attempts: 2, removeOnComplete: 100, removeOnFail: 100 },
    );
    return sub;
  }

  // ---------- worker ----------
  async process(submissionId: string) {
    const sub = await this.prisma.codeSubmission.findUnique({
      where: { id: submissionId },
      include: {
        problem: {
          include: {
            testCases: { orderBy: { order: 'asc' } },
            assignment: true,
            examQuestion: { include: { exam: true } },
          },
        },
      },
    });
    if (!sub) return;
    const p = sub.problem;
    const cases =
      sub.mode === CodeRunMode.RUN ? p.testCases.filter((t) => t.isSample) : p.testCases;
    await this.prisma.codeSubmission.update({
      where: { id: sub.id },
      data: { status: JudgeStatus.RUNNING },
    });

    let results: {
      testCaseId: string;
      status: JudgeStatus;
      stdout: string | null;
      stderr: string | null;
      timeSec: number | null;
      memoryKb: number | null;
      weight: number;
      isSample: boolean;
    }[] = [];
    let compileLog: string | null = null;
    try {
      const inputs = cases.map((c) => ({
        languageId: JUDGE0_LANGUAGE_IDS[sub.language],
        sourceCode: sub.sourceCode,
        stdin: c.input,
        expectedOutput: c.expectedOutput,
        cpuTimeLimitSec: p.timeLimitSec,
        memoryLimitKb: p.memoryLimitMb * 1024,
      }));
      const tokens = await this.judge0.submitBatch(inputs);
      const raw = await this.judge0.waitForBatch(tokens, inputs);
      results = raw.map((r, i) => {
        const c = cases[i];
        const status = mapJudge0Status({
          statusId: r.statusId,
          stdout: r.stdout,
          expectedOutput: c.expectedOutput,
          memoryKb: r.memoryKb,
          memoryLimitMb: p.memoryLimitMb,
        });
        if (status === JudgeStatus.COMPILE_ERROR && !compileLog)
          compileLog = r.compileOutput ?? r.message ?? null;
        const clip = (s: string | null) =>
          s == null ? null : s.length > 2000 ? s.slice(0, 2000) + '\n...[truncated]' : s;
        return {
          testCaseId: c.id,
          status,
          stdout: c.isSample || sub.mode === CodeRunMode.RUN ? clip(r.stdout) : null,
          stderr: clip(r.stderr ?? (status === JudgeStatus.RUNTIME_ERROR ? r.message : null)),
          timeSec: r.timeSec,
          memoryKb: r.memoryKb,
          weight: c.weight,
          isSample: c.isSample,
        };
      });
    } catch (e: any) {
      results = cases.map((c) => ({
        testCaseId: c.id,
        status: JudgeStatus.INTERNAL_ERROR,
        stdout: null,
        stderr: String(e?.message ?? e),
        timeSec: null,
        memoryKb: null,
        weight: c.weight,
        isSample: c.isSample,
      }));
    }

    const maxScore = this.maxScoreOf(p);
    const totalW = results.reduce((s, r) => s + r.weight, 0);
    const passedW = results
      .filter((r) => r.status === JudgeStatus.ACCEPTED)
      .reduce((s, r) => s + r.weight, 0);
    const score = sub.mode === CodeRunMode.SUBMIT ? weightedScore(maxScore, passedW, totalW) : null;
    const status = overallStatus(results);
    const passed = results.filter((r) => r.status === JudgeStatus.ACCEPTED).length;

    await this.prisma.$transaction([
      this.prisma.codeTestResult.deleteMany({ where: { submissionId: sub.id } }),
      this.prisma.codeTestResult.createMany({
        data: results.map(({ weight: _w, isSample: _s, ...r }) => ({ submissionId: sub.id, ...r })),
      }),
      this.prisma.codeSubmission.update({
        where: { id: sub.id },
        data: { status, score, passed, total: results.length, compileLog, finishedAt: new Date() },
      }),
    ]);

    if (sub.mode === CodeRunMode.SUBMIT && score != null) {
      await this.propagateScore(sub.id, sub.studentId, p, score, status);
    }

    const payload = await this.getSubmissionRaw(sub.id);
    this.rt.emitToUser(sub.studentId, 'code:result', payload);
    return payload;
  }

  /** นำคะแนนโค้ดไปใส่ Submission (งาน) หรือ ExamAnswer (ข้อสอบ) */
  private async propagateScore(
    codeSubmissionId: string,
    studentId: string,
    p: {
      assignment: {
        id: string;
        classId: string;
        title: string;
        dueAt: Date | null;
        latePenaltyPct: number;
        maxScore: number;
      } | null;
      examQuestion: { id: string; exam: { id: string } } | null;
    },
    score: number,
    status: JudgeStatus,
  ) {
    if (p.assignment) {
      const now = new Date();
      const isLate = isLateSubmission(now, p.assignment.dueAt);
      const finalScore = applyLatePenalty(score, isLate, p.assignment.latePenaltyPct);
      await this.prisma.submission.upsert({
        where: { assignmentId_studentId: { assignmentId: p.assignment.id, studentId } },
        create: {
          assignmentId: p.assignment.id,
          studentId,
          text: `code:${codeSubmissionId}`,
          fileIds: [],
          status: SubmissionStatus.GRADED,
          isLate,
          submittedAt: now,
          score,
          finalScore,
          gradedAt: now,
        },
        update: {
          text: `code:${codeSubmissionId}`,
          status: SubmissionStatus.GRADED,
          isLate,
          submittedAt: now,
          score,
          finalScore,
          gradedAt: now,
          returnedAt: null,
        },
      });
      await this.notifications.notify(
        studentId,
        'CODE_RESULT',
        'ผลตรวจโค้ด',
        `${p.assignment.title}: ${status} ได้ ${finalScore}/${p.assignment.maxScore}`,
        {
          assignmentId: p.assignment.id,
          codeSubmissionId,
        },
      );
    } else if (p.examQuestion) {
      const attempt = await this.activeAttemptFor(p.examQuestion.exam.id, studentId);
      if (attempt) {
        await this.prisma.examAnswer.upsert({
          where: { attemptId_questionId: { attemptId: attempt.id, questionId: p.examQuestion.id } },
          create: {
            attemptId: attempt.id,
            questionId: p.examQuestion.id,
            codeSubmissionId,
            score: round2(score),
            isCorrect: status === JudgeStatus.ACCEPTED,
          },
          update: {
            codeSubmissionId,
            score: round2(score),
            isCorrect: status === JudgeStatus.ACCEPTED,
          },
        });
      }
    }
  }

  // ---------- read ----------
  private getSubmissionRaw(id: string) {
    return this.prisma.codeSubmission.findUnique({
      where: { id },
      include: { results: true, student: { select: studentSelect } },
    });
  }

  async getSubmission(id: string, user: JwtUser) {
    const s = await this.prisma.codeSubmission.findUnique({
      where: { id },
      include: {
        results: true,
        student: { select: studentSelect },
        problem: { include: { assignment: true, examQuestion: { include: { exam: true } } } },
      },
    });
    if (!s) throw new NotFoundException('ไม่พบการส่ง');
    const classId = this.classIdOf(s.problem);
    const { isOwner } = await this.classes.assertMember(classId!, user);
    if (!isOwner && s.studentId !== user.id) throw new ForbiddenException();
    const rest: any = { ...s };
    delete rest.problem;
    return rest;
  }

  async listForTeacher(problemId: string, user: JwtUser, studentId?: string) {
    const p = await this.getProblemOrThrow(problemId);
    await this.classes.assertOwner(this.classIdOf(p)!, user);
    return this.prisma.codeSubmission.findMany({
      where: { problemId, ...(studentId ? { studentId } : {}) },
      orderBy: { createdAt: 'desc' },
      include: { student: { select: studentSelect }, results: true },
      take: 200,
    });
  }

  async listMine(problemId: string, user: JwtUser) {
    const p = await this.getProblemOrThrow(problemId);
    await this.classes.assertMember(this.classIdOf(p)!, user);
    return this.prisma.codeSubmission.findMany({
      where: { problemId, studentId: user.id },
      orderBy: { createdAt: 'desc' },
      include: { results: true },
      take: 50,
    });
  }

  async adjustScore(id: string, user: JwtUser, dto: AdjustScoreDto) {
    const s = await this.prisma.codeSubmission.findUnique({
      where: { id },
      include: {
        problem: { include: { assignment: true, examQuestion: { include: { exam: true } } } },
      },
    });
    if (!s) throw new NotFoundException('ไม่พบการส่ง');
    await this.classes.assertOwner(this.classIdOf(s.problem)!, user);
    const maxScore = this.maxScoreOf(s.problem);
    if (dto.score > maxScore) throw new BadRequestException(`คะแนนเต็ม ${maxScore}`);
    const updated = await this.prisma.codeSubmission.update({
      where: { id },
      data: { score: dto.score, teacherComment: dto.teacherComment ?? s.teacherComment },
    });
    if (s.problem.assignment) {
      const a = s.problem.assignment;
      const existing = await this.prisma.submission.findUnique({
        where: { assignmentId_studentId: { assignmentId: a.id, studentId: s.studentId } },
      });
      const isLate = existing?.isLate ?? false;
      await this.prisma.submission.upsert({
        where: { assignmentId_studentId: { assignmentId: a.id, studentId: s.studentId } },
        create: {
          assignmentId: a.id,
          studentId: s.studentId,
          text: `code:${id}`,
          fileIds: [],
          status: SubmissionStatus.GRADED,
          isLate,
          score: dto.score,
          finalScore: applyLatePenalty(dto.score, isLate, a.latePenaltyPct),
          feedback: dto.teacherComment,
          gradedAt: new Date(),
        },
        update: {
          status: SubmissionStatus.GRADED,
          score: dto.score,
          finalScore: applyLatePenalty(dto.score, isLate, a.latePenaltyPct),
          feedback: dto.teacherComment ?? existing?.feedback,
          gradedAt: new Date(),
        },
      });
    } else if (s.problem.examQuestion) {
      await this.prisma.examAnswer.updateMany({
        where: { codeSubmissionId: id },
        data: { score: dto.score, feedback: dto.teacherComment },
      });
    }
    return updated;
  }
}
