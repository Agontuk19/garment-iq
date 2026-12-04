// Session actions (memory only [E·D13]). Each returns a new Dataset; the seed layer is never modified.
import { DEMO_CONFIG } from '../config';
import { referenceData } from '../reference';
import type {
  AIFinding, AttemptAnswer, Dataset, DefectTypeId, GarmentImage, HumanDecision, HumanFinding, Inspection, LineId,
  Region, SessionState, Severity, Verdict, ZoneId,
} from '../types';
import {
  area, centre, compareAIFindings, contains, iou, projectVerifiedDefects, sessionGarmentCode, sessionInspectionId,
} from './core';
import { emptySession } from './load';
import { allEnrolments, rosterFor } from './selectors';

const withSession = (ds: Dataset, session: SessionState): Dataset => ({ ...ds, session });
const clone = (s: SessionState): SessionState => ({
  ...s, inspections: [...s.inspections], aiFindings: [...s.aiFindings], decisions: [...s.decisions],
  humanFindings: [...s.humanFindings], verifiedDefects: [...s.verifiedDefects], enrolments: [...s.enrolments],
  attempts: [...s.attempts], counters: { ...s.counters },
});
export const draftOf = (ds: Dataset) => ds.session.inspections.find((i) => i.id === ds.session.draftId) ?? null;

// ---------- INS-02 ----------
export function startInspection(ds: Dataset, p: { lineId: LineId; styleId: string; imageId: string; inspectorId: string }): Dataset {
  if (ds.session.draftId) throw new Error('A draft already exists (one draft at a time)');
  const s = clone(ds.session);
  const n = s.counters.inspection++;
  const draft: Inspection = {
    id: sessionInspectionId(n), origin: 'session', status: 'draftAnalysing', lineId: p.lineId, styleId: p.styleId,
    imageId: p.imageId, inspectorId: p.inspectorId, garmentCode: sessionGarmentCode(n), dayOffset: 0, // [E·PD-4d-5 B2]
  };
  s.inspections.push(draft);
  s.draftId = draft.id;
  return withSession(ds, s);
}

/** Simulated analysis result: copies the image's pre-authored predictions, labelled per [E·PD-1]. */
export function completeAnalysis(ds: Dataset): Dataset {
  const draft = draftOf(ds);
  if (!draft || draft.status !== 'draftAnalysing') throw new Error('No draft in analysis');
  const s = clone(ds.session);
  const preds = ds.ref.predictions.filter((p) => p.imageId === draft.imageId).slice().sort(compareAIFindings);
  preds.forEach((p, i) => s.aiFindings.push({
    id: `${draft.id}-A${i + 1}`, inspectionId: draft.id, label: `A${i + 1}`, defectTypeId: p.defectTypeId,
    severity: p.severity, confidence: p.confidence, zoneId: p.zoneId, region: p.region, sourcePredictionId: p.id,
  }));
  s.inspections = s.inspections.map((i) => (i.id === draft.id ? { ...i, status: 'draftReview' } : i));
  return withSession(ds, s);
}

export function cancelAnalysis(ds: Dataset): Dataset {
  return discardDraft(ds);
}

export function decide(ds: Dataset, decision: HumanDecision): Dataset {
  const draft = draftOf(ds);
  const f = ds.session.aiFindings.find((x) => x.id === decision.aiFindingId);
  if (!draft || draft.status !== 'draftReview' || !f || f.inspectionId !== draft.id) throw new Error('Finding not in current draft');
  if (decision.action === 'correct') {
    const changed = (decision.newDefectTypeId && decision.newDefectTypeId !== f.defectTypeId) ||
      (decision.newSeverity && decision.newSeverity !== f.severity);
    if (!changed) throw new Error('Correction must change type or severity (use confirm)');
  }
  const s = clone(ds.session);
  s.decisions = s.decisions.filter((d) => d.aiFindingId !== decision.aiFindingId).concat(decision);
  return withSession(ds, s);
}

export function clearDecision(ds: Dataset, aiFindingId: string): Dataset {
  const s = clone(ds.session);
  s.decisions = s.decisions.filter((d) => d.aiFindingId !== aiFindingId);
  return withSession(ds, s);
}

