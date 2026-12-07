// ===========================================================================================================
// Module m4_noel — épisode 5, fenêtre 35.0 → 45.0 s (les objets restent jusqu'à 62.5 s).
// Plans : S10 (35 → 41 : le kiosque de près, puis recul vers un réverbère et le bord du sapin), S11 (41 → 47 : vue large).
//   35.05 → 36.50  plancher en bois : 8 secteurs en éventail (5 lames trapézoïdales chacun, du centre vers le bord),
//          de la gauche vers la droite puis l'avant ; 36.38 médaillon central en bois sombre et rosace dorée, éclats de vernis.
//   36.62  bac en bois du sapin ; 36.66 tronc ; 36.74 → 37.20 les 4 étages poussent ; 37.42 → 37.72 40 perles (éteintes)
//          en spirale ; 37.62 → 38.12 rafale de 32 boules rouges et or ; 38.18 l'étoile tombe en tournant (posée à 38.33).
//   38.66 / 39.00 / 39.34 / 39.68  les 4 réverbères sortent du sol (LAMPS[1], [3], [0], [2]), gerbe de terre ;
//          40.08 → 40.38 un nœud rouge et un brin de sapin sur chaque poteau.
//   40.62 → 41.80  4 festons d'ampoules (chenille) de la ceinture (colonnes 1, 0, 6, 7) vers chaque réverbère ;
//   41.35 → 42.10  festons sous l'égout, de l'avant vers l'arrière des deux côtés ;
//   42.00 → 42.90  guirlandes de sapin en spirale sur les 8 colonnes (avant d'abord), nœud rouge en haut.
//   43.05 banc (posé 43.23) ; 43.36 plaid écossais ; 43.64 patins (posés 43.79) ; 44.08 couronne (face avant) ;
//   44.20 thermos, 44.36 / 44.50 deux tasses fumantes (margelle, à droite des marches) ; 44.72 panneau PATINOIRE (44.89).
// Registre déposé au build (émissifs à 0, m4 n'y touche plus ensuite) :
//   SH.bulbMats (1 matériau par ampoule : égout trié de l'avant vers l'arrière, puis festons du kiosque vers les réverbères),
//   SH.lampMats (4, ordre de LAMPS), SH.treeLightMats (du bas vers le haut), SH.starMat, SH.skates (groupe : origine au
//   milieu sous les lames, pointes vers +z local ; userData.L / userData.R = chaque patin ; posé sur le banc).
//   En plus : SH.tree (userData.cones, comme SH.pines), SH.lamps, SH.bench, SH.sign, SH.wreath.
// link() : si m2 est là, la carte de ciel de SH.goldMat donne leurs reflets à notre fonte, notre or, aux boules, aux lames
//   et à l'inox du thermos (atténués la nuit, comme ceux de m2). Au link, sapin, banc, plaid et panneau sont en pose finale
//   et visibles (m5 y pose sa neige par lancer de rayons) ; ROOT reste caché jusqu'à 35 s.
// Tout est une fonction pure de t ; hasard : R() au build (après setSeed) ou hr(). Aucune PointLight.
// ===========================================================================================================
import { THREE, scene, M, jit, ev, clamp, lerp, sm, lin, eOut, eIn, eInOut, backOut, bounce, hr, R, setSeed, V, C } from "../core.js";
import { SH, COL, DEG, K, KIOSK, COLS, TREE, LAMPS, LAMP_Y, BENCH, SIGN, kx, kz, softTex, nightK } from "./layout.js";

const TAU = Math.PI * 2;
const ROOT = new THREE.Group();
const TEST_LIT = 0;   // 1 : allume les émissifs pour juger la nuit SANS m5 (toujours 0 dans le fichier rendu)

// ---------------------------------------------------------------- horaires (s)
const H = {
  deck0: 35.05, secDt: .165, boardDt: .03, boardD: .26, medal: 36.38, medalD: .3, deckDone: 36.72,
  tub: 36.62, trunk: 36.66, cone0: 36.74, coneDt: .15, coneD: .34,
  tl0: 37.42, tl1: 37.72, baub0: 37.62, baub1: 38.12, star: 38.18, starD: .42,
  lamp: [39.34, 38.66, 39.68, 39.0], lampD: .34, bows: 40.08, bowDt: .1,
  fest: [40.9, 40.62, 41.05, 40.78], festD: [.55, .5, .75, .75],
  eave0: 41.35, eave1: 42.1,
  green: [42.0, 42.16, 42.32, 42.48, 42.48, 42.32, 42.16, 42.0], greenD: .4,
  bench: 43.05, benchD: .5, plaid: 43.36, plaidD: .38, skates: 43.64, skatesD: .42, wreath: 44.08,
  thermos: 44.2, cups: [44.36, 44.5], sign: 44.72, signD: .46,
};
const LAND = 1 / 2.75;   // bounce() touche le sol à k = .364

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
const mtx = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz));
// fusion simple (non indexée) de géométries placées ; couleurs par sommet en option ([geo, matrice, couleur])
function merge(list, colored = false) {
  const pos = [], col = [];
  for (const [geo, mx, c] of list) {
    const g = (geo.index ? geo.toNonIndexed() : geo.clone()); if (mx) g.applyMatrix4(mx);
    const p = g.attributes.position, cc = colored ? C(c ?? 0xffffff) : null;
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); if (cc) col.push(cc.r, cc.g, cc.b); }
  }
  const out = new THREE.BufferGeometry(); out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  if (colored) out.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  out.computeVertexNormals();
  return out;
}
const vcount = geo => (geo.index ? geo.index.count : geo.attributes.position.count);
// gammes (bruitages accordés : notes tirées au hasard, jamais de mélodie)
const WOOD_F = [196.0, 220.0, 246.94, 293.66, 329.63];
const GLASS_F = [1046.5, 1174.66, 1318.51, 1567.98, 1760.0];
let _last = -1;
const pick = arr => { let i = Math.floor(R(0, arr.length - 1e-6)); if (i === _last) i = (i + 1 + Math.floor(R(0, arr.length - 1.001))) % arr.length; _last = i; return arr[i]; };   // jamais deux fois la même note de suite

let MAT = null;
function buildMats() {
  MAT = {
    wood: [M(COL.wood, { roughness: .72 }), M(0xb7834c, { roughness: .7 }), M(0x9b6838, { roughness: .76 })],
    darkWood: M(COL.darkWood, { roughness: .8 }), medal: M(0x7a4f2e, { roughness: .6 }),
    iron: M(COL.bottle, { roughness: .34, metalness: .35 }),
    gold: M(COL.gold, { roughness: .3, metalness: .8 }),
    wire: M(0x1c3326, { roughness: .6 }),
    vgreen: new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, flatShading: true, roughness: .85 }),
    pine: [M(0x2c5c38, { roughness: .85 }), M(0x316640, { roughness: .85 }), M(0x2a5535, { roughness: .85 }), M(0x356b43, { roughness: .85 })],
    trunk: M(0x5a3d28, { roughness: .9 }), tub: M(0x8c5a30, { roughness: .8 }), tubBand: M(0x3a3a38, { roughness: .5, metalness: .5 }),
    bow: M(0xc4262e, { roughness: .45 }),
    baubR: M(0xc8302a, { roughness: .18, metalness: .35 }), baubG: M(COL.gold, { roughness: .2, metalness: .65 }),
    white: M(0xf4f1ea, { roughness: .5 }), cream: M(0xe6dccb, { roughness: .6 }),
    silver: M(0xf4f7fa, { roughness: .2, metalness: .5 }),
    sole: M(0x9c7b58, { roughness: .7 }), lace: M(0xcfc6b6, { roughness: .8 }),
    soil: M(COL.soil, { roughness: 1 }),
    cocoa: M(0x5b3321, { roughness: .35 }), enamel: M(0xf3f0ea, { roughness: .3 }), rim: M(0xc23b2f, { roughness: .35 }),
    thermos: M(0xb8302c, { roughness: .35, metalness: .15 }), steel: M(0xdde3e8, { roughness: .25, metalness: .35 }),
  };
}

