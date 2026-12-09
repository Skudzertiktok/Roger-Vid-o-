// ===========================================================================================================
// Module m5_nuit — épisode 6 « UN MOULIN ABANDONNÉ → MAISON D'HIVER », fenêtre 45 → 62.5 s.
// Plans de scene6.js : fin de S11 (45 → 47, les tasses), S12 (47 → 55.6, large : crépuscule puis nuit),
// S13 (55.6 → 58.4, la table et le moulin illuminé), S14 (58.4 → 62.5, recul vers le cadre de boucle).
//
//   45.0 → 62.5  neige qui tombe : 420 flocons (0 → 120 à 47, 260 à 50, 420 à 54), chute lente et dérive (formules
//                fermées en t), teinte chaude près des lumières ; à 57.4 la rafale les pousse en biais pendant 1.5 s.
//   45.5 → 49.0  la neige tient (snowK) : coquille conique au-dessus des bardeaux (blanchit de la pointe vers l'égout)
//                + bourrelet d'égout ; appuis de fenêtre (SH.sills), haut du socle, dalles de l'allée, rochers du bord,
//                sapins (coquilles sur les cônes) ; amas posés par lancer de rayons sur les lisses de la clôture, le banc,
//                le tas de bûches, la lanterne ; neige sur la meule-table (en évitant les tasses) ;
//                liseré blanc sur les ailes (enfants de SH.sailArms[k] : longeron, vergue, barreau du bout, bord de toile).
//   50.60        interrupteur ; 50.66 / 50.96 / 51.26 / 51.56 les 4 fenêtres (ordre de WINDOWS, du bas vers le haut) ;
//   51.86        la lanterne ; 52.10 → 52.85 la guirlande de la clôture en chenillard depuis le portail.
//   53.20        les ailes s'illuminent : chenillard du moyeu vers le bout (SH.sailBulbMats[i], 0.12 s d'écart), puis une
//                vague douce qui court vers les bouts ; halos additifs qui tournent avec les ailes (sailAngle(t)).
//   57.40        rafale : le liseré de neige des ailes s'envole en poudre scintillante (particules lancées par la vitesse
//                de l'aile, poussées par le vent), les flocons partent en biais.
//   58.4 → 62.5  tout reste allumé, la neige continue, les ailes tournent ; aucun fondu.
// 4 PointLight (fenêtres / porte, lanterne, jardin-table-clôture, moyeu des ailes), créées au build à intensité 0.
// Registre lu (toujours avec une garde) : SH.SHOTS, SH.pines, SH.rimRocks (scene6) ; SH.paneMats, SH.sills, SH.capShingles
// (m2) ; SH.sailArms, SH.sailInfo (m3 ou m0) ; SH.sailBulbMats, SH.fenceBulbMats, SH.lanternMat, SH.fence, SH.pathSlabs,
// SH.millstone, SH.bench, SH.woodpile, SH.mugs (m4). Repli si un module manque : vitres et ampoules d'ailes de secours.
// Tout est fonction pure de t ; hasard : R() au build (après setSeed) ou hr(). La lecture des poses (lancers de rayons)
// se fait une fois, à la première image t ≥ 45, sur la pose anim() de t = 50 (indépendante de l'image demandée).
// ===========================================================================================================
import { THREE, scene, M, jit, ev, updItems, clamp, lerp, sm, eOut, eInOut, hr, R, setSeed, V, C, colAt } from "../core.js";
import {
  MILL, HUB, SAIL, sailDir, sailAngle, sailSpeed, DEG, DUR, WINDOWS, WIN, towerR, towerPoint, towerNormal, capPoint, capNormal,
  CAP_SLOPE, FENCE, TABLE, BENCH, LANTERN, WOOD, ISL, COL, SH, nightK, snowK, T, softTex, pointLight, mx, mz,
} from "./layout.js";

const TAU = Math.PI * 2;
const _m4 = new THREE.Matrix4(), _m4b = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = V(0, 0, 0), _v2 = V(0, 0, 0);
const _c = new THREE.Color(), _s = V(1, 1, 1), UP = V(0, 1, 0);
const ROOT = new THREE.Group();
const bump = (a, b, t) => { const k = (t - a) / (b - a); return k <= 0 || k >= 1 ? 0 : Math.sin(Math.PI * k); };
function part(geo, mat, x = 0, y = 0, z = 0, parent = ROOT) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = false; m.receiveShadow = false; parent.add(m); return m;
}
const isUnder = (o, root) => { for (let p = o; p; p = p.parent) if (p === root) return true; return false; };
const matsOf = x => (Array.isArray(x) ? x : x ? [x] : []).filter(m => m && "emissiveIntensity" in m);
const safe = (f, what) => { try { return f(); } catch (e) { console.warn(`[m5_nuit] ${what} : ${e.message}`); return null; } };

// ---------------------------------------------------------------- horaires (s)
const TT = {
  t0: 45.0, neige: 46.0,
  on: T.lightsOn,                                                       // 50.6 interrupteur
  win: [0, 1, 2, 3].map(i => +(T.lightsOn + .06 + .3 * i).toFixed(2)), // 50.66, 50.96, 51.26, 51.56
  lant: 51.86,
  fence0: 52.1, fence1: 52.85,
  sail0: T.sailsOn, sailDt: .12,                                        // 53.2, rang i à 53.2 + .12 i
  gust: T.gust, gustD: 1.5,                                             // 57.4
};

