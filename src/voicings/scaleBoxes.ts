import { MAX_FRET, noteAt, STRING_COUNT, type FretPos } from '../theory/fretboard';
import { pcOf, type Quality } from '../theory/notes';
import { scaleNotes } from '../theory/scales';
import { cagedVoicing } from './caged';
import type { CagedShape, Voicing } from './types';

export type BoxScale = 'major pentatonic' | 'minor pentatonic' | 'major';

/**
 * 五声音阶 box 模板：每根弦上两个音，写成相对同名 CAGED 指型根音品位的偏移，按弦 0–5。
 * 小调五声按 A minor 的 5 个经典 box 量出来；大调五声的每个 box 就是关系小调里下一个字母的 box
 * （C 形 ↔ 关系小调的 A 形，A ↔ G，G ↔ E，E ↔ D，D ↔ C）。
 */
const PENTATONIC: Record<Quality, Record<CagedShape, [number, number][]>> = {
  major: {
    C: [[-3, 0], [-3, 0], [-3, -1], [-3, -1], [-2, 0], [-3, 0]],
    A: [[0, 2], [0, 2], [-1, 2], [-1, 2], [0, 2], [0, 2]],
    G: [[-3, 0], [-3, -1], [-3, -1], [-3, -1], [-3, 0], [-3, 0]],
    E: [[0, 2], [-1, 2], [-1, 2], [-1, 1], [0, 2], [0, 2]],
    D: [[0, 2], [0, 2], [0, 2], [-1, 2], [0, 3], [0, 2]],
  },
  minor: {
    C: [[-2, 0], [-2, 0], [-2, 0], [-3, 0], [-2, 1], [-2, 0]],
    A: [[0, 3], [0, 3], [0, 2], [0, 2], [1, 3], [0, 3]],
    G: [[-2, 0], [-2, 0], [-3, 0], [-3, 0], [-2, 0], [-2, 0]],
    E: [[0, 3], [0, 2], [0, 2], [0, 2], [0, 3], [0, 3]],
    D: [[1, 3], [0, 3], [0, 3], [0, 2], [1, 3], [1, 3]],
  },
};

export type ScaleBox = {
  /** 这个 box 对应的 CAGED 和弦指型，根音和 box 对齐 */
  chord: Voicing;
  /** box 里的全部音，按弦从低到高、同一根弦按品从低到高 */
  positions: FretPos[];
};

/**
 * 某个 CAGED 指型所在位置的音阶 box：大调五声、小调五声每根弦两个音；
 * 大调音阶 = 同一位置大调五声 box 所跨的几品里的全部大调音（每根弦两到三个）。
 * 和弦取最低放得下的位置；box 在那里放不下（开放的 A、E、D 形会用到 -1 品）就和弦、box 一起高 12 品。
 */
export function scaleBox(tonic: string, scale: BoxScale, shape: CagedShape): ScaleBox | null {
  const quality: Quality = scale === 'minor pentatonic' ? 'minor' : 'major';
  const lowest = cagedVoicing(tonic, quality, shape);
  if (!lowest) return null;
  const tpl = PENTATONIC[quality][shape];
  const lo = Math.min(...tpl.map(([a]) => a));
  const hi = Math.max(...tpl.map(([, b]) => b));
  const r0 = lowest.frets[lowest.rootString] ?? 0;
  const r = r0 + lo < 0 ? r0 + 12 : r0;
  if (r + hi > MAX_FRET) return null;
  const chord = r === r0 ? lowest : cagedVoicing(tonic, quality, shape, r);
  if (!chord) return null;
  if (scale !== 'major') {
    return { chord, positions: tpl.flatMap(([a, b], string) => [{ string, fret: r + a }, { string, fret: r + b }]) };
  }
  const pcs = scaleNotes(tonic, 'major').map((n) => pcOf(n));
  const positions: FretPos[] = [];
  for (let string = 0; string < STRING_COUNT; string++) {
    for (let fret = r + lo; fret <= r + hi; fret++) {
      if (pcs.includes(noteAt({ string, fret }).pc)) positions.push({ string, fret });
    }
  }
  return { chord, positions };
}