// ---------------------------------------------------------------- éclats (sprites additifs)
let GLINT_TEX = null;
const GLINTS = [];
function glintTex() {
  const N = 128, cv = document.createElement("canvas"); cv.width = cv.height = N; const g = cv.getContext("2d"), img = g.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = (x + .5) / N * 2 - 1, v = (y + .5) / N * 2 - 1, r = Math.hypot(u, v);
    const rays = Math.exp(-Math.abs(u) * 34) * Math.exp(-Math.abs(v) * 2.6) + Math.exp(-Math.abs(v) * 34) * Math.exp(-Math.abs(u) * 2.6);
    const a = Math.min(1, Math.exp(-r * r * 30) + rays) * Math.max(0, 1 - r * r);
    const o = (y * N + x) * 4; img.data[o] = img.data[o + 1] = img.data[o + 2] = 255; img.data[o + 3] = Math.round(255 * a);
  }
  g.putImageData(img, 0, 0); return new THREE.CanvasTexture(cv);
}
function addGlint(t0, p, s, life, col, spin = .8) {
  if (!GLINT_TEX) GLINT_TEX = glintTex();
  const mat = new THREE.SpriteMaterial({ map: GLINT_TEX, color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 });
  const sp = new THREE.Sprite(mat); sp.position.copy(p); sp.visible = false; sp.renderOrder = 4; ROOT.add(sp);
  GLINTS.push({ sp, mat, t0, s, life, spin });
}
function updGlints(t) {
  for (const G of GLINTS) {
    const a = t - G.t0;
    G.sp.visible = a >= 0 && a < G.life;
    if (!G.sp.visible) continue;
    const k = a / G.life;
    G.sp.scale.setScalar(Math.max(.001, G.s * Math.sin(Math.PI * Math.min(1, k * 1.15)) ** .7));
    G.mat.opacity = 1 - k * k; G.mat.rotation = G.spin * a + .3;
  }
}

// ---------------------------------------------------------------- nœud rouge (2 boucles, nœud, 2 pans), face +z
function bowGeo(s = 1) {
  const L = [];
  for (const sg of [-1, 1]) {
    L.push([new THREE.TorusGeometry(.042 * s, .015 * s, 4, 8), mtx(sg * .044 * s, .006 * s, 0, 0, 0, sg * .35, 1, .72, .55)]);
    L.push([boxG(.02 * s, .085 * s, .008 * s), mtx(sg * .02 * s, -.05 * s, .004 * s, 0, 0, sg * .28)]);
  }
  L.push([boxG(.03 * s, .03 * s, .026 * s), mtx(0, 0, .006 * s)]);
  return merge(L);
}

// ===========================================================================================================
// PLANCHER : 8 secteurs (faces de l'octogone) × 5 lames trapézoïdales parallèles au bord, médaillon central.
const DECK = { A: 1.83, d0: .32, n: 5, th: .03, gap: .012, gapS: .006 };
const SWEEP = [6, 5, 4, 3, 2, 1, 0, 7];        // de la gauche vers la droite (vu de S10), puis l'avant
let boards = [], medal = null, deckMerged = [];
function buildDeck() {
  const tn = Math.tan(22.5 * DEG), bw = (DECK.A - DECK.d0) / DECK.n, y0 = KIOSK.floor - DECK.th;
  const lists = [[], [], []];
  SWEEP.forEach((k, s) => {
    const th = 45 * k * DEG;
    for (let j = 0; j < DECK.n; j++) {
      const dIn = DECK.d0 + j * bw + DECK.gap / 2, dOut = DECK.d0 + (j + 1) * bw - DECK.gap / 2;
      const hIn = dIn * tn - DECK.gapS, hOut = dOut * tn - DECK.gapS, dc = (dIn + dOut) / 2;
      const sh = new THREE.Shape([new THREE.Vector2(-hIn, dIn - dc), new THREE.Vector2(-hOut, dOut - dc), new THREE.Vector2(hOut, dOut - dc), new THREE.Vector2(hIn, dIn - dc)]);
      const g = new THREE.ExtrudeGeometry(sh, { depth: DECK.th, bevelEnabled: false });
      g.rotateX(Math.PI / 2); g.translate(0, DECK.th, 0);
      const mi = Math.floor(R(0, 2.999));
      const m = part(g, MAT.wood[mi], kx(dc, th), y0, kz(dc, th));
      m.rotation.order = "YXZ"; m.rotation.y = th; m.visible = false;
      const t0 = H.deck0 + s * H.secDt + j * H.boardDt;
      boards.push({ m, y0, t0, tilt: (R(0, 1) < .5 ? -1 : 1) * R(.25, .45) });
      lists[mi].push([g, mtx(kx(dc, th), y0, kz(dc, th), 0, th, 0)]);
    }
    ev(H.deck0 + s * H.secDt + 2 * H.boardDt + H.boardD * LAND, "planche", { f: pick(WOOD_F), v: .85 });
  });
  deckMerged = lists.map((L, i) => { const m = part(merge(L), MAT.wood[i]); m.visible = false; return m; });
  const rv = (DECK.d0 - DECK.gap / 2) / Math.cos(22.5 * DEG);
  const mg = new THREE.CylinderGeometry(rv, rv, DECK.th, 8, 1, false, Math.PI / 8);
  medal = part(mg, MAT.medal, K.x, KIOSK.floor - DECK.th / 2, K.z); medal.visible = false;
  // rosace dorée sur le médaillon (étoile à 8 branches, à peine en relief)
  const st = new THREE.Shape();
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = i % 2 ? .07 : .19; const p = [Math.sin(a) * r, Math.cos(a) * r]; i ? st.lineTo(...p) : st.moveTo(...p); }
  const sg = new THREE.ExtrudeGeometry(st, { depth: .006, bevelEnabled: false }); sg.rotateX(Math.PI / 2); sg.translate(0, .006, 0);
  part(sg, MAT.gold, 0, DECK.th / 2 - .002, 0, medal).rotation.y = 22.5 * DEG;
  ev(H.medal + H.medalD * LAND, "planche", { f: 146.83, v: 1 });
  // éclats de vernis sur le plancher fini (de la gauche vers la droite, comme la pose)
  [[270, 1.2], [200, .9], [150, 1.4], [100, 1.1], [30, .7]].forEach(([a, r], i) =>
    addGlint(H.medal + H.medalD * LAND + .05 + i * .06, V(kx(r, a * DEG), KIOSK.floor + .03, kz(r, a * DEG)), .5, .32, C(0xfff2d0).multiplyScalar(1.6), i % 2 ? -1 : 1));
}
function updDeck(t) {
  const done = t >= H.deckDone;
  for (const m of deckMerged) m.visible = done;
  for (const b of boards) {
    b.m.visible = !done && t >= b.t0;
    if (!b.m.visible) continue;
    const k = k01(t, b.t0, H.boardD);
    b.m.position.y = b.y0 + (1 - bounce(k)) * .42;
    b.m.rotation.x = b.tilt * (1 - Math.min(1, k / LAND)) ** 2;
  }
  medal.visible = t >= H.medal;
  if (medal.visible) {
    medal.position.y = KIOSK.floor - DECK.th / 2 + dropY(t, H.medal, H.medalD, .7);
    medal.rotation.y = (1 - eOut(k01(t, H.medal, H.medalD * LAND))) * .9;
  }
}

