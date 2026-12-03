import { useMemo } from 'react';

// Which game is open on this phone right now (Home uses it to decide on banners),
// and a game to open next time the Games tab mounts (from a banner or a notification).
export const gameNav = { watching: null, pending: null };

// Little pictures for the game tiles.
export function GameArt({ kind, small = false }) {
  const cls = `art art-${kind}${small ? ' small' : ''}`;
  if (kind === 'tictactoe') {
    return (
      <span className={cls} aria-hidden="true">
        <svg viewBox="0 0 60 60">
          <path d="M22 8v44M38 8v44M8 22h44M8 38h44" stroke="currentColor" strokeOpacity=".22" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M11 11l7 7M18 11l-7 7" stroke="var(--me)" strokeWidth="3.4" strokeLinecap="round" />
          <circle cx="30" cy="30" r="4.6" fill="none" stroke="var(--them)" strokeWidth="3.4" />
          <path d="M43 43l7 7M50 43l-7 7" stroke="var(--me)" strokeWidth="3.4" strokeLinecap="round" />
        </svg>
      </span>
    );
  }
  if (kind === 'connect4') {
    const discs = [[0, 3, 'me'], [1, 2, 'me'], [2, 1, 'me'], [3, 0, 'me'], [1, 3, 'them'], [2, 3, 'them'], [2, 2, 'them'], [3, 3, 'them'], [3, 1, 'them']];
    return (
      <span className={cls} aria-hidden="true">
        <svg viewBox="0 0 60 60">
          <rect x="4" y="6" width="52" height="48" rx="12" fill="currentColor" fillOpacity=".07" />
          {[0, 1, 2, 3].flatMap(c => [0, 1, 2, 3].map(r => <circle key={`${c}${r}`} cx={13 + c * 11.3} cy={15 + r * 10.5} r="4.2" fill="currentColor" fillOpacity=".08" />))}
          {discs.map(([c, r, who]) => <circle key={`d${c}${r}`} cx={13 + c * 11.3} cy={15 + r * 10.5} r="4.2" fill={`var(--${who})`} />)}
        </svg>
      </span>
    );
  }
  if (kind === 'rps') return <span className={cls} aria-hidden="true"><i>✊</i><i>✋</i><i>✌️</i></span>;
  if (kind === 'memory') {
    return (
      <span className={cls} aria-hidden="true">
        <span className="mini-card back" /><span className="mini-card face">🌹</span>
      </span>
    );
  }
  if (kind === 'mostlikely') {
    return (
      <span className={cls} aria-hidden="true">
        <svg viewBox="0 0 60 60">
          <circle cx="21" cy="30" r="15" fill="var(--me)" fillOpacity=".9" />
          <circle cx="39" cy="30" r="15" fill="var(--them)" fillOpacity=".9" />
          <text x="30" y="37" textAnchor="middle" fontSize="20" fontWeight="800" fill="#0A0A0B">?</text>
        </svg>
      </span>
    );
  }
  if (kind === 'knowme') return <span className={cls} aria-hidden="true"><i>🧠</i><i>💞</i></span>;
  if (kind === 'truthordare') return <span className={cls} aria-hidden="true"><b>Truth</b><em>or</em><b>Dare</b></span>;
  if (kind === 'gomoku') {
    const stones = [[1, 1, 'me'], [2, 2, 'me'], [3, 3, 'me'], [4, 4, 'me'], [1, 3, 'them'], [2, 4, 'them'], [3, 1, 'them']];
    return (
      <span className={cls} aria-hidden="true">
        <svg viewBox="0 0 60 60">
          {[1, 2, 3, 4].map(k => <path key={k} d={`M${6 + k * 9.6} 8v44M8 ${6 + k * 9.6}h44`} stroke="currentColor" strokeOpacity=".16" strokeWidth="1.4" />)}
          {stones.map(([c, r, who]) => <circle key={`${c}${r}`} cx={6 + c * 9.6} cy={6 + r * 9.6} r="4.3" fill={`var(--${who})`} />)}
        </svg>
      </span>
    );
  }
  if (kind === 'draw') return <span className={cls} aria-hidden="true"><i>🎨</i><i>✏️</i></span>;
  if (kind === 'twotruths') return <span className={`${cls} art-thisorthat`} aria-hidden="true"><b>2 Truths</b><em>and a</em><b>Lie</b></span>;
  if (kind === 'deeptalk') return <span className={cls} aria-hidden="true"><i>💬</i><i>🤍</i></span>;
  if (kind === 'wordrace') {
    const tiles = [['L', 'g'], ['O', 'y'], ['V', 'x'], ['E', 'g']];
    const fill = { g: '#7DCB97', y: '#F2C46D', x: '#D9D3C6' };
    return (
      <span className={cls} aria-hidden="true">
        <svg viewBox="0 0 60 60">
          {tiles.map(([ch, m], i) => (
            <g key={i}>
              <rect x={5 + i * 12.8} y="22" width="11" height="14" rx="3" fill={fill[m]} />
              <text x={10.5 + i * 12.8} y="32.5" textAnchor="middle" fontSize="9" fontWeight="800" fill="#1A1814">{ch}</text>
            </g>
          ))}
        </svg>
      </span>
    );
  }
  if (kind === 'wyr') return <span className={`${cls} art-thisorthat`} aria-hidden="true"><b>Would</b><em>you</em><b>Rather</b></span>;
  if (kind === 'neverhave') return <span className={cls} aria-hidden="true"><i>🙋</i><i>🙅</i></span>;
  if (kind === 'dots') {
    const d = [10, 23.3, 36.6, 50];
    return (
      <span className={cls} aria-hidden="true">
        <svg viewBox="0 0 60 60">
          <rect x="10" y="10" width="13.3" height="13.3" fill="var(--me)" fillOpacity=".35" />
          <rect x="36.6" y="23.3" width="13.4" height="13.3" fill="var(--them)" fillOpacity=".35" />
          <path d="M10 10h13.3v13.3H10z" fill="none" stroke="var(--me)" strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M36.6 23.3H50v13.3H36.6z" fill="none" stroke="var(--them)" strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M23.3 36.6v13.4M36.6 50H50" stroke="currentColor" strokeOpacity=".5" strokeWidth="2.6" strokeLinecap="round" />
          {d.flatMap(x => d.map(y => <circle key={`${x}${y}`} cx={x} cy={y} r="2.6" fill="currentColor" />))}
        </svg>
      </span>
    );
  }
  if (kind === 'hearts') {
    const fills = ['#F9C6D3', '#FBDDB0', '#C8E6C9', '#C9D4F2'];
    return (
      <span className={cls} aria-hidden="true">
        <svg viewBox="0 0 60 60">
          {[0, 1, 2, 3].flatMap(r => [0, 1, 2, 3].map(c => <rect key={`${r}${c}`} x={8 + c * 11} y={8 + r * 11} width="11" height="11" fill={fills[(r < 2 ? 0 : 2) + (c < 2 ? 0 : 1)]} />))}
          <path d="M8 30h44M30 8v44" stroke="#1A1814" strokeWidth="1.8" />
          <text x="13.5" y="17.5" textAnchor="middle" fontSize="9" fill="#1A1814">♥</text>
          <text x="46.5" y="28.5" textAnchor="middle" fontSize="9" fill="#1A1814">♥</text>
          <text x="24.5" y="50.5" textAnchor="middle" fontSize="9" fill="#1A1814">♥</text>
        </svg>
      </span>
    );
  }
  if (kind === 'balance') {
    const grid = [[1, 2, 2, 1], [2, 1, 1, 2], [1, 1, 2, 2], [2, 2, 1, 1]];
    return (
      <span className={cls} aria-hidden="true">
        <svg viewBox="0 0 60 60">
          {grid.flatMap((row, r) => row.map((v, c) => <circle key={`${r}${c}`} cx={12 + c * 12} cy={12 + r * 12} r="4.4" fill={v === 1 ? 'var(--me)' : 'var(--them)'} />))}
          <text x="24" y="15.5" textAnchor="middle" fontSize="9" fontWeight="800" fill="currentColor" fillOpacity=".75">×</text>
        </svg>
      </span>
    );
  }
  if (kind === 'trail') {
    return (
      <span className={cls} aria-hidden="true">
        <svg viewBox="0 0 60 60">
          <path d="M14 14H46V26H14V38H46V46" fill="none" stroke="var(--me)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="14" cy="14" r="6.5" fill="#FFFDF8" stroke="#1A1814" strokeWidth="1.5" /><text x="14" y="17.3" textAnchor="middle" fontSize="9" fontWeight="800" fill="#0A0A0B">1</text>
          <circle cx="46" cy="46" r="6.5" fill="#FFFDF8" stroke="#1A1814" strokeWidth="1.5" /><text x="46" y="49.3" textAnchor="middle" fontSize="9" fontWeight="800" fill="#0A0A0B">2</text>
        </svg>
      </span>
    );
  }
  if (kind === 'sudoku') {
    return (
      <span className={cls} aria-hidden="true">
        <svg viewBox="0 0 60 60">
          <rect x="8" y="8" width="44" height="44" rx="6" fill="none" stroke="currentColor" strokeOpacity=".3" strokeWidth="1.6" />
          <path d="M30 8v44M8 23h44M8 37.5h44" stroke="currentColor" strokeOpacity=".3" strokeWidth="1.6" />
          <text x="19" y="20" textAnchor="middle" fontSize="10" fontWeight="800" fill="currentColor">3</text>
          <text x="41" y="34.5" textAnchor="middle" fontSize="10" fontWeight="800" fill="var(--me)">6</text>
          <text x="19" y="49" textAnchor="middle" fontSize="10" fontWeight="800" fill="var(--them)">1</text>
        </svg>
      </span>
    );
  }
  return <span className={cls} aria-hidden="true"><b>This</b><em>or</em><b>That</b></span>;
}

