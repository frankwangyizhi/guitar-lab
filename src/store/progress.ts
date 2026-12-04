export type LabelMode = 'name' | 'degree';

export type Progress = {
  completedLessons: number[];
  bestScores: { findNote: Record<string, number> };
  settings: { labelMode: LabelMode; lastKey: string };
};

export const STORAGE_KEY = 'guitar-lab:v1';

export const DEFAULT_PROGRESS: Progress = {
  completedLessons: [],
  bestScores: { findNote: {} },
  settings: { labelMode: 'name', lastKey: 'G' },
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
    if (!raw) return structuredClone(DEFAULT_PROGRESS);
    const p = JSON.parse(raw) as Partial<Progress>;
    return {
      completedLessons: Array.isArray(p.completedLessons) ? p.completedLessons : [],
      bestScores: { findNote: { ...(p.bestScores?.findNote ?? {}) } },
      settings: { ...DEFAULT_PROGRESS.settings, ...(p.settings ?? {}) },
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
