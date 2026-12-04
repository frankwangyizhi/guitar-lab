import * as Tone from 'tone';
import { noteAt, STRING_COUNT, type FretPos } from '../theory/fretboard';
import type { Voicing } from '../voicings/types';
import { renderPluck } from './pluck';
import { strumEvents } from './schedule';

/** 每根弦的音量。六根弦一起响时总和不超过 1.5，再由限幅器兜底 */
const VOICE_GAIN = 0.25;
/** 同一根弦被再次拨动时，前一个音用多长时间淡出 */
const RESTRIKE_FADE_SEC = 0.03;

let bus: Tone.Gain | null = null;
const buffers = new Map<number, Tone.ToneAudioBuffer>();
/** 每根弦当前在响的音，真吉他一根弦同时只能响一个音 */
const ringing: (Tone.ToneBufferSource | null)[] = Array(STRING_COUNT).fill(null);

/** 第一次必须在用户点击里调用（浏览器限制）。成功返回 true，之后重复调用直接返回 true */
export async function initAudio(): Promise<boolean> {
  try {
    await Tone.start();
    if (!bus) bus = new Tone.Gain(VOICE_GAIN).connect(new Tone.Limiter(-1).toDestination());
    return true;
  } catch {
    return false;
  }
}

/** 每个音高只合成一次，之后复用 */
function bufferFor(midi: number): Tone.ToneAudioBuffer {
  let b = buffers.get(midi);
  if (!b) {
    const freq = 440 * 2 ** ((midi - 69) / 12);
    b = Tone.ToneAudioBuffer.fromArray(renderPluck(freq, { sampleRate: Tone.getContext().sampleRate, seed: midi }));
    buffers.set(midi, b);
  }
  return b;
}

function pluck(string: number, midi: number, time: number): void {
  if (!bus) return;
  ringing[string]?.stop(time);
  const src = new Tone.ToneBufferSource({ url: bufferFor(midi), fadeOut: RESTRIKE_FADE_SEC }).connect(bus);
  src.onended = () => {
    if (ringing[string] === src) ringing[string] = null;
    src.dispose();
  };
  src.start(time);
  ringing[string] = src;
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

export function stop(): void {
  const now = Tone.now();
  for (const src of ringing) src?.stop(now);
}
