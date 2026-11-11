import { SubmissionStatus } from '@prisma/client';
import { DashboardService } from './dashboard.service';

describe('DashboardService.computeStats', () => {
  const svc = new DashboardService({} as any, {} as any);
  const students = [{ id: 's1' }, { id: 's2' }, { id: 's3' }];
  const assignments = [
    {
      id: 'a1',
      maxScore: 10,
      submissions: [
        { studentId: 's1', status: SubmissionStatus.GRADED, finalScore: 9 },
        { studentId: 's2', status: SubmissionStatus.LATE, finalScore: null },
      ],
    },
    {
      id: 'a2',
      maxScore: 10,
      submissions: [{ studentId: 's1', status: SubmissionStatus.GRADED, finalScore: 7 }],
    },
  ];

  it('builds the student x assignment matrix', () => {
    const { matrix } = svc.computeStats(students, assignments as any);
    expect(matrix.s1.a1.status).toBe('GRADED');
    expect(matrix.s1.a1.finalScore).toBe(9);
    expect(matrix.s2.a1.status).toBe('LATE');
    expect(matrix.s3.a1.status).toBe('NOT_SUBMITTED');
    expect(matrix.s2.a2.status).toBe('NOT_SUBMITTED');
  });

  it('computes avg, submit rate and distribution', () => {
    const { stats } = svc.computeStats(students, assignments as any);
    expect(stats.avg).toBe(8); // (9+7)/2
    expect(stats.submitRate).toBe(50); // 3 of 6 cells
    expect(stats.gradedCount).toBe(2);
    // s1 = 16/20 = 80%, s2 = 0%, s3 = 0%
    const d = Object.fromEntries(stats.distribution.map((x) => [x.bucket, x.count]));
    expect(d['80-89']).toBe(1);
    expect(d['0-49']).toBe(2);
  });

  it('handles empty class', () => {
    const { stats } = svc.computeStats([], []);
    expect(stats.avg).toBeNull();
    expect(stats.submitRate).toBe(0);
  });
});
