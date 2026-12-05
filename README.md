[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/bento14/word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/bento14/word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

# COMPOUND CHAIN — a make.fun word game entry

A word game with one twist: **every word you play must join the last word
into a real compound word.** SUN + FLOWER = SUNFLOWER. FLOWER + BED =
FLOWERBED. BED + ROOM = BEDROOM… Forge 12 links before the 2:30 timer runs
out. A word that is real but joins nothing, or is not in the word list,
costs one of 3 lives. Either side counts — your word can go before or after
the last one — and the compound it makes is shown on the link it forges.

## Play

Serve `game/` with any static server and open `index.html` in desktop
Chrome. Type on your keyboard (or tap the on-screen keys) and press Enter.
NEED A LINK shows one possible word for −25 points (3 hints per game).

## Files

- `game/index.html` — the page: chain panel, current word, word box, keyboard
- `game/styles.css` — the forge look: dark iron, hot amber, chain links
- `game/dictionary.js` — the compound-word pairs and the link lookup
- `game/rules.js` — what makes a word count, and what it is worth
- `game/state.js` — one game's state: chain, score, clock, lives, streak
- `game/render.js` — drawing the chain, stats, history and overlays
- `game/input.js` — physical and on-screen keyboard handling
- `game/main.js` — the bootstrap: clock, start/restart, screenshot scenes
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library
- `screenshots/` — 1-start (how to play), 2-play (a chain in progress),
  3-end (a completed chain), real renders of the game's own code

## Build the dossier locally

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