// ---------------------------------------------------------------- caméra (lecture seule, même calcul que camAt)
const _cp = V(0, 0, 0), _ct = V(0, 0, 0);
function camPose(t) {
  const SHOTS = SH.SHOTS;
  if (!SHOTS || !SHOTS.length) { _cp.set(3, 3.4, 17.5); _ct.set(0, 3.4, -1); return _cp; }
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
const SNOWU = { cov: { value: 0 }, cap: { value: 0 }, capY: { value: new THREE.Vector2(MILL.capY0, MILL.capY1) } };
const SNOW_EM = 0x7d93c4;                                           // reflet de lune bleuté (lisible la nuit)
let MAT = null;
function shaderMat(key, glsl, uniforms) {
  const m = M(COL.snow, { roughness: .95, emissive: SNOW_EM, emissiveIntensity: 0 });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, uniforms);
    const decl = Object.keys(uniforms).map(k => `uniform ${k === "uCapY" ? "vec2" : "float"} ${k};`).join(" ");
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vM5W;").replace("#include <project_vertex>", VWORLD);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\n${decl} varying vec3 vM5W;\n${SNOWGLSL}`)
      .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>\n${glsl}`);
  };
  m.customProgramCacheKey = () => "m5e6" + key;
  return m;
}
function buildMats() {
  MAT = {
    snow: M(COL.snow, { roughness: .95, emissive: SNOW_EM, emissiveIntensity: 0 }),
    // neige en taches qui s'étendent (discard selon un bruit du monde)
    cov: shaderMat("cov", `{ float nz = m5fbm(vM5W.xz * 9.1 + vM5W.y * 2.1); if (nz > uCov * 1.3 - .16) discard; }`, { uCov: SNOWU.cov }),
    // coquille du chapeau : blanchit de la pointe vers l'égout, bord irrégulier, quelques trous tant que la couche est mince
    cap: shaderMat("cap", `{ float fy = (vM5W.y - uCapY.x) / (uCapY.y - uCapY.x);
        float nz = m5fbm(vM5W.xz * 4.3 + vM5W.y * 3.1);
        if (fy < 1.0 - uCap * 1.32 + (nz - .5) * .36) discard;
        float nz2 = m5fbm(vM5W.xz * 10.7 + vM5W.y * 6.3);
        if (nz2 > uCap * 1.7 - .12) discard; }`, { uCap: SNOWU.cap, uCapY: SNOWU.capY }),
    sail: M(COL.snow, { roughness: .9, emissive: 0x9fb2dc, emissiveIntensity: 0 }),
  };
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
let HALO = null, POW = null, GLINT = null, HTEX = null;

// ===========================================================================================================
// NEIGE QUI TOMBE
const NFL0 = 420, NLOC = 48, NFL = NFL0 + NLOC, FLK = [[45, 0], [47, 120], [50, 260], [54, 420]];
const FL = [];
let flakes = null;
function flakeT0(i) {
  for (let k = 1; k < FLK.length; k++) { const [t0, n0] = FLK[k - 1], [t1, n1] = FLK[k]; if (i < n1) return t0 + (t1 - t0) * (i - n0) / (n1 - n0); }
  return FLK[FLK.length - 1][0];
}
const FLAKE_KEYS = [[45, 0xf7f5f0], [46.4, 0xffe8cc], [47.8, 0xf6dbe0], [49.4, 0xc6d1ea], [51, 0xb9c6e4]];
const AMBER = C(0xffc98e).multiplyScalar(1.3);
const WARM = [];                                       // sources chaudes qui teintent les flocons {x,y,z,r2,f(t),k}
const FXW = 6.6;                                       // demi-largeur de la boîte de neige en x (repli de la rafale)
function buildFlakes() {
  flakes = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), NFL);
  flakes.count = 0; flakes.frustumCulled = false; flakes.castShadow = flakes.receiveShadow = false; flakes.renderOrder = 3;
  for (let i = 0; i < NFL; i++) flakes.setColorAt(i, _c.set(0xffffff));
  ROOT.add(flakes);
  const cams = []; for (let t = 45; t <= DUR; t += .25) cams.push(camPose(t).clone());
  for (let i = 0; i < NFL0; i++) {
    let x = 0, z = 0;
    for (let k = 0; k < 40; k++) {
      x = R(-FXW, FXW); z = R(-5.8, 13.5);
      if (Math.hypot(x - MILL.x, z - MILL.z) > MILL.r0 + .25 && cams.every(c => Math.hypot(x - c.x, z - c.z) > 2.0)) break;
    }
    const top = R(8.4, 10.6);
    FL.push({ x, z, top, v: R(.42, .74), ph: R(0, 1), a: R(.06, .2), w: R(.9, 2.1), p: R(0, TAU), s: R(.019, .034), t0: flakeT0(i), slant: R(.15, .45), gk: R(.8, 1.25) });
  }
  // premiers flocons autour de la table (gros plan des tasses, 45.4 → 47) : ils restent ensuite dans la chute générale
  for (let i = 0; i < NLOC; i++) {
    FL.push({ x: R(.7, 3.5), z: R(.4, 3.3), top: R(2.3, 3.4), v: R(.28, .48), ph: R(0, 1), a: R(.04, .12), w: R(.9, 2.1), p: R(0, TAU), s: R(.015, .024), t0: 45.2 + 1.2 * i / NLOC, slant: R(.05, .2), gk: R(.8, 1.25) });
  }
}
const gustX = t => 2.7 * sm(TT.gust, TT.gust + TT.gustD, t);          // déplacement cumulé de la rafale (vers +x)
const gustY = t => .45 * bump(TT.gust, TT.gust + TT.gustD, t);
function updFlakes(t) {
  if (t < TT.t0) { flakes.count = 0; return; }
  const base = colAt(FLAKE_KEYS, t);
  const cam = camPose(t), cx = cam.x, cy = cam.y, cz = cam.z;
  const gx = gustX(t), gy = gustY(t);
  let n = 0;
  for (let i = 0; i < NFL; i++) {
    const f = FL[i]; if (t < f.t0) { if (i < NFL0) i = NFL0 - 1; continue; }
    const onIsl = Math.hypot(f.x, f.z) < ISL - .1, bot = onIsl ? .01 : -6, H = f.top - bot;
    let y = f.top - ((f.ph * H + f.v * (t - TT.t0)) % H);
    const dn = (f.top - y) / H;
    let x = f.x + f.a * Math.sin(f.w * t + f.p) + f.slant * dn + gx * f.gk;
    x = ((x + FXW) % (2 * FXW) + 2 * FXW) % (2 * FXW) - FXW;
    const z = f.z + f.a * Math.cos(f.w * .83 * t + 1.7 * f.p) - .3 * f.slant * dn;
    const yy = y + gy * f.gk * clamp((y - bot) / .6);
    const dc = Math.hypot(x - cx, yy - cy, z - cz);
    const s = f.s * Math.min(1, (t - f.t0) / .5) * clamp((f.top - y) / .8) * clamp((y - bot) / .1) * clamp((dc - .9) / 4);
    if (s < .003) continue;
    _m4.makeScale(s, s, s).setPosition(x, yy, z); flakes.setMatrixAt(n, _m4);
    _c.copy(base);
    let wa = 0;
    for (const L of WARM) { if (L.k < .01) continue; const ex = x - L.x, ey = yy - L.y, ez = z - L.z; wa = Math.max(wa, L.k * Math.exp(-(ex * ex + ey * ey + ez * ez) / L.r2)); }
    if (wa > .01) _c.lerp(AMBER, Math.min(.9, wa));
    flakes.setColorAt(n, _c); n++;
  }
  flakes.count = n;
  if (n) { flakes.instanceMatrix.needsUpdate = true; flakes.instanceColor.needsUpdate = true; }
}

// ===========================================================================================================
// NEIGE QUI TIENT
const GROW = [];                                        // {m, k0, k1, apply(m, s)} : croissance pilotée par snowK
const CAPH = MILL.capY1 - MILL.capY0;
let capShell = null, capRim = null;
function buildCapShell() {
  const g = new THREE.ConeGeometry(MILL.capR, CAPH, 32, 6, true);
  g.translate(0, CAPH / 2, 0);                          // base (égout) à l'origine : une échelle uniforme = coquille parallèle
  capShell = part(g, MAT.cap, MILL.x, MILL.capY0, MILL.z); capShell.receiveShadow = true;
  const rg = jit(new THREE.TorusGeometry(1, .034, 5, 64), .004); rg.rotateX(Math.PI / 2);   // bourrelet d'égout (rayon 1, mis à l'échelle)
  capRim = part(rg, MAT.snow, MILL.x, MILL.capY0, MILL.z); capRim.receiveShadow = true; capRim.visible = false;
  setCapOff(.035);
}
let CAPRIM_R = MILL.capR;
function setCapOff(off) {
  CAPOFF = off;
  const d = off * CAP_SLOPE / MILL.capR, s = 1 + d / CAPH;
  capShell.scale.setScalar(s);
  SNOWU.capY.value.set(MILL.capY0, MILL.capY1 + d);
  CAPRIM_R = MILL.capR * s - .012;
}
function measureCapOff() {                              // hauteur des bardeaux de m2 au-dessus du cône (lancers de rayons)
  const cs = SH.capShingles;
  if (!cs || !cs.isMesh || (cs.isInstancedMesh && !cs.count)) return .035;
  cs.updateWorldMatrix(true, false);
  if (cs.isInstancedMesh) cs.computeBoundingSphere(); else if (!cs.geometry.boundingSphere) cs.geometry.computeBoundingSphere();
  const ray = new THREE.Raycaster(), hits = [], offs = [];
  for (let i = 0; i < 20; i++) for (const s of [.1, .3, .5, .7, .85]) {
    const th = (i / 20 - .5) * 200 * DEG, p = capPoint(th, s, 0), n = capNormal(th);
    ray.set(p.clone().addScaledVector(n, .6), n.clone().negate()); ray.far = 1.2;
    hits.length = 0; ray.intersectObject(cs, false, hits);
    if (hits.length) offs.push(.6 - hits[0].distance);
  }
  if (!offs.length) return .035;
  offs.sort((a, b) => a - b);
  return clamp(offs[Math.floor(offs.length * .92)] + .014, .025, .16);
}
// haut du socle : anneau de neige entre l'enduit et le bord du socle (pas devant la porte)
function buildPlinthRing() {
  const r0 = towerR(.16) + .026, r1 = MILL.r0 + .07 + .006, a0 = 17 * DEG, a1 = TAU - 17 * DEG, n = 56;
  const sh = new THREE.Shape();
  for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n), x = r1 * Math.sin(a), y = -r1 * Math.cos(a); i ? sh.lineTo(x, y) : sh.moveTo(x, y); }
  for (let i = n; i >= 0; i--) { const a = lerp(a0, a1, i / n); sh.lineTo(r0 * Math.sin(a), -r0 * Math.cos(a)); }
  const g = jit(new THREE.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false, curveSegments: 4 }), .004, .2);
  g.rotateX(-Math.PI / 2);
  const m = part(g, MAT.cov, MILL.x, .162, MILL.z); m.receiveShadow = true;
  GROW.push({ m, k0: .1, k1: .9, apply: (o, s) => { o.scale.set(1, Math.max(.001, .03 * s), 1); } });
}
// appuis de fenêtre
const SILLM = [];
function buildSills() {
  for (let i = 0; i < 4; i++) {
    const g = jit(new THREE.BoxGeometry(1, 1, 1, 4, 1, 2), .03, .3); g.translate(0, .5, 0);
    const m = part(g, MAT.snow, 0, 0, 0); m.visible = false; m.receiveShadow = true; SILLM.push(m);
  }
}
function linkSills() {
  const S = Array.isArray(SH.sills) ? SH.sills : null;
  SILLM.forEach((m, i) => {
    const s = S && S[i]; if (!s || typeof s.y !== "number") return;
    const th = WINDOWS[i].th * DEG;
    m.position.set(s.x, s.y + .002, s.z); m.rotation.set(0, th, 0);
    GROW.push({ m, k0: .05 + .08 * i, k1: .8 + .05 * i, apply: (o, k) => { o.scale.set(WIN.w + .1, Math.max(.001, .05 * k), .1); } });
  });
}
// rochers du bord
let rockCaps = null;
const ROCKC = [];
function buildRockCaps() {
  const rocks = SH.rimRocks || [];
  const g = jit(new THREE.SphereGeometry(1, 7, 3, 0, TAU, 0, Math.PI / 2), .07);
  rockCaps = new THREE.InstancedMesh(g, MAT.snow, Math.max(1, rocks.length)); rockCaps.count = 0; rockCaps.frustumCulled = false;
  rockCaps.castShadow = false; rockCaps.receiveShadow = true; ROOT.add(rockCaps);
  rocks.forEach(r => ROCKC.push({ x: r.x, y: r.y - r.r * .14, z: r.z, sx: r.r * R(.62, .78), sy: r.r * R(.26, .34), ry: R(0, TAU), k0: R(0, .25) }));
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
  const f = .5, dl = .024, out = [], Ap = A.clone().add(V(0, dl * 1.6, 0));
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
  const m = part(g, MAT.snow, 0, 0, 0, cone); m.receiveShadow = true; m.visible = false;
  return { m, apex: A };
}
function buildPineCaps() {
  (SH.pines || []).forEach((pine, pi) => {
    const cones = pine?.userData?.cones; if (!Array.isArray(cones)) return;
    cones.forEach((c, j) => {
      if (!c || !c.isMesh || !c.geometry) return;
      const tc = tierCap(c, pi * 3 + j); if (!tc) return;
      const k0 = .08 * j + .1 * hr(pi, 4.4);
      GROW.push({ m: tc.m, k0, k1: Math.min(1, k0 + .7), apply: (o, s) => { o.scale.setScalar(Math.max(.001, s)); o.position.copy(tc.apex).multiplyScalar(1 - s); } });
    });
  });
}
// amas de neige (dômes) posés par lancer de rayons ; dalles de l'allée
const NBL = 1100, BLOBS = [];
let blobMesh = null, slabMesh = null;
const SLABS = [];
function buildBlobMesh() {
  blobMesh = new THREE.InstancedMesh(jit(new THREE.SphereGeometry(1, 7, 3, 0, TAU, 0, Math.PI / 2), .09), MAT.snow, NBL);
  blobMesh.count = 0; blobMesh.frustumCulled = false; blobMesh.castShadow = false; blobMesh.receiveShadow = true; ROOT.add(blobMesh);
  const sg = jit(new THREE.BoxGeometry(1, 1, 1, 3, 1, 3), .04, .2); sg.translate(0, .5, 0);
  slabMesh = new THREE.InstancedMesh(sg, MAT.cov, 24); slabMesh.count = 0; slabMesh.frustumCulled = false;
  slabMesh.castShadow = false; slabMesh.receiveShadow = true; ROOT.add(slabMesh);
}
let EXCL_MATS = new Set(), EXCL_ROOTS = [];
function rayTargets(cx, cz, rad) {
  const out = [];
  scene.traverse(o => {
    if (!o.isMesh || !o.visible) return;
    if (EXCL_ROOTS.some(r => isUnder(o, r))) return;
    const ms = Array.isArray(o.material) ? o.material : [o.material];
    if (ms.some(m => !m || EXCL_MATS.has(m) || m.isShaderMaterial || m.side === THREE.BackSide || (m.transparent && m.opacity < .5))) return;
    if (o.isInstancedMesh) { if (!o.count) return; o.computeBoundingSphere(); }
    else if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    const bs = o.isInstancedMesh ? o.boundingSphere : o.geometry.boundingSphere; if (!bs) return;
    _v.copy(bs.center).applyMatrix4(o.matrixWorld); const r = bs.radius * o.matrixWorld.getMaxScaleOnAxis();
    if (r > 4.2 || r < .03) return;
    if (Math.hypot(_v.x - cx, _v.z - cz) > rad + r) return;
    out.push(o);
  });
  return out;
}
const _ray = new THREE.Raycaster(), _hits = [];
function castDown(objs, x, z, y0, y1) {
  _ray.set(_v.set(x, y1 + .5, z), _v2.set(0, -1, 0)); _ray.far = y1 + .5 - y0 + .05;
  _hits.length = 0; _ray.intersectObjects(objs, false, _hits);
  const h = _hits[0]; if (!h || h.point.y < y0 || h.point.y > y1) return null;
  const nrm = h.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld) : UP.clone();
  if (nrm.y < .55) return null;
  return { p: h.point.clone(), n: nrm };
}
function addBlob(h, size, k0, sy = R(.34, .48)) {
  if (BLOBS.length >= NBL) return;
  const nrm = h.n.clone().lerp(UP, .5).normalize(), r = size * R(.75, 1.25);
  BLOBS.push({ p: h.p.clone().addScaledVector(nrm, -r * .12), q: new THREE.Quaternion().setFromUnitVectors(UP, nrm).multiply(_q.setFromAxisAngle(UP, R(0, TAU))), r, sy, k0: k0 + R(0, .3) });
}
function blobRect(cx, cz, rx, rz, y0, y1, sp, size, k0, ry = 0) {
  const objs = rayTargets(cx, cz, Math.max(rx, rz) + .25); if (!objs.length) return 0;
  const cs = Math.cos(ry), sn = Math.sin(ry); let n = 0;
  for (let a = -rx; a <= rx + 1e-6; a += sp) for (let b = -rz; b <= rz + 1e-6; b += sp) {
    const ja = a + (hr(a * 7.1, b * 3.3, cx) - .5) * sp * .7, jb = b + (hr(b * 5.9, a * 2.7, cz) - .5) * sp * .7;
    const h = castDown(objs, cx + ja * cs + jb * sn, cz - ja * sn + jb * cs, y0, y1);
    if (h) { addBlob(h, size, k0); n++; }
  }
  return n;
}
function blobFence() {                                   // lisses et têtes de piquets, le long de l'arc
  const fr = SH.fence && SH.fence.isObject3D ? SH.fence : null;
  const objs = rayTargets(MILL.x, MILL.z + FENCE.r * .55, FENCE.r + .4).filter(o => {
    if (fr) return isUnder(o, fr);
    o.updateWorldMatrix(true, false); const b = new THREE.Box3().setFromObject(o);
    const c = b.getCenter(_v); return Math.abs(Math.hypot(c.x - MILL.x, c.z - MILL.z) - FENCE.r) < .45 && b.max.y < FENCE.h + .5;
  });
  if (!objs.length) return;
  const L = FENCE.r * (FENCE.th1 - FENCE.th0) * DEG, n = Math.floor(L / .055);
  for (let i = 0; i <= n; i++) {
    const thd = lerp(FENCE.th0, FENCE.th1, i / n); if (Math.abs(thd) < FENCE.gate - 1) continue;
    for (const dr of [-.015, .012, .038, .052]) {   // têtes de piquets (r) et lisse du haut (un peu en dehors)
      const r = FENCE.r + dr + (hr(i, dr * 50, 2.2) - .5) * .012, th = thd * DEG;
      const h = castDown(objs, mx(r, th), mz(r, th), .15, FENCE.h + .35);
      if (h) addBlob(h, .032, .15 + .25 * Math.abs(thd) / 55, R(.4, .55));
    }
  }
}
function blobTable(mugs) {                               // dessus de la meule-table : couche en dômes, sans toucher les tasses
  // le dessus réel (meule de m4, ou maquette) : sondé par 6 rayons ; rien dessous → pas de neige en l'air
  const objs = rayTargets(TABLE.x, TABLE.z, .8), ys = [];
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, h = castDown(objs, TABLE.x + .3 * Math.sin(a), TABLE.z + .3 * Math.cos(a), TABLE.y - .14, TABLE.y + .12); if (h) ys.push(h.p.y); }
  if (ys.length < 4) return;
  ys.sort((a, b) => a - b);
  const topY = ys[Math.floor(ys.length / 2)];
  const sp = .07;
  for (let a = -.5; a <= .5; a += sp) for (let b = -.5; b <= .5; b += sp) {
    const x = TABLE.x + a + (hr(a * 9.1, b * 4.3, 5) - .5) * sp * .7, z = TABLE.z + b + (hr(b * 6.7, a * 3.1, 6) - .5) * sp * .7;
    const r = Math.hypot(x - TABLE.x, z - TABLE.z); if (r > .47 || r < .085) continue;
    if (mugs.some(m => Math.hypot(x - m.x, z - m.z) < m.r)) continue;
    addBlob({ p: V(x, topY, z), n: UP.clone() }, .048, .1, R(.3, .42));
  }
}
function linkSlabs() {
  const S = Array.isArray(SH.pathSlabs) ? SH.pathSlabs : [];
  for (const s of S) {
    if (!s || !s.isObject3D || SLABS.length >= 24) continue;
    s.updateWorldMatrix(true, true);
    const b = new THREE.Box3().setFromObject(s); if (b.isEmpty()) continue;
    const sx = b.max.x - b.min.x, sz = b.max.z - b.min.z; if (sx > 2 || sz > 2) continue;
    SLABS.push({ x: (b.min.x + b.max.x) / 2, y: b.max.y - .004, z: (b.min.z + b.max.z) / 2, sx: Math.max(.05, sx - .06), sz: Math.max(.05, sz - .06), ry: R(-.04, .04), k0: R(0, .3) });
  }
}
let growState = "";
function updGrow(t) {
  const sk = snowK(t);
  SNOWU.cov.value = sk; SNOWU.cap.value = sk;
  capShell.visible = sk > .001;
  const rk = clamp((sk - .55) / .45);
  capRim.visible = rk > .001;
  if (capRim.visible) { const e = eOut(rk); capRim.scale.set(CAPRIM_R, Math.max(.001, 1.1 * e), CAPRIM_R); capRim.position.y = MILL.capY0 + .01 + .025 * e; }
  const st = sk <= 0 ? "zero" : sk >= 1 ? "full" : "";
  if (st && st === growState) return;                 // matrices figées hors de la fenêtre de croissance
  growState = st;
  for (const g of GROW) { const s = clamp((sk - g.k0) / (g.k1 - g.k0)); g.m.visible = s > .001; if (g.m.visible) g.apply(g.m, eOut(s)); }
  let n = 0;
  for (const c of ROCKC) {
    const s = eOut(clamp((sk - c.k0) / .7)); if (s < .002) continue;
    _q.setFromAxisAngle(UP, c.ry); _m4.compose(_v.set(c.x, c.y, c.z), _q, _s.set(c.sx * (.5 + .5 * s), c.sy * s, c.sx * (.5 + .5 * s)));
    rockCaps.setMatrixAt(n++, _m4);
  }
  rockCaps.count = n; if (n) rockCaps.instanceMatrix.needsUpdate = true;
  n = 0;
  for (const b of BLOBS) {
    const s = eOut(clamp((sk - b.k0) / .55)); if (s < .002) continue;
    _m4.compose(b.p, b.q, _s.set(b.r * (.45 + .55 * s), b.r * b.sy * s, b.r * (.45 + .55 * s)));
    blobMesh.setMatrixAt(n++, _m4);
  }
  blobMesh.count = n; if (n) blobMesh.instanceMatrix.needsUpdate = true;
  n = 0;
  for (const b of SLABS) {
    const s = eOut(clamp((sk - b.k0) / .6)); if (s < .002) continue;
    _q.setFromAxisAngle(UP, b.ry); _m4.compose(_v.set(b.x, b.y, b.z), _q, _s.set(b.sx, .022 * s, b.sz));
    slabMesh.setMatrixAt(n++, _m4);
  }
  slabMesh.count = n; if (n) slabMesh.instanceMatrix.needsUpdate = true;
}

// ===========================================================================================================
// LES AILES : liseré de neige (enfant de chaque aile), ampoules (halos qui tournent), poudre à la rafale
const SEGS = [];                                          // repère d'aile : {x, y, z, sx, sy, sz, tg}
const SAILSNOW = [];                                      // InstancedMesh par aile
function defSegs() {
  const I = SH.sailInfo || {};
  const sparX = I.sparX ?? SAIL.w, sparZ = (I.sparZ ?? .025) + .016, stockZ = (I.stockZ ?? SAIL.stock / 2) + .014;
  const foot = I.foot ?? SAIL.r0, tip = I.tip ?? SAIL.r1;
  const cv = Array.isArray(I.canvas) ? I.canvas : [.055, .59, .57, 2.99], cz = (I.canvasZ ?? -.032) + .012;
  const seg = (x, y, z, sx, sy, sz) => SEGS.push({ x, y, z, sx, sy, sz });
  const n1 = 7;                                           // longeron extérieur
  for (let i = 0; i < n1; i++) { const a = lerp(foot, tip, i / n1), b = lerp(foot, tip, (i + 1) / n1); seg(sparX, (a + b) / 2, sparZ, .052, b - a - .02, .03); }
  seg((sparX + .02 - .16) / 2, tip, sparZ - .004, sparX + .16 - .02, .05, .03);   // barreau du bout
  const n2 = 6;                                           // vergue
  for (let i = 0; i < n2; i++) { const a = lerp(.62, tip - .05, i / n2), b = lerp(.62, tip - .05, (i + 1) / n2); seg(0, (a + b) / 2, stockZ, .06, b - a - .025, .028); }
  const n3 = 6;                                           // bord de toile le long du longeron (neige prise dans les cases)
  for (let i = 0; i < n3; i++) { const a = lerp(cv[2] + .05, cv[3] - .05, i / n3), b = lerp(cv[2] + .05, cv[3] - .05, (i + 1) / n3); seg(cv[1] - .05, (a + b) / 2, cz, .07, b - a - .03, .02); }
  for (const s of SEGS) s.tg = TT.gust + .03 + .38 * (1 - s.y / tip) + .14 * hr(s.x * 9.1, s.y * 3.7, 1.3);
}
function linkSailSnow() {
  const arms = SH.sailArms; if (!Array.isArray(arms) || !arms.length) return;
  defSegs();
  const g = jit(new THREE.BoxGeometry(1, 1, 1, 1, 3, 1), .06, .3);
  arms.forEach((arm, k) => {
    if (!arm || !arm.isObject3D) return;
    const im = new THREE.InstancedMesh(g, MAT.sail, SEGS.length); im.count = 0; im.frustumCulled = false;
    im.castShadow = false; im.receiveShadow = false; im.visible = false; arm.add(im); SAILSNOW.push({ im, k });
  });
}
let sailSnowState = "";
function updSailSnow(t) {
  if (!SAILSNOW.length) return;
  const sk = snowK(t), gone = t > TT.gust + .75;
  const st = t < TT.t0 ? "pre" : gone ? "gone" : sk >= 1 && t < TT.gust ? "full" : "";
  if (st && st === sailSnowState) return;
  sailSnowState = st;
  for (const S of SAILSNOW) {
    if (st === "pre" || st === "gone") { S.im.visible = false; S.im.count = 0; continue; }
    let n = 0;
    SEGS.forEach((s, j) => {
      const k0 = .15 + .35 * hr(j, S.k, 7.7), g = eOut(clamp((sk - k0) / .45));
      const q = 1 - sm(s.tg, s.tg + .16, t);
      const e = g * q; if (e < .01) return;
      _m4.makeScale(s.sx * (.4 + .6 * e), s.sy * (.55 + .45 * e), s.sz * e).setPosition(s.x, s.y, s.z);
      S.im.setMatrixAt(n++, _m4);
    });
    S.im.count = n; S.im.visible = n > 0; if (n) S.im.instanceMatrix.needsUpdate = true;
  }
}
// ampoules des ailes : positions dans le repère du groupe des ailes (avant sa rotation) ; monde = HUB + Rz(sailAngle) · p
const SBULB = [];                                         // {i (rang), x, y, z, ph}
let SAILM = [], FENCEM = [], PANES = [], LANTM = [];
const FALLBACK = { panes: [], bulbs: [] };
function collectSailBulbs() {
  const arms = SH.sailArms; if (!Array.isArray(arms)) return;
  const set = new Map(); SAILM.forEach((m, i) => set.set(m, i));
  arms.forEach((arm, k) => {
    if (!arm || !arm.isObject3D) return;
    arm.updateWorldMatrix(true, true);
    const inv = _m4b.copy(arm.matrixWorld).invert().clone();
    const ca = Math.cos(sailDir(k) - 90 * DEG), sa = Math.sin(sailDir(k) - 90 * DEG);
    arm.traverse(o => {
      if (!o.isMesh) return;
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      const i = ms.map(m => set.get(m)).find(x => x !== undefined); if (i === undefined) return;
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      const c0 = o.geometry.boundingSphere ? o.geometry.boundingSphere.center : V(0, 0, 0);
      const push = Mw => {
        const p = c0.clone().applyMatrix4(Mw).applyMatrix4(inv);   // repère de l'aile
        SBULB.push({ i, x: p.x * ca - p.y * sa, y: p.x * sa + p.y * ca, z: p.z, ph: R(0, TAU), k });
      };
      if (o.isInstancedMesh) { for (let j = 0; j < o.count; j++) { o.getMatrixAt(j, _m4); push(_m4.clone().premultiply(o.matrixWorld)); } }
      else push(o.matrixWorld);
    });
  });
}
function fallbackSailBulbs() {                           // m4 absent : ampoules de secours (vergue + longeron), 8 rangs
  const arms = SH.sailArms; if (!Array.isArray(arms) || !arms.length) return;
  const geo = new THREE.IcosahedronGeometry(.045, 1), N = 8;
  SAILM = Array.from({ length: N }, () => M(COL.bulb, { emissive: COL.bulb, emissiveIntensity: 0, roughness: .4 }));
  const I = SH.sailInfo || {}, sparX = I.sparX ?? SAIL.w, tip = I.tip ?? SAIL.r1;
  arms.forEach(arm => {
    for (let i = 0; i < N; i++) {
      const y = lerp(.72, tip - .08, i / (N - 1));
      for (const x of [-.075, sparX + .045]) { const b = part(geo, SAILM[i], x, y, .07, arm); FALLBACK.bulbs.push(b); }
    }
  });
}
function archShape(w, h) {
  const s = new THREE.Shape(), r = w / 2;
  s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h - r); s.absarc(0, h - r, r, 0, Math.PI, false); s.lineTo(-r, 0);
  return s;
}
function fallbackPanes() {                               // m2 absent : vitres de secours devant les ouvertures sombres
  PANES = WINDOWS.map(w => {
    const mat = M(COL.glass, { emissive: 0xffb35c, emissiveIntensity: 0, roughness: .3 });
    const g = new THREE.ShapeGeometry(archShape(WIN.w * .86, WIN.h * .9), 8); g.translate(0, -WIN.h * .45, 0);
    const m = new THREE.Mesh(g, mat); m.castShadow = false;
    const th = w.th * DEG, p = towerPoint(th, w.y, .095); m.position.copy(p); m.lookAt(p.clone().add(towerNormal(th)));
    scene.add(m); FALLBACK.panes.push(m); return mat;
  });
}
// poudre de la rafale : émise le long des segments du liseré, à l'instant où chaque segment s'envole
const PW = [];
function buildPowder() {
  if (!SAILSNOW.length) return;
  const I = SH.sailInfo || {}; void I;
  for (const S of SAILSNOW) SEGS.forEach((s, j) => {
    const np = s.sy > .2 ? 13 : 7;
    for (let q = 0; q < np; q++) {
      const glint = q % 3 === 1;
      PW.push({
        k: S.k, te: s.tg + R(0, .14), lx: s.x + R(-.5, .5) * s.sx, ly: s.y + R(-.5, .5) * s.sy, lz: s.z + .02,
        sp: R(.65, 1.1), dx: R(-.45, .45), dy: R(-.3, .5), dz: R(-.1, .45),
        life: glint ? R(.6, 1.3) : R(1.1, 2.1), s0: glint ? R(.07, .12) : R(.018, .03), s1: glint ? 0 : R(.05, .09),
        warm: R(.15, .85), glint, ph: R(0, TAU),
      });
    }
  });
}
// rafale : un peu de neige soufflée aussi depuis l'égout et le flanc avant du chapeau (panache qui file vers la droite)
const CW = [];
function buildCapDrift() {
  for (let j = 0; j < 110; j++) {
    const th = R(-75, 75) * DEG, s = Math.pow(R(0, 1), 1.6) * .45, te = TT.gust + .05 + Math.pow(R(0, 1), 1.3) * .9;
    const n = capNormal(th);
    CW.push({ te, th, s, nx: n.x, ny: n.y, nz: n.z, up: R(.25, .8), out: R(.2, .7), life: R(1.1, 2.2), s0: R(.03, .05), s1: R(.1, .2), glint: j % 5 === 2, ph: R(0, TAU), warm: R(0, .45) });
  }
}
const WIND = V(2.3, -.32, .55), KDRAG = 1.7;
const COLD = C(0xe4efff), GOLD = C(COL.bulb);
let CAPOFF = .035;
function updPowder(t) {
  bbReset(POW); bbReset(GLINT);
  if (t >= TT.gust && t < TT.gust + 3.4) {
    for (const p of CW) {
      const a = t - p.te; if (a < 0 || a > p.life) continue;
      const r = (MILL.capR + CAPOFF * 1.3) * (1 - p.s), x0 = mx(r, p.th) + p.nx * .02, y0 = lerp(MILL.capY0, MILL.capY1, p.s) + .03, z0 = mz(r, p.th) + p.nz * .02;
      const E = (1 - Math.exp(-KDRAG * a)) / KDRAG;
      const x = x0 + p.nx * p.out * E + WIND.x * 1.1 * (a - E), y = y0 + p.up * E + (WIND.y + .1) * (a - E) + .06 * Math.sin(2.7 * a + p.ph), z = z0 + p.nz * p.out * E + WIND.z * (a - E);
      const k = a / p.life;
      _c.copy(COLD).lerp(GOLD, p.warm);
      if (p.glint) { _c.multiplyScalar(1.3 * (.55 + .45 * Math.sin(23 * a + p.ph))); bbPush(GLINT, x, y, z, .09 * Math.pow(Math.sin(Math.PI * Math.min(1, k * 1.1)), .7), 1 - k * k, _c, p.ph + 2 * a); }
      else { _c.multiplyScalar(.6); bbPush(POW, x, y, z, lerp(p.s0, p.s1, eOut(k)), .7 * Math.min(1, a / .08) * Math.pow(1 - k, 1.4), _c); }
    }
    for (const p of PW) {
      const a = t - p.te; if (a < 0 || a > p.life) continue;
      const ang = sailAngle(p.te) + sailDir(p.k) - 90 * DEG, ca = Math.cos(ang), sa = Math.sin(ang);
      const rx = p.lx * ca - p.ly * sa, ry = p.lx * sa + p.ly * ca;
      const w = sailSpeed(p.te) * p.sp;
      const vx = -w * ry + p.dx, vy = w * rx + p.dy, vz = p.dz;
      const E = (1 - Math.exp(-KDRAG * a)) / KDRAG;
      const x = HUB.x + rx + vx * E + WIND.x * (a - E), y = HUB.y + ry + vy * E + WIND.y * (a - E) + .08 * Math.sin(3.1 * a + p.ph);
      const z = HUB.z + p.lz + vz * E + WIND.z * (a - E);
      const k = a / p.life;
      _c.copy(COLD).lerp(GOLD, p.warm);
      if (p.glint) {
        const tw = .55 + .45 * Math.sin(27 * a + p.ph);
        _c.multiplyScalar(1.6 * tw);
        bbPush(GLINT, x, y, z, p.s0 * Math.pow(Math.sin(Math.PI * Math.min(1, k * 1.1)), .7), 1 - k * k, _c, p.ph + 2 * a);
      } else {
        _c.multiplyScalar(.85);
        bbPush(POW, x, y, z, lerp(p.s0, p.s1, eOut(k)), .8 * Math.min(1, a / .06) * Math.pow(1 - k, 1.5), _c);
      }
    }
  }
  bbDone(POW); bbDone(GLINT);
}

// ===========================================================================================================
// LUMIÈRES : 4 PointLight + émissifs partagés (m2, m4) + halos
let Lwin = null, Llant = null, Lgar = null, Lhub = null;
const flick = (t, i = 0) => 1 + .04 * Math.sin(7.3 * t + i) + .03 * Math.sin(12.9 * t + 2 * i) + .02 * Math.sin(19.7 * t + 1 + i);
const candle = t => 1 + .07 * Math.sin(9.1 * t) + .05 * Math.sin(15.7 * t + 1.3) + .04 * Math.sin(23.3 * t + .4);
function winK(t, i) {                                     // allumage d'une fenêtre : petit hoquet puis pleine lumière
  const t0 = TT.win[i]; if (t < t0) return 0;
  const a = t - t0;
  if (a < .05) return .75; if (a < .1) return .18;
  return Math.min(1, (a - .1) / .08) + .3 * Math.exp(-(a - .1) * 5);
}
const lantK = t => sm(TT.lant, TT.lant + .22, t);
const fenceT = (j, n) => lerp(TT.fence0, TT.fence1, n > 1 ? j / (n - 1) : 0);
const fenceK = (t, j, n) => sm(fenceT(j, n), fenceT(j, n) + .07, t);
const sailT = i => TT.sail0 + TT.sailDt * i;
const sailK = (t, i) => sm(sailT(i), sailT(i) + .06, t);
const sailEnd = () => sailT(Math.max(0, SAILM.length - 1)) + .3;
function sailWave(t, i, n) {                              // après le chenillard : vague douce du moyeu vers les bouts
  const t1 = sailEnd(); if (t < t1) return 1;
  return lerp(1, .74 + .26 * Math.sin(TAU * (.62 * (t - t1) - i / Math.max(1, n)) + Math.PI / 2), sm(t1, t1 + .9, t));
}
function buildLights() {
  Lwin = pointLight(scene, 0xffb468, .2, 1.5, 2.3, 7);
  Llant = pointLight(scene, 0xffa04a, LANTERN.x + .05, LANTERN.y - .02, LANTERN.z + .28, 5);
  Lgar = pointLight(scene, 0xffbe70, TABLE.x - .15, 1.15, TABLE.z + .55, 5);
  Lhub = pointLight(scene, 0xffc880, HUB.x, HUB.y - .3, HUB.z + 2.1, 8);
  for (const L of [Lwin, Llant, Lgar, Lhub]) { L.castShadow = false; L.intensity = 0; }
}
const BASECOL = new Map();
function captureMats() {
  PANES = matsOf(SH.paneMats); LANTM = matsOf(SH.lanternMat); FENCEM = matsOf(SH.fenceBulbMats); SAILM = matsOf(SH.sailBulbMats);
  if (!PANES.length) fallbackPanes();
  if (!SAILM.length) fallbackSailBulbs();
  const fix = (m, hex) => { if (m.emissive && m.emissive.getHex() === 0) m.emissive.set(hex); BASECOL.set(m, m.emissive ? m.emissive.clone() : null); };
  PANES.forEach(m => fix(m, 0xffb35c)); LANTM.forEach(m => fix(m, COL.amber));
  FENCEM.forEach(m => fix(m, COL.bulb)); SAILM.forEach(m => fix(m, COL.bulb));
}
function setMatsOff() { for (const m of [...PANES, ...LANTM, ...FENCEM, ...SAILM]) m.emissiveIntensity = 0; }
function updLights(t) {
  if (t < TT.on) { for (const L of [Lwin, Llant, Lgar, Lhub]) L.intensity = 0; setMatsOff(); for (const w of WARM) w.k = 0; return; }
  const wk = [0, 1, 2, 3].map(i => winK(t, i));
  PANES.forEach((m, j) => { const i = Math.min(3, j); m.emissiveIntensity = 1.12 * wk[i] * flick(t, i) + .6 * bump(TT.win[i] + .1, TT.win[i] + .45, t); });
  Lwin.intensity = 1.7 * (wk[0] + wk[1] + wk[2] + wk[3]) / 4 * flick(t, 7);
  const lk = lantK(t), cd = candle(t);
  LANTM.forEach(m => { m.emissiveIntensity = 1.5 * lk * cd + 1.2 * bump(TT.lant, TT.lant + .32, t); });
  Llant.intensity = 1.25 * lk * cd;
  const nf = FENCEM.length;
  let fa = 0;
  FENCEM.forEach((m, j) => {
    const k = fenceK(t, j, nf), t1 = fenceT(j, nf); fa += k;
    const tw = t > TT.fence1 + .3 ? lerp(1, .84 + .16 * Math.sin(TAU * (.45 * (t - TT.fence1) - 2 * j / Math.max(1, nf))), sm(TT.fence1 + .3, TT.fence1 + 1.1, t)) : 1;
    m.emissiveIntensity = 1.8 * k * tw + 1.3 * bump(t1, t1 + .2, t);
  });
  const fk = nf ? fa / nf : sm(TT.fence0, TT.fence1, t);
  Lgar.intensity = 1.5 * fk * (1 + .03 * Math.sin(4.7 * t));
  const ns = SAILM.length;
  let sa = 0;
  SAILM.forEach((m, i) => {
    const k = sailK(t, i); sa += k;
    m.emissiveIntensity = 2.4 * k * sailWave(t, i, ns) + 2.2 * bump(sailT(i), sailT(i) + .28, t);
  });
  const sk = ns ? sa / ns : 0;
  Lhub.intensity = 1.9 * sk * (1 + .04 * Math.sin(3.1 * t));
  for (const w of WARM) w.k = w.f(t);
}
// halos (billboards additifs) : sources fixes + ampoules des ailes (positions recalculées à partir de sailAngle(t))
const HSRC = [];                                          // {p, s, col, k(t)}
let FENCEP = [];
const BULBC = C(COL.bulb), WARMC = C(0xffb15c);
function updHalos(t) {
  bbReset(HALO);
  if (t >= TT.on) {
    for (const h of HSRC) { const k = h.k(t); if (k < .01) continue; _c.copy(h.col).multiplyScalar(k); bbPush(HALO, h.p.x, h.p.y, h.p.z, h.s, 1, _c); }
    if (SBULB.length && t >= TT.sail0) {
      const a = sailAngle(t), ca = Math.cos(a), sa = Math.sin(a), ns = SAILM.length;
      for (const b of SBULB) {
        const k = sailK(t, b.i); if (k < .01) continue;
        const tw = (.84 + .16 * Math.sin(5.3 * t + b.ph)) * sailWave(t, b.i, ns) + .9 * bump(sailT(b.i), sailT(b.i) + .28, t);
        _c.copy(BULBC).multiplyScalar(.42 * k * tw);
        bbPush(HALO, HUB.x + b.x * ca - b.y * sa, HUB.y + b.x * sa + b.y * ca, HUB.z + b.z + .02, .34, 1, _c);
      }
      const hk = sm(TT.sail0, sailEnd(), t);
      if (hk > .01) { _c.copy(WARMC).multiplyScalar(.1 * hk); bbPush(HALO, HUB.x, HUB.y, HUB.z + .2, 3.6, 1, _c); }
    }
  }
  bbDone(HALO);
}

// ===========================================================================================================
// LECTURE DES POSES (une fois, à la première image t ≥ 45, sur la pose anim() de t = 50)
let LATE = false;
function lateLink() {
  LATE = true;
  setSeed(6606);
  safe(() => updItems(50), "updItems");
  scene.updateMatrixWorld(true);
  EXCL_MATS = new Set([SH.lawnMat, SH.tuftMat, SH.towerMat, SH.plinthMat, SH.jointMat, SH.recessMat, SH.renderMat, SH.capMat,
    ...PANES, ...LANTM, ...FENCEM, ...SAILM].filter(Boolean));
  EXCL_ROOTS = [ROOT, SH.sailRoot, SH.mugs, SH.capShingles].filter(o => o && o.isObject3D);
  for (const p of SH.pines || []) if (p && p.isObject3D) EXCL_ROOTS.push(p);
  safe(() => setCapOff(measureCapOff()), "chapeau");
  // ampoules de la clôture (positions fixes) et lanterne
  safe(() => {
    const set = new Map(); FENCEM.forEach((m, i) => set.set(m, i));
    const lset = new Set(LANTM), lp = [];
    scene.traverse(o => {
      if (!o.isMesh || isUnder(o, ROOT)) return;
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      const c0 = o.geometry.boundingSphere ? o.geometry.boundingSphere.center : V(0, 0, 0);
      const i = ms.map(m => set.get(m)).find(x => x !== undefined);
      if (i !== undefined) {
        if (o.isInstancedMesh) { for (let j = 0; j < o.count; j++) { o.getMatrixAt(j, _m4); FENCEP.push({ p: c0.clone().applyMatrix4(_m4).applyMatrix4(o.matrixWorld), i }); } }
        else FENCEP.push({ p: c0.clone().applyMatrix4(o.matrixWorld), i });
      }
      if (ms.some(m => lset.has(m))) lp.push(c0.clone().applyMatrix4(o.matrixWorld));
    });
    const nf = FENCEM.length;
    FENCEP.forEach(({ p, i }, q) => HSRC.push({ p, s: .3, col: BULBC.clone().multiplyScalar(.38), k: t => fenceK(t, i, nf) * (.85 + .15 * Math.sin(4.1 * t + q * 1.7)) }));
    const LP = lp.length ? lp.reduce((a, p) => a.add(p), V(0, 0, 0)).multiplyScalar(1 / lp.length) : V(LANTERN.x, LANTERN.y + .1, LANTERN.z);
    if (lp.length) Llant.position.set(LP.x + .04, LP.y - .05, LP.z + .26);
    HSRC.push({ p: LP.clone().add(V(0, 0, .06)), s: .85, col: C(COL.amber).multiplyScalar(.5), k: t => lantK(t) * candle(t) });
    WARM.push({ x: LP.x, y: LP.y, z: LP.z, r2: .8, f: t => .9 * lantK(t), k: 0 });
  }, "lanterne / clôture");
  // amas de neige : clôture, banc, bûches, lanterne, table
  safe(() => {
    const mugs = [];
    const mg = SH.mugs;
    if (mg && mg.isObject3D) {
      const kids = mg.children.length >= 2 ? mg.children : [mg];
      for (const k of kids) { const b = new THREE.Box3().setFromObject(k); if (b.isEmpty()) continue; const c = b.getCenter(V(0, 0, 0)); mugs.push({ x: c.x, z: c.z, r: Math.max(.09, .5 * Math.max(b.max.x - b.min.x, b.max.z - b.min.z) + .05) }); }
    }
    if (!mugs.length) mugs.push({ x: TABLE.x - .14, z: TABLE.z + .08, r: .11 }, { x: TABLE.x + .16, z: TABLE.z - .06, r: .11 });
    blobTable(mugs);
    blobFence();
    blobRect(BENCH.x, BENCH.z, .64, .28, .25, 1.3, .06, .04, .12, -(BENCH.ry || 0));
    blobRect(WOOD.x, WOOD.z, .55, .45, .15, 1.4, .07, .045, .05);
    blobRect(LANTERN.x, LANTERN.z, .14, .14, LANTERN.y - .25, LANTERN.y + .8, .035, .032, .2);
  }, "amas");
  safe(linkSlabs, "allée");
  growState = ""; sailSnowState = "";
}

// ===========================================================================================================
export function build() {
  setSeed(6505);
  scene.add(ROOT); ROOT.name = "m5_nuit"; ROOT.visible = false;
  buildMats();
  HTEX = haloTex();
  HALO = billboards(260, HTEX, true, 4); POW = billboards(900, softTex(), true, 3.5); GLINT = billboards(420, glintTex(), true, 4.5);
  buildFlakes(); buildCapShell(); buildPlinthRing(); buildSills(); buildRockCaps(); buildBlobMesh();
  buildLights(); buildCapDrift();
  // halos fixes : fenêtres (ordre de WINDOWS)
  WINDOWS.forEach((w, i) => {
    const p = towerPoint(w.th * DEG, w.y + .02, .16);
    HSRC.push({ p, s: 1.05, col: WARMC.clone().multiplyScalar(.26), k: t => winK(t, i) * flick(t, i) });
    WARM.push({ x: p.x, y: p.y, z: p.z, r2: .5, f: t => .7 * Math.min(1, winK(t, i)), k: 0 });
  });
  WARM.push({ x: HUB.x, y: HUB.y, z: HUB.z + .2, r2: 4.5, f: t => .55 * sm(TT.sail0, TT.sail0 + 1.2, t), k: 0 });
  WARM.push({ x: TABLE.x, y: 1.0, z: TABLE.z + .3, r2: 1.6, f: t => .45 * sm(TT.fence0, TT.fence1, t), k: 0 });
  // ---- sons (instants fixes de ce module)
  const nS = matsOf(SH.sailBulbMats).length || 8;
  ev(TT.neige, "neige", { d: +(DUR - TT.neige).toFixed(2) });
  [47.3, 48.1, 48.8].forEach((t, i) => ev(t, "neige_pose", { v: +(.35 + .1 * i).toFixed(2) }));
  ev(TT.on, "interrupteur");
  ev(TT.on + .05, "bourdon", { d: +(DUR - TT.on - .05).toFixed(2), v: .5 });
  const SC = [523.25, 587.33, 659.25, 783.99, 880];        // do majeur pentatonique, tirée au hasard
  let last = -1;
  const pick = () => { let i = Math.floor(R(0, SC.length)); if (i === last) i = (i + 1 + Math.floor(R(0, SC.length - 1))) % SC.length; last = i; return SC[i]; };
  TT.win.forEach(t => ev(t, "fenetre_allume", { f: pick() }));
  ev(TT.lant, "lanterne_allume");
  ev(TT.fence0, "guirlande_allume", { d: +(TT.fence1 - TT.fence0 + .15).toFixed(2) });
  ev(TT.sail0, "ailes_allume", { d: +(TT.sailDt * (nS - 1) + .45).toFixed(2) });
  [0, 2, 4, 6].filter(i => i < nS).forEach(i => ev(sailT(i), "ampoule", { f: pick() * 2, v: .45 }));
  ev(TT.gust, "rafale", { d: TT.gustD });
  ev(TT.gust + .08, "poudre", { d: 1.3 });
}
export function link() {
  scene.updateMatrixWorld(true);
  safe(captureMats, "matériaux");
  safe(linkSills, "appuis");
  safe(buildPineCaps, "sapins");
  safe(linkSailSnow, "liseré des ailes");
  safe(collectSailBulbs, "ampoules des ailes");
  safe(buildPowder, "poudre");
  setMatsOff();
}
function resetPre(t) {                                    // avant la fenêtre : rien de m5, émissifs à 0
  ROOT.visible = false;
  for (const L of [Lwin, Llant, Lgar, Lhub]) if (L) L.intensity = 0;
  setMatsOff();
  SNOWU.cov.value = 0; SNOWU.cap.value = 0;
  if (growState !== "zero") { for (const g of GROW) g.m.visible = false; growState = "zero"; }
  if (sailSnowState !== "pre") { for (const S of SAILSNOW) { S.im.visible = false; S.im.count = 0; } sailSnowState = "pre"; }
  for (const b of FALLBACK.bulbs) b.visible = t >= 43;
  for (const m of FALLBACK.panes) m.visible = t >= 19.7;
}
export function update(t) {
  if (t < TT.t0 - .02) { resetPre(t); return; }
  if (!LATE) lateLink();
  ROOT.visible = true;
  for (const b of FALLBACK.bulbs) b.visible = true;
  for (const m of FALLBACK.panes) m.visible = true;
  const night = nightK(t);
  MAT.snow.emissiveIntensity = .2 * night; MAT.cov.emissiveIntensity = .2 * night; MAT.cap.emissiveIntensity = .2 * night;
  MAT.sail.emissiveIntensity = .3 * night;
  updGrow(t);
  updSailSnow(t);
  updLights(t);
  updFlakes(t);
  updHalos(t);
  updPowder(t);
}
