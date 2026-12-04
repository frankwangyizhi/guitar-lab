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
