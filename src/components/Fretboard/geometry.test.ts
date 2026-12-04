import { describe, expect, it } from 'vitest';
import { geometry, PAD_LEFT } from './geometry';

describe('geometry', () => {
  it('从 0 品开始：画琴枕，第一品从 1 开始', () => {
    const g = geometry([0, 15]);
    expect(g.showNut).toBe(true);
    expect(g.firstFret).toBe(1);
    expect(g.fretLineX(0)).toBe(PAD_LEFT);
  });
  it('音点在两根品丝中间', () => {
    const g = geometry([0, 15], { fretWidth: 50 });
    expect(g.noteX(3)).toBe((g.fretLineX(2) + g.fretLineX(3)) / 2);
  });
  it('空弦画在琴枕左边', () => {
    const g = geometry([0, 4]);
    expect(g.noteX(0)).toBeLessThan(g.fretLineX(0));
  });
  it('高音 E（5 号弦）在最上面', () => {
    const g = geometry([0, 4]);
    expect(g.stringY(5)).toBeLessThan(g.stringY(0));
  });
  it('从 5 品开始：不画琴枕', () => {
    const g = geometry([5, 8]);
    expect(g.showNut).toBe(false);
    expect(g.firstFret).toBe(5);
    expect(g.inlays.map((i) => i.fret)).toEqual([5, 7]);
  });
  it('12 品是双点', () => {
    expect(geometry([0, 15]).inlays.find((i) => i.fret === 12)?.double).toBe(true);
  });
});
