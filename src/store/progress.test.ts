import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PROGRESS, loadProgress, saveProgress, STORAGE_KEY, withFindNoteScore, withLessonComplete,
} from './progress';

function memoryStorage(initial: Record<string, string> = {}) {
  const data = { ...initial };
  return {
    getItem: (k: string) => data[k] ?? null,
    setItem: (k: string, v: string) => {
      data[k] = v;
    },
    data,
  };
}

describe('progress store', () => {
  it('没有存储时返回默认值', () => {
    expect(loadProgress(undefined)).toEqual(DEFAULT_PROGRESS);
  });
  it('存了再读，内容一致', () => {
    const s = memoryStorage();
    const p = { ...DEFAULT_PROGRESS, completedLessons: [0, 1] };
    saveProgress(p, s);
    expect(loadProgress(s)).toEqual(p);
  });
  it('JSON 损坏时返回默认值', () => {
    expect(loadProgress(memoryStorage({ [STORAGE_KEY]: '{oops' }))).toEqual(DEFAULT_PROGRESS);
  });
  it('缺字段时用默认值补齐', () => {
    const s = memoryStorage({ [STORAGE_KEY]: JSON.stringify({ settings: { labelMode: 'degree' } }) });
    expect(loadProgress(s).settings).toEqual({ labelMode: 'degree', lastKey: 'G' });
  });
  it('写入抛错时不报错', () => {
    const s = { getItem: () => null, setItem: () => { throw new Error('quota'); } };
    expect(() => saveProgress(DEFAULT_PROGRESS, s)).not.toThrow();
  });
  it('返回的默认值是副本，改它不影响 DEFAULT_PROGRESS', () => {
    const p = loadProgress(undefined);
    p.completedLessons.push(3);
    expect(DEFAULT_PROGRESS.completedLessons).toEqual([]);
  });
});

describe('进度更新', () => {
  it('withLessonComplete：加进去并排好序；已经完成的原样返回；不改默认值', () => {
    const p = withLessonComplete(withLessonComplete(DEFAULT_PROGRESS, 2), 0);
    expect(p.completedLessons).toEqual([0, 2]);
    expect(withLessonComplete(p, 2)).toBe(p);
    expect(DEFAULT_PROGRESS.completedLessons).toEqual([]);
  });
  it('withFindNoteScore：只在分数更高时更新', () => {
    const p = withFindNoteScore(DEFAULT_PROGRESS, 'E', 5);
    expect(p.bestScores.findNote).toEqual({ E: 5 });
    expect(withFindNoteScore(p, 'E', 3)).toBe(p);
    expect(withFindNoteScore(p, 'E', 7).bestScores.findNote).toEqual({ E: 7 });
    expect(withFindNoteScore(p, 'C', -2).bestScores.findNote).toEqual({ E: 5, C: -2 });
    expect(DEFAULT_PROGRESS.bestScores.findNote).toEqual({});
  });
});
