import { describe, expect, it } from 'vitest';
import { parseRichText } from './parse';

describe('parseRichText', () => {
  it('空行分段，单个换行保留，**粗体**；每行首尾空格去掉', () => {
    expect(parseRichText('\n  第一段 **粗体** 字\n  第二行\n\n  第二段\n')).toEqual([
      [
        [{ text: '第一段 ', bold: false }, { text: '粗体', bold: true }, { text: ' 字', bold: false }],
        [{ text: '第二行', bold: false }],
      ],
      [[{ text: '第二段', bold: false }]],
    ]);
  });
});
