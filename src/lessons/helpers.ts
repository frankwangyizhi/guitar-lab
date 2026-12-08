import type { Mark, MarkRole } from '../components/Fretboard/Fretboard';
import { voicingMarks } from '../marks';
import type { Text } from '../i18n/text';
import type { LabelMode } from '../store/progress';
import { chordInfo, triadSymbol, type ChordInfo } from '../theory/chords';
import { noteAt, type FretPos } from '../theory/fretboard';
import { lowestFret } from '../theory/intervals';
import { romanToChords } from '../theory/keys';
import { pcOf, prettyNote, type Quality } from '../theory/notes';
import { cagedVoicing, cagedVoicings } from '../voicings/caged';
import { nearestChain } from '../voicings/nearest';
import { scaleBox, type BoxScale, type ScaleBox } from '../voicings/scaleBoxes';
import { triadShapes } from '../voicings/triads';
import type { CagedShape, Voicing } from '../voicings/types';
import type { ProgressionChord } from './types';

export const QUALITY_TEXT: Record<Quality, Text> = { major: { zh: '大三', en: 'major' }, minor: { zh: '小三', en: 'minor' } };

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

/** 课程里写死或算出来的和弦名 → 和弦信息；认不出说明课程写错了 */
export function mustChordInfo(symbol: string): ChordInfo {
  const info = chordInfo(symbol);
  if (!info) throw new Error(`认不出和弦 ${symbol}`);
  return info;
}

const isDim = (info: ChordInfo) => info.intervals.includes('5d');

/** 三和弦的名字 */
export function triadKind(info: ChordInfo): Text {
  if (isDim(info)) return { zh: '减三和弦', en: 'diminished triad' };
  return info.intervals.includes('3m') ? { zh: '小三和弦', en: 'minor triad' } : { zh: '大三和弦', en: 'major triad' };
}

/** 课程里好按的 CAGED 指型（从低到高）：E、A、D 形都用；C、G 形平移后要四根手指加横按，只用开放把位的 */
export function playableCaged(tonic: string, quality: Quality): Voicing[] {
  return cagedVoicings(tonic, quality).filter((v) => !(v.shape === 'C' || v.shape === 'G') || v.frets.includes(0));
}

const TRIAD_STRING_SETS = [[0, 1, 2], [1, 2, 3], [2, 3, 4], [3, 4, 5]];
const avgOf = (ps: FretPos[]) => ps.reduce((sum, p) => sum + p.fret, 0) / ps.length;

/** 减三和弦没有 CAGED 模板：在三根相邻的弦上弹，根音在最低的弦，几组弦里挑平均品位最低的 */
function dimVoicing(info: ChordInfo): Voicing {
  const pcs = info.notes.map((n) => pcOf(n) ?? -1);
  const shapes = TRIAD_STRING_SETS.flatMap((strings) =>
    triadShapes(pcs, strings).filter((shape) => noteAt(shape[0]).pc === pcs[0]),
  );
  const best = shapes.reduce((a, b) => (avgOf(b) < avgOf(a) ? b : a));
  const frets: (number | null)[] = [null, null, null, null, null, null];
  for (const p of best) frets[p.string] = p.fret;
  return { frets, rootString: best[0].string };
}

/** 一个和弦在课程里可选的按法，从低到高 */
function lessonVoicings(info: ChordInfo): Voicing[] {
  if (isDim(info)) return [dimVoicing(info)];
  return playableCaged(info.tonic, info.intervals.includes('3m') ? 'minor' : 'major');
}

/** 课程里显示的和弦按法：大三、小三取最低的好按 CAGED 指型，减三只弹三根相邻的弦 */
export function chordVoicing(symbol: string): Voicing {
  return lessonVoicings(mustChordInfo(symbol))[0];
}

/** 一串级数在某个大调里的和弦；按法就近选，第一个和弦取最低的 */
export function progressionChords(romans: string[], key: string, mode: LabelMode): ProgressionChord[] {
  const symbols = romanToChords(romans, key);
  if (!symbols) throw new Error(`认不出级数 ${romans.join(' ')}`);
  const infos = symbols.map(mustChordInfo);
  const voicings = nearestChain(infos.map(lessonVoicings));
  return symbols.map((symbol, i) => {
    const voicing = voicings[i];
    if (!voicing) throw new Error(`${symbol} 没有按法`);
    return { roman: romans[i], name: prettyNote(symbol), voicing, marks: voicingMarks(voicing, infos[i], mode) };
  });
}

/** 音阶 box；模板保证 12 个根音 × 三种音阶 × 5 个形都放得下 */
export function mustBox(tonic: string, scale: BoxScale, shape: CagedShape): ScaleBox {
  const box = scaleBox(tonic, scale, shape);
  if (!box) throw new Error(`${tonic} ${scale} 的 ${shape} 形 box 放不进指板`);
  return box;
}

/** 从低到高、去掉同音高的重复（G、B 弦交界处同一个音可能出现两次） */
export function ascendingUnique(ps: FretPos[]): FretPos[] {
  const seen = new Set<number>();
  return [...ps]
    .sort((a, b) => noteAt(a).midi - noteAt(b).midi)
    .filter((p) => {
      const midi = noteAt(p).midi;
      if (seen.has(midi)) return false;
      seen.add(midi);
      return true;
    });
}
