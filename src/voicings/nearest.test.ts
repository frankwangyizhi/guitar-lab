import { describe, expect, it } from 'vitest';
import { avgFret, nearestChain, pickNearest } from './nearest';
import { searchVoicings } from './search';
import type { Voicing } from './types';

const X = null;
const v = (frets: (number | null)[]): Voicing => ({ frets, rootString: frets.findIndex((f) => f !== null) });

describe('avgFret', () => {
  it('只算按弦的品，不算空弦和不弹的弦', () => {
    expect(avgFret(v([X, 3, 2, 0, 1, 0]))).toBe(2);
    expect(avgFret(v([0, 0, 0, 0, 0, 0]))).toBe(0);
  });
});

describe('pickNearest', () => {
  const openE = v([0, 2, 2, 1, 0, 0]); // 平均 1.67
  const barreA = v([5, 7, 7, 6, 5, 5]); // 平均 5.83
  it('没有上一个和弦时取第一个', () => {
    expect(pickNearest([barreA, openE], null)).toBe(barreA);
  });
  it('取平均品位离上一个和弦最近的', () => {
    expect(pickNearest([openE, barreA], v([3, 5, 5, 4, 3, 3]))).toBe(barreA); // 3.83：离 5.83 差 2，离 1.67 差 2.17
    expect(pickNearest([openE, barreA], v([X, 3, 2, 0, 1, 0]))).toBe(openE);
  });
  it('一样近时取排在前面的', () => {
    const low = v([X, X, 2, 2, 2, X]);
    const high = v([X, X, 4, 4, 4, X]);
    expect(pickNearest([low, high], v([X, X, 3, 3, 3, X]))).toBe(low);
  });
  it('没有候选返回 null', () => {
    expect(pickNearest([], openE)).toBeNull();
  });
});

describe('nearestChain', () => {
  it('Am F C G 用查和弦的结果：都待在开放把位附近', () => {
    expect(nearestChain(['Am', 'F', 'C', 'G'].map(searchVoicings)).map((c) => c?.frets)).toEqual([
      [X, 0, 2, 2, 1, 0],
      [1, 3, 3, 2, 1, 1],
      [X, 3, 2, 0, 1, 0],
      [3, 2, 0, 0, 0, 3],
    ]);
  });
  it('没有候选的和弦是 null，下一个和弦接着跟前一个有按法的比', () => {
    const c = v([X, 3, 2, 0, 1, 0]);
    const far = v([X, 10, 12, 12, 11, 10]);
    const near = v([X, 3, 5, 5, 5, 3]);
    expect(nearestChain([[c], [], [far, near]])).toEqual([c, null, near]);
  });
});
