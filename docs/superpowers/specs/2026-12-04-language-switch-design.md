# 中英切换设计

- 日期：2026-12-04
- 状态：设计已和用户确认
- 范围：全站，包括 8 课的讲解和练习。

## 按钮

- 顶栏右边（「课程 / 工具」后面）一个两段切换：**中 | EN**。
- 默认中文。选择存在进度里（`settings.lang`，`'zh' | 'en'`），下次打开用上次的语言；旧进度没有这个字段时当作中文。
- 切换马上生效，不刷新页面。练习做到一半切换，题目只换语言，这一轮和已答的题都保留。
- `<html lang>` 跟着换（`zh-CN` / `en`）。

## 翻译范围

全部：顶栏、页脚、工具页、按钮和提示、无障碍标签（`aria-label`），以及每课的标题、一句话简介、步骤标题、讲解、指板上方说明行、练习说明、题目、选项、答案解释。和弦名（C♯m7）、音名、级数（1 ♭3 5、vi）两种语言一样。

主要术语：

| 中文 | English |
|---|---|
| 课程 / 工具 / 练习 | Lessons / Tools / Practice |
| 音名 / 级数 | Notes / Degrees |
| 大三 / 小三 | major / minor |
| 根音 / 调 / 扫弦 | Root / Key / Strum |
| 套路 / 加和弦 / 三和弦 / 七和弦 | Patterns / Add chord / Triads / Sevenths |
| 卡农进行 / 12 小节布鲁斯 | Canon progression / 12-bar blues |
| 小三度 / 大三度 / 纯四度 / 纯五度 / 八度 | minor 3rd / major 3rd / perfect 4th / perfect 5th / octave |
| 第 3 课 · 和弦类型 | Lesson 3 · Chord types |

课程名：Fretboard map、Interval shapes、Triads、Chord types、CAGED、Chords in a key、Chord progressions、Scale shapes。

## 做法

- `i18n/text.ts`（新）：`type Lang = 'zh' | 'en'`；`type Text = { zh: string; en: string }`；`same(s)` 两种语言一样的文字；`pick(text, lang)`。
- `i18n/useLang.ts`（新）：`useLang()` 返回 `{ lang, setLang, t, tr }`。`t('课程', 'Lessons')` 界面里就地写两种语言；`tr(text)` 取 `Text` 里当前语言的那个。
- `components/LangToggle`（新）：顶栏的「中 | EN」。
- 界面文字：组件里的每个中文字符串旁边写上英文，用 `t()` 选。
- 课程内容：所有给人看的文字都改成 `Text`（`Lesson.title`、`summary`、`Step.title`、`text`、`StepView.caption`、`ProgressionChord` 不变；练习里的 `intro`、题目 `prompt`、`explain`、选择题 `options`）。题目对象一次生成两种语言，所以切换语言不用重新出题。指板上的标记（音名、级数）不变。
- 共用的名字：音程名（`INTERVALS[].name`）、和弦类型按钮字（`CHORD_TYPES[].text`）、套路名（`Pattern.name`）、大三 / 小三（`QUALITY_TEXT`）、三和弦类别（`triadKind`）都改成 `Text`。
- 只给开发者看的报错（`throw new Error(...)`）、注释保持中文。

## 测试

- 每课每一步在 12 个根音等各种状态下画出来，说明行两种语言都有；每课的标题、简介、步骤、练习说明两种语言都有；随机出 100 轮题，题目、选项、解释两种语言都有，同一种语言里四个选项不重复，解释里写出了正确选项（两种语言各查一遍）。
- 英文里不能出现汉字（`/[一-鿿]/`）。
- `pick`、`settings.lang` 默认值和读旧进度。
- 浏览器：切到 EN，逐页（8 课的每一步和练习、3 个工具页）扫一遍页面文字，除了按钮上的「中」不能有汉字；手机宽度顶栏放得下；切回中文一切照旧；刷新后语言保持。
- 做完重新打包，发布到同一个 artifact。
