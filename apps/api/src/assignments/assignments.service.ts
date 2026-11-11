import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { MemberStatus, Role, SubmissionStatus } from '@prisma/client';
import { ClassesService } from '../classes/classes.service';
import { JwtUser } from '../common/decorators/current-user.decorator';
import {
  applyLatePenalty,
  canEditSubmission,
  isLateSubmission,
  statusOnSubmit,
} from '../common/utils/score';
import { FilesService } from '../files/files.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateAssignmentDto,
  GradeSubmissionDto,
  ReturnSubmissionDto,
  SubmitAssignmentDto,
  UpdateAssignmentDto,
} from './dto/assignments.dto';

const studentSelect = { id: true, firstName: true, lastName: true, studentId: true, email: true };

@Injectable()
export class AssignmentsService {
  constructor(
    private prisma: PrismaService,
    private classes: ClassesService,
    private files: FilesService,
    private notifications: NotificationsService,
  ) {}

  // ---------- helpers ----------
  async getAssignmentOrThrow(id: string) {
    const a = await this.prisma.assignment.findUnique({
      where: { id },
      include: { codeProblem: { include: { testCases: { orderBy: { order: 'asc' } } } } },
    });
    if (!a) throw new NotFoundException('ไม่พบงาน');
    return a;
  }

  private async withAttachments<T extends { attachmentIds: string[] }>(a: T) {
    return { ...a, attachments: await this.files.getMany(a.attachmentIds) };
  }

  private async withSubmissionFiles<T extends { fileIds: string[] } | null>(s: T) {
    if (!s) return s;
    return { ...s, files: await this.files.getMany(s.fileIds) };
  }

  /** นิสิตเห็นเฉพาะ test case ตัวอย่าง */
  private stripHiddenTests(a: any, isOwner: boolean) {
    if (isOwner || !a.codeProblem) return a;
    return {
      ...a,
      codeProblem: {
        ...a.codeProblem,
        testCases: a.codeProblem.testCases.filter((t: any) => t.isSample),
      },
    };
  }

  // ---------- CRUD ----------
  async create(classId: string, user: JwtUser, dto: CreateAssignmentDto) {
    const c = await this.classes.assertOwner(classId, user);
    const a = await this.prisma.assignment.create({
      data: {
        classId,
        title: dto.title,
        description: dto.description ?? '',
        type: dto.type ?? 'FILE',
        attachmentIds: dto.attachmentIds ?? [],
        maxScore: dto.maxScore ?? 10,
        dueAt: dto.dueAt ? new Date(dto.dueAt) : null,
        allowLate: dto.allowLate ?? true,
        latePenaltyPct: dto.latePenaltyPct ?? 0,
        published: dto.published ?? true,
      },
    });
    if (a.published) {
      const ids = await this.classes.activeStudentIds(classId);
      await this.notifications.notifyMany(
        ids,
        'NEW_ASSIGNMENT',
        'งานใหม่',
        `${c.name}: ${a.title}`,
        {
          classId,
          assignmentId: a.id,
        },
      );
    }
    return a;
  }

  async list(classId: string, user: JwtUser) {
    const { isOwner } = await this.classes.assertMember(classId, user);
    if (isOwner) {
      const rows = await this.prisma.assignment.findMany({
        where: { classId },
        orderBy: [{ dueAt: 'asc' }, { createdAt: 'desc' }],
        include: {
          _count: { select: { submissions: true } },
          codeProblem: { select: { id: true } },
        },
      });
      return rows;
    }
    const rows = await this.prisma.assignment.findMany({
      where: { classId, published: true },
      orderBy: [{ dueAt: 'asc' }, { createdAt: 'desc' }],
      include: {
        submissions: { where: { studentId: user.id } },
        codeProblem: { select: { id: true } },
      },
    });
    return rows.map(({ submissions, ...a }) => ({ ...a, mySubmission: submissions[0] ?? null }));
  }

  async get(id: string, user: JwtUser) {
    const a = await this.getAssignmentOrThrow(id);
    const { isOwner } = await this.classes.assertMember(a.classId, user);
    if (!isOwner && !a.published) throw new NotFoundException('ไม่พบงาน');
    const base = await this.withAttachments(this.stripHiddenTests(a, isOwner));
    if (isOwner) return base;
    const mine = await this.prisma.submission.findUnique({
      where: { assignmentId_studentId: { assignmentId: id, studentId: user.id } },
    });
    return { ...base, mySubmission: await this.withSubmissionFiles(mine) };
  }

  async update(id: string, user: JwtUser, dto: UpdateAssignmentDto) {
    const a = await this.getAssignmentOrThrow(id);
    await this.classes.assertOwner(a.classId, user);
    const { dueAt, ...rest } = dto;
    return this.prisma.assignment.update({
      where: { id },
      data: { ...rest, ...(dueAt !== undefined ? { dueAt: dueAt ? new Date(dueAt) : null } : {}) },
    });
  }

  async remove(id: string, user: JwtUser) {
    const a = await this.getAssignmentOrThrow(id);
    await this.classes.assertOwner(a.classId, user);
    await this.prisma.assignment.delete({ where: { id } });
    return { ok: true };
  }

