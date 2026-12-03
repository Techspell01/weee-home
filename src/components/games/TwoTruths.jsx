import { useState } from 'react';
import { opponentOf } from '../../lib/games.js';
import { TT_ROUNDS, ttGuess, ttWrite } from '../../lib/games2.js';
import { haptic } from '../../lib/haptics.js';

// Two Truths and a Lie: write three things about you (one made up); your partner spots the lie.
export default function TwoTruths({ g, me, partnerName, actions }) {
  const st = g.state || {};
  const other = opponentOf(g, me);
  const myTurn = g.status === 'active' && g.turn === me;
  const rounds = st.rounds || [];
  const [lines, setLines] = useState(['', '', '']);
  const [lie, setLie] = useState(null);
  const name = uid => (uid === me ? 'You' : partnerName);

  function send() {
    const clean = lines.map(l => l.trim());
    if (clean.some(l => !l) || lie === null) return;
    haptic('success');
    actions.playMove(g, ttWrite(g, me, clean, lie));
    setLines(['', '', '']);
    setLie(null);
  }
  function guess(i) {
    haptic(i === st.lie ? 'success' : 'warn');
    actions.playMove(g, ttGuess(g, me, i));
  }

  const last = rounds[rounds.length - 1];
  const recap = r => (
    <div className="tt-recap">
      {r.statements.map((s, i) => (
        <div key={i} className={`tt-line${i === r.lie ? ' lie' : ''}${i === r.guess ? ' guessed' : ''}`}>
          <span>{s}</span>
          {i === r.lie && <b>Lie</b>}
        </div>
      ))}
    </div>
  );

  return (
    <div className="tt">
      <div className="tot-meta">
        <span>Round {Math.min(rounds.length + 1, TT_ROUNDS)} of {TT_ROUNDS}</span>
        <span>🕵️ You {st.score?.[me] || 0} · {partnerName} {st.score?.[other] || 0}</span>
      </div>

      {last && g.status === 'active' && (
        <div className={`tot-last${last.guess === last.lie ? ' match' : ''}`} key={rounds.length}>
          {last.guess === last.lie
            ? <>{name(last.author === me ? other : me)} spotted {last.author === me ? 'your' : `${partnerName}'s`} lie 🕵️</>
            : <>{last.author === me ? `${partnerName} fell for it` : `You fell for ${partnerName}'s lie`} 😏</>}
        </div>
      )}

      {g.status === 'active' && st.phase === 'write' && (myTurn ? (
        <div className="ml-card tt-card">
          <span className="ml-eyebrow">Your turn to write</span>
          <p className="tt-help">Two true things about you, one made up. Tap the box next to the lie.</p>
          {lines.map((l, i) => (
            <div key={i} className="tt-field">
              <input className="input" value={l} maxLength={90} placeholder={['I once…', 'I have never…', 'As a kid I…'][i]}
                onChange={e => setLines(ls => ls.map((x, j) => (j === i ? e.target.value : x)))} />
              <button type="button" className={`tt-mark${lie === i ? ' on' : ''}`} onClick={() => setLie(i)} aria-label={`Mark line ${i + 1} as the lie`}>{lie === i ? 'Lie' : ''}</button>
            </div>
          ))}
          <button type="button" className="btn" onClick={send} disabled={lines.some(l => !l.trim()) || lie === null}>Send to {partnerName}</button>
        </div>
      ) : <p className="tot-wait">{partnerName} is writing<span className="wait-dots" aria-hidden="true"><i /><i /><i /></span></p>)}

      {g.status === 'active' && st.phase === 'guess' && (myTurn ? (
        <div className="ml-card tt-card">
          <span className="ml-eyebrow">Which one is the lie?</span>
          {st.statements.map((s, i) => (
            <button key={i} type="button" className="tt-opt" onClick={() => guess(i)}>{s}</button>
          ))}
        </div>
      ) : <p className="tot-wait">{partnerName} is hunting for your lie<span className="wait-dots" aria-hidden="true"><i /><i /><i /></span></p>)}

      {rounds.length > 0 && (
        <div className="tt-log">
          {[...rounds].reverse().map((r, k) => (
            <div key={k} className="tot-row">
              <span className="tot-q">{r.author === me ? 'Your three' : `${partnerName}'s three`} · {r.guess === r.lie ? 'lie spotted' : 'fooled them'}</span>
              {recap(r)}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
