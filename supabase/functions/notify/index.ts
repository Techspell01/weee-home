// Sends Web Push notifications to the other people in a household.
//
// Called two ways:
//  1. By the database trigger on new items / plans, with header x-webhook-secret.
//  2. By a signed-in user from Settings ("Send a test"), with their login token;
//     the test goes only to that user's own devices.
import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

webpush.setVapidDetails(
  Deno.env.get('VAPID_SUBJECT') ?? 'https://homelist-tan.vercel.app',
  Deno.env.get('VAPID_PUBLIC_KEY')!,
  Deno.env.get('VAPID_PRIVATE_KEY')!,
);

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

type Sub = { id: string; endpoint: string; p256dh: string; auth: string };
type Message = { title: string; body: string; tag: string; url: string; kind?: 'chat' | 'reminder' | 'item' | 'plan' | 'nudge' | 'countdown' | 'game' | 'test' };

const pad = (n: number) => String(n).padStart(2, '0');
function formatTime(t: string | null) {
  if (!t) return '';
  const [h, m] = t.split(':').map(Number);
  return `${((h + 11) % 12) + 1}${m ? ':' + pad(m) : ''} ${h < 12 ? 'am' : 'pm'}`;
}
function formatDate(d: string | null) {
  if (!d) return 'No date yet';
  const [y, mo, day] = d.split('-').map(Number);
  return new Date(Date.UTC(y, mo - 1, day)).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
}

async function displayName(householdId: string, userId: string | null) {
  if (!userId) return 'Someone';
  const { data } = await admin.from('household_members').select('display_name')
    .eq('household_id', householdId).eq('user_id', userId).maybeSingle();
  return data?.display_name || 'Someone';
}

async function messageFor(table: string, r: Record<string, any>): Promise<{ msg: Message; actor: string | null; only?: string } | null> {
  if (table === 'items') {
    const who = await displayName(r.household_id, r.added_by);
    return {
      actor: r.added_by,
      msg: { title: `${who} added ${r.name}`, body: r.qty ? `${r.qty} · Shopping list` : 'Shopping list', tag: `item-${r.id}`, url: '/?tab=list', kind: 'item' },
    };
  }
  if (table === 'plans') {
    const who = await displayName(r.household_id, r.created_by);
    const time = r.plan_time ? ` · ${formatTime(r.plan_time)}${r.end_time ? ' – ' + formatTime(r.end_time) : ''}` : '';
    const where = r.place ? ` · ${r.place}` : '';
    return {
      actor: r.created_by,
      msg: {
        title: r.owner ? `${who}'s schedule: ${r.title}` : `${who} planned: ${r.title}`,
        body: `${formatDate(r.plan_date)}${time}${where}`,
        tag: `plan-${r.id}`,
        url: '/?tab=plans',
        kind: 'plan',
      },
    };
  }
  if (table === 'messages') {
    const who = await displayName(r.household_id, r.user_id);
    const text = String(r.body ?? '');
    return {
      actor: r.user_id,
      msg: { title: who, body: text.length > 160 ? text.slice(0, 157) + '…' : text, tag: `chat-${r.household_id}`, url: '/?tab=chat', kind: 'chat' },
    };
  }
  if (table === 'nudges') {
    const who = await displayName(r.household_id, r.from_user);
    const NOTES: Record<string, [string, string]> = {
      heart: [`💗 ${who} is thinking of you`, 'Tap to send one back'],
      love: [`❤️ ${who}: I love you`, 'Tap to say it back'],
      miss: [`🥺 ${who} misses you`, 'Tap to tell them you miss them too'],
      where: [`📍 ${who}: Where are you?`, 'Tap to let them know'],
    };
    if (r.kind === 'custom') {
      return {
        actor: r.from_user,
        msg: { title: `${r.emoji || '💌'} ${who}: ${r.text || 'Love note'}`, body: 'Tap to send a heart back', tag: `nudge-${r.household_id}-custom-${r.note_id}`, url: '/?tab=plans&nudge=1', kind: 'nudge' },
      };
    }
    const kind = NOTES[r.kind] ? r.kind : 'heart';
    const [title, body] = NOTES[kind];
    return {
      actor: r.from_user,
      msg: { title, body, tag: `nudge-${r.household_id}-${kind}`, url: '/?tab=plans&nudge=1', kind: 'nudge' },
    };
  }
  if (table === 'countdown_today') {
    const years = r.yearly && r.years > 0 ? ` · ${r.years} ${r.years === 1 ? 'year' : 'years'}` : '';
    return {
      actor: null,
      msg: { title: `🎉 Today: ${r.title}${years}`, body: 'The countdown is over. Have a lovely day!', tag: `countdown-${r.id}-${r.day}`, url: '/?tab=discover', kind: 'countdown' },
    };
  }
  if (table === 'game_event') {
    const NAMES: Record<string, string> = {
      tictactoe: 'Tic Tac Toe', connect4: 'Four in a Row', rps: 'Rock Paper Scissors', thisorthat: 'This or That',
      mostlikely: "Who's More Likely To", knowme: 'How Well Do You Know Me', truthordare: 'Truth or Dare', memory: 'Memory Match',
      dots: 'Dots and Boxes', wyr: 'Would You Rather', neverhave: 'Never Have I Ever',
      hearts: 'Hearts', balance: 'Balance',
      gomoku: 'Five in a Row', draw: 'Draw & Guess', twotruths: 'Two Truths and a Lie', deeptalk: 'Deep Talk',
      ludo: 'Ludo', snakes: 'Snakes & Ladders', hangman: 'Hangman', battleship: 'Sea Battle', checkers: 'Checkers',
    };
    const name = NAMES[r.kind] ?? 'a game';
    const who = await displayName(r.household_id, r.from_user);
    const turns = ['tictactoe', 'connect4', 'truthordare', 'memory', 'dots', 'gomoku', 'draw', 'twotruths', 'deeptalk', 'ludo', 'snakes', 'hangman', 'battleship', 'checkers'].includes(r.kind);
    const quiz = ['thisorthat', 'mostlikely', 'knowme', 'wyr', 'neverhave'].includes(r.kind);
    const puzzle = ['hearts', 'balance'].includes(r.kind);
    let title = ['ludo', 'snakes', 'hangman'].includes(r.kind) ? `Your turn · ${name}` : `Your move · ${name}`;
    let body = `${who} just played.`;
    if (r.event === 'challenge') {
      title = `🎮 ${who} challenged you`;
      body = quiz ? `${name} · ${r.total || 10} questions about you two`
        : puzzle ? `${name} · same puzzle for both of you, fastest time wins`
        : `${name} · ${turns ? 'you go first' : 'tap to play'}`;
    } else if (r.event === 'picked') {
      if (puzzle) title = `⏱️ ${who} finished ${name}`;
      body = puzzle ? 'Can you beat their time? It stays hidden until you finish.' : `${who} has picked. Your turn.`;
    } else if (r.event === 'round') {
      title = quiz ? `${name} · question ${r.round}` : `${name} · round ${r.round}`;
      body = quiz ? `${who} answered. See what you both said.` : `See what ${who} picked, then pick again.`;
    } else if (r.event === 'finished') {
      body = 'Tap for a rematch';
      if (r.ended_by && r.ended_by === r.from_user) title = `${who} ended ${name}`;
      else if (r.kind === 'thisorthat' || r.kind === 'wyr') title = `💞 You matched ${r.matches ?? 0} of ${r.total || 10}`;
      else if (r.kind === 'draw') title = `🎨 You guessed ${r.matches ?? 0} drawings together`;
      else if (r.kind === 'deeptalk') title = `💬 ${who} ended Deep Talk`;
      else if (r.kind === 'twotruths' && !r.winner) title = `😏 ${name}: a tie`;
      else if (r.kind === 'neverhave') title = `🙊 ${name}: see what you both confessed`;
      else if (puzzle && r.winner === r.to_user) title = `🏆 You were faster at ${name}!`;
      else if (puzzle && r.winner === r.from_user) title = `${who} was faster at ${name}`;
      else if (r.kind === 'mostlikely') title = `😂 You agreed on ${r.matches ?? 0} of ${r.total || 10}`;
      else if (r.kind === 'knowme') title = `🧠 ${name}: see who knows who better`;
      else if (r.winner === r.to_user) title = `🏆 You won ${name}!`;
      else if (r.winner === r.from_user) title = `${who} won ${name}`;
      else title = `${name}: it's a draw`;
    }
    return {
      actor: r.from_user,
      only: r.to_user,
      msg: { title, body, tag: `game-${r.id}`, url: `/?tab=games&game=${r.id}`, kind: 'game' },
    };
  }
  return null;
}

