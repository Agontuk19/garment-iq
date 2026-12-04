// Public landing page ("/"). Photography-led, porcelain / warm-charcoal art direction.
// All styles are namespaced under .lp (src/landing/landing.css).
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createDataset, kpis, pareto, recommendationBasis, round1, type PersonaKey } from '../data';
import { LogoMark } from '../brand/Logo';
import { Icon, PERSONA_ICON } from '../app/Icon';
import { useApp } from '../app/state';
import './landing.css';
import { withBase } from '../app/base';

const demo = createDataset(); // seed only — read-only demo data

// Approved demo values: sample inspection G-T01 (R-3 / PD-1 / P-24).
const pred = (n: number) => demo.ref.predictions.find((p) => p.id === `PRED-T01-${n}`)!;
const typeName = (t: string) => demo.ref.defectTypes.find((x) => x.id === t)!.name;
const pct = (n: number) => Math.round(pred(n).confidence * 100);

/** Role cards: what each persona does and which real screens it opens (see app/router ALLOWED). */
const ROLES: { key: PersonaKey; group: string; copy: string; opens: string[] }[] = [
  { key: 'inspector', group: 'On the line', copy: 'Review AI findings on a garment, confirm or correct each one, and sign off.', opens: ['Inspection queue', 'Workspace', 'Inspection record'] },
  { key: 'qm', group: 'Running quality', copy: 'Trace verified defect patterns to the line, the operation and the evidence.', opens: ['Quality overview', 'Investigation', 'Inspection record'] },
  { key: 'worker', group: 'On the line', copy: 'Build the skills behind a clean seam with short, visual lessons.', opens: ['My learning', 'Course player', 'Catalogue'] },
  { key: 'trainer', group: 'Building skills', copy: 'Turn quality signals into team-level training and follow progress.', opens: ['Training hub', 'Investigation', 'Catalogue'] },
  { key: 'admin', group: 'Running quality', copy: 'Quality, verification and workforce development in one read-only view.', opens: ['Factory overview'] },
  { key: 'aspiring', group: 'Building skills', copy: 'Learn garment quality skills and earn a Certificate of Completion.', opens: ['Catalogue', 'Course player', 'My learning'] },
];
const persona = (k: PersonaKey) => demo.ref.personas.find((p) => p.key === k)!;
const roleLabel = (k: PersonaKey) => (k === 'admin' ? 'Factory Administrator' : persona(k).roleLabel);
const personName = (k: PersonaKey) => demo.ref.people.find((x) => x.id === persona(k).personId)!.name;

