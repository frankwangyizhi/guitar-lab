import type { Mark } from '../components/Fretboard/Fretboard';
import type { FretPos, FretRange } from '../theory/fretboard';
import type { Voicing } from '../voicings/types';
import type { Text } from '../i18n/text';
import type { Rng } from './random';

/** 判题结果。each 和点过的位置一一对应；missed 是交卷后用虚线圈出来的正确位置 */
export type Verdict = { each: boolean[]; correct: boolean; missed: FretPos[] };

/** 点指板题：点满 picks 下自动交卷 */
export type FretboardQuestion = {
  kind: 'fretboard';
  prompt: Text;
  /** 题目自带的点（例如根音），id 一律以 'q-' 开头 */
  marks: Mark[];
  fretRange?: FretRange;
  picks: number;
  check: (clicked: FretPos[]) => Verdict;
  /** 点过的位置或漏掉的位置上显示的文字 */
  labelAt: (pos: FretPos) => string;
  explain: Text;
};

/** 四选一。explain 里一定要写出正确选项的原文 */
export type ChoiceQuestion = {
  kind: 'choice';
  prompt: Text;
  options: Text[];
  answer: number;
  explain: Text;
  board?: { marks: Mark[]; voicing?: Voicing; fretRange?: FretRange };
  /** 听辨题：「听一下」按拍子播放这串按法，不显示指板 */
  progression?: Voicing[];
  /** 有值时「听一下」在 progression 的循环上弹这串音（调式听辨） */
  melody?: FretPos[];
};

export type Question = FretboardQuestion | ChoiceQuestion;

export type ExerciseSpec =
  | { kind: 'findNote'; intro: Text }
  | { kind: 'quiz'; intro: Text; makeQuestion: (rng: Rng, index: number) => Question };
