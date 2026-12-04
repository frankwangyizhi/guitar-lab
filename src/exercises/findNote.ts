import { noteAt, positionsOf, samePos, type FretPos, type FretRange } from '../theory/fretboard';

export const FIND_NOTE_SECONDS = 60;
export const FIND_NOTE_RANGE: FretRange = [0, 12];
const LIMIT_MS = FIND_NOTE_SECONDS * 1000;

export type FindNoteState = {
  phase: 'ready' | 'playing' | 'over';
  targetPc: number;
  startedAt: number;
  /** 最近一次 tick 或点击的时间，用来算剩余秒数（渲染时不能调 Date.now） */
  now: number;
  found: FretPos[];
  wrong: FretPos[];
};

export type FindNoteAction =
  | { type: 'choose'; targetPc: number }
  | { type: 'start'; now: number }
  | { type: 'tick'; now: number }
  | { type: 'click'; pos: FretPos; now: number };

export function newFindNote(targetPc: number): FindNoteState {
  return { phase: 'ready', targetPc, startedAt: 0, now: 0, found: [], wrong: [] };
}

/** 0–12 品里目标音的全部位置 */
export function findNoteTargets(targetPc: number): FretPos[] {
  return positionsOf(targetPc, FIND_NOTE_RANGE);
}

export function findNoteScore(s: FindNoteState): number {
  return s.found.length - s.wrong.length;
}

export function allFound(s: FindNoteState): boolean {
  return s.found.length === findNoteTargets(s.targetPc).length;
}

export function secondsLeft(s: FindNoteState): number {
  if (s.phase === 'ready') return FIND_NOTE_SECONDS;
  return Math.max(0, Math.ceil((LIMIT_MS - (s.now - s.startedAt)) / 1000));
}

function timeUp(s: FindNoteState): FindNoteState {
  return { ...s, phase: 'over', now: s.startedAt + LIMIT_MS };
}

/** 状态机。没有变化时原样返回同一个对象，调用方据此跳过更新 */
export function findNoteReducer(s: FindNoteState, a: FindNoteAction): FindNoteState {
  switch (a.type) {
    case 'choose':
      return s.phase === 'playing' ? s : newFindNote(a.targetPc);
    case 'start':
      return s.phase === 'playing' ? s : { ...newFindNote(s.targetPc), phase: 'playing', startedAt: a.now, now: a.now };
    case 'tick':
      if (s.phase !== 'playing') return s;
      return a.now - s.startedAt >= LIMIT_MS ? timeUp(s) : { ...s, now: a.now };
    case 'click': {
      if (s.phase !== 'playing') return s;
      if (a.now - s.startedAt >= LIMIT_MS) return timeUp(s);
      const { pos } = a;
      if (pos.fret < FIND_NOTE_RANGE[0] || pos.fret > FIND_NOTE_RANGE[1]) return s;
      if ([...s.found, ...s.wrong].some((p) => samePos(p, pos))) return s;
      if (noteAt(pos).pc !== s.targetPc) return { ...s, now: a.now, wrong: [...s.wrong, pos] };
      const next: FindNoteState = { ...s, now: a.now, found: [...s.found, pos] };
      return allFound(next) ? { ...next, phase: 'over' } : next;
    }
  }
}
