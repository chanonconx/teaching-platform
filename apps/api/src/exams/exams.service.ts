import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  AttemptStatus,
  MemberStatus,
  QuestionType,
  Role,
  TeacherDecision,
  ViolationType,
} from '@prisma/client';
import { ClassesService } from '../classes/classes.service';
import { CodeService } from '../code/code.service';
import { JwtUser } from '../common/decorators/current-user.decorator';
import { round2 } from '../common/utils/score';
import { seededShuffle, shuffle } from '../common/utils/shuffle';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import {
  AnswerDto,
  CreateExamDto,
  DecisionDto,
  GradeAnswerDto,
  SetQuestionsDto,
  UpdateExamDto,
} from './dto/exams.dto';
import { gradeAll } from './grading.util';

const studentSelect = { id: true, firstName: true, lastName: true, studentId: true, email: true };
const ACTIVE_STATUSES: AttemptStatus[] = [AttemptStatus.IN_PROGRESS, AttemptStatus.LOCKED];

@Injectable()
export class ExamsService {
  private readonly logger = new Logger(ExamsService.name);

  constructor(
    private prisma: PrismaService,
    private classes: ClassesService,
    private code: CodeService,
    private notifications: NotificationsService,
    private rt: RealtimeGateway,
  ) {}

  // ---------- helpers ----------
  async getExamOrThrow(id: string) {
    const e = await this.prisma.exam.findUnique({ where: { id } });
    if (!e) throw new NotFoundException('ไม่พบข้อสอบ');
    return e;
  }

  private questionInclude = {
    options: { orderBy: { order: 'asc' as const } },
    codeProblem: { include: { testCases: { orderBy: { order: 'asc' as const } } } },
  };

  private async fullQuestions(examId: string) {
    return this.prisma.examQuestion.findMany({
      where: { examId },
      orderBy: { order: 'asc' },
      include: this.questionInclude,
    });
  }

  private totalPoints(qs: { points: number }[]) {
    return round2(qs.reduce((s, q) => s + q.points, 0));
  }

  private toDate(v: string | null | undefined) {
    return v === undefined ? undefined : v ? new Date(v) : null;
  }

  // ---------- CRUD ----------
  async create(classId: string, user: JwtUser, dto: CreateExamDto) {
    await this.classes.assertOwner(classId, user);
    const { openAt, closeAt, ...rest } = dto;
    return this.prisma.exam.create({
      data: {
        classId,
        ...rest,
        openAt: this.toDate(openAt) ?? null,
        closeAt: this.toDate(closeAt) ?? null,
      },
    });
  }

  async list(classId: string, user: JwtUser) {
    const { isOwner } = await this.classes.assertMember(classId, user);
    if (isOwner) {
      const rows = await this.prisma.exam.findMany({
        where: { classId },
        orderBy: { createdAt: 'desc' },
        include: {
          _count: { select: { questions: true, attempts: true } },
          questions: { select: { points: true } },
        },
      });
      return rows.map(({ questions, ...e }) => ({
        ...e,
        totalPoints: this.totalPoints(questions),
      }));
    }
    const rows = await this.prisma.exam.findMany({
      where: { classId, published: true },
      orderBy: { createdAt: 'desc' },
      include: {
        _count: { select: { questions: true } },
        questions: { select: { points: true } },
        attempts: { where: { studentId: user.id }, orderBy: { attemptNo: 'desc' }, take: 1 },
      },
    });
    return rows.map(({ questions, attempts, ...e }) => ({
      ...e,
      totalPoints: this.totalPoints(questions),
      myAttempt: attempts[0] ?? null,
    }));
  }

  async get(id: string, user: JwtUser) {
    const e = await this.getExamOrThrow(id);
    const { isOwner } = await this.classes.assertMember(e.classId, user);
    const questions = await this.fullQuestions(id);
    if (isOwner) {
      const attemptsCount = await this.prisma.examAttempt.count({ where: { examId: id } });
      return {
        ...e,
        questions,
        totalPoints: this.totalPoints(questions),
        _count: { questions: questions.length, attempts: attemptsCount },
      };
    }
    if (!e.published) throw new NotFoundException('ไม่พบข้อสอบ');
    const myAttempt = await this.prisma.examAttempt.findFirst({
      where: { examId: id, studentId: user.id },
      orderBy: { attemptNo: 'desc' },
    });
    return {
      ...e,
      totalPoints: this.totalPoints(questions),
      _count: { questions: questions.length },
      questionTypes: questions.map((q) => q.type),
      myAttempt,
    };
  }

