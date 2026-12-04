// Last-Letter Bridge: the hand-in program (Node 22, standard library only).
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

mkdirSync(out, { recursive: true });
cpSync(join(here, "game"), join(out, "game"), { recursive: true });
mkdirSync(join(out, "screenshots"), { recursive: true });
if (existsSync(join(here, "screenshots"))) {
  cpSync(join(here, "screenshots"), join(out, "screenshots"), { recursive: true });
}

try {
  writeFileSync(join(out, "dossier.json"), buildDossier(out, caps));
  console.log("dossier.json written to", out);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; say what it was and fail, so a
  // local run shows the problem before the entry is ever submitted.
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
