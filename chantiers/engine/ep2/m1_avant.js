// ===========================================================================================================
// Module m1_avant — épisode 2, fenêtre 0 → 11.6 s (plans S1 et S2 de scene2.js).
// L'état « avant » de la piscine (l'accroche de l'image 0), puis son grand nettoyage :
//   0.30  un morceau du plongeoir fissuré casse et tombe dans l'eau verte (plouf, couronne, ronds) ; 0.55 boing
//   1.00  la pancarte PISCINE grince ; 1.10 le grillage s'enroule tout seul et avale ses poteaux ; 1.36 la pancarte
//         tombe à plat (1.48, tôle) ; 1.62 rouleau et pancarte s'envolent. Le grillage est hors champ en S2 :
//         son démontage est avancé en S1 (choix validé par projection, voir le rapport).
//   2.00  la bâche déchirée se décolle en se roulant (dessous vaseux visible) ; 2.38 elle bascule et file à gauche
//   2.95 / 3.35 / 3.75  la chaise, le cône puis le caddie sont repêchés et éjectés ; 4.20 le canard part (scene2.js)
//   4.75  la chaîne lâche se tend ; 5.15 la bonde est arrachée ; 5.30 tourbillon et vidange ; 7.30 dernière flaque ;
//   8.20  chaîne et bouchon repartent
//   8.45 / 9.20  deux passes de raclette poussent la vase ; 9.95 le reste de vase est aspiré par la bonde
//   10.30 l'échelle rouillée se dévisse puis s'envole (10.55) ; 10.70 dernier boing du plongeoir, il casse (10.90)
// Tout est une fonction pure de t (formules fermées). Hasard : R() au build (après setSeed) ou hr().
// ===========================================================================================================
import { THREE, M, mk, box, cyl, group, jit, ev, clamp, lerp, sm, lin, eOut, eIn, eInOut, hr, R, setSeed, V, C } from "../core.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { POOL, SH, COL, GREEN_TOP, DUCK } from "./layout.js";

const { x0: PX0, x1: PX1, z0: PZ0, z1: PZ1, cx: CX, cz: CZ, floor: FLOOR } = POOL;
const TAU = Math.PI * 2, G = -9.8;
const SLUDGE_Y = FLOOR + .015;        // dessus moyen de la vase (au-dessus des peaux de m2, collées à 0.5–6 mm du béton)
const END = 11.6;                     // fin de la fenêtre : tout est caché ensuite, sauf la grille de bonde
const DRAIN_END = 18.3;               // la mosaïque de m2 recouvre le fond : la grille disparaît

// ---------------------------------------------------------------- horaires (s)
const T = {
  snap: .30, twang: .55,                                                       // morceau du plongeoir, puis boing
  creak: 1.00, roll0: 1.10, roll1: 1.60, signOff: 1.36, signDown: 1.48, fly0: 1.62, fly1: 2.02,   // grillage
  tarp0: 2.00, rip1: 2.48, whip0: 2.38, tarp1: 3.20,                           // bâche : décollement puis envol
  chair: 2.95, cone: 3.35, trolley: 3.75, duck: 4.20,                          // repêchage
  chain0: 4.75, chain1: 5.08, yank: 5.15, vort0: 5.30, vortEnd: 7.30, drain1: 7.60, puddle1: 8.06, slurp: 7.70,
  plugAway: 8.20,
  sq0: 8.45, sq1: 9.05, sq2a: 9.20, sq2: 9.86, gulp0: 9.95, gulp1: 10.25,     // raclette puis aspiration
  bolts: 10.30, lift: 10.55, flex: 10.70, snap2: 10.90,
};

// ---------------------------------------------------------------- petites aides
const bump = (a, b, t) => { const k = (t - a) / (b - a); return k <= 0 || k >= 1 ? 0 : Math.sin(Math.PI * k); };
const ball = (p, v, s, g = G) => [p[0] + v[0] * s, p[1] + v[1] * s + .5 * g * s * s, p[2] + v[2] * s];
const inPool = (x, z, m = 0) => x > PX0 + m && x < PX1 - m && z > PZ0 + m && z < PZ1 - m;
const D = new THREE.Object3D();                      // objet de travail pour les matrices d'instances
const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _qa = new THREE.Quaternion(), _c = new THREE.Color();
const UP = V(0, 1, 0), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
// place une géométrie (translation + rotation) avant fusion
function place(g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  return g.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1)));
}
function inst(geo, mat, n, parent) {                  // InstancedMesh sans ombre, vide au départ
  const m = new THREE.InstancedMesh(geo, mat, n); m.count = 0; m.castShadow = false; m.receiveShadow = false; m.frustumCulled = false;
  parent.add(m); return m;
}

// niveau moyen de l'eau verte : stable, puis vidange (5.30 → 7.60)
const level = t => lerp(GREEN_TOP, SLUDGE_Y + .004, eInOut(lin(T.vort0, T.drain1, t)));

// surface de l'eau (tourbillon) : renvoie y et laisse dans VS le creux (f) et la phase des bras d'écume (s)
const VS = { f: 0, s: 0, lip: 0 };
const funnelK = depth => clamp(depth / .32 + .12);
function surfY(x, z, t) {
  const lv = level(t);
  VS.f = 0; VS.s = 0; VS.lip = 0;
  if (t < T.yank - .02 || t > T.vortEnd) return lv;
  const dx = x - CX, dz = z - CZ, r2 = dx * dx + dz * dz, depth = lv - SLUDGE_Y;
  const on = sm(T.vort0, T.vort0 + .55, t);
  const A = .34 * on * funnelK(depth);                              // l'entonnoir faiblit quand l'eau devient basse
  const f = A * Math.exp(-r2 / .36);
  let s = 0;
  if (on > 0) {                                                      // bras en spirale logarithmique (s'effacent à la fin)
    const th = Math.atan2(dz, dx), r = Math.sqrt(r2);
    const kd = clamp(depth / .25);
    s = Math.sin(6 * th + 6 * Math.log(r + .12) - 11 * (t - T.vort0)) * on * Math.exp(-r2 / 1.3) * kd * kd;
    // écume au bord de l'entonnoir : anneau cassé qui tourne (couleur seulement)
    const lip = .38 + .25 * kd;
    VS.lip = on * Math.exp(-(((r - lip) / .08) ** 2)) * clamp(.5 + .9 * Math.sin(5 * th - 7 * (t - T.vort0) + 3 * r));
  }
  const dome = .1 * Math.exp(-r2 / .08) * bump(T.yank, T.yank + .32, t);   // la bulle de la bonde soulève la surface
  VS.f = f; VS.s = s;
  return lv - f - .022 * s + dome;
}

// ---------------------------------------------------------------- registres d'effets (remplis au build)
const RINGS = [];    // ronds dans l'eau : { t, x, z, s }
const DROPS = [];    // gouttes balistiques : { t, p, v, yEnd (null = surface de l'eau), s }
const CROWNS = [];   // couronnes d'éclaboussure : { t, x, z, s }
function ringAt(t, x, z, s = 1) { RINGS.push({ t, x, z, s }); RINGS.push({ t: t + .12, x, z, s: s * .62 }); }
// goutte lâchée en p avec la vitesse v ; elle disparaît sous yEnd ; renvoie l'instant d'impact
function dropAt(t, p, v, yEnd, s = 1) {
  DROPS.push({ t, p, v, yEnd, s });
  const y1 = yEnd ?? GREEN_TOP, a = .5 * G, b = v[1], c = p[1] - y1;
  return t + (-b - Math.sqrt(Math.max(0, b * b - 4 * a * c))) / (2 * a);
}
// impact dans l'eau : couronne + ronds + gouttelettes projetées en cercle
// Les gouttes partent en désordre (départ décalé de 0 à 50 ms, rayon et angle variables) pour éviter
// l'effet « collier de perles ». Le surplus de hasard vient de hr() : la suite R() du build reste inchangée.
let SPL = 0;
function splashAt(t, x, z, s = 1, n = 10) {
  CROWNS.push({ t, x, z, s }); ringAt(t, x, z, s * 1.15); SPL++;
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + R(-.25, .25) + (hr(SPL, i, 1) - .5) * .6, sp = R(.5, 1.15) * s, r0 = (.025 + .075 * hr(SPL, i, 2)) * s;
    const vy = R(1.5, 2.6) * Math.sqrt(s) * (.7 + .6 * hr(SPL, i, 4));
    dropAt(t + .05 * hr(SPL, i, 3), [x + Math.cos(a) * r0, GREEN_TOP + .02, z + Math.sin(a) * r0], [Math.cos(a) * sp, vy, Math.sin(a) * sp], null, R(.9, 1.3));
  }
}

// ===========================================================================================================
let root;                                            // groupe de tout ce qui disparaît à 11.6 s
// eau
let wTop, wGeo, wX, wZ, wBase, wDirty = true, wSides = [], puddle, pudR, eye0 = 0;
const NP = 48;
// feuilles, écume flottante, vase
let leafG, leafMesh, leafData = [], scumMesh, scumData = [], wetLeafMesh, sludge, pL, pR, pB, pF, ridges = [], blob;
// bâche
let tarp, tarpB, tGeo, tRest, tU, tV, tCol0, tCol1, tLeafMesh, tLeafIdx = [], tSpill = 0;
// déchets
let junk = [], jets = [];
// plongeoir, échelle, grillage
let board, boardTip, standG, tipStart, tipHitT, ladder, bolts = [], ladderDrips = [], fence, fPanels = [], fPosts = [], fClip, fRoll, sign, signWires;
// bonde, chaîne, bulles, écume, raclette
let drain, plug, chain, bubbleMesh, bubbles = [], squeegee, sqPole;
// effets
let ringPool = [], crownPool = [], dropMesh;

// ===========================================================================================================
export function build() {
  setSeed(101);
  root = group();

  buildFx();
  buildWater();
  buildLeaves();
  buildSludge();
  buildTarp();
  buildJunk();
  buildBoard();
  buildLadder();
  buildFence();
  buildDrain();
  buildSqueegee();
  scheduleSounds();
  SH.drain = drain;                 // grille de bonde au centre du fond (visible jusqu'à 18.3 s)
}

