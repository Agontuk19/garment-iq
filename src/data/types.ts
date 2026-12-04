// GarmentIQ data core types (Phase 2C mock data architecture).
// All data is simulated. Dates are stored as day offsets relative to an anchor (today = 0).

export type Region = { x: number; y: number; w: number; h: number }; // normalised 0..1

export type LineId = 'LINE-1' | 'LINE-2' | 'LINE-3' | 'LINE-4';
export type OperationCode = 'NECK' | 'SHLD' | 'SLV' | 'SSJ' | 'HEM' | 'FAB' | 'FIN';
export type ZoneId = 'NECK' | 'LSH' | 'RSH' | 'LSL' | 'RSL' | 'LSS' | 'RSS' | 'FRB' | 'HEM';
export type DefectTypeId = 'OS' | 'BS' | 'SK' | 'PK' | 'ST' | 'FH' | 'SV' | 'MA';
export type Severity = 'critical' | 'major' | 'minor';
export type Verdict = 'pass' | 'rework' | 'reject';
export type RejectReason = 'notADefect' | 'wrongLocation' | 'imageArtefact' | 'duplicate' | 'other';
export type Origin = 'seed' | 'session';

export interface Factory { id: string; name: string; isSimulated: true }
export interface ProductionLine { id: LineId; name: string; currentStyleId: string; sortOrder: number }
export interface Operation {
  id: string; lineId: LineId; code: OperationCode; name: string;
  isSewing: boolean; hasRoster: boolean; sequence: number;
}
export interface GarmentStyle { id: string; name: string; lineId: LineId; isDemoStyle: boolean }
export interface GarmentZone { id: ZoneId; name: string }
export interface DefectType { id: DefectTypeId; name: string; recommendedCourseId: string; order: number }
export interface OperationRule {
  styleId: string; defectTypeId?: DefectTypeId; zoneId?: ZoneId; operationCode: OperationCode;
}

export type ImageRole = 'gallery' | 'record' | 'academy';
export interface GarmentImage {
  id: string;
  styleId?: string;
  garmentCode: string; // image catalogue code, shown as "Sample {code}"
  src: string;
  widthPx: number;
  heightPx: number;
  roles: ImageRole[];
  galleryPosition?: number;
  isClean: boolean;
  guaranteedAccuracy: boolean; // derived from PD-6 / I-3 set; documented, not a data-model attribute in the spec
  zoneRegions: { zoneId: ZoneId; region: Region }[];
  sourceUrl: string; // empty until acquired
  licence: string;   // structured provenance string (R-8b); empty until acquired
}
export interface ImagePrediction {
  id: string; imageId: string; defectTypeId: DefectTypeId; severity: Severity;
  confidence: number; zoneId: ZoneId; region: Region;
}

export type PersonKind = 'operator' | 'inspector' | 'qualityManager' | 'trainer' | 'factoryAdmin' | 'externalLearner';
export interface Person { id: string; name: string; kind: PersonKind; factoryId?: string; lineId?: LineId; shift?: string }
export interface RosterMembership { personId: string; operationId: string }
export type PersonaKey = 'inspector' | 'qm' | 'worker' | 'trainer' | 'admin' | 'aspiring';
export interface Persona {
  key: PersonaKey; personId: string; roleLabel: string; identityDescriptor: string;
  landingScreen: string; order: number;
}

// ---------- Inspection domain ----------
export interface AIFinding {
  id: string; inspectionId: string; label: string; // A1..An
  defectTypeId: DefectTypeId; severity: Severity; confidence: number; zoneId: ZoneId; region: Region;
  sourcePredictionId?: string;
}
export interface HumanDecision {
  aiFindingId: string;
  action: 'confirm' | 'reject' | 'correct';
  newDefectTypeId?: DefectTypeId; newSeverity?: Severity;
  reason?: RejectReason; reasonText?: string;
}
export interface HumanFinding {
  id: string; inspectionId: string; label: string; // H1..Hn
  defectTypeId: DefectTypeId; severity: Severity; zoneId: ZoneId; region: Region; note?: string;
}
export type InspectionStatus = 'draftAnalysing' | 'draftReview' | 'signedOff';
export interface Inspection {
  id: string; origin: Origin; status: InspectionStatus;
  lineId: LineId; styleId: string; imageId: string; inspectorId: string;
  garmentCode: string; // per-inspection Garment ID (PD-4d-5)
  dayOffset: number; timeSlot?: number; signedOffAt?: string;
  verdict?: Verdict;
}
export interface VerifiedDefect {
  inspectionId: string; sourceFindingId: string;
  origin: 'confirmed' | 'corrected' | 'humanAdded';
  defectTypeId: DefectTypeId; severity: Severity; zoneId: ZoneId; operationId: string;
}
export type Classification = 'defective' | 'aiRejectedOnly' | 'clean';

// ---------- Academy ----------
export type Track = 'Defect recognition' | 'Sewing quality' | 'Inspection methods' | 'AI-assisted inspection' | 'Supervisory skills';
export interface Course {
  id: string; title: string; track: Track; skillFocus: string; durationMin: number; level: string;
  hasBangla: boolean; summary: string; outcomes: string[];
}
export interface LessonCard { courseId: string; seq: number; imageId?: string; caption: string; annotation?: { region: Region; label: string }; hasVideoPlaceholder: boolean }
export interface AssessmentQuestion {
  courseId: string; seq: number; kind: 'mcq' | 'spot'; prompt: string;
  options?: string[]; correctIndex?: number; imageId?: string; targetRegion?: Region; explanation: string;
}
export interface Recommendation { id: string; operationId: string; defectTypeId: DefectTypeId; courseId: string; raisedOnOffset: number }
export interface Enrolment {
  id: string; origin: Origin; learnerId: string; courseId: string; source: 'assigned' | 'self';
  recommendationId?: string; assignedById?: string; assignedOffset: number; dueOffset?: number;
  openedOffset?: number; cardsCompleted: number;
}
export interface AttemptAnswer { questionSeq: number; optionIndex?: number; selection?: Region; correct: boolean }
export interface AssessmentAttempt {
  id: string; enrolmentId: string; attemptNo: number; answers: AttemptAnswer[];
  correctCount: number; total: number; passed: boolean; submittedOffset: number;
}

// ---------- Aggregates ----------
export interface ReferenceData {
  factory: Factory;
  lines: ProductionLine[];
  operations: Operation[];
  styles: GarmentStyle[];
  zones: GarmentZone[];
  defectTypes: DefectType[];
  rules: OperationRule[];
  images: GarmentImage[];
  predictions: ImagePrediction[];
  people: Person[];
  roster: RosterMembership[];
  personas: Persona[];
  courses: Course[];
  lessonCards: LessonCard[];
  questions: AssessmentQuestion[];
  recommendations: Recommendation[];
}

export interface ActivityData {
  inspections: Inspection[];
  aiFindings: AIFinding[];
  decisions: HumanDecision[];
  humanFindings: HumanFinding[];
  verifiedDefects: VerifiedDefect[];
  enrolments: Enrolment[];
  attempts: AssessmentAttempt[];
}

export interface SessionState extends ActivityData {
  draftId: string | null;
  counters: { inspection: number; enrolment: number; attempt: number };
}

export interface Dataset {
  ref: ReferenceData;
  seed: ActivityData; // frozen after load
  session: SessionState;
}
