// Pure helpers: geometry, ordering, attribution, verified-defect projection, classification.
import type {
  AIFinding, Classification, DefectTypeId, HumanDecision, HumanFinding, Inspection, LineId,
  OperationCode, ReferenceData, Region, VerifiedDefect, ZoneId,
} from '../types';
import { operationId } from '../reference/structure';

// ---------- Geometry ----------
export const area = (r: Region) => Math.max(0, r.w) * Math.max(0, r.h);
export const centre = (r: Region) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
export function intersectionArea(a: Region, b: Region): number {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return w > 0 && h > 0 ? w * h : 0;
}
export function iou(a: Region, b: Region): number {
  const i = intersectionArea(a, b);
  const u = area(a) + area(b) - i;
  return u > 0 ? i / u : 0;
}
const EPS = 1e-9;
export const contains = (outer: Region, inner: Region) =>
  inner.x >= outer.x - EPS && inner.y >= outer.y - EPS &&
  inner.x + inner.w <= outer.x + outer.w + EPS && inner.y + inner.h <= outer.y + outer.h + EPS;

// ---------- Rounding (M-3): full precision, display rounding half-up to 1 decimal ----------
export const round1 = (n: number) => Math.round((n + Number.EPSILON) * 10) / 10;

// ---------- [E·PD-1] AI finding order: confidence desc, then region centre y asc, then x asc ----------
export function compareAIFindings(a: { confidence: number; region: Region }, b: { confidence: number; region: Region }): number {
  if (b.confidence !== a.confidence) return b.confidence - a.confidence;
  const ca = centre(a.region);
  const cb = centre(b.region);
  if (ca.y !== cb.y) return ca.y - cb.y;
  return ca.x - cb.x;
}

// ---------- [E·D1] Attribution: exact(type+zone) > type-only > zone-only ----------
export function resolveOperationCode(ref: ReferenceData, styleId: string, type: DefectTypeId, zone: ZoneId): OperationCode {
  const rs = ref.rules.filter((r) => r.styleId === styleId);
  const exact = rs.find((r) => r.defectTypeId === type && r.zoneId === zone);
  const typeOnly = rs.find((r) => r.defectTypeId === type && !r.zoneId);
  const zoneOnly = rs.find((r) => r.zoneId === zone && !r.defectTypeId);
  const hit = exact ?? typeOnly ?? zoneOnly;
  if (!hit) throw new Error(`No attribution rule for ${styleId}/${type}/${zone}`);
  return hit.operationCode;
}
export const attributeOperation = (ref: ReferenceData, lineId: LineId, styleId: string, type: DefectTypeId, zone: ZoneId) =>
  operationId(lineId, resolveOperationCode(ref, styleId, type, zone));

// ---------- Verified-defect projection (D2: confirmed + corrected + human-added) ----------
export function projectVerifiedDefects(
  ref: ReferenceData, inspection: Inspection, ai: AIFinding[], decisions: HumanDecision[], humans: HumanFinding[],
): VerifiedDefect[] {
  const out: VerifiedDefect[] = [];
  for (const f of ai) {
    const d = decisions.find((x) => x.aiFindingId === f.id);
    if (!d || d.action === 'reject') continue;
    const type = d.action === 'correct' ? d.newDefectTypeId ?? f.defectTypeId : f.defectTypeId;
    const severity = d.action === 'correct' ? d.newSeverity ?? f.severity : f.severity;
    out.push({
      inspectionId: inspection.id, sourceFindingId: f.id, origin: d.action === 'correct' ? 'corrected' : 'confirmed',
      defectTypeId: type, severity, zoneId: f.zoneId,
      operationId: attributeOperation(ref, inspection.lineId, inspection.styleId, type, f.zoneId),
    });
  }
  for (const h of humans) {
    out.push({
      inspectionId: inspection.id, sourceFindingId: h.id, origin: 'humanAdded', defectTypeId: h.defectTypeId,
      severity: h.severity, zoneId: h.zoneId,
      operationId: attributeOperation(ref, inspection.lineId, inspection.styleId, h.defectTypeId, h.zoneId),
    });
  }
  return out;
}

// ---------- CL-1 classification (final outcome) ----------
export function classify(aiCount: number, humanCount: number, verifiedCount: number): Classification {
  if (verifiedCount > 0) return 'defective';
  if (aiCount > 0 && humanCount === 0) return 'aiRejectedOnly';
  return 'clean';
}

// ---------- Time windows [E·D12]: rolling windows ending today (offset 0) ----------
export const inWindow = (offset: number, days: number, shift = 0) => offset <= -shift * days && offset > -(shift + 1) * days;

// ---------- IDs [E·PD-4d-3/5] ----------
const dd = (offset: number) => String(Math.abs(offset)).padStart(2, '0');
export const seedInspectionId = (line: number, offset: number, slot: number) => `INS-S-L${line}-${dd(offset)}-${slot}`;
export const seedGarmentCode = (line: number, offset: number, slot: number) => `G-L${line}-${dd(offset)}-${slot}`;
const n3 = (n: number) => String(n).padStart(3, '0');
export const sessionInspectionId = (n: number) => `INS-X-${n3(n)}`;
export const sessionGarmentCode = (n: number) => `G-X-${n3(n)}`;
