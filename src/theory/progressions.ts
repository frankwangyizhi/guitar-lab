/** 常用和弦进行套路，级数相对大调。第 6 课和和弦进行工具页共用 */
export type Pattern = { name: string; romans: string[] };

export const POP: Pattern = { name: 'I–V–vi–IV', romans: ['I', 'V', 'vi', 'IV'] };
export const SAD: Pattern = { name: 'vi–IV–I–V', romans: ['vi', 'IV', 'I', 'V'] };
export const TWO_FIVE_ONE: Pattern = { name: 'ii–V–I', romans: ['ii', 'V', 'I'] };
export const CANON: Pattern = { name: '卡农进行', romans: ['I', 'V', 'vi', 'iii', 'IV', 'I', 'IV', 'V'] };
export const BLUES: Pattern = {
  name: '12 小节布鲁斯',
  romans: ['I', 'I', 'I', 'I', 'IV', 'IV', 'I', 'I', 'V', 'IV', 'I', 'I'],
};

export const PATTERNS: readonly Pattern[] = [POP, SAD, TWO_FIVE_ONE, CANON, BLUES];
