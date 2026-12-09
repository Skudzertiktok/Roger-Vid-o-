// ===========================================================================================================
// Module m1_ruine — épisode 6 « UN MOULIN ABANDONNÉ → MAISON D'HIVER », fenêtre 0 → 11 s (plans S1, S2, S3).
// Image 0 (accroche) : vieux moyeu noirci au bout d'un moignon d'arbre, moignon d'aile cassé (haut-gauche), aile
// cassée qui pend (bas-droite, de travers, treillis troué, lambeaux de toile) ; vieille couverture du chapeau
// (bardeaux gris cabossés, 4 trous sur la charpente de m2, mousse, bardeaux de travers) ; pierre noircie (calque
// sale texturé posé à +.022 sur la tour et le socle) ; lierre (5 lanières, ~440 feuilles) ; porte condamnée (4 planches),
// fenêtres 0 et 2 clouées en croix, fenêtres 1 et 3 : vieux cadre + éclats de vitre sale ; débris (3 sacs, roue cassée,
// 2 caisses, seau, planches), ronces et herbes hautes en 4 touffes ; benne bleue en SKIP.
//   0.35  l'aile craque (secousses) ; 0.50 elle se décroche et tombe en basculant ; 0.95 elle s'écrase à plat en
//         HOOK_HIT : 3 morceaux qui s'écartent, éclats de bois, nuage de poussière
//   1.40  dépose du vieux chapeau : rangées de l'égout vers la pointe, côté filmé d'abord ; chaque bardeau glisse,
//         quitte l'égout en tournoyant (tout est hors champ à 3.4) ; 2.62 l'arbre recule, 2.80 moyeu + moignons tombent
//   3.52  lierre : 5 lanières (toutes les 0.46 s) qui se décollent du haut vers le bas, se replient puis volent à la benne
//   6.00  planches de la porte, des fenêtres, cadres et vitres, morceaux d'aile, moyeu, sacs, roue, caisses, seau,
//         planches, ronces : un objet à la fois, en arc, dans la benne (le tas monte dans la benne)
//   7.62  haute pression : 4 colonnes de façade (θ −90° → 0°, S3A) puis 4 (0° → 90°, S3B), en serpentin, socle compris ;
//         calque sale coupé par un plan horizontal derrière le jet, ruissellement sombre qui sèche, brume, gouttelettes
//   10.60 la benne glisse vers le bord de l'île et tombe ; à 10.9 il ne reste rien de m1
// Registre : lit SH.SHOTS (orientation des brumes et de la lance) ; écrit SH.towerMat / SH.plinthMat (sale → propre
// à 7.6, sous le calque sale). Ne dépose rien.
// ===========================================================================================================
import { THREE, M, mk, jit, ev, clamp, lerp, sm, lin, eOut, eIn, eInOut, backOut, hr, R, setSeed, V, C } from "../core.js";
import { MILL, towerR, towerPoint, towerNormal, capPoint, capNormal, CAP_SLOPE, DOOR, WINDOWS, WIN, HUB, HOOK_HIT, SKIP, COL, SH, DEG, softTex } from "./layout.js";
import { scene } from "../core.js";

