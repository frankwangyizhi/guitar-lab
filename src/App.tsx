import { Navigate, NavLink, Route, Routes } from 'react-router';
import { ChordToolPage } from './pages/ChordToolPage';
import { PlaygroundPage } from './pages/PlaygroundPage';

export function App() {
  return (
    <div className="app">
      <header className="app-header">
        <span className="brand">Guitar Lab</span>
        <nav>
          <NavLink to="/learn/0">课程</NavLink>
          <NavLink to="/tools/chord">工具</NavLink>
        </nav>
      </header>
      <main className="app-main">
        <Routes>
          <Route path="/" element={<Navigate to="/learn/0" replace />} />
          <Route path="/learn/*" element={<PlaygroundPage />} />
          <Route path="/tools" element={<Navigate to="/tools/chord" replace />} />
          <Route path="/tools/chord" element={<ChordToolPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}
