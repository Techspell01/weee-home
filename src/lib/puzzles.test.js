import { describe, expect, it } from 'vitest';
import {
  balanceCheck, balanceCount, blankProgress, clock, heartsCheck, heartsCount, isSolved, makeBalance, makeHearts,
  makeSudoku, makeTrail, sudokuCheck, sudokuCount, trailCanStep, trailCheck,
} from './puzzles.js';
import {
  DOTS, DOTS_LINES, GAMES, GAME_ORDER, NEVER_HAVE, PUZZLES, WOULD_RATHER, boxSides, dotsMove, dotsScore, initialState, raceTimes, scoreboard,
} from './games.js';

// A repeatable random source, so failures can be replayed.
function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
}
const heartsMarks = p => { const m = Array(p.n * p.n).fill(0); p.solution.forEach(i => { m[i] = 2; }); return m; };

describe('hearts', () => {
  it('makes puzzles with exactly one answer, which follows the rules', () => {
    for (let seed = 1; seed <= 15; seed++) {
      const p = makeHearts(seeded(seed));
      expect(p).not.toBeNull();
      expect(new Set(p.regions).size).toBe(p.n);
      expect(heartsCount(p.n, p.regions, 5)).toBe(1);
      expect(heartsCheck(p, heartsMarks(p)).solved).toBe(true);
    }
  });
  it('flags hearts that touch or share a row', () => {
    const p = makeHearts(seeded(3));
    const marks = Array(p.n * p.n).fill(0);
    marks[0] = 2; marks[p.n + 1] = 2; // diagonal neighbours
    expect([...heartsCheck(p, marks).bad].sort()).toEqual([0, p.n + 1]);
    expect(heartsCheck(p, marks).solved).toBe(false);
  });
});

describe('balance', () => {
  it('makes puzzles with one answer and few givens', () => {
    for (let seed = 1; seed <= 15; seed++) {
      const p = makeBalance(seeded(seed));
      expect(balanceCount(p, 5)).toBe(1);
      expect(balanceCheck(p, p.solution).solved).toBe(true);
      expect(p.given.filter(Boolean).length).toBeLessThan(14);
      p.given.forEach((v, i) => { if (v) expect(v).toBe(p.solution[i]); });
    }
  });
  it('catches three in a row and a broken = sign', () => {
    const p = { n: 6, given: Array(36).fill(0), edges: [{ a: 6, b: 7, same: true }] };
    const cells = Array(36).fill(0);
    cells[0] = cells[1] = cells[2] = 1;
    cells[6] = 1; cells[7] = 2;
    const { bad, badEdges, solved } = balanceCheck(p, cells);
    expect([0, 1, 2, 6, 7].every(i => bad.has(i))).toBe(true);
    expect(badEdges.has(0)).toBe(true);
    expect(solved).toBe(false);
  });
});

describe('mini sudoku', () => {
  it('makes puzzles with one answer', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const p = makeSudoku(seeded(seed));
      expect(sudokuCount(p, 5)).toBe(1);
      expect(sudokuCheck(p, p.solution).solved).toBe(true);
    }
  });
  it('flags repeats in a box', () => {
    const cells = Array(36).fill(0);
    cells[0] = 4; cells[8] = 4; // row 0 col 0 and row 1 col 2: same 2×3 box
    expect([...sudokuCheck({}, cells).bad].sort((a, b) => a - b)).toEqual([0, 8]);
  });
});

describe('trail', () => {
  it('makes a full path that visits the numbers in order', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const p = makeTrail(seeded(seed));
      expect(p.solution.length).toBe(36);
      expect(new Set(p.solution).size).toBe(36);
      expect(p.numbers[p.solution[0]]).toBe(1);
      expect(trailCheck(p, p.solution).solved).toBe(true);
    }
  });
  it('only lets you start on 1, step next door, and reach numbers in order', () => {
    const p = makeTrail(seeded(7));
    const one = p.numbers.indexOf(1);
    const notOne = p.solution[1];
    expect(trailCanStep(p, [], notOne)).toBe(p.numbers[notOne] === 1);
    expect(trailCanStep(p, [], one)).toBe(true);
    expect(trailCanStep(p, [one], one)).toBe(false);
    const far = p.solution.find(j => Math.abs(j - one) !== 1 && Math.abs(j - one) !== 6);
    expect(trailCanStep(p, [one], far)).toBe(false);
    // Skipping straight to the last number isn't allowed.
    const last = p.solution[35];
    const before = p.solution.slice(0, 34);
    if (Math.max(...before.map(j => p.numbers[j])) < p.numbers[last] - 1) expect(trailCanStep(p, before, last)).toBe(false);
  });
  it('is not solved until every square is covered', () => {
    const p = makeTrail(seeded(9));
    expect(trailCheck(p, p.solution.slice(0, 35)).solved).toBe(false);
  });
});

