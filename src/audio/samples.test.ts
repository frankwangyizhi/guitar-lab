import { Note } from 'tonal';
import { describe, expect, it } from 'vitest';
import { SAMPLE_FILES } from './samples';

const sampleMidis = Object.keys(SAMPLE_FILES).map((n) => Note.midi(n)!);
/** public/ 下实际存在的采样文件名 */
const filesOnDisk = Object.keys(import.meta.glob('/public/samples/guitar-acoustic/*.mp3')).map((p) => p.split('/').pop());

describe('SAMPLE_FILES', () => {
  it('每个文件都真的在 public/samples/guitar-acoustic/ 里', () => {
    expect(filesOnDisk).toHaveLength(12);
    for (const file of Object.values(SAMPLE_FILES)) expect(filesOnDisk).toContain(file);
  });
  it('键名都是合法音名，从 E2（MIDI 40）开始', () => {
    expect(sampleMidis.every((m) => Number.isInteger(m))).toBe(true);
    expect(Math.min(...sampleMidis)).toBe(40);
  });
  it('E2–D5（第 1 弦 10 品以内）每个音离最近的采样不超过 1 个半音', () => {
    for (let midi = 40; midi <= 74; midi++) {
      const nearest = Math.min(...sampleMidis.map((s) => Math.abs(s - midi)));
      expect(nearest).toBeLessThanOrEqual(1);
    }
  });
});
