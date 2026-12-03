// Letterchain — keyboard and mouse input. input.js translates gestures into
// state calls and hands the sounds and the shake back to main.js; it never
// decides the rules itself.

import {
  SCREEN_PLAYING, backspace, clearCurrent, redrawRack, shuffleRack,
  skipLetter, submitWord, typeLetter,
} from './state.js';
import { playBad, playClick, playGood, unlockAudio } from './audio.js';
import { shakeCurrentWord } from './render.js';

/**
 * Wire every control to the game. `onChange` runs after each action so the
 * caller can re-render; `onPlay` starts a round from the overlays.
 */
export function bindInput(game, onChange, onPlay) {
  const rackEl = document.getElementById('rack');
  const submit = () => {
    if (game.screen !== SCREEN_PLAYING) return;
    const result = submitWord(game);
    if (result.ok) playGood();
    else {
      playBad();
      shakeCurrentWord();
    }
    onChange();
  };

  document.getElementById('btnSubmit').addEventListener('click', () => {
    unlockAudio();
    submit();
  });
  document.getElementById('btnShuffle').addEventListener('click', () => {
    unlockAudio();
    shuffleRack(game);
    playClick();
    onChange();
  });
  document.getElementById('btnRedraw').addEventListener('click', () => {
    unlockAudio();
    redrawRack(game);
    playClick();
    onChange();
  });
  document.getElementById('btnSkip').addEventListener('click', () => {
    unlockAudio();
    skipLetter(game);
    playClick();
    onChange();
  });
  document.getElementById('btnPlay').addEventListener('click', () => {
    unlockAudio();
    onPlay();
  });
  document.getElementById('btnAgain').addEventListener('click', () => {
    unlockAudio();
    onPlay();
  });

  // Clicking a rack tile types its letter; clicking a used tile does nothing.
  rackEl.addEventListener('click', (event) => {
    const tile = event.target.closest('.tile');
    if (tile === null || tile.classList.contains('used')) return;
    unlockAudio();
    if (typeLetter(game, tile.dataset.letter)) playClick();
    onChange();
  });

  document.addEventListener('keydown', (event) => {
    if (game.screen === SCREEN_PLAYING) {
      if (event.key === 'Enter') {
        event.preventDefault();
        submit();
      } else if (event.key === 'Backspace') {
        event.preventDefault();
        backspace(game);
        onChange();
      } else if (event.key === 'Escape') {
        clearCurrent(game);
        onChange();
      } else if (/^[a-zA-Z]$/.test(event.key)) {
        if (typeLetter(game, event.key)) playClick();
        onChange();
      } else if (event.key === 's' || event.key === 'S') {
        shuffleRack(game);
        playClick();
        onChange();
      } else if (event.key === 'r' || event.key === 'R') {
        redrawRack(game);
        playClick();
        onChange();
      }
    } else if (event.key === 'Enter') {
      // Enter on either overlay starts (or restarts) a round.
      event.preventDefault();
      unlockAudio();
      onPlay();
    }
  });
}
