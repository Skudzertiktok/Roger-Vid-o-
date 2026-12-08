// Photo de profil (ou vignette) dans le style des vidéos : rendu 3D carré de Léo et Claude, sans aucun texte.
// Usage : node scripts/portrait.mjs [episode] [sortie.png] ['{"pose":"relax","mood":"happy",...}']
//   Par défaut : décor de l'épisode 1 (chambre), sortie dans TIKTOK CLAUDE VIDEOS\profil\photo-de-profil.png.
//   Réglages : pose et mood (postures et humeurs des vidéos), claude [x,y,z], claudeYaw, cam { p, c, fov }, t.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { navigateur } from "./navigateur.mjs";

const require = createRequire(import.meta.url);
const puppeteer = require("puppeteer-core");
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const EP = process.argv[2] || "ep01-site-pas-ia";
const OUT = path.resolve(process.argv[3] || path.join(ROOT, "..", "profil", "photo-de-profil.png"));
const custom = process.argv[4] ? JSON.parse(process.argv[4]) : {};
// réglage par défaut (chambre) : Léo pouce levé, Claude content, têtes rapprochées au centre du cercle de TikTok
const PORTRAIT = {
  t: .1, pose: "thumbs", mood: "happy", claude: [-.02, 1.5, -.95], claudeYaw: -.25,
  cam: { p: [-.13, 1.53, 1.0], c: [-.185, 1.47, -1.08], fov: 45 }, ...custom,
};
if (!fs.existsSync(path.join(ROOT, "build", EP, "timeline.json"))) { console.error(`Pas de montage pour ${EP} : lance d'abord npm run montage -- ${EP}`); process.exit(1); }

const MIME = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".ttf": "font/ttf", ".woff2": "font/woff2" };
const server = http.createServer((req, res) => {
  const file = path.join(ROOT, decodeURIComponent(req.url.split("?")[0]));
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const nav = navigateur();
const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "portrait-"));
const browser = await puppeteer.launch({ executablePath: nav.executablePath, headless: true, userDataDir,
  args: ["--ignore-gpu-blocklist", "--enable-gpu-rasterization", ...nav.args, "--hide-scrollbars", "--force-color-profile=srgb"] });
const page = await browser.newPage();
page.on("pageerror", e => console.log("[erreur de la page]", e.message));
await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
await page.goto(`http://127.0.0.1:${server.address().port}/scene/index.html?v=${encodeURIComponent(EP)}`, { waitUntil: "load" });
await page.waitForFunction("window.__ready === true", { timeout: 60000 });
await page.evaluate(p => {
  for (const id of ["subs", "banner", "card", "chips", "hook", "site", "outro"]) document.getElementById(id).style.display = "none";
  if (p.only && !p.bg) {   // sans décor ni couleur de fond : fond transparent (pour coller le dessin sur une photo)
    document.documentElement.style.background = document.body.style.background = "transparent";
    document.getElementById("stage").style.background = "transparent";
    document.querySelector(".vignette").style.display = "none";
  }
  window.__portrait = p; window.renderAt(p.t);
}, PORTRAIT);
fs.mkdirSync(path.dirname(OUT), { recursive: true });
await page.screenshot({ path: OUT, type: "png", omitBackground: !!PORTRAIT.only && !PORTRAIT.bg, clip: { x: 0, y: 420, width: 1080, height: 1080 } });
console.log("Portrait :", OUT);
await browser.close();
server.close();
fs.rmSync(userDataDir, { recursive: true, force: true });
