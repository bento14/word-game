// Word Cascade — letter values, the tile bag, and the seeded random source.
// Every random draw in a round comes from one seeded stream, so a seed
// replays the same grid, the same gold tiles and the same refill letters.

/** Scrabble-style point value of one letter. */
export const LETTER_POINTS = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1,
  M: 3, N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8,
  Y: 4, Z: 10,
};

/**
 * The tile bag: each letter repeated by its English frequency, so the grid
 * feels like real letters instead of uniform noise. Vowels are plentiful
 * enough that a 5x5 grid almost always holds a word.
 */
export const TILE_BAG =
  'AAAAAAAAABBCCDDDDEEEEEEEEEEEEFFGGGHHIIIIIIIIIJKLLLLMMNNNNNNOOOOOOOOPPQRRRRRRSSSSTTTTTTUUUUVVWWXYYZ';

/** The vowels, used to keep every grid playable. */
export const VOWELS = 'AEIOU';

/** Points of a single letter, 0 for anything outside A-Z. */
export function letterPoints(letter) {
  return LETTER_POINTS[letter] ?? 0;
}

/**
 * A small deterministic generator (splitmix-style). The same seed always
 * yields the same stream, which is what makes screenshot scenes and
 * replays reproducible.
 */
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a |= 0;
    a = (a + 0x9e3779b9) | 0;
    let t = Math.imul(a ^ (a >>> 16), 0x21f0aaad);
    t = Math.imul(t ^ (t >>> 15), 0x735a2d97);
    return ((t ^ (t >>> 15)) >>> 0) / 4294967296;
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

/** A shuffled copy of an array, using the same stream. */
export function shuffleCopy(rng, items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = randomInt(rng, i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Count how many of each letter a list of tiles holds. */
export function letterCounts(letters) {
  const counts = {};
  for (const letter of letters) counts[letter] = (counts[letter] ?? 0) + 1;
  return counts;
}
