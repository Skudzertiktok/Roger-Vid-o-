// ===========================================================================================================
// Module m4_jardin — épisode 6, fenêtre 35.0 → 46.6 s (la vieille meule est là dès l'image 0 ; vapeur jusqu'à 62.5).
// Plans : S10 (35 → 41 : allée, clôture, la meule roule → table, banc), S11 (41 → 47 : ailes, porte, tasses).
//   0 → 37.9   la vieille meule moussue, debout sur la tranche, appuyée contre la tour (STONE0), face sillonnée dehors.
//   35.05 → 36.3  9 dalles irrégulières tombent une à une de la porte vers l'avant (rebond, petite poussière).
//   36.40 → 37.1  18 piquets sortent du sol, du portail vers les deux bouts ; 37.1 / 37.4 les 2 lisses (tronçons en chenille).
//   37.90 → 38.1  la meule se redresse (pivote sur son arête) ; 37.98 → 39.05 elle roule (angle = distance / rayon exact,
//          accélère puis ralentit longuement, passe la dalle n°2 avec un petit cahot, s'incline comme une pièce qui finit) ;
//          38.62 la souche sort du sol ; 39.05 → 39.3 la meule bascule sur la souche ; 39.3 → 39.9 oscillation
//          de pièce qui se couche (inclinaison qui décroît, précession qui accélère), à plat : c'est la table.
//   39.45 → 40.2  banc : 2 piétements, l'assise, le dossier.
//   40.62 → 41.0  ampoules de la clôture (chenille du portail vers les bouts) ; 41.12 → 42.8 ampoules des 4 ailes
//          (2 rangées par aile : vergue et longeron, du moyeu vers le bout), aile après aile, pendant qu'elles tournent.
//   41.05 → 42.7  bûches qui tombent et s'empilent contre la tour à gauche (WOOD).
//   43.5 couronne sur la porte (balancement sur son clou) ; 44.4 poteau, 44.7 lanterne ; 46.22 / 46.36 deux tasses,
//          vapeur en boucle jusqu'à 62.5.
// Registre déposé au build : SH.sailBulbMats (9, du moyeu vers le bout, partagés par les 4 ailes), SH.fenceBulbMats (24,
//   du portail vers les bouts, partagés gauche/droite), SH.lanternMat (verre de la lanterne) — émissifs à 0, jamais
//   modifiés ensuite par m4 ; SH.fence, SH.pathSlabs, SH.millstone, SH.bench, SH.mugs, SH.wreath, SH.woodpile (+ SH.stump,
//   SH.lantern). Au build tout est en pose finale (m5 peut lancer des rayons au link) ; update(t) repose tout à chaque image.
// link() : lit SH.sailArms (et SH.sailInfo de m3 s'il existe) pour accrocher les ampoules des ailes.
// Tout est une fonction pure de t ; hasard : R() au build (après setSeed) ou hr(). Aucune PointLight.
// À partir de 44.96 (fin du dernier rebond de la lanterne) plus rien de m4 ne bouge, sauf la chute VERTICALE des tasses (46.11 → 46.55), la vapeur (sprites)
// et la poussière (raycast désactivé) : m5 mesure nos objets une seule fois, à sa première image ≥ 44.98 (quelle qu'elle soit).
// ===========================================================================================================
import { THREE, scene, M, jit, ev, clamp, lerp, sm, eOut, eIn, eInOut, backOut, bounce, hr, R, setSeed, V, C, instanced, dummy } from "../core.js";
import { SH, COL, DEG, MILL, PATH, FENCE, STONE0, STONE, TABLE, BENCH, LANTERN, WOOD, SAIL, towerR, towerPoint, towerNormal, mx, mz, softTex, nightK } from "./layout.js";

const TAU = Math.PI * 2;
const ROOT = new THREE.Group();
const UP = V(0, 1, 0), ZAX = V(0, 0, 1);

// ---------------------------------------------------------------- horaires (s)
const H = {
  slab0: 35.2, slabDt: .14, slabD: .42, slabH: 1.35,
  post0: 36.4, postDt: .085, postD: .22,
  rail: [37.12, 37.42], railDt: .03, railD: .2,
  redress: 37.9, redressD: .22, roll0: 37.98, roll1: 39.05, stump: 38.62, stumpD: .3, tip: 39.05, flat: 39.3, wob: .6,
  bench: [39.45, 39.5, 39.8, 40.1], benchD: .38,
  fb0: 40.62, fbDt: .0155, fbD: .12,
  sb0: 41.12, sbArm: .42, sbDt: .042, sbD: .13,
  log0: 41.05, logDt: .084, logD: .4,
  wreath: 43.5, wreathD: .42,
  post: 44.36, postL: .22, lantern: 44.7, lanternD: .4,
  mugs: [46.22, 46.36], mugD: .3,
};
const LAND = 1 / 2.75;   // bounce() touche le sol à k = .364

// ---------------------------------------------------------------- petites aides
const k01 = (t, t0, d) => clamp((t - t0) / d);
const dropY = (t, t0, d, h) => (1 - bounce(k01(t, t0, d))) * h;
const popS = (t, t0, d = .2) => t < t0 ? 0 : Math.max(.001, backOut(k01(t, t0, d)));
const wob = (t, t0, a, w = 26, k = 9) => t < t0 ? 0 : a * Math.exp(-(t - t0) * k) * Math.sin((t - t0) * w);
function part(geo, mat, x = 0, y = 0, z = 0, parent = ROOT, shadow = false) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m;
}
function grp(x = 0, y = 0, z = 0, parent = ROOT) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }
const boxG = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cylG = (r1, r2, h, n = 8) => new THREE.CylinderGeometry(r1, r2, h, n);
const icoG = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);
const mtx = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz));
function merge(list) {      // fusion simple (non indexée) de géométries placées : [geo, matrice]
  const pos = [];
  for (const [geo, mx4] of list) {
    const g = (geo.index ? geo.toNonIndexed() : geo.clone()); if (mx4) g.applyMatrix4(mx4);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) pos.push(p.getX(i), p.getY(i), p.getZ(i));
  }
  const out = new THREE.BufferGeometry(); out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  out.computeVertexNormals(); return out;
}
// gammes (bruitages accordés : notes tirées au hasard, jamais deux fois la même de suite, jamais de mélodie)
const STONE_F = [98.0, 110.0, 130.81, 146.83, 164.81];
const WOOD_F = [146.83, 164.81, 196.0, 220.0, 246.94];
const CUP_F = [1046.5, 1174.66, 1318.51, 1567.98];
let _last = -1;
const pick = arr => { let i = Math.floor(R(0, arr.length - 1e-6)); if (i === _last) i = (i + 1) % arr.length; _last = i; return arr[i]; };

