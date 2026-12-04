import { describe, expect, it } from 'vitest';
import { noteAt, positionsOf, samePos } from './fretboard';

describe('fretboard', () => {
  it('第 6 弦 3 品是 G', () => {
    expect(noteAt({ string: 0, fret: 3 })).toEqual({ midi: 43, pc: 7 });
  });
  it('第 1 弦空弦是高音 E（MIDI 64）', () => {
    expect(noteAt({ string: 5, fret: 0 })).toEqual({ midi: 64, pc: 4 });
  });
  it('0–12 品里 C 有 6 个位置（每根弦 1 个）', () => {
    const ps = positionsOf(0, [0, 12]);
    expect(ps).toHaveLength(6);
    expect(new Set(ps.map((p) => p.string)).size).toBe(6);
  });
  it('0–12 品里 E 有 8 个位置（两根 E 弦各 2 个）', () => {
    expect(positionsOf(4, [0, 12])).toHaveLength(8);
  });
  it('默认范围是 0–15 品', () => {
    expect(positionsOf(0).every((p) => p.fret >= 0 && p.fret <= 15)).toBe(true);
  });
});

describe('samePos', () => {
  it('弦和品都相同才算同一个位置', () => {
    expect(samePos({ string: 1, fret: 3 }, { string: 1, fret: 3 })).toBe(true);
    expect(samePos({ string: 1, fret: 3 }, { string: 2, fret: 3 })).toBe(false);
    expect(samePos({ string: 1, fret: 3 }, { string: 1, fret: 4 })).toBe(false);
  });
});
