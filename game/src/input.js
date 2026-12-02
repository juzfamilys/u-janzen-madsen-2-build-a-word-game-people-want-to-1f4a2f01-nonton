// Word Market — keyboard input: type letters to spell from the rack, Enter
// to sell, Backspace to drop the last letter, N to end the day, H for help.
// Mouse input lives on the buttons render.js builds.

export const ACTION_SELL = 'sell';
export const ACTION_END_DAY = 'end-day';
export const ACTION_HELP = 'help';
export const ACTION_CLEAR = 'clear';

/**
 * Wire the keyboard. `handlers` gets: type(letter), backspace(), sell(),
 * endDay(), help(), clear(). Returns a function that removes the listener.
 */
export function createInput(handlers) {
  function onKey(event) {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key;
    if (/^[a-zA-Z]$/.test(key)) {
      handlers.type(key.toUpperCase());
      event.preventDefault();
      return;
    }
    if (key === 'Enter') {
      handlers.sell();
      event.preventDefault();
    } else if (key === 'Backspace') {
      handlers.backspace();
      event.preventDefault();
    } else if (key === 'n' || key === 'N') {
      handlers.endDay();
    } else if (key === 'h' || key === 'H') {
      handlers.help();
    } else if (key === 'Escape') {
      handlers.clear();
    }
  }
  window.addEventListener('keydown', onKey);
  return () => window.removeEventListener('keydown', onKey);
}
