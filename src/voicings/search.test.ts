import { describe, expect, it } from 'vitest';
import { fingering, searchVoicings } from './search';
import { noteAt } from '../theory/fretboard';
import { voicingPosition, voicingStartFret } from './range';

const X = null;
const fretsOf = (symbol: string) => searchVoicings(symbol).map((v) => v.frets);

describe('fingering', () => {
  it('F 大横按算 4 根手指', () => {
    expect(fingering([1, 3, 3, 2, 1, 1])).toEqual({
      fingers: 4, barre: { fret: 1, fromString: 0, toString: 5 },
    });
  });
  it('横按范围里有空弦就不能横按', () => {
    expect(fingering([X, 2, 0, 4, 3, 2])?.barre).toBeUndefined();
  });
  it('超过 4 根手指返回 null', () => {
    expect(fingering([1, X, 3, 2, 1, 1])).toBeNull();
  });
});

describe('searchVoicings', () => {
  it.each([
    ['C', [X, 3, 2, 0, 1, 0]],
    ['G', [3, 2, 0, 0, 0, 3]],
    ['D', [X, X, 0, 2, 3, 2]],
    ['A', [X, 0, 2, 2, 2, 0]],
    ['E', [0, 2, 2, 1, 0, 0]],
    ['Am', [X, 0, 2, 2, 1, 0]],
    ['Em', [0, 2, 2, 0, 0, 0]],
    ['Dm', [X, X, 0, 2, 3, 1]],
  ])('%s 的第一个结果是标准开放和弦', (symbol, expected) => {
    expect(fretsOf(symbol)[0]).toEqual(expected);
  });

  it('F 的结果里有大横按', () => {
    expect(fretsOf('F')).toContainEqual([1, 3, 3, 2, 1, 1]);
  });
  it('Bm 的结果里有 A 型横按', () => {
    expect(fretsOf('Bm')).toContainEqual([X, 2, 4, 4, 3, 2]);
  });

  it('G/B 的每个结果最低音都是 B', () => {
    const vs = searchVoicings('G/B');
    expect(vs.length).toBeGreaterThan(0);
    for (const v of vs) {
      expect(noteAt({ string: v.rootString, fret: v.frets[v.rootString]! }).pc).toBe(11);
    }
  });

  it.each(['Gm', 'Cmaj7', 'C', 'D7'])('%s：开放把位排最前，其余按把位从低到高，最多 12 个', (symbol) => {
    const vs = searchVoicings(symbol);
    expect(vs.length).toBeGreaterThan(3);
    expect(vs.length).toBeLessThanOrEqual(12);
    const keys = vs.map((v) => voicingPosition(v) * 100 + voicingStartFret(v));
    expect([...keys].sort((a, b) => a - b)).toEqual(keys);
  });

  it('Cmaj7 的第一个结果是标准开放按法 x32000', () => {
    expect(fretsOf('Cmaj7')[0]).toEqual([X, 3, 2, 0, 0, 0]);
  });

  it('每个结果只含和弦音，且包含全部和弦音', () => {
    for (const v of searchVoicings('Gm')) {
      const pcs = new Set(v.frets.flatMap((f, s) => (f === null ? [] : [noteAt({ string: s, fret: f }).pc])));
      expect([...pcs].sort((a, b) => a - b)).toEqual([2, 7, 10]);
    }
  });

  it('七和弦可以省五音', () => {
    expect(searchVoicings('F#m7b5').length).toBeGreaterThan(0);
    expect(searchVoicings('Cmaj7').length).toBeGreaterThan(0);
  });

  it('认不出的和弦返回空数组', () => {
    expect(searchVoicings('xyz')).toEqual([]);
  });
});
