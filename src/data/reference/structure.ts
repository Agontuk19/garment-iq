import type {
  DefectType, Factory, GarmentStyle, GarmentZone, LineId, Operation, OperationCode, OperationRule,
  ProductionLine, Region, ZoneId,
} from '../types';

export const factory: Factory = { id: 'FAC-1', name: 'GarmentIQ Demo Factory', isSimulated: true };

export const lines: ProductionLine[] = [
  { id: 'LINE-1', name: 'Line 1', currentStyleId: 'STY-1', sortOrder: 1 },
  { id: 'LINE-2', name: 'Line 2', currentStyleId: 'STY-2', sortOrder: 2 },
  { id: 'LINE-3', name: 'Line 3', currentStyleId: 'STY-3', sortOrder: 3 },
  { id: 'LINE-4', name: 'Line 4', currentStyleId: 'STY-4', sortOrder: 4 },
];

export const styles: GarmentStyle[] = [
  { id: 'STY-1', name: 'Polo shirt', lineId: 'LINE-1', isDemoStyle: false },
  { id: 'STY-2', name: 'Long-sleeve crew-neck', lineId: 'LINE-2', isDemoStyle: false },
  { id: 'STY-3', name: 'Basic crew-neck T-shirt', lineId: 'LINE-3', isDemoStyle: true },
  { id: 'STY-4', name: 'V-neck T-shirt', lineId: 'LINE-4', isDemoStyle: false },
];

const OPERATION_DEFS: { code: OperationCode; name: string; isSewing: boolean }[] = [
  { code: 'NECK', name: 'Neck rib / collar & placket attaching', isSewing: true },
  { code: 'SHLD', name: 'Shoulder joining', isSewing: true },
  { code: 'SLV', name: 'Sleeve attaching', isSewing: true },
  { code: 'SSJ', name: 'Side-seam joining', isSewing: true },
  { code: 'HEM', name: 'Bottom hemming', isSewing: true },
  { code: 'FAB', name: 'Fabric & cutting', isSewing: false },
  { code: 'FIN', name: 'Finishing & handling', isSewing: false },
];

export const operationId = (lineId: LineId, code: OperationCode) => `OP-L${lineId.slice(-1)}-${code}`;

// [E·PD-7] FAB and FIN are attribution-only: no roster, never recommendation targets.
export const operations: Operation[] = lines.flatMap((l) =>
  OPERATION_DEFS.map((d, i) => ({
    id: operationId(l.id, d.code), lineId: l.id, code: d.code, name: d.name,
    isSewing: d.isSewing, hasRoster: d.isSewing, sequence: i + 1,
  })),
);

// Zone model (P-1). Left/right follow the WEARER's perspective [E·IG-1]:
// in a front-view image, L* zones appear on the viewer's right.
export const zones: GarmentZone[] = [
  { id: 'NECK', name: 'Neck / collar' },
  { id: 'LSH', name: 'Left shoulder' },
  { id: 'RSH', name: 'Right shoulder' },
  { id: 'LSL', name: 'Left sleeve' },
  { id: 'RSL', name: 'Right sleeve' },
  { id: 'LSS', name: 'Left side seam' },
  { id: 'RSS', name: 'Right side seam' },
  { id: 'FRB', name: 'Front body' },
  { id: 'HEM', name: 'Bottom hem' },
];

// Placeholder front-view zone template (normalised). Re-drawn per image once real images are acquired.
// Zones may touch but never overlap with positive area (DI-41).
export const FRONT_VIEW_ZONE_TEMPLATE: Record<ZoneId, Region> = {
  NECK: { x: 0.40, y: 0.02, w: 0.20, h: 0.10 },
  RSH: { x: 0.22, y: 0.06, w: 0.18, h: 0.10 }, // viewer's left
  LSH: { x: 0.60, y: 0.06, w: 0.18, h: 0.10 }, // viewer's right
  RSL: { x: 0.02, y: 0.10, w: 0.20, h: 0.30 },
  LSL: { x: 0.78, y: 0.10, w: 0.20, h: 0.30 },
  RSS: { x: 0.22, y: 0.40, w: 0.07, h: 0.48 },
  LSS: { x: 0.71, y: 0.40, w: 0.07, h: 0.48 },
  FRB: { x: 0.30, y: 0.18, w: 0.40, h: 0.68 },
  HEM: { x: 0.22, y: 0.88, w: 0.56, h: 0.10 },
};

export const defectTypes: DefectType[] = [
  { id: 'OS', name: 'Open seam', recommendedCourseId: 'C1', order: 1 },
  { id: 'BS', name: 'Broken stitch', recommendedCourseId: 'C2', order: 2 },
  { id: 'SK', name: 'Skipped stitch', recommendedCourseId: 'C2', order: 3 },
  { id: 'PK', name: 'Puckering', recommendedCourseId: 'C2', order: 4 },
  { id: 'ST', name: 'Stain', recommendedCourseId: 'C3', order: 5 },
  { id: 'FH', name: 'Fabric hole', recommendedCourseId: 'C3', order: 6 },
  { id: 'SV', name: 'Shade variation', recommendedCourseId: 'C3', order: 7 },
  { id: 'MA', name: 'Misalignment', recommendedCourseId: 'C1', order: 8 },
];

// P-4/P-5: precedence exact(type+zone) > type-only > zone-only. 12 rules per style.
const ZONE_RULES: Record<ZoneId, OperationCode> = {
  NECK: 'NECK', LSH: 'SHLD', RSH: 'SHLD', LSL: 'SLV', RSL: 'SLV', LSS: 'SSJ', RSS: 'SSJ', HEM: 'HEM', FRB: 'FIN',
};
const TYPE_RULES: Partial<Record<string, OperationCode>> = { ST: 'FIN', FH: 'FAB', SV: 'FAB' };

export const rules: OperationRule[] = styles.flatMap((s) => [
  ...(Object.keys(ZONE_RULES) as ZoneId[]).map((z) => ({ styleId: s.id, zoneId: z, operationCode: ZONE_RULES[z] })),
  ...Object.entries(TYPE_RULES).map(([t, op]) => ({ styleId: s.id, defectTypeId: t as DefectType['id'], operationCode: op! })),
]);
