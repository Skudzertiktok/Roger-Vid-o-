// Module m2_facade de l'épisode 3 (9.6 → 22.4 s) : la façade du phare, de la vieille coque crasseuse aux bandes rouges.
//   dès t = 0      vieille coque lisse 1.4 → 4.6 en double : SALE (badigeon crasseux, coulures noires, rouille, mousse,
//                  lichens, fissures, mottes de mousse en relief) sous le front YB, PROPRE (pierre claire appareillée) au-dessus
//   9.75 → 12.45   perceuse + brosse métallique (front YB) : éclats, poussière, 3 mottes de mousse qui sautent (+ petites touffes)
//   12.75 → 15.6   pistolet airless (front YW, gâchette relâchée 13.9 et 14.8) : coque blanche 1.4 → 7.4 (+ dessus du parapet
//                  à 7.41, sous le plancher de m3), éventail + brume ; la vieille coque est cachée à 14.3
//   15.95 → 17.53  5 anneaux de scotch posés par un rouleau qui part face caméra, file autour du fût et saute d'anneau en anneau
//   17.6 → 20.45   bombe rouge : secouée, puis 3 bandes (front YR, sauts entre bandes) ; le scotch prend un liseré rouge
//   20.68 → 22.35  arrachage : chaque anneau se décolle en ruban qui file autour de la tour, roulé en boule, et s'envole
// Registre : dépose SH.whiteMat, SH.redMat (matériaux des coques ; leurs plans de coupe sont neutralisés hors des fenêtres
// de peinture, donc réutilisables ailleurs), SH.oldShell (groupe : 2 copies de la vieille coque + rebord sombre à 4.6 qui
// ferme le jour sous les pierres de couronne de m1). Lit SH.SHOTS (angle et orientation caméra).
// Couches (décalages DR) : vieille coque 0 | mottes de mousse .012 | blanc .03 | rouge .045 | lèvre .052 | scotch .06
import { THREE, scene, M, mk, box, cyl, jit, ev, instanced, clamp, lerp, sm, lin, eOut, eIn, eInOut, backOut, hr, R, setSeed, V, C } from "../core.js";
import { rAt, APO, TILT, DR, towerShellGeo, DEG, DOOR, RED_BANDS, TAPE_Y, YB, YW, YR, COL, SH, skinMat, cutPlane, setCut, softTex } from "./layout.js";

const TAU = Math.PI * 2, GRAV = 9.8, FAC = Math.PI / 6;

// ---------------------------------------------------------------- horaires du module
const BR0 = 9.75, BR1 = 12.45, BR_HZ = 1.1, BR_AMP = 23 * DEG;   // balayage resserré : le fût remplit la largeur du cadre S3          // brosse
const MOSS_T = [10.4, 11.1, 11.8];                                      // 3 grosses mottes
const GUN0 = 12.75, GUN1 = 15.6, GUN_HZ = 1.0, GUN_AMP = 28 * DEG;      // pistolet airless
const GUN_OFF = [[13.9, 14.1], [14.8, 15.0]];                           // gâchette relâchée
const TAPE_T = [0, 1, 2, 3, 4].map(i => 15.95 + .33 * i), TAPE_D = .26; // pose des anneaux
const SHK0 = 17.6, SHK1 = 18.0;                                         // bombe secouée
const SPRAY = [[18.0, 18.75], [18.9, 19.65], [19.8, 20.45]], CAN_HZ = 1.35, CAN_AMP = 32 * DEG;
const SPRAY_RING = [18.0, 18.75, 18.9, 19.65, 19.8];                    // le liseré rouge arrive sur l'anneau i
const PEEL_T = [20.68, 20.98, 21.30, 21.65, 22.00], PEEL_D = [.42, .41, .39, .37, .34], PEEL_FLY = .4;
// avance du front d'arrachage (fraction de tour) : lent sur l'arc vu par la caméra (±75°), rapide derrière la tour
// pose : le rouleau part face caméra, file lentement sur l'arc visible, vite derrière la tour, revient lentement au centre
const layF = u => u < .36 ? u / .36 * (80 / 360) : u < .64 ? (80 + (u - .36) / .28 * 200) / 360 : (280 + (u - .64) / .36 * 80) / 360;
const peelF = u => u < .38 ? u / .38 * (75 / 360) : u < .62 ? (75 + (u - .38) / .24 * 210) / 360 : (285 + (u - .62) / .38 * 75) / 360;
const CUT = 22.4;                                                       // coupe vers S6
const OLD_HIDE = 14.3;                                                  // la couche blanche a recouvert la vieille coque

// ---------------------------------------------------------------- petites aides
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _n = new THREE.Vector3(), _tg = new THREE.Vector3();
const _q = new THREE.Quaternion(), _m4 = new THREE.Matrix4(), _s = new THREE.Vector3(), _cp = new THREE.Vector3();
const UP = V(0, 1, 0), YNEG = V(0, -1, 0);
const _bx = new THREE.Vector3(), _by = new THREE.Vector3(), _bz = new THREE.Vector3();
function quatZ(q, z) {                       // repère dont l'axe Z local = z et l'axe Y local au plus près de la verticale
  _bz.copy(z).normalize(); _bx.crossVectors(UP, _bz);
  if (_bx.lengthSq() < 1e-6) _bx.set(1, 0, 0);
  _bx.normalize(); _by.crossVectors(_bz, _bx); _m4.makeBasis(_bx, _by, _bz); return q.setFromRotationMatrix(_m4);
}
const noShadow = (o, recv = true) => { o.traverse(c => { if (c.isMesh) { c.castShadow = false; c.receiveShadow = recv; } }); return o; };
const facetOf = th => Math.round(th / FAC) * FAC;
// distance à l'axe d'un point posé sur le fût (décalage off mesuré perpendiculairement à la facette) à l'angle th, hauteur y
const wallD = (th, y, off = 0) => (rAt(y) * APO + off) / Math.cos(th - facetOf(th));
const wallPt = (out, th, y, off = 0) => { const d = wallD(th, y, off); return out.set(Math.sin(th) * d, y, Math.cos(th) * d); };
const radial = (out, th) => out.set(Math.sin(th), 0, Math.cos(th));
const tangent = (out, th) => out.set(Math.cos(th), 0, -Math.sin(th));   // vers les θ croissants = vers la droite à l'écran
const frac = x => x - Math.floor(x);

// angle de la caméra autour du phare (lu dans SH.SHOTS, sinon valeurs du contrat)
function camTh(t) {
  const S = SH.SHOTS;
  if (S) {
    const s = S.find(s => t >= s.t0 && t < s.t1) || S[S.length - 1];
    const p = s.f ? s.f(t)[0] : _cp.copy(s.a[0]).lerp(s.b[0], eInOut(clamp((t - s.t0) / (s.t1 - s.t0))));
    return Math.atan2(p.x, p.z);
  }
  if (t < 15.8) return lerp(-15, 10, lin(9.6, 15.8, t)) * DEG;
  if (t < 17.5) return Math.atan2(2.7, 15.5);
  if (t < 20.6) return Math.atan2(2.0, 6.9);
  return Math.atan2(2.6, 6.2);
}
// position et cible de la caméra (pour orienter les particules douces face à l'objectif)
const _ct = new THREE.Vector3(), _camQ = new THREE.Quaternion(), _lm = new THREE.Matrix4();
function camQuat(t) {
  const S = SH.SHOTS; if (!S) return _camQ.identity();
  const s = S.find(s => t >= s.t0 && t < s.t1) || S[S.length - 1];
  let p, g;
  if (s.f) [p, g] = s.f(t);
  else { const k = eInOut(clamp((t - s.t0) / (s.t1 - s.t0))); p = _cp.copy(s.a[0]).lerp(s.b[0], k); g = _ct.copy(s.a[1]).lerp(s.b[1], k); }
  _lm.lookAt(p, g, UP); return _camQ.setFromRotationMatrix(_lm);
}
const brushTh = t => camTh(t) + BR_AMP * Math.sin(TAU * BR_HZ * (t - BR0));
const gunTh = t => camTh(t) + GUN_AMP * Math.sin(TAU * GUN_HZ * (t - GUN0));
const canTh = t => camTh(t) + CAN_AMP * Math.sin(TAU * CAN_HZ * (t - SPRAY[0][0]));
const gunFiring = t => t >= GUN0 && t <= GUN1 && !GUN_OFF.some(([a, b]) => t > a && t < b);
const canFiring = t => SPRAY.some(([a, b]) => t >= a && t <= b);

