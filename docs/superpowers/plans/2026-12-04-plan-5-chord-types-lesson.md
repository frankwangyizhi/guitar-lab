# 计划 5：新课「和弦类型」 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在第 2 课后面加一课讲和弦类型（大三、小三、5、sus2、sus4、7、maj7、m7、add9、dim、dim7、aug、m7♭5），原第 3–6 课顺延；查和弦页加「5」。

**Architecture:** 13 种类型共用一个 A 形按法模板（根音在第 5 弦），课程每一步只换后缀；课程框架加一个「类型」控件（`StepState.chordType` + `Step.types`）。课号顺延后，本地进度换新键并把旧课号挪过去。

**Tech Stack:** Vite + React 19 + TypeScript + tonal + Tone.js；测试 vitest。

## Global Constraints

- 设计文档：`docs/superpowers/specs/2026-12-04-chord-types-lesson-design.md`。
- 弦编号 0 = 低音 E；品 0–15（`MAX_FRET = 15`）。
- TS 开了 `verbatimModuleSyntax`、`erasableSyntaxOnly`、`noUnusedLocals/Parameters`；`npx oxlint` 必须没有输出。
- 每个任务结束：`npx vitest run` 全过、`npm run build` 成功、`npx oxlint` 无输出，再提交。提交信息末尾加 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`。
- 不推送 GitHub。

---

### Task 1：类型数据、公式、A 形模板

**Files:**
- Modify: `src/theory/chords.ts`、`src/theory/chords.test.ts`
- Create: `src/voicings/typeShapes.ts`、`src/voicings/typeShapes.test.ts`

**Interfaces:**
- Produces: `CHORD_TYPES`（13 种，`'5'` 排在小三后面）；`chordTypeOf(suffix: string): ChordType`；`chordFormula(type: ChordType): string`；`typeShape(pc: number, suffix: string): Voicing`；`powerChords(pc: number): Voicing[]`。

- [ ] **Step 1：写测试**

`src/theory/chords.test.ts`：import 加上 `chordFormula, chordTypeOf`；「查和弦页的和弦类型」里：

```ts
  it('13 种类型，按钮上的字不重复', () => {
    expect(CHORD_TYPES.map((t) => t.text)).toEqual(['大三', '小三', '5', '7', 'maj7', 'm7', 'sus2', 'sus4', 'add9', 'dim', 'dim7', 'aug', 'm7♭5']);
  });

  it('12 个根音 × 13 种类型拼出来的和弦名都认得，根音对', () => {
    // 循环体不变
  });

  it('chordTypeOf 按后缀找；找不到就报错', () => {
    expect(chordTypeOf('sus4').text).toBe('sus4');
    expect(chordTypeOf('').text).toBe('大三');
    expect(() => chordTypeOf('xyz')).toThrow();
  });

  it('chordFormula：13 种类型的级数公式各不相同', () => {
    expect(CHORD_TYPES.map(chordFormula)).toEqual([
      '1 3 5', '1 ♭3 5', '1 5', '1 3 5 ♭7', '1 3 5 7', '1 ♭3 5 ♭7', '1 2 5', '1 4 5', '1 3 5 9',
      '1 ♭3 ♭5', '1 ♭3 ♭5 𝄫7', '1 3 ♯5', '1 ♭3 ♭5 ♭7',
    ]);
  });

  it('prettyChord 对强力和弦也对', () => {
    expect(prettyChord('Bb5')).toBe('B♭5');
  });
```

`src/voicings/typeShapes.test.ts`：

```ts
import { describe, expect, it } from 'vitest';
import { CHORD_TYPES, chordInfo, chordSymbolOf } from '../theory/chords';
import { MAX_FRET, noteAt } from '../theory/fretboard';
import { pcOf } from '../theory/notes';
import { powerChords, typeShape } from './typeShapes';
import type { Voicing } from './types';

const pcsOf = (v: Voicing) =>
  new Set(v.frets.flatMap((fret, string) => (fret === null ? [] : [noteAt({ string, fret }).pc])));
const onBoard = (v: Voicing) => v.frets.every((f) => f === null || (f >= 0 && f <= MAX_FRET));

