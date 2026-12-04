import { choiceFrom } from '../exercises/round';
import { pick, randInt, type Rng } from '../exercises/random';
import type { ChoiceQuestion } from '../exercises/types';
import { voicingMarks } from '../marks';
import { triadSymbol } from '../theory/chords';
import type { FretRange } from '../theory/fretboard';
import { prettyNote, QUALITIES, tonicName, type Quality } from '../theory/notes';
import { CAGED_SHAPES } from '../voicings/caged';
import type { CagedShape } from '../voicings/types';
import { mustCaged, QUALITY_TEXT, triadInfo } from './helpers';
import type { Lesson, StepContext, StepView } from './types';

const FULL: FretRange = [0, 15];

function shapeView(ctx: StepContext, tonic: string, quality: Quality, shape: CagedShape): StepView {
  const v = mustCaged(tonic, quality, shape);
  return { marks: voicingMarks(v, triadInfo(tonic, quality), ctx.labelMode), voicing: v, fretRange: FULL };
}

/** 第 1、3、5 题（index 0、2、4）问和弦名，第 2、4 题问指型 */
function cagedQuestion(rng: Rng, index: number): ChoiceQuestion {
  const quality = pick(rng, QUALITIES);
  const pc = randInt(rng, 0, 11);
  const tonic = tonicName(pc, quality);
  const shape = pick(rng, CAGED_SHAPES);
  const v = mustCaged(tonic, quality, shape);
  const board = {
    marks: voicingMarks(v, triadInfo(tonic, quality), 'name').map((m) => ({ ...m, label: '' })),
    voicing: v,
    fretRange: FULL,
  };
  const name = prettyNote(triadSymbol(tonic, quality));
  const where = `根音（红点）最低在第 ${6 - v.rootString} 弦第 ${v.frets[v.rootString]} 品，是 ${prettyNote(tonic)}`;

  if (index % 2 === 0) {
    const other = (q: Quality, shift: number) => prettyNote(triadSymbol(tonicName(pc + shift, q), q));
    const flip: Quality = quality === 'major' ? 'minor' : 'major';
    const { options, answer } = choiceFrom(rng, name, [
      other(flip, 0), other(quality, 2), other(quality, 5), other(quality, 7), other(quality, 10),
    ]);
    return {
      kind: 'choice',
      prompt: '这个按法是什么和弦？',
      options,
      answer,
      board,
      explain: `答案是 ${name}。${where}；三音和根音隔 ${quality === 'major' ? 4 : 3} 个半音，是${QUALITY_TEXT[quality]}和弦（${shape} 形）。`,
    };
  }

  const { options, answer } = choiceFrom(
    rng,
    `${shape} 形`,
    CAGED_SHAPES.filter((s) => s !== shape).map((s) => `${s} 形`),
  );
  return {
    kind: 'choice',
    prompt: '这个按法是 CAGED 里的哪个形？',
    options,
    answer,
    board,
    explain: `答案是 ${shape} 形。${where}，和开放的 ${shape} 和弦是同一个形状${quality === 'minor' ? '（小三版本）' : ''}。`,
  };
}

export const lesson3: Lesson = {
  id: 3,
  title: 'CAGED',
  summary: '同一个和弦的五个指型',
  steps: [
    {
      title: '五个老朋友',
      text: `
        C、A、G、E、D 这五个开放和弦你早就会按了。CAGED 的想法是：**这五个形状不只属于这五个和弦**，整体往上平移，就能按出任何和弦。

        先记住每个形状里最低的根音（红点）在哪根弦：**C 形、A 形在第 5 弦**，**G 形、E 形在第 6 弦**，**D 形在第 4 弦**。

        点上面的 C / A / G / E / D 看一遍，▶ 播放听听。
      `,
      controls: ['shape', 'labelMode', 'play'],
      view: (ctx) => shapeView(ctx, ctx.shape, 'major', ctx.shape),
    },
    {
      title: '平移：食指就是琴枕',
      text: `
        把 E 形整体往上挪 1 品，原来空弦的地方用食指横按，这就是 F 横按；挪到第 3 品是 G，挪到第 5 品是 A。**形状不变，根音落在哪个音上，就是哪个和弦。**

        其他四个形状也能这样平移。C 形和 G 形平移后要四根手指加横按，比较难按，实际弹的时候常常只弹其中几根弦——先认得形状就行。

        选一个根音、大三或小三、一个形状，看它被搬到了哪里。
      `,
      controls: ['key', 'quality', 'shape', 'labelMode', 'play'],
      init: { shape: 'E' },
      view: (ctx) => shapeView(ctx, ctx.tonic, ctx.quality, ctx.shape),
    },
    {
      title: 'G minor 铺满琴颈',
      text: `
        同一个和弦的五个形状在琴颈上 **首尾相接**，从低到高的顺序永远是 **C → A → G → E → D → C……** 循环。

        以 G minor 为例，从低到高依次是：**G 形**（开放把位）→ **E 形**（3 品）→ **D 形**（5 品）→ **C 形**（7 品）→ **A 形**（10 品）。

        按这个顺序依次点 G、E、D、C、A，看每根弦上的点怎么滑到下一个位置：相邻两个形状共用一部分音，前一个形状的高处就是后一个形状的低处。记住这个顺序，任何和弦只要找到一个形状，就能推出其余四个。
      `,
      controls: ['key', 'quality', 'shape', 'labelMode', 'play'],
      init: { tonicPc: 7, quality: 'minor', shape: 'E' },
      view: (ctx) => shapeView(ctx, ctx.tonic, ctx.quality, ctx.shape),
    },
  ],
  exercise: {
    kind: 'quiz',
    intro: '每题给一个按法（点上不写音名）：第 1、3、5 题问它是什么和弦，第 2、4 题问它是 CAGED 里的哪个形。一轮 5 题，答对 4 题过关。',
    makeQuestion: cagedQuestion,
  },
};
