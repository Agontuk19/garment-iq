// INS-02 Inspection Workspace (Phase 2B §6): Setup → Analysing → Review → Sign-off.
import { useEffect, useMemo, useState } from 'react';
import {
  addHumanFinding, clearDecision, completeAnalysis, decide, DEMO_CONFIG, discardDraft, draftOf, removeHumanFinding,
  signOff, startInspection, unreviewedCount, updateHumanFinding, type LineId, type Region,
} from '../data';
import { Ring } from '../app/charts';
import { Icon } from '../app/Icon';
import { useApp } from '../app/state';
import { BackLink, ConfirmDialog, SimulatedNote } from '../app/ui';
import { GarmentPicture } from '../inspect/Thumb';
import { annotationsFor } from '../inspect/annotations';
import { LabelDialog, SignOffDialog, zoneAt, type LabelValues } from '../inspect/dialogs';
import { FindingCard } from '../inspect/FindingCard';
import { GarmentViewer } from '../inspect/GarmentViewer';

const STEPS = ['Setup', 'Analysing', 'Review', 'Sign-off'] as const;
const nowTime = () => new Date().toTimeString().slice(0, 5);

type LabelState = { mode: 'add'; region: Region; error?: string } | { mode: 'edit'; id: string; region: Region; values: LabelValues; error?: string };

