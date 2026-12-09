// ===========================================================================================================
// Module m5_nuit — épisode 4 « UNE SERRE ABANDONNÉE → JARDIN D'HIVER », fenêtre 45 → 62.5 s.
// Plans (scene4.js) : S12 (45.4 → 55, lente poussée vers la serre), S13 (55 → 62.5, recul vers le cadre de boucle).
//
//   45.0 → fin   neige qui tombe : InstancedMesh d'icosaèdres (0 → 120 à 47, 260 à 50, 420 à 54), chute en boucle et
//                balancement en formules fermées ; jamais DANS la serre (les flocons au-dessus se posent sur le toit) ;
//                teinte par flocon (or, rose, bleu nuit) réchauffée près de la serre allumée et de la lanterne.
//   45.5 → 49    la neige tient : coussins sur les traverses, sablières, pannes, chevrons, faîtage, lisse haute de la crête
//                (SH.crest), coin de neige au bas de chaque vitre du toit, couvertine du muret (moitié extérieure),
//                rochers du bord, sapins (3 étages), touffes d'herbe, pas japonais, toit de la lanterne. Pousse décalée.
//   47.0 → 48.6  stalactites sous les sablières R et F
//   47.6         le poêle s'allume (allumette, flamme qui monte, puis feu qui danse) : SH.stoveGlowMat + PointLight orange
//   48.0 → fin   fumée du tuyau (PIPE_TOP) ; 49.5 → fin vapeur de la théière (SH.teapotSpout)
//   49.4 → 51.5  les étoiles apparaissent (Points additifs qui scintillent)
//   50.6         interrupteur ; 50.65 → 51.35 chenillard des guirlandes (ordre de SH.bulbMats : la porte, puis le faîtage
//                de l'avant vers le fond), éclat à l'allumage + halo additif par ampoule
//   50.85 → 51.5 lumière chaude intérieure (2 PointLight) ; verre (SH.paneMat) légèrement émissif ; halo doux + flaque de
//                lumière chaude sur la neige autour de la serre et devant la porte
//   51.4         lanterne du piquet (SH.lanternMat + PointLight + flaque) et vitrage de la porte (SH.doorGlassMat)
//   55 → 62.5    tout reste allumé, la neige continue. Aucun fondu.
//
// Lumières : 4 PointLight (poêle, intérieur avant, intérieur fond, lanterne), créées au build à intensité 0, sans ombre.
// Registre lu dans link() (toujours avec garde) : SH.crest, SH.paneMat, SH.bulbMats, SH.lanternMat, SH.doorGlassMat,
// SH.stoveGlowMat, SH.teapotSpout, SH.rimRocks, SH.pines. Tout est fonction pure de t (hasard : R() au build, hr()).
// ===========================================================================================================
import { THREE, scene, M, ev, clamp, lerp, sm, lin, eOut, hr, R, setSeed, V, C, colAt } from "../core.js";
import {
  SH, COL, GH, BARS, PANES, STONES, LANTERN_POST, PIPE_TOP, STOVE, TABLE, PINE_CONES, ISL, DEG,
  nightK, pointLight, softTex, placeOnPane, roofY,
} from "./layout.js";

const TAU = Math.PI * 2;
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _c = new THREE.Color(), _v = new THREE.Vector3();

// ---------------------------------------------------------------- horaires (s)
const TT = {
  t0: 45.0, snow0: 45.0, cap0: 45.5, cap1: 49.0, neige: 46.0,
  stove: 47.6, fire: 47.8, smoke: 48.0, steam: 49.5,
  sw: 50.6, chase0: 50.65, chase1: 51.35, in0: 50.85, in1: 51.5, lantern: 51.4, hum: 50.7,
};
const END = 62.5;

// ---------------------------------------------------------------- petites aides
const bump = (a, b, t) => { const k = (t - a) / (b - a); return k <= 0 || k >= 1 ? 0 : Math.sin(Math.PI * k); };
const fire = (t, i = 0) => 1 + .07 * Math.sin(7.3 * t + i) + .05 * Math.sin(13.1 * t + 2.1 * i) + .035 * Math.sin(21.7 * t + 1 + i) + .03 * (hr(Math.floor(t * 15), i, 3.3) - .5);
const ROOT = new THREE.Group();
function part(geo, mat, parent = ROOT) {
  const m = new THREE.Mesh(geo, mat); m.castShadow = false; m.receiveShadow = false; parent.add(m); return m;
}
const mats = x => (Array.isArray(x) ? x : x ? [x] : []).filter(m => m && "emissiveIntensity" in m);

// ===========================================================================================================
// NEIGE QUI TIENT
let snowMat = null;
const CAPS = [];            // { m, k0, d, sx0, base: Vector3 } : mesh qui pousse (scale.y = k) depuis sa base
// coussin de neige le long de z local (bas à y = 0), sommet arrondi et bosselé, bouts arrondis
function pillow(w, h, L, seed = 0) {
  const nz = Math.max(2, Math.round(L / .2));
  const g = new THREE.BoxGeometry(w, 1, L, 2, 1, nz);
  g.translate(0, .5, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i); const z = p.getZ(i);
    const end = clamp((L / 2 - Math.abs(z)) / Math.min(.1, L * .25)), e = .3 + .7 * Math.sqrt(end);
    if (y > .5) {
      const b = 1 + (hr(z * 9.1 + seed, 3.7, seed) - .5) * .55;
      y = h * b * (Math.abs(x) < 1e-6 ? 1.12 : .72) * e;
      x *= .62 + .1 * hr(z * 5.3 + seed, 1.1);
    } else { x *= 1.04; y = 0; }
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return g;
}
// coin de neige au bas d'une vitre du toit (plan local u = x, v = y, n = z) : épais contre la barre, mince en haut
function wedge(w, hb, d, seed = 0) {
  const g = new THREE.BoxGeometry(w, 1, 1, 6, 1, 1);
  g.translate(0, .5, .5);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const end = clamp((w / 2 - Math.abs(x)) / .08), lump = 1 + (hr(x * 11.3 + seed, 2.9, seed) - .5) * .38;
    const Y = y * hb * lump * (.55 + .45 * end), Z = z * d * (1 - .85 * y) * (.6 + .4 * end) * (1 + (hr(x * 7.7, seed, 1.3) - .5) * .3);
    p.setXYZ(i, x, Y, Z);
  }
  g.computeVertexNormals();
  return g;
}
function addCap(geo, pos, quat, k0, d = 1.4) {
  const m = part(geo, snowMat); m.position.copy(pos); if (quat) m.quaternion.copy(quat);
  m.receiveShadow = true; m.visible = false;
  CAPS.push({ m, k0, d }); return m;
}
const capK = (c, t) => eOut(clamp((t - c.k0) / c.d));