export type AddResult =
  | { status: 'added'; dataset: Dataset; finding: HumanFinding; advisory?: { overlapsRejected: string } }
  | { status: 'tooSmall' }
  | { status: 'blockedDuplicate'; existingLabel: string };

/** Add a missed defect with the D3 duplicate rule [E·D5]. */
export function addHumanFinding(ds: Dataset, p: { defectTypeId: DefectTypeId; severity: Severity; zoneId: ZoneId; region: Region; note?: string }): AddResult {
  const draft = draftOf(ds);
  if (!draft || draft.status !== 'draftReview') throw new Error('No draft in review');
  if (p.region.w < DEMO_CONFIG.DRAW_MIN || p.region.h < DEMO_CONFIG.DRAW_MIN) return { status: 'tooSmall' };
  const check = duplicateCheck(ds, draft.id, p.defectTypeId, p.region);
  if (check.duplicate) return { status: 'blockedDuplicate', existingLabel: check.duplicate };
  const rejectedOverlap = check.overlapsRejected;
  const humans = ds.session.humanFindings.filter((h) => h.inspectionId === draft.id);
  const s = clone(ds.session);
  const finding: HumanFinding = {
    id: `${draft.id}-H${humans.length + 1}`, inspectionId: draft.id, label: `H${humans.length + 1}`,
    defectTypeId: p.defectTypeId, severity: p.severity, zoneId: p.zoneId, region: p.region, note: p.note,
  };
  s.humanFindings.push(finding);
  return { status: 'added', dataset: withSession(ds, s), finding, advisory: rejectedOverlap ? { overlapsRejected: rejectedOverlap } : undefined };
}

/** D3 duplicate rule: same final type, non-rejected, IoU ≥ 0.5 blocks; overlap with a rejected AI finding is advisory. */
export function duplicateCheck(ds: Dataset, inspectionId: string, type: DefectTypeId, region: Region, excludeId?: string) {
  const decisions = new Map(ds.session.decisions.map((d) => [d.aiFindingId, d]));
  const ai = ds.session.aiFindings.filter((f) => f.inspectionId === inspectionId);
  const humans = ds.session.humanFindings.filter((h) => h.inspectionId === inspectionId && h.id !== excludeId);
  const finalType = (f: AIFinding) => { const d = decisions.get(f.id); return d?.action === 'correct' ? d.newDefectTypeId ?? f.defectTypeId : f.defectTypeId; };
  const live = [
    ...ai.filter((f) => decisions.get(f.id)?.action !== 'reject').map((f) => ({ label: f.label, type: finalType(f), region: f.region })),
    ...humans.map((h) => ({ label: h.label, type: h.defectTypeId, region: h.region })),
  ];
  const dup = live.find((x) => x.type === type && iou(x.region, region) >= DEMO_CONFIG.DUP_IOU);
  const rej = ai.find((f) => decisions.get(f.id)?.action === 'reject' && iou(f.region, region) > 0);
  return { duplicate: dup?.label ?? null, overlapsRejected: rej?.label ?? null };
}

export type UpdateResult = { status: 'updated'; dataset: Dataset } | { status: 'tooSmall' } | { status: 'blockedDuplicate'; existingLabel: string };
export function updateHumanFinding(ds: Dataset, id: string, p: { defectTypeId: DefectTypeId; severity: Severity; zoneId: ZoneId; region: Region; note?: string }): UpdateResult {
  const h = ds.session.humanFindings.find((x) => x.id === id);
  if (!h || h.inspectionId !== ds.session.draftId) throw new Error('Not an editable finding');
  if (p.region.w < DEMO_CONFIG.DRAW_MIN || p.region.h < DEMO_CONFIG.DRAW_MIN) return { status: 'tooSmall' };
  const check = duplicateCheck(ds, h.inspectionId, p.defectTypeId, p.region, id);
  if (check.duplicate) return { status: 'blockedDuplicate', existingLabel: check.duplicate };
  const s = clone(ds.session);
  s.humanFindings = s.humanFindings.map((x) => (x.id === id ? { ...x, ...p } : x));
  return { status: 'updated', dataset: withSession(ds, s) };
}

