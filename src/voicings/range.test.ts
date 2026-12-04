import { describe, expect, it } from 'vitest';
import { voicingRange, voicingStartFret } from './range';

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
});
