// ===========================================================================================================
// Module m1_ruine — épisode 3 « UN PHARE ABANDONNÉ → REFUGE D'HIVER », fenêtre 0 → 9.6 s (plans S1 et S2).
// L'image 0 est l'accroche : couronne maçonnée cassée (26 pierres sur 96, cassure irrégulière, herbes et mousse),
// 13 pierres en gravats au pied de la tour, porte et fenêtres w1/w2 condamnées par 5 planches clouées, épave grise.
//   0.10  la pierre de l'assise 3 (θ 30°, plus sombre) vacille ; 0.30 elle glisse hors de sa place, bascule et tombe en
//         dérivant vers la droite (le petit sapin masque θ 25–40° en S1) ; 0.74 choc sur le socle à θ 50° (poussière,
//         éclats, secousse de scene3) ; 0.95 rebond sur l'herbe ; 1.15 elle s'arrête contre l'épave (θ 58°, r 1.92)
//   1.45  une vague gifle l'îlot à l'avant gauche (θ −35°) et explose en écume
//   3.30 / 3.55 / 3.80 / 4.05 / 4.30  le pied-de-biche arrache les planches (porte ×3, w1, w2) ; elles tombent sur le socle
//   4.60  l'épave racle et glisse ; 5.00 plouf ; elle coule avec des bulles jusqu'à 5.60
//   5.75  les 14 pierres tombées décollent une à une (toutes les .115 s) et reprennent leur place (6.17 → 7.67)
//   7.45  57 pierres neuves tombent en spirale, assise par assise, comme une imprimante 3D (→ 9.33) ;
//         la truelle tape la dernière pierre de chaque assise (toujours la pierre de face, θ 0)
//   9.40  les renfoncements des fenêtres w3 et w4 apparaissent (ils restent jusqu'à la fin)
// Les pierres de la couronne restent en place jusqu'à la fin (sous la coque blanche de m2 : face extérieure à
// .966·r − .015 au plus, coque blanche à .966·(r + .03)).
// Tout est une fonction pure de t (formules fermées). Hasard : R() au build (après setSeed) ou hr() en update.
// Registre : lit SH.darkMat, SH.boulders, SH.winRecess ; dépose SH.winRecess.w3 / .w4 (renfoncements, visibles dès 9.40).
// Coupe à y 4.62 (plan de coupe permanent) le cylindre intérieur sombre de scene3.js, qui remplirait la couronne cassée.
// ===========================================================================================================
import { THREE, scene, M, mk, group, jit, ev, clamp, lerp, lin, eOut, eIn, eInOut, backOut, hr, R, setSeed, V, C } from "../core.js";
import { SH, COL, rAt, APO, TILT, DR, DOOR, WINS, WIN, WRECK, DOME_LYING, BENCH, MOOR, PINES, PINE_CONES, onFacet, seaY, DEG } from "./layout.js";
import { OBB } from "three/addons/math/OBB.js";

const PI = Math.PI, TAU = 2 * PI;
const DEBUG = false;                 // contrôles géométriques au build (console.warn) : false pour le rendu
const GROUND = 1.05, PLINTH_TOP = 1.4, G = 9.8;
const UP = V(0, 1, 0), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const D = new THREE.Object3D();
const _v = V(0, 0, 0), _v2 = V(0, 0, 0), _v3 = V(0, 0, 0), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4();
const qAxis = (ax, a) => new THREE.Quaternion().setFromAxisAngle(ax, a);
const XA = V(1, 0, 0), YA = V(0, 1, 0), ZA = V(0, 0, 1);
const bump = (a, b, t) => { const k = (t - a) / (b - a); return k <= 0 || k >= 1 ? 0 : Math.sin(PI * k); };
function inst(geo, mat, n, shadow = false) {
  const m = new THREE.InstancedMesh(geo, mat, n); m.count = 0; m.castShadow = shadow; m.receiveShadow = shadow; m.frustumCulled = false;
  scene.add(m); return m;
}
// demi-hauteur verticale d'une boîte (demi-côtés hx, hy, hz) orientée par q : sa base touche le sol à y = centre − h
function halfY(q, hx, hy, hz) {
  _m.makeRotationFromQuaternion(q); const e = _m.elements;
  return Math.abs(e[1]) * hx + Math.abs(e[5]) * hy + Math.abs(e[9]) * hz;
}
const polar = (thDeg, r, y = 0) => V(Math.sin(thDeg * DEG) * r, y, Math.cos(thDeg * DEG) * r);

// ---------------------------------------------------------------- horaires (s)
const T = {
  wob: .10, tip: .30, rel: .40, hit: .74, bnc: .95, rest: 1.15,          // pierre de l'accroche
  wave0: .95, wave: 1.45,                                                // vague
  bar0: 3.10, lev: [3.30, 3.55, 3.80, 4.05, 4.30], barOut: 4.44,         // pied-de-biche et planches
  wreck: 4.60, edge: 4.80, plouf: 5.00, sunk: 5.60,                      // épave
  fly0: 5.75, flyDt: .115, flyDur: .42,                                  // retour des 14 pierres
  new0: 7.45, newDt: .033, newDur: .20,                                  // spirale de 57 pierres neuves
  wins: [9.40, 9.47],                                                    // renfoncements w3, w4
};

// ===========================================================================================================
// COURONNE MAÇONNÉE : assise k (0..7) de 4.6 + .35k à 4.95 + .35k ; facette i (0..11) à θ = 30°·i.
// Pierre = boîte w .5176·r − .02, h .33, d .28, centre à .966·r − .155 du centre, plaquée (rotation θ, inclinaison TILT).
const NK = 8, NI = 12, CH = .35, CY0 = 4.6, HH = .165, HD = .14;
const sid = (k, i) => k * NI + i;
const SLOT = [];
const PRESENT0 = [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], [0, 1, 2, 4, 6, 7, 9, 10], [0, 1, 6, 7], [1, 7]];
const FALL_ID = sid(3, 1);
// ordre des envols (assise 1 d'abord, puis 2, puis 3 : chaque pierre a toujours un appui)
const FLY = [[1, 3], [1, 11], [1, 5], [1, 8], [2, 2], [2, 11], [2, 3], [2, 10], [2, 4], [2, 9], [2, 5], [2, 8], [3, 1], [3, 2]];
// gravats (pierre volante j) : [θ°, r, pose ("flat" couchée | "up" debout), lacet relatif°, appui (j) ou -1, inclinaison°]
// Zones libres : à l'écart de la porte et des marches (|x| < .5, z 1.6–2.0), du dôme couché (1.15 autour de DOME_LYING),
// du petit sapin (1.2, 2.3), de l'épave, du banc, du poteau et des gros rochers. Une pierre posée sur une autre s'envole avant elle.
const RUB = [
  [75.5, 1.88, "flat", 35, 6, 7],     // 0 → (1,3)  C posée sur A
  [-80.5, 2.38, "flat", 10, 5, 5],    // 1 → (1,11) N posée sur J
  [98, 1.81, "flat", -30, 8, 6],    // 2 → (1,5)  M posée sur B
  [-75, 1.84, "flat", 75, 7, 8],    // 3 → (1,8)  K posée sur H
  [24, 1.78, "up", 82, -1, 0],        // 4 → (2,2)  E (devant, entre la porte et le petit sapin)
  [-80, 2.35, "flat", -28, -1, 0],    // 5 → (2,11) J
  [76, 1.86, "flat", 8, -1, 0],       // 6 → (2,3)  A
  [-75.5, 1.86, "flat", 90, -1, 0],   // 7 → (2,10) H
  [97.5, 1.8, "up", 66, -1, 0],        // 8 → (2,4)  B
  [-89.5, 1.8, "up", 96, -1, 0],        // 9 → (2,9)  I
  [136, 1.86, "flat", 30, -1, 0],     // 10 → (2,5) L (derrière, à droite)
  [-108, 1.78, "flat", 20, -1, 0],    // 11 → (2,8) F (derrière, à gauche)
  null,                               // 12 → (3,1) la pierre de l'accroche (pose finale de sa chute)
  [84, 2.2, "flat", 18, -1, 0],       // 13 → (3,2) D
];
const STONES = [];       // une entrée par emplacement : { id, k, i, kind, w, mesh, idx, j, n, tLift, tLand, tIn, rest: {p, q} }
let stoneMeshes = [], pebbleMesh, PEB = [];

