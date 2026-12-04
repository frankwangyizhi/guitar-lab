# Guitar Lab 计划 1：地基（乐理核心 + 指板 + 发声 + 查和弦）Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 搭好 Guitar Lab 项目，做出能标音、能发声的指板组件和「查和弦」工具页：输入任意和弦，看到组成音、全琴颈的按法，点一下就能听到扫弦。

**Architecture:** Vite + React + TypeScript 单页应用。`theory/`（音高与拼写）和 `voicings/`（按法搜索）是纯函数，用 Vitest 测；`marks/` 把乐理结果转成指板标记点；`components/Fretboard` 是只管画和点击的 SVG 组件；`audio/` 用 Tone.js 的 PluckSynth 一根弦一个合成器。课程入口在这一阶段先挂一个「指板练习场」临时页面，计划 2 换成真正的课程。

**Tech Stack:** Vite 8、React 19、TypeScript 7、react-router 7（HashRouter）、tonal 6、Tone.js 15、Vitest 5、oxlint。

**设计文档：** `docs/superpowers/specs/2026-12-04-guitar-lab-design.md`。本计划对应其中「开发顺序」的第 1–2 步。计划 2（课程框架 + 第 0–3 课 + CAGED）和计划 3（查调 + 进行播放器 + 第 4–6 课 + 手机适配 + 发布）在本计划完成后再写。

## Global Constraints

- 项目目录：`~/guitar-lab`。本机 Node 是 22.19，所以 react-router 固定用 7.x（v8 要求 Node ≥ 22.22）。
- 依赖版本：`react ^19.3.1`、`vite ^8.4`、`@vitejs/plugin-react ^6.3`、`typescript ~7.0.2`、`tonal ^6.19.1`、`tone ^15.1.22`、`react-router ^7.18.7`、`vitest ^5.1.2`。不引其他运行时依赖，不引 Tailwind。
- TypeScript 配置沿用 create-vite 模板：开着 `verbatimModuleSyntax`（只作类型用的 import 必须写 `import type` 或 `type` 修饰），开着 `erasableSyntaxOnly`（不能用 `enum`、`namespace`、构造函数参数属性），开着 `noUnusedLocals` / `noUnusedParameters`。
- **弦的编号：`string` 取 0–5，0 = 第 6 弦（低音 E），5 = 第 1 弦（高音 E）。** 指板图上高音 E 画在最上面。
- 标准调弦，空弦 MIDI `[40, 45, 50, 55, 59, 64]`；品取 0–15，0 为空弦。
- 音名拼写一律来自 tonal（Gm 是 B♭ 不是 A♯）；显示到界面上之前一律经过 `prettyNote()`（`Bb` → `B♭`）。
- 界面文字用中文，乐理术语保留英文写法（G minor、CAGED、I–IV–V）。
- 样式：普通 CSS + CSS 变量，每个组件一个 CSS 文件。
- Vite `base: './'`，路由用 `HashRouter`（以后作为静态文件发布不需要服务器改写路径）。
- 依赖方向：`pages → marks → components + theory + voicings`。`theory/`、`voicings/` 里不 import React，也不 import `components/`。`components/` 只能从 `theory/`、`voicings/` 引类型。
- 每个任务结束提交一次 git，提交信息结尾加一行：`Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`。

## File Structure

```
guitar-lab/
├── .claude/launch.json             浏览器预览用的开发服务器配置
├── README.md                       怎么运行
├── index.html
├── vite.config.ts                  base './'、Vitest 配置
└── src/
    ├── main.tsx                    挂载 HashRouter + ProgressProvider
    ├── App.tsx                     顶部导航 + 路由
    ├── index.css                   全站颜色变量和基础样式
    ├── theory/
    │   ├── fretboard.ts            FretPos/FretRange 类型、noteAt、positionsOf
    │   ├── notes.ts                pcOf、prettyNote、spellPc、intervalLabel、degreeLabel
    │   ├── chords.ts               chordInfo
    │   └── scales.ts               scaleNotes
    ├── voicings/
    │   ├── types.ts                Voicing、CagedShape
    │   ├── search.ts               searchVoicings、fingering、scoreVoicing
    │   └── range.ts                voicingStartFret、voicingRange
    ├── audio/
    │   ├── schedule.ts             strumEvents（纯函数，可测）
    │   └── engine.ts               initAudio、playNote、strum、stop（Tone.js）
    ├── store/
    │   ├── progress.ts             Progress 类型、loadProgress、saveProgress
    │   ├── progressContext.ts      React context 对象
    │   ├── ProgressProvider.tsx    Provider 组件
    │   └── useProgress.ts          读写进度的 hook
    ├── components/
    │   ├── Fretboard/
    │   │   ├── geometry.ts         坐标计算（纯函数，可测）
    │   │   ├── Fretboard.tsx       SVG 指板，Mark/MarkRole 类型
    │   │   └── Fretboard.css
    │   └── LabelModeToggle/        音名 / 级数切换
    ├── marks/index.ts              voicingMarks、chordToneMarks、noteSetMarks、roleOfInterval
    └── pages/
        ├── PlaygroundPage.tsx      临时「指板练习场」（计划 2 替换）
        └── ChordToolPage.tsx       查和弦
```

---

### Task 1: 搭项目 + 指板音高计算

**Files:**
- Create（脚手架生成后合并进项目根目录）：`package.json`、`index.html`、`vite.config.ts`、`tsconfig*.json`、`.gitignore`、`.oxlintrc.json`、`public/favicon.svg`、`src/main.tsx`、`src/App.tsx`、`src/index.css`
- Create：`README.md`、`src/theory/fretboard.ts`
- Test：`src/theory/fretboard.test.ts`

**Interfaces:**
- Consumes：无
- Produces：
  - `type FretPos = { string: number; fret: number }`
  - `type FretRange = [number, number]`
  - `STRING_COUNT = 6`、`MAX_FRET = 15`、`OPEN_MIDI = [40, 45, 50, 55, 59, 64]`
  - `noteAt(pos: FretPos): { midi: number; pc: number }`
  - `positionsOf(pc: number, fretRange?: FretRange): FretPos[]`（默认 `[0, 15]`）

- [ ] **Step 1: 用 create-vite 生成模板，合并到项目根目录**

`~/guitar-lab` 里已经有 `docs/` 和 `.git`，不能直接在根目录生成，所以先生成到子目录再搬上来：

```bash
cd ~/guitar-lab
npm create vite@latest scaffold-tmp -- --template react-ts --no-interactive
rsync -a scaffold-tmp/ ./
rm -rf scaffold-tmp
rm -rf src/App.css src/assets public/icons.svg
npm pkg set name=guitar-lab scripts.test="vitest run"
```

Expected：根目录出现 `package.json`、`src/`、`public/favicon.svg` 等；`docs/` 原样保留。

- [ ] **Step 2: 安装依赖**

```bash
cd ~/guitar-lab
npm install
npm install tonal@^6.19.1 tone@^15.1.22 react-router@^7.18.7
npm install -D vitest@^5.1.2
```

Expected：`package.json` 的 dependencies 里有 `tonal`、`tone`、`react-router`（7.x），devDependencies 里有 `vitest`。

- [ ] **Step 3: 改配置和入口文件**

`vite.config.ts` 整个替换为：

```ts
/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    // Tone.js 本身就有 ~400 kB，单页应用不拆包
    chunkSizeWarningLimit: 1000,
  },
  test: {
    include: ['src/**/*.test.ts'],
  },
})
```

`index.html` 整个替换为：

```html
<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="./favicon.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Guitar Lab</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

`src/App.tsx` 整个替换为（Task 7 会再替换）：

```tsx
export function App() {
  return <h1>Guitar Lab</h1>;
}
```

`src/main.tsx` 整个替换为（Task 7 会再替换）：

```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
```

`README.md` 整个替换为：

````markdown
# Guitar Lab

一个可互动的吉他乐理学习网页：在指板上看和弦、音程、音阶，能听到声音。

## 运行

```bash
npm install      # 第一次
npm run dev      # 开发，浏览器打开 http://localhost:5173
npm test         # 跑单元测试
npm run build    # 打包到 dist/
```

设计文档：`docs/superpowers/specs/2026-12-04-guitar-lab-design.md`
````

- [ ] **Step 4: 确认能打包**

Run：`cd ~/guitar-lab && npm run build`
Expected：最后一行是 `✓ built in …`，没有 TypeScript 报错。

- [ ] **Step 5: 写失败的测试**

`src/theory/fretboard.test.ts`：

```ts
import { describe, expect, it } from 'vitest';
import { noteAt, positionsOf } from './fretboard';

describe('fretboard', () => {
  it('第 6 弦 3 品是 G', () => {
    expect(noteAt({ string: 0, fret: 3 })).toEqual({ midi: 43, pc: 7 });
  });
  it('第 1 弦空弦是高音 E（MIDI 64）', () => {
    expect(noteAt({ string: 5, fret: 0 })).toEqual({ midi: 64, pc: 4 });
  });
  it('0–12 品里 C 有 6 个位置（每根弦 1 个）', () => {
    const ps = positionsOf(0, [0, 12]);
    expect(ps).toHaveLength(6);
    expect(new Set(ps.map((p) => p.string)).size).toBe(6);
  });
  it('0–12 品里 E 有 8 个位置（两根 E 弦各 2 个）', () => {
    expect(positionsOf(4, [0, 12])).toHaveLength(8);
  });
  it('默认范围是 0–15 品', () => {
    expect(positionsOf(0).every((p) => p.fret >= 0 && p.fret <= 15)).toBe(true);
  });
});
```

- [ ] **Step 6: 运行，确认失败**

Run：`cd ~/guitar-lab && npx vitest run src/theory/fretboard.test.ts`
Expected：FAIL，原因是找不到 `./fretboard` 模块。

- [ ] **Step 7: 实现**

`src/theory/fretboard.ts`：

```ts
export type FretPos = { string: number; fret: number };
/** 指板显示范围 [起始品, 结束品]，起始品为 0 时画琴枕 */
export type FretRange = [number, number];

/** 弦编号 0 = 第 6 弦（低音 E），5 = 第 1 弦（高音 E） */
export const STRING_COUNT = 6;
export const MAX_FRET = 15;
/** 标准调弦 EADGBE 的空弦 MIDI 音高，按弦编号 0–5 */
export const OPEN_MIDI = [40, 45, 50, 55, 59, 64] as const;

