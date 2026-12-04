import { useState } from 'react';
import { opponentOf } from '../../lib/games.js';
import { HANG_LIVES, HANG_ROUNDS, cleanWord, hangGuess, hangMisses, hangOk, hangSet } from '../../lib/games3.js';
import { haptic } from '../../lib/haptics.js';

const ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

// The little man, drawn one line per wrong letter.
export function Gallows({ misses, lost = false }) {
  const parts = [
    <circle key="h" cx="64" cy="34" r="9" />,
    <path key="b" d="M64 43 L64 70" />,
    <path key="la" d="M64 50 L53 61" />,
    <path key="ra" d="M64 50 L75 61" />,
    <path key="ll" d="M64 70 L55 86" />,
    <path key="rl" d="M64 70 L73 86" />,
  ];
  return (
    <svg className={`hang-art${lost ? ' lost' : ''}`} viewBox="0 0 100 100" aria-label={`${misses} of ${HANG_LIVES} wrong`}>
      <path className="frame" d="M14 94 Q40 91 62 94 M26 93 L27 10 Q46 9 64 11 L64 25 M27 26 L42 11" />
      {parts.slice(0, misses)}
      {lost && <path className="face" d="M60 31 l3 3 m0 -3 l-3 3 M65 31 l3 3 m0 -3 l-3 3" />}
    </svg>
  );
}

function Word({ word, guessed, reveal = false }) {
  return (
    <div className="hang-word">
      {word.split(' ').map((w, wi) => (
        <span key={wi} className="hang-w">
          {[...w].map((l, i) => {
            const shown = guessed.includes(l);
            return <span key={i} className={`hang-l${shown ? ' on' : reveal ? ' missed' : ''}`}>{shown || reveal ? l : ''}</span>;
          })}
        </span>
      ))}
    </div>
  );
}

// Hangman: write a word for them, guess theirs. Four rounds.
export default function Hangman({ g, me, partnerName, actions }) {
  const st = g.state || {};
  const other = opponentOf(g, me);
  const myTurn = g.status === 'active' && g.turn === me;
  const rounds = st.rounds || [];
  const score = st.score || {};
  const guessed = st.guessed || [];
  const [word, setWord] = useState('');
  const [hint, setHint] = useState('');
  const [busy, setBusy] = useState(false);
  const last = rounds[rounds.length - 1];

  async function send() {
    if (!hangOk(word) || busy) return;
    setBusy(true);
    haptic('success');
    const ok = await actions.playMove(g, hangSet(g, me, word, hint));
    setBusy(false);
    if (ok) { setWord(''); setHint(''); }
  }
  function guess(l) {
    const ch = hangGuess(g, me, l);
    if (!ch) return;
    haptic(st.word.includes(l) ? 'select' : 'warn');
    actions.playMove(g, ch);
  }

  const misses = st.word ? hangMisses(st.word, guessed) : 0;
  const lastLine = last && (
    <div className={`tot-last${last.got ? ' match' : ''}`} key={rounds.length}>
      {last.setter === me
        ? (last.got ? `${partnerName} guessed your word ${last.word} 🎯` : `${partnerName} couldn't get ${last.word} 😈`)
        : (last.got ? `You got ${last.word} 🎯` : `It was ${last.word} 😵`)}
    </div>
  );

  return (
    <div className="hang">
      <div className="tot-meta">
        <span>Round {Math.min(rounds.length + 1, HANG_ROUNDS)} of {HANG_ROUNDS}</span>
        <span>You {score[me] || 0} · {partnerName} {score[other] || 0}</span>
      </div>
      {g.status === 'active' && lastLine}

      {g.status === 'active' && st.phase === 'write' && (myTurn ? (
        <div className="ml-card hang-card">
          <span className="ml-eyebrow">Your turn to hide a word</span>
          <input className="input hang-input" value={word} maxLength={24} placeholder="A word or short phrase" autoCapitalize="characters"
            onChange={e => setWord(e.target.value.replace(/[^A-Za-z ]/g, ''))} />
          <input className="input" value={hint} maxLength={60} placeholder="Hint (optional): a food, a place we went…" onChange={e => setHint(e.target.value)} />
          <p className="hint">Letters only. {partnerName} gets {HANG_LIVES} wrong guesses.</p>
          <button type="button" className="btn" onClick={send} disabled={!hangOk(word) || busy}>Send to {partnerName}</button>
        </div>
      ) : <p className="tot-wait">{partnerName} is thinking of a word<span className="wait-dots" aria-hidden="true"><i /><i /><i /></span></p>)}

      {g.status === 'active' && st.phase === 'guess' && st.word && (
        <div className="ml-card hang-card">
          <span className="ml-eyebrow">{st.setter === me ? `${partnerName} is guessing your word` : `Guess ${partnerName}'s word`}</span>
          {st.hint && <p className="hang-hint">Hint: {st.hint}</p>}
          <Gallows misses={misses} />
          <Word word={st.word} guessed={guessed} />
          {st.setter === me && <p className="hint center">Your word: <b>{cleanWord(st.word)}</b> · {HANG_LIVES - misses} wrong guesses left</p>}
          {myTurn && st.setter !== me && <>
            <p className="hint center">{HANG_LIVES - misses} wrong {HANG_LIVES - misses === 1 ? 'guess' : 'guesses'} left</p>
            <div className="kb-keys">
              {ROWS.map(row => (
                <div key={row} className="kb-krow">
                  {[...row].map(l => {
                    const used = guessed.includes(l);
                    const cls = used ? (st.word.includes(l) ? ' m-g' : ' m-x') : '';
                    return <button key={l} type="button" className={`kb-key${cls}`} onClick={() => guess(l)} disabled={used}>{l}</button>;
                  })}
                </div>
              ))}
            </div>
          </>}
        </div>
      )}

      {rounds.length > 0 && (g.status === 'done' || rounds.length > 0) && (
        <div className="tt-log">
          {rounds.slice().reverse().map((r, k) => (
            <div key={k} className="tot-row hang-row">
              <Gallows misses={hangMisses(r.word, r.guessed)} lost={!r.got} />
              <div>
                <span className="tot-q">{r.setter === me ? 'Your word' : `${partnerName}'s word`}{r.hint ? ` · ${r.hint}` : ''}</span>
                <Word word={r.word} guessed={r.guessed} reveal />
                <span className="hint">{r.got ? (r.setter === me ? `${partnerName} got it` : 'You got it') : (r.setter === me ? `${partnerName} missed it` : 'You missed it')}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
