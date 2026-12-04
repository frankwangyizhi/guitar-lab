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
  title: '指板地图',
  summary: '12 个音、全音半音、六根空弦',
  steps: [
    {
      title: '12 个音',
      text: `
        西方音乐只用 **12 个音**，数到第 13 个又回到起点，只是高了一个八度。把它们看成 **模 12 的整数** 最省事：C = 0，C♯ = 1，……，B = 11，再往上一个又是 C。

        吉他上 **每往琴身方向挪一品，音就升高一个半音（+1）**。所以一根弦从空弦弹到第 12 品，正好走完一圈，第 12 品和空弦同名——这就是 12 品有两个圆点的原因。

        下面是第 6 弦（最粗的 E 弦）的 0–12 品：琥珀色是 7 个「白键音」，灰色是升降音。点 **▶ 播放** 听一遍，也可以点指板上任何位置听单个音。
      `,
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
      title: '全音和半音',
      text: `
        7 个白键音 **C D E F G A B** 有自己的名字，其余 5 个用升降号表示：C 和 D 中间的音叫 C♯，也叫 D♭。

        相邻两个白键音大多隔 **2 品（全音）**，只有 **E–F** 和 **B–C** 之间只隔 **1 品（半音）**，中间没有别的音。图里红色的就是这两对。

        记住这两处「挤在一起」的地方，就能从任何一个认识的音推出旁边的音：第 5 弦空弦是 A，往上 2 品是 B，再 1 品就是 C。▶ 播放会在第 5 弦上弹一遍 A B C D E F G A。
      `,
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
      title: '六根空弦',
      text: `
        标准调弦从粗到细是 **E A D G B E**（第 6 弦到第 1 弦），红点就是这六个空弦音。

        相邻两根弦大多差 **5 个半音（纯四度）**：第 6 弦按第 5 品，和第 5 弦空弦是同一个音（琥珀色点）。唯一的例外是 **G 弦到 B 弦只差 4 个半音**，要按第 4 品才和 B 弦空弦相同。

        这个「G–B 弦错一品」的规律后面会反复出现：凡是跨过 G、B 两根弦的形状，都要往后多挪一品。▶ 播放会一对一对地弹出来，就像调音时那样。
      `,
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
      title: '同一个音遍布指板',
      text: `
        选一个音，看它在 0–12 品出现在哪些地方：每根弦上都有一次，空弦正好是这个音的话第 12 品还会再出现一次，一共 6–8 个位置。

        找的时候借助两个规律：
        **隔一根弦、往后 2 品** 是高八度的同一个音（跨过 G–B 弦要往后 3 品）；
        **同一根弦往后 12 品** 还是这个音。

        本课的练习就是这个：60 秒内把某个音的所有位置都点出来。
      `,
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
    intro: '60 秒内，把 0–12 品里某个音的所有位置都点出来。点对 +1，点错 −1。在时间内全部找到，本课就算完成。',
  },
};
