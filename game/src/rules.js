// Letterchain — the rules, as pure functions: what makes a word legal, and
// what it is worth. Kept free of the DOM so the game loop, the screenshot
// autopilot and a quick node test can all use the same referee.

import { WORD_SET } from './words.js';
import { letterPoints, letterCounts } from './letters.js';

export { WORD_SET };

/** A word must be at least this long to count. */
export const MIN_WORD_LENGTH = 3;
/** A rack holds this many tiles. */
export const RACK_SIZE = 7;
/** A full rack used in one word earns this bonus on top of its letters. */
export const FULL_RACK_BONUS = 15;
/** A word of this length or more earns the length bonus. */
export const LONG_WORD_LENGTH = 5;
/** The bonus a long word earns. */
export const LONG_WORD_BONUS = 5;
/** Each word after the first in an unbroken chain adds this per step. */
export const COMBO_STEP = 3;
/** Skipping to a new starting letter costs this many points. */
export const SKIP_COST = 10;
/** Drawing a fresh rack costs this many points. */
export const REDRAW_COST = 5;

/**
 * Check a candidate word against the chain. Returns { ok: true } or
 * { ok: false, reason } with a message the player can act on.
 * `requiredLetter` is the letter the word must start with; `rack` is the
 * player's current tiles.
 */
export function validateWord(rawWord, requiredLetter, rack) {
  const word = rawWord.toUpperCase();
  if (word.length < MIN_WORD_LENGTH) {
    return { ok: false, reason: `Too short — words need at least ${MIN_WORD_LENGTH} letters.` };
  }
  if (word[0] !== requiredLetter) {
    return { ok: false, reason: `The chain needs a word starting with ${requiredLetter}.` };
  }
  const rackCounts = letterCounts(rack);
  for (const letter of word) {
    if ((rackCounts[letter] ?? 0) <= 0) {
      return { ok: false, reason: `${letter} is not on your rack.` };
    }
    rackCounts[letter] -= 1;
  }
  if (!WORD_SET.has(word)) {
    return { ok: false, reason: `${word} is not in the word list.` };
  }
  return { ok: true, word };
}

/**
 * Score a legal word. `combo` is how many words the chain already holds in a
 * row (0 for the first word after the seed). Returns the points and the
 * breakdown shown to the player.
 */
export function scoreWord(word, combo) {
  const letters = [...word];
  const letterSum = letters.reduce((sum, letter) => sum + letterPoints(letter), 0);
  const lengthBonus = word.length >= RACK_SIZE
    ? FULL_RACK_BONUS + LONG_WORD_BONUS
    : word.length >= LONG_WORD_LENGTH
      ? LONG_WORD_BONUS
      : 0;
  const comboBonus = combo * COMBO_STEP;
  const total = letterSum + lengthBonus + comboBonus;
  return { total, letterSum, lengthBonus, comboBonus };
}

/**
 * The tiles left on the rack after playing `word`, in rack order with the
 * used tiles removed (one occurrence per letter played).
 */
export function rackAfterWord(rack, word) {
  const remaining = [...rack];
  for (const letter of word) {
    const index = remaining.indexOf(letter);
    if (index !== -1) remaining.splice(index, 1);
  }
  return remaining;
}

/** Every legal word the rack can spell under the chain rule, longest first. */
export function findPlayableWords(requiredLetter, rack, words) {
  const rackCounts = letterCounts(rack);
  const playable = [];
  for (const raw of words) {
    const word = raw.toUpperCase();
    if (word.length < MIN_WORD_LENGTH || word[0] !== requiredLetter) continue;
    const counts = { ...rackCounts };
    let fits = true;
    for (const letter of word) {
      if ((counts[letter] ?? 0) <= 0) { fits = false; break; }
      counts[letter] -= 1;
    }
    if (fits) playable.push(word);
  }
  playable.sort((a, b) => b.length - a.length || a.localeCompare(b));
  return playable;
}
