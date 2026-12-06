// ===========================================================================================================
// Module m3_lanterne — épisode 3 « UN PHARE ABANDONNÉ → REFUGE D'HIVER », fenêtre 22.4 → 36.2 s (plans S6 puis S7
// de scene3.js), plus le vieux dôme vert-de-gris couché sur l'îlot (présent dès l'image 0 : l'accroche) et la
// girouette qui tourne encore à 48.6.
//
//   0 → 33.7     vieux dôme vert-de-gris couché sur le flanc, enfoncé dans la tourbe (mottes contre le bord)
//   22.50→23.05  12 consoles en fer sortent du mur sous le haut du fût (pop .05 s, depuis la facette face caméra)
//   23.41        le plancher de la galerie tombe et claque (plancher_fer), poussière
//   23.70→24.85  24 balustres poussent en balayage de 360° (barreau, 1 sur 2, pentatonique montante)
//   25.16        la main courante tombe (rampe)
//   25.40/25.80/26.20  3 soudures MIG sur les jonctions rail–balustre face caméra : torche, étincelles qui
//               rebondissent sur le plancher, arc bleu (PointLight), cordon orange qui refroidit, fumée
//   26.60        base octogonale de la lanterne (tole)
//   27.30→27.72  8 montants (montant ×4)
//   27.95→28.47  lentille de Fresnel : 5 anneaux tombent un à un (lentille, notes montantes)
//   28.70        l'ampoule descend dans la lentille (clignote) puis 2 éclairs de test (halo seulement)
//   28.90→30.65  8 vitres glissent en place, face caméra d'abord (vitre_note + mastic qui file sous la vitre)
//   31.15        l'anneau du haut ferme la lanterne (tole, léger)
//   31.60→33.48  polisseuse orbitale sur le dôme couché : le cuivre apparaît de gauche à droite (plans de coupe en
//               x monde), poussière et paillettes vert-de-gris ; éclats de brillance à 32.3, 32.8, 33.3
//   33.40        potence (θ −45°) et treuil à cliquet sur la galerie
//   33.50→33.64  la corde descend, le crochet prend l'anneau du sommet du dôme
//   33.70→35.00  hissage (DOME_PATH) : le dôme se redresse en s'arrachant de la tourbe (mottes), balancement amorti
//   35.00→35.45  le bras pivote de 180° (grince) ; 35.45→35.70 descente, BONG (dome_bong) : vibration, poussière
//   35.85→36.00  potence, treuil et corde s'envolent
//   36.00        boule, tige, rose des vents et girouette en flèche (girouette) : 2 tours puis arrêt
//   48.60        la girouette tourne de +40° (girouette_grince)
//
// Registre déposé au build : SH.galleryFloor (mesh, dessus à y 7.52), SH.lensMat (émissif 0xffd27a à .05),
// SH.bulbMat (émissif 0xffbf66 à 0), SH.paneMat (émissif 0xffc27a à 0), SH.lantern (groupe, origine monde),
// SH.dome (groupe ; origine = centre du BAS du bord ; pose finale après 35.7 : (0, 8.85, 0), sans rotation ;
// sommet du dôme à y local .97, boule centrée à 1.03, girouette jusqu'à 1.40), SH.vane (groupe de la flèche, tourne
// en y). Ce module ne touche plus à l'émissif de ces 3 matériaux après le build (m5 les allume).
// Tout est fonction pure de t (formules fermées) ; hasard : R() au build (après setSeed) ou hr().
// ===========================================================================================================
import { THREE, scene, M, mk, group, ev, instanced, jit as jitGeo, clamp, lerp, sm, lin, eOut, eIn, eInOut, backOut, hr, R, setSeed, V, C } from "../core.js";
import { SH, COL, GALLERY, LANTERN, DOME_LYING, DOME_PATH, POLE, rAt, APO, DEG, nightK, cutPlane, setCut, softTex, pointLight } from "./layout.js";
import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

const TAU = Math.PI * 2, GRAV = 9.8;
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion();
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _v4 = new THREE.Vector3(), _s = new THREE.Vector3();
const _c = new THREE.Color(), _e = new THREE.Euler();
const UP = new THREE.Vector3(0, 1, 0), ZZ = new THREE.Vector3(0, 0, 1);
const noShadow = m => { m.castShadow = false; return m; };
function canvas(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; }
function texOf(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

// ---------------------------------------------------------------- horaires (s)
const T = {
  corbel0: 22.5, corbelDt: .05,
  floor: 23.41,
  bal0: 23.7, balDt: .05, balD: .15,
  rail: 25.16,
  welds: [25.4, 25.8, 26.2], weldD: .3, weldTh: [45, 60, 75],
  torchIn: [25.16, 25.38], torchOut: [26.55, 26.75],
  base: 26.6,
  mull0: 27.3, mullDt: .06, mullD: .16,
  lens: [27.95, 28.08, 28.21, 28.34, 28.47],
  bulb: 28.7,
  pane0: 28.9, paneDt: .25, paneD: .22,
  top: 31.15,
  polIn: 31.6, pol0: 31.75, pol1: 33.3, polOut: 33.48,
  glints: [32.3, 32.8, 33.3],
  rig: 33.4, rope: 33.5, hook: 33.64,
  hoist: 33.7, up1: 34.3, swing0: 35.0, swing1: 35.45, seat: 35.7, rigOut: 35.85, rigGone: 36.0,
  vane: 36.0, vane2: 48.6,
};
const PENT = [587, 659, 740, 880, 988, 1175, 1319, 1480, 1760, 1976, 2349, 2637];
const G = GALLERY;
const L = DOME_LYING;
const DOME_R = .9, RIM_R = .95, RIM_H = .07, APEX = RIM_H + DOME_R;     // sommet du dôme à y local .97
const LY = { th: 32 * DEG, el: 30 * DEG, roll: 12 * DEG };              // pose couchée : sommet tourné vers la caméra S7, penché
const QUP = new THREE.Quaternion();

// caméra (sans secousse) : même logique que camAt de core.js ; pcam = copie pour projeter à l'écran
function camPose(t) {
  const S = SH.SHOTS; if (!S) return [V(0, 6, 12), V(0, 5, 0)];
  const s = S.find(s => t >= s.t0 && t < s.t1) || S[S.length - 1];
  if (s.f) return s.f(t);
  const k = eInOut(clamp((t - s.t0) / (s.t1 - s.t0)));
  return [s.a[0].clone().lerp(s.b[0], k), s.a[1].clone().lerp(s.b[1], k)];
}
function camPos(t, out) { return out.copy(camPose(t)[0]); }
const pcam = new THREE.PerspectiveCamera(34, 1080 / 1920, .1, 600);
pcam.setViewOffset(1080, 1920, 0, -211, 1080, 1920);
function setPcam(t) { const [p, g] = camPose(t); pcam.position.copy(p); pcam.lookAt(g); pcam.updateMatrixWorld(); }
const _ndc = new THREE.Vector3();
function onScreen(p, x0, x1, y0, y1) {                     // y depuis le haut de l'image (0..1)
  _ndc.copy(p).project(pcam); const sx = (_ndc.x + 1) / 2, sy = (1 - _ndc.y) / 2;
  return sx > x0 && sx < x1 && sy > y0 && sy < y1;
}
// apparitions et chutes en formules fermées
const popK = (t, t0, d = .24) => t < t0 ? 0 : Math.max(.001, backOut(clamp((t - t0) / d)));
const growK = (t, t0, d) => t < t0 ? 0 : Math.max(.001, eOut(clamp((t - t0) / d)));
function fallY(t, tl, h, dF = .16, bh = .03, bd = .13) {     // tombe de h pendant dF (gravité), touche à tl, petit rebond
  if (t < tl) { const u = clamp(1 - (tl - t) / dF); return h * (1 - u * u); }
  const b = (t - tl) / bd; return b < 1 ? bh * Math.sin(Math.PI * b) : 0;
}

// ---------------------------------------------------------------- géométries fusionnées, peintes par face
function bake(geo, mtx) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (mtx) g.applyMatrix4(mtx);
  for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal") g.deleteAttribute(k);
  return g;
}
function paint(g, fn) {                                     // une couleur par triangle : fn(centre, i) -> Color
  const p = g.attributes.position, n = p.count, col = new Float32Array(n * 3), cen = new THREE.Vector3();
  for (let i = 0; i < n; i += 3) {
    cen.set((p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3);
    const c = fn(cen, i / 3);
    for (let j = 0; j < 3; j++) { col[(i + j) * 3] = c.r; col[(i + j) * 3 + 1] = c.g; col[(i + j) * 3 + 2] = c.b; }
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3)); return g;
}
function merge(list) { const g = mergeGeometries(list); g.computeVertexNormals(); return g; }
function segBox(a, b, w, d, out) {                          // boîte de section w×d le long du segment a→b (z local ≈ out)
  const dir = _v.copy(b).sub(a), len = dir.length(); dir.normalize();
  const z = _v2.copy(out).addScaledVector(dir, -out.dot(dir)).normalize(), x = _v3.crossVectors(dir, z).normalize();
  const m = new THREE.Matrix4().makeBasis(x, dir, z).setPosition(_v4.copy(a).add(b).multiplyScalar(.5));
  return bake(new THREE.BoxGeometry(w, len, d), m);
}

// ---------------------------------------------------------------- textures
function envTex() {                                         // ciel d'hiver en équirectangulaire : reflets du cuivre et du verre
  const [c, g] = canvas(256, 128);
  const gr = g.createLinearGradient(0, 0, 0, 128);
  gr.addColorStop(0, "#5f8fc8"); gr.addColorStop(.36, "#a9cbe8"); gr.addColorStop(.49, "#f3f1ea");
  gr.addColorStop(.53, "#a49a7a"); gr.addColorStop(.7, "#6b6450"); gr.addColorStop(1, "#3c382f");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 9; i++) {                             // nuages
    const x = R(0, 256), y = R(26, 54), rr = R(10, 22), s = g.createRadialGradient(x, y, 0, x, y, rr);
    s.addColorStop(0, "rgba(255,255,255,.55)"); s.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = s; g.fillRect(0, 0, 256, 128);
  }
  const s = g.createRadialGradient(42, 30, 0, 42, 30, 20);
  s.addColorStop(0, "rgba(255,252,240,1)"); s.addColorStop(1, "rgba(255,252,240,0)"); g.fillStyle = s; g.fillRect(0, 0, 256, 128);
  const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
