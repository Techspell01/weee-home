import { useEffect, useRef, useState } from 'react';
import { Avatar, ConfirmButton, Icon, Sheet } from '../ui.jsx';
import { GAMES, HOW, PUZZLES, QUIZZES, dotsScore, gameStatus, knowScores, memoryPairs, opponentOf, raceText, raceTimes, seatOf } from '../../lib/games.js';
import { clock } from '../../lib/puzzles.js';
import { ckCount, ludoHomeCount, seaLeft } from '../../lib/games3.js';
import { haptic } from '../../lib/haptics.js';
import { playSound } from '../../lib/sounds.js';
import { Confetti, Mark, gameNav } from './GameBits.jsx';
import TicTacToe from './TicTacToe.jsx';
import ConnectFour from './ConnectFour.jsx';
import RockPaperScissors from './RockPaperScissors.jsx';
import ThisOrThat from './ThisOrThat.jsx';
import MemoryMatch from './MemoryMatch.jsx';
import TruthOrDare from './TruthOrDare.jsx';
import MostLikely from './MostLikely.jsx';
import KnowMe from './KnowMe.jsx';
import DotsBoxes from './DotsBoxes.jsx';
import NeverHave from './NeverHave.jsx';
import Puzzle from './Puzzle.jsx';
import Gomoku from './Gomoku.jsx';
import TwoTruths from './TwoTruths.jsx';
import DrawGuess from './DrawGuess.jsx';
import DeepTalk from './DeepTalk.jsx';
import Ludo from './Ludo.jsx';
import SnakesLadders from './SnakesLadders.jsx';
import Hangman from './Hangman.jsx';
import SeaBattle from './SeaBattle.jsx';
import Checkers from './Checkers.jsx';

const BOARDS = {
  tictactoe: TicTacToe, connect4: ConnectFour, rps: RockPaperScissors, thisorthat: ThisOrThat,
  memory: MemoryMatch, truthordare: TruthOrDare, mostlikely: MostLikely, knowme: KnowMe,
  dots: DotsBoxes, wyr: ThisOrThat, neverhave: NeverHave, hearts: Puzzle, balance: Puzzle,
  gomoku: Gomoku, twotruths: TwoTruths, draw: DrawGuess, deeptalk: DeepTalk,
  ludo: Ludo, snakes: SnakesLadders, hangman: Hangman, battleship: SeaBattle, checkers: Checkers,
};
// Turn games where you "take a turn" rather than "make a move".
const TURN_WORD = ['truthordare', 'deeptalk', 'twotruths', 'draw', 'hangman', 'ludo', 'snakes'];
const seenHow = kind => { try { return localStorage.getItem(`weee:how:${kind}`) === '1'; } catch { return true; } };
const markHow = kind => { try { localStorage.setItem(`weee:how:${kind}`, '1'); } catch { /* private mode */ } };
// Little emojis to tease (or console) the other player; they pop up on their screen.
const EMOTES = ['😂', '😭', '😜', '😏', '🫠', '🥱', '😤', '🥳'];

