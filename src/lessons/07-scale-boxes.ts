import type { Mark, MarkRole } from '../components/Fretboard/Fretboard';
import { pick, randInt, type Rng } from '../exercises/random';
import type { FretboardQuestion } from '../exercises/types';
import { noteSetMarks, voicingMarks } from '../marks';
import { triadSymbol } from '../theory/chords';
import { noteAt, samePos, type FretPos, type FretRange } from '../theory/fretboard';
import { degreeLabel, pcOf, prefersFlats, prettyNote, QUALITIES, spellPc, tonicName, type Quality } from '../theory/notes';
import { scaleNotes } from '../theory/scales';
import { CAGED_SHAPES } from '../voicings/caged';
import type { BoxScale } from '../voicings/scaleBoxes';
import type { CagedShape } from '../voicings/types';
import type { Text } from '../i18n/text';
import { mustBox, posMark, triadInfo } from './helpers';
import type { Lesson, StepContext, StepView } from './types';

const FULL: FretRange = [0, 15];
const PENTATONIC: Record<Quality, BoxScale> = { major: 'major pentatonic', minor: 'minor pentatonic' };
const SCALE_TEXT: Record<Quality, Text> = {
  major: { zh: '大调五声', en: 'major pentatonic' },
  minor: { zh: '小调五声', en: 'minor pentatonic' },
};
/** 大调音阶比大调五声多出来的 4 和 7，离主音 5 和 11 个半音 */
const ADDED = [5, 11];

/** 从低到高、去掉同音高的重复（G、B 弦交界处同一个音可能出现两次） */
function ascending(ps: FretPos[]): FretPos[] {
  const seen = new Set<number>();
  return [...ps]
    .sort((a, b) => noteAt(a).midi - noteAt(b).midi)
    .filter((p) => {
      const midi = noteAt(p).midi;
      if (seen.has(midi)) return false;
      seen.add(midi);
      return true;
    });
}

const span = (ps: FretPos[]): Text => {
  const frets = ps.map((p) => p.fret);
  const range = `${Math.min(...frets)}–${Math.max(...frets)}`;
  return { zh: `${range} 品`, en: `frets ${range}` };
};

/**
 * 一个 box：CAGED 和弦上的点按和弦角色上色，其余音阶音灰色（大调音阶多出来的 4、7 用紫色）。
 * 点的 id 按「弦-第几个音」取，切换指型时每根弦上的点沿弦滑到下一个 box。
 */
function boxView(ctx: StepContext, tonic: string, quality: Quality, scale: BoxScale, shape: CagedShape): StepView {
  const box = mustBox(tonic, scale, shape);
  const chordMarks = voicingMarks(box.chord, triadInfo(tonic, quality), ctx.labelMode);
  const tonicPc = pcOf(tonic) ?? 0;
  const notes = scaleNotes(tonic, scale);
  const perString = [0, 0, 0, 0, 0, 0];
  const marks = box.positions.map((pos): Mark => {
    const k = perString[pos.string]++;
    const pc = noteAt(pos).pc;
    const label = ctx.labelMode === 'name' ? prettyNote(notes.find((n) => pcOf(n) === pc) ?? '') : degreeLabel(pc, tonicPc);
    const inChord = chordMarks.find((m) => samePos(m.pos, pos));
    let role: MarkRole = 'other';
    if (inChord) role = inChord.role;
    else if (scale === 'major' && ADDED.includes((pc - tonicPc + 12) % 12)) role = 'seventh';
    return posMark(pos, label, role, `${pos.string}-${k}`);
  });
  return {
    marks,
    sequence: ascending(box.positions),
    fretRange: FULL,
    caption: { zh: `${shape} 形 · ${span(box.positions).zh}`, en: `${shape} shape · ${span(box.positions).en}` },
  };
}

/** 给一个 CAGED 和弦指型，点出它所在位置的五声音阶 box 全部 12 个音 */
function boxQuestion(rng: Rng): FretboardQuestion {
  const quality = pick(rng, QUALITIES);
  const tonic = tonicName(randInt(rng, 0, 11), quality);
  const shape = pick(rng, CAGED_SHAPES);
  const scale = PENTATONIC[quality];
  const box = mustBox(tonic, scale, shape);
  const notes = scaleNotes(tonic, scale);
  const flats = prefersFlats(tonic);
  const chordName = prettyNote(triadSymbol(tonic, quality));
  return {
    kind: 'fretboard',
    prompt: {
      zh: `这是 ${chordName} 和弦的 ${shape} 形。点出它所在位置的 ${prettyNote(tonic)} ${SCALE_TEXT[quality].zh} box：每根弦两个音，一共 ${box.positions.length} 个（和弦音也要点）。`,
      en: `This is the ${shape} shape of ${chordName}. Tap the ${prettyNote(tonic)} ${SCALE_TEXT[quality].en} box around it: two notes per string, ${box.positions.length} in all (chord tones included).`,
    },
    marks: voicingMarks(box.chord, triadInfo(tonic, quality), 'name').map((m) => ({ ...m, id: `q-${m.id}` })),
    fretRange: FULL,
    picks: box.positions.length,
    check: (clicked) => {
      const each = clicked.map((p) => box.positions.some((b) => samePos(b, p)));
      const correct = clicked.length === box.positions.length && each.every(Boolean);
      return { each, correct, missed: correct ? [] : box.positions };
    },
    labelAt: (p) => {
      const pc = noteAt(p).pc;
      return prettyNote(notes.find((n) => pcOf(n) === pc) ?? spellPc(pc, flats));
    },
    explain: {
      zh: `${prettyNote(tonic)} ${SCALE_TEXT[quality].zh} = ${notes.map(prettyNote).join(' ')}；${shape} 形的 box 在 ${span(box.positions).zh}，每根弦两个音。`,
      en: `${prettyNote(tonic)} ${SCALE_TEXT[quality].en} = ${notes.map(prettyNote).join(' ')}; the ${shape}-shape box covers ${span(box.positions).en}, two notes per string.`,
    },
  };
}

