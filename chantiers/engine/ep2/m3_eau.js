// ===========================================================================================================
// Module m3_eau — épisode 2, fenêtre 26 → 34.6 s (plans S5 puis S6 de scene2.js), plus le décor « avant » de
// l'extérieur, visible dès l'image 0 : ~120 feuilles mortes, le buisson mort (futur emplacement du sauna) et
// l'ancien dallage fissuré (16 dalles, herbes folles dans les joints).
//
//   0.25 → 2.3  accroche : une rafale fait rouler une douzaine de feuilles
//   26.05/26.35 deux coups de râteau le long du vieux dallage avant, vers la gauche ; toutes les feuilles rejoignent
//               3 tas en tourbillonnant (avant gauche : ratissé ; arrière gauche, au pied du buisson ; à droite,
//               derrière le bassin)
//   26.65       les tas éclatent : une rafale traverse le cadre de S5 de gauche à droite et emporte les feuilles hors
//               de l'île ; le buisson part avec (fini à 26.7, hors champ)
//   26.90/27.05/27.20  le vieux dallage saute en 3 vagues (de la caméra vers le fond) : chaque dalle se fend en 2,
//               les morceaux se soulèvent puis sautent en pivotant, poussière grise, la terre apparaît
//   27.40 → 29.13  24 margelles en grès tombent une à une (un impact toutes les 0.075 s, note montante) : deux
//               poursuites partent du coin avant gauche (le seul coin du bassin dans le cadre de S5), l'une par l'avant
//               puis la droite, l'autre par la gauche puis le fond, et se rejoignent au coin arrière droit ;
//               poussière à chaque dalle
//   29.42       l'échelle chromée tombe contre le mur du fond (x 1.4) et se cale
//   29.46 → 30.40  un sac de jute arrive à droite, bascule et file le long du fond (de droite à gauche) en versant une
//               bande de galets derrière la margelle (visible) ; les autres bordures (allée du sauna, devant de la
//               terrasse) se remplissent en pluie, hors champ ; tous les galets sont figés à partir de 30.4
//   30.40       coupe vers S6 : le bec en cuivre est en place ; 30.45 la vanne rouge tourne ; 30.47 premier jet
//   30.80 → 34.2  le jet frappe le fond, la flaque s'étale, l'eau claire monte (waterLevel de layout) : gouttes,
//               écume, brume, ronds, reflets dansants (caustiques) sur la mosaïque
//   33.96 → 34.12  la vanne se referme, le jet s'amincit, se détache et tombe ; 3 dernières gouttes (34.33, 34.44,
//               34.545), toutes avant la coupe de 34.6
//   ensuite     l'eau reste, avec des vaguelettes en formule fermée ; ondes et ronds quand le canard tombe dans le bain
//               (51.6)
//
// Registre : SH.waterMat (MeshStandardMaterial, émissif COL.waterGlow, intensité 0 : m5 l'allume la nuit — ce module
// ne touche JAMAIS emissiveIntensity), SH.waterSurface (maillage de la surface, ses sommets sont réécrits à chaque
// image par ce module), SH.waterLevel (fonction t → niveau moyen ; convertie en nombre, donne le niveau de l'image
// en cours), SH.waterTint (boîte teintée sous la surface, MeshBasicMaterial, assombrie la nuit par ce module),
// SH.coping (24 margelles), SH.ladder, SH.spout, SH.pebbles, SH.pebbleStrips (rectangles des bordures de galets).
// Lit SH.grassMat (hauteur réelle du sol près du bord de l'île).
// Tout est une fonction pure de t (formules fermées) ; hasard : R(0, 1) au build (après setSeed) ou hr().
// ===========================================================================================================
import { THREE, scene, renderer, M, mk, box, cyl, group, jit, ev, instanced, clamp, lerp, sm, lin, eOut, eIn, eInOut, hr, R, setSeed, V, C } from "../core.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { POOL, SH, COL, WATER_TOP, DUCK, waterLevel, nightK, skinMat, softTex } from "./layout.js";

const TAU = Math.PI * 2, GRAV = 9.8;
const { x0: PX0, x1: PX1, z0: PZ0, z1: PZ1, cx: PCX, cz: PCZ, floor: FY } = POOL;
const TILE_TOP = FY + .025;                       // dessus des carreaux du fond (m2)
const AX = V(1, 0, 0), AY = V(0, 1, 0), AZ = V(0, 0, 1);
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const _o = new THREE.Object3D(), _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler(), _c = new THREE.Color();
const bump = (a, b, t) => { const k = (t - a) / (b - a); return k <= 0 || k >= 1 ? 0 : Math.sin(Math.PI * k); };
const pick = a => a[Math.floor(R(0, a.length)) % a.length];

// ---------------------------------------------------------------- horaires (s)
const T = {
  gust: [.25, 2.3],
  rake: [26.0, 26.74], s1: [26.05, 26.28], s2: [26.35, 26.58],
  burst: 26.65, bush: [26.6, 26.7],
  pave: [26.90, 27.05, 27.20],
  cope0: 27.40, copeDt: .075, copeFall: .11, copeH: .65,
  lad: [29.24, 29.42],
  sackIn: [29.46, 29.62], run: [29.62, 30.30], sackOut: [30.30, 30.40], rain: [29.78, 30.34],
  valve: [30.45, 30.78], gush: 30.47, close: [33.96, 34.12], cut: 34.12,
  drops: [34.33, 34.44, 34.545],                  // toutes avant la coupe de 34.6 (S7 : berceaux du sauna à 34.75)
};
const FREEZE = 30.4;                               // galets figés à partir d'ici

// ---------------------------------------------------------------- sol : hauteur réelle de l'île (bosses près du bord)
let groundMeshes = null;
const _ray = new THREE.Raycaster(), _hits = [];
function groundY(x, z) {
  if (!groundMeshes) { groundMeshes = []; scene.traverse(o => { if (o.isMesh && o.material === SH.grassMat) groundMeshes.push(o); }); }
  if (Math.hypot(x, z) < 4.1 || !groundMeshes.length) return 0;
  _ray.set(_v.set(x, 3, z), _v2.set(0, -1, 0)); _hits.length = 0;
  const h = _ray.intersectObjects(groundMeshes, false, _hits);
  return h.length ? h[0].point.y : 0;
}

// ===========================================================================================================
// PARTICULES DOUCES : poussières, envolées, brume du jet. Une seule InstancedMesh de quads tournés vers la caméra
// dans le shader (aucune lecture de la caméra côté JS), alpha par instance. Chaque bouffée est décrite au build.
const PUFF_N = 320;
let puffMesh, puffAlpha, puffN = 0;
const PUFFS = [];
function buildPuffs() {
  const g = new THREE.PlaneGeometry(1, 1);
  puffAlpha = new THREE.InstancedBufferAttribute(new Float32Array(PUFF_N), 1);
  g.setAttribute("aAlpha", puffAlpha);
  const mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: softTex() } }, transparent: true, depthWrite: false,
    vertexShader: `attribute float aAlpha; varying float vA; varying vec2 vUv; varying vec3 vC;
      void main() {
        vec4 c = modelViewMatrix * instanceMatrix * vec4(0., 0., 0., 1.);
        c.xy += position.xy * length(instanceMatrix[0].xyz);
        gl_Position = projectionMatrix * c; vUv = uv; vA = aAlpha;
        #ifdef USE_INSTANCING_COLOR
          vC = instanceColor;
        #else
          vC = vec3(1.);
        #endif
      }`,
    fragmentShader: `uniform sampler2D map; varying float vA; varying vec2 vUv; varying vec3 vC;
      void main() { float a = texture2D(map, vUv).a * vA; if (a < .004) discard; gl_FragColor = vec4(vC, a); }`,
  });
  puffMesh = instanced(g, mat, PUFF_N);
  puffMesh.renderOrder = 3; puffMesh.receiveShadow = false;
  for (let i = 0; i < PUFF_N; i++) puffMesh.setColorAt(i, _c.set(0xffffff));
}
// bouffée : {t0, p:[x,y,z], v:[vx,vy,vz], drag, rise, s0, s1, life, a0, col}
function addPuff(o) { PUFFS.push({ drag: 4, rise: .15, ...o, col: C(o.col) }); }
function puffWindow() { let a = 1e9, b = -1e9; for (const p of PUFFS) { a = Math.min(a, p.t0); b = Math.max(b, p.t0 + p.life); } return [a, b]; }
function updPuffs(t) {
  puffN = 0;
  for (const p of PUFFS) {
    const a = t - p.t0; if (a < 0 || a > p.life) continue;
    const k = a / p.life, dr = (1 - Math.exp(-p.drag * a)) / p.drag;
    const al = p.a0 * Math.min(1, a / .05) * Math.pow(1 - k, 1.6);
    pushPuff(p.p[0] + p.v[0] * dr, p.p[1] + p.v[1] * dr + p.rise * a, p.p[2] + p.v[2] * dr, lerp(p.s0, p.s1, eOut(k)), al, p.col);
  }
  puffMesh.count = puffN;
  if (puffN) { puffMesh.instanceMatrix.needsUpdate = true; puffMesh.instanceColor.needsUpdate = true; puffAlpha.needsUpdate = true; }
}
function pushPuff(x, y, z, s, a, col) {
  if (puffN >= PUFF_N || a < .004 || s <= 0) return;
  _m4.makeScale(s, s, s).setPosition(x, y, z);
  puffMesh.setMatrixAt(puffN, _m4); puffMesh.setColorAt(puffN, col); puffAlpha.array[puffN] = a; puffN++;
}

