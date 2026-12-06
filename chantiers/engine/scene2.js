// Épisode 2 : une piscine abandonnée devient un bain nordique (diorama 3D, rendu image par image).
// Ce fichier (intégrateur) construit le décor commun, la caméra, le ciel, le canard et charge les 5 modules d'actes :
//   ep2/m1_avant.js  (0 → 11.6 s)  bâche, déchets, vidange, raclette, échelle rouillée, plongeoir, grillage
//   ep2/m2_bassin.js (11.6 → 26 s) peinture grattée, carrelage cassé, enduit, mosaïque flocon, joints, éponge
//   ep2/m3_eau.js    (26 → 34.6 s) feuilles, dallage, margelles, échelle chromée, galets, remplissage
//   ep2/m4_sauna.js  (34.6 → 47.6 s) sauna tonneau, ponceuse, poêle, hache, feu, vapeur
//   ep2/m5_nuit.js   (47.6 → 62.5 s) décorations, sapin de Noël, lumières, nuit, bulles, neige
// Chaque module exporte build() (construit, une fois), update(t) (pure fonction de t) et éventuellement link().
import {
  THREE, scene, camera, composer, bloom, renderer, W, H, sky, skyU, sun, hemi, cloudMat, clouds, makeClouds, updClouds,
  M, mk, box, cyl, group, jit, pine, island, camAt, cutEvents, setTitle, setDay, updItems, ev, META, EVENTS,
  clamp, lerp, sm, lin, eOut, eIn, eInOut, hr, R, setSeed, V, C, colAt, numAt,
} from "./core.js";
import { DUR, POOL, ISL, PINES, TREE, DUCK, GREEN_TOP, WATER_TOP, SHAKES, X_SCRAPE, X_SAND, COL, SH, nightK } from "./ep2/layout.js";

window.DUR = DUR;
setTitle("PISCINE ABANDONNÉE", "→ BAIN NORDIQUE");
setSeed(21);
camera.setViewOffset(W, H, 0, -211, W, H);   // cadre décalé vers le bas : le sujet passe sous le titre et le compteur

// ---------------------------------------------------------------- île percée d'un trou rectangulaire pour le bassin
function slab(r, depth, y0, mat) {
  const sides = 18, WT = POOL.wall, sh = new THREE.Shape();
  for (let i = 0; i < sides; i++) { const a = i / sides * Math.PI * 2, v = [Math.cos(a) * r, Math.sin(a) * r]; i ? sh.lineTo(...v) : sh.moveTo(...v); }
  const hole = new THREE.Path(), x0 = POOL.x0 - WT, x1 = POOL.x1 + WT, y0h = -(POOL.z1 + WT), y1h = -(POOL.z0 - WT);
  hole.moveTo(x0, y0h); hole.lineTo(x0, y1h); hole.lineTo(x1, y1h); hole.lineTo(x1, y0h); hole.lineTo(x0, y0h); sh.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, y0, 0);
  const p = g.attributes.position;           // bosses seulement loin du trou (le bord du bassin reste droit)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (Math.hypot(x, z) < 4.2) continue;
    p.setXYZ(i, x + (hr(x * 3.1, y * 5.7, z * 2.3) - .5) * .12, y + (hr(z * 4.3, x * 1.9, y * 6.1) - .5) * .05, z + (hr(y * 2.9, z * 3.3, x * 4.7) - .5) * .12);
  }
  g.computeVertexNormals(); return mk(g, mat, 0, 0, 0);
}
const grassMat = M(COL.ground0); SH.grassMat = grassMat;
slab(ISL, .4, -.4, grassMat);
slab(ISL * .985, 1.1, -1.5, M(0x6b4a2e));
mk(jit(new THREE.CylinderGeometry(ISL * .9, .7, 3.8, 18, 4), .38), M(0x7b7268), 0, -3.4, 0);
for (let i = 0; i < 9; i++) {
  const a = R(0, Math.PI * 2), r = ISL * R(.9, .97);
  mk(jit(new THREE.IcosahedronGeometry(R(.15, .32), 0), .05), M(0x8d857a), Math.cos(a) * r, .05, Math.sin(a) * r);
}

// coque du bassin en béton brut (la couche « béton nu » ; les autres couches sont des peaux posées par m2)
const concrete = M(COL.concrete); SH.concreteMat = concrete;
{
  const { x0, x1, z0, z1, floor, wall: WT } = POOL, w = x1 - x0, d = z1 - z0, D = -floor;
  box(w, .1, d, concrete, POOL.cx, floor - .05, POOL.cz);
  box(w + 2 * WT, D + .05, WT, concrete, POOL.cx, -(D + .05) / 2, z0 - WT / 2);
  box(w + 2 * WT, D + .05, WT, concrete, POOL.cx, -(D + .05) / 2, z1 + WT / 2);
  box(WT, D + .05, d, concrete, x0 - WT / 2, -(D + .05) / 2, POOL.cz);
  box(WT, D + .05, d, concrete, x1 + WT / 2, -(D + .05) / 2, POOL.cz);
}

