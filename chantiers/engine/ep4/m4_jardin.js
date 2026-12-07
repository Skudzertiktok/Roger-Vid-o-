// ===========================================================================================================
// Module m4_jardin — épisode 4, fenêtre 35.0 → 45.4 s (les objets restent jusqu'à 62.5 s).
// Plans : S10A (35 → 36.6, la porte de face), S10B (36.6 → 41.4, vue plongeante à travers le pan de toit droit),
//         S11A (41.4 → 43.6, intérieur de trois quarts), S11B (43.6 → 45.4, face à la porte).
//   35.00 → 35.50  porte neuve vitrée (cadre vert sauge, soubassement, 4 carreaux, béquille laiton) qui arrive de face,
//   entrouverte ; 35.50 elle se cale sur ses charnières (x -0.4) ; 35.66 → 36.08 elle se ferme (rebond) ; 36.22 loquet.
//   36.62 / 36.84  deux bacs en bois tombent et rebondissent (dans la serre : jamais à travers le toit).
//   37.02 → 38.60  deux sacs de terreau verts se renversent et longent chaque bac : colonne de terre + grains
//          (InstancedMesh), la terre monte par tronçons derrière le flot.
//   38.62 → 39.49  16 plantes poussent une par une (fougères, salades, aromatiques, fleurs rouges), bac droit puis gauche.
//   39.22  grand pot en terre cuite (LEMON) ; 39.42 → 39.9 le citronnier pousse (tronc puis 5 boules de feuillage).
//   40.00  7 citrons jaunes en rafale ; 40.32 / 40.42 / 40.52 trois paniers suspendus descendent sous les pannes.
//   40.50 → 41.42  arrosoir en zinc le long du bac droit (gouttelettes).
//   41.45  poêle noir à petite fenêtre ; 41.80 / 41.98 / 42.16  3 tronçons de tuyau qui montent jusqu'à PIPE_TOP en
//          traversant le pan gauche (solin zinc + collerette) ; 42.28 → 42.48  3 bûches ; 42.50 → 42.92 tapis rouge qui
//          se déroule ; 42.92 table bistro, 43.06 / 43.18 chaises vert sauge (coussins) ; 43.38 théière ; 2 tasses.
//   43.62 → 44.15  5 pas japonais de la porte vers le bord ; 44.30 lanterne sur piquet ; 44.48 → 45.05 guirlandes
//          (éteintes) : festons dehors le long de la sablière avant, puis dedans sous le faîtage ; 45.10 couronne.
// Registre déposé au build : SH.bulbMats (26 ampoules : sablière avant du centre vers les bords, puis faîtage de l'avant
// vers le fond), SH.lanternMat, SH.doorGlassMat, SH.stoveGlowMat (émissifs à 0 ; m4 n'y touche plus ensuite),
// SH.teapotSpout (Vector3, monde), SH.door (groupe pivot de la porte ; userData.leaf = battant).
// Tout est une fonction pure de t ; hasard : R() au build (après setSeed) ou hr(). Aucune PointLight.
// ===========================================================================================================
import { THREE, scene, M, jit, ev, clamp, lerp, sm, lin, eOut, eIn, eInOut, backOut, bounce, hr, R, setSeed, V, C, dummy } from "../core.js";
import { SH, COL, DEG, GH, DOOR, LEMON, TABLE, RUG, STOVE, PIPE_TOP, STONES, LANTERN_POST, roofY, SLOPE_L } from "./layout.js";

const TAU = Math.PI * 2;
const ROOT = new THREE.Group();

// ---------------------------------------------------------------- horaires (s)
const H = {
  door: 35.0, doorIn: .5, seat: 35.5, swing0: 35.66, swing1: 36.08, latch: 36.22,
  beds: [36.62, 36.84], bedD: .45, bedH: 1.2,
  bag0: 37.02, pour0: 37.22, pour1: 38.42, bag1: 38.6,
  plants0: 38.62, plantDt: .058,
  pot: 39.22, trunk: 39.42, crown: 39.56,
  lemons: 40.0, lemonDt: .045, hang: [40.32, 40.42, 40.52],
  can0: 40.5, wat0: 40.62, wat1: 41.3, can1: 41.42,
  stove: 41.45, pipe: [41.8, 41.98, 42.16], logs: [42.28, 42.38, 42.48],
  rug0: 42.5, rug1: 42.92, table: 42.92, chairs: [43.06, 43.18], teapot: 43.38, cups: [43.46, 43.53],
  stones0: 43.62, stoneDt: .13, lantern: 44.3,
  garF0: 44.48, garF1: 44.76, garR0: 44.72, garR1: 45.05, wreath: 45.1,
};
const LAND = 1 / 2.75;                          // bounce() touche le sol à k = .3636

// ---------------------------------------------------------------- petites aides
const k01 = (t, t0, d) => clamp((t - t0) / d);
const popS = (t, t0, d = .28) => t < t0 ? 0 : Math.max(.001, backOut(k01(t, t0, d)));
const wob = (t, t0, a, w = 26, k = 9) => t < t0 ? 0 : a * Math.exp(-(t - t0) * k) * Math.sin((t - t0) * w);
const dropY = (t, t0, d, h) => (1 - bounce(k01(t, t0, d))) * h;
function part(geo, mat, x = 0, y = 0, z = 0, parent = ROOT, shadow = false) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m;
}
function grp(x = 0, y = 0, z = 0, parent = ROOT) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }
const boxG = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cylG = (r1, r2, h, n = 8) => new THREE.CylinderGeometry(r1, r2, h, n);
const icoG = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);
// fusion simple (non indexée) de géométries déjà placées : un seul draw call par matériau
function merge(list) {
  const pos = [];
  for (const [geo, mx] of list) {
    const g = (geo.index ? geo.toNonIndexed() : geo.clone()); if (mx) g.applyMatrix4(mx);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) pos.push(p.getX(i), p.getY(i), p.getZ(i));
  }
  const out = new THREE.BufferGeometry(); out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); out.computeVertexNormals();
  return out;
}
const mtx = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz));
// gammes (bruitages accordés, notes tirées au hasard, jamais de mélodie)
const PENTA = [523.25, 587.33, 659.26, 783.99, 880.0];
const pick = arr => arr[Math.floor(R(0, arr.length - 1e-6))];

let MAT = null;
function buildMats() {
  MAT = {
    sage: M(COL.sage, { roughness: .5 }), sageDark: M(COL.sageDark, { roughness: .55 }),
    brass: M(COL.brass, { roughness: .28, metalness: .75 }),
    plankA: M(COL.wood, { roughness: .8 }), plankB: M(0x936236, { roughness: .85 }), post: M(COL.darkWood, { roughness: .85 }),
    capWood: M(0xbf8a52, { roughness: .75 }), bedFloor: M(0xc49a68, { roughness: .9 }),
    soil: M(0x47321f, { roughness: 1 }), grain: M(0x3a281b, { roughness: 1 }),
    terra: M(COL.terracotta, { roughness: .85 }), terraDark: M(0x9a4f30, { roughness: .9 }),
    fern: M(0x4f9440, { roughness: .8, side: THREE.DoubleSide }), fernDark: M(0x3b7a35, { roughness: .8, side: THREE.DoubleSide }),
    lettuce: M(0x86c452, { roughness: .75 }), lettuceIn: M(0xb3df72, { roughness: .75 }),
    herb: M(0x3f7a3a, { roughness: .8 }), herbLight: M(0x5a9a48, { roughness: .8 }),
    leaf: M(0x2f6a40, { roughness: .8 }), flower: M(0xe0393b, { roughness: .55 }), flowerIn: M(0xf06a4a, { roughness: .55 }),
    crown: [M(COL.green[0], { roughness: .8 }), M(COL.green[1], { roughness: .8 }), M(COL.green[3], { roughness: .8 })],
    bark: M(0x6a4a32, { roughness: .9 }), lemon: M(COL.lemon, { roughness: .5 }),
    iron: M(COL.iron, { roughness: .5, metalness: .3 }), pipe: M(0x2c2e31, { roughness: .45, metalness: .25 }),
    logBark: M(COL.darkWood, { roughness: .95 }), logEnd: M(0xd9b27a, { roughness: .9 }),
    china: M(COL.china, { roughness: .3 }), tea: M(0x7a4520, { roughness: .2 }),
    cushion: M(0xd9a52b, { roughness: .9 }), cushionB: M(0xc0392b, { roughness: .9 }),
    zinc: M(0xd3dade, { roughness: .3, metalness: .35 }), zincDark: M(0x8f989e, { roughness: .35, metalness: .4 }), water: M(0xd6f1fb, { roughness: .1 }),
    kraft: M(0xb48a58, { roughness: .95 }), kraftDark: M(0x7d5a36, { roughness: .95 }), label: M(0x2f7a3e, { roughness: .8 }), bagLabel: M(0xf2c84b, { roughness: .8 }),
    stone: [M(0x9d968a), M(0x8f887c), M(0xa8a196)],
    wire: M(0x1e3326, { roughness: .6 }), socket: M(0x2a3a2e, { roughness: .6 }),
    pine: [M(0x2d5a3a), M(0x3a6e45), M(0x24503a)], berry: M(0xc0392b, { roughness: .45 }), bow: M(0xc22a2d, { roughness: .5 }),
    gold: M(0xe8b84a, { roughness: .3, metalness: .6 }),
  };
}

