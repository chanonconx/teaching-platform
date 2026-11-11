/** hash string → 32-bit seed */
export function hashSeed(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** mulberry32 PRNG */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher–Yates แบบกำหนด seed ได้ (seed เดิม → ลำดับเดิมเสมอ) */
export function seededShuffle<T>(items: T[], seed: string | number): T[] {
  const out = [...items];
  const next = rng(typeof seed === 'string' ? hashSeed(seed) : seed);
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** สุ่มแบบไม่กำหนด seed */
export function shuffle<T>(items: T[]): T[] {
  return seededShuffle(items, Math.floor(Math.random() * 2 ** 31));
}
