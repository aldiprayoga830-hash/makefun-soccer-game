// make.fun entrypoint: copy game/ and screenshots/ into the output directory
// and write dossier.json. Node 22 standard library only, no network.
import { cp, mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

async function main(): Promise<void> {
  await mkdir(out, { recursive: true });
  await cp(join(here, 'game'), join(out, 'game'), { recursive: true });
  await cp(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  const dossier = buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  });
  await writeFile(join(out, 'dossier.json'), dossier);
  console.log('Ember League packaged into ' + out);
}

main().catch((err: unknown) => {
  console.error('Failed to package Ember League:', err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
