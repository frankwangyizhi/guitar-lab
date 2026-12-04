import { pick, randInt, type Rng } from '../exercises/random';
import { choiceFrom } from '../exercises/round';
import type { ChoiceQuestion } from '../exercises/types';
import type { FretRange } from '../theory/fretboard';
import { romanToChords } from '../theory/keys';
import { prettyNote, tonicName } from '../theory/notes';
import { BLUES, CANON, POP, SAD, TWO_FIVE_ONE, type Pattern } from '../theory/progressions';
import { same } from '../i18n/text';
import { progressionChords } from './helpers';
import type { Lesson, StepContext, StepView } from './types';

const FULL: FretRange = [0, 15];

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
  const romans = p.romans.join('–');
  // 套路名本身就是级数时不再重复一遍
  const full = (name: string, open: string, close: string) => (name === romans ? name : `${name}${open}${romans}${close}`);
  return {
    kind: 'choice',
    prompt: {
      zh: '▶ 听一段和弦进行（每个和弦 4 拍），它是哪个套路？',
      en: '▶ Listen to a progression (4 beats per chord). Which pattern is it?',
    },
    options,
    answer,
    progression: chords.map((c) => c.voicing),
    explain: {
      zh: `答案是 ${full(p.name.zh, '（', '）')}，这段在 ${prettyNote(key)} 调：${chords.map((c) => c.name).join(' ')}。`,
      en: `It's ${full(p.name.en, ' (', ')')}, played here in ${prettyNote(key)}: ${chords.map((c) => c.name).join(' ')}.`,
    },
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
  const { options, answer } = choiceFrom(
    rng,
    same(correct),
    [
      spell(symbolsIn(tonicName(pc + 2, 'major'))),
      spell(symbolsIn(tonicName(pc + 5, 'major'))),
      spell(symbolsIn(tonicName(pc + 7, 'major'))),
      spell(symbols.map((s) => s.replace(/m$/, ''))), // 把小三和弦错当成大三
    ].map(same),
  );
  return {
    kind: 'choice',
    prompt: {
      zh: `${p.name.zh} 在 ${prettyNote(key)} 调是哪组和弦？`,
      en: `Which chords make ${p.name.en} in the key of ${prettyNote(key)}?`,
    },
    options,
    answer,
    explain: {
      zh: `${prettyNote(key)} 调里 ${p.romans.map((r, i) => `${r} = ${prettyNote(symbols[i])}`).join('、')}，所以是 ${correct}。`,
      en: `In the key of ${prettyNote(key)}, ${p.romans.map((r, i) => `${r} = ${prettyNote(symbols[i])}`).join(', ')}, so it's ${correct}.`,
    },
  };
}