  async update(id: string, user: JwtUser, dto: UpdateExamDto) {
    const e = await this.getExamOrThrow(id);
    await this.classes.assertOwner(e.classId, user);
    const { openAt, closeAt, ...rest } = dto;
    return this.prisma.exam.update({
      where: { id },
      data: { ...rest, openAt: this.toDate(openAt), closeAt: this.toDate(closeAt) },
    });
  }

  async remove(id: string, user: JwtUser) {
    const e = await this.getExamOrThrow(id);
    await this.classes.assertOwner(e.classId, user);
    await this.prisma.exam.delete({ where: { id } });
    return { ok: true };
  }

  /** แทนที่ชุดคำถามทั้งหมด (ห้ามถ้ามี attempt แล้ว) */
  async setQuestions(id: string, user: JwtUser, dto: SetQuestionsDto) {
    const e = await this.getExamOrThrow(id);
    await this.classes.assertOwner(e.classId, user);
    const attempts = await this.prisma.examAttempt.count({ where: { examId: id } });
    if (attempts > 0) throw new BadRequestException('มีนิสิตเริ่มสอบแล้ว ไม่สามารถแก้ไขคำถามได้');

    for (const q of dto.questions) {
      if (
        (q.type === QuestionType.MULTIPLE_CHOICE || q.type === QuestionType.TRUE_FALSE) &&
        !(q.options ?? []).some((o) => o.isCorrect)
      ) {
        throw new BadRequestException(
          `ข้อ "${q.prompt.slice(0, 30)}" ต้องมีเฉลยอย่างน้อย 1 ตัวเลือก`,
        );
      }
      if (q.type === QuestionType.FILL_BLANK && !(q.acceptedAnswers ?? []).some((a) => a.trim())) {
        throw new BadRequestException(
          `ข้อ "${q.prompt.slice(0, 30)}" ต้องมีคำตอบที่ยอมรับอย่างน้อย 1 ค่า`,
        );
      }
      if (q.type === QuestionType.CODE && !q.codeProblem) {
        throw new BadRequestException(
          `ข้อ "${q.prompt.slice(0, 30)}" ต้องมีโจทย์โค้ดและ test case`,
        );
      }
    }

    await this.prisma.examQuestion.deleteMany({ where: { examId: id } });
    for (let i = 0; i < dto.questions.length; i++) {
      const q = dto.questions[i];
      const created = await this.prisma.examQuestion.create({
        data: {
          examId: id,
          type: q.type,
          order: q.order ?? i,
          prompt: q.prompt,
          points: q.points ?? 1,
          acceptedAnswers: (q.acceptedAnswers ?? []).filter((a) => a.trim()),
          options:
            q.type === QuestionType.TRUE_FALSE && !q.options?.length
              ? {
                  create: [
                    { text: 'ถูก', isCorrect: true, order: 0 },
                    { text: 'ผิด', isCorrect: false, order: 1 },
                  ],
                }
              : {
                  create: (q.options ?? []).map((o, j) => ({
                    text: o.text,
                    isCorrect: o.isCorrect ?? false,
                    order: o.order ?? j,
                  })),
                },
        },
      });
      if (q.type === QuestionType.CODE && q.codeProblem) {
        await this.code.upsertForQuestion(created.id, q.codeProblem);
      }
    }
    return this.fullQuestions(id);
  }

  // ---------- attempts (student) ----------
  private isOpen(
    e: { published: boolean; openAt: Date | null; closeAt: Date | null },
    now = new Date(),
  ) {
    return e.published && (!e.openAt || now >= e.openAt) && (!e.closeAt || now < e.closeAt);
  }