const PI = Math.PI, TAU = 2 * PI;
const D = new THREE.Object3D();
const UP = V(0, 1, 0);
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const _v = V(0, 0, 0), _v2 = V(0, 0, 0), _v3 = V(0, 0, 0), _p = V(0, 0, 0), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
const _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _s = V(1, 1, 1), _c = new THREE.Color();
const qAx = (ax, a) => new THREE.Quaternion().setFromAxisAngle(ax, a);
const qE = (x, y, z, o = "XYZ") => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, o));
const _ax = V(0, 0, 0), _ay = V(0, 0, 0), _az = V(0, 0, 0), _mb = new THREE.Matrix4();
function qAim(dirY, hintZ, out) {                       // +y local → dirY ; +z local au plus près de hintZ
  _ay.copy(dirY).normalize(); _ax.crossVectors(_ay, hintZ).normalize(); _az.crossVectors(_ax, _ay);
  _mb.makeBasis(_ax, _ay, _az); return out.setFromRotationMatrix(_mb);
}
function qAimX(dirX, out) {                             // +x local → dirX, +y local au plus près du haut
  _ax.copy(dirX).normalize(); _az.crossVectors(_ax, UP); if (_az.lengthSq() < 1e-6) _az.set(0, 0, 1); _az.normalize(); _ay.crossVectors(_az, _ax);
  _mb.makeBasis(_ax, _ay, _az); return out.setFromRotationMatrix(_mb);
}
let root;
function inst(geo, mat, n, parent) {
  const m = new THREE.InstancedMesh(geo, mat, n); m.count = 0; m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false;
  (parent || root).add(m); return m;
}
const add = (geo, mat, x, y, z, parent, shadow = true) => { const m = mk(geo, mat, x, y, z, parent || root); m.castShadow = shadow; return m; };
const bx = (w, h, d, mat, x, y, z, parent, shadow = true) => add(new THREE.BoxGeometry(w, h, d), mat, x, y, z, parent, shadow);
function tube(a, b, r, mat, parent, seg = 5, shadow = true) {
  const d = b.clone().sub(a), L = d.length();
  const m = add(new THREE.CylinderGeometry(r, r, L, seg), mat, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, parent, shadow);
  m.quaternion.setFromUnitVectors(UP, d.normalize()); return m;
}
const _cp = V(0, 0, 0);
function camPos(t) {
  const S = SH.SHOTS; if (!S) return _cp.set(2, 5, 18);
  const s = S.find(s => t >= s.t0 && t < s.t1) || S[S.length - 1]; return _cp.copy(s.f(t)[0]);
}
function triTo(pos, a, b, c, want) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  if (nx * want[0] + ny * want[1] + nz * want[2] < 0) [b, c] = [c, b];
  pos.push(...a, ...b, ...c);
}
function geoOf(pos) { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g; }
function tubGeo(L0, W0, L1, W1, H) {                     // cuve ouverte (benne)
  const b = [[-L0 / 2, 0, -W0 / 2], [L0 / 2, 0, -W0 / 2], [L0 / 2, 0, W0 / 2], [-L0 / 2, 0, W0 / 2]];
  const u = [[-L1 / 2, H, -W1 / 2], [L1 / 2, H, -W1 / 2], [L1 / 2, H, W1 / 2], [-L1 / 2, H, W1 / 2]];
  const pos = [];
  triTo(pos, b[0], b[1], b[2], [0, -1, 0]); triTo(pos, b[0], b[2], b[3], [0, -1, 0]);
  const outs = [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0]];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; triTo(pos, b[i], b[j], u[j], outs[i]); triTo(pos, b[i], u[j], u[i], outs[i]); }
  return geoOf(pos);
}
function leafGeo() {                                     // feuille de lierre plate, un peu pliée (longueur 1 le long de x)
  const pts = [[.55, 0], [.25, .3], [.05, .42], [-.2, .34], [-.45, .12], [-.45, -.12], [-.2, -.34], [.05, -.42], [.25, -.3]];
  const pos = [0, .02, 0]; for (const [x, z] of pts) pos.push(x, .18 * Math.abs(z) - .02, z);
  const idx = []; const n = pts.length; for (let i = 0; i < n; i++) idx.push(0, 1 + (i + 1) % n, 1 + i);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const wallUp = th => towerPoint(th, 1, 0).sub(towerPoint(th, 0, 0)).normalize();
const wallSide = th => V(Math.cos(th), 0, -Math.sin(th));         // tangente horizontale (θ croissant)
function onWall(obj, th, y, off) { const p = towerPoint(th, y, off), n = towerNormal(th); obj.position.copy(p); obj.lookAt(p.clone().add(n)); return obj; }

// ===========================================================================================================
// LIEUX ET HORAIRES
const SKIP_TOP = V(SKIP.x, .95, SKIP.z);
const TF = { crack: .35, drop: .5, hit: .95, scat: .4 };
const LAND_C = V(HOOK_HIT.x + .2, 0, HOOK_HIT.z), LAND_D = V(Math.cos(-10 * DEG), 0, Math.sin(-10 * DEG));   // aile posée au sol
const SPAR = 2.75;
const HUBT = { slide: 2.62, fall: 2.8, land: 3.18 };
const IVY_T = [3.52, 3.98, 4.44, 4.9, 5.36], IVY_PEEL = .4, IVY_FLY = .42;
const WASH = { a0: 7.62, cut: 9.2, b1: 10.37, end: 10.45 };
const GONE = 10.6, END = 10.9;

// ===========================================================================================================
// L'AILE CASSÉE, LE MOYEU ET LE MOIGNON
const oldWood = () => M(0x5e4b3a, { roughness: 1 }), rust = () => M(0x6e4026, { roughness: .8, metalness: .25 });
let sail, sailPieces = [], hubG, Q_HANG, Q_LAND, P_HANG, P_LAND, invLand;
const PIECE_OFF = [[-.22, -.32, .45], [.14, .05, -.18], [.28, .42, -.62]];   // dx, dy (repère de l'aile), rotation z (rad)
function buildSail() {
  const wd = oldWood(), wd2 = M(0x4f3f31, { roughness: 1 }), cv = M(COL.canvasOld, { roughness: 1, side: THREE.DoubleSide }), ir = rust();
  sail = new THREE.Group(); root.add(sail);
  const ranges = [[0, 1.0], [1.0, 1.95], [1.95, SPAR]];
  ranges.forEach(([a, b], i) => {
    const g = new THREE.Group(); const cy = (a + b) / 2; g.position.set(.3, cy, 0); sail.add(g); sailPieces.push(g);
    g.userData.base = V(.3, cy, 0);
    // vergue
    const sp = bx(.11, b - a - .02, .11, wd, -.3, 0, 0, g); jit(sp.geometry, .008);
    // barreaux (quelques-uns manquent)
    for (let k = 0; k < 12; k++) {
      const y = .55 + k * .195; if (y < a + .05 || y > b - .05) continue;
      if (k === 3 || k === 8) continue;
      const broken = k === 6, L = broken ? .3 : .62;
      const br = bx(L, .045, .045, wd2, -.3 + L / 2 + .04, y - cy, -.02, g); br.rotation.z = broken ? -.35 : (hr(k, 3) - .5) * .08;
    }
    // longeron extérieur (cassé au pied)
    const l0 = Math.max(a, 1.15), l1 = Math.min(b, SPAR - .05);
    if (l1 > l0 + .1) { const lg = bx(.06, l1 - l0 - .02, .06, wd2, .62 - .3, (l0 + l1) / 2 - cy, -.02, g); lg.rotation.z = i === 2 ? .04 : -.03; }
    // ferrure rouillée
    if (i === 0) { bx(.14, .1, .14, ir, -.3, .3 - cy, 0, g); bx(.14, .08, .14, ir, -.3, .7 - cy, 0, g); }
    // lambeaux de toile
    const tat = (y0, y1, x0, x1, seed) => {
      const s = new THREE.Shape(); s.moveTo(x0, y0);
      const n = 6; for (let k = 1; k <= n; k++) s.lineTo(lerp(x0, x1, k / n), y0 + (hr(seed, k) - .5) * .12);
      s.lineTo(x1, y1);
      for (let k = n; k >= 0; k--) s.lineTo(lerp(x0, x1, k / n) + (hr(seed, k, 2) - .5) * .05, y1 - (hr(seed, k, 3)) * (y1 - y0) * .55);
      const m = add(new THREE.ShapeGeometry(s), cv, -.3, -cy, -.05, g); m.castShadow = true; jit(m.geometry, .015); return m;
    };
    if (i === 0) tat(.62, .98, .05, .55, 11);
    if (i === 1) { tat(1.05, 1.5, .05, .6, 12); tat(1.62, 1.9, .2, .6, 13); }
    if (i === 2) tat(2.05, 2.55, .05, .5, 14);
    // bout cassé (échardes)
    if (i === 2) { const e = add(new THREE.ConeGeometry(.05, .2, 4), wd, -.3, b - cy + .06, 0, g); e.rotation.z = .3; }
  });
  P_HANG = V(.08, HUB.y - .02, HUB.z + .2);
  Q_HANG = qAim(V(.55, -.83, .12), V(.35, .25, 1).normalize(), new THREE.Quaternion());
  P_LAND = LAND_C.clone().addScaledVector(LAND_D, -SPAR / 2); P_LAND.y = .056;
  Q_LAND = qAim(LAND_D, UP, new THREE.Quaternion());      // +z de l'aile vers le haut : elle est à plat, treillis côté caméra
  // dans qAim, +z local au plus près de hintZ = UP ; +x = y × z → vers +z monde (côté caméra)
  invLand = new THREE.Matrix4().compose(P_LAND, Q_LAND, _one).invert();
}
const _one = V(1, 1, 1);
function sailPose(t, oP, oQ) {
  if (t < TF.drop) {
    let a = .03 * Math.sin(t * 5.5) * (1 - lin(TF.crack, TF.crack + .1, t)); if (t > TF.crack) a += .05 * eOut(lin(TF.crack, TF.crack + .06, t)) + .07 * eOut(lin(.44, .48, t)) + .012 * Math.sin((t - TF.crack) * 90) * (1 - lin(TF.crack, TF.drop, t));
    oP.copy(P_HANG); oQ.copy(qAx(V(0, 0, 1), -a)).multiply(Q_HANG); return;
  }
  const k = lin(TF.drop, TF.hit, t);
  const q0 = qAx(V(0, 0, 1), -.12).multiply(Q_HANG);
  oP.lerpVectors(P_HANG, P_LAND, k); oP.y = lerp(P_HANG.y, P_LAND.y, k * k);
  oQ.slerpQuaternions(q0, Q_LAND, Math.pow(k, 1.25));
  if (t > TF.hit) { const b = Math.max(0, Math.sin(PI * lin(TF.hit, TF.hit + .16, t))) * .05; oP.y += b; }
}
function updSail(t) {
  sailPose(Math.min(t, 1.2), sail.position, sail.quaternion);
  const k = lin(TF.hit, TF.hit + TF.scat, t), e = eOut(k), hop = Math.sin(PI * k) * .22;
  sailPieces.forEach((g, i) => {
    if (junkCtl(g, t)) return;
    const [dx, dy, rz] = PIECE_OFF[i];
    g.position.copy(g.userData.base); g.position.x += dx * e; g.position.y += dy * e; g.position.z = hop * (i === 1 ? .5 : 1);
    g.rotation.set(0, 0, rz * e); g.scale.setScalar(1); g.visible = true;
  });
}
// moyeu : moignon d'arbre (sort du chapeau), poupée noircie à ferrures rouillées, moignon d'aile vers le haut-gauche
let H_REST_P, H_REST_Q;
function buildHub() {
  const wd = M(0x4a3a2c, { roughness: 1 }), wd2 = oldWood(), ir = rust();
  hubG = new THREE.Group(); root.add(hubG); hubG.position.set(HUB.x, HUB.y, HUB.z);
  const sh = add(new THREE.CylinderGeometry(.13, .13, 1.05, 8), wd, 0, 0, -.45, hubG); sh.rotation.x = PI / 2;
  for (const z of [-.32, -.06]) { const b = add(new THREE.CylinderGeometry(.142, .142, .05, 8), ir, 0, 0, z, hubG); b.rotation.x = PI / 2; }
  const hb = bx(.44, .44, .3, wd, 0, 0, .1, hubG); jit(hb.geometry, .015); hb.rotation.z = PI / 4;
  bx(.48, .07, .32, ir, 0, 0, .1, hubG).rotation.z = PI / 4;
  bx(.07, .48, .32, ir, 0, 0, .1, hubG).rotation.z = PI / 4;
  for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4; const c = add(new THREE.CylinderGeometry(.025, .025, .05, 6), ir, Math.cos(a) * .13, Math.sin(a) * .13, .27, hubG); c.rotation.x = PI / 2; }
  // moignon d'aile : vergue cassée net à 1 m, vers le haut-gauche
  const st = new THREE.Group(); hubG.add(st); st.position.set(0, 0, .2); st.rotation.z = PI / 4;
  const sp = bx(.1, .95, .1, wd2, 0, .5, 0, st); jit(sp.geometry, .008);
  bx(.12, .1, .12, ir, 0, .3, 0, st);
  [[-.03, .12, .25, .03], [.025, .2, -.15, .025], [.0, .08, .5, .02]].forEach(([x, h, rz, w]) => { const e = bx(w, h, .05, wd2, x, .98 + h / 2, 0, st); e.rotation.z = rz; });
  H_REST_P = V(.62, .3, .78); H_REST_Q = qE(-.18, -.55, PI / 4 + .1, "YXZ");   // à droite de la porte : ne cache pas la meule (m4)
}
function hubPose(t, oP, oQ) {
  const base = V(HUB.x, HUB.y, HUB.z);
  if (t < HUBT.slide) { oP.copy(base); oQ.identity(); return; }
  if (t < HUBT.fall) { const k = eInOut(lin(HUBT.slide, HUBT.fall, t)); oP.copy(base); oP.z += .38 * k; oQ.copy(qAx(V(1, 0, 0), .05 * k)); return; }
  const k = lin(HUBT.fall, HUBT.land, t), q0 = qAx(V(1, 0, 0), .05);
  const p0 = base.clone(); p0.z += .38;
  oP.lerpVectors(p0, H_REST_P, k); oP.y = lerp(p0.y, H_REST_P.y, k * k);
  oQ.slerpQuaternions(q0, H_REST_Q, Math.pow(k, .8));
  if (t > HUBT.land) oP.y += Math.max(0, Math.sin(PI * lin(HUBT.land, HUBT.land + .14, t))) * .06;
}
function updHub(t) { if (junkCtl(hubG, t)) return; hubPose(t, hubG.position, hubG.quaternion); hubG.scale.setScalar(1); hubG.visible = true; }

// éclats de bois et poussière de l'impact
let chipMesh, dustMesh, dustMat; const CHIPS = [], DUSTP = [];
function buildImpact() {
  chipMesh = inst(new THREE.BoxGeometry(.02, .02, .13), M(0x7a634c, { roughness: 1 }), 30);
  for (let i = 0; i < 30; i++) {
    const s = R(0, 1) < .5 ? 1.0 : 1.95, p = P_LAND.clone().addScaledVector(LAND_D, s + R(-.1, .1)); p.y = .05;
    CHIPS.push({ p, v: V(R(-2, 2), R(2, 4.2), R(-1.5, 2.2)), ax: V(R(-1, 1), R(-1, 1), R(-1, 1)).normalize(), w: R(10, 22), s: R(.6, 1.4), ry: R(0, 6) });
  }
  dustMat = new THREE.MeshBasicMaterial({ map: softTex(), color: 0x9d9380, transparent: true, opacity: .6, depthWrite: false });
  dustMesh = inst(new THREE.PlaneGeometry(1, 1), dustMat, 26); dustMesh.renderOrder = 2;
  for (let i = 0; i < 26; i++) {
    const p = P_LAND.clone().addScaledVector(LAND_D, R(0, SPAR)).add(V(R(-.2, .2), 0, R(0, .5))); p.y = .08;
    DUSTP.push({ p, d: V(R(-1, 1), 0, R(-.6, 1)).normalize(), sp: R(.5, 1.3), up: R(.25, .7), s: R(.35, .7) });
  }
}
function updImpact(t) {
  const on = t >= TF.hit && t < 6.7;
  chipMesh.visible = on; dustMesh.visible = t >= TF.hit && t < 3.2;
  if (on) {
    const tt = Math.min(t, TF.hit + 1.2) - TF.hit; let c = 0;
    for (const P of CHIPS) {
      const tl = (P.v.y + Math.sqrt(P.v.y * P.v.y + 2 * 9.8 * (P.p.y - .015))) / 9.8, tau = Math.min(tt, tl);
      D.position.copy(P.p).addScaledVector(P.v, tau); D.position.y = P.p.y + P.v.y * tau - 4.9 * tau * tau;
      if (tt >= tl) { D.position.y = .015; D.rotation.set(0, P.ry, 0); D.quaternion.setFromEuler(D.rotation); }
      else D.quaternion.copy(qAx(P.ax, P.w * tau));
      D.scale.setScalar(P.s); D.updateMatrix(); chipMesh.setMatrixAt(c++, D.matrix);
    }
    chipMesh.count = c; chipMesh.instanceMatrix.needsUpdate = true;
  }
  if (dustMesh.visible) {
    const tt = t - TF.hit, cp = camPos(t); let c = 0;
    dustMat.opacity = .62 * (1 - sm(.4, 2.2, tt));
    for (const P of DUSTP) {
      const g = 1 - Math.exp(-3 * tt);
      D.position.copy(P.p).addScaledVector(P.d, P.sp * g); D.position.y += P.up * g + .1 * tt;
      D.lookAt(cp); D.scale.setScalar(P.s * (.75 + 1.5 * g)); D.updateMatrix(); dustMesh.setMatrixAt(c++, D.matrix);
    }
    dustMesh.count = c; dustMesh.instanceMatrix.needsUpdate = true;
  }
}

