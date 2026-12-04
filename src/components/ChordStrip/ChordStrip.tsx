import './ChordStrip.css';

export type ChordChip = {
  /** 上面的小字：级数，没有就不显示 */
  top?: string;
  /** 和弦名，已经美化过（B♭m） */
  name: string;
};

type Props = {
  label: string;
  chords: ChordChip[];
  /** 高亮哪一个；null = 都不高亮 */
  active: number | null;
  onSelect: (i: number) => void;
  /** 整排按钮不能点（例如进行已经满了） */
  disabled?: boolean;
};

/** 一排和弦按钮：查调的 7 个调内和弦、和弦进行（同一个和弦可能出现好几次，所以按位置区分） */
export function ChordStrip({ label, chords, active, onSelect, disabled = false }: Props) {
  return (
    <div className="chord-strip" role="group" aria-label={label}>
      {chords.map((c, i) => (
        <button
          key={i}
          type="button"
          className={`chord-chip${i === active ? ' is-active' : ''}`}
          aria-pressed={i === active}
          disabled={disabled}
          onClick={() => onSelect(i)}
        >
          {c.top && <small>{c.top}</small>}
          <span>{c.name}</span>
        </button>
      ))}
    </div>
  );
}
