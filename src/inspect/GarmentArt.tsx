// Temporary illustrated garments (until licensed photos are acquired).
// Drawn on the same front-view zone template as the data, so approved finding regions sit on the
// depicted features. Wearer's left (L*) appears on the viewer's right [E·IG-1].
// Defects drawn here only depict approved predictions / specifications — nothing new is invented.
import { useId } from 'react';
import { boxInZone } from '../data/reference/images';
import { referenceData, type DefectTypeId, type Region } from '../data';

type Kind = 'crew' | 'polo' | 'long' | 'vneck' | 'closeup';
type Depiction = { type: DefectTypeId | 'shadow'; region: Region };
interface ArtSpec { kind: Kind; colour: string; defects: Depiction[]; shadeSleeve?: 'L' | 'R' }

const pred = (imageId: string): Depiction[] =>
  referenceData.predictions.filter((p) => p.imageId === imageId)
    .map((p) => ({ type: imageId === 'IMG-T01' && p.defectTypeId === 'ST' ? 'shadow' : p.defectTypeId, region: p.region }));

const SPOT = { x: 0.42, y: 0.4, w: 0.16, h: 0.12 };

const ART: Record<string, ArtSpec> = {
  // Hero: A1–A4 per R-3/P-24, plus the missed Open seam on the right side seam (H1, not predicted).
  'IMG-T01': { kind: 'crew', colour: '#5d7fb3', defects: [...pred('IMG-T01'), { type: 'OS', region: boxInZone('RSS') }] },
  'IMG-T02': { kind: 'crew', colour: '#c8a36b', defects: pred('IMG-T02') },
  'IMG-T03': { kind: 'crew', colour: '#e7e3da', defects: [] },
  'IMG-T04': { kind: 'crew', colour: '#7c9c78', defects: pred('IMG-T04') },
  'IMG-P01': { kind: 'polo', colour: '#2f4c7c', defects: pred('IMG-P01') },
  'IMG-P02': { kind: 'polo', colour: '#efeeea', defects: [] },
  'IMG-K01': { kind: 'long', colour: '#5b616b', defects: [], shadeSleeve: 'L' },
  'IMG-K02': { kind: 'long', colour: '#c8b9a5', defects: [] },
  'IMG-V01': { kind: 'vneck', colour: '#cf8a6b', defects: pred('IMG-V01') },
  'IMG-V02': { kind: 'vneck', colour: '#9fb8c8', defects: [] },
  'IMG-R1': { kind: 'polo', colour: '#6b6f9c', defects: [] },
  'IMG-R2': { kind: 'long', colour: '#8a6f9e', defects: [] },
  // R3: visible open seams on BOTH side seams [E·PD-6]
  'IMG-R3': { kind: 'crew', colour: '#b65e5c', defects: [{ type: 'OS', region: boxInZone('LSS') }, { type: 'OS', region: boxInZone('RSS') }] },
  'IMG-R4': { kind: 'vneck', colour: '#7f906b', defects: [] },
  'IMG-Q1': { kind: 'closeup', colour: '#6f8fbf', defects: [{ type: 'OS', region: SPOT }] },
  'IMG-Q2': { kind: 'closeup', colour: '#c58f6a', defects: [{ type: 'MA', region: SPOT }] },
  'IMG-Q3': { kind: 'closeup', colour: '#7aa486', defects: [{ type: 'SK', region: SPOT }] },
  'IMG-Q4': { kind: 'closeup', colour: '#d3c7b4', defects: [{ type: 'FH', region: SPOT }] },
  'IMG-Q5': { kind: 'closeup', colour: '#8a7fb0', defects: [{ type: 'BS', region: SPOT }] },
  'IMG-Q6': { kind: 'closeup', colour: '#5e6f84', defects: [{ type: 'OS', region: SPOT }] },
};

