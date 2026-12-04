import { useState } from 'react';
import { ChoiceQuiz } from './ChoiceQuiz';
import { FretboardQuiz } from './FretboardQuiz';
import type { Rng } from './random';
import { makeRound, PASS_MARK, passed } from './round';
import type { Question } from './types';
import { useLang } from '../i18n/useLang';
import './Exercises.css';

type Props = {
  makeQuestion: (rng: Rng, index: number) => Question;
  /** 答完一轮并且过关时调用 */
  onPassed: () => void;
};

export function QuizRound({ makeQuestion, onPassed }: Props) {
  const [round, setRound] = useState(() => ({ id: 0, questions: makeRound(makeQuestion, Math.random) }));
  const [index, setIndex] = useState(0);
  const { t } = useLang();
  const [results, setResults] = useState<boolean[]>([]);
  const total = round.questions.length;

  const answer = (correct: boolean) => {
    const next = [...results, correct];
    setResults(next);
    if (next.length === total && passed(next)) onPassed();
  };
  const again = () => {
    setRound({ id: round.id + 1, questions: makeRound(makeQuestion, Math.random) });
    setIndex(0);
    setResults([]);
  };

  const dots = (
    <span className="quiz-dots" aria-hidden="true">
      {round.questions.map((_, i) => (
        <span key={i} className={i < results.length ? (results[i] ? 'ok' : 'bad') : ''}>●</span>
      ))}
    </span>
  );

  if (index >= total) {
    const ok = passed(results);
    return (
      <div className="quiz quiz-summary">
        <p>{t('答对', 'Score')} {results.filter(Boolean).length} / {total} {dots}</p>
        <p className={ok ? 'quiz-result ok' : 'quiz-result'}>
          {ok
            ? t('过关！本课已标记完成。', 'Passed! Lesson marked as complete.')
            : t(`答对 ${PASS_MARK} 题才算过关，再来一轮吧。`, `You need ${PASS_MARK} right to pass. Try another round.`)}
        </p>
        <button type="button" onClick={again}>{t('再来一轮', 'Another round')}</button>
      </div>
    );
  }

  const q = round.questions[index];
  const key = `${round.id}-${index}`;
  return (
    <div className="quiz">
      <p className="quiz-progress">{t(`第 ${index + 1} / ${total} 题`, `Question ${index + 1} / ${total}`)} {dots}</p>
      {q.kind === 'fretboard' && <FretboardQuiz key={key} question={q} onAnswered={answer} />}
      {q.kind === 'choice' && <ChoiceQuiz key={key} question={q} onAnswered={answer} />}
      {results.length > index && (
        <button type="button" className="quiz-next" onClick={() => setIndex(index + 1)}>
          {index + 1 < total ? t('下一题 →', 'Next →') : t('看结果', 'See results')}
        </button>
      )}
    </div>
  );
}
