import { useMemo, useState } from 'react';
import { playNote, strum } from '../audio/engine';
import { ChordStrip } from '../components/ChordStrip/ChordStrip';
import { Fretboard } from '../components/Fretboard/Fretboard';
import { LabelModeToggle } from '../components/LabelModeToggle/LabelModeToggle';
import { Segmented, type SegmentedOption } from '../components/Segmented/Segmented';
import { ToolTabs } from '../components/ToolTabs/ToolTabs';
import { chordToneMarks, noteSetMarks, voicingMarks } from '../marks';
import { chordInfo } from '../theory/chords';
import { diatonicChords, type KeyMode } from '../theory/keys';
import { pcOf, prettyNote, tonicName } from '../theory/notes';
import { scaleNotes, type ScaleType } from '../theory/scales';
import { useProgress } from '../store/useProgress';
import { searchVoicings } from '../voicings/search';

const PCS = Array.from({ length: 12 }, (_, i) => i);
const MODE_OPTIONS: SegmentedOption<KeyMode>[] = [
  { value: 'major', text: '大调' },
  { value: 'minor', text: '小调' },
];
type ScaleView = 'full' | 'pentatonic';
const SCALE_OPTIONS: SegmentedOption<ScaleView>[] = [
  { value: 'full', text: '七声音阶' },
  { value: 'pentatonic', text: '五声音阶' },
];
const SCALE_TYPE: Record<KeyMode, Record<ScaleView, ScaleType>> = {
  major: { full: 'major', pentatonic: 'major pentatonic' },
  minor: { full: 'minor', pentatonic: 'minor pentatonic' },
};
const MODE_TEXT: Record<KeyMode, string> = { major: '大调', minor: '小调' };

/** 和弦的「最低把位按法」：查和弦结果的第一个（开放把位优先） */
const lowestVoicing = (symbol: string) => searchVoicings(symbol)[0];

export function KeyToolPage() {
  const { progress } = useProgress();
  const mode = progress.settings.labelMode;
  const [tonicPc, setTonicPc] = useState(() => pcOf(progress.settings.lastKey) ?? 7);
  const [keyMode, setKeyMode] = useState<KeyMode>('major');
  const [scaleView, setScaleView] = useState<ScaleView>('full');
  const [selected, setSelected] = useState<number | null>(null);
  const [audioError, setAudioError] = useState(false);

  const tonic = tonicName(tonicPc, keyMode);
  const chords = useMemo(() => diatonicChords(tonic, keyMode), [tonic, keyMode]);
  const chord = selected === null ? null : chords[selected];
  const info = chord ? chordInfo(chord.symbol) : null;
  const voicing = useMemo(() => (chord ? lowestVoicing(chord.symbol) : undefined), [chord]);
  const scale = SCALE_TYPE[keyMode][scaleView];
  const notes = scaleNotes(tonic, scale);

  const play = async (ok: Promise<boolean>) => setAudioError(!(await ok));
  const choose = (i: number) => {
    if (i === selected) {
      setSelected(null);
      return;
    }
    setSelected(i);
    const v = lowestVoicing(chords[i].symbol);
    if (v) play(strum(v));
  };

  let marks = noteSetMarks(notes, tonic, mode);
  if (info) marks = voicing ? voicingMarks(voicing, info, mode) : chordToneMarks(info, mode);

  return (
    <section className="page">
      <ToolTabs />
      <h1>查调</h1>
      <div className="toolbar">
        <label>
          主音
          <select
            value={tonicPc}
            onChange={(e) => {
              setTonicPc(Number(e.target.value));
              setSelected(null);
            }}
          >
            {PCS.map((pc) => (
              <option key={pc} value={pc}>{prettyNote(tonicName(pc, keyMode))}</option>
            ))}
          </select>
        </label>
        <Segmented
          label="大调或小调"
          options={MODE_OPTIONS}
          value={keyMode}
          onChange={(m) => {
            setKeyMode(m);
            setSelected(null);
          }}
        />
        <Segmented
          label="七声或五声音阶"
          options={SCALE_OPTIONS}
          value={scaleView}
          onChange={(s) => {
            setScaleView(s);
            setSelected(null);
          }}
        />
        <LabelModeToggle />
      </div>

      <ChordStrip
        label="调内和弦"
        chords={chords.map((c) => ({ top: c.roman, name: prettyNote(c.symbol) }))}
        active={selected}
        onSelect={choose}
      />
      <p className="muted">
        {chord && info
          ? `${chord.roman} 级 ${prettyNote(chord.symbol)} = ${info.notes.map(prettyNote).join(' ')}。再点一次回到音阶。`
          : `${prettyNote(tonic)} ${MODE_TEXT[keyMode]}${scaleView === 'pentatonic' ? '五声' : ''}音阶：${notes.map(prettyNote).join(' ')}。点上面的和弦看按法、听声音。`}
      </p>
      <div className="card">
        <Fretboard marks={marks} voicing={info ? voicing : undefined} onPositionClick={(pos) => play(playNote(pos))} />
      </div>
      {audioError && <p className="error">无法播放声音</p>}
    </section>
  );
}
