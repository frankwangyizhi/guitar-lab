# Guitar Lab 计划 2：课程框架 + 第 0–3 课（含 CAGED 滑动）Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 用真正的课程页替换「指板练习场」：做出课程框架，包括目录、讲解步骤、控件、上一步/下一步和练习区，以及两种通用题型。写完第 0–3 课；第 3 课用 G minor 演示五个 CAGED 指型在琴颈上滑动切换。

**Architecture:**
- **课程内容是数据。** 每课一个 `src/lessons/NN-*.ts`。每个讲解步骤有一个纯函数 `view(ctx)`：输入当前控件状态（根音、大小三、指型、音名/级数），输出指板上要画的点。
- **练习有三种组件：**
  - 点指板题 `FretboardQuiz`；
  - 四选一 `ChoiceQuiz`；
  - 第 0 课专用的 60 秒找音计时游戏 `FindNoteGame`。
- **题目随机生成。** 前两种的题目由各课的 `makeQuestion(rng, i)` 随机出，`QuizRound` 管一轮 5 题。
- **逻辑与界面分开。** 判题、计时、出题都是纯函数，用 Vitest 测。组件只负责显示，把点击交给纯函数。

**Tech Stack:** 同计划 1：
- Vite 8、React 19、TypeScript 7、react-router 7（HashRouter）
- tonal 6、Tone.js 15（Sampler + 原声吉他采样）
- Vitest 5、oxlint

不新增任何依赖。

**设计文档：** `docs/superpowers/specs/2026-12-04-guitar-lab-design.md`。本计划对应其中「开发顺序」的第 3–4 步。计划 3 在本计划完成后再写，内容包括查调、进行播放器、第 4–6 课、手机适配和发布。

## Global Constraints

- **分支：** 项目目录 `~/guitar-lab`，从 `main` 拉分支 `plan-2-course` 做，全部验证后再合回 `main`。不推送 GitHub。
- **依赖与素材：** 不新增 npm 依赖，不下载新的采样文件。
- **TypeScript 配置：**
  - 开着 `verbatimModuleSyntax`：只作类型用的 import 必须写 `import type` 或 `type` 修饰。
  - 开着 `erasableSyntaxOnly`：不能用 `enum` 和 `namespace`。
  - 开着 `noUnusedLocals` / `noUnusedParameters`。
- **oxlint：** 开着 React 的这些规则：
  - `exhaustive-deps`；
  - `purity`：渲染过程中不能调用 `Date.now()` / `Math.random()`；
  - `refs`：渲染过程中不能读写 `ref.current`；
  - `set-state-in-effect`、`set-state-in-render`；
  - `static-components`、`only-export-components`。

  验收要求是 `npx oxlint` 没有任何输出（0 warning）。
- **弦和品：** 弦的编号 0 = 第 6 弦（低音 E），5 = 第 1 弦（高音 E）。界面上说「第 N 弦」时，N = 6 − string。品取 0–15。
- **音名拼写：** 来自 tonal，显示前一律经过 `prettyNote()`。根音的拼法用 `tonicName()`：
  - 大三/大调：`C D♭ D E♭ E F F♯ G A♭ A B♭ B`；
  - 小三/小调：`C C♯ D E♭ E F F♯ G G♯ A B♭ B`。
- **文字：** 界面文字用中文，乐理术语保留英文写法（CAGED、power chord、G minor）。
- **样式：** 普通 CSS + CSS 变量，每个组件或页面一个 CSS 文件。
- **依赖方向：** `pages → lessons / exercises → marks → components + theory + voicings`。
  - `exercises/` 不 import `lessons/` 和 `store/`；完成情况通过回调交给页面写进度。
  - `theory/`、`voicings/` 不 import React。
- **过关规则：** 每轮练习 5 题，答对 ≥ 4 题就把该课标记为完成。第 0 课例外：60 秒内找齐全部位置才算完成。
- **提交：** 每个任务结束提交一次 git，提交信息结尾加一行：`Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`。
- **浏览器验证：** 开发服务器通常已经在 5173 端口跑着（用户的终端里 `npm run dev`）。没开的话，用浏览器面板的 `preview_start` 启动 `.claude/launch.json` 里的 `guitar-lab`。

## File Structure

```
src/
├── theory/
│   ├── fretboard.ts         + samePos
│   ├── notes.ts             + Quality、QUALITIES、tonicName、prefersFlats
│   ├── chords.ts            + triadSymbol
│   └── intervals.ts         新：INTERVALS、intervalOn、lowestFret、transposeName
├── voicings/
│   ├── search.ts            evaluate 改名为 evaluateVoicing 并导出
│   ├── caged.ts             新：10 个 CAGED 模板、cagedVoicing、cagedVoicings
│   └── triads.ts            新：triadShapes、nearestShape
├── audio/
│   ├── schedule.ts          + SEQUENCE_GAP_SEC、sequenceEvents
│   └── engine.ts            + playSequence
├── store/progress.ts        + withLessonComplete、withFindNoteScore
├── components/
│   ├── Segmented/           新：通用分段按钮（从 LabelModeToggle 抽出来，CSS 也搬过来）
│   ├── LabelModeToggle/     改用 Segmented
│   ├── RichText/            新：parse.ts（**粗体**、换行、空行分段）+ RichText.tsx
│   └── Fretboard/           横按条改用 transform 定位，切换指型时跟着滑动
├── exercises/
│   ├── random.ts            可设种子的随机数、randInt、pick、shuffle
│   ├── types.ts             Verdict、FretboardQuestion、ChoiceQuestion、Question、ExerciseSpec
│   ├── round.ts             ROUND_SIZE、PASS_MARK、makeRound、passed、choiceFrom
│   ├── findNote.ts          第 0 课计时找音的状态机（纯函数）
│   ├── FindNoteGame.tsx     计时找音
│   ├── FretboardQuiz.tsx    点指板题
│   ├── ChoiceQuiz.tsx       四选一
│   ├── QuizRound.tsx        一轮 5 题
│   └── Exercises.css
├── lessons/
│   ├── types.ts             Control、StepState、StepContext、StepView、Step、Lesson
│   ├── route.ts             StepAt、parseStep、lessonPath、prevAt、nextAt
│   ├── helpers.ts           QUALITY_TEXT、posMark、rootFor、triadInfo、mustCaged
│   ├── 00-fretboard-map.ts  第 0 课 指板地图
│   ├── 01-intervals.ts      第 1 课 音程形状
│   ├── 02-triads.ts         第 2 课 三和弦
│   ├── 03-caged.ts          第 3 课 CAGED
│   ├── index.ts             LESSONS
│   └── lessons.test.ts      所有课的通用检查 + 各课的具体检查
└── pages/
    ├── LessonPage.tsx       课程页：目录、步骤标签、上一步/下一步
    ├── LessonPage.css
    └── lesson/
        ├── StepPanel.tsx    讲解 + 控件 + 指板
        └── PracticePanel.tsx  练习区，把完成情况写进进度

删除：src/pages/PlaygroundPage.tsx、src/pages/PlaygroundPage.css
挪走：src/components/LabelModeToggle/LabelModeToggle.css → src/components/Segmented/Segmented.css
```

---

### Task 1: 乐理小工具：调名拼写、三和弦符号、音程位置

**Files:**
- Modify: `src/theory/fretboard.ts`、`src/theory/notes.ts`、`src/theory/chords.ts`
- Create: `src/theory/intervals.ts`
- Test: `src/theory/fretboard.test.ts`、`src/theory/notes.test.ts`、`src/theory/chords.test.ts`、`src/theory/intervals.test.ts`

**Interfaces:**
- Consumes（计划 1 已有）：
  - `noteAt(pos)`
  - `OPEN_MIDI`
  - `STRING_COUNT`
  - `MAX_FRET`
  - `FretPos`
  - `spellPc`
  - `chordInfo`
- Produces：
  - `samePos(a: FretPos, b: FretPos): boolean`
  - `type Quality = 'major' | 'minor'`、`QUALITIES: readonly Quality[]`
  - `tonicName(pc: number, quality: Quality): string`
  - `prefersFlats(tonic: string): boolean`
  - `triadSymbol(tonic: string, quality: Quality): string`
  - `type IntervalName = '3m' | '3M' | '4P' | '5P' | '8P'`
  - `type IntervalInfo = { ivl: IntervalName; semitones: number; name: string; label: string }`
  - `INTERVALS: Record<IntervalName, IntervalInfo>`、`INTERVAL_LIST: IntervalInfo[]`
  - `intervalOn(root: FretPos, semitones: number, string: number): FretPos | null`
  - `lowestFret(pc: number, string: number, minFret?: number): number`
  - `transposeName(note: string, ivl: string): string`

- [ ] **Step 1: 开分支，先提交计划文档本身**

```bash
cd ~/guitar-lab && git checkout main && git checkout -b plan-2-course
git add docs/superpowers/plans/2026-12-04-plan-2-course.md
git commit -m "Add plan 2: course framework and lessons 0-3

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

- [ ] **Step 2: 写失败的测试**

`src/theory/fretboard.test.ts`：把第 2 行 import 改成

```ts
import { noteAt, positionsOf, samePos } from './fretboard';
```

文件末尾追加：

```ts
describe('samePos', () => {
  it('弦和品都相同才算同一个位置', () => {
    expect(samePos({ string: 1, fret: 3 }, { string: 1, fret: 3 })).toBe(true);
    expect(samePos({ string: 1, fret: 3 }, { string: 2, fret: 3 })).toBe(false);
    expect(samePos({ string: 1, fret: 3 }, { string: 1, fret: 4 })).toBe(false);
  });
});
```

`src/theory/notes.test.ts`：把第 2 行 import 改成

```ts
import { degreeLabel, intervalLabel, pcOf, prefersFlats, prettyNote, spellPc, tonicName } from './notes';
```

文件末尾追加：

```ts
const PCS = Array.from({ length: 12 }, (_, i) => i);

describe('tonicName', () => {
  it('大三/大调：黑键用降号，F♯ 例外', () => {
    expect(PCS.map((pc) => tonicName(pc, 'major'))).toEqual(['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']);
  });
  it('小三/小调：C♯、G♯ 用升号，E♭、B♭ 用降号', () => {
    expect(PCS.map((pc) => tonicName(pc, 'minor'))).toEqual(['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B']);
  });
  it('超出 0–11 按模 12 处理', () => {
    expect(tonicName(13, 'major')).toBe('Db');
    expect(tonicName(-1, 'minor')).toBe('B');
  });
});

describe('prefersFlats', () => {
  it('F 和带降号的调，调外音用降号拼', () => {
    expect(['F', 'Bb', 'Eb', 'G', 'F#', 'C#', 'B'].map(prefersFlats)).toEqual([true, true, true, false, false, false, false]);
  });
});
```

`src/theory/chords.test.ts`：把第 2 行 import 改成

```ts
import { chordInfo, triadSymbol } from './chords';
```

文件末尾追加：

```ts
describe('triadSymbol', () => {
  it('小三加 m，大三就是根音', () => {
    expect(triadSymbol('Bb', 'minor')).toBe('Bbm');
    expect(triadSymbol('F#', 'major')).toBe('F#');
  });
  it('拼出来的符号 tonal 认得，组成音拼写正常', () => {
    expect(chordInfo(triadSymbol('C#', 'minor'))?.notes).toEqual(['C#', 'E', 'G#']);
    expect(chordInfo(triadSymbol('Db', 'major'))?.notes).toEqual(['Db', 'F', 'Ab']);
  });
});
```

新建 `src/theory/intervals.test.ts`：

```ts
import { describe, expect, it } from 'vitest';
import { INTERVAL_LIST, INTERVALS, intervalOn, lowestFret, transposeName } from './intervals';

describe('INTERVALS', () => {
  it('五个音程的半音数，按从小到大排', () => {
    expect(INTERVAL_LIST.map((i) => [i.ivl, i.semitones])).toEqual([['3m', 3], ['3M', 4], ['4P', 5], ['5P', 7], ['8P', 12]]);
    expect(INTERVALS['5P'].name).toBe('纯五度');
    expect(INTERVALS['3m'].label).toBe('♭3');
  });
});

describe('intervalOn', () => {
  const G = { string: 0, fret: 3 };
  it('纯五度：高一根弦、后 2 品；纯四度：高一根弦、同一品', () => {
    expect(intervalOn(G, 7, 1)).toEqual({ string: 1, fret: 5 });
    expect(intervalOn(G, 5, 1)).toEqual({ string: 1, fret: 3 });
  });
  it('八度：隔一根弦后 2 品；跨过 G–B 弦要后 3 品', () => {
    expect(intervalOn(G, 12, 2)).toEqual({ string: 2, fret: 5 });
    expect(intervalOn({ string: 2, fret: 5 }, 12, 4)).toEqual({ string: 4, fret: 8 });
  });
  it('大三度：高一根弦退 1 品；跨 G–B 弦时同一品', () => {
    expect(intervalOn({ string: 1, fret: 10 }, 4, 2)).toEqual({ string: 2, fret: 9 });
    expect(intervalOn({ string: 3, fret: 5 }, 4, 4)).toEqual({ string: 4, fret: 5 });
  });
  it('超出 0–15 品或弦不存在时返回 null', () => {
    expect(intervalOn({ string: 0, fret: 14 }, 12, 0)).toBeNull();
    expect(intervalOn({ string: 1, fret: 0 }, 3, 2)).toBeNull();
    expect(intervalOn(G, 7, 6)).toBeNull();
  });
});

describe('lowestFret', () => {
  it('某根弦上某个音的最低品，可以要求不低于某一品', () => {
    expect(lowestFret(7, 0)).toBe(3); // 第 6 弦的 G
    expect(lowestFret(4, 0)).toBe(0); // 第 6 弦的 E 是空弦
    expect(lowestFret(4, 0, 1)).toBe(12);
    expect(lowestFret(0, 1, 4)).toBe(15); // 第 5 弦的 C：3 品太低，下一个是 15 品
  });
});

describe('transposeName', () => {
  it('按音程拼写目标音', () => {
    expect(transposeName('G', '3m')).toBe('Bb');
    expect(transposeName('F#', '3M')).toBe('A#');
    expect(transposeName('C', '8P')).toBe('C');
  });
  it('Fb、Cb、E#、B# 换成常见写法', () => {
    expect(transposeName('Db', '3m')).toBe('E');
    expect(transposeName('Ab', '3m')).toBe('B');
    expect(transposeName('C#', '3M')).toBe('F');
  });
});
```

- [ ] **Step 3: 确认测试失败**

Run: `cd ~/guitar-lab && npx vitest run src/theory`
Expected: FAIL。`samePos`、`tonicName`、`prefersFlats`、`triadSymbol` 不是函数，`./intervals` 找不到。

- [ ] **Step 4: 实现**

`src/theory/fretboard.ts` 末尾追加：

```ts
export function samePos(a: FretPos, b: FretPos): boolean {
  return a.string === b.string && a.fret === b.fret;
}
```

`src/theory/notes.ts` 末尾追加：

```ts
export type Quality = 'major' | 'minor';
export const QUALITIES: readonly Quality[] = ['major', 'minor'];

const MAJOR_TONICS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const MINOR_TONICS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];

/** 作为调或和弦根音时的常见拼法：大调用 D♭、A♭，小调用 C♯、G♯（避免出现 F♭、B♯） */
export function tonicName(pc: number, quality: Quality): string {
  return (quality === 'major' ? MAJOR_TONICS : MINOR_TONICS)[((pc % 12) + 12) % 12];
}

/** 这个根音的上下文里，调外音用降号拼还是用升号拼 */
export function prefersFlats(tonic: string): boolean {
  return tonic === 'F' || tonic.slice(1).startsWith('b');
}
```

`src/theory/chords.ts`：在第 1 行 `import { Chord } from 'tonal';` 下面加一行

```ts
import type { Quality } from './notes';
```

文件末尾追加：

```ts
/** 三和弦符号：大三就是根音（'G'），小三加 m（'Gm'） */
export function triadSymbol(tonic: string, quality: Quality): string {
  return quality === 'minor' ? `${tonic}m` : tonic;
}
```

新建 `src/theory/intervals.ts`：

```ts
import { Note } from 'tonal';
import { MAX_FRET, noteAt, OPEN_MIDI, STRING_COUNT, type FretPos } from './fretboard';

export type IntervalName = '3m' | '3M' | '4P' | '5P' | '8P';
export type IntervalInfo = { ivl: IntervalName; semitones: number; name: string; label: string };