export function removeHumanFinding(ds: Dataset, id: string): Dataset {
  const s = clone(ds.session);
  s.humanFindings = s.humanFindings.filter((h) => h.id !== id);
  return withSession(ds, s);
}

export const unreviewedCount = (ds: Dataset) => {
  const d = draftOf(ds);
  if (!d) return 0;
  const decided = new Set(ds.session.decisions.map((x) => x.aiFindingId));
  return ds.session.aiFindings.filter((f) => f.inspectionId === d.id && !decided.has(f.id)).length;
};

/** Sign-off [E V-3, V-4, V-5]: all AI findings reviewed, human-chosen verdict, record locked, VD materialised. */
export function signOff(ds: Dataset, verdict: Verdict, signedOffAt: string): Dataset {
  const draft = draftOf(ds);
  if (!draft || draft.status !== 'draftReview') throw new Error('No draft in review');
  if (unreviewedCount(ds) > 0) throw new Error('All AI findings must be reviewed before sign-off');
  const s = clone(ds.session);
  const signed: Inspection = { ...draft, status: 'signedOff', verdict, signedOffAt, dayOffset: 0 };
  s.inspections = s.inspections.map((i) => (i.id === draft.id ? signed : i));
  s.verifiedDefects.push(...projectVerifiedDefects(
    ds.ref, signed, s.aiFindings.filter((f) => f.inspectionId === draft.id), s.decisions,
    s.humanFindings.filter((h) => h.inspectionId === draft.id),
  ));
  s.draftId = null;
  return withSession(ds, s);
}

export function discardDraft(ds: Dataset): Dataset {
  const id = ds.session.draftId;
  if (!id) return ds;
  const s = clone(ds.session);
  const aiIds = new Set(s.aiFindings.filter((f) => f.inspectionId === id).map((f) => f.id));
  s.inspections = s.inspections.filter((i) => i.id !== id);
  s.aiFindings = s.aiFindings.filter((f) => f.inspectionId !== id);
  s.decisions = s.decisions.filter((d) => !aiIds.has(d.aiFindingId));
  s.humanFindings = s.humanFindings.filter((h) => h.inspectionId !== id);
  s.draftId = null;
  return withSession(ds, s);
}

// ---------- Academy ----------
/** SC-9: course locked to the recommendation's course (G-2), roster members only (DI-26), one enrolment per learner+course (DI-27). */
export function assignCourse(ds: Dataset, p: { recommendationId?: string; courseId: string; learnerIds: string[]; assignedById: string; dueOffset?: number }) {
  const rec = p.recommendationId ? ds.ref.recommendations.find((r) => r.id === p.recommendationId) : undefined;
  if (rec && rec.courseId !== p.courseId) throw new Error('Course is locked to the recommended course');
  const roster = rec ? rosterFor(ds, rec.operationId) : null;
  const existing = allEnrolments(ds);
  const s = clone(ds.session);
  const created: string[] = [];
  const skipped: string[] = [];
  for (const learnerId of p.learnerIds) {
    if ((roster && !roster.includes(learnerId)) || existing.some((e) => e.learnerId === learnerId && e.courseId === p.courseId)) {
      skipped.push(learnerId);
      continue;
    }
    const id = `ENR-X-${String(s.counters.enrolment++).padStart(3, '0')}`;
    s.enrolments.push({ id, origin: 'session', learnerId, courseId: p.courseId, source: 'assigned', recommendationId: rec?.id, assignedById: p.assignedById, assignedOffset: 0, dueOffset: p.dueOffset, cardsCompleted: 0 });
    created.push(id);
  }
  return { dataset: withSession(ds, s), created, skipped };
}

export function selfEnrol(ds: Dataset, learnerId: string, courseId: string): Dataset {
  if (allEnrolments(ds).some((e) => e.learnerId === learnerId && e.courseId === courseId)) return ds;
  const s = clone(ds.session);
  s.enrolments.push({ id: `ENR-X-${String(s.counters.enrolment++).padStart(3, '0')}`, origin: 'session', learnerId, courseId, source: 'self', assignedOffset: 0, openedOffset: 0, cardsCompleted: 0 });
  return withSession(ds, s);
}

