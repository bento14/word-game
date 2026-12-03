// Letterchain — letter values, the tile bag, and the seeded random source.
// Every random draw in a round comes from one mulberry32 stream, so a seed
// replays the same rack, the same seed word and the same refill tiles.

/** Scrabble-style point value of one letter. */
export const LETTER_POINTS = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1,
  M: 3, N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8,
  Y: 4, Z: 10,
};

/** The tile bag: one string, each letter repeated by its Scrabble frequency. */
export const TILE_BAG =
  'AAAAAAAAABBCCDDDDEEEEEEEEEEEEFFGGGHHIIIIIIIIIJKLLLLMMNNNNNNOOOOOOOOPPQRRRRRRSSSSTTTTTTUUUUVVWWXYYZ';

/** The vowels, used to guarantee a playable rack. */
export const VOWELS = 'AEIOU';

/** Points of a single letter, 0 for anything outside A-Z. */
export function letterPoints(letter) {
  return LETTER_POINTS[letter] ?? 0;
}

/**
 * mulberry32: a small deterministic generator. `seed` is any integer; the same
 * seed always yields the same stream, which is what makes screenshot scenes
 * and replays reproducible.
 */
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** An integer in [0, n) from the stream. */
export function randomInt(rng, n) {
  return Math.floor(rng() * n);
}

/** One tile drawn from the bag. */
export function drawTile(rng) {
  return TILE_BAG[randomInt(rng, TILE_BAG.length)];
}

/**
 * Draw a fresh rack of `size` tiles. At least two of them are vowels, so the
 * rack is almost always playable, and no letter appears more than twice —
 * a rack of seven E's is no fun for anyone.
 */
export function drawRack(rng, size = 7) {
  const rack = [];
  const counts = {};
  while (rack.length < size) {
    const letter = drawTile(rng);
    const count = counts[letter] ?? 0;
    if (count >= 2) continue;
    counts[letter] = count + 1;
    rack.push(letter);
  }
  const vowelCount = rack.filter((letter) => VOWELS.includes(letter)).length;
  if (vowelCount < 2) {
    // Swap two consonants for vowels, keeping the rack drawable and fair.
    let swapped = 0;
    for (let i = 0; i < rack.length && swapped < 2 - vowelCount; i += 1) {
      if (VOWELS.includes(rack[i])) continue;
      const vowel = VOWELS[randomInt(rng, VOWELS.length)];
      counts[rack[i]] -= 1;
      rack[i] = vowel;
      swapped += 1;
    }
  }
  return rack;
}

/** A shuffled copy of an array, using the same stream. */
export function shuffleCopy(rng, items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = randomInt(rng, i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Count how many of each letter a rack (or a word) holds. */
export function letterCounts(letters) {
  const counts = {};
  for (const letter of letters) counts[letter] = (counts[letter] ?? 0) + 1;
  return counts;
}

/**
 * Make sure `rack` holds at least one `letter`, swapping it in for a random
 * other tile when it does not. The chain rule demands a word starting with
 * the required letter, so a rack without it is a dead end — this keeps every
 * rack playable.
 */
export function ensureLetter(rack, letter, rng) {
  if (rack.includes(letter)) return rack;
  const copy = [...rack];
  const index = randomInt(rng, copy.length);
  copy[index] = letter;
  return copy;
}
