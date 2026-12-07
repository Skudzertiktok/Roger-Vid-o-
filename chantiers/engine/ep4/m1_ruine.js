// ===========================================================================================================
// Module m1_ruine — épisode 4 « UNE SERRE ABANDONNÉE → JARDIN D'HIVER », fenêtre 0 → 11 s (plans S1, S2, S3).
// Image 0 (l'accroche) : 41 vieilles vitres vert-brun (coulures, mousse au bas, fêlures en étoile, 3 de travers),
// 15 trous (surtout au toit), ronces épaisses (souche au milieu de l'allée → intérieur, 3 trous du pan RR, pignon F.G2,
// trou du flanc R.3.1, porte, grosse ronce qui grimpe au coin avant droit), vieille porte grise pendue de travers,
// étagère effondrée, 6 pots en terre cuite, chaise cassée, brouette rouillée renversée, 150 feuilles mortes, benne et bac vides.
//   0.35 → 0.80  la vitre RR.4.0 glisse, bascule au bord de la gouttière, tombe et éclate en HOOK_HIT (40 éclats)
//   1.40 → 4.37  sécateur : 10 coupes (porte, coin avant droit, pignon) ; les tiges coupées s'envolent vers la benne
//   4.60 → 5.60  les ronces tremblent ; 5.05 la souche jaillit (gerbe de terre, racines), sort par la porte → benne
//   5.60 → 6.60  bric-à-brac dans la benne ; 6.60 → 7.60 souffleur, les feuilles partent en spirale hors de l'île
//   7.62 → 10.35 dépose des vitres (13 temps visibles F → R → RR, 3 rafales cachées B, L, RL) ; ~8.0 les éclats suivent
//   10.20 la vieille porte tombe à plat, puis file dans la benne ; 10.60 benne et bac glissent et tombent de l'île
// Tout est fonction pure de t. Hasard : R() au build (après setSeed) ou hr(). Aucun objet de m1 visible après 11.0.
// ===========================================================================================================
import { THREE, M, mk, jit, ev, clamp, lerp, lin, sm, eOut, eIn, eInOut, backOut, hr, R, setSeed, V, C, dummy, scene } from "../core.js";
import { PANES, PANE, paneGeo, placeOnPane, HOOK_PANE, HOOK_HIT, ROOT, SKIP, GLASS_BIN, T, COL, DEG, softTex } from "./layout.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const PI = Math.PI, TAU = 2 * PI;
const YA = V(0, 1, 0), ZA = V(0, 0, 1);
const _v = V(0, 0, 0), _v2 = V(0, 0, 0), _v3 = V(0, 0, 0), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
const qAxis = (ax, a) => new THREE.Quaternion().setFromAxisAngle(ax, a);
const PENTA = [523.3, 587.3, 659.3, 784.0, 880.0, 1046.5];
const G0 = new THREE.Group();
function arcTo(out, a, b, h, k) { out.lerpVectors(a, b, k); out.y += 4 * h * k * (1 - k); return out; }
function inst(geo, mat, n) { const m = new THREE.InstancedMesh(geo, mat, n); m.count = 0; m.castShadow = false; m.receiveShadow = false; m.frustumCulled = false; G0.add(m); return m; }
function add(geo, mat, x = 0, y = 0, z = 0, parent = G0, shadow = true) { const m = mk(geo, mat, x, y, z, parent); m.castShadow = shadow; return m; }
function grp(parent = G0) { const g = new THREE.Group(); parent.add(g); return g; }
function setCol(geo, col) {
  const n = geo.attributes.position.count, a = new Float32Array(n * 3), c = C(col);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  geo.setAttribute("color", new THREE.BufferAttribute(a, 3)); return geo;
}
function trapBox(wTop, wBot, h, d) {   // boîte dont le bas est plus étroit (benne)
  const g = new THREE.BoxGeometry(wTop, h, d), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setX(i, p.getX(i) * wBot / wTop);
  g.computeVertexNormals(); return g;
}
function fixUV(geo) {
  geo.computeBoundingBox(); const b = geo.boundingBox, p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - b.min.x) / (b.max.x - b.min.x), (p.getY(i) - b.min.y) / (b.max.y - b.min.y));
  uv.needsUpdate = true; return geo;
}
const fillAt = (arr, t) => { let n = 0; for (const tl of arr) n += sm(tl - .03, tl + .08, t); return n; };

// ===========================================================================================================
// BENNE et BAC À VERRE (vides au départ ; un tas monte à chaque objet reçu ; ils partent à 10.6)
const SKIP_LAND = [], BIN_LAND = [];
const SKIP_END = V(SKIP.x, .45, SKIP.z), BIN_END = V(GLASS_BIN.x, .42, GLASS_BIN.z);
const DEP = V(.85, 0, .53).normalize();   // vers l'avant droit : aucun sapin sur le trajet
let skipB, binB;
function pileGeo(cols, seed) {
  const g = jit(new THREE.SphereGeometry(1, 9, 4, 0, TAU, 0, PI / 2), .1);
  const n = g.attributes.position.count, a = new Float32Array(n * 3), c = C(0);
  for (let i = 0; i < n; i++) { c.set(cols[Math.floor(hr(i, seed) * cols.length) % cols.length]); a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute("color", new THREE.BufferAttribute(a, 3)); return g;
}
function edgeDist(x, z) { const b = x * DEP.x + z * DEP.z, c = x * x + z * z - 5.35 * 5.35; return -b + Math.sqrt(b * b - c); }
function buildBins() {
  // benne jaune : 1.5 (haut) / 1.0 (fond) × 0.7 de haut × 0.9
  let g = grp();
  const ym = M(COL.skip, { roughness: .65 }), yd = M(C(COL.skip).multiplyScalar(.6), { roughness: .7 });
  const L = 1.5, Lb = 1.0, H = .7, D = .9, th = .05, y0 = .07;
  add(new THREE.BoxGeometry(Lb, th, D), ym, 0, y0 + th / 2, 0, g);
  for (const s of [-1, 1]) add(trapBox(L, Lb, H, th), ym, 0, y0 + H / 2, s * (D / 2 - th / 2), g);
  const sl = Math.atan2((L - Lb) / 2, H), len = Math.hypot((L - Lb) / 2, H);
  for (const s of [-1, 1]) { const m = add(new THREE.BoxGeometry(th, len, D - .02), ym, s * (Lb + L) / 4, y0 + H / 2, 0, g); m.rotation.z = -s * sl; }
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(L + .03, .05, .07), yd, 0, y0 + H, s * D / 2, g);
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(.07, .05, D + .03), yd, s * L / 2, y0 + H, 0, g);
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(Lb * .92, y0, .09), M(COL.iron), 0, y0 / 2, s * D * .3, g);
  for (const sx of [-1, 1]) for (const s of [-1, 1]) add(new THREE.BoxGeometry(.07, .12, .035), yd, sx * .42, y0 + H * .62, s * (D / 2 + .02), g, false);
  for (let i = 0; i < 4; i++) { const r = add(new THREE.BoxGeometry(.025, R(.15, .35), .004), M(COL.rust), R(-.6, .6), y0 + H * .55, D / 2 + .004, g, false); r.rotation.z = R(-.1, .1); }
  let pile = add(pileGeo([COL.terracotta, COL.darkWood, COL.bramble, COL.soil, COL.wood, COL.rust], 3), M(0xffffff, { vertexColors: true }), 0, y0 + th, 0, g, false);
  g.position.set(SKIP.x, 0, SKIP.z); g.rotation.y = SKIP.ry;
  skipB = { g, pile, base: g.position.clone(), ry: SKIP.ry, se: edgeDist(SKIP.x, SKIP.z), maxH: .62, sx: .58, sz: .4, land: SKIP_LAND };
  // bac à verre vert : 0.8 × 0.6 de haut × 0.7
  g = grp();
  const gm = M(COL.bin, { roughness: .6 }), gd = M(C(COL.bin).multiplyScalar(.6));
  const W = .8, Hb = .6, Db = .7, t2 = .04, yb = .07;
  add(new THREE.BoxGeometry(W, t2, Db), gm, 0, yb + t2 / 2, 0, g);
  for (const s of [-1, 1]) { add(new THREE.BoxGeometry(W, Hb, t2), gm, 0, yb + Hb / 2, s * (Db / 2 - t2 / 2), g); add(new THREE.BoxGeometry(t2, Hb, Db), gm, s * (W / 2 - t2 / 2), yb + Hb / 2, 0, g); }
  for (const s of [-1, 1]) { add(new THREE.BoxGeometry(W + .05, .045, .06), gd, 0, yb + Hb, s * Db / 2, g); add(new THREE.BoxGeometry(.06, .045, Db + .05), gd, s * W / 2, yb + Hb, 0, g); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const w = add(new THREE.CylinderGeometry(.06, .06, .04, 8), M(COL.rubber), sx * .3, .06, sz * .27, g, false); w.rotation.x = PI / 2; }
  add(new THREE.CircleGeometry(.12, 12), M(0xeef0e8), 0, yb + Hb * .52, Db / 2 + .003, g, false);
  const bt = add(new THREE.CylinderGeometry(.03, .035, .1, 6), M(COL.bin), 0, yb + Hb * .5, Db / 2 + .01, g, false); bt.scale.z = .2;
  add(new THREE.CylinderGeometry(.012, .018, .05, 6), M(COL.bin), 0, yb + Hb * .5 + .07, Db / 2 + .01, g, false).scale.z = .3;
  pile = add(pileGeo([0xcfe6dc, 0xa9c6b4, COL.oldGlass, 0xe3f1ec, 0x8da58a], 5), M(0xffffff, { vertexColors: true, roughness: .2, metalness: .2 }), 0, yb + t2, 0, g, false);
  g.position.set(GLASS_BIN.x, 0, GLASS_BIN.z); g.rotation.y = GLASS_BIN.ry;
  binB = { g, pile, base: g.position.clone(), ry: GLASS_BIN.ry, se: edgeDist(GLASS_BIN.x, GLASS_BIN.z), maxH: .5, sx: .36, sz: .3, land: BIN_LAND };
  ev(T.bins, "benne_part");
}
function updBin(B, t, total) {
  const g = B.g; g.position.copy(B.base); g.rotation.set(0, B.ry, 0);
  const tt = t - T.bins;
  if (tt > 0) {
    const t1 = .26;
    if (tt < t1) { const k = tt / t1; g.position.addScaledVector(DEP, B.se * k * k); }
    else { const d = tt - t1; g.position.addScaledVector(DEP, B.se + 2 * B.se / t1 * d); g.position.y -= 34 * d * d; g.rotateOnWorldAxis(_v.set(DEP.z, 0, -DEP.x), -Math.min(1.3, 10 * d)); }
  }
  const f = Math.min(1, fillAt(B.land, t) / Math.max(1, total));
  B.pile.visible = f > .002; B.pile.scale.set(B.sx, Math.max(.001, B.maxH * f), B.sz);
}

