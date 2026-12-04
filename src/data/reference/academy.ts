import type { AssessmentQuestion, Course, LessonCard, Recommendation, Region } from '../types';

export const courses: Course[] = [
  {
    id: 'C1', title: 'Seam Integrity', track: 'Sewing quality', skillFocus: 'Seam joining', durationMin: 25, level: 'Beginner',
    hasBangla: true, summary: 'Recognise and prevent open seams and seam misalignment.',
    outcomes: ['Spot open seams early', 'Check seam junctions line up', 'Know what causes seam failure'],
  },
  {
    id: 'C2', title: 'Stitch Quality Basics', track: 'Sewing quality', skillFocus: 'Stitch consistency', durationMin: 30, level: 'Beginner',
    hasBangla: false, summary: 'Broken stitches, skipped stitches and puckering: causes and checks.',
    outcomes: ['Identify stitch defects', 'Link defects to tension and feed', 'Check stitches before passing work on'],
  },
  {
    id: 'C3', title: 'Spotting Fabric & Finishing Defects', track: 'Defect recognition', skillFocus: 'Fabric & finish checks', durationMin: 30, level: 'Beginner',
    hasBangla: false, summary: 'Stains, holes and shade variation in finished garments.',
    outcomes: ['Tell real stains from shadows', 'Find fabric holes', 'Compare panel shades'],
  },
  {
    id: 'C4', title: 'Inspection Fundamentals', track: 'Inspection methods', skillFocus: 'Inspection methods', durationMin: 40, level: 'Intermediate',
    hasBangla: false, summary: 'How garment inspection works, including AQL sampling concepts.',
    outcomes: ['Classify defect severity', 'Understand AQL sampling', 'Inspect systematically'],
  },
  {
    id: 'C5', title: 'Working with AI-Assisted Inspection', track: 'AI-assisted inspection', skillFocus: 'AI-assisted review', durationMin: 20, level: 'Beginner',
    hasBangla: false, summary: 'Reviewing AI suggestions: confirm, correct, reject and add what was missed.',
    outcomes: ['Review every suggestion', 'Treat low confidence with care', 'Check the whole garment'],
  },
];

const card = (courseId: string, seq: number, caption: string, imageId?: string, hasVideoPlaceholder = false): LessonCard =>
  ({ courseId, seq, caption, imageId, hasVideoPlaceholder });

// Annotated lesson cards may only use guaranteed images, never IMG-T01 (IG-5), and never the same course's spot image (LC-1).
export const lessonCards: LessonCard[] = [
  card('C1', 1, 'A seam joins two panels. When stitching fails or is missed, the panels separate: an open seam.', 'IMG-R3'),
  card('C1', 2, 'Side seams carry strain when the garment is worn. Check them along their full length.', 'IMG-R3'),
  card('C1', 3, 'Common causes: wrong stitch length, thread breaks not repaired, panels slipping under the foot.', undefined, true),
  card('C1', 4, 'Seam junctions, such as underarm and shoulder points, should meet exactly.', 'IMG-V01'),
  card('C1', 5, 'An offset of even 1 cm is visible to customers and counts as misalignment.', 'IMG-V01'),
  card('C1', 6, 'Before passing work on, run a finger along the seam and look at each junction.'),
  card('C2', 1, 'A broken stitch shows cut or snapped thread ends inside a seam.', 'IMG-P01'),
  card('C2', 2, 'Skipped stitches leave gaps where the needle missed the looper.', 'IMG-T02'),
  card('C2', 3, 'Puckering is gathering along a seam, often from uneven tension or feed.', undefined, true),
  card('C2', 4, 'Check tension and needle condition at the start of every shift.'),
  card('C3', 1, 'A real stain changes the fabric colour. A shadow or crease does not.', 'IMG-T02'),
  card('C3', 2, 'Fabric holes break the knit structure and are usually critical.', 'IMG-T04'),
  card('C3', 3, 'Shade variation: one panel looks a different tone from the rest.', 'IMG-K01'),
  card('C3', 4, 'Inspect under even light and compare panels side by side.'),
  card('C4', 1, 'Severity describes one defect: critical, major or minor.'),
  card('C4', 2, 'AQL sampling decides whether a whole lot is accepted, based on a sample. It is separate from severity.', undefined, true),
  card('C4', 3, 'Inspect in a fixed order so no zone is missed.', 'IMG-T04'),
  card('C4', 4, 'Record every defect with its location and severity.'),
  card('C5', 1, 'The AI suggests possible defects. You decide what is true.'),
  card('C5', 2, 'Low-confidence suggestions need a careful look: some are real, some are not.', 'IMG-T02'),
  card('C5', 3, 'If a suggestion is in the wrong place, reject it and mark the correct area yourself.'),
  card('C5', 4, 'Always check the whole garment. The AI can miss defects.', 'IMG-R3'),
];

const SPOT_TARGET: Region = { x: 0.42, y: 0.4, w: 0.16, h: 0.12 }; // placeholder until close-ups are acquired

const mcq = (courseId: string, seq: number, prompt: string, options: string[], correctIndex: number, explanation: string): AssessmentQuestion =>
  ({ courseId, seq, kind: 'mcq', prompt, options, correctIndex, explanation });
const spot = (courseId: string, seq: number, imageId: string, prompt: string, explanation: string): AssessmentQuestion =>
  ({ courseId, seq, kind: 'spot', prompt, imageId, targetRegion: SPOT_TARGET, explanation });