export function noteAt(pos: FretPos): { midi: number; pc: number } {
  const midi = OPEN_MIDI[pos.string] + pos.fret;
  return { midi, pc: midi % 12 };
}

export function positionsOf(
  pc: number,
  fretRange: FretRange = [0, MAX_FRET],
): FretPos[] {
  const out: FretPos[] = [];
  for (let string = 0; string < STRING_COUNT; string++) {
    for (let fret = fretRange[0]; fret <= fretRange[1]; fret++) {
      if (noteAt({ string, fret }).pc === pc) out.push({ string, fret });
    }
  }
  return out;
}
```

- [ ] **Step 8: 运行，确认通过**

Run：`cd ~/guitar-lab && npx vitest run src/theory/fretboard.test.ts`
Expected：5 个测试全部 PASS。

- [ ] **Step 9: 提交**

```bash
cd ~/guitar-lab
git add -A
git commit -m "Scaffold Vite React app and add fretboard pitch math

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 2: 音名、和弦、音阶

**Files:**
- Create：`src/theory/notes.ts`、`src/theory/chords.ts`、`src/theory/scales.ts`
- Test：`src/theory/notes.test.ts`、`src/theory/chords.test.ts`、`src/theory/scales.test.ts`

**Interfaces:**
- Consumes：tonal 的 `Note`、`Interval`、`Chord`、`Scale`
- Produces：
  - `pcOf(note: string): number | null`
  - `prettyNote(name: string): string`
  - `spellPc(pc: number, preferFlats?: boolean): string`
  - `intervalLabel(ivl: string): string`（`'3m'` → `'♭3'`，`'8P'` → `'1'`）
  - `degreeLabel(notePc: number, rootPc: number): string`
  - `type ChordInfo = { symbol: string; tonic: string; notes: string[]; intervals: string[]; bass?: string }`
  - `chordInfo(symbol: string): ChordInfo | null`。斜杠和弦的 `notes` / `intervals` 是原和弦（G/B 的 notes 是 `['G','B','D']`），低音单独放在 `bass`。
  - `type ScaleType = 'major' | 'minor' | 'major pentatonic' | 'minor pentatonic'`
  - `scaleNotes(tonic: string, type: ScaleType): string[]`

背景：tonal 直接解析斜杠和弦时会把音重新排序（`Chord.get('G/B').notes` 是 `['B','D','G']`，音程变成 `['3M','5P','8P']`），所以 `chordInfo` 遇到斜杠和弦要用 `Chord.getChord(type, tonic)` 重新取原和弦。`Chord.get` 不认首尾空格，要先 `trim()`。

- [ ] **Step 1: 写失败的测试**

`src/theory/notes.test.ts`：

```ts
import { describe, expect, it } from 'vitest';
import { degreeLabel, intervalLabel, pcOf, prettyNote, spellPc } from './notes';

describe('notes', () => {
  it('pcOf', () => {
    expect(pcOf('Bb')).toBe(10);
    expect(pcOf('A#')).toBe(10);
    expect(pcOf('Cb')).toBe(11);
    expect(pcOf('H')).toBeNull();
  });
  it('prettyNote', () => {
    expect(prettyNote('Bb')).toBe('B♭');
    expect(prettyNote('F#')).toBe('F♯');
    expect(prettyNote('B')).toBe('B');
    expect(prettyNote('Bbb')).toBe('B𝄫');
  });
  it('spellPc', () => {
    expect(spellPc(10)).toBe('A#');
    expect(spellPc(10, true)).toBe('Bb');
  });
  it('intervalLabel', () => {
    expect(['1P', '3m', '5P', '3M', '5d', '5A', '7m', '7M', '7d', '9M', '4P', '8P'].map(intervalLabel))
      .toEqual(['1', '♭3', '5', '3', '♭5', '♯5', '♭7', '7', '𝄫7', '9', '4', '1']);
  });
  it('degreeLabel', () => {
    expect(degreeLabel(10, 7)).toBe('♭3'); // B♭ 相对 G
    expect(degreeLabel(2, 7)).toBe('5'); // D 相对 G
    expect(degreeLabel(7, 7)).toBe('1');
  });
});
```

`src/theory/chords.test.ts`：

```ts
import { describe, expect, it } from 'vitest';
import { chordInfo } from './chords';

describe('chordInfo', () => {
  it('Gm = G B♭ D', () => {
    expect(chordInfo('Gm')).toEqual({
      symbol: 'Gm', tonic: 'G', notes: ['G', 'Bb', 'D'], intervals: ['1P', '3m', '5P'],
    });
  });
  it('容忍小写和首尾空格', () => {
    expect(chordInfo('  gm ')?.notes).toEqual(['G', 'Bb', 'D']);
  });
  it('斜杠和弦：notes 是原和弦，bass 单独给出', () => {
    expect(chordInfo('G/B')).toEqual({
      symbol: 'G/B', tonic: 'G', notes: ['G', 'B', 'D'], intervals: ['1P', '3M', '5P'], bass: 'B',
    });
  });
  it('七和弦', () => {
    expect(chordInfo('F#m7b5')?.notes).toEqual(['F#', 'A', 'C', 'E']);
  });
  it('认不出返回 null', () => {
    expect(chordInfo('xyz')).toBeNull();
    expect(chordInfo('')).toBeNull();
  });
});
```

`src/theory/scales.test.ts`：

```ts
import { describe, expect, it } from 'vitest';
import { scaleNotes } from './scales';

describe('scaleNotes', () => {
  it('G 大调五声', () => {
    expect(scaleNotes('G', 'major pentatonic')).toEqual(['G', 'A', 'B', 'D', 'E']);
  });
  it('F 大调用降号拼写', () => {
    expect(scaleNotes('F', 'major')).toEqual(['F', 'G', 'A', 'Bb', 'C', 'D', 'E']);
  });
});
```

- [ ] **Step 2: 运行，确认失败**

Run：`cd ~/guitar-lab && npx vitest run src/theory`
Expected：`notes`、`chords`、`scales` 三个测试文件 FAIL（找不到模块），`fretboard.test.ts` 仍然 PASS。

- [ ] **Step 3: 实现**

`src/theory/notes.ts`：

```ts
import { Interval, Note } from 'tonal';

/** 音名 → pitch class（0–11）；无法识别返回 null */
export function pcOf(note: string): number | null {
  const chroma = Note.chroma(note);
  return typeof chroma === 'number' && !Number.isNaN(chroma) ? chroma : null;
}

/** 'Bb' → 'B♭'，'F#' → 'F♯'，用于界面显示 */
export function prettyNote(name: string): string {
  return name.replace(/##/g, '𝄪').replace(/#/g, '♯').replace(/bb$/, '𝄫').replace(/(?<=^[A-G])b/, '♭');
}

const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

/** 没有上下文时的默认拼写 */
export function spellPc(pc: number, preferFlats = false): string {
  return (preferFlats ? FLAT_NAMES : SHARP_NAMES)[((pc % 12) + 12) % 12];
}

/** tonal 音程名 → 级数标签：'3m' → '♭3'，'5A' → '♯5'，'7d' → '𝄫7'，'9M' → '9' */
export function intervalLabel(ivl: string): string {
  const i = Interval.get(ivl);
  if (i.empty) return '?';
  const num = Math.abs(i.num) === 8 ? 1 : Math.abs(i.num);
  const acc = i.alt < 0 ? (i.alt === -2 ? '𝄫' : '♭') : i.alt > 0 ? '♯'.repeat(i.alt) : '';
  return `${acc}${num}`;
}

const DEGREE_BY_SEMITONE = ['1', '♭2', '2', '♭3', '3', '4', '♭5', '5', '♭6', '6', '♭7', '7'];

/** 没有和弦上下文时，按与根音的半音距离给级数 */
export function degreeLabel(notePc: number, rootPc: number): string {
  return DEGREE_BY_SEMITONE[(((notePc - rootPc) % 12) + 12) % 12];
}
```

`src/theory/chords.ts`：

```ts
import { Chord } from 'tonal';

export type ChordInfo = {
  symbol: string;
  tonic: string;
  /** 和弦本身的组成音（斜杠和弦也不含斜杠后的低音），从根音开始排 */
  notes: string[];
  /** 与 notes 一一对应的 tonal 音程名，如 ['1P','3m','5P'] */
  intervals: string[];
  /** 斜杠和弦的低音，如 G/B 的 'B' */
  bass?: string;
};

export function chordInfo(symbol: string): ChordInfo | null {
  const c = Chord.get(symbol.trim());
  if (c.empty || !c.tonic) return null;
  const base = c.bass ? Chord.getChord(c.type, c.tonic) : c;
  if (base.empty) return null;
  return {
    symbol: c.symbol,
    tonic: c.tonic,
    notes: base.notes,
    intervals: base.intervals,
    ...(c.bass ? { bass: c.bass } : {}),
  };
}
```

`src/theory/scales.ts`：

```ts
import { Scale } from 'tonal';

export type ScaleType = 'major' | 'minor' | 'major pentatonic' | 'minor pentatonic';

export function scaleNotes(tonic: string, type: ScaleType): string[] {
  return Scale.get(`${tonic} ${type}`).notes;
}
```

- [ ] **Step 4: 运行，确认通过**

Run：`cd ~/guitar-lab && npx vitest run src/theory`
Expected：4 个测试文件、17 个测试全部 PASS。

- [ ] **Step 5: 提交**

