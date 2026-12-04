import { Segmented, type SegmentedOption } from '../Segmented/Segmented';
import type { LabelMode } from '../../store/progress';
import { useProgress } from '../../store/useProgress';

const OPTIONS: SegmentedOption<LabelMode>[] = [
  { value: 'name', text: '音名' },
  { value: 'degree', text: '级数' },
];

/** 音名 / 级数切换，设置全站共享并保存在本地 */
export function LabelModeToggle() {
  const { progress, update } = useProgress();
  return (
    <Segmented
      label="标记显示方式"
      options={OPTIONS}
      value={progress.settings.labelMode}
      onChange={(labelMode) => update((p) => ({ ...p, settings: { ...p.settings, labelMode } }))}
    />
  );
}
