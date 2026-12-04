import { describe, expect, it } from 'vitest';
import { renderPluck } from './pluck';

const SR = 44100;
const mtof = (m: number) => 440 * 2 ** ((m - 69) / 12);

/** 自相关 + 抛物线插值估计基频 */
function estimatePitch(x: Float32Array, f0: number): number {
  const start = Math.floor(0.1 * SR);
  const n = 8192;
  const w = x.subarray(start, start + n);
  const lo = Math.floor(SR / (f0 * 1.2));
  const hi = Math.ceil(SR / (f0 / 1.2));
  const r: number[] = [];
  for (let t = lo - 1; t <= hi + 1; t++) {
    let s = 0;
    for (let i = 0; i + t < n; i++) s += w[i] * w[i + t];
    r.push(s / (n - t));
  }
  let bi = 1;
  for (let i = 1; i < r.length - 1; i++) if (r[i] > r[bi]) bi = i;
  const [a, b, c] = [r[bi - 1], r[bi], r[bi + 1]];
  const lag = lo - 1 + bi + (0.5 * (a - c)) / (a - 2 * b + c);
  return SR / lag;
}

/** 从最响处衰减 dB 分贝所需的秒数（20 ms 一帧算 RMS） */
function timeToDrop(x: Float32Array, dB: number): number {
  const frame = Math.floor(0.02 * SR);
  const rms: number[] = [];
  for (let i = 0; i + frame <= x.length; i += frame) {
    let s = 0;
    for (let j = 0; j < frame; j++) s += x[i + j] ** 2;
    rms.push(Math.sqrt(s / frame));
  }
  const peakIdx = rms.indexOf(Math.max(...rms));
  const target = rms[peakIdx] * 10 ** (-dB / 20);
  const idx = rms.findIndex((v, i) => i > peakIdx && v < target);
  return idx < 0 ? Infinity : (idx - peakIdx) * 0.02;
}

/** 第 k 次泛音相对基频的分贝数（加汉宁窗的单频 DFT） */
function harmonicDb(x: Float32Array, f0: number, startSec: number, lenSec: number, k: number): number {
  const amp = (f: number) => {
    const s0 = Math.floor(startSec * SR);
    const n = Math.floor(lenSec * SR);
    let re = 0;
    let im = 0;
    for (let i = 0; i < n; i++) {
      const win = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1));
      const ph = (2 * Math.PI * f * i) / SR;
      re += x[s0 + i] * win * Math.cos(ph);
      im -= x[s0 + i] * win * Math.sin(ph);
    }
    return Math.hypot(re, im);
  };
  return 20 * Math.log10(amp(f0 * k) / amp(f0));
}

describe('renderPluck', () => {
  // 六根空弦，以及第 1 弦 3、7、12、15 品
  it.each([40, 45, 50, 55, 59, 64, 67, 71, 76, 79])('MIDI %i 音准在 ±3 音分以内', (midi) => {
    const f0 = mtof(midi);
    const x = renderPluck(f0, { sampleRate: SR, seed: 1 });
    const cents = 1200 * Math.log2(estimatePitch(x, f0) / f0);
    expect(Math.abs(cents)).toBeLessThan(3);
  });

  it('高低音弦余音长度相近：衰减 40 dB 的时间相差不到 2 倍', () => {
    const times = [40, 64, 79].map((m) => timeToDrop(renderPluck(mtof(m), { sampleRate: SR, seed: 1 }), 40));
    for (const t of times) expect(t).toBeGreaterThan(1);
    expect(Math.max(...times) / Math.min(...times)).toBeLessThan(2);
  });

  it('不刺耳：低音 E 在 0.2 秒时，第 10 泛音比基频低 20 dB 以上', () => {
    const f0 = mtof(40);
    const x = renderPluck(f0, { sampleRate: SR, seed: 1 });
    expect(harmonicDb(x, f0, 0.2, 0.2, 10)).toBeLessThan(-20);
  });

  it.each([40, 45, 50, 55, 59, 64, 76])('MIDI %i 刚拨弦时基频最强：第 2–6 泛音都比基频弱', (midi) => {
    const f0 = mtof(midi);
    for (const seed of [1, 2, 3]) {
      const x = renderPluck(f0, { sampleRate: SR, seed });
      for (let k = 2; k <= 6; k++) expect(harmonicDb(x, f0, 0.02, 0.15, k)).toBeLessThan(-1);
    }
  });

  it('越弹越圆：第 6 泛音 1 秒后的相对强度比刚拨弦时低', () => {
    const f0 = mtof(50);
    const x = renderPluck(f0, { sampleRate: SR, seed: 1 });
    expect(harmonicDb(x, f0, 1.0, 0.2, 6)).toBeLessThan(harmonicDb(x, f0, 0.02, 0.2, 6) - 6);
  });

  it('峰值归一化到 1，没有 NaN，直流接近 0', () => {
    const x = renderPluck(mtof(45), { sampleRate: SR, seed: 2 });
    let peak = 0;
    let sum = 0;
    for (const v of x) {
      expect(Number.isFinite(v)).toBe(true);
      peak = Math.max(peak, Math.abs(v));
      sum += v;
    }
    expect(peak).toBeCloseTo(1, 5);
    expect(Math.abs(sum / x.length)).toBeLessThan(0.01);
  });

  it('结尾淡出到 0，不会咔嗒一声', () => {
    const x = renderPluck(mtof(40), { sampleRate: SR, seed: 1 });
    expect(Math.abs(x[x.length - 1])).toBeLessThan(1e-6);
  });

  it('同一个 seed 结果相同，不同 seed 结果不同', () => {
    const a = renderPluck(mtof(55), { sampleRate: SR, seed: 3 });
    const b = renderPluck(mtof(55), { sampleRate: SR, seed: 3 });
    const c = renderPluck(mtof(55), { sampleRate: SR, seed: 4 });
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
  });
});
