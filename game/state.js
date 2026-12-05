// The state of one chain: the words laid, the compounds forged, the score,
// the clock, the lives and the streak. State never touches the page;
// render.js reads it and draws it, and main.js drives it.
import { LINKS, STARTERS, linksFrom } from "./dictionary.js";
import { GAME_SECONDS, HINT_COST, LINKS_TO_WIN, MAX_HINTS, MAX_LIVES, judgeWord, pointsFor } from "./rules.js";

export function newGame(randomStart) {
  const start = randomStart ?? STARTERS[Math.floor(Math.random() * STARTERS.length)];
  return {
    phase: "ready", // ready | playing | won | lost
    start,
    current: start,
    chain: [{ word: start, compound: null }], // the first link, laid for free
    forged: [], // { word, compound } in play order
    used: new Set([start]),
    typed: "",
    score: 0,
    streak: 0,
    best: null, // the longest word played
    lives: MAX_LIVES,
    hintsLeft: MAX_HINTS,
    secondsLeft: GAME_SECONDS,
    endReason: "",
  };
}

// The last link a good word would forge, or null. Pure: reads only state.
export function lastCompound(state) {
  const last = state.forged[state.forged.length - 1];
  return last ? last.compound : null;
}

// Lay a word: on success the chain grows and the score rises; on failure a
// life is lost. Returns { ok, points?, reason?, compound? }.
export function playWord(state, raw) {
  const word = raw.trim().toUpperCase();
  const verdict = judgeWord(word, state.current, state.used);
  if (!verdict.ok) {
    state.lives -= 1;
    state.streak = 0;
    state.typed = ""; // the refused word leaves the box, so the next try starts clean
    if (state.lives <= 0) {
      state.phase = "lost";
      state.endReason = `Out of lives — ${word} broke the chain.`;
    }
    return { ok: false, reason: verdict.reason };
  }
  state.streak += 1;
  const points = pointsFor(word, state.streak);
  state.score += points;
  if (!state.best || word.length > state.best.length) state.best = word;
  state.forged.push({ word, compound: verdict.compound });
  state.chain.push({ word, compound: verdict.compound });
  state.used.add(word);
  state.current = word;
  state.typed = "";
  if (state.forged.length >= LINKS_TO_WIN) {
    state.phase = "won";
    state.endReason = `Twelve links forged with ${state.secondsLeft}s to spare.`;
  } else if (linksFrom(state.current, state.used).length === 0) {
    // The chain ran dry: no unused word compounds with the last link.
    // Lay a fresh start word for free, so the game never dead-ends.
    const fresh = STARTERS.find((w) => !state.used.has(w) && linksFrom(w, state.used).length > 0);
    if (fresh) {
      state.chain.push({ word: fresh, compound: null, fresh: true });
      state.used.add(fresh);
      state.current = fresh;
      state.streak = 0;
      return { ok: true, points, compound: verdict.compound, fresh };
    }
  }
  return { ok: true, points, compound: verdict.compound };
}

// One hint: the best unused word that compounds with the current word.
// Costs points, and only while hints remain and the game is running.
export function takeHint(state) {
  if (state.phase !== "playing") return null;
  if (state.hintsLeft <= 0) return { ok: false, reason: "No hints left — the forge is empty." };
  const options = linksFrom(state.current, state.used);
  if (options.length === 0) return { ok: false, reason: "No word compounds with this one — play on, a fresh link will be laid." };
  state.hintsLeft -= 1;
  state.score = Math.max(0, state.score - HINT_COST);
  return { ok: true, ...options[0] };
}

export function tick(state) {
  if (state.phase !== "playing") return;
  state.secondsLeft -= 1;
  if (state.secondsLeft <= 0) {
    state.secondsLeft = 0;
    state.phase = "lost";
    state.endReason = "Time ran out — the forge went cold.";
  }
}

export function clockText(seconds) {
  const m = Math.floor(seconds / 60);
  const s = String(seconds % 60).padStart(2, "0");
  return `${m}:${s}`;
}

export function linksLeft(state) {
  return Math.max(0, LINKS_TO_WIN - state.forged.length);
}
