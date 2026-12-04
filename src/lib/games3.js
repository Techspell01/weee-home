// Five famous games for two: Ludo, Snakes & Ladders, Hangman, Sea Battle and Checkers.
// Same shape as games.js: every function returns the update to save ({ state, turn, status, winner }),
// so both phones agree on every move. Seat 1 is the one who was challenged (they go first).

const other = (g, me) => (g.created_by === me ? g.opponent : g.created_by);
const seat = (g, uid) => (uid === g.opponent ? 1 : 2);
const atSeat = (g, s) => (s === 1 ? g.opponent : g.created_by);
export const rollDie = (rand = Math.random) => 1 + Math.floor(rand() * 6);

// ================= Snakes & Ladders =================
// Squares 1–100; 0 means not on the board yet. A 6 rolls again. You need the exact number to land on 100.
export const SNAKES = { 17: 7, 54: 34, 62: 19, 64: 60, 87: 36, 93: 73, 95: 75, 98: 79 };
export const LADDERS = { 1: 38, 4: 14, 9: 31, 21: 42, 28: 84, 51: 67, 71: 91, 80: 100 };

export function snakesRoll(g, me, roll) {
  const st = g.state || {};
  const s = seat(g, me);
  const pos = (st.pos || [0, 0]).slice();
  const from = pos[s - 1];
  let to = from + roll;
  let via = null;
  if (to > 100) to = from; // too far: stay put
  else if (LADDERS[to]) { via = 'ladder'; to = LADDERS[to]; }
  else if (SNAKES[to]) { via = 'snake'; to = SNAKES[to]; }
  pos[s - 1] = to;
  const won = to === 100;
  const last = { seat: s, roll, from, to, via, stuck: from + roll > 100 };
  return {
    state: { ...st, pos, last, log: [last, ...(st.log || [])].slice(0, 12) },
    turn: won ? null : roll === 6 ? me : other(g, me),
    status: won ? 'done' : 'active',
    winner: won ? me : null,
  };
}
// Where square n sits on a 10×10 board drawn with 100 at the top left, snaking back and forth.
export function snakesCell(n) {
  const k = n - 1;
  const rowFromBottom = Math.floor(k / 10);
  const col = rowFromBottom % 2 === 0 ? k % 10 : 9 - (k % 10);
  return { row: 9 - rowFromBottom, col };
}

// ================= Ludo (two players, opposite corners) =================
// A token's progress: -1 in the yard, 0–50 round the board from your own start square,
// 51–55 up your home lane, 56 home. A 6 brings a token out. Landing on the other player's
// token (not on a safe ★ square) sends it home. A 6, a capture or getting a token home rolls again.
export const LUDO_HOME = 56;
export const LUDO_START = [0, 26]; // where each seat joins the loop
export const LUDO_SAFE = [0, 8, 13, 21, 26, 34, 39, 47];
// The 52 squares of the loop on a 15×15 grid, starting at seat 1's start square.
export const LUDO_TRACK = [
  [6, 1], [6, 2], [6, 3], [6, 4], [6, 5], [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6], [0, 7], [0, 8],
  [1, 8], [2, 8], [3, 8], [4, 8], [5, 8], [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14], [7, 14], [8, 14],
  [8, 13], [8, 12], [8, 11], [8, 10], [8, 9], [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8], [14, 7], [14, 6],
  [13, 6], [12, 6], [11, 6], [10, 6], [9, 6], [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0], [7, 0], [6, 0],
];
export const LUDO_LANE = [
  [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],
  [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]],
];
export const ludoSquare = (s, p) => (p >= 0 && p <= 50 ? (LUDO_START[s - 1] + p) % 52 : null);
// The grid cell a token is drawn in (null for yard and home, which are drawn separately).
export function ludoCell(s, p) {
  if (p >= 0 && p <= 50) return LUDO_TRACK[ludoSquare(s, p)];
  if (p >= 51 && p <= 55) return LUDO_LANE[s - 1][p - 51];
  return null;
}
export const ludoFresh = () => ({ tokens: [[-1, -1, -1, -1], [-1, -1, -1, -1]], roll: null, last: null, sixes: 0 });

