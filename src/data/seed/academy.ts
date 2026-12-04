// Academy seed [E·PD-2c]: 4 enrolments, 5 attempts. Timing per P-27.
import type { AssessmentAttempt, AttemptAnswer, Enrolment } from '../types';

const answers = (correctSeqs: number[], total = 5): AttemptAnswer[] =>
  Array.from({ length: total }, (_, i) => ({ questionSeq: i + 1, correct: correctSeqs.includes(i + 1) }));

const attempt = (id: string, enrolmentId: string, attemptNo: number, correctSeqs: number[], submittedOffset: number): AssessmentAttempt => {
  const a = answers(correctSeqs);
  const correctCount = a.filter((x) => x.correct).length;
  return { id, enrolmentId, attemptNo, answers: a, correctCount, total: a.length, passed: correctCount >= Math.ceil(0.7 * a.length), submittedOffset };
};

export const seedEnrolments: Enrolment[] = [
  // REC-03: L2 HEM roster, assigned by the Trainer
  { id: 'ENR-S-001', origin: 'seed', learnerId: 'OPR-L2-HEM-1', courseId: 'C2', source: 'assigned', recommendationId: 'REC-03', assignedById: 'TRN-1', assignedOffset: -26, openedOffset: -24, cardsCompleted: 4 },
  { id: 'ENR-S-002', origin: 'seed', learnerId: 'OPR-L2-HEM-2', courseId: 'C2', source: 'assigned', recommendationId: 'REC-03', assignedById: 'TRN-1', assignedOffset: -26, openedOffset: -20, cardsCompleted: 4 },
  // REC-02: L1 SLV roster, assigned by the QM, due +5
  { id: 'ENR-S-003', origin: 'seed', learnerId: 'OPR-L1-SLV-1', courseId: 'C2', source: 'assigned', recommendationId: 'REC-02', assignedById: 'QM-1', assignedOffset: -9, dueOffset: 5, openedOffset: -7, cardsCompleted: 4 },
  { id: 'ENR-S-004', origin: 'seed', learnerId: 'OPR-L1-SLV-2', courseId: 'C2', source: 'assigned', recommendationId: 'REC-02', assignedById: 'QM-1', assignedOffset: -9, dueOffset: 5, openedOffset: -5, cardsCompleted: 3 },
];

export const seedAttempts: AssessmentAttempt[] = [
  attempt('ATT-S-001', 'ENR-S-001', 1, [1, 2, 3, 4, 5], -14),
  attempt('ATT-S-002', 'ENR-S-002', 1, [1, 2], -12),
  attempt('ATT-S-003', 'ENR-S-002', 2, [1, 2, 3, 5], -10),
  attempt('ATT-S-004', 'ENR-S-003', 1, [1, 2, 3, 4, 5], -3),
  attempt('ATT-S-005', 'ENR-S-004', 1, [1, 3, 4], -2),
];
