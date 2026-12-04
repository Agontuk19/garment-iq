// SC-1 Annotated Garment Viewer with SC-2 encoding (outline pattern, marker glyph + shape, ID label, tint).
import { useEffect, useRef, useState, type PointerEvent as RPointerEvent, type ReactNode } from 'react';
import type { GarmentImage, Region } from '../data';
import type { Annotation } from './annotations';
import { STATE_META } from './annotations';
import { GarmentPicture } from './Thumb';

export interface ViewerProps {
  image: GarmentImage;
  annotations: Annotation[];
  mode: 'preview' | 'review' | 'draw' | 'record';
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  onDraw?: (region: Region) => void;
  labelFor?: (a: Annotation) => string;
  showRejected?: boolean;
  analysing?: boolean;
  dimIds?: Set<string>;
  toolbarExtra?: ReactNode;
  stageBadge?: ReactNode;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export function GarmentViewer(p: ViewerProps) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [showAnn, setShowAnn] = useState(true);
  const [legend, setLegend] = useState(false);
  const [drag, setDrag] = useState<null | { sx: number; sy: number; x: number; y: number }>(null);
  const [draft, setDraft] = useState<Region | null>(null);
  const canvasRef = useRef<HTMLDivElement>(null);

  // Pan & zoom to a selected finding (≥1.5×).
  useEffect(() => {
    const a = p.annotations.find((x) => x.id === p.selectedId);
    const el = canvasRef.current;
    if (!a || !el || p.mode === 'draw') return;
    const z = Math.max(zoom, 1.5);
    const cx = a.region.x + a.region.w / 2;
    const cy = a.region.y + a.region.h / 2;
    setZoom(z);
    setPan({ x: -(cx - 0.5) * el.offsetWidth * z, y: -(cy - 0.5) * el.offsetHeight * z });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.selectedId]);

  const fit = () => { setZoom(1); setPan({ x: 0, y: 0 }); };
  const zoomBy = (f: number) => setZoom((z) => { const nz = clamp(z * f, 1, 4); if (nz === 1) setPan({ x: 0, y: 0 }); return nz; });

  const norm = (e: RPointerEvent) => {
    const r = canvasRef.current!.getBoundingClientRect();
    return { x: clamp((e.clientX - r.left) / r.width, 0, 1), y: clamp((e.clientY - r.top) / r.height, 0, 1) };
  };
  const onDown = (e: RPointerEvent<HTMLDivElement>) => {
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    if (p.mode === 'draw') { const n = norm(e); setDraft({ x: n.x, y: n.y, w: 0, h: 0 }); setDrag({ sx: n.x, sy: n.y, x: 0, y: 0 }); return; }
    if (zoom > 1) setDrag({ sx: e.clientX, sy: e.clientY, x: pan.x, y: pan.y });
  };
  const onMove = (e: RPointerEvent<HTMLDivElement>) => {
    if (!drag) return;
    if (p.mode === 'draw') {
      const n = norm(e);
      setDraft({ x: Math.min(drag.sx, n.x), y: Math.min(drag.sy, n.y), w: Math.abs(n.x - drag.sx), h: Math.abs(n.y - drag.sy) });
    } else setPan({ x: drag.x + e.clientX - drag.sx, y: drag.y + e.clientY - drag.sy });
  };
  const onUp = () => {
    if (p.mode === 'draw' && draft) { p.onDraw?.(draft); setDraft(null); }
    setDrag(null);
  };

  const visible = p.annotations.filter((a) => showAnn && (p.showRejected !== false || a.state !== 'rejected'));
  const interactive = p.mode === 'review' || p.mode === 'record';

  return (
    <div className="viewer">
      <div className="viewer-toolbar">
        <button className="icon-btn" onClick={() => zoomBy(1.25)} aria-label="Zoom in">＋</button>
        <button className="icon-btn" onClick={() => zoomBy(0.8)} aria-label="Zoom out">－</button>
        <button className="icon-btn" onClick={fit}>Fit</button>
        {p.mode !== 'preview' && (
          <label className="toggle"><input type="checkbox" checked={showAnn} onChange={(e) => setShowAnn(e.target.checked)} /> Annotations</label>
        )}
        {p.toolbarExtra}
        {p.mode !== 'preview' && (
          <div className="legend-wrap">
            <button className="icon-btn" onClick={() => setLegend((l) => !l)} aria-expanded={legend}>Legend</button>
            {legend && (
              <div className="popover legend">
                {(['pending', 'confirmed', 'corrected', 'rejected', 'added'] as const).map((s) => (
                  <div key={s} className="legend-row">
                    <span className={`legend-swatch ann-${s}`}><span className={`marker marker-${s}`}>{STATE_META[s].glyph}</span></span>
                    <span>{s === 'pending' ? 'AI prediction (unreviewed)' : s === 'added' ? 'Human-added' : `Human-${s}`}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        <span className="muted small zoom-level">{Math.round(zoom * 100)}%</span>
      </div>
      <div className={`stage ${p.mode === 'draw' ? 'drawing' : ''} ${zoom > 1 ? 'pannable' : ''}`}
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerLeave={onUp}
        onWheel={(e) => { if (e.ctrlKey || e.metaKey) zoomBy(e.deltaY < 0 ? 1.1 : 0.9); }}>
        {p.stageBadge}
        <div ref={canvasRef} className="canvas"
          style={{ aspectRatio: `${p.image.widthPx} / ${p.image.heightPx}`, transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}>
          <GarmentPicture image={p.image} />
          {p.analysing && <><div className="scan" aria-hidden /><div className="scan-corners" aria-hidden><i /><i /><i /><i /></div></>}
          {visible.map((a) => (
            <button key={a.id} type="button"
              className={`ann ann-${a.state} ${a.state === 'corrected' ? 'ann-double' : ''} ${p.selectedId === a.id ? 'selected' : ''} ${p.dimIds?.has(a.id) ? 'dim' : ''}`}
              style={{ left: `${a.region.x * 100}%`, top: `${a.region.y * 100}%`, width: `${a.region.w * 100}%`, height: `${a.region.h * 100}%` }}
              disabled={!interactive}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => p.onSelect?.(a.id)}
              aria-label={`${a.label} ${STATE_META[a.state].label}`}>
              <span className="ann-tag" style={{ transform: `scale(${1 / zoom})` }}>
                <span className={`marker marker-${a.state}`}>{STATE_META[a.state].glyph}</span>
                <span className={a.state === 'rejected' ? 'strike' : ''}>{p.labelFor ? p.labelFor(a) : a.label}</span>
              </span>
            </button>
          ))}
          {draft && <div className="draw-box" style={{ left: `${draft.x * 100}%`, top: `${draft.y * 100}%`, width: `${draft.w * 100}%`, height: `${draft.h * 100}%` }} />}
        </div>
      </div>
    </div>
  );
}
