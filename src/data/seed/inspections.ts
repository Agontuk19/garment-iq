// Authored DETAILED seed inspections (74 records: final classification Defective or AI-rejected-only).
// Clean inspections are NOT authored: they are implied by DAILY_VOLUME_PER_LINE [E·PD-4c] and expanded at load [E·PD-4d].
// Composition targets: Phase 2C §5.3 (validated by DI-19 / DI-20 tests).
// Regions are placeholders inside the claimed zone (DI-45) until real images are acquired.

import type { DefectTypeId, RejectReason, Severity, Verdict, ZoneId } from '../types';

type Correction = { t?: DefectTypeId; s?: Severity };
type Decision = 'C' | { reject: RejectReason } | { correct: Correction };
export type AuthoredAI = { kind: 'A'; type: DefectTypeId; sev: Severity; conf: number; zone: ZoneId; dec: Decision };
export type AuthoredHuman = { kind: 'H'; type: DefectTypeId; sev: Severity; zone: ZoneId };
export type AuthoredFinding = AuthoredAI | AuthoredHuman;
export interface AuthoredRecord { line: 1 | 2 | 3 | 4; offset: number; slot: number; verdict: Verdict; findings: AuthoredFinding[] }

const A = (type: DefectTypeId, sev: Severity, conf: number, zone: ZoneId, dec: Decision = 'C'): AuthoredAI =>
  ({ kind: 'A', type, sev, conf, zone, dec });
const H = (type: DefectTypeId, sev: Severity, zone: ZoneId): AuthoredHuman => ({ kind: 'H', type, sev, zone });
const rej = (reason: RejectReason): Decision => ({ reject: reason });
const fix = (c: Correction): Decision => ({ correct: c });
const r = (line: AuthoredRecord['line'], offset: number, slot: number, verdict: Verdict, ...findings: AuthoredFinding[]): AuthoredRecord =>
  ({ line, offset, slot, verdict, findings });

