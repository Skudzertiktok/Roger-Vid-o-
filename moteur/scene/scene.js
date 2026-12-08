// Scène 3D low-poly : Léo et Claude. Décors : « chambre » et « bureau » ici même (nuit) ; les suivants ont chacun leur
// fichier, scene/decors/<set>.js (pièce, ambiance, météo, objets animés, postures propres au lieu).
// Tout est piloté par le temps t (rendu image par image, déterministe) via window.renderAt(t),
// d'après la feuille de montage build/<épisode>/timeline.json (scene/index.html?v=<épisode>).
import * as THREE from "three";

const W = 1080, H = 1920;
const EP = new URLSearchParams(location.search).get("v");
const tl = await (await fetch(`/build/${encodeURIComponent(EP)}/timeline.json`)).json();
// polices de scene/index.html (@font-face) chargées avant de dessiner les textures des décors : sinon le premier
// dessin sur toile prendrait une police de secours
await Promise.all(['400 20px "Segoe UI"', '600 20px "Segoe UI"', '700 20px "Segoe UI"', '900 20px "Segoe UI"', '900 20px "Segoe UI Black"',
  "400 20px Consolas", "700 20px Consolas"].map(f => document.fonts.load(f, "Aé").catch(() => null)));
const SET = tl.set || "chambre";
const NIGHT = SET === "chambre" || SET === "bureau";   // décors du soir : même lumière, même ambiance
// surface sous Claude où dessiner son ombre (le lit, le bureau) ; ailleurs, le sol
let SURF = { chambre: { x0: -.87, x1: .17, z0: -1.8, z1: .3, y: .61 }, bureau: { x0: -.92, x1: .68, z0: -.77, z1: -.07, y: .762 } }[SET] || null;
let DEC = null;   // décor modulaire : { leo, spots, desk, type, poses, shots, surf, nuit, update(t, etat) }

// ---------- utilitaires ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const easeOut = k => 1 - (1 - k) ** 3;
const easeInOut = k => (k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
const backOut = k => { const c = 1.9; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; };
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

function mat(color, opts = {}) { return new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: .85, metalness: 0, ...opts }); }
function mesh(geo, m, x = 0, y = 0, z = 0, parent) {
  const o = new THREE.Mesh(geo, typeof m === "number" || typeof m === "string" ? mat(m) : m);
  o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true;
  if (parent) parent.add(o);
  return o;
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

// ---------- rendu ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: true });   // alpha : portrait de Claude seul, fond transparent
renderer.setPixelRatio(1);
renderer.setSize(W, H);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.getElementById("stage").prepend(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, W / H, 0.05, 60);

const paperMat = mat("#fbf7ef", { side: THREE.DoubleSide });
let STACK = V(.3, .776, .16);   // pile de feuilles de l'effet « rapport » (placée par chaque décor)
const stack = [];

// ---------- éléments communs aux décors du soir ----------
// ciel de nuit, lune, étoiles et ville, vus par la fenêtre
function nightSky() {
  const c = document.createElement("canvas"); c.width = 16; c.height = 512;
  const g = c.getContext("2d"), gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, "#070a22"); gr.addColorStop(.55, "#1a1c4a"); gr.addColorStop(.85, "#3a2c5e"); gr.addColorStop(1, "#5a3a66");
  g.fillStyle = gr; g.fillRect(0, 0, 16, 512);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(40, 22), new THREE.MeshBasicMaterial({ map: tex, fog: false }));
  sky.position.set(0, 5, -12); scene.add(sky);
  const moonD = new THREE.Mesh(new THREE.CircleGeometry(.55, 24), new THREE.MeshBasicMaterial({ color: "#fff3d6", fog: false }));
  moonD.position.set(2.2, 3.0, -11.8); scene.add(moonD);
  const halo = new THREE.Mesh(new THREE.CircleGeometry(1.3, 24), new THREE.MeshBasicMaterial({ color: "#8f9bd8", transparent: true, opacity: .25, fog: false }));
  halo.position.set(2.2, 3.0, -11.85); scene.add(halo);
  const starM = new THREE.MeshBasicMaterial({ color: "#dfe6ff", fog: false });
  for (let i = 0; i < 60; i++) { const st = new THREE.Mesh(new THREE.CircleGeometry(.02 + rnd() * .025, 4), starM); st.position.set(-6 + rnd() * 14, 1.8 + rnd() * 5, -11.7); scene.add(st); }
  const bcol = ["#1b2142", "#20284f", "#262b55", "#181d3a"];
  const winM = new THREE.MeshBasicMaterial({ color: "#ffcf73" }), winM2 = new THREE.MeshBasicMaterial({ color: "#8fb3ff" });
  for (let i = 0; i < 22; i++) {
    const w = .8 + rnd() * 1.4, h = 1.6 + rnd() * 3.2, d = .8 + rnd() * 1;
    const x = -6 + i * .75 + rnd() * .4, z = -5.5 - rnd() * 4;
    const b = mesh(box(w, h, d), mat(bcol[i % bcol.length], { roughness: 1 }), x, h / 2 - 1, z, scene); b.castShadow = false;
    for (let k = 0; k < 14; k++) {
      if (rnd() < .5) continue;
      const wm = new THREE.Mesh(new THREE.PlaneGeometry(.12, .17), rnd() < .8 ? winM : winM2);
      wm.position.set(x + (rnd() - .5) * (w - .2), -1 + .4 + rnd() * (h - .8), z + d / 2 + .01); scene.add(wm);
    }
  }
}
// affiche dessinée sur une toile
function poster(draw, w, h) {
  const c = document.createElement("canvas"); c.width = 256; c.height = Math.round(256 * h / w);
  draw(c.getContext("2d"), c.width, c.height);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tx, roughness: .9 }));
}
// guirlande lumineuse le long d'une courbe
function fairyLights(points, lights) {
  const curve = new THREE.CatmullRomCurve3(points);
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 60, .004, 4), new THREE.MeshBasicMaterial({ color: "#2a2238" })));
  const bulbA = new THREE.MeshBasicMaterial({ color: "#ffd98f" }), bulbB = new THREE.MeshBasicMaterial({ color: "#ffb36b" });
  for (let i = 1; i < 24; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.018, 6, 4), i % 2 ? bulbA : bulbB); b.position.copy(curve.getPoint(i / 24)); b.position.y -= .02; scene.add(b); }
  for (const k of lights) { const gl = new THREE.PointLight("#ffcf87", .8, 2.4, 2); gl.position.copy(curve.getPoint(k)).add(V(0, -.05, .15)); scene.add(gl); }
}

// ---------- Léo ----------
const leo = new THREE.Group(); leo.position.set(-.05, 0, -.55); scene.add(leo);
const skin = mat("#f2bf98"), sweater = mat("#7b4fe0"), hairM = mat("#3a2a24"), dark = mat("#20182a");
if (SET === "bureau") {
  // chaise gamer : assise, haut dossier à bandes orange, coussin de tête
  mesh(box(.52, .07, .48), "#221b2e", 0, .5, -.02, leo);
  mesh(box(.56, .86, .08), "#221b2e", 0, .98, -.3, leo);
  for (const x of [-.16, .16]) mesh(box(.06, .8, .085), "#f2843f", x, .98, -.3, leo);
  mesh(box(.3, .1, .1), "#2e2440", 0, 1.3, -.24, leo);
}
const torso = mesh(new THREE.CylinderGeometry(.25, .22, .62, 6), sweater, 0, .85, 0, leo);
mesh(new THREE.CylinderGeometry(.07, .08, .12, 6), skin, 0, 1.19, 0, leo);    // cou
const collar = mesh(new THREE.CylinderGeometry(.12, .2, .06, 6), "#f2f0ea", 0, 1.14, 0, leo);
const head = new THREE.Group(); head.position.set(0, 1.4, 0); leo.add(head);
const skull = mesh(new THREE.IcosahedronGeometry(.21, 1), skin, 0, 0, 0, head); skull.scale.set(.95, 1.06, .95);
for (const s of [-1, 1]) mesh(new THREE.IcosahedronGeometry(.045, 0), skin, s * .2, -.01, 0, head);   // oreilles
const hairCap = mesh(new THREE.SphereGeometry(.222, 8, 6, 0, Math.PI * 2, 0, Math.PI * .5), hairM, 0, .02, -.015, head);
hairCap.rotation.x = -.35;
for (const [x, y, z, r] of [[-.08, .19, .1, .075], [.03, .21, .12, .08], [.12, .17, .08, .07], [-.15, .12, .04, .06], [.17, .1, .02, .055], [0, .2, -.06, .09]])
  mesh(new THREE.IcosahedronGeometry(r, 0), hairM, x, y, z, head).rotation.set(rnd(), rnd(), rnd());
mesh(new THREE.ConeGeometry(.03, .06, 4), skin, 0, -.02, .205, head).rotation.x = Math.PI / 2; // nez
const eyes = [], brows = [];
for (const s of [-1, 1]) {
  const e = mesh(new THREE.SphereGeometry(.026, 6, 5), dark, s * .075, .03, .182, head); e.scale.set(1, 1.25, .6); eyes.push(e);
  const hl = new THREE.Mesh(new THREE.SphereGeometry(.008, 4, 3), new THREE.MeshBasicMaterial({ color: "#ffffff" })); hl.position.set(.01, .012, .02); e.add(hl);
  const b = mesh(box(.075, .017, .02), hairM, s * .078, .095, .19, head); brows.push(b);
}
const mouth = mesh(box(.075, .016, .02), mat("#7a2d35"), 0, -.09, .19, head);
const smile = mesh(new THREE.TorusGeometry(.045, .009, 4, 10, Math.PI), mat("#7a2d35"), 0, -.07, .192, head);
smile.rotation.z = Math.PI; smile.visible = false;
// bras (IK à deux segments)
function makeArm(side) {
  const S = V(side * .27, 1.08, 0);
  const up = mesh(new THREE.CylinderGeometry(.065, .055, 1, 6), sweater, 0, 0, 0, leo);
  const fo = mesh(new THREE.CylinderGeometry(.055, .048, 1, 6), sweater, 0, 0, 0, leo);
  const hand = mesh(new THREE.IcosahedronGeometry(.052, 0), skin, 0, 0, 0, leo);
  const thumb = mesh(new THREE.CylinderGeometry(.016, .016, .06, 5), skin, 0, .055, 0, hand); thumb.visible = false;
  return { side, S, up, fo, hand, thumb, l1: .29, l2: .27 };
}
const arms = [makeArm(1), makeArm(-1)];
const Y = V(0, 1, 0), _q = new THREE.Quaternion();
function placeSeg(m, a, b) {
  const d = b.clone().sub(a), len = d.length();
  m.position.copy(a).addScaledVector(d, .5);
  m.scale.set(1, len, 1);
  m.quaternion.copy(_q.setFromUnitVectors(Y, d.normalize()));
}
function solveArm(arm, T, pole) {
  const S = arm.S, d0 = T.clone().sub(S);
  const d = Math.min(d0.length(), (arm.l1 + arm.l2) * .995);
  const dir = d0.normalize();
  const a = (arm.l1 ** 2 - arm.l2 ** 2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, arm.l1 ** 2 - a * a));
  const p = pole.clone().normalize(); p.addScaledVector(dir, -p.dot(dir)).normalize();
  const E = S.clone().addScaledVector(dir, a).addScaledVector(p, h);
  const Tc = S.clone().addScaledVector(dir, d);
  placeSeg(arm.up, S, E); placeSeg(arm.fo, E, Tc);
  arm.hand.position.copy(Tc);
}

