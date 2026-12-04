// INS-03 Inspection Record (Phase 2B §7): read-only AI-vs-verified comparison.
import { useState } from 'react';
import { signedOff } from '../data';
import { formatDay, inspectionTime } from '../app/format';
import { Icon } from '../app/Icon';
import { useApp } from '../app/state';
import { BackLink, VerdictTag } from '../app/ui';
import { annotationsFor, REASON_LABEL, STATE_META, type Annotation } from '../inspect/annotations';
import { SeverityTag } from '../inspect/dialogs';
import { GarmentViewer } from '../inspect/GarmentViewer';

type Layer = 'verified' | 'ai' | 'comparison';

export function Record() {
  const { ds, route } = useApp();
  const [layer, setLayer] = useState<Layer>('comparison');
  const [selected, setSelected] = useState<string | null>(null);
  const [bannerOpen, setBannerOpen] = useState(true);
  const id = route.params?.id;
  const origin = route.params?.origin ?? 'INS-01';
  const ins = signedOff(ds).find((i) => i.id === id);
  const fromInvestigation = origin === 'QI-02';
  const { id: _id, origin: _o, ...scope } = route.params ?? {};
  void _id; void _o;
  const backRoute = fromInvestigation ? { screen: 'QI-02' as const, params: scope } : { screen: 'INS-01' as const };
  const backLabel = fromInvestigation ? 'Back to investigation' : 'Back to Inspections';

  if (!ins) {
    return (
      <div className="page-narrow">
        <BackLink to={backRoute} label={backLabel} />
        <div className="card">
          <h1>This inspection is no longer available.</h1>
          <p className="muted">It may have been cleared by a demo reset.</p>
        </div>
      </div>
    );
  }

  const ref = ds.ref;
  const all = annotationsFor(ds, ins.id);
  const ai = all.filter((a) => a.kind === 'ai');
  const humans = all.filter((a) => a.kind === 'human');
  const counted = all.filter((a) => a.counted);
  const count = (s: string) => ai.filter((a) => a.state === s).length;
  const typeName = (t: string) => ref.defectTypes.find((x) => x.id === t)!.name;
  const zoneName = (z: string) => ref.zones.find((x) => x.id === z)!.name;
  const opName = (o?: string) => (o ? ref.operations.find((x) => x.id === o)!.name : '—');
  const inspector = ref.people.find((p) => p.id === ins.inspectorId)!;
  const image = ref.images.find((i) => i.id === ins.imageId)!;

  const viewAnnotations: Annotation[] =
    layer === 'verified' ? counted
      : layer === 'ai' ? ai.map((a) => ({ ...a, state: 'pending' as const, finalType: a.aiType!, finalSeverity: a.aiSeverity! }))
        : all;
  const dim = new Set(layer === 'verified' ? all.filter((a) => !a.counted).map((a) => a.id) : layer === 'ai' ? humans.map((a) => a.id) : []);
  const labelFor = (a: Annotation) => {
    if (layer === 'ai') return `${a.label} ${typeName(a.finalType)} ${Math.round((a.confidence ?? 0) * 100)}%`;
    if (a.state === 'corrected' && a.aiType !== a.finalType) return `${a.label} ${typeName(a.finalType)} (AI: ${typeName(a.aiType!)})`;
    return `${a.label} ${typeName(a.finalType)}`;
  };

  // What the inspector changed (derived from the decision and human layers)
  const changes = all.filter((a) => a.state !== 'confirmed' && a.state !== 'pending').map((a) => {
    if (a.state === 'corrected') {
      const parts = [a.aiType !== a.finalType && `type ${typeName(a.aiType!)} → ${typeName(a.finalType)}`, a.aiSeverity !== a.finalSeverity && `severity ${a.aiSeverity} → ${a.finalSeverity}`].filter(Boolean);
      return { a, text: `Corrected ${parts.join(', ')}` };
    }
    if (a.state === 'rejected') return { a, text: `Rejected ${typeName(a.aiType!)}${a.reason ? ` · ${REASON_LABEL[a.reason]}` : ''}` };
    return { a, text: `Added ${typeName(a.finalType)} · ${zoneName(a.zoneId)} (missed by AI)` };
  });

  return (
    <div className="record">
      <header className="record-hero">
        <div>
          <BackLink to={backRoute} label={backLabel} />
          <div className="record-title">
            <h1>{ins.garmentCode}</h1>
            <span className="verdict-big"><VerdictTag verdict={ins.verdict!} /></span>
            <span className="chip static"><Icon name="lock" size={13} /> Signed off · locked</span>
            {ins.origin === 'session' && <span className="badge">This session</span>}
          </div>
          <p>{inspector.name} · {formatDay(ins.dayOffset)} {inspectionTime(ins)} · {ref.lines.find((l) => l.id === ins.lineId)!.name} · {ref.styles.find((s) => s.id === ins.styleId)!.name}</p>
        </div>
      </header>

      {origin === 'signoff' && bannerOpen && (
        <div className="notice notice-success banner" role="status">
          <span><Icon name="check" size={16} /> Signed off. This inspection now counts toward verified quality data.</span>
          <button className="link" onClick={() => setBannerOpen(false)} aria-label="Dismiss">✕</button>
        </div>
      )}

      <section className="outcome">
        <div className="card">
          <h2 className="card-title">From AI suggestion to verified result</h2>
          <span className="muted small">Human verification is final. Only counted defects reach quality data.</span>
          <div className="outcome-flow">
            <div className="flow-box ai"><span className="num">{ai.length}</span><span>AI findings</span></div>
            <span className="flow-arrow"><Icon name="arrow" size={20} /></span>
            <div className="flow-box human">
              <span className="num">{count('confirmed')}·{count('corrected')}·{count('rejected')}·{humans.length}</span>
              <span>Confirmed · corrected · rejected · added</span>
            </div>
            <span className="flow-arrow"><Icon name="arrow" size={20} /></span>
            <div className="flow-box final"><span className="num">{counted.length}</span><span>Verified defects counted</span></div>
          </div>
        </div>
        <div className="card">
          <h2 className="card-title">What the inspector changed</h2>
          <span className="muted small">{changes.length ? 'Every change is recorded alongside the original AI output.' : 'All AI findings were confirmed as suggested.'}</span>
          <ul className="changes" style={{ marginTop: 12 }}>
            {changes.map(({ a, text }) => (
              <li key={a.id}><span className={`marker marker-${a.state}`}>{STATE_META[a.state].glyph}</span><b>{a.label}</b>{text}</li>
            ))}
          </ul>
        </div>
      </section>

      <div className="record-grid">
        <section aria-label="Garment">
          <div className="segmented layer-switch" role="radiogroup" aria-label="Layer">
            {([['comparison', 'Comparison'], ['verified', 'Verified result'], ['ai', 'AI original']] as const).map(([k, l]) => (
              <button key={k} role="radio" aria-checked={layer === k} className={layer === k ? 'on' : ''} onClick={() => setLayer(k)}>{l}</button>
            ))}
          </div>
          <GarmentViewer image={image} annotations={viewAnnotations} mode="record" selectedId={selected} onSelect={setSelected} labelFor={labelFor}
            stageBadge={<span className={`stage-badge ${layer === 'ai' ? 'ai' : ''}`}>
              {layer === 'ai' ? "Simulated AI's original output" : layer === 'verified' ? `${counted.length} verified defect${counted.length === 1 ? '' : 's'}` : 'AI vs human, all findings'}
            </span>} />
        </section>

        <section aria-label="Findings comparison" className="table-wrap">
          {all.length === 0 ? <p className="empty">No AI findings or human-added defects on this garment.</p> : (
            <table className="cmp-table">
              <thead>
                <tr><th>ID</th><th>AI prediction</th><th>Human decision</th><th>Final result</th><th>Operation</th><th>Counted</th></tr>
              </thead>
              <tbody>
                {all.map((a) => (
                  <tr key={a.id} className={`${dim.has(a.id) ? 'dim' : ''} ${selected === a.id ? 'selected' : ''}`} onClick={() => setSelected(a.id)}>
                    <td data-label="ID"><span className="row-title"><span className={`marker marker-${a.state}`}>{STATE_META[a.state].glyph}</span>{a.label}</span></td>
                    <td data-label="AI prediction">
                      {a.kind === 'ai'
                        ? <span className="cell-stack">{typeName(a.aiType!)}<span><SeverityTag severity={a.aiSeverity!} /> <span className="muted">{Math.round(a.confidence! * 100)}%</span></span></span>
                        : <span className="muted">Not detected by AI</span>}
                    </td>
                    <td data-label="Human decision"><span className={`state-pill ${a.state}`}>{STATE_META[a.state].label}{a.reason ? ` · ${REASON_LABEL[a.reason]}` : ''}</span></td>
                    <td data-label="Final result">{a.counted ? <span className="cell-stack">{typeName(a.finalType)}<SeverityTag severity={a.finalSeverity} /></span> : <span className="muted">Not counted</span>}</td>
                    <td data-label="Operation">{a.counted ? opName(a.operationId) : '—'}</td>
                    <td data-label="Counted">{a.counted ? <span className="counted-yes">✓ Yes</span> : <span className="counted-no">No</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>
    </div>
  );
}
