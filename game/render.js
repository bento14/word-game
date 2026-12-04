// Drawing the crossing: planks, walker, score, timer, word box, history and
// the start/end overlay. Render reads the state and writes the page; it
// never changes the rules or the score.
import { GAME_SECONDS, PLANKS_TO_WIN } from "./rules.js";
import { clockText, needLetter, timeBonus } from "./state.js";

const $ = (id) => document.getElementById(id);
const KEYBOARD_ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];

/** Build the on-screen keyboard once; input.js wires its clicks. */
export function buildKeyboard(onKey) {
  const board = $("keyboard");
  board.innerHTML = "";
  for (const row of KEYBOARD_ROWS) {
    const rowEl = document.createElement("div");
    rowEl.className = "krow";
    for (const ch of row) {
      const key = document.createElement("button");
      key.type = "button";
      key.className = "key";
      key.dataset.letter = ch;
      key.textContent = ch.toUpperCase();
      key.addEventListener("click", () => onKey(ch));
      rowEl.appendChild(key);
    }
    board.appendChild(rowEl);
  }
}

/** Mark keyboard keys: the golden letter glows so it is easy to spot. */
export function paintKeyboard(state) {
  for (const key of document.querySelectorAll(".key")) {
    key.classList.toggle("golden", key.dataset.letter === state.goldenLetter);
  }
}

function plankSlots() {
  const row = $("plankrow");
  if (row.children.length === 0) {
    for (let i = 0; i < PLANKS_TO_WIN; i++) {
      const slot = document.createElement("div");
      slot.className = "plank empty";
      row.appendChild(slot);
    }
  }
  return [...row.children];
}

/** Draw every part of the page from the state. */
export function render(state, opts = {}) {
  $("score").textContent = String(state.score + (opts.countTimeBonus ? timeBonus(state) : 0));
  $("planks").textContent = `${state.words.length} / ${PLANKS_TO_WIN}`;
  $("best").textContent = state.bestWord
    ? `${state.bestWord.word.toUpperCase()} (+${state.bestWord.points})`
    : "—";
  $("streak").textContent = `×${state.longStreak}`;
  $("timertext").textContent = clockText(state);
  const bar = $("timerbar");
  bar.style.width = `${(state.secondsLeft / GAME_SECONDS) * 100}%`;
  bar.classList.toggle("low", state.secondsLeft <= 30);

  const need = needLetter(state);
  $("prompt").innerHTML = state.phase === "won"
    ? "You crossed the canyon! ★"
    : state.phase === "lost"
      ? "Time ran out — the bridge is unfinished."
      : need
        ? `Next word must start with <b>${need.toUpperCase()}</b>`
        : "First word: any word, 3 letters or more";
  $("goldenletter").textContent = state.goldenLetter.toUpperCase();
  $("wordtext").textContent = state.current.toUpperCase();

  // Planks: one per laid word, the newest one stamped with the word.
  const slots = plankSlots();
  slots.forEach((slot, i) => {
    const laid = state.words[i];
    if (laid) {
      slot.className = "plank" + (laid.golden ? " golden" : "") + (opts.newPlank === i ? " new" : "");
      slot.textContent = laid.word;
    } else {
      slot.className = "plank empty";
      slot.textContent = "";
    }
  });

  // The walker stands on the last plank laid, or at the start cliff.
  const walker = $("walker");
  const step = state.words.length;
  walker.style.left = step === 0 ? "2%" : `calc(${4 + (step - 0.5) * (92 / PLANKS_TO_WIN)}% - 17px)`;
  walker.textContent = state.phase === "won" ? "🎉" : "🧑‍🦯";

  // History of the bridge, newest last, with the points each word earned.
  const list = $("wordlist");
  list.innerHTML = "";
  for (const entry of state.words) {
    const li = document.createElement("li");
    li.textContent = entry.word;
    const small = document.createElement("small");
    small.textContent = `+${entry.points}${entry.golden ? " ★" : ""}`;
    li.appendChild(small);
    list.appendChild(li);
  }
  paintKeyboard(state);
}

/** Show a feedback line under the word box, good or bad. */
export function feedback(message, kind = "") {
  const el = $("feedback");
  el.textContent = message;
  el.className = kind;
}

/** Shake the word box once, for a refused word. */
export function shakeWordBox() {
  const box = $("wordbox");
  box.classList.remove("shake");
  void box.offsetWidth; // restart the animation
  box.classList.add("shake");
}

/** Show the start card (ready) or the end card (won/lost) over the game.
 * The start card is the one written in index.html; the end card is built
 * once and kept beside it, so the how-to text is never lost. */
let endCard = null;

export function showOverlay(state) {
  const overlay = $("overlay");
  const startCard = overlay.querySelector(".card");
  if (state.phase === "ready") {
    if (endCard) endCard.hidden = true;
    startCard.hidden = false;
    overlay.hidden = false;
    $("againbtn").hidden = true;
    return;
  }
  if (state.phase === "playing") {
    overlay.hidden = true;
    return;
  }
  // Won or lost: fill the end card and show it instead of the start card.
  if (!endCard) {
    endCard = document.createElement("div");
    endCard.className = "card";
    overlay.appendChild(endCard);
  }
  const bonus = timeBonus(state);
  const total = state.score + bonus;
  const words = state.words.map((w) => w.word.toUpperCase()).join(" → ");
  endCard.innerHTML = `
    <h1>${state.phase === "won" ? "YOU CROSSED! ★" : "TIME'S UP"}</h1>
    <p class="tagline">${state.phase === "won" ? "The bridge held. The canyon is behind you." : "The bridge is unfinished — the walker waits."}</p>
    <p class="endscore">Score ${total}${bonus > 0 ? ` (${state.score} + ${bonus} time bonus)` : ""} · ${state.words.length} / ${PLANKS_TO_WIN} planks</p>
    <p class="endwords">${words || "No words laid yet."}</p>
    <button id="endstartbtn" type="button">PLAY AGAIN →</button>
    <p class="fine">Best word: ${state.bestWord ? `${state.bestWord.word.toUpperCase()} (+${state.bestWord.points})` : "—"}</p>`;
  endCard.querySelector("#endstartbtn").addEventListener("click", () => {
    document.dispatchEvent(new CustomEvent("bridge:restart"));
  });
  startCard.hidden = true;
  endCard.hidden = false;
  overlay.hidden = false;
  $("againbtn").hidden = false;
}
