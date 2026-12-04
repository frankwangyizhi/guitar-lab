import { MAX_FRET, OPEN_MIDI } from '../theory/fretboard';
import { pcOf, type Quality } from '../theory/notes';
import { fingering } from './search';
import type { CagedShape, Voicing } from './types';

export const CAGED_SHAPES: readonly CagedShape[] = ['C', 'A', 'G', 'E', 'D'];

/** rootString：根音所在的弦；offsets：每根弦相对根音品位的偏移，null = 不弹。按开放和弦写 */
type Template = { rootString: number; offsets: (number | null)[] };

const TEMPLATES: Record<Quality, Record<CagedShape, Template>> = {
  major: {
    C: { rootString: 1, offsets: [null, 0, -1, -3, -2, -3] }, // x32010
    A: { rootString: 1, offsets: [null, 0, 2, 2, 2, 0] }, // x02220
    G: { rootString: 0, offsets: [0, -1, -3, -3, -3, 0] }, // 320003
    E: { rootString: 0, offsets: [0, 2, 2, 1, 0, 0] }, // 022100
    D: { rootString: 2, offsets: [null, null, 0, 2, 3, 2] }, // xx0232
  },
  minor: {
    C: { rootString: 1, offsets: [null, 0, -2, -3, -2, null] }, // x3101x
    A: { rootString: 1, offsets: [null, 0, 2, 2, 1, 0] }, // x02210
    G: { rootString: 0, offsets: [0, -2, -3, -3, 0, null] }, // 31003x
    E: { rootString: 0, offsets: [0, 2, 2, 0, 0, 0] }, // 022000
    D: { rootString: 2, offsets: [null, null, 0, 2, 3, 1] }, // xx0231
  },
};

/**
 * 把一个 CAGED 指型平移到 tonic；放不进 0–15 品时返回 null。平移出开放把位、能横按时带 barre。
 * rootFret 指定根音放在第几品（第 7 课让和弦和音阶 box 对齐用），不指定就取放得下的最低位置。
 */
export function cagedVoicing(tonic: string, quality: Quality, shape: CagedShape, rootFret?: number): Voicing | null {
  const pc = pcOf(tonic);
  if (pc === null) return null;
  const t = TEMPLATES[quality][shape];
  const offs = t.offsets.filter((o): o is number => o !== null);
  let r = (((pc - OPEN_MIDI[t.rootString]) % 12) + 12) % 12;
  if (rootFret !== undefined) {
    if ((rootFret - r) % 12 !== 0) return null;
    r = rootFret;
  } else {
    if (r + Math.min(...offs) < 0) r += 12;
    if (r + Math.max(...offs) > MAX_FRET) r -= 12;
  }
  if (r + Math.min(...offs) < 0 || r + Math.max(...offs) > MAX_FRET) return null;
  const frets = t.offsets.map((o) => (o === null ? null : r + o));
  const v: Voicing = { frets, rootString: t.rootString, shape };
  // 用到空弦说明还在开放把位，琴枕就是「横按」，不画横按条
  const barre = frets.includes(0) ? undefined : fingering(frets)?.barre;
  if (barre) v.barre = barre;
  return v;
}

const lowestSounded = (v: Voicing) => Math.min(...v.frets.filter((f): f is number => f !== null));

/** 一个三和弦的 5 个 CAGED 指型，按把位（最低发声品）从低到高 */
export function cagedVoicings(tonic: string, quality: Quality): Voicing[] {
  return CAGED_SHAPES.map((s) => cagedVoicing(tonic, quality, s))
    .filter((v): v is Voicing => v !== null)
    .sort((a, b) => lowestSounded(a) - lowestSounded(b));
}