let MAT = null;
function buildMats() {
  MAT = {
    slab: [0xb3ab9c, 0xaaa395, 0xbbb2a2].map(c => M(c, { roughness: .95 })),
    wood: M(COL.wood, { roughness: .78 }), wood2: M(0x9b6838, { roughness: .8 }), wood3: M(0xb7834c, { roughness: .75 }),
    darkWood: M(COL.darkWood, { roughness: .85 }),
    stone: M(COL.millstone, { roughness: .95 }), groove: M(0x67625a, { roughness: 1 }), moss: M(COL.moss, { roughness: 1 }),
    moss2: M(0x4f5c31, { roughness: 1 }), lichen: M(0xa9a46a, { roughness: 1 }),
    bark: M(0x5a4030, { roughness: 1 }), cut: M(0xc9a16d, { roughness: .9 }), ring: M(0xa47a4c, { roughness: .9 }),
    iron: M(COL.iron, { roughness: .45, metalness: .35 }),
    wire: M(0x23221f, { roughness: .7 }),
    pine: M(COL.pine, { roughness: .9 }), pine2: M(0x26503a, { roughness: .9 }), bow: M(COL.red, { roughness: .45 }),
    gold: M(COL.tool, { roughness: .3, metalness: .7 }),
    logEnd: M(0xd8b07a, { roughness: .9 }), logBark: M(0x6a4a32, { roughness: 1 }), logBark2: M(0x7a573a, { roughness: 1 }),
    red: M(COL.red, { roughness: .3 }), white: M(0xf4f1ea, { roughness: .3 }), rimBlue: M(0x26324a, { roughness: .35 }),
    cream: M(0xf1ead8, { roughness: .35 }), cocoa: M(0x5b3321, { roughness: .35 }),
    dust: new THREE.MeshStandardMaterial({ color: 0x9a8c74, flatShading: true, roughness: 1, transparent: true, opacity: .55, depthWrite: false }),
  };
  // ampoules et lanterne : émissifs à 0 (m5 les allume ; m4 n'y touche plus jamais ensuite)
  const bulb = () => M(0xffe7b8, { emissive: COL.bulb, emissiveIntensity: 0, roughness: .25 });
  SH.sailBulbMats = Array.from({ length: 9 }, bulb);
  SH.fenceBulbMats = Array.from({ length: 24 }, bulb);
  SH.lanternMat = M(0xeae2cc, { emissive: COL.amber, emissiveIntensity: 0, roughness: .18 });
}

// ---------------------------------------------------------------- poussière (InstancedMesh partagé, bouffées courtes)
const PUFFS = [];   // { t0, x, y, z, n, s, sp }
let dustIM = null;
const DUST_LIFE = .6;
function puff(t0, x, y, z, n = 5, s = .07, sp = .25) { PUFFS.push({ t0, x, y, z, n, s, sp, id: PUFFS.length }); }
function buildDust() { dustIM = instanced(icoG(1, 0), MAT.dust, 160); dustIM.renderOrder = 2; dustIM.raycast = () => {}; ROOT.add(dustIM); }
function updDust(t) {
  let c = 0;
  for (const p of PUFFS) {
    const dt = t - p.t0; if (dt < 0 || dt > DUST_LIFE) continue;
    const k = dt / DUST_LIFE;
    for (let q = 0; q < p.n && c < 160; q++) {
      const a = (q + hr(p.id, q)) / p.n * TAU, el = .15 + .5 * hr(q, p.id, 3), rr = p.sp * (.6 + .6 * hr(p.id, q, 7)) * eOut(Math.min(1, k * 1.6));
      dummy.position.set(p.x + Math.cos(a) * rr, p.y + .02 + el * rr + .12 * k, p.z + Math.sin(a) * rr);
      dummy.rotation.set(q, a, k * 2); dummy.scale.setScalar(Math.max(.001, p.s * (.7 + .6 * hr(q, p.id, 9)) * Math.sin(Math.PI * Math.min(1, k * 1.15))));
      dummy.updateMatrix(); dustIM.setMatrixAt(c++, dummy.matrix);
    }
  }
  dustIM.count = c; if (c) dustIM.instanceMatrix.needsUpdate = true;
}

