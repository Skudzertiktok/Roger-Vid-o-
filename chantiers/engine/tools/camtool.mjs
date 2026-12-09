// Outil de cadrage : projette des points nommés avec les SHOTS de scene6.js (sans rendu).
// node tools/camtool.mjs t1,t2,... [points]   -> positions écran en % (x, y depuis le haut) ; "T" = sous le titre (<25 %), "!" = hors cadre
import * as THREE from "../node_modules/three/build/three.module.js";
import fs from "fs";
const src = fs.readFileSync(new URL("../scene6.js", import.meta.url), "utf8");
const a = src.indexOf("const P = (x, y, z)"), b = src.indexOf("SH.SHOTS = SHOTS;");
const block = src.slice(a, b);
const DEG = Math.PI / 180, DUR = 62.5;
const MILL = { x: 0, z: -1.6, r0: 1.55, r1: 1.2, h: 4.4 };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k, lin = (a, b, x) => clamp((x - a) / (b - a));
const eInOut = k => (k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
const CTX = new Function("V", "MILL", "DEG", "lerp", "lin", "eInOut", "DUR", block + "\nreturn { SHOTS, P, orbit, morbit, mix, cylm };")(V, MILL, DEG, lerp, lin, eInOut, DUR);
const SHOTS = CTX.SHOTS;
const cam = new THREE.PerspectiveCamera(34, 1080 / 1920, .1, 600); cam.setViewOffset(1080, 1920, 0, -211, 1080, 1920);
const towerR = y => MILL.r0 + (MILL.r1 - MILL.r0) * clamp(y / MILL.h);
const tp = (thd, y, off = 0) => { const r = towerR(y) + off; return V(MILL.x + r * Math.sin(thd * DEG), y, MILL.z + r * Math.cos(thd * DEG)); };
const fx = (thd) => V(4.9 * Math.sin(thd * DEG), .6, -1.6 + 4.9 * Math.cos(thd * DEG));
const PTS = {
  epi: V(0, 6.3, -1.6), chapG: V(-1.38, 4.4, -1.6), chapD: V(1.38, 4.4, -1.6), moyeu: V(0, 4.85, .15),
  pied: V(0, 0, -.05), piedG: V(-1.55, 0, -1.6), piedD: V(1.55, 0, -1.6), porteH: tp(0, 1.62, .05),
  crash: V(1.35, 0, 1.05), benne: V(-3.3, .6, 1.2),
  aH: V(0, 7.9, .15), aG: V(-3.6, 4.85, .15), aD: V(3.6, 4.85, .15), aB: V(0, 1.8, .15),
  xHG: V(-2.16, 7.0, .15), xHD: V(2.16, 7.0, .15), xBG: V(-2.16, 2.7, .15), xBD: V(2.16, 2.7, .15),
  f0: tp(40, 1.2, .05), f1: tp(-36, 2.2, .05), f2: tp(0, 3.15, .05), f3: tp(64, 3.55, .05),
  allee0: V(0, 0, .3), allee1: V(0, 0, 5.0), clotG: fx(-55), clotD: fx(55), clotM: fx(0),
  meule0: V(-1.3, .55, -.05), table: V(2.15, .63, 1.75), banc: V(2.2, .45, .62), lant: V(.72, 1.45, .32), bois: V(-2.35, .3, -.6),
};
const [ts = "0", sel] = process.argv.slice(2);
const names = sel ? sel.split(",") : Object.keys(PTS);
const exprs = ts.startsWith("@") ? ts.slice(1).split(";") : null;
const items = exprs ? exprs : ts.split(",").map(Number);
for (const it of items) {
  let pos, tg, t = it;
  if (exprs) { [pos, tg] = new Function(...Object.keys(CTX), "return " + it)(...Object.values(CTX)); t = 0; }
  else { const s = SHOTS.find(s => t >= s.t0 && t < s.t1) || SHOTS[SHOTS.length - 1]; [pos, tg] = s.f(t); }
  cam.position.copy(pos); cam.lookAt(tg); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  const out = names.map(n => {
    const p = PTS[n].clone().project(cam);
    const x = (p.x + 1) / 2 * 100, y = (1 - p.y) / 2 * 100 + 211 / 1920 * 100 - 0;   // décalage de vue
    const yy = (1 - p.y) / 2 * 100;   // setViewOffset est déjà dans la projection
    const off = p.z > 1 || yy < 0 || yy > 100 || x < 0 || x > 100;
    return `${n}:${x.toFixed(0)},${yy.toFixed(0)}${off ? "!" : yy < 25 ? "T" : ""}`;
  });
  console.log(`${exprs ? it : t.toFixed(2).padStart(5)} d=${pos.distanceTo(tg).toFixed(1)} | ${out.join(" ")}`);
}