// ---------------------------------------------------------------- textures peintes (déroulé de la vieille coque)
// X = abscisse le long du tour (m, au rayon de mi-hauteur), couture à l'arrière (θ = 165°) ; Y = profondeur sous le haut (4.6)
const CW = TAU * rAt(3.0), CH = 3.2, PPM = 300;
const X = th => frac(th / TAU + 195 / 360) * CW;
const Yv = y => 4.6 - y;
function canvasTex(draw) {
  const c = document.createElement("canvas"); c.width = Math.round(CW * PPM); c.height = Math.round(CH * PPM);
  const g = c.getContext("2d"); g.setTransform(PPM, 0, 0, PPM, 0, 0); draw(g, CW, CH);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
  tx.wrapS = THREE.RepeatWrapping; tx.offset.x = .5;           // u de la coque = (θ + 15°)/360° → couture du dessin à θ = 165°
  return tx;
}
function fillPoly(g, pts, col) { g.fillStyle = col; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); }
function blob(cx, cy, rx, ry, n = 9, j = .35) {
  const a0 = R(0, TAU), pts = [];
  for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU, k = 1 + R(-j, j); pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); }
  return pts;
}
// coulure verticale effilée, un peu ondulée, avec une goutte au bout
function streak(x, y0, len, w) {
  const a = R(-.025, .025), b = R(-.03, .03);
  return [[x - w, y0], [x + w, y0], [x + w * .7 + a, y0 + len * .35], [x + w * .45 + b, y0 + len * .75], [x + w * .5 + b, y0 + len * .97],
    [x + b, y0 + len * 1.04], [x - w * .45 + b, y0 + len * .97], [x - w * .3 + b, y0 + len * .75], [x - w * .6 + a, y0 + len * .35]];
}
const rgba = (c, a) => `rgba(${c},${a.toFixed(2)})`;
// bande collée au bas du dessin (pied du mur), bord haut irrégulier avec des « flammes » qui montent
function bandBot(len, d0, amp, step, flame) {
  const pts = [[-.01, CH + .01]];
  for (let s = -.01; s <= len + .02; s += step) pts.push([s, CH - d0 + R(-amp, amp) - (R() < flame ? R(.05, .3) : 0)]);
  pts.push([len + .02, CH + .01]); return pts;
}
// bande collée au haut du dessin (sous la couronne), bord bas irrégulier avec des langues qui descendent
function bandTop(len, d0, amp, step, flame) {
  const pts = [[-.01, -.01]];
  for (let s = -.01; s <= len + .02; s += step) pts.push([s, d0 + R(-amp, amp) + (R() < flame ? R(.05, .35) : 0)]);
  pts.push([len + .02, -.01]); return pts;
}
// appareil de pierre commun aux deux copies (10 assises de .32 m, blocs décalés)
const COURSE = .32, BLOCKS = [];
function makeBlocks() {
  for (let c = 0; c < 10; c++) {
    let x = -R(0, .55);
    while (x < CW) { const w = R(.42, .8); BLOCKS.push({ x, y: c * COURSE, w, h: COURSE, k: R(-1, 1), k2: R(-1, 1) }); x += w; }
  }
}
function drawJoints(g, col, lw) {
  g.strokeStyle = col; g.lineWidth = lw; g.beginPath();
  for (let c = 1; c < 10; c++) { g.moveTo(0, c * COURSE); g.lineTo(CW, c * COURSE); }
  for (const b of BLOCKS) { g.moveTo(b.x, b.y + .004); g.lineTo(b.x + R(-.006, .006), b.y + b.h - .004); }
  g.stroke();
}
function grain(g, n, cols) { for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.fillRect(R(0, CW), R(0, CH), R(.004, .012), R(.004, .01)); } }

const OPEN = [                                    // ouvertures (renfoncements de scene3) : les coulures partent de leur bas
  { th: 0, yb: DOOR.top, hw: .3, door: true },
  { th: 30 * DEG, yb: 2.65, hw: .18 },
  { th: -30 * DEG, yb: 3.7, hw: .18 },
];
function paintDirty(g, W, H) {
  g.fillStyle = "#7d7a66"; g.fillRect(0, 0, W, H);
  // marbrures de crasse
  for (let i = 0; i < 120; i++) {
    const c = R() < .55 ? rgba("150,145,120", R(.2, .45)) : rgba("98,95,78", R(.15, .35));
    fillPoly(g, blob(R(0, W), R(0, H), R(.12, .5), R(.08, .3), 9, .4), c);
  }
  // pierres sous la crasse : quelques blocs à peine plus clairs ou plus sombres, joints encrassés
  for (const b of BLOCKS) if (Math.abs(b.k) > .55) { g.fillStyle = b.k > 0 ? "rgba(150,145,120,.22)" : "rgba(80,78,62,.2)"; g.fillRect(b.x + .01, b.y + .01, b.w - .02, b.h - .02); }
  drawJoints(g, "rgba(56,54,44,.24)", .015);
  // restes du vieux badigeon : plaques claires écaillées
  for (let i = 0; i < 26; i++) {
    const cx = R(0, W), cy = R(.3, 2.5), rx = R(.08, .3), ry = R(.06, .2);
    for (let k = 0; k < 3; k++) fillPoly(g, blob(cx + R(-rx, rx) * .5, cy + R(-ry, ry) * .5, rx * R(.5, 1), ry * R(.5, 1), 11, .5), rgba("168,163,140", R(.22, .4)));
    for (let k = 0; k < 4; k++) fillPoly(g, blob(cx + R(-rx, rx) * .7, cy + R(-ry, ry) * .7, R(.015, .05), R(.012, .04), 7), rgba("186,181,160", R(.35, .6)));
  }
  // auréole d'humidité en pied
  const gr = g.createLinearGradient(0, H - .9, 0, H); gr.addColorStop(0, "rgba(58,60,42,0)"); gr.addColorStop(1, "rgba(58,60,42,.5)");
  g.fillStyle = gr; g.fillRect(0, H - .9, W, .9);
  // coulures noires depuis la couronne (eau qui ruisselle des pierres du haut)
  fillPoly(g, bandTop(W, .07, .035, .045, .3), rgba("46,44,38", .7));
  for (let i = 0; i < 150; i++) {
    const x = R(0, W), len = R(.1, .9) * (R() < .22 ? 2.2 : 1), w = R(.008, .04);
    fillPoly(g, streak(x, -.05, len, w), rgba("46,44,38", R(.2, .72)));
  }
  // coulures sous les appuis de fenêtre et de part et d'autre de l'arc de la porte
  for (const o of OPEN) {
    const x0 = X(o.th), y0 = Yv(o.yb);
    for (let k = 0; k < 16; k++) {
      const dx = o.door ? (R() < .5 ? -1 : 1) * R(.27, .42) : R(-o.hw, o.hw);
      const ys = o.door ? y0 + R(0, .35) : y0 - .02;
      fillPoly(g, streak(x0 + dx, ys, R(.25, 1.15), R(.01, .035)), rgba("40,38,32", R(.3, .8)));
    }
    if (!o.door) fillPoly(g, blob(x0, y0 + .06, o.hw * 1.3, .07, 10, .3), rgba("40,38,32", .55));
  }
  // rouille : vieilles pattes de fer scellées, coulures orangées
  for (const [thd, y] of [[-52, 4.25], [12, 3.55], [47, 2.2], [-18, 1.95], [-75, 2.9], [70, 4.0]]) {
    const x0 = X(thd * DEG), y0 = Yv(y);
    for (let k = 0; k < 4; k++) fillPoly(g, streak(x0 + R(-.03, .03), y0, R(.25, .65), R(.012, .028)), rgba("132,74,38", R(.45, .75)));
    fillPoly(g, blob(x0, y0, .035, .03, 8, .2), "#3a2a20"); fillPoly(g, blob(x0, y0, .018, .016, 6, .2), "#7a4424");
  }
  // fissures
  g.lineCap = "round"; g.lineJoin = "round";
  for (let i = 0; i < 9; i++) {
    let x = R(0, W), y = R(.2, 2.6); g.strokeStyle = rgba("34,32,27", R(.6, .9)); g.lineWidth = R(.008, .014);
    g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 7; k++) { x += R(-.08, .08); y += R(.04, .11); g.lineTo(x, y); } g.stroke();
  }
  // mousse : bande en pied, plaques qui grimpent, mousse sous les appuis
  fillPoly(g, bandBot(W, .3, .08, .04, .35), "#5d6b3a");
  fillPoly(g, bandBot(W, .12, .05, .05, .3), "#46512b");
  for (let i = 0; i < 70; i++) { const y = H - R(.05, .75) ** 1.4 * 1.1; fillPoly(g, blob(R(0, W), y, R(.04, .16), R(.03, .1), 9, .45), R() < .6 ? "#5d6b3a" : R() < .5 ? "#46512b" : "#7d8b47"); }
  for (let i = 0; i < 40; i++) fillPoly(g, blob(R(0, W), H - R(.05, .4), R(.02, .06), R(.015, .04), 7, .4), "#86954f");
  for (const o of OPEN) if (!o.door) {
    const x0 = X(o.th), y0 = Yv(o.yb) + .02;
    for (let k = 0; k < 8; k++) fillPoly(g, blob(x0 + R(-o.hw, o.hw), y0 + R(0, .12), R(.03, .08), R(.02, .05), 8, .4), k % 3 ? "#5d6b3a" : "#46512b");
  }
  for (let i = 0; i < 14; i++) { const x = R(0, W), y = R(.6, 2.6); for (let k = 0; k < 4; k++) fillPoly(g, blob(x + R(-.08, .08), y + R(-.05, .05), R(.03, .08), R(.02, .06), 8, .45), k % 2 ? "#5d6b3a" : "#4e5a30"); }
  // lichens (taches orangées et rosettes gris-vert)
  for (let i = 0; i < 60; i++) {
    const x = R(0, W), y = R(.3, 3.0), orange = R() < .45;
    fillPoly(g, blob(x, y, R(.02, .07), R(.018, .05), 9, .4), orange ? "#c29a3e" : "#a3ae90");
    if (R() < .5) fillPoly(g, blob(x + R(-.02, .02), y + R(-.02, .02), R(.008, .02), R(.008, .018), 7, .3), orange ? "#d8b456" : "#c2c9b0");
  }
  grain(g, 9000, ["rgba(40,38,30,.45)", "rgba(170,165,140,.4)", "rgba(70,80,45,.35)"]);
}
function paintClean(g, W, H) {
  g.fillStyle = "#b9b2a4"; g.fillRect(0, 0, W, H);
  for (const b of BLOCKS) {
    const l = Math.round(b.k * 7), w2 = Math.round(b.k2 * 4);
    g.fillStyle = `rgb(${185 + l + w2},${178 + l},${164 + l - w2})`; g.fillRect(b.x, b.y, b.w, b.h);
    for (let k = 0; k < 3; k++) fillPoly(g, blob(b.x + R(.05, b.w - .05), b.y + R(.05, b.h - .05), R(.03, .1), R(.02, .06), 8, .4), "rgba(200,194,180,.35)");
  }
  drawJoints(g, "rgba(140,132,118,.95)", .013);
  drawJoints(g, "rgba(210,205,192,.35)", .004);
  grain(g, 7000, ["rgba(120,112,100,.35)", "rgba(225,220,210,.45)"]);
}

