import { Key } from 'tonal';
import { describe, expect, it } from 'vitest';
import { diatonicChords, MAJOR_SEVENTHS, romanToChord, romanToChords } from './keys';
import { tonicName } from './notes';

describe('diatonicChords', () => {
  it('G 大调：第 6 个是 Em', () => {
    expect(diatonicChords('G', 'major').map((c) => c.symbol)).toEqual(['G', 'Am', 'Bm', 'C', 'D', 'Em', 'F#dim']);
    expect(diatonicChords('G', 'major')[5]).toEqual({ roman: 'vi', symbol: 'Em' });
  });
  it('D 大调：第 7 个是 C♯dim', () => {
    expect(diatonicChords('D', 'major')[6]).toEqual({ roman: 'vii°', symbol: 'C#dim' });
  });
  it('小调用自然小调：i ii° III iv v VI VII', () => {
    expect(diatonicChords('A', 'minor')).toEqual([
      { roman: 'i', symbol: 'Am' },
      { roman: 'ii°', symbol: 'Bdim' },
      { roman: 'III', symbol: 'C' },
      { roman: 'iv', symbol: 'Dm' },
      { roman: 'v', symbol: 'Em' },
      { roman: 'VI', symbol: 'F' },
      { roman: 'VII', symbol: 'G' },
    ]);
  });
  it('降号调用降号拼写', () => {
    expect(diatonicChords('Db', 'major').map((c) => c.symbol)).toEqual(['Db', 'Ebm', 'Fm', 'Gb', 'Ab', 'Bbm', 'Cdim']);
  });
});

describe('romanToChords', () => {
  it('vi IV I V 在 C 调是 Am F C G', () => {
    expect(romanToChords(['vi', 'IV', 'I', 'V'], 'C')).toEqual(['Am', 'F', 'C', 'G']);
  });
  it('大写是大三，小写是小三，° 或 o 是减三', () => {
    expect(romanToChords(['I', 'ii', 'vii°', 'viio'], 'C')).toEqual(['C', 'Dm', 'Bdim', 'Bdim']);
  });
  it('7、maj7、ø7、°7 后缀', () => {
    expect(romanToChords(['V7', 'ii7', 'Imaj7', 'viiø7', 'vii°7'], 'C')).toEqual(['G7', 'Dm7', 'Cmaj7', 'Bm7b5', 'Bdim7']);
  });
  it('b / ♭ / # 前缀：相对大调音阶降、升半音', () => {
    expect(romanToChord('bVII', 'G')).toBe('F');
    expect(romanToChord('♭VI', 'E')).toBe('C');
    expect(romanToChord('bIII', 'A')).toBe('C');
    expect(romanToChord('#iv°', 'C')).toBe('F#dim');
  });
  it('调外和弦的根音不拼成 C♭ 这类', () => {
    expect(romanToChord('bVII', 'Db')).toBe('B');
  });
  it('大小写混写、超过 VII、调名不对都认不出', () => {
    expect(romanToChord('Vi', 'C')).toBeNull();
    expect(romanToChord('VIII', 'C')).toBeNull();
    expect(romanToChord('I', 'H')).toBeNull();
    expect(romanToChords(['I', 'Vi'], 'C')).toBeNull();
  });
});

describe('MAJOR_SEVENTHS', () => {
  it('12 个大调里换算出来就是 tonal 的调内七和弦', () => {
    for (let pc = 0; pc < 12; pc++) {
      const key = tonicName(pc, 'major');
      expect(romanToChords([...MAJOR_SEVENTHS], key)).toEqual([...Key.majorKey(key).chords]);
    }
  });
});