// sapins et arbre mort
SH.pines = PINES.map(([x, z, s]) => pine(x, z, s));
{
  const g = group(TREE.x, 0, TREE.z), bark = M(0x5a4636);
  cyl(.11, .17, 2.2, 6, bark, 0, 1.1, 0, g);
  const br = [[.9, .5, 1.6, .7, 0], [-.8, .4, 1.3, .6, 2.1], [.6, -.7, 1.9, .55, 4.0]];
  SH.treeBranches = [];
  for (const [dx, dz, y, L, a] of br) {
    const b = cyl(.04, .07, L, 5, bark, dx * .35, y + .25, dz * .35, g); b.rotation.set(dz * .9, 0, -dx * .9);
    SH.treeBranches.push(b);
  }
  for (let i = 0; i < 6; i++) mk(new THREE.IcosahedronGeometry(.06, 0), M([0xb0602a, 0xc88a3a][i % 2]), R(-.6, .6), R(1.6, 2.3), R(-.6, .6), g);
  SH.tree = g;
}
makeClouds(8);

// ---------------------------------------------------------------- le canard en plastique (fil rouge de l'épisode)
const duckMat = M(COL.duckGrime, { roughness: .5 }), beakMat = M(0x8a6a3a, { roughness: .5 });
const duck = group(); SH.duck = duck;
mk(new THREE.SphereGeometry(.13, 10, 8), duckMat, 0, 0, 0, duck).scale.set(1.2, .8, 1);
mk(new THREE.SphereGeometry(.08, 10, 8), duckMat, .1, .12, 0, duck);
const beak = mk(new THREE.ConeGeometry(.035, .08, 6), beakMat, .2, .11, 0, duck); beak.rotation.z = -Math.PI / 2;
for (const s of [-1, 1]) mk(new THREE.SphereGeometry(.014, 6, 4), M(0x111111), .15, .15, s * .05, duck);
const faceTo = (x, z, tx, tz) => Math.atan2(-(tz - z), tx - x);
const RY_CORNER = faceTo(DUCK.corner[0], DUCK.corner[2], POOL.cx, POOL.cz);
const RY_BENCH = faceTo(DUCK.bench[0], DUCK.bench[2], POOL.cx, POOL.cz);
function arc(a, b, k, h) { return [lerp(a[0], b[0], k), lerp(a[1], b[1], k) + h * 4 * k * (1 - k), lerp(a[2], b[2], k)]; }
function duckAt(t) {
  let p, ry, rz = .035 * Math.sin(2 * t), sy = 1;
  const f0 = [DUCK.float0[0] + .02 * Math.sin(.7 * 4.2), GREEN_TOP + .03, DUCK.float0[1]];
  if (t < 4.2) { p = [DUCK.float0[0] + .02 * Math.sin(.7 * t), GREEN_TOP + .03 + .015 * Math.sin(2.3 * t), DUCK.float0[1]]; ry = 2.45 + .1 * Math.sin(.5 * t); rz = .05 * Math.sin(1.7 * t); }
  else if (t < 4.55) { const k = eInOut(lin(4.2, 4.55, t)); p = arc(f0, DUCK.corner, k, .9); ry = lerp(2.45, RY_CORNER + Math.PI * 2, k); }
  else if (t < 42.0) {
    p = [...DUCK.corner]; ry = RY_CORNER; sy = lerp(.7, 1, eOut(lin(4.55, 4.78, t)));
    if (t > 25.4 && t < 26.2) rz += .16 * Math.sin(42 * (t - 25.4)) * Math.exp(-(t - 25.4) * 4);
  }
  else if (t < 42.5) { const k = eInOut(lin(42.0, 42.5, t)); p = arc(DUCK.corner, DUCK.bench, k, 1.1); ry = lerp(RY_CORNER, RY_BENCH, k); }
  else if (t < 51.2) { p = [...DUCK.bench]; ry = RY_BENCH; sy = lerp(.72, 1, eOut(lin(42.5, 42.72, t))); }
  else if (t < 51.6) { const k = eInOut(lin(51.2, 51.6, t)); p = arc(DUCK.bench, [DUCK.bath[0], WATER_TOP + .03, DUCK.bath[1]], k, .8); ry = lerp(RY_BENCH, RY_BENCH + .6, k); }
  else {
    const a = t - 51.6;
    p = [DUCK.bath[0] + .18 * Math.sin(.23 * a), WATER_TOP + .03 + .012 * Math.sin(2.1 * t) - .07 * Math.exp(-a * 5) * Math.cos(a * 14), DUCK.bath[1] + .12 * (Math.sin(.19 * a + 1.2) - Math.sin(1.2))];
    ry = RY_BENCH + .6 + .22 * a; rz = .05 * Math.sin(1.9 * t);
  }
  duck.position.set(...p); duck.rotation.set(0, ry, rz); duck.scale.set(1, sy, 1);
  const clean = sm(25.45, 25.7, t);
  duckMat.color.copy(C(COL.duckGrime).lerp(C(COL.duck), clean)); beakMat.color.copy(C(0x8a6a3a).lerp(C(0xf08a1a), clean));
}
ev(4.55, "pouic", { v: .5 }); ev(25.42, "pouic", { v: .4 }); ev(42.0, "pouic", { v: .7 }); ev(51.2, "pouic", { v: .7 }); ev(51.6, "plouf");

