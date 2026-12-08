import { Scale } from 'tonal';
import { same, type Text } from '../i18n/text';
import { diatonicChords, type DiatonicChord } from './keys';
import { intervalLabel, pcOf, spellPc, tonicName } from './notes';

export type ModeName = 'ionian' | 'dorian' | 'phrygian' | 'lydian' | 'mixolydian' | 'aeolian' | 'locrian';

export type Mode = {
  name: ModeName;
  /** 按钮、选项上的字；Ionian、Aeolian 注明是大调、自然小调 */
  label: Text;
  /** 从大调音阶的第几个音开始（0–6） */
  degree: number;
  /** 和大调比还是和自然小调比 */
  base: 'major' | 'minor';
  /** 和 base 比改了的级数，如 Dorian ['6']、Locrian ['♭2', '♭5'] */
  changed: readonly string[];
  /** 典型的和弦循环，级数相对调式根音、按大调音阶写 */
  vamp: readonly string[];
};

/** 按在大调音阶里的顺序 */
export const MODES: readonly Mode[] = [
  { name: 'ionian', label: { zh: 'Ionian 大调', en: 'Ionian (major)' }, degree: 0, base: 'major', changed: [], vamp: ['I', 'IV'] },
  { name: 'dorian', label: same('Dorian'), degree: 1, base: 'minor', changed: ['6'], vamp: ['i', 'IV'] },
  { name: 'phrygian', label: same('Phrygian'), degree: 2, base: 'minor', changed: ['♭2'], vamp: ['i', '♭II'] },
  { name: 'lydian', label: same('Lydian'), degree: 3, base: 'major', changed: ['♯4'], vamp: ['I', 'II'] },
  { name: 'mixolydian', label: same('Mixolydian'), degree: 4, base: 'major', changed: ['♭7'], vamp: ['I', '♭VII'] },
  { name: 'aeolian', label: { zh: 'Aeolian 小调', en: 'Aeolian (minor)' }, degree: 5, base: 'minor', changed: [], vamp: ['i', '♭VI', '♭VII'] },
  { name: 'locrian', label: same('Locrian'), degree: 6, base: 'minor', changed: ['♭2', '♭5'], vamp: ['i°', '♭II'] },
];

/** 从亮到暗：每往后一个降一个音 */
export const BRIGHTNESS: readonly ModeName[] = ['lydian', 'ionian', 'mixolydian', 'dorian', 'aeolian', 'phrygian', 'locrian'];

export function modeOf(name: ModeName): Mode {
  const mode = MODES.find((m) => m.name === name);
  if (!mode) throw new Error(`没有调式 ${name}`);
  return mode;
}

/** 'D' + dorian → D E F G A B C */
export function modeNotes(tonic: string, name: ModeName): string[] {
  return Scale.get(`${tonic} ${name}`).notes;
}

/** dorian → ['1', '2', '♭3', '4', '5', '6', '♭7'] */
export function modeDegrees(name: ModeName): string[] {
  return Scale.get(`C ${name}`).intervals.map(intervalLabel);
}

export const modeFormula = (name: ModeName): string => modeDegrees(name).join(' ');

const accidentals = (notes: string[]) => notes.join('').replace(/[A-G]/g, '').length;

/**
 * 调式根音的拼法：常见拼法（大调式按大调、小调式按小调）和另一种拼法里，调式音升降号少的那个；一样多时用常见拼法。
 * 如 pc 3 的 Dorian 是 E♭（母大调 D♭），Phrygian 是 D♯（母大调 B）。
 */
export function modeTonic(pc: number, name: ModeName): string {
  const usual = tonicName(pc, modeOf(name).base);
  const others = [spellPc(pc), spellPc(pc, true)].filter((n) => n !== usual);
  return others.reduce(
    (best, n) => (accidentals(modeNotes(n, name)) < accidentals(modeNotes(best, name)) ? n : best),
    usual,
  );
}

/** 母大调的主音：D Dorian → C */
export function parentMajor(tonic: string, name: ModeName): string {
  return modeNotes(tonic, name)[(7 - modeOf(name).degree) % 7];
}

const MAJOR_STEPS = [0, 2, 4, 5, 7, 9, 11];
const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];

/** 调式里的 7 个三和弦：母大调的调内和弦从 degree 转一圈。级数一律相对大调音阶写升降：Dorian = i ii ♭III IV v vi° ♭VII */
export function modeChords(tonic: string, name: ModeName): DiatonicChord[] {
  const { degree } = modeOf(name);
  const parent = diatonicChords(parentMajor(tonic, name), 'major');
  const tonicPc = pcOf(tonic) ?? 0;
  return NUMERALS.map((numeral, k) => {
    const { symbol } = parent[(degree + k) % 7];
    const dim = symbol.endsWith('dim');
    const minor = dim || symbol.endsWith('m');
    const rootPc = pcOf(symbol.replace(/(dim|m)$/, '')) ?? 0;
    const shift = ((((rootPc - tonicPc - MAJOR_STEPS[k]) % 12) + 18) % 12) - 6;
    const acc = shift < 0 ? '♭'.repeat(-shift) : '♯'.repeat(shift);
    return { roman: `${acc}${minor ? numeral.toLowerCase() : numeral}${dim ? '°' : ''}`, symbol };
  });
}
