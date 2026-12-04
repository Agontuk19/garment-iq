// Derived metrics (Phase 2A §0.2, Phase 2C §7). Everything is computed from records; nothing is stored.
import { DEMO_CONFIG } from '../config';
import type {
  AIFinding, Dataset, DefectTypeId, Enrolment, HumanFinding, Inspection, LineId, OperationCode, Recommendation, VerifiedDefect,
} from '../types';
import { inWindow } from './core';

export interface Scope { days: number; shift?: number; lineId?: LineId; defectTypeId?: DefectTypeId }

// ---------- Unified views over seed ∪ session ----------
export const allInspections = (ds: Dataset): Inspection[] => [...ds.seed.inspections, ...ds.session.inspections];
export const signedOff = (ds: Dataset) => allInspections(ds).filter((i) => i.status === 'signedOff');
export const allVerified = (ds: Dataset): VerifiedDefect[] => [...ds.seed.verifiedDefects, ...ds.session.verifiedDefects];
export const allAI = (ds: Dataset): AIFinding[] => [...ds.seed.aiFindings, ...ds.session.aiFindings];
export const allDecisions = (ds: Dataset) => [...ds.seed.decisions, ...ds.session.decisions];
export const allHuman = (ds: Dataset): HumanFinding[] => [...ds.seed.humanFindings, ...ds.session.humanFindings];
export const allEnrolments = (ds: Dataset): Enrolment[] => [...ds.seed.enrolments, ...ds.session.enrolments];
export const allAttempts = (ds: Dataset) => [...ds.seed.attempts, ...ds.session.attempts];

const opById = (ds: Dataset) => new Map(ds.ref.operations.map((o) => [o.id, o]));

export function scopedInspections(ds: Dataset, s: Scope): Inspection[] {
  return signedOff(ds).filter((i) => inWindow(i.dayOffset, s.days, s.shift ?? 0) && (!s.lineId || i.lineId === s.lineId));
}
export function scopedDefects(ds: Dataset, s: Scope): VerifiedDefect[] {
  const ids = new Set(scopedInspections(ds, s).map((i) => i.id));
  return allVerified(ds).filter((v) => ids.has(v.inspectionId) && (!s.defectTypeId || v.defectTypeId === s.defectTypeId));
}

// ---------- QI-01 KPIs ----------
export interface Kpis { inspections: number; defects: number; defectiveGarments: number; pass: number; dhu: number | null; defectRate: number | null; fpy: number | null; sessionInspections: number }
export function kpis(ds: Dataset, s: Scope): Kpis {
  const ins = scopedInspections(ds, s);
  const defects = scopedDefects(ds, s);
  const n = ins.length;
  const defective = new Set(defects.map((d) => d.inspectionId)).size;
  const pass = ins.filter((i) => i.verdict === 'pass').length;
  return {
    inspections: n, defects: defects.length, defectiveGarments: defective, pass,
    dhu: n ? (defects.length / n) * 100 : null,
    defectRate: n ? (defective / n) * 100 : null,
    fpy: n ? (pass / n) * 100 : null,
    sessionInspections: ins.filter((i) => i.origin === 'session').length,
  };
}

export function pareto(ds: Dataset, s: Scope) {
  const counts = new Map<DefectTypeId, number>();
  for (const d of scopedDefects(ds, s)) counts.set(d.defectTypeId, (counts.get(d.defectTypeId) ?? 0) + 1);
  const order = new Map(ds.ref.defectTypes.map((t) => [t.id, t.order]));
  const rows = [...counts.entries()].map(([type, count]) => ({ type, count }))
    .sort((a, b) => b.count - a.count || order.get(a.type)! - order.get(b.type)!);
  const total = rows.reduce((a, r) => a + r.count, 0);
  let run = 0;
  return rows.map((r) => ({ ...r, cumulativePct: total ? ((run += r.count) / total) * 100 : 0 }));
}

export function lineBreakdown(ds: Dataset, s: Scope) {
  return ds.ref.lines.map((l) => {
    const k = kpis(ds, { ...s, lineId: l.id });
    return { lineId: l.id, inspections: k.inspections, defects: k.defects, dhu: k.dhu };
  });
}