// Which of your tokens can move with this roll.
export function ludoMovable(tokens, s, roll) {
  return tokens[s - 1].map((p, k) => {
    if (p === LUDO_HOME) return -1;
    if (p === -1) return roll === 6 ? k : -1;
    return p + roll <= LUDO_HOME ? k : -1;
  }).filter(k => k >= 0);
}
// Roll the die. With nothing to move, the turn passes (unless it was a 6, which never strands you
// for long, but if it does, you just roll again).
export function ludoRoll(g, me, roll) {
  const st = { ...ludoFresh(), ...(g.state || {}) };
  const s = seat(g, me);
  const sixes = roll === 6 ? (st.sixes || 0) + 1 : 0;
  if (sixes === 3) { // three sixes in a row: your turn is over
    return { state: { ...st, roll: null, sixes: 0, last: { seat: s, roll, note: 'three' } }, turn: other(g, me) };
  }
  const can = ludoMovable(st.tokens, s, roll);
  if (!can.length) {
    return { state: { ...st, roll: null, sixes, last: { seat: s, roll, note: 'stuck' } }, turn: roll === 6 ? me : other(g, me) };
  }
  return { state: { ...st, roll, sixes, last: { seat: s, roll } }, turn: me };
}
// Move token k by the roll you have.
export function ludoMove(g, me, k) {
  const st = { ...ludoFresh(), ...(g.state || {}) };
  const s = seat(g, me);
  const roll = st.roll;
  if (!roll || !ludoMovable(st.tokens, s, roll).includes(k)) return null;
  const tokens = st.tokens.map(t => t.slice());
  const from = tokens[s - 1][k];
  const to = from === -1 ? 0 : from + roll;
  tokens[s - 1][k] = to;
  let captured = 0;
  const sq = ludoSquare(s, to);
  if (sq !== null && !LUDO_SAFE.includes(sq)) {
    const o = 3 - s;
    tokens[o - 1] = tokens[o - 1].map(p => {
      if (ludoSquare(o, p) === sq) { captured++; return -1; }
      return p;
    });
  }
  const won = tokens[s - 1].every(p => p === LUDO_HOME);
  const again = roll === 6 || captured > 0 || to === LUDO_HOME;
  return {
    state: { ...st, tokens, roll: null, sixes: again && roll === 6 ? st.sixes : 0, last: { seat: s, roll, k, from, to, captured } },
    turn: won ? null : again ? me : other(g, me),
    status: won ? 'done' : 'active',
    winner: won ? me : null,
  };
}
export const ludoHomeCount = (g, uid) => ((g.state?.tokens || [[], []])[seat(g, uid) - 1] || []).filter(p => p === LUDO_HOME).length;

// ================= Hangman =================
// Take turns: one writes a secret word (and a hint), the other guesses letters. Six wrong letters
// and the setter wins the round; get the word and the guesser wins it. Four rounds, two each.
export const HANG_ROUNDS = 4;
export const HANG_LIVES = 6;
export const cleanWord = w => String(w || '').toUpperCase().replace(/[^A-Z ]/g, '').replace(/\s+/g, ' ').trim();
export const hangOk = w => { const c = cleanWord(w); return c.replace(/ /g, '').length >= 3 && c.length <= 24; };
export function hangMisses(word, guessed) {
  return (guessed || []).filter(l => !word.includes(l)).length;
}
export const hangSolved = (word, guessed) => [...word.replace(/ /g, '')].every(l => (guessed || []).includes(l));

