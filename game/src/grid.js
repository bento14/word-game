// Word Cascade — the grid: a 5x5 board of letter tiles, the paths a word
// can trace across it, and the cascade that follows a played word: the
// played tiles pop, the letters above fall, and fresh letters rain in.
//
// A cell is { letter, gold }: gold tiles pay double letter points. A path
// is a list of [row, col] cells, each step to one of the 8 neighbours,
// never reusing a cell.

import { WORD_SET } from './words.js';
import { drawTile, makeRng, randomInt, shuffleCopy } from './letters.js';

/** The board is this many tiles on a side. */
export const GRID_SIZE = 5;
/** Fresh letters rain in gold this often (about 1 in 8). */
export const GOLD_CHANCE = 0.12;
/** The opening board starts with this many gold tiles. */
export const OPENING_GOLD = 3;

/** All 8 neighbour offsets (orthogonal and diagonal). */
const NEIGHBOURS = [
  [-1, -1], [-1, 0], [-1, 1],
  [0, -1], [0, 1],
  [1, -1], [1, 0], [1, 1],
];

/** True when [r, c] is a cell on the board. */
export function onBoard(r, c) {
  return r >= 0 && r < GRID_SIZE && c >= 0 && c < GRID_SIZE;
}

/** True when two cells touch (8-way), false for the same cell. */
export function adjacent(a, b) {
  const dr = Math.abs(a[0] - b[0]);
  const dc = Math.abs(a[1] - b[1]);
  return dr <= 1 && dc <= 1 && (dr !== 0 || dc !== 0);
}

/** The word spelled by a path over the grid, as one string. */
export function wordOfPath(grid, path) {
  return path.map(([r, c]) => grid[r][c].letter).join('');
}

/** The cells of a path, in path order. */
export function cellsOfPath(grid, path) {
  return path.map(([r, c]) => grid[r][c]);
}

/**
 * Depth-first search for an adjacent path spelling `word` over the grid.
 * Returns the path ([r, c] pairs) or null when no path spells it. The search
 * tries cells in reading order, so the same grid and word always find the
 * same path — the type-to-play keyboard feature depends on that.
 */
export function findPath(grid, word) {
  const letters = [...word];
  const used = Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(false));
  const path = [];

  function walk(r, c, i) {
    if (grid[r][c].letter !== letters[i] || used[r][c]) return null;
    used[r][c] = true;
    path.push([r, c]);
    if (i === letters.length - 1) return [...path];
    for (const [dr, dc] of NEIGHBOURS) {
      const nr = r + dr;
      const nc = c + dc;
      if (!onBoard(nr, nc)) continue;
      const found = walk(nr, nc, i + 1);
      if (found) return found;
    }
    path.pop();
    used[r][c] = false;
    return null;
  }

  for (let r = 0; r < GRID_SIZE; r += 1) {
    for (let c = 0; c < GRID_SIZE; c += 1) {
      if (grid[r][c].letter !== letters[0]) continue;
      const found = walk(r, c, 0);
      if (found) return found;
    }
  }
  return null;
}

/**
 * The longest dictionary word the grid can spell, longest first, ties broken
 * alphabetically so the answer is stable. Returns { word, path } or null.
 * Used for the hint button and for proving a fresh grid is playable.
 */
export function findPlayableWord(grid, words) {
  const byLength = [...words].sort((a, b) => b.length - a.length || a.localeCompare(b));
  for (const word of byLength) {
    const path = findPath(grid, word);
    if (path) return { word, path };
  }
  return null;
}

/** True when the grid holds at least one playable word. */
export function hasPlayableWord(grid, words) {
  return findPlayableWord(grid, words) !== null;
}

/** One fresh letter, gold sometimes, drawn from the stream. */
function freshCell(rng) {
  return { letter: drawTile(rng), gold: rng() < GOLD_CHANCE };
}

/**
 * A fresh board: 25 tiles from the bag, a few of them gold, and guaranteed
 * to hold at least one playable word. When a random board offers nothing,
 * a word is planted along a random adjacent path and the rest filled in —
 * a dead board is never the player's fault.
 */