describe('typeShape', () => {
  it('13 种类型 × 12 个根音：恰好是和弦的全部音，根音在第 5 弦，都在指板上', () => {
    for (let pc = 0; pc < 12; pc++) {
      for (const t of CHORD_TYPES) {
        const symbol = chordSymbolOf(pc, t);
        const v = typeShape(pc, t.suffix);
        const info = chordInfo(symbol);
        expect(pcsOf(v), symbol).toEqual(new Set(info?.notes.map((n) => pcOf(n))));
        expect(v.frets[0]).toBeNull();
        expect(v.rootString).toBe(1);
        expect(noteAt({ string: 1, fret: v.frets[1] ?? -1 }).pc).toBe(pc);
        expect(onBoard(v), symbol).toBe(true);
      }
    }
  });
  it('C：根音在第 5 弦 3 品', () => {
    expect(typeShape(0, '').frets).toEqual([null, 3, 5, 5, 5, 3]);
    expect(typeShape(0, 'sus4').frets).toEqual([null, 3, 5, 5, 6, 3]);
    expect(typeShape(0, 'dim7').frets).toEqual([null, 3, 4, 5, 4, 5]);
  });
  it('A 在开放把位：Aadd9 = x02420', () => {
    expect(typeShape(9, 'add9').frets).toEqual([null, 0, 2, 4, 2, 0]);
  });
  it('没有的后缀报错', () => {
    expect(() => typeShape(0, 'xyz')).toThrow();
  });
});

describe('powerChords', () => {
  it('C5：第 5 弦 3 品的在前，第 6 弦 8 品的在后', () => {
    expect(powerChords(0).map((v) => v.frets)).toEqual([
      [null, 3, 5, 5, null, null],
      [8, 10, 10, null, null, null],
    ]);
  });
  it('E5：第 6 弦空弦的在前', () => {
    expect(powerChords(4).map((v) => v.frets)).toEqual([
      [0, 2, 2, null, null, null],
      [null, 7, 9, 9, null, null],
    ]);
  });
  it('12 个根音：只有根音和五音，都在指板上', () => {
    for (let pc = 0; pc < 12; pc++) {
      for (const v of powerChords(pc)) {
        expect(pcsOf(v)).toEqual(new Set([pc, (pc + 7) % 12]));
        expect(onBoard(v)).toBe(true);
      }
    }
  });
});
```

- [ ] **Step 2：跑测试，确认失败**

Run: `npx vitest run src/theory/chords.test.ts src/voicings/typeShapes.test.ts`
Expected: FAIL（`chordTypeOf`、`chordFormula`、`./typeShapes` 不存在）。

- [ ] **Step 3：实现**

`src/theory/chords.ts`：import 改成 `import { intervalLabel, prettyNote, tonicName, type Quality } from './notes';`（保留原有的其它 import）。`CHORD_TYPES` 里小三后面加一行：

```ts
  { suffix: '5', text: '5', minorish: false },
```

文件末尾加：

```ts
/** 按后缀找和弦类型；找不到说明调用方写错了 */
export function chordTypeOf(suffix: string): ChordType {
  const t = CHORD_TYPES.find((x) => x.suffix === suffix);
  if (!t) throw new Error(`没有和弦类型 ${suffix}`);
  return t;
}

/** 级数公式：sus4 → '1 4 5'，dim7 → '1 ♭3 ♭5 𝄫7' */
export function chordFormula(type: ChordType): string {
  const info = chordInfo(chordSymbolOf(0, type));
  return info ? info.intervals.map(intervalLabel).join(' ') : '';
}
```

`src/voicings/typeShapes.ts`：

```ts
import { lowestFret } from '../theory/intervals';
import type { Voicing } from './types';

/** 第 3 课用的 A 形：根音在第 5 弦，各类型相对根音品位的偏移（第 6 弦到第 1 弦，null = 不弹） */
const A_SHAPE: Record<string, readonly (number | null)[]> = {
  '': [null, 0, 2, 2, 2, 0],
  m: [null, 0, 2, 2, 1, 0],
  '5': [null, 0, 2, 2, null, null],
  '7': [null, 0, 2, 0, 2, 0],
  maj7: [null, 0, 2, 1, 2, 0],
  m7: [null, 0, 2, 0, 1, 0],
  sus2: [null, 0, 2, 2, 0, 0],
  sus4: [null, 0, 2, 2, 3, 0],
  add9: [null, 0, 2, 4, 2, 0],
  dim: [null, 0, 1, 2, 1, null],
  dim7: [null, 0, 1, 2, 1, 2],
  aug: [null, 0, 3, 2, 2, 1],
  m7b5: [null, 0, 1, 0, 1, null],
};

