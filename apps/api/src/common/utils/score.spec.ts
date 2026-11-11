import { SubmissionStatus } from '@prisma/client';
import {
  applyLatePenalty,
  canEditSubmission,
  distributionBucket,
  isLateSubmission,
  statusOnSubmit,
  weightedScore,
} from './score';

describe('score utils', () => {
  it('applies late penalty as percent of score', () => {
    expect(applyLatePenalty(10, false, 50)).toBe(10);
    expect(applyLatePenalty(10, true, 0)).toBe(10);
    expect(applyLatePenalty(10, true, 20)).toBe(8);
    expect(applyLatePenalty(7.5, true, 10)).toBe(6.75);
    expect(applyLatePenalty(9.99, true, 33)).toBe(6.69);
    expect(applyLatePenalty(10, true, 150)).toBe(0);
  });

  it('detects late submissions', () => {
    const due = new Date('2026-01-01T00:00:00Z');
    expect(isLateSubmission(new Date('2025-12-31T23:59:59Z'), due)).toBe(false);
    expect(isLateSubmission(new Date('2026-01-01T00:00:00Z'), due)).toBe(false);
    expect(isLateSubmission(new Date('2026-01-01T00:00:01Z'), due)).toBe(true);
    expect(isLateSubmission(new Date(), null)).toBe(false);
  });

  it('maps status on submit', () => {
    expect(statusOnSubmit(false)).toBe(SubmissionStatus.SUBMITTED);
    expect(statusOnSubmit(true)).toBe(SubmissionStatus.LATE);
  });

  it('decides if a student can edit a submission', () => {
    const due = new Date('2026-01-01T00:00:00Z');
    const before = new Date('2025-12-30T00:00:00Z');
    const after = new Date('2026-01-02T00:00:00Z');
    expect(canEditSubmission({ status: null, now: before, dueAt: due, allowLate: false })).toBe(
      true,
    );
    expect(canEditSubmission({ status: null, now: after, dueAt: due, allowLate: false })).toBe(
      false,
    );
    expect(canEditSubmission({ status: null, now: after, dueAt: due, allowLate: true })).toBe(true);
    expect(
      canEditSubmission({
        status: SubmissionStatus.GRADED,
        now: before,
        dueAt: due,
        allowLate: true,
      }),
    ).toBe(false);
    expect(
      canEditSubmission({
        status: SubmissionStatus.RETURNED,
        now: after,
        dueAt: due,
        allowLate: true,
      }),
    ).toBe(true);
    expect(
      canEditSubmission({
        status: SubmissionStatus.SUBMITTED,
        now: after,
        dueAt: null,
        allowLate: false,
      }),
    ).toBe(true);
  });

  it('computes weighted score', () => {
    expect(weightedScore(10, 3, 4)).toBe(7.5);
    expect(weightedScore(10, 0, 4)).toBe(0);
    expect(weightedScore(10, 4, 4)).toBe(10);
    expect(weightedScore(10, 1, 0)).toBe(0);
  });

  it('buckets percentages', () => {
    expect(distributionBucket(0)).toBe('0-49');
    expect(distributionBucket(49.9)).toBe('0-49');
    expect(distributionBucket(50)).toBe('50-59');
    expect(distributionBucket(79.99)).toBe('70-79');
    expect(distributionBucket(90)).toBe('90-100');
    expect(distributionBucket(100)).toBe('90-100');
  });
});
