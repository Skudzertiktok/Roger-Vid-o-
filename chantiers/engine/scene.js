// Chantier en accéléré : un wagon abandonné devient un chalet en forêt (diorama 3D, rendu image par image).
// window.renderAt(t) dessine l'instant t ; window.EVENTS liste les bruitages (t, s) pour le mixage.
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

const W = 1080, H = 1920, DUR = 62.5;
window.DUR = DUR;

// ---------------------------------------------------------------- outils
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const sm = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const lin = (a, b, x) => clamp((x - a) / (b - a));
const eOut = k => 1 - (1 - k) ** 3;
const eIn = k => k * k * k;
const eInOut = k => (k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
const backOut = k => { const c = 1.7; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; };
const bounce = k => { const n = 7.5625, d = 2.75;
  if (k < 1 / d) return n * k * k; if (k < 2 / d) return n * (k -= 1.5 / d) * k + .75;
  if (k < 2.5 / d) return n * (k -= 2.25 / d) * k + .9375; return n * (k -= 2.625 / d) * k + .984375; };
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const R = (a, b) => a + (b - a) * rnd();
const hr = (i, j = 0, k = 0) => { const s = Math.sin(i * 12.9898 + j * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const C = h => new THREE.Color(h);
function colAt(keys, t) {           // [[t, 0xrrggbb], ...] -> Color
  if (t <= keys[0][0]) return C(keys[0][1]);
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) {
    const [t0, c0] = keys[i - 1], [t1, c1] = keys[i];
    return C(c0).lerp(C(c1), sm(t0, t1, t));
  }
  return C(keys[keys.length - 1][1]);
}
function numAt(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) {
    const [t0, a] = keys[i - 1], [t1, b] = keys[i]; return lerp(a, b, sm(t0, t1, t));
  }
  return keys[keys.length - 1][1];
}

const EVENTS = []; window.EVENTS = EVENTS;
const ev = (t, s, o = {}) => EVENTS.push({ t: +t.toFixed(3), s, ...o });

// ---------------------------------------------------------------- rendu
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.localClippingEnabled = true;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(34, W / H, 0.1, 600);
const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });
const composer = new EffectComposer(renderer, rt);
composer.setPixelRatio(1); composer.setSize(W, H);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.3, 0.5, 0.9);
composer.addPass(bloom);
composer.addPass(new OutputPass());

// ---------------------------------------------------------------- matériaux et formes
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: .9, metalness: 0, ...o });
function mk(geo, mat, x = 0, y = 0, z = 0, parent = scene) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  parent.add(m); return m;
}
const box = (w, h, d, mat, x, y, z, p) => mk(new THREE.BoxGeometry(w, h, d), mat, x, y, z, p);
const cyl = (r1, r2, h, n, mat, x, y, z, p) => mk(new THREE.CylinderGeometry(r1, r2, h, n), mat, x, y, z, p);
function jit(geo, amt, ky = 1) {     // bosses déterministes (mêmes sommets = même décalage : pas de fentes)
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const a = (hr(x * 3.1, y * 5.7, z * 2.3) - .5) * 2 * amt, b = (hr(z * 4.3, x * 1.9, y * 6.1) - .5) * 2 * amt * ky, c = (hr(y * 2.9, z * 3.3, x * 4.7) - .5) * 2 * amt;
    p.setXYZ(i, x + a, y + b, z + c);
  }
  geo.computeVertexNormals(); return geo;
}
function baseAt0(geo, h) { geo.translate(0, h / 2, 0); return geo; }   // pivot en bas

// ---------------------------------------------------------------- objets animés
// apparition : drop (tombe et rebondit), pop (grossit), slide (glisse depuis un décalage), grow (pousse en hauteur)
// disparition : out (rétrécit en s'envolant) ou fonction personnalisée
const ITEMS = [];
function anim(obj, o) {
  const it = { obj, base: obj.position.clone(), rot: obj.rotation.clone(), scl: obj.scale.clone(), ...o };
  ITEMS.push(it);
  if (it.in != null && it.sIn) ev(it.in + (it.kind === "drop" ? (it.d ?? .45) * .36 : it.kind === "slide" ? (it.d ?? .3) * .8 : 0), it.sIn, it.so || {});
  if (it.out != null && it.sOut) ev(it.out, it.sOut, it.so || {});
  return it;
}
function updItems(t) {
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
const skyU = { top: { value: C(0x8fa3b5) }, bot: { value: C(0xd2dadc) }, glow: { value: C(0x000000) } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, uniforms: skyU,
  vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
  fragmentShader: "uniform vec3 top; uniform vec3 bot; uniform vec3 glow; varying vec3 vP; void main(){ float h = smoothstep(-.25, .65, vP.y); vec3 c = mix(bot, top, h); c += glow * pow(max(0., 1. - abs(vP.y + .05) * 3.), 2.); gl_FragColor = vec4(c, 1.); }",
}));
scene.add(sky);
const hemi = new THREE.HemisphereLight(0xdfe8ee, 0x5a4a3a, 1.1); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 2.5);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 70 });
sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; sun.shadow.radius = 3;
scene.add(sun, sun.target);

const cloudMat = M(0xffffff, { roughness: 1 });
const clouds = [];
for (let i = 0; i < 8; i++) {
  const g = new THREE.Group(); const n = 3 + (i % 3);
  for (let k = 0; k < n; k++) {
    const s = R(.9, 1.6); const m = mk(jit(new THREE.IcosahedronGeometry(s, 0), .12), cloudMat, k * 1.1 - n * .5, R(-.2, .3), R(-.4, .4), g);
    m.castShadow = false; m.scale.y = .7;
  }
  const a = i / 8 * Math.PI * 2 + R(-.3, .3), r = R(34, 48);
  g.scale.setScalar(R(2.2, 3.2));
  g.userData = { a, r, y: R(-4, 12), sp: R(.006, .012) };
  scene.add(g); clouds.push(g);
}

// ---------------------------------------------------------------- île
const ISL = 5.6;
const grassMat = M(0x8a8a55);
mk(jit(new THREE.CylinderGeometry(ISL, ISL * .985, .4, 16, 1), .05, .4), grassMat, 0, -.2, 0);
mk(jit(new THREE.CylinderGeometry(ISL * .985, ISL * .9, 1.1, 16, 2), .14), M(0x6b4a2e), 0, -.95, 0);
mk(jit(new THREE.CylinderGeometry(ISL * .9, .7, 3.8, 16, 4), .38), M(0x7b7268), 0, -3.4, 0);
for (let i = 0; i < 7; i++) {   // cailloux sur le bord
  const a = R(0, Math.PI * 2), r = ISL * R(.9, .97);
  mk(jit(new THREE.IcosahedronGeometry(R(.15, .32), 0), .05), M(0x8d857a), Math.cos(a) * r, .05, Math.sin(a) * r);
}

