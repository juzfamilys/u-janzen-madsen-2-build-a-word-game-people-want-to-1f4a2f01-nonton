// Word Market — boot and the one loop: the state lives in market.js, the
// screen in render.js, and this file wires them together. The game has three
// screens: title (the how-to-play sheet), play, and market close.
//
// ?seed=N fixes the market's luck. ?shot=start|play|end (with &seed=N)
// stages that scene instead of running the loop, paints it, and sets
// window.__shotReady for a screenshot.

import { DAYS } from './config.js';
import { createMarket, bestRackWord, buyLetter, currentWord, endDay, scrapLetter, sellWord, toggleWordLetter } from './market.js';
import { createInput } from './input.js';
import { hideOverlay, renderAll, showHelp, showOver } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

let state = createMarket(seed);
let screen = 'title';

const handlers = {
  buy(index) {
    if (screen !== 'play' || state.over) return;
    buyLetter(state, index);
    renderAll(state, handlers);
  },
  toggle(index) {
    if (screen !== 'play' || state.over) return;
    toggleWordLetter(state, index);
    renderAll(state, handlers);
  },
  scrap(index) {
    if (screen !== 'play' || state.over) return;
    scrapLetter(state, index);
    renderAll(state, handlers);
  },
};

function typeLetter(letter) {
  if (screen !== 'play' || state.over) return;
  // Type the first rack letter of that kind not already in the word.
  for (let i = 0; i < state.rack.length; i += 1) {
    if (state.rack[i] === letter && !state.word.includes(i)) {
      toggleWordLetter(state, i);
      renderAll(state, handlers);
      return;
    }
  }
}

function backspace() {
  if (screen !== 'play' || state.over) return;
  if (state.word.length > 0) {
    state.word.pop();
    renderAll(state, handlers);
  }
}

function sell() {
  if (screen !== 'play' || state.over) return;
  if (sellWord(state)) {
    renderAll(state, handlers);
    if (state.word.length === 0 && state.messageKind === 'good') {
      /* a sale landed; the tray is empty and the ledger grew */
    }
  } else {
    renderAll(state, handlers);
  }
}

function endDayNow() {
  if (screen !== 'play' || state.over) return;
  endDay(state);
  renderAll(state, handlers);
  if (state.over) {
    screen = 'over';
    showOver(state, restart);
  }
}

function restart() {
  state = createMarket(Math.floor(Math.random() * 4294967296));
  screen = 'play';
  hideOverlay();
  renderAll(state, handlers);
}

function openHelp() {
  if (screen === 'title') return;
  showHelp(() => {
    renderAll(state, handlers);
  });
}

createInput({
  type: typeLetter,
  backspace,
  sell,
  endDay: endDayNow,
  help: openHelp,
  clear() {
    if (screen === 'play' && !state.over) {
      state.word = [];
      renderAll(state, handlers);
    }
  },
});

document.getElementById('sell-btn').addEventListener('click', sell);
document.getElementById('clear-btn').addEventListener('click', () => {
  state.word = [];
  renderAll(state, handlers);
});
document.getElementById('hint-btn').addEventListener('click', () => {
  const hint = bestRackWord(state);
  state.message = hint
    ? `Hint: your rack can spell ${hint.word} for $${hint.payout}.`
    : 'Hint: no word in your rack yet — buy more letters.';
  state.messageKind = 'good';
  renderAll(state, handlers);
});
document.getElementById('end-day-btn').addEventListener('click', endDayNow);
document.getElementById('help-btn').addEventListener('click', openHelp);

if (shot) {
  // A screenshot scene: stage it from the real rules, paint once, signal ready.
  const staged = stageShot(shot, seed);
  state = staged.state;
  screen = staged.screen;
  renderAll(state, handlers);
  if (staged.screen === 'title') {
    showHelp(() => {
      screen = 'play';
      renderAll(state, handlers);
    });
  } else if (staged.screen === 'over') {
    showOver(state, restart);
  }
  window.__shotReady = true;
} else {
  renderAll(state, handlers);
  showHelp(() => {
    screen = 'play';
    renderAll(state, handlers);
  });
}
