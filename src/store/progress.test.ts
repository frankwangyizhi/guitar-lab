import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PROGRESS, LEGACY_KEY, loadProgress, saveProgress, STORAGE_KEY, withFindNoteScore, withLessonComplete,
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
  it('语言默认中文；旧进度没有 lang 时当作中文；认不出的值当作中文', () => {
    expect(DEFAULT_PROGRESS.settings.lang).toBe('zh');
    const old = memoryStorage({ [STORAGE_KEY]: JSON.stringify({ completedLessons: [], settings: { labelMode: 'name', lastKey: 'G' } }) });
    expect(loadProgress(old).settings.lang).toBe('zh');
    const en = memoryStorage({ [STORAGE_KEY]: JSON.stringify({ settings: { lang: 'en' } }) });
    expect(loadProgress(en).settings.lang).toBe('en');
    const bad = memoryStorage({ [STORAGE_KEY]: JSON.stringify({ settings: { lang: 'fr' } }) });
    expect(loadProgress(bad).settings.lang).toBe('zh');
  });
  it('存储键是 v2', () => {
    expect(STORAGE_KEY).toBe('guitar-lab:v2');
    expect(LEGACY_KEY).toBe('guitar-lab:v1');
  });
  it('只有旧键时读旧进度，第 3 课及以后的课号加 1（中间插了「和弦类型」）', () => {
    const s = memoryStorage({ [LEGACY_KEY]: JSON.stringify({ ...DEFAULT_PROGRESS, completedLessons: [0, 2, 3, 6] }) });
    expect(loadProgress(s).completedLessons).toEqual([0, 2, 4, 7]);
  });
  it('新键在的时候不看旧键', () => {
    const s = memoryStorage({
      [STORAGE_KEY]: JSON.stringify({ ...DEFAULT_PROGRESS, completedLessons: [3] }),
      [LEGACY_KEY]: JSON.stringify({ ...DEFAULT_PROGRESS, completedLessons: [0, 1] }),
    });
    expect(loadProgress(s).completedLessons).toEqual([3]);
  });
  it('保存只写新键', () => {
    const s = memoryStorage();
    saveProgress(DEFAULT_PROGRESS, s);
    expect(Object.keys(s.data)).toEqual([STORAGE_KEY]);
  });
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
    expect(loadProgress(s).settings).toEqual({ labelMode: 'degree', lastKey: 'G', lang: 'zh' });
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