// ---------- Bip ----------
const bip = new THREE.Group(); scene.add(bip);
const bipBody = new THREE.Group(); bip.add(bipBody);
const mint = mat("#f2843f", { roughness: .55 }), mintD = mat("#c45c25", { roughness: .6 });
const shell = mesh(new THREE.IcosahedronGeometry(.16, 1), mint, 0, 0, 0, bipBody); shell.scale.set(1.12, .95, 1);
const face = mesh(new THREE.CylinderGeometry(.115, .115, .04, 10), mat("#16202e", { roughness: .3 }), 0, -.005, .152, bipBody);
face.rotation.x = Math.PI / 2; face.scale.set(1.1, 1, .8);
const glow = c => new THREE.MeshBasicMaterial({ color: c });
const bipEyes = [], bipHappy = [];
for (const s of [-1, 1]) {
  const e = new THREE.Mesh(new THREE.CapsuleGeometry(.016, .03, 3, 6), glow("#fff1dc")); e.position.set(s * .045, .012, .176); bipBody.add(e); bipEyes.push(e);
  const hp = new THREE.Mesh(new THREE.TorusGeometry(.022, .007, 4, 8, Math.PI), glow("#fff1dc")); hp.position.set(s * .045, .0, .176); hp.visible = false; bipBody.add(hp); bipHappy.push(hp);
}
const bipMouth = new THREE.Mesh(new THREE.CapsuleGeometry(.007, .035, 3, 6), glow("#fff1dc")); bipMouth.rotation.z = Math.PI / 2; bipMouth.position.set(0, -.045, .176); bipBody.add(bipMouth);
for (const s of [-1, 1]) { const ear = mesh(new THREE.CylinderGeometry(.05, .05, .05, 8), mintD, s * .175, 0, 0, bipBody); ear.rotation.z = Math.PI / 2; }
mesh(new THREE.CylinderGeometry(.006, .006, .09, 5), "#33304a", 0, .19, 0, bipBody);
const antBall = new THREE.Mesh(new THREE.IcosahedronGeometry(.024, 0), glow("#ffe08a")); antBall.position.set(0, .245, 0); bipBody.add(antBall);
const bipLight = new THREE.PointLight("#ffb27a", .35, .9, 2); bipLight.position.set(0, -.28, .05); bip.add(bipLight);
const bipShadow = new THREE.Mesh(new THREE.CircleGeometry(.12, 12), new THREE.MeshBasicMaterial({ color: "#2a1a2a", transparent: true, opacity: .25 }));
bipShadow.rotation.x = -Math.PI / 2; scene.add(bipShadow);
const BIP_HOME = V(.6, 1.42, -.05);

