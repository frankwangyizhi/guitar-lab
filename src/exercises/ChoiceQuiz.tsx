import { useEffect, useState } from 'react';
import { playOverChords, playProgression, stop, strum } from '../audio/engine';
import { Fretboard } from '../components/Fretboard/Fretboard';
import type { ChoiceQuestion } from './types';
import { useLang } from '../i18n/useLang';

type Props = { question: ChoiceQuestion; onAnswered: (correct: boolean) => void };

/** 听辨题放得快一点，一段四个和弦 8 秒 */
const LISTEN_BPM = 120;

/** 四选一：选了就显示对错和解释，不能改 */
export function ChoiceQuiz({ question: q, onAnswered }: Props) {
  const [chosen, setChosen] = useState<number | null>(null);
  const [audioError, setAudioError] = useState(false);
  const { t, tr } = useLang();
  const voicing = q.board?.voicing;
  const listen = q.progression;
  // 换题、离开练习时停掉还在播的声音
  useEffect(() => stop, []);

  const choose = (i: number) => {
    if (chosen !== null) return;
    setChosen(i);
    onAnswered(i === q.answer);
  };
  const hear = async () => {
    let ok = true;
    if (listen && q.melody) ok = await playOverChords(listen, q.melody, LISTEN_BPM, () => {});
    else if (listen) ok = await playProgression(listen, LISTEN_BPM, false, () => {});
    else if (voicing) ok = await strum(voicing);
    setAudioError(!ok);
  };
  const stateClass = (i: number) => {
    if (chosen === null) return '';
    if (i === q.answer) return ' is-right';
    return i === chosen ? ' is-wrong' : '';
  };

  return (
    <div className="quiz-question">
      <p className="quiz-prompt">{tr(q.prompt)}</p>
      {q.board && (
        <div className="card">
          <Fretboard marks={q.board.marks} voicing={voicing} fretRange={q.board.fretRange} />
        </div>
      )}
      {(voicing || listen) && (
        <div className="toolbar">
          <button type="button" onClick={hear}>{t('▶ 听一下', '▶ Listen')}</button>
        </div>
      )}
      <div className="choices">
        {q.options.map((opt, i) => (
          <button
            key={i}
            type="button"
            className={`choice${stateClass(i)}`}
            disabled={chosen !== null}
            onClick={() => choose(i)}
          >
            {tr(opt)}
          </button>
        ))}
      </div>
      {chosen !== null && (
        <p className={`quiz-result ${chosen === q.answer ? 'ok' : 'bad'}`}>
          {chosen === q.answer ? t('✓ 对了。', '✓ Correct. ') : t('✗ 不对。', '✗ Not quite. ')}
          {tr(q.explain)}
        </p>
      )}
      {audioError && <p className="error">{t('无法播放声音', "Can't play sound")}</p>}
    </div>
  );
}