```bash
cd ~/guitar-lab
git add src/theory
git commit -m "Add note spelling, chord and scale helpers

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: 按法搜索

**Files:**
- Create：`src/voicings/types.ts`、`src/voicings/search.ts`、`src/voicings/range.ts`
- Test：`src/voicings/search.test.ts`、`src/voicings/range.test.ts`

**Interfaces:**
- Consumes：`chordInfo`、`noteAt`、`STRING_COUNT`、`pcOf`、`type FretRange`
- Produces：
  - `type CagedShape = 'C' | 'A' | 'G' | 'E' | 'D'`
  - `type Voicing = { frets: (number | null)[]; rootString: number; shape?: CagedShape; barre?: { fret: number; fromString: number; toString: number } }`
  - `searchVoicings(symbol: string): Voicing[]`：认不出返回 `[]`；每个起始品只留最好的一个，按起始品从低到高，最多 12 个
  - `fingering(frets): { fingers: number; barre?: Voicing['barre'] } | null`：超过 4 根手指返回 null
  - `scoreVoicing(frets, fingers: number, hasBarre: boolean): number`
  - `voicingStartFret(v: Voicing): number`：最低按弦品，全空弦为 0
  - `voicingRange(v: Voicing): FretRange`：最高按弦品 ≤ 4 时为 `[0, 4]`，否则 `[起始品, 起始品 + 3]`

搜索规则（已经用下面的测试校准过，改权重前先跑测试）：
- 窗口 `p` 从 0 到 12，每个窗口覆盖 `p`～`p+3` 品；空弦只在 `p = 0` 窗口里允许。
- 每根弦只考虑「不弹」或「窗口内的和弦音」，枚举所有组合。
- 硬性条件：至少 4 根弦发声；最低发声音 = 根音（斜杠和弦为低音）；最低发声弦以上最多 1 根不弹的弦；包含全部和弦音（四音及以上的和弦可以省掉纯五度）；手指 ≤ 4（最低按弦品出现在多根弦上、且这几根弦之间没有空弦和哑弦时算横按，只占 1 根手指）。
- 打分：`2×发声弦 − 1.5×手指 − 跨度 − 3×夹在中间的哑弦 + 0.5（横按）`，同分时空弦少的优先。

- [ ] **Step 1: 写失败的测试**

`src/voicings/search.test.ts`：

```ts
import { describe, expect, it } from 'vitest';
import { fingering, searchVoicings } from './search';
import { noteAt } from '../theory/fretboard';

const X = null;
const fretsOf = (symbol: string) => searchVoicings(symbol).map((v) => v.frets);

describe('fingering', () => {
  it('F 大横按算 4 根手指', () => {
    expect(fingering([1, 3, 3, 2, 1, 1])).toEqual({
      fingers: 4, barre: { fret: 1, fromString: 0, toString: 5 },
    });
  });
  it('横按范围里有空弦就不能横按', () => {
    expect(fingering([X, 2, 0, 4, 3, 2])?.barre).toBeUndefined();
  });
  it('超过 4 根手指返回 null', () => {
    expect(fingering([1, X, 3, 2, 1, 1])).toBeNull();
  });
});

describe('searchVoicings', () => {
  it.each([
    ['C', [X, 3, 2, 0, 1, 0]],
    ['G', [3, 2, 0, 0, 0, 3]],
    ['D', [X, X, 0, 2, 3, 2]],
    ['A', [X, 0, 2, 2, 2, 0]],
    ['E', [0, 2, 2, 1, 0, 0]],
    ['Am', [X, 0, 2, 2, 1, 0]],
    ['Em', [0, 2, 2, 0, 0, 0]],
    ['Dm', [X, X, 0, 2, 3, 1]],
  ])('%s 的第一个结果是标准开放和弦', (symbol, expected) => {
    expect(fretsOf(symbol)[0]).toEqual(expected);
  });

  it('F 的结果里有大横按', () => {
    expect(fretsOf('F')).toContainEqual([1, 3, 3, 2, 1, 1]);
  });
  it('Bm 的结果里有 A 型横按', () => {
    expect(fretsOf('Bm')).toContainEqual([X, 2, 4, 4, 3, 2]);
  });

  it('G/B 的每个结果最低音都是 B', () => {
    const vs = searchVoicings('G/B');
    expect(vs.length).toBeGreaterThan(0);
    for (const v of vs) {
      expect(noteAt({ string: v.rootString, fret: v.frets[v.rootString]! }).pc).toBe(11);
    }
  });

  it('结果按起始品从低到高，最多 12 个', () => {
    const vs = searchVoicings('Gm');
    expect(vs.length).toBeGreaterThan(3);
    expect(vs.length).toBeLessThanOrEqual(12);
    const starts = vs.map((v) => Math.min(...v.frets.filter((f): f is number => f !== null && f > 0)));
    expect([...starts].sort((a, b) => a - b)).toEqual(starts);
  });

  it('每个结果只含和弦音，且包含全部和弦音', () => {
    for (const v of searchVoicings('Gm')) {
      const pcs = new Set(v.frets.flatMap((f, s) => (f === null ? [] : [noteAt({ string: s, fret: f }).pc])));
      expect([...pcs].sort((a, b) => a - b)).toEqual([2, 7, 10]);
    }
  });

  it('七和弦可以省五音', () => {
    expect(searchVoicings('F#m7b5').length).toBeGreaterThan(0);
    expect(searchVoicings('Cmaj7').length).toBeGreaterThan(0);
  });

  it('认不出的和弦返回空数组', () => {
    expect(searchVoicings('xyz')).toEqual([]);
  });
});
```

`src/voicings/range.test.ts`：

```ts
import { describe, expect, it } from 'vitest';
import { voicingRange, voicingStartFret } from './range';

describe('voicing range', () => {
  it('开放 C：起始 1 品，显示 0–4 品', () => {
    const c = { frets: [null, 3, 2, 0, 1, 0], rootString: 1 };
    expect(voicingStartFret(c)).toBe(1);
    expect(voicingRange(c)).toEqual([0, 4]);
  });
  it('8 品横按：显示 8–11 品', () => {
    const v = { frets: [8, 10, 10, 9, 8, 8], rootString: 0 };
    expect(voicingStartFret(v)).toBe(8);
    expect(voicingRange(v)).toEqual([8, 11]);
  });
});
```

- [ ] **Step 2: 运行，确认失败**

Run：`cd ~/guitar-lab && npx vitest run src/voicings`
Expected：两个测试文件都 FAIL（找不到模块）。

- [ ] **Step 3: 实现**

`src/voicings/types.ts`：

```ts
export type CagedShape = 'C' | 'A' | 'G' | 'E' | 'D';

export type Voicing = {
  /** 长度 6，按弦编号 0–5（0 = 低音 E）；null = 不弹 */
  frets: (number | null)[];
  /** 最低发声弦：根音所在弦，斜杠和弦则是低音所在弦 */
  rootString: number;
  shape?: CagedShape;
  barre?: { fret: number; fromString: number; toString: number };
};
```

`src/voicings/search.ts`：

```ts
import { chordInfo } from '../theory/chords';
import { noteAt, STRING_COUNT } from '../theory/fretboard';
import { pcOf } from '../theory/notes';
import type { Voicing } from './types';

const WINDOW = 4; // 每个窗口覆盖 4 品
const LAST_WINDOW_START = 12; // 12–15 品
const MAX_RESULTS = 12;

type Scored = { voicing: Voicing; score: number; openCount: number; startFret: number };

/** 计算需要几根手指，以及能否横按。返回 null 表示超过 4 根手指 */
export function fingering(frets: (number | null)[]): { fingers: number; barre?: Voicing['barre'] } | null {
  const fretted = frets
    .map((f, s) => ({ f, s }))
    .filter((x): x is { f: number; s: number } => x.f !== null && x.f > 0);
  if (fretted.length === 0) return { fingers: 0 };
  const minF = Math.min(...fretted.map((x) => x.f));
  const onMin = fretted.filter((x) => x.f === minF).map((x) => x.s);
  let fingers = fretted.length;
  let barre: Voicing['barre'];
  if (onMin.length >= 2) {
    const from = Math.min(...onMin);
    const to = Math.max(...onMin);
    let ok = true;
    for (let s = from; s <= to; s++) {
      const f = frets[s];
      if (f === null || f < minF) ok = false; // 横按范围内不能有不弹的弦或空弦
    }
    if (ok) {
      fingers = 1 + fretted.filter((x) => x.f > minF).length;
      barre = { fret: minF, fromString: from, toString: to };
    }
  }
  return fingers <= 4 ? { fingers, barre } : null;
}

/** 打分：手指少、跨度小、发声弦多 → 分高；夹在中间的哑弦扣分；标准横按略加分 */
export function scoreVoicing(frets: (number | null)[], fingers: number, hasBarre: boolean): number {
  const sounded = frets.filter((f) => f !== null).length;
  const fretted = frets.filter((f): f is number => f !== null && f > 0);
  const span = fretted.length ? Math.max(...fretted) - Math.min(...fretted) : 0;
  const lowest = frets.findIndex((f) => f !== null);
  const interiorMutes = frets.slice(lowest).filter((f) => f === null).length;
  return sounded * 2 - fingers * 1.5 - span - interiorMutes * 3 + (hasBarre ? 0.5 : 0);
}

export function searchVoicings(symbol: string): Voicing[] {
  const info = chordInfo(symbol);
  if (!info) return [];
  const chordPcs = info.notes.map((n) => pcOf(n)).filter((x): x is number => x !== null);
  const bassPc = pcOf(info.bass ?? info.tonic);
  if (bassPc === null) return [];
  const allowed = new Set([...chordPcs, bassPc]);
  // 四音及以上的和弦可以省掉纯五度
  const required = chordPcs.filter(
    (_, i) => !(info.notes.length >= 4 && info.intervals[i] === '5P'),
  );

  const found = new Map<string, Scored>();
  for (let p = 0; p <= LAST_WINDOW_START; p++) {
    const lo = Math.max(1, p);
    const hi = p + WINDOW - 1;
    const options: (number | null)[][] = [];
    for (let s = 0; s < STRING_COUNT; s++) {
      const opts: (number | null)[] = [null];
      if (p === 0 && allowed.has(noteAt({ string: s, fret: 0 }).pc)) opts.push(0);
      for (let f = lo; f <= hi; f++) {
        if (allowed.has(noteAt({ string: s, fret: f }).pc)) opts.push(f);
      }
      options.push(opts);
    }
    enumerate(options, (frets) => {
      const key = frets.map((f) => (f === null ? 'x' : f)).join('-');
      if (found.has(key)) return;
      const scored = evaluate(frets, required, bassPc);
      if (scored) found.set(key, scored);
    });
  }

  // 每个起始品只保留得分最高的一个，然后按起始品排序
  const bestByStart = new Map<number, Scored>();
  for (const c of found.values()) {
    const cur = bestByStart.get(c.startFret);
    if (!cur || better(c, cur)) bestByStart.set(c.startFret, c);
  }
  return [...bestByStart.values()]
    .sort((a, b) => a.startFret - b.startFret)
    .slice(0, MAX_RESULTS)
    .map((c) => c.voicing);
}

function better(a: Scored, b: Scored): boolean {
  if (a.score !== b.score) return a.score > b.score;
  return a.openCount < b.openCount; // 同分时优先少用空弦
}