describe('puzzle races', () => {
  it('start with a puzzle and nothing picked', () => {
    for (const kind of PUZZLES.filter(k => k !== 'wordrace')) {
      const st = initialState(kind, seeded(2));
      expect(st.puzzle).toBeTruthy();
      expect(st.picked).toEqual([]);
      expect(isSolved(kind, st.puzzle, blankProgress(kind, st.puzzle))).toBe(false);
    }
  });
  it('read both times back', () => {
    const g = { created_by: 'me', opponent: 'her', state: { rounds: [{ me: '95', her: 'gave' }] } };
    expect(raceTimes(g)).toEqual({ me: 95, her: 'gave' });
    expect(raceTimes({ ...g, state: {} })).toEqual({ me: null, her: null });
  });
  it('count on the scoreboard, except one ended before anyone finished', () => {
    const won = { kind: 'hearts', status: 'done', winner: 'me', state: {} };
    const abandoned = { kind: 'trail', status: 'done', winner: null, state: { ended_by: 'her' } };
    expect(scoreboard([won, abandoned], 'me')).toEqual({ me: 1, them: 0, draws: 0, played: 1 });
  });
  it('formats the clock', () => {
    expect(clock(0)).toBe('0:00');
    expect(clock(65)).toBe('1:05');
    expect(clock(3725)).toBe('1:02:05');
  });
});

describe('dots and boxes', () => {
  // I challenged her, so she is seat 1.
  const fresh = (over = {}) => ({ id: 'g', kind: 'dots', created_by: 'me', opponent: 'her', turn: 'her', status: 'active', state: initialState('dots'), ...over });

  it('a plain line passes the turn', () => {
    const move = dotsMove(fresh(), 'her', 0);
    expect(move.state.lines[0]).toBe(1);
    expect(move).toMatchObject({ turn: 'me', status: 'active' });
    expect(dotsMove({ ...fresh(), state: move.state }, 'me', 0)).toBeNull();
  });
  it('closing a box claims it and keeps the turn', () => {
    const g = fresh();
    const [a, b, c, d] = boxSides(0);
    g.state.lines[a] = g.state.lines[b] = g.state.lines[c] = 2;
    const move = dotsMove(g, 'her', d);
    expect(move.state.boxes[0]).toBe(1);
    expect(move.state.closed).toEqual([0]);
    expect(move.turn).toBe('her');
    expect(dotsScore({ ...g, state: move.state })).toEqual({ me: 0, her: 1 });
  });
  it('the last line ends the game and the most boxes wins', () => {
    const g = fresh();
    g.state.lines = Array(DOTS_LINES).fill(1);
    const last = boxSides(DOTS * DOTS - 1)[3];
    g.state.lines[last] = 0;
    g.state.boxes = Array(DOTS * DOTS).fill(2);
    g.state.boxes[DOTS * DOTS - 1] = 0;
    const move = dotsMove(g, 'her', last);
    expect(move).toMatchObject({ status: 'done', turn: null, winner: 'me' });
  });
});

describe('the game list', () => {
  it('lists every game once and has enough questions', () => {
    expect(new Set(GAME_ORDER).size).toBe(GAME_ORDER.length);
    expect(GAME_ORDER.every(k => GAMES[k])).toBe(true);
    expect(Object.keys(GAMES).length).toBe(GAME_ORDER.length);
    expect(WOULD_RATHER.length).toBeGreaterThanOrEqual(30);
    expect(NEVER_HAVE.length).toBeGreaterThanOrEqual(30);
    WOULD_RATHER.forEach(q => expect(q).toHaveLength(2));
  });
});
