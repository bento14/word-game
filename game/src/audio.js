// Word Cascade — tiny synthesized sounds, WebAudio only, no audio files.
// The context is created on the first user gesture; before that every
// call is a silent no-op, so autoplay policies never complain.

let context = null;

/** The shared AudioContext, or null before the first gesture. */
function audio() {
  if (typeof window === 'undefined') return null;
  if (!context) {
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
    } catch {
      return null;
    }
  }
  if (context.state === 'suspended') context.resume().catch(() => {});
  return context;
}

/** One short tone: frequency, seconds, shape, and loudness. */
function tone(freq, seconds, type = 'sine', gain = 0.08) {
  const ctx = audio();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + seconds);
    osc.connect(amp).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + seconds);
  } catch {
    // Sound is garnish; a failure here must never break the game.
  }
}

/** A tile joins the trace. */
export function playPop() {
  tone(620, 0.06, 'triangle', 0.05);
}

/** A word scored. */
export function playGood() {
  tone(523, 0.09, 'sine', 0.09);
  setTimeout(() => tone(784, 0.12, 'sine', 0.09), 70);
}

/** A word was refused. */
export function playBad() {
  tone(160, 0.15, 'sawtooth', 0.05);
}

/** A level-up: a little rising run. */
export function playLevel() {
  [440, 554, 659, 880].forEach((freq, i) => {
    setTimeout(() => tone(freq, 0.1, 'sine', 0.08), i * 80);
  });
}

/** The round is over. */
export function playEnd() {
  [392, 330, 262].forEach((freq, i) => {
    setTimeout(() => tone(freq, 0.16, 'sine', 0.08), i * 120);
  });
}