const UPQ = new THREE.Quaternion(), ALONG_X = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI / 2);
function buildBarCaps() {
  const H = GH.ridge - GH.eave, L = Math.hypot(GH.x1, H);
  for (const b of BARS) {
    const d = b.b.clone().sub(b.a), len = d.length(); d.normalize();
    const mid = b.a.clone().add(b.b).multiplyScalar(.5);
    const delay = TT.cap0 + .25 + 1.1 * hr(len * 3.3, mid.x * 2.1 + mid.z * 1.3, 4.4);
    if (["transom", "eave", "purlin", "ridge"].includes(b.kind)) {
      if (b.kind === "transom" && (b.id.endsWith(".L") || b.id.endsWith(".B"))) { /* faces cachées : quand même, pas cher */ }
      const horizZ = Math.abs(d.z) > .9;
      const w = b.s + .02, h = b.kind === "ridge" ? .055 : b.kind === "eave" ? .05 : .04;
      const g = pillow(w, h, len + (b.kind === "ridge" ? 0 : .04), mid.x * 3 + mid.z);
      const pos = mid.clone(); pos.y += b.s / 2 - .006;
      addCap(g, pos, horizZ ? UPQ : ALONG_X, delay);
    } else if (b.kind === "rafter") {
      const s = Math.sign(b.a.x) || 1;
      const n = V(s * H / L, GH.x1 / L, 0), side = n.clone().cross(d).normalize();
      const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, n, d));
      const g = pillow(.062, .03, len - .06, mid.z * 2 + s);
      addCap(g, mid.clone().addScaledVector(n, .028), q, delay + .2);
    }
  }
  // bande de neige au bas de chaque vitre du toit (contre la sablière ou la panne)
  for (const p of PANES) {
    if (p.face !== "RR" && p.face !== "RL") continue;
    const g = wedge(p.w - .075, .15 + .05 * hr(p.k, p.row, 1.7), .068, p.k * 3 + p.row);
    const o = new THREE.Object3D(); placeOnPane(o, p, .0, 0, -p.h / 2 + .03);
    addCap(g, o.position, o.quaternion, TT.cap0 + .4 + .3 * p.row + .5 * hr(p.k, p.row, 9.1), 1.8).userData.wedge = true;
  }
  // couvertine du muret (moitié extérieure ; y ≈ .404)
  const WALLS = [[GH.x1, GH.z0, GH.x1, GH.z1, 1, 0], [GH.x0, GH.z0, GH.x0, GH.z1, -1, 0], [GH.x0, GH.z0, GH.x1, GH.z0, 0, -1],
    [GH.x0, GH.z1, -0.4, GH.z1, 0, 1], [0.4, GH.z1, GH.x1, GH.z1, 0, 1]];
  WALLS.forEach(([xa, za, xb, zb, nx, nz], i) => {
    const Lw = Math.hypot(xb - xa, zb - za) + .17, along = Math.abs(zb - za) > .1;
    const g = pillow(.085, .05, Lw, i * 7.1);
    const pos = V((xa + xb) / 2 + nx * .058, .403, (za + zb) / 2 + nz * .058);
    addCap(g, pos, along ? UPQ : ALONG_X, TT.cap0 + .1 + .4 * hr(i, 2.2), 1.6);
  });
}
// crête (m3) : coussin sur la lisse haute des segments (le plus haut sommet de la géométrie à l'extrémité -z du
// segment, là où il n'y a ni fleuron ni pointe) ; repli : boîte englobante contrôlée ; sinon rien (le faîtage suffit)
let crestCap = null;
function buildCrestCap() {
  if (!SH.crest) return;
  let top = 0, z0 = Infinity, z1 = -Infinity;
  try {
    SH.crest.updateWorldMatrix(true, true);
    SH.crest.traverse(ch => {
      if (!ch.isMesh || !ch.geometry || !ch.geometry.attributes.position) return;
      const g = ch.geometry; if (!g.boundingBox) g.computeBoundingBox();
      const bb = g.boundingBox; if (bb.max.z - bb.min.z < .4) return;          // segments seulement (pas les épis)
      const p = g.attributes.position; let yt = -Infinity;
      for (let i = 0; i < p.count; i++) if (p.getZ(i) <= bb.min.z + .015 && Math.abs(p.getX(i)) < .03) yt = Math.max(yt, p.getY(i));
      if (!isFinite(yt)) return;
      const a = V(0, yt, bb.min.z).applyMatrix4(ch.matrixWorld), b = V(0, yt, bb.max.z).applyMatrix4(ch.matrixWorld);
      top = Math.max(top, a.y); z0 = Math.min(z0, a.z, b.z); z1 = Math.max(z1, a.z, b.z);
    });
    if (!(top > GH.ridge + .06 && top < GH.ridge + .45 && z1 - z0 > 2.5)) {
      top = 0;
      const b = new THREE.Box3().setFromObject(SH.crest);
      if (!b.isEmpty() && Math.abs((b.min.x + b.max.x) / 2) < .15 && b.min.y > 2.9 && b.min.y < 3.3 && b.max.z - b.min.z > 3) {
        top = clamp(b.min.y + (b.max.y - b.min.y) * .45, GH.ridge + .08, GH.ridge + .3); z0 = b.min.z + .1; z1 = b.max.z - .1;
      }
    }
  } catch (e) { top = 0; }
  if (!top) return;
  const g = pillow(.044, .03, z1 - z0 - .03, 5.5);
  crestCap = addCap(g, V(0, top - .004, (z0 + z1) / 2), UPQ, TT.cap0 + .9, 1.6);
}

