import type { Mark } from '../components/Fretboard/Fretboard';
import type { ExerciseSpec } from '../exercises/types';
import type { Text } from '../i18n/text';
import type { LabelMode } from '../store/progress';
import type { FretPos, FretRange } from '../theory/fretboard';
import type { Quality } from '../theory/notes';
import type { CagedShape, Voicing } from '../voicings/types';

export type Control = 'play' | 'labelMode' | 'key' | 'quality' | 'shape' | 'degree' | 'chordType';

/** 讲解步骤里可调的控件状态；换步骤、换课时沿用。degree 是大调里的级数 0–6（I–vii°）；chordType 是和弦类型的后缀（'' 大三、'sus4'……） */
export type StepState = { tonicPc: number; quality: Quality; shape: CagedShape; degree: number; chordType: string };

export type StepContext = StepState & {
  /** 按大小三拼好的根音名，如 'Db'、'C#' */
  tonic: string;
  labelMode: LabelMode;
};

/** 和弦进行里的一个和弦，课程页画成一排按钮，指板显示当前这个 */
export type ProgressionChord = { roman: string; name: string; voicing: Voicing; marks: Mark[] };

export type StepView = {
  marks: Mark[];
  voicing?: Voicing;
  fretRange?: FretRange;
  /** 有值时「播放」按顺序一个个弹这些位置；没有就扫 voicing */
  sequence?: FretPos[];
  /** 指板上方的一行说明，随控件变化（例如「G 大调：G A B C D E F♯」） */
  caption?: Text;
  /** 有值时这一步演示一段和弦进行：「播放」按拍子放整段，指板跟着换；marks / voicing 是第一个和弦的 */
  progression?: ProgressionChord[];
};

export type Step = {
  title: Text;
  /** 讲解：空行分段，段内换行保留，**粗体** */
  text: Text;
  controls?: Control[];
  /** 「类型」控件能选的和弦类型（后缀），按显示顺序 */
  types?: readonly string[];
  /** 进入这一步时覆盖的控件状态，例如第 4 课第 3 步固定 G minor */
  init?: Partial<StepState>;
  view: (ctx: StepContext) => StepView;
};

export type Lesson = {
  id: number;
  title: Text;
  /** 课程页顶部的一句话 */
  summary: Text;
  steps: Step[];
  exercise: ExerciseSpec;
};
