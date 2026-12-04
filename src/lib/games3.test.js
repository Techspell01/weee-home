import { describe, expect, it } from 'vitest';
import {
  CK, HANG_LIVES, HANG_ROUNDS, LADDERS, LUDO_HOME, LUDO_TRACK, SEA_N, SEA_SHIPS, SNAKES,
  ckFresh, ckMove, ckMoves, hangGuess, hangSet, ludoMovable, ludoMove, ludoRoll, randomFleet, seaFire, seaShuffle, snakesCell, snakesRoll,
} from './games3.js';
import { GAMES, HOW, NEW_GAMES, initialState, scoreboard } from './games.js';

// I challenged her, so she is seat 1 and moves first.
const game = (kind, over = {}) => ({ id: 'g', kind, created_by: 'me', opponent: 'her', turn: 'her', status: 'active', state: initialState(kind), ...over });
const apply = (g, ch) => ({ ...g, ...ch, state: ch.state });
let seed = 7;
const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

describe('the five new games', () => {
  it('are listed as new, have rules and a starting board, and count on the scoreboard', () => {
    expect(NEW_GAMES.sort()).toEqual(['battleship', 'checkers', 'hangman', 'ludo', 'snakes']);
    for (const k of NEW_GAMES) {
      expect(GAMES[k].turns).toBe(true);
      expect(HOW[k].length).toBeGreaterThanOrEqual(3);
      expect(initialState(k)).toBeTruthy();
    }
    expect(scoreboard([{ kind: 'ludo', status: 'done', winner: 'me', state: {} }], 'me').me).toBe(1);
  });
  it('every game has a how-to-play', () => {
    for (const k of Object.keys(GAMES)) expect(HOW[k]?.length, k).toBeGreaterThanOrEqual(2);
  });
});

describe('snakes and ladders', () => {
  it('climbs ladders, slides down snakes, a 6 rolls again', () => {
    let g = game('snakes');
    g = apply(g, snakesRoll(g, 'her', 1)); // square 1 has a ladder to 38
    expect(g.state.pos[0]).toBe(LADDERS[1]);
    expect(g.turn).toBe('me');
    g = apply(g, snakesRoll(g, 'me', 6));
    expect(g.turn).toBe('me');
    g = { ...g, state: { ...g.state, pos: [0, 14] } };
    g = apply(g, snakesRoll(g, 'me', 3)); // 17 is a snake
    expect(g.state.pos[1]).toBe(SNAKES[17]);
    expect(g.state.last.via).toBe('snake');
  });
  it('needs the exact roll for 100', () => {
    let g = game('snakes', { state: { pos: [97, 0] } });
    const stay = snakesRoll(g, 'her', 5);
    expect(stay.state.pos[0]).toBe(97);
    expect(stay.state.last.stuck).toBe(true);
    g = game('snakes', { state: { pos: [97, 0] } });
    expect(snakesRoll(g, 'her', 3)).toMatchObject({ status: 'done', winner: 'her', turn: null });
  });
  it('lays the board out in a snake: 1 bottom left, 11 above 10, 100 top left', () => {
    expect(snakesCell(1)).toEqual({ row: 9, col: 0 });
    expect(snakesCell(10)).toEqual({ row: 9, col: 9 });
    expect(snakesCell(11)).toEqual({ row: 8, col: 9 });
    expect(snakesCell(100)).toEqual({ row: 0, col: 0 });
  });
});

describe('ludo', () => {
  it('has a 52-square loop of neighbouring squares', () => {
    expect(LUDO_TRACK).toHaveLength(52);
    expect(new Set(LUDO_TRACK.map(String)).size).toBe(52);
    LUDO_TRACK.forEach(([r, c], i) => {
      const [r2, c2] = LUDO_TRACK[(i + 1) % 52];
      expect(Math.abs(r - r2) + Math.abs(c - c2) <= 2 && Math.abs(r - r2) <= 1 && Math.abs(c - c2) <= 1).toBe(true);
    });
  });
  it('needs a 6 to come out; no move passes the turn', () => {
    let g = game('ludo');
    const miss = ludoRoll(g, 'her', 4);
    expect(miss.turn).toBe('me');
    expect(miss.state.roll).toBeNull();
    g = apply(g, ludoRoll(g, 'her', 6));
    expect(g.turn).toBe('her');
    expect(ludoMovable(g.state.tokens, 1, 6)).toEqual([0, 1, 2, 3]);
    g = apply(g, ludoMove(g, 'her', 0));
    expect(g.state.tokens[0][0]).toBe(0);
    expect(g.turn).toBe('her'); // a 6 rolls again
  });
  it('knocks out a token on an unsafe square and rolls again', () => {
    // Her token (seat 1) on square 0 rolls 2 onto square 2, where my token (seat 2, progress 28) stands.
    const g2 = game('ludo', { state: { tokens: [[0, -1, -1, -1], [28, -1, -1, -1]], roll: 2, sixes: 0 } });
    const hit = ludoMove(g2, 'her', 0);
    expect(hit.state.tokens[1][0]).toBe(-1);
    expect(hit.state.last.captured).toBe(1);
    expect(hit.turn).toBe('her');
  });
  it('needs the exact roll to get home, and all four home wins', () => {
    const g = game('ludo', { state: { tokens: [[LUDO_HOME, LUDO_HOME, LUDO_HOME, 54], [-1, -1, -1, -1]], roll: 3, sixes: 0 } });
    expect(ludoMovable(g.state.tokens, 1, 3)).toEqual([]);
    const win = ludoMove({ ...g, state: { ...g.state, roll: 2 } }, 'her', 3);
    expect(win).toMatchObject({ status: 'done', winner: 'her' });
  });
  it('three sixes in a row ends the turn', () => {
    const g = game('ludo', { state: { tokens: [[5, -1, -1, -1], [-1, -1, -1, -1]], roll: null, sixes: 2 } });
    expect(ludoRoll(g, 'her', 6)).toMatchObject({ turn: 'me' });
  });
});

