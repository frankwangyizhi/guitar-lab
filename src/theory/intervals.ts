import { Note } from 'tonal';
import { MAX_FRET, noteAt, OPEN_MIDI, STRING_COUNT, type FretPos } from './fretboard';

export type IntervalName = '3m' | '3M' | '4P' | '5P' | '8P';
export type IntervalInfo = { ivl: IntervalName; semitones: number; name: string; label: string };

/** 课程里用到的五个音程；label 是级数写法 */
export const INTERVALS: Record<IntervalName, IntervalInfo> = {
  '3m': { ivl: '3m', semitones: 3, name: '小三度', label: '♭3' },
  '3M': { ivl: '3M', semitones: 4, name: '大三度', label: '3' },
  '4P': { ivl: '4P', semitones: 5, name: '纯四度', label: '4' },
  '5P': { ivl: '5P', semitones: 7, name: '纯五度', label: '5' },
  '8P': { ivl: '8P', semitones: 12, name: '八度', label: '8' },
};
export const INTERVAL_LIST: IntervalInfo[] = Object.values(INTERVALS);

/** string 这根弦上、比 root 高 semitones 个半音的位置；超出 0–15 品或弦不存在时返回 null */
export function intervalOn(root: FretPos, semitones: number, string: number): FretPos | null {
  if (string < 0 || string >= STRING_COUNT) return null;
  const fret = noteAt(root).midi + semitones - OPEN_MIDI[string];
  return fret >= 0 && fret <= MAX_FRET ? { string, fret } : null;
}

/** 这根弦上 pitch class 为 pc 的最低品，且不低于 minFret */
export function lowestFret(pc: number, string: number, minFret = 0): number {
  let fret = (((pc - OPEN_MIDI[string]) % 12) + 12) % 12;
  while (fret < minFret) fret += 12;
  return fret;
}

/** 'G' 上方小三度 → 'Bb'。Fb、Cb、E#、B# 和重升重降换成常见写法，方便初学者读 */
export function transposeName(note: string, ivl: string): string {
  const n = Note.transpose(note, ivl);
  return /^(Cb|Fb|E#|B#)$|##|bb/.test(n) ? Note.simplify(n) : n;
}
