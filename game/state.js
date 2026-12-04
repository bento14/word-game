// The state of one crossing: the words laid, the score, the clock, the
// golden letter and the streak. State never touches the page; render.js
// reads it and draws it, and main.js drives it.
import {
  GAME_SECONDS,
  PLANKS_TO_WIN,
  pickGoldenLetter,
  refuseReason,
  requiredLetter,
  scoreWord,
} from "./rules.js";

export function newState() {
  return {
    phase: "ready", // ready | playing | won | lost
    words: [], // { word, points, bonuses, golden } in the order laid
    used: new Set(),
    current: "",
    score: 0,
    bestWord: null, // { word, points }
    secondsLeft: GAME_SECONDS,
    goldenLetter: pickGoldenLetter(Math.random),
    longStreak: 0, // consecutive long words, for the streak bonus
    lastGoldenAt: 0, // planks laid when the golden letter last changed
  };
}

/** The letter the next word must start with, or null when any letter goes. */
export function needLetter(state) {
  const last = state.words.length > 0 ? state.words[state.words.length - 1].word : null;
  return requiredLetter(last);
}

/**
 * Try to lay the typed word as the next plank. Returns { ok, message } and
 * updates the state: score, planks, streak, golden letter, best word.
 */
export function layWord(state, rawWord) {
  const word = rawWord.trim().toLowerCase();
  const need = needLetter(state);
  const reason = refuseReason(word, state.used, need);
  if (reason) return { ok: false, message: reason };

  const isLong = word.length >= 6;
  const nextStreak = isLong ? state.longStreak + 1 : 0;
  const scored = scoreWord(word, state.goldenLetter, nextStreak);
  state.words.push({ word, points: scored.points, bonuses: scored.bonuses, golden: scored.doubled });
  state.used.add(word);
  state.score += scored.points;
  state.longStreak = nextStreak;
  if (!state.bestWord || scored.points > state.bestWord.points) {
    state.bestWord = { word, points: scored.points };
  }
  // A golden word earns a fresh golden letter for the next word.
  if (scored.doubled) state.goldenLetter = pickGoldenLetter(Math.random);
  state.lastGoldenAt = state.words.length;
  if (state.words.length >= PLANKS_TO_WIN) state.phase = "won";
  const bonusText = scored.bonuses.length > 0 ? ` (${scored.bonuses.join(", ")})` : "";
  return {
    ok: true,
    message: `“${word.toUpperCase()}” laid a plank! +${scored.points} points${bonusText}`,
  };
}

/** One second of clock. Returns true when the time just ran out. */
export function tick(state) {
  if (state.phase !== "playing") return false;
  state.secondsLeft -= 1;
  if (state.secondsLeft <= 0) {
    state.secondsLeft = 0;
    state.phase = "lost";
    return true;
  }
  return false;
}

/** Time left as m:ss for the timer text. */
export function clockText(state) {
  const m = Math.floor(state.secondsLeft / 60);
  const s = state.secondsLeft % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

/** Time bonus on a win: 5 points per second still on the clock. */
export function timeBonus(state) {
  return state.phase === "won" ? state.secondsLeft * 5 : 0;
}
