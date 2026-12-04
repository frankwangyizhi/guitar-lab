import { describe, expect, it } from 'vitest';
import { allFound, findNoteReducer, findNoteScore, findNoteTargets, newFindNote, secondsLeft } from './findNote';

const C = 0;
const E = 4;
const started = findNoteReducer(newFindNote(C), { type: 'start', now: 1000 });
const click = (string: number, fret: number, now = 2000) => ({ type: 'click' as const, pos: { string, fret }, now });

describe('findNote', () => {
  it('0–12 品里 C 有 6 个位置，E 有 8 个', () => {
    expect(findNoteTargets(C)).toHaveLength(6);
    expect(findNoteTargets(E)).toHaveLength(8);
  });

  it('准备状态显示 60 秒；开始后进入计时', () => {
    expect(secondsLeft(newFindNote(C))).toBe(60);
    expect(started).toMatchObject({ phase: 'playing', targetPc: C, startedAt: 1000, found: [], wrong: [] });
    expect(secondsLeft(findNoteReducer(started, { type: 'tick', now: 1500 }))).toBe(60);
    expect(secondsLeft(findNoteReducer(started, { type: 'tick', now: 60001 }))).toBe(1);
  });

  it('点对记一个，点错记一个，重复点同一个位置原样返回', () => {
    let g = findNoteReducer(started, click(1, 3)); // 第 5 弦 3 品 = C
    expect(g.found).toEqual([{ string: 1, fret: 3 }]);
    expect(findNoteReducer(g, click(1, 3))).toBe(g);
    g = findNoteReducer(g, click(1, 2)); // B
    expect(g.wrong).toEqual([{ string: 1, fret: 2 }]);
    expect(findNoteReducer(g, click(1, 2))).toBe(g);
    expect(findNoteScore(g)).toBe(0);
  });

  it('超出 0–12 品的点击忽略', () => {
    expect(findNoteReducer(started, click(0, 13))).toBe(started);
  });

  it('找齐所有位置就结束', () => {
    let g = started;
    for (const pos of findNoteTargets(C)) g = findNoteReducer(g, { type: 'click', pos, now: 3000 });
    expect(g.phase).toBe('over');
    expect(allFound(g)).toBe(true);
    expect(findNoteScore(g)).toBe(6);
  });

  it('60 秒到了就结束，之后的点击原样返回；超时后的第一次点击也只是结束', () => {
    const g = findNoteReducer(started, { type: 'tick', now: 61000 });
    expect(g.phase).toBe('over');
    expect(secondsLeft(g)).toBe(0);
    expect(findNoteReducer(g, click(1, 3, 62000))).toBe(g);
    const late = findNoteReducer(started, click(1, 3, 61000));
    expect(late.phase).toBe('over');
    expect(late.found).toEqual([]);
  });

  it('计时中不能换目标音；结束后换目标音回到准备状态', () => {
    expect(findNoteReducer(started, { type: 'choose', targetPc: E })).toBe(started);
    const over = findNoteReducer(started, { type: 'tick', now: 61000 });
    expect(findNoteReducer(over, { type: 'choose', targetPc: E })).toEqual(newFindNote(E));
  });

  it('结束后再开始是新的一轮，目标音不变', () => {
    const over = findNoteReducer(findNoteReducer(started, click(1, 2)), { type: 'tick', now: 61000 });
    const again = findNoteReducer(over, { type: 'start', now: 70000 });
    expect(again).toMatchObject({ phase: 'playing', targetPc: C, startedAt: 70000, found: [], wrong: [] });
  });
});