// ===========================================================================================================
// GRAND SAPIN : bac en bois, tronc, 4 étages (cônes à 8 faces), perles lumineuses en spirale, 32 boules, étoile.
const TIERS = [{ y: .55, r: 1.02, h: 1.25 }, { y: 1.12, r: .84, h: 1.1 }, { y: 1.68, r: .64, h: .95 }, { y: 2.22, r: .42, h: .98 }];
let tree = null;
const tierR = (i, y) => { const T_ = TIERS[i], k = (y - T_.y) / T_.h; return k < 0 || k > 1 ? 0 : T_.r * (1 - k); };
function treeSurf(y, ang) {        // rayon de la surface extérieure (octogones : apothème corrigé), en coordonnées locales
  let best = 0;
  for (let i = 0; i < TIERS.length; i++) {
    const r = tierR(i, y); if (r <= 0) continue;
    const off = TIERS[i].rot, rel = ((ang - off) % (TAU / 8) + TAU / 8) % (TAU / 8) - TAU / 16;
    best = Math.max(best, r * Math.cos(TAU / 16) / Math.cos(rel));
  }
  return best;
}
function buildTree() {
  const g = grp(TREE.x, 0, TREE.z);
  // bac en bois à 8 pans cerclé de fer
  const tub = grp(0, 0, 0, g);
  part(jit(new THREE.CylinderGeometry(.42, .34, .42, 8), .01).translate(0, .21, 0), MAT.tub, 0, 0, 0, tub, true);
  for (const y of [.08, .34]) { const r = .34 + .19 * y + .012; part(new THREE.CylinderGeometry(r, r, .035, 8).translate(0, y, 0), MAT.tubBand, 0, 0, 0, tub); }
  part(new THREE.CylinderGeometry(.39, .39, .02, 8), MAT.soil, 0, .405, 0, tub);
  tub.visible = false;
  const trunk = part(cylG(.09, .12, .5, 6).translate(0, .25, 0), MAT.trunk, 0, .35, 0, g, true); trunk.visible = false;
  const cones = [];
  TIERS.forEach((T_, i) => {
    T_.rot = (i % 2) * 22.5 * DEG + R(-.1, .1);
    const geo = new THREE.ConeGeometry(T_.r, T_.h, 8, 1); geo.translate(0, T_.h / 2, 0); geo.rotateY(T_.rot); jit(geo, .025);
    const m = part(geo, MAT.pine[i], 0, T_.y, 0, g, true); m.visible = false;
    cones.push(m);
  });
  // perles lumineuses : spirale de 4.5 tours du bas vers le haut (du côté caméra un peu plus serrées)
  const NL = 40, tl = [], tlMats = [];
  const tlGeo = icoG(.032, 1);
  for (let i = 0; i < NL; i++) {
    const v = (i + .5) / NL, y = lerp(.72, 2.98, v), ang = .35 + v * 4.5 * TAU;
    const rr = treeSurf(y, ang) + .028;
    const mat = M(0xf6ead0, { roughness: .3, emissive: COL.warm, emissiveIntensity: 0 });
    const m = part(tlGeo, mat, Math.sin(ang) * rr, y, Math.cos(ang) * rr, g); m.visible = false;
    tl.push({ m, t0: lerp(H.tl0, H.tl1, v) }); tlMats.push(mat);
  }
  SH.treeLightMats = tlMats;
  // boules : sous les 8 pointes de chaque étage (rouge / or en alternance)
  const baubles = [];
  const camAng = Math.atan2(4.4 - TREE.x, 13 - TREE.z);    // côté caméra (S10B, S11, boucle)
  const ballG = icoG(1, 1), capG = cylG(.32, .32, .4, 6);
  const NB = 32, red = new THREE.InstancedMesh(ballG, MAT.baubR, NB), gold = new THREE.InstancedMesh(ballG, MAT.baubG, NB), caps = new THREE.InstancedMesh(capG, MAT.gold, NB);
  for (const im of [red, gold, caps]) { im.count = 0; im.castShadow = false; im.frustumCulled = false; g.add(im); }
  let n = 0;
  cones.forEach((cone, i) => {
    const P = cone.geometry.attributes.position;
    for (let j = 0; j < 8; j++) {
      const tip = V().fromBufferAttribute(P, 9 + j).add(V(0, TIERS[i].y, 0));
      const out = V(tip.x, 0, tip.z).normalize(), r = i < 2 ? .072 : .06;
      const c = tip.clone().addScaledVector(out, -.05); c.y -= r * 1.15;
      const ang = Math.atan2(tip.x, tip.z), front = Math.cos(ang - camAng);
      const order = (1 - front) * .5 + R(0, .35);           // côté caméra d'abord
      baubles.push({ c, r, col: (i + j) % 2, order });
      n++;
    }
  });
  baubles.sort((a, b) => a.order - b.order);
  baubles.forEach((b, k) => { b.t0 = lerp(H.baub0, H.baub1, k / (baubles.length - 1)); });
  tree = { g, tub, trunk, cones, tl, baubles, red, gold, caps };
  // étoile à 5 branches extrudée, face au côté caméra
  const sh = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .085 : .2; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const sgeo = new THREE.ExtrudeGeometry(sh, { depth: .04, bevelEnabled: true, bevelThickness: .012, bevelSize: .01, bevelSegments: 1 }); sgeo.translate(0, 0, -.02);
  const smat = M(0xffd34a, { roughness: .34, metalness: .3, emissive: 0xffc43a, emissiveIntensity: 0 });
  const top = TIERS[3].y + TIERS[3].h;
  const star = grp(0, top + .17, 0, g);
  part(sgeo, smat, 0, 0, 0, star).visible = false;
  part(cylG(.012, .02, .14, 5), MAT.gold, 0, -.13, 0, star).visible = false;
  star.visible = false; tree.star = star; tree.starRy = camAng;
  SH.starMat = smat;
  SH.tree = g; g.userData.cones = cones; g.userData.top = top; g.userData.tiers = TIERS;
  // éclats et sons
  const wpos = p => V(TREE.x + p.x, p.y, TREE.z + p.z);
  baubles.forEach((b, k) => { if (k % 5 === 1) addGlint(b.t0 + .05, wpos(b.c), .32, .3, C(b.col ? 0xfff0b0 : 0xffb0a0).multiplyScalar(1.8)); });
  addGlint(H.star + H.starD * LAND, V(TREE.x, top + .17, TREE.z), 1.3, .75, C(0xfff0c0).multiplyScalar(3), 1.2);
  addGlint(H.star + H.starD * LAND + .16, V(TREE.x + .05, top + .22, TREE.z), .6, .45, C(0xffe8a0).multiplyScalar(2.2), -1.6);
  ev(H.tub + .06, "planche", { f: 130.81, v: .6 });
  ev(H.cone0 + .02, "sapin", { v: 1 });
  ev(H.cone0 + 2 * H.coneDt + .02, "sapin", { v: .75 });
  ev(H.tl0, "guirlande_pose", { n: NL, d: +(H.tl1 - H.tl0).toFixed(2), v: .55 });
  for (let k = 0; k < 8; k++) ev(H.baub0 + .02 + k * (H.baub1 - H.baub0) / 7.5, "boule", { f: pick(GLASS_F), v: .75 });
  ev(H.star + H.starD * LAND, "etoile");
}
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = V(1, 1, 1), _p = V(0, 0, 0), _e = new THREE.Euler();
function updTree(t) {
  const T_ = tree;
  T_.tub.visible = t >= H.tub;
  if (T_.tub.visible) T_.tub.scale.setScalar(popS(t, H.tub, .25));
  T_.trunk.visible = t >= H.trunk;
  if (T_.trunk.visible) T_.trunk.scale.set(1, Math.max(.001, eOut(k01(t, H.trunk, .2))), 1);
  T_.cones.forEach((c, i) => {
    const t0 = H.cone0 + i * H.coneDt;
    c.visible = t >= t0;
    if (!c.visible) return;
    const s = popS(t, t0, H.coneD);
    c.scale.set(s, Math.max(.001, eOut(k01(t, t0, H.coneD * .8))) * (1 + wob(t, t0 + H.coneD * .6, .06, 20, 7)), s);
    c.rotation.y = (1 - eOut(k01(t, t0, H.coneD))) * .6;
  });
  for (const L of T_.tl) { L.m.visible = t >= L.t0; if (L.m.visible) L.m.scale.setScalar(popS(t, L.t0, .14)); }
  // boules (InstancedMesh, 3 couches)
  let nr = 0, ng = 0, nc = 0;
  for (const b of T_.baubles) {
    if (t < b.t0) continue;
    const s = popS(t, b.t0, .22), sw = wob(t, b.t0 + .1, .3, 12, 3.5);
    _e.set(sw, 0, sw * .6); _q.setFromEuler(_e);
    _s.setScalar(b.r * s); _p.copy(b.c); _m4.compose(_p, _q, _s);
    (b.col ? T_.gold : T_.red).setMatrixAt(b.col ? ng++ : nr++, _m4);
    _p.set(b.c.x, b.c.y + b.r * 1.02 * s, b.c.z); _s.setScalar(b.r * s); _m4.compose(_p, _q, _s);
    T_.caps.setMatrixAt(nc++, _m4);
  }
  T_.red.count = nr; T_.gold.count = ng; T_.caps.count = nc;
  T_.red.instanceMatrix.needsUpdate = T_.gold.instanceMatrix.needsUpdate = T_.caps.instanceMatrix.needsUpdate = true;
  // étoile : tombe en tournant, se pose sur la pointe
  const st = T_.star;
  st.visible = t >= H.star;
  for (const c of st.children) c.visible = st.visible;
  if (st.visible) {
    const top = TIERS[3].y + TIERS[3].h;
    st.position.y = top + .17 + dropY(t, H.star, H.starD, .9);
    st.rotation.y = T_.starRy + 3 * TAU * (1 - eOut(k01(t, H.star, H.starD * 1.2)));
    st.scale.setScalar(Math.max(.001, .4 + .6 * eOut(k01(t, H.star, H.starD * .5))));
  }
}

