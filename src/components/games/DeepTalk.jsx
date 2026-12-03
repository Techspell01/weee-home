import { DEEP_LEVELS, deepDone, deepDraw, deepText } from '../../lib/games2.js';
import { haptic } from '../../lib/haptics.js';

// Deep Talk: pick a deck, draw a question, answer it (out loud, on a call or in Chat), pass the turn.
export default function DeepTalk({ g, me, partnerName, actions }) {
  const st = g.state || {};
  const card = st.card;
  const log = st.log || [];
  const myTurn = g.status === 'active' && g.turn === me;
  const level = l => DEEP_LEVELS.find(x => x[0] === l) || DEEP_LEVELS[0];

  function draw(l) { haptic('select'); actions.playMove(g, deepDraw(g, me, l)); }
  function done() { haptic('success'); actions.playMove(g, deepDone(g, me)); }

  return (
    <div className="tod">
      {g.status === 'active' && (card ? (
        <div className={`tod-card dt-${card.level}`} key={`${card.level}${card.i}`}>
          <span className="tod-type dt-type">{level(card.level)[1]} {level(card.level)[2]}</span>
          <p className="tod-text">{deepText(card)}</p>
          <span className="tod-for">{card.by === me ? 'You answer first, then ask it back' : `${partnerName} answers first, then you`}</span>
          {card.by === me && <button type="button" className="btn" onClick={done}>We talked about it ✓</button>}
        </div>
      ) : myTurn ? (
        <>
          <div className="tod-empty">
            <span className="tod-empty-mark" aria-hidden="true">💬</span>
            <p>Pick a deck</p>
          </div>
          <div className="dt-choose">
            {DEEP_LEVELS.map(([key, label, emoji]) => (
              <button key={key} type="button" className={`dt-pick dt-${key}`} onClick={() => draw(key)}>{emoji}<span>{label}</span></button>
            ))}
          </div>
        </>
      ) : (
        <div className="tod-empty">
          <span className="tod-empty-mark" aria-hidden="true">💬</span>
          <p>{partnerName} is picking a question</p>
        </div>
      ))}

      {log.length > 0 && (
        <div className="tod-log">
          <div className="label">Talked about · {log.length}</div>
          {log.slice(0, 20).map((c, k) => (
            <div key={k} className="tod-row">
              <span className="tod-tag dt-tag">{level(c.level)[2]}</span>
              <span>{deepText(c)}</span>
              <span className="tod-row-state">{c.by === me ? 'you' : partnerName}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