function floorTex() {                                       // tôle larmée, 12 plaques rivetées ; coins = couleur du chant
  const [c, g] = canvas(512, 512);
  g.fillStyle = "#30353a"; g.fillRect(0, 0, 512, 512);
  g.save(); g.beginPath(); g.arc(256, 256, 256, 0, TAU); g.clip();
  g.fillStyle = "#3d4246"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 240; i++) {
    const x = R(0, 512), y = R(0, 512), r = R(6, 42), a = R(.025, .07);
    g.fillStyle = hr(i, 1) < .55 ? `rgba(18,20,22,${a})` : `rgba(120,126,130,${a * .7})`; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  }
  g.lineWidth = 2;
  for (let y = 5; y < 512; y += 13) for (let x = 5 + ((y / 13) % 2) * 6.5; x < 512; x += 13) {
    const d = (Math.floor(x / 13) + Math.floor(y / 13)) % 2 ? 1 : -1;
    g.strokeStyle = "rgba(100,106,110,.4)"; g.beginPath(); g.moveTo(x - 3, y - 3 * d); g.lineTo(x + 3, y + 3 * d); g.stroke();
  }
  for (let i = 0; i < 16; i++) {                            // traînées de rouille
    const a = R(0, TAU), r = R(150, 245), x = 256 + Math.cos(a) * r, y = 256 + Math.sin(a) * r, rr = R(10, 26);
    const s = g.createRadialGradient(x, y, 0, x, y, rr); s.addColorStop(0, "rgba(128,72,38,.28)"); s.addColorStop(1, "rgba(128,72,38,0)");
    g.fillStyle = s; g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
  }
  g.strokeStyle = "rgba(10,11,12,.92)"; g.lineWidth = 3.4;
  for (let k = 0; k < 12; k++) { const a = (k + .5) / 12 * TAU; g.beginPath(); g.moveTo(256 + Math.cos(a) * 140, 256 + Math.sin(a) * 140); g.lineTo(256 + Math.cos(a) * 256, 256 + Math.sin(a) * 256); g.stroke(); }
  g.beginPath(); g.arc(256, 256, 140, 0, TAU); g.stroke();
  g.strokeStyle = "rgba(160,166,170,.55)"; g.lineWidth = 6; g.beginPath(); g.arc(256, 256, 249, 0, TAU); g.stroke();
  g.fillStyle = "rgba(104,110,114,.95)";
  for (let k = 0; k < 12; k++) { const a = (k + .5) / 12 * TAU; for (let r = 152; r < 246; r += 15) for (const sd of [-1, 1]) { const aa = a + sd * 6 / r; g.beginPath(); g.arc(256 + Math.cos(aa) * r, 256 + Math.sin(aa) * r, 2, 0, TAU); g.fill(); } }
  g.restore();
  return texOf(c);
}

// ===========================================================================================================
// QUADS DOUX (poussière, fumée, halos) : InstancedMesh de quads tournés vers la caméra dans le shader ; couleur
// linéaire (> 1 : halo du bloom), alpha et rotation par instance. renderOrder 2 (brume / vapeur).
function billboards(n, tex) {
  const g = new THREE.PlaneGeometry(1, 1);
  const aA = new THREE.InstancedBufferAttribute(new Float32Array(n), 1), aR = new THREE.InstancedBufferAttribute(new Float32Array(n), 1);
  g.setAttribute("aAlpha", aA); g.setAttribute("aRot", aR);
  const mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: tex } }, transparent: true, depthWrite: false,
    vertexShader: `attribute float aAlpha; attribute float aRot; varying float vA; varying vec2 vUv; varying vec3 vC;
      void main() {
        vec4 c = modelViewMatrix * instanceMatrix * vec4(0., 0., 0., 1.);
        float s = length(instanceMatrix[0].xyz), cr = cos(aRot), sr = sin(aRot);
        c.xy += mat2(cr, sr, -sr, cr) * position.xy * s;
        gl_Position = projectionMatrix * c; vUv = uv; vA = aAlpha;
        #ifdef USE_INSTANCING_COLOR
          vC = instanceColor;
        #else
          vC = vec3(1.);
        #endif
      }`,
    fragmentShader: `uniform sampler2D map; varying float vA; varying vec2 vUv; varying vec3 vC;
      void main() { float a = texture2D(map, vUv).a * vA; if (a < .003) discard; gl_FragColor = vec4(vC, a); }`,
  });
  const mesh = instanced(g, mat, n); mesh.renderOrder = 2; mesh.receiveShadow = false;
  for (let i = 0; i < n; i++) mesh.setColorAt(i, _c.set(0xffffff));
  return { mesh, aA, aR, n: 0, max: n };
}
function bbPush(B, x, y, z, s, a, col, rot = 0) {
  if (B.n >= B.max || a < .003 || s <= 0) return;
  _m4.makeScale(s, s, s).setPosition(x, y, z);
  B.mesh.setMatrixAt(B.n, _m4); B.mesh.setColorAt(B.n, col); B.aA.array[B.n] = a; B.aR.array[B.n] = rot; B.n++;
}
function bbEnd(B) {
  B.mesh.count = B.n;
  if (B.n) { B.mesh.instanceMatrix.needsUpdate = true; B.mesh.instanceColor.needsUpdate = true; B.aA.needsUpdate = true; B.aR.needsUpdate = true; }
}
let soft;
const PUFFS = [];
function addPuff(o) { PUFFS.push({ drag: 3, rise: .2, rot: R(0, TAU), ...o, col: C(o.col) }); }
function updPuffs(t) {
  for (const p of PUFFS) {
    const a = t - p.t0; if (a < 0 || a > p.life) continue;
    const k = a / p.life, dr = (1 - Math.exp(-p.drag * a)) / p.drag;
    const al = p.a0 * Math.min(1, a / .05) * Math.pow(1 - k, 1.5);
    bbPush(soft, p.p[0] + p.v[0] * dr, p.p[1] + p.v[1] * dr + p.rise * a, p.p[2] + p.v[2] * dr, lerp(p.s0, p.s1, eOut(k)), al, p.col, p.rot + .4 * a);
  }
}
function dustRing(t0, x, y, z, n, r, col, s1 = .45, a0 = .4, sp = 1) {
  for (let j = 0; j < n; j++) {
    const a = j / n * TAU + R(-.3, .3), c = Math.sin(a), s = Math.cos(a);
    addPuff({ t0: t0 + R(0, .03), p: [x + c * r, y, z + s * r], v: [c * R(.8, 1.3) * sp, R(.05, .25), s * R(.8, 1.3) * sp], s0: .1, s1: s1 * R(.8, 1.2), life: R(.5, .8), a0, col });
  }
}

// ÉCLATS SOLIDES (paillettes de vert-de-gris) : trajectoire balistique fermée, posés au sol puis fondus.
function bitsMesh(n, geo, mat) {
  const mesh = instanced(geo, mat, n); mesh.receiveShadow = false;
  for (let i = 0; i < n; i++) mesh.setColorAt(i, _c.set(0xffffff));
  return { mesh, list: [], n: 0 };
}
let flakes;
function addBit(B, o) {
  const b = { g: GRAV, floor: -9, spin: [R(-14, 14), R(-14, 14), R(-14, 14)], ...o, col: C(o.col ?? 0xffffff) };
  const dy = b.p[1] - b.floor;
  b.land = dy <= 0 ? 0 : (b.v[1] + Math.sqrt(b.v[1] * b.v[1] + 2 * b.g * dy)) / b.g;
  B.list.push(b);
}
function updBits(B, t) {
  B.n = 0;
  for (const b of B.list) {
    const a = t - b.t0; if (a < 0 || a > b.life) continue;
    const af = Math.min(a, b.land);
    const x = b.p[0] + b.v[0] * af, y = b.p[1] + b.v[1] * af - .5 * b.g * af * af, z = b.p[2] + b.v[2] * af;
    const sc = b.s * (1 - eIn(clamp((a - b.life * .6) / (b.life * .4))));
    if (sc <= 0) continue;
    _e.set(b.spin[0] * af, b.spin[1] * af, b.spin[2] * af); _q.setFromEuler(_e);
    _m4.compose(_v.set(x, Math.max(y, b.floor), z), _q, _s.set(sc, sc * (b.flat ?? 1), sc));
    B.mesh.setMatrixAt(B.n, _m4); B.mesh.setColorAt(B.n, b.col); B.n++;
  }
  B.mesh.count = B.n;
  if (B.n) { B.mesh.instanceMatrix.needsUpdate = true; B.mesh.instanceColor.needsUpdate = true; }
}

// matériaux partagés du module
let envMap, ironMat, ironDarkMat, brassMat, copperSolidMat, envMats = [];