// ===========================================================================================================
// RÉVERBÈRES : fonte vert bouteille, lanterne vitrée à 4 faces (émissif à 0), sortent du sol ; nœud rouge sur le poteau.
let lamps = [], dirt = null;
const LAMP_TOP = LAMP_Y + .42;
function lampHook(i) {      // point d'attache du feston (crochet sous la lanterne, tourné vers le kiosque)
  const [x, z] = LAMPS[i], c = COLS[FEST_COL[i]], d = V(c.x - x, 0, c.z - z).normalize();
  return V(x + d.x * .14, LAMP_Y - .27, z + d.z * .14);
}
function buildLamps() {
  const mats = [];
  const glassG = boxG(.19, .27, .19), bowG = bowGeo(1.15);
  for (let i = 0; i < 4; i++) {
    const [x, z] = LAMPS[i], c = COLS[FEST_COL[i]];
    const g = grp(x, 0, z), body = grp(0, 0, 0, g);
    const ry = Math.atan2(c.x - x, c.z - z);      // +z local vers la colonne du feston
    body.rotation.y = ry;
    const Y = LAMP_Y;
    part(merge([
      [cylG(.15, .18, .1, 8), mtx(0, .05, 0)],
      [cylG(.075, .125, .34, 8), mtx(0, .27, 0)],
      [cylG(.09, .09, .04, 8), mtx(0, .45, 0)],
      [cylG(.042, .052, 1.52, 8), mtx(0, 1.2, 0)],
      [cylG(.062, .048, .09, 8), mtx(0, Y - .29, 0)],
      [cylG(.13, .07, .05, 4), mtx(0, Y - .17, 0, 0, Math.PI / 4)],
      ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [boxG(.024, .3, .024), mtx(a * .1, Y, b * .1)]),
      [boxG(.25, .03, .25), mtx(0, Y + .155, 0)],
      [new THREE.ConeGeometry(.2, .16, 4), mtx(0, Y + .25, 0, 0, Math.PI / 4)],
      [boxG(.018, .018, .16), mtx(0, Y - .27, .075)],                        // potence du crochet
      [new THREE.TorusGeometry(.018, .005, 4, 8), mtx(0, Y - .285, .145, 0, Math.PI / 2)],
    ]), MAT.iron, 0, 0, 0, body, true);
    part(merge([
      [cylG(.058, .058, .035, 8), mtx(0, 1.02, 0)],
      [icoG(.032, 1), mtx(0, Y + .36, 0)], [cylG(.004, .012, .07, 5), mtx(0, Y + .41, 0)],
    ]), MAT.gold, 0, 0, 0, body);
    const mat = M(0xdfe6df, { roughness: .12, metalness: .25, emissive: COL.amber, emissiveIntensity: 0 });
    part(glassG, mat, 0, Y, 0, body);
    mats.push(mat);
    // nœud rouge + brin de sapin, côté caméra (+z monde)
    const bow = grp(0, 1.58, 0, g);
    bow.rotation.y = .25;
    const bm = part(bowG, MAT.bow, 0, 0, .058, bow);
    const twig = [];
    for (let k = 0; k < 5; k++) twig.push([icoG(R(.035, .05), 0), mtx(R(-.07, .07), R(-.02, .07), .04, R(0, 6), R(0, 6), R(0, 6)), [0x2d5e3a, 0x3a7046, 0x24503a][k % 3]]);
    twig.push([icoG(.016, 0), mtx(.03, .07, .075), 0xc0392b], [icoG(.016, 0), mtx(-.02, .075, .07), 0xc0392b]);
    part(merge(twig, true), MAT.vgreen, 0, 0, 0, bow);
    bow.visible = false;
    const t0 = H.lamp[i];
    lamps.push({ g, t0, bow, tb: 0 });
    ev(t0 + H.lampD * .85, "reverbere", { v: i === 1 ? 1 : .8 });
  }
  // nœuds : LAMPS[1] (au centre de S10B) d'abord
  [1, 3, 0, 2].forEach((i, k) => { lamps[i].tb = H.bows + k * H.bowDt; ev(lamps[i].tb + .05, "plaid", { v: .3 }); });
  SH.lampMats = mats;
  SH.lamps = lamps.map(L => L.g);
  // gerbe de terre (12 mottes par réverbère)
  const N = 12 * 4;
  const im = new THREE.InstancedMesh(icoG(1, 0), MAT.soil, N); im.count = 0; im.castShadow = false; im.frustumCulled = false; ROOT.add(im);
  const D = [];
  for (let i = 0; i < N; i++) D.push({ L: Math.floor(i / 12), az: (i % 12) / 12 * TAU + R(-.25, .25), vh: R(.4, 1.1), vu: R(1.2, 2.6), s: R(.022, .04), d: R(0, .06) });
  dirt = { im, D };
}
function updLamps(t) {
  for (const L of lamps) {
    L.g.visible = t >= L.t0;
    if (!L.g.visible) continue;
    const k = k01(t, L.t0, H.lampD);
    L.g.position.y = -(LAMP_TOP + .05) * (1 - eOut(k));
    const a = t - (L.t0 + H.lampD);
    const sq = a > 0 ? .06 * Math.exp(-a * 9) * Math.sin(a * 32) : 0;
    L.g.scale.set(1 + sq * .5, 1 - sq, 1 + sq * .5);
    L.bow.visible = t >= L.tb;
    if (L.bow.visible) { L.bow.scale.setScalar(popS(t, L.tb, .26)); L.bow.rotation.z = wob(t, L.tb + .12, .25, 16, 5); }
  }
  let n = 0;
  for (const d of dirt.D) {
    const L = lamps[d.L], a = t - L.t0 - d.d;
    if (a < 0 || a > .75) continue;
    const y = d.vu * a - 4.9 * a * a; if (y < -.02) continue;
    const r = .12 + d.vh * a, [x, z] = LAMPS[d.L];
    _s.setScalar(d.s * (1 - a / .9)); _p.set(x + Math.cos(d.az) * r, Math.max(.01, y), z + Math.sin(d.az) * r);
    _q.setFromEuler(_e.set(a * 9 + d.az, a * 7, 0)); _m4.compose(_p, _q, _s);
    dirt.im.setMatrixAt(n++, _m4);
  }
  dirt.im.count = n; if (n) dirt.im.instanceMatrix.needsUpdate = true;
}

