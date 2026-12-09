// ===========================================================================================================
// Module m1_ruine — épisode 5 « UN KIOSQUE ABANDONNÉ → PATINOIRE DE NOËL », fenêtre 0 → 11 s (plans S1, S2, S3).
// Image 0 (accroche) : vieille couverture d'ardoises (trous sur la charpente de m2, mousse, ardoises de travers,
// faîtières en plomb, chapeau), vieille girouette rouillée et tordue, bassin plein de boue craquelée en plaques
// (dessous de vase sombre, flaques), feuilles mortes, bric-à-brac (vélo, 2 pneus, 5 canettes, cageot, vieux banc),
// mauvaises herbes (socle, marches, margelle, boue), benne bleue (devant la face 7), brouette jaune + pelle (face 1).
// NB : la benne n'est PAS à SKIP du contrat (−3.4, −0.4) : là elle sortait du cadre étroit de S1/S2 (±9.8° en
// horizontal) ; elle est en SKIP_P (−1.78, −0.66), tournée de −45°, visible dès l'image 0 et pendant tout m1.
//   0.00  girouette tordue penchée vers la droite : sa flèche dorée se lit dans le ciel, à droite de la pastille JOUR
//   0.35  la girouette grince et se couche sur la facette 0 ; 0.47 elle se décroche et glisse (flèche en avant),
//         elle arrache 3 ardoises au passage ; 0.76 elle quitte l'égout, bascule et se plante dans la boue (0.95,
//         HOOK_HIT) : gerbe de boue, feuilles, plaques soulevées, flaque d'éclaboussure, oscillation amortie
//   1.42  dépose : facettes 0, 1, 7 (toutes les 0.14 s) puis 2+6, 3+5, 4 ; rangées de bas en haut, chaque ardoise
//         glisse, quitte l'égout en culbutant, éclate au sol (3 éclats) ; faîtières avec leur facette ; chapeau à 2.35 ;
//         tout est au sol à 3.4 (les éclats sont coupés avec le plan S1)
//   3.50  6 pelletées (toutes les 0.41 s) : les plaques d'une zone sautent dans la pelle, la vase disparaît (ciment),
//         la pelle vide dans la brouette (le tas monte) ; 5.96 la pelle s'en va ; fond propre à 6.0
//   6.00  la brouette vole (en arc devant les colonnes) jusqu'à la benne, y vide sa boue (6.44), se gare à gauche
//   6.50  bric-à-brac → benne, un objet à la fois : vélo, pneus, canettes, cageot, banc, girouette (dernière, 7.10 → 7.50)
//   7.64  haute pression (S3A) : face 1 du socle en 3 bandes, marches (3), face 0 ; 9.28 → 10.36 margelle (S3B) en
//         balayage angulaire (+40° → −140°, rapide dans le virage hors champ) ; calques sales coupés par plans ;
//         herbes et feuilles soufflées au passage du jet ; la lance arrive du côté opposé à la cible dans l'image
//   10.60 la benne puis la brouette glissent vers la gauche et tombent de l'île ; 11.0 il ne reste rien de m1
// Tout est fonction pure de t (formules fermées). Hasard : R() au build (après setSeed) ou hr() en update.
// Registre : lit SH.SHOTS (caméra : brumes, côté de la lance), écrit SH.plinthMat / SH.curbMat (sale → propre),
// SH.basinMat (boue → ciment clair 0x9c968a). Ne dépose rien.
// ===========================================================================================================
import { THREE, scene, M, mk, jit, ev, clamp, lerp, sm, lin, eOut, eIn, eInOut, backOut, hr, R, setSeed, V, C } from "../core.js";
import { K, KIOSK, STEPS, RINK, ROOF_SLOPE, rinkOutline, inRink, roofPoint, roofNormal, HOOK_HIT, COL, SH, DEG, softTex } from "./layout.js";