// ===========================================================================================================
// VIEILLES VITRES (CanvasTexture : verre vert-brun, coulures, mousse au bas, reflet, fêlures en étoile)
const MISSING = new Set(["RR.0.1", "RR.1.0", "RR.2.1", "RR.3.1", "RL.0.0", "RL.1.1", "RL.2.0", "RL.3.1", "RL.4.1", "F.G2", "B.G0", "R.3.1", "R.0.0", "L.1.0", "L.3.1"]);
const CROOKED = { "R.1.1": { rot: 9, off: .035, du: .03, dv: -.04 }, "F.0.0": { rot: -7, off: .03, du: 0, dv: -.05 }, "RR.0.0": { rot: 4, off: .03, du: 0, dv: -.13 }, "R.4.0": { rot: -5, off: .03, du: -.02, dv: -.03 } };
const CRACKED = new Set(["RR.4.0", "F.2.1", "R.4.1", "R.2.0", "RR.3.0", "F.G1", "R.1.0", "F.0.1", "RR.1.1", "B.1.1", "L.2.0"]);
const PANE_O = {};
let glassMats = [];
function glassTex(seed, crack) {
  const S = 128, cv = document.createElement("canvas"); cv.width = cv.height = S;
  const g = cv.getContext("2d"), h = (i, k) => hr(seed * 13.7 + 1.3, i, k);
  const gr = g.createLinearGradient(0, 0, 0, S);
  const TINT = [[[152, 164, 130], [122, 136, 98], [88, 100, 58]], [[164, 154, 120], [134, 124, 90], [96, 90, 54]], [[142, 160, 144], [112, 132, 108], [78, 98, 70]]][seed % 3];
  TINT.forEach(([r, g_, b], i) => gr.addColorStop([0, .55, 1][i], `rgba(${r},${g_},${b},${[.72, .8, .9][i]})`));
  g.fillStyle = gr; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 12; i++) {
    const x = h(i, 1) * S, y = h(i, 2) * S, r = 8 + h(i, 3) * 22, rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, `rgba(96,84,52,${.22 + h(i, 4) * .3})`); rg.addColorStop(1, "rgba(96,84,52,0)");
    g.fillStyle = rg; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  for (let i = 0; i < 9; i++) {
    const x = 4 + h(i, 5) * (S - 8), L = 18 + h(i, 6) * 75, w = 1.5 + h(i, 7) * 2.5;
    g.fillStyle = `rgba(70,60,38,${.3 + h(i, 8) * .3})`; g.fillRect(x, 0, w, L); g.beginPath(); g.arc(x + w / 2, L, w * .9, 0, TAU); g.fill();
  }
  g.fillStyle = "rgba(232,242,234,0.2)";
  g.beginPath(); g.moveTo(S * .22, 0); g.lineTo(S * .42, 0); g.lineTo(S * .12, S); g.lineTo(-S * .08, S); g.closePath(); g.fill();
  g.fillStyle = "rgba(232,242,234,0.12)";
  g.beginPath(); g.moveTo(S * .5, 0); g.lineTo(S * .56, 0); g.lineTo(S * .26, S); g.lineTo(S * .2, S); g.closePath(); g.fill();
  const mg = g.createLinearGradient(0, S - 34, 0, S); mg.addColorStop(0, "rgba(58,82,36,0)"); mg.addColorStop(1, "rgba(58,82,36,0.85)");
  g.fillStyle = mg; g.fillRect(0, S - 34, S, 34);
  for (let i = 0; i < 70; i++) {
    const x = h(i, 9) * S, y = S - Math.pow(h(i, 10), 2.2) * 26 - (h(i, 16) < .12 ? h(i, 17) * 40 : 0), r = 1.5 + h(i, 11) * 3.5;
    g.fillStyle = `rgba(${(50 + h(i, 12) * 40) | 0},${(78 + h(i, 13) * 40) | 0},${(26 + h(i, 14) * 16) | 0},${.75 + h(i, 15) * .25})`;
    g.beginPath(); g.ellipse(x, y, r * 1.4, r, 0, 0, TAU); g.fill();
  }
  if (crack) {
    const cx = S * (.3 + h(50, 1) * .4), cy = S * (.22 + h(50, 2) * .4), nR = 7 + Math.floor(h(50, 3) * 4), rays = [];
    for (let i = 0; i < nR; i++) {
      let a = i / nR * TAU + (h(i, 20) - .5) * .5; const L = 38 + h(i, 21) * 62, pts = [[cx, cy]];
      for (let s = 1; s <= 5; s++) { a += (h(i, 22 + s) - .5) * .28; const r = L * s / 5; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
      rays.push(pts);
    }
    const stroke = (w, col) => {
      g.strokeStyle = col; g.lineWidth = w; g.lineJoin = "round"; g.lineCap = "round";
      for (const pts of rays) { g.beginPath(); pts.forEach(([x, y], k) => k ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }
      for (const ring of [1]) for (let i = 0; i < rays.length; i++) {
        if (h(i, 40 + ring) < .45) continue;
        const a = rays[i][ring], b = rays[(i + 1) % rays.length][ring];
        g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo((a[0] + b[0]) / 2 + (h(i, 44) - .5) * 6, (a[1] + b[1]) / 2 + (h(i, 45) - .5) * 6); g.lineTo(b[0], b[1]); g.stroke();
      }
    };
    stroke(3.4, "rgba(28,34,24,0.5)"); stroke(1.6, "rgba(244,252,248,0.97)");
    g.fillStyle = "rgba(250,255,252,0.95)"; g.beginPath(); g.arc(cx, cy, 3.5, 0, TAU); g.fill();
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; return tex;
}
function buildPanes() {
  for (let i = 0; i < 8; i++) { const tx = glassTex(i, i >= 4); glassMats.push(M(0xffffff, { map: tx, emissive: 0x3c3c3c, emissiveMap: tx, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: .42, metalness: .05 })); }
  for (const p of PANES) {
    if (MISSING.has(p.id)) continue;
    const geo = paneGeo(p, .02); if (p.poly) fixUV(geo);
    const vi = (CRACKED.has(p.id) ? 4 : 0) + Math.floor(hr(p.c.x * 3.1 + 1, p.c.y * 7.3, p.c.z * 5.7) * 4) % 4;
    const m = new THREE.Mesh(geo, glassMats[vi]); m.renderOrder = 1; m.castShadow = false; m.receiveShadow = false; G0.add(m);
    const cr = CROOKED[p.id]; if (cr) cr.q = qAxis(ZA, cr.rot * DEG);
    PANE_O[p.id] = { m, p, cr, t0: 99, tl: 99, h: .5, dur: .5, spin: V(R(-1, 1), R(-1, 1), R(-1, 1)).normalize(), qE: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, R(-.6, .6), 0)) };
  }
  // dépose : faces filmées une par une (F → R → RR), faces cachées en 3 rafales
  const BEATS = [["F.2.1"], ["F.2.0"], ["F.0.1", "F.0.0"], ["F.G1", "F.G0"], ["R.4.1"], ["R.4.0"], ["R.3.0"], ["R.2.1", "R.2.0"], ["R.1.1", "R.1.0"], ["R.0.1"], ["RR.4.1"], ["RR.3.0", "RR.2.0"], ["RR.1.1", "RR.0.0"]];
  BEATS.forEach((ids, i) => {
    const t0 = T.unglaze0 + .02 + i * .18;
    ids.forEach((id, j) => { const o = PANE_O[id]; if (!o) return; o.t0 = t0 + j * .03; o.dur = .5; o.h = o.p.face === "F" ? .75 : o.p.face === "R" ? .6 : .45; o.tl = o.t0 + .1 + o.dur; BIN_LAND.push(o.tl); });
    ev(t0, "vitre_retire"); ev(t0 + .6, "verre_benne", { v: .8 + .2 * hr(i, 9) });
  });
  for (const [face, tb, h] of [["B", 8.25, 2.7], ["L", 8.95, 2.9], ["RL", 9.55, 2.0]]) {
    const L = PANES.filter(p => p.face === face && PANE_O[p.id]);
    L.forEach((p, j) => { const o = PANE_O[p.id]; o.t0 = tb + j * .03; o.dur = .72; o.h = h; o.tl = o.t0 + .1 + o.dur; BIN_LAND.push(o.tl); });
    ev(tb + .1 + .72 + .1, "verre_lot", { n: L.length });
  }
}
function restPane(o) {
  if (o.cr) { placeOnPane(o.m, o.p, o.cr.off, o.cr.du, o.cr.dv); o.m.quaternion.multiply(o.cr.q); }
  else placeOnPane(o.m, o.p, 0);
}
function updPane(o, t) {
  const m = o.m;
  if (o.p.id === HOOK_PANE) return updHook(t);
  if (t >= o.tl) { m.visible = false; return; }
  m.visible = true; restPane(o); m.scale.set(1, 1, 1);
  if (t < o.t0) return;
  const tau = t - o.t0;
  if (tau < .1) {   // « tic » : la vitre saute de son cadre
    const k = tau / .1; m.position.addScaledVector(o.p.n, .09 * backOut(k));
    m.quaternion.premultiply(_q.setFromAxisAngle(o.p.u, .12 * k)); return;
  }
  const k = (tau - .1) / o.dur;
  _v.copy(m.position).addScaledVector(o.p.n, .09);
  _q2.copy(m.quaternion).premultiply(_q.setFromAxisAngle(o.p.u, .12));
  arcTo(m.position, _v, BIN_END, o.h, k);
  m.quaternion.slerpQuaternions(_q2, o.qE, sm(0, .85, k)).premultiply(_q.setFromAxisAngle(o.spin, PI * eInOut(k)));
  m.scale.setScalar(lerp(1, .34, sm(0, .8, k)));
}

