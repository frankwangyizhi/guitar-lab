import { describe, expect, it } from 'vitest';
import { scaleNotes } from './scales';

describe('scaleNotes', () => {
  it('G 大调五声', () => {
    expect(scaleNotes('G', 'major pentatonic')).toEqual(['G', 'A', 'B', 'D', 'E']);
  });
  it('F 大调用降号拼写', () => {
    expect(scaleNotes('F', 'major')).toEqual(['F', 'G', 'A', 'Bb', 'C', 'D', 'E']);
  });
});