// ---------------------------------------------------------------- état construit
let pDirty, pClean, pWhite, pRed, oldGrp, dirtyMesh, cleanMesh, ledgeMesh, whiteMesh, whiteTop, whiteMat, redMat, redMeshes = [], lipMeshes = [];
let clumps = [], clumpGeo;
let drill, wheel, flakes, flakeInfo = [], dust, dustInfo = [];
let gun, trigger, fanW, mistW, hazeW, fanR, mistR, hazeR, can;
let tape, spray, tapeInfo = [], tapeState = "", roll;
let ribbons = [];

// =================================================================================================================
export function build() {
  setSeed(302);
  makeBlocks();
  buildOldShell();
  buildMoss();
  buildDrill();
  buildFlakes();
  buildPaint();
  buildGun();
  buildMist();
  buildTape();
  buildCan();
  buildPeel();
  buildSounds();
  SH.whiteMat = whiteMat; SH.redMat = redMat; SH.oldShell = oldGrp;
}

// ---------------------------------------------------------------- vieille coque (sale / propre)
// Front de brossage : au lieu d'un plan de coupe droit, un seuil en hauteur perturbé par une texture de traces de brosse
// (arcs de la coupelle) ; les deux copies utilisent le même seuil (complémentaires, sans trou). Liseré sale côté propre.
const uFront = { value: 4.6 }, uAmp = { value: .13 };
let noiseTex = null;
function scrubNoise() {
  const c = document.createElement("canvas"), k = 70; c.width = Math.round(CW * k); c.height = Math.round(CH * k);
  const g = c.getContext("2d"); g.setTransform(k, 0, 0, k, 0, 0);
  g.fillStyle = "rgb(128,128,128)"; g.fillRect(0, 0, CW, CH); g.lineCap = "round";
  for (let i = 0; i < CW * CH * 26; i++) {
    const v = Math.round(R(40, 215)); g.strokeStyle = `rgba(${v},${v},${v},${R(.35, .75).toFixed(2)})`; g.lineWidth = R(.025, .07);
    const cx = R(-.2, CW + .2), cy = R(-.2, CH + .2), r = R(.09, .17), a0 = R(0, TAU);
    g.beginPath(); g.arc(cx, cy, r, a0, a0 + R(1.2, 3.2)); g.stroke();
  }
  const tx = new THREE.CanvasTexture(c); tx.wrapS = THREE.RepeatWrapping; return tx;
}
function frontMat(map, dirty, rough) {
  const m = M(0xffffff, { map, roughness: rough, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  m.defines = dirty ? { M2_DIRTY: "" } : {};
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uFront = uFront; sh.uniforms.uAmp = uAmp; sh.uniforms.uNoise = { value: noiseTex };
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying float vWy;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvWy = (modelMatrix * vec4(transformed, 1.0)).y;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vWy;\nuniform float uFront;\nuniform float uAmp;\nuniform sampler2D uNoise;")
      .replace("#include <map_fragment>", `#include <map_fragment>
      float m2th = uFront + (texture2D(uNoise, vMapUv).r - .5) * uAmp;
      #ifdef M2_DIRTY
        if (vWy > m2th) discard;
      #else
        if (vWy < m2th) discard;
        diffuseColor.rgb *= mix(vec3(.62, .6, .5), vec3(1.), smoothstep(0., .035, vWy - m2th));
      #endif`);
  };
  m.customProgramCacheKey = () => dirty ? "m2dirty" : "m2clean";
  return m;
}
function buildOldShell() {
  oldGrp = new THREE.Group(); scene.add(oldGrp);
  pDirty = cutPlane("y", "below"); pClean = cutPlane("y", "above");     // (gardés pour mémoire : le front est fait au shader)
  noiseTex = scrubNoise();
  const geo = towerShellGeo(TOWER_Y0, TOWER_Y1, 0, 1);
  dirtyMesh = new THREE.Mesh(geo, frontMat(canvasTex(paintDirty), true, .95));
  cleanMesh = new THREE.Mesh(geo, frontMat(canvasTex(paintClean), false, .85));
  dirtyMesh.castShadow = true; dirtyMesh.receiveShadow = true;           // l'ombre du fût (le plan de coupe n'agit pas sur l'ombre)
  cleanMesh.castShadow = false; cleanMesh.receiveShadow = true;
  // rebord du haut (y 4.6) : ferme le jour entre la coque et les pierres de la couronne de m1 (posées en retrait)
  ledgeMesh = new THREE.Mesh(flatRing(rAt(TOWER_Y1) - .3, rAt(TOWER_Y1) + .004, TOWER_Y1 - .002), M(0x4b4a3f, { roughness: 1 }));
  ledgeMesh.receiveShadow = true;
  oldGrp.add(dirtyMesh, cleanMesh, ledgeMesh);
}
// anneau plat à 12 pans aligné sur les facettes du fût (sommets à θ = -15° + 30°k), face vers le haut
function flatRing(r0, r1, y) {
  const g = new THREE.RingGeometry(r0, r1, 12, 1, -Math.PI / 12, 2 * Math.PI);
  g.rotateX(-Math.PI / 2); g.translate(0, y, 0); return g;
}
const TOWER_Y0 = 1.4, TOWER_Y1 = 4.6;

// ---------------------------------------------------------------- mottes de mousse en relief (3 grosses + petites touffes)
function buildMoss() {
  const greens = [0x5d6b3a, 0x4d5a2e, 0x6f7f40, 0x7d8c48];
  const mats = greens.map(c => M(c, { roughness: 1 }));
  const mkClump = (big) => {
    const g = new THREE.Group(); scene.add(g);
    const n = big ? 4 : 2;
    for (let k = 0; k < n; k++) {
      const s = big ? R(.045, .075) : R(.025, .045);
      const m = mk(jit(new THREE.IcosahedronGeometry(s, big ? 1 : 0), s * .25), mats[Math.floor(R(0, 4))], R(-1, 1) * s * .9, R(-1, 1) * s * .6, s * .35, g);
      m.scale.z = .6; m.castShadow = false;
    }
    if (big) for (let k = 0; k < 5; k++) { const b = mk(new THREE.ConeGeometry(.012, R(.05, .09), 4), mats[3], R(-.06, .06), R(-.02, .05), .05, g); b.rotation.set(R(-.5, .5), 0, R(-.6, .6)); b.castShadow = false; }
    return g;
  };
  const add = (th, y, tp, big, k) => {
    const g = mkClump(big); const o = { g, th, y, tp, big };
    wallPt(o.p0 = new THREE.Vector3(), th, y, .012);
    const n = radial(new THREE.Vector3(), th), tg = tangent(new THREE.Vector3(), th);
    o.q0 = quatZ(new THREE.Quaternion(), n);
    o.v = n.clone().multiplyScalar(R(.9, 1.5)).addScaledVector(tg, R(-.7, .7)).add(V(0, R(.9, 1.6), 0));
    o.spin = V(R(-1, 1), R(-1, 1), R(-1, 1)).normalize(); o.w = R(8, 14);
    // instant d'atterrissage : sur le socle (y 1.4, r < 1.62) ou sur l'herbe (y 1.05)
    const land = (yg) => (o.v.y + Math.sqrt(o.v.y * o.v.y + 2 * GRAV * (o.p0.y - yg))) / GRAV;
    o.tl = land(1.43); const px = o.p0.x + o.v.x * o.tl, pz = o.p0.z + o.v.z * o.tl;
    if (Math.hypot(px, pz) > 1.62) { o.tl = land(1.08); o.yg = 1.08; } else o.yg = 1.43;
    o.k = k; clumps.push(o);
  };
  // les 3 grosses mottes sont là où passe la brosse aux instants MOSS_T
  MOSS_T.forEach((tm, k) => add(brushTh(tm), YB(tm) - .03, tm, true, k));
  // petites touffes (dans l'arc vu par la caméra S3), arrachées au passage du front
  for (let i = 0; i < 14; i++) {
    const y = i < 8 ? R(1.47, 1.75) : R(1.8, 4.3), th = R(-80, 62) * DEG;
    if (Math.abs(th) < 22 * DEG && y < 2.6) continue;          // pas sur la porte
    add(th, y, BR0 + (4.6 - y) / 3.2 * (BR1 - BR0), false, 10 + i);
  }
}
function updMoss(t) {
  for (const o of clumps) {
    const g = o.g, a = t - o.tp;
    if (t >= OLD_HIDE || a > o.tl + .6) { g.visible = false; continue; }
    g.visible = true;
    if (a < 0) { g.position.copy(o.p0); g.quaternion.copy(o.q0); g.scale.setScalar(1); continue; }
    const ta = Math.min(a, o.tl);
    g.position.copy(o.p0).addScaledVector(o.v, ta); g.position.y -= .5 * GRAV * ta * ta;
    if (a >= o.tl) { const b = a - o.tl; g.position.y = o.yg + (b < .15 ? .04 * Math.sin(Math.PI * b / .15) : 0); }
    _q.setFromAxisAngle(o.spin, o.w * ta); g.quaternion.copy(_q).multiply(o.q0);
    g.scale.setScalar(Math.max(.001, (o.big ? 1.25 : 1) * (1 - sm(o.tl + .3, o.tl + .6, a)) * (a < .08 ? 1 + .3 * Math.sin(Math.PI * a / .08) : 1)));
  }
}

// ---------------------------------------------------------------- perceuse + brosse coupelle métallique
// repère local : origine = centre de la brosse contre le mur, +Z = de la brosse vers la perceuse, +Y = haut de la perceuse
const DRILL_S = 1.35, BR_R = .14 * DRILL_S;
function buildDrill() {
  drill = new THREE.Group(); scene.add(drill);
  wheel = new THREE.Group(); drill.add(wheel);
  const steel = M(0x9aa1a8, { metalness: .65, roughness: .35 }), bristle = M(0xd3d8dc, { metalness: .55, roughness: .45 });
  const cup = mk(new THREE.CylinderGeometry(.085, .11, .06, 12), steel, 0, 0, .06, wheel); cup.rotation.x = Math.PI / 2;
  mk(jit(new THREE.TorusGeometry(.12, .032, 5, 22), .01), bristle, 0, 0, .022, wheel);
  for (let k = 0; k < 10; k++) {                                // touffes de fils (font voir la rotation)
    const a = k / 10 * TAU, b = mk(new THREE.BoxGeometry(.05, .014, .035), k % 2 ? bristle : M(0x7c8288, { metalness: .6, roughness: .4 }), Math.cos(a) * .125, Math.sin(a) * .125, .02, wheel);
    b.rotation.z = a;
  }
  const arb = cyl(.016, .016, .07, 8, steel, 0, 0, .12, drill); arb.rotation.x = Math.PI / 2;
  const chuck = cyl(.036, .03, .085, 10, M(0x2b2d30, { metalness: .5, roughness: .4 }), 0, 0, .19, drill); chuck.rotation.x = Math.PI / 2;
  const orange = M(0xe0742c, { roughness: .5 }), dark = M(0x26272a, { roughness: .7 });
  box(.12, .13, .27, orange, 0, 0, .365, drill);
  box(.124, .1, .045, dark, 0, 0, .52, drill);
  for (let k = 0; k < 3; k++) box(.126, .012, .03, M(0x111213), 0, -.03 + k * .03, .52, drill);
  const hd = box(.07, .2, .085, dark, 0, -.16, .43, drill); hd.rotation.x = -.22;
  box(.03, .045, .03, M(0xb02a22), 0, -.085, .35, drill);
  box(.12, .065, .16, orange, 0, -.285, .46, drill);
  box(.124, .028, .164, dark, 0, -.26, .46, drill);
  drill.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
  wheel.traverse(c => { if (c.isMesh) c.castShadow = false; });
  drill.scale.setScalar(DRILL_S);
}
// pose de la brosse à l'instant t : point de contact, normale, tangente, axe de la perceuse
const BP = { c: new THREE.Vector3(), n: new THREE.Vector3(), tg: new THREE.Vector3(), z: new THREE.Vector3(), th: 0 };
function brushPose(t) {
  const th = brushTh(t), y = YB(t), d = (th - camTh(t)) / BR_AMP;
  BP.th = th; wallPt(BP.c, th, y, .005); radial(BP.n, th); tangent(BP.tg, th);
  // la perceuse sort du mur, un peu vers le haut et vers l'extérieur du balayage (on la voit de trois quarts)
  BP.z.copy(BP.n).addScaledVector(UP, .42).addScaledVector(BP.tg, Math.min(.68, .8 * clamp(d * 1.3, -1, 1) + .38)).normalize();
  return BP;
}
function updDrill(t) {
  if (t < 9.6 || t >= 12.62) { drill.visible = false; return; }
  drill.visible = true;
  const tt = clamp(t, BR0, BR1), P = brushPose(tt);
  // brosse posée à plat contre le mur, basculée selon l'axe : on l'écarte pour que la couronne de fils effleure le mur
  _v.copy(P.n).addScaledVector(P.z, -P.n.dot(P.z));            // composante de la normale dans le plan de la brosse
  drill.position.copy(P.c).addScaledVector(_v, BR_R * .9).addScaledVector(P.z, .012 * P.n.dot(P.z));
  quatZ(drill.quaternion, P.z);
  const on = t >= BR0 && t <= BR1;
  if (on) { drill.position.x += .004 * Math.sin(t * 97); drill.position.y += .004 * Math.sin(t * 113 + 1); }
  // entrée (9.6 → 9.75) : la brosse arrive sur le mur ; sortie (12.45 → 12.62) : la perceuse recule et descend
  const kin = 1 - eOut(lin(9.6, BR0, t)), kout = eIn(lin(BR1, 12.62, t));
  drill.position.addScaledVector(P.z, .35 * kin + .8 * kout); drill.position.y -= .3 * kout;
  wheel.rotation.z = on ? -(t - BR0) * TAU * 7.3 : -(Math.min(t, BR1) - BR0) * TAU * 7.3 * (t < BR0 ? 0 : 1) - (t > BR1 ? (1 - Math.exp(-(t - BR1) * 6)) * 4 : 0);
}

// ---------------------------------------------------------------- éclats + poussière de brossage
const FL_N = 150, DU_N = 40;
function buildFlakes() {
  flakes = instanced(new THREE.BoxGeometry(1, .28, .75), M(0xffffff, { roughness: .9 }), FL_N);
  const cols = [C(0x8a866f), C(0x6f6c58), C(0xb8b39c), C(0x2e2c26), C(0x5d6b3a), C(0xa8a088)];
  for (let i = 0; i < FL_N; i++) {
    const t0 = BR0 + .04 + (BR1 - BR0 - .06) * (i + hr(i, 1)) / FL_N, P = brushPose(t0), psi = hr(i, 2) * TAU;
    const c = wallPt(new THREE.Vector3(), P.th, YB(t0), .01);
    const rim = new THREE.Vector3().addScaledVector(P.tg, Math.cos(psi)).addScaledVector(UP, Math.sin(psi));
    c.addScaledVector(rim, BR_R * (.7 + .3 * hr(i, 3)));
    const tang = new THREE.Vector3().addScaledVector(P.tg, -Math.sin(psi)).addScaledVector(UP, Math.cos(psi));
    const v = tang.multiplyScalar(1.2 + 1.6 * hr(i, 4)).addScaledVector(P.n, .5 + 1.1 * hr(i, 5)).add(V(0, .3 * hr(i, 6), 0));
    const o = { t0, p0: c, v, s: .018 + .03 * hr(i, 7), spin: V(hr(i, 8) - .5, hr(i, 9) - .5, hr(i, 10) - .5).normalize(), w: 12 + 14 * hr(i, 11) };
    const land = yg => (v.y + Math.sqrt(Math.max(0, v.y * v.y + 2 * GRAV * (c.y - yg)))) / GRAV;
    o.tl = land(1.41); const px = c.x + v.x * o.tl, pz = c.z + v.z * o.tl;
    if (Math.hypot(px, pz) > 1.62) { o.tl = land(1.06); o.yg = 1.06; } else o.yg = 1.41;
    o.life = o.tl + .45;
    flakeInfo.push(o);
    const r = hr(i, 12); flakes.setColorAt(i, cols[r < .3 ? 0 : r < .5 ? 1 : r < .72 ? 2 : r < .82 ? 3 : r < .93 ? 4 : 5]);
  }
  dust = instanced(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: softTex(), color: 0xcfc7b2, transparent: true, opacity: .55, depthWrite: false }), DU_N);
  dust.renderOrder = 2;
  for (let i = 0; i < DU_N; i++) {
    const t0 = BR0 + .03 + (BR1 - BR0) * (i + hr(i, 21)) / DU_N, P = brushPose(t0);
    dustInfo.push({ t0, p0: wallPt(new THREE.Vector3(), P.th, YB(t0), .02), n: P.n.clone(), tg: P.tg.clone(), dr: hr(i, 22) - .5, s: .16 + .2 * hr(i, 23) });
  }
}
function updFlakes(t) {
  if (t < BR0 || t > BR1 + 1.6) { flakes.count = 0; dust.count = 0; return; }
  let n = 0;
  for (const o of flakeInfo) {
    const a = t - o.t0; if (a < 0 || a > o.life) continue;
    const ta = Math.min(a, o.tl);
    _v.copy(o.p0).addScaledVector(o.v, ta); _v.y -= .5 * GRAV * ta * ta;
    let sc = o.s;
    if (a >= o.tl) { _v.y = o.yg; sc *= 1 - sm(o.tl + .2, o.life, a); _q.setFromAxisAngle(o.spin, o.w * o.tl); }
    else _q.setFromAxisAngle(o.spin, o.w * a);
    _s.setScalar(Math.max(.001, sc)); _m4.compose(_v, _q, _s); flakes.setMatrixAt(n++, _m4);
  }
  flakes.count = n; flakes.instanceMatrix.needsUpdate = true;
  n = 0; const cq = camQuat(t);
  for (const o of dustInfo) {
    const a = t - o.t0; if (a < 0 || a > .75) continue;
    _v.copy(o.p0).addScaledVector(o.n, .06 + .35 * eOut(a / .75)).addScaledVector(o.tg, o.dr * .4 * a); _v.y += .12 * a - .1 * a * a;
    _s.setScalar(Math.max(.001, o.s * (.35 + .8 * eOut(a / .75)) * (1 - sm(.45, .75, a))));
    _m4.compose(_v, cq, _s); dust.setMatrixAt(n++, _m4);
  }
  dust.count = n; dust.instanceMatrix.needsUpdate = true;
}

