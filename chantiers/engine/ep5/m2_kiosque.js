// =====================================================================================================================
// Module m2_kiosque — épisode 5 « UN KIOSQUE ABANDONNÉ → PATINOIRE DE NOËL ». Fenêtre 11 → 23 s ; la fonte et la
// charpente sont à l'écran dès l'image 0 (accroche).
//   0 → 11        fonte vieille (vert écaillé + rouille, peau calculée au shader), 2 travées cassées (avant droite qui
//                 pend ouverte, avant gauche qui penche dehors), charpente nue en bois gris (8 arêtiers, voliges en
//                 anneaux, frise, poinçon) sous la vieille couverture de m1
//   11.0 → 13.6   sableuse : colonnes 0, 7, 1 (la peau nue descend derrière le jet), les 2 travées cassées partent en
//                 poussière (12.6), travées neuves qui s'enclenchent (clac 12.74 et 12.84), travée [1,2] sablée ;
//                 colonnes et travées cachées en lot à la coupe 13.6
//   13.6 → 17.0   écailles d'ardoise en spirale, rang par rang de l'égout au sommet (arrivée, basculement, clac)
//   17.0 → 17.4   rouleaux de zinc sur les 8 arêtiers + chapeau au sommet
//   17.4 → 19.6   pot de peinture : colonnes 7, 0, 1 ; coulée vert bouteille avec bourrelet brillant, coulures, gouttes,
//                 flaque qui se résorbe ; colonnes cachées, garde-corps et ceinture en lot
//   19.6 → 21.6   pinceau à dorer : chapiteaux puis volutes des consoles des colonnes 7, 0, 1, éclats ; bases et
//                 colonnes cachées dorées en lot à la coupe 21.6
//   21.6 → 22.8   épi doré (21.85), girouette-patineuse (22.15) qui tourne 1,5 tour et s'arrête face à la caméra
// Registre déposé au build : SH.ironMat, SH.goldMat, SH.roofTiles, SH.vane, SH.beam (voir le rapport).
// Tout est fonction pure de t : hasard par R(0, 1) au build (après setSeed) ou hr() ; aucun état d'une image à l'autre
// (seul un cache sait si les matrices des écailles sont déjà en pose finale).
// =====================================================================================================================
import { THREE, scene, M, mk, ev, instanced, clamp, lerp, sm, lin, eOut, eIn, eInOut, hr, R, setSeed, V, C } from "../core.js";
import { K, KIOSK, COLS, roofPoint, roofNormal, ROOF_SLOPE, COL, SH, DEG, nightK, softTex } from "./layout.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const TAU = Math.PI * 2;
const UP = V(0, 1, 0), DOWN = V(0, -1, 0);
const _v = V(0, 0, 0), _v2 = V(0, 0, 0), _v3 = V(0, 0, 0), _n = V(0, 0, 0);
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m4 = new THREE.Matrix4(), _s = V(1, 1, 1), _e = new THREE.Euler();
const frac = x => x - Math.floor(x);
const f4 = x => x.toFixed(4);

// ---------------------------------------------------------------- horaires du module
const SAND = [{ c: 0, t0: 11.15, t1: 11.57 }, { c: 1, t0: 11.63, t1: 12.04 }, { c: 4, t0: 12.13, t1: 12.5 }];   // c4 : colonne du fond, vue par l'ouverture
const BLAST0 = 12.6, BLAST1 = 12.7;                  // les 2 travées cassées partent en poussière
const SNAP = { 6: 12.74, 0: 12.84 };                 // travées neuves : instant du clac
const RAIL_SAND = { j: 4, t0: 12.92, t1: 13.38 };    // travée du fond [4,5] sablée à la buse, côté caméra
const BATCH_BARE = 13.6;                              // colonnes et travées cachées : en lot à la coupe
const TL0 = 13.72, TL1 = 16.98, NROW = 15, FALL = .13; // écailles
const ZINC0 = 17.0, CAP_T = 17.3;
const POUR = [{ c: 0, t0: 17.5 }, { c: 1, t0: 18.14 }, { bay: 0, t0: 18.82 }], FLOW = .85, BAYFLOW = .5;
const GILD = [{ c: 0, t0: 19.66 }, { c: 1, t0: 20.62 }], DABS = [.08, .22, .36, .5, .66, .82];
const BATCH_GOLD = 21.6;
const EPI0 = 21.6, EPI_T = 21.85, VANE0 = 21.93, VANE_T = 22.15, VANE_STOP = 22.62;
const VANE_Y = KIOSK.vaneY - .17;                    // axe de la flèche : la patineuse (h .35) est centrée sur vaneY

// ---------------------------------------------------------------- profils de colonne
const BASE_PTS = [[.1, .63], [.104, .652], [.09, .672], [.077, .69], [.092, .712], [.08, .74], [.068, .77], [.066, .79]];
const CAP_PTS = [[.066, 2.56], [.08, 2.58], [.068, 2.6], [.073, 2.65], [.094, 2.71], [.118, 2.755], [.13, 2.795]];
function profR(y) {                                    // rayon de la colonne à la hauteur y (bourrelet de peinture, cibles)
  if (y < .63) return .105;
  if (y > 2.795) return .14;
  const P = y < 1.5 ? BASE_PTS : CAP_PTS;
  if (y < P[0][1] || y > P[P.length - 1][1]) return KIOSK.colW;
  for (let i = 1; i < P.length; i++) if (y <= P[i][1]) { const [r0, y0] = P[i - 1], [r1, y1] = P[i]; return lerp(r0, r1, (y - y0) / (y1 - y0)); }
  return KIOSK.colW;
}
const lathe = (pts, seg = 8) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg, Math.PI / 8);

// ---------------------------------------------------------------- groupes de la peau (attribut aG) et fronts
// 0..7 colonnes (fût, base, chapiteau, consoles), 8..14 travées j = [j, j+1], 16..23 ceinture (segment j), 31 vieilles travées cassées
const NG = 32, G_BAY = j => 8 + j, G_BEAM = j => 16 + j, G_OLD = 31;
const uBare = new Float32Array(NG).fill(99), uGreen = new Float32Array(NG).fill(99), uGoldP = new Float32Array(NG);
const Y_TOP = 3.0, Y_BOT = .5;
function sweep(t0, t1, t, yTop = Y_TOP, yBot = Y_BOT) { if (t < t0) return 99; if (t >= t1) return -99; return lerp(yTop, yBot, (t - t0) / (t1 - t0)); }
function pourFront(t0, t, dur = FLOW, yTop = Y_TOP, yBot = Y_BOT) {
  if (t < t0) return 99; const k = (t - t0) / dur; if (k >= 1) return -99;
  return lerp(yTop, yBot, k * (1.25 - .25 * k));     // la peinture ralentit un peu en bas
}
function bareFront(g, t) {
  if (g === G_OLD) return 99;
  if (g < 8) { const s = SAND.find(s => s.c === g); return s ? sweep(s.t0, s.t1, t) : (t >= BATCH_BARE ? -99 : 99); }
  if (g < 16) { const j = g - 8; if (j === 0 || j === 6) return -99; if (j === RAIL_SAND.j) return sweep(RAIL_SAND.t0, RAIL_SAND.t1, t, 1.36, .6); return t >= BATCH_BARE ? -99 : 99; }
  const j = g - 16, a = SAND.find(s => s.c === j), b = SAND.find(s => s.c === (j + 1) % 8);
  const ts = Math.min(a ? a.t0 : 99, b ? b.t0 : 99);
  return ts < 99 ? sweep(ts - .02, ts + .14, t, 3.0, 2.83) : (t >= BATCH_BARE ? -99 : 99);
}
const PAINT_COL = { 2: 18.45, 3: 18.55, 4: 18.4, 5: 18.5, 6: 18.35, 7: 18.6 };
const PAINT_BAY = { 0: 18.82, 1: 19.0, 2: 19.12, 3: 19.2, 4: 19.16, 5: 19.08, 6: 18.95 };
function greenFront(g, t) {
  if (g === G_OLD) return 99;
  if (g < 8) { const p = POUR.find(p => p.c === g); return pourFront(p ? p.t0 : PAINT_COL[g], t); }
  if (g < 16) return pourFront(PAINT_BAY[g - 8], t, g === 8 ? BAYFLOW : .42, 1.36, .6);
  const j = g - 16, a = POUR.find(p => p.c === j), b = POUR.find(p => p.c === (j + 1) % 8);
  const ts = Math.min(a ? a.t0 : 99, b ? b.t0 : 99);
  return pourFront(ts < 99 ? ts - .05 : 18.5, t, .16, 3.0, 2.83);
}
function goldCov(c, part, t) {                        // part 0 chapiteau, 1 base, 2 volutes vers c-1, 3 volutes vers c+1
  if (t >= BATCH_GOLD) return 1;
  const gd = GILD.find(g => g.c === c); if (!gd || part === 1) return 0;
  const d = DABS.map(x => gd.t0 + x);
  if (part === 0) return .34 * sm(d[0] - .01, d[0] + .05, t) + .26 * sm(d[1] - .01, d[1] + .05, t) + .22 * sm(d[2] - .01, d[2] + .05, t) + .18 * sm(d[3] - .01, d[3] + .05, t);
  return sm(d[part + 2] - .01, d[part + 2] + .07, t);
}

