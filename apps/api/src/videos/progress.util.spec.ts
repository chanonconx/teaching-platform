import { computeProgress } from './progress.util';

describe('computeProgress', () => {
  it('starts fresh and tracks max/last/pct', () => {
    const { next, rejected } = computeProgress(null, 30, 300, false);
    expect(rejected).toBe(false);
    expect(next).toEqual({ lastPosition: 30, maxPosition: 30, watchedPct: 10, completed: false });
  });

  it('never decreases maxPosition when seeking back', () => {
    const prev = { lastPosition: 120, maxPosition: 120, watchedPct: 40, completed: false };
    const { next } = computeProgress(prev, 60, 300, false);
    expect(next.lastPosition).toBe(60);
    expect(next.maxPosition).toBe(120);
    expect(next.watchedPct).toBe(40);
  });

  it('marks completed at 95% and keeps it', () => {
    const { next } = computeProgress(null, 285, 300, false);
    expect(next.completed).toBe(true);
    const again = computeProgress(next, 10, 300, false).next;
    expect(again.completed).toBe(true);
  });

  it('clamps position to duration', () => {
    const { next } = computeProgress(null, 999, 300, false);
    expect(next.maxPosition).toBe(300);
    expect(next.watchedPct).toBe(100);
  });

  it('rejects forward jumps when forceComplete is on', () => {
    const prev = { lastPosition: 10, maxPosition: 10, watchedPct: 3.33, completed: false };
    expect(computeProgress(prev, 100, 300, true).rejected).toBe(true);
    expect(computeProgress(prev, 24, 300, true).rejected).toBe(false);
    expect(computeProgress(null, 100, 300, true).rejected).toBe(true);
  });

  it('allows jumps after completion or when forceComplete is off', () => {
    const done = { lastPosition: 290, maxPosition: 290, watchedPct: 96.67, completed: true };
    expect(computeProgress(done, 5, 300, true).rejected).toBe(false);
    expect(computeProgress(null, 250, 300, false).rejected).toBe(false);
  });
});