// ===========================================================================================================
// VIEILLE COUVERTURE DU CHAPEAU : bardeaux gris (InstancedMesh), trous, mousse, bardeaux de travers
const SHG = { L: .32, W: .25, TH: .022, E: .158, OFF: .085 };
const HOLES = [{ th: -28, s: .34, rth: 15, rs: .1 }, { th: 25, s: .58, rth: 14, rs: .095 }, { th: -6, s: .76, rth: 13, rs: .075 }, { th: 52, s: .2, rth: 12, rs: .085 }];
const MOSSP = [[-40, .1, .3], [8, .12, .34], [33, .4, .22], [-16, .52, .24], [58, .62, .2], [-58, .3, .22], [2, .9, .1], [80, .2, .3], [-85, .5, .25], [150, .3, .4], [-140, .4, .4]];
const SHINGLES = []; let shMesh, mossMesh; const MOSS = []; let capState = -1;
function buildCap() {
  const geo = jit(new THREE.BoxGeometry(SHG.W, SHG.L, SHG.TH, 2, 2, 1), .006);
  shMesh = inst(geo, M(0xffffff, { roughness: .95 }), 400); shMesh.castShadow = true;
  const cols = [0x5a574f, 0x625e54, 0x4f4c45, 0x5e5a4c, 0x54584a, 0x6a655a, 0x57524a].map(C);
  const nRows = Math.floor((CAP_SLOPE - .2) / SHG.E);
  const shaftExit = V(HUB.x, HUB.y, 0);
  for (let j = 0; j < nRows; j++) {
    const s0 = j * SHG.E / CAP_SLOPE, sc = s0 + (SHG.L / 2 - .03) / CAP_SLOPE;
    if (sc > .95) break;
    const rr = MILL.capR * (1 - sc), n = Math.max(5, Math.round(TAU * rr / (SHG.W - .02)));
    for (let i = 0; i < n; i++) {
      const thd = ((i + (j % 2) * .5) / n) * 360 - 180, th = thd * DEG;
      let hole = 9; for (const H of HOLES) { let dth = thd - H.th; dth = ((dth + 540) % 360) - 180; hole = Math.min(hole, (dth / H.rth) ** 2 + ((sc - H.s) / H.rs) ** 2); }
      if (hole < 1) continue;
      const p = capPoint(th, sc, SHG.OFF);
      if (p.z > MILL.z && Math.hypot(p.x - shaftExit.x, p.y - shaftExit.y) < .2) continue;   // l'arbre passe ici
      const n0 = capNormal(th), upS = capPoint(th, 1, 0).sub(capPoint(th, 0, 0)).normalize();
      const q = qAim(upS, n0, new THREE.Quaternion());
      let tilt = -.075, rz = R(-.07, .07), lift = 0, sy = 1;
      const broken = hole < 1.7, crooked = !broken && R(0, 1) < .09;
      if (broken) { sy = R(.45, .75); rz += R(-.4, .4); tilt -= R(.05, .2); lift = .012; }
      if (crooked) { rz += R(-.45, .45); tilt -= R(.08, .22); lift = .02; }
      q.multiply(qE(tilt, 0, rz));
      p.addScaledVector(n0, lift);
      if (broken) p.addScaledVector(upS, -(1 - sy) * SHG.L * .5);
      const sl = sc * CAP_SLOPE + .12;
      // ordre de dépose : rangées de l'égout vers la pointe, côté filmé (θ ≈ 14°) d'abord
      let dc = thd - 14; dc = Math.abs(((dc + 540) % 360) - 180);
      const ts = 1.4 + j * .05 + dc / 180 * .3 + R(0, .07);
      const a = R(8, 11), te = Math.sqrt(2 * sl / a);
      const down = upS.clone().negate();
      const ve = down.clone().multiplyScalar(a * te).addScaledVector(n0, R(.05, .4)).add(V(R(-.15, .15), 0, R(-.15, .15)));
      const ci = SHINGLES.length;
      SHINGLES.push({ p, q, sy, ts, a, te, sl, down, ve, ax: V(R(-1, 1), R(-1, 1), R(-1, 1)).normalize(), w: R(7, 15), th: thd, sc });
      shMesh.setColorAt(ci, cols[Math.floor(R(0, cols.length))].clone().offsetHSL(0, 0, R(-.03, .03)));
    }
  }
  shMesh.instanceColor.needsUpdate = true;
  // mousse
  const mg = jit(new THREE.IcosahedronGeometry(1, 0), .2);
  mossMesh = inst(mg, M(0xffffff, { roughness: 1 }), 120);
  const mcols = [COL.moss, 0x6d7a40, 0x4f5c31, 0x7a8445].map(C);
  for (const [pth, ps, pr] of MOSSP) {
    const cand = SHINGLES.map((S, i) => [i, Math.hypot(((((S.th - pth) + 540) % 360) - 180) * DEG * MILL.capR * (1 - S.sc), (S.sc - ps) * CAP_SLOPE)]).filter(a => a[1] < pr);
    for (const [i, d] of cand) {
      if (R(0, 1) < .25) continue;
      const k = 1 - d / pr, m = new THREE.Matrix4().compose(V(R(-.06, .06), R(-.08, .04), .013 + .006 * k), qE(0, 0, R(0, 6)), V(R(.08, .14) * (.6 + .6 * k), R(.07, .12) * (.6 + .6 * k), .022));
      MOSS.push({ i, m }); mossMesh.setColorAt(MOSS.length - 1, mcols[Math.floor(R(0, 4))]);
      if (MOSS.length >= 120) break;
    }
    if (MOSS.length >= 120) break;
  }
  mossMesh.instanceColor.needsUpdate = true;
  shMesh.count = SHINGLES.length; mossMesh.count = MOSS.length;
}
const SHM = [];
function updCap(t) {
  shMesh.visible = mossMesh.visible = t < 3.4;
  if (!shMesh.visible) return;
  if (t < 1.4) { if (capState === 0) return; capState = 0; } else capState = 1;
  SHINGLES.forEach((S, i) => {
    let M_ = SHM[i] || (SHM[i] = new THREE.Matrix4());
    const tau = t - S.ts;
    if (tau <= 0) M_.compose(S.p, S.q, _s.set(1, S.sy, 1));
    else if (tau < S.te) { _p.copy(S.p).addScaledVector(S.down, .5 * S.a * tau * tau); M_.compose(_p, S.q, _s.set(1, S.sy, 1)); }
    else {
      const tf = tau - S.te; _p.copy(S.p).addScaledVector(S.down, S.sl).addScaledVector(S.ve, tf); _p.y -= 4.9 * tf * tf;
      if (_p.y < .02) M_.copy(ZERO);
      else { _q.copy(qAx(S.ax, S.w * tf)).multiply(S.q); M_.compose(_p, _q, _s.set(1, S.sy, 1)); }
    }
    shMesh.setMatrixAt(i, M_);
  });
  MOSS.forEach((Mo, k) => { _m.multiplyMatrices(SHM[Mo.i], Mo.m); mossMesh.setMatrixAt(k, _m); });
  shMesh.instanceMatrix.needsUpdate = true; mossMesh.instanceMatrix.needsUpdate = true;
}

