import { useCallback, useState } from 'react';
import { Link, Navigate, NavLink, useNavigate, useParams } from 'react-router';
import { LESSONS } from '../lessons';
import { lessonPath, nextAt, parseStep, prevAt, type StepAt } from '../lessons/route';
import type { StepState } from '../lessons/types';
import { useProgress } from '../store/useProgress';
import { pcOf, tonicName } from '../theory/notes';
import { PracticePanel } from './lesson/PracticePanel';
import { StepPanel } from './lesson/StepPanel';
import './LessonPage.css';

export function LessonPage() {
  const { lessonId, step } = useParams();
  const { progress, update } = useProgress();
  const navigate = useNavigate();
  const [shared, setShared] = useState<StepState>(() => ({
    tonicPc: pcOf(progress.settings.lastKey) ?? 7,
    quality: 'major',
    shape: 'E',
    degree: 0,
    chordType: '',
  }));
  const share = useCallback(
    (s: StepState) => {
      setShared(s);
      const lastKey = tonicName(s.tonicPc, 'major');
      update((p) => (p.settings.lastKey === lastKey ? p : { ...p, settings: { ...p.settings, lastKey } }));
    },
    [update],
  );

  const lesson = LESSONS.find((l) => String(l.id) === lessonId);
  if (!lesson) return <Navigate to="/learn/0" replace />;
  const at = parseStep(step, lesson.steps.length);
  if (at === null) return <Navigate to={lessonPath(lesson.id, 0)} replace />;

  const count = lesson.steps.length;
  const prev = prevAt(at, count);
  const next = nextAt(at, count);
  const nextLesson = LESSONS[lesson.id + 1];
  const current = at === 'practice' ? null : lesson.steps[at];
  const tabs: StepAt[] = [...lesson.steps.map((_, i) => i), 'practice'];
  const tabLabel = (a: StepAt) => (a === 'practice' ? '练习' : `${a + 1}. ${lesson.steps[a].title}`);

  return (
    <div className="lesson-layout">
      <aside className="lesson-nav" aria-label="课程目录">
        <ol>
          {LESSONS.map((l) => (
            <li key={l.id}>
              <NavLink to={lessonPath(l.id, 0)}>
                <span className="lesson-nav__num">{l.id}</span>
                <span>{l.title}</span>
                {progress.completedLessons.includes(l.id) && (
                  <span className="lesson-nav__done" aria-label="已完成">✓</span>
                )}
              </NavLink>
            </li>
          ))}
        </ol>
      </aside>

      <section className="page lesson-main">
        {/* 手机上左侧目录收起来，换成这个下拉菜单 */}
        <select
          className="lesson-picker"
          aria-label="选择课程"
          value={lesson.id}
          onChange={(e) => navigate(lessonPath(Number(e.target.value), 0))}
        >
          {LESSONS.map((l) => (
            <option key={l.id} value={l.id}>
              {`第 ${l.id} 课 · ${l.title}${progress.completedLessons.includes(l.id) ? ' ✓' : ''}`}
            </option>
          ))}
        </select>
        <p className="muted lesson-kicker">第 {lesson.id} 课 · {lesson.summary}</p>
        <h1>{lesson.title}</h1>
        <nav className="pill-tabs step-tabs" aria-label="本课步骤">
          {tabs.map((a) => (
            <Link key={a} to={lessonPath(lesson.id, a)} className={a === at ? 'is-active' : ''}>
              {tabLabel(a)}
            </Link>
          ))}
        </nav>

        {current ? (
          <StepPanel
            key={`${lesson.id}-${String(at)}`}
            step={current}
            initial={{ ...shared, ...current.init }}
            onShare={share}
          />
        ) : (
          <PracticePanel key={lesson.id} lesson={lesson} />
        )}

        <div className="step-nav">
          {prev !== null ? <Link to={lessonPath(lesson.id, prev)}>← {tabLabel(prev)}</Link> : <span />}
          {next !== null ? (
            <Link to={lessonPath(lesson.id, next)}>{tabLabel(next)} →</Link>
          ) : nextLesson ? (
            <Link to={lessonPath(nextLesson.id, 0)}>下一课：{nextLesson.title} →</Link>
          ) : (
            <span />
          )}
        </div>
      </section>
    </div>
  );
}
