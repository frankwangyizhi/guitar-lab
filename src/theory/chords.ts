import { Chord } from 'tonal';
import { same, type Text } from '../i18n/text';
import { intervalLabel, prettyNote, tonicName, type Quality } from './notes';

export type ChordInfo = {
  symbol: string;
  tonic: string;
  /** 和弦本身的组成音（斜杠和弦也不含斜杠后的低音），从根音开始排 */
  notes: string[];
  /** 与 notes 一一对应的 tonal 音程名，如 ['1P','3m','5P'] */
  intervals: string[];
  /** 斜杠和弦的低音，如 G/B 的 'B' */
  bass?: string;
};

export function chordInfo(symbol: string): ChordInfo | null {
  const c = Chord.get(symbol.trim());
  if (c.empty || !c.tonic) return null;
  const base = c.bass ? Chord.getChord(c.type, c.tonic) : c;
  if (base.empty) return null;
  return {
    symbol: c.symbol,
    tonic: c.tonic,
    notes: base.notes,
    intervals: base.intervals,
    ...(c.bass ? { bass: c.bass } : {}),
  };
}

/** 三和弦符号：大三就是根音（'G'），小三加 m（'Gm'） */
export function triadSymbol(tonic: string, quality: Quality): string {
  return quality === 'minor' ? `${tonic}m` : tonic;
}

/** 查和弦页能选的和弦类型：suffix 是 tonal 认得的写法，text 是按钮上的字，minorish 决定根音用升号还是降号拼 */
export type ChordType = { suffix: string; text: Text; minorish: boolean };

export const CHORD_TYPES: readonly ChordType[] = [
  { suffix: '', text: { zh: '大三', en: 'major' }, minorish: false },
  { suffix: 'm', text: { zh: '小三', en: 'minor' }, minorish: true },
  { suffix: '5', text: same('5'), minorish: false },
  { suffix: '7', text: same('7'), minorish: false },
  { suffix: 'maj7', text: same('maj7'), minorish: false },
  { suffix: 'm7', text: same('m7'), minorish: true },
  { suffix: 'sus2', text: same('sus2'), minorish: false },
  { suffix: 'sus4', text: same('sus4'), minorish: false },
  { suffix: 'add9', text: same('add9'), minorish: false },
  { suffix: 'dim', text: same('dim'), minorish: true },
  { suffix: 'dim7', text: same('dim7'), minorish: true },
  { suffix: 'aug', text: same('aug'), minorish: false },
  { suffix: 'm7b5', text: same('m7♭5'), minorish: true },
];

/** 根音的拼法跟着类型走：小三一类用 C♯、G♯，其余用 D♭、A♭ */
export function rootName(pc: number, type: ChordType): string {
  return tonicName(pc, type.minorish ? 'minor' : 'major');
}

/** 根音 + 类型 → tonal 认得的和弦名，如 'C#m'、'Ab7' */
export function chordSymbolOf(pc: number, type: ChordType): string {
  return rootName(pc, type) + type.suffix;
}

/** 和弦名的显示写法：'Bbm7b5' → 'B♭m7♭5' */
export function prettyChord(symbol: string): string {
  return prettyNote(symbol).replace(/b(?=\d)/g, '♭');
}

/** 按后缀找和弦类型；找不到说明调用方写错了 */
export function chordTypeOf(suffix: string): ChordType {
  const t = CHORD_TYPES.find((x) => x.suffix === suffix);
  if (!t) throw new Error(`没有和弦类型 ${suffix}`);
  return t;
}

/** 级数公式：sus4 → '1 4 5'，dim7 → '1 ♭3 ♭5 𝄫7' */
export function chordFormula(type: ChordType): string {
  const info = chordInfo(chordSymbolOf(0, type));
  return info ? info.intervals.map(intervalLabel).join(' ') : '';
}
