// Games for two: the rules live here so both phones agree on every move.
import { PUZZLE_KINDS, clock, makePuzzle } from './puzzles.js';
import { GOMOKU_N } from './games2.js';
import { ckFresh, ludoFresh, seaFresh } from './games3.js';

export const GAMES = {
  tictactoe: { name: 'Tic Tac Toe', blurb: 'Three in a row. Quick and classic.', turns: true, group: 'play' },
  connect4: { name: 'Four in a Row', blurb: 'Drop discs and line up four.', turns: true, group: 'play' },
  memory: { name: 'Memory Match', blurb: 'Flip cards and find the pairs.', turns: true, group: 'play' },
  rps: { name: 'Rock Paper Scissors', blurb: 'First to ten. Picks stay hidden.', turns: false, group: 'play' },
  thisorthat: { name: 'This or That', blurb: 'Ten questions. How often do you match?', turns: false, group: 'us' },
  mostlikely: { name: "Who's More Likely To", blurb: 'Point at each other. Secretly.', turns: false, group: 'us' },
  knowme: { name: 'How Well Do You Know Me', blurb: 'Answer about you, guess about them.', turns: false, group: 'us' },
  truthordare: { name: 'Truth or Dare', blurb: 'Sweet, silly and a little brave.', turns: true, group: 'us' },
  dots: { name: 'Dots and Boxes', blurb: 'Close a box, keep your turn.', turns: true, group: 'play' },
  wyr: { name: 'Would You Rather', blurb: 'Ten tough choices. Do you agree?', turns: false, group: 'us' },
  neverhave: { name: 'Never Have I Ever', blurb: 'Confess, then see what they said.', turns: false, group: 'us' },
  hearts: { name: 'Hearts', blurb: 'One heart per row, column and colour.', turns: false, group: 'puzzle', puzzle: true },
  balance: { name: 'Balance', blurb: 'Half pink, half gold. No three in a row.', turns: false, group: 'puzzle', puzzle: true },
  gomoku: { name: 'Five in a Row', blurb: 'Line up five stones before they do.', turns: true, group: 'play' },
  draw: { name: 'Draw & Guess', blurb: 'One draws, one guesses. Swap.', turns: true, group: 'play' },
  twotruths: { name: 'Two Truths and a Lie', blurb: 'Write three. Spot the fake.', turns: true, group: 'us' },
  deeptalk: { name: 'Deep Talk', blurb: 'Questions worth a long chat.', turns: true, group: 'us' },
  ludo: { name: 'Ludo', blurb: 'Roll, race your four home, knock them out.', turns: true, group: 'play', fresh: true },
  snakes: { name: 'Snakes & Ladders', blurb: 'Roll the die. Climb up, slide down.', turns: true, group: 'play', fresh: true },
  hangman: { name: 'Hangman', blurb: 'Hide a word. Guess theirs, letter by letter.', turns: true, group: 'us', fresh: true },
  battleship: { name: 'Sea Battle', blurb: 'Find and sink their hidden ships.', turns: true, group: 'play', fresh: true },
  checkers: { name: 'Checkers', blurb: 'Jump their pieces. Get crowned.', turns: true, group: 'play', fresh: true },
};
// How to play, in a few short lines (shown from the ? in every game).
export const HOW = {
  tictactoe: ['Take turns putting your mark in a square.', 'Get three in a row (across, down or diagonal) to win.', 'Full board with no line? It is a draw.'],
  connect4: ['Tap a column to drop your disc. It falls to the lowest free spot.', 'Line up four of your discs in a row: across, down or diagonal.', 'Block their lines while building yours.'],
  gomoku: ['Take turns placing a stone on any free point.', 'The first to get five in a straight line wins.', 'Watch out for their open fours!'],
  memory: ['Flip two cards on your turn.', 'If they match, they are yours and you go again.', 'No match: they flip back and it is their turn. Most pairs wins.'],
  dots: ['Take turns drawing one line between two dots next to each other.', 'Close the fourth side of a box and it is yours. You go again.', 'When every box is taken, most boxes wins.'],
  draw: ['One of you draws the word you are given. The other has three tries to guess it.', 'Then swap. Six rounds.', 'You play as a team: count how many you guess together.'],
  rps: ['Both pick rock, paper or scissors in secret.', 'Rock beats scissors, scissors beat paper, paper beats rock.', 'First to ten wins.'],
  thisorthat: ['Ten quick questions with two choices.', 'You both pick in secret, then see each other\'s answer.', 'How many did you match?'],
  wyr: ['Ten tough "would you rather" choices.', 'You both pick in secret, then both answers show.', 'See how often you agree.'],
  mostlikely: ['Each question asks which of you is more likely to do something.', 'Tap the person you think it is. Your partner does the same in secret.', 'See if you agree.'],
  knowme: ['Some questions are about you, some about your partner.', 'Answer the ones about you truthfully, and guess the ones about them.', 'Whoever guesses right more often knows the other better.'],
  neverhave: ['Each line says "Never have I ever…".', 'Tap "I have" or "Never" honestly.', 'Answers show for both of you after each one.'],
  twotruths: ['Write three things about you: two true, one made up. Mark the lie.', 'Your partner tries to spot the lie. Then swap.', 'Four rounds. Spot the most lies to win.'],
  truthordare: ['On your turn, pick Truth or Dare and get a card.', 'Answer the truth or do the dare, then tap Done (or skip).', 'Then it is their turn. Play as long as you like.'],
  deeptalk: ['Pick a kind of question: fun, deep or future.', 'Both answer it out loud, on a call or in chat.', 'Then pass the turn and they pick the next one.'],
  hearts: ['Put exactly one heart in every row, every column and every colour area.', 'Hearts may never touch, not even at the corners.', 'Tap once for ✕ (no heart here), twice for a heart. Fastest time wins.'],
  balance: ['Fill every square with pink or gold.', 'Each row and column must be half pink, half gold, with never three of a colour in a line.', '= between squares means same colour, × means different. Fastest time wins.'],
  ludo: ['Tap Roll. You need a 6 to bring a token out of your corner.', 'Move a token by the number you rolled. Get all four round the board and up your coloured lane to the middle.', 'Land on their token to send it back home (not on ★ squares). A 6, a knock-out or reaching home gives you another roll.'],
  snakes: ['Tap Roll and your counter moves that many squares.', 'Land at the bottom of a ladder: climb up. Land on a snake\'s head: slide down.', 'Roll a 6 to go again. First to land exactly on 100 wins.'],
  hangman: ['One of you writes a secret word or short phrase, with a hint if you like.', 'The other guesses one letter at a time. Each wrong letter draws one more line of the little man.', 'Guess the word before 6 wrong letters to win the round. Then swap. Four rounds.'],
  battleship: ['You each have 5 ships hidden on your own sea. Your ships were placed for you; tap Shuffle before your first shot to move them.', 'On your turn, tap a square on their sea to fire. 💥 is a hit, a dot is a miss. A hit lets you fire again.', 'Sink all of their ships first to win.'],
  checkers: ['Your pieces start at the bottom. Move one step diagonally forward onto a free dark square.', 'Jump over their piece to capture it. If you can capture, you must, and keep jumping if you can.', 'Reach the far side to become a king 👑, which moves both ways. Take all their pieces (or block them) to win.'],
};
export const GAME_ORDER = [
  'tictactoe', 'connect4', 'gomoku', 'memory', 'dots', 'draw', 'rps',
  'thisorthat', 'wyr', 'mostlikely', 'knowme', 'neverhave', 'twotruths', 'truthordare', 'deeptalk',
  'hearts', 'balance',
  'ludo', 'snakes', 'checkers', 'battleship', 'hangman',
];
// Puzzle races: the same puzzle for both of you, fastest time wins.
export const PUZZLES = [...PUZZLE_KINDS];
// Games taken out of the app (2026-12-04). Their finished results still count on the scoreboard.
export const RETIRED = ['trail', 'sudoku', 'wordrace'];
// Games with a winner (they count on the scoreboard).
export const COMPETITIVE = ['tictactoe', 'connect4', 'memory', 'rps', 'dots', 'gomoku', 'twotruths', 'ludo', 'snakes', 'hangman', 'battleship', 'checkers', ...PUZZLES, ...RETIRED];
// Just added: shown first, with a "New" stamp.
export const NEW_GAMES = Object.keys(GAMES).filter(k => GAMES[k].fresh);
// Hidden "a or b" question games, revealed round by round.
export const QUIZZES = ['thisorthat', 'mostlikely', 'knowme', 'wyr', 'neverhave'];

