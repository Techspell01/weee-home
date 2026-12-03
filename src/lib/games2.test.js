import { describe, expect, it } from 'vitest';
import {
  DEEP, DRAW_ROUNDS, GOMOKU_N, TT_ROUNDS, WORDS, deepDone, deepDraw, deepText, drawResult, drawSend, gomokuResult,
  sameWord, ttGuess, ttWrite, wordMarks, wordScore, wordScoreParts,
} from './games2.js';
import { initialState, raceText, scoreboard } from './games.js';

const game = (kind, over = {}) => ({ id: 'g', kind, created_by: 'me', opponent: 'her', turn: 'her', status: 'active', state: initialState(kind), ...over });

describe('five in a row', () => {
  it('five across wins, four does not', () => {
    const cells = Array(GOMOKU_N * GOMOKU_N).fill(0);
    [20, 21, 22, 23].forEach(i => { cells[i] = 1; });
    expect(gomokuResult(cells, 23)).toBeNull();
    cells[24] = 1;
    expect(gomokuResult(cells, 24)).toEqual({ seat: 1, line: [20, 21, 22, 23, 24] });
  });
  it('five on a diagonal wins', () => {
    const cells = Array(GOMOKU_N * GOMOKU_N).fill(0);
    [0, 11, 22, 33, 44].forEach(i => { cells[i] = 2; });
    expect(gomokuResult(cells, 22)?.seat).toBe(2);
  });
});

describe('word race', () => {
  it('marks letters like the classic game, repeats included', () => {
    expect(wordMarks('HEART', 'HEART').join('')).toBe('ggggg');
    expect(wordMarks('LLAMA', 'HELLO').join('')).toBe('yyxxx');
    expect(wordMarks('SWEET', 'HEART').join('')).toBe('xxyxg');
    expect(wordMarks('EERIE', 'THERE').join('')).toBe('yxyxg');
  });
  it('fewer tries beats a faster time', () => {
    expect(wordScore(3, 400)).toBeLessThan(wordScore(4, 10));
    expect(wordScoreParts(wordScore(3, 95))).toEqual({ tries: 3, secs: 95 });
    expect(raceText('wordrace', wordScore(3, 95))).toBe('3/6 · 1:35');
    expect(String(wordScore(6, 99999))).toMatch(/^[1-9][0-9]{0,5}$/); // fits the database check
  });
  it('every word is five letters and a game gets one', () => {
    expect(WORDS.every(w => /^[A-Z]{5}$/.test(w))).toBe(true);
    expect(WORDS).toContain(initialState('wordrace').puzzle.word);
  });
});

describe('two truths and a lie', () => {
  it('she writes, I guess, then I write; four rounds and the best spotter wins', () => {
    let g = game('twotruths');
    const step = (who, ch) => { g = { ...g, ...ch, state: ch.state }; return g; };
    step('her', ttWrite(g, 'her', ['a', 'b', 'c'], 1));
    expect(g).toMatchObject({ turn: 'me', state: { phase: 'guess', lie: 1 } });
    step('me', ttGuess(g, 'me', 1));
    expect(g.turn).toBe('me');
    expect(g.state.score.me).toBe(1);
    step('me', ttWrite(g, 'me', ['x', 'y', 'z'], 0));
    step('her', ttGuess(g, 'her', 2));
    step('her', ttWrite(g, 'her', ['a', 'b', 'c'], 2));
    const last = ttGuess(g, 'me', 2);
    expect(last.status).toBe('active');
    step('me', last);
    step('me', ttWrite(g, 'me', ['x', 'y', 'z'], 0));
    const end = ttGuess(g, 'her', 1);
    expect(end.state.rounds).toHaveLength(TT_ROUNDS);
    expect(end).toMatchObject({ status: 'done', winner: 'me', turn: null });
  });
});

describe('draw & guess', () => {
  it('a drawing goes to the guesser, then they draw next', () => {
    const g = game('draw');
    const sent = drawSend(g, 'her', 'cat', [{ c: 0, p: [1, 2, 3, 4] }]);
    expect(sent).toMatchObject({ turn: 'me', state: { phase: 'guess', word: 'cat', drawer: 'her' } });
    const res = drawResult({ ...g, ...sent }, 'me', true, 2);
    expect(res).toMatchObject({ turn: 'me', status: 'active', state: { phase: 'draw', drawer: 'me', matches: 1, word: null } });
  });
  it('ends after six rounds with no winner', () => {
    const g = game('draw', { state: { phase: 'guess', word: 'sun', drawer: 'her', rounds: Array(DRAW_ROUNDS - 1).fill({ got: true }) } });
    expect(drawResult(g, 'me', false, 3)).toMatchObject({ status: 'done', winner: null, turn: null, state: { matches: DRAW_ROUNDS - 1 } });
  });
  it('accepts guesses loosely', () => {
    expect(sameWord(' Ice-Cream ', 'ice cream')).toBe(true);
    expect(sameWord('dog', 'cat')).toBe(false);
  });
});

describe('deep talk', () => {
  it('draws an unused card and passes the turn after', () => {
    const g = game('deeptalk');
    const d = deepDraw(g, 'her', 'deep', () => 0);
    expect(deepText(d.state.card)).toBe(DEEP.deep[0]);
    const again = deepDraw({ ...g, state: d.state }, 'her', 'deep', () => 0);
    expect(again.state.card.i).toBe(1);
    const done = deepDone({ ...g, state: d.state }, 'her');
    expect(done).toMatchObject({ turn: 'me', state: { card: null } });
    expect(done.state.log).toHaveLength(1);
  });
});

describe('scoreboard', () => {
  it('counts five in a row and two truths wins', () => {
    const list = [{ kind: 'gomoku', status: 'done', winner: 'me', state: {} }, { kind: 'twotruths', status: 'done', winner: 'her', state: {} }, { kind: 'draw', status: 'done', winner: null, state: {} }];
    expect(scoreboard(list, 'me')).toEqual({ me: 1, them: 1, draws: 0, played: 2 });
  });
});
