// Drawing the chain: the links, the score, the timer, the word box, the
// history and the start/end overlay. Render reads the state and writes the
// page; it never changes the rules or the score.
import { GAME_SECONDS, LINKS_TO_WIN, MAX_LIVES } from "./rules.js";
import { clockText, linksLeft } from "./state.js";

const $ = (id) => document.getElementById(id);
const els = {};
for (const id of ["score", "links", "best", "streak", "lives", "timerbar", "timertext",
  "chain", "chainhint", "prompt", "startword", "currentword", "currenttext", "compound",
  "wordbox", "wordtext", "feedback", "keyboard", "submitbtn", "clearbtn", "hintbtn",
  "howbtn", "againbtn", "wordlist", "overlay"]) els[id] = $(id);

export function drawAll(state) {
  drawStats(state);
  drawChain(state);
  drawPrompt(state);
  drawWordBox(state);
  drawHistory(state);
}

export function drawStats(state) {
  els.score.textContent = state.score;
  els.links.textContent = `${state.forged.length} / ${LINKS_TO_WIN}`;
  els.best.textContent = state.best ?? "—";
  els.streak.textContent = `×${state.streak}`;
  els.lives.textContent = "♥".repeat(state.lives) + "♡".repeat(MAX_LIVES - state.lives);
  els.lives.classList.toggle("hearts", true);
  els.timertext.textContent = clockText(state.secondsLeft);
  const frac = Math.max(0, state.secondsLeft / GAME_SECONDS);
  els.timerbar.style.width = `${frac * 100}%`;
  els.timerbar.classList.toggle("low", state.secondsLeft <= 30);
  els.hintbtn.textContent = state.hintsLeft > 0
    ? `NEED A LINK? (−25, ${state.hintsLeft} left)`
    : "NO HINTS LEFT";
}

export function drawChain(state) {
  els.chain.innerHTML = "";
  state.chain.forEach((link, i) => {
    if (i > 0) {
      const join = document.createElement("span");
      join.className = "chainjoin";
      join.textContent = "⛓";
      els.chain.appendChild(join);
    }
    const el = document.createElement("span");
    el.className = "link" + (i === 0 ? " start" : "") + (i === state.chain.length - 1 ? " latest" : "");
    el.textContent = link.word;
    if (link.compound) {
      const made = document.createElement("span");
      made.className = "made";
      made.textContent = `= ${link.compound}`;
      el.appendChild(made);
    }
    if (link.fresh) {
      const made = document.createElement("span");
      made.className = "made";
      made.textContent = "fresh link";
      el.appendChild(made);
    }
    els.chain.appendChild(el);
  });
  els.chainhint.textContent = state.phase === "playing"
    ? `Play a word that joins ${state.current} into a real compound word — ${linksLeft(state)} more link${linksLeft(state) === 1 ? "" : "s"} to win.`
    : "Play a word that joins the last link into a real compound word.";
}

function drawPrompt(state) {
  els.startword.textContent = state.start;
  els.currenttext.textContent = state.current;
  els.prompt.innerHTML = state.phase === "playing"
    ? `Last link: <b>${state.current}</b> — what joins it?`
    : `First link: <b>${state.start}</b> is already on the table.`;
}

function drawWordBox(state) {
  els.wordtext.textContent = state.typed;
  els.wordbox.classList.remove("shake", "good");
}

export function drawHistory(state) {
  els.wordlist.innerHTML = "";
  for (const entry of state.forged) {
    const li = document.createElement("li");
    li.innerHTML = `<b>${entry.word}</b> <span class="made">→ ${entry.compound}</span>`;
    els.wordlist.appendChild(li);
  }
}

export function showCompound(text) {
  els.compound.innerHTML = text;
}

export function feedback(text, kind) {
  els.feedback.textContent = text;
  els.feedback.className = kind ?? "";
}

export function shakeWordBox() {
  els.wordbox.classList.remove("shake");
  void els.wordbox.offsetWidth;
  els.wordbox.classList.add("shake");
}

export function flashWordBoxGood() {
  els.wordbox.classList.remove("good");
  void els.wordbox.offsetWidth;
  els.wordbox.classList.add("good");
}

export function buildKeyboard(onKey) {
  const rows = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];
  els.keyboard.innerHTML = "";
  for (const row of rows) {
    const rowEl = document.createElement("div");
    rowEl.className = "krow";
    for (const ch of row) {
      const key = document.createElement("button");
      key.type = "button";
      key.className = "key";
      key.textContent = ch;
      key.addEventListener("click", () => onKey(ch));
      rowEl.appendChild(key);
    }
    if (row === "ZXCVBNM") {
      const back = document.createElement("button");
      back.type = "button";
      back.className = "key wide";
      back.textContent = "⌫";
      back.addEventListener("click", () => onKey("BACKSPACE"));
      rowEl.appendChild(back);
    }
    els.keyboard.appendChild(rowEl);
  }
}

export function showOverlay(html) {
  els.overlay.innerHTML = `<div class="card">${html}</div>`;
  els.overlay.hidden = false;
}

export function hideOverlay() {
  els.overlay.hidden = true;
}

export function wireButtons(handlers) {
  els.submitbtn.addEventListener("click", handlers.submit);
  els.clearbtn.addEventListener("click", handlers.clear);
  els.hintbtn.addEventListener("click", handlers.hint);
  els.howbtn.addEventListener("click", handlers.how);
  els.againbtn.addEventListener("click", handlers.again);
  els.overlay.addEventListener("click", (event) => {
    if (event.target.id === "startbtn") handlers.start();
    if (event.target.classList.contains("endbtn")) handlers.again();
  });
}

export function showAgainButton(show) {
  els.againbtn.hidden = !show;
}
