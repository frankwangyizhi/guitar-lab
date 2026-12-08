import { describe, expect, it } from 'vitest';
import { chordInfo } from '../theory/chords';
import { chordToneMarks, noteSetMarks, roleOfInterval, voicingMarks } from './index';

const gm = chordInfo('Gm')!;

describe('roleOfInterval', () => {
  it('按度数分角色', () => {
    expect(['1P', '3m', '3M', '5P', '5d', '7m', '9M', '4P'].map(roleOfInterval))
      .toEqual(['root', 'third', 'third', 'fifth', 'fifth', 'seventh', 'other', 'other']);
  });
});

describe('voicingMarks', () => {
  const v = { frets: [3, 5, 5, 3, 3, 3], rootString: 0 }; // Gm E 型横按
  it('音名模式：B♭ 用降号拼写', () => {
    const ms = voicingMarks(v, gm, 'name');
    expect(ms.map((m) => m.label)).toEqual(['G', 'D', 'G', 'B♭', 'D', 'G']);
    expect(ms[0]).toMatchObject({ id: 's0', role: 'root', pos: { string: 0, fret: 3 } });
  });
  it('级数模式', () => {
    expect(voicingMarks(v, gm, 'degree').map((m) => m.label)).toEqual(['1', '5', '1', '♭3', '5', '1']);
  });
  it('跳过不弹的弦', () => {
    expect(voicingMarks({ frets: [null, null, 0, 2, 3, 1], rootString: 2 }, chordInfo('Dm')!, 'name')).toHaveLength(4);
  });
  it('斜杠和弦的低音：角色 other，级数按根音算', () => {
    const ms = voicingMarks({ frets: [null, 2, 0, 0, 0, 3], rootString: 1 }, chordInfo('G/B')!, 'degree');
    expect(ms[0]).toMatchObject({ label: '3', role: 'third' });
  });
});

describe('chordToneMarks', () => {
  it('Gm 在 0–12 品的所有组成音位置', () => {
    const ms = chordToneMarks(gm, 'name', [0, 12]);
    expect(ms.length).toBeGreaterThan(15);
    expect(new Set(ms.map((m) => m.label))).toEqual(new Set(['G', 'B♭', 'D']));
  });
});

describe('noteSetMarks', () => {
  it('G 大调五声：主音为 root，级数标签', () => {
    const ms = noteSetMarks(['G', 'A', 'B', 'D', 'E'], 'G', 'degree', [0, 4]);
    expect(ms.filter((m) => m.role === 'root').every((m) => m.label === '1')).toBe(true);
    expect(new Set(ms.map((m) => m.label))).toEqual(new Set(['1', '2', '3', '5', '6']));
  });
  it('级数按拼法算：G Lydian 的 C♯ 是 ♯4，不是 ♭5', () => {
    const ms = noteSetMarks(['G', 'A', 'B', 'C#', 'D', 'E', 'F#'], 'G', 'degree', [0, 4]);
    expect(new Set(ms.map((m) => m.label))).toEqual(new Set(['1', '2', '3', '♯4', '5', '6', '7']));
  });
});
