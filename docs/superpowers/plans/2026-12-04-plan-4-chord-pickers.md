# Guitar Lab 计划 4：工具页改成点选 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 查和弦页、和弦进行页去掉打字框，全部改成点按钮选择；做完重新发布 artifact。

**Architecture:**
- 选项数据放在 `theory/`，都是纯函数和常量，先写测试：
  - 和弦类型表和根音拼法；
  - 调内七和弦级数；
  - 5 个常用套路（从第 5 课挪出来共用）。
- 页面只是把这些数据渲染成按钮行。复用现有的 `ChordStrip`（一排可换行的按钮）和 `Segmented`；新的全局样式 `.picker-row` 负责「左边小标题、右边按钮」的排版。

**Tech Stack:** 同计划 3：Vite 8、React 19、TypeScript 7、tonal 6、Tone.js 15、Vitest 5、oxlint。不新增依赖。

**设计文档：** `docs/superpowers/specs/2026-12-04-chord-pickers-design.md`

## Global Constraints

- 项目目录 `~/guitar-lab`，在分支 `chord-pickers` 上做（设计文档已经提交在这个分支上）。不推送 GitHub。
- 依赖与素材：不新增 npm 依赖，不下载文件。
- TypeScript：
  - `verbatimModuleSyntax`：只作类型用的 import 写 `import type` 或 `type` 修饰；
  - `noUnusedLocals` / `noUnusedParameters`：删掉用不到的 import。
- `npx oxlint` 必须没有任何输出。
- 音名显示前经过 `prettyNote()`；和弦名显示用新的 `prettyChord()`。
- 手机断点 `max-width: 767px`。
- 每个任务结束提交一次，提交信息结尾加 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`。
- 浏览器验证用 5173 端口的开发服务器，浏览器面板设成 1280×860 再看，手机布局用 `mobile` 预设，看完设回 `desktop`。声音要在页面上真点一下。

## File Structure

```
src/theory/
├── progressions.ts       新：Pattern、POP SAD TWO_FIVE_ONE CANON BLUES、PATTERNS
├── progressions.test.ts  新
├── chords.ts             + ChordType、CHORD_TYPES、rootName、chordSymbolOf、prettyChord
├── chords.test.ts        + 上面这些的测试
├── keys.ts               + MAJOR_SEVENTHS；删 parseProgression、transposeChord
└── keys.test.ts          + MAJOR_SEVENTHS 测试；删对应的两组测试
src/lessons/05-progressions.ts   套路改从 theory/progressions 引入
src/components/ChordStrip/ChordStrip.tsx   + 可选 disabled
src/index.css             + .picker-row / .picker-label / .picker-body
src/pages/ChordToolPage.tsx / .css         根音、类型两排按钮
src/pages/ProgressionToolPage.tsx / .css   套路、加和弦、编辑按钮
```

---

### Task 1: 选项数据（theory）

**Files:**
- Create: `src/theory/progressions.ts`、`src/theory/progressions.test.ts`
- Modify: `src/theory/chords.ts`、`src/theory/chords.test.ts`、`src/theory/keys.ts`、`src/theory/keys.test.ts`、`src/lessons/05-progressions.ts`

**Interfaces:**
- Produces：
  - `type Pattern = { name: string; romans: string[] }`；`POP`、`SAD`、`TWO_FIVE_ONE`、`CANON`、`BLUES: Pattern`；`PATTERNS: readonly Pattern[]`
  - `type ChordType = { suffix: string; text: string; minorish: boolean }`；`CHORD_TYPES: readonly ChordType[]`（12 个）
  - `rootName(pc: number, type: ChordType): string`、`chordSymbolOf(pc: number, type: ChordType): string`、`prettyChord(symbol: string): string`
  - `MAJOR_SEVENTHS: readonly string[]`
- 删除：`parseProgression`、`ParsedProgression`、`transposeChord`

- [ ] **Step 1: 写失败的测试**

`src/theory/progressions.test.ts`：

```ts
import { describe, expect, it } from 'vitest';
import { romanToChords } from './keys';
import { tonicName } from './notes';
import { PATTERNS } from './progressions';