/** 某个根音、某种类型的 A 形按法。根音取第 5 弦上的最低品（0–11），最高到 15 品 */
export function typeShape(pc: number, suffix: string): Voicing {
  const offsets = A_SHAPE[suffix];
  if (!offsets) throw new Error(`没有 ${suffix} 的 A 形`);
  const root = lowestFret(pc, 1);
  return { frets: offsets.map((o) => (o === null ? null : root + o)), rootString: 1 };
}

/** 两个标准强力和弦：根音在第 6 弦、根音在第 5 弦，低把位的在前 */
export function powerChords(pc: number): Voicing[] {
  const e = lowestFret(pc, 0);
  const a = lowestFret(pc, 1);
  const onE: Voicing = { frets: [e, e + 2, e + 2, null, null, null], rootString: 0 };
  const onA: Voicing = { frets: [null, a, a + 2, a + 2, null, null], rootString: 1 };
  return e <= a ? [onE, onA] : [onA, onE];
}
```

- [ ] **Step 4：跑测试，确认通过**

Run: `npx vitest run src/theory/chords.test.ts src/voicings/typeShapes.test.ts`
Expected: PASS。

- [ ] **Step 5：全量检查、提交**

```bash
npx vitest run && npm run build && npx oxlint
git add src/theory/chords.ts src/theory/chords.test.ts src/voicings/typeShapes.ts src/voicings/typeShapes.test.ts
git commit -m "Add power chord type, chord formulas and A-shape templates

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

查和弦页这时已经多出「5」按钮（按法还是搜索出来的怪按法，Task 4 换掉）。

---

### Task 2：课程框架加「类型」控件

**Files:**
- Modify: `src/lessons/types.ts`、`src/pages/lesson/StepPanel.tsx`、`src/pages/LessonPage.tsx`、`src/lessons/lessons.test.ts`

**Interfaces:**
- Consumes: `chordTypeOf`（Task 1）。
- Produces: `Control` 多了 `'chordType'`；`StepState.chordType: string`（后缀）；`Step.types?: readonly string[]`。

- [ ] **Step 1：类型**

`src/lessons/types.ts`：

```ts
export type Control = 'play' | 'labelMode' | 'key' | 'quality' | 'shape' | 'degree' | 'chordType';

/** 讲解步骤里可调的控件状态；换步骤、换课时沿用。degree 是大调里的级数 0–6（I–vii°）；chordType 是和弦类型的后缀（'' 大三、'sus4'……） */
export type StepState = { tonicPc: number; quality: Quality; shape: CagedShape; degree: number; chordType: string };
```

`Step` 里 `controls` 下面加：

```ts
  /** 「类型」控件能选的和弦类型（后缀），按显示顺序 */
  types?: readonly string[];
```

注释「例如第 3 课第 3 步固定 G minor」改成「例如第 4 课第 3 步固定 G minor」（Task 3 顺延课号后 CAGED 是第 4 课）。

- [ ] **Step 2：LessonPage 初始状态**

`src/pages/LessonPage.tsx` 的 `useState<StepState>` 里 `degree: 0,` 后面加 `chordType: '',`。

- [ ] **Step 3：StepPanel 画控件**

`src/pages/lesson/StepPanel.tsx`：
- import 加 `import { chordTypeOf } from '../../theory/chords';`
- `const has = ...` 下面加：

```ts
  // 有类型切换时根音按类型拼（C♯m、D♭7），和查和弦页一致；否则按大小三
  const spelling: Quality = has('chordType') ? (chordTypeOf(state.chordType).minorish ? 'minor' : 'major') : state.quality;
```

- 根音下拉的 option 文字改成 `prettyNote(tonicName(pc, spelling))`。
- 根音下拉后面加：

```tsx
          {has('chordType') && (
            <Segmented
              label="和弦类型"
              options={(step.types ?? []).map((s) => ({ value: s, text: chordTypeOf(s).text }))}
              value={state.chordType}
              onChange={(chordType) => change({ chordType })}
            />
          )}
```

- [ ] **Step 4：测试的状态组合带上类型**