// ---------------------------------------------------------------- allée : 9 dalles irrégulières
const slabs = [];
function buildPath() {
  SH.pathSlabs = [];
  for (let i = 0; i < PATH.n; i++) {
    const z = PATH.z0 + (PATH.z1 - PATH.z0) * (i + .5) / PATH.n, w = R(.34, .4), d = R(.2, .23), nv = 8;
    const shp = new THREE.Shape();
    for (let k = 0; k < nv; k++) {
      const a = (k + R(-.18, .18)) / nv * TAU, f = R(.9, 1.05), x = Math.cos(a) * (w - .022) * f, y = Math.sin(a) * (d - .022) * f;
      k ? shp.lineTo(x, y) : shp.moveTo(x, y);
    }
    shp.closePath();
    const g = new THREE.ExtrudeGeometry(shp, { depth: .034, bevelEnabled: true, bevelThickness: .013, bevelSize: .02, bevelSegments: 1 });
    g.rotateX(-Math.PI / 2); g.translate(0, .006, 0); jit(g, .005);   // dessus à y ≈ .053
    const x = PATH.x + R(-.04, .04), ry = R(-.1, .1);
    const m = part(g, MAT.slab[i % 3], x, 0, z);
    m.rotation.y = ry;
    const tl = H.slab0 + i * H.slabDt;
    slabs.push({ m, x, z, w, d, ry, t0: tl - H.slabD * LAND, tl, rx: R(-.25, .25), rz: R(-.3, .3) });
    SH.pathSlabs.push(m);
    ev(tl, "dalle", { f: pick(STONE_F), v: R(.75, .95) });
    puff(tl, x, .03, z, 6, .06, .32);
  }
}
function updPath(t) {
  for (const s of slabs) {
    const m = s.m; m.visible = t >= s.t0;
    m.position.set(s.x, 0, s.z); m.rotation.set(0, s.ry, 0);
    if (!m.visible) continue;
    m.position.y = dropY(t, s.t0, H.slabD, H.slabH);
    const f = 1 - k01(t, s.t0, H.slabD * LAND);
    m.rotation.x = s.rx * f; m.rotation.z = s.rz * f + wob(t, s.tl, .03, 40, 14);
  }
}
// hauteur du sol (dalles) sous le point de contact de la meule
function slabLift(x, z) {
  let h = 0;
  for (const s of slabs) {
    const dx = x - s.x, dz = z - s.z; if (Math.abs(dx) > 1 || Math.abs(dz) > 1) continue;
    const c = Math.cos(s.ry), sn = Math.sin(s.ry), lx = c * dx - sn * dz, lz = sn * dx + c * dz;
    const u = Math.max(Math.abs(lx) - s.w, Math.abs(lz) - s.d);
    h = Math.max(h, .054 * (1 - sm(-.1, .1, u)));
  }
  return h;
}

// ---------------------------------------------------------------- clôture : 18 piquets, 2 lisses, ampoules
const posts = [], rails = [], fbulbs = [], fwires = [];
const FSTEP = 6, NPOST = 9;
function buildFence() {
  const fence = grp(); SH.fence = fence;
  const pg = merge([[boxG(.065, .74, .065), mtx(0, .25, 0)], [new THREE.ConeGeometry(.046, .075, 4).rotateY(Math.PI / 4), mtx(0, .657, 0)]]);
  for (let j = 0; j < NPOST; j++) for (const sd of [-1, 1]) {
    const th = sd * (FENCE.gate + FSTEP * j) * DEG;
    const m = part(jit(pg.clone(), .004), j % 2 ? MAT.wood : MAT.wood2, mx(FENCE.r, th), 0, mz(FENCE.r, th), fence, true);
    m.rotation.y = th + R(-.05, .05);
    const t0 = H.post0 + j * H.postDt;
    posts.push({ m, t0, x: m.position.x, z: m.position.z, ry: m.rotation.y, tilt: R(-.04, .04) });
    if (sd > 0) { ev(t0 + .08, "piquet", { f: pick(WOOD_F), v: R(.7, .9) }); }
    puff(t0 + .06, m.position.x, 0, m.position.z, 4, .05, .18);
  }
  const half = FSTEP / 2 * DEG, chord = 2 * FENCE.r * Math.sin(half);
  const rg = boxG(chord + .07, .055, .028);
  const wg = boxG(chord + .01, .008, .008);
  const bg = icoG(.033, 0);
  for (let lv = 0; lv < 2; lv++) for (let j = 0; j < NPOST - 1; j++) for (const sd of [-1, 1]) {
    const th = sd * (FENCE.gate + FSTEP * j + FSTEP / 2) * DEG, rr = FENCE.r * Math.cos(half) + .048, y = lv ? .47 : .2;
    const m = part(rg, lv ? MAT.wood3 : MAT.wood, mx(rr, th), y, mz(rr, th), fence, true);
    m.rotation.y = th;
    rails.push({ m, y, t0: H.rail[lv] + j * H.railDt, ry: th });
    if (lv === 1) {
      // fil + 3 ampoules par tronçon, devant la lisse du haut ; indice = rang depuis le portail
      const rw = rr + .03, wm = part(wg, MAT.wire, mx(rw, th), y + .036, mz(rw, th), fence); wm.rotation.y = th;
      fwires.push({ m: wm, t0: H.fb0 + j * 3 * H.fbDt });
      const a0 = sd * (FENCE.gate + FSTEP * j) * DEG, a1 = sd * (FENCE.gate + FSTEP * (j + 1)) * DEG;
      for (let q = 0; q < 3; q++) {
        const f = (q + .5) / 3, idx = j * 3 + q, rb = FENCE.r * Math.cos(half) + .075;
        const px = lerp(mx(FENCE.r, a0), mx(FENCE.r, a1), f), pz = lerp(mz(FENCE.r, a0), mz(FENCE.r, a1), f);
        const out = V(px - MILL.x, 0, pz - MILL.z).normalize();
        const sag = .012 * Math.sin(Math.PI * f);
        const rp = Math.hypot(px - MILL.x, pz - MILL.z) + .095;
        const b = part(bg, SH.fenceBulbMats[idx], MILL.x + out.x * rp, y + .005 - sag, MILL.z + out.z * rp, fence);
        b.scale.y = 1.25;
        fbulbs.push({ m: b, t0: H.fb0 + idx * H.fbDt });
      }
    }
  }
  ev(H.rail[0] + .1, "lisse", { v: .9 }); ev(H.rail[1] + .1, "lisse", { v: 1 });
  ev(H.fb0, "guirlande_pose", { n: 48, d: .4 });
}
function updFence(t) {
  for (const p of posts) {
    const m = p.m; m.visible = t >= p.t0;
    m.position.set(p.x, 0, p.z); m.rotation.set(0, p.ry, 0);
    if (!m.visible) continue;
    const k = k01(t, p.t0, H.postD);
    m.position.y = -.78 * (1 - backOut(k));
    m.rotation.z = p.tilt * (1 - eOut(k)) * 3 + wob(t, p.t0 + H.postD * .6, .02, 40, 12);
  }
  for (const r of rails) {
    const m = r.m; m.visible = t >= r.t0;
    m.position.y = r.y; m.rotation.set(0, r.ry, 0);
    if (!m.visible) continue;
    m.position.y = r.y + dropY(t, r.t0, H.railD, .45);
  }
  for (const w of fwires) { w.m.visible = t >= w.t0; w.m.scale.x = Math.max(.001, eOut(k01(t, w.t0, .1))); }
  for (const b of fbulbs) { b.m.visible = t >= b.t0; if (b.m.visible) { const s = popS(t, b.t0, H.fbD); b.m.scale.set(s, s * 1.25, s); } }
}