function updateEnrolment(ds: Dataset, id: string, patch: (e: SessionState['enrolments'][number]) => SessionState['enrolments'][number]): Dataset {
  const s = clone(ds.session);
  const idx = s.enrolments.findIndex((e) => e.id === id);
  if (idx < 0) throw new Error('Only session enrolments can change');
  s.enrolments[idx] = patch(s.enrolments[idx]);
  return withSession(ds, s);
}
export const openCourse = (ds: Dataset, enrolmentId: string) =>
  updateEnrolment(ds, enrolmentId, (e) => ({ ...e, openedOffset: e.openedOffset ?? 0 }));
export const completeCard = (ds: Dataset, enrolmentId: string, seq: number) =>
  updateEnrolment(ds, enrolmentId, (e) => ({ ...e, cardsCompleted: Math.max(e.cardsCompleted, seq) }));

// Spot-the-defect evaluation [E·D7].
export type SpotResult = 'correct' | 'incorrect' | 'tooLarge';
export function evaluateSpot(selection: Region, target: Region, img: Pick<GarmentImage, 'widthPx' | 'heightPx'>): SpotResult {
  const { SPOT_TOLERANCE, SIZE_CAP_MULT, TAP_SQUARE_W } = DEMO_CONFIG;
  const px = (r: Region) => area(r) * img.widthPx * img.heightPx;
  const tapArea = (TAP_SQUARE_W * img.widthPx) ** 2;
  if (px(selection) > Math.max(SIZE_CAP_MULT * px(target), tapArea)) return 'tooLarge';
  const expanded: Region = { x: target.x - SPOT_TOLERANCE, y: target.y - SPOT_TOLERANCE, w: target.w + 2 * SPOT_TOLERANCE, h: target.h + 2 * SPOT_TOLERANCE };
  const c = centre(selection);
  return contains(expanded, { x: c.x, y: c.y, w: 0, h: 0 }) ? 'correct' : 'incorrect';
}
export function tapSelection(point: { x: number; y: number }, img: Pick<GarmentImage, 'widthPx' | 'heightPx'>): Region {
  const w = DEMO_CONFIG.TAP_SQUARE_W;
  const h = (w * img.widthPx) / img.heightPx;
  return { x: point.x - w / 2, y: point.y - h / 2, w, h };
}

export type SubmittedAnswer = { questionSeq: number; optionIndex?: number; selection?: Region };
export function submitAttempt(ds: Dataset, enrolmentId: string, submitted: SubmittedAnswer[]): Dataset {
  const enr = ds.session.enrolments.find((e) => e.id === enrolmentId);
  if (!enr) throw new Error('Only session enrolments can submit attempts');
  const qs = ds.ref.questions.filter((q) => q.courseId === enr.courseId);
  const answers: AttemptAnswer[] = qs.map((q) => {
    const a = submitted.find((x) => x.questionSeq === q.seq);
    let correct = false;
    if (q.kind === 'mcq') correct = a?.optionIndex === q.correctIndex;
    else if (a?.selection && q.targetRegion) {
      const img = ds.ref.images.find((i) => i.id === q.imageId)!;
      correct = evaluateSpot(a.selection, q.targetRegion, img) === 'correct';
    }
    return { questionSeq: q.seq, optionIndex: a?.optionIndex, selection: a?.selection, correct };
  });
  const correctCount = answers.filter((a) => a.correct).length;
  const s = clone(ds.session);
  const attemptNo = s.attempts.filter((a) => a.enrolmentId === enrolmentId).length + 1;
  s.attempts.push({
    id: `ATT-X-${String(s.counters.attempt++).padStart(3, '0')}`, enrolmentId, attemptNo, answers, correctCount,
    total: answers.length, passed: correctCount >= Math.ceil(DEMO_CONFIG.PASS_MARK * answers.length), submittedOffset: 0,
  });
  return withSession(ds, s);
}

// ---------- Reset [E·D13, PD-12]: session cleared; seed and reference untouched ----------
export const resetDemo = (ds: Dataset): Dataset => ({ ...ds, ref: referenceData, session: emptySession() });