export function lineTopType(ds: Dataset, s: Scope, lineId: LineId): DefectTypeId | null {
  return pareto(ds, { ...s, lineId })[0]?.type ?? null;
}

export function trend(ds: Dataset, s: Scope) {
  const windows = Math.floor(s.days / 7);
  return Array.from({ length: windows }, (_, w) => {
    const k = kpis(ds, { ...s, days: 7, shift: w });
    return { window: w + 1, dhu: k.dhu, inspections: k.inspections };
  });
}

// ---------- SC-7 agreement [E·D9] ----------
export function agreement(ds: Dataset, s: Scope) {
  const ids = new Set(scopedInspections(ds, s).map((i) => i.id));
  const decisions = new Map(allDecisions(ds).map((d) => [d.aiFindingId, d]));
  const ai = allAI(ds).filter((f) => ids.has(f.inspectionId) && (!s.defectTypeId || f.defectTypeId === s.defectTypeId));
  const humans = allHuman(ds).filter((h) => ids.has(h.inspectionId) && (!s.defectTypeId || h.defectTypeId === s.defectTypeId));
  const count = (a: string) => ai.filter((f) => decisions.get(f.id)?.action === a).length;
  const confirmed = count('confirm');
  const corrected = count('correct');
  const rejected = count('reject');
  const verified = scopedDefects(ds, s).length;
  const pct = (x: number, n: number) => (n ? (x / n) * 100 : null);
  return {
    aiFindings: ai.length, confirmed, corrected, rejected, humanAdded: humans.length,
    confirmedPct: pct(confirmed, ai.length), correctedPct: pct(corrected, ai.length), rejectedPct: pct(rejected, ai.length),
    missedSharePct: pct(humans.length, verified),
    agreementRate: pct(confirmed, ai.length + humans.length),
  };
}

// ---------- Alert (P-9) ----------
export function alert(ds: Dataset, s: Scope) {
  const { ALERT_MIN_COUNT, ALERT_RATIO } = DEMO_CONFIG;
  const cur = scopedDefects(ds, { ...s, shift: 0 });
  const prev = scopedDefects(ds, { ...s, shift: 1 });
  const key = (d: VerifiedDefect) => `${ds.seed.inspections.concat(ds.session.inspections).find((i) => i.id === d.inspectionId)!.lineId}|${d.defectTypeId}`;
  const tally = (list: VerifiedDefect[]) => list.reduce((m, d) => m.set(key(d), (m.get(key(d)) ?? 0) + 1), new Map<string, number>());
  const c = tally(cur);
  const p = tally(prev);
  const hits = [...c.entries()]
    .map(([k, current]) => ({ lineId: k.split('|')[0] as LineId, defectTypeId: k.split('|')[1] as DefectTypeId, current, previous: p.get(k) ?? 0 }))
    .filter((h) => h.previous > 0 && h.current >= ALERT_MIN_COUNT && h.current >= ALERT_RATIO * h.previous)
    .map((h) => ({ ...h, ratio: h.current / h.previous, upPct: ((h.current - h.previous) / h.previous) * 100 }))
    .sort((a, b) => b.ratio - a.ratio || b.current - a.current || a.lineId.localeCompare(b.lineId));
  return hits[0] ?? null;
}

// ---------- QI-02 investigation ----------
export function lineBreakdownForType(ds: Dataset, days: number, type: DefectTypeId) {
  const ds0 = scopedDefects(ds, { days, defectTypeId: type });
  const lineOf = new Map(allInspections(ds).map((i) => [i.id, i.lineId]));
  const total = ds0.length;
  return ds.ref.lines.map((l) => {
    const count = ds0.filter((d) => lineOf.get(d.inspectionId) === l.id).length;
    return { lineId: l.id, count, sharePct: total ? (count / total) * 100 : 0 };
  });
}

