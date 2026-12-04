// The rules of Last-Letter Bridge, as pure functions: what makes a word count
// and what it is worth. Nothing here touches the page, so the rules can be
// tested on their own: a word is valid only when it is in the word list, long
// enough, starts with the letter the chain asks for, and has not been used.
import { WORDS } from "./dictionary.js";

export const PLANKS_TO_WIN = 10;
export const MIN_WORD_LEN = 3;
export const GAME_SECONDS = 180;
export const RARE_LETTERS = new Set(["q", "z", "x", "j"]);
export const LONG_WORD_LEN = 6;
export const LONG_WORD_BONUS = 30;
export const RARE_LETTER_BONUS = 20;
export const STREAK_BONUS = 25;

/** The letter the next word must start with, or null when any letter goes. */
export function requiredLetter(lastWord) {
  if (!lastWord) return null;
  return lastWord[lastWord.length - 1];
}

/**
 * Why a word is refused, or null when it lays a plank. `used` is the set of
 * words already laid, `need` the letter it must start with (null = any).
 */
export function refuseReason(word, used, need) {
  const w = word.toLowerCase();
  if (w.length < MIN_WORD_LEN) return `Too short — ${MIN_WORD_LEN} letters or more.`;
  if (need && w[0] !== need) return `Must start with “${need.toUpperCase()}”.`;
  if (used.has(w)) return `“${w.toUpperCase()}” is already on your bridge.`;
  if (!WORDS.has(w)) return `“${w.toUpperCase()}” is not in the word list.`;
  return null;
}

/** Letters worth a rare-letter bonus inside this word. */
export function rareLettersIn(word) {
  const found = [];
  for (const ch of word.toLowerCase()) {
    if (RARE_LETTERS.has(ch) && !found.includes(ch)) found.push(ch);
  }
  return found;
}

/**
 * Points for a word: 10 per letter, +30 for a long word, +20 when it carries
 * a rare letter, doubled when it starts with the golden letter, +25 when it
 * is the third long word in a row. Returns the total and a list of bonuses
 * earned, so the screen can say why the points landed.
 */
export function scoreWord(word, goldenLetter, longStreak) {
  const w = word.toLowerCase();
  let points = w.length * 10;
  const bonuses = [];
  if (w.length >= LONG_WORD_LEN) {
    points += LONG_WORD_BONUS;
    bonuses.push(`long word +${LONG_WORD_BONUS}`);
  }
  const rare = rareLettersIn(w);
  if (rare.length > 0) {
    points += RARE_LETTER_BONUS;
    bonuses.push(`rare letter ${rare.join(", ").toUpperCase()} +${RARE_LETTER_BONUS}`);
  }
  if (longStreak >= 3) {
    points += STREAK_BONUS;
    bonuses.push(`streak +${STREAK_BONUS}`);
  }
  let doubled = false;
  if (goldenLetter && w[0] === goldenLetter) {
    points *= 2;
    doubled = true;
    bonuses.push("golden letter ×2");
  }
  return { points, bonuses, doubled };
}

/** A golden letter is any letter that can start a word in the list. */
export function pickGoldenLetter(random) {
  const letters = "abcdefghijklmnopqrstuvwxyz";
  return letters[Math.floor(random() * letters.length)];
}
