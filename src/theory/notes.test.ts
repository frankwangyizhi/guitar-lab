import { describe, expect, it } from 'vitest';
import { degreeLabel, intervalLabel, pcOf, prefersFlats, prettyNote, spellPc, tonicName } from './notes';

describe('notes', () => {
  it('pcOf', () => {
    expect(pcOf('Bb')).toBe(10);
    expect(pcOf('A#')).toBe(10);
    expect(pcOf('Cb')).toBe(11);
    expect(pcOf('H')).toBeNull();
  });
  it('prettyNote', () => {
    expect(prettyNote('Bb')).toBe('B♭');
    expect(prettyNote('F#')).toBe('F♯');
    expect(prettyNote('B')).toBe('B');
    expect(prettyNote('Bbb')).toBe('B𝄫');
  });
  it('spellPc', () => {
    expect(spellPc(10)).toBe('A#');
    expect(spellPc(10, true)).toBe('Bb');
  });
  it('intervalLabel', () => {
    expect(['1P', '3m', '5P', '3M', '5d', '5A', '7m', '7M', '7d', '9M', '4P', '8P'].map(intervalLabel))
      .toEqual(['1', '♭3', '5', '3', '♭5', '♯5', '♭7', '7', '𝄫7', '9', '4', '1']);
  });
  it('degreeLabel', () => {
    expect(degreeLabel(10, 7)).toBe('♭3'); // B♭ 相对 G
    expect(degreeLabel(2, 7)).toBe('5'); // D 相对 G
    expect(degreeLabel(7, 7)).toBe('1');
  });
});

const PCS = Array.from({ length: 12 }, (_, i) => i);

describe('tonicName', () => {
  it('大三/大调：黑键用降号，F♯ 例外', () => {
    expect(PCS.map((pc) => tonicName(pc, 'major'))).toEqual(['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']);
  });
  it('小三/小调：C♯、G♯ 用升号，E♭、B♭ 用降号', () => {
    expect(PCS.map((pc) => tonicName(pc, 'minor'))).toEqual(['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B']);
  });
  it('超出 0–11 按模 12 处理', () => {
    expect(tonicName(13, 'major')).toBe('Db');
    expect(tonicName(-1, 'minor')).toBe('B');
  });
});

describe('prefersFlats', () => {
  it('F 和带降号的调，调外音用降号拼', () => {
    expect(['F', 'Bb', 'Eb', 'G', 'F#', 'C#', 'B'].map(prefersFlats)).toEqual([true, true, true, false, false, false, false]);
  });
});