// ===========================================================================================================
// PORTE : groupe pivot (charnière, SH.door) > battant (rotation y) : cadre sauge, soubassement, 4 carreaux, laiton.
const DW = .705, DHT = 1.785, DT = .045, HX = DOOR.x0 + .045, HY = .065, HZ = DOOR.z;
let door = null;
function buildDoor() {
  const g = grp(HX, HY, HZ);
  const leaf = grp(0, 0, 0, g);
  const S = .07, GY0 = .70, GY1 = DHT - .07, MY = (GY0 + GY1) / 2;
  part(merge([
    [boxG(S, DHT, DT), mtx(S / 2, DHT / 2, 0)], [boxG(S, DHT, DT), mtx(DW - S / 2, DHT / 2, 0)],
    [boxG(DW - 2 * S, .14, DT), mtx(DW / 2, .07, 0)], [boxG(DW - 2 * S, .08, DT), mtx(DW / 2, .66, 0)],
    [boxG(DW - 2 * S, .07, DT), mtx(DW / 2, DHT - .035, 0)],
    [boxG(.03, GY1 - GY0, DT * .8), mtx(DW / 2, MY, 0)], [boxG(DW - 2 * S, .03, DT * .8), mtx(DW / 2, MY, 0)],
    [boxG(DW - 2 * S, .48, .022), mtx(DW / 2, .38, 0)],                         // soubassement plein
  ]), MAT.sage, 0, 0, 0, leaf, true);
  part(merge([[boxG(DW - 2 * S - .1, .34, .034), mtx(DW / 2, .38, 0)]]), MAT.sageDark, 0, 0, 0, leaf);   // panneau en relief
  const glassMat = M(COL.glass, { transparent: true, opacity: .3, roughness: .08, metalness: .1, depthWrite: false,
    side: THREE.DoubleSide, emissive: COL.amber, emissiveIntensity: 0 });
  SH.doorGlassMat = glassMat;
  const gw = DW / 2 - S - .015 + .012, gh = (GY1 - GY0) / 2 - .015 + .012;
  for (const cx of [S + gw / 2 - .006, DW - S - gw / 2 + .006]) for (const cy of [GY0 + gh / 2 - .006, GY1 - gh / 2 + .006]) {
    const p = part(new THREE.PlaneGeometry(gw, gh), glassMat, cx, cy, 0, leaf); p.renderOrder = 1; p.receiveShadow = false;
  }
  // charnières (laiton) côté x = 0, béquilles des deux côtés (pivot sur l'axe de la rosace)
  part(merge([[cylG(.014, .014, .11, 8), mtx(-.004, .3, 0)], [cylG(.014, .014, .11, 8), mtx(-.004, DHT - .3, 0)]]), MAT.brass, 0, 0, 0, leaf);
  const levers = [];
  for (const sd of [1, -1]) {
    const hx = DW - .065, hy = .98, z = sd * (DT / 2);
    part(merge([[cylG(.024, .024, .012, 10), mtx(0, 0, sd * .006, Math.PI / 2)], [boxG(.03, .085, .008), mtx(0, -.03, sd * .004)]]), MAT.brass, hx, hy, z, leaf);
    const lv = grp(hx, hy, z, leaf);
    part(merge([[cylG(.008, .008, .035, 6), mtx(0, 0, sd * .018, Math.PI / 2)], [boxG(.11, .018, .018), mtx(-.05, 0, sd * .035)],
      [new THREE.SphereGeometry(.013, 6, 4), mtx(-.105, 0, sd * .035)]]), MAT.brass, 0, 0, 0, lv);
    levers.push(lv);
  }
  // couronne de sapin (enfant du battant), nœud rouge, baies : apparaît à 45.05
  const wreath = grp(DW / 2, MY + .02, DT / 2 + .035, leaf), inner = grp(0, 0, 0, wreath);
  const tuft = [[], [], []];
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * TAU, r = .135 + R(-.008, .008);
    tuft[i % 3].push([jit(icoG(R(.046, .056), 0), .01), mtx(Math.cos(a) * r, Math.sin(a) * r, R(0, .02), R(0, 6), R(0, 6), R(0, 6))]);
  }
  tuft.forEach((l, k) => part(merge(l), MAT.pine[k], 0, 0, 0, inner));
  const ber = [];
  for (let i = 0; i < 7; i++) { const a = .7 + i * .8 + R(-.15, .15), r = .135 + R(-.03, .03); ber.push([icoG(.016, 0), mtx(Math.cos(a) * r, Math.sin(a) * r, .05)]); }
  part(merge(ber), MAT.berry, 0, 0, 0, inner);
  const bow = [];
  for (const s of [-1, 1]) bow.push([boxG(.075, .045, .02), mtx(s * .042, -.14, .06, 0, 0, s * .45)]);
  for (const s of [-1, 1]) bow.push([boxG(.022, .09, .012), mtx(s * .026, -.195, .055, 0, 0, s * .25)]);
  bow.push([boxG(.032, .032, .03), mtx(0, -.14, .066)]);
  part(merge(bow), MAT.bow, 0, 0, 0, inner);
  wreath.visible = false;
  door = { g, leaf, levers, wreath };
  g.userData.leaf = leaf;
  SH.door = g;
  ev(H.seat, "charniere");
  ev(H.swing1, "porte");
  ev(H.latch, "loquet");
  ev(H.wreath, "couronne");
}
function updDoor(t) {
  const D = door;
  D.g.visible = t >= H.door;
  if (!D.g.visible) return;
  const k = k01(t, H.door, H.doorIn), e = eOut(k), r = 1 - e;
  D.g.position.set(HX - .3 * r, HY + .42 * r + .12 * Math.sin(Math.PI * k), HZ + 1.05 * r);
  D.g.rotation.set(-.12 * r, 0, .1 * r);
  const OPEN = -.62;
  let a;
  if (t < H.swing0) a = OPEN - .3 * r + wob(t, H.seat, .08, 30, 9);
  else if (t < H.swing1) a = OPEN * (1 - eIn(k01(t, H.swing0, H.swing1 - H.swing0)));
  else a = -.07 * Math.exp(-(t - H.swing1) * 12) * Math.abs(Math.sin((t - H.swing1) * 28));
  D.leaf.rotation.y = a;
  const lk = k01(t, H.latch - .1, .32);
  for (const lv of D.levers) lv.rotation.z = .6 * Math.sin(Math.PI * lk);
  D.wreath.visible = t >= H.wreath;
  if (D.wreath.visible) { D.wreath.scale.setScalar(popS(t, H.wreath, .3)); D.wreath.rotation.z = wob(t, H.wreath + .1, .18, 14, 4.5); }
}

