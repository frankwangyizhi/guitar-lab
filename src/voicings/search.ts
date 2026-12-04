import { chordInfo } from '../theory/chords';
import { noteAt, STRING_COUNT } from '../theory/fretboard';
import { pcOf } from '../theory/notes';
import { voicingPosition } from './range';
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
      const scored = evaluateVoicing(frets, required, bassPc);
      if (scored) found.set(key, scored);
    });
  }

  // 每个起始品只保留得分最高的一个
  const bestByStart = new Map<number, Scored>();
  for (const c of found.values()) {
    const cur = bestByStart.get(c.startFret);
    if (!cur || better(c, cur)) bestByStart.set(c.startFret, c);
  }
  return [...bestByStart.values()]
    // 开放把位排最前，其余按把位从低到高
    .sort((a, b) => voicingPosition(a.voicing) - voicingPosition(b.voicing) || a.startFret - b.startFret)
    .slice(0, MAX_RESULTS)
    .map((c) => c.voicing);
}

function better(a: Scored, b: Scored): boolean {
  if (a.score !== b.score) return a.score > b.score;
  return a.openCount < b.openCount; // 同分时优先少用空弦
}

/**
 * 检查一个按法是否满足全部硬性条件：含全部必需音、最低音对、至少 4 根弦发声、
 * 最低发声弦之上最多 1 根哑弦、手指 ≤ 4。满足就打分，否则返回 null。CAGED 模板的测试也用它。
 */
export function evaluateVoicing(frets: (number | null)[], required: number[], bassPc: number): Scored | null {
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
