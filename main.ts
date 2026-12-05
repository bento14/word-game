// Compound Chain: the hand-in program (Node 22, standard library only).
// The game is the static files in game/ beside this file, and the screenshots
// in screenshots/. This program copies both into /output (or
// MAKEFUN_OUTPUT_DIR outside the grader) and writes /output/dossier.json with
// the vendored make.fun library, so the gate can check the entry exactly as
// the scorer will. Run it locally first to catch a refusal before submitting:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildDossier,
  DossierError,
  type DossierCaps,
} from "./vendor/makefun-game.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// The scorer's own caps for this bounty: the text cap shapes the dossier's
// bytes, the rest refuse an entry the scorer would refuse (too many or too
// big screenshots, too many game files or bytes, a path too long).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function fail(message: string): never {
  console.error(`compound-chain: ${message}`);
  process.exit(1);
}

const gameDir = join(here, "game");
const shotsDir = join(here, "screenshots");
if (!existsSync(gameDir)) fail("game/ is missing from the repository");
if (!existsSync(shotsDir)) fail("screenshots/ is missing from the repository");
if (!existsSync(join(gameDir, "index.html"))) fail("game/index.html is missing");

mkdirSync(out, { recursive: true });
cpSync(gameDir, join(out, "game"), { recursive: true });
cpSync(shotsDir, join(out, "screenshots"), { recursive: true });

try {
  // buildDossier reads game/ and screenshots/ out of the directory it is
  // handed (here, the /output we just filled) and returns the dossier bytes.
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, "dossier.json"), dossier);
  // Self-check: build it a second time and make sure the file we wrote is
  // byte for byte what the library writes, so a partial or stale write is
  // caught here instead of by the gate.
  const again = buildDossier(out, caps);
  const same = dossier.length === again.length && dossier.every((byte, i) => byte === again[i]);
  if (!same) fail("dossier.json does not match a fresh buildDossier run");
} catch (error) {
  if (error instanceof DossierError) fail(error.message);
  throw error;
}

console.log("compound-chain: wrote /output with game/, screenshots/ and dossier.json");