// ===========================================================================================================
// GUIRLANDES D'AMPOULES (éteintes) : festons ceinture → réverbères, festons sous l'égout ; fil qui se déroule (drawRange).
const FEST_COL = [6, 1, 7, 0];          // feston i : de la colonne FEST_COL[i] vers LAMPS[i]
const BEAM_R = KIOSK.colR + .12, BEAM_HOOK_Y = KIOSK.beamY + .04;
const EAVE = { R: KIOSK.eaveR + .08, Y: KIOSK.eaveY - .02, sag: .16, per: 8 };
let festoons = [], eave = null;
const bulbGeo = (r) => merge([[new THREE.SphereGeometry(r, 7, 5), mtx(0, -.012 - r * 1.25, 0, 0, 0, 0, 1, 1.28, 1)], [cylG(r * .4, r * .4, .02, 5), mtx(0, -.012, 0)]]);
function newBulb(geo, p) {
  const mat = M(0xf7eed8, { roughness: .28, emissive: COL.bulb, emissiveIntensity: 0 });
  const m = part(geo, mat, p.x, p.y, p.z);
  m.rotation.set(R(-.15, .15), R(0, 6), R(-.15, .15)); m.visible = false;
  return { m, mat };
}
function tube(pts, segs, r = .008) {
  const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), segs, r, 3, false);
  const m = part(geo, MAT.wire); m.visible = false;
  return { m, segs };
}
function buildFestoons() {
  const fb = [], G = bulbGeo(.034);
  for (let i = 0; i < 4; i++) {
    const c = COLS[FEST_COL[i]], A = V(kx(BEAM_R, c.th), BEAM_HOOK_Y, kz(BEAM_R, c.th)), B = lampHook(i);
    const L = A.distanceTo(B), sag = .085 * L;
    const P = u => { const p = V().lerpVectors(A, B, u); p.y -= 4 * sag * u * (1 - u); return p; };
    const pts = []; for (let k = 0; k <= 40; k++) pts.push(P(k / 40));
    const w = tube(pts, 80);
    const nb = Math.max(8, Math.round(L / .2)), bulbs = [];
    for (let k = 0; k < nb; k++) {
      const u = (k + .5) / nb, b = newBulb(G, P(u));
      bulbs.push({ ...b, u, tb: H.fest[i] + u * H.festD[i] });
      fb.push({ mat: b.mat, u, i });
    }
    // crochets aux deux bouts
    const hook = part(new THREE.TorusGeometry(.022, .006, 4, 8), MAT.iron, A.x, A.y + .01, A.z); hook.rotation.y = c.th; hook.visible = false;
    festoons.push({ w, bulbs, t0: H.fest[i], d: H.festD[i], hook });
    ev(H.fest[i] + .05, "guirlande_pose", { n: nb, d: H.festD[i], v: i === 1 ? .9 : .7 });
  }
  // festons sous l'égout : 8 arcs entre les coins, chenille de l'avant (φ 0) vers l'arrière, des deux côtés
  const eavePt = phi => {
    const f = ((phi + 22.5) % 360 + 360) % 360, k = Math.min(7, Math.floor(f / 45)), s = (f - 45 * k) / 45;
    const a0 = (-22.5 + 45 * k) * DEG, a1 = (22.5 + 45 * k) * DEG;
    const p = V(kx(EAVE.R, a0), EAVE.Y, kz(EAVE.R, a0)).lerp(V(kx(EAVE.R, a1), EAVE.Y, kz(EAVE.R, a1)), s);
    p.y -= 4 * EAVE.sag * s * (1 - s); return p;
  };
  const wires = [1, -1].map(sg => { const pts = []; for (let k = 0; k <= 96; k++) pts.push(eavePt(sg * 180 * k / 96)); return tube(pts, 192); });
  const eb = [], GE = bulbGeo(.03), ehooks = [];
  for (let k = 0; k < 8; k++) for (let j = 0; j < EAVE.per; j++) {
    let phi = -22.5 + 45 * k + 45 * (j + .5) / EAVE.per; if (phi > 180) phi -= 360;
    const b = newBulb(GE, eavePt(phi));
    eb.push({ ...b, phi, tb: H.eave0 + Math.abs(phi) / 180 * (H.eave1 - H.eave0) });
  }
  for (let k = 0; k < 8; k++) {      // petits crochets aux coins de l'égout
    const a = (22.5 + 45 * k) * DEG;
    const h = part(cylG(.006, .006, .06, 4), MAT.iron, kx(EAVE.R, a), EAVE.Y + .03, kz(EAVE.R, a)); h.visible = false; ehooks.push(h);
  }
  eave = { wires, bulbs: eb, hooks: ehooks };
  ev(H.eave0 + .03, "guirlande_pose", { n: eb.length, d: +(H.eave1 - H.eave0).toFixed(2), v: .8 });
  // ordre d'allumage : égout de l'avant vers l'arrière, puis festons du kiosque vers les réverbères
  const ordE = [...eb].sort((a, b) => Math.abs(a.phi) - Math.abs(b.phi) || a.phi - b.phi).map(b => b.mat);
  const ordF = fb.sort((a, b) => a.u - b.u || a.i - b.i).map(b => b.mat);
  SH.bulbMats = [...ordE, ...ordF];
}
function updWire(w, k) {
  w.m.visible = k > 0;
  if (w.m.visible) w.m.geometry.setDrawRange(0, k >= 1 ? Infinity : Math.max(1, Math.ceil(w.segs * k)) * 3 * 6);
}
function updFestoons(t) {
  for (const F of festoons) {
    updWire(F.w, t < F.t0 ? 0 : k01(t, F.t0, F.d)); F.hook.visible = t >= F.t0;
    for (const b of F.bulbs) { b.m.visible = t >= b.tb; if (b.m.visible) b.m.scale.setScalar(popS(t, b.tb, .16)); }
  }
  const k = t < H.eave0 ? 0 : k01(t, H.eave0, H.eave1 - H.eave0);
  for (const w of eave.wires) updWire(w, k);
  for (const h of eave.hooks) h.visible = t >= H.eave0;
  for (const b of eave.bulbs) { b.m.visible = t >= b.tb; if (b.m.visible) b.m.scale.setScalar(popS(t, b.tb, .16)); }
}

// ===========================================================================================================
// GUIRLANDES DE SAPIN en spirale sur les 8 colonnes (touffes + baies, drawRange du bas vers le haut), nœud rouge en haut.
let greens = [];
function buildGreens() {
  const GC = [0x2d5e3a, 0x3a7046, 0x24503a, 0x356a40], bowG = bowGeo(1);
  COLS.forEach((c, ci) => {
    const n = 34, rr = KIOSK.colW + .04, ph0 = c.th + R(0, TAU), list = [], cum = [];
    let acc = 0;
    for (let k = 0; k < n; k++) {
      const s = (k + .5) / n, y = lerp(.88, 2.36, s), a = ph0 + s * 2.25 * TAU;
      const geo = jit(icoG(R(.042, .055), 0), .01);
      list.push([geo, mtx(c.x + Math.sin(a) * rr, y, c.z + Math.cos(a) * rr, R(0, 6), R(0, 6), R(0, 6)), GC[k % 4]]);
      acc += vcount(geo);
      if (k % 3 === 1) { const b = icoG(.016, 0); list.push([b, mtx(c.x + Math.sin(a + .4) * (rr + .04), y + .02, c.z + Math.cos(a + .4) * (rr + .04)), 0xc0392b]); acc += vcount(b); }
      cum.push(acc);
    }
    const m = part(merge(list, true), MAT.vgreen); m.visible = false;
    // nœud en haut, tourné vers l'extérieur
    const bow = grp(kx(KIOSK.colR + KIOSK.colW + .04, c.th), 2.43, kz(KIOSK.colR + KIOSK.colW + .04, c.th));
    bow.rotation.y = c.th;
    part(bowG, MAT.bow, 0, 0, 0, bow); bow.visible = false;
    const t0 = H.green[ci];
    greens.push({ m, cum, n, t0, bow, tb: t0 + H.greenD + .02 });
  });
  for (const t0 of [42.0, 42.16, 42.32, 42.48]) ev(t0 + .03, "sapin", { v: t0 === 42.0 ? .6 : .4 });
  ev(42.0 + H.greenD + .05, "plaid", { v: .3 });
}
function updGreens(t) {
  for (const G of greens) {
    G.m.visible = t >= G.t0;
    if (G.m.visible) {
      const k = k01(t, G.t0, G.greenD ?? H.greenD), nv = Math.max(1, Math.ceil(G.n * eOut(k)));
      G.m.geometry.setDrawRange(0, k >= 1 ? Infinity : G.cum[nv - 1]);
    }
    G.bow.visible = t >= G.tb;
    if (G.bow.visible) { G.bow.scale.setScalar(popS(t, G.tb, .24)); G.bow.rotation.z = wob(t, G.tb + .1, .3, 15, 5); }
  }
}

