import { NavLink } from 'react-router';
import { useLang } from '../../i18n/useLang';

/** 三个工具页顶部的切换 */
export function ToolTabs() {
  const { t } = useLang();
  const tools = [
    { to: '/tools/chord', text: t('查和弦', 'Chords') },
    { to: '/tools/key', text: t('查调', 'Keys') },
    { to: '/tools/progression', text: t('和弦进行', 'Progressions') },
  ];
  return (
    <nav className="pill-tabs" aria-label={t('工具', 'Tools')}>
      {tools.map((x) => (
        <NavLink key={x.to} to={x.to}>{x.text}</NavLink>
      ))}
    </nav>
  );
}
