import { noteSetMarks } from '../marks';
import { noteAt, positionsOf, type FretPos, type FretRange } from '../theory/fretboard';
import { prettyNote, spellPc } from '../theory/notes';
import { posMark } from './helpers';
import type { Lesson } from './types';

const RANGE: FretRange = [0, 12];
const NATURAL_PCS = [0, 2, 4, 5, 7, 9, 11];
const HALF_STEP_PCS = [4, 5, 11, 0]; // E F B C
const nameAt = (pos: FretPos) => prettyNote(spellPc(noteAt(pos).pc));
const isNatural = (pos: FretPos) => NATURAL_PCS.includes(noteAt(pos).pc);
const frets0to12 = (string: number) => Array.from({ length: 13 }, (_, fret) => ({ string, fret }));

export const lesson0: Lesson = {
  id: 0,
  title: { zh: '指板地图', en: 'Fretboard map' },
  summary: { zh: '12 个音、全音半音、六根空弦', en: '12 notes, whole and half steps, the six open strings' },
  steps: [
    {
      title: { zh: '12 个音', en: 'The 12 notes' },
      text: {
        zh: `
          西方音乐只用 **12 个音**，数到第 13 个又回到起点，只是高了一个八度。把它们看成 **模 12 的整数** 最省事：C = 0，C♯ = 1，……，B = 11，再往上一个又是 C。

          吉他上 **每往琴身方向挪一品，音就升高一个半音（+1）**。所以一根弦从空弦弹到第 12 品，正好走完一圈，第 12 品和空弦同名——这就是 12 品有两个圆点的原因。

          下面是第 6 弦（最粗的 E 弦）的 0–12 品：琥珀色是 7 个「白键音」，灰色是升降音。点 **▶ 播放** 听一遍，也可以点指板上任何位置听单个音。
        `,
        en: `
          Western music uses only **12 notes**. Count to the 13th and you are back where you started, just an octave higher. The easiest way to think of them is as **whole numbers mod 12**: C = 0, C♯ = 1, …, B = 11, and one more brings you back to C.

          On guitar, **each fret toward the body raises the note by a half step (+1)**. So a string played from open up to fret 12 goes all the way around, and fret 12 has the same name as the open string. That's why fret 12 has two dots.

          Below are frets 0–12 on string 6 (the thickest, the low E string). Amber dots are the 7 "white-key" notes; gray dots are the sharps and flats. Press **▶ Play** to hear them all, or tap anywhere on the fretboard to hear a single note.
        `,
      },
      controls: ['play'],
      view: () => {
        const run = frets0to12(0);
        return {
          marks: run.map((pos) => posMark(pos, nameAt(pos), isNatural(pos) ? 'target' : 'other')),
          sequence: run,
          fretRange: RANGE,
        };
      },
    },
    {
      title: { zh: '全音和半音', en: 'Whole steps and half steps' },
      text: {
        zh: `
          7 个白键音 **C D E F G A B** 有自己的名字，其余 5 个用升降号表示：C 和 D 中间的音叫 C♯，也叫 D♭。

          相邻两个白键音大多隔 **2 品（全音）**，只有 **E–F** 和 **B–C** 之间只隔 **1 品（半音）**，中间没有别的音。图里红色的就是这两对。

          记住这两处「挤在一起」的地方，就能从任何一个认识的音推出旁边的音：第 5 弦空弦是 A，往上 2 品是 B，再 1 品就是 C。▶ 播放会在第 5 弦上弹一遍 A B C D E F G A。
        `,
        en: `
          The 7 white-key notes **C D E F G A B** have their own names. The other 5 use sharps and flats: the note between C and D is C♯, also called D♭.

          Most neighboring white-key notes are **2 frets apart (a whole step)**. Only **E–F** and **B–C** are **1 fret apart (a half step)**, with nothing in between. Those two pairs are shown in red.

          Remember these two tight spots and you can work out any note from one you know: string 5 open is A, 2 frets up is B, and 1 more fret is C. ▶ Play runs A B C D E F G A on string 5.
        `,
      },
      controls: ['play'],
      view: () => {
        const naturals = [...frets0to12(0), ...frets0to12(1)].filter(isNatural);
        return {
          marks: naturals.map((pos) => posMark(pos, nameAt(pos), HALF_STEP_PCS.includes(noteAt(pos).pc) ? 'root' : 'target')),
          sequence: naturals.filter((p) => p.string === 1),
          fretRange: RANGE,
        };
      },
    },
    {
      title: { zh: '六根空弦', en: 'The six open strings' },
      text: {
        zh: `
          标准调弦从粗到细是 **E A D G B E**（第 6 弦到第 1 弦），红点就是这六个空弦音。

          相邻两根弦大多差 **5 个半音（纯四度）**：第 6 弦按第 5 品，和第 5 弦空弦是同一个音（琥珀色点）。唯一的例外是 **G 弦到 B 弦只差 4 个半音**，要按第 4 品才和 B 弦空弦相同。

          这个「G–B 弦错一品」的规律后面会反复出现：凡是跨过 G、B 两根弦的形状，都要往后多挪一品。▶ 播放会一对一对地弹出来，就像调音时那样。
        `,
        en: `
          Standard tuning, thickest to thinnest, is **E A D G B E** (string 6 to string 1). The red dots are these six open-string notes.

          Most neighboring strings are **5 half steps apart (a perfect 4th)**: string 6 at fret 5 is the same note as string 5 open (amber dot). The one exception is **G to B, only 4 half steps apart**, so you fret the G string at fret 4 to match the open B.

          This "G–B string shift" comes up again and again: any shape that crosses the G and B strings moves up one extra fret. ▶ Play plays each matching pair, the way you would when tuning.
        `,
      },
      controls: ['play'],
      view: () => {
        const open = [0, 1, 2, 3, 4, 5].map((string) => ({ string, fret: 0 }));
        const same = [
          { string: 0, fret: 5 },
          { string: 1, fret: 5 },
          { string: 2, fret: 5 },
          { string: 3, fret: 4 },
          { string: 4, fret: 5 },
        ];
        return {
          marks: [
            ...open.map((pos) => posMark(pos, nameAt(pos), 'root')),
            ...same.map((pos) => posMark(pos, nameAt(pos), 'target')),
          ],
          sequence: same.flatMap((pos) => [pos, { string: pos.string + 1, fret: 0 }]),
          fretRange: RANGE,
        };
      },
    },
    {
      title: { zh: '同一个音遍布指板', en: 'One note, all over the neck' },
      text: {
        zh: `
          选一个音，看它在 0–12 品出现在哪些地方：每根弦上都有一次，空弦正好是这个音的话第 12 品还会再出现一次，一共 6–8 个位置。

          找的时候借助两个规律：
          **隔一根弦、往后 2 品** 是高八度的同一个音（跨过 G–B 弦要往后 3 品）；
          **同一根弦往后 12 品** 还是这个音。

          本课的练习就是这个：60 秒内把某个音的所有位置都点出来。
        `,
        en: `
          Pick a note and see everywhere it shows up between frets 0 and 12: once on every string, plus again at fret 12 if the open string is that note. That's 6–8 places in all.

          Two rules help you find them:
          **Skip a string and move up 2 frets** for the same note an octave higher (move up 3 frets when you cross the G–B strings);
          **12 frets up on the same string** is the same note again.

          That's this lesson's practice: tap every place a note appears in 60 seconds.
        `,
      },
      controls: ['key', 'labelMode', 'play'],
      view: (ctx) => ({
        marks: noteSetMarks([ctx.tonic], ctx.tonic, ctx.labelMode, RANGE),
        sequence: positionsOf(ctx.tonicPc, RANGE).sort((a, b) => noteAt(a).midi - noteAt(b).midi || a.string - b.string),
        fretRange: RANGE,
      }),
    },
  ],
  exercise: {
    kind: 'findNote',
    intro: { zh: '60 秒内，把 0–12 品里某个音的所有位置都点出来。点对 +1，点错 −1。在时间内全部找到，本课就算完成。', en: 'In 60 seconds, tap every place a note appears between frets 0 and 12. +1 for a hit, −1 for a miss. Find them all in time and the lesson is complete.' },
  },
};
