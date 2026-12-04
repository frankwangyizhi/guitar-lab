# Guitar Lab 计划 3：查调、和弦进行、第 4–6 课、手机布局、发布 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 补齐设计文档剩下的部分：
- 两个工具页：查调 `#/tools/key`、和弦进行播放器 `#/tools/progression`；
- 第 4–6 课：调内和弦、和弦进行、音阶指型；
- 手机布局；
- `npm run build` 后把 `dist/` 发布成 Claude 私人 artifact。

**Architecture:**
- **乐理、按法都是纯函数，先写测试。**
  - `theory/keys.ts`：调内和弦、级数 → 和弦名、解析和弦进行输入、移调；
  - `voicings/nearest.ts`：就近选按法；
  - `voicings/scaleBoxes.ts`：五声 box / 大调音阶位置模板。
- **发声用 Tone.Transport 排程。** `playProgression` 每拍下扫一次，用定时器对准声音响起的时刻，把「现在是第几个和弦」同步回界面。小节数、速度范围这些可测的部分放在 `audio/schedule.ts`。
- **课程框架小幅扩展：**
  - 新控件「级数」；
  - 步骤画面可带一行随控件变化的说明（`caption`）和一段和弦进行（`progression`）；
  - 四选一可带一段进行做听辨题。
- **第 4–6 课仍然只是数据 + `view` 纯函数。** 课程里的按法都来自 CAGED 模板（不调用 `searchVoicings`），所以通用测试可以把 12 个根音 × 大小三 × 5 个指型 × 7 个级数 × 音名/级数全部跑一遍。

**Tech Stack:** 同计划 1、2：
- Vite 8、React 19、TypeScript 7、react-router 7（HashRouter）
- tonal 6（这次用到 `Key`）、Tone.js 15（这次用到 `Transport`）
- Vitest 5、oxlint

不新增任何依赖。

**设计文档：** `docs/superpowers/specs/2026-12-04-guitar-lab-design.md`，本计划对应「开发顺序」的第 5–7 步。

**这份计划里的代码都先在一个临时 worktree 里实现过一遍：** 测试全过（200 个），`tsc -b` 和 `oxlint` 干净，浏览器里电脑和手机宽度都看过。照抄即可；和实际结果对不上时停下来查原因，不要硬改测试。

## Global Constraints

- **分支：** 项目目录 `~/guitar-lab`，从 `main` 拉分支 `plan-3-tools-lessons` 做，全部验证后再合回 `main`。不推送 GitHub。
- **依赖与素材：** 不新增 npm 依赖，不下载新的文件。
- **TypeScript 配置：**
  - 开着 `verbatimModuleSyntax`：只作类型用的 import 必须写 `import type` 或 `type` 修饰。
  - 开着 `erasableSyntaxOnly`：不能用 `enum` 和 `namespace`。
  - 开着 `noUnusedLocals` / `noUnusedParameters`：每个任务结束时 import 必须正好是用到的那些（所以 `lessons/helpers.ts` 的 import 在 Task 6、7、8 各给一次完整版本）。
- **oxlint：** 开着 React 的这些规则：
  - `exhaustive-deps`；
  - `purity`：渲染过程中不能调用 `Date.now()` / `Math.random()`；
  - `refs`：渲染过程中不能读写 `ref.current`；
  - `set-state-in-effect`、`set-state-in-render`；
  - `static-components`、`only-export-components`。

  验收要求是 `npx oxlint` 没有任何输出。
- **弦和品：** 弦的编号 0 = 第 6 弦（低音 E），5 = 第 1 弦（高音 E）。界面上说「第 N 弦」时，N = 6 − string。品取 0–15。
- **音名拼写：** 来自 tonal，显示前一律经过 `prettyNote()`。根音的拼法用 `tonicName()`：
  - 大三/大调：`C D♭ D E♭ E F F♯ G A♭ A B♭ B`；
  - 小三/小调：`C C♯ D E♭ E F F♯ G G♯ A B♭ B`。
- **级数记号：**
  - 大写 = 大三，小写 = 小三，`°` = 减三；
  - 调内和弦：大调 `I ii iii IV V vi vii°`，小调（自然小调）`i ii° III iv v VI VII`；
  - 输入的级数一律相对大调音阶，所以小调的 ♭III 要写成 `bIII`。
- **和弦进行：** 每个和弦一小节（4 拍），每拍下扫一次。速度范围 40–160 bpm：工具页默认 80，课程演示 100，听辨题 120。
- **文字：** 界面文字用中文，乐理术语保留英文写法（CAGED、box、G minor）。
- **样式：** 普通 CSS + CSS 变量，每个组件或页面一个 CSS 文件；手机断点 `max-width: 767px`。
- **依赖方向：** `pages → lessons / exercises → marks → components + theory + voicings`。
  - `exercises/` 不 import `lessons/` 和 `store/`。
  - `theory/`、`voicings/` 不 import React。
- **过关规则：** 每轮练习 5 题，答对 ≥ 4 题就把该课标记为完成。
- **提交：** 每个任务结束提交一次 git，提交信息结尾加一行：`Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`。
- **浏览器验证：**
  - 开发服务器通常已经在 5173 端口跑着（用户的终端里 `npm run dev`）；没开的话，在 `~/guitar-lab` 里跑 `npm run dev`。
  - 浏览器面板里用 `resize_window` 设成 1280×860 再看；手机布局用 `mobile` 预设；看完都要设回 `desktop`。
  - 声音要先在页面上真点一下（不是脚本 `click()`），浏览器才允许出声。
- **发布：** 只发布成 Claude 私人 artifact（发布后只有用户自己能看到），由用户自己决定要不要分享。

## File Structure

```
src/
├── theory/
│   └── keys.ts              新：ROMANS、diatonicChords、romanToChord(s)、parseProgression、transposeChord
├── voicings/
│   ├── caged.ts             cagedVoicing 多一个可选参数 rootFret（指定根音放在第几品）
│   ├── nearest.ts           新：avgFret、pickNearest、nearestChain
│   └── scaleBoxes.ts        新：10 个五声 box 模板、scaleBox（五声 box / 大调音阶位置 + 对齐的和弦）
├── audio/
│   ├── schedule.ts          + BEATS_PER_CHORD、BPM_*、clampBpm、progressionBeats
│   └── engine.ts            + playProgression、setTempo；stop 也停走带，没出过声时什么也不做
├── components/
│   ├── ChordStrip/          新：一排和弦按钮（上面小字级数，下面和弦名）
│   └── ToolTabs/            新：三个工具页顶部的切换
├── exercises/
│   ├── types.ts             ChoiceQuestion + progression（听辨题）
│   └── ChoiceQuiz.tsx       「听一下」能放一段进行；换题时停掉声音
├── lessons/
│   ├── types.ts             Control + 'degree'；StepState + degree；StepView + caption、progression；ProgressionChord
│   ├── helpers.ts           + mustChordInfo、triadKind、playableCaged、chordVoicing、progressionChords、mustBox
│   ├── 04-diatonic.ts       第 4 课 调内和弦
│   ├── 05-progressions.ts   第 5 课 和弦进行
│   ├── 06-scale-boxes.ts    第 6 课 音阶指型
│   ├── index.ts             LESSONS 加到 7 课
│   └── lessons.test.ts      通用检查加上级数和进行；第 4–6 课的具体检查
├── pages/
│   ├── KeyToolPage.tsx      新：查调
│   ├── ProgressionToolPage.tsx / .css   新：和弦进行播放器
│   ├── ChordToolPage.tsx    顶部加工具切换
│   ├── LessonPage.tsx / .css  手机上目录换成下拉菜单；步骤标签改用全局 pill-tabs 样式
│   └── lesson/StepPanel.tsx 级数控件、说明行、和弦进行播放
├── App.tsx                  两个新路由；顶部「工具」链接改成 #/tools
└── index.css                pill-tabs；手机上的边距和输入框字号
index.html                   <!doctype html> 改成 <!DOCTYPE html>（artifact 要求）
```

---

### Task 1: 乐理：调内和弦、级数、和弦进行输入、移调

**Files:**
- Create: `src/theory/keys.ts`
- Test: `src/theory/keys.test.ts`

**Interfaces:**
- Consumes（已有）：`chordInfo(symbol): ChordInfo | null`；tonal 的 `Key`、`Note`、`Chord`、`Interval`。
- Produces：
  - `type KeyMode = 'major' | 'minor'`
  - `type DiatonicChord = { roman: string; symbol: string }`
  - `ROMANS: Record<KeyMode, readonly string[]>`
  - `diatonicChords(tonic: string, mode: KeyMode): DiatonicChord[]`（7 个，小调用自然小调）
  - `romanToChord(token: string, key: string): string | null`
  - `romanToChords(romans: string[], key: string): string[] | null`
  - `type ParsedProgression = { ok: true; kind: 'roman' | 'names'; tokens: string[]; chords: string[] } | { ok: false; bad: string }`
  - `parseProgression(text: string, key: string): ParsedProgression`
  - `transposeChord(symbol: string, from: string, to: string): string | null`

- [ ] **Step 1: 开分支，先提交计划文档本身**

```bash
cd ~/guitar-lab && git checkout main && git checkout -b plan-3-tools-lessons
git add docs/superpowers/plans/2026-12-04-plan-3-tools-lessons-publish.md
git commit -m "Add plan 3: key and progression tools, lessons 4-6, mobile, publish

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

- [ ] **Step 2: 写失败的测试**

`src/theory/keys.test.ts`：

```ts
import { describe, expect, it } from 'vitest';
import { diatonicChords, parseProgression, romanToChord, romanToChords, transposeChord } from './keys';

describe('diatonicChords', () => {
  it('G 大调：第 6 个是 Em', () => {
    expect(diatonicChords('G', 'major').map((c) => c.symbol)).toEqual(['G', 'Am', 'Bm', 'C', 'D', 'Em', 'F#dim']);
    expect(diatonicChords('G', 'major')[5]).toEqual({ roman: 'vi', symbol: 'Em' });
  });
  it('D 大调：第 7 个是 C♯dim', () => {
    expect(diatonicChords('D', 'major')[6]).toEqual({ roman: 'vii°', symbol: 'C#dim' });
  });
  it('小调用自然小调：i ii° III iv v VI VII', () => {
    expect(diatonicChords('A', 'minor')).toEqual([
      { roman: 'i', symbol: 'Am' },
      { roman: 'ii°', symbol: 'Bdim' },
      { roman: 'III', symbol: 'C' },
      { roman: 'iv', symbol: 'Dm' },
      { roman: 'v', symbol: 'Em' },
      { roman: 'VI', symbol: 'F' },
      { roman: 'VII', symbol: 'G' },
    ]);
  });
  it('降号调用降号拼写', () => {
    expect(diatonicChords('Db', 'major').map((c) => c.symbol)).toEqual(['Db', 'Ebm', 'Fm', 'Gb', 'Ab', 'Bbm', 'Cdim']);
  });
});

describe('romanToChords', () => {
  it('vi IV I V 在 C 调是 Am F C G', () => {
    expect(romanToChords(['vi', 'IV', 'I', 'V'], 'C')).toEqual(['Am', 'F', 'C', 'G']);
  });
  it('大写是大三，小写是小三，° 或 o 是减三', () => {
    expect(romanToChords(['I', 'ii', 'vii°', 'viio'], 'C')).toEqual(['C', 'Dm', 'Bdim', 'Bdim']);
  });
  it('7、maj7、ø7、°7 后缀', () => {
    expect(romanToChords(['V7', 'ii7', 'Imaj7', 'viiø7', 'vii°7'], 'C')).toEqual(['G7', 'Dm7', 'Cmaj7', 'Bm7b5', 'Bdim7']);
  });
  it('b / ♭ / # 前缀：相对大调音阶降、升半音', () => {
    expect(romanToChord('bVII', 'G')).toBe('F');
    expect(romanToChord('♭VI', 'E')).toBe('C');
    expect(romanToChord('bIII', 'A')).toBe('C');
    expect(romanToChord('#iv°', 'C')).toBe('F#dim');
  });
  it('调外和弦的根音不拼成 C♭ 这类', () => {
    expect(romanToChord('bVII', 'Db')).toBe('B');
  });
  it('大小写混写、超过 VII、调名不对都认不出', () => {
    expect(romanToChord('Vi', 'C')).toBeNull();
    expect(romanToChord('VIII', 'C')).toBeNull();
    expect(romanToChord('I', 'H')).toBeNull();
    expect(romanToChords(['I', 'Vi'], 'C')).toBeNull();
  });
});

describe('parseProgression', () => {
  it('和弦名：空格、逗号、竖线都能隔开', () => {
    expect(parseProgression('Am, F | C G', 'C')).toEqual({
      ok: true, kind: 'names', tokens: ['Am', 'F', 'C', 'G'], chords: ['Am', 'F', 'C', 'G'],
    });
  });
  it('第一个记号是级数就整串按级数解析，横线也能隔开', () => {
    expect(parseProgression('vi–IV–I–V', 'G')).toEqual({
      ok: true, kind: 'roman', tokens: ['vi', 'IV', 'I', 'V'], chords: ['Em', 'C', 'G', 'D'],
    });
  });
  it('斜杠和弦、七和弦', () => {
    expect(parseProgression('G/B Em7 Cmaj7', 'C')).toMatchObject({ ok: true, chords: ['G/B', 'Em7', 'Cmaj7'] });
  });
  it('认不出的记号原样报出来；级数和和弦名不能混写', () => {
    expect(parseProgression('Am F X G', 'C')).toEqual({ ok: false, bad: 'X' });
    expect(parseProgression('vi IV Am', 'C')).toEqual({ ok: false, bad: 'Am' });
  });
  it('空输入是空序列', () => {
    expect(parseProgression('   ', 'C')).toEqual({ ok: true, kind: 'names', tokens: [], chords: [] });
  });
});

describe('transposeChord', () => {
  it('按两个调之间的音程移，拼写跟着新调走', () => {
    expect(transposeChord('Am', 'C', 'E')).toBe('C#m');
    expect(transposeChord('Em', 'G', 'Db')).toBe('Bbm');
    expect(transposeChord('F#m7b5', 'A', 'C')).toBe('Am7b5');
  });
  it('斜杠和弦的低音一起移', () => {
    expect(transposeChord('G/B', 'G', 'D')).toBe('D/F#');
  });
  it('认不出返回 null', () => {
    expect(transposeChord('xyz', 'C', 'D')).toBeNull();
  });
});
```

- [ ] **Step 3: 确认测试失败**

Run: `cd ~/guitar-lab && npx vitest run src/theory/keys.test.ts`
Expected: FAIL，提示找不到 `./keys`。

- [ ] **Step 4: 实现**

`src/theory/keys.ts`：

```ts
import { Chord, Interval, Key, Note } from 'tonal';
import { chordInfo } from '../theory/chords';

export type KeyMode = 'major' | 'minor';
export type DiatonicChord = { roman: string; symbol: string };

/** 调内 7 个和弦的级数记号：大写 = 大三，小写 = 小三，° = 减三 */
export const ROMANS: Record<KeyMode, readonly string[]> = {
  major: ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'],
  minor: ['i', 'ii°', 'III', 'iv', 'v', 'VI', 'VII'],
};

/** 调内的 7 个三和弦（小调用自然小调），如 G 大调 → G Am Bm C D Em F#dim */
export function diatonicChords(tonic: string, mode: KeyMode): DiatonicChord[] {
  const triads = mode === 'major' ? Key.majorKey(tonic).triads : Key.minorKey(tonic).natural.triads;
  return triads.map((symbol, i) => ({ roman: ROMANS[mode][i], symbol }));
}

