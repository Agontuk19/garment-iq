import type { GarmentImage, ImagePrediction, Region, ZoneId } from '../types';
import { FRONT_VIEW_ZONE_TEMPLATE } from './structure';

// Default finding box inside a zone (placeholder until regions are drawn on real images).
export function boxInZone(zone: ZoneId, slot = 0): Region {
  const z = FRONT_VIEW_ZONE_TEMPLATE[zone];
  const w = z.w * 0.5;
  const h = z.h * 0.3;
  const yShift = Math.min(slot, 2) * h * 0.9; // separates multiple boxes in one zone
  return { x: z.x + z.w * 0.25, y: z.y + z.h * 0.1 + yShift, w, h };
}

const zoneRegions = (Object.keys(FRONT_VIEW_ZONE_TEMPLATE) as ZoneId[]).map((zoneId) => ({
  zoneId, region: FRONT_VIEW_ZONE_TEMPLATE[zoneId],
}));

type ImgDef = Omit<GarmentImage, 'src' | 'widthPx' | 'heightPx' | 'zoneRegions' | 'sourceUrl' | 'licence'> & { fullGarment: boolean };

const defs: ImgDef[] = [
  // STY-3 demo style gallery (P-6)
  { id: 'IMG-T01', styleId: 'STY-3', garmentCode: 'G-T01', roles: ['gallery'], galleryPosition: 1, isClean: false, guaranteedAccuracy: true, fullGarment: true },
  { id: 'IMG-T02', styleId: 'STY-3', garmentCode: 'G-T02', roles: ['gallery'], galleryPosition: 2, isClean: false, guaranteedAccuracy: true, fullGarment: true },
  { id: 'IMG-T03', styleId: 'STY-3', garmentCode: 'G-T03', roles: ['gallery', 'record'], galleryPosition: 3, isClean: true, guaranteedAccuracy: false, fullGarment: true },
  { id: 'IMG-T04', styleId: 'STY-3', garmentCode: 'G-T04', roles: ['gallery'], galleryPosition: 4, isClean: false, guaranteedAccuracy: true, fullGarment: true },
  // Other styles: one with a finding, one clean
  { id: 'IMG-P01', styleId: 'STY-1', garmentCode: 'G-P01', roles: ['gallery'], galleryPosition: 1, isClean: false, guaranteedAccuracy: true, fullGarment: true },
  { id: 'IMG-P02', styleId: 'STY-1', garmentCode: 'G-P02', roles: ['gallery', 'record'], galleryPosition: 2, isClean: true, guaranteedAccuracy: false, fullGarment: true },
  { id: 'IMG-K01', styleId: 'STY-2', garmentCode: 'G-K01', roles: ['gallery'], galleryPosition: 1, isClean: false, guaranteedAccuracy: true, fullGarment: true },
  { id: 'IMG-K02', styleId: 'STY-2', garmentCode: 'G-K02', roles: ['gallery', 'record'], galleryPosition: 2, isClean: true, guaranteedAccuracy: false, fullGarment: true },
  { id: 'IMG-V01', styleId: 'STY-4', garmentCode: 'G-V01', roles: ['gallery'], galleryPosition: 1, isClean: false, guaranteedAccuracy: true, fullGarment: true },
  { id: 'IMG-V02', styleId: 'STY-4', garmentCode: 'G-V02', roles: ['gallery', 'record'], galleryPosition: 2, isClean: true, guaranteedAccuracy: false, fullGarment: true },
  // Record-only images [E·PD-6]: R3 guaranteed (open seams on both side seams), others illustrative
  { id: 'IMG-R1', styleId: 'STY-1', garmentCode: 'G-R1', roles: ['record'], isClean: false, guaranteedAccuracy: false, fullGarment: true },
  { id: 'IMG-R2', styleId: 'STY-2', garmentCode: 'G-R2', roles: ['record'], isClean: false, guaranteedAccuracy: false, fullGarment: true },
  { id: 'IMG-R3', styleId: 'STY-3', garmentCode: 'G-R3', roles: ['record'], isClean: false, guaranteedAccuracy: true, fullGarment: true },
  { id: 'IMG-R4', styleId: 'STY-4', garmentCode: 'G-R4', roles: ['record'], isClean: false, guaranteedAccuracy: false, fullGarment: true },
  // Academy close-ups (IG-3/IG-6 defaults, AC-1 codes)
  ...[1, 2, 3, 4, 5, 6].map((n): ImgDef => ({
    id: `IMG-Q${n}`, garmentCode: `G-Q${n}`, roles: ['academy'], isClean: false, guaranteedAccuracy: true, fullGarment: false,
  })),
];

// Images are not yet acquired: src points at a placeholder, provenance fields are empty (DI-7 reports a warning).
export const images: GarmentImage[] = defs.map(({ fullGarment, ...d }) => ({
  ...d,
  src: `${import.meta.env.BASE_URL}images/${d.id}.svg`,
  widthPx: 1600,
  heightPx: 2000,
  zoneRegions: fullGarment ? zoneRegions : [],
  sourceUrl: '',
  licence: '',
}));

const p = (
  imageId: string, n: number, defectTypeId: ImagePrediction['defectTypeId'], severity: ImagePrediction['severity'],
  confidence: number, zoneId: ZoneId,
): ImagePrediction => ({ id: `PRED-${imageId.slice(4)}-${n}`, imageId, defectTypeId, severity, confidence, zoneId, region: boxInZone(zoneId) });

// Pre-authored simulated-AI output for gallery images [E·DR-2].
// IMG-T01 values per R-3 (amended) / PD-1 / P-24. Others per IG-2 defaults.
export const predictions: ImagePrediction[] = [
  p('IMG-T01', 1, 'BS', 'major', 0.93, 'LSH'),
  p('IMG-T01', 2, 'OS', 'major', 0.88, 'LSS'),
  p('IMG-T01', 3, 'PK', 'major', 0.72, 'HEM'),
  p('IMG-T01', 4, 'ST', 'minor', 0.41, 'FRB'),
  p('IMG-T02', 1, 'SK', 'major', 0.86, 'HEM'),
  p('IMG-T02', 2, 'ST', 'minor', 0.55, 'FRB'),
  p('IMG-T04', 1, 'FH', 'critical', 0.91, 'FRB'),
  p('IMG-P01', 1, 'BS', 'major', 0.84, 'NECK'),
  p('IMG-K01', 1, 'SV', 'minor', 0.68, 'LSL'),
  p('IMG-V01', 1, 'MA', 'major', 0.77, 'NECK'),
];