  // ---------- student submission ----------
  async submit(id: string, user: JwtUser, dto: SubmitAssignmentDto) {
    if (user.role !== Role.STUDENT) throw new ForbiddenException('เฉพาะนิสิต');
    const a = await this.getAssignmentOrThrow(id);
    await this.classes.assertMember(a.classId, user);
    if (!a.published) throw new NotFoundException('ไม่พบงาน');
    if (a.type === 'CODE') throw new BadRequestException('งานนี้ต้องส่งผ่านหน้าโจทย์เขียนโปรแกรม');

    const existing = await this.prisma.submission.findUnique({
      where: { assignmentId_studentId: { assignmentId: id, studentId: user.id } },
    });
    const now = new Date();
    if (
      !canEditSubmission({
        status: existing?.status ?? null,
        now,
        dueAt: a.dueAt,
        allowLate: a.allowLate,
      })
    ) {
      if (existing?.status === SubmissionStatus.GRADED)
        throw new ForbiddenException('งานนี้ถูกตรวจแล้ว แก้ไขไม่ได้');
      throw new ForbiddenException('เลยกำหนดส่งและงานนี้ไม่รับงานส่งช้า');
    }
    const isLate = isLateSubmission(now, a.dueAt);
    const data = {
      text: dto.text ?? '',
      fileIds: dto.fileIds ?? [],
      status: statusOnSubmit(isLate),
      isLate,
      submittedAt: now,
      score: null,
      finalScore: null,
      gradedAt: null,
      returnedAt: null,
    };
    const s = await this.prisma.submission.upsert({
      where: { assignmentId_studentId: { assignmentId: id, studentId: user.id } },
      create: { assignmentId: id, studentId: user.id, ...data },
      update: data,
    });
    return this.withSubmissionFiles(s);
  }

  async mySubmission(id: string, user: JwtUser) {
    const a = await this.getAssignmentOrThrow(id);
    await this.classes.assertMember(a.classId, user);
    const s = await this.prisma.submission.findUnique({
      where: { assignmentId_studentId: { assignmentId: id, studentId: user.id } },
    });
    return this.withSubmissionFiles(s);
  }

  // ---------- teacher grading ----------
  async listSubmissions(id: string, user: JwtUser) {
    const a = await this.getAssignmentOrThrow(id);
    await this.classes.assertOwner(a.classId, user);
    const members = await this.prisma.classMember.findMany({
      where: { classId: a.classId, status: MemberStatus.ACTIVE },
      include: { user: { select: studentSelect } },
      orderBy: { user: { studentId: 'asc' } },
    });
    const subs = await this.prisma.submission.findMany({ where: { assignmentId: id } });
    const byStudent = new Map(subs.map((s) => [s.studentId, s]));
    const allFileIds = subs.flatMap((s) => s.fileIds);
    const files = await this.files.getMany(allFileIds);
    const fileMap = new Map(files.map((f) => [f.id, f]));

    return members.map((m) => {
      const s = byStudent.get(m.userId);
      return {
        student: m.user,
        submission: s
          ? { ...s, files: s.fileIds.map((fid) => fileMap.get(fid)).filter(Boolean) }
          : {
              assignmentId: id,
              studentId: m.userId,
              status: SubmissionStatus.NOT_SUBMITTED as SubmissionStatus,
            },
      };
    });
  }

  private async getSubmissionForOwner(submissionId: string, user: JwtUser) {
    const s = await this.prisma.submission.findUnique({
      where: { id: submissionId },
      include: { assignment: true },
    });
    if (!s) throw new NotFoundException('ไม่พบการส่งงาน');
    await this.classes.assertOwner(s.assignment.classId, user);
    return s;
  }

  async grade(submissionId: string, user: JwtUser, dto: GradeSubmissionDto) {
    const s = await this.getSubmissionForOwner(submissionId, user);
    if (dto.score > s.assignment.maxScore)
      throw new BadRequestException(`คะแนนเต็ม ${s.assignment.maxScore}`);
    const finalScore = applyLatePenalty(dto.score, s.isLate, s.assignment.latePenaltyPct);
    const updated = await this.prisma.submission.update({
      where: { id: submissionId },
      data: {
        score: dto.score,
        finalScore,
        feedback: dto.feedback ?? s.feedback,
        status: SubmissionStatus.GRADED,
        gradedAt: new Date(),
        returnedAt: null,
      },
    });
    await this.notifications.notify(
      s.studentId,
      'SUBMISSION_GRADED',
      'งานถูกตรวจแล้ว',
      `${s.assignment.title}: ได้ ${finalScore}/${s.assignment.maxScore} คะแนน`,
      { assignmentId: s.assignmentId, classId: s.assignment.classId },
    );
    return updated;
  }

  async returnSubmission(submissionId: string, user: JwtUser, dto: ReturnSubmissionDto) {
    const s = await this.getSubmissionForOwner(submissionId, user);
    const updated = await this.prisma.submission.update({
      where: { id: submissionId },
      data: {
        status: SubmissionStatus.RETURNED,
        returnedAt: new Date(),
        feedback: dto.feedback ?? s.feedback,
        score: null,
        finalScore: null,
        gradedAt: null,
      },
    });
    await this.notifications.notify(
      s.studentId,
      'SUBMISSION_RETURNED',
      'งานถูกส่งคืนให้แก้ไข',
      `${s.assignment.title}${dto.feedback ? `: ${dto.feedback}` : ''}`,
      { assignmentId: s.assignmentId, classId: s.assignment.classId },
    );
    return updated;
  }

  /** งานทั้งหมดของนิสิตหนึ่งคนในชั้น (มุมมอง "ตามนิสิต") */
  async byStudent(classId: string, studentId: string, user: JwtUser) {
    await this.classes.assertOwner(classId, user);
    const assignments = await this.prisma.assignment.findMany({
      where: { classId },
      orderBy: [{ dueAt: 'asc' }, { createdAt: 'desc' }],
      include: { submissions: { where: { studentId } } },
    });
    return assignments.map(({ submissions, ...a }) => ({
      assignment: a,
      submission: submissions[0] ?? {
        assignmentId: a.id,
        studentId,
        status: SubmissionStatus.NOT_SUBMITTED,
      },
    }));
  }
}
