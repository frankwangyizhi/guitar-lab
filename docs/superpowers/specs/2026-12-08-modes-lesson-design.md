# 第 8 课「调式」+ 查调页加调式 设计

- 日期：2026-12-08
- 状态：用户已确认设计（「Looks good, go」）
- 关联：总设计 `docs/superpowers/specs/2026-12-04-guitar-lab-design.md`

## 目标

新加第 8 课 Modes（调式），七个调式都讲：Ionian、Dorian、Phrygian、Lydian、Mixolydian、Aeolian、Locrian。查调页的「大调 / 小调」换成七个调式。

用户的选择：
- 讲法：两种都讲，以「同一个根音」为主。第 1 步讲「同一组音、换个主音」，之后都在同一个根音上和大调 / 小调比，每个调式 = 大调或小调改一两个音。
- 练习：认公式 + 听辨混着来，七个调式都考。
- 查调页加调式。

## 名字

调式名在两种语言里都写英文（和和弦名一样）；中文讲解第一次出现时写一次中文名，如 Dorian（多利亚）。Ionian、Aeolian 始终注明是大调、自然小调：按钮和选项写 `Ionian 大调` / `Ionian (major)`、`Aeolian 小调` / `Aeolian (minor)`，其余五个就是英文名。

中文名：Ionian 伊奥尼亚、Dorian 多利亚、Phrygian 弗里几亚、Lydian 利底亚、Mixolydian 混合利底亚、Aeolian 爱奥利亚、Locrian 洛克里亚。

## 调式数据（`theory/modes.ts`，新）

```ts
type ModeName = 'ionian' | 'dorian' | 'phrygian' | 'lydian' | 'mixolydian' | 'aeolian' | 'locrian';
type Mode = {
  name: ModeName;
  label: Text;            // 按钮、选项上的字
  degree: number;         // 在大调音阶里从第几个音开始（0–6）
  base: 'major' | 'minor';// 和谁比
  changed: string[];      // 和 base 比改了的音（级数标签），如 Dorian ['6']、Locrian ['♭2', '♭5']；Ionian、Aeolian 为空
  vamp: string[];         // 典型和弦循环，级数相对调式根音、按大调音阶写
};
```

| 调式 | 从大调第几个音 | 公式 | 和谁比 | 特色音 | 和弦循环 |
|---|---|---|---|---|---|
| Ionian | 1 | 1 2 3 4 5 6 7 | 大调 | — | I–IV |
| Dorian | 2 | 1 2 ♭3 4 5 6 ♭7 | 小调 | 6 | i–IV |
| Phrygian | 3 | 1 ♭2 ♭3 4 5 ♭6 ♭7 | 小调 | ♭2 | i–♭II |
| Lydian | 4 | 1 2 3 ♯4 5 6 7 | 大调 | ♯4 | I–II |
| Mixolydian | 5 | 1 2 3 4 5 6 ♭7 | 大调 | ♭7 | I–♭VII |
| Aeolian | 6 | 1 2 ♭3 4 5 ♭6 ♭7 | 小调 | — | i–♭VI–♭VII |
| Locrian | 7 | 1 ♭2 ♭3 4 ♭5 ♭6 ♭7 | 小调 | ♭2 ♭5 | i°–♭II |

明暗顺序（亮 → 暗）：Lydian、Ionian、Mixolydian、Dorian、Aeolian、Phrygian、Locrian。

函数：
- `modeNotes(tonic, mode)`、`modeFormula(mode)`（tonal 的 `Scale.get('C dorian')`，音程转成级数标签）。
- `modeTonic(pc, mode)`：根音拼法跟着「母大调」走（母大调用 `tonicName(…, 'major')`，再取它的第 degree 个音），如 pc 3 的 Dorian 是 E♭ Dorian（母大调 D♭），不是 D♯ Dorian。
- `parentMajor(tonic, mode)`：母大调的主音。
- `modeChords(tonic, mode)`：调式里的 7 个三和弦（母大调的调内和弦从 degree 开始转一圈），级数一律相对大调音阶写升降：Dorian = i ii ♭III IV v vi° ♭VII，Aeolian = i ii° ♭III iv v ♭VI ♭VII。

## 第 8 课的步骤

`StepState` 加 `mode: ModeName`（默认 'dorian'），新控件 `'mode'`；`Step` 加 `modes?: readonly ModeName[]`（这一步的调式按钮，按显示顺序，进入这一步时设为第一个，和第 3 课的 `types` 一样）。

