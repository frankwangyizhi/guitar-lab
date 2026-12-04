import { useMemo, useState } from 'react';
import { playNote, strum } from '../audio/engine';
import { ChordStrip } from '../components/ChordStrip/ChordStrip';
import { Fretboard } from '../components/Fretboard/Fretboard';
import { LabelModeToggle } from '../components/LabelModeToggle/LabelModeToggle';
import { ToolTabs } from '../components/ToolTabs/ToolTabs';
import { chordToneMarks, voicingMarks } from '../marks';
import { CHORD_TYPES, chordInfo, chordSymbolOf, prettyChord, rootName } from '../theory/chords';
import { intervalLabel, prettyNote } from '../theory/notes';
import { useLang } from '../i18n/useLang';
import { useProgress } from '../store/useProgress';
import { voicingPosition, voicingRange } from '../voicings/range';
import { searchVoicings } from '../voicings/search';
import { powerChords } from '../voicings/typeShapes';
import './ChordToolPage.css';

const PCS = Array.from({ length: 12 }, (_, pc) => pc);
/** 默认 G 小三 = Gm */
const DEFAULT_ROOT = 7;
const DEFAULT_TYPE = 1;

export function ChordToolPage() {
  const { progress } = useProgress();
  const mode = progress.settings.labelMode;
  const { t, tr } = useLang();
  const [rootPc, setRootPc] = useState(DEFAULT_ROOT);
  const [typeIndex, setTypeIndex] = useState(DEFAULT_TYPE);
  const [selected, setSelected] = useState(0);
  const [audioError, setAudioError] = useState(false);

  const type = CHORD_TYPES[typeIndex];
  const symbol = chordSymbolOf(rootPc, type);
  const info = useMemo(() => chordInfo(symbol), [symbol]);
  // 搜索给强力和弦的是 x3x013 这类怪按法，换成两个标准按法
  const voicings = useMemo(
    () => (type.suffix === '5' ? powerChords(rootPc) : searchVoicings(symbol)),
    [type.suffix, rootPc, symbol],
  );
  const current = voicings[Math.min(selected, voicings.length - 1)];

  // 根音、类型分开设，连点两下也不会用到上一次渲染时的旧值
  const chooseRoot = (pc: number) => {
    setRootPc(pc);
    setSelected(0);
  };
  const chooseType = (t: number) => {
    setTypeIndex(t);
    setSelected(0);
  };
  const play = async (ok: Promise<boolean>) => setAudioError(!(await ok));

  return (
    <section className="page">
      <ToolTabs />
      <h1>{t('查和弦', 'Chord finder')}</h1>
      <div className="picker-row">
        <span className="picker-label">{t('根音', 'Root')}</span>
        <ChordStrip
          label={t('根音', 'Root')}
          chords={PCS.map((pc) => ({ name: prettyNote(rootName(pc, type)) }))}
          active={rootPc}
          onSelect={chooseRoot}
        />
      </div>
      <div className="picker-row">
        <span className="picker-label">{t('类型', 'Type')}</span>
        <ChordStrip
          label={t('和弦类型', 'Chord type')}
          chords={CHORD_TYPES.map((c) => ({ name: tr(c.text) }))}
          active={typeIndex}
          onSelect={chooseType}
        />
      </div>
      <div className="toolbar">
        <span className="chord-name">{prettyChord(symbol)}</span>
        {current && (
          <button type="button" onClick={() => play(strum(current))}>{t('▶ 扫弦', '▶ Strum')}</button>
        )}
        <LabelModeToggle />
      </div>

      {info && (
        <>
          <p className="chord-tones">
            {info.notes.map((n, i) => (
              <span key={n} className="chord-tone">
                {prettyNote(n)} <small>{intervalLabel(info.intervals[i])}</small>
              </span>
            ))}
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
                <p className="muted">
                  {t(
                    '没找到 4 品内好按的按法，下面标出了这个和弦所有音的位置。',
                    "No easy shape within 4 frets. Below are all the positions of this chord's notes.",
                  )}
                </p>
                <Fretboard marks={chordToneMarks(info, mode)} onPositionClick={(pos) => play(playNote(pos))} />
              </>
            )}
          </div>

          {voicings.length > 0 && (
            <div className="voicing-list">
              {voicings.map((v, i) => {
                const pos = voicingPosition(v);
                const position = pos === 0 ? t('开放把位', 'Open position') : t(`${pos} 品`, `Fret ${pos}`);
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
      {audioError && <p className="error">{t('无法播放声音', "Can't play sound")}</p>}
    </section>
  );
}
