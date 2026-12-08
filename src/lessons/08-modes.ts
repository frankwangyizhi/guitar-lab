import type { Mark, MarkRole } from '../components/Fretboard/Fretboard';
import { pick, randInt, type Rng } from '../exercises/random';
import { choiceFrom } from '../exercises/round';
import type { ChoiceQuestion } from '../exercises/types';
import { same, type Text } from '../i18n/text';
import type { LabelMode } from '../store/progress';
import { noteAt, OPEN_MIDI, positionsOf, STRING_COUNT, type FretPos, type FretRange } from '../theory/fretboard';
import {
  BRIGHTNESS, MODES, modeDegrees, modeFormula, modeNotes, modeOf, modeTonic, parentMajor, type ModeName,
} from '../theory/modes';
import { pcOf, prettyNote, tonicName } from '../theory/notes';
import { ascendingUnique, mustBox, posMark, progressionChords, rootFor } from './helpers';
import type { Control, Lesson, Step, StepContext, StepView } from './types';

const FULL: FretRange = [0, 15];
/** 第 1 步：C 大调的音铺满 0–12 品 */
const MAP_RANGE: FretRange = [0, 12];
const ALL: readonly ModeName[] = MODES.map((m) => m.name);
const C_MAJOR = modeNotes('C', 'ionian');
const CONTROLS: Control[] = ['key', 'mode', 'labelMode', 'play'];

/** 一个调式在某个根音上的音：拼法、pitch class、级数，三个数组一一对应，第一个是根音 */
type Tones = { name: ModeName; notes: string[]; pcs: number[]; degrees: string[] };

function tonesOf(tonic: string, name: ModeName): Tones {
  const notes = modeNotes(tonic, name);
  return { name, notes, pcs: notes.map((n) => pcOf(n) ?? 0), degrees: modeDegrees(name) };
}

/** 调式音的标记：根音红色；highlight 时和大调 / 自然小调不一样的音（特色音）紫色；其余灰色 */
function toneMark(pos: FretPos, t: Tones, labelMode: LabelMode, highlight: boolean, id?: string): Mark {
  const i = t.pcs.indexOf(noteAt(pos).pc);
  const degree = t.degrees[i];
  let role: MarkRole = 'other';
  if (i === 0) role = 'root';
  else if (highlight && modeOf(t.name).changed.includes(degree)) role = 'seventh';
  return posMark(pos, labelMode === 'name' ? prettyNote(t.notes[i]) : degree, role, id);
}

/** 'D Dorian'、'G Ionian 大调' / 'G Ionian (major)' */
function titleOf(tonic: string, name: ModeName): Text {
  const { label } = modeOf(name);
  return { zh: `${prettyNote(tonic)} ${label.zh}`, en: `${prettyNote(tonic)} ${label.en}` };
}

const noteList = (t: Tones) => t.notes.map(prettyNote).join(' ');

/** 一个把位：根音取第 6 弦或第 5 弦 8 品以内最低的位置，范围是根音品位 −1 到 +4 品 */
function positionOf(t: Tones): { root: FretPos; range: FretRange } {
  const root = rootFor(t.pcs[0], [0, 1], 8);
  return { root, range: [Math.max(0, root.fret - 1), root.fret + 4] };
}

/** 把位里某个音高的位置：取最低的那根弦 */
function placeOf(midi: number, range: FretRange): FretPos {
  for (let string = 0; string < STRING_COUNT; string++) {
    const fret = midi - OPEN_MIDI[string];
    if (fret >= range[0] && fret <= range[1]) return { string, fret };
  }
  throw new Error(`${range[0]}–${range[1]} 品里没有 MIDI ${midi}`);
}

/** 从根音起一个八度上行再下行回根音，15 个音，都在 positionOf 的把位里 */
export function modeRun(tonic: string, name: ModeName): FretPos[] {
  const t = tonesOf(tonic, name);
  const { root, range } = positionOf(t);
  const base = noteAt(root).midi;
  const up = [...t.pcs.map((pc) => base + ((pc - t.pcs[0] + 12) % 12)), base + 12].map((m) => placeOf(m, range));
  return [...up, ...up.slice(0, -1).reverse()];
}

