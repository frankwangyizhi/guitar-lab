import { describe, expect, it } from 'vitest';
import { chordInfo, triadSymbol } from './chords';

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
