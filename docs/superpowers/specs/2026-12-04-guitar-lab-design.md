# Guitar Lab 设计文档

- 日期：2026-12-04
- 状态：计划 1（地基、查和弦）、计划 2（课程框架、原第 0–3 课）、计划 3（查调、和弦进行、原第 4–6 课、手机布局、发布）、计划 4（工具页改成点选）、计划 5（第 3 课和弦类型）、计划 6（中英切换）、计划 7（第 8 课调式、查调页加调式）已完成
- 项目目录：`~/guitar-lab/`

## 1. 目标与用户

一个可互动的吉他乐理学习网页，核心是**把乐理和指板对上号**。

用户画像：已经能弹唱、横按没问题，但不清楚和弦为什么这样组成、指板上的音不熟。数学背景好，可以接受「音 = 模 12 的整数」这种讲法。

成功标准：
- 输入或选择一个和弦（如 G minor），能在指板上看到它的多个按法（CAGED 五个位置），能听到声音。
- 跟着 8 课主线走完后，能说出任意大调的调内和弦、认出常见和弦进行套路、在指板上找到音程形状和五声音阶 box。

## 2. 范围

**这一版做：**
- 8 课课程主线（每课讲解步骤 + 练习）
- 工具页：查和弦、查调、和弦进行播放器
- 合成拨弦音色发声
- 浏览器本地进度保存
- 电脑优先，手机可用（横向滚动指板）

**这一版不做：**
- 扫弦节奏型
- 听音辨音程（练耳）、错题本、难度自适应
- 登录、云端同步进度
- 麦克风识别用户弹的音
- 标准调弦（EADGBE）以外的调弦

## 3. 技术栈

| 用途 | 选择 |
|---|---|
| 构建 | Vite |
| 界面 | React + TypeScript |
| 路由 | react-router v7 的 HashRouter（发布成静态文件时不需要服务器改写路径；v8 要求 Node ≥ 22.22，本机是 22.19） |
| 乐理（音名拼写、和弦/音阶/音程） | tonal |
| 发声 | Tone.js 的 Sampler + 真吉他采样（University of Iowa MIS 录音，经 tonejs-instruments 整理，CC BY 3.0，页面底部署名） |
| 样式 | 普通 CSS + CSS 变量，每个组件一个 CSS 文件，不引 Tailwind |
| 测试 | Vitest |
| 版本管理 | 本地 git，每完成一个开发步骤提交一次 |

Vite 配置 `base: './'`，保证打包后的资源用相对路径，能直接作为静态文件发布。

## 4. 页面结构

顶部导航：**课程** / **工具**。三个工具页顶部还有一排「查和弦 / 查调 / 和弦进行」切换。

路由：
- `#/learn/:lessonId/:step?`：课程页（lessonId 为 0–7；step 是从 1 数起的步骤号，或 `practice` 表示练习；`#/learn` 跳到 `#/learn/0`）
- `#/tools/chord`：查和弦
- `#/tools/key`：查调
- `#/tools/progression`：和弦进行播放器
- 默认路由 `#/` 跳到 `#/learn/0`

课程页布局（电脑端）：左侧课程目录（已完成打勾），右侧依次是讲解文字、横向铺满的指板（0–15 品）、控制栏（播放、根音、大三/小三、CAGED 指型、音名/级数，每一步按需显示），底部是上一步/下一步。

手机端（宽度 < 768px）：目录收成顶部下拉菜单，指板容器横向滚动，其余内容纵向排列。

## 5. 模块设计

```
src/
├── theory/        乐理计算（纯函数）
├── voicings/      按法生成（纯函数）
├── audio/         发声
├── components/
│   └── Fretboard/ 指板组件（只负责画和点击）
├── marks/         把乐理结果转成指板标记点（连接 theory/voicings 和 Fretboard）
├── exercises/     两种通用题型组件
├── lessons/       课程内容（每课一个文件）
├── pages/         课程页、三个工具页
└── store/         进度保存
```

依赖方向：`pages → lessons / exercises → marks → components + theory + voicings`，`audio` 只被 pages / exercises 调用。`theory` 和 `voicings` 不依赖任何界面代码；`Fretboard` 只引用 `theory` / `voicings` 的类型，不调用它们的函数。

### 5.1 通用约定

