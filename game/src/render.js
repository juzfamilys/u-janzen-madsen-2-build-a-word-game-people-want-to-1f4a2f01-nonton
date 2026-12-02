// Word Market — paints the trading floor: the market tiles, the rack, the
// word tray with its live quote, the ledger, the ticker, and the two sheets
// (how to play, market close). All state comes from market.js; this file
// only turns it into DOM.

import { DAYS, LETTER_VALUES } from './config.js';
import {
  bestScore, chainActive, currentWord, netWorth, priceWord, rackValue,
} from './market.js';

const $ = (id) => document.getElementById(id);

function money(n) {
  return `$${n}`;
}

function trend(tile) {
  if (tile.price > tile.prev) return { arrow: '▲', cls: 'up' };
  if (tile.price < tile.prev) return { arrow: '▼', cls: 'down' };
  return { arrow: '–', cls: 'flat' };
}

/** Rebuild the ticker tape from the market: each tile twice, for the loop. */
export function renderTicker(state) {
  const track = $('ticker-track');
  const parts = state.market.map((tile) => {
    const t = trend(tile);
    return `<span class="${t.cls}">${tile.letter} ${money(tile.price)} ${t.arrow}</span>`;
  });
  const half = parts.join('');
  track.innerHTML = half + half;
}

export function renderScoreboard(state) {
  $('stat-day').textContent = `${Math.min(state.day, DAYS)} / ${DAYS}`;
  $('stat-cash').textContent = money(state.cash);
  $('stat-worth').textContent = money(netWorth(state));
  $('stat-best').textContent = money(Math.max(bestScore(), netWorth(state)));
}

export function renderMarket(state, onBuy) {
  const board = $('market');
  board.replaceChildren();
  state.market.forEach((tile, index) => {
    const t = trend(tile);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'tile';
    button.disabled = state.over || state.cash < tile.price || state.rack.length >= 12;
    button.setAttribute('aria-label', `Buy letter ${tile.letter} for ${money(tile.price)}`);
    button.innerHTML = `<span class="letter">${tile.letter}</span>`
      + `<span class="value">value ${LETTER_VALUES[tile.letter]}</span>`
      + `<span class="price">${money(tile.price)}</span>`
      + `<span class="trend ${t.cls}">${t.arrow}</span>`;
    button.addEventListener('click', () => onBuy(index));
    board.appendChild(button);
  });
}

export function renderRack(state, onToggle, onScrap) {
  const rack = $('rack');
  rack.replaceChildren();
  if (state.rack.length === 0) {
    const empty = document.createElement('span');
    empty.className = 'empty';
    empty.textContent = 'Empty — buy letters from the market.';
    rack.appendChild(empty);
    return;
  }
  state.rack.forEach((letter, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `rack-tile${state.word.includes(index) ? ' in-word' : ''}`;
    button.textContent = letter;
    button.setAttribute('aria-label', `Letter ${letter}${state.word.includes(index) ? ', in word' : ''}. Right-click to scrap.`);
    button.addEventListener('click', () => onToggle(index));
    button.addEventListener('contextmenu', (event) => {
      event.preventDefault();
      onScrap(index);
    });
    rack.appendChild(button);
  });
}

export function renderWord(state) {
  const word = currentWord(state);
  $('word-tray').textContent = word;
  const quote = $('quote');
  const sell = $('sell-btn');
  if (word.length === 0) {
    quote.textContent = '';
    quote.className = '';
    sell.disabled = true;
  } else {
    const priced = priceWord(state, word);
    if (priced.valid) {
      const bits = [`Worth ${money(priced.payout)}`];
      if (priced.chainMult > 1) bits.push('chain bonus ×' + priced.chainMult);
      if (priced.eventMult > 1) bits.push(`${state.event.name} ×${priced.eventMult}`);
      quote.textContent = bits.join(' · ');
      quote.className = 'good';
      sell.disabled = state.over;
    } else {
      quote.textContent = priced.reason;
      quote.className = 'bad';
      sell.disabled = true;
    }
  }
  const chain = $('chain-note');
  if (state.over) {
    chain.textContent = '';
  } else if (state.lastSold) {
    chain.textContent = state.word.length === 0
      ? `Chain: start your next word with “${state.lastSold.slice(-1)}” for ×1.5.`
      : (chainActive(state, word) ? 'Chain active — this word pays ×1.5!' : `Chain: start with “${state.lastSold.slice(-1)}” for ×1.5.`);
  } else {
    chain.textContent = '';
  }
}

