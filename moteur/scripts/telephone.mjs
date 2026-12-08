// Copie « téléphone » d'un épisode fini : même image (1080 x 1920), moins de 30 Mo, pour l'envoyer dans la conversation
// et l'ouvrir sur le téléphone. La vidéo d'origine, dans TIKTOK CLAUDE VIDEOS\videos, n'est pas touchée.
// Usage : node scripts/telephone.mjs <episode> [taille max en Mo, 27.5 par défaut] [--son]
//   --son : seul le son de l'épisode a changé, l'image de la copie existante est gardée (une seconde)
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const ffmpeg = require("ffmpeg-static");
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const EP = process.argv[2], reste = process.argv.slice(3), max = +(reste.find(a => /^[\d.]+$/.test(a)) || 27.5);
const script = JSON.parse(fs.readFileSync(path.join(ROOT, "videos", EP, "script.json"), "utf8"));
const num = parseInt(EP.match(/^ep0*(\d+)/)?.[1] ?? "0", 10);
const titre = (script.outro?.title || script.title).replace(/[\\/:*?"<>|]/g, "").trim();
const dir = path.join(ROOT, "build", "telephone"), src = path.join(ROOT, "out", EP + ".mp4");
fs.mkdirSync(dir, { recursive: true });
const out = path.join(dir, `ep.${num} - ${titre}.mp4`);
const run = args => { const r = spawnSync(ffmpeg, ["-y", "-loglevel", "error", ...args], { stdio: ["ignore", "inherit", "inherit"] }); if (r.status !== 0) process.exit(r.status ?? 1); };

if (reste.includes("--son") && fs.existsSync(out)) {
  const neuf = out.replace(/\.mp4$/, ".tmp.mp4");
  run(["-i", out, "-i", src, "-map", "0:v", "-map", "1:a", "-c", "copy", "-movflags", "+faststart", neuf]);
  fs.renameSync(neuf, out);
} else {
  const info = spawnSync(ffmpeg, ["-hide_banner", "-i", src], { encoding: "utf8" }).stderr, [, h, m, s] = info.match(/Duration: (\d+):(\d+):([\d.]+)/);
  const debit = Math.floor(max * 1024 * 1024 * 8 / (h * 3600 + m * 60 + +s) / 1000 - 192 - 12);   // kbit/s pour l'image, le son est gardé tel quel
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "telephone-"));
  const v = ["-i", src, "-map", "0:v", "-c:v", "libx264", "-preset", "slow", "-b:v", debit + "k", "-pix_fmt", "yuv420p", "-passlogfile", path.join(tmp, "p")];
  run([...v, "-pass", "1", "-an", "-f", "null", "-"]);
  run([...v, "-pass", "2", "-map", "0:a", "-c:a", "copy", "-movflags", "+faststart", out]);
  fs.rmSync(tmp, { recursive: true, force: true });
}
console.log(`${(fs.statSync(out).size / 1024 / 1024).toFixed(1)} Mo : ${out}`);
