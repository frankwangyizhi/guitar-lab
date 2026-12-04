import { Chord } from 'tonal';
import type { Quality } from './notes';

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
