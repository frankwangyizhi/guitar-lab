import { Navigate, NavLink, Route, Routes } from 'react-router';
import { ChordToolPage } from './pages/ChordToolPage';
import { KeyToolPage } from './pages/KeyToolPage';
import { LessonPage } from './pages/LessonPage';
import { ProgressionToolPage } from './pages/ProgressionToolPage';

export function App() {
  return (
    <div className="app">
      <header className="app-header">
        <span className="brand">Guitar Lab</span>
        <nav>
          <NavLink to="/learn">课程</NavLink>
          <NavLink to="/tools">工具</NavLink>
        </nav>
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
        吉他采样：University of Iowa Electronic Music Studios 录音，经{' '}
        <a href="https://github.com/nbrosowsky/tonejs-instruments" target="_blank" rel="noreferrer">tonejs-instruments</a>
        （Nicholaus Brosowsky）整理，
        <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noreferrer">CC BY 3.0</a>
      </footer>
    </div>
  );
}
