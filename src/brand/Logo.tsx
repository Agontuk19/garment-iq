// GarmentIQ brand mark.
// Symbol: a constructed garment silhouette (straight-cut panels), an inner topstitch line and an
// inspection reticle locking onto a single point on the seam — construction, precision, inspection.
// Uses currentColor for the silhouette and var(--logo-accent) for the inspection point, so it works
// on light and dark surfaces.

export function LogoMark({ size = 32, title = 'GarmentIQ' }: { size?: number; title?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" role="img" aria-label={title} className="logo-mark">
      <path d="M13.5 5.5 L17 8.5 H23 L26.5 5.5 L35 10.5 L31.5 17.5 L28.5 15.8 V34.5 H11.5 V15.8 L8.5 17.5 L5 10.5 Z"
        fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="miter" />
      <path d="M14.5 31 H25.5" stroke="currentColor" strokeWidth="1.6" strokeDasharray="2.2 1.8" />
      <g stroke="var(--logo-accent)" strokeWidth="1.8" fill="none">
        <path d="M17 18.5 V17 H18.5 M21.5 17 H23 V18.5 M23 21.5 V23 H21.5 M18.5 23 H17 V21.5" />
      </g>
      <rect x="18.9" y="18.9" width="2.2" height="2.2" fill="var(--logo-accent)" />
    </svg>
  );
}

export function Logo({ size = 30 }: { size?: number }) {
  return (
    <span className="logo">
      <LogoMark size={size} />
      <span className="logo-word">Garment<b>IQ</b></span>
    </span>
  );
}