// ===========================================================================================================
// FEUILLES MORTES (InstancedMesh, 120) : état de repos (avec la rafale de l'accroche), ratissage / tourbillons vers
// 3 tas, puis envolée. Feuille = losange plié en gouttière (bords relevés), double face.
const NLEAF = 120;
const PILES = [
  { x: -3.12, z: 3.02, tb: 26.65, swirl: 0 },     // avant gauche : ratissé (bas gauche de S5)
  { x: -1.45, z: -2.9, tb: 26.635, swirl: 1.1 },  // arrière gauche, au pied du buisson (hors champ)
  { x: 2.95, z: -1.32, tb: 26.66, swirl: -1.3 },  // droite, derrière le bassin (haut de S5)
];
const WIND = V(1, 0, -.12).normalize();            // rafale de 26.65 : traverse le cadre S5 de gauche à droite
const LEAF_COLS = [0xa4582a, 0xb8702f, 0xc98d3e, 0x8a4e26, 0x9c6b33, 0x7a5230, 0xb5822f, 0x6f4a2c];
let leafMesh, leaves = [], leafState = null, pileMounds = [];
function leafGeometry() {
  const v = [[0, 0, -.5], [.2, .05, -.26], [.28, .075, .04], [.18, .06, .3], [0, .035, .52], [-.18, .06, .3], [-.28, .075, .04], [-.2, .05, -.26], [0, 0, .02]];
  const idx = [0, 1, 8, 1, 2, 8, 2, 3, 8, 3, 4, 8, 0, 8, 7, 7, 8, 6, 6, 8, 5, 5, 8, 4];
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(v.flat(), 3)); g.setIndex(idx);
  g.computeVertexNormals(); return g;
}
// ce qui est posé au sol : 0, ou le dessus du vieux dallage
const onPaving = (x, z) => Math.abs(x) < 2.58 && ((z > -.93 && z < -.43) || (z > 2.23 && z < 2.73));
function leafSpotOk(x, z) {
  if (Math.hypot(x, z) > 4.85) return false;
  if (x > -2.5 && x < 2.32 && z > -.7 && z < 2.5) return false;      // bassin, bâche de m1 (posée sur le bord)
  if (x > -2.72 && x < 2.72 && z > 2.7 && z < 4.45) return false;     // terrasse (m4)
  if (x > -.68 && x < -.02 && z > -1.12 && z < -.48) return false;    // plot du plongeoir (m1)
  return true;
}
function buildLeaves() {
  leafMesh = instanced(leafGeometry(), M(0xffffff, { side: THREE.DoubleSide, roughness: .8 }), NLEAF);
  leafMesh.receiveShadow = true;
  const spots = [];
  const cluster = (n, cx, cz, r0, r1) => { let k = 0, guard = 0; while (k < n && guard++ < 4000) { const a = R(0, TAU), r = Math.sqrt(R(r0 * r0, r1 * r1)), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; if (leafSpotOk(x, z)) { spots.push([x, z]); k++; } } };
  cluster(20, -4.3, -1.4, .25, 1.35);               // sous l'arbre mort
  cluster(18, -1.6, -3.2, .3, 1.15);                // autour du buisson
  cluster(14, -3.15, 2.85, .2, 1.0);                // sol avant gauche (ratissé en S5)
  for (let i = 0; i < 7; i++) spots.push([R(-2.3, .6), R(2.52, 2.7)]);        // sur le dallage avant
  for (let i = 0; i < 7; i++) spots.push([R(-.0, 2.4), R(-.9, -.72)]);        // sur le dallage arrière (hors bâche)
  cluster(14, 2.3, -1.8, .2, 1.3);                  // derrière le bassin, à droite
  cluster(NLEAF - spots.length, 0, 0, 2.6, 4.8);    // le reste, au hasard
  for (let i = 0; i < NLEAF; i++) {
    const [x, z] = spots[i], s = R(.15, .23);
    const y = onPaving(x, z) ? .068 : groundY(x, z) + .008;
    // tas le plus proche ; le tas avant gauche prend aussi les feuilles du dallage avant
    let pile = 0, best = 1e9;
    PILES.forEach((p, j) => { const d = Math.hypot(x - p.x, z - p.z) * (j === 0 ? .8 : 1); if (d < best) { best = d; pile = j; } });
    const P = PILES[pile], a = R(0, TAU), rr = Math.sqrt(R(0, 1)) * .33, hgt = Math.sqrt(Math.max(0, 1 - (rr / MOUND_R) ** 2));
    const L = {
      x, y, z, yaw: R(0, TAU), tx: R(-.18, .18), tz: R(-.18, .18), s, w: R(.8, 1.15), pile,
      // cible dans le tas (monticule)
      px: P.x + Math.cos(a) * rr, pz: P.z + Math.sin(a) * rr, py: .015 + hgt * MOUND_H + R(0, .03), pyaw: R(0, TAU), ptx: R(-.6, .6), ptz: R(-.6, .6),
      // envolée en tourbillon : centre emporté par la rafale, rayon qui s'ouvre, rotation autour de l'axe vertical
      tb: P.tb + R(0, .06), life: R(1.0, 1.45), spin: R(7, 14) * (R(0, 1) < .5 ? -1 : 1), ax: V(R(-1, 1), R(-1, 1), R(-1, 1)).normalize(),
      vr: R(.7, 1.6), vu: R(1.6, 3.4), vw: R(2.6, 3.8), om: R(4, 7) * (pile === 2 ? -1 : 1), ang: a, r0: rr,
    };
    // rassemblement : synchronisé sur les coups de râteau pour le tas avant gauche, étalé pour les autres.
    // Les feuilles du dallage avant passent d'abord par HEAP (poussées par le 1er coup quand la tête arrive à leur x).
    const [h0, h1] = T.s2;
    if (pile === 0 && x > HEAP[0] && z > 2.0 && z < 2.8) {
      const S = STROKES[0], u = clamp((S.a[0] - x) / (S.a[0] - S.b[0]));
      L.g0 = lerp(S.t[0], S.t[1], u * .8); L.g1 = S.t[1] + R(-.01, .03);
      L.wx = HEAP[0] + R(-.16, .12); L.wz = HEAP[1] + R(-.2, .2); L.wy = .07 + R(0, .05);
      L.h0 = h0 + R(0, .05); L.h1 = h1 + R(-.02, .02);
    } else if (pile === 0) { L.g0 = h0 + R(0, .08); L.g1 = h1 + R(-.03, .02); }
    else { L.g0 = R(26.03, 26.2); L.g1 = Math.min(26.62, L.g0 + R(.3, .42)); }
    L.col = pick(LEAF_COLS);
    leafMesh.setColorAt(i, _c.set(L.col).offsetHSL(R(-.015, .015), R(-.05, .05), R(-.04, .04)));
    leaves.push(L);
  }
  // une douzaine de feuilles roulent dans la rafale de l'accroche (vers la gauche du plan d'ouverture)
  const gustDir = V(-.81, 0, .59);
  for (let n = 0, i = 0; n < 12 && i < NLEAF; i++) {
    const L = leaves[i * 7 % NLEAF]; if (L.gust || onPaving(L.x, L.z)) continue;
    const d = R(.45, 1.1), x0 = L.x - gustDir.x * d, z0 = L.z - gustDir.z * d;
    if (!leafSpotOk(x0, z0)) continue;
    L.gust = { x0, z0, t0: R(T.gust[0], .9), dur: R(.8, 1.3), hops: Math.floor(R(2, 5)), spin: R(2, 5) * (R(0, 1) < .5 ? -1 : 1) }; n++;
  }
  leafMesh.count = NLEAF; leafMesh.instanceColor.needsUpdate = true;
  // monticules sous les tas (donnent du volume aux tas vus de loin), couleur feuille, bosselés
  for (const P of PILES) {
    const g = jit(new THREE.IcosahedronGeometry(MOUND_R, 1), .05); g.scale(1, MOUND_H / MOUND_R, 1);
    const pos = g.attributes.position; for (let i = 0; i < pos.count; i++) if (pos.getY(i) < 0) pos.setY(i, pos.getY(i) * .1);
    g.computeVertexNormals();
    const m = mk(g, M(0x94582a, { roughness: .95 }), P.x, 0, P.z); m.castShadow = false; m.visible = false; pileMounds.push(m);
    // poussière brune au moment où le tas éclate
    for (let j = 0; j < 7; j++) {
      const a = j / 7 * TAU + R(-.3, .3);
      addPuff({ t0: P.tb + R(0, .04), p: [P.x + Math.cos(a) * .2, .1, P.z + Math.sin(a) * .2], v: [Math.cos(a) * R(.8, 1.4) + WIND.x * .8, R(.3, .7), Math.sin(a) * R(.8, 1.4) + WIND.z * .8], s0: .14, s1: R(.4, .6), life: R(.5, .7), a0: .38, col: 0xa48058 });
    }
  }
}
const MOUND_R = .3, MOUND_H = .13;
// pose d'une feuille à l'instant t (dans _o) ; false = invisible
function leafPose(L, t) {
  let x = L.x, y = L.y, z = L.z, s = L.s;
  _e.set(L.tx, L.yaw, L.tz); _q.setFromEuler(_e);
  if (L.gust && t < L.gust.t0 + L.gust.dur) {      // accroche : petits bonds dans la rafale
    const G = L.gust, k = clamp((t - G.t0) / G.dur), e = 1 - (1 - k) * (1 - k);
    x = lerp(G.x0, L.x, e); z = lerp(G.z0, L.z, e);
    y += .07 * Math.abs(Math.sin(Math.PI * G.hops * e)) * (1 - k);
    _q2.setFromAxisAngle(AY, G.spin * (1 - e)); _q.premultiply(_q2);
    if (k > 0 && k < 1) { _q2.setFromAxisAngle(AX, .5 * Math.sin(Math.PI * G.hops * e) * (1 - k)); _q.multiply(_q2); }
  }
  if (t >= L.g0) {                                   // rassemblement en tas
    const k = eInOut(lin(L.g0, L.g1, t)), P = PILES[L.pile];
    if (P.swirl) {                                   // tourbillon : interpolation polaire autour du tas
      const a0 = Math.atan2(z - P.z, x - P.x), r0 = Math.hypot(x - P.x, z - P.z);
      const a1 = Math.atan2(L.pz - P.z, L.px - P.x), r1 = Math.hypot(L.px - P.x, L.pz - P.z);
      let da = a1 - a0; da -= TAU * Math.round(da / TAU); da += P.swirl * TAU;
      const a = a0 + da * k, r = lerp(r0, r1, k);
      x = P.x + Math.cos(a) * r; z = P.z + Math.sin(a) * r;
      y = lerp(y, L.py, k) + .22 * Math.sin(Math.PI * k);
    } else if (L.wx !== undefined) {                 // râteau, 2 temps : vers le petit tas HEAP, puis vers le tas
      const k2 = eInOut(lin(L.h0, L.h1, t));
      x = lerp(lerp(x, L.wx, k), L.px, k2); z = lerp(lerp(z, L.wz, k), L.pz, k2);
      y = lerp(lerp(y, L.wy, k), L.py, k2) + .05 * Math.sin(Math.PI * k) + .06 * Math.sin(Math.PI * k2);
    } else {                                         // râteau : glisse en ligne droite, petit soulèvement
      x = lerp(x, L.px, k); z = lerp(z, L.pz, k); y = lerp(y, L.py, k) + .06 * Math.sin(Math.PI * k);
    }
    _e.set(lerp(L.tx, L.ptx, k), lerp(L.yaw, L.pyaw, k) + 3 * Math.sin(Math.PI * k) * (P.swirl ? 1 : .3), lerp(L.tz, L.ptz, k)); _q.setFromEuler(_e);
  }
  if (t >= L.tb) {                                   // envolée : tourbillon emporté par la rafale, la feuille rétrécit à la fin
    const a = t - L.tb; if (a >= L.life) return false;
    const P = PILES[L.pile], dr = (1 - Math.exp(-2.5 * a)) / 2.5;
    const ang = L.ang + L.om * dr, r = L.r0 + L.vr * dr;
    x = P.x + Math.cos(ang) * r + WIND.x * L.vw * eIn(Math.min(1, a / .25)) * a;
    z = P.z + Math.sin(ang) * r + WIND.z * L.vw * eIn(Math.min(1, a / .25)) * a;
    y = L.py + L.vu * dr + .35 * a;
    _q2.setFromAxisAngle(L.ax, L.spin * a); _q.multiply(_q2);
    s *= 1 - eIn(clamp((a / L.life - .6) / .4));
  }
  _o.position.set(x, y, z); _o.quaternion.copy(_q); _o.scale.set(s * L.w, s, s);
  return true;
}
function updLeaves(t) {
  // états figés : avant la rafale de l'accroche, entre la rafale et le râteau, après l'envolée
  const st = t < T.gust[0] ? "pre" : t < T.gust[1] + .1 ? "live" : t < 26.0 ? "rest" : t < 28.0 ? "live" : "post";
  if (st === leafState && st !== "live") return;
  leafState = st;
  if (st === "post") { leafMesh.count = 0; return; }
  leafMesh.count = NLEAF;
  for (let i = 0; i < NLEAF; i++) {
    if (leafPose(leaves[i], t)) { _o.updateMatrix(); leafMesh.setMatrixAt(i, _o.matrix); } else leafMesh.setMatrixAt(i, ZERO);
  }
  leafMesh.instanceMatrix.needsUpdate = true;
}
function updPileMounds(t) {
  PILES.forEach((P, j) => {
    const m = pileMounds[j], grow = sm(26.15, 26.58, t), gone = lin(P.tb, P.tb + .08, t);
    m.visible = grow > .01 && gone < 1;
    if (!m.visible) return;
    const k = grow * (1 - gone);
    m.scale.set(Math.max(.001, k), Math.max(.001, k * (1 + 1.5 * gone)), Math.max(.001, k));
  });
}

