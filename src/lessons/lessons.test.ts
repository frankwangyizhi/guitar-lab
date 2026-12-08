import { describe, expect, it } from 'vitest';
import type { Mark } from '../components/Fretboard/Fretboard';
import { parseRichText } from '../components/RichText/parse';
import { seeded } from '../exercises/random';
import { makeRound } from '../exercises/round';
import type { Question } from '../exercises/types';
import { MAX_FRET, noteAt, STRING_COUNT, type FretPos } from '../theory/fretboard';
import type { Text } from '../i18n/text';
import { lowestFret } from '../theory/intervals';
import { CHORD_TYPES, chordInfo } from '../theory/chords';
import { diatonicChords } from '../theory/keys';
import { MODES, modeTonic } from '../theory/modes';
import { intervalLabel, QUALITIES, tonicName } from '../theory/notes';
import { CAGED_SHAPES } from '../voicings/caged';
import { modeRun } from './08-modes';
import { LESSONS } from './index';
import type { StepContext } from './types';

const LABEL_MODES = ['name', 'degree'] as const;
const CONTEXTS: StepContext[] = [];
// 类型轮流取，不做全组合，免得测试变慢
let n = 0;
for (let tonicPc = 0; tonicPc < 12; tonicPc++) {
  for (const quality of QUALITIES) {
    for (const shape of CAGED_SHAPES) {
      for (const labelMode of LABEL_MODES) {
        for (let degree = 0; degree < 7; degree++) {
          CONTEXTS.push({
            tonicPc, quality, shape, degree, labelMode, tonic: tonicName(tonicPc, quality),
            chordType: CHORD_TYPES[n++ % CHORD_TYPES.length].suffix,
            mode: MODES[degree].name,
          });
        }
      }
    }
  }
}

const onBoard = (p: FretPos) => p.string >= 0 && p.string < STRING_COUNT && p.fret >= 0 && p.fret <= MAX_FRET;

/** 某课某步在指定状态下的画面；默认 G 大三、E 形、I 级、音名 */
function view(lessonId: number, stepIndex: number, patch: Partial<StepContext> = {}) {
  const ctx: StepContext = {
    tonicPc: 7, quality: 'major', shape: 'E', degree: 0, chordType: '', mode: 'dorian', labelMode: 'name', tonic: 'G', ...patch,
  };
  return LESSONS[lessonId].steps[stepIndex].view({ ...ctx, tonic: patch.tonic ?? tonicName(ctx.tonicPc, ctx.quality) });
}

const LANGS = ['zh', 'en'] as const;
/** 汉字和全角标点 */
const CJK = /[\u3000-\u303f\u4e00-\u9fff\uff00-\uffef]/;

/** 两种语言都有，英文里没有汉字和全角标点 */
function checkText(t: Text) {
  expect(t.zh).not.toBe('');
  expect(t.en).not.toBe('');
  expect(t.en).not.toMatch(CJK);
}

/** 每道题都必须有解：把 check([]) 给出的漏掉位置原样点回去，必须判对 */
function checkQuestion(q: Question) {
  checkText(q.prompt);
  checkText(q.explain);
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
    q.options.forEach(checkText);
    expect(q.answer).toBeGreaterThanOrEqual(0);
    for (const lang of LANGS) {
      expect(new Set(q.options.map((o) => o[lang])).size).toBe(4);
      expect(q.explain[lang]).toContain(q.options[q.answer][lang]);
    }
    for (const v of q.progression ?? []) expect(v.frets).toHaveLength(STRING_COUNT);
    expect((q.melody ?? []).every(onBoard)).toBe(true);
  }
}

/** 一组标记点：都在指板上、有文字、id 不重复 */
function checkMarks(marks: Mark[]) {
  expect(marks.length).toBeGreaterThan(0);
  expect(new Set(marks.map((m) => m.id)).size).toBe(marks.length);
  expect(marks.every((m) => onBoard(m.pos) && m.label !== '')).toBe(true);
}

