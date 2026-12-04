# 计划 6：中英切换 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 顶栏加「中 | EN」切换，全站（包括 8 课的讲解和练习）都能切成英文；默认中文，记住选择。

**Architecture:** 语言存在进度的 `settings.lang`。界面组件用 `useLang().t(中文, English)` 就地写两种语言；课程内容和共用名字改成 `Text = { zh, en }`，题目对象一次生成两种语言，渲染时用 `tr(text)` 取当前语言。

**Tech Stack:** Vite + React 19 + TypeScript + tonal + Tone.js；测试 vitest。

## Global Constraints

- 设计文档：`docs/superpowers/specs/2026-12-04-language-switch-design.md`（术语表以它为准）。
- TS 开了 `verbatimModuleSyntax`、`erasableSyntaxOnly`、`noUnusedLocals/Parameters`；`npx oxlint` 必须没有输出。
- 每个任务结束：`npx vitest run` 全过、`npm run build` 成功、`npx oxlint` 无输出，再提交。提交信息末尾加 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`。
- 英文里不能有汉字；只给开发者看的 `throw new Error(...)` 和注释保持中文。
- 和弦名、音名、级数、罗马数字两种语言一样。
- 不推送 GitHub。

---

### Task 1：语言设置、切换按钮、界面文字

**Files:**
- Create: `src/i18n/text.ts`、`src/i18n/text.test.ts`、`src/i18n/useLang.ts`、`src/components/LangToggle/LangToggle.tsx`
- Modify: `src/store/progress.ts`、`src/store/progress.test.ts`、`src/App.tsx`、`src/index.css`，以及有界面文字的组件：`ToolTabs`、`LabelModeToggle`、`Fretboard`（aria）、`pages/LessonPage.tsx`、`pages/lesson/StepPanel.tsx`、`pages/lesson/PracticePanel.tsx`、`exercises/QuizRound.tsx`、`ChoiceQuiz.tsx`、`FretboardQuiz.tsx`、`FindNoteGame.tsx`、`pages/ChordToolPage.tsx`、`KeyToolPage.tsx`、`ProgressionToolPage.tsx`

**Interfaces:**
- Produces: `Lang`、`Text`、`same(s)`、`pick(text, lang)`；`useLang(): { lang, setLang, t, tr }`；`Progress.settings.lang: Lang`。

- [ ] **Step 1：测试**

`src/i18n/text.test.ts`：

```ts
import { describe, expect, it } from 'vitest';
import { pick, same } from './text';

describe('Text', () => {
  it('pick 取对应语言', () => {
    expect(pick({ zh: '课程', en: 'Lessons' }, 'en')).toBe('Lessons');
    expect(pick({ zh: '课程', en: 'Lessons' }, 'zh')).toBe('课程');
  });
  it('same：两种语言一样', () => {
    expect(same('C♯m7')).toEqual({ zh: 'C♯m7', en: 'C♯m7' });
  });
});
```

`src/store/progress.test.ts` 加：

```ts
  it('语言默认中文；旧进度没有 lang 时当作中文；认不出的值当作中文', () => {
    expect(DEFAULT_PROGRESS.settings.lang).toBe('zh');
    const old = memoryStorage({ [STORAGE_KEY]: JSON.stringify({ completedLessons: [], settings: { labelMode: 'name', lastKey: 'G' } }) });
    expect(loadProgress(old).settings.lang).toBe('zh');
    const en = memoryStorage({ [STORAGE_KEY]: JSON.stringify({ settings: { lang: 'en' } }) });
    expect(loadProgress(en).settings.lang).toBe('en');
    const bad = memoryStorage({ [STORAGE_KEY]: JSON.stringify({ settings: { lang: 'fr' } }) });
    expect(loadProgress(bad).settings.lang).toBe('zh');
  });
```

Run: `npx vitest run src/i18n src/store` → FAIL。

- [ ] **Step 2：实现语言设置**

`src/i18n/text.ts`：

```ts
export type Lang = 'zh' | 'en';

/** 一段给人看的文字的两种语言 */
export type Text = { zh: string; en: string };

/** 两种语言写法一样的文字（和弦名、音名） */
export const same = (s: string): Text => ({ zh: s, en: s });