export const lesson6: Lesson = {
  id: 6,
  title: { zh: '和弦进行', en: 'Chord progressions' },
  summary: { zh: '几个常用套路，为什么好听', en: 'A few common patterns, and why they sound good' },
  steps: [
    {
      title: same('I–V–vi–IV'),
      text: {
        zh: `
          一首歌的和弦大多是调内和弦按某个顺序轮流出现，这个顺序叫 **和弦进行**。用级数记，换调时级数不变。

          **I–V–vi–IV** 是流行歌里最常见的进行，很多歌从头到尾就是这四个和弦循环：G 调是 G D Em C，C 调是 C G Am F。

          ▶ 播放听一遍（每个和弦 4 拍），指板跟着换按法；点上面的和弦可以单独听。按法是 **就近选** 的：每个和弦挑离上一个最近的 CAGED 指型，手不用满琴颈跑。
        `,
        en: `
          Most songs cycle through chords from the key in some order, and that order is a **chord progression**. Written in degrees, it stays the same when you change key.

          **I–V–vi–IV** is the most common progression in pop. Plenty of songs loop these four chords from start to finish: G D Em C in G, C G Am F in C.

          ▶ Play to hear it (4 beats per chord) while the fretboard follows each shape; tap a chord above to hear it alone. The shapes are **chosen to stay close**: each chord uses the CAGED shape nearest the one before, so your hand doesn't have to run up and down the neck.
        `,
      },
      controls: ['key', 'labelMode', 'play'],
      init: { quality: 'major' },
      view: (ctx) => progressionView(ctx, POP),
    },
    {
      title: same('vi–IV–I–V'),
      text: {
        zh: `
          同样四个和弦换个起点，从 **vi** 开始：**vi–IV–I–V**。和弦一个没变，但第一个是小三和弦，整段听起来更暗、更伤感。

          vi 是这个大调的 **关系小调** 的主和弦：C 大调的 vi 是 Am，A 小调和 C 大调用的是同一组音。从 vi 开始，听起来就像在小调里。
        `,
        en: `
          Same four chords, new starting point: begin on **vi** for **vi–IV–I–V**. Not one chord has changed, but the first is minor, so the whole thing sounds darker and sadder.

          vi is the home chord of the key's **relative minor**: vi in C major is Am, and A minor uses the same notes as C major. Start on vi and it sounds like you're in the minor key.
        `,
      },
      controls: ['key', 'labelMode', 'play'],
      init: { quality: 'major' },
      view: (ctx) => progressionView(ctx, SAD),
    },
    {
      title: same('ii–V–I'),
      text: {
        zh: `
          **ii–V–I** 是爵士里最重要的进行，流行歌里也常见。关键在最后一步 **V → I**：

          V 和弦的三音是调的第 7 级，离主音只差一个半音，听起来「还没完」、想往上走到主音，这叫 **属到主的解决**。ii → V、V → I 的根音都是往上走四度，一环扣一环。

          听听最后落到 I 时那种「到家了」的感觉。
        `,
        en: `
          **ii–V–I** is the most important progression in jazz, and it turns up in pop too. The key is the last step, **V → I**:

          The 3rd of the V chord is degree 7 of the key, just a half step below the tonic. It sounds unfinished and wants to rise to the tonic; this is called a **dominant-to-tonic resolution**. From ii to V and from V to I, the root moves up a 4th each time, each link pulling in the next.

          Listen for the "home" feeling when it lands on I.
        `,
      },
      controls: ['key', 'labelMode', 'play'],
      init: { quality: 'major' },
      view: (ctx) => progressionView(ctx, TWO_FIVE_ONE),
    },
    {
      title: { zh: '卡农', en: 'Canon' },
      text: {
        zh: `
          帕赫贝尔《卡农》的进行：**I–V–vi–iii–IV–I–IV–V**，八个和弦，很多流行歌直接借来用。

          相邻的和弦常有 **共同音**：C 调里 C 和 G 共用 G，Am 和 Em 共用 E，F 和 C 共用 C。共同音连着前后两个和弦，所以换和弦时听起来很顺。
        `,
        en: `
          The progression from Pachelbel's Canon: **I–V–vi–iii–IV–I–IV–V**, eight chords that many pop songs borrow outright.

          Neighboring chords often share a **common tone**: in C, C and G share G, Am and Em share E, F and C share C. The shared note ties each chord to the next, so the changes sound smooth.
        `,
      },
      controls: ['key', 'labelMode', 'play'],
      init: { quality: 'major' },
      view: (ctx) => progressionView(ctx, CANON),
    },
    {
      title: { zh: '12 小节布鲁斯', en: '12-bar blues' },
      text: {
        zh: `
          **12 小节布鲁斯** 只用 I、IV、V 三个和弦，排法固定：**I I I I ｜ IV IV I I ｜ V IV I I**，每个和弦一小节，12 小节一轮。蓝调、摇滚和很多老歌都是这个骨架。

          实际弹的时候常把三个和弦都换成属七和弦（如 E7 A7 B7），味道更足。可以到「工具 → 和弦进行」里输入 I7 IV7 V7 试试。
        `,
        en: `
          The **12-bar blues** uses only three chords, I, IV and V, in a fixed order: **I I I I | IV IV I I | V IV I I**, one chord per bar, 12 bars a round. Blues, rock and lots of old songs are built on this frame.

          In practice all three are often played as dominant 7th chords (like E7 A7 B7) for more flavor. Try adding I7 IV7 V7 in Tools → Progressions.
        `,
      },
      controls: ['key', 'labelMode', 'play'],
      init: { quality: 'major' },
      view: (ctx) => progressionView(ctx, BLUES),
    },
  ],
  exercise: {
    kind: 'quiz',
    intro: { zh: '一轮 5 题：第 1、3、5 题问某个进行在某个调是哪组和弦；第 2、4 题播放一段随机调的进行，听出它是哪个套路。答对 4 题过关。', en: 'A round has 5 questions. Questions 1, 3 and 5 ask which chords a progression uses in a given key; questions 2 and 4 play a progression in a random key for you to name the pattern. Get 4 right to pass.' },
    makeQuestion: (rng, index) => (index % 2 === 1 ? listenQuestion(rng) : spellQuestion(rng)),
  },
};