// ===========================================================================================================
// GALERIE : 12 consoles, plancher, 24 balustres, main courante
const CORBEL_ORDER = [1, 2, 0, 3, 11, 4, 10, 5, 9, 6, 8, 7];       // depuis la facette face caméra (θ 30°), des deux côtés
let corbels = [], floorMesh, balusters = [], rail;
function buildGallery() {
  // consoles : équerre pleine percée d'un rond, origine au point d'attache (haut, contre le mur)
  const sh = new THREE.Shape();
  sh.moveTo(-.03, 0); sh.lineTo(.64, 0); sh.lineTo(.64, -.07); sh.lineTo(.55, -.088);
  sh.quadraticCurveTo(.2, -.15, .06, -.46); sh.lineTo(-.03, -.48); sh.lineTo(-.03, 0);
  const hole = new THREE.Path(); hole.absarc(.24, -.11, .04, 0, TAU, true); sh.holes.push(hole);
  const cg = new THREE.ExtrudeGeometry(sh, { depth: .08, bevelEnabled: false, curveSegments: 5 }); cg.translate(0, 0, -.04);
  const corbelMat = M(COL.corbel, { roughness: .6, metalness: .25, envMap, envMapIntensity: .35 });
  const dApo = rAt(G.y) * APO;
  for (let i = 0; i < 12; i++) {
    const th = i * 30 * DEG, m = mk(cg, corbelMat, Math.sin(th) * (dApo - .005), G.y, Math.cos(th) * (dApo - .005));
    m.rotation.y = th - Math.PI / 2; m.visible = false; corbels.push(m);
  }
  // plancher : tôle larmée sur le dessus (texture), chant et dessous unis (uv bloqués dans un coin de la texture)
  const fg = new THREE.CylinderGeometry(G.r, G.r, G.top - G.y, 24);
  const nrm = fg.attributes.normal, uv = fg.attributes.uv;
  for (let i = 0; i < uv.count; i++) if (nrm.getY(i) < .5) uv.setXY(i, .004, .004);
  floorMesh = mk(fg, M(0xffffff, { map: floorTex(), roughness: .75, metalness: .2, envMap, envMapIntensity: .3 }), 0, (G.y + G.top) / 2, 0);
  floorMesh.visible = false; SH.galleryFloor = floorMesh;
  // balustres : tige, bague et petite tête (pivot en bas)
  const bg = merge([
    bake(new THREE.CylinderGeometry(.022, .024, .55, 6).translate(0, .275, 0)),
    bake(new THREE.OctahedronGeometry(.042, 0).scale(1, 1.25, 1).translate(0, .17, 0)),
    bake(new THREE.CylinderGeometry(.034, .034, .03, 6).translate(0, .015, 0)),
  ]);
  for (let k = 0; k < 24; k++) {
    const th = k * 15 * DEG, m = mk(bg, ironDarkMat, Math.sin(th) * G.railR, G.top, Math.cos(th) * G.railR);
    m.castShadow = false; m.visible = false; balusters.push(m);
  }
  // main courante
  const rg = new THREE.TorusGeometry(G.railR, .035, 6, 40); rg.rotateX(Math.PI / 2);
  rail = mk(rg, ironDarkMat, 0, G.railY, 0); rail.visible = false;
  // sons
  for (let j = 0; j < 12; j += 2) ev(T.corbel0 + j * T.corbelDt, "console");
  ev(T.floor, "plancher_fer");
  for (let j = 0; j < 24; j += 2) ev(T.bal0 + j * T.balDt + .11, "barreau", { f: PENT[j / 2] });
  ev(T.rail, "rampe");
  dustRing(T.floor, 0, G.top + .02, 0, 14, 1.45, 0x9a958c, .5, .38, .9);
  dustRing(T.rail, 0, G.railY - .02, 0, 10, 1.42, 0x9a958c, .3, .22, .5);
}
function updGallery(t) {
  CORBEL_ORDER.forEach((i, j) => {
    const m = corbels[i], s = popK(t, T.corbel0 + j * T.corbelDt, .22);
    m.visible = s > 0; if (s > 0) m.scale.setScalar(s);
  });
  const fT = T.floor, fd = .22;
  floorMesh.visible = t >= fT - fd;
  if (floorMesh.visible) floorMesh.position.y = (G.y + G.top) / 2 + fallY(t, fT, 1.5, fd, .035, .14);
  for (let j = 0; j < 24; j++) {
    const m = balusters[(3 + j) % 24], s = growK(t, T.bal0 + j * T.balDt, T.balD);
    m.visible = s > 0; if (s > 0) m.scale.set(1, s, 1);
  }
  rail.visible = t >= T.rail - .18;
  if (rail.visible) rail.position.y = G.railY + fallY(t, T.rail, .8, .18, .025, .12);
}

// ===========================================================================================================
// SOUDURE : torche MIG, étincelles (InstancedMesh MeshBasic très clair), arc bleu, cordons, fumée
let torch, sparks, weldLight, beads = [], beadMats = [];
const SPARKS = [];
const weldJoint = w => { const th = T.weldTh[w] * DEG; return V(Math.sin(th) * (G.railR + .035), G.railY - .012, Math.cos(th) * (G.railR + .035)); };
const weldDir = w => {                                     // axe de la torche (de la buse vers la poignée) : côté, au-dessus
  const th = T.weldTh[w] * DEG, tan = V(Math.cos(th), 0, -Math.sin(th)), out = V(Math.sin(th), 0, Math.cos(th));
  return tan.multiplyScalar(-.62).addScaledVector(UP, .72).addScaledVector(out, .32).normalize();
};
function buildWeld() {
  // torche : buse cuivre en bas (origine = bout de la buse), col de cygne, poignée, câble
  torch = group(); torch.visible = false;
  const blackM = M(0x16181a, { roughness: .5 }), copM = M(COL.copper, { roughness: .3, metalness: .6, envMap });
  envMats.push(copM);
  noShadow(mk(new THREE.CylinderGeometry(.006, .006, .02, 6), brassMat, 0, .005, 0, torch));
  noShadow(mk(new THREE.CylinderGeometry(.017, .021, .065, 8), copM, 0, .045, 0, torch));
  noShadow(mk(new THREE.CylinderGeometry(.014, .014, .09, 6), blackM, 0, .12, 0, torch));
  const hg = group(0, .16, 0, torch); hg.rotation.z = .5;
  noShadow(mk(new THREE.CylinderGeometry(.026, .022, .2, 8), blackM, 0, .1, 0, hg));
  noShadow(mk(new THREE.BoxGeometry(.014, .045, .022), M(0xc0392b), .022, .06, 0, hg));
  noShadow(mk(new THREE.CylinderGeometry(.013, .013, 1.6, 6), blackM, 0, 1.0, 0, hg));
  // étincelles
  sparks = instanced(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), 150);
  sparks.receiveShadow = false;
  for (let i = 0; i < 150; i++) sparks.setColorAt(i, _c.setRGB(1, 1, 1));
  T.welds.forEach((tw, w) => {
    const J = weldJoint(w), th = T.weldTh[w] * DEG, out = V(Math.sin(th), 0, Math.cos(th));
    for (let i = 0; i < 48; i++) {
      const u = R(-.35, 1), q = Math.sqrt(1 - u * u), a = R(0, TAU);
      const d = V(Math.cos(a) * q, u, Math.sin(a) * q).addScaledVector(out, .8).normalize(), sp = R(1.1, 3.0);
      const s = { t0: tw + R(0, T.weldD - .02), p: J.clone(), v: d.multiplyScalar(sp), life: R(.28, .62), w: R(.008, .013), bounce: null };
      const yF = G.top + .006, dy = s.p.y - yF, tb = (s.v.y + Math.sqrt(s.v.y * s.v.y + 2 * GRAV * dy)) / GRAV;
      const bx = s.p.x + s.v.x * tb, bz = s.p.z + s.v.z * tb, rb = Math.hypot(bx, bz);
      if (tb < s.life && rb < G.r - .02) s.bounce = { tb, p: V(bx, yF, bz), v: V(s.v.x * .38, (GRAV * tb - s.v.y) * .32, s.v.z * .38) };
      SPARKS.push(s);
    }
    addPuff({ t0: tw + .15, p: [J.x, J.y + .04, J.z], v: [out.x * .1, .25, out.z * .1], s0: .06, s1: .32, life: 1.3, a0: .3, col: 0xd9dde2, rise: .35, drag: 2 });
    addPuff({ t0: tw + .28, p: [J.x, J.y + .06, J.z], v: [out.x * .05, .2, out.z * .05], s0: .05, s1: .26, life: 1.1, a0: .22, col: 0xc9ced4, rise: .3, drag: 2 });
    // cordon de soudure : orange qui refroidit vers le gris acier
    const bm = M(0x4a4440, { roughness: .4, metalness: .3, emissive: 0xff7a26, emissiveIntensity: 0 });
    beadMats.push(bm);
    const b = noShadow(mk(new THREE.IcosahedronGeometry(.024, 0), bm, J.x, J.y, J.z)); b.scale.set(1, .8, 1); b.visible = false; beads.push(b);
    ev(tw, "soudure", { d: T.weldD });
  });
  weldLight = pointLight(scene, 0x9fc8ff, 0, G.railY, 0, 4, 2);
}
function sparkState(s, a, P, Vv) {
  if (s.bounce && a > s.bounce.tb) {
    const b = a - s.bounce.tb, B = s.bounce;
    P.set(B.p.x + B.v.x * b, Math.max(B.p.y, B.p.y + B.v.y * b - .5 * GRAV * b * b), B.p.z + B.v.z * b);
    Vv.set(B.v.x, B.v.y - GRAV * b, B.v.z); return;
  }
  P.set(s.p.x + s.v.x * a, s.p.y + s.v.y * a - .5 * GRAV * a * a, s.p.z + s.v.z * a);
  Vv.set(s.v.x, s.v.y - GRAV * a, s.v.z);
}
function updWeld(t) {
  // torche : arrive d'en haut, soude, glisse au joint suivant, repart
  const tw = T.welds;
  torch.visible = t >= T.torchIn[0] && t < T.torchOut[1];
  if (torch.visible) {
    let w = 0, k = 0;
    if (t >= tw[0] + T.weldD && t < tw[1]) { w = 0; k = eInOut(lin(tw[0] + T.weldD + .02, tw[1] - .02, t)); }
    else if (t >= tw[1] + T.weldD && t < tw[2]) { w = 1; k = eInOut(lin(tw[1] + T.weldD + .02, tw[2] - .02, t)); }
    else w = t < tw[1] ? 0 : t < tw[2] ? 1 : 2;
    const J0 = weldJoint(w), J1 = weldJoint(Math.min(2, w + 1)), D0 = weldDir(w), D1 = weldDir(Math.min(2, w + 1));
    _v.copy(J0).lerp(J1, k); _v2.copy(D0).lerp(D1, k).normalize();
    _v.addScaledVector(_v2, .012 + .09 * Math.sin(Math.PI * k));
    const kin = 1 - eOut(lin(T.torchIn[0], T.torchIn[1], t)), kout = eIn(lin(T.torchOut[0], T.torchOut[1], t));
    _v.addScaledVector(_v2, .9 * kin + 1.1 * kout); _v.y += .4 * kin + .5 * kout;
    let jit = 0; for (let i = 0; i < 3; i++) if (t >= tw[i] && t < tw[i] + T.weldD) jit = .004;
    _v.x += (hr(Math.floor(t * 40), 1) - .5) * jit; _v.z += (hr(Math.floor(t * 40), 2) - .5) * jit;
    torch.position.copy(_v); torch.quaternion.setFromUnitVectors(UP, _v2);
    torch.scale.setScalar(1.5 * (1 - .6 * kout));
  }
  // arc électrique : lumière bleue qui scintille (hr), halo bleu-blanc, cordon qui chauffe puis refroidit
  weldLight.intensity = 0;
  for (let w = 0; w < 3; w++) {
    const t0 = tw[w], J = weldJoint(w), a = t - t0;
    beads[w].visible = a >= .03;
    if (a >= .03) {
      beads[w].scale.setScalar(Math.min(1, .35 + a / T.weldD));
      beadMats[w].emissiveIntensity = a < T.weldD ? 3.2 : 3.2 * Math.exp(-(a - T.weldD) * 3.2);
      beadMats[w].emissive.setRGB(1, lerp(.25, .5, Math.exp(-Math.max(0, a - T.weldD) * 3)), .08);
    }
    if (a >= 0 && a < T.weldD) {
      const fl = .3 + .7 * hr(Math.floor(t * 47), w, 3), env = sm(0, .025, a) * (1 - sm(T.weldD - .03, T.weldD, a));
      weldLight.intensity = 7 * fl * env;
      const th = T.weldTh[w] * DEG;
      weldLight.position.set(J.x + Math.sin(th) * .25, J.y + .12, J.z + Math.cos(th) * .25);
      camPos(t, _v3); _v4.copy(_v3).sub(J).normalize().multiplyScalar(.05).add(J);
      bbPush(soft, _v4.x, _v4.y, _v4.z, (.16 + .14 * fl) * env, .95 * env, _c.setRGB(2.6 * fl + 1, 3.6 * fl + 1.2, 6 * fl + 2), t * 9);
      bbPush(soft, _v4.x, _v4.y, _v4.z, .55 * env, .22 * env * fl, _c.setRGB(.7, 1.1, 2.2), 0);
    }
  }
  // étincelles
  let n = 0;
  if (t > tw[0] - .05 && t < tw[2] + T.weldD + .8) {
    for (const s of SPARKS) {
      const a = t - s.t0; if (a < 0 || a > s.life || n >= 150) continue;
      sparkState(s, a, _v, _v2);
      const sp = _v2.length(), k = a / s.life;
      _q.setFromUnitVectors(ZZ, _v2.normalize());
      const w = s.w * (1 - .6 * k);
      _m4.compose(_v, _q, _s.set(w, w, .012 + sp * .016 * (1 - k * .5)));
      sparks.setMatrixAt(n, _m4);
      const hot = Math.exp(-a * 7);
      sparks.setColorAt(n, _c.setRGB(lerp(4.5, 6, hot) * (1 - .5 * k), lerp(1.6, 6.5, hot) * (1 - .6 * k), lerp(.35, 8, hot) * (1 - .7 * k)));
      n++;
    }
  }
  sparks.count = n;
  if (n) { sparks.instanceMatrix.needsUpdate = true; sparks.instanceColor.needsUpdate = true; }
}

