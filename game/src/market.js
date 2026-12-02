// Word Market — the trading floor itself: the market board, the player's
// rack and cash, the ledger of sales, and the rules that price a word.
// Pure logic, no DOM: render.js draws whatever this returns, and shots.js
// drives it with scripted trades for the screenshots.

import {
  BEST_KEY, BUY_MARKUP, CHAIN_MULTIPLIER, DAILY_DRIFT, DAYS, EVENTS,
  LENGTH_BONUS, LETTER_VALUES, LETTER_WEIGHTS, MARKET_SIZE, MIN_WORD,
  PAYOUT_PER_POINT, PRICE_NOISE, PRICE_PER_POINT, RACK_MAX, SCRAP_REFUND,
  SOLD_CRASH, START_CASH,
} from './config.js';
import { createRandom } from './random.js';
import { WORDS, isWord } from './words.js';

export const EVENT_NONE = { id: 'none', name: 'Quiet Day', line: 'NO HEADLINES TODAY', applies: () => 1, note: 'No event — plain trading.' };

/** A fresh market tile: one letter with a price near its letter value. No
 * letter appears more than twice on the board, so the market always has
 * something to say instead of a wall of E's. */
function stockTile(random, market) {
  const counts = {};
  for (const tile of market) counts[tile.letter] = (counts[tile.letter] ?? 0) + 1;
  let letter = random.weighted(LETTER_WEIGHTS);
  for (let tries = 0; tries < 20 && (counts[letter] ?? 0) >= 2; tries += 1) {
    letter = random.weighted(LETTER_WEIGHTS);
  }
  const value = LETTER_VALUES[letter];
  const price = Math.max(1, Math.round(value * PRICE_PER_POINT + random.int(-PRICE_NOISE, PRICE_NOISE)));
  return { letter, price, prev: price };
}

function driftPrice(price, random, scale = 1) {
  const change = 1 + (random.next() * 2 - 1) * DAILY_DRIFT;
  return Math.max(1, Math.round(price * change * scale));
}

export function createMarket(seed) {
  const random = createRandom(seed);
  const state = {
    seed,
    day: 1,
    cash: START_CASH,
    rack: [],
    word: [],
    market: [],
    ledger: [],
    event: EVENT_NONE,
    lastSold: null,
    bestWord: null,
    over: false,
    message: '',
    messageKind: '',
    sales: 0,
    earned: 0,
    spent: 0,
  };
  for (let i = 0; i < MARKET_SIZE; i += 1) state.market.push(stockTile(random, state.market));
  return state;
}

/** What the player's rack is worth if sold at today's prices. */
export function rackValue(state) {
  let total = 0;
  for (const letter of state.rack) {
    const tile = state.market.find((t) => t.letter === letter);
    total += tile ? tile.price : LETTER_VALUES[letter] * PRICE_PER_POINT;
  }
  return total;
}

export function netWorth(state) {
  return state.cash + rackValue(state);
}

export function bestScore() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

export function saveBest(score) {
  try {
    if (score > bestScore()) window.localStorage.setItem(BEST_KEY, String(score));
  } catch {
    /* private mode: the game still plays, the best is just not kept */
  }
}

/** The chain: a word starting with the last letter of the previous sale pays extra. */
export function chainActive(state, word) {
  return Boolean(state.lastSold) && word.length > 0 && word[0] === state.lastSold.slice(-1);
}

/** Price a word before it is sold: base points, length bonus, event, chain. */
export function priceWord(state, word) {
  if (!word || word.length < MIN_WORD) return { valid: false, payout: 0, reason: word.length === 0 ? '' : `Words need at least ${MIN_WORD} letters.` };
  if (!isWord(word)) return { valid: false, payout: 0, reason: `"${word}" is not in the ledger.` };
  let points = 0;
  for (const letter of word) points += LETTER_VALUES[letter];
  const lengthBonus = 1 + LENGTH_BONUS * (word.length - MIN_WORD);
  const eventMult = state.event.applies(word);
  const chainMult = chainActive(state, word) ? CHAIN_MULTIPLIER * (state.event.chainScale ?? 1) : 1;
  const payout = Math.round(points * PAYOUT_PER_POINT * lengthBonus * eventMult * chainMult);
  return { valid: true, payout, points, lengthBonus, eventMult, chainMult };
}