// ===========================================================================================================
// BACS DE CULTURE (planches, poteaux d'angle, chapeau), légèrement rentrés pour ne pas toucher le muret.
const BED = [
  { x0: .8, x1: 1.285, z0: -1.875, z1: 1.3 },
  { x0: -1.285, x1: -.8, z0: -1.05, z1: 1.3 },
];
const BY = GH.floor, BEDH = .42, PL = .04, SOIL0 = BY + .045, SOILTOP = BY + .385;
let beds = [];
function buildBeds() {
  beds = BED.map((B, i) => {
    const W = B.x1 - B.x0, L = B.z1 - B.z0, cx = (B.x0 + B.x1) / 2, cz = (B.z0 + B.z1) / 2;
    const g = grp(cx, BY, cz);
    const A = [], Bk = [], P = [], Cp = [];
    for (const sx of [-1, 1]) {
      A.push([boxG(PL, .2, L - .02), mtx(sx * (W / 2 - PL / 2), .1, 0)]);
      Bk.push([boxG(PL, .2, L - .02), mtx(sx * (W / 2 - PL / 2), .307, 0)]);
      Cp.push([boxG(.075, .022, L + .03), mtx(sx * (W / 2 - .03), BEDH - .006, 0)]);
    }
    for (const sz of [-1, 1]) {
      Bk.push([boxG(W - 2 * PL, .2, PL), mtx(0, .1, sz * (L / 2 - PL / 2))]);
      A.push([boxG(W - 2 * PL, .2, PL), mtx(0, .307, sz * (L / 2 - PL / 2))]);
      Cp.push([boxG(W - .09, .022, .075), mtx(0, BEDH - .006, sz * (L / 2 - .03))]);
      for (const sx of [-1, 1]) P.push([boxG(.06, BEDH + .02, .06), mtx(sx * (W / 2 - .028), (BEDH + .02) / 2, sz * (L / 2 - .028))]);
    }
    part(merge(A), MAT.plankA, 0, 0, 0, g, true); part(merge(Bk), MAT.plankB, 0, 0, 0, g, true);
    part(merge(P), MAT.post, 0, 0, 0, g, true); part(merge(Cp), MAT.capWood, 0, 0, 0, g, true);
    part(boxG(W - 2 * PL, .02, L - 2 * PL), MAT.bedFloor, 0, .03, 0, g);
    g.visible = false;
    const t0 = H.beds[i];
    ev(t0 + H.bedD * LAND, "bac_bois", { v: i ? .85 : 1 });
    return { g, B, W, L, cx, cz, t0 };
  });
}
function updBeds(t) {
  for (const b of beds) {
    b.g.visible = t >= b.t0;
    if (!b.g.visible) continue;
    b.g.position.y = BY + dropY(t, b.t0, H.bedD, H.bedH);
    const sq = wob(t, b.t0 + H.bedD * LAND, .06, 34, 11);
    b.g.scale.set(1 + sq * .5, 1 - sq, 1 + sq * .3);
  }
}

// ===========================================================================================================
// TERREAU : un sac par bac, renversé, qui longe le bac (avant → fond) ; flot de grains (InstancedMesh, formules
// fermées) ; la terre monte par tronçons derrière le flot.
const GN = 165, GTAU = .32, G = 9.8, BM = .22;
let bags = [], grains = null, soilSegs = [];
function bagState(b, t) {
  const B = BED[b], cx = (B.x0 + B.x1) / 2, zs = B.z1 - .14, ze = B.z0 + .16;
  const u = lin(H.pour0, H.pour1, t), z = lerp(zs, ze, u);
  const tip = sm(H.bag0 + .1, H.pour0 + .02, t) * (1 - sm(H.pour1 + .02, H.bag1 - .04, t));
  const ang = -2.45 * tip;
  const mouth = V(cx, .98 + BM * Math.cos(ang), z + BM * Math.sin(ang) + BM * Math.sin(2.45) * tip);
  return { cx, z, zs, ze, u, tip, ang, mouth };
}
function buildSoil() {
  bags = BED.map((B, b) => {
    const g = grp(0, 0, 0), body = grp(0, 0, 0, g); body.scale.setScalar(1.3);
    part(jit(new THREE.BoxGeometry(.22, .3, .11, 2, 3, 1), .008), MAT.label, 0, 0, 0, body);
    part(boxG(.224, .09, .114), MAT.bagLabel, 0, -.02, 0, body);
    part(boxG(.08, .05, .116), MAT.flowerIn, -.04, -.02, 0, body);
    part(jit(new THREE.BoxGeometry(.2, .05, .1, 2, 1, 1), .01), MAT.kraftDark, 0, .17, 0, body);   // bord roulé, ouvert
    g.visible = false;
    return { g, body };
  });
  for (let b = 0; b < 2; b++) {                     // colonne du flot (lisible en taille téléphone), grains autour
    const fg = cylG(.02, .03, 1, 6); fg.translate(0, -.5, 0);
    const m = part(fg, MAT.grain, 0, 0, 0, ROOT); m.visible = false; bags[b].flow = m;
  }
  grains = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(.021), MAT.grain, GN * 2);
  grains.castShadow = false; grains.frustumCulled = false; grains.count = 0; ROOT.add(grains);
  grains.userData.d = [];
  for (let i = 0; i < GN * 2; i++) grains.userData.d.push({ ph: (i % GN) / GN + R(-.004, .004), dx: R(-.03, .03), dz: R(-.028, .028), vy: R(.45, .8), vz: R(-.25, -.05), kill: R(.14, .2), rx: R(0, 6), ry: R(0, 6) });
  // tronçons de terre (base au fond du bac, hauteur pilotée)
  BED.forEach((B, b) => {
    const W = B.x1 - B.x0 - 2 * PL - .004, Lz = B.z1 - B.z0 - 2 * PL - .004, n = Math.round(Lz / .27), sl = Lz / n;
    const st = bagState(b, H.pour0);
    for (let j = 0; j < n; j++) {
      const zc = B.z1 - PL - .002 - sl * (j + .5);
      const geo = new THREE.BoxGeometry(W, 1, sl + .004, 3, 1, 2); geo.translate(0, .5, 0);
      const p = geo.attributes.position;
      for (let v = 0; v < p.count; v++) if (p.getY(v) > .5) p.setY(v, 1 + (hr(p.getX(v) * 7 + j, p.getZ(v) * 9 + b, 3) - .5) * .16);
      geo.computeVertexNormals();
      const m = part(geo, MAT.soil, (B.x0 + B.x1) / 2, SOIL0, zc, ROOT);
      const uu = clamp((st.zs - zc) / (st.zs - st.ze));
      m.visible = false;
      soilSegs.push({ m, tj: lerp(H.pour0, H.pour1, uu) + .05 });
    }
  });
  ev(H.pour0, "terre", { d: +(H.pour1 - H.pour0 + .18).toFixed(2) });
}
function updSoil(t) {
  for (let b = 0; b < 2; b++) {
    const s = bagState(b, t), bg = bags[b];
    bg.g.visible = t >= H.bag0 && t < H.bag1;
    if (!bg.g.visible) continue;
    const sc = Math.min(popS(t, H.bag0, .2), 1 - eIn(k01(t, H.bag1 - .14, .14)) + .001);
    bg.g.position.set(s.cx, .98 + .03 * Math.sin((t - H.pour0) * 9) * s.tip, s.z + BM * Math.sin(2.45) * s.tip);
    bg.g.rotation.set(s.ang + .06 * Math.sin((t - H.pour0) * 13) * s.tip, 0, (b ? 1 : -1) * .12 * s.tip);
    bg.g.scale.setScalar(Math.max(.001, sc));
  }
  // colonnes du flot
  for (let b = 0; b < 2; b++) {
    const fl = bags[b].flow, m = bagState(b, Math.min(t, H.pour1)).mouth, full = m.y - .2;
    const lb = clamp((t - H.pour0) / (GTAU * .8)) * full, lt = clamp((t - H.pour1) / (GTAU * .8)) * full;
    fl.visible = t > H.pour0 && lb - lt > .01;
    if (fl.visible) {
      fl.position.set(m.x, m.y - lt, m.z); fl.scale.set(1 + .15 * Math.sin(t * 31 + b), lb - lt, 1 + .15 * Math.cos(t * 27 + b));
      fl.rotation.set(-.08 + .03 * Math.sin(t * 17 + b), 0, .03 * Math.sin(t * 13 + b * 2));
    }
  }
  // grains
  if (t >= H.pour0 && t < H.pour1 + GTAU + .02) {
    grains.count = GN * 2;
    for (let i = 0; i < GN * 2; i++) {
      const d = grains.userData.d[i], b = i < GN ? 0 : 1;
      const u = (t - H.pour0) / GTAU - d.ph;
      let vis = u >= 0;
      let te = 0, age = 0;
      if (vis) { const k = Math.floor(u); te = H.pour0 + (k + d.ph) * GTAU; age = t - te; vis = te <= H.pour1; }
      if (vis) {
        const m = bagState(b, te).mouth;
        const y = m.y - d.vy * age - .5 * G * age * age;
        vis = y > d.kill;
        if (vis) {
          dummy.position.set(m.x + d.dx * (1 + age * 5), y, m.z + d.dz * (1 + age * 3) + d.vz * age);
          dummy.rotation.set(d.rx + age * 9, d.ry, 0); dummy.scale.setScalar(1);
        }
      }
      if (!vis) { dummy.position.set(0, -5, 0); dummy.scale.setScalar(.001); }
      dummy.updateMatrix(); grains.setMatrixAt(i, dummy.matrix);
    }
    grains.instanceMatrix.needsUpdate = true;
  } else grains.count = 0;
  // terre
  for (const sg of soilSegs) {
    const f = sm(sg.tj - .1, sg.tj + .32, t);
    sg.m.visible = f > .002;
    if (sg.m.visible) sg.m.scale.y = Math.max(.002, f * (SOILTOP - SOIL0) + .025 * Math.sin(Math.PI * f));
  }
}

