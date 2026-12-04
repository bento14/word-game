// Last-Letter Bridge: the bootstrap. It owns the clock, starts and restarts
// the crossing, and hands the player's words to the state. The rules live in
// rules.js and state.js, the drawing in render.js, the keys in input.js.
//
// Screenshot modes (?shot=start, ?shot=play, ?shot=end) set up a fixed scene
// through the same code the player drives — no fake screens, the game really
// plays those words — so the screenshots show the game as it is played.
import { layWord, newState, tick } from "./state.js";
import { buildKeyboard, feedback, render, showOverlay } from "./render.js";
import { refuseWord, wireInput } from "./input.js";

let state = newState();
let timerId = null;

const $ = (id) => document.getElementById(id);

function stopClock() {
  if (timerId !== null) {
    clearInterval(timerId);
    timerId = null;
  }
}

function startClock() {
  stopClock();
  timerId = setInterval(() => {
    const out = tick(state);
    render(state);
    if (out) endGame();
  }, 1000);
}

function endGame() {
  stopClock();
  render(state, { countTimeBonus: true });
  showOverlay(state);
  feedback(
    state.phase === "won"
      ? `Crossed! Final score ${state.score + state.secondsLeft * 5}.`
      : "Time ran out.",
    state.phase === "won" ? "good" : "bad",
  );
}

function startGame() {
  state = newState();
  state.phase = "playing";
  showOverlay(state);
  render(state);
  feedback("Type a word, press Enter — every word becomes a plank.");
  startClock();
}

function submitWord() {
  if (state.phase !== "playing" || state.current.trim() === "") return;
  const before = state.words.length;
  const result = layWord(state, state.current);
  state.current = "";
  if (result.ok) {
    feedback(result.message, "good");
    render(state, { newPlank: before });
    if (state.phase === "won") endGame();
  } else {
    refuseWord(result.message);
    render(state);
  }
}

const api = {
  isPlaying: () => state.phase === "playing",
  addLetter: (ch) => {
    if (state.phase !== "playing" || state.current.length >= 12) return;
    state.current += ch;
    render(state);
  },
  backspace: () => {
    if (state.phase !== "playing") return;
    state.current = state.current.slice(0, -1);
    render(state);
  },
  clear: () => {
    if (state.phase !== "playing") return;
    state.current = "";
    render(state);
  },
  submit: submitWord,
  start: () => {
    if (state.phase === "ready" || state.phase === "won" || state.phase === "lost") startGame();
  },
  restart: () => startGame(),
  showHowTo: () => {
    // The how-to card is the start card: show it, keep the game paused.
    if (state.phase === "playing") stopClock();
    const keep = state.phase;
    state.phase = "ready";
    showOverlay(state);
    state.phase = keep;
  },
};

buildKeyboard((ch) => api.addLetter(ch));
wireInput(api);
render(state);
showOverlay(state);

// ---- screenshot scenes: play the game for real, then freeze the clock ----
const shot = new URLSearchParams(location.search).get("shot");
if (shot === "play" || shot === "end") {
  startGame();
  stopClock(); // frozen scene, so the shot is the same every time
  const script = shot === "play"
    ? ["cat", "tiger", "river", "road"]
    : ["cat", "tiger", "river", "road", "dog", "grape", "eagle", "earth", "house", "eel"];
  for (const word of script) {
    const result = layWord(state, word);
    if (!result.ok) console.error("shot script word refused:", word, result.message);
  }
  if (shot === "play") {
    state.current = "dog"; // a word in progress, starting with the needed D
    state.secondsLeft = 137;
  } else {
    state.secondsLeft = 84;
    endGame();
  }
  render(state, { countTimeBonus: shot === "end" });
}
