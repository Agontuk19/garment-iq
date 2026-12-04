// ACA-02 Course Player: intro → lesson → assessment (incl. spot-the-defect) → result.
import { useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import {
  allAttempts, allEnrolments, completeCard, DEMO_CONFIG, enrolmentStatus, evaluateSpot, openCourse, selfEnrol,
  submitAttempt, tapSelection, type AssessmentQuestion, type Region,
} from '../data';
import { formatLongDate } from '../app/format';
import { Icon } from '../app/Icon';
import { useApp } from '../app/state';
import { ConfirmDialog } from '../app/ui';
import { GarmentArt } from '../inspect/GarmentArt';
import { CourseCover } from './common';

type Stage = { s: 'intro' } | { s: 'lesson'; i: number } | { s: 'assess'; i: number } | { s: 'result' };
type Ans = { optionIndex?: number; selection?: Region; checked: boolean; correct: boolean };

function SpotCanvas({ q, answer, onSelect }: { q: AssessmentQuestion; answer?: Ans; onSelect: (r: Region) => void }) {
  const { ds } = useApp();
  const img = ds.ref.images.find((i) => i.id === q.imageId)!;
  const ref = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<null | { x: number; y: number }>(null);
  const [live, setLive] = useState<Region | null>(null);
  const norm = (e: RPointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    return { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) };
  };
  const locked = answer?.checked;
  const up = (e: RPointerEvent) => {
    if (!drag || locked) return;
    const n = norm(e);
    const box = { x: Math.min(drag.x, n.x), y: Math.min(drag.y, n.y), w: Math.abs(n.x - drag.x), h: Math.abs(n.y - drag.y) };
    onSelect(box.w < 0.02 && box.h < 0.02 ? tapSelection(drag, img) : box);
    setDrag(null); setLive(null);
  };
  const sel = live ?? answer?.selection;
  return (
    <div className={`spot ${locked ? 'locked' : ''}`}>
      <div ref={ref} className="spot-canvas" style={{ aspectRatio: `${img.widthPx} / ${img.heightPx}` }}
        onPointerDown={(e) => { if (locked) return; (e.target as HTMLElement).setPointerCapture?.(e.pointerId); setDrag(norm(e)); }}
        onPointerMove={(e) => { if (!drag || locked) return; const n = norm(e); setLive({ x: Math.min(drag.x, n.x), y: Math.min(drag.y, n.y), w: Math.abs(n.x - drag.x), h: Math.abs(n.y - drag.y) }); }}
        onPointerUp={up}>
        <GarmentArt imageId={img.id} />
        {sel && <span className={`spot-sel ${answer?.checked ? (answer.correct ? 'ok' : 'bad') : ''}`} style={{ left: `${sel.x * 100}%`, top: `${sel.y * 100}%`, width: `${sel.w * 100}%`, height: `${sel.h * 100}%` }} />}
        {answer?.checked && q.targetRegion && (
          <span className="spot-target" style={{ left: `${q.targetRegion.x * 100}%`, top: `${q.targetRegion.y * 100}%`, width: `${q.targetRegion.w * 100}%`, height: `${q.targetRegion.h * 100}%` }}>
            <span className="spot-target-label">Expected area</span>
          </span>
        )}
      </div>
      {!locked && <p className="muted small">Drag to draw a box around the defect, or tap it.</p>}
    </div>
  );
}