// rochers du bord, sapins, pas japonais, lanterne : InstancedMesh (une matrice finale par élément, échelle k)
let rockIM = null, pineIM = null, stoneIM = null, tuftIM = null;
const ROCKS = [], PINEC = [], STN = [], TUFT = [];
function buildGroundCaps() {
  // rochers
  const rg = new THREE.IcosahedronGeometry(1, 1);
  { const p = rg.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const f = 1 + (hr(x * 3.1, y * 2.7, z * 4.3) - .5) * .35; p.setXYZ(i, x * f, Math.max(-.25, y) * f, z * f); }
    rg.computeVertexNormals(); }
  const rocks = SH.rimRocks || [];
  rockIM = new THREE.InstancedMesh(rg, snowMat, Math.max(1, rocks.length)); rockIM.count = 0; rockIM.castShadow = false; rockIM.receiveShadow = true; rockIM.frustumCulled = false; ROOT.add(rockIM);
  rocks.forEach((r, i) => ROCKS.push({ x: r.x, y: r.y, z: r.z, r: r.r, ry: hr(i, 5.1) * TAU, k0: TT.cap0 + .1 + 1.2 * hr(i, 1.9) }));
  // sapins : un cône blanc par étage, même sommet que l'étage, couvre le haut de l'étage (bord bas en dents)
  const cg = new THREE.ConeGeometry(1, 1, 14, 1); cg.translate(0, -.5, 0);
  { const p = cg.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < -.99) { const a = Math.atan2(p.getZ(i), p.getX(i)), j = Math.round((a / TAU + 1) * 14) % 14; p.setY(i, -1 + (j % 2 ? .16 : -.06) + .06 * (hr(j, 7.7) - .5)); } }
    cg.computeVertexNormals(); }
  const pines = SH.pines || [];
  pineIM = new THREE.InstancedMesh(cg, snowMat, Math.max(1, pines.length * 3)); pineIM.count = 0; pineIM.castShadow = false; pineIM.receiveShadow = true; pineIM.frustumCulled = false; ROOT.add(pineIM);
  pines.forEach((g, i) => {
    g.updateWorldMatrix(true, true);
    const cones = g.userData.cones || [];
    cones.forEach((cone, j) => {
      const gp = cone.geometry.parameters || {}, rr = gp.radius || PINE_CONES.RAD[j] * .6, hh = gp.height || PINE_CONES.HGT[j] * .6;
      const apex = V(0, hh / 2, 0).applyMatrix4(cone.matrixWorld);
      const ws = new THREE.Vector3(); cone.getWorldScale(ws);
      const wq = new THREE.Quaternion(); cone.getWorldQuaternion(wq);
      PINEC.push({ apex, q: wq, r: rr * ws.x, h: hh * ws.y, f: j === 2 ? .55 : .42, k0: TT.cap0 + .2 + .25 * j + .8 * hr(i, j, 3.1) });
    });
  });
  // touffes d'herbe (scene4.js) : pointes enneigées
  const tufts = SH.tufts || [];
  const tg = new THREE.ConeGeometry(1, 1, 5, 1); tg.translate(0, -.5, 0);
  tuftIM = new THREE.InstancedMesh(tg, snowMat, Math.max(1, tufts.length * 3)); tuftIM.count = 0; tuftIM.castShadow = false; tuftIM.receiveShadow = true; tuftIM.frustumCulled = false; ROOT.add(tuftIM);
  tufts.forEach((g, i) => {
    g.updateWorldMatrix(true, true);
    g.children.forEach((c, j) => {
      if (!c.isMesh || !c.geometry.parameters) return;
      const hh = c.geometry.parameters.height || .3, rr = c.geometry.parameters.radius || .04;
      const apex = V(0, hh / 2, 0).applyMatrix4(c.matrixWorld), wq = new THREE.Quaternion(); c.getWorldQuaternion(wq);
      TUFT.push({ apex, q: wq, r: rr, h: hh, f: .5, k0: TT.cap0 + .3 + 1.3 * hr(i, j, 6.1) });
    });
  });
  // pas japonais
  const sg = new THREE.CylinderGeometry(1, 1.08, 1, 9, 1); sg.translate(0, .5, 0);
  { const p = sg.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const f = 1 + (hr(x * 4.1, z * 3.3, 2) - .5) * .25; p.setXYZ(i, x * f, y > .5 ? y * (.75 + .5 * hr(x * 2.1, z * 5.7)) : y, z * f); }
    sg.computeVertexNormals(); }
  stoneIM = new THREE.InstancedMesh(sg, snowMat, STONES.length + 1); stoneIM.count = 0; stoneIM.castShadow = false; stoneIM.receiveShadow = true; stoneIM.frustumCulled = false; ROOT.add(stoneIM);
}
// probe des objets de m4 (pierres, lanterne) : boîtes englobantes des maillages proches (hors m5), sinon valeurs par défaut
function meshesNear(x, z, rad, ymax) {
  const out = [];
  scene.updateMatrixWorld(true);
  scene.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh) return;
    let p = o.parent; while (p) { if (p === ROOT) return; p = p.parent; }
    if (!o.geometry) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    const b = new THREE.Box3().copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
    if (b.isEmpty()) return;
    const cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2, sx = b.max.x - b.min.x, sz = b.max.z - b.min.z;
    if (Math.hypot(cx - x, cz - z) > rad || sx > 1 || sz > 1 || b.max.y > ymax || b.min.y < -.3) return;
    out.push(b);
  });
  return out;
}
let lanternTop = V(LANTERN_POST.x, 1.1, LANTERN_POST.z), lanternGlass = V(LANTERN_POST.x, .94, LANTERN_POST.z), lanternCap = null;
function probeM4() {
  // pierres : dessus et rayon
  STONES.forEach(([x, z], i) => {
    let top = .07, r = .2;
    const bs = meshesNear(x, z, .22, .3).filter(b => b.max.y > .015 && b.max.y < .25 && (b.max.x - b.min.x) > .12);
    if (!bs.length) return;
    { const b = bs.reduce((a, c) => (c.max.x - c.min.x > a.max.x - a.min.x ? c : a)); top = b.max.y; r = Math.min(b.max.x - b.min.x, b.max.z - b.min.z) / 2; }
    STN.push({ x, z, top, r: clamp(r * .72, .08, .26), ry: hr(i, 3.3) * TAU, k0: TT.cap0 + .5 + .25 * i });
  });
  // lanterne : vitre (SH.lanternMat) ; le toit en pyramide est juste au-dessus (m4 : base du toit = haut de la vitre + .022)
  let found = false;
  if (SH.lanternMat) {
    const g = new THREE.Box3();
    scene.traverse(o => { if (o.isMesh && (o.material === SH.lanternMat || (Array.isArray(o.material) && o.material.includes(SH.lanternMat)))) g.expandByObject(o); });
    if (!g.isEmpty() && Math.hypot((g.min.x + g.max.x) / 2 - LANTERN_POST.x, (g.min.z + g.max.z) / 2 - LANTERN_POST.z) < .5) {
      g.getCenter(lanternGlass); lanternTop.set(lanternGlass.x, g.max.y + .097, lanternGlass.z); found = true;
    }
  }
  if (!found) {
    const near = meshesNear(LANTERN_POST.x, LANTERN_POST.z, .3, 2.2);
    let top = 0; for (const b of near) top = Math.max(top, b.max.y);
    if (top > .3) { lanternTop.y = top - .035; lanternGlass.y = top - .2; found = true; }
  }
  if (!found) return;
  // chapeau en pyramide (4 pans, comme le toit de la lanterne), un peu plus large, sommet sur le sommet du toit
  const lg = new THREE.ConeGeometry(1, 1, 4, 1); lg.rotateY(Math.PI / 4); lg.translate(0, -.5, 0);
  { const p = lg.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < -.99) p.setY(i, -1 + .18 * (hr(i, 2.7) - .5)); lg.computeVertexNormals(); }
  lanternCap = addCap(lg, lanternTop.clone().add(V(0, .014, 0)), null, TT.cap0 + .9, 1.2);
  lanternCap.userData.sc = V(.098, .062, .098);
}
function updCaps(t) {
  const on = t >= TT.cap0;
  for (const c of CAPS) {
    const k = on ? capK(c, t) : 0;
    c.m.visible = k > .002;
    if (!c.m.visible) continue;
    const sc = c.m.userData.sc;
    if (sc) c.m.scale.set(sc.x * (.4 + .6 * k), sc.y * k, sc.z * (.4 + .6 * k));
    else if (c.m.userData.wedge) c.m.scale.set(1, k, .25 + .75 * k);
    else c.m.scale.set(.55 + .45 * k, k, 1);
  }
  if (!on) { rockIM.count = 0; pineIM.count = 0; stoneIM.count = 0; tuftIM.count = 0; return; }
  let n = 0;
  for (const r of ROCKS) {
    const k = eOut(clamp((t - r.k0) / 1.6)); if (k < .003) continue;
    _q.setFromAxisAngle(_v.set(0, 1, 0), r.ry); _s.set(r.r * (.42 + .2 * k), r.r * .32 * k, r.r * (.42 + .2 * k)); _p.set(r.x, r.y - r.r * .13, r.z);
    rockIM.setMatrixAt(n++, _m4.compose(_p, _q, _s));
  }
  rockIM.count = n; if (n) rockIM.instanceMatrix.needsUpdate = true;
  n = 0;
  for (const c of PINEC) {
    const k = eOut(clamp((t - c.k0) / 1.8)); if (k < .003) continue;
    const f = c.f * (.35 + .65 * k);
    _s.set(c.r * f * 1.13, c.h * f, c.r * f * 1.13); _p.copy(c.apex); _p.y += .012;
    pineIM.setMatrixAt(n++, _m4.compose(_p, c.q, _s));
  }
  pineIM.count = n; if (n) pineIM.instanceMatrix.needsUpdate = true;
  n = 0;
  for (const c of TUFT) {
    const k = eOut(clamp((t - c.k0) / 1.5)); if (k < .003) continue;
    const f = c.f * (.3 + .7 * k);
    _s.set(c.r * f * 1.35, c.h * f, c.r * f * 1.35); _p.copy(c.apex); _p.y += .004;
    tuftIM.setMatrixAt(n++, _m4.compose(_p, c.q, _s));
  }
  tuftIM.count = n; if (n) tuftIM.instanceMatrix.needsUpdate = true;
  n = 0;
  for (const s of STN) {
    const k = eOut(clamp((t - s.k0) / 1.4)); if (k < .003) continue;
    _q.setFromAxisAngle(_v.set(0, 1, 0), s.ry); _s.set(s.r * (.6 + .4 * k), .035 * k, s.r * (.6 + .4 * k)); _p.set(s.x, s.top - .004, s.z);
    stoneIM.setMatrixAt(n++, _m4.compose(_p, _q, _s));
  }
  stoneIM.count = n; if (n) stoneIM.instanceMatrix.needsUpdate = true;
}

