// Word Cascade — the screenshot scenes behind ?shot=start|play|end&seed=N.
// Each scene plays the real rules forward from a fresh round for a fixed
// number of moves, steered by a simple autopilot: take the longest word the
// board can spell. The same seed always gives the same frame, and every
// frame is a real game state.

import { WORDS } from './words.js';
import { findPlayableWord } from './grid.js';
import {
  SCREEN_OVER, SCREEN_PLAYING, SCREEN_TITLE,
  createGame, endRound, startRound, submitPath,
} from './state.js';

/** How many words the play scene banks before the frame is taken. */
const PLAY_WORDS = 4;
/** How many words the end scene banks before time runs out. */
const END_WORDS = 9;

/** One autopilot move: trace the longest playable word and play it. */
function autopilotMove(game) {
  const found = findPlayableWord(game.grid, WORDS);
  if (!found) return false;
  game.path = found.path;
  return submitPath(game);
}

/** Play up to `count` words with the autopilot. */
function playWords(game, count) {
  let played = 0;
  let guard = 0;
  while (played < count && guard < 40) {
    guard += 1;
    if (autopilotMove(game)) played += 1;
    else break;
  }
  return played;
}

/**
 * Set `game` to the named scene. Any name other than play or end is the
 * title scene: a fresh round, unplayed.
 */
export function stageShot(name, seed = 1) {
  const game = createGame(seed);
  startRound(game);
  if (name === 'play') {
    playWords(game, PLAY_WORDS);
    game.timeLeft = 58;
    game.screen = SCREEN_PLAYING;
    game.feedback = 'Cascade! Fresh letters rained in — keep the streak alive.';
    game.feedbackKind = 'good';
    return game;
  }
  if (name === 'end') {
    playWords(game, END_WORDS);
    game.timeLeft = 0;
    endRound(game);
    return game;
  }
  game.screen = SCREEN_TITLE;
  return game;
}

/** The screen a staged game belongs on, for main.js to honour. */
export function screenOf(game) {
  if (game.screen === SCREEN_OVER) return SCREEN_OVER;
  if (game.screen === SCREEN_PLAYING) return SCREEN_PLAYING;
  return SCREEN_TITLE;
}