`src/lessons/lessons.test.ts`：
- import 加 `import { CHORD_TYPES } from '../theory/chords';`
- `CONTEXTS` 的循环里轮流取 13 种类型（不做全组合，免得测试变慢）：在循环外 `let n = 0;`，`CONTEXTS.push({ ..., chordType: CHORD_TYPES[n++ % CHORD_TYPES.length].suffix })`。
- `view()` 的默认 ctx 加 `chordType: ''`。

- [ ] **Step 5：检查、提交**

```bash
npx vitest run && npm run build && npx oxlint
git add src/lessons/types.ts src/pages/lesson/StepPanel.tsx src/pages/LessonPage.tsx src/lessons/lessons.test.ts
git commit -m "Lessons: add a chord type control to lesson steps

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3：第 3 课，原第 3–6 课顺延，进度迁移

**Files:**
- Create: `src/lessons/03-chord-types.ts`
- Rename: `src/lessons/03-caged.ts` → `04-caged.ts`，`04-diatonic.ts` → `05-diatonic.ts`，`05-progressions.ts` → `06-progressions.ts`，`06-scale-boxes.ts` → `07-scale-boxes.ts`
- Modify: `src/lessons/index.ts`、`src/lessons/lessons.test.ts`、`src/store/progress.ts`、`src/store/progress.test.ts`、`src/voicings/caged.ts`（注释）、`src/theory/progressions.ts`（注释）

**Interfaces:**
- Consumes: Task 1、2 的全部。
- Produces: `lesson3`（id 3）；`lesson4`–`lesson7`；`STORAGE_KEY = 'guitar-lab:v2'`、`LEGACY_KEY = 'guitar-lab:v1'`。

- [ ] **Step 1：改名、改 id**

```bash
cd ~/guitar-lab/src/lessons
git mv 06-scale-boxes.ts 07-scale-boxes.ts
git mv 05-progressions.ts 06-progressions.ts
git mv 04-diatonic.ts 05-diatonic.ts
git mv 03-caged.ts 04-caged.ts
cd ~/guitar-lab && python3 - <<'EOF'
import pathlib
for old, new, f in [(6, 7, '07-scale-boxes'), (5, 6, '06-progressions'), (4, 5, '05-diatonic'), (3, 4, '04-caged')]:
    p = pathlib.Path(f'src/lessons/{f}.ts'); s = p.read_text()
    a = f'export const lesson{old}: Lesson = {{\n  id: {old},'
    assert s.count(a) == 1, f
    p.write_text(s.replace(a, f'export const lesson{new}: Lesson = {{\n  id: {new},'))
EOF
```

`src/voicings/caged.ts` 注释里「第 6 课」改「第 7 课」；`src/theory/progressions.ts` 注释里「第 5 课」改「第 6 课」。

- [ ] **Step 2：写第 3 课**

`src/lessons/03-chord-types.ts`：

```ts
import { choiceFrom } from '../exercises/round';
import { pick, randInt, type Rng } from '../exercises/random';
import type { ChoiceQuestion } from '../exercises/types';
import { voicingMarks } from '../marks';
import { CHORD_TYPES, chordFormula, chordSymbolOf, chordTypeOf, prettyChord, type ChordType } from '../theory/chords';
import type { FretRange } from '../theory/fretboard';
import { prettyNote } from '../theory/notes';
import { typeShape } from '../voicings/typeShapes';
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
    caption: `${c.name} = ${c.notes} · ${c.formula}`,
  };
}

