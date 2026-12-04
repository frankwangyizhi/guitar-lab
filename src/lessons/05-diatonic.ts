import type { Mark, MarkRole } from '../components/Fretboard/Fretboard';
import { randInt, type Rng } from '../exercises/random';
import { choiceFrom } from '../exercises/round';
import type { ChoiceQuestion } from '../exercises/types';
import { voicingMarks } from '../marks';
import type { FretPos, FretRange } from '../theory/fretboard';
import { diatonicChords } from '../theory/keys';
import { degreeLabel, pcOf, prettyNote, tonicName } from '../theory/notes';
import { scaleNotes } from '../theory/scales';
import { same } from '../i18n/text';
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
  return prettyNote(triadKind(info).en === 'major triad' ? `${info.tonic}m` : info.tonic);
}

function degreeQuestion(rng: Rng): ChoiceQuestion {
  const key = tonicName(randInt(rng, 0, 11), 'major');
  const chords = diatonicChords(key, 'major');
  const d = randInt(rng, 0, 6);
  const chord = chords[d];
  const info = mustChordInfo(chord.symbol);
  const name = prettyNote(chord.symbol);
  const near = (k: number) => prettyNote(chords[(d + k + 7) % 7].symbol);
  const { options, answer } = choiceFrom(
    rng,
    same(name),
    [flipQuality(chord.symbol), near(1), near(-1), near(2), near(-2)].map(same),
  );
  return {
    kind: 'choice',
    prompt: {
      zh: `${prettyNote(key)} 大调的第 ${d + 1} 级和弦是什么？`,
      en: `What chord is on degree ${d + 1} of ${prettyNote(key)} major?`,
    },
    options,
    answer,
    explain: {
      zh: `${prettyNote(key)} 大调的第 ${d + 1} 级是 ${chord.roman}：${info.notes.map(prettyNote).join(' ')}，是${triadKind(info).zh} ${name}。`,
      en: `Degree ${d + 1} of ${prettyNote(key)} major is ${chord.roman}: ${info.notes.map(prettyNote).join(' ')}, the ${triadKind(info).en} ${name}.`,
    },
  };
}

export const lesson5: Lesson = {
  id: 5,
  title: { zh: '调内和弦', en: 'Chords in a key' },
  summary: { zh: '大调里的七个和弦：I ii iii IV V vi vii°', en: 'The seven chords of a major key: I ii iii IV V vi vii°' },
  steps: [
    {
      title: { zh: '大调音阶', en: 'The major scale' },
      text: {
        zh: `
          **大调音阶** 就是 do re mi fa sol la si do。从主音出发，相邻两个音隔的半音数永远是 **全 全 半 全 全 全 半**（在一根弦上就是隔 2 2 1 2 2 2 1 品）。

          图里把大调音阶排在同一根弦上，间隔一眼就能看出来：只有 **3→4** 和 **7→1** 是半音（紧挨着），其余都隔一品。

          换个调，七个音名变了，间隔的规律不变。切到「级数」看 1–7，▶ 播放听一遍。
        `,
        en: `
          The **major scale** is do re mi fa sol la ti do. Starting from the tonic, the gaps between neighboring notes are always **whole whole half whole whole whole half** (on one string: 2 2 1 2 2 2 1 frets).

          The diagram lays the major scale out on a single string so you can see the gaps at a glance: only **3→4** and **7→1** are half steps (right next to each other); every other pair has a fret in between.

          Change the key and the seven note names change, but the pattern of gaps doesn't. Switch to Degrees to see 1–7, and ▶ Play to hear it.
        `,
      },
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
          caption: {
            zh: `${prettyNote(key)} 大调：${scaleNotes(key, 'major').map(prettyNote).join(' ')}`,
            en: `${prettyNote(key)} major: ${scaleNotes(key, 'major').map(prettyNote).join(' ')}`,
          },
        };
      },
    },
    {
      title: { zh: '隔一个音取一个', en: 'Take every other note' },
      text: {
        zh: `
          在大调音阶的任意一个音上 **隔一个音取一个**（第 1、3、5 个），就叠出一个三和弦——正是第 2 课的「叠两个三度」。

          选一个级数，看从它开始的五个音：彩色的三个是取出来的和弦音，灰色是跳过的音。数数品：**根音到三音隔 4 品是大三，隔 3 品是小三**。

          音阶里半音的位置是固定的，所以每一级叠出来的和弦性质也是固定的，和调无关。
        `,
        en: `
          Start on any note of the major scale and **take every other note** (the 1st, 3rd and 5th) and you've stacked a triad: the same "two 3rds stacked" as in lesson 2.

          Pick a degree and look at the five notes starting there: the three colored ones are the chord tones you take, the gray ones are skipped. Count the frets: **root to 3rd is 4 frets for major, 3 frets for minor**.

          The half steps sit in fixed places in the scale, so the chord built on each degree is always the same kind, whatever the key.
        `,
      },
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
          caption: {
            zh: `${prettyNote(key)} 大调的 ${chord.roman} 级：${info.notes.map(prettyNote).join(' ')} → ${prettyNote(chord.symbol)}（${triadKind(info).zh}）`,
            en: `${chord.roman} in ${prettyNote(key)} major: ${info.notes.map(prettyNote).join(' ')} → ${prettyNote(chord.symbol)} (${triadKind(info).en})`,
          },
        };
      },
    },
    {
      title: same('I ii iii IV V vi vii°'),
      text: {
        zh: `
          七个级数叠出来的和弦，在 **任何大调** 里都是同一个规律：

          **I、IV、V 是大三和弦**，**ii、iii、vi 是小三和弦**，**vii° 是减三和弦**（1 ♭3 ♭5）。级数大写表示大三、小写表示小三，° 表示减三。

          所以只要知道调，就能直接说出它的七个和弦。选级数看按法、▶ 播放听一下；减三和弦在这里只弹三根相邻的弦。
        `,
        en: `
          The chords built on the seven degrees follow the same pattern in **every major key**:

          **I, IV and V are major triads**, **ii, iii and vi are minor triads**, and **vii° is a diminished triad** (1 ♭3 ♭5). Uppercase numerals mean major, lowercase mean minor, and ° means diminished.

          So once you know the key, you can name all seven of its chords. Pick a degree to see the shape and ▶ Play to hear it; here the diminished triad is played on three neighboring strings.
        `,
      },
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
          caption: {
            zh: `${prettyNote(key)} 大调：${chords.map((c) => `${c.roman} ${prettyNote(c.symbol)}`).join('　')}`,
            en: `${prettyNote(key)} major: ${chords.map((c) => `${c.roman} ${prettyNote(c.symbol)}`).join('\u2003')}`,
          },
        };
      },
    },
  ],
  exercise: {
    kind: 'quiz',
    intro: { zh: '每题问某个大调的第几级和弦是什么，四选一。一轮 5 题，答对 4 题过关。', en: 'Each question asks for the chord on one degree of a major key. Pick one of four. 5 questions a round; get 4 right to pass.' },
    makeQuestion: degreeQuestion,
  },
};
