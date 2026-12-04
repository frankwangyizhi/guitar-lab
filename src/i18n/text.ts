export type Lang = 'zh' | 'en';

/** 一段给人看的文字的两种语言 */
export type Text = { zh: string; en: string };

/** 两种语言写法一样的文字（和弦名、音名） */
export const same = (s: string): Text => ({ zh: s, en: s });

export const pick = (text: Text, lang: Lang): string => text[lang];
