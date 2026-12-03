import { useEffect, useRef, useState } from 'react';
import { ConfirmButton } from '../ui.jsx';
import { opponentOf, raceTimes } from '../../lib/games.js';
import { balanceCheck, blankProgress, clock, heartsCheck, isSolved, sudokuBox, sudokuCheck, trailCanStep } from '../../lib/puzzles.js';
import { haptic } from '../../lib/haptics.js';

// Puzzle races: you both get the same puzzle; the clock runs only while you're on it.
// Your progress and time live on this phone until you finish; then only the time is sent.
const store = id => `weee:puzzle:${id}`;
const load = id => { try { return JSON.parse(localStorage.getItem(store(id))) || null; } catch { return null; } };
const save = (id, v) => { try { localStorage.setItem(store(id), JSON.stringify(v)); } catch { /* full or private mode */ } };

const RULES = {
  hearts: ['One ♥ in every row, column and colour.', 'Hearts can never touch, not even at the corners.', 'Tap once for ✕, twice for ♥. Drag to ✕ many.'],
  balance: ['Every row and column is half pink, half gold.', 'Never three of a colour in a line.', '= means the same colour, × means different.'],
  trail: ['Start at 1 and draw one line through the numbers in order.', 'Fill every square. Ends on the last number.', 'Drag back to undo a step.'],
  sudoku: ['Fill 1 to 6 in every row and column,', 'and in each 2×3 box.', 'Tap a square, then a number.'],
};

