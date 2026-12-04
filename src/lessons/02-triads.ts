import type { Mark, MarkRole } from '../components/Fretboard/Fretboard';
import { pick, randInt, type Rng } from '../exercises/random';
import type { FretboardQuestion } from '../exercises/types';
import { chordToneMarks, voicingMarks } from '../marks';
import { triadSymbol, type ChordInfo } from '../theory/chords';
import { noteAt, type FretPos, type FretRange } from '../theory/fretboard';
import { intervalLabel, pcOf, prefersFlats, prettyNote, QUALITIES, spellPc, tonicName } from '../theory/notes';
import { nearestShape, triadShapes } from '../voicings/triads';
import { mustCaged, posMark, QUALITY_TEXT, rootFor, triadInfo } from './helpers';
import type { Lesson } from './types';

const FULL: FretRange = [0, 15];
const TOP_STRINGS = [3, 4, 5];
const STRING_SETS = [[0, 1, 2], [1, 2, 3], [2, 3, 4], [3, 4, 5]];
const ROLES: MarkRole[] = ['root', 'third', 'fifth'];
const IDS = ['one', 'three', 'five'];
const pcsOf = (info: ChordInfo) => info.notes.map((n) => pcOf(n) ?? -1);

function triadQuestion(rng: Rng): FretboardQuestion {
  const quality = pick(rng, QUALITIES);
  const tonic = tonicName(randInt(rng, 0, 11), quality);
  const info = triadInfo(tonic, quality);
  const pcs = pcsOf(info);
  const strings = pick(rng, STRING_SETS);
  const shapes = triadShapes(pcs, strings);
  const symbol = prettyNote(triadSymbol(tonic, quality));
  const flats = prefersFlats(tonic);
  return {
    kind: 'fretboard',
    prompt: {
      zh: `在第 ${strings.map((s) => 6 - s).join('、')} 弦上各点一个音，凑出 ${symbol}（${QUALITY_TEXT[quality].zh}和弦）。`,
      en: `Tap one note on each of strings ${strings.map((s) => 6 - s).join(', ')} to make ${symbol} (a ${QUALITY_TEXT[quality].en} chord).`,
    },
    marks: [],
    fretRange: FULL,
    picks: strings.length,
    check: (clicked) => {
      // 同一根弦、同一个音不能用两次；只跟前面点对的比，点错的那一下不占用弦和音
      const each: boolean[] = [];
      const taken: FretPos[] = [];
      for (const p of clicked) {
        const pc = noteAt(p).pc;
        const ok =
          strings.includes(p.string) &&
          pcs.includes(pc) &&
          !taken.some((e) => e.string === p.string || noteAt(e).pc === pc);
        each.push(ok);
        if (ok) taken.push(p);
      }
      const correct = clicked.length === strings.length && each.every(Boolean);
      return { each, correct, missed: correct ? [] : nearestShape(shapes, clicked) };
    },
    labelAt: (p) => {
      const pc = noteAt(p).pc;
      return prettyNote(info.notes.find((n) => pcOf(n) === pc) ?? spellPc(pc, flats));
    },
    explain: {
      zh: `${symbol} = ${info.notes.map(prettyNote).join(' ')}（${quality === 'major' ? '1 3 5' : '1 ♭3 5'}）。`,
      en: `${symbol} = ${info.notes.map(prettyNote).join(' ')} (${quality === 'major' ? '1 3 5' : '1 ♭3 5'}).`,
    },
  };
}

