import { useEffect, useRef, useState } from 'react';
import { DRAW_ROUNDS, DRAW_TRIES, drawResult, drawSend, drawWord, sameWord } from '../../lib/games2.js';
import { haptic } from '../../lib/haptics.js';

const SIZE = 300; // drawings are stored in a 300×300 space, whatever the screen
const MAX_POINTS = 3000;
const INKS = ['#1A1814', '#FF6B8A', '#E9B36A', '#7FC4FF', '#7DDB9B'];

// A drawing: lists of strokes { c: ink, p: [x0, y0, x1, y1, …] }.
function Sketch({ strokes, onChange, ink = 0, animate = false }) {
  const ref = useRef(null);
  const live = useRef(null);
  const editable = Boolean(onChange);

  function paint(list, upto = Infinity) {
    const cv = ref.current;
    if (!cv) return;
    const dpr = window.devicePixelRatio || 1;
    const w = cv.clientWidth;
    if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(w * dpr); }
    const ctx = cv.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    const k = cv.width / SIZE;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = 4.5;
    let left = upto;
    for (const s of list) {
      if (left <= 0) break;
      const pts = s.p;
      const n = Math.min(pts.length / 2, left);
      left -= n;
      ctx.strokeStyle = ctx.fillStyle = INKS[s.c] || INKS[0];
      if (n === 1) { ctx.beginPath(); ctx.arc(pts[0], pts[1], 2.4, 0, Math.PI * 2); ctx.fill(); continue; }
      ctx.beginPath();
      ctx.moveTo(pts[0], pts[1]);
      for (let j = 1; j < n; j++) ctx.lineTo(pts[j * 2], pts[j * 2 + 1]);
      ctx.stroke();
    }
  }

  // Replay the drawing stroke by stroke for the guesser; otherwise draw it straight away.
  useEffect(() => {
    if (!animate) { paint(strokes); return; }
    const total = strokes.reduce((a, s) => a + s.p.length / 2, 0);
    const ms = Math.min(3500, 900 + total * 4);
    const t0 = performance.now();
    let raf;
    const frame = t => {
      const f = Math.min(1, (t - t0) / ms);
      paint(strokes, Math.ceil(total * f));
      if (f < 1) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [strokes, animate]); // eslint-disable-line react-hooks/exhaustive-deps

  const at = e => {
    const r = ref.current.getBoundingClientRect();
    return [Math.round(((e.clientX - r.left) / r.width) * SIZE), Math.round(((e.clientY - r.top) / r.height) * SIZE)];
  };
  const count = () => strokes.reduce((a, s) => a + s.p.length / 2, 0);
  function down(e) {
    if (!editable || count() >= MAX_POINTS) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const [x, y] = at(e);
    live.current = { x, y };
    onChange(prev => [...prev, { c: ink, p: [x, y] }]);
  }
  function move(e) {
    const l = live.current;
    if (!l || count() >= MAX_POINTS) return;
    const [x, y] = at(e);
    if (Math.hypot(x - l.x, y - l.y) < 3) return;
    live.current = { x, y };
    onChange(prev => {
      const s = prev[prev.length - 1];
      return s ? [...prev.slice(0, -1), { ...s, p: [...s.p, x, y] }] : prev;
    });
  }
  function up() { live.current = null; }

  return <canvas ref={ref} className={`dg-canvas${editable ? ' edit' : ''}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />;
}

export default function DrawGuess({ g, me, partnerName, actions }) {
  const st = g.state || {};
  const myTurn = g.status === 'active' && g.turn === me;
  const rounds = st.rounds || [];
  const [word, setWord] = useState(() => drawWord());
  const [strokes, setStrokes] = useState([]);
  const [ink, setInk] = useState(0);
  const [guess, setGuess] = useState('');
  const [misses, setMisses] = useState([]);

  // A new round on this phone: fresh canvas, fresh word, no misses.
  useEffect(() => { setStrokes([]); setWord(drawWord()); setMisses([]); setGuess(''); }, [rounds.length]);

  function send() {
    if (!strokes.length) return;
    haptic('success');
    actions.playMove(g, drawSend(g, me, word, strokes));
  }
  function tryGuess(e) {
    e.preventDefault();
    const w = guess.trim();
    if (!w) return;
    if (sameWord(w, st.word)) {
      haptic('success');
      actions.playMove(g, drawResult(g, me, true, misses.length + 1));
      return;
    }
    haptic('warn');
    const next = [...misses, w];
    setMisses(next);
    setGuess('');
    if (next.length >= DRAW_TRIES) actions.playMove(g, drawResult(g, me, false, next.length));
  }

  const last = rounds[rounds.length - 1];
  const got = rounds.filter(r => r.got).length;

  return (
    <div className="dg">
      <div className="tot-meta">
        <span>Round {Math.min(rounds.length + 1, DRAW_ROUNDS)} of {DRAW_ROUNDS}</span>
        <span>🎨 guessed {got} together</span>
      </div>

      {last && g.status === 'active' && (
        <div className={`tot-last${last.got ? ' match' : ''}`} key={rounds.length}>
          {last.got
            ? <>{last.drawer === me ? `${partnerName} got` : 'You got'} <b>{last.word}</b> {last.tries === 1 ? 'first try 🎯' : `in ${last.tries} tries`}</>
            : <>It was <b>{last.word}</b> 🙈</>}
        </div>
      )}

      {g.status === 'active' && st.phase === 'draw' && (myTurn ? (
        <>
          <div className="dg-word">
            <span>Draw</span><b>{word}</b>
            <button type="button" className="btn ghost small" onClick={() => setWord(drawWord())}>Another word</button>
          </div>
          <Sketch strokes={strokes} onChange={setStrokes} ink={ink} />
          <div className="dg-tools">
            {INKS.map((c, i) => <button key={c} type="button" className={`dg-ink${ink === i ? ' on' : ''}`} style={{ background: c }} onClick={() => setInk(i)} aria-label={`Ink ${i + 1}`} />)}
            <button type="button" className="btn ghost small" onClick={() => setStrokes(s => s.slice(0, -1))} disabled={!strokes.length}>Undo</button>
            <button type="button" className="btn ghost small" onClick={() => setStrokes([])} disabled={!strokes.length}>Clear</button>
          </div>
          <button type="button" className="btn" onClick={send} disabled={!strokes.length}>Send to {partnerName}</button>
          <p className="hint center">No letters or numbers. {partnerName} gets {DRAW_TRIES} guesses.</p>
        </>
      ) : <p className="tot-wait">{partnerName} is drawing<span className="wait-dots" aria-hidden="true"><i /><i /><i /></span></p>)}

      {g.status === 'active' && st.phase === 'guess' && (
        <>
          <Sketch strokes={st.strokes || []} animate={myTurn} />
          {myTurn ? (
            <form className="dg-guess" onSubmit={tryGuess}>
              <input className="input" value={guess} maxLength={30} placeholder="What is it?" onChange={e => setGuess(e.target.value)} autoFocus />
              <button type="submit" className="btn" disabled={!guess.trim()}>Guess</button>
            </form>
          ) : <p className="tot-wait">{partnerName} is guessing your <b>{st.word}</b><span className="wait-dots" aria-hidden="true"><i /><i /><i /></span></p>}
          {myTurn && (
            <div className="dg-misses">
              <span className="hint">{DRAW_TRIES - misses.length} {DRAW_TRIES - misses.length === 1 ? 'guess' : 'guesses'} left</span>
              {misses.map((m, i) => <span key={i} className="dg-miss">{m}</span>)}
              <button type="button" className="btn ghost small" onClick={() => actions.playMove(g, drawResult(g, me, false, misses.length))}>Give up</button>
            </div>
          )}
        </>
      )}

      {rounds.length > 0 && (
        <div className="tt-log">
          {[...rounds].reverse().map((r, k) => (
            <div key={k} className={`tot-row${r.got ? ' match' : ''}`}>
              <span className="tot-q">{r.drawer === me ? 'You drew' : `${partnerName} drew`}</span>
              <span className="tot-a">{r.word} · {r.got ? `guessed ${r.tries === 1 ? 'first try' : `in ${r.tries}`} ✓` : 'missed'}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
