// Briques communes des épisodes « Les Chantiers de Roger » : rendu, outils, animations, ciel, île, caméra.
// Un épisode importe ce module, construit sa scène, puis définit window.renderAt(t).
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
export { THREE };

export const W = 1080, H = 1920;

// ---------------------------------------------------------------- outils
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const sm = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const lin = (a, b, x) => clamp((x - a) / (b - a));
export const eOut = k => 1 - (1 - k) ** 3;
export const eIn = k => k * k * k;
export const eInOut = k => (k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
export const backOut = k => { const c = 1.7; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; };
export const bounce = k => { const n = 7.5625, d = 2.75;
  if (k < 1 / d) return n * k * k; if (k < 2 / d) return n * (k -= 1.5 / d) * k + .75;
  if (k < 2.5 / d) return n * (k -= 2.25 / d) * k + .9375; return n * (k -= 2.625 / d) * k + .984375; };
let seed = 7;
export const setSeed = s => { seed = s; };
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const R = (a, b) => a + (b - a) * rnd();
export const hr = (i, j = 0, k = 0) => { const s = Math.sin(i * 12.9898 + j * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); };
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const C = h => new THREE.Color(h);
export function colAt(keys, t) {           // [[t, 0xrrggbb], ...] -> Color
  if (t <= keys[0][0]) return C(keys[0][1]);
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) {
    const [t0, c0] = keys[i - 1], [t1, c1] = keys[i];
    return C(c0).lerp(C(c1), sm(t0, t1, t));
  }
  return C(keys[keys.length - 1][1]);
}
export function numAt(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) {
    const [t0, a] = keys[i - 1], [t1, b] = keys[i]; return lerp(a, b, sm(t0, t1, t));
  }
  return keys[keys.length - 1][1];
}

// bruitages : liste (t, s) lue par render.mjs puis sfx.py ; META décrit les ambiances de l'épisode
export const EVENTS = []; window.EVENTS = EVENTS;
export const META = {}; window.META = META;
export const ev = (t, s, o = {}) => EVENTS.push({ t: +t.toFixed(3), s, ...o });

// ---------------------------------------------------------------- rendu
export const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.localClippingEnabled = true;
document.body.prepend(renderer.domElement);
export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(34, W / H, 0.1, 600);
const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });
export const composer = new EffectComposer(renderer, rt);
composer.setPixelRatio(1); composer.setSize(W, H);
composer.addPass(new RenderPass(scene, camera));
export const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.3, 0.5, 0.9);
composer.addPass(bloom);
composer.addPass(new OutputPass());

// ---------------------------------------------------------------- matériaux et formes
export const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: .9, metalness: 0, ...o });
export function mk(geo, mat, x = 0, y = 0, z = 0, parent = scene) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  parent.add(m); return m;
}
export const box = (w, h, d, mat, x, y, z, p) => mk(new THREE.BoxGeometry(w, h, d), mat, x, y, z, p);
export const cyl = (r1, r2, h, n, mat, x, y, z, p) => mk(new THREE.CylinderGeometry(r1, r2, h, n), mat, x, y, z, p);
export const group = (x = 0, y = 0, z = 0, parent = scene) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
export function jit(geo, amt, ky = 1) {     // bosses déterministes (mêmes sommets = même décalage : pas de fentes)
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const a = (hr(x * 3.1, y * 5.7, z * 2.3) - .5) * 2 * amt, b = (hr(z * 4.3, x * 1.9, y * 6.1) - .5) * 2 * amt * ky, c = (hr(y * 2.9, z * 3.3, x * 4.7) - .5) * 2 * amt;
    p.setXYZ(i, x + a, y + b, z + c);
  }
  geo.computeVertexNormals(); return geo;
}
export function baseAt0(geo, h) { geo.translate(0, h / 2, 0); return geo; }   // pivot en bas
export const dummy = new THREE.Object3D();
export function instanced(geo, mat, n, shadow = false) {
  const m = new THREE.InstancedMesh(geo, mat, n); m.count = 0; m.castShadow = shadow; m.frustumCulled = false; scene.add(m); return m;
}

