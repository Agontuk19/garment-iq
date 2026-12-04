// ACA-03 Course Catalogue.
import { useState } from 'react';
import { allEnrolments, enrolmentStatus, type Track } from '../data';
import { Icon } from '../app/Icon';
import { useApp } from '../app/state';
import { PageHeader } from '../app/ui';
import { CourseCover, STATUS_TEXT, enrolmentFor } from './common';

const TRACKS: Track[] = ['Defect recognition', 'Sewing quality', 'Inspection methods', 'AI-assisted inspection', 'Supervisory skills'];

export function Catalogue() {
  const { ds, persona, navigate } = useApp();
  const [track, setTrack] = useState<Track | 'all'>('all');
  const me = ds.ref.personas.find((p) => p.key === persona)!.personId;
  const trainer = persona === 'trainer';
  const courses = ds.ref.courses.filter((c) => track === 'all' || c.track === track);

  return (
    <div className="page academy">
      <PageHeader eyebrow="GarmentIQ Academy" title={persona === 'aspiring' ? 'Build job-ready garment quality skills' : 'Course catalogue'}
        lede="Short visual lessons and hands-on spot-the-defect assessments." />
      <div className="chips track-chips" role="toolbar" aria-label="Tracks">
        <button className={`chip ${track === 'all' ? 'on' : ''}`} onClick={() => setTrack('all')}>All courses</button>
        {TRACKS.map((t) => <button key={t} className={`chip ${track === t ? 'on' : ''}`} onClick={() => setTrack(t)}>{t}</button>)}
      </div>
      {courses.length === 0 ? (
        <div className="empty empty-rich"><Icon name="book" size={28} /><p>No courses in this track yet.</p></div>
      ) : (
        <div className="course-grid">
          {courses.map((c) => {
            const e = enrolmentFor(ds, me, c.id);
            const assignedCount = allEnrolments(ds).filter((x) => x.courseId === c.id && x.source === 'assigned').length;
            const tag = trainer ? (assignedCount ? `Assigned to ${assignedCount}` : null) : e ? STATUS_TEXT[enrolmentStatus(ds, e)] : null;
            return (
              <button key={c.id} className="course-card" onClick={() => navigate({ screen: 'ACA-02', params: { id: c.id, ...(e && !trainer ? { enrolment: e.id } : {}), ...(trainer ? { preview: '1' } : {}) } })}>
                <CourseCover course={c} />
                <div className="course-body">
                  <span className="mono faint">{c.track.toUpperCase()}</span>
                  <h3>{c.title}</h3>
                  <p className="muted small">{c.summary}</p>
                  <div className="course-meta">
                    <span><Icon name="clock" size={14} /> {c.durationMin} min</span>
                    <span>{c.level}</span>
                    {tag && <span className="status-chip st-assigned">{tag}</span>}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
