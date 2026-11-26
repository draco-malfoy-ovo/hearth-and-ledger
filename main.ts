// main.ts — the hand-in program for Hearth & Ledger (Node 22, stdlib only).
//
// The entry itself is the static site under app/: plain files a browser
// opens at app/index.html and runs with no network at all. This program
// does the delivery work only — it copies app/ and screenshots/ into
// the output directory and writes dossier.json there using the kit's
// vendored buildDossier, so the dossier bytes are exactly the ones the
// scorer rebuilds from the same files. vendor/makefun-frontend.ts is
// the kit's copy and is deliberately left untouched.
//
// Outside the grader the output directory is named by
// MAKEFUN_OUTPUT_DIR; inside it is /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outDir, { recursive: true });
cpSync(join(here, 'app'), join(outDir, 'app'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

// The limits handed to buildDossier are the scorer's caps, restated so
// an oversized entry fails here first: 993 files / 16 MiB under app/,
// at most 4 screenshots of 256 KiB each, dossier text capped at 160 KiB.
const dossierBytes = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
});
writeFileSync(join(outDir, 'dossier.json'), dossierBytes);