/** 进入这一步时类型设为 types 的第一种 */
function typeStep(title: string, types: string[], text: string, init: Partial<StepState> = {}): Step {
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

const optionText = (t: ChordType) => `${t.text}（${chordFormula(t)}）`;

function formulaQuestion(rng: Rng): ChoiceQuestion {
  const type = pick(rng, CHORD_TYPES);
  const c = chordParts(randInt(rng, 0, 11), type);
  const { options, answer } = choiceFrom(rng, c.formula, CONFUSABLE[type.suffix].map((s) => chordFormula(chordTypeOf(s))));
  return {
    kind: 'choice',
    prompt: `${c.name} 由哪几个级数组成？`,
    options,
    answer,
    explain: `${c.name} = ${c.notes}，级数是 ${c.formula}。`,
  };
}

function listenQuestion(rng: Rng): ChoiceQuestion {
  const type = chordTypeOf(pick(rng, LISTEN_TYPES));
  const pc = randInt(rng, 0, 11);
  const c = chordParts(pc, type);
  const { options, answer } = choiceFrom(rng, optionText(type), LISTEN_TYPES.map((s) => optionText(chordTypeOf(s))));
  return {
    kind: 'choice',
    prompt: '▶ 听一个和弦，它是哪种？',
    options,
    answer,
    progression: [typeShape(pc, type.suffix)],
    explain: `答案是 ${optionText(type)}：刚才弹的是 ${c.name} = ${c.notes}。`,
  };
}

export const lesson3: Lesson = {
  id: 3,
  title: '和弦类型',
  summary: '字母是根音，后面的记号说明在 1 3 5 上去掉、换掉或加上了什么',
  steps: [
    typeStep('读和弦名', ['', 'm'], `
      和弦名分两部分：**字母是根音**，后面的记号是 **类型**。Cm7 = 根音 C + 类型 m7；F♯sus4 = 根音 F♯ + 类型 sus4。

      什么都不写是 **大三和弦 1 3 5**，写 m 是 **小三和弦 1 ♭3 5**，就是第 2 课的两种。其余的记号，都是在 1 3 5 上 **去掉、换掉或加上** 一个音。

      这一课的指板都用同一个 **A 形**：根音在第 5 弦，换类型时只有一两根弦上的点在动。切换「大三 / 小三」，看第 2 弦的点挪一品。
    `, { tonicPc: 0 }),
    typeStep('5：强力和弦', ['', '5'], `
      **5** 叫强力和弦（power chord）：只有 **1 和 5**，常常再叠一个高八度的 1。

      它没有三音，所以 **不分大小**，C5 当 C 用、当 Cm 用都行。少了三音，开了失真也不会糊成一团，所以摇滚里到处都是。

      切换「大三 / 5」：第 2、1 弦不弹了，剩下 1 5 1。平时更常按的是只弹两三根弦、根音在第 6 弦或第 5 弦的那种，查和弦页选「5」能看到。
    `),
    typeStep('sus：换掉三音', ['', 'sus2', 'sus4'], `
      sus 是 suspended（悬挂）：把三音 **换成 2 或 4**。

      **sus2 = 1 2 5**，**sus4 = 1 4 5**。没有三音，所以也不分大小；听起来像话没说完，常常接回大三和弦（Dsus4 → D）。

      切换三种：只有第 2 弦的点在动。三音往下挪两品是 2，往上挪一品是 4。
    `),
    typeStep('七和弦：再叠一个三度', ['', '7', 'maj7', 'm7'], `
      在三和弦上 **再叠一个三度**，就是四个音的七和弦。最常见的三种：

      **7 = 1 3 5 ♭7**（属七和弦）。和弦名里只写一个 7，指的就是 **♭7**；
      **maj7 = 1 3 5 7**（大七和弦），写出 maj 才是大七度；
      **m7 = 1 ♭3 5 ♭7**（小七和弦），m 管三音，7 管七音。

      切换看看：大三 → 7，第 3 弦的点往下挪两品（高八度的根音换成 ♭7）；maj7 只挪一品。
    `),
    typeStep('add9：加一个音', ['', 'add9', 'sus2'], `
      **add9 = 1 3 5 9**：在大三和弦上 **加** 一个 9。9 就是高一个八度的 2。

      和 sus2 比一比：sus2 是把 3 **换成** 2，没有三音；add9 **三音还在**，再加上 9，所以还是明确的大和弦，只是更亮、更开阔。

      切换「大三 / add9」：第 3 弦的点往上挪两品，高八度的根音换成 9。
    `),
    typeStep('改五音：aug、dim、m7♭5、dim7', ['', 'aug', 'm', 'dim', 'm7b5', 'dim7'], `
      最后几种动的是 **五音**：

      **aug = 1 3 ♯5**（增三和弦）：大三和弦的五音升半音；
      **dim = 1 ♭3 ♭5**（减三和弦）：小三和弦的五音降半音，大调的 vii° 就是它；
      **m7♭5 = 1 ♭3 ♭5 ♭7**（半减七，也写 ø7）：减三和弦加 ♭7，大调 vii 级的七和弦；
      **dim7 = 1 ♭3 ♭5 𝄫7**（减七）：𝄫7 和 6 是同一个音，四个音之间都隔小三度。

      这几种听起来紧张、不稳定，一般一闪而过，常用来过渡。
    `),
  ],
  exercise: {
    kind: 'quiz',
    intro: '一轮 5 题：第 1、3、5 题看和弦名选级数，第 2、4 题听一个和弦选类型（只考大三、小三、5、sus2、sus4、7、maj7、m7）。答对 4 题过关。',
    makeQuestion: (rng, index) => (index % 2 === 1 ? listenQuestion(rng) : formulaQuestion(rng)),
  },
};
```

- [ ] **Step 3：登记课程**

`src/lessons/index.ts` 改成：

```ts
import { lesson0 } from './00-fretboard-map';
import { lesson1 } from './01-intervals';
import { lesson2 } from './02-triads';
import { lesson3 } from './03-chord-types';
import { lesson4 } from './04-caged';
import { lesson5 } from './05-diatonic';
import { lesson6 } from './06-progressions';
import { lesson7 } from './07-scale-boxes';
import type { Lesson } from './types';

/** 按课程顺序排列，id 就是下标 */
export const LESSONS: Lesson[] = [lesson0, lesson1, lesson2, lesson3, lesson4, lesson5, lesson6, lesson7];
```

- [ ] **Step 4：原第 3–6 课的测试改课号**

```bash
cd ~/guitar-lab && python3 - <<'EOF'
import pathlib, re
p = pathlib.Path('src/lessons/lessons.test.ts'); s = p.read_text()
cut = s.index("describe('第 3 课 CAGED'")
head, tail = s[:cut], s[cut:]
for n in (6, 5, 4, 3):
    tail = re.sub(rf'\bview\({n},', f'view({n + 1},', tail)
    tail = re.sub(rf'\bquestion\({n},', f'question({n + 1},', tail)
    tail = tail.replace(f'LESSONS[{n}]', f'LESSONS[{n + 1}]').replace(f'第 {n} 课', f'第 {n + 1} 课')
p.write_text(head + tail)
EOF
grep -n "describe('第" src/lessons/lessons.test.ts
```

Expected：describe 依次是第 0、1、2、4、5、6、7 课。

- [ ] **Step 5：第 3 课的测试**

`src/lessons/lessons.test.ts`：import 加 `chordInfo`（`../theory/chords`）、`intervalLabel`（`../theory/notes`）；在 `describe('第 4 课 CAGED'` 前面插入：

```ts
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
    expect(v.caption).toBe('C = C E G · 1 3 5');
  });
  it('根音拼法跟着类型：C♯m、E♭sus4', () => {
    expect(view(3, 0, { tonicPc: 1, chordType: 'm' }).caption).toBe('C♯m = C♯ E G♯ · 1 ♭3 5');
    expect(view(3, 2, { tonicPc: 3, chordType: 'sus4' }).caption).toBe('E♭sus4 = E♭ A♭ B♭ · 1 4 5');
  });
  it('点按弦编号：大三 → sus4 只动第 2 弦，→ 7 只动第 3 弦，→ 5 去掉第 2、1 弦', () => {
    const moved = (a: string, b: string) => {
      const x = view(3, 0, { tonicPc: 0, chordType: a }).marks;
      const y = view(3, 0, { tonicPc: 0, chordType: b }).marks;
      return x.filter((m) => y.find((n) => n.id === m.id)?.pos.fret !== m.pos.fret).map((m) => m.id);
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
      const m = /^(.+) 由哪几个级数组成？$/.exec(q.prompt);
      expect(m).not.toBeNull();
      const info = chordInfo(plain(m![1]));
      expect(q.options[q.answer]).toBe(info?.intervals.map(intervalLabel).join(' '));
      expect(q.progression).toBeUndefined();
    }
  });
  it('练习：第 2、4 题听一个和弦，只考 8 种常见类型', () => {
    const allowed = new Set(['大三', '小三', '5', 'sus2', 'sus4', '7', 'maj7', 'm7']);
    for (let seed = 1; seed <= 100; seed++) {
      const q = question(3, seed, 1);
      if (q.kind !== 'choice') throw new Error('第 3 课应该是四选一');
      expect(q.progression).toHaveLength(1);
      expect(q.options.every((o) => allowed.has(o.split('（')[0]))).toBe(true);
    }
  });
});
```

（`question`、`plain` 定义在文件后面，但只在 `it` 回调里用，运行时已经定义好。）

- [ ] **Step 6：进度迁移，先写测试**

`src/store/progress.test.ts`：import 加 `LEGACY_KEY`；「progress store」里加：

```ts
  it('存储键是 v2', () => {
    expect(STORAGE_KEY).toBe('guitar-lab:v2');
    expect(LEGACY_KEY).toBe('guitar-lab:v1');
  });
  it('只有旧键时读旧进度，第 3 课及以后的课号加 1（中间插了「和弦类型」）', () => {
    const s = memoryStorage({ [LEGACY_KEY]: JSON.stringify({ ...DEFAULT_PROGRESS, completedLessons: [0, 2, 3, 6] }) });
    expect(loadProgress(s).completedLessons).toEqual([0, 2, 4, 7]);
  });
  it('新键在的时候不看旧键', () => {
    const s = memoryStorage({
      [STORAGE_KEY]: JSON.stringify({ ...DEFAULT_PROGRESS, completedLessons: [3] }),
      [LEGACY_KEY]: JSON.stringify({ ...DEFAULT_PROGRESS, completedLessons: [0, 1] }),
    });
    expect(loadProgress(s).completedLessons).toEqual([3]);
  });
  it('保存只写新键', () => {
    const s = memoryStorage();
    saveProgress(DEFAULT_PROGRESS, s);
    expect(Object.keys(s.data)).toEqual([STORAGE_KEY]);
  });