// ===========================================================================================================
// ACCROCHE : la vitre RR.4.0 glisse, bascule, tombe et éclate (40 éclats, éclair, étincelles)
let hookO, flash, flashMat, glints = [], shardIM;
const HK = { t1: .57, t2: .655, phi1: 45 * DEG, phi2: 60 * DEG };
const HIT = V(HOOK_HIT.x, .02, HOOK_HIT.z);
const SHARDS = [], SH_N = 40;
let HOOK_C1, HOOK_C2, HOOK_END;
function inBin(x, z, m) { const dx = x - GLASS_BIN.x, dz = z - GLASS_BIN.z, c = Math.cos(GLASS_BIN.ry), s = Math.sin(GLASS_BIN.ry); const lx = dx * c - dz * s, lz = dx * s + dz * c; return Math.abs(lx) < .42 + m && Math.abs(lz) < .37 + m; }
function starTex() {
  const cv = document.createElement("canvas"); cv.width = cv.height = 64; const g = cv.getContext("2d");
  g.translate(32, 32);
  for (const r of [0, PI / 2, PI / 4, -PI / 4]) {
    g.save(); g.rotate(r); const big = Math.abs(r) < .1 || Math.abs(r - PI / 2) < .1;
    const lg = g.createLinearGradient(-32, 0, 32, 0); lg.addColorStop(0, "rgba(255,255,255,0)"); lg.addColorStop(.5, "rgba(255,255,255,1)"); lg.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = lg; g.beginPath(); g.ellipse(0, 0, big ? 32 : 16, big ? 2.4 : 1.6, 0, 0, TAU); g.fill(); g.restore();
  }
  const rg = g.createRadialGradient(0, 0, 0, 0, 0, 10); rg.addColorStop(0, "rgba(255,255,255,1)"); rg.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = rg; g.fillRect(-10, -10, 20, 20);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; return tex;
}
function buildHook() {
  hookO = PANE_O[HOOK_PANE];
  const p = hookO.p, dv = p.v.clone().negate();
  { const rim = M(COL.oldPaint, { roughness: .6 }), w = p.w - .04, h = p.h - .04, e = .028;
    for (const [bw, bh, x, y] of [[w + e, e, 0, h / 2], [w + e, e, 0, -h / 2], [e, h, w / 2, 0], [e, h, -w / 2, 0]]) add(new THREE.BoxGeometry(bw, bh, .012), rim, x, y, .004, hookO.m, false); }
  HOOK_C1 = p.c.clone().addScaledVector(dv, .445).addScaledVector(p.n, .055);
  HOOK_C2 = HOOK_C1.clone().addScaledVector(dv, .16); HOOK_C2.y -= .12;
  const lead = dv.clone().applyAxisAngle(p.u, HK.phi2);   // bord d'attaque à l'impact
  HOOK_END = HIT.clone().addScaledVector(lead, -.43); HOOK_END.y += .01;
  ev(T.hookSlide, "verre_glisse", { d: .4 }); ev(T.hookHit, "verre_casse"); ev(T.hookHit + .06, "eclats");
  // éclats
  const mat = M(0xffffff, { roughness: .15, metalness: .3, emissive: 0x9ab8b0, emissiveIntensity: .3 });
  shardIM = inst(new THREE.TetrahedronGeometry(1, 0), mat, SH_N);
  for (let i = 0; i < SH_N; i++) {
    let x, z, a, rr, n = 0;
    do { a = R(-PI, PI); rr = .14 + Math.pow(R(0, 1), .75) * .8; x = HIT.x + Math.cos(a) * rr; z = HIT.z + Math.sin(a) * rr; n++; } while (n < 40 && (inBin(x, z, .07) || x < 1.62));
    const s = R(.04, .1), rest = V(x, .012 + s * .07, z), mid = HIT.clone().lerp(rest, R(.72, .88)); mid.y = rest.y;
    SHARDS.push({ s, rest, mid, d1: R(.24, .44), h1: R(.2, .75) * (1.15 - rr * .45), d2: R(.09, .15), h2: R(.02, .06),
      rx: R(-.25, .25), ry: R(0, TAU), rz: R(-.25, .25), wx: R(-1, 1), wy: R(-1, 1), wz: R(-1, 1), tb: 7.95 + i * .009 });
    shardIM.setColorAt(i, C(i % 3 ? 0xd9ece6 : COL.oldGlass).offsetHSL(0, 0, R(-.04, .06)));
    BIN_LAND.push(7.95 + i * .009 + .35);
  }
  shardIM.instanceColor.needsUpdate = true;
  ev(8.3, "eclats", { v: .6 });
  flashMat = new THREE.SpriteMaterial({ map: softTex(), color: 0xeef8ff, transparent: true, depthWrite: false, opacity: 1 });
  flash = new THREE.Sprite(flashMat); flash.renderOrder = 2; G0.add(flash);
  const gm = new THREE.SpriteMaterial({ map: starTex(), color: 0xffffff, transparent: true, depthWrite: false });
  for (const [i, t0] of [[3, .84], [11, .95], [17, 1.08], [25, 1.25], [33, 1.45], [7, 1.7]]) { const s = new THREE.Sprite(gm); s.renderOrder = 2; G0.add(s); glints.push({ s, i, t0 }); }
  { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: gm.map, color: 0xffffff, transparent: true, depthWrite: false })); s.renderOrder = 2; G0.add(s); glints.push({ s, i: -1, t0: T.hookHit }); }
}
function updHook(t) {
  const m = hookO.m, p = hookO.p;
  if (t >= T.hookHit) { m.visible = false; return; }
  m.visible = true; m.scale.set(1, 1, 1);
  placeOnPane(m, p, 0);
  if (t < T.hookSlide) { if (t > .15) m.position.addScaledVector(p.n, .01 * Math.abs(Math.sin(t * 60)) * lin(.15, .35, t)); return; }
  if (t < HK.t1) { const k = (t - T.hookSlide) / (HK.t1 - T.hookSlide); m.position.addScaledVector(_v.copy(p.v).negate(), .445 * k * k).addScaledVector(p.n, .055 * Math.min(1, k * 5)); return; }
  let phi;
  if (t < HK.t2) { const k = (t - HK.t1) / (HK.t2 - HK.t1); phi = HK.phi1 * k * k; m.position.lerpVectors(HOOK_C1, HOOK_C2, k); }
  else { const k = (t - HK.t2) / (T.hookHit - HK.t2); phi = lerp(HK.phi1, HK.phi2, k); m.position.set(lerp(HOOK_C2.x, HOOK_END.x, k), lerp(HOOK_C2.y, HOOK_END.y, k * k), lerp(HOOK_C2.z, HOOK_END.z, k)); }
  m.quaternion.premultiply(_q.setFromAxisAngle(p.u, phi));
}
function updShards(t) {
  if (t < T.hookHit || t > 8.75) { shardIM.count = 0; } else {
    shardIM.count = SH_N; const tau = t - T.hookHit + .03;
    for (let i = 0; i < SH_N; i++) {
      const s = SHARDS[i]; let sc = 1, sp;
      if (t >= s.tb) {
        const k = (t - s.tb) / .35;
        if (k >= 1) { dummy.scale.setScalar(0); dummy.updateMatrix(); shardIM.setMatrixAt(i, dummy.matrix); continue; }
        arcTo(_v, s.rest, BIN_END, .55, k); sc = 1 - .4 * k; sp = k * 9;
      } else {
        if (tau < s.d1) { const k = tau / s.d1; _v.lerpVectors(HIT, s.mid, k); _v.y = lerp(HIT.y, s.mid.y, k) + 4 * s.h1 * k * (1 - k); }
        else if (tau < s.d1 + s.d2) { const k = (tau - s.d1) / s.d2; _v.lerpVectors(s.mid, s.rest, k); _v.y += 4 * s.h2 * k * (1 - k); }
        else _v.copy(s.rest);
        const e = clamp(1 - tau / (s.d1 + s.d2)); sp = e * e * 7;
      }
      dummy.position.copy(_v); dummy.rotation.set(s.rx + s.wx * sp, s.ry + s.wy * sp, s.rz + s.wz * sp);
      dummy.scale.set(s.s * sc, s.s * .14 * sc, s.s * .75 * sc); dummy.updateMatrix(); shardIM.setMatrixAt(i, dummy.matrix);
    }
    shardIM.instanceMatrix.needsUpdate = true;
  }
  const tf = t - T.hookHit;
  flash.visible = tf >= 0 && tf < .18;
  if (flash.visible) { flash.position.set(HIT.x, .22, HIT.z); flash.scale.setScalar(.85 * (.5 + .5 * eOut(Math.min(1, tf / .05)))); flashMat.opacity = .85 * (1 - sm(.02, .18, tf)); }
  for (const gl of glints) {
    if (gl.i < 0) {   // étoile d'impact
      const k = (t - gl.t0) / .16; gl.s.visible = k >= 0 && k < 1;
      if (gl.s.visible) { gl.s.position.set(HIT.x, .16, HIT.z); gl.s.scale.setScalar(.75 * (1 - k * k)); gl.s.material.rotation = k * .6; }
      continue;
    }
    const k = (t - gl.t0) / .22; gl.s.visible = k > 0 && k < 1;
    if (gl.s.visible) { const r = SHARDS[gl.i].rest; gl.s.position.set(r.x, r.y + .04, r.z); gl.s.scale.setScalar(.26 * Math.sin(PI * k)); }
  }
}