const W = 1000;
const H = 1250;
const BODY_SIDES = 'L 760 400 L 766 1205 L 234 1205 L 240 400';
const SHAPES: Record<Exclude<Kind, 'closeup'>, { body: string; sleeveL: string; sleeveR: string }> = {
  crew: {
    body: 'M 410 58 Q 500 140 590 58 L 760 128 L 962 330 L 852 442 L 760 400 L 766 1205 L 234 1205 L 240 400 L 148 442 L 38 330 L 240 128 Z',
    sleeveL: 'M 760 128 L 962 330 L 852 442 L 760 400 Z', sleeveR: 'M 240 128 L 38 330 L 148 442 L 240 400 Z',
  },
  polo: {
    body: 'M 410 58 Q 500 110 590 58 L 760 128 L 962 330 L 852 442 L 760 400 L 766 1205 L 234 1205 L 240 400 L 148 442 L 38 330 L 240 128 Z',
    sleeveL: 'M 760 128 L 962 330 L 852 442 L 760 400 Z', sleeveR: 'M 240 128 L 38 330 L 148 442 L 240 400 Z',
  },
  long: {
    body: `M 410 58 Q 500 140 590 58 L 760 128 L 985 905 L 892 935 L 760 430 ${BODY_SIDES.replace('760 400', '760 430').replace('240 400', '240 430')} L 108 935 L 15 905 L 240 128 Z`,
    sleeveL: 'M 760 128 L 985 905 L 892 935 L 760 430 Z', sleeveR: 'M 240 128 L 15 905 L 108 935 L 240 430 Z',
  },
  vneck: {
    body: 'M 410 58 L 500 235 L 590 58 L 760 128 L 962 330 L 852 442 L 760 400 L 766 1205 L 234 1205 L 240 400 L 148 442 L 38 330 L 240 128 Z',
    sleeveL: 'M 760 128 L 962 330 L 852 442 L 760 400 Z', sleeveR: 'M 240 128 L 38 330 L 148 442 L 240 400 Z',
  },
};

const px = (r: Region) => ({ x: r.x * W, y: r.y * H, w: r.w * W, h: r.h * H });

