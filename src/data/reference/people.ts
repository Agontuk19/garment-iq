import type { LineId, OperationCode, Person, Persona, RosterMembership } from '../types';
import { operationId } from './structure';

// All names are fictional.
const OPERATOR_NAMES = [
  'Rina Akter', 'Shirin Begum', 'Nasrin Khatun', 'Moriom Akter', 'Taslima Begum',
  'Rokeya Khatun', 'Sumi Akter', 'Jesmin Ara', 'Halima Khatun', 'Parvin Akter',
  'Rehana Begum', 'Shapla Akter', 'Kulsum Begum', 'Laily Khatun', 'Monira Akter',
  'Selina Parvin', 'Josna Begum', 'Ruma Akter', 'Shahnaz Khatun', 'Anwara Begum',
  'Fatema Akter', 'Rokshana Khatun', 'Sabina Yasmin', 'Mukta Akter', 'Nazma Begum',
  'Popy Khatun', 'Rubina Akter', 'Hasina Begum', 'Lovely Akter', 'Morjina Khatun',
  'Abdul Karim', 'Rafiqul Islam', 'Jahangir Alam', 'Mizanur Rahman', 'Shahidul Islam',
  'Kamrul Hasan', 'Habibur Rahman', 'Nurul Amin', 'Saiful Islam', 'Alamgir Hossain',
];

const LINES: LineId[] = ['LINE-1', 'LINE-2', 'LINE-3', 'LINE-4'];
const SEWING: OperationCode[] = ['NECK', 'SHLD', 'SLV', 'SSJ', 'HEM'];

// [E·PD-3] exactly 2 operators per sewing operation per line (40 total).
const operators: Person[] = [];
const roster: RosterMembership[] = [];
let i = 0;
for (const lineId of LINES) {
  for (const code of SEWING) {
    for (let k = 0; k < 2; k++) {
      const id = `OPR-L${lineId.slice(-1)}-${code}-${k + 1}`;
      operators.push({ id, name: OPERATOR_NAMES[i++], kind: 'operator', factoryId: 'FAC-1', lineId, shift: 'Day shift' });
      roster.push({ personId: id, operationId: operationId(lineId, code) });
    }
  }
}

const staff: Person[] = [
  { id: 'INS-L1', name: 'Farzana Haque', kind: 'inspector', factoryId: 'FAC-1', lineId: 'LINE-1', shift: 'Day shift' },
  { id: 'INS-L2', name: 'Tahmina Sultana', kind: 'inspector', factoryId: 'FAC-1', lineId: 'LINE-2', shift: 'Day shift' },
  { id: 'INS-L3', name: 'Nusrat Jahan', kind: 'inspector', factoryId: 'FAC-1', lineId: 'LINE-3', shift: 'Day shift' },
  { id: 'INS-L4', name: 'Mahbuba Rahman', kind: 'inspector', factoryId: 'FAC-1', lineId: 'LINE-4', shift: 'Day shift' },
  { id: 'QM-1', name: 'Arif Chowdhury', kind: 'qualityManager', factoryId: 'FAC-1' },
  { id: 'TRN-1', name: 'Dilruba Yasmin', kind: 'trainer', factoryId: 'FAC-1' },
  { id: 'ADM-1', name: 'Kamal Uddin', kind: 'factoryAdmin', factoryId: 'FAC-1' },
  { id: 'ASP-1', name: 'Sadia Islam', kind: 'externalLearner' },
];

export const people: Person[] = [...operators, ...staff];
export { roster };

export const DEMO_WORKER_ID = 'OPR-L3-SSJ-1';

export const personas: Persona[] = [
  { key: 'inspector', personId: 'INS-L3', roleLabel: 'Quality Inspector', identityDescriptor: 'Line 3', landingScreen: 'INS-01', order: 1 },
  { key: 'qm', personId: 'QM-1', roleLabel: 'Quality Manager', identityDescriptor: 'Factory quality', landingScreen: 'QI-01', order: 2 },
  { key: 'worker', personId: DEMO_WORKER_ID, roleLabel: 'Worker', identityDescriptor: 'Line 3 · Side-seam joining', landingScreen: 'ACA-01', order: 3 },
  { key: 'trainer', personId: 'TRN-1', roleLabel: 'Trainer', identityDescriptor: 'Academy', landingScreen: 'TRN-01', order: 4 },
  { key: 'admin', personId: 'ADM-1', roleLabel: 'Factory Admin', identityDescriptor: 'Factory overview', landingScreen: 'QI-01', order: 5 },
  { key: 'aspiring', personId: 'ASP-1', roleLabel: 'Aspiring Professional', identityDescriptor: 'Independent learner', landingScreen: 'ACA-03', order: 6 },
];