const PI = Math.PI, TAU = 2 * PI;
const D = new THREE.Object3D();
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const UP = V(0, 1, 0), XA = V(1, 0, 0), YA = V(0, 1, 0), ZA = V(0, 0, 1);
const _v = V(0, 0, 0), _v2 = V(0, 0, 0), _p = V(0, 0, 0), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion();
const _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _s = V(1, 1, 1), _one = V(1, 1, 1), _c = new THREE.Color();
const bump = (a, b, t) => { const k = (t - a) / (b - a); return k <= 0 || k >= 1 ? 0 : Math.sin(PI * k); };
const qAx = (ax, a) => new THREE.Quaternion().setFromAxisAngle(ax, a);
const qE = (x, y, z, o = "XYZ") => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, o));
const _ax = V(0, 0, 0), _ay = V(0, 0, 0), _az = V(0, 0, 0), _mb = new THREE.Matrix4();
function qAim(dirY, hintZ, out) {                       // repère : +y local → dirY ; +z local au plus près de hintZ
  _ay.copy(dirY).normalize(); _ax.crossVectors(_ay, hintZ).normalize(); _az.crossVectors(_ax, _ay);
  _mb.makeBasis(_ax, _ay, _az); return out.setFromRotationMatrix(_mb);
}
function qAimX(dirX, out) {                             // +x local → dirX, +y local au plus près du haut
  _ax.copy(dirX).normalize(); _az.crossVectors(_ax, UP); if (_az.lengthSq() < 1e-6) _az.set(0, 0, 1); _az.normalize(); _ay.crossVectors(_az, _ax);
  _mb.makeBasis(_ax, _ay, _az); return out.setFromRotationMatrix(_mb);
}
let root;
function inst(geo, mat, n, shadow = false, parent) {
  const m = new THREE.InstancedMesh(geo, mat, n); m.count = 0; m.castShadow = shadow; m.receiveShadow = false; m.frustumCulled = false;
  (parent || root).add(m); return m;
}
const add = (geo, mat, x, y, z, parent, shadow = false) => { const m = mk(geo, mat, x, y, z, parent || root); m.castShadow = shadow; return m; };
function tube(a, b, r, mat, parent, seg = 5, shadow = false) {
  const d = b.clone().sub(a), L = d.length();
  const m = add(new THREE.CylinderGeometry(r, r, L, seg), mat, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, parent, shadow);
  m.quaternion.setFromUnitVectors(UP, d.normalize()); return m;
}
// caméra de l'intégrateur à l'instant t (orientation des brumes, déterministe)
const _cp = V(0, 0, 0);
function camPos(t) {
  const S = SH.SHOTS; if (!S) return _cp.set(2, 6, 13);
  const s = S.find(s => t >= s.t0 && t < s.t1) || S[S.length - 1]; return _cp.copy(s.f(t)[0]);
}
const _cg = V(0, 0, 0);
function camTgt(t) {
  const S = SH.SHOTS; if (!S) return _cg.set(0, .5, 0);
  const s = S.find(s => t >= s.t0 && t < s.t1) || S[S.length - 1]; return _cg.copy(s.f(t)[1]);
}
// triangle avec orientation contrôlée (sens de la normale voulu) dans des tableaux pos / col
function triTo(pos, col, a, b, c, ca, cb, cc, want) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  if (nx * want[0] + ny * want[1] + nz * want[2] < 0) { [b, c] = [c, b]; [cb, cc] = [cc, cb]; }
  pos.push(...a, ...b, ...c); if (col) col.push(ca.r, ca.g, ca.b, cb.r, cb.g, cb.b, cc.r, cc.g, cc.b);
}
function geoOf(pos, col) {
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  if (col) g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals(); return g;
}
// cuve trapézoïdale ouverte (benne, brouette) : fond L0 × W0, haut L1 × W1, hauteur H ; normales vers l'extérieur
function tubGeo(L0, W0, L1, W1, H) {
  const b = [[-L0 / 2, 0, -W0 / 2], [L0 / 2, 0, -W0 / 2], [L0 / 2, 0, W0 / 2], [-L0 / 2, 0, W0 / 2]];
  const u = [[-L1 / 2, H, -W1 / 2], [L1 / 2, H, -W1 / 2], [L1 / 2, H, W1 / 2], [-L1 / 2, H, W1 / 2]];
  const pos = [];
  triTo(pos, null, b[0], b[1], b[2], 0, 0, 0, [0, -1, 0]); triTo(pos, null, b[0], b[2], b[3], 0, 0, 0, [0, -1, 0]);
  const outs = [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0]];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; triTo(pos, null, b[i], b[j], u[j], 0, 0, 0, outs[i]); triTo(pos, null, b[i], u[j], u[i], 0, 0, 0, outs[i]); }
  return geoOf(pos);
}
function leafGeo() {                                     // feuille plate un peu pliée (longueur 1 le long de x)
  const pts = [[.5, 0], [.17, .25], [-.27, .18], [-.5, 0], [-.27, -.18], [.17, -.25]];
  const pos = [0, -.03, 0]; for (const [x, z] of pts) pos.push(x, .2 * Math.abs(z) - .02, z);
  const idx = []; for (let i = 0; i < 6; i++) idx.push(0, 1 + (i + 1) % 6, 1 + i);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const LEAFC = [0x9a5a2a, 0xb08a3a, 0x6b4a2e, 0xa86a2c, 0xc28a35, 0x8a4a22, 0x7a6a30];

// ===========================================================================================================
// HORAIRES (s)
const TV = { tip: .35, snap: .47, eave: .76, hit: .95 };                        // girouette (T.vane, T.vaneHit)
const ROOF = { f0: 1.42, dRow: .028, acc: 18, g: 16 };
const FSTART = [0, .14, .28, .42, .42, .56, .56, .7];                          // départ de chaque facette (ordre FACET_ORDER) ; dépose T.roof0 → T.roof1
const MUD = { c0: 3.5, dc: .41 };                                              // 6 pelletées (T.mud0 → T.mud1)
const WBT = { lift: 6.0, over: 6.3, tip: 6.44, park: 6.68, plop: 6.46 };       // brouette → benne
const WASH_A = 7.64, WASH_B0 = 9.28, WASH_B1 = 10.36, CUT = 9.2;              // haute pression (T.wash0 → T.wash1)
const GONE = 10.6, END = 11.0;                                                 // départ (T.skip)

// ===========================================================================================================
// LIEUX
const SKIP_P = V(-1.78, 0, -.66), SKIP_RY = -PI / 4;                           // benne devant la face 7 (visible en S1 et S2)
const WB0 = V(1.55, 0, -.6), WB_RY = -3 * PI / 4;                              // brouette devant la face 1 (S1, S2)
const WB_PARK = V(-2.85, 0, .62), WB_PARK_RY = PI / 2 + .3;                    // garée à gauche du bassin (hors S3A)
const JS = { bike: [-.85, 1.25], tireA: [.12, .92], tireB: [-1.0, 2.75], crate: [1.15, 2.0], bench: [.15, 3.2],
  cans: [[1.4, .74], [-.3, 1.72], [1.25, 3.1], [-1.28, 3.75], [.55, 4.25]] };
const JUNK_AVOID = [[...JS.bike, .62], [...JS.tireA, .3], [...JS.tireB, .3], [...JS.crate, .3], [...JS.bench, .6], ...JS.cans.map(c => [...c, .1])];
const PUD = [[-.38, 2.2, .3], [.88, 3.55, .24], [-1.22, 1.92, .2], [.42, 1.55, .17]];
const GC = [[-.95, 1.2], [.95, 1.2], [-.95, 2.55], [.95, 2.55], [-.95, 3.9], [.95, 3.9]], G_ORDER = [1, 0, 3, 2, 5, 4];
const nearestG = (x, z) => { let b = 0, bd = 1e9; GC.forEach((g, i) => { const d = (g[0] - x) ** 2 + (g[1] - z) ** 2; if (d < bd) { bd = d; b = i; } }); return b; };
const MUD_TOP = .075;

// ===========================================================================================================
// TOIT : vieille couverture d'ardoises posée sur la charpente de m2 (plan roofPoint + .022 et plus)
const SL = { L: .3, W: .2, TH: .016, EXPO: .15, OFF: .024, OVER: .05 };
const FACET_ORDER = [0, 1, 7, 2, 6, 3, 5, 4];
const HOLES = [{ k: 0, d: 1.12, w: -.4, rd: .34, rw: .3 }, { k: 1, d: .82, w: -.22, rd: .37, rw: .34 }, { k: 7, d: 1.45, w: .18, rd: .3, rw: .27 },
  { k: 2, d: 1.05, w: .1, rd: .3, rw: .3 }, { k: 1, d: 1.75, w: .12, rd: .2, rw: .17 }];
const MOSSP = [[0, .35, .45, .5], [0, 1.7, -.1, .35], [1, .4, .35, .45], [1, 1.35, -.35, .4], [7, .5, -.3, .5], [7, 1.0, .35, .35], [2, .5, 0, .5], [6, .6, .2, .5]];
const FACETS = [];
const PIECES = [];                // ardoises et faîtières qui tombent
let slateMesh, ridgeMesh, mossMesh, shardMesh, capMesh, MOSS = [], roofState = -1;
const SLATEC = [0x5b6064, 0x666b6f, 0x4f5559, 0x575f69, 0x605a54, 0x52575a];
const hwAt = d => KIOSK.eaveR * Math.sin(22.5 * DEG) * (1 - d / ROOF_SLOPE);
const facetPt = (F, d, w, h) => roofPoint(F.k, d / ROOF_SLOPE, 0).addScaledVector(F.across, w).addScaledVector(F.n, h);
function groundAt(x, z) {
  const dk = Math.hypot(x - K.x, z - K.z), apo = KIOSK.plinthR * Math.cos(22.5 * DEG);
  if (dk < KIOSK.plinthR * .96) return KIOSK.deck + .02;
  if (Math.abs(x - K.x) < STEPS.w / 2) { const d = z - (K.z + apo); if (d > -.05 && d < STEPS.run) return 3 * STEPS.rise; if (d < 2 * STEPS.run && d > 0) return 2 * STEPS.rise; if (d < 3 * STEPS.run && d > 0) return STEPS.rise; }
  if (inRink(x, z, 0)) return MUD_TOP;
  if (inRink(x, z, -RINK.curbW)) return RINK.curbH;
  return .015;
}
function prepFall(P, push) {
  const ts = Math.sqrt(2 * P.dist / P.acc); P.te = P.tRel + ts;
  P.pe = P.p0.clone().addScaledVector(P.down, P.dist);
  const out = V(P.down.x, 0, P.down.z).normalize();
  P.v0 = P.down.clone().multiplyScalar(P.acc * ts).addScaledVector(out, push);
  const land = gy => (P.v0.y + Math.sqrt(P.v0.y * P.v0.y + 2 * ROOF.g * (P.pe.y - gy))) / ROOF.g;
  let tl = land(.015); const lx = P.pe.x + P.v0.x * tl, lz = P.pe.z + P.v0.z * tl;
  P.gy = groundAt(lx, lz); tl = land(P.gy); P.tl = tl;
  P.pl = P.pe.clone().addScaledVector(P.v0, tl); P.pl.y = P.gy;
  P.axis = V(hr(P.idx, 1.1) - .5, hr(P.idx, 2.2) - .5, hr(P.idx, 3.3) - .5).normalize(); P.spin = 6 + 7 * hr(P.idx, 4.4);
  P.sh = [0, 1, 2].map(j => ({ v: V(hr(P.idx, j, 5) - .5, 0, hr(P.idx, j, 6) - .5).normalize().multiplyScalar(.5 + .9 * hr(P.idx, j, 7)).setY(.6 + .9 * hr(P.idx, j, 8)),
    s: .45 + .3 * hr(P.idx, j, 9), r: hr(P.idx, j, 10) * 6 }));
}
function buildRoof() {
  for (let k = 0; k < 8; k++) {
    const th = 45 * k * DEG, E = roofPoint(k, 0, 0), A = roofPoint(k, 1, 0);
    const down = E.clone().sub(A).normalize(), across = V(Math.cos(th), 0, -Math.sin(th)), n = roofNormal(k);
    FACETS.push({ k, th, down, across, n, q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(across, down.clone().negate(), n)) });
  }
  slateMesh = inst(new THREE.BoxGeometry(1, 1, 1), M(0xffffff, { roughness: .72, metalness: .08 }), 620, true);
  slateMesh.receiveShadow = true;
  const tilt = qAx(XA, -Math.atan(SL.TH / (SL.L - SL.EXPO)) * .85);
  const mossC = C(COL.moss);
  let idx = 0;
  for (const F of FACETS) {
    for (let row = 0; ; row++) {
      const db = -SL.OVER + row * SL.EXPO, dc = db + SL.L / 2;
      if (dc / ROOF_SLOPE > .925) break;
      const hw = hwAt(dc) + .012, n = Math.max(1, Math.round(2 * hw / SL.W)), edges = [];
      if (row % 2 === 0 || n < 2) for (let j = 0; j <= n; j++) edges.push(-hw + 2 * hw * j / n);
      else { edges.push(-hw); for (let j = 0; j < n; j++) edges.push(-hw + 2 * hw * (j + .5) / n); edges.push(hw); }
      for (let j = 0; j < edges.length - 1; j++) {
        const wc = (edges[j] + edges[j + 1]) / 2, ww = edges[j + 1] - edges[j] + .014;
        let e = 9; for (const H of HOLES) if (H.k === F.k) e = Math.min(e, ((dc - H.d) / H.rd) ** 2 + ((wc - H.w) / H.rw) ** 2);
        const jag = .35 * (hr(F.k, row, j) - .5);
        if (e < 1 + jag) continue;                                         // trou : on voit la charpente
        const q = F.q.clone().multiply(tilt).multiply(qAx(ZA, R(-.05, .05)));
        const p = facetPt(F, dc + R(-.008, .008), wc + R(-.006, .006), SL.OFF + SL.TH * 1.5 + R(0, .005));
        let sx = ww, sy = SL.L;
        const ragged = e < 1.75, ask = !ragged && hr(F.k * 7 + row, j * 3) < .035;
        if (ragged || ask) {
          if (ask || hr(row, j, F.k) < .55) {                                // de travers
            q.multiply(qAx(ZA, (.22 + .3 * hr(j, row)) * (hr(F.k, j) < .5 ? -1 : 1)));
            p.addScaledVector(F.down, .02 + .06 * hr(row, F.k)).addScaledVector(F.n, .01);
          } else { sy *= .5 + .25 * hr(j, row, 2); p.addScaledVector(F.down, (SL.L - sy) / 2); }   // cassée
        }
        // couleur : gris patiné, mousse près de l'égout, des arêtiers, des trous et en plaques
        let mo = .55 * sm(.7, 0, dc) + .45 * sm(hw - .3, hw, Math.abs(wc)) + (e < 2.6 ? .4 : 0);
        for (const [mk_, md, mw, mr] of MOSSP) if (mk_ === F.k) mo += .9 * Math.exp(-((dc - md) ** 2 + (wc - mw) ** 2) / (mr * mr));
        mo = clamp(mo * (.55 + .7 * hr(idx, 9.1)));
        const c = C(SLATEC[Math.floor(hr(idx, 3.7) * SLATEC.length)]).offsetHSL(0, R(-.02, .02), R(-.035, .035));
        if (mo > .35) c.lerp(mossC, .25 + .35 * mo);
        const P = { kind: "slate", mesh: slateMesh, idx: idx++, p0: p, q0: q, scl: V(sx, sy, SL.TH), col: c, facet: F, row, lat: wc,
          down: F.down, dist: dc + .2, acc: ROOF.acc, tRel: 0 };
        PIECES.push(P);
        // touffes de mousse posées sur l'ardoise (elles suivent sa chute)
        if (mo > .55 && hr(idx, 5.5) < .7) {
          const nm = 1 + (mo > .8 ? 1 : 0);
          for (let u = 0; u < nm; u++) MOSS.push({ P, m: new THREE.Matrix4().compose(V(R(-.35, .35) * sx, R(-.25, .3) * sy, SL.TH / 2 + .004),
            qAx(ZA, R(0, 6)), V(R(.06, .11), R(.05, .09), R(.018, .03))), c: C([0x5d6b3a, 0x6f7d3a, 0x4f5e30, 0x7d8a45][u % 4]).offsetHSL(0, 0, R(-.04, .03)) });
        }
      }
    }
  }
  // faîtières en plomb sur les 8 arêtiers (9 éléments chacun) : elles partent avec la première de leurs deux facettes
  ridgeMesh = inst(new THREE.CylinderGeometry(.06, .072, .31, 6, 1, true, -PI / 2, PI), M(0xffffff, { roughness: .6, metalness: .25, side: THREE.DoubleSide }), 80, true);
  const A = V(K.x, KIOSK.apexY, K.z);
  let ridx = 0;
  for (let h = 0; h < 8; h++) {
    const th = (22.5 + 45 * h) * DEG, Pe = V(K.x + KIOSK.eaveR * Math.sin(th), KIOSK.eaveY, K.z + KIOSK.eaveR * Math.cos(th));
    const u = A.clone().sub(Pe), L = u.length(); u.normalize();
    const nh = roofNormal(h).add(roofNormal((h + 1) % 8)).normalize(), x = V(0, 0, 0).crossVectors(u, nh).normalize();
    const nh2 = V(0, 0, 0).crossVectors(x, u);
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, u, nh2));
    const first = FACET_ORDER.indexOf(h) < FACET_ORDER.indexOf((h + 1) % 8) ? h : (h + 1) % 8;
    for (let i = 0; i < 9; i++) {
      const d = .12 + .28 * i; if (d > L - .2) break;
      const c = C(0x50565a).offsetHSL(0, R(-.02, .02), R(-.05, .05)); if (hr(h, i) < .3) c.lerp(mossC, .35);
      PIECES.push({ kind: "ridge", mesh: ridgeMesh, idx: ridx++, p0: Pe.clone().addScaledVector(u, d).addScaledVector(nh2, SL.OFF + .035), q0: q.clone().multiply(qAx(YA, R(-.06, .06))),
        scl: V(1, 1, 1), col: c, facet: FACETS[first], row: i * 1.6, lat: 0, down: u.clone().negate(), dist: d + .2, acc: ROOF.acc, tRel: 0 });
    }
  }
  // horaires de dépose : facette par facette, rangées de bas en haut
  FACET_ORDER.forEach((k, j) => {
    const f0 = ROOF.f0 + FSTART[j];
    for (const P of PIECES) if (P.facet.k === k && !P.tRel) P.tRel = f0 + P.row * ROOF.dRow + .03 * hr(P.idx, P.kind === "ridge" ? 8 : 3.1) + .025 * Math.abs(P.lat);
  });
  for (const P of PIECES) { P.idx = P.kind === "ridge" ? P.idx : P.idx; P.uid = PIECES.indexOf(P); }
  slateMesh.count = PIECES.filter(P => P.kind === "slate").length; ridgeMesh.count = PIECES.filter(P => P.kind === "ridge").length;
  for (const P of PIECES) P.mesh.setColorAt(P.idx, P.col);
  slateMesh.instanceColor.needsUpdate = true; ridgeMesh.instanceColor.needsUpdate = true;
  // mousse
  mossMesh = inst(jit(new THREE.IcosahedronGeometry(1, 0), .2), M(0xffffff, { roughness: 1 }), MOSS.length + 1);
  mossMesh.count = MOSS.length; MOSS.forEach((o, n) => mossMesh.setColorAt(n, o.c)); if (MOSS.length) mossMesh.instanceColor.needsUpdate = true;
  // chapeau de plomb au sommet (la girouette y est plantée)
  capMesh = add(new THREE.CylinderGeometry(.05, .19, .2, 8), M(0x4b5054, { roughness: .55, metalness: .3 }), K.x, KIOSK.apexY + .06, K.z, root, true);
  // éclats (3 par pièce)
  shardMesh = inst(new THREE.CylinderGeometry(1, 1, 1, 3), M(0xffffff, { roughness: .8 }), 420);
}
function piecePose(P, t, oP, oQ) {                       // 0 repos, 1 glisse, 2 vole, 3 cassée
  if (t < P.tRel) {
    oP.copy(P.p0); oQ.copy(P.q0);
    const a = lin(P.tRel - .12, P.tRel, t);
    if (a > 0) oQ.multiply(_q3.setFromAxisAngle(XA, .06 * a * Math.sin(70 * t + P.uid)));
    return 0;
  }
  if (t < P.te) { const tau = t - P.tRel; oP.copy(P.p0).addScaledVector(P.down, .5 * P.acc * tau * tau); oQ.copy(P.q0); return 1; }
  const tau = t - P.te;
  if (tau < P.tl) { oP.copy(P.pe).addScaledVector(P.v0, tau); oP.y -= .5 * ROOF.g * tau * tau; oQ.copy(P.q0).premultiply(_q3.setFromAxisAngle(P.axis, P.spin * tau)); return 2; }
  return 3;
}
function writeRoofRest() {
  for (const P of PIECES) { _m.compose(P.p0, P.q0, P.scl); P.mesh.setMatrixAt(P.idx, _m); }
  MOSS.forEach((o, n) => { _m.compose(o.P.p0, o.P.q0, _one).multiply(o.m); mossMesh.setMatrixAt(n, _m); });
  slateMesh.instanceMatrix.needsUpdate = ridgeMesh.instanceMatrix.needsUpdate = mossMesh.instanceMatrix.needsUpdate = true;
}
function updRoof(t) {
  const on = t < 3.4;                                                   // coupe S1 → S2 : plus de débris ensuite
  slateMesh.visible = ridgeMesh.visible = mossMesh.visible = on;
  if (!on) { shardMesh.count = 0; roofState = 2; } else if (t < .5) { if (roofState !== 0) { writeRoofRest(); roofState = 0; } shardMesh.count = 0; }
  else {
    roofState = 1;
    let ns = 0;
    for (const P of PIECES) {
      const st = piecePose(P, t, _p, _q);
      if (st < 3) { _m.compose(_p, _q, P.scl); P.mesh.setMatrixAt(P.idx, _m); P.st = st; P.mp = _p.clone(); P.mq = _q.clone(); continue; }
      P.mesh.setMatrixAt(P.idx, ZERO); P.st = 3;
      const a = t - P.te - P.tl;                                          // éclats
      if (a < .55 && ns < 417) for (const S of P.sh) {
        const x = P.pl.x + S.v.x * a, z = P.pl.z + S.v.z * a; let y = P.pl.y + .01 + S.v.y * a - 6 * a * a; if (y < P.pl.y + .01) y = P.pl.y + .01;
        const k = 1 - lin(.3, .55, a), sc = P.kind === "slate" ? 1 : .8;
        D.position.set(x, y, z); D.rotation.set(0, S.r + a * 3, 0); D.scale.set(.075 * S.s * k * sc + 1e-4, .012, .06 * S.s * k * sc + 1e-4); D.updateMatrix();
        shardMesh.setMatrixAt(ns, D.matrix); shardMesh.setColorAt(ns, P.col); ns++;
      }
    }
    MOSS.forEach((o, n) => {
      if (o.P.st === 3) { mossMesh.setMatrixAt(n, ZERO); return; }
      _m.compose(o.P.mp, o.P.mq, _one).multiply(o.m); mossMesh.setMatrixAt(n, _m);
    });
    shardMesh.count = ns; if (ns) { shardMesh.instanceMatrix.needsUpdate = true; shardMesh.instanceColor.needsUpdate = true; }
    slateMesh.instanceMatrix.needsUpdate = ridgeMesh.instanceMatrix.needsUpdate = mossMesh.instanceMatrix.needsUpdate = true;
  }
  // chapeau : il saute à 2.35 et part vers l'arrière
  const ca = lin(2.35, 2.75, t);
  capMesh.visible = ca < 1;
  if (capMesh.visible) {
    capMesh.position.set(K.x, KIOSK.apexY + .06 + 1.2 * ca - 3.2 * ca * ca, K.z - .9 * ca); capMesh.rotation.set(-5 * ca, 0, 2 * ca);
  }
}