export const questions: AssessmentQuestion[] = [
  mcq('C1', 1, 'What is an open seam?', ['A seam with extra stitching', 'Panels separated where stitching failed or was missed', 'A loose thread end', 'A colour difference between panels'], 1, 'Open seams show separated panels where stitching failed or was never sewn.'),
  spot('C1', 2, 'IMG-Q1', 'Select the area showing an open seam.', 'Open seams show separated panels where stitching has failed or was never sewn.'),
  mcq('C1', 3, 'Where should you check most carefully for open seams?', ['Along side seams', 'On plain front panels', 'On the care label', 'On the fabric roll'], 0, 'Side seams carry strain and are a common place for seams to open.'),
  spot('C1', 4, 'IMG-Q2', 'Select the misaligned seam.', 'Seam junctions should meet. Offsets show alignment errors at joining.'),
  mcq('C1', 5, 'What should you do before passing work to the next operation?', ['Nothing', 'Check the seam and its junctions', 'Fold the garment', 'Remove the label'], 1, 'A quick check at your operation stops defects travelling down the line.'),
  mcq('C2', 1, 'What does a broken stitch look like?', ['Cut or snapped thread ends in a seam', 'A gathered seam', 'A hole in the fabric', 'A shadow'], 0, 'Broken stitches show cut or snapped thread ends within a seam.'),
  mcq('C2', 2, 'What usually causes puckering?', ['Uneven tension or feed', 'Dirty hands', 'Bright lighting', 'Wrong size label'], 0, 'Puckering often comes from tension or feed problems.'),
  spot('C2', 3, 'IMG-Q3', 'Select the skipped stitches.', 'Skipped stitches leave gaps where the needle missed the looper.'),
  mcq('C2', 4, 'When should machine tension be checked?', ['Once a year', 'At the start of every shift', 'Only after a complaint', 'Never'], 1, 'Regular checks prevent repeated stitch defects.'),
  mcq('C2', 5, 'Which is a stitch defect?', ['Skipped stitch', 'Shade variation', 'Fabric hole', 'Stain'], 0, 'Skipped stitches are stitch-formation defects.'),
  mcq('C3', 1, 'How can you tell a stain from a shadow?', ['A stain changes fabric colour; a shadow moves with the light', 'They look identical', 'Shadows are always red', 'Stains only appear on hems'], 0, 'A real stain stays in place under different light.'),
  mcq('C3', 2, 'How serious is a fabric hole usually?', ['Minor', 'Major', 'Critical', 'Not a defect'], 2, 'Holes break the knit structure and are usually critical.'),
  spot('C3', 3, 'IMG-Q4', 'Select the fabric hole.', 'Holes break the knit structure and are usually critical.'),
  mcq('C3', 4, 'What is shade variation?', ['A panel of a different tone', 'A torn seam', 'A missing button', 'A crooked label'], 0, 'Shade variation is a tone difference between panels.'),
  mcq('C3', 5, 'What helps you spot shade variation?', ['Even light and side-by-side comparison', 'Dim light', 'Looking quickly', 'Checking the label only'], 0, 'Compare panels under even light.'),
  mcq('C4', 1, 'What does severity describe?', ['A single defect', 'A whole lot', 'A production line', 'A buyer'], 0, 'Severity is assigned per defect.'),
  mcq('C4', 2, 'What does AQL sampling decide?', ['Whether a lot is accepted', 'The severity of one defect', 'An operator\'s pay', 'Fabric colour'], 0, 'AQL is a lot-level sampling decision, separate from severity.'),
  spot('C4', 3, 'IMG-Q5', 'Select the broken stitch.', 'Broken stitches show cut or snapped thread ends within a seam.'),
  mcq('C4', 4, 'Why inspect in a fixed order?', ['So no zone is missed', 'To go faster only', 'It does not matter', 'To avoid writing defects down'], 0, 'A fixed order covers every zone.'),
  mcq('C4', 5, 'What must be recorded for each defect?', ['Location and severity', 'Only the date', 'Only the colour', 'Nothing'], 0, 'Location and severity make defects traceable.'),
  mcq('C5', 1, 'Who makes the final decision on a garment?', ['The AI', 'The inspector', 'The buyer', 'Nobody'], 1, 'Human verification is authoritative.'),
  mcq('C5', 2, 'A suggestion has low confidence. What should you do?', ['Ignore it', 'Look carefully and decide', 'Always reject it', 'Always confirm it'], 1, 'Low-confidence suggestions can be real or not.'),
  spot('C5', 3, 'IMG-Q6', 'No issues were marked on this garment. Select the defect that was missed.', 'Inspectors check the whole garment, not only marked areas.'),
  mcq('C5', 4, 'A suggestion is in the wrong place. What should you do?', ['Confirm it', 'Reject it and mark the correct area', 'Ignore the defect', 'Change the verdict'], 1, 'Reject with "Wrong location" and add the correct region.'),
  mcq('C5', 5, 'Does the simulated AI learn from your corrections?', ['Yes', 'No, corrections update the inspection record', 'Only on Fridays', 'Only for critical defects'], 1, 'Corrections update the inspection record only.'),
];

// [E·PD-2a/2c] Seeded recommendations. Status and basis are derived at read time.
export const recommendations: Recommendation[] = [
  { id: 'REC-01', operationId: 'OP-L3-SSJ', defectTypeId: 'OS', courseId: 'C1', raisedOnOffset: -1 },
  { id: 'REC-02', operationId: 'OP-L1-SLV', defectTypeId: 'PK', courseId: 'C2', raisedOnOffset: -10 },
  { id: 'REC-03', operationId: 'OP-L2-HEM', defectTypeId: 'SK', courseId: 'C2', raisedOnOffset: -28 },
];