export const opponentOf = (g, me) => (g.created_by === me ? g.opponent : g.created_by);
// The person who was challenged moves first (seat 1); the challenger is seat 2.
export const seatOf = (g, userId) => (userId === g.opponent ? 1 : 2);
export const userAtSeat = (g, seat) => (seat === 1 ? g.opponent : g.created_by);

export function initialState(kind, rand = Math.random) {
  if (kind === 'tictactoe') return { cells: Array(9).fill(0) };
  if (kind === 'connect4') return { cells: Array(C4_COLS * C4_ROWS).fill(0) };
  if (kind === 'rps') return { target: 10, rounds: [], score: {}, picked: [] };
  if (kind === 'memory') return { cards: memoryDeck(rand), owners: Array(16).fill(0), flipped: [], reveal: null, revealAt: null };
  if (kind === 'truthordare') return { card: null, log: [], used: [] };
  if (kind === 'mostlikely') return { questions: pickFrom(MOST_LIKELY, 10, rand), rounds: [], matches: 0, picked: [] };
  if (kind === 'knowme') return { questions: pickFrom(KNOW_ME, 10, rand), rounds: [], matches: 0, picked: [] };
  if (kind === 'wyr') return { questions: pickFrom(WOULD_RATHER, 10, rand), rounds: [], matches: 0, picked: [] };
  if (kind === 'neverhave') return { questions: pickFrom(NEVER_HAVE, 10, rand), rounds: [], matches: 0, picked: [] };
  if (kind === 'dots') return { lines: Array(DOTS_LINES).fill(0), boxes: Array(DOTS * DOTS).fill(0) };
  if (PUZZLE_KINDS.includes(kind)) return { puzzle: makePuzzle(kind, rand), rounds: [], picked: [] };
  if (kind === 'gomoku') return { cells: Array(GOMOKU_N * GOMOKU_N).fill(0) };
  if (kind === 'twotruths') return { phase: 'write', rounds: [], score: {} };
  if (kind === 'draw') return { phase: 'draw', rounds: [], matches: 0 };
  if (kind === 'deeptalk') return { card: null, log: [], used: [] };
  if (kind === 'ludo') return ludoFresh();
  if (kind === 'snakes') return { pos: [0, 0], last: null, log: [] };
  if (kind === 'hangman') return { phase: 'write', rounds: [], score: {}, guessed: [] };
  if (kind === 'battleship') return seaFresh(rand);
  if (kind === 'checkers') return ckFresh();
  return { questions: pickQuestions(10, rand), rounds: [], matches: 0, picked: [] };
}

