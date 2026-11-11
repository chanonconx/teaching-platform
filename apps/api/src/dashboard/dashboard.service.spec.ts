import { DashboardService } from './dashboard.service';
import { Role, SubmissionStatus } from '@prisma/client';

describe('DashboardService - statistics calculation', () => {
  let service: DashboardService;
  let prismaMock: any;

  const teacherUser = { id: 't1', email: 't1@test.com', role: Role.TEACHER };

  beforeEach(() => {
    prismaMock = {
      class: {
        findUnique: jest.fn(),
      },
      classMember: {
        findMany: jest.fn(),
      },
      assignment: {
        findMany: jest.fn(),
      },
      submission: {
        findMany: jest.fn(),
      },
    };
    service = new DashboardService(prismaMock);
  });

  it('calculates avg, submitRate, and distribution correctly', async () => {
    prismaMock.class.findUnique.mockResolvedValue({ id: 'c1', ownerId: 't1' });

    // 2 students
    prismaMock.classMember.findMany.mockResolvedValue([
      { userId: 's1', user: { id: 's1', firstName: 'A', lastName: 'X', studentId: '6501' } },
      { userId: 's2', user: { id: 's2', firstName: 'B', lastName: 'Y', studentId: '6502' } },
    ]);

    // 2 assignments (each 10 points => total 20 points)
    prismaMock.assignment.findMany.mockResolvedValue([
      { id: 'a1', title: 'HW 1', maxScore: 10 },
      { id: 'a2', title: 'HW 2', maxScore: 10 },
    ]);

    // s1 submitted both and got graded: HW1 = 10, HW2 = 8 => total 18/20 = 90% (bucket 90-100)
    // s2 submitted HW1 and got graded = 6 (6/20 = 30% bucket 0-49), HW2 NOT_SUBMITTED
    prismaMock.submission.findMany.mockResolvedValue([
      {
        assignmentId: 'a1',
        studentId: 's1',
        status: SubmissionStatus.GRADED,
        finalScore: 10,
        isLate: false,
      },
      {
        assignmentId: 'a2',
        studentId: 's1',
        status: SubmissionStatus.GRADED,
        finalScore: 8,
        isLate: false,
      },
      {
        assignmentId: 'a1',
        studentId: 's2',
        status: SubmissionStatus.GRADED,
        finalScore: 6,
        isLate: false,
      },
    ]);

    const res = await service.getDashboard('c1', teacherUser);

    // avg of graded submissions = (10 + 8 + 6) / 3 = 8.0
    expect(res.stats.avg).toBe(8);

    // total slots = 2 students * 2 assignments = 4
    // submitted = 3 slots -> submitRate = 3/4 = 75%
    expect(res.stats.submitRate).toBe(75);

    // Distribution:
    // s1: 18/20 = 90% -> bucket '90-100'
    // s2: 6/20 = 30% -> bucket '0-49'
    const bucket90_100 = res.stats.distribution.find((d) => d.bucket === '90-100');
    const bucket0_49 = res.stats.distribution.find((d) => d.bucket === '0-49');
    expect(bucket90_100?.count).toBe(1);
    expect(bucket0_49?.count).toBe(1);

    // Matrix
    expect(res.matrix['s1']['a1'].finalScore).toBe(10);
    expect(res.matrix['s2']['a2'].status).toBe(SubmissionStatus.NOT_SUBMITTED);
  });
});