// ===========================================================================================================
// LANTERNE : base octogonale, montants, lentille de Fresnel, ampoule, 8 vitres (+ reflets et mastic), anneau du haut
let lantern, baseG, mullions = [], lensRings = [], lensFrame, bulbG, panes = [], putties = [], topRing;
const MULL_ORDER = [2, 3, 4, 5, 6, 7, 0, 1];              // depuis le coin face caméra (θ 112.5° à 27.3)
const PANE_ORDER = [4, 3, 5, 2, 6, 1, 7, 0];              // θ 180 (face caméra), 135, 225, 90, 270, 45, 315, 0
const LENS_R = [[.26, .32], [.32, .36], [.36, .36], [.36, .32], [.32, .26]];
function buildLantern() {
  lantern = group(); SH.lantern = lantern;
  // base : tambour octogonal, rebords, petite porte (θ 180°), tige porte-ampoule (pivot en bas, à 7.52)
  baseG = group(0, G.top, 0, lantern); baseG.visible = false;
  const oct = (r, h, y, mat, open = false) => mk(new THREE.CylinderGeometry(r, r, h, 8, 1, open, -Math.PI / 8), mat, 0, y, 0, baseG);
  oct(.8, .35, .175, ironMat); oct(.85, .04, .02, ironMat); oct(.83, .03, .35, ironMat);
  const door = noShadow(mk(new THREE.BoxGeometry(.3, .24, .025), M(0x1b3a31, { roughness: .6 }), 0, .17, -(.8 * Math.cos(Math.PI / 8) + .006), baseG));
  door.rotation.y = Math.PI;
  noShadow(mk(new THREE.SphereGeometry(.018, 6, 4), brassMat, .1, .17, -(.8 * Math.cos(Math.PI / 8) + .022), baseG));
  noShadow(mk(new THREE.CylinderGeometry(.013, .013, .3, 6), brassMat, 0, .5, 0, baseG));
  noShadow(mk(new THREE.CylinderGeometry(.11, .14, .03, 8), brassMat, 0, .38, 0, baseG));
  ev(T.base, "tole");
  // montants aux coins (r .78, θ 22.5° + 45°k), pivot en bas
  const mg = new THREE.BoxGeometry(.06, LANTERN.y1 - LANTERN.y0, .06); mg.translate(0, (LANTERN.y1 - LANTERN.y0) / 2, 0);
  for (let k = 0; k < 8; k++) {
    const th = (22.5 + 45 * k) * DEG, m = mk(mg, ironMat, Math.sin(th) * LANTERN.r, LANTERN.y0, Math.cos(th) * LANTERN.r, lantern);
    m.rotation.y = th; m.visible = false; mullions.push(m);
  }
  for (let j = 0; j < 8; j += 2) ev(T.mull0 + j * T.mullDt + .06, "montant");
  // lentille : 5 anneaux en dents de scie (prismes de Fresnel), verre crème légèrement émissif
  const lensMat = M(0xffe6ad, { transparent: true, opacity: .72, depthWrite: false, roughness: .08, metalness: .05, emissive: 0xffd27a, emissiveIntensity: .05, envMap, envMapIntensity: .8 });
  SH.lensMat = lensMat; envMats.push(lensMat);
  LENS_R.forEach(([rb, rt], k) => {
    const pts = [], nT = 3, h = .15;
    for (let i = 0; i <= nT; i++) {
      const y = i / nT * h, r = lerp(rb, rt, y / h);
      pts.push(new THREE.Vector2(r, y));
      if (i < nT) { const y2 = (i + .8) / nT * h; pts.push(new THREE.Vector2(lerp(rb, rt, y2 / h) + .022, y2)); }
    }
    const m = noShadow(mk(new THREE.LatheGeometry(pts, 12), lensMat, 0, 7.9 + .15 * k, 0, lantern));
    m.renderOrder = 1; m.visible = false; m.receiveShadow = false; lensRings.push(m);
    ev(T.lens[k], "lentille", { f: [1175, 1319, 1480, 1760, 1976][k] });
  });
  // cadre laiton de la lentille : bagues haut et bas, 4 montants ; il se pose juste après le dernier anneau
  lensFrame = group(0, 7.9, 0, lantern); lensFrame.visible = false;
  for (const [y, r] of [[0, .3], [.75, .3]]) { const g = noShadow(mk(new THREE.TorusGeometry(r, .022, 4, 12), brassMat, 0, y, 0, lensFrame)); g.rotation.x = Math.PI / 2; }
  for (let k = 0; k < 4; k++) {
    const a = (45 + 90 * k) * DEG, bar = noShadow(mk(new THREE.BoxGeometry(.022, .75, .022), brassMat, 0, .375, 0, lensFrame));
    bar.position.x = Math.sin(a) * .385; bar.position.z = Math.cos(a) * .385; bar.rotation.y = a;
  }
  // ampoule et douille
  bulbG = group(0, 8.27, 0, lantern); bulbG.visible = false;
  const bulbMat = M(0xfff6e0, { roughness: .25, emissive: COL.bulb, emissiveIntensity: 0 }); SH.bulbMat = bulbMat;
  noShadow(mk(new THREE.SphereGeometry(.1, 10, 8), bulbMat, 0, 0, 0, bulbG));
  noShadow(mk(new THREE.CylinderGeometry(.045, .035, .07, 8), brassMat, 0, -.11, 0, bulbG));
  ev(T.bulb, "clignote");
  // vitres (SH.paneMat), reflets en biais, joint de mastic qui file sous la vitre une fois posée
  const paneMat = M(COL.glass, { transparent: true, opacity: .35, depthWrite: false, side: THREE.DoubleSide, roughness: .05, metalness: .1, emissive: 0xffc27a, emissiveIntensity: 0, envMap, envMapIntensity: .9 });
  SH.paneMat = paneMat; envMats.push(paneMat);
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .3, depthWrite: false });
  const puttyMat = M(0xd6cfbf, { roughness: .9 });
  const pg = new THREE.PlaneGeometry(.55, .86), gl1 = new THREE.PlaneGeometry(.05, .5), gl2 = new THREE.PlaneGeometry(.025, .36);
  const apo = .70, yc = (LANTERN.y0 + LANTERN.y1) / 2;
  for (let k = 0; k < 8; k++) {
    const th = 45 * k * DEG, p = new THREE.Mesh(pg, paneMat); p.renderOrder = 1;
    p.position.set(Math.sin(th) * apo, yc, Math.cos(th) * apo); p.rotation.y = th; lantern.add(p); p.visible = false;
    const a = new THREE.Mesh(gl1, glintMat), b = new THREE.Mesh(gl2, glintMat);
    a.position.set(-.08, .06, .004); a.rotation.z = -.55; b.position.set(.06, .02, .004); b.rotation.z = -.55; a.renderOrder = b.renderOrder = 1;
    p.add(a, b);
    const pu = [];
    for (const sy of [-1, 1]) { const q = noShadow(mk(new THREE.BoxGeometry(.53, .016, .016), puttyMat, 0, sy * .422, .01, p)); q.visible = false; pu.push(q); }
    panes.push(p); putties.push(pu);
  }
  PANE_ORDER.forEach((k, j) => {
    const tl = T.pane0 + j * T.paneDt + .18;
    ev(tl, "vitre_note", { f: PENT[j] }); ev(tl + .12, "mastic");
  });
  // anneau du haut (8.77 → 8.85)
  topRing = mk(new THREE.CylinderGeometry(.84, .84, .08, 8, 1, false, -Math.PI / 8), ironMat, 0, (LANTERN.y1 + LANTERN.domeY) / 2, 0, lantern);
  topRing.visible = false;
  ev(T.top, "tole", { v: .5 });
}
function updLantern(t) {
  const sb = popK(t, T.base, .26); baseG.visible = sb > 0; if (sb > 0) baseG.scale.setScalar(sb);
  MULL_ORDER.forEach((k, j) => { const m = mullions[k], s = growK(t, T.mull0 + j * T.mullDt, T.mullD); m.visible = s > 0; if (s > 0) m.scale.set(1, s, 1); });
  lensRings.forEach((m, k) => {
    const tl = T.lens[k], dF = .14; m.visible = t >= tl - dF;
    if (m.visible) m.position.y = 7.9 + .15 * k + fallY(t, tl, 1.0, dF, .012, .1);
  });
  const sf = growK(t, T.lens[4] + .06, .14); lensFrame.visible = sf > 0; if (sf > 0) lensFrame.scale.set(1, sf, 1);
  // ampoule : descend dans la lentille par le haut, se pose à 28.7, puis 2 éclairs de test (halo, pas l'émissif)
  bulbG.visible = t >= T.bulb - .16;
  if (bulbG.visible) bulbG.position.y = 8.27 + fallY(t, T.bulb, .62, .16, .01, .08);
  for (const [a, b] of [[28.74, 28.79], [28.83, 28.9]]) if (t >= a && t < b) {
    const k = Math.sin(Math.PI * (t - a) / (b - a));
    camPos(t, _v3); _v3.sub(_v4.set(0, 8.27, 0)).normalize(); _v4.addScaledVector(_v3, .2);
    bbPush(soft, _v4.x, _v4.y, _v4.z, .5 * k, .85 * k, _c.setRGB(5, 3.6, 1.6));
  }
  PANE_ORDER.forEach((k, j) => {
    const p = panes[k], t0 = T.pane0 + j * T.paneDt, th = 45 * k * DEG;
    p.visible = t >= t0;
    if (p.visible) {
      const u = 1 - eOut(clamp((t - t0) / T.paneD)), d = .70 + .8 * u;
      p.position.set(Math.sin(th) * d, (LANTERN.y0 + LANTERN.y1) / 2 + .12 * u, Math.cos(th) * d);
    }
    const tm = t0 + .18 + .06;
    putties[k].forEach((q, i) => { const s = clamp((t - tm - i * .04) / .1); q.visible = s > 0; if (s > 0) q.scale.set(Math.max(.01, eOut(s)), 1, 1); });
  });
  topRing.visible = t >= T.top - .16;
  if (topRing.visible) topRing.position.y = (LANTERN.y1 + LANTERN.domeY) / 2 + fallY(t, T.top, .8, .16, .02, .1);
}

