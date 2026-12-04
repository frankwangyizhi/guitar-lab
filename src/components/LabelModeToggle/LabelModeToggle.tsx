import { useProgress } from '../../store/useProgress';
import type { LabelMode } from '../../store/progress';
import './LabelModeToggle.css';

const OPTIONS: { value: LabelMode; text: string }[] = [
  { value: 'name', text: '音名' },
  { value: 'degree', text: '级数' },
];

/** 音名 / 级数切换，设置全站共享并保存在本地 */
export function LabelModeToggle() {
  const { progress, update } = useProgress();
  const mode = progress.settings.labelMode;
  return (
    <div className="segmented" role="group" aria-label="标记显示方式">
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          type="button"
          className={mode === o.value ? 'is-active' : ''}
          aria-pressed={mode === o.value}
          onClick={() => update((p) => ({ ...p, settings: { ...p.settings, labelMode: o.value } }))}
        >
          {o.text}
        </button>
      ))}
    </div>
  );
}