async function send(subs: Sub[], msg: Message) {
  let sent = 0;
  await Promise.all(subs.map(async s => {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(msg), { TTL: 60 * 60 * 12 });
      sent++;
    } catch (err) {
      const status = (err as { statusCode?: number }).statusCode;
      // The phone unsubscribed or the app was removed: forget this subscription.
      if (status === 404 || status === 410) await admin.from('push_subscriptions').delete().eq('id', s.id);
      else console.error('push failed', status, (err as Error).message);
    }
  }));
  return sent;
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);

  // 1. Database trigger
  const secret = req.headers.get('x-webhook-secret');
  if (secret) {
    if (secret !== Deno.env.get('PUSH_WEBHOOK_SECRET')) return json({ error: 'bad secret' }, 401);
    const { table, record } = await req.json();
    const built = await messageFor(table, record);
    if (!built) return json({ sent: 0, reason: 'ignored table' });
    let q = admin.from('push_subscriptions').select('id, user_id, endpoint, p256dh, auth').eq('household_id', record.household_id);
    if (built.only) q = q.eq('user_id', built.only);
    else if (built.actor) q = q.neq('user_id', built.actor);
    const { data: subs, error } = await q;
    if (error) return json({ error: error.message }, 500);
    return json({ sent: await send(subs ?? [], built.msg) });
  }

  // 2. Test from Settings: signed-in user, own devices only
  const token = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) return json({ error: 'not signed in' }, 401);
  const { data: { user } } = await admin.auth.getUser(token);
  if (!user) return json({ error: 'not signed in' }, 401);
  const { data: subs } = await admin.from('push_subscriptions').select('id, endpoint, p256dh, auth').eq('user_id', user.id);
  if (!subs?.length) return json({ sent: 0, reason: 'no devices' });
  const sent = await send(subs, { title: 'Weee notifications are on', body: "You'll hear when your partner adds to the list or makes a plan.", tag: 'test', url: '/', kind: 'test' });
  return json({ sent });
});