function buildSlots() {
  for (let k = 0; k < NK; k++) for (let i = 0; i < NI; i++) {
    const th = i * 30 * DEG, yc = CY0 + CH * k + CH / 2, r = rAt(yc), d = r * APO - .155;
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-TILT, th, 0, "YXZ"));
    SLOT.push({ k, i, th, yc, r, p: V(Math.sin(th) * d, yc, Math.cos(th) * d), q, w: .5176 * r - .02, n: V(Math.sin(th), 0, Math.cos(th)) });
  }
}
// boîte unité bosselée ; face intérieure (−z) sombre : l'intérieur du fût vu par la cassure
function stoneGeo(off, amt) {
  const g = new THREE.BoxGeometry(1, 1, 1);
  g.translate(off, off * .7, 0); jit(g, amt); g.translate(-off, -off * .7, 0);
  const n = g.attributes.position.count, col = new Float32Array(n * 3).fill(1);
  for (let v = 20; v < 24; v++) col[v * 3] = col[v * 3 + 1] = col[v * 3 + 2] = .3;
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return g;
}
function restQuat(thDeg, pose, yawDeg, tiltDeg) {
  const q = qAxis(YA, (thDeg + yawDeg) * DEG);
  if (tiltDeg) q.multiply(qAxis(XA, tiltDeg * DEG * (hr(thDeg, yawDeg) > .5 ? 1 : -1)));
  if (pose === "flat") q.multiply(qAxis(XA, -PI / 2));
  return q;
}
function buildStones() {
  buildSlots();
  const present = new Set(); PRESENT0.forEach((L, k) => L.forEach(i => present.add(sid(k, i))));
  const flyIdx = new Map(); FLY.forEach(([k, i], j) => flyIdx.set(sid(k, i), j));
  const NEW = [];
  for (let k = 3; k < NK; k++) for (const i of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0]) { const s = sid(k, i); if (!present.has(s) && !flyIdx.has(s)) NEW.push(s); }
  // trois maillages instanciés : vieilles pierres (2 variantes de bosses) et pierres neuves (taille plus nette)
  const mat = M(0xffffff, { vertexColors: true, roughness: .95 });
  const geos = [stoneGeo(0, .07), stoneGeo(.37, .07), stoneGeo(.71, .035)];
  const lists = [[], [], []];
  for (let s = 0; s < NK * NI; s++) {
    const sl = SLOT[s], S = { id: s, k: sl.k, i: sl.i, w: sl.w, j: -1, n: -1 };
    if (s === FALL_ID) { S.kind = "fly"; S.j = flyIdx.get(s); }
    else if (present.has(s)) S.kind = "present";
    else if (flyIdx.has(s)) { S.kind = "fly"; S.j = flyIdx.get(s); }
    else { S.kind = "new"; S.n = NEW.indexOf(s); }
    S.mi = S.kind === "new" ? 2 : (sl.k + sl.i) % 2;
    lists[S.mi].push(S); STONES.push(S);
  }
  stoneMeshes = lists.map((L, mi) => { const m = inst(geos[mi], mat, L.length, true); m.count = L.length; L.forEach((S, idx) => { S.idx = idx; }); return m; });
  // couleurs : 3 gris patinés (quelques pierres moussues ou noircies) ; pierres neuves claires
  const moss = C(COL.moss), grime = C(COL.streak), c = C(0);
  for (const S of STONES) {
    if (S.kind === "new") c.set(COL.cleanStone).offsetHSL(R(-.01, .01), R(-.03, .02), R(-.05, .03));
    else {
      c.set(COL.stone[(S.k * 5 + S.i * 7) % 3]).offsetHSL(0, R(-.02, .02), R(-.05, .04));
      const u = R(0, 1); if (u < .2) c.lerp(moss, R(.25, .45)); else if (u < .32) c.lerp(grime, R(.15, .3));
      if (S.id === FALL_ID) c.set(0x6f6a5a).lerp(moss, .2);                // la pierre de l'accroche : plus sombre, elle se lit sur la coque claire
    }
    stoneMeshes[S.mi].setColorAt(S.idx, c);
  }
  stoneMeshes.forEach(m => { m.instanceColor.needsUpdate = true; });
  // horaires : envols, atterrissages, chutes en spirale
  for (const S of STONES) {
    if (S.kind === "fly") { S.tLift = T.fly0 + T.flyDt * S.j; S.tLand = S.tLift + T.flyDur; }
    if (S.kind === "new") { S.tIn = T.new0 + T.newDt * S.n; S.tLand = S.tIn + .62 * T.newDur; }
  }
  // cassure : pierres du bord supérieur descellées (légère rotation, sortie) ou cassées (moins hautes) ;
  // elles se remettent d'aplomb quand la pierre du dessus revient se poser (la bouffée de mortier masque le raccord)
  const BROKEN = { [sid(1, 2)]: .66, [sid(2, 0)]: .58, [sid(1, 9)]: .76, [sid(0, 3)]: .72, [sid(0, 11)]: .64, [sid(0, 5)]: .7, [sid(0, 8)]: .8 };
  const LOOSE = [sid(2, 0), sid(1, 2), sid(0, 11), sid(1, 9), sid(0, 3), sid(1, 10)];
  for (const S of STONES) {
    if (S.kind !== "present" || S.k >= NK - 1) continue;
    const A = STONES[sid(S.k + 1, S.i)];
    if (A.kind === "present" || A.id === FALL_ID) continue;
    const hs = BROKEN[S.id] ?? 1, loose = LOOSE.includes(S.id);
    if (hs === 1 && !loose) continue;
    S.brk = { hs, off: loose ? R(.012, .03) : 0, tFix: A.tLand,
      rot: loose ? new THREE.Quaternion().setFromEuler(new THREE.Euler(R(-.07, .07), R(-.035, .035), R(-.06, .06))) : new THREE.Quaternion() };
  }
  // poses des gravats (la pierre de l'accroche : fin de sa chute)
  const byJ = []; for (const S of STONES) if (S.kind === "fly") byJ[S.j] = S;
  const order = [...FLY.keys()].sort((a, b) => (RUB[a] ? RUB[a][4] : -1) - (RUB[b] ? RUB[b][4] : -1));   // appuis d'abord
  for (const j of order) {
    const S = byJ[j], hx = S.w / 2;
    if (j === 12) { const o = { p: V(0, 0, 0), q: new THREE.Quaternion() }; hookPose(T.rest + .5, o); S.rest = o; continue; }
    const [th, r, pose, yaw, on, tilt] = RUB[j];
    const q = restQuat(th, pose, yaw, tilt), p = polar(th, r);
    if (on < 0) p.y = GROUND + halfY(q, hx, HH, HD) - .018;
    else { const B = byJ[on]; p.y = B.rest.p.y + halfY(B.rest.q, B.w / 2, HH, HD) + halfY(q, hx, HH, HD) + .002; }
    S.rest = { p, q };
  }
  // petits éclats de pierre et cailloux autour des tas (ils disparaissent quand le tas voisin s'envole)
  const pg = jit(new THREE.IcosahedronGeometry(1, 0), .18);
  pebbleMesh = inst(pg, M(0xffffff, { roughness: 1 }), 40);
  const heaps = [byJ[6], byJ[7], byJ[4], byJ[5], byJ[11], byJ[13], byJ[10]];
  for (let n = 0; n < 34; n++) {
    const H = heaps[n % heaps.length], a = R(0, TAU), d = R(.3, .55);
    const x = H.rest.p.x + Math.cos(a) * d, z = H.rest.p.z + Math.sin(a) * d;
    if (!freeGround(x, z, .06) || Math.hypot(x, z) < 1.7 || Math.hypot(x, z) > 2.62) continue;
    if (STONES.some(S2 => S2.rest && S2.rest.p.y < 1.5 && Math.hypot(S2.rest.p.x - x, S2.rest.p.z - z) < .3)) continue;
    const s = R(.025, .06);
    PEB.push({ x, z, s, ry: R(0, TAU), tilt: R(-.4, .4), t: H.tLift - .1 + R(0, .08) });
  }
  pebbleMesh.count = PEB.length;
  PEB.forEach((P, n) => pebbleMesh.setColorAt(n, C(COL.stone[n % 3]).offsetHSL(0, 0, R(-.08, .04))));
  if (PEB.length) pebbleMesh.instanceColor.needsUpdate = true;
  if (DEBUG) checkRubble(byJ);
}
// sol libre (hors porte/marches, dôme, petit sapin, banc, poteau, gros rochers) pour un objet de rayon m
function freeGround(x, z, m) {
  if (Math.abs(x) < .5 + m && z > 1.45 && z < 2.1 + m) return false;
  if (Math.hypot(x - DOME_LYING.x, z - DOME_LYING.z) < 1.05 + m) return false;
  for (const [px, pz, s] of PINES) if (Math.hypot(x - px, z - pz) < PINE_CONES.RAD[0] * s + .05 + m) return false;
  if (Math.hypot(x - MOOR.x, z - MOOR.z) < .2 + m) return false;
  for (const b of SH.boulders || []) if (Math.hypot(x - b.x, z - b.z) < b.r + .05 + m) return false;
  return true;
}
function checkRubble(byJ) {
  const obb = S => { const o = new OBB(S.rest.p.clone(), V(S.w / 2, HH, HD)); o.rotation.setFromMatrix4(_m.makeRotationFromQuaternion(S.rest.q)); return o; };
  for (let a = 0; a < 14; a++) for (let b = a + 1; b < 14; b++) if (obb(byJ[a]).intersectsOBB(obb(byJ[b]), 1e-4)) console.warn(`[m1] gravats ${a} et ${b} se touchent`);
  for (let a = 0; a < 14; a++) {
    const S = byJ[a], o = obb(S);
    for (const [cx, cz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = S.rest.p.x + cx * .2, z = S.rest.p.z + cz * .2;
      if (!freeGround(x, z, 0)) console.warn(`[m1] gravat ${a} dans une zone interdite (${x.toFixed(2)}, ${z.toFixed(2)})`);
    }
    if (o.intersectsSphere(new THREE.Sphere(V(DOME_LYING.x, DOME_LYING.y, DOME_LYING.z), 1.0))) console.warn(`[m1] gravat ${a} touche le dôme`);
  }
}

// ---------------------------------------------------------------- la pierre de l'accroche (assise 3, θ 30°)
// .10–.30 elle vacille ; .30–.40 elle glisse hors de sa place ; .40–.74 chute en culbutant (½ tour), choc à plat sur
// le socle (r 1.30) ; .74–.95 rebond par-dessus le bord du socle (¼ de tour) ; .95–1.15 glisse et pivote sur l'herbe.
// elle dérive vers la droite en tombant : le choc sur le socle se lit à droite du petit sapin (qui masque θ 25–40° en S1)
const HOOK = { th0: 30, thHit: 50, rHit: 1.30, thB: 55, rB: 1.84, thR: 58, rR: 1.92, apex: .45, yawB: .25, yawR: .9, spin: 1.25 };
function hookQuat(phi, yaw, out) {
  const sl = SLOT[FALL_ID];
  out.copy(qAxis(YA, yaw)).multiply(sl.q).multiply(qAxis(XA, phi)); return out;
}
const _hq = new THREE.Quaternion();
function hookPose(t, o) {
  const sl = SLOT[FALL_ID], w = sl.w / 2;
  if (t < T.tip) {                                        // vacille sur son arête extérieure
    const phi = .03 + .045 * Math.abs(Math.sin(TAU * 5 * (t - T.wob))) * lin(T.wob, T.tip, t);
    hookQuat(phi, 0, o.q);
    _v.set(0, -HH, HD).applyQuaternion(sl.q).add(sl.p);   // pivot (arête extérieure basse)
    o.p.copy(_v).sub(_v2.set(0, -HH, HD).applyQuaternion(o.q)); return o;
  }
  const r0 = sl.p.x / Math.sin(sl.th);                   // distance horizontale du centre au départ
  const yA = sl.yc + .01;
  if (t < T.rel) {                                        // glisse vers l'extérieur
    const u = lin(T.tip, T.rel, t), e = eInOut(u);
    hookQuat(.03 + .22 * u * u, 0, o.q);
    o.p.copy(polar(HOOK.th0, lerp(r0, .98, e), yA + .012 * Math.sin(PI * u))); return o;
  }
  const yaw0 = (HOOK.thHit - HOOK.th0) * DEG * HOOK.spin;
  const qHit = hookQuat(PI, yaw0, _hq), yHit = PLINTH_TOP + halfY(qHit, w, HH, HD);
  if (t < T.hit) {                                        // chute en culbutant
    const v = lin(T.rel, T.hit, t);
    const th = lerp(HOOK.th0, HOOK.thHit, v ** 1.6);
    hookQuat(lerp(.25, PI, v), (th - HOOK.th0) * DEG * HOOK.spin, o.q);
    o.p.copy(polar(th, lerp(.98, HOOK.rHit, 1 - (1 - v) * (1 - v)), lerp(yA, yHit, v * v))); return o;
  }
  const qB = hookQuat(1.5 * PI, yaw0 + HOOK.yawB, _hq), yB = GROUND + halfY(qB, w, HH, HD) - .012;
  if (t < T.bnc) {                                        // rebond
    const u = lin(T.hit, T.bnc, t);
    hookQuat(lerp(PI, 1.5 * PI, u), yaw0 + HOOK.yawB * u, o.q);
    o.p.copy(polar(lerp(HOOK.thHit, HOOK.thB, u), lerp(HOOK.rHit, HOOK.rB, u), lerp(yHit, yB, u) + 4 * HOOK.apex * u * (1 - u))); return o;
  }
  const u = eOut(lin(T.bnc, T.rest, t));                  // glisse, pivote et se pose
  hookQuat(1.5 * PI, yaw0 + lerp(HOOK.yawB, HOOK.yawR, u), o.q);
  o.p.copy(polar(lerp(HOOK.thB, HOOK.thR, u), lerp(HOOK.rB, HOOK.rR, u), yB));
  const wob = t < T.rest + .3 ? .035 * Math.sin(TAU * 5 * (t - T.bnc)) * Math.exp(-7 * (t - T.bnc)) : 0;
  if (wob) o.q.multiply(qAxis(ZA, wob));
  return o;
}

// ---------------------------------------------------------------- pose d'une pierre à l'instant t
const _sp = { p: V(0, 0, 0), q: new THREE.Quaternion(), sx: 1, sy: 1, sz: 1, vis: true };
function squash(o, a) {
  if (a < 0 || a >= .14) return;
  const e = (1 - a / .14) ** 2; o.sy *= 1 - .13 * e; o.sx *= 1 + .06 * e; o.sz *= 1 + .06 * e;
}
const _b0 = V(0, 0, 0), _b1 = V(0, 0, 0), _b2 = V(0, 0, 0);
function stonePose(S, t, o) {
  const sl = SLOT[S.id];
  o.vis = true; o.sx = o.sy = o.sz = 1;
  if (S.kind === "present") {
    o.p.copy(sl.p); o.q.copy(sl.q);
    if (S.k === 0) { o.p.y -= .02; o.sy = 1.1; }          // assise 0 : descend sous le haut de la vieille coque (pas de jour à 4.6)
    const B = S.brk;
    if (B && t < B.tFix) {
      const k = 1 - lin(B.tFix - .1, B.tFix, t);
      o.q.multiply(_q2.identity().slerp(B.rot, k));
      o.p.addScaledVector(sl.n, B.off * k).addScaledVector(_v3.copy(YA).applyQuaternion(sl.q), -(1 - B.hs) * HH * k * o.sy);
      o.sy *= 1 - (1 - B.hs) * k;
    }
    return o;
  }
  if (S.kind === "new") {
    if (t < S.tIn) { o.vis = false; return o; }
    const p = (t - S.tIn) / T.newDur;
    o.p.copy(sl.p); o.q.copy(sl.q);
    if (p < .62) { const v = p / .62; o.p.y += 1.2 * (1 - v * v); const g = .45 + .55 * eOut(Math.min(1, p / .35)); o.sx = o.sy = o.sz = g; }
    else if (p < 1) o.p.y += .025 * Math.sin(PI * (p - .62) / .38);
    squash(o, t - S.tLand); return o;
  }
  // pierres tombées : gravats → envol → place
  if (t < S.tLift) {
    if (S.id === FALL_ID && t < T.rest + .5) hookPose(t, o);
    else { o.p.copy(S.rest.p); o.q.copy(S.rest.q); }
    const a = lin(S.tLift - .14, S.tLift, t);                  // frémit et se soulève avant de décoller
    if (a > 0) { o.p.y += .035 * a * a; o.q.multiply(qAxis(YA, .06 * a * Math.sin(80 * t + S.j))); }
    return o;
  }
  if (t < S.tLand) {
    const u = (t - S.tLift) / T.flyDur, s = u < .5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u);
    _b0.copy(S.rest.p); _b0.y += .035;
    _b2.copy(sl.p); _b1.copy(sl.p).addScaledVector(sl.n, 1.3).addScaledVector(UP, 1.0);
    const a = (1 - s) * (1 - s), b = 2 * s * (1 - s), c = s * s;
    o.p.set(a * _b0.x + b * _b1.x + c * _b2.x, a * _b0.y + b * _b1.y + c * _b2.y, a * _b0.z + b * _b1.z + c * _b2.z);
    o.q.copy(S.rest.q).slerp(sl.q, eInOut(Math.min(1, s / .85)));
    return o;
  }
  o.p.copy(sl.p); o.q.copy(sl.q); squash(o, t - S.tLand); return o;
}
const _sc = V(0, 0, 0);
function updStones(t) {
  const fin = t > 9.6;                                  // après 9.6 : pose finale (identique pour tout t)
  for (const S of STONES) {
    const m = stoneMeshes[S.mi];
    stonePose(S, fin ? 99 : t, _sp);
    if (!_sp.vis) { m.setMatrixAt(S.idx, ZERO); continue; }
    _sc.set(S.w * _sp.sx, 2 * HH * _sp.sy, 2 * HD * _sp.sz);
    _m.compose(_sp.p, _sp.q, _sc); m.setMatrixAt(S.idx, _m);
  }
  stoneMeshes.forEach(m => { m.instanceMatrix.needsUpdate = true; });
  // cailloux autour des tas
  if (t < 7.6) {
    pebbleMesh.visible = true;
    PEB.forEach((P, n) => {
      const k = 1 - eIn(lin(P.t, P.t + .2, t));
      if (k <= 0) { pebbleMesh.setMatrixAt(n, ZERO); return; }
      D.position.set(P.x, GROUND + P.s * .35, P.z); D.rotation.set(P.tilt, P.ry, 0); D.scale.set(P.s * k, P.s * .6 * k, P.s * .9 * k);
      D.updateMatrix(); pebbleMesh.setMatrixAt(n, D.matrix);
    });
    pebbleMesh.instanceMatrix.needsUpdate = true;
  } else pebbleMesh.visible = false;
}