function Defect({ d, colour }: { d: Depiction; colour: string }) {
  const { x, y, w, h } = px(d.region);
  const cx = x + w / 2;
  const cy = y + h / 2;
  const vertical = h > w;
  const thread = '#f4efe6';
  switch (d.type) {
    case 'OS': // seam gap with loose thread ends
      return vertical ? (
        <g>
          <path d={`M ${cx} ${y + h * 0.1} C ${cx - w * 0.45} ${cy - h * 0.2}, ${cx - w * 0.45} ${cy + h * 0.2}, ${cx} ${y + h * 0.9} C ${cx + w * 0.4} ${cy + h * 0.2}, ${cx + w * 0.4} ${cy - h * 0.2}, ${cx} ${y + h * 0.1} Z`} fill="#0d1017" opacity="0.88" />
          <path d={`M ${cx - 4} ${y + h * 0.1} q -14 -10 -20 6 M ${cx + 3} ${y + h * 0.9} q 16 8 20 -8`} stroke={thread} strokeWidth="3" fill="none" />
        </g>
      ) : (
        <g>
          <path d={`M ${x + w * 0.1} ${cy} C ${cx - w * 0.2} ${cy - h * 0.45}, ${cx + w * 0.2} ${cy - h * 0.45}, ${x + w * 0.9} ${cy} C ${cx + w * 0.2} ${cy + h * 0.4}, ${cx - w * 0.2} ${cy + h * 0.4}, ${x + w * 0.1} ${cy} Z`} fill="#0d1017" opacity="0.88" />
          <path d={`M ${x + w * 0.1} ${cy - 3} q -10 -14 4 -20`} stroke={thread} strokeWidth="3" fill="none" />
        </g>
      );
    case 'BS': { // broken stitch: stitch line with a gap and frayed ends
      const len = vertical ? h : w;
      const dashes = Array.from({ length: 9 }, (_, i) => i).filter((i) => i < 3 || i > 5);
      return (
        <g stroke={thread} strokeWidth="4" strokeLinecap="round">
          {dashes.map((i) => {
            const t = 0.06 + (i / 9) * 0.88;
            return vertical
              ? <line key={i} x1={cx} y1={y + t * len} x2={cx} y2={y + (t + 0.06) * len} />
              : <line key={i} x1={x + t * len} y1={cy} x2={x + (t + 0.06) * len} y2={cy} />;
          })}
          <path d={vertical ? `M ${cx} ${y + 0.36 * len} q 10 6 4 16 M ${cx} ${y + 0.64 * len} q -12 -4 -6 -14` : `M ${x + 0.36 * len} ${cy} q 6 10 16 4 M ${x + 0.64 * len} ${cy} q -4 -12 -14 -6`} fill="none" strokeWidth="2.5" />
        </g>
      );
    }
    case 'SK': { // skipped stitches: regular stitches, a clear 3–5 stitch gap
      const n = 12;
      return (
        <g stroke={thread} strokeWidth="4" strokeLinecap="round">
          {Array.from({ length: n }, (_, i) => i).filter((i) => i < 4 || i > 7).map((i) => {
            const t = 0.04 + (i / n) * 0.92;
            return <line key={i} x1={x + t * w} y1={cy} x2={x + (t + 0.045) * w} y2={cy} />;
          })}
        </g>
      );
    }
    case 'PK': // puckering: gathered ripples along the hem seam
      return (
        <g fill="none" strokeLinecap="round">
          {Array.from({ length: 7 }, (_, i) => {
            const sx = x + (i / 7) * w;
            return <path key={i} d={`M ${sx} ${y + h * 0.15} q ${w / 14} ${h * 0.45} 0 ${h * 0.75}`} stroke="#000" strokeOpacity="0.28" strokeWidth="5" />;
          })}
          {Array.from({ length: 7 }, (_, i) => {
            const sx = x + (i / 7) * w + 6;
            return <path key={`h${i}`} d={`M ${sx} ${y + h * 0.15} q ${w / 14} ${h * 0.45} 0 ${h * 0.75}`} stroke="#fff" strokeOpacity="0.22" strokeWidth="3" />;
          })}
        </g>
      );
    case 'ST': // real stain: darker translucent mark
      return <ellipse cx={cx} cy={cy} rx={Math.min(w, h) * 0.22} ry={Math.min(w, h) * 0.18} fill="#4a3216" opacity="0.6" filter="url(#soft)" />;
    case 'shadow': // stain-like shadow (T01 A4, a false positive): soft, neutral, low contrast
      return <ellipse cx={cx} cy={cy} rx={w * 0.28} ry={h * 0.16} fill="#000" opacity="0.13" filter="url(#soft)" />;
    case 'FH':
      return (
        <g>
          <circle cx={cx} cy={cy} r={Math.min(w, h) * 0.32} fill="#0d1017" />
          <circle cx={cx} cy={cy} r={Math.min(w, h) * 0.38} fill="none" stroke={thread} strokeWidth="2.5" strokeDasharray="3 5" />
        </g>
      );
    case 'MA': // misalignment: rib edges offset at the junction
      return (
        <g stroke="#000" strokeOpacity="0.45" strokeWidth="7" strokeLinecap="round">
          <line x1={x + w * 0.1} y1={cy - h * 0.15} x2={cx} y2={cy - h * 0.15} />
          <line x1={cx} y1={cy + h * 0.2} x2={x + w * 0.9} y2={cy + h * 0.2} />
          <line x1={cx} y1={cy - h * 0.15} x2={cx} y2={cy + h * 0.2} stroke={colour} strokeOpacity="1" strokeWidth="3" />
        </g>
      );
    default:
      return null;
  }
}

export function hasArt(imageId: string) { return imageId in ART; }

