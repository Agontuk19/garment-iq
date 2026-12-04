// Base path the app is served from: "/" locally, "/garment-iq/" on GitHub Pages.
const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

/** Prefix an app-absolute path ("/qm/quality", "/images/x.svg") with the deploy base. */
export function withBase(path: string): string {
  return `${BASE}${path.startsWith('/') ? path : `/${path}`}`;
}

/** Remove the deploy base from a browser pathname so routing sees "/qm/quality". */
export function stripBase(pathname: string): string {
  if (BASE && (pathname === BASE || pathname.startsWith(`${BASE}/`))) return pathname.slice(BASE.length) || '/';
  return pathname;
}
