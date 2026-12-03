// Letterchain — the game state: one round of 90 seconds, from the seed word
// to the final score. No DOM here: render.js draws this state, input.js
// feeds it keystrokes and clicks, shots.js drives it for screenshots.

import { drawRack, drawTile, ensureLetter, makeRng, randomInt, shuffleCopy } from './letters.js';
import { WORDS, SEED_WORDS } from './words.js';
import {
  RACK_SIZE, REDRAW_COST, SKIP_COST,
  findPlayableWords, rackAfterWord, scoreWord, validateWord,
} from './rules.js';

/** Seconds in one round. */
export const ROUND_SECONDS = 90;

/** The three screens the game shows. */
export const SCREEN_TITLE = 'title';
export const SCREEN_PLAYING = 'playing';
export const SCREEN_OVER = 'over';

/** Best score, kept in localStorage when the browser allows it. */
export function loadBest() {
  try {
    return Number(localStorage.getItem('letterchain-best') ?? 0) || 0;
  } catch {
    return 0;
  }
}

export function saveBest(score) {
  try {
    localStorage.setItem('letterchain-best', String(score));
  } catch {
    // Private mode or no storage: the score simply is not kept.
  }
}

/**
 * Draw a rack the player can actually play from: it holds the required
 * letter and at least one legal word. A few random racks are tried first so
 * most racks stay natural; when none works, the rack is seeded with the
 * letters of a real word starting with the required letter, so the chain
 * never hits a dead end the player did not cause.
 */
export function drawPlayableRack(game) {
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const rack = ensureLetter(drawRack(game.rng, RACK_SIZE), game.requiredLetter, game.rng);
    if (findPlayableWords(game.requiredLetter, rack, WORDS).length > 0) return rack;
  }
  const candidates = WORDS.filter(
    (word) => word[0].toUpperCase() === game.requiredLetter && word.length >= 4 && word.length <= 6,
  );
  const word = candidates[randomInt(game.rng, candidates.length)].toUpperCase();
  const rack = [...word];
  while (rack.length < RACK_SIZE) rack.push(drawTile(game.rng));
  return shuffleCopy(game.rng, rack);
}

/**
 * Refill the rack after a word: keep the leftover tiles, draw fresh ones,
 * and make sure the new rack still offers a word. A few refills are tried;
 * when none works the whole rack is replaced with a playable one.
 */
function refillRack(game, left) {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const rack = [...left];
    while (rack.length < RACK_SIZE) rack.push(drawTile(game.rng));
    const ensured = ensureLetter(rack, game.requiredLetter, game.rng);
    if (findPlayableWords(game.requiredLetter, ensured, WORDS).length > 0) return ensured;
  }
  return drawPlayableRack(game);
}

/** A fresh, untouched round for the given seed. */
export function createGame(seed = 1) {
  const rng = makeRng(seed);
  return {
    rng,
    seed,
    screen: SCREEN_TITLE,
    score: 0,
    best: loadBest(),
    wordsPlayed: [],
    chain: [],
    requiredLetter: '?',
    rack: [],
    current: '',
    combo: 0,
    bestCombo: 0,
    timeLeft: ROUND_SECONDS,
    feedback: '',
    feedbackKind: 'info',
    skips: 0,
    redraws: 0,
    longestWord: '',
    newBest: false,
  };
}

/** Start a round: draw the rack, pick a seed word, open the chain. */
export function startRound(game) {
  const seedWord = SEED_WORDS[randomInt(game.rng, SEED_WORDS.length)].toUpperCase();
  game.screen = SCREEN_PLAYING;
  game.score = 0;
  game.wordsPlayed = [];
  game.chain = [{ word: seedWord, points: 0, seed: true }];
  game.requiredLetter = seedWord[seedWord.length - 1];
  game.rack = drawPlayableRack(game);
  game.current = '';
  game.combo = 0;
  game.bestCombo = 0;
  game.timeLeft = ROUND_SECONDS;
  game.feedback = `The chain starts with ${seedWord} — find a word starting with ${game.requiredLetter}!`;
  game.feedbackKind = 'info';
  game.skips = 0;
  game.redraws = 0;
  game.longestWord = seedWord;
  game.newBest = false;
  return game;
}

/** The tiles of the rack not yet used by the word being typed. */
export function unusedRack(game) {
  const remaining = [...game.rack];
  for (const letter of game.current) {
    const index = remaining.indexOf(letter);
    if (index !== -1) remaining.splice(index, 1);
  }
  return remaining;
}