// ===========================================================================================================
// LIERRE : 5 lanières (tige + branches + feuilles), arrachées du haut vers le bas, une à la fois
const STEMS = [
  [[-19, 0], [-18.5, .8], [-18, 1.5], [-13, 1.95], [-15.5, 2.6], [-14, 3.3]],
  [[19.5, 0], [19, .9], [18, 1.6], [22, 2.2], [19.5, 2.62]],
  [[-29, 0], [-27, 1.0], [-24.5, 1.8], [-25.5, 2.65], [-34, 2.85], [-38, 3.6]],
  [[-50, 0], [-49, .9], [-50, 1.7], [-48.5, 2.3], [-45, 2.95], [-47, 3.45]],
  [[-64, 0], [-65.5, 1.0], [-62, 1.9], [-66, 2.95]],
];
const STRIP_ORDER = [0, 1, 2, 3, 4];               // lanière i arrachée à IVY_T[STRIP_ORDER.indexOf(i)]
const NLEAF = [95, 66, 100, 95, 80];
const LEAVES = [], SEGS = []; let leafMesh, stemMesh, ivyState = -1;
function stemAt(pts, u) {                           // u ∈ [0, 1] → [θ°, y]
  const f = u * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), k = f - i;
  return [lerp(pts[i][0], pts[i + 1][0], k), lerp(pts[i][1], pts[i + 1][1], k)];
}
function ivyFree(thd, y) {
  const th = thd * DEG, r = towerR(y);
  const lat = th * r;                                // porte (arc en plein cintre)
  const hw = DOOR.w / 2 - .03;
  if (Math.abs(lat) < hw && y < DOOR.h - DOOR.w / 2 + Math.sqrt(Math.max(0, hw * hw - lat * lat)) - .02) return false;
  for (const w of WINDOWS) {
    let d = thd - w.th; d = ((d + 540) % 360) - 180;
    if (Math.abs(d * DEG * towerR(w.y)) < WIN.w / 2 + .01 && Math.abs(y - w.y) < WIN.h / 2 + .01) return false;
  }
  if (thd > -52 && thd < -28 && y > .62 && y < 1.2) return false;   // appui de la vieille meule (m4)
  return y > .06 && y < 3.75;
}
function buildIvy() {
  const lg = leafGeo();
  leafMesh = inst(lg, M(0xffffff, { roughness: .8, side: THREE.DoubleSide }), 520);
  stemMesh = inst(new THREE.BoxGeometry(.03, 1, .03), M(0x4b3f2b, { roughness: 1 }), 200);
  const lcols = [COL.ivy, COL.ivyDark, 0x4f7a34, 0x5d8a3c, 0x6a9442].map(C);
  STEMS.forEach((pts, si) => {
    const order = STRIP_ORDER.indexOf(si), tp0 = IVY_T[order], tp1 = tp0 + IVY_PEEL;
    const yTop = Math.max(...pts.map(p => p[1]));
    const strip = { si, tp0, tp1, yTop };
    // tiges : tige principale + 2 branches
    const paths = [pts];
    for (let b = 0; b < 2; b++) {
      const u0 = R(.15, .6), [th0, y0] = stemAt(pts, u0), dir = R(0, 1) < .5 ? -1 : 1;
      paths.push([[th0, y0], [th0 + dir * R(5, 9), y0 + R(.3, .5)], [th0 + dir * R(9, 15), y0 + R(.6, .9)]]);
    }
    for (const pp of paths) {
      const nseg = Math.max(3, Math.round(pp.reduce((a, p, i) => i ? a + Math.hypot((p[0] - pp[i - 1][0]) * DEG * 1.45, p[1] - pp[i - 1][1]) : 0, 0) / .14));
      for (let k = 0; k < nseg; k++) {
        const [ta, ya] = stemAt(pp, k / nseg), [tb, yb] = stemAt(pp, (k + 1) / nseg);
        const wa = hr(si, k, 1) * 2.5 - 1.25, wb = hr(si, k + 1, 1) * 2.5 - 1.25;
        const A = towerPoint((ta + wa) * DEG, ya, .05), B = towerPoint((tb + wb) * DEG, yb, .05);
        const th = ((ta + tb) / 2) * DEG, n = towerNormal(th), d = B.clone().sub(A), L = d.length();
        const q = qAim(d, n, new THREE.Quaternion());
        SEGS.push({ strip, th, y: (ya + yb) / 2, p: A.clone().lerp(B, .5), q, sc: V(1, L + .01, 1) });
      }
    }
    // feuilles (plus denses en bas)
    for (let k = 0; k < NLEAF[si] * 3 && strip.n !== NLEAF[si]; k++) {
      const u = Math.pow(R(0, 1), 1.5), [ts, ys] = stemAt(pts, u);
      const spread = .3 * (1 - u) + .1, lat = (R(-1, 1) + R(-1, 1)) * .5 * spread * 1.6;
      const y = ys + R(-.1, .12) + Math.abs(lat) * .2, thd = ts + lat / towerR(y) / DEG;
      if (!ivyFree(thd, y)) continue;
      strip.n = (strip.n || 0) + 1;
      const th = thd * DEG, n = towerNormal(th), up = wallUp(th), side = wallSide(th);
      const nn = n.clone().addScaledVector(up, R(-.2, .65)).addScaledVector(side, R(-.45, .45)).normalize();
      const ax = up.clone().multiplyScalar(-1).addScaledVector(side, R(-.9, .9)).addScaledVector(n, .3);
      ax.addScaledVector(nn, -ax.dot(nn)).normalize();
      const az = ax.clone().cross(nn); const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(ax, nn, az));
      const s = lerp(.16, .1, u) * R(.75, 1.15);
      const p = towerPoint(th, y, .062 + R(0, .035));
      LEAVES.push({ strip, th, y, p, q, sc: V(s, s, s), loose: R(0, 1) < .1, dr: V(R(-1, 1), R(-.2, .3), R(-1, 1)), w: R(5, 12), ax: V(R(-1, 1), R(-1, 1), R(-1, 1)).normalize() });
      leafMesh.setColorAt(LEAVES.length - 1, lcols[Math.floor(R(0, 1) < .55 ? R(0, 2) : R(2, 5))].clone().offsetHSL(R(-.02, .02), 0, R(-.03, .03)));
    }
  });
  leafMesh.instanceColor.needsUpdate = true;
  leafMesh.count = LEAVES.length; stemMesh.count = SEGS.length;
}
const _F = V(0, 0, 0), _side = V(0, 0, 0), _qf = new THREE.Quaternion();
function ivyPose(E, t, out) {                        // matrice de l'élément E à l'instant t ; false si caché
  const S = E.strip;
  if (t < S.tp0) { out.compose(E.p, E.q, E.sc); return true; }
  const yf = lerp(S.yTop + .12, -.08, eInOut(lin(S.tp0, S.tp1, t)));
  if (E.y < yf) { out.compose(E.p, E.q, E.sc); return true; }
  const tpe = lerp(S.tp0, S.tp1, (S.yTop + .12 - E.y) / (S.yTop + .2));
  if (E.loose && t > tpe) {                          // petite feuille qui s'envole
    const tau = t - tpe; if (tau > 1.1) return false;
    _p.copy(E.p).addScaledVector(towerNormal(E.th), .5 * tau).addScaledVector(E.dr, .35 * tau); _p.y += .3 * tau - 1.3 * tau * tau;
    if (_p.y < .03) return false;
    _q.copy(qAx(E.ax, E.w * tau)).multiply(E.q); out.compose(_p, _q, E.sc); return true;
  }
  // repli : la partie décollée pivote autour du front (axe horizontal tangent), vers l'extérieur et le bas
  const n = towerNormal(E.th), up = wallUp(E.th); _side.crossVectors(up, n).normalize();
  const yfx = Math.max(yf, -.08), d = E.y - yfx;
  _F.copy(towerPoint(E.th, Math.max(yfx, 0), .07));
  const phi = 2.25 + .45 * Math.min(1, d / 1.6) + .12 * Math.sin(E.y * 7 + E.th * 5);
  _qf.setFromAxisAngle(_side, phi);
  _p.copy(E.p).sub(_F).applyQuaternion(_qf).add(_F).addScaledVector(n, .12 + .3 * Math.min(1, d)).addScaledVector(wallSide(E.th), -.6 * Math.min(1, d / 1.2));
  _q.copy(_qf).multiply(E.q);
  const tf = S.tp1 + .02;
  if (t > tf) {                                      // la lanière part en arc vers la benne
    const k = lin(tf, tf + IVY_FLY, t); if (k >= 1) return false;
    const e = eInOut(k); _p.lerp(SKIP_TOP, e); _p.y += 1.3 * 4 * k * (1 - k);
    _q.premultiply(qAx(_side, -3 * k));
    out.compose(_p, _q, _s.copy(E.sc).multiplyScalar(1 - .7 * e)); return true;
  }
  out.compose(_p, _q, E.sc); return true;
}
function updIvy(t) {
  const on = t < IVY_T[4] + IVY_PEEL + .02 + IVY_FLY + .01;
  leafMesh.visible = stemMesh.visible = on;
  if (!on) return;
  if (t < IVY_T[0]) { if (ivyState === 0) return; ivyState = 0; } else ivyState = 1;
  LEAVES.forEach((E, i) => { leafMesh.setMatrixAt(i, ivyPose(E, t, _m) ? _m : ZERO); });
  SEGS.forEach((E, i) => { stemMesh.setMatrixAt(i, ivyPose(E, t, _m) ? _m : ZERO); });
  leafMesh.instanceMatrix.needsUpdate = true; stemMesh.instanceMatrix.needsUpdate = true;
}

// ===========================================================================================================
// OBJETS QUI PARTENT À LA BENNE (un à la fois) : pose de repos (monde) → arc → benne
const JUNK = []; let heapN = 0;
const _jp = V(0, 0, 0), _jq = new THREE.Quaternion(), _js = V(1, 1, 1);
function junk(obj, tl, o = {}) {
  obj.updateMatrixWorld(true);
  const J = { obj, tl, d: o.d ?? .42, h: o.h ?? 1.3, kick: o.kick || V(0, .6, 0), inv: o.inv || null, w: o.w ?? R(5, 10), ax: V(R(-1, 1), R(-1, 1), R(-1, 1)).normalize(), heap: o.heap ?? 1 };
  JUNK.push(J); obj.userData.junk = J;
  if (o.s) ev(tl + (o.sd ?? 0), o.s, o.so || {});
  if (o.benne) ev(tl + J.d, "benne", { v: o.benne });
  return J;
}
function setRest(J, p, q) { J.p = p.clone(); J.q = q.clone(); }
function junkCtl(obj, t) {                          // true si l'objet est piloté par la benne (vol ou parti)
  const J = obj.userData.junk; if (!J || t < J.tl) return false;
  const k = lin(J.tl, J.tl + J.d, t);
  if (k >= 1) { obj.visible = false; return true; }
  const P0 = J.p, P2 = SKIP_TOP, P1 = _v3.copy(P0).add(J.kick).lerp(P2, .3); P1.y = Math.max(P0.y, P2.y) + J.h;
  const e = k;
  _jp.set(0, 0, 0).addScaledVector(P0, (1 - e) * (1 - e)).addScaledVector(P1, 2 * e * (1 - e)).addScaledVector(P2, e * e);
  _jq.copy(qAx(J.ax, J.w * (t - J.tl))).multiply(J.q);
  const sc = 1 - .45 * eIn(k);
  if (J.inv) { _m.compose(_jp, _jq, _js.set(sc, sc, sc)); _m2.multiplyMatrices(J.inv, _m); _m2.decompose(obj.position, obj.quaternion, obj.scale); }
  else { obj.position.copy(_jp); obj.quaternion.copy(_jq); obj.scale.setScalar(sc); }
  obj.visible = true; return true;
}
function restJunk(t) {                               // objets statiques au repos (planches, débris)
  for (const J of JUNK) {
    if (J.custom) continue;
    if (!junkCtl(J.obj, t)) { J.obj.position.copy(J.p); J.obj.quaternion.copy(J.q); J.obj.scale.setScalar(1); J.obj.visible = true; }
  }
}
function heapAt(t) { let n = 0; for (const J of JUNK) if (t >= J.tl + J.d) n += J.heap; for (let i = 0; i < 5; i++) if (t >= IVY_T[i] + IVY_PEEL + .02 + IVY_FLY) n += 1.5; return n; }

