import type { Mark, MarkRole } from '../components/Fretboard/Fretboard';
import { pick, randInt, type Rng } from '../exercises/random';
import type { FretboardQuestion } from '../exercises/types';
import { noteAt, positionsOf, samePos, type FretPos, type FretRange } from '../theory/fretboard';
import { INTERVAL_LIST, INTERVALS, intervalOn, lowestFret, transposeName, type IntervalName } from '../theory/intervals';
import { prefersFlats, prettyNote, spellPc, tonicName } from '../theory/notes';
import { posMark, rootFor } from './helpers';
import type { Lesson, StepContext, StepView } from './types';

const FULL: FretRange = [0, 15];
const ROLE: Record<IntervalName, MarkRole> = { '3m': 'third', '3M': 'third', '4P': 'other', '5P': 'fifth', '8P': 'root' };
const isMark = (m: Mark | null): m is Mark => m !== null;

function rootMark(ctx: StepContext, pos: FretPos): Mark {
  return posMark(pos, ctx.labelMode === 'name' ? prettyNote(ctx.tonic) : '1', 'root');
}

/** root 上方 name 音程落在 string 弦上的标记点；超出指板时返回 null */
function intervalMark(ctx: StepContext, root: FretPos, name: IntervalName, string: number): Mark | null {
  const info = INTERVALS[name];
  const pos = intervalOn(root, info.semitones, string);
  if (!pos) return null;
  const label = ctx.labelMode === 'name' ? prettyNote(transposeName(ctx.tonic, name)) : info.label;
  return posMark(pos, label, ROLE[name]);
}

/** 几组「根音 + 高一根弦上的音程音」；播放顺序是每组的 根音 → 音程音 */
function groupsView(ctx: StepContext, groups: { string: number; minFret: number }[], names: IntervalName[]): StepView {
  const marks: Mark[] = [];
  const sequence: FretPos[] = [];
  for (const g of groups) {
    const root = { string: g.string, fret: lowestFret(ctx.tonicPc, g.string, g.minFret) };
    marks.push(rootMark(ctx, root));
    for (const name of names) {
      const m = intervalMark(ctx, root, name, g.string + 1);
      if (m) {
        marks.push(m);
        sequence.push(root, m.pos);
      }
    }
  }
  return { marks, sequence, fretRange: FULL };
}

function intervalQuestion(rng: Rng): FretboardQuestion {
  const info = pick(rng, INTERVAL_LIST);
  const root: FretPos = { string: randInt(rng, 0, 4), fret: randInt(rng, 1, 10) };
  const rootPc = noteAt(root).pc;
  const rootName = tonicName(rootPc, 'major');
  const targetName = transposeName(rootName, info.ivl);
  const targetPc = (rootPc + info.semitones) % 12;
  const flats = prefersFlats(rootName);
  const ok = (p: FretPos) => noteAt(p).pc === targetPc && !samePos(p, root);
  const near = positionsOf(targetPc, [Math.max(0, root.fret - 4), Math.min(15, root.fret + 4)]).filter(
    (p) => !samePos(p, root),
  );
  return {
    kind: 'fretboard',
    prompt: `红点是 ${prettyNote(rootName)}。点出它上方的${info.name}。`,
    marks: [{ id: 'q-root', pos: root, label: prettyNote(rootName), role: 'root' }],
    fretRange: FULL,
    picks: 1,
    check: (clicked) => {
      const each = clicked.map(ok);
      const correct = clicked.length > 0 && each.every(Boolean);
      return { each, correct, missed: correct ? [] : near };
    },
    labelAt: (p) => {
      const pc = noteAt(p).pc;
      return prettyNote(pc === targetPc ? targetName : pc === rootPc ? rootName : spellPc(pc, flats));
    },
    explain: `${info.name} = ${info.semitones} 个半音：${prettyNote(rootName)} → ${prettyNote(targetName)}。`,
  };
}