// ===========================================================================================================
// RONCES (TubeGeometry 5 côtés, Catmull-Rom, effilées, épines et feuilles fusionnées, couleurs par sommet)
const STEMS = [];
let bramMat;
function stemGeo(pts, r0, r1, seed, thornK = 1, leafK = 1) {
  const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
  const Lc = curve.getLength(), segs = Math.max(8, Math.round(Lc * 20)), RS = 5;
  const tube = new THREE.TubeGeometry(curve, segs, 1, RS, false);
  const pos = tube.attributes.position, col = new Float32Array(pos.count * 3);
  const cBase = C(COL.thorn).lerp(C(COL.darkWood), .4), cMid = C(COL.bramble), cTip = C(COL.bramble2), c = C(0), P = V(0, 0, 0);
  for (let j = 0; j <= segs; j++) {
    const u = j / segs; curve.getPointAt(u, P);
    const r = lerp(r0, r1, u) * (1 + .1 * Math.sin(u * 37 + seed));
    if (u < .45) c.copy(cBase).lerp(cMid, u / .45); else c.copy(cMid).lerp(cTip, (u - .45) / .55);
    c.offsetHSL(0, 0, (hr(seed, j) - .5) * .05);
    for (let i = 0; i <= RS; i++) {
      const idx = j * (RS + 1) + i;
      _v.fromBufferAttribute(pos, idx).sub(P).multiplyScalar(r).add(P); pos.setXYZ(idx, _v.x, _v.y, _v.z);
      col[idx * 3] = c.r; col[idx * 3 + 1] = c.g; col[idx * 3 + 2] = c.b;
    }
  }
  tube.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const parts = [tube], Tg = V(0, 0, 0), dir = V(0, 0, 0), tmp = V(0, 0, 0);
  const nTh = Math.round(Lc * 12 * thornK);
  for (let k = 0; k < nTh; k++) {
    const u = clamp((k + .5) / nTh + (hr(seed, k, 1) - .5) * .5 / nTh, .02, .98);
    curve.getPointAt(u, P); curve.getTangentAt(u, Tg);
    tmp.set(hr(seed, k, 2) - .5, hr(seed, k, 3) - .5, hr(seed, k, 4) - .5); dir.crossVectors(Tg, tmp);
    if (dir.lengthSq() < 1e-4) continue; dir.normalize().addScaledVector(Tg, .35).normalize();
    const r = lerp(r0, r1, u), h = .045 + .025 * hr(seed, k, 5);
    const cg = new THREE.ConeGeometry(.01 + r * .3, h, 4);
    cg.applyQuaternion(_q.setFromUnitVectors(YA, dir)); cg.translate(P.x + dir.x * (r + h * .35), P.y + dir.y * (r + h * .35), P.z + dir.z * (r + h * .35));
    parts.push(setCol(cg, C(COL.thorn).offsetHSL(0, 0, .06 + hr(seed, k, 6) * .08)));
  }
  const nLf = Math.round(Lc * 3.2 * leafK), LEAF_C = [COL.green[2], COL.green[0], 0x7a3a28, 0x5e6b33, 0x8a5a2a];
  for (let k = 0; k < nLf; k++) {
    const u = clamp(.15 + .85 * (k + hr(seed, k, 7)) / nLf, 0, .99);
    curve.getPointAt(u, P); curve.getTangentAt(u, Tg);
    tmp.set(hr(seed, k, 8) - .5, hr(seed, k, 9) - .2, hr(seed, k, 10) - .5); dir.crossVectors(Tg, tmp).normalize();
    const lg = new THREE.CircleGeometry(1, 4); lg.scale(.032, .065, 1);
    lg.rotateZ(hr(seed, k, 11) * PI); lg.applyQuaternion(_q.setFromEuler(new THREE.Euler(hr(seed, k, 12) * TAU, hr(seed, k, 13) * TAU, 0)));
    const rr = lerp(r0, r1, u) + .05; lg.translate(P.x + dir.x * rr, P.y + dir.y * rr, P.z + dir.z * rr);
    parts.push(setCol(lg, C(LEAF_C[Math.floor(hr(seed, k, 14) * LEAF_C.length) % LEAF_C.length]).offsetHSL(0, 0, (hr(seed, k, 15) - .5) * .08)));
  }
  return mergeGeometries(parts);
}
function addStem(pts, r0, r1, kind, opts = {}) {
  const seed = STEMS.length * 7.31 + 1.7, pivot = (opts.pivot || pts[0]).clone();
  const geo = opts.more ? mergeGeometries([stemGeo(pts, r0, r1, seed, opts.thorn ?? 1, opts.leaf ?? 1), ...opts.more.map(([p2, a, b], i) => stemGeo(p2, a, b, seed + 3.3 * (i + 1)))]) : stemGeo(pts, r0, r1, seed, opts.thorn ?? 1, opts.leaf ?? 1);
  geo.translate(-pivot.x, -pivot.y, -pivot.z);
  const g = grp(); g.position.copy(pivot);
  const m = new THREE.Mesh(geo, bramMat); m.castShadow = true; m.receiveShadow = true; g.add(m);
  const s = { g, pivot, kind, seed, tc: opts.tc ?? 99, fly: V(R(-1, 1), R(-1, 1), R(-1, 1)).normalize() };
  STEMS.push(s); return s;
}
const RT = V(ROOT.x, .17, ROOT.z);
const holePt = (id, a, b, c = 0) => { const p = PANE[id]; return p.c.clone().addScaledVector(p.n, a).addScaledVector(p.v, b).addScaledVector(p.u, c); };
const CUTS = [];   // { tc, K (point de coupe), roll }
function buildBrambles() {
  bramMat = M(0xffffff, { vertexColors: true, roughness: .8, side: THREE.DoubleSide });
  // intérieur (restent jusqu'à l'arrachage)
  addStem([RT, V(-.15, .7, .15), V(-.55, 1.25, -.3), V(-.95, 1.2, -.9), V(-1.15, .75, -1.35), V(-1.2, .35, -1.6)], .036, .012, "root");
  addStem([RT, V(.3, .75, .1), V(.75, 1.3, -.45), V(1.1, 1.25, -1.1), V(1.2, .8, -1.55), V(1.15, .4, -1.8)], .036, .012, "root");
  addStem([RT, V(-.25, .65, .65), V(-.7, 1.0, 1.05), V(-1.1, .85, 1.45), V(-1.2, .45, 1.7)], .032, .012, "root");
  addStem([RT, V(.35, .6, .6), V(.8, .95, .95), V(1.15, .8, 1.35), V(1.25, .4, 1.55)], .032, .012, "root");
  addStem([RT, V(-.1, .5, -.3), V(-.2, .9, -.9), V(.1, 1.1, -1.4), V(.4, .8, -1.75), V(.5, .35, -1.85)], .03, .012, "root");
  // par les trous du toit RR et du flanc R
  addStem([RT, V(.1, .9, .5), V(.22, 1.85, .72), holePt("RR.3.1", -.35, 0), holePt("RR.3.1", .12, .05), holePt("RR.3.1", .36, -.12, .04), holePt("RR.3.1", .28, -.45, .08), holePt("RR.3.1", .12, -.78, .12)], .04, .014, "root");
  addStem([RT, V(.12, 1.0, .2), V(.2, 1.9, .05), holePt("RR.2.1", -.35, 0), holePt("RR.2.1", .12, 0), holePt("RR.2.1", .34, -.1, -.08), holePt("RR.2.1", .26, -.42, -.15), holePt("RR.2.1", .1, -.72, -.2)], .038, .014, "root");
  addStem([RT, V(.35, .85, 0), V(.7, 1.55, -.5), holePt("RR.1.0", -.3, 0), holePt("RR.1.0", .12, .05), holePt("RR.1.0", .3, -.15, .05), holePt("RR.1.0", .2, -.42, .1), holePt("RR.1.0", .05, -.6, .12), V(1.62, 1.55, -.78)], .036, .013, "root");
  addStem([RT, V(.45, .7, .55), V(.95, 1.3, .75), V(1.25, 1.5, .8), V(1.55, 1.58, .82), V(1.78, 1.42, .88), V(1.9, 1.05, .95), V(1.95, .62, 1.0)], .036, .013, "root");
  // parties intérieures des tiges de la porte et du pignon (restent), parties extérieures (coupées)
  const K = {
    D4: V(.1, .55, 2.02), D1: V(.22, .72, 2.02), D2: V(.12, 1.18, 2.02), D3: V(.32, 1.62, 2.02), D5: V(.36, 1.84, 2.02), D6: V(.3, .95, 2.02),
    G: V(.72, 2.12, 2.03), G2: V(.58, 2.02, 2.03),
  };
  addStem([RT, V(.06, .45, 1.1), V(.08, .55, 1.7), K.D4], .03, .026, "root", { leaf: .5 });
  addStem([RT, V(.12, .55, .95), V(.2, .7, 1.6), K.D1], .034, .028, "root", { leaf: .5 });
  addStem([RT, V(.02, .85, .9), V(.08, 1.15, 1.6), K.D2], .034, .028, "root", { leaf: .5 });
  addStem([RT, V(.22, .95, .85), V(.3, 1.5, 1.55), K.D3], .034, .028, "root", { leaf: .5 });
  addStem([RT, V(.1, 1.2, .9), V(.25, 1.75, 1.6), K.D5], .03, .025, "root", { leaf: .5 });
  addStem([RT, V(.15, .7, .9), V(.25, .92, 1.6), K.D6], .03, .025, "root", { leaf: .5 });
  addStem([RT, V(.25, 1.1, .9), V(.5, 1.75, 1.55), V(.66, 2.03, 1.9), K.G], .034, .026, "root", { leaf: .5 });
  addStem([RT, V(.2, 1.2, .8), V(.42, 1.85, 1.5), V(.55, 2.0, 1.92), K.G2], .03, .025, "root", { leaf: .5 });
  const cut = (pts, r0, r1, tc, roll, more) => { const s = addStem(pts, r0, r1, "cut", { tc, pivot: pts[0], more }); CUTS.push({ tc, K: pts[0].clone(), roll }); return s; };
  const CB = V(1.6, .3, 2.22), CM = V(1.53, .72, 2.14), CS = V(1.5, 1.02, 2.13), CU = V(1.51, 1.38, 2.12);
  const tcs = [1.40, 1.73, 2.06, 2.39, 2.72, 3.05, 3.38, 3.71, 4.04, 4.37];
  // grosse ronce du coin avant droit : le haut (1.40), puis le pied avec la pousse latérale (1.73) — plan encore large
  cut([CU, V(1.54, 1.6, 2.1), V(1.5, 1.85, 2.12), V(1.38, 2.05, 2.15), V(1.15, 2.2, 2.17), V(.95, 2.17, 2.21), V(.82, 1.98, 2.27), V(.78, 1.78, 2.3)], .04, .014, tcs[0], -.35);
  cut([CB, V(1.53, .55, 2.16), CM, V(1.54, .88, 2.11), V(1.5, 1.05, 2.13), V(1.54, 1.22, 2.1), CU], .05, .04, tcs[1], .15,
    [[[CS, V(1.28, 1.1, 2.15), V(1.08, 1.02, 2.16), V(.88, 1.12, 2.16), V(.68, 1.0, 2.15), V(.55, .82, 2.16)], .026, .011]]);
  addStem([V(1.64, .0, 2.26), V(1.62, .15, 2.24), CB], .055, .05, "stub", { tc: tcs[1] + .12, leaf: 0 });
  // tiges de la porte et du pignon (plan S1B)
  cut([K.D4, V(.14, .58, 2.3), V(.3, .42, 2.55), V(.42, .15, 2.75), V(.46, .03, 2.85)], .026, .012, tcs[2], -.3);
  cut([K.D1, V(.3, .76, 2.32), V(.46, .6, 2.62), V(.58, .3, 2.86), V(.64, .05, 3.05)], .028, .012, tcs[3], .2);
  cut([K.D2, V(.2, 1.3, 2.32), V(.36, 1.22, 2.6), V(.48, .9, 2.8), V(.55, .5, 2.9), V(.58, .15, 2.95)], .028, .012, tcs[4], -.15);
  cut([K.D3, V(.4, 1.75, 2.28), V(.6, 1.72, 2.48), V(.8, 1.45, 2.58), V(.9, 1.08, 2.62)], .028, .012, tcs[5], .35);
  cut([K.D5, V(.45, 1.98, 2.24), V(.65, 2.0, 2.4), V(.85, 1.85, 2.45), V(.95, 1.6, 2.46)], .025, .011, tcs[6], -.25);
  cut([K.D6, V(.42, 1.0, 2.3), V(.66, .85, 2.5), V(.8, .55, 2.6), V(.84, .25, 2.64)], .026, .011, tcs[7], .2);
  cut([K.G, V(.76, 2.22, 2.3), V(.9, 2.1, 2.52), V(1.02, 1.85, 2.62), V(1.05, 1.55, 2.64)], .03, .012, tcs[8], -.2);
  cut([K.G2, V(.5, 2.15, 2.3), V(.34, 2.12, 2.5), V(.24, 1.98, 2.64), V(.22, 1.75, 2.7)], .028, .012, tcs[9], .3);
  tcs.forEach((tc, i) => { ev(tc, "secateur", { v: .9 + .1 * hr(i, 2) }); if (i % 2 === 0) ev(tc + .04, "ronce"); });
}
function updStems(t, sp) {
  for (const s of STEMS) {
    const g = s.g; g.position.copy(s.pivot); g.rotation.set(0, 0, 0); g.scale.setScalar(1); g.visible = true;
    if (s.kind === "cut") {
      if (t < s.tc) continue;
      const tau = t - s.tc; if (tau >= .55) { g.visible = false; continue; }
      if (tau < .09) { g.position.y -= .03 * tau / .09; g.rotation.set(.15 * tau / .09, 0, -.1 * tau / .09); continue; }
      const k = (tau - .09) / .46;
      _v.copy(s.pivot); _v.y -= .03; arcTo(g.position, _v, SKIP_END, 1.1, eIn(k) * .6 + k * .4);
      g.quaternion.setFromAxisAngle(s.fly, k * 5); g.scale.setScalar(Math.max(.001, 1 - .7 * k));
    } else if (s.kind === "stub") {
      const k = clamp((t - s.tc) / .25); if (k >= 1) { g.visible = false; continue; }
      g.scale.setScalar(Math.max(.001, 1 - eIn(k)));
    } else {
      if (t >= T.root0 && t < T.rootPull) {
        const a = sm(T.root0, T.root0 + .25, t) * .022 + sm(4.9, 5.04, t) * .01;
        g.rotation.set(a * Math.sin(t * 71 + s.seed), 0, a * Math.sin(t * 83 + s.seed * 2));
      }
      if (t >= T.rootPull) {
        const k = clamp((t - T.rootPull) / .16); if (k >= 1) { g.visible = false; continue; }
        g.position.lerpVectors(s.pivot, sp, eIn(k)); g.scale.setScalar(Math.max(.001, 1 - eIn(k)));
      }
    }
  }
}