// ---------------------------------------------------------------- coques de peinture (blanc 1.4 → 7.4, 3 bandes rouges, lèvres)
// Front de peinture pulvérisée : seuil en hauteur + bruit (ondulation + mouchetis de gouttelettes) calculé dans le shader
// à partir de la position monde (pas besoin d'UV). Hors des fenêtres de peinture, le seuil vaut 1e4 : rien n'est coupé.
const uWhite = { value: 1e4 }, uRed = { value: 1e4 };
function sprayMat(color, rough, uni, key) {
  const m = M(color, { roughness: rough, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uSpray = uni;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vM2w;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvM2w = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
      varying vec3 vM2w; uniform float uSpray;
      float m2h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float m2n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
        return mix(mix(m2h(i), m2h(i + vec2(1., 0.)), f.x), mix(m2h(i + vec2(0., 1.)), m2h(i + vec2(1., 1.)), f.x), f.y); }`)
      .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
      if (uSpray < 1000.) {
        vec2 q = vec2(atan(vM2w.x, vM2w.z) * 1.1, vM2w.y);
        float base = uSpray + (m2n(q * vec2(5., 4.)) - .5) * .06 - .025;
        float sp = 0.;                                  // gouttelettes d'overspray : 2 grilles, centres et rayons aléatoires
        for (int k = 0; k < 2; k++) {
          float fk = float(k);
          vec2 cc = q * mix(75., 46., fk) + fk * 17.3, ci = floor(cc), cf = fract(cc) - .5;
          vec2 jo = (vec2(m2h(ci + 3.1), m2h(ci + 5.7)) - .5) * .4;
          if (length(cf - jo) < .07 + .2 * m2h(ci + 7.)) sp = max(sp, m2h(ci + fk * 9.1) * mix(.075, .05, fk));
        }
        if (vM2w.y > base + sp) discard;
      }`);
  };
  m.customProgramCacheKey = () => key;
  return m;
}
function buildPaint() {
  pWhite = cutPlane("y", "below"); pRed = cutPlane("y", "below");      // (gardés pour mémoire : le front est fait au shader)
  setCut(pWhite, 1e4); setCut(pRed, 1e4);
  whiteMat = sprayMat(COL.white, .55, uWhite, "m2white");
  whiteMesh = new THREE.Mesh(towerShellGeo(1.4, 7.4, DR.white, 1), whiteMat); whiteMesh.castShadow = true; whiteMesh.receiveShadow = true; scene.add(whiteMesh);
  // dessus du parapet (les pierres de couronne de m1 finissent à 7.39) : peint aussi, sous le plancher de galerie de m3
  whiteTop = new THREE.Mesh(flatRing(rAt(7.4) - .3, rAt(7.4) + DR.white + .004, 7.41), whiteMat); whiteTop.receiveShadow = true; scene.add(whiteTop);
  redMat = sprayMat(COL.red, .5, uRed, "m2red");
  const lipMat = sprayMat(0xd65244, .32, uRed, "m2lip");
  for (const [a, b] of RED_BANDS) {
    const m = new THREE.Mesh(towerShellGeo(a, b, DR.red, 1), redMat); m.castShadow = false; m.receiveShadow = true; scene.add(m); redMeshes.push(m);
    for (const [y0, y1] of [[a, a + .008], [b - .008, b]]) {           // lèvre de peinture contre le bord du scotch
      const l = new THREE.Mesh(towerShellGeo(y0, y1, .052, 1), lipMat); l.castShadow = false; l.receiveShadow = true; scene.add(l); lipMeshes.push(l);
    }
  }
}
function updPaint(t) {
  // blanc : caché avant 12.75 ; plan de coupe neutralisé hors de la fenêtre de peinture (SH.whiteMat réutilisable)
  whiteMesh.visible = whiteTop.visible = t >= GUN0;
  uWhite.value = t >= GUN0 && t <= GUN1 ? YW(t) + .08 * sm(GUN1 - .25, GUN1, t) : 1e4;
  const redOn = t >= SPRAY[0][0];
  for (const m of redMeshes) m.visible = redOn;
  for (const m of lipMeshes) m.visible = redOn;
  // pendant les sauts entre bandes le front monte vite : on finit proprement le haut de chaque bande
  let yr = YR(t); for (const [a, b] of SPRAY) if (t > b - .2 && t <= b + .15) yr += .08 * sm(b - .2, b, t);
  uRed.value = redOn && t <= SPRAY[2][1] ? yr : 1e4;
  // vieille coque : le front de brosse YB ; cachée dès que le blanc l'a recouverte
  const yb = YB(t), oldOn = t < OLD_HIDE;
  dirtyMesh.visible = oldOn && t < BR1; cleanMesh.visible = oldOn && t > BR0; ledgeMesh.visible = oldOn;
  cleanMesh.castShadow = !dirtyMesh.visible;                     // une seule copie porte l'ombre du fût
  setCut(pDirty, yb); setCut(pClean, yb);
  // seuil du shader : au-dessus de 4.6 + amp avant la brosse, sous 1.4 - amp après
  uFront.value = lerp(4.6 + .07, 1.4 - .07, lin(BR0, BR1, t));
}