function evaluate(frets: (number | null)[], required: number[], bassPc: number): Scored | null {
  const sounded = frets.filter((f) => f !== null).length;
  if (sounded < 4) return null;
  const lowest = frets.findIndex((f) => f !== null);
  if (noteAt({ string: lowest, fret: frets[lowest]! }).pc !== bassPc) return null;
  if (frets.slice(lowest).filter((f) => f === null).length > 1) return null;
  const pcs = new Set(
    frets.flatMap((f, s) => (f === null ? [] : [noteAt({ string: s, fret: f }).pc])),
  );
  if (!required.every((pc) => pcs.has(pc))) return null;
  const fing = fingering(frets);
  if (!fing) return null;
  const fretted = frets.filter((f): f is number => f !== null && f > 0);
  const voicing: Voicing = { frets: [...frets], rootString: lowest };
  if (fing.barre) voicing.barre = fing.barre;
  return {
    voicing,
    score: scoreVoicing(frets, fing.fingers, fing.barre !== undefined),
    openCount: frets.filter((f) => f === 0).length,
    startFret: fretted.length ? Math.min(...fretted) : 0,
  };
}

function enumerate(options: (number | null)[][], visit: (frets: (number | null)[]) => void) {
  const cur: (number | null)[] = [];
  const rec = (s: number) => {
    if (s === options.length) {
      visit(cur);
      return;
    }
    for (const o of options[s]) {
      cur[s] = o;
      rec(s + 1);
    }
  };
  rec(0);
}
```

`src/voicings/range.ts`：

```ts
import type { FretRange } from '../theory/fretboard';
import type { Voicing } from './types';

/** 最低的按弦品；全是空弦时为 0 */
export function voicingStartFret(v: Voicing): number {
  const fretted = v.frets.filter((f): f is number => f !== null && f > 0);
  return fretted.length ? Math.min(...fretted) : 0;
}

/** 迷你图显示范围：4 品以内从琴枕开始画，否则从起始品开始画 4 品 */
export function voicingRange(v: Voicing): FretRange {
  const fretted = v.frets.filter((f): f is number => f !== null && f > 0);
  const max = fretted.length ? Math.max(...fretted) : 0;
  if (max <= 4) return [0, 4];
  const start = voicingStartFret(v);
  return [start, start + 3];
}
```

- [ ] **Step 4: 运行，确认通过**

Run：`cd ~/guitar-lab && npx vitest run src/voicings`
Expected：2 个测试文件、20 个测试全部 PASS。

- [ ] **Step 5: 提交**

```bash
cd ~/guitar-lab
git add src/voicings
git commit -m "Add chord voicing search with fingering and scoring

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4: 进度存储

**Files:**
- Create：`src/store/progress.ts`、`src/store/progressContext.ts`、`src/store/ProgressProvider.tsx`、`src/store/useProgress.ts`
- Test：`src/store/progress.test.ts`

**Interfaces:**
- Consumes：无
- Produces：
  - `type LabelMode = 'name' | 'degree'`
  - `type Progress = { completedLessons: number[]; bestScores: { findNote: Record<string, number> }; settings: { labelMode: LabelMode; lastKey: string } }`
  - `STORAGE_KEY = 'guitar-lab:v1'`、`DEFAULT_PROGRESS`
  - `loadProgress(storage?): Progress`、`saveProgress(p, storage?): void`：不传 storage 时用 `localStorage`，不可用时静默降级
  - `<ProgressProvider>`、`useProgress(): { progress: Progress; update: (fn: (p: Progress) => Progress) => void }`

context 对象、Provider 组件、hook 分成三个文件，是为了让 React Fast Refresh 正常工作（oxlint 的 `react(only-export-components)` 规则要求组件文件只导出组件）。

- [ ] **Step 1: 写失败的测试**

`src/store/progress.test.ts`：

```ts
import { describe, expect, it } from 'vitest';
import { DEFAULT_PROGRESS, loadProgress, saveProgress, STORAGE_KEY } from './progress';

function memoryStorage(initial: Record<string, string> = {}) {
  const data = { ...initial };
  return {
    getItem: (k: string) => data[k] ?? null,
    setItem: (k: string, v: string) => {
      data[k] = v;
    },
    data,
  };
}

describe('progress store', () => {
  it('没有存储时返回默认值', () => {
    expect(loadProgress(undefined)).toEqual(DEFAULT_PROGRESS);
  });
  it('存了再读，内容一致', () => {
    const s = memoryStorage();
    const p = { ...DEFAULT_PROGRESS, completedLessons: [0, 1] };
    saveProgress(p, s);
    expect(loadProgress(s)).toEqual(p);
  });
  it('JSON 损坏时返回默认值', () => {
    expect(loadProgress(memoryStorage({ [STORAGE_KEY]: '{oops' }))).toEqual(DEFAULT_PROGRESS);
  });
  it('缺字段时用默认值补齐', () => {
    const s = memoryStorage({ [STORAGE_KEY]: JSON.stringify({ settings: { labelMode: 'degree' } }) });
    expect(loadProgress(s).settings).toEqual({ labelMode: 'degree', lastKey: 'G' });
  });
  it('写入抛错时不报错', () => {
    const s = { getItem: () => null, setItem: () => { throw new Error('quota'); } };
    expect(() => saveProgress(DEFAULT_PROGRESS, s)).not.toThrow();
  });
  it('返回的默认值是副本，改它不影响 DEFAULT_PROGRESS', () => {
    const p = loadProgress(undefined);
    p.completedLessons.push(3);
    expect(DEFAULT_PROGRESS.completedLessons).toEqual([]);
  });
});
```

- [ ] **Step 2: 运行，确认失败**

Run：`cd ~/guitar-lab && npx vitest run src/store`
Expected：FAIL（找不到 `./progress`）。

- [ ] **Step 3: 实现**

`src/store/progress.ts`：

```ts
export type LabelMode = 'name' | 'degree';

export type Progress = {
  completedLessons: number[];
  bestScores: { findNote: Record<string, number> };
  settings: { labelMode: LabelMode; lastKey: string };
};

export const STORAGE_KEY = 'guitar-lab:v1';

export const DEFAULT_PROGRESS: Progress = {
  completedLessons: [],
  bestScores: { findNote: {} },
  settings: { labelMode: 'name', lastKey: 'G' },
};

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

function defaultStorage(): StorageLike | undefined {
  try {
    return typeof localStorage === 'undefined' ? undefined : localStorage;
  } catch {
    return undefined;
  }
}

/** 读失败、解析失败、字段缺失都回落到默认值 */
export function loadProgress(storage: StorageLike | undefined = defaultStorage()): Progress {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_PROGRESS);
    const p = JSON.parse(raw) as Partial<Progress>;
    return {
      completedLessons: Array.isArray(p.completedLessons) ? p.completedLessons : [],
      bestScores: { findNote: { ...(p.bestScores?.findNote ?? {}) } },
      settings: { ...DEFAULT_PROGRESS.settings, ...(p.settings ?? {}) },
    };
  } catch {
    return structuredClone(DEFAULT_PROGRESS);
  }
}

/** 写失败（无痕模式、存储满）时静默忽略 */
export function saveProgress(p: Progress, storage: StorageLike | undefined = defaultStorage()): void {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {
    // 不保存进度，不报错
  }
}
```

`src/store/progressContext.ts`：

```ts
import { createContext } from 'react';
import type { Progress } from './progress';

export type ProgressCtx = { progress: Progress; update: (fn: (p: Progress) => Progress) => void };

export const ProgressContext = createContext<ProgressCtx | null>(null);
```

`src/store/ProgressProvider.tsx`：

```tsx
import { useCallback, useState, type ReactNode } from 'react';
import { loadProgress, saveProgress, type Progress } from './progress';
import { ProgressContext } from './progressContext';

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState<Progress>(() => loadProgress());
  const update = useCallback((fn: (p: Progress) => Progress) => {
    setProgress((prev) => {
      const next = fn(prev);
      saveProgress(next);
      return next;
    });
  }, []);
  return <ProgressContext.Provider value={{ progress, update }}>{children}</ProgressContext.Provider>;
}
```

`src/store/useProgress.ts`：

```ts
import { useContext } from 'react';
import { ProgressContext, type ProgressCtx } from './progressContext';

export function useProgress(): ProgressCtx {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error('useProgress 必须在 <ProgressProvider> 里使用');
  return ctx;
}
```

- [ ] **Step 4: 运行测试和类型检查**

Run：`cd ~/guitar-lab && npx vitest run src/store && npm run build`
Expected：6 个测试 PASS；打包成功（Provider 和 hook 这时还没被用到，但会经过类型检查）。

- [ ] **Step 5: 提交**

```bash
cd ~/guitar-lab
git add src/store
git commit -m "Add local progress store with React provider

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 5: 发声

**Files:**
- Create：`src/audio/schedule.ts`、`src/audio/engine.ts`
- Test：`src/audio/schedule.test.ts`

**Interfaces:**
- Consumes：`noteAt`、`OPEN_MIDI`、`type FretPos`、`type Voicing`
- Produces：
  - `type NoteEvent = { string: number; midi: number; offsetSec: number }`、`STRUM_GAP_SEC = 0.025`
  - `strumEvents(v: Voicing, dir: 'down' | 'up'): NoteEvent[]`
  - `initAudio(): Promise<boolean>`
  - `playNote(pos: FretPos): Promise<boolean>`、`strum(v: Voicing, dir?: 'down' | 'up'): Promise<boolean>`：内部先调 `initAudio()`，返回 false 表示没法出声，界面据此提示
  - `stop(): void`

Tone.js 需要 AudioContext，单元测试里没有，所以把「哪根弦什么时候响」拆成纯函数 `strumEvents` 来测，`engine.ts` 只做薄封装，到 Task 7 在浏览器里验证。设计文档里的 `playProgression`（和弦进行循环播放）属于计划 3，这里不做。

- [ ] **Step 1: 写失败的测试**

`src/audio/schedule.test.ts`：

```ts
import { describe, expect, it } from 'vitest';
import { strumEvents, STRUM_GAP_SEC } from './schedule';

const C = { frets: [null, 3, 2, 0, 1, 0], rootString: 1 };

