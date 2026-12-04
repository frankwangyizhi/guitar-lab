import { describe, expect, it } from 'vitest';
import { voicingPosition, voicingRange, voicingStartFret } from './range';

describe('voicing range', () => {
  it('开放 C：起始 1 品，显示 0–4 品', () => {
    const c = { frets: [null, 3, 2, 0, 1, 0], rootString: 1 };
    expect(voicingStartFret(c)).toBe(1);
    expect(voicingRange(c)).toEqual([0, 4]);
  });
  it('8 品横按：显示 8–11 品', () => {
    const v = { frets: [8, 10, 10, 9, 8, 8], rootString: 0 };
    expect(voicingStartFret(v)).toBe(8);
    expect(voicingRange(v)).toEqual([8, 11]);
  });
  it('把位：带空弦的算开放把位（0），否则是起始品', () => {
    expect(voicingPosition({ frets: [null, 3, 2, 0, 1, 0], rootString: 1 })).toBe(0);
    expect(voicingPosition({ frets: [3, 2, 0, 0, 0, 3], rootString: 0 })).toBe(0); // 最低按 2 品，但有空弦
    expect(voicingPosition({ frets: [1, 3, 3, 2, 1, 1], rootString: 0 })).toBe(1);
    expect(voicingPosition({ frets: [8, 10, 10, 9, 8, 8], rootString: 0 })).toBe(8);
  });
});
