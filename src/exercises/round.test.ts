import { describe, expect, it } from 'vitest';
import { seeded } from './random';
import { choiceFrom, makeRound, passed, ROUND_SIZE } from './round';
import { same } from '../i18n/text';
import type { Question } from './types';

const dummy: Question = { kind: 'choice', prompt: same('p'), options: [], answer: 0, explain: same('e') };

describe('round', () => {
  it('makeRound 出 5 题，第 i 题拿到下标 i', () => {
    const seen: number[] = [];
    const qs = makeRound((_, i) => {
      seen.push(i);
      return dummy;
    }, seeded(1));
    expect(qs).toHaveLength(ROUND_SIZE);
    expect(seen).toEqual([0, 1, 2, 3, 4]);
  });
  it('答对 4 题及以上过关', () => {
    expect(passed([true, true, true, true, false])).toBe(true);
    expect(passed([true, true, true, false, false])).toBe(false);
  });
  it('choiceFrom：4 个不重复的选项，answer 指向正确答案；干扰项里的重复和正确答案本身会被去掉', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const { options, answer } = choiceFrom(seeded(seed), same('G'), ['Gm', 'A', 'F', 'C', 'G', 'A'].map(same));
      expect(options).toHaveLength(4);
      expect(new Set(options.map((o) => o.zh)).size).toBe(4);
      expect(options[answer]).toEqual(same('G'));
    }
  });
});