function shuffle(list, rand = Math.random) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
export const pickFrom = (bank, n, rand = Math.random) => shuffle(bank, rand).slice(0, n);

// ---------- Tic Tac Toe ----------
export const TTT_LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];

// { seat, line } for a win, { draw: true } for a full board, otherwise null.
export function tttResult(cells) {
  for (const line of TTT_LINES) {
    const [a, b, c] = line;
    if (cells[a] && cells[a] === cells[b] && cells[a] === cells[c]) return { seat: cells[a], line };
  }
  return cells.every(Boolean) ? { draw: true } : null;
}

// ---------- Four in a Row: cells[row * 7 + col], row 0 at the top ----------
export const C4_COLS = 7;
export const C4_ROWS = 6;

// The cell a disc dropped in this column lands in, or -1 if the column is full.
export function c4Drop(cells, col) {
  for (let row = C4_ROWS - 1; row >= 0; row--) {
    const i = row * C4_COLS + col;
    if (!cells[i]) return i;
  }
  return -1;
}

// Did the disc just placed at index i make four? { seat, line } | { draw } | null
export function c4Result(cells, i) {
  const seat = cells[i];
  if (seat) {
    const row = Math.floor(i / C4_COLS), col = i % C4_COLS;
    for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
      const line = [i];
      for (const dir of [1, -1]) {
        for (let k = 1; k < 4; k++) {
          const r = row + dr * k * dir, c = col + dc * k * dir;
          if (r < 0 || r >= C4_ROWS || c < 0 || c >= C4_COLS || cells[r * C4_COLS + c] !== seat) break;
          line.push(r * C4_COLS + c);
        }
      }
      if (line.length >= 4) return { seat, line: line.sort((a, b) => a - b) };
    }
  }
  return cells.every(Boolean) ? { draw: true } : null;
}

// The update to save after placing a disc or mark for `me`.
export function turnMove(g, me, cells, placed, result) {
  return {
    state: { ...g.state, cells, last: placed, line: result?.line || null },
    turn: result ? null : opponentOf(g, me),
    status: result ? 'done' : 'active',
    winner: result?.seat ? userAtSeat(g, result.seat) : null,
  };
}

// ---------- Rock Paper Scissors ----------
export const RPS = { rock: { emoji: '✊', label: 'Rock' }, paper: { emoji: '✋', label: 'Paper' }, scissors: { emoji: '✌️', label: 'Scissors' } };
// 1 if a beats b, -1 if b beats a, 0 for the same pick.
export function rpsOutcome(a, b) {
  if (a === b) return 0;
  return (a === 'rock' && b === 'scissors') || (a === 'scissors' && b === 'paper') || (a === 'paper' && b === 'rock') ? 1 : -1;
}

