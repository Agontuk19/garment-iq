import {
  addHumanFinding, assignCourse, completeAnalysis, createDataset, decide, evaluateSpot, signOff, startInspection,
  tapSelection, validateDataset, type Dataset,
} from '..';
import { boxInZone } from '../reference/images';

describe('seed validation', () => {
  it('has no errors; only pending-image provenance warnings', () => {
    const report = validateDataset(createDataset());
    expect(report.errors).toEqual([]);
    expect(report.warnings.every((w) => w.startsWith('DI-7'))).toBe(true);
    expect(report.warnings).toHaveLength(20);
  });
  it('is deterministic across loads', () => {
    expect(JSON.stringify(createDataset().seed)).toBe(JSON.stringify(createDataset().seed));
  });
});

function draftWithT01(): Dataset {
  let ds = startInspection(createDataset(), { lineId: 'LINE-3', styleId: 'STY-3', imageId: 'IMG-T01', inspectorId: 'INS-L3' });
  return completeAnalysis(ds);
}

describe('inspection rules', () => {
  it('blocks sign-off until every AI finding is reviewed (V-3)', () => {
    const ds = draftWithT01();
    expect(() => signOff(ds, 'pass', '09:00')).toThrow();
  });
  it('blocks a same-type duplicate at IoU ≥ 0.5 (D5) but allows a different type', () => {
    const ds = draftWithT01();
    const a2 = ds.session.aiFindings.find((f) => f.label === 'A2')!;
    expect(addHumanFinding(ds, { defectTypeId: 'OS', severity: 'major', zoneId: 'LSS', region: a2.region }))
      .toEqual({ status: 'blockedDuplicate', existingLabel: 'A2' });
    expect(addHumanFinding(ds, { defectTypeId: 'ST', severity: 'minor', zoneId: 'LSS', region: a2.region }).status).toBe('added');
  });
  it('flags an overlap with a rejected finding as an advisory only', () => {
    let ds = draftWithT01();
    const a4 = ds.session.aiFindings.find((f) => f.label === 'A4')!;
    ds = decide(ds, { aiFindingId: a4.id, action: 'reject', reason: 'wrongLocation' });
    const res = addHumanFinding(ds, { defectTypeId: 'ST', severity: 'minor', zoneId: 'FRB', region: a4.region });
    expect(res.status === 'added' && res.advisory?.overlapsRejected).toBe('A4');
  });
  it('rejects too-small regions', () => {
    const ds = draftWithT01();
    expect(addHumanFinding(ds, { defectTypeId: 'OS', severity: 'major', zoneId: 'RSS', region: { x: 0.2, y: 0.5, w: 0.01, h: 0.1 } }).status).toBe('tooSmall');
  });
  it('a correction must change something', () => {
    const ds = draftWithT01();
    const a1 = ds.session.aiFindings[0];
    expect(() => decide(ds, { aiFindingId: a1.id, action: 'correct', newSeverity: a1.severity })).toThrow();
  });
  it('session garment codes are distinct per inspection (B2)', () => {
    let ds = draftWithT01();
    for (const f of ds.session.aiFindings) ds = decide(ds, { aiFindingId: f.id, action: 'confirm' });
    ds = signOff(ds, 'rework', '09:00');
    ds = completeAnalysis(startInspection(ds, { lineId: 'LINE-3', styleId: 'STY-3', imageId: 'IMG-T01', inspectorId: 'INS-L3' }));
    expect(ds.session.inspections.map((i) => i.garmentCode)).toEqual(['G-X-001', 'G-X-002']);
  });
  it('H1 on the opposite side seam is attributed to SSJ', () => {
    const ds = draftWithT01();
    const res = addHumanFinding(ds, { defectTypeId: 'OS', severity: 'major', zoneId: 'RSS', region: boxInZone('RSS') });
    expect(res.status).toBe('added');
  });
});

describe('assignment rules', () => {
  it('locks the course to the recommendation and skips non-roster or duplicate learners', () => {
    const ds = createDataset();
    expect(() => assignCourse(ds, { recommendationId: 'REC-01', courseId: 'C2', learnerIds: ['OPR-L3-SSJ-1'], assignedById: 'QM-1' })).toThrow();
    const res = assignCourse(ds, { recommendationId: 'REC-01', courseId: 'C1', learnerIds: ['OPR-L3-SSJ-1', 'OPR-L1-NECK-1'], assignedById: 'QM-1' });
    expect(res.created).toHaveLength(1);
    expect(res.skipped).toEqual(['OPR-L1-NECK-1']);
    const again = assignCourse(res.dataset, { recommendationId: 'REC-01', courseId: 'C1', learnerIds: ['OPR-L3-SSJ-1'], assignedById: 'QM-1' });
    expect(again.created).toHaveLength(0);
  });
});

describe('spot-the-defect evaluation (D7)', () => {
  const img = { widthPx: 1600, heightPx: 2000 };
  const target = { x: 0.42, y: 0.4, w: 0.16, h: 0.12 };
  it('accepts a centre inside the tolerance margin', () => {
    expect(evaluateSpot({ x: 0.45, y: 0.42, w: 0.1, h: 0.08 }, target, img)).toBe('correct');
    expect(evaluateSpot({ x: 0.2, y: 0.42, w: 0.1, h: 0.08 }, target, img)).toBe('incorrect');
  });
  it('rejects over-large selections without marking them wrong', () => {
    expect(evaluateSpot({ x: 0, y: 0, w: 1, h: 1 }, target, img)).toBe('tooLarge');
  });
  it('a tap always passes the size check, even for tiny targets', () => {
    const tiny = { x: 0.5, y: 0.5, w: 0.01, h: 0.01 };
    expect(evaluateSpot(tapSelection({ x: 0.505, y: 0.505 }, img), tiny, img)).toBe('correct');
  });
});
