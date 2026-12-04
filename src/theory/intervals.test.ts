import { describe, expect, it } from 'vitest';
import { INTERVAL_LIST, INTERVALS, intervalOn, lowestFret, transposeName } from './intervals';

describe('INTERVALS', () => {
  it('五个音程的半音数，按从小到大排', () => {
    expect(INTERVAL_LIST.map((i) => [i.ivl, i.semitones])).toEqual([['3m', 3], ['3M', 4], ['4P', 5], ['5P', 7], ['8P', 12]]);
    expect(INTERVALS['5P'].name).toEqual({ zh: '纯五度', en: 'perfect 5th' });
    expect(INTERVALS['3m'].label).toBe('♭3');
  });
});

describe('intervalOn', () => {
  const G = { string: 0, fret: 3 };
  it('纯五度：高一根弦、后 2 品；纯四度：高一根弦、同一品', () => {
    expect(intervalOn(G, 7, 1)).toEqual({ string: 1, fret: 5 });
    expect(intervalOn(G, 5, 1)).toEqual({ string: 1, fret: 3 });
  });
  it('八度：隔一根弦后 2 品；跨过 G–B 弦要后 3 品', () => {
    expect(intervalOn(G, 12, 2)).toEqual({ string: 2, fret: 5 });
    expect(intervalOn({ string: 2, fret: 5 }, 12, 4)).toEqual({ string: 4, fret: 8 });
  });
  it('大三度：高一根弦退 1 品；跨 G–B 弦时同一品', () => {
    expect(intervalOn({ string: 1, fret: 10 }, 4, 2)).toEqual({ string: 2, fret: 9 });
    expect(intervalOn({ string: 3, fret: 5 }, 4, 4)).toEqual({ string: 4, fret: 5 });
  });
  it('超出 0–15 品或弦不存在时返回 null', () => {
    expect(intervalOn({ string: 0, fret: 14 }, 12, 0)).toBeNull();
    expect(intervalOn({ string: 1, fret: 0 }, 3, 2)).toBeNull();
    expect(intervalOn(G, 7, 6)).toBeNull();
  });
});

describe('lowestFret', () => {
  it('某根弦上某个音的最低品，可以要求不低于某一品', () => {
    expect(lowestFret(7, 0)).toBe(3); // 第 6 弦的 G
    expect(lowestFret(4, 0)).toBe(0); // 第 6 弦的 E 是空弦
    expect(lowestFret(4, 0, 1)).toBe(12);
    expect(lowestFret(0, 1, 4)).toBe(15); // 第 5 弦的 C：3 品太低，下一个是 15 品
  });
});

describe('transposeName', () => {
  it('按音程拼写目标音', () => {
    expect(transposeName('G', '3m')).toBe('Bb');
    expect(transposeName('F#', '3M')).toBe('A#');
    expect(transposeName('C', '8P')).toBe('C');
  });
  it('Fb、Cb、E#、B# 换成常见写法', () => {
    expect(transposeName('Db', '3m')).toBe('E');
    expect(transposeName('Ab', '3m')).toBe('B');
    expect(transposeName('C#', '3M')).toBe('F');
  });
});
