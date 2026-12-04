// QI-02 Defect Investigation: pattern → line → operation → evidence → recommendation → assignment.
import { useState } from 'react';
import {
  allEnrolments, enrolmentStatus, evidence, lineBreakdownForType, operationBreakdown, pareto, recommendationStatus,
  rosterFor, round1, scopeRecommendation, type DefectTypeId, type LineId,
} from '../data';
import { BarList } from '../app/charts';
import { formatDay, inspectionTime } from '../app/format';
import { Icon } from '../app/Icon';
import { useApp } from '../app/state';
import { BackLink, PageHeader, VerdictTag } from '../app/ui';
import { AssignDialog, RecommendationCard } from '../academy/RecommendationCard';
import { Thumb } from '../inspect/Thumb';

const STATUS_LABEL = { assigned: 'Assigned', inProgress: 'In progress', completed: 'Completed' } as const;

export function Investigation() {
  const { ds, route, navigate, persona } = useApp();
  const readOnly = persona === 'trainer';
  const p = route.params ?? {};
  // URL params are user-editable: keep only values the data actually knows about.
  const days = [7, 28, 56].includes(Number(p.days)) ? Number(p.days) : 28;
  const type = (ds.ref.defectTypes.some((x) => x.id === p.type) ? p.type as DefectTypeId : undefined) ?? pareto(ds, { days })[0]?.type ?? 'OS';
  const lineId = ds.ref.lines.some((x) => x.id === p.line) ? p.line as LineId : undefined;
  const opId = ds.ref.operations.some((x) => x.id === p.op || x.code === p.op) ? p.op : undefined;
  const [assigning, setAssigning] = useState(false);
  const [showOps, setShowOps] = useState(true);
  const set = (patch: Record<string, string | undefined>) => {
    const next = { days: String(days), type, line: lineId, op: opId, ...patch };
    navigate({ screen: 'QI-02', params: Object.fromEntries(Object.entries(next).filter(([, v]) => v)) as Record<string, string> });
  };
  const typeName = (t: string) => ds.ref.defectTypes.find((x) => x.id === t)!.name;
  const lineName = (l: string) => ds.ref.lines.find((x) => x.id === l)!.name;
  const opName = (o: string) => ds.ref.operations.find((x) => x.id === o)?.name ?? ds.ref.operations.find((x) => x.code === o)!.name;

  const lines = lineBreakdownForType(ds, days, type);
  const ops = operationBreakdown(ds, { days, lineId, defectTypeId: type });
  const ev = evidence(ds, { days, lineId, defectTypeId: type, operationId: opId });
  const rec = scopeRecommendation(ds, { days, defectTypeId: type, lineId, operationId: opId });
  const focusOpId = opId ?? (lineId ? ops.largest?.key : rec?.operationId);
  const focusOp = ds.ref.operations.find((o) => o.id === focusOpId);
  const roster = focusOp?.hasRoster ? rosterFor(ds, focusOp.id) : [];
  const enr = allEnrolments(ds);
  const lineOf = new Map(ds.seed.inspections.concat(ds.session.inspections).map((i) => [i.id, i]));
  const vdBy = (id: string) => [...ds.seed.verifiedDefects, ...ds.session.verifiedDefects].filter((v) => v.inspectionId === id && v.defectTypeId === type);

  return (
    <div className="page">
      <PageHeader
        back={<BackLink to={readOnly ? { screen: 'TRN-01' } : { screen: 'QI-01' }} label={readOnly ? 'Back to Training hub' : 'Back to Quality overview'} />}
        eyebrow="Defect investigation"
        title={<>{typeName(type)}{lineId && <span className="title-scope"> on {lineName(lineId)}</span>}</>}
        lede={`${ev.defectCount} verified defects in ${ev.inspections.length} verified inspections · last ${days === 7 ? '7 days' : days === 28 ? '4 weeks' : '8 weeks'}`}
      />
      <div className="filter-bar">
        <label>Defect type
          <select value={type} onChange={(e) => set({ type: e.target.value, op: undefined })}>
            {ds.ref.defectTypes.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </label>
        <label>Period
          <select value={days} onChange={(e) => set({ days: e.target.value })}>
            <option value="7">Last 7 days</option><option value="28">Last 4 weeks</option><option value="56">Last 8 weeks</option>
          </select>
        </label>
        {lineId && <span className="chip">{lineName(lineId)} <button aria-label="Remove line" onClick={() => set({ line: undefined, op: undefined })}>✕</button></span>}
        {opId && <span className="chip">{opName(opId)} <button aria-label="Remove operation" onClick={() => set({ op: undefined })}>✕</button></span>}
      </div>
      {readOnly && <div className="notice"><Icon name="eye" size={15} /> View only · assign courses from the Training hub.</div>}

      <div className="grid-2 wide-left">
        <div className="stack">
          <section className="card">
            <div className="card-head">
              <div><span className="step-tag">1</span><h2 className="card-title inline">Where it happens</h2></div>
              {lineId && <button className="btn btn-ghost btn-sm" onClick={() => set({ line: undefined, op: undefined })}>Change line</button>}
            </div>
            {lineId ? (
              <p className="summary-line"><b>{lineName(lineId)}</b>: {lines.find((l) => l.lineId === lineId)!.count} defects ({round1(lines.find((l) => l.lineId === lineId)!.sharePct)}% of {typeName(type)})</p>
            ) : (
              <BarList onSelect={(l) => set({ line: l, op: undefined })}
                items={lines.map((l) => ({ key: l.lineId, label: lineName(l.lineId), value: l.count, note: `${round1(l.sharePct)}%` }))} />
            )}
          </section>

          <section className="card">
            <div className="card-head"><div><span className="step-tag">2</span><h2 className="card-title inline">Which operation</h2></div></div>
            {ops.largest && <p className="summary-line">Largest contributor: <b>{opName(ops.largest.key)}</b>, {round1(ops.largest.sharePct)}%</p>}
            {ops.rows.length === 0 ? <p className="empty">No verified defects in this scope.</p> : (
              <BarList selectedKey={opId} onSelect={lineId ? (o) => set({ op: opId === o ? undefined : o }) : undefined}
                items={ops.rows.map((r) => ({ key: r.key, label: opName(r.key), value: r.count, note: `${round1(r.sharePct)}%`, highlight: r.key === ops.largest?.key }))} />
            )}
            {!lineId && ops.rows.length > 0 && <p className="muted small">Select a line above to filter by a specific operation.</p>}
          </section>

          <section className="card">
            <div className="card-head"><div><span className="step-tag">3</span><h2 className="card-title inline">Verified evidence</h2></div><span className="muted small">{ev.inspections.length} inspections</span></div>
            {ev.inspections.length === 0 ? <p className="empty">No verified inspections match this scope.</p> : (
              <ul className="list">
                {ev.inspections.slice(0, 20).map((i) => {
                  const vds = vdBy(i.id);
                  const ins = lineOf.get(i.id)!;
                  return (
                    <li key={i.id}>
                      <button className="list-row" onClick={() => navigate({ screen: 'INS-03', params: { id: i.id, origin: 'QI-02', type, days: String(days), ...(lineId ? { line: lineId } : {}), ...(opId ? { op: opId } : {}) } })}>
                        <Thumb image={ds.ref.images.find((x) => x.id === i.imageId)!} />
                        <span className="row-main">
                          <span className="row-title">{i.garmentCode}{i.origin === 'session' && <span className="badge">This session</span>}</span>
                          <span className="muted small">{lineName(ins.lineId)} · {[...new Set(vds.map((v) => opName(v.operationId)))].join(', ')}</span>
                        </span>
                        <span className="row-meta"><span className="defect-pill has">{vds.length} {typeName(type).toLowerCase()}</span><VerdictTag verdict={i.verdict!} /></span>
                        <span className="row-time">{formatDay(i.dayOffset)}<br />{inspectionTime(i)}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <aside className="stack sticky-col">
          <section className="card">
            <div className="card-head"><div><span className="step-tag">4</span><h2 className="card-title inline">Coaching</h2></div></div>
            {rec ? (
              <RecommendationCard rec={rec} variant="qm"
                onAssign={readOnly ? undefined : () => setAssigning(true)}
                onPreview={() => navigate({ screen: 'ACA-02', params: { id: rec.courseId, preview: '1' } })} />
            ) : <p className="empty">No training recommendation for this pattern yet.</p>}
            {!lineId && rec && <p className="muted small" style={{ marginTop: 10 }}>Based on the top line and its largest contributing operation.</p>}
          </section>

          {focusOp?.hasRoster && (
            <section className="card">
              <button className="card-head as-button" onClick={() => setShowOps((s) => !s)} aria-expanded={showOps}>
                <div><h2 className="card-title">Operators at {focusOp.name}</h2><span className="muted small">Coaching candidates for this skill focus</span></div>
                <Icon name="down" size={18} />
              </button>
              {showOps && (
                <ul className="people-list">
                  {roster.map((pid) => ds.ref.people.find((x) => x.id === pid)!).sort((a, b) => a.name.localeCompare(b.name)).map((person) => {
                    const e = rec ? enr.find((x) => x.learnerId === person.id && x.courseId === rec.courseId) : undefined;
                    const st = e ? enrolmentStatus(ds, e) : null;
                    return (
                      <li key={person.id}>
                        <span className="person-initials">{person.name.split(' ').map((s) => s[0]).join('')}</span>
                        <span className="grow">{person.name}</span>
                        <span className={`status-chip ${st ? `st-${st}` : 'st-open'}`}>{st ? STATUS_LABEL[st] : 'Not assigned'}</span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          )}
        </aside>
      </div>
      {assigning && rec && recommendationStatus(ds, rec) !== 'completed' && <AssignDialog rec={rec} onClose={() => setAssigning(false)} />}
    </div>
  );
}