- **弦的编号**：`string` 取 0–5，**0 = 第 6 弦（低音 E），5 = 第 1 弦（高音 E）**。
- **显示方向**：指板图上高音 E 在最上面，和六线谱方向一致。
- **品**：`fret` 取 0–15，0 为空弦。
- **音高**：内部用 MIDI 数字计算，标准调弦空弦为 `[40, 45, 50, 55, 59, 64]`。pitch class = `midi mod 12`。
- **音名拼写**：显示给用户的音名一律通过 tonal 按调/和弦上下文拼写（Gm 显示 B♭ 而不是 A♯）。

### 5.2 theory/

封装 tonal，加上吉他相关函数。对外接口：

```ts
type FretPos = { string: number; fret: number };

noteAt(pos: FretPos): { midi: number; pc: number }
positionsOf(pc: number, fretRange?: [number, number]): FretPos[]
chordInfo(symbol: string): { tonic: string; notes: string[]; intervals: string[]; bass?: string } | null   // 认不出返回 null
scaleNotes(tonic: string, type: 'major' | 'minor' | 'major pentatonic' | 'minor pentatonic'): string[]
diatonicChords(tonic: string, mode: 'major' | 'minor'): { roman: string; symbol: string }[]   // 小调用自然小调
romanToChords(romans: string[], key: string): string[] | null    // 级数相对大调音阶：大写大三、小写小三，后缀 7 maj7 ° °7 ø7，前缀 b ♭ #
MAJOR_SEVENTHS: readonly string[]                    // Imaj7 ii7 iii7 IVmaj7 V7 vi7 viiø7
CHORD_TYPES: readonly ChordType[]                    // 查和弦页、第 3 课的 13 种类型（含强力和弦 5）
chordFormula(type: ChordType): string               // 级数公式：sus4 → '1 4 5'
chordSymbolOf(pc: number, type: ChordType): string   // 根音拼法跟着类型：小三一类用 C♯ G♯，其余用 D♭ A♭
prettyChord(symbol: string): string                  // 'Bbm7b5' → 'B♭m7♭5'
PATTERNS: readonly Pattern[]                         // 5 个常用套路（theory/progressions.ts），第 6 课和进行页共用
intervalLabel(ivl: string): string                    // tonal 音程名 → 级数：'3m' → '♭3'，'5A' → '♯5'
degreeLabel(notePc: number, rootPc: number): string   // 没有和弦上下文时按半音距离：'1' '♭3' '5' '♭7'
pcOf(note: string): number | null
prettyNote(name: string): string                      // 'Bb' → 'B♭'
```

### 5.3 voicings/

统一输出格式：

```ts
type Voicing = {
  frets: (number | null)[];   // 长度 6，按弦编号 0–5；null = 不弹
  rootString: number;         // 根音（或斜杠和弦低音）所在的弦
  shape?: 'C' | 'A' | 'G' | 'E' | 'D';   // 仅模板来源有
  barre?: { fret: number; fromString: number; toString: number };
};
```

**模板（课程用）**
- 手写大三和弦、小三和弦各 5 个 CAGED 指型，存为相对根音的品位偏移。大三按开放和弦 x32010、x02220、320003、022100、xx0232；小三是 x3101x、x02210、31003x、022000、xx0231（小三的 C 形、G 形去掉第 1 弦，保证任何调都 ≤ 4 根手指）。12 个根音 × 大小三的全部指型都满足搜索的硬性条件（有测试）。还在开放把位（用到空弦）的指型不画横按条，琴枕就是横按；平移出去后能横按才画。
- `cagedVoicings(tonic, quality)` 把模板平移到目标调，返回至多 5 个 Voicing，按把位从低到高排序。平移后若出现负品则整体上移 12 品；超过 15 品的指型下移 12 品，下移后仍放不下就丢弃。
- `triadShapes(pcs, strings)`：相邻三根弦上各取一个音、恰好凑齐三和弦的全部组合（跨度 ≤ 4 品），第 2 课的讲解和练习用。
- 五声音阶 5 个 box 用模板：每根弦两个音，写成相对同名 CAGED 指型根音的偏移。小调五声按 A minor 的 5 个经典 box 量出来；大调五声的每个 box 就是关系小调里下一个字母的 box（C ↔ A、A ↔ G、G ↔ E、E ↔ D、D ↔ C）。大调音阶的 5 个位置 = 同一位置大调五声 box 所跨的几品里的全部大调音（每根弦 2–3 个）。`scaleBox(tonic, scale, shape)` 返回 `{ chord, positions }`：box 内所有 FretPos 和与它对齐的 CAGED 和弦。开放的 A、E、D 形放不下 box（要用到 -1 品），这时和弦和 box 一起高 12 品，所以 `cagedVoicing` 多一个可选参数 `rootFret`。