describe('PATTERNS', () => {
  it('五个常用套路，顺序固定', () => {
    expect(PATTERNS.map((p) => p.name)).toEqual(['I–V–vi–IV', 'vi–IV–I–V', 'ii–V–I', '卡农进行', '12 小节布鲁斯']);
    expect(PATTERNS.map((p) => p.romans.length)).toEqual([4, 4, 3, 8, 12]);
  });

  it('每个套路在 12 个大调里都换算得出来', () => {
    for (let pc = 0; pc < 12; pc++) {
      for (const p of PATTERNS) expect(romanToChords(p.romans, tonicName(pc, 'major'))).not.toBeNull();
    }
  });
});
```

`src/theory/chords.test.ts`：第 2 行 import 改成

```ts
import { CHORD_TYPES, chordInfo, chordSymbolOf, prettyChord, rootName, triadSymbol, type ChordType } from './chords';
import { pcOf } from './notes';
```

文件末尾追加：

```ts
describe('查和弦页的和弦类型', () => {
  const type = (suffix: string): ChordType => {
    const t = CHORD_TYPES.find((x) => x.suffix === suffix);
    if (!t) throw new Error(suffix);
    return t;
  };

  it('12 种类型，按钮上的字不重复', () => {
    expect(CHORD_TYPES.map((t) => t.text)).toEqual(['大三', '小三', '7', 'maj7', 'm7', 'sus2', 'sus4', 'add9', 'dim', 'dim7', 'aug', 'm7♭5']);
  });

  it('12 个根音 × 12 种类型拼出来的和弦名都认得，根音对', () => {
    for (let pc = 0; pc < 12; pc++) {
      for (const t of CHORD_TYPES) {
        const symbol = chordSymbolOf(pc, t);
        const info = chordInfo(symbol);
        expect(info, symbol).not.toBeNull();
        expect(pcOf(info?.tonic ?? '')).toBe(pc);
      }
    }
  });

  it('根音拼法跟着类型走：小三一类用升号，其余用降号', () => {
    expect(chordSymbolOf(1, type(''))).toBe('Db');
    expect(chordSymbolOf(1, type('m'))).toBe('C#m');
    expect(chordSymbolOf(8, type('7'))).toBe('Ab7');
    expect(chordSymbolOf(8, type('dim7'))).toBe('G#dim7');
    expect(chordSymbolOf(11, type('m7b5'))).toBe('Bm7b5');
    expect(rootName(3, type('m'))).toBe('Eb');
  });

  it('prettyChord：根音和后缀里的升降号都换成符号', () => {
    expect(prettyChord('Bbm7b5')).toBe('B♭m7♭5');
    expect(prettyChord('F#add9')).toBe('F♯add9');
    expect(prettyChord('Cmaj7')).toBe('Cmaj7');
  });
});
```

`src/theory/keys.test.ts`：
- 第 1–2 行 import 换成：

  ```ts
  import { Key } from 'tonal';
  import { describe, expect, it } from 'vitest';
  import { diatonicChords, MAJOR_SEVENTHS, romanToChord, romanToChords } from './keys';
  import { tonicName } from './notes';
  ```

- 删掉 `describe('parseProgression', ...)` 和 `describe('transposeChord', ...)` 两整段。
- 文件末尾追加：

  ```ts
  describe('MAJOR_SEVENTHS', () => {
    it('12 个大调里换算出来就是 tonal 的调内七和弦', () => {
      for (let pc = 0; pc < 12; pc++) {
        const key = tonicName(pc, 'major');
        expect(romanToChords([...MAJOR_SEVENTHS], key)).toEqual([...Key.majorKey(key).chords]);
      }
    });
  });
  ```

- [ ] **Step 2: 确认测试失败**

Run: `cd ~/guitar-lab && npx vitest run src/theory`
Expected: FAIL：找不到 `./progressions`；`CHORD_TYPES`、`MAJOR_SEVENTHS` 不存在。

- [ ] **Step 3: 套路数据**

`src/theory/progressions.ts`：

```ts
/** 常用和弦进行套路，级数相对大调。第 5 课和和弦进行工具页共用 */
export type Pattern = { name: string; romans: string[] };

