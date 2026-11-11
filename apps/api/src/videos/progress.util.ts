import { round2 } from '../common/utils/score';

export const COMPLETE_RATIO = 0.95;
/** server ยอมให้ position ล้ำหน้า maxPosition ได้ไม่เกินนี้ เมื่อ forceComplete (กันยิง API ตรง ๆ แบบง่าย) */
export const FORCE_COMPLETE_TOLERANCE_SEC = 15;

export interface ProgressState {
  lastPosition: number;
  maxPosition: number;
  watchedPct: number;
  completed: boolean;
}

export function computeProgress(
  prev: ProgressState | null,
  position: number,
  duration: number,
  forceComplete: boolean,
): { next: ProgressState; rejected: boolean } {
  const p = Math.max(0, Number.isFinite(position) ? position : 0);
  const d = Math.max(0, Number.isFinite(duration) ? duration : 0);
  const prevMax = prev?.maxPosition ?? 0;

  if (forceComplete && !prev?.completed && p > prevMax + FORCE_COMPLETE_TOLERANCE_SEC) {
    // ไม่รับตำแหน่งที่กระโดดข้าม
    return {
      next: prev ?? { lastPosition: 0, maxPosition: 0, watchedPct: 0, completed: false },
      rejected: true,
    };
  }

  const clamped = d > 0 ? Math.min(p, d) : p;
  const maxPosition = Math.max(prevMax, clamped);
  const watchedPct = d > 0 ? round2(Math.min(100, (maxPosition / d) * 100)) : 0;
  const completed = !!prev?.completed || (d > 0 && maxPosition >= d * COMPLETE_RATIO);
  return { next: { lastPosition: clamped, maxPosition, watchedPct, completed }, rejected: false };
}
