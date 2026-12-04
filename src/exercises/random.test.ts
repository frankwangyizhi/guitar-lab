import { describe, expect, it } from 'vitest';
import { pick, randInt, seeded, shuffle } from './random';

describe('random', () => {
  it('同一个种子给出同一串数，都在 [0, 1) 里；换种子就不同', () => {
    const a = seeded(42);
    const b = seeded(42);
    const xs = Array.from({ length: 100 }, () => a());
    expect(Array.from({ length: 100 }, () => b())).toEqual(xs);
    expect(xs.every((x) => x >= 0 && x < 1)).toBe(true);
    expect(seeded(43)()).not.toBe(xs[0]);
  });
  it('randInt 两端都取得到', () => {
    const r = seeded(7);
    expect(new Set(Array.from({ length: 500 }, () => randInt(r, 1, 3)))).toEqual(new Set([1, 2, 3]));
  });
  it('pick 取到的是数组里的元素', () => {
    expect(['a', 'b', 'c']).toContain(pick(seeded(1), ['a', 'b', 'c']));
  });
  it('shuffle 返回新数组，是原数组的一个排列，不改原数组', () => {
    const src = [1, 2, 3, 4, 5];
    const out = shuffle(seeded(3), src);
    expect(out).not.toBe(src);
    expect([...out].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5]);
    expect(src).toEqual([1, 2, 3, 4, 5]);
  });
});
