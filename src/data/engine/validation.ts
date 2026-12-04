// Seed validation (Phase 2C §9). Runs at load in development; errors block the demo.
import { DEMO_CONFIG } from '../config';
import { detailedRecords } from '../seed/inspections';
import type { Dataset, DefectTypeId, LineId } from '../types';
import { classify, compareAIFindings, contains, inWindow, intersectionArea, iou, seedGarmentCode, seedInspectionId } from './core';
import { recommendationBasis, rosterFor } from './selectors';

export interface ValidationReport { errors: string[]; warnings: string[] }

// DI-20 window composition targets (Phase 2C §5.3, approved via PD-4a baseline).
export const COMPOSITION_TARGETS = {
  current: { from: -27, to: -1, inspections: 540, detailed: 37, defective: 34, aiRejectedOnly: 3, defects: 40, confirmed: 32, corrected: 4, humanAdded: 4, rejected: 6, aiFindings: 42, pass: 510, rework: 28, reject: 2, critical: 2, major: 25, minor: 13 },
  previous: { from: -55, to: -28, inspections: 560, detailed: 37, defective: 35, aiRejectedOnly: 2, defects: 40, confirmed: 31, corrected: 5, humanAdded: 4, rejected: 5, aiFindings: 41, pass: 528, rework: 30, reject: 2, critical: 2, major: 26, minor: 12 },
} as const;
export const LINE_TYPE_TARGETS: Record<'current' | 'previous', Record<LineId, Partial<Record<DefectTypeId, number>>>> = {
  current: {
    'LINE-1': { OS: 1, BS: 2, SK: 1, PK: 3, ST: 1, MA: 1 },
    'LINE-2': { OS: 1, BS: 2, SK: 2, PK: 1, ST: 1, FH: 1 },
    'LINE-3': { OS: 9, BS: 2, SK: 1, PK: 1, ST: 1, MA: 1 },
    'LINE-4': { OS: 1, BS: 1, SK: 1, PK: 1, ST: 1, FH: 1, SV: 1, MA: 1 },
  },
  previous: {
    'LINE-1': { OS: 1, BS: 2, SK: 1, PK: 4, ST: 1, MA: 1 },
    'LINE-2': { OS: 1, BS: 2, SK: 6, PK: 1, ST: 1, FH: 1 },
    'LINE-3': { OS: 3, BS: 2, SK: 1, PK: 1, ST: 1, MA: 1 },
    'LINE-4': { OS: 1, BS: 2, SK: 1, PK: 1, ST: 1, FH: 1, SV: 1, MA: 1 },
  },
};

const LICENCE_FORMAT = /^LICENCE=[^|]+ \| SOURCE=[^|]+ \| RETRIEVED=\d{4}-\d{2}-\d{2} \| TIER=T[0-3] \| EDITS=.+$/;