describe('所有课的通用检查', () => {
  it('id 就是在 LESSONS 里的下标', () => {
    expect(LESSONS.map((l) => l.id)).toEqual(LESSONS.map((_, i) => i));
  });

  for (const lesson of LESSONS) {
    describe(`第 ${lesson.id} 课 ${lesson.title.zh}`, () => {
      it('课名、简介、练习说明、每一步的标题和讲解都有两种语言', () => {
        checkText(lesson.title);
        checkText(lesson.summary);
        checkText(lesson.exercise.intro);
        expect(lesson.steps.length).toBeGreaterThan(0);
        for (const s of lesson.steps) {
          checkText(s.title);
          checkText(s.text);
          for (const lang of LANGS) expect(s.text[lang].length).toBeGreaterThan(20);
        }
      });

      it('英文讲解的分段、段内换行和中文一样', () => {
        const shape = (src: string) => parseRichText(src).map((lines) => lines.length);
        for (const s of lesson.steps) expect(shape(s.text.en)).toEqual(shape(s.text.zh));
      });

      it('每一步在 12 个根音 × 大小三 × 5 个指型 × 7 个级数 × 音名/级数下都画得出来：点都在指板上、有文字、id 不重复', () => {
        for (const step of lesson.steps) {
          for (const ctx of CONTEXTS) {
            const v = step.view(ctx);
            checkMarks(v.marks);
            if (v.caption) checkText(v.caption);
            expect((v.sequence ?? []).every(onBoard)).toBe(true);
            if (v.voicing) expect(v.voicing.frets).toHaveLength(STRING_COUNT);
            for (const b of v.backing ?? []) expect(b.frets).toHaveLength(STRING_COUNT);
            for (const c of v.progression ?? []) {
              checkMarks(c.marks);
              expect(c.voicing.frets).toHaveLength(STRING_COUNT);
            }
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

describe('第 2 课 三和弦', () => {
  it('第 1 步：三个点的 id 固定，切换大小三时只有三音挪一品（会滑动）', () => {
    const major = view(2, 0, { tonicPc: 0, quality: 'major' }).marks;
    const minor = view(2, 0, { tonicPc: 0, quality: 'minor' }).marks;
    expect(major.map((m) => m.id)).toEqual(['one', 'three', 'five']);
    expect(minor.map((m) => m.pos.fret)).toEqual([major[0].pos.fret, major[1].pos.fret - 1, major[2].pos.fret]);
  });
  it('第 2 步：G 的 E 型横按，大三换小三只有第 3 弦的点挪一品', () => {
    const major = view(2, 1, { tonicPc: 7, quality: 'major' });
    const minor = view(2, 1, { tonicPc: 7, quality: 'minor' });
    expect(major.voicing?.frets).toEqual([3, 5, 5, 4, 3, 3]);
    expect(minor.voicing?.frets).toEqual([3, 5, 5, 3, 3, 3]);
    const moved = major.marks.filter((m) => minor.marks.find((x) => x.id === m.id)?.pos.fret !== m.pos.fret);
    expect(moved.map((m) => m.id)).toEqual(['s3']);
  });
  it('第 3 步：只画第 3、2、1 弦上的和弦音', () => {
    expect(view(2, 2).marks.every((m) => m.pos.string >= 3)).toBe(true);
  });
  it('练习：同一根弦点两次、点到和弦外的音都算错', () => {
    const ex = LESSONS[2].exercise;
    if (ex.kind !== 'quiz') throw new Error('第 2 课应该是 quiz');
    for (let seed = 1; seed <= 200; seed++) {
      const q = ex.makeQuestion(seeded(seed), 0);
      if (q.kind !== 'fretboard') throw new Error('第 2 课应该是点指板题');
      const [a, b] = q.check([]).missed;
      expect(q.check([a, { string: a.string, fret: b.fret }]).each).toEqual([true, false]);
      const outside = { string: a.string, fret: a.fret === 15 ? 14 : a.fret + 1 };
      expect(q.check([outside]).each).toEqual([false]);
    }
  });
  it('练习：重复的音只跟前面点对的比，点错的那一下不占用这个音', () => {
    const ex = LESSONS[2].exercise;
    if (ex.kind !== 'quiz') throw new Error('第 2 课应该是 quiz');
    for (let seed = 1; seed <= 200; seed++) {
      const q = ex.makeQuestion(seeded(seed), 0);
      if (q.kind !== 'fretboard') throw new Error('第 2 课应该是点指板题');
      const [a, , c] = q.check([]).missed;
      // 第二下点在 a 的弦上（同一根弦，算错），音和 c 相同；第三下的 c 仍然算对
      const w = { string: a.string, fret: lowestFret(noteAt(c).pc, a.string) };
      expect(q.check([a, w, c]).each).toEqual([true, false, true]);
    }
  });
});

describe('第 3 课 和弦类型', () => {
  it('每一步进入时类型设为这一步的第一种，第 1 步根音设为 C', () => {
    const steps = LESSONS[3].steps;
    expect(steps.map((s) => s.types)).toEqual([
      ['', 'm'], ['', '5'], ['', 'sus2', 'sus4'], ['', '7', 'maj7', 'm7'], ['', 'add9', 'sus2'],
      ['', 'aug', 'm', 'dim', 'm7b5', 'dim7'],
    ]);
    expect(steps[0].init).toEqual({ chordType: '', tonicPc: 0 });
    expect(steps.every((s) => s.init?.chordType === s.types?.[0])).toBe(true);
  });
  it('C 大三是 x35553，说明行写出组成音和级数', () => {
    const v = view(3, 0, { tonicPc: 0, chordType: '' });
    expect(v.voicing?.frets).toEqual([null, 3, 5, 5, 5, 3]);
    expect(v.caption?.zh).toBe('C = C E G · 1 3 5');
  });
  it('根音拼法跟着类型：C♯m、E♭sus4', () => {
    expect(view(3, 0, { tonicPc: 1, chordType: 'm' }).caption?.zh).toBe('C♯m = C♯ E G♯ · 1 ♭3 5');
    expect(view(3, 2, { tonicPc: 3, chordType: 'sus4' }).caption?.zh).toBe('E♭sus4 = E♭ A♭ B♭ · 1 4 5');
  });
  it('点按弦编号：大三 → sus4 只动第 2 弦，→ 7 只动第 3 弦，→ 5 去掉第 2、1 弦', () => {
    const moved = (a: string, b: string) => {
      const x = view(3, 0, { tonicPc: 0, chordType: a }).marks;
      const y = view(3, 0, { tonicPc: 0, chordType: b }).marks;
      return x.filter((m) => y.find((k) => k.id === m.id)?.pos.fret !== m.pos.fret).map((m) => m.id);
    };
    expect(moved('', 'sus4')).toEqual(['s4']);
    expect(moved('', '7')).toEqual(['s3']);
    expect(moved('', '5')).toEqual(['s4', 's5']);
  });
  it('级数标签：Cdim7 是 1 ♭5 1 ♭3 𝄫7', () => {
    const labels = view(3, 5, { tonicPc: 0, chordType: 'dim7', labelMode: 'degree' }).marks.map((m) => m.label);
    expect(labels).toEqual(['1', '♭5', '1', '♭3', '𝄫7']);
  });
  it('练习：第 1、3、5 题问级数，正确答案就是这个和弦的级数', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const q = question(3, seed, 0);
      if (q.kind !== 'choice') throw new Error('第 3 课应该是四选一');
      const m = /^(.+) 由哪几个级数组成？$/.exec(q.prompt.zh);
      expect(m).not.toBeNull();
      const info = chordInfo(plain(m![1]));
      expect(q.options[q.answer].zh).toBe(info?.intervals.map(intervalLabel).join(' '));
      expect(q.progression).toBeUndefined();
    }
  });
  it('练习：第 2、4 题听一个和弦，只考 8 种常见类型', () => {
    const allowed = new Set(['大三', '小三', '5', 'sus2', 'sus4', '7', 'maj7', 'm7']);
    for (let seed = 1; seed <= 100; seed++) {
      const q = question(3, seed, 1);
      if (q.kind !== 'choice') throw new Error('第 3 课应该是四选一');
      expect(q.progression).toHaveLength(1);
      expect(q.options.every((o) => allowed.has(o.zh.split('（')[0]))).toBe(true);
    }
  });
});

describe('第 4 课 CAGED', () => {
  it('第 1 步：五个形状就是五个开放大三和弦', () => {
    expect(CAGED_SHAPES.map((shape) => view(4, 0, { shape }).voicing?.frets)).toEqual([
      [null, 3, 2, 0, 1, 0],
      [null, 0, 2, 2, 2, 0],
      [3, 2, 0, 0, 0, 3],
      [0, 2, 2, 1, 0, 0],
      [null, null, 0, 2, 3, 2],
    ]);
  });
  it('第 3 步：默认 G minor、E 形，3 品横按', () => {
    expect(LESSONS[4].steps[2].init).toEqual({ tonicPc: 7, quality: 'minor', shape: 'E' });
    expect(view(4, 2, { tonicPc: 7, quality: 'minor', shape: 'E' }).voicing?.frets).toEqual([3, 5, 5, 3, 3, 3]);
  });
  it('切换指型时每根弦上的点 id 不变（s0–s5），所以点会沿弦滑动', () => {
    const ids = (shape: 'E' | 'D') => view(4, 2, { tonicPc: 7, quality: 'minor', shape }).marks.map((m) => m.id);
    expect(ids('E')).toEqual(['s0', 's1', 's2', 's3', 's4', 's5']);
    expect(ids('D')).toEqual(['s2', 's3', 's4', 's5']);
  });
  it('练习：第 1、3、5 题问和弦名，第 2、4 题问指型；指板上的点不写字', () => {
    const ex = LESSONS[4].exercise;
    if (ex.kind !== 'quiz') throw new Error('第 4 课应该是 quiz');
    for (let seed = 1; seed <= 50; seed++) {
      const q0 = ex.makeQuestion(seeded(seed), 0);
      const q1 = ex.makeQuestion(seeded(seed), 1);
      if (q0.kind !== 'choice' || q1.kind !== 'choice') throw new Error('第 4 课应该是四选一');
      expect(q0.prompt.zh).toContain('什么和弦');
      expect(q1.prompt.zh).toContain('哪个形');
      expect(q1.options.every((o) => o.zh.endsWith(' 形') && o.en.endsWith(' shape'))).toBe(true);
      expect([...(q0.board?.marks ?? []), ...(q1.board?.marks ?? [])].every((m) => m.label === '')).toBe(true);
    }
  });
});

/** 某课的第 index 道练习题（用 seed 出题） */
function question(lessonId: number, seed: number, index = 0): Question {
  const ex = LESSONS[lessonId].exercise;
  if (ex.kind !== 'quiz') throw new Error(`第 ${lessonId} 课应该是 quiz`);
  return ex.makeQuestion(seeded(seed), index);
}
const where = (marks: Mark[]) => marks.map((m) => [m.pos.string, m.pos.fret, m.label]);
/** 界面上的音名 → tonal 写法：'B♭' → 'Bb' */
const plain = (s: string) => s.replace(/♭/g, 'b').replace(/♯/g, '#');

describe('第 5 课 调内和弦', () => {
  it('第 1 步：G 大调音阶排在第 6 弦 3 品起，全全半全全全半', () => {
    expect(where(view(5, 0).marks)).toEqual([
      [0, 3, 'G'], [0, 5, 'A'], [0, 7, 'B'], [0, 8, 'C'], [0, 10, 'D'], [0, 12, 'E'], [0, 14, 'F♯'], [0, 15, 'G'],
    ]);
    expect(view(5, 0, { labelMode: 'degree' }).marks.map((m) => m.label)).toEqual(['1', '2', '3', '4', '5', '6', '7', '1']);
  });
  it('第 1 步：C 大调换到第 5 弦 3 品起', () => {
    expect(view(5, 0, { tonicPc: 0 }).marks.map((m) => [m.pos.string, m.pos.fret])).toEqual([
      [1, 3], [1, 5], [1, 7], [1, 8], [1, 10], [1, 12], [1, 14], [1, 15],
    ]);
  });
  it('第 2 步：G 大调 ii 级从空弦 A 开始隔一个取一个，A C E 是 Am', () => {
    const v = view(5, 1, { degree: 1 });
    expect(v.marks.map((m) => [m.pos.string, m.pos.fret, m.label, m.role])).toEqual([
      [1, 0, 'A', 'root'], [1, 2, 'B', 'other'], [1, 3, 'C', 'third'], [1, 5, 'D', 'other'], [1, 7, 'E', 'fifth'],
    ]);
    expect(view(5, 1, { degree: 1, labelMode: 'degree' }).marks.map((m) => m.label)).toEqual(['1', '2', '♭3', '4', '5']);
    expect(v.caption).toEqual({ zh: 'G 大调的 ii 级：A C E → Am（小三和弦）', en: 'ii in G major: A C E → Am (minor triad)' });
    expect(v.sequence).toEqual([{ string: 1, fret: 0 }, { string: 1, fret: 3 }, { string: 1, fret: 7 }]);
  });
  it('第 3 步：G 大调 I 级是开放 G；D 大调 vii° 是 C♯dim，只弹三根弦', () => {
    expect(view(5, 2).voicing?.frets).toEqual([3, 2, 0, 0, 0, 3]);
    expect(view(5, 2).caption?.zh).toBe('G 大调：I G　ii Am　iii Bm　IV C　V D　vi Em　vii° F♯dim');
    const dim = view(5, 2, { tonicPc: 2, degree: 6 });
    expect(dim.voicing?.frets).toEqual([null, 4, 2, 0, null, null]);
    expect(dim.marks.map((m) => [m.label, m.role])).toEqual([['C♯', 'root'], ['E', 'third'], ['G', 'fifth']]);
  });
  it('练习：问第 N 级，正确答案就是那个调的第 N 个调内和弦', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const q = question(5, seed);
      if (q.kind !== 'choice') throw new Error('第 5 课应该是四选一');
      const m = /^(.+) 大调的第 (\d) 级和弦是什么？$/.exec(q.prompt.zh);
      expect(m).not.toBeNull();
      const chord = diatonicChords(plain(m![1]), 'major')[Number(m![2]) - 1];
      expect(plain(q.options[q.answer].zh)).toBe(chord.symbol);
    }
  });
});

describe('第 6 课 和弦进行', () => {
  it('第 1 步：G 调 I–V–vi–IV 是 G D Em C，四个都在开放把位', () => {
    const v = view(6, 0);
    expect(v.progression?.map((c) => [c.roman, c.name])).toEqual([['I', 'G'], ['V', 'D'], ['vi', 'Em'], ['IV', 'C']]);
    expect(v.progression?.map((c) => c.voicing.frets)).toEqual([
      [3, 2, 0, 0, 0, 3], [null, null, 0, 2, 3, 2], [0, 2, 2, 0, 0, 0], [null, 3, 2, 0, 1, 0],
    ]);
    expect(v.marks).toEqual(v.progression?.[0].marks);
  });
  it('第 5 步：E 调布鲁斯 12 小节；就近选按法时不用平移出去的 C 形、G 形', () => {
    const chords = view(6, 4, { tonicPc: 4 }).progression ?? [];
    expect(chords.map((c) => c.name).join(' ')).toBe('E E E E A A E E B A E E');
    for (const c of chords) {
      const shape = c.voicing.shape;
      expect(shape === 'E' || shape === 'A' || shape === 'D' || c.voicing.frets.includes(0)).toBe(true);
    }
  });
  it('练习：第 2、4 题是听辨题（带一段进行），第 1、3、5 题问一组和弦名', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const listen = question(6, seed, 1);
      const spell = question(6, seed, 0);
      if (listen.kind !== 'choice' || spell.kind !== 'choice') throw new Error('第 6 课应该是四选一');
      expect(listen.progression?.length).toBeGreaterThanOrEqual(3);
      expect(spell.progression).toBeUndefined();
      expect(spell.prompt.zh).toMatch(/在 .+ 调是哪组和弦？$/);
    }
  });
});

describe('第 7 课 音阶指型', () => {
  it('第 1 步：G 大调五声铺满琴颈，主音标红', () => {
    const v = view(7, 0);
    expect(v.caption).toEqual({ zh: 'G 大调五声：G A B D E', en: 'G major pentatonic: G A B D E' });
    expect(new Set(v.marks.map((m) => m.label))).toEqual(new Set(['G', 'A', 'B', 'D', 'E']));
    expect(v.marks.filter((m) => m.role === 'root').every((m) => m.label === 'G')).toBe(true);
  });
  it('第 2 步：A 小调五声 E 形，5 品 Am 横按上的点按和弦上色，其余灰色', () => {
    const v = view(7, 1, { tonicPc: 9, quality: 'minor', tonic: 'A' });
    expect(v.marks.map((m) => [m.pos.string, m.pos.fret, m.role])).toEqual([
      [0, 5, 'root'], [0, 8, 'other'], [1, 5, 'other'], [1, 7, 'fifth'], [2, 5, 'other'], [2, 7, 'root'],
      [3, 5, 'third'], [3, 7, 'other'], [4, 5, 'fifth'], [4, 8, 'other'], [5, 5, 'root'], [5, 8, 'other'],
    ]);
    expect(v.caption).toEqual({ zh: 'E 形 · 5–8 品', en: 'E shape · frets 5–8' });
  });
  it('第 2 步：切换指型时点的 id 不变（弦-第几个），点沿弦滑到下一个 box', () => {
    const ids = (shape: 'E' | 'D') => view(7, 1, { shape }).marks.map((m) => m.id);
    expect(ids('E')).toEqual(ids('D'));
  });
  it('第 3 步：G 大调音阶 E 形，五声之外的 C 和 F♯ 是紫色', () => {
    const v = view(7, 2);
    expect(v.marks).toHaveLength(17);
    expect(v.marks.filter((m) => m.role === 'seventh').map((m) => [m.pos.string, m.pos.fret, m.label])).toEqual([
      [0, 2, 'F♯'], [1, 3, 'C'], [2, 4, 'F♯'], [3, 5, 'C'], [5, 2, 'F♯'],
    ]);
  });
  it('练习：要点 12 个；点到 box 外面算错', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const q = question(7, seed);
      if (q.kind !== 'fretboard') throw new Error('第 7 课应该是点指板题');
      expect(q.picks).toBe(12);
      const box = q.check([]).missed;
      const outside = [0, 1, 2, 3, 4, 5, 6].map((d) => ({ string: 0, fret: box[0].fret + d })).find(
        (p) => p.fret <= 15 && !box.some((b) => b.string === p.string && b.fret === p.fret),
      )!;
      expect(q.check([box[0], outside]).each).toEqual([true, false]);
    }
  });
});

describe('第 8 课 调式', () => {
  it('第 1 步：D Dorian 是 C 大调的音从 D 开始，只有 D 是红色，没有紫色', () => {
    const v = view(8, 0, { mode: 'dorian' });
    expect(v.caption).toEqual({
      zh: 'D Dorian = C 大调的音从 D 开始：D E F G A B C',
      en: 'D Dorian = the C major notes starting from D: D E F G A B C',
    });
    expect(new Set(v.marks.filter((m) => m.role === 'root').map((m) => m.label))).toEqual(new Set(['D']));
    expect(new Set(v.marks.map((m) => m.role))).toEqual(new Set(['root', 'other']));
    expect(view(8, 0, { mode: 'dorian', labelMode: 'degree' }).marks.find((m) => m.pos.string === 0 && m.pos.fret === 1)?.label).toBe('♭3');
  });
  it('modeRun：12 个根音 × 7 个调式，15 个音先升一个八度再降回根音', () => {
    for (let pc = 0; pc < 12; pc++) {
      for (const m of MODES) {
        const midis = modeRun(modeTonic(pc, m.name), m.name).map((p) => noteAt(p).midi);
        expect(midis).toHaveLength(15);
        expect(midis[0] % 12).toBe(pc);
        expect(midis[7] - midis[0]).toBe(12);
        for (let i = 1; i < 8; i++) expect(midis[i]).toBeGreaterThan(midis[i - 1]);
        expect(midis.slice(8)).toEqual(midis.slice(0, 7).reverse());
      }
    }
  });
  it('第 2 步：G Dorian，E 是紫色，和弦循环两个和弦，音阶 15 个音', () => {
    const v = view(8, 1, { mode: 'dorian' });
    expect(v.caption).toEqual({ zh: 'G Dorian = G A B♭ C D E F · 1 2 ♭3 4 5 6 ♭7', en: 'G Dorian = G A B♭ C D E F · 1 2 ♭3 4 5 6 ♭7' });
    expect(new Set(v.marks.filter((m) => m.role === 'seventh').map((m) => m.label))).toEqual(new Set(['E']));
    expect(v.marks.filter((m) => m.role === 'root').every((m) => m.label === 'G')).toBe(true);
    expect(v.backing).toHaveLength(2);
    expect(v.sequence).toHaveLength(15);
  });
  it('第 6 步：D Dorian 在 C 大调的 E 形 box，根音 D 红色，B 紫色', () => {
    const v = view(8, 5, { tonicPc: 2, mode: 'dorian' });
    expect(v.caption?.zh).toMatch(/^D Dorian 在 C 大调的 E 形 box · \d+–\d+ 品$/);
    expect(v.caption?.en).toMatch(/^D Dorian in the E-shape box of C major · frets \d+–\d+$/);
    expect(v.marks.some((m) => m.role === 'root' && m.label === 'D')).toBe(true);
    expect(new Set(v.marks.filter((m) => m.role === 'seventh').map((m) => m.label))).toEqual(new Set(['B']));
  });
  it('练习：第 2、4 题是听辨（和弦循环 + 15 个音），100 轮里七个调式都出现过', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 100; seed++) {
      const q = question(8, seed, 1);
      if (q.kind !== 'choice') throw new Error('第 8 课应该是四选一');
      expect(q.melody).toHaveLength(15);
      expect(q.progression?.length).toBeGreaterThanOrEqual(2);
      seen.add(q.options[q.answer].en);
    }
    expect(seen.size).toBe(7);
  });
  it('练习：第 1、3、5 题不带声音', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const q = question(8, seed, 0);
      if (q.kind !== 'choice') throw new Error('第 8 课应该是四选一');
      expect(q.progression).toBeUndefined();
      expect(q.melody).toBeUndefined();
    }
  });
});