/** 第 1 步：C 大调的音铺满 0–12 品，调式主音（C 大调的第 degree 个音）红色 */
function sameNotesView(ctx: StepContext): StepView {
  const tonic = C_MAJOR[modeOf(ctx.mode).degree];
  const t = tonesOf(tonic, ctx.mode);
  const title = titleOf(tonic, ctx.mode);
  return {
    marks: t.pcs.flatMap((pc) => positionsOf(pc, MAP_RANGE)).map((pos) => toneMark(pos, t, ctx.labelMode, false)),
    sequence: modeRun(tonic, ctx.mode),
    fretRange: MAP_RANGE,
    caption: {
      zh: `${title.zh} = C 大调的音从 ${tonic} 开始：${noteList(t)}`,
      en: `${title.en} = the C major notes starting from ${tonic}: ${noteList(t)}`,
    },
  };
}

/** 第 2–5 步：同一个根音上、一个把位里的调式音；播放 = 和弦循环 + 音阶 */
function positionView(ctx: StepContext): StepView {
  const tonic = modeTonic(ctx.tonicPc, ctx.mode);
  const t = tonesOf(tonic, ctx.mode);
  const { range } = positionOf(t);
  const marks: Mark[] = [];
  for (let string = 0; string < STRING_COUNT; string++) {
    for (let fret = range[0]; fret <= range[1]; fret++) {
      const pos = { string, fret };
      if (t.pcs.includes(noteAt(pos).pc)) marks.push(toneMark(pos, t, ctx.labelMode, true));
    }
  }
  const title = titleOf(tonic, ctx.mode);
  const formula = modeFormula(ctx.mode);
  return {
    marks,
    sequence: modeRun(tonic, ctx.mode),
    backing: progressionChords([...modeOf(ctx.mode).vamp], tonic, ctx.labelMode).map((c) => c.voicing),
    fretRange: FULL,
    caption: { zh: `${title.zh} = ${noteList(t)} · ${formula}`, en: `${title.en} = ${noteList(t)} · ${formula}` },
  };
}

/** 第 6 步：母大调在这个 CAGED 形的大调音阶 box（第 7 课）；点的 id 按「弦-第几个音」，换形时沿弦滑动 */
function boxView(ctx: StepContext): StepView {
  const tonic = modeTonic(ctx.tonicPc, ctx.mode);
  const t = tonesOf(tonic, ctx.mode);
  const parent = parentMajor(tonic, ctx.mode);
  const box = mustBox(parent, 'major', ctx.shape);
  const perString = [0, 0, 0, 0, 0, 0];
  const marks = box.positions.map((pos) => toneMark(pos, t, ctx.labelMode, true, `${pos.string}-${perString[pos.string]++}`));
  const frets = box.positions.map((p) => p.fret);
  const span = `${Math.min(...frets)}–${Math.max(...frets)}`;
  const title = titleOf(tonic, ctx.mode);
  return {
    marks,
    sequence: ascendingUnique(box.positions),
    fretRange: FULL,
    caption: {
      zh: `${title.zh} 在 ${prettyNote(parent)} 大调的 ${ctx.shape} 形 box · ${span} 品`,
      en: `${title.en} in the ${ctx.shape}-shape box of ${prettyNote(parent)} major · frets ${span}`,
    },
  };
}

function modeStep(title: Text, modes: readonly ModeName[], text: Text): Step {
  return { title, text, controls: CONTROLS, modes, init: { mode: modes[0] }, view: positionView };
}

/** 选项：正确的调式 + 其余六个里随机三个 */
const labelsBut = (name: ModeName) => MODES.filter((m) => m.name !== name).map((m) => m.label);

/** 和大调 / 自然小调比改了什么 */
function changeText(name: ModeName): Text {
  const m = modeOf(name);
  const base = m.base === 'major' ? { zh: '大调', en: 'the major scale' } : { zh: '自然小调', en: 'natural minor' };
  if (m.changed.length === 0) return { zh: `就是${base.zh}`, en: `it's just ${base.en}` };
  const mine = modeDegrees(name);
  const was = modeDegrees(m.base === 'major' ? 'ionian' : 'aeolian').filter((d, i) => d !== mine[i]);
  return {
    zh: `${base.zh}的 ${was.join('、')} 改成 ${m.changed.join('、')}`,
    en: `${base.en} with ${m.changed.join(' ')} instead of ${was.join(' ')}`,
  };
}

/** 名字 → 级数 */
function nameToFormula(rng: Rng, name: ModeName): ChoiceQuestion {
  const tonic = modeTonic(randInt(rng, 0, 11), name);
  const title = titleOf(tonic, name);
  const formula = modeFormula(name);
  const { options, answer } = choiceFrom(rng, same(formula), MODES.filter((m) => m.name !== name).map((m) => same(modeFormula(m.name))));
  const change = changeText(name);
  return {
    kind: 'choice',
    prompt: { zh: `${title.zh} 的级数是？`, en: `What are the degrees of ${title.en}?` },
    options,
    answer,
    explain: {
      zh: `${title.zh} = ${noteList(tonesOf(tonic, name))}，级数 ${formula}：${change.zh}。`,
      en: `${title.en} = ${noteList(tonesOf(tonic, name))}, degrees ${formula}: ${change.en}.`,
    },
  };
}

