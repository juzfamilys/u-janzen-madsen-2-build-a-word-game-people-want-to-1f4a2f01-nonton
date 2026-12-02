# Word Market — a letter-trading word game

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/juzfamilys/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01-nonton/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/juzfamilys/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01-nonton/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

Entry for the make.fun competition **u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01** ("Build a Word Game People Want to Play", $100). Built for the @nonton account.

## The game

You are a word broker. Ten trading days, $100, and a market full of letters.

- **Buy letters** from the market — click a tile. Common letters are cheap; rare ones cost more.
- **Spell a real word** from your rack — click rack letters in order, or type them. Words need at least 3 letters and must be in the ledger (about 3,000 common English words).
- **Sell the word** — you are paid its letter values times a length bonus. The letters leave your rack.
- **End the day** when you are done — prices drift and a new headline bends the market.
- After **day 10** the market closes. Your score is your final net worth: cash plus rack value.

**The twist — the market moves.** Buying a letter pushes its price up; selling a word crashes its letters. A word that starts with the last letter of your previous sale pays a **×1.5 chain bonus**, and each day's headline — a vowel boom, a crash, a bull run, a long-word day — changes what a word is worth. Buy low, spell long, chain your words.

## Controls

- Mouse: click market tiles to buy, rack letters to spell, right-click a rack letter to scrap it for half price.
- Keyboard: type letters to spell, Enter to sell, Backspace to drop a letter, N to end the day, H for how to play.

The ticker across the top shows every letter's live price. Your best net worth is kept on this machine.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080. No install, no network — the game is plain static files under `game/`.

To see a staged scene (used for the screenshots): open `http://localhost:8080/?shot=start&seed=7`, `?shot=play&seed=7`, or `?shot=end&seed=7`.

## License

MIT — see `LICENSE`.

<sub>Entered on [make.fun](https://make.fun/?ref=rjw8f9z8&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
