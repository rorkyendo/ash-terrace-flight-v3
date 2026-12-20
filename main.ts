// Ash Terrace hand-in program: copies game/ and screenshots/ to the output
// directory and writes dossier.json with the kit's buildDossier. Deterministic:
// sorted file order, no timestamps, no randomness — two runs write identical bytes.
import { copyFileSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

function copyTreeSorted(sourceDir: string, targetDir: string): number {
  let copied = 0;
  const entries = readdirSync(sourceDir).sort();
  for (const entry of entries) {
    const source = join(sourceDir, entry);
    const target = join(targetDir, entry);
    if (statSync(source).isDirectory()) {
      mkdirSync(target, { recursive: true });
      copied += copyTreeSorted(source, target);
    } else {
      mkdirSync(dirname(target), { recursive: true });
      copyFileSync(source, target);
      copied += 1;
    }
  }
  return copied;
}

mkdirSync(outputDir, { recursive: true });
const gameFiles = copyTreeSorted(join(repoRoot, "game"), join(outputDir, "game"));
const shotFiles = copyTreeSorted(join(repoRoot, "screenshots"), join(outputDir, "screenshots"));

const dossier = buildDossier(repoRoot, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outputDir, "dossier.json"), dossier);
console.log(`ash-terrace: copied ${gameFiles} game files, ${shotFiles} screenshots, dossier ${dossier.length} bytes`);
