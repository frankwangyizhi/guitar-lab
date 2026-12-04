import { useMemo, useState } from 'react';
import { playNote, strum } from '../audio/engine';
import { Fretboard } from '../components/Fretboard/Fretboard';
import { LabelModeToggle } from '../components/LabelModeToggle/LabelModeToggle';
import { ToolTabs } from '../components/ToolTabs/ToolTabs';
import { chordToneMarks, voicingMarks } from '../marks';
import { chordInfo } from '../theory/chords';
import { intervalLabel, prettyNote } from '../theory/notes';
import { useProgress } from '../store/useProgress';
import { voicingPosition, voicingRange } from '../voicings/range';
import { searchVoicings } from '../voicings/search';
import './ChordToolPage.css';

const EXAMPLES = ['Gm', 'Cmaj7', 'F#m7b5', 'G/B'];

export function ChordToolPage() {
  const { progress } = useProgress();
  const mode = progress.settings.labelMode;
  const [input, setInput] = useState('Gm');
  const [selected, setSelected] = useState(0);
  const [audioError, setAudioError] = useState(false);

  const info = useMemo(() => chordInfo(input), [input]);
  const voicings = useMemo(() => (info ? searchVoicings(input) : []), [info, input]);
  const current = voicings[Math.min(selected, voicings.length - 1)];

  const changeInput = (value: string) => {
    setInput(value);
    setSelected(0);
  };
  const play = async (ok: Promise<boolean>) => setAudioError(!(await ok));

  return (
    <section className="page">
      <ToolTabs />
      <h1>查和弦</h1>
      <div className="toolbar">
        <input
          className="chord-input"
          value={input}
          onChange={(e) => changeInput(e.target.value)}
          placeholder="输入和弦，如 Gm"
          aria-label="和弦名"
          spellCheck={false}
        />
        {current && (
          <button type="button" onClick={() => play(strum(current))}>▶ 扫弦</button>
        )}
        <LabelModeToggle />
      </div>

      {!info && input.trim() !== '' && (
        <p className="error">
          认不出 <code>{input}</code>，试试：
          {EXAMPLES.map((ex) => (
            <button key={ex} type="button" className="link" onClick={() => changeInput(ex)}>{ex}</button>
          ))}
        </p>
      )}

      {info && (
        <>
          <p className="chord-tones">
            {info.notes.map((n, i) => (
              <span key={n} className="chord-tone">
                {prettyNote(n)} <small>{intervalLabel(info.intervals[i])}</small>
              </span>
            ))}
            {info.bass && <span className="chord-tone">低音 {prettyNote(info.bass)}</span>}
          </p>

          <div className="card">
            {current ? (
              <Fretboard
                marks={voicingMarks(current, info, mode)}
                voicing={current}
                onPositionClick={(pos) => play(playNote(pos))}
              />
            ) : (
              <>
                <p className="muted">没找到 4 品内好按的按法，下面标出了这个和弦所有音的位置。</p>
                <Fretboard marks={chordToneMarks(info, mode)} onPositionClick={(pos) => play(playNote(pos))} />
              </>
            )}
          </div>

          {voicings.length > 0 && (
            <div className="voicing-list">
              {voicings.map((v, i) => {
                const pos = voicingPosition(v);
                const position = pos === 0 ? '开放把位' : `${pos} 品`;
                return (
                  <button
                    key={v.frets.join(',')}
                    type="button"
                    className={`voicing-card${i === selected ? ' is-active' : ''}`}
                    onClick={() => {
                      setSelected(i);
                      play(strum(v));
                    }}
                  >
                    <Fretboard compact marks={voicingMarks(v, info, mode)} voicing={v} fretRange={voicingRange(v)} />
                    <span>{position}</span>
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}
      {audioError && <p className="error">无法播放声音</p>}
    </section>
  );
}
