// More games for two: Five in a Row, Word Race, Two Truths and a Lie, Draw & Guess, Deep Talk.
// Kept apart from games.js so each file stays readable; games.js wires them in.

const other = (g, me) => (g.created_by === me ? g.opponent : g.created_by);
const seat = (g, uid) => (uid === g.opponent ? 1 : 2);
const atSeat = (g, s) => (s === 1 ? g.opponent : g.created_by);
const pickOne = (list, rand = Math.random) => list[Math.floor(rand() * list.length)];

// ================= Five in a Row (10×10) =================
export const GOMOKU_N = 10;

// Did the stone just placed at i make five (or more)? { seat, line } | { draw } | null
export function gomokuResult(cells, i) {
  const n = GOMOKU_N;
  const s = cells[i];
  if (s) {
    const row = Math.floor(i / n), col = i % n;
    for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
      const line = [i];
      for (const dir of [1, -1]) {
        for (let k = 1; k < n; k++) {
          const r = row + dr * k * dir, c = col + dc * k * dir;
          if (r < 0 || r >= n || c < 0 || c >= n || cells[r * n + c] !== s) break;
          line.push(r * n + c);
        }
      }
      if (line.length >= 5) return { seat: s, line: line.sort((a, b) => a - b) };
    }
  }
  return cells.every(Boolean) ? { draw: true } : null;
}

// ================= Word Race: guess the same five-letter word =================
// Score = tries × 100000 + seconds, so fewer tries wins and time breaks a tie (lower is better).
export const WORDS = [
  'HEART', 'SWEET', 'HONEY', 'SMILE', 'DREAM', 'LOVER', 'PEACH', 'MANGO', 'LEMON', 'GRAPE',
  'BEACH', 'OCEAN', 'RIVER', 'CLOUD', 'STORM', 'SUNNY', 'NIGHT', 'LIGHT', 'SPARK', 'FLAME',
  'ROSES', 'TULIP', 'DAISY', 'LILAC', 'BLOOM', 'PETAL', 'PLANT', 'GRASS', 'FIELD', 'TREES',
  'HOUSE', 'TABLE', 'CHAIR', 'COUCH', 'QUILT', 'SHELF', 'CLOCK', 'PHONE', 'PIANO', 'MUSIC',
  'DANCE', 'PARTY', 'MOVIE', 'STORY', 'BOOKS', 'POEMS', 'NOTES', 'PAPER', 'BRUSH', 'PAINT',
  'BREAD', 'TOAST', 'CANDY', 'CREAM', 'SUGAR', 'SPICE', 'CURRY', 'PIZZA', 'PASTA', 'SALAD',
  'APPLE', 'BERRY', 'MELON', 'GUAVA', 'OLIVE', 'ONION', 'CHILI', 'WATER', 'JUICE', 'COCOA',
  'HAPPY', 'FUNNY', 'BRAVE', 'PROUD', 'QUIET', 'SHINE', 'GLOWS', 'CHARM', 'GRACE', 'TRUST',
  'TRAIN', 'PLANE', 'BOATS', 'WHEEL', 'ROADS', 'TRAIL', 'MAPLE', 'HILLS', 'SNOWY', 'FROST',
  'TIGER', 'HORSE', 'MOUSE', 'PUPPY', 'KITTY', 'BUNNY', 'PANDA', 'KOALA', 'EAGLE', 'ROBIN',
  'WATCH', 'RINGS', 'PEARL', 'JEWEL', 'GLASS', 'SHOES', 'DRESS', 'SCARF', 'COATS', 'SOCKS',
  'LAUGH', 'TEASE', 'BLUSH', 'CHEER', 'WORLD', 'EARTH', 'SPACE', 'STARS', 'MOONS', 'COMET',
  'MAGIC', 'CROWN', 'ANGEL', 'FAIRY', 'QUEEN', 'ROYAL', 'TOWER', 'GATES', 'BRIDE', 'GROOM',
  'FRESH', 'CRISP', 'BAKED', 'GRILL', 'FEAST', 'LUNCH', 'SNACK', 'SPOON', 'PLATE', 'KNIFE',
].filter(w => /^[A-Z]{5}$/.test(w));

