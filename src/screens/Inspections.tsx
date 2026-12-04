// INS-01 Inspections (Phase 2B §5): start, resume draft, recent inspections — presented as an inspection dashboard.
import { useState } from 'react';
import {
  agreement, allVerified, discardDraft, draftOf, kpis, pareto, recentForInspector, round1, signedOff, unreviewedCount,
} from '../data';
import { Sparkline } from '../app/charts';
import { formatDay, formatLongDate, inspectionTime } from '../app/format';
import { Icon } from '../app/Icon';
import { useApp } from '../app/state';
import { ConfirmDialog, VerdictTag } from '../app/ui';
import { Thumb } from '../inspect/Thumb';

export function Inspections() {
  const { ds, setDs, navigate } = useApp();
  const [dialog, setDialog] = useState<null | 'draftExists' | 'discard'>(null);
  const inspector = ds.ref.people.find((p) => p.id === 'INS-L3')!;
  const line = ds.ref.lines.find((l) => l.id === inspector.lineId)!;
  const draft = draftOf(ds);
  const recent = recentForInspector(ds, inspector.id);
  const defectsBy = new Map<string, number>();
  for (const v of allVerified(ds)) defectsBy.set(v.inspectionId, (defectsBy.get(v.inspectionId) ?? 0) + 1);
  const styleName = (id: string) => ds.ref.styles.find((s) => s.id === id)!.name;
  const img = (id: string) => ds.ref.images.find((i) => i.id === id)!;
  const newestId = recent[0]?.origin === 'session' ? recent[0].id : null;

  // Derived dashboard figures (Line 3)
  const week = kpis(ds, { days: 7, lineId: line.id });
  const month = kpis(ds, { days: 28, lineId: line.id });
  const factory = kpis(ds, { days: 28 });
  const agr = agreement(ds, { days: 28, lineId: line.id });
  const top = pareto(ds, { days: 28, lineId: line.id }).slice(0, 5);
  const typeName = (t: string) => ds.ref.defectTypes.find((x) => x.id === t)!.name;
  const lineIns = signedOff(ds).filter((i) => i.lineId === line.id);
  const lineDefects = allVerified(ds).filter((v) => lineIns.some((i) => i.id === v.inspectionId));
  const days = Array.from({ length: 14 }, (_, k) => k - 13);
  const dailyIns = days.map((d) => lineIns.filter((i) => i.dayOffset === d).length);
  const insOffset = new Map(lineIns.map((i) => [i.id, i.dayOffset]));
  const dailyDef = days.map((d) => lineDefects.filter((v) => insOffset.get(v.inspectionId) === d).length);
  const totalAI = agr.aiFindings + agr.humanAdded;
  const seg = [
    { label: 'Confirmed', n: agr.confirmed, c: 'var(--ann-confirmed)' },
    { label: 'Corrected', n: agr.corrected, c: 'var(--ann-corrected)' },
    { label: 'Rejected', n: agr.rejected, c: 'var(--ann-rejected)' },
    { label: 'Missed by AI, added', n: agr.humanAdded, c: 'var(--ann-added)' },
  ];

  const start = () => (draft ? setDialog('draftExists') : navigate({ screen: 'INS-02' }));
  const resume = () => navigate({ screen: 'INS-02' });

  return (
    <div className="dash">
      <section className="hero" aria-label="AI-assisted inspection">
        <div>
          <div className="eyebrow">{line.name} · {inspector.shift} · {formatLongDate(0)}</div>
          <h1>AI spots the defects.<br /><em>You verify every finding.</em></h1>
          <p>
            The simulated AI flags and localises garment defects in seconds. You confirm, correct or reject each one,
            and add anything it missed. Only verified results count toward quality analytics and training.
          </p>
          <div className="hero-actions">
            <button className="btn btn-primary btn-lg" onClick={start}><Icon name="scan" size={20} /> Start inspection</button>
            <span className="muted small">Welcome back, {inspector.name.split(' ')[0]}</span>
          </div>
        </div>
        <ol className="pipeline" aria-label="How it works">
          {[
            { icon: 'scan', t: 'Capture', d: 'Select the garment to inspect', cls: '' },
            { icon: 'target', t: 'AI detects', d: 'Defects located with confidence scores', cls: '' },
            { icon: 'user', t: 'You verify', d: 'Confirm, correct, reject, add missed', cls: 'human' },
            { icon: 'chart', t: 'Insight', d: 'Verified data drives quality & training', cls: '' },
          ].map((s, i) => (
            <li key={s.t} className={`pipe-step ${s.cls}`}>
              <span className="pipe-num">0{i + 1}</span>
              <span className="pipe-icon"><Icon name={s.icon} size={18} /></span>
              <strong>{s.t}</strong>
              <span>{s.d}</span>
            </li>
          ))}
        </ol>
      </section>

      {draft && (
        <section className="card draft-card" aria-label="Unfinished inspection">
          <Thumb image={img(draft.imageId)} />
          <div className="grow">
            <div className="eyebrow">Unfinished inspection</div>
            <div><strong>{draft.garmentCode}</strong> · {line.name} · {styleName(draft.styleId)}</div>
            <div className="muted small">
              {draft.status === 'draftAnalysing' ? 'Analysing…' : `In review · ${unreviewedCount(ds)} AI finding(s) left to review`}
            </div>
          </div>
          <div className="row-actions">
            <button className="btn btn-secondary" onClick={() => setDialog('discard')}>Discard</button>
            <button className="btn btn-primary" onClick={resume}>Resume <Icon name="arrow" size={16} /></button>
          </div>
        </section>
      )}

      <section className="kpis" aria-label={`${line.name} at a glance`}>
        <div className="card kpi">
          <div className="kpi-label"><Icon name="scan" size={15} /> Inspections · 7 days</div>
          <div className="kpi-value">{week.inspections}</div>
          <div className="kpi-sub">{line.name} · {dailyIns.slice(-2, -1)[0]} yesterday{week.sessionInspections ? ` · ${week.sessionInspections} today` : ''}</div>
        </div>
        <div className="card kpi">
          <div className="kpi-label"><Icon name="layers" size={15} /> Verified defects · 7 days</div>
          <div className="kpi-value">{week.defects}<small>DHU {round1(week.dhu ?? 0)}</small></div>
          <div className="kpi-sub">Human-verified only</div>
          <Sparkline values={dailyDef} colour="var(--warning)" />
        </div>
        <div className="card kpi">
          <div className="kpi-label"><Icon name="shield" size={15} /> AI–human agreement</div>
          <div className="kpi-value">{round1(agr.agreementRate ?? 0)}<small>%</small></div>
          <div className="kpi-sub">{agr.confirmed} of {totalAI} findings confirmed as-is · 4 weeks</div>
        </div>
        <div className="card kpi">
          <div className="kpi-label"><Icon name="chart" size={15} /> {line.name} DHU · 4 weeks</div>
          <div className="kpi-value">{round1(month.dhu ?? 0)}</div>
          <div className="kpi-sub">Factory {round1(factory.dhu ?? 0)} · <span className="up">▲ above average</span></div>
        </div>
      </section>

      <div className="dash-grid">
        <section className="card" aria-labelledby="recent-h">
          <div className="card-head">
            <div>
              <h2 id="recent-h" className="card-title">Recent inspections</h2>
              <span className="muted small">Signed-off and locked · newest first</span>
            </div>
          </div>
          {recent.length === 0 ? (
            <p className="empty">No signed-off inspections yet. Start your first inspection.</p>
          ) : (
            <ul className="list">
              {recent.map((i) => {
                const n = defectsBy.get(i.id) ?? 0;
                return (
                  <li key={i.id}>
                    <button className={`list-row ${i.id === newestId ? 'highlight' : ''}`}
                      onClick={() => navigate({ screen: 'INS-03', params: { id: i.id, origin: 'INS-01' } })}>
                      <Thumb image={img(i.imageId)} />
                      <span className="row-main">
                        <span className="row-title">{i.garmentCode}{i.origin === 'session' && <span className="badge">This session</span>}</span>
                        <span className="muted small">{line.name} · {styleName(i.styleId)}</span>
                      </span>
                      <span className="row-meta">
                        <span className={`defect-pill ${n ? 'has' : ''}`}>{n === 0 ? 'No defects' : `${n} defect${n > 1 ? 's' : ''}`}</span>
                        <VerdictTag verdict={i.verdict!} />
                      </span>
                      <span className="row-time">{formatDay(i.dayOffset)}<br />{inspectionTime(i)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <div className="dash-side">
          <section className="card" aria-labelledby="ver-h">
            <h2 id="ver-h" className="card-title">How human review changed AI results</h2>
            <span className="muted small">{line.name} · last 4 weeks · {agr.aiFindings} AI findings reviewed</span>
            <div className="stackbar" role="img" aria-label="Review outcomes">
              {seg.map((s) => <span key={s.label} style={{ width: `${totalAI ? (s.n / totalAI) * 100 : 0}%`, background: s.c }} title={`${s.label}: ${s.n}`} />)}
            </div>
            <div className="legend-list">
              {seg.map((s) => <div key={s.label}><span className="dot" style={{ background: s.c }} />{s.label}<b>{s.n}</b></div>)}
            </div>
            <p className="insight">
              Inspectors <strong>corrected or rejected {agr.corrected + agr.rejected}</strong> AI suggestions and
              <strong> caught {agr.humanAdded} defects</strong> the AI missed. Only verified results reach quality data.
            </p>
          </section>

          <section className="card" aria-labelledby="top-h">
            <h2 id="top-h" className="card-title">Top verified defects · {line.name}</h2>
            <span className="muted small">Last 4 weeks</span>
            <div className="bars" style={{ marginTop: 14 }}>
              {top.map((t) => (
                <div key={t.type} className="bar-row">
                  <span>{typeName(t.type)}</span>
                  <span className="bar-track"><span className="bar-fill" style={{ width: `${(t.count / top[0].count) * 100}%` }} /></span>
                  <b>{t.count}</b>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      {dialog === 'draftExists' && (
        <ConfirmDialog
          title="You have an unfinished inspection"
          body="Resume it, or discard it and start a new one. Discarded drafts never count toward quality data."
          onClose={() => setDialog(null)}
          actions={[
            { label: 'Cancel', onClick: () => setDialog(null) },
            { label: 'Discard and start new', kind: 'danger', onClick: () => { setDs(discardDraft); setDialog(null); navigate({ screen: 'INS-02' }); } },
            { label: 'Resume', kind: 'primary', onClick: () => { setDialog(null); resume(); } },
          ]}
        />
      )}
      {dialog === 'discard' && (
        <ConfirmDialog
          title="Discard this inspection?"
          body="The draft and its decisions will be removed. It never counted toward quality data."
          onClose={() => setDialog(null)}
          actions={[
            { label: 'Cancel', onClick: () => setDialog(null) },
            { label: 'Discard', kind: 'danger', onClick: () => { setDs(discardDraft); setDialog(null); } },
          ]}
        />
      )}
    </div>
  );
}