// ===========================================================================================================
// PLANTES (12) : fougères, salades, aromatiques, fleurs rouges ; géométries fusionnées par matériau.
function frond(az, L, h, w, droop = .72) {      // fronde courbe en ruban (5 tronçons)
  const pos = [], N = 5, ca = Math.cos(az), sa = Math.sin(az);
  const P = s => { const r = L * s, y = h * Math.sin(s * Math.PI * droop); return [r * ca, y, r * sa]; };
  const Wd = s => w * Math.pow(Math.sin(Math.PI * Math.min(1, s * 1.05)), .7) / 2;
  for (let i = 0; i < N; i++) {
    const s0 = i / N, s1 = (i + 1) / N, a = P(s0), b = P(s1), w0 = Wd(s0), w1 = Wd(s1);
    const l0 = [a[0] - sa * w0, a[1], a[2] + ca * w0], r0 = [a[0] + sa * w0, a[1], a[2] - ca * w0];
    const l1 = [b[0] - sa * w1, b[1], b[2] + ca * w1], r1 = [b[0] + sa * w1, b[1], b[2] - ca * w1];
    pos.push(...l0, ...r0, ...r1, ...l0, ...r1, ...l1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); return g;
}
function plantGeo(kind) {
  const L = {};
  const add = (mat, geo, m) => { (L[mat] ||= []).push([geo, m]); };
  if (kind === "fern") {
    for (let i = 0; i < 8; i++) { const az = i / 8 * TAU + R(-.25, .25); add(i % 2 ? "fern" : "fernDark", frond(az, R(.2, .25), R(.24, .32), R(.08, .1)), null); }
    for (let i = 0; i < 3; i++) { const az = R(0, TAU); add("fern", frond(az, .09, .3, .06, .5), null); }
  } else if (kind === "lettuce") {
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + R(-.2, .2); add("lettuce", jit(icoG(.072, 0), .01), mtx(Math.cos(a) * .085, .045, Math.sin(a) * .085, 0, -a, .5, 1, .5, .75)); }
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .4; add("lettuceIn", jit(icoG(.055, 0), .008), mtx(Math.cos(a) * .035, .08, Math.sin(a) * .035, 0, -a, .3, 1, .65, .8)); }
  } else if (kind === "herbs") {
    for (let i = 0; i < 9; i++) {
      const a = R(0, TAU), r = R(.0, .07), h = R(.16, .27), tl = R(.08, .3);
      add(i % 2 ? "herb" : "herbLight", new THREE.ConeGeometry(.026, h, 5), mtx(Math.cos(a) * r, h / 2, Math.sin(a) * r, Math.sin(a) * tl, 0, -Math.cos(a) * tl));
    }
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; add("herbLight", jit(icoG(.05, 0), .008), mtx(Math.cos(a) * .07, .04, Math.sin(a) * .07, 0, 0, 0, 1, .6, 1)); }
  } else {      // fleurs rouges (géranium) : coussin de feuilles, tiges, têtes rouges
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + R(-.2, .2); add("leaf", jit(icoG(.07, 0), .01), mtx(Math.cos(a) * .08, .05, Math.sin(a) * .08, 0, 0, 0, 1, .5, 1)); }
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * TAU + R(-.3, .3), r = i ? R(.05, .1) : 0, h = R(.2, .3);
      add("leaf", boxG(.012, h, .012), mtx(Math.cos(a) * r * .5, h / 2, Math.sin(a) * r * .5, Math.sin(a) * .25, 0, -Math.cos(a) * .25));
      add("flower", jit(icoG(.05, 0), .01), mtx(Math.cos(a) * r, h, Math.sin(a) * r));
      add("flowerIn", icoG(.03, 0), mtx(Math.cos(a) * r * 1.05, h + .03, Math.sin(a) * r * 1.05));
    }
  }
  return L;
}
let plants = [];
function buildPlants() {
  const LAY = [
    [0, [[1.1, "fern"], [.76, "flowers"], [.42, "lettuce"], [.08, "herbs"], [-.26, "fern"], [-.6, "flowers"], [-.94, "lettuce"], [-1.28, "herbs"], [-1.62, "fern"]]],
    [1, [[1.1, "flowers"], [.76, "lettuce"], [.42, "fern"], [.08, "herbs"], [-.26, "flowers"], [-.58, "lettuce"], [-.86, "fern"]]],
  ];
  let i = 0;
  for (const [b, list] of LAY) {
    const B = BED[b], cx = (B.x0 + B.x1) / 2;
    for (const [z, kind] of list) {
      const g = grp(cx + R(-.02, .02), SOILTOP - .01, z);
      const L = plantGeo(kind);
      for (const k in L) part(merge(L[k]), MAT[k], 0, 0, 0, g);
      g.rotation.y = R(0, TAU);
      g.visible = false;
      const t0 = H.plants0 + H.plantDt * i;
      plants.push({ g, t0, ry: g.rotation.y, sc: kind === "fern" ? 1.12 : kind === "herbs" ? 1.1 : 1.22 });
      ev(t0, "pop", { f: pick(PENTA), v: .55 });
      if (i % 3 === 1) ev(t0 + .03, "pousse", { v: .7 });
      i++;
    }
  }
}
function updPlants(t) {
  for (const p of plants) {
    p.g.visible = t >= p.t0;
    if (!p.g.visible) continue;
    const k = k01(t, p.t0, .32), s = Math.max(.001, backOut(k));
    p.g.scale.set(s * p.sc, Math.max(.001, eOut(k)) * p.sc * (1 + wob(t, p.t0 + .3, .05, 20, 8)), s * p.sc);
    p.g.rotation.y = p.ry + (1 - eOut(k)) * 1.4;
  }
}

// ===========================================================================================================
// CITRONNIER : grand pot (tour), terre, tronc qui pousse, 5 boules de feuillage, 7 citrons.
let lemonTree = null;
function buildLemon() {
  const g = grp(LEMON.x, GH.floor, LEMON.z);
  const pot = grp(0, 0, 0, g);
  const prof = [[0, 0], [.19, 0], [.2, .02], [.255, .36], [.25, .37], [.285, .38], [.29, .45], [.255, .455], [.245, .4]].map(([r, y]) => new THREE.Vector2(r, y));
  part(new THREE.LatheGeometry(prof, 12), MAT.terra, 0, 0, 0, pot, true);
  part(cylG(.248, .248, .02, 12), MAT.soil, 0, .405, 0, pot);
  part(new THREE.TorusGeometry(.262, .012, 4, 14).rotateX(Math.PI / 2), MAT.terraDark, 0, .3, 0, pot);
  pot.visible = false;
  const tree = grp(0, .41, 0, g);
  const trunk = grp(0, 0, 0, tree);
  part(merge([
    [cylG(.03, .042, .5, 6), mtx(.01, .25, 0, 0, 0, -.06)],
    [cylG(.022, .03, .35, 6), mtx(.03, .64, .01, .08, 0, .1)],
    [cylG(.014, .02, .3, 5), mtx(-.08, .7, .02, .1, 0, .7)],
    [cylG(.014, .02, .28, 5), mtx(.1, .72, -.04, -.3, 0, -.6)],
  ]), MAT.bark, 0, 0, 0, trunk, true);
  trunk.visible = false;
  const O = V(0, .95, 0);
  const CL = [[0, .98, 0, .33, 0], [.2, .86, .12, .24, 1], [-.21, .88, .08, .25, 2], [.04, .9, -.22, .26, 1], [.02, 1.2, .03, .22, 2]];
  const clumps = CL.map(([x, y, z, r, c], i) => {
    const m = part(jit(icoG(r, 1), r * .09), MAT.crown[c], x, y, z, tree, true);
    m.rotation.set(R(0, 6), R(0, 6), 0); m.visible = false;
    return { m, c: V(x, y, z), r: r * .93, t0: H.crown + .065 * i };
  });
  // citrons : sur la face tournée vers les caméras (S10B au-dessus, S11A de trois quarts)
  const d0 = V(.42, .55, .72).normalize(), lemons = [];
  let tries = 0;
  while (lemons.length < 7 && tries++ < 300) {
    const d = V(R(-1, 1), R(-.4, 1), R(-1, 1)).normalize();
    if (d.dot(d0) < .3) continue;
    if (lemons.some(l => l.d.dot(d) > .93)) continue;
    let smax = 0;
    for (const c of clumps) {
      const oc = c.c.clone().sub(O), b = d.dot(oc), cc = oc.lengthSq() - c.r * c.r, disc = b * b - cc;
      if (disc >= 0) smax = Math.max(smax, b + Math.sqrt(disc));
    }
    if (smax <= 0) continue;
    const p = O.clone().addScaledVector(d, smax - .012);
    const m = part(new THREE.SphereGeometry(.062, 7, 5), MAT.lemon, p.x, p.y, p.z, tree);
    m.rotation.set(R(0, 6), R(0, 6), R(0, 6)); m.userData.s0 = V(1, 1, 1.32);
    m.visible = false;
    lemons.push({ m, d, t0: H.lemons + H.lemonDt * lemons.length });
  }
  lemonTree = { g, pot, trunk, clumps, lemons };
  ev(H.pot + .45 * LAND, "pot_terre", { f: 196, v: 1 });
  ev(H.trunk + .02, "pousse", { v: .9 });
  ev(H.crown + .1, "pousse", { v: .8 });
  const LF = [1046.5, 1174.66, 1318.51, 1567.98, 1760.0];
  for (const l of lemons) ev(l.t0, "pop", { f: pick(LF), v: .6 });
}
function updLemon(t) {
  const L = lemonTree;
  L.pot.visible = t >= H.pot;
  if (L.pot.visible) {
    L.pot.position.y = dropY(t, H.pot, .45, 1.1);
    const sq = wob(t, H.pot + .45 * LAND, .07, 30, 10); L.pot.scale.set(1 + sq * .5, 1 - sq, 1 + sq * .5);
  }
  L.trunk.visible = t >= H.trunk;
  if (L.trunk.visible) { const k = eOut(k01(t, H.trunk, .3)); L.trunk.scale.set(Math.max(.001, .4 + .6 * k), Math.max(.001, k), Math.max(.001, .4 + .6 * k)); }
  for (const c of L.clumps) {
    c.m.visible = t >= c.t0;
    if (c.m.visible) c.m.scale.setScalar(popS(t, c.t0, .3));
  }
  for (const l of L.lemons) {
    l.m.visible = t >= l.t0;
    if (l.m.visible) l.m.scale.copy(l.m.userData.s0).multiplyScalar(popS(t, l.t0, .22));
  }
  L.g.rotation.z = wob(t, H.lemons, .012, 18, 5);
}