// ===========================================================================================================
// SOUCHE, MOTTE, GERBE DE TERRE
let stump, mound, soilIM, stumpCurve;
const SOIL = [], SOIL_N = 44;
function buildStump() {
  stump = grp();
  const wood = M(COL.darkWood, { roughness: .95 }), rootM = M(C(COL.darkWood).lerp(C(COL.soil), .4));
  add(jit(new THREE.CylinderGeometry(.11, .17, .26, 7), .035), wood, 0, .06, 0, stump);
  add(jit(new THREE.CylinderGeometry(.07, .1, .12, 6), .03), M(C(COL.darkWood).offsetHSL(0, 0, .06)), .02, .22, .01, stump);
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .4, c = add(new THREE.ConeGeometry(.03, .22, 5), M(i % 2 ? COL.bramble : COL.thorn), Math.cos(a) * .05, .3, Math.sin(a) * .05, stump); c.rotation.set(Math.sin(a) * .5, 0, -Math.cos(a) * .5); }
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * TAU + R(-.3, .3), r = R(.3, .45);
    const cv = new THREE.CatmullRomCurve3([V(Math.cos(a) * .08, -.02, Math.sin(a) * .08), V(Math.cos(a) * r * .5, -.14, Math.sin(a) * r * .5), V(Math.cos(a + .3) * r, -.3, Math.sin(a + .3) * r), V(Math.cos(a + .5) * r * 1.1, -.42, Math.sin(a + .5) * r * 1.1)]);
    add(new THREE.TubeGeometry(cv, 10, R(.014, .024), 4, false), rootM, 0, 0, 0, stump, false);
  }
  mound = add(jit(new THREE.SphereGeometry(1, 9, 4, 0, TAU, 0, PI / 2), .12), M(COL.soil, { roughness: 1 }), ROOT.x, .035, ROOT.z, G0, false);
  stumpCurve = new THREE.CatmullRomCurve3([V(ROOT.x, .04, ROOT.z), V(.1, .62, .78), V(.16, 1.0, 1.6), V(.4, 1.2, 2.5), V(1.4, 2.15, 2.45), V(2.55, 2.25, .55), V(SKIP.x, .9, SKIP.z - .05), SKIP_END.clone()], false, "centripetal");
  const sm_ = M(0xffffff, { roughness: 1 });
  soilIM = inst(jit(new THREE.IcosahedronGeometry(1, 0), .15), sm_, SOIL_N);
  for (let i = 0; i < SOIL_N; i++) {
    const a = R(0, TAU), hs = R(.7, 2.1), vy = R(2.6, 4.6);
    SOIL.push({ x0: ROOT.x + Math.cos(a) * R(0, .12), z0: ROOT.z + Math.sin(a) * R(0, .12), vx: Math.cos(a) * hs, vz: Math.sin(a) * hs, vy, s: R(.035, .075), t0: T.rootPull + R(0, .04), rx: R(0, 6), ry: R(0, 6) });
    soilIM.setColorAt(i, C(COL.soil).offsetHSL(0, R(-.05, .05), R(-.08, .06)));
  }
  soilIM.instanceColor.needsUpdate = true;
  ev(T.rootPull, "arrache_racine"); ev(T.rootPull + .07, "terre_pluie"); ev(T.root1, "benne");
  SKIP_LAND.push(T.root1);
}
function stumpPos(t, out) {
  if (t < T.rootPull) { out.set(ROOT.x, .04, ROOT.z); if (t > 4.95) out.y += .04 * sm(4.95, 5.04, t); return out; }
  return stumpCurve.getPoint(clamp((t - T.rootPull) / (T.root1 - T.rootPull)), out);
}
function updStump(t, sp) {
  stump.visible = t < T.root1; stump.position.copy(sp); stump.rotation.set(0, 0, 0); stump.scale.setScalar(1);
  if (t >= T.root0 && t < T.rootPull) { const a = sm(T.root0, T.root0 + .25, t) * .012; stump.position.x += a * Math.sin(t * 97); stump.position.z += a * Math.sin(t * 89); }
  if (t >= T.rootPull) { const k = clamp((t - T.rootPull) / (T.root1 - T.rootPull)); stump.rotation.set(-k * 5.5, k * 2, k * 1.5); stump.scale.setScalar(1 - .25 * k); }
  // motte : bombe avant l'arrachage, s'aplatit après, part avec le souffleur
  let sx = .38, sy = .12;
  if (t > 4.95 && t < T.rootPull) sy *= 1 + 1.2 * sm(4.95, 5.04, t);
  if (t >= T.rootPull) { const k = sm(T.rootPull, T.rootPull + .1, t); sy = lerp(.12 * 2.2, .035, k); sx = lerp(.38, .46, k); }
  const kb = sm(6.66, 6.86, t); sx *= 1 - kb; sy *= 1 - kb;
  mound.visible = kb < 1; mound.scale.set(Math.max(.001, sx), Math.max(.001, sy), Math.max(.001, sx * .9));
  // gerbe de terre
  if (t < T.rootPull || t > 6.0) { soilIM.count = 0; return; }
  soilIM.count = SOIL_N;
  for (let i = 0; i < SOIL_N; i++) {
    const s = SOIL[i], tau = Math.max(0, t - s.t0), g = 9.8, tl = (s.vy + Math.sqrt(s.vy * s.vy + 2 * g * .1)) / g;
    const tt = Math.min(tau, tl);
    let x = s.x0 + s.vx * tt, z = s.z0 + s.vz * tt, y = .12 + s.vy * tt - .5 * g * tt * tt;
    x = clamp(x, -1.3, 1.3); z = clamp(z, -1.9, 2.6);
    const shrink = 1 - sm(5.55, 5.95, t), sc = s.s * (t < s.t0 ? 0 : shrink);
    dummy.position.set(x, Math.max(.05, y), z); dummy.rotation.set(s.rx + tt * 9, s.ry + tt * 7, 0); dummy.scale.setScalar(Math.max(.0001, sc)); dummy.updateMatrix();
    soilIM.setMatrixAt(i, dummy.matrix);
  }
  soilIM.instanceMatrix.needsUpdate = true;
}