// ---------- This or That ----------
export const QUESTIONS = [
  ['Beach 🏖️', 'Mountains 🏔️'], ['Coffee ☕', 'Tea 🍵'], ['Movie night 🎬', 'Night out 🌃'], ['Sunrise 🌅', 'Sunset 🌇'],
  ['Cats 🐱', 'Dogs 🐶'], ['Pizza 🍕', 'Biryani 🍛'], ['Texting 💬', 'Calling 📞'], ['Early bird 🐦', 'Night owl 🦉'],
  ['Road trip 🚗', 'Flight ✈️'], ['Sweet 🍫', 'Spicy 🌶️'], ['Rain 🌧️', 'Sunshine ☀️'], ['Books 📚', 'Series 📺'],
  ['Cook at home 🍳', 'Eat out 🍽️'], ['Plan everything 🗓️', 'Go with the flow 🌊'], ['Big wedding 💒', 'Small wedding 💍'],
  ['City life 🏙️', 'Quiet village 🌾'], ['Ice cream 🍦', 'Cake 🍰'], ['Gifts 🎁', 'Surprises ✨'], ['Hugs 🤗', 'Kisses 💋'],
  ['Summer 🌞', 'Winter ❄️'], ['Window seat 🪟', 'Aisle seat 🚶'], ['Chocolate 🍫', 'Vanilla 🍨'], ['Dance 💃', 'Sing 🎤'],
  ['Photos 📸', 'Videos 🎥'], ['Long drive 🛣️', 'Long talk 🗣️'], ['Breakfast in bed 🥐', 'Candlelight dinner 🕯️'],
  ['Stay in 🛋️', 'Go out 🎉'], ['Love letters 💌', 'Voice notes 🎙️'], ['Say sorry first 🙏', 'Wait it out ⏳'],
  ['Netflix 🍿', 'YouTube ▶️'], ['Porotta & beef 🥘', 'Dosa & chutney 🫓'], ['Matching outfits 👕', 'Never 🙈'],
  ['Trek 🥾', 'Resort 🏝️'], ['Shopping 🛍️', 'Window shopping 👀'], ['Morning cuddles ☀️', 'Late-night talks 🌙'],
  ['Board games 🎲', 'Video games 🎮'], ['Old songs 📻', 'New songs 🎧'], ['Tidy 🧹', 'Cosy mess 🧺'],
  ['Save it 💰', 'Spend it 💸'], ['Sea food 🦐', 'Veg thali 🥗'],
  ['Sneakers 👟', 'Sandals 🩴'], ['Hoodie 🧥', 'T-shirt 👕'], ['Pani puri 🥟', 'Momos 🥟'], ['Chai 🫖', 'Cold coffee 🧋'],
  ['Pets 🐾', 'Plants 🪴'], ['Concert 🎸', 'Theatre 🎭'], ['Bike ride 🏍️', 'Car ride 🚙'], ['Lake 🛶', 'Waterfall 💦'],
  ['Selfie 🤳', 'Someone else clicks 📷'], ['Big party 🎊', 'Just us two 💑'], ['Ice cream in rain 🍦', 'Hot soup in winter 🍲'],
  ['Kerala sadya 🍌', 'Hyderabadi biryani 🍗'], ['Morning walk 🚶', 'Evening walk 🌆'], ['Comedy 😂', 'Thriller 🔪'],
  ['Handwritten note ✍️', 'Long text 📱'], ['Rings 💍', 'Watches ⌚'], ['Mango 🥭', 'Strawberry 🍓'], ['Train 🚆', 'Bus 🚌'],
  ['Fries 🍟', 'Nachos 🌮'], ['Cuddle in 🛌', 'Brunch out 🥞'], ['Old photos 🖼️', 'New memories 🎞️'], ['Puzzles 🧩', 'Sports ⚽'],
  ['Midnight snack 🍪', 'Early breakfast 🍳'], ['Hill station 🌲', 'Houseboat 🛥️'], ['Fairy lights ✨', 'Candles 🕯️'],
  ['Surprise date 🎈', 'Planned date 📅'], ['Instagram 📷', 'WhatsApp status 💬'], ['Pasta 🍝', 'Noodles 🍜'],
  ['Spa day 💆', 'Adventure day 🪂'], ['Black 🖤', 'White 🤍'],
];

export const pickQuestions = (n = 10, rand = Math.random) => pickFrom(QUESTIONS, n, rand);

// ---------- Who's More Likely To: 'a' is the challenger, 'b' the one challenged ----------
export const MOST_LIKELY = [
  'fall asleep during a movie 😴', 'forget an anniversary 🙈', 'cry at a sad movie 😭', 'eat the last slice 🍕',
  'get lost with Google Maps open 🗺️', 'start a fight over nothing 😤', 'say sorry first 🙏', 'spend too much shopping 🛍️',
  'laugh at their own joke 😂', 'plan a surprise 🎁', 'steal the blanket 🛌', 'be late 🏃',
  'talk to strangers 🗣️', 'become famous 🌟', 'survive a zombie apocalypse 🧟', 'burn the food 🔥',
  'fall for a prank 🤡', "reply 'k' when annoyed 😑", 'dance in public 💃', 'cry when happy 🥹',
  'binge a whole series in one night 📺', 'forget where they parked 🚗', 'get hangry 🍔', 'sing in the shower 🚿',
  'adopt a pet without asking 🐶', 'wake up first ☀️', 'make the first move 💋', 'get jealous 😒',
  'remember every little date 📅', 'take 100 selfies for one photo 🤳', 'order the same dish every time 🍛', 'win an argument 🏆',
  'leave the lights on 💡', 'cry over a pet video 🐕', 'go viral 📈', 'forget to reply for a day 📵',
  'eat dessert before dinner 🍰', 'fall asleep on a call 📞', 'get scared in a horror movie 👻', 'overpack for a trip 🧳',
  'say "five more minutes" ⏰', 'start a new hobby and quit in a week 🎨', 'talk to the pets like babies 🐱', 'lose the TV remote 📺',
  'get a tattoo on a whim 🖋️', 'cancel plans to stay in 🛋️', 'cry at a wedding 💒', 'be the drama queen 👑',
  'spend an hour choosing what to watch 🍿', 'hide snacks 🍫', 'stalk an ex online 🕵️', 'send a risky text 😳',
  'trip over nothing 🤸', 'burst out laughing at the wrong time 🤭', 'make friends in a queue 👋', 'forget their own password 🔐',
  'plan the whole vacation 🗺️', 'eat street food on day one of a diet 🌯', 'get sunburnt on a beach day ☀️', 'say I love you first 💌',
];
export const likelyUser = (g, pick) => (pick === 'a' ? g.created_by : g.opponent);
export const likelyPick = (g, userId) => (userId === g.created_by ? 'a' : 'b');