```

Run: `npx vitest run src/store/progress.test.ts` → FAIL（没有 `LEGACY_KEY`）。

- [ ] **Step 7：实现迁移**

`src/store/progress.ts`：

```ts
export const STORAGE_KEY = 'guitar-lab:v2';
/** 加第 3 课「和弦类型」之前的存储键：那时的第 3–6 课现在是第 4–7 课 */
export const LEGACY_KEY = 'guitar-lab:v1';
const fromLegacy = (ids: number[]) => ids.map((id) => (id >= 3 ? id + 1 : id));
```

`loadProgress` 的读取部分改成：

```ts
    const raw = storage?.getItem(STORAGE_KEY);
    const legacy = raw ? null : storage?.getItem(LEGACY_KEY);
    const text = raw || legacy;
    if (!text) return structuredClone(DEFAULT_PROGRESS);
    const p = JSON.parse(text) as Partial<Progress>;
    const ids = Array.isArray(p.completedLessons) ? p.completedLessons : [];
    return {
      completedLessons: legacy ? fromLegacy(ids) : ids,
      bestScores: { findNote: { ...(p.bestScores?.findNote ?? {}) } },
      settings: { ...DEFAULT_PROGRESS.settings, ...(p.settings ?? {}) },
    };
```

Run: `npx vitest run src/store/progress.test.ts` → PASS。

- [ ] **Step 8：浏览器检查**

`npm run dev` 已在跑（http://localhost:5173）。
- `#/learn/3`：标题「和弦类型」，6 步 + 练习；第 1 步根音 C、类型「大三」，指板 x35553，说明行 `C = C E G · 1 3 5`；切小三第 2 弦的点滑一品；▶ 播放能扫弦。
- 第 3 步切 sus2 / sus4 只有第 2 弦的点动；根音换 E♭，下拉里显示 E♭；第 1 步切小三后根音下拉显示 C♯ 这类拼法（选 pc 1 时）。
- 第 6 步 6 个类型按钮放得下（电脑和手机宽度），切 dim7 看到 𝄫7。
- 练习：第 1 题是公式题；第 2 题「▶ 听一下」能出声；答完 5 题能过关，目录里第 3 课打 ✓。
- 目录：8 课，第 4 课是 CAGED，`#/learn/7` 是音阶指型；原来的 ✓ 跟着挪（在控制台把 `guitar-lab:v2` 删掉、`guitar-lab:v1` 写 `{"completedLessons":[3],...}`，刷新后第 4 课打 ✓）。
- 手机宽度（375）没有横向溢出；控制台没有报错。