// ===========================================================================================================
// HERBES SUR LA CASSURE : touffes posées sur les pierres les plus hautes ; elles disparaissent quand la pierre du
// dessus revient se poser (elles seraient prises dessous).
let tuftMesh, TUFTS = [];
function buildTufts() {
  const cg = new THREE.ConeGeometry(.018, 1, 4); cg.translate(0, .5, 0);
  tuftMesh = inst(cg, M(0xffffff, { roughness: .9 }), 64);
  const spots = [[1, 10], [3, 7], [2, 6], [1, 4], [0, 5]];
  const cols = [0x6f7d3a, 0x8a8a4a, 0xa59a62, 0x5d6b3a];
  for (const [k, i] of spots) {
    const sl = SLOT[sid(k, i)], above = STONES[sid(k + 1, i)];
    const tEnd = above.kind === "present" ? 0 : above.tLand - .05;
    const nB = 5 + Math.floor(R(0, 4));
    for (let b = 0; b < nB; b++) {
      const lx = R(-.32, .32) * sl.w, lz = R(-.09, .09);
      _v.set(lx, HH, lz).applyQuaternion(sl.q).add(sl.p);
      TUFTS.push({ p: _v.clone(), h: R(.07, .16), rx: R(-.45, .45), rz: R(-.45, .45), tEnd, c: cols[b % 4] });
    }
  }
  TUFTS.forEach((u, n) => tuftMesh.setColorAt(n, C(u.c).offsetHSL(0, 0, R(-.04, .04))));
  tuftMesh.instanceColor.needsUpdate = true; tuftMesh.count = TUFTS.length;
}
function updTufts(t) {
  tuftMesh.visible = t < 8.5;
  if (!tuftMesh.visible) return;
  TUFTS.forEach((u, n) => {
    const k = 1 - lin(u.tEnd - .07, u.tEnd, t);
    if (k <= 0) { tuftMesh.setMatrixAt(n, ZERO); return; }
    const sway = .12 * Math.sin(2.3 * t + n);                          // le vent les couche un peu
    D.position.copy(u.p); D.rotation.set(u.rx, 0, u.rz + sway); D.scale.set(k, u.h * k, k);
    D.updateMatrix(); tuftMesh.setMatrixAt(n, D.matrix);
  });
  tuftMesh.instanceMatrix.needsUpdate = true;
}