/** 课程里用到的五个音程；label 是级数写法 */
export const INTERVALS: Record<IntervalName, IntervalInfo> = {
  '3m': { ivl: '3m', semitones: 3, name: '小三度', label: '♭3' },
  '3M': { ivl: '3M', semitones: 4, name: '大三度', label: '3' },
  '4P': { ivl: '4P', semitones: 5, name: '纯四度', label: '4' },
  '5P': { ivl: '5P', semitones: 7, name: '纯五度', label: '5' },
  '8P': { ivl: '8P', semitones: 12, name: '八度', label: '8' },
};
export const INTERVAL_LIST: IntervalInfo[] = Object.values(INTERVALS);

/** string 这根弦上、比 root 高 semitones 个半音的位置；超出 0–15 品或弦不存在时返回 null */
export function intervalOn(root: FretPos, semitones: number, string: number): FretPos | null {
  if (string < 0 || string >= STRING_COUNT) return null;
  const fret = noteAt(root).midi + semitones - OPEN_MIDI[string];
  return fret >= 0 && fret <= MAX_FRET ? { string, fret } : null;
}

/** 这根弦上 pitch class 为 pc 的最低品，且不低于 minFret */
export function lowestFret(pc: number, string: number, minFret = 0): number {
  let fret = (((pc - OPEN_MIDI[string]) % 12) + 12) % 12;
  while (fret < minFret) fret += 12;
  return fret;
}

/** 'G' 上方小三度 → 'Bb'。Fb、Cb、E#、B# 和重升重降换成常见写法，方便初学者读 */
export function transposeName(note: string, ivl: string): string {
  const n = Note.transpose(note, ivl);
  return /^(Cb|Fb|E#|B#)$|##|bb/.test(n) ? Note.simplify(n) : n;
}
```

- [ ] **Step 5: 测试通过，类型检查通过**

Run: `cd ~/guitar-lab && npx vitest run && npx tsc -b`
Expected：全部 PASS，0 failed；tsc 没有输出。

- [ ] **Step 6: 提交**

```bash
cd ~/guitar-lab
git add -A
git commit -m "Add tonic spelling, triad symbol and interval position helpers

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 2: CAGED 指型模板 + 相邻三弦上的三和弦

**Files:**
- Modify: `src/voicings/search.ts`
- Create: `src/voicings/caged.ts`、`src/voicings/triads.ts`
- Test: `src/voicings/caged.test.ts`、`src/voicings/triads.test.ts`

**Interfaces:**
- Consumes：
  - `fingering(frets)`（search.ts）
  - `Voicing`、`CagedShape`（types.ts）
  - Task 1 的 `Quality`、`QUALITIES`、`tonicName`、`triadSymbol`
- Produces：
  - `evaluateVoicing(frets: (number | null)[], required: number[], bassPc: number): Scored | null`：满足搜索的全部硬性条件时返回打分，否则返回 null
  - `CAGED_SHAPES: readonly CagedShape[]`，即 `['C', 'A', 'G', 'E', 'D']`
  - `cagedVoicing(tonic: string, quality: Quality, shape: CagedShape): Voicing | null`：带 `shape`；能横按时带 `barre`
  - `cagedVoicings(tonic: string, quality: Quality): Voicing[]`：5 个，按最低发声品从低到高
  - `triadShapes(pcs: number[], strings: number[], maxSpan?: number): FretPos[][]`：按平均品位从低到高
  - `nearestShape(shapes: FretPos[][], near: FretPos[]): FretPos[]`

**模板写法：** 每个指型记下根音所在的弦 `rootString`，以及每根弦相对根音品位的偏移，按开放和弦来写。平移到目标调时：
1. 先算出根音在 `rootString` 上的品 `r`（0–11）。
2. 有负品就整体 +12。
3. 超过 15 品就整体 −12，−12 后又出现负品就丢弃。

10 个模板：

| 指型 | 大三（开放和弦） | 小三 |
|---|---|---|
| C | x32010 | x3101x |
| A | x02220 | x02210 |
| G | 320003 | 31003x |
| E | 022100 | 022000 |
| D | xx0232 | xx0231 |

小三的 C 形去掉第 1 弦，G 形去掉第 1 弦：这样在任何调上都只需要 ≤ 4 根手指，并且满足「最低发声弦之上最多 1 根哑弦」。

- [ ] **Step 1: 写失败的测试**

新建 `src/voicings/caged.test.ts`：

```ts
import { describe, expect, it } from 'vitest';
import { chordInfo, triadSymbol } from '../theory/chords';
import { noteAt } from '../theory/fretboard';
import { pcOf, QUALITIES, tonicName } from '../theory/notes';
import { CAGED_SHAPES, cagedVoicing, cagedVoicings } from './caged';
import { evaluateVoicing } from './search';

const X = null;

describe('cagedVoicings', () => {
  it('G minor：五个指型从低到高是 G E D C A', () => {
    expect(cagedVoicings('G', 'minor').map((v) => [v.shape, v.frets])).toEqual([
      ['G', [3, 1, 0, 0, 3, X]],
      ['E', [3, 5, 5, 3, 3, 3]],
      ['D', [X, X, 5, 7, 8, 6]],
      ['C', [X, 10, 8, 7, 8, X]],
      ['A', [X, 10, 12, 12, 11, 10]],
    ]);
  });

  it('不平移时就是熟悉的开放和弦', () => {
    expect(cagedVoicing('C', 'major', 'C')?.frets).toEqual([X, 3, 2, 0, 1, 0]);
    expect(cagedVoicing('A', 'major', 'A')?.frets).toEqual([X, 0, 2, 2, 2, 0]);
    expect(cagedVoicing('G', 'major', 'G')?.frets).toEqual([3, 2, 0, 0, 0, 3]);
    expect(cagedVoicing('E', 'major', 'E')?.frets).toEqual([0, 2, 2, 1, 0, 0]);
    expect(cagedVoicing('D', 'major', 'D')?.frets).toEqual([X, X, 0, 2, 3, 2]);
    expect(cagedVoicing('A', 'minor', 'A')?.frets).toEqual([X, 0, 2, 2, 1, 0]);
    expect(cagedVoicing('E', 'minor', 'E')?.frets).toEqual([0, 2, 2, 0, 0, 0]);
    expect(cagedVoicing('D', 'minor', 'D')?.frets).toEqual([X, X, 0, 2, 3, 1]);
  });

  it('E 形平移到 F 就是标准横按，带横按条', () => {
    expect(cagedVoicing('F', 'major', 'E')).toEqual({
      frets: [1, 3, 3, 2, 1, 1], rootString: 0, shape: 'E', barre: { fret: 1, fromString: 0, toString: 5 },
    });
  });

  it('12 个根音 × 大小三：都有 5 个指型，只用和弦音，满足按法搜索的硬性条件，按把位排好', () => {
    for (let pc = 0; pc < 12; pc++) {
      for (const quality of QUALITIES) {
        const tonic = tonicName(pc, quality);
        const info = chordInfo(triadSymbol(tonic, quality));
        expect(info).not.toBeNull();
        const pcs = (info?.notes ?? []).map((n) => pcOf(n)).filter((x): x is number => x !== null);
        const vs = cagedVoicings(tonic, quality);
        expect(vs).toHaveLength(5);
        expect(new Set(vs.map((v) => v.shape))).toEqual(new Set(CAGED_SHAPES));
        for (const v of vs) {
          const sounded = v.frets.flatMap((f, s) => (f === null ? [] : [noteAt({ string: s, fret: f }).pc]));
          expect(sounded.every((x) => pcs.includes(x))).toBe(true);
          expect(noteAt({ string: v.rootString, fret: v.frets[v.rootString] ?? -99 }).pc).toBe(pc);
          expect(v.frets.every((f) => f === null || (f >= 0 && f <= 15))).toBe(true);
          expect(evaluateVoicing(v.frets, pcs, pc)).not.toBeNull();
        }
        const lows = vs.map((v) => Math.min(...v.frets.filter((f): f is number => f !== null)));
        expect([...lows].sort((a, b) => a - b)).toEqual(lows);
      }
    }
  });
});
```

新建 `src/voicings/triads.test.ts`：

```ts
import { describe, expect, it } from 'vitest';
import { chordInfo, triadSymbol } from '../theory/chords';
import { noteAt } from '../theory/fretboard';
import { pcOf, QUALITIES, tonicName } from '../theory/notes';
import { nearestShape, triadShapes } from './triads';

const G_MAJOR = [7, 11, 2]; // G B D
const STRING_SETS = [[0, 1, 2], [1, 2, 3], [2, 3, 4], [3, 4, 5]];
const frets = (shape: { fret: number }[]) => shape.map((p) => p.fret);

describe('triadShapes', () => {
  it('G 大三在第 3、2、1 弦上：三个转位，按平均品位排', () => {
    expect(triadShapes(G_MAJOR, [3, 4, 5]).map(frets)).toEqual([[4, 3, 3], [7, 8, 7], [12, 12, 10]]);
  });

  it('12 个根音 × 大小三 × 4 组弦：至少一个组合；每个组合三根弦各一个音，恰好凑齐，跨度 ≤ 4 品', () => {
    for (let pc = 0; pc < 12; pc++) {
      for (const quality of QUALITIES) {
        const notes = chordInfo(triadSymbol(tonicName(pc, quality), quality))?.notes ?? [];
        const pcs = notes.map((n) => pcOf(n) ?? -1);
        for (const strings of STRING_SETS) {
          const shapes = triadShapes(pcs, strings);
          expect(shapes.length).toBeGreaterThan(0);
          for (const shape of shapes) {
            expect(shape.map((p) => p.string)).toEqual(strings);
            expect(new Set(shape.map((p) => noteAt(p).pc))).toEqual(new Set(pcs));
            expect(Math.max(...frets(shape)) - Math.min(...frets(shape))).toBeLessThanOrEqual(4);
          }
        }
      }
    }
  });
});

describe('nearestShape', () => {
  const shapes = triadShapes(G_MAJOR, [3, 4, 5]);
  it('挑平均品位离点过的位置最近的组合', () => {
    expect(frets(nearestShape(shapes, [{ string: 3, fret: 8 }]))).toEqual([7, 8, 7]);
  });
  it('还没点过时取最低的组合；没有组合时返回空数组', () => {
    expect(frets(nearestShape(shapes, []))).toEqual([4, 3, 3]);
    expect(nearestShape([], [{ string: 3, fret: 8 }])).toEqual([]);
  });
});
```

- [ ] **Step 2: 确认测试失败**

Run: `cd ~/guitar-lab && npx vitest run src/voicings`
Expected: FAIL。`./caged`、`./triads` 找不到，`evaluateVoicing` 不存在。

- [ ] **Step 3: 把 evaluate 导出**

`src/voicings/search.ts` 里有两处要改。

把调用处

```ts
      const scored = evaluate(frets, required, bassPc);
```

改成

```ts
      const scored = evaluateVoicing(frets, required, bassPc);
```

把函数头

```ts
function evaluate(frets: (number | null)[], required: number[], bassPc: number): Scored | null {
```

改成

```ts
/**
 * 检查一个按法是否满足全部硬性条件：含全部必需音、最低音对、至少 4 根弦发声、
 * 最低发声弦之上最多 1 根哑弦、手指 ≤ 4。满足就打分，否则返回 null。CAGED 模板的测试也用它。
 */
export function evaluateVoicing(frets: (number | null)[], required: number[], bassPc: number): Scored | null {
```

- [ ] **Step 4: 实现 caged.ts 和 triads.ts**

新建 `src/voicings/caged.ts`：

```ts
import { MAX_FRET, OPEN_MIDI } from '../theory/fretboard';
import { pcOf, type Quality } from '../theory/notes';
import { fingering } from './search';
import type { CagedShape, Voicing } from './types';

export const CAGED_SHAPES: readonly CagedShape[] = ['C', 'A', 'G', 'E', 'D'];

/** rootString：根音所在的弦；offsets：每根弦相对根音品位的偏移，null = 不弹。按开放和弦写 */
type Template = { rootString: number; offsets: (number | null)[] };

const TEMPLATES: Record<Quality, Record<CagedShape, Template>> = {
  major: {
    C: { rootString: 1, offsets: [null, 0, -1, -3, -2, -3] }, // x32010
    A: { rootString: 1, offsets: [null, 0, 2, 2, 2, 0] }, // x02220
    G: { rootString: 0, offsets: [0, -1, -3, -3, -3, 0] }, // 320003
    E: { rootString: 0, offsets: [0, 2, 2, 1, 0, 0] }, // 022100
    D: { rootString: 2, offsets: [null, null, 0, 2, 3, 2] }, // xx0232
  },
  minor: {
    C: { rootString: 1, offsets: [null, 0, -2, -3, -2, null] }, // x3101x
    A: { rootString: 1, offsets: [null, 0, 2, 2, 1, 0] }, // x02210
    G: { rootString: 0, offsets: [0, -2, -3, -3, 0, null] }, // 31003x
    E: { rootString: 0, offsets: [0, 2, 2, 0, 0, 0] }, // 022000
    D: { rootString: 2, offsets: [null, null, 0, 2, 3, 1] }, // xx0231
  },
};

/** 把一个 CAGED 指型平移到 tonic；放不进 0–15 品时返回 null */
export function cagedVoicing(tonic: string, quality: Quality, shape: CagedShape): Voicing | null {
  const pc = pcOf(tonic);
  if (pc === null) return null;
  const t = TEMPLATES[quality][shape];
  const offs = t.offsets.filter((o): o is number => o !== null);
  let r = (((pc - OPEN_MIDI[t.rootString]) % 12) + 12) % 12;
  if (r + Math.min(...offs) < 0) r += 12;
  if (r + Math.max(...offs) > MAX_FRET) r -= 12;
  if (r + Math.min(...offs) < 0) return null;
  const frets = t.offsets.map((o) => (o === null ? null : r + o));
  const v: Voicing = { frets, rootString: t.rootString, shape };
  const barre = fingering(frets)?.barre;
  if (barre) v.barre = barre;
  return v;
}

const lowestSounded = (v: Voicing) => Math.min(...v.frets.filter((f): f is number => f !== null));

/** 一个三和弦的 5 个 CAGED 指型，按把位（最低发声品）从低到高 */
export function cagedVoicings(tonic: string, quality: Quality): Voicing[] {
  return CAGED_SHAPES.map((s) => cagedVoicing(tonic, quality, s))
    .filter((v): v is Voicing => v !== null)
    .sort((a, b) => lowestSounded(a) - lowestSounded(b));
}
```

新建 `src/voicings/triads.ts`：

```ts
import { MAX_FRET, noteAt, type FretPos } from '../theory/fretboard';

const avgFret = (ps: FretPos[]) => ps.reduce((sum, p) => sum + p.fret, 0) / ps.length;

/**
 * 在给定的几根弦上各取一个音、恰好凑齐 pcs 里全部音的所有组合（跨度 ≤ maxSpan 品），
 * 按平均品位从低到高排。用于「相邻三根弦上的三和弦」。
 */
export function triadShapes(pcs: number[], strings: number[], maxSpan = 4): FretPos[][] {
  const options = strings.map((string) => {
    const out: FretPos[] = [];
    for (let fret = 0; fret <= MAX_FRET; fret++) {
      if (pcs.includes(noteAt({ string, fret }).pc)) out.push({ string, fret });
    }
    return out;
  });
  const shapes: FretPos[][] = [];
  const walk = (i: number, cur: FretPos[]) => {
    if (i === options.length) {
      const fs = cur.map((p) => p.fret);
      const used = new Set(cur.map((p) => noteAt(p).pc));
      if (used.size === pcs.length && Math.max(...fs) - Math.min(...fs) <= maxSpan) shapes.push(cur);
      return;
    }
    for (const p of options[i]) walk(i + 1, [...cur, p]);
  };
  walk(0, []);
  return shapes.sort((a, b) => avgFret(a) - avgFret(b));
}

/** 平均品位离 near 最近的组合；near 为空时取第一个（最低的） */
export function nearestShape(shapes: FretPos[][], near: FretPos[]): FretPos[] {
  if (shapes.length === 0) return [];
  if (near.length === 0) return shapes[0];
  const target = avgFret(near);
  return shapes.reduce((best, s) => (Math.abs(avgFret(s) - target) < Math.abs(avgFret(best) - target) ? s : best));
}
```

- [ ] **Step 5: 测试通过，类型检查通过**

Run: `cd ~/guitar-lab && npx vitest run && npx tsc -b`
Expected：全部 PASS，0 failed（包括计划 1 原有的 search 测试）；tsc 没有输出。

- [ ] **Step 6: 提交**

```bash
cd ~/guitar-lab
git add -A
git commit -m "Add CAGED shape templates and adjacent-string triad shapes

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: 练习的核心逻辑 + 进度更新函数

**Files:**
- Create: `src/exercises/random.ts`、`src/exercises/types.ts`、`src/exercises/round.ts`、`src/exercises/findNote.ts`
- Modify: `src/store/progress.ts`
- Test: `src/exercises/random.test.ts`、`src/exercises/round.test.ts`、`src/exercises/findNote.test.ts`、`src/store/progress.test.ts`

**Interfaces:**
- Consumes：
  - `positionsOf`、`noteAt`、`samePos`、`FretPos`、`FretRange`
  - `Mark`（Fretboard.tsx）、`Voicing`
  - `Progress`
- Produces：
  - random.ts：
    - `type Rng = () => number`
    - `seeded(seed: number): Rng`
    - `randInt(rng, lo, hi): number`（含两端）
    - `pick<T>(rng, arr: readonly T[]): T`
    - `shuffle<T>(rng, arr: readonly T[]): T[]`
  - types.ts：`Verdict`、`FretboardQuestion`、`ChoiceQuestion`、`Question`、`ExerciseSpec`（定义见下）
  - round.ts：
    - `ROUND_SIZE = 5`、`PASS_MARK = 4`
    - `makeRound(make, rng): Question[]`
    - `passed(results: boolean[]): boolean`
    - `choiceFrom(rng, correct, distractors): { options: string[]; answer: number }`
  - findNote.ts：
    - `FIND_NOTE_SECONDS = 60`、`FIND_NOTE_RANGE: FretRange = [0, 12]`
    - `type FindNoteState`、`type FindNoteAction`
    - `newFindNote(targetPc)`、`findNoteTargets(pc)`
    - `findNoteScore(s)`、`allFound(s)`、`secondsLeft(s)`
    - `findNoteReducer(s, a)`：没有变化时返回同一个对象
  - progress.ts：
    - `withLessonComplete(p, id): Progress`
    - `withFindNoteScore(p, note, score): Progress`：没有变化时返回同一个对象

- [ ] **Step 1: 写失败的测试**

新建 `src/exercises/random.test.ts`：

```ts
import { describe, expect, it } from 'vitest';
import { pick, randInt, seeded, shuffle } from './random';

describe('random', () => {
  it('同一个种子给出同一串数，都在 [0, 1) 里；换种子就不同', () => {
    const a = seeded(42);
    const b = seeded(42);
    const xs = Array.from({ length: 100 }, () => a());
    expect(Array.from({ length: 100 }, () => b())).toEqual(xs);
    expect(xs.every((x) => x >= 0 && x < 1)).toBe(true);
    expect(seeded(43)()).not.toBe(xs[0]);
  });
  it('randInt 两端都取得到', () => {
    const r = seeded(7);
    expect(new Set(Array.from({ length: 500 }, () => randInt(r, 1, 3)))).toEqual(new Set([1, 2, 3]));
  });
  it('pick 取到的是数组里的元素', () => {
    expect(['a', 'b', 'c']).toContain(pick(seeded(1), ['a', 'b', 'c']));
  });
  it('shuffle 返回新数组，是原数组的一个排列，不改原数组', () => {
    const src = [1, 2, 3, 4, 5];
    const out = shuffle(seeded(3), src);
    expect(out).not.toBe(src);
    expect([...out].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5]);
    expect(src).toEqual([1, 2, 3, 4, 5]);
  });
});
```

新建 `src/exercises/round.test.ts`：

```ts
import { describe, expect, it } from 'vitest';
import { seeded } from './random';
import { choiceFrom, makeRound, passed, ROUND_SIZE } from './round';
import type { Question } from './types';

