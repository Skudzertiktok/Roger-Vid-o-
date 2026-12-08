// Rend la scène image par image dans Edge ou Chrome (sans écran), puis assemble la vidéo avec ffmpeg.
//   node scripts/render.mjs <episode> --preview 1,4.2,9   -> quelques images de contrôle
//   node scripts/render.mjs <episode> [--frames <dossier>] -> vidéo complète : out/<episode>.mp4
//   node scripts/render.mjs <episode> --plage 0,4.5        -> refait seulement ces secondes, garde les autres images déjà rendues
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import http from "node:http";
import os from "node:os";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { mixer } from "./son.mjs";
import { navigateur } from "./navigateur.mjs";

const require = createRequire(import.meta.url);
const puppeteer = require("puppeteer-core");
const ffmpeg = require("ffmpeg-static");

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");   // marche aussi avec espaces et accents
const EP = process.argv[2];
const args = process.argv.slice(3);
const arg = (name, def) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : def; };
const preview = arg("--preview");
const BUILD = path.join(ROOT, "build", EP);
const framesDir = path.resolve(arg("--frames", path.join(BUILD, "frames")));
const previewDir = path.resolve(arg("--out-preview", path.join(BUILD, "preview")));
const mixOnly = args.includes("--mix-only");   // refaire seulement le son et l'encodage avec les images déjà rendues
const plage = arg("--plage");                  // "début,fin" en secondes
const cadrage = args.includes("--cadrage");    // vérifier seulement que Claude n'est jamais coupé par un bord de l'image
const tl = JSON.parse(fs.readFileSync(path.join(BUILD, "timeline.json"), "utf8"));

if (!mixOnly) {
const nav = navigateur();
const MIME = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".wav": "audio/wav", ".ttf": "font/ttf", ".woff2": "font/woff2" };
const server = http.createServer((req, res) => {
  const file = path.join(ROOT, decodeURIComponent(req.url.split("?")[0]));
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const port = server.address().port;

const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "rendu-video-"));
const browser = await puppeteer.launch({
  executablePath: nav.executablePath, headless: true, userDataDir,
  args: ["--ignore-gpu-blocklist", "--enable-gpu-rasterization", ...nav.args, "--enable-unsafe-swiftshader", "--hide-scrollbars", "--force-color-profile=srgb"],
});
const page = await browser.newPage();
page.on("console", m => { if (["error", "warn"].includes(m.type())) console.log("[page]", m.text()); });
page.on("pageerror", e => console.log("[page error]", e.message));
await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
await page.goto(`http://127.0.0.1:${port}/scene/index.html?v=${encodeURIComponent(EP)}`, { waitUntil: "load" });
await page.waitForFunction("window.__ready === true", { timeout: 60000 });
const gl = await page.evaluate(() => { const g = document.querySelector("canvas").getContext("webgl2"); const d = g.getExtension("WEBGL_debug_renderer_info"); return d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : "?"; });
console.log("GPU :", gl);

async function shot(t, file) {
  await page.evaluate(t => window.renderAt(t), t);
  await page.screenshot({ path: file, type: "jpeg", quality: 92, clip: { x: 0, y: 0, width: 1080, height: 1920 } });
}

if (cadrage) {
  // Claude coupé par un bord (moins de 85 % de lui visible, mais pas sorti du champ) : signalé plan par plan.
  // Un gros plan où seule l'oreille effleure le bord n'est pas signalé.
  const bad = [];
  const part = (c, r, size) => (Math.min(c + r, size) - Math.max(c - r, 0)) / (2 * r);
  for (let t = 0; t < tl.outroStart; t += 0.1) {
    const f = await page.evaluate(t => window.framingAt(t), t);
    const vis = f.behind ? 0 : Math.min(part(f.cx, f.r, 1080), part(f.cy, f.r, 1920));
    if (vis > 0 && vis < 0.85) {
      const last = bad[bad.length - 1];
      if (last && last.shot === f.shot && t - last.t1 < 0.15) { last.t1 = t; last.vis = Math.min(last.vis, vis); }
      else bad.push({ shot: f.shot, t0: t, t1: t, vis });
    }
  }
  for (const b of bad) console.log(`⚠ Claude coupé au bord de l'image de ${b.t0.toFixed(1)} à ${b.t1.toFixed(1)} s (plan ${b.shot}, visible à ${Math.round(b.vis * 100)} %)`);
  console.log(bad.length ? `${bad.length} passage(s) à recadrer.` : "Cadrage : Claude n'est jamais coupé par un bord de l'image.");
} else if (preview) {
  fs.mkdirSync(previewDir, { recursive: true });
  for (const t of preview.split(",").map(Number)) {
    const f = path.join(previewDir, `t_${t.toFixed(2)}.jpg`);
    await shot(t, f); console.log(f);
  }
} else {
  if (!plage) fs.rmSync(framesDir, { recursive: true, force: true });
  fs.mkdirSync(framesDir, { recursive: true });
  const n = Math.ceil(tl.total * tl.fps);
  const plages = plage ? plage.split(";").map(p => p.split(",").map(s => Math.round(+s * tl.fps))) : [[0, n]];   // "0,3.5" ou "0,3.5;67,68.2"
  const t0 = Date.now();
  for (const [i0, i1] of plages) for (let i = i0; i < Math.min(i1, n); i++) {
    await shot(i / tl.fps, path.join(framesDir, String(i).padStart(5, "0") + ".jpg"));
    if (i % 60 === 0) console.log(`image ${i}/${n}  (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  }
  console.log("Images rendues en", ((Date.now() - t0) / 1000).toFixed(0), "s");
}
await browser.close();
server.close();
fs.rmSync(userDataDir, { recursive: true, force: true });
}

if (!preview && !cadrage && !args.includes("--images")) {   // --images : seulement les images, sans assembler la vidéo
  // ---- mixage audio + encodage ----
  const outDir = path.join(ROOT, "out"); fs.mkdirSync(outDir, { recursive: true });
  const out = path.join(outDir, EP + ".mp4");
  const ff = spawnSync(ffmpeg, ["-y", "-loglevel", "error",
    "-framerate", String(tl.fps), "-i", path.join(framesDir, "%05d.jpg"), "-i", mixer(EP),   // volumes : scripts/son.mjs
    "-map", "0:v", "-map", "1:a", "-t", String(tl.total), "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out], { stdio: "inherit" });
  if (ff.status !== 0) process.exit(ff.status);
  console.log("Vidéo :", out);
}