// ---------------------------------------------------------------- stalactites de glace sous les sablières R et F (47.0 → 48.6)
let iceIM = null;
const ICE = [];
function buildIcicles() {
  const g = new THREE.ConeGeometry(1, 1, 5); g.rotateX(Math.PI); g.translate(0, -.5, 0);   // base en haut (y 0), pointe à y -1
  iceIM = new THREE.InstancedMesh(g, M(0xd6eefa, { roughness: .15, metalness: .05, emissive: 0x9fd2f0, emissiveIntensity: .2 }), 60);
  iceIM.count = 0; iceIM.frustumCulled = false; iceIM.castShadow = iceIM.receiveShadow = false; ROOT.add(iceIM);
  const yb = GH.eave - .045;
  for (let z = GH.z1 - .08; z > GH.z0 + .05; z -= R(.13, .21))           // flanc droit, de l'avant vers l'arrière
    ICE.push({ x: GH.x1 + .035, y: yb, z, L: R(.05, .19), r: R(.011, .019), t0: 47.0 + (GH.z1 - z) * .28 + R(0, .2) });
  for (let x = GH.x0 + .08; x < GH.x1 - .05; x += R(.13, .21))            // pignon avant, de gauche à droite
    ICE.push({ x, y: yb + .005, z: GH.z1 + .035, L: R(.05, .17), r: R(.011, .018), t0: 47.1 + (x - GH.x0) * .3 + R(0, .2) });
}
function updIcicles(t) {
  if (t < 47.0) { iceIM.count = 0; return; }
  let n = 0;
  for (const c of ICE) {
    if (t < c.t0 || n >= 60) continue;
    const k = eOut(clamp((t - c.t0) / .5)), w = c.r * (.5 + .5 * k);
    _m4.makeScale(w, Math.max(.003, c.L * k), w).setPosition(c.x, c.y, c.z); iceIM.setMatrixAt(n++, _m4);
  }
  iceIM.count = n; if (n) iceIM.instanceMatrix.needsUpdate = true;
}