describe('strumEvents', () => {
  it('下扫：从低音弦到高音弦，跳过不弹的弦', () => {
    const ev = strumEvents(C, 'down');
    expect(ev.map((e) => e.string)).toEqual([1, 2, 3, 4, 5]);
    expect(ev.map((e) => e.midi)).toEqual([48, 52, 55, 60, 64]);
    expect(ev[1].offsetSec).toBeCloseTo(STRUM_GAP_SEC);
  });
  it('上扫：顺序相反，第一个音从 0 开始', () => {
    const ev = strumEvents(C, 'up');
    expect(ev.map((e) => e.string)).toEqual([5, 4, 3, 2, 1]);
    expect(ev[0].offsetSec).toBe(0);
  });
});
```

- [ ] **Step 2: 运行，确认失败**

Run：`cd ~/guitar-lab && npx vitest run src/audio`
Expected：FAIL（找不到 `./schedule`）。

- [ ] **Step 3: 实现**

`src/audio/schedule.ts`：

```ts
import { noteAt } from '../theory/fretboard';
import type { Voicing } from '../voicings/types';

export type NoteEvent = { string: number; midi: number; offsetSec: number };

/** 相邻两根发声弦之间的间隔 */
export const STRUM_GAP_SEC = 0.025;

/** 把一个按法变成扫弦时每根弦的发声时刻。down = 从低音弦扫到高音弦 */
export function strumEvents(v: Voicing, dir: 'down' | 'up'): NoteEvent[] {
  const strings = v.frets
    .map((fret, string) => ({ fret, string }))
    .filter((x): x is { fret: number; string: number } => x.fret !== null);
  if (dir === 'up') strings.reverse();
  return strings.map((x, i) => ({
    string: x.string,
    midi: noteAt({ string: x.string, fret: x.fret }).midi,
    offsetSec: i * STRUM_GAP_SEC,
  }));
}
```

`src/audio/engine.ts`：

```ts
import * as Tone from 'tone';
import { noteAt, OPEN_MIDI, type FretPos } from '../theory/fretboard';
import type { Voicing } from '../voicings/types';
import { strumEvents } from './schedule';

let synths: Tone.PluckSynth[] | null = null;

/** 第一次必须在用户点击里调用（浏览器限制）。成功返回 true，之后重复调用直接返回 true */
export async function initAudio(): Promise<boolean> {
  try {
    await Tone.start();
    if (!synths) {
      // 一根弦一个合成器，这样扫弦时各弦能同时延音
      synths = OPEN_MIDI.map(() =>
        new Tone.PluckSynth({ attackNoise: 1.2, dampening: 3800, resonance: 0.96, volume: -6 }).toDestination(),
      );
    }
    return true;
  } catch {
    return false;
  }
}

const freq = (midi: number) => Tone.Frequency(midi, 'midi').toFrequency();

export async function playNote(pos: FretPos): Promise<boolean> {
  if (!(await initAudio()) || !synths) return false;
  synths[pos.string].triggerAttack(freq(noteAt(pos).midi), Tone.now());
  return true;
}

export async function strum(v: Voicing, dir: 'down' | 'up' = 'down'): Promise<boolean> {
  if (!(await initAudio()) || !synths) return false;
  const t0 = Tone.now() + 0.01;
  for (const e of strumEvents(v, dir)) {
    synths[e.string].triggerAttack(freq(e.midi), t0 + e.offsetSec);
  }
  return true;
}

export function stop(): void {
  synths?.forEach((s) => s.triggerRelease(Tone.now()));
}
```

- [ ] **Step 4: 运行测试和类型检查**

Run：`cd ~/guitar-lab && npx vitest run src/audio && npm run build`
Expected：2 个测试 PASS；打包成功。

- [ ] **Step 5: 提交**

```bash
cd ~/guitar-lab
git add src/audio
git commit -m "Add plucked-string audio engine and strum scheduling

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 6: 指板组件 + 标记点

**Files:**
- Create：`src/components/Fretboard/geometry.ts`、`src/components/Fretboard/Fretboard.tsx`、`src/components/Fretboard/Fretboard.css`、`src/marks/index.ts`
- Test：`src/components/Fretboard/geometry.test.ts`、`src/marks/marks.test.ts`

**Interfaces:**
- Consumes：`type FretPos`、`type FretRange`、`type Voicing`、`type ChordInfo`、`type LabelMode`、`noteAt`、`positionsOf`、`pcOf`、`prettyNote`、`intervalLabel`、`degreeLabel`
- Produces：
  - `geometry(fretRange: FretRange, opts?: { fretWidth?: number; stringGap?: number }): Geometry`，以及常量 `PAD_LEFT`
  - `type MarkRole = 'root' | 'third' | 'fifth' | 'seventh' | 'other' | 'target' | 'correct' | 'wrong' | 'missed'`
  - `type Mark = { id: string; pos: FretPos; label: string; role: MarkRole }`
  - `<Fretboard marks fretRange? voicing? onPositionClick? compact? />`
  - `roleOfInterval(ivl: string): MarkRole`
  - `voicingMarks(v: Voicing, info: ChordInfo, mode: LabelMode): Mark[]`：id 是 `s{弦号}`，切换按法时每根弦上的点沿弦滑动
  - `chordToneMarks(info: ChordInfo, mode: LabelMode, fretRange?: FretRange): Mark[]`
  - `noteSetMarks(notes: string[], tonic: string, mode: LabelMode, fretRange?: FretRange): Mark[]`

组件要点：
- 品宽统一（不模拟真实琴品越往高越窄），默认 56px，迷你图 30px。
- 标记点用 `<g style="transform: translate(x, y)">` 定位，CSS `transition: transform 300ms`，React 按 `id` 复用元素，所以同一 id 换位置时会滑过去。
- 点击：每个格子一个透明 `<rect>`，标记点设置 `pointer-events: none`，不会挡住点击。
- 完整指板 `width: 100%; min-width: 720px`，外层 `overflow-x: auto`，手机上横向滚动。

- [ ] **Step 1: 写失败的测试**

`src/components/Fretboard/geometry.test.ts`：

```ts
import { describe, expect, it } from 'vitest';
import { geometry, PAD_LEFT } from './geometry';

describe('geometry', () => {
  it('从 0 品开始：画琴枕，第一品从 1 开始', () => {
    const g = geometry([0, 15]);
    expect(g.showNut).toBe(true);
    expect(g.firstFret).toBe(1);
    expect(g.fretLineX(0)).toBe(PAD_LEFT);
  });
  it('音点在两根品丝中间', () => {
    const g = geometry([0, 15], { fretWidth: 50 });
    expect(g.noteX(3)).toBe((g.fretLineX(2) + g.fretLineX(3)) / 2);
  });
  it('空弦画在琴枕左边', () => {
    const g = geometry([0, 4]);
    expect(g.noteX(0)).toBeLessThan(g.fretLineX(0));
  });
  it('高音 E（5 号弦）在最上面', () => {
    const g = geometry([0, 4]);
    expect(g.stringY(5)).toBeLessThan(g.stringY(0));
  });
  it('从 5 品开始：不画琴枕', () => {
    const g = geometry([5, 8]);
    expect(g.showNut).toBe(false);
    expect(g.firstFret).toBe(5);
    expect(g.inlays.map((i) => i.fret)).toEqual([5, 7]);
  });
  it('12 品是双点', () => {
    expect(geometry([0, 15]).inlays.find((i) => i.fret === 12)?.double).toBe(true);
  });
});
```

`src/marks/marks.test.ts`：

```ts
import { describe, expect, it } from 'vitest';
import { chordInfo } from '../theory/chords';
import { chordToneMarks, noteSetMarks, roleOfInterval, voicingMarks } from './index';

const gm = chordInfo('Gm')!;

describe('roleOfInterval', () => {
  it('按度数分角色', () => {
    expect(['1P', '3m', '3M', '5P', '5d', '7m', '9M', '4P'].map(roleOfInterval))
      .toEqual(['root', 'third', 'third', 'fifth', 'fifth', 'seventh', 'other', 'other']);
  });
});

describe('voicingMarks', () => {
  const v = { frets: [3, 5, 5, 3, 3, 3], rootString: 0 }; // Gm E 型横按
  it('音名模式：B♭ 用降号拼写', () => {
    const ms = voicingMarks(v, gm, 'name');
    expect(ms.map((m) => m.label)).toEqual(['G', 'D', 'G', 'B♭', 'D', 'G']);
    expect(ms[0]).toMatchObject({ id: 's0', role: 'root', pos: { string: 0, fret: 3 } });
  });
  it('级数模式', () => {
    expect(voicingMarks(v, gm, 'degree').map((m) => m.label)).toEqual(['1', '5', '1', '♭3', '5', '1']);
  });
  it('跳过不弹的弦', () => {
    expect(voicingMarks({ frets: [null, null, 0, 2, 3, 1], rootString: 2 }, chordInfo('Dm')!, 'name')).toHaveLength(4);
  });
  it('斜杠和弦的低音：角色 other，级数按根音算', () => {
    const ms = voicingMarks({ frets: [null, 2, 0, 0, 0, 3], rootString: 1 }, chordInfo('G/B')!, 'degree');
    expect(ms[0]).toMatchObject({ label: '3', role: 'third' });
  });
});

describe('chordToneMarks', () => {
  it('Gm 在 0–12 品的所有组成音位置', () => {
    const ms = chordToneMarks(gm, 'name', [0, 12]);
    expect(ms.length).toBeGreaterThan(15);
    expect(new Set(ms.map((m) => m.label))).toEqual(new Set(['G', 'B♭', 'D']));
  });
});

describe('noteSetMarks', () => {
  it('G 大调五声：主音为 root，级数标签', () => {
    const ms = noteSetMarks(['G', 'A', 'B', 'D', 'E'], 'G', 'degree', [0, 4]);
    expect(ms.filter((m) => m.role === 'root').every((m) => m.label === '1')).toBe(true);
    expect(new Set(ms.map((m) => m.label))).toEqual(new Set(['1', '2', '3', '5', '6']));
  });
});
```

- [ ] **Step 2: 运行，确认失败**

Run：`cd ~/guitar-lab && npx vitest run src/components src/marks`
Expected：两个测试文件都 FAIL（找不到模块）。

- [ ] **Step 3: 实现几何计算**

`src/components/Fretboard/geometry.ts`：