// ===========================================================================================================
// ACCESSOIRES : couronne, banc, plaid, patins, thermos et tasses fumantes, panneau « PATINOIRE ».
let wreath = null, bench = null, plaid = null, skates = null, picnic = null, sign = null, steam = [];
function buildWreath() {
  const g = grp(K.x, 2.6, K.z + 1.76), inner = grp(0, 0, 0, g);
  const L = [], GC = [0x2d5e3a, 0x3a7046, 0x24503a, 0x356a40];
  for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, r = .19 + R(-.012, .012); L.push([jit(icoG(R(.06, .072), 0), .012), mtx(Math.cos(a) * r, Math.sin(a) * r, R(0, .03), R(0, 6), R(0, 6), R(0, 6)), GC[i % 4]]); }
  for (let i = 0; i < 9; i++) { const a = .3 + i * .7 + R(-.15, .15), r = .19 + R(-.04, .04); L.push([icoG(.02, 0), mtx(Math.cos(a) * r, Math.sin(a) * r, .065), 0xc0392b]); }
  for (let i = 0; i < 4; i++) { const a = 1.2 + i * 1.5, r = .2; L.push([icoG(.028, 1), mtx(Math.cos(a) * r, Math.sin(a) * r, .06), 0xe0b44a]); }
  part(merge(L, true), MAT.vgreen, 0, 0, 0, inner);
  part(bowGeo(1.7), MAT.bow, 0, -.2, .07, inner);
  part(boxG(.05, .26, .008), MAT.bow, 0, .25, -.075, g);         // ruban jusqu'au haut de la ceinture
  g.visible = false;
  wreath = { g, inner };
  SH.wreath = g;
  ev(H.wreath + .05, "couronne");
}
function updWreath(t) {
  wreath.g.visible = t >= H.wreath;
  if (!wreath.g.visible) return;
  wreath.g.scale.setScalar(popS(t, H.wreath, .3));
  wreath.inner.rotation.z = wob(t, H.wreath + .12, .22, 13, 4);
}
// banc : lattes en bois sur flancs en fonte vert bouteille (BENCH : regarde +x, long de 1.3 suivant z)
function buildBench() {
  const g = grp(BENCH.x, 0, BENCH.z); g.rotation.y = BENCH.ry;
  const wd = [];
  for (const z of [-.15, -.05, .05, .15]) wd.push([boxG(1.3, .03, .085), mtx(0, .45, z)]);
  for (const [y, z] of [[.6, -.235], [.72, -.265], [.84, -.295]]) wd.push([boxG(1.3, .075, .026), mtx(0, y, z, -.24)]);
  part(merge(wd), MAT.wood[1], 0, 0, 0, g, true);
  const ir = [];
  for (const x of [-.56, .56]) {
    ir.push([boxG(.045, .44, .045), mtx(x, .22, .17)]);
    ir.push([boxG(.045, .92, .045), mtx(x, .46, -.22, -.18)]);
    ir.push([boxG(.045, .04, .44), mtx(x, .42, -.02)]);
    ir.push([boxG(.05, .035, .36), mtx(x, .66, -.02)]);
    ir.push([boxG(.035, .22, .035), mtx(x, .55, .15)]);
  }
  part(merge(ir), MAT.iron, 0, 0, 0, g, true);
  g.visible = false;
  bench = { g };
  SH.bench = g;
  ev(H.bench + H.benchD * LAND, "banc");
}
function updBench(t) {
  bench.g.visible = t >= H.bench;
  if (!bench.g.visible) return;
  bench.g.position.y = dropY(t, H.bench, H.benchD, 2.2);
  bench.g.rotation.z = wob(t, H.bench + H.benchD * LAND, .04, 30, 9);
}
function tartanTex() {
  const N = 128, cv = document.createElement("canvas"); cv.width = cv.height = N; const g = cv.getContext("2d");
  g.fillStyle = "#b3262c"; g.fillRect(0, 0, N, N);
  const band = (c, p, w, a) => { g.globalAlpha = a; g.fillStyle = c; g.fillRect(p, 0, w, N); g.fillRect(0, p, N, w); g.globalAlpha = 1; };
  band("#5e1016", 18, 28, .5); band("#5e1016", 82, 28, .5);
  band("#1e3a2a", 26, 12, .55); band("#1e3a2a", 90, 12, .55);
  band("#f4e8c8", 60, 3, .85); band("#f4e8c8", 124, 3, .6);
  band("#e0b44a", 6, 2, .7); band("#e0b44a", 70, 2, .7);
  const tex = new THREE.CanvasTexture(cv); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(2.2, 2.2);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; return tex;
}
// plaid : ruban posé sur le dossier, l'assise et le bord avant (moitié gauche du banc), qui « coule » (drawRange)
function buildPlaid() {
  const prof = [[-.34, .74], [-.33, .87], [-.3, .925], [-.265, .905], [-.235, .8], [-.205, .66], [-.18, .53], [-.15, .49], [-.06, .482], [.05, .486], [.15, .484], [.205, .47], [.228, .4], [.232, .3]];
  const x0 = -.62, x1 = -.06, NX = 6, pos = [], uv = [], idx = [];
  let acc = 0;
  prof.forEach(([z, y], j) => {
    if (j) acc += Math.hypot(z - prof[j - 1][0], y - prof[j - 1][1]);
    for (let i = 0; i <= NX; i++) {
      const u = i / NX, x = lerp(x0, x1, u), fold = .012 * Math.sin(u * 9 + j * 1.3) * (j > 9 ? 1 : .4);
      pos.push(x, y + .012 + fold * .5, z + fold); uv.push(u * (x1 - x0), acc);
    }
  });
  for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < NX; i++) {
    const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1; idx.push(a, c, b, b, c, d);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const mat = M(0xffffff, { map: tartanTex(), roughness: .95, side: THREE.DoubleSide });
  const m = part(geo, mat, 0, 0, 0, bench.g); m.visible = false;
  plaid = { m, nIdx: idx.length, rows: prof.length - 1, NX };
  ev(H.plaid + .08, "plaid");
}
function updPlaid(t) {
  plaid.m.visible = t >= H.plaid;
  if (!plaid.m.visible) return;
  const k = eOut(k01(t, H.plaid, H.plaidD)), rows = Math.max(1, Math.ceil(plaid.rows * k));
  plaid.m.geometry.setDrawRange(0, k >= 1 ? Infinity : rows * plaid.NX * 6);
  plaid.m.position.y = .25 * (1 - eOut(k01(t, H.plaid, H.plaidD * .5)));
}
// patins : groupe à 2 patins blancs, lames argent ; origine au milieu sous les lames ; pointes vers +z local
const BOOT = [[-.112, .104], [.12, .104], [.142, .112], [.15, .128], [.143, .145], [.12, .158], [.07, .175], [.035, .2], [.012, .25],
  [.004, .3], [-.004, .392], [-.11, .4], [-.118, .37], [-.122, .34], [-.124, .3], [-.126, .26], [-.128, .22], [-.128, .18], [-.126, .15],
  [-.122, .125], [-.116, .108]];
