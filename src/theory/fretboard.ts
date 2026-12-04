export type FretPos = { string: number; fret: number };
/** 指板显示范围 [起始品, 结束品]，起始品为 0 时画琴枕 */
export type FretRange = [number, number];

/** 弦编号 0 = 第 6 弦（低音 E），5 = 第 1 弦（高音 E） */
export const STRING_COUNT = 6;
export const MAX_FRET = 15;
/** 标准调弦 EADGBE 的空弦 MIDI 音高，按弦编号 0–5 */
export const OPEN_MIDI = [40, 45, 50, 55, 59, 64] as const;

export function noteAt(pos: FretPos): { midi: number; pc: number } {
  const midi = OPEN_MIDI[pos.string] + pos.fret;
  return { midi, pc: midi % 12 };
}

export function positionsOf(
  pc: number,
  fretRange: FretRange = [0, MAX_FRET],
): FretPos[] {
  const out: FretPos[] = [];
  for (let string = 0; string < STRING_COUNT; string++) {
    for (let fret = fretRange[0]; fret <= fretRange[1]; fret++) {
      if (noteAt({ string, fret }).pc === pc) out.push({ string, fret });
    }
  }
  return out;
}

export function samePos(a: FretPos, b: FretPos): boolean {
  return a.string === b.string && a.fret === b.fret;
}