// ---------------------------------------------------------------- pistolet airless + bombe : éventail, brume
// repère local des deux outils : origine = buse, le jet part vers -Z
function buildGun() {
  gun = new THREE.Group(); scene.add(gun);
  const grey = M(0xa3aab0, { metalness: .55, roughness: .38 }), dark = M(0x222428, { roughness: .6 }), orange = M(0xf07c24, { roughness: .5 });
  const tip = cyl(.012, .016, .03, 8, dark, 0, 0, .015, gun); tip.rotation.x = Math.PI / 2;
  box(.1, .028, .022, orange, 0, 0, .038, gun);
  box(.03, .075, .03, orange, 0, 0, .05, gun);
  const wand = cyl(.013, .013, .32, 8, grey, 0, 0, .22, gun); wand.rotation.x = Math.PI / 2;
  box(.058, .09, .14, grey, 0, .005, .43, gun);
  const filt = cyl(.024, .024, .09, 10, M(0xcfd3d6, { metalness: .6, roughness: .3 }), 0, -.07, .39, gun);
  const grip = box(.045, .17, .058, dark, 0, -.12, .485, gun); grip.rotation.x = .32;
  trigger = box(.012, .09, .014, M(0xc8ccd0, { metalness: .6, roughness: .3 }), 0, -.07, .365, gun);
  const hc = new THREE.CatmullRomCurve3([V(0, -.19, .515), V(0, -.3, .56), V(.02, -.5, .6), V(.06, -.78, .56), V(.1, -1.1, .5), V(.12, -1.5, .46)]);
  const hose = mk(new THREE.TubeGeometry(hc, 24, .017, 6, false), M(0x141416, { roughness: .7 }), 0, 0, 0, gun);
  noShadow(gun); gun.traverse(c => { if (c.isMesh && c !== hose) c.castShadow = true; });
  filt.castShadow = false;
}
function buildCan() {
  can = new THREE.Group(); scene.add(can);
  const red = M(COL.red, { roughness: .3, metalness: .35 });
  cyl(.065, .065, .25, 14, red, 0, -.17, 0, can);
  cyl(.0665, .0665, .075, 14, M(0xf1ede4, { roughness: .5 }), 0, -.16, 0, can);
  cyl(.058, .065, .03, 14, M(0xc0c4c8, { metalness: .75, roughness: .28 }), 0, -.03, 0, can);
  cyl(.066, .066, .012, 14, M(0xc0c4c8, { metalness: .75, roughness: .28 }), 0, -.29, 0, can);
  cyl(.028, .032, .04, 10, M(0xffffff, { roughness: .4 }), 0, -.0, 0, can);
  box(.014, .014, .02, M(0x1a1a1a), 0, .004, -.03, can);
  noShadow(can); can.traverse(c => { if (c.isMesh) c.castShadow = true; });
  can.scale.setScalar(1.15);
}
function buildMist() {
  const fanGeo = new THREE.ConeGeometry(1, 1, 20, 1, true); fanGeo.translate(0, -.5, 0);     // pointe à l'origine, base en y = -1
  const fanMat = (c, o) => M(c, { transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, roughness: 1, emissive: c, emissiveIntensity: .25 });
  fanW = new THREE.Mesh(fanGeo, fanMat(0xffffff, .2)); fanW.renderOrder = 2; scene.add(fanW); noShadow(fanW, false);
  fanR = new THREE.Mesh(fanGeo, fanMat(0xd2453a, .2)); fanR.renderOrder = 2; scene.add(fanR); noShadow(fanR, false);
  const dropGeo = new THREE.IcosahedronGeometry(.022, 0);
  mistW = instanced(dropGeo, M(0xffffff, { transparent: true, opacity: .7, depthWrite: false, roughness: 1, emissive: 0xffffff, emissiveIntensity: .2 }), 120); mistW.renderOrder = 2;
  mistR = instanced(dropGeo, M(0xd8443a, { transparent: true, opacity: .75, depthWrite: false, roughness: 1 }), 110); mistR.renderOrder = 2;
  const sp = (c, o) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: c, transparent: true, opacity: o, depthWrite: false })); s.renderOrder = 2; scene.add(s); return s; };
  hazeW = [sp(0xffffff, .5), sp(0xf4f2ec, .35)]; hazeR = [sp(0xe0574a, .45), sp(0xd0483c, .3)];
}
// pose : buse, point visé sur le mur, direction du jet
const GP = { noz: new THREE.Vector3(), w: new THREE.Vector3(), dir: new THREE.Vector3(), n: new THREE.Vector3(), tg: new THREE.Vector3(), th: 0 };
function sprayPose(th, y, wallOff, dist, yaw, pitch) {
  GP.th = th; radial(GP.n, th); tangent(GP.tg, th);
  wallPt(GP.w, th, y, wallOff);
  // direction buse → mur : vers le mur, un peu de biais (on voit l'outil de trois quarts) et un peu vers le haut
  GP.dir.copy(GP.n).multiplyScalar(-1).addScaledVector(GP.tg, yaw).addScaledVector(UP, pitch).normalize();
  GP.noz.copy(GP.w).addScaledVector(GP.dir, -dist);
  return GP;
}
function updSprayFx(t, P, firing, fan, mist, haze, N, rad, seed, t0) {
  const live = firing && P;
  fan.visible = !!live;
  for (const s of haze) s.visible = !!live;
  if (!live) { mist.count = 0; return; }
  const L = P.noz.distanceTo(P.w);
  fan.position.copy(P.noz); fan.quaternion.setFromUnitVectors(YNEG, P.dir);
  const puls = 1 + .06 * Math.sin(t * 2 * Math.PI * 3.2);
  fan.scale.set(rad * puls, L, rad * puls);
  haze[0].position.copy(P.w).addScaledVector(P.n, .07); haze[0].scale.setScalar(rad * 3.2 * puls);
  haze[1].position.copy(P.w).addScaledVector(P.n, .16).addScaledVector(UP, .1); haze[1].scale.setScalar(rad * 4.5);
  const Tp = .12; let n = 0;
  for (let i = 0; i < N; i++) {
    const ph = (t - t0) / Tp + i / N, u = frac(ph), cyc = Math.floor(ph);
    const sx = hr(i, cyc, seed) * 2 - 1, sy = hr(i, cyc, seed + 1) * 2 - 1, k = Math.sqrt(sx * sx + sy * sy) > 1 ? .6 : 1;
    _v.copy(P.noz).lerp(P.w, u).addScaledVector(P.tg, sx * k * rad * u * 1.15).addScaledVector(UP, sy * k * rad * u * 1.15);
    if (u > .85) _v.addScaledVector(P.n, (u - .85) * .5 + .02);            // rebond de brume sur le mur
    _s.setScalar(Math.max(.001, (.55 + .9 * u) * (1 - sm(.88, 1, u)) * (.7 + .6 * hr(i, cyc, seed + 2))));
    _q.identity(); _m4.compose(_v, _q, _s); mist.setMatrixAt(n++, _m4);
  }
  mist.count = n; mist.instanceMatrix.needsUpdate = true;
}
function updGun(t) {
  if (t < 12.55 || t >= 15.8) { gun.visible = false; updSprayFx(t, null, false, fanW, mistW, hazeW, 120, .2, 31, GUN0); return; }
  gun.visible = true;
  const tt = clamp(t, GUN0, GUN1), th = gunTh(tt), d = (th - camTh(tt)) / GUN_AMP;
  const P = sprayPose(th, YW(tt) - .03, DR.white, .45, .45 * clamp(d, -1, 1), .2);
  gun.position.copy(P.noz); quatZ(gun.quaternion, _v2.copy(P.dir).negate());
  // arrivée (12.55 → 12.75) et départ (15.6 → 15.8) : le pistolet glisse depuis / vers l'extérieur
  const kin = 1 - eOut(lin(12.55, GUN0, t)), kout = eIn(lin(GUN1, 15.8, t));
  gun.position.addScaledVector(P.dir, -.7 * kin - .7 * kout); gun.position.y += .25 * kin;
  gun.scale.setScalar(1.3 * Math.max(.001, backOut(lin(12.55, 12.7, t))));
  const firing = gunFiring(t);
  trigger.rotation.x = firing ? -.35 : 0;
  if (firing) { gun.position.x += .003 * Math.sin(t * 2 * Math.PI * 3.2 * 3); gun.position.y += .003 * Math.sin(t * 2 * Math.PI * 3.2); }
  updSprayFx(t, P, firing, fanW, mistW, hazeW, 120, .2, 31, GUN0);
}
function updCan(t) {
  if (t < 17.5 || t >= 20.6) { can.visible = false; updSprayFx(t, null, false, fanR, mistR, hazeR, 110, .13, 57, SPRAY[0][0]); return; }
  can.visible = true;
  const tc = camTh(t);
  if (t < SHK1) {
    // secouée devant la tour (17.6 → 18.0), puis amenée en position de tir
    const P = sprayPose(tc, 2.4, DR.red, .35, 0, .12);
    const k = sm(SHK1 - .1, SHK1, t), a = lin(SHK0, SHK1, t);
    can.position.copy(P.noz).addScaledVector(P.n, .25 * (1 - k)).addScaledVector(UP, .2 * (1 - k));
    can.position.addScaledVector(P.n, .6 * (1 - eOut(lin(17.5, SHK0, t))));
    quatZ(can.quaternion, _v2.copy(P.dir).negate());
    const shake = t >= SHK0 ? Math.sin(TAU * 7.5 * (t - SHK0)) * (1 - k) : 0;
    can.rotateZ(.5 * shake); can.position.y += .045 * Math.abs(shake) - .02;
    updSprayFx(t, null, false, fanR, mistR, hazeR, 110, .13, 57, SPRAY[0][0]);
    void a; return;
  }
  const tt = clamp(t, SHK1, SPRAY[2][1]), th = canTh(tt), d = (th - camTh(tt)) / CAN_AMP;
  const P = sprayPose(th, YR(tt) - .02, DR.red, .35, .35 * clamp(d, -1, 1), .12);
  can.position.copy(P.noz); quatZ(can.quaternion, _v2.copy(P.dir).negate());
  const kout = eIn(lin(SPRAY[2][1], 20.6, t));
  can.position.addScaledVector(P.dir, -.8 * kout); can.position.y += .4 * kout;
  const firing = canFiring(t);
  if (firing) { can.position.x += .002 * Math.sin(t * 157); can.position.y += .002 * Math.sin(t * 131); }
  updSprayFx(t, P, firing, fanR, mistR, hazeR, 110, .13, 57, SPRAY[0][0]);
}

