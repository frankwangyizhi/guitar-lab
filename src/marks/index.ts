import { Interval } from 'tonal';
import type { Mark, MarkRole } from '../components/Fretboard/Fretboard';
import type { ChordInfo } from '../theory/chords';
import { noteAt, positionsOf, type FretRange } from '../theory/fretboard';
import { degreeLabel, intervalLabel, pcOf, prettyNote } from '../theory/notes';
import type { LabelMode } from '../store/progress';
import type { Voicing } from '../voicings/types';

/** '1P' → root，三度 → third，五度 → fifth，七度 → seventh，其他 → other */
export function roleOfInterval(ivl: string): MarkRole {
  const num = Number.parseInt(ivl, 10);
  if (ivl === '1P' || ivl === '8P') return 'root';
  if (num === 3) return 'third';
  if (num === 5) return 'fifth';
  if (num === 7) return 'seventh';
  return 'other';
}

type ToneInfo = { name: string; role: MarkRole; degree: string };

/** 某个 pitch class 在这个和弦里的拼写、角色、级数；不在和弦里（斜杠低音）时按根音算级数 */
function toneInChord(pc: number, info: ChordInfo): ToneInfo | null {
  const idx = info.notes.findIndex((n) => pcOf(n) === pc);
  if (idx >= 0) {
    const ivl = info.intervals[idx];
    return { name: info.notes[idx], role: roleOfInterval(ivl), degree: intervalLabel(ivl) };
  }
  if (info.bass && pcOf(info.bass) === pc) {
    return { name: info.bass, role: 'other', degree: degreeLabel(pc, pcOf(info.tonic) ?? 0) };
  }
  return null;
}

const labelOf = (t: ToneInfo, mode: LabelMode) => (mode === 'name' ? prettyNote(t.name) : t.degree);

/** 一个按法的标记点。id 按弦编号，切换按法时每根弦上的点沿弦滑动 */
export function voicingMarks(v: Voicing, info: ChordInfo, mode: LabelMode): Mark[] {
  return v.frets.flatMap((fret, string) => {
    if (fret === null) return [];
    const t = toneInChord(noteAt({ string, fret }).pc, info);
    return t ? [{ id: `s${string}`, pos: { string, fret }, label: labelOf(t, mode), role: t.role }] : [];
  });
}

/** 和弦所有组成音在指板上的全部位置（找不到好按法时用） */
export function chordToneMarks(info: ChordInfo, mode: LabelMode, fretRange?: FretRange): Mark[] {
  return info.notes.flatMap((name, i) => {
    const pc = pcOf(name);
    if (pc === null) return [];
    const t: ToneInfo = { name, role: roleOfInterval(info.intervals[i]), degree: intervalLabel(info.intervals[i]) };
    return positionsOf(pc, fretRange).map((pos) => ({
      id: `${pos.string}-${pos.fret}`, pos, label: labelOf(t, mode), role: t.role,
    }));
  });
}

/** 一组音（单音或音阶）在指板上的全部位置；主音标为 root */
export function noteSetMarks(notes: string[], tonic: string, mode: LabelMode, fretRange?: FretRange): Mark[] {
  const tonicPc = pcOf(tonic) ?? 0;
  return notes.flatMap((name) => {
    const pc = pcOf(name);
    if (pc === null) return [];
    const t: ToneInfo = { name, role: pc === tonicPc ? 'root' : 'other', degree: intervalLabel(Interval.distance(tonic, name)) };
    return positionsOf(pc, fretRange).map((pos) => ({
      id: `${pos.string}-${pos.fret}`, pos, label: labelOf(t, mode), role: t.role,
    }));
  });
}
