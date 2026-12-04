import { useLang } from '../../i18n/useLang';
import type { FretPos, FretRange } from '../../theory/fretboard';
import type { Voicing } from '../../voicings/types';
import { geometry, PAD_LEFT } from './geometry';
import './Fretboard.css';

export type MarkRole =
  | 'root' | 'third' | 'fifth' | 'seventh' | 'other'
  | 'target' | 'correct' | 'wrong' | 'missed';

export type Mark = {
  /** 动画用：同一 id 的点在两次渲染之间滑动 */
  id: string;
  pos: FretPos;
  label: string;
  role: MarkRole;
};

export type FretboardProps = {
  marks: Mark[];
  fretRange?: FretRange;
  /** 显示按法时画出哑弦 × 和横按条 */
  voicing?: Voicing;
  onPositionClick?: (pos: FretPos) => void;
  /** 迷你图：用在按法卡片上，不显示文字 */
  compact?: boolean;
};

const STRINGS = [0, 1, 2, 3, 4, 5];

export function Fretboard({ marks, fretRange = [0, 15], voicing, onPositionClick, compact = false }: FretboardProps) {
  const { t } = useLang();
  const g = geometry(fretRange, compact ? { fretWidth: 30, stringGap: 16 } : {});
  const r = compact ? 6 : 11;
  const frets: number[] = [];
  for (let f = g.firstFret; f <= g.lastFret; f++) frets.push(f);
  const left = g.fretLineX(g.firstFret - 1);
  const right = g.fretLineX(g.lastFret);
  const top = g.stringY(5);
  const bottom = g.stringY(0);
  const midY = (top + bottom) / 2;
  const visible = (p: FretPos) => (p.fret === 0 ? g.showNut : p.fret >= g.firstFret && p.fret <= g.lastFret);

  return (
    <div className={`fretboard-wrap${compact ? ' fretboard-wrap--compact' : ''}`}>
      <svg
        className="fretboard"
        viewBox={`0 0 ${g.width} ${g.height}`}
        style={compact ? { width: g.width } : { width: '100%', minWidth: 720 }}
        role="img"
        aria-label={t('吉他指板', 'Guitar fretboard')}
      >
        <rect className="fretboard__wood" x={left} y={top - 10} width={right - left} height={bottom - top + 20} rx={3} />

        {g.inlays.flatMap(({ fret, double }) =>
          (double
            ? [(g.stringY(4) + g.stringY(3)) / 2, (g.stringY(2) + g.stringY(1)) / 2]
            : [midY]
          ).map((cy, i) => (
            <circle key={`inlay-${fret}-${i}`} className="fretboard__inlay" cx={g.noteX(fret)} cy={cy} r={compact ? 2.5 : 5} />
          )),
        )}

        {[g.firstFret - 1, ...frets].map((k) => (
          <line
            key={`fret-${k}`}
            className={k === 0 && g.showNut ? 'fretboard__nut' : 'fretboard__fret'}
            x1={g.fretLineX(k)} x2={g.fretLineX(k)} y1={top - 10} y2={bottom + 10}
          />
        ))}

        {STRINGS.map((s) => (
          <line
            key={`str-${s}`}
            className="fretboard__string"
            x1={left} x2={right} y1={g.stringY(s)} y2={g.stringY(s)}
            strokeWidth={compact ? 1 : 1 + (5 - s) * 0.35}
          />
        ))}

        {!compact && frets.map((f) => (
          <text key={`num-${f}`} className="fretboard__fret-num" x={g.noteX(f)} y={g.height - 6}>{f}</text>
        ))}
        {compact && !g.showNut && (
          <text className="fretboard__fret-num" x={g.noteX(g.firstFret)} y={g.height - 4}>{g.firstFret}</text>
        )}

        {voicing?.frets.map((f, s) =>
          f === null ? (
            <text key={`mute-${s}`} className="fretboard__mute" x={PAD_LEFT - 18} y={g.stringY(s)} dy="0.35em">×</text>
          ) : null,
        )}
        {voicing?.barre && visible({ string: 0, fret: voicing.barre.fret }) && (
          <rect
            className="fretboard__barre"
            x={-r * 0.8}
            y={0}
            width={r * 1.6}
            height={g.stringY(voicing.barre.fromString) - g.stringY(voicing.barre.toString) + 2 * r}
            rx={r * 0.8}
            style={{ transform: `translate(${g.noteX(voicing.barre.fret)}px, ${g.stringY(voicing.barre.toString) - r}px)` }}
          />
        )}

        {onPositionClick && STRINGS.flatMap((s) =>
          [...(g.showNut ? [0] : []), ...frets].map((f) => {
            const x0 = f === 0 ? 0 : g.fretLineX(f - 1);
            const x1 = f === 0 ? PAD_LEFT : g.fretLineX(f);
            const y = g.stringY(s);
            const h = g.stringY(0) - g.stringY(1);
            return (
              <rect
                key={`hit-${s}-${f}`}
                className="fretboard__hit"
                x={x0} y={y - h / 2} width={x1 - x0} height={h}
                onClick={() => onPositionClick({ string: s, fret: f })}
              />
            );
          }),
        )}

        {marks.filter((m) => visible(m.pos)).map((m) => (
          <g
            key={m.id}
            className={`mark mark--${m.role}`}
            style={{ transform: `translate(${g.noteX(m.pos.fret)}px, ${g.stringY(m.pos.string)}px)` }}
          >
            <circle r={r} />
            {!compact && <text dy="0.35em">{m.label}</text>}
          </g>
        ))}
      </svg>
    </div>
  );
}
