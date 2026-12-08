import { useMemo, useState } from 'react';
import { playNote, strum } from '../audio/engine';
import { ChordStrip } from '../components/ChordStrip/ChordStrip';
import { Fretboard } from '../components/Fretboard/Fretboard';
import { LabelModeToggle } from '../components/LabelModeToggle/LabelModeToggle';
import { Segmented, type SegmentedOption } from '../components/Segmented/Segmented';
import { ToolTabs } from '../components/ToolTabs/ToolTabs';
import { chordToneMarks, noteSetMarks, voicingMarks } from '../marks';
import { chordInfo } from '../theory/chords';
import { MODES, modeChords, modeNotes, modeOf, modeTonic, type ModeName } from '../theory/modes';
import { pcOf, prettyNote } from '../theory/notes';
import { scaleNotes, type ScaleType } from '../theory/scales';
import type { Text } from '../i18n/text';
import { useLang } from '../i18n/useLang';
import { useProgress } from '../store/useProgress';
import { searchVoicings } from '../voicings/search';

const PCS = Array.from({ length: 12 }, (_, i) => i);
type ScaleView = 'full' | 'pentatonic';
/** 只有大调、自然小调有五声音阶 */
const PENTATONIC: Partial<Record<ModeName, ScaleType>> = { ionian: 'major pentatonic', aeolian: 'minor pentatonic' };

/** 和弦的「最低把位按法」：查和弦结果的第一个（开放把位优先） */
const lowestVoicing = (symbol: string) => searchVoicings(symbol)[0];

export function KeyToolPage() {
  const { progress } = useProgress();
  const mode = progress.settings.labelMode;
  const { t, tr } = useLang();
  const modeOptions: SegmentedOption<ModeName>[] = MODES.map((m) => ({ value: m.name, text: tr(m.label) }));
  const scaleOptions: SegmentedOption<ScaleView>[] = [
    { value: 'full', text: t('七声音阶', 'Full scale') },
    { value: 'pentatonic', text: t('五声音阶', 'Pentatonic') },
  ];
  const [tonicPc, setTonicPc] = useState(() => pcOf(progress.settings.lastKey) ?? 7);
  const [modeName, setModeName] = useState<ModeName>('ionian');
  const [scaleView, setScaleView] = useState<ScaleView>('full');
  const [selected, setSelected] = useState<number | null>(null);
  const [audioError, setAudioError] = useState(false);

  const tonic = modeTonic(tonicPc, modeName);
  const chords = useMemo(() => modeChords(tonic, modeName), [tonic, modeName]);
  const chord = selected === null ? null : chords[selected];
  const info = chord ? chordInfo(chord.symbol) : null;
  const voicing = useMemo(() => (chord ? lowestVoicing(chord.symbol) : undefined), [chord]);
  const penta = scaleView === 'pentatonic' ? PENTATONIC[modeName] : undefined;
  const notes = penta ? scaleNotes(tonic, penta) : modeNotes(tonic, modeName);
  const scaleText: Text = penta
    ? {
        zh: `${prettyNote(tonic)} ${modeName === 'ionian' ? '大调' : '小调'}五声音阶`,
        en: `${prettyNote(tonic)} ${modeName === 'ionian' ? 'major' : 'minor'} pentatonic scale`,
      }
    : { zh: `${prettyNote(tonic)} ${modeOf(modeName).label.zh}`, en: `${prettyNote(tonic)} ${modeOf(modeName).label.en}` };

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
      <h1>{t('查调', 'Key finder')}</h1>
      <div className="toolbar">
        <label>
          {t('主音', 'Tonic')}
          <select
            value={tonicPc}
            onChange={(e) => {
              setTonicPc(Number(e.target.value));
              setSelected(null);
            }}
          >
            {PCS.map((pc) => (
              <option key={pc} value={pc}>{prettyNote(modeTonic(pc, modeName))}</option>
            ))}
          </select>
        </label>
        <Segmented
          label={t('调式', 'Mode')}
          options={modeOptions}
          value={modeName}
          onChange={(m) => {
            setModeName(m);
            setSelected(null);
          }}
        />
        {PENTATONIC[modeName] && (
          <Segmented
            label={t('七声或五声音阶', 'Full or pentatonic scale')}
            options={scaleOptions}
            value={scaleView}
            onChange={(s) => {
              setScaleView(s);
              setSelected(null);
            }}
          />
        )}
        <LabelModeToggle />
      </div>

      <ChordStrip
        label={t('调内和弦', 'Chords in the key')}
        chords={chords.map((c) => ({ top: c.roman, name: prettyNote(c.symbol) }))}
        active={selected}
        onSelect={choose}
      />
      <p className="muted">
        {chord && info
          ? t(
              `${chord.roman} 级 ${prettyNote(chord.symbol)} = ${info.notes.map(prettyNote).join(' ')}。再点一次回到音阶。`,
              `${chord.roman} ${prettyNote(chord.symbol)} = ${info.notes.map(prettyNote).join(' ')}. Tap it again to go back to the scale.`,
            )
          : t(
              `${scaleText.zh}：${notes.map(prettyNote).join(' ')}。点上面的和弦看按法、听声音。`,
              `${scaleText.en}: ${notes.map(prettyNote).join(' ')}. Tap a chord above to see its shape and hear it.`,
            )}
      </p>
      <div className="card">
        <Fretboard marks={marks} voicing={info ? voicing : undefined} onPositionClick={(pos) => play(playNote(pos))} />
      </div>
      {audioError && <p className="error">{t('无法播放声音', "Can't play sound")}</p>}
    </section>
  );
}