// 'g' right place, 'y' in the word elsewhere, 'x' not in it. Handles repeated letters.
export function wordMarks(guess, answer) {
  const out = Array(5).fill('x');
  const left = {};
  for (let i = 0; i < 5; i++) {
    if (guess[i] === answer[i]) out[i] = 'g';
    else left[answer[i]] = (left[answer[i]] || 0) + 1;
  }
  for (let i = 0; i < 5; i++) {
    if (out[i] === 'g') continue;
    if (left[guess[i]]) { out[i] = 'y'; left[guess[i]]--; }
  }
  return out;
}
export const WORD_TRIES = 6;
export const wordScore = (tries, secs) => tries * 100000 + Math.min(99999, Math.max(1, Math.round(secs)));
export const wordScoreParts = v => ({ tries: Math.floor(v / 100000), secs: v % 100000 });

// ================= Two Truths and a Lie =================
// Take turns: write three things about you (one made up), the other spots the lie. 4 rounds.
export const TT_ROUNDS = 4;
export function ttWrite(g, me, statements, lie) {
  const st = g.state || {};
  return { state: { ...st, phase: 'guess', author: me, statements, lie }, turn: other(g, me) };
}
export function ttGuess(g, me, guess) {
  const st = g.state || {};
  const got = guess === st.lie;
  const rounds = [...(st.rounds || []), { author: st.author, statements: st.statements, lie: st.lie, guess }];
  const score = { ...(st.score || {}) };
  score[me] = (score[me] || 0) + (got ? 1 : 0);
  const done = rounds.length >= TT_ROUNDS;
  const mine = score[me] || 0, theirs = score[other(g, me)] || 0;
  return {
    state: { ...st, phase: 'write', author: null, statements: null, lie: null, rounds, score },
    turn: done ? null : me, // now you write
    status: done ? 'done' : 'active',
    winner: !done || mine === theirs ? null : mine > theirs ? me : other(g, me),
  };
}

// ================= Draw & Guess =================
// One draws a word, the other guesses (3 tries). Swap each round; 6 rounds; scored together.
export const DRAW_ROUNDS = 6;
export const DRAW_TRIES = 3;
export const DRAW_WORDS = [
  'cat', 'dog', 'house', 'tree', 'sun', 'moon', 'star', 'heart', 'flower', 'car', 'bicycle', 'boat', 'plane', 'fish', 'bird',
  'pizza', 'ice cream', 'cake', 'coffee', 'banana', 'apple', 'umbrella', 'rainbow', 'cloud', 'mountain', 'beach', 'guitar', 'phone', 'book', 'glasses',
  'clock', 'key', 'door', 'chair', 'bed', 'shoe', 'hat', 'ring', 'crown', 'balloon', 'gift', 'candle', 'snowman', 'rocket', 'robot',
  'elephant', 'giraffe', 'snake', 'butterfly', 'spider', 'turtle', 'rabbit', 'penguin', 'lion', 'owl', 'kite', 'tent', 'camera', 'lamp', 'cup',
  'coconut tree', 'auto rickshaw', 'elephant', 'dosa', 'kite', 'temple', 'train', 'bridge', 'castle', 'pumpkin', 'cactus', 'anchor', 'wave', 'volcano', 'ghost',
].filter((w, i, a) => a.indexOf(w) === i);
export const drawWord = (rand = Math.random) => pickOne(DRAW_WORDS, rand);
export const sameWord = (a, b) => String(a).toLowerCase().replace(/[^a-z]/g, '') === String(b).toLowerCase().replace(/[^a-z]/g, '');

export function drawSend(g, me, word, strokes) {
  return { state: { ...g.state, phase: 'guess', drawer: me, word, strokes }, turn: other(g, me) };
}
export function drawResult(g, me, got, tries) {
  const st = g.state || {};
  const rounds = [...(st.rounds || []), { drawer: st.drawer, word: st.word, got, tries }];
  const done = rounds.length >= DRAW_ROUNDS;
  return {
    state: { ...st, phase: 'draw', drawer: me, word: null, strokes: null, rounds, matches: rounds.filter(r => r.got).length },
    turn: done ? null : me, // now you draw
    status: done ? 'done' : 'active',
    winner: null,
  };
}