  private computeDeadline(
    e: { durationMin: number | null; closeAt: Date | null },
    startedAt: Date,
  ) {
    const byDuration = e.durationMin
      ? new Date(startedAt.getTime() + e.durationMin * 60_000)
      : null;
    if (byDuration && e.closeAt)
      return new Date(Math.min(byDuration.getTime(), e.closeAt.getTime()));
    return byDuration ?? e.closeAt;
  }

  async startAttempt(examId: string, user: JwtUser) {
    if (user.role !== Role.STUDENT) throw new ForbiddenException('เฉพาะนิสิต');
    const e = await this.getExamOrThrow(examId);
    await this.classes.assertMember(e.classId, user);
    if (!this.isOpen(e)) throw new ForbiddenException('ข้อสอบยังไม่เปิดหรือปิดแล้ว');

    const latest = await this.prisma.examAttempt.findFirst({
      where: { examId, studentId: user.id },
      orderBy: { attemptNo: 'desc' },
    });
    if (latest && ACTIVE_STATUSES.includes(latest.status)) return latest;
    if (latest) throw new ForbiddenException('คุณส่งข้อสอบนี้แล้ว');

    return this.createAttempt(e, user.id, 1);
  }

  private async createAttempt(
    e: { id: string; shuffleQuestions: boolean; durationMin: number | null; closeAt: Date | null },
    studentId: string,
    attemptNo: number,
  ) {
    const qs = await this.prisma.examQuestion.findMany({
      where: { examId: e.id },
      orderBy: { order: 'asc' },
      select: { id: true },
    });
    const ids = qs.map((q) => q.id);
    const startedAt = new Date();
    return this.prisma.examAttempt.create({
      data: {
        examId: e.id,
        studentId,
        attemptNo,
        status: AttemptStatus.IN_PROGRESS,
        questionOrder: e.shuffleQuestions ? shuffle(ids) : ids,
        startedAt,
        deadlineAt: this.computeDeadline(e, startedAt),
        lastHeartbeat: startedAt,
      },
    });
  }

  private async getAttemptOrThrow(id: string) {
    const a = await this.prisma.examAttempt.findUnique({
      where: { id },
      include: {
        exam: true,
        answers: true,
        violations: { orderBy: { occurredAt: 'asc' } },
        student: { select: studentSelect },
      },
    });
    if (!a) throw new NotFoundException('ไม่พบการสอบ');
    return a;
  }

  /** ตรวจสิทธิ์: นิสิตเจ้าของ attempt หรืออาจารย์เจ้าของชั้น */
  private async assertAttemptAccess(attemptId: string, user: JwtUser) {
    const a = await this.getAttemptOrThrow(attemptId);
    const isOwner =
      (await this.prisma.class.findFirst({
        where: { id: a.exam.classId, ownerId: user.id },
        select: { id: true },
      })) != null;
    if (!isOwner && a.studentId !== user.id) throw new ForbiddenException();
    return { attempt: a, isOwner };
  }

  async getAttempt(attemptId: string, user: JwtUser) {
    const { attempt: a, isOwner } = await this.assertAttemptAccess(attemptId, user);
    const questions = await this.fullQuestions(a.examId);
    const byId = new Map(questions.map((q) => [q.id, q]));
    const ordered = a.questionOrder.map((id) => byId.get(id)).filter(Boolean) as typeof questions;
    const finished = !ACTIVE_STATUSES.includes(a.status);
    const reveal = isOwner || (finished && a.exam.showResult);

    const qs = ordered.map((q) => {
      let options = q.options.map((o) => ({
        id: o.id,
        text: o.text,
        order: o.order,
        ...(reveal ? { isCorrect: o.isCorrect } : {}),
      }));
      if (a.exam.shuffleOptions && !isOwner) options = seededShuffle(options, `${a.id}:${q.id}`);
      const codeProblem = q.codeProblem
        ? {
            ...q.codeProblem,
            testCases: isOwner
              ? q.codeProblem.testCases
              : q.codeProblem.testCases.filter((t) => t.isSample),
          }
        : null;
      return {
        id: q.id,
        type: q.type,
        order: q.order,
        prompt: q.prompt,
        points: q.points,
        options,
        ...(reveal ? { acceptedAnswers: q.acceptedAnswers } : {}),
        codeProblem,
      };
    });

    const answers = a.answers.map((ans) =>
      reveal
        ? ans
        : {
            questionId: ans.questionId,
            optionId: ans.optionId,
            text: ans.text,
            codeSubmissionId: ans.codeSubmissionId,
          },
    );
    const remainingSec =
      a.deadlineAt && ACTIVE_STATUSES.includes(a.status)
        ? Math.max(0, Math.floor((a.deadlineAt.getTime() - Date.now()) / 1000))
        : null;

    return {
      ...a,
      answers,
      violations: isOwner || finished ? a.violations : [],
      violationCount: a.violations.length,
      questions: qs,
      totalPoints: this.totalPoints(questions),
      remainingSec,
      exam: { ...a.exam },
    };
  }