export const pick = (text: Text, lang: Lang): string => text[lang];
```

`src/store/progress.ts`：`import type { Lang } from '../i18n/text';`；`settings` 类型加 `lang: Lang`；`DEFAULT_PROGRESS.settings` 加 `lang: 'zh'`；`loadProgress` 的 settings 改成：

```ts
      settings: {
        ...DEFAULT_PROGRESS.settings,
        ...(p.settings ?? {}),
        lang: p.settings?.lang === 'en' ? 'en' : 'zh',
      },
```

`src/i18n/useLang.ts`：

```ts
import { useProgress } from '../store/useProgress';
import { pick, type Lang, type Text } from './text';

/** 当前语言；t('课程', 'Lessons') 就地写两种语言，tr(text) 取 Text 里当前语言的 */
export function useLang() {
  const { progress, update } = useProgress();
  const lang = progress.settings.lang;
  const setLang = (next: Lang) =>
    update((p) => (p.settings.lang === next ? p : { ...p, settings: { ...p.settings, lang: next } }));
  const t = (zh: string, en: string) => (lang === 'en' ? en : zh);
  const tr = (text: Text) => pick(text, lang);
  return { lang, setLang, t, tr };
}
```

`src/components/LangToggle/LangToggle.tsx`：

```tsx
import { useEffect } from 'react';
import type { Lang } from '../../i18n/text';
import { useLang } from '../../i18n/useLang';
import { Segmented, type SegmentedOption } from '../Segmented/Segmented';

const OPTIONS: SegmentedOption<Lang>[] = [
  { value: 'zh', text: '中' },
  { value: 'en', text: 'EN' },
];

/** 顶栏的中英切换；<html lang> 跟着换 */
export function LangToggle() {
  const { lang, setLang, t } = useLang();
  useEffect(() => {
    document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
  }, [lang]);
  return <Segmented label={t('界面语言', 'Language')} options={OPTIONS} value={lang} onChange={setLang} />;
}
```

`src/App.tsx`：顶栏 `</nav>` 后面加 `<LangToggle />`；「课程 / 工具」、页脚用 `t()`：

```tsx
          <NavLink to="/learn">{t('课程', 'Lessons')}</NavLink>
          <NavLink to="/tools">{t('工具', 'Tools')}</NavLink>
