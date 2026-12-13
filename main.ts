// main.ts — hands Lumen Delve in for the make.fun roguelike deckbuilder bounty.
// Copies game/ and screenshots/ from this repository into the output directory
// and writes /output/dossier.json with buildDossier from vendor/makefun-game.ts.
// Standard library only; runs on Node 22 with no network.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyEntry(name: string): void {
  cpSync(join(REPO_ROOT, name), join(OUTPUT_DIR, name), { recursive: true });
}

function main(): void {
  mkdirSync(OUTPUT_DIR, { recursive: true });
  copyEntry('game');
  copyEntry('screenshots');
  let dossier: Uint8Array;
  try {
    dossier = buildDossier(REPO_ROOT, CAPS);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`dossier error [${err.limit}]: ${err.message}`);
      process.exit(1);
    }
    throw err;
  }
  writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossier);
  console.log(`wrote ${join(OUTPUT_DIR, 'dossier.json')} (${dossier.length} bytes)`);
}

main();
