// TRN-01 Training Hub (Trainer): delivery and progress.
import { useState } from 'react';
import {
  allAttempts, allEnrolments, enrolmentStatus, recommendationStatus, trainerCounters, type Enrolment,
} from '../data';
import { formatDay } from '../app/format';
import { Icon } from '../app/Icon';
import { useApp } from '../app/state';
import { PageHeader, Stat } from '../app/ui';
import { AssignDialog, RecommendationCard } from './RecommendationCard';
import { STATUS_TEXT } from './common';

export function TrainingHub() {
  const { ds, navigate } = useApp();
  const [assigning, setAssigning] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const counters = trainerCounters(ds);
  const order = { open: 0, partiallyAssigned: 1, assigned: 2, completed: 3 } as const;
  const recs = ds.ref.recommendations.slice().sort((a, b) => order[recommendationStatus(ds, a)] - order[recommendationStatus(ds, b)] || b.raisedOnOffset - a.raisedOnOffset);
  const factory = (id: string) => !!ds.ref.people.find((p) => p.id === id)?.factoryId;
  const enr = allEnrolments(ds).filter((e) => e.source === 'assigned' && factory(e.learnerId));
  const groups = new Map<string, Enrolment[]>();
  for (const e of enr) {
    const rec = ds.ref.recommendations.find((r) => r.id === e.recommendationId);
    const key = `${e.courseId}|${rec?.operationId ?? '—'}`;
    groups.set(key, [...(groups.get(key) ?? []), e]);
  }
  const groupRows = [...groups.entries()].map(([key, list]) => {
    const [courseId, opId] = key.split('|');
    const op = ds.ref.operations.find((o) => o.id === opId);
    const completed = list.filter((e) => enrolmentStatus(ds, e) === 'completed').length;
    return { key, course: ds.ref.courses.find((c) => c.id === courseId)!, op, list, completed, active: completed < list.length };
  });
  const name = (id: string) => ds.ref.people.find((p) => p.id === id)!.name;
  const score = (e: Enrolment) => {
    const a = allAttempts(ds).filter((x) => x.enrolmentId === e.id).sort((x, y) => y.attemptNo - x.attemptNo)[0];
    return a ? `${Math.round((a.correctCount / a.total) * 100)}%` : '—';
  };

  return (
    <div className="page academy">
      <PageHeader eyebrow="GarmentIQ Academy" title="Training hub"
        lede="Skill-gap recommendations raised from verified quality data, and the progress of every assigned learner."
        actions={<button className="btn btn-secondary" onClick={() => navigate({ screen: 'ACA-03' })}><Icon name="grid" size={16} /> Course library</button>} />
      <section className="stat-row">
        <div className="card stat-card"><Stat label="Open recommendations" value={counters.openRecommendations} /></div>
        <div className="card stat-card"><Stat label="Active assignments" value={counters.activeAssignments} /></div>
        <div className="card stat-card"><Stat label="Learners in progress" value={counters.learnersInProgress} /></div>
        <div className="card stat-card"><Stat label="Completed · last 4 weeks" value={counters.completedInPeriod} /></div>
      </section>

      <section>
        <div className="section-head"><h2>Skill-gap recommendations</h2><span className="muted small">Team-level, raised from verified defect patterns</span></div>
        <div className="rec-grid">
          {recs.map((r) => (
            <RecommendationCard key={r.id} rec={r} variant="trainer"
              onAssign={() => setAssigning(r.id)}
              onEvidence={() => {
                const op = ds.ref.operations.find((o) => o.id === r.operationId)!;
                navigate({ screen: 'QI-02', params: { type: r.defectTypeId, line: op.lineId, op: op.id, days: '28' } });
              }}
              onPreview={() => navigate({ screen: 'ACA-02', params: { id: r.courseId, preview: '1' } })} />
          ))}
        </div>
      </section>

      <section className="card">
        <div className="card-head"><div><h2 className="card-title">Assignments</h2><span className="muted small">Grouped by course and operation · select a row for learners</span></div></div>
        <div className="table-wrap flat">
          <table className="data-table">
            <thead><tr><th>Course</th><th>Line · operation</th><th>Assigned</th><th>Progress</th><th /></tr></thead>
            <tbody>
              {groupRows.map((g) => {
                const first = g.list[0];
                const isOpen = open === g.key;
                return [
                  <tr key={g.key} className="clickable" onClick={() => setOpen(isOpen ? null : g.key)} aria-expanded={isOpen}>
                    <td data-label="Course"><b>{g.course.title}</b></td>
                    <td data-label="Line · operation">{g.op ? `${ds.ref.lines.find((l) => l.id === g.op!.lineId)!.name} · ${g.op.name}` : '—'}</td>
                    <td data-label="Assigned">{formatDay(first.assignedOffset)} by {first.assignedById ? name(first.assignedById) : '—'}{first.dueOffset !== undefined ? ` · due ${formatDay(first.dueOffset)}` : ''}</td>
                    <td data-label="Progress">
                      <div className="progress-block inline"><div className="progress-line"><span className={g.completed === g.list.length ? 'done' : ''} style={{ width: `${(g.completed / g.list.length) * 100}%` }} /></div><span className="small">{g.completed} of {g.list.length} completed</span></div>
                    </td>
                    <td><Icon name={isOpen ? 'down' : 'chevron'} size={16} /></td>
                  </tr>,
                  isOpen && (
                    <tr key={`${g.key}-detail`} className="detail-row">
                      <td colSpan={5}>
                        <ul className="people-list">
                          {g.list.slice().sort((a, b) => name(a.learnerId).localeCompare(name(b.learnerId))).map((e) => {
                            const st = enrolmentStatus(ds, e);
                            return (
                              <li key={e.id}>
                                <span className="person-initials">{name(e.learnerId).split(' ').map((s) => s[0]).join('')}</span>
                                <span className="grow">{name(e.learnerId)}</span>
                                <span className="muted small">Last score {score(e)}</span>
                                <span className={`status-chip st-${st}`}>{STATUS_TEXT[st]}</span>
                              </li>
                            );
                          })}
                        </ul>
                      </td>
                    </tr>
                  ),
                ];
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <div className="card-head"><div><h2 className="card-title">Cohort progress by course</h2></div></div>
        <div className="cohort-grid">
          {ds.ref.courses.map((c) => {
            const list = enr.filter((e) => e.courseId === c.id);
            const comp = list.filter((e) => enrolmentStatus(ds, e) === 'completed').length;
            const prog = list.filter((e) => enrolmentStatus(ds, e) === 'inProgress').length;
            return (
              <div key={c.id} className="cohort">
                <b>{c.title}</b>
                <span className="muted small">{list.length} assigned · {prog} in progress · {comp} completed</span>
                <div className="progress-line"><span className="done" style={{ width: `${list.length ? (comp / list.length) * 100 : 0}%` }} /></div>
              </div>
            );
          })}
        </div>
      </section>
      {assigning && <AssignDialog rec={ds.ref.recommendations.find((r) => r.id === assigning)!} onClose={() => setAssigning(null)} />}
    </div>
  );
}