// ---------------------------------------------------------------- la vieille meule (présente dès 0) et sa souche
const MS = { r: STONE.r, th: STONE.th, lam: 24 * DEG, b1: 13 * DEG, a0: 11 * DEG, rho: .25, top: .45 };
let meule = null, stump = null;
function buildMillstone() {
  const r = MS.r, th = MS.th, bev = .02;
  const shp = new THREE.Shape(); shp.absarc(0, 0, r - bev, 0, TAU, false);
  const hs = .075, hole = new THREE.Path();
  hole.moveTo(-hs, -hs); hole.lineTo(-hs, hs); hole.lineTo(hs, hs); hole.lineTo(hs, -hs); hole.lineTo(-hs, -hs);
  shp.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(shp, { depth: th - .03, bevelEnabled: true, bevelThickness: .015, bevelSize: bev, bevelSegments: 1, curveSegments: 22 });
  g.translate(0, 0, -(th - .03) / 2); jit(g, .007);
  const m = part(g, MAT.stone, 0, 0, 0, ROOT, true);
  m.name = "meule";
  // sillons rayonnants sur la face avant (+z) : 8 « harpes » de 3 sillons parallèles
  const gl = [];
  for (let s = 0; s < 8; s++) {
    const a = s / 8 * TAU, ux = Math.cos(a + .32), uy = Math.sin(a + .32), vx = -uy, vy = ux;
    for (let q = 0; q < 3; q++) {
      const off = -.06 + q * .06, L = .36 - q * .07, c0 = .14 + L / 2;
      const cx = ux * c0 + vx * off, cy = uy * c0 + vy * off;
      if (Math.hypot(cx + ux * L / 2, cy + uy * L / 2) > r - .04) continue;
      gl.push([boxG(L, .024, .008), mtx(cx, cy, th / 2 + .001, 0, 0, Math.atan2(uy, ux))]);
    }
  }
  part(merge(gl), MAT.groove, 0, 0, 0, m);
  // anneau usé autour de l'œillard
  part(new THREE.RingGeometry(.11, .15, 4, 1).rotateZ(Math.PI / 4), MAT.groove, 0, 0, th / 2 + .003, m);
  // mousse sur le haut (tranche et face) et quelques taches de lichen
  const ml = [], m2 = [], li = [];
  for (let i = 0; i < 22; i++) {
    const a = (90 + R(-62, 62)) * DEG, onRim = i % 3 !== 0, s = R(.045, .085);
    if (onRim) ml.push([icoG(1, 0), mtx(Math.cos(a) * (r - .005), Math.sin(a) * (r - .005), R(-.07, .07), R(0, 3), R(0, 3), R(0, 3), s, s * .55, s)]);
    else (i % 2 ? m2 : ml).push([icoG(1, 0), mtx(Math.cos(a) * R(.36, .5), Math.sin(a) * R(.36, .5), (i % 4 ? 1 : -1) * (th / 2 + .004), 0, 0, R(0, 3), s, s * .8, s * .32)]);
  }
  for (let i = 0; i < 7; i++) { const a = R(0, TAU), rr = R(.2, .48), s = R(.03, .05); li.push([icoG(1, 0), mtx(Math.cos(a) * rr, Math.sin(a) * rr, (i % 2 ? 1 : -1) * (th / 2 + .003), 0, 0, R(0, 3), s, s, s * .25)]); }
  part(merge(ml), MAT.moss, 0, 0, 0, m); part(merge(m2), MAT.moss2, 0, 0, 0, m); part(merge(li), MAT.lichen, 0, 0, 0, m);
  SH.millstone = m;

  // trajectoire : arête au sol G0 (appuyée contre la tour), courbe de Bézier jusqu'à E, à côté de la souche
  const th0 = Math.atan2(STONE0.x - MILL.x, STONE0.z - MILL.z);
  const topY = 2 * r * Math.cos(MS.lam), rhoG = towerR(topY) + .035 + 2 * r * Math.sin(MS.lam);
  const G0 = V(mx(rhoG, th0), 0, mz(rhoG, th0));
  const h0 = V(Math.cos(th0), 0, -Math.sin(th0));            // tangente à la tour : la meule regarde dehors (ry = θ)
  const psi1 = 15 * DEG, h1 = V(Math.cos(psi1), 0, Math.sin(psi1));
  const n1 = V(-h1.z, 0, h1.x);                               // normale de la face avant à la fin (vers la caméra)
  const S = V(TABLE.x, 0, TABLE.z), E = S.clone().addScaledVector(n1, .5);
  const P1 = G0.clone().addScaledVector(h0, 1.35), P2 = E.clone().addScaledVector(h1, -1.35);
  const N = 240, pts = [], cum = [0];
  for (let i = 0; i <= N; i++) {
    const u = i / N, a = (1 - u) ** 3, b = 3 * u * (1 - u) ** 2, c = 3 * u * u * (1 - u), d = u ** 3;
    pts.push(V(a * G0.x + b * P1.x + c * P2.x + d * E.x, 0, a * G0.z + b * P1.z + c * P2.z + d * E.z));
    if (i) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1]));
  }
  meule = { m, G0, h0, h1, n1, S, E, pts, cum, L: cum[N] };
  // souche
  const sg = grp(TABLE.x, 0, TABLE.z); SH.stump = sg;
  part(jit(cylG(MS.rho, MS.rho + .05, MS.top + .1, 9), .012), MAT.bark, 0, (MS.top - .1) / 2, 0, sg, true);
  part(cylG(MS.rho - .02, MS.rho - .02, .01, 9), MAT.cut, 0, MS.top + .001, 0, sg);
  part(new THREE.RingGeometry(.09, .11, 9).rotateX(-Math.PI / 2), MAT.ring, 0, MS.top + .012, 0, sg);
  for (const a0 of [20, 200, 290, 340]) {   // racines : aucune du côté où la meule finit de rouler (vers la caméra)
    const a = a0 * DEG + R(-.15, .15), rt = part(new THREE.ConeGeometry(.07, .3, 5), MAT.bark, Math.cos(a) * .26, .03, Math.sin(a) * .26, sg);
    rt.rotation.order = "YXZ"; rt.rotation.set(0, -a, -(Math.PI / 2 + .3));
  }
  stump = { g: sg };
  ev(H.roll0 - .03, "meule", { d: +(H.roll1 - H.roll0 + .1).toFixed(2), v: 1 });
  puff(H.tip + .04, meule.E.x, 0, meule.E.z, 5, .06, .3);
  puff(H.redress + .12, G0.x, 0, G0.z, 5, .06, .28);
  for (let sk = .45; sk < meule.L - .2; sk += .5) {
    let lo = H.roll0, hi = H.roll1;
    for (let it = 0; it < 30; it++) { const mid = (lo + hi) / 2; if (rollS(mid) < sk) lo = mid; else hi = mid; }
    const p = pathAt(sk); puff(lo, p.x, 0, p.z, 4, .05, .2);
  }
  ev(H.stump + .06, "piquet", { f: 98.0, v: .8 });
  puff(H.stump + .04, TABLE.x, 0, TABLE.z, 8, .09, .42);
  ev(H.flat, "meule_pose", { d: H.wob, v: 1 });
  puff(H.flat, TABLE.x, .45, TABLE.z, 7, .06, .5);
}
// position et tangente à l'abscisse curviligne s
const _P = V(0, 0, 0), _T = V(0, 0, 0);
function pathAt(s) {
  const { pts, cum, L } = meule; s = clamp(s, 0, L);
  let lo = 0, hi = cum.length - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (cum[mid] <= s) lo = mid; else hi = mid; }
  const f = (s - cum[lo]) / Math.max(1e-6, cum[hi] - cum[lo]);
  _P.copy(pts[lo]).lerp(pts[hi], f); _T.copy(pts[hi]).sub(pts[lo]).normalize();
  return _P;
}
// orientation : cap h (horizontal), inclinaison β (le haut part vers −n), rotation propre φ autour de l'axe du disque
const _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _qc = new THREE.Quaternion(), _hv = V(0, 0, 0), _ax = V(0, 0, 0);
function diskQuat(out, hx, hz, beta, phi) {
  _qa.setFromAxisAngle(_hv.set(hx, 0, hz), -beta);
  _qb.setFromAxisAngle(UP, Math.atan2(-hz, hx));
  _qc.setFromAxisAngle(ZAX, phi);
  return out.copy(_qa).multiply(_qb).multiply(_qc);
}
// centre du disque posé sur son arête G : c = G + r·up' + (e/2)·n'
function diskCenter(out, G, hx, hz, beta) {
  const nx = -hz, nz = hx, cb = Math.cos(beta), sb = Math.sin(beta), r = MS.r, e = MS.th / 2;
  return out.set(G.x + r * (-nx * sb) + e * nx * cb, G.y + r * cb + e * sb, G.z + r * (-nz * sb) + e * nz * cb);
}
const _G = V(0, 0, 0), _c = V(0, 0, 0), _c2 = V(0, 0, 0), _q = new THREE.Quaternion(), _qf = new THREE.Quaternion();
const rollS = t => { const u = k01(t, H.roll0, H.roll1 - H.roll0); return meule.L * (1 - (1 - u) ** 3 * (1 + 3 * u)); };
function wobCenter(out, alpha, dx, dz) {
  const e = MS.th / 2;
  return out.set(meule.S.x + e * Math.sin(alpha) * dx, MS.top + MS.rho * Math.tan(alpha) + e * Math.cos(alpha), meule.S.z + e * Math.sin(alpha) * dz);
}
function updMillstone(t) {
  const M0 = meule, m = M0.m, r = MS.r;
  const phiEnd = -M0.L / r;
  if (t < H.tip) {
    // se redresse, roule (angle = distance / rayon), s'incline en ralentissant
    const s = rollS(t);
    let hx, hz;
    if (t <= H.roll0) { _G.copy(M0.G0); hx = M0.h0.x; hz = M0.h0.z; }
    else { _G.copy(pathAt(s)); hx = _T.x; hz = _T.z; }
    _G.y = t > H.roll0 ? slabLift(_G.x, _G.z) : 0;
    const beta = MS.lam * (1 - eInOut(k01(t, H.redress, H.redressD))) + MS.b1 * sm(38.62, H.tip, t) ** 2;
    diskQuat(_q, hx, hz, beta, -s / r);
    diskCenter(_c, _G, hx, hz, beta);
    m.quaternion.copy(_q); m.position.copy(_c);
  } else if (t < H.flat) {
    // bascule sur la souche : l'inclinaison accélère, le centre passe au-dessus de la souche
    const u = k01(t, H.tip, H.flat - H.tip), h = M0.h1, beta = MS.b1 + (90 * DEG - MS.a0 - MS.b1) * u * u;
    diskQuat(_q, h.x, h.z, beta, phiEnd);
    _G.copy(M0.E); diskCenter(_c, _G, h.x, h.z, MS.b1);
    wobCenter(_c2, MS.a0, M0.n1.x, M0.n1.z);
    _c.lerp(_c2, u * u); _c.y += .1 * Math.sin(Math.PI * u);
    m.quaternion.copy(_q); m.position.copy(_c);
  } else {
    // pièce qui se couche : inclinaison qui décroît, précession qui accélère ; puis à plat (la table)
    const x = k01(t, H.flat, H.wob), alpha = MS.a0 * (1 - x) ** 1.6;
    const w0 = Math.atan2(M0.n1.z, M0.n1.x), w = w0 + TAU * (1.2 * x + 1.8 * x * x);
    const dx = Math.cos(w), dz = Math.sin(w);
    diskQuat(_qf, M0.h1.x, M0.h1.z, 90 * DEG, phiEnd);
    _qb.setFromAxisAngle(UP, .25 * eOut(x));
    _qa.setFromAxisAngle(_ax.set(dz, 0, -dx), alpha);
    m.quaternion.copy(_qa).multiply(_qb).multiply(_qf);
    wobCenter(_c, alpha, dx, dz);
    m.position.copy(_c);
  }
  // souche : sort du sol juste avant l'arrivée de la meule
  const g = stump.g; g.visible = t >= H.stump;
  g.position.set(TABLE.x, 0, TABLE.z); g.scale.set(1, 1, 1);
  if (g.visible) { const k = k01(t, H.stump, H.stumpD); g.position.y = -.62 * (1 - backOut(k)); }
}

