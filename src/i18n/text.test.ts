import { describe, expect, it } from 'vitest';
import { pick, same } from './text';

describe('Text', () => {
  it('pick 取对应语言', () => {
    expect(pick({ zh: '课程', en: 'Lessons' }, 'en')).toBe('Lessons');
    expect(pick({ zh: '课程', en: 'Lessons' }, 'zh')).toBe('课程');
  });
  it('same：两种语言一样', () => {
    expect(same('C♯m7')).toEqual({ zh: 'C♯m7', en: 'C♯m7' });
  });
});
