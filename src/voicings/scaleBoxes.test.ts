import { describe, expect, it } from 'vitest';
import { MAX_FRET, noteAt, type FretPos } from '../theory/fretboard';
import { pcOf, QUALITIES, tonicName } from '../theory/notes';
import { scaleNotes } from '../theory/scales';
import { CAGED_SHAPES } from './caged';
import { scaleBox, type BoxScale } from './scaleBoxes';
import { evaluateVoicing } from './search';

const X = null;
/** 按弦分组的品位，方便和手写的 box 比对 */
const byString = (ps: FretPos[]) => [0, 1, 2, 3, 4, 5].map((s) => ps.filter((p) => p.string === s).map((p) => p.fret));

describe('scaleBox', () => {
  it('A 小调五声 E 形：5–8 品那个最常用的 box，包着 5 品的 Am 横按', () => {
    const b = scaleBox('A', 'minor pentatonic', 'E');
    expect(b?.chord.frets).toEqual([5, 7, 7, 5, 5, 5]);
    expect(byString(b!.positions)).toEqual([[5, 8], [5, 7], [5, 7], [5, 7], [5, 8], [5, 8]]);
  });

  it('G 大调五声 E 形在 2–5 品', () => {
    expect(byString(scaleBox('G', 'major pentatonic', 'E')!.positions)).toEqual([[3, 5], [2, 5], [2, 5], [2, 4], [3, 5], [3, 5]]);
  });

  it('G 大调音阶 E 形：2–5 品里的全部大调音', () => {
    expect(byString(scaleBox('G', 'major', 'E')!.positions)).toEqual([[2, 3, 5], [2, 3, 5], [2, 4, 5], [2, 4, 5], [3, 5], [2, 3, 5]]);
  });

  it('G 小调五声的五个 box 首尾相接，从低到高是 G E D C A', () => {
    const boxes = CAGED_SHAPES.map((shape) => {
      const frets = scaleBox('G', 'minor pentatonic', shape)!.positions.map((p) => p.fret);
      return { shape, lo: Math.min(...frets), hi: Math.max(...frets) };
    }).sort((a, b) => a.lo - b.lo);
    expect(boxes.map((b) => b.shape)).toEqual(['G', 'E', 'D', 'C', 'A']);
    for (let i = 1; i < boxes.length; i++) expect(boxes[i].lo).toBeLessThanOrEqual(boxes[i - 1].hi);
  });

  it('开放的 A 形放不下 box（要用到 -1 品），和弦和 box 一起高 12 品', () => {
    const b = scaleBox('A', 'major pentatonic', 'A');
    expect(b?.chord.frets).toEqual([X, 12, 14, 14, 14, 12]);
    expect(byString(b!.positions)).toEqual([[12, 14], [12, 14], [11, 14], [11, 14], [12, 14], [12, 14]]);
  });

  it('12 个根音 × 三种音阶 × 5 个形：都放得下、都是音阶音、和弦在 box 里且好按、五声每根弦 2 个音、大调每根弦 2–3 个、跨度 ≤ 4 品', () => {
    for (const quality of QUALITIES) {
      const scales: BoxScale[] = quality === 'major' ? ['major pentatonic', 'major'] : ['minor pentatonic'];
      for (const scale of scales) {
        for (let pc = 0; pc < 12; pc++) {
          const tonic = tonicName(pc, quality);
          const pcs = scaleNotes(tonic, scale).map((n) => pcOf(n));
          for (const shape of CAGED_SHAPES) {
            const b = scaleBox(tonic, scale, shape);
            expect(b, `${tonic} ${scale} ${shape}`).not.toBeNull();
            const { chord, positions } = b!;
            expect(positions.every((p) => p.fret >= 0 && p.fret <= MAX_FRET && pcs.includes(noteAt(p).pc))).toBe(true);
            chord.frets.forEach((f, string) => {
              if (f !== null) expect(positions).toContainEqual({ string, fret: f });
            });
            const root = noteAt({ string: chord.rootString, fret: chord.frets[chord.rootString]! }).pc;
            expect(evaluateVoicing(chord.frets, [], root)).not.toBeNull();
            const counts = byString(positions).map((fs) => fs.length);
            if (scale === 'major') expect(counts.every((c) => c >= 2 && c <= 3)).toBe(true);
            else expect(counts).toEqual([2, 2, 2, 2, 2, 2]);
            const frets = positions.map((p) => p.fret);
            expect(Math.max(...frets) - Math.min(...frets)).toBeLessThanOrEqual(4);
          }
        }
      }
    }
  });
});