// planches de la porte et des fenêtres, vieux cadres et éclats de vitre
function buildBoards() {
  const pl = [0x7a6a55, 0x6b5d4a, 0x857560, 0x5f5444].map(c => M(c, { roughness: 1 })), nail = M(0x2a2420, { roughness: .6, metalness: .4 });
  const plank = (L, Wd, mat) => {
    const g = new THREE.Group(); root.add(g);
    const b = bx(L, Wd, .035, mat, 0, 0, 0, g); jit(b.geometry, .006);
    for (const sx of [-1, 1]) for (const sy of [-.25, .25]) bx(.018, .018, .012, nail, sx * (L / 2 - .07), sy * Wd, .022, g, false);
    return g;
  };
  const tl = [6.0, 6.07, 6.14, 6.21];
  [[.32, -.09, .9], [.72, .07, .92], [1.08, -.12, .9], [1.42, .1, .7]].forEach(([y, a, L], i) => {
    const g = plank(L, R(.14, .17), pl[i % 4]); onWall(g, 0, y, .1); g.rotateZ(a);
    setRest(junk(g, tl[i], { kick: towerNormal(0).multiplyScalar(.9), s: i === 0 ? "planches" : null, benne: i === 3 ? .7 : 0 }), g.position, g.quaternion);
  });
  // fenêtres 0 et 2 : planches en croix
  [[0, 6.3], [2, 6.42]].forEach(([wi, t0]) => {
    const w = WINDOWS[wi];
    [.68, -.68].forEach((a, k) => {
      const g = plank(.72, .13, pl[(wi + k) % 4]); onWall(g, w.th * DEG, w.y, .1 + k * .04); g.rotateZ(a);
      setRest(junk(g, t0 + k * .06, { kick: towerNormal(w.th * DEG).multiplyScalar(.8), s: k === 0 ? "planches" : null, benne: k === 1 ? .55 : 0 }), g.position, g.quaternion);
    });
  });
  // fenêtres 1 et 3 : vieux cadre + croisillon + éclats de vitre sale
  const fw = M(0x4e4032, { roughness: 1 }), gl = M(0x8a9a96, { roughness: .25, metalness: .35, side: THREE.DoubleSide });
  [[1, 6.54], [3, 6.62]].forEach(([wi, t0]) => {
    const w = WINDOWS[wi], g = new THREE.Group(); root.add(g);
    const W2 = WIN.w + .06, H2 = WIN.h + .04;
    bx(W2, .05, .05, fw, 0, H2 / 2 - .025, 0, g); bx(W2, .05, .05, fw, 0, -H2 / 2 + .025, 0, g);
    bx(.05, H2, .05, fw, -W2 / 2 + .025, 0, 0, g); bx(.05, H2, .05, fw, W2 / 2 - .025, 0, 0, g);
    const mv = bx(.03, H2 - .06, .03, fw, 0, 0, .005, g); mv.rotation.z = wi === 1 ? .12 : 0;
    bx(W2 - .06, .03, .03, fw, 0, .04, .005, g);
    const shard = (pts) => { const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) s.lineTo(p[0], p[1]); const m = add(new THREE.ShapeGeometry(s), gl, 0, 0, -.008, g, false); return m; };
    const hx = W2 / 2 - .05, hy = H2 / 2 - .05;
    shard([[-hx, hy], [-.02, hy], [-hx, .1]]); shard([[hx, -hy], [.02, -hy], [hx, -.12], [.12, -.2]]); shard([[.02, hy], [hx, hy], [hx, .2], [.1, .06]]);
    if (wi === 3) shard([[-hx, -hy], [-.15, -hy], [-hx, -.05]]);
    onWall(g, w.th * DEG, w.y, .075); g.rotateZ(wi === 1 ? -.06 : .05);
    setRest(junk(g, t0, { kick: towerNormal(w.th * DEG).multiplyScalar(.8), s: "vitre_casse", benne: .5 }), g.position, g.quaternion);
  });
}

