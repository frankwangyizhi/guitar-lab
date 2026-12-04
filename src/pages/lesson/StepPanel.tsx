import { useEffect, useState } from 'react';
import { playNote, playProgression, playSequence, stop, strum } from '../../audio/engine';
import { ChordStrip } from '../../components/ChordStrip/ChordStrip';
import { Fretboard } from '../../components/Fretboard/Fretboard';
import { LabelModeToggle } from '../../components/LabelModeToggle/LabelModeToggle';
import { RichText } from '../../components/RichText/RichText';
import { Segmented, type SegmentedOption } from '../../components/Segmented/Segmented';
import type { Control, ProgressionChord, Step, StepContext, StepState } from '../../lessons/types';
import { useProgress } from '../../store/useProgress';
import { chordTypeOf } from '../../theory/chords';
import { ROMANS } from '../../theory/keys';
import { prettyNote, tonicName, type Quality } from '../../theory/notes';
import { CAGED_SHAPES } from '../../voicings/caged';
import type { CagedShape } from '../../voicings/types';

const PCS = Array.from({ length: 12 }, (_, i) => i);
const QUALITY_OPTIONS: SegmentedOption<Quality>[] = [
  { value: 'major', text: '大三' },
  { value: 'minor', text: '小三' },
];
const SHAPE_OPTIONS: SegmentedOption<CagedShape>[] = CAGED_SHAPES.map((s) => ({ value: s, text: `${s} 形` }));
const DEGREE_OPTIONS: SegmentedOption<string>[] = ROMANS.major.map((r, i) => ({ value: String(i), text: r }));
/** 课程里演示和弦进行的速度：一段四个和弦约 10 秒 */
const LESSON_BPM = 100;

type Props = {
  step: Step;
  /** 进入这一步时的控件状态：上一步留下的状态 + 这一步的 init */
  initial: StepState;
  /** 控件变化时告诉课程页，下一步接着用 */
  onShare: (s: StepState) => void;
};

export function StepPanel({ step, initial, onShare }: Props) {
  const { progress } = useProgress();
  const [state, setState] = useState(initial);
  const [audioError, setAudioError] = useState(false);
  /** 和弦进行步骤：指板上显示第几个和弦、是否正在播放 */
  const [current, setCurrent] = useState(0);
  const [playing, setPlaying] = useState(false);
  // 换步骤、离开课程时停掉还在响的声音
  useEffect(() => stop, []);

  const ctx: StepContext = {
    ...state,
    tonic: tonicName(state.tonicPc, state.quality),
    labelMode: progress.settings.labelMode,
  };
  const view = step.view(ctx);
  const controls = step.controls ?? [];
  const has = (c: Control) => controls.includes(c);
  // 有类型切换时根音按类型拼（C♯m、D♭7），和查和弦页一致；否则按大小三
  const spelling: Quality = has('chordType') ? (chordTypeOf(state.chordType).minorish ? 'minor' : 'major') : state.quality;
  const chords = view.progression;
  const at = chords ? Math.min(current, chords.length - 1) : 0;
  const shown = chords ? chords[at] : view;

  const change = (patch: Partial<StepState>) => {
    const next = { ...state, ...patch };
    setState(next);
    onShare(next);
    if (playing) {
      stop();
      setPlaying(false);
    }
    setCurrent(0);
  };
  const play = async (ok: Promise<boolean>) => setAudioError(!(await ok));
  const playChords = async (list: ProgressionChord[]) => {
    setPlaying(true);
    const ok = await playProgression(
      list.map((c) => c.voicing),
      LESSON_BPM,
      false,
      (i) => (i === null ? setPlaying(false) : setCurrent(i)),
    );
    setAudioError(!ok);
    if (!ok) setPlaying(false);
  };
  const playView = () => {
    if (chords) {
      if (playing) {
        stop();
        setPlaying(false);
      } else {
        playChords(chords);
      }
    } else if (view.sequence) play(playSequence(view.sequence));
    else if (view.voicing) play(strum(view.voicing));
  };
  const selectChord = (i: number) => {
    setCurrent(i);
    if (chords && !playing) play(strum(chords[i].voicing));
  };

  return (
    <>
      <RichText text={step.text} />
      {controls.length > 0 && (
        <div className="toolbar">
          {has('play') && (
            <button type="button" onClick={playView}>{chords && playing ? '■ 停止' : '▶ 播放'}</button>
          )}
          {has('key') && (
            <label>
              根音
              <select value={state.tonicPc} onChange={(e) => change({ tonicPc: Number(e.target.value) })}>
                {PCS.map((pc) => (
                  <option key={pc} value={pc}>{prettyNote(tonicName(pc, spelling))}</option>
                ))}
              </select>
            </label>
          )}
          {has('chordType') && (
            <Segmented
              label="和弦类型"
              options={(step.types ?? []).map((s) => ({ value: s, text: chordTypeOf(s).text }))}
              value={state.chordType}
              onChange={(chordType) => change({ chordType })}
            />
          )}
          {has('quality') && (
            <Segmented label="大三或小三" options={QUALITY_OPTIONS} value={state.quality} onChange={(quality) => change({ quality })} />
          )}
          {has('shape') && (
            <Segmented label="CAGED 指型" options={SHAPE_OPTIONS} value={state.shape} onChange={(shape) => change({ shape })} />
          )}
          {has('degree') && (
            <Segmented
              label="级数"
              options={DEGREE_OPTIONS}
              value={String(state.degree)}
              onChange={(d) => change({ degree: Number(d) })}
            />
          )}
          {has('labelMode') && <LabelModeToggle />}
        </div>
      )}
      {chords && (
        <ChordStrip
          label="和弦进行"
          chords={chords.map((c) => ({ top: c.roman, name: c.name }))}
          active={at}
          onSelect={selectChord}
        />
      )}
      {view.caption && <p className="step-caption">{view.caption}</p>}
      <div className="card">
        <Fretboard
          marks={shown.marks}
          voicing={shown.voicing}
          fretRange={view.fretRange}
          onPositionClick={(pos) => play(playNote(pos))}
        />
      </div>
      {audioError && <p className="error">无法播放声音</p>}
    </>
  );
}