export const POP: Pattern = { name: 'I–V–vi–IV', romans: ['I', 'V', 'vi', 'IV'] };
export const SAD: Pattern = { name: 'vi–IV–I–V', romans: ['vi', 'IV', 'I', 'V'] };
export const TWO_FIVE_ONE: Pattern = { name: 'ii–V–I', romans: ['ii', 'V', 'I'] };
export const CANON: Pattern = { name: '卡农进行', romans: ['I', 'V', 'vi', 'iii', 'IV', 'I', 'IV', 'V'] };
export const BLUES: Pattern = {
  name: '12 小节布鲁斯',
  romans: ['I', 'I', 'I', 'I', 'IV', 'IV', 'I', 'I', 'V', 'IV', 'I', 'I'],
};

export const PATTERNS: readonly Pattern[] = [POP, SAD, TWO_FIVE_ONE, CANON, BLUES];
```

`src/lessons/05-progressions.ts`：
- 删掉 `type Pattern = ...` 和 `const POP` 到 `const BLUES` 这几行（第 12–18 行）。
- import 区在 `import { prettyNote, tonicName } from '../theory/notes';` 后面加：

  ```ts
  import { BLUES, CANON, POP, SAD, TWO_FIVE_ONE, type Pattern } from '../theory/progressions';
  ```

- [ ] **Step 4: 和弦类型**

`src/theory/chords.ts`：
- import 里加上 `prettyNote`、`tonicName`（来自 `./notes`；保留原来已经引入的名字）。
- 文件末尾追加：

```ts
/** 查和弦页能选的和弦类型：suffix 是 tonal 认得的写法，text 是按钮上的字，minorish 决定根音用升号还是降号拼 */
export type ChordType = { suffix: string; text: string; minorish: boolean };

export const CHORD_TYPES: readonly ChordType[] = [
  { suffix: '', text: '大三', minorish: false },
  { suffix: 'm', text: '小三', minorish: true },
  { suffix: '7', text: '7', minorish: false },
  { suffix: 'maj7', text: 'maj7', minorish: false },
  { suffix: 'm7', text: 'm7', minorish: true },
  { suffix: 'sus2', text: 'sus2', minorish: false },
  { suffix: 'sus4', text: 'sus4', minorish: false },
  { suffix: 'add9', text: 'add9', minorish: false },
  { suffix: 'dim', text: 'dim', minorish: true },
  { suffix: 'dim7', text: 'dim7', minorish: true },
  { suffix: 'aug', text: 'aug', minorish: false },
  { suffix: 'm7b5', text: 'm7♭5', minorish: true },
];

/** 根音的拼法跟着类型走：小三一类用 C♯、G♯，其余用 D♭、A♭ */
export function rootName(pc: number, type: ChordType): string {
  return tonicName(pc, type.minorish ? 'minor' : 'major');
}

/** 根音 + 类型 → tonal 认得的和弦名，如 'C#m'、'Ab7' */
export function chordSymbolOf(pc: number, type: ChordType): string {
  return rootName(pc, type) + type.suffix;
}

/** 和弦名的显示写法：'Bbm7b5' → 'B♭m7♭5' */
export function prettyChord(symbol: string): string {
  return prettyNote(symbol).replace(/b(?=\d)/g, '♭');
}
```

- [ ] **Step 5: 调内七和弦；删掉不再用的解析和移调**

`src/theory/keys.ts`：
- 第 1–2 行 import 换成 `import { Key, Note } from 'tonal';`（`chordInfo`、`Chord`、`Interval` 只有要删的函数在用）。
- 在 `ROMANS` 定义后面加：

  ```ts
  /** 大调调内七和弦的级数 */
  export const MAJOR_SEVENTHS: readonly string[] = ['Imaj7', 'ii7', 'iii7', 'IVmaj7', 'V7', 'vi7', 'viiø7'];
  ```

- 删掉 `ParsedProgression`、`parseProgression`、`tidy`、`transposeChord`（`romanToChords` 后面的全部内容）。

- [ ] **Step 6: 测试通过，类型检查、lint**

Run: `cd ~/guitar-lab && npx vitest run src/theory src/lessons && npx tsc -b; npx oxlint`
Expected:
- theory 和 lessons 测试全部 PASS；
- `tsc` 只报 `src/pages/ProgressionToolPage.tsx` 找不到 `parseProgression`、`transposeChord`（Task 3 重写这个页面）；
- oxlint 没有输出。

- [ ] **Step 7: 提交**

`tsc` 的报错只在进行页，Task 3 会修，这里先提交：

```bash
cd ~/guitar-lab
git add src/theory src/lessons
git commit -m "Add chord types, diatonic sevenths and shared progression patterns

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 2: 查和弦页改成两排按钮

