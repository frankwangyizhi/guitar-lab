import { useProgress } from '../store/useProgress';
import { pick, type Lang, type Text } from './text';

/** 当前语言；t('课程', 'Lessons') 就地写两种语言，tr(text) 取 Text 里当前语言的 */
export function useLang() {
  const { progress, update } = useProgress();
  const lang = progress.settings.lang;
  const setLang = (next: Lang) =>
    update((p) => (p.settings.lang === next ? p : { ...p, settings: { ...p.settings, lang: next } }));
  const t = (zh: string, en: string) => (lang === 'en' ? en : zh);
  const tr = (text: Text) => pick(text, lang);
  return { lang, setLang, t, tr };
}
