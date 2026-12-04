// SC-8 recommendation card (QM / Trainer variants) and SC-9 assign dialog.
import { useEffect, useRef, useState } from 'react';
import {
  allEnrolments, assignCourse, enrolmentStatus, recommendationBasis, recommendationStatus, rosterFor,
  type Recommendation, type RecommendationStatus,
} from '../data';
import { formatDay } from '../app/format';
import { Icon } from '../app/Icon';
import { useApp } from '../app/state';

export const REC_STATUS: Record<RecommendationStatus, string> = {
  open: 'Open', partiallyAssigned: 'Partially assigned', assigned: 'Assigned', completed: 'Completed',
};

export function RecommendationCard({ rec, variant, onAssign, onEvidence, onPreview }: {
  rec: Recommendation; variant: 'qm' | 'trainer'; onAssign?: () => void; onEvidence?: () => void; onPreview?: () => void;
}) {
  const { ds } = useApp();
  const op = ds.ref.operations.find((o) => o.id === rec.operationId)!;
  const line = ds.ref.lines.find((l) => l.id === op.lineId)!;
  const course = ds.ref.courses.find((c) => c.id === rec.courseId)!;
  const type = ds.ref.defectTypes.find((t) => t.id === rec.defectTypeId)!;
  const basis = recommendationBasis(ds, rec);
  const status = recommendationStatus(ds, rec);
  const roster = rosterFor(ds, rec.operationId);
  const allAssigned = status === 'assigned' || status === 'completed';
  return (
    <article className={`rec-card status-${status}`}>
      <div className="rec-top">
        <span className="mono faint">{variant === 'trainer' ? 'RAISED FROM QUALITY DATA' : 'SKILL-GAP RECOMMENDATION'}</span>
        <span className={`status-chip st-${status}`}>{REC_STATUS[status]}</span>
      </div>
      <h3 className="rec-skill">Skill focus: {course.skillFocus}</h3>
      <div className="rec-where">{line.name} · {op.name}</div>
      <div className="rec-basis">
        <div>Raised on {formatDay(rec.raisedOnOffset)} from <b>{basis.historical}</b> verified {type.name} defect{basis.historical === 1 ? '' : 's'}, {line.name}</div>
        <div className="muted">{basis.current === 0 ? 'None' : basis.current} in the last 4 weeks</div>
      </div>
      <div className="rec-course">
        <Icon name="book" size={16} />
        <span><b>{course.title}</b> · {course.durationMin} min</span>
      </div>
      <div className="rec-actions">
        {onAssign && (allAssigned
          ? <span className="muted small">Assigned to all {roster.length} operators</span>
          : <button className="btn btn-primary btn-sm" onClick={onAssign}>Assign course</button>)}
        {onEvidence && <button className="btn btn-secondary btn-sm" onClick={onEvidence}>View evidence</button>}
        {onPreview && <button className="btn btn-ghost btn-sm" onClick={onPreview}>Preview course</button>}
      </div>
    </article>
  );
}

export function AssignDialog({ rec, onClose }: { rec: Recommendation; onClose: () => void }) {
  const { ds, setDs, persona, showToast } = useApp();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  const course = ds.ref.courses.find((c) => c.id === rec.courseId)!;
  const op = ds.ref.operations.find((o) => o.id === rec.operationId)!;
  const roster = rosterFor(ds, rec.operationId);
  const existing = allEnrolments(ds).filter((e) => e.courseId === course.id);
  const blocked = new Map(existing.map((e) => [e.learnerId, enrolmentStatus(ds, e) === 'completed' ? 'Already completed' : 'Already assigned']));
  const [picked, setPicked] = useState<string[]>(roster.filter((id) => !blocked.has(id)));
  const [due, setDue] = useState<string>('');
  const name = (id: string) => ds.ref.people.find((p) => p.id === id)!.name;
  const assigner = persona === 'trainer' ? 'TRN-1' : 'QM-1';

  const submit = () => {
    const res = assignCourse(ds, { recommendationId: rec.id, courseId: course.id, learnerIds: picked, assignedById: assigner, dueOffset: due ? Number(due) : undefined });
    setDs(() => res.dataset);
    showToast(`${course.title} assigned to ${res.created.length} operator${res.created.length === 1 ? '' : 's'}`);
    onClose();
  };

  return (
    <dialog ref={ref} className="dialog dialog-wide" onClose={onClose} aria-labelledby="assign-title">
      <h2 id="assign-title">Assign course</h2>
      <div className="dialog-content">
        <div className="field">Course
          <div className="locked-field"><Icon name="lock" size={14} /> {course.title} · {course.durationMin} min</div>
        </div>
        <div className="field">Operators at {op.name}, {ds.ref.lines.find((l) => l.id === op.lineId)!.name}
          <div className="check-list">
            {roster.map((id) => (
              <label key={id} className={`check-row ${blocked.has(id) ? 'disabled' : ''}`}>
                <input type="checkbox" disabled={blocked.has(id)} checked={blocked.has(id) || picked.includes(id)}
                  onChange={(e) => setPicked(e.target.checked ? [...picked, id] : picked.filter((x) => x !== id))} />
                <span>{name(id)}</span>
                {blocked.has(id) && <span className="muted small">{blocked.get(id)}</span>}
              </label>
            ))}
          </div>
        </div>
        <label className="field">Due date (optional)
          <select value={due} onChange={(e) => setDue(e.target.value)}>
            <option value="">No due date</option>
            <option value="7">In 1 week</option>
            <option value="14">In 2 weeks</option>
          </select>
        </label>
        <p className="muted small">Recommendations target the whole team at this operation. No individual scores are shown.</p>
      </div>
      <div className="dialog-actions">
        <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" disabled={picked.length === 0} onClick={submit}>Assign to {picked.length}</button>
      </div>
    </dialog>
  );
}