// ===========================================================================================================
// GIROUETTE : manchon, boule, tige, croix cardinale tordue, partie haute pliée, flèche dorée et queue rouillées.
// Origine du groupe = bas du manchon (pivot). Repos penchée vers l'avant (la caméra) et la droite.
let vane, vaneUp, vaneArrow;
const VANE_BASE = V(K.x, KIOSK.apexY + .16, K.z);
const Q_REST = qE(.3, 0, -1.0), Q_DOWN = qE(2.1, 0, -.12);                     // repos ; couchée sur la facette 0
const VANE_HIT = V(HOOK_HIT.x, MUD_TOP - .07, HOOK_HIT.z);                      // manchon enfoncé dans la boue
const Q_PLANT = qE(.32, .6, -.42);                                              // plantée comme un drapeau
let SLIDE0, SLIDE1, F0;
function buildVane() {
  vane = new THREE.Group(); root.add(vane); vane.scale.setScalar(1.45);
  const rust = M(0x9a5a34, { roughness: .7, metalness: .3 }), dark = M(0x4a3a30, { roughness: .6, metalness: .4 }), gilt = M(0xd8a640, { roughness: .4, metalness: .5, emissive: 0x2a1c04 });
  add(new THREE.CylinderGeometry(.032, .046, .12, 6), dark, 0, .06, 0, vane, true);
  add(new THREE.IcosahedronGeometry(.055, 0), rust, 0, .15, 0, vane, true);
  add(new THREE.CylinderGeometry(.017, .017, .36, 5), rust, 0, .32, 0, vane, true);
  // croix cardinale (une branche pliée vers le bas)
  const cr = new THREE.Group(); cr.position.set(0, .3, 0); vane.add(cr);
  add(new THREE.CylinderGeometry(.01, .01, .4, 4), dark, 0, 0, 0, cr).rotation.z = PI / 2;
  const arm = add(new THREE.CylinderGeometry(.01, .01, .2, 4), dark, 0, 0, .1, cr); arm.rotation.x = PI / 2;
  const armB = add(new THREE.CylinderGeometry(.01, .01, .2, 4), dark, 0, -.05, -.09, cr); armB.rotation.x = PI / 2 + .55;
  for (const [x, y, z] of [[.2, 0, 0], [-.2, 0, 0], [0, 0, .2], [0, -.1, -.17]]) add(new THREE.OctahedronGeometry(.025, 0), gilt, x, y, z, cr);
  // partie haute pliée
  vaneUp = new THREE.Group(); vaneUp.position.set(0, .49, 0); vaneUp.rotation.set(.25, 0, -.45); vane.add(vaneUp);
  add(new THREE.CylinderGeometry(.014, .014, .32, 5), rust, 0, .16, 0, vaneUp, true);
  vaneArrow = new THREE.Group(); vaneArrow.position.set(0, .31, 0); vaneArrow.rotation.set(-.2, 0, 1.0); vaneUp.add(vaneArrow);
  add(new THREE.BoxGeometry(.7, .028, .028), rust, 0, 0, 0, vaneArrow, true);
  const hs = new THREE.Shape(); hs.moveTo(0, -.1); hs.lineTo(.22, 0); hs.lineTo(0, .1); hs.lineTo(.05, 0); hs.closePath();
  const hg = new THREE.ExtrudeGeometry(hs, { depth: .022, bevelEnabled: false }); hg.translate(0, 0, -.011);
  add(hg, gilt, .32, 0, 0, vaneArrow, true);
  const fs = new THREE.Shape(); fs.moveTo(0, -.03); fs.lineTo(-.27, -.15); fs.lineTo(-.2, 0); fs.lineTo(-.29, .17); fs.lineTo(0, .05); fs.closePath();
  const fg = new THREE.ExtrudeGeometry(fs, { depth: .018, bevelEnabled: false }); fg.translate(0, 0, -.009);
  const fin = add(fg, rust, -.3, 0, 0, vaneArrow, true); fin.rotation.z = -.16;
  // un trou de rouille dans la queue (pastille sombre)
  add(new THREE.CircleGeometry(.03, 6), dark, -.42, .05, .011, vaneArrow).castShadow = false;
  F0 = FACETS[0];
  SLIDE0 = facetPt(F0, 2.3, .02, .07); SLIDE1 = facetPt(F0, .06, .2, .07);
}
const _vp = V(0, 0, 0), _b0 = V(0, 0, 0), _b1 = V(0, 0, 0), _b2 = V(0, 0, 0), _b3 = V(0, 0, 0);
function vanePose(t, oP, oQ) {
  if (t < TV.tip) {
    oP.copy(VANE_BASE); oQ.copy(Q_REST).premultiply(_q3.setFromAxisAngle(ZA, .03 * Math.sin(5.3 * t)));
    return;
  }
  if (t < TV.snap) {                                                    // grince et se couche sur la facette
    const u = lin(TV.tip, TV.snap, t), k = eIn(u);
    oP.copy(VANE_BASE); oQ.copy(Q_REST).slerp(Q_DOWN, k);
    if (u < .4) oQ.premultiply(_q3.setFromAxisAngle(ZA, .05 * Math.sin(60 * t)));
    return;
  }
  if (t < TV.eave) {                                                    // se décroche et glisse, flèche en avant
    const u = lin(TV.snap, TV.eave, t), k = u * u * (1.6 - .6 * u);
    oP.copy(VANE_BASE).lerp(SLIDE0, Math.min(1, u * 6)).lerp(SLIDE1, k);
    oP.addScaledVector(F0.n, .05 * bump(0, .25, u) + .012 * Math.sin(70 * t) * (1 - u));
    oQ.copy(Q_DOWN).premultiply(_q3.setFromAxisAngle(F0.n, -.55 * k));
    return;
  }
  if (t < TV.hit) {                                                     // quitte l'égout, bascule, tombe le manchon en bas
    const u = lin(TV.eave, TV.hit, t), w = Math.pow(u, 1.25);
    _b0.copy(SLIDE1); _b1.copy(SLIDE1).addScaledVector(F0.down, .55); _b2.copy(VANE_HIT).add(_v.set(-.05, .9, -.35)); _b3.copy(VANE_HIT);
    const a = (1 - w) ** 3, b = 3 * w * (1 - w) ** 2, c = 3 * w * w * (1 - w), d = w ** 3;
    oP.set(a * _b0.x + b * _b1.x + c * _b2.x + d * _b3.x, a * _b0.y + b * _b1.y + c * _b2.y + d * _b3.y, a * _b0.z + b * _b1.z + c * _b2.z + d * _b3.z);
    _q2.copy(Q_DOWN).premultiply(_q3.setFromAxisAngle(F0.n, -.55));
    oQ.copy(_q2).slerp(Q_PLANT, eInOut(u));
    return;
  }
  const a = t - TV.hit;                                                 // plantée : oscillation amortie
  oP.copy(VANE_HIT); oP.y -= .025 * eOut(Math.min(1, a / .06));
  oQ.copy(Q_PLANT).premultiply(_q3.setFromAxisAngle(XA, .3 * Math.exp(-5 * a) * Math.sin(24 * a)));
}

// ===========================================================================================================
// GERBE DE L'ACCROCHE (0.95) : mottes de boue, feuilles qui volent, éclaboussure sombre, nuage brun
let blobMesh, flyLeafMesh, splat, mudMist;
const BLOBS = [], FLYL = [], MIST = [];
function buildSplash() {
  blobMesh = inst(jit(new THREE.IcosahedronGeometry(1, 0), .15), M(0xffffff, { roughness: .5 }), 82);
  for (let j = 0; j < 50; j++) {
    const a = R(0, TAU), big = j < 14, sp = big ? R(.4, 1.4) : R(.9, 2.6);
    BLOBS.push({ v: V(Math.cos(a) * sp, big ? R(2.6, 4.6) : R(1.4, 3.4), Math.sin(a) * sp), s: big ? R(.07, .12) : R(.03, .07), t0: TV.hit + R(0, .05), r: R(0, 6) });
    blobMesh.setColorAt(j, C([0x4a3a28, 0x5a4632, 0x6b5539, 0x3c2f22][j % 4]).offsetHSL(0, 0, R(-.03, .03)));
  }
  // couronne d'éclaboussure (hr : ne décale pas la suite des tirages R)
  for (let j = 0; j < 30; j++) {
    const a = TAU * (j + .5 * hr(j, 41)) / 30, sp = 1.3 + .9 * hr(j, 42);
    BLOBS.push({ v: V(Math.cos(a) * sp, 2.1 + 1.2 * hr(j, 43), Math.sin(a) * sp), s: .028 + .03 * hr(j, 44), t0: TV.hit + .02 * hr(j, 45), r: 6 * hr(j, 46) });
    blobMesh.setColorAt(50 + j, C([0x5a4632, 0x6b5539, 0x4a3a28][j % 3]).offsetHSL(0, 0, .04 * hr(j, 47) - .02));
  }
  blobMesh.instanceColor.needsUpdate = true;
  flyLeafMesh = inst(leafGeo(), M(0xffffff, { side: THREE.DoubleSide, roughness: .8 }), 18);
  for (let j = 0; j < 18; j++) {
    const a = R(0, TAU);
    FLYL.push({ p: V(HOOK_HIT.x + Math.cos(a) * R(.05, .3), MUD_TOP + .02, HOOK_HIT.z + Math.sin(a) * R(.05, .3)), v: V(Math.cos(a) * R(.6, 1.6), R(2.4, 4.2), Math.sin(a) * R(.6, 1.6)),
      s: R(.12, .19), r: R(0, 6), f: R(5, 9) });
    flyLeafMesh.setColorAt(j, C(LEAFC[j % LEAFC.length]).offsetHSL(0, 0, R(-.04, .04)));
  }
  flyLeafMesh.instanceColor.needsUpdate = true;
  const sg = new THREE.CircleGeometry(1, 12); sg.rotateX(-PI / 2);
  const P = sg.attributes.position; for (let i = 1; i < P.count; i++) { const k = .7 + .5 * hr(i, 7.7); P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); }
  splat = add(sg, M(0x35281c, { roughness: .3, metalness: .1 }), HOOK_HIT.x, MUD_TOP + .016, HOOK_HIT.z); splat.visible = false;
  mudMist = inst(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: softTex(), color: 0x8a7458, transparent: true, opacity: .55, depthWrite: false }), 10);
  mudMist.renderOrder = 2;
  for (let j = 0; j < 10; j++) MIST.push({ d: V(R(-1, 1), R(.3, 1), R(-1, 1)).normalize(), s: R(.25, .5), t0: TV.hit + R(0, .06) });
}
function updSplash(t) {
  const on = t >= TV.hit && t < TV.hit + 1.3;
  blobMesh.visible = on;
  if (on) {
    let c = 0;
    for (const B of BLOBS) {
      const a = t - B.t0; if (a < 0) continue;
      const y = HOOK_HIT.y + .06 + B.v.y * a - 5.5 * a * a;
      if (y < MUD_TOP && a > .1) continue;
      D.position.set(HOOK_HIT.x + B.v.x * a, y, HOOK_HIT.z + B.v.z * a); D.rotation.set(B.r + a * 5, B.r, a * 3);
      const k = .6 + .4 * eOut(Math.min(1, a * 8)); D.scale.set(B.s * k, B.s * k * 1.25, B.s * k); D.updateMatrix(); blobMesh.setMatrixAt(c++, D.matrix);
    }
    blobMesh.count = c; blobMesh.instanceMatrix.needsUpdate = true;
  }
  const lon = t >= TV.hit && t < 2.3;
  flyLeafMesh.visible = lon;
  if (lon) {
    let c = 0; const kd = 5.5, g = 9.8;
    for (const L of FLYL) {
      const a = t - TV.hit, e = 1 - Math.exp(-kd * a);
      let y = L.p.y + (L.v.y + g / kd) / kd * e - g / kd * a; const landed = y < MUD_TOP + .012; if (landed) y = MUD_TOP + .012;
      const sc = L.s * (1 - lin(1.9, 2.3, t));
      D.position.set(L.p.x + L.v.x / kd * e + .08 * Math.sin(L.f * a + L.r), y, L.p.z + L.v.z / kd * e + .08 * Math.cos(L.f * a));
      D.rotation.set(landed ? .05 : .9 * Math.sin(L.f * a + L.r), L.r + a * 2, landed ? 0 : .7 * Math.cos(L.f * 1.3 * a));
      D.scale.setScalar(Math.max(1e-4, sc)); D.updateMatrix(); flyLeafMesh.setMatrixAt(c++, D.matrix);
    }
    flyLeafMesh.count = c; flyLeafMesh.instanceMatrix.needsUpdate = true;
  }
  const mon = t >= TV.hit && t < TV.hit + .9;
  mudMist.visible = mon;
  if (mon) {
    const cp = camPos(t); let c = 0;
    for (const P of MIST) {
      const a = (t - P.t0) / .85; if (a < 0 || a >= 1) continue;
      D.position.set(HOOK_HIT.x + P.d.x * .7 * eOut(a), MUD_TOP + .15 + P.d.y * .8 * eOut(a), HOOK_HIT.z + P.d.z * .7 * eOut(a)); D.lookAt(cp);
      D.scale.setScalar(1.8 * P.s * (.4 + .8 * eOut(a)) * (1 - a * a) + 1e-4); D.updateMatrix(); mudMist.setMatrixAt(c++, D.matrix);
    }
    mudMist.count = c; mudMist.instanceMatrix.needsUpdate = true;
  }
}