/** Buy the letter on market tile `index` into the rack. */
export function buyLetter(state, index) {
  const tile = state.market[index];
  if (!tile) return false;
  if (state.rack.length >= RACK_MAX) {
    state.message = `Rack is full (${RACK_MAX} letters) — sell or scrap first.`;
    state.messageKind = 'bad';
    return false;
  }
  if (state.cash < tile.price) {
    state.message = `Not enough cash for ${tile.letter} ($${tile.price}).`;
    state.messageKind = 'bad';
    return false;
  }
  state.cash -= tile.price;
  state.spent += tile.price;
  state.rack.push(tile.letter);
  tile.prev = tile.price;
  tile.price = Math.max(1, Math.round(tile.price * (1 + BUY_MARKUP)));
  state.message = `Bought ${tile.letter} for $${tile.prev}.`;
  state.messageKind = 'good';
  return true;
}

/** Scrap a rack letter for half its current market price. */
export function scrapLetter(state, rackIndex) {
  const letter = state.rack[rackIndex];
  if (!letter) return false;
  const tile = state.market.find((t) => t.letter === letter);
  const refund = Math.max(1, Math.round((tile ? tile.price : LETTER_VALUES[letter] * PRICE_PER_POINT) * SCRAP_REFUND));
  state.rack.splice(rackIndex, 1);
  state.word = state.word.filter((w) => w !== rackIndex).map((w) => (w > rackIndex ? w - 1 : w));
  state.cash += refund;
  state.message = `Scrapped ${letter} for $${refund}.`;
  state.messageKind = 'good';
  return true;
}

/** Move a rack letter into (or out of) the word being built. */
export function toggleWordLetter(state, rackIndex) {
  const at = state.word.indexOf(rackIndex);
  if (at === -1) state.word.push(rackIndex);
  else state.word.splice(at, 1);
}

export function currentWord(state) {
  return state.word.map((i) => state.rack[i]).join('');
}

/** Sell the word on the tray: pay out, consume its letters, crash their prices. */
export function sellWord(state) {
  const word = currentWord(state);
  const quote = priceWord(state, word);
  if (!quote.valid) {
    state.message = quote.reason || 'Pick letters to build a word first.';
    state.messageKind = 'bad';
    return false;
  }
  const random = createRandom(state.seed + state.day * 7919 + state.sales * 131);
  state.cash += quote.payout;
  state.earned += quote.payout;
  state.sales += 1;
  // The letters leave the rack; their market prices crash, the rest drift.
  const sold = new Set(word.split(''));
  state.rack = state.rack.filter((_, i) => !state.word.includes(i));
  state.word = [];
  for (const tile of state.market) {
    tile.prev = tile.price;
    tile.price = sold.has(tile.letter)
      ? Math.max(1, Math.round(tile.price * (1 - SOLD_CRASH)))
      : driftPrice(tile.price, random);
  }
  if (!state.bestWord || quote.payout > state.bestWord.payout) {
    state.bestWord = { word, payout: quote.payout };
  }
  state.lastSold = word;
  const chainNote = quote.chainMult > 1 ? ' Chain bonus!' : '';
  const eventNote = quote.eventMult > 1 ? ` ${state.event.name}!` : '';
  state.message = `Sold ${word} for $${quote.payout}.${chainNote}${eventNote}`;
  state.messageKind = 'good';
  state.ledger.unshift({ day: state.day, word, payout: quote.payout });
  return true;
}

/** Close the day: fresh prices, a new headline, and day 10 ends the game. */
export function endDay(state) {
  if (state.over) return;
  const random = createRandom(state.seed + state.day * 104729);
  state.day += 1;
  if (state.day > DAYS) {
    state.over = true;
    saveBest(netWorth(state));
    state.message = `Market closed. Final net worth $${netWorth(state)}.`;
    state.messageKind = 'good';
    return;
  }
  state.event = random.pick(EVENTS);
  for (const tile of state.market) {
    tile.prev = tile.price;
    tile.price = driftPrice(tile.price, random, state.event.priceScale ?? 1);
  }
  state.message = `Day ${state.day}: ${state.event.name} — ${state.event.note}`;
  state.messageKind = 'good';
}

/** The best word the player could spell from the rack right now (for hints). */
export function bestRackWord(state) {
  const counts = {};
  for (const letter of state.rack) counts[letter] = (counts[letter] ?? 0) + 1;
  let best = null;
  for (const word of WORDS) {
    if (word.length < MIN_WORD || word.length > state.rack.length) continue;
    const need = {};
    let ok = true;
    for (const letter of word) {
      need[letter] = (need[letter] ?? 0) + 1;
      if (need[letter] > (counts[letter] ?? 0)) { ok = false; break; }
    }
    if (!ok) continue;
    const quote = priceWord(state, word);
    if (quote.valid && (!best || quote.payout > best.payout)) best = { word, payout: quote.payout };
  }
  return best;
}