// ===========================================================================================================
// NEIGE QUI TOMBE
const NFL = 440, SNOW_KEYS = [[45, 0], [47, 120], [50, 260], [54, 420], [56, 440]];
const FL = [];
let flakes = null;
function flakeT0(i) {
  for (let k = 1; k < SNOW_KEYS.length; k++) {
    const [t0, n0] = SNOW_KEYS[k - 1], [t1, n1] = SNOW_KEYS[k];
    if (i < n1) return t0 + (t1 - t0) * (i - n0) / (n1 - n0);
  }
  return SNOW_KEYS[SNOW_KEYS.length - 1][0];
}
const FLAKE_KEYS = [[45, 0xfff4e6], [46.6, 0xffe2c8], [48, 0xf3d2dc], [49.4, 0xc8d4f2], [51, 0xbccbf0]];
const AMBER = C(0xffc078).multiplyScalar(1.5), LANT = C(0xffc888).multiplyScalar(1.6);
function buildFlakes() {
  flakes = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), NFL);
  flakes.count = 0; flakes.frustumCulled = false; flakes.castShadow = flakes.receiveShadow = false; flakes.renderOrder = 3;
  for (let i = 0; i < NFL; i++) flakes.setColorAt(i, _c.set(0xffffff));
  ROOT.add(flakes);
  const AZ = 32 * DEG, ca = Math.cos(AZ), sa = Math.sin(AZ);
  for (let i = 0; i < NFL; i++) {
    const u = R(0, 1); let x, z;
    if (u < .72) {            // dans le champ des caméras S12 / S13 (θ 28° → 38°), du fond jusqu'à ~4 m des caméras
      const dd = lerp(-5.5, 3.6, Math.pow(R(0, 1), .8)), half = .2 * (12 - dd) + .25, l = R(-half, half);
      x = sa * dd + ca * l; z = ca * dd - sa * l;
    } else { const a = R(0, TAU), r = lerp(1.2, 7.5, Math.sqrt(R(0, 1))); x = Math.sin(a) * r; z = Math.cos(a) * r; }
    const rr = Math.hypot(x, z);
    const inGH = Math.abs(x) < GH.x1 + .04 && Math.abs(z) < GH.z1 + .04;
    const bot = inGH ? roofY(clamp(x, -GH.x1, GH.x1)) + .06 : rr < ISL - .12 ? .03 : -4.0;
    const top = R(6.8, 8.2);
    FL.push({ x, z, top, bot, H: top - bot, v: R(.42, .7), ph: R(0, 1), a: R(.05, .16), w: R(.9, 2.1), p: R(0, TAU), s: R(.018, .03), t0: flakeT0(i) });
  }
}
function updFlakes(t, warm, lant) {
  if (t < TT.snow0) { flakes.count = 0; return; }
  const base = colAt(FLAKE_KEYS, t);
  let n = 0;
  for (let i = 0; i < NFL; i++) {
    const f = FL[i]; if (t < f.t0) break;
    const y = f.top - ((f.ph * f.H + f.v * (t - TT.snow0)) % f.H);
    const x = f.x + f.a * Math.sin(f.w * t + f.p), z = f.z + f.a * Math.cos(f.w * .83 * t + 1.7 * f.p);
    const s = f.s * Math.min(1, (t - f.t0) / .5) * clamp((f.top - y) / .8) * clamp((y - f.bot) / .1);
    if (s < .003) continue;
    _m4.makeScale(s, s, s).setPosition(x, y, z); flakes.setMatrixAt(n, _m4);
    _c.copy(base);
    if (warm > .01) {        // près de la serre allumée : distance à la boîte de la serre
      const dx = Math.max(0, Math.abs(x) - GH.x1), dz = Math.max(0, Math.abs(z) - GH.z1), dy = Math.max(0, y - roofY(clamp(x, -GH.x1, GH.x1)));
      const w = warm * Math.exp(-(dx * dx + dz * dz + dy * dy) / 1.1);
      if (w > .01) _c.lerp(AMBER, Math.min(.8, w));
    }
    if (lant > .01) {
      const ex = x - lanternGlass.x, ey = y - lanternGlass.y, ez = z - lanternGlass.z, w = lant * Math.exp(-(ex * ex + ey * ey + ez * ez) / .3);
      if (w > .01) _c.lerp(LANT, Math.min(.85, w));
    }
    flakes.setColorAt(n, _c); n++;
  }
  flakes.count = n;
  if (n) { flakes.instanceMatrix.needsUpdate = true; flakes.instanceColor.needsUpdate = true; }
}

