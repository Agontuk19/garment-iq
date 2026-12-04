import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { createDataset, resetDemo as resetDataset, type Dataset, type PersonaKey } from '../data';
import { stripBase, withBase } from './base';
import { ALLOWED, fromLocation, toPath, type Route, type ScreenId } from './router';

export type { Route, ScreenId } from './router';
export type Theme = 'light' | 'dark';

interface AppState {
  ds: Dataset;
  setDs: (fn: (ds: Dataset) => Dataset) => void;
  persona: PersonaKey;
  route: Route;
  navigate: (route: Route) => void;
  enterAs: (key: PersonaKey) => void;
  switchPersona: (key: PersonaKey) => void;
  goLanding: () => void;
  resetDemo: () => void;
  toast: string | null;
  showToast: (msg: string) => void;
  theme: Theme;
  toggleTheme: () => void;
}

const Ctx = createContext<AppState | null>(null);

export const landingFor = (ds: Dataset, key: PersonaKey): Route =>
  ({ screen: ds.ref.personas.find((p) => p.key === key)!.landingScreen as ScreenId });

function initialTheme(): Theme {
  const t = document.documentElement.dataset.theme;
  return t === 'dark' ? 'dark' : 'light';
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [ds, setDataset] = useState<Dataset>(() => createDataset());
  const initial = fromLocation({ pathname: stripBase(window.location.pathname), search: window.location.search });
  const [persona, setPersona] = useState<PersonaKey>(initial.persona ?? 'inspector');
  const [route, setRoute] = useState<Route>(initial.route);
  const [toast, setToast] = useState<string | null>(null);
  const [theme, setTheme] = useState<Theme>(initialTheme);

  useEffect(() => {
    const onPop = () => {
      const r = fromLocation({ pathname: stripBase(window.location.pathname), search: window.location.search });
      if (r.persona) setPersona(r.persona);
      setRoute(r.route);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('giq-theme', theme); } catch { /* storage unavailable */ }
  }, [theme]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((t) => (t === msg ? null : t)), 3500);
  }, []);

  const go = useCallback((p: PersonaKey, r: Route) => {
    const path = withBase(toPath(p, r));
    if (path !== window.location.pathname + window.location.search) window.history.pushState(null, '', path);
    setPersona(p);
    setRoute(r);
    window.scrollTo({ top: 0 });
  }, []);

  const value = useMemo<AppState>(() => ({
    ds,
    setDs: (fn) => setDataset((d) => fn(d)),
    persona,
    route,
    navigate: (r) => go(persona, r),
    enterAs: (key) => go(key, landingFor(ds, key)),
    switchPersona: (key) => {
      go(key, landingFor(ds, key));
      showToast(`Now viewing as ${ds.ref.personas.find((x) => x.key === key)!.roleLabel}`);
    },
    goLanding: () => { window.history.pushState(null, '', withBase('/')); setRoute({ screen: 'LANDING' }); window.scrollTo({ top: 0 }); },
    resetDemo: () => {
      setDataset((d) => resetDataset(d));
      go(persona, landingFor(ds, persona));
      showToast('Demo data reset');
    },
    toast,
    showToast,
    theme,
    toggleTheme: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')),
  }), [ds, persona, route, toast, showToast, theme, go]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp(): AppState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp outside provider');
  return v;
}

export const canAccess = (persona: PersonaKey, screen: ScreenId) => screen === 'LANDING' || ALLOWED[persona].includes(screen);