- [ ] **Step 9：检查、提交**

```bash
npx vitest run && npm run build && npx oxlint
git add -A src
git commit -m "Add lesson 3: chord types; move later lessons to 4–7

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4：查和弦页的强力和弦按法

**Files:**
- Modify: `src/pages/ChordToolPage.tsx`

**Interfaces:**
- Consumes: `powerChords`（Task 1）。

- [ ] **Step 1：实现**

import 加 `import { powerChords } from '../voicings/typeShapes';`，按法改成：

```ts
  // 搜索给强力和弦的是 x3x013 这类怪按法，换成两个标准按法
  const voicings = useMemo(
    () => (type.suffix === '5' ? powerChords(rootPc) : searchVoicings(symbol)),
    [type.suffix, rootPc, symbol],
  );
```

- [ ] **Step 2：浏览器检查**

`#/tools/chord`：类型一排 13 个，「5」在小三后面；选 C + 5：名字 `C5`，组成音 `C 1 · G 5`，两张卡片 `x355xx`（3 品）和 `8 10 10 x x x`（8 品），点卡片扫弦；选 E + 5，第一张是开放把位。手机宽度两排按钮正常换行。

- [ ] **Step 3：检查、提交**

```bash
npx vitest run && npm run build && npx oxlint
git add src/pages/ChordToolPage.tsx
git commit -m "Chord tool: show standard power chord shapes for 5

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 5：文档、重新发布、收尾

**Files:**
- Modify: `README.md`、`docs/superpowers/specs/2026-12-04-guitar-lab-design.md`

- [ ] **Step 1：README**

课程列表改成第 0–7 课，第 3 课是「和弦类型」，CAGED、调内和弦、和弦进行、音阶指型是第 4–7 课。

- [ ] **Step 2：总设计文档**

`docs/superpowers/specs/2026-12-04-guitar-lab-design.md`：
1. 状态行加「计划 5（第 3 课和弦类型）」。
2. 「## 6. 课程」课程表：加第 3 课一行（内容：字母是根音、后面是类型；5、sus、7、add9、改五音，13 种类型共用 A 形；练习：第 1、3、5 题看和弦名选级数，第 2、4 题听辨 8 种常见类型），原 3–6 行改成 4–7；`init` 注释里的「第 3 课」改「第 4 课」。
3. 「## 7. 练习题型」里的课号顺延（第 3 课 → 第 4 课，第 5 课 → 第 6 课，第 6 课 → 第 7 课），加一句第 3 课的题型。
4. 5.2 里 `PATTERNS` 注释「第 5 课」改「第 6 课」；`CHORD_TYPES` 注释改成「查和弦页的 13 种类型」。
5. 「## 8. 工具页」查和弦的类型列表加「5」，说明选 5 时按法是两个标准强力和弦。
6. 「## 9. 数据与状态」存储键改成 `guitar-lab:v2`，写一句从 v1 迁移（课号 ≥ 3 加 1）。
7. 「## 12. 开发顺序」加一行：`| 9 | 第 3 课和弦类型（计划 5，设计见 docs/superpowers/specs/2026-12-04-chord-types-lesson-design.md） | 第 3 课能学完、练完，原进度不丢，重新发布 |`。

改完 `grep -n "第 [0-9] 课" docs/superpowers/specs/2026-12-04-guitar-lab-design.md` 逐条看一遍课号。

- [ ] **Step 3：打包、检查 dist**

```bash
cd ~/guitar-lab && rm -rf dist && npx vitest run && npm run build && npx oxlint && find dist -type f | sort
grep -o 'https\?://[a-zA-Z0-9./_-]*' dist/assets/index-*.js | sort -u
```

Expected：17 个文件；网址列表和计划 4 发布时一样。

- [ ] **Step 4：重新发布到同一个 artifact**

`mcp__claude-artifacts__publish_files`：`slug: "dde4ebae-53db-4aaf-9863-3881d2ee8d2f"`，`base_version` 先用 `get_artifact` 取，`mode: "replace"`，`files` 是 dist 里全部 17 个文件。发布后请用户打开第 3 课看看。

- [ ] **Step 5：提交、收尾**

```bash
git add -A
git commit -m "Update README and design doc for the chord types lesson

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

然后用 superpowers:finishing-a-development-branch 问用户怎么合并。

---

## 完成标准

- 测试全部通过，`npm run build` 成功，`npx oxlint` 没有输出。
- 第 3 课 6 步 + 练习能用，原第 3–6 课在第 4–7 课，原来的完成标记跟着挪。
- 查和弦页有「5」，按法是标准强力和弦。
- artifact 已更新。
