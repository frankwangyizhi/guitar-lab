import { MAX_FRET, noteAt, type FretPos } from '../theory/fretboard';

const avgFret = (ps: FretPos[]) => ps.reduce((sum, p) => sum + p.fret, 0) / ps.length;

/**
 * 在给定的几根弦上各取一个音、恰好凑齐 pcs 里全部音的所有组合（跨度 ≤ maxSpan 品），
 * 按平均品位从低到高排。用于「相邻三根弦上的三和弦」。
 */
export function triadShapes(pcs: number[], strings: number[], maxSpan = 4): FretPos[][] {
  const options = strings.map((string) => {
    const out: FretPos[] = [];
    for (let fret = 0; fret <= MAX_FRET; fret++) {
      if (pcs.includes(noteAt({ string, fret }).pc)) out.push({ string, fret });
    }
    return out;
  });
  const shapes: FretPos[][] = [];
  const walk = (i: number, cur: FretPos[]) => {
    if (i === options.length) {
      const fs = cur.map((p) => p.fret);
      const used = new Set(cur.map((p) => noteAt(p).pc));
      if (used.size === pcs.length && Math.max(...fs) - Math.min(...fs) <= maxSpan) shapes.push(cur);
      return;
    }
    for (const p of options[i]) walk(i + 1, [...cur, p]);
  };
  walk(0, []);
  return shapes.sort((a, b) => avgFret(a) - avgFret(b));
}

/** 平均品位离 near 最近的组合；near 为空时取第一个（最低的） */
export function nearestShape(shapes: FretPos[][], near: FretPos[]): FretPos[] {
  if (shapes.length === 0) return [];
  if (near.length === 0) return shapes[0];
  const target = avgFret(near);
  return shapes.reduce((best, s) => (Math.abs(avgFret(s) - target) < Math.abs(avgFret(best) - target) ? s : best));
}