```ts
import type { FretRange } from '../../theory/fretboard';

export type Geometry = {
  width: number;
  height: number;
  /** 第一个被画出来的品（fretRange 从 0 开始时为 1） */
  firstFret: number;
  lastFret: number;
  /** 是否画琴枕（fretRange 从 0 开始） */
  showNut: boolean;
  /** 品丝的 x 坐标：fretLineX(k) 是第 k 品右边那根品丝 */
  fretLineX: (k: number) => number;
  /** 某品某弦上标记点的中心 */
  noteX: (fret: number) => number;
  stringY: (string: number) => number;
  /** 品位标记点所在的品 */
  inlays: { fret: number; double: boolean }[];
};

export const PAD_LEFT = 36; // 留给空弦 ○ 和哑弦 ×
export const PAD_TOP = 18;
export const PAD_BOTTOM = 26; // 留给品号

export function geometry(fretRange: FretRange, opts: { fretWidth?: number; stringGap?: number } = {}): Geometry {
  const fretWidth = opts.fretWidth ?? 56;
  const stringGap = opts.stringGap ?? 26;
  const firstFret = Math.max(1, fretRange[0]);
  const lastFret = Math.max(firstFret, fretRange[1]);
  const fretLineX = (k: number) => PAD_LEFT + (k - (firstFret - 1)) * fretWidth;
  const noteX = (fret: number) => (fret === 0 ? PAD_LEFT - 18 : PAD_LEFT + (fret - firstFret + 0.5) * fretWidth);
  const stringY = (string: number) => PAD_TOP + (5 - string) * stringGap; // 高音 E 在最上面
  const inlays: Geometry['inlays'] = [];
  for (let f = firstFret; f <= lastFret; f++) {
    if ([3, 5, 7, 9, 15].includes(f)) inlays.push({ fret: f, double: false });
    if (f === 12) inlays.push({ fret: f, double: true });
  }
  return {
    width: fretLineX(lastFret) + 12,
    height: PAD_TOP + 5 * stringGap + PAD_BOTTOM,
    firstFret,
    lastFret,
    showNut: fretRange[0] === 0,
    fretLineX,
    noteX,
    stringY,
    inlays,
  };
}
```

- [ ] **Step 4: 实现组件和样式**

`src/components/Fretboard/Fretboard.tsx`：

```tsx
import type { FretPos, FretRange } from '../../theory/fretboard';
import type { Voicing } from '../../voicings/types';
import { geometry, PAD_LEFT } from './geometry';
import './Fretboard.css';

export type MarkRole =
  | 'root' | 'third' | 'fifth' | 'seventh' | 'other'
  | 'target' | 'correct' | 'wrong' | 'missed';

export type Mark = {
  /** 动画用：同一 id 的点在两次渲染之间滑动 */
  id: string;
  pos: FretPos;
  label: string;
  role: MarkRole;
};

export type FretboardProps = {
  marks: Mark[];
  fretRange?: FretRange;
  /** 显示按法时画出哑弦 × 和横按条 */
  voicing?: Voicing;
  onPositionClick?: (pos: FretPos) => void;
  /** 迷你图：用在按法卡片上，不显示文字 */
  compact?: boolean;
};

const STRINGS = [0, 1, 2, 3, 4, 5];

export function Fretboard({ marks, fretRange = [0, 15], voicing, onPositionClick, compact = false }: FretboardProps) {
  const g = geometry(fretRange, compact ? { fretWidth: 30, stringGap: 16 } : {});
  const r = compact ? 6 : 11;
  const frets: number[] = [];
  for (let f = g.firstFret; f <= g.lastFret; f++) frets.push(f);
  const left = g.fretLineX(g.firstFret - 1);
  const right = g.fretLineX(g.lastFret);
  const top = g.stringY(5);
  const bottom = g.stringY(0);
  const midY = (top + bottom) / 2;
  const visible = (p: FretPos) => (p.fret === 0 ? g.showNut : p.fret >= g.firstFret && p.fret <= g.lastFret);

  return (
    <div className={`fretboard-wrap${compact ? ' fretboard-wrap--compact' : ''}`}>
      <svg
        className="fretboard"
        viewBox={`0 0 ${g.width} ${g.height}`}
        style={compact ? { width: g.width } : { width: '100%', minWidth: 720 }}
        role="img"
        aria-label="吉他指板"
      >
        <rect className="fretboard__wood" x={left} y={top - 10} width={right - left} height={bottom - top + 20} rx={3} />

        {g.inlays.flatMap(({ fret, double }) =>
          (double
            ? [(g.stringY(4) + g.stringY(3)) / 2, (g.stringY(2) + g.stringY(1)) / 2]
            : [midY]
          ).map((cy, i) => (
            <circle key={`inlay-${fret}-${i}`} className="fretboard__inlay" cx={g.noteX(fret)} cy={cy} r={compact ? 2.5 : 5} />
          )),
        )}

        {[g.firstFret - 1, ...frets].map((k) => (
          <line
            key={`fret-${k}`}
            className={k === 0 && g.showNut ? 'fretboard__nut' : 'fretboard__fret'}
            x1={g.fretLineX(k)} x2={g.fretLineX(k)} y1={top - 10} y2={bottom + 10}
          />
        ))}

        {STRINGS.map((s) => (
          <line
            key={`str-${s}`}
            className="fretboard__string"
            x1={left} x2={right} y1={g.stringY(s)} y2={g.stringY(s)}
            strokeWidth={compact ? 1 : 1 + (5 - s) * 0.35}
          />
        ))}

        {!compact && frets.map((f) => (
          <text key={`num-${f}`} className="fretboard__fret-num" x={g.noteX(f)} y={g.height - 6}>{f}</text>
        ))}
        {compact && !g.showNut && (
          <text className="fretboard__fret-num" x={g.noteX(g.firstFret)} y={g.height - 4}>{g.firstFret}</text>
        )}

        {voicing?.frets.map((f, s) =>
          f === null ? (
            <text key={`mute-${s}`} className="fretboard__mute" x={PAD_LEFT - 18} y={g.stringY(s)} dy="0.35em">×</text>
          ) : null,
        )}
        {voicing?.barre && visible({ string: 0, fret: voicing.barre.fret }) && (
          <rect
            className="fretboard__barre"
            x={g.noteX(voicing.barre.fret) - r * 0.8}
            y={g.stringY(voicing.barre.toString) - r}
            width={r * 1.6}
            height={g.stringY(voicing.barre.fromString) - g.stringY(voicing.barre.toString) + 2 * r}
            rx={r * 0.8}
          />
        )}

        {onPositionClick && STRINGS.flatMap((s) =>
          [...(g.showNut ? [0] : []), ...frets].map((f) => {
            const x0 = f === 0 ? 0 : g.fretLineX(f - 1);
            const x1 = f === 0 ? PAD_LEFT : g.fretLineX(f);
            const y = g.stringY(s);
            const h = g.stringY(0) - g.stringY(1);
            return (
              <rect
                key={`hit-${s}-${f}`}
                className="fretboard__hit"
                x={x0} y={y - h / 2} width={x1 - x0} height={h}
                onClick={() => onPositionClick({ string: s, fret: f })}
              />
            );
          }),
        )}

        {marks.filter((m) => visible(m.pos)).map((m) => (
          <g
            key={m.id}
            className={`mark mark--${m.role}`}
            style={{ transform: `translate(${g.noteX(m.pos.fret)}px, ${g.stringY(m.pos.string)}px)` }}
          >
            <circle r={r} />
            {!compact && <text dy="0.35em">{m.label}</text>}
          </g>
        ))}
      </svg>
    </div>
  );
}
```

`src/components/Fretboard/Fretboard.css`：

```css
.fretboard-wrap {
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
}
.fretboard-wrap--compact {
  overflow: visible;
}
.fretboard {
  display: block;
  height: auto;
  user-select: none;
}
.fretboard__wood { fill: var(--wood); }
.fretboard__inlay { fill: var(--inlay); }
.fretboard__fret { stroke: var(--fret); stroke-width: 2; }
.fretboard__nut { stroke: var(--nut); stroke-width: 6; }
.fretboard__string { stroke: var(--string); }
.fretboard__fret-num {
  fill: var(--text-dim);
  font-size: 11px;
  text-anchor: middle;
}
.fretboard__mute {
  fill: var(--text-dim);
  font-size: 14px;
  text-anchor: middle;
}
.fretboard__barre { fill: var(--role-root); opacity: 0.35; }
.fretboard__hit { fill: transparent; cursor: pointer; }
.fretboard__hit:hover { fill: rgba(255, 255, 255, 0.08); }

.mark {
  pointer-events: none;
  transition: transform 300ms ease;
}
.mark circle { stroke: rgba(0, 0, 0, 0.35); stroke-width: 1; }
.mark text {
  fill: #fff;
  font-size: 11px;
  font-weight: 600;
  text-anchor: middle;
}
.mark--root circle { fill: var(--role-root); }
.mark--third circle { fill: var(--role-third); }
.mark--fifth circle { fill: var(--role-fifth); }
.mark--seventh circle { fill: var(--role-seventh); }
.mark--other circle { fill: var(--role-other); }
.mark--target circle { fill: var(--role-target); }
.mark--correct circle { fill: var(--ok); }
.mark--wrong circle { fill: var(--bad); }
.mark--missed circle {
  fill: transparent;
  stroke: var(--ok);
  stroke-width: 2;
  stroke-dasharray: 4 3;
}
.mark--missed text { fill: var(--ok); }
.mark--third text { fill: #1c1a17; }
```

- [ ] **Step 5: 实现标记点转换**

`src/marks/index.ts`：