export function validateDataset(ds: Dataset): ValidationReport {
  const errors: string[] = [];
  const warnings: string[] = [];
  const err = (rule: string, msg: string) => errors.push(`${rule}: ${msg}`);
  const { ref, seed } = ds;
  const { SEED_FIRST_OFFSET, SEED_LAST_OFFSET, DAILY_VOLUME_PER_LINE } = DEMO_CONFIG;

  // ---- Reference integrity ----
  for (const l of ref.lines) {
    const codes = ref.operations.filter((o) => o.lineId === l.id).map((o) => o.code);
    if (new Set(codes).size !== 7 || codes.length !== 7) err('DI-1', `${l.id} must have 7 distinct operations`);
    const st = ref.styles.find((s) => s.id === l.currentStyleId);
    if (!st || st.lineId !== l.id) err('DI-2', `${l.id} style link broken`);
  }
  for (const s of ref.styles) for (const z of ref.zones) {
    if (!ref.rules.some((r) => r.styleId === s.id && r.zoneId === z.id && !r.defectTypeId)) err('DI-3', `${s.id} missing zone rule ${z.id}`);
  }
  for (const o of ref.operations) {
    const n = ref.roster.filter((m) => m.operationId === o.id).length;
    if (o.hasRoster && n !== 2) err('DI-4', `${o.id} roster must have exactly 2 members (has ${n})`);
    if (!o.hasRoster && n !== 0) err('DI-4', `${o.id} must have no roster`);
  }
  const rosterCounts = new Map<string, number>();
  for (const m of ref.roster) rosterCounts.set(m.personId, (rosterCounts.get(m.personId) ?? 0) + 1);
  for (const p of ref.people.filter((x) => x.kind === 'operator')) if (rosterCounts.get(p.id) !== 1) err('DI-4', `${p.id} must be on exactly one roster`);
  for (const t of ref.defectTypes) if (!ref.courses.some((c) => c.id === t.recommendedCourseId)) err('DI-5', `${t.id} course missing`);
  for (const r of ref.recommendations) {
    if (ref.defectTypes.find((t) => t.id === r.defectTypeId)?.recommendedCourseId !== r.courseId) err('DI-5', `${r.id} course mismatch`);
    if (!ref.operations.find((o) => o.id === r.operationId)?.hasRoster) err('DI-36', `${r.id} targets an operation without a roster`);
  }
  for (const s of ref.styles) {
    if (ref.images.filter((i) => i.styleId === s.id && i.isClean).length !== 1) err('DI-6', `${s.id} needs exactly one clean image`);
    const pos = ref.images.filter((i) => i.styleId === s.id && i.galleryPosition).map((i) => i.galleryPosition!).sort();
    if (pos.some((p, i) => p !== i + 1)) err('DI-6', `${s.id} gallery positions must be 1..n`);
  }
  for (const img of ref.images) {
    if (!img.sourceUrl || !img.licence) warnings.push(`DI-7: ${img.id} not yet acquired (no provenance)`);
    else if (!LICENCE_FORMAT.test(img.licence)) err('DI-7', `${img.id} licence string not in R-8b format`);
    if (/^G-L|^G-X-/.test(img.garmentCode)) err('DI-38', `${img.id} image code uses a reserved prefix`);
    // DI-41: zone regions inside bounds, no positive-area overlap (gallery + record images)
    if (img.roles.some((r) => r === 'gallery' || r === 'record')) {
      if (img.zoneRegions.length !== 9) err('DI-41', `${img.id} needs 9 zone regions`);
      img.zoneRegions.forEach((a, i) => {
        if (!contains({ x: 0, y: 0, w: 1, h: 1 }, a.region)) err('DI-41', `${img.id} ${a.zoneId} out of bounds`);
        img.zoneRegions.slice(i + 1).forEach((b) => { if (intersectionArea(a.region, b.region) > 1e-9) err('DI-41', `${img.id} zones ${a.zoneId}/${b.zoneId} overlap`); });
      });
    }
  }
  const personaPeople = new Set(ref.personas.map((p) => p.personId));
  if (personaPeople.size !== 6) err('DI-8', 'personas must map to 6 distinct people');
  const worker = ref.personas.find((p) => p.key === 'worker')!;
  if (!rosterFor(ds, 'OP-L3-SSJ').includes(worker.personId)) err('DI-8', 'demo Worker must be on the L3-SSJ roster');
  // DI-23: hero predictions
  const t01 = ref.predictions.filter((p) => p.imageId === 'IMG-T01');
  const st = t01.find((p) => p.defectTypeId === 'ST');
  const pk = t01.find((p) => p.defectTypeId === 'PK');
  if (!st || st.confidence >= DEMO_CONFIG.LOW_CONFIDENCE || !pk || pk.confidence < DEMO_CONFIG.LOW_CONFIDENCE || new Set(t01.map((p) => p.confidence)).size !== t01.length) err('DI-23', 'IMG-T01 confidences violate R-3');
  for (const q of ref.questions) {
    if (q.kind === 'spot' && (!q.imageId || !q.targetRegion)) err('DI-29', `${q.courseId} Q${q.seq} spot question needs image + target`);
    if (q.kind === 'mcq' && (q.correctIndex === undefined || q.correctIndex >= (q.options?.length ?? 0))) err('DI-29', `${q.courseId} Q${q.seq} invalid correct option`);
  }
  for (const c of ref.lessonCards.filter((x) => x.annotation)) {
    const img = ref.images.find((i) => i.id === c.imageId);
    if (!img?.guaranteedAccuracy || img.id === 'IMG-T01') err('IG-5', `${c.courseId} card ${c.seq} annotation needs a guaranteed image`);
  }
  for (const c of ref.lessonCards) {
    if (c.imageId && ref.questions.some((q) => q.courseId === c.courseId && q.imageId === c.imageId)) err('LC-1', `${c.courseId} card ${c.seq} reuses its own spot image`);
  }

  // ---- Seed inspections ----
  const ins = seed.inspections;
  const ids = new Set<string>();
  for (const r of detailedRecords) {
    if (![1, 2, 3, 4].includes(r.line) || r.offset < SEED_FIRST_OFFSET || r.offset > SEED_LAST_OFFSET || !Number.isInteger(r.offset)) err('DI-19a', `record L${r.line}/${r.offset} outside domain`);
    if (r.slot < 1 || r.slot > DAILY_VOLUME_PER_LINE) err('DI-19c', `record L${r.line}/${r.offset} slot ${r.slot} invalid`);
    const id = seedInspectionId(r.line, r.offset, r.slot);
    if (ids.has(id)) err('DI-19c/d', `duplicate slot ${id}`);
    ids.add(id);
  }
  const perDay = new Map<string, number>();
  for (const r of detailedRecords) perDay.set(`${r.line}|${r.offset}`, (perDay.get(`${r.line}|${r.offset}`) ?? 0) + 1);
  for (const [k, n] of perDay) if (n > DAILY_VOLUME_PER_LINE) err('DI-19b', `${k} has ${n} detailed records`);

  const aiBy = groupBy(seed.aiFindings, (f) => f.inspectionId);
  const huBy = groupBy(seed.humanFindings, (h) => h.inspectionId);
  const vdBy = groupBy(seed.verifiedDefects, (v) => v.inspectionId);
  const decisionOf = new Map(seed.decisions.map((d) => [d.aiFindingId, d]));
  const imgById = new Map(ref.images.map((i) => [i.id, i]));
  const opById = new Map(ref.operations.map((o) => [o.id, o]));

  for (const i of ins) {
    const ai = aiBy.get(i.id) ?? [];
    const hu = huBy.get(i.id) ?? [];
    const vd = vdBy.get(i.id) ?? [];
    const cls = classify(ai.length, hu.length, vd.length);
    const detailed = detailedRecords.some((r) => seedInspectionId(r.line, r.offset, r.slot) === i.id);
    if (detailed && cls === 'clean') err('DI-19e', `${i.id} authored but clean`);
    if (!detailed && (cls !== 'clean' || i.verdict !== 'pass' || i.status !== 'signedOff')) err('DI-19k', `${i.id} generated record not clean/pass`);
    if (i.dayOffset < SEED_FIRST_OFFSET || i.dayOffset > SEED_LAST_OFFSET) err('DI-19j', `${i.id} outside seed period`);
    if (i.garmentCode !== seedGarmentCode(Number(i.lineId.slice(-1)), i.dayOffset, i.timeSlot!)) err('DI-39', `${i.id} garment code`);
    const line = ref.lines.find((l) => l.id === i.lineId)!;
    if (i.styleId !== line.currentStyleId || i.inspectorId !== `INS-L${i.lineId.slice(-1)}`) err('DI-17/19f', `${i.id} line consistency`);
    const img = imgById.get(i.imageId)!;
    if (img.styleId !== i.styleId) err('DI-17', `${i.id} image style mismatch`);
    if (i.imageId === 'IMG-T01') err('DI-42', `${i.id} uses IMG-T01`);
    if (detailed && !(img.roles.includes('record') && !img.isClean)) err('DI-43', `${i.id} must use its style record image`);
    if (!i.verdict) err('DI-9', `${i.id} has no verdict`);
    for (const f of ai) if (!decisionOf.has(f.id)) err('DI-9', `${f.id} unreviewed`);
    // DI-35 labels match [E·PD-1] order
    const sorted = ai.slice().sort(compareAIFindings);
    sorted.forEach((f, k) => { if (f.label !== `A${k + 1}`) err('DI-35', `${i.id} label order`); });
    // DI-13 duplicate rule
    for (const h of hu) {
      const clash = ai.find((f) => decisionOf.get(f.id)?.action !== 'reject' && finalType(f, decisionOf) === h.defectTypeId && iou(f.region, h.region) >= DEMO_CONFIG.DUP_IOU)
        ?? hu.find((o) => o !== h && o.defectTypeId === h.defectTypeId && iou(o.region, h.region) >= DEMO_CONFIG.DUP_IOU);
      if (clash) err('DI-13', `${h.id} duplicates ${clash.id}`);
    }
    // DI-45 regions inside claimed zone
    for (const f of [...ai, ...hu]) {
      const z = img.zoneRegions.find((zr) => zr.zoneId === f.zoneId);
      if (!z || !contains(z.region, f.region)) err('DI-45', `${f.id} outside zone ${f.zoneId}`);
    }
    // DI-15 operation on same line; DI-16 verdict consistency
    for (const v of vd) if (opById.get(v.operationId)?.lineId !== i.lineId) err('DI-15', `${i.id} operation on another line`);
    if (vd.length === 0 && i.verdict !== 'pass') err('DI-16', `${i.id} no defects but not pass`);
    if (vd.some((v) => v.severity === 'critical') && i.verdict !== 'reject') err('DI-16', `${i.id} critical defect must be reject`);
    if (i.verdict === 'pass' && vd.some((v) => v.severity !== 'minor')) err('DI-16', `${i.id} pass with non-minor defect`);
  }
  // DI-44: all L3·SSJ·OS seed records use IMG-R3 with region on matching side
  for (const v of seed.verifiedDefects.filter((x) => x.operationId === 'OP-L3-SSJ' && x.defectTypeId === 'OS')) {
    const i = ins.find((x) => x.id === v.inspectionId)!;
    if (i.imageId !== 'IMG-R3' || !['LSS', 'RSS'].includes(v.zoneId)) err('DI-44', `${i.id} L3-SSJ open seam evidence`);
  }
  if (seed.verifiedDefects.filter((x) => x.operationId === 'OP-L3-SSJ' && x.defectTypeId === 'OS').length !== 9) err('DI-44', 'expected 9 L3·SSJ·OS seed records');

  // DI-19g/h/i/l
  const byLineDay = groupBy(ins, (i) => `${i.lineId}|${i.dayOffset}`);
  for (const l of ref.lines) for (let off = SEED_FIRST_OFFSET; off <= SEED_LAST_OFFSET; off++) {
    const list = byLineDay.get(`${l.id}|${off}`) ?? [];
    if (list.length !== DAILY_VOLUME_PER_LINE) err('DI-19g', `${l.id}/${off} has ${list.length}`);
    const slots = list.map((i) => i.timeSlot).sort();
    if (slots.join() !== '1,2,3,4,5') err('DI-19l', `${l.id}/${off} slots ${slots.join()}`);
  }
  if (ins.length !== 1100) err('DI-19i', `total seed ${ins.length} ≠ 1100`);
  for (const l of ref.lines) if (ins.filter((i) => i.lineId === l.id).length !== 275) err('DI-19i', `${l.id} ≠ 275`);

  // DI-20 composition
  for (const [name, t] of Object.entries(COMPOSITION_TARGETS) as [keyof typeof COMPOSITION_TARGETS, (typeof COMPOSITION_TARGETS)['current']][]) {
    const w = ins.filter((i) => i.dayOffset >= t.from && i.dayOffset <= t.to);
    const wIds = new Set(w.map((i) => i.id));
    const ai = seed.aiFindings.filter((f) => wIds.has(f.inspectionId));
    const vd = seed.verifiedDefects.filter((v) => wIds.has(v.inspectionId));
    const cls = w.map((i) => classify((aiBy.get(i.id) ?? []).length, (huBy.get(i.id) ?? []).length, (vdBy.get(i.id) ?? []).length));
    const actual = {
      inspections: w.length, detailed: cls.filter((c) => c !== 'clean').length, defective: cls.filter((c) => c === 'defective').length,
      aiRejectedOnly: cls.filter((c) => c === 'aiRejectedOnly').length, defects: vd.length,
      confirmed: vd.filter((v) => v.origin === 'confirmed').length, corrected: vd.filter((v) => v.origin === 'corrected').length,
      humanAdded: vd.filter((v) => v.origin === 'humanAdded').length,
      rejected: ai.filter((f) => decisionOf.get(f.id)?.action === 'reject').length, aiFindings: ai.length,
      pass: w.filter((i) => i.verdict === 'pass').length, rework: w.filter((i) => i.verdict === 'rework').length, reject: w.filter((i) => i.verdict === 'reject').length,
      critical: vd.filter((v) => v.severity === 'critical').length, major: vd.filter((v) => v.severity === 'major').length, minor: vd.filter((v) => v.severity === 'minor').length,
    };
    for (const k of Object.keys(actual) as (keyof typeof actual)[]) if (actual[k] !== t[k]) err('DI-20', `${name}.${k} = ${actual[k]}, expected ${t[k]}`);
    for (const l of ref.lines) {
      const lineIds = new Set(w.filter((i) => i.lineId === l.id).map((i) => i.id));
      for (const type of ref.defectTypes) {
        const n = vd.filter((v) => lineIds.has(v.inspectionId) && v.defectTypeId === type.id).length;
        const exp = LINE_TYPE_TARGETS[name][l.id][type.id] ?? 0;
        if (n !== exp) err('DI-20', `${name} ${l.id} ${type.id} = ${n}, expected ${exp}`);
      }
    }
  }

  // DI-21 triggers at raise date; DI-22 no unintended trigger in current window; DI-37
  for (const r of ref.recommendations) {
    if (!meetsTrigger(ds, r.operationId, r.defectTypeId, r.raisedOnOffset)) err('DI-21', `${r.id} does not meet trigger at raise date`);
    const b = recommendationBasis(ds, r);
    if (b.historical < DEMO_CONFIG.REC_MIN_COUNT) err('DI-37', `${r.id} historical basis ${b.historical} < 4`);
  }
  for (const o of ref.operations.filter((x) => x.hasRoster)) for (const t of ref.defectTypes) {
    if (meetsTrigger(ds, o.id, t.id, 0) && !ref.recommendations.some((r) => r.operationId === o.id && r.defectTypeId === t.id)) err('DI-22', `${o.id}/${t.id} meets trigger without a recommendation`);
  }

  // ---- Academy seed: DI-26, DI-27, DI-28, DI-40 ----
  const seen = new Set<string>();
  for (const e of seed.enrolments) {
    const key = `${e.learnerId}|${e.courseId}`;
    if (seen.has(key)) err('DI-27', `${key} duplicate enrolment`);
    seen.add(key);
    const rec = ref.recommendations.find((r) => r.id === e.recommendationId);
    if (rec && !rosterFor(ds, rec.operationId).includes(e.learnerId)) err('DI-26', `${e.id} learner not on roster`);
    if (rec && rec.raisedOnOffset > e.assignedOffset) err('DI-40', `${e.id} assigned before raise`);
    if (e.openedOffset !== undefined && e.openedOffset < e.assignedOffset) err('DI-40', `${e.id} opened before assigned`);
    if (e.dueOffset !== undefined && e.dueOffset < e.assignedOffset) err('DI-40', `${e.id} due before assigned`);
    const atts = seed.attempts.filter((a) => a.enrolmentId === e.id).sort((a, b) => a.attemptNo - b.attemptNo);
    atts.forEach((a, k) => {
      if (a.attemptNo !== k + 1) err('DI-40', `${a.id} attempt numbering`);
      if (k > 0 && a.submittedOffset < atts[k - 1].submittedOffset) err('DI-40', `${a.id} attempt order`);
      if (e.openedOffset === undefined || a.submittedOffset < e.openedOffset) err('DI-40', `${a.id} before course opened`);
    });
  }
  for (const a of seed.attempts) {
    const cc = a.answers.filter((x) => x.correct).length;
    if (cc !== a.correctCount || a.passed !== cc >= Math.ceil(DEMO_CONFIG.PASS_MARK * a.total)) err('DI-28', `${a.id} score mismatch`);
  }
  return { errors, warnings };
}