// ===========================================================================================================
// PANIERS SUSPENDUS (3) : accrochés sous les pannes (x ±0.7, y 2.415), plantes retombantes ; ils comblent l'allée vue
// d'en haut (S10B). Ils descendent au bout de leurs chaînes puis se balancent.
const HANG = [{ x: .7, z: 1.25, fl: true }, { x: .7, z: -.95, fl: false }, { x: -.7, z: -.15, fl: true }];
const HL = .42;                     // longueur des chaînes (crochet → bord du panier)
let hangs = [];
function buildHang() {
  HANG.forEach((h, i) => {
    const pv = grp(h.x, GH.eave + (GH.ridge - GH.eave) / 2 - .038, h.z);
    const ch = [];
    for (let k = 0; k < 3; k++) {
      const a = k / 3 * TAU + .3, ex = Math.cos(a) * .12, ez = Math.sin(a) * .12, L = Math.hypot(ex, HL, ez);
      const m = new THREE.Matrix4().lookAt(V(0, 0, 0), V(ex, -HL, ez), V(0, 1, 0));
      const g = cylG(.004, .004, L, 3).rotateX(Math.PI / 2).translate(0, 0, -L / 2);
      ch.push([g, m]);
    }
    ch.push([new THREE.TorusGeometry(.016, .005, 3, 8), mtx(0, -.012, 0)]);
    const chains = part(merge(ch), MAT.iron, 0, 0, 0, pv);
    const bk = grp(0, -HL, 0, pv);
    const prof = [[0, -.11], [.07, -.105], [.12, -.06], [.14, 0], [.13, .005], [.12, -.01]].map(([r, y]) => new THREE.Vector2(r, y));
    part(new THREE.LatheGeometry(prof, 10), MAT.terra, 0, 0, 0, bk);
    const L = {};
    const add = (mat, geo, mx) => { (L[mat] ||= []).push([geo, mx]); };
    for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + R(-.3, .3); add(k % 2 ? "herbLight" : "lettuce", jit(icoG(.06, 0), .01), mtx(Math.cos(a) * .07, .03, Math.sin(a) * .07, 0, 0, 0, 1, .7, 1)); }
    for (let k = 0; k < 7; k++) {                       // brins retombants
      const a = k / 7 * TAU + R(-.2, .2), n = 3 + Math.floor(R(0, 3));
      for (let j = 0; j < n; j++) add(j % 2 ? "fern" : "herb", jit(icoG(.032, 0), .006), mtx(Math.cos(a) * (.13 + j * .012), -.02 - j * .065, Math.sin(a) * (.13 + j * .012), R(0, 3), R(0, 3), 0, 1, 1.3, .7));
    }
    if (h.fl) for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + .5; add(k % 2 ? "flower" : "flowerIn", icoG(.03, 0), mtx(Math.cos(a) * .09, .07, Math.sin(a) * .09)); }
    const plant = grp(0, 0, 0, bk);
    for (const k in L) part(merge(L[k]), MAT[k], 0, 0, 0, plant);
    pv.visible = false;
    hangs.push({ pv, chains, bk, plant, t0: H.hang[i] });
    ev(H.hang[i] + .16, "pop", { f: pick(PENTA), v: .5 });
    if (i === 1) ev(H.hang[i] + .2, "pousse", { v: .6 });
  });
}
function updHang(t) {
  for (const h of hangs) {
    h.pv.visible = t >= h.t0;
    if (!h.pv.visible) continue;
    const k = backOut(k01(t, h.t0, .3));
    h.chains.scale.set(1, Math.max(.001, k), 1);
    h.bk.position.y = -HL * k;
    h.plant.scale.setScalar(popS(t, h.t0 + .12, .3));
    h.pv.rotation.set(wob(t, h.t0 + .2, .09, 7, 1.6), 0, wob(t, h.t0 + .25, .12, 6, 1.4));
  }
}

// ===========================================================================================================
// ARROSOIR EN ZINC : longe le bac droit, gouttelettes en pluie fine (formules fermées).
const WN = 90, WTAU = .38;
let can = null, drops = null;
const ROSE = V(.3, .16, 0), _o = new THREE.Object3D(), CANS = 1.35;
function canPose(t) {
  const u = lin(H.wat0, H.wat1, t);
  const tilt = sm(H.can0 + .02, H.wat0 + .05, t) * (1 - sm(H.wat1, H.can1 - .02, t));
  return { x: .93, y: 1.13 + .025 * Math.sin(u * TAU * 1.5), z: lerp(1.42, -1.25, eInOut(u) * .25 + u * .75), tilt: .9 * tilt + .05 * Math.sin(t * 17) * tilt };
}
function roseAt(t) {
  const p = canPose(t);
  _o.position.set(p.x, p.y, p.z); _o.rotation.set(0, Math.PI / 2, -p.tilt); _o.scale.setScalar(CANS); _o.updateMatrix();
  return ROSE.clone().applyMatrix4(_o.matrix);
}
function buildCan() {
  const g = grp(0, 0, 0);
  part(merge([
    [cylG(.085, .095, .17, 12), null],
    [cylG(.089, .089, .016, 12), mtx(0, .085, 0)],
    [new THREE.TorusGeometry(.068, .011, 4, 10, Math.PI), mtx(-.01, .085, 0)],
    [new THREE.TorusGeometry(.05, .01, 4, 8, Math.PI), mtx(-.09, .01, 0, 0, 0, Math.PI / 2)],
    [cylG(.011, .018, .3, 6), mtx(.08 + .15 * .74, -.04 + .15 * .67, 0, 0, 0, -Math.atan2(.74, .67))],
    [cylG(.036, .016, .045, 8), mtx(ROSE.x - .01, ROSE.y - .01, 0, 0, 0, -Math.atan2(.74, .67))],
  ]), MAT.zinc, 0, 0, 0, g, true);
  g.visible = false;
  drops = new THREE.InstancedMesh(icoG(.014, 0), MAT.water, WN);
  drops.castShadow = false; drops.frustumCulled = false; drops.count = 0; ROOT.add(drops);
  drops.userData.d = [];
  for (let i = 0; i < WN; i++) drops.userData.d.push({ ph: i / WN + R(-.005, .005), vx: R(-.3, .3), vy: R(-.2, .25), vz: R(-.75, -.35) });
  can = { g };
  ev(H.wat0, "arrosoir", { d: +(H.wat1 - H.wat0 + .2).toFixed(2) });
}
function updCan(t) {
  can.g.visible = t >= H.can0 && t < H.can1;
  if (can.g.visible) {
    const p = canPose(t), s = Math.min(popS(t, H.can0, .2), 1 - eIn(k01(t, H.can1 - .12, .12)) + .001);
    can.g.position.set(p.x, p.y, p.z); can.g.rotation.set(0, Math.PI / 2, -p.tilt); can.g.scale.setScalar(CANS * Math.max(.001, s));
  }
  if (t >= H.wat0 && t < H.wat1 + WTAU) {
    drops.count = WN;
    for (let i = 0; i < WN; i++) {
      const d = drops.userData.d[i], u = (t - H.wat0) / WTAU - d.ph;
      let vis = u >= 0, te = 0, age = 0;
      if (vis) { const k = Math.floor(u); te = H.wat0 + (k + d.ph) * WTAU; age = t - te; vis = te <= H.wat1; }
      if (vis) {
        const r = roseAt(te), y = r.y + d.vy * age - .5 * G * age * age;
        vis = y > SOILTOP + .02;
        if (vis) { dummy.position.set(r.x + d.vx * age, y, r.z + d.vz * age); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1.8, 1); }
      }
      if (!vis) { dummy.position.set(0, -5, 0); dummy.scale.setScalar(.001); }
      dummy.updateMatrix(); drops.setMatrixAt(i, dummy.matrix);
    }
    drops.instanceMatrix.needsUpdate = true;
  } else drops.count = 0;
}

