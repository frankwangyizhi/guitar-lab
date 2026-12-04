import { useEffect, useMemo, useState } from 'react';
import { playNote, playProgression, setTempo, stop, strum } from '../audio/engine';
import { BPM_DEFAULT, BPM_MAX, BPM_MIN } from '../audio/schedule';
import { ChordStrip } from '../components/ChordStrip/ChordStrip';
import { Fretboard } from '../components/Fretboard/Fretboard';
import { LabelModeToggle } from '../components/LabelModeToggle/LabelModeToggle';
import { ToolTabs } from '../components/ToolTabs/ToolTabs';
import { chordToneMarks, voicingMarks } from '../marks';
import { chordInfo } from '../theory/chords';
import { parseProgression, transposeChord } from '../theory/keys';
import { prettyNote, tonicName } from '../theory/notes';
import { useProgress } from '../store/useProgress';
import { nearestChain } from '../voicings/nearest';
import { searchVoicings } from '../voicings/search';
import './ProgressionToolPage.css';

const EXAMPLES = ['Am F C G', 'vi IV I V', 'ii7 V7 Imaj7'];
const KEYS = Array.from({ length: 12 }, (_, pc) => tonicName(pc, 'major'));

export function ProgressionToolPage() {
  const { progress } = useProgress();
  const mode = progress.settings.labelMode;
  const [text, setText] = useState('vi IV I V');
  const [key, setKey] = useState('C');
  const [bpm, setBpm] = useState(BPM_DEFAULT);
  const [loop, setLoop] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [audioError, setAudioError] = useState(false);
  // 离开页面时停掉还在播的进行
  useEffect(() => stop, []);

  const parsed = useMemo(() => parseProgression(text, key), [text, key]);
  const chords = useMemo(() => (parsed.ok ? parsed.chords : []), [parsed]);
  const voicings = useMemo(() => nearestChain(chords.map(searchVoicings)), [chords]);
  const at = Math.min(current, Math.max(0, chords.length - 1));
  const info = chords.length ? chordInfo(chords[at]) : null;
  const voicing = voicings[at] ?? null;

  const play = async (ok: Promise<boolean>) => setAudioError(!(await ok));
  const halt = () => {
    stop();
    setPlaying(false);
  };
  const changeText = (t: string) => {
    if (playing) halt();
    setText(t);
    setCurrent(0);
  };
  const changeKey = (k: string) => {
    if (playing) halt();
    // 输入的是和弦名：换调 = 整串移过去；输入的是级数：只换调，级数不变
    if (parsed.ok && parsed.kind === 'names' && parsed.chords.length > 0) {
      setText(parsed.chords.map((c) => transposeChord(c, key, k) ?? c).join(' '));
    }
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
        <input
          className="progression-input"
          value={text}
          onChange={(e) => changeText(e.target.value)}
          placeholder="如 Am F C G 或 vi IV I V"
          aria-label="和弦进行"
          spellCheck={false}
        />
        <label>
          调
          <select value={key} onChange={(e) => changeKey(e.target.value)}>
            {KEYS.map((k) => (
              <option key={k} value={k}>{prettyNote(k)}</option>
            ))}
          </select>
        </label>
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

      {!parsed.ok && (
        <p className="error">
          认不出 <code>{parsed.bad}</code>，试试：
          {EXAMPLES.map((ex) => (
            <button key={ex} type="button" className="link" onClick={() => changeText(ex)}>{ex}</button>
          ))}
        </p>
      )}

      {chords.length > 0 && (
        <>
          <ChordStrip
            label="和弦进行"
            chords={chords.map((c, i) => ({ top: parsed.ok && parsed.kind === 'roman' ? parsed.tokens[i] : undefined, name: prettyNote(c) }))}
            active={at}
            onSelect={select}
          />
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
        </>
      )}
      {audioError && <p className="error">无法播放声音</p>}
      <p className="muted">
        输入和弦名（Am F C G）或级数（vi IV I V：大写是大三、小写是小三，可以加 7、maj7、°、b 前缀），用空格隔开。
        级数按所选的调换算；输入和弦名时，换调会把整串和弦一起移过去。
      </p>
    </section>
  );
}
