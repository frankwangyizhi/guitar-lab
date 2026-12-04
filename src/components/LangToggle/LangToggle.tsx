import { useEffect } from 'react';
import type { Lang } from '../../i18n/text';
import { useLang } from '../../i18n/useLang';
import { Segmented, type SegmentedOption } from '../Segmented/Segmented';

const OPTIONS: SegmentedOption<Lang>[] = [
  { value: 'zh', text: '中' },
  { value: 'en', text: 'EN' },
];

/** 顶栏的中英切换；<html lang> 跟着换 */
export function LangToggle() {
  const { lang, setLang, t } = useLang();
  useEffect(() => {
    document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
  }, [lang]);
  return <Segmented label={t('界面语言', 'Language')} options={OPTIONS} value={lang} onChange={setLang} />;
}