// ===========================================================================================================
// DÔME : double copie vert-de-gris / cuivre (plans de coupe en x monde), intérieur sombre, anneau de levage
let domeG, verdMesh, copperMesh, eyeMesh, planeV, planeC;
const Qlying = new THREE.Quaternion(), aLying = new THREE.Vector3(), ScL = new THREE.Vector3();
const verd = C(COL.verdigris);
function domeParts(colorFn) {
  const ph0 = 22.5 * DEG, parts = [];
  const tag = (g, name) => paint(g, (c, i) => colorFn(name, c, i));
  parts.push(tag(bake(new THREE.SphereGeometry(DOME_R, 16, 6, ph0, TAU, 0, Math.PI / 2).translate(0, RIM_H, 0)), "shell"));
  parts.push(tag(bake(new THREE.CylinderGeometry(RIM_R, RIM_R, RIM_H, 16, 1, true, -Math.PI / 8).translate(0, RIM_H / 2, 0)), "band"));
  parts.push(tag(bake(new THREE.RingGeometry(.84, RIM_R, 16, 1, ph0).rotateX(-Math.PI / 2).translate(0, RIM_H, 0)), "band"));
  parts.push(tag(bake(new THREE.RingGeometry(.74, RIM_R, 16, 1, ph0).rotateX(Math.PI / 2)), "band"));
  parts.push(tag(bake(new THREE.CylinderGeometry(.08, .12, .032, 8, 1, false, -Math.PI / 8).translate(0, APEX - .006, 0)), "collar"));
  for (let k = 0; k < 8; k++) {                            // nervures (joints debout) sur les 8 méridiens des coins
    const th = (22.5 + 45 * k) * DEG, dx = Math.sin(th), dz = Math.cos(th);
    const P = a => V(Math.sin(a) * dx * (DOME_R + .008), RIM_H + Math.cos(a) * (DOME_R + .008), Math.sin(a) * dz * (DOME_R + .008));
    for (let i = 1; i < 6; i++) {
      const a0 = i * 15 * DEG, a1 = (i + 1) * 15 * DEG, mid = (a0 + a1) / 2;
      parts.push(tag(segBox(P(a0), P(a1), .032, .022, V(Math.sin(mid) * dx, Math.cos(mid), Math.sin(mid) * dz)), "rib"));
    }
  }
  return merge(parts);
}
function verdColor(name, c, i) {
  const h = hr(c.x * 7.1, c.y * 5.3, c.z * 3.7), h2 = hr(c.z * 4.1, c.x * 9.7, c.y * 2.3);
  if (name === "rib") return _c.set(0x4a8270).offsetHSL(0, 0, (h - .5) * .05);
  if (name === "collar") return _c.set(0x3f6c5c);
  if (name === "band") return _c.set(h < .3 ? 0x3b5f52 : 0x4c7d6b).offsetHSL(0, 0, (h2 - .5) * .05);
  const up = clamp((c.y - RIM_H) / DOME_R), az = Math.atan2(c.x, c.z) / DEG, rib = Math.abs((((az - 22.5) % 45) + 67.5) % 45 - 22.5);
  _c.copy(verd).lerp(C(0x93ccb6), up * up * .5);                      // patine crayeuse vers le haut
  if (rib < 7) _c.lerp(C(0x3d6e5f), .45 * (1 - up));                 // coulures sombres sous les nervures
  if (h < .1) _c.lerp(C(0x36614f), .5);
  else if (h < .15) _c.lerp(C(0x6f7d58), .35);                       // bronze qui perce
  else if (h2 < .28) _c.lerp(C(0xb2dfcc), .32);
  return _c.offsetHSL((h2 - .5) * .015, 0, (h - .5) * .05);
}
function copperColor(name, c, i) {
  const h = hr(c.x * 6.3, c.y * 4.9, c.z * 8.1);
  if (name === "rib") return _c.set(0xe09a55);
  if (name === "collar") return _c.set(0xb36a30);
  if (name === "band") return _c.set(0xb06630).offsetHSL(0, 0, (h - .5) * .04);
  return _c.set(COL.copper).offsetHSL((h - .5) * .015, 0, (h - .5) * .07);
}
function buildDome() {
  planeV = cutPlane("x", "above"); setCut(planeV, -9);
  planeC = cutPlane("x", "below"); setCut(planeC, -9);
  const verdMat = M(0xffffff, { vertexColors: true, roughness: .92, clippingPlanes: [planeV] });
  const copperMat = M(0xffffff, { vertexColors: true, roughness: .36, metalness: .6, envMap, envMapIntensity: .8, clippingPlanes: [planeC] });
  envMats.push(copperMat);
  domeG = group(L.x, L.y, L.z); SH.dome = domeG;
  verdMesh = mk(domeParts(verdColor), verdMat, 0, 0, 0, domeG);
  copperMesh = mk(domeParts(copperColor), copperMat, 0, 0, 0, domeG);
  const ig = new THREE.SphereGeometry(DOME_R - .06, 16, 6, 22.5 * DEG, TAU, 0, Math.PI / 2);
  ig.deleteAttribute("uv"); ig.deleteAttribute("normal");
  const igm = mergeVertices(ig, 1e-5); igm.computeVertexNormals();           // coque intérieure étanche (pas de fente à la couture)
  const inner = mk(igm, M(0x5a3826, { side: THREE.BackSide, roughness: .8 }), 0, RIM_H, 0, domeG);
  inner.castShadow = inner.receiveShadow = false;               // paroi épaisse : pas de z-fighting avec les nervures vues de loin
  eyeMesh = noShadow(mk(new THREE.TorusGeometry(.035, .009, 4, 10), ironDarkMat, 0, APEX + .045, 0, domeG));
  domeG.userData = { apex: APEX, R: DOME_R, rimR: RIM_R, seatedY: LANTERN.domeY };
  // pose couchée
  aLying.set(Math.cos(LY.el) * Math.sin(LY.th), Math.sin(LY.el), Math.cos(LY.el) * Math.cos(LY.th));
  Qlying.setFromUnitVectors(UP, aLying).multiply(_q.setFromAxisAngle(UP, LY.roll));
  ScL.set(0, RIM_H, 0).applyQuaternion(Qlying).add(V(L.x, L.y, L.z));
  domeG.quaternion.copy(Qlying); domeG.updateMatrixWorld(true);
  ev(T.seat, "dome_bong");
}
// balancement (pivot = anneau du sommet) : libre après l'arrachement, puis inertie du bras qui pivote ; nul avant 35.4
function swayQuat(t, out) {
  out.identity();
  if (t < 33.95 || t > T.swing1) return out;
  const a = t - 33.95, damp = Math.exp(-a * .95) * sm(33.95, 34.3, t) * (1 - sm(35.1, 35.32, t));
  const ax = .12 * Math.sin(TAU * .78 * a) * damp, az = .075 * Math.sin(TAU * .61 * a + 1.2) * damp;
  out.setFromEuler(_e.set(ax, 0, az));
  if (t > T.swing0) {                                      // le dôme traîne derrière le bras, puis le rattrape
    const u = lin(T.swing0, T.swing1, t), th = -Math.PI / 4 + Math.PI * eInOut(u);
    const beta = .05 * Math.sin(TAU * u) * (1 - sm(35.33, 35.43, t)), dx = Math.cos(th), dz = -Math.sin(th);
    out.multiply(_q3.setFromAxisAngle(_v4.set(-dz, 0, dx).normalize(), -beta));
  }
  return out;
}
function domePose(t) {
  const P = DOME_PATH(t);
  const k = eInOut(lin(T.hoist + .03, T.up1, t));
  _q.slerpQuaternions(Qlying, QUP, k);
  swayQuat(t, _q2);
  domeG.quaternion.copy(_q2).multiply(_q);
  _v.set(0, APEX, 0); _v2.copy(_v).applyQuaternion(_q2);
  domeG.position.copy(P).add(_v).sub(_v2);
  let s = 1;
  if (t > T.seat) { const a = t - T.seat; s = 1 + .016 * Math.sin(TAU * 10.5 * a) * Math.exp(-a * 5.5); }
  domeG.scale.setScalar(s);
  domeG.updateMatrixWorld(true);
}

