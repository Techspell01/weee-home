import { seatOf, turnMove, userAtSeat } from '../../lib/games.js';
import { GOMOKU_N, gomokuResult } from '../../lib/games2.js';
import { haptic } from '../../lib/haptics.js';

// Five in a Row: place a stone on your turn; five in a line (any direction) wins.
export default function Gomoku({ g, me, actions }) {
  const cells = g.state?.cells || Array(GOMOKU_N * GOMOKU_N).fill(0);
  const myTurn = g.status === 'active' && g.turn === me;
  const line = new Set(g.state?.line || []);

  function play(i) {
    if (!myTurn || cells[i]) return;
    const next = cells.slice();
    next[i] = seatOf(g, me);
    haptic('select');
    actions.playMove(g, turnMove(g, me, next, i, gomokuResult(next, i)));
  }

  return (
    <div className={`gmk${myTurn ? ' my-turn' : ''}${line.size ? ' has-win' : ''}`} style={{ '--n': GOMOKU_N }}>
      {cells.map((c, i) => (
        <button key={i} type="button" className="gmk-cell" onClick={() => play(i)} disabled={!myTurn || Boolean(c)}
          aria-label={c ? `${userAtSeat(g, c) === me ? 'Your' : 'Their'} stone` : `Empty point ${i + 1}`}>
          {c ? <span className={`disc ${userAtSeat(g, c) === me ? 'me' : 'them'}${line.has(i) ? ' win' : ''}${g.state?.last === i ? ' placed' : ''}`} /> : null}
        </button>
      ))}
    </div>
  );
}
