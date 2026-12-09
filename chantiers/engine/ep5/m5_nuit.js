// ===========================================================================================================
// Module m5_nuit — épisode 5 « UN KIOSQUE ABANDONNÉ → PATINOIRE DE NOËL », fenêtre 45 → 62.5 s.
// Plans de scene5.js : fin de S11 (45 → 47, vue large), S12 (47 → 56, poussée lente vers la patinoire),
// S13 (56 → 62.5, recul vers le cadre de boucle).
//
//   45.0 → 62.5  neige qui tombe : 440 flocons (0 → 120 à 47, 260 à 50, 420 à 54), chute lente en boucle et dérive
//                (formules fermées en t), teinte par flocon (or, rose, bleu nuit), réchauffée près des lumières.
//   45.5 → 49.0  la neige tient (snowK) : les écailles du toit blanchissent (shader ajouté au matériau de SH.roofTiles :
//                faces tournées vers le ciel, taches qui s'étendent) + bourrelet sur l'égout ; chapeaux sur la margelle,
//                les marches, les rochers du bord, les sapins (coquilles sur les cônes) ; amas posés par lancer de rayons
//                sur le banc, les lanternes, le grand sapin et le panneau (m4). Jamais sur la glace.
//   50.40        interrupteur ; 50.52 → 51.12 les 4 réverbères grésillent et s'allument (avant droit, arrière droit,
//                arrière gauche, avant gauche) ;
//   51.32 → 52.12 chenillard des guirlandes dans l'ordre de SH.bulbMats, puis une vague douce qui court ;
//   52.02 → 52.36 ampoules du sapin de bas en haut ; 52.42 l'étoile (éclat).
//                4 PointLight (kiosque, réverbères arrière gauche/droit, réverbère avant droit), halos additifs, flaques
//                de lumière au sol, reflets sur la glace : traînées additives posées à plat juste au-dessus de la glace,
//                découpées à la forme du bassin, placées au point miroir vu par la caméra de l'instant t.
//   52.00 → 52.68 les patins quittent le banc et sautent sur la glace ; 52.62 → 57.40 grandes courbes, poussées
//                alternées (patineur invisible), penchés dans les virages ; traces fines gravées à SH.scratchY.
//   57.40 → 57.95 pirouette (3 tours) + gerbe de glace pilée ; 57.95 → 58.25 glissade et arrêt dérapé, gerbe, petit tas.
//   58.25 → 62.5 tout reste allumé, la neige continue ; aucun fondu (la boucle repasse à l'image 0).
//
// Registre lu (toujours avec une garde) : SH.SHOTS, SH.pines, SH.rimRocks, SH.steps (intégrateur) ; SH.roofTiles, SH.vane,
// SH.beam (m2) ; SH.iceMat, SH.ice, SH.scratchY (m3) ; SH.bulbMats, SH.lampMats, SH.treeLightMats, SH.starMat, SH.skates (m4).
// m5 écrit à chaque image l'emissiveIntensity des matériaux de m4 (0 avant 50.4). Les patins de m4 sont confiés à un
// groupe intermédiaire (rig) visible avant 52.0 ; ensuite ce sont des copies (mêmes géométries, matériaux copiés avec un
// léger émissif de nuit) placées dans le repère déclaré par m4 (userData.L / R, pointe fwd, origine sous la lame).
// Tout est une fonction pure de t ; hasard : R() au build (après setSeed) ou hr().
// ===========================================================================================================
import { THREE, scene, M, jit, ev, ITEMS, clamp, lerp, sm, lin, eOut, eInOut, hr, R, setSeed, V, C, colAt } from "../core.js";
import { K, KIOSK, STEPS, RINK, rinkOutline, inRink, roofPoint, roofNormal, TREE, LAMPS, LAMP_Y, BENCH, SIGN, ISL, COL, SH, DEG, DUR, nightK, snowK, T, softTex, pointLight } from "./layout.js";

const TAU = Math.PI * 2, GRAV = 9.8;
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = V(0, 0, 0), _v2 = V(0, 0, 0), _v3 = V(0, 0, 0);
const _c = new THREE.Color(), _s = V(1, 1, 1), UP = V(0, 1, 0);
const ROOT = new THREE.Group();
const k01 = (t, t0, d) => clamp((t - t0) / d);
const bump = (a, b, t) => { const k = (t - a) / (b - a); return k <= 0 || k >= 1 ? 0 : Math.sin(Math.PI * k); };
function part(geo, mat, x = 0, y = 0, z = 0, parent = ROOT) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = false; m.receiveShadow = false; parent.add(m); return m;
}
const isUnder = (o, root) => { for (let p = o; p; p = p.parent) if (p === root) return true; return false; };
const matsOf = x => (Array.isArray(x) ? x : x ? [x] : []).filter(m => m && "emissiveIntensity" in m);

// ---------------------------------------------------------------- horaires (s)
const TT = {
  t0: 45.0, neige: 46.0,
  on: T.lightsOn,                                  // 50.4 interrupteur
  lamp: [50.92, 50.72, 51.12, 50.52],              // par indice de LAMPS (BL, BR, FL, FR) : ordre FR 50.52, BR, BL, FL 51.12
  chase0: 51.32, chase1: 52.12,                    // chenillard des guirlandes
  tree0: 52.02, tree1: 52.36, star: 52.42,         // sapin puis étoile
  hop0: T.skate0, land: [52.62, 52.68],            // saut du banc ; atterrissage pied gauche puis pied droit
  strideT0: 52.75, stride: .6, strides: 7,         // 7 poussées alternées (52.75 → 56.95), puis glisse jusqu'à la pirouette
  spin: T.spin, spinEnd: 57.95,                    // pirouette : 3 tours
  stop0: 57.95, skid: 58.0, rest: 58.25,           // sortie, dérapage (arrêt), repos
};
const LAMP_ORDER = [0, 1, 2, 3];

// ===========================================================================================================
// CAMÉRA (lecture seule) : même calcul que camAt() de core.js, à partir de SH.SHOTS.
const _cp = V(0, 0, 0), _ct = V(0, 0, 0);
function camPose(t) {
  const SHOTS = SH.SHOTS;
  if (!SHOTS || !SHOTS.length) { _cp.set(4, 4.5, 12); _ct.set(0, 1, 1); return _cp; }
  const s = SHOTS.find(s => t >= s.t0 && t < s.t1) || SHOTS[SHOTS.length - 1];
  if (s.f) { const [p, g] = s.f(t); _cp.copy(p); _ct.copy(g); }
  else { const k = eInOut(clamp((t - s.t0) / (s.t1 - s.t0))); _cp.copy(s.a[0]).lerp(s.b[0], k); _ct.copy(s.a[1]).lerp(s.b[1], k); }
  return _cp;
}

// ===========================================================================================================
// MATÉRIAUX DE NEIGE
const SNOWGLSL = `
float m5h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float m5vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(m5h21(i), m5h21(i + vec2(1., 0.)), f.x), mix(m5h21(i + vec2(0., 1.)), m5h21(i + vec2(1., 1.)), f.x), f.y); }
float m5fbm(vec2 p){ return .62 * m5vn(p) + .38 * m5vn(p * 2.63 + 7.1); }`;
const VWORLD = `#include <project_vertex>
  vec4 m5w = vec4(transformed, 1.);
  #ifdef USE_INSTANCING
    m5w = instanceMatrix * m5w;
  #endif
  vM5W = (modelMatrix * m5w).xyz;`;
