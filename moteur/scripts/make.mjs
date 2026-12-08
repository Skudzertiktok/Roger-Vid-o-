// Fabrique un épisode de bout en bout : voix -> montage -> musique -> rendu -> rangement.
// Usage : node scripts/make.mjs <episode> [--frames <dossier>]
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");   // marche aussi avec espaces et accents
const [EP, ...rest] = process.argv.slice(2);
if (!EP) { console.error("Indique l'épisode, par ex. : npm run video -- ep01-site-pas-ia"); process.exit(1); }
// « ranger » copie la vidéo finie et sa description dans le dossier videos qui entoure le projet,
// seulement s'il existe (TIKTOK CLAUDE VIDEOS\videos) : une copie du dépôt GitHub garde sa vidéo dans out/
const steps = ["tts", "plan", "music", "render"];
if (!rest.some(a => a === "--preview" || a === "--cadrage") && fs.existsSync(path.join(ROOT, "..", "videos"))) steps.push("ranger");
for (const step of steps) {
  console.log(`\n== ${step} ==`);
  const r = spawnSync(process.execPath, [path.join(ROOT, "scripts", step + ".mjs"), EP, ...(step === "render" ? rest : [])], { stdio: "inherit", cwd: ROOT });
  if (r.status !== 0) process.exit(r.status ?? 1);
}
