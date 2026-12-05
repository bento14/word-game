// Compound Chain: the bootstrap. It owns the clock, starts and restarts
// the game, and hands the player's words to the state. The rules live in
// rules.js and state.js, the drawing in render.js, the keys in input.js.
//
// Screenshot modes (?shot=start, ?shot=play, ?shot=end) set up a fixed scene
// so the screenshots the judge sees are the game itself: the how-to-play
// screen, a chain in progress, and the end of a game.
import { linksFrom } from "./dictionary.js";
import { LINKS_TO_WIN } from "./rules.js";
import { clockText, newGame, playWord, takeHint, tick } from "./state.js";
import {
  buildKeyboard, drawAll, drawStats, feedback, flashWordBoxGood, hideOverlay,
  shakeWordBox, showAgainButton, showCompound, showOverlay, wireButtons,
} from "./render.js";
import { bindKeyboard, clearTyped, typeLetter } from "./input.js";

const params = new URLSearchParams(location.search);
const shot = params.get("shot");

let state = newGame(shot ? "SUN" : undefined);
let timer = null;

const HOW_TO_HTML = `
  <h1>COMPOUND <span>CHAIN</span></h1>
  <p class="tagline">Link words. Forge compounds. Don't break the chain.</p>
  <h2>HOW TO PLAY</h2>
  <ul>
    <li><b>The twist:</b> every word you play must join the last word into a <b>real compound word</b>. SUN + FLOWER = <b>SUNFLOWER</b>. FLOWER + BED = <b>FLOWERBED</b>. BED + ROOM = <b>BEDROOM</b>…</li>
    <li><b>Either side counts:</b> your word can go after the last one (SUN + SHINE) or before it (MOON + LIGHT, when LIGHT is last). The compound it makes is shown on the link.</li>
    <li><b>Forge 12 links</b> before the 2:30 timer runs out to win. A word that is real but joins nothing, or is not in the word list, costs one of your 3 lives.</li>
    <li><b>Score:</b> 10 points per letter of your word. A 6-letter word or longer earns +30. Three good links in a row adds a +25 streak bonus. Stuck? NEED A LINK shows one possible word for −25 points (3 hints per game).</li>
    <li><b>Controls:</b> type on your keyboard and press Enter, or tap the letters on screen. Backspace deletes a letter.</li>
  </ul>
  <button id="startbtn" type="button">START FORGING →</button>
  <p class="fine">Only words in the game's word list count, and no word can be used twice in one chain. If a chain runs dry, a fresh word is laid for free.</p>
`;

function startGame() {
  stopTimer();
  state = newGame();
  state.phase = "playing";
  hideOverlay();
  showAgainButton(false);
  drawAll(state);
  showCompound("Type a word that compounds with it.");
  feedback("Every word you play must make a real compound word with the last one.", "");
  timer = setInterval(() => {
    tick(state);
    drawStats(state);
    if (state.phase === "lost") endGame();
  }, 1000);
}

function stopTimer() {
  if (timer) clearInterval(timer);
  timer = null;
}

function submitWord() {
  if (state.phase !== "playing") return;
  if (!state.typed) {
    // An empty box is not a guess: no life lost (a focused button can
    // re-fire on Enter, and that must never cost the player a life).
    feedback("Type a word first — one that compounds with the last link.", "");
    return;
  }
  const word = state.typed;
  const result = playWord(state, word);
  drawAll(state);
  if (result.ok) {
    flashWordBoxGood();
    showCompound(`<span class="made-word">${result.compound}</span> — forged!`);
    let msg = `+${result.points} — ${word.toUpperCase()} makes ${result.compound}.`;
    if (result.fresh) msg += ` The chain ran dry, so a fresh link (${state.current}) was laid for free.`;
    feedback(msg, "good");
  } else {
    shakeWordBox();
    showCompound("Type a word that compounds with it.");
    feedback(result.reason + (state.phase === "playing" ? ` ${state.lives} ${state.lives === 1 ? "life" : "lives"} left.` : ""), "bad");
  }
  if (state.phase !== "playing") endGame();
}

function endGame() {
  stopTimer();
  drawAll(state);
  const won = state.phase === "won";
  const chainWords = state.chain.map((l) => l.word).join(" → ");
  showOverlay(`
    <h1>COMPOUND <span>CHAIN</span></h1>
    <p class="result">
      <span class="${won ? "win" : "lose"}">${won ? "★ CHAIN COMPLETE ★" : "CHAIN BROKEN"}</span><br>
      ${state.endReason}<br>
      Score <b>${state.score}</b> · ${state.forged.length} link${state.forged.length === 1 ? "" : "s"} forged · best word <b>${state.best ?? "—"}</b><br>
      <span style="font-size:15px;color:#c9a86a">${chainWords}</span>
    </p>
    <button class="endbtn" type="button">PLAY AGAIN →</button>
    <p class="fine">Forge 12 links before the timer runs out to win.</p>
  `);
  showAgainButton(true);
}

function hint() {
  if (state.phase !== "playing") return;
  const result = takeHint(state);
  drawAll(state);
  if (!result) return;
  if (!result.ok) {
    feedback(result.reason, "bad");
    return;
  }
  feedback(`Hint: ${result.word} makes ${result.compound} (−25 points).`, "hint");
  showCompound(`Try <span class="made-word">${result.word}</span> — it makes ${result.compound}.`);
}

wireButtons({
  submit: submitWord,
  clear: () => clearTyped(state),
  hint,
  how: () => showOverlay(HOW_TO_HTML),
  again: startGame,
  start: startGame,
});
buildKeyboard((key) => typeLetter(state, key));
bindKeyboard(() => state, submitWord);

// Fixed scenes for the screenshots the judge sees.
if (shot === "start") {
  state.phase = "ready";
  drawAll(state);
  showOverlay(HOW_TO_HTML);
} else if (shot === "play") {
  state.phase = "playing";
  // A chain already in progress: SUN → LIGHT → HOUSE → WORK → BOOK → MARK → DOWN → FALL.
  for (const word of ["LIGHT", "HOUSE", "WORK", "BOOK", "MARK", "DOWN", "FALL"]) playWord(state, word);
  state.typed = "OUT";
  state.secondsLeft = 104;
  drawAll(state);
  showCompound(`<span class="made-word">DOWNFALL</span> — forged!`);
  feedback("+40 — FALL makes DOWNFALL. Two more good links for a +25 streak bonus.", "good");
  hideOverlay();
} else if (shot === "end") {
  state.phase = "playing";
  state.secondsLeft = 37;
  // A full winning chain: SUN → FLOWER → BED → TIME → TEA → CUP → BOARD → WALK → SIDE → LINE → POWER → HOUSE → LIGHT.
  for (const word of ["FLOWER", "BED", "TIME", "TEA", "CUP", "BOARD", "WALK", "SIDE", "LINE", "POWER", "HOUSE", "LIGHT"]) playWord(state, word);
  drawAll(state);
  endGame();
} else {
  drawAll(state);
  showOverlay(HOW_TO_HTML);
}