// ===========================================================================================================
// BOUE CRAQUELÉE : plaques de Voronoï (dessus bombé, rebords relevés), vase sombre dessous (une couche par zone),
// flaques. 6 zones = 6 pelletées. Les plaques proches du point de chute sautent au choc (0.95) et restent de biais.
const PLATES = [], UNDER = [], PUDS = [], CYC = [];
const MUDC = [0x7a6650, 0x86715a, 0x6f5d48, 0x8d7a60, 0x766a55, 0x806a4c];
function clipPoly(poly, nx, nz, c) {                     // garde n·p ≤ c
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const da = nx * a[0] + nz * a[1] - c, db = nx * b[0] + nz * b[1] - c;
    if (da <= 0) out.push(a);
    if ((da <= 0) !== (db <= 0)) { const k = da / (da - db); out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); }
  }
  return out;
}
function polyCentroid(p) {
  let A = 0, cx = 0, cz = 0;
  for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], cr = a[0] * b[1] - b[0] * a[1]; A += cr; cx += (a[0] + b[0]) * cr; cz += (a[1] + b[1]) * cr; }
  A /= 2; return [cx / (6 * A), cz / (6 * A), Math.abs(A)];
}
function plateGeo(ip, cx, cz, yb, yt, base) {
  const pos = [], col = [];
  const rimC = base.clone().multiplyScalar(1.1), side = base.clone().multiplyScalar(.6), ctrC = base.clone().multiplyScalar(.93);
  const ctr = [0, yt - .005, 0], n = ip.length;
  const rim = ip.map((p, i) => [p[0] - cx, yt + .002 + .007 * hr(p[0] * 13, p[1] * 17), p[1] - cz]);
  for (let i = 0; i < n; i++) {
    const a = rim[i], b = rim[(i + 1) % n];
    triTo(pos, col, ctr, a, b, ctrC, rimC, rimC, [0, 1, 0]);
    const a0 = [a[0], yb, a[2]], b0 = [b[0], yb, b[2]], out = [(a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2];
    triTo(pos, col, a, b, b0, rimC, rimC, side, out); triTo(pos, col, a, b0, a0, rimC, side, side, out);
  }
  return geoOf(pos, col);
}
function buildMud() {
  const seeds = [];
  for (let k = 0; k < 6000 && seeds.length < 120; k++) {
    const x = R(-RINK.hx + .02, RINK.hx - .02), z = R(RINK.z - RINK.hz + .02, RINK.z + RINK.hz - .02);
    if (!inRink(x, z, .05)) continue;
    if (seeds.some(s => (s[0] - x) ** 2 + (s[1] - z) ** 2 < .33 * .33)) continue;
    seeds.push([x, z]);
  }
  const outline = rinkOutline(48, -.006).map(p => [p.x, p.y]);
  const plateMat = M(0xffffff, { vertexColors: true, roughness: .93 });
  const underPos = [[], [], [], [], [], []];
  for (const s of seeds) {
    let poly = outline.slice();
    for (const o of seeds) {
      if (o === s) continue; const dx = o[0] - s[0], dz = o[1] - s[1]; if (dx * dx + dz * dz > 1.4) continue;
      poly = clipPoly(poly, dx, dz, dx * (s[0] + o[0]) / 2 + dz * (s[1] + o[1]) / 2); if (poly.length < 3) break;
    }
    if (poly.length < 3) continue;
    const [cx, cz, area] = polyCentroid(poly), g = nearestG(cx, cz);
    for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; triTo(underPos[g], null, [cx, .026, cz], [a[0], .026, a[1]], [b[0], .026, b[1]], 0, 0, 0, [0, 1, 0]); }
    if (PUD.some(p => (cx - p[0]) ** 2 + (cz - p[1]) ** 2 < (p[2] * .75) ** 2)) continue;
    const req = Math.sqrt(area / PI), f = Math.max(.55, 1 - R(.026, .042) / req);
    const ip = poly.map(p => [cx + (p[0] - cx) * f, cz + (p[1] - cz) * f]);
    const top = .026 + R(.034, .052), base = C(MUDC[Math.floor(R(0, MUDC.length))]).offsetHSL(R(-.01, .01), R(-.04, .03), R(-.05, .04));
    const mesh = new THREE.Mesh(plateGeo(ip, cx, cz, .024, top, base), plateMat); mesh.position.set(cx, 0, cz); mesh.receiveShadow = true; mesh.castShadow = false; root.add(mesh);
    const dh = Math.hypot(cx - HOOK_HIT.x, cz - HOOK_HIT.z);
    const pop = dh < .55 ? { k: 1 - dh / .55, ax: V(cz - HOOK_HIT.z, 0, -(cx - HOOK_HIT.x)).normalize() } : null;
    PLATES.push({ mesh, cx, cz, top, g, pop });
  }
  const underMat = M(0x3a2c1f, { roughness: .42, metalness: .05 });
  for (let g = 0; g < 6; g++) { const u = add(geoOf(underPos[g]), underMat, 0, 0, 0); u.receiveShadow = true; UNDER.push(u); }
  // flaques sombres et luisantes
  const pm = M(0x2c2722, { roughness: .1, metalness: .3 });
  for (const [x, z, r] of PUD) {
    const pg = new THREE.CircleGeometry(1, 11); pg.rotateX(-PI / 2);
    const P = pg.attributes.position; for (let i = 1; i < P.count; i++) { const k = .75 + .4 * hr(i, x * 9); P.setX(i, P.getX(i) * k * 1.15); P.setZ(i, P.getZ(i) * k * .9); }
    const m = add(pg, pm, x, .031, z); m.scale.setScalar(r); m.receiveShadow = true; m.rotation.y = hr(x, z) * 3;
    PUDS.push({ mesh: m, g: nearestG(x, z), cx: x, cz: z, r });
  }
  // cycles de pelle : point de pelletée = centre de plaque de la zone le plus loin du bric-à-brac
  G_ORDER.forEach((g, i) => {
    let best = null, bd = -1;
    for (const P of PLATES) if (P.g === g) {
      const dg = Math.hypot(P.cx - GC[g][0], P.cz - GC[g][1]); if (dg > .6) continue;
      let dj = 9; for (const [x, z, r] of JUNK_AVOID) dj = Math.min(dj, Math.hypot(P.cx - x, P.cz - z) - r);
      dj = Math.min(dj, Math.hypot(P.cx - HOOK_HIT.x, P.cz - HOOK_HIT.z) - .3);
      if (dj > bd) { bd = dj; best = P; }
    }
    const tc = MUD.c0 + MUD.dc * i;
    CYC.push({ g, tc, spot: V(best ? best.cx : GC[g][0], MUD_TOP, best ? best.cz : GC[g][1]) });
  });
}
// avancement de la disparition d'un objet de la zone g (0 → 1) ; renvoie aussi le point où il vole (lame)
function gatherK(g, x, z, t, out) {
  const C_ = CYC.find(c => c.g === g), tg = C_.tc + .16;
  if (t < tg - .01) return 0;
  const del = Math.min(.08, Math.hypot(x - C_.spot.x, z - C_.spot.z) / 10);
  if (out) out.copy(C_.spot).add(_v2.set(0, .26, .06));
  return eIn(lin(tg + del, tg + del + .07, t));
}
function updMud(t) {
  const on = t < 6.2;
  for (const U of UNDER) U.visible = false;
  for (let g = 0; g < 6; g++) UNDER[g].visible = on && t < CYC.find(c => c.g === g).tc + .17;
  for (const P of PLATES) {
    const k = on ? gatherK(P.g, P.cx, P.cz, t, _v) : 1;
    P.mesh.visible = k < 1;
    if (!P.mesh.visible) continue;
    P.mesh.position.set(P.cx, 0, P.cz); P.mesh.rotation.set(0, 0, 0); P.mesh.scale.setScalar(1);
    if (P.pop && t >= TV.hit) {
      const a = t - TV.hit, h = .09 * P.pop.k * bump(0, .28, a);
      P.mesh.position.y += h; P.mesh.quaternion.setFromAxisAngle(P.pop.ax, .22 * P.pop.k * eOut(Math.min(1, a / .28)) + .3 * P.pop.k * bump(0, .28, a));
    }
    if (k > 0) { P.mesh.position.lerp(_v, k); P.mesh.scale.setScalar(Math.max(.001, 1 - k)); }
  }
  for (const P of PUDS) { const k = on ? gatherK(P.g, P.cx, P.cz, t, null) : 1; P.mesh.visible = k < .99; if (P.mesh.visible) P.mesh.scale.setScalar(P.r * (1 - k)); }
  // éclaboussure sombre autour de la girouette
  const gH = nearestG(HOOK_HIT.x, HOOK_HIT.z), ks = gatherK(gH, HOOK_HIT.x, HOOK_HIT.z, t, null);
  splat.visible = t >= TV.hit && ks < .99;
  if (splat.visible) splat.scale.setScalar(.46 * eOut(lin(TV.hit, TV.hit + .08, t)) * (1 - ks) + .001);
}

// ===========================================================================================================
// FEUILLES MORTES : ~130 sur la boue (elles partent avec leur zone), et sur les marches, la margelle, l'herbe
// (soufflées par le jet). Une feuille = { x, y, z, ry, tilt, s, g (zone) | kill (instant du jet), dir }.
let leafMesh;
const LEAVES = [];
function buildLeaves() {
  leafMesh = inst(leafGeo(), M(0xffffff, { side: THREE.DoubleSide, roughness: .8 }), 200);
  for (let k = 0; k < 2000 && LEAVES.length < 132; k++) {
    // plus dense à l'arrière du bassin (visible dès l'image 0)
    const x = R(-1.75, 1.75), z = RINK.z - RINK.hz + Math.pow(R(0, 1), 1.35) * 2 * RINK.hz;
    if (!inRink(x, z, .08)) continue;
    if (JUNK_AVOID.some(([jx, jz, r]) => Math.hypot(x - jx, z - jz) < r + .05)) continue;
    if (Math.hypot(x - HOOK_HIT.x, z - HOOK_HIT.z) < .2) continue;
    let top = .034, bd = 9; for (const P of PLATES) { const d = (P.cx - x) ** 2 + (P.cz - z) ** 2; if (d < bd) { bd = d; top = P.top; } }
    if (PUD.some(p => Math.hypot(x - p[0], z - p[1]) < p[2] * .8)) top = .034;
    LEAVES.push({ x, y: top + .013, z, ry: R(0, TAU), tilt: R(-.18, .18), s: R(.12, .19), g: nearestG(x, z) });
  }
}
function addSurfaceLeaves() {                            // après la construction du lavage (instants de passage du jet)
  const push = (x, y, z, kill, dir) => LEAVES.push({ x, y, z, ry: R(0, TAU), tilt: R(-.15, .15), s: R(.12, .18), kill, dir });
  for (let k = 0; k < 3; k++) for (let j = 0; j < 4; j++) {
    const x = R(-.55, .55), y = STEPS.rise * (k + 1) + .012, z = K.z + KIOSK.plinthR * Math.cos(22.5 * DEG) + R(.03, STEPS.run - .03) + STEPS.run * (2 - k);
    push(x, y, z, killTime(x, y, z), V(R(-.4, .4), 1, 1));
  }
  for (let j = 0; j < 12; j++) {
    const ps = curbPt(R(-150, 50) * DEG, .12); push(ps.x + R(-.06, .06), RINK.curbH + .012, ps.z + R(-.06, .06), killTime(ps.x, .3, ps.z), V(R(-1, 1), 1, R(-1, 1)));
  }
  for (let j = 0; j < 10; j++) {
    const th = R(-15, 75) * DEG, r = R(2.18, 2.6), x = K.x + r * Math.sin(th), z = K.z + r * Math.cos(th);
    if (inRink(x, z, -.3) || Math.abs(x) < .75 && z > -.6) continue;
    push(x, .02, z, killTime(x, .05, z), V(Math.sin(th), 1, Math.cos(th)));
  }
  leafMesh.count = LEAVES.length;
  LEAVES.forEach((L, n) => leafMesh.setColorAt(n, C(LEAFC[n % LEAFC.length]).offsetHSL(0, R(-.05, .03), R(-.05, .04))));
  leafMesh.instanceColor.needsUpdate = true;
}
function updLeaves(t) {
  leafMesh.visible = t < 10.5;
  if (!leafMesh.visible) return;
  LEAVES.forEach((L, n) => {
    let k = 0, x = L.x, y = L.y, z = L.z, rx = L.tilt, rz = 0;
    if (L.g != null) { k = gatherK(L.g, L.x, L.z, t, _v); if (k > 0) { x = lerp(x, _v.x, k); y = lerp(y, _v.y, k); z = lerp(z, _v.z, k); } }
    else if (t >= L.kill) { const a = (t - L.kill) / .45; k = clamp(a); x += L.dir.x * 1.1 * eOut(k); z += L.dir.z * 1.1 * eOut(k); y += .7 * Math.sin(PI * .6 * k); rx += 9 * k; rz = 6 * k; }
    if (k >= 1) { leafMesh.setMatrixAt(n, ZERO); return; }
    D.position.set(x, y, z); D.rotation.set(rx, L.ry, rz); D.scale.setScalar(L.s * (1 - k) + 1e-4); D.updateMatrix(); leafMesh.setMatrixAt(n, D.matrix);
  });
  leafMesh.instanceMatrix.needsUpdate = true;
}