// ---------------------------------------------------------------- buisson mort (arrière gauche, futur sauna)
let bush;
const BUSH = V(-1.6, 0, -3.2);
function buildBush() {
  bush = group(BUSH.x, 0, BUSH.z);
  const twigs = [], tufts = [];
  const stick = (p0, p1, r0, r1) => {
    const d = _v.subVectors(p1, p0), L = d.length(), g = new THREE.CylinderGeometry(r1, r0, L, 4, 1);
    g.translate(0, L / 2, 0); g.applyQuaternion(_q.setFromUnitVectors(AY, d.normalize())); g.translate(p0.x, p0.y, p0.z); twigs.push(g);
  };
  const tuft = (p, r) => { const g = jit(new THREE.IcosahedronGeometry(r, 0), r * .25); g.translate(p.x, p.y, p.z); tufts.push(g); };
  for (let i = 0; i < 13; i++) {
    const a = i / 13 * TAU + R(-.25, .25), el = R(.4, 1.2), L = R(.4, .66);
    const dir = V(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el));
    const p0 = V(R(-.06, .06), -.02, R(-.06, .06)), p1 = p0.clone().addScaledVector(dir, L);
    stick(p0, p1, .024, .009);
    for (let j = 0; j < 3; j++) {
      const q = p0.clone().lerp(p1, R(.35, .85)), d2 = dir.clone().add(V(R(-.9, .9), R(-.1, .6), R(-.9, .9))).normalize();
      const q1 = q.clone().addScaledVector(d2, R(.14, .3)); stick(q, q1, .009, .004);
      if (R(0, 1) < .55) tuft(q1, R(.04, .07));
    }
    tuft(p1, R(.05, .085));
  }
  const tw = mk(mergeGeometries(twigs), M(0x5f4b3a, { roughness: .95 }), 0, 0, 0, bush);
  const tf = mk(mergeGeometries(tufts), M(0x8c6234, { roughness: .9 }), 0, 0, 0, bush);
  tw.receiveShadow = tf.receiveShadow = false;
  bush.rotation.y = R(0, TAU);
}
function updBush(t) {
  bush.visible = t < T.bush[1];
  if (!bush.visible) return;
  const a = clamp((t - T.bush[0]) / (T.bush[1] - T.bush[0]));
  // arraché et emporté par la rafale (hors champ en S5) ; sinon un léger frisson dans le vent de l'accroche
  const sway = t < 3 ? .05 * Math.sin(9 * t) * bump(.3, 2.6, t) : 0;
  bush.position.set(BUSH.x + WIND.x * 1.5 * a, .9 * a * a, BUSH.z + WIND.z * 1.5 * a);
  bush.rotation.set(sway + 1.5 * a, bush.rotation.y, .03 * Math.sin(7 * t) * bump(.3, 2.6, t) - 2 * a);
  bush.scale.setScalar(Math.max(.001, 1 - eIn(a)));
}

// ---------------------------------------------------------------- râteau (deux coups vers le tas avant gauche)
let rake;
// coups : la tête va de a vers b (la traction), le manche pointe dans le sens de la traction. Les deux coups longent
// le vieux dallage avant vers la gauche (la tête de 0.52 reste entre z 2.21 et 2.73 : la terrasse de m4 commence à
// z 2.755) ; le 1er pousse les feuilles en un petit tas (HEAP), le 2e emmène ce tas jusqu'au tas avant gauche ;
// puis le râteau file hors champ vers la gauche.
const STROKES = [{ t: T.s1, a: [-.45, 2.47], b: [-1.95, 2.47] }, { t: T.s2, a: [-1.55, 2.47], b: [-2.9, 2.5] }];
const HEAP = [-2.12, 2.47];
const rakeY = (x, z) => z > 2.2 && z < 2.76 ? lerp(.016, .076, sm(-2.64, -2.56, x)) : .016;   // sur le dallage ou sur le sol
function buildRake() {
  rake = group();
  const wood = M(0xc0915a, { roughness: .7 }), steel = M(0x56705a, { roughness: .45, metalness: .45 });
  const ang = .62, L = 1.35;                          // manche relevé de ~36°, vers +z local (sens de traction)
  const h = cyl(.019, .019, L, 6, wood, 0, .075 + Math.sin(ang) * L / 2, .02 + Math.cos(ang) * L / 2, rake); h.rotation.x = Math.PI / 2 - ang;
  box(.52, .04, .055, steel, 0, .075, 0, rake);
  box(.07, .05, .08, steel, 0, .085, .03, rake);
  for (let i = 0; i < 8; i++) { const tn = box(.014, .1, .014, steel, -.217 + .062 * i, .03, -.012, rake); tn.rotation.x = -.35; }
  rake.visible = false;
}
function updRake(t) {
  rake.visible = t >= T.rake[0] && t < T.rake[1];
  if (!rake.visible) return;
  // position de la tête et direction de traction, en continu entre les deux coups
  let hx, hz, dx, dz, lift = 0;
  const sA = STROKES[0], sB = STROKES[1];
  const pose = (S, k) => [lerp(S.a[0], S.b[0], k), lerp(S.a[1], S.b[1], k), S.b[0] - S.a[0], S.b[1] - S.a[1]];
  if (t < sA.t[0]) { [hx, hz, dx, dz] = pose(sA, 0); lift = .12 * (1 - lin(T.rake[0], sA.t[0], t)); }
  else if (t < sA.t[1]) [hx, hz, dx, dz] = pose(sA, eInOut(lin(sA.t[0], sA.t[1], t)));
  else if (t < sB.t[0]) {                             // retour en l'air vers le départ du 2e coup
    const k = eInOut(lin(sA.t[1], sB.t[0], t)), p1 = pose(sA, 1), p2 = pose(sB, 0);
    hx = lerp(p1[0], p2[0], k); hz = lerp(p1[1], p2[1], k); dx = lerp(p1[2], p2[2], k); dz = lerp(p1[3], p2[3], k); lift = .16 * Math.sin(Math.PI * k);
  } else if (t < sB.t[1]) [hx, hz, dx, dz] = pose(sB, eInOut(lin(sB.t[0], sB.t[1], t)));
  else {                                              // sortie : glisse vers la gauche (hors champ) en se soulevant
    const k = eIn(lin(sB.t[1] + .02, T.rake[1], t));
    [hx, hz, dx, dz] = pose(sB, 1); hx -= 1.8 * k; lift = .3 * k;
  }
  const scr = (t > sA.t[0] && t < sA.t[1]) || (t > sB.t[0] && t < sB.t[1]) ? .006 * Math.sin(t * 95) : 0;   // grattage
  rake.position.set(hx, rakeY(hx, hz) + lift + scr, hz);
  rake.rotation.set(-.25 * lift, Math.atan2(dx, dz), .4 * lift);
  rake.scale.setScalar(Math.max(.001, 1 - eIn(lin(T.rake[1] - .06, T.rake[1], t))));
}