export default function Puzzle({ g, me, partnerName, actions, myPicks }) {
  const kind = g.kind;
  const p = g.state?.puzzle;
  const other = opponentOf(g, me);
  const picked = g.state?.picked || [];
  const times = raceTimes(g);
  const mySent = myPicks.find(x => x.game_id === g.id && x.round === 1)?.pick ?? (times[me] !== null ? String(times[me]) : null);
  const finished = mySent !== null || picked.includes(me);
  const over = g.status === 'done';

  const saved = useRef(null);
  if (saved.current === null) {
    const s = load(g.id);
    const fits = s && p && Array.isArray(s.progress) && (kind === 'trail' ? s.progress.length <= p.n * p.n : s.progress.length === p.n * p.n);
    saved.current = fits ? s : {};
  }
  const [started, setStarted] = useState(Boolean(saved.current?.started));
  const [progress, setProgress] = useState(() => saved.current?.progress || (p ? blankProgress(kind, p) : []));
  const [history, setHistory] = useState([]);
  const [selected, setSelected] = useState(null); // sudoku
  const elapsed = useRef(saved.current?.elapsed || 0);
  const [, tick] = useState(0);
  const sending = useRef(false);
  const playing = started && !finished && !over;

  // The clock: counts only while this screen is open and visible.
  useEffect(() => {
    if (!playing) return;
    let last = Date.now();
    const step = () => {
      const t = Date.now();
      if (document.visibilityState === 'visible') elapsed.current += (t - last) / 1000;
      last = t;
      save(g.id, { started: true, progress: progressRef.current, elapsed: elapsed.current });
      tick(x => x + 1);
    };
    const iv = setInterval(step, 1000);
    document.addEventListener('visibilitychange', step);
    return () => { clearInterval(iv); document.removeEventListener('visibilitychange', step); step(); };
  }, [playing, g.id]);
  const progressRef = useRef(progress);
  progressRef.current = progress;

  if (!p) return <p className="hint center">This puzzle didn't load. End it and start a new one.</p>;

  function begin() {
    haptic('select');
    setStarted(true);
    save(g.id, { started: true, progress, elapsed: 0 });
  }
  function update(next, { keepHistory = true } = {}) {
    if (!playing) return;
    if (keepHistory) setHistory(h => [...h.slice(-80), progress]);
    setProgress(next);
    save(g.id, { started: true, progress: next, elapsed: elapsed.current });
    if (isSolved(kind, p, next) && !sending.current) {
      sending.current = true;
      haptic('success');
      const secs = Math.max(1, Math.round(elapsed.current));
      actions.pick(g, String(secs)).then(ok => { if (!ok) sending.current = false; });
    }
  }
  function undo() {
    if (!history.length) return;
    setProgress(history[history.length - 1]);
    setHistory(h => h.slice(0, -1));
    haptic('light');
  }
  function clear() {
    setHistory(h => [...h, progress]);
    setProgress(blankProgress(kind, p));
    setSelected(null);
    haptic('light');
  }
  function giveUp() {
    save(g.id, { started: true, progress, elapsed: elapsed.current, gaveUp: true });
    actions.pick(g, 'gave');
  }

  const gaveUp = mySent === 'gave';
  // What to draw: your own attempt, or the answer once you've given up (or never played).
  const showAnswer = gaveUp || (over && mySent === null && !isSolved(kind, p, progress));
  const board = showAnswer ? answerOf(kind, p) : progress;
  const theyDone = picked.includes(other) || (over && times[other] !== null);

  // ---------- not started yet ----------
  if (!started && !finished && !over) {
    return (
      <div className="pz">
        <div className="pz-start">
          <span className="ml-eyebrow">Same puzzle as {partnerName}</span>
          <p className="pz-start-title">Fastest time wins</p>
          <ul className="pz-rules">{RULES[kind].map(r => <li key={r}>{r}</li>)}</ul>
          <button type="button" className="btn" onClick={begin}>Start the clock</button>
          <span className="hint center">{theyDone ? `${partnerName} has already finished. Their time stays hidden until you do.` : 'The clock pauses when you leave.'}</span>
        </div>
      </div>
    );
  }

  const locked = !playing;
  return (
    <div className={`pz pz-${kind}`}>
      <div className="pz-bar">
        <span className={`pz-clock${finished && !gaveUp ? ' done' : ''}`}>
          {gaveUp ? 'Gave up' : clock(finished && mySent ? Number(mySent) : elapsed.current)}
        </span>
        {playing && (
          <div className="pz-tools">
            <button type="button" className="btn ghost small" onClick={undo} disabled={!history.length}>Undo</button>
            <button type="button" className="btn ghost small" onClick={clear}>Clear</button>
          </div>
        )}
      </div>

      {kind === 'hearts' && <HeartsBoard p={p} marks={board} locked={locked} onChange={update} />}
      {kind === 'balance' && <BalanceBoard p={p} cells={board} locked={locked} onChange={update} />}
      {kind === 'trail' && <TrailBoard p={p} path={board} locked={locked} onChange={update} />}
      {kind === 'sudoku' && <SudokuBoard p={p} cells={board} locked={locked} onChange={update} selected={selected} setSelected={setSelected} />}

      {playing && <p className="hint center">{RULES[kind][2]}</p>}
      {playing && (
        <div className="pz-foot">
          <span className="hint">{theyDone ? `${partnerName} has finished ⏱️` : `${partnerName} hasn't finished yet`}</span>
          <ConfirmButton className="btn ghost small" label="Give up" confirmLabel="Give up?" onConfirm={giveUp}>Give up</ConfirmButton>
        </div>
      )}

      {finished && !over && (
        <div className="pz-wait">
          {gaveUp ? <>Here's the answer. Waiting for {partnerName}</> : <>Solved ✓ Waiting for {partnerName}</>}
          <span className="wait-dots" aria-hidden="true"><i /><i /><i /></span>
          <small>{partnerName} can't see your time until they finish too.</small>
        </div>
      )}

      {over && (times[me] !== null || times[other] !== null) && (
        <div className="pz-times">
          {[[me, 'You'], [other, partnerName]].map(([uid, name]) => (
            <div key={uid} className={`pz-time ${uid === me ? 'me' : 'them'}${g.winner === uid ? ' won' : ''}`}>
              <span>{name}</span>
              <b>{times[uid] === null ? '—' : times[uid] === 'gave' ? 'Gave up' : clock(times[uid])}</b>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function answerOf(kind, p) {
  if (kind === 'hearts') { const m = Array(p.n * p.n).fill(1); p.solution.forEach(i => { m[i] = 2; }); return m; }
  return p.solution.slice();
}

// Which square is under a finger right now.
function cellAt(e) {
  const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-cell]');
  return el ? Number(el.dataset.cell) : null;
}

// ---------- Hearts ----------
const REGION_COLORS = ['#6B3A4C', '#6E5232', '#3E5A45', '#2F5458', '#394A6B', '#54426E', '#5E5A4A', '#6A4236', '#35604F'];

function HeartsBoard({ p, marks, locked, onChange }) {
  const { n, regions } = p;
  const { bad } = heartsCheck(p, marks);
  const drag = useRef(null);

  function down(e) {
    if (locked) return;
    const i = cellAt(e);
    if (i === null) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    drag.current = { start: i, seen: new Set([i]), cross: marks[i] === 0 };
  }
  function move(e) {
    const d = drag.current;
    if (!d || !d.cross) return;
    const i = cellAt(e);
    if (i === null || d.seen.has(i)) return;
    d.seen.add(i);
    const next = marks.slice();
    d.seen.forEach(j => { if (next[j] === 0) next[j] = 1; });
    onChange(next, { keepHistory: d.seen.size === 2 });
    haptic('light');
  }
  function up() {
    const d = drag.current;
    drag.current = null;
    if (!d || d.seen.size > 1) return;
    cycle(d.start);
  }
  function cycle(i) {
    const next = marks.slice();
    next[i] = (next[i] + 1) % 3;
    haptic(next[i] === 2 ? 'select' : 'light');
    onChange(next);
  }
  const edge = (i, j) => j === null || regions[j] !== regions[i];

  return (
    <div className="hz" style={{ '--n': n }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { drag.current = null; }}>
      {regions.map((reg, i) => {
        const r = Math.floor(i / n), c = i % n;
        const cls = [
          'hz-cell', marks[i] === 2 ? 'heart' : marks[i] === 1 ? 'cross' : '', bad.has(i) ? 'bad' : '',
          edge(i, r > 0 ? i - n : null) ? 'bt' : '', edge(i, r < n - 1 ? i + n : null) ? 'bb' : '',
          edge(i, c > 0 ? i - 1 : null) ? 'bl' : '', edge(i, c < n - 1 ? i + 1 : null) ? 'br' : '',
        ].filter(Boolean).join(' ');
        return (
          <button key={i} type="button" data-cell={i} className={cls} style={{ background: REGION_COLORS[reg % REGION_COLORS.length] }} disabled={locked}
            onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cycle(i); } }}
            aria-label={`Row ${r + 1}, column ${c + 1}${marks[i] === 2 ? ', heart' : marks[i] === 1 ? ', crossed out' : ''}`}>
            {marks[i] === 2 ? <span className="hz-heart">♥</span> : marks[i] === 1 ? <span className="hz-x">✕</span> : null}
          </button>
        );
      })}
    </div>
  );
}

// ---------- Balance ----------
function BalanceBoard({ p, cells, locked, onChange }) {
  const { n, given, edges } = p;
  const { bad, badEdges } = balanceCheck(p, cells);
  function tap(i) {
    if (locked || given[i]) return;
    const next = cells.slice();
    next[i] = (next[i] + 1) % 3;
    haptic('light');
    onChange(next);
  }
  return (
    <div className="bz" style={{ '--n': n }}>
      {cells.map((v, i) => (
        <button key={i} type="button" className={`bz-cell${given[i] ? ' given' : ''}${bad.has(i) ? ' bad' : ''}`} onClick={() => tap(i)} disabled={locked || Boolean(given[i])}
          aria-label={`Row ${Math.floor(i / n) + 1}, column ${(i % n) + 1}: ${v === 1 ? 'pink' : v === 2 ? 'gold' : 'empty'}`}>
          {v ? <span className={`bz-dot ${v === 1 ? 'pink' : 'gold'}`} /> : null}
        </button>
      ))}
      {edges.map((e, k) => {
        const across = e.b === e.a + 1;
        const r = Math.floor(e.a / n), c = e.a % n;
        const style = across
          ? { '--col': c + 1, '--row': r + 0.5, '--dx': 1, '--dy': 0 }
          : { '--col': c + 0.5, '--row': r + 1, '--dx': 0, '--dy': 1 };
        return <span key={k} className={`bz-edge${badEdges.has(k) ? ' bad' : ''}`} style={style} aria-hidden="true">{e.same ? '=' : '×'}</span>;
      })}
    </div>
  );
}

// ---------- Trail ----------
function TrailBoard({ p, path, locked, onChange }) {
  const { n, numbers } = p;
  const drawing = useRef(false);
  const order = new Map(path.map((j, k) => [j, k]));
  const end = path[path.length - 1];

  function reach(j) {
    if (j === null) return;
    const at = order.get(j);
    if (at !== undefined) {
      if (at === path.length - 2) onChange(path.slice(0, -1), { keepHistory: false }); // stepping back
      return;
    }
    if (trailCanStep(p, path, j)) { onChange([...path, j], { keepHistory: false }); haptic(numbers[j] ? 'select' : 'light'); }
  }
  function down(e) {
    if (locked) return;
    const j = cellAt(e);
    if (j === null) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    drawing.current = true;
    const at = order.get(j);
    if (at !== undefined) { if (at < path.length - 1) onChange(path.slice(0, at + 1)); return; } // cut back to here
    if (!path.length && numbers[j] === 1) { onChange([j]); haptic('select'); return; }
    if (trailCanStep(p, path, j)) onChange([...path, j]);
  }
  function move(e) { if (drawing.current && !locked) reach(cellAt(e)); }
  const stop = () => { drawing.current = false; };

  const pt = j => `${(j % n) + 0.5},${Math.floor(j / n) + 0.5}`;
  return (
    <div className="tz" style={{ '--n': n }} onPointerDown={down} onPointerMove={move} onPointerUp={stop} onPointerCancel={stop}>
      <svg className="tz-line" viewBox={`0 0 ${n} ${n}`} aria-hidden="true">
        {path.length > 1 && <polyline points={path.map(pt).join(' ')} />}
      </svg>
      {numbers.map((num, j) => (
        <span key={j} data-cell={j} className={`tz-cell${order.has(j) ? ' on' : ''}${j === end ? ' end' : ''}`}>
          {num ? <b className={`tz-num${order.has(j) ? ' hit' : ''}`}>{num}</b> : null}
        </span>
      ))}
    </div>
  );
}

// ---------- Mini Sudoku ----------
function SudokuBoard({ p, cells, locked, onChange, selected, setSelected }) {
  const { bad } = sudokuCheck(p, cells);
  function put(v) {
    if (locked || selected === null || p.given[selected]) return;
    const next = cells.slice();
    next[selected] = v;
    haptic('light');
    onChange(next);
  }
  const box = selected === null ? -1 : sudokuBox(selected);
  return (
    <>
      <div className="sz">
        {cells.map((v, i) => {
          const r = Math.floor(i / 6), c = i % 6;
          const near = selected !== null && (Math.floor(selected / 6) === r || selected % 6 === c || sudokuBox(i) === box);
          return (
            <button key={i} type="button" className={`sz-cell${p.given[i] ? ' given' : ''}${bad.has(i) ? ' bad' : ''}${selected === i ? ' sel' : near ? ' near' : ''}${c === 2 ? ' br' : ''}${r === 1 || r === 3 ? ' bb' : ''}`}
              onClick={() => !locked && setSelected(i)} disabled={locked} aria-label={`Row ${r + 1}, column ${c + 1}: ${v || 'empty'}`}>
              {v || ''}
            </button>
          );
        })}
      </div>
      {!locked && (
        <div className="sz-pad">
          {[1, 2, 3, 4, 5, 6].map(v => <button key={v} type="button" className="sz-key" onClick={() => put(v)}>{v}</button>)}
          <button type="button" className="sz-key erase" onClick={() => put(0)} aria-label="Erase">⌫</button>
        </div>
      )}
    </>
  );
}
