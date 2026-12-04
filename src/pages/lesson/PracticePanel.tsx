import type { Lesson } from '../../lessons/types';
import { useProgress } from '../../store/useProgress';

export function PracticePanel({ lesson }: { lesson: Lesson }) {
  const { progress } = useProgress();
  return (
    <>
      <p>{lesson.exercise.intro}</p>
      {progress.completedLessons.includes(lesson.id) && <p className="lesson-done">✓ 本课已完成</p>}
    </>
  );
}