// ===========================================================================================================
// VIEUX DALLAGE FISSURÉ : 16 dalles (8 au fond z -0.68, 8 devant z 2.48), chacune en 2 morceaux le long d'une
// fissure (avec parfois un coin cassé), certaines de travers ; terre sombre dessous (visible dans les joints, puis
// quand les dalles sautent) ; touffes d'herbes folles dans les joints. Tant que rien ne bouge : un seul maillage.
let paveAll, paveSlabs = [], soilAll, soils = [], weedMesh, weeds = [], paveState = null;
function pieceGeometry(poly) {
  const sh = new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: .06, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);                            // forme (x, -z) -> monde (x, épaisseur, z)
  return g;
}
const colorize = (g, col) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; } g.setAttribute("color", new THREE.BufferAttribute(a, 3)); return g; };
function buildPaving() {
  const mat = M(0xffffff, { vertexColors: true, roughness: .95 });
  const soilMat = skinMat(0x4d3f2c, [], { roughness: 1 });
  const all = [], soilG = [];
  const order = [];
  for (const [row, zc] of [[0, -.68], [1, 2.48]]) for (let k = 0; k < 8; k++) {
    const cx = -2.275 + .65 * k, yaw = R(-.045, .045), tilt = R(0, 1) < .45 ? R(-.035, .035) : 0, roll = R(0, 1) < .3 ? R(-.03, .03) : 0;
    // fissure de travers d'un grand bord à l'autre (z local de -.25 à .25), avec 3 crans
    const xa = R(-.15, .15), xb = R(-.15, .15), crack = [[xa, -.25]];
    for (let j = 1; j < 4; j++) crack.push([lerp(xa, xb, j / 4) + R(-.05, .05), -.25 + .125 * j]);
    crack.push([xb, .25]);
    const off = (c, d) => c.map(([x, z]) => [x + d, z]);
    const cut = R(0, 1) < .5 ? R(.035, .07) : 0;          // coin ébréché
    const A = [[-.31, -.25], ...off(crack, -.004), [-.31, .25]];
    const B = [[.31, -.25], [.31, .25], ...off(crack, .004).reverse()];
    if (cut) { if (R(0, 1) < .5) A.splice(A.length - 1, 1, [-.31 + cut, .25], [-.31, .25 - cut]); else B.splice(1, 1, [.31, .25 - cut], [.31 - cut, .25]); }
    const slab = { row, k, cx, cz: zc, pieces: [] };
    const qs = new THREE.Quaternion().setFromEuler(_e.set(tilt, yaw, roll));
    for (const [pi, poly] of [[0, A], [1, B]]) {
      let gx = 0, gz = 0; for (const [x, z] of poly) { gx += x; gz += z; } gx /= poly.length; gz /= poly.length;
      const g = pieceGeometry(poly); g.translate(-gx, -.03, -gz);
      const col = C(0x9a968c).offsetHSL(R(-.01, .01), R(-.03, .02), R(-.07, .04));
      colorize(g, col);
      // le morceau B est un peu affaissé et basculé le long de la fissure : la cassure se lit
      const qp = qs.clone(); if (pi) qp.multiply(_q2.setFromAxisAngle(V(xb - xa, 0, .5).normalize(), R(-.05, .05)));
      const pos = V(gx, 0, gz).applyQuaternion(qs).add(V(cx, .03 - (pi ? R(.003, .008) : 0) - Math.abs(tilt) * .2, zc));
      const m = new THREE.Mesh(g, mat); m.position.copy(pos); m.quaternion.copy(qp); m.castShadow = m.receiveShadow = true; m.visible = false; scene.add(m);
      const ga = g.clone(); ga.applyQuaternion(qp); ga.translate(pos.x, pos.y, pos.z); all.push(ga);
      slab.pieces.push({ m, pos, q: qp, side: pi ? 1 : -1, crackDir: V(xb - xa, 0, .5).normalize().applyQuaternion(qs) });
    }
    // terre sous la dalle (sur le sol seulement, pas sur le haut du mur)
    const z0 = row ? 2.32 : zc - .27, z1 = row ? zc + .27 : -.52;
    const sg = new THREE.PlaneGeometry(.67, z1 - z0); sg.rotateX(-Math.PI / 2); sg.translate(cx, .0015, (z0 + z1) / 2);
    soilG.push(sg); const sm_ = new THREE.Mesh(sg, soilMat); sm_.receiveShadow = true; sm_.visible = false; scene.add(sm_); soils.push(sm_);
    paveSlabs.push(slab); order.push(slab);
  }
  paveAll = mk(mergeGeometries(all), mat, 0, 0, 0);
  soilAll = new THREE.Mesh(mergeGeometries(soilG), soilMat); soilAll.receiveShadow = true; scene.add(soilAll);
  // vagues de casse : de la caméra S5 (avant gauche) vers le fond à droite
  const cam = [-6.6, 6.9];
  order.sort((a, b) => Math.hypot(a.cx - cam[0], a.cz - cam[1]) - Math.hypot(b.cx - cam[0], b.cz - cam[1]));
  order.forEach((s, i) => { const g = i < 5 ? 0 : i < 10 ? 1 : 2; s.tb = T.pave[g] + .022 * (g === 0 ? i : g === 1 ? i - 5 : i - 10); s.group = g; });
  for (const s of paveSlabs) for (const p of s.pieces) {
    // 1) la fissure se soulève en V (chaque morceau pivote autour de la fissure), 2) les morceaux sautent vers
    // l'extérieur du bassin en s'écartant, tournent sur eux-mêmes et rétrécissent
    const out = s.row ? 1 : -1;
    p.tent = R(.3, .42);
    p.v = V(p.side * R(.25, .5) + R(-.1, .1), R(1.5, 2.0), out * R(.2, .45));
    p.w = R(6, 10) * (R(0, 1) < .5 ? -1 : 1);
    p.ax = V(R(-1, 1), R(-.3, .3), R(-1, 1)).normalize();
    p.life = R(.34, .42);
  }
  // poussière grise
  for (const s of paveSlabs) for (let j = 0; j < 4; j++) {
    const a = R(0, TAU);
    addPuff({ t0: s.tb + R(0, .05), p: [s.cx + R(-.28, .28), .05, s.cz + R(-.2, .2)], v: [Math.cos(a) * R(.5, 1), R(.15, .4), Math.sin(a) * R(.5, 1)], s0: .1, s1: R(.34, .46), life: R(.5, .7), a0: .32, col: 0xb3ada2 });
  }
  // herbes folles : touffes de brins (une seule géométrie fusionnée, instanciée)
  const blades = [];
  for (let b = 0; b < 6; b++) {
    const h = R(.07, .14), a = b / 6 * TAU + R(-.3, .3), lean = R(.2, .55), g = new THREE.CylinderGeometry(0, .008, h, 3, 1);
    g.translate(0, h / 2, 0); g.applyQuaternion(_q.setFromAxisAngle(V(Math.cos(a), 0, -Math.sin(a)), lean)); g.translate(Math.sin(a) * .01, 0, Math.cos(a) * .01);
    blades.push(g);
  }
  weedMesh = instanced(mergeGeometries(blades), M(0xffffff, { roughness: .85 }), 40);
  weedMesh.receiveShadow = true;
  const wc = [0x6e7c34, 0x7f8d3c, 0x5c6b2b, 0x8f9446, 0x667a30];
  const addWeed = (x, z, tb) => { weeds.push({ x, z, y: groundY(x, z), s: R(.75, 1.35), yaw: R(0, TAU), tb }); weedMesh.setColorAt(weeds.length - 1, _c.set(pick(wc)).offsetHSL(0, 0, R(-.04, .04))); };
  for (const zc of [-.68, 2.48]) for (let j = 0; j < 7; j++) {
    const x = -1.95 + .65 * j, sl = paveSlabs.filter(s => s.cz === zc && Math.abs(s.cx - x) < .4), tb = Math.min(...sl.map(s => s.tb));
    if (R(0, 1) < .8) addWeed(x + R(-.01, .01), zc + R(-.2, .2), tb);
    if (R(0, 1) < .35) addWeed(x + R(-.01, .01), zc + R(-.2, .2), tb);
  }
  for (const s of paveSlabs) if (R(0, 1) < .4) addWeed(s.cx + R(-.25, .25), s.cz + (s.row ? .265 : -.265), s.tb);   // bord extérieur
  weedMesh.count = weeds.length; weedMesh.instanceColor.needsUpdate = true;
}
function updPaving(t) {
  // terre : un seul maillage tant que rien ne bouge, puis bande par bande jusqu'à la pose de la margelle au-dessus
  soilAll.visible = t < T.pave[0];
  soils.forEach((m, i) => { m.visible = t >= T.pave[0] && t < paveSoilEnd[i]; });
  const st = t < T.pave[0] ? "rest" : t < 27.95 ? "live" : "post";
  if (st === paveState && st !== "live") return;
  paveState = st;
  paveAll.visible = st === "rest";
  for (const s of paveSlabs) for (const p of s.pieces) p.m.visible = false;
  if (st === "live") for (const s of paveSlabs) for (const p of s.pieces) {
    const a = t - s.tb, m = p.m;
    if (a < 0) { m.visible = true; m.position.copy(p.pos); m.quaternion.copy(p.q); m.scale.setScalar(1); continue; }
    if (a >= p.life) continue;
    m.visible = true;
    const k = Math.min(1, a / TENT), b = Math.max(0, a - TENT);
    // V de la fissure (rotation autour de l'axe de la fissure, le bord cassé monte), puis vol balistique
    m.quaternion.copy(p.q).premultiply(_q.setFromAxisAngle(p.crackDir, -p.side * p.tent * eOut(k)));
    if (b > 0) m.quaternion.premultiply(_q.setFromAxisAngle(p.ax, p.w * b));
    m.position.set(p.pos.x + p.v.x * b, p.pos.y + .05 * eOut(k) + p.v.y * b - .5 * GRAV * b * b, p.pos.z + p.v.z * b);
    m.scale.setScalar(Math.max(.001, 1 - eIn(clamp((a - p.life * .3) / (p.life * .7)))));
  }
}
const TENT = .06;                                    // durée du soulèvement en V avant le saut
function updWeeds(t) {                               // herbes folles : ondulent dans le vent, s'en vont avec leur dalle
  if (t >= 27.6) { weedMesh.count = 0; return; }
  weedMesh.count = weeds.length;
  weeds.forEach((w, i) => {
    const k = 1 - eIn(lin(w.tb, w.tb + .14, t));
    const sway = .06 * Math.sin(2.1 * t + w.yaw * 3);
    _o.position.set(w.x, w.y + .02 * (1 - k), w.z); _o.rotation.set(sway, w.yaw, 0); _o.scale.set(w.s * Math.max(.001, k), w.s * Math.max(.001, k), w.s * Math.max(.001, k));
    _o.updateMatrix(); weedMesh.setMatrixAt(i, _o.matrix);
  });
  weedMesh.instanceMatrix.needsUpdate = true;
}
const paveSoilEnd = new Array(16).fill(99);          // rempli par buildCoping (heure de pose de la margelle au-dessus)

