import { describe, expect, it } from 'vitest';
import { diatonicChords, parseProgression, romanToChord, romanToChords, transposeChord } from './keys';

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

describe('parseProgression', () => {
  it('和弦名：空格、逗号、竖线都能隔开', () => {
    expect(parseProgression('Am, F | C G', 'C')).toEqual({
      ok: true, kind: 'names', tokens: ['Am', 'F', 'C', 'G'], chords: ['Am', 'F', 'C', 'G'],
    });
  });
  it('第一个记号是级数就整串按级数解析，横线也能隔开', () => {
    expect(parseProgression('vi–IV–I–V', 'G')).toEqual({
      ok: true, kind: 'roman', tokens: ['vi', 'IV', 'I', 'V'], chords: ['Em', 'C', 'G', 'D'],
    });
  });
  it('斜杠和弦、七和弦', () => {
    expect(parseProgression('G/B Em7 Cmaj7', 'C')).toMatchObject({ ok: true, chords: ['G/B', 'Em7', 'Cmaj7'] });
  });
  it('认不出的记号原样报出来；级数和和弦名不能混写', () => {
    expect(parseProgression('Am F X G', 'C')).toEqual({ ok: false, bad: 'X' });
    expect(parseProgression('vi IV Am', 'C')).toEqual({ ok: false, bad: 'Am' });
  });
  it('空输入是空序列', () => {
    expect(parseProgression('   ', 'C')).toEqual({ ok: true, kind: 'names', tokens: [], chords: [] });
  });
});

describe('transposeChord', () => {
  it('按两个调之间的音程移，拼写跟着新调走', () => {
    expect(transposeChord('Am', 'C', 'E')).toBe('C#m');
    expect(transposeChord('Em', 'G', 'Db')).toBe('Bbm');
    expect(transposeChord('F#m7b5', 'A', 'C')).toBe('Am7b5');
  });
  it('斜杠和弦的低音一起移', () => {
    expect(transposeChord('G/B', 'G', 'D')).toBe('D/F#');
  });
  it('认不出返回 null', () => {
    expect(transposeChord('xyz', 'C', 'D')).toBeNull();
  });
});