```ts
import type { Mark, MarkRole } from '../components/Fretboard/Fretboard';
import type { ChordInfo } from '../theory/chords';
import { noteAt, positionsOf, type FretRange } from '../theory/fretboard';
import { degreeLabel, intervalLabel, pcOf, prettyNote } from '../theory/notes';
import type { LabelMode } from '../store/progress';
import type { Voicing } from '../voicings/types';

/** '1P' → root，三度 → third，五度 → fifth，七度 → seventh，其他 → other */
export function roleOfInterval(ivl: string): MarkRole {
  const num = Number.parseInt(ivl, 10);
  if (ivl === '1P' || ivl === '8P') return 'root';
  if (num === 3) return 'third';
  if (num === 5) return 'fifth';
  if (num === 7) return 'seventh';
  return 'other';
}

type ToneInfo = { name: string; role: MarkRole; degree: string };

/** 某个 pitch class 在这个和弦里的拼写、角色、级数；不在和弦里（斜杠低音）时按根音算级数 */
function toneInChord(pc: number, info: ChordInfo): ToneInfo | null {
  const idx = info.notes.findIndex((n) => pcOf(n) === pc);
  if (idx >= 0) {
    const ivl = info.intervals[idx];
    return { name: info.notes[idx], role: roleOfInterval(ivl), degree: intervalLabel(ivl) };
  }
  if (info.bass && pcOf(info.bass) === pc) {
    return { name: info.bass, role: 'other', degree: degreeLabel(pc, pcOf(info.tonic) ?? 0) };
  }
  return null;
}

const labelOf = (t: ToneInfo, mode: LabelMode) => (mode === 'name' ? prettyNote(t.name) : t.degree);

/** 一个按法的标记点。id 按弦编号，切换按法时每根弦上的点沿弦滑动 */
export function voicingMarks(v: Voicing, info: ChordInfo, mode: LabelMode): Mark[] {
  return v.frets.flatMap((fret, string) => {
    if (fret === null) return [];
    const t = toneInChord(noteAt({ string, fret }).pc, info);
    return t ? [{ id: `s${string}`, pos: { string, fret }, label: labelOf(t, mode), role: t.role }] : [];
  });
}

/** 和弦所有组成音在指板上的全部位置（找不到好按法时用） */
export function chordToneMarks(info: ChordInfo, mode: LabelMode, fretRange?: FretRange): Mark[] {
  return info.notes.flatMap((name, i) => {
    const pc = pcOf(name);
    if (pc === null) return [];
    const t: ToneInfo = { name, role: roleOfInterval(info.intervals[i]), degree: intervalLabel(info.intervals[i]) };
    return positionsOf(pc, fretRange).map((pos) => ({
      id: `${pos.string}-${pos.fret}`, pos, label: labelOf(t, mode), role: t.role,
    }));
  });
}

/** 一组音（单音或音阶）在指板上的全部位置；主音标为 root */
export function noteSetMarks(notes: string[], tonic: string, mode: LabelMode, fretRange?: FretRange): Mark[] {
  const tonicPc = pcOf(tonic) ?? 0;
  return notes.flatMap((name) => {
    const pc = pcOf(name);
    if (pc === null) return [];
    const t: ToneInfo = { name, role: pc === tonicPc ? 'root' : 'other', degree: degreeLabel(pc, tonicPc) };
    return positionsOf(pc, fretRange).map((pos) => ({
      id: `${pos.string}-${pos.fret}`, pos, label: labelOf(t, mode), role: t.role,
    }));
  });
}
```

- [ ] **Step 6: 运行测试和类型检查**

Run：`cd ~/guitar-lab && npx vitest run && npm run build`
Expected：全部测试 PASS（到这一步共 10 个测试文件、58 个测试）；打包成功。

- [ ] **Step 7: 提交**

```bash
cd ~/guitar-lab
git add src/components/Fretboard src/marks
git commit -m "Add SVG fretboard component and mark builders

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 7: 应用外壳 + 指板练习场

**Files:**
- Create：`src/components/LabelModeToggle/LabelModeToggle.tsx`、`src/components/LabelModeToggle/LabelModeToggle.css`、`src/pages/PlaygroundPage.tsx`、`src/pages/PlaygroundPage.css`、`.claude/launch.json`
- Modify（整个替换）：`src/index.css`、`src/main.tsx`、`src/App.tsx`

**Interfaces:**
- Consumes：`useProgress`、`ProgressProvider`、`Fretboard`、`noteSetMarks`、`scaleNotes`、`type ScaleType`、`prettyNote`、`playNote`
- Produces：
  - `<LabelModeToggle />`：读写 `progress.settings.labelMode`
  - `<PlaygroundPage />`：挂在 `#/learn/*`，计划 2 换成课程页
  - 路由：`#/` → `#/learn/0`；未知路径 → `#/`

这一步对应设计文档开发顺序第 1 步的验收：「临时页面上指板能标出任意音和音阶」。

- [ ] **Step 1: 全站样式**

`src/index.css` 整个替换为：

```css
:root {
  --bg: #1c1a17;
  --surface: #262320;
  --border: #3a3631;
  --text: #ece6dc;
  --text-dim: #a39b8f;
  --accent: #e8b04a;
  --ok: #4cae6e;
  --bad: #e05a4f;

  --wood: #5a3d26;
  --inlay: #d9cbb4;
  --fret: #b9b2a6;
  --nut: #efe7d6;
  --string: #d8d2c8;

  --role-root: #e0573f;
  --role-third: #f0b93a;
  --role-fifth: #3d9bd1;
  --role-seventh: #9a6fd8;
  --role-other: #7d858f;
  --role-target: #e8b04a;

  color-scheme: dark;
  font-family: -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Hiragino Sans GB', 'Segoe UI', sans-serif;
  color: var(--text);
  background: var(--bg);
  line-height: 1.6;
}

* { box-sizing: border-box; }
body { margin: 0; }

button, select, input {
  font: inherit;
  color: inherit;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 6px 12px;
}
button { cursor: pointer; }
button:hover { border-color: var(--accent); }
button.link {
  border: 0;
  background: none;
  color: var(--accent);
  padding: 0 4px;
  text-decoration: underline;
}

.app-header {
  display: flex;
  align-items: center;
  gap: 24px;
  padding: 12px 24px;
  border-bottom: 1px solid var(--border);
}
.brand { font-weight: 700; letter-spacing: 0.02em; }
.app-header nav { display: flex; gap: 16px; }
.app-header nav a {
  color: var(--text-dim);
  text-decoration: none;
  padding: 4px 2px;
  border-bottom: 2px solid transparent;
}
.app-header nav a.active {
  color: var(--text);
  border-bottom-color: var(--accent);
}

.app-main {
  max-width: 1000px;
  margin: 0 auto;
  padding: 24px;
}
.page h1 { margin: 0 0 12px; font-size: 24px; }
.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  margin: 12px 0;
}
.toolbar label { display: flex; align-items: center; gap: 6px; }
.card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 12px;
}
.muted { color: var(--text-dim); }
.error { color: var(--bad); }
code {
  background: var(--surface);
  padding: 1px 6px;
  border-radius: 4px;
}

@media (max-width: 767px) {
  .app-header { padding: 10px 16px; gap: 16px; }
  .app-main { padding: 16px; }
}
```

- [ ] **Step 2: 音名 / 级数切换组件**

`src/components/LabelModeToggle/LabelModeToggle.tsx`：

```tsx
import { useProgress } from '../../store/useProgress';
import type { LabelMode } from '../../store/progress';
import './LabelModeToggle.css';

const OPTIONS: { value: LabelMode; text: string }[] = [
  { value: 'name', text: '音名' },
  { value: 'degree', text: '级数' },
];

/** 音名 / 级数切换，设置全站共享并保存在本地 */
export function LabelModeToggle() {
  const { progress, update } = useProgress();
  const mode = progress.settings.labelMode;
  return (
    <div className="segmented" role="group" aria-label="标记显示方式">
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          type="button"
          className={mode === o.value ? 'is-active' : ''}
          aria-pressed={mode === o.value}
          onClick={() => update((p) => ({ ...p, settings: { ...p.settings, labelMode: o.value } }))}
        >
          {o.text}
        </button>
      ))}
    </div>
  );
}
```

`src/components/LabelModeToggle/LabelModeToggle.css`：

```css
.segmented {
  display: inline-flex;
  border: 1px solid var(--border);
  border-radius: 8px;
  overflow: hidden;
}
.segmented button {
  border: 0;
  border-radius: 0;
  background: transparent;
  padding: 6px 14px;
}
.segmented button.is-active {
  background: var(--accent);
  color: #1c1a17;
}
```

- [ ] **Step 3: 指板练习场页面**

`src/pages/PlaygroundPage.tsx`：

```tsx
import { useState } from 'react';
import { playNote } from '../audio/engine';
import { Fretboard } from '../components/Fretboard/Fretboard';
import { LabelModeToggle } from '../components/LabelModeToggle/LabelModeToggle';
import { noteSetMarks } from '../marks';
import { prettyNote } from '../theory/notes';
import { scaleNotes, type ScaleType } from '../theory/scales';
import { useProgress } from '../store/useProgress';
import './PlaygroundPage.css';

const TONICS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
type Display = 'note' | ScaleType;
const DISPLAYS: { value: Display; text: string }[] = [
  { value: 'note', text: '单个音' },
  { value: 'major', text: '大调音阶' },
  { value: 'minor', text: '小调音阶' },
  { value: 'major pentatonic', text: '大调五声' },
  { value: 'minor pentatonic', text: '小调五声' },
];

/** 临时页面：课程上线前，用来检查指板能标出任意音和音阶 */
export function PlaygroundPage() {
  const { progress } = useProgress();
  const [tonic, setTonic] = useState('G');
  const [display, setDisplay] = useState<Display>('note');
  const [audioError, setAudioError] = useState(false);
  const notes = display === 'note' ? [tonic] : scaleNotes(tonic, display);
  const marks = noteSetMarks(notes, tonic, progress.settings.labelMode);

  return (
    <section className="page">
      <h1>指板练习场</h1>
      <p className="muted">课程还在路上。先在这里看看任意一个音、一个音阶铺在指板上是什么样子，点指板上的格子可以听音。</p>
      <div className="toolbar">
        <label>
          主音
          <select value={tonic} onChange={(e) => setTonic(e.target.value)}>
            {TONICS.map((t) => <option key={t} value={t}>{prettyNote(t)}</option>)}
          </select>
        </label>
        <label>
          显示
          <select value={display} onChange={(e) => setDisplay(e.target.value as Display)}>
            {DISPLAYS.map((d) => <option key={d.value} value={d.value}>{d.text}</option>)}
          </select>
        </label>
        <LabelModeToggle />
      </div>
      <p className="notes-line">{notes.map(prettyNote).join(' · ')}</p>
      <div className="card">
        <Fretboard marks={marks} onPositionClick={async (pos) => setAudioError(!(await playNote(pos)))} />
      </div>
      {audioError && <p className="error">无法播放声音</p>}
    </section>
  );
}
```

`src/pages/PlaygroundPage.css`：

```css
.notes-line {
  font-size: 18px;
  letter-spacing: 0.04em;
}
```

- [ ] **Step 4: 入口和路由**

`src/main.tsx` 整个替换为：

```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router';
import { App } from './App';
import { ProgressProvider } from './store/ProgressProvider';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <ProgressProvider>
        <App />
      </ProgressProvider>
    </HashRouter>
  </StrictMode>,
);
```

`src/App.tsx` 整个替换为（Task 8 会加上「工具」）：