// ---------- How Well Do You Know Me: odd questions are about the one challenged, even ones about the challenger ----------
export const KNOW_ME = [
  ['Sleep in 😴', 'Up early ⏰'], ['Sweet tooth 🍬', 'Salty snacks 🥨'], ['Cry at movies 😭', 'Never cry 😎'], ['Lose my keys 🔑', 'Lose my phone 📱'],
  ['Morning shower 🚿', 'Night shower 🌙'], ['Lazy Sunday 🛋️', 'Busy Sunday 🚗'], ['Maggi 🍜', 'Biryani 🍛'], ['Call 📞', 'Text 💬'],
  ['Europe 🗼', 'Maldives 🏝️'], ['Spiders 🕷️', 'Heights 🧗'], ['Go quiet 🤐', 'Talk it out 🗣️'], ['Flowers 💐', 'Chocolates 🍫'],
  ['Dance at parties 💃', 'Eat at parties 🍕'], ['Battery full 🔋', 'Battery dying 🪫'], ['Cook 🍳', 'Wash dishes 🧽'], ['Scream 😱', 'Happy tears 🥹'],
  ['Horror movies 👻', 'Rom-coms 💘'], ['Window shopping 👀', 'Online shopping 📦'], ['Mountains 🏔️', 'Beach 🏖️'], ['Gold 💛', 'Silver 🤍'],
  ['Monsoon 🌧️', 'Winter ❄️'], ['Tea 🍵', 'Coffee ☕'], ['Plan the day 🗓️', 'Wing it 🌊'], ['Save money 💰', 'Treat myself 💸'],
  ['Sleep on the left ⬅️', 'Sleep on the right ➡️'], ['Snore 😪', 'Sleep talk 💬'], ['Morning person 🌞', 'Night person 🌚'], ['Fries 🍟', 'Salad 🥗'],
  ['Introvert 🫣', 'Extrovert 🥳'], ['Cold hands 🥶', 'Warm hands 🔥'], ['Hate being late ⏱️', 'Always late 🐢'], ['Spicy level: mild 🫑', 'Spicy level: fire 🌶️'],
  ['Messy room 🧺', 'Neat room 🧹'], ['Sing in the car 🎤', 'Silent driver 🤫'], ['Read the ending first 📖', 'Never spoil it 🙊'], ['Bargain hunter 🏷️', 'Pay full price 💳'],
  ['Hungry when sad 🍕', 'No appetite when sad 🥀'], ['Cry when angry 😢', 'Shout when angry 😤'], ['Remember birthdays 🎂', 'Need reminders 📅'], ['Sweet talker 🍯', 'Shows it with actions 🛠️'],
  ['Dog person 🐕', 'Cat person 🐈'], ['Beach sunset 🌅', 'Hilltop sunrise ⛰️'], ['Hates mornings 😩', 'Loves mornings 🐓'], ['Takes forever to get ready 💄', 'Ready in 5 minutes ⚡'],
];
export const knowSubject = (g, round) => (round % 2 === 1 ? g.opponent : g.created_by);
// How many guesses each of you got right (you score when the question is about the other person).
export function knowScores(g) {
  const out = { [g.created_by]: 0, [g.opponent]: 0 };
  (g.state?.rounds || []).forEach((r, i) => {
    const subject = knowSubject(g, i + 1);
    const guesser = subject === g.created_by ? g.opponent : g.created_by;
    if (r[subject] && r[subject] === r[guesser]) out[guesser]++;
  });
  return out;
}

