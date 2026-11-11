import { SubmissionStatus } from '@prisma/client';

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/** คะแนนหลังหักส่งช้า: score * (1 - pct/100) */
export function applyLatePenalty(score: number, isLate: boolean, latePenaltyPct: number): number {
  if (!isLate || !latePenaltyPct) return round2(score);
  return round2(score * (1 - Math.min(Math.max(latePenaltyPct, 0), 100) / 100));
}

export function isLateSubmission(submittedAt: Date, dueAt: Date | null | undefined): boolean {
  if (!dueAt) return false;
  return submittedAt.getTime() > dueAt.getTime();
}

/** สถานะเมื่อนิสิตส่ง/แก้ไขการส่ง */
export function statusOnSubmit(isLate: boolean): SubmissionStatus {
  return isLate ? SubmissionStatus.LATE : SubmissionStatus.SUBMITTED;
}

/** นิสิตแก้ไขการส่งได้หรือไม่ */
export function canEditSubmission(params: {
  status: SubmissionStatus | null;
  now: Date;
  dueAt: Date | null | undefined;
  allowLate: boolean;
}): boolean {
  const { status, now, dueAt, allowLate } = params;
  if (status === SubmissionStatus.GRADED) return false;
  const pastDue = !!dueAt && now.getTime() > dueAt.getTime();
  if (pastDue && !allowLate) return false;
  return true;
}

/** คะแนนรวมแบบสัดส่วนน้ำหนัก test case */
export function weightedScore(
  maxScore: number,
  passedWeights: number,
  totalWeights: number,
): number {
  if (totalWeights <= 0) return 0;
  return round2((maxScore * passedWeights) / totalWeights);
}

/** histogram ช่วง 0-49, 50-59, 60-69, 70-79, 80-89, 90-100 ของ % */
export const DISTRIBUTION_BUCKETS = ['0-49', '50-59', '60-69', '70-79', '80-89', '90-100'] as const;
export function distributionBucket(pct: number): (typeof DISTRIBUTION_BUCKETS)[number] {
  if (pct < 50) return '0-49';
  if (pct < 60) return '50-59';
  if (pct < 70) return '60-69';
  if (pct < 80) return '70-79';
  if (pct < 90) return '80-89';
  return '90-100';
}