/** Type one letter, if the rack still holds it. Returns true when typed. */
export function typeLetter(game, rawLetter) {
  if (game.screen !== SCREEN_PLAYING) return false;
  const letter = rawLetter.toUpperCase();
  if (!/^[A-Z]$/.test(letter)) return false;
  if (!unusedRack(game).includes(letter)) return false;
  game.current += letter;
  return true;
}

/** Undo the last typed letter. */
export function backspace(game) {
  game.current = game.current.slice(0, -1);
}

/** Clear the word being typed. */
export function clearCurrent(game) {
  game.current = '';
}

/**
 * Play the typed word. On success the chain grows, the rack refills from the
 * same stream and the score rises; on failure the word stays and the reason
 * is shown. Returns { ok, points?, reason? }.
 */
export function submitWord(game) {
  if (game.screen !== SCREEN_PLAYING) return { ok: false, reason: '' };
  const check = validateWord(game.current, game.requiredLetter, game.rack);
  if (!check.ok) {
    game.feedback = check.reason;
    game.feedbackKind = 'bad';
    return { ok: false, reason: check.reason };
  }
  const word = check.word;
  const scored = scoreWord(word, game.combo);
  game.score += scored.total;
  game.combo += 1;
  game.bestCombo = Math.max(game.bestCombo, game.combo);
  game.wordsPlayed.push({ word, points: scored.total });
  game.chain.push({ word, points: scored.total });
  if (word.length > game.longestWord.length) game.longestWord = word;
  const left = rackAfterWord(game.rack, word);
  game.requiredLetter = word[word.length - 1];
  game.rack = refillRack(game, left);
  game.current = '';
  const parts = [`${word} +${scored.total}`];
  if (scored.lengthBonus > 0) parts.push(`length +${scored.lengthBonus}`);
  if (scored.comboBonus > 0) parts.push(`combo +${scored.comboBonus}`);
  game.feedback = `${parts.join(' · ')} — next word starts with ${game.requiredLetter}.`;
  game.feedbackKind = 'good';
  return { ok: true, points: scored.total, breakdown: scored };
}

/** Rearrange the rack for free; the letters stay the same. */
export function shuffleRack(game) {
  if (game.screen !== SCREEN_PLAYING) return;
  game.rack = shuffleCopy(game.rng, game.rack);
}

/** Draw seven fresh letters for a small fee; the chain and combo survive. */
export function redrawRack(game) {
  if (game.screen !== SCREEN_PLAYING) return { ok: false };
  game.score = Math.max(0, game.score - REDRAW_COST);
  game.redraws += 1;
  game.rack = drawPlayableRack(game);
  game.current = '';
  game.feedback = `Fresh rack (−${REDRAW_COST}). The chain still needs a word starting with ${game.requiredLetter}.`;
  game.feedbackKind = 'info';
  return { ok: true };
}

/**
 * Give up on the current starting letter: a new one is drawn, the combo
 * resets and the fee is charged. The rack stays — the new letter may already
 * be on it.
 */
export function skipLetter(game) {
  if (game.screen !== SCREEN_PLAYING) return { ok: false };
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let next = letters[randomInt(game.rng, letters.length)];
  while (next === game.requiredLetter) next = letters[randomInt(game.rng, letters.length)];
  game.requiredLetter = next;
  game.combo = 0;
  game.score = Math.max(0, game.score - SKIP_COST);
  game.skips += 1;
  game.current = '';
  if (findPlayableWords(game.requiredLetter, game.rack, WORDS).length === 0) {
    // The new letter must be playable from this rack, or the skip strands
    // the player: swap the rack for a playable one at no extra charge.
    game.rack = drawPlayableRack(game);
  }
  game.feedback = `Skipped to ${next} (−${SKIP_COST}, combo reset). Find a word starting with ${next}!`;
  game.feedbackKind = 'info';
  return { ok: true };
}

/** Advance the clock; when it hits zero the round ends and the best is kept. */
export function tick(game, dtSeconds) {
  if (game.screen !== SCREEN_PLAYING) return;
  game.timeLeft = Math.max(0, game.timeLeft - dtSeconds);
  if (game.timeLeft <= 0) endRound(game);
}

/** Close the round, record the best score, and show the end screen. */
export function endRound(game) {
  game.screen = SCREEN_OVER;
  game.current = '';
  if (game.score > game.best) {
    game.best = game.score;
    game.newBest = true;
    saveBest(game.score);
  }
}

/** Words the game knows, for the screenshot autopilot. */
export { WORDS };