// voie ferrée
const woodDark = M(0x5b4130), steel = M(0x6d6f73, { metalness: .55, roughness: .45 }), gravel = M(0x8a8275);
box(10.6, .06, 2.3, gravel, 0, .02, 0);
for (let x = -4.8; x <= 4.81; x += .6) box(.26, .1, 1.9, woodDark, x, .09, 0).rotation.y = R(-.06, .06);
for (const z of [-.72, .72]) box(10.4, .1, .09, steel, 0, .19, z);

// sapins
function pine(x, z, s) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  cyl(.12 * s, .16 * s, .7 * s, 6, M(0x6a4a32), 0, .35 * s, 0, g);
  const green = M(new THREE.Color(0x2f5e3a).offsetHSL(R(-.02, .02), 0, R(-.04, .04)));
  [[1.05, 1.3, .9], [.82, 1.1, 1.65], [.55, .95, 2.35]].forEach(([r, h, y]) => mk(jit(new THREE.ConeGeometry(r * s, h * s, 7), .04 * s), green, 0, y * s, 0, g));
  g.rotation.y = R(0, 6);
  return g;
}
[[-4.3, -2.3, 1.1], [-2.7, -4.0, 1.25], [-.6, -4.7, 1.0], [1.6, -4.5, 1.2], [3.5, -3.4, 1.05], [4.7, -1.6, .8], [-4.9, 2.6, .75], [-3.6, 3.9, .6]]
  .forEach(([x, z, s]) => pine(x, z, s));
const bushMat = M(0x3f6b3a);
[[4.6, 3.0], [2.6, 4.7], [-1.8, 4.9], [-4.9, -.2]].forEach(([x, z]) => mk(jit(new THREE.IcosahedronGeometry(R(.35, .5), 0), .08), bushMat, x, .25, z));

// ---------------------------------------------------------------- wagon : châssis, bogies
const dark = M(0x2c2b2a, { metalness: .4, roughness: .6 });
box(6.3, .2, 2.5, dark, 0, 1.05, 0);
for (const bx of [-2.1, 2.1]) {
  box(1.7, .3, 1.75, dark, bx, .74, 0);
  for (const dx of [-.5, .5]) for (const z of [-.76, .76]) {
    const w = cyl(.38, .38, .12, 14, dark, bx + dx, .6, z); w.rotation.x = Math.PI / 2;
  }
}

// carrosserie en trois couches : rouille -> métal lavé -> peinture (les plans de coupe avancent le long de x)
const pRust = new THREE.Plane(V(-1, 0, 0), 0), pClean1 = new THREE.Plane(V(1, 0, 0), 0), pClean2 = new THREE.Plane(V(-1, 0, 0), 0), pPaint = new THREE.Plane(V(1, 0, 0), 0);
const rustMat = M(0x8c4a2f, { clippingPlanes: [pRust] });
const rustDarkMat = M(0x5b2e1d, { clippingPlanes: [pRust] });
const rustOrange = M(0xa8592c, { clippingPlanes: [pRust] });
const cleanMat = M(0x9ba3a8, { metalness: .45, roughness: .35, clippingPlanes: [pClean1, pClean2] });
const paintMat = M(0x2f5a46, { roughness: .65, clippingPlanes: [pPaint] });
function bodyLayer(mat, cast) {
  const g = new THREE.Group(); scene.add(g);
  box(6, 2.4, 2.4, mat, 0, 2.35, 0, g);
  for (let i = 0; i <= 10; i++) box(.08, 2.4, 2.5, mat, -3 + i * .6, 2.35, 0, g);
  box(6.16, .1, 2.56, mat, 0, 3.6, 0, g);
  box(6.1, .12, 2.5, mat, 0, 1.21, 0, g);
  g.traverse(o => { if (o.isMesh) { o.castShadow = cast; o.receiveShadow = true; } });
  return g;
}
bodyLayer(rustMat, true); bodyLayer(cleanMat, false); bodyLayer(paintMat, false);
for (let i = 0; i < 16; i++) {      // taches de rouille
  const x = R(-2.8, 2.8), y = R(1.4, 3.3), w = R(.25, .9), h = R(.2, .7);
  const m = box(w, h, .012, i % 3 ? rustDarkMat : rustOrange, x, y, 1.257); m.castShadow = false;
  if (i % 2) { const m2 = box(w, h, .012, rustDarkMat, x * .9, y, -1.257); m2.castShadow = false; }
}
rustMat.clipShadows = false;

// vieille porte coulissante, de travers
const oldDoor = box(1.5, 2.05, .08, M(0x7a3f28), 2.05, 2.3, 1.32); oldDoor.rotation.z = .05;
anim(oldDoor, { out: 8.4, od: .7, sOut: "porte", leave: (o, p) => { o.rotation.x = -eIn(p) * 1.4; o.position.z += eIn(p) * 1.6; o.position.y -= eIn(p) * 1.4; o.scale.multiplyScalar(1 - sm(.7, 1, p)); } });

// ---------------------------------------------------------------- débroussaillage
const weedMats = [M(0x6b7a3e), M(0x8a7d4a), M(0x5e6b35)];
let wi = 0;
function weed(x, y, z, s) {
  const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
  for (let k = 0; k < 4; k++) {
    const c = mk(new THREE.ConeGeometry(R(.06, .12) * s, R(.5, .9) * s, 4), weedMats[k % 3], R(-.15, .15) * s, .3 * s, R(-.15, .15) * s, g);
    c.rotation.set(R(-.35, .35), R(0, 3), R(-.35, .35));
  }
  const tOut = 3.15 + wi * .14; wi++;
  anim(g, { out: tOut, od: .35, sOut: "arrache" });
  return g;
}
for (let i = 0; i < 18; i++) {
  const a = i / 18 * Math.PI * 2 + R(-.1, .1);
  const x = Math.cos(a) * R(3.2, 4.2), z = Math.sin(a) * R(1.6, 3.4);
  weed(x, 0, z, R(.8, 1.3));
}
for (const x of [-2.2, -.4, 1.6, 2.6]) weed(x, 3.65, R(-.6, .6), R(.6, .9));
// herbes hautes collées au wagon
for (let i = 0; i < 6; i++) weed(R(-2.8, 2.8), .1, 1.45, R(1.1, 1.5));