```

页脚英文：`Guitar samples: recorded by the University of Iowa Electronic Music Studios, compiled in tonejs-instruments (Nicholaus Brosowsky), CC BY 3.0`（两个链接不变）。

`src/index.css`：`.app-header .segmented { margin-left: auto; }`（按钮靠右）。

Run: `npx vitest run src/i18n src/store` → PASS。

- [ ] **Step 3：界面文字**

每个组件 `const { t } = useLang();`，把给人看的中文换成 `t('中文', 'English')`（模块顶层的常量选项表挪进组件里，或者写成 `(t) => [...]`）。对照：

| 位置 | 中文 → English |
|---|---|
| ToolTabs | 查和弦 Chords、查调 Keys、和弦进行 Progressions；aria 工具 Tools |
| LabelModeToggle | 音名 Notes、级数 Degrees；aria 标记显示方式 Label style |
| Fretboard | aria 吉他指板 Guitar fretboard |
| LessonPage | 练习 Practice；`第 N 课` Lesson N；下一课：X → Next lesson: X →；aria 课程目录 Lessons、已完成 Completed、选择课程 Choose a lesson、本课步骤 Steps |
| StepPanel | ▶ 播放 / ■ 停止 ▶ Play / ■ Stop；根音 Root；大三 major、小三 minor；`X 形` X shape；aria 大三或小三 Major or minor、CAGED 指型 CAGED shape、级数 Degree、和弦类型 Chord type、和弦进行 Progression；无法播放声音 Can't play sound |
| PracticePanel | ✓ 本课已完成 ✓ Lesson completed |
| QuizRound | 第 i / n 题 Question i / n；下一题 → Next →；看结果 See results；答对 k / n Score k / n；过关！本课已标记完成。 Passed! Lesson marked as complete.；答对 4 题才算过关，再来一轮吧。 You need 4 right to pass. Try another round.；再来一轮 Another round |
| ChoiceQuiz | ▶ 听一下 ▶ Listen；✓ 对了。 ✓ Correct.；✗ 不对。 ✗ Not quite.；无法播放声音 |
| FretboardQuiz | 还要点 k 个 k more to tap；✗ 不对，虚线圈是正确位置。 ✗ Not quite. The dashed circles show the right spots. |
| FindNoteGame | 找出所有的 X · 剩 s 秒 · 找到 a/b · 点错 c → Find every X · s s left · found a/b · misses c；目标音 Target note；开始（60 秒）Start (60 s)；再来一轮 Play again；最高分 Best；全部找到！ Found them all!；时间到，虚线圈是漏掉的位置。 Time's up. The dashed circles show the ones you missed.；得分 s（找到 a − 点错 b） Score s (found a − misses b) |
| ChordToolPage | 查和弦 Chord finder；根音 Root；类型 Type；▶ 扫弦 ▶ Strum；开放把位 Open position；`N 品` Fret N；没找到 4 品内好按的按法…… No easy shape within 4 frets. Below are all the positions of this chord's notes. |
| KeyToolPage | 查调 Key finder；主音 Tonic；大调 major、小调 minor；七声音阶 Full scale、五声音阶 Pentatonic；调内和弦 Chords in the key；说明行两句（见下） |
| ProgressionToolPage | 和弦进行 Progressions；调 Key；套路 Patterns；加和弦 Add chord；三和弦 Triads、七和弦 Sevenths；进行 Progression；还没有和弦…… No chords yet: pick a pattern above, or add chords one by one.；⌫ 删最后一个 ⌫ Delete last；清空 Clear；最多 16 个和弦 Up to 16 chords；▶ 播放 / ■ 停止；速度 Tempo；循环 Loop；底部说明 Pick a pattern to replace the whole progression, or add chords to the end. Chords are stored as scale degrees, so changing the key moves the whole progression. |

KeyToolPage 说明行英文：
- 选了和弦：`${roman} ${chord} = ${notes}. Tap it again to go back to the scale.`
- 没选：`${tonic} ${major|minor}${pentatonic ? ' pentatonic' : ''} scale: ${notes}. Tap a chord above to see its shape and hear it.`

`.picker-label` 宽 3.5em 放英文不够：改成 `width: 6.5em`（中文也不难看），手机上仍然在上面。

- [ ] **Step 4：浏览器检查**

切到 EN：顶栏、页脚、三个工具页（和弦类型按钮字、套路名还是中文，Task 2 再改）、课程页的框架文字（目录、步骤条、按钮、练习按钮）都是英文；刷新后还是 EN；切回中文和原来一样；手机宽度顶栏一行放得下。

- [ ] **Step 5：检查、提交**

```bash
npx vitest run && npm run build && npx oxlint
git add -A src
git commit -m "Add a 中/EN switch and translate the interface

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 2：课程内容和共用名字改成两种语言

**Files:**
- Modify: `src/lessons/types.ts`、`src/exercises/types.ts`、`src/theory/intervals.ts`、`src/theory/chords.ts`、`src/theory/progressions.ts`、`src/lessons/helpers.ts`、8 个课程文件、渲染它们的组件（`LessonPage`、`StepPanel`、`PracticePanel`、`ChoiceQuiz`、`FretboardQuiz`、`FindNoteGame`、`ChordToolPage`、`ProgressionToolPage`）、相关测试

**Interfaces:**
- Consumes: Task 1 的 `Text`、`same`、`useLang().tr`。
- Produces:
  - `Lesson.title / summary: Text`；`Step.title / text: Text`；`StepView.caption?: Text`；`ExerciseSpec.intro: Text`
  - `FretboardQuestion.prompt / explain: Text`；`ChoiceQuestion.prompt / explain: Text`、`options: Text[]`
  - `INTERVALS[].name: Text`；`ChordType.text: Text`；`Pattern.name: Text`；`QUALITY_TEXT: Record<Quality, Text>`；`triadKind(): Text`

- [ ] **Step 1：类型和共用名字**

改上面列出的类型。共用名字的英文：
- 音程：小三度 minor 3rd、大三度 major 3rd、纯四度 perfect 4th、纯五度 perfect 5th、八度 octave。
- 和弦类型按钮：大三 major、小三 minor，其余（5、7、maj7……）两种语言一样（`same`）。
- 套路：I–V–vi–IV 等用 `same`；卡农进行 Canon progression；12 小节布鲁斯 12-bar blues。
- `QUALITY_TEXT`：大三 major、小三 minor；`triadKind`：减三和弦 diminished triad、小三和弦 minor triad、大三和弦 major triad。