/** 级数 → 名字 */
function formulaToName(rng: Rng, name: ModeName): ChoiceQuestion {
  const m = modeOf(name);
  const { options, answer } = choiceFrom(rng, m.label, labelsBut(name));
  const change = changeText(name);
  return {
    kind: 'choice',
    prompt: { zh: `${modeFormula(name)} 是哪个调式？`, en: `Which mode is ${modeFormula(name)}?` },
    options,
    answer,
    explain: { zh: `${m.label.zh}：${change.zh}。`, en: `${m.label.en}: ${change.en}.` },
  };
}

/** 同一组音：某个大调的音从第几个音开始 */
function sameNotesQuestion(rng: Rng, name: ModeName): ChoiceQuestion {
  const m = modeOf(name);
  const key = tonicName(randInt(rng, 0, 11), 'major');
  const start = modeNotes(key, 'ionian')[m.degree];
  const notes = modeNotes(start, name).map(prettyNote).join(' ');
  const { options, answer } = choiceFrom(rng, m.label, labelsBut(name));
  const n = m.degree + 1;
  return {
    kind: 'choice',
    prompt: {
      zh: `${prettyNote(key)} 大调的音从 ${prettyNote(start)} 开始，是哪个调式？`,
      en: `The notes of ${prettyNote(key)} major starting from ${prettyNote(start)}: which mode is that?`,
    },
    options,
    answer,
    explain: {
      zh: `${prettyNote(start)} 是 ${prettyNote(key)} 大调的第 ${n} 个音，从大调第 ${n} 个音开始就是 ${m.label.zh}：${notes}。`,
      en: `${prettyNote(start)} is note ${n} of ${prettyNote(key)} major, and starting from note ${n} of a major scale gives ${m.label.en}: ${notes}.`,
    },
  };
}

/** 听辨：随机根音、随机调式，和弦循环 + 音阶 */
function listenQuestion(rng: Rng): ChoiceQuestion {
  const name = pick(rng, ALL);
  const m = modeOf(name);
  const tonic = modeTonic(randInt(rng, 0, 11), name);
  const chords = progressionChords([...m.vamp], tonic, 'name');
  const { options, answer } = choiceFrom(rng, m.label, labelsBut(name));
  const title = titleOf(tonic, name);
  const names = chords.map((c) => c.name).join('–');
  const romans = m.vamp.join('–');
  const scale = `${noteList(tonesOf(tonic, name))} · ${modeFormula(name)}`;
  return {
    kind: 'choice',
    prompt: { zh: '▶ 听一段和弦循环和上面的音阶，这是哪个调式？', en: '▶ Listen to the chord loop and the scale over it. Which mode is it?' },
    options,
    answer,
    progression: chords.map((c) => c.voicing),
    melody: modeRun(tonic, name),
    explain: {
      zh: `答案是 ${m.label.zh}：和弦循环 ${names}（${romans}），音阶 ${title.zh} = ${scale}。`,
      en: `It's ${m.label.en}: the loop is ${names} (${romans}), and the scale is ${title.en} = ${scale}.`,
    },
  };
}

function makeQuestion(rng: Rng, index: number): ChoiceQuestion {
  if (index % 2 === 1) return listenQuestion(rng);
  const name = pick(rng, ALL);
  const kind = randInt(rng, 0, 2);
  if (kind === 0) return nameToFormula(rng, name);
  if (kind === 1) return formulaToName(rng, name);
  return sameNotesQuestion(rng, name);
}