// ===========================================================================================================
// EAU VERTE : surface = disque polaire centré sur la bonde (fin au centre pour le tourbillon). Ce qui dépasse
// du bassin est dans les murs et la dalle : invisible. Côtés = 4 quads (le « bloc » d'eau).
function buildWater() {
  const NRr = 30, NS = 72, RAD = 2.6, pos = [0, 0, 0], idx = [];
  for (let i = 1; i <= NRr; i++) {
    const r = RAD * Math.pow(i / NRr, 1.45);
    for (let j = 0; j < NS; j++) { const a = j / NS * TAU; pos.push(Math.cos(a) * r, 0, Math.sin(a) * r); }
  }
  for (let j = 0; j < NS; j++) idx.push(0, 1 + (j + 1) % NS, 1 + j);
  for (let i = 1; i < NRr; i++) for (let j = 0; j < NS; j++) {
    const a = 1 + (i - 1) * NS + j, b = 1 + (i - 1) * NS + (j + 1) % NS, c = 1 + i * NS + j, d = 1 + i * NS + (j + 1) % NS;
    idx.push(a, b, c, b, d, c);
  }
  const n = pos.length / 3;
  wX = new Float32Array(n); wZ = new Float32Array(n); wBase = new Float32Array(n * 3);
  const base = C(COL.green), algae = C(0x6b7631), dark = C(0x434c20);
  for (let i = 0; i < n; i++) {
    const x = pos[i * 3] + CX, z = pos[i * 3 + 2] + CZ; wX[i] = x; wZ[i] = z;
    pos[i * 3] = x; pos[i * 3 + 1] = GREEN_TOP; pos[i * 3 + 2] = z;
    // taches d'algues (plus claires) et zones sombres le long des murs
    const nA = .5 + .3 * Math.sin(2.3 * x + 1.1) * Math.sin(2.9 * z + .4) + .2 * Math.sin(5.1 * x - 3.7 * z);
    const edge = Math.exp(-Math.min(x - PX0, PX1 - x, z - PZ0, PZ1 - z) / .25);
    _c.copy(base).lerp(algae, clamp((nA - .55) * 2.2)).lerp(dark, clamp(edge) * .55);
    wBase[i * 3] = _c.r; wBase[i * 3 + 1] = _c.g; wBase[i * 3 + 2] = _c.b;
  }
  wGeo = new THREE.BufferGeometry();
  wGeo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  wGeo.setAttribute("color", new THREE.Float32BufferAttribute(wBase.slice(), 3));
  wGeo.setIndex(idx);
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, flatShading: true, roughness: .25, metalness: 0, transparent: true, opacity: .93 });
  wTop = new THREE.Mesh(wGeo, mat); wTop.renderOrder = 2; wTop.receiveShadow = true; wTop.castShadow = false; wTop.frustumCulled = false;
  root.add(wTop);
  // côtés du bloc d'eau (1.5 cm devant les murs, devant les peaux de m2)
  const sideMat = M(0x4b5426, { transparent: true, opacity: .93, side: THREE.DoubleSide, depthWrite: false, roughness: .3 });
  const e = .015;
  for (const [x, z, ry, w] of [[CX, PZ0 + e, 0, 4.2 - 2 * e], [CX, PZ1 - e, 0, 4.2 - 2 * e], [PX0 + e, CZ, Math.PI / 2, 2.6 - 2 * e], [PX1 - e, CZ, Math.PI / 2, 2.6 - 2 * e]]) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), sideMat); s.position.set(x, 0, z); s.rotation.y = ry; s.userData.w = w;
    s.renderOrder = 2; s.castShadow = false; root.add(s); wSides.push(s);
  }
  // dernière flaque (7.30 → 8.06) : anneau irrégulier (l'œil du tourbillon au centre) qui se resserre sur la bonde.
  // Sommets 0..NP-1 : bord extérieur (rayon ~1) ; NP..2NP-1 : bord de l'œil, replacé à chaque image.
  const pp = [], pi = [];
  pudR = [];
  for (let j = 0; j < NP; j++) { const a = j / NP * TAU, r = 1 + .09 * Math.sin(3 * a + 1) + .06 * Math.sin(7 * a + 2) + .05 * (hr(j, 9.1) - .5); pudR.push(r); pp.push(Math.cos(a) * r, 0, Math.sin(a) * r); }
  for (let j = 0; j < NP; j++) { const a = j / NP * TAU; pp.push(Math.cos(a) * .3, 0, Math.sin(a) * .3); }
  for (let j = 0; j < NP; j++) { const a = j, b = (j + 1) % NP; pi.push(a, NP + a, b, b, NP + a, NP + b); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.Float32BufferAttribute(pp, 3)); pg.setIndex(pi);
  // rayon de l'œil à la bascule eau → flaque (même formule que surfY)
  const d0 = level(T.vortEnd) - SLUDGE_Y, A0 = .34 * funnelK(d0);
  eye0 = d0 < A0 ? Math.sqrt(-.36 * Math.log(d0 / A0)) : 0;
  puddle = new THREE.Mesh(pg, M(0x4f5a27, { roughness: .2, transparent: true, opacity: .9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  puddle.renderOrder = 2; puddle.castShadow = false; puddle.receiveShadow = true; root.add(puddle);
}

function updWater(t) {
  const show = t < T.vortEnd;
  wTop.visible = show;
  const lv = level(t);
  for (const s of wSides) {
    s.visible = show && lv - FLOOR > .01;
    s.scale.set(s.userData.w, Math.max(.001, lv - FLOOR), 1); s.position.y = (lv + FLOOR) / 2;
  }
  if (show) {
    const P = wGeo.attributes.position, Cc = wGeo.attributes.color, n = P.count;
    const live = t >= T.yank - .02;
    if (live || wDirty) {          // avant 5.13 la surface est plate : on ne la recalcule qu'une fois
      const deep = C(0x26300f), foamC = C(0xc4c99a);
      for (let i = 0; i < n; i++) {
        const y = live ? surfY(wX[i], wZ[i], t) : GREEN_TOP;
        P.setY(i, y);
        let r = wBase[i * 3], g = wBase[i * 3 + 1], b = wBase[i * 3 + 2];
        if (live) {
          const kd = clamp(VS.f / .26) * .8, ks = Math.max(clamp((VS.s - .45) / .55) * .6, .85 * VS.lip);
          r = lerp(lerp(r, deep.r, kd), foamC.r, ks); g = lerp(lerp(g, deep.g, kd), foamC.g, ks); b = lerp(lerp(b, deep.b, kd), foamC.b, ks);
        }
        Cc.setXYZ(i, r, g, b);
      }
      P.needsUpdate = true; Cc.needsUpdate = true; wDirty = live;
    }
  }
  // flaque finale
  const pk = lin(T.vortEnd, T.puddle1, t);
  puddle.visible = t >= T.vortEnd && pk < 1;
  if (puddle.visible) {
    const r = 2.6 * Math.pow(1 - pk, 1.35) + .02, ri = Math.min(.72, eye0 * (1 - pk) / r);
    const P = puddle.geometry.attributes.position;
    for (let j = 0; j < NP; j++) { const a = j / NP * TAU, q = ri * (1 + .6 * (pudR[j] - 1)); P.setXYZ(NP + j, Math.cos(a) * q, 0, Math.sin(a) * q); }
    P.needsUpdate = true;
    puddle.scale.set(r, 1, r); puddle.position.set(CX, SLUDGE_Y + .0055, CZ); puddle.rotation.y = .4 * t;
    puddle.material.opacity = lerp(.9, .7, pk);
  }
}

// ===========================================================================================================
// FEUILLES ET ÉCUME : dérive lente, puis spirale fermée dans le tourbillon :
//   r(t) = r0 − .25 (t − t0),  θ(t) = θ0 + (ω/.25) ln((r0+.2)/(r(t)+.2)),  disparition sous r = .15 ;
// le temps du tourbillon s'arrête quand l'eau est partie : les feuilles restent posées sur la vase.
function leafGeo() {
  const pts = [[.5, 0], [.17, .25], [-.27, .18], [-.5, 0], [-.27, -.18], [.17, -.25]];
  const pos = [0, -.03, 0]; for (const [x, z] of pts) pos.push(x, .2 * Math.abs(z) - .02, z);
  const idx = []; for (let i = 0; i < 6; i++) idx.push(0, 1 + (i + 1) % 6, 1 + i);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
function pickFree(avoid, m = .12) {                  // point libre dans le bassin, loin des objets listés
  for (let k = 0; k < 60; k++) {
    const x = R(PX0 + m, PX1 - m), z = R(PZ0 + m, PZ1 - m);
    if (avoid.every(([ax, az, ar]) => Math.hypot(x - ax, z - az) > ar)) return [x, z];
  }
  return [R(PX0 + m, PX1 - m), R(PZ0 + m, PZ1 - m)];
}
const AVOID = [[DUCK.float0[0], DUCK.float0[1], .24], [1.2, .62, .5], [1.5, 1.82, .3], [-.42, 1.62, .32]];
function buildLeaves() {
  leafG = leafGeo();
  leafMesh = inst(leafG, M(0xffffff, { side: THREE.DoubleSide, roughness: .75 }), 40, root);
  const cols = [0x9a5a2a, 0xb08a3a, 0x6b4a2e, 0xa86a2c];
  for (let i = 0; i < 40; i++) {
    const [x, z] = pickFree(AVOID);
    leafData.push({ x, z, rot: R(0, TAU), s: R(.1, .15), p1: R(0, TAU), p2: R(0, TAU), w: R(1.3, 2.2), tilt: R(-.15, .15) });
    leafMesh.setColorAt(i, C(cols[i % 4]).offsetHSL(0, 0, R(-.05, .05)));
  }
  leafMesh.count = 40; leafMesh.instanceColor.needsUpdate = true;
  // plaques d'écume pâle
  const sp = [0, 0, 0], si = [], NSC = 11;
  for (let j = 0; j < NSC; j++) { const a = j / NSC * TAU, r = 1 + .25 * (hr(j, 4.4) - .5); sp.push(Math.cos(a) * r, 0, Math.sin(a) * r); }
  for (let j = 0; j < NSC; j++) si.push(0, 1 + (j + 1) % NSC, 1 + j);
  const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3)); sg.setIndex(si);
  scumMesh = inst(sg, M(0xffffff, { roughness: .6, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), 6, root);
  for (let i = 0; i < 6; i++) {
    const [x, z] = pickFree(AVOID.concat(scumData.map(s => [s.x, s.z, .5])), .25);
    scumData.push({ x, z, rot: R(0, TAU), s: R(.13, .22), sx: R(.7, 1.3), p1: R(0, TAU), p2: R(0, TAU), w: R(1.1, 1.6) });
    scumMesh.setColorAt(i, C([0x8e9259, 0x9a9b66, 0x7f8a4c][i % 3]));
  }
  scumMesh.count = 6; scumMesh.instanceColor.needsUpdate = true;
}
// position d'un flotteur (feuille ou écume) à l'instant t ; null s'il a été avalé
function floatPose(L, t, out) {
  const td = Math.min(t, T.vort0);
  let x = L.x + .05 * Math.sin(.31 * td + L.p1), z = L.z + .04 * Math.sin(.27 * td + L.p2), rot = L.rot + .12 * Math.sin(.2 * td + L.p1);
  let shrink = 1;
  if (t > T.vort0) {
    const dx = x - CX, dz = z - CZ, r0 = Math.hypot(dx, dz), th0 = Math.atan2(dz, dx);
    const r = r0 - .25 * (Math.min(t, T.vortEnd) - T.vort0);
    if (r < .15) return null;
    const th = th0 + (L.w / .25) * Math.log((r0 + .2) / (r + .2));
    x = CX + r * Math.cos(th); z = CZ + r * Math.sin(th); rot -= th - th0;
    shrink = lin(.15, .32, r);
    x = clamp(x, PX0 + .05, PX1 - .05); z = clamp(z, PZ0 + .05, PZ1 - .05);
  }
  out.x = x; out.z = z; out.rot = rot; out.k = shrink;
  out.y = Math.max(surfY(x, z, t), SLUDGE_Y + .004) + .004;
  return out;
}
const _fp = {};
function updLeaves(t) {
  // les flotteurs avalés gardent leur indice (échelle nulle) : chaque instance garde sa couleur
  const onL = t < T.gulp1;
  leafMesh.visible = onL;
  if (onL) {
    for (let i = 0; i < leafData.length; i++) {
      const L = leafData[i];
      if (!floatPose(L, t, _fp)) { leafMesh.setMatrixAt(i, ZERO); continue; }
      D.position.set(_fp.x, _fp.y, _fp.z); D.rotation.set(L.tilt, _fp.rot, 0); D.scale.setScalar(L.s * _fp.k);
      D.updateMatrix(); leafMesh.setMatrixAt(i, D.matrix);
    }
    leafMesh.instanceMatrix.needsUpdate = true;
  }
  const onS = t < 7.2;
  scumMesh.visible = onS;
  if (onS) {
    for (let i = 0; i < scumData.length; i++) {
      const S = scumData[i];
      if (!floatPose(S, t, _fp)) { scumMesh.setMatrixAt(i, ZERO); continue; }
      const k = _fp.k * (1 - sm(6.75, 7.15, t));           // l'écume se dissout quand l'eau devient basse
      D.position.set(_fp.x, _fp.y - .001, _fp.z); D.rotation.set(0, _fp.rot, 0); D.scale.set(S.s * S.sx * k + 1e-4, 1, S.s * k + 1e-4);
      D.updateMatrix(); scumMesh.setMatrixAt(i, D.matrix);
    }
    scumMesh.instanceMatrix.needsUpdate = true;
  }
}

// ===========================================================================================================
// VASE DU FOND : peau bosselée brun sombre et luisante + 60 feuilles mouillées. Quatre plans de coupe :
// pL garde x ≥ xL et pR garde x ≤ xR (ils suivent la raclette), pB / pF (z) referment la bande restante sur la bonde.
// Bourrelets de vase poussés devant la lame, puis aspirés par la bonde avec une dernière motte qui tourne.
function buildSludge() {
  pL = new THREE.Plane(V(1, 0, 0), 9); pR = new THREE.Plane(V(-1, 0, 0), 9); pB = new THREE.Plane(V(0, 0, 1), 9); pF = new THREE.Plane(V(0, 0, -1), 9);
  const planes = [pL, pR, pB, pF];
  const g = new THREE.PlaneGeometry(4.2, 2.6, 42, 26); g.rotateX(-Math.PI / 2);
  const P = g.attributes.position, cols = [];
  const base = C(0x4c3f28), wet = C(0x30281a), olive = C(0x50532f), light = C(0x6a5836);
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i) + CX, z = P.getZ(i) + CZ;
    P.setXYZ(i, x, SLUDGE_Y + .003 * Math.sin(9 * x + 2) * Math.sin(11 * z) + .002 * (hr(x * 7, z * 9) - .5), z);
    const n = .5 + .5 * Math.sin(3.3 * x + 1.7 * z + .5) * Math.sin(2.1 * z - 1.3 * x);
    const edge = Math.exp(-Math.min(x - PX0, PX1 - x, z - PZ0, PZ1 - z) / .3);
    _c.copy(base).lerp(wet, clamp(n * 1.4 - .3) * .7).lerp(olive, edge * .6).lerp(light, clamp((hr(x * 3, z * 5) - .8) * 4) * .5);
    cols.push(_c.r, _c.g, _c.b);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
  sludge = new THREE.Mesh(g, M(0xffffff, { vertexColors: true, roughness: .42, clippingPlanes: planes, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  sludge.receiveShadow = true; sludge.castShadow = false; root.add(sludge);
  // feuilles mouillées collées à la vase
  wetLeafMesh = inst(leafGeo(), M(0xffffff, { side: THREE.DoubleSide, roughness: .45, clippingPlanes: planes }), 60, root);
  const wc = [0x5a3a1c, 0x6e4620, 0x4a3218, 0x5d5a2a, 0x7a5024];
  for (let i = 0; i < 60; i++) {
    let x, z; do { x = R(PX0 + .08, PX1 - .08); z = R(PZ0 + .08, PZ1 - .08); } while (Math.hypot(x - CX, z - CZ) < .22);
    D.position.set(x, SLUDGE_Y + .006, z); D.rotation.set(R(-.1, .1), R(0, TAU), 0); D.scale.setScalar(R(.08, .13)); D.updateMatrix();
    wetLeafMesh.setMatrixAt(i, D.matrix); wetLeafMesh.setColorAt(i, C(wc[i % 5]));
  }
  wetLeafMesh.count = 60; wetLeafMesh.instanceMatrix.needsUpdate = true; wetLeafMesh.instanceColor.needsUpdate = true;
  // les feuilles flottantes finissent posées sur la vase : mêmes plans de coupe
  leafMesh.material.clippingPlanes = planes;
  // bourrelets de vase (un par passe) et motte finale, brun plus clair et mouillé pour se détacher de la vase
  const rg = jit(new THREE.CylinderGeometry(1, 1, 1, 8, 16), .12); rg.rotateX(Math.PI / 2);
  const rm = M(0x5e4c30, { roughness: .28, side: THREE.DoubleSide, clippingPlanes: [pB, pF] });
  for (let k = 0; k < 2; k++) { const r = new THREE.Mesh(rg, rm); r.castShadow = false; r.receiveShadow = true; r.visible = false; root.add(r); ridges.push(r); }
  blob = new THREE.Mesh(jit(new THREE.IcosahedronGeometry(1, 2), .05), M(0x5e4c30, { roughness: .25 })); blob.castShadow = false; blob.visible = false; root.add(blob);
}

// position x de la lame de raclette (passe 1 vers +x, passe 2 vers −x)
const xb1 = t => lerp(PX0 + .13, -.17, sm(T.sq0, T.sq1, t));
const xb2 = t => lerp(PX1 - .13, .17, sm(T.sq2a, T.sq2, t));
function updSludge(t) {
  const on = t < T.gulp1;
  sludge.visible = wetLeafMesh.visible = on;
  // la vase disparaît derrière la lame ; à la fin la bande restante se referme sur la bonde
  const g = eInOut(lin(T.gulp0, T.gulp0 + .26, t));
  const xL = t < T.sq0 ? -9 : xb1(t) - .01, xR = t < T.sq2a ? 9 : xb2(t) + .01;
  pL.constant = -lerp(xL, CX - .05, g); pR.constant = lerp(xR, CX + .05, g);
  pB.constant = -lerp(PZ0 - .1, CZ - .05, g); pF.constant = lerp(PZ1 + .1, CZ + .05, g);
  // bourrelets devant la lame (coupés par pB / pF : ils filent vers la bonde avec la bande)
  for (let k = 0; k < 2; k++) {
    const r = ridges[k], t0 = k ? T.sq2a : T.sq0, t1 = k ? T.sq2 : T.sq1, sgn = k ? -1 : 1;
    r.visible = on && t >= t0 + .04 && g < .97;
    if (!r.visible) continue;
    const p = lin(t0, t1, t), xb = k ? xb2(t) : xb1(t), rad = .035 + .085 * Math.sqrt(p);
    r.position.set(xb + sgn * (.03 + rad * .75), SLUDGE_Y + rad * .2, CZ);
    r.scale.set(rad, rad * .6, 2.3);
  }
  // motte finale sur la bonde : se forme pendant que la bande se referme, tourne, puis s'enfonce
  const e = lin(T.gulp0 + .2, T.gulp1, t), bk = sm(T.gulp0 + .08, T.gulp0 + .22, t) * (1 - eIn(e));
  blob.visible = on && bk > .01;
  if (blob.visible) {
    blob.position.set(CX, SLUDGE_Y + .01 - .05 * e, CZ); blob.rotation.set(0, 10 * (t - T.gulp0) + 6 * eIn(e), 0);
    blob.scale.set(.2 * bk, .085 * bk, .2 * bk);
  }
}

// ===========================================================================================================
// BÂCHE BLEUE DÉCHIRÉE : grille 17×25 posée sur les margelles gauche/arrière/avant, affaissée vers le bord
// déchiré qui trempe dans l'eau ; trou, bord en dents de scie, flaque sombre, 6 feuilles. Dessus bleu, dessous
// gris-bleu taché de vase (deux maillages qui partagent les positions) : le décollement se lit tout de suite.
// 2.00 → 2.48 : décollement en rouleau depuis le coin avant droit (charnière diagonale qui avance) ;
// 2.38 → 3.20 : la bâche bascule sur son bord gauche comme une page, claque, puis file hors champ à gauche.
const TX0 = PX0 - .26, TX1 = -.72, TZ0 = PZ0 - .22, TZ1 = PZ1 + .22, NU = 16, NV = 24;
const PV = [TX0, .08, CZ];                                       // pivot de la bascule (bord gauche)
const DD = (() => { const dx = TX0 - TX1, dz = TZ0 - TZ1, l = Math.hypot(dx, dz); return [dx / l, dz / l]; })();
const TAXIS = V(.12, 0, 1).normalize();
function tarpRestY(x, z) {
  const b = Math.pow(Math.sin(Math.PI * clamp((z - PZ0) / (PZ1 - PZ0))), .8);
  const dl = x - PX0, a = dl > 0 ? 1 - Math.exp(-dl / .5) : 0;
  return lerp(.072, .014, b) - .36 * a * b;
}
function buildTarp() {
  const n = (NU + 1) * (NV + 1);
  tRest = new Float32Array(n * 3); tU = new Float32Array(n); tV = new Float32Array(n);
  tCol0 = new Float32Array(n * 3); tCol1 = new Float32Array(n * 3);
  const colB = new Float32Array(n * 3);
  const blue = C(COL.tarp), dirty = C(0x2f5a7e), grime = C(0x55636a), slime = C(0x4a6040), wetC = C(0x2b3a37);
  const under = C(0x8aa1ae), underDirt = C(0x6f7f80), underSlime = C(0x5d6436);
  const PUD = [-1.62, 1.05];
  for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
    const k = j * (NU + 1) + i, u = i / NU, v = j / NV;
    let x = lerp(TX0, TX1, u), z = lerp(TZ0, TZ1, v);
    if (i === NU) x -= .22 * hr(j, 1.7);                          // bord déchiré en dents de scie
    if (i === NU - 1) x -= .07 * hr(j, 2.9);
    x += .012 * (hr(i, j, 5.1) - .5); z += .012 * (hr(i, j, 6.3) - .5);
    const y = tarpRestY(x, z) + .014 * (hr(i, j, 3.3) - .5);     // plis
    tRest[k * 3] = x; tRest[k * 3 + 1] = y; tRest[k * 3 + 2] = z; tU[k] = u; tV[k] = v;
    // dessus : bleu fatigué, salissures, bord vaseux (ce qui trempe), flaque sombre (qui se vide au décollement)
    const nD = .5 + .25 * Math.sin(3.1 * x + 1.7 * z) + .25 * Math.sin(5.3 * z - 2.2 * x + 1.1);
    _c.copy(blue).lerp(dirty, clamp(nD) * .45).lerp(grime, clamp((nD - .7) * 3) * .5).lerp(slime, clamp((-.12 - y) / .15) * .8);
    tCol1[k * 3] = _c.r; tCol1[k * 3 + 1] = _c.g; tCol1[k * 3 + 2] = _c.b;
    const dp = Math.hypot((x - PUD[0]) / 1.2, z - PUD[1]) + .05 * Math.sin(9 * x + 7 * z);
    _c.lerp(wetC, clamp((.36 - dp) / .1) * .7);
    tCol0[k * 3] = _c.r; tCol0[k * 3 + 1] = _c.g; tCol0[k * 3 + 2] = _c.b;
    // dessous : gris-bleu, taché, vaseux là où il trempait
    _c.copy(under).lerp(underDirt, clamp(1 - nD) * .5).lerp(underSlime, clamp((-.05 - y) / .12) * .9);
    colB[k * 3] = _c.r; colB[k * 3 + 1] = _c.g; colB[k * 3 + 2] = _c.b;
  }
  const idx = [];
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
    if (i === NU - 1 && hr(j, 4.4) < .33) continue;               // lambeaux
    if (((i - 10.5) / 1.5) ** 2 + ((j - 15) / 2.3) ** 2 < 1) continue;   // trou
    const a = j * (NU + 1) + i, b = a + 1, c = a + NU + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);                                    // faces orientées vers le haut (+y)
  }
  tGeo = new THREE.BufferGeometry();
  tGeo.setAttribute("position", new THREE.Float32BufferAttribute(tRest.slice(), 3));
  tGeo.setAttribute("color", new THREE.Float32BufferAttribute(tCol0.slice(), 3));
  tGeo.setIndex(idx);
  tarp = new THREE.Mesh(tGeo, M(0xffffff, { vertexColors: true, roughness: .7, shadowSide: THREE.DoubleSide }));
  tarp.castShadow = true; tarp.receiveShadow = true; tarp.frustumCulled = false; root.add(tarp);
  const gB = new THREE.BufferGeometry();
  gB.setAttribute("position", tGeo.attributes.position);         // même tampon de positions que le dessus
  gB.setAttribute("color", new THREE.Float32BufferAttribute(colB, 3));
  gB.setIndex(idx);
  tarpB = new THREE.Mesh(gB, M(0xffffff, { vertexColors: true, side: THREE.BackSide, roughness: .85 }));
  tarpB.castShadow = false; tarpB.receiveShadow = true; tarpB.frustumCulled = false; root.add(tarpB);
  // instant où la charnière atteint la flaque (elle se vide alors dans le bassin)
  const qP = (PUD[0] - TX1) * DD[0] + (PUD[1] - TZ1) * DD[1];
  tSpill = T.tarp0 + (T.rip1 - T.tarp0) * Math.pow(Math.min(1, qP / 2.1), 1 / 1.3);
  // 6 feuilles collées à la bâche (elles suivent ses sommets)
  tLeafMesh = inst(leafG, leafMesh.material, 6, root);
  const tc = [0x8a5226, 0xa8803a, 0x6b4a2e];
  for (let k = 0; k < 6; k++) {
    const i = 2 + Math.floor(R(0, 11)), j = 3 + Math.floor(R(0, 18));
    tLeafIdx.push({ v: j * (NU + 1) + i, rot: R(0, TAU), s: R(.1, .14) }); tLeafMesh.setColorAt(k, C(tc[k % 3]));
  }
  tLeafMesh.instanceColor.needsUpdate = true;
  // gouttes : le bord trempé qui se soulève, puis la flaque qui se vide dans le bassin
  for (let k = 0; k < 16; k++) {
    const t0 = T.tarp0 + .08 + .022 * k, j = 2 + Math.floor(hr(k, 7) * 20), vi = j * (NU + 1) + NU - Math.floor(hr(k, 8) * 3);
    const p = tarpVert(vi, t0, []);
    if (p[1] > GREEN_TOP + .02) dropAt(t0, p, [R(-.2, .2), R(-.4, .2), R(-.2, .2)], null, R(.8, 1.2));
  }
  for (let k = 0; k < 12; k++) {
    const t0 = tSpill + .02 * k, q = tarpVertNear(PUD[0] + R(-.2, .2), PUD[1] + R(-.25, .25), t0);
    dropAt(t0, q, [-DD[0] * .7 + R(-.2, .2), R(.2, .6), -DD[1] * .7 + R(-.2, .2)], inPool(q[0], q[2], .1) ? null : 0, R(1, 1.4));
  }
}
// position déformée du sommet k à l'instant t (décollement + bascule + envol)
function tarpVert(k, t, out) {
  let x = tRest[k * 3], y = tRest[k * 3 + 1], z = tRest[k * 3 + 2];
  const u = tU[k], v = tV[k];
  y += .014 * u * u * Math.sin(7.3 * t + 4.1 * v + 1.3 * u);                 // le bord libre ondule
  const kp = lin(T.tarp0, T.rip1, t);
  if (kp > 0) {                                                               // rouleau qui avance le long de DD
    const hq = 2.1 * Math.pow(kp, 1.3), Rc = .09 + .1 * kp;
    const s = hq - ((x - TX1) * DD[0] + (z - TZ1) * DD[1]);
    if (s > 0) {
      const hx = x + s * DD[0], hz = z + s * DD[1], hy = tarpRestY(hx, hz), PM = 2.8, phi = s / Rc;
      let a, b;
      if (phi <= PM) { a = Rc * Math.sin(phi); b = Rc * (1 - Math.cos(phi)); }
      else { const L = s - Rc * PM; a = Rc * Math.sin(PM) + L * Math.cos(PM); b = Rc * (1 - Math.cos(PM)) + L * Math.sin(PM); }
      x = hx - a * DD[0]; z = hz - a * DD[1]; y = Math.max(hy, 0) + b;
    }
  }
  const w = lin(T.whip0, T.tarp1, t);
  if (w > 0) {
    const ew = eIn(w), fl = (.3 + u) * Math.min(1, w * 4);
    y += .16 * fl * Math.sin(12 * t - 7 * v + 3 * u);                       // la bâche claque
    _v.set(x - PV[0], y - PV[1], z - PV[2]).multiplyScalar(1 - .4 * ew);
    _qa.setFromAxisAngle(TAXIS, 2.5 * sm(0, .75, w)); _v.applyQuaternion(_qa);   // bascule vers la gauche
    x = PV[0] + _v.x - .7 * w - 3.6 * ew; y = PV[1] + _v.y + 1.3 * sm(.15, .8, w) + .4 * ew; z = PV[2] + _v.z + .3 * w + 1.2 * ew;
    y = Math.max(y, .02);
  }
  out[0] = x; out[1] = y; out[2] = z; return out;
}
function tarpVertNear(x, z, t) {                    // sommet de la bâche le plus proche d'un point (au build)
  let best = 0, bd = 1e9;
  for (let k = 0; k < tU.length; k++) { const d = Math.hypot(tRest[k * 3] - x, tRest[k * 3 + 2] - z); if (d < bd) { bd = d; best = k; } }
  return tarpVert(best, t, []);
}
const _tv = [0, 0, 0];
function updTarp(t) {
  const show = t < T.tarp1;
  tarp.visible = tarpB.visible = show; tLeafMesh.count = show ? 6 : 0;
  if (!show) return;
  const P = tGeo.attributes.position, Cc = tGeo.attributes.color, n = P.count, spill = sm(tSpill, tSpill + .18, t);
  for (let k = 0; k < n; k++) {
    tarpVert(k, t, _tv); P.setXYZ(k, _tv[0], _tv[1], _tv[2]);
    Cc.setXYZ(k, lerp(tCol0[k * 3], tCol1[k * 3], spill), lerp(tCol0[k * 3 + 1], tCol1[k * 3 + 1], spill), lerp(tCol0[k * 3 + 2], tCol1[k * 3 + 2], spill));
  }
  P.needsUpdate = true; Cc.needsUpdate = true;
  const w = lin(T.whip0, T.tarp1, t), sc = 1 - .4 * eIn(w), tw = 2.5 * sm(0, .75, w);
  for (let k = 0; k < 6; k++) {
    const L = tLeafIdx[k]; tarpVert(L.v, t, _tv);
    D.position.set(_tv[0], _tv[1] + .008, _tv[2]); D.rotation.set(0, L.rot, tw); D.scale.setScalar(L.s * sc); D.updateMatrix();
    tLeafMesh.setMatrixAt(k, D.matrix);
  }
  tLeafMesh.instanceMatrix.needsUpdate = true;
}

// ===========================================================================================================
// DÉCHETS : caddie couché à moitié coulé, cône orange flottant, chaise blanche à l'envers (pieds en l'air).
// Sortie : monte de 1 m hors de l'eau (0.28 s, gerbe + ronds), se tortille, puis vol balistique hors champ en tournant.
function buildTrolley() {
  const g = group(0, 0, 0, root), metal = M(0x9aa0a6, { metalness: .55, roughness: .45 }), rust = M(0x8a6c52, { metalness: .3, roughness: .7 });
  const L = .8, Wd = .52, y0 = .36, y1 = .92, b = .022, list = [], lr = [];
  // panier : arêtes, montants, barreaux des flancs
  for (const z of [-Wd / 2, Wd / 2]) {
    list.push(place(new THREE.BoxGeometry(L, b, b), 0, y1, z), place(new THREE.BoxGeometry(L * .9, b, b), .04, y0, z));
    for (const x of [-L / 2, -L / 6, L / 6, L / 2]) list.push(place(new THREE.BoxGeometry(b, y1 - y0, b), x * (x > 0 ? .92 : 1), (y0 + y1) / 2, z));
    (z > 0 ? lr : list).push(place(new THREE.BoxGeometry(L, b * .8, b * .8), 0, (y0 + y1) / 2, z));
  }
  for (const x of [-L / 2, L / 2]) list.push(place(new THREE.BoxGeometry(b, b, Wd), x * (x > 0 ? .92 : 1), y0, 0), place(new THREE.BoxGeometry(b, b, Wd), x, y1, 0));
  for (const z of [-.13, 0, .13]) list.push(place(new THREE.BoxGeometry(b * .8, (y1 - y0) * .95, b * .8), L / 2 * .97, (y0 + y1) / 2, z, 0, 0, .1));
  for (const x of [-.2, .05, .25]) list.push(place(new THREE.BoxGeometry(b * .8, b * .8, Wd), x, y0, 0));
  // châssis et poignée
  for (const z of [-.18, .18]) { list.push(place(new THREE.BoxGeometry(.78, .03, .03), 0, .12, z)); lr.push(place(new THREE.BoxGeometry(.03, .26, .03), -.36, .25, z, 0, 0, .25)); }
  for (const z of [-.24, .24]) list.push(place(new THREE.BoxGeometry(.03, .3, .03), -L / 2 - .05, y1 + .02, z, 0, 0, .35));
  mk(mergeGeometries(list), metal, 0, 0, 0, g); mk(mergeGeometries(lr), rust, 0, 0, 0, g);
  const grip = cyl(.026, .026, .56, 8, M(0xc0392b, { roughness: .5 }), -L / 2 - .1, y1 + .15, 0, g); grip.rotation.x = Math.PI / 2;
  const wheels = [];
  for (const [x, z] of [[-.33, -.2], [-.33, .2], [.33, -.2], [.33, .2]]) wheels.push(place(new THREE.CylinderGeometry(.06, .06, .04, 10), x, .06, z, Math.PI / 2));
  mk(mergeGeometries(wheels), M(0x1e1e1e, { roughness: .8 }), 0, 0, 0, g);
  g.userData.jetPts = [V(.1, y0, -.12), V(-.15, y0, .1)];   // points d'où l'eau s'écoule du panier
  return g;
}
function buildChair() {
  const g = group(0, 0, 0, root), list = [];
  list.push(place(new THREE.BoxGeometry(.44, .035, .42), 0, .42, 0));
  list.push(place(new THREE.BoxGeometry(.44, .42, .035), 0, .64, -.2, -.14));
  for (const [x, z] of [[-.19, -.18], [.19, -.18], [-.19, .18], [.19, .18]]) list.push(place(new THREE.BoxGeometry(.045, .44, .045), x * 1.08, .21, z * 1.08, z > 0 ? .07 : -.07, 0, x > 0 ? -.07 : .07));
  for (const x of [-.225, .225]) { list.push(place(new THREE.BoxGeometry(.045, .03, .38), x, .6, 0)); list.push(place(new THREE.BoxGeometry(.04, .18, .04), x, .51, .16)); }
  mk(mergeGeometries(list), M(0xe4e2d8, { roughness: .55 }), 0, 0, 0, g);
  return g;
}
function buildCone() {
  const g = group(0, 0, 0, root);
  mk(new THREE.ConeGeometry(.16, .46, 12), M(0xe8642a, { roughness: .6 }), 0, .27, 0, g);
  mk(new THREE.CylinderGeometry(.102, .125, .09, 12), M(0xf2f0ea, { roughness: .5 }), 0, .25, 0, g);
  box(.36, .045, .36, M(0x2a2a2a, { roughness: .8 }), 0, .022, 0, g);
  return g;
}
function buildJunk() {
  // repos : position, rotation (Euler), instant de sortie, vitesse de vol, rotation de vol, flottement
  const defs = [
    { o: buildChair(), p: [-.42, .175, 1.62], r: [Math.PI + .12, .6, .1], te: T.chair, v: [-3.9, 3.4, 2.6], w: [4, 5, 2], bob: .012, drops: 30, sp: 1.0 },
    { o: buildCone(), p: [1.5, -.19, 1.82], r: [.25, -.4, 1.32], te: T.cone, v: [4.1, 3.3, -1.2], w: [7, 2, 5], bob: .014, drops: 18, sp: .8 },
    { o: buildTrolley(), p: [1.2, -.33, .62], r: [1.2, .55, .18], te: T.trolley, v: [3.6, 3.7, -2.6], w: [-2.5, 3, 4.5], bob: 0, drops: 34, sp: 1.35 },
  ];
  for (const J of defs) {
    J.ph = R(0, TAU); junk.push(J);
    splashAt(J.te + .03, J.p[0], J.p[2], J.sp, 8);
    // gouttes qui tombent de l'objet pendant la montée et le début du vol
    for (let i = 0; i < J.drops; i++) {
      const t0 = J.te + .05 + .62 * Math.pow(i / J.drops, 1.25), a = junkPose(J, t0), b = junkPose(J, t0 + .01);
      if (!a.vis) continue;
      const vx = (b.p[0] - a.p[0]) * 100, vy = (b.p[1] - a.p[1]) * 100, vz = (b.p[2] - a.p[2]) * 100;
      const p = [a.p[0] + R(-.2, .2), a.p[1] + R(-.2, .05), a.p[2] + R(-.2, .2)];
      const v = [vx * .45 + R(-.3, .3), vy * .3 + R(-.4, .1), vz * .45 + R(-.3, .3)];
      // la goutte retombe dans le bassin (surface de l'eau) ou sur l'herbe (y = 0)
      const tl = Math.max(.05, (v[1] + Math.sqrt(v[1] * v[1] + 2 * 9.8 * Math.max(.01, p[1] - GREEN_TOP))) / 9.8);
      dropAt(t0, p, v, inPool(p[0] + v[0] * tl, p[2] + v[2] * tl, .05) ? null : 0, R(.9, 1.3));
    }
  }
  // filets d'eau qui s'écoulent du panier du caddie
  const jm = M(0xb6c39a, { transparent: true, opacity: .55, roughness: .2 });
  for (let k = 0; k < 2; k++) { const j = new THREE.Mesh(new THREE.CylinderGeometry(1, .7, 1, 6, 1, true), jm); j.castShadow = false; j.renderOrder = 2; j.visible = false; root.add(j); jets.push(j); }
}
function junkPose(J, t, out = { p: [0, 0, 0], r: [0, 0, 0], s: 1, vis: true }) {
  const a = t - J.te;
  out.vis = true; out.s = 1;
  if (a < 0) {
    out.p[0] = J.p[0]; out.p[1] = J.p[1] + J.bob * Math.sin(1.3 * t + J.ph); out.p[2] = J.p[2];
    out.r[0] = J.r[0] + J.bob * 2 * Math.sin(1.1 * t + J.ph); out.r[1] = J.r[1]; out.r[2] = J.r[2] + J.bob * 2 * Math.sin(.9 * t);
    return out;
  }
  const rise = eOut(Math.min(1, a / .28));
  out.p[0] = J.p[0]; out.p[1] = J.p[1] + 1.0 * rise; out.p[2] = J.p[2];
  for (let i = 0; i < 3; i++) out.r[i] = J.r[i] * (1 - .3 * rise);
  out.r[1] += .5 * Math.sin(a * 9) * Math.exp(-a * 6);                         // se tortille en sortant
  if (a >= .28) {
    const b = a - .28;
    if (b > .78) { out.vis = false; return out; }
    const q = ball([J.p[0], J.p[1] + 1, J.p[2]], J.v, b, G * .85);
    out.p[0] = q[0]; out.p[1] = q[1]; out.p[2] = q[2];
    for (let i = 0; i < 3; i++) out.r[i] += J.w[i] * b;
    out.s = 1 - .35 * b;
  }
  return out;
}
const _jp = { p: [0, 0, 0], r: [0, 0, 0], s: 1, vis: true };
function updJunk(t) {
  for (const J of junk) {
    junkPose(J, t, _jp);
    J.o.visible = _jp.vis && t < J.te + 1.1;
    J.o.position.set(..._jp.p); J.o.rotation.set(..._jp.r); J.o.scale.setScalar(_jp.s);
  }
  // filets sous le caddie pendant qu'il sort de l'eau
  const tr = junk[2], k = lin(T.trolley + .05, T.trolley + .45, t), on = t > T.trolley + .05 && k < 1;
  for (let i = 0; i < 2; i++) {
    const j = jets[i]; j.visible = on;
    if (!on) continue;
    tr.o.updateMatrixWorld(); _v.copy(tr.o.userData.jetPts[i]); tr.o.localToWorld(_v);
    const h = Math.max(.02, _v.y - GREEN_TOP), r = .028 * (1 - k) * (1 + .3 * Math.sin(40 * t + i));
    j.position.set(_v.x, _v.y - h / 2, _v.z); j.scale.set(r, h, r);
  }
}

// ===========================================================================================================
// PLONGEOIR FISSURÉ au milieu du grand côté arrière (visible en S1 et en S2) : socle rouillé sur un plot béton,
// planche le long de +z au-dessus de l'eau, bout fendu (qui casse à 0.30). Pivot au bord avant du socle.
const BX = -.35, BZ = -.80, PIV = [BX, .43, BZ + .2], CRACK = .78;
function boardShapes() {
  const crack = [[.18, CRACK - .02], [.1, CRACK + .025], [.04, CRACK - .02], [-.03, CRACK + .03], [-.1, CRACK - .015], [-.18, CRACK + .02]];
  const main = new THREE.Shape(); main.moveTo(-.18, -.45); main.lineTo(.18, -.45);
  for (const [x, z] of crack) main.lineTo(x, z);
  main.lineTo(-.18, -.45);
  const tip = new THREE.Shape(); tip.moveTo(-.18, crack[5][1]);
  for (let i = crack.length - 1; i >= 0; i--) tip.lineTo(crack[i][0], crack[i][1]);
  tip.lineTo(.18, 1.08); tip.quadraticCurveTo(.18, 1.15, .1, 1.15); tip.lineTo(-.1, 1.15); tip.quadraticCurveTo(-.18, 1.15, -.18, 1.08); tip.lineTo(-.18, crack[5][1]);
  // la forme est dessinée dans (x, z) ; l'extrusion se fait selon +z : on bascule pour que l'épaisseur soit en y
  const ex = s => { const g = new THREE.ExtrudeGeometry(s, { depth: .06, bevelEnabled: false }); g.rotateX(Math.PI / 2); g.translate(0, .06, 0); return g; };
  return [ex(main), ex(tip)];
}
function buildBoard() {
  // socle (plot béton + caisson rouillé + barre d'appui)
  standG = group(BX, 0, BZ - .26, root);                         // pivot de basculement : arête arrière du plot
  box(.52, .09, .52, M(0x8d8a82), 0, .045, .26, standG);
  box(.4, .31, .4, M(COL.rust, { roughness: .8, metalness: .2 }), 0, .245, .26, standG);
  box(.4, .03, .4, M(0x6e3a26, { roughness: .8 }), 0, .385, .26, standG).castShadow = false;
  box(.38, .03, .06, M(0x3a2a20), 0, .415, .43, standG);
  // planche
  board = group(...PIV, root);
  const [gm, gt] = boardShapes(), bm = M(0xc9c2b0, { roughness: .7 });
  mk(gm, bm, 0, 0, 0, board);
  box(.3, .008, .95, M(0x9d978a, { roughness: .95 }), 0, .062, .2, board).castShadow = false;   // revêtement antidérapant
  for (const x of [-.11, .11]) cyl(.018, .018, .012, 8, M(0x3a3a3a), x, .066, -.38, board).castShadow = false;   // boulons arrière
  // bout fissuré (groupe pivotant sur la fissure)
  boardTip = group(0, 0, CRACK, board);
  gt.translate(0, 0, -CRACK); mk(gt, bm, 0, 0, 0, boardTip);
  mk(new THREE.BoxGeometry(.22, .004, .05).translate(0, .061, .12), M(0x8f897c), 0, 0, 0, boardTip).castShadow = false;
  // chute du morceau : formule fermée, impact calculé au build (gerbe, ronds, son)
  tipStart = tipPoseAt(T.snap);
  let ht = T.snap; while (ht < T.snap + 1 && tipFall(ht).p[1] > GREEN_TOP + .04) ht += .002;
  tipHitT = ht;
  const f = tipFall(ht);
  splashAt(ht, f.p[0], f.p[2] + .08, 1.0, 12);
}
// angle (rotation.x) de la planche : affaissement + secousse de la cassure + boing + dernière flexion
function boardAngle(t) {
  let a = .04;
  if (t >= T.snap && t < T.snap + .3) a -= .045 * Math.sin(45 * (t - T.snap)) * Math.exp(-(t - T.snap) * 14);
  if (t >= T.twang && t < T.twang + 3) a -= .15 * Math.exp(-2.6 * (t - T.twang)) * Math.sin(TAU * 3.6 * (t - T.twang));
  if (t >= T.flex) a += .26 * Math.exp(-1.2 * (t - T.flex)) * Math.sin(TAU * 3 * (t - T.flex)) * sm(T.flex, T.flex + .04, t);
  return a;
}
const TIP_BEND = .1;
function tipPoseAt(t) {                               // pose du bout encore attaché (monde)
  const a = boardAngle(t);
  return { p: [PIV[0], PIV[1] - CRACK * Math.sin(a), PIV[2] + CRACK * Math.cos(a)], rx: a + TIP_BEND };
}
const TIP_V = [.15, -1.0, .6], TIP_W = 7;             // vitesse et rotation du morceau qui tombe
function tipFall(t) {
  const s = t - T.snap;
  return { p: ball(tipStart.p, TIP_V, s), rx: tipStart.rx + TIP_W * s };
}
function updBoard(t) {
  // socle : bascule en arrière (10.92 → 11.15) puis sort à droite en culbutant, sous la pastille (11.15 → 11.45)
  const kt = eIn(lin(T.snap2 + .02, T.snap2 + .25, t)), ko = lin(T.snap2 + .25, T.snap2 + .55, t);
  standG.visible = ko < 1;
  standG.rotation.set(-Math.PI / 2 * kt, 3.2 * ko, 0);            // y local (= -z monde une fois couché) : culbute vers la droite
  standG.position.set(BX + 2.8 * ko, .7 * 4 * ko * (1 - ko), BZ - .26 + .6 * ko);
  standG.scale.setScalar(1 - .3 * eIn(ko));
  // planche : en place (boing), puis arrachée au socle et projetée hors champ à droite en tournoyant
  if (t < T.snap2) {
    board.visible = true;
    board.position.set(...PIV); board.rotation.set(boardAngle(t), 0, 0); board.scale.setScalar(1);
  } else {
    const s = t - T.snap2, q = ball(PIV, [3.4, 4.0, -3.0], s);
    board.visible = s < .5;
    board.position.set(...q); board.rotation.set(boardAngle(T.snap2) - 10 * s, 2.5 * s, 2 * s); board.scale.setScalar(1 - .5 * eIn(s / .5));
  }
  // bout : attaché (avant 0.30), puis chute, puis coule dans l'eau trouble
  if (t < T.snap) {
    boardTip.visible = true; boardTip.position.set(0, 0, CRACK); boardTip.rotation.set(TIP_BEND, 0, 0);
  } else {
    const f = tipFall(Math.min(t, tipHitT)), sink = Math.max(0, t - tipHitT);
    boardTip.visible = sink < .6;
    if (boardTip.visible) {                            // pose voulue dans le monde, ramenée dans le repère de la planche
      board.updateMatrixWorld();
      _v.set(f.p[0], f.p[1] - .35 * sink, f.p[2] + .1 * sink);
      board.worldToLocal(_v); boardTip.position.copy(_v);
      boardTip.rotation.set(f.rx - board.rotation.x + 1.5 * sink, 0, 0);
    }
  }
}

// ===========================================================================================================
// ÉCHELLE ROUILLÉE sur le grand côté arrière (x = .7) : deux montants courbés par-dessus la margelle,
// 3 marches, 2 platines vissées (4 boulons). 10.30 : les boulons se dévissent et sautent ; 10.55 : elle s'envole.
const LX = .7;
function buildLadder() {
  ladder = group(LX, 0, PZ0, root);
  const rm = M(COL.rust, { roughness: .65, metalness: .3 }), dm = M(0x6a3422, { roughness: .8, metalness: .2 });
  const rails = [];
  for (const sx of [-.22, .22]) {
    const pts = [[-1.08, .12], [-.55, .12], [-.02, .12], [.13, .09], [.2, -.03], [.16, -.15], [.09, -.22], [.072, -.24]].map(([y, z]) => V(sx, y, z));
    rails.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, .025, 6));
  }
  mk(mergeGeometries(rails), rm, 0, 0, 0, ladder);
  const steps = [];
  for (const y of [-.86, -.57, -.28]) steps.push(place(new THREE.BoxGeometry(.44, .03, .1), 0, y, .12));
  mk(mergeGeometries(steps), dm, 0, 0, 0, ladder);
  // platines + boulons
  const pm = M(0x5a3a2a, { roughness: .7, metalness: .3 }), bm = M(0x4d4842, { roughness: .5, metalness: .6 });
  for (const sx of [-.22, .22]) {
    box(.12, .012, .1, pm, sx, .066, -.24, ladder).castShadow = false;
    for (const dx of [-.038, .038]) { const b = cyl(.02, .02, .026, 6, bm, sx + dx, .085, -.24, ladder); b.castShadow = false; bolts.push(b); }
  }
  // gouttes qui tombent du haut des montants dans l'eau (1.30 et 1.75)
  for (const [tl, sx] of [[1.30, .22], [1.75, -.22]]) {
    const p = [LX + sx, .1, PZ0 + .12], fall = Math.sqrt(2 * (p[1] - GREEN_TOP) / 9.8);
    dropAt(tl - fall, p, [0, 0, 0], null, 1.2); ringAt(tl, p[0], p[2], .6);
    ladderDrips.push(tl);
  }
}
function updLadder(t) {
  // boulons : tournent de plus en plus vite et montent, sautent l'un après l'autre
  for (let i = 0; i < 4; i++) {
    const b = bolts[i], sx = i < 2 ? -.22 : .22, dx = i % 2 ? .038 : -.038, tp = T.bolts + .06 + .06 * i;
    const spin = Math.max(0, t - (T.bolts - .08));
    if (t < tp) {
      b.visible = true; b.position.set(sx + dx, .085 + .02 * clamp(spin / (tp - T.bolts + .08)), -.24);
      b.rotation.set(0, 30 * spin * spin + 12 * spin, 0); b.scale.setScalar(1);
    } else {
      const s = t - tp, q = ball([sx + dx, .105, -.24], [dx * 12, 2.2, -.6 - .3 * i], s);
      b.visible = s < .5; b.position.set(...q); b.rotation.set(14 * s, 30 * s, 9 * s); b.scale.setScalar(1 - eIn(lin(.3, .5, s)));
    }
  }
  // l'échelle saute (+1.1 m), oscille, puis file hors champ à droite en basculant
  const k1 = eOut(lin(T.lift, T.lift + .2, t)), k2 = eIn(lin(T.lift + .13, T.lift + .43, t)), s = Math.max(0, t - T.lift);
  ladder.visible = t < T.lift + .43;
  ladder.position.set(LX + 2.8 * k2, 1.1 * k1 + .6 * k2, PZ0 - 2.0 * k2);
  ladder.rotation.set(-.15 * k1 - .8 * k2, .15 * Math.sin(14 * s) * Math.exp(-5 * s) * (t > T.lift ? 1 : 0), -.9 * k2);
  ladder.scale.setScalar(1 - .4 * k2);
}

