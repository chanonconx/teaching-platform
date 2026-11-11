import { date } from 'quasar';
import type { AttemptStatus, JudgeStatus, SubmissionStatus } from 'src/types';

export function fmtDate(v?: string | Date | null, withTime = true): string {
  if (!v) return '-';
  return date.formatDate(v, withTime ? 'D MMM YYYY HH:mm' : 'D MMM YYYY');
}

export function fmtScore(v?: number | null, max?: number | null): string {
  if (v == null) return '-';
  const s = Number.isInteger(v) ? String(v) : v.toFixed(2);
  return max != null ? `${s}/${max}` : s;
}

export function fmtDuration(sec?: number | null): string {
  if (sec == null) return '-';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function fmtBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

export function isPastDue(dueAt?: string | null): boolean {
  return !!dueAt && new Date(dueAt).getTime() < Date.now();
}

export const submissionStatusMeta: Record<SubmissionStatus, { label: string; color: string; icon: string }> = {
  NOT_SUBMITTED: { label: 'ยังไม่ส่ง', color: 'grey-5', icon: 'radio_button_unchecked' },
  SUBMITTED: { label: 'ส่งแล้ว', color: 'blue', icon: 'upload' },
  LATE: { label: 'ส่งช้า', color: 'orange', icon: 'schedule' },
  GRADED: { label: 'ตรวจแล้ว', color: 'green', icon: 'check_circle' },
  RETURNED: { label: 'ส่งคืนให้แก้', color: 'purple', icon: 'undo' },
};

export const attemptStatusMeta: Record<AttemptStatus, { label: string; color: string }> = {
  IN_PROGRESS: { label: 'กำลังทำ', color: 'blue' },
  LOCKED: { label: 'ถูกล็อก', color: 'red' },
  SUBMITTED: { label: 'ส่งแล้ว', color: 'teal' },
  CLOSED: { label: 'ปิดการสอบ', color: 'grey' },
  GRADED: { label: 'ตรวจแล้ว', color: 'green' },
};

export const judgeStatusMeta: Record<JudgeStatus, { label: string; color: string }> = {
  QUEUED: { label: 'รอคิว', color: 'grey' },
  RUNNING: { label: 'กำลังรัน', color: 'blue' },
  ACCEPTED: { label: 'Accepted', color: 'green' },
  WRONG_ANSWER: { label: 'Wrong Answer', color: 'red' },
  TIME_LIMIT: { label: 'Time Limit Exceeded', color: 'orange' },
  MEMORY_LIMIT: { label: 'Memory Limit Exceeded', color: 'orange' },
  RUNTIME_ERROR: { label: 'Runtime Error', color: 'deep-orange' },
  COMPILE_ERROR: { label: 'Compilation Error', color: 'purple' },
  INTERNAL_ERROR: { label: 'Internal Error', color: 'grey-8' },
};