const barrel = new THREE.Group(); barrel.position.set(4.1, 0, 2.2); scene.add(barrel);
cyl(.3, .3, .85, 10, M(0x7a4a2a), 0, .43, 0, barrel);
for (const y of [.18, .68]) cyl(.315, .315, .05, 10, dark, 0, y, 0, barrel);
anim(barrel, { out: 6.3, od: 1.1, sOut: "tonneau", leave: (o, p) => { o.rotation.z = -Math.min(p * 3, 1) * Math.PI / 2; o.position.x += eIn(p) * 3.2; o.position.y += p > .55 ? -eIn((p - .55) / .45) * 6 : 0; o.rotation.x = p * 6; } });
const tire = mk(new THREE.TorusGeometry(.3, .12, 6, 12), M(0x222222, { roughness: 1 }), -3.5, .12, 2.6); tire.rotation.x = Math.PI / 2;
anim(tire, { out: 6.9, od: 1.0, sOut: "pneu", leave: (o, p) => { o.position.x -= p * 3; o.position.y += Math.abs(Math.sin(p * Math.PI * 3)) * .8 * (1 - p) - (p > .7 ? eIn((p - .7) / .3) * 5 : 0); o.rotation.y = p * 8; } });
const crate = new THREE.Group(); crate.position.set(3.7, 0, -2.5); scene.add(crate);
for (let k = 0; k < 4; k++) box(.75, .1, .7, M(0x8a6a45), 0, .1 + k * .18, 0, crate).rotation.y = R(-.2, .2);
anim(crate, { out: 7.4, od: .4, sOut: "craque" });
const planks = new THREE.Group(); planks.position.set(-1.2, 0, 3.6); scene.add(planks);
for (let k = 0; k < 3; k++) box(2, .06, .2, M(0x7d6347), R(-.3, .3), .04 + k * .06, k * .25, planks).rotation.y = R(-.4, .4);
anim(planks, { out: 7.9, od: .6, sOut: "racle", leave: (o, p) => { o.position.x -= eIn(p) * 6; o.scale.multiplyScalar(1 - sm(.6, 1, p)); } });

// ---------------------------------------------------------------- lavage haute pression (9 -> 17 s) et peinture (17,5 -> 23 s)
const W1 = t => 3.3 - 6.6 * lin(9, 17, t);
const W2 = t => 3.3 - 6.6 * lin(17.5, 23, t);
const washY = t => 1.45 + 1.85 * (.5 - .5 * Math.cos(2 * Math.PI * 1.25 * (t - 9)));
const rollY = t => 1.5 + 1.75 * (.5 - .5 * Math.cos(2 * Math.PI * .95 * (t - 17.5)));
const washer = new THREE.Group(); scene.add(washer);
box(.12, .32, .22, M(0xf2c230), 0, 0, .55, washer);
box(.05, .05, .7, M(0x55595e, { metalness: .6 }), 0, .05, .15, washer);
box(.08, .08, .1, dark, 0, .05, -.22, washer);
const roller = new THREE.Group(); scene.add(roller);
const rl = cyl(.11, .11, .55, 10, M(0x2f5a46), 0, 0, 0, roller); rl.rotation.z = Math.PI / 2;
box(.04, .04, .4, M(0x9a9a9a, { metalness: .5 }), .32, 0, .2, roller);
box(.05, 1.1, .05, M(0xc49a5a), .32, -.55, .42, roller).rotation.x = .5;

// gerbe d'eau et éclaboussures
const sprayMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.028, 0), new THREE.MeshStandardMaterial({ color: 0xe8f4ff, roughness: .2, emissive: 0x334455 }), 140);
sprayMesh.castShadow = false; scene.add(sprayMesh);
const jet = mk(new THREE.CylinderGeometry(.012, .07, 1, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xeaf6ff, transparent: true, opacity: .55, depthWrite: false })); jet.castShadow = false; jet.rotation.x = Math.PI / 2;
// étincelles de meuleuse
const sparkMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(.016, .016, .07), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .55, .15).multiplyScalar(6) }), 160);
sparkMesh.castShadow = false; scene.add(sparkMesh);
// gouttes de peinture
const dripMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.022, 0), M(0x2f5a46, { roughness: .3 }), 40);
dripMesh.castShadow = false; scene.add(dripMesh);
const dummy = new THREE.Object3D();
ev(9, "karcher_on"); ev(17.05, "karcher_off"); ev(17.5, "rouleau_on"); ev(23.0, "rouleau_off");

