// Load sequence [E·PD-4d-1]: reference + authored detailed records -> expand clean records (pure, deterministic)
// -> verified-defect projections -> frozen seed layer.
import { DEMO_CONFIG } from '../config';
import { referenceData } from '../reference';
import { boxInZone } from '../reference/images';
import { detailedRecords, type AuthoredRecord } from '../seed/inspections';
import { seedAttempts, seedEnrolments } from '../seed/academy';
import type {
  AIFinding, ActivityData, Dataset, HumanDecision, HumanFinding, Inspection, LineId, ReferenceData, SessionState, ZoneId,
} from '../types';
import { compareAIFindings, projectVerifiedDefects, seedGarmentCode, seedInspectionId } from './core';

const lineId = (n: number) => `LINE-${n}` as LineId;

function buildDetailed(ref: ReferenceData, rec: AuthoredRecord) {
  const line = ref.lines.find((l) => l.id === lineId(rec.line))!;
  const styleId = line.currentStyleId;
  const recordImage = ref.images.find((i) => i.styleId === styleId && i.roles.includes('record') && !i.isClean)!; // DI-43
  const id = seedInspectionId(rec.line, rec.offset, rec.slot);
  const inspection: Inspection = {
    id, origin: 'seed', status: 'signedOff', lineId: line.id, styleId, imageId: recordImage.id,
    inspectorId: `INS-L${rec.line}`, garmentCode: seedGarmentCode(rec.line, rec.offset, rec.slot),
    dayOffset: rec.offset, timeSlot: rec.slot, verdict: rec.verdict,
  };
  const zoneUse = new Map<ZoneId, number>();
  const nextBox = (zone: ZoneId) => {
    const k = zoneUse.get(zone) ?? 0;
    zoneUse.set(zone, k + 1);
    return boxInZone(zone, k);
  };
  const aiDrafts: { f: Omit<AIFinding, 'id' | 'label'>; dec: (typeof rec.findings)[number] }[] = [];
  const humans: HumanFinding[] = [];
  for (const f of rec.findings) {
    if (f.kind === 'A') {
      aiDrafts.push({ f: { inspectionId: id, defectTypeId: f.type, severity: f.sev, confidence: f.conf, zoneId: f.zone, region: nextBox(f.zone) }, dec: f });
    } else {
      humans.push({ id: `${id}-H${humans.length + 1}`, inspectionId: id, label: `H${humans.length + 1}`, defectTypeId: f.type, severity: f.sev, zoneId: f.zone, region: nextBox(f.zone) });
    }
  }
  aiDrafts.sort((a, b) => compareAIFindings(a.f, b.f)); // [E·PD-1]
  const ai: AIFinding[] = [];
  const decisions: HumanDecision[] = [];
  aiDrafts.forEach(({ f, dec }, i) => {
    const finding: AIFinding = { ...f, id: `${id}-A${i + 1}`, label: `A${i + 1}` };
    ai.push(finding);
    if (dec.kind !== 'A') return;
    if (dec.dec === 'C') decisions.push({ aiFindingId: finding.id, action: 'confirm' });
    else if ('reject' in dec.dec) decisions.push({ aiFindingId: finding.id, action: 'reject', reason: dec.dec.reject });
    else decisions.push({ aiFindingId: finding.id, action: 'correct', newDefectTypeId: dec.dec.correct.t, newSeverity: dec.dec.correct.s });
  });
  return { inspection, ai, decisions, humans };
}

export function buildSeed(ref: ReferenceData = referenceData, records: AuthoredRecord[] = detailedRecords): ActivityData {
  const act: ActivityData = { inspections: [], aiFindings: [], decisions: [], humanFindings: [], verifiedDefects: [], enrolments: [...seedEnrolments], attempts: [...seedAttempts] };
  for (const rec of records) {
    const b = buildDetailed(ref, rec);
    act.inspections.push(b.inspection);
    act.aiFindings.push(...b.ai);
    act.decisions.push(...b.decisions);
    act.humanFindings.push(...b.humans);
  }
  // Clean expansion [E·PD-4c/4d]: clean count per (line, day) = volume − detailed; free slots ascending.
  const { SEED_FIRST_OFFSET, SEED_LAST_OFFSET, DAILY_VOLUME_PER_LINE } = DEMO_CONFIG;
  for (const line of ref.lines) {
    const n = Number(line.id.slice(-1));
    const cleanImage = ref.images.find((i) => i.styleId === line.currentStyleId && i.isClean)!;
    for (let off = SEED_FIRST_OFFSET; off <= SEED_LAST_OFFSET; off++) {
      const used = new Set(records.filter((r) => r.line === n && r.offset === off).map((r) => r.slot));
      for (let slot = 1; slot <= DAILY_VOLUME_PER_LINE; slot++) {
        if (used.has(slot)) continue;
        act.inspections.push({
          id: seedInspectionId(n, off, slot), origin: 'seed', status: 'signedOff', lineId: line.id,
          styleId: line.currentStyleId, imageId: cleanImage.id, inspectorId: `INS-L${n}`,
          garmentCode: seedGarmentCode(n, off, slot), dayOffset: off, timeSlot: slot, verdict: 'pass',
        });
      }
    }
  }
  for (const ins of act.inspections) {
    act.verifiedDefects.push(...projectVerifiedDefects(
      ref, ins,
      act.aiFindings.filter((f) => f.inspectionId === ins.id),
      act.decisions,
      act.humanFindings.filter((h) => h.inspectionId === ins.id),
    ));
  }
  return act;
}

export const emptySession = (): SessionState => ({
  inspections: [], aiFindings: [], decisions: [], humanFindings: [], verifiedDefects: [], enrolments: [], attempts: [],
  draftId: null, counters: { inspection: 1, enrolment: 1, attempt: 1 },
});

export function createDataset(): Dataset {
  return { ref: referenceData, seed: buildSeed(), session: emptySession() };
}