// ---------- décor : chambre d'ado, tard le soir ----------
if (SET === "chambre") {
  scene.background = new THREE.Color("#0b0a16");
  scene.fog = new THREE.Fog("#12142e", 6, 15);
  renderer.toneMappingExposure = 1.15;
  // lumières de nuit : ciel bleu, lune, petite lumière de face
  scene.add(new THREE.HemisphereLight("#4b4f9c", "#1a1226", .55));
  const moon = new THREE.DirectionalLight("#8ea6ff", .9); moon.position.set(2.5, 3, -4); scene.add(moon);
  const fillN = new THREE.DirectionalLight("#ffcfa0", .22); fillN.position.set(1, 2, 4); scene.add(fillN);
  nightSky();
  // pièce
  const wallN = mat("#3a3466"), wallS = mat("#332e5c"), wood = mat("#6b4a35"), woodL = mat("#8a6446");
  mesh(new THREE.PlaneGeometry(10, 10), mat("#4a3328"), 0, 0, 0, scene).rotation.x = -Math.PI / 2;
  mesh(box(3.6, 3.2, .12), wallN, -1.25, 1.6, -1.82, scene);           // mur du fond, fenêtre x .55..1.6, y 1.05..2.2
  mesh(box(2.0, 3.2, .12), wallN, 2.6, 1.6, -1.82, scene);
  mesh(box(1.05, 1.05, .12), wallN, 1.075, .525, -1.82, scene);
  mesh(box(1.05, 1.0, .12), wallN, 1.075, 2.7, -1.82, scene);
  const frameW = mat("#e7dccb");
  for (const x of [.55, 1.075, 1.6]) mesh(box(.05, 1.2, .1), frameW, x, 1.625, -1.78, scene);
  for (const y of [1.05, 1.625, 2.2]) mesh(box(1.1, .05, .1), frameW, 1.075, y, -1.78, scene);
  mesh(box(1.2, .04, .18), frameW, 1.075, 1.04, -1.72, scene);
  const lw = mesh(new THREE.PlaneGeometry(6, 3.2), wallS, -2.1, 1.6, 0, scene); lw.rotation.y = Math.PI / 2;
  mesh(new THREE.PlaneGeometry(10, 8), mat("#221d3b"), 0, 3.2, 0, scene).rotation.x = Math.PI / 2;
  // lit, oreillers, couette
  mesh(box(1.08, .32, 2.1), wood, -.35, .16, -.75, scene);
  mesh(box(1.12, .95, .08), wood, -.35, .62, -1.77, scene);
  mesh(box(1.02, .18, 2.0), mat("#e9e4f2"), -.35, .41, -.75, scene);
  for (const x of [-.6, -.1]) { const pl = mesh(box(.46, .14, .32), mat("#f1ecfb"), x, .66, -1.58, scene); pl.rotation.x = -.55; }
  const duvetM = mat("#2b8a8f");
  mesh(box(1.06, .1, 1.5), duvetM, -.35, .55, -.36, scene);
  mesh(box(1.06, .06, .18), mat("#f1ecfb"), -.35, .62, -1.05, scene);
  for (const x of [-.47, -.23]) { const k = mesh(new THREE.IcosahedronGeometry(.16, 1), duvetM, x, .6, -.5, scene); k.scale.set(.75, .5, 2.1); }
  mesh(box(1.06, .08, .3), duvetM, -.35, .47, .45, scene);
  // table de chevet + lampe chaude (lumière principale)
  mesh(box(.46, .55, .42), woodL, -1.2, .275, -1.45, scene);
  mesh(new THREE.CylinderGeometry(.07, .08, .04, 8), mat("#2a2438"), -1.2, .57, -1.45, scene);
  mesh(new THREE.CylinderGeometry(.012, .012, .26, 5), mat("#2a2438"), -1.2, .71, -1.45, scene);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(.17, .2, 10, 1, true), new THREE.MeshStandardMaterial({ color: "#ffcf8f", emissive: "#ff9a3c", emissiveIntensity: 1.1, side: THREE.DoubleSide, flatShading: true }));
  shade.position.set(-1.2, .9, -1.45); scene.add(shade);
  const lamp = new THREE.PointLight("#ffab5c", 5, 4.5, 1.6); lamp.position.set(-1.15, .86, -1.38);
  lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -.002; scene.add(lamp);
  mesh(new THREE.CylinderGeometry(.045, .04, .1, 8), mat("#c96d52"), -1.05, .6, -1.32, scene);
  const phone = mesh(box(.07, .01, .14), mat("#1a1a24"), -1.32, .555, -1.35, scene); phone.rotation.y = .3;
  // guirlande lumineuse au-dessus du lit
  const pts = [];
  for (let i = 0; i <= 24; i++) { const k = i / 24; pts.push(V(-1.3 + k * 1.85, 1.98 - Math.sin(Math.PI * k) * .2 + Math.sin(k * 18) * .015, -1.74)); }
  fairyLights(pts, [.3, .75]);
  // posters dessinés
  const p1 = poster((g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#2a1f5c"); gr.addColorStop(1, "#e2654a"); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = "#ffd166"; g.beginPath(); g.arc(w / 2, h * .42, w * .26, 0, 7); g.fill(); g.strokeStyle = "#1b1330"; g.lineWidth = 6; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(0, h * .62 + i * 18); g.lineTo(w, h * .62 + i * 18); g.stroke(); } }, .55, .8);
  p1.position.set(-2.08, 1.65, -.75); p1.rotation.y = Math.PI / 2; scene.add(p1);
  const p2 = poster((g, w, h) => { g.fillStyle = "#14112a"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffa064"; g.font = "900 92px Consolas, monospace"; g.textAlign = "center"; g.fillText("</>", w / 2, h * .52); g.fillStyle = "#c7a8ff"; g.font = "900 26px 'Segoe UI Black', sans-serif"; g.fillText("SHIP IT", w / 2, h * .78); }, .45, .6);
  p2.position.set(-2.08, 1.55, .25); p2.rotation.y = Math.PI / 2; scene.add(p2);
  const p3 = poster((g, w, h) => { g.fillStyle = "#e8dcc6"; g.fillRect(0, 0, w, h); g.fillStyle = "#2b8a8f"; g.beginPath(); g.moveTo(0, h); g.lineTo(w * .35, h * .45); g.lineTo(w * .6, h * .7); g.lineTo(w * .8, h * .38); g.lineTo(w, h); g.fill(); g.fillStyle = "#e2654a"; g.beginPath(); g.arc(w * .7, h * .25, w * .1, 0, 7); g.fill(); }, .42, .55);
  p3.position.set(-1.45, 1.45, -1.75); scene.add(p3);
  // étagère + livres
  mesh(box(.22, .03, .9), woodL, -1.98, 1.15, -.35, scene);
  { const bc = ["#e2654a", "#ffd166", "#2b8a8f", "#c7a8ff", "#f1ecfb"]; let z = -.75; for (let i = 0; i < 8; i++) { const d = .05 + rnd() * .04, h = .16 + rnd() * .08; mesh(box(.16, h, d), bc[i % bc.length], -1.98, 1.165 + h / 2, z + d / 2, scene); z += d + .008; } }
  // bureau sous la fenêtre, écran allumé, chaise
  mesh(box(1.0, .04, .55), woodL, 1.1, .74, -1.5, scene);
  for (const x of [.64, 1.56]) mesh(box(.04, .72, .5), woodL, x, .36, -1.5, scene);
  mesh(box(.62, .38, .03), mat("#14121e"), 1.1, 1.0, -1.62, scene);
  {
    const c = document.createElement("canvas"); c.width = 256; c.height = 156; const g = c.getContext("2d");
    g.fillStyle = "#0f1430"; g.fillRect(0, 0, 256, 156);
    const cols = ["#8fb3ff", "#c7a8ff", "#ffa064", "#5ce1b9"];
    for (let i = 0; i < 9; i++) { g.fillStyle = cols[i % 4]; g.fillRect(14 + (i % 3) * 12, 14 + i * 15, 60 + ((i * 37) % 120), 7); }
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(.58, .34), new THREE.MeshBasicMaterial({ map: tx })); sc.position.set(1.1, 1.0, -1.603); scene.add(sc);
  }
  const mon = new THREE.PointLight("#6f8cff", .7, 2.2, 2); mon.position.set(1.1, 1.0, -1.35); scene.add(mon);
  mesh(box(.5, .08, .48), mat("#2a2238"), 1.15, .48, -.95, scene);
  mesh(box(.5, .62, .07), mat("#2a2238"), 1.15, .84, -.72, scene);
  const rug = new THREE.Mesh(new THREE.CircleGeometry(.85, 12), mat("#c86b5a")); rug.rotation.x = -Math.PI / 2; rug.position.set(.55, .006, .35); rug.receiveShadow = true; scene.add(rug);
  // Léo assis dans son lit, l'ordinateur sur les genoux (écran tourné vers lui)
  leo.position.set(-.35, .05, -1.22);
  const lap = new THREE.Group(); lap.position.set(0, .64, .44); leo.add(lap);
  mesh(box(.42, .02, .3), "#d9d6e4", 0, .01, 0, lap);
  const lid2 = mesh(box(.42, .28, .015), "#e8e5f2", 0, .15, .15, lap); lid2.rotation.x = .22;
  const stk = new THREE.Mesh(new THREE.CircleGeometry(.045, 8), new THREE.MeshStandardMaterial({ color: "#f2843f", flatShading: true }));
  stk.position.set(0, .16, .175); stk.rotation.x = .22; lap.add(stk);
  const scr = new THREE.PointLight("#9cc3ff", .45, 1.2, 2); scr.position.set(0, .8, .56); leo.add(scr);   // lueur de l'écran, douce
  STACK = V(.02, .62, -.62);
  bipLight.distance = 1.8;
}

// ---------- décor : le bureau de Léo, le soir — mi-bureautique, mi-gamer (même ambiance que la chambre) ----------
if (SET === "bureau") {
  scene.background = new THREE.Color("#0b0a16");
  scene.fog = new THREE.Fog("#12142e", 6, 15);
  renderer.toneMappingExposure = 1.15;
  scene.add(new THREE.HemisphereLight("#4b4f9c", "#1a1226", .55));
  const moon = new THREE.DirectionalLight("#8ea6ff", .9); moon.position.set(2.5, 3, -4); scene.add(moon);
  const fillN = new THREE.DirectionalLight("#ffcfa0", .22); fillN.position.set(1, 2, 4); scene.add(fillN);
  nightSky();
  // pièce : mur du fond avec fenêtre (x .45..1.55, y 1.0..2.2), mur de gauche, plafond, parquet, tapis violet
  const wallN = mat("#3a3466"), wallS = mat("#332e5c"), woodL = mat("#8a6446"), black = mat("#221b2e"), frameW = mat("#e7dccb");
  mesh(new THREE.PlaneGeometry(10, 10), mat("#4a3328"), 0, 0, 0, scene).rotation.x = -Math.PI / 2;
  mesh(box(2.6, 3.2, .12), wallN, -.85, 1.6, -1.9, scene);
  mesh(box(2.0, 3.2, .12), wallN, 2.55, 1.6, -1.9, scene);
  mesh(box(1.1, 1.0, .12), wallN, 1.0, .5, -1.9, scene);
  mesh(box(1.1, 1.0, .12), wallN, 1.0, 2.7, -1.9, scene);
  for (const x of [.45, 1.0, 1.55]) mesh(box(.05, 1.2, .1), frameW, x, 1.6, -1.86, scene);
  for (const y of [1.0, 1.6, 2.2]) mesh(box(1.15, .05, .1), frameW, 1.0, y, -1.86, scene);
  mesh(box(1.25, .04, .18), frameW, 1.0, .99, -1.8, scene);
  const lw = mesh(new THREE.PlaneGeometry(6, 3.2), wallS, -2.1, 1.6, 0, scene); lw.rotation.y = Math.PI / 2;
  mesh(new THREE.PlaneGeometry(10, 8), mat("#221d3b"), 0, 3.2, 0, scene).rotation.x = Math.PI / 2;
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1.15, 12), mat("#3b2a55")); rug.rotation.x = -Math.PI / 2; rug.position.set(-.1, .006, -.6); rug.receiveShadow = true; scene.add(rug);
  // côté bureautique : étagères de classeurs et de livres (bandeau LED violet), plante, tableau de liège à post-it
  for (const y of [1.42, 1.88]) mesh(box(1.3, .03, .24), woodL, -1.3, y, -1.72, scene);
  const bc = ["#c7a8ff", "#ffa064", "#2b8a8f", "#f1ecfb", "#e2654a", "#ffd166"];
  for (const y of [1.435, 1.895]) {
    let x = -1.92;
    for (let i = 0; i < 9; i++) {
      const binder = i % 3 === 0, w = binder ? .07 : .04 + rnd() * .03, h = binder ? .3 : .17 + rnd() * .08;
      mesh(box(w, h, .2), bc[(i + (y > 1.6 ? 2 : 0)) % bc.length], x + w / 2, y + h / 2, -1.72, scene);
      x += w + .012;
    }
  }
  mesh(new THREE.CylinderGeometry(.07, .055, .12, 7), mat("#e9e2d8"), -.85, 1.495, -1.72, scene);
  for (let i = 0; i < 6; i++) { const lf = mesh(new THREE.IcosahedronGeometry(.05 + rnd() * .03, 0), "#3f9b6e", -.85 + (rnd() - .5) * .1, 1.6 + rnd() * .1, -1.72 + (rnd() - .5) * .08, scene); lf.rotation.set(rnd() * 3, rnd() * 3, 0); }
  const led = new THREE.Mesh(box(1.25, .012, .015), new THREE.MeshBasicMaterial({ color: "#a06bff" })); led.position.set(-1.3, 1.862, -1.61); scene.add(led);
  const ledL = new THREE.PointLight("#a06bff", .7, 2.2, 2); ledL.position.set(-1.3, 1.8, -1.45); scene.add(ledL);
  mesh(box(.8, .52, .03), mat("#a9794e"), -.15, 1.88, -1.83, scene);
  const noteC = ["#ffd166", "#ffa064", "#c7a8ff", "#5ce1b9", "#f1ecfb"];
  for (let i = 0; i < 8; i++) {
    const n = new THREE.Mesh(new THREE.PlaneGeometry(.1, .1), mat(noteC[i % noteC.length]));
    n.position.set(-.45 + (i % 4) * .2 + (rnd() - .5) * .04, 1.98 - Math.floor(i / 4) * .2 + (rnd() - .5) * .03, -1.813);
    n.rotation.z = (rnd() - .5) * .3; scene.add(n);
  }
  // affiches sur le mur de gauche : « </> SHIP IT » (comme dans la chambre) et une manette de jeu
  const p2 = poster((g, w, h) => { g.fillStyle = "#14112a"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffa064"; g.font = "900 92px Consolas, monospace"; g.textAlign = "center"; g.fillText("</>", w / 2, h * .52); g.fillStyle = "#c7a8ff"; g.font = "900 26px 'Segoe UI Black', sans-serif"; g.fillText("SHIP IT", w / 2, h * .78); }, .45, .6);
  p2.position.set(-2.08, 1.6, -.75); p2.rotation.y = Math.PI / 2; scene.add(p2);
  const p4 = poster((g, w, h) => {
    g.fillStyle = "#2b8a8f"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#1b1320"; g.beginPath(); g.roundRect(w * .12, h * .36, w * .76, h * .3, h * .14); g.fill();
    g.fillStyle = "#c7a8ff"; g.fillRect(w * .24, h * .48, w * .14, h * .05); g.fillRect(w * .285, h * .435, w * .05, h * .14);
    for (const [x, y, c] of [[.66, .45, "#ffa064"], [.74, .51, "#ffd166"], [.66, .57, "#c7a8ff"], [.58, .51, "#5ce1b9"]]) { g.fillStyle = c; g.beginPath(); g.arc(w * x, h * y, w * .035, 0, 7); g.fill(); }
    g.fillStyle = "#f1ecfb"; g.font = "900 24px 'Segoe UI Black', sans-serif"; g.textAlign = "center"; g.fillText("PLAYER 1", w / 2, h * .85);
  }, .42, .56);
  p4.position.set(-2.08, 1.55, .15); p4.rotation.y = Math.PI / 2; scene.add(p4);
  // le meuble : plateau bois, côtés et panneau avant noirs (le panneau cache le bas de Léo)
  mesh(box(1.6, .05, .7), woodL, -.12, .735, -.42, scene);
  for (const x of [-.9, .66]) mesh(box(.05, .71, .64), black, x, .355, -.42, scene);
  mesh(box(1.62, .62, .03), black, -.12, .42, -.075, scene);
  // côté gamer : tapis de souris à bord lumineux, clavier mécanique rétroéclairé, souris
  mesh(box(.95, .006, .36), mat("#1c1626"), -.1, .763, -.58, scene);
  const ledM = new THREE.MeshBasicMaterial({ color: "#8b5cff" });
  for (const [w, d, x, z] of [[.95, .008, -.1, -.4], [.95, .008, -.1, -.76], [.008, .36, -.575, -.58], [.008, .36, .375, -.58]]) { const e = new THREE.Mesh(box(w, .008, d), ledM); e.position.set(x, .764, z); scene.add(e); }
  mesh(box(.44, .025, .14), mat("#1e1a27"), -.18, .777, -.62, scene);
  for (let r = 0; r < 4; r++) mesh(box(.4, .012, .022), mat("#3a3150"), -.18, .795, -.67 + r * .033, scene);
  const kbGlow = new THREE.Mesh(box(.44, .004, .004), new THREE.MeshBasicMaterial({ color: "#ffa064" })); kbGlow.position.set(-.18, .768, -.549); scene.add(kbGlow);
  mesh(box(.06, .03, .1), mat("#1e1a27"), .17, .78, -.6, scene);
  // grand écran tourné vers Léo (on en voit le dos et l'autocollant), sa lueur bleue sur le visage
  const mon = new THREE.Group(); mon.position.set(-.62, .76, -.64); mon.rotation.y = 2.25; scene.add(mon);
  mesh(box(.24, .015, .16), black, 0, .008, 0, mon);
  mesh(box(.04, .24, .03), black, 0, .13, -.03, mon);
  mesh(box(.68, .4, .035), mat("#14121e"), 0, .44, 0, mon);
  {
    const c = document.createElement("canvas"); c.width = 256; c.height = 150; const g = c.getContext("2d");
    g.fillStyle = "#0f1430"; g.fillRect(0, 0, 256, 150);
    const cols = ["#ffa064", "#c7a8ff", "#8fb3ff", "#5ce1b9"];
    for (let i = 0; i < 8; i++) { g.fillStyle = cols[i % 4]; g.fillRect(14 + (i % 3) * 12, 14 + i * 15, 50 + ((i * 41) % 130), 7); }
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(.64, .36), new THREE.MeshBasicMaterial({ map: tx })); sc.position.set(0, .44, .019); mon.add(sc);
  }
  const stk = new THREE.Mesh(new THREE.CircleGeometry(.05, 8), new THREE.MeshStandardMaterial({ color: "#f2843f", flatShading: true }));
  stk.position.set(0, .48, -.019); stk.rotation.y = Math.PI; mon.add(stk);
  const monL = new THREE.PointLight("#9cc3ff", .55, 1.4, 2); monL.position.set(-.42, 1.15, -.84); scene.add(monL);
  // tour de PC à ventilateurs lumineux, orange et violet
  mesh(box(.22, .46, .36), mat("#16121d"), .55, .99, -.58, scene);
  const fanC = ["#ffa064", "#a06bff", "#ffa064"];
  for (let i = 0; i < 3; i++) { const f = new THREE.Mesh(new THREE.TorusGeometry(.052, .009, 6, 18), new THREE.MeshBasicMaterial({ color: fanC[i] })); f.position.set(.55, .85 + i * .14, -.398); scene.add(f); }
  const pcL = new THREE.PointLight("#b07bff", .5, 1.3, 2); pcL.position.set(.55, 1.0, -.3); scene.add(pcL);
  // lampe de bureau articulée, à gauche comme la lampe de chevet de la chambre (lumière chaude principale)
  mesh(new THREE.CylinderGeometry(.06, .07, .02, 10), black, -.86, .77, -.22, scene);
  const arm1 = mesh(new THREE.CylinderGeometry(.008, .008, 1, 5), black, 0, 0, 0, scene), arm2 = mesh(new THREE.CylinderGeometry(.008, .008, 1, 5), black, 0, 0, 0, scene);
  placeSeg(arm1, V(-.86, .78, -.22), V(-.9, 1.1, -.36)); placeSeg(arm2, V(-.9, 1.1, -.36), V(-.72, 1.16, -.4));
  const shadeB = new THREE.Mesh(new THREE.ConeGeometry(.08, .12, 10, 1, true), new THREE.MeshStandardMaterial({ color: "#ffcf8f", emissive: "#ff9a3c", emissiveIntensity: 1.1, side: THREE.DoubleSide, flatShading: true }));
  shadeB.position.set(-.7, 1.13, -.4); shadeB.rotation.z = .5; scene.add(shadeB);
  const lamp = new THREE.PointLight("#ffab5c", 3.4, 3.2, 1.6); lamp.position.set(-.66, 1.06, -.44);
  lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -.002; scene.add(lamp);
  // tasse, carnet et stylo, casque gamer sur son support (devant, à gauche : il ne masque pas la tour du PC)
  mesh(new THREE.CylinderGeometry(.045, .04, .1, 8), mat("#c96d52"), .3, .81, -.24, scene);
  const nb = mesh(box(.2, .012, .27), mat("#f1ecfb"), -.46, .768, -.22, scene); nb.rotation.y = .25;
  const pen = mesh(new THREE.CylinderGeometry(.006, .006, .16, 5), mat("#ffa064"), -.36, .78, -.2, scene); pen.rotation.set(0, .5, Math.PI / 2);
  const [hx, hz] = [-.7, -.12];
  mesh(new THREE.CylinderGeometry(.05, .055, .015, 10), black, hx, .768, hz, scene);
  mesh(new THREE.CylinderGeometry(.008, .008, .26, 5), black, hx, .9, hz, scene);
  const band = new THREE.Mesh(new THREE.TorusGeometry(.075, .013, 5, 12, Math.PI), mat("#1e1a27")); band.position.set(hx, 1.02, hz); band.rotation.y = Math.PI / 2; scene.add(band);
  for (const s of [-1, 1]) {
    const cup = mesh(new THREE.CylinderGeometry(.045, .045, .035, 10), mat("#1e1a27"), hx, 1.0, hz + s * .075, scene); cup.rotation.x = Math.PI / 2;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.04, .006, 5, 12), new THREE.MeshBasicMaterial({ color: "#ffa064" })); ring.position.set(hx, 1.0, hz + s * .095); scene.add(ring);
  }
  // Léo assis à son bureau, face à nous ; la pile de feuilles devant le clavier
  leo.position.set(-.15, 0, -1.02);
  STACK = V(.08, .762, -.28);
  bipLight.distance = 1.8;
}