**搜索（工具页用）**

`searchVoicings(symbol): Voicing[]`
- 窗口：起始品 `p` 从 0 到 12，每个窗口覆盖 `p` 到 `p+3` 共 4 品。空弦只在 `p = 0` 窗口里允许，也就是空弦只和 3 品以内的按弦搭配（避免出现「空弦 + 高把位」的怪按法）。
- 每根弦在窗口内选一个品或不弹，枚举所有组合。
- 硬性条件：
  1. 包含全部和弦音；七和弦及以上允许省略纯五度。
  2. 最低发声的音 = 根音；斜杠和弦则 = 斜杠后的低音。
  3. 至少 4 根弦发声。
  4. 低音一侧可以连续若干根弦不弹；在最低发声弦之上，不弹的弦最多 1 根。
  5. 需要的手指 ≤ 4。窗口内最低按弦品如果出现在多根弦上，且这几根弦之间没有空弦，可以视为横按，只算 1 根手指。
- 打分：`2 × 发声弦数 − 1.5 × 手指数 − 品位跨度 − 3 × 夹在中间的哑弦数 + 0.5（用了横按）`。同分时空弦少的优先。权重已用样例校准：C、G、D、A、E、Am、Em、Dm 的标准开放和弦是结果的第 1 个；F、Bm 的标准横按出现在结果里。
- 「起始品」= 最低的按弦品。去重后每个起始品只保留得分最高的一个，按起始品从低到高排序，最多返回 12 个。

**进行播放的按法选择**

`pickNearest(candidates, previous)`：在当前和弦的候选按法中，选出平均按弦品位（不算空弦）离上一个和弦最近的那个，一样近取排在前面的；没有上一个和弦时取第一个（候选按把位从低到高排，第一个就是最低把位）。`nearestChain` 对一串和弦依次这样选。工具页的候选是 `searchVoicings` 的结果；课程里用 CAGED 指型，但平移出开放把位的 C 形、G 形太难按，不参与选择；减三和弦只弹三根相邻的弦。

### 5.4 audio/

- 一个 Tone.Sampler，加载 `public/samples/guitar-acoustic/` 里 12 个原声吉他采样（E2 起每隔 3 个半音一个，中间的音变调补出）。最初用的 PluckSynth 实测音准偏低最多 23 音分、高音弦 0.2 秒就衰减完，已弃用。
- 每根弦记住正在响的音，同一根弦再拨时先放掉前一个音；总输出经过限幅器。
- 接口：

```ts
initAudio(): Promise<boolean>   // 在第一次用户点击时调用 Tone.start()；失败返回 false
playNote(pos: FretPos): Promise<boolean>   // 内部先 initAudio；返回 false 时界面提示「无法播放声音」
strum(v: Voicing, dir?: 'down' | 'up'): Promise<boolean>   // 相邻两弦间隔 25ms
playSequence(positions: FretPos[]): Promise<boolean>   // 一个接一个弹，间隔 0.45 秒（音程、琶音示范）
playProgression(voicings: (Voicing | null)[], bpm: number, loop: boolean, onChord: (i: number | null) => void): Promise<boolean>   // 不循环时放完调用 onChord(null)
setTempo(bpm: number): void   // 播放中改速度，马上生效
stop(): void                  // 停掉进行和所有正在响的音；还没出过声时什么也不做
```

- 进行播放：每个和弦一小节（4 拍），每拍下扫一次。默认 80 bpm，范围 40–160。`onChord` 回调让界面同步高亮当前和弦、切换指板显示。用 Tone.Transport 排程（位置写成「小节:拍:0」），界面回调用定时器对准声音响起的时刻（不用 Tone.Draw：页面在后台时它会丢掉回调）。课程里演示用 100 bpm，听辨题用 120 bpm。

### 5.5 Fretboard 组件

SVG 绘制，只负责显示和点击。

```ts
type Mark = {
  id: string;            // 用于动画：同一 id 的点在两次渲染间滑动
  pos: FretPos;
  label: string;         // 由调用方决定显示音名还是级数
  role: 'root' | 'third' | 'fifth' | 'seventh' | 'other' | 'target' | 'correct' | 'wrong' | 'missed';
};

type FretboardProps = {
  marks: Mark[];
  fretRange?: [number, number];   // 默认 [0, 15]
  voicing?: Voicing;              // 显示按法时画出不弹的弦（×）和横按条
  onPositionClick?: (pos: FretPos) => void;
};
```