const BOOT_FRONT = BOOT.slice(5, 11);          // du bout du pied vers le haut de la tige
function buildSkate(parent, sg) {
  const g = grp(sg * .085, 0, 0, parent);
  const sh = new THREE.Shape(); sh.moveTo(-.17, .007);
  for (let i = 1; i <= 10; i++) { const z = lerp(-.17, .15, i / 10); sh.lineTo(z, .2 * (z + .01) ** 2); }
  sh.lineTo(.172, .016); sh.lineTo(.186, .03); sh.lineTo(.179, .038); sh.lineTo(.17, .036); sh.lineTo(.165, .042); sh.lineTo(-.17, .042); sh.lineTo(-.17, .007);
  const bg = new THREE.ExtrudeGeometry(sh, { depth: .009, bevelEnabled: false }); bg.rotateY(-Math.PI / 2); bg.translate(.0045, 0, 0);
  part(merge([[bg, null], [boxG(.014, .014, .31), mtx(0, .046, -.005)], [boxG(.018, .036, .028), mtx(0, .06, .115)], [boxG(.018, .036, .028), mtx(0, .06, -.115)]]), MAT.silver, 0, 0, 0, g);
  part(merge([[boxG(.082, .016, .29), mtx(0, .084, .01)], [boxG(.07, .03, .075), mtx(0, .073, -.105)]]), MAT.sole, 0, 0, 0, g);
  // chaussure : profil latéral extrudé (talon arrondi, tige haute, cou-de-pied), arêtes adoucies par le biseau (+.012)
  const bootG = new THREE.ExtrudeGeometry(new THREE.Shape(BOOT.map(([z, y]) => new THREE.Vector2(z, y))),
    { depth: .066, bevelEnabled: true, bevelThickness: .012, bevelSize: .012, bevelSegments: 2 });
  bootG.rotateY(-Math.PI / 2); bootG.translate(.033, 0, 0);
  part(merge([[bootG, null], [boxG(.05, .055, .014), mtx(0, .405, .002, .25)]]), MAT.white, 0, 0, 0, g);
  part(boxG(.1, .028, .132), MAT.cream, 0, .404, -.058, g).rotation.x = .075;              // rembourrage du col
  // lacets croisés posés sur le devant (cou-de-pied puis tige)
  const lc = [], FP = BOOT_FRONT, segL = [];
  let tot = 0; for (let i = 1; i < FP.length; i++) { const l = Math.hypot(FP[i][0] - FP[i - 1][0], FP[i][1] - FP[i - 1][1]); segL.push(l); tot += l; }
  for (let k = 0; k < 6; k++) {
    let d = (.1 + k * .16) * tot, i = 0; while (i < segL.length - 1 && d > segL[i]) { d -= segL[i]; i++; }
    const [z0, y0] = FP[i], [z1, y1] = FP[i + 1], u = d / segL[i], tz = (z1 - z0) / segL[i], ty = (y1 - y0) / segL[i];
    const nz = ty, ny = -tz, z = lerp(z0, z1, u) + nz * .016, y = lerp(y0, y1, u) + ny * .016;
    lc.push([boxG(.07, .007, .012), mtx(0, y, z, Math.atan2(nz, ny), 0, k % 2 ? .2 : -.2)]);
  }
  part(merge(lc), MAT.lace, 0, 0, 0, g);
  return g;
}
const SKATE_HOME = { lx: .32, lz: .02 };
function buildSkates() {
  const g = new THREE.Group(); scene.add(g);
  const L = buildSkate(g, -1), Rr = buildSkate(g, 1);
  for (const s of [L, Rr]) s.userData.rest = { p: s.position.clone(), r: s.rotation.clone(), s: s.scale.clone() };
  const ry = BENCH.ry, seat = .465;
  const home = V(BENCH.x + SKATE_HOME.lx * Math.cos(ry) + SKATE_HOME.lz * Math.sin(ry), seat, BENCH.z - SKATE_HOME.lx * Math.sin(ry) + SKATE_HOME.lz * Math.cos(ry));
  g.position.copy(home); g.rotation.set(0, ry, 0);
  g.userData = { L, R: Rr, fwd: "+z", len: .37, home: home.clone(), homeRy: ry };
  g.visible = false;
  skates = { g, home, ry };
  SH.skates = g;
  addGlint(H.skates + H.skatesD * LAND + .02, V(home.x, home.y + .05, home.z - .1), .4, .32, C(0xeaf6ff).multiplyScalar(2));
  ev(H.skates + H.skatesD * LAND, "patins");
}
function updSkates(t) {
  // jusqu'à 52.0 c'est m4 qui montre les patins ; m5 (appelé après m4) les reprend ensuite.
  const S = skates, g = S.g;
  for (const s of [g.userData.L, g.userData.R]) { const r = s.userData.rest; s.position.copy(r.p); s.rotation.copy(r.r); s.scale.copy(r.s); }
  g.visible = t >= H.skates;
  g.position.copy(S.home); g.rotation.set(0, S.ry, 0); g.scale.setScalar(1);
  if (g.visible) {
    g.position.y += dropY(t, H.skates, H.skatesD, 1.1);
    g.rotation.z = wob(t, H.skates + H.skatesD * LAND, .06, 34, 10);
  }
}
// thermos et 2 tasses fumantes, sur la margelle à droite des marches (cadré en S11, S12 et à la boucle)
const PICNIC = { thermos: [1.08, .3, .25], cups: [[.8, .3, .23], [1.36, .3, .35]] };
function buildPicnic() {
  const th = grp(...PICNIC.thermos); th.userData.s = 1.25;
  part(merge([[cylG(.056, .056, .2, 10), mtx(0, .1, 0)], [cylG(.05, .056, .02, 10), mtx(0, .21, 0)]]), MAT.thermos, 0, 0, 0, th);
  part(merge([[cylG(.058, .058, .035, 10), mtx(0, .2, 0)], [cylG(.06, .055, .06, 10), mtx(0, .25, 0)], [cylG(.057, .057, .012, 10), mtx(0, .006, 0)]]), MAT.steel, 0, 0, 0, th);
  part(cylG(.0575, .0575, .03, 10), MAT.cream, 0, .1, 0, th);
  th.rotation.y = .5; th.visible = false;
  const cups = PICNIC.cups.map(([x, y, z], i) => {
    const g = grp(x, y, z);
    part(merge([[cylG(.044, .038, .085, 10), mtx(0, .0425, 0)], [new THREE.TorusGeometry(.026, .008, 4, 8, Math.PI), mtx(.044, .045, 0, 0, 0, -Math.PI / 2)]]), MAT.enamel, 0, 0, 0, g);
    part(new THREE.TorusGeometry(.0425, .005, 4, 14).rotateX(Math.PI / 2), MAT.rim, 0, .085, 0, g);
    part(cylG(.038, .038, .004, 10), MAT.cocoa, 0, .086, 0, g);
    g.rotation.y = i ? 2.4 : .9; g.visible = false; g.userData.s = 1.25;
    return g;
  });
  picnic = { th, cups };
  ev(H.thermos + .05, "tasse", { f: 392, v: .75 });
  H.cups.forEach((t0, i) => ev(t0 + .05, "tasse", { f: i ? 1318.51 : 1046.5, v: .7 }));
  // vapeur : 3 bouffées par tasse (sprites doux)
  const tex = softTex();
  PICNIC.cups.forEach(([x, y, z], c) => {
    for (let j = 0; j < 3; j++) {
      const mat = new THREE.SpriteMaterial({ map: tex, color: 0xffffff, transparent: true, opacity: 0, depthWrite: false });
      const sp = new THREE.Sprite(mat); sp.renderOrder = 2; sp.visible = false; ROOT.add(sp);
      steam.push({ sp, mat, x, y: y + .11, z, c, j, t0: H.cups[c] + .2 });
    }
  });
}
const _col = C(0xffffff), _night = C(0x8a8478);
function updPicnic(t) {
  picnic.th.visible = t >= H.thermos;
  if (picnic.th.visible) picnic.th.scale.setScalar(1.25 * popS(t, H.thermos, .26));
  picnic.cups.forEach((g, i) => { g.visible = t >= H.cups[i]; if (g.visible) g.scale.setScalar(1.25 * popS(t, H.cups[i], .22)); });
  const nk = nightK(t);
  _col.set(0xffffff).lerp(_night, nk);
  for (const s of steam) {
    s.sp.visible = t >= s.t0;
    if (!s.sp.visible) continue;
    const ph = ((t - s.t0) * .42 + s.j / 3 + s.c * .17) % 1, fade = Math.min(1, (t - s.t0) / .5);
    s.sp.position.set(s.x + .025 * Math.sin(t * 1.7 + s.j * 2 + s.c) + ph * .03, s.y + ph * .32, s.z + .02 * Math.cos(t * 1.3 + s.j));
    s.sp.scale.setScalar(.05 + ph * .13);
    s.mat.opacity = .34 * Math.sin(Math.PI * ph) * fade; s.mat.color.copy(_col);
  }
}
// panneau en bois en forme de flèche (vers la patinoire, -x), « PATINOIRE » en lettres blanches (CanvasTexture)
const SIGN_BOX = { x0: -.74, x1: .56, y0: -.19, y1: .19 };
function signTextures() {
  const W = 1024, Hh = Math.round(W * (SIGN_BOX.y1 - SIGN_BOX.y0) / (SIGN_BOX.x1 - SIGN_BOX.x0));
  const mk = () => { const cv = document.createElement("canvas"); cv.width = W; cv.height = Hh; return cv; };
  const cv = mk(), g = cv.getContext("2d");
  let gr = g.createLinearGradient(0, 0, 0, Hh); gr.addColorStop(0, "#9c6a3c"); gr.addColorStop(1, "#7f532c");
  g.fillStyle = gr; g.fillRect(0, 0, W, Hh);
  g.fillStyle = "rgba(40,20,8,.55)"; g.fillRect(0, Hh / 2 - 3, W, 6);                       // joint entre 2 planches
  for (let i = 0; i < 46; i++) {                                                           // fil du bois
    const y = hr(i, 3) * Hh, x = hr(i, 5) * W, w = 120 + hr(i, 7) * 380;
    g.fillStyle = `rgba(${hr(i, 9) < .5 ? "60,32,14" : "190,140,90"},${.16 + .14 * hr(i, 11)})`; g.fillRect(x, y, w, 2 + 3 * hr(i, 13));
  }
  for (const [x, y] of [[196, 34], [196, Hh - 34], [W - 34, 34], [W - 34, Hh - 34]]) { g.fillStyle = "#3a2a1c"; g.beginPath(); g.arc(x, y, 7, 0, TAU); g.fill(); }
  const cx = ((.01 - SIGN_BOX.x0) / (SIGN_BOX.x1 - SIGN_BOX.x0)) * W, cy = Hh / 2 + 6;
  g.font = "900 132px Inter, Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  const fs = Math.min(150, Math.floor(132 * 680 / g.measureText("PATINOIRE").width)); g.font = `900 ${fs}px Inter, Arial, sans-serif`;
  g.lineJoin = "round"; g.lineWidth = 18; g.strokeStyle = "#3b2112"; g.strokeText("PATINOIRE", cx, cy);
  g.fillStyle = "#ffffff"; g.fillText("PATINOIRE", cx, cy);
  const ecv = mk(), e = ecv.getContext("2d"); e.fillStyle = "#000"; e.fillRect(0, 0, W, Hh);
  e.font = g.font; e.textAlign = "center"; e.textBaseline = "middle"; e.fillStyle = "#fff"; e.fillText("PATINOIRE", cx, cy);
  const tex = new THREE.CanvasTexture(cv), etex = new THREE.CanvasTexture(ecv);
  for (const x of [tex, etex]) { x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; }
  return { tex, etex };
}
function buildSign() {
  const g = grp(SIGN.x, 0, SIGN.z); g.rotation.y = .12;
  const inner = grp(0, 0, 0, g);
  part(jit(boxG(.085, 1.62, .085), .004), MAT.darkWood, .3, .66, -.045, inner, true);       // poteau (enterré de .15)
  part(new THREE.ConeGeometry(.07, .07, 4).rotateY(Math.PI / 4), MAT.darkWood, .3, 1.5, -.045, inner);
  const pts = [[SIGN_BOX.x0, 0], [-.54, SIGN_BOX.y1], [SIGN_BOX.x1, SIGN_BOX.y1], [SIGN_BOX.x1, SIGN_BOX.y0], [-.54, SIGN_BOX.y0]];
  const shp = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const body = new THREE.ExtrudeGeometry(shp, { depth: .045, bevelEnabled: true, bevelThickness: .008, bevelSize: .008, bevelSegments: 1 });
  const BY = 1.2;
  part(body, MAT.wood[2], 0, BY, -.0225, inner, true);
  const face = new THREE.ShapeGeometry(shp), P = face.attributes.position, uv = [];
  for (let i = 0; i < P.count; i++) uv.push((P.getX(i) - SIGN_BOX.x0) / (SIGN_BOX.x1 - SIGN_BOX.x0), (P.getY(i) - SIGN_BOX.y0) / (SIGN_BOX.y1 - SIGN_BOX.y0));
  face.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  const { tex, etex } = signTextures();
  const fm = new THREE.MeshStandardMaterial({ map: tex, roughness: .8, emissive: 0xffffff, emissiveMap: etex, emissiveIntensity: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  part(face, fm, 0, BY, .0225 + .009 + .004, inner);
  g.visible = false;
  sign = { g, inner, fm };
  SH.sign = g;
  ev(H.sign + H.signD * LAND, "panneau");
}
function updSign(t) {
  sign.fm.emissiveIntensity = .45 * nightK(t);
  sign.g.visible = t >= H.sign;
  if (!sign.g.visible) return;
  sign.g.position.y = dropY(t, H.sign, H.signD, 2.4);
  sign.inner.rotation.z = wob(t, H.sign + H.signD * LAND, .07, 22, 6);
}

// ===========================================================================================================
function lightAll() {        // test de nuit uniquement (TEST_LIT)
  for (const m of SH.bulbMats) m.emissiveIntensity = 2.2;
  for (const m of SH.lampMats) m.emissiveIntensity = 2.0;
  for (const m of SH.treeLightMats) m.emissiveIntensity = 2.2;
  SH.starMat.emissiveIntensity = 2.0;
}

export function build() {
  setSeed(545);
  scene.add(ROOT); ROOT.name = "m4_noel";
  buildMats();
  buildDeck(); buildTree(); buildLamps(); buildFestoons(); buildGreens();
  buildWreath(); buildBench(); buildPlaid(); buildSkates(); buildPicnic(); buildSign();
  // au link, m5 pose ses amas de neige par lancer de rayons sur les maillages visibles : sapin et plaid en pose finale
  // (ROOT reste caché jusqu'à 35 s, et update() règle la visibilité de chaque pièce à chaque image)
  for (const c of tree.cones) c.visible = true;
  tree.trunk.visible = true; plaid.m.visible = true;
  ROOT.visible = false;
}

// reflets : la carte de ciel du kiosque (m2), sur NOS matériaux (mêmes réglages que SH.ironMat / SH.goldMat, sans partager
// leurs instances) ; atténués la nuit dans update comme ceux de m2
const ENV_MATS = [];
export function link() {
  const env = (SH.goldMat && SH.goldMat.envMap) || (SH.ironMat && SH.ironMat.envMap);
  if (!env) return;
  for (const [m, e] of [[MAT.iron, .6], [MAT.gold, 1.1], [MAT.baubG, 1.0], [MAT.silver, .9], [MAT.baubR, .6], [MAT.steel, .7]]) {
    m.envMap = env; m.envMapIntensity = e; m.userData.e0 = e; m.needsUpdate = true; ENV_MATS.push(m);
  }
}

export function update(t) {
  for (const m of ENV_MATS) m.envMapIntensity = m.userData.e0 * (1 - .85 * nightK(t));
  updSkates(t);
  const on = t >= H.deck0 - .01;
  ROOT.visible = on;
  if (!on) return;
  updDeck(t); updTree(t); updLamps(t); updFestoons(t); updGreens(t);
  updWreath(t); updBench(t); updPlaid(t); updPicnic(t); updSign(t); updGlints(t);
  if (TEST_LIT) lightAll();
}
