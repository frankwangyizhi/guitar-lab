import { same, type Text } from '../i18n/text';

/** 常用和弦进行套路，级数相对大调。第 6 课和和弦进行工具页共用 */
export type Pattern = { name: Text; romans: string[] };

export const POP: Pattern = { name: same('I–V–vi–IV'), romans: ['I', 'V', 'vi', 'IV'] };
export const SAD: Pattern = { name: same('vi–IV–I–V'), romans: ['vi', 'IV', 'I', 'V'] };
export const TWO_FIVE_ONE: Pattern = { name: same('ii–V–I'), romans: ['ii', 'V', 'I'] };
export const CANON: Pattern = { name: { zh: '卡农进行', en: 'Canon progression' }, romans: ['I', 'V', 'vi', 'iii', 'IV', 'I', 'IV', 'V'] };
export const BLUES: Pattern = {
  name: { zh: '12 小节布鲁斯', en: '12-bar blues' },
  romans: ['I', 'I', 'I', 'I', 'IV', 'IV', 'I', 'I', 'V', 'IV', 'I', 'I'],
};

export const PATTERNS: readonly Pattern[] = [POP, SAD, TWO_FIVE_ONE, CANON, BLUES];
