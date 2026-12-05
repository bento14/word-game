// What the player does: physical keyboard and the on-screen keyboard.
// Input never decides the rules; it hands the typed word to the game
// (main.js), which forges it or refuses it.
import { feedback, shakeWordBox } from "./render.js";

export function bindKeyboard(getState, submit) {
  document.addEventListener("keydown", (event) => {
    const state = getState();
    if (state.phase !== "playing") return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (/^[a-zA-Z]$/.test(event.key)) {
      if (state.typed.length >= 12) return;
      state.typed += event.key.toUpperCase();
      feedback("", "");
      document.getElementById("wordtext").textContent = state.typed;
    } else if (event.key === "Backspace") {
      state.typed = state.typed.slice(0, -1);
      document.getElementById("wordtext").textContent = state.typed;
    } else if (event.key === "Enter") {
      submit();
    }
  });
}

export function typeLetter(state, key) {
  if (state.phase !== "playing") return;
  if (key === "BACKSPACE") {
    state.typed = state.typed.slice(0, -1);
  } else if (state.typed.length < 12) {
    state.typed += key;
  }
  document.getElementById("wordtext").textContent = state.typed;
}

export function clearTyped(state) {
  state.typed = "";
  document.getElementById("wordtext").textContent = "";
  feedback("Cleared — type a word that compounds with the last link.", "");
  shakeWordBox();
}