- 每种 role 一种固定颜色：根音、三音、五音、七音各有专属颜色，整站统一。
- 动画：点的位置用 `transform: translate()` + CSS transition（300ms）。React 按 `id` 复用元素，切换 CAGED 指型时同一角色的点会从旧位置滑到新位置。
- 品位标记点：3、5、7、9、15 品单点，12 品双点。
- 「音名 / 级数」切换不在组件内部，由页面决定 `label` 内容，设置存在 store 里全站共享。

## 6. 课程

课程内容写在 `src/lessons/NN-name.ts`，每个文件导出：

```ts
type Text = { zh: string; en: string };   // 给人看的文字都写两种语言，按当前语言取

type Lesson = {
  id: number;
  title: Text;
  summary: Text;                      // 课程页顶部的一句话
  steps: Step[];
  exercise: ExerciseSpec;
};

type Step = {
  title: Text;
  text: Text;                         // 讲解：空行分段，段内换行保留，**粗体**（两种语言分段一致）
  controls?: ('play' | 'labelMode' | 'key' | 'quality' | 'shape' | 'degree' | 'chordType')[];
  types?: string[];                   // 'chordType' 控件能选的类型（后缀）
  init?: Partial<StepState>;          // 进入这一步时覆盖的控件状态（第 4 课第 3 步固定 G minor）
  view: (ctx: StepContext) => StepView;
};

type StepView = {
  marks: Mark[];
  voicing?: Voicing;
  fretRange?: [number, number];
  sequence?: FretPos[];               // 有值时「播放」按顺序一个个弹，否则扫 voicing
  caption?: Text;                     // 指板上方随控件变化的一行说明
  progression?: { roman: string; name: string; voicing: Voicing; marks: Mark[] }[];   // 演示一段和弦进行
};

type StepState = { tonicPc: number; quality: 'major' | 'minor'; shape: CagedShape; degree: number; chordType: string };   // 换步骤、换课时沿用；degree 是大调级数 0–6，chordType 是和弦类型后缀
type StepContext = StepState & { tonic: string; labelMode: 'name' | 'degree' };
```

`view` 是一个纯函数，根据当前控件状态调用 theory / voicings 算出指板上要画什么；`sequence` 有值时「播放」按顺序一个个弹，否则扫 `voicing`。有 `progression` 时「播放」按拍子放整段进行，指板跟着换。

| # | 课 | 讲解要点 | 练习 |
|---|---|---|---|
| 0 | 指板地图 | 12 个音名、全音/半音、各弦空弦音、同一个音在指板上反复出现 | 60 秒内点出 0–12 品所有的某个音（目标音可选），计分 = 找对数 − 点错数，记录每个音的最高分 |
| 1 | 音程形状 | 八度、纯五度、纯四度、大/小三度在指板上的固定形状；G 和 B 弦之间形状会错一品 | 给一个根音位置，点出指定音程。按 pitch class 判对，八度题不能点根音本身 |
| 2 | 三和弦 | 大三 = 1 3 5，小三 = 1 ♭3 5；大小三只差三音半音 | 给和弦名和三根相邻的弦，每根弦点一个音，三个音必须恰好覆盖和弦的三个音 |
| 3 | 和弦类型 | 字母是根音、后面是类型；5 去掉三音，sus 换掉三音，7 / maj7 / m7 再叠三度，add9 加一个音，aug / dim / m7♭5 / dim7 改五音。13 种类型共用一个 A 形（根音在第 5 弦），换类型只动一两根弦 | 第 1、3、5 题看和弦名选级数公式；第 2、4 题听一个和弦，从大三、小三、5、sus2、sus4、7、maj7、m7 里选类型 |
| 4 | CAGED | 同一和弦的 5 个指型首尾相接铺满琴颈；用 G minor 做主例 | 显示一个按法，两道四选一：这是什么和弦？这是哪个形（C/A/G/E/D）？ |
| 5 | 调内和弦 | 大调音阶 → 在每个音上叠三度 → I ii iii IV V vi vii° | 四选一：「某调的第 N 级和弦是什么？」 |
| 6 | 和弦进行 | I–V–vi–IV、vi–IV–I–V、ii–V–I、卡农（I–V–vi–iii–IV–I–IV–V）、12 小节布鲁斯；为什么好听（属到主的解决、共同音） | ① 听一段随机调的进行，四选一辨认套路；② 四选一：「I–V–vi–IV 在 E 调是哪组和弦？」 |
| 7 | 音阶指型 | 五声音阶 5 个 box、大调音阶 5 个位置，每个 box 对应一个 CAGED 指型 | 给一个 CAGED 和弦指型，点出它所在位置的五声音阶 box 全部音（大三和弦配大调五声，小三和弦配小调五声） |
| 8 | 调式 | 七个调式：同一组音换个主音；同一个根音上从亮到暗排，每个 = 大调或自然小调改一两个音；在第 7 课的大调 box 里找调式。播放 = 典型和弦循环 + 音阶（设计见 `docs/superpowers/specs/2026-12-08-modes-lesson-design.md`） | 第 1、3、5 题：名字 → 级数、级数 → 名字、「某大调的音从第 N 个音开始是哪个调式」；第 2、4 题听和弦循环 + 音阶，说出调式 |

