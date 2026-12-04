import { choiceFrom } from '../exercises/round';
import { pick, randInt, type Rng } from '../exercises/random';
import type { ChoiceQuestion } from '../exercises/types';
import { voicingMarks } from '../marks';
import { CHORD_TYPES, chordFormula, chordSymbolOf, chordTypeOf, prettyChord, type ChordType } from '../theory/chords';
import type { FretRange } from '../theory/fretboard';
import { prettyNote } from '../theory/notes';
import { typeShape } from '../voicings/typeShapes';
import { same, type Text } from '../i18n/text';
import { mustChordInfo } from './helpers';
import type { Control, Lesson, Step, StepContext, StepState, StepView } from './types';

const FULL: FretRange = [0, 15];
const CONTROLS: Control[] = ['key', 'chordType', 'labelMode', 'play'];

/** 根音 + 类型 → 显示用的和弦名、组成音、级数公式 */
function chordParts(pc: number, type: ChordType) {
  const info = mustChordInfo(chordSymbolOf(pc, type));
  return {
    info,
    name: prettyChord(chordSymbolOf(pc, type)),
    notes: info.notes.map(prettyNote).join(' '),
    formula: chordFormula(type),
  };
}

/** 每一步的画面都一样：A 形按法，上方写「Csus4 = C F G · 1 4 5」 */
function typeView(ctx: StepContext): StepView {
  const type = chordTypeOf(ctx.chordType);
  const c = chordParts(ctx.tonicPc, type);
  const v = typeShape(ctx.tonicPc, type.suffix);
  return {
    marks: voicingMarks(v, c.info, ctx.labelMode),
    voicing: v,
    fretRange: FULL,
    caption: same(`${c.name} = ${c.notes} · ${c.formula}`),
  };
}

/** 进入这一步时类型设为 types 的第一种 */
function typeStep(title: Text, types: string[], text: Text, init: Partial<StepState> = {}): Step {
  return { title, text, types, controls: CONTROLS, init: { chordType: types[0], ...init }, view: typeView };
}

/** 听辨题只考这 8 种；dim、aug、dim7、m7♭5 听起来太像，只出认公式题 */
const LISTEN_TYPES = ['', 'm', '5', 'sus2', 'sus4', '7', 'maj7', 'm7'];

/** 认公式题的干扰项：容易混的类型 */
const CONFUSABLE: Record<string, string[]> = {
  '': ['m', 'sus4', 'aug', 'add9'],
  m: ['', 'dim', 'm7', 'sus2'],
  '5': ['', 'm', 'sus2', 'sus4'],
  '7': ['maj7', 'm7', '', 'm7b5'],
  maj7: ['7', 'm7', 'add9', ''],
  m7: ['7', 'maj7', 'm7b5', 'm'],
  sus2: ['sus4', 'add9', '', '5'],
  sus4: ['sus2', '', 'm', '5'],
  add9: ['sus2', '', 'maj7', '7'],
  dim: ['m', 'dim7', 'm7b5', 'aug'],
  dim7: ['dim', 'm7b5', 'm7', '7'],
  aug: ['', 'dim', 'sus4', 'm'],
  m7b5: ['dim7', 'm7', 'dim', '7'],
};

const optionText = (t: ChordType): Text => ({
  zh: `${t.text.zh}（${chordFormula(t)}）`,
  en: `${t.text.en} (${chordFormula(t)})`,
});

function formulaQuestion(rng: Rng): ChoiceQuestion {
  const type = pick(rng, CHORD_TYPES);
  const c = chordParts(randInt(rng, 0, 11), type);
  const { options, answer } = choiceFrom(
    rng,
    same(c.formula),
    CONFUSABLE[type.suffix].map((s) => same(chordFormula(chordTypeOf(s)))),
  );
  return {
    kind: 'choice',
    prompt: { zh: `${c.name} 由哪几个级数组成？`, en: `Which degrees make up ${c.name}?` },
    options,
    answer,
    explain: { zh: `${c.name} = ${c.notes}，级数是 ${c.formula}。`, en: `${c.name} = ${c.notes}, degrees ${c.formula}.` },
  };
}