export default function GameView({ g, hh, actions, nameOf, me, avatars, onBack, onRematch }) {
  const other = opponentOf(g, me);
  const partnerName = nameOf(other);
  const status = gameStatus(g, me);
  const Board = BOARDS[g.kind];
  const [celebrate, setCelebrate] = useState(false);
  const [floats, setFloats] = useState([]); // emojis flying up the screen
  const lastEmote = useRef(0);
  // How to play: opens by itself the first time you open one of the new games on this phone.
  const [how, setHow] = useState(() => Boolean(GAMES[g.kind]?.fresh) && g.status === 'active' && !seenHow(g.kind));
  function closeHow() { markHow(g.kind); setHow(false); }

  // Tell the database this game is open here (so moves don't buzz this phone), and keep it fresh.
  useEffect(() => {
    gameNav.watching = g.id;
    const mark = () => actions.watchGame(document.visibilityState === 'visible' ? g.id : null);
    mark();
    const iv = setInterval(mark, 25000);
    document.addEventListener('visibilitychange', mark);
    return () => {
      clearInterval(iv);
      document.removeEventListener('visibilitychange', mark);
      if (gameNav.watching === g.id) gameNav.watching = null;
      actions.watchGame(null);
    };
  }, [g.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Emojis: show the ones your partner sends while you're in this game.
  function float(emoji, from) {
    const key = `${Date.now()}-${Math.random()}`;
    setFloats(f => [...f.slice(-7), { key, emoji, from, x: 18 + Math.random() * 64 }]);
    setTimeout(() => setFloats(f => f.filter(x => x.key !== key)), 2200);
  }
  useEffect(() => {
    const onEmote = e => {
      if (e.detail?.game !== g.id) return;
      float(e.detail.emoji, 'them');
      haptic('light');
    };
    window.addEventListener('weee:emote', onEmote);
    return () => window.removeEventListener('weee:emote', onEmote);
  }, [g.id]);
  function tease(emoji) {
    if (Date.now() - lastEmote.current < 500) return;
    lastEmote.current = Date.now();
    hh.sendEmote?.(g.id, emoji);
    float(emoji, 'me');
    haptic('select');
  }

  // Never get stuck on "thinking…": while the game is on, also check it directly every few
  // seconds (often while waiting for the other player), in case a live update was missed.
  const waiting = status !== 'your-move';
  useEffect(() => {
    if (g.status !== 'active') return;
    const check = () => { if (document.visibilityState === 'visible') hh.refreshGame(g.id); };
    const iv = setInterval(check, waiting ? 2500 : 8000);
    document.addEventListener('visibilitychange', check);
    return () => { clearInterval(iv); document.removeEventListener('visibilitychange', check); };
  }, [g.id, g.status, waiting]); // eslint-disable-line react-hooks/exhaustive-deps

  // Their move lands while you're watching: a soft tick. The game ends: celebrate or commiserate.
  const iKnewMore = () => { const s = knowScores(g); return s[me] > s[other]; };
  const seen = useRef({ updated: g.updated_at, status: g.status });
  useEffect(() => {
    const before = seen.current;
    seen.current = { updated: g.updated_at, status: g.status };
    if (before.updated === g.updated_at) return;
    if (before.status === 'active' && g.status === 'done') {
      const happy = g.winner === me
        || (['thisorthat', 'mostlikely', 'wyr'].includes(g.kind) && (g.state?.matches || 0) >= 7)
        || (g.kind === 'knowme' && iKnewMore())
        || (g.kind === 'draw' && (g.state?.matches || 0) >= 4);
      if (happy) {
        haptic('success');
        playSound('heart');
        setCelebrate(true);
        setTimeout(() => setCelebrate(false), 2600);
      } else {
        haptic(g.winner ? 'warn' : 'success');
      }
    } else if (g.last_actor && g.last_actor !== me) {
      haptic('light');
      playSound('soft');
    }
  }, [g.updated_at, g.status]); // eslint-disable-line react-hooks/exhaustive-deps

  const turnBased = GAMES[g.kind].turns;
  const picked = g.state?.picked || [];
  const isOn = uid => g.status === 'active' && (turnBased ? g.turn === uid : !picked.includes(uid));
  const pairs = g.kind === 'memory' ? memoryPairs(g) : null;
  const known = g.kind === 'knowme' ? knowScores(g) : null;
  const dares = uid => (g.state?.log || []).filter(l => l.by === uid && l.done).length;
  const puzzle = PUZZLES.includes(g.kind);
  const boxes = g.kind === 'dots' ? dotsScore(g) : null;
  const times = puzzle ? raceTimes(g) : null;
  const timeOf = uid => (times[uid] === null ? '' : times[uid] === 'gave' ? '—' : clock(times[uid]));
  const badge = uid => {
    const who = uid === me ? 'me' : 'them';
    if (g.kind === 'tictactoe') return <Mark seat={seatOf(g, uid)} who={who} draw={false} />;
    if (g.kind === 'connect4') return <span className={`disc mini ${who}`} />;
    if (g.kind === 'memory') return <b className={`gv-count ${who}`}>{pairs[uid]}</b>;
    if (g.kind === 'rps') return <b className={`gv-count ${who}`}>{g.state?.score?.[uid] || 0}</b>;
    if (g.kind === 'knowme') return <b className={`gv-count ${who}`}>{known[uid]}</b>;
    if (g.kind === 'truthordare') return <b className={`gv-count ${who}`}>{dares(uid)}</b>;
    if (g.kind === 'dots') return <b className={`gv-count ${who}`}>{boxes[uid]}</b>;
    if (g.kind === 'gomoku') return <span className={`disc mini ${who}`} />;
    if (g.kind === 'twotruths' || g.kind === 'hangman') return <b className={`gv-count ${who}`}>{g.state?.score?.[uid] || 0}</b>;
    if (g.kind === 'ludo') return <b className={`gv-count small ${who}`} title="Tokens home">{ludoHomeCount(g, uid)}/4</b>;
    if (g.kind === 'snakes') return <b className={`gv-count small ${who}`} title="Square">{g.state?.pos?.[seatOf(g, uid) - 1] || 0}</b>;
    if (g.kind === 'battleship') return <b className={`gv-count small ${who}`} title="Ships afloat">⛵{seaLeft(g, uid)}</b>;
    if (g.kind === 'checkers') return <b className={`gv-count ${who}`} title="Pieces left">{ckCount(g, uid)}</b>;
    if (puzzle && g.status === 'done') return <b className={`gv-count small ${who}`}>{timeOf(uid)}</b>;
    return null;
  };
  const sub = uid => {
    if (g.status === 'done') return g.winner === uid ? 'winner' : ' ';
    if (puzzle) return picked.includes(uid) ? 'finished ✓' : uid === me ? 'your go' : 'solving…';
    if (isOn(uid)) return uid === me ? (TURN_WORD.includes(g.kind) ? 'your turn' : 'your move') : 'thinking…';
    return !turnBased && picked.includes(uid) ? 'picked ✓' : ' ';
  };

  // Pick games say whose turn it is on the board itself.
  const line = g.status === 'done' || !turnBased ? null
    : status === 'your-move' ? (TURN_WORD.includes(g.kind) ? 'Your turn' : 'Your move')
    : `${partnerName}'s ${TURN_WORD.includes(g.kind) ? 'turn' : 'move'}`;

  const total = (g.state?.questions || []).length || 10;
  const matches = g.state?.matches || 0;
  let result = '';
  if (g.status === 'done') {
    if (g.kind === 'thisorthat' || g.kind === 'wyr') result = `You matched ${matches} of ${total} ${matches >= 7 ? '💞' : matches >= 4 ? '🙂' : '🙈'}`;
    else if (g.kind === 'neverhave') result = `${matches} of ${total} the same 🙊`;
    else if (puzzle && !g.state?.ended_by && g.winner) {
      const [a, b] = [times[me], times[other]];
      const gap = typeof a === 'number' && typeof b === 'number' ? ` by ${clock(Math.abs(a - b))}` : '';
      result = g.winner === me ? `You were faster${gap} 🏆` : `${partnerName} was faster${gap}`;
    }
    else if (puzzle && !g.state?.ended_by) result = times[me] === 'gave' ? 'You both gave up 🫠' : 'Same time, a tie ⏱️';
    else if (g.kind === 'draw') result = `You guessed ${matches} of ${(g.state?.rounds || []).length} together 🎨`;
    else if (g.kind === 'deeptalk') result = `You talked through ${(g.state?.log || []).length} questions 💬`;
    else if (g.kind === 'twotruths' && !g.state?.ended_by) {
      const sc = g.state?.score || {};
      result = !g.winner ? `Both great liars: ${sc[me] || 0}–${sc[other] || 0} 😏` : g.winner === me ? 'Best lie detector: you 🕵️' : `${partnerName} spotted more lies 🕵️`;
    }
    else if (g.kind === 'hangman' && !g.state?.ended_by) {
      const sc = g.state?.score || {};
      result = !g.winner ? `A tie, ${sc[me] || 0}–${sc[other] || 0} 🤝` : g.winner === me ? `You won ${sc[me] || 0}–${sc[other] || 0} 🏆` : `${partnerName} won ${sc[other] || 0}–${sc[me] || 0}`;
    }
    else if (g.kind === 'battleship' && !g.state?.ended_by && g.winner) result = g.winner === me ? 'You sank their whole fleet! 🏆' : `${partnerName} sank your fleet 🌊`;
    else if (g.kind === 'ludo' && !g.state?.ended_by && g.winner) result = g.winner === me ? 'All four home. You won! 🏆' : `${partnerName} got all four home first`;
    else if (g.kind === 'snakes' && !g.state?.ended_by && g.winner) result = g.winner === me ? 'You reached 100 first! 🏆' : `${partnerName} reached 100 first`;
    else if (g.kind === 'mostlikely') result = `You agreed on ${matches} of ${total} ${matches >= 7 ? '😂' : '🤔'}`;
    else if (g.kind === 'knowme') {
      result = known[me] > known[other] ? `You know ${partnerName} better 🧠`
        : known[other] > known[me] ? `${partnerName} knows you better 🧠` : 'You know each other equally well 💞';
    } else if (g.kind === 'truthordare') result = `You did ${dares(me)} · ${partnerName} did ${dares(other)} 🎉`;
    else if (g.state?.ended_by) result = g.state.ended_by === me ? 'You ended this game' : `${partnerName} ended the game`;
    else if (!g.winner) result = "It's a draw";
    else result = g.winner === me ? 'You won! 🏆' : `${partnerName} won this one`;
  }
  const resultFirst = QUIZZES.includes(g.kind) || ['truthordare', 'twotruths', 'draw', 'deeptalk', 'hangman'].includes(g.kind); // their boards become long recaps

  const resultCard = (
    <div className={`gv-result${g.winner === me ? ' won' : ''}`}>
      <div className="gv-result-title">{result}</div>
      <div className="stack-row center-row">
        <button type="button" className="btn" onClick={onRematch}>{['truthordare', 'deeptalk', 'draw'].includes(g.kind) ? 'Play again' : puzzle ? 'New puzzle' : 'Rematch'}</button>
        <button type="button" className="btn ghost" onClick={onBack}>All games</button>
      </div>
    </div>
  );

  return (
    <section className={`game-view g-${g.kind}`}>
      <div className="gv-top">
        <button type="button" className="icon" onClick={onBack} aria-label="All games"><Icon.back /></button>
        <div className="gv-title">{GAMES[g.kind].name}</div>
        <button type="button" className="icon gv-how" onClick={() => setHow(true)} aria-label="How to play">?</button>
        {g.status === 'active'
          ? <ConfirmButton className="btn ghost small" label="End game" confirmLabel="End it?" onConfirm={() => actions.endGame(g)}>End</ConfirmButton>
          : <span className="gv-spacer" />}
      </div>

      <div className="gv-players">
        {[me, other].map(uid => (
          <div key={uid} className={`gv-p ${uid === me ? 'me' : 'them'}${isOn(uid) ? ' on' : ''}${g.status === 'done' && g.winner === uid ? ' won' : ''}`}>
            <Avatar url={avatars[uid]} name={uid === me ? 'You' : nameOf(uid)} size={40} />
            <div className="gv-p-text">
              <b>{uid === me ? 'You' : nameOf(uid)}</b>
              <span>{sub(uid)}</span>
            </div>
            {badge(uid)}
          </div>
        ))}
      </div>

      <div className="emote-bar" role="group" aria-label={`Send ${partnerName} an emoji`}>
        {EMOTES.map(e => <button key={e} type="button" className="emote" onClick={() => tease(e)} aria-label={`Send ${e}`}>{e}</button>)}
      </div>

      {['offline', 'connecting'].includes(hh.status) && <div className="gv-sync"><i className="wait-dots"><i /><i /><i /></i> Reconnecting</div>}
      {line && <div className={`gv-status${status === 'your-move' ? ' mine' : ''}`}>{line}</div>}

      {g.status === 'done' && resultFirst && resultCard}

      <div className="gv-board">
        <Board g={g} me={me} partnerName={partnerName} actions={actions} myPicks={hh.picks} avatars={avatars} />
      </div>

      {g.status === 'done' && !resultFirst && resultCard}
      {celebrate && <Confetti />}
      <Sheet open={how} title={`How to play ${GAMES[g.kind].name}`} onClose={closeHow}>
        <ol className="how-list">{(HOW[g.kind] || []).map(line => <li key={line}>{line}</li>)}</ol>
        <button type="button" className="btn" onClick={closeHow}>Got it, let's play</button>
      </Sheet>
      <div className="emote-floats" aria-live="polite">
        {floats.map(f => (
          <span key={f.key} className={`emote-float ${f.from}`} style={{ '--x': `${f.x}%` }}>
            {f.emoji}
            {f.from === 'them' && <small>{partnerName}</small>}
          </span>
        ))}
      </div>
    </section>
  );
}