// ===========================================================================================================
// MARGELLES EN GRÈS (24) : coordonnées du blockout ; profil à nez arrondi côté bassin (débord de 5 cm).
// Deux poursuites partent du coin avant gauche et se rejoignent au coin arrière droit (une dalle / 0.075 s en tout).
let copeSlabs = [], copeMat;
function copingGeometry(len) {
  const D = .55, H = .08, r = H / 2, sh = new THREE.Shape();
  sh.moveTo(0, 0); sh.lineTo(D - r, 0);
  for (let i = 1; i <= 4; i++) { const a = -Math.PI / 2 + i * Math.PI / 4; sh.lineTo(D - r + r * Math.cos(a), r + r * Math.sin(a)); }
  sh.lineTo(.012, H); sh.lineTo(0, H - .012); sh.lineTo(0, 0);
  const g = new THREE.ExtrudeGeometry(sh, { depth: len, bevelEnabled: false });
  g.rotateY(-Math.PI / 2);                            // travers (0 = arrière -> D = nez) -> +z ; extrusion -> -x
  g.translate(len / 2, -H / 2, -D / 2);
  return g;
}
function buildCoping() {
  copeMat = M(0xffffff, { vertexColors: true, roughness: .88 });
  const S = [];
  // [x, z, rotation.y (nez vers le bassin), longueur]
  for (let k = 0; k < 8; k++) S.push({ id: `B${k}`, x: -2.275 + .65 * k, z: -.625, ry: 0, len: .63 });
  for (let k = 0; k < 8; k++) S.push({ id: `F${k}`, x: -2.275 + .65 * k, z: 2.425, ry: Math.PI, len: .63 });
  for (let k = 0; k < 4; k++) S.push({ id: `R${k}`, x: 2.325, z: -.05 + .625 * k, ry: -Math.PI / 2, len: .6 });
  for (let k = 0; k < 4; k++) S.push({ id: `L${k}`, x: -2.325, z: -.05 + .625 * k, ry: Math.PI / 2, len: .6 });
  const byId = Object.fromEntries(S.map(s => [s.id, s]));
  // poursuite A : avant (gauche -> droite) puis bout droit (avant -> fond) ; poursuite B : bout gauche (avant -> fond) puis fond
  const chA = ["F0", "F1", "F2", "F3", "F4", "F5", "F6", "F7", "R3", "R2", "R1", "R0"];
  const chB = ["L3", "L2", "L1", "L0", "B0", "B1", "B2", "B3", "B4", "B5", "B6", "B7"];
  const seq = []; for (let i = 0; i < 12; i++) seq.push(chA[i], chB[i]);
  seq.forEach((id, n) => {
    const s = byId[id], col = C(COL.sand[n % 3]).offsetHSL(R(-.008, .008), R(-.03, .03), R(-.025, .025));
    const g = colorize(copingGeometry(s.len), col);
    const m = new THREE.Mesh(g, copeMat); m.castShadow = m.receiveShadow = true; m.visible = false; scene.add(m);
    s.m = m; s.n = n; s.ti = T.cope0 + T.copeDt * n;                  // instant de l'impact
    s.tilt = V(R(-.12, .12), R(-.2, .2), R(-.12, .12));
    copeSlabs.push(s);
    ev(s.ti, "dalle", { f: +(147 * Math.pow(2, n / 10)).toFixed(1), v: .7 });
    // poussière de grès autour de la dalle
    for (let j = 0; j < 6; j++) {
      const a = j / 6 * TAU + R(-.3, .3), c = Math.cos(a), sn = Math.sin(a);
      addPuff({ t0: s.ti + R(0, .03), p: [s.x + c * .3, .04, s.z + sn * .3], v: [c * R(.7, 1.1), R(.08, .2), sn * R(.7, 1.1)], s0: .08, s1: R(.22, .3), life: R(.4, .55), a0: .4, col: 0xe8dcc2 });
    }
    // la terre de l'ancien dallage disparaît sous la margelle qui la recouvre
    if (id[0] === "B" || id[0] === "F") paveSoilEnd[(id[0] === "B" ? 0 : 8) + +id.slice(1)] = s.ti;
  });
  SH.coping = copeSlabs.map(s => s.m);               // posées : centre (x, .04, z), dessus à y = .08, rotation.y = sens du nez
}
function updCoping(t) {
  for (const s of copeSlabs) {
    const m = s.m, a = t - s.ti;
    m.visible = a >= -T.copeFall;
    if (!m.visible) continue;
    let y = .04, rx = 0, ry = s.ry, rz = 0;
    if (a < 0) {                                       // chute (accélérée) avec un léger dévers qui se redresse
      const u = 1 + a / T.copeFall; y += T.copeH * (1 - u * u);
      const k = 1 - u; rx = s.tilt.x * k; ry += s.tilt.y * k; rz = s.tilt.z * k;
    } else if (a < .1) y += .018 * Math.sin(Math.PI * a / .1);   // petit rebond lourd
    m.position.set(s.x, y, s.z); m.rotation.set(rx, ry, rz);
  }
}

// ===========================================================================================================
// ÉCHELLE CHROMÉE (x 1.4, mur du fond) : 2 mains courantes cintrées qui plongent dans le bassin et s'ancrent dans la
// margelle, 3 marches inox, 2 entretoises vers le mur. Elle tombe, se cale (petit rebond, vibration amortie).
let ladder, chromeMat, envTex;
const LAD = V(1.4, 0, PZ0);
function buildLadder() {
  ladder = group(LAD.x, 0, LAD.z);
  chromeMat = M(0xe9eef2, { metalness: .92, roughness: .16, envMap: envTex, envMapIntensity: 1.1 });
  const step = M(0xd5dade, { metalness: .7, roughness: .3, envMap: envTex });
  const tread = M(0x6b7378, { roughness: .6 });
  for (const sx of [-.22, .22]) {
    const pts = [[.105, -.93], [.105, -.4], [.105, .18], [.09, .3], [.03, .4], [-.05, .43], [-.14, .41], [-.21, .33], [-.24, .22], [-.245, .085]].map(([z, y]) => V(sx, y, z));
    const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
    const rail = mk(new THREE.TubeGeometry(curve, 56, .027, 8, false), chromeMat, 0, 0, 0, ladder);
    rail.receiveShadow = false;
    const foot = cyl(.05, .05, .012, 12, chromeMat, sx, .086, -.245, ladder); foot.castShadow = false;   // rosace dans la margelle
    for (const y of [-.86, -.05]) { const st = cyl(.012, .012, .1, 6, chromeMat, sx, y, .055, ladder); st.rotation.x = Math.PI / 2; st.castShadow = false; }
  }
  for (const y of [-.72, -.42, -.12]) { box(.44, .028, .12, step, 0, y, .09, ladder).castShadow = true; box(.4, .004, .1, tread, 0, y + .016, .09, ladder).castShadow = false; }
  ladder.visible = false;
}
function updLadder(t) {
  const [t0, ti] = T.lad;
  ladder.visible = t >= t0;
  if (!ladder.visible) return;
  let y = 0, rx = 0, rz = 0;
  if (t < ti) { const u = (t - t0) / (ti - t0); y = 2.6 * (1 - u * u); rz = .06 * (1 - u); }
  else { const a = t - ti; y = .03 * Math.sin(Math.PI * Math.min(1, a / .09)) * (a < .09 ? 1 : 0); rx = .025 * Math.exp(-a * 9) * Math.sin(a * 55); }
  ladder.position.set(LAD.x, y, LAD.z); ladder.rotation.set(rx, 0, rz);
}