export function Workspace() {
  const { ds, setDs, navigate } = useApp();
  const inspector = ds.ref.people.find((p) => p.id === 'INS-L3')!;
  const draft = draftOf(ds);

  // Setup selections (kept if analysis is cancelled)
  const [lineId, setLineId] = useState<LineId>(draft?.lineId ?? inspector.lineId!);
  const line = ds.ref.lines.find((l) => l.id === lineId)!;
  const styleId = line.currentStyleId;
  const [imageId, setImageId] = useState<string | null>(draft?.imageId ?? null);
  const gallery = ds.ref.images.filter((i) => i.styleId === styleId && i.roles.includes('gallery')).sort((a, b) => a.galleryPosition! - b.galleryPosition!);

  const [selected, setSelected] = useState<string | null>(null);
  const [drawing, setDrawing] = useState<null | { editId?: string; values?: LabelValues }>(null);
  const [label, setLabel] = useState<LabelState | null>(null);
  const [showRejected, setShowRejected] = useState(true);
  const [signing, setSigning] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const step = !draft ? 0 : draft.status === 'draftAnalysing' ? 1 : signing ? 3 : 2;

  // Simulated analysis: fixed 2.0 s [A #4], with a three-stage progress checklist.
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    if (draft?.status !== 'draftAnalysing') return;
    setPhase(0);
    const third = DEMO_CONFIG.ANALYSIS_MS / 3;
    const timers = [1, 2].map((n) => window.setTimeout(() => setPhase(n), third * n));
    const t = window.setTimeout(() => setDs(completeAnalysis), DEMO_CONFIG.ANALYSIS_MS);
    return () => { window.clearTimeout(t); timers.forEach(window.clearTimeout); };
  }, [draft?.status, draft?.id, setDs]);

  const annotations = useMemo(() => (draft && draft.status === 'draftReview' ? annotationsFor(ds, draft.id) : []), [ds, draft]);
  const ai = annotations.filter((a) => a.kind === 'ai');
  const humans = annotations.filter((a) => a.kind === 'human');
  const left = draft?.status === 'draftReview' ? unreviewedCount(ds) : 0;
  const image = ds.ref.images.find((i) => i.id === (draft?.imageId ?? imageId)) ?? null;

  const run = () => {
    if (!imageId) return;
    setDs((d) => startInspection(d, { lineId, styleId, imageId, inspectorId: inspector.id }));
  };
  const cancelAnalysis = () => setDs(discardDraft);

  const onDraw = (region: Region) => {
    if (region.w < DEMO_CONFIG.DRAW_MIN || region.h < DEMO_CONFIG.DRAW_MIN) { setNotice('Area too small. Drag a larger box around the defect.'); return; }
    setNotice(null);
    if (drawing?.editId) setLabel({ mode: 'edit', id: drawing.editId, region, values: drawing.values! });
    else setLabel({ mode: 'add', region });
    setDrawing(null);
  };

  const saveLabel = (v: LabelValues) => {
    if (!label || !v.defectTypeId || !v.severity || !v.zoneId) return;
    const payload = { defectTypeId: v.defectTypeId, severity: v.severity, zoneId: v.zoneId, region: label.region, note: v.note || undefined };
    if (label.mode === 'add') {
      const res = addHumanFinding(ds, payload);
      if (res.status === 'blockedDuplicate') { setLabel({ ...label, error: `This area is already marked as ${res.existingLabel}. Review ${res.existingLabel} instead.` }); return; }
      if (res.status === 'tooSmall') { setLabel(null); setNotice('Area too small.'); return; }
      setDs(() => res.dataset);
      setSelected(res.finding.id);
      setNotice(res.advisory ? `This overlaps rejected finding ${res.advisory.overlapsRejected}. If its location was right but its type was wrong, use Reclassify on ${res.advisory.overlapsRejected} instead.` : null);
    } else {
      const res = updateHumanFinding(ds, label.id, payload);
      if (res.status === 'blockedDuplicate') { setLabel({ ...label, error: `This area is already marked as ${res.existingLabel}.` }); return; }
      if (res.status === 'updated') setDs(() => res.dataset);
    }
    setLabel(null);
  };

  const exit = () => navigate({ screen: 'INS-01' });

  return (
    <div className="workspace">
      <BackLink to={{ screen: 'INS-01' }} label={step === 2 ? 'Back to Inspections · draft is kept' : 'Back to Inspections'} />
      <div className="workflow-bar">
        <ol className="steps" aria-label="Progress">
          {STEPS.map((s, i) => <li key={s} className={i === step ? 'current' : i < step ? 'done' : ''} aria-current={i === step ? 'step' : undefined}>{s}</li>)}
        </ol>
        <div className="chips ctx-chips">
          <span className="chip static">{line.name}</span>
          <span className="chip static">{ds.ref.styles.find((s) => s.id === styleId)!.name}</span>
          {draft && <span className="chip static">Garment {draft.garmentCode}</span>}
        </div>
        {step === 0 && <button className="btn btn-secondary" onClick={exit}>Cancel</button>}
        {step === 2 && <button className="btn btn-secondary" onClick={exit}>Save &amp; exit</button>}
      </div>

      <div className="ws-grid">
        <section className="ws-viewer" aria-label="Garment">
          {drawing && (
            <div className="draw-banner" role="status">
              Drag to mark the {drawing.editId ? 'new area' : 'missed defect'} · <button className="link" onClick={() => setDrawing(null)}>Cancel</button>
            </div>
          )}
          {image ? (
            <GarmentViewer
              image={image}
              annotations={annotations}
              mode={step === 0 || step === 1 ? 'preview' : drawing ? 'draw' : 'review'}
              analysing={step === 1}
              selectedId={selected}
              onSelect={setSelected}
              onDraw={onDraw}
              showRejected={showRejected}
              labelFor={(a) => (a.confidence !== undefined && a.state === 'pending' ? `${a.label} ${Math.round(a.confidence * 100)}%` : a.label)}
              stageBadge={step === 1 ? <span className="stage-badge ai">Simulated AI scanning…</span>
                : step >= 2 ? <span className="stage-badge">{ai.length} AI finding{ai.length === 1 ? '' : 's'} · {humans.length} added by you</span>
                  : <span className="stage-badge">Sample {image.garmentCode} · preview</span>}
              toolbarExtra={step === 2 && <>
                <label className="toggle"><input type="checkbox" checked={showRejected} onChange={(e) => setShowRejected(e.target.checked)} /> Show rejected</label>
                <button className="btn btn-sm btn-primary" onClick={() => { setDrawing({}); setNotice(null); }} disabled={!!drawing}>＋ Add missed defect</button>
              </>}
            />
          ) : (
            <div className="viewer-empty">
              <div><Icon name="scan" size={40} /><p>Select a garment sample to begin.<br /><span className="small">The simulated AI will scan it for defects.</span></p></div>
            </div>
          )}
        </section>

        <section className="ws-panel" aria-label="Side panel">
          {step === 0 && (
            <div className="panel-head"><h2>New inspection</h2><p>Choose the line and the garment to inspect.</p></div>
          )}
          {step === 0 && (
            <div className="panel-body">
              <div className="how"><Icon name="target" size={18} /><span>The simulated AI suggests defects with confidence scores. You review every suggestion before the result counts.</span></div>
              <label className="field">Line
                <select value={lineId} onChange={(e) => { setLineId(e.target.value as LineId); setImageId(null); }}>
                  {ds.ref.lines.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
              </label>
              <label className="field">Style / order
                <select value={styleId} disabled><option value={styleId}>{ds.ref.styles.find((s) => s.id === styleId)!.name}</option></select>
              </label>
              <div className="field">Garment sample</div>
              <div className="gallery">
                {gallery.map((g) => (
                  <button key={g.id} className={`gallery-card ${imageId === g.id ? 'on' : ''}`} onClick={() => setImageId(g.id)} aria-pressed={imageId === g.id}>
                    <span className="art"><GarmentPicture image={g} /></span>
                    <span>Sample {g.garmentCode}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="panel-body analysing" role="status">
              <SimulatedNote />
              <h2>Analysing garment {draft?.garmentCode}</h2>
              <div className="progress"><span /></div>
              <ul className="checklist">
                {['Detecting defects', 'Localising regions', 'Scoring confidence'].map((t, i) => (
                  <li key={t} className={phase > i ? 'done' : phase === i ? 'active' : ''}><span className="tick">{phase > i ? '✓' : ''}</span>{t}</li>
                ))}
              </ul>
              <p className="muted small">Suggestions only. Nothing counts until you verify it.</p>
            </div>
          )}

          {step >= 2 && (
            <div className="panel-head review-head">
              <Ring value={ai.length - left} total={ai.length} size={58} stroke={6} label={`${ai.length - left}/${ai.length}`} />
              <div>
                <h2>Review AI findings</h2>
                <div className="review-stats">
                  <span className="stat-chip"><span className="dot" style={{ background: 'var(--ann-ai)' }} />{left} to review</span>
                  <span className="stat-chip"><span className="dot" style={{ background: 'var(--ann-confirmed)' }} />{ai.filter((a) => a.state === 'confirmed').length} confirmed</span>
                  <span className="stat-chip"><span className="dot" style={{ background: 'var(--ann-corrected)' }} />{ai.filter((a) => a.state === 'corrected').length} corrected</span>
                  <span className="stat-chip"><span className="dot" style={{ background: 'var(--ann-rejected)' }} />{ai.filter((a) => a.state === 'rejected').length} rejected</span>
                  <span className="stat-chip"><span className="dot" style={{ background: 'var(--ann-added)' }} />{humans.length} added</span>
                </div>
              </div>
            </div>
          )}
          {step >= 2 && (
            <div className="panel-body findings">
              {notice && <div className="notice notice-warn" role="status">{notice}</div>}
              {ai.length === 0 && <p className="empty">The simulated AI found no defects. Add any missed defect, or sign off.</p>}
              {[...ai, ...humans].map((a, idx) => (
                <FindingCard key={a.id} a={a} index={idx} selected={selected === a.id} onSelect={() => setSelected(a.id)} actions={{
                  confirm: () => setDs((d) => decide(d, { aiFindingId: a.id, action: 'confirm' })),
                  reject: (reason, reasonText) => setDs((d) => decide(d, { aiFindingId: a.id, action: 'reject', reason, reasonText })),
                  correct: (t, s) => setDs((d) => decide(d, { aiFindingId: a.id, action: 'correct', newDefectTypeId: t !== a.aiType ? t : undefined, newSeverity: s !== a.aiSeverity ? s : undefined })),
                  change: () => setDs((d) => clearDecision(d, a.id)),
                  editHuman: () => setLabel({ mode: 'edit', id: a.id, region: a.region, values: { defectTypeId: a.finalType, severity: a.finalSeverity, zoneId: a.zoneId, note: a.note ?? '' } }),
                  deleteHuman: () => setConfirmDelete(a.id),
                }} />
              ))}
            </div>
          )}

          <div className="panel-footer">
            {step === 0 && (
              <>
                {!imageId && <span className="signoff-hint">Select a garment sample to continue.</span>}
                <button className="btn btn-primary btn-block btn-lg" disabled={!imageId} onClick={run}><Icon name="target" size={18} /> Run AI analysis</button>
              </>
            )}
            {step === 1 && <button className="btn btn-secondary btn-block" onClick={cancelAnalysis}>Cancel</button>}
            {step >= 2 && (
              <>
                {left > 0 && <span className="signoff-hint">Review {left} more AI finding{left > 1 ? 's' : ''} to sign off</span>}
                <button className="btn btn-primary btn-block btn-lg" disabled={left > 0} onClick={() => setSigning(true)}><Icon name="shield" size={18} /> Sign off inspection</button>
              </>
            )}
          </div>
        </section>
      </div>

      {label && (
        <LabelDialog
          title={label.mode === 'add' ? 'Label missed defect' : `Edit ${annotations.find((a) => a.id === label.id)?.label ?? ''}`}
          initial={label.mode === 'add' ? { defectTypeId: null, severity: null, zoneId: image ? zoneAt(image, label.region) : null, note: '' } : label.values}
          error={label.error}
          onCancel={() => setLabel(null)}
          onSave={saveLabel}
          onRedraw={label.mode === 'edit' ? () => { setDrawing({ editId: label.id, values: label.values }); setLabel(null); } : undefined}
        />
      )}
      {confirmDelete && (
        <ConfirmDialog title="Delete this added defect?" body="It will be removed from this inspection." onClose={() => setConfirmDelete(null)}
          actions={[{ label: 'Cancel', onClick: () => setConfirmDelete(null) },
            { label: 'Delete', kind: 'danger', onClick: () => { setDs((d) => removeHumanFinding(d, confirmDelete)); setConfirmDelete(null); } }]} />
      )}
      {signing && draft && (
        <SignOffDialog
          garmentCode={draft.garmentCode} lineName={line.name} styleName={ds.ref.styles.find((s) => s.id === draft.styleId)!.name}
          annotations={annotations}
          onCancel={() => setSigning(false)}
          onSignOff={(v) => {
            const id = draft.id;
            setDs((d) => signOff(d, v, nowTime()));
            setSigning(false);
            navigate({ screen: 'INS-03', params: { id, origin: 'signoff' } });
          }}
        />
      )}
    </div>
  );
}