export function hangSet(g, me, word, hint) {
  const st = g.state || {};
  return { state: { ...st, phase: 'guess', setter: me, word: cleanWord(word), hint: String(hint || '').trim().slice(0, 60), guessed: [] }, turn: other(g, me) };
}
export function hangGuess(g, me, letter) {
  const st = g.state || {};
  if (st.phase !== 'guess' || (st.guessed || []).includes(letter)) return null;
  const guessed = [...(st.guessed || []), letter];
  const solved = hangSolved(st.word, guessed);
  const dead = hangMisses(st.word, guessed) >= HANG_LIVES;
  if (!solved && !dead) return { state: { ...st, guessed } };
  const rounds = [...(st.rounds || []), { setter: st.setter, word: st.word, hint: st.hint, guessed, got: solved }];
  const score = { ...(st.score || {}) };
  const roundWinner = solved ? me : st.setter;
  score[roundWinner] = (score[roundWinner] || 0) + 1;
  const done = rounds.length >= HANG_ROUNDS;
  const mine = score[me] || 0, theirs = score[other(g, me)] || 0;
  return {
    // The guesser writes the next word, so the turn stays with them.
    state: { ...st, phase: 'write', word: null, hint: null, guessed: [], setter: null, rounds, score },
    turn: done ? null : me,
    status: done ? 'done' : 'active',
    winner: !done || mine === theirs ? null : mine > theirs ? me : other(g, me),
  };
}

// ================= Sea Battle =================
// Each of you has a hidden fleet on an 8×8 sea. Take turns firing at theirs; a hit fires again.
// Sink every ship to win. Before your first shot you can shuffle your own fleet.
export const SEA_N = 8;
export const SEA_SHIPS = [4, 3, 3, 2, 2];
export function randomFleet(rand = Math.random, n = SEA_N, ships = SEA_SHIPS) {
  for (;;) {
    const taken = new Set();
    const fleet = [];
    let ok = true;
    for (const len of ships) {
      let placed = false;
      for (let tries = 0; tries < 200 && !placed; tries++) {
        const across = rand() < 0.5;
        const r = Math.floor(rand() * (across ? n : n - len + 1));
        const c = Math.floor(rand() * (across ? n - len + 1 : n));
        const cells = Array.from({ length: len }, (_, k) => (across ? r * n + c + k : (r + k) * n + c));
        // Ships don't touch, not even at the corners, so the sea is easier to read.
        const near = cells.some(i => {
          const ir = Math.floor(i / n), ic = i % n;
          for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
            const rr = ir + dr, cc = ic + dc;
            if (rr >= 0 && rr < n && cc >= 0 && cc < n && taken.has(rr * n + cc)) return true;
          }
          return false;
        });
        if (near) continue;
        cells.forEach(i => taken.add(i));
        fleet.push(cells);
        placed = true;
      }
      if (!placed) { ok = false; break; }
    }
    if (ok) return fleet;
  }
}
export const seaFresh = (rand = Math.random) => ({ fleets: [randomFleet(rand), randomFleet(rand)], shots: [[], []], last: null });
export const seaSunk = (ship, shots) => ship.every(i => shots.includes(i));
// My shots land on the other seat's fleet.
export function seaFire(g, me, i) {
  const st = g.state || {};
  const s = seat(g, me);
  const mine = st.shots[s - 1] || [];
  if (mine.includes(i)) return null;
  const shots = st.shots.map(x => x.slice());
  shots[s - 1].push(i);
  const theirFleet = st.fleets[2 - s];
  const ship = theirFleet.find(sh => sh.includes(i));
  const hit = Boolean(ship);
  const sunk = hit && seaSunk(ship, shots[s - 1]);
  const won = theirFleet.every(sh => seaSunk(sh, shots[s - 1]));
  return {
    state: { ...st, shots, last: { seat: s, i, hit, sunk: sunk ? ship.length : 0 } },
    turn: won ? null : hit ? me : other(g, me),
    status: won ? 'done' : 'active',
    winner: won ? me : null,
  };
}
export function seaShuffle(g, me, rand = Math.random) {
  const st = g.state || {};
  const s = seat(g, me);
  if ((st.shots[s - 1] || []).length) return null;
  const fleets = st.fleets.slice();
  fleets[s - 1] = randomFleet(rand);
  return { state: { ...st, fleets } };
}
export function seaLeft(g, uid) {
  const st = g.state || {};
  const s = seat(g, uid);
  const theirShots = (st.shots || [[], []])[2 - s] || [];
  return ((st.fleets || [[], []])[s - 1] || []).filter(sh => !seaSunk(sh, theirShots)).length;
}

