import { describe, expect, it } from 'vitest';
import {
  CHORD_TYPES, chordFormula, chordInfo, chordSymbolOf, chordTypeOf, prettyChord, rootName, triadSymbol, type ChordType,
} from './chords';
import { pcOf } from './notes';

describe('chordInfo', () => {
  it('Gm = G B♭ D', () => {
    expect(chordInfo('Gm')).toEqual({
      symbol: 'Gm', tonic: 'G', notes: ['G', 'Bb', 'D'], intervals: ['1P', '3m', '5P'],
    });
  });
  it('容忍小写和首尾空格', () => {
    expect(chordInfo('  gm ')?.notes).toEqual(['G', 'Bb', 'D']);
  });
  it('斜杠和弦：notes 是原和弦，bass 单独给出', () => {
    expect(chordInfo('G/B')).toEqual({
      symbol: 'G/B', tonic: 'G', notes: ['G', 'B', 'D'], intervals: ['1P', '3M', '5P'], bass: 'B',
    });
  });
  it('七和弦', () => {
    expect(chordInfo('F#m7b5')?.notes).toEqual(['F#', 'A', 'C', 'E']);
  });
  it('认不出返回 null', () => {
    expect(chordInfo('xyz')).toBeNull();
    expect(chordInfo('')).toBeNull();
  });
});

describe('triadSymbol', () => {
  it('小三加 m，大三就是根音', () => {
    expect(triadSymbol('Bb', 'minor')).toBe('Bbm');
    expect(triadSymbol('F#', 'major')).toBe('F#');
  });
  it('拼出来的符号 tonal 认得，组成音拼写正常', () => {
    expect(chordInfo(triadSymbol('C#', 'minor'))?.notes).toEqual(['C#', 'E', 'G#']);
    expect(chordInfo(triadSymbol('Db', 'major'))?.notes).toEqual(['Db', 'F', 'Ab']);
  });
});

describe('查和弦页的和弦类型', () => {
  const type = (suffix: string): ChordType => {
    const t = CHORD_TYPES.find((x) => x.suffix === suffix);
    if (!t) throw new Error(suffix);
    return t;
  };

  it('13 种类型，按钮上的字不重复', () => {
    expect(CHORD_TYPES.map((t) => t.text.zh)).toEqual(['大三', '小三', '5', '7', 'maj7', 'm7', 'sus2', 'sus4', 'add9', 'dim', 'dim7', 'aug', 'm7♭5']);
    expect(CHORD_TYPES.slice(0, 3).map((t) => t.text.en)).toEqual(['major', 'minor', '5']);
  });

  it('12 个根音 × 13 种类型拼出来的和弦名都认得，根音对', () => {
    for (let pc = 0; pc < 12; pc++) {
      for (const t of CHORD_TYPES) {
        const symbol = chordSymbolOf(pc, t);
        const info = chordInfo(symbol);
        expect(info, symbol).not.toBeNull();
        expect(pcOf(info?.tonic ?? '')).toBe(pc);
      }
    }
  });

  it('根音拼法跟着类型走：小三一类用升号，其余用降号', () => {
    expect(chordSymbolOf(1, type(''))).toBe('Db');
    expect(chordSymbolOf(1, type('m'))).toBe('C#m');
    expect(chordSymbolOf(8, type('7'))).toBe('Ab7');
    expect(chordSymbolOf(8, type('dim7'))).toBe('G#dim7');
    expect(chordSymbolOf(11, type('m7b5'))).toBe('Bm7b5');
    expect(rootName(3, type('m'))).toBe('Eb');
  });

  it('prettyChord：根音和后缀里的升降号都换成符号', () => {
    expect(prettyChord('Bbm7b5')).toBe('B♭m7♭5');
    expect(prettyChord('F#add9')).toBe('F♯add9');
    expect(prettyChord('Cmaj7')).toBe('Cmaj7');
    expect(prettyChord('Bb5')).toBe('B♭5');
  });

  it('chordTypeOf 按后缀找；找不到就报错', () => {
    expect(chordTypeOf('sus4').text.zh).toBe('sus4');
    expect(chordTypeOf('').text.zh).toBe('大三');
    expect(() => chordTypeOf('xyz')).toThrow();
  });

  it('chordFormula：13 种类型的级数公式各不相同', () => {
    expect(CHORD_TYPES.map(chordFormula)).toEqual([
      '1 3 5', '1 ♭3 5', '1 5', '1 3 5 ♭7', '1 3 5 7', '1 ♭3 5 ♭7', '1 2 5', '1 4 5', '1 3 5 9',
      '1 ♭3 ♭5', '1 ♭3 ♭5 𝄫7', '1 3 ♯5', '1 ♭3 ♭5 ♭7',
    ]);
  });
});
