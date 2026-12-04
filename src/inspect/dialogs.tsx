import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { DefectTypeId, GarmentImage, Region, Severity, Verdict, ZoneId } from '../data';
import { centre, contains, DEMO_CONFIG } from '../data';
import { useApp } from '../app/state';
import type { Annotation } from './annotations';
import { SEVERITY_META, STATE_META } from './annotations';

export function Modal({ title, children, onClose, footer }: { title: string; children: ReactNode; onClose: () => void; footer: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} className="dialog dialog-wide" onClose={onClose} aria-labelledby="modal-title">
      <h2 id="modal-title">{title}</h2>
      <div className="dialog-content">{children}</div>
      <div className="dialog-actions">{footer}</div>
    </dialog>
  );
}

export function SeverityPicker({ value, onChange }: { value: Severity | null; onChange: (s: Severity) => void }) {
  return (
    <div className="segmented" role="radiogroup" aria-label="Severity">
      {(['critical', 'major', 'minor'] as const).map((s) => (
        <button key={s} type="button" role="radio" aria-checked={value === s} className={value === s ? 'on' : ''} onClick={() => onChange(s)}>
          <span aria-hidden>{SEVERITY_META[s].icon}</span> {SEVERITY_META[s].label}
        </button>
      ))}
    </div>
  );
}

export function SeverityTag({ severity }: { severity: Severity }) {
  return <span className={`sev sev-${severity}`}><span aria-hidden>{SEVERITY_META[severity].icon}</span> {SEVERITY_META[severity].label}</span>;
}

export function zoneAt(image: GarmentImage, region: Region): ZoneId | null {
  const c = centre(region);
  return image.zoneRegions.find((z) => contains(z.region, { x: c.x, y: c.y, w: 0, h: 0 }))?.zoneId ?? null;
}

export interface LabelValues { defectTypeId: DefectTypeId | null; severity: Severity | null; zoneId: ZoneId | null; note: string }

/** Label dialog for adding or editing a human-added finding (c-I7/c-I9). */
export function LabelDialog(props: {
  title: string; initial: LabelValues; error?: string | null; onCancel: () => void; onSave: (v: LabelValues) => void; onRedraw?: () => void;
}) {
  const { ds } = useApp();
  const [v, setV] = useState<LabelValues>(props.initial);
  const ok = v.defectTypeId && v.severity && v.zoneId;
  return (
    <Modal title={props.title} onClose={props.onCancel} footer={<>
      {props.onRedraw && <button className="btn btn-secondary mr-auto" onClick={props.onRedraw}>Redraw area</button>}
      <button className="btn btn-secondary" onClick={props.onCancel}>Cancel</button>
      <button className="btn btn-primary" disabled={!ok} onClick={() => props.onSave(v)}>{props.onRedraw ? 'Save' : 'Add'}</button>
    </>}>
      {props.error && <div className="notice notice-error" role="alert">{props.error}</div>}
      <label className="field">Defect type *
        <select value={v.defectTypeId ?? ''} onChange={(e) => setV({ ...v, defectTypeId: e.target.value as DefectTypeId })}>
          <option value="" disabled>Choose a defect type</option>
          {ds.ref.defectTypes.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      </label>
      <div className="field">Severity *<SeverityPicker value={v.severity} onChange={(s) => setV({ ...v, severity: s })} /></div>
      <label className="field">Zone *
        <select value={v.zoneId ?? ''} onChange={(e) => setV({ ...v, zoneId: e.target.value as ZoneId })}>
          <option value="" disabled>Choose a zone</option>
          {ds.ref.zones.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}
        </select>
      </label>
      <label className="field">Note (optional)
        <input value={v.note} onChange={(e) => setV({ ...v, note: e.target.value })} maxLength={140} />
      </label>
    </Modal>
  );
}

/** INS-02 state d: sign-off dialog [E V-3, V-4, V-5]. */
export function SignOffDialog(props: {
  garmentCode: string; lineName: string; styleName: string; annotations: Annotation[];
  onCancel: () => void; onSignOff: (v: Verdict) => void;
}) {
  const { ds } = useApp();
  const [verdict, setVerdict] = useState<Verdict | null>(null); // no default [E V-4]
  const counted = props.annotations.filter((a) => a.counted);
  const ai = props.annotations.filter((a) => a.kind === 'ai');
  const count = (s: string) => ai.filter((a) => a.state === s).length;
  const typeName = (t: DefectTypeId) => ds.ref.defectTypes.find((x) => x.id === t)!.name;
  const zoneName = (z: ZoneId) => ds.ref.zones.find((x) => x.id === z)!.name;
  const critical = counted.filter((a) => a.finalSeverity === 'critical').length;
  return (
    <Modal title="Sign off inspection" onClose={props.onCancel} footer={<>
      <button className="btn btn-secondary" onClick={props.onCancel}>Back to review</button>
      <button className="btn btn-primary" disabled={!verdict} onClick={() => verdict && props.onSignOff(verdict)}>Sign off</button>
    </>}>
      <p className="muted">{props.garmentCode} · {props.lineName} · {props.styleName}</p>
      <h3 className="h3">Verified defects ({counted.length})</h3>
      <div className="sev-summary">
        {(['critical', 'major', 'minor'] as const).map((s) => (
          <span key={s}><SeverityTag severity={s} /> {counted.filter((a) => a.finalSeverity === s).length}</span>
        ))}
      </div>
      {counted.length > 0 ? (
        <ul className="plain-list">
          {counted.map((a) => (
            <li key={a.id}><span className={`marker marker-${a.state}`}>{STATE_META[a.state].glyph}</span> <strong>{a.label}</strong> {typeName(a.finalType)} · {zoneName(a.zoneId)}</li>
          ))}
        </ul>
      ) : <p className="muted">No verified defects.</p>}
      <p className="muted small">
        AI findings {ai.length}: Confirmed {count('confirmed')} · Corrected {count('corrected')} · Rejected {count('rejected')} · Human-added {props.annotations.filter((a) => a.kind === 'human').length}
      </p>
      <h3 className="h3">Verdict</h3>
      <div className="segmented verdicts" role="radiogroup" aria-label="Verdict">
        {(['pass', 'rework', 'reject'] as const).map((v) => (
          <button key={v} type="button" role="radio" aria-checked={verdict === v} className={`${verdict === v ? 'on' : ''} v-${v}`} onClick={() => setVerdict(v)}>
            {v === 'pass' ? '✓ Pass' : v === 'rework' ? '↻ Rework' : '✕ Reject'}
          </button>
        ))}
      </div>
      {verdict === 'pass' && critical > 0 && (
        <div className="notice notice-warn">This garment has {critical} critical defect{critical > 1 ? 's' : ''}. Confirm Pass?</div>
      )}
      <p className="notice">Signed-off inspections are final and are added to verified quality data.</p>
    </Modal>
  );
}

export const LOW = DEMO_CONFIG.LOW_CONFIDENCE;
