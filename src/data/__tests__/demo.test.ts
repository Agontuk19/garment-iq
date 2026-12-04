// Reproduces the deterministic five-minute demo (DS-1 … DS-11) and the Phase 2C §6.3 figures.
import {
  addHumanFinding, adminTraining, agreement, alert, assignCourse, completeAnalysis, completeCard, createDataset,
  decide, DEMO_WORKER_ID, enrolmentStatus, evidence, kpis, lineBreakdown, lineBreakdownForType, openCourse,
  operationBreakdown, pareto, recentForInspector, recommendationBasis, recommendationStatus, round1, rosterFor,
  scopeRecommendation, signOff, startInspection, submitAttempt, trainerCounters, type Dataset,
} from '..';
import { boxInZone } from '../reference/images';

const D28 = { days: 28 };
const rec = (ds: Dataset, id: string) => ds.ref.recommendations.find((r) => r.id === id)!;
const r1 = (n: number | null) => (n === null ? null : round1(n));

function runJ1(ds: Dataset): Dataset {
  ds = startInspection(ds, { lineId: 'LINE-3', styleId: 'STY-3', imageId: 'IMG-T01', inspectorId: 'INS-L3' });
  ds = completeAnalysis(ds);
  const ai = ds.session.aiFindings;
  ds = decide(ds, { aiFindingId: ai[0].id, action: 'confirm' });
  ds = decide(ds, { aiFindingId: ai[1].id, action: 'confirm' });
  ds = decide(ds, { aiFindingId: ai[2].id, action: 'correct', newSeverity: 'minor' });
  ds = decide(ds, { aiFindingId: ai[3].id, action: 'reject', reason: 'notADefect' });
  const added = addHumanFinding(ds, { defectTypeId: 'OS', severity: 'major', zoneId: 'RSS', region: boxInZone('RSS') });
  if (added.status !== 'added') throw new Error('H1 should be added');
  return signOff(added.dataset, 'rework', '10:15');
}

describe('baseline (before J1)', () => {
  const ds = createDataset();
  it('KPIs for Last 4 weeks', () => {
    const k = kpis(ds, D28);
    expect([k.inspections, r1(k.dhu), r1(k.defectRate), r1(k.fpy)]).toEqual([540, 7.4, 6.3, 94.4]);
    expect(r1(agreement(ds, D28).agreementRate)).toBe(69.6);
  });
  it('Pareto, line DHU and alert', () => {
    expect(pareto(ds, D28).slice(0, 3).map((p) => [p.type, p.count])).toEqual([['OS', 12], ['BS', 7], ['PK', 6]]);
    expect(r1(lineBreakdown(ds, D28).find((l) => l.lineId === 'LINE-3')!.dhu)).toBe(11.1);
    const a = alert(ds, D28)!;
    expect([a.lineId, a.defectTypeId, a.current, a.previous, round1(a.upPct)]).toEqual(['LINE-3', 'OS', 9, 3, 200]);
    expect(alert(ds, { days: 7 })).toBeNull();
  });
  it('recommendation bases and statuses', () => {
    expect(recommendationBasis(ds, rec(ds, 'REC-01'))).toEqual({ historical: 7, current: 7 });
    expect(recommendationBasis(ds, rec(ds, 'REC-02'))).toEqual({ historical: 5, current: 3 });
    expect(recommendationBasis(ds, rec(ds, 'REC-03'))).toEqual({ historical: 6, current: 1 });
    expect(['REC-01', 'REC-02', 'REC-03'].map((id) => recommendationStatus(ds, rec(ds, id)))).toEqual(['open', 'assigned', 'completed']);
  });
  it('Admin and Trainer figures', () => {
    const a = adminTraining(ds, 28);
    expect([a.learnersAssigned, a.coursesCompleted, a.assessmentsPassed, r1(a.completionRate), a.workersUpskilled, r1(a.trainingHours)]).toEqual([4, 3, 3, 75, 3, 1.5]);
    expect(trainerCounters(ds)).toEqual({ openRecommendations: 1, activeAssignments: 1, learnersInProgress: 1, completedInPeriod: 3 });
  });
  it('INS-01 recent list shows Line 3 seed records, newest first', () => {
    const recent = recentForInspector(ds, 'INS-L3');
    expect(recent).toHaveLength(10);
    expect(recent.every((i) => i.dayOffset >= -2)).toBe(true);
  });
});

