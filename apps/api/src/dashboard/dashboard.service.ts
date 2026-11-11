import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { MemberStatus, SubmissionStatus } from '@prisma/client';
import * as ExcelJS from 'exceljs';
import { JwtUser } from '../common/decorators/current-user.decorator';
import {
  DISTRIBUTION_BUCKETS,
  distributionBucket,
  round2,
} from '../common/utils/score';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private prisma: PrismaService) {}

  private async assertOwner(classId: string, user: JwtUser) {
    const c = await this.prisma.class.findUnique({ where: { id: classId } });
    if (!c) throw new NotFoundException('ไม่พบชั้นเรียน');
    if (c.ownerId !== user.id) throw new ForbiddenException('ไม่มีสิทธิ์เข้าถึงข้อมูลชั้นเรียนนี้');
    return c;
  }

  private async assertMember(classId: string, user: JwtUser) {
    const c = await this.prisma.class.findUnique({ where: { id: classId } });
    if (!c) throw new NotFoundException('ไม่พบชั้นเรียน');
    if (c.ownerId === user.id) return { class: c, isOwner: true };

    const member = await this.prisma.classMember.findUnique({
      where: { classId_userId: { classId, userId: user.id } },
    });
    if (!member || member.status !== MemberStatus.ACTIVE) {
      throw new ForbiddenException('คุณไม่ได้เป็นสมาชิกในชั้นเรียนนี้');
    }
    return { class: c, isOwner: false };
  }

  async getDashboard(classId: string, user: JwtUser) {
    await this.assertOwner(classId, user);

    const students = await this.prisma.classMember.findMany({
      where: { classId, status: MemberStatus.ACTIVE },
      include: {
        user: {
          select: { id: true, firstName: true, lastName: true, email: true, studentId: true },
        },
      },
      orderBy: [{ user: { studentId: 'asc' } }, { user: { firstName: 'asc' } }],
    });

    const assignments = await this.prisma.assignment.findMany({
      where: { classId },
      orderBy: { createdAt: 'asc' },
      select: { id: true, title: true, maxScore: true, dueAt: true, published: true, type: true },
    });

    const submissions = await this.prisma.submission.findMany({
      where: { assignment: { classId } },
      select: {
        id: true,
        assignmentId: true,
        studentId: true,
        status: true,
        score: true,
        finalScore: true,
        isLate: true,
        submittedAt: true,
      },
    });

    // สร้าง Map สำหรับ matrix: studentId -> assignmentId -> submission
    const matrix: Record<string, Record<string, any>> = {};
    for (const m of students) {
      matrix[m.userId] = {};
      for (const a of assignments) {
        matrix[m.userId][a.id] = {
          status: SubmissionStatus.NOT_SUBMITTED,
          score: null,
          finalScore: null,
          isLate: false,
          submittedAt: null,
        };
      }
    }

    for (const sub of submissions) {
      if (matrix[sub.studentId] && matrix[sub.studentId][sub.assignmentId]) {
        matrix[sub.studentId][sub.assignmentId] = {
          id: sub.id,
          status: sub.status,
          score: sub.score,
          finalScore: sub.finalScore,
          isLate: sub.isLate,
          submittedAt: sub.submittedAt,
        };
      }
    }

    // คำนวณ Stats (กติกาข้อ 8.8)
    const gradedSubs = submissions.filter(
      (s) => s.status === SubmissionStatus.GRADED && s.finalScore !== null,
    );
    const avg =
      gradedSubs.length > 0
        ? round2(gradedSubs.reduce((acc, cur) => acc + (cur.finalScore ?? 0), 0) / gradedSubs.length)
        : 0;

    const submittedCount = submissions.filter(
      (s) => s.status !== SubmissionStatus.NOT_SUBMITTED,
    ).length;
    const totalPossibleSlots = students.length * assignments.length;
    const submitRate =
      totalPossibleSlots > 0 ? round2((submittedCount / totalPossibleSlots) * 100) : 0;

    // Distribution: สัดส่วนคะแนนรวมต่อนิสิตแต่ละคน
    const totalMaxScore = assignments.reduce((acc, a) => acc + a.maxScore, 0);
    const bucketCounts: Record<string, number> = {};
    DISTRIBUTION_BUCKETS.forEach((b) => (bucketCounts[b] = 0));

    for (const m of students) {
      let earned = 0;
      for (const a of assignments) {
        const cell = matrix[m.userId]?.[a.id];
        if (cell && cell.finalScore !== null) {
          earned += cell.finalScore;
        }
      }
      const pct = totalMaxScore > 0 ? (earned / totalMaxScore) * 100 : 0;
      const b = distributionBucket(pct);
      bucketCounts[b] = (bucketCounts[b] || 0) + 1;
    }

    const distribution = DISTRIBUTION_BUCKETS.map((bucket) => ({
      bucket,
      count: bucketCounts[bucket] || 0,
    }));

    return {
      students: students.map((s) => s.user),
      assignments,
      matrix,
      stats: {
        avg,
        submitRate,
        totalStudents: students.length,
        totalAssignments: assignments.length,
        distribution,
      },
    };
  }

  async getStudentDetail(classId: string, studentId: string, user: JwtUser) {
    await this.assertOwner(classId, user);

    const student = await this.prisma.user.findUnique({
      where: { id: studentId },
      select: { id: true, firstName: true, lastName: true, email: true, studentId: true },
    });
    if (!student) throw new NotFoundException('ไม่พบนิสิต');

    const assignments = await this.prisma.assignment.findMany({
      where: { classId },
      orderBy: { createdAt: 'asc' },
      include: {
        submissions: {
          where: { studentId },
        },
      },
    });

    const items = assignments.map((a) => {
      const sub = a.submissions[0] || null;
      return {
        assignmentId: a.id,
        title: a.title,
        maxScore: a.maxScore,
        dueAt: a.dueAt,
        type: a.type,
        submission: sub
          ? {
              id: sub.id,
              status: sub.status,
              score: sub.score,
              finalScore: sub.finalScore,
              isLate: sub.isLate,
              feedback: sub.feedback,
              submittedAt: sub.submittedAt,
              gradedAt: sub.gradedAt,
            }
          : {
              status: SubmissionStatus.NOT_SUBMITTED,
              score: null,
              finalScore: null,
              isLate: false,
              submittedAt: null,
            },
      };
    });

    const totalMax = assignments.reduce((acc, a) => acc + a.maxScore, 0);
    const totalEarned = items.reduce(
      (acc, cur) => acc + (cur.submission.finalScore ?? 0),
      0,
    );

    return {
      student,
      assignments: items,
      summary: {
        totalAssignments: assignments.length,
        submitted: items.filter((x) => x.submission.status !== SubmissionStatus.NOT_SUBMITTED).length,
        graded: items.filter((x) => x.submission.status === SubmissionStatus.GRADED).length,
        totalEarned: round2(totalEarned),
        totalMax: round2(totalMax),
        percentage: totalMax > 0 ? round2((totalEarned / totalMax) * 100) : 0,
      },
    };
  }

  async getMyProgress(classId: string, user: JwtUser) {
    const { class: c } = await this.assertMember(classId, user);

    const assignments = await this.prisma.assignment.findMany({
      where: { classId, published: true },
      orderBy: { createdAt: 'asc' },
      include: {
        submissions: {
          where: { studentId: user.id },
        },
      },
    });

    const items = assignments.map((a) => {
      const sub = a.submissions[0] || null;
      return {
        id: a.id,
        title: a.title,
        maxScore: a.maxScore,
        dueAt: a.dueAt,
        type: a.type,
        status: sub ? sub.status : SubmissionStatus.NOT_SUBMITTED,
        isLate: sub?.isLate ?? false,
        score: sub?.score ?? null,
        finalScore: sub?.finalScore ?? null,
        feedback: sub?.feedback ?? null,
        submittedAt: sub?.submittedAt ?? null,
      };
    });

    const totalMax = assignments.reduce((acc, a) => acc + a.maxScore, 0);
    const totalEarned = items.reduce((acc, cur) => acc + (cur.finalScore ?? 0), 0);

    return {
      class: { id: c.id, name: c.name, courseCode: c.courseCode },
      assignments: items,
      summary: {
        totalAssignments: assignments.length,
        submitted: items.filter((x) => x.status !== SubmissionStatus.NOT_SUBMITTED).length,
        graded: items.filter((x) => x.status === SubmissionStatus.GRADED).length,
        totalEarned: round2(totalEarned),
        totalMax: round2(totalMax),
        percentage: totalMax > 0 ? round2((totalEarned / totalMax) * 100) : 0,
      },
    };
  }

  async exportExcel(classId: string, user: JwtUser): Promise<Buffer> {
    await this.assertOwner(classId, user);
    const dashboard = await this.getDashboard(classId, user);

    const wb = new ExcelJS.Workbook();
    wb.creator = 'Teaching Platform';
    wb.created = new Date();

    // Sheet: Assignments
    const wsAssignments = wb.addWorksheet('Assignments');
    const assignHeaders = [
      'รหัสนิสิต',
      'ชื่อ-นามสกุล',
      'อีเมล',
      ...dashboard.assignments.map((a) => `${a.title} (${a.maxScore})`),
      'คะแนนรวม',
    ];
    wsAssignments.addRow(assignHeaders);
    wsAssignments.getRow(1).font = { bold: true };

    for (const student of dashboard.students) {
      let sum = 0;
      const scores = dashboard.assignments.map((a) => {
        const cell = dashboard.matrix[student.id]?.[a.id];
        if (cell && cell.finalScore !== null) {
          sum += cell.finalScore;
          return cell.finalScore;
        }
        return '-';
      });

      wsAssignments.addRow([
        student.studentId || '-',
        `${student.firstName} ${student.lastName}`,
        student.email,
        ...scores,
        round2(sum),
      ]);
    }

    // Sheet: Exams
    const wsExams = wb.addWorksheet('Exams');
    const exams = await this.prisma.exam.findMany({
      where: { classId },
      orderBy: { createdAt: 'asc' },
    });
    wsExams.addRow(['รหัสนิสิต', 'ชื่อ-นามสกุล', ...exams.map((e) => e.title)]);
    wsExams.getRow(1).font = { bold: true };
    for (const student of dashboard.students) {
      wsExams.addRow([student.studentId || '-', `${student.firstName} ${student.lastName}`]);
    }

    // Sheet: Videos
    const wsVideos = wb.addWorksheet('Videos');
    const videos = await this.prisma.video.findMany({
      where: { classId },
      orderBy: { order: 'asc' },
    });
    wsVideos.addRow(['รหัสนิสิต', 'ชื่อ-นามสกุล', ...videos.map((v) => `${v.title} (%)`)]);
    wsVideos.getRow(1).font = { bold: true };
    for (const student of dashboard.students) {
      wsVideos.addRow([student.studentId || '-', `${student.firstName} ${student.lastName}`]);
    }

    // Format columns width
    [wsAssignments, wsExams, wsVideos].forEach((ws) => {
      ws.columns.forEach((col) => {
        let maxLen = 12;
        col.eachCell?.({ includeEmpty: false }, (cell) => {
          const l = cell.value ? String(cell.value).length : 0;
          if (l > maxLen) maxLen = l;
        });
        col.width = Math.min(maxLen + 3, 35);
      });
    });

    const buffer = await wb.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }
}
