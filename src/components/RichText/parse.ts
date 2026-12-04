export type Segment = { text: string; bold: boolean };

/** 讲解文字：空行分段，段内换行保留，**粗体**。返回 段 → 行 → 片段 */
export function parseRichText(src: string): Segment[][][] {
  return src.trim().split(/\n\s*\n/).map((para) => para.split('\n').map((line) => parseLine(line.trim())));
}

function parseLine(line: string): Segment[] {
  return line
    .split(/(\*\*[^*]+\*\*)/)
    .filter((part) => part !== '')
    .map((part) =>
      part.startsWith('**') && part.endsWith('**') && part.length > 4
        ? { text: part.slice(2, -2), bold: true }
        : { text: part, bold: false },
    );
}