// ===========================================================================================================
// POLISSEUSE ORBITALE sur le dôme couché ; éclats de brillance
let polG, padG, glints = [];
const ray = new THREE.Raycaster();
// front du polissage (plan x monde) : traverse vite les parties hors champ, lentement la bande visible du gros plan S7
const XV = { l: -2.3, r: -1.3 };
function frontX(t) {
  if (t < T.pol0) return -9;
  if (t >= T.pol1) return 99;
  if (t < T.pol0 + .07) return lerp(-2.9, XV.l, lin(T.pol0, T.pol0 + .07, t));
  if (t < T.pol1 - .07) return lerp(XV.l, XV.r, lin(T.pol0 + .07, T.pol1 - .07, t));
  return lerp(XV.r, -.9, lin(T.pol1 - .07, T.pol1, t));
}
function measureVisibleStrip() {                           // bande du dôme couché visible dans le gros plan (au build)
  let l = 9, r = -9; ray.far = 50;
  for (const tt of [31.8, 32.5, 33.2]) {
    setPcam(tt);
    for (const sy of [.42, .55, .68, .8]) for (const sx of [.05, .95]) {
      ray.setFromCamera(new THREE.Vector2(sx * 2 - 1, 1 - sy * 2), pcam);
      const h = ray.intersectObject(verdMesh, false)[0];
      if (h) { l = Math.min(l, h.point.x); r = Math.max(r, h.point.x); }
    }
  }
  if (l < r) { XV.l = l - .04; XV.r = r + .04; }
}
// point de travail sur la face visible du dôme couché, à l'abscisse x, au paramètre u ∈ [0,1] (bas → haut)
function domeSpot(x, u, t, P, N) {
  camPos(clamp(t, 31.6, 33.49), _v3); setPcam(clamp(t, 31.6, 33.49));
  const xs = clamp(x, ScL.x - .8, ScL.x + .82), dxs = xs - ScL.x, rho = Math.sqrt(Math.max(.0001, DOME_R * DOME_R - dxs * dxs));
  let lo = null, hi = null;
  for (let ph = -40; ph <= 150; ph += 5) {
    const f = ph * DEG;
    _v.set(xs, ScL.y + rho * Math.sin(f), ScL.z + rho * Math.cos(f));
    _v2.copy(_v).sub(ScL).divideScalar(DOME_R);
    const ok = _v2.dot(aLying) > .1 && _v.y > 1.14 && _v2.dot(_v4.copy(_v3).sub(_v).normalize()) > .28 && onScreen(_v, .04, .96, .34, .9);
    if (ok) { if (lo === null) lo = f; hi = f; } else if (lo !== null) break;
  }
  if (lo === null) { lo = hi = 60 * DEG; }
  const f = lerp(lo + .1 * (hi - lo), hi - .1 * (hi - lo), u);
  N.set(0, Math.sin(f), Math.cos(f)).multiplyScalar(rho).add(_v.set(dxs, 0, 0)).normalize();
  _v.copy(ScL).addScaledVector(N, DOME_R + .5);
  ray.set(_v, _v2.copy(N).negate()); ray.far = 2;
  const hit = ray.intersectObject(verdMesh, false)[0];
  if (hit) P.copy(hit.point); else P.copy(ScL).addScaledVector(N, DOME_R);
  return P;
}
const zig = t => .5 - .5 * Math.cos(TAU * 1.35 * Math.max(0, t - T.pol0));
function buildPolisher() {
  measureVisibleStrip();
  polG = group(); polG.visible = false;
  padG = group(0, 0, 0, polG);
  noShadow(mk(new THREE.CylinderGeometry(.2, .2, .045, 12), M(0xcfc6a8, { roughness: 1 }), 0, .0225, 0, padG));
  noShadow(mk(new THREE.BoxGeometry(.07, .008, .045), M(0xe8e2d0, { roughness: 1 }), .13, .047, 0, padG));
  noShadow(mk(new THREE.CylinderGeometry(.15, .17, .03, 10), M(0x25282b, { roughness: .6 }), 0, .06, 0, polG));
  const blue = M(0x2f6fb3, { roughness: .45, metalness: .1 });
  noShadow(mk(new THREE.BoxGeometry(.16, .12, .24), blue, 0, .135, 0, polG));
  noShadow(mk(new THREE.CylinderGeometry(.065, .07, .1, 8), M(0x245a94, { roughness: .45 }), 0, .23, -.03, polG));
  noShadow(mk(new THREE.SphereGeometry(.05, 8, 6), M(0x141618, { roughness: .5 }), 0, .3, -.03, polG));
  const hd = noShadow(mk(new THREE.CylinderGeometry(.022, .022, .17, 6), M(0x141618, { roughness: .5 }), .15, .14, .02, polG)); hd.rotation.z = Math.PI / 2;
  // éclats de brillance : étoiles à 4 branches (2 octaèdres croisés), très claires pour le bloom
  const gm = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4.6, 3.8) });
  for (let i = 0; i < 5; i++) {
    const g = group(); g.visible = false;
    noShadow(mk(new THREE.OctahedronGeometry(1, 0).scale(.022, .2, .012), gm, 0, 0, 0, g));
    noShadow(mk(new THREE.OctahedronGeometry(1, 0).scale(.2, .022, .012), gm, 0, 0, 0, g));
    noShadow(mk(new THREE.OctahedronGeometry(1, 0).scale(.06, .06, .01), gm, 0, 0, 0, g)).rotation.z = Math.PI / 4;
    glints.push({ g, t0: 0, p: V(0, 0, 0), s: 1 });
  }
  T.glints.forEach((tg, i) => {
    const P = V(0, 0, 0), N = V(0, 0, 0);
    domeSpot(Math.max(XV.l + .1, frontX(tg) - .2), [.62, .3, .72][i], tg, P, N);
    Object.assign(glints[i], { t0: tg, p: P.addScaledVector(N, .03), s: 1 });
    ev(tg, "brillance");
  });
  ev(T.polIn + .1, "polisseuse", { d: +(T.polOut - .13 - T.polIn).toFixed(2) });
  // éclat du BONG sur le dôme posé, côté soleil / caméra
  { camPos(T.seat + .05, _v3); const c0 = V(0, LANTERN.domeY + RIM_H, 0), n = _v3.clone().sub(c0).normalize().add(V(.47, .63, .58)).normalize();
    n.y = Math.max(n.y, .35); n.normalize(); Object.assign(glints[3], { t0: T.seat + .02, p: c0.addScaledVector(n, DOME_R + .03), s: 1.6 }); }
  // poussière de vert-de-gris et paillettes, calculées au build sur le trajet du patin (le dôme est immobile)
  const P = V(0, 0, 0), N = V(0, 0, 0);
  for (let i = 0; i < 46; i++) {
    const t0 = T.pol0 + .05 + i * (T.pol1 - T.pol0 - .1) / 46;
    domeSpot(frontX(t0) + .02, zig(t0), t0, P, N);
    addPuff({ t0, p: [P.x + N.x * .08, P.y + N.y * .08, P.z + N.z * .08], v: [N.x * .5 + R(-.2, .2), N.y * .4 + R(.1, .35), N.z * .5 + R(-.2, .2)], s0: .07, s1: R(.3, .48), life: R(.7, 1.0), a0: .36, col: [0xa9d9c5, 0x9fceb9, 0xc2e4d4][i % 3], rise: .22, drag: 2.5 });
  }
  for (let i = 0; i < 70; i++) {
    const t0 = T.pol0 + .04 + i * (T.pol1 - T.pol0 - .08) / 70;
    domeSpot(frontX(t0) + .02, zig(t0), t0, P, N);
    const a = R(0, TAU), tx = V(Math.cos(a), R(-.2, .6), Math.sin(a)).addScaledVector(N, .6);
    addBit(flakes, { t0, p: [P.x + N.x * .03, P.y + N.y * .03, P.z + N.z * .03], v: [tx.x * R(.5, 1.3), tx.y * R(.6, 1.4) + .4, tx.z * R(.5, 1.3)], g: 6, life: R(.8, 1.3), s: R(.012, .022), floor: 1.065, col: [0x6fae98, 0x5f9e88, 0x8cc7b0, 0x4d8774][i % 4], flat: .35 });
  }
}
function updPolisher(t) {
  setCut(planeV, frontX(t)); setCut(planeC, frontX(t));
  polG.visible = t >= T.polIn && t < T.polOut;
  if (polG.visible) {
    const xf = frontX(clamp(t, T.pol0, T.pol1 - .001)) + .02, P = new THREE.Vector3(), N = new THREE.Vector3();
    domeSpot(xf, zig(t), t, P, N);
    // tangentes pour la petite orbite (r .05, 2.5 Hz)
    const t1 = new THREE.Vector3().crossVectors(N, UP).normalize(), t2 = new THREE.Vector3().crossVectors(N, t1);
    const w = TAU * 2.5 * t, on = sm(T.pol0 - .05, T.pol0 + .05, t) * (1 - sm(T.pol1 - .02, T.pol1 + .05, t));
    P.addScaledVector(t1, .045 * Math.cos(w) * on).addScaledVector(t2, .045 * Math.sin(w) * on);
    const kin = 1 - eOut(lin(T.polIn, T.pol0, t)), kout = eIn(lin(T.pol1, T.polOut, t));
    P.addScaledVector(N, .6 * kin + .5 * kout).addScaledVector(UP, .5 * kin + .9 * kout);
    P.addScaledVector(N, .004 + .003 * Math.sin(TAU * 31 * t));
    polG.position.copy(P);
    polG.quaternion.setFromUnitVectors(UP, N).multiply(_q.setFromAxisAngle(UP, .4 + .25 * Math.sin(TAU * .7 * t)));
    padG.rotation.y = TAU * 4.3 * t;
  }
  for (const g of glints) {
    if (!g.t0) { g.g.visible = false; continue; }
    const u = (t - g.t0 + .04) / .32; g.g.visible = u > 0 && u < 1;
    if (!g.g.visible) continue;
    const k = Math.pow(Math.sin(Math.PI * u), .8) * g.s;
    g.g.position.copy(g.p); camPos(t, _v3); g.g.lookAt(_v3); g.g.rotateZ(1.6 * u);
    g.g.scale.setScalar(Math.max(.001, k));
    bbPush(soft, g.p.x, g.p.y, g.p.z, .5 * k, .55 * k, _c.setRGB(2.2, 2, 1.6));
  }
}

