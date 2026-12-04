import { seatOf, userAtSeat } from '../../lib/games.js';
import { SEA_N, SEA_SHIPS, seaFire, seaShuffle, seaSunk } from '../../lib/games3.js';
import { haptic } from '../../lib/haptics.js';

// One sea: `fleet` are the ships drawn (yours, or theirs once sunk / game over), `shots` the shots fired at it.
function Sea({ fleet, shots, showShips, onFire, last, small = false, label }) {
  const shipAt = new Map();
  fleet.forEach((ship, k) => ship.forEach(i => shipAt.set(i, k)));
  const sunk = new Set(fleet.flatMap(ship => (seaSunk(ship, shots) ? ship : [])));
  return (
    <div className={`sea${small ? ' small' : ''}${onFire ? ' aim' : ''}`} style={{ '--n': SEA_N }} role="grid" aria-label={label}>
      {Array.from({ length: SEA_N * SEA_N }, (_, i) => {
        const shot = shots.includes(i);
        const ship = shipAt.has(i);
        const drawShip = ship && (showShips || sunk.has(i));
        const k = shipAt.get(i);
        const nb = j => shipAt.get(j) === k;
        const r = Math.floor(i / SEA_N), c = i % SEA_N;
        const joins = drawShip ? [c > 0 && nb(i - 1) ? 'jl' : '', c < SEA_N - 1 && nb(i + 1) ? 'jr' : '', r > 0 && nb(i - SEA_N) ? 'jt' : '', r < SEA_N - 1 && nb(i + SEA_N) ? 'jb' : ''].filter(Boolean).join(' ') : '';
        const cls = ['sea-cell', drawShip ? `ship ${joins}` : '', sunk.has(i) ? 'sunk' : '', shot ? (ship ? 'hit' : 'miss') : '', last === i ? 'last' : ''].filter(Boolean).join(' ');
        return (
          <button key={i} type="button" className={cls} disabled={!onFire || shot} onClick={() => onFire?.(i)}
            aria-label={`Row ${r + 1}, column ${c + 1}${shot ? (ship ? ', hit' : ', miss') : ''}`}>
            {shot ? (ship ? <span className="boom">✹</span> : <span className="sea-miss" />) : null}
          </button>
        );
      })}
    </div>
  );
}

// Sea Battle: fire at their hidden fleet; a hit fires again; sink them all to win.
export default function SeaBattle({ g, me, partnerName, actions }) {
  const st = g.state || {};
  const s = seatOf(g, me);
  const myTurn = g.status === 'active' && g.turn === me;
  const myFleet = st.fleets?.[s - 1] || [];
  const theirFleet = st.fleets?.[2 - s] || [];
  const myShots = st.shots?.[s - 1] || [];
  const theirShots = st.shots?.[2 - s] || [];
  const last = st.last;
  const over = g.status === 'done';

  function fire(i) {
    if (!myTurn) return;
    const ch = seaFire(g, me, i);
    if (!ch) return;
    haptic(ch.state.last.hit ? 'success' : 'light');
    actions.playMove(g, ch);
  }
  function shuffle() {
    const ch = seaShuffle(g, me);
    if (ch) { haptic('select'); actions.playMove(g, ch); }
  }

  const left = (fleet, shots) => fleet.filter(sh => !seaSunk(sh, shots)).length;
  const lastText = () => {
    if (!last) return myTurn ? 'Tap a square on their sea to fire.' : `${partnerName} fires first.`;
    const mine = userAtSeat(g, last.seat) === me;
    const name = mine ? 'You' : partnerName;
    if (last.sunk) return `${name} sank a ${last.sunk}-long ship! 🚢💥${!over ? ' Fire again' : ''}`;
    if (last.hit) return `${name} hit a ship! 💥${!over ? ' Fire again' : ''}`;
    return `${name} missed. Splash 💦`;
  };

  return (
    <div className="seab">
      <p className={`sea-news${last?.hit ? ' hit' : ''}`}>{lastText()}</p>
      <div className="sea-head">
        <b>{partnerName}'s sea</b>
        <span className="hint">{left(theirFleet, myShots)} of {SEA_SHIPS.length} ships left</span>
      </div>
      <Sea fleet={theirFleet} shots={myShots} showShips={over} onFire={myTurn ? fire : null}
        last={last && userAtSeat(g, last.seat) === me ? last.i : null} label={`${partnerName}'s sea`} />

      <div className="sea-head">
        <b>Your fleet</b>
        <span className="hint">{left(myFleet, theirShots)} of {SEA_SHIPS.length} ships afloat</span>
        {myTurn && !myShots.length && <button type="button" className="btn ghost small" onClick={shuffle}>Shuffle ships</button>}
      </div>
      <Sea fleet={myFleet} shots={theirShots} showShips small
        last={last && userAtSeat(g, last.seat) !== me ? last.i : null} label="Your fleet" />
    </div>
  );
}