// ---------------------------------------------------------------- matériaux
let env, skinMat, ironMat, goldMat, paintMat, zincMat, tileMat, woodA, woodB, woodC;
const envMats = [];
function envTex() {                                    // ciel en équirectangulaire : reflets de l'or, du zinc et de la peinture
  const c = document.createElement("canvas"); c.width = 256; c.height = 128; const g = c.getContext("2d");
  const gr = g.createLinearGradient(0, 0, 0, 128);
  gr.addColorStop(0, "#5d8fc6"); gr.addColorStop(.34, "#a9c9e8"); gr.addColorStop(.49, "#fdf8ee"); gr.addColorStop(.52, "#b9a679");
  gr.addColorStop(.62, "#6f7b4b"); gr.addColorStop(1, "#3a392c");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 10; i++) {
    const x = R(0, 256), y = R(18, 56), r = R(10, 26), s = g.createRadialGradient(x, y, 0, x, y, r);
    s.addColorStop(0, "rgba(255,255,255,.65)"); s.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = s; g.fillRect(0, 0, 256, 128);
  }
  const s = g.createRadialGradient(64, 24, 0, 64, 24, 14); s.addColorStop(0, "rgba(255,246,225,.55)"); s.addColorStop(1, "rgba(255,246,225,0)");
  g.fillStyle = s; g.fillRect(0, 0, 256, 128);
  const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
