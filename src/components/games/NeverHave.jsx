import { opponentOf } from '../../lib/games.js';

const SAID = { a: 'I have 🙋', b: 'Never 🙅' };

// Never Have I Ever: both secretly confess, then the reveal.
export default function NeverHave({ g, me, partnerName, actions, myPicks }) {
  const other = opponentOf(g, me);
  const qs = g.state?.questions || [];
  const total = qs.length || 10;
  const rounds = g.state?.rounds || [];
  const picked = g.state?.picked || [];
  const iPicked = picked.includes(me);
  const theyPicked = picked.includes(other);
  const myPick = myPicks.find(p => p.game_id === g.id && p.round === g.round)?.pick;
  const q = qs[g.round - 1];
  const last = rounds[rounds.length - 1];
  const haveCount = uid => rounds.filter(r => r[uid] === 'a').length;

  const verdict = r => {
    if (r[me] === 'a' && r[other] === 'a') return <>You've <b>both</b> done it 🙌</>;
    if (r[me] === 'b' && r[other] === 'b') return <>Neither of you has 😇</>;
    return r[me] === 'a' ? <><b>Only you</b> have 👀</> : <><b>Only {partnerName}</b> has 👀</>;
  };

  if (g.status === 'done') {
    return (
      <div className="quiz">
        <div className="tot-summary">
          {qs.map((statement, i) => rounds[i] && (
            <div key={i} className={`tot-row${rounds[i][me] === rounds[i][other] ? ' match' : ''}`}>
              <span className="tot-q">Never have I ever {statement}</span>
              <span className="tot-a">{verdict(rounds[i])}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="quiz">
      <div className="tot-progress" style={{ '--p': rounds.length / total }}><span /></div>
      <div className="tot-meta">
        <span>Question {Math.min(g.round, total)} of {total}</span>
        <span>🙋 You {haveCount(me)} · {partnerName} {haveCount(other)}</span>
      </div>
      {last && <div className={`tot-last${last[me] === last[other] ? ' match' : ''}`} key={rounds.length}>{verdict(last)}</div>}

      {q && (
        <div className="ml-card nh-card" key={g.round}>
          <span className="ml-eyebrow">Never have I ever…</span>
          <p className="ml-statement">{q}</p>
          <div className="ml-options">
            {['a', 'b'].map(k => (
              <button key={k} type="button" className={`nh-opt ${k === 'a' ? 'have' : 'never'}${myPick === k ? ' chosen' : ''}`}
                disabled={iPicked} onClick={() => actions.pick(g, k)}>
                {SAID[k]}
              </button>
            ))}
          </div>
        </div>
      )}

      <p className="tot-wait">
        {iPicked ? <>Waiting for {partnerName}<span className="wait-dots" aria-hidden="true"><i /><i /><i /></span></>
          : theyPicked ? `${partnerName} has answered. Your turn.`
          : 'Be honest. Answers stay hidden until you both pick.'}
      </p>
    </div>
  );
}
