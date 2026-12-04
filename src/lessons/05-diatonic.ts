import type { Mark, MarkRole } from '../components/Fretboard/Fretboard';
import { randInt, type Rng } from '../exercises/random';
import { choiceFrom } from '../exercises/round';
import type { ChoiceQuestion } from '../exercises/types';
import { voicingMarks } from '../marks';
import type { FretPos, FretRange } from '../theory/fretboard';
import { diatonicChords } from '../theory/keys';
import { degreeLabel, pcOf, prettyNote, tonicName } from '../theory/notes';
import { scaleNotes } from '../theory/scales';
import { chordVoicing, mustChordInfo, posMark, rootFor, triadKind } from './helpers';
import type { Lesson, StepContext } from './types';

const FULL: FretRange = [0, 15];
const ALL_STRINGS = [0, 1, 2, 3, 4, 5];
/** 大调音阶相邻两级之间的半音数：全 全 半 全 全 全 半 */
const MAJOR_STEPS = [2, 2, 1, 2, 2, 2, 1];
const CHORD_ROLES: Record<number, MarkRole> = { 0: 'root', 2: 'third', 4: 'fifth' };

/** 这一课只讲大调，不管上一课留下的是大三还是小三 */
const keyOf = (ctx: StepContext) => tonicName(ctx.tonicPc, 'major');

/** 从 degree 级开始，在一根弦上排出 count 个大调音阶音（起点在某根弦的 0–3 品，排 8 个音也不超过 15 品） */
function scaleRun(key: string, degree: number, count: number): { pos: FretPos; name: string }[] {
  const notes = scaleNotes(key, 'major');
  const start = rootFor(pcOf(notes[degree]) ?? 0, ALL_STRINGS, 3);
  const out: { pos: FretPos; name: string }[] = [];
  let fret = start.fret;
  for (let k = 0; k < count; k++) {
    out.push({ pos: { string: start.string, fret }, name: notes[(degree + k) % 7] });
    fret += MAJOR_STEPS[(degree + k) % 7];
  }
  return out;
}

/** 和原来的和弦同根音、性质不同的那个：大三 ↔ 小三，减三 → 小三 */
function flipQuality(symbol: string): string {
  const info = mustChordInfo(symbol);
  return prettyNote(triadKind(info) === '大三和弦' ? `${info.tonic}m` : info.tonic);
}

function degreeQuestion(rng: Rng): ChoiceQuestion {
  const key = tonicName(randInt(rng, 0, 11), 'major');
  const chords = diatonicChords(key, 'major');
  const d = randInt(rng, 0, 6);
  const chord = chords[d];
  const info = mustChordInfo(chord.symbol);
  const name = prettyNote(chord.symbol);
  const near = (k: number) => prettyNote(chords[(d + k + 7) % 7].symbol);
  const { options, answer } = choiceFrom(rng, name, [flipQuality(chord.symbol), near(1), near(-1), near(2), near(-2)]);
  return {
    kind: 'choice',
    prompt: `${prettyNote(key)} 大调的第 ${d + 1} 级和弦是什么？`,
    options,
    answer,
    explain: `${prettyNote(key)} 大调的第 ${d + 1} 级是 ${chord.roman}：${info.notes.map(prettyNote).join(' ')}，是${triadKind(info)} ${name}。`,
  };
}

export const lesson5: Lesson = {
  id: 5,
  title: '调内和弦',
  summary: '大调里的七个和弦：I ii iii IV V vi vii°',
  steps: [
    {
      title: '大调音阶',
      text: `
        **大调音阶** 就是 do re mi fa sol la si do。从主音出发，相邻两个音隔的半音数永远是 **全 全 半 全 全 全 半**（在一根弦上就是隔 2 2 1 2 2 2 1 品）。

        图里把大调音阶排在同一根弦上，间隔一眼就能看出来：只有 **3→4** 和 **7→1** 是半音（紧挨着），其余都隔一品。

        换个调，七个音名变了，间隔的规律不变。切到「级数」看 1–7，▶ 播放听一遍。
      `,
      controls: ['key', 'labelMode', 'play'],
      init: { quality: 'major' },
      view: (ctx) => {
        const key = keyOf(ctx);
        const run = scaleRun(key, 0, 8);
        const marks = run.map(({ pos, name }, k): Mark =>
          posMark(pos, ctx.labelMode === 'name' ? prettyNote(name) : String((k % 7) + 1), k % 7 === 0 ? 'root' : 'other'),
        );
        return {
          marks,
          sequence: marks.map((m) => m.pos),
          fretRange: FULL,
          caption: `${prettyNote(key)} 大调：${scaleNotes(key, 'major').map(prettyNote).join(' ')}`,
        };
      },
    },
    {
      title: '隔一个音取一个',
      text: `
        在大调音阶的任意一个音上 **隔一个音取一个**（第 1、3、5 个），就叠出一个三和弦——正是第 2 课的「叠两个三度」。

        选一个级数，看从它开始的五个音：彩色的三个是取出来的和弦音，灰色是跳过的音。数数品：**根音到三音隔 4 品是大三，隔 3 品是小三**。

        音阶里半音的位置是固定的，所以每一级叠出来的和弦性质也是固定的，和调无关。
      `,
      controls: ['key', 'degree', 'labelMode', 'play'],
      init: { quality: 'major' },
      view: (ctx) => {
        const key = keyOf(ctx);
        const chord = diatonicChords(key, 'major')[ctx.degree];
        const info = mustChordInfo(chord.symbol);
        const run = scaleRun(key, ctx.degree, 5);
        const rootPc = pcOf(run[0].name) ?? 0;
        const marks = run.map(({ pos, name }, k) =>
          posMark(
            pos,
            ctx.labelMode === 'name' ? prettyNote(name) : degreeLabel(pcOf(name) ?? 0, rootPc),
            CHORD_ROLES[k] ?? 'other',
          ),
        );
        return {
          marks,
          sequence: [marks[0].pos, marks[2].pos, marks[4].pos],
          fretRange: FULL,
          caption: `${prettyNote(key)} 大调的 ${chord.roman} 级：${info.notes.map(prettyNote).join(' ')} → ${prettyNote(chord.symbol)}（${triadKind(info)}）`,
        };
      },
    },
    {
      title: 'I ii iii IV V vi vii°',
      text: `
        七个级数叠出来的和弦，在 **任何大调** 里都是同一个规律：

        **I、IV、V 是大三和弦**，**ii、iii、vi 是小三和弦**，**vii° 是减三和弦**（1 ♭3 ♭5）。级数大写表示大三、小写表示小三，° 表示减三。

        所以只要知道调，就能直接说出它的七个和弦。选级数看按法、▶ 播放听一下；减三和弦在这里只弹三根相邻的弦。
      `,
      controls: ['key', 'degree', 'labelMode', 'play'],
      init: { quality: 'major' },
      view: (ctx) => {
        const key = keyOf(ctx);
        const chords = diatonicChords(key, 'major');
        const chord = chords[ctx.degree];
        const v = chordVoicing(chord.symbol);
        return {
          marks: voicingMarks(v, mustChordInfo(chord.symbol), ctx.labelMode),
          voicing: v,
          fretRange: FULL,
          caption: `${prettyNote(key)} 大调：${chords.map((c) => `${c.roman} ${prettyNote(c.symbol)}`).join('　')}`,
        };
      },
    },
  ],
  exercise: {
    kind: 'quiz',
    intro: '每题问某个大调的第几级和弦是什么，四选一。一轮 5 题，答对 4 题过关。',
    makeQuestion: degreeQuestion,
  },
};