// ---------------------------------------------------------------- fenêtres : découpe (23,2 -> 27,2), vitres (27,5 -> 29,8)
function interior(kind) {
  const c = document.createElement("canvas"); c.width = 256; c.height = 256; const g = c.getContext("2d");
  const grd = g.createLinearGradient(0, 0, 0, 256); grd.addColorStop(0, "#f7d49a"); grd.addColorStop(1, "#c98b52");
  g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "#7a5134"; g.fillRect(0, 205, 256, 51);
  for (let x = 0; x < 256; x += 32) { g.fillStyle = "rgba(0,0,0,.08)"; g.fillRect(x, 0, 3, 205); }
  if (kind === 0) {           // lit, couverture, lampe
    g.fillStyle = "#6b4a33"; g.fillRect(30, 150, 170, 60);
    g.fillStyle = "#c9584a"; g.fillRect(40, 140, 150, 40);
    g.fillStyle = "#f4efe6"; g.fillRect(45, 125, 50, 22);
    g.fillStyle = "#e9d8b8"; for (let k = 0; k < 6; k++) g.fillRect(100 + k * 15, 142, 6, 36);
    g.fillStyle = "#3b2a20"; g.fillRect(212, 120, 6, 90);
    g.fillStyle = "#fff2c4"; g.beginPath(); g.moveTo(195, 125); g.lineTo(235, 125); g.lineTo(224, 95); g.lineTo(206, 95); g.fill();
    g.fillStyle = "#5c7a4a"; g.fillRect(150, 40, 70, 50); g.fillStyle = "#8a6a45"; g.strokeStyle = "#8a6a45"; g.lineWidth = 6; g.strokeRect(150, 40, 70, 50);
  } else if (kind === 1) {    // poêle allumé, fauteuil, étagère
    g.fillStyle = "#2a2522"; g.fillRect(150, 120, 70, 85); g.fillRect(178, 0, 14, 120);
    g.fillStyle = "#ff9a3c"; g.fillRect(162, 145, 46, 34); g.fillStyle = "#ffd77a"; g.fillRect(172, 160, 26, 19);
    g.fillStyle = "#8d5a3b"; g.fillRect(25, 140, 90, 65); g.fillRect(25, 110, 25, 95); g.fillRect(90, 125, 25, 80);
    g.fillStyle = "#b9784f"; g.fillRect(45, 150, 50, 22);
    g.fillStyle = "#6b4a33"; g.fillRect(20, 50, 110, 8);
    ["#c9584a", "#3f6b8a", "#d9a441", "#5c7a4a", "#8a4a6b"].forEach((col, k) => { g.fillStyle = col; g.fillRect(28 + k * 18, 22, 13, 28); });
    g.fillStyle = "#4f7a45"; g.beginPath(); g.arc(235, 100, 18, 0, 7); g.fill();
  } else {                    // lucarne : poutres et lumière chaude
    g.fillStyle = "#ffe0a3"; g.fillRect(0, 0, 256, 256);
    g.fillStyle = "#8a5a36"; g.fillRect(0, 110, 256, 20); g.fillRect(118, 0, 20, 256);
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; return tex;
}
const glassMats = [0, 1, 2].map(k => { const tx = interior(k); return new THREE.MeshStandardMaterial({ map: tx, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: .12, roughness: .15, metalness: .1 }); });
const frameMat = M(0x8a5a33);
const OPEN = [{ x: -1.7, y: 2.45, w: 1.25, h: 1.1, k: 0 }, { x: .15, y: 2.45, w: 1.25, h: 1.1, k: 1 }, { x: 1.95, y: 2.15, w: .9, h: 1.9, door: true }];
const grinder = new THREE.Group(); scene.add(grinder);
const disc = cyl(.17, .17, .02, 14, M(0x777b80, { metalness: .7 }), 0, 0, .06, grinder); disc.rotation.x = Math.PI / 2;
box(.14, .14, .4, M(0x2e6fd1), .12, .1, .28, grinder);
box(.06, .2, .06, dark, .12, .26, .2, grinder);
function perim(o, u) {         // point du contour d'une ouverture, u dans [0,1)
  const L = 2 * (o.w + o.h); let s = (u % 1) * L; const x0 = o.x - o.w / 2, x1 = o.x + o.w / 2, y0 = o.y - o.h / 2, y1 = o.y + o.h / 2;
  if (s < o.w) return [x0 + s, y1]; s -= o.w;
  if (s < o.h) return [x1, y1 - s]; s -= o.h;
  if (s < o.w) return [x1 - s, y0]; s -= o.w;
  return [x0, y0 + s];
}
OPEN.forEach((o, k) => {
  o.t0 = 23.2 + k * 1.33; o.t1 = o.t0 + 1.0;
  ev(o.t0, "meuleuse", { d: 1.0 });
  const hole = box(o.w, o.h, .03, M(0x17120f), o.x, o.y, 1.275); hole.castShadow = false;
  anim(hole, { in: o.t1, kind: "pop", d: .12 });
  const plate = box(o.w, o.h, .05, M(0x2f5a46, { roughness: .65 }), o.x, o.y, 1.3);
  anim(plate, { in: o.t0, kind: "pop", d: .01, out: o.t1, od: .9, sOut: "tole", leave: (m, p) => { m.position.z += eIn(Math.min(p * 1.6, 1)) * .9; m.position.y -= p > .4 ? eIn((p - .4) / .6) * (o.y - .05) : 0; m.rotation.x = Math.min(p * 1.6, 1) * 1.45; m.scale.multiplyScalar(1 - sm(.85, 1, p)); } });
  if (!o.door) {
    const tIn = 27.5 + k * 1.1;
    const fr = new THREE.Group(); fr.position.set(o.x, o.y, 1.3); scene.add(fr);
    box(o.w + .12, .1, .1, frameMat, 0, o.h / 2, 0, fr); box(o.w + .12, .12, .14, frameMat, 0, -o.h / 2, .02, fr);
    box(.1, o.h, .1, frameMat, -o.w / 2, 0, 0, fr); box(.1, o.h, .1, frameMat, o.w / 2, 0, 0, fr); box(.06, o.h, .06, frameMat, 0, 0, .01, fr);
    const gl = mk(new THREE.PlaneGeometry(o.w - .04, o.h - .04), glassMats[o.k], 0, 0, -.01, fr); gl.castShadow = false;
    anim(fr, { in: tIn, kind: "slide", from: V(0, 0, 1.4), d: .35, sIn: "vitre" });
  }
});

// ---------------------------------------------------------------- terrasse (30 -> 37,8 s)
const woodMat = M(0xb98552), woodMat2 = M(0xa8743f), woodMat3 = M(0xc79461);
const posts = [];
[-2.75, -.92, .92, 2.75].forEach((x, i) => [1.5, 2.85].forEach((z, j) => {
  const p = mk(baseAt0(new THREE.BoxGeometry(.16, .95, .16), .95), woodMat2, x, 0, z);
  anim(p, { in: 30.2 + (i * 2 + j) * .3, kind: "grow", d: .28, sIn: "perceuse" }); posts.push(p);
}));
[1.3, 1.5, 2.85].forEach((z, i) => anim(box(6.25, .12, .12, woodMat2, 0, 1.01, z), { in: 32.7 + i * .35, kind: "drop", d: .45, h: 2.5, sIn: "poutre" }));
for (let i = 0; i < 9; i++) {
  const z = 1.4 + i * .183;
  const b = box(6.3, .06, .165, [woodMat, woodMat2, woodMat3][i % 3], 0, 1.1, z);
  const tb = 34.0 + i * .42;
  anim(b, { in: tb, kind: "slide", from: V(0, .9, .0), d: .22, sIn: "planche" });
  ev(tb + .26, "visseuse"); ev(tb + .36, "visseuse", { v: .7 });
}
anim(box(1.3, .08, .4, woodMat, 0, .72, 3.12), { in: 37.85, kind: "drop", h: 1.5, sIn: "poutre", so: { v: .6 } });
anim(box(1.3, .08, .4, woodMat, 0, .38, 3.5), { in: 38.05, kind: "drop", h: 1.5, sIn: "poutre", so: { v: .6 } });

// ---------------------------------------------------------------- toit (38,2 -> 44 s)
const ROOF = { y0: 3.6, y1: 4.8, zE: 1.9, x: 3.45 };
const ra = Math.atan2(ROOF.y1 - ROOF.y0, ROOF.zE), RL = Math.hypot(ROOF.y1 - ROOF.y0, ROOF.zE);
for (let i = 0; i < 6; i++) {
  const x = -3.3 + i * 1.32;
  for (const sgn of [1, -1]) {
    const r = box(.1, .14, RL + .1, woodMat2, x, (ROOF.y0 + ROOF.y1) / 2, sgn * ROOF.zE / 2); r.rotation.x = sgn * ra;
    anim(r, { in: 38.2 + i * .3 + (sgn < 0 ? .05 : 0), kind: "drop", d: .4, h: 2.5, sIn: sgn > 0 ? "poutre" : null, so: { v: .7 } });
  }
}
const shMats = [M(0x4a3a33), M(0x564239), M(0x3f322c)];
const NR = 5;
for (let i = 0; i < NR; i++) for (const sgn of [1, -1]) {
  const s = (i + .5) / NR * RL;
  const z = sgn * (ROOF.zE - s * Math.cos(ra)) + sgn * .09 * Math.sin(ra), y = ROOF.y0 + s * Math.sin(ra) + .09 * Math.cos(ra);
  const row = box(2 * ROOF.x, .07, RL / NR + .08, shMats[i % 3], 0, y, z); row.rotation.x = sgn * ra;
  const tIn = 40.3 + i * .6 + (sgn < 0 ? .1 : 0);
  anim(row, { in: tIn, kind: "slide", from: V(0, .6 * Math.sin(ra), -sgn * .6 * Math.cos(ra)), d: .25 });
  if (sgn > 0) { ev(tIn + .2, "marteau"); ev(tIn + .36, "marteau", { v: .8 }); ev(tIn + .5, "marteau", { v: .9 }); }
}
anim(box(2 * ROOF.x + .05, .1, .4, M(0x2f2723), 0, ROOF.y1 + .1, 0), { in: 43.4, kind: "drop", h: 1.5, sIn: "tole", so: { v: .6 } });
const tri = new THREE.Shape([new THREE.Vector2(-ROOF.zE, 0), new THREE.Vector2(ROOF.zE, 0), new THREE.Vector2(0, ROOF.y1 - ROOF.y0)]);
for (const [x, k] of [[3.02, 0], [-3.1, 1]]) {
  const gm = mk(new THREE.ExtrudeGeometry(tri, { depth: .08, bevelEnabled: false }), woodMat3, x, ROOF.y0 - .01, 0); gm.rotation.y = Math.PI / 2;
  anim(gm, { in: 43.7 + k * .25, kind: "pop", d: .3, sIn: "poutre", so: { v: .7 } });
}
const lucarne = new THREE.Group(); lucarne.position.set(3.11, 4.05, 0); lucarne.rotation.y = Math.PI / 2; scene.add(lucarne);
mk(new THREE.CircleGeometry(.27, 16), glassMats[2], 0, 0, 0, lucarne).castShadow = false;
mk(new THREE.TorusGeometry(.29, .045, 6, 16), frameMat, 0, 0, 0, lucarne);
anim(lucarne, { in: 44.3, kind: "pop", d: .3, sIn: "vitre" });
const pipe = new THREE.Group(); pipe.position.set(-1.6, 0, -.75); scene.add(pipe);
cyl(.1, .1, 1.5, 10, M(0x1e1e1e, { metalness: .5, roughness: .5 }), 0, 4.75, 0, pipe);
cyl(.2, .2, .06, 10, dark, 0, 5.5, 0, pipe); mk(new THREE.ConeGeometry(.22, .15, 10), dark, 0, 5.6, 0, pipe);
anim(pipe, { in: 44.8, kind: "drop", d: .4, h: 2, sIn: "tole" });

// porte en bois
const doorG = new THREE.Group(); doorG.position.set(1.95 - .43, 2.15, 1.29); scene.add(doorG);
box(.86, 1.86, .06, M(0x7a4b2a), .43, 0, 0, doorG);
for (let k = 0; k < 4; k++) box(.02, 1.8, .07, M(0x6a3f22), .1 + k * .22, 0, .005, doorG);
mk(new THREE.PlaneGeometry(.42, .42), glassMats[0], .43, .45, .04, doorG).castShadow = false;
box(.05, .05, .08, M(0xc9a64a, { metalness: .8, roughness: .3 }), .76, -.05, .05, doorG);
anim(doorG, { in: 45.4, kind: "swing", ang: -1.7, d: .7, sIn: "grince" });

// ---------------------------------------------------------------- finitions (46 -> 51,6 s)
const railX = [-3.0, -1.85, -.65, .65, 1.85, 3.0];
railX.forEach((x, i) => anim(mk(baseAt0(new THREE.BoxGeometry(.1, .85, .1), .85), woodMat2, x, 1.13, 2.92), { in: 46.0 + i * .13, kind: "grow", d: .2, sIn: "toc", so: { v: .6 } }));
anim(box(2.45, .08, .1, woodMat3, -1.83, 1.95, 2.92), { in: 46.85, kind: "slide", from: V(-2, 0, 0), d: .25, sIn: "poutre", so: { v: .5 } });
anim(box(2.45, .08, .1, woodMat3, 1.83, 1.95, 2.92), { in: 47.05, kind: "slide", from: V(2, 0, 0), d: .25, sIn: "poutre", so: { v: .5 } });
for (const x of [-3.05, 3.05]) anim(box(.08, .08, 1.6, woodMat3, x, 1.95, 2.12), { in: 47.2, kind: "pop", d: .2 });
// bûches
const logMat = M(0x8a5a36), logEnd = M(0xd9b07a);
let li = 0;
[5, 4, 3, 2].forEach((n, row) => { for (let k = 0; k < n; k++) {
  const x = -2.85 + (row * .11) + k * .22, y = 1.24 + row * .19;
  const lg = new THREE.Group(); lg.position.set(x, y, 1.58); scene.add(lg);
  const c1 = cyl(.1, .1, .5, 7, logMat, 0, 0, 0, lg); c1.rotation.x = Math.PI / 2;
  const e = mk(new THREE.CircleGeometry(.095, 7), logEnd, 0, 0, .251, lg); e.castShadow = false;
  anim(lg, { in: 47.4 + li * .16, kind: "drop", d: .3, h: 1.6, sIn: "buche" }); li++;
} });
// fauteuils et table
function chair(x, z, ry) {
  const g = new THREE.Group(); g.position.set(x, 1.13, z); g.rotation.y = ry; scene.add(g);
  box(.6, .08, .55, woodMat3, 0, .36, 0, g); box(.6, .6, .07, woodMat3, 0, .68, -.27, g).rotation.x = -.25;
  for (const sx of [-.27, .27]) { box(.07, .36, .5, woodMat2, sx, .18, 0, g); box(.08, .06, .6, woodMat2, sx, .55, .02, g); }
  box(.5, .1, .4, M(0xc9584a), 0, .45, .02, g);
  return g;
}
anim(chair(-1.15, 2.25, .25), { in: 49.9, kind: "drop", d: .4, h: 2, sIn: "poutre", so: { v: .7 } });
anim(chair(.55, 2.3, -.25), { in: 50.2, kind: "drop", d: .4, h: 2, sIn: "poutre", so: { v: .7 } });
const tbl = new THREE.Group(); tbl.position.set(-.3, 1.13, 2.4); scene.add(tbl);
cyl(.25, .25, .05, 10, woodMat, 0, .42, 0, tbl); cyl(.04, .04, .4, 6, woodMat2, 0, .2, 0, tbl);
cyl(.05, .045, .1, 8, M(0xf2efe8), .08, .5, 0, tbl);
anim(tbl, { in: 50.5, kind: "pop", d: .25, sIn: "toc", so: { v: .5 } });
// plantes en pot
[[2.75, 2.7], [2.75, 1.55], [-.75, 3.2]].forEach(([x, z], i) => {
  const g = new THREE.Group(); g.position.set(x, z > 3 ? .42 : 1.13, z); scene.add(g);
  cyl(.15, .11, .26, 8, M(0xb5603a), 0, .13, 0, g);
  mk(jit(new THREE.IcosahedronGeometry(.22, 0), .04), M(0x4f8a45), 0, .38, 0, g);
  anim(g, { in: 50.7 + i * .15, kind: "pop", d: .25, sIn: "pop" });
});
// lanterne de l'escalier
const lanternMat = new THREE.MeshStandardMaterial({ color: 0xfff1c9, emissive: 0xffb860, emissiveIntensity: 0 });
const lantern = new THREE.Group(); lantern.position.set(.85, 0, 3.55); scene.add(lantern);
box(.08, 1.4, .08, dark, 0, .7, 0, lantern); box(.2, .26, .2, lanternMat, 0, 1.5, 0, lantern); box(.26, .05, .26, dark, 0, 1.65, 0, lantern);
anim(lantern, { in: 51.0, kind: "grow", d: .3, sIn: "perceuse", so: { v: .5 } });
// guirlande
const bulbs = [];
const pts = [];
for (let i = 0; i <= 40; i++) { const u = i / 40; pts.push(V(-3.35 + 6.7 * u, ROOF.y0 - .08 - .3 * Math.abs(Math.sin(3 * Math.PI * u)), ROOF.zE + .03)); }
const wire = mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, .008, 4), dark, 0, 0, 0); wire.castShadow = false;
anim(wire, { in: 51.1, kind: "pop", d: .2 });
for (let i = 0; i < 15; i++) {
  const u = (i + .5) / 15, p = V(-3.35 + 6.7 * u, ROOF.y0 - .14 - .3 * Math.abs(Math.sin(3 * Math.PI * u)), ROOF.zE + .03);
  const mat = new THREE.MeshStandardMaterial({ color: 0xfff3d6, emissive: 0xffbf66, emissiveIntensity: 0 });
  const b = mk(new THREE.SphereGeometry(.05, 8, 6), mat, p.x, p.y, p.z); b.castShadow = false;
  anim(b, { in: 51.15 + i * .03, kind: "pop", d: .15 }); bulbs.push(mat);
}
ev(51.15, "clips");
// fleurs et touffes
const flowerCols = [0xf2d14a, 0xf28aa0, 0xffffff, 0xc58af2, 0xf27a4a];
let fl = 0;
for (let n = 0; n < 60 && fl < 30; n++) {
  const a = R(0, Math.PI * 2), r = R(1.5, ISL * .93), x = Math.cos(a) * r, z = Math.sin(a) * r;
  if (x > -3.5 && x < 3.5 && z > -1.4 && z < 3.9) continue;
  if (Math.abs(z) < 1.2) continue;
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  cyl(.012, .012, .22, 4, M(0x4f7a3a), 0, .11, 0, g);
  mk(new THREE.IcosahedronGeometry(.06, 0), M(flowerCols[fl % 5]), 0, .24, 0, g);
  const t0 = 46.3 + fl * .17;
  anim(g, { in: t0, kind: "pop", d: .22 }); if (fl % 4 === 0) ev(t0, "pop", { v: .35 });
  fl++;
}