export function renderSide(state) {
  $('event-name').textContent = state.event.name;
  $('event-note').textContent = state.event.note;
  const ledger = $('ledger');
  ledger.replaceChildren();
  if (state.ledger.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'empty';
    empty.textContent = 'No sales yet — sell your first word.';
    ledger.appendChild(empty);
    return;
  }
  for (const entry of state.ledger) {
    const item = document.createElement('li');
    item.innerHTML = `<span class="day">Day ${entry.day}</span><span class="word">${entry.word}</span><span class="pay">${money(entry.payout)}</span>`;
    ledger.appendChild(item);
  }
}

export function renderMessage(state) {
  const message = $('message');
  message.textContent = state.message;
  message.className = state.messageKind;
  $('status').textContent = state.message;
}

/** Paint every panel from the state. */
export function renderAll(state, handlers) {
  renderTicker(state);
  renderScoreboard(state);
  renderMarket(state, handlers.buy);
  renderRack(state, handlers.toggle, handlers.scrap);
  renderWord(state);
  renderSide(state);
  renderMessage(state);
  $('end-day-btn').disabled = state.over;
  $('clear-btn').disabled = state.word.length === 0;
  $('hint-btn').disabled = state.over || state.rack.length < 3;
}

/** The how-to-play sheet: rules, controls, and the twist, on screen. */
export function showHelp(onStart) {
  const overlay = $('overlay');
  overlay.hidden = false;
  overlay.innerHTML = `<div class="sheet" role="dialog" aria-label="How to play Word Market">
    <h2>Word Market</h2>
    <p class="subtitle">You are a word broker. Ten trading days, $100, and a market full of letters.</p>
    <h3>How to play</h3>
    <ol>
      <li><b>Buy letters</b> from the market — click a tile. Common letters are cheap; rare ones cost more.</li>
      <li><b>Spell a real word</b> from your rack — click rack letters in order, or type them. Words need at least 3 letters.</li>
      <li><b>Sell the word</b> — you are paid its letter values times a length bonus. The letters leave your rack.</li>
      <li><b>End the day</b> when you are done — prices drift and a new headline bends the market.</li>
      <li>After <b>day 10</b> the market closes. Your score is your final net worth: cash plus rack value.</li>
    </ol>
    <div class="twist"><b>The twist — the market moves.</b> Buying a letter pushes its price up; selling a word crashes its letters. A word that starts with the last letter of your previous sale pays a <b>×1.5 chain bonus</b>, and each day's headline — a vowel boom, a crash, a bull run — changes what a word is worth. Buy low, spell long, chain your words.</div>
    <h3>Controls</h3>
    <ul>
      <li>Mouse: click market tiles to buy, rack letters to spell, right-click a rack letter to scrap it for half price.</li>
      <li>Keyboard: type letters to spell, Enter to sell, Backspace to drop a letter, N to end the day, H for this sheet.</li>
    </ul>
    <button class="big-btn" type="button" id="start-btn">Open the market</button>
  </div>`;
  $('start-btn').addEventListener('click', () => {
    overlay.hidden = true;
    overlay.innerHTML = '';
    onStart();
  });
  $('start-btn').focus({ preventScroll: true });
}

/** The market-close sheet: final worth, best word, and the numbers. */
export function showOver(state, onAgain) {
  const overlay = $('overlay');
  const worth = netWorth(state);
  const best = Math.max(bestScore(), worth);
  const bestWord = state.bestWord
    ? `<p class="final-line">Best sale: <b>${state.bestWord.word}</b> for <b>$${state.bestWord.payout}</b></p>`
    : '<p class="final-line">No words sold — the market waits for no one.</p>';
  overlay.hidden = false;
  overlay.innerHTML = `<div class="sheet" role="dialog" aria-label="Market closed">
    <h2>Market closed</h2>
    <p class="subtitle">Ten days of trading are done. Here is what your words were worth.</p>
    <p class="final-worth">$${worth}</p>
    <p class="final-line">Final net worth · cash $${state.cash} + rack $${rackValue(state)}</p>
    <p class="final-line">Words sold: <b>${state.sales}</b> · earned <b>$${state.earned}</b> · spent <b>$${state.spent}</b></p>
    ${bestWord}
    <p class="final-line">Best net worth: <b>$${best}</b></p>
    <button class="big-btn" type="button" id="again-btn">Trade again</button>
  </div>`;
  $('again-btn').addEventListener('click', () => {
    overlay.hidden = true;
    overlay.innerHTML = '';
    onAgain();
  });
  $('again-btn').focus({ preventScroll: true });
}

export function hideOverlay() {
  const overlay = $('overlay');
  overlay.hidden = true;
  overlay.innerHTML = '';
}
