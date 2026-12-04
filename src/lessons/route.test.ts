import { describe, expect, it } from 'vitest';
import { lessonPath, nextAt, parseStep, prevAt } from './route';

describe('parseStep', () => {
  it('没有步骤号就是第 1 步（下标 0）；步骤号从 1 数起', () => {
    expect(parseStep(undefined, 4)).toBe(0);
    expect(parseStep('1', 4)).toBe(0);
    expect(parseStep('4', 4)).toBe(3);
  });
  it('practice 是练习', () => {
    expect(parseStep('practice', 4)).toBe('practice');
  });
  it('越界或不是数字返回 null', () => {
    expect(['0', '5', 'x', '2a', '-1'].map((s) => parseStep(s, 4))).toEqual([null, null, null, null, null]);
  });
});

describe('lessonPath', () => {
  it('第 1 步不带步骤号，其余带', () => {
    expect(lessonPath(2, 0)).toBe('/learn/2');
    expect(lessonPath(2, 1)).toBe('/learn/2/2');
    expect(lessonPath(2, 'practice')).toBe('/learn/2/practice');
  });
});

describe('prevAt / nextAt', () => {
  it('步骤之间前后移动，最后一步之后是练习', () => {
    expect(nextAt(0, 3)).toBe(1);
    expect(nextAt(2, 3)).toBe('practice');
    expect(nextAt('practice', 3)).toBeNull();
    expect(prevAt(0, 3)).toBeNull();
    expect(prevAt(2, 3)).toBe(1);
    expect(prevAt('practice', 3)).toBe(2);
  });
});
