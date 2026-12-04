import { seatOf, userAtSeat } from '../../lib/games.js';
import { LADDERS, SNAKES, snakesCell, snakesRoll } from '../../lib/games3.js';
import { haptic } from '../../lib/haptics.js';
import { Die, useRoll } from './Dice.jsx';

const center = n => { const { row, col } = snakesCell(n); return [col + 0.5, row + 0.5]; };

// A ladder: two rails and rungs, drawn in ink.
function Ladder({ from, to }) {
  const [x1, y1] = center(from), [x2, y2] = center(to);
  const len = Math.hypot(x2 - x1, y2 - y1);
  const nx = -(y2 - y1) / len * 0.17, ny = (x2 - x1) / len * 0.17;
  const rungs = Math.max(2, Math.round(len / 0.42));
  return (
    <g className="sl-ladder">
      <path d={`M${x1 + nx} ${y1 + ny}L${x2 + nx} ${y2 + ny}M${x1 - nx} ${y1 - ny}L${x2 - nx} ${y2 - ny}`} />
      {Array.from({ length: rungs - 1 }, (_, k) => {
        const t = (k + 1) / rungs;
        const x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t;
        return <path key={k} className="rung" d={`M${x + nx} ${y + ny}L${x - nx} ${y - ny}`} />;
      })}
    </g>
  );
}

// A wiggly snake from head (top) to tail.
function Snake({ from, to, k }) {
  const [x1, y1] = center(from), [x2, y2] = center(to);
  const dx = x2 - x1, dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  const nx = -dy / len, ny = dx / len;
  const w = 0.55 * (k % 2 ? 1 : -1);
  const p = t => [x1 + dx * t, y1 + dy * t];
  const [ax, ay] = p(0.33), [bx, by] = p(0.66);
  const d = `M${x1} ${y1}C${ax + nx * w} ${ay + ny * w} ${ax - nx * w} ${ay - ny * w} ${(x1 + x2) / 2} ${(y1 + y2) / 2}S${bx - nx * w} ${by - ny * w} ${x2} ${y2}`;
  const hue = ['#7DCB97', '#9FD18B', '#8CC9C0', '#B6D77A'][k % 4];
  return (
    <g className="sl-snake">
      <path className="body-ink" d={d} />
      <path className="body" d={d} style={{ stroke: hue }} />
      <circle cx={x1} cy={y1} r="0.26" fill={hue} className="head" />
      <circle cx={x1 - 0.08} cy={y1 - 0.06} r="0.045" className="eye" />
      <circle cx={x1 + 0.08} cy={y1 - 0.06} r="0.045" className="eye" />
    </g>
  );
}

// Snakes & Ladders: roll, move, climb or slide. First to 100 wins.
export default function SnakesLadders({ g, me, partnerName, actions }) {
  const st = g.state || {};
  const pos = st.pos || [0, 0];
  const mySeat = seatOf(g, me);
  const myTurn = g.status === 'active' && g.turn === me;
  const last = st.last;
  const [rolling, roll] = useRoll(async n => {
    haptic(n === 6 ? 'success' : 'select');
    await actions.playMove(g, snakesRoll(g, me, n));
  });

  const who = s => (userAtSeat(g, s) === me ? 'me' : 'them');
  const tokenAt = s => {
    const n = pos[s - 1] || 1; // not started yet: waiting by square 1
    const { row, col } = snakesCell(n);
    const both = (pos[0] || 1) === (pos[1] || 1);
    const nudge = both ? (s === 1 ? -0.17 : 0.17) : 0;
    return { left: `${(col + 0.5 + nudge) * 10}%`, top: `${(row + 0.5) * 10}%` };
  };
  const lastText = () => {
    if (!last) return myTurn ? 'Tap Roll to start' : `${partnerName} rolls first`;
    const name = userAtSeat(g, last.seat) === me ? 'You' : partnerName;
    if (last.stuck) return `${name} rolled ${last.roll}: too far, staying on ${last.from}`;
    if (last.via === 'ladder') return `${name} rolled ${last.roll} and climbed a ladder to ${last.to} 🪜`;
    if (last.via === 'snake') return `${name} rolled ${last.roll}… a snake! Down to ${last.to} 🐍`;
    return `${name} rolled ${last.roll}, now on ${last.to}${last.roll === 6 && g.status === 'active' ? '. Roll again!' : ''}`;
  };

  return (
    <div className="sl">
      <div className="sl-board">
        {Array.from({ length: 100 }, (_, k) => {
          const n = 100 - k;
          const { row, col } = snakesCell(n);
          return (
            <span key={n} className={`sl-cell${(row + col) % 2 ? ' alt' : ''}${n === 100 ? ' goal' : ''}`} style={{ gridRow: row + 1, gridColumn: col + 1 }}>
              <small>{n === 100 ? '🏁' : n}</small>
            </span>
          );
        })}
        <svg className="sl-art" viewBox="0 0 10 10" aria-hidden="true">
          {Object.entries(LADDERS).map(([a, b]) => <Ladder key={`l${a}`} from={Number(a)} to={b} />)}
          {Object.entries(SNAKES).map(([a, b], k) => <Snake key={`s${a}`} from={Number(a)} to={b} k={k} />)}
        </svg>
        {[1, 2].map(s => (
          <span key={s} className={`sl-token disc ${who(s)}${last?.seat === s ? ' moved' : ''}${!pos[s - 1] ? ' waiting' : ''}`} style={tokenAt(s)} aria-label={`${who(s) === 'me' ? 'You' : partnerName}: square ${pos[s - 1] || 'start'}`} />
        ))}
      </div>

      <div className="roll-bar">
        <Die value={last?.roll} rolling={rolling} who={myTurn || rolling ? 'me' : 'them'} />
        <div className="roll-text">
          <p>{lastText()}</p>
          {myTurn && <button type="button" className="btn" onClick={roll} disabled={rolling}>{rolling ? 'Rolling…' : 'Roll'}</button>}
        </div>
      </div>
    </div>
  );
}
