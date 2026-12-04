import { useState } from 'react';
import { playNote } from '../audio/engine';
import { Fretboard, type Mark } from '../components/Fretboard/Fretboard';
import { samePos, type FretPos } from '../theory/fretboard';
import type { FretboardQuestion } from './types';
import { useLang } from '../i18n/useLang';

type Props = { question: FretboardQuestion; onAnswered: (correct: boolean) => void };

/** 点指板题：每点一下立刻显示对错，点满 picks 下自动交卷，答错时虚线圈出正确位置 */
export function FretboardQuiz({ question: q, onAnswered }: Props) {
  const [clicked, setClicked] = useState<FretPos[]>([]);
  const [audioError, setAudioError] = useState(false);
  const { t, tr } = useLang();
  const verdict = q.check(clicked);
  const done = clicked.length >= q.picks;

  const click = (pos: FretPos) => {
    if (done || clicked.some((c) => samePos(c, pos))) return;
    const next = [...clicked, pos];
    setClicked(next);
    playNote(pos).then((ok) => setAudioError(!ok));
    if (next.length === q.picks) onAnswered(q.check(next).correct);
  };

  const missed = done && !verdict.correct ? verdict.missed.filter((p) => !clicked.some((c) => samePos(c, p))) : [];
  const marks: Mark[] = [
    ...q.marks,
    ...clicked.map((pos, i): Mark => ({
      id: `c-${pos.string}-${pos.fret}`, pos, label: q.labelAt(pos), role: verdict.each[i] ? 'correct' : 'wrong',
    })),
    ...missed.map((pos): Mark => ({ id: `m-${pos.string}-${pos.fret}`, pos, label: q.labelAt(pos), role: 'missed' })),
  ];

  return (
    <div className="quiz-question">
      <p className="quiz-prompt">{tr(q.prompt)}</p>
      {!done && q.picks > 1 && <p className="muted">{t(`还要点 ${q.picks - clicked.length} 个`, `${q.picks - clicked.length} more to tap`)}</p>}
      <div className="card">
        <Fretboard marks={marks} fretRange={q.fretRange} onPositionClick={done ? undefined : click} />
      </div>
      {done && (
        <p className={`quiz-result ${verdict.correct ? 'ok' : 'bad'}`}>
          {verdict.correct
            ? t('✓ 对了。', '✓ Correct. ')
            : t('✗ 不对，虚线圈是正确位置。', '✗ Not quite. The dashed circles show the right spots. ')}
          {tr(q.explain)}
        </p>
      )}
      {audioError && <p className="error">{t('无法播放声音', "Can't play sound")}</p>}
    </div>
  );
}