  async saveAnswer(attemptId: string, questionId: string, user: JwtUser, dto: AnswerDto) {
    const a = await this.getAttemptOrThrow(attemptId);
    if (a.studentId !== user.id) throw new ForbiddenException();
    if (a.status === AttemptStatus.LOCKED)
      throw new ForbiddenException('การสอบถูกล็อก รออาจารย์ตัดสินใจ');
    if (a.status !== AttemptStatus.IN_PROGRESS) throw new ForbiddenException('การสอบสิ้นสุดแล้ว');
    if (a.deadlineAt && new Date() > a.deadlineAt) {
      await this.submit(attemptId, user, true);
      throw new ForbiddenException('หมดเวลาสอบ ระบบส่งข้อสอบให้อัตโนมัติแล้ว');
    }
    if (!a.questionOrder.includes(questionId)) throw new BadRequestException('ไม่พบข้อนี้ในการสอบ');
    const q = await this.prisma.examQuestion.findUnique({ where: { id: questionId } });
    if (q?.type === QuestionType.CODE)
      throw new BadRequestException('ข้อเขียนโปรแกรมต้องส่งผ่าน endpoint ของโค้ด');
    return this.prisma.examAnswer.upsert({
      where: { attemptId_questionId: { attemptId, questionId } },
      create: { attemptId, questionId, optionId: dto.optionId ?? null, text: dto.text ?? null },
      update: { optionId: dto.optionId ?? null, text: dto.text ?? null },
    });
  }

  async submit(attemptId: string, user: JwtUser | null, auto = false) {
    const a = await this.getAttemptOrThrow(attemptId);
    if (user && a.studentId !== user.id) throw new ForbiddenException();
    if (!auto && a.status === AttemptStatus.LOCKED)
      throw new ForbiddenException('การสอบถูกล็อก รออาจารย์ตัดสินใจ');
    if (!ACTIVE_STATUSES.includes(a.status)) return a;
    return this.finalize(attemptId, AttemptStatus.SUBMITTED);
  }

  /** ตรวจอัตโนมัติ + ปิด attempt ด้วยสถานะที่กำหนด (SUBMITTED หรือ CLOSED) */
  private async finalize(attemptId: string, endStatus: 'SUBMITTED' | 'CLOSED') {
    const a = await this.getAttemptOrThrow(attemptId);
    const questions = await this.fullQuestions(a.examId);
    const result = gradeAll(
      questions.map((q) => ({
        id: q.id,
        type: q.type,
        points: q.points,
        acceptedAnswers: q.acceptedAnswers,
        options: q.options,
      })),
      a.answers.map((x) => ({
        questionId: x.questionId,
        optionId: x.optionId,
        text: x.text,
        score: x.score,
      })),
    );
    await this.prisma.$transaction([
      ...result.graded.map((g) =>
        this.prisma.examAnswer.upsert({
          where: { attemptId_questionId: { attemptId, questionId: g.questionId } },
          create: { attemptId, questionId: g.questionId, isCorrect: g.isCorrect, score: g.score },
          update: { isCorrect: g.isCorrect, score: g.score },
        }),
      ),
      this.prisma.examAttempt.update({
        where: { id: attemptId },
        data: {
          status:
            endStatus === AttemptStatus.CLOSED
              ? AttemptStatus.CLOSED
              : result.pending
                ? AttemptStatus.SUBMITTED
                : AttemptStatus.GRADED,
          submittedAt: new Date(),
          autoScore: result.autoScore,
          manualScore: result.manualScore,
          totalScore: result.totalScore,
        },
      }),
    ]);
    const updated = await this.getAttemptOrThrow(attemptId);
    this.rt.emitToClassTeacher(a.exam.classId, 'teacher:exam-status', {
      attemptId,
      examId: a.examId,
      studentId: a.studentId,
      status: updated.status,
      totalScore: updated.totalScore,
    });
    this.rt.emitToUser(a.studentId, 'exam:finished', { attemptId, status: updated.status });
    return updated;
  }

