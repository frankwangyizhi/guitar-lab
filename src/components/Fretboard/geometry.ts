import type { FretRange } from '../../theory/fretboard';

export type Geometry = {
  width: number;
  height: number;
  /** 第一个被画出来的品（fretRange 从 0 开始时为 1） */
  firstFret: number;
  lastFret: number;
  /** 是否画琴枕（fretRange 从 0 开始） */
  showNut: boolean;
  /** 品丝的 x 坐标：fretLineX(k) 是第 k 品右边那根品丝 */
  fretLineX: (k: number) => number;
  /** 某品某弦上标记点的中心 */
  noteX: (fret: number) => number;
  stringY: (string: number) => number;
  /** 品位标记点所在的品 */
  inlays: { fret: number; double: boolean }[];
};

export const PAD_LEFT = 36; // 留给空弦 ○ 和哑弦 ×
export const PAD_TOP = 18;
export const PAD_BOTTOM = 26; // 留给品号

export function geometry(fretRange: FretRange, opts: { fretWidth?: number; stringGap?: number } = {}): Geometry {
  const fretWidth = opts.fretWidth ?? 56;
  const stringGap = opts.stringGap ?? 26;
  const firstFret = Math.max(1, fretRange[0]);
  const lastFret = Math.max(firstFret, fretRange[1]);
  const fretLineX = (k: number) => PAD_LEFT + (k - (firstFret - 1)) * fretWidth;
  const noteX = (fret: number) => (fret === 0 ? PAD_LEFT - 18 : PAD_LEFT + (fret - firstFret + 0.5) * fretWidth);
  const stringY = (string: number) => PAD_TOP + (5 - string) * stringGap; // 高音 E 在最上面
  const inlays: Geometry['inlays'] = [];
  for (let f = firstFret; f <= lastFret; f++) {
    if ([3, 5, 7, 9, 15].includes(f)) inlays.push({ fret: f, double: false });
    if (f === 12) inlays.push({ fret: f, double: true });
  }
  return {
    width: fretLineX(lastFret) + 12,
    height: PAD_TOP + 5 * stringGap + PAD_BOTTOM,
    firstFret,
    lastFret,
    showNut: fretRange[0] === 0,
    fretLineX,
    noteX,
    stringY,
    inlays,
  };
}