// ===========================================================================================================
// SÉCATEUR (poignées rouges, lames qui claquent)
let sec, secA, secB;
const SEC_IN = V(2.0, 2.5, 3.6), SEC_OUT = V(2.7, 2.7, 3.0);
function buildSecateur() {
  sec = grp();
  const steel = M(0xb8bcc0, { metalness: .6, roughness: .3 }), red = M(C(COL.rug).offsetHSL(0, .15, .08), { roughness: .5 }), dark = M(COL.iron);
  const half = (sgn) => {
    const g = grp(sec);
    const bl = new THREE.BoxGeometry(.2, .05, .012); const p = bl.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getX(i) > 0) p.setY(i, p.getY(i) * .35 + sgn * .012);
    bl.computeVertexNormals(); add(bl, steel, .1, sgn * .012, sgn * .007, g, false);
    const hd = add(new THREE.BoxGeometry(.24, .05, .035), red, -.14, -sgn * .03, sgn * .007, g, false); hd.rotation.z = sgn * .12;
    add(new THREE.BoxGeometry(.04, .052, .037), dark, -.035, -sgn * .01, sgn * .007, g, false);
    return g;
  };
  secA = half(1); secB = half(-1);
  add(new THREE.CylinderGeometry(.016, .016, .04, 8), dark, 0, 0, 0, sec, false).rotation.x = PI / 2;
  sec.scale.setScalar(1.6);
  for (const c of CUTS) {
    c.q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 18 * DEG, PI + c.roll));
    const bd = V(1, 0, 0).applyQuaternion(c.q);
    c.pos = c.K.clone().addScaledVector(bd, -.12).add(V(.03, 0, .06));
  }
}
function updSecateur(t) {
  const n = CUTS.length, tIn = CUTS[0].tc - .4, tOut = CUTS[n - 1].tc + .1;
  sec.visible = t >= tIn && t < tOut + .2;
  if (!sec.visible) return;
  if (t < CUTS[0].tc - .1) { const k = eOut(lin(tIn, CUTS[0].tc - .1, t)); sec.position.lerpVectors(SEC_IN, CUTS[0].pos, k); sec.quaternion.copy(CUTS[0].q); }
  else if (t >= tOut) { const k = eIn(lin(tOut, tOut + .2, t)); sec.position.lerpVectors(CUTS[n - 1].pos, SEC_OUT, k); sec.quaternion.copy(CUTS[n - 1].q); }
  else {
    let i = 0; while (i < n - 1 && t >= CUTS[i + 1].tc - .1) i++;
    const a = CUTS[i], b = CUTS[Math.min(n - 1, i + 1)], m0 = a.tc + .1, m1 = b.tc - .1;
    if (i === n - 1 || t < m0) { sec.position.copy(a.pos); sec.quaternion.copy(a.q); }
    else { const k = eInOut(lin(m0, m1, t)); arcTo(sec.position, a.pos, b.pos, .1, k); sec.quaternion.slerpQuaternions(a.q, b.q, k); }
  }
  let ang = .5;
  for (const c of CUTS) { const d = t - c.tc; if (d > -.1 && d < 0) ang = .5 * (1 - eIn((d + .1) / .1)); else if (d >= 0 && d < .12) ang = 0; else if (d >= .12 && d < .25) ang = Math.min(ang, .5 * eOut((d - .12) / .13)); }
  secA.rotation.z = ang / 2; secB.rotation.z = -ang / 2;
}

