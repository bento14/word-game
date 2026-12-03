// Word Cascade — the rules, as pure functions: what makes a traced word
// legal, and what it is worth. Kept free of the DOM so the game loop, the
// screenshot autopilot and a quick node test can all use the same referee.

import { WORD_SET } from './words.js';
import { cellsOfPath, findPlayableWord, wordOfPath } from './grid.js';
import { letterPoints } from './letters.js';

/** A word must be at least this long to count. */
export const MIN_WORD_LENGTH = 3;
/** A word of this length or more earns the length bonus. */
export const LONG_WORD_LENGTH = 5;
/** The bonus a long word earns. */
export const LONG_WORD_BONUS = 5;
/** A word of this length or more earns the big bonus instead. */
export const BIG_WORD_LENGTH = 7;
/** The bonus a big word earns. */
export const BIG_WORD_BONUS = 20;
/** The streak window: words played this close together build the streak. */
export const STREAK_WINDOW_SECONDS = 8;
/** The streak multiplier caps here. */
export const STREAK_MAX = 5;
/** A hint costs this many points. */
export const HINT_COST = 15;
/** A shuffle costs this many points. */
export const SHUFFLE_COST = 10;
/** Hint button cooldown, in seconds. */
export const HINT_COOLDOWN_SECONDS = 10;

/**
 * Check a traced word. Returns { ok: true, word } or { ok: false, reason }
 * with a message the player can act on.
 */
export function validateWord(word) {
  const clean = word.toUpperCase();
  if (clean.length < MIN_WORD_LENGTH) {
    return { ok: false, reason: `Too short — words need at least ${MIN_WORD_LENGTH} letters.` };
  }
  if (!WORD_SET.has(clean)) {
    return { ok: false, reason: `${clean} is not in the word list.` };
  }
  return { ok: true, word: clean };
}

/**
 * Score a legal word. `cells` are the traced tiles (gold tiles pay double
 * letter points); `streak` is the current streak multiplier (1 when the
 * streak just started). Returns the points and the breakdown the game
 * shows to the player.
 */
export function scoreWord(word, cells, streak) {
  const letterSum = cells.reduce(
    (sum, cell) => sum + letterPoints(cell.letter) * (cell.gold ? 2 : 1),
    0,
  );
  const goldCount = cells.filter((cell) => cell.gold).length;
  const lengthBonus = word.length >= BIG_WORD_LENGTH
    ? BIG_WORD_BONUS
    : word.length >= LONG_WORD_LENGTH
      ? LONG_WORD_BONUS
      : 0;
  const base = letterSum + lengthBonus;
  const total = base * streak;
  return { total, letterSum, goldCount, lengthBonus, streak, base };
}

/**
 * The longest word the board can spell right now, for the hint button.
 * Returns { word, path } or null.
 */
export function hintFor(grid, words) {
  return findPlayableWord(grid, words);
}

/** The word a path spells, and whether the list accepts it. */
export function wordAndCheck(grid, path) {
  const word = wordOfPath(grid, path);
  const checked = validateWord(word);
  return { word, checked, cells: cellsOfPath(grid, path) };
}
