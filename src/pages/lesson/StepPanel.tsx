import { useState } from 'react';
import { playNote, playSequence, strum } from '../../audio/engine';
import { Fretboard } from '../../components/Fretboard/Fretboard';
import { LabelModeToggle } from '../../components/LabelModeToggle/LabelModeToggle';
import { RichText } from '../../components/RichText/RichText';
import { Segmented, type SegmentedOption } from '../../components/Segmented/Segmented';
import type { Control, Step, StepContext, StepState } from '../../lessons/types';
import { useProgress } from '../../store/useProgress';
import { prettyNote, tonicName, type Quality } from '../../theory/notes';
import { CAGED_SHAPES } from '../../voicings/caged';
import type { CagedShape } from '../../voicings/types';

const PCS = Array.from({ length: 12 }, (_, i) => i);
const QUALITY_OPTIONS: SegmentedOption<Quality>[] = [
  { value: 'major', text: '大三' },
  { value: 'minor', text: '小三' },
];
const SHAPE_OPTIONS: SegmentedOption<CagedShape>[] = CAGED_SHAPES.map((s) => ({ value: s, text: `${s} 形` }));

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
  const ctx: StepContext = {
    ...state,
    tonic: tonicName(state.tonicPc, state.quality),
    labelMode: progress.settings.labelMode,
  };
  const view = step.view(ctx);
  const controls = step.controls ?? [];
  const has = (c: Control) => controls.includes(c);

  const change = (patch: Partial<StepState>) => {
    const next = { ...state, ...patch };
    setState(next);
    onShare(next);
  };
  const play = async (ok: Promise<boolean>) => setAudioError(!(await ok));
  const playView = () => {
    if (view.sequence) play(playSequence(view.sequence));
    else if (view.voicing) play(strum(view.voicing));
  };

  return (
    <>
      <RichText text={step.text} />
      {controls.length > 0 && (
        <div className="toolbar">
          {has('play') && <button type="button" onClick={playView}>▶ 播放</button>}
          {has('key') && (
            <label>
              根音
              <select value={state.tonicPc} onChange={(e) => change({ tonicPc: Number(e.target.value) })}>
                {PCS.map((pc) => (
                  <option key={pc} value={pc}>{prettyNote(tonicName(pc, state.quality))}</option>
                ))}
              </select>
            </label>
          )}
          {has('quality') && (
            <Segmented label="大三或小三" options={QUALITY_OPTIONS} value={state.quality} onChange={(quality) => change({ quality })} />
          )}
          {has('shape') && (
            <Segmented label="CAGED 指型" options={SHAPE_OPTIONS} value={state.shape} onChange={(shape) => change({ shape })} />
          )}
          {has('labelMode') && <LabelModeToggle />}
        </div>
      )}
      <div className="card">
        <Fretboard
          marks={view.marks}
          voicing={view.voicing}
          fretRange={view.fretRange}
          onPositionClick={(pos) => play(playNote(pos))}
        />
      </div>
      {audioError && <p className="error">无法播放声音</p>}
    </>
  );
}