- [ ] **Step 2：组件取当前语言**

渲染这些字段的地方都套 `tr()`：`RichText text={tr(step.text)}`、步骤标题、课程名和简介、说明行、练习说明、题目、选项、解释、工具页的类型按钮字和套路名。

- [ ] **Step 3：8 个课程文件**

每个给人看的字符串改成 `{ zh: …, en: … }`（拼出来的也一样，两种语言各拼一遍；只有和弦名、音名的用 `same`）。英文要求：
- 意思和中文一致，口吻是写给会弹吉他、刚开始学乐理的人；短句。
- `**粗体**`、空行分段、段内换行和中文版一致（`RichText` 的格式）。
- 弦用 string 6–1（第 6 弦 = string 6，最粗）；品 fret；指板 fretboard；把位 position；横按 barre；空弦 open string；指型 shape；级数 degree；根音 root；三音 / 五音 / 七音 3rd / 5th / 7th；调内和弦 chords in the key；大调 / 小调 major key / minor key；五声音阶 pentatonic scale。
- 课程名：Fretboard map、Interval shapes、Triads、Chord types、CAGED、Chords in a key、Chord progressions、Scale shapes。

- [ ] **Step 4：测试**

`src/lessons/lessons.test.ts`：
- 加 `checkText(t: Text)`：`zh`、`en` 都不空，`en` 不含 `/[一-鿿]/`。
- 通用检查里对课程名、简介、每步标题和讲解、练习说明、每个状态下的说明行、100 轮题目的 `prompt`、`explain`、每个选项都调用 `checkText`。
- `checkQuestion` 的选择题部分对两种语言各查一遍：四个选项不重复，解释里写出了正确选项。
- 原来比较中文字符串的断言改成比较 `.zh`。

`src/theory/chords.test.ts`、`progressions.test.ts`：按钮字、套路名改成比较 `.zh`，另加英文的断言（`CHORD_TYPES[0].text.en === 'major'`、`CANON.name.en === 'Canon progression'`）。

- [ ] **Step 5：浏览器检查**

切到 EN，逐页扫页面文字（8 课每一步、每课练习至少一题、3 个工具页），除了按钮上的「中」不能有汉字：

```js
[...document.body.innerText.matchAll(/[一-鿿]+/g)].map((m) => m[0]).filter((s) => s !== '中')
```

结果应为空数组。抽读几课的英文讲解看排版（粗体、分段）；切回中文和原来一样；做一道题时切换语言，题目换语言、进度不丢。手机宽度看一课。

- [ ] **Step 6：检查、提交**

```bash
npx vitest run && npm run build && npx oxlint
git add -A src
git commit -m "Translate lessons, exercises and shared names into English

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3：文档、重新发布、收尾

- [ ] **Step 1：README** 加一句「右上角可以切换中文 / English」。
- [ ] **Step 2：总设计文档** `docs/superpowers/specs/2026-12-04-guitar-lab-design.md`：状态行加「计划 6（中英切换）」；「## 9. 数据与状态」的 settings 加 `lang: 'zh' | 'en'`；「## 6. 课程」的 `Lesson` / `Step` / `StepView` 类型里给人看的字段写成 `Text`，加一句 `Text = { zh, en }`；「## 12. 开发顺序」加一行 `| 10 | 中英切换（计划 6，设计见 docs/superpowers/specs/2026-12-04-language-switch-design.md） | 切到 EN 全站没有汉字，重新发布 |`。
- [ ] **Step 3：打包、检查 dist**（`rm -rf dist`，测试、打包、oxlint，17 个文件，网址列表不变）。
- [ ] **Step 4：重新发布** 到 artifact `dde4ebae-53db-4aaf-9863-3881d2ee8d2f`（`get_artifact` 取 base_version，`mode: "replace"`，dist 全部 17 个文件）。
- [ ] **Step 5：提交** `Update README and design doc for the language switch`，然后用 superpowers:finishing-a-development-branch 问用户怎么合并。

---

## 完成标准

- 测试全部通过（包括「英文里没有汉字」），`npm run build` 成功，`npx oxlint` 没有输出。
- 切到 EN 后浏览器里逐页扫描没有汉字（按钮上的「中」除外）；刷新后语言保持；做题途中切换不丢进度。
- artifact 已更新。
