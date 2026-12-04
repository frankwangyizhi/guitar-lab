/** 课程内的位置：讲解步骤下标，或者练习 */
export type StepAt = number | 'practice';

/** 路由参数 → 位置。网址里步骤号从 1 数起；越界或格式不对返回 null */
export function parseStep(param: string | undefined, stepCount: number): StepAt | null {
  if (param === undefined) return 0;
  if (param === 'practice') return 'practice';
  if (!/^\d+$/.test(param)) return null;
  const n = Number(param);
  return n >= 1 && n <= stepCount ? n - 1 : null;
}

export function lessonPath(lessonId: number, at: StepAt): string {
  if (at === 'practice') return `/learn/${lessonId}/practice`;
  return at === 0 ? `/learn/${lessonId}` : `/learn/${lessonId}/${at + 1}`;
}

export function prevAt(at: StepAt, stepCount: number): StepAt | null {
  if (at === 'practice') return stepCount - 1;
  return at > 0 ? at - 1 : null;
}

export function nextAt(at: StepAt, stepCount: number): StepAt | null {
  if (at === 'practice') return null;
  return at < stepCount - 1 ? at + 1 : 'practice';
}