export function CoursePlayer() {
  const { ds, setDs, route, persona, navigate } = useApp();
  const p = route.params ?? {};
  const course = ds.ref.courses.find((c) => c.id === p.id);
  const preview = p.preview === '1' || persona === 'qm' || persona === 'trainer';
  const me = ds.ref.personas.find((x) => x.key === persona)!.personId;
  const enrolment = allEnrolments(ds).find((e) => e.id === p.enrolment) ?? allEnrolments(ds).find((e) => e.learnerId === me && e.courseId === p.id);
  const completed = enrolment ? enrolmentStatus(ds, enrolment) === 'completed' : false;
  const cards = ds.ref.lessonCards.filter((c) => c.courseId === p.id);
  const qs = ds.ref.questions.filter((q) => q.courseId === p.id);
  const [stage, setStage] = useState<Stage>(() =>
    completed && !preview ? { s: 'result' } : enrolment && enrolment.cardsCompleted > 0 && enrolment.cardsCompleted < cards.length ? { s: 'lesson', i: enrolment.cardsCompleted } : { s: 'intro' });
  const [answers, setAnswers] = useState<Record<number, Ans>>({});
  const [hint, setHint] = useState<string | null>(null);
  const [confirmExit, setConfirmExit] = useState(false);
  const [lastScore, setLastScore] = useState<{ correct: number; total: number; passed: boolean } | null>(null);

  if (!course) return <div className="page-narrow"><div className="card"><h1>Course not found.</h1></div></div>;

  const writable = !preview && enrolment && enrolment.origin === 'session';
  const leave = () => (preview ? window.history.back() : navigate({ screen: 'ACA-01' }));
  const passMark = Math.ceil(DEMO_CONFIG.PASS_MARK * qs.length);
  const stepIdx = stage.s === 'intro' ? 0 : stage.s === 'lesson' ? 1 : stage.s === 'assess' ? 2 : 3;
  const progress = stage.s === 'intro' ? 0 : stage.s === 'lesson' ? (stage.i + 1) / (cards.length + qs.length + 1)
    : stage.s === 'assess' ? (cards.length + stage.i + 1) / (cards.length + qs.length + 1) : 1;

  const start = () => {
    if (!preview && !enrolment) setDs((d) => selfEnrol(d, me, course.id));
    else if (writable && enrolment!.openedOffset === undefined) setDs((d) => openCourse(d, enrolment!.id));
    setStage({ s: 'lesson', i: 0 });
  };
  const nextCard = (i: number) => {
    const en = allEnrolments(ds).find((e) => e.learnerId === me && e.courseId === course.id);
    if (!preview && en && en.origin === 'session') setDs((d) => completeCard(d, en.id, i + 1));
    setStage(i + 1 < cards.length ? { s: 'lesson', i: i + 1 } : { s: 'assess', i: 0 });
    setAnswers({}); setHint(null);
  };
  const check = (q: AssessmentQuestion) => {
    const a = answers[q.seq];
    if (!a) return;
    if (q.kind === 'spot') {
      const img = ds.ref.images.find((i) => i.id === q.imageId)!;
      const r = evaluateSpot(a.selection!, q.targetRegion!, img);
      if (r === 'tooLarge') { setHint('Your selection is too large. Mark the defect more precisely.'); return; }
      setAnswers({ ...answers, [q.seq]: { ...a, checked: true, correct: r === 'correct' } });
    } else {
      setAnswers({ ...answers, [q.seq]: { ...a, checked: true, correct: a.optionIndex === q.correctIndex } });
    }
    setHint(null);
  };
  const finish = () => {
    const correct = Object.values(answers).filter((a) => a.correct).length;
    setLastScore({ correct, total: qs.length, passed: correct >= passMark });
    const en = allEnrolments(ds).find((e) => e.learnerId === me && e.courseId === course.id);
    if (!preview && en && en.origin === 'session') {
      setDs((d) => submitAttempt(d, en.id, qs.map((q) => ({ questionSeq: q.seq, optionIndex: answers[q.seq]?.optionIndex, selection: answers[q.seq]?.selection }))));
    }
    setStage({ s: 'result' });
  };

  const latest = enrolment ? allAttempts(ds).filter((a) => a.enrolmentId === enrolment.id).sort((a, b) => b.attemptNo - a.attemptNo)[0] : undefined;
  const result = lastScore ?? (latest ? { correct: latest.correctCount, total: latest.total, passed: latest.passed } : null);
  const learner = ds.ref.people.find((x) => x.id === me)!;

  return (
    <div className="player">
      <div className="player-top">
        <button className="back-link" onClick={() => (stage.s === 'assess' && !preview ? setConfirmExit(true) : leave())}>
          <span className="back-icon"><Icon name="back" size={16} /></span><span>{preview ? 'Back' : 'My learning'}</span>
        </button>
        <div className="player-title"><span className="mono faint">{course.track.toUpperCase()}</span><b>{course.title}</b></div>
        <ol className="player-steps">
          {['Intro', 'Lesson', 'Assessment', 'Result'].map((s, i) => <li key={s} className={i === stepIdx ? 'current' : i < stepIdx ? 'done' : ''}>{s}</li>)}
        </ol>
      </div>
      <div className="player-progress"><span style={{ width: `${progress * 100}%` }} /></div>
      {preview && <div className="notice center-notice"><Icon name="eye" size={15} /> Preview · progress isn't recorded</div>}

      {stage.s === 'intro' && (
        <section className="player-intro">
          <div className="intro-art"><CourseCover course={course} /></div>
          <div className="intro-copy">
            <span className="mono faint">{course.level.toUpperCase()} · {course.durationMin} MIN</span>
            <h1>{course.title}</h1>
            <p className="lede">{course.summary}</p>
            <h3>What you'll learn</h3>
            <ul className="ticks">{course.outcomes.map((o) => <li key={o}>{o}</li>)}</ul>
            <div className="intro-outline">
              <span><b>{cards.length}</b> lesson steps</span>
              <span><b>{qs.length}</b> questions</span>
              <span>Pass mark <b>70%</b> ({passMark} of {qs.length})</span>
            </div>
            <button className="btn btn-primary btn-lg" onClick={start}>
              {preview ? 'Start preview' : enrolment ? (enrolment.cardsCompleted ? 'Continue' : 'Start course') : 'Enrol and start'} <Icon name="arrow" size={18} />
            </button>
          </div>
        </section>
      )}

      {stage.s === 'lesson' && (() => {
        const c = cards[stage.i];
        return (
          <section className="lesson">
            <div className="lesson-visual">
              {c.imageId ? <GarmentArt imageId={c.imageId} /> : c.hasVideoPlaceholder
                ? <div className="video-ph"><Icon name="play" size={32} /><span>Video placeholder</span></div>
                : <div className="lesson-quote"><Icon name="target" size={30} /></div>}
            </div>
            <div className="lesson-copy">
              <span className="mono faint">STEP {stage.i + 1} OF {cards.length}</span>
              <p className="lesson-text">{c.caption}</p>
              <div className="lesson-nav">
                <button className="btn btn-secondary" disabled={stage.i === 0} onClick={() => setStage({ s: 'lesson', i: stage.i - 1 })}>Back</button>
                <button className="btn btn-primary" onClick={() => nextCard(stage.i)}>{stage.i + 1 < cards.length ? 'Next' : 'Start assessment'} <Icon name="arrow" size={16} /></button>
              </div>
            </div>
          </section>
        );
      })()}

      {stage.s === 'assess' && (() => {
        const q = qs[stage.i];
        const a = answers[q.seq];
        return (
          <section className="assess">
            <div className="assess-head">
              <span className="mono faint">QUESTION {stage.i + 1} OF {qs.length}{q.kind === 'spot' ? ' · SPOT THE DEFECT' : ''}</span>
              <h2>{q.prompt}</h2>
            </div>
            {q.kind === 'mcq' ? (
              <div className="options">
                {q.options!.map((o, i) => {
                  const state = a?.checked ? (i === q.correctIndex ? 'right' : a.optionIndex === i ? 'wrong' : '') : a?.optionIndex === i ? 'picked' : '';
                  return (
                    <button key={o} className={`option ${state}`} disabled={a?.checked} onClick={() => setAnswers({ ...answers, [q.seq]: { optionIndex: i, checked: false, correct: false } })}>
                      <span className="option-key">{String.fromCharCode(65 + i)}</span>{o}
                    </button>
                  );
                })}
              </div>
            ) : (
              <SpotCanvas q={q} answer={a} onSelect={(r) => { setHint(null); setAnswers({ ...answers, [q.seq]: { selection: r, checked: false, correct: false } }); }} />
            )}
            {hint && <div className="notice notice-warn">{hint}</div>}
            {a?.checked && (
              <div className={`feedback ${a.correct ? 'ok' : 'bad'}`}>
                <b>{a.correct ? '✓ Correct' : '✕ Not quite'}</b> {q.explanation}
              </div>
            )}
            <div className="assess-nav">
              {q.kind === 'spot' && a && !a.checked && <button className="btn btn-ghost" onClick={() => { const n = { ...answers }; delete n[q.seq]; setAnswers(n); }}>Clear selection</button>}
              {!a?.checked
                ? <button className="btn btn-primary" disabled={!a} onClick={() => check(q)}>Check answer</button>
                : stage.i + 1 < qs.length
                  ? <button className="btn btn-primary" onClick={() => setStage({ s: 'assess', i: stage.i + 1 })}>Next question <Icon name="arrow" size={16} /></button>
                  : <button className="btn btn-primary" onClick={finish}>See results <Icon name="arrow" size={16} /></button>}
            </div>
          </section>
        );
      })()}

      {stage.s === 'result' && result && (
        <section className="result">
          <div className={`result-score ${result.passed ? 'ok' : 'bad'}`}>
            <span className="result-num">{Math.round((result.correct / result.total) * 100)}%</span>
            <span>{result.correct} of {result.total} correct · pass mark 70%</span>
            <b>{result.passed ? 'Passed' : 'Not passed yet'}</b>
          </div>
          {result.passed && (
            <div className="certificate">
              <div className="cert-rule" />
              <span className="mono">GARMENTIQ ACADEMY</span>
              <h2>Certificate of Completion</h2>
              <p>This certifies that <b>{learner.name}</b> has completed</p>
              <h3>{course.title}</h3>
              <span className="muted small">{formatLongDate(0)}{preview ? ' · preview' : ''}</span>
              <div className="cert-rule" />
            </div>
          )}
          <div className="result-actions">
            {!result.passed && <button className="btn btn-primary" onClick={() => { setAnswers({}); setLastScore(null); setStage({ s: 'assess', i: 0 }); }}>Retry assessment</button>}
            {!result.passed && <button className="btn btn-secondary" onClick={() => setStage({ s: 'lesson', i: 0 })}>Review lesson</button>}
            <button className={`btn ${result.passed ? 'btn-primary' : 'btn-ghost'}`} onClick={leave}>{preview ? 'Close preview' : 'Back to My learning'}</button>
          </div>
        </section>
      )}

      {confirmExit && (
        <ConfirmDialog title="Leave the assessment?" body="Your assessment answers will be lost. Lesson progress is kept."
          onClose={() => setConfirmExit(false)}
          actions={[{ label: 'Stay', onClick: () => setConfirmExit(false) }, { label: 'Leave', kind: 'danger', onClick: () => { setConfirmExit(false); leave(); } }]} />
      )}
    </div>
  );
}