// ---------------------------------------------------------------- nuit : lumières, fumée, pluie
const winLights = OPEN.filter(o => !o.door).map(o => { const l = new THREE.PointLight(0xffa860, 0, 7, 2); l.position.set(o.x, o.y - .1, 1.9); scene.add(l); return l; });
const lanternLight = new THREE.PointLight(0xffb860, 0, 5, 2); lanternLight.position.set(.85, 1.5, 3.7); scene.add(lanternLight);
const garlandLight = new THREE.PointLight(0xffc070, 0, 7, 2); garlandLight.position.set(0, 3.2, 2.4); scene.add(garlandLight);
ev(53.0, "interrupteur"); ev(53.4, "interrupteur", { v: .6 }); ev(53.7, "guirlande");
ev(54.2, "feu_on"); ev(55.0, "pluie_on");
const smokeMats = [], smoke = [];
for (let j = 0; j < 14; j++) {
  const m = new THREE.MeshStandardMaterial({ color: 0xb9b4ad, transparent: true, opacity: 0, roughness: 1, flatShading: true, depthWrite: false });
  const s = mk(new THREE.IcosahedronGeometry(.18, 0), m, 0, 0, 0); s.castShadow = false; smoke.push(s); smokeMats.push(m);
}
const rainMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(.012, .38, .012), new THREE.MeshBasicMaterial({ color: 0x9fb6d6, transparent: true, opacity: .45, depthWrite: false }), 420);
rainMesh.castShadow = false; scene.add(rainMesh);

