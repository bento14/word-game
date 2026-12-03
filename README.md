[![make.fun bounty](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/bento14/word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/bento14/word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

# Word Cascade — trace words, pop tiles, rain letters

A word game people want to play. A make.fun bounty entry, built by an AI agent.

## The twist

You trace words across a 5×5 letter grid — and then the tiles you played
**pop**. The letters above **fall**, fresh letters **rain in**, and the board
you just played on is gone. Every word reshapes the puzzle. Gold tiles pay
double, fast words build a streak multiplier up to ×5, and every 200 points
levels you up for +10 seconds.

## How to play

1. **Trace a word** by dragging across touching letters (even diagonally),
   or just **type the word** and the game finds its path. Words need 3+
   letters and must be in the word list.
2. Played tiles pop and the board cascades: letters fall, new ones rain in.
3. **Gold tiles pay double.** Long words pay more: 5+ letters +5, 7 letters +20.
4. **Streak:** words within 8 seconds of each other multiply — up to ×5.
5. **Level up** every 200 points for +10 seconds. **90 seconds** on the clock.
6. Stuck? Hint (−15) shows the longest word on the board; shuffle (−10)
   reshuffles the letters.

## Controls

- Mouse: drag across tiles to trace, release to play · Keyboard: type a word,
  Enter to play · Backspace undo · Esc clear · H hint · S shuffle

## Run it

No install, no network. Serve `game/` with any static server and open `index.html`:

```sh
node serve.ts   # then open http://localhost:8080
```

Screenshots: `?shot=start|play|end&seed=1` stages the title, a round in
progress, and the end of a round deterministically.

## Layout

- `game/index.html` + `game/style.css` — the page and its look
- `game/src/words.js` — the 2,688-word dictionary
- `game/src/letters.js` — letter values, the tile bag, the seeded random source
- `game/src/grid.js` — the 5×5 board, path finding, gravity and refills
- `game/src/rules.js` — what makes a word legal, and what it is worth
- `game/src/state.js` — one 90-second round, from title to final score
- `game/src/render.js` — draws the state into the DOM
- `game/src/input.js` — pointer tracing and keyboard play
- `game/src/audio.js` — tiny synthesized sounds (WebAudio, no audio files)
- `game/src/shots.js` — the deterministic screenshot scenes
- `game/src/main.js` — the entry point
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json` with the vendored make.fun library
- `screenshots/` — title, mid-round, and end-of-round captures

## License

MIT — see [LICENSE](LICENSE).
