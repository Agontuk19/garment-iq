import { Component, useEffect, useRef, type ReactNode, type RefObject } from 'react';
import type { Verdict } from '../data';
import { withBase } from './base';
import { Icon } from './Icon';
import { useApp, type Route } from './state';

export function ConfirmDialog(props: {
  title: string; body: ReactNode; actions: { label: string; onClick: () => void; kind?: 'primary' | 'danger' | 'secondary' }[];
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} className="dialog" onClose={props.onClose} aria-labelledby="dlg-title">
      <h2 id="dlg-title">{props.title}</h2>
      <div className="dialog-body">{props.body}</div>
      <div className="dialog-actions">
        {props.actions.map((a) => (
          <button key={a.label} className={`btn btn-${a.kind ?? 'secondary'}`} onClick={a.onClick}>{a.label}</button>
        ))}
      </div>
    </dialog>
  );
}

const VERDICT: Record<Verdict, { label: string; icon: string }> = {
  pass: { label: 'Pass', icon: '✓' },
  rework: { label: 'Rework', icon: '↻' },
  reject: { label: 'Reject', icon: '✕' },
};

export function VerdictTag({ verdict }: { verdict: Verdict }) {
  const v = VERDICT[verdict];
  return <span className={`tag tag-${verdict}`}><span aria-hidden>{v.icon}</span> {v.label}</span>;
}

/** Consistent top-left back navigation. */
export function BackLink({ to, label }: { to: Route; label: string }) {
  const { navigate } = useApp();
  return (
    <button className="back-link" onClick={() => navigate(to)}>
      <span className="back-icon"><Icon name="back" size={16} /></span>
      <span>{label}</span>
    </button>
  );
}

export function PageHeader({ eyebrow, title, lede, actions, back }: { eyebrow?: ReactNode; title: ReactNode; lede?: ReactNode; actions?: ReactNode; back?: ReactNode }) {
  return (
    <header className="page-header">
      {back}
      <div className="page-header-row">
        <div>
          {eyebrow && <div className="eyebrow">{eyebrow}</div>}
          <h1>{title}</h1>
          {lede && <p className="lede">{lede}</p>}
        </div>
        {actions && <div className="page-actions">{actions}</div>}
      </div>
    </header>
  );
}

export function ThemeToggle() {
  const { theme, toggleTheme } = useApp();
  return (
    <button className="theme-toggle" onClick={toggleTheme} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
      title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}>
      <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={17} />
    </button>
  );
}

export function Stat({ label, value, unit, sub, tone }: { label: ReactNode; value: ReactNode; unit?: string; sub?: ReactNode; tone?: 'up' | 'down' | 'flat' }) {
  return (
    <div className="stat">
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}{unit && <small>{unit}</small>}</div>
      {sub && <div className={`stat-sub ${tone ?? ''}`}>{sub}</div>}
    </div>
  );
}

/** Small truthful disclosure for simulated AI output. */
export function SimulatedNote({ children = 'Simulated AI' }: { children?: ReactNode }) {
  return <span className="sim-note" title="AI results in this prototype are simulated, not produced by a deployed model.">{children}</span>;
}

/** Safety net: a screen that throws shows a calm message instead of a blank page. */
export class ScreenBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="page-narrow">
        <div className="card empty-rich">
          <h2 className="card-title">This view couldn’t be shown.</h2>
          <p className="muted">The link may be out of date. Your demo data is unchanged.</p>
          <button className="btn btn-primary" onClick={() => { window.location.assign(withBase('/')); }}>Back to home</button>
        </div>
      </div>
    );
  }
}

/**
 * Headline numbers count up once when a screen opens. Purely visual: it only
 * animates the first text node of each figure and stops if React changes it.
 */
export function useCountUpFigures(rootRef: RefObject<HTMLElement | null>, key: string) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const frames: number[] = [];
    root.querySelectorAll('.kpi-value, .stat-value, .sdg-value, .result-num').forEach((el) => {
      const node = el.firstChild;
      if (!node || node.nodeType !== Node.TEXT_NODE) return;
      const finalText = node.textContent ?? '';
      const m = /^(\d+(?:\.\d+)?)$/.exec(finalText.trim());
      if (!m) return;
      const target = Number(m[1]);
      const decimals = m[1].split('.')[1]?.length ?? 0;
      const start = performance.now();
      const dur = 750;
      let last = (0).toFixed(decimals);
      node.textContent = last;
      const tick = (now: number) => {
        if (node.textContent !== last) return; // React re-rendered it: leave it alone
        const t = Math.min(1, (now - start) / dur);
        last = t < 1 ? (target * (1 - Math.pow(1 - t, 3))).toFixed(decimals) : finalText;
        node.textContent = last;
        if (t < 1) frames.push(requestAnimationFrame(tick));
      };
      frames.push(requestAnimationFrame(tick));
      (el as HTMLElement).dataset.countFinal = finalText;
    });
    return () => {
      frames.forEach((f) => f > 0 && cancelAnimationFrame(f));
      root.querySelectorAll<HTMLElement>('[data-count-final]').forEach((el) => {
        const node = el.firstChild;
        if (node && node.nodeType === Node.TEXT_NODE && el.dataset.countFinal !== undefined && /^[\d.]+$/.test(node.textContent ?? '')) node.textContent = el.dataset.countFinal;
        delete el.dataset.countFinal;
      });
    };
  }, [rootRef, key]);
}
