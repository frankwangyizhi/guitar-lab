import { describe, expect, it } from 'vitest';
import { seeded } from '../exercises/random';
import { makeRound } from '../exercises/round';
import type { Question } from '../exercises/types';
import { MAX_FRET, STRING_COUNT, type FretPos } from '../theory/fretboard';
import { QUALITIES, tonicName } from '../theory/notes';
import { CAGED_SHAPES } from '../voicings/caged';
import { LESSONS } from './index';
import type { StepContext } from './types';

const LABEL_MODES = ['name', 'degree'] as const;
const CONTEXTS: StepContext[] = [];
for (let tonicPc = 0; tonicPc < 12; tonicPc++) {
  for (const quality of QUALITIES) {
    for (const shape of CAGED_SHAPES) {
      for (const labelMode of LABEL_MODES) {
        CONTEXTS.push({ tonicPc, quality, shape, labelMode, tonic: tonicName(tonicPc, quality) });
      }
    }
  }
}

const onBoard = (p: FretPos) => p.string >= 0 && p.string < STRING_COUNT && p.fret >= 0 && p.fret <= MAX_FRET;

/** 某课某步在指定状态下的画面；默认 G 大三、E 形、音名 */
function view(lessonId: number, stepIndex: number, patch: Partial<StepContext> = {}) {
  const ctx: StepContext = { tonicPc: 7, quality: 'major', shape: 'E', labelMode: 'name', tonic: 'G', ...patch };
  return LESSONS[lessonId].steps[stepIndex].view({ ...ctx, tonic: patch.tonic ?? tonicName(ctx.tonicPc, ctx.quality) });
}

/** 每道题都必须有解：把 check([]) 给出的漏掉位置原样点回去，必须判对 */
function checkQuestion(q: Question) {
  expect(q.prompt).not.toBe('');
  expect(q.explain).not.toBe('');
  if (q.kind === 'fretboard') {
    expect(q.check([]).correct).toBe(false);
    const solution = q.check([]).missed.slice(0, q.picks);
    expect(solution).toHaveLength(q.picks);
    const verdict = q.check(solution);
    expect(verdict.correct).toBe(true);
    expect(verdict.each.every(Boolean)).toBe(true);
    expect(solution.every((p) => onBoard(p) && q.labelAt(p) !== '')).toBe(true);
    expect(q.marks.every((m) => m.id.startsWith('q-'))).toBe(true);
  } else {
    expect(q.options).toHaveLength(4);
    expect(new Set(q.options).size).toBe(4);
    expect(q.answer).toBeGreaterThanOrEqual(0);
    expect(q.explain).toContain(q.options[q.answer]);
  }
}

describe('所有课的通用检查', () => {
  it('id 就是在 LESSONS 里的下标', () => {
    expect(LESSONS.map((l) => l.id)).toEqual(LESSONS.map((_, i) => i));
  });

  for (const lesson of LESSONS) {
    describe(`第 ${lesson.id} 课 ${lesson.title}`, () => {
      it('每一步都有标题和讲解', () => {
        expect(lesson.steps.length).toBeGreaterThan(0);
        for (const s of lesson.steps) {
          expect(s.title).not.toBe('');
          expect(s.text.length).toBeGreaterThan(20);
        }
      });

      it('每一步在 12 个根音 × 大小三 × 5 个指型 × 音名/级数下都画得出来：点都在指板上、有文字、id 不重复', () => {
        for (const step of lesson.steps) {
          for (const ctx of CONTEXTS) {
            const v = step.view(ctx);
            expect(v.marks.length).toBeGreaterThan(0);
            expect(new Set(v.marks.map((m) => m.id)).size).toBe(v.marks.length);
            expect(v.marks.every((m) => onBoard(m.pos) && m.label !== '')).toBe(true);
            expect((v.sequence ?? []).every(onBoard)).toBe(true);
            if (v.voicing) expect(v.voicing.frets).toHaveLength(STRING_COUNT);
          }
        }
      });

      const { exercise } = lesson;
      if (exercise.kind === 'quiz') {
        it('随机出 100 轮题：每题都有解，选择题的解释里写出了正确答案', () => {
          for (let seed = 1; seed <= 100; seed++) makeRound(exercise.makeQuestion, seeded(seed)).forEach(checkQuestion);
        });
      }
    });
  }
});

describe('第 0 课 指板地图', () => {
  it('第 1 步：第 6 弦 0–12 品，13 个音依次播放', () => {
    const v = view(0, 0);
    expect(v.marks.map((m) => m.label)).toEqual(['E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B', 'C', 'C♯', 'D', 'D♯', 'E']);
    expect(v.sequence).toHaveLength(13);
  });
  it('第 2 步：E–F、B–C 两对半音标红', () => {
    const red = view(0, 1).marks.filter((m) => m.role === 'root').map((m) => m.label);
    expect(new Set(red)).toEqual(new Set(['E', 'F', 'B', 'C']));
  });
  it('第 4 步：C 在 0–12 品有 6 个位置，E 有 8 个', () => {
    expect(view(0, 3, { tonicPc: 0 }).marks).toHaveLength(6);
    expect(view(0, 3, { tonicPc: 4 }).marks).toHaveLength(8);
  });
});

describe('第 1 课 音程形状', () => {
  it('第 2 步：从第 6 弦 G 出发连跳两个八度，3 → 5 → 8 品（第二跳跨过 G–B 弦）', () => {
    expect(view(1, 1).marks.slice(0, 3).map((m) => [m.pos.string, m.pos.fret])).toEqual([[0, 3], [2, 5], [4, 8]]);
  });
  it('第 3 步：G 的五度和四度；G 弦上的一组往后多挪一品', () => {
    const got = view(1, 2).marks.map((m) => [m.pos.string, m.pos.fret, m.label]);
    expect(got).toEqual([[0, 3, 'G'], [1, 5, 'D'], [1, 3, 'C'], [3, 12, 'G'], [4, 15, 'D'], [4, 13, 'C']]);
  });
  it('第 4 步：C 的大三度退 1 品、小三度退 2 品；G 弦组的大三度在同一品', () => {
    const got = view(1, 3, { tonicPc: 0 }).marks.map((m) => [m.pos.string, m.pos.fret, m.label]);
    expect(got).toEqual([[1, 3, 'C'], [2, 2, 'E'], [2, 1, 'E♭'], [3, 5, 'C'], [4, 5, 'E'], [4, 4, 'E♭']]);
  });
  it('练习：点根音本身永远不对（八度题也不行）', () => {
    const ex = LESSONS[1].exercise;
    if (ex.kind !== 'quiz') throw new Error('第 1 课应该是 quiz');
    for (let seed = 1; seed <= 200; seed++) {
      const q = ex.makeQuestion(seeded(seed), 0);
      if (q.kind !== 'fretboard') throw new Error('第 1 课应该是点指板题');
      expect(q.check([q.marks[0].pos]).correct).toBe(false);
    }
  });
});