// ===========================================================================================================
// BRIC-À-BRAC : étagère, pots, chaise, brouette, vieille porte
const JUNK = [];
function pot(parent, broken, plant, seed) {
  const g = grp(parent), tm = M(C(COL.terracotta).offsetHSL(0, R(-.03, .03), R(-.06, .03)), { side: THREE.DoubleSide });
  add(new THREE.CylinderGeometry(.1, .072, .17, 9, 1, true, 0, broken ? 4.3 : TAU), tm, 0, .085, 0, g, false);
  add(new THREE.CylinderGeometry(.112, .112, .03, 9, 1, true, 0, broken ? 4.0 : TAU), tm, 0, .16, 0, g, false);
  add(new THREE.CircleGeometry(.072, 9), tm, 0, .004, 0, g, false).rotation.x = -PI / 2;
  add(new THREE.CircleGeometry(.088, 9), M(COL.soil), 0, .12, 0, g, false).rotation.x = -PI / 2;
  if (plant) for (let i = 0; i < 3; i++) { const c = add(new THREE.ConeGeometry(.008, R(.18, .32), 4), M(0x7a5a3a), R(-.03, .03), .22, R(-.03, .03), g, false); c.rotation.set(R(-.5, .5), 0, R(-.5, .5)); }
  return g;
}
function junkItem(obj, inside, tf, snd, f) {
  const p0 = obj.position.clone(), r0 = obj.rotation.clone();
  const pts = inside ? [p0, p0.clone().add(V(0, .45, .1)), V(.24, 1.0, 1.45), V(.4, 1.2, 2.45), V(1.7, 2.3, 1.9), V(2.85, 1.9, 0), SKIP_END.clone()]
    : [p0, p0.clone().add(V(0, .55, 0)), V((p0.x + SKIP.x) / 2, 2.0, (p0.z + SKIP.z) / 2 + .2), SKIP_END.clone()];
  const it = { obj, p0, r0, tf, dur: .42, curve: new THREE.CatmullRomCurve3(pts, false, "centripetal"), spin: V(R(-6, 6), R(-4, 4), R(-6, 6)) };
  JUNK.push(it); SKIP_LAND.push(tf + it.dur);
  if (snd === "pot_terre") ev(tf + it.dur, "pot_terre", { f });
  else if (snd) ev(tf + it.dur, snd);
  return it;
}
let door, doorHinge, doorSag;
function buildJunk() {
  const wood = M(C(COL.wood).lerp(C(COL.rock), .55)), wood2 = M(C(COL.darkWood).lerp(C(COL.rock), .35));
  // étagère effondrée (au fond à gauche, vue par la porte)
  const upA = add(new THREE.BoxGeometry(.035, 1.05, .32), wood2, -1.2, .52, -.05); upA.rotation.set(0, 0, .22);
  const upB = add(new THREE.BoxGeometry(.035, 1.05, .32), wood2, -.78, .06, -.62); upB.rotation.set(0, .5, PI / 2);
  const pl1 = add(new THREE.BoxGeometry(.9, .025, .26), wood, -.82, .33, .18); pl1.rotation.set(0, -.32, -.63);
  const pl2 = add(new THREE.BoxGeometry(.9, .025, .26), wood, -.95, .058, .78); pl2.rotation.set(0, .9, .06);
  const pl3 = add(new THREE.BoxGeometry(.85, .025, .24), wood, -.58, .075, -.12); pl3.rotation.set(.05, -.4, .02);
  // pots
  const P1 = pot(G0, false, false); P1.position.set(-.95, .14, .38); P1.rotation.set(PI / 2, 0, .7);
  const P2 = pot(G0, false, true); P2.position.set(-.5, .045, -.55);
  const P3 = pot(G0, true, false); P3.position.set(-1.05, .045, 1.02); P3.rotation.y = 2.2;
  const P4 = pot(G0, false, true); P4.position.set(-.72, .045, 1.32);
  const P5 = pot(G0, false, true); P5.position.set(.62, 0, 2.55);
  const P6 = pot(G0, true, false); P6.position.set(1.3, .1, 2.62); P6.rotation.set(PI / 2 - .1, 0, -1.1);
  // chaise cassée, appuyée contre le pignon (à droite de la porte)
  const ch = grp(); const cw = M(C(COL.wood).lerp(C(COL.rock), .3));
  add(new THREE.BoxGeometry(.38, .03, .36), cw, 0, .42, 0, ch);
  for (const [x, z, h] of [[.16, .15, .42], [-.16, -.15, .42], [.16, -.15, .3]]) add(new THREE.BoxGeometry(.03, h, .03), cw, x, .42 - h / 2, z, ch);
  for (const x of [-.16, .16]) add(new THREE.BoxGeometry(.03, .48, .03), cw, x, .66, -.165, ch);
  add(new THREE.BoxGeometry(.36, .06, .02), cw, 0, .82, -.165, ch); const sl = add(new THREE.BoxGeometry(.3, .05, .02), cw, .03, .66, -.165, ch); sl.rotation.z = .25;
  ch.position.set(.98, .02, 2.36); ch.rotation.set(-.28, .35, .12);
  // brouette rouillée renversée (le long du flanc droit, visible dès l'image 0)
  const wb = grp(); const rust = M(COL.rust, { roughness: .8, metalness: .2 });
  const tray = add(trapBox(.5, .7, .26, .58), rust, 0, .13, 0, wb);
  add(new THREE.BoxGeometry(.72, .02, .6), M(C(COL.rust).offsetHSL(0, 0, -.06)), 0, .005, 0, wb, false);
  const wh = add(new THREE.CylinderGeometry(.14, .14, .06, 10), M(COL.rubber), .5, .3, 0, wb); wh.rotation.x = PI / 2;
  for (const s of [-1, 1]) { const h = add(new THREE.BoxGeometry(1.0, .035, .035), M(COL.darkWood), -.1, .2, s * .2, wb); h.rotation.z = -.22; add(new THREE.BoxGeometry(.03, .18, .03), rust, -.12, .33, s * .2, wb); }
  wb.position.set(2.02, 0, -.2); wb.rotation.set(.12, .55, 0);
  // envols vers la benne (5.6 → 6.6), un par un
  let tf = T.junk0 + .01;
  const seq = [[P5, false, "pot_terre"], [P6, false, "pot_terre"], [ch, false, "bois"], [P4, true, "pot_terre"], [P3, true, "pot_terre"], [P1, true, "pot_terre"], [P2, true, "pot_terre"], [pl1, true, "bois"], [upA, true, null], [pl2, true, "bois"], [upB, true, null], [pl3, true, null], [wb, false, "benne"]];
  seq.forEach(([o, ins, snd], i) => { junkItem(o, ins, tf, snd, PENTA[(i * 4 + 1) % 6] * .5); tf += .06; });
  // vieille porte grise, pendue de travers (une seule charnière), entrouverte vers l'extérieur
  doorHinge = grp(); doorSag = grp(doorHinge); door = grp(doorSag);
  const dw = M(C(COL.wood).lerp(C(COL.rock), .7).offsetHSL(0, -.05, .05)), dw2 = M(C(COL.wood).lerp(C(COL.rock), .6).offsetHSL(0, 0, -.04));
  const DW = .76, DH = 1.8;
  add(new THREE.BoxGeometry(.07, DH, .045), dw, .035, DH / 2, 0, door); add(new THREE.BoxGeometry(.07, DH, .045), dw, DW - .035, DH / 2, 0, door);
  for (const y of [.035, .9, DH - .035]) add(new THREE.BoxGeometry(DW - .14, .07, .045), dw, DW / 2, y, 0, door);
  for (let i = 0; i < 3; i++) { if (i === 1) continue; add(new THREE.BoxGeometry(.205, .8, .025), dw2, .07 + .103 + i * .207, .47, 0, door); }
  const br = add(new THREE.BoxGeometry(.06, .92, .03), dw, DW / 2, .47, .012, door); br.rotation.z = .72;
  const gl = new THREE.Shape([[.07, DH - .07], [DW - .07, DH - .07], [DW - .07, 1.45], [.56, 1.38], [.6, 1.24], [.43, 1.14], [.33, 1.0], [.2, 1.07], [.07, .935]].map(([x, y]) => new THREE.Vector2(x, y)));
  const gm = new THREE.Mesh(fixUV(new THREE.ShapeGeometry(gl)), glassMats[5]); gm.renderOrder = 1; door.add(gm);
  add(new THREE.BoxGeometry(.22, .035, .05), M(COL.iron), .1, .25, 0, door, false);
  const hb = add(new THREE.BoxGeometry(.16, .035, .05), M(COL.rust), .08, DH - .3, .03, door, false); hb.rotation.z = -.5;
  add(new THREE.SphereGeometry(.03, 6, 4), M(COL.rust), DW - .09, .95, .04, door, false);
  ev(T.oldDoor + .14, "porte_tombe");
  SKIP_LAND.push(T.oldDoor + .42);
}
function updJunk(t) {
  for (const it of JUNK) {
    const o = it.obj; o.position.copy(it.p0); o.rotation.copy(it.r0); o.scale.setScalar(1); o.visible = true;
    if (t < it.tf) continue;
    const k = (t - it.tf) / it.dur; if (k >= 1) { o.visible = false; continue; }
    it.curve.getPoint(k, o.position);
    o.rotation.set(it.r0.x + it.spin.x * k, it.r0.y + it.spin.y * k, it.r0.z + it.spin.z * k); o.scale.setScalar(1 - .3 * k);
  }
  // vieille porte : 10.20 se décroche et tombe à plat ; 10.40 → 10.62 file dans la benne
  doorHinge.visible = t < T.oldDoor + .42;
  doorHinge.position.set(-.37, .1, 2.04); doorHinge.rotation.set(0, -55 * DEG, 0); doorHinge.scale.setScalar(1);
  doorSag.rotation.set(.03, 0, -.075);
  if (t >= T.oldDoor) {
    const d = t - T.oldDoor;
    if (d < .14) { const k = d / .14; doorSag.rotation.set(.03 + (PI / 2 - .03) * eIn(k), 0, -.075 * (1 - k)); doorHinge.position.y = lerp(.1, .03, k); }
    else { doorSag.rotation.set(PI / 2, 0, 0); doorHinge.position.y = .03;
      if (d >= .2) { const k = (d - .2) / .22; _v.set(-.37, .03, 2.04); arcTo(doorHinge.position, _v, _v2.set(SKIP.x - .3, .5, SKIP.z + .2), 1.2, k); doorHinge.rotation.y = -55 * DEG + k * 2.2; doorHinge.scale.setScalar(1 - .35 * k); } }
  }
}