export function operationBreakdown(ds: Dataset, s: Scope & { defectTypeId: DefectTypeId }) {
  const defects = scopedDefects(ds, s);
  const ops = opById(ds);
  const key = (d: VerifiedDefect) => (s.lineId ? d.operationId : ops.get(d.operationId)!.code);
  const counts = new Map<string, number>();
  for (const d of defects) counts.set(key(d), (counts.get(key(d)) ?? 0) + 1);
  const seqOf = (k: string) => (s.lineId ? ops.get(k)!.sequence : ds.ref.operations.find((o) => o.code === k)!.sequence);
  const rows = [...counts.entries()].map(([k, count]) => ({ key: k, count, sharePct: (count / defects.length) * 100 }))
    .sort((a, b) => b.count - a.count || seqOf(a.key) - seqOf(b.key));
  return { rows, largest: rows[0] ?? null, total: defects.length };
}

export function evidence(ds: Dataset, s: Scope & { defectTypeId: DefectTypeId; operationId?: string; operationCode?: OperationCode }) {
  const ops = opById(ds);
  const defects = scopedDefects(ds, s).filter((d) =>
    (!s.operationId || d.operationId === s.operationId) && (!s.operationCode || ops.get(d.operationId)!.code === s.operationCode));
  const ids = new Set(defects.map((d) => d.inspectionId));
  const rows = signedOff(ds).filter((i) => ids.has(i.id)).sort(byNewest);
  return { inspections: rows, defectCount: defects.length };
}

export function byNewest(a: Inspection, b: Inspection): number {
  if (a.dayOffset !== b.dayOffset) return b.dayOffset - a.dayOffset;
  const ta = a.signedOffAt ?? DEMO_CONFIG.TIME_SLOTS[(a.timeSlot ?? 1) - 1];
  const tb = b.signedOffAt ?? DEMO_CONFIG.TIME_SLOTS[(b.timeSlot ?? 1) - 1];
  return tb.localeCompare(ta);
}

export function recentForInspector(ds: Dataset, inspectorId: string) {
  return signedOff(ds).filter((i) => i.inspectorId === inspectorId).sort(byNewest).slice(0, DEMO_CONFIG.RECENT_LIMIT);
}

// ---------- Recommendations [E·PD-2] ----------
export function recommendationBasis(ds: Dataset, rec: Recommendation) {
  const days = DEMO_CONFIG.REC_WINDOW_DAYS;
  const ins = new Map(signedOff(ds).map((i) => [i.id, i]));
  const matching = allVerified(ds).filter((v) => v.defectTypeId === rec.defectTypeId && v.operationId === rec.operationId);
  const n0 = matching.filter((v) => { const o = ins.get(v.inspectionId)!.dayOffset; return o <= rec.raisedOnOffset && o > rec.raisedOnOffset - days; }).length;
  const n = matching.filter((v) => inWindow(ins.get(v.inspectionId)!.dayOffset, days)).length;
  return { historical: n0, current: n };
}

export type EnrolmentStatus = 'assigned' | 'inProgress' | 'completed';
export function enrolmentStatus(ds: Dataset, e: Enrolment): EnrolmentStatus {
  if (allAttempts(ds).some((a) => a.enrolmentId === e.id && a.passed)) return 'completed';
  return e.openedOffset !== undefined ? 'inProgress' : 'assigned';
}

export const rosterFor = (ds: Dataset, operationId: string) =>
  ds.ref.roster.filter((m) => m.operationId === operationId).map((m) => m.personId);

export type RecommendationStatus = 'open' | 'partiallyAssigned' | 'assigned' | 'completed';
export function recommendationStatus(ds: Dataset, rec: Recommendation): RecommendationStatus {
  const roster = rosterFor(ds, rec.operationId);
  const linked = allEnrolments(ds).filter((e) => e.recommendationId === rec.id && roster.includes(e.learnerId));
  const a = new Set(linked.map((e) => e.learnerId)).size;
  const c = new Set(linked.filter((e) => enrolmentStatus(ds, e) === 'completed').map((e) => e.learnerId)).size;
  if (a === 0) return 'open';
  if (a < roster.length) return 'partiallyAssigned';
  return c === roster.length ? 'completed' : 'assigned';
}