describe('J1 → J2 → J3 demo path', () => {
  const base = createDataset();
  const afterJ1 = runJ1(base);

  it('DS-2: hero labels follow confidence order; A4 is low-confidence', () => {
    const ai = afterJ1.session.aiFindings;
    expect(ai.map((f) => [f.label, f.defectTypeId, f.confidence])).toEqual([
      ['A1', 'BS', 0.93], ['A2', 'OS', 0.88], ['A3', 'PK', 0.72], ['A4', 'ST', 0.41],
    ]);
  });
  it('DS-5: sign-off record, garment code and attribution', () => {
    const ins = afterJ1.session.inspections[0];
    expect([ins.id, ins.garmentCode, ins.status, ins.verdict]).toEqual(['INS-X-001', 'G-X-001', 'signedOff', 'rework']);
    expect(afterJ1.session.verifiedDefects.map((v) => [v.defectTypeId, v.severity, v.operationId])).toEqual([
      ['BS', 'major', 'OP-L3-SHLD'], ['OS', 'major', 'OP-L3-SSJ'], ['PK', 'minor', 'OP-L3-HEM'], ['OS', 'major', 'OP-L3-SSJ'],
    ]);
  });
  it('DS-6: KPIs change by derived amounts', () => {
    const k = kpis(afterJ1, D28);
    expect([k.inspections, r1(k.dhu), r1(k.defectRate), r1(k.fpy), k.sessionInspections]).toEqual([541, 8.1, 6.5, 94.3, 1]);
    expect(r1(agreement(afterJ1, D28).agreementRate)).toBe(66.7);
    expect(pareto(afterJ1, D28).slice(0, 3).map((p) => [p.type, p.count])).toEqual([['OS', 14], ['BS', 8], ['PK', 7]]);
    expect(r1(lineBreakdown(afterJ1, D28).find((l) => l.lineId === 'LINE-3')!.dhu)).toBe(14);
    expect(round1(alert(afterJ1, D28)!.upPct)).toBe(266.7);
  });
  it('DS-7/8: investigation path and evidence', () => {
    const l3 = lineBreakdownForType(afterJ1, 28, 'OS').find((l) => l.lineId === 'LINE-3')!;
    expect([l3.count, round1(l3.sharePct)]).toEqual([11, 78.6]);
    const ops = operationBreakdown(afterJ1, { days: 28, lineId: 'LINE-3', defectTypeId: 'OS' });
    expect([ops.largest!.key, ops.largest!.count, round1(ops.largest!.sharePct)]).toEqual(['OP-L3-SSJ', 9, 81.8]);
    const ev = evidence(afterJ1, { days: 28, lineId: 'LINE-3', defectTypeId: 'OS', operationId: 'OP-L3-SSJ' });
    expect([ev.inspections.length, ev.defectCount, ev.inspections[0].id]).toEqual([8, 9, 'INS-X-001']);
    // G-1 fallback: no line selected -> top line (L3) -> top op (SSJ) -> REC-01
    expect(scopeRecommendation(afterJ1, { days: 28, defectTypeId: 'OS' })?.id).toBe('REC-01');
    expect(recommendationBasis(afterJ1, rec(afterJ1, 'REC-01'))).toEqual({ historical: 7, current: 9 });
  });

  const roster = rosterFor(afterJ1, 'OP-L3-SSJ');
  const assigned = assignCourse(afterJ1, { recommendationId: 'REC-01', courseId: 'C1', learnerIds: roster, assignedById: 'QM-1' });
  const afterDS9 = assigned.dataset;

  it('DS-9: assignment to the 2-person roster', () => {
    expect(assigned.created).toEqual(['ENR-X-001', 'ENR-X-002']);
    expect(roster).toContain(DEMO_WORKER_ID);
    expect(recommendationStatus(afterDS9, rec(afterDS9, 'REC-01'))).toBe('assigned');
    const a = adminTraining(afterDS9, 28);
    expect([a.learnersAssigned, a.coursesCompleted, a.assessmentsPassed, r1(a.completionRate)]).toEqual([6, 3, 3, 50]);
    expect(trainerCounters(afterDS9)).toEqual({ openRecommendations: 0, activeAssignments: 3, learnersInProgress: 1, completedInPeriod: 3 });
  });

  it('DS-10/11: worker completes C1 and passes', () => {
    const enr = afterDS9.session.enrolments.find((e) => e.learnerId === DEMO_WORKER_ID)!;
    let ds = openCourse(afterDS9, enr.id);
    for (let seq = 1; seq <= 6; seq++) ds = completeCard(ds, enr.id, seq);
    const qs = ds.ref.questions.filter((q) => q.courseId === 'C1');
    ds = submitAttempt(ds, enr.id, qs.map((q) => (q.kind === 'mcq'
      ? { questionSeq: q.seq, optionIndex: q.correctIndex }
      : { questionSeq: q.seq, selection: q.targetRegion })));
    const attempt = ds.session.attempts[0];
    expect([attempt.correctCount, attempt.total, attempt.passed]).toEqual([5, 5, true]);
    expect(enrolmentStatus(ds, ds.session.enrolments.find((e) => e.id === enr.id)!)).toBe('completed');
    expect(recommendationStatus(ds, rec(ds, 'REC-01'))).toBe('assigned');
    const a = adminTraining(ds, 28);
    expect([a.learnersAssigned, a.coursesCompleted, a.assessmentsPassed, r1(a.completionRate), a.workersUpskilled, r1(a.trainingHours)]).toEqual([6, 4, 4, 66.7, 4, 1.9]);
    expect(trainerCounters(ds)).toEqual({ openRecommendations: 0, activeAssignments: 2, learnersInProgress: 1, completedInPeriod: 4 });
  });

  it('seed layer is never modified by session actions', () => {
    expect(afterDS9.seed).toBe(base.seed);
    expect(kpis(base, D28).inspections).toBe(540);
  });
});
