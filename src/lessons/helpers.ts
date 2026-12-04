import type { Mark, MarkRole } from '../components/Fretboard/Fretboard';
import { chordInfo, triadSymbol, type ChordInfo } from '../theory/chords';
import type { FretPos } from '../theory/fretboard';
import { lowestFret } from '../theory/intervals';
import type { Quality } from '../theory/notes';
import { cagedVoicing } from '../voicings/caged';
import type { CagedShape, Voicing } from '../voicings/types';

export const QUALITY_TEXT: Record<Quality, string> = { major: '大三', minor: '小三' };

/** 一个标记点；id 默认按位置取 */
export function posMark(pos: FretPos, label: string, role: MarkRole, id = `${pos.string}-${pos.fret}`): Mark {
  return { id, pos, label, role };
}

/** 依次在 strings 里找 pc 的最低品，第一个不超过 maxFret 的就用它 */
export function rootFor(pc: number, strings: number[], maxFret: number): FretPos {
  for (const string of strings) {
    const fret = lowestFret(pc, string);
    if (fret <= maxFret) return { string, fret };
  }
  return { string: strings[0], fret: lowestFret(pc, strings[0]) };
}

/** 根音 + 大小三 → 和弦信息。tonicName 拼出来的都认得，认不出说明调名表写错了 */
export function triadInfo(tonic: string, quality: Quality): ChordInfo {
  const info = chordInfo(triadSymbol(tonic, quality));
  if (!info) throw new Error(`认不出三和弦 ${tonic} ${quality}`);
  return info;
}

/** CAGED 指型；模板保证 12 个根音都放得下 */
export function mustCaged(tonic: string, quality: Quality, shape: CagedShape): Voicing {
  const v = cagedVoicing(tonic, quality, shape);
  if (!v) throw new Error(`${tonic} ${quality} 的 ${shape} 形放不进指板`);
  return v;
}
