import { Navigate, NavLink, Route, Routes } from 'react-router';
import { LangToggle } from './components/LangToggle/LangToggle';
import { useLang } from './i18n/useLang';
import { ChordToolPage } from './pages/ChordToolPage';
import { KeyToolPage } from './pages/KeyToolPage';
import { LessonPage } from './pages/LessonPage';
import { ProgressionToolPage } from './pages/ProgressionToolPage';

export function App() {
  const { t } = useLang();
  return (
    <div className="app">
      <header className="app-header">
        <span className="brand">Guitar Lab</span>
        <nav>
          <NavLink to="/learn">{t('课程', 'Lessons')}</NavLink>
          <NavLink to="/tools">{t('工具', 'Tools')}</NavLink>
        </nav>
        <LangToggle />
      </header>
      <main className="app-main">
        <Routes>
          <Route path="/" element={<Navigate to="/learn/0" replace />} />
          <Route path="/learn" element={<Navigate to="/learn/0" replace />} />
          <Route path="/learn/:lessonId/:step?" element={<LessonPage />} />
          <Route path="/tools" element={<Navigate to="/tools/chord" replace />} />
          <Route path="/tools/chord" element={<ChordToolPage />} />
          <Route path="/tools/key" element={<KeyToolPage />} />
          <Route path="/tools/progression" element={<ProgressionToolPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <footer className="app-footer">
        {t('吉他采样：University of Iowa Electronic Music Studios 录音，经 ', 'Guitar samples: recorded by the University of Iowa Electronic Music Studios, compiled in ')}
        <a href="https://github.com/nbrosowsky/tonejs-instruments" target="_blank" rel="noreferrer">tonejs-instruments</a>
        {t('（Nicholaus Brosowsky）整理，', ' (Nicholaus Brosowsky), ')}
        <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noreferrer">CC BY 3.0</a>
      </footer>
    </div>
  );
}