describe('hangman', () => {
  it('she hides a word, I guess it, then I hide one; the turn follows', () => {
    let g = game('hangman');
    g = apply(g, hangSet(g, 'her', 'Hi you', 'a greeting'));
    expect(g).toMatchObject({ turn: 'me', state: { phase: 'guess', word: 'HI YOU', setter: 'her' } });
    for (const l of ['H', 'I', 'Y', 'O']) g = apply(g, hangGuess(g, 'me', l));
    expect(g.state.phase).toBe('guess');
    expect(hangGuess(g, 'me', 'H')).toBeNull(); // already guessed
    g = apply(g, hangGuess(g, 'me', 'U'));
    expect(g).toMatchObject({ turn: 'me', state: { phase: 'write', score: { me: 1 } } });
    expect(g.state.rounds[0]).toMatchObject({ word: 'HI YOU', got: true });
  });
  it('six wrong letters gives the round to the setter; four rounds end it', () => {
    let g = game('hangman', { state: { phase: 'write', rounds: Array(HANG_ROUNDS - 1).fill({ got: true }), score: { me: 1, her: 2 } } });
    g = apply(g, hangSet(g, 'her', 'ZZZ'));
    for (const l of 'ABCDEF'.slice(0, HANG_LIVES)) g = apply(g, hangGuess(g, 'me', l));
    expect(g).toMatchObject({ status: 'done', winner: 'her', turn: null });
    expect(g.state.score.her).toBe(3);
  });
});

describe('sea battle', () => {
  it('makes fleets of the right ships that never overlap', () => {
    for (let k = 0; k < 30; k++) {
      const fleet = randomFleet(rand);
      expect(fleet.map(s => s.length)).toEqual(SEA_SHIPS);
      const all = fleet.flat();
      expect(new Set(all).size).toBe(all.length);
      expect(all.every(i => i >= 0 && i < SEA_N * SEA_N)).toBe(true);
    }
  });
  it('a hit fires again, a miss passes, sinking all wins', () => {
    const fleets = [[[0, 1]], [[10, 11]]];
    let g = game('battleship', { state: { fleets, shots: [[], []], last: null } });
    expect(seaFire(g, 'her', 30).turn).toBe('me');
    g = apply(g, seaFire(g, 'her', 10));
    expect(g.turn).toBe('her');
    expect(seaFire(g, 'her', 10)).toBeNull();
    expect(seaFire(g, 'her', 11)).toMatchObject({ status: 'done', winner: 'her' });
  });
  it('you can shuffle only before your first shot', () => {
    const g = game('battleship');
    expect(seaShuffle(g, 'her', rand).state.fleets[1]).toEqual(g.state.fleets[1]);
    const shot = apply(g, seaFire(g, 'her', 0));
    expect(seaShuffle({ ...shot, turn: 'her' }, 'her', rand)).toBeNull();
  });
});

describe('checkers', () => {
  it('starts with 12 each and seat 1 moving up', () => {
    const st = ckFresh();
    expect(st.cells.filter(v => v === 1)).toHaveLength(12);
    expect(st.cells.filter(v => v === 2)).toHaveLength(12);
    const moves = ckMoves(st.cells, 1);
    expect(moves.length).toBe(7);
    expect(moves.every(m => m.to < m.from)).toBe(true);
  });
  it('captures are a must, and a piece keeps jumping', () => {
    const cells = Array(CK * CK).fill(0);
    const at = (r, c) => r * CK + c;
    cells[at(6, 1)] = 1; cells[at(5, 2)] = 2; cells[at(3, 4)] = 2; cells[at(7, 6)] = 1; cells[at(0, 7)] = 2;
    const g = game('checkers', { state: { cells, chain: null, last: null } });
    const moves = ckMoves(cells, 1);
    expect(moves).toEqual([{ from: at(6, 1), to: at(4, 3), over: at(5, 2) }]);
    const first = apply(g, ckMove(g, 'her', at(6, 1), at(4, 3)));
    expect(first.turn).toBe('her');
    expect(first.state.chain).toBe(at(4, 3));
    const second = ckMove(first, 'her', at(4, 3), at(2, 5));
    expect(second.state.cells[at(3, 4)]).toBe(0);
    expect(second.turn).toBe('me');
  });
  it('reaching the far row crowns a king; no moves left loses', () => {
    const cells = Array(CK * CK).fill(0);
    cells[1 * CK + 2] = 1; // seat 1 piece one step from the top
    cells[7 * CK + 0] = 2; // seat 2's last piece, on its own far row: a plain piece can't move from there
    cells[6 * CK + 1] = 1;
    cells[5 * CK + 2] = 1;
    const g = game('checkers', { state: { cells, chain: null, last: null } });
    const ch = ckMove(g, 'her', 1 * CK + 2, 0 * CK + 1);
    expect(ch.state.cells[1]).toBe(3);
    expect(ch).toMatchObject({ status: 'done', winner: 'her' });
  });
});