// ================= Deep Talk =================
export const DEEP = {
  fun: [
    'What is the most "us" moment we have had so far? 😄', 'Which song would be the title track of our love story? 🎶', 'What would our couple name be if we were famous? 🌟',
    'If we opened a small shop together, what would it sell? 🏪', 'What is something I do that always makes you laugh? 🤭', 'Which fictional couple are we most like? 🎬',
    'What is the best meal we have shared? 🍽️', 'If we had a free day tomorrow, how would you spend it with me? ☀️', 'What is my weirdest habit that you secretly like? 🙃',
    'What would we argue about on a road trip? 🚗', 'What is a small thing that instantly cheers you up? 🍫', 'Which three emojis describe us best? 💕',
    'What was your favourite thing about our last date? 🌃', 'If our life were a movie, what would its title be? 🎞️', 'What is a silly dream you have never told anyone? 🦄',
    'What game would you beat me at for sure? 🎮', 'What is the funniest misunderstanding we have had? 😂', 'Who is more stubborn, honestly? 😤',
  ],
  deep: [
    'When do you feel most loved by me? 🤍', 'What is something you are proud of that you rarely talk about? 🏅', 'What fear would you like me to understand better? 🫶',
    'What is one thing from your childhood that still shapes you? 🧸', 'What do you need from me on your hardest days? 🌧️', 'What is a moment you felt really understood by me? 💞',
    'What is something you have forgiven but not forgotten? 🕊️', 'What does a perfect apology look like to you? 🙏', 'What part of yourself are you still learning to love? 🌱',
    'When did you last cry, and why? 💧', 'What is a belief you have changed your mind about? 🔄', 'What do you think we are best at as a couple? 🤝',
    'What is a habit of mine that makes you feel safe? 🏡', 'Is there something you wish I asked you about more often? 💬', 'What does home mean to you? 🗝️',
    'What would you like us to do better when we fight? 🧩', 'What is a memory with me you would relive exactly as it was? ⏪', 'How have I changed you? ✨',
  ],
  future: [
    'Where do you see us in five years? 🗺️', 'What is one place we must travel to together? ✈️', 'What tradition would you like us to start? 🎄',
    'What does our dream home look like? 🏡', 'What is one skill you would like us to learn together? 🎨', 'How would you like us to celebrate our next anniversary? 🥂',
    'What kind of old couple do you think we will be? 👵👴', 'What would you like to save money for together? 💰', 'What is one goal you want me to cheer you on for this year? 📣',
    'Pets in our future: which and how many? 🐶', 'What would our perfect Sunday look like in ten years? ☕', 'What would you never want us to stop doing? 💕',
    'Which city would you like to live in, if anywhere were possible? 🌆', 'What is a fun bucket-list item for this year? ✅', 'How do you want us to handle busy, stressful months? 🗓️',
  ],
};
export const DEEP_LEVELS = [['fun', 'Fun', '😄'], ['deep', 'Deep', '🤍'], ['future', 'Future', '🔮']];
export const deepText = card => (card ? DEEP[card.level]?.[card.i] || '' : '');

export function deepDraw(g, me, level, rand = Math.random) {
  const st = g.state || {};
  const used = st.used || [];
  const bank = DEEP[level];
  let free = bank.map((_, i) => i).filter(i => !used.includes(`${level}${i}`));
  const reset = !free.length;
  if (reset) free = bank.map((_, i) => i);
  const i = pickOne(free, rand);
  const kept = reset ? used.filter(u => !u.startsWith(level)) : used;
  return { state: { ...st, card: { level, i, by: me }, used: [...kept, `${level}${i}`] } };
}
export function deepDone(g, me) {
  const st = g.state || {};
  return { state: { ...st, card: null, log: [st.card, ...(st.log || [])].slice(0, 60) }, turn: other(g, me) };
}

export const seatOfUser = seat;
export const userOfSeat = atSeat;
