// SC-3 Finding Card (review variant).
import { useState } from 'react';
import type { DefectTypeId, RejectReason, Severity } from '../data';
import { Ring } from '../app/charts';
import { useApp } from '../app/state';
import type { Annotation } from './annotations';
import { REASON_LABEL, STATE_META } from './annotations';
import { LOW, SeverityPicker, SeverityTag } from './dialogs';

export interface CardActions {
  confirm: () => void;
  reject: (reason?: RejectReason, text?: string) => void;
  correct: (t: DefectTypeId, s: Severity) => void;
  change: () => void;
  editHuman: () => void;
  deleteHuman: () => void;
}

export function FindingCard({ a, selected, onSelect, actions, index = 0 }: { a: Annotation; selected: boolean; onSelect: () => void; actions: CardActions; index?: number }) {
  const { ds } = useApp();
  const [editor, setEditor] = useState<null | 'reject' | 'correct'>(null);
  const [reason, setReason] = useState<RejectReason | null>(null);
  const [reasonText, setReasonText] = useState('');
  const [type, setType] = useState<DefectTypeId>(a.finalType);
  const [sev, setSev] = useState<Severity>(a.finalSeverity);
  const typeName = (t: DefectTypeId) => ds.ref.defectTypes.find((x) => x.id === t)!.name;
  const zoneName = ds.ref.zones.find((z) => z.id === a.zoneId)!.name;
  const low = a.confidence !== undefined && a.confidence < LOW;
  const pct = a.confidence !== undefined ? Math.round(a.confidence * 100) : 0;

  const stateLine =
    a.state === 'pending' ? 'Awaiting your review'
      : a.state === 'confirmed' ? 'Confirmed by you'
        : a.state === 'rejected' ? `Rejected${a.reason ? ` · ${REASON_LABEL[a.reason]}` : ''}`
          : a.state === 'added' ? 'Added by you · missed by AI'
            : `Corrected · AI ${typeName(a.aiType!)} ${a.aiSeverity} → ${typeName(a.finalType)} ${a.finalSeverity}`;
  const unchanged = type === a.aiType && sev === a.aiSeverity;

  return (
    <div className={`finding sev-${a.finalSeverity}-card ${selected ? 'selected' : ''} state-${a.state}`} onClick={onSelect} style={{ animationDelay: `${index * 60}ms` }}>
      <div className="finding-top">
        <div className="finding-title">
          <strong>
            <span className={`marker marker-${a.state}`} aria-hidden>{STATE_META[a.state].glyph}</span>
            <span className={a.state === 'rejected' ? 'strike' : ''}>{a.label}</span>
            <span>{typeName(a.finalType)}</span>
          </strong>
          <div className="finding-sub">
            <span className={`src-chip ${a.kind === 'ai' ? 'src-ai' : 'src-human'}`}>{a.kind === 'ai' ? 'AI' : 'INSPECTOR'}</span>
            <SeverityTag severity={a.finalSeverity} />
            <span>{zoneName}</span>
          </div>
        </div>
        {a.confidence !== undefined && (
          <div className="conf-ring" title="Simulated AI confidence">
            <Ring value={pct} total={100} size={46} stroke={5} label={`${pct}%`} colour={low ? 'var(--rework)' : 'var(--accent)'} />
            confidence
          </div>
        )}
      </div>
      {low && a.state === 'pending' && <div className="low-conf" role="note">⚠ Low confidence · review carefully</div>}
      <span className={`state-pill ${a.state}`}>{stateLine}</span>

      <div className="finding-actions" onClick={(e) => e.stopPropagation()}>
        {a.kind === 'ai' && a.state === 'pending' && !editor && <>
          <button className="btn btn-sm btn-ok" onClick={actions.confirm}>✓ Confirm</button>
          <button className="btn btn-sm btn-secondary" onClick={() => setEditor('correct')}>✎ Reclassify</button>
          <button className="btn btn-sm btn-secondary" onClick={() => setEditor('reject')}>✕ Reject</button>
        </>}
        {a.kind === 'ai' && a.state !== 'pending' && <button className="btn btn-sm btn-secondary" onClick={actions.change}>Change decision</button>}
        {a.kind === 'human' && <>
          <button className="btn btn-sm btn-secondary" onClick={actions.editHuman}>Edit</button>
          <button className="btn btn-sm btn-secondary" onClick={actions.deleteHuman}>Delete</button>
        </>}
      </div>

      {editor === 'reject' && (
        <div className="inline-editor" onClick={(e) => e.stopPropagation()}>
          <div className="muted small">Why reject? (optional)</div>
          <div className="chips">
            {(Object.keys(REASON_LABEL) as RejectReason[]).map((r) => (
              <button key={r} className={`chip ${reason === r ? 'on' : ''}`} onClick={() => setReason(reason === r ? null : r)}>{REASON_LABEL[r]}</button>
            ))}
          </div>
          {reason === 'other' && <input className="input" placeholder="Describe" value={reasonText} onChange={(e) => setReasonText(e.target.value)} />}
          <div className="row-actions">
            <button className="btn btn-sm btn-secondary" onClick={() => setEditor(null)}>Cancel</button>
            <button className="btn btn-sm btn-danger" onClick={() => { actions.reject(reason ?? undefined, reasonText || undefined); setEditor(null); }}>Reject finding</button>
          </div>
        </div>
      )}
      {editor === 'correct' && (
        <div className="inline-editor" onClick={(e) => e.stopPropagation()}>
          <label className="field">Defect type
            <select value={type} onChange={(e) => setType(e.target.value as DefectTypeId)}>
              {ds.ref.defectTypes.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </label>
          <div className="field">Severity<SeverityPicker value={sev} onChange={setSev} /></div>
          {unchanged && <div className="muted small">No change yet. Use Confirm if the AI was right.</div>}
          <div className="row-actions">
            <button className="btn btn-sm btn-secondary" onClick={() => setEditor(null)}>Cancel</button>
            <button className="btn btn-sm btn-primary" disabled={unchanged} onClick={() => { actions.correct(type, sev); setEditor(null); }}>Save correction</button>
          </div>
        </div>
      )}
    </div>
  );
}
