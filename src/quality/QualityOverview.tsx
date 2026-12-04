// QI-01 Quality Overview: QM mode (operational analytics) and Admin mode (read-only factory overview).
import { useState } from 'react';
import {
  adminTraining, agreement, alert, kpis, lineBreakdown, lineTopType, pareto, round1, trend, type DefectTypeId, type LineId,
} from '../data';
import { BarList, Ring, TrendChart } from '../app/charts';
import { Icon } from '../app/Icon';
import { useApp } from '../app/state';
import { PageHeader, Stat } from '../app/ui';

type Days = 7 | 28 | 56;
const PERIODS: { d: Days; l: string }[] = [{ d: 7, l: 'Last 7 days' }, { d: 28, l: 'Last 4 weeks' }, { d: 56, l: 'Last 8 weeks' }];
const f1 = (n: number | null) => (n === null ? '—' : round1(n).toFixed(1));

export function QualityOverview() {
  const { ds, persona, navigate } = useApp();
  const admin = persona === 'admin';
  const [days, setDays] = useState<Days>(28);
  const [lineId, setLineId] = useState<LineId | ''>('');
  const [type, setType] = useState<DefectTypeId | ''>('');
  const scope = { days, lineId: lineId || undefined, defectTypeId: type || undefined };
  const k = kpis(ds, scope);
  const prev = kpis(ds, { ...scope, shift: 1 });
  const agr = agreement(ds, scope);
  const typeName = (t: string) => ds.ref.defectTypes.find((x) => x.id === t)!.name;
  const lineName = (l: string) => ds.ref.lines.find((x) => x.id === l)!.name;
  const delta = (cur: number | null, p: number | null, unit = '', invert = false) => {
    if (cur === null || p === null || prev.inspections === 0) return { text: 'No previous period', tone: 'flat' as const };
    const d = round1(cur - p);
    const worse = invert ? d < 0 : d > 0;
    return { text: `${d > 0 ? '▲' : d < 0 ? '▼' : '■'} ${Math.abs(d).toFixed(1)}${unit} vs previous`, tone: d === 0 ? 'flat' as const : worse ? 'up' as const : 'down' as const };
  };

  const periodControl = (
    <div className="segmented" role="radiogroup" aria-label="Period">
      {PERIODS.map((p) => <button key={p.d} role="radio" aria-checked={days === p.d} className={days === p.d ? 'on' : ''} onClick={() => setDays(p.d)}>{p.l}</button>)}
    </div>
  );

  const kpiRow = (
    <section className="stat-row" aria-label="Key quality metrics">
      <div className="card stat-card"><Stat label="Inspections completed" value={k.inspections}
        sub={k.sessionInspections ? `Includes ${k.sessionInspections} signed off this session` : `${prev.inspections || '—'} in previous period`} /></div>
      <div className="card stat-card"><Stat label="Defects per hundred units" value={f1(k.dhu)} sub={delta(k.dhu, prev.dhu).text} tone={delta(k.dhu, prev.dhu).tone} /></div>
      <div className="card stat-card"><Stat label="Defect rate" value={f1(k.defectRate)} unit="%" sub={delta(k.defectRate, prev.defectRate, ' pts').text} tone={delta(k.defectRate, prev.defectRate).tone} /></div>
      <div className="card stat-card"><Stat label="First-pass yield" value={f1(k.fpy)} unit="%" sub={delta(k.fpy, prev.fpy, ' pts', true).text} tone={delta(k.fpy, prev.fpy, '', true).tone} /></div>
    </section>
  );

  const agreementCard = (
    <section className="card">
      <div className="card-head"><div><h2 className="card-title">AI–human agreement</h2><span className="muted small">How often inspectors agreed with the simulated AI</span></div></div>
      <div className="agree">
        <Ring value={agr.confirmed} total={agr.aiFindings + agr.humanAdded} size={92} stroke={9} label={`${f1(agr.agreementRate)}%`} />
        <div className="agree-legend">
          <div><span className="dot d-confirmed" />Confirmed <b>{agr.confirmed}</b></div>
          <div><span className="dot d-corrected" />Corrected <b>{agr.corrected}</b></div>
          <div><span className="dot d-rejected" />Rejected <b>{agr.rejected}</b></div>
          <div><span className="dot d-added" />Missed by AI <b>{agr.humanAdded}</b></div>
        </div>
      </div>
      <p className="formula">Agreement = AI findings inspectors confirmed ÷ (all AI findings + defects inspectors added). Corrected, rejected and missed findings count as disagreement. Describes the simulated AI's results on verified inspections only.</p>
    </section>
  );

  if (admin) {
    const t = adminTraining(ds, days);
    return (
      <div className="page">
        <PageHeader eyebrow="Factory overview · read-only" title="Quality and workforce at a glance"
          lede="Verified quality results, AI verification and training participation across all four lines." actions={periodControl} />
        {kpiRow}
        <div className="grid-2">
          {agreementCard}
          <section className="card">
            <div className="card-head"><div><h2 className="card-title">Training participation</h2><span className="muted small">Factory learners · {PERIODS.find((p) => p.d === days)!.l.toLowerCase()}</span></div></div>
            <div className="mini-stats">
              <Stat label="Learners with assigned courses" value={t.learnersAssigned} />
              <Stat label="Courses completed" value={t.coursesCompleted} />
              <Stat label="Assessments passed" value={t.assessmentsPassed} />
              <Stat label="Completion rate" value={f1(t.completionRate)} unit={t.completionRate === null ? '' : '%'} />
            </div>
          </section>
        </div>
        <section className="card sdg">
          <div className="sdg-head">
            <span className="sdg-badge">SDG 9.2</span>
            <div>
              <h2 className="card-title">Inclusive and sustainable industrialization</h2>
              <p className="muted small">Illustrative indicators showing what GarmentIQ would measure. Not evidence of real-world impact.</p>
            </div>
          </div>
          <div className="sdg-grid">
            {[
              { l: 'Workers upskilled', v: String(t.workersUpskilled) },
              { l: 'Training hours completed', v: f1(t.trainingHours) },
              { l: 'Garments verified with human-in-the-loop inspection', v: String(k.inspections) },
            ].map((x) => (
              <div key={x.l} className="sdg-tile">
                <span className="sdg-value">{x.v}</span>
                <span className="sdg-label">{x.l}</span>
                <span className="sdg-flag">Simulated demonstration metric</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  }

  const a = alert(ds, scope);
  const par = pareto(ds, scope);
  const lines = lineBreakdown(ds, scope);
  const tr = trend(ds, scope).reverse();
  const investigate = (params: Record<string, string>) => navigate({ screen: 'QI-02', params: { days: String(days), ...params } });

  return (
    <div className="page">
      <PageHeader eyebrow="Verified inspections only" title="Quality overview"
        lede="Every number below is calculated from signed-off, human-verified inspections." actions={periodControl} />
      <div className="filter-bar">
        <label>Line
          <select value={lineId} onChange={(e) => setLineId(e.target.value as LineId | '')}>
            <option value="">All lines</option>
            {ds.ref.lines.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </label>
        <label>Defect type
          <select value={type} onChange={(e) => setType(e.target.value as DefectTypeId | '')}>
            <option value="">All defect types</option>
            {ds.ref.defectTypes.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </label>
        {(lineId || type) && <button className="btn btn-ghost btn-sm" onClick={() => { setLineId(''); setType(''); }}>Clear filters</button>}
        <span className="muted small filter-basis">Based on {k.inspections} verified inspections</span>
      </div>

      {a && (
        <div className="alert-banner" role="status">
          <Icon name="alert" size={20} />
          <div><b>{typeName(a.defectTypeId)} rising on {lineName(a.lineId)}</b><span>{a.current} verified defects, up {round1(a.upPct)}% against the previous period ({a.previous})</span></div>
          <button className="btn btn-primary btn-sm" onClick={() => investigate({ type: a.defectTypeId, line: a.lineId })}>Investigate <Icon name="arrow" size={15} /></button>
        </div>
      )}

      {kpiRow}

      <div className="grid-2 wide-left">
        <section className="card">
          <div className="card-head"><div><h2 className="card-title">Defects by type</h2><span className="muted small">Pareto of verified defects · select a type to investigate</span></div></div>
          {par.length === 0 ? <p className="empty">No verified defects match these filters.</p> : (
            <BarList onSelect={(t) => investigate({ type: t, ...(lineId ? { line: lineId } : {}) })}
              items={par.slice(0, 8).map((p, i) => ({ key: p.type, label: typeName(p.type), value: p.count, highlight: i === 0, note: `${Math.round(p.cumulativePct)}% cum.` }))} />
          )}
        </section>
        <section className="card">
          <div className="card-head"><div><h2 className="card-title">Defects per hundred units by line</h2><span className="muted small">Select a line to investigate its top defect</span></div></div>
          <BarList tone="warn" onSelect={(l) => { const t = lineTopType(ds, scope, l as LineId); if (t) investigate({ line: l, type: t }); }}
            items={lines.map((l) => ({ key: l.lineId, label: lineName(l.lineId), value: l.dhu ?? 0, display: f1(l.dhu), note: `${l.defects} defects` }))} />
        </section>
      </div>

      <div className="grid-2 wide-left">
        <section className="card">
          <div className="card-head"><div><h2 className="card-title">DHU trend</h2><span className="muted small">Rolling 7-day windows ending today</span></div></div>
          {tr.length > 1 ? <TrendChart points={tr.map((t, i) => ({ label: i === tr.length - 1 ? 'This wk' : `−${tr.length - 1 - i}w`, value: t.dhu }))} />
            : <p className="muted small">Choose a longer period to see a trend.</p>}
        </section>
        {agreementCard}
      </div>
    </div>
  );
}