// ---------- Truth or Dare ----------
export const TRUTHS = [
  'What was your first impression of me? 👀', "What's the most embarrassing thing you've done in front of me? 🙈",
  'Which of my habits secretly annoys you? 😬', "What's a song that reminds you of us? 🎶", 'When did you first know you liked me? 💘',
  "What's the silliest thing you've cried over? 🥲", "What's one thing you've never told me? 🤫", 'Who in my family is your favourite? 👪',
  "What's your weirdest food combo? 🍟", 'Rate my cooking out of 10. Honestly. 🍳', 'What do you think I do when you are not around? 🕵️',
  "What's your favourite photo of us? 📸", 'If we swapped bodies for a day, what would you do first? 🔁', "What's the cheesiest thing you've done for love? 🧀",
  'What would you name our pet? 🐶', 'What did you google about me early on? 🔍', "What's the best date we've had? 🌃",
  "What's your guilty-pleasure song? 🎧", 'Which of my outfits is your favourite? 👗', 'What do I do that makes you smile instantly? 😊',
  'What would your wedding speech about me say, in one line? 💍', "What's a tiny thing I do that you love? 🫶", 'Who fell first, really? 😏',
  'What would you change about our first meeting? ⏪',
  'What is a dream you have never said out loud? 🌠', 'What was the moment you felt closest to me? 🤍', "What's the funniest fight we've had? 😂",
  'What would your perfect day with me look like? ☀️', 'Which song would play when I walk into a room? 🎵', "What's one thing you want us to try together? 🧗",
  'What made you laugh the hardest this week? 🤣', 'Which of my friends do you like the most? 👯', 'If I were a food, what would I be? 🍩',
  "What's a lie you told me that you'd like to take back? 🤥", 'What do you miss most when we are apart? 🥺', 'Which celebrity do you think I look like? 🌟',
  'What do you think our kids would be like? 👶', "What's your favourite thing about our home? 🏡", 'What would you do if you won ₹1 crore tomorrow? 💰',
  'What is my most attractive habit? 😍', 'Which movie couple are we most like? 🎞️', "What's the nicest thing a stranger has said to you? 💬",
];
export const DARES = [
  'Send me a voice note singing our song 🎤', 'Send your most unflattering selfie 🤳', 'Text me your best pickup line 😏',
  'Do your best impression of me and send it 🎭', 'Write a 4-line poem about me ✍️', 'Send 10 heart emojis in 10 seconds ⏱️',
  'Make a photo of us your wallpaper for a day 📱', 'Tell me 3 things you love about me 💞', "Send a photo of what you're looking at right now 📸",
  'Describe me using only emojis 🤪', 'Do 10 squats and send proof 🏋️', "Call me and say 'I love you' in a funny accent 📞",
  'Plan our next date in one message 🗓️', 'Send the 7th photo in your gallery 😅', 'Use my nickname in every message for an hour 🐣',
  'Send a voice note of your evil laugh 😈', 'Draw me in 30 seconds and send it 🎨', 'Send me a song you think I should hear 🎵',
  "Give me a compliment you've never said before 🌟", 'Text me in all caps for the next 10 messages 📣', "Send a selfie with your best 'model' face 💅",
  'Teach me one word in a language you like 🌍', 'Tell our love story in 15 seconds, as a voice note 🎬', 'Send a photo of your messiest corner 🧺',
  'Send a selfie making the face I make when I am angry 😠', 'Change your WhatsApp status to something about me for an hour 💬',
  'Record yourself saying a tongue twister 3 times fast 👅', 'Send a voice note of you narrating your day like a documentary 🦁',
  'Make up a short song with my name in it 🎶', 'Send me a screenshot of your most recent search 🔎', 'Show me your best dance move on video 🕺',
  'Write my name on your hand and send a photo ✋', 'Send me a recipe we should cook together 🍲', 'Describe our first date in exactly 10 words 🔟',
  'Text me five things that make you think of me 🖐️', 'Send a selfie with the funniest filter you can find 🐶', 'Plank for 30 seconds and send proof 🧘',
  'Do a dramatic movie-style proposal speech by voice note 💍', 'Send a photo of something that is the same colour as my eyes 👀',
  'Recreate one of our old photos, alone, and send it 📸', 'Speak only in questions for the next 5 messages ❓', 'Send me your current mood as a GIF 🎞️',
];
const cardBank = type => (type === 'truth' ? TRUTHS : DARES);
export const cardText = card => (card ? cardBank(card.type)[card.i] || '' : '');

// Draw a truth or dare you haven't had in this game (starts over once all are used).
export function drawCard(g, me, type, rand = Math.random) {
  const st = g.state || {};
  const used = st.used || [];
  const bank = cardBank(type);
  const tag = type[0];
  let free = bank.map((_, i) => i).filter(i => !used.includes(`${tag}${i}`));
  const reset = !free.length;
  if (reset) free = bank.map((_, i) => i);
  const i = free[Math.floor(rand() * free.length)];
  const kept = reset ? used.filter(u => u[0] !== tag) : used;
  return { state: { ...st, card: { type, i, by: me }, used: [...kept, `${tag}${i}`] } };
}
// Done (or skipped): log it and pass the turn.
export function finishCard(g, me, done) {
  const st = g.state || {};
  return {
    state: { ...st, card: null, log: [{ ...st.card, done }, ...(st.log || [])].slice(0, 40) },
    turn: opponentOf(g, me),
  };
}

