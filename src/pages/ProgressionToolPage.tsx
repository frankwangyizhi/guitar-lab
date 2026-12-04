import { useEffect, useMemo, useState } from 'react';
import { playNote, playProgression, setTempo, stop, strum } from '../audio/engine';
import { BPM_DEFAULT, BPM_MAX, BPM_MIN } from '../audio/schedule';
import { ChordStrip } from '../components/ChordStrip/ChordStrip';
import { Fretboard } from '../components/Fretboard/Fretboard';
import { LabelModeToggle } from '../components/LabelModeToggle/LabelModeToggle';
import { Segmented, type SegmentedOption } from '../components/Segmented/Segmented';
import { ToolTabs } from '../components/ToolTabs/ToolTabs';
import { chordToneMarks, voicingMarks } from '../marks';
import { chordInfo, prettyChord } from '../theory/chords';
import { MAJOR_SEVENTHS, ROMANS, romanToChord, romanToChords } from '../theory/keys';
import { prettyNote, tonicName } from '../theory/notes';
import { PATTERNS, SAD } from '../theory/progressions';
import { useProgress } from '../store/useProgress';
import { nearestChain } from '../voicings/nearest';
import { searchVoicings } from '../voicings/search';
import './ProgressionToolPage.css';

const KEYS = Array.from({ length: 12 }, (_, pc) => tonicName(pc, 'major'));
/** 一串最多几个和弦（12 小节布鲁斯是 12 个） */
const MAX_CHORDS = 16;

type Palette = 'triads' | 'sevenths';
const PALETTE_OPTIONS: SegmentedOption<Palette>[] = [
  { value: 'triads', text: '三和弦' },
  { value: 'sevenths', text: '七和弦' },
];
const PALETTES: Record<Palette, readonly string[]> = { triads: ROMANS.major, sevenths: MAJOR_SEVENTHS };

/** 每个和弦从候选按法里挑离上一个最近的 */
const voicingsFor = (chords: string[]) => nearestChain(chords.map(searchVoicings));

export function ProgressionToolPage() {
  const { progress } = useProgress();
  const mode = progress.settings.labelMode;
  const [romans, setRomans] = useState<string[]>(SAD.romans);
  const [key, setKey] = useState('C');
  const [palette, setPalette] = useState<Palette>('triads');
  const [bpm, setBpm] = useState(BPM_DEFAULT);
  const [loop, setLoop] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [audioError, setAudioError] = useState(false);
  // 离开页面时停掉还在播的进行
  useEffect(() => stop, []);

  const chords = useMemo(() => romanToChords(romans, key) ?? [], [romans, key]);
  const voicings = useMemo(() => voicingsFor(chords), [chords]);
  const at = Math.min(current, Math.max(0, chords.length - 1));
  const info = chords.length ? chordInfo(chords[at]) : null;
  const voicing = voicings[at] ?? null;
  const patternIndex = PATTERNS.findIndex((p) => p.romans.join(' ') === romans.join(' '));
  const full = romans.length >= MAX_CHORDS;

  const play = async (ok: Promise<boolean>) => setAudioError(!(await ok));
  const halt = () => {
    stop();
    setPlaying(false);
  };
  /** 换一串级数，指板显示第 show 个；播放中先停下 */
  const edit = (next: string[], show = 0) => {
    if (playing) halt();
    setRomans(next);
    setCurrent(Math.max(0, show));
  };
  /** 接到最后，并扫一下新加的和弦 */
  const add = (roman: string) => {
    if (full) return;
    const next = [...romans, roman];
    edit(next, next.length - 1);
    const v = voicingsFor(romanToChords(next, key) ?? []).at(-1);
    if (v) play(strum(v));
  };
  const changeKey = (k: string) => {
    if (playing) halt();
    setKey(k);
  };
  const toggle = async () => {
    if (playing) {
      halt();
      return;
    }
    setPlaying(true);
    const ok = await playProgression(voicings, bpm, loop, (i) => (i === null ? setPlaying(false) : setCurrent(i)));
    setAudioError(!ok);
    if (!ok) setPlaying(false);
  };
  const changeBpm = (n: number) => {
    setBpm(n);
    setTempo(n);
  };
  const select = (i: number) => {
    setCurrent(i);
    const v = voicings[i];
    if (!playing && v) play(strum(v));
  };

  return (
    <section className="page">
      <ToolTabs />
      <h1>和弦进行</h1>
      <div className="toolbar">
        <label>
          调
          <select value={key} onChange={(e) => changeKey(e.target.value)}>
            {KEYS.map((k) => (
              <option key={k} value={k}>{prettyNote(k)}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="picker-row">
        <span className="picker-label">套路</span>
        <ChordStrip
          label="常用套路"
          chords={PATTERNS.map((p) => ({ name: p.name }))}
          active={patternIndex < 0 ? null : patternIndex}
          onSelect={(i) => edit(PATTERNS[i].romans)}
        />
      </div>
      <div className="picker-row">
        <span className="picker-label">加和弦</span>
        <div className="picker-body">
          <Segmented label="三和弦或七和弦" options={PALETTE_OPTIONS} value={palette} onChange={setPalette} />
          <ChordStrip
            label="加和弦"
            chords={PALETTES[palette].map((r) => ({ top: r, name: prettyChord(romanToChord(r, key) ?? '') }))}
            active={null}
            disabled={full}
            onSelect={(i) => add(PALETTES[palette][i])}
          />
        </div>
      </div>
      <div className="picker-row">
        <span className="picker-label">进行</span>
        <div className="picker-body">
          {chords.length > 0 ? (
            <ChordStrip
              label="和弦进行"
              chords={chords.map((c, i) => ({ top: romans[i], name: prettyChord(c) }))}
              active={at}
              onSelect={select}
            />
          ) : (
            <p className="muted">还没有和弦：点上面的套路，或者一个个加和弦。</p>
          )}
          <div className="progression-edit">
            <button type="button" disabled={romans.length === 0} onClick={() => edit(romans.slice(0, -1), romans.length - 2)}>
              ⌫ 删最后一个
            </button>
            <button type="button" disabled={romans.length === 0} onClick={() => edit([])}>清空</button>
            {full && <span className="muted">最多 {MAX_CHORDS} 个和弦</span>}
          </div>
        </div>
      </div>

      <div className="toolbar">
        <button type="button" onClick={toggle} disabled={!playing && chords.length === 0}>
          {playing ? '■ 停止' : '▶ 播放'}
        </button>
        <label>
          速度
          <input type="range" min={BPM_MIN} max={BPM_MAX} value={bpm} onChange={(e) => changeBpm(Number(e.target.value))} />
          <span className="bpm">{bpm} bpm</span>
        </label>
        <label>
          <input type="checkbox" checked={loop} disabled={playing} onChange={(e) => setLoop(e.target.checked)} />
          循环
        </label>
        <LabelModeToggle />
      </div>

      {info && (
        <div className="card">
          {voicing ? (
            <Fretboard marks={voicingMarks(voicing, info, mode)} voicing={voicing} onPositionClick={(pos) => play(playNote(pos))} />
          ) : (
            <>
              <p className="muted">没找到 4 品内好按的按法，下面标出了这个和弦所有音的位置。</p>
              <Fretboard marks={chordToneMarks(info, mode)} onPositionClick={(pos) => play(playNote(pos))} />
            </>
          )}
        </div>
      )}
      {audioError && <p className="error">无法播放声音</p>}
      <p className="muted">点「套路」换一整串，点「加和弦」接到最后。和弦按级数记，换调时整串一起移过去。</p>
    </section>
  );
}
