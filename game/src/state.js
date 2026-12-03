// Word Cascade — one round, from the title screen to the final score.
// The state is plain data; render.js draws it, input.js changes it, and
// shots.js stages it. Nothing here touches the DOM.

import { WORDS } from './words.js';
import {
  cascadeGrid, findPath, findPlayableWord, hasPlayableWord, makeGrid,
  shuffleGrid,
} from './grid.js';
import {
  HINT_COOLDOWN_SECONDS, HINT_COST, SHUFFLE_COST, STREAK_MAX,
  STREAK_WINDOW_SECONDS, scoreWord, validateWord, wordAndCheck,
} from './rules.js';
import { makeRng } from './letters.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAYING = 'playing';
export const SCREEN_OVER = 'over';

/** A round lasts this many seconds (level-ups add more). */
export const ROUND_SECONDS = 90;
/** Every this many points, the level rises and time is added. */
export const LEVEL_EVERY_POINTS = 200;
/** A level-up adds this many seconds. */
export const LEVEL_TIME_BONUS = 10;
/** How long a "just played" message stays up, in seconds. */
export const FEEDBACK_HOLD_SECONDS = 4;

/** A fresh game for a seed: title screen, untouched board. */
export function createGame(seed = 1) {
  const { grid, rng } = makeGrid(seed, WORDS);
  return {
    seed,
    rng,
    grid,
    screen: SCREEN_TITLE,
    score: 0,
    best: 0,
    bestWord: '',
    wordsFound: 0,
    longestWord: '',
    level: 1,
    levelAt: LEVEL_EVERY_POINTS,
    timeLeft: ROUND_SECONDS,
    timeMax: ROUND_SECONDS,
    // The traced path: [[row, col], ...] in trace order.
    path: [],
    // The typed buffer, for the type-to-play keyboard feature.
    typed: '',
    // The path the hint button is showing, or null.
    hintPath: null,
    hintAt: -HINT_COOLDOWN_SECONDS,
    // Words played this round, newest first, for the trail.
    trail: [],
    streak: 1,
    streakTimer: 0,
    lastPlayedAt: null,
    elapsed: 0,
    feedback: 'Trace letters to spell a word — or just type it.',
    feedbackKind: '',
    // The last play's breakdown, shown beside the score.
    lastScore: null,
    // How many cascades (words) have rained fresh letters in.
    cascades: 0,
  };
}

/** Start (or restart) the round: fresh board, clock running. */
export function startRound(game) {
  const fresh = createGame(game.seed + (game.roundsStarted ?? 0));
  Object.assign(game, fresh, {
    screen: SCREEN_PLAYING,
    roundsStarted: (game.roundsStarted ?? 0) + 1,
  });
}

/** The round is over: freeze the clock and show the end screen. */
export function endRound(game) {
  game.screen = SCREEN_OVER;
  game.timeLeft = 0;
  game.path = [];
  game.typed = '';
  game.hintPath = null;
  game.feedback = game.wordsFound === 0
    ? 'No words this round — the board was there, the words were too.'
    : `Time! ${game.wordsFound} words, best ${game.bestWord || '—'} for ${game.best} points.`;
  game.feedbackKind = 'good';
}

/** One frame of clock: time runs down, the streak window closes. */
export function tick(game, dt) {
  if (game.screen !== SCREEN_PLAYING) return;
  game.elapsed += dt;
  game.timeLeft -= dt;
  if (game.streakTimer > 0) {
    game.streakTimer -= dt;
    if (game.streakTimer <= 0) {
      game.streak = 1;
      game.streakTimer = 0;
    }
  }
  if (game.timeLeft <= 0) endRound(game);
}

/** Add a played word's points, and level up when due. The streak is already
 *  updated by the caller before scoring, so this only banks the result. */
function bankWord(game, word, scored) {
  game.score += scored.total;
  game.wordsFound += 1;
  game.trail.unshift({ word, points: scored.total, streak: scored.streak });
  if (game.trail.length > 8) game.trail.length = 8;
  if (scored.total > game.best) {
    game.best = scored.total;
    game.bestWord = word;
  }
  if (word.length > game.longestWord.length) game.longestWord = word;
  game.lastScore = scored;
  // Level-up: every LEVEL_EVERY_POINTS adds time and a level.
  while (game.score >= game.levelAt) {
    game.levelAt += LEVEL_EVERY_POINTS;
    game.level += 1;
    game.timeLeft += LEVEL_TIME_BONUS;
    game.timeMax += LEVEL_TIME_BONUS;
    game.feedback = `Level ${game.level}! +${LEVEL_TIME_BONUS} seconds on the clock.`;
    game.feedbackKind = 'good';
  }
}

/** Grow (or reset) the streak for a word played right now. A word inside
 *  the window raises the multiplier before it is scored; a slow word
 *  starts a fresh streak at ×1. */
function updateStreak(game) {
  const now = game.elapsed;
  if (game.lastPlayedAt !== null && now - game.lastPlayedAt <= STREAK_WINDOW_SECONDS) {
    game.streak = Math.min(STREAK_MAX, game.streak + 1);
  } else {
    game.streak = 1;
  }
  game.lastPlayedAt = now;
  game.streakTimer = STREAK_WINDOW_SECONDS;
}