// ---------------------------------------------------------------- caméra : plans successifs
const P = (x, y, z) => V(x, y, z);
const LOOP = [P(12.0, 9.4, 17.2), P(0, 0, .8)];       // cadre de la première ET de la dernière image (boucle TikTok)
const mix = (a, b, k) => [a[0].clone().lerp(b[0], k), a[1].clone().lerp(b[1], k)];
const trackScrape = t => { const xs = X_SCRAPE(t), k = sm(13.3, 14.4, t); return [P(lerp(xs + 1.4, 2.35, k), 1.0 + .6 * k, 3.2), P(xs - .25, -.65, -.40)]; };
const trackSand = t => { const xd = X_SAND(t); return [P(xd + 1.6, 2.0, 7.2), P(xd - .2, 0, 3.6)]; };
const S4A = [P(1.8, 11.0, .9), P(-.15, -1.1, .9)], S4B = [P(4.9, 5.8, 6.2), P(0, -.8, .8)];
const S8B = [P(6.2, 2.6, 3.6), P(3.2, .7, .3)], S8C = [P(5.4, 2.3, 3.0), P(3.2, .7, .3)];
const S3B = [P(.6, 2.2, 4.9), P(0, -.7, -.2)], S3C = [P(.45, 2.15, 4.6), P(0, -.7, -.2)];
const SHOTS = [
  { t0: 0, t1: 4.6, f: t => mix(LOOP, [P(7.6, 6.9, 11.4), P(.1, -.5, .9)], eOut(lin(0, 4.6, t))) },
  { t0: 4.6, t1: 11.6, a: [P(4.6, 8.6, 6.6), P(.1, -1.0, .8)], b: [P(4.1, 8.2, 5.9), P(.1, -1.0, .8)] },
  { t0: 11.6, t1: 18, f: t => t < 14.7 ? trackScrape(t) : t < 15.6 ? mix(trackScrape(14.7), S3B, eInOut(lin(14.7, 15.6, t))) : mix(S3B, S3C, lin(15.6, 18, t)) },
  { t0: 18, t1: 26, f: t => t < 20.5 ? S4A : t < 21.7 ? mix(S4A, S4B, eInOut(lin(20.5, 21.7, t))) : [S4B[0].clone().lerp(S4B[1], .04 * lin(21.7, 26, t)), S4B[1].clone()] },
  { t0: 26, t1: 30.4, a: [P(-6.8, 3.4, 7.0), P(.3, -.4, .7)], b: [P(-5.6, 3.0, 6.4), P(.5, -.4, .5)] },
  { t0: 30.4, t1: 34.6, a: [P(3.6, 4.8, 5.4), P(-.4, -1.0, .8)], b: [P(3.3, 5.2, 5.0), P(-.5, -.7, .7)] },
  { t0: 34.6, t1: 39.6, a: [P(-7.4, 4.6, 4.6), P(-1.6, .9, -3.1)], b: [P(-6.6, 4.2, 3.8), P(-1.6, .9, -3.2)] },
  { t0: 39.6, t1: 47.6, f: t => t < 42.4 ? trackSand(t) : t < 43.6 ? mix(trackSand(42.4), S8B, eInOut(lin(42.4, 43.6, t))) : mix(S8B, S8C, lin(43.6, 47.6, t)) },
  { t0: 47.6, t1: 55.4, f: t => { const k = eInOut(lin(47.6, 55.4, t)), a = lerp(1.05, 1.45, k), r = lerp(14, 12.5, k); return [P(Math.cos(a) * r, lerp(7.0, 5.8, k), Math.sin(a) * r), P(0, .3, .2)]; } },
  { t0: 55.4, t1: DUR + 1, f: t => mix([P(18, 13, 25), P(0, .3, .6)], LOOP, eInOut(lin(55.4, DUR, t))) },
];
cutEvents(SHOTS);
function shake(t) {
  let x = 0, y = 0;
  for (const [t0, a] of SHAKES) if (t >= t0 && t < t0 + .6) { const d = t - t0, e = a * Math.exp(-d * 9); x += e * Math.sin(d * 2 * Math.PI * 13); y += e * Math.cos(d * 2 * Math.PI * 11); }
  return [x, y];
}
const DAYS = [[0, 1], [4.6, 2], [8.4, 3], [11.6, 4], [13.4, 5], [15, 6], [18, 7], [20.4, 8], [22.4, 9], [26, 10], [30.4, 11], [34.6, 12], [37.6, 13], [39.6, 14], [43.4, 15], [47.6, 16], [51.8, 17]];

