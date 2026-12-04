// URL routing: "/" is the public landing page; app routes are /{persona}/{screen}.
import type { PersonaKey } from '../data';

export type ScreenId = 'LANDING' | 'INS-01' | 'INS-02' | 'INS-03' | 'QI-01' | 'QI-02' | 'ACA-01' | 'ACA-02' | 'ACA-03' | 'TRN-01';
export interface Route { screen: ScreenId; params?: Record<string, string> }

const PATTERNS: { screen: Exclude<ScreenId, 'LANDING'>; path: string }[] = [
  { screen: 'INS-02', path: 'inspections/new' },
  { screen: 'INS-01', path: 'inspections' },
  { screen: 'INS-03', path: 'records/:id' },
  { screen: 'QI-02', path: 'investigate' },
  { screen: 'QI-01', path: 'quality' },
  { screen: 'ACA-02', path: 'courses/:id' },
  { screen: 'ACA-01', path: 'learning' },
  { screen: 'ACA-03', path: 'catalogue' },
  { screen: 'TRN-01', path: 'training' },
];

export const PERSONA_KEYS: PersonaKey[] = ['inspector', 'qm', 'worker', 'trainer', 'admin', 'aspiring'];

// Role-specific access (Phase 2A/2B §15).
export const ALLOWED: Record<PersonaKey, ScreenId[]> = {
  inspector: ['INS-01', 'INS-02', 'INS-03'],
  qm: ['QI-01', 'QI-02', 'INS-03', 'ACA-02'],
  worker: ['ACA-01', 'ACA-02', 'ACA-03'],
  trainer: ['TRN-01', 'ACA-03', 'ACA-02', 'QI-02'],
  admin: ['QI-01'],
  aspiring: ['ACA-03', 'ACA-02', 'ACA-01'],
};

export function toPath(persona: PersonaKey | null, route: Route): string {
  if (route.screen === 'LANDING' || !persona) return '/';
  const pat = PATTERNS.find((p) => p.screen === route.screen)!;
  const params = { ...(route.params ?? {}) };
  let path = pat.path;
  if (path.includes(':id')) { path = path.replace(':id', encodeURIComponent(params.id ?? '')); delete params.id; }
  const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== '')).toString();
  return `/${persona}/${path}${qs ? `?${qs}` : ''}`;
}

/** Malformed %-escapes in a hand-typed URL must not crash the app. */
function safeDecode(v: string): string {
  try { return decodeURIComponent(v); } catch { return v; }
}

export function fromLocation(loc: { pathname: string; search: string }): { persona: PersonaKey | null; route: Route } {
  const seg = loc.pathname.split('/').filter(Boolean);
  const persona = PERSONA_KEYS.find((p) => p === seg[0]) ?? null;
  if (!persona) return { persona: null, route: { screen: 'LANDING' } };
  const rest = seg.slice(1);
  const params: Record<string, string> = Object.fromEntries(new URLSearchParams(loc.search));
  for (const pat of PATTERNS) {
    const ps = pat.path.split('/');
    if (ps.length !== rest.length) continue;
    const ok = ps.every((p, i) => p.startsWith(':') || p === rest[i]);
    if (!ok) continue;
    ps.forEach((p, i) => { if (p.startsWith(':')) params[p.slice(1)] = safeDecode(rest[i]); });
    return { persona, route: { screen: pat.screen, params } };
  }
  return { persona, route: { screen: 'LANDING' } };
}
