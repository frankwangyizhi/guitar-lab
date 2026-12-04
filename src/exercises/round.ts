import type { Text } from '../i18n/text';
import { shuffle, type Rng } from './random';
import type { Question } from './types';

export const ROUND_SIZE = 5;
export const PASS_MARK = 4;

export function makeRound(make: (rng: Rng, index: number) => Question, rng: Rng): Question[] {
  return Array.from({ length: ROUND_SIZE }, (_, i) => make(rng, i));
}

export function passed(results: boolean[]): boolean {
  return results.filter(Boolean).length >= PASS_MARK;
}

const keyOf = (t: Text) => `${t.zh}\n${t.en}`;

/** 正确答案 + 3 个不重复的干扰项，打乱顺序 */
export function choiceFrom(rng: Rng, correct: Text, distractors: Text[]): { options: Text[]; answer: number } {
  const seen = new Set([keyOf(correct)]);
  const unique = distractors.filter((d) => !seen.has(keyOf(d)) && seen.add(keyOf(d)));
  const pool = shuffle(rng, unique).slice(0, 3);
  const options = shuffle(rng, [correct, ...pool]);
  return { options, answer: options.indexOf(correct) };
}
