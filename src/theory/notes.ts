import { Interval, Note } from 'tonal';

/** 音名 → pitch class（0–11）；无法识别返回 null */
export function pcOf(note: string): number | null {
  const chroma = Note.chroma(note);
  return typeof chroma === 'number' && !Number.isNaN(chroma) ? chroma : null;
}

/** 'Bb' → 'B♭'，'F#' → 'F♯'，用于界面显示 */
export function prettyNote(name: string): string {
  return name.replace(/##/g, '𝄪').replace(/#/g, '♯').replace(/bb$/, '𝄫').replace(/(?<=^[A-G])b/, '♭');
}

const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

/** 没有上下文时的默认拼写 */
export function spellPc(pc: number, preferFlats = false): string {
  return (preferFlats ? FLAT_NAMES : SHARP_NAMES)[((pc % 12) + 12) % 12];
}

/** tonal 音程名 → 级数标签：'3m' → '♭3'，'5A' → '♯5'，'7d' → '𝄫7'，'9M' → '9' */
export function intervalLabel(ivl: string): string {
  const i = Interval.get(ivl);
  if (i.empty) return '?';
  const num = Math.abs(i.num) === 8 ? 1 : Math.abs(i.num);
  const acc = i.alt < 0 ? (i.alt === -2 ? '𝄫' : '♭') : i.alt > 0 ? '♯'.repeat(i.alt) : '';
  return `${acc}${num}`;
}

const DEGREE_BY_SEMITONE = ['1', '♭2', '2', '♭3', '3', '4', '♭5', '5', '♭6', '6', '♭7', '7'];

/** 没有和弦上下文时，按与根音的半音距离给级数 */
export function degreeLabel(notePc: number, rootPc: number): string {
  return DEGREE_BY_SEMITONE[(((notePc - rootPc) % 12) + 12) % 12];
}
