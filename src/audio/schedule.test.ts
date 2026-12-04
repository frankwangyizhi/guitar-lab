import { describe, expect, it } from 'vitest';
import { sequenceEvents, strumEvents, STRUM_GAP_SEC } from './schedule';

const C = { frets: [null, 3, 2, 0, 1, 0], rootString: 1 };

describe('strumEvents', () => {
  it('下扫：从低音弦到高音弦，跳过不弹的弦', () => {
    const ev = strumEvents(C, 'down');
    expect(ev.map((e) => e.string)).toEqual([1, 2, 3, 4, 5]);
    expect(ev.map((e) => e.midi)).toEqual([48, 52, 55, 60, 64]);
    expect(ev[1].offsetSec).toBeCloseTo(STRUM_GAP_SEC);
  });
  it('上扫：顺序相反，第一个音从 0 开始', () => {
    const ev = strumEvents(C, 'up');
    expect(ev.map((e) => e.string)).toEqual([5, 4, 3, 2, 1]);
    expect(ev[0].offsetSec).toBe(0);
  });
});

describe('sequenceEvents', () => {
  it('按顺序一个接一个，间隔固定', () => {
    expect(sequenceEvents([{ string: 0, fret: 3 }, { string: 1, fret: 2 }], 0.5)).toEqual([
      { string: 0, midi: 43, offsetSec: 0 },
      { string: 1, midi: 47, offsetSec: 0.5 },
    ]);
  });
});
