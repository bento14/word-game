// Word Cascade — the entry program (Node 22, standard library only). It
// hands the game in: it copies game/ and screenshots/ from beside this file
// to /output and writes /output/dossier.json, the summary the judge reads,
// with the vendored make.fun library. Outside the grader,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Serve the game locally with `node serve.ts`, then open http://localhost:8080.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The gate's own caps: only text_max_bytes shapes the bytes; the others
// refuse an entry the scorer would refuse (more than 4 screenshots or one
// over 256 KiB; more than 993 files in game/ or 48 MiB of game files in all,
// or a path under game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  console.error(listProblems(out));
  process.exitCode = 1;
}

/** A short list of what looks wrong with the output dir, for local runs. */
function listProblems(dir: string): string {
  const problems: string[] = [];
  const gameDir = join(dir, 'game');
  const shotsDir = join(dir, 'screenshots');
  try {
    if (!lstatSync(gameDir).isDirectory()) problems.push('game/ is missing');
  } catch {
    problems.push('game/ is missing');
  }
  try {
    if (!existsSync(join(gameDir, 'index.html'))) problems.push('game/index.html is missing');
  } catch {
    problems.push('game/index.html is missing');
  }
  try {
    const shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.'));
    if (shots.length === 0) problems.push('screenshots/ holds no image');
    if (shots.length > 4) problems.push(`screenshots/ holds ${shots.length} files (max 4)`);
    for (const name of shots) {
      if (lstatSync(join(shotsDir, name)).size > 262144) {
        problems.push(`screenshots/${name} is over 256 KiB`);
      }
    }
  } catch {
    problems.push('screenshots/ is missing');
  }
  return problems.length === 0 ? '  (no obvious problem found locally)' : problems.map((p) => `  - ${p}`).join('\n');
}