// ---------------------------------------------------------------- banc (derrière la table, assise tournée vers +z)
let bench = null;
function buildBench() {
  const g = grp(BENCH.x, 0, BENCH.z); g.rotation.y = BENCH.ry; SH.bench = g;
  const parts = [];
  for (const sx of [-.54, .54]) {
    const f = grp(sx, 0, 0, g);
    part(jit(boxG(.06, .43, .06), .003), MAT.darkWood, 0, .215, .13, f, true);
    const back = part(jit(boxG(.06, .9, .06), .003), MAT.darkWood, 0, .45, -.15, f, true); back.rotation.x = -.08;
    part(boxG(.05, .05, .34), MAT.darkWood, 0, .14, -.01, f, true);
    part(boxG(.05, .05, .34), MAT.darkWood, 0, .38, -.01, f, true);
    parts.push({ o: f, t: H.bench[parts.length], h: 1.0 });
  }
  const seat = grp(0, 0, 0, g);
  for (const z of [-.12, 0, .12]) part(jit(boxG(1.34, .035, .105), .003), z ? MAT.wood : MAT.wood3, R(-.01, .01), .422, z, seat, true);
  parts.push({ o: seat, t: H.bench[2], h: 1.1 });
  const back = grp(0, 0, 0, g);
  for (const y of [.62, .77]) { const p = part(jit(boxG(1.34, .09, .03), .003), y > .7 ? MAT.wood3 : MAT.wood, 0, y, -.19 - (y - .45) * .08, back, true); p.rotation.x = -.08; }
  parts.push({ o: back, t: H.bench[3], h: 1.2 });
  bench = { g, parts };
  parts.forEach((p, i) => { p.y0 = p.o.position.y; if (i !== 1) ev(p.t + H.benchD * LAND, "banc", { v: p.o === seat ? 1 : .85 }); });
  puff(H.bench[2] + H.benchD * LAND, BENCH.x, .02, BENCH.z + .1, 6, .07, .5);
}
function updBench(t) {
  for (const p of bench.parts) {
    p.o.visible = t >= p.t; p.o.position.y = p.y0; p.o.rotation.z = 0;
    if (!p.o.visible) continue;
    p.o.position.y = p.y0 + dropY(t, p.t, H.benchD, p.h);
    p.o.rotation.z = (1 - k01(t, p.t, H.benchD * LAND)) * .12 + wob(t, p.t + H.benchD * LAND, .025, 36, 10);
  }
}

