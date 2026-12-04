import { describe, expect, it } from 'vitest';
import { CHORD_TYPES, chordInfo, chordSymbolOf } from '../theory/chords';
import { MAX_FRET, noteAt } from '../theory/fretboard';
import { pcOf } from '../theory/notes';
import { powerChords, typeShape } from './typeShapes';
import type { Voicing } from './types';

const pcsOf = (v: Voicing) =>
  new Set(v.frets.flatMap((fret, string) => (fret === null ? [] : [noteAt({ string, fret }).pc])));
const onBoard = (v: Voicing) => v.frets.every((f) => f === null || (f >= 0 && f <= MAX_FRET));

describe('typeShape', () => {
  it('13 种类型 × 12 个根音：恰好是和弦的全部音，根音在第 5 弦，都在指板上', () => {
    for (let pc = 0; pc < 12; pc++) {
      for (const t of CHORD_TYPES) {
        const symbol = chordSymbolOf(pc, t);
        const v = typeShape(pc, t.suffix);
        const info = chordInfo(symbol);
        expect(pcsOf(v), symbol).toEqual(new Set(info?.notes.map((n) => pcOf(n))));
        expect(v.frets[0]).toBeNull();
        expect(v.rootString).toBe(1);
        expect(noteAt({ string: 1, fret: v.frets[1] ?? -1 }).pc).toBe(pc);
        expect(onBoard(v), symbol).toBe(true);
      }
    }
  });
  it('C：根音在第 5 弦 3 品', () => {
    expect(typeShape(0, '').frets).toEqual([null, 3, 5, 5, 5, 3]);
    expect(typeShape(0, 'sus4').frets).toEqual([null, 3, 5, 5, 6, 3]);
    expect(typeShape(0, 'dim7').frets).toEqual([null, 3, 4, 5, 4, 5]);
  });
  it('A 在开放把位：Aadd9 = x02420', () => {
    expect(typeShape(9, 'add9').frets).toEqual([null, 0, 2, 4, 2, 0]);
  });
  it('没有的后缀报错', () => {
    expect(() => typeShape(0, 'xyz')).toThrow();
  });
});

describe('powerChords', () => {
  it('C5：第 5 弦 3 品的在前，第 6 弦 8 品的在后', () => {
    expect(powerChords(0).map((v) => v.frets)).toEqual([
      [null, 3, 5, 5, null, null],
      [8, 10, 10, null, null, null],
    ]);
  });
  it('E5：第 6 弦空弦的在前', () => {
    expect(powerChords(4).map((v) => v.frets)).toEqual([
      [0, 2, 2, null, null, null],
      [null, 7, 9, 9, null, null],
    ]);
  });
  it('12 个根音：只有根音和五音，都在指板上', () => {
    for (let pc = 0; pc < 12; pc++) {
      for (const v of powerChords(pc)) {
        expect(pcsOf(v)).toEqual(new Set([pc, (pc + 7) % 12]));
        expect(onBoard(v)).toBe(true);
      }
    }
  });
});
