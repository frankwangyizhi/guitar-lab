import * as Tone from 'tone';
import { noteAt, STRING_COUNT, type FretPos } from '../theory/fretboard';
import type { Voicing } from '../voicings/types';
import { SAMPLE_BASE_URL, SAMPLE_FILES } from './samples';
import { sequenceEvents, strumEvents } from './schedule';

/** 六根弦一起响时留出余量，再由限幅器兜底 */
const VOLUME_DB = -8;
/** 同一根弦被再次拨动时，前一个音用多长时间淡出 */
const RESTRIKE_RELEASE_SEC = 0.08;

let loading: Promise<Tone.Sampler> | null = null;
let sampler: Tone.Sampler | null = null;
/** 每根弦当前在响的音（MIDI），真吉他一根弦同时只能响一个音 */
const ringing: (number | null)[] = Array(STRING_COUNT).fill(null);

function loadSampler(): Promise<Tone.Sampler> {
  return new Promise((resolve, reject) => {
    const limiter = new Tone.Limiter(-1).toDestination();
    const s: Tone.Sampler = new Tone.Sampler({
      urls: SAMPLE_FILES,
      baseUrl: SAMPLE_BASE_URL,
      release: RESTRIKE_RELEASE_SEC,
      volume: VOLUME_DB,
      onload: () => resolve(s),
      onerror: (e) => reject(e),
    }).connect(limiter);
  });
}

/**
 * 第一次必须在用户点击里调用（浏览器限制），会等采样加载完。
 * 成功返回 true；加载失败返回 false，下次调用会重新尝试加载。
 */
export async function initAudio(): Promise<boolean> {
  try {
    await Tone.start();
    loading ??= loadSampler();
    sampler = await loading;
    return true;
  } catch {
    loading = null;
    return false;
  }
}

const freq = (midi: number) => Tone.Frequency(midi, 'midi').toFrequency();

function pluck(string: number, midi: number, time: number): void {
  if (!sampler) return;
  const prev = ringing[string];
  if (prev !== null) sampler.triggerRelease(freq(prev), time);
  sampler.triggerAttack(freq(midi), time);
  ringing[string] = midi;
}

export async function playNote(pos: FretPos): Promise<boolean> {
  if (!(await initAudio())) return false;
  pluck(pos.string, noteAt(pos).midi, Tone.now());
  return true;
}

export async function strum(v: Voicing, dir: 'down' | 'up' = 'down'): Promise<boolean> {
  if (!(await initAudio())) return false;
  const t0 = Tone.now() + 0.01;
  for (const e of strumEvents(v, dir)) pluck(e.string, e.midi, t0 + e.offsetSec);
  return true;
}

/** 一个接一个弹（音程、琶音示范） */
export async function playSequence(positions: FretPos[]): Promise<boolean> {
  if (!(await initAudio())) return false;
  const t0 = Tone.now() + 0.01;
  for (const e of sequenceEvents(positions)) pluck(e.string, e.midi, t0 + e.offsetSec);
  return true;
}

export function stop(): void {
  sampler?.releaseAll();
  ringing.fill(null);
}
