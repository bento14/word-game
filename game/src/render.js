// Word Cascade — draws the state into the DOM. The grid is built once and
// updated in place, so a pointer drag across tiles never loses its target
// to a rebuild; everything else is plain text and class updates.

import { GRID_SIZE } from './grid.js';
import { currentWord } from './state.js';
import { LETTER_POINTS } from './letters.js';
import { HINT_COST, SHUFFLE_COST } from './rules.js';

const $ = (id) => document.getElementById(id);

let gridBuilt = false;

/** Build the 25 tile buttons once, in reading order. */
function buildGrid() {
  const gridEl = $('grid');
  gridEl.textContent = '';
  for (let r = 0; r < GRID_SIZE; r += 1) {
    for (let c = 0; c < GRID_SIZE; c += 1) {
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'cell';
      tile.dataset.r = String(r);
      tile.dataset.c = String(c);
      tile.setAttribute('aria-label', `tile row ${r + 1} column ${c + 1}`);
      gridEl.appendChild(tile);
    }
  }
  gridBuilt = true;
}

/** The point values, as a legend under the how-to panel. */
export function renderPointsKey() {
  const el = $('pointsKey');
  if (!el) return;
  const letters = Object.keys(LETTER_POINTS).sort();
  el.innerHTML = '<b>Letter values:</b> ' + letters
    .map((letter) => `${letter}<sub>${LETTER_POINTS[letter]}</sub>`)
    .join(' ') + ' — gold tiles pay double.';
}

/** Draw the whole game state. Cheap enough to run every frame. */
export function render(game) {
  if (!gridBuilt) buildGrid();

  $('score').textContent = String(game.score);
  $('best').textContent = String(game.best);
  $('wordCount').textContent = String(game.wordsFound);
  $('level').textContent = String(game.level);
  const streakEl = $('streak');
  streakEl.textContent = game.streak > 1 ? `×${game.streak}` : '×1';
  streakEl.classList.toggle('hot', game.streak >= 3);
  const streakBar = $('streakBar');
  if (streakBar) {
    streakBar.style.width = `${(game.streakTimer / 8) * 100}%`;
  }
  const seconds = Math.max(0, Math.ceil(game.timeLeft));
  $('timerText').textContent = String(seconds);
  $('timerBar').style.width = `${Math.max(0, (game.timeLeft / game.timeMax) * 100)}%`;
  $('timerBar').classList.toggle('low', game.timeLeft <= 10 && game.screen === 'playing');

  const word = currentWord(game);
  const wordEl = $('currentWord');
  wordEl.textContent = word || '—';
  wordEl.classList.toggle('empty', word === '');
  const feedback = $('feedback');
  feedback.textContent = game.feedback;
  feedback.className = `feedback${game.feedbackKind ? ` ${game.feedbackKind}` : ''}`;

  // The trail of words already played, newest first.
  const trail = $('trail');
  trail.textContent = '';
  for (const entry of game.trail) {
    const chip = document.createElement('span');
    chip.className = 'trail-chip';
    chip.textContent = `${entry.word} +${entry.points}`;
    trail.appendChild(chip);
  }
  if (game.trail.length === 0) {
    const none = document.createElement('span');
    none.className = 'trail-none';
    none.textContent = 'No words yet — trace one!';
    trail.appendChild(none);
  }

  // The last play's breakdown.
  const last = $('lastScore');
  if (last) {
    last.textContent = game.lastScore
      ? `Last: ${game.lastScore.base} base${game.lastScore.goldCount > 0 ? ` (${game.lastScore.goldCount} gold)` : ''}${game.lastScore.lengthBonus > 0 ? ` +${game.lastScore.lengthBonus} long` : ''} ×${game.lastScore.streak} = ${game.lastScore.total}`
      : 'Play a word to score.';
  }

  // Hint + shuffle buttons: label the price, disable when unaffordable.
  const hintBtn = $('btnHint');
  hintBtn.textContent = `Hint −${HINT_COST}`;
  hintBtn.disabled = game.score < HINT_COST || game.screen !== 'playing';
  const shuffleBtn = $('btnShuffle');
  shuffleBtn.textContent = `Shuffle −${SHUFFLE_COST}`;
  shuffleBtn.disabled = game.score < SHUFFLE_COST || game.screen !== 'playing';
  $('btnSubmit').disabled = game.screen !== 'playing';
  $('btnClear').disabled = game.screen !== 'playing';

  // The grid: letter, gold, traced, hinted.
  const traced = new Set(game.path.map(([r, c]) => `${r},${c}`));
  const hinted = new Set((game.hintPath ?? []).map(([r, c]) => `${r},${c}`));
  const cells = document.querySelectorAll('#grid .cell');
  cells.forEach((tile) => {
    const r = Number(tile.dataset.r);
    const c = Number(tile.dataset.c);
    const cell = game.grid[r][c];
    const letter = tile.querySelector('.letter');
    if (letter) {
      letter.textContent = cell.letter;
    } else {
      tile.textContent = '';
      const letterEl = document.createElement('span');
      letterEl.className = 'letter';
      letterEl.textContent = cell.letter;
      const valueEl = document.createElement('span');
      valueEl.className = 'value';
      valueEl.textContent = String(LETTER_POINTS[cell.letter] ?? 0);
      tile.append(letterEl, valueEl);
    }
    const valueEl = tile.querySelector('.value');
    if (valueEl) valueEl.textContent = String(LETTER_POINTS[cell.letter] ?? 0);
    tile.classList.toggle('gold', cell.gold);
    tile.classList.toggle('traced', traced.has(`${r},${c}`));
    tile.classList.toggle('hinted', hinted.has(`${r},${c}`));
    tile.dataset.letter = cell.letter;
  });

  // Overlays.
  $('titleOverlay').classList.toggle('hidden', game.screen !== 'title');
  $('endOverlay').classList.toggle('hidden', game.screen !== 'over');
  if (game.screen === 'over') {
    $('finalScore').textContent = String(game.score);
    $('endStats').textContent =
      `${game.wordsFound} words · best ${game.bestWord || '—'} (${game.best}) · ` +
      `longest ${game.longestWord || '—'} · level ${game.level} · ${game.cascades} cascades`;
    const endWords = $('endWords');
    endWords.textContent = '';
    for (const entry of [...game.trail].reverse()) {
      const chip = document.createElement('span');
      chip.className = 'trail-chip';
      chip.textContent = `${entry.word} +${entry.points}`;
      endWords.appendChild(chip);
    }
    $('endTitle').textContent = game.score >= 200
      ? 'A fine cascade — the board bows to you.'
      : 'Time! The letters settle.';
  }
  if (game.screen === 'title') {
    const best = $('titleBest');
    if (best) {
      best.textContent = game.best > 0
        ? `Last round: ${game.score} points, best word ${game.bestWord}.`
        : 'First time? The rules are right below — 90 seconds, go.';
    }
  }
}