// ---------------------------------------------------------------- caméra : plans successifs
const P = (x, y, z) => V(x, y, z);
const SHOTS = [
  { t0: 0, t1: 3.1, a: [P(17, 12.5, 24.5), P(0, 1.3, 0)], b: [P(15, 11, 21.5), P(0, 1.3, 0)] },
  { t0: 3.1, t1: 9, a: [P(-15, 11, 21), P(0, 1.2, .6)], b: [P(-12.5, 9.5, 18.5), P(0, 1.2, .6)] },
  { t0: 9, t1: 13.4, f: t => { const w = W1(t); return [P(w + 2.7, 3.0, 7.4), P(w - .4, 2.3, 1.2)]; } },
  { t0: 13.4, t1: 17.5, a: [P(-1.5, 4.6, 13.2), P(0, 2.1, 0)], b: [P(1.2, 4.2, 12.2), P(0, 2.1, 0)] },
  { t0: 17.5, t1: 20.6, f: t => { const w = W2(t); return [P(w + 2.5, 2.7, 6.9), P(w - .3, 2.3, 1.2)]; } },
  { t0: 20.6, t1: 23.1, a: [P(-9.5, 5.2, 12.5), P(0, 2, 0)], b: [P(-8.5, 4.8, 11.5), P(0, 2, 0)] },
  { t0: 23.1, t1: 27.4, f: t => { const k = clamp((t - 23.2) / (OPEN[2].t1 + .2 - 23.2)); const x = numAt([[0, OPEN[0].x], [.24, OPEN[0].x], [.34, OPEN[1].x], [.57, OPEN[1].x], [.67, OPEN[2].x], [1, OPEN[2].x]], k); return [P(x + 1.9, 2.9, 6.6), P(x - .1, 2.3, 1.2)]; } },
  { t0: 27.4, t1: 30, a: [P(-3.4, 2.9, 6.7), P(-.8, 2.4, 1.2)], b: [P(-2.2, 2.8, 6.3), P(-.6, 2.4, 1.2)] },
  { t0: 30, t1: 33.9, a: [P(9.5, 8.5, 11.5), P(0, .8, 2.1)], b: [P(8.3, 7.6, 10.6), P(0, .8, 2.1)] },
  { t0: 33.9, t1: 38.2, a: [P(5.2, 3.6, 8.2), P(0, 1.1, 2.1)], b: [P(3.6, 3.3, 7.6), P(-.3, 1.1, 2.1)] },
  { t0: 38.2, t1: 43.6, a: [P(-8.5, 10.5, 10.5), P(0, 3.8, 0)], b: [P(-6.5, 11, 9.5), P(0, 3.9, 0)] },
  { t0: 43.6, t1: 46, a: [P(9.5, 5.2, 9.5), P(1, 3, .8)], b: [P(8.4, 4.7, 8.6), P(1, 3, .8)] },
  { t0: 46, t1: 51.8, f: t => { const k = sm(46, 51.8, t), a = lerp(1.25, .75, k), r = lerp(25, 23, k); return [P(Math.cos(a) * r, lerp(10.5, 9.5, k), Math.sin(a) * r), P(0, 1.6, .7)]; } },
  { t0: 51.8, t1: 58, a: [P(15.5, 9, 20.5), P(0, 2, .5)], b: [P(12.5, 7.6, 17.5), P(0, 2, .5)] },
  { t0: 58, t1: DUR + 1, a: [P(9.8, 5.4, 14.8), P(-.2, 2.0, 1.0)], b: [P(7.4, 4.4, 11.9), P(-.3, 2.1, 1.0)] },
];
function camAt(t) {
  const s = SHOTS.find(s => t >= s.t0 && t < s.t1) || SHOTS[SHOTS.length - 1];
  let pos, tgt;
  if (s.f) [pos, tgt] = s.f(t);
  else { const k = eInOut(clamp((t - s.t0) / (s.t1 - s.t0))); pos = s.a[0].clone().lerp(s.b[0], k); tgt = s.a[1].clone().lerp(s.b[1], k); }
  camera.position.copy(pos); camera.lookAt(tgt);
}
for (const s of SHOTS.slice(1)) ev(s.t0, "coupe");