// ===========================================================================================================
// FUMÉE DU TUYAU (48.0 → fin) et VAPEUR DE LA THÉIÈRE (49.5 → fin) : sprites doux (softTex), renderOrder 2
const NSM = 20, SMK = [], NST = 9, STM = [];
let pipeTop = V(PIPE_TOP.x, PIPE_TOP.y, PIPE_TOP.z), spout = V(TABLE.x + .12, .9, TABLE.z);
function buildSmoke() {
  const tex = softTex();
  for (let j = 0; j < NSM; j++) {
    const mat = new THREE.SpriteMaterial({ map: tex, color: 0x9aa3b8, transparent: true, opacity: 0, depthWrite: false });
    const s = new THREE.Sprite(mat); s.renderOrder = 2; s.visible = false; ROOT.add(s);
    SMK.push({ s, mat, sw: R(.6, 1.3), dx: R(-.12, .12), dz: R(-.2, .2), rs: R(.8, 1.25), op: R(.7, 1), vy: R(.8, 1.15) });
  }
  for (let j = 0; j < NST; j++) {
    const mat = new THREE.SpriteMaterial({ map: tex, color: 0xfff3e6, transparent: true, opacity: 0, depthWrite: false });
    const s = new THREE.Sprite(mat); s.renderOrder = 2; s.visible = false; ROOT.add(s);
    STM.push({ s, mat, sw: R(.5, 1.2), ph: R(0, TAU) });
  }
}
const SMOKE_P = 4.2, STEAM_P = 2.0;
function updSmoke(t, night) {
  const col = _c.set(0xd8d0c4).lerp(C(0x7c86a2), night);
  SMK.forEach((p, j) => {
    const start = TT.smoke + j * SMOKE_P / NSM, a = t < start ? -1 : (t - start) % SMOKE_P;
    if (a < 0) { p.s.visible = false; return; }
    const k = a / SMOKE_P, burst = 1 + .5 * Math.exp(-(t - TT.smoke) * 1.2);
    p.s.visible = true;
    p.s.position.set(pipeTop.x + .02 - .2 * a - .04 * a * a + (p.dx + .07 * Math.sin(a * 1.7 * p.sw + j)) * a, pipeTop.y + .06 + .36 * p.vy * a + .015 * a * a, pipeTop.z + .03 + p.dz * a + .06 * Math.cos(a * 1.3 + 2 * j) * a);
    const sc = (.2 + .34 * a) * p.rs * burst; p.s.scale.set(sc, sc, 1);
    p.mat.opacity = .36 * p.op * Math.min(1, a / .3) * Math.pow(1 - k, 1.6);
    p.mat.color.copy(col);
  });
  const sk = sm(TT.steam, TT.steam + .8, t);
  STM.forEach((p, j) => {
    const start = TT.steam + j * STEAM_P / NST, a = t < start ? -1 : (t - start) % STEAM_P;
    if (a < 0 || sk <= 0) { p.s.visible = false; return; }
    const k = a / STEAM_P;
    p.s.visible = true;
    p.s.position.set(spout.x + .03 * a + .025 * Math.sin(a * 3.1 * p.sw + p.ph), spout.y + .02 + .26 * a, spout.z + .02 * Math.cos(a * 2.6 + p.ph));
    const sc = .05 + .11 * a; p.s.scale.set(sc, sc, 1);
    p.mat.opacity = .5 * sk * Math.min(1, a / .2) * Math.pow(1 - k, 1.5);
  });
}