// ================= Checkers =================
// 8×8, dark squares only. 1/2 are seat 1/2's pieces, 3/4 their kings. Seat 1 starts at the bottom
// and moves up. Pieces move one step diagonally forward; kings go both ways. If you can capture
// you must, and a piece that captured keeps jumping while it can. Reach the far row to be crowned.
export const CK = 8;
export const ckOwner = v => (v ? (v % 2 === 1 ? 1 : 2) : 0);
export const ckKing = v => v > 2;
export function ckFresh() {
  const cells = Array(CK * CK).fill(0);
  for (let r = 0; r < CK; r++) for (let c = 0; c < CK; c++) {
    if ((r + c) % 2 === 1) {
      if (r < 3) cells[r * CK + c] = 2;
      else if (r > 4) cells[r * CK + c] = 1;
    }
  }
  return { cells, chain: null, last: null };
}
const ckDirs = v => (ckKing(v) ? [[-1, -1], [-1, 1], [1, -1], [1, 1]] : ckOwner(v) === 1 ? [[-1, -1], [-1, 1]] : [[1, -1], [1, 1]]);
const inside = (r, c) => r >= 0 && r < CK && c >= 0 && c < CK;
// Moves for the piece at i: [{ to, over }] (over = the captured square, or null).
export function ckPieceMoves(cells, i) {
  const v = cells[i];
  const r = Math.floor(i / CK), c = i % CK;
  const out = [];
  for (const [dr, dc] of ckDirs(v)) {
    const r1 = r + dr, c1 = c + dc;
    if (!inside(r1, c1)) continue;
    const j = r1 * CK + c1;
    if (!cells[j]) out.push({ to: j, over: null });
    else if (ckOwner(cells[j]) !== ckOwner(v)) {
      const r2 = r1 + dr, c2 = c1 + dc;
      if (inside(r2, c2) && !cells[r2 * CK + c2]) out.push({ to: r2 * CK + c2, over: j });
    }
  }
  return out;
}
// Every legal move for a seat: captures only if any exist. During a jump chain, only that piece's captures.
export function ckMoves(cells, s, chain = null) {
  const all = [];
  cells.forEach((v, i) => {
    if (ckOwner(v) !== s || (chain !== null && i !== chain)) return;
    ckPieceMoves(cells, i).forEach(m => all.push({ from: i, ...m }));
  });
  const jumps = all.filter(m => m.over !== null);
  return jumps.length || chain !== null ? jumps : all;
}
export function ckMove(g, me, from, to) {
  const st = g.state || ckFresh();
  const s = seat(g, me);
  const move = ckMoves(st.cells, s, st.chain).find(m => m.from === from && m.to === to);
  if (!move) return null;
  const cells = st.cells.slice();
  let v = cells[from];
  cells[from] = 0;
  if (move.over !== null) cells[move.over] = 0;
  const row = Math.floor(to / CK);
  const crowned = !ckKing(v) && ((s === 1 && row === 0) || (s === 2 && row === CK - 1));
  if (crowned) v += 2;
  cells[to] = v;
  // Keep jumping if this piece captured and can capture again (being crowned ends the turn).
  const more = move.over !== null && !crowned && ckPieceMoves(cells, to).some(m => m.over !== null);
  const last = { seat: s, from, to, over: move.over, crowned };
  if (more) return { state: { ...st, cells, chain: to, last } };
  const o = 3 - s;
  const stuck = ckMoves(cells, o).length === 0; // no pieces or no moves: you win
  return {
    state: { ...st, cells, chain: null, last },
    turn: stuck ? null : other(g, me),
    status: stuck ? 'done' : 'active',
    winner: stuck ? me : null,
  };
}
export const ckCount = (g, uid) => (g.state?.cells || []).filter(v => ckOwner(v) === seat(g, uid)).length;
