// Display model for SC-2 annotation encoding. Derived from AI layer + decision layer + human layer (L4).
import {
  allAI, allDecisions, allHuman, allVerified, type Dataset, type DefectTypeId, type Region, type RejectReason,
  type Severity, type ZoneId,
} from '../data';

export type AnnotationState = 'pending' | 'confirmed' | 'corrected' | 'rejected' | 'added';
export interface Annotation {
  id: string; label: string; kind: 'ai' | 'human'; state: AnnotationState;
  aiType?: DefectTypeId; aiSeverity?: Severity; confidence?: number;
  finalType: DefectTypeId; finalSeverity: Severity; zoneId: ZoneId; region: Region;
  reason?: RejectReason; note?: string; operationId?: string; counted: boolean;
}

export function annotationsFor(ds: Dataset, inspectionId: string): Annotation[] {
  const decisions = new Map(allDecisions(ds).map((d) => [d.aiFindingId, d]));
  const vds = new Map(allVerified(ds).filter((v) => v.inspectionId === inspectionId).map((v) => [v.sourceFindingId, v]));
  const ai: Annotation[] = allAI(ds).filter((f) => f.inspectionId === inspectionId).map((f) => {
    const d = decisions.get(f.id);
    const state: AnnotationState = !d ? 'pending' : d.action === 'confirm' ? 'confirmed' : d.action === 'reject' ? 'rejected' : 'corrected';
    return {
      id: f.id, label: f.label, kind: 'ai', state, aiType: f.defectTypeId, aiSeverity: f.severity, confidence: f.confidence,
      finalType: d?.action === 'correct' ? d.newDefectTypeId ?? f.defectTypeId : f.defectTypeId,
      finalSeverity: d?.action === 'correct' ? d.newSeverity ?? f.severity : f.severity,
      zoneId: f.zoneId, region: f.region, reason: d?.reason, operationId: vds.get(f.id)?.operationId,
      counted: state === 'confirmed' || state === 'corrected',
    };
  });
  const humans: Annotation[] = allHuman(ds).filter((h) => h.inspectionId === inspectionId).map((h) => ({
    id: h.id, label: h.label, kind: 'human', state: 'added', finalType: h.defectTypeId, finalSeverity: h.severity,
    zoneId: h.zoneId, region: h.region, note: h.note, operationId: vds.get(h.id)?.operationId, counted: true,
  }));
  return [...ai, ...humans];
}

export const STATE_META: Record<AnnotationState, { glyph: string; label: string }> = {
  pending: { glyph: 'AI', label: 'AI suggestion · not reviewed' },
  confirmed: { glyph: '✓', label: 'Confirmed' },
  corrected: { glyph: '✎', label: 'Corrected' },
  rejected: { glyph: '✕', label: 'Rejected' },
  added: { glyph: '+', label: 'Added by inspector' },
};

export const REASON_LABEL: Record<RejectReason, string> = {
  notADefect: 'Not a defect', wrongLocation: 'Wrong location', imageArtefact: 'Image artefact', duplicate: 'Duplicate', other: 'Other',
};

export const SEVERITY_META: Record<Severity, { label: string; icon: string }> = {
  critical: { label: 'Critical', icon: '▲' }, major: { label: 'Major', icon: '●' }, minor: { label: 'Minor', icon: '○' },
};
