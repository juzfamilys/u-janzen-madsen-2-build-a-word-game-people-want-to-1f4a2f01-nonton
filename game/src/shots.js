// Word Market — the screenshot scenes behind ?shot=start|play|end. Each one
// plays the real rules forward from a fresh market for a fixed seed, so the
// frame is what a short game really looks like and the same seed always
// gives the same frame. The start scene shows the how-to-play sheet, the
// play scene shows a word being sold and another being built, and the end
// scene plays all ten days out to the market close.

import { BUY_MARKUP } from './config.js';
import { WORDS } from './words.js';
import {
  buyLetter, createMarket, currentWord, endDay, priceWord, sellWord,
  toggleWordLetter,
} from './market.js';

/** What buying `word` would cost from today's market, with the buy markup. */
function buyCost(state, word) {
  const prices = new Map(state.market.map((tile) => [tile.letter, tile.price]));
  let total = 0;
  for (const letter of word) {
    const price = prices.get(letter);
    if (price === undefined) return Infinity;
    total += price;
    prices.set(letter, Math.max(1, Math.round(price * (1 + BUY_MARKUP))));
  }
  return total;
}

/** The best-paying word the market can supply right now that the player can afford.
 * Words in `avoid` are skipped when another word pays, so the autopilot does
 * not sell the same word over and over. */
function bestMarketWord(state, avoid = new Set()) {
  const letters = new Set(state.market.map((tile) => tile.letter));
  for (const skipped of [true, false]) {
    let best = null;
    let bestPayout = 0;
    for (const word of WORDS) {
      if (word.length < 3 || word.length > 8) continue;
      if (skipped && avoid.has(word)) continue;
      let suppliable = true;
      for (const letter of word) {
        if (!letters.has(letter)) { suppliable = false; break; }
      }
      if (!suppliable) continue;
      if (buyCost(state, word) > state.cash) continue;
      const quote = priceWord(state, word);
      if (quote.valid && quote.payout > bestPayout) { best = word; bestPayout = quote.payout; }
    }
    if (best) return best;
  }
  return null;
}

/** Buy every letter of `word` from the market, in order. */
function buyWord(state, word) {
  for (const letter of word) {
    const index = state.market.findIndex((tile) => tile.letter === letter);
    if (index === -1 || !buyLetter(state, index)) return false;
  }
  return true;
}

/** Spell `word` from the rack into the tray. */
function spellWord(state, word) {
  for (const letter of word) {
    for (let i = 0; i < state.rack.length; i += 1) {
      if (state.rack[i] === letter && !state.word.includes(i)) {
        toggleWordLetter(state, i);
        break;
      }
    }
  }
  return currentWord(state) === word;
}

/** One full trading day for the autopilot: sell up to 3 words, then close.
 * `recent` holds the words sold lately, so the day varies its vocabulary. */
function autopilotDay(state, recent) {
  for (let n = 0; n < 3; n += 1) {
    const word = bestMarketWord(state, new Set(recent));
    if (!word) break;
    if (!buyWord(state, word)) break;
    if (!spellWord(state, word)) break;
    if (!sellWord(state)) break;
    recent.push(word);
    if (recent.length > 5) recent.shift();
  }
  endDay(state);
}

/**
 * Set the state to the named scene (start, play or end; any other name is
 * start) and return the screen to draw over it.
 */
export function stageShot(name, seed) {
  const state = createMarket(seed);
  if (name !== 'play' && name !== 'end') {
    return { state, screen: 'title' };
  }
  if (name === 'play') {
    // Sell one word for real, so the ledger has a sale, then stage a second
    // word in the tray so the frame shows a live quote and a chain hint.
    const first = bestMarketWord(state);
    if (first) {
      buyWord(state, first);
      spellWord(state, first);
      sellWord(state);
    }
    const second = bestMarketWord(state, new Set(first ? [first] : []));
    if (second) {
      buyWord(state, second);
      spellWord(state, second);
    }
    return { state, screen: 'play' };
  }
  // End: play every day out with the autopilot, to the market close.
  const recent = [];
  for (let day = 0; day < 10 && !state.over; day += 1) autopilotDay(state, recent);
  return { state, screen: state.over ? 'over' : 'play' };
}