// ✕ for whoever moves first, ◯ for the other; coloured by person.
export function Mark({ seat, who, draw = true }) {
  return (
    <svg className={`mark ${who}${draw ? ' draw' : ''}`} viewBox="0 0 40 40" aria-hidden="true">
      {seat === 1
        ? <path d="M11 11L29 29M29 11L11 29" pathLength="1" />
        : <circle cx="20" cy="20" r="10.5" pathLength="1" />}
    </svg>
  );
}

const COLORS = ['#FF6B8A', '#E9B36A', '#1A1814', '#7DDB9B', '#3AA8FF'];
export function Confetti() {
  const bits = useMemo(() => Array.from({ length: 34 }, (_, i) => ({
    x: Math.random() * 100, d: Math.random() * 0.5, r: Math.random() * 360, s: 0.7 + Math.random() * 0.6, c: COLORS[i % COLORS.length],
  })), []);
  return (
    <div className="confetti" aria-hidden="true">
      {bits.map((b, i) => <i key={i} style={{ '--x': `${b.x}%`, '--d': `${b.d}s`, '--r': `${b.r}deg`, '--s': b.s, background: b.c }} />)}
    </div>
  );
}

// "Beach 🏖️" → ["Beach", "🏖️"]
export function splitOption(s) {
  const parts = String(s).trim().split(' ');
  const emoji = parts.length > 1 ? parts.pop() : '';
  return [parts.join(' '), emoji];
}
