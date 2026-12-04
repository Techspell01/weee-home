import { useState } from 'react';
import { seatOf, userAtSeat } from '../../lib/games.js';
import { CK, ckFresh, ckKing, ckMove, ckMoves, ckOwner } from '../../lib/games3.js';
import { haptic } from '../../lib/haptics.js';

// Checkers: tap your piece, then where it goes. Captures are a must; keep jumping while you can.
export default function Checkers({ g, me, partnerName, actions }) {
  const st = g.state?.cells ? g.state : ckFresh();
  const s = seatOf(g, me);
  const myTurn = g.status === 'active' && g.turn === me;
  const moves = myTurn ? ckMoves(st.cells, s, st.chain) : [];
  const mustJump = moves.some(m => m.over !== null);
  const [picked, setPicked] = useState(null);
  const sel = st.chain !== null && st.chain !== undefined && myTurn ? st.chain : picked;
  const targets = new Map(moves.filter(m => m.from === sel).map(m => [m.to, m]));
  const canPick = new Set(moves.map(m => m.from));
  const last = st.last;

  function tap(i) {
    if (!myTurn) return;
    if (targets.has(i)) {
      const ch = ckMove(g, me, sel, i);
      if (!ch) return;
      haptic(ch.state.last.over !== null ? 'success' : 'select');
      setPicked(null);
      actions.playMove(g, ch);
      return;
    }
    if (canPick.has(i)) { setPicked(i); haptic('light'); }
  }

  // Seat 2 sees the board turned round, so your pieces are always at the bottom.
  const order = Array.from({ length: CK * CK }, (_, k) => (s === 1 ? k : CK * CK - 1 - k));
  const count = seat => st.cells.filter(v => ckOwner(v) === seat).length;
  const status = () => {
    if (g.status !== 'active') return null;
    if (!myTurn) return last?.over !== null && last && userAtSeat(g, last.seat) !== me ? `${partnerName} jumped your piece 😬` : null;
    if (st.chain !== null && st.chain !== undefined) return 'Keep jumping! ✨';
    if (mustJump) return 'You can capture, so you must. Tap the glowing piece.';
    return sel === null ? 'Tap one of your pieces' : 'Now tap where it goes';
  };

  return (
    <div className="ck-wrap">
      <div className="ck">
        {order.map(i => {
          const v = st.cells[i];
          const r = Math.floor(i / CK), c = i % CK;
          const dark = (r + c) % 2 === 1;
          const owner = ckOwner(v);
          const who = owner ? (userAtSeat(g, owner) === me ? 'me' : 'them') : '';
          const cls = ['ck-sq', dark ? 'dark' : 'light', sel === i ? 'sel' : '', targets.has(i) ? 'target' : '',
            last && (last.from === i || last.to === i) ? 'trail' : ''].filter(Boolean).join(' ');
          return (
            <button key={i} type="button" className={cls} onClick={() => tap(i)} disabled={!dark || !myTurn}
              aria-label={`Row ${r + 1}, column ${c + 1}${owner ? `, ${who === 'me' ? 'your' : 'their'} ${ckKing(v) ? 'king' : 'piece'}` : ''}`}>
              {owner ? (
                <span className={`ck-piece disc ${who}${canPick.has(i) && (mustJump || sel === null) ? ' can' : ''}${last?.to === i ? ' moved' : ''}`}>
                  {ckKing(v) && <i>👑</i>}
                </span>
              ) : targets.has(i) ? <span className="ck-dot" /> : null}
            </button>
          );
        })}
      </div>
      {status() && <p className="hint center">{status()}</p>}
      <p className="hint center">Pieces left: you {count(s)} · {partnerName} {count(3 - s)}</p>
    </div>
  );
}