// ambiances pour sfx2.py : courbes [t, gain] et fenêtres
Object.assign(META, {
  title: "PISCINE ABANDONNÉE → BAIN NORDIQUE",
  amb: {
    wind: [[0, .55], [8.5, .55], [10.5, .14], [51, .14], [55, .22], [56.4, .12], [DUR + .5, .12]],
    leaves: [[0, 0], [8.5, 0], [10.5, .22], [51, .22], [53, .08], [DUR + .5, .04]],
    crows: [.2], robin: [10, 51], birds: null, crickets: null, owl: [],
  },
});

// ---------------------------------------------------------------- ciel et lumière
const SKY = {
  top: [[0, 0x8a9fb2], [8.5, 0x8a9fb2], [11, 0x6fa8dc], [50.5, 0x6fa8dc], [52.8, 0x4a5a9a], [56, 0x0b1430]],
  bot: [[0, 0xccd5d8], [8.5, 0xccd5d8], [11, 0xd6ecf7], [50.5, 0xd6ecf7], [52.8, 0xf0a77a], [56, 0x22355e]],
  sunC: [[0, 0xdfe6ea], [8.5, 0xdfe6ea], [11, 0xfff3dc], [50.5, 0xfff3dc], [52.5, 0xffa15a], [56, 0x8fa8ff]],
  hemiS: [[0, 0xd6e0e6], [11, 0xe6f0ff], [50.5, 0xe6f0ff], [56, 0x4a5a88]],
};

// ---------------------------------------------------------------- modules d'actes
const ALL = ["m1_avant", "m2_bassin", "m3_eau", "m4_sauna", "m5_nuit"];
const want = (new URLSearchParams(location.search).get("mods") || "").split(",").filter(Boolean);
const MODS = [];
for (const name of ALL) {
  if (want.length && !want.some(w => name.startsWith(w))) continue;
  try { const m = await import(`./ep2/${name}.js`); m.build?.(); MODS.push({ name, m, err: false }); }
  catch (e) { console.error(`[ep2] module ${name} : ${e.stack || e.message}`); }
}
for (const o of MODS) { try { o.m.link?.(); } catch (e) { console.error(`[ep2] link ${o.name} : ${e.message}`); } }

// ---------------------------------------------------------------- image à l'instant t
window.renderAt = function (t) {
  const night = nightK(t);
  skyU.top.value.copy(colAt(SKY.top, t)); skyU.bot.value.copy(colAt(SKY.bot, t));
  skyU.glow.value.copy(C(0xff8a3a)).multiplyScalar(sm(50.5, 52.5, t) * (1 - sm(53, 55.5, t)) * .6);
  sun.color.copy(colAt(SKY.sunC, t));
  sun.intensity = numAt([[0, 1.3], [8.5, 1.3], [11, 2.8], [50.5, 2.8], [53, 1.6], [56, .3]], t);
  const low = sm(49, 53, t);
  sun.position.set(lerp(8, 13, low), lerp(16, 6.5, low) + 8 * night, lerp(10, 4, low)); sun.target.position.set(0, 0, .8);
  hemi.color.copy(colAt(SKY.hemiS, t)); hemi.intensity = numAt([[0, 1.0], [11, 1.15], [50.5, 1.15], [56, .25]], t);
  grassMat.color.copy(C(COL.ground0).lerp(C(COL.ground1), sm(8, 11, t)).lerp(C(0x3a4636), night * .55));
  bloom.strength = lerp(.2, .55, night);
  cloudMat.color.copy(C(0xffffff).lerp(C(0x9aa6b8), (1 - sm(8.5, 11, t)) * .6).lerp(C(0x3a4466), night));
  updClouds(t);

  for (const o of MODS) {
    try { o.m.update?.(t); }
    catch (e) { if (!o.err) { console.error(`[ep2] update ${o.name} @${t} : ${e.stack || e.message}`); o.err = true; } }
  }
  updItems(t);
  duckAt(t);
  setDay(DAYS, t);

  camAt(SHOTS, t);
  const [sx, sy] = shake(t); camera.position.x += sx; camera.position.y += sy;
  composer.render();
};

window.renderAt(0);
window.__ready = true;