| # | 标题 | 控件 | 指板 | 播放 |
|---|---|---|---|---|
| 1 | 同一组音，换个主音 | mode（按大调音阶顺序 7 个）、labelMode、play | 固定 C 大调的音铺满 0–12 品，调式主音（C 大调的第 degree 个音）红色。说明行「D Dorian = C 大调的音从 D 开始：D E F G A B C」 | 从主音起一个八度上行再下行 |
| 2 | 从亮到暗 | key、mode（明暗顺序 7 个）、labelMode、play | 同一个根音，一个把位里的调式音（见下），根音红色，特色音紫色。说明行「D Dorian = D E F G A B C · 1 2 ♭3 4 5 6 ♭7」 | 和弦循环 + 音阶 |
| 3 | 大调家族：Ionian、Lydian、Mixolydian | key、mode（这三个）、labelMode、play | 同上 | 同上 |
| 4 | 小调家族：Aeolian、Dorian、Phrygian | key、mode（这三个）、labelMode、play | 同上 | 同上 |
| 5 | Locrian | key、mode（Locrian、Aeolian 两个，方便比较）、labelMode、play | 同上 | 同上 |
| 6 | 在学过的 box 里找调式 | key、mode（7 个）、shape、labelMode、play | 母大调在这个 CAGED 形的大调音阶 box（第 7 课），调式根音红色，特色音紫色，其余灰色。说明行「D Dorian 在 C 大调的 E 形 box · 7–10 品」 | 按音高从低到高弹 box 里的音 |

「一个把位」：根音取第 6 弦或第 5 弦 8 品以内最低的位置（`rootFor(pc, [0, 1], 8)`），根音品位 −1 到 +4 品里的全部调式音。音阶跑法 `modeRun`：从根音起一个八度上行再下行（15 个音），每个音在这个范围里取最低的那根弦上的位置。

「和弦循环 + 音阶」：`StepView` 加 `backing?: Voicing[]`。有 `backing` 和 `sequence` 时，「播放」让和弦每小节换一个、循环，音阶按四分音符弹在上面，弹完停；播放中按钮变「停止」。和弦按法用 `progressionChords`（就近选的 CAGED 指型，减三弹三根弦）。

指板上的颜色沿用现有角色：根音 `root`（红），特色音 `seventh`（紫，第 7 课已用来标大调多出来的 4、7），其余 `other`（灰）。

## 练习

一轮 5 题，答对 4 题过关，七个调式都考：
- 第 1、3、5 题：三种随机出一种
  - 名字 → 公式：「D Dorian 的级数是？」四个选项是四个调式的公式。
  - 公式 → 名字：「1 2 ♭3 4 5 6 ♭7 是哪个调式？」
  - 同一组音：「G 大调的音从 A 开始，是哪个调式？」
- 第 2、4 题：听辨。随机根音、随机调式（七个都可能），播放这个调式的和弦循环 + 音阶，四选一说出调式。

`ChoiceQuestion` 加 `melody?: FretPos[]`：听辨题有 `progression` 和 `melody` 时，「听一下」放和弦循环 + 音阶。

## 查调页

- 「大调 / 小调」换成七个调式按钮（按大调音阶顺序）。根音拼法用 `modeTonic`。
- 指板显示调式音阶；「调内和弦」显示 `modeChords`，点和弦看按法、听声音，和现在一样。
- 七声 / 五声切换只在 Ionian、Aeolian 时显示；其余调式只有七声。
- 级数一律相对大调音阶写：小调从 III VI VII 变成 ♭III ♭VI ♭VII，和课程、调式写法一致。
- 说明行：`G Dorian：G A B♭ C D E F。点上面的和弦看按法、听声音。`

## 音频

`audio/schedule.ts` 加纯函数 `overChordsPlan(chordCount, noteCount)`：和弦每小节一个、循环，音阶每拍一个，从第一拍开始；返回每个和弦、每个音在走带上的位置和结束位置。`audio/engine.ts` 加 `playOverChords(chords, notes, bpm, onDone)`：按这个计划排到 Tone 走带上，和弦力度轻一些（0.6），音阶 1.0；`stop()` 能停。

## 进度

第 8 课 id = 8，加在最后，不用迁移；完成标记照旧。

## 测试

- `theory/modes.test.ts`：D Dorian = D E F G A B C；七个公式；`modeTonic`（pc 3 Dorian → Eb，母大调 D♭；pc 6 Lydian → Gb，母大调 D♭）；`modeChords('A', 'aeolian')`；12 个根音 × 7 个调式的和弦循环都认得出。
- `audio/schedule.test.ts`：`overChordsPlan`。
- `lessons.test.ts`：状态组合里加 mode；第 8 课：第 1 步说明行、`modeRun` 15 个音首尾是根音且先升后降、第 6 步 box 里有根音；100 轮练习题都有解（两种语言）。
- 浏览器：第 8 课每一步、两种语言、播放、手机宽度；查调页七个调式。

## 不做

- 调式的专门指型（三音一弦等）；用第 7 课的 box。
- 调式的五声音阶。
