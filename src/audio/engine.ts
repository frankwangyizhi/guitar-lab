import * as Tone from 'tone';
import { noteAt, OPEN_MIDI, type FretPos } from '../theory/fretboard';
import type { Voicing } from '../voicings/types';
import { strumEvents } from './schedule';

let synths: Tone.PluckSynth[] | null = null;

/** 第一次必须在用户点击里调用（浏览器限制）。成功返回 true，之后重复调用直接返回 true */
export async function initAudio(): Promise<boolean> {
  try {
    await Tone.start();
    if (!synths) {
      // 一根弦一个合成器，这样扫弦时各弦能同时延音
      synths = OPEN_MIDI.map(() =>
        new Tone.PluckSynth({ attackNoise: 1.2, dampening: 3800, resonance: 0.96, volume: -6 }).toDestination(),
      );
    }
    return true;
  } catch {
    return false;
  }
}

const freq = (midi: number) => Tone.Frequency(midi, 'midi').toFrequency();

export async function playNote(pos: FretPos): Promise<boolean> {
  if (!(await initAudio()) || !synths) return false;
  synths[pos.string].triggerAttack(freq(noteAt(pos).midi), Tone.now());
  return true;
}

export async function strum(v: Voicing, dir: 'down' | 'up' = 'down'): Promise<boolean> {
  if (!(await initAudio()) || !synths) return false;
  const t0 = Tone.now() + 0.01;
  for (const e of strumEvents(v, dir)) {
    synths[e.string].triggerAttack(freq(e.midi), t0 + e.offsetSec);
  }
  return true;
}

export function stop(): void {
  synths?.forEach((s) => s.triggerRelease(Tone.now()));
}
