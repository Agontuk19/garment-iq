// ACA-01 My Learning (Worker, Aspiring Professional).
import {
  allAttempts, allEnrolments, enrolmentStatus, openCourse, type Enrolment,
} from '../data';
import { formatDay } from '../app/format';
import { Icon } from '../app/Icon';
import { useApp } from '../app/state';
import { PageHeader } from '../app/ui';
import { CourseCover, ProgressBar } from './common';

export function MyLearning() {
  const { ds, setDs, persona, navigate } = useApp();
  const me = ds.ref.personas.find((p) => p.key === persona)!.personId;
  const person = ds.ref.people.find((p) => p.id === me)!;
  const op = ds.ref.roster.find((r) => r.personId === me);
  const operation = op ? ds.ref.operations.find((o) => o.id === op.operationId) : undefined;
  const mine = allEnrolments(ds).filter((e) => e.learnerId === me);
  const active = mine.filter((e) => enrolmentStatus(ds, e) !== 'completed');
  const done = mine.filter((e) => enrolmentStatus(ds, e) === 'completed');
  const focus = active.find((e) => e.recommendationId);
  const course = (id: string) => ds.ref.courses.find((c) => c.id === id)!;
  const isWorker = persona === 'worker';

  const open = (e: Enrolment) => {
    if (e.origin === 'session' && e.openedOffset === undefined) setDs((d) => openCourse(d, e.id));
    navigate({ screen: 'ACA-02', params: { id: e.courseId, enrolment: e.id } });
  };
  const bestScore = (e: Enrolment) => allAttempts(ds).filter((a) => a.enrolmentId === e.id && a.passed).map((a) => Math.round((a.correctCount / a.total) * 100))[0];

  return (
    <div className="page academy">
      <PageHeader eyebrow="GarmentIQ Academy" title={`Welcome, ${person.name.split(' ')[0]}`}
        lede={isWorker && operation ? `${ds.ref.lines.find((l) => l.id === operation.lineId)!.name} · ${operation.name}` : 'Your courses and progress'} />

      {focus && (() => {
        const c = course(focus.courseId);
        const isNew = focus.openedOffset === undefined;
        return (
          <section className="focus-card">
            <div className="focus-copy">
              <span className="mono">{isNew ? 'NEW · ' : ''}SKILL FOCUS</span>
              <h2>{c.skillFocus}</h2>
              <p>Your supervisor recommended a short course to strengthen this skill.</p>
              <div className="focus-meta"><Icon name="book" size={16} /> {c.title} · {c.durationMin} min</div>
              <button className="btn btn-light" onClick={() => open(focus)}>{focus.openedOffset === undefined ? 'Start course' : 'Continue course'} <Icon name="arrow" size={16} /></button>
            </div>
            <div className="focus-art"><CourseCover course={c} /></div>
          </section>
        );
      })()}

      <section>
        <div className="section-head"><h2>{isWorker ? 'Assigned to you' : 'My courses'}</h2><span className="muted small">{active.length} active</span></div>
        {active.length === 0 ? (
          <div className="empty empty-rich">
            <Icon name="book" size={28} />
            <p>{isWorker ? 'No courses assigned right now.' : "You haven't started a course yet."}</p>
            <button className="btn btn-primary" onClick={() => navigate({ screen: 'ACA-03' })}>Explore the catalogue</button>
          </div>
        ) : (
          <div className="course-grid">
            {active.map((e) => {
              const c = course(e.courseId);
              return (
                <button key={e.id} className="course-card" onClick={() => open(e)}>
                  <CourseCover course={c} />
                  <div className="course-body">
                    <span className="mono faint">{c.track.toUpperCase()}</span>
                    <h3>{c.title}</h3>
                    <span className="muted small">{c.durationMin} min{e.dueOffset !== undefined ? ` · due ${formatDay(e.dueOffset)}` : ''}</span>
                    <ProgressBar ds={ds} e={e} />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {done.length > 0 && (
        <section>
          <div className="section-head"><h2>Completed</h2></div>
          <ul className="completed-list">
            {done.map((e) => {
              const c = course(e.courseId);
              return (
                <li key={e.id}>
                  <span className="cert-mark"><Icon name="award" size={20} /></span>
                  <span className="grow"><b>{c.title}</b><span className="muted small">Certificate of Completion · score {bestScore(e)}%</span></span>
                  <button className="btn btn-secondary btn-sm" onClick={() => navigate({ screen: 'ACA-02', params: { id: c.id, enrolment: e.id } })}>Review</button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