// ---------------------------------------------------------------- objets animés
// apparition : drop (tombe et rebondit), pop (grossit), slide (glisse depuis un décalage), grow (pousse en hauteur), swing (pivote)
// disparition : out (rétrécit en s'envolant) ou fonction leave(o, p, dt)
export const ITEMS = [];
export function anim(obj, o) {
  const it = { obj, base: obj.position.clone(), rot: obj.rotation.clone(), scl: obj.scale.clone(), ...o };
  ITEMS.push(it);
  if (it.in != null && it.sIn) ev(it.in + (it.kind === "drop" ? (it.d ?? .45) * .36 : it.kind === "slide" ? (it.d ?? .3) * .8 : 0), it.sIn, it.so || {});
  if (it.out != null && it.sOut) ev(it.out, it.sOut, it.so || {});
  return it;
}
export function updItems(t) {
  for (const it of ITEMS) {
    const o = it.obj;
    o.position.copy(it.base); o.rotation.copy(it.rot); o.scale.copy(it.scl);
    let vis = true;
    if (it.in != null) {
      const d = it.d ?? (it.kind === "drop" ? .45 : .3);
      const p = clamp((t - it.in) / d);
      if (t < it.in) vis = false;
      else if (it.kind === "drop") o.position.y += (1 - bounce(p)) * (it.h ?? 3.5);
      else if (it.kind === "pop") o.scale.multiplyScalar(Math.max(.001, backOut(p)));
      else if (it.kind === "grow") o.scale.y *= Math.max(.001, eOut(p));
      else if (it.kind === "slide") o.position.addScaledVector(it.from, 1 - eOut(p));
      else if (it.kind === "swing") o.rotation.y += (1 - eOut(p)) * it.ang;
      else if (it.kind === "custom") it.enter(o, p, t - it.in);
    }
    if (it.out != null && t >= it.out) {
      const p = clamp((t - it.out) / (it.od ?? .45));
      if (it.leave) it.leave(o, p, t - it.out);
      else { o.scale.multiplyScalar(Math.max(.001, 1 - eIn(p))); o.position.y += eOut(p) * 1.2; }
      if (p >= 1 && !it.keep) vis = false;
    }
    o.visible = vis;
  }
}

// ---------------------------------------------------------------- ciel, lumières, nuages
export const skyU = { top: { value: C(0x8fa3b5) }, bot: { value: C(0xd2dadc) }, glow: { value: C(0x000000) } };
export const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, uniforms: skyU,
  vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
  fragmentShader: "uniform vec3 top; uniform vec3 bot; uniform vec3 glow; varying vec3 vP; void main(){ float h = smoothstep(-.25, .65, vP.y); vec3 c = mix(bot, top, h); c += glow * pow(max(0., 1. - abs(vP.y + .05) * 3.), 2.); gl_FragColor = vec4(c, 1.); }",
}));
scene.add(sky);
export const hemi = new THREE.HemisphereLight(0xdfe8ee, 0x5a4a3a, 1.1); scene.add(hemi);
export const sun = new THREE.DirectionalLight(0xffffff, 2.5);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 70 });
sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; sun.shadow.radius = 3;
scene.add(sun, sun.target);