// ---------------------------------------------------------------- scotch : 5 anneaux × 36 morceaux (tiers de facette), liseré rouge
// Chaque morceau couvre 10° ; la pose (rouleau) et l'arrachage (front) partent d'un angle multiple de 10° face à la caméra.
const TH = .07, TD = .012;
let LAY_TH = [], PEEL_TH = [];
function buildTape() {
  tape = instanced(new THREE.BoxGeometry(1, TH, TD), M(COL.tape, { roughness: .8 }), 180);
  spray = instanced(new THREE.BoxGeometry(1, TH / 2, TD + .0016), M(COL.red, { roughness: .55 }), 180);
  tape.castShadow = false; tape.receiveShadow = true; spray.castShadow = false; spray.receiveShadow = true;
  // départ calé sur un joint de morceaux (≡ 5° mod 10°) : chaque morceau finit pile à la fin de la pose
  LAY_TH = TAPE_T.map(t => (Math.round((camTh(t + .05) / DEG - 5) / 10) * 10 + 5) * DEG);
  PEEL_TH = PEEL_T.map(t => Math.round(camTh(t + .05) / (10 * DEG)) * 10 * DEG);
  TAPE_Y.forEach((y, i) => {
    const r = rAt(y), wf = .5176 * r + .035, d = r * APO + DR.tape;
    for (let k = 0; k < 12; k++) {
      const thk = k * FAC;
      for (let j = 0; j < 3; j++) {
        const a0 = thk - FAC / 2 + j * FAC / 3;
        tapeInfo.push({
          ring: i, y, d, thk, ox: -wf / 2 + (j + .5) * wf / 3, w: wf / 3 + .003,
          la0: frac((a0 - LAY_TH[i]) / TAU) * 360, pa0: frac((a0 - PEEL_TH[i]) / TAU) * 360,
          side: i % 2 === 0 ? 1 : -1,
          q: new THREE.Quaternion().setFromEuler(new THREE.Euler(-TILT, thk, 0, "YXZ")),
        });
      }
    }
  });
  // rouleau de scotch (axe face au mur)
  roll = new THREE.Group(); scene.add(roll);
  mk(new THREE.TorusGeometry(.1, .045, 8, 20), M(0xdcc994, { roughness: .75 }), 0, 0, 0, roll);
  const core = mk(new THREE.CylinderGeometry(.058, .058, .08, 16, 1, true), M(0x9c7b52, { side: THREE.DoubleSide, roughness: .9 }), 0, 0, 0, roll); core.rotation.x = Math.PI / 2;
  const tab = box(.06, .07, .004, M(COL.tape, { roughness: .8 }), -.12, -.0, -.04, roll);
  noShadow(roll); void tab;
}
// portion visible [s0, s1] de chaque morceau (0..1 le long des θ croissants) à l'instant t
function tapeSpan(o, t) {
  const i = o.ring, tl = TAPE_T[i], tp = PEEL_T[i];
  if (t < tl || t >= tp + PEEL_D[i] || t >= CUT) return null;
  if (t < tl + TAPE_D) { const f = layF((t - tl) / TAPE_D) * 360; const s1 = clamp((f - o.la0) / 10); return s1 > 0 ? [0, s1] : null; }
  if (t < tp) return [0, 1];
  const f = peelF(clamp((t - tp) / PEEL_D[i])) * 360, s0 = clamp((f - o.pa0) / 10); return s0 < 1 ? [s0, 1] : null;
}
function updTape(t) {
  // état figé hors des fenêtres où les morceaux bougent (la clé change avec le liseré rouge de chaque anneau)
  const live = (t >= TAPE_T[0] && t < TAPE_T[4] + TAPE_D) || (t >= PEEL_T[0] && t < CUT);
  const key = t < TAPE_T[0] ? "pre" : t >= CUT ? "post" : live ? "live" : "laid" + SPRAY_RING.filter(s => t >= s).length;
  if (!live && key === tapeState) return; tapeState = key;
  let n = 0, m = 0;
  for (const o of tapeInfo) {
    const sp = tapeSpan(o, t); if (!sp) continue;
    const w = (sp[1] - sp[0]) * o.w, ox = o.ox + (-.5 + (sp[0] + sp[1]) / 2) * o.w;
    _v.set(Math.sin(o.thk) * o.d, o.y, Math.cos(o.thk) * o.d).addScaledVector(tangent(_tg, o.thk), ox);
    _s.set(w, 1, 1); _m4.compose(_v, o.q, _s); tape.setMatrixAt(n++, _m4);
    if (t >= SPRAY_RING[o.ring]) {
      _v2.set(0, o.side * TH / 4, .0008).applyQuaternion(o.q); _v.add(_v2);
      _m4.compose(_v, o.q, _s); spray.setMatrixAt(m++, _m4);
    }
  }
  tape.count = n; spray.count = m; tape.instanceMatrix.needsUpdate = true; spray.instanceMatrix.needsUpdate = true;
}
function updRoll(t) {
  if (t < 15.88 || t > 17.62) { roll.visible = false; return; }
  roll.visible = true;
  let i = 0; for (let k = 0; k < 5; k++) if (t >= TAPE_T[k]) i = k;
  let th = LAY_TH[i] + layF(clamp((t - TAPE_T[i]) / TAPE_D)) * TAU, y = TAPE_Y[i];
  if (t > TAPE_T[i] + TAPE_D && i < 4) {                       // saut vers l'anneau suivant
    const k = eInOut(lin(TAPE_T[i] + TAPE_D, TAPE_T[i + 1], t));
    y = lerp(TAPE_Y[i], TAPE_Y[i + 1], k); th = lerp(LAY_TH[i] + TAU, LAY_TH[i + 1] + TAU, k);
  }
  wallPt(roll.position, th, y, DR.tape + .075);
  quatZ(roll.quaternion, radial(_n, th));
  roll.rotateZ(-(t - TAPE_T[0]) * 38);
  const sIn = eOut(lin(15.88, TAPE_T[0], t)), sOut = 1 - eIn(lin(TAPE_T[4] + TAPE_D, 17.62, t));
  roll.scale.setScalar(Math.max(.001, 1.6 * Math.min(sIn, sOut)));
}