**Files:**
- Modify: `src/components/ChordStrip/ChordStrip.tsx`、`src/index.css`、`src/pages/ChordToolPage.tsx`、`src/pages/ChordToolPage.css`

**Interfaces:**
- Consumes：`CHORD_TYPES`、`rootName`、`chordSymbolOf`、`prettyChord`（Task 1）。
- Produces：
  - `ChordStrip` 多一个可选 `disabled?: boolean`；
  - 全局 CSS `.picker-row`、`.picker-label`、`.picker-body`。

- [ ] **Step 1: ChordStrip 可以整排禁用**

`src/components/ChordStrip/ChordStrip.tsx`：
- `Props` 里 `onSelect` 后面加：

  ```ts
    /** 整排按钮不能点（例如进行已经满了） */
    disabled?: boolean;
  ```

- 函数签名改成 `export function ChordStrip({ label, chords, active, onSelect, disabled = false }: Props) {`
- `<button` 的属性里加一行 `disabled={disabled}`（放在 `aria-pressed` 后面）。

- [ ] **Step 2: 选择行的样式**

`src/index.css`：在 `.pill-tabs a.is-active, .pill-tabs a.active { ... }` 这段后面加：

```css
/* 一行选择：左边小标题，右边一排会换行的按钮；手机上标题在上 */
.picker-row {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin: 0 0 10px;
}
.picker-label {
  flex: none;
  width: 3.5em;
  padding-top: 10px;
  color: var(--text-dim);
  font-size: 14px;
}
.picker-body {
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex: 1;
  min-width: 0;
}
.picker-row .chord-strip { margin: 0; }
```

在文件末尾的 `@media (max-width: 767px) { ... }` 里加两行：

```css
  .picker-row { flex-direction: column; gap: 4px; }
  .picker-label { width: auto; padding-top: 0; }
```

- [ ] **Step 3: 查和弦页**

`src/pages/ChordToolPage.tsx` 整个换成：