## 7. 练习题型

只有两种通用组件，题目由各课的 `ExerciseSpec` 随机生成：

1. **FretboardQuiz（点指板）**
   - 题目给出一组正确位置，或者判定函数 `(clicked: FretPos[]) => Verdict`。
   - 点击后立刻反馈：对 → `correct` 色；错 → `wrong` 色，同时在点上显示这里实际是什么音。
   - 提交后，漏掉的正确位置以 `missed` 样式（虚线圈）显示。
2. **ChoiceQuiz（四选一）**
   - 选完立刻显示对错，再给一句解释（例如「D 大调的 vi 是 Bm：B D F♯，B 到 D 是小三度」）。

每轮 5 题（第 0 课的计时游戏除外）。一轮答对 ≥ 4 题，该课标记为完成。题目、选项、解释都是 `Text`，一次出两种语言，做到一半切换语言不用重新出题。

第 0 课的计时游戏：60 秒内找齐目标音的全部位置才算完成，每个音的最高分记在 `bestScores.findNote`（键为音名）。第 3 课第 1、3、5 题看和弦名选级数公式，第 2、4 题是听辨题（一个和弦）。第 4 课每题显示一个按法（点上不写字），第 1、3、5 题问和弦名，第 2、4 题问指型。

第 6 课第 1、3、5 题问某个进行在某个调是哪组和弦，第 2、4 题是听辨题（`ChoiceQuestion.progression` 带一串按法，「听一下」按 120 bpm 播放，不显示指板）。第 7 课每题显示一个 CAGED 和弦指型，要点出 box 的全部 12 个音，和弦音也要点。

## 8. 工具页

**查和弦** `#/tools/chord`
- 点选：根音一排 12 个按钮，类型一排 13 个（大三、小三、5、7、maj7、m7、sus2、sus4、add9、dim、dim7、aug、m7♭5）。不打字，不支持斜杠和弦。选 5 时按法是两个标准强力和弦（根音在第 6 弦、第 5 弦），不用搜索结果。
- 显示组成音及级数（`G 1 · B♭ ♭3 · D 5`）。
- 显示 `searchVoicings` 结果的小卡片列表（迷你指板图 + 起始品）。点卡片 → 大指板显示该按法 + 扫弦一次。

**查调** `#/tools/key`
- 选主音 + 七个调式（Ionian 大调 … Locrian）；根音拼法取调式音升降号最少的那种。级数一律相对大调音阶写（小调是 ♭III ♭VI ♭VII）。
- 一排 7 个调内和弦按钮（显示级数和和弦名），点击 → 大指板显示该和弦最低把位按法 + 扫弦。再点一次回到音阶。
- 大指板默认显示整条琴颈上的调式音，Ionian、Aeolian 可切换五声音阶。

**和弦进行播放器** `#/tools/progression`
- 选调；点「套路」（第 6 课的 5 个）换一整串，或者点「加和弦」（调内三和弦 / 七和弦，可切换）接到最后；「⌫ 删最后一个」「清空」；最多 16 个。进行按级数存，换调整串跟着移。
- 速度滑块（播放中拖动马上生效）、循环开关（播放中不能改）、播放/停止。
- 播放时高亮当前和弦，大指板显示 `pickNearest` 选出的按法。

## 9. 数据与状态

localStorage 键 `guitar-lab:v2`（加第 3 课之前是 `guitar-lab:v1`：读不到 v2 时读 v1，课号 ≥ 3 的加 1，以后只写 v2）：

```ts
{
  completedLessons: number[];
  bestScores: { findNote: Record<string, number> };   // 键为音名
  settings: { labelMode: 'name' | 'degree'; lastKey: string; lang: 'zh' | 'en' };   // lang 默认 'zh'
}
```

