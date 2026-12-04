import type { Lang } from '../i18n/text';
export type LabelMode = 'name' | 'degree';

export type Progress = {
  completedLessons: number[];
  bestScores: { findNote: Record<string, number> };
  settings: { labelMode: LabelMode; lastKey: string; lang: Lang };
};

export const STORAGE_KEY = 'guitar-lab:v2';
/** 加第 3 课「和弦类型」之前的存储键：那时的第 3–6 课现在是第 4–7 课 */
export const LEGACY_KEY = 'guitar-lab:v1';
const fromLegacy = (ids: number[]) => ids.map((id) => (id >= 3 ? id + 1 : id));

export const DEFAULT_PROGRESS: Progress = {
  completedLessons: [],
  bestScores: { findNote: {} },
  settings: { labelMode: 'name', lastKey: 'G', lang: 'zh' },
};

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

function defaultStorage(): StorageLike | undefined {
  try {
    return typeof localStorage === 'undefined' ? undefined : localStorage;
  } catch {
    return undefined;
  }
}

/** 读失败、解析失败、字段缺失都回落到默认值 */
export function loadProgress(storage: StorageLike | undefined = defaultStorage()): Progress {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    const legacy = raw ? null : storage?.getItem(LEGACY_KEY);
    const text = raw || legacy;
    if (!text) return structuredClone(DEFAULT_PROGRESS);
    const p = JSON.parse(text) as Partial<Progress>;
    const ids = Array.isArray(p.completedLessons) ? p.completedLessons : [];
    return {
      completedLessons: legacy ? fromLegacy(ids) : ids,
      bestScores: { findNote: { ...(p.bestScores?.findNote ?? {}) } },
      settings: {
        ...DEFAULT_PROGRESS.settings,
        ...(p.settings ?? {}),
        lang: p.settings?.lang === 'en' ? 'en' : 'zh',
      },
    };
  } catch {
    return structuredClone(DEFAULT_PROGRESS);
  }
}

/** 写失败（无痕模式、存储满）时静默忽略 */
export function saveProgress(p: Progress, storage: StorageLike | undefined = defaultStorage()): void {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {
    // 不保存进度，不报错
  }
}

/** 标记某课完成；已经完成就原样返回 */
export function withLessonComplete(p: Progress, id: number): Progress {
  if (p.completedLessons.includes(id)) return p;
  return { ...p, completedLessons: [...p.completedLessons, id].sort((a, b) => a - b) };
}

/** 记录第 0 课某个音的得分，只保留最高分；没有刷新纪录就原样返回 */
export function withFindNoteScore(p: Progress, note: string, score: number): Progress {
  const best = p.bestScores.findNote[note];
  if (best !== undefined && best >= score) return p;
  return { ...p, bestScores: { ...p.bestScores, findNote: { ...p.bestScores.findNote, [note]: score } } };
}
