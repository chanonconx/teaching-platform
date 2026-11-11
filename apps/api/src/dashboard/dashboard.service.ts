import { Injectable } from '@nestjs/common';
import { AttemptStatus, MemberStatus, SubmissionStatus } from '@prisma/client';
import * as ExcelJS from 'exceljs';
import { ClassesService } from '../classes/classes.service';
import { JwtUser } from '../common/decorators/current-user.decorator';
import { DISTRIBUTION_BUCKETS, distributionBucket, round2 } from '../common/utils/score';
import { PrismaService } from '../prisma/prisma.service';

const studentSelect = { id: true, firstName: true, lastName: true, studentId: true, email: true };

export interface MatrixCell {
  status: SubmissionStatus;
  finalScore: number | null;
  isLate?: boolean;
  submissionId?: string;
}

@Injectable()
export class DashboardService {
  constructor(
    private prisma: PrismaService,
    private classes: ClassesService,
  ) {}

  /** รวบรวมข้อมูลดิบของชั้นเรียน (ใช้ทั้ง overview และ export) */
  private async collect(classId: string) {
    const [members, assignments, exams, videos] = await Promise.all([
      this.prisma.classMember.findMany({
        where: { classId, status: MemberStatus.ACTIVE },
        include: { user: { select: studentSelect } },
        orderBy: { user: { studentId: 'asc' } },
      }),
      this.prisma.assignment.findMany({
        where: { classId, published: true },
        orderBy: [{ dueAt: 'asc' }, { createdAt: 'asc' }],
        include: { submissions: true },
      }),
      this.prisma.exam.findMany({
        where: { classId, published: true },
        orderBy: { createdAt: 'asc' },
        include: {
          questions: { select: { points: true } },
          attempts: { where: { status: { in: [AttemptStatus.SUBMITTED, AttemptStatus.GRADED, AttemptStatus.CLOSED] } } },
        },
      }),
      this.prisma.video.findMany({
        where: { classId },
        orderBy: { order: 'asc' },
        include: { progress: true },
      }),
    ]);
    const students = members.map((m) => m.user);
    return { students, assignments, exams, videos };
  }

  computeStats(
    students: { id: string }[],
    assignments: { id: string; maxScore: number; submissions: { studentId: string; status: SubmissionStatus; finalScore: number | null }[] }[],
  ) {
    const matrix: Record<string, Record<string, MatrixCell>> = {};
    let graded = 0;
    let gradedSum = 0;
    let submitted = 0;
    const perStudentPct: number[] = [];
    const totalMax = assignments.reduce((s, a) => s + a.maxScore, 0);

    for (const st of students) {
      matrix[st.id] = {};
      let studentSum = 0;
      for (const a of assignments) {
        const s = a.submissions.find((x) => x.studentId === st.id);
        matrix[st.id][a.id] = s
          ? { status: s.status, finalScore: s.finalScore, isLate: (s as any).isLate, submissionId: (s as any).id }
          : { status: SubmissionStatus.NOT_SUBMITTED, finalScore: null };
        if (s && s.status !== SubmissionStatus.NOT_SUBMITTED) submitted++;
        if (s && s.status === SubmissionStatus.GRADED && s.finalScore != null) {
          graded++;
          gradedSum += s.finalScore;
          studentSum += s.finalScore;
        }
      }
      if (totalMax > 0) perStudentPct.push((studentSum / totalMax) * 100);
    }

    const distribution = DISTRIBUTION_BUCKETS.map((b) => ({ bucket: b, count: 0 }));
    for (const pct of perStudentPct) {
      const b = distributionBucket(pct);
      distribution.find((d) => d.bucket === b)!.count++;
    }
    const cells = students.length * assignments.length;
    return {
      matrix,
      stats: {
        avg: graded ? round2(gradedSum / graded) : null,
        avgPct: perStudentPct.length ? round2(perStudentPct.reduce((a, b) => a + b, 0) / perStudentPct.length) : null,
        submitRate: cells ? round2((submitted / cells) * 100) : 0,
        gradedCount: graded,
        submittedCount: submitted,
        totalCells: cells,
        distribution,
      },
    };
  }

  async overview(classId: string, user: JwtUser) {
    await this.classes.assertOwner(classId, user);
    const { students, assignments, exams, videos } = await this.collect(classId);
    const { matrix, stats } = this.computeStats(students, assignments);

    const examSummary = exams.map((e) => {
      const totalPoints = e.questions.reduce((s, q) => s + q.points, 0);
      const byStudent: Record<string, { status: AttemptStatus; totalScore: number | null }> = {};
      for (const at of e.attempts) {
        const prev = byStudent[at.studentId];
        if (!prev || (at.totalScore ?? -1) > (prev.totalScore ?? -1)) {
          byStudent[at.studentId] = { status: at.status, totalScore: at.totalScore };
        }
      }
      return { id: e.id, title: e.title, totalPoints, byStudent };
    });

    const videoSummary = videos.map((v) => ({
      id: v.id,
      title: v.title,
      byStudent: Object.fromEntries(
        v.progress.map((p) => [p.studentId, { watchedPct: p.watchedPct, completed: p.completed, maxPosition: p.maxPosition }]),
      ),
    }));

    return {
      students,
      assignments: assignments.map(({ submissions: _s, ...a }) => a),
      matrix,
      stats,
      exams: examSummary,
      videos: videoSummary,
    };
  }

  async student(classId: string, studentId: string, user: JwtUser) {
    await this.classes.assertOwner(classId, user);
    return this.studentDetail(classId, studentId);
  }