export const lesson1: Lesson = {
  id: 1,
  title: '音程形状',
  summary: '八度、五度、四度、三度在指板上的固定形状',
  steps: [
    {
      title: '音程 = 隔几个半音',
      text: `
        两个音之间的距离叫 **音程**，用半音数量最直接：**小三度 = 3**，**大三度 = 4**，**纯四度 = 5**，**纯五度 = 7**，**八度 = 12**。

        在同一根弦上，隔几个半音就是隔几品，一目了然：红点是根音，往后 3、4、5、7 品依次是 ♭3、3、4、5。

        但弹琴时手不会在一根弦上横跳，所以接下来看这些音程 **跨弦** 时的形状。形状和调无关：换一个根音，整个形状平移过去就行。
      `,
      controls: ['key', 'labelMode', 'play'],
      view: (ctx) => {
        const root = rootFor(ctx.tonicPc, [0, 1], 8);
        const targets = (['3m', '3M', '4P', '5P'] as const)
          .map((n) => intervalMark(ctx, root, n, root.string))
          .filter(isMark);
        return {
          marks: [rootMark(ctx, root), ...targets],
          sequence: [root, ...targets.map((m) => m.pos)],
          fretRange: FULL,
        };
      },
    },
    {
      title: '八度',
      text: `
        八度是同一个音名的高低两个版本，最常用的形状是 **隔一根弦、往后 2 品**。

        但只要跨过了 G–B 弦，就要 **往后 3 品**：从第 4 弦、第 3 弦出发找八度都是这样。

        图里从第 6 弦和第 5 弦的根音各出发一次，连跳两个八度：第一跳往后 2 品，第二跳跨过 G–B 弦，往后 3 品。超出 15 品的那一跳就不画了。
      `,
      controls: ['key', 'labelMode', 'play'],
      view: (ctx) => {
        const marks: Mark[] = [];
        for (const s of [0, 1]) {
          let pos: FretPos | null = { string: s, fret: lowestFret(ctx.tonicPc, s, 1) };
          marks.push(rootMark(ctx, pos));
          for (const up of [2, 4]) {
            pos = intervalOn(pos, 12, s + up);
            if (!pos) break;
            marks.push(posMark(pos, ctx.labelMode === 'name' ? prettyNote(ctx.tonic) : '8', 'root'));
          }
        }
        return { marks, sequence: marks.map((m) => m.pos), fretRange: FULL };
      },
    },
    {
      title: '纯五度和纯四度',
      text: `
        **纯五度**：往高一根弦、往后 2 品。根音加五度就是摇滚里常用的 **power chord**。

        **纯四度**：往高一根弦、同一品。

        跨过 G–B 弦时同样要多挪一品：G 弦上的根音，五度在 B 弦往后 3 品，四度在 B 弦往后 1 品。图里两组都画出来了，▶ 播放依次弹「根音→五度、根音→四度」。
      `,
      controls: ['key', 'labelMode', 'play'],
      view: (ctx) => groupsView(ctx, [{ string: 0, minFret: 1 }, { string: 3, minFret: 1 }], ['5P', '4P']),
    },
    {
      title: '大三度和小三度',
      text: `
        **大三度**：往高一根弦、往回退 1 品。**小三度**：往高一根弦、往回退 2 品。

        跨过 G–B 弦又要多挪一品：G 弦上的根音，大三度在 B 弦 **同一品**，小三度在 B 弦往回 1 品。

        大三度和小三度只差一个半音，却决定了和弦听起来是亮还是暗——这是下一课的主角。
      `,
      controls: ['key', 'labelMode', 'play'],
      view: (ctx) => groupsView(ctx, [{ string: 1, minFret: 2 }, { string: 3, minFret: 1 }], ['3M', '3m']),
    },
  ],
  exercise: {
    kind: 'quiz',
    intro: '每题给一个根音（红点），点出它上方的某个音程。只看音名：同一个音在哪个八度都算对，但八度题不能点根音自己。一轮 5 题，答对 4 题过关。',
    makeQuestion: intervalQuestion,
  },
};