// ===========================================================================================================
// BOUFFÉES : poussière (chocs, décollages) et mortier (atterrissages). Registre { t, p, n, s, k, d, seed }.
const PUFF = { dust: [], mortar: [] };
let dustMesh, mortarMesh, chipMesh;
function puffAt(type, t, p, n, s, k, d) { PUFF[type].push({ t, p: p.clone(), n: n.clone().normalize(), s, k, d, seed: PUFF[type].length * 7.3 + (type === "dust" ? 0 : 500) }); }
function buildPuffs() {
  const g = new THREE.IcosahedronGeometry(1, 0);
  dustMesh = inst(g, M(0xb3a894, { roughness: 1, transparent: true, opacity: .62, depthWrite: false }), 220);
  mortarMesh = inst(g, M(0xd9d3c4, { roughness: 1, transparent: true, opacity: .8, depthWrite: false }), 260);
  dustMesh.renderOrder = 2; mortarMesh.renderOrder = 2;
  chipMesh = inst(jit(new THREE.TetrahedronGeometry(1, 0), .2), M(COL.stone[1], { roughness: .95 }), 12);
}
function updPuffType(mesh, list, t) {
  let c = 0;
  for (const P of list) {
    const a = (t - P.t) / P.d;
    if (a < 0 || a >= 1) continue;
    for (let j = 0; j < P.k; j++) {
      const h1 = hr(P.seed, j, 1), h2 = hr(P.seed, j, 2), h3 = hr(P.seed, j, 3), h4 = hr(P.seed, j, 4);
      _v.set(h1 - .5, h2 * .6, h3 - .5).multiplyScalar(1.6).add(P.n).normalize();
      const dist = P.s * (.7 + 1.1 * h4) * eOut(a);
      const sz = P.s * (.35 + .4 * h2) * (.5 + .5 * eOut(Math.min(1, a * 2.5))) * (1 - a * a);
      D.position.copy(P.p).addScaledVector(_v, dist).addScaledVector(UP, P.s * .5 * a);
      D.rotation.set(h1 * 6, h3 * 6 + a, 0); D.scale.setScalar(Math.max(1e-4, sz)); D.updateMatrix();
      if (c >= mesh.instanceMatrix.count) break;
      mesh.setMatrixAt(c++, D.matrix);
    }
  }
  mesh.count = c; if (c) mesh.instanceMatrix.needsUpdate = true;
}
// éclats au choc de la pierre sur le socle (0.74) : paraboles, rebond sur le socle ou l'herbe, puis disparition
const CHIPS = [];
function buildChips(p0) {
  for (let j = 0; j < 7; j++) {
    const a = (HOOK.thHit + R(-70, 70)) * DEG, sp = R(1.0, 2.2), vy = R(1.4, 2.6);
    CHIPS.push({ p: p0.clone(), v: V(Math.sin(a) * sp, vy, Math.cos(a) * sp), s: R(.025, .05), w: V(R(-9, 9), R(-9, 9), R(-9, 9)) });
  }
}
function updFx(t) {
  updPuffType(dustMesh, PUFF.dust, t);
  updPuffType(mortarMesh, PUFF.mortar, t);
  if (t >= T.hit && t < T.hit + 1.0) {
    let c = 0;
    for (const K of CHIPS) {
      const a = t - T.hit;
      const x = K.p.x + K.v.x * a, z = K.p.z + K.v.z * a, r = Math.hypot(x, z);
      const floor = r < 1.5 ? PLINTH_TOP : GROUND;
      let y = K.p.y + K.v.y * a - .5 * G * 1.6 * a * a;
      const settled = y < floor + K.s * .5;
      if (settled) y = floor + K.s * .5;
      const k = 1 - lin(.65, 1.0, a);
      D.position.set(settled ? K.p.x + K.v.x * a * .9 : x, y, settled ? K.p.z + K.v.z * a * .9 : z);
      D.rotation.set(K.w.x * Math.min(a, .35), K.w.y * Math.min(a, .35), K.w.z * Math.min(a, .35)); D.scale.setScalar(K.s * k + 1e-4);
      D.updateMatrix(); chipMesh.setMatrixAt(c++, D.matrix);
    }
    chipMesh.count = c; chipMesh.instanceMatrix.needsUpdate = true;
  } else chipMesh.count = 0;
}

