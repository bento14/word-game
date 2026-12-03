// Letterchain — draws the game state into the DOM. render.js never changes
// the rules: it reads a game object and paints exactly what it holds, so the
// same state always paints the same screen.

import { LETTER_POINTS, letterPoints } from './letters.js';
import { ROUND_SECONDS, SCREEN_OVER, SCREEN_PLAYING, SCREEN_TITLE, unusedRack } from './state.js';

const $ = (id) => document.getElementById(id);

const scoreEl = $('score');
const bestEl = $('best');
const wordCountEl = $('wordCount');
const timerBarEl = $('timerBar');
const timerTextEl = $('timerText');
const chainTrailEl = $('chainTrail');
const requiredLetterEl = $('requiredLetter');
const currentWordEl = $('currentWord');
const feedbackEl = $('feedback');
const rackEl = $('rack');
const titleOverlayEl = $('titleOverlay');
const endOverlayEl = $('endOverlay');
const titleBestEl = $('titleBest');
const endTitleEl = $('endTitle');
const finalScoreEl = $('finalScore');
const endStatsEl = $('endStats');
const endChainEl = $('endChain');
const pointsKeyEl = $('pointsKey');
const statusEl = $('status');

/** The letter-value key shown in the how-to panel, built once. */
export function renderPointsKey() {
  const groups = [
    ['1', 'AEIOULNSTR'],
    ['2', 'DG'],
    ['3', 'BCMP'],
    ['4', 'FHVWY'],
    ['5', 'K'],
    ['8', 'JX'],
    ['10', 'QZ'],
  ];
  pointsKeyEl.innerHTML = groups
    .map(([points, letters]) => `<div><b>${points} pt${points === '1' ? '' : 's'}</b> ${[...letters].join(' ')}</div>`)
    .join('');
}

/** Paint the whole board from the game state. */
export function render(game) {
  scoreEl.textContent = String(game.score);
  bestEl.textContent = String(game.best);
  wordCountEl.textContent = String(game.wordsPlayed.length);

  const fraction = Math.max(0, game.timeLeft / ROUND_SECONDS);
  timerBarEl.style.transform = `scaleX(${fraction})`;
  timerBarEl.classList.toggle('low', game.timeLeft <= 10 && game.screen === SCREEN_PLAYING);
  timerTextEl.textContent = String(Math.ceil(game.timeLeft));

  renderChain(game);
  requiredLetterEl.textContent = game.requiredLetter;
  renderCurrentWord(game);
  renderFeedback(game);
  renderRack(game);
  renderOverlays(game);
}

/** The chain trail: seed word, arrows, each played word with its points. */
function renderChain(game) {
  if (game.chain.length === 0) {
    chainTrailEl.innerHTML = '<span class="chain-empty">No chain yet — press Play.</span>';
    return;
  }
  const shown = game.chain.slice(-8);
  const parts = [];
  shown.forEach((entry, index) => {
    if (index > 0) parts.push('<span class="chain-arrow">→</span>');
    const latest = index === shown.length - 1 && !entry.seed;
    const points = entry.seed ? '' : `<span class="pts">+${entry.points}</span>`;
    parts.push(`<span class="chain-word${latest ? ' latest' : ''}">${entry.word}${points}</span>`);
  });
  const combo = game.combo >= 2
    ? `<div class="combo-line">🔥 Combo ×${game.combo} — every next word earns +${game.combo * 3} combo bonus</div>`
    : '<div class="combo-line"></div>';
  chainTrailEl.innerHTML = parts.join('') + combo;
}

/** The word being typed, one tile per letter, first letter highlighted. */
function renderCurrentWord(game) {
  if (game.current.length === 0) {
    currentWordEl.innerHTML = '<span class="cw-placeholder">Type a word from your rack…</span>';
    return;
  }
  currentWordEl.innerHTML = [...game.current]
    .map((letter, index) => `<span class="cw-letter${index === 0 ? ' first' : ''}">${letter}</span>`)
    .join('');
}

/** The feedback line under the word, coloured by its kind. */
function renderFeedback(game) {
  feedbackEl.textContent = game.feedback;
  feedbackEl.className = `feedback ${game.feedbackKind}`;
}

/** The rack: tiles the player can click, used ones dimmed. */
function renderRack(game) {
  const unused = unusedRack(game);
  const counts = {};
  rackEl.innerHTML = '';
  game.rack.forEach((letter) => {
    const used = (counts[letter] ?? 0) >= unused.filter((l) => l === letter).length;
    counts[letter] = (counts[letter] ?? 0) + 1;
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = `tile${used ? ' used' : ''}`;
    tile.dataset.letter = letter;
    tile.setAttribute('aria-label', `Tile ${letter}, ${letterPoints(letter)} points`);
    tile.innerHTML = `${letter}<span class="tile-pts">${letterPoints(letter)}</span>`;
    rackEl.appendChild(tile);
  });
}

/** Title and end overlays, shown by screen. */
function renderOverlays(game) {
  titleOverlayEl.classList.toggle('hidden', game.screen !== SCREEN_TITLE);
  endOverlayEl.classList.toggle('hidden', game.screen !== SCREEN_OVER);
  if (game.screen === SCREEN_TITLE) {
    titleBestEl.textContent = game.best > 0 ? `Your best chain so far: ${game.best} points.` : '';
  }
  if (game.screen === SCREEN_OVER) {
    endTitleEl.textContent = game.newBest
      ? 'Time! New best score! 🎉'
      : 'Time! The chain ends here.';
    finalScoreEl.textContent = String(game.score);
    endStatsEl.innerHTML = [
      [String(game.wordsPlayed.length), 'WORDS PLAYED'],
      [game.longestWord || '—', 'LONGEST WORD'],
      [`×${game.bestCombo}`, 'BEST COMBO'],
      [bestWordPoints(game), 'BEST SINGLE WORD'],
    ].map(([value, label]) => `<div class="es"><b>${value}</b><span>${label}</span></div>`).join('');
    endChainEl.innerHTML = game.chain.length > 0
      ? `<b>Your chain:</b> ${game.chain.map((entry) => entry.word).join(' → ')}`
      : '';
  }
}

/** The highest-scoring single word of the round, as "WORD +pts" or "—". */
function bestWordPoints(game) {
  if (game.wordsPlayed.length === 0) return '—';
  const best = game.wordsPlayed.reduce((a, b) => (a.points >= b.points ? a : b));
  return `${best.word} +${best.points}`;
}

/** Announce a line to screen readers. */
export function announce(text) {
  statusEl.textContent = text;
}

/** Shake the current-word box to mark a refused word. */
export function shakeCurrentWord() {
  currentWordEl.classList.remove('shake');
  void currentWordEl.offsetWidth;
  currentWordEl.classList.add('shake');
}

/** The points key data, for the dossier outline to name. */
export { LETTER_POINTS };