const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
/** 大调音阶各级离主音的音程；级数记号一律相对大调音阶，小调的 ♭III 要写出 b */
const DEGREE_IVLS = ['1P', '2M', '3M', '4P', '5P', '6M', '7M'];
const ROMAN_RE = /^(b|♭|#|♯)?(VII|VI|V|IV|III|II|I|vii|vi|v|iv|iii|ii|i)(maj7|°7|o7|ø7|°|o|ø|7)?$/;

function chordType(upper: boolean, suffix: string): string {
  if (suffix === '°' || suffix === 'o') return 'dim';
  if (suffix === '°7' || suffix === 'o7') return 'dim7';
  if (suffix === 'ø' || suffix === 'ø7') return 'm7b5';
  if (suffix === '7') return upper ? '7' : 'm7';
  if (suffix === 'maj7') return upper ? 'maj7' : 'mMaj7';
  return upper ? '' : 'm';
}

/** 'vi' + 'C' → 'Am'；'bVII' + 'G' → 'F'；认不出返回 null */
export function romanToChord(token: string, key: string): string | null {
  const m = ROMAN_RE.exec(token);
  if (!m || Note.get(key).empty) return null;
  const [, acc = '', numeral, suffix = ''] = m;
  const upper = numeral === numeral.toUpperCase();
  let root = Note.transpose(key, DEGREE_IVLS[NUMERALS.indexOf(numeral.toUpperCase())]);
  if (acc) {
    root = Note.transpose(root, acc === 'b' || acc === '♭' ? '-1A' : '1A');
    // 调外和弦的根音避开 C♭、E♯、重升重降这类拼法
    if (/^(Cb|Fb|E#|B#)$|bb|##/.test(root)) root = Note.simplify(root);
  }
  return root + chordType(upper, suffix);
}

/** 级数序列 → 和弦名序列；有一个认不出就返回 null */
export function romanToChords(romans: string[], key: string): string[] | null {
  const out: string[] = [];
  for (const r of romans) {
    const c = romanToChord(r, key);
    if (c === null) return null;
    out.push(c);
  }
  return out;
}

export type ParsedProgression =
  | { ok: true; kind: 'roman' | 'names'; tokens: string[]; chords: string[] }
  | { ok: false; bad: string };

/** 用空格、逗号、竖线或横线隔开的和弦序列。第一个记号是级数就整串按级数解析，否则按和弦名解析 */
export function parseProgression(text: string, key: string): ParsedProgression {
  const tokens = text.split(/[\s,|–—-]+/).filter(Boolean);
  if (tokens.length > 0 && ROMAN_RE.test(tokens[0])) {
    const chords: string[] = [];
    for (const t of tokens) {
      const c = romanToChord(t, key);
      if (c === null) return { ok: false, bad: t };
      chords.push(c);
    }
    return { ok: true, kind: 'roman', tokens, chords };
  }
  const bad = tokens.find((t) => chordInfo(t) === null);
  if (bad !== undefined) return { ok: false, bad };
  return { ok: true, kind: 'names', tokens, chords: tokens };
}

const tidy = (n: string) => (/bb|##/.test(n) ? Note.simplify(n) : n);

/** 把一个和弦从 from 调移到 to 调：'Am' 从 C 到 E → 'C#m'。认不出返回 null */
export function transposeChord(symbol: string, from: string, to: string): string | null {
  if (chordInfo(symbol) === null) return null;
  const [tonic, type, bass] = Chord.tokenize(symbol.trim());
  const ivl = Interval.distance(from, to);
  const move = (n: string) => tidy(Note.transpose(n, ivl));
  return move(tonic) + type + (bass ? `/${move(bass)}` : '');
}
```

要点：
- 级数的正则里，长的写在前面（`VII|VI|V|IV|III|II|I`），大小写不能混写（`Vi` 认不出）。
- `b`/`♭`/`#` 前缀用 tonal 的 `'-1A'` / `'1A'` 再移半音。移出来是 `Cb`、`Fb`、`E#`、`B#` 或带重升重降时换成简单写法：D♭ 调的 bVII 写成 B，不写 C♭。
- 调内和弦本身不做这个简化：F♯ 大调的 vii° 就是 E♯dim，和 tonal 的 `Key` 一致。
- 分隔符：空格、逗号、竖线、`-`、`–`、`—`。

- [ ] **Step 5: 测试通过，类型检查通过**

Run: `cd ~/guitar-lab && npx vitest run src/theory && npx tsc -b`
Expected: 全部 PASS，`tsc` 没有输出。

- [ ] **Step 6: 提交**

```bash
cd ~/guitar-lab
git add src/theory/keys.ts src/theory/keys.test.ts
git commit -m "Add diatonic chords, roman numeral parsing and chord transposition

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 2: 按法：就近选择、指定把位的 CAGED、音阶 box

**Files:**
- Modify: `src/voicings/caged.ts`
- Create: `src/voicings/nearest.ts`、`src/voicings/scaleBoxes.ts`
- Test: `src/voicings/caged.test.ts`、`src/voicings/nearest.test.ts`、`src/voicings/scaleBoxes.test.ts`

**Interfaces:**
- Consumes（已有）：
  - `cagedVoicings(tonic, quality)`、`CAGED_SHAPES`
  - `searchVoicings(symbol)`、`evaluateVoicing(frets, required, bassPc)`、`fingering(frets)`
  - `scaleNotes(tonic, type)`
- Produces：
  - `cagedVoicing(tonic: string, quality: Quality, shape: CagedShape, rootFret?: number): Voicing | null`
  - `avgFret(v: Voicing): number`
  - `pickNearest(candidates: Voicing[], previous: Voicing | null): Voicing | null`
  - `nearestChain(candidates: Voicing[][]): (Voicing | null)[]`
  - `type BoxScale = 'major pentatonic' | 'minor pentatonic' | 'major'`
  - `type ScaleBox = { chord: Voicing; positions: FretPos[] }`
  - `scaleBox(tonic: string, scale: BoxScale, shape: CagedShape): ScaleBox | null`

**模板是怎么来的：**
- 小调五声的 5 个 box 按 A minor 的经典位置量出来：
  - E 形 5–8 品（box 1）；
  - D 形 7–10 品；
  - C 形 9–13 品；
  - A 形 12–15 品（开放把位就是 0–3 品）；
  - G 形 2–5 品。
- 大调五声的每个 box 就是关系小调里下一个字母的 box：C 形 ↔ 关系小调的 A 形，A ↔ G，G ↔ E，E ↔ D，D ↔ C。
- 偏移都相对同名 CAGED 指型的根音品位。原型里对 12 个根音 × 大小三 × 5 个形全部检查过：和弦都在 box 里，五声每根弦 2 个音，跨度不超过 4 品。
- 只有开放的 A、E、D 形（A 大三 A 形、E 大三 E 形、D 大三 D 形）放不下 box（要用到 -1 品），这时和弦、box 一起高 12 品。所以 `cagedVoicing` 要能指定根音品位。

- [ ] **Step 1: 写失败的测试**

`src/voicings/caged.test.ts` 文件末尾追加：

```ts
describe('cagedVoicing 指定根音品位', () => {
  it('开放的 A 形挪到 12 品，变成横按', () => {
    expect(cagedVoicing('A', 'major', 'A', 12)).toEqual({
      frets: [X, 12, 14, 14, 14, 12], rootString: 1, shape: 'A', barre: { fret: 12, fromString: 1, toString: 5 },
    });
  });
  it('那一品上不是这个音、或者放不下，返回 null', () => {
    expect(cagedVoicing('A', 'major', 'A', 11)).toBeNull();
    expect(cagedVoicing('E', 'major', 'E', 24)).toBeNull();
  });
});
```

`src/voicings/nearest.test.ts`：

```ts
import { describe, expect, it } from 'vitest';
import { avgFret, nearestChain, pickNearest } from './nearest';
import { searchVoicings } from './search';
import type { Voicing } from './types';

const X = null;
const v = (frets: (number | null)[]): Voicing => ({ frets, rootString: frets.findIndex((f) => f !== null) });

describe('avgFret', () => {
  it('只算按弦的品，不算空弦和不弹的弦', () => {
    expect(avgFret(v([X, 3, 2, 0, 1, 0]))).toBe(2);
    expect(avgFret(v([0, 0, 0, 0, 0, 0]))).toBe(0);
  });
});

describe('pickNearest', () => {
  const openE = v([0, 2, 2, 1, 0, 0]); // 平均 1.67
  const barreA = v([5, 7, 7, 6, 5, 5]); // 平均 5.83
  it('没有上一个和弦时取第一个', () => {
    expect(pickNearest([barreA, openE], null)).toBe(barreA);
  });
  it('取平均品位离上一个和弦最近的', () => {
    expect(pickNearest([openE, barreA], v([3, 5, 5, 4, 3, 3]))).toBe(barreA); // 3.83：离 5.83 差 2，离 1.67 差 2.17
    expect(pickNearest([openE, barreA], v([X, 3, 2, 0, 1, 0]))).toBe(openE);
  });
  it('一样近时取排在前面的', () => {
    const low = v([X, X, 2, 2, 2, X]);
    const high = v([X, X, 4, 4, 4, X]);
    expect(pickNearest([low, high], v([X, X, 3, 3, 3, X]))).toBe(low);
  });
  it('没有候选返回 null', () => {
    expect(pickNearest([], openE)).toBeNull();
  });
});

describe('nearestChain', () => {
  it('Am F C G 用查和弦的结果：都待在开放把位附近', () => {
    expect(nearestChain(['Am', 'F', 'C', 'G'].map(searchVoicings)).map((c) => c?.frets)).toEqual([
      [X, 0, 2, 2, 1, 0],
      [1, 3, 3, 2, 1, 1],
      [X, 3, 2, 0, 1, 0],
      [3, 2, 0, 0, 0, 3],
    ]);
  });
  it('没有候选的和弦是 null，下一个和弦接着跟前一个有按法的比', () => {
    const c = v([X, 3, 2, 0, 1, 0]);
    const far = v([X, 10, 12, 12, 11, 10]);
    const near = v([X, 3, 5, 5, 5, 3]);
    expect(nearestChain([[c], [], [far, near]])).toEqual([c, null, near]);
  });
});
```

`src/voicings/scaleBoxes.test.ts`：

```ts
import { describe, expect, it } from 'vitest';
import { MAX_FRET, noteAt, type FretPos } from '../theory/fretboard';
import { pcOf, QUALITIES, tonicName } from '../theory/notes';
import { scaleNotes } from '../theory/scales';
import { CAGED_SHAPES } from './caged';
import { scaleBox, type BoxScale } from './scaleBoxes';
import { evaluateVoicing } from './search';

const X = null;
/** 按弦分组的品位，方便和手写的 box 比对 */
const byString = (ps: FretPos[]) => [0, 1, 2, 3, 4, 5].map((s) => ps.filter((p) => p.string === s).map((p) => p.fret));

describe('scaleBox', () => {
  it('A 小调五声 E 形：5–8 品那个最常用的 box，包着 5 品的 Am 横按', () => {
    const b = scaleBox('A', 'minor pentatonic', 'E');
    expect(b?.chord.frets).toEqual([5, 7, 7, 5, 5, 5]);
    expect(byString(b!.positions)).toEqual([[5, 8], [5, 7], [5, 7], [5, 7], [5, 8], [5, 8]]);
  });

  it('G 大调五声 E 形在 2–5 品', () => {
    expect(byString(scaleBox('G', 'major pentatonic', 'E')!.positions)).toEqual([[3, 5], [2, 5], [2, 5], [2, 4], [3, 5], [3, 5]]);
  });

  it('G 大调音阶 E 形：2–5 品里的全部大调音', () => {
    expect(byString(scaleBox('G', 'major', 'E')!.positions)).toEqual([[2, 3, 5], [2, 3, 5], [2, 4, 5], [2, 4, 5], [3, 5], [2, 3, 5]]);
  });

  it('G 小调五声的五个 box 首尾相接，从低到高是 G E D C A', () => {
    const boxes = CAGED_SHAPES.map((shape) => {
      const frets = scaleBox('G', 'minor pentatonic', shape)!.positions.map((p) => p.fret);
      return { shape, lo: Math.min(...frets), hi: Math.max(...frets) };
    }).sort((a, b) => a.lo - b.lo);
    expect(boxes.map((b) => b.shape)).toEqual(['G', 'E', 'D', 'C', 'A']);
    for (let i = 1; i < boxes.length; i++) expect(boxes[i].lo).toBeLessThanOrEqual(boxes[i - 1].hi);
  });

  it('开放的 A 形放不下 box（要用到 -1 品），和弦和 box 一起高 12 品', () => {
    const b = scaleBox('A', 'major pentatonic', 'A');
    expect(b?.chord.frets).toEqual([X, 12, 14, 14, 14, 12]);
    expect(byString(b!.positions)).toEqual([[12, 14], [12, 14], [11, 14], [11, 14], [12, 14], [12, 14]]);
  });

  it('12 个根音 × 三种音阶 × 5 个形：都放得下、都是音阶音、和弦在 box 里且好按、五声每根弦 2 个音、大调每根弦 2–3 个、跨度 ≤ 4 品', () => {
    for (const quality of QUALITIES) {
      const scales: BoxScale[] = quality === 'major' ? ['major pentatonic', 'major'] : ['minor pentatonic'];
      for (const scale of scales) {
        for (let pc = 0; pc < 12; pc++) {
          const tonic = tonicName(pc, quality);
          const pcs = scaleNotes(tonic, scale).map((n) => pcOf(n));
          for (const shape of CAGED_SHAPES) {
            const b = scaleBox(tonic, scale, shape);
            expect(b, `${tonic} ${scale} ${shape}`).not.toBeNull();
            const { chord, positions } = b!;
            expect(positions.every((p) => p.fret >= 0 && p.fret <= MAX_FRET && pcs.includes(noteAt(p).pc))).toBe(true);
            chord.frets.forEach((f, string) => {
              if (f !== null) expect(positions).toContainEqual({ string, fret: f });
            });
            const root = noteAt({ string: chord.rootString, fret: chord.frets[chord.rootString]! }).pc;
            expect(evaluateVoicing(chord.frets, [], root)).not.toBeNull();
            const counts = byString(positions).map((fs) => fs.length);
            if (scale === 'major') expect(counts.every((c) => c >= 2 && c <= 3)).toBe(true);
            else expect(counts).toEqual([2, 2, 2, 2, 2, 2]);
            const frets = positions.map((p) => p.fret);
            expect(Math.max(...frets) - Math.min(...frets)).toBeLessThanOrEqual(4);
          }
        }
      }
    }
  });
});
```

- [ ] **Step 2: 确认测试失败**

Run: `cd ~/guitar-lab && npx vitest run src/voicings`
Expected：
- `nearest.test.ts`、`scaleBoxes.test.ts` FAIL：找不到模块；
- `caged.test.ts` 新加的 2 个用例 FAIL：第 4 个参数被忽略，`cagedVoicing('A', 'major', 'A', 12)` 还是开放 A。

- [ ] **Step 3: `cagedVoicing` 支持指定根音品位**

`src/voicings/caged.ts`：把 `cagedVoicing` 的注释和开头几行

```ts
/** 把一个 CAGED 指型平移到 tonic；放不进 0–15 品时返回 null。平移出开放把位、能横按时带 barre */
export function cagedVoicing(tonic: string, quality: Quality, shape: CagedShape): Voicing | null {
  const pc = pcOf(tonic);
  if (pc === null) return null;
  const t = TEMPLATES[quality][shape];
  const offs = t.offsets.filter((o): o is number => o !== null);
  let r = (((pc - OPEN_MIDI[t.rootString]) % 12) + 12) % 12;
  if (r + Math.min(...offs) < 0) r += 12;
  if (r + Math.max(...offs) > MAX_FRET) r -= 12;
  if (r + Math.min(...offs) < 0) return null;
```

换成：

```ts
/**
 * 把一个 CAGED 指型平移到 tonic；放不进 0–15 品时返回 null。平移出开放把位、能横按时带 barre。
 * rootFret 指定根音放在第几品（第 6 课让和弦和音阶 box 对齐用），不指定就取放得下的最低位置。
 */
export function cagedVoicing(tonic: string, quality: Quality, shape: CagedShape, rootFret?: number): Voicing | null {
  const pc = pcOf(tonic);
  if (pc === null) return null;
  const t = TEMPLATES[quality][shape];
  const offs = t.offsets.filter((o): o is number => o !== null);
  let r = (((pc - OPEN_MIDI[t.rootString]) % 12) + 12) % 12;
  if (rootFret !== undefined) {
    if ((rootFret - r) % 12 !== 0) return null;
    r = rootFret;
  } else {
    if (r + Math.min(...offs) < 0) r += 12;
    if (r + Math.max(...offs) > MAX_FRET) r -= 12;
  }
  if (r + Math.min(...offs) < 0 || r + Math.max(...offs) > MAX_FRET) return null;
```

函数剩下的部分（算 `frets`、开放把位不画横按条）不变。

- [ ] **Step 4: 就近选按法**

`src/voicings/nearest.ts`：

```ts
import type { Voicing } from './types';

/** 按弦（不含空弦）的平均品位；全是空弦时为 0 */
export function avgFret(v: Voicing): number {
  const fretted = v.frets.filter((f): f is number => f !== null && f > 0);
  return fretted.length ? fretted.reduce((a, b) => a + b, 0) / fretted.length : 0;
}

/**
 * 从候选按法里选平均按弦品位离上一个和弦最近的；距离相同取排在前面的。
 * 没有上一个和弦时取第一个（候选按 searchVoicings / cagedVoicings 的顺序，第一个就是最低把位）。
 */
export function pickNearest(candidates: Voicing[], previous: Voicing | null): Voicing | null {
  if (candidates.length === 0) return null;
  if (!previous) return candidates[0];
  const target = avgFret(previous);
  let best = candidates[0];
  for (const c of candidates) {
    if (Math.abs(avgFret(c) - target) < Math.abs(avgFret(best) - target)) best = c;
  }
  return best;
}

/** 一串和弦依次就近选按法；某个和弦没有候选就是 null，下一个和弦接着跟最近一个有按法的比 */
export function nearestChain(candidates: Voicing[][]): (Voicing | null)[] {
  let prev: Voicing | null = null;
  return candidates.map((cs) => {
    const v = pickNearest(cs, prev);
    if (v) prev = v;
    return v;
  });
}
```

- [ ] **Step 5: 音阶 box**

`src/voicings/scaleBoxes.ts`：

```ts
import { MAX_FRET, noteAt, STRING_COUNT, type FretPos } from '../theory/fretboard';
import { pcOf, type Quality } from '../theory/notes';
import { scaleNotes } from '../theory/scales';
import { cagedVoicing } from './caged';
import type { CagedShape, Voicing } from './types';

export type BoxScale = 'major pentatonic' | 'minor pentatonic' | 'major';

/**
 * 五声音阶 box 模板：每根弦上两个音，写成相对同名 CAGED 指型根音品位的偏移，按弦 0–5。
 * 小调五声按 A minor 的 5 个经典 box 量出来；大调五声的每个 box 就是关系小调里下一个字母的 box
 * （C 形 ↔ 关系小调的 A 形，A ↔ G，G ↔ E，E ↔ D，D ↔ C）。
 */
const PENTATONIC: Record<Quality, Record<CagedShape, [number, number][]>> = {
  major: {
    C: [[-3, 0], [-3, 0], [-3, -1], [-3, -1], [-2, 0], [-3, 0]],
    A: [[0, 2], [0, 2], [-1, 2], [-1, 2], [0, 2], [0, 2]],
    G: [[-3, 0], [-3, -1], [-3, -1], [-3, -1], [-3, 0], [-3, 0]],
    E: [[0, 2], [-1, 2], [-1, 2], [-1, 1], [0, 2], [0, 2]],
    D: [[0, 2], [0, 2], [0, 2], [-1, 2], [0, 3], [0, 2]],
  },
  minor: {
    C: [[-2, 0], [-2, 0], [-2, 0], [-3, 0], [-2, 1], [-2, 0]],
    A: [[0, 3], [0, 3], [0, 2], [0, 2], [1, 3], [0, 3]],
    G: [[-2, 0], [-2, 0], [-3, 0], [-3, 0], [-2, 0], [-2, 0]],
    E: [[0, 3], [0, 2], [0, 2], [0, 2], [0, 3], [0, 3]],
    D: [[1, 3], [0, 3], [0, 3], [0, 2], [1, 3], [1, 3]],
  },
};

export type ScaleBox = {
  /** 这个 box 对应的 CAGED 和弦指型，根音和 box 对齐 */
  chord: Voicing;
  /** box 里的全部音，按弦从低到高、同一根弦按品从低到高 */
  positions: FretPos[];
};

/**
 * 某个 CAGED 指型所在位置的音阶 box：大调五声、小调五声每根弦两个音；
 * 大调音阶 = 同一位置大调五声 box 所跨的几品里的全部大调音（每根弦两到三个）。
 * 和弦取最低放得下的位置；box 在那里放不下（开放的 A、E、D 形会用到 -1 品）就和弦、box 一起高 12 品。
 */
export function scaleBox(tonic: string, scale: BoxScale, shape: CagedShape): ScaleBox | null {
  const quality: Quality = scale === 'minor pentatonic' ? 'minor' : 'major';
  const lowest = cagedVoicing(tonic, quality, shape);
  if (!lowest) return null;
  const tpl = PENTATONIC[quality][shape];
  const lo = Math.min(...tpl.map(([a]) => a));
  const hi = Math.max(...tpl.map(([, b]) => b));
  const r0 = lowest.frets[lowest.rootString] ?? 0;
  const r = r0 + lo < 0 ? r0 + 12 : r0;
  if (r + hi > MAX_FRET) return null;
  const chord = r === r0 ? lowest : cagedVoicing(tonic, quality, shape, r);
  if (!chord) return null;
  if (scale !== 'major') {
    return { chord, positions: tpl.flatMap(([a, b], string) => [{ string, fret: r + a }, { string, fret: r + b }]) };
  }
  const pcs = scaleNotes(tonic, 'major').map((n) => pcOf(n));
  const positions: FretPos[] = [];
  for (let string = 0; string < STRING_COUNT; string++) {
    for (let fret = r + lo; fret <= r + hi; fret++) {
      if (pcs.includes(noteAt({ string, fret }).pc)) positions.push({ string, fret });
    }
  }
  return { chord, positions };
}
```

- [ ] **Step 6: 测试通过，类型检查通过**

Run: `cd ~/guitar-lab && npx vitest run src/voicings && npx tsc -b`
Expected: 全部 PASS，`tsc` 没有输出。

- [ ] **Step 7: 提交**

```bash
cd ~/guitar-lab
git add src/voicings
git commit -m "Add nearest-voicing choice and scale box templates

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: 发声：和弦进行播放

**Files:**
- Modify: `src/audio/schedule.ts`、`src/audio/engine.ts`
- Test: `src/audio/schedule.test.ts`

**Interfaces:**
- Consumes（已有）：`strumEvents(v, dir)`；engine 内部的 `pluck(string, midi, time)`、`sampler`、`ringing`、`initAudio()`。
- Produces：
  - `BEATS_PER_CHORD = 4`、`BPM_MIN = 40`、`BPM_MAX = 160`、`BPM_DEFAULT = 80`
  - `clampBpm(bpm: number): number`
  - `type Beat = { chord: number; beat: number; at: string }`
  - `progressionBeats(chordCount: number): Beat[]`
  - `playProgression(voicings: (Voicing | null)[], bpm: number, loop: boolean, onChord: (i: number | null) => void): Promise<boolean>`
  - `setTempo(bpm: number): void`
  - `stop(): void`（改：也停掉走带；还没出过声时什么也不做）

- [ ] **Step 1: 写失败的测试**

`src/audio/schedule.test.ts`：第 2 行 import 改成

```ts
import { clampBpm, progressionBeats, sequenceEvents, strumEvents, STRUM_GAP_SEC } from './schedule';
```

文件末尾追加：

```ts
describe('progressionBeats', () => {
  it('每个和弦一小节 4 拍，位置写成 小节:拍:0', () => {
    const beats = progressionBeats(2);
    expect(beats).toHaveLength(8);
    expect(beats[0]).toEqual({ chord: 0, beat: 0, at: '0:0:0' });
    expect(beats[5]).toEqual({ chord: 1, beat: 1, at: '1:1:0' });
  });
  it('没有和弦就没有拍子', () => {
    expect(progressionBeats(0)).toEqual([]);
  });
});

describe('clampBpm', () => {
  it('限制在 40–160 并取整', () => {
    expect(clampBpm(20)).toBe(40);
    expect(clampBpm(200)).toBe(160);
    expect(clampBpm(99.6)).toBe(100);
  });
});
```

- [ ] **Step 2: 确认测试失败**

Run: `cd ~/guitar-lab && npx vitest run src/audio`
Expected: FAIL，`progressionBeats` / `clampBpm` 不存在。

- [ ] **Step 3: 排程用的纯函数**

`src/audio/schedule.ts` 文件末尾追加：

```ts
/** 和弦进行：每个和弦一小节，每拍下扫一次 */
export const BEATS_PER_CHORD = 4;
export const BPM_MIN = 40;
export const BPM_MAX = 160;
export const BPM_DEFAULT = 80;

export function clampBpm(bpm: number): number {
  return Math.min(BPM_MAX, Math.max(BPM_MIN, Math.round(bpm)));
}

/** 进行里的一拍：第几个和弦、和弦里第几拍、在 Tone.Transport 上的位置（'小节:拍:十六分'） */
export type Beat = { chord: number; beat: number; at: string };

/** 第 i 个和弦占第 i 小节（从 0 数） */
export function progressionBeats(chordCount: number): Beat[] {
  const beats: Beat[] = [];
  for (let chord = 0; chord < chordCount; chord++) {
    for (let beat = 0; beat < BEATS_PER_CHORD; beat++) beats.push({ chord, beat, at: `${chord}:${beat}:0` });
  }
  return beats;
}
```

- [ ] **Step 4: 引擎接上 Transport**

`src/audio/engine.ts`：
- 第 5 行 import 改成：

  ```ts
  import { clampBpm, progressionBeats, sequenceEvents, strumEvents } from './schedule';
  ```

- 把文件末尾原来的

  ```ts
  export function stop(): void {
    sampler?.releaseAll();
    ringing.fill(null);
  }
  ```

  换成：

```ts
/**
 * 播放一串和弦：每个和弦一小节（4 拍），每拍下扫一次；null 的那一小节不出声。
 * onChord(i) 在第 i 个和弦响起时调用（和声音同步，用来高亮、换指板）；不循环时放完调用 onChord(null)。
 * 再次调用会先停掉正在播的。
 */
export async function playProgression(
  voicings: (Voicing | null)[],
  bpm: number,
  loop: boolean,
  onChord: (i: number | null) => void,
): Promise<boolean> {
  if (!(await initAudio())) return false;
  stop();
  const transport = Tone.getTransport();
  transport.bpm.value = clampBpm(bpm);
  for (const b of progressionBeats(voicings.length)) {
    const v = voicings[b.chord];
    transport.schedule((time) => {
      if (v) for (const e of strumEvents(v, 'down')) pluck(e.string, e.midi, time + e.offsetSec);
      if (b.beat === 0) atAudioTime(time, () => onChord(b.chord));
    }, b.at);
  }
  const end = `${voicings.length}:0:0`;
  if (loop) {
    transport.loopStart = 0;
    transport.loopEnd = end;
    transport.loop = true;
  } else {
    // 放完只停走带，最后一个和弦让它自然响完
    transport.schedule((time) => atAudioTime(time, () => {
      haltTransport();
      onChord(null);
    }), end);
  }
  transport.start('+0.05');
  return true;
}

/** 播放中改速度，马上生效 */
export function setTempo(bpm: number): void {
  if (sampler) Tone.getTransport().bpm.value = clampBpm(bpm);
}

/**
 * 等声音真正响起时再跑界面回调。不用 Tone.Draw：它靠 requestAnimationFrame，
 * 页面在后台时不跑，回来后过期的回调直接丢掉，放完了按钮也变不回「播放」。
 * 定时器在后台只是被放慢，不会丢。
 */
const uiTimers = new Set<ReturnType<typeof setTimeout>>();
function atAudioTime(time: number, fn: () => void): void {
  const delayMs = Math.max(0, (time - Tone.getContext().immediate()) * 1000);
  const id = setTimeout(() => {
    uiTimers.delete(id);
    fn();
  }, delayMs);
  uiTimers.add(id);
}

function haltTransport(): void {
  const transport = Tone.getTransport();
  transport.stop();
  transport.cancel(0);
  transport.loop = false;
  for (const id of uiTimers) clearTimeout(id);
  uiTimers.clear();
}

/** 停掉和弦进行和所有正在响的音。还没出过声时什么也不做（也免得在用户点击前创建 AudioContext） */
export function stop(): void {
  if (!sampler) return;
  haltTransport();
  sampler.releaseAll();
  ringing.fill(null);
}
```

要点：
- 位置写成 `'小节:拍:0'`，Transport 按当前 bpm 换算成秒，所以 `setTempo` 播放中改速度马上生效。
- 回调里的 `time` 是声音真正响起的时刻（比现在早排 0.1 秒左右）。界面更新用 `atAudioTime(time, fn)`：按 `time - 现在` 设一个 `setTimeout`。不用 `Tone.Draw`：它靠 `requestAnimationFrame`，页面在后台（切到别的标签页）时不跑，回来后把过期回调直接丢掉，不循环播放时按钮就一直停在「■ 停止」。定时器在后台只是被放慢，不会丢；`stop()` 时全部清掉。
- 不循环时，放完只停走带、不 `releaseAll`，最后一个和弦自然响完。
- `stop()` 在页面离开、换题时都会调用。还没出过声（`sampler` 为空）就直接返回，免得在用户点击之前创建 AudioContext，让 Chrome 打警告。

- [ ] **Step 5: 测试、类型检查**

Run: `cd ~/guitar-lab && npx vitest run src/audio && npx tsc -b && npx oxlint`
Expected: PASS；`tsc`、`oxlint` 都没有输出。真正的播放在 Task 5 的浏览器验证里检查。

- [ ] **Step 6: 提交**

```bash
cd ~/guitar-lab
git add src/audio
git commit -m "Add progression playback on Tone.Transport

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4: 查调工具页 + 工具页切换

**Files:**
- Create: `src/components/ChordStrip/ChordStrip.tsx`、`src/components/ChordStrip/ChordStrip.css`、`src/components/ToolTabs/ToolTabs.tsx`、`src/pages/KeyToolPage.tsx`
- Modify: `src/index.css`、`src/pages/LessonPage.css`、`src/pages/LessonPage.tsx`、`src/pages/ChordToolPage.tsx`、`src/App.tsx`

**Interfaces:**
- Consumes：
  - `diatonicChords`、`KeyMode`（Task 1）；
  - 已有的 `searchVoicings`、`noteSetMarks`、`voicingMarks`、`chordToneMarks`、`scaleNotes`、`ScaleType`、`Segmented`、`LabelModeToggle`。
- Produces：
  - `type ChordChip = { top?: string; name: string }`
  - `ChordStrip({ label, chords, active, onSelect }: { label: string; chords: ChordChip[]; active: number | null; onSelect: (i: number) => void })`
  - `ToolTabs()`
  - 全局 CSS 类 `.pill-tabs`（课程步骤标签和工具页切换共用，高亮类 `.is-active` 或 NavLink 自带的 `.active`）
  - 路由 `#/tools/key`

- [ ] **Step 1: 和弦按钮条**

`src/components/ChordStrip/ChordStrip.tsx`：

```tsx
import './ChordStrip.css';

export type ChordChip = {
  /** 上面的小字：级数，没有就不显示 */
  top?: string;
  /** 和弦名，已经美化过（B♭m） */
  name: string;
};

type Props = {
  label: string;
  chords: ChordChip[];
  /** 高亮哪一个；null = 都不高亮 */
  active: number | null;
  onSelect: (i: number) => void;
};

/** 一排和弦按钮：查调的 7 个调内和弦、和弦进行（同一个和弦可能出现好几次，所以按位置区分） */
export function ChordStrip({ label, chords, active, onSelect }: Props) {
  return (
    <div className="chord-strip" role="group" aria-label={label}>
      {chords.map((c, i) => (
        <button
          key={i}
          type="button"
          className={`chord-chip${i === active ? ' is-active' : ''}`}
          aria-pressed={i === active}
          onClick={() => onSelect(i)}
        >
          {c.top && <small>{c.top}</small>}
          <span>{c.name}</span>
        </button>
      ))}
    </div>
  );
}
```

`src/components/ChordStrip/ChordStrip.css`：

```css
.chord-strip {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 12px 0;
}
.chord-chip {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 56px;
  padding: 6px 10px;
  line-height: 1.25;
}
.chord-chip small {
  color: var(--text-dim);
  font-size: 12px;
}
.chord-chip span { font-size: 18px; }
.chord-chip.is-active {
  border-color: var(--accent);
  box-shadow: 0 0 0 1px var(--accent);
}
```

- [ ] **Step 2: 工具页切换，和步骤标签共用一套样式**

`src/components/ToolTabs/ToolTabs.tsx`：

```tsx
import { NavLink } from 'react-router';

const TOOLS = [
  { to: '/tools/chord', text: '查和弦' },
  { to: '/tools/key', text: '查调' },
  { to: '/tools/progression', text: '和弦进行' },
];

/** 三个工具页顶部的切换 */
export function ToolTabs() {
  return (
    <nav className="pill-tabs" aria-label="工具">
      {TOOLS.map((t) => (
        <NavLink key={t.to} to={t.to}>{t.text}</NavLink>
      ))}
    </nav>
  );
}
```

`src/index.css`：在 `.muted { color: var(--text-dim); }` 这一行后面加：

```css
/* 一排圆角标签：课程步骤、工具页切换 */
.pill-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0 0 16px;
}
.pill-tabs a {
  padding: 3px 12px;
  border: 1px solid var(--border);
  border-radius: 999px;
  color: var(--text-dim);
  text-decoration: none;
  font-size: 14px;
}
.pill-tabs a:hover { color: var(--text); border-color: var(--accent); }
.pill-tabs a.is-active,
.pill-tabs a.active {
  color: #1c1a17;
  background: var(--accent);
  border-color: var(--accent);
}
```

`src/pages/LessonPage.css`：删掉 `.step-tabs`、`.step-tabs a`、`.step-tabs a:hover`、`.step-tabs a.is-active` 这四段规则（第 37–55 行），换成一行（写两个类名：`index.css` 在组件 CSS 之后加载，只写 `.step-tabs` 会被 `.pill-tabs` 的 margin 盖掉）：

```css
.pill-tabs.step-tabs { margin-top: 4px; }
```

`src/pages/LessonPage.tsx`：

```tsx
        <nav className="step-tabs" aria-label="本课步骤">
```

改成

```tsx
        <nav className="pill-tabs step-tabs" aria-label="本课步骤">
```

- [ ] **Step 3: 查调页**

`src/pages/KeyToolPage.tsx`：

```tsx
import { useMemo, useState } from 'react';
import { playNote, strum } from '../audio/engine';
import { ChordStrip } from '../components/ChordStrip/ChordStrip';
import { Fretboard } from '../components/Fretboard/Fretboard';
import { LabelModeToggle } from '../components/LabelModeToggle/LabelModeToggle';
import { Segmented, type SegmentedOption } from '../components/Segmented/Segmented';
import { ToolTabs } from '../components/ToolTabs/ToolTabs';
import { chordToneMarks, noteSetMarks, voicingMarks } from '../marks';
import { chordInfo } from '../theory/chords';
import { diatonicChords, type KeyMode } from '../theory/keys';
import { pcOf, prettyNote, tonicName } from '../theory/notes';
import { scaleNotes, type ScaleType } from '../theory/scales';
import { useProgress } from '../store/useProgress';
import { searchVoicings } from '../voicings/search';

const PCS = Array.from({ length: 12 }, (_, i) => i);
const MODE_OPTIONS: SegmentedOption<KeyMode>[] = [
  { value: 'major', text: '大调' },
  { value: 'minor', text: '小调' },
];
type ScaleView = 'full' | 'pentatonic';
const SCALE_OPTIONS: SegmentedOption<ScaleView>[] = [
  { value: 'full', text: '七声音阶' },
  { value: 'pentatonic', text: '五声音阶' },
];
const SCALE_TYPE: Record<KeyMode, Record<ScaleView, ScaleType>> = {
  major: { full: 'major', pentatonic: 'major pentatonic' },
  minor: { full: 'minor', pentatonic: 'minor pentatonic' },
};
const MODE_TEXT: Record<KeyMode, string> = { major: '大调', minor: '小调' };

/** 和弦的「最低把位按法」：查和弦结果的第一个（开放把位优先） */
const lowestVoicing = (symbol: string) => searchVoicings(symbol)[0];

export function KeyToolPage() {
  const { progress } = useProgress();
  const mode = progress.settings.labelMode;
  const [tonicPc, setTonicPc] = useState(() => pcOf(progress.settings.lastKey) ?? 7);
  const [keyMode, setKeyMode] = useState<KeyMode>('major');
  const [scaleView, setScaleView] = useState<ScaleView>('full');
  const [selected, setSelected] = useState<number | null>(null);
  const [audioError, setAudioError] = useState(false);

  const tonic = tonicName(tonicPc, keyMode);
  const chords = useMemo(() => diatonicChords(tonic, keyMode), [tonic, keyMode]);
  const chord = selected === null ? null : chords[selected];
  const info = chord ? chordInfo(chord.symbol) : null;
  const voicing = useMemo(() => (chord ? lowestVoicing(chord.symbol) : undefined), [chord]);
  const scale = SCALE_TYPE[keyMode][scaleView];
  const notes = scaleNotes(tonic, scale);

  const play = async (ok: Promise<boolean>) => setAudioError(!(await ok));
  const choose = (i: number) => {
    if (i === selected) {
      setSelected(null);
      return;
    }
    setSelected(i);
    const v = lowestVoicing(chords[i].symbol);
    if (v) play(strum(v));
  };

  let marks = noteSetMarks(notes, tonic, mode);
  if (info) marks = voicing ? voicingMarks(voicing, info, mode) : chordToneMarks(info, mode);

  return (
    <section className="page">
      <ToolTabs />
      <h1>查调</h1>
      <div className="toolbar">
        <label>
          主音
          <select
            value={tonicPc}
            onChange={(e) => {
              setTonicPc(Number(e.target.value));
              setSelected(null);
            }}
          >
            {PCS.map((pc) => (
              <option key={pc} value={pc}>{prettyNote(tonicName(pc, keyMode))}</option>
            ))}
          </select>
        </label>
        <Segmented
          label="大调或小调"
          options={MODE_OPTIONS}
          value={keyMode}
          onChange={(m) => {
            setKeyMode(m);
            setSelected(null);
          }}
        />
        <Segmented
          label="七声或五声音阶"
          options={SCALE_OPTIONS}
          value={scaleView}
          onChange={(s) => {
            setScaleView(s);
            setSelected(null);
          }}
        />
        <LabelModeToggle />
      </div>

      <ChordStrip
        label="调内和弦"
        chords={chords.map((c) => ({ top: c.roman, name: prettyNote(c.symbol) }))}
        active={selected}
        onSelect={choose}
      />
      <p className="muted">
        {chord && info
          ? `${chord.roman} 级 ${prettyNote(chord.symbol)} = ${info.notes.map(prettyNote).join(' ')}。再点一次回到音阶。`
          : `${prettyNote(tonic)} ${MODE_TEXT[keyMode]}${scaleView === 'pentatonic' ? '五声' : ''}音阶：${notes.map(prettyNote).join(' ')}。点上面的和弦看按法、听声音。`}
      </p>
      <div className="card">
        <Fretboard marks={marks} voicing={info ? voicing : undefined} onPositionClick={(pos) => play(playNote(pos))} />
      </div>
      {audioError && <p className="error">无法播放声音</p>}
    </section>
  );
}
```

要点：
- 「最低把位按法」就是 `searchVoicings` 的第一个结果（开放把位优先）。七个调内和弦都有结果，减三和弦也有，例如 F♯dim 是 `2 0 x 2 1 2`。
- 点已经选中的和弦就取消选择，指板回到音阶；换主音、大小调、音阶时也取消选择。

- [ ] **Step 4: 接上路由，查和弦页也加上切换**

`src/App.tsx`：
- import 里加上 `import { KeyToolPage } from './pages/KeyToolPage';`（放在 `ChordToolPage` 那行后面）。
- 顶部导航的 `<NavLink to="/tools/chord">工具</NavLink>` 改成 `<NavLink to="/tools">工具</NavLink>`。这样在任何一个工具页它都高亮；`#/tools` 本来就跳到 `#/tools/chord`。
- 在 `<Route path="/tools/chord" ... />` 后面加：

  ```tsx
            <Route path="/tools/key" element={<KeyToolPage />} />
  ```

`src/pages/ChordToolPage.tsx`：
- import 里加上 `import { ToolTabs } from '../components/ToolTabs/ToolTabs';`（放在 `LabelModeToggle` 那行后面）。
- `<section className="page">` 和 `<h1>查和弦</h1>` 之间加一行 `<ToolTabs />`。

- [ ] **Step 5: 测试、打包、lint**

Run: `cd ~/guitar-lab && npx vitest run && npm run build && npx oxlint`
Expected：测试全部 PASS；打包成功；oxlint 没有输出。

- [ ] **Step 6: 在浏览器里验证**

1. 打开 `http://localhost:5173/#/tools`，跳到 `#/tools/chord`：
   - 顶部「工具」高亮；
   - 标题上方一排「查和弦 / 查调 / 和弦进行」，「查和弦」高亮；
   - 查和弦功能和以前一样。
2. 点「查调」→ `#/tools/key`：
   - 主音默认是上次课程里选的调（例如 G）；
   - 七个按钮依次是 `I G`、`ii Am`、`iii Bm`、`IV C`、`V D`、`vi Em`、`vii° F♯dim`；
   - 下面一行「G 大调音阶：G A B C D E F♯。点上面的和弦看按法、听声音。」；
   - 指板铺满音阶音，G 是红点。
3. 点 `vi Em`：
   - 听到扫弦；
   - 指板换成开放 Em（`0 2 2 0 0 0`）；
   - 说明变成「vi 级 Em = E G B。再点一次回到音阶。」；
   - 再点一次，回到音阶。
4. 切「小调」，主音选 A：
   - 按钮变成 `i Am`、`ii° Bdim`、`III C`、`iv Dm`、`v Em`、`VI F`、`VII G`；
   - 切「五声音阶」，说明是「A 小调五声音阶：A C D E G。……」。
5. 「级数」切换后，音阶点上显示 1 ♭3 4 5 ♭7。
6. 课程页的步骤标签样式和以前一样（只是换了类名）。
7. 控制台没有报错。

- [ ] **Step 7: 提交**

```bash
cd ~/guitar-lab
git add -A
git commit -m "Add key tool page and tool tabs

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 5: 和弦进行播放器

**Files:**
- Create: `src/pages/ProgressionToolPage.tsx`、`src/pages/ProgressionToolPage.css`
- Modify: `src/App.tsx`

**Interfaces:**
- Consumes：
  - `parseProgression`、`transposeChord`（Task 1）；
  - `nearestChain`（Task 2）；
  - `playProgression`、`setTempo`、`stop`、`BPM_*`（Task 3）；
  - `ChordStrip`、`ToolTabs`（Task 4）。
- Produces：路由 `#/tools/progression`。

- [ ] **Step 1: 页面**

`src/pages/ProgressionToolPage.tsx`：

```tsx
import { useEffect, useMemo, useState } from 'react';
import { playNote, playProgression, setTempo, stop, strum } from '../audio/engine';
import { BPM_DEFAULT, BPM_MAX, BPM_MIN } from '../audio/schedule';
import { ChordStrip } from '../components/ChordStrip/ChordStrip';
import { Fretboard } from '../components/Fretboard/Fretboard';
import { LabelModeToggle } from '../components/LabelModeToggle/LabelModeToggle';
import { ToolTabs } from '../components/ToolTabs/ToolTabs';
import { chordToneMarks, voicingMarks } from '../marks';
import { chordInfo } from '../theory/chords';
import { parseProgression, transposeChord } from '../theory/keys';
import { prettyNote, tonicName } from '../theory/notes';
import { useProgress } from '../store/useProgress';
import { nearestChain } from '../voicings/nearest';
import { searchVoicings } from '../voicings/search';
import './ProgressionToolPage.css';

const EXAMPLES = ['Am F C G', 'vi IV I V', 'ii7 V7 Imaj7'];
const KEYS = Array.from({ length: 12 }, (_, pc) => tonicName(pc, 'major'));

export function ProgressionToolPage() {
  const { progress } = useProgress();
  const mode = progress.settings.labelMode;
  const [text, setText] = useState('vi IV I V');
  const [key, setKey] = useState('C');
  const [bpm, setBpm] = useState(BPM_DEFAULT);
  const [loop, setLoop] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [audioError, setAudioError] = useState(false);
  // 离开页面时停掉还在播的进行
  useEffect(() => stop, []);

  const parsed = useMemo(() => parseProgression(text, key), [text, key]);
  const chords = useMemo(() => (parsed.ok ? parsed.chords : []), [parsed]);
  const voicings = useMemo(() => nearestChain(chords.map(searchVoicings)), [chords]);
  const at = Math.min(current, Math.max(0, chords.length - 1));
  const info = chords.length ? chordInfo(chords[at]) : null;
  const voicing = voicings[at] ?? null;

  const play = async (ok: Promise<boolean>) => setAudioError(!(await ok));
  const halt = () => {
    stop();
    setPlaying(false);
  };
  const changeText = (t: string) => {
    if (playing) halt();
    setText(t);
    setCurrent(0);
  };
  const changeKey = (k: string) => {
    if (playing) halt();
    // 输入的是和弦名：换调 = 整串移过去；输入的是级数：只换调，级数不变
    if (parsed.ok && parsed.kind === 'names' && parsed.chords.length > 0) {
      setText(parsed.chords.map((c) => transposeChord(c, key, k) ?? c).join(' '));
    }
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
        <input
          className="progression-input"
          value={text}
          onChange={(e) => changeText(e.target.value)}
          placeholder="如 Am F C G 或 vi IV I V"
          aria-label="和弦进行"
          spellCheck={false}
        />
        <label>
          调
          <select value={key} onChange={(e) => changeKey(e.target.value)}>
            {KEYS.map((k) => (
              <option key={k} value={k}>{prettyNote(k)}</option>
            ))}
          </select>
        </label>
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

      {!parsed.ok && (
        <p className="error">
          认不出 <code>{parsed.bad}</code>，试试：
          {EXAMPLES.map((ex) => (
            <button key={ex} type="button" className="link" onClick={() => changeText(ex)}>{ex}</button>
          ))}
        </p>
      )}

      {chords.length > 0 && (
        <>
          <ChordStrip
            label="和弦进行"
            chords={chords.map((c, i) => ({ top: parsed.ok && parsed.kind === 'roman' ? parsed.tokens[i] : undefined, name: prettyNote(c) }))}
            active={at}
            onSelect={select}
          />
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
        </>
      )}
      {audioError && <p className="error">无法播放声音</p>}
      <p className="muted">
        输入和弦名（Am F C G）或级数（vi IV I V：大写是大三、小写是小三，可以加 7、maj7、°、b 前缀），用空格隔开。
        级数按所选的调换算；输入和弦名时，换调会把整串和弦一起移过去。
      </p>
    </section>
  );
}
```

`src/pages/ProgressionToolPage.css`：

```css
.progression-input {
  font-size: 18px;
  width: min(100%, 320px);
}
.bpm {
  display: inline-block;
  min-width: 5.5em;
  font-variant-numeric: tabular-nums;
}
```

要点：
- 「调」下拉兼做换调：
  - 输入的是级数，只换调，输入框不变；
  - 输入的是和弦名，用 `transposeChord` 把整串改写到新调。
- 播放中改输入、改调都先停下。循环开关在播放中禁用；速度用 `setTempo` 即时生效。
- 每个和弦的候选是 `searchVoicings` 的结果，用 `nearestChain` 就近选。`Am F C G` 选出来是 `x02210`、`133211`、`x32010`、`320003`，都在开放把位附近。

- [ ] **Step 2: 路由**

`src/App.tsx`：
- import 里加上 `import { ProgressionToolPage } from './pages/ProgressionToolPage';`（放在 `LessonPage` 那行后面）。
- 在 `<Route path="/tools/key" ... />` 后面加：

  ```tsx
            <Route path="/tools/progression" element={<ProgressionToolPage />} />
  ```

- [ ] **Step 3: 测试、打包、lint**

Run: `cd ~/guitar-lab && npx vitest run && npm run build && npx oxlint`
Expected：测试全部 PASS；打包成功；oxlint 没有输出。

- [ ] **Step 4: 在浏览器里验证**

1. `#/tools/progression`：
   - 输入框是 `vi IV I V`，调是 C；
   - 按钮 `vi Am`、`IV F`、`I C`、`V G`，第一个高亮；
   - 指板是开放 Am（`x 0 2 2 1 0`）。
2. 真点「▶ 播放」（循环开着）：
   - 每拍扫一次；
   - 每 3 秒换一个和弦，高亮和指板跟着换；
   - 按钮变成「■ 停止」，循环开关变灰；
   - 放完 G 回到 Am 接着放。
3. 播放中把速度拖到 160：换和弦明显变快（1.5 秒一个）。
4. 点「■ 停止」：声音停，按钮变回「▶ 播放」。
5. 取消「循环」，再播放：放完 4 个和弦自己停，按钮变回「▶ 播放」。
6. 输入 `Am F C G`，调从 C 换到 E：
   - 输入框变成 `C#m A E B`；
   - 按钮是 `C♯m`、`A`、`E`、`B`（没有级数小字）。
7. 输入 `vi IV I V`，调换到 G：输入框不变，按钮变成 `vi Em`、`IV C`、`I G`、`V D`。
8. 输入 `Am F X G`：
   - 出现红字「认不出 X，试试：」和三个例子；
   - 点 `ii7 V7 Imaj7`，按钮变成 `ii7 Am7`、`V7 D7`、`Imaj7 Gmaj7`（当前是 G 调）。
9. 播放中点顶部「课程」离开页面：声音停止。
10. 控制台没有报错。

- [ ] **Step 5: 提交**

```bash
cd ~/guitar-lab
git add -A
git commit -m "Add chord progression player page

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 6: 课程框架扩展 + 第 4 课「调内和弦」

**Files:**
- Modify: `src/lessons/types.ts`、`src/lessons/helpers.ts`、`src/lessons/index.ts`、`src/pages/lesson/StepPanel.tsx`、`src/pages/LessonPage.tsx`、`src/pages/LessonPage.css`
- Create: `src/lessons/04-diatonic.ts`
- Test: `src/lessons/lessons.test.ts`

**Interfaces:**
- Consumes：
  - `diatonicChords`、`ROMANS`（Task 1）；
  - `playProgression`、`stop`（Task 3）；
  - `ChordStrip`（Task 4）；
  - 已有的 `triadShapes`、`cagedVoicings`、`voicingMarks`、`rootFor`、`posMark`。
- Produces：
  - `type Control = 'play' | 'labelMode' | 'key' | 'quality' | 'shape' | 'degree'`
  - `type StepState = { tonicPc: number; quality: Quality; shape: CagedShape; degree: number }`
  - `type ProgressionChord = { roman: string; name: string; voicing: Voicing; marks: Mark[] }`
  - `StepView` 加 `caption?: string`、`progression?: ProgressionChord[]`
  - `mustChordInfo(symbol: string): ChordInfo`
  - `triadKind(info: ChordInfo): string`（'大三和弦' | '小三和弦' | '减三和弦'）
  - `playableCaged(tonic: string, quality: Quality): Voicing[]`
  - `chordVoicing(symbol: string): Voicing`
  - `lesson4: Lesson`

StepPanel 在这个任务里一次写成最终版本（包括和弦进行的播放），第 5 课直接用。

- [ ] **Step 1: 写失败的测试**

`src/lessons/lessons.test.ts`：

1. import 区：在 `import { describe, expect, it } from 'vitest';` 后面加一行

   ```ts
   import type { Mark } from '../components/Fretboard/Fretboard';
   ```

   在 `import { QUALITIES, tonicName } from '../theory/notes';` 前面加一行

   ```ts
   import { diatonicChords } from '../theory/keys';
   ```

2. `CONTEXTS` 多一层级数循环：

   ```ts
         for (const labelMode of LABEL_MODES) {
           CONTEXTS.push({ tonicPc, quality, shape, labelMode, tonic: tonicName(tonicPc, quality) });
         }
   ```

   改成

   ```ts
         for (const labelMode of LABEL_MODES) {
           for (let degree = 0; degree < 7; degree++) {
             CONTEXTS.push({ tonicPc, quality, shape, degree, labelMode, tonic: tonicName(tonicPc, quality) });
           }
         }
   ```

3. `view()` 的默认状态加上 `degree: 0`：

   ```ts
   /** 某课某步在指定状态下的画面；默认 G 大三、E 形、I 级、音名 */
   function view(lessonId: number, stepIndex: number, patch: Partial<StepContext> = {}) {
     const ctx: StepContext = { tonicPc: 7, quality: 'major', shape: 'E', degree: 0, labelMode: 'name', tonic: 'G', ...patch };
   ```

4. 在 `checkQuestion` 函数后面加一个检查标记点的函数：

   ```ts
   /** 一组标记点：都在指板上、有文字、id 不重复 */
   function checkMarks(marks: Mark[]) {
     expect(marks.length).toBeGreaterThan(0);
     expect(new Set(marks.map((m) => m.id)).size).toBe(marks.length);
     expect(marks.every((m) => onBoard(m.pos) && m.label !== '')).toBe(true);
   }
   ```

5. 通用检查里「每一步……都画得出来」这个用例整个换成：

   ```ts
         it('每一步在 12 个根音 × 大小三 × 5 个指型 × 7 个级数 × 音名/级数下都画得出来：点都在指板上、有文字、id 不重复', () => {
           for (const step of lesson.steps) {
             for (const ctx of CONTEXTS) {
               const v = step.view(ctx);
               checkMarks(v.marks);
               expect((v.sequence ?? []).every(onBoard)).toBe(true);
               if (v.voicing) expect(v.voicing.frets).toHaveLength(STRING_COUNT);
               for (const c of v.progression ?? []) {
                 checkMarks(c.marks);
                 expect(c.voicing.frets).toHaveLength(STRING_COUNT);
               }
             }
           }
         });
   ```

6. 文件末尾追加：

```ts
/** 某课的第 index 道练习题（用 seed 出题） */
function question(lessonId: number, seed: number, index = 0): Question {
  const ex = LESSONS[lessonId].exercise;
  if (ex.kind !== 'quiz') throw new Error(`第 ${lessonId} 课应该是 quiz`);
  return ex.makeQuestion(seeded(seed), index);
}
const where = (marks: Mark[]) => marks.map((m) => [m.pos.string, m.pos.fret, m.label]);
/** 界面上的音名 → tonal 写法：'B♭' → 'Bb' */
const plain = (s: string) => s.replace(/♭/g, 'b').replace(/♯/g, '#');

describe('第 4 课 调内和弦', () => {
  it('第 1 步：G 大调音阶排在第 6 弦 3 品起，全全半全全全半', () => {
    expect(where(view(4, 0).marks)).toEqual([
      [0, 3, 'G'], [0, 5, 'A'], [0, 7, 'B'], [0, 8, 'C'], [0, 10, 'D'], [0, 12, 'E'], [0, 14, 'F♯'], [0, 15, 'G'],
    ]);
    expect(view(4, 0, { labelMode: 'degree' }).marks.map((m) => m.label)).toEqual(['1', '2', '3', '4', '5', '6', '7', '1']);
  });
  it('第 1 步：C 大调换到第 5 弦 3 品起', () => {
    expect(view(4, 0, { tonicPc: 0 }).marks.map((m) => [m.pos.string, m.pos.fret])).toEqual([
      [1, 3], [1, 5], [1, 7], [1, 8], [1, 10], [1, 12], [1, 14], [1, 15],
    ]);
  });
  it('第 2 步：G 大调 ii 级从空弦 A 开始隔一个取一个，A C E 是 Am', () => {
    const v = view(4, 1, { degree: 1 });
    expect(v.marks.map((m) => [m.pos.string, m.pos.fret, m.label, m.role])).toEqual([
      [1, 0, 'A', 'root'], [1, 2, 'B', 'other'], [1, 3, 'C', 'third'], [1, 5, 'D', 'other'], [1, 7, 'E', 'fifth'],
    ]);
    expect(view(4, 1, { degree: 1, labelMode: 'degree' }).marks.map((m) => m.label)).toEqual(['1', '2', '♭3', '4', '5']);
    expect(v.caption).toBe('G 大调的 ii 级：A C E → Am（小三和弦）');
    expect(v.sequence).toEqual([{ string: 1, fret: 0 }, { string: 1, fret: 3 }, { string: 1, fret: 7 }]);
  });
  it('第 3 步：G 大调 I 级是开放 G；D 大调 vii° 是 C♯dim，只弹三根弦', () => {
    expect(view(4, 2).voicing?.frets).toEqual([3, 2, 0, 0, 0, 3]);
    expect(view(4, 2).caption).toBe('G 大调：I G　ii Am　iii Bm　IV C　V D　vi Em　vii° F♯dim');
    const dim = view(4, 2, { tonicPc: 2, degree: 6 });
    expect(dim.voicing?.frets).toEqual([null, 4, 2, 0, null, null]);
    expect(dim.marks.map((m) => [m.label, m.role])).toEqual([['C♯', 'root'], ['E', 'third'], ['G', 'fifth']]);
  });
  it('练习：问第 N 级，正确答案就是那个调的第 N 个调内和弦', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const q = question(4, seed);
      if (q.kind !== 'choice') throw new Error('第 4 课应该是四选一');
      const m = /^(.+) 大调的第 (\d) 级和弦是什么？$/.exec(q.prompt);
      expect(m).not.toBeNull();
      const chord = diatonicChords(plain(m![1]), 'major')[Number(m![2]) - 1];
      expect(plain(q.options[q.answer])).toBe(chord.symbol);
    }
  });
});
```

- [ ] **Step 2: 确认测试失败**

Run: `cd ~/guitar-lab && npx vitest run src/lessons`
Expected: FAIL。`tsc` 层面 `degree` 不在 `StepContext` 里；运行时 `LESSONS[4]` 是 undefined。

- [ ] **Step 3: 课程类型**

`src/lessons/types.ts` 整个换成：

```ts
import type { Mark } from '../components/Fretboard/Fretboard';
import type { ExerciseSpec } from '../exercises/types';
import type { LabelMode } from '../store/progress';
import type { FretPos, FretRange } from '../theory/fretboard';
import type { Quality } from '../theory/notes';
import type { CagedShape, Voicing } from '../voicings/types';

export type Control = 'play' | 'labelMode' | 'key' | 'quality' | 'shape' | 'degree';

/** 讲解步骤里可调的控件状态；换步骤、换课时沿用。degree 是大调里的级数 0–6（I–vii°） */
export type StepState = { tonicPc: number; quality: Quality; shape: CagedShape; degree: number };

export type StepContext = StepState & {
  /** 按大小三拼好的根音名，如 'Db'、'C#' */
  tonic: string;
  labelMode: LabelMode;
};

/** 和弦进行里的一个和弦，课程页画成一排按钮，指板显示当前这个 */
export type ProgressionChord = { roman: string; name: string; voicing: Voicing; marks: Mark[] };

export type StepView = {
  marks: Mark[];
  voicing?: Voicing;
  fretRange?: FretRange;
  /** 有值时「播放」按顺序一个个弹这些位置；没有就扫 voicing */
  sequence?: FretPos[];
  /** 指板上方的一行说明，随控件变化（例如「G 大调：G A B C D E F♯」） */
  caption?: string;
  /** 有值时这一步演示一段和弦进行：「播放」按拍子放整段，指板跟着换；marks / voicing 是第一个和弦的 */
  progression?: ProgressionChord[];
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

`src/pages/LessonPage.tsx`：共享状态的初值加上 `degree: 0`：

```tsx
  const [shared, setShared] = useState<StepState>(() => ({
    tonicPc: pcOf(progress.settings.lastKey) ?? 7,
    quality: 'major',
    shape: 'E',
    degree: 0,
  }));
```

- [ ] **Step 4: 辅助函数**

`src/lessons/helpers.ts`：
- 文件开头的 import 换成：

  ```ts
  import type { Mark, MarkRole } from '../components/Fretboard/Fretboard';
  import { chordInfo, triadSymbol, type ChordInfo } from '../theory/chords';
  import { noteAt, type FretPos } from '../theory/fretboard';
  import { lowestFret } from '../theory/intervals';
  import { pcOf, type Quality } from '../theory/notes';
  import { cagedVoicing, cagedVoicings } from '../voicings/caged';
  import { triadShapes } from '../voicings/triads';
  import type { CagedShape, Voicing } from '../voicings/types';
  ```

- 文件末尾追加：

```ts
/** 课程里写死或算出来的和弦名 → 和弦信息；认不出说明课程写错了 */
export function mustChordInfo(symbol: string): ChordInfo {
  const info = chordInfo(symbol);
  if (!info) throw new Error(`认不出和弦 ${symbol}`);
  return info;
}

const isDim = (info: ChordInfo) => info.intervals.includes('5d');

/** 三和弦的中文名 */
export function triadKind(info: ChordInfo): string {
  if (isDim(info)) return '减三和弦';
  return info.intervals.includes('3m') ? '小三和弦' : '大三和弦';
}

/** 课程里好按的 CAGED 指型（从低到高）：E、A、D 形都用；C、G 形平移后要四根手指加横按，只用开放把位的 */
export function playableCaged(tonic: string, quality: Quality): Voicing[] {
  return cagedVoicings(tonic, quality).filter((v) => !(v.shape === 'C' || v.shape === 'G') || v.frets.includes(0));
}

const TRIAD_STRING_SETS = [[0, 1, 2], [1, 2, 3], [2, 3, 4], [3, 4, 5]];
const avgOf = (ps: FretPos[]) => ps.reduce((sum, p) => sum + p.fret, 0) / ps.length;

/** 减三和弦没有 CAGED 模板：在三根相邻的弦上弹，根音在最低的弦，几组弦里挑平均品位最低的 */
function dimVoicing(info: ChordInfo): Voicing {
  const pcs = info.notes.map((n) => pcOf(n) ?? -1);
  const shapes = TRIAD_STRING_SETS.flatMap((strings) =>
    triadShapes(pcs, strings).filter((shape) => noteAt(shape[0]).pc === pcs[0]),
  );
  const best = shapes.reduce((a, b) => (avgOf(b) < avgOf(a) ? b : a));
  const frets: (number | null)[] = [null, null, null, null, null, null];
  for (const p of best) frets[p.string] = p.fret;
  return { frets, rootString: best[0].string };
}

/** 一个和弦在课程里可选的按法，从低到高 */
function lessonVoicings(info: ChordInfo): Voicing[] {
  if (isDim(info)) return [dimVoicing(info)];
  return playableCaged(info.tonic, info.intervals.includes('3m') ? 'minor' : 'major');
}

/** 课程里显示的和弦按法：大三、小三取最低的好按 CAGED 指型，减三只弹三根相邻的弦 */
export function chordVoicing(symbol: string): Voicing {
  return lessonVoicings(mustChordInfo(symbol))[0];
}
```

要点：
- 课程里的大三、小三按法都来自 CAGED 模板。平移出开放把位的 C 形、G 形要四根手指加横按，第 3 课也说了「比较难按」，所以 `playableCaged` 把它们去掉。
- 只用 E、A、D 形（加上开放的 C、G）就近选，E 调布鲁斯就不会选到 5 品的 G 形 A（`5 4 2 2 2 5`）。
- 减三和弦没有 CAGED 模板。在四组相邻三根弦上找根音在最低弦的排法，取平均品位最低的：
  - D 大调的 C♯dim 是 `x 4 2 0 x x`；
  - C 大调的 Bdim 是 `x x x 4 3 1`。

- [ ] **Step 5: 讲解面板：级数控件、说明行、和弦进行**

`src/pages/lesson/StepPanel.tsx` 整个换成：

```tsx
import { useEffect, useState } from 'react';
import { playNote, playProgression, playSequence, stop, strum } from '../../audio/engine';
import { ChordStrip } from '../../components/ChordStrip/ChordStrip';
import { Fretboard } from '../../components/Fretboard/Fretboard';
import { LabelModeToggle } from '../../components/LabelModeToggle/LabelModeToggle';
import { RichText } from '../../components/RichText/RichText';
import { Segmented, type SegmentedOption } from '../../components/Segmented/Segmented';
import type { Control, ProgressionChord, Step, StepContext, StepState } from '../../lessons/types';
import { useProgress } from '../../store/useProgress';
import { ROMANS } from '../../theory/keys';
import { prettyNote, tonicName, type Quality } from '../../theory/notes';
import { CAGED_SHAPES } from '../../voicings/caged';
import type { CagedShape } from '../../voicings/types';

const PCS = Array.from({ length: 12 }, (_, i) => i);
const QUALITY_OPTIONS: SegmentedOption<Quality>[] = [
  { value: 'major', text: '大三' },
  { value: 'minor', text: '小三' },
];
const SHAPE_OPTIONS: SegmentedOption<CagedShape>[] = CAGED_SHAPES.map((s) => ({ value: s, text: `${s} 形` }));
const DEGREE_OPTIONS: SegmentedOption<string>[] = ROMANS.major.map((r, i) => ({ value: String(i), text: r }));
/** 课程里演示和弦进行的速度：一段四个和弦约 10 秒 */
const LESSON_BPM = 100;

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
  /** 和弦进行步骤：指板上显示第几个和弦、是否正在播放 */
  const [current, setCurrent] = useState(0);
  const [playing, setPlaying] = useState(false);
  // 换步骤、离开课程时停掉还在响的声音
  useEffect(() => stop, []);

  const ctx: StepContext = {
    ...state,
    tonic: tonicName(state.tonicPc, state.quality),
    labelMode: progress.settings.labelMode,
  };
  const view = step.view(ctx);
  const controls = step.controls ?? [];
  const has = (c: Control) => controls.includes(c);
  const chords = view.progression;
  const at = chords ? Math.min(current, chords.length - 1) : 0;
  const shown = chords ? chords[at] : view;

  const change = (patch: Partial<StepState>) => {
    const next = { ...state, ...patch };
    setState(next);
    onShare(next);
    if (playing) {
      stop();
      setPlaying(false);
    }
    setCurrent(0);
  };
  const play = async (ok: Promise<boolean>) => setAudioError(!(await ok));
  const playChords = async (list: ProgressionChord[]) => {
    setPlaying(true);
    const ok = await playProgression(
      list.map((c) => c.voicing),
      LESSON_BPM,
      false,
      (i) => (i === null ? setPlaying(false) : setCurrent(i)),
    );
    setAudioError(!ok);
    if (!ok) setPlaying(false);
  };
  const playView = () => {
    if (chords) {
      if (playing) {
        stop();
        setPlaying(false);
      } else {
        playChords(chords);
      }
    } else if (view.sequence) play(playSequence(view.sequence));
    else if (view.voicing) play(strum(view.voicing));
  };
  const selectChord = (i: number) => {
    setCurrent(i);
    if (chords && !playing) play(strum(chords[i].voicing));
  };

  return (
    <>
      <RichText text={step.text} />
      {controls.length > 0 && (
        <div className="toolbar">
          {has('play') && (
            <button type="button" onClick={playView}>{chords && playing ? '■ 停止' : '▶ 播放'}</button>
          )}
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
          {has('degree') && (
            <Segmented
              label="级数"
              options={DEGREE_OPTIONS}
              value={String(state.degree)}
              onChange={(d) => change({ degree: Number(d) })}
            />
          )}
          {has('labelMode') && <LabelModeToggle />}
        </div>
      )}
      {chords && (
        <ChordStrip
          label="和弦进行"
          chords={chords.map((c) => ({ top: c.roman, name: c.name }))}
          active={at}
          onSelect={selectChord}
        />
      )}
      {view.caption && <p className="step-caption">{view.caption}</p>}
      <div className="card">
        <Fretboard
          marks={shown.marks}
          voicing={shown.voicing}
          fretRange={view.fretRange}
          onPositionClick={(pos) => play(playNote(pos))}
        />
      </div>
      {audioError && <p className="error">无法播放声音</p>}
    </>
  );
}
```

`src/pages/LessonPage.css`：在 `.rich-text strong { ... }` 那行后面加：

```css
.step-caption { margin: 0 0 10px; }
```

要点：
- 和弦进行步骤：
  - 指板显示 `progression[current]`；
  - 播放时 `onChord(i)` 更新 `current`，放完 `onChord(null)` 把按钮变回「▶ 播放」；
  - 点和弦按钮只换显示、扫一下，播放中不扫。
- 任何控件变化都停掉正在播的进行，回到第一个和弦。
- `useEffect(() => stop, [])`：换步骤（StepPanel 按步骤加 key，会重新挂载）、离开课程时停掉声音。

- [ ] **Step 6: 第 4 课内容**

`src/lessons/04-diatonic.ts`：

```ts
import type { Mark, MarkRole } from '../components/Fretboard/Fretboard';
import { randInt, type Rng } from '../exercises/random';
import { choiceFrom } from '../exercises/round';
import type { ChoiceQuestion } from '../exercises/types';
import { voicingMarks } from '../marks';
import type { FretPos, FretRange } from '../theory/fretboard';
import { diatonicChords } from '../theory/keys';
import { degreeLabel, pcOf, prettyNote, tonicName } from '../theory/notes';
import { scaleNotes } from '../theory/scales';
import { chordVoicing, mustChordInfo, posMark, rootFor, triadKind } from './helpers';
import type { Lesson, StepContext } from './types';

const FULL: FretRange = [0, 15];
const ALL_STRINGS = [0, 1, 2, 3, 4, 5];
/** 大调音阶相邻两级之间的半音数：全 全 半 全 全 全 半 */
const MAJOR_STEPS = [2, 2, 1, 2, 2, 2, 1];
const CHORD_ROLES: Record<number, MarkRole> = { 0: 'root', 2: 'third', 4: 'fifth' };

/** 这一课只讲大调，不管上一课留下的是大三还是小三 */
const keyOf = (ctx: StepContext) => tonicName(ctx.tonicPc, 'major');

/** 从 degree 级开始，在一根弦上排出 count 个大调音阶音（起点在某根弦的 0–3 品，排 8 个音也不超过 15 品） */
function scaleRun(key: string, degree: number, count: number): { pos: FretPos; name: string }[] {
  const notes = scaleNotes(key, 'major');
  const start = rootFor(pcOf(notes[degree]) ?? 0, ALL_STRINGS, 3);
  const out: { pos: FretPos; name: string }[] = [];
  let fret = start.fret;
  for (let k = 0; k < count; k++) {
    out.push({ pos: { string: start.string, fret }, name: notes[(degree + k) % 7] });
    fret += MAJOR_STEPS[(degree + k) % 7];
  }
  return out;
}

/** 和原来的和弦同根音、性质不同的那个：大三 ↔ 小三，减三 → 小三 */
function flipQuality(symbol: string): string {
  const info = mustChordInfo(symbol);
  return prettyNote(triadKind(info) === '大三和弦' ? `${info.tonic}m` : info.tonic);
}

function degreeQuestion(rng: Rng): ChoiceQuestion {
  const key = tonicName(randInt(rng, 0, 11), 'major');
  const chords = diatonicChords(key, 'major');
  const d = randInt(rng, 0, 6);
  const chord = chords[d];
  const info = mustChordInfo(chord.symbol);
  const name = prettyNote(chord.symbol);
  const near = (k: number) => prettyNote(chords[(d + k + 7) % 7].symbol);
  const { options, answer } = choiceFrom(rng, name, [flipQuality(chord.symbol), near(1), near(-1), near(2), near(-2)]);
  return {
    kind: 'choice',
    prompt: `${prettyNote(key)} 大调的第 ${d + 1} 级和弦是什么？`,
    options,
    answer,
    explain: `${prettyNote(key)} 大调的第 ${d + 1} 级是 ${chord.roman}：${info.notes.map(prettyNote).join(' ')}，是${triadKind(info)} ${name}。`,
  };
}

export const lesson4: Lesson = {
  id: 4,
  title: '调内和弦',
  summary: '大调里的七个和弦：I ii iii IV V vi vii°',
  steps: [
    {
      title: '大调音阶',
      text: `
        **大调音阶** 就是 do re mi fa sol la si do。从主音出发，相邻两个音隔的半音数永远是 **全 全 半 全 全 全 半**（在一根弦上就是隔 2 2 1 2 2 2 1 品）。

        图里把大调音阶排在同一根弦上，间隔一眼就能看出来：只有 **3→4** 和 **7→1** 是半音（紧挨着），其余都隔一品。

        换个调，七个音名变了，间隔的规律不变。切到「级数」看 1–7，▶ 播放听一遍。
      `,
      controls: ['key', 'labelMode', 'play'],
      init: { quality: 'major' },
      view: (ctx) => {
        const key = keyOf(ctx);
        const run = scaleRun(key, 0, 8);
        const marks = run.map(({ pos, name }, k): Mark =>
          posMark(pos, ctx.labelMode === 'name' ? prettyNote(name) : String((k % 7) + 1), k % 7 === 0 ? 'root' : 'other'),
        );
        return {
          marks,
          sequence: marks.map((m) => m.pos),
          fretRange: FULL,
          caption: `${prettyNote(key)} 大调：${scaleNotes(key, 'major').map(prettyNote).join(' ')}`,
        };
      },
    },
    {
      title: '隔一个音取一个',
      text: `
        在大调音阶的任意一个音上 **隔一个音取一个**（第 1、3、5 个），就叠出一个三和弦——正是第 2 课的「叠两个三度」。

        选一个级数，看从它开始的五个音：彩色的三个是取出来的和弦音，灰色是跳过的音。数数品：**根音到三音隔 4 品是大三，隔 3 品是小三**。

        音阶里半音的位置是固定的，所以每一级叠出来的和弦性质也是固定的，和调无关。
      `,
      controls: ['key', 'degree', 'labelMode', 'play'],
      init: { quality: 'major' },
      view: (ctx) => {
        const key = keyOf(ctx);
        const chord = diatonicChords(key, 'major')[ctx.degree];
        const info = mustChordInfo(chord.symbol);
        const run = scaleRun(key, ctx.degree, 5);
        const rootPc = pcOf(run[0].name) ?? 0;
        const marks = run.map(({ pos, name }, k) =>
          posMark(
            pos,
            ctx.labelMode === 'name' ? prettyNote(name) : degreeLabel(pcOf(name) ?? 0, rootPc),
            CHORD_ROLES[k] ?? 'other',
          ),
        );
        return {
          marks,
          sequence: [marks[0].pos, marks[2].pos, marks[4].pos],
          fretRange: FULL,
          caption: `${prettyNote(key)} 大调的 ${chord.roman} 级：${info.notes.map(prettyNote).join(' ')} → ${prettyNote(chord.symbol)}（${triadKind(info)}）`,
        };
      },
    },
    {
      title: 'I ii iii IV V vi vii°',
      text: `
        七个级数叠出来的和弦，在 **任何大调** 里都是同一个规律：

        **I、IV、V 是大三和弦**，**ii、iii、vi 是小三和弦**，**vii° 是减三和弦**（1 ♭3 ♭5）。级数大写表示大三、小写表示小三，° 表示减三。

        所以只要知道调，就能直接说出它的七个和弦。选级数看按法、▶ 播放听一下；减三和弦在这里只弹三根相邻的弦。
      `,
      controls: ['key', 'degree', 'labelMode', 'play'],
      init: { quality: 'major' },
      view: (ctx) => {
        const key = keyOf(ctx);
        const chords = diatonicChords(key, 'major');
        const chord = chords[ctx.degree];
        const v = chordVoicing(chord.symbol);
        return {
          marks: voicingMarks(v, mustChordInfo(chord.symbol), ctx.labelMode),
          voicing: v,
          fretRange: FULL,
          caption: `${prettyNote(key)} 大调：${chords.map((c) => `${c.roman} ${prettyNote(c.symbol)}`).join('　')}`,
        };
      },
    },
  ],
  exercise: {
    kind: 'quiz',
    intro: '每题问某个大调的第几级和弦是什么，四选一。一轮 5 题，答对 4 题过关。',
    makeQuestion: degreeQuestion,
  },
};
```

`src/lessons/index.ts` 换成：

```ts
import { lesson0 } from './00-fretboard-map';
import { lesson1 } from './01-intervals';
import { lesson2 } from './02-triads';
import { lesson3 } from './03-caged';
import { lesson4 } from './04-diatonic';
import type { Lesson } from './types';

/** 按课程顺序排列，id 就是下标 */
export const LESSONS: Lesson[] = [lesson0, lesson1, lesson2, lesson3, lesson4];
```

- [ ] **Step 7: 测试、打包、lint**

Run: `cd ~/guitar-lab && npx vitest run && npm run build && npx oxlint`
Expected：
- 测试全部 PASS（通用检查多了级数这一维，整套测试大约 2–3 秒）；
- 打包成功；
- oxlint 没有输出。

- [ ] **Step 8: 在浏览器里验证**

1. 目录多了「4 调内和弦」。
2. `#/learn/4`：
   - 根音 G 时，第 6 弦 3、5、7、8、10、12、14、15 品 8 个点，G 是红点；
   - 说明行「G 大调：G A B C D E F♯」；
   - ▶ 播放从低到高 8 个音；
   - 根音选 C，点换到第 5 弦 3–15 品。
3. 第 2 步：
   - 控件里有一排 `I ii iii IV V vi vii°`；
   - 选 `ii`：第 5 弦空弦 A 起 5 个点，A 红、C 黄、E 蓝，B、D 灰；
   - 说明行「G 大调的 ii 级：A C E → Am（小三和弦）」；
   - ▶ 播放 A、C、E 三个音；
   - 切「级数」，标签是 `1 2 ♭3 4 5`。
4. 第 3 步：
   - 级数沿用上一步的 `ii`，显示开放 Am；
   - 选 `vii°`，显示 F♯dim，只有三根弦有点，其余弦画 ×；
   - 说明行列出七个和弦「I G　ii Am　…　vii° F♯dim」；
   - ▶ 播放扫弦。
5. 练习：
   - 每题「X 大调的第 N 级和弦是什么？」四个和弦名；
   - 答完显示解释，例如「…第 6 级是 vi：E G B，是小三和弦 Em。」；
   - 一轮答对 4 题，目录 4 后面出现 ✓。
6. 回到第 3 课第 2 步：控件、横按条滑动都和以前一样。
7. 控制台没有报错。

- [ ] **Step 9: 提交**

```bash
cd ~/guitar-lab
git add -A
git commit -m "Add degree control, step captions and lesson 4 (diatonic chords)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 7: 第 5 课「和弦进行」+ 听辨题

**Files:**
- Modify: `src/exercises/types.ts`、`src/exercises/ChoiceQuiz.tsx`、`src/lessons/helpers.ts`、`src/lessons/index.ts`
- Create: `src/lessons/05-progressions.ts`
- Test: `src/lessons/lessons.test.ts`

**Interfaces:**
- Consumes：
  - `romanToChords`（Task 1）；
  - `nearestChain`（Task 2）；
  - `playProgression`、`stop`（Task 3）；
  - `ProgressionChord`、`playableCaged`、`mustChordInfo`（Task 6）。
- Produces：
  - `ChoiceQuestion` 加 `progression?: Voicing[]`
  - `progressionChords(romans: string[], key: string, mode: LabelMode): ProgressionChord[]`
  - `lesson5: Lesson`

- [ ] **Step 1: 写失败的测试**

`src/lessons/lessons.test.ts`：
- `checkQuestion` 里四选一分支的最后，`expect(q.explain).toContain(q.options[q.answer]);` 后面加一行：

  ```ts
      for (const v of q.progression ?? []) expect(v.frets).toHaveLength(STRING_COUNT);
  ```

- 文件末尾追加：

```ts
describe('第 5 课 和弦进行', () => {
  it('第 1 步：G 调 I–V–vi–IV 是 G D Em C，四个都在开放把位', () => {
    const v = view(5, 0);
    expect(v.progression?.map((c) => [c.roman, c.name])).toEqual([['I', 'G'], ['V', 'D'], ['vi', 'Em'], ['IV', 'C']]);
    expect(v.progression?.map((c) => c.voicing.frets)).toEqual([
      [3, 2, 0, 0, 0, 3], [null, null, 0, 2, 3, 2], [0, 2, 2, 0, 0, 0], [null, 3, 2, 0, 1, 0],
    ]);
    expect(v.marks).toEqual(v.progression?.[0].marks);
  });
  it('第 5 步：E 调布鲁斯 12 小节；就近选按法时不用平移出去的 C 形、G 形', () => {
    const chords = view(5, 4, { tonicPc: 4 }).progression ?? [];
    expect(chords.map((c) => c.name).join(' ')).toBe('E E E E A A E E B A E E');
    for (const c of chords) {
      const shape = c.voicing.shape;
      expect(shape === 'E' || shape === 'A' || shape === 'D' || c.voicing.frets.includes(0)).toBe(true);
    }
  });
  it('练习：第 2、4 题是听辨题（带一段进行），第 1、3、5 题问一组和弦名', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const listen = question(5, seed, 1);
      const spell = question(5, seed, 0);
      if (listen.kind !== 'choice' || spell.kind !== 'choice') throw new Error('第 5 课应该是四选一');
      expect(listen.progression?.length).toBeGreaterThanOrEqual(3);
      expect(spell.progression).toBeUndefined();
      expect(spell.prompt).toMatch(/在 .+ 调是哪组和弦？$/);
    }
  });
});
```

- [ ] **Step 2: 确认测试失败**

Run: `cd ~/guitar-lab && npx vitest run src/lessons`
Expected: FAIL，`ChoiceQuestion` 上没有 `progression`，`LESSONS[5]` 是 undefined。

- [ ] **Step 3: 听辨题**

`src/exercises/types.ts`：`ChoiceQuestion` 的 `board?: ...` 那行后面加：

```ts
  /** 听辨题：「听一下」按拍子播放这串按法，不显示指板 */
  progression?: Voicing[];
```

`src/exercises/ChoiceQuiz.tsx` 整个换成：

```tsx
import { useEffect, useState } from 'react';
import { playProgression, stop, strum } from '../audio/engine';
import { Fretboard } from '../components/Fretboard/Fretboard';
import type { ChoiceQuestion } from './types';

type Props = { question: ChoiceQuestion; onAnswered: (correct: boolean) => void };

/** 听辨题放得快一点，一段四个和弦 8 秒 */
const LISTEN_BPM = 120;

/** 四选一：选了就显示对错和解释，不能改 */
export function ChoiceQuiz({ question: q, onAnswered }: Props) {
  const [chosen, setChosen] = useState<number | null>(null);
  const [audioError, setAudioError] = useState(false);
  const voicing = q.board?.voicing;
  const listen = q.progression;
  // 换题、离开练习时停掉还在播的声音
  useEffect(() => stop, []);

  const choose = (i: number) => {
    if (chosen !== null) return;
    setChosen(i);
    onAnswered(i === q.answer);
  };
  const hear = async () => {
    let ok = true;
    if (listen) ok = await playProgression(listen, LISTEN_BPM, false, () => {});
    else if (voicing) ok = await strum(voicing);
    setAudioError(!ok);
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
      {(voicing || listen) && (
        <div className="toolbar">
          <button type="button" onClick={hear}>▶ 听一下</button>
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

- [ ] **Step 4: 和弦进行的按法**

`src/lessons/helpers.ts`：
- 文件开头的 import 换成：

  ```ts
  import type { Mark, MarkRole } from '../components/Fretboard/Fretboard';
  import { voicingMarks } from '../marks';
  import type { LabelMode } from '../store/progress';
  import { chordInfo, triadSymbol, type ChordInfo } from '../theory/chords';
  import { noteAt, type FretPos } from '../theory/fretboard';
  import { lowestFret } from '../theory/intervals';
  import { romanToChords } from '../theory/keys';
  import { pcOf, prettyNote, type Quality } from '../theory/notes';
  import { cagedVoicing, cagedVoicings } from '../voicings/caged';
  import { nearestChain } from '../voicings/nearest';
  import { triadShapes } from '../voicings/triads';
  import type { CagedShape, Voicing } from '../voicings/types';
  import type { ProgressionChord } from './types';
  ```

- 文件末尾追加：

```ts
/** 一串级数在某个大调里的和弦；按法就近选，第一个和弦取最低的 */
export function progressionChords(romans: string[], key: string, mode: LabelMode): ProgressionChord[] {
  const symbols = romanToChords(romans, key);
  if (!symbols) throw new Error(`认不出级数 ${romans.join(' ')}`);
  const infos = symbols.map(mustChordInfo);
  const voicings = nearestChain(infos.map(lessonVoicings));
  return symbols.map((symbol, i) => {
    const voicing = voicings[i];
    if (!voicing) throw new Error(`${symbol} 没有按法`);
    return { roman: romans[i], name: prettyNote(symbol), voicing, marks: voicingMarks(voicing, infos[i], mode) };
  });
}
```

G 调 I–V–vi–IV 选出来是开放的 G、D、Em、C（`320003`、`xx0232`、`022000`、`x32010`）。

- [ ] **Step 5: 第 5 课内容**

`src/lessons/05-progressions.ts`：

```ts
import { pick, randInt, type Rng } from '../exercises/random';
import { choiceFrom } from '../exercises/round';
import type { ChoiceQuestion } from '../exercises/types';
import type { FretRange } from '../theory/fretboard';
import { romanToChords } from '../theory/keys';
import { prettyNote, tonicName } from '../theory/notes';
import { progressionChords } from './helpers';
import type { Lesson, StepContext, StepView } from './types';

const FULL: FretRange = [0, 15];

type Pattern = { name: string; romans: string[] };

const POP: Pattern = { name: 'I–V–vi–IV', romans: ['I', 'V', 'vi', 'IV'] };
const SAD: Pattern = { name: 'vi–IV–I–V', romans: ['vi', 'IV', 'I', 'V'] };
const TWO_FIVE_ONE: Pattern = { name: 'ii–V–I', romans: ['ii', 'V', 'I'] };
const CANON: Pattern = { name: '卡农进行', romans: ['I', 'V', 'vi', 'iii', 'IV', 'I', 'IV', 'V'] };
const BLUES: Pattern = { name: '12 小节布鲁斯', romans: ['I', 'I', 'I', 'I', 'IV', 'IV', 'I', 'I', 'V', 'IV', 'I', 'I'] };

/** 听辨题的五个套路；写和弦题只用短的三个 */
const LISTEN = [POP, SAD, TWO_FIVE_ONE, CANON, BLUES];
const SPELL = [POP, SAD, TWO_FIVE_ONE];

/** 这一课只讲大调，不管上一课留下的是大三还是小三 */
function progressionView(ctx: StepContext, p: Pattern): StepView {
  const chords = progressionChords(p.romans, tonicName(ctx.tonicPc, 'major'), ctx.labelMode);
  return { marks: chords[0].marks, voicing: chords[0].voicing, fretRange: FULL, progression: chords };
}

/** 听一段随机调的进行，四选一辨认套路 */
function listenQuestion(rng: Rng): ChoiceQuestion {
  const p = pick(rng, LISTEN);
  const key = tonicName(randInt(rng, 0, 11), 'major');
  const chords = progressionChords(p.romans, key, 'name');
  const { options, answer } = choiceFrom(rng, p.name, LISTEN.map((x) => x.name));
  return {
    kind: 'choice',
    prompt: '▶ 听一段和弦进行（每个和弦 4 拍），它是哪个套路？',
    options,
    answer,
    progression: chords.map((c) => c.voicing),
    explain: `答案是 ${p.name}（${p.romans.join('–')}），这段在 ${prettyNote(key)} 调：${chords.map((c) => c.name).join(' ')}。`,
  };
}

/** 四选一：某个进行在某个调是哪组和弦 */
function spellQuestion(rng: Rng): ChoiceQuestion {
  const p = pick(rng, SPELL);
  const pc = randInt(rng, 0, 11);
  const key = tonicName(pc, 'major');
  const symbolsIn = (k: string) => romanToChords(p.romans, k) ?? [];
  const spell = (symbols: string[]) => symbols.map(prettyNote).join(' ');
  const symbols = symbolsIn(key);
  const correct = spell(symbols);
  const { options, answer } = choiceFrom(rng, correct, [
    spell(symbolsIn(tonicName(pc + 2, 'major'))),
    spell(symbolsIn(tonicName(pc + 5, 'major'))),
    spell(symbolsIn(tonicName(pc + 7, 'major'))),
    spell(symbols.map((s) => s.replace(/m$/, ''))), // 把小三和弦错当成大三
  ]);
  return {
    kind: 'choice',
    prompt: `${p.name} 在 ${prettyNote(key)} 调是哪组和弦？`,
    options,
    answer,
    explain: `${prettyNote(key)} 调里 ${p.romans.map((r, i) => `${r} = ${prettyNote(symbols[i])}`).join('、')}，所以是 ${correct}。`,
  };
}

export const lesson5: Lesson = {
  id: 5,
  title: '和弦进行',
  summary: '几个常用套路，为什么好听',
  steps: [
    {
      title: 'I–V–vi–IV',
      text: `
        一首歌的和弦大多是调内和弦按某个顺序轮流出现，这个顺序叫 **和弦进行**。用级数记，换调时级数不变。

        **I–V–vi–IV** 是流行歌里最常见的进行，很多歌从头到尾就是这四个和弦循环：G 调是 G D Em C，C 调是 C G Am F。

        ▶ 播放听一遍（每个和弦 4 拍），指板跟着换按法；点上面的和弦可以单独听。按法是 **就近选** 的：每个和弦挑离上一个最近的 CAGED 指型，手不用满琴颈跑。
      `,
      controls: ['key', 'labelMode', 'play'],
      init: { quality: 'major' },
      view: (ctx) => progressionView(ctx, POP),
    },
    {
      title: 'vi–IV–I–V',
      text: `
        同样四个和弦换个起点，从 **vi** 开始：**vi–IV–I–V**。和弦一个没变，但第一个是小三和弦，整段听起来更暗、更伤感。

        vi 是这个大调的 **关系小调** 的主和弦：C 大调的 vi 是 Am，A 小调和 C 大调用的是同一组音。从 vi 开始，听起来就像在小调里。
      `,
      controls: ['key', 'labelMode', 'play'],
      init: { quality: 'major' },
      view: (ctx) => progressionView(ctx, SAD),
    },
    {
      title: 'ii–V–I',
      text: `
        **ii–V–I** 是爵士里最重要的进行，流行歌里也常见。关键在最后一步 **V → I**：

        V 和弦的三音是调的第 7 级，离主音只差一个半音，听起来「还没完」、想往上走到主音，这叫 **属到主的解决**。ii → V、V → I 的根音都是往上走四度，一环扣一环。

        听听最后落到 I 时那种「到家了」的感觉。
      `,
      controls: ['key', 'labelMode', 'play'],
      init: { quality: 'major' },
      view: (ctx) => progressionView(ctx, TWO_FIVE_ONE),
    },
    {
      title: '卡农',
      text: `
        帕赫贝尔《卡农》的进行：**I–V–vi–iii–IV–I–IV–V**，八个和弦，很多流行歌直接借来用。

        相邻的和弦常有 **共同音**：C 调里 C 和 G 共用 G，Am 和 Em 共用 E，F 和 C 共用 C。共同音连着前后两个和弦，所以换和弦时听起来很顺。
      `,
      controls: ['key', 'labelMode', 'play'],
      init: { quality: 'major' },
      view: (ctx) => progressionView(ctx, CANON),
    },
    {
      title: '12 小节布鲁斯',
      text: `
        **12 小节布鲁斯** 只用 I、IV、V 三个和弦，排法固定：**I I I I ｜ IV IV I I ｜ V IV I I**，每个和弦一小节，12 小节一轮。蓝调、摇滚和很多老歌都是这个骨架。

        实际弹的时候常把三个和弦都换成属七和弦（如 E7 A7 B7），味道更足。可以到「工具 → 和弦进行」里输入 I7 IV7 V7 试试。
      `,
      controls: ['key', 'labelMode', 'play'],
      init: { quality: 'major' },
      view: (ctx) => progressionView(ctx, BLUES),
    },
  ],
  exercise: {
    kind: 'quiz',
    intro: '一轮 5 题：第 1、3、5 题问某个进行在某个调是哪组和弦；第 2、4 题播放一段随机调的进行，听出它是哪个套路。答对 4 题过关。',
    makeQuestion: (rng, index) => (index % 2 === 1 ? listenQuestion(rng) : spellQuestion(rng)),
  },
};
```

`src/lessons/index.ts`：import 里加 `import { lesson5 } from './05-progressions';`（放在 `lesson4` 那行后面），`LESSONS` 改成：

```ts
export const LESSONS: Lesson[] = [lesson0, lesson1, lesson2, lesson3, lesson4, lesson5];
```

- [ ] **Step 6: 测试、打包、lint**

Run: `cd ~/guitar-lab && npx vitest run && npm run build && npx oxlint`
Expected：测试全部 PASS；打包成功；oxlint 没有输出。

- [ ] **Step 7: 在浏览器里验证**

1. `#/learn/5`，根音 G：
   - 控件下面一排 `I G`、`V D`、`vi Em`、`IV C`；
   - 指板是开放 G。
2. 真点「▶ 播放」：
   - 每拍扫一次，每 2.4 秒换一个和弦，高亮和指板跟着换；
   - 按钮是「■ 停止」，4 个和弦放完自己变回「▶ 播放」。
3. 点 `vi Em`：扫一下 Em，指板换成 Em。
4. 播放中换根音：停下，回到第一个和弦。
5. 播放中点「2. vi–IV–I–V」：声音停止。
6. 第 5 步根音选 E：12 个按钮 `E E E E A A E E B A E E`，B 是 2 品 A 形横按。
7. 练习：
   - 第 1 题问「X 在 Y 调是哪组和弦？」；
   - 第 2 题只有「▶ 听一下」，没有指板，点了播放一段进行；
   - 选完，解释写出套路、调和和弦名；
   - 换到下一题时声音停止。
8. 第 3 课练习的「▶ 听一下」照常扫弦。
9. 控制台没有报错。

- [ ] **Step 8: 提交**

```bash
cd ~/guitar-lab
git add -A
git commit -m "Add lesson 5 (chord progressions) with listening questions

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 8: 第 6 课「音阶指型」

**Files:**
- Modify: `src/lessons/helpers.ts`、`src/lessons/index.ts`
- Create: `src/lessons/06-scale-boxes.ts`
- Test: `src/lessons/lessons.test.ts`

**Interfaces:**
- Consumes：
  - `scaleBox`、`BoxScale`、`ScaleBox`（Task 2）；
  - 已有的 `noteSetMarks`、`voicingMarks`、`triadInfo`、`posMark`、`samePos`。
- Produces：
  - `mustBox(tonic: string, scale: BoxScale, shape: CagedShape): ScaleBox`
  - `lesson6: Lesson`

- [ ] **Step 1: 写失败的测试**

`src/lessons/lessons.test.ts` 文件末尾追加：

```ts
describe('第 6 课 音阶指型', () => {
  it('第 1 步：G 大调五声铺满琴颈，主音标红', () => {
    const v = view(6, 0);
    expect(v.caption).toBe('G 大调五声：G A B D E');
    expect(new Set(v.marks.map((m) => m.label))).toEqual(new Set(['G', 'A', 'B', 'D', 'E']));
    expect(v.marks.filter((m) => m.role === 'root').every((m) => m.label === 'G')).toBe(true);
  });
  it('第 2 步：A 小调五声 E 形，5 品 Am 横按上的点按和弦上色，其余灰色', () => {
    const v = view(6, 1, { tonicPc: 9, quality: 'minor', tonic: 'A' });
    expect(v.marks.map((m) => [m.pos.string, m.pos.fret, m.role])).toEqual([
      [0, 5, 'root'], [0, 8, 'other'], [1, 5, 'other'], [1, 7, 'fifth'], [2, 5, 'other'], [2, 7, 'root'],
      [3, 5, 'third'], [3, 7, 'other'], [4, 5, 'fifth'], [4, 8, 'other'], [5, 5, 'root'], [5, 8, 'other'],
    ]);
    expect(v.caption).toBe('E 形 · 5–8 品');
  });
  it('第 2 步：切换指型时点的 id 不变（弦-第几个），点沿弦滑到下一个 box', () => {
    const ids = (shape: 'E' | 'D') => view(6, 1, { shape }).marks.map((m) => m.id);
    expect(ids('E')).toEqual(ids('D'));
  });
  it('第 3 步：G 大调音阶 E 形，五声之外的 C 和 F♯ 是紫色', () => {
    const v = view(6, 2);
    expect(v.marks).toHaveLength(17);
    expect(v.marks.filter((m) => m.role === 'seventh').map((m) => [m.pos.string, m.pos.fret, m.label])).toEqual([
      [0, 2, 'F♯'], [1, 3, 'C'], [2, 4, 'F♯'], [3, 5, 'C'], [5, 2, 'F♯'],
    ]);
  });
  it('练习：要点 12 个；点到 box 外面算错', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const q = question(6, seed);
      if (q.kind !== 'fretboard') throw new Error('第 6 课应该是点指板题');
      expect(q.picks).toBe(12);
      const box = q.check([]).missed;
      const outside = [0, 1, 2, 3, 4, 5, 6].map((d) => ({ string: 0, fret: box[0].fret + d })).find(
        (p) => p.fret <= 15 && !box.some((b) => b.string === p.string && b.fret === p.fret),
      )!;
      expect(q.check([box[0], outside]).each).toEqual([true, false]);
    }
  });
});
```

- [ ] **Step 2: 确认测试失败**

Run: `cd ~/guitar-lab && npx vitest run src/lessons`
Expected: FAIL，`LESSONS[6]` 是 undefined。

- [ ] **Step 3: `mustBox`**

`src/lessons/helpers.ts`：
- import 里在 `import { nearestChain } from '../voicings/nearest';` 后面加：

  ```ts
  import { scaleBox, type BoxScale, type ScaleBox } from '../voicings/scaleBoxes';
  ```

- 文件末尾追加：

```ts
/** 音阶 box；模板保证 12 个根音 × 三种音阶 × 5 个形都放得下 */
export function mustBox(tonic: string, scale: BoxScale, shape: CagedShape): ScaleBox {
  const box = scaleBox(tonic, scale, shape);
  if (!box) throw new Error(`${tonic} ${scale} 的 ${shape} 形 box 放不进指板`);
  return box;
}
```

- [ ] **Step 4: 第 6 课内容**

`src/lessons/06-scale-boxes.ts`：

```ts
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
import { mustBox, posMark, triadInfo } from './helpers';
import type { Lesson, StepContext, StepView } from './types';

const FULL: FretRange = [0, 15];
const PENTATONIC: Record<Quality, BoxScale> = { major: 'major pentatonic', minor: 'minor pentatonic' };
const SCALE_TEXT: Record<Quality, string> = { major: '大调五声', minor: '小调五声' };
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

const span = (ps: FretPos[]) => {
  const frets = ps.map((p) => p.fret);
  return `${Math.min(...frets)}–${Math.max(...frets)} 品`;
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
    caption: `${shape} 形 · ${span(box.positions)}`,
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
    prompt: `这是 ${chordName} 和弦的 ${shape} 形。点出它所在位置的 ${prettyNote(tonic)} ${SCALE_TEXT[quality]} box：每根弦两个音，一共 ${box.positions.length} 个（和弦音也要点）。`,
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
    explain: `${prettyNote(tonic)} ${SCALE_TEXT[quality]} = ${notes.map(prettyNote).join(' ')}；${shape} 形的 box 在 ${span(box.positions)}，每根弦两个音。`,
  };
}

export const lesson6: Lesson = {
  id: 6,
  title: '音阶指型',
  summary: '五声音阶的 5 个 box，每个包着一个 CAGED 指型',
  steps: [
    {
      title: '五声音阶',
      text: `
        **五声音阶** 只有五个音：**大调五声 = 1 2 3 5 6**（大调音阶去掉 4 和 7），**小调五声 = 1 ♭3 4 5 ♭7**。

        去掉的正好是大调里那两个半音（3→4、7→1），剩下的音两两之间都不刺耳，怎么弹都不太会错，所以 solo 和即兴最常用它。

        关系大小调的五声是同一组音：G 大调五声和 E 小调五声都是 G A B D E，只是主音（红点）不同。用「大三 / 小三」切换大调五声和小调五声。
      `,
      controls: ['key', 'quality', 'labelMode', 'play'],
      view: (ctx) => {
        const scale = PENTATONIC[ctx.quality];
        const notes = scaleNotes(ctx.tonic, scale);
        return {
          marks: noteSetMarks(notes, ctx.tonic, ctx.labelMode, FULL),
          sequence: ascending(mustBox(ctx.tonic, scale, 'E').positions),
          fretRange: FULL,
          caption: `${prettyNote(ctx.tonic)} ${SCALE_TEXT[ctx.quality]}：${notes.map(prettyNote).join(' ')}`,
        };
      },
    },
    {
      title: '五个 box',
      text: `
        五声音阶在整条指板上可以切成 **5 个 box**，每个 box 跨 4–5 品、每根弦两个音，手不用移动就能弹完。

        每个 box 正好包着一个 **CAGED 和弦指型**：彩色的点就是那个和弦（红 = 根音），灰色是和弦外的音阶音。所以记 box 不用死背：先找到和弦形状，box 就在它周围。

        依次点 C / A / G / E / D，看五个 box 怎样首尾相接铺满琴颈，顺序和 CAGED 一样。
      `,
      controls: ['key', 'quality', 'shape', 'labelMode', 'play'],
      view: (ctx) => boxView(ctx, ctx.tonic, ctx.quality, PENTATONIC[ctx.quality], ctx.shape),
    },
    {
      title: '大调音阶的五个位置',
      text: `
        把大调五声的每个 box 补上 **4 和 7** 两个音（紫色），就是 **大调音阶** 的五个位置，每根弦两到三个音。

        和五声 box 一样，每个位置对应一个 CAGED 和弦指型。练音阶时先按和弦，再弹它周围的音阶，手和耳朵会一起记住「这个音在和弦里是几级」。
      `,
      controls: ['key', 'shape', 'labelMode', 'play'],
      init: { quality: 'major' },
      view: (ctx) => boxView(ctx, tonicName(ctx.tonicPc, 'major'), 'major', 'major', ctx.shape),
    },
  ],
  exercise: {
    kind: 'quiz',
    intro: '每题给一个 CAGED 和弦指型（大三和弦配大调五声，小三和弦配小调五声），点出它所在位置的五声音阶 box 的全部 12 个音。一轮 5 题，答对 4 题过关。',
    makeQuestion: boxQuestion,
  },
};
```

要点：
- box 里的点：
  - CAGED 和弦上的点按和弦角色上色；
  - 大调音阶多出来的 4、7 用紫色（借 `seventh` 的颜色）。`target` 的琥珀色和三音的黄色太像，所以不用它。
- 点的 id 取「弦-第几个音」，切换指型时点沿弦滑到下一个 box。
- 练习要点全部 12 个音，和弦音也要点。和弦的标记点在下面，点过的会盖上对错色。

`src/lessons/index.ts` 换成：

```ts
import { lesson0 } from './00-fretboard-map';
import { lesson1 } from './01-intervals';
import { lesson2 } from './02-triads';
import { lesson3 } from './03-caged';
import { lesson4 } from './04-diatonic';
import { lesson5 } from './05-progressions';
import { lesson6 } from './06-scale-boxes';
import type { Lesson } from './types';

/** 按课程顺序排列，id 就是下标 */
export const LESSONS: Lesson[] = [lesson0, lesson1, lesson2, lesson3, lesson4, lesson5, lesson6];
```

- [ ] **Step 5: 测试、打包、lint**

Run: `cd ~/guitar-lab && npx vitest run && npm run build && npx oxlint`
Expected：测试全部 PASS；打包成功；oxlint 没有输出。

- [ ] **Step 6: 在浏览器里验证**

1. `#/learn/6`，根音 G、大三：
   - 说明行「G 大调五声：G A B D E」，指板铺满，G 是红点；
   - 切「小三」，变成「G 小调五声：G B♭ C D F」；
   - ▶ 播放：E 形 box 从低到高弹一遍。
2. 第 2 步，根音 A、小三、E 形：
   - 说明行「E 形 · 5–8 品」；
   - 5 品 Am 横按上的 6 个点彩色，其余 6 个灰色；
   - 依次点 C / A / G / E / D：每根弦上的点沿弦滑动，五个 box 首尾相接。
3. 第 3 步（自动切回大三），根音 G、E 形：
   - 17 个点；
   - C 和 F♯ 是紫色；
   - ▶ 播放从低到高弹一遍大调音阶。
4. 练习：
   - 题目「这是 X 和弦的 Y 形。点出它所在位置的 … box：每根弦两个音，一共 12 个（和弦音也要点）。」；
   - 「还要点 12 个」；
   - 点对 12 个判对；点错一个后点满，虚线圈出漏掉的位置；
   - 过关后目录 6 后面出现 ✓。
5. 控制台没有报错。

- [ ] **Step 7: 提交**

```bash
cd ~/guitar-lab
git add -A
git commit -m "Add lesson 6 (pentatonic boxes and major scale positions)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 9: 手机布局

**Files:**
- Modify: `src/pages/LessonPage.tsx`、`src/pages/LessonPage.css`、`src/index.css`、`src/components/Segmented/Segmented.css`

**Interfaces:**
- Consumes：`LESSONS`、`lessonPath`、`useNavigate`（react-router）。
- Produces：宽度 < 768px 时，课程目录变成顶部下拉菜单 `.lesson-picker`。

现状：
- 指板容器已经能横向滚动（`.fretboard-wrap { overflow-x: auto }`，SVG 最小宽 720px）；
- 工具栏、和弦按钮条、步骤标签都会换行；
- 只剩目录要按设计文档改成下拉菜单，再收一收边距。

- [ ] **Step 1: 课程下拉菜单**

`src/pages/LessonPage.tsx`：
- 第 2 行 import 改成：

  ```tsx
  import { Link, Navigate, NavLink, useNavigate, useParams } from 'react-router';
  ```

- 在 `const { progress, update } = useProgress();` 后面加一行（hooks 要在提前 return 之前调用）：

  ```tsx
    const navigate = useNavigate();
  ```

- 在 `<section className="page lesson-main">` 和 `<p className="muted lesson-kicker">` 之间插入：

```tsx
        {/* 手机上左侧目录收起来，换成这个下拉菜单 */}
        <select
          className="lesson-picker"
          aria-label="选择课程"
          value={lesson.id}
          onChange={(e) => navigate(lessonPath(Number(e.target.value), 0))}
        >
          {LESSONS.map((l) => (
            <option key={l.id} value={l.id}>
              {`第 ${l.id} 课 · ${l.title}${progress.completedLessons.includes(l.id) ? ' ✓' : ''}`}
            </option>
          ))}
        </select>
```

`src/pages/LessonPage.css`：文件末尾原来的手机样式

```css
@media (max-width: 767px) {
  .lesson-layout { grid-template-columns: minmax(0, 1fr); gap: 12px; }
  .lesson-nav ol { flex-direction: row; overflow-x: auto; position: static; }
  .lesson-nav a { white-space: nowrap; }
}
```

换成：

```css
.lesson-picker { display: none; }

@media (max-width: 767px) {
  .lesson-layout { grid-template-columns: minmax(0, 1fr); gap: 12px; }
  .lesson-nav { display: none; }
  .lesson-picker {
    display: block;
    width: 100%;
    margin-bottom: 12px;
  }
}
```

- [ ] **Step 2: 手机上收边距，输入框不触发 iOS 自动放大**

`src/index.css`：文件末尾原来的

```css
@media (max-width: 767px) {
  .app-header { padding: 10px 16px; gap: 16px; }
  .app-main { padding: 16px; }
}
```

换成：

```css
@media (max-width: 767px) {
  .app-header { padding: 10px 16px; gap: 16px; }
  .app-main { padding: 12px; }
  .card { padding: 8px; }
  /* 输入框字号不小于 16px，iOS 才不会在点进去时自动放大页面 */
  input, select { font-size: 16px; }
}
```

`src/components/Segmented/Segmented.css` 文件末尾追加（7 个级数按钮在 375px 宽也放得下）：

```css
@media (max-width: 767px) {
  .segmented button { padding: 6px 10px; }
}
```

- [ ] **Step 3: 测试、打包、lint**

Run: `cd ~/guitar-lab && npx vitest run && npm run build && npx oxlint`
Expected：测试全部 PASS；打包成功；oxlint 没有输出。

- [ ] **Step 4: 在浏览器里验证（手机宽度）**

浏览器面板 `resize_window` 选 `mobile`（375×812），依次打开下面几页。每页都在控制台跑一次：

```js
({ docW: document.documentElement.scrollWidth,
   overflow: [...document.querySelectorAll('.app-main *')]
     .filter((el) => el.getBoundingClientRect().right > innerWidth + 1 && !el.closest('.fretboard-wrap'))
     .map((el) => el.className || el.tagName) })
```

Expected：`docW` 是 375，`overflow` 是空数组（只有指板容器里面可以比屏幕宽）。

1. `#/learn/3/2`：
   - 左侧目录不见了，顶部是下拉菜单「第 3 课 · CAGED」，过关的课后面带 ✓；
   - 选「第 5 课 · 和弦进行」，跳到 `#/learn/5`；
   - 指板在卡片里能左右滑动，页面本身不能左右滑。
2. `#/learn/4/2`：一排 7 个级数按钮不超出屏幕。
3. `#/learn/5`：和弦按钮条换行正常，播放正常。
4. `#/tools/key`、`#/tools/progression`、`#/tools/chord`：工具切换、工具栏、按钮条都在屏幕内。
5. 点输入框时页面不会自动放大（字号 16px）。
6. `resize_window` 设回 `desktop`：左侧目录回来了，下拉菜单不显示。

- [ ] **Step 5: 提交**

```bash
cd ~/guitar-lab
git add -A
git commit -m "Mobile layout: lesson picker dropdown, tighter spacing

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 10: 打包发布 + 文档

**Files:**
- Modify: `index.html`、`README.md`、`docs/superpowers/specs/2026-12-04-guitar-lab-design.md`

- [ ] **Step 1: doctype 改成大写**

`index.html` 第 1 行 `<!doctype html>` 改成 `<!DOCTYPE html>`。artifact 的规则要求页面以 `<!DOCTYPE html>` 开头。

- [ ] **Step 2: 打包**

Run: `cd ~/guitar-lab && npx vitest run && npm run build && npx oxlint && find dist -type f | sort`
Expected：测试全部 PASS；打包成功；oxlint 没有输出。`dist/` 里正好 17 个文件：
- `index.html`
- `favicon.svg`
- `assets/index-*.js`、`assets/index-*.css`（文件名里的 hash 每次打包可能不同）
- `samples/guitar-acoustic/` 下 12 个 mp3 和 `CREDITS.txt`

- [ ] **Step 3: 发布前逐个看一遍 dist 里的文件**

publish_files 的规则：发布出去的每个文件都要先看过。
1. 读全文：
   - `dist/index.html`：第一行是 `<!DOCTYPE html>`，引用的是 `./assets/...` 相对路径；
   - `dist/assets/index-*.css`；
   - `dist/favicon.svg`；
   - `dist/samples/guitar-acoustic/CREDITS.txt`：署名和 CC BY 3.0。
2. JS 包是这个仓库的源码加上 react、react-dom、react-router、tonal、tone 打包出来的：
   - `grep -c '吉他指板' dist/assets/index-*.js` 应该 ≥ 1（来自 Fretboard 的 aria-label）；
   - `grep -o 'https\?://[a-zA-Z0-9./_-]*' dist/assets/index-*.js | sort -u` 列出里面出现的网址，应该只有库自带的文档或命名空间链接（如 `www.w3.org`、`reactjs.org`/`react.dev`）、页脚的 `github.com/nbrosowsky/tonejs-instruments` 和 `creativecommons.org`。不能有任何会把数据发出去的地址。
3. mp3：`for f in dist/samples/guitar-acoustic/*.mp3; do afinfo "$f" | grep -E 'File type|estimated duration'; done`。每个都应该是 MPEG Layer 3 音频，几秒长。

有任何一个文件不对劲，停下来告诉用户，不要发布。

- [ ] **Step 4: 发布成私人 artifact**

1. 这个会话还没读过 artifact 规则的话，先调 `mcp__claude-artifacts__guide`（topic `pages`）。
2. 调 `mcp__claude-artifacts__publish_files`：
   - 不带 slug（新建）；
   - `title: "Guitar Lab"`，`icon: "music"`；
   - `files` 是 `dist/` 里全部 17 个文件。每个的 `as` 是相对 `dist/` 的路径（如 `index.html`、`assets/index-XXXX.js`、`samples/guitar-acoustic/E2.mp3`），`path` 是绝对路径（如 `/Users/wangyizhi/guitar-lab/dist/index.html`）。
3. 记下返回的 `slug`、`version`、`url`。以后更新时带上 slug 和 base_version，`mode: "replace"` 重新发布，这样旧 hash 的 js/css 会被删掉。

- [ ] **Step 5: 打开发布后的页面验证**

用 Claude in Chrome（用户的 Chrome，已登录 claude.ai）打开返回的 url：
1. 页面显示出来，默认在第 0 课。
2. 点顶部「工具」、课程目录、步骤标签都能切换。注意：artifact 外层地址栏不会跟着 `#/...` 变，这是正常的。
3. 点指板能出声（采样从 artifact 自己的 `samples/` 加载）。和弦进行播放器能循环播放。
4. 做完一课练习，刷新后 ✓ 还在。如果 artifact 环境不让用 localStorage，进度不保存，但页面照常能用，这也算通过。
5. 控制台没有报错。

如果页面空白，或者声音、跳转不正常：用 superpowers:systematic-debugging 查原因，把现象和控制台报错告诉用户。不要换别的地方发布。

最后请用户用手机打开同一个链接试一下（设计文档的验收标准是「手机上能打开并使用」）。

- [ ] **Step 6: README**

`README.md` 的「## 内容」一节整个换成：

```markdown
## 内容

- 课程 `#/learn`：
  - 第 0 课 指板地图
  - 第 1 课 音程形状
  - 第 2 课 三和弦
  - 第 3 课 CAGED
  - 第 4 课 调内和弦
  - 第 5 课 和弦进行
  - 第 6 课 音阶指型

  每课有讲解步骤和练习。进度存在浏览器本地。
- 工具：
  - `#/tools/chord` 查和弦：看全琴颈按法，听扫弦；
  - `#/tools/key` 查调：调内和弦、音阶 / 五声音阶；
  - `#/tools/progression` 和弦进行：输入和弦名或级数，循环播放，换调。
```

在「## 运行」一节后面加：

```markdown
## 发布

`npm run build` 生成 `dist/`，整个目录发布成 Claude 私人 artifact：<Step 4 返回的 url>

更新时重新 build，再用 publish_files 带上 slug 和 base_version、`mode: "replace"` 发布到同一个 artifact。
```

- [ ] **Step 7: 设计文档跟上实现**

在 `docs/superpowers/specs/2026-12-04-guitar-lab-design.md` 里改这几处：

1. 第 4 行状态改成：

   ```markdown
   - 状态：计划 1（地基、查和弦）、计划 2（课程框架、第 0–3 课）、计划 3（查调、和弦进行、第 4–6 课、手机布局、发布）已完成
   ```

2. 「## 4. 页面结构」第一行 `顶部导航：**课程** / **工具**。` 后面接一句：`三个工具页顶部还有一排「查和弦 / 查调 / 和弦进行」切换。`

3. 「### 5.2 theory/」：
   - 接口代码块里 `diatonicChords` 和 `romanToChords` 两行换成：

     ```ts
     diatonicChords(tonic: string, mode: 'major' | 'minor'): { roman: string; symbol: string }[]   // 小调用自然小调
     romanToChords(romans: string[], key: string): string[] | null    // 级数相对大调音阶：大写大三、小写小三，后缀 7 maj7 ° °7 ø7，前缀 b ♭ #
     parseProgression(text: string, key: string)   // 第一个记号是级数就整串按级数解析，否则按和弦名；认不出时报出那个记号
     transposeChord(symbol: string, from: string, to: string): string | null   // 换调，斜杠低音一起移
     ```

   - 删掉代码块下面那句「`diatonicChords` 和 `romanToChords` 到计划 3（查调、进行播放器）再实现。」

4. 「### 5.3 voicings/」：
   - 「五声音阶 5 个 box、大调音阶 5 个位置同样用模板……」那一条换成：

     ```markdown
     - 五声音阶 5 个 box 用模板：每根弦两个音，写成相对同名 CAGED 指型根音的偏移。小调五声按 A minor 的 5 个经典 box 量出来；大调五声的每个 box 就是关系小调里下一个字母的 box（C ↔ A、A ↔ G、G ↔ E、E ↔ D、D ↔ C）。大调音阶的 5 个位置 = 同一位置大调五声 box 所跨的几品里的全部大调音（每根弦 2–3 个）。`scaleBox(tonic, scale, shape)` 返回 `{ chord, positions }`：box 内所有 FretPos 和与它对齐的 CAGED 和弦。开放的 A、E、D 形放不下 box（要用到 -1 品），这时和弦和 box 一起高 12 品，所以 `cagedVoicing` 多一个可选参数 `rootFret`。
     ```

   - 「**进行播放的按法选择**」下面那段换成：

     ```markdown
     `pickNearest(candidates, previous)`：在当前和弦的候选按法中，选出平均按弦品位（不算空弦）离上一个和弦最近的那个，一样近取排在前面的；没有上一个和弦时取第一个（候选按把位从低到高排，第一个就是最低把位）。`nearestChain` 对一串和弦依次这样选。工具页的候选是 `searchVoicings` 的结果；课程里用 CAGED 指型，但平移出开放把位的 C 形、G 形太难按，不参与选择；减三和弦只弹三根相邻的弦。
     ```

5. 「### 5.4 audio/」：
   - 接口代码块里 `playProgression(...)` 和 `stop(): void` 两行换成：

     ```ts
     playProgression(voicings: (Voicing | null)[], bpm: number, loop: boolean, onChord: (i: number | null) => void): Promise<boolean>   // 不循环时放完调用 onChord(null)
     setTempo(bpm: number): void   // 播放中改速度，马上生效
     stop(): void                  // 停掉进行和所有正在响的音；还没出过声时什么也不做
     ```

   - 「进行播放」那条后面加一句：`用 Tone.Transport 排程（位置写成「小节:拍:0」），界面回调用定时器对准声音响起的时刻（不用 Tone.Draw：页面在后台时它会丢掉回调）。课程里演示用 100 bpm，听辨题用 120 bpm。`

6. 「## 6. 课程」的类型代码块：
   - `controls?: ('play' | 'labelMode' | 'key' | 'quality' | 'shape')[];` 改成 `controls?: ('play' | 'labelMode' | 'key' | 'quality' | 'shape' | 'degree')[];`
   - `view: (ctx: StepContext) => { marks: Mark[]; voicing?: Voicing; fretRange?: [number, number]; sequence?: FretPos[] };` 和它下面的 `};` 换成：

     ```ts
       view: (ctx: StepContext) => StepView;
     };

     type StepView = {
       marks: Mark[];
       voicing?: Voicing;
       fretRange?: [number, number];
       sequence?: FretPos[];               // 有值时「播放」按顺序一个个弹，否则扫 voicing
       caption?: string;                   // 指板上方随控件变化的一行说明
       progression?: { roman: string; name: string; voicing: Voicing; marks: Mark[] }[];   // 演示一段和弦进行
     };
     ```

   - `type StepState = ...` 那行换成：

     ```ts
     type StepState = { tonicPc: number; quality: 'major' | 'minor'; shape: CagedShape; degree: number };   // 换步骤、换课时沿用；degree 是大调级数 0–6
     ```

   - 代码块下面那句末尾补上：`有 \`progression\` 时「播放」按拍子放整段进行，指板跟着换。`

7. 「## 7. 练习题型」最后一段后面加：

   ```markdown
   第 5 课第 1、3、5 题问某个进行在某个调是哪组和弦，第 2、4 题是听辨题（`ChoiceQuestion.progression` 带一串按法，「听一下」按 120 bpm 播放，不显示指板）。第 6 课每题显示一个 CAGED 和弦指型，要点出 box 的全部 12 个音，和弦音也要点。
   ```

8. 「## 8. 工具页」：
   - 查调第二条末尾加「再点一次回到音阶。」
   - 进行播放器的「- 速度滑块、循环开关、播放/停止、「换调」下拉。」换成：

     ```markdown
     - 速度滑块（播放中拖动马上生效）、循环开关（播放中不能改）、播放/停止。「调」下拉兼做换调：输入级数时只换调，输入和弦名时把整串和弦一起移过去。
     ```

- [ ] **Step 8: 整体验收**

Run: `cd ~/guitar-lab && npx vitest run && npm run build && npx oxlint && git status --short`
Expected：
- 测试全部 PASS；
- 打包成功；
- oxlint 没有输出；
- `git status` 只列出 `index.html`、`README.md` 和设计文档。`dist/` 在 `.gitignore` 里，不提交。

在本地浏览器（`http://localhost:5173`）从头走一遍：
1. 清掉进度：控制台执行 `localStorage.removeItem('guitar-lab:v1')`，刷新。
2. 第 4、5、6 课各做一轮练习并过关，目录出现 ✓。
3. 三个工具页各用一次。
4. 控制台没有报错。

- [ ] **Step 9: 提交**

```bash
cd ~/guitar-lab
git add -A
git commit -m "Publish build as artifact; update README and design doc for plan 3

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

- [ ] **Step 10: 收尾分支**

用 superpowers:finishing-a-development-branch：
1. 跑全量测试。
2. 问用户怎么合并：本地合回 `main`，或者保留分支。
3. 照用户的选择执行。

---

## 完成标准

- `npx vitest run` 全部通过（约 200 个），`npm run build` 成功，`npx oxlint` 没有任何输出。
- 浏览器里按 Task 4–9 的清单验证通过：
  - 查调、和弦进行播放器能用：进行能循环播放，指板跟着切换；
  - 第 4–6 课的讲解和练习都能走完，过关后目录打勾；
  - 手机宽度下页面不横向溢出，课程目录是下拉菜单，指板在卡片里横向滚动。
- `dist/` 已发布成 Claude 私人 artifact，链接写进 README。电脑上打开验证通过；手机上由用户打开确认。
- `plan-3-tools-lessons` 分支上有计划文档 1 次 + 10 个任务各 1 次提交，按用户的选择合回 `main` 或保留。
