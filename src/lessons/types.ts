import type { Mark } from '../components/Fretboard/Fretboard';
import type { ExerciseSpec } from '../exercises/types';
import type { LabelMode } from '../store/progress';
import type { FretPos, FretRange } from '../theory/fretboard';
import type { Quality } from '../theory/notes';
import type { CagedShape, Voicing } from '../voicings/types';

export type Control = 'play' | 'labelMode' | 'key' | 'quality' | 'shape';

/** 讲解步骤里可调的控件状态；同一课里换步骤时沿用 */
export type StepState = { tonicPc: number; quality: Quality; shape: CagedShape };

export type StepContext = StepState & {
  /** 按大小三拼好的根音名，如 'Db'、'C#' */
  tonic: string;
  labelMode: LabelMode;
};

export type StepView = {
  marks: Mark[];
  voicing?: Voicing;
  fretRange?: FretRange;
  /** 有值时「播放」按顺序一个个弹这些位置；没有就扫 voicing */
  sequence?: FretPos[];
};

export type Step = {
  title: string;
  /** 讲解：空行分段，段内换行保留，**粗体** */
  text: string;
  controls?: Control[];
  /** 进入这一步时覆盖的控件状态，例如第 3 课第 3 步固定 G minor */
  init?: Partial<StepState>;
  view: (ctx: StepContext) => StepView;
};

export type Lesson = {
  id: number;
  title: string;
  /** 课程页顶部的一句话 */
  summary: string;
  steps: Step[];
  exercise: ExerciseSpec;
};