// ===========================================================================================================
// POÊLE NOIR (petite fenêtre SH.stoveGlowMat), TUYAU en 3 tronçons jusqu'à PIPE_TOP (solin sur le pan gauche), BÛCHES.
const STOVE_Y = GH.floor, PIPE_R = .055, PIPE_Y0 = STOVE_Y + .57, PIPE_Y1 = PIPE_TOP.y - .02;
let stove = null, pipes = [], flashing = null, logs = [];
function buildStove() {
  const g = grp(STOVE.x, STOVE_Y, STOVE.z);
  part(merge([
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => [boxG(.035, .1, .035), mtx(sx * .17, .05, sz * .14)]),
    [boxG(.4, .025, .34), mtx(0, .11, 0)],
    [boxG(.38, .38, .32), mtx(0, .3, 0)],
    [boxG(.44, .03, .37), mtx(0, .505, 0)],
    [boxG(.42, .02, .35), mtx(0, .53, 0)],
    [cylG(.072, .075, .06, 12), mtx(0, .56, 0)],
    [boxG(.22, .19, .02), mtx(0, .32, .17)],                // porte du foyer
    [boxG(.24, .035, .02), mtx(0, .16, .165)],              // tiroir à cendres
  ]), MAT.iron, 0, 0, 0, g, true);
  const glow = M(0x24160e, { roughness: .25, metalness: .2, emissive: COL.fire, emissiveIntensity: 0 });
  SH.stoveGlowMat = glow;
  part(new THREE.PlaneGeometry(.15, .11), glow, 0, .33, .181, g);
  part(merge([[new THREE.SphereGeometry(.014, 6, 4), mtx(.085, .32, .19)], [boxG(.05, .012, .012), mtx(0, .16, .18)]]), MAT.brass, 0, 0, 0, g);
  g.visible = false;
  stove = { g };
  ev(H.stove + .45 * LAND, "poele");
  // tuyau : 3 tronçons de PIPE_Y0 à PIPE_Y1 (manchons aux joints)
  const seg = (PIPE_Y1 - PIPE_Y0) / 3;
  for (let i = 0; i < 3; i++) {
    const y0 = PIPE_Y0 + seg * i, g2 = grp(STOVE.x, y0, STOVE.z);
    const geo = cylG(PIPE_R, PIPE_R, seg + .01, 12); geo.translate(0, (seg + .01) / 2, 0);
    const list = [[geo, null], [cylG(PIPE_R + .008, PIPE_R + .008, .045, 12), mtx(0, .03, 0)]];
    if (i === 2) list.push([cylG(PIPE_R + .012, PIPE_R + .01, .05, 12), mtx(0, seg - .02, 0)]);
    part(merge(list), MAT.pipe, 0, 0, 0, g2, true);
    g2.visible = false;
    pipes.push({ g: g2, t0: H.pipe[i] });
    ev(H.pipe[i] + .12, "tuyau", { f: pick([293.66, 329.63, 392.0, 440.0]), v: .85 });
  }
  // solin (plaque dans le plan du pan gauche) + collerette, là où le tuyau traverse le verre
  const xr = STOVE.x, yr = roofY(xr), Hh = GH.ridge - GH.eave;
  const n = V(-Hh / SLOPE_L, GH.x1 / SLOPE_L, 0);
  const fg = grp(xr, yr, STOVE.z);
  const plate = part(boxG(.26, .014, .26), MAT.zincDark, 0, 0, 0, fg);
  plate.quaternion.setFromUnitVectors(V(0, 1, 0), n); plate.position.copy(n).multiplyScalar(.012);
  part(cylG(PIPE_R + .012, PIPE_R + .05, .08, 12), MAT.zincDark, 0, .16, 0, fg);
  part(cylG(PIPE_R + .025, PIPE_R + .025, .03, 12), MAT.pipe, 0, -.13, 0, fg);
  fg.visible = false;
  flashing = { g: fg, t0: H.pipe[1] + .16 };
  // bûches : 2 en bas, 1 dessus, le long de x, à droite du poêle
  const LP = [[-.5, .055, -1.79], [-.5, .055, -1.68], [-.5, .148, -1.735]];
  LP.forEach(([x, y, z], i) => {
    const gg = grp(x + R(-.02, .02), STOVE_Y + y, z);
    const geo = cylG(.052, .055, .32, 7);
    const m = part(geo, [MAT.logBark, MAT.logEnd, MAT.logEnd], 0, 0, 0, gg); m.rotation.set(R(-.3, .3), 0, Math.PI / 2);
    gg.visible = false;
    logs.push({ g: gg, t0: H.logs[i] });
    ev(H.logs[i] + .4 * LAND, "buche", { v: .8 });
  });
}
function updStove(t) {
  stove.g.visible = t >= H.stove;
  if (stove.g.visible) {
    stove.g.position.y = STOVE_Y + dropY(t, H.stove, .45, 1.0);
    const sq = wob(t, H.stove + .45 * LAND, .05, 30, 11); stove.g.scale.set(1 + sq * .4, 1 - sq, 1 + sq * .4);
  }
  for (const p of pipes) {
    p.g.visible = t >= p.t0;
    if (p.g.visible) { const k = k01(t, p.t0, .16); p.g.scale.set(1, Math.max(.001, eOut(k)), 1); }
  }
  flashing.g.visible = t >= flashing.t0;
  if (flashing.g.visible) flashing.g.scale.setScalar(popS(t, flashing.t0, .2));
  for (const l of logs) {
    l.g.visible = t >= l.t0;
    if (l.g.visible) l.g.position.y = STOVE_Y + (l === logs[2] ? .148 : .055) + dropY(t, l.t0, .4, .9);
  }
}