```tsx
import { useMemo, useState } from 'react';
import { playNote, strum } from '../audio/engine';
import { ChordStrip } from '../components/ChordStrip/ChordStrip';
import { Fretboard } from '../components/Fretboard/Fretboard';
import { LabelModeToggle } from '../components/LabelModeToggle/LabelModeToggle';
import { ToolTabs } from '../components/ToolTabs/ToolTabs';
import { chordToneMarks, voicingMarks } from '../marks';
import { CHORD_TYPES, chordInfo, chordSymbolOf, prettyChord, rootName } from '../theory/chords';
import { intervalLabel, prettyNote } from '../theory/notes';
import { useProgress } from '../store/useProgress';
import { voicingPosition, voicingRange } from '../voicings/range';
import { searchVoicings } from '../voicings/search';
import './ChordToolPage.css';

const PCS = Array.from({ length: 12 }, (_, pc) => pc);
/** 默认 G 小三 = Gm */
const DEFAULT_ROOT = 7;
const DEFAULT_TYPE = 1;

export function ChordToolPage() {
  const { progress } = useProgress();
  const mode = progress.settings.labelMode;
  const [rootPc, setRootPc] = useState(DEFAULT_ROOT);
  const [typeIndex, setTypeIndex] = useState(DEFAULT_TYPE);
  const [selected, setSelected] = useState(0);
  const [audioError, setAudioError] = useState(false);

  const type = CHORD_TYPES[typeIndex];
  const symbol = chordSymbolOf(rootPc, type);
  const info = useMemo(() => chordInfo(symbol), [symbol]);
  const voicings = useMemo(() => searchVoicings(symbol), [symbol]);
  const current = voicings[Math.min(selected, voicings.length - 1)];

  // 根音、类型分开设，连点两下也不会用到上一次渲染时的旧值
  const chooseRoot = (pc: number) => {
    setRootPc(pc);
    setSelected(0);
  };
  const chooseType = (t: number) => {
    setTypeIndex(t);
    setSelected(0);
  };
  const play = async (ok: Promise<boolean>) => setAudioError(!(await ok));

  return (
    <section className="page">
      <ToolTabs />
      <h1>查和弦</h1>
      <div className="picker-row">
        <span className="picker-label">根音</span>
        <ChordStrip
          label="根音"
          chords={PCS.map((pc) => ({ name: prettyNote(rootName(pc, type)) }))}
          active={rootPc}
          onSelect={chooseRoot}
        />
      </div>
      <div className="picker-row">
        <span className="picker-label">类型</span>
        <ChordStrip
          label="和弦类型"
          chords={CHORD_TYPES.map((t) => ({ name: t.text }))}
          active={typeIndex}
          onSelect={chooseType}
        />
      </div>
      <div className="toolbar">
        <span className="chord-name">{prettyChord(symbol)}</span>
        {current && (
          <button type="button" onClick={() => play(strum(current))}>▶ 扫弦</button>
        )}
        <LabelModeToggle />
      </div>

      {info && (
        <>
          <p className="chord-tones">
            {info.notes.map((n, i) => (
              <span key={n} className="chord-tone">
                {prettyNote(n)} <small>{intervalLabel(info.intervals[i])}</small>
              </span>
            ))}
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
                const pos = voicingPosition(v);
                const position = pos === 0 ? '开放把位' : `${pos} 品`;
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

`src/pages/ChordToolPage.css`：开头的 `.chord-input { ... }` 换成：

```css
.chord-name {
  min-width: 4.5em;
  font-size: 24px;
  font-weight: 600;
}
```

- [ ] **Step 4: 类型检查、lint**

Run: `cd ~/guitar-lab && npx tsc -b; npx oxlint`
Expected: `tsc` 仍然只报进行页的两个错；oxlint 没有输出。（`npm run build` 要等 Task 3 修好进行页才能过。）

- [ ] **Step 5: 在浏览器里验证**

开发服务器热更新不要求整个项目类型正确，可以直接看。
1. `#/tools/chord`：
   - 根音一排 `C C♯ D E♭ E F F♯ G G♯ A B♭ B`（当前类型是小三），G 高亮；
   - 类型一排 12 个，「小三」高亮；
   - 工具栏大字 `Gm`；组成音 `G 1 · B♭ ♭3 · D 5`；
   - 指板和按法卡片和以前一样。
2. 点「大三」：
   - 根音一排变成 `C D♭ D E♭ … A♭ …`；
   - 大字 `G`。
3. 点 `D♭` + `m7♭5`：
   - 根音按钮变成 C♯；
   - 大字 `C♯m7♭5`。
4. 点「▶ 扫弦」有声音；点按法卡片切换并扫弦。
5. 手机宽度（`mobile`）下：
   - 「根音」「类型」小标题在按钮上方；
   - 按钮换行，不超出屏幕。

  看完设回 `desktop`。

- [ ] **Step 6: 提交**

```bash
cd ~/guitar-lab
git add -A
git commit -m "Chord tool: pick root and chord type with buttons

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: 和弦进行页改成套路 + 调内和弦

**Files:**
- Modify: `src/pages/ProgressionToolPage.tsx`、`src/pages/ProgressionToolPage.css`

**Interfaces:**
- Consumes：
  - `PATTERNS`、`SAD`、`MAJOR_SEVENTHS`、`ROMANS`、`romanToChord`、`romanToChords`、`prettyChord`（Task 1）；
  - `ChordStrip` 的 `disabled`、`.picker-row`（Task 2）。

- [ ] **Step 1: 页面**

`src/pages/ProgressionToolPage.tsx` 整个换成：

```tsx
import { useEffect, useMemo, useState } from 'react';
import { playNote, playProgression, setTempo, stop, strum } from '../audio/engine';
import { BPM_DEFAULT, BPM_MAX, BPM_MIN } from '../audio/schedule';
import { ChordStrip } from '../components/ChordStrip/ChordStrip';
import { Fretboard } from '../components/Fretboard/Fretboard';
import { LabelModeToggle } from '../components/LabelModeToggle/LabelModeToggle';
import { Segmented, type SegmentedOption } from '../components/Segmented/Segmented';
import { ToolTabs } from '../components/ToolTabs/ToolTabs';
import { chordToneMarks, voicingMarks } from '../marks';
import { chordInfo, prettyChord } from '../theory/chords';
import { MAJOR_SEVENTHS, ROMANS, romanToChord, romanToChords } from '../theory/keys';
import { prettyNote, tonicName } from '../theory/notes';
import { PATTERNS, SAD } from '../theory/progressions';
import { useProgress } from '../store/useProgress';
import { nearestChain } from '../voicings/nearest';
import { searchVoicings } from '../voicings/search';
import './ProgressionToolPage.css';

