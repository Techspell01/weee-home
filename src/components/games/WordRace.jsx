import { useEffect, useRef, useState } from 'react';
import { opponentOf, raceText, raceTimes } from '../../lib/games.js';
import { WORD_TRIES, wordMarks, wordScore } from '../../lib/games2.js';
import { clock } from '../../lib/puzzles.js';
import { haptic } from '../../lib/haptics.js';

// Word Race: you both get the same secret word. Fewest tries wins; time breaks a tie.
const key = id => `weee:word:${id}`;
const load = id => { try { return JSON.parse(localStorage.getItem(key(id))) || {}; } catch { return {}; } };
const save = (id, v) => { try { localStorage.setItem(key(id), JSON.stringify(v)); } catch { /* ignore */ } };
const ROWS = ['QWERTYUIOP', 'ASDFGHJKL', '⏎ZXCVBNM⌫'];

export default function WordRace({ g, me, partnerName, actions, myPicks }) {
  const answer = g.state?.puzzle?.word || '';
  const other = opponentOf(g, me);
  const picked = g.state?.picked || [];
  const times = raceTimes(g);
  const sent = myPicks.find(x => x.game_id === g.id && x.round === 1)?.pick ?? (times[me] !== null ? String(times[me]) : null);
  const finished = sent !== null || picked.includes(me);
  const over = g.status === 'done';

  const saved = useRef(load(g.id));
  const [started, setStarted] = useState(Boolean(saved.current.started));
  const [guesses, setGuesses] = useState(saved.current.guesses || []);
  const [typing, setTyping] = useState('');
  const [shake, setShake] = useState(0);
  const elapsed = useRef(saved.current.elapsed || 0);
  const [, tick] = useState(0);
  const playing = started && !finished && !over;
  const guessesRef = useRef(guesses);
  guessesRef.current = guesses;

  useEffect(() => {
    if (!playing) return;
    let last = Date.now();
    const step = () => {
      const t = Date.now();
      if (document.visibilityState === 'visible') elapsed.current += (t - last) / 1000;
      last = t;
      save(g.id, { started: true, guesses: guessesRef.current, elapsed: elapsed.current });
      tick(x => x + 1);
    };
    const iv = setInterval(step, 1000);
    document.addEventListener('visibilitychange', step);
    return () => { clearInterval(iv); document.removeEventListener('visibilitychange', step); step(); };
  }, [playing, g.id]);

  function press(k) {
    if (!playing) return;
    if (k === '⌫') { setTyping(t => t.slice(0, -1)); return; }
    if (k === '⏎') { submit(); return; }
    if (/^[A-Z]$/.test(k)) setTyping(t => (t.length < 5 ? t + k : t));
  }
  function submit() {
    if (typing.length !== 5) { setShake(s => s + 1); haptic('warn'); return; }
    const next = [...guesses, typing];
    setGuesses(next);
    setTyping('');
    save(g.id, { started: true, guesses: next, elapsed: elapsed.current });
    if (typing === answer) { haptic('success'); actions.pick(g, String(wordScore(next.length, elapsed.current))); }
    else if (next.length >= WORD_TRIES) { haptic('warn'); actions.pick(g, 'gave'); }
    else haptic('light');
  }

  // A real keyboard works too.
  useEffect(() => {
    if (!playing) return;
    const onKey = e => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'Enter') press('⏎');
      else if (e.key === 'Backspace') press('⌫');
      else if (/^[a-zA-Z]$/.test(e.key)) press(e.key.toUpperCase());
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!answer) return <p className="hint center">This word didn't load. End it and start a new one.</p>;
  const theyDone = picked.includes(other) || (over && times[other] !== null);

  if (!started && !finished && !over) {
    return (
      <div className="pz">
        <div className="pz-start">
          <span className="ml-eyebrow">Same word as {partnerName}</span>
          <p className="pz-start-title">Fewest tries wins</p>
          <ul className="pz-rules">
            <li>Guess the five-letter word in six tries.</li>
            <li>Green: right letter, right spot. Gold: in the word, wrong spot.</li>
            <li>A tie on tries goes to the faster time.</li>
          </ul>
          <button type="button" className="btn" onClick={() => { haptic('select'); setStarted(true); save(g.id, { started: true, guesses: [], elapsed: 0 }); }}>Start the clock</button>
          <span className="hint center">{theyDone ? `${partnerName} has already finished. Their score stays hidden until you do.` : 'The clock pauses when you leave.'}</span>
        </div>
      </div>
    );
  }

  // Letters you've learnt something about, for the keyboard.
  const known = {};
  guesses.forEach(w => wordMarks(w, answer).forEach((m, i) => {
    const rank = { g: 3, y: 2, x: 1 };
    if ((rank[m] || 0) > (rank[known[w[i]]] || 0)) known[w[i]] = m;
  }));
  const rows = Array.from({ length: WORD_TRIES }, (_, r) => (r < guesses.length ? guesses[r] : r === guesses.length && playing ? typing : ''));
  const solved = guesses.includes(answer);

  return (
    <div className="pz wr">
      <div className="pz-bar">
        <span className={`pz-clock${finished && solved ? ' done' : ''}`}>{sent && sent !== 'gave' ? raceText('wordrace', Number(sent)) : clock(elapsed.current)}</span>
        <span className="hint">{theyDone ? `${partnerName} has finished ⏱️` : over ? '' : `${partnerName} hasn't finished yet`}</span>
      </div>

      <div className="wr-grid">
        {rows.map((w, r) => {
          const marks = r < guesses.length ? wordMarks(w, answer) : null;
          return (
            <div key={r === guesses.length ? `now-${shake}` : r} className={`wr-row${r === guesses.length && shake ? ' shake' : ''}`}>
              {Array.from({ length: 5 }, (_, i) => (
                <span key={i} className={`wr-tile${w[i] ? ' filled' : ''}${marks ? ` m-${marks[i]}` : ''}`} style={marks ? { animationDelay: `${i * 90}ms` } : undefined}>{w[i] || ''}</span>
              ))}
            </div>
          );
        })}
      </div>

      {(finished || over) && (
        <div className="pz-wait">
          The word was <b className="wr-answer">{answer}</b>
          {!over && <>Waiting for {partnerName}<span className="wait-dots" aria-hidden="true"><i /><i /><i /></span></>}
        </div>
      )}

      {playing && (
        <div className="wr-keys">
          {ROWS.map(row => (
            <div key={row} className="wr-krow">
              {[...row].map(k => (
                <button key={k} type="button" className={`wr-key${k === '⏎' || k === '⌫' ? ' wide' : ''}${known[k] ? ` m-${known[k]}` : ''}`} onClick={() => press(k)}
                  aria-label={k === '⏎' ? 'Enter' : k === '⌫' ? 'Delete' : k}>{k === '⏎' ? 'Enter' : k}</button>
              ))}
            </div>
          ))}
        </div>
      )}

      {over && (times[me] !== null || times[other] !== null) && (
        <div className="pz-times">
          {[[me, 'You'], [other, partnerName]].map(([uid, name]) => (
            <div key={uid} className={`pz-time ${uid === me ? 'me' : 'them'}${g.winner === uid ? ' won' : ''}`}>
              <span>{name}</span>
              <b>{times[uid] === null ? '—' : raceText('wordrace', times[uid])}</b>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
