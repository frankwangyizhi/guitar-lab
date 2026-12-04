import { useLang } from '../../i18n/useLang';
import type { LabelMode } from '../../store/progress';
import { useProgress } from '../../store/useProgress';
import { Segmented, type SegmentedOption } from '../Segmented/Segmented';

/** 音名 / 级数切换，设置全站共享并保存在本地 */
export function LabelModeToggle() {
  const { progress, update } = useProgress();
  const { t } = useLang();
  const options: SegmentedOption<LabelMode>[] = [
    { value: 'name', text: t('音名', 'Notes') },
    { value: 'degree', text: t('级数', 'Degrees') },
  ];
  return (
    <Segmented
      label={t('标记显示方式', 'Label style')}
      options={options}
      value={progress.settings.labelMode}
      onChange={(labelMode) => update((p) => ({ ...p, settings: { ...p.settings, labelMode } }))}
    />
  );
}