// ===========================================================================================================
// POTENCE, CORDE, TREUIL À CLIQUET ; mottes de tourbe arrachées
let rigTop, armG, winchG, drumG, pawl, ropeMesh, hookG, ropeMat;
const WINCH = { th: -78 * DEG, r: 1.1 };
function buildRig() {
  ropeMat = M(0xd2bf94, { roughness: 1 });
  const postH = POLE.armY - G.top;
  rigTop = group(POLE.x, POLE.armY, POLE.z); rigTop.visible = false;
  mk(new THREE.BoxGeometry(.06, postH, .06), ironDarkMat, 0, -postH / 2, 0, rigTop);
  noShadow(mk(new THREE.BoxGeometry(.2, .03, .2), ironDarkMat, 0, -postH + .015, 0, rigTop));
  const ox = Math.sin(-45 * DEG), oz = Math.cos(-45 * DEG);
  const clamp1 = noShadow(mk(new THREE.BoxGeometry(.12, .035, .05), ironDarkMat, ox * .05, G.railY - POLE.armY, oz * .05, rigTop)); clamp1.rotation.y = -45 * DEG - Math.PI / 2;
  noShadow(mk(new THREE.CylinderGeometry(.05, .05, .1, 8), ironDarkMat, 0, 0, 0, rigTop));
  noShadow(mk(new THREE.CylinderGeometry(.01, .01, postH - .1, 5), ropeMat, -ox * .045, -postH / 2, -oz * .045, rigTop));
  armG = group(0, 0, 0, rigTop);
  mk(new THREE.BoxGeometry(1.42, .05, .05), ironDarkMat, .66, 0, 0, armG);
  const br = noShadow(mk(new THREE.BoxGeometry(.04, .62, .04), ironDarkMat, .22, -.22, 0, armG)); br.rotation.z = -Math.PI / 4;
  const pul = noShadow(mk(new THREE.CylinderGeometry(.065, .065, .035, 10), M(0x8a8f94, { roughness: .4, metalness: .5, envMap }), 1.348 - .065, -.0, 0, armG));
  pul.rotation.x = Math.PI / 2;
  noShadow(mk(new THREE.CylinderGeometry(.01, .01, 1.3, 5), ropeMat, .64, .036, 0, armG)).rotation.z = Math.PI / 2;
  // treuil sur le plancher : châssis, tambour, roue à rochet, cliquet, manivelle (pivot au sol)
  const wx = Math.sin(WINCH.th) * WINCH.r, wz = Math.cos(WINCH.th) * WINCH.r;
  winchG = group(wx, G.top, wz); winchG.rotation.y = WINCH.th; winchG.visible = false;
  const frame = M(0x7a2a22, { roughness: .6 });
  noShadow(mk(new THREE.BoxGeometry(.28, .03, .2), frame, 0, .015, 0, winchG));
  for (const sx of [-1, 1]) noShadow(mk(new THREE.BoxGeometry(.025, .2, .17), frame, sx * .12, .11, 0, winchG));
  drumG = group(0, .13, 0, winchG);
  const drum = noShadow(mk(new THREE.CylinderGeometry(.06, .06, .2, 10), M(0x3a3d40, { roughness: .5, metalness: .4 }), 0, 0, 0, drumG)); drum.rotation.z = Math.PI / 2;
  const coil = noShadow(mk(new THREE.CylinderGeometry(.072, .072, .15, 10), ropeMat, 0, 0, 0, drumG)); coil.rotation.z = Math.PI / 2;
  const gear = noShadow(mk(new THREE.CylinderGeometry(.09, .09, .02, 10), M(0x9a9fa4, { roughness: .4, metalness: .6, envMap }), -.145, 0, 0, drumG)); gear.rotation.z = Math.PI / 2;
  const crank = group(.15, 0, 0, drumG);
  noShadow(mk(new THREE.BoxGeometry(.02, .16, .02), frame, 0, .07, 0, crank));
  const knob = noShadow(mk(new THREE.CylinderGeometry(.015, .015, .08, 6), M(0x6b4a2f), .045, .15, 0, crank)); knob.rotation.z = Math.PI / 2;
  pawl = noShadow(mk(new THREE.BoxGeometry(.015, .012, .09), M(0x9a9fa4, { metalness: .6, roughness: .4 }), -.145, .1, .02, winchG));
  // corde qui pend (cylindre unitaire refait à chaque image) et crochet
  ropeMesh = noShadow(mk(new THREE.CylinderGeometry(.011, .011, 1, 5), ropeMat)); ropeMesh.visible = false;
  hookG = group(); hookG.visible = false;
  noShadow(mk(new THREE.BoxGeometry(.03, .06, .03), ironDarkMat, 0, .03, 0, hookG));
  const hk = noShadow(mk(new THREE.TorusGeometry(.035, .009, 4, 8, Math.PI * 1.4), ironDarkMat, 0, -.03, 0, hookG)); hk.rotation.z = -.3;
  ev(T.rig, "potence"); ev(T.rope, "corde");
  ev(T.hoist, "cliquet", { d: +(T.swing0 - T.hoist).toFixed(2), n: 14 });
  ev(T.swing0, "grince");
  ev(T.swing1, "cliquet", { d: +(T.seat - T.swing1).toFixed(2), n: 2, v: .7 });
  ev(T.rigOut, "potence", { v: .5 });
  dustRing(T.seat + .01, 0, LANTERN.domeY + .02, 0, 16, .97, 0xb9a88e, .42, .42, .8);
}
// mottes de tourbe contre le bord enterré du dôme couché : immobiles, puis arrachées au redressement
let clods, CLODS = [];
function buildClods() {
  clods = instanced(new THREE.IcosahedronGeometry(1, 0), M(0xffffff, { roughness: 1 }), 24, false);
  clods.receiveShadow = true;
  const yG = 1.05, d = new THREE.Vector3(), pts = [];
  for (let i = 0; i < 64; i++) {                           // intersection de la coque couchée avec le sol (y 1.05)
    const dy = (yG - ScL.y) / DOME_R, q = Math.sqrt(Math.max(0, 1 - dy * dy)), f = i / 64 * TAU;
    d.set(q * Math.cos(f), dy, q * Math.sin(f));
    const q2 = ScL.clone().addScaledVector(d, DOME_R);
    if (d.dot(aLying) > -.02 && Math.hypot(q2.x, q2.z) < 2.62) pts.push(q2);
  }
  const ctr = V(ScL.x, yG, ScL.z);
  for (let i = 0; i < 16 && pts.length; i++) {
    const p = pts[Math.floor(i / 16 * pts.length)].clone(), out = p.clone().sub(ctr).setY(0).normalize();
    p.addScaledVector(out, R(.0, .08)); p.y = yG + R(-.01, .015);
    const s = R(.045, .085), t0 = R(33.76, 33.98);
    CLODS.push({ p, s, t0, v: V(out.x * R(.4, 1.1), R(1.1, 2.3), out.z * R(.4, 1.1)), spin: V(R(-9, 9), R(-9, 9), R(-9, 9)), yaw: R(0, TAU), life: R(.9, 1.3) });
    clods.setColorAt(i, _c.set([0x5b4636, 0x6b543f, 0x7d7448, 0x4e3c2e][i % 4]).offsetHSL(0, 0, R(-.03, .03)));
  }
  clods.instanceColor.needsUpdate = true;
  const rockM = M(0x77726b);
  for (const [x, y, z, r] of [[-1.62, .5, 2.5, .48], [-2.42, .45, 2.0, .44], [-2.1, .32, 2.55, .36]]) {
    const m = mk(jitGeo(new THREE.IcosahedronGeometry(r, 0), .07), rockM, x, y, z); m.scale.y = .85; m.rotation.y = R(0, 6);
  }
  for (let j = 0; j < 7; j++) { const p = pts[Math.floor(j / 7 * pts.length)] || ctr; addPuff({ t0: 33.8 + R(0, .12), p: [p.x, 1.1, p.z], v: [R(-.4, .4), R(.2, .5), R(-.4, .4)], s0: .12, s1: R(.4, .6), life: R(.7, 1), a0: .35, col: 0x8a7458 }); }
}
function updClods(t) {
  if (t > 35.2) { clods.count = 0; return; }
  let n = 0;
  for (const c of CLODS) {
    const a = t - c.t0;
    let x = c.p.x, y = c.p.y, z = c.p.z, sc = c.s, r = 0;
    if (a > 0) {
      const tl = (c.v.y + Math.sqrt(c.v.y * c.v.y)) / GRAV, af = Math.min(a, tl);
      x += c.v.x * af; z += c.v.z * af; y += c.v.y * af - .5 * GRAV * af * af; r = af;
      if (a > c.life) continue;
      sc *= 1 - eIn(clamp((a - c.life * .65) / (c.life * .35)));
    }
    _e.set(c.spin.x * r, c.yaw + c.spin.y * r, c.spin.z * r); _q.setFromEuler(_e);
    _m4.compose(_v.set(x, y, z), _q, _s.set(sc * 1.25, sc * .7, sc));
    clods.setMatrixAt(n++, _m4);
  }
  clods.count = n; clods.instanceMatrix.needsUpdate = true;
}
function updRig(t) {
  const on = t >= T.rig && t < T.rigGone;
  rigTop.visible = winchG.visible = on;
  if (on) {
    const s = popK(t, T.rig, .26), ko = lin(T.rigOut, T.rigGone, t), sOut = 1 - eIn(ko);
    rigTop.scale.setScalar(Math.max(.001, s * sOut)); rigTop.position.y = POLE.armY + 1.6 * eIn(ko);
    winchG.scale.setScalar(Math.max(.001, s * sOut));
    const k = eInOut(lin(T.swing0, T.swing1, t)), thTip = -Math.PI / 4 + Math.PI * k;
    armG.rotation.y = thTip - Math.PI / 2;
    const reel = (DOME_PATH(t).y - L.y) * 1.25;               // tambour : ~1.5 tour pendant le hissage
    drumG.rotation.x = -reel;
    const tooth = TAU / 10, ph = (reel % tooth) / tooth;
    pawl.rotation.x = .25 * (1 - ph) * (t > T.hoist ? 1 : 0);
  }
  // corde qui pend : du bas de la poulie de bout de bras au crochet (anneau du sommet du dôme)
  const rOn = t >= T.rope && t < T.rigGone;
  ropeMesh.visible = hookG.visible = rOn;
  eyeMesh.visible = t < T.vane;
  if (rOn) {
    rigTop.updateMatrixWorld(true);
    armG.localToWorld(_v.set(1.348, -.01, 0));
    domeG.localToWorld(_v2.set(0, APEX + .045, 0));
    const kd = eIn(lin(T.rope, T.hook, t));
    _v3.copy(_v).lerp(_v2, kd);
    if (t < T.hook + .12) _v3.x += .03 * Math.sin(TAU * 3 * (t - T.hook)) * Math.exp(-(t - T.hook) * 20) * (t > T.hook ? 1 : 0);
    const dir = _v4.copy(_v3).sub(_v), len = Math.max(.01, dir.length());
    ropeMesh.position.copy(_v).addScaledVector(dir, .5);
    ropeMesh.quaternion.setFromUnitVectors(UP, dir.normalize());
    ropeMesh.scale.set(1, len, 1);
    hookG.position.copy(_v3); hookG.quaternion.copy(ropeMesh.quaternion);
    const sc = Math.max(.001, 1 - eIn(lin(T.rigOut, T.rigGone, t)));
    hookG.scale.setScalar(sc); ropeMesh.scale.x = ropeMesh.scale.z = sc;
  }
}