// ---------- Memory Match: 8 pairs ----------
export const MEMORY_FACES = ['💕', '🌹', '🍫', '🧸', '💍', '🎁', '🌙', '🍓'];
export const memoryDeck = (rand = Math.random) => shuffle([...MEMORY_FACES.keys(), ...MEMORY_FACES.keys()], rand);

// Flip card i. The first flip just shows it; the second either wins the pair (you go again)
// or shows both for a moment and passes the turn. Returns the update to save, or null.
export function memoryFlip(g, me, i, now = Date.now()) {
  const st = g.state || {};
  const owners = st.owners || [];
  const flipped = st.flipped || [];
  if (owners[i] || flipped.includes(i)) return null;
  if (!flipped.length) return { state: { ...st, flipped: [i], reveal: null, revealAt: null } };
  const first = flipped[0];
  if (st.cards[first] !== st.cards[i]) {
    return { state: { ...st, flipped: [], reveal: [first, i], revealAt: new Date(now).toISOString() }, turn: opponentOf(g, me) };
  }
  const seat = seatOf(g, me);
  const next = owners.slice();
  next[first] = seat;
  next[i] = seat;
  const finished = next.every(Boolean);
  const mine = next.filter(o => o === seat).length;
  const theirs = next.filter(o => o && o !== seat).length;
  return {
    state: { ...st, owners: next, flipped: [], reveal: null, revealAt: null, last: [first, i] },
    turn: finished ? null : me,
    status: finished ? 'done' : 'active',
    winner: !finished || mine === theirs ? null : mine > theirs ? me : opponentOf(g, me),
  };
}
// Pairs each of you has found.
export function memoryPairs(g) {
  const out = { [g.created_by]: 0, [g.opponent]: 0 };
  (g.state?.owners || []).forEach(o => { if (o) out[userAtSeat(g, o)] += 0.5; });
  return out;
}

// ---------- Would You Rather (a or b, like This or That) ----------
export const WOULD_RATHER = [
  ['Travel the world together 🌍', 'Build a dream home 🏡'], ['Read my mind 🧠', 'Know my past 📜'], ['Only text for a week 💬', 'Only call for a week 📞'],
  ['Live by the beach 🏖️', 'Live in the hills 🏔️'], ['Never use social media 📵', 'Never watch movies 🎬'], ['Have a cook at home 👨‍🍳', 'Have a cleaner at home 🧹'],
  ['Relive our first date 💞', 'See our future 🔮'], ['Win a trip for two ✈️', 'Win a year of food 🍱'], ['Be famous together 🌟', 'Be secretly rich 💰'],
  ['Give up chocolate 🍫', 'Give up coffee ☕'], ['Always be 10 minutes late ⏰', 'Always be 20 minutes early 🕰️'], ['Sing every word 🎤', 'Dance everywhere you walk 💃'],
  ['Have a pet tiger 🐯', 'Have a pet penguin 🐧'], ['Time travel to the past ⏪', 'Time travel to the future ⏩'], ['A road trip with no map 🗺️', 'A cruise with no phone 🚢'],
  ['Know every language 🌐', 'Play every instrument 🎹'], ['Only eat Kerala food 🍛', 'Only eat Chinese food 🥡'], ['Spend a day as each other 🔁', 'Spend a day invisible 👻'],
  ['Breakfast in Paris 🥐', 'Dinner in Tokyo 🍣'], ['Have a robot helper 🤖', 'Have a flying car 🚁'], ['Always say what you think 🗯️', 'Never speak again 🤐'],
  ['Watch only rom-coms 💘', 'Watch only action 💥'], ['Live without music 🔇', 'Live without TV 📺'], ['Have a surprise party 🎉', 'Have a quiet birthday 🎂'],
  ['Lose your phone 📱', 'Lose your wallet 👛'], ['Be a great cook 🍳', 'Be a great singer 🎙️'], ['Go skydiving together 🪂', 'Go scuba diving together 🤿'],
  ['Have endless free flights 🛫', 'Have endless free food 🍕'], ['Camp under the stars ⛺', 'Stay in a fancy hotel 🏨'], ['Forget my birthday 🎈', 'Forget our anniversary 💍'],
  ['Be stuck in a lift with me 🛗', 'Be stuck on an island with me 🏝️'], ['Get a puppy now 🐶', 'Get a kitten now 🐱'], ['Only wear pink 💗', 'Only wear gold 💛'],
  ['Morning date 🌅', 'Midnight date 🌙'], ['Write a love letter 💌', 'Get a love letter 📬'], ['Eat ice cream every day 🍨', 'Eat pizza every day 🍕'],
];

