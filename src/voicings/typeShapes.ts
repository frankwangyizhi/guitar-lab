import { lowestFret } from '../theory/intervals';
import type { Voicing } from './types';

/** 第 3 课用的 A 形：根音在第 5 弦，各类型相对根音品位的偏移（第 6 弦到第 1 弦，null = 不弹） */
const A_SHAPE: Record<string, readonly (number | null)[]> = {
  '': [null, 0, 2, 2, 2, 0],
  m: [null, 0, 2, 2, 1, 0],
  '5': [null, 0, 2, 2, null, null],
  '7': [null, 0, 2, 0, 2, 0],
  maj7: [null, 0, 2, 1, 2, 0],
  m7: [null, 0, 2, 0, 1, 0],
  sus2: [null, 0, 2, 2, 0, 0],
  sus4: [null, 0, 2, 2, 3, 0],
  add9: [null, 0, 2, 4, 2, 0],
  dim: [null, 0, 1, 2, 1, null],
  dim7: [null, 0, 1, 2, 1, 2],
  aug: [null, 0, 3, 2, 2, 1],
  m7b5: [null, 0, 1, 0, 1, null],
};

/** 某个根音、某种类型的 A 形按法。根音取第 5 弦上的最低品（0–11），最高到 15 品 */
export function typeShape(pc: number, suffix: string): Voicing {
  const offsets = A_SHAPE[suffix];
  if (!offsets) throw new Error(`没有 ${suffix} 的 A 形`);
  const root = lowestFret(pc, 1);
  return { frets: offsets.map((o) => (o === null ? null : root + o)), rootString: 1 };
}

/** 两个标准强力和弦：根音在第 6 弦、根音在第 5 弦，低把位的在前 */
export function powerChords(pc: number): Voicing[] {
  const e = lowestFret(pc, 0);
  const a = lowestFret(pc, 1);
  const onE: Voicing = { frets: [e, e + 2, e + 2, null, null, null], rootString: 0 };
  const onA: Voicing = { frets: [null, a, a + 2, a + 2, null, null], rootString: 1 };
  return e <= a ? [onE, onA] : [onA, onE];
}