// ===========================================================================================================
// GIROUETTE : boule, tige, rose des vents, flèche (SH.vane) — enfants du dôme
let vaneRoot, ball, rod, cross, vaneG;
const VANE_Y0 = 14 * DEG;
function buildVane() {
  vaneRoot = group(0, 0, 0, domeG);
  ball = mk(new THREE.SphereGeometry(.08, 10, 8), copperSolidMat, 0, APEX + .06, 0, vaneRoot); ball.visible = false;
  rod = noShadow(mk(new THREE.CylinderGeometry(.011, .013, .36, 6).translate(0, .18, 0), ironDarkMat, 0, APEX + .1, 0, vaneRoot)); rod.visible = false;
  cross = group(0, APEX + .2, 0, vaneRoot); cross.visible = false;
  for (const ry of [0, Math.PI / 2]) {
    const b = noShadow(mk(new THREE.BoxGeometry(.32, .012, .012), ironDarkMat, 0, 0, 0, cross)); b.rotation.y = ry;
    for (const sx of [-1, 1]) noShadow(mk(new THREE.SphereGeometry(.018, 6, 4), brassMat, Math.cos(ry) * .16 * sx, 0, -Math.sin(ry) * .16 * sx, cross));
  }
  vaneG = group(0, APEX + .33, 0, vaneRoot); vaneG.visible = false; SH.vane = vaneG;
  noShadow(mk(new THREE.BoxGeometry(.46, .022, .022), brassMat, 0, 0, 0, vaneG));
  const tip = noShadow(mk(new THREE.ConeGeometry(.045, .11, 4), brassMat, .28, 0, 0, vaneG)); tip.rotation.z = -Math.PI / 2;
  const fin = new THREE.Shape(); fin.moveTo(0, 0); fin.lineTo(-.16, .085); fin.lineTo(-.13, 0); fin.lineTo(-.16, -.085); fin.lineTo(0, 0);
  noShadow(mk(new THREE.ExtrudeGeometry(fin, { depth: .01, bevelEnabled: false }).translate(0, 0, -.005), brassMat, -.12, 0, 0, vaneG));
  noShadow(mk(new THREE.CylinderGeometry(.02, .02, .04, 6), brassMat, 0, 0, 0, vaneG));
  ev(T.vane, "girouette"); ev(T.vane2, "girouette_grince");
}
function updVane(t) {
  const sb = popK(t, T.vane, .2), sr = growK(t, T.vane + .03, .12), sc = popK(t, T.vane + .07, .2), sv = popK(t, T.vane + .09, .22);
  ball.visible = sb > 0; if (sb > 0) ball.scale.setScalar(sb);
  rod.visible = sr > 0; if (sr > 0) rod.scale.set(1, sr, 1);
  cross.visible = sc > 0; if (sc > 0) cross.scale.setScalar(sc);
  vaneG.visible = sv > 0;
  if (sv > 0) {
    vaneG.scale.setScalar(sv);
    const u = lin(T.vane + .09, T.vane + 1.7, t);
    let yaw = VANE_Y0 + 2 * TAU * (1 - Math.pow(1 - u, 2.6));
    yaw += 40 * DEG * backOut(lin(T.vane2, T.vane2 + 1.0, t)) + .03 * Math.sin(TAU * 3.1 * (t - T.vane2)) * Math.exp(-(t - T.vane2) * 4) * (t > T.vane2 ? 1 : 0);
    vaneG.rotation.y = yaw;
  }
  if (t >= T.vane + .05 && t < T.vane + .4) {               // petit éclat sur la boule
    const k = Math.sin(Math.PI * (t - T.vane - .05) / .35);
    domeG.localToWorld(_v.set(0, APEX + .14, 0));
    bbPush(soft, _v.x, _v.y, _v.z, .3 * k, .6 * k, _c.setRGB(2.4, 2.1, 1.6));
  }
}

// ===========================================================================================================
export function build() {
  setSeed(33);
  envMap = envTex();
  ironMat = M(COL.iron, { roughness: .55, metalness: .25, envMap, envMapIntensity: .45 });
  ironDarkMat = M(COL.ironDark, { roughness: .45, metalness: .35, envMap, envMapIntensity: .5 });
  brassMat = M(COL.brass, { roughness: .3, metalness: .6, envMap, envMapIntensity: 1 });
  copperSolidMat = M(COL.copper, { roughness: .28, metalness: .62, envMap, envMapIntensity: 1.15 });
  envMats.push(ironMat, ironDarkMat, brassMat, copperSolidMat);
  soft = billboards(220, softTex());
  flakes = bitsMesh(80, new THREE.BoxGeometry(1, 1, 1), M(0xffffff, { roughness: .9 }));
  buildGallery(); buildWeld(); buildLantern();
  buildDome(); buildPolisher(); buildRig(); buildClods(); buildVane();
  envMats.forEach(m => { m.userData.env0 = m.envMapIntensity; });
}

export function update(t) {
  soft.n = 0;
  const night = nightK(t);
  for (const m of envMats) m.envMapIntensity = m.userData.env0 * (1 - .85 * night);
  updGallery(t);
  updWeld(t);
  updLantern(t);
  domePose(t);
  updPolisher(t);
  updRig(t);
  updClods(t);
  updVane(t);
  updPuffs(t);
  bbEnd(soft);
  updBits(flakes, t);
}