// ===========================================================================================================
// BRIC-À-BRAC (vélo rouillé couché, 2 pneus, 5 canettes, cageot, vieux banc cassé) → benne, un objet à la fois
const JUNK = [];
let skip, skipMound, wb, wbMound, shovel, shovelBlob, dropBlob;
function buildBike() {
  const g = new THREE.Group(); root.add(g);
  const frame = M(0x8e3b2c, { roughness: .7, metalness: .3 }), rust = M(COL.rust, { roughness: .8, metalness: .25 }), rub = M(0x262422, { roughness: .9 }), steel = M(0x7c7a74, { roughness: .5, metalness: .5 });
  const wg = new THREE.TorusGeometry(.27, .024, 4, 14);
  for (const x of [-.43, .43]) { add(wg, rub, x, 0, 0, g, true); add(new THREE.TorusGeometry(.235, .01, 3, 12), steel, x, 0, 0, g); add(new THREE.CylinderGeometry(.03, .03, .06, 6), steel, x, 0, 0, g).rotation.x = PI / 2;
    for (let s = 0; s < 4; s++) { const sp = add(new THREE.CylinderGeometry(.004, .004, .46, 3), steel, x, 0, 0, g); sp.rotation.z = s * PI / 4; } }
  const P = { R: V(-.43, 0, 0), F: V(.43, 0, 0), B: V(-.03, -.02, 0), S: V(-.15, .44, 0), Ht: V(.29, .44, 0), Hb: V(.33, .3, 0) };
  tube(P.B, P.S, .018, frame, g); tube(P.S, P.Ht, .017, frame, g); tube(P.B, P.Hb, .02, rust, g); tube(P.R, P.B, .012, frame, g); tube(P.R, P.S, .011, rust, g);
  tube(P.Hb, P.F, .014, frame, g); tube(P.Ht, P.Hb, .022, frame, g);
  tube(V(.3, .5, 0), V(.3, .54, 0), .012, steel, g); tube(V(.27, .55, -.22), V(.33, .55, .22), .011, steel, g);           // guidon
  for (const z of [-.22, .22]) add(new THREE.CylinderGeometry(.016, .016, .07, 5), rub, .27, .55, z, g).rotation.x = PI / 2;
  add(new THREE.BoxGeometry(.16, .035, .07), M(0x3a2a22), -.17, .48, 0, g, true);                                         // selle
  add(new THREE.CylinderGeometry(.06, .06, .015, 10), steel, -.03, -.02, .03, g).rotation.x = PI / 2;                    // plateau
  tube(V(-.03, -.02, .05), V(.06, -.12, .05), .01, steel, g);                                                              // manivelle
  // panier avant tordu
  const bk = add(new THREE.BoxGeometry(.16, .12, .2), M(0x6f6a62, { roughness: .6, metalness: .4, wireframe: false }), .42, .5, 0, g); bk.rotation.z = .3;
  return g;
}
function buildTire() { const g = new THREE.Group(); root.add(g); add(new THREE.TorusGeometry(.2, .075, 6, 14), M(0x2a2a2a, { roughness: .85 }), 0, 0, 0, g, true); add(new THREE.CylinderGeometry(.13, .13, .02, 10), M(0x5a5048, { roughness: 1 }), 0, 0, 0, g).rotation.x = PI / 2; return g; }
function buildCan(col) {
  const g = new THREE.Group(); root.add(g);
  add(jit(new THREE.CylinderGeometry(.034, .034, .118, 8, 2), .006), M(col, { roughness: .4, metalness: .5 }), 0, 0, 0, g, false);
  add(new THREE.CylinderGeometry(.03, .03, .004, 8), M(0xb8b8b4, { metalness: .6, roughness: .35 }), 0, .061, 0, g);
  return g;
}
function buildCrate() {
  const g = new THREE.Group(); root.add(g);
  const w = M(0x8b7b62, { roughness: .95 }), w2 = M(0x75684f, { roughness: .95 });
  const L = .46, H = .3, Dp = .3;
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) add(new THREE.BoxGeometry(.035, H, .035), w2, x * (L / 2 - .018), 0, z * (Dp / 2 - .018), g, true);
  for (const y of [-.09, .05]) for (const s of [-1, 1]) {
    add(new THREE.BoxGeometry(L, .07, .014), hr(y, s) < .3 ? w2 : w, 0, y, s * Dp / 2, g, true);
    if (!(y > 0 && s > 0)) add(new THREE.BoxGeometry(.014, .07, Dp), w, s * L / 2, y, 0, g, true);
  }
  add(new THREE.BoxGeometry(L, .014, Dp), w2, 0, -H / 2 + .007, 0, g);
  const br = add(new THREE.BoxGeometry(.28, .06, .014), w, .14, .12, -Dp / 2 - .01, g); br.rotation.z = .5;                  // latte cassée
  return g;
}
function buildBench() {
  const g = new THREE.Group(); root.add(g);
  const pl = M(0x5f7a5a, { roughness: .9 }), pl2 = M(0x6e6550, { roughness: .95 }), iron = M(0x2e2b28, { roughness: .6, metalness: .4 });
  for (let i = 0; i < 3; i++) { const p = add(new THREE.BoxGeometry(i === 2 ? .7 : 1.15, .028, .085), i === 1 ? pl2 : pl, i === 2 ? -.2 : 0, .42, -.12 + .1 * i, g, true); if (i === 2) p.rotation.y = .06; }
  for (let i = 0; i < 2; i++) { const p = add(new THREE.BoxGeometry(1.15, .085, .026), pl, 0, .58 + .12 * i, -.2, g, true); p.rotation.x = -.18; }
  for (const x of [-.48, .48]) {
    add(new THREE.BoxGeometry(.04, .42, .04), iron, x, .21, .07, g, true);
    if (x > 0) { const lg = add(new THREE.BoxGeometry(.04, .2, .04), iron, x + .05, .05, -.15, g, true); lg.rotation.z = 1.2; }   // pied cassé
    else add(new THREE.BoxGeometry(.04, .42, .04), iron, x, .21, -.15, g, true);
    tube(V(x, .42, -.17), V(x, .75, -.24), .02, iron, g);
    add(new THREE.BoxGeometry(.04, .035, .3), iron, x, .4, -.04, g);
  }
  return g;
}
const jPose = (x, y, z, q) => ({ p: V(x, y, z), q });
function buildJunk() {
  // pose au repos (bassin) → pose finale dans la benne (repère de la benne : x long, y depuis le fond)
  JUNK.push({ name: "bike", obj: buildBike(), rest: jPose(JS.bike[0], MUD_TOP - .015, JS.bike[1], qE(-PI / 2 + .1, 0, 0).premultiply(qAx(YA, .4))),
    fin: jPose(0, .16, .02, qE(-PI / 2 + .05, 0, 0).premultiply(qAx(YA, .25))), sound: [["velo", 1], ["benne", .8]] });
  JUNK.push({ name: "tireA", obj: buildTire(), rest: jPose(JS.tireA[0], MUD_TOP - .02, JS.tireA[1], qE(PI / 2 + .06, 0, .05)),
    fin: jPose(.36, .3, -.12, qE(PI / 2 + .2, 0, .1)), sound: [["pneu", 1]] });
  JUNK.push({ name: "tireB", obj: buildTire(), rest: jPose(JS.tireB[0], MUD_TOP + .05, JS.tireB[1], qE(PI / 2 - .55, .3, .2)),
    fin: jPose(-.4, .34, .1, qE(PI / 2 - .45, 0, -.2)), sound: [["pneu", .9]] });
  const canC = [0xb0392e, 0x3c7a4a, 0xa8a8a8, 0xc9a227, 0x2f5f9a];
  JS.cans.forEach(([x, z], i) => JUNK.push({ name: "can" + i, obj: buildCan(canC[i]), rest: jPose(x, MUD_TOP + .02, z, qE(PI / 2, R(0, 6), 0, "YXZ")),
    fin: jPose(R(-.5, .5), .42 + R(0, .06), R(-.25, .25), qE(PI / 2, R(0, 6), 0, "YXZ")), sound: i === 0 ? [["canettes", 1]] : [] }));
  JUNK.push({ name: "crate", obj: buildCrate(), rest: jPose(JS.crate[0], MUD_TOP + .1, JS.crate[1], qE(0, .5, PI / 2 - .1)),
    fin: jPose(-.18, .52, .02, qE(0, .4, PI / 2)), sound: [["bois", 1]] });
  JUNK.push({ name: "bench", obj: buildBench(), rest: jPose(JS.bench[0], MUD_TOP - .03, JS.bench[1], qE(.12, -.35, -.28)),
    fin: jPose(.06, .5, -.05, qE(.25, .3, .35)), sound: [["bois", .9], ["benne", .7]] });
  JUNK.push({ name: "vane", obj: vane, rest: null, fin: jPose(.55, .32, -.08, qAx(YA, -PI / 2).multiply(qE(1.37, 0, 0))), sound: [["benne", .75], ["toc", .6]] });   // couchée le long de la benne
  const L0 = [6.5, 6.6, 6.7, 6.78, 6.82, 6.86, 6.9, 6.94, 6.98, 7.04, 7.1];      // vélo, pneus, canettes ×5, cageot, banc, girouette
  JUNK.forEach((J, i) => {
    J.t0 = L0[i]; J.dur = J.name.startsWith("can") ? .34 : .4; J.t1 = J.t0 + J.dur;
    J.axis = V(R(-1, 1), R(-1, 1), R(-1, 1)).normalize(); J.h = J.name === "bench" || J.name === "bike" ? 1.0 : .8;
    if (J.rest) { J.obj.position.copy(J.rest.p); J.obj.quaternion.copy(J.rest.q); }
  });
}
// repère de la benne à l'instant t
const _sk = { p: V(0, 0, 0), q: new THREE.Quaternion() }, _skm = new THREE.Matrix4();
function skipPose(t, o) {
  o.p.copy(SKIP_P); o.q.setFromAxisAngle(YA, SKIP_RY);
  const a = lin(GONE, GONE + .26, t);
  if (a > 0) { o.p.x -= 4.3 * eIn(a); const b = Math.max(0, t - (GONE + .24)); o.p.y -= 26 * b * b; o.q.premultiply(_q3.setFromAxisAngle(ZA, 2.2 * Math.min(1, b * 3))); }
  return o;
}
function updJunk(t) {
  skipPose(t, _sk); _skm.compose(_sk.p, _sk.q, _one);
  for (const J of JUNK) {
    if (J.name === "vane" && t < J.t0) { vanePose(t, J.obj.position, J.obj.quaternion); J.obj.visible = true; continue; }
    if (t < J.t0) { J.obj.position.copy(J.rest.p); J.obj.quaternion.copy(J.rest.q); J.obj.visible = true; continue; }
    // pose finale (dans la benne, suit la benne)
    _m.compose(J.fin.p, J.fin.q, _one).premultiply(_skm); _m.decompose(_p, _q, _s);
    if (t < J.t1) {
      const u = (t - J.t0) / J.dur;
      if (J.name === "vane") vanePose(J.t0, _v2, _q2); else { _v2.copy(J.rest.p); _q2.copy(J.rest.q); }
      J.obj.position.lerpVectors(_v2, _p, u); J.obj.position.y += J.h * 4 * u * (1 - u) + (_p.y - _v2.y) * 0;
      J.obj.quaternion.copy(_q2).slerp(_q, eInOut(u)).premultiply(_q3.setFromAxisAngle(J.axis, TAU * eInOut(u)));
    } else {
      J.obj.position.copy(_p); J.obj.quaternion.copy(_q);
      const b = t - J.t1; if (b < .14) J.obj.position.y += .05 * bump(0, .14, b);
    }
    J.obj.visible = true;
  }
}

