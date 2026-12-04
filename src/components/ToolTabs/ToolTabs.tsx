import { NavLink } from 'react-router';

const TOOLS = [
  { to: '/tools/chord', text: '查和弦' },
  { to: '/tools/key', text: '查调' },
  { to: '/tools/progression', text: '和弦进行' },
];

/** 三个工具页顶部的切换 */
export function ToolTabs() {
  return (
    <nav className="pill-tabs" aria-label="工具">
      {TOOLS.map((t) => (
        <NavLink key={t.to} to={t.to}>{t.text}</NavLink>
      ))}
    </nav>
  );
}