// ===========================================================================================================
// GRILLAGE + PANNEAU « PISCINE » derrière le bassin (hors champ en S2, vérifié par projection : démontage en S1).
// Le rouleau avance de gauche à droite, avale le grillage (plan de coupe) et les poteaux ; la pancarte tombe à plat.
const FC = [-.6, -1.75], FROT = .16, FDIR = [Math.cos(FROT), -Math.sin(FROT)];
const POSTS_X = [-1.5, 0, 1.5], SIGN_X = .75;
const rollK = k => .45 * k * k + .55 * k;                        // avance du rouleau (accélère)
const rollX = t => lerp(POSTS_X[0], POSTS_X[2], rollK(lin(T.roll0, T.roll1, t)));
const postT = x => { const u = (x - POSTS_X[0]) / (POSTS_X[2] - POSTS_X[0]), k = (-.55 + Math.sqrt(.3025 + 1.8 * u)) / .9; return T.roll0 + (T.roll1 - T.roll0) * k; };
function meshCanvas(bg) {                             // losanges du grillage (fond transparent ou opaque)
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d");
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, 128, 128); }
  g.strokeStyle = bg ? "rgba(70,74,72,1)" : "rgba(226,229,226,1)"; g.lineWidth = 5; g.lineCap = "round";
  for (let a = -128; a <= 256; a += 64) {
    g.beginPath(); g.moveTo(a, 0); g.lineTo(a + 128, 128); g.stroke();
    g.beginPath(); g.moveTo(a, 128); g.lineTo(a + 128, 0); g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function signTex() {
  const c = document.createElement("canvas"); c.width = 512; c.height = 160; const g = c.getContext("2d");
  g.fillStyle = "#e7e3d4"; g.fillRect(0, 0, 512, 160);
  for (let i = 0; i < 34; i++) {                       // taches de rouille et de crasse
    const x = hr(i, 1.3) * 512, y = hr(i, 2.7) * 160, r = 3 + hr(i, 3.1) * (i < 8 ? 26 : 12);
    g.fillStyle = i % 3 ? `rgba(140,${70 + (hr(i, 5) * 30 | 0)},45,${.18 + hr(i, 6) * .35})` : `rgba(90,96,80,${.12 + hr(i, 7) * .2})`;
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  }
  for (let i = 0; i < 6; i++) {                        // coulures sous les rivets
    const x = [24, 488, 24, 488, 256, 140][i], y0 = [22, 22, 138, 138, 22, 138][i];
    const gr = g.createLinearGradient(0, y0, 0, y0 + 40); gr.addColorStop(0, "rgba(130,62,35,.55)"); gr.addColorStop(1, "rgba(130,62,35,0)");
    g.fillStyle = gr; g.fillRect(x - 4, y0, 8, 40);
  }
  g.strokeStyle = "#3b6487"; g.lineWidth = 9; g.strokeRect(10, 10, 492, 140);
  g.font = "900 104px Inter, Arial, sans-serif"; g.textBaseline = "middle"; g.fillStyle = "#3f709c";
  const word = "PISCINE", ws = [...word].map(ch => g.measureText(ch).width), sp = 4, tot = ws.reduce((a, b) => a + b, 0) + sp * 6;
  let x = (512 - tot) / 2;
  [...word].forEach((ch, i) => {
    g.save();
    if (i === 4) { g.translate(x + ws[i] / 2, 86); g.rotate(.32); g.translate(-(x + ws[i] / 2), -86); g.globalAlpha = .9; }   // le « I » qui pend de travers
    g.fillText(ch, x, i === 4 ? 92 : 84); g.restore(); x += ws[i] + sp;
  });
  g.globalCompositeOperation = "destination-out";       // écaillures dans les lettres
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(0,0,0,${.25 + hr(i, 9) * .5})`; g.fillRect(hr(i, 10) * 512, 40 + hr(i, 11) * 90, 2 + hr(i, 12) * 10, 2 + hr(i, 13) * 4); }
  g.globalCompositeOperation = "destination-over"; g.fillStyle = "#e7e3d4"; g.fillRect(0, 0, 512, 160);
  g.globalCompositeOperation = "source-over";
  for (const [rx, ry] of [[24, 22], [488, 22], [24, 138], [488, 138]]) { g.fillStyle = "#6b5a4a"; g.beginPath(); g.arc(rx, ry, 6, 0, TAU); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function buildFence() {
  fence = group(FC[0], 0, FC[1], root); fence.rotation.y = FROT;
  fClip = new THREE.Plane(V(FDIR[0], 0, FDIR[1]), 9);
  const postM = M(0x6e5a4a, { roughness: .7, metalness: .3 });
  for (const x of POSTS_X) {
    const p = cyl(.035, .042, 1.32, 7, postM, x, .66, 0, fence);
    p.rotation.set(-.05 + .05 * hr(x, 1), 0, .05 * (hr(x, 2) - .5)); fPosts.push(p);
  }
  const tex = meshCanvas(null); tex.repeat.set(1.5 / .26, 1.1 / .26);
  const meshM = new THREE.MeshStandardMaterial({ color: 0xa4a8a4, map: tex, transparent: true, alphaTest: .05, side: THREE.DoubleSide, roughness: .6, metalness: .4, clippingPlanes: [fClip] });
  for (const x of [-.75, .75]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.1), meshM); p.position.set(x, .63, 0); p.rotation.x = -.05 + .03 * Math.sign(x);
    p.renderOrder = 1; p.castShadow = false; fence.add(p); fPanels.push(p);
  }
  const rail = cyl(.017, .017, 3.0, 6, M(0x6e5a4a, { roughness: .7, metalness: .3, clippingPlanes: [fClip] }), 0, 1.2, -.02, fence);
  rail.rotation.z = Math.PI / 2; fPanels.push(rail);
  // rouleau de grillage : cœur opaque à losanges + couche ajourée qui tourne
  fRoll = group(0, .63, 0, fence);
  const coreTex = meshCanvas("#a9aeab"); coreTex.repeat.set(3, 4.2);
  mk(new THREE.CylinderGeometry(1, 1, 1.1, 12), new THREE.MeshStandardMaterial({ color: 0xffffff, map: coreTex, roughness: .55, metalness: .35, flatShading: true }), 0, 0, 0, fRoll).scale.set(.8, 1, .8);
  const rollTex = tex.clone(); rollTex.repeat.set(5, 4.2); rollTex.needsUpdate = true;
  const ro = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1.1, 14, 1, true), new THREE.MeshStandardMaterial({ color: 0xc4c8c4, map: rollTex, transparent: true, alphaTest: .05, side: THREE.DoubleSide, roughness: .5, metalness: .4 }));
  ro.renderOrder = 1; fRoll.add(ro);
  // pancarte suspendue de travers par deux fils
  const side = M(0xd8d4c6, { roughness: .6 });
  sign = group(SIGN_X, .56, .045, fence);                       // pivot : bas de la pancarte
  const mats = [side, side, side, side, new THREE.MeshStandardMaterial({ map: signTex(), roughness: .55, metalness: .1 }), M(0xb9b4a5, { roughness: .7 })];
  const sb = new THREE.Mesh(new THREE.BoxGeometry(1.3, .4, .025), mats); sb.position.set(0, .2, 0); sb.castShadow = true; sign.add(sb);
  signWires = group(0, 0, 0, fence);
  for (const dx of [-.57, .57]) { const w = box(.008, .24, .008, M(0x3a3a3a), SIGN_X + dx, 1.08 + (dx > 0 ? .02 : 0), .04, signWires); w.castShadow = false; }
}
function updFence(t) {
  const fly = lin(T.fly0, T.fly1, t);
  fence.visible = fly < 1;
  if (!fence.visible) return;
  const rolling = t >= T.roll0, xr = rollX(t), kr = lin(T.roll0, T.roll1, t);
  // le grillage est coupé au passage du rouleau (plan dans le repère du monde)
  const wx = FC[0] + FDIR[0] * xr, wz = FC[1] + FDIR[1] * xr;
  fClip.constant = rolling ? -(FDIR[0] * wx + FDIR[1] * wz) : 9;
  for (const p of fPanels) p.visible = t < T.roll1 + .01;
  // poteaux : arrachés du sol quand le rouleau les atteint, ils basculent et disparaissent dedans
  POSTS_X.forEach((x, i) => {
    const p = fPosts[i], s = t - postT(x);
    if (s < 0) { p.visible = true; p.position.set(x, .66, 0); p.rotation.set(-.05 + .05 * hr(x, 1), 0, .05 * (hr(x, 2) - .5)); p.scale.setScalar(1); return; }
    p.visible = s < .18;
    const k = eIn(Math.min(1, s / .18));
    p.position.set(x + .1 * s / .18, .66 + .22 * eOut(Math.min(1, s / .1)), 0); p.rotation.set(-.05, 0, -1.3 * k);
    p.scale.set(1 - .7 * k, 1 - k + 1e-3, 1 - .7 * k);
  });
  // rouleau : grossit en avançant, tourne sur lui-même, puis s'envole
  fRoll.visible = rolling;
  if (rolling) {
    const rad = .06 + .13 * kr, lift = eOut(fly), far = eIn(fly);
    fRoll.position.set(xr + rad * .5 - .6 * far, .63 + 2.2 * lift + 1.2 * far, .02 - 3.4 * far);
    fRoll.rotation.set(-1.8 * far, -(xr - POSTS_X[0]) / .11, 2.2 * far);
    fRoll.scale.set(rad * (1 - .5 * far), 1 - .5 * far, rad * (1 - .5 * far));
  }
  // pancarte : se balance (grince à 1.00), se décroche, tombe à plat face au ciel (1.48), puis s'envole
  const sw = .06 * Math.sin(1.15 * t) + .13 * Math.exp(-3.2 * Math.max(0, t - T.creak)) * Math.sin(8.5 * (t - T.creak)) * (t > T.creak ? 1 : 0);
  signWires.visible = t < T.signOff;
  if (t < T.signOff) { sign.position.set(SIGN_X, .56, .045); sign.rotation.set(0, 0, -.07 + sw); sign.scale.setScalar(1); }
  else {
    const k = lin(T.signOff, T.signDown, t), kf = eIn(k);
    const bnc = t > T.signDown ? .05 * Math.exp(-14 * (t - T.signDown)) * Math.abs(Math.sin(22 * (t - T.signDown))) : 0;
    const lift = eOut(fly), far = eIn(fly);
    sign.position.set(SIGN_X - .4 * far, .56 * (1 - kf) + .012 + bnc + 2.0 * lift + 1.4 * far, .045 + .05 * kf - 3.6 * far);
    sign.rotation.set(-Math.PI / 2 * kf + 2.4 * far, .6 * far, (-.07 + sw) * (1 - kf) + 1.5 * far);
    sign.scale.setScalar(1 - .55 * far);
  }
}

// ===========================================================================================================
// BONDE, BOUCHON, CHAÎNE, BULLES.
// La chaîne part du bouchon posé sur la bonde et file en diagonale vers le bord droit du cadre (hors champ en S2).
// 4.60 : elle pend, lâche (flèche de .9 m) ; 4.75 → 5.08 elle se tend (la flèche disparaît, les maillons
// tremblent) ; 5.15 le bouchon est arraché (1.65 m le long de la chaîne, il tourne puis se balance) ;
// 8.20 chaîne et bouchon repartent hors champ.
const ANCHOR = V(3.5, 4.0, .5), EYE0 = V(CX, FLOOR + .026 + .11, CZ), CH_PITCH = .085, CH_N = 84;
const DIR = ANCHOR.clone().sub(EYE0).normalize();
const NPATH = 40, _path = Array.from({ length: NPATH + 1 }, () => V()), _cum = new Float32Array(NPATH + 1);
function buildDrain() {
  drain = group(CX, FLOOR, CZ);                           // hors du groupe root : reste visible jusqu'à 18.3 s
  const chrome = M(0xaab0b5, { metalness: .65, roughness: .35 });
  cyl(.135, .14, .024, 18, chrome, 0, .012, 0, drain).castShadow = false;
  cyl(.1, .1, .004, 18, M(0x0b0b0b, { roughness: 1 }), 0, .0245, 0, drain).castShadow = false;
  for (const dz of [-.05, 0, .05]) box(.2, .006, .014, chrome, 0, .027, dz, drain).castShadow = false;
  // bouchon de caoutchouc + anneau
  plug = group(CX, FLOOR + .026, CZ, root);
  cyl(.122, .108, .07, 14, M(0x1b1b1b, { roughness: .6 }), 0, .035, 0, plug).castShadow = false;
  mk(new THREE.TorusGeometry(.03, .008, 5, 12), M(0x8a8f92, { metalness: .7, roughness: .3 }), 0, .1, 0, plug).castShadow = false;
  // chaîne : maillons instanciés (alternés à 90°)
  const lg = new THREE.TorusGeometry(.032, .0095, 4, 10); lg.scale(1, 1.5, 1);
  chain = inst(lg, M(0x7a4a30, { roughness: .55, metalness: .4 }), CH_N, root);
  // bulles de la bonde
  bubbleMesh = inst(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0xe9eee0, transparent: true, opacity: .62, roughness: .1, flatShading: true }), 14, root);
  bubbleMesh.renderOrder = 2;
  for (let i = 0; i < 14; i++) { const a = R(0, TAU), r = Math.sqrt(R(0, 1)) * .42; bubbles.push({ x: CX + Math.cos(a) * r, z: CZ + Math.sin(a) * r, t: T.yank + .04 + .035 * i + R(0, .05), s: R(.04, .09), life: R(.16, .34) }); }
  splashAt(T.yank + .02, CX, CZ, .8, 8);
  // la chaîne se tend d'un coup : rond là où elle sort de l'eau, gouttes qu'elle secoue
  const lc = (GREEN_TOP - EYE0.y) / DIR.y;
  ringAt(T.chain1, EYE0.x + DIR.x * lc, EYE0.z + DIR.z * lc, .8);
  for (let k = 0; k < 9; k++) {
    const l = lc + .08 + .14 * k;
    dropAt(T.chain1 + .012 * k, [EYE0.x + DIR.x * l, EYE0.y + DIR.y * l - .02, EYE0.z + DIR.z * l], [R(-.3, .3), R(.2, .9), R(-.3, .3)], null, R(.9, 1.2));
  }
  // gouttes qui tombent du bouchon suspendu (dans le tourbillon, puis sur la vase à 8.15 et 8.30)
  for (const tl of [5.75, 6.35, 7.0]) { const p = plugPos(tl); dropAt(tl, [p[0], p[1] - .03, p[2]], [0, 0, 0], null, 1.1); }
  for (const tl of [8.15, 8.30]) { const p = plugPos(tl - .45), fall = Math.sqrt(2 * Math.max(.05, p[1] - .03 - (SLUDGE_Y + .004)) / 9.8); dropAt(tl - fall, [p[0], p[1] - .03, p[2]], [0, 0, 0], SLUDGE_Y + .004, 1.2); }
}
// position du bouchon (après l'arrachage : monte le long de la chaîne, tourne, se balance ; 8.20 : repart)
function plugPos(t) {
  const y0 = FLOOR + .026;
  if (t < T.yank) return [CX, y0, CZ];
  const s = t - T.yank, l = 1.65 * eOut(Math.min(1, s / .14)) + 7 * eIn(lin(T.plugAway, T.plugAway + .45, t));
  const sw = Math.exp(-1.1 * s) * Math.min(1, s / .14);
  return [CX + DIR.x * l + .09 * sw * Math.sin(3.4 * s), y0 + DIR.y * l, CZ + DIR.z * l + .07 * sw * Math.sin(3.4 * s + 1.2)];
}
function updDrain(t) {
  drain.visible = t < DRAIN_END;
  if (t >= END) return;
  // bouchon : axe aligné sur la chaîne une fois arraché
  const pp = plugPos(t), sP = t - T.yank, al = eOut(clamp(sP / .14));
  plug.visible = t < T.plugAway + .45;
  plug.position.set(...pp);
  _q.setFromUnitVectors(UP, DIR); plug.quaternion.identity().slerp(_q, al);
  if (t > T.yank) { _qa.setFromAxisAngle(UP, 10 * (1 - Math.exp(-2.2 * sP))); plug.quaternion.multiply(_qa); }
  // chaîne (de 4.60 au départ du bouchon)
  let n = 0;
  if (t >= 4.6 && t < T.plugAway + .45) {
    _v.set(0, .11, 0).applyQuaternion(plug.quaternion).add(plug.position);     // anneau du bouchon
    if (t < T.yank) {
      // flèche : .9 m (lâche) → 0 (tendue), puis petit rebond ; les maillons tremblent pendant la tension
      const k = eInOut(lin(T.chain0, T.chain1, t)), S = .9 * (1 - k) + (t > T.chain1 ? .035 * Math.sin(55 * (t - T.chain1)) * Math.exp(-14 * (t - T.chain1)) : 0);
      const jig = .025 * bump(T.chain0, T.yank + .05, t);
      for (let i = 0; i <= NPATH; i++) {
        const u = i / NPATH, P = _path[i];
        P.copy(_v).lerp(ANCHOR, u); P.y = Math.max(P.y - S * 4 * u * (1 - u), SLUDGE_Y + .03);
        if (jig > 0) { P.x += jig * Math.sin(47 * t + 9 * u); P.z += jig * Math.sin(53 * t + 7 * u + 1); }
        _cum[i] = i ? _cum[i - 1] + P.distanceTo(_path[i - 1]) : 0;
      }
      let seg = 1;
      for (let i = 0; i < CH_N; i++) {
        const s = i * CH_PITCH;
        while (seg < NPATH && _cum[seg] < s) seg++;
        const a = _path[seg - 1], b = _path[seg], f = clamp((s - _cum[seg - 1]) / Math.max(1e-6, _cum[seg] - _cum[seg - 1]));
        const ext = Math.max(0, s - _cum[NPATH]);                                // au-delà de l'ancre : on prolonge
        setLink(n++, lerp(a.x, b.x, f) + DIR.x * ext, lerp(a.y, b.y, f) + DIR.y * ext, lerp(a.z, b.z, f) + DIR.z * ext, b.x - a.x, b.y - a.y, b.z - a.z, i);
      }
    } else {
      // chaîne droite de l'anneau du bouchon vers le haut
      for (let i = 0; i < CH_N; i++) setLink(n++, _v.x + DIR.x * i * CH_PITCH, _v.y + DIR.y * i * CH_PITCH, _v.z + DIR.z * i * CH_PITCH, DIR.x, DIR.y, DIR.z, i);
    }
  }
  chain.count = n; if (n) chain.instanceMatrix.needsUpdate = true;
  // bulles de la bonde
  let m = 0;
  for (const B of bubbles) {
    const s = t - B.t; if (s < 0 || s > B.life + .06) continue;
    const y = surfY(B.x, B.z, t), grow = eOut(Math.min(1, s / .08)), pop = s > B.life ? 1 + 3 * (s - B.life) / .06 : 1;
    const sc = B.s * grow * (s > B.life ? Math.max(0, 1.25 - 1.25 * (s - B.life) / .06) : 1);
    D.position.set(B.x, y - B.s * .35 + B.s * .25 * grow, B.z); D.rotation.set(0, 0, 0); D.scale.set(sc * pop + 1e-4, sc * .8 + 1e-4, sc * pop + 1e-4); D.updateMatrix();
    bubbleMesh.setMatrixAt(m++, D.matrix);
  }
  bubbleMesh.count = m; if (m) bubbleMesh.instanceMatrix.needsUpdate = true;
}
const _dir = V();
function setLink(i, x, y, z, dx, dy, dz, k) {
  D.position.set(x, y, z);
  _dir.set(dx, dy, dz).normalize();
  D.quaternion.setFromUnitVectors(UP, _dir);
  if (k % 2) { _qa.setFromAxisAngle(_dir, Math.PI / 2); D.quaternion.premultiply(_qa); }
  D.scale.setScalar(1); D.updateMatrix(); chain.setMatrixAt(i, D.matrix);
}

// ===========================================================================================================
// RACLETTE : lame caoutchouc + barre jaune (2.46 m, toute la largeur du bassin) + manche en bois.
// Passe 1 (8.45 → 9.05) vers +x, petit saut pour changer de côté (9.05 → 9.20), passe 2 (9.20 → 9.86) vers −x,
// puis elle s'envole aussitôt (la bonde avale le reste à découvert). Le manche penche en arrière de la poussée,
// autant que le mur derrière le permet.
function buildSqueegee() {
  squeegee = group(0, 0, 0, root);
  box(.03, .07, 2.42, M(0x151515, { roughness: .8 }), 0, .035, 0, squeegee);
  box(.07, .05, 2.46, M(0xf2c230, { roughness: .5 }), 0, .085, 0, squeegee);
  sqPole = group(0, .1, 0, squeegee);
  cyl(.022, .022, 1.5, 8, M(0xc49a5a, { roughness: .7 }), 0, .75, 0, sqPole);
  cyl(.03, .03, .1, 8, M(0x2a2a2a), 0, 1.48, 0, sqPole).castShadow = false;
  squeegee.visible = false;
}
// inclinaison maximale du manche (rad) pour qu'il passe au-dessus de la margelle derrière la lame
const leanMax = room => Math.min(.62, Math.atan(Math.max(0, room - .05) / 1.05));
function updSqueegee(t) {
  const on = t >= T.sq0 - .15 && t < T.sq2 + .26;
  squeegee.visible = on;
  if (!on) return;
  // > 0 : le manche penche vers −x ; en passe 2 il penche moins (vu d'en haut il paraîtrait couché)
  const leanL = x => leanMax(x - PX0), leanR = x => -Math.min(.36, leanMax(PX1 - x));
  let x, y = SLUDGE_Y - .004, lean;
  if (t < T.sq0) { const k = lin(T.sq0 - .15, T.sq0, t); x = xb1(T.sq0); y += 1.2 * (1 - eOut(k)); lean = leanL(x); }
  else if (t < T.sq1) { x = xb1(t); lean = leanL(x); }
  else if (t < T.sq2a) { const k = eInOut(lin(T.sq1, T.sq2a, t)); x = lerp(xb1(T.sq1), xb2(T.sq2a), k); y += .5 * 4 * k * (1 - k); lean = lerp(leanL(xb1(T.sq1)), leanR(xb2(T.sq2a)), k); }
  else if (t < T.sq2) { x = xb2(t); lean = leanR(x); }
  else { const k = lin(T.sq2, T.sq2 + .26, t); x = xb2(T.sq2) + 1.4 * eIn(k); y += 1.1 * eOut(k) + 1.6 * eIn(k); lean = leanR(xb2(T.sq2)) * (1 - k); }
  squeegee.position.set(x, y, CZ);
  sqPole.rotation.set(0, 0, lean + .025 * Math.sin(23 * t));
}

// ===========================================================================================================
// EFFETS : ronds dans l'eau (anneaux plats qui s'élargissent et s'effacent), couronnes d'éclaboussure, gouttes.
function buildFx() {
  const rg = new THREE.RingGeometry(.93, 1, 48); rg.rotateX(-Math.PI / 2);
  for (let k = 0; k < 10; k++) {
    const r = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: 0xd6dcb6, transparent: true, opacity: 0, depthWrite: false }));
    r.renderOrder = 2; r.visible = false; root.add(r); ringPool.push(r);
  }
  const cg = new THREE.CylinderGeometry(1, .62, 1, 16, 1, true); cg.translate(0, .5, 0);
  for (let k = 0; k < 3; k++) {
    const c = new THREE.Mesh(cg, M(0xd9e0c2, { transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, roughness: .3 }));
    c.renderOrder = 2; c.castShadow = false; c.visible = false; root.add(c); crownPool.push(c);
  }
  const dg = new THREE.IcosahedronGeometry(.022, 0); dg.scale(1, 1.5, 1);
  dropMesh = inst(dg, M(0xd0d9b2, { roughness: .15 }), 300, root);
}
function updFx(t) {
  let n = 0;
  const lv = level(t);
  for (const E of RINGS) {
    const s = t - E.t; if (s < 0 || s > .95 || n >= ringPool.length) continue;
    const r = ringPool[n++], k = s / .95, rad = (.06 + .5 * Math.sqrt(k)) * E.s;
    r.visible = true; r.position.set(E.x, lv + .004, E.z); r.scale.set(rad, 1, rad);
    r.material.opacity = .75 * (1 - k) * (1 - k);
  }
  for (; n < ringPool.length; n++) ringPool[n].visible = false;
  // couronnes : collerette d'eau qui monte, s'évase et retombe en .32 s
  n = 0;
  for (const E of CROWNS) {
    const s = t - E.t; if (s < 0 || s > .32 || n >= crownPool.length) continue;
    const c = crownPool[n++], k = s / .32, rad = (.06 + .2 * eOut(k)) * E.s, h = .2 * E.s * Math.sin(Math.PI * Math.min(1, k * 1.25));
    c.visible = true; c.position.set(E.x, lv - .01, E.z); c.scale.set(rad, h + .001, rad);
    c.material.opacity = .8 * (1 - k * k);
  }
  for (; n < crownPool.length; n++) crownPool[n].visible = false;
  let m = 0;
  for (const Dp of DROPS) {
    const s = t - Dp.t; if (s < 0 || s > 1.2) continue;
    const q = ball(Dp.p, Dp.v, s);
    if (q[1] < (Dp.yEnd ?? lv)) continue;
    D.position.set(q[0], q[1], q[2]); D.rotation.set(0, 0, 0); D.scale.setScalar(Dp.s * Math.min(1, s / .04 + .2)); D.updateMatrix();
    dropMesh.setMatrixAt(m++, D.matrix);
    if (m >= 300) break;
  }
  dropMesh.count = m; if (m) dropMesh.instanceMatrix.needsUpdate = true;
}

// ===========================================================================================================
// SONS (noms autorisés pour m1), calés sur les formules ci-dessus.
function scheduleSounds() {
  ev(T.snap, "casse", { v: .8 });
  ev(tipHitT, "bloup", { v: .8 });
  ev(T.twang, "plongeoir", { v: .75 });
  ev(T.creak, "grince_panneau", { v: .8 });
  ev(T.roll0, "grillage");
  for (const tl of ladderDrips) ev(tl, "plic", { v: .6 });
  ev(T.signDown, "tole", { v: .6 });
  ev(T.tarp0, "bache");
  ev(T.chair, "sortie_eau"); ev(T.chair + .03, "bloup", { v: .6 });
  ev(T.cone, "sortie_eau", { v: .7 }); ev(T.cone + .03, "bloup", { v: .5 });
  ev(T.trolley, "sortie_eau", { v: 1.4 }); ev(T.trolley + .05, "caddie");
  ev(T.duck, "bloup", { v: .7 });
  // le canard quitte l'eau (scene2.js) : gerbe à son départ et gouttes qui retombent pendant son saut
  splashAt(T.duck, DUCK.float0[0], DUCK.float0[1], .7, 6);
  for (const [k, t0] of [[0, 4.22], [1, 4.25], [2, 4.285]]) {
    const p = duckAt(t0), q = duckAt(t0 + .01), v = [(q[0] - p[0]) * 40, (q[1] - p[1]) * 40, (q[2] - p[2]) * 40];
    const tl = dropAt(t0, [p[0] + .05 * (k - 1), p[1] - .06, p[2]], v, null, 1.1);
    const xl = p[0] + v[0] * (tl - t0), zl = p[2] + v[2] * (tl - t0);
    if (inPool(xl, zl, .05)) { ev(tl, "plic", { v: .5 }); ringAt(tl, xl, zl, .5); }
  }
  ev(T.chain0, "chaine");
  ev(T.yank, "bonde");
  ev(T.vort0, "tourbillon", { d: 2.6 });
  ev(T.slurp, "slurp");
  ev(8.15, "plic", { v: .6 }); ev(8.30, "plic", { v: .5 });
  ev(T.sq0, "raclette"); ev(T.sq2a, "raclette");
  ev(T.gulp0, "siphon");
  ev(T.bolts, "deboulonnage");
  ev(T.lift, "clang", { f: 640, v: .6 });
  ev(T.flex, "plongeoir", { v: 1.0 });
  ev(T.snap2, "casse");
  ev(T.snap2 + .25, "clang", { f: 196, v: .45 });        // le socle rouillé retombe sur le dos, puis file à droite
}
// trajectoire du canard entre 4.20 et 4.55 (même formule que scene2.js), pour faire tomber ses gouttes
function duckAt(t) {
  const f0 = [DUCK.float0[0] + .02 * Math.sin(.7 * 4.2), GREEN_TOP + .03, DUCK.float0[1]], c = DUCK.corner;
  const k = eInOut(lin(4.2, 4.55, t));
  return [lerp(f0[0], c[0], k), lerp(f0[1], c[1], k) + .9 * 4 * k * (1 - k), lerp(f0[2], c[2], k)];
}

// ===========================================================================================================
export function update(t) {
  updDrain(t);                                   // la grille de bonde vit au-delà de 11.6 s
  root.visible = t < END;
  if (!root.visible) return;
  updWater(t);
  updLeaves(t);
  updSludge(t);
  updTarp(t);
  updJunk(t);
  updBoard(t);
  updLadder(t);
  updFence(t);
  updSqueegee(t);
  updFx(t);
}