// ===========================================================================================================
// VAGUE (1.45) : une crête arrive du large vers l'îlot à l'avant gauche, gifle la roche et explose en écume :
// gerbe de 30 paquets d'écume + 16 gouttes, nappe d'écume qui s'étale puis se dissout.
const WAVE_TH = -35 * DEG, WAVE_R = 3.24;
const WN = V(Math.sin(WAVE_TH), 0, Math.cos(WAVE_TH)), WT = V(Math.cos(WAVE_TH), 0, -Math.sin(WAVE_TH));
let crest, crestFoam, sprayMesh, foamSheet, SPRAY = [];
function buildWave() {
  const g = new THREE.CylinderGeometry(1, 1, 1, 10, 1, false, 0, PI); g.rotateZ(PI / 2);   // demi-cylindre couché le long de x, bombé vers le haut
  crest = mk(jit(g, .04), M(0x4f7d86, { roughness: .25 }), 0, 0, 0); crest.castShadow = false; crest.visible = false;
  crestFoam = mk(jit(new THREE.CylinderGeometry(1, 1, 1, 10, 1, false, 0, PI).rotateZ(PI / 2), .06), M(COL.foam, { roughness: .6 }), 0, 0, 0);
  crestFoam.castShadow = false; crestFoam.visible = false;
  sprayMesh = inst(new THREE.IcosahedronGeometry(1, 0), M(COL.foam, { roughness: .55 }), 64);
  for (let j = 0; j < 62; j++) {
    const big = j < 40, u = R(-.6, .6), col = Math.exp(-u * u * 4);         // gerbe plus haute au centre
    SPRAY.push({
      t0: T.wave + R(0, .08) + (big ? 0 : .03), p: V(0, 0, 0).addScaledVector(WT, u).addScaledVector(WN, WAVE_R + R(-.02, .12)).setY(R(.12, .35)),
      v: V(0, 0, 0).addScaledVector(WN, big ? R(.3, 1.3) : R(.6, 1.8)).addScaledVector(WT, R(-.6, .6) + u * .9)
        .setY((big ? R(3.0, 4.6) : R(4.2, 5.6)) * (.75 + .45 * col)),
      s: big ? R(.09, .19) : R(.035, .07), ph: R(0, 6),
    });
  }
  const sg = new THREE.CircleGeometry(1, 14); sg.rotateX(-PI / 2);
  const P = sg.attributes.position;
  for (let i = 1; i < P.count; i++) { const k = .75 + .45 * hr(i, 3.3); P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); }
  foamSheet = mk(sg, M(C(COL.foam).lerp(C(COL.sea1), .2), { roughness: .7, transparent: true, opacity: .72, depthWrite: false }), 0, 0, 0);
  foamSheet.castShadow = false; foamSheet.renderOrder = 2; foamSheet.visible = false;
}
function updWave(t) {
  // crête : du large (r 4.5) jusqu'à la roche (r 3.3), elle se creuse, monte, puis s'écrase dans l'écume
  const on = t > T.wave0 && t < T.wave + .2;
  crest.visible = crestFoam.visible = on;
  if (on) {
    const u = lin(T.wave0, T.wave, t), crash = lin(T.wave, T.wave + .2, t);
    const r = lerp(4.6, WAVE_R + .1, eIn(u)), x = WN.x * r, z = WN.z * r, sy = seaY(x, z, t);
    const h = lerp(.04, .3, u * u) * (1 - crash), len = lerp(1.6, 1.05, u), th = lerp(.22, .3, u);
    crest.position.set(x, sy - .02, z); crest.rotation.set(0, WAVE_TH, 0); crest.scale.set(len, Math.max(.01, h), th);
    crestFoam.position.set(x - WN.x * th * .25, sy - .02 + h * .25, z - WN.z * th * .25); crestFoam.rotation.set(0, WAVE_TH, 0);
    crestFoam.scale.set(len * .9, Math.max(.01, h * .8), th * .55 * (1 + crash));
  }
  // gerbe
  const sOn = t >= T.wave && t < T.wave + 1.3;
  sprayMesh.visible = sOn;
  if (sOn) {
    let c = 0;
    for (const S of SPRAY) {
      const a = t - S.t0; if (a < 0) continue;
      const x = S.p.x + S.v.x * a, z = S.p.z + S.v.z * a, y = S.p.y + S.v.y * a - .5 * G * a * a;
      if (y < seaY(x, z, t) - .05 && a > .1) continue;
      const k = (.55 + .45 * eOut(Math.min(1, a * 6))) * (1 - .45 * lin(.3, 1.0, a));
      D.position.set(x, y, z); D.rotation.set(S.ph + a * 3, S.ph * 2, a * 2); D.scale.set(S.s * k, S.s * k * 1.2, S.s * k);
      D.updateMatrix(); sprayMesh.setMatrixAt(c++, D.matrix);
    }
    sprayMesh.count = c; sprayMesh.instanceMatrix.needsUpdate = true;
  }
  // nappe d'écume au pied de la roche
  const fOn = t >= T.wave && t < T.wave + 1.6;
  foamSheet.visible = fOn;
  if (fOn) {
    const a = t - T.wave, x = WN.x * (WAVE_R + .25), z = WN.z * (WAVE_R + .25);
    const r = .3 + .8 * eOut(Math.min(1, a / .6));
    foamSheet.position.set(x, seaY(x, z, t) + .035, z); foamSheet.rotation.set(0, WAVE_TH + a * .15, 0);
    foamSheet.scale.set(r * 1.25, 1, r * .8 * (1 - .4 * lin(.6, 1.6, a)));
    foamSheet.material.opacity = .72 * (1 - lin(.3, 1.4, a));
  }
}

