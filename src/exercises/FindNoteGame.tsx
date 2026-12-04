import { useCallback, useEffect, useRef, useState } from 'react';
import { playNote } from '../audio/engine';
import { Fretboard, type Mark } from '../components/Fretboard/Fretboard';
import { useLang } from '../i18n/useLang';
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
  const { t } = useLang();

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
  const missed = game.phase === 'over' ? targets.filter((p) => !game.found.some((f) => samePos(f, p))) : [];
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
            {t('找出所有的 ', 'Find every ')}<strong>{prettyNote(note)}</strong>
            {t(
              ` · 剩 ${secondsLeft(game)} 秒 · 找到 ${game.found.length}/${targets.length} · 点错 ${game.wrong.length}`,
              ` · ${secondsLeft(game)} s left · found ${game.found.length}/${targets.length} · misses ${game.wrong.length}`,
            )}
          </span>
        ) : (
          <>
            <label>
              {t('目标音', 'Target note')}
              <select value={game.targetPc} onChange={(e) => apply({ type: 'choose', targetPc: Number(e.target.value) })}>
                {PCS.map((pc) => (
                  <option key={pc} value={pc}>{prettyNote(tonicName(pc, 'major'))}</option>
                ))}
              </select>
            </label>
            <button type="button" onClick={() => apply({ type: 'start', now: Date.now() })}>
              {game.phase === 'over' ? t('再来一轮', 'Play again') : t('开始（60 秒）', 'Start (60 s)')}
            </button>
            {best[note] !== undefined && <span className="muted">{t('最高分', 'Best')} {best[note]}</span>}
          </>
        )}
      </div>
      {game.phase === 'over' && (
        <p className={`quiz-result ${allFound(game) ? 'ok' : 'bad'}`}>
          {allFound(game)
            ? t('全部找到！', 'Found them all! ')
            : t('时间到，虚线圈是漏掉的位置。', "Time's up. The dashed circles show the ones you missed. ")}
          {t(
            `得分 ${findNoteScore(game)}（找到 ${game.found.length} − 点错 ${game.wrong.length}）`,
            `Score ${findNoteScore(game)} (found ${game.found.length} − misses ${game.wrong.length})`,
          )}
        </p>
      )}
      <div className="card">
        <Fretboard
          marks={marks}
          fretRange={FIND_NOTE_RANGE}
          onPositionClick={game.phase === 'playing' ? click : undefined}
        />
      </div>
      {audioError && <p className="error">{t('无法播放声音', "Can't play sound")}</p>}
    </div>
  );
}