// débris au pied de la tour
function sackGeo() {
  const g = new THREE.SphereGeometry(1, 7, 5); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); y = y < 0 ? y * .35 : y * .62; x *= 1 + (y < 0 ? .12 : -.05 * y); p.setXYZ(i, x * .32, (y + .35) * .34, z * .22); }
  g.computeVertexNormals(); return jit(g, .02);
}
function buildDebris() {
  const sackM = [0xcfc4a8, 0xbfb497, 0xd6ccb4].map(c => M(c, { roughness: 1 })), stripe = M(0x7d5a3c, { roughness: 1 });
  const crateM = M(0x8a7256, { roughness: 1 }), crateM2 = M(0x6f5c45, { roughness: 1 }), ir = rust(), wd = oldWood();
  const at = (g, x, z, ry, y = 0) => { g.position.set(x, y, z); g.rotation.y = ry; return g; };
  const G = () => { const g = new THREE.Group(); root.add(g); return g; };
  // sacs de farine affaissés
  const sacks = [[-2.78, .3, .5, 0], [-2.32, 1.0, -.4, 1], [.88, .22, .3, 2]].map(([x, z, ry, i]) => {
    const g = at(G(), x, z, ry); const m = add(sackGeo(), sackM[i], 0, 0, 0, g); m.scale.set(1, .9, 1);
    const b = add(new THREE.CylinderGeometry(.33, .33, .05, 7, 1, true), stripe, 0, .17, 0, g, false); b.scale.set(.98, 1, .7);
    if (i === 1) g.rotation.z = .25;
    return g;
  });
  // caisses
  const crate = (w, h, d) => {
    const g = G();
    for (let k = 0; k < 3; k++) { const y = (k + .5) * h / 3; bx(w, h / 3 - .02, .02, crateM, 0, y, d / 2 - .01, g); bx(w, h / 3 - .02, .02, crateM, 0, y, -d / 2 + .01, g); bx(.02, h / 3 - .02, d, crateM, w / 2 - .01, y, 0, g); bx(.02, h / 3 - .02, d, crateM, -w / 2 + .01, y, 0, g); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(.05, h, .05, crateM2, sx * (w / 2 - .025), h / 2, sz * (d / 2 - .025), g);
    bx(w - .04, .02, d - .04, crateM2, 0, .03, 0, g);
    return g;
  };
  const cA = at(crate(.5, .42, .42), -2.08, .42, .35), cB = at(crate(.44, .36, .38), -2.45, -.3, -.25);
  cB.rotation.z = .06; cB.position.y = .015;
  // roue de charrette cassée, appuyée contre la tour (θ = 62°)
  const wheel = G();
  {
    const wg = new THREE.Group(); wheel.add(wg);
    const rim = add(new THREE.TorusGeometry(.42, .04, 5, 18, TAU * .8), wd, 0, 0, 0, wg); rim.rotation.z = .6;
    const tyre = add(new THREE.TorusGeometry(.455, .015, 4, 18, TAU * .72), ir, 0, 0, 0, wg, false); tyre.rotation.z = .75;
    const hb = add(new THREE.CylinderGeometry(.08, .08, .16, 8), wd, 0, 0, 0, wg); hb.rotation.x = PI / 2;
    for (let k = 0; k < 10; k++) { if (k === 2 || k === 7) continue; const a = k / 10 * TAU + .3, L = k === 4 ? .22 : .38; const sp = bx(.03, L, .03, wd, Math.cos(a) * (L / 2 + .06), Math.sin(a) * (L / 2 + .06), 0, wg); sp.rotation.z = a - PI / 2; }
    const th = 62 * DEG, p = towerPoint(th, 0, .34), n = towerNormal(th);
    wheel.position.set(p.x, .45, p.z); wheel.lookAt(wheel.position.clone().add(V(n.x, 0, n.z))); wheel.rotateX(-.2);
  }
  // seau renversé
  const bucket = G();
  {
    const bm = M(0x8d8a7e, { roughness: .7, metalness: .1, side: THREE.DoubleSide });
    const b = add(new THREE.CylinderGeometry(.15, .12, .28, 9, 1, true), bm, 0, 0, 0, bucket); add(new THREE.CircleGeometry(.12, 9), bm, 0, -.14, 0, bucket).rotation.x = PI / 2;
    const hd = add(new THREE.TorusGeometry(.15, .007, 3, 10, PI), M(0x3a3a3a), 0, .12, 0, bucket, false); hd.rotation.y = .4;
    bucket.position.set(2.35, .13, .5); bucket.rotation.set(PI / 2 - .1, -.6, 0);   // à droite : ne cache pas la meule (m4)
  }
  // planches au sol
  const planks = [[-2.25, 1.55, .6, 1.1], [2.65, .12, -1.1, .95], [-1.75, -1.1, .2, .9]].map(([x, z, ry, L], i) => {
    const g = G(); const b = bx(L, .03, .15, M([0x7a6a55, 0x6b5d4a, 0x857560][i], { roughness: 1 }), 0, .016, 0, g); jit(b.geometry, .006);
    g.position.set(x, 0, z); g.rotation.set(0, ry, i === 2 ? .3 : 0); if (i === 2) g.position.y = .14; return g;
  });
  // ordre de départ (6.0 → 7.15), un objet à la fois
  const list = [
    [sailPieces[2], 6.72, "bois", .7, true], [sailPieces[1], 6.8, null, 0, true], [sailPieces[0], 6.88, "bois", .6, true], [hubG, 6.96, "ferraille", .8],
    [sacks[2], 7.03, "sac", 0], [sacks[0], 7.1, "sac", .5], [wheel, 7.16, "ferraille", 0], [cA, 7.23, "bois", .6], [cB, 7.3, "bois", 0],
    [bucket, 7.36, "ferraille", .5], [sacks[1], 7.42, "sac", 0], [planks[0], 7.47, null, 0], [planks[1], 7.5, "bois", .55], [planks[2], 7.53, null, 0],
  ];
  // NB : départs ramenés entre 6.66 et 7.18 (vol 0.34 s) ; les ronces partent avant (6.6 → 6.7)
  for (const [o, tl0, s, bn, isPiece] of list) {
    const tl = +(6.66 + (tl0 - 6.72) * .642).toFixed(3), d = .34;   // tout est dans la benne avant 7.55
    if (isPiece) {
      const J = junk(o, tl, { inv: invLand, s, benne: bn, kick: V(0, .8, 0), d }); J.custom = true;
      // pose monde de repos du morceau (aile posée, morceau écarté)
      const i = sailPieces.indexOf(o), [dx, dy, rz] = PIECE_OFF[i];
      const lp = o.userData.base.clone().add(V(dx, dy, 0)), lq = qAx(V(0, 0, 1), rz);
      _m.compose(P_LAND, Q_LAND, _one).multiply(new THREE.Matrix4().compose(lp, lq, _one)); const p = V(), q = new THREE.Quaternion(), s2 = V(); _m.decompose(p, q, s2); setRest(J, p, q);
    } else if (o === hubG) { const J = junk(o, tl, { s, benne: bn, d }); J.custom = true; setRest(J, H_REST_P, H_REST_Q); }
    else { const J = junk(o, tl, { s, benne: bn, sd: 0, d }); setRest(J, o.position, o.quaternion); }
  }
}

// ronces et herbes hautes (4 touffes) : InstancedMesh, chaque touffe part d'un bloc dans la benne
const CLUMPS = [], BR = []; let brMesh, brLeafMesh, grassMesh, brState = -1;
function buildBrambles() {
  brMesh = inst(new THREE.CylinderGeometry(.012, .016, 1, 4), M(0xffffff, { roughness: 1 }), 260);
  brLeafMesh = inst(leafGeo(), M(0xffffff, { roughness: .9, side: THREE.DoubleSide }), 160);
  grassMesh = inst(new THREE.ConeGeometry(.018, 1, 3), M(0xffffff, { roughness: 1 }), 150);
  const stemC = [0x5b3a32, 0x6a4038, 0x4e342c].map(C), leafC = [0x4d5a2c, 0x7a4a2e, 0x5f6a32, 0x8a5a30].map(C), grC = [0xa59a62, 0x8a8a4a, 0xb5a46a, 0x7d7a45].map(C);
  const defs = [[-2.25, -1.2, 6.6, .55], [1.55, -.55, 6.64, .45], [1.95, -1.6, 6.68, .5], [-2.9, .95, 6.7, .45]];
  const lists = { br: [], lf: [], gr: [] };
  defs.forEach(([cx, cz, tl, rad], ci) => {
    const C0 = V(cx, 0, cz), cl = { c: C0, tl, d: .4, ax: V(R(-1, 1), 1, R(-1, 1)).normalize(), w: R(4, 7) };
    CLUMPS.push(cl);
    for (let s = 0; s < 6; s++) {                    // tiges de ronce en arceaux
      const a0 = R(0, TAU), b0 = V(cx + Math.cos(a0) * R(0, rad * .6), 0, cz + Math.sin(a0) * R(0, rad * .6));
      const dir = R(0, TAU), L = R(.6, 1.0), h = R(.35, .62);
      let prev = b0;
      for (let k = 1; k <= 6; k++) {
        const u = k / 6, p = V(b0.x + Math.cos(dir) * L * u, h * Math.sin(PI * u * .85) + .01, b0.z + Math.sin(dir) * L * u);
        lists.br.push({ cl, a: prev, b: p, c: stemC[s % 3] });
        if (k < 6 && R(0, 1) < .8) lists.lf.push({ cl, p: p.clone().add(V(R(-.04, .04), .02, R(-.04, .04))), s: R(.06, .1), r: [R(-.6, .6), R(0, 6), R(-.6, .6)], c: leafC[Math.floor(R(0, 4))] });
        prev = p;
      }
    }
    for (let g = 0; g < 32; g++) {                   // herbes hautes
      const a = R(0, TAU), r = R(0, rad), p = V(cx + Math.cos(a) * r, 0, cz + Math.sin(a) * r);
      lists.gr.push({ cl, p, h: R(.35, .75), r: [R(-.35, .35), 0, R(-.35, .35)], c: grC[Math.floor(R(0, 4))] });
    }
  });
  for (const e of lists.br) { const d = e.b.clone().sub(e.a), L = d.length(); const q = new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()); BR.push({ mesh: brMesh, cl: e.cl, m: new THREE.Matrix4().compose(e.a.clone().lerp(e.b, .5), q, V(1, L + .02, 1)) }); brMesh.setColorAt(BR.filter(b => b.mesh === brMesh).length - 1, e.c); }
  for (const e of lists.lf) { BR.push({ mesh: brLeafMesh, cl: e.cl, m: new THREE.Matrix4().compose(e.p, qE(...e.r), V(e.s, e.s, e.s)) }); brLeafMesh.setColorAt(BR.filter(b => b.mesh === brLeafMesh).length - 1, e.c); }
  for (const e of lists.gr) { const q = qE(...e.r); BR.push({ mesh: grassMesh, cl: e.cl, m: new THREE.Matrix4().compose(e.p.clone().add(V(0, e.h / 2, 0).applyQuaternion(q)), q, V(1, e.h, 1)) }); grassMesh.setColorAt(BR.filter(b => b.mesh === grassMesh).length - 1, e.c); }
  for (const m of [brMesh, brLeafMesh, grassMesh]) { m.count = BR.filter(b => b.mesh === m).length; m.instanceColor.needsUpdate = true; m.castShadow = false; }
  CLUMPS.forEach((cl, i) => { if (i % 2 === 0) ev(cl.tl + cl.d, "benne", { v: .35 }); });
}
const _cm = new THREE.Matrix4();
function clumpMat(cl, t, out) {                      // null : au repos ; false : parti
  if (t < cl.tl) return null;
  const k = lin(cl.tl, cl.tl + cl.d, t); if (k >= 1) return false;
  const P0 = cl.c, P2 = SKIP_TOP, P1 = P0.clone().lerp(P2, .3); P1.y = 1.5;
  _jp.set(0, 0, 0).addScaledVector(P0, (1 - k) * (1 - k)).addScaledVector(P1, 2 * k * (1 - k)).addScaledVector(P2, k * k);
  const sc = 1 - .6 * k;
  out.compose(_jp, qAx(cl.ax, cl.w * (t - cl.tl)), _js.set(sc, sc, sc)).multiply(_m2.makeTranslation(-P0.x, -P0.y, -P0.z));
  return true;
}
function updBrambles(t) {
  const on = t < 7.2; brMesh.visible = brLeafMesh.visible = grassMesh.visible = on;
  if (!on) return;
  if (t < 6.6) { if (brState === 0) return; brState = 0; } else brState = 1;
  const idx = new Map([[brMesh, 0], [brLeafMesh, 0], [grassMesh, 0]]);
  const cache = CLUMPS.map(cl => { const m = new THREE.Matrix4(); const r = clumpMat(cl, t, m); return r === null ? null : r === false ? false : m; });
  for (const b of BR) {
    const i = idx.get(b.mesh); idx.set(b.mesh, i + 1);
    const cm = cache[CLUMPS.indexOf(b.cl)];
    if (cm === null) b.mesh.setMatrixAt(i, b.m); else if (cm === false) b.mesh.setMatrixAt(i, ZERO); else { _m.multiplyMatrices(cm, b.m); b.mesh.setMatrixAt(i, _m); }
  }
  for (const m of [brMesh, brLeafMesh, grassMesh]) m.instanceMatrix.needsUpdate = true;
}

// ===========================================================================================================
// BENNE bleue (SKIP), tas qui monte, départ à 10.6
let skipG, heap = [];
function buildSkip() {
  skipG = new THREE.Group(); root.add(skipG); skipG.position.set(SKIP.x, 0, SKIP.z); skipG.rotation.y = SKIP.ry;
  const sm_ = M(COL.skip, { roughness: .7, metalness: .2, side: THREE.DoubleSide }), dk = M(0x2c4f66, { roughness: .7, metalness: .2 });
  const L0 = 1.45, W0 = .85, L1 = 1.95, W1 = 1.12, H = .78;
  add(tubGeo(L0, W0, L1, W1, H), sm_, 0, .06, 0, skipG);
  bx(L1 + .06, .06, .06, dk, 0, H + .06, W1 / 2, skipG); bx(L1 + .06, .06, .06, dk, 0, H + .06, -W1 / 2, skipG);
  bx(.06, .06, W1 + .06, dk, L1 / 2, H + .06, 0, skipG); bx(.06, .06, W1 + .06, dk, -L1 / 2, H + .06, 0, skipG);
  for (const sx of [-.45, 0, .45]) for (const sz of [-1, 1]) { const r = bx(.06, H - .04, .05, dk, sx * (L0 + L1) / 2 * .5 / .5 * .5, .06 + H / 2, sz * ((W0 + W1) / 4 + .02), skipG); r.rotation.x = sz * .17; }
  for (const sx of [-1, 1]) { const lug = add(new THREE.CylinderGeometry(.05, .05, .14, 8), dk, sx * ((L0 + L1) / 4 + .07), .62, 0, skipG); lug.rotation.z = PI / 2; }
  bx(L0 - .1, .06, .12, dk, 0, .03, W0 / 2 - .1, skipG); bx(L0 - .1, .06, .12, dk, 0, .03, -W0 / 2 + .1, skipG);
  // tas : vert (lierre) puis gris-brun (débris)
  const hm = [M(COL.ivyDark, { roughness: 1 }), M(0x6b5d4a, { roughness: 1 }), M(0x8a7a62, { roughness: 1 }), M(COL.ivy, { roughness: 1 }), M(0x5f5444, { roughness: 1 })];
  for (let i = 0; i < 9; i++) {
    const m = add(jit(new THREE.IcosahedronGeometry(R(.28, .4), 0), .06), hm[i % 5], R(-.55, .55), 0, R(-.3, .3), skipG, false);
    m.userData.th = i < 3 ? 0 : (i - 2) / 7; m.userData.y = R(.45, .7); m.scale.y = .6; heap.push(m);
  }
}
function updSkip(t) {
  const n = heapAt(t), k = clamp(n / 24);
  heap.forEach((m, i) => { const on = i < 3 ? n > 0 : k > m.userData.th; m.visible = on; m.position.y = lerp(.25, m.userData.y + .18, Math.min(1, k * 1.2)); });
  skipG.position.set(SKIP.x, 0, SKIP.z); skipG.rotation.set(0, SKIP.ry, 0);
  if (t >= GONE) {
    const out = V(SKIP.x, 0, SKIP.z).normalize(), k1 = eIn(lin(GONE, GONE + .2, t)), k2 = lin(GONE + .17, END, t);
    skipG.position.addScaledVector(out, 2.3 * k1 + 1.2 * k2); skipG.position.y = -5 * k2 * k2;
    skipG.rotateOnWorldAxis(V(-out.z, 0, out.x), -1.1 * k2);
  }
}