// ---------------------------------------------------------------- arrachage : ruban qui part du front, roulé en boule au bout
const NR = 26;
function buildPeel() {
  const beige = C(COL.tape), red = C(COL.red);
  for (let i = 0; i < 5; i++) {
    const nv = (NR + 1) * 4, pos = new Float32Array(nv * 3), col = new Float32Array(nv * 3), idx = [];
    for (let s = 0; s <= NR; s++) for (let r = 0; r < 4; r++) {
      // rangées : 0 bas, 1 milieu (côté bas), 2 milieu (côté haut), 3 haut ; le liseré rouge est du côté de la bande
      const upper = r >= 2, isRed = (i % 2 === 0) ? upper : !upper, c = isRed ? red : beige;
      col.set([c.r, c.g, c.b], (s * 4 + r) * 3);
    }
    for (let s = 0; s < NR; s++) for (const [a, b] of [[0, 1], [2, 3]]) {
      const p = s * 4 + a, q = s * 4 + b, p2 = p + 4, q2 = q + 4; idx.push(p, p2, q, q, p2, q2);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3)); geo.setIndex(idx);
    const mesh = new THREE.Mesh(geo, M(0xffffff, { vertexColors: true, side: THREE.DoubleSide, roughness: .8 }));
    mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = false; scene.add(mesh);
    const ball = new THREE.Group(); scene.add(ball);
    mk(jit(new THREE.IcosahedronGeometry(1, 1), .22), M(COL.tape, { roughness: .85 }), 0, 0, 0, ball);
    mk(jit(new THREE.IcosahedronGeometry(.78, 0), .2), M(COL.red, { roughness: .6 }), .3, .25, .2, ball);
    noShadow(ball, false);
    ribbons.push({ mesh, geo, pos, ball, i });
  }
}
const _F = new THREE.Vector3(), _H = new THREE.Vector3(), _P1 = new THREE.Vector3(), _P2 = new THREE.Vector3(), _B = new THREE.Vector3(), _fly = new THREE.Vector3();
function updPeel(t) {
  for (const rb of ribbons) {
    const i = rb.i, T0 = PEEL_T[i], D = PEEL_D[i], y = TAPE_Y[i];
    if (t < T0 || t >= Math.min(T0 + D + PEEL_FLY, CUT)) { rb.mesh.visible = false; rb.ball.visible = false; continue; }
    rb.mesh.visible = true; rb.ball.visible = true;
    const f = peelF(clamp((t - T0) / D)), thF = PEEL_TH[i] + f * TAU;
    const p = clamp((t - T0 - D) / PEEL_FLY);                     // envol une fois l'anneau entièrement décollé
    const grow = sm(T0, T0 + .1, t);                               // le ruban s'allonge au début
    wallPt(_F, thF, y, DR.tape + .007);
    radial(_n, thF); tangent(_tg, thF);
    // main invisible qui tire : derrière le front, au large et un peu plus haut
    const thH = thF - .6 * grow;
    wallPt(_H, thH, y + (i === 0 ? .62 : .26) * grow, DR.tape + .8 * grow);
    _P1.copy(_F).addScaledVector(_tg, -.25 * grow).addScaledVector(_n, .06 * grow);
    radial(_v3, thH); tangent(_v2, thH);
    _P2.copy(_H).addScaledVector(_v3, -.3 * grow).addScaledVector(_v2, .12 * grow);
    // envol : le tout part vers l'extérieur et le haut en rapetissant
    radial(_fly, PEEL_TH[i] + .3).multiplyScalar(.9 * eOut(p)).add(_v.set(0, .5 * eOut(p) - .4 * p * p, 0));
    const shrink = 1 - eIn(p);
    const pos = rb.pos;
    for (let s = 0; s <= NR; s++) {
      const u = s / NR, a = 1 - u;
      _B.copy(_F).multiplyScalar(a * a * a).addScaledVector(_P1, 3 * a * a * u).addScaledVector(_P2, 3 * a * u * u).addScaledVector(_H, u * u * u);
      _B.addScaledVector(_n, .025 * Math.sin(u * 9 + t * 40) * u * grow);         // le ruban ondule
      if (p > 0) { _B.lerp(_H, eOut(p)); _B.add(_fly); }
      const hw = TH / 2 * (1 - .25 * u) * shrink;
      for (let r = 0; r < 4; r++) { const off = [-hw, 0, 0, hw][r]; pos.set([_B.x, _B.y + off, _B.z], (s * 4 + r) * 3); }
    }
    rb.geo.attributes.position.needsUpdate = true; rb.geo.computeVertexNormals();
    rb.ball.position.copy(_H).add(_fly);
    rb.ball.scale.setScalar(Math.max(.001, (.03 + .075 * Math.sqrt(f)) * shrink));
    rb.ball.rotation.set(f * 5, f * 7, f * 3);
  }
}