const KEYS = Array.from({ length: 12 }, (_, pc) => tonicName(pc, 'major'));
/** 一串最多几个和弦（12 小节布鲁斯是 12 个） */
const MAX_CHORDS = 16;

type Palette = 'triads' | 'sevenths';
const PALETTE_OPTIONS: SegmentedOption<Palette>[] = [
  { value: 'triads', text: '三和弦' },
  { value: 'sevenths', text: '七和弦' },
];
const PALETTES: Record<Palette, readonly string[]> = { triads: ROMANS.major, sevenths: MAJOR_SEVENTHS };

/** 每个和弦从候选按法里挑离上一个最近的 */
const voicingsFor = (chords: string[]) => nearestChain(chords.map(searchVoicings));

export function ProgressionToolPage() {
  const { progress } = useProgress();
  const mode = progress.settings.labelMode;
  const [romans, setRomans] = useState<string[]>(SAD.romans);
  const [key, setKey] = useState('C');
  const [palette, setPalette] = useState<Palette>('triads');
  const [bpm, setBpm] = useState(BPM_DEFAULT);
  const [loop, setLoop] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [audioError, setAudioError] = useState(false);
  // 离开页面时停掉还在播的进行
  useEffect(() => stop, []);

  const chords = useMemo(() => romanToChords(romans, key) ?? [], [romans, key]);
  const voicings = useMemo(() => voicingsFor(chords), [chords]);
  const at = Math.min(current, Math.max(0, chords.length - 1));
  const info = chords.length ? chordInfo(chords[at]) : null;
  const voicing = voicings[at] ?? null;
  const patternIndex = PATTERNS.findIndex((p) => p.romans.join(' ') === romans.join(' '));
  const full = romans.length >= MAX_CHORDS;

  const play = async (ok: Promise<boolean>) => setAudioError(!(await ok));
  const halt = () => {
    stop();
    setPlaying(false);
  };
  /** 换一串级数，指板显示第 show 个；播放中先停下 */
  const edit = (next: string[], show = 0) => {
    if (playing) halt();
    setRomans(next);
    setCurrent(Math.max(0, show));
  };
  /** 接到最后，并扫一下新加的和弦 */
  const add = (roman: string) => {
    if (full) return;
    const next = [...romans, roman];
    edit(next, next.length - 1);
    const v = voicingsFor(romanToChords(next, key) ?? []).at(-1);
    if (v) play(strum(v));
  };
  const changeKey = (k: string) => {
    if (playing) halt();
    setKey(k);
  };
  const toggle = async () => {
    if (playing) {
      halt();
      return;
    }
    setPlaying(true);
    const ok = await playProgression(voicings, bpm, loop, (i) => (i === null ? setPlaying(false) : setCurrent(i)));
    setAudioError(!ok);
    if (!ok) setPlaying(false);
  };
  const changeBpm = (n: number) => {
    setBpm(n);
    setTempo(n);
  };
  const select = (i: number) => {
    setCurrent(i);
    const v = voicings[i];
    if (!playing && v) play(strum(v));
  };

  return (
    <section className="page">
      <ToolTabs />
      <h1>和弦进行</h1>
      <div className="toolbar">
        <label>
          调
          <select value={key} onChange={(e) => changeKey(e.target.value)}>
            {KEYS.map((k) => (
              <option key={k} value={k}>{prettyNote(k)}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="picker-row">
        <span className="picker-label">套路</span>
        <ChordStrip
          label="常用套路"
          chords={PATTERNS.map((p) => ({ name: p.name }))}
          active={patternIndex < 0 ? null : patternIndex}
          onSelect={(i) => edit(PATTERNS[i].romans)}
        />
      </div>
      <div className="picker-row">
        <span className="picker-label">加和弦</span>
        <div className="picker-body">
          <Segmented label="三和弦或七和弦" options={PALETTE_OPTIONS} value={palette} onChange={setPalette} />
          <ChordStrip
            label="加和弦"
            chords={PALETTES[palette].map((r) => ({ top: r, name: prettyChord(romanToChord(r, key) ?? '') }))}
            active={null}
            disabled={full}
            onSelect={(i) => add(PALETTES[palette][i])}
          />
        </div>
      </div>
      <div className="picker-row">
        <span className="picker-label">进行</span>
        <div className="picker-body">
          {chords.length > 0 ? (
            <ChordStrip
              label="和弦进行"
              chords={chords.map((c, i) => ({ top: romans[i], name: prettyChord(c) }))}
              active={at}
              onSelect={select}
            />
          ) : (
            <p className="muted">还没有和弦：点上面的套路，或者一个个加和弦。</p>
          )}
          <div className="progression-edit">
            <button type="button" disabled={romans.length === 0} onClick={() => edit(romans.slice(0, -1), romans.length - 2)}>
              ⌫ 删最后一个
            </button>
            <button type="button" disabled={romans.length === 0} onClick={() => edit([])}>清空</button>
            {full && <span className="muted">最多 {MAX_CHORDS} 个和弦</span>}
          </div>
        </div>
      </div>

      <div className="toolbar">
        <button type="button" onClick={toggle} disabled={!playing && chords.length === 0}>
          {playing ? '■ 停止' : '▶ 播放'}
        </button>
        <label>
          速度
          <input type="range" min={BPM_MIN} max={BPM_MAX} value={bpm} onChange={(e) => changeBpm(Number(e.target.value))} />
          <span className="bpm">{bpm} bpm</span>
        </label>
        <label>
          <input type="checkbox" checked={loop} disabled={playing} onChange={(e) => setLoop(e.target.checked)} />
          循环
        </label>
        <LabelModeToggle />
      </div>

      {info && (
        <div className="card">
          {voicing ? (
            <Fretboard marks={voicingMarks(voicing, info, mode)} voicing={voicing} onPositionClick={(pos) => play(playNote(pos))} />
          ) : (
            <>
              <p className="muted">没找到 4 品内好按的按法，下面标出了这个和弦所有音的位置。</p>
              <Fretboard marks={chordToneMarks(info, mode)} onPositionClick={(pos) => play(playNote(pos))} />
            </>
          )}
        </div>
      )}
      {audioError && <p className="error">无法播放声音</p>}
      <p className="muted">点「套路」换一整串，点「加和弦」接到最后。和弦按级数记，换调时整串一起移过去。</p>
    </section>
  );
}
```

`src/pages/ProgressionToolPage.css`：开头的 `.progression-input { ... }` 换成：

```css
.progression-edit {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
```

- [ ] **Step 2: 测试、打包、lint**

Run: `cd ~/guitar-lab && npx vitest run && npm run build && npx oxlint`
Expected：测试全部 PASS；打包成功（`tsc` 不再报错）；oxlint 没有输出。

- [ ] **Step 3: 在浏览器里验证**

1. `#/tools/progression`：
   - 调 C；
   - 套路一排 5 个，`vi–IV–I–V` 高亮；
   - 加和弦一排 `I C`、`ii Dm`、`iii Em`、`IV F`、`V G`、`vi Am`、`vii° Bdim`；
   - 进行 `vi Am`、`IV F`、`I C`、`V G`，指板是开放 Am。
2. 真点「▶ 播放」：每 3 秒换一个和弦，循环。播放中点「卡农进行」：
   - 停下；
   - 进行变成 8 个；
   - 「卡农进行」高亮。
3. 点「清空」：
   - 提示「还没有和弦……」；
   - 播放按钮变灰；
   - 没有套路高亮。
4. 切「七和弦」，依次点 `ii7 Dm7`、`V7 G7`、`Imaj7 Cmaj7`：
   - 每点一下扫一次；
   - 进行 3 个，指板显示最后加的 Cmaj7；
   - 播放能放。
5. 调换成 G：进行变成 `Am7 D7 Gmaj7`，加和弦那排也换成 G 调的和弦。
6. 「⌫ 删最后一个」：剩 `Am7 D7`。
7. 点「12 小节布鲁斯」，再连点加和弦直到 16 个：
   - 加和弦按钮变灰；
   - 出现「最多 16 个和弦」。
8. 手机宽度：
   - 小标题在上；
   - 按钮换行不超出屏幕（用计划 3 Task 9 的溢出检查脚本）。

   看完设回 `desktop`。
9. 控制台没有报错。

- [ ] **Step 4: 提交**

```bash
cd ~/guitar-lab
git add -A
git commit -m "Progression tool: build progressions from presets and diatonic chords

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4: 文档、重新发布、收尾

**Files:**
- Modify: `README.md`、`docs/superpowers/specs/2026-12-04-guitar-lab-design.md`

- [ ] **Step 1: README**

「## 内容」里两条工具说明换成：

```markdown
  - `#/tools/chord` 查和弦：点选根音和类型，看全琴颈按法，听扫弦；
  - `#/tools/progression` 和弦进行：点常用套路或调内和弦拼一串，循环播放，换调。
```

- [ ] **Step 2: 设计文档**

`docs/superpowers/specs/2026-12-04-guitar-lab-design.md`：
1. 「### 5.2 theory/」接口代码块里删掉 `parseProgression` 和 `transposeChord` 两行，加上：

   ```ts
   MAJOR_SEVENTHS: readonly string[]                    // Imaj7 ii7 iii7 IVmaj7 V7 vi7 viiø7
   CHORD_TYPES: readonly ChordType[]                    // 查和弦页的 12 种类型
   chordSymbolOf(pc: number, type: ChordType): string   // 根音拼法跟着类型：小三一类用 C♯ G♯，其余用 D♭ A♭
   prettyChord(symbol: string): string                  // 'Bbm7b5' → 'B♭m7♭5'
   PATTERNS: readonly Pattern[]                         // 5 个常用套路（theory/progressions.ts），第 5 课和进行页共用
   ```

2. 「## 8. 工具页」：
   - 查和弦第一条「输入框接受 tonal 能解析的和弦符号……」换成：`- 点选：根音一排 12 个按钮，类型一排 12 个（大三、小三、7、maj7、m7、sus2、sus4、add9、dim、dim7、aug、m7♭5）。不打字，不支持斜杠和弦。`
   - 进行播放器第一条「输入和弦名序列……」换成：`- 选调；点「套路」（第 5 课的 5 个）换一整串，或者点「加和弦」（调内三和弦 / 七和弦，可切换）接到最后；「⌫ 删最后一个」「清空」；最多 16 个。进行按级数存，换调整串跟着移。`
   - 进行播放器第二条里「「调」下拉兼做换调：输入级数时只换调，输入和弦名时把整串和弦一起移过去。」删掉。
3. 文件末尾加一行：`- 计划 4（2026-12-04）：工具页改成点选，设计见 docs/superpowers/specs/2026-12-04-chord-pickers-design.md`

- [ ] **Step 3: 打包、检查 dist**

Run:

```bash
cd ~/guitar-lab && rm -rf dist && npx vitest run && npm run build && npx oxlint && find dist -type f | sort
grep -o 'https\?://[a-zA-Z0-9./_-]*' dist/assets/index-*.js | sort -u
```

Expected:
- 17 个文件（js、css 的文件名 hash 变了）；
- 网址列表和计划 3 发布时一样，没有新的外部地址。

- [ ] **Step 4: 重新发布到同一个 artifact**

`mcp__claude-artifacts__publish_files`：
- `slug: "dde4ebae-53db-4aaf-9863-3881d2ee8d2f"`；
- `base_version` 是上次发布返回的 version（或者先 `get_artifact` 取当前的）；
- `mode: "replace"`（删掉旧 hash 的 js、css）；
- `files` 是 dist 里全部 17 个文件。

发布后请用户打开链接确认两个工具页。

- [ ] **Step 5: 提交、收尾**

```bash
cd ~/guitar-lab
git add -A
git commit -m "Update README and design doc for click-to-pick tools

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

然后用 superpowers:finishing-a-development-branch 问用户怎么合并。

---

## 完成标准

- 测试全部通过，`npm run build` 成功，`npx oxlint` 没有输出。
- 两个工具页没有打字框，按 Task 2、3 的清单验证通过（电脑和手机宽度）。
- artifact 已更新，用户确认能用。
