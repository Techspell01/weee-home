import { useEffect, useRef } from 'react';
import { seatOf, userAtSeat } from '../../lib/games.js';
import { LUDO_HOME, LUDO_LANE, LUDO_SAFE, LUDO_START, LUDO_TRACK, ludoCell, ludoFresh, ludoMovable, ludoMove, ludoRoll } from '../../lib/games3.js';
import { haptic } from '../../lib/haptics.js';
import { Die, useRoll } from './Dice.jsx';

// Yard spots (top-left corner of a 2×2 area) for each seat's four tokens.
const YARD = [
  [[1, 1], [1, 3], [3, 1], [3, 3]],
  [[10, 10], [10, 12], [12, 10], [12, 12]],
];
const at = ([r, c], span = 1) => ({ gridRow: `${r + 1} / span ${span}`, gridColumn: `${c + 1} / span ${span}` });

// Ludo for two: race all four tokens round the board and home to the middle.
export default function Ludo({ g, me, partnerName, actions }) {
  const st = { ...ludoFresh(), ...(g.state || {}) };
  const mySeat = seatOf(g, me);
  const myTurn = g.status === 'active' && g.turn === me;
  const who = s => (userAtSeat(g, s) === me ? 'me' : 'them');
  const movable = myTurn && st.roll ? ludoMovable(st.tokens, mySeat, st.roll) : [];
  const last = st.last;
  const sent = useRef(null);

  const [rolling, roll] = useRoll(async n => {
    haptic(n === 6 ? 'success' : 'select');
    await actions.playMove(g, ludoRoll(g, me, n));
  });
  async function move(k) {
    if (!movable.includes(k) || sent.current === g.updated_at) return;
    sent.current = g.updated_at;
    const ch = ludoMove(g, me, k);
    if (!ch) return;
    haptic(ch.state.last.captured ? 'success' : 'select');
    if (!(await actions.playMove(g, ch))) sent.current = null;
  }
  // Only one real choice (one token, or every choice lands the same): move it for you.
  const mine = st.tokens[mySeat - 1];
  const sameChoice = movable.length > 0 && movable.every(k => mine[k] === mine[movable[0]]);
  useEffect(() => {
    if (!sameChoice) return undefined;
    const t = setTimeout(() => move(movable[0]), 550);
    return () => clearTimeout(t);
  }, [sameChoice, g.updated_at]); // eslint-disable-line react-hooks/exhaustive-deps

  // Group tokens by the square they stand on.
  const spots = new Map();
  [1, 2].forEach(s => st.tokens[s - 1].forEach((p, k) => {
    let key, place;
    if (p === -1) { key = `y${s}${k}`; place = at(YARD[s - 1][k], 2); }
    else if (p === LUDO_HOME) return;
    else { const cell = ludoCell(s, p); key = cell.join(','); place = at(cell); }
    if (!spots.has(key)) spots.set(key, { place, list: [] });
    spots.get(key).list.push({ s, k });
  }));
  const homeCount = s => st.tokens[s - 1].filter(p => p === LUDO_HOME).length;

  const lastText = () => {
    if (myTurn && st.roll) return movable.length > 1 && !sameChoice ? `You rolled ${st.roll}. Tap a glowing token to move it.` : `You rolled ${st.roll}…`;
    if (!last) return myTurn ? 'Tap Roll. You need a 6 to bring a token out.' : `${partnerName} rolls first`;
    const name = userAtSeat(g, last.seat) === me ? 'You' : partnerName;
    if (last.note === 'three') return `${name} rolled three 6s in a row. Turn over!`;
    if (last.note === 'stuck') return `${name} rolled ${last.roll}: no token could move${last.roll === 6 ? '. Roll again!' : ''}`;
    if (last.captured) return `${name} knocked out a token! 💥 Roll again`;
    if (last.to === LUDO_HOME) return `${name} got a token home 🏠${g.status === 'active' ? '. Roll again' : ''}`;
    if (last.from === -1) return `${name} brought a token out`;
    return `${name} moved ${last.roll}${last.roll === 6 && g.status === 'active' ? '. Roll again!' : ''}`;
  };

  return (
    <div className="ludo-wrap">
      {/* Seat 1's corner is top-left; turn the board so your own corner is always at the bottom. */}
      <div className="ludo-frame">
      <div className={`ludo${mySeat === 1 ? ' flip' : ''}`}>
        {[[0, 0, 1], [0, 9, 0], [9, 0, 0], [9, 9, 2]].map(([r, c, s]) => (
          <div key={`${r}${c}`} className={`ludo-yard ${s ? who(s) : 'empty'}`} style={at([r, c], 6)}>
            {s ? <span className="ludo-yard-in" /> : null}
          </div>
        ))}
        {LUDO_TRACK.map((cell, i) => {
          const startOf = LUDO_START.indexOf(i);
          return (
            <span key={i} className={`ludo-sq${startOf >= 0 ? ` start ${who(startOf + 1)}` : ''}`} style={at(cell)}>
              {LUDO_SAFE.includes(i) && startOf < 0 ? <i className="star">★</i> : null}
            </span>
          );
        })}
        {LUDO_LANE.map((lane, s) => lane.map((cell, k) => <span key={`l${s}${k}`} className={`ludo-sq lane ${who(s + 1)}`} style={at(cell)} />))}
        <div className="ludo-home" style={at([6, 6], 3)}>
          <span className={`ludo-tri left ${who(1)}`} /><span className={`ludo-tri right ${who(2)}`} />
          <span className="ludo-tri top" /><span className="ludo-tri bottom" />
          <i className="ludo-heart">♥</i>
        </div>
        {[...spots.entries()].map(([key, { place, list }]) => (
          <div key={key} className={`ludo-spot n${Math.min(list.length, 4)}${key[0] === 'y' ? ' yard' : ''}`} style={place}>
            {list.map(({ s, k }) => {
              const can = s === mySeat && movable.includes(k) && !sameChoice;
              return (
                <button key={`${s}${k}`} type="button" className={`ludo-token disc ${who(s)}${can ? ' can' : ''}${last?.seat === s && last?.k === k ? ' moved' : ''}`}
                  onClick={() => move(k)} disabled={!can} aria-label={`${who(s) === 'me' ? 'Your' : `${partnerName}'s`} token ${k + 1}`} />
              );
            })}
          </div>
        ))}
      </div>
      </div>

      <div className="roll-bar">
        <Die value={st.roll || last?.roll} rolling={rolling} who={myTurn || rolling ? 'me' : 'them'} />
        <div className="roll-text">
          <p>{lastText()}</p>
          {myTurn && !st.roll && <button type="button" className="btn" onClick={roll} disabled={rolling}>{rolling ? 'Rolling…' : 'Roll'}</button>}
        </div>
      </div>
      <p className="hint center">Home: you {homeCount(mySeat)}/4 · {partnerName} {homeCount(3 - mySeat)}/4</p>
    </div>
  );
}