export const detailedRecords: AuthoredRecord[] = [
  // ===================== Current window (−27…−1) =====================
  // Line 3: REC-01 pattern, 7 Open seams at SSJ (one corrected, one human-added)
  r(3, -20, 2, 'rework', A('OS', 'major', 0.91, 'LSS'), A('ST', 'minor', 0.38, 'FRB', rej('notADefect'))),
  r(3, -15, 4, 'rework', A('BS', 'major', 0.74, 'RSS', fix({ t: 'OS' }))),
  r(3, -11, 1, 'rework', H('OS', 'major', 'LSS')),
  r(3, -8, 3, 'rework', A('OS', 'major', 0.86, 'RSS')),
  r(3, -6, 2, 'rework', A('OS', 'major', 0.79, 'LSS')),
  r(3, -4, 5, 'rework', A('OS', 'major', 0.83, 'RSS')),
  r(3, -2, 3, 'rework', A('OS', 'major', 0.89, 'LSS')),
  r(3, -24, 2, 'rework', A('OS', 'major', 0.77, 'LSL')),
  r(3, -13, 4, 'rework', A('OS', 'major', 0.81, 'LSH')),
  r(3, -23, 1, 'rework', A('BS', 'major', 0.88, 'NECK'), A('MA', 'major', 0.66, 'NECK')),
  r(3, -17, 3, 'rework', A('SK', 'minor', 0.72, 'HEM'), A('ST', 'minor', 0.57, 'FRB')),
  r(3, -9, 2, 'pass', A('BS', 'minor', 0.64, 'HEM')),
  r(3, -26, 5, 'rework', A('PK', 'major', 0.69, 'HEM', fix({ s: 'minor' }))),
  r(3, -10, 1, 'pass', A('BS', 'major', 0.52, 'LSH', rej('imageArtefact'))),
  // Line 1: REC-02 pattern continues (Puckering at SLV)
  r(1, -22, 3, 'rework', A('OS', 'major', 0.84, 'RSH')),
  r(1, -27, 2, 'rework', A('BS', 'major', 0.9, 'NECK'), A('MA', 'major', 0.62, 'NECK')),
  r(1, -14, 4, 'rework', A('BS', 'minor', 0.71, 'LSL'), A('ST', 'minor', 0.6, 'FRB')),
  r(1, -7, 1, 'rework', A('SK', 'major', 0.76, 'HEM')),
  r(1, -25, 3, 'rework', A('PK', 'major', 0.82, 'RSL'), A('BS', 'minor', 0.49, 'NECK', rej('notADefect'))),
  r(1, -18, 2, 'rework', A('PK', 'major', 0.78, 'LSL')),
  r(1, -12, 5, 'rework', H('PK', 'major', 'RSL')),
  r(1, -20, 4, 'pass', A('ST', 'minor', 0.45, 'FRB', rej('notADefect'))),
  // Line 2
  r(2, -10, 3, 'rework', A('OS', 'major', 0.87, 'RSS')),
  r(2, -26, 2, 'rework', A('BS', 'major', 0.8, 'LSH'), A('PK', 'minor', 0.58, 'HEM')),
  r(2, -1, 4, 'pass', A('BS', 'minor', 0.67, 'HEM')),
  r(2, -21, 1, 'rework', A('SK', 'major', 0.85, 'HEM')),
  r(2, -13, 2, 'rework', H('SK', 'minor', 'LSS')),
  r(2, -19, 5, 'pass', A('ST', 'major', 0.63, 'FRB', fix({ s: 'minor' }))),
  r(2, -5, 3, 'reject', A('FH', 'critical', 0.92, 'FRB')),
  // Line 4
  r(4, -20, 3, 'rework', A('OS', 'major', 0.82, 'LSL'), A('PK', 'major', 0.44, 'HEM', rej('wrongLocation'))),
  r(4, -11, 2, 'rework', A('BS', 'major', 0.79, 'NECK'), A('MA', 'major', 0.61, 'NECK')),
  r(4, -24, 4, 'rework', A('SK', 'minor', 0.7, 'HEM')),
  r(4, -16, 1, 'rework', A('BS', 'major', 0.65, 'HEM', fix({ t: 'PK' }))),
  r(4, -3, 5, 'pass', A('ST', 'minor', 0.59, 'FRB')),
  r(4, -9, 2, 'reject', A('FH', 'critical', 0.95, 'FRB')),
  r(4, -14, 3, 'rework', H('SV', 'minor', 'LSL')),
  r(4, -22, 1, 'pass', A('SK', 'minor', 0.58, 'HEM', rej('wrongLocation'))),

  // ===================== Previous window (−55…−28) =====================
  // Line 1: REC-02 raise-window evidence (Puckering at SLV)
  r(1, -53, 2, 'rework', A('OS', 'major', 0.86, 'NECK')),
  r(1, -48, 3, 'rework', A('BS', 'major', 0.83, 'LSH'), A('ST', 'minor', 0.57, 'FRB')),
  r(1, -33, 4, 'rework', A('BS', 'minor', 0.68, 'HEM'), A('MA', 'major', 0.73, 'NECK')),
  r(1, -40, 1, 'rework', A('SK', 'major', 0.8, 'HEM')),
  r(1, -50, 2, 'rework', A('PK', 'major', 0.81, 'LSL'), A('ST', 'minor', 0.4, 'FRB', rej('notADefect'))),
  r(1, -44, 3, 'rework', A('PK', 'major', 0.77, 'RSL')),
  r(1, -36, 5, 'rework', A('BS', 'major', 0.66, 'LSL', fix({ t: 'PK' }))),
  r(1, -31, 2, 'rework', A('PK', 'major', 0.84, 'RSL')),
  // Line 2: REC-03 raise-window evidence (Skipped stitch at HEM)
  r(2, -39, 4, 'rework', A('OS', 'major', 0.85, 'LSS')),
  r(2, -49, 1, 'rework', A('BS', 'major', 0.82, 'NECK'), A('PK', 'minor', 0.62, 'HEM')),
  r(2, -28, 3, 'pass', A('BS', 'minor', 0.69, 'RSL')),
  r(2, -54, 2, 'rework', A('SK', 'major', 0.88, 'HEM')),
  r(2, -51, 4, 'rework', A('SK', 'major', 0.83, 'HEM')),
  r(2, -47, 1, 'rework', H('SK', 'major', 'HEM')),
  r(2, -42, 3, 'rework', A('SK', 'major', 0.79, 'HEM')),
  r(2, -35, 5, 'rework', A('SK', 'major', 0.74, 'HEM', fix({ s: 'minor' }))),
  r(2, -30, 2, 'rework', A('SK', 'major', 0.87, 'HEM')),
  r(2, -37, 4, 'rework', A('ST', 'major', 0.61, 'FRB')),
  r(2, -32, 3, 'reject', A('FH', 'critical', 0.93, 'FRB')),
  r(2, -45, 1, 'pass', A('ST', 'minor', 0.47, 'FRB', rej('notADefect'))),
  // Line 3: alert baseline (3 Open seams)
  r(3, -50, 3, 'rework', A('OS', 'major', 0.9, 'RSS'), A('PK', 'minor', 0.51, 'HEM', rej('wrongLocation'))),
  r(3, -38, 2, 'rework', H('OS', 'major', 'LSS')),
  r(3, -45, 4, 'rework', A('OS', 'major', 0.8, 'RSH')),
  r(3, -52, 1, 'rework', A('BS', 'major', 0.84, 'NECK'), A('MA', 'major', 0.64, 'NECK')),
  r(3, -34, 3, 'rework', H('BS', 'minor', 'LSL')),
  r(3, -41, 5, 'rework', A('SK', 'major', 0.78, 'HEM')),
  r(3, -48, 2, 'rework', A('PK', 'major', 0.7, 'HEM', fix({ s: 'minor' }))),
  r(3, -29, 1, 'pass', A('ST', 'minor', 0.56, 'FRB')),
  // Line 4
  r(4, -55, 3, 'rework', A('OS', 'major', 0.85, 'NECK'), A('SK', 'minor', 0.42, 'HEM', rej('notADefect'))),
  r(4, -47, 2, 'rework', A('BS', 'major', 0.81, 'LSH'), A('ST', 'minor', 0.6, 'FRB')),
  r(4, -40, 4, 'rework', A('SK', 'major', 0.73, 'HEM', fix({ t: 'BS' }))),
  r(4, -33, 1, 'rework', A('SK', 'minor', 0.71, 'HEM')),
  r(4, -44, 5, 'rework', H('PK', 'minor', 'HEM')),
  r(4, -37, 2, 'reject', A('FH', 'critical', 0.94, 'FRB')),
  r(4, -31, 3, 'pass', A('SV', 'minor', 0.67, 'RSL')),
  r(4, -28, 4, 'rework', A('OS', 'major', 0.63, 'NECK', fix({ t: 'MA' }))),
  r(4, -50, 1, 'pass', A('BS', 'minor', 0.55, 'NECK', rej('imageArtefact'))),
];