// ---------- décors des épisodes suivants : un fichier par pièce (scene/decors/<set>.js) ----------
if (!NIGHT) {
  const kit = { THREE, scene, renderer, camera, tl, W, H, V, Y, mat, mesh, box, rnd, clamp, lerp, smooth, easeOut, easeInOut, backOut, placeSeg,
    poster, fairyLights, nightSky, leo, head, skin, sweater, hairM, dark, arms, bip, bipLight };
  DEC = (await import(`./decors/${SET}.js`)).default(kit);
  leo.position.set(...DEC.leo);
  if (DEC.surf) SURF = DEC.surf;
  if (DEC.stack) STACK = V(...DEC.stack);
}

for (let i = 0; i < 18; i++) { const s = mesh(box(.15, .006, .2), paperMat, STACK.x + (rnd() - .5) * .01, STACK.y + .003 + i * .007, STACK.z, scene); s.rotation.y = (rnd() - .5) * .15; s.visible = i < 3; stack.push(s); }


// ---------- hologramme du rapport ----------
const hc = document.createElement("canvas"); hc.width = 640; hc.height = 460;
const hg = hc.getContext("2d");
const htex = new THREE.CanvasTexture(hc); htex.colorSpace = THREE.SRGBColorSpace;
const holo = new THREE.Mesh(new THREE.PlaneGeometry(.46, .33), new THREE.MeshBasicMaterial({ map: htex, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
holo.position.set(.44, 1.06, .2); holo.rotation.set(-.12, -.28, 0); scene.add(holo);
function rr(x, y, w, h, r) { hg.beginPath(); hg.roundRect(x, y, w, h, r); }
function drawHolo(p) {
  hg.clearRect(0, 0, 640, 460);
  hg.fillStyle = "rgba(38,24,42,.85)"; rr(8, 8, 624, 444, 34); hg.fill();
  hg.lineWidth = 8; hg.strokeStyle = "#ffa064"; rr(8, 8, 624, 444, 34); hg.stroke();
  hg.fillStyle = "#ffa064"; hg.font = "900 40px 'Segoe UI Black', sans-serif"; hg.fillText("RAPPORT", 44, 74);
  hg.fillStyle = "rgba(255,226,200,.75)"; hg.font = "700 28px 'Segoe UI', sans-serif"; hg.fillText("brouillon", 250, 72);
  const bars = [.45, .7, .55, .92];
  bars.forEach((v, i) => {
    const k = easeOut(clamp((p - .1 - i * .12) / .45));
    const bh = 220 * v * k, x = 54 + i * 82;
    hg.fillStyle = i === 3 ? "#ffd166" : "#ffa064"; rr(x, 380 - bh, 56, bh, 10); hg.fill();
  });
  for (let i = 0; i < 4; i++) {
    const k = easeOut(clamp((p - .35 - i * .1) / .35));
    hg.fillStyle = "rgba(255,226,200,.55)"; rr(400, 150 + i * 52, 190 * k * (i === 3 ? .6 : 1), 20, 10); hg.fill();
  }
  const ok = clamp((p - .95) / .15);
  if (ok > 0) {
    hg.globalAlpha = ok; hg.fillStyle = "#ffd166"; hg.beginPath(); hg.arc(560, 380, 42 * backOut(ok), 0, Math.PI * 2); hg.fill();
    hg.strokeStyle = "#16202e"; hg.lineWidth = 10; hg.lineCap = "round"; hg.beginPath(); hg.moveTo(540, 380); hg.lineTo(555, 396); hg.lineTo(582, 364); hg.stroke(); hg.globalAlpha = 1;
  }
  htex.needsUpdate = true;
}

// =====================================================================
//   ANIMATION PILOTÉE PAR LA FEUILLE DE MONTAGE (build/<épisode>/timeline.json)
// =====================================================================
const EV = type => tl.events.filter(e => e.type === type);
const emphs = EV("emph"), fxs = EV("fx"), cardsEv = EV("card"), bannersEv = EV("banner"), chipsEv = EV("chips");
const hookEv = EV("hook")[0] || null, sitesEv = EV("site");
const lineEnd = l => l.start + l.duration;
function lineIndexAt(t) { let i = -1; tl.lines.forEach((l, k) => { if (l.start - .1 <= t) i = k; }); return i; }

// ---------- Claude : places dans le décor ----------
const H0 = leo.position.clone().add(V(0, 1.4, 0));
const SPOTS = DEC
  ? { home: H0.clone().add(V(.6, .05, .36)), near: H0.clone().add(V(.4, -.1, .74)), left: H0.clone().add(V(-.75, .1, .24)), high: H0.clone().add(V(0, .52, -.05)),
      ...Object.fromEntries(Object.entries(DEC.spots || {}).map(([k, v]) => [k, V(...v)])) }
  : SET === "chambre"
  ? { home: V(.25, 1.5, -.85), near: V(.12, 1.3, -.3), left: V(-1.0, 1.55, -.95), high: V(-.3, 1.95, -1.05) }
  : { home: V(.45, 1.45, -.67), near: V(.22, 1.3, -.28), left: V(-.95, 1.5, -.8), high: V(-.2, 1.95, -1.18) };   // bureau
function spotAt(t) {
  let prev = "home", cur = "home", tc = -10, coupe = false;
  for (const s of tl.spots) if (s.t <= t) { prev = cur; cur = s.spot; tc = s.t; coupe = !!s.coupe; }
  const k = coupe ? 1 : easeInOut(clamp((t - tc) / .9));
  const p = SPOTS[prev].clone().lerp(SPOTS[cur], k); p.y += Math.sin(Math.PI * k) * .1;
  return p;
}

// ---------- caméra : plans types calculés à partir des personnages ----------
const LH = leo.position.clone().add(V(0, 1.4, 0));   // tête de Léo
function presetCam(name, C) {
  const s = C.x >= LH.x ? 1 : -1;
  const M = LH.clone().add(C).multiplyScalar(.5);
  const A = (b, x, y, z) => b.clone().add(V(x, y, z));
  if (DEC?.shots?.[name]) return DEC.shots[name](C, LH);   // cadrages propres au décor (objet, animal, ouverture)
  switch (name) {
    case "wide":        return { p0: A(M, .9, .4, 3.1), p1: A(M, .7, .3, 2.7), c0: A(M, 0, -.28, 0), c1: A(M, 0, -.26, 0) };
    case "leo":         return { p0: A(LH, .3, .06, 2.05), p1: A(LH, .25, .04, 1.8), c0: A(LH, .02, -.07, 0), c1: A(LH, .02, -.06, 0) };
    // ouverture : Léo plus bas dans l'image (place pour le titre-accroche au-dessus), puis lent zoom avant
    case "leo_hook":    return { p0: A(LH, .3, .1, 2.6), p1: A(LH, .25, .05, 1.85), c0: A(LH, .02, .03, 0), c1: A(LH, .02, -.07, 0) };
    case "leo_close":   return { p0: A(LH, -.22, .05, 1.45), p1: A(LH, -.18, .04, 1.3), c0: A(LH, 0, -.04, 0), c1: A(LH, 0, -.03, 0) };
    case "leo_card":    return { p0: A(LH, .22, 0, 2.85), p1: A(LH, .18, 0, 2.6), c0: A(LH, .06, -.3, .1), c1: A(LH, .06, -.29, .1) };
    case "claude":      return { p0: A(C, .45 * s, .1, 1.55), p1: A(C, .38 * s, .08, 1.35), c0: A(C, -.18 * s, -.03, -.05), c1: A(C, -.16 * s, -.02, -.05) };
    case "claude_low":  return { p0: A(C, .28 * s, -.36, 1.5), p1: A(C, .24 * s, -.32, 1.35), c0: A(C, -.08 * s, .06, 0), c1: A(C, -.08 * s, .07, 0) };
    case "claude_card": return { p0: A(C, .4 * s, 0, 2.35), p1: A(C, .34 * s, 0, 2.15), c0: A(C, -.26 * s, -.25, -.05), c1: A(C, -.24 * s, -.24, -.05) };
    case "two":         return { p0: A(M, .1, .22, 2.7), p1: A(M, .05, .18, 2.45), c0: A(M, 0, -.12, .15), c1: A(M, 0, -.11, .15) };
    case "two_wide":    return { p0: A(M, .2, .4, 3.2), p1: A(M, .35, .55, 3.7), c0: A(M, 0, -.18, .1), c1: A(M, 0, -.2, .1) };
    case "two_card":    return { p0: A(M, .1, 0, 3.15), p1: A(M, .06, 0, 2.9), c0: A(M, 0, -.31, .15), c1: A(M, 0, -.3, .15) };
    default:            return presetCam("two", C);
  }
}
// Plans sur Léo : Claude ne doit jamais dépasser à moitié d'un bord (une tache noire au bord du cadre).
// On tourne légèrement la caméra pour le sortir du champ ou le faire entrer en entier (le plus petit des deux).
const HALF_W = Math.tan(THREE.MathUtils.degToRad(45 / 2)) * W / H;   // demi-largeur du champ, à 1 m
function claudeSpan(p, c, C, R = .21) {
  const f = c.clone().sub(p).normalize(), right = f.clone().cross(Y).normalize();
  const v = C.clone().sub(p), z = v.dot(f);
  if (z <= .1) return null;
  const x = v.dot(right) / z / HALF_W, r = R / v.length() / HALF_W;   // en demi-largeurs d'écran (bords à -1 et 1)
  return { lo: x - r, hi: x + r, right };
}
function avoidPeek(cam, C, m = .08) {
  const a = claudeSpan(cam.p0, cam.c0, C), b = claudeSpan(cam.p1, cam.c1, C);
  if (!a || !b) return;
  const ok = (lo, hi) => hi <= -1 || lo >= 1 || (lo >= -1 + m && hi <= 1 - m);
  const moves = [
    () => 0,
    s => Math.max(0, 1 + m - s.lo), s => Math.min(0, -1 - m - s.hi),   // sortir à droite / à gauche
    s => Math.min(0, 1 - m - s.hi), s => Math.max(0, -1 + m - s.lo),   // faire entrer en entier
  ];
  let best = null;
  for (const f of moves) {
    const s0 = f(a), s1 = f(b), cost = Math.max(Math.abs(s0), Math.abs(s1));
    if (cost > .6 || !ok(a.lo + s0, a.hi + s0) || !ok(b.lo + s1, b.hi + s1)) continue;
    if (!best || cost < best.cost) best = { s0, s1, cost };
  }
  if (!best || best.cost === 0) return;
  cam.c0.addScaledVector(a.right, -best.s0 * HALF_W * cam.c0.distanceTo(cam.p0));
  cam.c1.addScaledVector(b.right, -best.s1 * HALF_W * cam.c1.distanceTo(cam.p1));
}
const shotCache = new Map();
function updateCamera(t) {
  const PT = window.__portrait;   // mode portrait (scripts/portrait.mjs) : caméra imposée
  if (PT?.cam) {
    camera.fov = PT.cam.fov || 45; camera.updateProjectionMatrix();
    camera.position.set(...PT.cam.p); camera.lookAt(...PT.cam.c);
    return;
  }
  const s = tl.shots.find(s => t >= s.t0 && t < s.t1) || tl.shots[tl.shots.length - 1];
  let cam = shotCache.get(s);
  if (!cam) {
    const C = spotAt(s.t0 + 1.2);
    cam = presetCam(s.preset, C);
    if (s.preset.startsWith("leo")) avoidPeek(cam, C);
    shotCache.set(s, cam);
  }
  const k = easeInOut(clamp((t - s.t0) / Math.max(.5, s.t1 - s.t0)));
  const p = cam.p0.clone().lerp(cam.p1, k), c = cam.c0.clone().lerp(cam.c1, k);
  p.x += Math.sin(t * 1.3) * .012 + Math.sin(t * 2.9) * .005; p.y += Math.sin(t * 1.7 + 1) * .008;
  let fov = 45;
  for (const e of emphs) if (t >= e.t && t < e.t + 2) fov -= 3.5 * Math.exp(-(t - e.t) * 2.5) * smooth(0, .12, t - e.t);
  camera.fov = fov; camera.updateProjectionMatrix();
  camera.position.copy(p); camera.lookAt(c);
}

// ---------- parole ----------
function envOf(line, t) {
  const i = (t - line.start) * tl.fps;
  if (i < 0 || i >= line.env.length - 1) return 0;
  const a = Math.floor(i), f = i - a;
  return lerp(line.env[a], line.env[a + 1], f);
}
const speaking = (who, t) => tl.lines.reduce((m, l) => l.speaker === who && t >= l.start && t <= lineEnd(l) ? Math.max(m, envOf(l, t)) : m, 0);
const isTalking = (who, t) => tl.lines.some(l => l.speaker === who && t >= l.start && t <= lineEnd(l));

// ---------- poses de Léo (cibles des mains en repère local, tête, sourcils, bouche) ----------
const DESK = DEC ? DEC.desk : SET === "chambre"
  ? { hA: [.24, .68, .36], hB: [-.24, .68, .36], pA: [1, -1, 0], pB: [-1, -1, 0] }
  : { hA: [.3, .8, .42], hB: [-.18, .79, .38], pA: [1, -1, 0], pB: [-1, -1, 0] };          // bureau : main sur la souris
const TYPE = DEC ? { ...DEC.desk, ...DEC.type } : SET === "chambre"
  ? { hA: [.11, .69, .4], hB: [-.11, .69, .4], pA: [1, -1, .2], pB: [-1, -1, .2], head: [.34, 0, 0] }
  : { hA: [.08, .8, .4], hB: [-.14, .8, .4], pA: [1, -1, .2], pB: [-1, -1, .2], head: [.12, -.3, 0] };   // bureau : clavier, regard vers l'écran
const P = {
  talk:     { ...DESK, head: [0, 0, 0], lookC: .55, brow: 0, browY: 0, gest: 1 },
  listen:   { ...DESK, head: [0, 0, 0], lookC: .85, brow: -.05, browY: .005, nod: 1 },
  stress:   { hA: DESK.hA, hB: [-.13, 1.53, .1], pA: [1, -1, 0], pB: [-1, .2, .8], head: [.14, -.08, .06], lookC: 0, brow: .32, shake: 1 },
  surprise: { hA: [.3, 1.0, .35], hB: [-.3, 1.0, .35], pA: [1, -1, -.2], pB: [-1, -1, -.2], head: [-.06, 0, 0], lookC: .7, brow: -.28, browY: .028, o: .6 },
  shrug:    { hA: [.45, 1.0, .32], hB: [-.45, 1.0, .32], pA: [1, -1, -.3], pB: [-1, -1, -.3], head: [0, 0, -.06], lookC: .5, brow: .38, browY: .02 },
  type:     { ...TYPE, lookC: 0, brow: -.05, typing: 1 },
  think:    { hA: [.07, 1.25, .2], hB: DESK.hB, pA: [1, -1, .6], pB: [-1, -1, 0], head: [-.06, 0, .08], lookC: .45, brow: .15, browY: .01 },
  watch:    { ...DESK, head: [.12, .4, 0], lookC: 0, brow: -.2, browY: .02, o: .35 },
  happy:    { ...DESK, head: [-.04, 0, .04], lookC: .45, brow: -.1, browY: .01, smile: 1, sway: 1 },
  thumbs:   { hA: [.32, 1.22, .42], hB: DESK.hB, pA: [1, -1.2, -.2], pB: [-1, -1, 0], head: [-.04, 0, .06], lookC: .25, brow: -.12, browY: .012, smile: 1, thumb: 1 },
  point:    { hA: [.55, 1.15, .3], hB: DESK.hB, pA: [1, -1, -.2], pB: [-1, -1, 0], head: [0, 0, 0], lookC: .8, brow: -.05, browY: .01 },
  // la tête dans les mains, penché (désespoir) ; renversé, les mains derrière la tête (soulagement)
  desespoir: { hA: [.2, 1.43, .1], hB: [-.2, 1.43, .1], pA: [1, -.3, .7], pB: [-1, -.3, .7], head: [.28, 0, 0], lookC: 0, brow: .38, shake: .4 },
  relax:    { hA: [.17, 1.5, -.13], hB: [-.17, 1.5, -.13], pA: [1, .4, -.3], pB: [-1, .4, -.3], head: [-.16, 0, 0], lookC: .35, brow: -.1, browY: .012, smile: 1 },
  // sourire face à nous, sans geste (mains posées)
  sourire:  { ...DESK, head: [-.03, 0, .03], lookC: .2, brow: -.1, browY: .01, smile: 1 },
  // la main levée vers Claude pour le présenter, avec le sourire
  montre:   { hA: [.46, 1.3, .3], hB: DESK.hB, pA: [1, -1.2, -.2], pB: [-1, -1, 0], head: [0, 0, .04], lookC: .5, brow: -.12, browY: .012, smile: 1 },
  // épisodes 3 et suivants
  indigne:  { ...DESK, hA: [.44, 1.16, .3], hB: [-.44, 1.16, .3], pA: [1, -1, -.3], pB: [-1, -1, -.3], head: [-.05, 0, 0], lookC: .6, brow: .34, browY: .022, o: .75, yeux: .25 },
  fige:     { ...DESK, head: [0, 0, 0], lookC: .8, brow: -.1, browY: .02, yeux: .35 },
  facepalm: { ...DESK, hA: [.045, 1.45, .225], pA: [.9, -1.6, .1], head: [.16, 0, .03], lookC: 0, brow: .25, plisse: 1 },
  bras:     { ...DESK, hA: [-.15, 1.0, .255], hB: [.15, .95, .235], pA: [1, -.7, .25], pB: [-1, -.7, .25], head: [.02, 0, .05], lookC: .6, brow: -.12 },
  hanches:  { ...DESK, hA: [.29, .72, .08], hB: [-.29, .72, .08], pA: [1, .1, -.5], pB: [-1, .1, -.5], head: [0, 0, 0], lookC: .6, brow: -.05 },
  recul:    { ...DESK, hA: [.24, 1.14, .36], hB: [-.24, 1.14, .36], pA: [1, -.8, 0], pB: [-1, -.8, 0], head: [-.12, 0, 0], lookC: .75, brow: -.3, browY: .03, o: .6, yeux: .35, lean: -.12 },
  victoire: { ...DESK, hA: [.36, 1.55, .14], hB: [-.36, 1.55, .14], pA: [1, -.6, -.1], pB: [-1, -.6, -.1], head: [-.1, 0, 0], lookC: .3, brow: -.14, browY: .016, smile: 1, sway: .6 },
};
if (DEC?.poses) for (const [k, v] of Object.entries(DEC.poses)) P[k] = { ...DESK, head: [0, 0, 0], lookC: .5, ...v };   // postures propres au lieu
const KEYS = ["hA", "hB", "pA", "pB", "head", "lookC", "brow", "browY", "smile", "o", "gest", "nod", "shake", "typing", "sway", "thumb",
  "lean", "tilt", "yeux", "plisse", "mache", ...(DEC?.cles || [])];   // penché avant/arrière, penché de côté, yeux ronds, yeux fermés, il mâche
function poseAt(t) {
  const fixed = window.__portrait?.pose && P[window.__portrait.pose];   // mode portrait : posture imposée
  if (fixed) return Object.fromEntries(KEYS.map(k => [k, fixed[k] ?? (Array.isArray(P.talk[k]) ? P.talk[k] : 0)]));
  let i = 0; while (i + 1 < tl.poses.length && t >= tl.poses[i + 1].t) i++;
  const cur = P[tl.poses[i].pose] || P.talk, prev = P[tl.poses[Math.max(0, i - 1)].pose] || P.talk;
  const w = i === 0 ? 1 : smooth(0, .3, t - tl.poses[i].t);
  const out = {};
  for (const k of KEYS) {
    const a = prev[k] ?? (Array.isArray(cur[k]) ? cur[k] : 0), b = cur[k] ?? (Array.isArray(a) ? a : 0);
    out[k] = Array.isArray(b) ? b.map((v, j) => lerp(a[j], v, w)) : lerp(a, b, w);
  }
  return out;
}
// état du décor (champ "decor" d'une réplique) : { nom, t (début), avant (nom précédent) }
function etatAt(t) {
  let cur = { nom: "", t: -99, avant: "" };
  for (const e of tl.decor || []) if (e.t <= t) cur = { nom: e.etat, t: e.t, avant: cur.nom };
  return cur;
}
const moodAt = t => { let m = "normal"; for (const e of tl.moods) if (e.t <= t) m = e.mood; return m; };

// ---------- effet « rapport » : feuilles + hologramme ----------
const flyers = [];
for (const fx of fxs) for (let k = 0; k < 7; k++) {
  const f = mesh(box(.13, .004, .17), paperMat, 0, 0, 0, scene); f.visible = false;
  flyers.push({ m: f, fx, t0: fx.t + .12 + k * .09, spin: (rnd() - .5) * 8, off: V((rnd() - .5) * .3, 0, (rnd() - .5) * .2) });
}

// ---------- DOM ----------
const $ = id => document.getElementById(id);
const speakerEl = $("speaker"), lineEl = $("line"), chipsEl = $("chips"), outroEl = $("outro");
const cardDoneEl = $("cardDone");
const bannerEl = $("banner"), cardEl = $("card"), cardRowsEl = $("cardRows"), cardReplyEl = $("cardReply"), cardReplyTxt = $("cardReplyTxt");
$("outroKicker").textContent = tl.outro.kicker || ""; $("outroTitle").textContent = tl.outro.title || "";
$("outroNext").textContent = tl.outro.next || ""; if (!tl.outro.next) $("outroNext").style.display = "none";
const COLORS = Object.fromEntries(Object.entries(tl.speakers).map(([k, v]) => [k, v.color]));
const NAMES = Object.fromEntries(Object.entries(tl.speakers).map(([k, v]) => [k, v.label]));
const MAX_CHARS = 15;
for (const l of tl.lines) {
  l.chunks = []; let c = null;
  for (const w of l.words) {
    if (!c || (c.text.length + 1 + w.text.length > MAX_CHARS)) { c = { words: [], text: "", start: w.start }; l.chunks.push(c); }
    c.words.push(w); c.text += (c.text ? " " : "") + w.text;
    if (/[,.…?!:]$/.test(w.text)) c = null;
  }
}
let shownChunk = null, wordEls = [];
function updateSubs(t) {
  let cur = null;
  for (const l of tl.lines) if (t >= l.start - .08 && t < tl.outroStart) cur = l;
  if (cur && t > lineEnd(cur) + .55) cur = null;
  if (hookEv && t < hookEv.t1) cur = null;   // pendant le titre-accroche, pas de sous-titres
  let chunk = null;
  if (cur) { const lt = t - cur.start; for (const c of cur.chunks) if (lt >= c.start - .04) chunk = c; if (!chunk) chunk = cur.chunks[0]; }
  if (chunk && hookEv && cur.start + chunk.start < hookEv.t1) chunk = null;   // ce qui a été dit sous le titre n'est pas réaffiché
  if (chunk !== shownChunk) {
    shownChunk = chunk; lineEl.innerHTML = ""; wordEls = [];
    if (chunk) chunk.words.forEach(w => { const s = document.createElement("span"); s.className = "w"; s.textContent = w.text; lineEl.appendChild(s); wordEls.push(s); lineEl.append(" "); });
  }
  if (!cur || !chunk) { speakerEl.style.opacity = 0; return; }
  const lt = t - cur.start, k = clamp((t - cur.start + .08) / .15);
  speakerEl.textContent = NAMES[cur.speaker]; speakerEl.style.background = COLORS[cur.speaker];
  speakerEl.style.opacity = k; speakerEl.style.transform = `translateY(${(1 - k) * 10}px)`;
  let active = -1;
  chunk.words.forEach((w, i) => { if (lt >= w.start - .04) active = i; });
  lineEl.style.transform = `scale(${(1 + .08 * Math.exp(-Math.max(0, lt - chunk.start) * 12)).toFixed(3)})`;
  wordEls.forEach((el, i) => {
    const vis = i <= active;
    el.classList.toggle("hidden", !vis);
    const sc = vis ? 1 + .2 * Math.exp(-Math.max(0, lt - chunk.words[i].start) * 14) : 1;
    el.style.transform = `scale(${sc.toFixed(3)})`;
    el.style.color = i === active && lt < cur.duration + .1 ? COLORS[cur.speaker] : "#fff";
  });
}
function updateBanner(t) {
  const b = bannersEv.find(e => t >= e.t0 && t < e.t1 + .2);
  if (!b || t >= tl.outroStart) { bannerEl.style.opacity = 0; return; }
  $("bannerK").textContent = b.kicker; $("bannerT").textContent = b.title;
  const kin = clamp((t - b.t0) / .28), kout = clamp((t - b.t1) / .2);
  bannerEl.style.opacity = (Math.min(1, kin * 1.5) * (1 - kout)).toFixed(3);
  bannerEl.style.transform = `translateY(${((1 - easeOut(kin)) * -30).toFixed(1)}px) scale(${(.85 + .15 * backOut(kin)).toFixed(3)})`;
}
const cardDom = new Map();
function updateCard(t) {
  const c = cardsEv.find(e => t >= e.t0 && t < e.t1 + .3);
  if (!c) { cardEl.style.opacity = 0; return; }
  let dom = cardDom.get(c);
  if (!dom) {
    cardRowsEl.innerHTML = "";
    dom = c.rows.map(r => {
      const row = document.createElement("div"); row.className = "row";
      const lab = document.createElement("span"); lab.className = "lab"; lab.textContent = r.label;
      const txt = document.createElement("span"); txt.className = "txt" + (r.mono || /^\//.test(r.text) ? " mono" : "");
      row.append(lab, txt); cardRowsEl.appendChild(row); return { row, txt, r, last: "" };
    });
    cardDom.clear(); cardDom.set(c, dom);
    $("cardTitle").textContent = c.title;
  }
  const rep = c.replies.find(r => t >= r.t && t < r.t1);
  const shown = dom.filter(d => t >= d.r.t), keep = rep ? 1 : 3;
  const folded = shown.slice(0, Math.max(0, shown.length - keep));
  const doneHtml = folded.map(d => '<span class="ok">✓ ' + escapeHtml(d.r.label) + '</span>').join("");
  if (doneHtml !== cardDoneEl.dataset.html) { cardDoneEl.innerHTML = doneHtml; cardDoneEl.dataset.html = doneHtml; }
  cardDoneEl.style.display = folded.length ? "flex" : "none";
  for (const d of dom) {
    const vis = t >= d.r.t && !folded.includes(d);
    d.row.style.display = vis ? "flex" : "none";
    if (!vis) continue;
    const k = clamp((t - d.r.t) / d.r.dur), n = Math.round(d.r.text.length * k);
    const html = escapeHtml(d.r.text.slice(0, n)) + (k < 1 ? '<span class="caret"></span>' : "");
    if (html !== d.last) { d.txt.innerHTML = html; d.last = html; }
  }
  cardReplyEl.style.display = rep ? "block" : "none";
  if (rep) {
    const k = clamp((t - rep.t) / rep.dur), n = Math.round(rep.text.length * k);
    cardReplyTxt.innerHTML = escapeHtml(rep.text.slice(0, n)) + (k < 1 ? '<span class="caret"></span>' : "");
  }
  const kin = clamp((t - c.t0) / .3), kout = clamp((t - c.t1) / .25);
  const h = cardEl.offsetHeight, sc = Math.min(1, 570 / Math.max(1, h));
  cardEl.style.opacity = (kin * (1 - kout)).toFixed(3);
  cardEl.style.transform = `translateY(${((1 - easeOut(kin)) * 40 + kout * 30).toFixed(1)}px) scale(${(sc * (.96 + .04 * easeOut(kin))).toFixed(4)})`;
}
const escapeHtml = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const chipDom = new Map();
function updateChips(t) {
  const ev = chipsEv.find(e => t >= e.t0 - .05 && t < e.t1 + .3);
  if (!ev) { chipsEl.style.opacity = 0; return; }
  let els = chipDom.get(ev);
  if (!els) {
    chipsEl.innerHTML = "";
    els = ev.items.map((it, k) => { const el = document.createElement("div"); el.className = "chip"; el.innerHTML = `<i>${k + 1}</i>${escapeHtml(it.text)}`; chipsEl.appendChild(el); return el; });
    chipDom.clear(); chipDom.set(ev, els);
  }
  chipsEl.style.opacity = (1 - clamp((t - ev.t1) / .25)).toFixed(3);
  ev.items.forEach((it, k) => {
    const a = t - it.t, el = els[k];
    if (a < 0) { el.style.opacity = 0; return; }
    const kk = clamp(a / .3);
    el.style.opacity = 1;
    el.style.transform = `translateY(${((1 - easeOut(kk)) * 40).toFixed(1)}px) scale(${(.6 + .4 * backOut(kk)).toFixed(3)})`;
  });
}
function updateOutro(t) {
  const o = clamp((t - tl.outroStart) / .35);
  outroEl.style.opacity = o;
  outroEl.querySelector(".box").style.transform = `scale(${(.85 + .15 * backOut(o)).toFixed(3)})`;
  $("subs").style.opacity = 1 - o;
}

// ---------- titre-accroche : entièrement visible dès la première image (qui sert aussi de couverture) ----------
const hookEl = $("hook");
if (hookEv) {
  $("hookK").textContent = hookEv.kicker; $("hookK").style.display = hookEv.kicker ? "" : "none";
  $("hookT").innerHTML = escapeHtml(hookEv.title).replace(/\*([^*]+)\*/g, "<em>$1</em>").replace(/\n/g, "<br>");
  $("hookS").textContent = hookEv.sub; $("hookS").style.display = hookEv.sub ? "" : "none";
  // titre trop large : lettres un peu plus petites, pour garder une marge sur les côtés
  const h1 = $("hookT"); h1.style.display = "inline-block"; h1.style.whiteSpace = "nowrap";
  const larg = h1.offsetWidth; h1.style.display = h1.style.whiteSpace = "";
  if (larg > 900) h1.style.fontSize = Math.floor(104 * 900 / larg) + "px";
}
function updateHook(t) {
  if (!hookEv || t >= hookEv.t1 + .2) { hookEl.style.opacity = 0; return; }
  const kout = easeOut(clamp((t - hookEv.t1) / .2));
  const grow = 1 + .035 * clamp(t / Math.max(.1, hookEv.t1));   // léger zoom pendant l'accroche
  hookEl.style.opacity = (1 - kout).toFixed(3);
  hookEl.style.transform = `translateY(${(-50 * kout).toFixed(1)}px) scale(${(grow * (1 - .12 * kout)).toFixed(4)})`;
}

// ---------- l'écran de l'épisode (videos/<épisode>/ecran.html) : « avant » se construit au fil des mots ----------
// data-step="k" : l'élément apparaît sur le k-ième mot de "steps" ; data-anim="fade" : fondu seul (sinon il « saute ») ;
// data-stagger : écart entre les éléments d'une même étape (0,1 s par défaut).
// Une page .apres balaie l'« avant » (0,45 s puis 0,7 s, instants repris par les bruitages de scripts/music.mjs).
const siteEl = $("site");
if (sitesEv.length) {
  const r = await fetch(`/videos/${encodeURIComponent(EP)}/ecran.html`);
  siteEl.innerHTML = (r.ok ? await r.text() : "") + '<div class="wipe"></div>';
}
const siteApres = siteEl.querySelector(".apres"), siteWipe = siteEl.querySelector(".wipe");
const stepEls = [...siteEl.querySelectorAll("[data-step]")].map(el => ({ el, step: +el.dataset.step, anim: el.dataset.anim || "pop", stagger: +(el.dataset.stagger || .1) }));
{ const rank = {}; for (const s of stepEls) { rank[s.step] = (rank[s.step] ?? -1) + 1; s.delay = rank[s.step] * s.stagger; } }
function updateSite(t) {
  const e = sitesEv.find(e => t >= e.t0 && t < e.t1 + .3);
  if (!e) { siteEl.style.opacity = 0; return; }
  const kin = clamp((t - e.t0) / .3), kout = clamp((t - e.t1) / .25);
  siteEl.style.opacity = (kin * (1 - kout)).toFixed(3);
  siteEl.style.transform = `translateY(${((1 - easeOut(kin)) * 40 + kout * 30).toFixed(1)}px) scale(${(.96 + .04 * easeOut(kin)).toFixed(4)})`;
  // étapes de l'« avant » (déjà toutes visibles quand on montre l'« après »)
  const stepAt = k => e.variant === "avant" ? (e.steps[k] ?? e.t0 + .4 + k * .7) : -1e9;
  for (const s of stepEls) {
    const a = clamp((t - stepAt(s.step) - s.delay) / .3);
    s.el.style.opacity = a.toFixed(3);
    if (s.anim === "pop") s.el.style.transform = `translateY(${((1 - easeOut(a)) * 30).toFixed(1)}px) scale(${(.85 + .15 * backOut(a)).toFixed(3)})`;
  }
  if (siteApres) {
    const w = e.variant === "apres" ? clamp((t - e.t0 - .45) / .7) : 0, ww = easeInOut(w);
    siteApres.style.clipPath = `inset(0 ${(100 - ww * 100).toFixed(2)}% 0 0)`;
    siteWipe.style.opacity = w > 0 && w < 1 ? 1 : 0;
    siteWipe.style.left = `${(ww * 100).toFixed(2)}%`;
  }
}

// ---------- image à l'instant t ----------
const tmpA = V(0, 0, 0), tmpB = V(0, 0, 0), tmpC = V(0, 0, 0);
function renderAt(t) {
  updateCamera(t);
  const li = lineIndexAt(t), line = tl.lines[Math.max(0, li)];

  // Claude : position, arrivée, regard
  const PT = window.__portrait;   // mode portrait : place, orientation et humeur de Claude imposées
  const base = PT?.claude ? V(...PT.claude) : spotAt(t);
  const inK = tl.claudeIn > 0 ? clamp((t - tl.claudeIn) / .55) : 1;
  const pos = inK < 1 ? V(1.6, 2.5, .4).lerp(base, backOut(inK)) : base.clone();
  const talkB = speaking("claude", t), mood = PT?.mood || moodAt(t);
  pos.y += Math.sin(t * 2.4) * .03 + talkB * .02;
  if (mood === "happy") pos.y += Math.abs(Math.sin(t * 5)) * .025;
  bip.position.copy(pos);
  bip.visible = tl.claudeIn <= 0 || t >= tl.claudeIn;
  bip.scale.setScalar(inK < 1 ? .4 + .6 * backOut(inK) : 1);
  const facing = i => { const l = tl.lines[i]; if (!l) return .55; return l.speaker === "claude" ? .22 : .7; };
  const yawSign = LH.x < pos.x ? -1 : 1;
  const fw = li >= 0 ? lerp(facing(li - 1), facing(li), smooth(0, .35, t - line.start + .1)) : .55;
  let spin = 0; for (const fx of fxs) spin += smooth(fx.t, fx.t + .7, t) * Math.PI * 2;
  bip.rotation.y = PT?.claudeYaw != null ? PT.claudeYaw : yawSign * fw * 1.1 + spin - (inK < 1 ? (1 - inK) * 2 : 0);
  bip.rotation.z = Math.sin(t * 1.9) * .06; bip.rotation.x = Math.sin(t * 1.3) * .04;
  bipBody.scale.set(1 + talkB * .05, 1 - talkB * .04, 1 + talkB * .05);
  const bBlink = ((t + 1.1) % 2.7) < .1 ? .15 : 1;
  const eyeK = { think: .45, blase: .4 }[mood] ?? 1;   // « blasé » : paupières mi-closes, pince-sans-rire
  bipEyes.forEach(e => { e.visible = mood !== "happy"; e.scale.set(mood === "blase" ? 1.15 : 1, bBlink * eyeK * (1 + talkB * .25), 1); });
  bipHappy.forEach(e => e.visible = mood === "happy");
  bipMouth.scale.set(1 + talkB * .6, 1 + talkB * 2.5, 1);
  antBall.scale.setScalar(1 + .35 * Math.max(0, Math.sin(t * (mood === "think" ? 12 : 6))) + talkB * .4);
  bipLight.intensity = NIGHT || DEC?.nuit ? .8 + talkB * .7 : .12 + talkB * .22;   // de jour, sa lueur est discrète
  const over = SURF && pos.x > SURF.x0 && pos.x < SURF.x1 && pos.z > SURF.z0 && pos.z < SURF.z1;
  bipShadow.position.set(pos.x, over ? SURF.y : DEC?.sol ?? .01, pos.z);
  bipShadow.visible = bip.visible;
  bipShadow.material.opacity = Math.max(.05, .22 - (pos.y - 1.4) * .2);

  // Léo
  const pose = poseAt(t), talkL = speaking("leo", t), leoLine = isTalking("leo", t);
  const breath = Math.sin(t * 2.2) * .006;
  if (DEC) {   // buste penché (avant/arrière, côté) autour du bassin : les jambes et les meubles ne bougent pas
    const a = pose.lean, b = pose.tilt, ph = .56, [lx, ly, lz] = DEC.leo;
    leo.rotation.set(a, DEC.yaw || 0, b);
    leo.position.set(lx + ph * Math.sin(b), ly + ph * (1 - Math.cos(a) * Math.cos(b)), lz - ph * Math.sin(a));
  }
  torso.scale.set(1 + breath, 1, 1 + breath);
  const yawC = clamp(Math.atan2(pos.x - LH.x, pos.z - LH.z), -.75, .75);
  let [hx, hy, hz] = pose.head;
  hy += pose.lookC * yawC;
  hy += Math.sin(t * 3.2) * .12 * pose.shake;
  hy += Math.sin(t * 1.4) * .1 * pose.sway;
  if (isTalking("claude", t)) hx += Math.max(0, Math.sin(t * 5.5)) * .05 * pose.nod;
  head.rotation.set(hx + talkL * .05 * Math.sin(t * 17), hy, hz);
  head.position.y = 1.4 + talkL * .008 + breath;
  const blink = ((t + .4) % 3.1) < .12 ? .1 : 1;
  eyes.forEach(e => { e.scale.y = 1.25 * blink * (1 - .88 * pose.plisse) * (1 + .5 * pose.yeux); e.scale.x = 1 + .35 * pose.yeux; });
  brows.forEach((b, i) => { const s = i ? 1 : -1; b.rotation.z = -s * pose.brow; b.position.y = .095 + pose.browY; });
  const open = Math.max(talkL, pose.o * .6, pose.mache * (.12 + .12 * Math.sin(t * 11)));
  mouth.scale.set(1 + pose.o * .1 + pose.smile * .25 * talkL, 1 + open * 3.2, 1);
  mouth.visible = !(pose.smile > .5 && talkL < .05);
  smile.visible = pose.smile > .5 && talkL < .05;
  const gestK = leoLine ? Math.max(0, Math.sin((t - line.start) * 2.3)) * pose.gest : 0;
  arms.forEach(a => {
    const T = tmpA.set(...(a.side > 0 ? pose.hA : pose.hB)), pole = tmpB.set(...(a.side > 0 ? pose.pA : pose.pB));
    if (a.side > 0 && gestK > 0) { T.y += .16 * gestK; T.z += .06 * gestK; T.x += .06 * gestK; }
    if (DEC && (pose.lean || pose.tilt)) {   // main posée sur un meuble : elle ne suit pas le buste qui se penche
      const w = smooth(1.0, .86, T.y);
      if (w > 0) T.lerp(tmpC.set(DEC.leo[0], DEC.leo[1], DEC.leo[2]).add(T).sub(leo.position).applyQuaternion(_q.copy(leo.quaternion).invert()), w);
    }
    if (pose.typing > .3) T.y += Math.abs(Math.sin(t * 17 + a.side * 1.7)) * .014 * pose.typing;
    else if (T.y < .9) { T.x += Math.sin(t * 9 + a.side) * .006; T.y += Math.max(0, Math.sin(t * 11 + a.side * 2)) * .005; }
    solveArm(a, T.clone(), pole.clone());
    a.thumb.visible = a.side > 0 && pose.thumb > .5;
  });

  // effet « rapport »
  let landed = 0;
  flyers.forEach(f => {
    const k = (t - f.t0) / .55;
    f.m.visible = k >= 0 && k < 1;
    if (k >= 1) landed++;
    if (!f.m.visible) return;
    const from = spotAt(f.fx.t), e = easeInOut(k);
    const target = STACK.clone().add(V(0, .03 + (3 + landed) * .007, 0));
    const p = from.clone().add(f.off.clone().multiplyScalar(1 - e)).lerp(target, e);
    p.y += Math.sin(Math.PI * k) * .35;
    f.m.position.copy(p); f.m.rotation.set(f.spin * k, f.spin * .5 * k, f.spin * .3 * k * (1 - k));
  });
  stack.forEach((s, i) => s.visible = (!DEC || !!DEC.stack) && i < 3 + landed * 2);
  const fxNow = fxs.find(fx => t >= fx.t && t < fx.t + fx.hold + .4);
  holo.visible = !!fxNow;
  if (fxNow) {
    const hk = clamp((t - (fxNow.t + .1)) / .35) * (1 - smooth(fxNow.t + fxNow.hold, fxNow.t + fxNow.hold + .35, t));
    const at = spotAt(fxNow.t);
    holo.position.set(at.x - .16, at.y - .36 + Math.sin(t * 1.6) * .01, at.z + .25);
    holo.scale.setScalar(Math.max(.01, backOut(hk)));
    holo.material.opacity = .75 + .2 * Math.sin(t * 9);
    drawHolo(clamp((t - (fxNow.t + .25)) / 1.1));
  }

  if (DEC?.update) DEC.update(t, { claude: pos, talkL, talkB, pose, etat: etatAt(t) });   // météo, objets et animaux du décor
  if (PT?.only) {   // mode portrait sans décor : "claude" (Claude seul) ou "duo" (Léo et Claude), fond uni (bg) ou transparent
    scene.background = PT.bg ? new THREE.Color(PT.bg) : null; scene.fog = null;
    const keep = PT.only === "duo" ? [bip, leo] : [bip];
    for (const o of scene.children) if (!keep.includes(o) && !o.isLight) o.visible = false;
    if (!scene.userData.portraitLight) {   // hors du décor, il lui faut une lumière de face douce
      const k = new THREE.DirectionalLight("#fff3e6", 2.2); k.position.set(1.2, 3, 3); scene.add(k);
      scene.add(new THREE.AmbientLight("#ffe9dc", .7)); scene.userData.portraitLight = true;
    }
  }
  renderer.render(scene, camera);
  updateSubs(t); updateBanner(t); updateCard(t); updateChips(t); updateHook(t); updateSite(t); updateOutro(t);
}

window.renderAt = renderAt;
window.timeline = tl;
// contrôle du cadrage (render.mjs --cadrage) : où Claude apparaît à l'image, en pixels, à l'instant t
window.framingAt = t => {
  updateCamera(t); camera.updateMatrixWorld();
  const s = tl.shots.find(s => t >= s.t0 && t < s.t1) || tl.shots[tl.shots.length - 1];
  const c = spotAt(t); c.y += Math.sin(t * 2.4) * .03;
  const p = c.clone().project(camera);
  const r = .21 / (c.distanceTo(camera.position) * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) * H / 2;
  return { shot: s.preset, cx: (p.x + 1) / 2 * W, cy: (1 - p.y) / 2 * H, r, behind: p.z > 1 };
};
renderAt(0);
await document.fonts.ready;
window.__ready = true;