```tsx
import { Navigate, NavLink, Route, Routes } from 'react-router';
import { PlaygroundPage } from './pages/PlaygroundPage';

export function App() {
  return (
    <div className="app">
      <header className="app-header">
        <span className="brand">Guitar Lab</span>
        <nav>
          <NavLink to="/learn/0">课程</NavLink>
        </nav>
      </header>
      <main className="app-main">
        <Routes>
          <Route path="/" element={<Navigate to="/learn/0" replace />} />
          <Route path="/learn/*" element={<PlaygroundPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}
```

- [ ] **Step 5: 浏览器预览配置**

`.claude/launch.json`：

```json
{
  "version": "0.0.1",
  "configurations": [
    {
      "name": "guitar-lab",
      "runtimeExecutable": "npm",
      "runtimeArgs": ["run", "dev", "--", "--port", "5173", "--strictPort"],
      "port": 5173
    }
  ]
}
```

- [ ] **Step 6: 测试、类型检查、lint**

Run：`cd ~/guitar-lab && npx vitest run && npm run build && npx oxlint`
Expected：58 个测试 PASS；打包成功；oxlint 没有输出、退出码 0。

- [ ] **Step 7: 在浏览器里验证**

启动开发服务器（在 Claude 桌面应用里用 `preview_start`，name 填 `guitar-lab`；或者在终端运行 `npm run dev`），打开 `http://localhost:5173/`。逐条确认：
1. 地址自动跳到 `#/learn/0`，显示「指板练习场」，顶部导航「课程」高亮。
2. 默认主音 G、显示「单个音」：指板上所有 G 是红色圆点，第 6 弦 3 品有一个。
3. 「显示」选「小调五声」、主音选 A：指板上出现 A C D E G，主音 A 是红色。
4. 点「级数」：标签变成 `1 ♭3 4 5 ♭7`。刷新页面后仍然是「级数」（设置存进了 localStorage）。
5. 点指板上任意格子能听到拨弦声，页面没有出现「无法播放声音」。
6. 开发者工具控制台没有报错。

- [ ] **Step 8: 提交**

```bash
cd ~/guitar-lab
git add -A
git commit -m "Add app shell, label toggle and fretboard playground page

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 8: 查和弦工具页

**Files:**
- Create：`src/pages/ChordToolPage.tsx`、`src/pages/ChordToolPage.css`
- Modify（整个替换）：`src/App.tsx`

**Interfaces:**
- Consumes：`chordInfo`、`searchVoicings`、`voicingRange`、`voicingStartFret`、`voicingMarks`、`chordToneMarks`、`intervalLabel`、`prettyNote`、`strum`、`playNote`、`Fretboard`、`LabelModeToggle`、`useProgress`
- Produces：`<ChordToolPage />`，挂在 `#/tools/chord`；`#/tools` 跳到 `#/tools/chord`

页面行为：
- 输入框默认 `Gm`，边输入边解析（`searchVoicings` 一次只要几毫秒，不用防抖）。
- 认不出：提示「认不出 `xxx`」，附 4 个可点的示例（Gm、Cmaj7、F#m7b5、G/B）。
- 认出了：显示组成音和级数；大指板显示选中的按法（默认第一个）；下面一排按法卡片，卡片上标「开放把位」（含空弦）或「N 品」。点卡片：选中并扫弦。
- 搜不到按法：大指板标出所有组成音的位置，并提示「没找到 4 品内好按的按法」。
- 发声失败：页面底部提示「无法播放声音」。

- [ ] **Step 1: 实现页面**

`src/pages/ChordToolPage.tsx`：

```tsx
import { useMemo, useState } from 'react';
import { playNote, strum } from '../audio/engine';
import { Fretboard } from '../components/Fretboard/Fretboard';
import { LabelModeToggle } from '../components/LabelModeToggle/LabelModeToggle';
import { chordToneMarks, voicingMarks } from '../marks';
import { chordInfo } from '../theory/chords';
import { intervalLabel, prettyNote } from '../theory/notes';
import { useProgress } from '../store/useProgress';
import { voicingRange, voicingStartFret } from '../voicings/range';
import { searchVoicings } from '../voicings/search';
import './ChordToolPage.css';

const EXAMPLES = ['Gm', 'Cmaj7', 'F#m7b5', 'G/B'];

export function ChordToolPage() {
  const { progress } = useProgress();
  const mode = progress.settings.labelMode;
  const [input, setInput] = useState('Gm');
  const [selected, setSelected] = useState(0);
  const [audioError, setAudioError] = useState(false);

  const info = useMemo(() => chordInfo(input), [input]);
  const voicings = useMemo(() => (info ? searchVoicings(input) : []), [info, input]);
  const current = voicings[Math.min(selected, voicings.length - 1)];

  const changeInput = (value: string) => {
    setInput(value);
    setSelected(0);
  };
  const play = async (ok: Promise<boolean>) => setAudioError(!(await ok));

  return (
    <section className="page">
      <h1>查和弦</h1>
      <div className="toolbar">
        <input
          className="chord-input"
          value={input}
          onChange={(e) => changeInput(e.target.value)}
          placeholder="输入和弦，如 Gm"
          aria-label="和弦名"
          spellCheck={false}
        />
        {current && (
          <button type="button" onClick={() => play(strum(current))}>▶ 扫弦</button>
        )}
        <LabelModeToggle />
      </div>

      {!info && input.trim() !== '' && (
        <p className="error">
          认不出 <code>{input}</code>，试试：
          {EXAMPLES.map((ex) => (
            <button key={ex} type="button" className="link" onClick={() => changeInput(ex)}>{ex}</button>
          ))}
        </p>
      )}

      {info && (
        <>
          <p className="chord-tones">
            {info.notes.map((n, i) => (
              <span key={n} className="chord-tone">
                {prettyNote(n)} <small>{intervalLabel(info.intervals[i])}</small>
              </span>
            ))}
            {info.bass && <span className="chord-tone">低音 {prettyNote(info.bass)}</span>}
          </p>

          <div className="card">
            {current ? (
              <Fretboard
                marks={voicingMarks(current, info, mode)}
                voicing={current}
                onPositionClick={(pos) => play(playNote(pos))}
              />
            ) : (
              <>
                <p className="muted">没找到 4 品内好按的按法，下面标出了这个和弦所有音的位置。</p>
                <Fretboard marks={chordToneMarks(info, mode)} onPositionClick={(pos) => play(playNote(pos))} />
              </>
            )}
          </div>

          {voicings.length > 0 && (
            <div className="voicing-list">
              {voicings.map((v, i) => {
                const position = v.frets.includes(0) ? '开放把位' : `${voicingStartFret(v)} 品`;
                return (
                  <button
                    key={v.frets.join(',')}
                    type="button"
                    className={`voicing-card${i === selected ? ' is-active' : ''}`}
                    onClick={() => {
                      setSelected(i);
                      play(strum(v));
                    }}
                  >
                    <Fretboard compact marks={voicingMarks(v, info, mode)} voicing={v} fretRange={voicingRange(v)} />
                    <span>{position}</span>
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}
      {audioError && <p className="error">无法播放声音</p>}
    </section>
  );
}
```

`src/pages/ChordToolPage.css`：

```css
.chord-input {
  font-size: 18px;
  width: 160px;
}
.chord-tones {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.chord-tone {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 999px;
  padding: 4px 12px;
  font-size: 16px;
}
.chord-tone small {
  color: var(--text-dim);
  margin-left: 4px;
}
.voicing-list {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 16px;
}
.voicing-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 8px;
  background: var(--surface);
}
.voicing-card.is-active {
  border-color: var(--accent);
  box-shadow: 0 0 0 1px var(--accent);
}
.voicing-card span {
  font-size: 12px;
  color: var(--text-dim);
}
```

- [ ] **Step 2: 加路由和导航**

`src/App.tsx` 整个替换为：

```tsx
import { Navigate, NavLink, Route, Routes } from 'react-router';
import { ChordToolPage } from './pages/ChordToolPage';
import { PlaygroundPage } from './pages/PlaygroundPage';

export function App() {
  return (
    <div className="app">
      <header className="app-header">
        <span className="brand">Guitar Lab</span>
        <nav>
          <NavLink to="/learn/0">课程</NavLink>
          <NavLink to="/tools/chord">工具</NavLink>
        </nav>
      </header>
      <main className="app-main">
        <Routes>
          <Route path="/" element={<Navigate to="/learn/0" replace />} />
          <Route path="/learn/*" element={<PlaygroundPage />} />
          <Route path="/tools" element={<Navigate to="/tools/chord" replace />} />
          <Route path="/tools/chord" element={<ChordToolPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}
```

- [ ] **Step 3: 测试、类型检查、lint**

Run：`cd ~/guitar-lab && npx vitest run && npm run build && npx oxlint`
Expected：58 个测试 PASS；打包成功；oxlint 退出码 0。

- [ ] **Step 4: 在浏览器里验证**

开发服务器开着的话直接打开 `http://localhost:5173/#/tools/chord`。逐条确认：
1. 顶部导航「工具」高亮。默认 `Gm`：显示 `G 1`、`B♭ ♭3`、`D 5` 三个标签。
2. 大指板显示第一个按法（`310033`，从第 6 弦到第 1 弦）：第 4、3 弦是空弦，它们的点画在琴枕左边。
3. 下面有 7 张按法卡片，第一张标「开放把位」，第二张标「3 品」且画有横按条。
4. 点「3 品」卡片：卡片高亮，大指板上的点滑到 3 品的 E 型横按，同时听到扫弦。
5. 点「级数」：大指板标签变成 `1 5 1 ♭3 5 1`。
6. 输入 `C`：第一张卡片是 `x32010`。输入 `G/B`：组成音后面多一个「低音 B」标签，每个按法的最低音都在 B 上。
7. 输入 `Gmj9x`：出现红字「认不出 Gmj9x」和 4 个示例，点 `Cmaj7` 后输入框变成 Cmaj7 并显示按法。
8. 控制台没有报错。

- [ ] **Step 5: 提交**

```bash
cd ~/guitar-lab
git add -A
git commit -m "Add chord lookup tool page

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

## 完成标准

- `npx vitest run`：10 个测试文件、58 个测试全部通过。
- `npm run build` 和 `npx oxlint` 都没有报错。
- 浏览器里 `#/learn/0`（指板练习场）和 `#/tools/chord`（查和弦）按 Task 7、Task 8 的清单验证通过。
- git 历史里有 8 个任务的提交。

计划 2 从这里接着做：课程框架、两种练习题型、第 0–3 课和 CAGED 滑动动画，并用真正的课程页替换 `PlaygroundPage`。