读写都包在 try/catch 里；读失败或解析失败就用默认值。

React 里通过 `ProgressProvider` + `useProgress()` 共享，`update(fn)` 更新状态的同时写回 localStorage。

## 10. 出错处理

| 情况 | 处理 |
|---|---|
| 和弦名或级数解析失败 | 输入框下方提示「认不出 `xxx`」，附 3 个格式示例；页面其余部分不变 |
| `searchVoicings` 无结果 | 指板上标出该和弦所有音的全部位置，并提示「没找到 4 品内好按的按法」 |
| 音频初始化失败 | 控制栏显示一行「无法播放声音」，其他功能正常 |
| localStorage 不可用 | 静默降级为不保存进度 |
| 路由 lessonId 越界 | 跳回 `#/learn/0` |

## 11. 测试

`theory/` 与 `voicings/` 用 Vitest 写单元测试，至少覆盖：
- `noteAt({string: 0, fret: 3})` 是 G；`positionsOf(C)` 在 0–12 品共 6 个位置（每根弦 1 个）；`positionsOf(E)` 在 0–12 品共 8 个位置（两根 E 弦各有空弦和 12 品两个）。
- `chordInfo('Gm')` 的音为 G B♭ D；`chordInfo('xyz')` 返回 null。
- `diatonicChords('G', 'major')` 第 6 个是 Em；`diatonicChords('D', 'major')` 第 7 个是 C♯dim。
- `cagedVoicings('G', 'minor')` 返回 5 个按法，每个只含 G、B♭、D，且每个都满足 5.3 的硬性条件。
- `searchVoicings`：5.3 列出的开放和弦、横按样例。
- `searchVoicings('G/B')` 的每个结果最低音都是 B。
- `romanToChords(['vi','IV','I','V'], 'C')` 为 Am F C G。

界面部分：每个开发步骤结束时在浏览器里实际操作一遍，确认无控制台报错。

## 12. 开发顺序

| 步 | 内容 | 验收 |
|---|---|---|
| 1 | Vite 项目 + Fretboard + theory + 测试 | 临时页面（「指板练习场」，挂在课程入口，计划 2 换成真正的课程）上指板能标出任意音和音阶，测试通过 |
| 2 | audio + 按法搜索 + 查和弦工具 | 输入任意和弦能看到按法、听到声音 |
| 3 | 课程框架 + 两种题型 + store + 第 0–2 课 | 前三课能完整学完、练完，进度刷新后仍在 |
| 4 | CAGED 模板 + 滑动动画 + 第 3 课（现在的第 4 课） | G minor 五个指型能滑动切换 |
| 5 | 查调 + 进行播放器 + 第 4–5 课（现在的第 5–6 课） | 进行能循环播放，指板跟随切换 |
| 6 | 音阶 box 模板 + 第 6 课（现在的第 7 课） | 7 课全部可用 |
| 7 | 手机布局 + `npm run build` + 发布 | 手机上能打开并使用 |
| 8 | 工具页改成点选（计划 4，设计见 `docs/superpowers/specs/2026-12-04-chord-pickers-design.md`） | 查和弦、和弦进行两页不用打字，重新发布 |
| 9 | 第 3 课和弦类型（计划 5，设计见 `docs/superpowers/specs/2026-12-04-chord-types-lesson-design.md`） | 第 3 课能学完、练完，原进度不丢，重新发布 |
| 10 | 中英切换（计划 6，设计见 `docs/superpowers/specs/2026-12-04-language-switch-design.md`） | 切到 EN 全站没有汉字，重新发布 |
| 11 | 第 8 课调式 + 查调页调式（计划 7，设计见 `docs/superpowers/specs/2026-12-08-modes-lesson-design.md`） | 七个调式能学完、练完，查调页能选七个调式，重新发布 |

每一步结束提交一次 git。

## 13. 发布与代码托管

- 本地：`npm run dev` 开发，`npm run build` 生成 `dist/`。
- 发布：把 `dist/` 发布成 Claude 私人 Artifact 链接，电脑和手机都能打开；以后有更新就重新发布。
- GitHub：公开仓库 https://github.com/frankwangyizhi/guitar-lab 。推到 `main` 时 GitHub Actions（`.github/workflows/deploy.yml`）跑测试、打包，发布到 GitHub Pages：https://frankwangyizhi.github.io/guitar-lab/ 。`base: './'` 加 HashRouter，放在子路径下也不用改配置。
- README：`README.md` 英文为主，`README.zh-CN.md` 中文。