  // ---------- anti-cheat ----------
  async heartbeat(attemptId: string, userId: string) {
    const a = await this.prisma.examAttempt.findUnique({
      where: { id: attemptId },
      select: {
        id: true,
        studentId: true,
        status: true,
        examId: true,
        exam: { select: { classId: true } },
      },
    });
    if (!a || a.studentId !== userId || !ACTIVE_STATUSES.includes(a.status)) return;
    const now = new Date();
    await this.prisma.examAttempt.update({
      where: { id: attemptId },
      data: { lastHeartbeat: now },
    });
    this.rt.emitToClassTeacher(a.exam.classId, 'teacher:exam-status', {
      attemptId,
      examId: a.examId,
      studentId: userId,
      status: a.status,
      lastHeartbeat: now,
    });
  }

  /** บันทึกการออกจากหน้าสอบ → ล็อก + แจ้งอาจารย์ */
  async recordViolation(attemptId: string, type: ViolationType, byUserId?: string) {
    const a = await this.getAttemptOrThrow(attemptId);
    if (byUserId && a.studentId !== byUserId) throw new ForbiddenException();
    if (!a.exam.antiCheat) return { ignored: true };
    if (!ACTIVE_STATUSES.includes(a.status)) return { ignored: true };

    // ถ้ามี violation ที่ยังไม่กลับ (returnedAt null) และเป็นประเภทเดียวกันใน 2 วิ → ไม่บันทึกซ้ำ (debounce ฝั่ง server)
    const open = a.violations.filter((v) => !v.returnedAt).at(-1);
    if (open && Date.now() - open.occurredAt.getTime() < 2000)
      return { ignored: true, violationId: open.id };

    const wasLocked = a.status === AttemptStatus.LOCKED;
    const v = await this.prisma.examViolation.create({ data: { attemptId, type } });
    if (!wasLocked) {
      await this.prisma.examAttempt.update({
        where: { id: attemptId },
        data: { status: AttemptStatus.LOCKED, lockedAt: new Date() },
      });
    }
    const count = a.violations.length + 1;
    const payload = {
      attemptId,
      examId: a.examId,
      examTitle: a.exam.title,
      classId: a.exam.classId,
      student: a.student,
      type,
      occurredAt: v.occurredAt,
      count,
      violationId: v.id,
    };
    // ส่งไป user room อย่างเดียว (socket ของนิสิตอยู่ทั้ง user room และ attempt room → กันส่งซ้ำ)
    this.rt.emitToUser(a.studentId, 'exam:locked', { attemptId, violationId: v.id, type });
    this.rt.emitToClassTeacher(a.exam.classId, 'teacher:exam-alert', payload);
    if (!wasLocked) {
      const c = await this.prisma.class.findUnique({
        where: { id: a.exam.classId },
        select: { ownerId: true },
      });
      if (c) {
        await this.notifications.notify(
          c.ownerId,
          'EXAM_VIOLATION',
          'นิสิตออกจากหน้าสอบ',
          `${a.student.firstName} ${a.student.lastName} ออกจากหน้าสอบ "${a.exam.title}" (ครั้งที่ ${count})`,
          { attemptId, examId: a.examId, classId: a.exam.classId },
        );
      }
    }
    return { violationId: v.id, locked: true };
  }