// ---------------------------------------------------------------- tas de bûches contre la tour, à gauche
let wood = null;
function buildWood() {
  const thw = Math.atan2(WOOD.x - MILL.x, WOOD.z - MILL.z), rad = Math.hypot(WOOD.x - MILL.x, WOOD.z - MILL.z) - .22;
  const g = grp(mx(rad, thw), 0, mz(rad, thw)); g.rotation.y = thw; SH.woodpile = g;
  // repère local : +z = vers l'extérieur (loin de la tour), x = tangente ; les bûches suivent la tangente (bouts vers la caméra)
  const rows = [5, 4, 5, 4, 3], lr = .075, logs = [];
  const bodyG = cylG(lr, lr, .52, 7).rotateZ(Math.PI / 2), endG = cylG(lr * .82, lr * .82, .53, 7).rotateZ(Math.PI / 2);
  rows.forEach((n, j) => {
    for (let i = 0; i < n; i++) {
      const zz = (i - (n - 1) / 2) * lr * 2.05 + (j === 4 ? R(-.04, .04) : 0), y = lr + j * lr * 1.75;
      const lg = grp(R(-.04, .04), y, zz + .02, g);
      part(jit(bodyG.clone(), .006), (i + j) % 2 ? MAT.logBark : MAT.logBark2, 0, 0, 0, lg, true);
      part(endG, MAT.logEnd, 0, 0, 0, lg);
      lg.rotation.x = R(0, 1); lg.rotation.y = R(-.06, .06);
      logs.push({ o: lg, y, z: lg.position.z, rx: lg.rotation.x, ry: lg.rotation.y });
    }
  });
  logs.forEach((l, i) => { l.t0 = H.log0 + i * H.logDt; l.spin = R(2, 4) * (i % 2 ? 1 : -1); if (i % 3 === 0) ev(l.t0 + H.logD * LAND, "buches", { v: R(.7, .9) }); });
  g.userData.top = V(g.position.x, lr + (rows.length - 1) * lr * 1.75 + lr, g.position.z);
  wood = { g, logs };
}
function updWood(t) {
  for (const l of wood.logs) {
    const o = l.o; o.visible = t >= l.t0; o.position.y = l.y; o.position.z = l.z; o.rotation.set(l.rx, l.ry, 0);
    if (!o.visible) continue;
    const kf = 1 - eOut(k01(t, l.t0, H.logD * LAND));   // arrive en arc depuis l'extérieur (gauche de l'image), en tournoyant
    o.position.y = l.y + dropY(t, l.t0, H.logD, 2.6);
    o.position.z = l.z + kf * 1.1;
    o.rotation.x = l.rx + kf * l.spin;
  }
}

