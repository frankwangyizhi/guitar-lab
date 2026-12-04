import { useCallback, useEffect, useRef, useState } from 'react';
import { playNote } from '../audio/engine';
import { Fretboard, type Mark } from '../components/Fretboard/Fretboard';
import { noteAt, samePos, type FretPos } from '../theory/fretboard';
import { prefersFlats, prettyNote, spellPc, tonicName } from '../theory/notes';
import {
  allFound, FIND_NOTE_RANGE, findNoteReducer, findNoteScore, findNoteTargets, newFindNote, secondsLeft,
  type FindNoteAction, type FindNoteState,
} from './findNote';
import './Exercises.css';

const PCS = Array.from({ length: 12 }, (_, i) => i);

type Props = {
  /** 每个音的历史最高分，键是音名（如 'Bb'） */
  best: Record<string, number>;
  /** 一轮结束时调用：音名、得分、是否在时间内找齐 */
  onFinish: (note: string, score: number, complete: boolean) => void;
};

export function FindNoteGame({ best, onFinish }: Props) {
  const [game, setGame] = useState<FindNoteState>(() => newFindNote(0));
  // 计时器回调里要拿到最新状态，所以另存一份；只在事件和计时器回调里读写
  const gameRef = useRef(game);
  const [audioError, setAudioError] = useState(false);

  const apply = useCallback(
    (a: FindNoteAction) => {
      const prev = gameRef.current;
      const next = findNoteReducer(prev, a);
      if (next === prev) return;
      gameRef.current = next;
      setGame(next);
      if (prev.phase === 'playing' && next.phase === 'over') {
        onFinish(tonicName(next.targetPc, 'major'), findNoteScore(next), allFound(next));
      }
    },
    [onFinish],
  );

  useEffect(() => {
    if (game.phase !== 'playing') return;
    const id = setInterval(() => apply({ type: 'tick', now: Date.now() }), 200);
    return () => clearInterval(id);
  }, [game.phase, apply]);

  const note = tonicName(game.targetPc, 'major');
  const targets = findNoteTargets(game.targetPc);
  const nameAt = (pos: FretPos) => prettyNote(spellPc(noteAt(pos).pc, prefersFlats(note)));
  const missed = game.phase === 'over' ? targets.filter((t) => !game.found.some((f) => samePos(f, t))) : [];
  const marks: Mark[] = [
    ...game.found.map((pos): Mark => ({ id: `f-${pos.string}-${pos.fret}`, pos, label: prettyNote(note), role: 'correct' })),
    ...game.wrong.map((pos): Mark => ({ id: `w-${pos.string}-${pos.fret}`, pos, label: nameAt(pos), role: 'wrong' })),
    ...missed.map((pos): Mark => ({ id: `m-${pos.string}-${pos.fret}`, pos, label: prettyNote(note), role: 'missed' })),
  ];

  const click = (pos: FretPos) => {
    apply({ type: 'click', pos, now: Date.now() });
    playNote(pos).then((ok) => setAudioError(!ok));
  };

  return (
    <div className="quiz">
      <div className="toolbar">
        {game.phase === 'playing' ? (
          <span className="quiz-status">
            找出所有的 <strong>{prettyNote(note)}</strong> · 剩 {secondsLeft(game)} 秒 · 找到 {game.found.length}/{targets.length} · 点错 {game.wrong.length}
          </span>
        ) : (
          <>
            <label>
              目标音
              <select value={game.targetPc} onChange={(e) => apply({ type: 'choose', targetPc: Number(e.target.value) })}>
                {PCS.map((pc) => (
                  <option key={pc} value={pc}>{prettyNote(tonicName(pc, 'major'))}</option>
                ))}
              </select>
            </label>
            <button type="button" onClick={() => apply({ type: 'start', now: Date.now() })}>
              {game.phase === 'over' ? '再来一轮' : '开始（60 秒）'}
            </button>
            {best[note] !== undefined && <span className="muted">最高分 {best[note]}</span>}
          </>
        )}
      </div>
      {game.phase === 'over' && (
        <p className={`quiz-result ${allFound(game) ? 'ok' : 'bad'}`}>
          {allFound(game) ? '全部找到！' : '时间到，虚线圈是漏掉的位置。'}
          得分 {findNoteScore(game)}（找到 {game.found.length} − 点错 {game.wrong.length}）
        </p>
      )}
      <div className="card">
        <Fretboard
          marks={marks}
          fretRange={FIND_NOTE_RANGE}
          onPositionClick={game.phase === 'playing' ? click : undefined}
        />
      </div>
      {audioError && <p className="error">无法播放声音</p>}
    </div>
  );
}