// ===========================================================================================================
// FEUILLES MORTES (150, InstancedMesh) et SOUFFLEUR
const LEAF_N = 150, LEAVES = [];
let leafIM, blower, blowCurve;
function leafGeo() {
  const g = new THREE.BufferGeometry();
  const P = [0, 0, .5, -.3, .07, 0, 0, 0, -.5, 0, 0, .5, 0, 0, -.5, .3, .07, 0];
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
}
function buildLeaves() {
  leafIM = inst(leafGeo(), M(0xffffff, { side: THREE.DoubleSide, roughness: .9 }), LEAF_N);
  leafIM.receiveShadow = true;
  blowCurve = new THREE.CatmullRomCurve3([V(-.7, .8, 3.2), V(.6, .7, 3.05), V(1.9, .7, 2.45), V(2.45, .75, 1.0), V(2.42, .8, -.6), V(2.0, 1.2, -2.4), V(1.0, 2.2, -3.6)], false, "centripetal");
  const samp = []; for (let i = 0; i <= 60; i++) samp.push(blowCurve.getPoint(i / 60));
  for (let i = 0; i < LEAF_N; i++) {
    let x, z, inside = i < 38, n = 0;
    if (inside) { do { x = R(-1.25, 1.25); z = R(-1.85, 1.85); n++; } while (n < 30 && Math.hypot(x - ROOT.x, z - ROOT.z) < .42); }
    else {
      do {
        const a = R(-1.2, 2.6), r = R(1.9, 4.6); x = Math.sin(a) * r * 1.05 + .3; z = Math.cos(a) * r; n++;
      } while (n < 60 && ((Math.abs(x) < 1.58 && Math.abs(z) < 2.15) || inBin(x, z, .05) || Math.hypot(x, z) > 4.9 || (Math.abs(x - SKIP.x) < .9 && Math.abs(z - SKIP.z) < .65)));
    }
    let best = 0, bd = 1e9; for (let k = 0; k <= 60; k++) { const d = Math.hypot(samp[k].x - x, samp[k].z - z); if (d < bd) { bd = d; best = k; } }
    const tt = inside ? 6.68 + R(0, .28) : T.blow0 + best / 60 - .04 + R(0, .06);
    const y = inside ? .046 : .014;
    LEAVES.push({ x, y, z, inside, s: R(.065, .11), ry: R(0, TAU), rx: R(-.25, .25), rz: R(-.25, .25), tt, ph: R(0, TAU), spd: R(.8, 1.2) });
    leafIM.setColorAt(i, C(COL.deadLeaf[i % 4]).offsetHSL(R(-.02, .02), R(-.05, .05), R(-.06, .05)));
  }
  leafIM.instanceColor.needsUpdate = true;
  // souffleur
  blower = grp();
  const body = M(COL.tool, { roughness: .5 }), dark = M(COL.rubber), metal = M(COL.bare, { metalness: .5, roughness: .4 });
  add(jit(new THREE.BoxGeometry(.24, .2, .3), .01), body, 0, 0, 0, blower, false);
  add(new THREE.CylinderGeometry(.09, .09, .12, 10), M(COL.skip), .14, 0, 0, blower, false).rotation.z = PI / 2;
  add(new THREE.BoxGeometry(.05, .05, .22), dark, 0, .14, 0, blower, false);
  const nz = add(new THREE.CylinderGeometry(.05, .04, .62, 8), metal, 0, -.04, .42, blower, false); nz.rotation.x = PI / 2;
  add(new THREE.CylinderGeometry(.055, .055, .05, 8), dark, 0, -.04, .74, blower, false).rotation.x = PI / 2;
  blower.scale.setScalar(1.2);
  ev(T.blow0, "souffleur", { d: 1.0 }); ev(T.blow0 + .1, "feuilles", { d: .9 });
}
function updLeaves(t) {
  if (t > 8.9) { leafIM.count = 0; } else {
    leafIM.count = LEAF_N;
    for (let i = 0; i < LEAF_N; i++) {
      const L = LEAVES[i]; let x = L.x, y = L.y, z = L.z, rx = L.rx, ry = L.ry, rz = L.rz, sc = L.s;
      if (t > L.tt) {
        const k = (t - L.tt) * L.spd / 1.15;
        if (k >= 1) { dummy.scale.setScalar(0); dummy.updateMatrix(); leafIM.setMatrixAt(i, dummy.matrix); continue; }
        let x0 = x, z0 = z, y0 = y, kk = k;
        if (L.inside) { const kd = Math.min(1, k / .3), ex = .2 + Math.sin(L.ph) * .25; x0 = lerp(x, ex, kd); z0 = lerp(z, 2.35, kd); y0 = lerp(y, .5, kd) + .3 * Math.sin(PI * kd); kk = Math.max(0, (k - .3) / .7); }
        const r0 = Math.hypot(x0, z0), a0 = Math.atan2(x0, z0), r = r0 + 1.1 * kk + 6.5 * kk * kk * kk, a = a0 + 3.6 * kk;
        x = Math.sin(a) * r; z = Math.cos(a) * r; y = y0 + 2.9 * Math.pow(kk, 1.1) + .3 * Math.sin(kk * 9 + L.ph) * kk;
        rx += k * 14 + L.ph; ry += k * 6; rz += k * 11; sc *= (1 + 1.3 * sm(0, .15, k)) * (1 - sm(.8, 1, k) * .9);
      }
      dummy.position.set(x, y, z); dummy.rotation.set(rx, ry, rz); dummy.scale.setScalar(sc); dummy.updateMatrix(); leafIM.setMatrixAt(i, dummy.matrix);
    }
    leafIM.instanceMatrix.needsUpdate = true;
  }
  const k = lin(T.blow0 - .05, T.blow1, t);
  blower.visible = t > T.blow0 - .05 && t < T.blow1;
  if (blower.visible) {
    blowCurve.getPoint(k, blower.position); blower.position.y += .05 * Math.sin(t * 31);
    _v.set(blower.position.x, 0, blower.position.z).normalize();
    blower.lookAt(_v2.copy(blower.position).add(_v).add(_v3.set(0, -.55, 0)));
  }
}

// ===========================================================================================================
const _sp = V(0, 0, 0);
export function build() {
  setSeed(4101);
  scene.add(G0);
  buildBins(); buildPanes(); buildHook(); buildBrambles(); buildStump(); buildSecateur(); buildJunk(); buildLeaves();
}
export function update(t) {
  G0.visible = t < 11.0;
  if (!G0.visible) return;
  for (const id in PANE_O) updPane(PANE_O[id], t);
  updShards(t);
  stumpPos(t, _sp);
  updStems(t, _sp); updStump(t, _sp);
  updSecateur(t); updJunk(t); updLeaves(t);
  updBin(skipB, t, SKIP_LAND.length); updBin(binB, t, BIN_LAND.length);
}
