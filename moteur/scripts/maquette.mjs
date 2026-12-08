// Maquette muette d'un épisode : durées estimées d'après le texte, pour régler décor, cadrages et mise en scène
// avant de payer la moindre voix. Écrit build/<episode>/voices.json puis lance le montage.
// (npm run voix -- <episode> remplace ensuite ces fausses voix par les vraies.)
// Usage : node scripts/maquette.mjs <episode>
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const EP = process.argv[2];
const script = JSON.parse(fs.readFileSync(path.join(ROOT, "videos", EP, "script.json"), "utf8"));
const BUILD = path.join(ROOT, "build", EP);
fs.mkdirSync(BUILD, { recursive: true });
const FPS = 30, GAP = script.gap ?? 0.2;
let t = 0.2;
const lines = script.lines.map(l => {
  const duration = +(0.25 + l.text.length / 17.5).toFixed(3);
  const tokens = [];
  for (const w of l.text.split(/\s+/).filter(Boolean)) {
    if (/^[?!:;»]+$/.test(w) && tokens.length) tokens[tokens.length - 1] += " " + w; else tokens.push(w);
  }
  let acc = 0; const total = tokens.reduce((s, w) => s + w.length + 1, 0);
  const words = tokens.map(w => { const start = +(duration * .95 * acc / total).toFixed(3); acc += w.length + 1; return { text: w, start }; });
  const env = Array.from({ length: Math.ceil(duration * FPS) }, (_, i) => +(.25 + .6 * Math.abs(Math.sin(i * .9) * Math.sin(i * .37))).toFixed(3));
  const out = { ...l, start: +t.toFixed(3), duration, words, env, wav: "" };
  t += duration + GAP + (l.pauseAfter || 0);
  return out;
});
fs.writeFileSync(path.join(BUILD, "voices.json"), JSON.stringify({ fps: FPS, maquette: true, lines }, null, 1));
const r = spawnSync(process.execPath, [path.join(ROOT, "scripts", "plan.mjs"), EP], { stdio: "inherit", cwd: ROOT });
process.exit(r.status ?? 1);
