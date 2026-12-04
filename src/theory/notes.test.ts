import { describe, expect, it } from 'vitest';
import { degreeLabel, intervalLabel, pcOf, prettyNote, spellPc } from './notes';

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