/**
 * After a cascade, make sure the board still offers a word. When it does
 * not, reshuffle it for free and say so — a dead board is never the
 * player's fault.
 */
function ensurePlayable(game) {
  if (hasPlayableWord(game.grid, WORDS)) return;
  game.grid = shuffleGrid(game.grid, game.rng);
  if (!hasPlayableWord(game.grid, WORDS)) {
    const fresh = makeGrid(game.seed + 1000 + game.cascades, WORDS);
    game.grid = fresh.grid;
    game.rng = fresh.rng;
  }
  game.feedback = 'No word on the board — reshuffled it for free.';
  game.feedbackKind = '';
}

/** Play the traced path as a word. Returns true when it scored. */
export function submitPath(game) {
  if (game.screen !== SCREEN_PLAYING) return false;
  const path = game.path;
  game.path = [];
  game.typed = '';
  if (path.length === 0) return false;
  const { word, checked, cells } = wordAndCheck(game.grid, path);
  if (!checked.ok) {
    game.feedback = checked.reason;
    game.feedbackKind = 'bad';
    return false;
  }
  updateStreak(game);
  const scored = scoreWord(word, cells, game.streak);
  game.grid = cascadeGrid(game.grid, path, game.rng);
  game.cascades += 1;
  game.hintPath = null;
  bankWord(game, word, scored);
  if (game.screen === SCREEN_PLAYING) {
    game.feedback = `${word} — ${scored.total} points${scored.streak > 1 ? ` at ×${scored.streak} streak` : ''}${scored.goldCount > 0 ? `, ${scored.goldCount} gold tile${scored.goldCount > 1 ? 's' : ''} doubled` : ''}!`;
    game.feedbackKind = 'good';
    ensurePlayable(game);
  }
  return true;
}

/**
 * Play a typed word: find an adjacent path spelling it on the board, then
 * play that path. Returns true when it scored.
 */
export function submitTyped(game, raw) {
  if (game.screen !== SCREEN_PLAYING) return false;
  const word = raw.toUpperCase();
  const checked = validateWord(word);
  if (!checked.ok) {
    game.feedback = checked.reason;
    game.feedbackKind = 'bad';
    game.typed = '';
    return false;
  }
  const path = findPath(game.grid, word);
  if (!path) {
    game.feedback = `${word} is a word, but the board cannot trace it — try another.`;
    game.feedbackKind = 'bad';
    game.typed = '';
    return false;
  }
  game.path = path;
  return submitPath(game);
}

/** Show the longest playable word, for the hint price and cooldown. */
export function useHint(game) {
  if (game.screen !== SCREEN_PLAYING) return false;
  if (game.elapsed - game.hintAt < HINT_COOLDOWN_SECONDS) {
    game.feedback = 'Hint is recharging — a few seconds more.';
    game.feedbackKind = 'bad';
    return false;
  }
  if (game.score < HINT_COST) {
    game.feedback = `A hint costs ${HINT_COST} points — play a word first.`;
    game.feedbackKind = 'bad';
    return false;
  }
  const found = findPlayableWord(game.grid, WORDS);
  if (!found) {
    game.feedback = 'No word to hint at — reshuffling instead.';
    game.feedbackKind = '';
    useShuffle(game, true);
    return false;
  }
  game.score -= HINT_COST;
  game.hintAt = game.elapsed;
  game.hintPath = found.path;
  game.feedback = `Hint: ${found.word} is on the board — trace it before it fades.`;
  game.feedbackKind = 'good';
  return true;
}

/** Reshuffle the board's letters, for the shuffle price. */
export function useShuffle(game, free = false) {
  if (game.screen !== SCREEN_PLAYING) return false;
  if (!free) {
    if (game.score < SHUFFLE_COST) {
      game.feedback = `A shuffle costs ${SHUFFLE_COST} points — play a word first.`;
      game.feedbackKind = 'bad';
      return false;
    }
    game.score -= SHUFFLE_COST;
  }
  game.grid = shuffleGrid(game.grid, game.rng);
  game.path = [];
  game.typed = '';
  game.hintPath = null;
  if (!hasPlayableWord(game.grid, WORDS)) {
    const fresh = makeGrid(game.seed + 2000 + game.cascades, WORDS);
    game.grid = fresh.grid;
    game.rng = fresh.rng;
  }
  game.feedback = free ? 'Board reshuffled.' : 'Board reshuffled — fresh letters, same gold.';
  game.feedbackKind = '';
  return true;
}

/** Clear the current trace and typed buffer without scoring. */
export function clearTrace(game) {
  game.path = [];
  game.typed = '';
}

/** The word the current trace spells, or the typed buffer. */
export function currentWord(game) {
  if (game.typed) return game.typed.toUpperCase();
  if (game.path.length === 0) return '';
  return game.path.map(([r, c]) => game.grid[r][c].letter).join('');
}