// ===========================================================================================================
// PLANCHES CLOUÉES (porte ×3, w1, w2) et PIED-DE-BICHE. Planche : levier (le bout côté caméra sort du mur, 0.12 s),
// pivot de ~70° autour du clou du bout opposé (0.12 s), chute à plat sur le socle (impact à +0.32 s), puis elles
// s'envolent en rétrécissant (convention de la série).
// [θ°, y, longueur, largeur, épaisseur, angle dans le plan du mur, bout levé (-1 gauche / +1 droite), décalage radial, pose au sol [θ°, r, lacet°, étage]]
const PLK = [
  [0, 1.65, .9, .1, .035, .35, -1, .136, [-5, 1.31, 8, 0]],
  [0, 1.90, .9, .1, .035, -.35, -1, .1, [3, 1.29, -6, 1]],
  [0, 2.15, .9, .1, .035, 0, -1, .136, [-1, 1.32, 2, 2]],
  [30, 2.9, .62, .09, .03, .95, -1, .1, [33, 1.31, 10, 0]],
  [-30, 3.95, .62, .09, .03, -.95, 1, .1, [-31, 1.31, -12, 0]],
];
let planks = [], bar, barClaw;
function buildPlanks() {
  const nailMat = M(0x2b2826, { roughness: .6, metalness: .4 });
  PLK.forEach((d, n) => {
    const [th, y, L, h, e, ang, lev, off, land] = d;
    const g = group();
    const geo = jit(new THREE.BoxGeometry(L, h, e, 3, 1, 1), .012);
    const col = C(COL.plank).offsetHSL(R(-.02, .02), R(-.05, .03), R(-.06, .05));
    const pm = mk(geo, M(col, { roughness: .95 }), 0, 0, 0, g); pm.castShadow = false;
    // veines plus sombres et bout fendu
    const vm = M(col.clone().multiplyScalar(.72), { roughness: 1 });
    for (const vy of [-h * .22, h * .18]) { const v = mk(new THREE.BoxGeometry(L * R(.5, .8), .006, .004), vm, R(-.1, .1), vy, e / 2 + .001, g); v.castShadow = false; }
    for (const s of [-1, 1]) { const nl = mk(new THREE.CylinderGeometry(.013, .013, .012, 6).rotateX(PI / 2), nailMat, s * (L / 2 - .06), 0, e / 2 + .004, g); nl.castShadow = false; }
    // pose sur le mur (repère de la facette, tourné de ang dans le plan du mur)
    const W = new THREE.Object3D(); onFacet(W, th * DEG, y, DR.frame + off - .1 + .0); W.rotateZ(ang); W.updateMatrix();
    const qw = W.quaternion.clone(), pw = W.position.clone();
    const ex = XA.clone().applyQuaternion(qw), ey = YA.clone().applyQuaternion(qw), ez = ZA.clone().applyQuaternion(qw);
    const pivL = V(-lev * L / 2, 0, -e / 2);
    const pivW = pivL.clone().applyQuaternion(qw).add(pw);
    const [lth, lr, lyaw, lvl] = land;
    const qLand = qAxis(YA, (lth + lyaw) * DEG).multiply(qAxis(XA, -PI / 2));
    const pLand = polar(lth, lr, PLINTH_TOP + e / 2 + lvl * .036 + .002);
    planks.push({ g, L, h, e, lev, T0: T.lev[n], qw, pw, ex, ey, ez, pivL, pivW, qLand, pLand, out: n < 3 ? 4.42 : 4.95 + .06 * (n - 3) });
  });
  // pied-de-biche : barre hexagonale rouge, col de cygne et griffe sombres ; origine = pointe de la griffe
  bar = group(); bar.visible = false;
  const red = M(COL.crowbar, { roughness: .45, metalness: .35 }), steel = M(0x2c2f33, { roughness: .4, metalness: .6 });
  const shaft = mk(new THREE.CylinderGeometry(.022, .022, .56, 6), red, 0, .36, 0, bar);
  const neck = mk(new THREE.CylinderGeometry(.021, .021, .1, 6), steel, 0, 0, 0, bar);
  neck.position.set(0, .06, .03); neck.rotation.x = -.6;
  const claw = mk(new THREE.BoxGeometry(.05, .1, .018), steel, 0, .015, .045, bar); claw.rotation.x = -1.25;
  const tip = mk(new THREE.BoxGeometry(.04, .07, .016), steel, 0, .66, .012, bar); tip.rotation.x = .3;
  [shaft, neck, claw, tip].forEach(m => { m.castShadow = false; });
  barClaw = claw;
}
const _pq = new THREE.Quaternion(), _pp = V(0, 0, 0);
// pose de la planche n à l'instant t (dans _pq, _pp) ; renvoie false si cachée
function plankPose(P, t) {
  const a = t - P.T0;
  if (a < 0) { _pq.copy(P.qw); _pp.copy(P.pw); return true; }
  const lever = .2 * eOut(lin(0, .12, a)), swing = 1.2 * eIn(lin(.12, .24, a));
  // rotation autour du clou du bout opposé : sortie (axe ey du mur) puis bascule vers le bas (axe ez)
  _q.copy(qAxis(P.ez, -P.lev * swing)).multiply(qAxis(P.ey, -P.lev * lever));
  const qA = _q.clone().multiply(P.qw);
  const pA = P.pivL.clone().applyQuaternion(qA).negate().add(P.pivW);
  if (a < .24) { _pq.copy(qA); _pp.copy(pA); return true; }
  if (a < .32) {                                                   // chute libre et mise à plat
    const v = lin(.24, .32, a);
    // pose au moment du lâcher
    const qR = qAxis(P.ez, -P.lev * 1.2).multiply(qAxis(P.ey, -P.lev * .2)).multiply(P.qw);
    const pR = P.pivL.clone().applyQuaternion(qR).negate().add(P.pivW);
    _pq.copy(qR).slerp(P.qLand, eIn(v)); _pp.copy(pR).lerp(P.pLand, v); _pp.y = lerp(pR.y, P.pLand.y, v * v);
    return true;
  }
  _pq.copy(P.qLand); _pp.copy(P.pLand);
  if (a < .5) { _pp.y += .03 * bump(.32, .5, a); _pq.multiply(qAxis(XA, .05 * bump(.32, .5, a))); }
  const o = lin(P.out, P.out + .3, t);
  if (o >= 1) return false;
  if (o > 0) _pp.y += eOut(o) * .5;
  return true;
}
function updPlanks(t) {
  for (const P of planks) {
    const vis = t < P.out + .3 && plankPose(P, t);
    P.g.visible = vis;
    if (!vis) continue;
    P.g.position.copy(_pp); P.g.quaternion.copy(_pq);
    const o = lin(P.out, P.out + .3, t); P.g.scale.setScalar(Math.max(.001, 1 - eIn(o)));
  }
  updBar(t);
}
// pied-de-biche : griffe au bout levé de la planche courante ; la barre pivote de .5 rad pendant le levier ;
// entre deux planches il saute en arc (coordonnées cylindriques, sans traverser le mur)
function barPoseFor(n, t, outP, outQ) {
  const P = planks[n], a = t - P.T0;
  plankPose(P, Math.min(t, P.T0 + .12));
  _v.set(P.lev * (P.L / 2 - .05), -P.h * .3, -P.e / 2 - .004).applyQuaternion(_pq).add(_pp);   // derrière le bout levé
  outP.copy(_v);
  // barre : vers l'extérieur et de côté ; elle se redresse vers l'extérieur pendant le levier
  const d0 = V(0, 0, 0).addScaledVector(P.ex, P.lev * .8).addScaledVector(P.ez, .5).addScaledVector(P.ey, -.3).normalize();
  const ax = V(0, 0, 0).crossVectors(d0, P.ez).normalize();
  const ang = .5 * eOut(lin(0, .12, a)) - .08 * bump(.12, .3, a);
  const d = d0.clone().applyAxisAngle(ax, ang);
  outQ.setFromUnitVectors(YA, d);
  return outP;
}
const _bp0 = V(0, 0, 0), _bp1 = V(0, 0, 0), _bq0 = new THREE.Quaternion(), _bq1 = new THREE.Quaternion();
function updBar(t) {
  const on = t >= T.bar0 && t < T.barOut + .25;
  bar.visible = on;
  if (!on) return;
  let n = 0; while (n < 4 && t >= T.lev[n] + .14) n++;
  const tn = T.lev[n];
  barPoseFor(n, Math.max(t, n ? tn - .001 : t), _bp1, _bq1);
  let sc = 1;
  if (n > 0 && t < tn - .02) {                                   // saut depuis la planche précédente
    const t0 = T.lev[n - 1] + .14, k = eInOut(lin(t0, tn - .02, t));
    barPoseFor(n - 1, t0, _bp0, _bq0);
    const r0 = Math.hypot(_bp0.x, _bp0.z), r1 = Math.hypot(_bp1.x, _bp1.z);
    const a0 = Math.atan2(_bp0.x, _bp0.z); let a1 = Math.atan2(_bp1.x, _bp1.z);
    const rr = lerp(r0, r1, k) + .3 * Math.sin(PI * k), aa = lerp(a0, a1, k);
    _bp1.set(Math.sin(aa) * rr, lerp(_bp0.y, _bp1.y, k) + .12 * Math.sin(PI * k), Math.cos(aa) * rr);
    _bq1.copy(_bq0).slerp(_bq1, k);
  }
  if (t < T.bar0 + .2) sc = Math.max(.001, backOut(lin(T.bar0, T.bar0 + .2, t)));
  if (t >= T.barOut) { const o = lin(T.barOut, T.barOut + .25, t); sc = Math.max(.001, 1 - eIn(o)); _bp1.y += eOut(o) * .8; _bp1.addScaledVector(planks[4].ez, eOut(o) * .4); }
  bar.position.copy(_bp1); bar.quaternion.copy(_bq1); bar.scale.setScalar(sc * 1.25);   // un peu plus gros : lisible sur téléphone
}