export const lesson2: Lesson = {
  id: 2,
  title: { zh: '三和弦', en: 'Triads' },
  summary: { zh: '大三 = 1 3 5，小三 = 1 ♭3 5', en: 'Major = 1 3 5, minor = 1 ♭3 5' },
  steps: [
    {
      title: { zh: '叠两个三度', en: 'Two 3rds stacked' },
      text: {
        zh: `
          三和弦就是 **从根音往上叠两个三度**：

          **大三和弦** = 大三度 + 小三度 → 级数 **1 3 5**（离根音 0、4、7 个半音）；
          **小三和弦** = 小三度 + 大三度 → 级数 **1 ♭3 5**（离根音 0、3、7 个半音）。

          两者的根音和五音一模一样，**只有三音差一个半音**。切换「大三 / 小三」，看中间那个点挪一品；▶ 播放听听亮和暗的区别。
        `,
        en: `
          A triad is **two 3rds stacked up from the root**:

          **Major triad** = major 3rd + minor 3rd → degrees **1 3 5** (0, 4 and 7 half steps above the root);
          **Minor triad** = minor 3rd + major 3rd → degrees **1 ♭3 5** (0, 3 and 7 half steps above the root).

          The two share the same root and 5th; **only the 3rd differs, by one half step**. Switch between major and minor and watch the middle dot move one fret; ▶ Play to hear bright versus dark.
        `,
      },
      controls: ['key', 'quality', 'labelMode', 'play'],
      view: (ctx) => {
        const info = triadInfo(ctx.tonic, ctx.quality);
        const root = rootFor(ctx.tonicPc, [0, 1], 8);
        const semis = [0, ctx.quality === 'major' ? 4 : 3, 7];
        const marks = semis.map((d, i): Mark => {
          const pos: FretPos = { string: root.string, fret: root.fret + d };
          const label = ctx.labelMode === 'name' ? prettyNote(info.notes[i]) : intervalLabel(info.intervals[i]);
          return posMark(pos, label, ROLES[i], IDS[i]);
        });
        return { marks, sequence: marks.map((m) => m.pos), fretRange: FULL };
      },
    },
    {
      title: { zh: '大三、小三横按', en: 'Major and minor barre chords' },
      text: {
        zh: `
          你常按的 E 型横按就是一个完整的三和弦：六根弦上只有 1、3、5 三个音，各自重复了几遍。

          切换大三 / 小三：**只有第 3 弦上的点挪了一品**，它就是三音；其余五个点（根音和五音）纹丝不动。这就是为什么大横按改小横按只要抬起一根手指。
        `,
        en: `
          The E-shape barre chord you already play is a complete triad: all six strings hold just three notes, 1, 3 and 5, each repeated a few times.

          Switch between major and minor: **only the dot on string 3 moves one fret**. That's the 3rd. The other five dots (roots and 5ths) don't move at all. That's why turning a major barre chord into a minor one takes lifting just one finger.
        `,
      },
      controls: ['key', 'quality', 'labelMode', 'play'],
      view: (ctx) => {
        const v = mustCaged(ctx.tonic, ctx.quality, 'E');
        return { marks: voicingMarks(v, triadInfo(ctx.tonic, ctx.quality), ctx.labelMode), voicing: v, fretRange: FULL };
      },
    },
    {
      title: { zh: '相邻三根弦', en: 'Three neighboring strings' },
      text: {
        zh: `
          不用六根弦全按，**三根相邻的弦** 各弹一个音就能凑齐一个三和弦，伴奏和 solo 里都很常用。

          图里只画了第 3、2、1 弦上的和弦音。沿着琴颈往上走，三个音轮流待在最低的那根弦上：根音在下、三音在下、五音在下，然后又是根音在下，高了一个八度。这三种排法叫 **原位** 和 **转位**。

          其他三根一组的弦也是同样的道理。练习会随机给一组弦，让你在上面凑出指定的和弦。
        `,
        en: `
          You don't need all six strings. **Three neighboring strings**, one note each, are enough for a full triad, and you'll use this all the time in comping and solos.

          The diagram shows only the chord tones on strings 3, 2 and 1. Moving up the neck, the three notes take turns on the lowest string: root on the bottom, then the 3rd, then the 5th, then the root again an octave higher. These three orders are called **root position** and **inversions**.

          Every other group of three strings works the same way. The practice picks a random group of strings and asks you to build a given chord on it.
        `,
      },
      controls: ['key', 'quality', 'labelMode', 'play'],
      view: (ctx) => {
        const info = triadInfo(ctx.tonic, ctx.quality);
        return {
          marks: chordToneMarks(info, ctx.labelMode).filter((m) => TOP_STRINGS.includes(m.pos.string)),
          sequence: triadShapes(pcsOf(info), TOP_STRINGS)[0] ?? [],
          fretRange: FULL,
        };
      },
    },
  ],
  exercise: {
    kind: 'quiz',
    intro: { zh: '每题给一个三和弦和三根相邻的弦，在每根弦上各点一个音，三个音要恰好是这个和弦的三个音（顺序不限）。一轮 5 题，答对 4 题过关。', en: 'Each question gives you a triad and three neighboring strings. Tap one note on each string so the three notes are exactly the three notes of the chord, in any order. 5 questions a round; get 4 right to pass.' },
    makeQuestion: triadQuestion,
  },
};
