// Word Cascade — the entry point: read ?shot= and ?seed=, build the game,
// wire input, and run the clock. In shot mode the scene is staged once and
// the clock never runs, so a screenshot always catches the same frame.

import { createGame, startRound, tick } from './state.js';
import { render, renderPointsKey } from './render.js';
import { bindInput } from './input.js';
import { stageShot } from './shots.js';
import { playEnd, playLevel } from './audio.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') ?? '1') || 1;

const game = shot !== null ? stageShot(shot, seed) : createGame(seed);
renderPointsKey();
render(game);

let lastTime = performance.now();
let endSoundPlayed = game.screen === 'over';
let lastLevel = game.level;

function frame(now) {
  const dt = Math.min(0.25, (now - lastTime) / 1000);
  lastTime = now;
  if (shot === null) {
    const wasPlaying = game.screen === 'playing';
    tick(game, dt);
    if (game.level > lastLevel) {
      lastLevel = game.level;
      playLevel();
    }
    if (wasPlaying && game.screen === 'over' && !endSoundPlayed) {
      endSoundPlayed = true;
      playEnd();
    }
    render(game);
  }
  requestAnimationFrame(frame);
}

bindInput(game, () => render(game), () => {
  startRound(game);
  endSoundPlayed = false;
  lastLevel = game.level;
  lastTime = performance.now();
  render(game);
});

requestAnimationFrame(frame);