function finalType(f: { id: string; defectTypeId: DefectTypeId }, decisions: Map<string, { action: string; newDefectTypeId?: DefectTypeId }>) {
  const d = decisions.get(f.id);
  return d?.action === 'correct' ? d.newDefectTypeId ?? f.defectTypeId : f.defectTypeId;
}

function groupBy<T>(list: T[], key: (t: T) => string): Map<string, T[]> {
  const m = new Map<string, T[]>();
  for (const x of list) { const k = key(x); const arr = m.get(k); if (arr) arr.push(x); else m.set(k, [x]); }
  return m;
}

/** [E·PD-2b] ≥4 verified defects at line×op and ≥60% share of that type on the line, in the 28 days ending `endOffset`. */
export function meetsTrigger(ds: Dataset, operationId: string, type: DefectTypeId, endOffset: number): boolean {
  const op = ds.ref.operations.find((o) => o.id === operationId)!;
  if (!op.hasRoster) return false;
  const insById = new Map([...ds.seed.inspections, ...ds.session.inspections].map((i) => [i.id, i]));
  const days = DEMO_CONFIG.REC_WINDOW_DAYS;
  const inWin = (o: number) => o <= endOffset && o > endOffset - days;
  const vds = [...ds.seed.verifiedDefects, ...ds.session.verifiedDefects].filter((v) => {
    const i = insById.get(v.inspectionId)!;
    return v.defectTypeId === type && i.lineId === op.lineId && inWin(i.dayOffset);
  });
  const atOp = vds.filter((v) => v.operationId === operationId).length;
  return atOp >= DEMO_CONFIG.REC_MIN_COUNT && atOp / vds.length >= DEMO_CONFIG.REC_MIN_SHARE;
}

export { inWindow };
