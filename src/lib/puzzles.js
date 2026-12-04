// Daily-style logic puzzles you both race on: the same puzzle for each of you, fastest time wins.
// Each puzzle is made when the challenge is sent and saved in the game, so both phones see the same one.
// Answers are checked by the rules, not against one stored solution.

function shuffle(list, rand = Math.random) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
const range = n => Array.from({ length: n }, (_, i) => i);

// 1:05, 12:40
export function clock(seconds) {
  const s = Math.max(0, Math.floor(seconds || 0));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}` : `${m}:${String(r).padStart(2, '0')}`;
}

// ================= Hearts: one heart in every row, column and colour; hearts never touch =================
export const HEARTS_N = 7;

// One per row and column, never touching (not even corners).
function randomHearts(n, rand) {
  const cols = [];
  const used = new Set();
  const go = row => {
    if (row === n) return true;
    for (const c of shuffle(range(n), rand)) {
      if (used.has(c) || (row && Math.abs(cols[row - 1] - c) < 2)) continue;
      cols.push(c); used.add(c);
      if (go(row + 1)) return true;
      cols.pop(); used.delete(c);
    }
    return false;
  };
  go(0);
  return cols;
}

function neighbours4(i, n) {
  const r = Math.floor(i / n), c = i % n, out = [];
  if (r > 0) out.push(i - n);
  if (r < n - 1) out.push(i + n);
  if (c > 0) out.push(i - 1);
  if (c < n - 1) out.push(i + 1);
  return out;
}

// Grow one colour region out from each heart until the board is covered.
function growRegions(n, cols, rand) {
  const regions = Array(n * n).fill(-1);
  cols.forEach((c, r) => { regions[r * n + c] = r; });
  let left = n * n - n;
  while (left > 0) {
    const k = Math.floor(rand() * n);
    const edge = [];
    regions.forEach((reg, i) => {
      if (reg === k) neighbours4(i, n).forEach(j => { if (regions[j] === -1) edge.push(j); });
    });
    if (!edge.length) continue;
    regions[edge[Math.floor(rand() * edge.length)]] = k;
    left--;
  }
  return regions;
}

// How many ways to solve (stops counting at `limit`).
export function heartsCount(n, regions, limit = 2) {
  let count = 0;
  const colUsed = Array(n).fill(false), regUsed = Array(n).fill(false);
  let prev = -9;
  const go = row => {
    if (row === n) { count++; return; }
    for (let c = 0; c < n && count < limit; c++) {
      const reg = regions[row * n + c];
      if (colUsed[c] || regUsed[reg] || Math.abs(prev - c) < 2) continue;
      const keep = prev;
      colUsed[c] = regUsed[reg] = true; prev = c;
      go(row + 1);
      colUsed[c] = regUsed[reg] = false; prev = keep;
    }
  };
  go(0);
  return count;
}

// Is every square of region k still joined up?
function connected(n, regions, k) {
  const cells = regions.map((r, i) => (r === k ? i : -1)).filter(i => i >= 0);
  if (!cells.length) return false;
  const seen = new Set([cells[0]]);
  const todo = [cells[0]];
  while (todo.length) {
    for (const j of neighbours4(todo.pop(), n)) if (regions[j] === k && !seen.has(j)) { seen.add(j); todo.push(j); }
  }
  return seen.size === cells.length;
}

// Random regions usually allow several answers, so nudge their borders, one square at a time,
// keeping any change that doesn't add answers, until only the planted one is left.
export function makeHearts(rand = Math.random, n = HEARTS_N) {
  for (let tries = 0; tries < 20; tries++) {
    const cols = randomHearts(n, rand);
    const solution = cols.map((c, r) => r * n + c);
    const fixed = new Set(solution);
    const regions = growRegions(n, cols, rand);
    let count = heartsCount(n, regions, 400);
    for (let step = 0; step < 3000 && count > 1; step++) {
      const i = Math.floor(rand() * n * n);
      if (fixed.has(i)) continue;
      const others = neighbours4(i, n).map(j => regions[j]).filter(k => k !== regions[i]);
      if (!others.length) continue;
      const from = regions[i];
      regions[i] = others[Math.floor(rand() * others.length)];
      const next = connected(n, regions, from) ? heartsCount(n, regions, 400) : Infinity;
      if (next <= count) count = next;
      else regions[i] = from;
    }
    if (count === 1) return { n, regions, solution };
  }
  return null;
}

// marks: 0 empty, 1 ✕, 2 heart. Returns the cells that break a rule, and whether it's solved.
export function heartsCheck(p, marks) {
  const { n, regions } = p;
  const hearts = range(n * n).filter(i => marks[i] === 2);
  const bad = new Set();
  const group = key => {
    const by = {};
    hearts.forEach(i => { (by[key(i)] ||= []).push(i); });
    Object.values(by).forEach(list => { if (list.length > 1) list.forEach(i => bad.add(i)); });
  };
  group(i => `r${Math.floor(i / n)}`);
  group(i => `c${i % n}`);
  group(i => `g${regions[i]}`);
  hearts.forEach(a => hearts.forEach(b => {
    if (a < b && Math.abs(Math.floor(a / n) - Math.floor(b / n)) <= 1 && Math.abs((a % n) - (b % n)) <= 1) { bad.add(a); bad.add(b); }
  }));
  return { bad, solved: hearts.length === n && bad.size === 0 };
}

// ================= Balance: half pink, half gold in every row and column =================
// Rules: each row and column has 3 of each, never three the same in a line;
// "=" between two squares means they match, "×" means they differ.
export const BAL_N = 6;

// Can value v (1 or 2) go at i, given everything filled so far?
function balanceFits(n, cells, edges, i, v) {
  const r = Math.floor(i / n), c = i % n;
  const at = (rr, cc) => (rr < 0 || cc < 0 || rr >= n || cc >= n ? 0 : rr * n + cc === i ? v : cells[rr * n + cc]);
  for (const [dr, dc] of [[0, 1], [1, 0]]) {
    for (let s = -2; s <= 0; s++) {
      const a = at(r + dr * s, c + dc * s), b = at(r + dr * (s + 1), c + dc * (s + 1)), d = at(r + dr * (s + 2), c + dc * (s + 2));
      if (a && a === b && b === d) return false;
    }
  }
  let rowN = 0, colN = 0;
  for (let k = 0; k < n; k++) {
    if (at(r, k) === v) rowN++;
    if (at(k, c) === v) colN++;
  }
  if (rowN > n / 2 || colN > n / 2) return false;
  for (const e of edges) {
    if (e.a !== i && e.b !== i) continue;
    const other = cells[e.a === i ? e.b : e.a];
    if (other && (other === v) !== e.same) return false;
  }
  return true;
}

function balanceSolve(n, given, edges, limit = 2, rand = null) {
  const cells = given.slice();
  let count = 0, first = null;
  const go = i => {
    if (count >= limit) return;
    if (i === n * n) { count++; first ||= cells.slice(); return; }
    if (cells[i]) { go(i + 1); return; } // a given square (already checked when it was made)
    for (const v of rand ? shuffle([1, 2], rand) : [1, 2]) {
      if (!balanceFits(n, cells, edges, i, v)) continue;
      cells[i] = v;
      go(i + 1);
      cells[i] = 0;
    }
  };
  go(0);
  return { count, first };
}
export const balanceCount = (p, limit = 2) => balanceSolve(p.n, p.given, p.edges, limit).count;

export function makeBalance(rand = Math.random, n = BAL_N) {
  const solution = balanceSolve(n, Array(n * n).fill(0), [], 1, rand).first;
  // Every pair of side-by-side squares, as a possible "=" or "×".
  const pairs = [];
  for (let i = 0; i < n * n; i++) {
    if (i % n < n - 1) pairs.push([i, i + 1]);
    if (i + n < n * n) pairs.push([i, i + n]);
  }
  const edges = shuffle(pairs, rand).slice(0, 5 + Math.floor(rand() * 3))
    .map(([a, b]) => ({ a, b, same: solution[a] === solution[b] }));
  const given = solution.slice();
  for (const i of shuffle(range(n * n), rand)) {
    const keep = given[i];
    given[i] = 0;
    if (balanceSolve(n, given, edges, 2).count !== 1) given[i] = keep;
  }
  return { n, given, edges, solution };
}

// cells: 0 empty, 1 pink, 2 gold (givens included).
export function balanceCheck(p, cells) {
  const { n, edges } = p;
  const bad = new Set();
  const lines = [];
  for (let k = 0; k < n; k++) {
    lines.push(range(n).map(j => k * n + j));
    lines.push(range(n).map(j => j * n + k));
  }
  for (const line of lines) {
    for (let s = 0; s + 2 < n; s++) {
      const [a, b, c] = [line[s], line[s + 1], line[s + 2]];
      if (cells[a] && cells[a] === cells[b] && cells[b] === cells[c]) [a, b, c].forEach(i => bad.add(i));
    }
    for (const v of [1, 2]) {
      const has = line.filter(i => cells[i] === v);
      if (has.length > n / 2) has.forEach(i => bad.add(i));
    }
  }
  const badEdges = new Set();
  edges.forEach((e, k) => {
    if (cells[e.a] && cells[e.b] && (cells[e.a] === cells[e.b]) !== e.same) { badEdges.add(k); bad.add(e.a); bad.add(e.b); }
  });
  return { bad, badEdges, solved: cells.every(Boolean) && bad.size === 0 };
}

export const PUZZLE_KINDS = ['hearts', 'balance'];
export function makePuzzle(kind, rand = Math.random) {
  return kind === 'hearts' ? makeHearts(rand) : makeBalance(rand);
}
// A fresh, empty attempt for this puzzle.
export function blankProgress(kind, p) {
  if (kind === 'hearts') return Array(p.n * p.n).fill(0);
  return p.given.slice();
}
export function isSolved(kind, p, progress) {
  if (!p || !progress) return false;
  if (kind === 'hearts') return heartsCheck(p, progress).solved;
  return balanceCheck(p, progress).solved;
}
