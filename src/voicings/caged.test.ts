import { describe, expect, it } from 'vitest';
import { chordInfo, triadSymbol } from '../theory/chords';
import { noteAt } from '../theory/fretboard';
import { pcOf, QUALITIES, tonicName } from '../theory/notes';
import { CAGED_SHAPES, cagedVoicing, cagedVoicings } from './caged';
import { evaluateVoicing } from './search';

const X = null;

describe('cagedVoicings', () => {
  it('G minor：五个指型从低到高是 G E D C A', () => {
    expect(cagedVoicings('G', 'minor').map((v) => [v.shape, v.frets])).toEqual([
      ['G', [3, 1, 0, 0, 3, X]],
      ['E', [3, 5, 5, 3, 3, 3]],
      ['D', [X, X, 5, 7, 8, 6]],
      ['C', [X, 10, 8, 7, 8, X]],
      ['A', [X, 10, 12, 12, 11, 10]],
    ]);
  });

  it('不平移时就是熟悉的开放和弦', () => {
    expect(cagedVoicing('C', 'major', 'C')?.frets).toEqual([X, 3, 2, 0, 1, 0]);
    expect(cagedVoicing('A', 'major', 'A')?.frets).toEqual([X, 0, 2, 2, 2, 0]);
    expect(cagedVoicing('G', 'major', 'G')?.frets).toEqual([3, 2, 0, 0, 0, 3]);
    expect(cagedVoicing('E', 'major', 'E')?.frets).toEqual([0, 2, 2, 1, 0, 0]);
    expect(cagedVoicing('D', 'major', 'D')?.frets).toEqual([X, X, 0, 2, 3, 2]);
    expect(cagedVoicing('A', 'minor', 'A')?.frets).toEqual([X, 0, 2, 2, 1, 0]);
    expect(cagedVoicing('E', 'minor', 'E')?.frets).toEqual([0, 2, 2, 0, 0, 0]);
    expect(cagedVoicing('D', 'minor', 'D')?.frets).toEqual([X, X, 0, 2, 3, 1]);
  });

  it('E 形平移到 F 就是标准横按，带横按条', () => {
    expect(cagedVoicing('F', 'major', 'E')).toEqual({
      frets: [1, 3, 3, 2, 1, 1], rootString: 0, shape: 'E', barre: { fret: 1, fromString: 0, toString: 5 },
    });
  });

  it('开放把位的指型不画横按条（琴枕就是横按），平移出去才画', () => {
    expect(cagedVoicing('A', 'major', 'A')?.barre).toBeUndefined();
    expect(cagedVoicing('D', 'major', 'D')?.barre).toBeUndefined();
    expect(cagedVoicing('E', 'minor', 'E')?.barre).toBeUndefined();
    expect(cagedVoicing('B', 'major', 'A')?.barre).toEqual({ fret: 2, fromString: 1, toString: 5 });
  });

  it('12 个根音 × 大小三：都有 5 个指型，只用和弦音，满足按法搜索的硬性条件，按把位排好', () => {
    for (let pc = 0; pc < 12; pc++) {
      for (const quality of QUALITIES) {
        const tonic = tonicName(pc, quality);
        const info = chordInfo(triadSymbol(tonic, quality));
        expect(info).not.toBeNull();
        const pcs = (info?.notes ?? []).map((n) => pcOf(n)).filter((x): x is number => x !== null);
        const vs = cagedVoicings(tonic, quality);
        expect(vs).toHaveLength(5);
        expect(new Set(vs.map((v) => v.shape))).toEqual(new Set(CAGED_SHAPES));
        for (const v of vs) {
          const sounded = v.frets.flatMap((f, s) => (f === null ? [] : [noteAt({ string: s, fret: f }).pc]));
          expect(sounded.every((x) => pcs.includes(x))).toBe(true);
          expect(noteAt({ string: v.rootString, fret: v.frets[v.rootString] ?? -99 }).pc).toBe(pc);
          expect(v.frets.every((f) => f === null || (f >= 0 && f <= 15))).toBe(true);
          expect(evaluateVoicing(v.frets, pcs, pc)).not.toBeNull();
        }
        const lows = vs.map((v) => Math.min(...v.frets.filter((f): f is number => f !== null)));
        expect([...lows].sort((a, b) => a - b)).toEqual(lows);
      }
    }
  });
});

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
