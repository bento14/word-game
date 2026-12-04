// What the player does: physical keyboard, the on-screen keyboard and the
// buttons. Input never decides the rules; it hands the typed word to the
// game (main.js), which lays it or refuses it.
import { feedback, shakeWordBox } from "./render.js";

const $ = (id) => document.getElementById(id);

/**
 * Wire every control. `api` is what the game gives input to work with:
 * addLetter, backspace, clear, submit, start, restart, and isPlaying().
 */
export function wireInput(api) {
  document.addEventListener("keydown", (event) => {
    if (!api.isPlaying()) {
      if (event.key === "Enter") api.start();
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      api.submit();
    } else if (event.key === "Backspace") {
      event.preventDefault();
      api.backspace();
    } else if (/^[a-zA-Z]$/.test(event.key)) {
      api.addLetter(event.key.toLowerCase());
    }
  });

  $("submitbtn").addEventListener("click", () => api.submit());
  $("clearbtn").addEventListener("click", () => api.clear());
  $("howbtn").addEventListener("click", () => api.showHowTo());
  $("againbtn").addEventListener("click", () => api.restart());
  $("startbtn").addEventListener("click", () => api.start());
  document.addEventListener("bridge:restart", () => api.restart());
}

/** A refused word shakes the box and says why, then clears the typed word. */
export function refuseWord(message) {
  feedback(message, "bad");
  shakeWordBox();
}
