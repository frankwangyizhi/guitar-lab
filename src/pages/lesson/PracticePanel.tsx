import { useCallback } from 'react';
import { FindNoteGame } from '../../exercises/FindNoteGame';
import { QuizRound } from '../../exercises/QuizRound';
import type { Lesson } from '../../lessons/types';
import { withFindNoteScore, withLessonComplete } from '../../store/progress';
import { useProgress } from '../../store/useProgress';
import { useLang } from '../../i18n/useLang';

export function PracticePanel({ lesson }: { lesson: Lesson }) {
  const { progress, update } = useProgress();
  const { t, tr } = useLang();
  const { id, exercise } = lesson;
  const onFindNoteFinish = useCallback(
    (note: string, score: number, complete: boolean) =>
      update((p) => withFindNoteScore(complete ? withLessonComplete(p, id) : p, note, score)),
    [update, id],
  );
  const onPassed = useCallback(() => update((p) => withLessonComplete(p, id)), [update, id]);

  return (
    <>
      <p>{tr(exercise.intro)}</p>
      {progress.completedLessons.includes(id) && <p className="lesson-done">{t('✓ 本课已完成', '✓ Lesson completed')}</p>}
      {exercise.kind === 'findNote' && (
        <FindNoteGame best={progress.bestScores.findNote} onFinish={onFindNoteFinish} />
      )}
      {exercise.kind === 'quiz' && <QuizRound makeQuestion={exercise.makeQuestion} onPassed={onPassed} />}
    </>
  );
}