export function GarmentArt({ imageId, className }: { imageId: string; className?: string }) {
  const uid = useId().replace(/:/g, '');
  const spec = ART[imageId];
  if (!spec) return null;
  const g = `g${uid}`;
  if (spec.kind === 'closeup') {
    return (
      <svg viewBox={`0 0 ${W} ${H}`} className={className} role="img" aria-label="Illustrated fabric close-up">
        <defs>
          <pattern id={`k${uid}`} width="18" height="18" patternUnits="userSpaceOnUse">
            <path d="M0 9 q4.5 -6 9 0 t9 0" fill="none" stroke="#000" strokeOpacity="0.12" strokeWidth="2" />
          </pattern>
          <filter id="soft"><feGaussianBlur stdDeviation="6" /></filter>
        </defs>
        <rect width={W} height={H} fill={spec.colour} />
        <rect width={W} height={H} fill={`url(#k${uid})`} />
        <rect x={W * 0.5 - 6} width="12" height={H} fill="#000" opacity="0.1" />
        <line x1={W * 0.5 - 30} y1="0" x2={W * 0.5 - 30} y2={H} stroke="#f4efe6" strokeWidth="4" strokeDasharray="22 14" opacity="0.8" />
        {spec.defects.map((d, i) => <Defect key={i} d={d} colour={spec.colour} />)}
      </svg>
    );
  }
  const s = SHAPES[spec.kind];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} role="img" aria-label="Illustrated garment (temporary)">
      <defs>
        <linearGradient id={g} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={spec.colour} stopOpacity="1" />
          <stop offset="1" stopColor={spec.colour} stopOpacity="0.82" />
        </linearGradient>
        <pattern id={`k${uid}`} width="10" height="10" patternUnits="userSpaceOnUse">
          <circle cx="5" cy="5" r="1" fill="#000" opacity="0.07" />
        </pattern>
        <filter id="soft"><feGaussianBlur stdDeviation="9" /></filter>
        <filter id={`sh${uid}`} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="18" /></filter>
      </defs>
      <ellipse cx="500" cy="1222" rx="330" ry="22" fill="#000" opacity="0.35" filter={`url(#sh${uid})`} />
      <path d={s.body} fill={`url(#${g})`} />
      <path d={s.body} fill={`url(#k${uid})`} />
      {spec.shadeSleeve && <path d={spec.shadeSleeve === 'L' ? s.sleeveL : s.sleeveR} fill="#3a2a10" opacity="0.32" />}
      {/* folds */}
      <path d="M 420 300 C 440 600, 400 900, 430 1180" stroke="#fff" strokeOpacity="0.07" strokeWidth="26" fill="none" />
      <path d="M 610 260 C 590 560, 640 860, 600 1180" stroke="#000" strokeOpacity="0.08" strokeWidth="30" fill="none" />
      {/* neck */}
      {spec.kind === 'crew' && <path d="M 410 58 Q 500 140 590 58" stroke="#000" strokeOpacity="0.22" strokeWidth="22" fill="none" />}
      {spec.kind === 'long' && <path d="M 410 58 Q 500 140 590 58" stroke="#000" strokeOpacity="0.22" strokeWidth="22" fill="none" />}
      {spec.kind === 'vneck' && <path d="M 410 58 L 500 235 L 590 58" stroke="#000" strokeOpacity="0.22" strokeWidth="20" fill="none" strokeLinejoin="round" />}
      {spec.kind === 'polo' && (
        <g>
          <path d="M 410 58 L 470 150 L 500 92 L 530 150 L 590 58 Q 500 30 410 58 Z" fill={spec.colour} stroke="#000" strokeOpacity="0.25" strokeWidth="4" />
          <rect x="474" y="96" width="52" height="250" rx="6" fill="#000" opacity="0.08" />
          {[150, 215, 285].map((cy) => <circle key={cy} cx="500" cy={cy} r="9" fill="#f4efe6" opacity="0.85" />)}
        </g>
      )}
      {/* seams (dashed topstitching) */}
      <g stroke="#000" strokeOpacity="0.28" strokeWidth="3" strokeDasharray="10 8" fill="none">
        <path d="M 590 58 L 760 128 M 410 58 L 240 128" />
        <path d={spec.kind === 'long' ? 'M 760 128 L 760 430 M 240 128 L 240 430' : 'M 760 128 L 760 400 M 240 128 L 240 400'} />
        <path d="M 760 410 L 766 1190 M 240 410 L 234 1190" />
        <path d="M 236 1170 L 764 1170" />
      </g>
      <path d={s.body} fill="none" stroke="#000" strokeOpacity="0.35" strokeWidth="4" />
      {spec.defects.map((d, i) => <Defect key={i} d={d} colour={spec.colour} />)}
    </svg>
  );
}