// ===========================================================================================================
// TAPIS ROUGE (CanvasTexture, se déroule du fond vers l'avant : drawRange par rangées + rouleau qui avance).
const RUG_ROWS = 24;
let rug = null;
function rugTex() {
  const W = 256, Hh = 292, cv = document.createElement("canvas"); cv.width = W; cv.height = Hh;
  const g = cv.getContext("2d");
  const rect = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  rect("#b23a32", 0, 0, W, Hh);
  rect("#f0dfb8", 10, 10, W - 20, Hh - 20); rect("#8e2a26", 18, 18, W - 36, Hh - 36);
  rect("#e3a53a", 28, 28, W - 56, Hh - 56); rect("#b23a32", 34, 34, W - 68, Hh - 68);
  g.fillStyle = "#f0dfb8";
  for (let i = 0; i < 9; i++) { const y = 46 + i * 25; g.beginPath(); g.moveTo(44, y); g.lineTo(52, y + 8); g.lineTo(44, y + 16); g.lineTo(36 + 8 - 8, y + 8); g.fill(); g.beginPath(); g.moveTo(W - 44, y); g.lineTo(W - 36, y + 8); g.lineTo(W - 44, y + 16); g.lineTo(W - 52, y + 8); g.fill(); }
  const cx = W / 2, cy = Hh / 2;
  g.fillStyle = "#e3a53a"; g.beginPath(); g.moveTo(cx, cy - 78); g.lineTo(cx + 62, cy); g.lineTo(cx, cy + 78); g.lineTo(cx - 62, cy); g.fill();
  g.fillStyle = "#8e2a26"; g.beginPath(); g.moveTo(cx, cy - 56); g.lineTo(cx + 44, cy); g.lineTo(cx, cy + 56); g.lineTo(cx - 44, cy); g.fill();
  g.fillStyle = "#f0dfb8"; g.beginPath(); g.moveTo(cx, cy - 26); g.lineTo(cx + 20, cy); g.lineTo(cx, cy + 26); g.lineTo(cx - 20, cy); g.fill();
  for (const sy of [-1, 1]) { g.fillStyle = "#2f6a40"; g.beginPath(); g.moveTo(cx, cy + sy * 96); g.lineTo(cx + 14, cy + sy * 110); g.lineTo(cx, cy + sy * 124); g.lineTo(cx - 14, cy + sy * 110); g.fill(); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}
function buildRug() {
  const geo = new THREE.PlaneGeometry(RUG.w, RUG.d, 1, RUG_ROWS); geo.rotateX(-Math.PI / 2);
  const mat = M(0xffffff, { map: rugTex(), roughness: 1 });
  const flat = part(geo, mat, RUG.x, GH.floor + .007, RUG.z);
  flat.castShadow = false; flat.visible = false;
  const fr = [];
  for (const sz of [-1, 1]) for (let i = 0; i < 11; i++) fr.push([boxG(.012, .004, .045), mtx(-RUG.w / 2 + .05 + i * (RUG.w - .1) / 10, 0, sz * (RUG.d / 2 + .018))]);
  const fringe = part(merge(fr), MAT.china, RUG.x, GH.floor + .007, RUG.z); fringe.visible = false;
  const roll = part(cylG(1, 1, RUG.w + .002, 10).rotateZ(Math.PI / 2), M(0xa8433a, { roughness: 1 }), 0, 0, 0, ROOT, true);
  roll.visible = false;
  rug = { flat, fringe, roll, idx: geo.index.count };
  ev(H.rug0, "tapis");
}
function updRug(t) {
  const R0 = rug;
  const on = t >= H.rug0 - .08;
  R0.flat.visible = t >= H.rug0; R0.fringe.visible = t >= H.rug1;
  const k = k01(t, H.rug0, H.rug1 - H.rug0), e = eInOut(k);
  if (R0.flat.visible) {
    const rows = Math.max(1, Math.ceil(e * RUG_ROWS));
    R0.flat.geometry.setDrawRange(0, k >= 1 ? Infinity : rows * 6);
    R0.flat.position.y = GH.floor + .007 + (k >= 1 ? Math.max(0, wob(t, H.rug1, .025, 30, 14)) : 0);
  }
  R0.roll.visible = on && k < 1;
  if (R0.roll.visible) {
    const r = .02 + .05 * Math.sqrt(1 - e), z0 = RUG.z - RUG.d / 2, zz = z0 + e * RUG.d;
    const pop = popS(t, H.rug0 - .08, .14);
    R0.roll.position.set(RUG.x, GH.floor + r, zz); R0.roll.scale.set(pop, r * pop, r * pop);
    R0.roll.rotation.x = -e * RUG.d / .04;
  }
}

// ===========================================================================================================
// TABLE BISTRO RONDE, 2 CHAISES (vert sauge, coussins), THÉIÈRE BLANCHE, 2 TASSES.
const TOP_Y = GH.floor + .7, TPS = 1.4, CPS = 1.3;
let table = null, chairs = [], teapot = null, cups = [];
function buildTable() {
  const g = grp(TABLE.x, GH.floor, TABLE.z);
  part(merge([
    [cylG(TABLE.r, TABLE.r, .03, 18), mtx(0, .685, 0)],
    [cylG(TABLE.r + .012, TABLE.r + .012, .012, 18), mtx(0, .664, 0)],
  ]), MAT.sage, 0, 0, 0, g, true);
  part(merge([
    [cylG(.022, .026, .64, 8), mtx(0, .34, 0)],
    [cylG(.05, .05, .04, 8), mtx(0, .64, 0)],
    ...[0, 1, 2].map(i => [boxG(.26, .025, .035), mtx(Math.cos(i * TAU / 3) * .11, .02, Math.sin(i * TAU / 3) * .11, 0, -i * TAU / 3, 0)]),
  ]), MAT.sageDark, 0, 0, 0, g, true);
  g.visible = false;
  table = { g };
  ev(H.table + .45 * LAND, "table");
  // chaises : face à la table, dossier vers l'extérieur
  [-1, 1].forEach((sx, i) => {
    const c = grp(TABLE.x + sx * .47, GH.floor, TABLE.z); c.rotation.y = sx > 0 ? -Math.PI / 2 : Math.PI / 2;   // +z local → vers la table
    const legs = [], back = [];
    for (const [lx, lz] of [[-.12, -.12], [.12, -.12], [-.12, .12], [.12, .12]]) legs.push([cylG(.012, .014, .44, 5), mtx(lx * 1.08, .22, lz * 1.08, lz * .1, 0, -lx * .1)]);
    legs.push([new THREE.TorusGeometry(.13, .007, 3, 12).rotateX(Math.PI / 2), mtx(0, .16, 0)]);
    for (const lx of [-.12, .12]) back.push([cylG(.012, .012, .37, 5), mtx(lx, .615, -.15, -.12)]);
    back.push([new THREE.TorusGeometry(.13, .014, 4, 10, Math.PI).rotateX(-.12), mtx(0, .78, -.165, 0, 0, 0)]);
    for (const lx of [-.06, 0, .06]) back.push([boxG(.018, .26, .012), mtx(lx, .62, -.155, -.12)]);
    part(merge(legs), MAT.sageDark, 0, 0, 0, c, true);
    part(merge([[cylG(.17, .165, .025, 14), mtx(0, .45, 0)], ...back]), MAT.sage, 0, 0, 0, c, true);
    part(jit(new THREE.CylinderGeometry(.145, .15, .035, 10), .004), i ? MAT.cushion : MAT.cushionB, 0, .48, .01, c);
    c.visible = false;
    chairs.push({ g: c, t0: H.chairs[i] });
    ev(H.chairs[i] + .4 * LAND, "chaise", { v: .85 });
  });
  // théière (bec vers +x+z, vers les caméras)
  const tp = grp(TABLE.x - .02, TOP_Y, TABLE.z - .1); tp.rotation.y = -.55; tp.scale.setScalar(TPS);
  const SP0 = V(.06, .045, 0), SPD = V(Math.cos(.85), Math.sin(.85), 0), SPL = .1;
  part(merge([
    [new THREE.SphereGeometry(.075, 10, 7), mtx(0, .062, 0, 0, 0, 0, 1, .82, 1)],
    [cylG(.045, .05, .018, 10), mtx(0, .118, 0)],
    [new THREE.SphereGeometry(.016, 6, 4), mtx(0, .134, 0)],
    [cylG(.009, .017, SPL, 6), mtx(SP0.x + SPD.x * SPL / 2, SP0.y + SPD.y * SPL / 2, 0, 0, 0, -Math.PI / 2 + .85)],
    [new THREE.TorusGeometry(.04, .009, 4, 8, Math.PI * 1.2), mtx(-.075, .065, 0, 0, 0, Math.PI * .4)],
    [cylG(.05, .045, .012, 10), mtx(0, .006, 0)],
  ]), MAT.china, 0, 0, 0, tp);
  tp.visible = false;
  teapot = { g: tp };
  tp.updateMatrixWorld(true);
  SH.teapotSpout = SP0.clone().addScaledVector(SPD, SPL + .005).applyMatrix4(tp.matrixWorld);
  ev(H.teapot, "theiere");
  // tasses sur soucoupes, devant chaque chaise
  [[.18, .1], [-.19, .12]].forEach(([dx, dz], i) => {
    const c = grp(TABLE.x + dx, TOP_Y, TABLE.z + dz);
    part(merge([
      [cylG(.05, .045, .008, 12), mtx(0, .004, 0)],
      [cylG(.034, .026, .05, 10), mtx(0, .033, 0)],
      [new THREE.TorusGeometry(.016, .005, 3, 8), mtx(.036, .036, 0)],
    ]), MAT.china, 0, 0, 0, c);
    part(cylG(.03, .03, .004, 10), MAT.tea, 0, .055, 0, c);
    c.rotation.y = R(0, TAU);
    c.visible = false;
    cups.push({ g: c, t0: H.cups[i] });
    ev(H.cups[i], "tasse", { f: pick([1318.51, 1567.98, 1760.0, 2093.0]), v: .8 });
  });
}
function updTable(t) {
  table.g.visible = t >= H.table;
  if (table.g.visible) table.g.position.y = GH.floor + dropY(t, H.table, .45, 1.1);
  for (const c of chairs) {
    c.g.visible = t >= c.t0;
    if (c.g.visible) { c.g.position.y = GH.floor + dropY(t, c.t0, .4, .9); c.g.rotation.z = wob(t, c.t0 + .4 * LAND, .06, 28, 10); }
  }
  teapot.g.visible = t >= H.teapot;
  if (teapot.g.visible) teapot.g.scale.setScalar(TPS * popS(t, H.teapot, .24));
  for (const c of cups) { c.g.visible = t >= c.t0; if (c.g.visible) c.g.scale.setScalar(CPS * popS(t, c.t0, .2)); }
}

// ===========================================================================================================
// ABORDS : pas japonais, lanterne sur piquet (SH.lanternMat).
let stones = [], lantern = null;
const LOW = [130.81, 146.83, 164.81, 196.0, 220.0];
function buildOutside() {
  STONES.forEach(([x, z], i) => {
    const r = R(.19, .23), geo = jit(new THREE.CylinderGeometry(r, r * 1.04, .06, 7, 1), .018, .3);
    const m = part(geo, MAT.stone[i % 3], x, .012, z, ROOT, false); m.rotation.y = R(0, TAU); m.scale.set(1, 1, R(.8, .95));
    m.visible = false;
    const t0 = H.stones0 + H.stoneDt * i;
    stones.push({ m, t0 });
    ev(t0 + .4 * LAND, "pas_pierre", { f: pick(LOW), v: .85 });
  });
  const g = grp(LANTERN_POST.x, 0, LANTERN_POST.z);
  const top = .86;
  part(merge([
    [boxG(.034, top + .12, .034), mtx(0, (top - .12) / 2, 0)],
    [new THREE.ConeGeometry(.022, .08, 4), mtx(0, -.16, 0, Math.PI)],
    [boxG(.13, .016, .13), mtx(0, top, 0)],
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => [boxG(.014, .15, .014), mtx(sx * .052, top + .083, sz * .052)]),
    [boxG(.13, .014, .13), mtx(0, top + .165, 0)],
    [new THREE.ConeGeometry(.1, .075, 4).rotateY(Math.PI / 4), mtx(0, top + .21, 0)],
    [new THREE.TorusGeometry(.018, .005, 3, 8), mtx(0, top + .262, 0)],
  ]), MAT.iron, 0, 0, 0, g, true);
  const lm = M(0xfff1c9, { roughness: .35, emissive: COL.amber, emissiveIntensity: 0 });
  SH.lanternMat = lm;
  part(boxG(.09, .135, .09), lm, 0, top + .083, 0, g);
  g.visible = false;
  lantern = { g };
  ev(H.lantern + .3 * LAND, "lanterne");
}
function updOutside(t) {
  for (const s of stones) {
    s.m.visible = t >= s.t0;
    if (s.m.visible) s.m.position.y = .012 + dropY(t, s.t0, .4, 1.3);
  }
  lantern.g.visible = t >= H.lantern;
  if (lantern.g.visible) {
    const k = k01(t, H.lantern, .3 * LAND);
    lantern.g.position.y = (1 - eIn(k)) * 1.6;
    lantern.g.rotation.set(wob(t, H.lantern + .3 * LAND, .09, 26, 6), 0, wob(t, H.lantern + .3 * LAND + .03, .06, 22, 6));
  }
}