// ===========================================================================================================
// SAC DE JUTE ET GALETS. Le sac arrive au coin arrière droit, bascule (gueule vers l'arrière et le bas) et file vers la
// gauche le long du fond en versant une bande de galets (partie visible en S5) ; il se dégonfle puis s'en va.
// Les bordures hors champ (fin de la bande du fond, allée du sauna, devant de la terrasse) tombent en pluie au même
// moment. Bordures de 0.30–0.35 m : voir SH.pebbleStrips. Tout est figé à partir de 30.4 s.
const STRIPS = {
  back: { x0: -2.6, x1: 2.6, z0: -1.25, z1: -.93 },          // derrière les margelles du fond (relie l'allée)
  pathL: { x0: -2.27, x1: -1.93, z0: -1.98, z1: -1.27 },     // allée du sauna (bordure gauche)
  pathR: { x0: -1.27, x1: -.93, z0: -1.98, z1: -1.27 },      // allée du sauna (bordure droite)
  deck: { x0: -2.9, x1: 2.9, z0: 4.38, z1: 4.7 },            // devant de la terrasse
};
const SACK_Y = .5, SACK_Z = -1.09, SACK_X0 = 2.75, SACK_X1 = -.95;   // centre du sac pendant la course
const SACK_S = 1.05, SACK_TILT = -2.1;                         // échelle ; bascule autour de z (gueule vers +x et le bas)
const MOUTH_L = .35;                                           // gueule à (0, .35, 0) dans le repère du sac
let sack, sackBody, pebMesh, pebbles = [], pebState = null;
const SPOUT_X = -.6;
function burlapTexture() {                                     // toile de jute : trame serrée + deux bandes imprimées
  const N = 256, c = document.createElement("canvas"); c.width = c.height = N; const g = c.getContext("2d");
  g.fillStyle = "#c9ab7a"; g.fillRect(0, 0, N, N);
  for (let i = 0; i < N; i += 4) {
    g.fillStyle = `rgba(110,82,46,${(.18 + .14 * hr(i, 1)).toFixed(2)})`; g.fillRect(0, i, N, 1.6);
    g.fillStyle = `rgba(110,82,46,${(.14 + .12 * hr(i, 2)).toFixed(2)})`; g.fillRect(i, 0, 1.6, N);
  }
  g.fillStyle = "rgba(150,52,40,.85)"; g.fillRect(0, 92, N, 12); g.fillRect(0, 112, N, 5);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return t;
}
function buildSack() {
  sack = group();
  // sac « oreiller » : boîte subdivisée gonflée (faces bombées, coins arrondis), col froncé et gueule évasée en haut
  const W = .5, H = .7, D = .3, g = new THREE.BoxGeometry(1, 1, 1, 6, 8, 4), pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), u = y + .5;
    const neck = 1 - .72 * sm(.74, .9, u) + .3 * sm(.92, 1, u);           // col serré puis lèvre évasée
    const bot = 1 - .25 * (1 - sm(0, .18, u));                              // fond arrondi
    const px = x * neck * bot * (1 + .12 * (1 - 4 * z * z)), pz = z * neck * bot * (1 + .5 * (1 - 4 * x * x)) * (u < .86 ? 1 : .8);
    const py = y + .06 * (4 * x * x) * (1 - sm(0, .3, u)) - .03 * (4 * x * x) * sm(.6, .8, u);
    pos.setXYZ(i, px * W, py * H + .012 * Math.sin(9 * x + 5 * z), pz * D);
  }
  g.computeVertexNormals();
  const burlap = M(0xffffff, { map: burlapTexture(), roughness: 1 });
  const mouth = M(0x3b2f22, { roughness: 1 });
  sackBody = mk(g, [burlap, burlap, mouth, burlap, burlap, burlap], 0, 0, 0, sack);       // face du haut = gueule sombre
  const tie = mk(new THREE.TorusGeometry(.085, .016, 5, 12), M(0x7a5a34, { roughness: .9 }), 0, .27, 0, sack);
  tie.rotation.x = Math.PI / 2; tie.scale.set(1.15, .75, 1); tie.castShadow = false;
  sack.visible = false;
}
const RUN_V = (SACK_X0 - SACK_X1) / (T.run[1] - T.run[0]);
const MOUTH_DX = -Math.sin(SACK_TILT) * MOUTH_L * SACK_S;     // avance de la gueule sur le centre du sac (vers +x)
const POUR_X = -.9;                                            // à gauche de ce x (hors champ en S5), les galets tombent en pluie
function sackPose(t) {                                 // -> {x, y, z, rz, s, sy}
  const [i0, i1] = T.sackIn, [r0, r1] = T.run;
  if (t < i1) {                                        // arrive en planant depuis la droite, puis bascule
    const k = eOut(lin(i0, i1, t));
    return { x: lerp(SACK_X0 + .9, SACK_X0, k), y: lerp(1.35, SACK_Y, k), z: SACK_Z, rz: SACK_TILT * eInOut(lin(i0 + .04, i1, t)), s: 1, sy: 1 };
  }
  if (t < r1) {                                        // file vers la gauche en versant, se dégonfle
    const k = lin(r0, r1, t), x = t < r0 ? SACK_X0 : SACK_X0 - RUN_V * (t - r0);
    return { x, y: SACK_Y + .02 * Math.sin(t * 31), z: SACK_Z, rz: SACK_TILT + .08 * Math.sin(t * 23), s: 1, sy: lerp(1, .6, k) };
  }
  const k = lin(T.sackOut[0], T.sackOut[1], t);       // repart vers le haut et disparaît
  return { x: SACK_X1 - RUN_V * (t - r1) * (1 - .5 * k), y: SACK_Y + 1.1 * eIn(k), z: SACK_Z, rz: SACK_TILT - 1.2 * k, s: Math.max(.001, 1 - eIn(k)), sy: .6 };
}
function updSack(t) {
  sack.visible = t >= T.sackIn[0] && t < T.sackOut[1];
  if (!sack.visible) return;
  const p = sackPose(t);
  sack.position.set(p.x, p.y, p.z); sack.rotation.set(0, 0, p.rz); sack.scale.setScalar(p.s * SACK_S);
  sackBody.scale.set(lerp(1, 1.1, 1 - p.sy), lerp(1, .88, 1 - p.sy), p.sy);      // se vide : s'aplatit
}
function mouthAt(t, out) {                             // position monde de la gueule
  const p = sackPose(t), c = Math.cos(p.rz), s = Math.sin(p.rz), ly = MOUTH_L * p.s * SACK_S;
  return out.set(p.x - s * ly, p.y + c * ly, p.z);
}
function buildPebbles() {
  const cols = [0xe6e2da, 0xe6e2da, 0xd8d3ca, 0xb8b4ac, 0xb8b4ac, 0x8d8a85];
  const list = [];
  const fill = (S, name, step) => {
    for (let x = S.x0 + step / 2; x < S.x1; x += step) for (let z = S.z0 + step / 2; z < S.z1; z += step) {
      const px = x + R(-.33, .33) * step, pz = z + R(-.33, .33) * step;
      if (name === "back" && Math.hypot(px - SPOUT_X, pz + 1.04) < .08) continue;      // pied du bec en cuivre
      list.push({ x: px, z: pz, strip: name });
      if (R(0, 1) < .1) list.push({ x: px + R(-.03, .03), z: pz + R(-.03, .03), strip: name, top: true });
    }
  };
  fill(STRIPS.back, "back", .072); fill(STRIPS.pathL, "path", .072); fill(STRIPS.pathR, "path", .072); fill(STRIPS.deck, "deck", .078);
  const g = jit(new THREE.IcosahedronGeometry(1, 1), .08);                  // galet de rivière (arrondi)
  pebMesh = instanced(g, M(0xffffff, { roughness: .7 }), list.length);
  pebMesh.receiveShadow = true;
  list.forEach((p, i) => {
    const r = R(.03, .047), gy = groundY(p.x, p.z);
    const P = { ...p, r, sy: R(.5, .66), y: gy + r * .4 + (p.top ? r * .5 : 0), q: new THREE.Quaternion().setFromEuler(_e.set(R(-.25, .25), R(0, TAU), R(-.25, .25))) };
    // mode d'arrivée : versé par le sac (bande du fond visible en S5) ou pluie hors champ
    if (p.strip === "back" && p.x > POUR_X) {
      P.mode = "pour";
      // il touche le sol quand la gueule passe au-dessus de sa place ; pendant sa chute il avance avec le sac :
      // les galets en l'air forment une colonne sous la gueule
      P.fall = R(.15, .21); P.dx = R(-.03, .03); P.dz = R(-.06, .06);     // dispersion à la sortie de la gueule
      P.tr = Math.max(T.run[0], T.run[0] + (SACK_X0 + MOUTH_DX - p.x) / RUN_V - P.fall) + R(-.015, .015);
    } else {
      P.mode = "rain";
      const u = p.strip === "deck" ? (p.x - STRIPS.deck.x0) / (STRIPS.deck.x1 - STRIPS.deck.x0) : p.strip === "path" ? (-1.27 - p.z) / .71 : (SACK_X1 + .3 - p.x) / 2;
      P.tl = lerp(T.rain[0] + .2, T.rain[1] - .02, clamp(u)) + R(-.05, .05);
      P.h = p.strip === "deck" ? R(.2, .3) : R(.8, 1.3);                     // devant de la terrasse : tout près du bas du cadre S5
    }
    pebMesh.setColorAt(i, _c.set(pick(cols)).offsetHSL(0, R(-.02, .02), R(-.05, .05)));
    pebbles.push(P);
  });
  pebMesh.instanceColor.needsUpdate = true;
  // un peu de poussière claire derrière le sac
  for (let i = 0; i < 12; i++) { const tt = lerp(T.run[0] + .12, T.run[1], i / 11), x = SACK_X0 + MOUTH_DX - RUN_V * (tt - T.run[0]);
    addPuff({ t0: tt, p: [x + .1, .06, SACK_Z + R(-.1, .1)], v: [R(-.2, .2), R(.1, .3), R(-.3, .3)], s0: .12, s1: .32, life: .5, a0: .32, col: 0xd9d4c8 }); }
  SH.pebbles = pebMesh; SH.pebbleStrips = STRIPS;
}
function pebblePose(P, t) {                            // dans _o ; false si pas encore là
  _o.quaternion.copy(P.q); _o.scale.set(P.r, P.r * P.sy, P.r);
  if (P.mode === "pour") {
    if (t < P.tr) return false;
    const a = t - P.tr;
    if (a < P.fall) {                                  // chute depuis la gueule, en légère avance
      mouthAt(P.tr, _v);
      const k = a / P.fall;
      _o.position.set(lerp(_v.x + P.dx, P.x + .035, k), lerp(_v.y, P.y, k * k), lerp(_v.z + P.dz, P.z, k));
      _o.quaternion.premultiply(_q.setFromAxisAngle(AZ, 6 * (1 - k)));
      return true;
    }
    const b = a - P.fall, roll = .035 * Math.exp(-b * 14);   // petit rebond et roulade vers sa place
    _o.position.set(P.x + roll, P.y + .022 * bump(0, .09, b), P.z);
    _o.quaternion.premultiply(_q.setFromAxisAngle(AZ, roll / P.r));
    return true;
  }
  const tf = .24 * Math.sqrt(P.h);                     // durée de chute
  if (t < P.tl - tf) return false;
  const a = t - (P.tl - tf);
  if (a < tf) { const k = a / tf; _o.position.set(P.x, P.y + P.h * (1 - k * k), P.z); return true; }
  _o.position.set(P.x, P.y + .02 * bump(0, .08, a - tf), P.z);
  return true;
}
function updPebbles(t) {
  const st = t < T.sackIn[1] ? "pre" : t < FREEZE ? "live" : "post";
  if (st === pebState && st !== "live") return;
  pebState = st;
  if (st === "pre") { pebMesh.count = 0; return; }
  pebMesh.count = pebbles.length;
  const tt = st === "post" ? 1e3 : t;
  for (let i = 0; i < pebbles.length; i++) {
    if (pebblePose(pebbles[i], tt)) { _o.updateMatrix(); pebMesh.setMatrixAt(i, _o.matrix); } else pebMesh.setMatrixAt(i, ZERO);
  }
  pebMesh.instanceMatrix.needsUpdate = true;
}