// ===========================================================================================================
// BENNE BLEUE (cuve évasée, renforts, rebord, patins, anneaux, chevrons) et BROUETTE JAUNE + PELLE
function stripeTex() {
  const c = document.createElement("canvas"); c.width = 128; c.height = 32; const g = c.getContext("2d");
  g.fillStyle = "#e8b828"; g.fillRect(0, 0, 128, 32); g.fillStyle = "#1b1b1b";
  for (let x = -32; x < 160; x += 24) { g.beginPath(); g.moveTo(x, 32); g.lineTo(x + 12, 32); g.lineTo(x + 28, 0); g.lineTo(x + 16, 0); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function buildSkip() {
  skip = new THREE.Group(); root.add(skip);
  const blue = M(COL.skip, { roughness: .55, metalness: .25, side: THREE.DoubleSide }), dk = M(0x2a4c64, { roughness: .5, metalness: .3 }), rust = M(0x7a4a2e, { roughness: .9 });
  const L0 = 1.3, W0 = .8, L1 = 1.58, W1 = .96, H = .66, Y0 = .07;
  add(tubGeo(L0, W0, L1, W1, H), blue, 0, Y0, 0, skip, true);
  // rebord
  for (const s of [-1, 1]) { add(new THREE.BoxGeometry(L1 + .06, .05, .05), dk, 0, Y0 + H, s * W1 / 2, skip, true); add(new THREE.BoxGeometry(.05, .05, W1 + .06), dk, s * L1 / 2, Y0 + H, 0, skip, true); }
  // renforts verticaux sur les longs côtés (suivent l'évasement)
  for (const s of [-1, 1]) for (const x of [-.42, 0, .42]) {
    const a = V(x * (L0 / L0), Y0 + .02, s * (W0 / 2 + .02)), b = V(x * L1 / L0, Y0 + H - .03, s * (W1 / 2 + .02)); tube(a, b, .025, dk, skip, 4);
  }
  for (const s of [-1, 1]) { add(new THREE.BoxGeometry(L0 * .9, .06, .08), dk, 0, .03, s * .28, skip, true); add(new THREE.TorusGeometry(.06, .015, 4, 8), dk, s * (L1 / 2 + .05), Y0 + H - .08, 0, skip).rotation.y = PI / 2; }
  // chevrons sur les bouts, taches de rouille
  const st = M(0xffffff, { map: stripeTex(), roughness: .6 });
  for (const s of [-1, 1]) {
    const q = add(new THREE.PlaneGeometry(.7, .13), st, s * ((L0 + L1) / 4 + .012), Y0 + H * .72, 0, skip);
    q.rotation.set(0, s * PI / 2, 0); q.rotateX(-s * Math.atan((L1 - L0) / 2 / H) * 0 - Math.atan((L1 - L0) / 2 / H)); q.castShadow = false;
  }
  for (let i = 0; i < 7; i++) { const s = i % 2 ? 1 : -1, x = R(-.55, .55), y = R(.15, .6), r = add(new THREE.CircleGeometry(R(.03, .07), 6), rust, x * (1 + (y / H) * .2), Y0 + y, s * (W0 / 2 + (W1 - W0) / 2 * y / H + .008), skip); r.rotation.y = s > 0 ? 0 : PI; r.rotation.x = -s * .12; }
  // tas de boue (vidé par la brouette à 6.46)
  skipMound = add(jit(new THREE.IcosahedronGeometry(1, 1), .12), M(0x4a3a2a, { roughness: .6 }), 0, Y0 + .06, 0, skip); skipMound.scale.set(.55, .14, .34); skipMound.visible = false;
}
function updSkip(t) {
  skipPose(t, _sk); skip.position.copy(_sk.p); skip.quaternion.copy(_sk.q);
  skipMound.visible = t >= WBT.plop;
}
function buildWheelbarrow() {
  wb = new THREE.Group(); root.add(wb);
  const yel = M(COL.tool, { roughness: .5, metalness: .2, side: THREE.DoubleSide }), fr = M(0x2e3a33, { roughness: .55, metalness: .4 }), rub = M(0x242424, { roughness: .9 }), wood = M(COL.wood, { roughness: .8 });
  const tray = add(tubGeo(.5, .36, .84, .6, .26), yel, .02, .3, 0, wb, true); tray.rotation.z = -.06;
  add(new THREE.TorusGeometry(.16, .05, 6, 12), rub, .56, .17, 0, wb, true);
  add(new THREE.CylinderGeometry(.04, .04, .14, 6), fr, .56, .17, 0, wb).rotation.x = PI / 2;
  for (const s of [-1, 1]) {
    tube(V(.56, .17, s * .06), V(.2, .3, s * .2), .016, fr, wb); tube(V(.2, .3, s * .2), V(-.78, .52, s * .27), .02, fr, wb, 5, true);
    add(new THREE.CylinderGeometry(.024, .024, .14, 6), wood, -.84, .53, s * .28, wb).rotation.z = PI / 2 - .2;
    tube(V(-.2, .32, s * .22), V(-.26, 0, s * .24), .016, fr, wb);
  }
  wbMound = add(jit(new THREE.IcosahedronGeometry(1, 1), .14), M(0x4d3c2b, { roughness: .55 }), .02, .44, 0, wb); wbMound.visible = false;
  // pelle (origine = pointe de la lame, manche le long de +y)
  shovel = new THREE.Group(); root.add(shovel);
  const steel = M(0xc4c9ce, { roughness: .3, metalness: .45, side: THREE.DoubleSide }), hy = M(COL.tool, { roughness: .45 });
  const bs = new THREE.Shape(); bs.moveTo(0, 0); bs.quadraticCurveTo(.12, .02, .125, .12); bs.lineTo(.12, .3); bs.lineTo(-.12, .3); bs.lineTo(-.125, .12); bs.quadraticCurveTo(-.12, .02, 0, 0);
  const bg = new THREE.ExtrudeGeometry(bs, { depth: .01, bevelEnabled: false, curveSegments: 4 }); bg.translate(0, 0, -.005);
  const P = bg.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, P.getZ(i) + .05 * (P.getX(i) / .125) ** 2);   // lame creuse
  bg.computeVertexNormals();
  add(bg, steel, 0, 0, 0, shovel, true);
  add(new THREE.CylinderGeometry(.03, .022, .12, 6), fr, 0, .34, .01, shovel);
  add(new THREE.CylinderGeometry(.022, .022, .82, 6), hy, 0, .8, .01, shovel, true);
  add(new THREE.TorusGeometry(.055, .013, 4, 8, PI), fr, 0, 1.22, .01, shovel);
  add(new THREE.CylinderGeometry(.015, .015, .11, 5), wood, 0, 1.22, .01, shovel).rotation.z = PI / 2;
  shovelBlob = add(jit(new THREE.IcosahedronGeometry(1, 1), .15), M(0x4d3c2b, { roughness: .5 }), 0, .14, .06, shovel); shovelBlob.scale.set(.12, .08, .1);
  dropBlob = add(jit(new THREE.IcosahedronGeometry(1, 1), .15), M(0x4d3c2b, { roughness: .5 }), 0, 0, 0); dropBlob.visible = false;
}
const _wp = V(0, 0, 0), _wq = new THREE.Quaternion();
const WB_OVER = SKIP_P.clone().add(V(0, 1.1, 0)), WB_OVER_RY = SKIP_RY - PI / 2;
function wbPose(t, oP, oQ, sc) {
  sc.set(1, 1, 1);
  if (t < WBT.lift) { oP.copy(WB0); oQ.setFromAxisAngle(YA, WB_RY); if (t > WBT.lift - .08) { const a = lin(WBT.lift - .08, WBT.lift, t); sc.set(1 + .05 * a, 1 - .1 * a, 1 + .05 * a); } return; }
  if (t < WBT.over) { const u = eInOut(lin(WBT.lift, WBT.over, t)); oP.lerpVectors(WB0, WB_OVER, u); oP.y += .7 * Math.sin(PI * u); oP.z += 1.1 * Math.sin(PI * u); oQ.setFromAxisAngle(YA, lerp(WB_RY, WB_OVER_RY, u)); return; }   // arc devant les colonnes
  if (t < WBT.tip) { const u = lin(WBT.over, WBT.tip, t); oP.copy(WB_OVER); oQ.setFromAxisAngle(YA, WB_OVER_RY).multiply(_q3.setFromAxisAngle(ZA, -1.9 * Math.sin(PI * u))); return; }
  if (t < WBT.park) { const u = eInOut(lin(WBT.tip, WBT.park, t)); oP.lerpVectors(WB_OVER, WB_PARK, u); oP.y += .4 * Math.sin(PI * u); oQ.setFromAxisAngle(YA, lerp(WB_OVER_RY, WB_PARK_RY, u)); return; }
  oP.copy(WB_PARK); oQ.setFromAxisAngle(YA, WB_PARK_RY);
  const b = t - WBT.park; if (b < .15) oP.y += .04 * bump(0, .15, b);
  const a = lin(GONE + .05, GONE + .3, t);
  if (a > 0) { oP.x -= 3.4 * eIn(a); const c = Math.max(0, t - (GONE + .28)); oP.y -= 26 * c * c; oQ.premultiply(_q3.setFromAxisAngle(ZA, 2.5 * Math.min(1, c * 3))); }
}
const _ws = V(1, 1, 1);
function updWb(t) {
  wbPose(t, wb.position, wb.quaternion, _ws); wb.scale.copy(_ws);
  // tas dans la brouette : grandit à chaque pelletée, part dans la benne à 6.36
  let n = 0; for (const C_ of CYC) if (t >= C_.tc + .39) n++;
  wbMound.visible = n > 0 && t < WBT.over + .06;
  if (wbMound.visible) { const k = n / 6; wbMound.scale.set(.17 + .16 * k, .04 + .09 * k, .13 + .12 * k); wbMound.position.y = .36 + .07 * k; }
  // le tas tombe de la brouette dans la benne
  const pa = lin(WBT.over + .06, WBT.plop, t);
  if (pa > 0 && pa < 1) {
    dropBlob.visible = true; wb.updateMatrixWorld(); _v.set(.15, .45, 0).applyMatrix4(wb.matrixWorld);
    _v2.copy(SKIP_P).add(V(0, .3, 0)); dropBlob.position.lerpVectors(_v, _v2, eIn(pa)); dropBlob.scale.set(.3, .17, .24); dropBlob.rotation.set(pa * 3, 0, pa * 2);
  } else dropBlob.visible = false;
}
// pelle : repos contre la brouette, 6 cycles (au-dessus → plonge → lève chargée → au-dessus de la brouette → retourne)
const _sp = V(0, 0, 0), _sq = new THREE.Quaternion(), _sp2 = V(0, 0, 0), _sq2 = new THREE.Quaternion();
const _wbM = new THREE.Matrix4().compose(WB0, qAx(YA, WB_RY), _one);
const SH_REST = { p: V(-.05, .02, .42).applyMatrix4(_wbM), d: V(.12, 1, -.5).normalize().applyQuaternion(qAx(YA, WB_RY)) };
const TRAY = V(.05, .5, 0).applyMatrix4(_wbM);
function shovelKey(name, C_, oP, oQ) {
  const s = C_ ? C_.spot : null;
  if (name === "rest") { oP.copy(SH_REST.p); qAim(SH_REST.d, ZA, oQ); return; }
  if (name === "above") { oP.copy(s).add(_v.set(.02, .42, .2)); qAim(_v2.set(.18, .85, .5), _v.set(0, -.3, 1), oQ); return; }
  if (name === "in") { oP.copy(s).add(_v.set(-.02, -.03, -.03)); qAim(_v2.set(.18, .85, .5), _v.set(0, -.3, 1), oQ); return; }
  if (name === "scoop") { oP.copy(s).add(_v.set(0, .22, .05)); qAim(_v2.set(.12, .42, .9), _v.set(0, 1, -.3), oQ); return; }
  if (name === "over") { oP.copy(TRAY).add(_v.set(.25, .5, .3)); qAim(_v2.set(.35, .5, .8), _v.set(0, 1, -.3), oQ); return; }
  if (name === "dump") { oP.copy(TRAY).add(_v.set(.12, .55, .22)); qAim(_v2.set(.3, .55, .8), _v.set(.2, -1, .3), oQ); return; }
}
function shovelPose(t, oP, oQ) {                        // renvoie [visible, chargée, échelle]
  if (t < 3.42) { shovelKey("rest", null, oP, oQ); return [true, false, 1]; }
  const last = CYC[CYC.length - 1];
  if (t >= last.tc + .41) {
    const a = lin(last.tc + .41, last.tc + .58, t); if (a >= 1) return [false, false, 0];
    shovelKey("dump", last, oP, oQ); oP.y += 1.2 * eIn(a); oQ.premultiply(_q3.setFromAxisAngle(YA, 4 * a)); return [true, false, Math.max(.001, 1 - eIn(a))];
  }
  let i = CYC.length - 1; while (i > 0 && t < CYC[i].tc) i--;
  const C_ = CYC[i], a = t - C_.tc;
  const seg = (k0, k1, u, Cp, lift) => { shovelKey(k0, Cp, _sp, _sq); shovelKey(k1, C_, _sp2, _sq2); oP.lerpVectors(_sp, _sp2, u); oP.y += lift * Math.sin(PI * u); oQ.copy(_sq).slerp(_sq2, u); };
  if (i === 0 && t < C_.tc + .1) { seg("rest", "above", eInOut(lin(3.42, C_.tc + .1, t)), null, .3); return [true, false, 1]; }
  if (a < .1) { seg("dump", "above", eInOut(a / .1), CYC[i - 1], .25); return [true, false, 1]; }
  if (a < .16) { seg("above", "in", eIn((a - .1) / .06), C_, 0); return [true, false, 1]; }
  if (a < .23) { seg("in", "scoop", eOut((a - .16) / .07), C_, 0); return [true, a > .2, 1]; }
  if (a < .34) { seg("scoop", "over", eInOut((a - .23) / .11), C_, .35); return [true, true, 1]; }
  seg("over", "dump", eOut(Math.min(1, (a - .34) / .05)), C_, 0); return [true, a < .37, 1];
}
function updShovel(t) {
  const [vis, loaded, sc] = shovelPose(t, shovel.position, shovel.quaternion);
  shovel.visible = vis && t < 6.3; shovel.scale.setScalar((sc || .001) * 1.35);
  shovelBlob.visible = loaded;
}

// ===========================================================================================================
// HAUTE PRESSION : calques sales (texture de crasse) coupés par un plan qui suit le jet. Passe A (S3A) : face 1 en
// 3 bandes, marches, face 0. Passe B (S3B) : margelle, balayage angulaire autour du bassin de +40° à −140°.
let grimeTex, lance, beam, fan, mistMesh, dropMesh, curbA, curbB, planeB, planeH;
const STRIPS = [], HIDE_AT_CUT = [], MISTP = [], DROPS = [];
const OFFS = .02;
const pv = (thDeg, r, y) => V(K.x + r * Math.sin(thDeg * DEG), y, K.z + r * Math.cos(thDeg * DEG));
function makeGrime() {
  const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d");
  g.fillStyle = "#4e493f"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) { const v = 50 + Math.floor(hr(i, 1) * 40); g.fillStyle = `rgba(${v + 8},${v + 4},${v - 6},.35)`; g.fillRect(hr(i, 2) * 256, hr(i, 3) * 256, 3 + hr(i, 4) * 6, 2 + hr(i, 5) * 4); }
  for (let i = 0; i < 46; i++) { const x = hr(i, 6) * 256, w = 2 + hr(i, 7) * 7, h = 40 + hr(i, 8) * 150; g.fillStyle = `rgba(28,26,22,${.25 + hr(i, 9) * .35})`; g.fillRect(x, 0, w, h); }
  for (let i = 0; i < 30; i++) { const x = hr(i, 10) * 256, y = 130 + hr(i, 11) * 140, r = 8 + hr(i, 12) * 26; g.fillStyle = `rgba(${70 + hr(i, 13) * 20},${88 + hr(i, 14) * 20},${42},.55)`; g.beginPath(); g.ellipse(x, y, r, r * .6, 0, 0, TAU); g.fill(); }
  for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(170,170,140,.45)"; g.beginPath(); g.arc(hr(i, 15) * 256, hr(i, 16) * 256, 1.5 + hr(i, 17) * 3, 0, TAU); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
function faceQuad(k, y0, y1, off) {
  const thA = 45 * k - 22.5, thB = 45 * k + 22.5, rAt = y => lerp(2.05, 2.0, y / .55) + .012;
  const n = V(Math.sin(45 * k * DEG), .04, Math.cos(45 * k * DEG)).normalize();
  const a0 = pv(thA, rAt(y0), y0), b0 = pv(thB, rAt(y0), y0), a1 = pv(thA, rAt(y1), y1), b1 = pv(thB, rAt(y1), y1), e = b0.clone().sub(a0).normalize();
  for (const p of [a0, a1]) p.addScaledVector(e, -.014).addScaledVector(n, off);
  for (const p of [b0, b1]) p.addScaledVector(e, .014).addScaledVector(n, off);
  const L = a0.distanceTo(b0);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([...a0.toArray(), ...b0.toArray(), ...b1.toArray(), ...a0.toArray(), ...b1.toArray(), ...a1.toArray()], 3));
  const u0 = k * 1.3;
  g.setAttribute("uv", new THREE.Float32BufferAttribute([u0, y0 * 1.6, u0 + L * 1.6, y0 * 1.6, u0 + L * 1.6, y1 * 1.6, u0, y0 * 1.6, u0 + L * 1.6, y1 * 1.6, u0, y1 * 1.6], 2));
  g.computeVertexNormals();
  return { g, a: a0.clone().lerp(a1, .5), b: b0.clone().lerp(b1, .5), n };
}
function stepBox(k) {
  const h = STEPS.rise * (k + 1), d = STEPS.run * (STEPS.n - k), apo = KIOSK.plinthR * Math.cos(22.5 * DEG);
  const g = new THREE.BoxGeometry(STEPS.w + .024, h + .012, d + .012); g.translate(K.x, h / 2 + .004, K.z + apo + d / 2 - .02 + .004);
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1.6 + k * .3, uv.getY(i) * .5);
  const zf = K.z + apo + d - .02;
  return { g, a: V(K.x + STEPS.w / 2, h - .01, zf - .02), b: V(K.x - STEPS.w / 2, h - .01, zf - .02), n: V(0, .7, .7).normalize() };
}
function stripMat(planes) { return M(0xffffff, { map: grimeTex, roughness: 1, clippingPlanes: planes, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); }
function addStrip(q, dir, t0, t1, flip) {
  // q : { g, a, b, n } ; le jet va de a vers b (ou b vers a si flip) ; dir = sens du balayage
  const P = new THREE.Plane(dir.clone(), 0), mesh = add(q.g, stripMat([P]), 0, 0, 0); mesh.receiveShadow = true;
  const pos = q.g.attributes.position; let s0 = 1e9, s1 = -1e9;
  for (let i = 0; i < pos.count; i++) { const s = dir.x * pos.getX(i) + dir.y * pos.getY(i) + dir.z * pos.getZ(i); s0 = Math.min(s0, s); s1 = Math.max(s1, s); }
  const A = flip ? q.b : q.a, B = flip ? q.a : q.b;
  STRIPS.push({ mesh, P, dir, s0: s0 - .02, s1: s1 + .02, t0, t1, A, B, n: q.n, kind: "lin" });
}
// point de la margelle à l'angle ψ (autour du centre du bassin, 0 = +x, 90° = +z), décalé de off depuis le bord intérieur
function curbPt(psi, off) {
  const { hx, hz, rc } = RINK, ax = hx - rc, az = hz - rc, dx = Math.cos(psi), dz = Math.sin(psi);
  // rayon du contour arrondi dans la direction ψ (recherche simple)
  let lo = 0, hi = 4; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (inRink(RINK.x + dx * m, RINK.z + dz * m, -off)) lo = m; else hi = m; }
  return V(RINK.x + dx * lo, RINK.curbH, RINK.z + dz * lo);
}
const PSI0 = 40 * DEG, PSI1 = -140 * DEG;
// balayage par morceaux : rapide dans le virage hors champ (0° → −65°)
const PK_T = [WASH_B0, 9.68, 9.8, WASH_B1], PK_P = [PSI0, 0, -65 * DEG, PSI1];
function psiAt(t) {
  if (t <= PK_T[0]) return PK_P[0];
  for (let i = 0; i < 3; i++) if (t <= PK_T[i + 1]) return lerp(PK_P[i], PK_P[i + 1], lin(PK_T[i], PK_T[i + 1], t));
  return PK_P[3];
}
function tAtPsi(psi) {
  for (let i = 0; i < 3; i++) if (psi <= PK_P[i] && psi >= PK_P[i + 1]) return lerp(PK_T[i], PK_T[i + 1], (PK_P[i] - psi) / (PK_P[i] - PK_P[i + 1]));
  return CUT;
}
function killTime(x, y, z) {                              // instant où le jet passe sur (x, y, z) (ou la coupe à 9.2)
  for (const S of STRIPS) {
    const sp = S.dir.x * x + S.dir.y * y + S.dir.z * z;
    const lat = _v.set(x, y, z).sub(S.A), along = _v2.copy(S.B).sub(S.A), L = along.length(); along.normalize();
    const u = lat.dot(along), perp = lat.addScaledVector(along, -u).length();
    if (u > -.15 && u < L + .15 && perp < .45 && sp >= S.s0 - .1 && sp <= S.s1 + .1) return lerp(S.t0, S.t1, lin(S.s0, S.s1, sp));
  }
  // margelle : balayage angulaire
  const psi = Math.atan2(z - RINK.z, x - RINK.x);
  if (!inRink(x, z, -.7) || inRink(x, z, .25)) return CUT;
  if (psi <= PSI0 && psi >= PSI1) return tAtPsi(psi);
  return CUT;
}
function buildWash() {
  grimeTex = makeGrime();
  const e1 = pv(67.5, 2, 0).sub(pv(22.5, 2, 0)).normalize(), e0 = V(1, 0, 0);
  addStrip(faceQuad(1, .37, .565, OFFS), e1.clone().negate(), 7.64, 7.86, true);
  addStrip(faceQuad(1, .18, .37, OFFS), e1.clone(), 7.88, 8.1, false);
  addStrip(faceQuad(1, -.01, .18, OFFS), e1.clone().negate(), 8.12, 8.34, true);
  addStrip(stepBox(2), V(-1, 0, 0), 8.38, 8.54, false);
  addStrip(stepBox(1), V(1, 0, 0), 8.56, 8.72, true);
  addStrip(stepBox(0), V(-1, 0, 0), 8.74, 8.9, false);
  addStrip(faceQuad(0, -.01, .565, OFFS), e0, 8.93, 9.17, false);
  // les autres faces : calque sale jusqu'à la coupe de 9.2 (jamais filmées pendant le lavage)
  for (const k of [2, 3, 4, 5, 6, 7]) { const q = faceQuad(k, -.01, .565, OFFS); HIDE_AT_CUT.push(add(q.g, stripMat([]), 0, 0, 0)); }
  // margelle : coque sale un peu plus grande que la margelle ; A = arc filmé (balayé), B = le reste (coupe)
  const outer = new THREE.Shape(rinkOutline(64, RINK.curbW + .012).map(p => new THREE.Vector2(p.x, -p.y)));
  outer.holes.push(new THREE.Path(rinkOutline(64, -.012).map(p => new THREE.Vector2(p.x, -p.y)).reverse()));
  const cg = new THREE.ExtrudeGeometry(outer, { depth: RINK.curbH + .006, bevelEnabled: false, curveSegments: 4 }); cg.rotateX(-PI / 2);
  const uv = cg.attributes.uv, cp = cg.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (cp.getX(i) + cp.getZ(i)) * 1.2, cp.getY(i) * 1.6 + cp.getZ(i) * .4);
  // demi-plan H : angles dans (−140°, 40°) ; normale n = (u.z, 0, −u.x) avec u = direction 40°
  const u40 = V(Math.cos(PSI0), 0, Math.sin(PSI0)), nH = V(-u40.z, 0, u40.x);       // garde les angles < 40° (sens horaire)
  planeH = new THREE.Plane(nH.clone().negate(), nH.dot(V(RINK.x, 0, RINK.z)));         // visible : sin(φ − 40°) ≤ 0
  planeB = new THREE.Plane(V(1, 0, 0), 0);
  curbA = add(cg, stripMat([planeH, planeB]), 0, 0, 0); curbA.receiveShadow = true;
  curbB = add(cg, stripMat([new THREE.Plane(nH.clone(), -nH.dot(V(RINK.x, 0, RINK.z)))]), 0, 0, 0); curbB.receiveShadow = true;
  // lance : buse, tube, pistolet jaune, poignée
  lance = new THREE.Group(); root.add(lance);
  const blk = M(0x1e1e1e, { roughness: .5 }), steel = M(0xb8bcc0, { roughness: .3, metalness: .6 }), yel = M(COL.tool, { roughness: .45, metalness: .1 });
  add(new THREE.CylinderGeometry(.016, .02, .07, 6), blk, .035, 0, 0, lance).rotation.z = PI / 2;
  add(new THREE.CylinderGeometry(.009, .009, .62, 5), steel, .38, 0, 0, lance).rotation.z = PI / 2;
  add(new THREE.BoxGeometry(.2, .075, .055), yel, .76, 0, 0, lance);
  const gr = add(new THREE.BoxGeometry(.05, .14, .045), blk, .82, -.09, 0, lance); gr.rotation.z = -.35;
  add(new THREE.BoxGeometry(.012, .05, .02), blk, .76, -.06, 0, lance).rotation.z = .3;
  tube(V(.86, 0, 0), V(1.05, -.25, .05), .022, blk, lance);
  const wm = new THREE.MeshBasicMaterial({ color: 0xf4fbff, transparent: true, opacity: .85, depthWrite: false });
  const bg = new THREE.CylinderGeometry(.011, .034, 1, 6, 1, true); bg.translate(0, .5, 0);
  beam = add(bg, wm, 0, 0, 0); beam.renderOrder = 2;
  const fg = new THREE.ConeGeometry(.2, .1, 14, 1, true); fan = add(fg, new THREE.MeshBasicMaterial({ color: 0xffffff, map: softTex(), transparent: true, opacity: .45, side: THREE.DoubleSide, depthWrite: false }), 0, 0, 0); fan.renderOrder = 2;
  mistMesh = inst(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: softTex(), color: 0xe9f0f4, transparent: true, opacity: .24, depthWrite: false }), 18);
  mistMesh.renderOrder = 2;
  for (let j = 0; j < 18; j++) MISTP.push({ per: R(.45, .7), ph: R(0, 1), d: V(R(-1, 1), R(-.2, 1), R(-1, 1)), s: R(.2, .42) });
  dropMesh = inst(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0xf2faff }), 56); dropMesh.renderOrder = 2;
  for (let j = 0; j < 56; j++) DROPS.push({ per: R(.28, .42), ph: R(0, 1), v: V(R(-1, 1), R(.4, 1.4), R(-1, 1)), out: R(.8, 2.2), s: R(.007, .015) });
}
// cible du jet à l'instant t (point, normale de surface) ; null si le jet est coupé
const _jt = V(0, 0, 0), _jn = V(0, 0, 0);
function jetAt(t) {
  for (const S of STRIPS) if (t >= S.t0 && t < S.t1) { const u = lin(S.t0, S.t1, t); _jt.lerpVectors(S.A, S.B, u); _jn.copy(S.n); return true; }
  if (t >= WASH_B0 && t < WASH_B1) { const psi = psiAt(t); _jt.copy(curbPt(psi, .12)); _jt.y = RINK.curbH; _jn.set(-Math.cos(psi), 1.0, -Math.sin(psi)).normalize(); return true; }   // lance côté bassin
  return false;
}
const _ln = V(0, 0, 0), _lt = V(0, 0, 0), _lnr = V(0, 0, 0), _lsd = V(0, 0, 0);
function lancePose(t) {                                   // position de la buse ; interpole entre deux bandes
  if (jetAt(t)) { _lt.copy(_jt); _lnr.copy(_jn); }
  else {
    let prev = null, next = null;
    const segs = [...STRIPS.map(S => [S.t0, S.t1]), [WASH_B0, WASH_B1]];
    for (const [a, b] of segs) { if (b <= t && (!prev || b > prev)) prev = b; if (a > t && (!next || a < next)) next = a; }
    if (prev == null) prev = next; if (next == null) next = prev;
    jetAt(prev - 1e-4); _lt.copy(_jt); _lnr.copy(_jn); jetAt(next + 1e-4);
    const u = next > prev ? eInOut(lin(prev, next, t)) : 0; _lt.lerp(_jt, u); _lnr.lerp(_jn, u).normalize();
  }
  // la lance arrive de la gauche de l'écran (sinon elle pointe vers la caméra et disparaît)
  // (côté opposé à la position de la cible dans l'image : la lance traverse toujours le cadre)
  const cp = camPos(t), cg = camTgt(t); _lsd.set(cp.x - _lt.x, 0, cp.z - _lt.z).normalize(); _lsd.set(-_lsd.z, 0, _lsd.x);   // gauche de l'écran
  const off = -(_lt.x - cg.x) * _lsd.x - (_lt.z - cg.z) * _lsd.z;                                                        // > 0 : cible à droite
  _ln.copy(_lt).addScaledVector(_lnr, .4).addScaledVector(_lsd, .34 * Math.tanh(off / .35)).add(_v.set(0, .2, 0));
  return _ln;
}
function updWash(t) {
  const washOn = t >= WASH_A - .08 && t < WASH_B1 + .12;
  for (const S of STRIPS) { S.mesh.visible = t < S.t1; if (S.mesh.visible) S.P.constant = -lerp(S.s0, S.s1, lin(S.t0, S.t1, t)); }
  for (const m of HIDE_AT_CUT) m.visible = t < CUT;
  curbB.visible = t < CUT; curbA.visible = t < WASH_B1;
  if (curbA.visible) { const psi = psiAt(t), u = V(Math.cos(psi), 0, Math.sin(psi)), n = V(-u.z, 0, u.x); planeB.normal.copy(n).negate(); planeB.constant = n.dot(V(RINK.x, 0, RINK.z)); }
  lance.visible = beam.visible = fan.visible = mistMesh.visible = dropMesh.visible = washOn;
  if (!washOn) return;
  const nz = lancePose(t).clone(), tgt = _lt.clone();
  let sc = 1; if (t < WASH_A) sc = Math.max(.001, backOut(lin(WASH_A - .08, WASH_A, t))); if (t > WASH_B1) sc = Math.max(.001, 1 - eIn(lin(WASH_B1, WASH_B1 + .12, t)));
  if (t > 9.17 && t < WASH_B0) sc = Math.max(.001, Math.abs(lin(9.17, WASH_B0, t) * 2 - 1));
  lance.position.copy(nz); qAimX(_v.copy(nz).sub(tgt), lance.quaternion); lance.scale.setScalar(sc * 1.15);
  const on = jetAt(t);
  beam.visible = fan.visible = on;
  if (on) {
    const dvec = _v.copy(_jt).sub(nz), L = dvec.length();
    beam.position.copy(nz); beam.quaternion.setFromUnitVectors(UP, dvec.normalize()); beam.scale.set(1 + .2 * hr(t * 30), L, 1 + .2 * hr(t * 31));
    fan.position.copy(_jt).addScaledVector(dvec, -.05); fan.quaternion.setFromUnitVectors(UP, dvec); const fs = .9 + .35 * hr(t * 29, 2); fan.scale.set(fs, 1, fs);
  }
  // brume et gouttelettes émises le long de la trajectoire du jet (âge → point d'émission)
  const cp = camPos(t); let c = 0;
  for (const P of MISTP) {
    const age = ((t / P.per + P.ph) % 1) * P.per, te = t - age; if (!jetAt(te)) continue;
    const a = age / P.per;
    D.position.copy(_jt).addScaledVector(_jn, .08 + .3 * a).addScaledVector(P.d, .22 * a); D.position.y += .15 * a; D.lookAt(cp);
    D.scale.setScalar(P.s * (.5 + 1.3 * a) * (1 - a * a) + 1e-4); D.updateMatrix(); mistMesh.setMatrixAt(c++, D.matrix);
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
// MAUVAISES HERBES : touffes (brins coniques, rosettes de feuilles, quelques têtes de pissenlit) au pied du socle,
// entre les marches, au pied de la margelle et dans la boue. Soufflées par le jet (ou avec leur zone de boue).
let bladeMesh, rosMesh, puffMesh;
const BLADES = [], ROS = [], PUFFS = [];
const WEEDC = [0x7d8a3c, 0x8f9446, 0xa39a55, 0x6b7a34, 0xb0a060, 0x5f7030];
function addTuft(x, y, z, size, kill, g, puff) {
  const id = BLADES.length + ROS.length * 7.3;
  const nb = 6 + Math.floor(hr(x * 7, z * 5) * 5);
  for (let i = 0; i < nb; i++) BLADES.push({ x: x + R(-.05, .05) * size, y, z: z + R(-.05, .05) * size, h: R(.11, .3) * size, rx: R(-.5, .5), rz: R(-.5, .5), kill, g, ph: R(0, 6), c: WEEDC[i % WEEDC.length] });
  const nr = Math.floor(R(1, 4));
  for (let i = 0; i < nr; i++) ROS.push({ x, y: y + .015, z, s: R(.12, .2) * size, ry: i * 2.1 + R(0, 1), tilt: R(.15, .45), kill, g });
  if (puff) PUFFS.push({ x: x + .03, y, z: z + .02, h: R(.28, .4) * size, kill, g });
}
function buildWeeds() {
  // pied du socle (face 1, 0, côtés, arrière) — pas devant la face 7 (la benne)
  for (const th of [30, 41, 52, 61, -19, 19, 80, 98, 125, 150, 178, -105, -135, -160]) {
    const x = K.x + 2.11 * Math.sin(th * DEG), z = K.z + 2.11 * Math.cos(th * DEG); addTuft(x, .01, z, 1.1, killTime(x, .08, z), null, th === 41 || th === 98);
  }
  // marches : joints au fond des marches et sur les côtés
  const apo = KIOSK.plinthR * Math.cos(22.5 * DEG);
  for (let k = 0; k < 3; k++) for (const x of [-.42, .36]) { const y = STEPS.rise * (k + 1), z = K.z + apo + STEPS.run * (2 - k) + .03; addTuft(x + R(-.05, .05), y, z, .8, killTime(x, y, z), null, k === 0 && x > 0); }
  for (const s of [-1, 1]) { const x = s * (STEPS.w / 2 + .05), z = K.z + apo + .4; addTuft(x, .01, z, 1, killTime(x, .05, z), null, false); }
  // pied de la margelle et fissures du dessus
  for (const a of [30, 8, -18, -45, -70, -98, -122, 70, 110, 150, 180]) { const p = curbPt(a * DEG, RINK.curbW + .05); addTuft(p.x, .01, p.z, 1, killTime(p.x, .05, p.z), null, a === -45); }
  for (const a of [-30, -88, -120]) { const p = curbPt(a * DEG, .12); addTuft(p.x, RINK.curbH, p.z, .7, killTime(p.x, .3, p.z), null, false); }
  // dans la boue
  let n = 0; for (const P of PLATES) { if (n >= 5) break; if (hr(P.cx * 3, P.cz * 7) < .9) continue; if (JUNK_AVOID.some(([x, z, r]) => Math.hypot(P.cx - x, P.cz - z) < r + .1)) continue; addTuft(P.cx, P.top, P.cz, .9, 99, P.g, false); n++; }
  const bg = new THREE.ConeGeometry(.014, 1, 4); bg.translate(0, .5, 0);
  bladeMesh = inst(bg, M(0xffffff, { roughness: .9 }), BLADES.length + 1);
  bladeMesh.count = BLADES.length; BLADES.forEach((B, i) => bladeMesh.setColorAt(i, C(B.c).offsetHSL(0, 0, R(-.05, .04)))); bladeMesh.instanceColor.needsUpdate = true;
  const rg = leafGeo(); rg.translate(.5, 0, 0);
  rosMesh = inst(rg, M(0x4f6b35, { side: THREE.DoubleSide, roughness: .8 }), ROS.length + 1); rosMesh.count = ROS.length;
  const pg = new THREE.IcosahedronGeometry(1, 1);
  puffMesh = inst(pg, M(0xf4f2ea, { roughness: 1 }), PUFFS.length * 2 + 1); puffMesh.count = PUFFS.length * 2;
}
function weedK(W, t, o) {                                 // 0 en place → 1 parti ; o = décalage (souffle)
  o.set(0, 0, 0);
  if (W.g != null) { const k = gatherK(W.g, W.x, W.z, t, _v2); if (k > 0) o.copy(_v2).sub(_v.set(W.x, W.y, W.z)).multiplyScalar(k); return k; }
  if (t < W.kill) return 0;
  const a = clamp((t - W.kill) / .3); o.set((hr(W.x, 1) - .5) * .8 * a, .6 * a, .5 * a); return a;
}
function updWeeds(t) {
  const on = t < CUT + .4;
  bladeMesh.visible = rosMesh.visible = puffMesh.visible = on;
  if (!on) return;
  const wind = .1 * Math.sin(2.1 * t);
  BLADES.forEach((B, i) => {
    const k = weedK(B, t, _p); if (k >= 1) { bladeMesh.setMatrixAt(i, ZERO); return; }
    D.position.set(B.x + _p.x, B.y + _p.y, B.z + _p.z); D.rotation.set(B.rx + k * 2, B.ph, B.rz + wind * Math.sin(B.ph + t)); D.scale.set(1 - k, B.h * (1 - k) + 1e-4, 1 - k);
    D.updateMatrix(); bladeMesh.setMatrixAt(i, D.matrix);
  });
  ROS.forEach((W, i) => {
    const k = weedK(W, t, _p); if (k >= 1) { rosMesh.setMatrixAt(i, ZERO); return; }
    D.position.set(W.x + _p.x, W.y + _p.y, W.z + _p.z); D.rotation.set(0, W.ry, 0); D.rotateZ(W.tilt + k * 3); D.scale.setScalar(W.s * (1 - k) + 1e-4);
    D.updateMatrix(); rosMesh.setMatrixAt(i, D.matrix);
  });
  PUFFS.forEach((W, i) => {
    const k = weedK(W, t, _p);
    if (k >= 1) { puffMesh.setMatrixAt(2 * i, ZERO); puffMesh.setMatrixAt(2 * i + 1, ZERO); return; }
    D.position.set(W.x + _p.x, W.y + W.h * (1 - k) + _p.y, W.z + _p.z); D.rotation.set(0, 0, 0); D.scale.setScalar(.045 * (1 - k) + 1e-4); D.updateMatrix(); puffMesh.setMatrixAt(2 * i, D.matrix);
    D.position.set(W.x + _p.x, W.y + W.h * .5 * (1 - k) + _p.y, W.z + _p.z); D.scale.set(.006, W.h * .5 * (1 - k) + 1e-4, .006); D.updateMatrix(); puffMesh.setMatrixAt(2 * i + 1, D.matrix);
  });
  bladeMesh.instanceMatrix.needsUpdate = rosMesh.instanceMatrix.needsUpdate = puffMesh.instanceMatrix.needsUpdate = true;
}

// ===========================================================================================================
// MATÉRIAUX PARTAGÉS (scene5) : socle et margelle sales → propres, fond du bassin boue → ciment clair
const C_DIRTY = C(COL.stoneDirty), C_STONE = C(COL.stone), C_CURB = C(COL.curb), C_MUD = C(COL.mud), C_DAMP = C(0x837c70), C_CEM = C(0x9c968a);
function setMats(t) {
  if (SH.plinthMat) SH.plinthMat.color.copy(t < WASH_A ? C_DIRTY : C_STONE);
  if (SH.curbMat) SH.curbMat.color.copy(t < CUT ? C_DIRTY : C_CURB);
  if (SH.basinMat) { if (t < MUD.c0 - .05) SH.basinMat.color.copy(C_MUD); else SH.basinMat.color.copy(C_DAMP).lerp(C_CEM, sm(5.4, 6.0, t)); }
}

// ===========================================================================================================
// SONS
function schedule() {
  ev(TV.tip, "girouette_tombe");
  ev(.5, "glisse_toit", { d: .26 });
  ev(TV.hit, "clang");
  [...new Set(FSTART)].forEach((f, j) => ev(ROOF.f0 + f + .1, "ardoises", { d: .6, v: j < 3 ? 1 : .6 }));
  // quelques ardoises qui éclatent (facettes filmées), au moins .12 s d'écart
  const hits = PIECES.filter(P => P.kind === "slate" && !P.knocked && [0, 1, 7].includes(P.facet.k)).map(P => P.te + P.tl).sort((a, b) => a - b);
  let last = 0, n = 0; for (const h of hits) if (h - last > .16 && h < 3.4 && n < 9) { ev(h, "ardoise_casse", { v: .8 + .2 * hr(h) }); last = h; n++; }
  let lk = -1; for (const h of PIECES.filter(P => P.knocked).map(P => P.te + P.tl).sort((a, b) => a - b)) if (h - lk > .1) { ev(h, "ardoise_casse", { v: .9 }); lk = h; }
  for (const C_ of CYC) { ev(C_.tc + .15, "pelle"); ev(C_.tc + .19, "boue", { v: .9 }); ev(C_.tc + .39, "brouette"); }
  ev(WBT.lift, "toc", { v: .5 }); ev(WBT.plop - .02, "boue"); ev(WBT.plop, "benne", { v: .8 }); ev(WBT.park, "toc", { v: .6 });
  for (const J of JUNK) J.sound.forEach(([s, v], i) => ev(J.t1 + .01 * i, s, { v }));
  ev(WASH_A, "karcher", { d: +(9.17 - WASH_A).toFixed(2) });
  ev(WASH_B0, "karcher", { d: +(WASH_B1 - WASH_B0).toFixed(2) });
  for (const t of [8.2, 8.95, 9.7, 10.15, 10.5]) ev(t, "goutte", { v: .7 });
  ev(GONE, "benne_part");
}

// ===========================================================================================================
export function build() {
  setSeed(5101);
  root = new THREE.Group(); scene.add(root);
  buildRoof();
  buildVane();
  // 3 ardoises arrachées par la girouette (facette 0, près de sa trajectoire) : elles partent avec elle
  const F0_ = FACETS[0];
  for (const [d, tt] of [[1.75, .56], [1.2, .62], [.62, .69]]) {
    let best = null, bd = 9; const w = lerp(.2, .02, d / 2.3);
    for (const P of PIECES) if (P.kind === "slate" && P.facet === F0_) { const dd = Math.hypot(P.p0.distanceTo(facetPt(F0_, d, w, 0)), 0); if (dd < bd && !P.knocked) { bd = dd; best = P; } }
    if (best) { best.knocked = true; best.tRel = tt; best.acc = 30; }
  }
  for (const P of PIECES) prepFall(P, P.knocked ? 1.2 : .5);
  buildMud();
  buildSplash();
  buildLeaves();
  buildJunk();
  buildSkip();
  buildWheelbarrow();
  buildWash();
  addSurfaceLeaves();
  buildWeeds();
  schedule();
}

// fonction pure de t : chaque objet est réécrit à chaque appel (images rendues dans le désordre sur 4 onglets)
export function update(t) {
  setMats(t);
  root.visible = t < END;
  if (t >= END) return;
  updRoof(t);
  updSplash(t);
  updMud(t);
  updLeaves(t);
  updJunk(t);
  updSkip(t);
  updWb(t);
  updShovel(t);
  updWash(t);
  updWeeds(t);
}