// ===========================================================================================================
// ÉPAVE GRISE : coque de barque en lattes (coque extérieure grise, intérieur plus sombre), tableau arrière, 2 bancs,
// trou noir, bordé arraché, aviron cassé. Échouée sur le bord de l'îlot ; 4.60 elle racle et pivote vers la mer,
// 4.80 bascule nez en bas par-dessus le bord, 5.00 plouf, puis coule (bulles) jusqu'à 5.60.
const WK = { L: 1.1, B: .5, Dp: .26 };
let wreck, dropMesh, ripple, bubbleMesh, DROPS = [], BUBBLES = [];
const W_SPLASH = polar(50, 3.42);                // point d'entrée dans l'eau (visible en bas du plan S1C)
function hullGeo(L, B, Dp) {
  const xs = [-.5, -.36, -.18, 0, .18, .34, .5], hw = [.8, .93, 1, 1, .9, .6, 0], sh = [.92, .95, .98, 1, 1.04, 1.12, 1.24], kl = [.14, .04, 0, 0, .03, .12, .4];
  const sec = [[-1, 1], [-.86, .34], [0, 0], [.86, .34], [1, 1]];   // (z, y) relatifs : plat-bord, bouchain, quille
  const rows = xs.map((x, j) => sec.map(([zz, yy]) => {
    const yk = kl[j] * Dp, ys = sh[j] * Dp;
    return [x * L, yy === 1 ? ys : yy === 0 ? yk : lerp(yk, ys, .34), zz * hw[j] * B / 2];
  }));
  const pos = [], col = [];
  const dark = C(0x4e4b44), base = C(COL.wreck), moss = C(0x5c6447);
  const pushV = (p) => { pos.push(p[0], p[1], p[2]); const k = clamp(1 - p[1] / (Dp * .5)); const cc = base.clone().lerp(moss, k * .55); col.push(cc.r, cc.g, cc.b); };
  for (let j = 0; j < xs.length - 1; j++) for (let s = 0; s < 4; s++) {
    const a = rows[j][s], b = rows[j][s + 1], c = rows[j + 1][s], d = rows[j + 1][s + 1];
    if (j === 4 && s === 3) continue;                                // trou dans le bordé (côté +z, vers l'avant)
    pushV(a); pushV(c); pushV(b); pushV(b); pushV(c); pushV(d);
  }
  // tableau arrière
  const r0 = rows[0];
  for (let s = 1; s < 4; s++) { pushV(r0[0]); pushV(r0[s]); pushV(r0[s + 1]); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}
function buildWreck() {
  wreck = group();
  const { L, B, Dp } = WK;
  const hg = hullGeo(L, B, Dp);
  const hull = mk(hg, M(0xffffff, { vertexColors: true, roughness: .95, side: THREE.FrontSide }), 0, 0, 0, wreck);
  const inner = mk(hg, M(0x5d5850, { roughness: 1, side: THREE.BackSide }), 0, 0, 0, wreck); inner.castShadow = false;
  hull.castShadow = true;
  const wood = M(0x8a8273, { roughness: .95 });
  for (const x of [-.2, .12]) { const b = mk(new THREE.BoxGeometry(.09, .025, B * .9), wood, x * L, Dp * .7, 0, wreck); b.castShadow = false; }
  // plats-bords
  for (const s of [-1, 1]) {
    const pb = mk(new THREE.BoxGeometry(L * .78, .03, .035), wood, -.06 * L, Dp * 1.0, s * B * .47, wreck); pb.rotation.y = s * .06; pb.castShadow = false;
  }
  // trou noir et bordé arraché
  const hole = mk(new THREE.CircleGeometry(.07, 6), M(0x141210, { roughness: 1, side: THREE.DoubleSide }), .22 * L, Dp * .42, B * .44, wreck);
  hole.rotation.y = .25; hole.castShadow = false;
  const torn = mk(new THREE.BoxGeometry(.24, .05, .012), wood, .3 * L, Dp * .5, B * .5, wreck); torn.rotation.set(.3, .2, -.45); torn.castShadow = false;
  // aviron cassé en travers
  const oar = mk(new THREE.CylinderGeometry(.014, .014, .62, 5), M(0x9a8f7a), -.05 * L, Dp * .95, -.02, wreck); oar.rotation.set(PI / 2, 0, PI / 2 - .35); oar.castShadow = false;
  const blade = mk(new THREE.BoxGeometry(.2, .012, .07), M(0x9a8f7a), .27, Dp * .98, -.13, wreck); blade.rotation.y = -.35; blade.castShadow = false;
  // gerbe, rond, bulles
  dropMesh = inst(new THREE.IcosahedronGeometry(1, 0), M(COL.foam, { roughness: .5 }), 30);
  for (let j = 0; j < 28; j++) {
    const a = R(0, TAU), sp = R(.4, 1.5);
    DROPS.push({ t0: T.plouf + R(0, .06), p: V(W_SPLASH.x + Math.cos(a) * R(.05, .25), .12, W_SPLASH.z + Math.sin(a) * R(.05, .2)), v: V(Math.cos(a) * sp, R(2.2, 4.4), Math.sin(a) * sp), s: R(.035, .08) });
  }
  ripple = mk(new THREE.TorusGeometry(1, .035, 3, 28).rotateX(PI / 2), M(COL.foam, { roughness: .6, transparent: true, opacity: .8, depthWrite: false }), 0, 0, 0);
  ripple.castShadow = false; ripple.renderOrder = 2; ripple.visible = false;
  bubbleMesh = inst(new THREE.IcosahedronGeometry(1, 0), M(0xe6f2f4, { roughness: .2 }), 12);
  for (let j = 0; j < 12; j++) { const b = polar(50 + R(-4, 4), R(3.45, 3.75)); BUBBLES.push({ t0: 5.08 + j * .042 + R(0, .03), x: b.x, z: b.z, s: R(.03, .06), d: R(.18, .3) }); }
}
// pose de l'épave (groupe à l'origine de la quille, axe +x = étrave)
const W_REST = { p: V(WRECK.x, WRECK.y - .01, WRECK.z), yaw: -34 * DEG, roll: -.34, pitch: .05 };
const W_DIR = V(W_SPLASH.x - WRECK.x, 0, W_SPLASH.z - WRECK.z).normalize();
const W_YAW1 = Math.atan2(W_DIR.x, W_DIR.z);
// abscisses le long de W_DIR : bord de l'îlot (.30), sur la pente rocheuse (.637, étrave dans l'eau), au large (1.3)
function updWreck(t) {
  wreck.visible = t < T.sunk;
  if (!wreck.visible) return;
  let s = 0, y = W_REST.p.y, yaw = W_REST.yaw, roll = W_REST.roll, pitch = W_REST.pitch, sc = 1;
  if (t >= T.wreck) {
    const a = lin(T.wreck, T.edge, t), b = lin(T.edge, T.plouf, t), c = lin(T.plouf, T.sunk, t);
    yaw = lerp(W_REST.yaw, W_YAW1, eInOut(Math.min(1, a * 1.1)));
    roll = lerp(W_REST.roll, -.08, eInOut(a)) + (a > 0 && a < 1 ? .015 * Math.sin(80 * t) : 0);
    s = .3 * eIn(a);
    if (b > 0) { s = lerp(.3, .637, eIn(b)); y = lerp(W_REST.p.y, .42, eIn(b)); pitch = lerp(W_REST.pitch, -1.0, Math.min(1, b * 1.4)); }
    if (c > 0) {
      s = lerp(.637, 1.3, eOut(c)); y = lerp(.42, -.85, c * c * .6 + c * .4);
      pitch = lerp(-1.0, -.6, eOut(c)) + .1 * Math.sin(7 * c); roll = -.08 - .35 * c; sc = 1 - lin(.8, 1, c);
    }
  }
  wreck.position.set(W_REST.p.x + W_DIR.x * s, y, W_REST.p.z + W_DIR.z * s);
  wreck.quaternion.copy(qAxis(YA, yaw - PI / 2)).multiply(qAxis(ZA, pitch)).multiply(qAxis(XA, roll));
  wreck.scale.setScalar(Math.max(.001, sc));
}
function updSplash(t) {
  const on = t >= T.plouf && t < T.plouf + 1.0;
  dropMesh.visible = on;
  if (on) {
    let c = 0;
    for (const P of DROPS) {
      const a = t - P.t0; if (a < 0) continue;
      const x = P.p.x + P.v.x * a, z = P.p.z + P.v.z * a, y = P.p.y + P.v.y * a - .5 * G * a * a;
      if (y < seaY(x, z, t) - .04 && a > .1) continue;
      const k = .6 + .4 * eOut(Math.min(1, a * 8));
      D.position.set(x, y, z); D.rotation.set(a * 4, a * 3, 0); D.scale.set(P.s * k, P.s * k * 1.3, P.s * k);
      D.updateMatrix(); dropMesh.setMatrixAt(c++, D.matrix);
    }
    dropMesh.count = c; dropMesh.instanceMatrix.needsUpdate = true;
  }
  const ro = t >= T.plouf && t < T.plouf + 1.2;
  ripple.visible = ro;
  if (ro) {
    const a = (t - T.plouf) / 1.2, r = .2 + 1.0 * eOut(a);
    ripple.position.set(W_SPLASH.x, seaY(W_SPLASH.x, W_SPLASH.z, t) + .03, W_SPLASH.z); ripple.scale.set(r, 1, r);
    ripple.material.opacity = .85 * (1 - a);
  }
  const bo = t >= 5.08 && t < T.sunk + .2;
  bubbleMesh.visible = bo;
  if (bo) {
    let c = 0;
    for (const B of BUBBLES) {
      const a = (t - B.t0) / B.d; if (a < 0 || a >= 1) continue;
      const k = a < .75 ? eOut(a / .75) : 1 - (a - .75) / .25 * .9;
      D.position.set(B.x, seaY(B.x, B.z, t) + .01, B.z); D.rotation.set(0, 0, 0); D.scale.set(B.s * k, B.s * k * .75, B.s * k);
      D.updateMatrix(); bubbleMesh.setMatrixAt(c++, D.matrix);
    }
    bubbleMesh.count = c; bubbleMesh.instanceMatrix.needsUpdate = true;
  }
}

// ===========================================================================================================
// TRUELLE : lame en losange (acier), col coudé, manche en bois. Elle suit la spirale par la face (θ 0) et tape la
// dernière pierre de chaque assise juste après qu'elle s'est posée.
let trowel, TAPS = [];
function buildTrowel() {
  trowel = group(); trowel.visible = false;
  const steel = M(0x9aa3a8, { roughness: .35, metalness: .3 }), woodM = M(COL.wood, { roughness: .7 });   // acier clair : lisible sur la pierre
  const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(.065, .06); sh.lineTo(0, .2); sh.lineTo(-.065, .06); sh.lineTo(0, 0);
  const bg = new THREE.ExtrudeGeometry(sh, { depth: .008, bevelEnabled: false }); bg.translate(0, 0, -.004);
  const blade = mk(bg, steel, 0, .2, 0, trowel);
  const shank = mk(new THREE.CylinderGeometry(.008, .008, .1, 5), steel, 0, .16, .035, trowel); shank.rotation.x = .75;
  const handle = mk(new THREE.CylinderGeometry(.02, .016, .13, 7), woodM, 0, .065, .07, trowel); handle.rotation.x = .12;
  [blade, shank, handle].forEach(m => { m.castShadow = false; });
}
function trowelSpot(k, out) { const sl = SLOT[sid(k, 0)]; out.copy(ZA).multiplyScalar(HD + .004).applyQuaternion(sl.q).add(sl.p); return out; }
const _tp0 = V(0, 0, 0), _tp1 = V(0, 0, 0);
function updTrowel(t) {
  const t0 = TAPS[0].t - .45, t1 = TAPS[TAPS.length - 1].t + .38;
  const on = t >= t0 && t < t1;
  trowel.visible = on;
  if (!on) return;
  let c = 0; while (c < TAPS.length - 1 && t > TAPS[c].t + .12) c++;
  trowelSpot(TAPS[c].k, _tp1);
  if (c > 0) { const k = eInOut(lin(TAPS[c - 1].t + .12, TAPS[c].t - .14, t)); trowelSpot(TAPS[c - 1].k, _tp0); _tp1.lerpVectors(_tp0, _tp1, k); }
  const tau = TAPS[c].t;
  const down = t <= tau ? eIn(lin(tau - .09, tau, t)) : 1 - eOut(lin(tau, tau + .14, t));
  let sc = 1;
  if (t < t0 + .2) sc = Math.max(.001, backOut(lin(t0, t0 + .2, t)));
  if (t > t1 - .25) { const o = lin(t1 - .25, t1, t); sc = Math.max(.001, 1 - eIn(o)); _tp1.y += eOut(o) * .6; _tp1.z += eOut(o) * .3; }
  // le talon du manche frappe la face de la pierre ; la truelle penche vers l'extérieur (jamais dans le mur)
  trowel.position.set(_tp1.x + .03, _tp1.y - .02, _tp1.z + .012 + .15 * (1 - down));
  trowel.rotation.set(1.05 - .25 * down, .45, 0);
  trowel.scale.setScalar(sc * 1.3);                      // un peu plus grande : lisible sur téléphone
}

// ===========================================================================================================
// RENFONCEMENTS DES FENÊTRES w3 / w4 (apparaissent à 9.4 et restent jusqu'à la fin) ; intérieur sombre du fût
let winRec = [];
function buildWindows() {
  const mat = SH.darkMat || M(0x161412, { roughness: 1 });
  SH.winRecess = SH.winRecess || {};
  WINS.slice(2).forEach((w, n) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(WIN.w, WIN.h, .03), mat); scene.add(m);
    onFacet(m, w.th * DEG, w.y, DR.recess); m.castShadow = false; m.visible = false;
    winRec.push({ m, t: T.wins[n] }); SH.winRecess[w.name] = m;
  });
}
function updWindows(t) {
  for (const W of winRec) {
    W.m.visible = t >= W.t;
    if (W.m.visible) W.m.scale.setScalar(Math.max(.001, backOut(lin(W.t, W.t + .25, t))));
  }
}
// l'intérieur sombre du fût (scene3.js) monte jusqu'à 7.4 : au-dessus de la couronne cassée il remplirait le ciel.
// On le coupe à 4.62 ; au-dessus, l'intérieur visible est la face intérieure sombre des pierres.
function clipInner() {
  const inner = scene.children.find(o => o.isMesh && o.material && o.material.side === THREE.BackSide && o.geometry?.parameters?.height === 6.0);
  if (inner) inner.material.clippingPlanes = [new THREE.Plane(V(0, -1, 0), 4.62)];
  else if (DEBUG) console.warn("[m1] intérieur du fût introuvable");
}