export const lesson7: Lesson = {
  id: 7,
  title: { zh: '音阶指型', en: 'Scale shapes' },
  summary: { zh: '五声音阶的 5 个 box，每个包着一个 CAGED 指型', en: 'The 5 pentatonic boxes, each wrapped around a CAGED shape' },
  steps: [
    {
      title: { zh: '五声音阶', en: 'The pentatonic scale' },
      text: {
        zh: `
          **五声音阶** 只有五个音：**大调五声 = 1 2 3 5 6**（大调音阶去掉 4 和 7），**小调五声 = 1 ♭3 4 5 ♭7**。

          去掉的正好是大调里那两个半音（3→4、7→1），剩下的音两两之间都不刺耳，怎么弹都不太会错，所以 solo 和即兴最常用它。

          关系大小调的五声是同一组音：G 大调五声和 E 小调五声都是 G A B D E，只是主音（红点）不同。用「大三 / 小三」切换大调五声和小调五声。
        `,
        en: `
          The **pentatonic scale** has just five notes: **major pentatonic = 1 2 3 5 6** (the major scale without 4 and 7), **minor pentatonic = 1 ♭3 4 5 ♭7**.

          The notes left out are exactly the two half steps of the major scale (3→4, 7→1). None of the remaining notes clash, so it's hard to hit a wrong one, which is why solos and improvising lean on this scale most.

          Relative major and minor keys share the same pentatonic notes: G major pentatonic and E minor pentatonic are both G A B D E; only the tonic (red dot) differs. Use the major / minor switch to go between major and minor pentatonic.
        `,
      },
      controls: ['key', 'quality', 'labelMode', 'play'],
      view: (ctx) => {
        const scale = PENTATONIC[ctx.quality];
        const notes = scaleNotes(ctx.tonic, scale);
        return {
          marks: noteSetMarks(notes, ctx.tonic, ctx.labelMode, FULL),
          sequence: ascending(mustBox(ctx.tonic, scale, 'E').positions),
          fretRange: FULL,
          caption: {
            zh: `${prettyNote(ctx.tonic)} ${SCALE_TEXT[ctx.quality].zh}：${notes.map(prettyNote).join(' ')}`,
            en: `${prettyNote(ctx.tonic)} ${SCALE_TEXT[ctx.quality].en}: ${notes.map(prettyNote).join(' ')}`,
          },
        };
      },
    },
    {
      title: { zh: '五个 box', en: 'Five boxes' },
      text: {
        zh: `
          五声音阶在整条指板上可以切成 **5 个 box**，每个 box 跨 4–5 品、每根弦两个音，手不用移动就能弹完。

          每个 box 正好包着一个 **CAGED 和弦指型**：彩色的点就是那个和弦（红 = 根音），灰色是和弦外的音阶音。所以记 box 不用死背：先找到和弦形状，box 就在它周围。

          依次点 C / A / G / E / D，看五个 box 怎样首尾相接铺满琴颈，顺序和 CAGED 一样。
        `,
        en: `
          Across the whole fretboard, the pentatonic scale splits into **5 boxes**. Each box spans 4–5 frets with two notes per string, so you can play all of it without moving your hand.

          Each box wraps around one **CAGED chord shape**: the colored dots are that chord (red = root), and the gray ones are scale notes outside the chord. So there's no need to memorize boxes by rote: find the chord shape, and the box is right around it.

          Tap C / A / G / E / D in turn to see how the five boxes join end to end along the neck, in the same order as CAGED.
        `,
      },
      controls: ['key', 'quality', 'shape', 'labelMode', 'play'],
      view: (ctx) => boxView(ctx, ctx.tonic, ctx.quality, PENTATONIC[ctx.quality], ctx.shape),
    },
    {
      title: { zh: '大调音阶的五个位置', en: 'Five positions of the major scale' },
      text: {
        zh: `
          把大调五声的每个 box 补上 **4 和 7** 两个音（紫色），就是 **大调音阶** 的五个位置，每根弦两到三个音。

          和五声 box 一样，每个位置对应一个 CAGED 和弦指型。练音阶时先按和弦，再弹它周围的音阶，手和耳朵会一起记住「这个音在和弦里是几级」。
        `,
        en: `
          Add **4 and 7** (purple) to each major pentatonic box and you get the five positions of the **major scale**, with two or three notes per string.

          Like the pentatonic boxes, each position matches a CAGED chord shape. When you practice a scale, fret the chord first, then play the scale around it; your hands and ears will learn together which degree of the chord each note is.
        `,
      },
      controls: ['key', 'shape', 'labelMode', 'play'],
      init: { quality: 'major' },
      view: (ctx) => boxView(ctx, tonicName(ctx.tonicPc, 'major'), 'major', 'major', ctx.shape),
    },
  ],
  exercise: {
    kind: 'quiz',
    intro: { zh: '每题给一个 CAGED 和弦指型（大三和弦配大调五声，小三和弦配小调五声），点出它所在位置的五声音阶 box 的全部 12 个音。一轮 5 题，答对 4 题过关。', en: 'Each question shows a CAGED chord shape (major chords go with the major pentatonic, minor chords with the minor pentatonic). Tap all 12 notes of the pentatonic box around it. 5 questions a round; get 4 right to pass.' },
    makeQuestion: boxQuestion,
  },
};
