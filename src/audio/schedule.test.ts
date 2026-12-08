import { describe, expect, it } from 'vitest';
import { clampBpm, overChordsPlan, progressionBeats, sequenceEvents, strumEvents, STRUM_GAP_SEC } from './schedule';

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

describe('progressionBeats', () => {
  it('每个和弦一小节 4 拍，位置写成 小节:拍:0', () => {
    const beats = progressionBeats(2);
    expect(beats).toHaveLength(8);
    expect(beats[0]).toEqual({ chord: 0, beat: 0, at: '0:0:0' });
    expect(beats[5]).toEqual({ chord: 1, beat: 1, at: '1:1:0' });
  });
  it('没有和弦就没有拍子', () => {
    expect(progressionBeats(0)).toEqual([]);
  });
});

describe('clampBpm', () => {
  it('限制在 40–160 并取整', () => {
    expect(clampBpm(20)).toBe(40);
    expect(clampBpm(200)).toBe(160);
    expect(clampBpm(99.6)).toBe(100);
  });
});

describe('overChordsPlan', () => {
  it('两个和弦、15 个音：4 小节，和弦每小节换一个、第 1、3 拍各扫一次，音每拍一个', () => {
    const p = overChordsPlan(2, 15);
    expect(p.end).toBe('4:0:0');
    expect(p.chords.map((c) => [c.chord, c.at])).toEqual([
      [0, '0:0:0'], [0, '0:2:0'], [1, '1:0:0'], [1, '1:2:0'], [0, '2:0:0'], [0, '2:2:0'], [1, '3:0:0'], [1, '3:2:0'],
    ]);
    expect(p.notes).toHaveLength(15);
    expect(p.notes[0]).toEqual({ note: 0, at: '0:0:0' });
    expect(p.notes[14]).toEqual({ note: 14, at: '3:2:0' });
  });
  it('三个和弦循环：第 4 小节回到第一个', () => {
    expect(overChordsPlan(3, 15).chords.filter((c) => c.at.endsWith(':0:0')).map((c) => c.chord)).toEqual([0, 1, 2, 0]);
  });
  it('没有和弦就只弹音', () => {
    const p = overChordsPlan(0, 4);
    expect(p.chords).toEqual([]);
    expect(p.end).toBe('1:0:0');
  });
});
