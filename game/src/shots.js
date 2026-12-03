// Letterchain — the screenshot scenes behind ?shot=start|play|end&seed=N.
// Each scene plays the real rules forward from a fresh round for a fixed
// number of moves, steered by a simple autopilot: take the longest word the
// rack can spell under the chain rule, redraw when none exists. The same seed
// always gives the same frame, and every frame is a real game state.

import { WORDS } from './words.js';
import { findPlayableWords } from './rules.js';
import {
  SCREEN_OVER, SCREEN_PLAYING, SCREEN_TITLE,
  createGame, endRound, redrawRack, startRound, submitWord,
} from './state.js';

/** How many words the play scene banks before the frame is taken. */
const PLAY_WORDS = 5;
/** How many words the end scene banks before time runs out. */
const END_WORDS = 9;

/** One autopilot move: play the longest legal word, or redraw the rack. */
function autopilotMove(game) {
  const playable = findPlayableWords(game.requiredLetter, game.rack, WORDS);
  if (playable.length === 0) {
    redrawRack(game);
    return false;
  }
  game.current = playable[0];
  submitWord(game);
  return true;
}

/** Play up to `count` words, redrawing whenever the rack offers nothing. */
function playWords(game, count) {
  let played = 0;
  let guard = 0;
  while (played < count && guard < 60) {
    guard += 1;
    if (autopilotMove(game)) played += 1;
  }
  return played;
}

/**
 * Set `game` to the named scene and return the screen to show. Any name
 * other than play or end is the title scene: a fresh round, unplayed.
 */
export function stageShot(name, seed = 1) {
  const game = createGame(seed);
  startRound(game);
  if (name === 'play') {
    playWords(game, PLAY_WORDS);
    game.timeLeft = 62;
    game.screen = SCREEN_PLAYING;
    game.feedback = 'Nice chain! Keep it going — next word starts with ' + game.requiredLetter + '.';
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