// ---------------------------------------------------------------- couronne de sapin sur la porte
let wreath = null;
function buildWreath() {
  const nail = towerPoint(0, 1.38, .17), n = towerNormal(0);
  const g = grp(nail.x, nail.y, nail.z); g.lookAt(nail.clone().add(n)); SH.wreath = g;
  const sw = grp(0, 0, 0, g);   // pivot du balancement : le clou
  const RW = .18, cy = -RW - .02, A = [], B = [];
  A.push([new THREE.TorusGeometry(RW, .045, 5, 14), mtx(0, cy, .03)]);
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * TAU, rr = RW + R(-.03, .03), s = R(.8, 1.15);
    (i % 2 ? A : B).push([new THREE.ConeGeometry(.032, .12, 4), mtx(Math.cos(a) * rr, cy + Math.sin(a) * rr, .05 + R(-.01, .02), 0, 0, a + (i % 2 ? .5 : -.4) * 1.2, s, s, s)]);
  }
  part(merge(A), MAT.pine, 0, 0, 0, sw); part(merge(B), MAT.pine2, 0, 0, 0, sw);
  const bow = merge([
    [new THREE.TorusGeometry(.045, .016, 4, 8), mtx(-.05, cy - RW + .01, .09, 0, 0, 0, 1, .7, 1)],
    [new THREE.TorusGeometry(.045, .016, 4, 8), mtx(.05, cy - RW + .01, .09, 0, 0, 0, 1, .7, 1)],
    [boxG(.04, .045, .03), mtx(0, cy - RW + .01, .1)],
    [boxG(.03, .12, .008), mtx(-.03, cy - RW - .07, .09, 0, 0, -.25)], [boxG(.03, .12, .008), mtx(.03, cy - RW - .07, .09, 0, 0, .25)],
    [boxG(.012, .04, .006), mtx(0, -.012, .006)],   // ruban jusqu'au clou
  ]);
  part(bow, MAT.bow, 0, 0, 0, sw);
  const ber = []; for (let i = 0; i < 5; i++) { const a = (60 + i * 30) * DEG; ber.push([icoG(.016, 0), mtx(Math.cos(a) * (RW + .03), cy + Math.sin(a) * (RW + .03), .085)]); }
  part(merge(ber), MAT.bow, 0, 0, 0, sw);
  part(icoG(.022, 0), MAT.gold, 0, cy - RW - .03, .1, sw);   // grelot
  wreath = { g, sw, p: nail.clone(), q: g.quaternion.clone() };
  ev(H.wreath, "couronne");
}
function updWreath(t) {
  const W0 = wreath, g = W0.g, t0 = H.wreath - H.wreathD;
  g.visible = t >= t0; g.position.copy(W0.p); g.quaternion.copy(W0.q); W0.sw.rotation.set(0, 0, 0); W0.sw.scale.setScalar(1);
  if (!g.visible) return;
  const k = k01(t, t0, H.wreathD), e = eOut(k);
  g.position.x += (1 - e) * .9; g.position.y += (1 - e) * 1.1 + Math.sin(Math.PI * k) * .15; g.position.z += (1 - e) * 1.2;
  W0.sw.rotation.z = (1 - e) * 1.6 + wob(t, H.wreath, .22, 11, 3.2) * (1 - sm(44.6, 44.94, t));
  W0.sw.scale.setScalar(Math.max(.001, .55 + .45 * e));
}

// ---------------------------------------------------------------- lanterne en fer noir sur son poteau (éteinte)
let lantern = null;
function buildLantern() {
  const g = grp(LANTERN.x, 0, LANTERN.z); g.rotation.y = -.25; SH.lantern = g;
  const post = grp(0, 0, 0, g);
  part(boxG(.055, LANTERN.y + .12, .055), MAT.iron, 0, (LANTERN.y - .12) / 2, 0, post, true);
  part(boxG(.12, .03, .12), MAT.iron, 0, LANTERN.y - .015, 0, post);
  part(new THREE.ConeGeometry(.06, .1, 4).rotateY(Math.PI / 4), MAT.iron, 0, .05, 0, post);
  const lt = grp(0, LANTERN.y, 0, g);
  const s = .155, h = .22;
  part(boxG(s + .04, .025, s + .04), MAT.iron, 0, .0125, 0, lt, true);
  part(boxG(s, h, s), SH.lanternMat, 0, .025 + h / 2, 0, lt);
  const fr = [];
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) fr.push([boxG(.018, h + .01, .018), mtx(x * s / 2, .025 + h / 2, z * s / 2)]);
  for (const a of [0, 1, 2, 3]) { const ry = a * Math.PI / 2; fr.push([boxG(.008, h, .008), mtx(Math.sin(ry) * (s / 2 + .002), .025 + h / 2, Math.cos(ry) * (s / 2 + .002))]); fr.push([boxG(s, .01, .008), mtx(Math.sin(ry) * (s / 2 + .002), .025 + h * .62, Math.cos(ry) * (s / 2 + .002), 0, ry)]); }
  fr.push([new THREE.ConeGeometry(.15, .1, 4).rotateY(Math.PI / 4), mtx(0, .025 + h + .05, 0)]);
  fr.push([boxG(s + .03, .02, s + .03), mtx(0, .025 + h + .005, 0)]);
  fr.push([new THREE.TorusGeometry(.03, .008, 4, 8), mtx(0, .025 + h + .13, 0)]);
  part(merge(fr), MAT.iron, 0, 0, 0, lt, true);
  lantern = { g, post, lt };
  ev(H.lantern, "lanterne");
  puff(H.post + .1, LANTERN.x, 0, LANTERN.z, 4, .05, .2);
}
function updLantern(t) {
  const L = lantern;
  L.g.visible = t >= H.post;
  L.post.scale.set(1, 1, 1); L.post.position.y = 0; L.lt.position.y = LANTERN.y; L.lt.rotation.set(0, 0, 0);
  if (!L.g.visible) return;
  L.post.position.y = -(LANTERN.y + .1) * (1 - backOut(k01(t, H.post, H.postL)));
  const t0 = H.lantern - H.lanternD * LAND;
  L.lt.visible = t >= t0;
  if (!L.lt.visible) return;
  L.lt.position.y = LANTERN.y + dropY(t, t0, H.lanternD, 1.3);
  L.lt.rotation.z = (1 - k01(t, t0, H.lanternD * LAND)) * .3 + wob(t, H.lantern, .05, 30, 8) * (1 - sm(44.8, 44.94, t));   // balancement nul dès 44.94, rebond fini à 44.955 (m5 mesure la lanterne à sa 1re image ≥ 44.98)
  L.lt.rotation.y = (1 - eOut(k01(t, t0, H.lanternD))) * 1.2;
}