// ===========================================================================================================
// LUEURS : halo chaud dans la serre (sprite additif), flaques de lumière sur la neige (serre + porte, lanterne),
// halos des ampoules (Points additifs), étoiles.
let glow = null, pool = null, lpool = null, halos = null, stars = null;
const BULB_PTS = [];        // { p: Vector3, i: index du matériau }
function poolTex() {
  const N = 256, cv = document.createElement("canvas"); cv.width = cv.height = N; const g = cv.getContext("2d");
  // repère : plan de 7.2 (x) × 8.4 (z), centré en (0, .55) ; px = (x + 3.6) / 7.2 * N, py = (z - .55 + 4.2) / 8.4 * N
  const PX = x => (x + 3.6) / 7.2 * N, PY = z => (z - .55 + 4.2) / 8.4 * N;
  g.fillStyle = "#000"; g.fillRect(0, 0, N, N);
  g.filter = "blur(14px)";
  g.fillStyle = "rgba(255,255,255,.85)"; g.fillRect(PX(-1.55), PY(-2.15), PX(1.55) - PX(-1.55), PY(2.15) - PY(-2.15));
  g.fillStyle = "rgba(255,255,255,.45)";      // lumière de la porte vitrée qui s'étale devant
  g.beginPath(); g.moveTo(PX(-.42), PY(2.0)); g.lineTo(PX(.42), PY(2.0)); g.lineTo(PX(.9), PY(3.7)); g.lineTo(PX(-.9), PY(3.7)); g.closePath(); g.fill();
  g.filter = "none";
  const img = g.getImageData(0, 0, N, N), d = img.data;
  for (let i = 0; i < N * N; i++) { const v = d[i * 4] / 255; d[i * 4 + 3] = Math.round(255 * Math.pow(v, 1.3)); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = 255; }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function buildGlows() {
  glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: 0xffa850, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending }));
  glow.position.set(0, 1.35, .1); glow.scale.set(4.6, 3.8, 1); glow.renderOrder = 2; glow.visible = false; ROOT.add(glow);
  pool = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 8.4), new THREE.MeshBasicMaterial({ map: poolTex(), color: 0xffa860, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  pool.rotation.x = -Math.PI / 2; pool.position.set(0, .028, .55); pool.renderOrder = 2; pool.visible = false; ROOT.add(pool);
  lpool = new THREE.Mesh(new THREE.CircleGeometry(1.1, 24), new THREE.MeshBasicMaterial({ map: softTex(), color: 0xffb060, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  lpool.rotation.x = -Math.PI / 2; lpool.position.set(LANTERN_POST.x, .03, LANTERN_POST.z); lpool.renderOrder = 2; lpool.visible = false; ROOT.add(lpool);
  // étoiles : derrière la serre vue des caméras (azimut ~210°) et un peu partout
  const NS = 190, pos = new Float32Array(NS * 3), col = new Float32Array(NS * 3);
  for (let i = 0; i < NS; i++) {
    const main = i < 130, az = (main ? R(188, 236) : R(0, 360)) * DEG, el = (main ? R(-14, 16) : R(-5, 40)) * DEG, r = 240;
    pos[i * 3] = Math.sin(az) * Math.cos(el) * r; pos[i * 3 + 1] = Math.sin(el) * r; pos[i * 3 + 2] = Math.cos(az) * Math.cos(el) * r;
  }
  const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(pos, 3)); sg.setAttribute("color", new THREE.BufferAttribute(col, 3));
  stars = new THREE.Points(sg, new THREE.PointsMaterial({ size: 2.6, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  stars.frustumCulled = false; stars.visible = false; ROOT.add(stars);
  STAR_D.length = 0; for (let i = 0; i < NS; i++) STAR_D.push({ b: R(.35, 1), f: R(1.5, 4), p: R(0, TAU) });
}
const STAR_D = [];
function updStars(t, night) {
  const k = sm(49.4, 51.5, t);
  stars.visible = k > .01; if (!stars.visible) return;
  const col = stars.geometry.attributes.color;
  STAR_D.forEach((s, i) => { const v = k * s.b * (.7 + .3 * Math.sin(s.f * t + s.p)); col.setXYZ(i, v * .9, v * .95, v); });
  col.needsUpdate = true;
}
function buildHalos() {
  // positions des ampoules (maillages de m4 qui portent un des SH.bulbMats)
  const BM = mats(SH.bulbMats);
  if (!BM.length) return;
  scene.updateMatrixWorld(true);
  scene.traverse(o => {
    if (!o.isMesh) return;
    const ms = Array.isArray(o.material) ? o.material : [o.material];
    const i = BM.findIndex(m => ms.includes(m)); if (i < 0) return;
    if (o.isInstancedMesh) {
      for (let k = 0; k < Math.min(o.count || 0, 200); k++) { o.getMatrixAt(k, _m4); _v.setFromMatrixPosition(_m4).applyMatrix4(o.matrixWorld); BULB_PTS.push({ p: _v.clone(), i }); }
    } else BULB_PTS.push({ p: o.getWorldPosition(new THREE.Vector3()), i });
  });
  if (!BULB_PTS.length) return;
  const n = Math.min(BULB_PTS.length, 400), pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  for (let k = 0; k < n; k++) { pos[k * 3] = BULB_PTS[k].p.x; pos[k * 3 + 1] = BULB_PTS[k].p.y; pos[k * 3 + 2] = BULB_PTS[k].p.z; }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  halos = new THREE.Points(g, new THREE.PointsMaterial({ map: softTex(), size: .2, sizeAttenuation: true, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  halos.renderOrder = 4; halos.frustumCulled = false; halos.visible = false; ROOT.add(halos);
}

// ===========================================================================================================
// LUMIÈRES ET ÉMISSIFS
let Lstove, Lin1, Lin2, Llant;
const BASE = new Map();
function captureBase() {
  const DEF = new Map([[SH.lanternMat, 0xffb35a], [SH.doorGlassMat, 0xffc27a], [SH.stoveGlowMat, COL.fire], [SH.paneMat, 0xffc27e]]);
  const all = [SH.paneMat, SH.lanternMat, SH.doorGlassMat, SH.stoveGlowMat, ...mats(SH.bulbMats)];
  for (const m of all) {
    if (!m || !("emissiveIntensity" in m) || BASE.has(m)) continue;
    BASE.set(m, { i: m.emissiveIntensity ?? 0, c: m.emissive ? m.emissive.getHex() : 0 });
  }
  // couleurs émissives : sans couleur, l'intensité ne ferait rien
  for (const m of all) {
    if (!m || !m.emissive) continue;
    if (m === SH.paneMat) continue;     // le verre : couleur posée seulement la nuit (restaurée avant 45)
    if (m.emissive.getHex() === 0) m.emissive.set(DEF.get(m) ?? COL.bulb);
  }
}
let paneDirty = false;
function restorePane() {
  const m = SH.paneMat; if (!m || !BASE.has(m) || !paneDirty) return;
  const b = BASE.get(m); m.emissive.setHex(b.c); m.emissiveIntensity = b.i; paneDirty = false;
}
const stoveK = t => {           // allumette (47.6), petite flamme, puis feu qui prend (47.8 → 48.6)
  if (t < TT.stove) return 0;
  return .35 * sm(TT.stove, TT.stove + .08, t) * (1 + .4 * Math.sin(t * 41)) * (1 - sm(TT.fire, TT.fire + .2, t)) + sm(TT.fire, TT.fire + .8, t) * fire(t, 1);
};
const inK = t => sm(TT.in0, TT.in1, t);
const lantK = t => sm(TT.lantern, TT.lantern + .14, t);
const bulbT = (i, n) => TT.chase0 + (TT.chase1 - TT.chase0) * (n > 1 ? i / (n - 1) : 0);
function chaseK(t) {           // part des ampoules allumées (0 → 1)
  const BM = mats(SH.bulbMats), n = BM.length || 24; let on = 0;
  for (let i = 0; i < n; i++) on += sm(bulbT(i, n), bulbT(i, n) + .06, t);
  return on / n;
}
function buildLights() {
  Lstove = pointLight(scene, 0xff8a3c, STOVE.x + .2, .48, STOVE.z + .42, 5, 1.7);
  Lin1 = pointLight(scene, 0xffaa60, .05, 2.3, 1.05, 6.5, 1.7);
  Lin2 = pointLight(scene, 0xffaa60, -.25, 1.8, -1.1, 6.5, 1.7);
  Llant = pointLight(scene, 0xffb45a, LANTERN_POST.x, .9, LANTERN_POST.z, 2.6, 1.8);
  for (const L of [Lstove, Lin1, Lin2, Llant]) { L.castShadow = false; L.intensity = 0; }
}
function updLights(t, night) {
  const st = stoveK(t), ck = chaseK(t), ik = inK(t), lk = lantK(t);
  Lstove.intensity = st * lerp(11, 5.5, night) + 4 * bump(TT.stove, TT.stove + .16, t);
  Lin1.intensity = 3.3 * ik * (1 + .02 * Math.sin(t * 3.1)) + .8 * ck;
  Lin2.intensity = 3.5 * ik + .7 * ck + .8 * st;
  Llant.intensity = 1.5 * lk * fire(t, 6);
  if (SH.stoveGlowMat) SH.stoveGlowMat.emissiveIntensity = 2.8 * st + 2 * bump(TT.stove, TT.stove + .16, t);
  // guirlandes : chenillard de la porte vers le fond, éclat à l'allumage, puis scintillement doux
  const BM = mats(SH.bulbMats), n = BM.length;
  BM.forEach((m, i) => {
    const t1 = bulbT(i, n), k = sm(t1, t1 + .06, t);
    m.emissiveIntensity = (t < TT.sw ? 0 : 2.4 * k + 2.2 * bump(t1, t1 + .25, t) + (k > .99 ? .3 * Math.sin(t * 2.3 + i * 1.9) : 0));
  });
  if (SH.lanternMat) SH.lanternMat.emissiveIntensity = 2.2 * lk * fire(t, 7) + 1.6 * bump(TT.lantern, TT.lantern + .3, t);
  if (SH.doorGlassMat) SH.doorGlassMat.emissiveIntensity = .7 * sm(TT.lantern, TT.lantern + .2, t) + .2 * ik + .12 * st;
  if (SH.paneMat && BASE.has(SH.paneMat)) {
    const m = SH.paneMat; m.emissive.set(0xffbe78); paneDirty = true;
    m.emissiveIntensity = BASE.get(m).i + .08 * st * night + .2 * ik + .06 * ck;
  }
  return { st, ck, ik, lk };
}

// ===========================================================================================================
export function build() {
  setSeed(4545);
  scene.add(ROOT); ROOT.name = "m5_nuit"; ROOT.visible = false;
  snowMat = M(COL.snow, { roughness: .75, emissive: 0x8aa2d6, emissiveIntensity: 0 });
  buildBarCaps();
  buildIcicles();
  buildFlakes();
  buildSmoke();
  buildGlows();
  buildLights();
  // ---- sons
  ev(TT.neige, "neige");
  ev(46.9, "neige_pose", { v: .45 }); ev(48.3, "neige_pose", { v: .4 });
  ev(TT.stove, "poele_allume");
  ev(TT.fire, "feu_on", { d: +(END - TT.fire).toFixed(2) });
  ev(TT.steam, "theiere_vapeur", { d: +(END - TT.steam).toFixed(2), v: .55 });
  ev(TT.sw, "interrupteur");
  ev(TT.chase0, "guirlande_allume", { d: +(TT.chase1 - TT.chase0 + .15).toFixed(2) });
  const PENTA = [1047, 1175, 1319, 1568, 1760, 2093];
  [0, .2, .45, .7, 1].forEach((u, j) => ev(TT.chase0 + (TT.chase1 - TT.chase0) * u, "ampoule", { f: PENTA[(j * 2 + Math.floor(hr(j, 4.2) * 3)) % PENTA.length], v: +(.45 + .25 * hr(j, 1.3)).toFixed(2) }));
  ev(TT.hum, "bourdon", { d: +(END - TT.hum).toFixed(2), v: .5 });
  ev(TT.lantern, "lanterne_allume");
}

export function link() {
  buildCrestCap();
  buildGroundCaps();
  try { probeM4(); } catch (e) { console.warn("[m5] probe m4 : " + e.message); }
  if (SH.teapotSpout && SH.teapotSpout.isVector3) spout = SH.teapotSpout.clone();
  try { buildHalos(); } catch (e) { console.warn("[m5] halos : " + e.message); }
  Llant.position.copy(lanternGlass);
  lpool.position.set(lanternGlass.x, .03, lanternGlass.z);
  captureBase();
}

export function update(t) {
  if (t < TT.t0 - .02) {
    ROOT.visible = false;
    for (const L of [Lstove, Lin1, Lin2, Llant]) L.intensity = 0;
    for (const [m, b] of BASE) if (m !== SH.paneMat) m.emissiveIntensity = b.i;
    restorePane();
    return;
  }
  ROOT.visible = true;
  const night = nightK(t);
  const { st, ck, ik, lk } = updLights(t, night);
  snowMat.emissiveIntensity = .34 * night;
  updCaps(t);
  updIcicles(t);
  updFlakes(t, Math.max(ik, .3 * st), lk);
  updSmoke(t, night);
  updStars(t, night);
  // lueurs
  const gk = Math.max(ik, .5 * ck);
  glow.visible = gk > .01;
  if (glow.visible) { glow.material.opacity = .045 * gk * (1 + .03 * Math.sin(t * 2.7)); }
  pool.visible = gk > .01 || st > .01;
  if (pool.visible) pool.material.opacity = .06 * gk + .02 * st;
  lpool.visible = lk > .01;
  if (lpool.visible) lpool.material.opacity = .22 * lk * fire(t, 8);
  if (halos) {
    halos.visible = t >= TT.sw;
    if (halos.visible) {
      const col = halos.geometry.attributes.color, n = mats(SH.bulbMats).length;
      for (let k = 0; k < col.count; k++) {
        const i = BULB_PTS[k].i, t1 = bulbT(i, n), kk = sm(t1, t1 + .06, t);
        const v = .55 * kk + .9 * bump(t1, t1 + .25, t) + (kk > .99 ? .08 * Math.sin(t * 2.3 + i * 1.9) : 0);
        col.setXYZ(k, v, v * .72, v * .38);
      }
      col.needsUpdate = true;
    }
  }
}
