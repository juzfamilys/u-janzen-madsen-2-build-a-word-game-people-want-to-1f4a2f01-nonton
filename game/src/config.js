// Word Market — configuration: the numbers that make the market tick.
// One trading game lasts DAYS days. The player starts with START_CASH and a
// market of MARKET_SIZE letter tiles; each tile's price is its letter value
// times PRICE_PER_POINT plus a little noise, and drifts as the game goes on.

export const DAYS = 10;
export const START_CASH = 100;
export const MARKET_SIZE = 12;
export const RACK_MAX = 12;
export const MIN_WORD = 3;
export const PRICE_PER_POINT = 3;
export const PRICE_NOISE = 2;
export const BUY_MARKUP = 0.15;
export const SOLD_CRASH = 0.2;
export const DAILY_DRIFT = 0.1;
export const SCRAP_REFUND = 0.5;
export const LENGTH_BONUS = 0.25;
export const CHAIN_MULTIPLIER = 1.5;
export const PAYOUT_PER_POINT = 4;

// Scrabble-style letter values: common letters are cheap, rare ones pay.
export const LETTER_VALUES = {
  A: 1, E: 1, I: 1, O: 1, U: 1, L: 1, N: 1, S: 1, T: 1, R: 1,
  D: 2, G: 2,
  B: 3, C: 3, M: 3, P: 3,
  F: 4, H: 4, V: 4, W: 4, Y: 4,
  K: 5,
  J: 8, X: 8,
  Q: 10, Z: 10,
};

// Letter frequency weights for stocking the market: vowels and common
// consonants show up more often, so the market usually has something to say.
export const LETTER_WEIGHTS = {
  A: 9, B: 2, C: 3, D: 4, E: 12, F: 2, G: 3, H: 2, I: 9, J: 1, K: 1,
  L: 4, M: 2, N: 6, O: 8, P: 2, Q: 1, R: 6, S: 4, T: 6, U: 4, V: 2,
  W: 2, X: 1, Y: 2, Z: 1,
};

// One market event per day from day 2 on: a headline that bends the rules
// for that day only. Each has a short name, a line for the ticker, and the
// multiplier it applies to a sale (or to prices, where noted).
export const EVENTS = [
  {
    id: 'vowel-boom',
    name: 'Vowel Boom',
    line: 'VOWELS PAY DOUBLE TODAY',
    applies: (word) => (/[AEIOU]/.test(word) ? 2 : 1),
    note: 'Every vowel in a sold word pays double.',
  },
  {
    id: 'q-fever',
    name: 'Q Fever',
    line: 'Q, J, X, Z ARE HOT',
    applies: (word) => (/[QJXZ]/.test(word) ? 2 : 1),
    note: 'Words holding Q, J, X or Z pay double.',
  },
  {
    id: 'long-word-day',
    name: 'Long-Word Day',
    line: 'LONG WORDS PAY TRIPLE BONUS',
    applies: (word) => (word.length >= 6 ? 2 : 1),
    note: 'Words of 6 letters or more pay double.',
  },
  {
    id: 'crash',
    name: 'Market Crash',
    line: 'PRICES CRASH 30%',
    priceScale: 0.7,
    applies: () => 1,
    note: 'Letter prices fall 30% — a buying day.',
  },
  {
    id: 'bull-run',
    name: 'Bull Run',
    line: 'PRICES UP 25%',
    priceScale: 1.25,
    applies: () => 1,
    note: 'Letter prices rise 25% — sell while it lasts.',
  },
  {
    id: 'chain-day',
    name: 'Chain Day',
    line: 'CHAIN BONUS DOUBLES',
    applies: () => 1,
    chainScale: 2,
    note: 'The chain bonus pays double today.',
  },
];

export const BEST_KEY = 'word-market-best-v1';