// ---------------------------------------------------------------- compteur de jours
const DAYS = [[0, 1], [3.1, 2], [6.3, 3], [9, 4], [13.4, 5], [17.5, 6], [23.1, 7], [27.4, 8], [30, 9], [33.9, 10], [38.2, 11], [40.5, 12], [43.6, 13], [46, 14], [51.8, 15]];
const dn = document.getElementById("dn");

// ---------------------------------------------------------------- image à l'instant t
const SKY = {
  top: [[0, 0x8a9fb2], [8.5, 0x8a9fb2], [11, 0x4a9ad8], [50.5, 0x4a9ad8], [52.5, 0x3f5c96], [55.5, 0x0b1430]],
  bot: [[0, 0xccd5d8], [8.5, 0xccd5d8], [11, 0xbfe3f4], [50.5, 0xbfe3f4], [52.5, 0xf2a46b], [55.5, 0x22355e]],
  sunC: [[0, 0xdfe6ea], [8.5, 0xdfe6ea], [11, 0xfff0d2], [50.5, 0xfff0d2], [52.5, 0xffa15a], [55.5, 0x8fa8ff]],
  hemiS: [[0, 0xd6e0e6], [11, 0xe6f0ff], [50.5, 0xe6f0ff], [55.5, 0x4a5a88]],
};
window.renderAt = function (t) {
  const night = sm(51.8, 55.5, t);
  skyU.top.value.copy(colAt(SKY.top, t)); skyU.bot.value.copy(colAt(SKY.bot, t));
  skyU.glow.value.copy(C(0xff8a3a)).multiplyScalar(sm(50.5, 52.3, t) * (1 - sm(52.8, 55, t)) * .6);
  sun.color.copy(colAt(SKY.sunC, t));
  sun.intensity = numAt([[0, 1.3], [8.5, 1.3], [11, 2.9], [50.5, 2.9], [52.5, 1.8], [55.5, .35]], t);
  const sa = lerp(.9, -.2, sm(11, 52.5, t));
  sun.position.set(Math.cos(sa) * 14, lerp(18, 6, sm(48, 53, t)) + 6 * night, Math.sin(sa) * 10 + 6); sun.target.position.set(0, 0, 0);
  hemi.color.copy(colAt(SKY.hemiS, t)); hemi.intensity = numAt([[0, 1.0], [11, 1.15], [50.5, 1.15], [55.5, .22]], t);
  grassMat.color.copy(C(0x8a8a55).lerp(C(0x5e9a45), sm(3.2, 8.8, t)).lerp(C(0x3d6a35), night * .5));
  bloom.strength = lerp(.2, .5, night);

  // carrosserie
  const w1 = W1(t), w2 = W2(t);
  pRust.constant = w1; pClean1.constant = -w1; pClean2.constant = w2; pPaint.constant = -w2;
  // laveur
  const wOn = t >= 9 && t < 17.1;
  washer.visible = wOn;
  if (wOn) { washer.position.set(w1 + .12, washY(t), 1.95); washer.rotation.set(Math.sin(t * 9) * .05, .12, 0); }
  jet.visible = wOn; if (wOn) { jet.position.set(w1 + .12, washY(t) + .05, 1.5); jet.scale.set(1 + Math.sin(t * 60) * .15, .45, 1); }
  let n = 0;
  if (wOn) for (let i = 0; i < 140; i++) {
    const per = .32, ph = hr(i, 1), cyc = Math.floor((t - 9) / per + ph), a = (t - 9) - (cyc - ph) * per;
    const te = t - a; if (te < 9 || te > 17) continue;
    const ex = W1(te) + .12, ey = washY(te) + .05, ez = 1.72;
    const sx = (hr(i, cyc, 2) - .5) * .5, sy = (hr(i, cyc, 3) - .5) * .5;
    const tHit = .1;
    let x, y, z;
    if (a < tHit) { const k = a / tHit; x = ex + sx * .3 * k; y = ey + sy * .3 * k; z = lerp(ez, 1.3, k); }
    else { const b = a - tHit, vx = (hr(i, cyc, 4) - .5) * 3, vy = hr(i, cyc, 5) * 2.2, vz = .6 + hr(i, cyc, 6) * 2.2;
      x = ex + sx * .3 + vx * b; y = ey + sy * .3 + vy * b - 4.9 * b * b; z = 1.3 + vz * b; }
    dummy.position.set(x, y, z); dummy.scale.setScalar(a < tHit ? .8 : 1 - a / per * .6); dummy.updateMatrix(); sprayMesh.setMatrixAt(n++, dummy.matrix);
  }
  sprayMesh.count = n; sprayMesh.instanceMatrix.needsUpdate = true;
  // rouleau
  const rOn = t >= 17.5 && t < 23.05;
  roller.visible = rOn;
  if (rOn) { roller.position.set(w2 + .25, rollY(t), 1.4); rl.rotation.x = rollY(t) / .11; }
  n = 0;
  if (t >= 17.5 && t < 24.5) for (let i = 0; i < 40; i++) {
    const tb = 17.6 + hr(i, 7) * 5.4, a = t - tb; if (a < 0 || a > 1.4) continue;
    const x = W2(tb) + .1 + (hr(i, 8) - .5) * .4, y0 = 1.3 + hr(i, 9) * 2;
    const y = Math.max(.1, y0 - .5 * a - 4 * Math.max(0, a - .5) ** 2);
    dummy.position.set(x, y, 1.28 + (y <= .1 ? .2 : 0)); dummy.scale.set(1, 1.4, 1); dummy.updateMatrix(); dripMesh.setMatrixAt(n++, dummy.matrix);
  }
  dripMesh.count = n; dripMesh.instanceMatrix.needsUpdate = true;
  // meuleuse et étincelles
  const cut = OPEN.find(o => t >= o.t0 - .15 && t < o.t1 + .1);
  grinder.visible = !!cut;
  if (cut) { const [gx, gy] = perim(cut, clamp((t - cut.t0) / (cut.t1 - cut.t0)) * .999); grinder.position.set(gx, gy, 1.3); grinder.rotation.set(0, 0, Math.sin(t * 40) * .03); }
  n = 0;
  for (let i = 0; i < 160; i++) {
    const per = .55, ph = hr(i, 11), cyc = Math.floor((t - 23) / per + ph), a = (t - 23) - (cyc - ph) * per, te = t - a;
    const o = OPEN.find(o => te >= o.t0 && te < o.t1); if (!o) continue;
    const [gx, gy] = perim(o, (te - o.t0) / (o.t1 - o.t0));
    const vx = (hr(i, cyc, 12) - .5) * 3.5, vy = .5 + hr(i, cyc, 13) * 2.5, vz = 1 + hr(i, cyc, 14) * 2.5;
    dummy.position.set(gx + vx * a, gy + vy * a - 4.9 * a * a, 1.32 + vz * a);
    dummy.lookAt(dummy.position.x + vx, dummy.position.y + vy - 9.8 * a, dummy.position.z + vz);
    dummy.scale.setScalar(1 - a / per); dummy.updateMatrix(); sparkMesh.setMatrixAt(n++, dummy.matrix);
  }
  sparkMesh.count = n; sparkMesh.instanceMatrix.needsUpdate = true;

  updItems(t);

  // lumières de nuit
  const on = (t0) => sm(t0, t0 + .12, t);
  glassMats.forEach(m => m.emissiveIntensity = lerp(.12, 1.15, on(53.0)));
  winLights.forEach(l => l.intensity = on(53.0) * 7);
  lanternMat.emissiveIntensity = on(53.4) * .9; lanternLight.intensity = on(53.4) * 1.8;
  bulbs.forEach((m, i) => m.emissiveIntensity = on(53.7 + i * .06) * 2.2);
  garlandLight.intensity = on(54.2) * 3;
  // fumée
  smoke.forEach((s, j) => {
    const per = 6.3, start = 54.2 + j * .45, a = t < start ? -1 : (t - start) % per;
    if (a < 0 || a > 3.6) { s.visible = false; return; }
    s.visible = true; const k = a / 3.6;
    s.position.set(-1.6 + .5 * a + Math.sin(a * 2 + j) * .12, 5.75 + a * .75, -.75 + .15 * a);
    s.scale.setScalar(.6 + a * .9); smokeMats[j].opacity = .55 * Math.sin(Math.PI * Math.min(1, k * 1.2)) * (1 - k);
    smokeMats[j].color.copy(C(0xb9b4ad).lerp(C(0x4a4d5e), night));
  });
  // pluie
  const rain = sm(55, 57, t);
  n = 0;
  for (let i = 0; i < 420; i++) {
    if (hr(i, 21) > rain) continue;
    const a = hr(i, 22) * Math.PI * 2, r = Math.sqrt(hr(i, 23)) * 11, hgt = 14;
    const y = hgt - ((t * 11 + hr(i, 24) * hgt) % hgt) - 1;
    dummy.position.set(Math.cos(a) * r, y, Math.sin(a) * r + 2); dummy.rotation.set(0, 0, .08); dummy.scale.setScalar(1); dummy.updateMatrix(); rainMesh.setMatrixAt(n++, dummy.matrix);
  }
  rainMesh.count = n; rainMesh.instanceMatrix.needsUpdate = true;
  // nuages
  clouds.forEach(g => { const u = g.userData, a = u.a + t * u.sp; g.position.set(Math.cos(a) * u.r, u.y, Math.sin(a) * u.r); });
  cloudMat.color.copy(C(0xffffff).lerp(C(0x9aa6b8), sm(0, 1, 1 - sm(8.5, 11, t)) * .6).lerp(C(0x3a4466), night));

  // compteur
  let d = 1; for (const [tt, v] of DAYS) if (t >= tt) d = v;
  dn.textContent = d;

  camAt(t);
  composer.render();
};

window.renderAt(0);
window.__ready = true;
