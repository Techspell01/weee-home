import { useEffect, useState } from 'react';
import { Avatar, ConfirmButton, Icon } from '../components/ui.jsx';
import { GAMES, GAME_ORDER, NEW_GAMES, PUZZLES, dotsScore, gameStatus, knowScores, opponentOf, raceText, raceTimes, scoreboard } from '../lib/games.js';
import { ago } from '../lib/time.js';
import { newestFirst } from '../lib/rows.js';
import { GameArt, gameNav } from '../components/games/GameBits.jsx';
import GameView from '../components/games/GameView.jsx';

// Games for the two of you, played live.
export default function GamesTab({ hh, actions, notify, nameOf, me, now, avatars = {} }) {
  const [openId, setOpenId] = useState(() => {
    const id = gameNav.pending || new URLSearchParams(window.location.search).get('game');
    gameNav.pending = null;
    return id;
  });
  const [fresh, setFresh] = useState(null); // a game we just started, until the list catches up
  const [starting, setStarting] = useState(null);

  // Opened from a notification link: tidy the address bar. Opened from a banner: jump to that game.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).has('game')) {
      try { window.history.replaceState(null, '', window.location.pathname); } catch { /* ignore */ }
    }
    const open = e => { gameNav.pending = null; setOpenId(e.detail); };
    window.addEventListener('weee:open-game', open);
    return () => window.removeEventListener('weee:open-game', open);
  }, []);

  const partner = hh.members.find(m => m.user_id !== me);
  const partnerName = partner?.display_name || 'your partner';
  const online = partner && (hh.online || []).includes(partner.user_id);
  const mine = hh.games.filter(g => g.created_by === me || g.opponent === me);
  const shown = mine.filter(g => GAMES[g.kind]); // games taken out of the app still count on the scoreboard, but aren't listed
  const active = newestFirst(shown.filter(g => g.status === 'active'));
  const activeOf = kind => active.find(g => g.kind === kind);
  const board = scoreboard(mine, me);
  const finished = newestFirst(shown.filter(g => g.status === 'done' && !(g.hidden_by || []).includes(me)), 'updated_at');
  const recent = finished.slice(0, 8);

  const game = openId && (hh.games.find(g => g.id === openId) || (fresh?.id === openId ? fresh : null));

  async function play(kind) {
    const existing = activeOf(kind);
    if (existing) { setOpenId(existing.id); return; }
    if (!partner) { notify('Invite your partner from Settings to play together'); return; }
    setStarting(kind);
    const g = await actions.startGame(kind, partner.user_id);
    setStarting(null);
    if (!g) return;
    setFresh(g);
    setOpenId(g.id);
    if (g.created_by === me) notify(`Challenge sent to ${partnerName} 🎮`);
  }

  if (game) {
    return <GameView g={game} hh={hh} actions={actions} nameOf={nameOf} me={me} avatars={avatars}
      onBack={() => setOpenId(null)} onRematch={() => play(game.kind)} />;
  }

  const lead = board.played === 0 ? 'Your first match awaits'
    : board.me > board.them ? 'You lead' : board.them > board.me ? `${partnerName} leads` : 'All square';
  const chip = g => {
    const s = gameStatus(g, me);
    if (PUZZLES.includes(g.kind)) return s === 'your-move' ? <span className="g-chip mine">Your go</span> : <span className="g-chip">{partnerName} solving</span>;
    return s === 'your-move' ? <span className="g-chip mine">Your move</span> : <span className="g-chip">{partnerName}'s move</span>;
  };
  const resultLine = g => {
    const total = (g.state?.questions || []).length || 10;
    if (g.kind === 'thisorthat' || g.kind === 'wyr') return `Matched ${g.state?.matches || 0} of ${total}`;
    if (g.kind === 'neverhave') return `${g.state?.matches || 0} of ${total} the same`;
    if (PUZZLES.includes(g.kind) && !g.state?.ended_by) {
      const t = raceTimes(g)[me];
      const mine = typeof t === 'number' ? ` · ${raceText(g.kind, t)}` : '';
      return !g.winner ? `Tie${mine}` : g.winner === me ? `You were faster${mine}` : `${partnerName} was faster${mine}`;
    }
    if (g.kind === 'draw') return `Guessed ${g.state?.matches || 0} of ${(g.state?.rounds || []).length} together`;
    if (g.kind === 'deeptalk') return `Talked through ${(g.state?.log || []).length} questions`;
    if (g.kind === 'twotruths' && !g.state?.ended_by) {
      const sc = g.state?.score || {};
      return `Lies spotted ${sc[me] || 0}–${sc[opponentOf(g, me)] || 0}`;
    }
    if (g.kind === 'dots' && !g.state?.ended_by) {
      const d = dotsScore(g);
      if (!g.winner) return `Draw, ${d[me]} boxes each`;
      return g.winner === me ? `You won ${d[me]}–${d[opponentOf(g, me)]}` : `${partnerName} won ${d[opponentOf(g, me)]}–${d[me]}`;
    }
    if (g.kind === 'mostlikely') return `Agreed on ${g.state?.matches || 0} of ${total}`;
    if (g.kind === 'knowme') {
      const k = knowScores(g);
      return k[me] > k[opponentOf(g, me)] ? `You knew ${partnerName} better` : k[me] < k[opponentOf(g, me)] ? `${partnerName} knew you better` : 'You know each other equally';
    }
    if (g.kind === 'truthordare') return `${(g.state?.log || []).filter(l => l.done).length} truths and dares done`;
    if (g.state?.ended_by) return g.state.ended_by === me ? 'You ended it' : `${partnerName} ended it`;
    if (!g.winner) return 'Draw';
    return g.winner === me ? 'You won' : `${partnerName} won`;
  };

  return (
    <section className="games">
      {/* ---- the two of you ---- */}
      <div className="vs-card">
        <div className="vs-player">
          <Avatar url={avatars[me]} name="You" size={62} />
          <span className="vs-name">You</span>
        </div>
        <div className="vs-center">
          <div className="vs-score"><b className="me">{board.me}</b><span>:</span><b className="them">{board.them}</b></div>
          <div className="vs-caption">{lead}</div>
        </div>
        <div className="vs-player">
          <Avatar url={partner ? avatars[partner.user_id] : null} name={partnerName} size={62} />
          <span className="vs-name">{partner ? partnerName : 'Invite'}</span>
        </div>
        <div className="vs-foot">
          <i className={`presence${online ? ' on' : ''}`} />
          {!partner ? 'Invite your partner from Settings to play'
            : online ? `${partnerName} is in Weee right now`
            : partner.last_seen ? `${partnerName} was here ${ago(partner.last_seen, now)}` : `${partnerName} hasn't opened Weee yet`}
          {board.draws > 0 && <span className="vs-draws"> · {board.draws} {board.draws === 1 ? 'draw' : 'draws'}</span>}
        </div>
      </div>

      {/* ---- games in play ---- */}
      {active.length > 0 && <>
        <div className="label">In play</div>
        <div className="list">
          {active.map(g => (
            <button key={g.id} type="button" className={`row game-row${gameStatus(g, me) === 'your-move' ? ' mine' : ''}`} onClick={() => setOpenId(g.id)}>
              <GameArt kind={g.kind} small />
              <div className="main">
                <div className="name">{GAMES[g.kind].name}</div>
                <div className="meta">{Date.parse(g.updated_at) - Date.parse(g.created_at) < 2000
                  ? `${g.created_by === me ? 'You' : nameOf(g.created_by)} started it ${ago(g.created_at, now)}`
                  : `${g.last_actor === me ? 'You' : nameOf(opponentOf(g, me))} played ${ago(g.updated_at, now)}`}</div>
              </div>
              {chip(g)}
            </button>
          ))}
        </div>
      </>}

      {/* ---- the games ---- */}
      {[['new', 'New in Weee ✨', 'Five classics, just added. Tap ? inside any game to see how to play.'], ['play', 'Play together'], ['us', 'Just for you two'], ['puzzle', 'Puzzle race', 'Same puzzle for both of you. Fastest time wins.']].map(([group, title, note]) => (
        <div key={group} className={`games-group g-group-${group}`}>
          <div className="label">{title}</div>
          {note && <p className="hint games-note">{note}</p>}
          <div className="games-grid">
            {(group === 'new' ? NEW_GAMES : GAME_ORDER.filter(kind => GAMES[kind].group === group && !GAMES[kind].fresh)).map(kind => {
              const g = activeOf(kind);
              return (
                <button key={kind} type="button" className={`game-tile g-${kind}`} onClick={() => play(kind)} disabled={starting === kind}>
                  {GAMES[kind].fresh && <span className="new-stamp" aria-label="New">New!</span>}
                  <GameArt kind={kind} />
                  <div className="game-tile-text">
                    <div className="tile-title">{GAMES[kind].name}</div>
                    <div className="tile-sub">{GAMES[kind].blurb}</div>
                  </div>
                  {g ? (gameStatus(g, me) === 'your-move' ? <span className="g-chip mine">Your move</span> : <span className="g-chip">Waiting</span>)
                    : <span className="g-chip play">{starting === kind ? 'Starting…' : 'Play'}</span>}
                </button>
              );
            })}
          </div>
        </div>
      ))}

      {/* ---- recent ---- */}
      {recent.length > 0 && <>
        <div className="label">Recent
          <ConfirmButton className="btn ghost small push" label="Clear recent games" confirmLabel="Clear all?"
            onConfirm={async () => { if (await actions.hideGames(finished.map(g => g.id))) notify('Recent cleared. The scoreboard keeps counting.'); }}>Clear</ConfirmButton>
        </div>
        <div className="list">
          {recent.map(g => (
            <div key={g.id} className="row game-row past">
              <button type="button" className="game-row-open" onClick={() => setOpenId(g.id)}>
                <GameArt kind={g.kind} small />
                <div className="main">
                  <div className="name">{resultLine(g)}</div>
                  <div className="meta">{GAMES[g.kind].name} · {ago(g.updated_at, now)}</div>
                </div>
                {g.winner === me && <span className="g-trophy" aria-label="You won">🏆</span>}
              </button>
              <ConfirmButton label={`Remove ${GAMES[g.kind].name} from Recent`} confirmLabel="Remove?" onConfirm={() => actions.hideGames([g.id])}><Icon.x /></ConfirmButton>
            </div>
          ))}
        </div>
        <p className="hint">Removing a game only clears it from your list. {partnerName} still sees it, and the scoreboard keeps counting.</p>
      </>}
    </section>
  );
}