function starTex() {                                   // étoile à 4 branches (éclats de l'or)
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d");
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(.18, "rgba(255,246,214,.9)"); r.addColorStop(1, "rgba(255,230,160,0)");
  g.fillStyle = r; g.beginPath();
  const P = [[64, 2], [70, 58], [126, 64], [70, 70], [64, 126], [58, 70], [2, 64], [58, 58]];
  P.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill();
  const h = g.createRadialGradient(64, 64, 0, 64, 64, 20); h.addColorStop(0, "rgba(255,255,255,1)"); h.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = h; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// Peau de la fonte : vieille (vert écaillé + rouille), sablée (métal nu), vert bouteille (bourrelet au front, coulures), or.
// Fronts en hauteur par groupe (uniformes) ; motifs calculés au shader depuis la position locale.
function ironSkin() {
  const m = M(0xffffff, { roughness: .8, metalness: .1, envMap: env, envMapIntensity: .6 });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, {
      uBare: { value: uBare }, uGreen: { value: uGreen }, uGoldP: { value: uGoldP },
      cRust: { value: C(COL.rust) }, cOld: { value: C(COL.oldGreen) }, cBare: { value: C(COL.bare) }, cBottle: { value: C(COL.bottle) }, cGold: { value: C(COL.gold) },
    });
    sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>
attribute float aG; attribute float aGold;
uniform float uBare[${NG}]; uniform float uGreen[${NG}]; uniform float uGoldP[${NG}];
varying vec3 vW2; varying vec3 vL2; varying float vB2; varying float vGr2; varying float vGo2; varying float vG2;`)
      .replace("#include <project_vertex>", `#include <project_vertex>
vL2 = transformed; vW2 = (modelMatrix * vec4(transformed, 1.0)).xyz;
int m2gi = int(aG + .5); vG2 = aG; vB2 = uBare[m2gi]; vGr2 = uGreen[m2gi];
int m2gp = int(aGold + .5); vGo2 = m2gp > 0 ? uGoldP[clamp(m2gi * 4 + m2gp - 1, 0, ${NG - 1})] : -1.0;`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
varying vec3 vW2; varying vec3 vL2; varying float vB2; varying float vGr2; varying float vGo2; varying float vG2;
uniform vec3 cRust; uniform vec3 cOld; uniform vec3 cBare; uniform vec3 cBottle; uniform vec3 cGold;
float m2h(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float m2n(vec3 x) { vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(m2h(i), m2h(i + vec3(1., 0., 0.)), f.x), mix(m2h(i + vec3(0., 1., 0.)), m2h(i + vec3(1., 1., 0.)), f.x), f.y),
             mix(mix(m2h(i + vec3(0., 0., 1.)), m2h(i + vec3(1., 0., 1.)), f.x), mix(m2h(i + vec3(0., 1., 1.)), m2h(i + vec3(1., 1., 1.)), f.x), f.y), f.z); }`)
      .replace("#include <color_fragment>", `#include <color_fragment>
float m2Ro = .85, m2Me = .1;
{
  vec3 P = vL2;
  float n1 = m2n(P * 6.5 + vG2 * 1.37), n2 = m2n(P * 21. + 4.1), n3 = m2n(P * 63. + 9.7);
  float low = clamp(1. - (vW2.y - .55) / 1.3, 0., 1.);
  float rv = n1 * .8 + n2 * .32 + low * .3 - .7;
  float rust = smoothstep(-.005, .025, rv);
  vec3 cO = cOld * (.78 + .34 * n2);
  float rim = smoothstep(-.06, -.012, rv) * (1. - rust);
  cO = mix(cO, cOld * 1.38 + .025, rim * .8);
  vec3 cR = cRust * (.6 + .62 * n3);
  cR = mix(cR, cRust * vec3(.5, .42, .38), smoothstep(.55, .85, n2));
  vec3 c = mix(cO, cR, rust);
  float ro = mix(.78, .95, rust), me = mix(.08, .25, rust);
  float yb = vW2.y - vB2 + (n2 - .5) * .035;
  if (yb > 0.) {
    c = cBare * (.84 + .2 * n3);
    c = mix(c, vec3(.96, .94, .9), (1. - smoothstep(0., .035, yb)) * .55);
    ro = .42; me = .55;
  }
  float dr;
  if (vG2 < 7.5) {
    float thc = (22.5 + 45. * floor(vG2 + .5)) * .01745329;
    vec2 cc = vec2(${f4(K.x)} + ${f4(KIOSK.colR)} * sin(thc), ${f4(K.z)} + ${f4(KIOSK.colR)} * cos(thc));
    float a = atan(vW2.x - cc.x, vW2.z - cc.y);
    dr = pow(m2n(vec3(a * 1.9, vG2 * 3.7, 1.3)), 4.) * .32;
  } else dr = pow(m2n(vec3((vW2.x + vW2.z) * 8., vG2 * 2.3, 7.1)), 4.) * .1;
  float yg = vW2.y - vGr2 + dr * clamp((3. - vGr2) * 2., 0., 1.);
  if (yg > 0.) {
    float bul = 1. - smoothstep(0., .03, yg);
    c = mix(cBottle, cBottle * 2.1 + vec3(.01, .035, .02), bul * .75);
    ro = mix(.3, .08, bul); me = .3;
    if (vGo2 > 0.) {
      float cell = m2h(floor(P * 28.) + .37);
      if (cell < vGo2 - .001) { c = cGold * (.9 + .18 * n3); ro = .42; me = .85; }
    }
  }
  diffuseColor.rgb = c; m2Ro = ro; m2Me = me;
}`)
      .replace("#include <metalnessmap_fragment>", `#include <metalnessmap_fragment>
roughnessFactor = m2Ro; metalnessFactor = m2Me;`);
  };
  m.customProgramCacheKey = () => "ep5m2iron";
  return m;
}
// Écailles : chaque instance est rognée au plan de son arêtier (angle autour de K) pour des arêtes nettes.
function tileMaterial() {
  const m = M(COL.slate, { roughness: .55, metalness: .12, envMap: env, envMapIntensity: .35 });
  m.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float aFacet; varying float vFa; varying vec3 vTw;")
      .replace("#include <project_vertex>", `#include <project_vertex>
vFa = aFacet;
#ifdef USE_INSTANCING
vTw = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
#else
vTw = (modelMatrix * vec4(transformed, 1.0)).xyz;
#endif`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vFa; varying vec3 vTw;")
      .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
{ float th = atan(vTw.x - (${f4(K.x)}), vTw.z - (${f4(K.z)})); float d = th - vFa * .78539816; d = mod(d + 3.14159265, 6.28318531) - 3.14159265; if (abs(d) > .3957) discard; }`);
  };
  m.customProgramCacheKey = () => "ep5m2tiles";
  return m;
}

// ---------------------------------------------------------------- aides géométrie
function prep(geo, g, gold = 0, mat4 = null) {        // non indexé, position + normale, attributs aG et aGold
  const gg = geo.index ? geo.toNonIndexed() : geo;
  for (const k of Object.keys(gg.attributes)) if (k !== "position" && k !== "normal") gg.deleteAttribute(k);
  if (mat4) gg.applyMatrix4(mat4);
  const n = gg.attributes.position.count;
  gg.setAttribute("aG", new THREE.Float32BufferAttribute(new Float32Array(n).fill(g), 1));
  gg.setAttribute("aGold", new THREE.Float32BufferAttribute(new Float32Array(n).fill(gold), 1));
  return gg;
}
function plain(geo, mat4 = null) {                    // non indexé, position + normale (fusion de pièces simples)
  const gg = geo.index ? geo.toNonIndexed() : geo;
  for (const k of Object.keys(gg.attributes)) if (k !== "position" && k !== "normal") gg.deleteAttribute(k);
  if (mat4) gg.applyMatrix4(mat4);
  return gg;
}
const basisXY = (X, Y, p) => { const Z = new THREE.Vector3().crossVectors(X, Y); return new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(p); };
const basisYZ = (Y, Z, p) => { const X = new THREE.Vector3().crossVectors(Y, Z); return new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(p); };
function spiral(cx, cy, r0, r1, turns, a0, n = 16) {  // courbe de volute dans le plan XY
  const pts = [];
  for (let i = 0; i <= n; i++) { const k = i / n, a = a0 - k * turns * TAU, r = lerp(r0, r1, k); pts.push(V(cx + r * Math.cos(a), cy + r * Math.sin(a), 0)); }
  return new THREE.CatmullRomCurve3(pts);
}
function segPrism(thA, thB, rIn, rOut, y0, y1) {      // segment d'anneau octogonal (repère centré sur K)
  const P = (r, th) => new THREE.Vector2(r * Math.sin(th), -r * Math.cos(th));
  const g = new THREE.ExtrudeGeometry(new THREE.Shape([P(rOut, thA), P(rOut, thB), P(rIn, thB), P(rIn, thA)]), { depth: y1 - y0, bevelEnabled: false });
  g.rotateX(-Math.PI / 2); g.translate(0, y0, 0); return g;
}

// ---------------------------------------------------------------- pièces de fonte
// console ajourée (repère : X le long de la ceinture vers la colonne voisine, Y haut, origine sur l'axe de la colonne à beamY)
function bracketParts() {
  return [
    { geo: new THREE.BoxGeometry(.33, .022, .02).translate(.243, -.011, 0) },                       // barre sous la ceinture
    { geo: new THREE.BoxGeometry(.02, .31, .02).translate(.078, -.177, 0) },                        // montant contre le fût
    { geo: new THREE.TorusGeometry(.3, .011, 4, 10, Math.PI / 2).rotateZ(-Math.PI / 2).translate(.078, -.022, 0) },   // quart de cercle
    { geo: new THREE.TubeGeometry(spiral(.19, -.13, .095, .018, 1.55, Math.PI), 22, .009, 4), gold: true },            // grande volute
    { geo: new THREE.TubeGeometry(spiral(.315, -.07, .038, .01, 1.2, Math.PI * .5), 12, .007, 4), gold: true },        // petite volute
  ];
}
// travée de garde-corps (repère : X le long de la corde, Y haut, Z = X × Y vers l'extérieur, origine au milieu de la corde, y = 0)
const HALF = KIOSK.colR * Math.sin(22.5 * DEG) - KIOSK.colW;
function bayParts() {
  const L = [], box = (w, h, d, x, y, z = 0) => L.push(new THREE.BoxGeometry(w, h, d).translate(x, y, z));
  box(2 * HALF, .04, .062, 0, 1.30);                                              // main courante
  box(2 * HALF, .022, .026, 0, 1.205);
  box(2 * HALF, .03, .034, 0, .665);                                              // lisse basse
  for (const x of [-.55, -.45, -.35, -.25, .25, .35, .45, .55]) box(.017, .51, .017, x, .935);
  L.push(new THREE.TorusGeometry(.135, .013, 4, 14).translate(0, .935, 0));      // médaillon
  L.push(new THREE.TorusGeometry(.05, .01, 4, 10).translate(0, .935, 0));
  box(.25, .012, .012, 0, .935); box(.012, .25, .012, 0, .935);
  for (const sx of [-1, 1]) for (const [y, a0] of [[1.07, 0], [.8, Math.PI]]) {   // 4 crosses en C
    const g = new THREE.TorusGeometry(.045, .009, 4, 10, Math.PI * 1.4).rotateZ(a0 + (sx > 0 ? .9 : -.9) - .7 * Math.PI);
    L.push(g.translate(sx * .19, y, 0));
  }
  for (let i = 0; i < 9; i++) L.push(new THREE.TorusGeometry(.027, .006, 3, 8).translate(-.5 + .125 * i, 1.248, 0));   // anneaux de frise
  return L;
}
function bayFrame(j) {                                 // repère d'une travée : milieu de la corde, X de la colonne j vers j+1
  const A = COLS[j], B = COLS[(j + 1) % 8];
  const X = V(B.x - A.x, 0, B.z - A.z).normalize();
  return { X, mid: V((A.x + B.x) / 2, 0, (A.z + B.z) / 2), m: basisXY(X, UP, V((A.x + B.x) / 2, 0, (A.z + B.z) / 2)) };
}

// ---------------------------------------------------------------- objets
let ironMesh, beamMesh, frameMeshes = [];
const newBays = {}, oldBays = {}, bayFr = {};
let tiles, tileList = [], tileState = "", zincs = [], cap;
let nozzle, jet, jetCone, splash, dust, chips, NJ = 90, NS = 30, ND = 40, NC = 70;
let pot, stream, bulges = [], drops = [], puddles = [], potPoses = [];
let brush, sparks, sparkDefs = [], brushKeys = [];
let finial, vaneAll, vane, vaneTh = 0;
const camDir = {};                                     // direction (horizontale) colonne → caméra, par colonne et par acte

// position et orientation de la caméra lues dans SH.SHOTS (sans la secousse)
const _cq = new THREE.Quaternion(), _lm = new THREE.Matrix4();
function camPose(t) { const S = SH.SHOTS; if (!S) return null; const s = S.find(s => t >= s.t0 && t < s.t1) || S[S.length - 1]; return s.f ? s.f(t) : null; }
function camQuat(t) { const p = camPose(t); if (!p) return _cq.identity(); _lm.lookAt(p[0], p[1], UP); return _cq.setFromRotationMatrix(_lm); }
function dirToCam(x, z, t) {
  const p = camPose(t); if (!p) return V(Math.sin(30 * DEG), 0, Math.cos(30 * DEG));
  return V(p[0].x - x, 0, p[0].z - z).normalize();
}

// ---------------------------------------------------------------- construction
function buildIron() {
  const geos = [];
  for (let i = 0; i < 8; i++) {
    const c = COLS[i], Tm = new THREE.Matrix4().makeRotationY(c.th).setPosition(c.x, 0, c.z);
    geos.push(prep(new THREE.BoxGeometry(.2, .08, .2).translate(0, .59, 0), i, 0, Tm));                 // bloc
    geos.push(prep(lathe(BASE_PTS), i, 2, Tm));                                                          // base moulurée (or)
    geos.push(prep(new THREE.CylinderGeometry(KIOSK.colW, KIOSK.colW, 2.56 - .79, 8, 1, true, Math.PI / 8).translate(0, (2.56 + .79) / 2, 0), i, 0, Tm));
    geos.push(prep(lathe([[.066, .99], [.08, 1.0], [.08, 1.03], [.066, 1.045]]), i, 0, Tm));             // bague
    geos.push(prep(lathe([[.066, 2.2], [.076, 2.21], [.076, 2.235], [.066, 2.245]]), i, 0, Tm));
    geos.push(prep(lathe(CAP_PTS), i, 1, Tm));                                                           // chapiteau (or)
    geos.push(prep(new THREE.BoxGeometry(.27, .055, .27).translate(0, 2.8225, 0), i, 0, Tm));           // tailloir
    for (const [nb, part] of [[(i + 7) % 8, 3], [(i + 1) % 8, 4]]) {                                     // 2 consoles
      const X = V(COLS[nb].x - c.x, 0, COLS[nb].z - c.z).normalize();
      const Mb = basisXY(X, UP, V(c.x, KIOSK.beamY, c.z));
      for (const p of bracketParts()) geos.push(prep(p.geo, i, p.gold ? part : 0, Mb));
    }
  }
  for (let j = 0; j < 7; j++) {                        // travées (les 2 avant à part : elles sont remplacées)
    const fr = bayFr[j] = bayFrame(j);
    if (j === 0 || j === 6) continue;
    for (const g of bayParts()) geos.push(prep(g, G_BAY(j), 0, fr.m));
  }
  ironMesh = new THREE.Mesh(mergeGeometries(geos), skinMat); ironMesh.castShadow = true; ironMesh.receiveShadow = true; scene.add(ironMesh);
  // travées neuves (posées à 12.74 / 12.84) et vieilles travées cassées (dès 0)
  for (const j of [0, 6]) {
    const fr = bayFr[j];
    const nb = new THREE.Mesh(mergeGeometries(bayParts().map(g => prep(g, G_BAY(j)))), skinMat);
    nb.position.copy(fr.mid); nb.quaternion.setFromRotationMatrix(fr.m); nb.castShadow = true; nb.receiveShadow = true; scene.add(nb);
    nb.userData.p0 = nb.position.clone(); newBays[j] = nb;
    const parts = bayParts(), keep = [];
    parts.forEach((g, i) => {
      if (R(0, 1) < (j === 0 ? .2 : .14) && i > 2) return;                   // quelques barreaux et anneaux manquent
      if (i > 2 && R(0, 1) < .3) {                                           // pièces tordues
        g.computeBoundingBox(); const c = g.boundingBox.getCenter(V(0, 0, 0));
        g.translate(-c.x, -c.y, -c.z).rotateZ(R(-.35, .35)).rotateX(R(-.2, .2)).translate(c.x, c.y - R(0, .03), c.z);
      }
      keep.push(prep(g, G_OLD));
    });
    const og = mergeGeometries(keep);
    if (j === 0) {                                     // décrochée côté colonne 0 : pend ouverte vers l'extérieur
      og.translate(-HALF, -1.3, 0); og.rotateZ(.06); og.rotateY(.36); og.translate(HALF, 1.3, 0);
    } else {                                           // penche vers l'extérieur, un bout affaissé
      og.translate(0, -.665, 0); og.rotateX(.33); og.rotateZ(-.05); og.translate(0, .665, 0);
    }
    const ob = new THREE.Mesh(og, skinMat); ob.position.copy(fr.mid); ob.quaternion.setFromRotationMatrix(fr.m);
    ob.castShadow = true; ob.receiveShadow = true; scene.add(ob); oldBays[j] = ob;
  }
  // ceinture : 8 segments + larmier (SH.beam : origine en (K.x, beamY, K.z))
  const bg = [];
  for (let j = 0; j < 8; j++) {
    const a = (22.5 + 45 * j) * DEG, b = a + 45 * DEG;
    bg.push(prep(segPrism(a, b, KIOSK.colR - .09, KIOSK.colR + .09, 0, KIOSK.beamTop - KIOSK.beamY), G_BEAM(j)));
    bg.push(prep(segPrism(a, b, KIOSK.colR - .105, KIOSK.colR + .112, .094, KIOSK.beamTop - KIOSK.beamY + .006), G_BEAM(j)));
    bg.push(prep(segPrism(a, b, KIOSK.colR - .1, KIOSK.colR + .1, -.012, .014), G_BEAM(j)));
  }
  beamMesh = new THREE.Mesh(mergeGeometries(bg), skinMat); beamMesh.position.set(K.x, KIOSK.beamY, K.z);
  beamMesh.castShadow = true; beamMesh.receiveShadow = true; scene.add(beamMesh);
}

function buildFrame() {                                // charpente : arêtiers, voliges en anneaux, frise, poinçon
  const ga = [], gb = [], gc = [];
  const A = V(K.x, KIOSK.apexY, K.z);
  for (let k = 0; k < 8; k++) {
    const th = (22.5 + 45 * k) * DEG;
    const E0 = V(K.x + KIOSK.eaveR * Math.sin(th), KIOSK.eaveY, K.z + KIOSK.eaveR * Math.cos(th));
    const E = A.clone().lerp(E0, 1.03), dir = A.clone().sub(E), len = dir.length(); dir.normalize();
    const nh = UP.clone().addScaledVector(dir, -UP.dot(dir)).normalize();
    const mid = E.clone().lerp(A, .5).addScaledVector(nh, -(.045 + .03));
    ga.push(plain(new THREE.BoxGeometry(.075, .09, len - .06), basisYZ(nh, dir, mid)));
  }
  ga.push(plain(new THREE.CylinderGeometry(.055, .055, .55, 8).translate(K.x, KIOSK.apexY - .33, K.z)));
  for (let k = 0; k < 8; k++) {
    const th = 45 * k * DEG, X = V(Math.cos(th), 0, -Math.sin(th)), N = roofNormal(k), Y = new THREE.Vector3().crossVectors(N, X);
    for (const s of [.03, .14, .25, .36, .47, .58, .69, .8, .9]) {
      const w = 2 * KIOSK.eaveR * Math.sin(22.5 * DEG) * (1 - s) + .03;
      const p = roofPoint(k, s, 0).addScaledVector(N, -(.011 + .016));
      gb.push(plain(jitBox(w, .1, .022, s * 10 + k), basisXY(X, Y, p)));
    }
  }
  // frise entre la ceinture et le toit (ferme le jour sous l'égout)
  for (let j = 0; j < 8; j++) { const a = (22.5 + 45 * j) * DEG; gc.push(plain(segPrism(a, a + 45 * DEG, 1.75, 1.785, KIOSK.beamTop, 3.17).translate(K.x, 0, K.z))); }
  for (const [g, mat] of [[ga, woodA], [gb, woodB], [gc, woodC]]) {
    const m = new THREE.Mesh(mergeGeometries(g), mat); m.castShadow = true; m.receiveShadow = true; scene.add(m); frameMeshes.push(m);
  }
}
function jitBox(w, h, d, s) {                          // planche un peu irrégulière
  const g = new THREE.BoxGeometry(w, h, d, 2, 1, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + (hr(s, Math.round(p.getX(i) * 50), Math.round(p.getZ(i) * 90)) - .5) * .014);
  return g;
}

function buildTiles() {
  const TW = .21, TLEN = .32, TT = .013, ALPHA = .075;
  const sh = new THREE.Shape();
  sh.moveTo(-TW / 2, TLEN); sh.lineTo(-TW / 2, TW / 2); sh.absarc(0, TW / 2, TW / 2, Math.PI, TAU, false); sh.lineTo(TW / 2, TLEN); sh.lineTo(-TW / 2, TLEN);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: TT, bevelEnabled: false, curveSegments: 7 });
  const e = .16, sStep = e / ROOF_SLOPE, half = KIOSK.eaveR * Math.sin(22.5 * DEG);
  const qa = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -ALPHA);
  const list = [];
  for (let r = 0; r < NROW; r++) {
    const s0 = r * sStep - .02, sMid = s0 + .5 * sStep, w = 2 * half * (1 - sMid);
    const n = Math.max(1, Math.round(w / TW)), sig = w / n, odd = r % 2 === 1 && n > 1, cnt = odd ? n + 1 : n;
    for (let k = 0; k < 8; k++) {
      const th = 45 * k * DEG, X = V(Math.cos(th), 0, -Math.sin(th)), N = roofNormal(k), Y = new THREE.Vector3().crossVectors(N, X);
      const q0 = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, N));
      for (let j = 0; j < cnt; j++) {
        const xo = odd ? -w / 2 + sig * j : -w / 2 + sig * (j + .5);
        const p = roofPoint(k, s0, xo / (half * (1 - s0))).addScaledVector(N, .034);
        const q = q0.clone().multiply(qa);
        const ang = Math.atan2(p.x - K.x, p.z - K.z) / DEG;
        const u = ((ang + 70) % 360 + 360) % 360 / 360;               // départ de la spirale à θ = -70° (gauche du cadre S5)
        const phi = u < .61 ? u / .61 * .8 : .8 + (u - .61) / .39 * .2; // l'arc filmé prend 80 % du temps de chaque rang
        list.push({ k, r, p, q, N, Y, sx: sig / TW * .985, ts: TL0 + (r + phi) * (TL1 - TL0 - FALL) / NROW, h: R(0, 1) });
      }
    }
  }
  list.sort((a, b) => a.ts - b.ts);
  tileList = list;
  const fa = new THREE.InstancedBufferAttribute(new Float32Array(list.length), 1);
  list.forEach((o, i) => { fa.setX(i, o.k); o.m = new THREE.Matrix4().compose(o.p, o.q, V(o.sx, 1, 1)); });
  geo.setAttribute("aFacet", fa);
  tiles = instanced(geo, tileMat, list.length, true); tiles.receiveShadow = true;
  const c0 = C(0xffffff);
  list.forEach((o, i) => {
    const v = R(.8, 1.1), hue = R(0, 1);
    c0.setRGB(v * (hue < .2 ? .95 : 1), v * (hue > .85 ? 1.04 : 1), v * (hue < .2 ? 1.08 : hue > .85 ? .97 : 1));
    if (R(0, 1) < .25) c0.multiplyScalar(.87);                              // ton COL.slate2
    tiles.setColorAt(i, c0); tiles.setMatrixAt(i, o.m);
  });
  tiles.instanceColor.needsUpdate = true;
  // sons : une rafale de clacs par rang, au moment où le rang passe devant la caméra
  for (let r = 0; r < NROW; r++) {
    const n = list.filter(o => o.r === r).length;
    ev(TL0 + (r + .3) * (TL1 - TL0 - FALL) / NROW + FALL, "ardoise_pose", { n, v: .9 });
  }
  // zinc : 8 rouleaux sur les arêtiers + chapeau
  const A = V(K.x, KIOSK.apexY, K.z), camTh = 70;
  const dA = a => Math.abs(((22.5 + 45 * a - camTh + 540) % 360) - 180);
  const order = [...Array(8).keys()].sort((a, b) => dA(a) - dA(b));
  for (let k = 0; k < 8; k++) {
    const th = (22.5 + 45 * k) * DEG;
    const E0 = V(K.x + KIOSK.eaveR * Math.sin(th), KIOSK.eaveY, K.z + KIOSK.eaveR * Math.cos(th));
    const E = A.clone().lerp(E0, 1.035), dir = A.clone().sub(E), len = dir.length() - .1; dir.normalize();
    const nh = roofNormal(k).add(roofNormal((k + 1) % 8)).normalize();
    const g = new THREE.CylinderGeometry(.03, .03, 1, 6).translate(0, .5, 0);
    const m = mk(g, zincMat, 0, 0, 0); m.position.copy(E).addScaledVector(nh, .036);
    m.quaternion.setFromUnitVectors(UP, dir); m.userData = { len, t0: ZINC0 + .045 * order.indexOf(k) }; m.receiveShadow = true;
    zincs.push(m);
  }
  [0, 2, 4, 6].forEach(i => ev(ZINC0 + .045 * i + .08, "zinc", { v: i ? .7 : .9 }));
  cap = mk(new THREE.ConeGeometry(.17, .17, 8, 1, false, Math.PI / 8), zincMat, K.x, KIOSK.apexY - .115 + .03 + .085, K.z); cap.castShadow = false;
  ev(CAP_T, "zinc", { v: .6 });
}

function buildNozzle() {
  nozzle = new THREE.Group(); scene.add(nozzle);
  const metal = M(0x8d949a, { metalness: .6, roughness: .35, envMap: env }), rubber = M(0x1f1f21, { roughness: .7 }), yel = M(COL.tool, { roughness: .5 });
  const add = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = false; nozzle.add(o); return o; };
  add(new THREE.CylinderGeometry(.024, .013, .06, 8).rotateX(Math.PI / 2).translate(0, 0, .03), metal);
  add(new THREE.CylinderGeometry(.028, .028, .05, 8).rotateX(Math.PI / 2).translate(0, 0, .085), metal);
  add(new THREE.CylinderGeometry(.032, .032, .15, 8).rotateX(Math.PI / 2).translate(0, 0, .185), rubber);
  add(new THREE.BoxGeometry(.022, .08, .11).translate(0, -.045, .17), yel);
  const hose = new THREE.CatmullRomCurve3([V(0, 0, .25), V(0, .05, .55), V(.15, .35, 1.0), V(.4, .9, 1.5), V(.7, 1.8, 1.9)]);
  add(new THREE.TubeGeometry(hose, 20, .024, 6), rubber);
  nozzle.visible = false;
  const sandMat = M(0xdccaa0, { roughness: .8 });
  jet = instanced(new THREE.BoxGeometry(.013, .013, .013), sandMat, NJ);
  splash = instanced(new THREE.BoxGeometry(.013, .013, .013), sandMat, NS);
  jetCone = mk(new THREE.ConeGeometry(1, 1, 10, 1, true).translate(0, -.5, 0), new THREE.MeshBasicMaterial({ color: 0xe6d8b8, transparent: true, opacity: .32, depthWrite: false, side: THREE.DoubleSide }));
  jetCone.castShadow = jetCone.receiveShadow = false; jetCone.renderOrder = 2; jetCone.visible = false;
  const dm = new THREE.MeshBasicMaterial({ map: softTex(), color: 0xd2c3a2, transparent: true, opacity: .42, depthWrite: false });
  dust = instanced(new THREE.PlaneGeometry(1, 1), dm, ND); dust.renderOrder = 2;
  chips = instanced(new THREE.BoxGeometry(1, .25, 1), M(0xffffff, { roughness: .9 }), NC);
  const cRust = C(COL.rust), cOld = C(COL.oldGreen), cc = C(0xffffff);
  for (let i = 0; i < NC; i++) { cc.copy(hr(i, 5) < .55 ? cRust : cOld).multiplyScalar(.85 + .3 * hr(i, 6)); chips.setColorAt(i, cc); }
  chips.instanceColor.needsUpdate = true;
}

function buildPaint() {
  pot = new THREE.Group(); scene.add(pot); pot.visible = false;
  const tin = M(0xb7bcc0, { metalness: .55, roughness: .35, envMap: env }), label = M(0xf4efe2, { roughness: .6 });
  const add = (g, m, p = pot) => { const o = new THREE.Mesh(g, m); o.castShadow = false; p.add(o); return o; };
  add(new THREE.CylinderGeometry(.065, .065, .13, 12, 1, true).translate(-.065, -.065, 0), new THREE.MeshStandardMaterial({ color: 0xb7bcc0, metalness: .55, roughness: .35, envMap: env, side: THREE.DoubleSide, flatShading: true }));
  add(new THREE.CylinderGeometry(.0665, .0665, .07, 12, 1, true).translate(-.065, -.07, 0), label);
  add(new THREE.CylinderGeometry(.0675, .0675, .028, 12, 1, true).translate(-.065, -.07, 0), M(COL.bottle, { roughness: .35 }));
  add(new THREE.CylinderGeometry(.068, .068, .007, 12, 1, true).translate(-.065, -.052, 0), M(COL.gold, { roughness: .3, metalness: .7, envMap: env }));
  add(new THREE.CylinderGeometry(.065, .065, .006, 12).translate(-.065, -.127, 0), tin);
  add(new THREE.TorusGeometry(.065, .005, 3, 14).rotateX(Math.PI / 2).translate(-.065, 0, 0), tin);
  add(new THREE.CircleGeometry(.061, 12).rotateX(-Math.PI / 2).translate(-.065, -.012, 0), paintMat);
  add(new THREE.BoxGeometry(.012, .03, .03).translate(-.002, -.012, 0), paintMat);              // peinture qui déborde au bec
  add(new THREE.TorusGeometry(.069, .0035, 3, 10, Math.PI).rotateY(Math.PI / 2).translate(-.065, 0, 0), tin);
  pot.rotation.order = "YZX";
  stream = mk(new THREE.CylinderGeometry(.011, .014, 1, 7, 1, true).translate(0, -.5, 0), paintMat); stream.castShadow = false; stream.visible = false;
  for (let i = 0; i < POUR.length; i++) {
    const b = mk(new THREE.TorusGeometry(1, .14, 4, 12).rotateX(Math.PI / 2), paintMat); b.castShadow = false; b.visible = false; bulges.push(b);
    for (let d = 0; d < 2; d++) { const o = mk(new THREE.SphereGeometry(.013, 6, 4), paintMat); o.scale.y = 1.7; o.castShadow = false; o.visible = false; drops.push(o); }
    const pg = new THREE.CircleGeometry(1, 14), pp = pg.attributes.position;
    for (let k = 1; k < pp.count; k++) { const f = .8 + .35 * R(0, 1); pp.setXY(k, pp.getX(k) * f, pp.getY(k) * f); }
    pg.rotateX(-Math.PI / 2);
    const pu = mk(pg, paintMat); pu.castShadow = false; pu.visible = false; puddles.push(pu);
  }
  // poses du pot (lèvre), direction de versée et point d'impact, calculées une fois
  potPoses = POUR.map(p => {
    if (p.c != null) {
      const c = COLS[p.c], dc = dirToCam(c.x, c.z, p.t0), out = V(Math.sin(c.th), 0, Math.cos(c.th));
      let d = dc.clone().applyAxisAngle(UP, 75 * DEG); if (d.dot(out) < 0) d = dc.clone().applyAxisAngle(UP, -75 * DEG);
      return { pos: V(c.x, 2.9, c.z).addScaledVector(d, .3), yaw: Math.atan2(d.z, -d.x), imp: V(c.x, 2.785, c.z).addScaledVector(d, .118) };
    }
    const fr = bayFr[p.bay], Z = new THREE.Vector3().crossVectors(fr.X, UP);
    return { pos: fr.mid.clone().addScaledVector(Z, .3).addScaledVector(fr.X, -.15).add(V(0, 1.52, 0)), yaw: Math.atan2(Z.z, -Z.x), imp: fr.mid.clone().addScaledVector(Z, .02).addScaledVector(fr.X, -.15).add(V(0, 1.325, 0)) };
  });
}

function buildGold() {
  brush = new THREE.Group(); scene.add(brush); brush.visible = false; brush.scale.setScalar(1.45);   // lisible sur téléphone
  const add = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = false; brush.add(o); return o; };
  add(new THREE.BoxGeometry(.036, .05, .012).translate(0, .025, 0), M(0xcfa95a, { roughness: .6, metalness: .3 }));
  add(new THREE.BoxGeometry(.04, .032, .017).translate(0, .066, 0), M(0xb9bec2, { metalness: .6, roughness: .3, envMap: env }));
  add(new THREE.CylinderGeometry(.009, .012, .2, 6).translate(0, .18, 0), M(0x8a4428, { roughness: .5 }));
  const sm2 = new THREE.MeshBasicMaterial({ map: starTex(), color: 0xfff0c8, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  sparks = instanced(new THREE.PlaneGeometry(1, 1), sm2, 120); sparks.renderOrder = 2;
  // cibles des tampons (chapiteau ×3, volutes vers c-1 puis c+1) et images clés du pinceau
  const keys = [];
  GILD.forEach((gd, gi) => {
    const c = COLS[gd.c];
    DABS.forEach((dt, di) => {
      const td = gd.t0 + dt, dc = dirToCam(c.x, c.z, td);
      let P, n;
      if (di < 4) {
        const a = [-.55, -.15, .22, .55][di], y = [2.73, 2.69, 2.765, 2.715][di];
        n = dc.clone().applyAxisAngle(UP, a); P = V(c.x, y, c.z).addScaledVector(n, profR(y) + .004);
        n = n.clone().add(V(0, .35, 0)).normalize();
      } else {
        const nb = di === 4 ? (gd.c + 7) % 8 : (gd.c + 1) % 8;
        const X = V(COLS[nb].x - c.x, 0, COLS[nb].z - c.z).normalize(), Z = new THREE.Vector3().crossVectors(X, UP);
        P = V(c.x, KIOSK.beamY, c.z).addScaledVector(X, .19).add(V(0, -.13, 0));
        n = Z.dot(dc) > 0 ? Z.clone() : Z.clone().negate(); P.addScaledVector(n, .012);
        n.add(V(0, .3, 0)).add(X.clone().multiplyScalar(.25)).normalize();
      }
      keys.push({ t: td - .07, p: P.clone().addScaledVector(n, .11), n });
      keys.push({ t: td, p: P.clone().addScaledVector(n, .004), n });
      keys.push({ t: td + .045, p: P.clone().addScaledVector(n, .1), n });
      for (let s = 0; s < 6; s++) sparkDefs.push({ t0: td + R(0, .11), life: R(.22, .38), p: P.clone().add(V(R(-.05, .05), R(-.04, .05), R(-.05, .05))).addScaledVector(n, .02), s: R(.035, .075), w: R(-7, 7) });
      if (di === 0 || di === 2 || di >= 4) ev(td, "dorure", { v: di === 0 ? .9 : .7 });
    });
    const tg = gd.t0 + .9, dc = dirToCam(c.x, c.z, tg);
    sparkDefs.push({ t0: tg, life: .45, p: V(c.x, 2.74, c.z).addScaledVector(dc, .16), s: .2, w: 2 });
    ev(tg, "brillance", { v: .8 });
  });
  const k0 = keys[0], kl = keys[keys.length - 1];
  brushKeys = [{ t: GILD[0].t0 - .3, p: k0.p.clone().add(V(.5, .5, .4)), n: k0.n }, ...keys, { t: kl.t + .3, p: kl.p.clone().add(V(.5, .6, .3)), n: kl.n }];
}

function buildVane() {
  // épi doré au sommet (sur le chapeau de zinc)
  const fp = [[0, 0], [.05, 0], [.064, .02], [.046, .045], [.032, .062], [.058, .095], [.07, .122], [.06, .15], [.03, .178], [.021, .2], [.03, .214], [.013, .236], [0, .245]];
  finial = mk(lathe(fp, 10), goldMat, K.x, 4.49, K.z); finial.castShadow = false; finial.visible = false;
  finial.userData.y0 = 4.49;
  // tige, boule et croisillon (fixes), puis la flèche et la patineuse (SH.vane, tourne autour de y)
  vaneAll = new THREE.Group(); vaneAll.position.set(K.x, 0, K.z); scene.add(vaneAll); vaneAll.visible = false;
  const add = (g, m, p = vaneAll) => { const o = new THREE.Mesh(g, m); o.castShadow = false; o.receiveShadow = true; p.add(o); return o; };
  add(new THREE.CylinderGeometry(.011, .011, VANE_Y - 4.7, 6).translate(0, (4.7 + VANE_Y) / 2, 0), goldMat);
  add(new THREE.SphereGeometry(.03, 8, 6).translate(0, 4.96, 0), goldMat);
  for (const a of [0, Math.PI / 2]) {
    add(new THREE.BoxGeometry(.34, .01, .01).rotateY(a).translate(0, 4.84, 0), goldMat);
    for (const s of [-1, 1]) add(new THREE.SphereGeometry(.015, 6, 4).translate(s * .17 * Math.cos(a), 4.84, -s * .17 * Math.sin(a)), goldMat);
  }
  vane = new THREE.Group(); vane.position.set(K.x, VANE_Y, K.z); scene.add(vane); vane.visible = false;
  const shp = pts => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const circ = (cx, cy, r, n = 9) => shp([...Array(n).keys()].map(i => [cx + r * Math.cos(i / n * TAU), cy + r * Math.sin(i / n * TAU)]));
  const ext = (shapes, d = .012) => new THREE.ExtrudeGeometry(shapes, { depth: d, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -d / 2);
  add(new THREE.BoxGeometry(.78, .014, .014).translate(.02, 0, 0), goldMat, vane);
  add(ext([shp([[.43, 0], [.32, .07], [.345, 0], [.32, -.07]]), shp([[-.25, 0], [-.31, .1], [-.42, .1], [-.37, 0], [-.42, -.1], [-.31, -.1]])], .01), goldMat, vane);
  add(new THREE.CylinderGeometry(.02, .02, .06, 8), goldMat, vane);
  // patineuse en arabesque (silhouette plate, regarde +z local)
  const S = 1.15, sk = [
    [[-.06, 0], [.06, 0], [.074, .014], [.064, .017], [.055, .01], [-.06, .01]],                        // lame
    [[-.03, .01], [.03, .01], [.035, .03], [.012, .05], [-.025, .05]],                                   // patin
    [[-.022, .046], [.008, .046], [.004, .152], [-.028, .152]],                                          // jambe d'appui
    [[-.066, .128], [.036, .122], [.02, .168], [-.036, .172]],                                           // jupe
    [[-.03, .16], [.006, .158], [.052, .236], [.024, .252]],                                             // buste penché
    [[-.03, .135], [-.004, .158], [-.152, .214], [-.166, .194]],                                         // jambe levée
    [[-.166, .19], [-.146, .22], [-.182, .236], [-.198, .216]],                                          // patin levé
    [[-.204, .204], [-.172, .252], [-.164, .246], [-.194, .199]],                                        // lame levée
    [[.034, .228], [.046, .243], [.138, .272], [.134, .258]],                                            // bras avant
    [[.02, .236], [.031, .249], [-.066, .298], [-.073, .286]],                                           // bras arrière
  ].map(p => shp(p.map(([x, y]) => [x * S, y * S])));
  sk.push(circ(.056 * S, .265 * S, .02 * S), circ(.036 * S, .284 * S, .011 * S, 7));
  add(ext(sk, .012).translate(-.01, .007, 0), goldMat, vane);
  // la girouette s'arrête face à la caméra (plan S7, à l'instant de l'arrêt)
  const cp = camPose(22.8); vaneTh = cp ? Math.atan2(cp[0].x - K.x, cp[0].z - K.z) : 19 * DEG;
}

// ---------------------------------------------------------------- build / link / update
export function build() {
  setSeed(52);
  env = envTex();
  ironMat = M(COL.bottle, { roughness: .32, metalness: .35, envMap: env, envMapIntensity: .6 }); SH.ironMat = ironMat;
  goldMat = M(COL.gold, { roughness: .36, metalness: .8, envMap: env, envMapIntensity: 1.1 }); SH.goldMat = goldMat;
  paintMat = M(COL.bottle, { roughness: .1, metalness: .25, envMap: env, envMapIntensity: .9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  zincMat = M(COL.zinc, { roughness: .38, metalness: .55, envMap: env, envMapIntensity: .7 });
  woodA = M(0x5e4f40, { roughness: .95 }); woodB = M(0x766552, { roughness: .95 }); woodC = M(0x57493b, { roughness: .95 });
  skinMat = ironSkin();
  tileMat = tileMaterial();
  for (const m of [ironMat, goldMat, paintMat, zincMat, skinMat, tileMat]) { m.userData.e0 = m.envMapIntensity; envMats.push(m); }
  buildIron();
  buildFrame();
  buildTiles();
  buildNozzle();
  buildPaint();
  buildGold();
  buildVane();
  SH.roofTiles = tiles; SH.vane = vane; SH.beam = beamMesh;
  // sons de la sableuse et des travées
  ev(SAND[0].t0 - .03, "sablage", { d: BLAST1 - SAND[0].t0 + .03, v: 1 });
  SAND.forEach((s, i) => ev(s.t0 + .2, "poussiere", { v: .45 + .1 * i }));
  ev(BLAST0 + .01, "poussiere", { v: 1 });
  ev(SNAP[6], "clac", { v: .85 }); ev(SNAP[0], "clac", { v: 1 });
  ev(RAIL_SAND.t0, "sablage", { d: RAIL_SAND.t1 - RAIL_SAND.t0, v: .8 });
  ev(RAIL_SAND.t0 + .2, "poussiere", { v: .5 });
  // peinture
  POUR.forEach(p => {
    ev(p.t0 - .07, "coulee", { d: .95, v: .95 });
    ev(p.t0 + .81, "goutte", { v: .6 });
    ev(p.t0 + .87, "goutte", { v: .45 });
  });
  ev(EPI_T, "epi", { v: 1 });
  ev(VANE_T, "girouette", { d: VANE_STOP - VANE_T + .15, v: 1 });
}

// ---------------------------------------------------------------- mises à jour
function updSkin(t) {
  for (let g = 0; g < NG; g++) { uBare[g] = bareFront(g, t); uGreen[g] = greenFront(g, t); }
  for (let c = 0; c < 8; c++) for (let p = 0; p < 4; p++) uGoldP[c * 4 + p] = goldCov(c, p, t);
}

function updBays(t) {
  for (const j of [0, 6]) {
    const ob = oldBays[j], nb = newBays[j];
    ob.visible = t < BLAST1;
    if (ob.visible) { const k = sm(BLAST0, BLAST1, t); ob.scale.set(1 - .35 * k, Math.max(.02, 1 - k), 1 - .35 * k); }
    const ts = SNAP[j], a = (t - (ts - .14)) / .14;
    nb.visible = a >= 0;
    if (nb.visible) {
      nb.position.copy(nb.userData.p0);
      if (a < 1) nb.position.y += .55 * (1 - a * a);
      else nb.position.y += .012 * Math.sin(Math.PI * clamp((t - ts) / .09)) * (1 - clamp((t - ts) / .09));
    }
  }
}

// buse de sableuse : cible (point d'impact), normale de la surface, tir en cours ?
const NOZ = { on: false, tgt: V(0, 0, 0), n: V(0, 0, 1), pos: V(0, 0, 0) };
function colTarget(c, t0, t1, t, out) {
  const cc = COLS[c], k = clamp((t - t0) / (t1 - t0)), y = lerp(2.95, .62, k);
  const d = dirToCam(cc.x, cc.z, (t0 + t1) / 2).applyAxisAngle(UP, .5 * Math.sin(TAU * 5.5 * (t - t0)));
  out.tgt.set(cc.x, y, cc.z).addScaledVector(d, profR(y)); out.n.copy(d);
  out.pos.copy(out.tgt).addScaledVector(d, .4).add(_v3.set(0, .1, 0));
  return out;
}
function bayTarget(j, t0, t1, t, out, sweepHz = 2.4) {
  const fr = bayFr[j], k = clamp((t - t0) / (t1 - t0));
  const x = .48 * Math.sin(TAU * sweepHz * (t - t0)), y = lerp(1.3, .66, k);
  const Z = _v2.crossVectors(fr.X, UP), dc = dirToCam(fr.mid.x, fr.mid.z, (t0 + t1) / 2);
  if (Z.dot(dc) < 0) Z.negate();                       // la buse travaille du côté vu par la caméra
  out.tgt.copy(fr.mid).addScaledVector(fr.X, x); out.tgt.y = y; out.n.copy(Z);
  out.pos.copy(out.tgt).addScaledVector(Z, .45).add(_v3.set(0, .08, 0));
  return out;
}
const _A = { tgt: V(0, 0, 0), n: V(0, 0, 0), pos: V(0, 0, 0) }, _B = { tgt: V(0, 0, 0), n: V(0, 0, 0), pos: V(0, 0, 0) };
function nozAt(t, out) {                               // pose de la buse (fonction fermée de t)
  out.on = false;
  const segs = [];
  for (const s of SAND) segs.push({ t0: s.t0, t1: s.t1, f: (tt, o) => colTarget(s.c, s.t0, s.t1, tt, o) });
  segs.push({ t0: BLAST0, t1: BLAST1, f: (tt, o) => bayTarget(0, BLAST0, BLAST1, tt, o, 5) });
  segs.push({ t0: RAIL_SAND.t0, t1: RAIL_SAND.t1, f: (tt, o) => bayTarget(RAIL_SAND.j, RAIL_SAND.t0, RAIL_SAND.t1, tt, o) });
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    if (t >= s.t0 && t <= s.t1) { s.f(t, out); out.on = true; return out; }
    const nx = segs[i + 1];
    if (nx && t > s.t1 && t < nx.t0) {                 // trajet entre deux passes
      s.f(s.t1, _A); nx.f(nx.t0, _B); const k = sm(s.t1, nx.t0, t);
      out.pos.copy(_A.pos).lerp(_B.pos, k).add(_v3.set(0, .15 * Math.sin(Math.PI * k), 0));
      out.tgt.copy(_A.tgt).lerp(_B.tgt, k); out.n.copy(_A.n).lerp(_B.n, k).normalize(); return out;
    }
  }
  if (t < segs[0].t0) { segs[0].f(segs[0].t0, out); const k = 1 - eOut(lin(11.0, segs[0].t0, t)); out.pos.add(_v3.set(1.2 * k, 1.0 * k, .6 * k)); out.tgt.add(_v3); return out; }
  const L = segs[segs.length - 1]; L.f(L.t1, out); const k = eIn(lin(L.t1, L.t1 + .22, t)); out.pos.add(_v3.set(1.0 * k, 1.2 * k, .5 * k)); out.tgt.add(_v3); return out;
}
const _N2 = { tgt: V(0, 0, 0), n: V(0, 0, 0), pos: V(0, 0, 0), on: false };
function updNozzle(t) {
  const active = t >= 11.0 && t <= RAIL_SAND.t1 + .24;
  nozzle.visible = active;
  let nj = 0, ns = 0, nd = 0, nc = 0;
  jetCone.visible = false;
  if (active) {
    nozAt(t, NOZ);
    nozzle.position.copy(NOZ.pos); _m4.lookAt(NOZ.pos, NOZ.tgt, UP); nozzle.quaternion.setFromRotationMatrix(_m4);
    if (NOZ.on) {
      const L = NOZ.pos.distanceTo(NOZ.tgt);
      jetCone.visible = true; jetCone.position.copy(NOZ.pos);
      jetCone.quaternion.setFromUnitVectors(DOWN, _v.copy(NOZ.tgt).sub(NOZ.pos).normalize());
      jetCone.scale.set(.05, L, .05);
      // jet de sable : grains de la buse au point d'impact, cône qui s'ouvre
      const dir = _v.copy(NOZ.tgt).sub(NOZ.pos), e1 = _v2.crossVectors(dir, UP).normalize(), e2 = _n.crossVectors(e1, dir).normalize();
      for (let i = 0; i < NJ; i++) {
        const a = frac(hr(i, 1) + t * 7.3), sp = (.004 + .055 * a) * hr(i, 3), ps = hr(i, 2) * TAU;
        _v3.copy(NOZ.pos).addScaledVector(dir, a).addScaledVector(e1, Math.cos(ps) * sp).addScaledVector(e2, Math.sin(ps) * sp);
        _q.identity(); _s.setScalar(1); _m4.compose(_v3, _q, _s); jet.setMatrixAt(nj++, _m4);
      }
      // éclaboussure de sable qui rebondit
      for (let i = 0; i < NS; i++) {
        const age = frac(hr(i, 7) + t * 5) * .2, ps = hr(i, 8) * TAU;
        _v3.copy(NOZ.tgt).addScaledVector(NOZ.n, (.4 + .8 * hr(i, 9)) * age).addScaledVector(e1, Math.cos(ps) * age * 1.1).addScaledVector(e2, Math.sin(ps) * age * 1.1);
        _v3.y -= 3 * age * age;
        _q.identity(); _s.setScalar(1); _m4.compose(_v3, _q, _s); splash.setMatrixAt(ns++, _m4);
      }
    }
  }
  // poussière (bouffées émises toutes les 0.05 s pendant le tir, vie 0.9 s) et écailles de peinture (toutes les 0.03 s)
  if (t >= 11.0 && t <= RAIL_SAND.t1 + 1.0) {
    const cq = camQuat(t);
    for (let k = Math.floor(t / .04); k >= Math.floor((t - .9) / .04) && nd < ND; k--) {
      const te = k * .04, age = t - te; if (age < 0 || age > .9) continue;
      nozAt(te, _N2); if (!_N2.on) continue;
      _v3.copy(_N2.tgt).addScaledVector(_N2.n, .12 + .3 * eOut(age / .9)).add(_v.set((hr(k, 1) - .5) * .3 * age, .35 * age, (hr(k, 2) - .5) * .3 * age));
      const s = (.1 + .4 * eOut(age / .9)) * (1 - sm(.55, .9, age)) * (.8 + .4 * hr(k, 3));
      _s.setScalar(Math.max(.001, s)); _m4.compose(_v3, cq, _s); dust.setMatrixAt(nd++, _m4);
    }
    for (let k = Math.floor((t - .8) / .03); k <= Math.floor(t / .03) && nc < NC - 30; k++) {
      const te = k * .03, age = t - te; if (age < 0 || age > .8) continue;
      nozAt(te, _N2); if (!_N2.on || te > BLAST0) continue;
      chipAt(k, _N2.tgt, _N2.n, age, nc++);
    }
  }
  // les travées cassées partent en poussière (gerbe d'écailles + nuage)
  if (t >= BLAST0 && t < BLAST0 + 1.0) {
    const cq = camQuat(t), age0 = t - BLAST0;
    for (const j of [0, 6]) {
      const fr = bayFr[j];
      for (let i = 0; i < 15 && nc < NC; i++) {
        _v.copy(fr.mid).addScaledVector(fr.X, (hr(i, j, 1) - .5) * 1.1); _v.y = .7 + .55 * hr(i, j, 2);
        chipAt(1000 + i + 20 * j, _v, _v2.crossVectors(fr.X, UP), age0, nc++);
      }
      for (let i = 0; i < 6 && nd < ND; i++) {
        const age = age0 - .025 * i; if (age < 0 || age > .9) continue;
        _v3.copy(fr.mid).addScaledVector(fr.X, (i / 5 - .5) * 1.0); _v3.y = .8 + .35 * hr(i, j, 4) + .35 * age;
        _v3.addScaledVector(_v2.crossVectors(fr.X, UP), (hr(i, j, 5) - .5) * .3);
        _s.setScalar((.3 + .55 * eOut(age / .9)) * (1 - sm(.5, .9, age))); _m4.compose(_v3, cq, _s); dust.setMatrixAt(nd++, _m4);
      }
    }
  }
  jet.count = nj; splash.count = ns; dust.count = nd; chips.count = nc;
  if (nj) jet.instanceMatrix.needsUpdate = true;
  if (ns) splash.instanceMatrix.needsUpdate = true;
  if (nd) dust.instanceMatrix.needsUpdate = true;
  if (nc) chips.instanceMatrix.needsUpdate = true;
}
function chipAt(k, p0, n, age, slot) {                 // écaille de vieille peinture éjectée, qui tombe sur le plancher
  const vx = n.x * (.6 + .9 * hr(k, 11)) + (hr(k, 12) - .5) * 1.2, vz = n.z * (.6 + .9 * hr(k, 11)) + (hr(k, 13) - .5) * 1.2, vy = .4 + .8 * hr(k, 14);
  const floor = Math.hypot(p0.x + vx * age - K.x, p0.z + vz * age - K.z) < 1.95 ? .575 : .02;
  _v3.set(p0.x + vx * age, Math.max(floor, p0.y + vy * age - 4.9 * age * age), p0.z + vz * age);
  _q.setFromAxisAngle(_v.set(hr(k, 15) - .5, hr(k, 16) - .5, hr(k, 17) - .5).normalize(), age * 14 * (_v3.y > floor + .001 ? 1 : 0) + hr(k, 18) * 6);
  _s.setScalar((.018 + .02 * hr(k, 19)) * (1 - sm(.6, .8, age)));
  _m4.compose(_v3, _q, _s); chips.setMatrixAt(slot, _m4);
}

function updTiles(t) {
  const N = tileList.length;
  if (t < TL0) { tiles.count = 0; tileState = "none"; return; }
  if (t >= TL1 + .1) {
    if (tileState !== "final") { for (let i = 0; i < N; i++) tiles.setMatrixAt(i, tileList[i].m); tiles.instanceMatrix.needsUpdate = true; tileState = "final"; }
    tiles.count = N; return;
  }
  let n = 0;
  for (let i = 0; i < N; i++) {
    const o = tileList[i]; if (o.ts > t) break;
    const tL = o.ts + FALL, a = (t - o.ts) / FALL;
    if (t >= tL + .08) tiles.setMatrixAt(i, o.m);
    else {
      let beta, lift = 0, slide = 0, yaw = 0;
      if (a < .68) { const k1 = a / .68; lift = 1 - k1 * k1; slide = 1 - k1; beta = .5; yaw = (o.h - .5) * .5 * (1 - k1); }
      else if (a < 1) beta = .5 * (1 - eIn((a - .68) / .32));
      else beta = .05 * Math.sin(Math.PI * (t - tL) / .08);
      _v3.copy(o.p).addScaledVector(o.N, .24 * lift).addScaledVector(o.Y, .1 * slide);
      _q.copy(o.q).multiply(_q2.setFromAxisAngle(_v.set(1, 0, 0), beta));
      if (yaw) _q.premultiply(_q2.setFromAxisAngle(o.N, yaw));
      _s.set(o.sx, 1, 1); _m4.compose(_v3, _q, _s); tiles.setMatrixAt(i, _m4);
    }
    n = i + 1;
  }
  tiles.count = n; tiles.instanceMatrix.needsUpdate = true; tileState = "anim";
}
function updZinc(t) {
  for (const z of zincs) {
    const k = eOut(clamp((t - z.userData.t0) / .16));
    z.visible = t >= z.userData.t0; z.scale.set(1, Math.max(.001, z.userData.len * k), 1);
  }
  cap.visible = t >= CAP_T; cap.scale.setScalar(Math.max(.001, Math.min(1, 1.25 * eOut(clamp((t - CAP_T) / .1)) - .25 * sm(CAP_T + .06, CAP_T + .14, t))));
}

function updPaint(t) {
  const P0 = POUR[0].t0 - .45, PL = POUR[POUR.length - 1].t0 + .72;
  pot.visible = t >= P0 && t < PL;
  stream.visible = false;
  if (pot.visible) {
    let i = 0; while (i < POUR.length - 1 && t > POUR[i].t0 + .3) i++;
    const t0 = POUR[i].t0, pp = potPoses[i];
    _v.copy(pp.pos); let yaw = pp.yaw;
    if (i === 0 && t < t0 - .18) { const k = 1 - eOut(lin(P0, t0 - .18, t)); _v.add(_v2.set(.7 * k, .7 * k, .7 * k)); }
    if (i > 0 && t < t0 - .18) {                        // trajet depuis la pose précédente
      const tp = POUR[i - 1].t0 + .3, k = sm(tp, t0 - .18, t), pq = potPoses[i - 1];
      _v.copy(pq.pos).lerp(pp.pos, k); _v.y += .14 * Math.sin(Math.PI * k);
      let dy = pp.yaw - pq.yaw; dy = ((dy + Math.PI) % TAU + TAU) % TAU - Math.PI; yaw = pq.yaw + dy * k;
    }
    const tilt = 1.85 * sm(t0 - .18, t0 - .07, t) * (1 - sm(t0 + .28, t0 + .42, t));
    if (i === POUR.length - 1 && t > t0 + .42) { const k = eIn(lin(t0 + .42, PL, t)); _v.add(_v2.set(.6 * k, .8 * k, .5 * k)); }
    pot.position.copy(_v); pot.rotation.set(0, yaw, -tilt, "YZX");
    // filet de peinture : de la lèvre au chapiteau (ou à la main courante)
    const ts = t0 - .08, te = t0 + .28;
    if (t > ts && t < te + .08) {
      const dir = _n.copy(pp.imp).sub(pp.pos), L = dir.length(); dir.normalize();
      const head = clamp((t - ts) / .06), tail = clamp((t - te) / .08);
      stream.visible = head > tail;
      stream.position.copy(pp.pos).addScaledVector(dir, L * tail);
      stream.quaternion.setFromUnitVectors(DOWN, dir);
      stream.scale.set(1, Math.max(.001, L * (head - tail)), 1);
    }
  }
  POUR.forEach((p, i) => {
    const b = bulges[i], pu = puddles[i];
    if (p.c == null) { b.visible = false; pu.visible = drops[i * 2].visible = drops[i * 2 + 1].visible = false; return; }
    const c = COLS[p.c], yf = pourFront(p.t0, t);
    b.visible = yf < 2.9 && yf > .58;
    if (b.visible) { const r = profR(yf) + .004; b.position.set(c.x, yf + .006, c.z); b.scale.set(r, r * .9, r); }
    const dc = dirToCam(c.x, c.z, p.t0 + .4);
    for (let d = 0; d < 2; d++) {
      const o = drops[i * 2 + d], td = p.t0 + .3 + .22 * d, age = t - td, y0 = pourFront(p.t0, td);
      const y = y0 - (1.3 * age + 2.6 * age * age);
      o.visible = age >= 0 && y > .63 && y0 < 3;
      if (o.visible) { _v.copy(dc).applyAxisAngle(UP, d ? .5 : -.35); o.position.set(c.x, y, c.z).addScaledVector(_v, profR(y) + .006); }
    }
    const tb = p.t0 + .937 * FLOW, r = .2 * eOut(lin(tb - .06, tb + .22, t)) * (1 - sm(tb + .45, tb + 1.05, t));
    pu.visible = r > .004;
    if (pu.visible) { pu.position.set(c.x, KIOSK.deck + .018, c.z); pu.scale.set(r, 1, r); }
  });
}

function updGold(t) {
  const K0 = brushKeys[0], KL = brushKeys[brushKeys.length - 1];
  brush.visible = t >= K0.t && t <= KL.t;
  if (brush.visible) {
    let i = 0; while (i < brushKeys.length - 2 && t > brushKeys[i + 1].t) i++;
    const a = brushKeys[i], b = brushKeys[i + 1], k = sm(a.t, b.t, t);
    brush.position.copy(a.p).lerp(b.p, k);
    _n.copy(a.n).lerp(b.n, k).normalize();
    brush.quaternion.setFromUnitVectors(UP, _n);
  }
  let n = 0;
  if (t >= GILD[0].t0 && t < BATCH_GOLD + .5) {
    const cq = camQuat(t);
    for (let i = 0; i < sparkDefs.length && n < 120; i++) {
      const s = sparkDefs[i], age = t - s.t0; if (age < 0 || age > s.life) continue;
      const k = Math.sin(Math.PI * age / s.life);
      _q.copy(cq).multiply(_q2.setFromAxisAngle(_v.set(0, 0, 1), s.w * age));
      _s.setScalar(Math.max(.001, s.s * Math.pow(k, .7))); _m4.compose(s.p, _q, _s); sparks.setMatrixAt(n++, _m4);
    }
  }
  sparks.count = n; if (n) sparks.instanceMatrix.needsUpdate = true;
}

function updVane(t) {
  finial.visible = t >= EPI0;
  if (finial.visible) {
    const k = lin(EPI0, EPI_T, t);
    finial.position.y = finial.userData.y0 + .5 * (1 - eIn(k)) + .012 * Math.sin(Math.PI * clamp((t - EPI_T) / .08)) * (t > EPI_T ? 1 : 0);
  }
  const on = t >= VANE0;
  vaneAll.visible = vane.visible = on;
  if (on) {
    const k = lin(VANE0, VANE_T, t), dy = .55 * (1 - eIn(k)) + .01 * Math.sin(Math.PI * clamp((t - VANE_T) / .07)) * (t > VANE_T ? 1 : 0);
    vaneAll.position.y = dy; vane.position.y = VANE_Y + dy;
    const ks = lin(VANE_T - .04, VANE_STOP, t);
    let th = vaneTh - 3 * Math.PI * (1 - eOut(ks)) - .6 * (1 - k);
    if (t > VANE_STOP) { const a = t - VANE_STOP; th += .07 * Math.exp(-a * 14) * Math.sin(TAU * 4.5 * a); }
    vane.rotation.set(0, th, 0);
  }
}

export function update(t) {
  updSkin(t);
  updBays(t);
  updNozzle(t);
  updTiles(t);
  updZinc(t);
  updPaint(t);
  updGold(t);
  updVane(t);
  const k = 1 - .85 * nightK(t);
  for (const m of envMats) m.envMapIntensity = m.userData.e0 * k;
}
