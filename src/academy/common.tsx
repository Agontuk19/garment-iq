import { allEnrolments, courseProgressPct, enrolmentStatus, type Course, type Dataset, type Enrolment } from '../data';
import { GarmentArt } from '../inspect/GarmentArt';

// Cover art per course: an illustrated close-up from the course's own subject area.
const COVER: Record<string, string> = { C1: 'IMG-Q1', C2: 'IMG-Q3', C3: 'IMG-Q4', C4: 'IMG-Q5', C5: 'IMG-Q6' };

export function CourseCover({ course }: { course: Course }) {
  return <div className={`course-cover cv-${course.id}`}><GarmentArt imageId={COVER[course.id]} /></div>;
}

export const STATUS_TEXT = { assigned: 'Not started', inProgress: 'In progress', completed: 'Completed' } as const;

export function enrolmentFor(ds: Dataset, learnerId: string, courseId: string): Enrolment | undefined {
  return allEnrolments(ds).find((e) => e.learnerId === learnerId && e.courseId === courseId);
}

export function ProgressBar({ ds, e }: { ds: Dataset; e: Enrolment }) {
  const pct = courseProgressPct(ds, e);
  const st = enrolmentStatus(ds, e);
  return (
    <div className="progress-block">
      <div className="progress-line"><span style={{ width: `${pct}%` }} className={st === 'completed' ? 'done' : ''} /></div>
      <span className="muted small">{STATUS_TEXT[st]} · {pct}%</span>
    </div>
  );
}