// ---------- Never Have I Ever: 'a' = I have, 'b' = never ----------
export const NEVER_HAVE = [
  'stalked my partner online before we met 🕵️', 'pretended to like a gift 🎁', 'fallen asleep on a date 😴', 'cried at a cartoon 🥲',
  'sent a text to the wrong person 📲', 'laughed so hard I cried 😂', 'eaten food off the floor 🍪', 'lied about my age 🎂',
  'forgotten someone\'s name right after meeting them 🤔', 'sung karaoke in public 🎤', 'binge-watched a show in one day 📺', 'gone on a solo trip 🎒',
  'eaten a whole pizza alone 🍕', 'cheated in a board game 🎲', 'dyed my hair a wild colour 🌈', 'ridden a horse 🐴',
  'been on TV 📺', 'skipped a class to sleep 🛏️', 'gotten lost in my own city 🗺️', 'read my partner\'s chats 📱',
  'had a crush on a teacher 🍎', 'pretended to be sick to skip something 🤒', 'fallen in public 🤸', 'bought something just because it was on sale 🏷️',
  'cried in a movie theatre 🎬', 'walked into a glass door 🚪', 'danced in the rain 🌧️', 'kept a gift I was told to share 🍫',
  'forgotten an important date 📅', 'texted someone at 3 AM 🌙', 'ghosted someone 👻', 'won a competition 🏆',
  'cooked a full meal from scratch 🍲', 'regifted a present 🎀', 'been jealous of my partner\'s friend 😒', 'written a poem for someone ✍️',
];

// ---------- Dots and Boxes: a 4×4 grid of boxes ----------
// Lines 0–19 run across (row r, col c → r*4+c), lines 20–39 run down (row r, col c → 20 + r*5+c).
export const DOTS = 4;
export const DOTS_LINES = 2 * DOTS * (DOTS + 1);
export const dotsAcross = (r, c) => r * DOTS + c;
export const dotsDown = (r, c) => DOTS * (DOTS + 1) + r * (DOTS + 1) + c;
export const boxSides = b => {
  const r = Math.floor(b / DOTS), c = b % DOTS;
  return [dotsAcross(r, c), dotsAcross(r + 1, c), dotsDown(r, c), dotsDown(r, c + 1)];
};
// The boxes a line borders.
export function boxesOfLine(line) {
  const out = [];
  for (let b = 0; b < DOTS * DOTS; b++) if (boxSides(b).includes(line)) out.push(b);
  return out;
}
// Draw a line: close a box and you go again; the board full ends the game.
export function dotsMove(g, me, line) {
  const st = g.state || {};
  const lines = (st.lines || Array(DOTS_LINES).fill(0)).slice();
  const boxes = (st.boxes || Array(DOTS * DOTS).fill(0)).slice();
  if (lines[line]) return null;
  const seat = seatOf(g, me);
  lines[line] = seat;
  const closed = boxesOfLine(line).filter(b => !boxes[b] && boxSides(b).every(l => lines[l]));
  closed.forEach(b => { boxes[b] = seat; });
  const finished = boxes.every(Boolean);
  const mine = boxes.filter(b => b === seat).length;
  const theirs = boxes.filter(b => b && b !== seat).length;
  return {
    state: { ...st, lines, boxes, last: line, closed },
    turn: finished ? null : closed.length ? me : opponentOf(g, me),
    status: finished ? 'done' : 'active',
    winner: !finished || mine === theirs ? null : mine > theirs ? me : opponentOf(g, me),
  };
}
export function dotsScore(g) {
  const out = { [g.created_by]: 0, [g.opponent]: 0 };
  (g.state?.boxes || []).forEach(b => { if (b) out[userAtSeat(g, b)]++; });
  return out;
}

// ---------- Puzzle races ----------
// Each finisher sends their time in seconds ('gave' if they gave up); the database reveals both together.
export function raceTimes(g) {
  const r = (g.state?.rounds || [])[0] || {};
  const read = uid => (r[uid] === undefined ? null : r[uid] === 'gave' ? 'gave' : Number(r[uid]));
  return { [g.created_by]: read(g.created_by), [g.opponent]: read(g.opponent) };
}
// How a race result reads: "1:42".
export function raceText(kind, v) {
  if (v === null || v === undefined) return '';
  if (v === 'gave') return 'Gave up';
  return clock(v);
}

// ---------- where things stand ----------
// 'your-move' | 'their-move' | 'done'
export function gameStatus(g, me) {
  if (g.status === 'done') return 'done';
  if (GAMES[g.kind]?.turns) return g.turn === me ? 'your-move' : 'their-move';
  return (g.state?.picked || []).includes(me) ? 'their-move' : 'your-move';
}

// Wins for each of you and draws, across finished games that have a winner.
export function scoreboard(games, me) {
  const out = { me: 0, them: 0, draws: 0, played: 0 };
  for (const g of games) {
    if (g.status !== 'done' || !COMPETITIVE.includes(g.kind)) continue;
    if (g.state?.ended_by && !g.winner) continue; // a puzzle ended before anyone finished
    out.played++;
    if (!g.winner) out.draws++;
    else if (g.winner === me) out.me++;
    else out.them++;
  }
  return out;
}