// ---------------------------------------------------------------- sons
function buildSounds() {
  ev(BR0, "brosse", { d: +(BR1 - BR0).toFixed(2) });
  for (const tm of MOSS_T) ev(tm, "mousse");
  for (const [tm, v] of [[10.05, .4], [10.75, .45], [11.45, .45], [12.2, .5]]) ev(tm, "eclat", { v });
  for (const tm of [12.72, 13.9, 14.1, 14.8, 15.0, 15.6]) ev(tm, "gachette");
  ev(GUN0, "pistolet", { d: 1.15 }); ev(14.1, "pistolet", { d: .7 }); ev(15.0, "pistolet", { d: .6 });
  TAPE_T.forEach(tm => ev(tm, "scotch_pose", { d: TAPE_D }));
  ev(SHK0, "bombe_secoue", { d: .4, n: 7 });
  for (const [a, b] of SPRAY) ev(a, "bombe", { d: +(b - a).toFixed(2) });
  PEEL_T.forEach((tm, i) => ev(tm, "scotch_arrache", { d: PEEL_D[i], v: +(.84 + .04 * i).toFixed(2), n: i + 1 }));
}

// =================================================================================================================
export function update(t) {
  updPaint(t);
  updMoss(t);
  updDrill(t);
  updFlakes(t);
  updGun(t);
  updTape(t);
  updRoll(t);
  updCan(t);
  updPeel(t);
}
