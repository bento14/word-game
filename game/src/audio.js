// Letterchain — tiny sounds, synthesized with WebAudio so the game ships no
// audio files at all. All of it is optional: a browser without audio, or a
// player who never interacts, simply plays silent.

let context = null;

/** The shared AudioContext, created on the first user gesture. */
function audioContext() {
  if (context !== null) return context;
  try {
    const Ctor = window.AudioContext ?? window.webkitAudioContext;
    context = Ctor ? new Ctor() : null;
  } catch {
    context = null;
  }
  return context;
}

/** One short tone: `freq` in Hz, `seconds` long, `type` an oscillator shape. */
function blip(freq, seconds, type = 'sine', when = 0) {
  const ctx = audioContext();
  if (ctx === null) return;
  try {
    if (ctx.state === 'suspended') void ctx.resume();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, ctx.currentTime + when);
    gain.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + when + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + when + seconds);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime + when);
    osc.stop(ctx.currentTime + when + seconds + 0.05);
  } catch {
    // Sound is garnish; a failure here must never break the game.
  }
}

/** Unlock audio on a gesture, so later blips are allowed to sound. */
export function unlockAudio() {
  audioContext();
}

/** A soft click for typing and tile taps. */
export function playClick() {
  blip(660, 0.06, 'triangle');
}

/** Two rising notes for a word well played. */
export function playGood() {
  blip(523, 0.12, 'sine');
  blip(784, 0.16, 'sine', 0.09);
}

/** One low note for a word the chain refuses. */
export function playBad() {
  blip(180, 0.18, 'sawtooth');
}

/** A little fanfare for the end of a round. */
export function playEnd() {
  blip(523, 0.14, 'sine');
  blip(659, 0.14, 'sine', 0.12);
  blip(784, 0.22, 'sine', 0.24);
}
