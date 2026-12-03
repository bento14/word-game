// Word Cascade — input: pointer tracing across the grid, and the keyboard
// that types a word and lets the game find its path. Both feed the same
// state; render() is called after every change.

import { adjacent, onBoard } from './grid.js';
import {
  clearTrace, submitPath, submitTyped, useHint, useShuffle,
} from './state.js';
import { playBad, playGood, playPop } from './audio.js';

const $ = (id) => document.getElementById(id);

/** Read [row, col] off a tile element, or null. */
function cellOf(target) {
  const tile = target.closest ? target.closest('.cell') : null;
  if (!tile) return null;
  return [Number(tile.dataset.r), Number(tile.dataset.c)];
}

/** True when the cell can extend the current trace. */
function canExtend(game, cell) {
  if (!onBoard(cell[0], cell[1])) return false;
  if (game.path.some(([r, c]) => r === cell[0] && c === cell[1])) return false;
  if (game.path.length === 0) return true;
  const last = game.path[game.path.length - 1];
  return adjacent(last, cell);
}

/**
 * Wire every control. `redraw` repaints after a change; `onStart` begins a
 * round from the title or end screen.
 */
export function bindInput(game, redraw, onStart) {
  const gridEl = $('grid');
  let tracing = false;

  function startTrace(cell) {
    if (game.screen !== 'playing') return;
    tracing = true;
    game.hintPath = null;
    game.typed = '';
    if (canExtend(game, cell)) {
      game.path = [cell];
      playPop();
    }
    redraw();
  }

  function extendTrace(cell) {
    if (!tracing || game.screen !== 'playing') return;
    if (canExtend(game, cell)) {
      game.path.push(cell);
      playPop();
      redraw();
    }
  }

  function endTrace() {
    if (!tracing) return;
    tracing = false;
    if (game.path.length >= 3) {
      if (submitPath(game)) playGood();
      else playBad();
    } else {
      clearTrace(game);
    }
    redraw();
  }

  gridEl.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    const cell = cellOf(event.target);
    if (cell) startTrace(cell);
  });
  gridEl.addEventListener('pointerover', (event) => {
    const cell = cellOf(event.target);
    if (cell) extendTrace(cell);
  });
  window.addEventListener('pointerup', endTrace);
  gridEl.addEventListener('pointerleave', () => {
    // A drag that leaves the board keeps tracing until pointerup.
  });

  $('btnSubmit').addEventListener('click', () => {
    if (game.typed) {
      if (submitTyped(game, game.typed)) playGood();
      else playBad();
    } else if (submitPath(game)) playGood();
    else playBad();
    redraw();
  });
  $('btnClear').addEventListener('click', () => {
    clearTrace(game);
    redraw();
  });
  $('btnHint').addEventListener('click', () => {
    if (useHint(game)) playGood();
    else playBad();
    redraw();
  });
  $('btnShuffle').addEventListener('click', () => {
    if (useShuffle(game)) playGood();
    else playBad();
    redraw();
  });
  $('btnPlay').addEventListener('click', onStart);
  $('btnAgain').addEventListener('click', onStart);

  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (game.screen !== 'playing') {
      if ((event.key === 'Enter' || event.key === ' ') && game.screen !== 'playing') {
        event.preventDefault();
        onStart();
      }
      return;
    }
    const key = event.key;
    if (/^[a-zA-Z]$/.test(key)) {
      if (game.path.length > 0) clearTrace(game);
      if (game.typed.length < 7) game.typed += key.toUpperCase();
      redraw();
    } else if (key === 'Backspace') {
      if (game.typed) {
        game.typed = game.typed.slice(0, -1);
      } else {
        game.path = game.path.slice(0, -1);
      }
      redraw();
    } else if (key === 'Enter') {
      if (game.typed) {
        if (submitTyped(game, game.typed)) playGood();
        else playBad();
      } else if (submitPath(game)) playGood();
      else playBad();
      redraw();
    } else if (key === 'Escape') {
      clearTrace(game);
      redraw();
    } else if (key === 'h' || key === 'H') {
      if (useHint(game)) playGood();
      else playBad();
      redraw();
    } else if (key === 's' || key === 'S') {
      if (useShuffle(game)) playGood();
      else playBad();
      redraw();
    }
  });
}