// ===========================================================================================================
// BEC EN CUIVRE, VANNE, JET, GOUTTES, ÉCUME, RONDS.
// Le bec sort de la bande de galets derrière la margelle du fond (x -0.6 : dans le cadre de S6, la vanne n'est pas
// sous le titre), passe au-dessus de la margelle et verse à 0.15 m du mur ; volant de vanne rouge sur la colonne.
let spout, wheel, stream, streamMat, streamTex, dropMesh, foam, rings = [];
const MOUTH_P = V(SPOUT_X, .115, -.245);               // sortie du bec
const IMP = { x: SPOUT_X, z: -.235 };                   // point d'impact du jet
const RINGS = [];                                       // {t0, x, z, r1, life, a0}
function buildSpout() {
  spout = group();
  const copper = M(COL.copper, { metalness: .6, roughness: .32, envMap: envTex, envMapIntensity: .8 });
  const pts = [[-.04, -1.04], [.15, -1.04], [.255, -1.02], [.3, -.95], [.31, -.82], [.31, -.5], [.3, -.37], [.26, -.29], [.19, -.255], [.13, -.245]].map(([y, z]) => V(SPOUT_X, y, z));
  mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, "centripetal"), 64, .04, 10, false), copper, 0, 0, 0, spout);
  const lip = cyl(.052, .044, .045, 12, copper, SPOUT_X, .13, -.245, spout); lip.castShadow = false;            // embout évasé
  cyl(.07, .075, .03, 12, copper, SPOUT_X, .045, -1.04, spout);                                                 // collerette au sol
  // vanne : corps laiton sur la colonne, tige vers le bassin, volant rouge à 4 rayons
  const brass = M(0xb8862f, { metalness: .55, roughness: .35, envMap: envTex, envMapIntensity: .7 });
  cyl(.058, .058, .1, 10, brass, SPOUT_X, .15, -1.04, spout);
  const stem = cyl(.012, .012, .07, 6, brass, SPOUT_X, .15, -.985, spout); stem.rotation.x = Math.PI / 2;
  wheel = group(SPOUT_X, .15, -.945, spout);
  const red = M(0xc8322a, { roughness: .45, metalness: .2 });
  mk(new THREE.TorusGeometry(.07, .013, 6, 18), red, 0, 0, 0, wheel);
  for (let i = 0; i < 4; i++) { const sp = box(.012, .14, .01, red, 0, 0, 0, wheel); sp.rotation.z = i * Math.PI / 4 * 2 + Math.PI / 4; }
  cyl(.018, .018, .03, 8, red, 0, 0, 0, wheel).rotation.x = Math.PI / 2;
  spout.traverse(o => { if (o.isMesh) o.receiveShadow = true; });
  spout.visible = false; SH.spout = spout;
}
function streamTexture() {
  const c = document.createElement("canvas"); c.width = 32; c.height = 128; const g = c.getContext("2d");
  g.fillStyle = "#9fb7c2"; g.fillRect(0, 0, 32, 128);
  for (let i = 0; i < 40; i++) {                        // filets verticaux plus clairs, de longueurs variées
    const x = R(0, 32), w = R(1, 3.5), y = R(0, 128), h = R(20, 90), a = R(.3, .9);
    g.fillStyle = `rgba(255,255,255,${a.toFixed(2)})`; g.fillRect(x, y, w, h); g.fillRect(x, y - 128, w, h);
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
function buildStream() {
  streamTex = streamTexture();
  streamMat = new THREE.MeshStandardMaterial({ color: 0xeaf8ff, map: streamTex, transparent: true, opacity: .72, roughness: .1, metalness: 0, envMap: envTex, envMapIntensity: 1, depthWrite: false, side: THREE.DoubleSide });
  const g = new THREE.CylinderGeometry(1, .78, 1, 12, 6, true); g.translate(0, -.5, 0);   // origine en haut
  stream = new THREE.Mesh(g, streamMat); stream.renderOrder = 2.4; stream.castShadow = false; stream.visible = false; scene.add(stream);
  // gouttes d'éclaboussure
  dropMesh = instanced(new THREE.IcosahedronGeometry(1, 0), M(0xf2fbff, { roughness: .15, emissive: 0x9fdcea, emissiveIntensity: .25 }), 70);
  // écume au point d'impact
  foam = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ map: softTex(), color: 0xf2fdff, transparent: true, opacity: .8, depthWrite: false }));
  foam.rotation.x = -Math.PI / 2; foam.renderOrder = 2.6; foam.visible = false; scene.add(foam);
  // ronds dans l'eau
  for (let i = 0; i < 8; i++) {
    const m = new THREE.Mesh(new THREE.TorusGeometry(1, .012, 4, 48), new THREE.MeshBasicMaterial({ color: 0xeafcff, transparent: true, opacity: .5, depthWrite: false }));
    m.rotation.x = Math.PI / 2; m.renderOrder = 2.5; m.visible = false; scene.add(m); rings.push(m);
  }
  for (let t = 30.95; t < T.cut; t += .45) RINGS.push({ t0: t, x: IMP.x, z: IMP.z, r1: 1.15, life: 1.35, a0: .55 });
  T.drops.forEach(td => RINGS.push({ t0: td, x: IMP.x, z: IMP.z, r1: .55, life: 1.0, a0: .5 }));
  [0, .2, .45].forEach((d, i) => RINGS.push({ t0: DUCK_T + d, x: DUCK.bath[0], z: DUCK.bath[1], r1: .9 - .2 * i, life: 1.4, a0: .45 - .1 * i }));
  // brume légère au pied du jet (bouffées cycliques)
  for (let t = 30.82; t < T.cut; t += .14) addPuff({ t0: t, p: [IMP.x + R(-.05, .05), impY(t) + .02, IMP.z + R(-.03, .06)], v: [R(-.25, .25), R(.3, .55), R(0, .3)], s0: .08, s1: .24, life: .45, a0: .28, col: 0xf4fcff, rise: 0 });
}
const DUCK_T = 51.6;
const impY = t => Math.max(TILE_TOP, waterLevel(t));   // hauteur du point d'impact (fond sec puis surface)
// jet : haut et bas de la colonne d'eau, rayon
function streamSpan(t) {
  if (t < T.gush || t > T.cut + .5) return null;
  const top0 = MOUTH_P.y - .02, yi = impY(t);
  let top = top0, bot, r = .045;
  const a = t - T.gush;
  bot = Math.max(yi, top0 - (2 * a + 4.9 * a * a));      // front qui tombe au premier jet
  r *= lerp(.45, 1, eOut(clamp(a / .1)));
  if (t > T.close[0]) r *= lerp(1, .38, lin(T.close[0], T.cut, t));
  if (t > T.cut) { const b = t - T.cut; top = top0 - (.4 * b + 4.9 * b * b); if (top <= yi + .005) return null; }
  return { top, bot, r, hit: bot <= yi + .001 };
}
function updWaterFx(t) {
  spout.visible = t >= 30.4;
  if (spout.visible) {                                 // volant : ouverture (1.5 tour) puis fermeture
    const open = eOut(lin(T.valve[0], T.valve[1], t)), shut = eInOut(lin(T.close[0], T.close[1], t));
    wheel.rotation.z = -TAU * 1.5 * open + TAU * 1.5 * shut + .25 * Math.exp(-(t - T.valve[1]) * 8) * Math.sin((t - T.valve[1]) * 40) * (t > T.valve[1] ? 1 : 0);
  }
  const S = streamSpan(t);
  stream.visible = !!S && S.top - S.bot > .01;
  if (stream.visible) {
    const len = S.top - S.bot;
    stream.position.set(MOUTH_P.x, S.top, MOUTH_P.z); stream.scale.set(S.r, len, S.r);
    streamTex.repeat.set(1, Math.max(.3, len / .45)); streamTex.offset.set(0, (t * 2.6) % 1);
  }
  const hitting = !!S && S.hit && t < T.cut + .02;
  const yi = impY(t);
  // écume
  foam.visible = hitting;
  if (hitting) {
    const k = lin(T.gush + .3, T.gush + .5, t) * (1 - lin(T.close[0], T.cut, t) * .7);
    const r = .19 * (1 + .12 * Math.sin(t * 17)) * Math.max(.05, k);
    foam.position.set(IMP.x, yi + .004, IMP.z + .01); foam.scale.setScalar(r); foam.material.opacity = .85 * Math.min(1, k + .2);
  }
  // gouttes
  const dOn = (t > 30.78 && t < T.cut + .6) || T.drops.some(d => t > d && t < d + .5);
  if (!dOn) dropMesh.count = 0;
  else {
    let n = 0;
    if (hitting) for (let i = 0; i < 56; i++) {           // éclaboussures cycliques
      const P = .3 + .25 * hr(i, 1), ph = P * hr(i, 2), cyc = Math.floor((t - 30.78 + ph) / P), a = (t - 30.78 + ph) - cyc * P;
      const az = TAU * hr(i, cyc, 3), vh = .35 + .9 * hr(i, cyc, 4), vu = 1.0 + 1.3 * hr(i, cyc, 5), sz = .009 + .011 * hr(i, cyc, 6);
      const y = yi + .01 + vu * a - .5 * GRAV * a * a; if (y < yi) continue;
      _o.position.set(IMP.x + Math.cos(az) * (vh * a + .03), y, IMP.z + Math.sin(az) * (vh * a + .03)); _o.rotation.set(0, 0, 0);
      const sc = sz * Math.max(.2, 1 - a / P); _o.scale.set(sc, sc * 1.3, sc); _o.updateMatrix(); dropMesh.setMatrixAt(n++, _o.matrix);
    }
    T.drops.forEach((td, j) => {                        // dernières gouttes : tombent du bec puis petite couronne
      const fall = Math.sqrt(2 * (MOUTH_P.y - WATER_TOP) / GRAV), a = t - (td - fall);
      if (a >= 0 && a < fall) {
        _o.position.set(MOUTH_P.x, MOUTH_P.y - .5 * GRAV * a * a, MOUTH_P.z); _o.rotation.set(0, 0, 0); _o.scale.set(.016, .024, .016); _o.updateMatrix(); dropMesh.setMatrixAt(n++, _o.matrix);
      } else if (a >= fall && a < fall + .35) for (let i = 0; i < 5; i++) {
        const b = a - fall, az = TAU * (i / 5 + .13 * j), y = WATER_TOP + 1.1 * b - 4.9 * b * b; if (y < WATER_TOP) continue;
        _o.position.set(MOUTH_P.x + Math.cos(az) * .3 * b, y, MOUTH_P.z + Math.sin(az) * .3 * b); _o.scale.setScalar(.008); _o.updateMatrix(); dropMesh.setMatrixAt(n++, _o.matrix);
      }
    });
    dropMesh.count = n; if (n) dropMesh.instanceMatrix.needsUpdate = true;
  }
  // ronds
  let j = 0;
  for (const Rg of RINGS) {
    const a = t - Rg.t0; if (a < 0 || a > Rg.life || j >= rings.length) continue;
    const m = rings[j++], k = a / Rg.life, r = .06 + (Rg.r1 - .06) * eOut(k);
    m.visible = true; m.position.set(Rg.x, (Rg.t0 > 40 ? WATER_TOP : impY(Rg.t0 + a)) + .006, Rg.z); m.scale.set(r, r, 1);
    m.material.opacity = Rg.a0 * (1 - k) * Math.min(1, a / .08);
  }
  for (; j < rings.length; j++) rings[j].visible = false;
}

