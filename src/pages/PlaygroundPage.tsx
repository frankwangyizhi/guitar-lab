import { useState } from 'react';
import { playNote } from '../audio/engine';
import { Fretboard } from '../components/Fretboard/Fretboard';
import { LabelModeToggle } from '../components/LabelModeToggle/LabelModeToggle';
import { noteSetMarks } from '../marks';
import { prettyNote } from '../theory/notes';
import { scaleNotes, type ScaleType } from '../theory/scales';
import { useProgress } from '../store/useProgress';
import './PlaygroundPage.css';

const TONICS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
type Display = 'note' | ScaleType;
const DISPLAYS: { value: Display; text: string }[] = [
  { value: 'note', text: '单个音' },
  { value: 'major', text: '大调音阶' },
  { value: 'minor', text: '小调音阶' },
  { value: 'major pentatonic', text: '大调五声' },
  { value: 'minor pentatonic', text: '小调五声' },
];

/** 临时页面：课程上线前，用来检查指板能标出任意音和音阶 */
export function PlaygroundPage() {
  const { progress } = useProgress();
  const [tonic, setTonic] = useState('G');
  const [display, setDisplay] = useState<Display>('note');
  const [audioError, setAudioError] = useState(false);
  const notes = display === 'note' ? [tonic] : scaleNotes(tonic, display);
  const marks = noteSetMarks(notes, tonic, progress.settings.labelMode);

  return (
    <section className="page">
      <h1>指板练习场</h1>
      <p className="muted">课程还在路上。先在这里看看任意一个音、一个音阶铺在指板上是什么样子，点指板上的格子可以听音。</p>
      <div className="toolbar">
        <label>
          主音
          <select value={tonic} onChange={(e) => setTonic(e.target.value)}>
            {TONICS.map((t) => <option key={t} value={t}>{prettyNote(t)}</option>)}
          </select>
        </label>
        <label>
          显示
          <select value={display} onChange={(e) => setDisplay(e.target.value as Display)}>
            {DISPLAYS.map((d) => <option key={d.value} value={d.value}>{d.text}</option>)}
          </select>
        </label>
        <LabelModeToggle />
      </div>
      <p className="notes-line">{notes.map(prettyNote).join(' · ')}</p>
      <div className="card">
        <Fretboard marks={marks} onPositionClick={async (pos) => setAudioError(!(await playNote(pos)))} />
      </div>
      {audioError && <p className="error">无法播放声音</p>}
    </section>
  );
}
