// Chart primitives (SVG/HTML, token-coloured).
import type { ReactNode } from 'react';

export function Ring({ value, total, size = 56, stroke = 6, colour = 'var(--accent)', label }: { value: number; total: number; size?: number; stroke?: number; colour?: string; label?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = total ? value / total : 0;
  return (
    <svg width={size} height={size} className="ring" role="img" aria-label={label ?? `${value} of ${total}`}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--track)" strokeWidth={stroke} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={colour} strokeWidth={stroke} strokeLinecap="butt"
        strokeDasharray={`${c * pct} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} style={{ transition: 'stroke-dasharray 0.5s ease-out' }} />
      <text x="50%" y="50%" dominantBaseline="central" textAnchor="middle" className="ring-label" fill="var(--text)" fontSize={size * 0.25}>
        {label ?? `${value}/${total}`}
      </text>
    </svg>
  );
}

export function Sparkline({ values, width = 110, height = 34, colour = 'var(--accent)' }: { values: number[]; width?: number; height?: number; colour?: string }) {
  const max = Math.max(1, ...values);
  const step = width / Math.max(1, values.length - 1);
  const pts = values.map((v, i) => `${i * step},${height - 3 - (v / max) * (height - 6)}`).join(' ');
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" className="spark" aria-hidden>
      <polyline points={pts} fill="none" stroke={colour} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export interface BarItem { key: string; label: ReactNode; value: number; display?: ReactNode; note?: ReactNode; highlight?: boolean }

/** Horizontal bar list. Rows are buttons when onSelect is provided. */
export function BarList({ items, onSelect, selectedKey, max, tone = 'accent' }: { items: BarItem[]; onSelect?: (key: string) => void; selectedKey?: string; max?: number; tone?: 'accent' | 'warn' }) {
  const m = max ?? Math.max(1, ...items.map((i) => i.value));
  return (
    <div className="barlist">
      {items.map((it, idx) => {
        const inner = (
          <>
            <span className="bl-label">{it.label}{it.note && <span className="bl-note">{it.note}</span>}</span>
            <span className="bl-track"><span className={`bl-fill ${tone} ${it.highlight ? 'hl' : ''}`} style={{ width: `${(it.value / m) * 100}%`, animationDelay: `${idx * 40}ms` }} /></span>
            <span className="bl-value">{it.display ?? it.value}</span>
          </>
        );
        return onSelect ? (
          <button key={it.key} className={`bl-row clickable ${selectedKey === it.key ? 'on' : ''}`} onClick={() => onSelect(it.key)}>{inner}</button>
        ) : <div key={it.key} className="bl-row">{inner}</div>;
      })}
    </div>
  );
}

/** Simple line chart for rolling windows (oldest → newest). */
export function TrendChart({ points, height = 170 }: { points: { label: string; value: number | null }[]; height?: number }) {
  const w = 640;
  const pad = { l: 34, r: 14, t: 14, b: 26 };
  const vals = points.map((p) => p.value ?? 0);
  const max = Math.max(1, ...vals) * 1.15;
  const x = (i: number) => pad.l + (i / Math.max(1, points.length - 1)) * (w - pad.l - pad.r);
  const y = (v: number) => pad.t + (1 - v / max) * (height - pad.t - pad.b);
  const path = points.map((p, i) => `${i ? 'L' : 'M'} ${x(i)} ${y(p.value ?? 0)}`).join(' ');
  const ticks = [0, max / 2, max].map((t) => Math.round(t * 10) / 10);
  return (
    <svg viewBox={`0 0 ${w} ${height}`} className="trend" role="img" aria-label="Trend">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={pad.l} x2={w - pad.r} y1={y(t)} y2={y(t)} stroke="var(--border)" strokeDasharray="3 4" />
          <text x={pad.l - 8} y={y(t)} textAnchor="end" dominantBaseline="central" className="axis">{t}</text>
        </g>
      ))}
      <path d={`${path} L ${x(points.length - 1)} ${height - pad.b} L ${x(0)} ${height - pad.b} Z`} fill="var(--accent)" opacity="0.08" />
      <path d={path} fill="none" stroke="var(--accent)" strokeWidth="2.2" />
      {points.map((p, i) => (
        <g key={p.label}>
          <circle cx={x(i)} cy={y(p.value ?? 0)} r="3.5" fill="var(--card)" stroke="var(--accent)" strokeWidth="2" />
          <text x={x(i)} y={height - 8} textAnchor="middle" className="axis">{p.label}</text>
        </g>
      ))}
    </svg>
  );
}