const SNOWU = { cov: { value: 0 }, roof: { value: 0 }, col: { value: C(COL.snow) } };
let MAT = null;
function covMat(key) {                         // neige en taches qui s'étendent (discard selon un bruit du monde)
  const m = M(COL.snow, { roughness: .95, emissive: 0x6f86b8, emissiveIntensity: 0 });
  m.onBeforeCompile = sh => {
    sh.uniforms.uCov = SNOWU.cov;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vM5W;").replace("#include <project_vertex>", VWORLD);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nuniform float uCov; varying vec3 vM5W;\n${SNOWGLSL}`)
      .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
      { float nz = m5fbm(vM5W.xz * 9.1 + vM5W.y * 2.1); if (nz > uCov * 1.3 - .16) discard; }`);
  };
  m.customProgramCacheKey = () => "m5cov" + key;
  return m;
}
function buildMats() {
  MAT = {
    snow: M(COL.snow, { roughness: .95, emissive: 0x6f86b8, emissiveIntensity: 0 }),
    cov: covMat("a"),
    chip: new THREE.MeshBasicMaterial({ color: 0xe9f3fb }),
  };
}
// blanchit les écailles du toit de m2 : faces tournées vers le ciel, taches qui grandissent (uniform SNOWU.roof)
function whitenRoof(mat) {
  if (!mat || !mat.isMeshStandardMaterial) return false;
  const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey ? mat.customProgramCacheKey.bind(mat) : null;
  mat.onBeforeCompile = (sh, r) => {
    if (prev) prev.call(mat, sh, r);
    sh.uniforms.uM5Snow = SNOWU.roof; sh.uniforms.uM5Col = SNOWU.col;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vM5W;").replace("#include <project_vertex>", VWORLD);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nuniform float uM5Snow; uniform vec3 uM5Col; varying vec3 vM5W;\n${SNOWGLSL}`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
      if (uM5Snow > 0.) {
        vec3 m5n = inverseTransformDirection(normal, viewMatrix);
        float m5up = smoothstep(.28, .6, m5n.y);
        float m5z = m5fbm(vM5W.xz * 9.3 + vM5W.y * 3.1);
        float m5c = m5up * max(.55 * smoothstep(.0, .6, uM5Snow), smoothstep(m5z - .09, m5z + .09, uM5Snow * 1.3 - .16));
        diffuseColor.rgb = mix(diffuseColor.rgb, uM5Col, m5c);
        roughnessFactor = mix(roughnessFactor, .95, m5c);
        metalnessFactor = mix(metalnessFactor, 0., m5c);
      }`);
  };
  mat.customProgramCacheKey = () => (prevKey ? prevKey() : "") + "|m5roof";
  mat.needsUpdate = true;
  return true;
}

// ===========================================================================================================
// BILLBOARDS (halos, poudre, éclats) : InstancedMesh d'un quad tourné vers la caméra dans le shader.
function billboards(n, tex, additive, order) {
  const g = new THREE.PlaneGeometry(1, 1);
  const aA = new THREE.InstancedBufferAttribute(new Float32Array(n), 1), aR = new THREE.InstancedBufferAttribute(new Float32Array(n), 1);
  g.setAttribute("aA", aA); g.setAttribute("aR", aR);
  const mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: tex } }, transparent: true, depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: `attribute float aA; attribute float aR; varying float vA; varying vec2 vUv; varying vec3 vC;
      void main() {
        vec4 c = modelViewMatrix * instanceMatrix * vec4(0., 0., 0., 1.);
        float s = length(instanceMatrix[0].xyz), cs = cos(aR), sn = sin(aR);
        c.xy += mat2(cs, sn, -sn, cs) * position.xy * s;
        gl_Position = projectionMatrix * c; vUv = uv; vA = aA;
        #ifdef USE_INSTANCING_COLOR
          vC = instanceColor;
        #else
          vC = vec3(1.);
        #endif
      }`,
    fragmentShader: `uniform sampler2D map; varying float vA; varying vec2 vUv; varying vec3 vC;
      void main() { float a = texture2D(map, vUv).a * vA; if (a < .003) discard; gl_FragColor = vec4(vC, a); }`,
  });
  const mesh = new THREE.InstancedMesh(g, mat, n); mesh.count = 0; mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = false;
  mesh.renderOrder = order; ROOT.add(mesh);
  for (let i = 0; i < n; i++) mesh.setColorAt(i, _c.set(0xffffff));
  return { mesh, aA, aR, n, k: 0 };
}
function bbReset(B) { B.k = 0; }
function bbPush(B, x, y, z, s, a, col, rot = 0) {
  if (B.k >= B.n || a < .003 || s <= 0) return;
  _m4.makeScale(s, s, s).setPosition(x, y, z);
  B.mesh.setMatrixAt(B.k, _m4); B.mesh.setColorAt(B.k, col); B.aA.array[B.k] = a; B.aR.array[B.k] = rot; B.k++;
}
function bbDone(B) {
  B.mesh.count = B.k;
  if (B.k) { B.mesh.instanceMatrix.needsUpdate = true; B.mesh.instanceColor.needsUpdate = true; B.aA.needsUpdate = true; B.aR.needsUpdate = true; }
}
function glintTex() {                                  // éclat : cœur doux + 4 branches fines + 4 diagonales faibles
  const N = 128, cv = document.createElement("canvas"); cv.width = cv.height = N; const g = cv.getContext("2d"), img = g.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = (x + .5) / N * 2 - 1, v = (y + .5) / N * 2 - 1, r = Math.hypot(u, v);
    const rays = Math.exp(-Math.abs(u) * 34) * Math.exp(-Math.abs(v) * 2.6) + Math.exp(-Math.abs(v) * 34) * Math.exp(-Math.abs(u) * 2.6);
    const diag = .3 * (Math.exp(-Math.abs(u - v) * 26) + Math.exp(-Math.abs(u + v) * 26)) * Math.exp(-r * 3.5);
    const a = Math.min(1, Math.exp(-r * r * 30) + rays + diag) * Math.max(0, 1 - r * r);
    const o = (y * N + x) * 4; img.data[o] = img.data[o + 1] = img.data[o + 2] = 255; img.data[o + 3] = Math.round(255 * a);
  }
  g.putImageData(img, 0, 0); return new THREE.CanvasTexture(cv);
}
function haloTex() {                                   // halo doux (gaussienne) tramé : pas de bandes
  const N = 128, cv = document.createElement("canvas"); cv.width = cv.height = N;
  const g = cv.getContext("2d"), img = g.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = (x + .5) / N * 2 - 1, v = (y + .5) / N * 2 - 1, r2 = u * u + v * v;
    const a = r2 >= 1 ? 0 : (Math.exp(-r2 * 4.5) - Math.exp(-4.5)) / (1 - Math.exp(-4.5)) * (1 - r2 * .6);
    const o = (y * N + x) * 4; img.data[o] = img.data[o + 1] = img.data[o + 2] = 255;
    img.data[o + 3] = clamp(Math.floor(255 * a + hr(x, y, 3.3)), 0, 255);
  }
  g.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
let HALO = null, PUFF = null, GLINT = null, HTEX = null;
const GLINTS = [], PUFFS = [];
const addGlint = o => GLINTS.push({ spin: .8, life: .4, ...o });
const addPuff = o => PUFFS.push({ drag: 3.5, rise: .05, ...o, col: C(o.col ?? 0xffffff) });

// ===========================================================================================================
// NEIGE QUI TOMBE
const NFL = 440, FLK = [[45, 0], [47, 120], [50, 260], [54, 420], [58, 440]];
const FL = [];
let flakes = null;
function flakeT0(i) {
  for (let k = 1; k < FLK.length; k++) { const [t0, n0] = FLK[k - 1], [t1, n1] = FLK[k]; if (i < n1) return t0 + (t1 - t0) * (i - n0) / (n1 - n0); }
  return FLK[FLK.length - 1][0];
}
const FLAKE_KEYS = [[45, 0xf7f5f0], [46.4, 0xffe8cc], [47.8, 0xf6dbe0], [49.4, 0xc2cde8], [51, 0xa9b8da]];
const AMBER = C(0xffc98e).multiplyScalar(1.25);
const WARM = [];                                       // sources chaudes qui teintent les flocons {x,y,z,r2,k}
function buildFlakes() {
  flakes = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), NFL);
  flakes.count = 0; flakes.frustumCulled = false; flakes.castShadow = flakes.receiveShadow = false; flakes.renderOrder = 3;
  for (let i = 0; i < NFL; i++) flakes.setColorAt(i, _c.set(0xffffff));
  ROOT.add(flakes);
  const cams = []; for (let t = 45; t <= DUR; t += .25) cams.push(camPose(t).clone());
  for (let i = 0; i < NFL; i++) {
    let x = 0, z = 0;
    for (let k = 0; k < 40; k++) {
      if (R(0, 1) < .8) { x = R(-4.4, 6.4); z = R(-5.6, 12.8); }
      else { const a = R(0, TAU), r = R(2.4, 9); x = Math.sin(a) * r; z = Math.cos(a) * r; }
      if (Math.hypot(x - K.x, z - K.z) > 2.4 && cams.every(c => Math.hypot(x - c.x, z - c.z) > 2.1)) break;
    }
    const onIsl = Math.hypot(x, z) < ISL - .1, rk = inRink(x, z, -.26);
    const bot = rk ? RINK.ice + .004 : onIsl ? .01 : -5;
    const top = R(7.0, 9.2);
    FL.push({ x, z, top, bot, H: top - bot, v: R(.42, .74), ph: R(0, 1), a: R(.06, .2), w: R(.9, 2.1), p: R(0, TAU), s: R(.015, .027), t0: flakeT0(i), slant: R(.15, .45) });
  }
}
function updFlakes(t) {
  if (t < TT.t0) { flakes.count = 0; return; }
  const base = colAt(FLAKE_KEYS, t);
  const cam = camPose(t), cx = cam.x, cy = cam.y, cz = cam.z;
  let n = 0;
  for (let i = 0; i < NFL; i++) {
    const f = FL[i]; if (t < f.t0) break;
    const y = f.top - ((f.ph * f.H + f.v * (t - TT.t0)) % f.H);
    const dn = (f.top - y) / f.H;
    const x = f.x + f.a * Math.sin(f.w * t + f.p) + f.slant * dn, z = f.z + f.a * Math.cos(f.w * .83 * t + 1.7 * f.p) - .3 * f.slant * dn;
    const dc = Math.hypot(x - cx, y - cy, z - cz);
    const s = f.s * Math.min(1, (t - f.t0) / .5) * clamp((f.top - y) / .8) * clamp((y - f.bot) / .1) * clamp((dc - .9) / 4);
    if (s < .003) continue;
    _m4.makeScale(s, s, s).setPosition(x, y, z); flakes.setMatrixAt(n, _m4);
    _c.copy(base);
    let wa = 0;
    for (const L of WARM) { if (L.k < .01) continue; const ex = x - L.x, ey = y - L.y, ez = z - L.z; wa = Math.max(wa, L.k * Math.exp(-(ex * ex + ey * ey + ez * ez) / L.r2)); }
    if (wa > .01) _c.lerp(AMBER, Math.min(.9, wa));
    flakes.setColorAt(n, _c); n++;
  }
  flakes.count = n;
  if (n) { flakes.instanceMatrix.needsUpdate = true; flakes.instanceColor.needsUpdate = true; }
}

// ===========================================================================================================
// NEIGE QUI TIENT : chapeaux (margelle, marches, rochers, sapins, égout du toit) et amas posés par lancer de rayons.
const GROW = [];                                        // {m, k0, k1, apply(m, s)} : croissance pilotée par snowK
let roofWhite = false, roofShell = null;
function ringGeo(off0, off1, n = 64) {
  const outer = new THREE.Shape(rinkOutline(n, off1).map(p => new THREE.Vector2(p.x, -p.y)));
  outer.holes.push(new THREE.Path(rinkOutline(n, off0).map(p => new THREE.Vector2(p.x, -p.y)).reverse()));
  const g = new THREE.ExtrudeGeometry(outer, { depth: 1, bevelEnabled: true, bevelThickness: .45, bevelSize: .014, bevelSegments: 1, curveSegments: 4 });
  g.rotateX(-Math.PI / 2);
  return g;
}
function buildCurbCap() {
  const m = part(jit(ringGeo(.03, .205), .004, .3), MAT.cov, 0, RINK.curbH - .004, 0);
  m.receiveShadow = true;
  GROW.push({ m, k0: 0, k1: .85, apply: (o, s) => { o.scale.set(1, Math.max(.001, .032 * s), 1); } });
}
// socle : liseré de neige soufflée au bord du plancher (octogone, sommets à θ = 22.5° + 45k comme le socle de scene5)
function buildPlinthCap() {
  const oct = (apo) => { const r = apo / Math.cos(22.5 * DEG), pts = [];
    for (let k = 0; k < 8; k++) { const th = (22.5 + 45 * k) * DEG; pts.push(new THREE.Vector2(r * Math.sin(th), -r * Math.cos(th))); }
    return pts; };
  const sh = new THREE.Shape(oct(KIOSK.plinthR * Math.cos(22.5 * DEG) + .012));
  sh.holes.push(new THREE.Path(oct(KIOSK.plinthR * Math.cos(22.5 * DEG) - .15).reverse()));
  const g = new THREE.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: true, bevelThickness: .4, bevelSize: .012, bevelSegments: 1 });
  g.rotateX(-Math.PI / 2);
  const m = part(jit(g, .004, .3), MAT.cov, K.x, (KIOSK.floor ?? KIOSK.deck + .05) - .004, K.z);
  m.receiveShadow = true;
  GROW.push({ m, k0: .15, k1: .95, apply: (o, s) => { o.scale.set(1, Math.max(.001, .02 * s), 1); } });
}
function buildStepCaps() {
  const apo = KIOSK.plinthR * Math.cos(22.5 * DEG);
  for (let k = 0; k < STEPS.n; k++) {
    const z0 = K.z + apo - .02 + STEPS.run * (STEPS.n - 1 - k), z1 = K.z + apo - .02 + STEPS.run * (STEPS.n - k);
    const g = jit(new THREE.BoxGeometry(STEPS.w - .09, 1, (z1 - z0) - .045, 8, 1, 3), .006, .2); g.translate(0, .5, 0);
    const m = part(g, MAT.cov, K.x, STEPS.rise * (k + 1) - .003, (z0 + z1) / 2 + .012);
    m.receiveShadow = true;
    GROW.push({ m, k0: .05 + .05 * k, k1: .9, apply: (o, s) => { o.scale.set(1, Math.max(.001, .03 * s), 1); } });
  }
}
let rockCaps = null;
const ROCKC = [];
function buildRockCaps() {
  const rocks = SH.rimRocks || [];
  const g = jit(new THREE.SphereGeometry(1, 7, 3, 0, TAU, 0, Math.PI / 2), .07);
  rockCaps = new THREE.InstancedMesh(g, MAT.snow, Math.max(1, rocks.length)); rockCaps.count = 0; rockCaps.frustumCulled = false;
  rockCaps.castShadow = false; rockCaps.receiveShadow = true; ROOT.add(rockCaps);
  rocks.forEach((r, i) => ROCKC.push({ x: r.x, y: r.y - r.r * .14, z: r.z, sx: r.r * R(.62, .78), sy: r.r * R(.26, .34), ry: R(0, TAU), k0: R(0, .25) }));
}
// coquille de neige sur un cône de sapin (sommets réels du ConeGeometry jitté), bord en zigzag ; enfant du cône
function tierCap(cone, seed) {
  const P = cone.geometry.attributes.position, nr = cone.geometry.parameters?.radialSegments || 7;
  if (!P || P.count < 2 * nr + 2) return null;
  const A = V(0, 0, 0).fromBufferAttribute(P, 0), B = [];
  for (let k = 0; k < nr; k++) B.push(V(0, 0, 0).fromBufferAttribute(P, nr + 1 + k));
  const nf = [], ne = [];
  for (let k = 0; k < nr; k++) {
    const b0 = B[k], b1 = B[(k + 1) % nr], n = V(0, 0, 0).crossVectors(V(0, 0, 0).subVectors(b0, A), V(0, 0, 0).subVectors(b1, A)).normalize();
    const mid = V(0, 0, 0).addVectors(b0, b1).multiplyScalar(.5); if (n.dot(V(mid.x, 0, mid.z)) < 0) n.negate(); nf.push(n);
  }
  for (let k = 0; k < nr; k++) ne.push(V(0, 0, 0).addVectors(nf[(k + nr - 1) % nr], nf[k]).normalize());
  const f = .48, dl = .022, out = [], Ap = A.clone().add(V(0, dl * 1.6, 0));
  const E = [], D = [], E2 = [], D2 = [];
  for (let k = 0; k < nr; k++) {
    const fe = f + .06 * (hr(seed, k, 1) - .5);
    E.push(V(0, 0, 0).lerpVectors(A, B[k], fe).addScaledVector(ne[k], dl));
    E2.push(V(0, 0, 0).lerpVectors(A, B[k], fe + .02).addScaledVector(ne[k], -.004));
    const mid = V(0, 0, 0).addVectors(B[k], B[(k + 1) % nr]).multiplyScalar(.5), fd = f + .08 + .12 * hr(seed, k, 2);
    D.push(V(0, 0, 0).lerpVectors(A, mid, fd).addScaledVector(nf[k], dl));
    D2.push(V(0, 0, 0).lerpVectors(A, mid, fd + .02).addScaledVector(nf[k], -.004));
  }
  const tri = (p, q, r) => out.push(p.x, p.y, p.z, q.x, q.y, q.z, r.x, r.y, r.z);
  for (let k = 0; k < nr; k++) {
    const k1 = (k + 1) % nr;
    tri(Ap, E[k], D[k]); tri(Ap, D[k], E[k1]);
    tri(E[k], E2[k], D2[k]); tri(E[k], D2[k], D[k]); tri(D[k], D2[k], E2[k1]); tri(D[k], E2[k1], E[k1]);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(out, 3)); g.computeVertexNormals();
  const m = part(g, MAT.snow, 0, 0, 0, cone); m.receiveShadow = true;
  return { m, apex: A };
}
function capCones(cones, seed) {
  if (!Array.isArray(cones)) return;
  cones.forEach((c, j) => {
    if (!c || !c.isMesh || !c.geometry) return;
    const tc = tierCap(c, seed * 3 + j); if (!tc) return;
    const k0 = .08 * j + .1 * hr(seed, 4.4);
    GROW.push({ m: tc.m, k0, k1: Math.min(1, k0 + .7), apply: (o, s) => { o.scale.setScalar(Math.max(.001, s)); o.position.copy(tc.apex).multiplyScalar(1 - s); } });
  });
}
function buildPineCaps() {
  (SH.pines || []).forEach((pine, pi) => capCones(pine.userData?.cones, pi));
}
// bourrelet de neige sur l'égout du toit (8 boudins) et petit chapeau au sommet
function buildRoofLip() {
  for (let k = 0; k < 8; k++) {
    const A = roofPoint(k, 0, -1), B = roofPoint(k, 0, 1), n = roofNormal(k);
    const e = V(0, 0, 0).subVectors(B, A), L = e.length(); e.normalize();
    const g = jit(new THREE.CylinderGeometry(.042, .042, L + .03, 6, 4), .009, 1);
    g.scale(.72, 1, 1);
    const xA = n.clone(), zA = V(0, 0, 0).crossVectors(xA, e).normalize();
    xA.crossVectors(e, zA).normalize();
    const m = part(g, MAT.snow, 0, 0, 0);
    m.quaternion.setFromRotationMatrix(_m4.makeBasis(xA, e, zA));
    const out = V((A.x + B.x) / 2 - K.x, 0, (A.z + B.z) / 2 - K.z).normalize();
    m.position.copy(A).add(B).multiplyScalar(.5).addScaledVector(n, .04).addScaledVector(out, .012);
    m.receiveShadow = true;
    const k0 = .12 + .2 * hr(k, 9.1);
    GROW.push({ m, k0, k1: Math.min(1, k0 + .6), apply: (o, s) => { o.scale.set(Math.max(.001, s), 1, Math.max(.001, s)); } });
  }
}
function buildRoofShell() {                             // repli sans écailles de m2 : coque de neige au-dessus du toit
  const h = KIOSK.apexY - KIOSK.eaveY;
  const g = new THREE.ConeGeometry(KIOSK.eaveR + .03, h + .03, 8, 4, true, Math.PI / 8);
  roofShell = part(g, covMat("r"), K.x, (KIOSK.eaveY + KIOSK.apexY) / 2 + .045, K.z);
  roofShell.receiveShadow = true;
  roofShell.material.onBeforeCompile = (old => sh => { old(sh); sh.uniforms.uCov = SNOWU.roof; })(roofShell.material.onBeforeCompile);
}

// amas de neige posés par lancer de rayons (banc, lanternes, grand sapin, panneau) : InstancedMesh de dômes
const NBL = 900, BLOBS = [];
let blobMesh = null;
function buildBlobMesh() {
  blobMesh = new THREE.InstancedMesh(jit(new THREE.SphereGeometry(1, 7, 3, 0, TAU, 0, Math.PI / 2), .09), MAT.snow, NBL);
  blobMesh.count = 0; blobMesh.frustumCulled = false; blobMesh.castShadow = false; blobMesh.receiveShadow = true; ROOT.add(blobMesh);
}
function rayTargets(cx, cz, rad, skRoot) {
  const excl = new Set([SH.lawnMat, SH.tuftMat, SH.plinthMat, SH.curbMat, SH.basinMat, SH.deckMat, SH.jointMat, SH.iceMat].filter(Boolean));
  const out = [];
  scene.traverse(o => {
    if (!o.isMesh || !o.visible) return;
    if (isUnder(o, ROOT) || (skRoot && isUnder(o, skRoot))) return;
    if (o === SH.roofTiles || o === SH.ice || o === SH.curb || o === SH.basinFloor) return;
    const ms = Array.isArray(o.material) ? o.material : [o.material];
    if (ms.some(m => !m || excl.has(m) || m.side === THREE.BackSide || m.transparent && m.opacity < .5)) return;
    if (o.isInstancedMesh) { if (!o.count) return; out.push(o); return; }
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    const bs = o.geometry.boundingSphere; if (!bs) return;
    _v.copy(bs.center).applyMatrix4(o.matrixWorld); const r = bs.radius * o.matrixWorld.getMaxScaleOnAxis();
    if (r > 4 || r < .035) return;                                  // île, gros décor ; tasses, ampoules
    if (Math.hypot(_v.x - cx, _v.z - cz) > rad + r) return;
    out.push(o);
  });
  return out;
}
function blobRegion(cx, cz, rx, rz, y0, y1, sp, size, k0, skRoot, ry = 0) {
  const objs = rayTargets(cx, cz, Math.max(rx, rz) + .2, skRoot);
  if (!objs.length) return 0;
  const ray = new THREE.Raycaster(), hits = [];
  let n = 0;
  const cs = Math.cos(ry), sn = Math.sin(ry);
  for (let a = -rx; a <= rx + 1e-6; a += sp) for (let b = -rz; b <= rz + 1e-6; b += sp) {
    if (BLOBS.length >= NBL) return n;
    const ja = a + (hr(a * 7.1, b * 3.3, cx) - .5) * sp * .7, jb = b + (hr(b * 5.9, a * 2.7, cz) - .5) * sp * .7;
    const x = cx + ja * cs + jb * sn, z = cz - ja * sn + jb * cs;
    ray.set(_v.set(x, y1 + .6, z), _v2.set(0, -1, 0)); ray.far = y1 + .6 - y0 + .05;
    hits.length = 0; ray.intersectObjects(objs, false, hits);
    const h = hits[0]; if (!h || h.point.y < y0 || h.point.y > y1) continue;
    if (inRink(h.point.x, h.point.z, -.3) && h.point.y < .4) continue;
    const nrm = h.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld) : UP.clone();
    if (nrm.y < .5) continue;
    nrm.lerp(UP, .5).normalize();
    const r = size * R(.75, 1.25);
    BLOBS.push({ p: h.point.clone().addScaledVector(nrm, -r * .12), q: new THREE.Quaternion().setFromUnitVectors(UP, nrm).multiply(_q.setFromAxisAngle(UP, R(0, TAU))), r, sy: R(.34, .48), k0: k0 + R(0, .3) });
    n++;
  }
  return n;
}
let growState = "";
function updGrow(t) {
  const sk = snowK(t);
  SNOWU.cov.value = sk; SNOWU.roof.value = sk;
  const st = sk <= 0 ? "zero" : sk >= 1 ? "full" : "";
  if (st && st === growState) return;                 // matrices figées hors de la fenêtre de croissance
  growState = st;
  for (const g of GROW) { const s = clamp((sk - g.k0) / (g.k1 - g.k0)); g.m.visible = s > .001; if (g.m.visible) g.apply(g.m, eOut(s)); }
  if (rockCaps) {
    let n = 0;
    for (const c of ROCKC) {
      const s = eOut(clamp((sk - c.k0) / .7)); if (s < .002) continue;
      _q.setFromAxisAngle(UP, c.ry); _m4.compose(_v.set(c.x, c.y, c.z), _q, _s.set(c.sx * (.5 + .5 * s), c.sy * s, c.sx * (.5 + .5 * s)));
      rockCaps.setMatrixAt(n++, _m4);
    }
    rockCaps.count = n; if (n) rockCaps.instanceMatrix.needsUpdate = true;
  }
  if (blobMesh) {
    let n = 0;
    for (const b of BLOBS) {
      const s = eOut(clamp((sk - b.k0) / .55)); if (s < .002) continue;
      _m4.compose(b.p, b.q, _s.set(b.r * (.45 + .55 * s), b.r * b.sy * s, b.r * (.45 + .55 * s)));
      blobMesh.setMatrixAt(n++, _m4);
    }
    blobMesh.count = n; if (n) blobMesh.instanceMatrix.needsUpdate = true;
  }
}

// ===========================================================================================================
// LUMIÈRES : 4 PointLight + émissifs partagés de m4 + halos + flaques au sol + reflets sur la glace.
let Lk = null, Lbl = null, Lbr = null, Lfr = null;
const LAMPP = LAMPS.map(([x, z]) => V(x, LAMP_Y + .1, z));    // centre des lanternes (corrigé dans link d'après m4)
let STARP = V(TREE.x, TREE.h + .12, TREE.z), KIOSKP = V(K.x, 2.35, K.z + .15);
let BULBS = [], TREEL = [], BULBMATS = [], LAMPMATS = [], TREEMATS = [], STARMAT = null, LAMPIDX = [];
const BASECOL = new Map();
const flick = (t, i = 0) => 1 + .045 * Math.sin(7.3 * t + i) + .03 * Math.sin(12.9 * t + 2 * i) + .02 * Math.sin(19.7 * t + 1 + i);
function lampK(t, i) {                                   // grésillement puis pleine lumière avec léger dépassement
  const t0 = TT.lamp[i]; if (t < t0) return 0;
  const a = t - t0;
  if (a < .045) return .9; if (a < .09) return .05; if (a < .13) return .55; if (a < .17) return .15;
  return Math.min(1, (a - .17) / .06) + .25 * Math.exp(-(a - .17) * 5);
}
const bulbT = (i, n) => lerp(TT.chase0, TT.chase1, n > 1 ? i / (n - 1) : 0);
const bulbK = (t, i, n) => { const t1 = bulbT(i, n); return sm(t1, t1 + .07, t); };
const treeT = (i, n) => lerp(TT.tree0, TT.tree1, n > 1 ? i / (n - 1) : 0);
const treeK = (t, i, n) => sm(treeT(i, n), treeT(i, n) + .08, t);
const starK = t => sm(TT.star, TT.star + .12, t);
const kioskK = t => sm(TT.chase0 - .1, TT.chase0 + .5, t);   // lumière chaude du kiosque avec la première guirlande
function buildLights() {
  Lk = pointLight(scene, 0xffc27a, KIOSKP.x, KIOSKP.y, KIOSKP.z, 4.4);   // portée courte : pas de point chaud sur la glace
  Lbl = pointLight(scene, 0xffb766, LAMPP[0].x + .25, LAMPP[0].y - .05, LAMPP[0].z + .2, 7);
  Lbr = pointLight(scene, 0xffb766, LAMPP[1].x - .25, LAMPP[1].y - .05, LAMPP[1].z + .2, 7);
  Lfr = pointLight(scene, 0xffb766, LAMPP[3].x - .2, LAMPP[3].y - .05, LAMPP[3].z, 7);
  for (const L of [Lk, Lbl, Lbr, Lfr]) { L.castShadow = false; L.intensity = 0; }
}
function captureMats() {
  BULBMATS = matsOf(SH.bulbMats); LAMPMATS = matsOf(SH.lampMats); TREEMATS = matsOf(SH.treeLightMats);
  STARMAT = SH.starMat && "emissiveIntensity" in SH.starMat ? SH.starMat : null;
  const fix = (m, hex) => { if (m.emissive && m.emissive.getHex() === 0) m.emissive.set(hex); BASECOL.set(m, m.emissive ? m.emissive.clone() : null); };
  BULBMATS.forEach(m => fix(m, COL.bulb)); LAMPMATS.forEach(m => fix(m, COL.amber));
  TREEMATS.forEach(m => fix(m, m.color && m.color.getHex() !== 0xffffff ? m.color.getHex() : COL.bulb));
  if (STARMAT) fix(STARMAT, 0xffd25a);
}
function setMatsOff() {
  for (const m of [...BULBMATS, ...LAMPMATS, ...TREEMATS]) m.emissiveIntensity = 0;
  if (STARMAT) STARMAT.emissiveIntensity = 0;
}
// positions monde des maillages qui portent l'un des matériaux (InstancedMesh : chaque instance)
function positionsOf(mats) {
  const set = new Map(); mats.forEach((m, i) => set.set(m, i));
  const out = [];
  if (!set.size) return out;
  scene.updateMatrixWorld(true);
  scene.traverse(o => {
    if (!o.isMesh || isUnder(o, ROOT)) return;
    const ms = Array.isArray(o.material) ? o.material : [o.material];
    const idx = ms.map(m => set.get(m)).find(i => i !== undefined); if (idx === undefined) return;
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    const c = o.geometry.boundingSphere ? o.geometry.boundingSphere.center : V(0, 0, 0);
    if (o.isInstancedMesh) {
      for (let k = 0; k < o.count; k++) { o.getMatrixAt(k, _m4); out.push({ p: c.clone().applyMatrix4(_m4).applyMatrix4(o.matrixWorld), i: idx }); }
    } else out.push({ p: c.clone().applyMatrix4(o.matrixWorld), i: idx });
  });
  return out;
}

// reflets sur la glace : quads posés à plat, étirés vers la caméra, découpés à la forme du bassin (shader)
const NRF = 300;
let REFL = null, REFLY = RINK.ice + .0015;
const RSRC = [];                                        // {p, col, w, l, k(t)}
function buildReflections() {
  const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2);
  const aA = new THREE.InstancedBufferAttribute(new Float32Array(NRF), 1); g.setAttribute("aA", aA);
  const mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: softTex() }, uRink: { value: new THREE.Vector4(RINK.x, RINK.z, RINK.hx, RINK.hz) }, uRc: { value: RINK.rc } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float aA; varying float vA; varying vec2 vUv; varying vec3 vC; varying vec2 vW;
      void main() {
        vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.);
        vW = w.xz; vUv = uv; vA = aA;
        #ifdef USE_INSTANCING_COLOR
          vC = instanceColor;
        #else
          vC = vec3(1.);
        #endif
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `uniform sampler2D map; uniform vec4 uRink; uniform float uRc; varying float vA; varying vec2 vUv; varying vec3 vC; varying vec2 vW;
      void main() {
        vec2 q = abs(vW - uRink.xy) - (uRink.zw - uRc);
        float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - uRc;
        float edge = smoothstep(0., .07, -d);
        float a = texture2D(map, vUv).a * vA * edge;
        if (a < .002) discard;
        gl_FragColor = vec4(vC, a);
      }`,
  });
  const mesh = new THREE.InstancedMesh(g, mat, NRF); mesh.count = 0; mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = false;
  mesh.renderOrder = 1.5; ROOT.add(mesh);
  for (let i = 0; i < NRF; i++) mesh.setColorAt(i, _c.set(0xffffff));
  REFL = { mesh, aA };
}
function updReflections(t) {
  const c = camPose(t), h = REFLY;
  let n = 0;
  for (const s of RSRC) {
    if (n >= NRF) break;
    const k = s.k(t); if (k < .01) continue;
    const my = 2 * h - s.p.y;                                      // source miroir
    const den = c.y - my; if (den <= .05) continue;
    const u = (c.y - h) / den;
    const rx = c.x + (s.p.x - c.x) * u, rz = c.z + (s.p.z - c.z) * u;
    if (!inRink(rx, rz, -.45)) continue;
    const dx = rx - c.x, dz = rz - c.z, Dh = Math.hypot(dx, dz), D = Math.hypot(Dh, c.y - h);
    const sa = clamp((c.y - h) / D, .08, 1);
    const fres = .28 + .72 * Math.pow(1 - sa, 3);
    const wdt = s.w * D * .0105, len = s.l * D * .03 / sa;
    _q.setFromAxisAngle(UP, Math.atan2(dx, dz));
    _m4.compose(_v.set(rx, h, rz), _q, _s.set(wdt, 1, len));
    REFL.mesh.setMatrixAt(n, _m4);
    _c.copy(s.col).multiplyScalar(k * fres);
    REFL.mesh.setColorAt(n, _c); REFL.aA.array[n] = 1; n++;
  }
  REFL.mesh.count = n;
  if (n) { REFL.mesh.instanceMatrix.needsUpdate = true; REFL.mesh.instanceColor.needsUpdate = true; REFL.aA.needsUpdate = true; }
}
// flaques de lumière au sol (additives, à plat, sur la neige)
let POOLS = null;
const PSRC = [];
function buildPools() {
  const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({ map: HTEX, color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  POOLS = new THREE.InstancedMesh(g, mat, 12); POOLS.count = 0; POOLS.frustumCulled = false; POOLS.castShadow = POOLS.receiveShadow = false; POOLS.renderOrder = 1.3;
  for (let i = 0; i < 12; i++) POOLS.setColorAt(i, _c.set(0xffffff));
  ROOT.add(POOLS);
}
function updPools(t) {
  let n = 0;
  for (const s of PSRC) {
    const k = s.k(t); if (k < .01) continue;
    _m4.makeScale(s.r * 2, 1, s.r * 2).setPosition(s.x, s.y, s.z); POOLS.setMatrixAt(n, _m4);
    _c.copy(s.col).multiplyScalar(k); POOLS.setColorAt(n, _c); n++;
  }
  POOLS.count = n; if (n) { POOLS.instanceMatrix.needsUpdate = true; POOLS.instanceColor.needsUpdate = true; }
}

function updLights(t) {
  if (t < TT.on) {
    for (const L of [Lk, Lbl, Lbr, Lfr]) L.intensity = 0;
    setMatsOff(); for (const w of WARM) w.k = 0;
    return;
  }
  const lk = [0, 1, 2, 3].map(i => lampK(t, i));
  LAMPMATS.forEach((m, j) => { const i = LAMPIDX[j] ?? Math.min(3, j); m.emissiveIntensity = 2.1 * lk[i] * flick(t, i) + 1.2 * bump(TT.lamp[i] + .17, TT.lamp[i] + .5, t); });
  Lbl.intensity = 5 * lk[0] * flick(t, 0); Lbr.intensity = 5 * lk[1] * flick(t, 1); Lfr.intensity = 3.8 * lk[3] * flick(t, 3);
  // guirlandes : chenillard, éclat à l'allumage, puis une vague douce qui court le long de l'ordre
  const nb = BULBMATS.length;
  BULBMATS.forEach((m, i) => {
    const k = bulbK(t, i, nb), t1 = bulbT(i, nb);
    const wave = .82 + .18 * Math.sin(TAU * (.55 * (t - TT.chase1) - 2.2 * i / Math.max(1, nb)));
    m.emissiveIntensity = 2.3 * k * (t > TT.chase1 + .3 ? lerp(1, wave, sm(TT.chase1 + .3, TT.chase1 + 1.2, t)) : 1) + 1.6 * bump(t1, t1 + .22, t);
  });
  const kk = kioskK(t);
  Lk.intensity = 7.5 * kk * (1 + .03 * Math.sin(t * 5.3));
  // sapin : ampoules de bas en haut, scintillement ; étoile
  const nt = TREEMATS.length;
  TREEMATS.forEach((m, i) => { const k = treeK(t, i, nt), t1 = treeT(i, nt); m.emissiveIntensity = 1.9 * k * (.82 + .18 * Math.sin(5.1 * t + i * 1.7)) + 1.2 * bump(t1, t1 + .25, t); });
  if (STARMAT) STARMAT.emissiveIntensity = 2.6 * starK(t) * (1 + .12 * Math.sin(3.3 * t)) + 3 * bump(TT.star, TT.star + .45, t);
  for (const w of WARM) w.k = w.f(t);
}

// ===========================================================================================================
// LES PATINS : copies des patins de m4 (ou d'un remplaçant), pilotées dans le repère « lame » de chaque patin.
// Repère canonique d'un patin : origine = point de contact (milieu de la lame), X = pointe, Y = haut, Z = X × Y.
const SKT = { ok: false, rig: null, src: null, feet: [], single: false, len: .28, w0: .09, A: .15, B: .09 };
let PATH = null, PLEN = 1, SLUT = null;
const PATH_PTS = [[-0.8, 1.9], [-0.3, 2.62], [0.45, 3.22], [0.98, 3.1], [1.05, 2.3], [0.72, 1.42], [-0.05, 1.02], [-0.85, 1.28], [-1.0, 2.02], [-0.62, 2.52], [-0.22, 2.72], [0.16, 2.95]];
const SPINP = V(0.16, RINK.ice, 2.95);
const EXITD = V(.85, 0, .53).normalize();
const EXITL = .42;
let SPIN_H = 0;                                          // cap (rad, atan2(x, z)) à l'entrée de la pirouette
function buildPath() {
  PATH = new THREE.CatmullRomCurve3(PATH_PTS.map(([x, z]) => V(x, RINK.ice, z)), false, "centripetal", .5);
  PATH.arcLengthDivisions = 600;
  PLEN = PATH.getLength();
  const te = PATH.getTangentAt(1); SPIN_H = Math.atan2(te.x, te.z);
  // abscisse curviligne s(t) entre l'atterrissage et la pirouette : vitesse qui gonfle à chaque poussée, ralentit à la fin
  const t0 = TT.land[0], t1 = TT.spin, N = 1200, cum = [0];
  const vAt = t => {
    let v = 1;
    if (t >= TT.strideT0 && t < TT.strideT0 + TT.stride * TT.strides) { const f = ((t - TT.strideT0) / TT.stride) % 1; v += .2 * Math.sin(Math.PI * Math.min(1, f / .6)) - .06; }
    return v * (1 - .55 * sm(56.8, 57.4, t)) * (1 - .12 * sm(52.62, 52.9, t) * (1 - sm(52.9, 53.3, t)));
  };
  for (let i = 1; i <= N; i++) cum.push(cum[i - 1] + vAt(t0 + (t1 - t0) * (i - .5) / N));
  SLUT = { t0, t1, N, cum: cum.map(c => c / cum[N]) };
}
function sAt(t) {                                        // fraction de la piste parcourue à l'instant t
  const { t0, t1, N, cum } = SLUT;
  if (t <= t0) return 0; if (t >= t1) return 1;
  const x = (t - t0) / (t1 - t0) * N, i = Math.floor(x), f = x - i;
  return lerp(cum[i], cum[Math.min(N, i + 1)], f);
}
function curvAt(u) {                                     // courbure signée (> 0 : virage à gauche) à la fraction u
  const du = .004, a = PATH.getTangentAt(clamp(u - du)), b = PATH.getTangentAt(clamp(u + du));
  const ds = PLEN * (clamp(u + du) - clamp(u - du)); if (ds < 1e-5) return 0;
  return (a.z * b.x - a.x * b.z) / ds;
}
// repère d'un patin : cap (fx, fz), roulis (+ : penche vers la gauche du patin), tangage (+ : pointe levée)
function frameQ(fx, fz, roll, pitch, out) {
  const l = Math.hypot(fx, fz) || 1; fx /= l; fz /= l;
  const n0x = fz, n0z = -fx;                                  // gauche = haut × avant
  const cr = Math.cos(roll), sr = Math.sin(roll), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const ux = n0x * sr, uy = cr, uz = n0z * sr;
  const f = _v.set(fx * cp + ux * sp, uy * sp, fz * cp + uz * sp);
  const u = _v2.set(ux * cp - fx * sp, uy * cp, uz * cp - fz * sp);
  const w = _v3.crossVectors(f, u);
  return out.setFromRotationMatrix(_m4.makeBasis(f, u, w));
}
// pose de glisse du pied i (0 gauche, 1 droit) à l'instant t : {x, y, z, q, on}
const POSE = [{ p: V(0, 0, 0), q: new THREE.Quaternion(), on: true }, { p: V(0, 0, 0), q: new THREE.Quaternion(), on: true }];
const _f = V(0, 0, 0);
function glidePose(i, t, out) {
  const u = sAt(t), pp = PATH.getPointAt(u), tg = PATH.getTangentAt(u);
  const kap = curvAt(u);
  const v = PLEN * 1.9;                                        // ordre de grandeur de la vitesse (m/s) pour l'inclinaison
  const lean = clamp(Math.atan(1.4 * kap * 1.9 * 1.9 / GRAV), -.34, .34) * (1 - sm(57.0, 57.4, t));
  const side = i === 0 ? 1 : -1;                              // gauche du patineur : +n
  const nx = tg.z, nz = -tg.x;
  let lat = SKT.w0, back = 0, yaw = 0, lift = 0, pitch = 0, edge = 0;
  const strideEnd = TT.strideT0 + TT.stride * TT.strides;
  if (t >= TT.strideT0 && t < strideEnd) {
    const ph = (t - TT.strideT0) / TT.stride, k = Math.floor(ph), f = ph - k;
    const pusher = k % 2 === 0 ? 1 : 0;                       // pied droit d'abord
    if (pusher === i) {
      const po = f < .55 ? Math.sin(Math.PI / 2 * f / .55) : f < .9 ? .5 + .5 * Math.cos(Math.PI * (f - .55) / .35) : 0;
      lat = SKT.w0 * .78 + (SKT.A + SKT.w0 * .22) * po; back = SKT.B * po; yaw = .45 * po; edge = .2 * po;
      lift = .05 * sm(.55, .66, f) * (1 - sm(.86, .95, f)); pitch = -.22 * sm(.55, .66, f) * (1 - sm(.84, .95, f));
    } else lat = SKT.w0 * .78;
  }
  if (t >= strideEnd) lat = SKT.w0 * lerp(.78, .55, sm(strideEnd, TT.spin, t));
  const x = pp.x + nx * side * lat - tg.x * back, z = pp.z + nz * side * lat - tg.z * back;
  // pointe vers l'extérieur pendant la poussée (rotation du cap), carre intérieure
  const c = Math.cos(yaw * side), s = Math.sin(yaw * side);
  const fx = tg.x * c + nx * s, fz = tg.z * c + nz * s;      // tourne vers la gauche si side>0 (pied gauche : pointe à gauche)
  frameQ(fx, fz, lean - edge * side, pitch, out.q);
  out.p.set(x, RINK.ice + lift, z); out.on = lift < .004;
  return out;
}
// pirouette (57.40 → 57.95) puis sortie et arrêt dérapé (→ 58.25), puis repos
const spinAng = u => 6 * Math.PI * (.45 * u + .55 * (u - Math.sin(TAU * u) / TAU));
function endPose(i, t, out) {
  const side = i === 0 ? 1 : -1;
  if (t < TT.spinEnd) {
    const u = k01(t, TT.spin, TT.spinEnd - TT.spin), a = SPIN_H + spinAng(u);
    const fx = Math.sin(a), fz = Math.cos(a), nx = fz, nz = -fx;
    if (i === 0) {                                             // pied d'appui : sur la pointe, au centre
      frameQ(fx, fz, 0, -.1, out.q);
      out.p.set(SPINP.x - fx * SKT.len * .12, RINK.ice, SPINP.z - fz * SKT.len * .12); out.on = true;
    } else {                                                   // jambe libre croisée devant, levée
      const ca = Math.cos(.45), sa = Math.sin(.45);
      frameQ(fx * ca + nx * sa, fz * ca + nz * sa, .35, -.15, out.q);
      out.p.set(SPINP.x + nx * SKT.w0 * .5 + fx * SKT.len * .2, RINK.ice + .07, SPINP.z + nz * SKT.w0 * .5 + fz * SKT.len * .2); out.on = false;
    }
    return out;
  }
  // sortie : glisse dans l'axe EXITD qui ralentit, quart de tour (dérapage), repos
  const u = k01(t, TT.stop0, TT.rest - TT.stop0), d = EXITL * (1 - Math.pow(1 - u, 2.2));
  const turn = sm(TT.skid, TT.skid + .13, t);
  const h0 = Math.atan2(EXITD.x, EXITD.z), h = h0 - (Math.PI / 2) * turn;
  const fx = Math.sin(h), fz = Math.cos(h), nx = fz, nz = -fx;
  const lat = SKT.w0 * lerp(.55, 1, turn);
  const lean = -.32 * bump(TT.skid, TT.rest + .05, t) * turn;   // penché en arrière (à l'opposé de la glisse) pendant le dérapage
  const wob = .05 * Math.exp(-(t - TT.rest) * 7) * Math.sin((t - TT.rest) * 26) * (t > TT.rest ? 1 : 0);
  // la glisse EXITD est vers la gauche du patin après le quart de tour : rouler vers la droite = vers l'arrière
  frameQ(fx, fz, lean + wob, 0, out.q);
  out.p.set(SPINP.x + EXITD.x * d + nx * side * lat, RINK.ice, SPINP.z + EXITD.z * d + nz * side * lat); out.on = true;
  return out;
}
function skatePose(i, t, out) {
  if (t >= TT.spin) {
    if (t < TT.spin + .12) {                                   // fondu de la glisse vers la pose de pirouette
      glidePose(i, t, out); const p0 = out.p.clone(), q0 = out.q.clone(), on0 = out.on;
      endPose(i, t, out); const k = sm(TT.spin, TT.spin + .12, t);
      out.p.lerpVectors(p0, out.p, k); out.q.slerpQuaternions(q0, out.q, k); out.on = on0 && out.on;
      return out;
    }
    if (t >= TT.spinEnd && t < TT.spinEnd + .08) {             // sortie de pirouette : rejoint la pose de glisse de sortie
      endPose(i, TT.spinEnd - 1e-4, out); const p0 = out.p.clone(), q0 = out.q.clone();
      endPose(i, t, out); const k = sm(TT.spinEnd, TT.spinEnd + .08, t);
      out.p.lerpVectors(p0, out.p, k); out.q.slerpQuaternions(q0, out.q, k); out.on = k > .5;
      return out;
    }
    return endPose(i, t, out);
  }
  return glidePose(i, t, out);
}

// remplaçant : paire de patins blancs à lames argent, debout sur le banc, pointes vers la patinoire (+x)
function placeholderSkates(seatY) {
  const boot = M(0xf3f1ec, { roughness: .55 }), blade = M(0xcfd6dc, { roughness: .22, metalness: .85 }), lace = M(0xd8cfc2), sole = M(0x7a5a3e);
  const g = new THREE.Group(); g.position.set(BENCH.x, seatY, BENCH.z); scene.add(g);
  for (const sd of [-1, 1]) {
    const s = new THREE.Group(); s.position.set(sd * .02, 0, sd * .085); g.add(s);
    const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = false; s.add(m); return m; };
    add(new THREE.BoxGeometry(.27, .028, .01), blade, 0, .014, 0);
    add(new THREE.BoxGeometry(.02, .03, .012), blade, .08, .04, 0); add(new THREE.BoxGeometry(.02, .03, .012), blade, -.08, .04, 0);
    add(new THREE.BoxGeometry(.24, .018, .072), sole, -.005, .06, 0);
    add(jit(new THREE.BoxGeometry(.2, .07, .078, 2, 1, 1), .004), boot, .0, .104, 0);
    add(jit(new THREE.CylinderGeometry(.04, .042, .07, 7), .003), boot, .09, .1, 0).rotation.set(Math.PI / 2, 0, 0);
    add(jit(new THREE.BoxGeometry(.1, .14, .074, 1, 2, 1), .004), boot, -.055, .2, 0);
    add(new THREE.BoxGeometry(.012, .1, .05), lace, .0, .19, 0).rotation.z = -.5;
    if (sd < 0) g.userData.L = s; else g.userData.R = s;
  }
  g.userData.fwd = "+x"; g.userData.len = .27;
  return g;
}
// analyse d'un patin (liste de maillages) : repère canonique au repos, longueur de lame
function analyseSkate(meshes) {
  const all = [], bl = [];
  for (const m of meshes) {
    const P = m.geometry.attributes.position; if (!P) continue;
    const isBlade = [].concat(m.material).some(mt => mt && ((mt.metalness ?? 0) >= .45 || (mt.color && (() => { const hsl = {}; mt.color.getHSL(hsl); return hsl.s < .12 && hsl.l > .35 && hsl.l < .8 && (mt.metalness ?? 0) > .2; })())));
    const step = Math.max(1, Math.floor(P.count / 300));
    for (let k = 0; k < P.count; k += step) { const p = V(0, 0, 0).fromBufferAttribute(P, k).applyMatrix4(m.matrixWorld); all.push(p); if (isBlade) bl.push(p); }
  }
  if (all.length < 4) return null;
  const cen = pts => pts.reduce((a, p) => a.add(p), V(0, 0, 0)).multiplyScalar(1 / pts.length);
  const axis = (pts, c) => {                                   // axe principal (itération de puissance)
    const Cm = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (const p of pts) { const d = [p.x - c.x, p.y - c.y, p.z - c.z]; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) Cm[a * 3 + b] += d[a] * d[b]; }
    let v = [1, .3, .2];
    for (let it = 0; it < 40; it++) { const w = [0, 1, 2].map(a => Cm[a * 3] * v[0] + Cm[a * 3 + 1] * v[1] + Cm[a * 3 + 2] * v[2]); const l = Math.hypot(...w) || 1; v = w.map(x => x / l); }
    return V(v[0], v[1], v[2]).normalize();
  };
  const ca = cen(all);
  let f, u, cb;
  if (bl.length >= 4) {
    cb = cen(bl); f = axis(bl, cb);
    const d = V(0, 0, 0).subVectors(cb, ca); d.addScaledVector(f, -d.dot(f));
    if (d.length() < 1e-4) d.set(0, -1, 0).addScaledVector(f, f.y);
    u = d.normalize().negate();
    const boot = all.filter(p => !bl.includes(p)); const cbo = boot.length ? cen(boot) : ca;
    if (V(0, 0, 0).subVectors(cbo, cb).dot(f) > 0) f.negate();     // la tige (cheville) est côté talon
  } else {
    cb = ca; f = axis(all, ca); u = V(0, 1, 0).addScaledVector(f, -f.y); if (u.length() < 1e-3) u.set(1, 0, 0); u.normalize();
  }
  const pts = bl.length >= 4 ? bl : all;
  let dmax = -1e9, fmin = 1e9, fmax = -1e9;
  for (const p of pts) { const d = V(0, 0, 0).subVectors(p, cb); dmax = Math.max(dmax, -d.dot(u)); fmin = Math.min(fmin, d.dot(f)); fmax = Math.max(fmax, d.dot(f)); }
  const contact = cb.clone().addScaledVector(u, -dmax).addScaledVector(f, (fmin + fmax) / 2);
  const w = V(0, 0, 0).crossVectors(f, u).normalize(); u.crossVectors(w, f).normalize();
  const B = new THREE.Matrix4().makeBasis(f, u, w).setPosition(contact);
  return { B, len: Math.max(.08, fmax - fmin), contact };
}
function linkSkates(seatY) {
  let src = SH.skates && SH.skates.isObject3D ? SH.skates : null;
  if (!src) src = placeholderSkates(seatY);
  SKT.src = src;
  // groupe intermédiaire : m4 (ou anim()) garde la main sur SH.skates, m5 ne touche qu'à rig.visible
  const rig = new THREE.Group(); rig.name = "m5_skates_rig";
  while (src.children.length) rig.add(src.children[0]);
  src.add(rig); SKT.rig = rig;
  // pose de repos : celle d'anim() si m4 en a déclaré une, sinon la pose du build
  const it = ITEMS.find(o => o.obj === src);
  if (it) { src.position.copy(it.base); src.rotation.copy(it.rot); src.scale.copy(it.scl); }
  src.updateWorldMatrix(true, true);
  const meshes = []; rig.traverse(o => { if (o.isMesh && o.visible !== false) meshes.push(o); });
  if (src.isMesh) { meshes.push(src); SKT.hideSelf = true; }
  if (!meshes.length) return;
  // m4 déclare ses deux patins (userData.L / R, origine sous la lame, pointe vers fwd) : repère direct, sans analyse
  const ud = src.userData || {};
  const FW = { "+z": V(0, 0, 1), "-z": V(0, 0, -1), "+x": V(1, 0, 0), "-x": V(-1, 0, 0) }[ud.fwd || "+z"];
  if (ud.L && ud.R && ud.L.isObject3D && ud.R.isObject3D && FW && isUnder(ud.L, rig) && isUnder(ud.R, rig)) {
    const feet = [];
    for (const F of [ud.L, ud.R]) {
      const cl = []; F.traverse(o => { if (o.isMesh && o.visible !== false) cl.push(o); });
      if (!cl.length) return;
      const zc = V(0, 0, 0).crossVectors(FW, UP);
      const B = new THREE.Matrix4().multiplyMatrices(F.matrixWorld, new THREE.Matrix4().makeBasis(FW, UP, zc));
      feet.push(makeFoot(cl, B, typeof ud.len === "number" ? ud.len : .35));
    }
    finishFeet(feet);
    return;
  }
  // deux patins : deux enfants directs qui portent des maillages, sinon partage par l'axe principal des centres
  let clusters = null;
  const kids = rig.children.filter(c => { let h = false; c.traverse(o => { if (o.isMesh) h = true; }); return h; });
  if (kids.length === 2) clusters = kids.map(c => { const l = []; c.traverse(o => { if (o.isMesh && o.visible !== false) l.push(o); }); return l; });
  else if (meshes.length >= 2) {
    const cs = meshes.map(m => { const b = new THREE.Box3().setFromObject(m); return b.getCenter(V(0, 0, 0)); });
    const c0 = cs.reduce((a, p) => a.add(p), V(0, 0, 0)).multiplyScalar(1 / cs.length);
    let best = null, bd = -1;
    for (const a of cs) for (const b of cs) { const d = a.distanceTo(b); if (d > bd) { bd = d; best = V(0, 0, 0).subVectors(b, a).normalize(); } }
    const pr = cs.map(p => V(0, 0, 0).subVectors(p, c0).dot(best));
    const med = [...pr].sort((a, b) => a - b)[Math.floor(pr.length / 2) - (pr.length % 2 ? 0 : 1)];
    const A = [], Bm = []; meshes.forEach((m, k) => (pr[k] <= med ? A : Bm).push(m));
    if (A.length && Bm.length && bd > .05) clusters = [A, Bm];
  }
  if (!clusters) { clusters = [meshes]; SKT.single = true; }
  const feet = [];
  for (const cl of clusters) {
    const an = analyseSkate(cl); if (!an) return;
    feet.push(makeFoot(cl, an.B, an.len));
  }
  finishFeet(feet);
}
// copies d'un patin rangées dans un support placé dans le repère canonique B (matériaux copiés : léger émissif de nuit)
const SKMATS = new Map();
function skMat(m) {
  if (!m || !m.isMeshStandardMaterial) return m;
  if (!SKMATS.has(m)) {
    const c = m.clone();
    c.emissive = (m.color ? m.color.clone() : C(0xffffff)).lerp(C(0xdfe9ff), .35).multiplyScalar(.3);
    c.emissiveIntensity = 0;
    SKMATS.set(m, c);
  }
  return SKMATS.get(m);
}
function makeFoot(cl, B, len) {
  const holder = new THREE.Group(); holder.visible = false; ROOT.add(holder);
  const Binv = B.clone().invert();
  for (const m of cl) {
    const c = m.clone(false); c.castShadow = false; c.receiveShadow = false;
    c.material = Array.isArray(m.material) ? m.material.map(skMat) : skMat(m.material);
    _m4.multiplyMatrices(Binv, m.matrixWorld); _m4.decompose(c.position, c.quaternion, c.scale);
    holder.add(c);
  }
  const q = new THREE.Quaternion(), p = V(0, 0, 0), sc = V(1, 1, 1); B.decompose(p, q, sc);
  return { holder, restP: p, restQ: q, len };
}
function finishFeet(feet) {
  SKT.len = feet.reduce((a, f) => a + f.len, 0) / feet.length;
  SKT.w0 = clamp(SKT.len * .34, .06, .14); SKT.A = SKT.len * .55; SKT.B = SKT.len * .32;
  // gauche / droite : le pied gauche est celui qui est du côté gauche de la glisse à l'atterrissage
  if (feet.length === 2) {
    const tg = PATH.getTangentAt(0), nx = tg.z, nz = -tg.x;
    const s0 = feet[0].restP.x * nx + feet[0].restP.z * nz, s1 = feet[1].restP.x * nx + feet[1].restP.z * nz;
    if (s1 > s0) feet.reverse();
  }
  SKT.feet = feet; SKT.ok = true;
}
const HOPH = 1.05;
function updSkates(t) {
  if (!SKT.ok) return;
  const active = t >= TT.hop0;
  SKT.rig.visible = !active;
  if (SKT.hideSelf) SKT.src.visible = !active;
  const F = SKT.feet;
  for (const f of F) f.holder.visible = active;
  if (!active) return;
  if (SKT.single) {                                          // une seule pièce : la paire glisse d'un bloc
    const f = F[0];
    poseFoot(0, t, POSE[0]); poseFoot(1, t, POSE[1]);
    f.holder.position.lerpVectors(POSE[0].p, POSE[1].p, .5); f.holder.quaternion.slerpQuaternions(POSE[0].q, POSE[1].q, .5);
    return;
  }
  for (let i = 0; i < F.length; i++) { poseFoot(i, t, POSE[i]); F[i].holder.position.copy(POSE[i].p); F[i].holder.quaternion.copy(POSE[i].q); }
}
// pose d'un pied avec le saut depuis le banc
function poseFoot(i, t, out) {
  const f = SKT.feet[Math.min(i, SKT.feet.length - 1)];
  const a = TT.hop0 + .05 * i, b = TT.land[i];
  if (t < b) {
    const tau = k01(t, a, b - a);
    skatePose(i, b, out);                                    // pose d'atterrissage
    const ex = out.p.x, ey = out.p.y, ez = out.p.z, eq = out.q.clone();
    out.p.set(lerp(f.restP.x, ex, tau), lerp(f.restP.y, ey, tau) + HOPH * 4 * tau * (1 - tau), lerp(f.restP.z, ez, tau));
    out.q.slerpQuaternions(f.restQ, eq, sm(0, .75, tau)); out.on = false;
    return out;
  }
  return skatePose(i, t, out);
}

// ---------------------------------------------------------------- traces gravées (rubans fins à SH.scratchY)
let TRACE = null;
function buildTraces() {
  const y = (typeof SH.scratchY === "number" ? SH.scratchY : RINK.ice + .002);
  const pos = [], aT = [], aA = [], idx = [];
  const dt = 1 / 90;
  for (let i = 0; i < SKT.feet.length && i < 2; i++) {
    let prev = null, prevOn = false;
    for (let t = TT.land[i]; t <= TT.rest + .05; t += dt) {
      const P = skatePose(i, t, POSE[i]);
      const x = P.p.x, z = P.p.z, on = P.on && P.p.y < RINK.ice + .006 && inRink(x, z, .03);
      if (prev) {
        let dx = x - prev.x, dz = z - prev.z; const l = Math.hypot(dx, dz);
        if (l > 1e-5) { dx /= l; dz /= l; } else { dx = prev.dx; dz = prev.dz; }
        const wd = (t > TT.skid && t < TT.rest + .02) ? .02 : (t > TT.spin && t < TT.spinEnd) ? .004 : .0045;
        const base = pos.length / 3;
        pos.push(x + dz * wd, y, z - dx * wd, x - dz * wd, y, z + dx * wd);
        aT.push(t, t); const al = on ? (t > TT.skid ? .85 : 1) : 0; aA.push(al, al);
        if (prevOn !== null && base >= 2) idx.push(base - 2, base - 1, base, base - 1, base + 1, base);
        prev = { x, z, dx, dz };
      } else {
        prev = { x, z, dx: 1, dz: 0 };
        pos.push(x, y, z, x, y, z); aT.push(t, t); aA.push(0, 0);
      }
      prevOn = on;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("aT", new THREE.Float32BufferAttribute(aT, 1)); g.setAttribute("aA", new THREE.Float32BufferAttribute(aA, 1));
  g.setIndex(idx);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uCol: { value: C(0xf2f8ff) }, uOp: { value: .6 } },
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
    vertexShader: `attribute float aT; attribute float aA; varying float vT; varying float vA;
      void main() { vT = aT; vA = aA; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform float uT; uniform vec3 uCol; uniform float uOp; varying float vT; varying float vA;
      void main() { if (vT > uT) discard; float age = uT - vT; float a = vA * uOp * (.75 + .6 * exp(-age * 2.5)); if (a < .01) discard;
        gl_FragColor = vec4(uCol * (1. + .8 * exp(-age * 4.)), a); }`,
  });
  TRACE = part(g, mat); TRACE.renderOrder = 1.6; TRACE.frustumCulled = false; TRACE.visible = false;
}

// ---------------------------------------------------------------- gerbes de glace pilée (pirouette, arrêt) et petit tas
const NCH = 170, CHIPS = [];
let chipMesh = null, pile = null;
function buildChips() {
  chipMesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), MAT.chip, NCH);
  chipMesh.count = 0; chipMesh.frustumCulled = false; chipMesh.castShadow = chipMesh.receiveShadow = false; chipMesh.renderOrder = 2; ROOT.add(chipMesh);
  pile = part(jit(new THREE.SphereGeometry(1, 7, 3, 0, TAU, 0, Math.PI / 2), .1), MAT.snow, 0, RINK.ice - .002, 0); pile.visible = false;
}
function addChip(o) { CHIPS.push(o); }
function emitSprays() {
  // pirouette : éclats projetés tangentiellement par la lame qui tourne
  for (let j = 0; j < 95; j++) {
    const te = lerp(TT.spin + .04, TT.spinEnd - .08, Math.pow(R(0, 1), .8));
    const u = k01(te, TT.spin, TT.spinEnd - TT.spin), a = SPIN_H + spinAng(u) + R(-.4, .4);
    const r0 = SKT.len * .35, ox = Math.sin(a + Math.PI / 2), oz = Math.cos(a + Math.PI / 2);   // bout de lame
    const sp = R(1.0, 2.1), tx = Math.cos(a + Math.PI / 2 + Math.PI / 2), tz = -Math.sin(a + Math.PI / 2 + Math.PI / 2);
    addChip({ t0: te, x: SPINP.x + ox * r0, z: SPINP.z + oz * r0, vx: tx * sp + ox * R(.2, .6), vz: tz * sp + oz * R(.2, .6), vy: R(.5, 1.3), s: R(.008, .016), life: R(1.2, 2.4) });
  }
  // arrêt : gerbe en éventail dans le sens de la glisse
  const h0 = Math.atan2(EXITD.x, EXITD.z);
  for (let j = 0; j < 70; j++) {
    const te = lerp(TT.skid + .01, TT.rest - .03, R(0, 1));
    const u = k01(te, TT.stop0, TT.rest - TT.stop0), d = EXITL * (1 - Math.pow(1 - u, 2.2));
    const a = h0 + R(-.6, .6), sp = R(.9, 2.0) * (1 - .6 * k01(te, TT.skid, .25));
    const side = j % 2 ? 1 : -1, nx = Math.cos(h0), nz = -Math.sin(h0);
    addChip({ t0: te, x: SPINP.x + EXITD.x * (d + .06) + nx * side * SKT.w0 * .8, z: SPINP.z + EXITD.z * (d + .06) + nz * side * SKT.w0 * .8, vx: Math.sin(a) * sp, vz: Math.cos(a) * sp, vy: R(.25, .8), s: R(.007, .014), life: R(1.4, 2.6) });
  }
  // poudre (billboards) : bouffées douces
  for (let j = 0; j < 18; j++) {
    const te = lerp(TT.spin + .05, TT.spinEnd, j / 17), u = k01(te, TT.spin, TT.spinEnd - TT.spin), a = SPIN_H + spinAng(u);
    addPuff({ t0: te, p: [SPINP.x + Math.sin(a) * .1, RINK.ice + .04, SPINP.z + Math.cos(a) * .1], v: [Math.cos(a) * R(.4, .9), R(.15, .35), -Math.sin(a) * R(.4, .9)], s0: .06, s1: R(.2, .32), life: R(.5, .8), a0: .45, col: 0xeef6ff });
  }
  for (let j = 0; j < 12; j++) {
    const te = lerp(TT.skid + .02, TT.rest, j / 11), u = k01(te, TT.stop0, TT.rest - TT.stop0), d = EXITL * (1 - Math.pow(1 - u, 2.2));
    addPuff({ t0: te, p: [SPINP.x + EXITD.x * (d + .08), RINK.ice + .04, SPINP.z + EXITD.z * (d + .08)], v: [EXITD.x * R(.6, 1.1) + R(-.2, .2), R(.15, .3), EXITD.z * R(.6, 1.1) + R(-.2, .2)], s0: .07, s1: R(.25, .4), life: R(.6, .9), a0: .5, col: 0xeef6ff });
  }
  pile.position.set(SPINP.x + EXITD.x * (EXITL + .1), RINK.ice - .003, SPINP.z + EXITD.z * (EXITL + .1));
  pile.rotation.y = Math.atan2(EXITD.x, EXITD.z);
}
function updChips(t) {
  if (t < TT.spin || t > TT.rest + 3) { chipMesh.count = 0; } else {
    let n = 0; const y0 = RINK.ice + .004;
    for (const c of CHIPS) {
      const a = t - c.t0; if (a < 0 || a > c.life) continue;
      const tl = (c.vy + Math.sqrt(c.vy * c.vy + 2 * GRAV * .01)) / GRAV;    // instant d'atterrissage
      let x, y, z, sc = c.s;
      if (a < tl) { x = c.x + c.vx * a; z = c.z + c.vz * a; y = y0 + .01 + c.vy * a - .5 * GRAV * a * a; }
      else { const b = a - tl, k = 5, d = (1 - Math.exp(-k * b)) / k; x = c.x + c.vx * (tl + .35 * d); z = c.z + c.vz * (tl + .35 * d); y = y0; }
      if (!inRink(x, z, .02) && y < .32) continue;
      sc *= 1 - sm(c.life - .5, c.life, a);
      if (sc < .001) continue;
      _q.setFromAxisAngle(_v.set(.3, 1, .2).normalize(), a * 9 + c.t0 * 13);
      _m4.compose(_v2.set(x, Math.max(y0, y), z), _q, _s.set(sc, sc * .6, sc)); chipMesh.setMatrixAt(n++, _m4);
      if (n >= NCH) break;
    }
    chipMesh.count = n; if (n) chipMesh.instanceMatrix.needsUpdate = true;
  }
  const pk = sm(TT.skid + .05, TT.rest + .05, t);
  pile.visible = pk > .01;
  if (pile.visible) pile.scale.set(.075 * (.5 + .5 * pk), .03 * pk, .05 * (.5 + .5 * pk));
}
function updFx(t, night) {
  bbReset(PUFF);
  for (const p of PUFFS) {
    const a = t - p.t0; if (a < 0 || a > p.life) continue;
    const k = a / p.life, dr = (1 - Math.exp(-p.drag * a)) / p.drag;
    const al = p.a0 * Math.min(1, a / .05) * Math.pow(1 - k, 1.6);
    _c.copy(p.col).multiplyScalar(lerp(1, .6, night));
    bbPush(PUFF, p.p[0] + p.v[0] * dr, p.p[1] + p.v[1] * dr + p.rise * a, p.p[2] + p.v[2] * dr, lerp(p.s0, p.s1, eOut(k)), al, _c);
  }
  bbDone(PUFF);
  bbReset(GLINT);
  for (const g of GLINTS) {
    const a = t - g.t0; if (a < 0 || a > g.life) continue;
    const k = a / g.life, s = g.s * Math.pow(Math.sin(Math.PI * Math.min(1, k * 1.15)), .7);
    bbPush(GLINT, g.p.x, g.p.y, g.p.z, s, 1 - k * k, g.col, g.spin * a + .3);
  }
  bbDone(GLINT);
}

// ---------------------------------------------------------------- halos (billboards additifs tournés vers la caméra)
const HSRC = [];                                         // {p, s, col, k(t)}
function updHalos(t) {
  bbReset(HALO);
  for (const h of HSRC) { const k = h.k(t); if (k < .01) continue; _c.copy(h.col).multiplyScalar(k); bbPush(HALO, h.p.x, h.p.y, h.p.z, h.s, 1, _c); }
  bbDone(HALO);
}

// ===========================================================================================================
export function build() {
  setSeed(5501);
  scene.add(ROOT); ROOT.name = "m5_nuit"; ROOT.visible = false;
  buildMats();
  HTEX = haloTex();
  HALO = billboards(64, HTEX, true, 4); PUFF = billboards(80, softTex(), false, 2.2); GLINT = billboards(24, glintTex(), true, 4.5);
  buildFlakes(); buildCurbCap(); buildPlinthCap(); buildStepCaps(); buildRockCaps(); buildPineCaps(); buildRoofLip(); buildBlobMesh();
  buildLights(); buildReflections(); buildPools(); buildChips(); buildPath();
  // ---- sons (instants fixes de ce module)
  ev(TT.neige, "neige", { d: +(DUR - TT.neige).toFixed(2) });
  [47.3, 48.1, 48.8].forEach((t, i) => ev(t, "neige_pose", { v: +(.35 + .1 * i).toFixed(2) }));
  ev(TT.on, "interrupteur");
  ev(TT.on, "bourdon", { d: +(DUR - TT.on).toFixed(2) });
  const SC = [392, 440, 494, 587, 659, 784];               // gamme (sol majeur pentatonique), tirée au hasard
  TT.lamp.forEach(t => ev(t, "reverbere_allume", { f: SC[Math.floor(R(0, 3))] }));
  ev(TT.chase0, "guirlande_allume", { d: +(TT.chase1 - TT.chase0).toFixed(2) });
  for (let k = 0; k < 5; k++) ev(lerp(TT.chase0, TT.chase1, (k + R(.1, .9)) / 5), "ampoule", { f: SC[Math.floor(R(0, SC.length))] * 2, v: .5 });
  ev(TT.tree0, "ampoule", { f: 1175, v: .45 });
  ev(TT.star, "etoile");
  ev(TT.land[0], "patin", { d: .3, v: 1 });
  for (let k = 0; k < TT.strides; k++) ev(TT.strideT0 + k * TT.stride + .02, "patin", { d: .46, v: +(.6 + .25 * R(0, 1)).toFixed(2) });
  ev(TT.strideT0 + TT.strides * TT.stride, "patin", { d: .42, v: .55 });
  ev(TT.spin, "toupie", { d: +(TT.spinEnd - TT.spin).toFixed(2) });
  ev(TT.spin + .05, "gerbe");
  ev(TT.skid, "arret");
}

export function link() {
  scene.updateMatrixWorld(true);
  // ---- toit : les écailles de m2 blanchissent ; sinon coque de neige
  try { roofWhite = SH.roofTiles && SH.roofTiles.material ? whitenRoof(Array.isArray(SH.roofTiles.material) ? SH.roofTiles.material[0] : SH.roofTiles.material) : false; }
  catch (e) { roofWhite = false; }
  if (!roofWhite) buildRoofShell();
  // ---- matériaux émissifs de m4 et positions des sources
  captureMats();
  const lp = positionsOf(LAMPMATS);
  if (lp.length) {
    const acc = LAMPS.map(() => ({ s: V(0, 0, 0), n: 0 }));
    for (const { p } of lp) { let bi = 0, bd = 1e9; LAMPS.forEach(([x, z], i) => { const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; bi = i; } }); if (bd < .8) { acc[bi].s.add(p); acc[bi].n++; } }
    acc.forEach((a, i) => { if (a.n) LAMPP[i].copy(a.s.multiplyScalar(1 / a.n)); });
    LAMPMATS.forEach((m, j) => {
      const l = lp.filter(o => o.i === j); if (!l.length) return;
      const c = l.reduce((a, o) => a.add(o.p), V(0, 0, 0)).multiplyScalar(1 / l.length);
      let bi = 0, bd = 1e9; LAMPS.forEach(([x, z], i) => { const d = Math.hypot(c.x - x, c.z - z); if (d < bd) { bd = d; bi = i; } });
      LAMPIDX[j] = bi;
    });
  }
  Lbl.position.set(LAMPP[0].x + .22, LAMPP[0].y - .08, LAMPP[0].z + .18);
  Lbr.position.set(LAMPP[1].x - .22, LAMPP[1].y - .08, LAMPP[1].z + .18);
  Lfr.position.set(LAMPP[3].x - .2, LAMPP[3].y - .08, LAMPP[3].z - .05);
  if (SH.beam && SH.beam.isObject3D) { const b = new THREE.Box3().setFromObject(SH.beam); if (!b.isEmpty()) KIOSKP.set(K.x, clamp(b.min.y - .45, 1.9, 2.6), K.z + .15); }
  Lk.position.copy(KIOSKP);
  BULBS = positionsOf(BULBMATS);
  if (BULBS.length > 240) { const st = BULBS.length / 240; BULBS = Array.from({ length: 240 }, (_, k) => BULBS[Math.floor(k * st)]); }
  const BREF = BULBS.filter((b, k) => k % 3 === 0);
  TREEL = positionsOf(TREEMATS);
  // ordre du sapin : de bas en haut (hauteur moyenne de chaque matériau)
  if (TREEMATS.length > 1 && TREEL.length) {
    const hy = TREEMATS.map((m, i) => { const l = TREEL.filter(o => o.i === i); return l.length ? l.reduce((a, o) => a + o.p.y, 0) / l.length : 99; });
    const order = TREEMATS.map((m, i) => i).sort((a, b) => hy[a] - hy[b]);
    TREEMATS = order.map(i => TREEMATS[i]);
    const remap = new Map(order.map((oi, ni) => [oi, ni])); TREEL.forEach(o => { o.i = remap.get(o.i); });
  }
  const sp = positionsOf(STARMAT ? [STARMAT] : []);
  if (sp.length) STARP = sp.reduce((a, o) => a.add(o.p), V(0, 0, 0)).multiplyScalar(1 / sp.length);
  // ---- sources : halos, flaques, reflets, flocons chauds
  const warm = C(0xffb15c), gold = C(0xffcf6a), bulbC = C(COL.bulb);
  LAMPP.forEach((p, i) => {
    HSRC.push({ p, s: .55, col: warm.clone().multiplyScalar(.5), k: t => lampK(t, i) * flick(t, i) });
    PSRC.push({ x: p.x, y: .045, z: p.z, r: 1.25, col: warm.clone().multiplyScalar(.34), k: t => Math.min(1, lampK(t, i)) });
    RSRC.push({ p, col: warm.clone().multiplyScalar(2.2), w: 1.6, l: 1.0, k: t => Math.min(1.2, lampK(t, i)) * flick(t, i) });
    WARM.push({ x: p.x, y: p.y, z: p.z, r2: .7, f: t => .9 * Math.min(1, lampK(t, i)), k: 0 });
  });
  HSRC.push({ p: KIOSKP.clone().add(V(0, -.6, .5)), s: 3.2, col: warm.clone().multiplyScalar(.09), k: kioskK });
  PSRC.push({ x: K.x, y: .045, z: K.z + 2.35, r: 1.5, col: warm.clone().multiplyScalar(.3), k: kioskK });
  RSRC.push({ p: V(K.x, 1.3, K.z + .9), col: warm.clone().multiplyScalar(.22), w: 9, l: 3.2, k: kioskK });
  WARM.push({ x: K.x, y: 2.2, z: K.z + .4, r2: 3.5, f: t => .55 * kioskK(t), k: 0 });
  HSRC.push({ p: STARP, s: .85, col: gold.clone().multiplyScalar(.9), k: t => starK(t) * (1 + .15 * Math.sin(3.3 * t)) });
  HSRC.push({ p: V(TREE.x, TREE.h * .45, TREE.z + .2), s: 3.0, col: warm.clone().multiplyScalar(.075), k: t => sm(TT.tree0, TT.tree1, t) });
  PSRC.push({ x: TREE.x, y: .045, z: TREE.z + .3, r: 1.5, col: warm.clone().multiplyScalar(.22), k: t => sm(TT.tree0, TT.tree1, t) });
  RSRC.push({ p: STARP, col: gold.clone().multiplyScalar(2.0), w: 1.2, l: .8, k: starK });
  const nb = BULBMATS.length;
  BREF.forEach(({ p, i }) => {
    const m = BULBMATS[i], col = (BASECOL.get(m) || bulbC).clone().multiplyScalar(.8);
    RSRC.push({ p, col, w: .5, l: .7, k: t => bulbK(t, i, nb) * (m ? Math.min(1.3, m.emissiveIntensity / 2.3) : 1) });
  });
  const ntl = TREEMATS.length;
  TREEL.filter((o, k) => k % 2 === 0).slice(0, 24).forEach(({ p, i }) => { const m = TREEMATS[i]; RSRC.push({ p, col: (BASECOL.get(m) || bulbC).clone().multiplyScalar(.85), w: .5, l: .7, k: t => treeK(t, i, ntl) }); });
  if (!BULBS.length) {                                     // m4 absent : guirlande imaginaire pour les reflets de test
    for (let k = 0; k < 16; k++) { const a = (k / 16) * TAU; RSRC.push({ p: V(K.x + 2.12 * Math.sin(a), KIOSK.eaveY - .06, K.z + 2.12 * Math.cos(a)), col: bulbC.clone().multiplyScalar(1.2), w: .55, l: .55, k: t => bulbK(t, k, 16) }); }
  }
  // éclats d'allumage
  LAMPP.forEach((p, i) => addGlint({ t0: TT.lamp[i] + .17, p: p.clone().add(V(0, .02, .08)), s: .5, life: .4, col: C(0xffe2b0).multiplyScalar(2) }));
  addGlint({ t0: TT.star, p: STARP.clone().add(V(0, 0, .08)), s: 1.1, life: .6, spin: 1.3, col: C(0xfff0c0).multiplyScalar(2.6) });
  // ---- grand sapin de m4 : coquilles de neige sur ses étages
  try { if (SH.tree && SH.tree.userData) capCones(SH.tree.userData.cones, 40); } catch (e) { /* pas de chapeaux */ }
  // ---- amas de neige sur les objets de m4 (banc, lanternes, sapin, panneau) ; jamais sur la glace
  const skRoot = SH.skates && SH.skates.isObject3D ? SH.skates : null;
  let seatY = .455;
  try {
    const objs = rayTargets(BENCH.x, BENCH.z, .9, skRoot), ray = new THREE.Raycaster(), hits = [];
    ray.set(V(BENCH.x, 2, BENCH.z), V(0, -1, 0)); ray.intersectObjects(objs, false, hits);
    const h = hits.find(h => h.point.y > .25 && h.point.y < .7); if (h) seatY = h.point.y;
    blobRegion(BENCH.x, BENCH.z, .32, .78, .3, 1.3, .07, .045, .1, skRoot, BENCH.ry - Math.PI / 2);
    LAMPP.forEach((p, i) => { if (!blobRegion(p.x, p.z, .2, .2, p.y - .15, p.y + .9, .04, .036, .05 + .05 * i, skRoot)) BLOBS.push({ p: p.clone().add(V(0, .2, 0)), q: new THREE.Quaternion(), r: .1, sy: .45, k0: .1 }); });
    blobRegion(TREE.x, TREE.z, 1.4, 1.4, .25, TREE.h + .3, .1, .075, .05, skRoot);
    blobRegion(SIGN.x, SIGN.z, .55, .55, .25, 1.6, .06, .04, .2, skRoot);
  } catch (e) { /* pas d'amas */ }
  // ---- patins
  try { linkSkates(seatY); } catch (e) { SKT.ok = false; }
  if (SKT.ok) { buildTraces(); emitSprays(); }
  if (SKT.ok && SKT.feet.length) {
    const P = skatePose(0, TT.rest + .1, POSE[0]).p.clone();
    addGlint({ t0: TT.rest - .02, p: P.add(V(0, .03, 0)), s: .45, life: .5, col: C(0xe8f6ff).multiplyScalar(2.2) });
  }
  // reflets : très légèrement sous la glace si celle-ci n'écrit pas la profondeur (glace de m3), sinon juste au-dessus
  const im = SH.iceMat && !Array.isArray(SH.iceMat) ? SH.iceMat : null;
  if (im && im.transparent && im.depthWrite === false) REFLY = RINK.ice - .001;
  else if (typeof SH.scratchY === "number") REFLY = SH.scratchY - .0005;
}

let state = "";
function resetPre() {                                      // avant la fenêtre : rien de m5, émissifs de m4 à 0
  ROOT.visible = false;
  for (const L of [Lk, Lbl, Lbr, Lfr]) if (L) L.intensity = 0;
  setMatsOff();
  SNOWU.roof.value = 0; SNOWU.cov.value = 0;
  if (growState !== "zero") { for (const g of GROW) g.m.visible = false; growState = "zero"; }
  if (SKT.ok) { SKT.rig.visible = true; if (SKT.hideSelf) SKT.src.visible = true; for (const f of SKT.feet) f.holder.visible = false; }
  state = "pre";
}
export function update(t) {
  if (t < TT.t0 - .02) { resetPre(); return; }
  state = "on"; ROOT.visible = true;
  const night = nightK(t);
  MAT.snow.emissiveIntensity = .16 * night; MAT.cov.emissiveIntensity = .16 * night;
  if (roofShell) roofShell.material.emissiveIntensity = .16 * night;
  updGrow(t);
  updLights(t);
  updFlakes(t);
  updReflections(t);
  updPools(t);
  updHalos(t);
  updSkates(t);
  for (const m of SKMATS.values()) m.emissiveIntensity = night;
  if (TRACE) { TRACE.visible = t >= TT.land[0]; TRACE.material.uniforms.uT.value = t; TRACE.material.uniforms.uOp.value = lerp(.7, .5, night); }
  updChips(t);
  updFx(t, night);
}