export const lesson8: Lesson = {
  id: 8,
  title: { zh: '调式', en: 'Modes' },
  summary: {
    zh: '同一组音换个主音：七个调式，每个都是大调或自然小调改一两个音',
    en: 'Same notes, new home: seven modes, each a major or natural minor scale with a note or two changed',
  },
  steps: [
    {
      title: { zh: '同一组音，换个主音', en: 'Same notes, new home' },
      text: {
        zh: `
          把 C 大调的七个音 C D E F G A B 换一个音当主音（红点），听起来就是另一种味道，这就是 **调式**。从第 1 个音开始是 Ionian（伊奥尼亚，就是大调），从第 2 个音 D 开始是 **Dorian**（多利亚），往后依次是 Phrygian（弗里几亚）、Lydian（利底亚）、Mixolydian（混合利底亚）、Aeolian（爱奥利亚，就是自然小调）、Locrian（洛克里亚）。

          指板上的音一直不变，变的只是哪个音当家。切到「级数」看：同一组音，从不同的主音数起，级数公式就不一样。

          点「播放」从主音弹一个八度上去再下来。光弹音阶，耳朵很难听出主音在哪，所以下一步开始会垫上和弦。
        `,
        en: `
          Take the seven notes of C major, C D E F G A B, and make a different note home (the red dot): it takes on a different flavor. That's a **mode**. Starting on note 1 gives Ionian (the major scale); starting on note 2, D, gives **Dorian**; after that come Phrygian, Lydian, Mixolydian, Aeolian (the natural minor scale) and Locrian.

          The notes on the fretboard never change; only the home note does. Switch to degrees: the same notes counted from a different home note give a different formula.

          Tap Play to hear one octave up from the home note and back down. A bare scale doesn't tell your ear where home is, so from the next step on a chord loop plays underneath.
        `,
      },
      controls: ['mode', 'labelMode', 'play'],
      modes: ALL,
      init: { mode: 'dorian' },
      view: sameNotesView,
    },
    modeStep({ zh: '从亮到暗', en: 'Bright to dark' }, BRIGHTNESS, {
      zh: `
        换成 **同一个根音**（例如都从 G 开始）来比，七个调式可以从亮排到暗：**Lydian → Ionian → Mixolydian → Dorian → Aeolian → Phrygian → Locrian**。

        每往右一个，就有一个音降半音：Lydian 的 ♯4 降成 4 是 Ionian，再把 7 降成 ♭7 是 Mixolydian，接着降 3 是 Dorian，降 6 是 Aeolian，降 2 是 Phrygian，最后降 5 是 Locrian。降的音越多，听起来越暗。

        指板上是一个把位里的调式音，根音红色，紫色是和大调或自然小调不一样的音（特色音）。点「播放」：先垫上这个调式典型的和弦循环，再在上面弹音阶，主音在哪一下就听出来了。
      `,
      en: `
        Now compare them on **the same root** (say, all starting on G). The seven modes line up from bright to dark: **Lydian → Ionian → Mixolydian → Dorian → Aeolian → Phrygian → Locrian**.

        Each step to the right lowers one note by a half step: lower Lydian's ♯4 to 4 and you get Ionian; lower 7 to ♭7 for Mixolydian, then 3 for Dorian, 6 for Aeolian, 2 for Phrygian, and finally 5 for Locrian. The more lowered notes, the darker it sounds.

        The fretboard shows the mode in one position: red is the root, and purple marks the notes that differ from the major or natural minor scale (the characteristic notes). Tap Play: a typical chord loop for the mode plays underneath with the scale over it, so you hear right away where home is.
      `,
    }),
    modeStep({ zh: '大调家族', en: 'The major family' }, ['ionian', 'lydian', 'mixolydian'], {
      zh: `
        3 是大三度的三个调式听起来偏亮，主和弦是大三和弦。拿 **Ionian（大调）** 当参照：

        **Lydian = 大调把 4 升成 ♯4**。♯4 让声音飘起来，有点梦幻，电影配乐很爱用。典型的和弦循环是 I–II（如 F–G，根音 F）。

        **Mixolydian = 大调把 7 降成 ♭7**。少了导音，没那么想「回家」，更松，带点摇滚和布鲁斯的味道。典型的和弦循环是 I–♭VII（如 G–F，根音 G）。

        在三个调式之间切换，听紫色的那个音怎样改变整体的感觉。
      `,
      en: `
        The three modes with a major 3rd sound bright, and their home chord is a major triad. Use **Ionian (the major scale)** as the reference:

        **Lydian = major with 4 raised to ♯4**. The ♯4 makes it float, a little dreamy; film scores love it. A typical loop is I–II (like F–G, root F).

        **Mixolydian = major with 7 lowered to ♭7**. Without the leading tone it doesn't pull home as hard; it feels looser, with a rock and blues flavor. A typical loop is I–♭VII (like G–F, root G).

        Switch between the three and listen to how the purple note changes the overall feel.
      `,
    }),
    modeStep({ zh: '小调家族', en: 'The minor family' }, ['aeolian', 'dorian', 'phrygian'], {
      zh: `
        3 是小三度、5 是纯五度的三个调式听起来偏暗，主和弦是小三和弦。拿 **Aeolian（自然小调）** 当参照：

        **Dorian = 自然小调把 ♭6 升成 6**。小调里带一点亮，爵士、放克和很多摇滚 solo 都用它。典型的和弦循环是 i–IV（如 Am–D，根音 A）。

        **Phrygian = 自然小调把 2 降成 ♭2**。♭2 紧贴着根音，带着西班牙、弗拉明戈和金属的味道。典型的和弦循环是 i–♭II（如 Em–F，根音 E）。

        Aeolian 自己典型的和弦循环是 i–♭VI–♭VII（如 Am–F–G）。
      `,
      en: `
        The three modes with a minor 3rd and a perfect 5th sound darker, and their home chord is a minor triad. Use **Aeolian (natural minor)** as the reference:

        **Dorian = natural minor with ♭6 raised to 6**. A touch of brightness inside minor; jazz, funk and lots of rock solos use it. A typical loop is i–IV (like Am–D, root A).

        **Phrygian = natural minor with 2 lowered to ♭2**. The ♭2 sits right next to the root and brings a Spanish, flamenco and metal flavor. A typical loop is i–♭II (like Em–F, root E).

        Aeolian's own typical loop is i–♭VI–♭VII (like Am–F–G).
      `,
    }),
    modeStep({ zh: 'Locrian', en: 'Locrian' }, ['locrian', 'aeolian'], {
      zh: `
        **Locrian = 自然小调把 2 和 5 都降半音**：1 ♭2 ♭3 4 ♭5 ♭6 ♭7，是七个调式里最暗的。

        ♭5 让主和弦变成 **减三和弦**（i°），它本身就不稳定，耳朵很难觉得「到家了」，所以 Locrian 很少撑起一整首歌，多半在金属里或者减和弦上短短地出现一下。典型的和弦循环是 i°–♭II（如 Bdim–C，根音 B）。

        和 Aeolian 来回切换，听多降两个音之后暗了多少。
      `,
      en: `
        **Locrian = natural minor with both 2 and 5 lowered**: 1 ♭2 ♭3 4 ♭5 ♭6 ♭7. It's the darkest of the seven.

        The ♭5 turns the home chord into a **diminished triad** (i°), which is unstable on its own, so your ear never quite feels at home. That's why Locrian rarely carries a whole song; it mostly shows up briefly in metal or over a diminished chord. A typical loop is i°–♭II (like Bdim–C, root B).

        Switch back and forth with Aeolian to hear how much darker two extra lowered notes make it.
      `,
    }),
    {
      title: { zh: '在学过的 box 里找调式', en: 'Modes in the boxes you know' },
      text: {
        zh: `
          调式不用另记指型：D Dorian 的音就是 C 大调的音，所以 **第 7 课的大调音阶 box 拿来就能用**，只是把主音换成调式的根音。

          先找 **母大调**：Dorian 从大调的第 2 个音开始，所以 D Dorian 的母大调是 C；G Mixolydian 从第 5 个音开始，母大调也是 C。指板上是母大调的 box，红点是调式的根音，紫色是特色音。

          换 C / A / G / E / D 五个形，同一个调式在整条琴颈上都能弹。弹的时候眼睛盯着红点，把它当成家。
        `,
        en: `
          Modes don't need new shapes: D Dorian uses the notes of C major, so **the major-scale boxes from lesson 7 work as they are**; only the home note moves to the mode's root.

          First find the **parent major**: Dorian starts on note 2 of a major scale, so the parent of D Dorian is C; G Mixolydian starts on note 5, so its parent is C too. The fretboard shows the parent major's box, with the mode's root in red and its characteristic notes in purple.

          Switch through the C / A / G / E / D shapes to play the same mode all along the neck. As you play, keep your eyes on the red dots and treat them as home.
        `,
      },
      controls: ['key', 'mode', 'shape', 'labelMode', 'play'],
      modes: ALL,
      init: { mode: 'dorian' },
      view: boxView,
    },
  ],
  exercise: {
    kind: 'quiz',
    intro: {
      zh: '认公式和听辨混着来，七个调式都会考：第 1、3、5 题问名字、级数，或者从大调第几个音开始；第 2、4 题放一段和弦循环和上面的音阶，说出是哪个调式。一轮 5 题，答对 4 题过关。',
      en: 'A mix of formulas and listening, covering all seven modes: questions 1, 3 and 5 ask about names, degrees, or which note of a major scale a mode starts on; questions 2 and 4 play a chord loop with a scale over it, and you name the mode. 5 questions a round; get 4 right to pass.',
    },
    makeQuestion,
  },
};
