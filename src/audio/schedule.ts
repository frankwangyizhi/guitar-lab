import { noteAt, type FretPos } from '../theory/fretboard';
import type { Voicing } from '../voicings/types';

export type NoteEvent = { string: number; midi: number; offsetSec: number };

/** 相邻两根发声弦之间的间隔 */
export const STRUM_GAP_SEC = 0.025;

/** 把一个按法变成扫弦时每根弦的发声时刻。down = 从低音弦扫到高音弦 */
export function strumEvents(v: Voicing, dir: 'down' | 'up'): NoteEvent[] {
  const strings = v.frets
    .map((fret, string) => ({ fret, string }))
    .filter((x): x is { fret: number; string: number } => x.fret !== null);
  if (dir === 'up') strings.reverse();
  return strings.map((x, i) => ({
    string: x.string,
    midi: noteAt({ string: x.string, fret: x.fret }).midi,
    offsetSec: i * STRUM_GAP_SEC,
  }));
}

/** 一个接一个弹（音程、琶音示范）时相邻两个音的间隔 */
export const SEQUENCE_GAP_SEC = 0.45;

export function sequenceEvents(positions: FretPos[], gapSec = SEQUENCE_GAP_SEC): NoteEvent[] {
  return positions.map((p, i) => ({ string: p.string, midi: noteAt(p).midi, offsetSec: i * gapSec }));
}

/** 和弦进行：每个和弦一小节，每拍下扫一次 */
export const BEATS_PER_CHORD = 4;
export const BPM_MIN = 40;
export const BPM_MAX = 160;
export const BPM_DEFAULT = 80;

export function clampBpm(bpm: number): number {
  return Math.min(BPM_MAX, Math.max(BPM_MIN, Math.round(bpm)));
}

/** 进行里的一拍：第几个和弦、和弦里第几拍、在 Tone.Transport 上的位置（'小节:拍:十六分'） */
export type Beat = { chord: number; beat: number; at: string };

/** 第 i 个和弦占第 i 小节（从 0 数） */
export function progressionBeats(chordCount: number): Beat[] {
  const beats: Beat[] = [];
  for (let chord = 0; chord < chordCount; chord++) {
    for (let beat = 0; beat < BEATS_PER_CHORD; beat++) beats.push({ chord, beat, at: `${chord}:${beat}:0` });
  }
  return beats;
}

/** 和弦循环上弹一串音：和弦和音在走带上的位置，end 是放完的位置 */
export type OverChordsPlan = { chords: { chord: number; at: string }[]; notes: { note: number; at: string }[]; end: string };

/** 音每拍一个，从第一拍开始；和弦每小节换一个、循环，每小节第 1、3 拍各扫一次 */
export function overChordsPlan(chordCount: number, noteCount: number): OverChordsPlan {
  const bars = Math.ceil(noteCount / BEATS_PER_CHORD);
  const chords = chordCount === 0
    ? []
    : Array.from({ length: bars }, (_, bar) => [0, 2].map((beat) => ({ chord: bar % chordCount, at: `${bar}:${beat}:0` }))).flat();
  const notes = Array.from({ length: noteCount }, (_, note) => ({
    note,
    at: `${Math.floor(note / BEATS_PER_CHORD)}:${note % BEATS_PER_CHORD}:0`,
  }));
  return { chords, notes, end: `${bars}:0:0` };
}
