import { describe, expect, it } from 'vitest';
import { chordInfo, triadSymbol } from '../theory/chords';
import { noteAt } from '../theory/fretboard';
import { pcOf, QUALITIES, tonicName } from '../theory/notes';
import { nearestShape, triadShapes } from './triads';

const G_MAJOR = [7, 11, 2]; // G B D
const STRING_SETS = [[0, 1, 2], [1, 2, 3], [2, 3, 4], [3, 4, 5]];
const frets = (shape: { fret: number }[]) => shape.map((p) => p.fret);

describe('triadShapes', () => {
  it('G 大三在第 3、2、1 弦上：三个转位，按平均品位排', () => {
    expect(triadShapes(G_MAJOR, [3, 4, 5]).map(frets)).toEqual([[4, 3, 3], [7, 8, 7], [12, 12, 10]]);
  });

  it('12 个根音 × 大小三 × 4 组弦：至少一个组合；每个组合三根弦各一个音，恰好凑齐，跨度 ≤ 4 品', () => {
    for (let pc = 0; pc < 12; pc++) {
      for (const quality of QUALITIES) {
        const notes = chordInfo(triadSymbol(tonicName(pc, quality), quality))?.notes ?? [];
        const pcs = notes.map((n) => pcOf(n) ?? -1);
        for (const strings of STRING_SETS) {
          const shapes = triadShapes(pcs, strings);
          expect(shapes.length).toBeGreaterThan(0);
          for (const shape of shapes) {
            expect(shape.map((p) => p.string)).toEqual(strings);
            expect(new Set(shape.map((p) => noteAt(p).pc))).toEqual(new Set(pcs));
            expect(Math.max(...frets(shape)) - Math.min(...frets(shape))).toBeLessThanOrEqual(4);
          }
        }
      }
    }
  });
});

describe('nearestShape', () => {
  const shapes = triadShapes(G_MAJOR, [3, 4, 5]);
  it('挑平均品位离点过的位置最近的组合', () => {
    expect(frets(nearestShape(shapes, [{ string: 3, fret: 8 }]))).toEqual([7, 8, 7]);
  });
  it('还没点过时取最低的组合；没有组合时返回空数组', () => {
    expect(frets(nearestShape(shapes, []))).toEqual([4, 3, 3]);
    expect(nearestShape([], [{ string: 3, fret: 8 }])).toEqual([]);
  });
});