export const cloudMat = M(0xffffff, { roughness: 1 });
export const clouds = [];
export function makeClouds(n = 8) {
  for (let i = 0; i < n; i++) {
    const g = new THREE.Group(); const k0 = 3 + (i % 3);
    for (let k = 0; k < k0; k++) {
      const s = R(.9, 1.6); const m = mk(jit(new THREE.IcosahedronGeometry(s, 0), .12), cloudMat, k * 1.1 - k0 * .5, R(-.2, .3), R(-.4, .4), g);
      m.castShadow = false; m.scale.y = .7;
    }
    const a = i / n * Math.PI * 2 + R(-.3, .3), r = R(34, 48);
    g.scale.setScalar(R(2.2, 3.2));
    g.userData = { a, r, y: R(-4, 12), sp: R(.006, .012) };
    scene.add(g); clouds.push(g);
  }
}
export function updClouds(t) { clouds.forEach(g => { const u = g.userData, a = u.a + t * u.sp; g.position.set(Math.cos(a) * u.r, u.y, Math.sin(a) * u.r); }); }

// ---------------------------------------------------------------- île flottante
export function island(r = 5.6, cols = { top: 0x8a8a55, soil: 0x6b4a2e, rock: 0x7b7268, pebble: 0x8d857a }) {
  const topMat = M(cols.top);
  mk(jit(new THREE.CylinderGeometry(r, r * .985, .4, 16, 1), .05, .4), topMat, 0, -.2, 0);
  mk(jit(new THREE.CylinderGeometry(r * .985, r * .9, 1.1, 16, 2), .14), M(cols.soil), 0, -.95, 0);
  const rock = mk(jit(new THREE.CylinderGeometry(r * .9, .7, 3.8, 16, 4), .38), M(cols.rock), 0, -3.4, 0);
  for (let i = 0; i < 7; i++) {
    const a = R(0, Math.PI * 2), rr = r * R(.9, .97);
    mk(jit(new THREE.IcosahedronGeometry(R(.15, .32), 0), .05), M(cols.pebble), Math.cos(a) * rr, .05, Math.sin(a) * rr);
  }
  return { topMat, rock };
}
export function pine(x, z, s, parent = scene, green = 0x2f5e3a) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  cyl(.12 * s, .16 * s, .7 * s, 6, M(0x6a4a32), 0, .35 * s, 0, g);
  const gm = M(new THREE.Color(green).offsetHSL(R(-.02, .02), 0, R(-.04, .04)));
  const cones = [[1.05, 1.3, .9], [.82, 1.1, 1.65], [.55, .95, 2.35]].map(([r, h, y]) => mk(jit(new THREE.ConeGeometry(r * s, h * s, 7), .04 * s), gm, 0, y * s, 0, g));
  g.rotation.y = R(0, 6);
  g.userData.mat = gm; g.userData.cones = cones;
  return g;
}

// ---------------------------------------------------------------- caméra : plans successifs
// { t0, t1, a: [pos, cible], b: [pos, cible] } (interpolé) ou { t0, t1, f: t => [pos, cible] }
export function camAt(SHOTS, t) {
  const s = SHOTS.find(s => t >= s.t0 && t < s.t1) || SHOTS[SHOTS.length - 1];
  let pos, tgt;
  if (s.f) [pos, tgt] = s.f(t);
  else { const k = eInOut(clamp((t - s.t0) / (s.t1 - s.t0))); pos = s.a[0].clone().lerp(s.b[0], k); tgt = s.a[1].clone().lerp(s.b[1], k); }
  camera.position.copy(pos); camera.lookAt(tgt);
  if (s.fov) { camera.fov = s.fov; camera.updateProjectionMatrix(); } else if (camera.fov !== 34) { camera.fov = 34; camera.updateProjectionMatrix(); }
}
export function cutEvents(SHOTS) { for (const s of SHOTS.slice(1)) ev(s.t0, "coupe"); }

// ---------------------------------------------------------------- titre et compteur de jours
export function setTitle(l1, l2) {
  const el = document.getElementById("title");
  el.querySelector(".l1").textContent = l1; el.querySelector(".l2").textContent = l2;
}
const dn = document.getElementById("dn");
export function setDay(DAYS, t) { let d = DAYS[0][1]; for (const [tt, v] of DAYS) if (t >= tt) d = v; dn.textContent = d; }