  async me(classId: string, user: JwtUser) {
    await this.classes.assertMember(classId, user);
    return this.studentDetail(classId, user.id);
  }

  private async studentDetail(classId: string, studentId: string) {
    const [student, assignments, exams, videos] = await Promise.all([
      this.prisma.user.findUnique({ where: { id: studentId }, select: studentSelect }),
      this.prisma.assignment.findMany({
        where: { classId, published: true },
        orderBy: [{ dueAt: 'asc' }, { createdAt: 'asc' }],
        include: { submissions: { where: { studentId } } },
      }),
      this.prisma.exam.findMany({
        where: { classId, published: true },
        orderBy: { createdAt: 'asc' },
        include: {
          questions: { select: { points: true } },
          attempts: {
            where: { studentId },
            orderBy: { attemptNo: 'desc' },
            include: { violations: { orderBy: { occurredAt: 'asc' } } },
          },
        },
      }),
      this.prisma.video.findMany({
        where: { classId },
        orderBy: { order: 'asc' },
        include: { progress: { where: { studentId } } },
      }),
    ]);

    const assignmentRows = assignments.map(({ submissions, ...a }) => ({
      assignment: a,
      submission: submissions[0] ?? { status: SubmissionStatus.NOT_SUBMITTED, finalScore: null },
    }));
    const totalMax = assignments.reduce((s, a) => s + a.maxScore, 0);
    const totalScore = assignmentRows.reduce((s, r) => s + (r.submission.finalScore ?? 0), 0);
    const missing = assignmentRows.filter((r) => r.submission.status === SubmissionStatus.NOT_SUBMITTED).length;

    const examRows = exams.map(({ attempts, questions, ...e }) => ({
      exam: { ...e, totalPoints: questions.reduce((s, q) => s + q.points, 0) },
      attempts,
      violationCount: attempts.reduce((s, a) => s + a.violations.length, 0),
      violationSeconds: attempts.reduce((s, a) => s + a.violations.reduce((x, v) => x + (v.durationSec ?? 0), 0), 0),
    }));

    const videoRows = videos.map(({ progress, ...v }) => ({ video: v, progress: progress[0] ?? null }));
    const avgWatched = videoRows.length
      ? round2(videoRows.reduce((s, r) => s + (r.progress?.watchedPct ?? 0), 0) / videoRows.length)
      : 0;

    return {
      student,
      assignments: assignmentRows,
      summary: { totalScore: round2(totalScore), totalMax, missing, submitted: assignmentRows.length - missing, avgWatched },
      exams: examRows,
      videos: videoRows,
    };
  }

  async exportXlsx(classId: string, user: JwtUser): Promise<Buffer> {
    const cls = await this.classes.assertOwner(classId, user);
    const { students, assignments, exams, videos } = await this.collect(classId);
    const wb = new ExcelJS.Workbook();
    wb.creator = 'Teaching Platform';

    const name = (s: { firstName: string; lastName: string }) => `${s.firstName} ${s.lastName}`;

    // ---- Assignments ----
    const ws1 = wb.addWorksheet('Assignments');
    ws1.addRow([`${cls.courseCode} ${cls.name} ภาค ${cls.semester}/${cls.academicYear}`]);
    ws1.addRow(['รหัสนิสิต', 'ชื่อ-นามสกุล', ...assignments.map((a) => `${a.title} (${a.maxScore})`), 'รวม', 'เต็ม']);
    const totalMax = assignments.reduce((s, a) => s + a.maxScore, 0);
    for (const st of students) {
      const scores = assignments.map((a) => {
        const s = a.submissions.find((x) => x.studentId === st.id);
        if (!s) return '-';
        if (s.status === SubmissionStatus.GRADED) return s.finalScore ?? 0;
        return s.status === SubmissionStatus.LATE ? 'ส่งช้า' : s.status === SubmissionStatus.RETURNED ? 'ส่งคืน' : 'ส่งแล้ว';
      });
      const sum = scores.reduce<number>((acc, v) => acc + (typeof v === 'number' ? v : 0), 0);
      ws1.addRow([st.studentId ?? '', name(st), ...scores, round2(sum), totalMax]);
    }

    // ---- Exams ----
    const ws2 = wb.addWorksheet('Exams');
    ws2.addRow(['รหัสนิสิต', 'ชื่อ-นามสกุล', ...exams.map((e) => `${e.title} (${e.questions.reduce((s, q) => s + q.points, 0)})`)]);
    for (const st of students) {
      ws2.addRow([
        st.studentId ?? '',
        name(st),
        ...exams.map((e) => {
          const ats = e.attempts.filter((a) => a.studentId === st.id);
          if (!ats.length) return '-';
          return Math.max(...ats.map((a) => a.totalScore ?? 0));
        }),
      ]);
    }

    // ---- Videos ----
    const ws3 = wb.addWorksheet('Videos');
    ws3.addRow(['รหัสนิสิต', 'ชื่อ-นามสกุล', ...videos.map((v) => `${v.title} (%)`)]);
    for (const st of students) {
      ws3.addRow([
        st.studentId ?? '',
        name(st),
        ...videos.map((v) => v.progress.find((p) => p.studentId === st.id)?.watchedPct ?? 0),
      ]);
    }

    for (const ws of [ws1, ws2, ws3]) {
      ws.columns.forEach((c) => (c.width = 18));
      ws.getRow(ws === ws1 ? 2 : 1).font = { bold: true };
    }
    return Buffer.from(await wb.xlsx.writeBuffer());
  }
}