// ===========================================================================================================
// HAUTE PRESSION : calque sale (pierre noircie) sur la tour et le socle, nettoyé en colonnes
let grime, restShell, lance, beam, fan, splash, mistMesh, dropMesh; const COLS = [], MISTP = [], DROPS = [];
function grimeTex() {
  const W = 512, H = 1024, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d");
  g.fillStyle = "#46433b"; g.fillRect(0, 0, W, H);
  const pxm = H / MILL.h, row = .42 * pxm; let id = 0;
  for (let k = 0; k * row < H + row; k++) {
    const yb = H - k * row; let x = -hr(k, 1) * 90;
    while (x < W) {
      const w = 60 + hr(id, 2) * 80, l = 108 + hr(id, 3) * 36 - (yb > H * .8 ? 10 : 0);
      for (const ox of [0, W]) { g.fillStyle = `rgb(${l},${l - 2},${l - 12})`; g.fillRect(x + 2 - ox, yb - row + 2, w - 3, row - 3); }
      for (let s = 0; s < 6; s++) { g.fillStyle = `rgba(${l - 25},${l - 27},${l - 35},.35)`; g.fillRect(x + hr(id, s, 5) * w, yb - row + hr(id, s, 6) * row, 4 + hr(id, s, 7) * 14, 3 + hr(id, s, 8) * 8); }
      x += w; id++;
    }
  }
  for (let i = 0; i < 46; i++) {                    // coulures noires depuis le haut (et sous les rangs)
    const x = hr(i, 11) * W, w = 3 + hr(i, 12) * 12, y0 = hr(i, 13) < .6 ? 0 : hr(i, 14) * H * .7, len = 80 + hr(i, 15) * 520;
    const gr = g.createLinearGradient(0, y0, 0, y0 + len); gr.addColorStop(0, `rgba(18,16,13,${.28 + hr(i, 16) * .28})`); gr.addColorStop(1, "rgba(18,16,13,0)");
    g.fillStyle = gr; g.fillRect(x, y0, w, len); g.fillRect(x - W, y0, w, len);
  }
  for (let i = 0; i < 150; i++) {                   // mousse et lichens (surtout en bas), en grappes irrégulières
    const x0 = hr(i, 21) * W, y0 = H - Math.pow(hr(i, 22), 2.4) * H * .6, n = 3 + Math.floor(hr(i, 26) * 5);
    for (let k = 0; k < n; k++) {
      const x = x0 + (hr(i, k, 27) - .5) * 40, y = y0 + (hr(i, k, 28) - .5) * 22, r = 4 + hr(i, k, 23) * 13;
      g.fillStyle = `rgba(${60 + hr(i, 24) * 22},${80 + hr(i, 25) * 24},${38},${.28 + hr(i, k, 29) * .25})`; g.beginPath(); g.ellipse(x, y, r, r * (.4 + hr(i, k, 30) * .4), hr(i, k, 31) * 3, 0, TAU); g.fill();
    }
  }
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(175,170,140,${.2 + hr(i, 31) * .25})`; g.beginPath(); g.arc(hr(i, 32) * W, hr(i, 33) * H, 2 + hr(i, 34) * 5, 0, TAU); g.fill(); }
  const gb = g.createLinearGradient(0, H * .78, 0, H); gb.addColorStop(0, "rgba(30,32,20,0)"); gb.addColorStop(1, "rgba(30,32,20,.4)"); g.fillStyle = gb; g.fillRect(0, H * .78, W, H * .22);
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
function wetTex() {
  const W = 64, H = 256, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d");
  const gr = g.createLinearGradient(0, H, 0, 0); gr.addColorStop(0, "#fff"); gr.addColorStop(.35, "#888"); gr.addColorStop(1, "#000");
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 14; i++) { const x = hr(i, 41) * W, w = 2 + hr(i, 42) * 4, len = H * (.4 + hr(i, 43) * .6); const gg = g.createLinearGradient(0, H, 0, H - len); gg.addColorStop(0, "rgba(255,255,255,.8)"); gg.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gg; g.fillRect(x, H - len, w, len); }
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
const PL = { y0: 0, y1: .16, rb: MILL.r0 + .1 + .012, rt: MILL.r0 + .07 + .012 };
function wallGeo(th0, th1, parts, off, uvY = false) {
  const pos = [], uv = [], nseg = Math.max(2, Math.round((th1 - th0) / (5.625 * DEG)));
  const P = (th, y, r) => [MILL.x + r * Math.sin(th), y, MILL.z + r * Math.cos(th)];
  const U = (th, y) => [th / TAU * 4, uvY ? y : y / MILL.h];
  for (const [y0, y1, r0, r1] of parts) {
    for (let i = 0; i < nseg; i++) {
      const a = lerp(th0, th1, i / nseg), b = lerp(th0, th1, (i + 1) / nseg);
      const A = P(a, y0, r0 + off), B = P(b, y0, r0 + off), Cc = P(b, y1, r1 + off), Dd = P(a, y1, r1 + off);
      if (r0 === r1 && y0 === y1) continue;
      pos.push(...A, ...B, ...Cc, ...A, ...Cc, ...Dd); uv.push(...U(a, y0), ...U(b, y0), ...U(b, y1), ...U(a, y0), ...U(b, y1), ...U(a, y1));
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
}
function ringGeo(th0, th1, y, rin, rout) {
  const pos = [], uv = [], nseg = Math.max(2, Math.round((th1 - th0) / (5.625 * DEG)));
  const P = (th, r) => [MILL.x + r * Math.sin(th), y, MILL.z + r * Math.cos(th)];
  for (let i = 0; i < nseg; i++) {
    const a = lerp(th0, th1, i / nseg), b = lerp(th0, th1, (i + 1) / nseg);
    pos.push(...P(a, rin), ...P(a, rout), ...P(b, rout), ...P(a, rin), ...P(b, rout), ...P(b, rin));
    uv.push(a / TAU * 4, .02, a / TAU * 4, .03, b / TAU * 4, .03, a / TAU * 4, .02, b / TAU * 4, .03, b / TAU * 4, .02);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
}
const SHELL_OFF = .022;
const towerParts = () => [[PL.y1, MILL.h, towerR(PL.y1) + SHELL_OFF, towerR(MILL.h) + SHELL_OFF]];
function shellMeshes(th0, th1, mat) {
  const parts = [[PL.y1, MILL.h, towerR(PL.y1), towerR(MILL.h)]];
  const a = add(wallGeo(th0, th1, parts, SHELL_OFF), mat, 0, 0, 0, root, false);
  const b = add(wallGeo(th0, th1, [[PL.y0, PL.y1, PL.rb, PL.rt]], 0), mat, 0, 0, 0, root, false);
  const c = add(ringGeo(th0, th1, PL.y1 + .006, towerR(PL.y1) + .005, PL.rt), mat, 0, 0, 0, root, false);
  for (const m of [a, b, c]) m.receiveShadow = true;
  return [a, b, c];
}
// colonnes : [θ0°, θ1°, t0, t1, vers le bas]
const COLDEF = [
  [-22.5, 0, 7.62, 7.96, true], [-45, -22.5, 8.0, 8.34, false], [-67.5, -45, 8.38, 8.72, true], [-90, -67.5, 8.76, 9.12, false],
  [0, 22.5, 9.24, 9.5, true], [22.5, 45, 9.53, 9.79, false], [45, 67.5, 9.82, 10.08, true], [67.5, 90, 10.11, 10.37, false],
];
const YTOP = MILL.h + .05, YBOT = -.03;
function buildWash() {
  grime = grimeTex();
  const wt = wetTex();
  for (const [a, b, t0, t1, down] of COLDEF) {
    const plane = new THREE.Plane(V(0, down ? -1 : 1, 0), down ? YTOP : -YBOT);
    const mat = M(0xffffff, { map: grime, roughness: 1, clippingPlanes: [plane] });
    const meshes = shellMeshes(a * DEG, b * DEG, mat);
    const wplane = new THREE.Plane(V(0, down ? 1 : -1, 0), 0);
    const tex = wt.clone(); tex.needsUpdate = true; tex.repeat.set(1, down ? 1 / 1.1 : -1 / 1.1);
    const wmat = new THREE.MeshStandardMaterial({ color: 0x51473b, roughness: .3, transparent: true, opacity: .5, alphaMap: tex, depthWrite: false, clippingPlanes: [wplane], polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const wet = add(wallGeo(a * DEG, b * DEG, [[PL.y1, MILL.h, towerR(PL.y1) + .017, towerR(MILL.h) + .017], [PL.y0, PL.y1, PL.rb - .006, PL.rt - .006]], 0, true), wmat, 0, 0, 0, root, false); wet.renderOrder = 1;
    COLS.push({ a: a * DEG, b: b * DEG, t0, t1, down, plane, meshes, wet, wplane, tex, wmat });
  }
  const restMat = M(0xffffff, { map: grime, roughness: 1 });
  restShell = shellMeshes(90 * DEG, 270 * DEG, restMat);
  // lance : buse, tube, pistolet jaune, poignée, tuyau
  lance = new THREE.Group(); root.add(lance);
  const blk = M(0x1e1e1e, { roughness: .5 }), steel = M(0xb8bcc0, { roughness: .3, metalness: .6 }), yel = M(COL.tool, { roughness: .45, metalness: .1 });
  add(new THREE.CylinderGeometry(.02, .026, .08, 6), blk, .04, 0, 0, lance).rotation.z = PI / 2;
  add(new THREE.CylinderGeometry(.011, .011, .7, 5), steel, .43, 0, 0, lance).rotation.z = PI / 2;
  add(new THREE.BoxGeometry(.24, .09, .065), yel, .86, 0, 0, lance);
  const gr = add(new THREE.BoxGeometry(.06, .17, .05), blk, .93, -.11, 0, lance); gr.rotation.z = -.35;
  add(new THREE.BoxGeometry(.014, .06, .022), blk, .85, -.07, 0, lance).rotation.z = .3;
  tube(V(.98, 0, 0), V(1.25, -.3, .06), .025, blk, lance);
  const wm = new THREE.MeshBasicMaterial({ color: 0xf4fbff, transparent: true, opacity: .8, depthWrite: false });
  const bg = new THREE.CylinderGeometry(.012, .04, 1, 6, 1, true); bg.translate(0, .5, 0);
  beam = add(bg, wm, 0, 0, 0, root, false); beam.renderOrder = 2;
  const fg = new THREE.ConeGeometry(.3, .12, 14, 1, true);
  fan = add(fg, new THREE.MeshBasicMaterial({ color: 0xffffff, map: softTex(), transparent: true, opacity: .5, side: THREE.DoubleSide, depthWrite: false }), 0, 0, 0, root, false); fan.renderOrder = 2;
  splash = add(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, map: softTex(), transparent: true, opacity: .55, depthWrite: false }), 0, 0, 0, root, false); splash.renderOrder = 2;
  mistMesh = inst(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: softTex(), color: 0xe9f0f4, transparent: true, opacity: .26, depthWrite: false }), 22);
  mistMesh.renderOrder = 2; mistMesh.receiveShadow = false;
  for (let j = 0; j < 22; j++) MISTP.push({ per: R(.45, .75), ph: R(0, 1), d: V(R(-1, 1), R(-.2, 1), R(-1, 1)), s: R(.22, .45) });
  dropMesh = inst(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0xf2faff }), 64); dropMesh.renderOrder = 2; dropMesh.receiveShadow = false;
  for (let j = 0; j < 64; j++) DROPS.push({ per: R(.28, .45), ph: R(0, 1), v: V(R(-1, 1), R(.3, 1.4), R(-1, 1)), out: R(.8, 2.4), s: R(.008, .016) });
  ev(7.62, "karcher", { d: 1.52 }); ev(9.24, "karcher", { d: 1.14 });
  ev(9.16, "goutte", { v: .6 }); ev(10.42, "goutte", { v: .7 }); ev(10.7, "goutte", { v: .45 });
}
const _jt = V(0, 0, 0), _jn = V(0, 0, 0);
function jetY(Cd, t) { const u = lin(Cd.t0, Cd.t1, t); return Cd.down ? lerp(YTOP - .03, YBOT + .02, u) : lerp(YBOT + .02, YTOP - .03, u); }
function jetAt(t) {                                   // cible du jet (point, normale) ; false si coupé
  for (const Cd of COLS) if (t >= Cd.t0 && t < Cd.t1) {
    const y = clamp(jetY(Cd, t), .04, MILL.h - .05), th = (Cd.a + Cd.b) / 2;
    const r = y < PL.y1 ? PL.rb : towerR(y) + SHELL_OFF;
    _jt.set(MILL.x + r * Math.sin(th), y, MILL.z + r * Math.cos(th)); _jn.copy(towerNormal(th)); return true;
  }
  return false;
}
const _ln = V(0, 0, 0), _lt = V(0, 0, 0), _lnr = V(0, 0, 0);
function lancePose(t) {
  if (jetAt(t)) { _lt.copy(_jt); _lnr.copy(_jn); }
  else {
    let prev = null, next = null;
    for (const Cd of COLS) { if (Cd.t1 <= t && (prev == null || Cd.t1 > prev)) prev = Cd.t1; if (Cd.t0 > t && (next == null || Cd.t0 < next)) next = Cd.t0; }
    if (prev == null) prev = next; if (next == null) next = prev;
    jetAt(prev - 1e-4); _lt.copy(_jt); _lnr.copy(_jn); jetAt(next + 1e-4);
    const u = next > prev ? eInOut(lin(prev, next, t)) : 0; _lt.lerp(_jt, u); _lnr.lerp(_jn, u).normalize();
  }
  const cp = camPos(t), thc = Math.atan2(cp.x - MILL.x, cp.z - MILL.z), tht = Math.atan2(_lt.x - MILL.x, _lt.z - MILL.z);
  const side = Math.sign(thc - tht) || 1, sv = wallSide(tht);
  _ln.copy(_lt).addScaledVector(_lnr, .55).addScaledVector(sv, side * .32).add(_v.set(0, .14 - .42 * sm(2.6, 4.4, _lt.y), 0));   // en haut, la lance vise vers le haut (sous le titre)
  return _ln;
}
function updWash(t) {
  const washOn = t >= WASH.a0 - .1 && t < WASH.end;
  for (const Cd of COLS) {
    const yj = t < Cd.t0 ? (Cd.down ? YTOP : YBOT) : t >= Cd.t1 ? (Cd.down ? YBOT : YTOP) : jetY(Cd, t);
    const vis = t < Cd.t1 + .02; for (const m of Cd.meshes) m.visible = vis;
    Cd.plane.constant = Cd.down ? yj : -yj;
    const wvis = t >= Cd.t0 && t < Cd.t1 + .6; Cd.wet.visible = wvis;
    if (wvis) {
      Cd.wplane.constant = Cd.down ? -yj : yj;
      Cd.tex.offset.y = Cd.down ? -yj / 1.1 : yj / 1.1;
      Cd.wmat.opacity = .5 * (1 - sm(Cd.t1, Cd.t1 + .58, t));
    }
  }
  for (const m of restShell) m.visible = t < WASH.cut;
  lance.visible = beam.visible = fan.visible = splash.visible = mistMesh.visible = dropMesh.visible = washOn;
  if (!washOn) return;
  const nz = lancePose(t).clone(), tgt = _lt.clone();
  let sc = 1;
  if (t < WASH.a0) sc = Math.max(.001, backOut(lin(WASH.a0 - .1, WASH.a0, t)));
  if (t > WASH.b1) sc = Math.max(.001, 1 - eIn(lin(WASH.b1, WASH.end, t)));
  if (t > 9.12 && t < WASH.cut) sc = Math.max(.001, 1 - lin(9.12, 9.19, t));
  lance.position.copy(nz); qAimX(_v.copy(nz).sub(tgt), lance.quaternion); lance.scale.setScalar(sc * 1.35);
  const on = jetAt(t);
  beam.visible = fan.visible = splash.visible = on;
  const cp = camPos(t);
  if (on) {
    const dvec = _v.copy(_jt).sub(nz), L = dvec.length();
    beam.position.copy(nz); beam.quaternion.setFromUnitVectors(UP, dvec.normalize()); beam.scale.set(1 + .25 * hr(t * 30), L, 1 + .25 * hr(t * 31));
    fan.position.copy(_jt).addScaledVector(dvec, -.06); fan.quaternion.setFromUnitVectors(UP, dvec); const fs = .9 + .35 * hr(t * 29, 2); fan.scale.set(fs, 1, fs);
    splash.position.copy(_jt).addScaledVector(_jn, .06); splash.lookAt(cp); splash.scale.setScalar(.5 + .2 * hr(t * 27, 3));
  }
  let c = 0;
  for (const P of MISTP) {
    const age = ((t / P.per + P.ph) % 1) * P.per, te = t - age; if (!jetAt(te)) continue;
    const a = age / P.per;
    D.position.copy(_jt).addScaledVector(_jn, .1 + .35 * a).addScaledVector(P.d, .25 * a); D.position.y += .18 * a; D.lookAt(cp);
    D.scale.setScalar(P.s * (.5 + 1.4 * a) * (1 - a * a) + 1e-4); D.updateMatrix(); mistMesh.setMatrixAt(c++, D.matrix);
  }
  mistMesh.count = c; if (c) mistMesh.instanceMatrix.needsUpdate = true;
  c = 0;
  for (const P of DROPS) {
    const age = ((t / P.per + P.ph) % 1) * P.per, te = t - age; if (!jetAt(te)) continue;
    D.position.copy(_jt).addScaledVector(_jn, P.out * age).addScaledVector(P.v, age); D.position.y += 1.2 * age - 6 * age * age;
    D.rotation.set(0, 0, 0); D.scale.setScalar(P.s); D.updateMatrix(); dropMesh.setMatrixAt(c++, D.matrix);
  }
  dropMesh.count = c; if (c) dropMesh.instanceMatrix.needsUpdate = true;
}

// ===========================================================================================================
const DIRTY = C(COL.stoneDirty), CLEAN = C(COL.stone);
export function build() {
  setSeed(601);
  root = new THREE.Group(); scene.add(root);
  buildSail(); buildHub(); buildImpact(); buildCap(); buildIvy(); buildBoards(); buildSkip(); buildBrambles(); buildDebris(); buildWash();
  // sons
  ev(TF.crack, "aile_craque"); ev(TF.hit, "fracas", { v: 1 });
  ev(1.42, "bardeaux", { d: 1.9 });
  for (const tt of [1.95, 2.35, 2.7, 3.05]) ev(tt, "bardeau_tombe", { v: .6 });
  ev(HUBT.land, "moyeu_tombe");
  IVY_T.forEach(tt => ev(tt + .03, "lierre"));
  ev(GONE, "benne_part");
}
export function update(t) {
  const dirty = t < WASH.a0;
  if (SH.towerMat) SH.towerMat.color.copy(dirty ? DIRTY : CLEAN);
  if (SH.plinthMat) SH.plinthMat.color.copy(dirty ? DIRTY : CLEAN);
  root.visible = t < END;
  if (!root.visible) return;
  updSail(t); updHub(t); updImpact(t); updCap(t); updIvy(t); restJunk(t); updBrambles(t); updSkip(t); updWash(t);
}