/** Delay for a reveal animation. */
const d = (ms: number) => ({ '--d': `${ms}ms` }) as CSSProperties;
const reducedMotion = () => typeof window === 'undefined' || !('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Counts up to `value` once it scrolls into view. Renders the exact value without motion support. */
function CountUp({ value, decimals = 0, suffix = '' }: { value: number; decimals?: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState<number | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion()) return;
    setShown(0);
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const tick = (t: number) => {
        const p = Math.min(1, (t - t0) / 1300);
        setShown(p < 1 ? value * (1 - Math.pow(1 - p, 3)) : null);
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [value]);
  return <span ref={ref}>{shown === null ? value : shown.toFixed(decimals)}{suffix}</span>;
}

/** Shared section header: badge, title, description and an optional action. */
function SectionHead({ icon, eyebrow, title, text, aside, live }: { icon: string; eyebrow: string; title: string; text: ReactNode; aside?: ReactNode; live?: boolean }) {
  return (
    <div className="lp-head" data-reveal>
      <div className="lp-head-main">
        <span className="lp-badge">{live ? <span className="lp-live" aria-hidden /> : <Icon name={icon} size={14} />}{eyebrow}</span>
        <h2>{title}</h2>
        <p>{text}</p>
      </div>
      {aside && <div className="lp-head-aside">{aside}</div>}
    </div>
  );
}

export function Landing() {
  const { enterAs, theme, toggleTheme } = useApp();
  const [roleOpen, setRoleOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!roleOpen) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent && e.key !== 'Escape') return;
      if (e instanceof MouseEvent && (e.target as HTMLElement).closest('.lp-role')) return;
      setRoleOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', close); };
  }, [roleOpen]);

  // Scroll reveals: content is fully visible unless motion is supported and allowed.
  useEffect(() => {
    const el = root.current;
    if (!el || reducedMotion()) return;
    el.classList.add('lp-motion');
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    el.querySelectorAll('[data-reveal]').forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, []);

  const go = (id: string) => { setMenuOpen(false); document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  const k = kpis(demo, { days: 28 });
  const top = pareto(demo, { days: 28 }).slice(0, 4);
  const rec = demo.ref.recommendations.find((r) => r.id === 'REC-01')!;
  const recBasis = recommendationBasis(demo, rec);
  const c1 = demo.ref.courses.find((c) => c.id === rec.courseId)!;
  const findings = [1, 2, 3].map((n) => ({ n, name: typeName(pred(n).defectTypeId), sev: pred(n).severity, conf: pct(n) }));

  const nav = [
    { id: 'product', label: 'Product' }, { id: 'solutions', label: 'Solutions' }, { id: 'academy', label: 'Academy' },
    { id: 'impact', label: 'Impact' }, { id: 'about', label: 'About' },
  ];

  return (
    <div className="lp" ref={root}>
      {/* ===================== Navigation ===================== */}
      <header className="lp-nav">
        <div className="lp-wrap lp-nav-row">
          <a href={withBase('/')} className="lp-brand" aria-label="GarmentIQ home">
            <span className="lp-brand-mark"><LogoMark size={30} /></span>
            <span className="lp-brand-word">Garment<b>IQ</b></span>
          </a>
          <nav className="lp-links" aria-label="Site">
            {nav.map((n) => <button key={n.id} onClick={() => go(n.id)}>{n.label}</button>)}
          </nav>
          <div className="lp-actions">
            <button className="lp-icon-btn" onClick={toggleTheme} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}>
              <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={16} />
            </button>
            <div className="lp-role">
              <button className="lp-btn lp-btn-quiet" onClick={() => setRoleOpen((o) => !o)} aria-expanded={roleOpen} aria-haspopup="menu">
                Select role <Icon name="down" size={14} />
              </button>
              {roleOpen && (
                <div className="lp-role-menu" role="menu">
                  {demo.ref.personas.slice().sort((a, b) => a.order - b.order).map((p) => (
                    <button key={p.key} role="menuitem" onClick={() => enterAs(p.key)}>
                      <span className={`lp-role-ico r-${p.key}`}><Icon name={PERSONA_ICON[p.key]} size={15} /></span>
                      <span><b>{roleLabel(p.key)}</b><small>{personName(p.key)}</small></span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button className="lp-btn lp-btn-dark lp-hide-sm" onClick={() => go('solutions')}>Get started <Icon name="arrow" size={15} /></button>
            <button className="lp-icon-btn lp-burger" onClick={() => setMenuOpen((o) => !o)} aria-expanded={menuOpen} aria-label="Menu">
              <span /><span />
            </button>
          </div>
        </div>
        {menuOpen && (
          <div className="lp-mobile-menu">
            {nav.map((n) => <button key={n.id} onClick={() => go(n.id)}>{n.label}</button>)}
            <button className="lp-btn lp-btn-dark" onClick={() => go('solutions')}>Get started</button>
          </div>
        )}
      </header>

      {/* ===================== Hero ===================== */}
      <section className="lp-hero">
        <div className="lp-wrap lp-hero-grid">
          <div className="lp-hero-copy">
            <p className="lp-eyebrow" data-reveal style={d(0)}>AI-powered quality. Human-driven excellence.</p>
            <h1 data-reveal style={d(80)}>Smarter garment inspection for a higher standard</h1>
            <p className="lp-lede" data-reveal style={d(180)}>Detect defects. Verify quality. Build skills. Drive sustainable manufacturing with GarmentIQ.</p>
            <div className="lp-cta" data-reveal style={d(260)}>
              <button className="lp-btn lp-btn-accent lp-btn-lg" onClick={() => go('product')}>Explore the platform <Icon name="arrow" size={16} /></button>
              <button className="lp-btn lp-btn-outline lp-btn-lg" onClick={() => enterAs('inspector')}><span className="lp-play"><Icon name="play" size={10} /></span> Try the live demo</button>
            </div>
            <dl className="lp-hero-facts" data-reveal style={d(340)}>
              <div><dt><CountUp value={k.inspections} /></dt><dd>verified inspections in the demo factory, last 4 weeks</dd></div>
              <div><dt>6</dt><dd>role-specific experiences on one platform</dd></div>
            </dl>
          </div>

          <figure className="lp-hero-visual" data-reveal style={d(160)}>
            <div className="lp-insp">
              <div className="lp-insp-photo">
                <img src={withBase('/landing/seam-overlock.jpg')} alt="Close-up of an overlock seam on cotton jersey" width={1600} height={921} />
                <span className="lp-scan" aria-hidden />
                <span className="lp-box" style={{ left: '29%', top: '66%', width: '13%', height: '20%' }} />
                <span className="lp-box-label" style={{ left: '44%', top: '58%' }}>
                  <b>{findings[0].name}</b>
                  <span>Confidence {findings[0].conf}%</span>
                </span>
                <span className="lp-scan-tag">G-T01 · seam inspection</span>
              </div>
              <aside className="lp-insp-panel">
                <div className="lp-panel-title">AI findings</div>
                <ul className="lp-findings">
                  {findings.map((f) => (
                    <li key={f.n}>
                      <span className={`lp-dot sev-${f.sev}`} />
                      <span className="lp-f-name">{f.name}</span>
                      <span className="lp-f-conf">{f.conf}%</span>
                    </li>
                  ))}
                </ul>
                <div className="lp-status">
                  <span className="lp-status-ico"><Icon name="shield" size={18} /></span>
                  <span><b>Human review</b><small>Nothing counts until verified</small></span>
                </div>
              </aside>
            </div>
            <figcaption>Illustrative photograph (public domain). Findings are simulated demo data from sample inspection G-T01.</figcaption>
          </figure>
        </div>
      </section>

      {/* ===================== How it works ===================== */}
      <section className="lp-band lp-band-white" id="about">
        <div className="lp-wrap">
          <SectionHead icon="layers" eyebrow="How it works" title="One connected workflow, from a seam to a skill."
            text="AI accelerates detection. People decide what is true. Verified results drive quality decisions and targeted learning." />
          <ol className="lp-steps" data-reveal="stagger">
            {[
              { icon: 'scan', t: 'AI detection', d: 'Potential defects are located on the garment, each with a type, severity and confidence.', m: '4 findings on G-T01' },
              { icon: 'check', t: 'Human verification', d: 'Inspectors confirm, correct, reject, or add what the AI missed, then sign off.', m: 'Confirm · correct · reject · add' },
              { icon: 'chart', t: 'Quality intelligence', d: 'Only verified results feed defect rates, Pareto analysis and investigations.', m: `DHU ${round1(k.dhu ?? 0)} · last 4 weeks` },
              { icon: 'book', t: 'Skill development', d: 'Recurring patterns raise team-level training recommendations in the Academy.', m: `${c1.title} · ${c1.durationMin} min` },
            ].map((s, i) => (
              <li key={s.t} className="lp-step">
                <div className="lp-step-top">
                  <span className="lp-step-ico"><Icon name={s.icon} size={18} /></span>
                  <span className="lp-step-num">Step {i + 1}</span>
                </div>
                <h3>{s.t}</h3>
                <p>{s.d}</p>
                <span className="lp-step-meta">{s.m}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ===================== Product ===================== */}
      <section className="lp-band" id="product">
        <div className="lp-wrap">
          <SectionHead icon="grid" eyebrow="The platform" title="Connected experiences, built on one verified record."
            text="Inspection, analytics and learning share the same verified data. Previews below are rebuilt from the working prototype and its demo data." />
          <div className="lp-showcase">
            <article className="lp-frame lp-frame-main" data-reveal style={d(0)}>
              <div className="lp-frame-bar"><span /><span /><span /><em>Inspection workspace</em></div>
              <div className="lp-frame-body lp-ws">
                <div className="lp-ws-photo">
                  <img src={withBase('/landing/seam-knit.jpg')} alt="Knit fabric joined with an overlock seam" loading="lazy" width={1600} height={970} />
                  <span className="lp-box ai" style={{ left: '22%', top: '18%', width: '12%', height: '42%' }}><i>A2 {pct(2)}%</i></span>
                  <span className="lp-box ok" style={{ left: '40%', top: '70%', width: '30%', height: '16%' }}><i>A1 ✓</i></span>
                </div>
                <div className="lp-ws-list">
                  <div className="lp-mini-title">Review AI findings · 2 of 4</div>
                  {[1, 2, 3, 4].map((n) => (
                    <div key={n} className={`lp-ws-item ${n === 1 ? 'is-ok' : n === 2 ? 'is-sel' : ''}`}>
                      <span className="lp-mono">A{n}</span>
                      <span>{typeName(pred(n).defectTypeId)}</span>
                      <span className={`lp-conf ${pct(n) < 60 ? 'low' : ''}`}>{pct(n)}%</span>
                    </div>
                  ))}
                  <div className="lp-ws-actions"><span>Confirm</span><span>Reclassify</span><span>Reject</span></div>
                </div>
              </div>
              <div className="lp-frame-caption"><b>AI-assisted inspection</b> Locate, label and score potential defects on the garment.</div>
            </article>

            <article className="lp-frame" data-reveal style={d(120)}>
              <div className="lp-frame-bar"><span /><span /><span /><em>Quality overview</em></div>
              <div className="lp-frame-body lp-qo">
                <div className="lp-kpis">
                  <div><small>Inspections</small><b><CountUp value={k.inspections} /></b></div>
                  <div><small>DHU</small><b><CountUp value={round1(k.dhu ?? 0)} decimals={1} /></b></div>
                  <div><small>Defect rate</small><b><CountUp value={round1(k.defectRate ?? 0)} decimals={1} suffix="%" /></b></div>
                  <div><small>First-pass yield</small><b><CountUp value={round1(k.fpy ?? 0)} decimals={1} suffix="%" /></b></div>
                </div>
                <div className="lp-bars">
                  {top.map((t, i) => (
                    <div key={t.type} className="lp-bar-row"><span>{typeName(t.type)}</span><span className="lp-bar"><i style={{ width: `${(t.count / top[0].count) * 100}%` }} className={i === 0 ? 'hl' : ''} /></span><b>{t.count}</b></div>
                  ))}
                </div>
              </div>
              <div className="lp-frame-caption"><b>Quality analytics</b> Verified defects by type, line and operation.</div>
            </article>

            <article className="lp-frame" data-reveal style={d(220)}>
              <div className="lp-frame-bar"><span /><span /><span /><em>Course player</em></div>
              <div className="lp-frame-body lp-course">
                <img src={withBase('/landing/needle-fabric.jpg')} alt="Sewing machine needle stitching fabric" loading="lazy" width={1600} height={1200} />
                <div>
                  <small className="lp-mono">{c1.track.toUpperCase()}</small>
                  <b>{c1.title}</b>
                  <span className="lp-progress"><i style={{ width: '64%' }} /></span>
                  <small>Lesson 4 of 6 · spot-the-defect assessment next</small>
                </div>
              </div>
              <div className="lp-frame-caption"><b>Learning and assessment</b> Visual lessons and hands-on assessments.</div>
            </article>
          </div>
        </div>
      </section>

      {/* ===================== Human in the loop ===================== */}
      <section className="lp-band lp-band-white" id="verification">
        <div className="lp-wrap">
          <SectionHead icon="shield" eyebrow="Human in the loop" title="AI findings are suggestions. People make them facts."
            text="An AI finding never becomes a quality record on its own. The original AI output is kept beside every human decision." />
          <div className="lp-hitl">
            <div className="lp-panel lp-hitl-card" data-reveal>
              <div className="lp-flow">
                <div><b>4</b><span>AI findings</span></div>
                <Icon name="arrow" size={16} />
                <div><b>5</b><span>Human decisions</span></div>
                <Icon name="arrow" size={16} />
                <div className="final"><b>4</b><span>Verified defects</span></div>
              </div>
              <ul className="lp-actions-list">
                <li><span className="lp-decision ok">Confirm</span>The AI was right. The finding is counted as suggested.</li>
                <li><span className="lp-decision cor">Correct</span>Right location, wrong type or severity. The inspector fixes it.</li>
                <li><span className="lp-decision rej">Reject</span>Not a defect. It never reaches quality data.</li>
                <li><span className="lp-decision add">Add</span>A defect the AI missed, marked by hand on the garment.</li>
              </ul>
            </div>
            <div className="lp-panel lp-ledger" role="table" aria-label="Sample inspection G-T01: AI suggestion versus verified result" data-reveal style={d(120)}>
              <div className="lp-ledger-title" role="row"><b>Sample inspection G-T01</b><span>Signed off as Rework</span></div>
              <div className="lp-ledger-head" role="row"><span>AI suggested</span><span>Inspector</span><span>Verified record</span></div>
              {[
                { id: 'A1', ai: `${typeName(pred(1).defectTypeId)} · ${pct(1)}%`, d: 'Confirmed', cls: 'ok', out: 'Counted' },
                { id: 'A2', ai: `${typeName(pred(2).defectTypeId)} · ${pct(2)}%`, d: 'Confirmed', cls: 'ok', out: 'Counted' },
                { id: 'A3', ai: `${typeName(pred(3).defectTypeId)} · Major`, d: 'Corrected to Minor', cls: 'cor', out: 'Counted' },
                { id: 'A4', ai: `${typeName(pred(4).defectTypeId)} · ${pct(4)}%`, d: 'Rejected', cls: 'rej', out: 'Not counted' },
                { id: 'H1', ai: 'Not detected', d: 'Added · Open seam', cls: 'add', out: 'Counted' },
              ].map((r) => (
                <div key={r.id} className="lp-ledger-row" role="row">
                  <span><i className="lp-mono">{r.id}</i>{r.ai}</span>
                  <span className={`lp-decision ${r.cls}`}>{r.d}</span>
                  <span className={r.out === 'Counted' ? 'lp-counted' : 'lp-not'}>{r.out}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ===================== Roles (the way in) ===================== */}
      <section className="lp-band lp-band-dark" id="solutions">
        <div className="lp-wrap">
          <SectionHead icon="users" live eyebrow="Live prototype · no sign-in" title="Step inside. Every role opens a working product."
            text="Pick a role to open its real interface, loaded with demo data. Each card below is a door, not a picture."
            aside={<button className="lp-btn lp-btn-accent lp-btn-lg" onClick={() => enterAs('inspector')}>Start as Quality Inspector <Icon name="arrow" size={16} /></button>} />
          <div className="lp-roles" data-reveal="stagger">
            {ROLES.map((r) => (
              <button key={r.key} className={`lp-role-card r-${r.key} ${r.key === 'inspector' ? 'is-featured' : ''}`} onClick={() => enterAs(r.key)}>
                <span className="lp-rc-top">
                  <span className="lp-role-ico"><Icon name={PERSONA_ICON[r.key]} size={18} /></span>
                  <span className="lp-rc-group">{r.group}</span>
                  {r.key === 'inspector' && <span className="lp-rc-star">Start here</span>}
                </span>
                <span className="lp-rc-title">{roleLabel(r.key)}</span>
                <span className="lp-rc-who">{personName(r.key)} · {persona(r.key).identityDescriptor}</span>
                <span className="lp-rc-copy">{r.copy}</span>
                <span className="lp-rc-opens">{r.opens.map((o) => <span key={o}>{o}</span>)}</span>
                <span className="lp-rc-cta">Enter as {roleLabel(r.key).replace('Quality ', '').replace('Factory ', '')} <Icon name="arrow" size={15} /></span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ===================== Academy ===================== */}
      <section className="lp-band" id="academy">
        <div className="lp-wrap">
          <SectionHead icon="book" eyebrow="GarmentIQ Academy" title="From a recurring defect to a better-trained team."
            text="When verified defects concentrate at one operation, GarmentIQ recommends a short course to the whole team there. It's coaching, never blame." />
          <div className="lp-academy">
            <div className="lp-academy-photo" data-reveal>
              <img src={withBase('/landing/machine-needle.jpg')} alt="Sewing machine needle and presser foot threaded with orange thread" loading="lazy" width={1198} height={1600} />
              <span className="lp-photo-tag">{c1.title} · {c1.durationMin} min</span>
            </div>
            <div className="lp-panel lp-academy-card" data-reveal style={d(120)}>
              <p className="lp-card-title">How a recommendation forms</p>
              <ol className="lp-path">
                <li><span className="lp-path-ico"><Icon name="target" size={16} /></span><div><small>Pattern</small><b>{recBasis.historical} verified Open seam defects</b><span>Line 3 · Side-seam joining</span></div></li>
                <li><span className="lp-path-ico"><Icon name="book" size={16} /></span><div><small>Recommendation</small><b>{c1.title}</b><span>{c1.durationMin} min · skill focus: {c1.skillFocus.toLowerCase()}</span></div></li>
                <li><span className="lp-path-ico"><Icon name="award" size={16} /></span><div><small>Learning</small><b>Lesson and spot-the-defect assessment</b><span>Pass mark 70% · Certificate of Completion</span></div></li>
              </ol>
              <div className="lp-courses-block">
                <small>{demo.ref.courses.length} courses in the catalogue</small>
                <div className="lp-courses">{demo.ref.courses.map((c) => <span key={c.id}>{c.title}</span>)}</div>
              </div>
              <div className="lp-cta">
                <button className="lp-btn lp-btn-dark" onClick={() => enterAs('aspiring')}>Open the Academy <Icon name="arrow" size={15} /></button>
                <button className="lp-btn lp-btn-outline" onClick={() => enterAs('trainer')}>See the Training hub</button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===================== Impact ===================== */}
      <section className="lp-band lp-band-white" id="impact">
        <div className="lp-wrap">
          <SectionHead icon="target" eyebrow="Impact" title="Built around inclusive and sustainable industrialization."
            text="GarmentIQ is designed around SDG Target 9.2: technology that raises quality while upskilling the people who make garments, rather than replacing them." />
          <ul className="lp-impact" data-reveal="stagger">
            <li className="lp-sdg">
              <span className="lp-sdg-num">9.2</span>
              <span className="lp-mono">UN SUSTAINABLE DEVELOPMENT GOAL 9</span>
            </li>
            <li className="lp-measure"><span className="lp-step-ico"><Icon name="users" size={18} /></span><b>Workers upskilled</b><span>Factory learners who pass a course assessment</span></li>
            <li className="lp-measure"><span className="lp-step-ico"><Icon name="clock" size={18} /></span><b>Training hours completed</b><span>Learning time behind every verified improvement</span></li>
            <li className="lp-measure"><span className="lp-step-ico"><Icon name="shield" size={18} /></span><b>Garments verified by people</b><span>Inspections signed off with human-in-the-loop review</span></li>
          </ul>
          <p className="lp-evidence" data-reveal style={d(200)}><Icon name="alert" size={15} />These are the indicators GarmentIQ is designed to measure. In this prototype they are calculated from simulated demonstration data and are not evidence of real-world impact.</p>
        </div>
      </section>

      {/* ===================== Closing ===================== */}
      <section className="lp-band lp-band-end">
        <div className="lp-wrap">
          <div className="lp-closing" data-reveal>
            <div>
              <h2>Precision in every stitch. Intelligence in every inspection.</h2>
              <p>Follow one garment from AI suggestion to verified record, then to the training it inspires.</p>
            </div>
            <div className="lp-cta">
              <button className="lp-btn lp-btn-accent lp-btn-lg" onClick={() => enterAs('inspector')}>Explore the platform <Icon name="arrow" size={16} /></button>
              <button className="lp-btn lp-btn-ghost-light lp-btn-lg" onClick={() => enterAs('aspiring')}>Visit the Academy</button>
            </div>
          </div>
        </div>
      </section>

      {/* ===================== Footer ===================== */}
      <footer className="lp-footer">
        <div className="lp-wrap">
          <div className="lp-footer-grid">
            <div className="lp-footer-brand">
              <span className="lp-brand"><span className="lp-brand-mark"><LogoMark size={26} /></span><span className="lp-brand-word">Garment<b>IQ</b></span></span>
              <p>AI-assisted garment inspection, human verification, quality intelligence and workforce learning.</p>
            </div>
            <nav className="lp-footer-col" aria-label="Platform">
              <p>Platform</p>
              <button onClick={() => go('about')}>How it works</button>
              <button onClick={() => go('product')}>Product</button>
              <button onClick={() => go('verification')}>Human in the loop</button>
            </nav>
            <nav className="lp-footer-col" aria-label="Learning and impact">
              <p>Learning</p>
              <button onClick={() => go('academy')}>Academy</button>
              <button onClick={() => go('impact')}>Impact</button>
              <button onClick={() => go('solutions')}>Roles</button>
            </nav>
            <nav className="lp-footer-col lp-footer-roles" aria-label="Enter as">
              <p>Enter as</p>
              {ROLES.map((r) => <button key={r.key} onClick={() => enterAs(r.key)}>{roleLabel(r.key)}</button>)}
            </nav>
          </div>
          <p className="lp-footnote">
            Prototype. AI inspection results, factory data and metrics are simulated for demonstration. Photographs are public domain or CC0 from Wikimedia Commons (see /landing/CREDITS.md).
          </p>
        </div>
      </footer>
    </div>
  );
}
