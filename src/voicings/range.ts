import type { FretRange } from '../theory/fretboard';
import type { Voicing } from './types';

/** 最低的按弦品；全是空弦时为 0 */
export function voicingStartFret(v: Voicing): number {
  const fretted = v.frets.filter((f): f is number => f !== null && f > 0);
  return fretted.length ? Math.min(...fretted) : 0;
}

/** 把位：用到空弦就算开放把位（0），否则就是起始品 */
export function voicingPosition(v: Voicing): number {
  return v.frets.includes(0) ? 0 : voicingStartFret(v);
}

/** 迷你图显示范围：4 品以内从琴枕开始画，否则从起始品开始画 4 品 */
export function voicingRange(v: Voicing): FretRange {
  const fretted = v.frets.filter((f): f is number => f !== null && f > 0);
  const max = fretted.length ? Math.max(...fretted) : 0;
  if (max <= 4) return [0, 4];
  const start = voicingStartFret(v);
  return [start, start + 3];
}