const dummy: Question = { kind: 'choice', prompt: 'p', options: [], answer: 0, explain: 'e' };

describe('round', () => {
  it('makeRound 出 5 题，第 i 题拿到下标 i', () => {
    const seen: number[] = [];
    const qs = makeRound((_, i) => {
      seen.push(i);
      return dummy;
    }, seeded(1));
    expect(qs).toHaveLength(ROUND_SIZE);
    expect(seen).toEqual([0, 1, 2, 3, 4]);
  });
  it('答对 4 题及以上过关', () => {
    expect(passed([true, true, true, true, false])).toBe(true);
    expect(passed([true, true, true, false, false])).toBe(false);
  });
  it('choiceFrom：4 个不重复的选项，answer 指向正确答案；干扰项里的重复和正确答案本身会被去掉', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const { options, answer } = choiceFrom(seeded(seed), 'G', ['Gm', 'A', 'F', 'C', 'G', 'A']);
      expect(options).toHaveLength(4);
      expect(new Set(options).size).toBe(4);
      expect(options[answer]).toBe('G');
    }
  });
});
```

新建 `src/exercises/findNote.test.ts`：

```ts
import { describe, expect, it } from 'vitest';
import { allFound, findNoteReducer, findNoteScore, findNoteTargets, newFindNote, secondsLeft } from './findNote';

const C = 0;
const E = 4;
const started = findNoteReducer(newFindNote(C), { type: 'start', now: 1000 });
const click = (string: number, fret: number, now = 2000) => ({ type: 'click' as const, pos: { string, fret }, now });

describe('findNote', () => {
  it('0–12 品里 C 有 6 个位置，E 有 8 个', () => {
    expect(findNoteTargets(C)).toHaveLength(6);
    expect(findNoteTargets(E)).toHaveLength(8);
  });

  it('准备状态显示 60 秒；开始后进入计时', () => {
    expect(secondsLeft(newFindNote(C))).toBe(60);
    expect(started).toMatchObject({ phase: 'playing', targetPc: C, startedAt: 1000, found: [], wrong: [] });
    expect(secondsLeft(findNoteReducer(started, { type: 'tick', now: 1500 }))).toBe(60);
    expect(secondsLeft(findNoteReducer(started, { type: 'tick', now: 60001 }))).toBe(1);
  });

  it('点对记一个，点错记一个，重复点同一个位置原样返回', () => {
    let g = findNoteReducer(started, click(1, 3)); // 第 5 弦 3 品 = C
    expect(g.found).toEqual([{ string: 1, fret: 3 }]);
    expect(findNoteReducer(g, click(1, 3))).toBe(g);
    g = findNoteReducer(g, click(1, 2)); // B
    expect(g.wrong).toEqual([{ string: 1, fret: 2 }]);
    expect(findNoteReducer(g, click(1, 2))).toBe(g);
    expect(findNoteScore(g)).toBe(0);
  });

  it('超出 0–12 品的点击忽略', () => {
    expect(findNoteReducer(started, click(0, 13))).toBe(started);
  });

  it('找齐所有位置就结束', () => {
    let g = started;
    for (const pos of findNoteTargets(C)) g = findNoteReducer(g, { type: 'click', pos, now: 3000 });
    expect(g.phase).toBe('over');
    expect(allFound(g)).toBe(true);
    expect(findNoteScore(g)).toBe(6);
  });

  it('60 秒到了就结束，之后的点击原样返回；超时后的第一次点击也只是结束', () => {
    const g = findNoteReducer(started, { type: 'tick', now: 61000 });
    expect(g.phase).toBe('over');
    expect(secondsLeft(g)).toBe(0);
    expect(findNoteReducer(g, click(1, 3, 62000))).toBe(g);
    const late = findNoteReducer(started, click(1, 3, 61000));
    expect(late.phase).toBe('over');
    expect(late.found).toEqual([]);
  });

  it('计时中不能换目标音；结束后换目标音回到准备状态', () => {
    expect(findNoteReducer(started, { type: 'choose', targetPc: E })).toBe(started);
    const over = findNoteReducer(started, { type: 'tick', now: 61000 });
    expect(findNoteReducer(over, { type: 'choose', targetPc: E })).toEqual(newFindNote(E));
  });

  it('结束后再开始是新的一轮，目标音不变', () => {
    const over = findNoteReducer(findNoteReducer(started, click(1, 2)), { type: 'tick', now: 61000 });
    const again = findNoteReducer(over, { type: 'start', now: 70000 });
    expect(again).toMatchObject({ phase: 'playing', targetPc: C, startedAt: 70000, found: [], wrong: [] });
  });
});
```

`src/store/progress.test.ts`：把第 2 行 import 改成

```ts
import {
  DEFAULT_PROGRESS, loadProgress, saveProgress, STORAGE_KEY, withFindNoteScore, withLessonComplete,
} from './progress';
```

文件末尾追加：

```ts
describe('进度更新', () => {
  it('withLessonComplete：加进去并排好序；已经完成的原样返回；不改默认值', () => {
    const p = withLessonComplete(withLessonComplete(DEFAULT_PROGRESS, 2), 0);
    expect(p.completedLessons).toEqual([0, 2]);
    expect(withLessonComplete(p, 2)).toBe(p);
    expect(DEFAULT_PROGRESS.completedLessons).toEqual([]);
  });
  it('withFindNoteScore：只在分数更高时更新', () => {
    const p = withFindNoteScore(DEFAULT_PROGRESS, 'E', 5);
    expect(p.bestScores.findNote).toEqual({ E: 5 });
    expect(withFindNoteScore(p, 'E', 3)).toBe(p);
    expect(withFindNoteScore(p, 'E', 7).bestScores.findNote).toEqual({ E: 7 });
    expect(withFindNoteScore(p, 'C', -2).bestScores.findNote).toEqual({ E: 5, C: -2 });
    expect(DEFAULT_PROGRESS.bestScores.findNote).toEqual({});
  });
});
```

- [ ] **Step 2: 确认测试失败**

Run: `cd ~/guitar-lab && npx vitest run src/exercises src/store`
Expected: FAIL。`./random`、`./round`、`./findNote` 找不到，`withLessonComplete` 不存在。

- [ ] **Step 3: 实现**

新建 `src/exercises/random.ts`：

```ts
/** 返回 [0, 1) 的随机数。界面里传 Math.random，测试里传 seeded(n) 让结果可复现 */
export type Rng = () => number;

