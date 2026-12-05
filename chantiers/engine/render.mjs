// Rendu image par image dans Chromium sans écran.
//   node render.mjs preview 1,9.5,30        -> preview/t_XX.jpg
//   node render.mjs frames [fps] [workers]  -> frames/f_00000.jpg ... + events.json
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const [mode = "preview", a1 = "1", a2 = "4"] = process.argv.slice(2);
const MIME = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json" };
const server = http.createServer((req, res) => {
  const file = path.join(ROOT, decodeURIComponent(req.url.split("?")[0]));
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const url = `http://127.0.0.1:${server.address().port}/index.html`;
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--hide-scrollbars", "--force-color-profile=srgb"] });

async function openPage() {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  page.on("console", m => { if (["error", "warning"].includes(m.type()) && !/GPU stall|GL Driver/.test(m.text())) console.log("[page]", m.text()); });
  page.on("pageerror", e => console.log("[page error]", e.message));
  await page.goto(url, { waitUntil: "load" });
  await page.waitForFunction("window.__ready === true", null, { timeout: 120000 });
  return page;
}
async function shot(page, t, file) {
  await page.evaluate(t => new Promise(r => { window.renderAt(t); requestAnimationFrame(() => requestAnimationFrame(r)); }), t);
  await page.screenshot({ path: file, type: "jpeg", quality: 93 });
}

if (mode === "preview") {
  const page = await openPage();
  fs.mkdirSync(path.join(ROOT, "preview"), { recursive: true });
  for (const t of a1.split(",").map(Number)) {
    const f = path.join(ROOT, "preview", `t_${t.toFixed(2).padStart(5, "0")}.jpg`);
    const t0 = Date.now(); await shot(page, t, f); console.log(f, Date.now() - t0, "ms");
  }
} else {
  const fps = +a1 || 30, workers = +a2 || 4;
  const page0 = await openPage();
  const dur = await page0.evaluate(() => window.DUR);
  fs.writeFileSync(path.join(ROOT, "events.json"), JSON.stringify(await page0.evaluate(() => window.EVENTS), null, 1));
  const N = Math.ceil(dur * fps);
  const dir = path.join(ROOT, "frames"); fs.mkdirSync(dir, { recursive: true });
  const pages = [page0];
  for (let w = 1; w < workers; w++) pages.push(await openPage());
  let next = 0, done = 0; const t0 = Date.now();
  await Promise.all(pages.map(async page => {
    while (true) {
      const i = next++; if (i >= N) break;
      const f = path.join(dir, `f_${String(i).padStart(5, "0")}.jpg`);
      if (!fs.existsSync(f)) await shot(page, i / fps, f);
      if (++done % 100 === 0) console.log(`${done}/${N} images, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
    }
  }));
  console.log("images :", N, "en", ((Date.now() - t0) / 1000).toFixed(0), "s");
}
await browser.close(); server.close();
