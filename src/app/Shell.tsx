import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { PersonaKey } from '../data';
import { Logo, LogoMark } from '../brand/Logo';
import { Icon, PERSONA_ICON } from './Icon';
import { type ScreenId, useApp } from './state';
import { ConfirmDialog, ScreenBoundary, ThemeToggle, useCountUpFigures } from './ui';

const NAV: Record<PersonaKey, { label: string; screen: ScreenId; icon: string; match: ScreenId[] }[]> = {
  inspector: [{ label: 'Inspections', screen: 'INS-01', icon: 'scan', match: ['INS-01', 'INS-02', 'INS-03'] }],
  qm: [
    { label: 'Quality overview', screen: 'QI-01', icon: 'chart', match: ['QI-01'] },
    { label: 'Investigate', screen: 'QI-02', icon: 'search', match: ['QI-02', 'INS-03'] },
  ],
  worker: [
    { label: 'My learning', screen: 'ACA-01', icon: 'book', match: ['ACA-01', 'ACA-02'] },
    { label: 'Course catalogue', screen: 'ACA-03', icon: 'grid', match: ['ACA-03'] },
  ],
  trainer: [
    { label: 'Training hub', screen: 'TRN-01', icon: 'board', match: ['TRN-01', 'QI-02', 'ACA-02'] },
    { label: 'Course catalogue', screen: 'ACA-03', icon: 'grid', match: ['ACA-03'] },
  ],
  admin: [{ label: 'Factory overview', screen: 'QI-01', icon: 'factory', match: ['QI-01'] }],
  aspiring: [
    { label: 'Course catalogue', screen: 'ACA-03', icon: 'grid', match: ['ACA-03'] },
    { label: 'My learning', screen: 'ACA-01', icon: 'book', match: ['ACA-01', 'ACA-02'] },
  ],
};

export const initials = (name: string) => name.split(' ').map((p) => p[0]).slice(0, 2).join('');

export function PersonaAvatar({ persona, size = 36 }: { persona: PersonaKey; size?: number }) {
  return <span className={`p-avatar p-${persona}`} style={{ width: size, height: size }}><Icon name={PERSONA_ICON[persona]} size={size * 0.5} /></span>;
}

export function Shell({ children, title, subtitle }: { children: ReactNode; title: string; subtitle?: string }) {
  const { ds, persona, route, navigate, switchPersona, resetDemo, toast, goLanding } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const mainRef = useRef<HTMLElement>(null);
  const mainKey = `${route.screen}-${persona}-${route.params?.id ?? ''}`;
  useCountUpFigures(mainRef, mainKey);
  useEffect(() => {
    if (!menuOpen) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent && e.key !== 'Escape') return;
      if (e instanceof MouseEvent && (e.target as HTMLElement).closest('.switcher')) return;
      setMenuOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', close); };
  }, [menuOpen]);
  const active = ds.ref.personas.find((p) => p.key === persona)!;
  const activePerson = ds.ref.people.find((p) => p.id === active.personId)!;

  const switcher = (
    <div className="switcher">
      <button className="switcher-trigger" onClick={() => setMenuOpen((o) => !o)} aria-expanded={menuOpen} aria-haspopup="menu">
        <PersonaAvatar persona={persona} />
        <span className="switcher-text">
          <span className="switcher-role">{active.roleLabel}</span>
          <span className="switcher-name">{activePerson.name} · {active.identityDescriptor}</span>
        </span>
        <Icon name="down" size={16} className="switcher-caret" />
      </button>
      {menuOpen && (
        <div className="menu" role="menu">
          <div className="menu-head">Switch perspective</div>
          {ds.ref.personas.slice().sort((a, b) => a.order - b.order).map((p) => {
            const person = ds.ref.people.find((x) => x.id === p.personId)!;
            return (
              <button key={p.key} role="menuitemradio" aria-checked={p.key === persona} className={`menu-item ${p.key === persona ? 'on' : ''}`}
                onClick={() => { setMenuOpen(false); if (p.key !== persona) switchPersona(p.key); }}>
                <PersonaAvatar persona={p.key} size={32} />
                <span className="menu-item-text"><strong>{p.roleLabel}</strong><small>{person.name} · {p.identityDescriptor}</small></span>
                {p.key === persona && <Icon name="check" size={16} />}
              </button>
            );
          })}
          <div className="menu-sep" />
          <button className="menu-item quiet" onClick={() => { setMenuOpen(false); goLanding(); }}><Icon name="home" size={16} /> GarmentIQ home</button>
          <button className="menu-item quiet" onClick={() => { setMenuOpen(false); setConfirmReset(true); }}><Icon name="reset" size={16} /> Reset demo data</button>
        </div>
      )}
    </div>
  );

  return (
    <div className="app">
      <aside className="sidebar">
        <button className="sidebar-logo" onClick={goLanding} aria-label="GarmentIQ home"><Logo size={30} /></button>
        <button className="sidebar-logo-compact" onClick={goLanding} aria-label="GarmentIQ home"><LogoMark size={30} /></button>
        {switcher}
        <nav className="nav" aria-label="Main">
          {NAV[persona].map((n) => (
            <button key={n.screen} className={`nav-item ${n.match.includes(route.screen) ? 'active' : ''}`} onClick={() => navigate({ screen: n.screen })}
              aria-current={n.match.includes(route.screen) ? 'page' : undefined}>
              <Icon name={n.icon} size={19} /><span>{n.label}</span>
            </button>
          ))}
        </nav>
      </aside>

      <div className="main">
        <header className="topbar">
          <div className="topbar-title">
            <span className="topbar-eyebrow">{active.roleLabel}</span>
            <strong>{title}</strong>
          </div>
          {subtitle && <span className="topbar-sub">{subtitle}</span>}
          <div className="spacer" />
          <div className="topbar-switcher">{switcher}</div>
          <ThemeToggle />
        </header>
        <main className="content" ref={mainRef} key={mainKey}><ScreenBoundary>{children}</ScreenBoundary></main>
      </div>

      {toast && <div className="toast" role="status">{toast}</div>}
      {confirmReset && (
        <ConfirmDialog
          title="Reset demo data?"
          body="All inspections, decisions, assignments and learning progress from this session will be cleared."
          onClose={() => setConfirmReset(false)}
          actions={[
            { label: 'Cancel', onClick: () => setConfirmReset(false) },
            { label: 'Reset', kind: 'danger', onClick: () => { setConfirmReset(false); resetDemo(); } },
          ]}
        />
      )}
    </div>
  );
}
