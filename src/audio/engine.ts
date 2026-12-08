import * as Tone from 'tone';
import { noteAt, STRING_COUNT, type FretPos } from '../theory/fretboard';
import type { Voicing } from '../voicings/types';
import { SAMPLE_BASE_URL, SAMPLE_FILES } from './samples';
import { clampBpm, overChordsPlan, progressionBeats, sequenceEvents, strumEvents } from './schedule';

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

/**
 * 播放一串和弦：每个和弦一小节（4 拍），每拍下扫一次；null 的那一小节不出声。
 * onChord(i) 在第 i 个和弦响起时调用（和声音同步，用来高亮、换指板）；不循环时放完调用 onChord(null)。
 * 再次调用会先停掉正在播的。
 */
export async function playProgression(
  voicings: (Voicing | null)[],
  bpm: number,
  loop: boolean,
  onChord: (i: number | null) => void,
): Promise<boolean> {
  if (!(await initAudio())) return false;
  stop();
  const transport = Tone.getTransport();
  transport.bpm.value = clampBpm(bpm);
  for (const b of progressionBeats(voicings.length)) {
    const v = voicings[b.chord];
    transport.schedule((time) => {
      if (v) for (const e of strumEvents(v, 'down')) pluck(e.string, e.midi, time + e.offsetSec);
      if (b.beat === 0) atAudioTime(time, () => onChord(b.chord));
    }, b.at);
  }
  const end = `${voicings.length}:0:0`;
  if (loop) {
    transport.loopStart = 0;
    transport.loopEnd = end;
    transport.loop = true;
  } else {
    // 放完只停走带，最后一个和弦让它自然响完
    transport.schedule((time) => atAudioTime(time, () => {
      haltTransport();
      onChord(null);
    }), end);
  }
  transport.start('+0.05');
  return true;
}

/** 伴奏和弦比音阶轻 */
const BACKING_VELOCITY = 0.6;

/**
 * 在和弦循环上弹一串音（调式示范、听辨题），见 overChordsPlan。放完调用 onDone；再次调用会先停掉正在播的。
 * 伴奏当作另一把吉他：不占 ringing（音阶的音不会掐掉和弦），每次扫弦响半小节。
 */
export async function playOverChords(chords: Voicing[], notes: FretPos[], bpm: number, onDone: () => void): Promise<boolean> {
  if (!(await initAudio())) return false;
  stop();
  const transport = Tone.getTransport();
  transport.bpm.value = clampBpm(bpm);
  const plan = overChordsPlan(chords.length, notes.length);
  for (const c of plan.chords) {
    const v = chords[c.chord];
    transport.schedule((time) => {
      const dur = Tone.Time('2n').toSeconds();
      for (const e of strumEvents(v, 'down')) sampler?.triggerAttackRelease(freq(e.midi), dur, time + e.offsetSec, BACKING_VELOCITY);
    }, c.at);
  }
  for (const n of plan.notes) {
    const p = notes[n.note];
    transport.schedule((time) => pluck(p.string, noteAt(p).midi, time), n.at);
  }
  transport.schedule((time) => atAudioTime(time, () => {
    haltTransport();
    onDone();
  }), plan.end);
  transport.start('+0.05');
  return true;
}

/** 播放中改速度，马上生效 */
export function setTempo(bpm: number): void {
  if (sampler) Tone.getTransport().bpm.value = clampBpm(bpm);
}

/**
 * 等声音真正响起时再跑界面回调。不用 Tone.Draw：它靠 requestAnimationFrame，
 * 页面在后台时不跑，回来后过期的回调直接丢掉，放完了按钮也变不回「播放」。
 * 定时器在后台只是被放慢，不会丢。
 */
const uiTimers = new Set<ReturnType<typeof setTimeout>>();
function atAudioTime(time: number, fn: () => void): void {
  const delayMs = Math.max(0, (time - Tone.getContext().immediate()) * 1000);
  const id = setTimeout(() => {
    uiTimers.delete(id);
    fn();
  }, delayMs);
  uiTimers.add(id);
}

function haltTransport(): void {
  const transport = Tone.getTransport();
  transport.stop();
  transport.cancel(0);
  transport.loop = false;
  for (const id of uiTimers) clearTimeout(id);
  uiTimers.clear();
}

/** 停掉和弦进行和所有正在响的音。还没出过声时什么也不做（也免得在用户点击前创建 AudioContext） */
export function stop(): void {
  if (!sampler) return;
  haltTransport();
  sampler.releaseAll();
  ringing.fill(null);
}