  async markReturned(attemptId: string, userId: string) {
    const a = await this.prisma.examAttempt.findUnique({
      where: { id: attemptId },
      select: { studentId: true, exam: { select: { classId: true } }, examId: true, status: true },
    });
    if (!a || a.studentId !== userId) return;
    const open = await this.prisma.examViolation.findFirst({
      where: { attemptId, returnedAt: null },
      orderBy: { occurredAt: 'desc' },
    });
    if (!open) return;
    const now = new Date();
    await this.prisma.examViolation.update({
      where: { id: open.id },
      data: {
        returnedAt: now,
        durationSec: Math.max(0, Math.round((now.getTime() - open.occurredAt.getTime()) / 1000)),
      },
    });
    this.rt.emitToClassTeacher(a.exam.classId, 'teacher:exam-status', {
      attemptId,
      examId: a.examId,
      studentId: userId,
      status: a.status,
      returned: true,
    });
  }

  async decide(attemptId: string, user: JwtUser, dto: DecisionDto) {
    const { attempt: a, isOwner } = await this.assertAttemptAccess(attemptId, user);
    if (!isOwner) throw new ForbiddenException();
    if (!ACTIVE_STATUSES.includes(a.status)) throw new BadRequestException('การสอบนี้สิ้นสุดแล้ว');

    const latest = a.violations.at(-1);
    if (latest) {
      await this.prisma.examViolation.update({
        where: { id: latest.id },
        data: {
          decision: dto.decision,
          decidedAt: new Date(),
          decidedById: user.id,
          note: dto.note ?? null,
        },
      });
    }

    let newAttemptId: string | undefined;
    if (dto.decision === TeacherDecision.RESUME) {
      await this.prisma.examAttempt.update({
        where: { id: attemptId },
        data: { status: AttemptStatus.IN_PROGRESS, lockedAt: null, lastHeartbeat: new Date() },
      });
    } else if (dto.decision === TeacherDecision.RESTART) {
      await this.prisma.examAttempt.update({
        where: { id: attemptId },
        data: { status: AttemptStatus.CLOSED, submittedAt: new Date() },
      });
      const fresh = await this.createAttempt(a.exam, a.studentId, a.attemptNo + 1);
      newAttemptId = fresh.id;
    } else {
      await this.finalize(attemptId, AttemptStatus.CLOSED);
    }

    const payload = { attemptId, decision: dto.decision, note: dto.note ?? null, newAttemptId };
    this.rt.emitToUser(a.studentId, 'exam:decision', payload);
    const updated = await this.prisma.examAttempt.findUnique({ where: { id: attemptId } });
    this.rt.emitToClassTeacher(a.exam.classId, 'teacher:exam-status', {
      attemptId,
      examId: a.examId,
      studentId: a.studentId,
      status: updated?.status,
      newAttemptId,
    });
    const label = {
      RESUME: 'ให้สอบต่อจากจุดเดิม',
      RESTART: 'ให้เริ่มสอบใหม่ทั้งหมด',
      CLOSE: 'ปิดการสอบของคุณ',
    }[dto.decision];
    await this.notifications.notify(
      a.studentId,
      'EXAM_DECISION',
      'อาจารย์ตัดสินใจแล้ว',
      `${a.exam.title}: ${label}${dto.note ? ` — ${dto.note}` : ''}`,
      payload,
    );
    return { attempt: updated, newAttemptId };
  }

  // ---------- teacher views ----------
  async listAttempts(examId: string, user: JwtUser) {
    const e = await this.getExamOrThrow(examId);
    await this.classes.assertOwner(e.classId, user);
    const [members, attempts, questions] = await Promise.all([
      this.prisma.classMember.findMany({
        where: { classId: e.classId, status: MemberStatus.ACTIVE },
        include: { user: { select: studentSelect } },
        orderBy: { user: { studentId: 'asc' } },
      }),
      this.prisma.examAttempt.findMany({
        where: { examId },
        orderBy: { attemptNo: 'desc' },
        include: {
          _count: { select: { violations: true } },
          violations: { where: { returnedAt: null }, select: { id: true } },
        },
      }),
      this.prisma.examQuestion.findMany({ where: { examId }, select: { points: true } }),
    ]);
    const byStudent = new Map<string, typeof attempts>();
    for (const at of attempts) {
      if (!byStudent.has(at.studentId)) byStudent.set(at.studentId, []);
      byStudent.get(at.studentId)!.push(at);
    }
    return {
      exam: { ...e, totalPoints: this.totalPoints(questions) },
      rows: members.map((m) => {
        const list = byStudent.get(m.userId) ?? [];
        const latest = list[0] ?? null;
        return {
          student: m.user,
          attempt: latest
            ? {
                ...latest,
                violationCount: list.reduce((s, x) => s + x._count.violations, 0),
                awayNow: latest.violations.length > 0,
              }
            : null,
          attemptCount: list.length,
        };
      }),
    };
  }

