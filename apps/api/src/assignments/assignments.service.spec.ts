import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { Role, SubmissionStatus } from '@prisma/client';
import { AssignmentsService } from './assignments.service';

describe('AssignmentsService - submission rules & grading', () => {
  let service: AssignmentsService;
  let prismaMock: any;
  let classesMock: any;
  let filesMock: any;
  let notifMock: any;

  const studentUser = { id: 's1', email: 's1@test.com', role: Role.STUDENT };
  const teacherUser = { id: 't1', email: 't1@test.com', role: Role.TEACHER };

  beforeEach(() => {
    prismaMock = {
      assignment: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        findMany: jest.fn(),
      },
      submission: {
        findUnique: jest.fn(),
        upsert: jest.fn(),
        update: jest.fn(),
        findMany: jest.fn(),
      },
    };
    classesMock = {
      assertOwner: jest.fn().mockResolvedValue({ id: 'c1', ownerId: 't1' }),
      assertMember: jest
        .fn()
        .mockResolvedValue({ class: { id: 'c1', ownerId: 't1' }, isOwner: false }),
    };
    filesMock = {
      getMany: jest.fn().mockResolvedValue([]),
    };
    notifMock = {
      notify: jest.fn().mockResolvedValue({}),
      notifyMany: jest.fn().mockResolvedValue({}),
    };

    service = new AssignmentsService(prismaMock, classesMock, filesMock, notifMock);
  });

  describe('submit (Rule 8.3)', () => {
    it('creates SUBMITTED when on time', async () => {
      const futureDue = new Date(Date.now() + 1000 * 60 * 60);
      prismaMock.assignment.findUnique.mockResolvedValue({
        id: 'a1',
        classId: 'c1',
        dueAt: futureDue,
        allowLate: false,
        published: true,
      });
      prismaMock.submission.findUnique.mockResolvedValue(null);
      prismaMock.submission.upsert.mockResolvedValue({
        id: 'sub1',
        status: SubmissionStatus.SUBMITTED,
        isLate: false,
        fileIds: [],
      });

      const res = await service.submit('a1', studentUser, { text: 'my answer' });
      expect(prismaMock.submission.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          create: expect.objectContaining({
            status: SubmissionStatus.SUBMITTED,
            isLate: false,
          }),
        }),
      );
      expect(res.status).toBe(SubmissionStatus.SUBMITTED);
    });

    it('creates LATE when past dueAt and allowLate is true', async () => {
      const pastDue = new Date(Date.now() - 1000 * 60 * 60);
      prismaMock.assignment.findUnique.mockResolvedValue({
        id: 'a1',
        classId: 'c1',
        dueAt: pastDue,
        allowLate: true,
        published: true,
      });
      prismaMock.submission.findUnique.mockResolvedValue(null);
      prismaMock.submission.upsert.mockResolvedValue({
        id: 'sub1',
        status: SubmissionStatus.LATE,
        isLate: true,
        fileIds: [],
      });

      await service.submit('a1', studentUser, { text: 'late answer' });
      expect(prismaMock.submission.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          create: expect.objectContaining({
            status: SubmissionStatus.LATE,
            isLate: true,
          }),
        }),
      );
    });

    it('rejects with 403 when past dueAt and allowLate is false', async () => {
      const pastDue = new Date(Date.now() - 1000 * 60 * 60);
      prismaMock.assignment.findUnique.mockResolvedValue({
        id: 'a1',
        classId: 'c1',
        dueAt: pastDue,
        allowLate: false,
        published: true,
      });
      prismaMock.submission.findUnique.mockResolvedValue(null);

      await expect(service.submit('a1', studentUser, { text: 'late answer' })).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('rejects when assignment has already been GRADED', async () => {
      prismaMock.assignment.findUnique.mockResolvedValue({
        id: 'a1',
        classId: 'c1',
        dueAt: null,
        allowLate: true,
        published: true,
      });
      prismaMock.submission.findUnique.mockResolvedValue({
        id: 'sub1',
        status: SubmissionStatus.GRADED,
      });

      await expect(
        service.submit('a1', studentUser, { text: 'trying to edit graded' }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('allows resubmission after RETURNED and sets new status', async () => {
      prismaMock.assignment.findUnique.mockResolvedValue({
        id: 'a1',
        classId: 'c1',
        dueAt: null,
        allowLate: true,
        published: true,
      });
      prismaMock.submission.findUnique.mockResolvedValue({
        id: 'sub1',
        status: SubmissionStatus.RETURNED,
      });
      prismaMock.submission.upsert.mockResolvedValue({
        id: 'sub1',
        status: SubmissionStatus.SUBMITTED,
        fileIds: [],
      });

      await service.submit('a1', studentUser, { text: 'improved answer' });
      expect(prismaMock.submission.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          update: expect.objectContaining({
            status: SubmissionStatus.SUBMITTED,
          }),
        }),
      );
    });
  });

  describe('grade & returnSubmission', () => {
    it('applies late penalty when grading a late submission', async () => {
      prismaMock.submission.findUnique.mockResolvedValue({
        id: 'sub1',
        studentId: 's1',
        isLate: true,
        assignmentId: 'a1',
        assignment: {
          id: 'a1',
          title: 'Lab 1',
          maxScore: 10,
          latePenaltyPct: 20, // 20% penalty
          classId: 'c1',
        },
      });
      prismaMock.submission.update.mockImplementation(({ data }: any) => ({
        id: 'sub1',
        ...data,
      }));

      const res = await service.grade('sub1', teacherUser, {
        score: 10,
        feedback: 'Good work but late',
      });

      // 10 - 20% = 8
      expect(res.score).toBe(10);
      expect(res.finalScore).toBe(8);
      expect(res.status).toBe(SubmissionStatus.GRADED);
      expect(notifMock.notify).toHaveBeenCalledWith(
        's1',
        'SUBMISSION_GRADED',
        expect.stringContaining('ตรวจแล้ว'),
        expect.stringContaining('8/10'),
        expect.any(Object),
      );
    });

    it('rejects score greater than maxScore', async () => {
      prismaMock.submission.findUnique.mockResolvedValue({
        id: 'sub1',
        assignment: {
          maxScore: 10,
          classId: 'c1',
        },
      });

      await expect(service.grade('sub1', teacherUser, { score: 15 })).rejects.toThrow(
        BadRequestException,
      );
    });

    it('returns submission to student and sends notification', async () => {
      prismaMock.submission.findUnique.mockResolvedValue({
        id: 'sub1',
        studentId: 's1',
        assignmentId: 'a1',
        assignment: {
          id: 'a1',
          title: 'Lab 1',
          classId: 'c1',
        },
      });
      prismaMock.submission.update.mockResolvedValue({
        id: 'sub1',
        status: SubmissionStatus.RETURNED,
      });

      const res = await service.returnSubmission('sub1', teacherUser, {
        feedback: 'Please fix problem 2',
      });
      expect(res.status).toBe(SubmissionStatus.RETURNED);
      expect(notifMock.notify).toHaveBeenCalledWith(
        's1',
        'SUBMISSION_RETURNED',
        expect.stringContaining('ส่งคืนให้แก้ไข'),
        expect.any(String),
        expect.any(Object),
      );
    });
  });
});