// ===========================================================================================================
// EAU CLAIRE : surface à facettes (vaguelettes en formule fermée, ondes du jet et du canard), flaque du premier
// jet, reflets dansants sur la mosaïque. SH.waterMat n'est jamais modifié ici (sauf envMapIntensity selon la nuit).
let waterMat, surface, surfBase, puddle, caustic, causticMat, tint, lines = [];
const TINT_COL = 0x1aa0b6;
const SURF_W = PX1 - PX0 + .04, SURF_D = PZ1 - PZ0 + .04;   // 2 cm dans le béton de chaque côté (le mur cache le bord)
function makeEnv() {                                      // ciel d'hiver en dégradé + soleil, pour les reflets
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `varying vec3 vP; void main(){
      float h = vP.y; vec3 sky = mix(vec3(.78, .88, .95), vec3(.2, .42, .75), smoothstep(0., .75, h));
      vec3 gnd = mix(vec3(.36, .38, .25), vec3(.18, .19, .13), smoothstep(0., -.6, h));
      vec3 c = h > 0. ? sky : gnd; c += vec3(.35) * exp(-abs(h) * 14.);
      c += vec3(9., 8.5, 7.5) * pow(max(dot(vP, normalize(vec3(8., 16., 10.))), 0.), 900.);
      gl_FragColor = vec4(c, 1.); }`,
  })));
  const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromScene(s, 0, .1, 50); pm.dispose();
  return rt.texture;
}
function causticTexture() {                              // réseau de Voronoï raccordable : lignes claires sur fond noir
  const N = 256, c = document.createElement("canvas"); c.width = c.height = N; const g = c.getContext("2d"), img = g.createImageData(N, N);
  const P = []; for (let i = 0; i < 26; i++) P.push([R(0, 1), R(0, 1)]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N; let d1 = 9, d2 = 9;
    for (const [px, py] of P) { let dx = Math.abs(u - px), dy = Math.abs(v - py); dx = Math.min(dx, 1 - dx); dy = Math.min(dy, 1 - dy); const d = Math.sqrt(dx * dx + dy * dy); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
    const e = Math.exp(-(d2 - d1) * 42), o = (y * N + x) * 4; img.data[o] = img.data[o + 1] = img.data[o + 2] = 255 * e; img.data[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function buildWater() {
  waterMat = new THREE.MeshStandardMaterial({
    color: COL.water, transparent: true, opacity: .45, roughness: .06, metalness: 0, flatShading: true, depthWrite: false,
    emissive: COL.waterGlow, emissiveIntensity: 0, envMap: envTex, envMapIntensity: .9,
  });
  SH.waterMat = waterMat;
  const g = new THREE.PlaneGeometry(SURF_W, SURF_D, 42, 26); g.rotateX(-Math.PI / 2);
  surfBase = Float32Array.from(g.attributes.position.array);
  surface = new THREE.Mesh(g, waterMat); surface.position.set(PCX, FY, PCZ); surface.renderOrder = 2;
  surface.castShadow = false; surface.receiveShadow = false; surface.frustumCulled = false; surface.visible = false; scene.add(surface);
  SH.waterSurface = surface;
  // volume teinté : boîte vue de l'intérieur (faces arrière : le fond et les murs du fond), à 4 mm des carreaux ; elle
  // teinte tout ce qui est sous l'eau, ce qui dessine la ligne d'eau sur les murs pendant la montée
  const tg = new THREE.BoxGeometry(1, 1, 1); tg.translate(0, .5, 0);
  // (matériau non éclairé, bon marché sur SwiftShader : il couvre tout le bassin ; assombri la nuit dans updWater)
  tint = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ color: TINT_COL, transparent: true, opacity: .2, side: THREE.BackSide, depthWrite: false }));
  tint.position.set(PCX, TILE_TOP + .004, PCZ); tint.renderOrder = 1.8; tint.visible = false; tint.castShadow = tint.receiveShadow = false; scene.add(tint);
  SH.waterTint = tint;
  // ligne d'eau : un fin liseré clair contre les 4 murs, au niveau de la surface (ménisque)
  const lineMat = new THREE.MeshStandardMaterial({ color: 0xeafcff, transparent: true, opacity: .5, roughness: .25, depthWrite: false });
  const IX0 = PX0 + .025, IX1 = PX1 - .025, IZ0 = PZ0 + .025, IZ1 = PZ1 - .025;
  for (const [w, d, x, z] of [[IX1 - IX0, .008, PCX, IZ0 + .004], [IX1 - IX0, .008, PCX, IZ1 - .004], [.008, IZ1 - IZ0, IX0 + .004, PCZ], [.008, IZ1 - IZ0, IX1 - .004, PCZ]]) {
    const m = box(w, .016, d, lineMat, x, FY, z); m.castShadow = m.receiveShadow = false; m.renderOrder = 2.1; m.visible = false; lines.push(m);
  }
  // flaque du premier jet (disque qui s'étale sur le fond sec), coupée aux murs carrelés
  const clip = [new THREE.Plane(V(1, 0, 0), -(PX0 + .025)), new THREE.Plane(V(-1, 0, 0), PX1 - .025), new THREE.Plane(V(0, 0, 1), -(PZ0 + .025)), new THREE.Plane(V(0, 0, -1), PZ1 - .025)];
  const pm = waterMat.clone(); pm.clippingPlanes = clip; pm.opacity = .5;
  puddle = new THREE.Mesh(new THREE.CircleGeometry(1, 40), pm); puddle.rotation.x = -Math.PI / 2; puddle.renderOrder = 2; puddle.visible = false; scene.add(puddle);
  for (const m of rings) m.material.clippingPlanes = clip;
  foam.material.clippingPlanes = clip;
  // reflets dansants (caustiques) sur le fond : deux réseaux qui glissent, min() -> lignes mouvantes, en additif
  causticMat = new THREE.ShaderMaterial({
    uniforms: { map: { value: causticTexture() }, o1: { value: new THREE.Vector2() }, o2: { value: new THREE.Vector2() }, k: { value: 0 }, col: { value: C(0xd9fbff) } },
    vertexShader: "varying vec2 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `uniform sampler2D map; uniform vec2 o1, o2; uniform float k; uniform vec3 col; varying vec2 vW;
      void main(){
        vec2 w = vW + .05 * sin(vW.yx * 3.1 + o1 * 6.28);
        float a = texture2D(map, w * .62 + o1).r, b = texture2D(map, mat2(.8, .6, -.6, .8) * w * .5 + o2).r;
        float c = pow(min(a, b), 1.4) * 1.6 + .25 * a * b;
        gl_FragColor = vec4(col * c * k, 1.); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const cg = new THREE.PlaneGeometry(PX1 - PX0 - .05, PZ1 - PZ0 - .05); cg.rotateX(-Math.PI / 2);
  caustic = new THREE.Mesh(cg, causticMat); caustic.position.set(PCX, TILE_TOP + .0025, PCZ); caustic.renderOrder = 1.6; caustic.visible = false; scene.add(caustic);
  // niveau : fonction de t, et nombre (niveau de l'image en cours) quand on s'en sert comme d'un nombre
  const lvl = t => waterLevel(t); lvl.current = FY; lvl.valueOf = () => lvl.current; SH.waterLevel = lvl;
}
function surfaceY(x, z, t, filling) {                     // hauteur locale autour du niveau moyen
  let h = .0055 * Math.sin(2.3 * x + 1.4 * z + 1.6 * t) + .0045 * Math.sin(-1.7 * x + 2.9 * z + 2.2 * t + 1.3) + .003 * Math.sin(4.1 * x - 3.3 * z - 2.9 * t);
  if (filling > 0) {                                      // ondes du jet
    const r = Math.hypot(x - IMP.x, z - IMP.z);
    h += filling * .016 * Math.sin(13 * r - 11 * t) * Math.exp(-r / .55);
  }
  const ad = t - DUCK_T;                                  // plouf du canard
  if (ad > 0 && ad < 3) { const r = Math.hypot(x - DUCK.bath[0], z - DUCK.bath[1]), f = r - 1.1 * ad; h += .02 * Math.exp(-ad * 1.3) * Math.exp(-f * f * 18) * Math.sin(16 * f); }
  return h;
}
function updWater(t) {
  const L = waterLevel(t); SH.waterLevel.current = L;
  const night = nightK(t);
  waterMat.envMapIntensity = .9 * (1 - .85 * night);
  chromeMat.envMapIntensity = 1.1 * (1 - .8 * night);
  // flaque : du premier impact jusqu'à ce que la surface passe au-dessus des carreaux
  const S = streamSpan(t), hit0 = T.gush + .33;
  puddle.visible = t >= hit0 && L < TILE_TOP + .004 && t < 32;
  if (puddle.visible) { const r = .08 + 2.6 * eOut(lin(hit0, hit0 + .55, t)); puddle.position.set(IMP.x, TILE_TOP + .003, IMP.z + .3 * eOut(lin(hit0, hit0 + .55, t))); puddle.scale.setScalar(r); }
  surface.visible = L > TILE_TOP + .002;
  const deep = L - (TILE_TOP + .004);
  tint.visible = deep > .004;
  if (tint.visible) { tint.scale.set(PX1 - PX0 - .058, deep, PZ1 - PZ0 - .058); tint.material.color.setHex(TINT_COL).multiplyScalar(1 - .75 * night); }
  for (const m of lines) { m.visible = deep > .02; m.position.y = L; }
  if (surface.visible) {
    surface.position.y = L;
    const filling = S && S.hit ? clamp((t - hit0) / .3) * (1 - lin(T.close[0], T.cut + .3, t)) : 0;
    const p = surface.geometry.attributes.position, a = p.array;
    for (let i = 0; i < p.count; i++) { const x = surfBase[i * 3] + PCX, z = surfBase[i * 3 + 2] + PCZ; a[i * 3 + 1] = surfaceY(x, z, t, filling); }
    p.needsUpdate = true;
  }
  // caustiques : apparaissent avec la profondeur, faibles la nuit
  const ck = .55 * sm(TILE_TOP + .02, TILE_TOP + .35, L) * (1 - .8 * night);
  caustic.visible = ck > .005;
  if (caustic.visible) { causticMat.uniforms.k.value = ck; causticMat.uniforms.o1.value.set(.031 * t, .017 * t); causticMat.uniforms.o2.value.set(-.022 * t, .027 * t); }
}

// ===========================================================================================================
export function build() {
  setSeed(303);
  envTex = makeEnv();
  buildPuffs();
  buildLeaves(); buildBush(); buildRake();
  buildPaving(); buildCoping(); buildLadder();
  buildSack(); buildPebbles();
  buildSpout(); buildStream(); buildWater();
  SH.ladder = ladder;
  // sons
  ev(T.s1[0], "feuilles"); ev(T.s2[0], "feuilles", { v: .9 });
  ev(T.burst, "souffle");
  ev(T.pave[0], "beton"); ev(T.pave[1], "beton", { v: .85 }); ev(T.pave[2], "beton", { v: .75 });
  ev(T.lad[1], "echelle");
  ev(T.run[0], "galets", { d: +(T.run[1] - T.run[0] + .1).toFixed(2) });
  ev(T.valve[0], "robinet");
  ev(30.70, "remplissage", { d: +(T.cut + .03 - 30.70).toFixed(2) });   // jusqu'à la fermeture
  ev(T.close[0] + .02, "robinet", { v: .45 });
  ev(T.cut + .13, "clapotis");
  ev(T.drops[0], "plic"); ev(T.drops[1], "plic", { v: .8 }); ev(T.drops[2], "plic", { v: .5 });
  // fenêtres d'activité des bouffées
  PUFF_WIN = puffWindow();
}
let PUFF_WIN = [0, 0];
export function update(t) {
  updLeaves(t); updPileMounds(t); updBush(t); updRake(t);
  updPaving(t); updWeeds(t); updCoping(t); updLadder(t);
  updSack(t); updPebbles(t);
  updWaterFx(t); updWater(t);
  if (t >= PUFF_WIN[0] && t <= PUFF_WIN[1]) updPuffs(t); else if (puffMesh.count) puffMesh.count = 0;
}
