import type { Voicing } from './types';

/** 按弦（不含空弦）的平均品位；全是空弦时为 0 */
export function avgFret(v: Voicing): number {
  const fretted = v.frets.filter((f): f is number => f !== null && f > 0);
  return fretted.length ? fretted.reduce((a, b) => a + b, 0) / fretted.length : 0;
}

/**
 * 从候选按法里选平均按弦品位离上一个和弦最近的；距离相同取排在前面的。
 * 没有上一个和弦时取第一个（候选按 searchVoicings / cagedVoicings 的顺序，第一个就是最低把位）。
 */
export function pickNearest(candidates: Voicing[], previous: Voicing | null): Voicing | null {
  if (candidates.length === 0) return null;
  if (!previous) return candidates[0];
  const target = avgFret(previous);
  let best = candidates[0];
  for (const c of candidates) {
    if (Math.abs(avgFret(c) - target) < Math.abs(avgFret(best) - target)) best = c;
  }
  return best;
}

/** 一串和弦依次就近选按法；某个和弦没有候选就是 null，下一个和弦接着跟最近一个有按法的比 */
export function nearestChain(candidates: Voicing[][]): (Voicing | null)[] {
  let prev: Voicing | null = null;
  return candidates.map((cs) => {
    const v = pickNearest(cs, prev);
    if (v) prev = v;
    return v;
  });
}