// ---------------------------------------------------------------- deux tasses émaillées et leur vapeur
let mugs = null; const steam = [];
const MUGS = [[-.21, .13, .7, "red"], [.13, .23, 2.5, "white"]];
function buildMugs() {
  const g = grp(TABLE.x, TABLE.y + .002, TABLE.z); SH.mugs = g;
  const list = MUGS.map(([x, z, ry, kind], i) => {
    const m = grp(x, 0, z, g); m.rotation.y = ry; const sc = 1.3; m.scale.setScalar(sc);
    const body = kind === "red" ? MAT.red : MAT.white, rim = kind === "red" ? MAT.cream : MAT.rimBlue;
    part(merge([[cylG(.044, .039, .088, 12), mtx(0, .044, 0)], [new THREE.TorusGeometry(.026, .008, 4, 8, Math.PI), mtx(.044, .046, 0, 0, 0, -Math.PI / 2)]]), body, 0, 0, 0, m, true);
    part(new THREE.TorusGeometry(.0425, .0045, 4, 14).rotateX(Math.PI / 2), rim, 0, .088, 0, m);
    part(cylG(.039, .039, .004, 12), MAT.cocoa, 0, .08, 0, m);
    const tl = H.mugs[i];
    ev(tl, "tasse", { f: pick(CUP_F), v: .8 });
    for (let j = 0; j < 4; j++) {
      const mat = new THREE.SpriteMaterial({ map: softTex(), color: 0xffffff, transparent: true, opacity: 0, depthWrite: false });
      const sp = new THREE.Sprite(mat); sp.renderOrder = 2; sp.visible = false; sp.raycast = () => {}; ROOT.add(sp);
      steam.push({ sp, mat, x: TABLE.x + x, y: TABLE.y + .125, z: TABLE.z + z, c: i, j, t0: tl + .04 });
    }
    return { m, t0: tl - H.mugD * LAND, x, z, ry };
  });
  mugs = { g, list };
}
const _sc = C(0xffffff), _night = C(0x6e655a);
function updMugs(t) {
  for (const u of mugs.list) {
    const m = u.m; m.visible = t >= u.t0; m.position.set(u.x, 0, u.z); m.rotation.set(0, u.ry, 0);
    if (!m.visible) continue;
    m.position.y = dropY(t, u.t0, H.mugD, .45);   // chute verticale seulement : l'emprise x/z des tasses ne dépend pas de t (m5 la mesure)
  }
  _sc.set(0xffffff).lerp(_night, nightK(t));
  for (const s of steam) {
    s.sp.visible = t >= s.t0;
    if (!s.sp.visible) continue;
    const ph = ((t - s.t0) * .45 + s.j / 4 + s.c * .13) % 1, fade = Math.min(1, (t - s.t0) / .3);
    s.sp.position.set(s.x + .03 * Math.sin(t * 1.6 + s.j * 2 + s.c) + ph * .04, s.y + ph * .36, s.z + .02 * Math.cos(t * 1.2 + s.j));
    s.sp.scale.set(.03 + ph * .08, .055 + ph * .15, 1);
    s.mat.opacity = .36 * (1 - .3 * nightK(t)) * Math.sin(Math.PI * ph) * fade; s.mat.color.copy(_sc);
  }
}

// ---------------------------------------------------------------- ampoules des ailes (enfants de SH.sailArms[k], posées au link)
const sbulbs = [], swires = [];
function linkSailBulbs() {
  const arms = SH.sailArms; if (!arms || !arms.length) return;
  const info = SH.sailInfo || {};
  const sz = (info.stockZ ?? .045) + .03, pz = (info.sparZ ?? .025) + .042, px = info.sparX ?? SAIL.w;
  const n = SH.sailBulbMats.length, r0 = .62, r1 = Math.min(2.95, (info.tip ?? SAIL.r1) - .08);
  const bg = icoG(.045, 0), wl = r1 - r0 + .12, wg = boxG(.016, wl, .012).translate(0, wl / 2, 0);
  arms.forEach((arm, k) => {
    const t0 = H.sb0 + k * H.sbArm;
    for (const [x, z] of [[0, sz], [px, pz]]) {
      const w = part(wg, MAT.wire, x, r0 - .06, z - .02, arm); swires.push({ m: w, t0, d: (n - 1) * H.sbDt + .05 });
      for (let i = 0; i < n; i++) {
        const b = part(bg, SH.sailBulbMats[i], x, lerp(r0, r1, i / (n - 1)), z, arm);
        sbulbs.push({ m: b, t0: t0 + i * H.sbDt });
      }
    }
  });
}
function updSailBulbs(t) {
  for (const b of sbulbs) { b.m.visible = t >= b.t0; if (b.m.visible) b.m.scale.setScalar(popS(t, b.t0, H.sbD)); }
  for (const w of swires) { w.m.visible = t >= w.t0; if (w.m.visible) w.m.scale.y = Math.max(.001, k01(t, w.t0, w.d)); }
}

// ===========================================================================================================
export function build() {
  setSeed(646);
  scene.add(ROOT); ROOT.name = "m4_jardin";
  buildMats(); buildDust();
  buildPath(); buildFence(); buildMillstone(); buildBench(); buildWood(); buildWreath(); buildLantern(); buildMugs();
  // ampoules des ailes : accrochées au link (SH.sailArms de m3), sons déclarés ici (9 ampoules × 2 rangées par aile)
  for (let k = 0; k < 4; k++) ev(H.sb0 + k * H.sbArm, "guirlande_pose", { n: 18, d: +(8 * H.sbDt + .1).toFixed(2) });
  // pose finale visible au link (m5 peut y lancer des rayons pour sa neige) ; update(t) repose tout à chaque image
  updAll(62.5);
  ROOT.updateMatrixWorld(true);
}
export function link() {
  try { linkSailBulbs(); } catch (e) { console.error("[m4] ampoules des ailes : " + e.message); }
}
function updAll(t) {
  updMillstone(t);
  updPath(t); updFence(t); updBench(t); updWood(t); updWreath(t); updLantern(t); updMugs(t); updSailBulbs(t);
  if (t > 34.9 && t < 47) updDust(t); else if (dustIM.count) dustIM.count = 0;
}
export function update(t) { updAll(t); }