export function makeGrid(seed, words) {
  const rng = makeRng(seed);
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const grid = [];
    for (let r = 0; r < GRID_SIZE; r += 1) {
      const row = [];
      for (let c = 0; c < GRID_SIZE; c += 1) row.push(freshCell(rng));
      grid.push(row);
    }
    // Keep the opening board's gold count readable: exactly a few.
    let gold = 0;
    for (let r = 0; r < GRID_SIZE; r += 1) {
      for (let c = 0; c < GRID_SIZE; c += 1) {
        if (grid[r][c].gold) gold += 1;
      }
    }
    if (gold > OPENING_GOLD + 1) {
      const goldCells = [];
      for (let r = 0; r < GRID_SIZE; r += 1) {
        for (let c = 0; c < GRID_SIZE; c += 1) {
          if (grid[r][c].gold) goldCells.push([r, c]);
        }
      }
      for (const [r, c] of shuffleCopy(rng, goldCells).slice(OPENING_GOLD)) {
        grid[r][c].gold = false;
      }
    }
    if (hasPlayableWord(grid, words)) return { grid, rng };
  }
  // Fallback: plant a word, then fill the rest at random.
  const grid = [];
  for (let r = 0; r < GRID_SIZE; r += 1) {
    const row = [];
    for (let c = 0; c < GRID_SIZE; c += 1) row.push(freshCell(rng));
    grid.push(row);
  }
  const plant = words.filter((w) => w.length >= 4 && w.length <= 5)[randomInt(rng, 200)];
  const startR = randomInt(rng, GRID_SIZE);
  const startC = randomInt(rng, GRID_SIZE);
  const path = [[startR, startC]];
  const used = new Set([`${startR},${startC}`]);
  let r = startR;
  let c = startC;
  for (let i = 1; i < plant.length; i += 1) {
    const options = NEIGHBOURS
      .map(([dr, dc]) => [r + dr, c + dc])
      .filter(([nr, nc]) => onBoard(nr, nc) && !used.has(`${nr},${nc}`));
    if (options.length === 0) break;
    const [nr, nc] = options[randomInt(rng, options.length)];
    path.push([nr, nc]);
    used.add(`${nr},${nc}`);
    r = nr;
    c = nc;
  }
  if (path.length === plant.length) {
    path.forEach(([pr, pc], i) => {
      grid[pr][pc] = { letter: plant[i], gold: false };
    });
  }
  return { grid, rng };
}

/**
 * The cascade: remove the played path's cells, let the letters above fall
 * into each gap, and rain fresh letters into the top. Returns the new grid
 * (a fresh copy — the old one is never mutated in place).
 */
export function cascadeGrid(grid, path, rng) {
  const next = grid.map((row) => row.map((cell) => ({ ...cell })));
  const doomed = new Set(path.map(([r, c]) => `${r},${c}`));
  for (let c = 0; c < GRID_SIZE; c += 1) {
    const kept = [];
    for (let r = GRID_SIZE - 1; r >= 0; r -= 1) {
      if (!doomed.has(`${r},${c}`)) kept.push(next[r][c]);
    }
    let r = GRID_SIZE - 1;
    for (const cell of kept) {
      next[r][c] = cell;
      r -= 1;
    }
    while (r >= 0) {
      next[r][c] = freshCell(rng);
      r -= 1;
    }
  }
  return next;
}

/** Reshuffle the board's letters among its cells (gold stays where it is). */
export function shuffleGrid(grid, rng) {
  const letters = [];
  for (let r = 0; r < GRID_SIZE; r += 1) {
    for (let c = 0; c < GRID_SIZE; c += 1) letters.push(grid[r][c].letter);
  }
  const mixed = shuffleCopy(rng, letters);
  const next = grid.map((row) => row.map((cell) => ({ ...cell })));
  let i = 0;
  for (let r = 0; r < GRID_SIZE; r += 1) {
    for (let c = 0; c < GRID_SIZE; c += 1) {
      next[r][c].letter = mixed[i];
      i += 1;
    }
  }
  return next;
}

/** The board as plain letters, for tests and the autopilot. */
export function gridLetters(grid) {
  return grid.map((row) => row.map((cell) => cell.letter).join('')).join('\n');
}

/** Every dictionary word, as a set, for O(1) validation. */
export { WORD_SET };
