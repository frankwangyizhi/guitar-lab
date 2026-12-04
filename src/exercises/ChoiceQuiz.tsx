import { useState } from 'react';
import { strum } from '../audio/engine';
import { Fretboard } from '../components/Fretboard/Fretboard';
import type { ChoiceQuestion } from './types';

type Props = { question: ChoiceQuestion; onAnswered: (correct: boolean) => void };

/** 四选一：选了就显示对错和解释，不能改 */
export function ChoiceQuiz({ question: q, onAnswered }: Props) {
  const [chosen, setChosen] = useState<number | null>(null);
  const [audioError, setAudioError] = useState(false);
  const voicing = q.board?.voicing;

  const choose = (i: number) => {
    if (chosen !== null) return;
    setChosen(i);
    onAnswered(i === q.answer);
  };
  const stateClass = (i: number) => {
    if (chosen === null) return '';
    if (i === q.answer) return ' is-right';
    return i === chosen ? ' is-wrong' : '';
  };

  return (
    <div className="quiz-question">
      <p className="quiz-prompt">{q.prompt}</p>
      {q.board && (
        <div className="card">
          <Fretboard marks={q.board.marks} voicing={voicing} fretRange={q.board.fretRange} />
        </div>
      )}
      {voicing && (
        <div className="toolbar">
          <button type="button" onClick={() => strum(voicing).then((ok) => setAudioError(!ok))}>▶ 听一下</button>
        </div>
      )}
      <div className="choices">
        {q.options.map((opt, i) => (
          <button
            key={opt}
            type="button"
            className={`choice${stateClass(i)}`}
            disabled={chosen !== null}
            onClick={() => choose(i)}
          >
            {opt}
          </button>
        ))}
      </div>
      {chosen !== null && (
        <p className={`quiz-result ${chosen === q.answer ? 'ok' : 'bad'}`}>
          {chosen === q.answer ? '✓ 对了。' : '✗ 不对。'}
          {q.explain}
        </p>
      )}
      {audioError && <p className="error">无法播放声音</p>}
    </div>
  );
}
