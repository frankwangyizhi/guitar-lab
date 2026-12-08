import { describe, expect, it } from 'vitest';
import { romanToChords } from './keys';
import {
  BRIGHTNESS, MODES, modeChords, modeDegrees, modeFormula, modeNotes, modeTonic, parentMajor, type ModeName,
} from './modes';

describe('modeNotes', () => {
  it('D Dorian 就是 C 大调的音从 D 开始', () => {
    expect(modeNotes('D', 'dorian')).toEqual(['D', 'E', 'F', 'G', 'A', 'B', 'C']);
  });
  it('从 C 大调的第 degree 个音开始，就是这个调式', () => {
    const c = modeNotes('C', 'ionian');
    for (const m of MODES) {
      expect(modeNotes(c[m.degree], m.name)).toEqual([...c.slice(m.degree), ...c.slice(0, m.degree)]);
    }
  });
});

describe('modeFormula', () => {
  it('七个调式的级数', () => {
    expect(MODES.map((m) => modeFormula(m.name))).toEqual([
      '1 2 3 4 5 6 7', '1 2 ♭3 4 5 6 ♭7', '1 ♭2 ♭3 4 5 ♭6 ♭7', '1 2 3 ♯4 5 6 7',
      '1 2 3 4 5 6 ♭7', '1 2 ♭3 4 5 ♭6 ♭7', '1 ♭2 ♭3 4 ♭5 ♭6 ♭7',
    ]);
  });
  it('changed 正好是和大调或自然小调不一样的级数', () => {
    for (const m of MODES) {
      const base = modeDegrees(m.base === 'major' ? 'ionian' : 'aeolian');
      expect(modeDegrees(m.name).filter((d, i) => d !== base[i])).toEqual(m.changed);
    }
  });
  it('明暗顺序里七个调式各一次', () => {
    expect([...BRIGHTNESS].sort()).toEqual(MODES.map((m) => m.name).sort());
  });
});

describe('modeTonic', () => {
  it('根音拼法让调式里的升降号最少，一样多时用常见拼法', () => {
    expect(modeTonic(3, 'dorian')).toBe('Eb');
    expect(modeTonic(3, 'phrygian')).toBe('D#');
    expect(modeTonic(3, 'aeolian')).toBe('Eb');
    expect(modeTonic(6, 'ionian')).toBe('F#');
    expect(modeTonic(6, 'lydian')).toBe('Gb');
    expect(modeTonic(5, 'locrian')).toBe('F');
  });
  it('12 个根音 × 7 个调式：没有重升重降', () => {
    for (let pc = 0; pc < 12; pc++) {
      for (const m of MODES) expect(modeNotes(modeTonic(pc, m.name), m.name).join(' ')).not.toMatch(/##|bb/);
    }
  });
});

describe('parentMajor', () => {
  it('D Dorian、A Aeolian、G Mixolydian 的母大调都是 C；E♭ Dorian 是 D♭', () => {
    expect(parentMajor('D', 'dorian')).toBe('C');
    expect(parentMajor('A', 'aeolian')).toBe('C');
    expect(parentMajor('G', 'mixolydian')).toBe('C');
    expect(parentMajor('Eb', 'dorian')).toBe('Db');
  });
});

describe('modeChords', () => {
  const romans = (tonic: string, name: ModeName) => modeChords(tonic, name).map((c) => c.roman).join(' ');
  it('A Aeolian = Am Bdim C Dm Em F G，级数相对大调音阶写', () => {
    expect(romans('A', 'aeolian')).toBe('i ii° ♭III iv v ♭VI ♭VII');
    expect(modeChords('A', 'aeolian').map((c) => c.symbol)).toEqual(['Am', 'Bdim', 'C', 'Dm', 'Em', 'F', 'G']);
  });
  it('Ionian、Dorian、Lydian、Locrian 的级数', () => {
    expect(romans('G', 'ionian')).toBe('I ii iii IV V vi vii°');
    expect(romans('D', 'dorian')).toBe('i ii ♭III IV v vi° ♭VII');
    expect(romans('F', 'lydian')).toBe('I II iii ♯iv° V vi vii');
    expect(romans('B', 'locrian')).toBe('i° ♭II ♭iii iv ♭V ♭VI ♭vii');
  });
  it('12 个根音 × 7 个调式：和弦循环都认得出，都是调式里的和弦', () => {
    for (let pc = 0; pc < 12; pc++) {
      for (const m of MODES) {
        const tonic = modeTonic(pc, m.name);
        expect(romanToChords([...m.vamp], tonic)).not.toBeNull();
        expect(modeChords(tonic, m.name).map((c) => c.roman)).toEqual(expect.arrayContaining([...m.vamp]));
      }
    }
  });
});
