// Planche de contrôle : une image par plan de caméra (ou aux instants donnés), assemblées en une seule image numérotée.
// Usage : node scripts/planche.mjs <episode> <sortie.jpg> [t1,t2,...] [--cols 5] [--w 300]
//   sans instants : le milieu de chaque plan, avec l'instant affiché ; avec instants : seulement ceux-là.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const ffmpeg = require("ffmpeg-static");
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [EP, outArg, ...rest] = process.argv.slice(2);
const opt = (n, d) => { const i = rest.indexOf(n); return i >= 0 ? +rest[i + 1] : d; };
const cols = opt("--cols", 5), w = opt("--w", 300);
const OUT = path.resolve(outArg);
const tl = JSON.parse(fs.readFileSync(path.join(ROOT, "build", EP, "timeline.json"), "utf8"));
const times = rest[0] && /^[\d.,]+$/.test(rest[0])
  ? rest[0].split(",").map(Number)
  : tl.shots.map(s => (s.t0 + Math.min(s.t1, tl.outroStart)) / 2).filter(t => t < tl.outroStart);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "planche-"));
const r = spawnSync(process.execPath, [path.join(ROOT, "scripts", "render.mjs"), EP, "--preview", times.map(t => t.toFixed(2)).join(","), "--out-preview", tmp], { encoding: "utf8", cwd: ROOT });
const msgs = (r.stdout || "").split("\n").filter(l => /page|erreur|error/i.test(l) && !/\.jpg/.test(l));
if (msgs.length) console.log(msgs.join("\n"));
if (r.status !== 0) { console.log(r.stderr); process.exit(1); }
times.forEach((t, i) => fs.renameSync(path.join(tmp, `t_${t.toFixed(2)}.jpg`), path.join(tmp, `f${i}.jpg`)));
const rows = Math.ceil(times.length / cols), h = Math.round(w * 16 / 9);
fs.mkdirSync(path.dirname(OUT), { recursive: true });
const f = spawnSync(ffmpeg, ["-y", "-loglevel", "error", "-i", path.join(tmp, "f%d.jpg"), "-vf", `scale=${w}:${h},tile=${cols}x${rows}:padding=6:margin=0`, "-frames:v", "1", "-q:v", "3", OUT], { encoding: "utf8" });
if (f.status !== 0) { console.log(f.stderr); process.exit(1); }
fs.rmSync(tmp, { recursive: true, force: true });
const label = t => { const s = tl.shots.find(s => t >= s.t0 && t < s.t1); const l = [...tl.lines].reverse().find(l => l.start - .1 <= t); return `${t.toFixed(1)}s ${s?.preset || ""} ${l?.id || ""}`; };
console.log(times.map((t, i) => `${i + 1}: ${label(t)}`).join(" | "));
console.log(OUT);