/** mulberry32：一个很短的可设种子的伪随机数生成器 */
export function seeded(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** [lo, hi] 里的整数，两端都可能取到 */
export function randInt(rng: Rng, lo: number, hi: number): number {
  return lo + Math.floor(rng() * (hi - lo + 1));
}

export function pick<T>(rng: Rng, arr: readonly T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

/** Fisher–Yates 洗牌，返回新数组 */
export function shuffle<T>(rng: Rng, arr: readonly T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
```

新建 `src/exercises/types.ts`：

```ts
import type { Mark } from '../components/Fretboard/Fretboard';
import type { FretPos, FretRange } from '../theory/fretboard';
import type { Voicing } from '../voicings/types';
import type { Rng } from './random';

/** 判题结果。each 和点过的位置一一对应；missed 是交卷后用虚线圈出来的正确位置 */
export type Verdict = { each: boolean[]; correct: boolean; missed: FretPos[] };

/** 点指板题：点满 picks 下自动交卷 */
export type FretboardQuestion = {
  kind: 'fretboard';
  prompt: string;
  /** 题目自带的点（例如根音），id 一律以 'q-' 开头 */
  marks: Mark[];
  fretRange?: FretRange;
  picks: number;
  check: (clicked: FretPos[]) => Verdict;
  /** 点过的位置或漏掉的位置上显示的文字 */
  labelAt: (pos: FretPos) => string;
  explain: string;
};

/** 四选一。explain 里一定要写出正确选项的原文 */
export type ChoiceQuestion = {
  kind: 'choice';
  prompt: string;
  options: string[];
  answer: number;
  explain: string;
  board?: { marks: Mark[]; voicing?: Voicing; fretRange?: FretRange };
};

export type Question = FretboardQuestion | ChoiceQuestion;

export type ExerciseSpec =
  | { kind: 'findNote'; intro: string }
  | { kind: 'quiz'; intro: string; makeQuestion: (rng: Rng, index: number) => Question };
```

新建 `src/exercises/round.ts`：

```ts
import { shuffle, type Rng } from './random';
import type { Question } from './types';

export const ROUND_SIZE = 5;
export const PASS_MARK = 4;

export function makeRound(make: (rng: Rng, index: number) => Question, rng: Rng): Question[] {
  return Array.from({ length: ROUND_SIZE }, (_, i) => make(rng, i));
}

export function passed(results: boolean[]): boolean {
  return results.filter(Boolean).length >= PASS_MARK;
}

/** 正确答案 + 3 个不重复的干扰项，打乱顺序 */
export function choiceFrom(rng: Rng, correct: string, distractors: string[]): { options: string[]; answer: number } {
  const pool = shuffle(rng, [...new Set(distractors)].filter((d) => d !== correct)).slice(0, 3);
  const options = shuffle(rng, [correct, ...pool]);
  return { options, answer: options.indexOf(correct) };
}
```

新建 `src/exercises/findNote.ts`：

```ts
import { noteAt, positionsOf, samePos, type FretPos, type FretRange } from '../theory/fretboard';

export const FIND_NOTE_SECONDS = 60;
export const FIND_NOTE_RANGE: FretRange = [0, 12];
const LIMIT_MS = FIND_NOTE_SECONDS * 1000;

export type FindNoteState = {
  phase: 'ready' | 'playing' | 'over';
  targetPc: number;
  startedAt: number;
  /** 最近一次 tick 或点击的时间，用来算剩余秒数（渲染时不能调 Date.now） */
  now: number;
  found: FretPos[];
  wrong: FretPos[];
};

export type FindNoteAction =
  | { type: 'choose'; targetPc: number }
  | { type: 'start'; now: number }
  | { type: 'tick'; now: number }
  | { type: 'click'; pos: FretPos; now: number };

export function newFindNote(targetPc: number): FindNoteState {
  return { phase: 'ready', targetPc, startedAt: 0, now: 0, found: [], wrong: [] };
}

/** 0–12 品里目标音的全部位置 */
export function findNoteTargets(targetPc: number): FretPos[] {
  return positionsOf(targetPc, FIND_NOTE_RANGE);
}

export function findNoteScore(s: FindNoteState): number {
  return s.found.length - s.wrong.length;
}

export function allFound(s: FindNoteState): boolean {
  return s.found.length === findNoteTargets(s.targetPc).length;
}

export function secondsLeft(s: FindNoteState): number {
  if (s.phase === 'ready') return FIND_NOTE_SECONDS;
  return Math.max(0, Math.ceil((LIMIT_MS - (s.now - s.startedAt)) / 1000));
}

function timeUp(s: FindNoteState): FindNoteState {
  return { ...s, phase: 'over', now: s.startedAt + LIMIT_MS };
}

/** 状态机。没有变化时原样返回同一个对象，调用方据此跳过更新 */
export function findNoteReducer(s: FindNoteState, a: FindNoteAction): FindNoteState {
  switch (a.type) {
    case 'choose':
      return s.phase === 'playing' ? s : newFindNote(a.targetPc);
    case 'start':
      return s.phase === 'playing' ? s : { ...newFindNote(s.targetPc), phase: 'playing', startedAt: a.now, now: a.now };
    case 'tick':
      if (s.phase !== 'playing') return s;
      return a.now - s.startedAt >= LIMIT_MS ? timeUp(s) : { ...s, now: a.now };
    case 'click': {
      if (s.phase !== 'playing') return s;
      if (a.now - s.startedAt >= LIMIT_MS) return timeUp(s);
      const { pos } = a;
      if (pos.fret < FIND_NOTE_RANGE[0] || pos.fret > FIND_NOTE_RANGE[1]) return s;
      if ([...s.found, ...s.wrong].some((p) => samePos(p, pos))) return s;
      if (noteAt(pos).pc !== s.targetPc) return { ...s, now: a.now, wrong: [...s.wrong, pos] };
      const next: FindNoteState = { ...s, now: a.now, found: [...s.found, pos] };
      return allFound(next) ? { ...next, phase: 'over' } : next;
    }
  }
}
```

`src/store/progress.ts` 末尾追加：

```ts
/** 标记某课完成；已经完成就原样返回 */
export function withLessonComplete(p: Progress, id: number): Progress {
  if (p.completedLessons.includes(id)) return p;
  return { ...p, completedLessons: [...p.completedLessons, id].sort((a, b) => a - b) };
}

/** 记录第 0 课某个音的得分，只保留最高分；没有刷新纪录就原样返回 */
export function withFindNoteScore(p: Progress, note: string, score: number): Progress {
  const best = p.bestScores.findNote[note];
  if (best !== undefined && best >= score) return p;
  return { ...p, bestScores: { ...p.bestScores, findNote: { ...p.bestScores.findNote, [note]: score } } };
}
```

- [ ] **Step 4: 测试通过，类型检查通过**

Run: `cd ~/guitar-lab && npx vitest run && npx tsc -b`
Expected：全部 PASS，0 failed；tsc 没有输出。

- [ ] **Step 5: 提交**

```bash
cd ~/guitar-lab
git add -A
git commit -m "Add exercise core: seeded random, rounds, find-the-note game logic

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4: 课程页框架 + 第 0 课讲解

做完这一步，`#/learn/0` 变成真正的课程页：左边是目录，上面是步骤标签，中间依次是讲解、控件和指板，底部是上一步/下一步。「练习」标签暂时只显示说明，Task 5 再接上计时找音。

**Files:**
- Create：
  - `src/components/Segmented/Segmented.tsx`（`Segmented.css` 由 `LabelModeToggle.css` 挪过来）
  - `src/components/RichText/parse.ts`、`parse.test.ts`、`RichText.tsx`
  - `src/lessons/types.ts`、`route.ts`、`route.test.ts`、`helpers.ts`、`00-fretboard-map.ts`、`index.ts`、`lessons.test.ts`
  - `src/pages/LessonPage.tsx`、`LessonPage.css`、`src/pages/lesson/StepPanel.tsx`、`src/pages/lesson/PracticePanel.tsx`
- Modify：
  - `src/audio/schedule.ts`、`schedule.test.ts`、`engine.ts`
  - `src/components/LabelModeToggle/LabelModeToggle.tsx`
  - `src/App.tsx`
- Delete：`src/pages/PlaygroundPage.tsx`、`src/pages/PlaygroundPage.css`

**Interfaces:**
- Consumes：
  - Task 1–3 的全部函数
  - 计划 1 的 `Fretboard`、`noteSetMarks`、`chordToneMarks`、`voicingMarks`、`useProgress`、`playNote`、`strum`
- Produces：
  - `sequenceEvents(positions: FretPos[], gapSec?: number): NoteEvent[]`
  - `playSequence(positions: FretPos[]): Promise<boolean>`
  - `Segmented<T>`、`SegmentedOption<T>`
  - `parseRichText(src): Segment[][][]`、`RichText`
  - lessons/types.ts 的 `Control`、`StepState`、`StepContext`、`StepView`、`Step`、`Lesson`
  - route.ts 的 `StepAt`、`parseStep`、`lessonPath`、`prevAt`、`nextAt`
  - helpers.ts 的 `QUALITY_TEXT`、`posMark`、`rootFor`、`triadInfo`、`mustCaged`（后三个给 Task 6–8 用）
  - `lesson0`、`LESSONS`
  - `LessonPage`、`StepPanel`、`PracticePanel`

- [ ] **Step 1: 写失败的测试（播放序列、富文本、路由、课程内容）**

`src/audio/schedule.test.ts`：把第 2 行 import 改成

```ts
import { sequenceEvents, strumEvents, STRUM_GAP_SEC } from './schedule';
```

文件末尾追加：

```ts
describe('sequenceEvents', () => {
  it('按顺序一个接一个，间隔固定', () => {
    expect(sequenceEvents([{ string: 0, fret: 3 }, { string: 1, fret: 2 }], 0.5)).toEqual([
      { string: 0, midi: 43, offsetSec: 0 },
      { string: 1, midi: 47, offsetSec: 0.5 },
    ]);
  });
});
```

新建 `src/components/RichText/parse.test.ts`：

```ts
import { describe, expect, it } from 'vitest';
import { parseRichText } from './parse';

describe('parseRichText', () => {
  it('空行分段，单个换行保留，**粗体**；每行首尾空格去掉', () => {
    expect(parseRichText('\n  第一段 **粗体** 字\n  第二行\n\n  第二段\n')).toEqual([
      [
        [{ text: '第一段 ', bold: false }, { text: '粗体', bold: true }, { text: ' 字', bold: false }],
        [{ text: '第二行', bold: false }],
      ],
      [[{ text: '第二段', bold: false }]],
    ]);
  });
});
```

新建 `src/lessons/route.test.ts`：

```ts
import { describe, expect, it } from 'vitest';
import { lessonPath, nextAt, parseStep, prevAt } from './route';

describe('parseStep', () => {
  it('没有步骤号就是第 1 步（下标 0）；步骤号从 1 数起', () => {
    expect(parseStep(undefined, 4)).toBe(0);
    expect(parseStep('1', 4)).toBe(0);
    expect(parseStep('4', 4)).toBe(3);
  });
  it('practice 是练习', () => {
    expect(parseStep('practice', 4)).toBe('practice');
  });
  it('越界或不是数字返回 null', () => {
    expect(['0', '5', 'x', '2a', '-1'].map((s) => parseStep(s, 4))).toEqual([null, null, null, null, null]);
  });
});

describe('lessonPath', () => {
  it('第 1 步不带步骤号，其余带', () => {
    expect(lessonPath(2, 0)).toBe('/learn/2');
    expect(lessonPath(2, 1)).toBe('/learn/2/2');
    expect(lessonPath(2, 'practice')).toBe('/learn/2/practice');
  });
});

describe('prevAt / nextAt', () => {
  it('步骤之间前后移动，最后一步之后是练习', () => {
    expect(nextAt(0, 3)).toBe(1);
    expect(nextAt(2, 3)).toBe('practice');
    expect(nextAt('practice', 3)).toBeNull();
    expect(prevAt(0, 3)).toBeNull();
    expect(prevAt(2, 3)).toBe(1);
    expect(prevAt('practice', 3)).toBe(2);
  });
});
```

新建 `src/lessons/lessons.test.ts`。通用检查会自动覆盖以后加进 `LESSONS` 的每一课：

```ts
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
```

- [ ] **Step 2: 确认测试失败**

Run: `cd ~/guitar-lab && npx vitest run src/audio src/components src/lessons`
Expected: FAIL。`sequenceEvents` 不存在，`./parse`、`./route`、`./index` 找不到。

- [ ] **Step 3: 播放序列**

`src/audio/schedule.ts`：把第 1 行 import 改成

```ts
import { noteAt, type FretPos } from '../theory/fretboard';
```

文件末尾追加：

```ts
/** 一个接一个弹（音程、琶音示范）时相邻两个音的间隔 */
export const SEQUENCE_GAP_SEC = 0.45;

export function sequenceEvents(positions: FretPos[], gapSec = SEQUENCE_GAP_SEC): NoteEvent[] {
  return positions.map((p, i) => ({ string: p.string, midi: noteAt(p).midi, offsetSec: i * gapSec }));
}
```

`src/audio/engine.ts`：把 `import { strumEvents } from './schedule';` 改成

```ts
import { sequenceEvents, strumEvents } from './schedule';
```

在 `strum` 函数后面加：

```ts
/** 一个接一个弹（音程、琶音示范） */
export async function playSequence(positions: FretPos[]): Promise<boolean> {
  if (!(await initAudio())) return false;
  const t0 = Tone.now() + 0.01;
  for (const e of sequenceEvents(positions)) pluck(e.string, e.midi, t0 + e.offsetSec);
  return true;
}
```

- [ ] **Step 4: 通用分段按钮 + 富文本**

```bash
cd ~/guitar-lab && mkdir -p src/components/Segmented src/components/RichText src/pages/lesson
git mv src/components/LabelModeToggle/LabelModeToggle.css src/components/Segmented/Segmented.css
```

新建 `src/components/Segmented/Segmented.tsx`：

```tsx
import './Segmented.css';

export type SegmentedOption<T extends string> = { value: T; text: string };

type Props<T extends string> = {
  label: string;
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
};

/** 一排互斥的按钮：音名/级数、大三/小三、CAGED 指型 */
export function Segmented<T extends string>({ label, options, value, onChange }: Props<T>) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          className={value === o.value ? 'is-active' : ''}
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
        >
          {o.text}
        </button>
      ))}
    </div>
  );
}
```

把 `src/components/LabelModeToggle/LabelModeToggle.tsx` 整个换成：

```tsx
import { Segmented, type SegmentedOption } from '../Segmented/Segmented';
import type { LabelMode } from '../../store/progress';
import { useProgress } from '../../store/useProgress';

const OPTIONS: SegmentedOption<LabelMode>[] = [
  { value: 'name', text: '音名' },
  { value: 'degree', text: '级数' },
];

/** 音名 / 级数切换，设置全站共享并保存在本地 */
export function LabelModeToggle() {
  const { progress, update } = useProgress();
  return (
    <Segmented
      label="标记显示方式"
      options={OPTIONS}
      value={progress.settings.labelMode}
      onChange={(labelMode) => update((p) => ({ ...p, settings: { ...p.settings, labelMode } }))}
    />
  );
}
```

新建 `src/components/RichText/parse.ts`：

```ts
export type Segment = { text: string; bold: boolean };

/** 讲解文字：空行分段，段内换行保留，**粗体**。返回 段 → 行 → 片段 */
export function parseRichText(src: string): Segment[][][] {
  return src.trim().split(/\n\s*\n/).map((para) => para.split('\n').map((line) => parseLine(line.trim())));
}

function parseLine(line: string): Segment[] {
  return line
    .split(/(\*\*[^*]+\*\*)/)
    .filter((part) => part !== '')
    .map((part) =>
      part.startsWith('**') && part.endsWith('**') && part.length > 4
        ? { text: part.slice(2, -2), bold: true }
        : { text: part, bold: false },
    );
}
```

新建 `src/components/RichText/RichText.tsx`：

```tsx
import { parseRichText } from './parse';

export function RichText({ text }: { text: string }) {
  return (
    <div className="rich-text">
      {parseRichText(text).map((lines, i) => (
        <p key={i}>
          {lines.map((segments, j) => (
            <span key={j}>
              {j > 0 && <br />}
              {segments.map((s, k) => (s.bold ? <strong key={k}>{s.text}</strong> : <span key={k}>{s.text}</span>))}
            </span>
          ))}
        </p>
      ))}
    </div>
  );
}
```

- [ ] **Step 5: 课程的类型、路由、辅助函数**

新建 `src/lessons/types.ts`：

```ts
import type { Mark } from '../components/Fretboard/Fretboard';
import type { ExerciseSpec } from '../exercises/types';
import type { LabelMode } from '../store/progress';
import type { FretPos, FretRange } from '../theory/fretboard';
import type { Quality } from '../theory/notes';
import type { CagedShape, Voicing } from '../voicings/types';

export type Control = 'play' | 'labelMode' | 'key' | 'quality' | 'shape';

/** 讲解步骤里可调的控件状态；同一课里换步骤时沿用 */
export type StepState = { tonicPc: number; quality: Quality; shape: CagedShape };

export type StepContext = StepState & {
  /** 按大小三拼好的根音名，如 'Db'、'C#' */
  tonic: string;
  labelMode: LabelMode;
};

export type StepView = {
  marks: Mark[];
  voicing?: Voicing;
  fretRange?: FretRange;
  /** 有值时「播放」按顺序一个个弹这些位置；没有就扫 voicing */
  sequence?: FretPos[];
};

export type Step = {
  title: string;
  /** 讲解：空行分段，段内换行保留，**粗体** */
  text: string;
  controls?: Control[];
  /** 进入这一步时覆盖的控件状态，例如第 3 课第 3 步固定 G minor */
  init?: Partial<StepState>;
  view: (ctx: StepContext) => StepView;
};

export type Lesson = {
  id: number;
  title: string;
  /** 课程页顶部的一句话 */
  summary: string;
  steps: Step[];
  exercise: ExerciseSpec;
};
```

新建 `src/lessons/route.ts`：

```ts
/** 课程内的位置：讲解步骤下标，或者练习 */
export type StepAt = number | 'practice';

/** 路由参数 → 位置。网址里步骤号从 1 数起；越界或格式不对返回 null */
export function parseStep(param: string | undefined, stepCount: number): StepAt | null {
  if (param === undefined) return 0;
  if (param === 'practice') return 'practice';
  if (!/^\d+$/.test(param)) return null;
  const n = Number(param);
  return n >= 1 && n <= stepCount ? n - 1 : null;
}

export function lessonPath(lessonId: number, at: StepAt): string {
  if (at === 'practice') return `/learn/${lessonId}/practice`;
  return at === 0 ? `/learn/${lessonId}` : `/learn/${lessonId}/${at + 1}`;
}

export function prevAt(at: StepAt, stepCount: number): StepAt | null {
  if (at === 'practice') return stepCount - 1;
  return at > 0 ? at - 1 : null;
}

export function nextAt(at: StepAt, stepCount: number): StepAt | null {
  if (at === 'practice') return null;
  return at < stepCount - 1 ? at + 1 : 'practice';
}
```

新建 `src/lessons/helpers.ts`：

```ts
import type { Mark, MarkRole } from '../components/Fretboard/Fretboard';
import { chordInfo, triadSymbol, type ChordInfo } from '../theory/chords';
import type { FretPos } from '../theory/fretboard';
import { lowestFret } from '../theory/intervals';
import type { Quality } from '../theory/notes';
import { cagedVoicing } from '../voicings/caged';
import type { CagedShape, Voicing } from '../voicings/types';

export const QUALITY_TEXT: Record<Quality, string> = { major: '大三', minor: '小三' };

/** 一个标记点；id 默认按位置取 */
export function posMark(pos: FretPos, label: string, role: MarkRole, id = `${pos.string}-${pos.fret}`): Mark {
  return { id, pos, label, role };
}

/** 依次在 strings 里找 pc 的最低品，第一个不超过 maxFret 的就用它 */
export function rootFor(pc: number, strings: number[], maxFret: number): FretPos {
  for (const string of strings) {
    const fret = lowestFret(pc, string);
    if (fret <= maxFret) return { string, fret };
  }
  return { string: strings[0], fret: lowestFret(pc, strings[0]) };
}

/** 根音 + 大小三 → 和弦信息。tonicName 拼出来的都认得，认不出说明调名表写错了 */
export function triadInfo(tonic: string, quality: Quality): ChordInfo {
  const info = chordInfo(triadSymbol(tonic, quality));
  if (!info) throw new Error(`认不出三和弦 ${tonic} ${quality}`);
  return info;
}

/** CAGED 指型；模板保证 12 个根音都放得下 */
export function mustCaged(tonic: string, quality: Quality, shape: CagedShape): Voicing {
  const v = cagedVoicing(tonic, quality, shape);
  if (!v) throw new Error(`${tonic} ${quality} 的 ${shape} 形放不进指板`);
  return v;
}
```

- [ ] **Step 6: 第 0 课内容**

新建 `src/lessons/00-fretboard-map.ts`：

```ts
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
```

新建 `src/lessons/index.ts`：

```ts
import { lesson0 } from './00-fretboard-map';
import type { Lesson } from './types';

/** 按课程顺序排列，id 就是下标 */
export const LESSONS: Lesson[] = [lesson0];
```

- [ ] **Step 7: 跑测试**

Run: `cd ~/guitar-lab && npx vitest run`
Expected：全部 PASS，0 failed。

- [ ] **Step 8: 讲解面板、练习面板、课程页**

新建 `src/pages/lesson/StepPanel.tsx`：

```tsx
import { useState } from 'react';
import { playNote, playSequence, strum } from '../../audio/engine';
import { Fretboard } from '../../components/Fretboard/Fretboard';
import { LabelModeToggle } from '../../components/LabelModeToggle/LabelModeToggle';
import { RichText } from '../../components/RichText/RichText';
import { Segmented, type SegmentedOption } from '../../components/Segmented/Segmented';
import type { Control, Step, StepContext, StepState } from '../../lessons/types';
import { useProgress } from '../../store/useProgress';
import { prettyNote, tonicName, type Quality } from '../../theory/notes';
import { CAGED_SHAPES } from '../../voicings/caged';
import type { CagedShape } from '../../voicings/types';

const PCS = Array.from({ length: 12 }, (_, i) => i);
const QUALITY_OPTIONS: SegmentedOption<Quality>[] = [
  { value: 'major', text: '大三' },
  { value: 'minor', text: '小三' },
];
const SHAPE_OPTIONS: SegmentedOption<CagedShape>[] = CAGED_SHAPES.map((s) => ({ value: s, text: `${s} 形` }));

type Props = {
  step: Step;
  /** 进入这一步时的控件状态：上一步留下的状态 + 这一步的 init */
  initial: StepState;
  /** 控件变化时告诉课程页，下一步接着用 */
  onShare: (s: StepState) => void;
};

export function StepPanel({ step, initial, onShare }: Props) {
  const { progress } = useProgress();
  const [state, setState] = useState(initial);
  const [audioError, setAudioError] = useState(false);
  const ctx: StepContext = {
    ...state,
    tonic: tonicName(state.tonicPc, state.quality),
    labelMode: progress.settings.labelMode,
  };
  const view = step.view(ctx);
  const controls = step.controls ?? [];
  const has = (c: Control) => controls.includes(c);

  const change = (patch: Partial<StepState>) => {
    const next = { ...state, ...patch };
    setState(next);
    onShare(next);
  };
  const play = async (ok: Promise<boolean>) => setAudioError(!(await ok));
  const playView = () => {
    if (view.sequence) play(playSequence(view.sequence));
    else if (view.voicing) play(strum(view.voicing));
  };

  return (
    <>
      <RichText text={step.text} />
      {controls.length > 0 && (
        <div className="toolbar">
          {has('play') && <button type="button" onClick={playView}>▶ 播放</button>}
          {has('key') && (
            <label>
              根音
              <select value={state.tonicPc} onChange={(e) => change({ tonicPc: Number(e.target.value) })}>
                {PCS.map((pc) => (
                  <option key={pc} value={pc}>{prettyNote(tonicName(pc, state.quality))}</option>
                ))}
              </select>
            </label>
          )}
          {has('quality') && (
            <Segmented label="大三或小三" options={QUALITY_OPTIONS} value={state.quality} onChange={(quality) => change({ quality })} />
          )}
          {has('shape') && (
            <Segmented label="CAGED 指型" options={SHAPE_OPTIONS} value={state.shape} onChange={(shape) => change({ shape })} />
          )}
          {has('labelMode') && <LabelModeToggle />}
        </div>
      )}
      <div className="card">
        <Fretboard
          marks={view.marks}
          voicing={view.voicing}
          fretRange={view.fretRange}
          onPositionClick={(pos) => play(playNote(pos))}
        />
      </div>
      {audioError && <p className="error">无法播放声音</p>}
    </>
  );
}
```

新建 `src/pages/lesson/PracticePanel.tsx`（Task 5、6 会接上练习组件）：

```tsx
import type { Lesson } from '../../lessons/types';
import { useProgress } from '../../store/useProgress';

export function PracticePanel({ lesson }: { lesson: Lesson }) {
  const { progress } = useProgress();
  return (
    <>
      <p>{lesson.exercise.intro}</p>
      {progress.completedLessons.includes(lesson.id) && <p className="lesson-done">✓ 本课已完成</p>}
    </>
  );
}
```

新建 `src/pages/LessonPage.tsx`：

```tsx
import { useCallback, useState } from 'react';
import { Link, Navigate, NavLink, useParams } from 'react-router';
import { LESSONS } from '../lessons';
import { lessonPath, nextAt, parseStep, prevAt, type StepAt } from '../lessons/route';
import type { StepState } from '../lessons/types';
import { useProgress } from '../store/useProgress';
import { pcOf, tonicName } from '../theory/notes';
import { PracticePanel } from './lesson/PracticePanel';
import { StepPanel } from './lesson/StepPanel';
import './LessonPage.css';

export function LessonPage() {
  const { lessonId, step } = useParams();
  const { progress, update } = useProgress();
  const [shared, setShared] = useState<StepState>(() => ({
    tonicPc: pcOf(progress.settings.lastKey) ?? 7,
    quality: 'major',
    shape: 'E',
  }));
  const share = useCallback(
    (s: StepState) => {
      setShared(s);
      const lastKey = tonicName(s.tonicPc, 'major');
      update((p) => (p.settings.lastKey === lastKey ? p : { ...p, settings: { ...p.settings, lastKey } }));
    },
    [update],
  );

  const lesson = LESSONS.find((l) => String(l.id) === lessonId);
  if (!lesson) return <Navigate to="/learn/0" replace />;
  const at = parseStep(step, lesson.steps.length);
  if (at === null) return <Navigate to={lessonPath(lesson.id, 0)} replace />;

  const count = lesson.steps.length;
  const prev = prevAt(at, count);
  const next = nextAt(at, count);
  const nextLesson = LESSONS[lesson.id + 1];
  const current = at === 'practice' ? null : lesson.steps[at];
  const tabs: StepAt[] = [...lesson.steps.map((_, i) => i), 'practice'];
  const tabLabel = (a: StepAt) => (a === 'practice' ? '练习' : `${a + 1}. ${lesson.steps[a].title}`);

  return (
    <div className="lesson-layout">
      <aside className="lesson-nav" aria-label="课程目录">
        <ol>
          {LESSONS.map((l) => (
            <li key={l.id}>
              <NavLink to={lessonPath(l.id, 0)}>
                <span className="lesson-nav__num">{l.id}</span>
                <span>{l.title}</span>
                {progress.completedLessons.includes(l.id) && (
                  <span className="lesson-nav__done" aria-label="已完成">✓</span>
                )}
              </NavLink>
            </li>
          ))}
        </ol>
      </aside>

      <section className="page lesson-main">
        <p className="muted lesson-kicker">第 {lesson.id} 课 · {lesson.summary}</p>
        <h1>{lesson.title}</h1>
        <nav className="step-tabs" aria-label="本课步骤">
          {tabs.map((a) => (
            <Link key={a} to={lessonPath(lesson.id, a)} className={a === at ? 'is-active' : ''}>
              {tabLabel(a)}
            </Link>
          ))}
        </nav>

        {current ? (
          <StepPanel
            key={`${lesson.id}-${String(at)}`}
            step={current}
            initial={{ ...shared, ...current.init }}
            onShare={share}
          />
        ) : (
          <PracticePanel key={lesson.id} lesson={lesson} />
        )}

        <div className="step-nav">
          {prev !== null ? <Link to={lessonPath(lesson.id, prev)}>← {tabLabel(prev)}</Link> : <span />}
          {next !== null ? (
            <Link to={lessonPath(lesson.id, next)}>{tabLabel(next)} →</Link>
          ) : nextLesson ? (
            <Link to={lessonPath(nextLesson.id, 0)}>下一课：{nextLesson.title} →</Link>
          ) : (
            <span />
          )}
        </div>
      </section>
    </div>
  );
}
```

新建 `src/pages/LessonPage.css`。目录宽 170px：在 1000px 的主体里，右栏扣掉卡片内边距后仍 ≥ 720px，指板不会出现横向滚动条。手机端这里先简单地把目录排成可横向滚动的一行；计划 3 做手机适配时，再按设计文档改成顶部下拉菜单。

```css
.lesson-layout {
  display: grid;
  grid-template-columns: 170px minmax(0, 1fr);
  gap: 24px;
  align-items: start;
}
.lesson-nav ol {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
  position: sticky;
  top: 16px;
}
.lesson-nav a {
  display: flex;
  align-items: baseline;
  gap: 8px;
  padding: 6px 10px;
  border-radius: 8px;
  color: var(--text-dim);
  text-decoration: none;
}
.lesson-nav a:hover { color: var(--text); background: var(--surface); }
.lesson-nav a.active {
  color: var(--text);
  background: var(--surface);
  box-shadow: inset 3px 0 0 var(--accent);
}
.lesson-nav__num { font-variant-numeric: tabular-nums; }
.lesson-nav__done { margin-left: auto; color: var(--ok); }

.lesson-kicker { margin: 0; font-size: 14px; }
.step-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 4px 0 16px;
}
.step-tabs a {
  padding: 3px 12px;
  border: 1px solid var(--border);
  border-radius: 999px;
  color: var(--text-dim);
  text-decoration: none;
  font-size: 14px;
}
.step-tabs a:hover { color: var(--text); border-color: var(--accent); }
.step-tabs a.is-active {
  color: #1c1a17;
  background: var(--accent);
  border-color: var(--accent);
}

.rich-text p { margin: 0 0 10px; max-width: 72ch; }
.rich-text strong { color: var(--accent); font-weight: 600; }
.lesson-done { color: var(--ok); }

.step-nav {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin-top: 24px;
}
.step-nav a { color: var(--accent); text-decoration: none; }
.step-nav a:hover { text-decoration: underline; }

@media (max-width: 767px) {
  .lesson-layout { grid-template-columns: minmax(0, 1fr); gap: 12px; }
  .lesson-nav ol { flex-direction: row; overflow-x: auto; position: static; }
  .lesson-nav a { white-space: nowrap; }
}
```

- [ ] **Step 9: 换掉指板练习场，接上路由**

```bash
cd ~/guitar-lab && git rm -q src/pages/PlaygroundPage.tsx src/pages/PlaygroundPage.css
```

`src/App.tsx` 里有三处要改。

把 `import { PlaygroundPage } from './pages/PlaygroundPage';` 改成

```tsx
import { LessonPage } from './pages/LessonPage';
```

把 `<NavLink to="/learn/0">课程</NavLink>` 改成

```tsx
          <NavLink to="/learn">课程</NavLink>
```

把 `<Route path="/learn/*" element={<PlaygroundPage />} />` 改成

```tsx
          <Route path="/learn" element={<Navigate to="/learn/0" replace />} />
          <Route path="/learn/:lessonId/:step?" element={<LessonPage />} />
```

- [ ] **Step 10: 测试、打包、lint**

Run: `cd ~/guitar-lab && npx vitest run && npm run build && npx oxlint`
Expected：
- 测试全部 PASS；
- 打包成功；
- oxlint 没有任何输出。

- [ ] **Step 11: 在浏览器里验证**

打开 `http://localhost:5173/#/`，逐条确认：
1. 地址跳到 `#/learn/0`。顶部「课程」高亮，左侧目录只有「0 指板地图」，并且它是高亮的。
2. 标题上方一行是「第 0 课 · 12 个音、全音半音、六根空弦」。步骤标签依次是 `1. 12 个音`、`2. 全音和半音`、`3. 六根空弦`、`4. 同一个音遍布指板`、`练习`，第 1 个高亮。讲解里的粗体是琥珀色。
3. 指板只画 0–12 品。第 6 弦上 13 个点：白键音琥珀色，升降音灰色。点「▶ 播放」，13 个音从低到高依次响起；点指板任意位置能听到单音。
4. 点底部「2. 全音和半音 →」，地址变成 `#/learn/0/2`。第 6、5 弦上的白键音里，E、F、B、C 是红点。
5. 第 4 步：根音选 E，出现 8 个点。点「级数」，全部变成 `1`；点回「音名」。刷新页面后，第 4 步的根音还是 E（`lastKey` 记住了）。
6. 「练习」标签只显示一行说明；底部左边是「← 4. 同一个音遍布指板」，右边空着。
7. 手动输入地址：`#/learn/9` 跳回 `#/learn/0`，`#/learn/0/99` 跳回 `#/learn/0`，`#/learn` 跳到 `#/learn/0`。
8. `#/tools/chord`：「音名 / 级数」切换和以前一样，样式没变（`Segmented` 重构没出问题）。
9. 控制台没有报错。

- [ ] **Step 12: 提交**

```bash
cd ~/guitar-lab
git add -A
git commit -m "Add lesson page framework and lesson 0 explanation

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 5: 第 0 课练习：60 秒找音

**Files:**
- Create: `src/exercises/FindNoteGame.tsx`、`src/exercises/Exercises.css`
- Modify: `src/pages/lesson/PracticePanel.tsx`

**Interfaces:**
- Consumes：
  - Task 3 的 `findNoteReducer` 等
  - `withLessonComplete`、`withFindNoteScore`
  - `playNote`、`tonicName`、`prefersFlats`、`spellPc`、`samePos`
- Produces：`FindNoteGame({ best, onFinish })`。
  - `onFinish(note: string, score: number, complete: boolean)` 在一轮结束时调用一次。
  - `note` 用 `tonicName(pc, 'major')` 拼，同时也是 `bestScores.findNote` 的键。

**计时的写法**（同时满足 `purity`、`refs`、`set-state-in-effect`）：
- 状态放在 `useState` 里，另存一份到 `gameRef`。
- 所有变化都走 `apply(action)`：读 `gameRef.current`、过 reducer、写回 ref、`setGame`。从「进行中」变成「结束」的那一刻，调用 `onFinish`。
- 计时器只在 `phase === 'playing'` 时开着，每 200ms `apply({ type: 'tick', now: Date.now() })`。
- `Date.now()` 只在事件和计时器回调里调用；渲染时用 `game.now` 算剩余秒数。

- [ ] **Step 1: 写组件和样式**

新建 `src/exercises/FindNoteGame.tsx`：

```tsx
import { useCallback, useEffect, useRef, useState } from 'react';
import { playNote } from '../audio/engine';
import { Fretboard, type Mark } from '../components/Fretboard/Fretboard';
import { noteAt, samePos, type FretPos } from '../theory/fretboard';
import { prefersFlats, prettyNote, spellPc, tonicName } from '../theory/notes';
import {
  allFound, FIND_NOTE_RANGE, findNoteReducer, findNoteScore, findNoteTargets, newFindNote, secondsLeft,
  type FindNoteAction, type FindNoteState,
} from './findNote';
import './Exercises.css';

const PCS = Array.from({ length: 12 }, (_, i) => i);

type Props = {
  /** 每个音的历史最高分，键是音名（如 'Bb'） */
  best: Record<string, number>;
  /** 一轮结束时调用：音名、得分、是否在时间内找齐 */
  onFinish: (note: string, score: number, complete: boolean) => void;
};

export function FindNoteGame({ best, onFinish }: Props) {
  const [game, setGame] = useState<FindNoteState>(() => newFindNote(0));
  // 计时器回调里要拿到最新状态，所以另存一份；只在事件和计时器回调里读写
  const gameRef = useRef(game);
  const [audioError, setAudioError] = useState(false);

  const apply = useCallback(
    (a: FindNoteAction) => {
      const prev = gameRef.current;
      const next = findNoteReducer(prev, a);
      if (next === prev) return;
      gameRef.current = next;
      setGame(next);
      if (prev.phase === 'playing' && next.phase === 'over') {
        onFinish(tonicName(next.targetPc, 'major'), findNoteScore(next), allFound(next));
      }
    },
    [onFinish],
  );

  useEffect(() => {
    if (game.phase !== 'playing') return;
    const id = setInterval(() => apply({ type: 'tick', now: Date.now() }), 200);
    return () => clearInterval(id);
  }, [game.phase, apply]);

  const note = tonicName(game.targetPc, 'major');
  const targets = findNoteTargets(game.targetPc);
  const nameAt = (pos: FretPos) => prettyNote(spellPc(noteAt(pos).pc, prefersFlats(note)));
  const missed = game.phase === 'over' ? targets.filter((t) => !game.found.some((f) => samePos(f, t))) : [];
  const marks: Mark[] = [
    ...game.found.map((pos): Mark => ({ id: `f-${pos.string}-${pos.fret}`, pos, label: prettyNote(note), role: 'correct' })),
    ...game.wrong.map((pos): Mark => ({ id: `w-${pos.string}-${pos.fret}`, pos, label: nameAt(pos), role: 'wrong' })),
    ...missed.map((pos): Mark => ({ id: `m-${pos.string}-${pos.fret}`, pos, label: prettyNote(note), role: 'missed' })),
  ];

  const click = (pos: FretPos) => {
    apply({ type: 'click', pos, now: Date.now() });
    playNote(pos).then((ok) => setAudioError(!ok));
  };

  return (
    <div className="quiz">
      <div className="toolbar">
        {game.phase === 'playing' ? (
          <span className="quiz-status">
            找出所有的 <strong>{prettyNote(note)}</strong> · 剩 {secondsLeft(game)} 秒 · 找到 {game.found.length}/{targets.length} · 点错 {game.wrong.length}
          </span>
        ) : (
          <>
            <label>
              目标音
              <select value={game.targetPc} onChange={(e) => apply({ type: 'choose', targetPc: Number(e.target.value) })}>
                {PCS.map((pc) => (
                  <option key={pc} value={pc}>{prettyNote(tonicName(pc, 'major'))}</option>
                ))}
              </select>
            </label>
            <button type="button" onClick={() => apply({ type: 'start', now: Date.now() })}>
              {game.phase === 'over' ? '再来一轮' : '开始（60 秒）'}
            </button>
            {best[note] !== undefined && <span className="muted">最高分 {best[note]}</span>}
          </>
        )}
      </div>
      {game.phase === 'over' && (
        <p className={`quiz-result ${allFound(game) ? 'ok' : 'bad'}`}>
          {allFound(game) ? '全部找到！' : '时间到，虚线圈是漏掉的位置。'}
          得分 {findNoteScore(game)}（找到 {game.found.length} − 点错 {game.wrong.length}）
        </p>
      )}
      <div className="card">
        <Fretboard
          marks={marks}
          fretRange={FIND_NOTE_RANGE}
          onPositionClick={game.phase === 'playing' ? click : undefined}
        />
      </div>
      {audioError && <p className="error">无法播放声音</p>}
    </div>
  );
}
```

新建 `src/exercises/Exercises.css`（Task 6–8 的题型也用这里的样式）：

```css
.quiz { margin-top: 12px; }
.quiz-status { font-size: 16px; }
.quiz-status strong { color: var(--accent); }
.quiz-result { margin: 12px 0; }
.quiz-result.ok { color: var(--ok); }
.quiz-result.bad { color: var(--bad); }

.quiz-progress { color: var(--text-dim); margin: 0 0 4px; }
.quiz-dots { margin-left: 8px; letter-spacing: 3px; color: var(--border); }
.quiz-dots .ok { color: var(--ok); }
.quiz-dots .bad { color: var(--bad); }
.quiz-prompt { font-size: 18px; margin: 4px 0 12px; }
.quiz-next { margin-top: 4px; }
.quiz-summary p { font-size: 18px; }

.choices {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  max-width: 440px;
  margin: 12px 0;
}
.choice { font-size: 18px; padding: 10px; }
.choice:disabled { cursor: default; }
.choice.is-right {
  border-color: var(--ok);
  background: color-mix(in srgb, var(--ok) 25%, var(--surface));
}
.choice.is-wrong {
  border-color: var(--bad);
  background: color-mix(in srgb, var(--bad) 25%, var(--surface));
}
```

- [ ] **Step 2: 练习面板接上计时找音**

把 `src/pages/lesson/PracticePanel.tsx` 整个换成：

```tsx
import { useCallback } from 'react';
import { FindNoteGame } from '../../exercises/FindNoteGame';
import type { Lesson } from '../../lessons/types';
import { withFindNoteScore, withLessonComplete } from '../../store/progress';
import { useProgress } from '../../store/useProgress';

export function PracticePanel({ lesson }: { lesson: Lesson }) {
  const { progress, update } = useProgress();
  const { id, exercise } = lesson;
  const onFindNoteFinish = useCallback(
    (note: string, score: number, complete: boolean) =>
      update((p) => withFindNoteScore(complete ? withLessonComplete(p, id) : p, note, score)),
    [update, id],
  );

  return (
    <>
      <p>{exercise.intro}</p>
      {progress.completedLessons.includes(id) && <p className="lesson-done">✓ 本课已完成</p>}
      {exercise.kind === 'findNote' && (
        <FindNoteGame best={progress.bestScores.findNote} onFinish={onFindNoteFinish} />
      )}
    </>
  );
}
```

- [ ] **Step 3: 测试、打包、lint**

Run: `cd ~/guitar-lab && npx vitest run && npm run build && npx oxlint`
Expected：
- 测试全部 PASS；
- 打包成功；
- oxlint 没有任何输出。

- [ ] **Step 4: 在浏览器里验证**

打开 `http://localhost:5173/#/learn/0/practice`：
1. 目标音选 E，点「开始（60 秒）」。状态行显示「找出所有的 E · 剩 60 秒 · 找到 0/8 · 点错 0」，秒数在走。
2. 点第 6 弦空弦：绿点 E，并且听到声音。点第 6 弦 1 品：红点 F，「点错 1」。再点一次同一位置，计数不变。
3. 把剩下 7 个 E 都点出来，显示「全部找到！得分 7（找到 8 − 点错 1）」。同时：
   - 左侧目录第 0 课出现 ✓；
   - 练习说明下面出现「✓ 本课已完成」；
   - 工具栏出现「最高分 7」。
4. 刷新页面：✓ 还在，选 E 时还显示「最高分 7」。
5. 选 C，点「开始」，什么都不点，等满 60 秒（`computer` 的 `wait` 分几次等）。显示「时间到，虚线圈是漏掉的位置。得分 0…」，指板上有 6 个虚线圈，最高分显示 0。
6. 计时中点步骤标签「1. 12 个音」离开练习，再回来：回到准备状态，控制台没有报错（离开时计时器被清掉了）。
7. 控制台没有报错。

- [ ] **Step 5: 提交**

```bash
cd ~/guitar-lab
git add -A
git commit -m "Add timed find-the-note game for lesson 0

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 6: 点指板题 + 一轮 5 题 + 第 1 课「音程形状」

**Files:**
- Create: `src/exercises/FretboardQuiz.tsx`、`src/exercises/QuizRound.tsx`、`src/lessons/01-intervals.ts`
- Modify: `src/pages/lesson/PracticePanel.tsx`、`src/lessons/index.ts`、`src/lessons/lessons.test.ts`

**Interfaces:**
- Consumes：
  - `FretboardQuestion`、`Verdict`、`makeRound`、`passed`、`PASS_MARK`
  - Task 1 的 `INTERVALS`、`INTERVAL_LIST`、`intervalOn`、`lowestFret`、`transposeName`
  - helpers 的 `posMark`、`rootFor`
- Produces：
  - `FretboardQuiz({ question, onAnswered })`
  - `QuizRound({ makeQuestion, onPassed })`：`onPassed` 在答完一轮且过关时调用
  - `lesson1`

- [ ] **Step 1: 写失败的测试**

`src/lessons/lessons.test.ts` 末尾追加：

```ts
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
```

Run: `cd ~/guitar-lab && npx vitest run src/lessons`
Expected: FAIL。`LESSONS[1]` 是 undefined。

- [ ] **Step 2: 第 1 课内容**

新建 `src/lessons/01-intervals.ts`：

```ts
import type { Mark, MarkRole } from '../components/Fretboard/Fretboard';
import { pick, randInt, type Rng } from '../exercises/random';
import type { FretboardQuestion } from '../exercises/types';
import { noteAt, positionsOf, samePos, type FretPos, type FretRange } from '../theory/fretboard';
import { INTERVAL_LIST, INTERVALS, intervalOn, lowestFret, transposeName, type IntervalName } from '../theory/intervals';
import { prefersFlats, prettyNote, spellPc, tonicName } from '../theory/notes';
import { posMark, rootFor } from './helpers';
import type { Lesson, StepContext, StepView } from './types';

const FULL: FretRange = [0, 15];
const ROLE: Record<IntervalName, MarkRole> = { '3m': 'third', '3M': 'third', '4P': 'other', '5P': 'fifth', '8P': 'root' };
const isMark = (m: Mark | null): m is Mark => m !== null;

function rootMark(ctx: StepContext, pos: FretPos): Mark {
  return posMark(pos, ctx.labelMode === 'name' ? prettyNote(ctx.tonic) : '1', 'root');
}

/** root 上方 name 音程落在 string 弦上的标记点；超出指板时返回 null */
function intervalMark(ctx: StepContext, root: FretPos, name: IntervalName, string: number): Mark | null {
  const info = INTERVALS[name];
  const pos = intervalOn(root, info.semitones, string);
  if (!pos) return null;
  const label = ctx.labelMode === 'name' ? prettyNote(transposeName(ctx.tonic, name)) : info.label;
  return posMark(pos, label, ROLE[name]);
}

/** 几组「根音 + 高一根弦上的音程音」；播放顺序是每组的 根音 → 音程音 */
function groupsView(ctx: StepContext, groups: { string: number; minFret: number }[], names: IntervalName[]): StepView {
  const marks: Mark[] = [];
  const sequence: FretPos[] = [];
  for (const g of groups) {
    const root = { string: g.string, fret: lowestFret(ctx.tonicPc, g.string, g.minFret) };
    marks.push(rootMark(ctx, root));
    for (const name of names) {
      const m = intervalMark(ctx, root, name, g.string + 1);
      if (m) {
        marks.push(m);
        sequence.push(root, m.pos);
      }
    }
  }
  return { marks, sequence, fretRange: FULL };
}

function intervalQuestion(rng: Rng): FretboardQuestion {
  const info = pick(rng, INTERVAL_LIST);
  const root: FretPos = { string: randInt(rng, 0, 4), fret: randInt(rng, 1, 10) };
  const rootPc = noteAt(root).pc;
  const rootName = tonicName(rootPc, 'major');
  const targetName = transposeName(rootName, info.ivl);
  const targetPc = (rootPc + info.semitones) % 12;
  const flats = prefersFlats(rootName);
  const ok = (p: FretPos) => noteAt(p).pc === targetPc && !samePos(p, root);
  const near = positionsOf(targetPc, [Math.max(0, root.fret - 4), Math.min(15, root.fret + 4)]).filter(
    (p) => !samePos(p, root),
  );
  return {
    kind: 'fretboard',
    prompt: `红点是 ${prettyNote(rootName)}。点出它上方的${info.name}。`,
    marks: [{ id: 'q-root', pos: root, label: prettyNote(rootName), role: 'root' }],
    fretRange: FULL,
    picks: 1,
    check: (clicked) => {
      const each = clicked.map(ok);
      const correct = clicked.length > 0 && each.every(Boolean);
      return { each, correct, missed: correct ? [] : near };
    },
    labelAt: (p) => {
      const pc = noteAt(p).pc;
      return prettyNote(pc === targetPc ? targetName : pc === rootPc ? rootName : spellPc(pc, flats));
    },
    explain: `${info.name} = ${info.semitones} 个半音：${prettyNote(rootName)} → ${prettyNote(targetName)}。`,
  };
}

export const lesson1: Lesson = {
  id: 1,
  title: '音程形状',
  summary: '八度、五度、四度、三度在指板上的固定形状',
  steps: [
    {
      title: '音程 = 隔几个半音',
      text: `
        两个音之间的距离叫 **音程**，用半音数量最直接：**小三度 = 3**，**大三度 = 4**，**纯四度 = 5**，**纯五度 = 7**，**八度 = 12**。

        在同一根弦上，隔几个半音就是隔几品，一目了然：红点是根音，往后 3、4、5、7 品依次是 ♭3、3、4、5。

        但弹琴时手不会在一根弦上横跳，所以接下来看这些音程 **跨弦** 时的形状。形状和调无关：换一个根音，整个形状平移过去就行。
      `,
      controls: ['key', 'labelMode', 'play'],
      view: (ctx) => {
        const root = rootFor(ctx.tonicPc, [0, 1], 8);
        const targets = (['3m', '3M', '4P', '5P'] as const)
          .map((n) => intervalMark(ctx, root, n, root.string))
          .filter(isMark);
        return {
          marks: [rootMark(ctx, root), ...targets],
          sequence: [root, ...targets.map((m) => m.pos)],
          fretRange: FULL,
        };
      },
    },
    {
      title: '八度',
      text: `
        八度是同一个音名的高低两个版本，最常用的形状是 **隔一根弦、往后 2 品**。

        但只要跨过了 G–B 弦，就要 **往后 3 品**：从第 4 弦、第 3 弦出发找八度都是这样。

        图里从第 6 弦和第 5 弦的根音各出发一次，连跳两个八度：第一跳往后 2 品，第二跳跨过 G–B 弦，往后 3 品。超出 15 品的那一跳就不画了。
      `,
      controls: ['key', 'labelMode', 'play'],
      view: (ctx) => {
        const marks: Mark[] = [];
        for (const s of [0, 1]) {
          let pos: FretPos | null = { string: s, fret: lowestFret(ctx.tonicPc, s, 1) };
          marks.push(rootMark(ctx, pos));
          for (const up of [2, 4]) {
            pos = intervalOn(pos, 12, s + up);
            if (!pos) break;
            marks.push(posMark(pos, ctx.labelMode === 'name' ? prettyNote(ctx.tonic) : '8', 'root'));
          }
        }
        return { marks, sequence: marks.map((m) => m.pos), fretRange: FULL };
      },
    },
    {
      title: '纯五度和纯四度',
      text: `
        **纯五度**：往高一根弦、往后 2 品。根音加五度就是摇滚里常用的 **power chord**。

        **纯四度**：往高一根弦、同一品。

        跨过 G–B 弦时同样要多挪一品：G 弦上的根音，五度在 B 弦往后 3 品，四度在 B 弦往后 1 品。图里两组都画出来了，▶ 播放依次弹「根音→五度、根音→四度」。
      `,
      controls: ['key', 'labelMode', 'play'],
      view: (ctx) => groupsView(ctx, [{ string: 0, minFret: 1 }, { string: 3, minFret: 1 }], ['5P', '4P']),
    },
    {
      title: '大三度和小三度',
      text: `
        **大三度**：往高一根弦、往回退 1 品。**小三度**：往高一根弦、往回退 2 品。

        跨过 G–B 弦又要多挪一品：G 弦上的根音，大三度在 B 弦 **同一品**，小三度在 B 弦往回 1 品。

        大三度和小三度只差一个半音，却决定了和弦听起来是亮还是暗——这是下一课的主角。
      `,
      controls: ['key', 'labelMode', 'play'],
      view: (ctx) => groupsView(ctx, [{ string: 1, minFret: 2 }, { string: 3, minFret: 1 }], ['3M', '3m']),
    },
  ],
  exercise: {
    kind: 'quiz',
    intro: '每题给一个根音（红点），点出它上方的某个音程。只看音名：同一个音在哪个八度都算对，但八度题不能点根音自己。一轮 5 题，答对 4 题过关。',
    makeQuestion: intervalQuestion,
  },
};
```

把 `src/lessons/index.ts` 换成：

```ts
import { lesson0 } from './00-fretboard-map';
import { lesson1 } from './01-intervals';
import type { Lesson } from './types';

/** 按课程顺序排列，id 就是下标 */
export const LESSONS: Lesson[] = [lesson0, lesson1];
```

Run: `cd ~/guitar-lab && npx vitest run`
Expected：全部 PASS。通用检查会自动覆盖第 1 课的每一步，以及 100 轮随机题。

- [ ] **Step 3: 点指板题和一轮 5 题**

新建 `src/exercises/FretboardQuiz.tsx`：

```tsx
import { useState } from 'react';
import { playNote } from '../audio/engine';
import { Fretboard, type Mark } from '../components/Fretboard/Fretboard';
import { samePos, type FretPos } from '../theory/fretboard';
import type { FretboardQuestion } from './types';

type Props = { question: FretboardQuestion; onAnswered: (correct: boolean) => void };

/** 点指板题：每点一下立刻显示对错，点满 picks 下自动交卷，答错时虚线圈出正确位置 */
export function FretboardQuiz({ question: q, onAnswered }: Props) {
  const [clicked, setClicked] = useState<FretPos[]>([]);
  const [audioError, setAudioError] = useState(false);
  const verdict = q.check(clicked);
  const done = clicked.length >= q.picks;

  const click = (pos: FretPos) => {
    if (done || clicked.some((c) => samePos(c, pos))) return;
    const next = [...clicked, pos];
    setClicked(next);
    playNote(pos).then((ok) => setAudioError(!ok));
    if (next.length === q.picks) onAnswered(q.check(next).correct);
  };

  const missed = done && !verdict.correct ? verdict.missed.filter((p) => !clicked.some((c) => samePos(c, p))) : [];
  const marks: Mark[] = [
    ...q.marks,
    ...clicked.map((pos, i): Mark => ({
      id: `c-${pos.string}-${pos.fret}`, pos, label: q.labelAt(pos), role: verdict.each[i] ? 'correct' : 'wrong',
    })),
    ...missed.map((pos): Mark => ({ id: `m-${pos.string}-${pos.fret}`, pos, label: q.labelAt(pos), role: 'missed' })),
  ];

  return (
    <div className="quiz-question">
      <p className="quiz-prompt">{q.prompt}</p>
      {!done && q.picks > 1 && <p className="muted">还要点 {q.picks - clicked.length} 个</p>}
      <div className="card">
        <Fretboard marks={marks} fretRange={q.fretRange} onPositionClick={done ? undefined : click} />
      </div>
      {done && (
        <p className={`quiz-result ${verdict.correct ? 'ok' : 'bad'}`}>
          {verdict.correct ? '✓ 对了。' : '✗ 不对，虚线圈是正确位置。'}
          {q.explain}
        </p>
      )}
      {audioError && <p className="error">无法播放声音</p>}
    </div>
  );
}
```

新建 `src/exercises/QuizRound.tsx`：

```tsx
import { useState } from 'react';
import { FretboardQuiz } from './FretboardQuiz';
import type { Rng } from './random';
import { makeRound, PASS_MARK, passed } from './round';
import type { Question } from './types';
import './Exercises.css';

type Props = {
  makeQuestion: (rng: Rng, index: number) => Question;
  /** 答完一轮并且过关时调用 */
  onPassed: () => void;
};

export function QuizRound({ makeQuestion, onPassed }: Props) {
  const [round, setRound] = useState(() => ({ id: 0, questions: makeRound(makeQuestion, Math.random) }));
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<boolean[]>([]);
  const total = round.questions.length;

  const answer = (correct: boolean) => {
    const next = [...results, correct];
    setResults(next);
    if (next.length === total && passed(next)) onPassed();
  };
  const again = () => {
    setRound({ id: round.id + 1, questions: makeRound(makeQuestion, Math.random) });
    setIndex(0);
    setResults([]);
  };

  const dots = (
    <span className="quiz-dots" aria-hidden="true">
      {round.questions.map((_, i) => (
        <span key={i} className={i < results.length ? (results[i] ? 'ok' : 'bad') : ''}>●</span>
      ))}
    </span>
  );

  if (index >= total) {
    const ok = passed(results);
    return (
      <div className="quiz quiz-summary">
        <p>答对 {results.filter(Boolean).length} / {total} {dots}</p>
        <p className={ok ? 'quiz-result ok' : 'quiz-result'}>
          {ok ? '过关！本课已标记完成。' : `答对 ${PASS_MARK} 题才算过关，再来一轮吧。`}
        </p>
        <button type="button" onClick={again}>再来一轮</button>
      </div>
    );
  }

  const q = round.questions[index];
  const key = `${round.id}-${index}`;
  return (
    <div className="quiz">
      <p className="quiz-progress">第 {index + 1} / {total} 题 {dots}</p>
      {q.kind === 'fretboard' && <FretboardQuiz key={key} question={q} onAnswered={answer} />}
      {results.length > index && (
        <button type="button" className="quiz-next" onClick={() => setIndex(index + 1)}>
          {index + 1 < total ? '下一题 →' : '看结果'}
        </button>
      )}
    </div>
  );
}
```

- [ ] **Step 4: 练习面板接上一轮 5 题**

把 `src/pages/lesson/PracticePanel.tsx` 整个换成：

```tsx
import { useCallback } from 'react';
import { FindNoteGame } from '../../exercises/FindNoteGame';
import { QuizRound } from '../../exercises/QuizRound';
import type { Lesson } from '../../lessons/types';
import { withFindNoteScore, withLessonComplete } from '../../store/progress';
import { useProgress } from '../../store/useProgress';

export function PracticePanel({ lesson }: { lesson: Lesson }) {
  const { progress, update } = useProgress();
  const { id, exercise } = lesson;
  const onFindNoteFinish = useCallback(
    (note: string, score: number, complete: boolean) =>
      update((p) => withFindNoteScore(complete ? withLessonComplete(p, id) : p, note, score)),
    [update, id],
  );
  const onPassed = useCallback(() => update((p) => withLessonComplete(p, id)), [update, id]);

  return (
    <>
      <p>{exercise.intro}</p>
      {progress.completedLessons.includes(id) && <p className="lesson-done">✓ 本课已完成</p>}
      {exercise.kind === 'findNote' && (
        <FindNoteGame best={progress.bestScores.findNote} onFinish={onFindNoteFinish} />
      )}
      {exercise.kind === 'quiz' && <QuizRound makeQuestion={exercise.makeQuestion} onPassed={onPassed} />}
    </>
  );
}
```

- [ ] **Step 5: 测试、打包、lint**

Run: `cd ~/guitar-lab && npx vitest run && npm run build && npx oxlint`
Expected：
- 测试全部 PASS；
- 打包成功；
- oxlint 没有任何输出。

- [ ] **Step 6: 在浏览器里验证**

打开 `http://localhost:5173/#/learn/1`：
1. 目录多了「1 音程形状」并高亮。第 0 课练习页底部右边出现「下一课：音程形状 →」。
2. 第 1 步，根音 G：第 6 弦 3 品是红点 G，同一根弦 6、7、8、10 品依次是 B♭、B、C、D。点「级数」，标签变成 1、♭3、3、4、5。点「▶ 播放」，5 个音依次响。
3. 第 2 步：第 6 弦 3 品 → 第 4 弦 5 品 → 第 2 弦 8 品；第 5 弦 10 品 → 第 3 弦 12 品 → 第 1 弦 15 品。
4. 第 3 步：G（6 弦 3 品）、D（5 弦 5 品）、C（5 弦 3 品）；G（3 弦 12 品）、D（2 弦 15 品）、C（2 弦 13 品）。
5. 第 4 步，根音 C：C（5 弦 3 品）、E（4 弦 2 品）、E♭（4 弦 1 品）；C（3 弦 5 品）、E（2 弦 5 品）、E♭（2 弦 4 品）。
6. 练习：显示「第 1 / 5 题 ●●●●●」和题目「红点是 X。点出它上方的……」。
   - 点对：绿点，显示「✓ 对了。……」和「下一题 →」，第一个圆点变绿。
   - 点错：红点上写着那里实际的音名，附近的正确位置用虚线圈出，显示「✗ 不对，虚线圈是正确位置。……」。
   - 答完后不能再点指板。
7. 第 5 题之后点「看结果」，显示「答对 N / 5」。N ≥ 4 时显示「过关！」，目录第 1 课出现 ✓。点「再来一轮」，题目换了。
8. 控制台没有报错。

- [ ] **Step 7: 提交**

```bash
cd ~/guitar-lab
git add -A
git commit -m "Add fretboard quiz, quiz rounds and lesson 1 (intervals)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 7: 第 2 课「三和弦」

**Files:**
- Create: `src/lessons/02-triads.ts`
- Modify: `src/lessons/index.ts`、`src/lessons/lessons.test.ts`

**Interfaces:**
- Consumes：
  - `triadShapes`、`nearestShape`、`chordToneMarks`、`voicingMarks`
  - helpers 的 `posMark`、`rootFor`、`triadInfo`、`mustCaged`、`QUALITY_TEXT`
  - `intervalLabel`、`triadSymbol`
- Produces：`lesson2`

- [ ] **Step 1: 写失败的测试**

`src/lessons/lessons.test.ts` 末尾追加：

```ts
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
});
```

Run: `cd ~/guitar-lab && npx vitest run src/lessons`
Expected: FAIL。`LESSONS[2]` 是 undefined。

- [ ] **Step 2: 第 2 课内容**

新建 `src/lessons/02-triads.ts`：

```ts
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
    prompt: `在第 ${strings.map((s) => 6 - s).join('、')} 弦上各点一个音，凑出 ${symbol}（${QUALITY_TEXT[quality]}和弦）。`,
    marks: [],
    fretRange: FULL,
    picks: strings.length,
    check: (clicked) => {
      const each = clicked.map((p, i) => {
        const pc = noteAt(p).pc;
        const earlier = clicked.slice(0, i);
        return (
          strings.includes(p.string) &&
          pcs.includes(pc) &&
          !earlier.some((e) => e.string === p.string || noteAt(e).pc === pc)
        );
      });
      const correct = clicked.length === strings.length && each.every(Boolean);
      return { each, correct, missed: correct ? [] : nearestShape(shapes, clicked) };
    },
    labelAt: (p) => {
      const pc = noteAt(p).pc;
      return prettyNote(info.notes.find((n) => pcOf(n) === pc) ?? spellPc(pc, flats));
    },
    explain: `${symbol} = ${info.notes.map(prettyNote).join(' ')}（${quality === 'major' ? '1 3 5' : '1 ♭3 5'}）。`,
  };
}