// ===========================================================================================================
// SONS et bouffées programmées
function schedule() {
  // accroche
  ev(T.tip, "pierre_chute");
  const sl = SLOT[FALL_ID];
  const nHit = polar(HOOK.thHit, 1, 0);
  puffAt("dust", T.hit, polar(HOOK.thHit, HOOK.rHit, PLINTH_TOP + .03), V(0, .6, 0).add(nHit), .28, 16, .7);
  puffAt("dust", T.bnc, polar(HOOK.thB, HOOK.rB, GROUND + .03), V(0, .5, 0).add(nHit), .14, 8, .5);
  puffAt("dust", T.rest, polar(HOOK.thR, HOOK.rR + .1, GROUND + .02), V(0, .4, 0).add(nHit), .09, 6, .45);
  buildChips(polar(HOOK.thHit, HOOK.rHit, PLINTH_TOP + .08));
  // vague
  ev(T.wave, "vague_choc");
  // planches
  T.lev.forEach((t, n) => {
    if (n < 3) ev(t, "pied_de_biche"); else { ev(t, "pied_de_biche", { v: .6 }); ev(t + .1, "craque"); }
    ev(t + .32, "planche_chute", { v: n < 3 ? 1 : .85 });
    const P = planks[n]; puffAt("dust", t + .32, P.pLand.clone().setY(PLINTH_TOP + .02), V(0, .5, 0).add(polar(PLK[n][8][0], 1)), .09, 6, .45);
  });
  // épave
  ev(T.wreck, "barque_racle", { d: .4 });
  ev(T.plouf, "plouf");
  ev(5.1, "bulles", { d: .5 });
  // retour des pierres : envol (une sur deux), clac accordé + bouffée de mortier à chaque atterrissage
  for (const S of STONES) if (S.kind === "fly") {
    if (S.j % 2 === 0) ev(S.tLift, "envol", { v: .8 });
    ev(S.tLand, "pierre", { f: Math.round(1100 * (1 + .06 * (hr(S.j, 4.2) - .5))) });
    ev(S.tLand + .01, "mortier", { v: .7 });
    const sl2 = SLOT[S.id];
    puffAt("dust", S.tLift - .02, S.rest.p.clone().setY(GROUND + .02), UP, .1, 6, .45);
    puffAt("mortar", S.tLand, sl2.p.clone().addScaledVector(sl2.n, .16).addScaledVector(UP, -.12), sl2.n.clone().add(V(0, .2, 0)), .1, 7, .4);
  }
  // spirale : un clac sur trois, plus aigu à chaque assise (pentatonique de ré : D6 E6 F#6 A6 B6)
  const NOTE = { 3: 1175, 4: 1319, 5: 1480, 6: 1760, 7: 1976 };
  const news = STONES.filter(S => S.kind === "new").sort((a, b) => a.n - b.n);
  for (const S of news) {
    if (S.n % 3 === 0) ev(S.tLand, "pierre", { f: NOTE[S.k], v: .8 });
    const sl2 = SLOT[S.id];
    puffAt("mortar", S.tLand, sl2.p.clone().addScaledVector(sl2.n, .15).addScaledVector(UP, -.13), sl2.n.clone().add(V(0, .3, 0)), .065, 4, .32);
  }
  // truelle : dernière pierre de chaque assise
  for (let k = 3; k < NK; k++) {
    const last = news.filter(S => S.k === k).pop();
    TAPS.push({ k, t: last.tIn + T.newDur + .04 });
  }
  TAPS.forEach(tp => ev(tp.t, "truelle"));
  // fenêtres w3 / w4
  T.wins.forEach(t => ev(t, "toc", { v: .8 }));
}

// ===========================================================================================================
export function build() {
  setSeed(301);
  clipInner();
  buildStones();
  buildTufts();
  buildPuffs();
  buildWave();
  buildPlanks();
  buildWreck();
  buildTrowel();
  buildWindows();
  schedule();
}

// fonction pure de t : à CHAQUE appel, chaque objet du module est réécrit (visible, position, échelle), même hors de
// sa fenêtre (aucun cache d'une image à l'autre : les images sont rendues dans le désordre sur 4 onglets)
export function update(t) {
  updStones(t);
  updTufts(t);
  updFx(t);
  updWave(t);
  updPlanks(t);
  updWreck(t);
  updSplash(t);
  updTrowel(t);
  updWindows(t);
}
