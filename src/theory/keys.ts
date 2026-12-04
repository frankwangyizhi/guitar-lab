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