export const lesson2: Lesson = {
  id: 2,
  title: '三和弦',
  summary: '大三 = 1 3 5，小三 = 1 ♭3 5',
  steps: [
    {
      title: '叠两个三度',
      text: `
        三和弦就是 **从根音往上叠两个三度**：

        **大三和弦** = 大三度 + 小三度 → 级数 **1 3 5**（离根音 0、4、7 个半音）；
        **小三和弦** = 小三度 + 大三度 → 级数 **1 ♭3 5**（离根音 0、3、7 个半音）。

        两者的根音和五音一模一样，**只有三音差一个半音**。切换「大三 / 小三」，看中间那个点挪一品；▶ 播放听听亮和暗的区别。
      `,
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
      title: '大三、小三横按',
      text: `
        你常按的 E 型横按就是一个完整的三和弦：六根弦上只有 1、3、5 三个音，各自重复了几遍。

        切换大三 / 小三：**只有第 3 弦上的点挪了一品**，它就是三音；其余五个点（根音和五音）纹丝不动。这就是为什么大横按改小横按只要抬起一根手指。
      `,
      controls: ['key', 'quality', 'labelMode', 'play'],
      view: (ctx) => {
        const v = mustCaged(ctx.tonic, ctx.quality, 'E');
        return { marks: voicingMarks(v, triadInfo(ctx.tonic, ctx.quality), ctx.labelMode), voicing: v, fretRange: FULL };
      },
    },
    {
      title: '相邻三根弦',
      text: `
        不用六根弦全按，**三根相邻的弦** 各弹一个音就能凑齐一个三和弦，伴奏和 solo 里都很常用。

        图里只画了第 3、2、1 弦上的和弦音。沿着琴颈往上走，三个音轮流待在最低的那根弦上：根音在下、三音在下、五音在下，然后又是根音在下，高了一个八度。这三种排法叫 **原位** 和 **转位**。

        其他三根一组的弦也是同样的道理。练习会随机给一组弦，让你在上面凑出指定的和弦。
      `,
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
    intro: '每题给一个三和弦和三根相邻的弦，在每根弦上各点一个音，三个音要恰好是这个和弦的三个音（顺序不限）。一轮 5 题，答对 4 题过关。',
    makeQuestion: triadQuestion,
  },
};
```

把 `src/lessons/index.ts` 换成：

```ts
import { lesson0 } from './00-fretboard-map';
import { lesson1 } from './01-intervals';
import { lesson2 } from './02-triads';
import type { Lesson } from './types';

/** 按课程顺序排列，id 就是下标 */
export const LESSONS: Lesson[] = [lesson0, lesson1, lesson2];
```

- [ ] **Step 3: 测试、打包、lint**

Run: `cd ~/guitar-lab && npx vitest run && npm run build && npx oxlint`
Expected：
- 测试全部 PASS；
- 打包成功；
- oxlint 没有任何输出。

- [ ] **Step 4: 在浏览器里验证**

打开 `http://localhost:5173/#/learn/2`：
1. 第 1 步，根音 C：第 6 弦 8、12、15 品是 C、E、G。切到「小三」，中间的点滑到 11 品并变成 E♭；切到「级数」，标签是 1、♭3、5。▶ 播放三个音依次响。
2. 第 2 步，根音 G：3 品 E 型横按，有横按条。大三 ↔ 小三 来回切，只有第 3 弦的点在 4 品和 3 品之间滑动。▶ 播放是扫弦。
3. 第 3 步：只有第 3、2、1 弦上有点，沿琴颈重复出现。
4. 练习：题目是「在第 X、Y、Z 弦上各点一个音，凑出 …」，下面显示「还要点 3 个」。
   - 每点一下立刻变绿或变红；
   - 点满 3 个后显示结果；答错时，离你点的位置最近的一组正确答案用虚线圈出。
   - 一轮答对 ≥ 4 题，目录第 2 课出现 ✓。
5. 控制台没有报错。

- [ ] **Step 5: 提交**

```bash
cd ~/guitar-lab
git add -A
git commit -m "Add lesson 2 (triads)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 8: 四选一 + 第 3 课「CAGED」+ 横按条跟着滑动

**Files:**
- Create: `src/exercises/ChoiceQuiz.tsx`、`src/lessons/03-caged.ts`
- Modify：
  - `src/exercises/QuizRound.tsx`
  - `src/components/Fretboard/Fretboard.tsx`、`Fretboard.css`
  - `src/lessons/index.ts`、`src/lessons/lessons.test.ts`

**Interfaces:**
- Consumes：
  - `ChoiceQuestion`、`choiceFrom`
  - `CAGED_SHAPES`、`mustCaged`、`voicingMarks`
  - `strum`
- Produces：`ChoiceQuiz({ question, onAnswered })`、`lesson3`

- [ ] **Step 1: 写失败的测试**

`src/lessons/lessons.test.ts` 末尾追加：

```ts
describe('第 3 课 CAGED', () => {
  it('第 1 步：五个形状就是五个开放大三和弦', () => {
    expect(CAGED_SHAPES.map((shape) => view(3, 0, { shape }).voicing?.frets)).toEqual([
      [null, 3, 2, 0, 1, 0],
      [null, 0, 2, 2, 2, 0],
      [3, 2, 0, 0, 0, 3],
      [0, 2, 2, 1, 0, 0],
      [null, null, 0, 2, 3, 2],
    ]);
  });
  it('第 3 步：默认 G minor、E 形，3 品横按', () => {
    expect(LESSONS[3].steps[2].init).toEqual({ tonicPc: 7, quality: 'minor', shape: 'E' });
    expect(view(3, 2, { tonicPc: 7, quality: 'minor', shape: 'E' }).voicing?.frets).toEqual([3, 5, 5, 3, 3, 3]);
  });
  it('切换指型时每根弦上的点 id 不变（s0–s5），所以点会沿弦滑动', () => {
    const ids = (shape: 'E' | 'D') => view(3, 2, { tonicPc: 7, quality: 'minor', shape }).marks.map((m) => m.id);
    expect(ids('E')).toEqual(['s0', 's1', 's2', 's3', 's4', 's5']);
    expect(ids('D')).toEqual(['s2', 's3', 's4', 's5']);
  });
  it('练习：第 1、3、5 题问和弦名，第 2、4 题问指型；指板上的点不写字', () => {
    const ex = LESSONS[3].exercise;
    if (ex.kind !== 'quiz') throw new Error('第 3 课应该是 quiz');
    for (let seed = 1; seed <= 50; seed++) {
      const q0 = ex.makeQuestion(seeded(seed), 0);
      const q1 = ex.makeQuestion(seeded(seed), 1);
      if (q0.kind !== 'choice' || q1.kind !== 'choice') throw new Error('第 3 课应该是四选一');
      expect(q0.prompt).toContain('什么和弦');
      expect(q1.prompt).toContain('哪个形');
      expect(q1.options.every((o) => o.endsWith(' 形'))).toBe(true);
      expect([...(q0.board?.marks ?? []), ...(q1.board?.marks ?? [])].every((m) => m.label === '')).toBe(true);
    }
  });
});
```

Run: `cd ~/guitar-lab && npx vitest run src/lessons`
Expected: FAIL。`LESSONS[3]` 是 undefined。

- [ ] **Step 2: 第 3 课内容**

新建 `src/lessons/03-caged.ts`：

```ts
import { choiceFrom } from '../exercises/round';
import { pick, randInt, type Rng } from '../exercises/random';
import type { ChoiceQuestion } from '../exercises/types';
import { voicingMarks } from '../marks';
import { triadSymbol } from '../theory/chords';
import type { FretRange } from '../theory/fretboard';
import { prettyNote, QUALITIES, tonicName, type Quality } from '../theory/notes';
import { CAGED_SHAPES } from '../voicings/caged';
import type { CagedShape } from '../voicings/types';
import { mustCaged, QUALITY_TEXT, triadInfo } from './helpers';
import type { Lesson, StepContext, StepView } from './types';

const FULL: FretRange = [0, 15];

function shapeView(ctx: StepContext, tonic: string, quality: Quality, shape: CagedShape): StepView {
  const v = mustCaged(tonic, quality, shape);
  return { marks: voicingMarks(v, triadInfo(tonic, quality), ctx.labelMode), voicing: v, fretRange: FULL };
}

/** 第 1、3、5 题（index 0、2、4）问和弦名，第 2、4 题问指型 */
function cagedQuestion(rng: Rng, index: number): ChoiceQuestion {
  const quality = pick(rng, QUALITIES);
  const pc = randInt(rng, 0, 11);
  const tonic = tonicName(pc, quality);
  const shape = pick(rng, CAGED_SHAPES);
  const v = mustCaged(tonic, quality, shape);
  const board = {
    marks: voicingMarks(v, triadInfo(tonic, quality), 'name').map((m) => ({ ...m, label: '' })),
    voicing: v,
    fretRange: FULL,
  };
  const name = prettyNote(triadSymbol(tonic, quality));
  const where = `根音（红点）最低在第 ${6 - v.rootString} 弦第 ${v.frets[v.rootString]} 品，是 ${prettyNote(tonic)}`;

  if (index % 2 === 0) {
    const other = (q: Quality, shift: number) => prettyNote(triadSymbol(tonicName(pc + shift, q), q));
    const flip: Quality = quality === 'major' ? 'minor' : 'major';
    const { options, answer } = choiceFrom(rng, name, [
      other(flip, 0), other(quality, 2), other(quality, 5), other(quality, 7), other(quality, 10),
    ]);
    return {
      kind: 'choice',
      prompt: '这个按法是什么和弦？',
      options,
      answer,
      board,
      explain: `答案是 ${name}。${where}；三音和根音隔 ${quality === 'major' ? 4 : 3} 个半音，是${QUALITY_TEXT[quality]}和弦（${shape} 形）。`,
    };
  }

  const { options, answer } = choiceFrom(
    rng,
    `${shape} 形`,
    CAGED_SHAPES.filter((s) => s !== shape).map((s) => `${s} 形`),
  );
  return {
    kind: 'choice',
    prompt: '这个按法是 CAGED 里的哪个形？',
    options,
    answer,
    board,
    explain: `答案是 ${shape} 形。${where}，和开放的 ${shape} 和弦是同一个形状${quality === 'minor' ? '（小三版本）' : ''}。`,
  };
}

export const lesson3: Lesson = {
  id: 3,
  title: 'CAGED',
  summary: '同一个和弦的五个指型',
  steps: [
    {
      title: '五个老朋友',
      text: `
        C、A、G、E、D 这五个开放和弦你早就会按了。CAGED 的想法是：**这五个形状不只属于这五个和弦**，整体往上平移，就能按出任何和弦。

        先记住每个形状里最低的根音（红点）在哪根弦：**C 形、A 形在第 5 弦**，**G 形、E 形在第 6 弦**，**D 形在第 4 弦**。

        点上面的 C / A / G / E / D 看一遍，▶ 播放听听。
      `,
      controls: ['shape', 'labelMode', 'play'],
      view: (ctx) => shapeView(ctx, ctx.shape, 'major', ctx.shape),
    },
    {
      title: '平移：食指就是琴枕',
      text: `
        把 E 形整体往上挪 1 品，原来空弦的地方用食指横按，这就是 F 横按；挪到第 3 品是 G，挪到第 5 品是 A。**形状不变，根音落在哪个音上，就是哪个和弦。**

        其他四个形状也能这样平移。C 形和 G 形平移后要四根手指加横按，比较难按，实际弹的时候常常只弹其中几根弦——先认得形状就行。

        选一个根音、大三或小三、一个形状，看它被搬到了哪里。
      `,
      controls: ['key', 'quality', 'shape', 'labelMode', 'play'],
      init: { shape: 'E' },
      view: (ctx) => shapeView(ctx, ctx.tonic, ctx.quality, ctx.shape),
    },
    {
      title: 'G minor 铺满琴颈',
      text: `
        同一个和弦的五个形状在琴颈上 **首尾相接**，从低到高的顺序永远是 **C → A → G → E → D → C……** 循环。

        以 G minor 为例，从低到高依次是：**G 形**（开放把位）→ **E 形**（3 品）→ **D 形**（5 品）→ **C 形**（7 品）→ **A 形**（10 品）。

        按这个顺序依次点 G、E、D、C、A，看每根弦上的点怎么滑到下一个位置：相邻两个形状共用一部分音，前一个形状的高处就是后一个形状的低处。记住这个顺序，任何和弦只要找到一个形状，就能推出其余四个。
      `,
      controls: ['key', 'quality', 'shape', 'labelMode', 'play'],
      init: { tonicPc: 7, quality: 'minor', shape: 'E' },
      view: (ctx) => shapeView(ctx, ctx.tonic, ctx.quality, ctx.shape),
    },
  ],
  exercise: {
    kind: 'quiz',
    intro: '每题给一个按法（点上不写音名）：第 1、3、5 题问它是什么和弦，第 2、4 题问它是 CAGED 里的哪个形。一轮 5 题，答对 4 题过关。',
    makeQuestion: cagedQuestion,
  },
};
```

把 `src/lessons/index.ts` 换成：

```ts
import { lesson0 } from './00-fretboard-map';
import { lesson1 } from './01-intervals';
import { lesson2 } from './02-triads';
import { lesson3 } from './03-caged';
import type { Lesson } from './types';

/** 按课程顺序排列，id 就是下标 */
export const LESSONS: Lesson[] = [lesson0, lesson1, lesson2, lesson3];
```

Run: `cd ~/guitar-lab && npx vitest run`
Expected：全部 PASS。

- [ ] **Step 3: 四选一组件，接进一轮 5 题**

新建 `src/exercises/ChoiceQuiz.tsx`：

```tsx
import { useState } from 'react';
import { strum } from '../audio/engine';
import { Fretboard } from '../components/Fretboard/Fretboard';
import type { ChoiceQuestion } from './types';

type Props = { question: ChoiceQuestion; onAnswered: (correct: boolean) => void };

/** 四选一：选了就显示对错和解释，不能改 */
export function ChoiceQuiz({ question: q, onAnswered }: Props) {
  const [chosen, setChosen] = useState<number | null>(null);
  const [audioError, setAudioError] = useState(false);
  const voicing = q.board?.voicing;

  const choose = (i: number) => {
    if (chosen !== null) return;
    setChosen(i);
    onAnswered(i === q.answer);
  };
  const stateClass = (i: number) => {
    if (chosen === null) return '';
    if (i === q.answer) return ' is-right';
    return i === chosen ? ' is-wrong' : '';
  };

  return (
    <div className="quiz-question">
      <p className="quiz-prompt">{q.prompt}</p>
      {q.board && (
        <div className="card">
          <Fretboard marks={q.board.marks} voicing={voicing} fretRange={q.board.fretRange} />
        </div>
      )}
      {voicing && (
        <div className="toolbar">
          <button type="button" onClick={() => strum(voicing).then((ok) => setAudioError(!ok))}>▶ 听一下</button>
        </div>
      )}
      <div className="choices">
        {q.options.map((opt, i) => (
          <button
            key={opt}
            type="button"
            className={`choice${stateClass(i)}`}
            disabled={chosen !== null}
            onClick={() => choose(i)}
          >
            {opt}
          </button>
        ))}
      </div>
      {chosen !== null && (
        <p className={`quiz-result ${chosen === q.answer ? 'ok' : 'bad'}`}>
          {chosen === q.answer ? '✓ 对了。' : '✗ 不对。'}
          {q.explain}
        </p>
      )}
      {audioError && <p className="error">无法播放声音</p>}
    </div>
  );
}
```

`src/exercises/QuizRound.tsx` 里有两处要改。

在 `import { FretboardQuiz } from './FretboardQuiz';` 上面加一行：

```tsx
import { ChoiceQuiz } from './ChoiceQuiz';
```

把

```tsx
      {q.kind === 'fretboard' && <FretboardQuiz key={key} question={q} onAnswered={answer} />}
```

改成

```tsx
      {q.kind === 'fretboard' && <FretboardQuiz key={key} question={q} onAnswered={answer} />}
      {q.kind === 'choice' && <ChoiceQuiz key={key} question={q} onAnswered={answer} />}
```

- [ ] **Step 4: 横按条也跟着滑**

`src/components/Fretboard/Fretboard.tsx`：把画横按条的这段

```tsx
          <rect
            className="fretboard__barre"
            x={g.noteX(voicing.barre.fret) - r * 0.8}
            y={g.stringY(voicing.barre.toString) - r}
            width={r * 1.6}
            height={g.stringY(voicing.barre.fromString) - g.stringY(voicing.barre.toString) + 2 * r}
            rx={r * 0.8}
          />
```

换成：横按条改用 transform 定位，和标记点一样有过渡动画。

```tsx
          <rect
            className="fretboard__barre"
            x={-r * 0.8}
            y={0}
            width={r * 1.6}
            height={g.stringY(voicing.barre.fromString) - g.stringY(voicing.barre.toString) + 2 * r}
            rx={r * 0.8}
            style={{ transform: `translate(${g.noteX(voicing.barre.fret)}px, ${g.stringY(voicing.barre.toString) - r}px)` }}
          />
```

`src/components/Fretboard/Fretboard.css`：把

```css
.fretboard__barre { fill: var(--role-root); opacity: 0.35; }
```

改成

```css
.fretboard__barre {
  fill: var(--role-root);
  opacity: 0.35;
  transition: transform 300ms ease;
}
```

文件末尾追加：

```css
@media (prefers-reduced-motion: reduce) {
  .mark,
  .fretboard__barre { transition: none; }
}
```

- [ ] **Step 5: 测试、打包、lint**

Run: `cd ~/guitar-lab && npx vitest run && npm run build && npx oxlint`
Expected：
- 测试全部 PASS；
- 打包成功；
- oxlint 没有任何输出。

- [ ] **Step 6: 在浏览器里验证**

打开 `http://localhost:5173/#/learn/3`：
1. 第 1 步：依次点 C / A / G / E / D，指板分别是 x32010、x02220、320003、022100、xx0232。▶ 播放是扫弦。
2. 第 3 步：默认根音 G、小三、E 形，3 品横按，有横按条。依次点 D、C、A、G：
   - 每根弦上的点在约 300ms 内沿弦滑到新位置；
   - 横按条跟着滑；
   - 换到 D 形时，第 6、5 弦的点消失，弦头出现 ×。
3. 第 2 步：根音选 A、大三、E 形，指板是 5 品横按。
4. 练习：
   - 第 1 题问「这个按法是什么和弦？」，指板上的点有颜色、没有字，「▶ 听一下」能扫弦。
   - 选错时，错的按钮标红、正确的标绿，下面显示「✗ 不对。答案是 …」；选对时显示「✓ 对了。答案是 …」。
   - 第 2 题问「哪个形」，4 个选项都是「X 形」。
   - 一轮答对 ≥ 4 题，目录第 3 课出现 ✓。
5. `#/tools/chord` 输入 `Gm`，在两张带横按条的卡片之间来回点（例如「3 品」和更高把位的横按）：横按条跟着滑到新位置，没有跳到左上角。
6. 控制台没有报错。

- [ ] **Step 7: 提交**

```bash
cd ~/guitar-lab
git add -A
git commit -m "Add choice quiz, lesson 3 (CAGED) and sliding barre

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 9: 收尾：更新文档，整体验收

**Files:**
- Modify: `README.md`、`docs/superpowers/specs/2026-12-04-guitar-lab-design.md`

- [ ] **Step 1: README 加「内容」一节**

在 `README.md` 的「## 运行」一节前面插入：

```markdown
## 内容

- 课程 `#/learn`：
  - 第 0 课 指板地图
  - 第 1 课 音程形状
  - 第 2 课 三和弦
  - 第 3 课 CAGED

  每课有讲解步骤和练习。进度存在浏览器本地。
- 工具 `#/tools/chord`：查和弦，看全琴颈按法，听扫弦。
```

- [ ] **Step 2: 设计文档跟上实现**

在 `docs/superpowers/specs/2026-12-04-guitar-lab-design.md` 里改这几处：

1. 第 4 行 `- 状态：设计已确认，待写实现计划` 改成：

   ```markdown
   - 状态：计划 1（地基、查和弦）、计划 2（课程框架、第 0–3 课）已完成；计划 3 待写
   ```

2. 「## 4. 页面结构」的路由列表：
   - 把 `- \`#/learn/:lessonId/:step?\`：课程页（lessonId 为 0–6）` 改成：

     ```markdown
     - `#/learn/:lessonId/:step?`：课程页（lessonId 为 0–6；step 是从 1 数起的步骤号，或 `practice` 表示练习；`#/learn` 跳到 `#/learn/0`）
     ```

   - 把课程页布局那段的「控制栏（播放、音名/级数切换、调选择）」改成「控制栏（播放、根音、大三/小三、CAGED 指型、音名/级数，每一步按需显示）」。

3. 「### 5.3 voicings/」里「**模板（课程用）**」下的第一条改成：

   ```markdown
   - 手写大三和弦、小三和弦各 5 个 CAGED 指型，存为相对根音的品位偏移。大三按开放和弦 x32010、x02220、320003、022100、xx0232；小三是 x3101x、x02210、31003x、022000、xx0231（小三的 C 形、G 形去掉第 1 弦，保证任何调都 ≤ 4 根手指）。12 个根音 × 大小三的全部指型都满足搜索的硬性条件（有测试）。
   ```

   在「五声音阶 5 个 box」那条前面加一条：

   ```markdown
   - `triadShapes(pcs, strings)`：相邻三根弦上各取一个音、恰好凑齐三和弦的全部组合（跨度 ≤ 4 品），第 2 课的讲解和练习用。
   ```

4. 「### 5.4 audio/」的接口代码块里，在 `strum(...)` 那行下面加：

   ```ts
   playSequence(positions: FretPos[]): Promise<boolean>   // 一个接一个弹，间隔 0.45 秒（音程、琶音示范）
   ```

5. 「## 6. 课程」开头的类型代码块换成：

   ```ts
   type Lesson = {
     id: number;
     title: string;
     summary: string;                    // 课程页顶部的一句话
     steps: Step[];
     exercise: ExerciseSpec;
   };

   type Step = {
     title: string;
     text: string;                       // 讲解：空行分段，段内换行保留，**粗体**
     controls?: ('play' | 'labelMode' | 'key' | 'quality' | 'shape')[];
     init?: Partial<StepState>;          // 进入这一步时覆盖的控件状态（第 3 课第 3 步固定 G minor）
     view: (ctx: StepContext) => { marks: Mark[]; voicing?: Voicing; fretRange?: [number, number]; sequence?: FretPos[] };
   };

   type StepState = { tonicPc: number; quality: 'major' | 'minor'; shape: CagedShape };   // 同一课各步之间沿用
   type StepContext = StepState & { tonic: string; labelMode: 'name' | 'degree' };
   ```

   并把它下面那句「`view` 是一个小函数……」改成：

   ```markdown
   `view` 是一个纯函数，根据当前控件状态调用 theory / voicings 算出指板上要画什么；`sequence` 有值时「播放」按顺序一个个弹，否则扫 `voicing`。
   ```

6. 「## 7. 练习题型」最后一句「每轮 5 题（第 0 课的计时游戏除外）。一轮答对 ≥ 4 题，该课标记为完成。」后面加：

   ```markdown
   第 0 课的计时游戏：60 秒内找齐目标音的全部位置才算完成，每个音的最高分记在 `bestScores.findNote`（键为音名）。第 3 课每题显示一个按法（点上不写字），第 1、3、5 题问和弦名，第 2、4 题问指型。
   ```

- [ ] **Step 3: 整体验收**

Run: `cd ~/guitar-lab && npx vitest run && npm run build && npx oxlint && git status --short`
Expected：
- 测试全部 PASS；
- 打包成功；
- oxlint 没有输出；
- `git status` 只列出 README 和设计文档两个改动。

在浏览器里从头走一遍：
1. 清掉进度：在控制台执行 `localStorage.removeItem('guitar-lab:v1')`，然后刷新。
2. 走完第 0 课的 4 步，在练习里找齐一个音：目录 ✓，最高分出现。
3. 第 1、2、3 课：讲解每一步点一遍控件和播放；各做一轮练习并过关，目录依次出现 ✓。
4. 刷新后 4 个 ✓ 都在；音名/级数设置、上次的根音都保留。
5. `#/tools/chord`：`Gm`、`Cmaj7`、`G/B` 都正常，卡片能切换、能扫弦。
6. 控制台没有报错。

- [ ] **Step 4: 提交**

```bash
cd ~/guitar-lab
git add -A
git commit -m "Update README and design doc for plan 2

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

- [ ] **Step 5: 收尾分支**

用 superpowers:finishing-a-development-branch：
1. 跑全量测试。
2. 问用户怎么合并：本地合回 `main`，或者保留分支。
3. 照用户的选择执行。

---

## 完成标准

- `npx vitest run` 全部通过；`npm run build` 成功；`npx oxlint` 没有任何输出。
- 浏览器里 `#/learn/0`–`#/learn/3` 的讲解和练习都按 Task 4–8 的清单验证通过：
  - 第 3 课 G minor 五个指型能滑动切换，横按条一起滑；
  - 过关后目录打勾，刷新后进度还在。
- `#/tools/chord` 功能不变。
- `plan-2-course` 分支上有计划文档 1 次 + 9 个任务各 1 次提交，按用户的选择合回 `main` 或保留。

计划 3 从这里接着做：
- 查调 `#/tools/key`、和弦进行播放器 `#/tools/progression`；
- `diatonicChords`、`romanToChords`、`pickNearest`、`playProgression`；
- 第 4–6 课（调内和弦、和弦进行、音阶指型）；
- 手机布局、打包发布。