function listenQuestion(rng: Rng): ChoiceQuestion {
  const type = chordTypeOf(pick(rng, LISTEN_TYPES));
  const pc = randInt(rng, 0, 11);
  const c = chordParts(pc, type);
  const { options, answer } = choiceFrom(rng, optionText(type), LISTEN_TYPES.map((s) => optionText(chordTypeOf(s))));
  return {
    kind: 'choice',
    prompt: { zh: '▶ 听一个和弦，它是哪种？', en: '▶ Listen to a chord. What type is it?' },
    options,
    answer,
    progression: [typeShape(pc, type.suffix)],
    explain: {
      zh: `答案是 ${optionText(type).zh}：刚才弹的是 ${c.name} = ${c.notes}。`,
      en: `It's ${optionText(type).en}: that was ${c.name} = ${c.notes}.`,
    },
  };
}

export const lesson3: Lesson = {
  id: 3,
  title: { zh: '和弦类型', en: 'Chord types' },
  summary: { zh: '字母是根音，后面的记号说明在 1 3 5 上去掉、换掉或加上了什么', en: 'The letter is the root; the symbol after it says what is dropped from, swapped in or added to 1 3 5' },
  steps: [
    typeStep(
      { zh: '读和弦名', en: 'Reading chord names' },
      ['', 'm'],
      {
        zh: `
          和弦名分两部分：**字母是根音**，后面的记号是 **类型**。Cm7 = 根音 C + 类型 m7；F♯sus4 = 根音 F♯ + 类型 sus4。

          什么都不写是 **大三和弦 1 3 5**，写 m 是 **小三和弦 1 ♭3 5**，就是第 2 课的两种。其余的记号，都是在 1 3 5 上 **去掉、换掉或加上** 一个音。

          这一课的指板都用同一个 **A 形**：根音在第 5 弦，换类型时只有一两根弦上的点在动。切换「大三 / 小三」，看第 2 弦的点挪一品。
        `,
        en: `
          A chord name has two parts: **the letter is the root**, and the symbol after it is the **type**. Cm7 = root C + type m7; F♯sus4 = root F♯ + type sus4.

          No symbol at all means a **major triad, 1 3 5**; m means a **minor triad, 1 ♭3 5**. Those are the two from lesson 2. Every other symbol **drops, swaps or adds** a note to 1 3 5.

          Every fretboard in this lesson uses the same **A shape**: root on string 5, and switching types moves only the dots on a string or two. Switch between major and minor and watch the dot on string 2 move one fret.
        `,
      },
      { tonicPc: 0 },
    ),
    typeStep(
      { zh: '5：强力和弦', en: '5: power chords' },
      ['', '5'],
      {
        zh: `
          **5** 叫强力和弦（power chord）：只有 **1 和 5**，常常再叠一个高八度的 1。

          它没有三音，所以 **不分大小**，C5 当 C 用、当 Cm 用都行。少了三音，开了失真也不会糊成一团，所以摇滚里到处都是。

          切换「大三 / 5」：第 2、1 弦不弹了，剩下 1 5 1。平时更常按的是只弹两三根弦、根音在第 6 弦或第 5 弦的那种，查和弦页选「5」能看到。
        `,
        en: `
          **5** is a power chord: just **1 and 5**, often with the 1 doubled an octave up.

          It has no 3rd, so it's **neither major nor minor**: C5 can stand in for C or for Cm. Without a 3rd it stays clear even with heavy distortion, which is why rock uses it everywhere.

          Switch between major and 5: strings 2 and 1 drop out, leaving 1 5 1. The version you'll play more often uses just two or three strings, with the root on string 6 or string 5. Pick "5" on the Chord finder page to see it.
        `,
      },
    ),
    typeStep(
      { zh: 'sus：换掉三音', en: 'sus: swapping the 3rd' },
      ['', 'sus2', 'sus4'],
      {
        zh: `
          sus 是 suspended（悬挂）：把三音 **换成 2 或 4**。

          **sus2 = 1 2 5**，**sus4 = 1 4 5**。没有三音，所以也不分大小；听起来像话没说完，常常接回大三和弦（Dsus4 → D）。

          切换三种：只有第 2 弦的点在动。三音往下挪两品是 2，往上挪一品是 4。
        `,
        en: `
          sus is short for suspended: the 3rd is **swapped for a 2 or a 4**.

          **sus2 = 1 2 5**, **sus4 = 1 4 5**. With no 3rd they're neither major nor minor either. They sound unfinished and often resolve back to the major chord (Dsus4 → D).

          Switch between the three: only the dot on string 2 moves. Two frets below the 3rd is the 2; one fret above is the 4.
        `,
      },
    ),
    typeStep(
      { zh: '七和弦：再叠一个三度', en: 'Seventh chords: one more 3rd' },
      ['', '7', 'maj7', 'm7'],
      {
        zh: `
          在三和弦上 **再叠一个三度**，就是四个音的七和弦。最常见的三种：

          **7 = 1 3 5 ♭7**（属七和弦）。和弦名里只写一个 7，指的就是 **♭7**；
          **maj7 = 1 3 5 7**（大七和弦），写出 maj 才是大七度；
          **m7 = 1 ♭3 5 ♭7**（小七和弦），m 管三音，7 管七音。

          切换看看：大三 → 7，第 3 弦的点往下挪两品（高八度的根音换成 ♭7）；maj7 只挪一品。
        `,
        en: `
          Stack **one more 3rd** on a triad and you get a four-note seventh chord. The three most common:

          **7 = 1 3 5 ♭7** (dominant 7th). A plain 7 in a chord name always means **♭7**;
          **maj7 = 1 3 5 7** (major 7th). It's a major 7th only when the name says maj;
          **m7 = 1 ♭3 5 ♭7** (minor 7th). The m is about the 3rd, the 7 about the 7th.

          Switch and watch: from major to 7, the dot on string 3 moves down two frets (the high root becomes ♭7); maj7 moves it just one fret.
        `,
      },
    ),
    typeStep(
      { zh: 'add9：加一个音', en: 'add9: adding a note' },
      ['', 'add9', 'sus2'],
      {
        zh: `
          **add9 = 1 3 5 9**：在大三和弦上 **加** 一个 9。9 就是高一个八度的 2。

          和 sus2 比一比：sus2 是把 3 **换成** 2，没有三音；add9 **三音还在**，再加上 9，所以还是明确的大和弦，只是更亮、更开阔。

          切换「大三 / add9」：第 3 弦的点往上挪两品，高八度的根音换成 9。
        `,
        en: `
          **add9 = 1 3 5 9**: a major triad with a 9 **added**. A 9 is just a 2 an octave higher.

          Compare it with sus2: sus2 **swaps** the 3 for a 2, so there's no 3rd. add9 **keeps the 3rd** and adds the 9, so it's still clearly major, just brighter and more open.

          Switch between major and add9: the dot on string 3 moves up two frets, and the high root becomes the 9.
        `,
      },
    ),
    typeStep(
      { zh: '改五音：aug、dim、m7♭5、dim7', en: 'Changing the 5th: aug, dim, m7♭5, dim7' },
      ['', 'aug', 'm', 'dim', 'm7b5', 'dim7'],
      {
        zh: `
          最后几种动的是 **五音**：

          **aug = 1 3 ♯5**（增三和弦）：大三和弦的五音升半音；
          **dim = 1 ♭3 ♭5**（减三和弦）：小三和弦的五音降半音，大调的 vii° 就是它；
          **m7♭5 = 1 ♭3 ♭5 ♭7**（半减七，也写 ø7）：减三和弦加 ♭7，大调 vii 级的七和弦；
          **dim7 = 1 ♭3 ♭5 𝄫7**（减七）：𝄫7 和 6 是同一个音，四个音之间都隔小三度。

          这几种听起来紧张、不稳定，一般一闪而过，常用来过渡。
        `,
        en: `
          The last few change the **5th**:

          **aug = 1 3 ♯5** (augmented): a major triad with the 5th raised a half step;
          **dim = 1 ♭3 ♭5** (diminished): a minor triad with the 5th lowered a half step. It's the vii° of a major key;
          **m7♭5 = 1 ♭3 ♭5 ♭7** (half-diminished, also written ø7): a diminished triad plus ♭7, the seventh chord on degree vii of a major key;
          **dim7 = 1 ♭3 ♭5 𝄫7** (diminished 7th): 𝄫7 is the same note as 6, and each note is a minor 3rd from the next.

          These sound tense and unstable. They usually go by quickly, often as a bridge between two chords.
        `,
      },
    ),
  ],
  exercise: {
    kind: 'quiz',
    intro: { zh: '一轮 5 题：第 1、3、5 题看和弦名选级数，第 2、4 题听一个和弦选类型（只考大三、小三、5、sus2、sus4、7、maj7、m7）。答对 4 题过关。', en: 'A round has 5 questions. Questions 1, 3 and 5 show a chord name: pick its degrees. Questions 2 and 4 play a chord: pick its type (only major, minor, 5, sus2, sus4, 7, maj7 and m7). Get 4 right to pass.' },
    makeQuestion: (rng, index) => (index % 2 === 1 ? listenQuestion(rng) : formulaQuestion(rng)),
  },
};