// ===========================================================================================================
// GUIRLANDES (éteintes) : festons dehors le long de la sablière avant, puis dedans sous le faîtage (avant → fond).
let garlands = [];
function festoon(pts, sag, n = 10) {      // points d'attache → points de la courbe (chaînettes paraboliques)
  const out = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1];
    for (let j = 0; j < n; j++) { const s = j / n; out.push(a.clone().lerp(b, s).add(V(0, -sag[i] * 4 * s * (1 - s), 0))); }
  }
  out.push(pts[pts.length - 1].clone());
  return out;
}
function buildGarlands() {
  const zF = GH.z1 + .078, yF = GH.eave - .01;
  const front = { pts: [V(-1.4, yF, zF), V(-.4, yF, zF), V(.4, yF, zF), V(1.4, yF, zF)], sag: [.15, .09, .15], nb: [4, 3, 4], t0: H.garF0, t1: H.garF1 };
  const yR = GH.ridge - .07, zs = [GH.z1 - .06, 1.2, .4, -.4, -1.2, GH.z0 + .06];
  const ridge = { pts: zs.map(z => V(0, yR, z)), sag: [.15, .17, .17, .17, .15], nb: [3, 3, 3, 3, 3], t0: H.garR0, t1: H.garR1 };
  const bulbG = new THREE.SphereGeometry(.03, 7, 5), sockG = cylG(.012, .015, .028, 6);
  const allBulbs = [];
  for (const [gi, Gd] of [[0, front], [1, ridge]].map(x => x)) {
    const P = festoon(Gd.pts, Gd.sag, 12), curve = new THREE.CatmullRomCurve3(P);
    const SEG = 220, RS = 4;
    const wire = part(new THREE.TubeGeometry(curve, SEG, .007, RS, false), MAT.wire);
    wire.visible = false;
    const bulbs = [];
    Gd.pts.slice(0, -1).forEach((a, i) => {
      const b = Gd.pts[i + 1], n = Gd.nb[i];
      for (let j = 0; j < n; j++) {
        const s = (j + .5) / n, p = a.clone().lerp(b, s).add(V(0, -Gd.sag[i] * 4 * s * (1 - s), 0));
        const g = grp(p.x, p.y, p.z);
        const mat = M(0xfff3d6, { roughness: .3, emissive: COL.bulb, emissiveIntensity: 0 });
        part(sockG, MAT.socket, 0, -.016, 0, g);
        const bm = part(bulbG, mat, 0, -.055, 0, g); bm.scale.set(1, 1.25, 1);
        g.rotation.set(hr(i, j, gi) * .3 - .15, 0, hr(j, i, gi + 3) * .3 - .15);
        g.visible = false;
        const u = gi === 0 ? (p.x + 1.4) / 2.8 : (GH.z1 - p.z) / (GH.z1 - GH.z0);
        const bl = { g, mat, u, t0: lerp(Gd.t0, Gd.t1, u) + .02, gi, key: gi === 0 ? Math.abs(p.x) : 10 + (GH.z1 - p.z) };
        bulbs.push(bl); allBulbs.push(bl);
      }
    });
    garlands.push({ wire, bulbs, SEG, RS, t0: Gd.t0, t1: Gd.t1 });
    ev(Gd.t0, "guirlande_pose", { n: bulbs.length, d: +(Gd.t1 - Gd.t0).toFixed(2), v: .9 });
  }
  allBulbs.sort((a, b) => a.key - b.key);
  SH.bulbMats = allBulbs.map(b => b.mat);
}
function updGarlands(t) {
  for (const G2 of garlands) {
    G2.wire.visible = t >= G2.t0;
    if (G2.wire.visible) {
      const k = k01(t, G2.t0, G2.t1 - G2.t0);
      G2.wire.geometry.setDrawRange(0, k >= 1 ? Infinity : Math.max(1, Math.ceil(G2.SEG * k)) * G2.RS * 6);
    }
    for (const b of G2.bulbs) { b.g.visible = t >= b.t0; if (b.g.visible) b.g.scale.setScalar(popS(t, b.t0, .14)); }
  }
}

// ===========================================================================================================
export function build() {
  setSeed(4404);
  scene.add(ROOT); ROOT.name = "m4_jardin";
  buildMats();
  buildDoor(); buildBeds(); buildSoil(); buildPlants(); buildLemon(); buildHang(); buildCan(); buildStove(); buildRug(); buildTable();
  buildOutside(); buildGarlands();
  ROOT.visible = false;
}

export function update(t) {
  if (t < H.door) { ROOT.visible = false; grains.count = 0; drops.count = 0; return; }
  ROOT.visible = true;
  updDoor(t); updBeds(t); updSoil(t); updPlants(t); updLemon(t); updHang(t); updCan(t); updStove(t); updRug(t); updTable(t);
  updOutside(t); updGarlands(t);
}