  async listViolations(attemptId: string, user: JwtUser) {
    const { attempt: a, isOwner } = await this.assertAttemptAccess(attemptId, user);
    if (!isOwner) throw new ForbiddenException();
    return a.violations;
  }

  async gradeAnswer(attemptId: string, questionId: string, user: JwtUser, dto: GradeAnswerDto) {
    const { attempt: a, isOwner } = await this.assertAttemptAccess(attemptId, user);
    if (!isOwner) throw new ForbiddenException();
    const q = await this.prisma.examQuestion.findUnique({ where: { id: questionId } });
    if (!q || q.examId !== a.examId) throw new NotFoundException('ไม่พบข้อ');
    if (dto.score > q.points) throw new BadRequestException(`คะแนนเต็ม ${q.points}`);
    await this.prisma.examAnswer.upsert({
      where: { attemptId_questionId: { attemptId, questionId } },
      create: {
        attemptId,
        questionId,
        score: dto.score,
        feedback: dto.feedback,
        isCorrect: dto.score >= q.points,
      },
      update: { score: dto.score, feedback: dto.feedback, isCorrect: dto.score >= q.points },
    });
    return this.recomputeTotals(attemptId);
  }

  private async recomputeTotals(attemptId: string) {
    const a = await this.getAttemptOrThrow(attemptId);
    const questions = await this.fullQuestions(a.examId);
    const result = gradeAll(
      questions.map((q) => ({
        id: q.id,
        type: q.type,
        points: q.points,
        acceptedAnswers: q.acceptedAnswers,
        options: q.options,
      })),
      a.answers.map((x) => ({
        questionId: x.questionId,
        optionId: x.optionId,
        text: x.text,
        score: x.score,
      })),
    );
    const finished = !ACTIVE_STATUSES.includes(a.status);
    return this.prisma.examAttempt.update({
      where: { id: attemptId },
      data: {
        autoScore: result.autoScore,
        manualScore: result.manualScore,
        totalScore: result.totalScore,
        ...(finished && a.status !== AttemptStatus.CLOSED
          ? { status: result.pending ? AttemptStatus.SUBMITTED : AttemptStatus.GRADED }
          : {}),
      },
    });
  }

  // ---------- cron jobs ----------
  /** ทุก 5 วิ: heartbeat ขาด → HEARTBEAT_LOST (เฉพาะ IN_PROGRESS + antiCheat) */
  async watchdog() {
    const now = Date.now();
    const candidates = await this.prisma.examAttempt.findMany({
      where: { status: AttemptStatus.IN_PROGRESS, exam: { antiCheat: true } },
      select: {
        id: true,
        lastHeartbeat: true,
        startedAt: true,
        exam: { select: { heartbeatGraceSec: true } },
      },
    });
    for (const a of candidates) {
      const last = (a.lastHeartbeat ?? a.startedAt).getTime();
      if (now - last > a.exam.heartbeatGraceSec * 1000) {
        try {
          await this.recordViolation(a.id, ViolationType.HEARTBEAT_LOST);
        } catch (e: any) {
          this.logger.warn(`watchdog ${a.id}: ${e?.message}`);
        }
      }
    }
  }

  /** ทุก 30 วิ: เลย deadline → auto submit (รวม LOCKED ด้วย) */
  async autoSubmitExpired() {
    const expired = await this.prisma.examAttempt.findMany({
      where: { status: { in: ACTIVE_STATUSES }, deadlineAt: { lt: new Date() } },
      select: { id: true },
    });
    for (const a of expired) {
      try {
        await this.finalize(a.id, AttemptStatus.SUBMITTED);
      } catch (e: any) {
        this.logger.warn(`autoSubmit ${a.id}: ${e?.message}`);
      }
    }
  }
}
