import { DOTS, DOTS_LINES, dotsAcross, dotsDown, dotsMove, userAtSeat } from '../../lib/games.js';
import { haptic } from '../../lib/haptics.js';

// Dots and Boxes: take turns drawing a line; close a box to claim it and go again.
export default function DotsBoxes({ g, me, actions }) {
  const st = g.state || {};
  const lines = st.lines || Array(DOTS_LINES).fill(0);
  const boxes = st.boxes || Array(DOTS * DOTS).fill(0);
  const closed = new Set(st.closed || []);
  const myTurn = g.status === 'active' && g.turn === me;
  const who = seat => (userAtSeat(g, seat) === me ? 'me' : 'them');

  function draw(line) {
    if (!myTurn || lines[line]) return;
    const move = dotsMove(g, me, line);
    if (!move) return;
    haptic(move.state.closed.length ? 'success' : 'select');
    actions.playMove(g, move);
  }

  const size = DOTS * 2 + 1;
  const cells = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const key = `${r}-${c}`;
      if (r % 2 === 0 && c % 2 === 0) { cells.push(<span key={key} className="db-dot" />); continue; }
      if (r % 2 === 1 && c % 2 === 1) {
        const b = ((r - 1) / 2) * DOTS + (c - 1) / 2;
        cells.push(<span key={key} className={`db-box${boxes[b] ? ` ${who(boxes[b])}` : ''}${closed.has(b) ? ' fresh' : ''}`} aria-hidden="true">{boxes[b] ? '♥' : ''}</span>);
        continue;
      }
      const across = r % 2 === 0;
      const line = across ? dotsAcross(r / 2, (c - 1) / 2) : dotsDown((r - 1) / 2, c / 2);
      const seat = lines[line];
      cells.push(
        <button key={key} type="button" className={`db-line ${across ? 'across' : 'down'}${seat ? ` drawn ${who(seat)}` : ''}${st.last === line ? ' last' : ''}`}
          onClick={() => draw(line)} disabled={!myTurn || Boolean(seat)}
          aria-label={seat ? `Line drawn by ${who(seat) === 'me' ? 'you' : 'them'}` : `Draw a line ${across ? 'across' : 'down'}`}>
          <i />
        </button>,
      );
    }
  }

  return (
    <div className={`dots${myTurn ? ' my-turn' : ''}`} style={{ '--n': DOTS }}>
      {cells}
    </div>
  );
}