// G-1 fallback (top line, then its top operation; ties: lower line number, earlier operation) + PD-7 (rostered ops only).
export function scopeRecommendation(ds: Dataset, s: { days: number; defectTypeId: DefectTypeId; lineId?: LineId; operationId?: string }) {
  let lineId = s.lineId;
  if (!lineId) {
    const lines = lineBreakdownForType(ds, s.days, s.defectTypeId).filter((l) => l.count > 0)
      .sort((a, b) => b.count - a.count || a.lineId.localeCompare(b.lineId));
    lineId = lines[0]?.lineId;
  }
  if (!lineId) return null;
  const opId = s.operationId ?? operationBreakdown(ds, { days: s.days, lineId, defectTypeId: s.defectTypeId }).largest?.key;
  const op = ds.ref.operations.find((o) => o.id === opId);
  if (!op || !op.hasRoster) return null;
  return ds.ref.recommendations.find((r) => r.operationId === op.id && r.defectTypeId === s.defectTypeId) ?? null;
}

// ---------- Admin (QI-01 Admin mode) — PD-8 event-date semantics, PD-11 factory learners only ----------
const isFactoryLearner = (ds: Dataset, personId: string) => !!ds.ref.people.find((p) => p.id === personId)?.factoryId;
const firstPass = (ds: Dataset, e: Enrolment) =>
  allAttempts(ds).filter((a) => a.enrolmentId === e.id && a.passed).sort((a, b) => a.submittedOffset - b.submittedOffset)[0];

export function adminTraining(ds: Dataset, days: number) {
  const enr = allEnrolments(ds).filter((e) => isFactoryLearner(ds, e.learnerId));
  const assignedInPeriod = enr.filter((e) => e.source === 'assigned' && inWindow(e.assignedOffset, days));
  const completedInPeriod = enr.filter((e) => { const f = firstPass(ds, e); return f && inWindow(f.submittedOffset, days); });
  const factoryEnrIds = new Set(enr.map((e) => e.id));
  const passedAttempts = allAttempts(ds).filter((a) => a.passed && factoryEnrIds.has(a.enrolmentId) && inWindow(a.submittedOffset, days));
  const cohortCompleted = assignedInPeriod.filter((e) => enrolmentStatus(ds, e) === 'completed').length;
  const courseMin = new Map(ds.ref.courses.map((c) => [c.id, c.durationMin]));
  const upskilled = new Set(passedAttempts.map((a) => enr.find((e) => e.id === a.enrolmentId)!.learnerId)
    .filter((id) => ds.ref.people.find((p) => p.id === id)?.kind === 'operator'));
  return {
    learnersAssigned: new Set(assignedInPeriod.map((e) => e.learnerId)).size,
    coursesCompleted: completedInPeriod.length,
    assessmentsPassed: passedAttempts.length,
    completionRate: assignedInPeriod.length ? (cohortCompleted / assignedInPeriod.length) * 100 : null,
    workersUpskilled: upskilled.size,
    trainingHours: completedInPeriod.reduce((h, e) => h + courseMin.get(e.courseId)! / 60, 0),
  };
}

// ---------- TRN-01 counters (P-19, G-3: factory-assigned enrolments only) ----------
export function trainerCounters(ds: Dataset) {
  const enr = allEnrolments(ds).filter((e) => e.source === 'assigned' && isFactoryLearner(ds, e.learnerId));
  const status = (e: Enrolment) => enrolmentStatus(ds, e);
  return {
    openRecommendations: ds.ref.recommendations.filter((r) => recommendationStatus(ds, r) === 'open').length,
    activeAssignments: enr.filter((e) => status(e) !== 'completed').length,
    learnersInProgress: enr.filter((e) => status(e) === 'inProgress').length,
    completedInPeriod: enr.filter((e) => { const f = firstPass(ds, e); return f && inWindow(f.submittedOffset, 28); }).length,
  };
}

export function courseProgressPct(ds: Dataset, e: Enrolment): number {
  if (enrolmentStatus(ds, e) === 'completed') return 100;
  const cards = ds.ref.lessonCards.filter((c) => c.courseId === e.courseId).length;
  return Math.round((e.cardsCompleted / (cards + 1)) * 100);
}
