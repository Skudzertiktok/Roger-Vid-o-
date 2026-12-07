// ===========================================================================================================
// Module m5_nuit — épisode 3, fenêtre 44 → 62.5 s : neige, crépuscule, allumage du phare, faisceau, fin en boucle.
// Plans de scene3.js : fin de S8 (44 → 46, recul vers le plan héros), S9 (46 → 55, contre-plongée sur la lanterne,
// lentille à ~51 % de la hauteur), S10 (55 → 62.5, orbite et recul jusqu'au cadre de boucle).
//
//   44.00 → 55.0  neige : InstancedMesh de 480 icosaèdres (0 → 140 flocons à 46, 300 à 50, 480 à 55), chute en boucle
//          et balancement en formules fermées ; teinte par flocon (jour, or, rose, bleu nuit), réchauffée dans le
//          faisceau (or pâle, au-dessus du seuil de bloom) et près des fenêtres, lanternes et guirlande (ambre).
//   46.80  le poêle s'allume ; 46.90 → fin  fumée du tuyau (14 icosaèdres qui montent, gonflent et s'effacent)
//   47.40 → 48.35  16 stalactites poussent sous le bord du plancher de la galerie, de gauche à droite, éclat à la pointe
//   50.30  disjoncteur ; 50.35 éclair de la lampe, 50.42 noir, 50.60 faible, 50.75 pleine (+ PointLight chaude)
//   51.00  le faisceau apparaît (2 cônes opposés additifs, cœur, dégradé par sommets) ; vitesse 0 → 60°/s à 52.0 ;
//          phase calculée pour qu'un faisceau vise EXACTEMENT la caméra de 62.3 (cadre de boucle), inclinaison
//          comprise. Halo sur la lentille à chaque passage vers la caméra (instants calculés au build).
//   51.40  corne de brume
//   52.20 / 52.50 / 52.80 / 53.10  fenêtres w1 → w4 (.12 → 1.2) + 2 PointLight ambrées
//   53.40  lanternes de la porte (+ 1 PointLight), perles de la couronne .15 s après  *retardé si la porte n'est pas
//          dans le cadre (voir retime() ; avec les plans actuels : ~59.2)
//   53.70 → 54.80  chenillard de la guirlande du haut vers le bas (+ 1 PointLight)
//   54.90  boules et étoile du petit sapin            *retardé si le sapin n'est pas dans le cadre (~59.7)
//   55.60  lanterne de la barque                      *retardé si la barque n'est pas dans le cadre
//   62.30  le faisceau vise l'objectif : éclat, voile chaud qui s'élargit en fondu vers le blanc (62.22 → 62.47)
//          pour masquer la coupe de la boucle (l'image 0 est un ciel de jour très clair)
//
// Lumières : 5 PointLight créées au build à intensité 0 (lampe, fenêtres ×2, porte, guirlande), sans ombre.
// Registre lu (toujours avec une garde) : SH.SHOTS (caméra), SH.pipeTop, SH.galleryFloor (m3), SH.lensMat,
// SH.bulbMat, SH.paneMat (m3) ; SH.winGlassMats, SH.doorLanternMats, SH.garlandBulbMats, SH.baubleMats, SH.starMat,
// SH.boatLanternMat, SH.wreathMat (m4). m5 écrit chaque image l'emissiveIntensity de ces matériaux (valeur de base du build avant
// 50.3 s, puis l'allumage). Tout est une fonction pure de t ; hasard : R() au build (après setSeed) ou hr().
// ===========================================================================================================
import { THREE, scene, M, ev, clamp, lerp, sm, lin, eOut, eInOut, backOut, hr, R, setSeed, V, C, colAt } from "../core.js";
import { SH, COL, LANTERN, GALLERY, WINS, HILL, ISL, PINES, BOAT, rAt, APO, DEG, nightK, pointLight } from "./layout.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const TAU = Math.PI * 2;
const LENS = V(0, LANTERN.lensY, 0);
const _m4 = new THREE.Matrix4(), _c = new THREE.Color(), _v = new THREE.Vector3(), _ax0 = new THREE.Vector3(), _ax1 = new THREE.Vector3();

// ---------------------------------------------------------------- horaires (s)
const T = {
  t0: 44.0, snow: 44.0,
  stove: 46.8, smoke: 46.9, smokeP: 3.1,
  ice: 47.4, iceDt: .047, iceD: .25,          // 16 stalactites : 47.40 → 48.35
  breaker: 50.3, flash: [50.35, 50.42], dim: 50.6, full: 50.75,
  beam: 51.0, beamD: .5, spin0: 51.0, spin1: 52.0,
  horn: 51.4,
  win: [52.2, 52.5, 52.8, 53.1],
  door: 53.4,
  chase0: 53.7, chase1: 54.8,
  xmas: 54.9,
  boat: 55.6,
  loop: 62.3,
};
const NOM = { door: T.door, xmas: T.xmas, boat: T.boat };

// ---------------------------------------------------------------- petites aides
const k01 = (t, t0, d) => clamp((t - t0) / d);
const bump = (a, b, t) => { const k = (t - a) / (b - a); return k <= 0 || k >= 1 ? 0 : Math.sin(Math.PI * k); };
const ROOT = new THREE.Group();
function part(geo, mat, x = 0, y = 0, z = 0, parent = ROOT) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = false; m.receiveShadow = false; parent.add(m); return m;
}

// ===========================================================================================================
// CAMÉRA (lecture seule) : même calcul que camAt() de core.js, à partir de SH.SHOTS ; repli sur S9/S10 du contrat.
const FOVT = Math.tan(17 * DEG), ASP = 1080 / 1920, OFFY = 211 / 1920, UP = V(0, 1, 0);
function camPose(t) {
  const SHOTS = SH.SHOTS;
  if (SHOTS && SHOTS.length) {
    const s = SHOTS.find(s => t >= s.t0 && t < s.t1) || SHOTS[SHOTS.length - 1];
    if (s.f) { const [p, g] = s.f(t); return [p.clone(), g.clone()]; }
    const k = eInOut(clamp((t - s.t0) / (s.t1 - s.t0)));
    return [s.a[0].clone().lerp(s.b[0], k), s.a[1].clone().lerp(s.b[1], k)];
  }
  if (t < 55) { const k = eInOut(clamp((t - 46) / 9)); return [V(10.5, 4.2, 15.6).lerp(V(9.8, 4.1, 14.6), k), V(0, 7.1, 0)]; }
  const k = eInOut(lin(55, 62.5, t)), th = lerp(-30, Math.atan2(12.9, 21.82) / DEG, k) * DEG, r = lerp(15.5, Math.hypot(12.9, 21.82), k);
  return [V(r * Math.sin(th), lerp(4.2, 11.04, k), r * Math.cos(th)), V(0, lerp(7.0, 5.3, k), 0)];
}
// projection écran (0..1, y vers le bas) avec le décalage de cadre de scene3.js (cible à ~61 % de la hauteur)
function project(t, p) {
  const [c, g] = camPose(t);
  const f = g.sub(c).normalize(), r = f.clone().cross(UP).normalize(), u = r.clone().cross(f);
  const d = p.clone().sub(c), z = d.dot(f);
  if (z < .2) return null;
  return { x: .5 + .5 * (d.dot(r) / z) / (FOVT * ASP), y: .5 - .5 * (d.dot(u) / z) / FOVT + OFFY, z };
}
const inFrame = q => !!q && q.x > .1 && q.x < .9 && q.y > .3 && q.y < .92;

// ===========================================================================================================
// FAISCEAU : deux cônes opposés (sommet sur la lentille), rotation y = phi(t), inclinés de ELEV vers le haut.
// Vitesse 0 → 60°/s (smoothstep) entre 51.0 et 52.0 : phi = PHI0 + intégrale fermée.
const BEAM = { len: 26, tan: 2.4 / 26, coreK: .36, body: .095, core: .045 };   // opacité max .14 au cœur
const W60 = 60 * DEG;
let PHI0 = 0, ELEV = 0;
function spinAcc(t) {
  if (t <= T.spin0) return 0;
  const D = T.spin1 - T.spin0;
  if (t <= T.spin1) { const u = (t - T.spin0) / D; return W60 * D * (u * u * u - u * u * u * u / 2); }
  return W60 * D * .5 + W60 * (t - T.spin1);
}
const beamPhi = t => PHI0 + spinAcc(t);
const beamK = t => sm(T.beam, T.beam + T.beamD, t);
function beamAxis(t, k, out) { const ph = beamPhi(t) + k * Math.PI, ce = Math.cos(ELEV); return out.set(ce * Math.sin(ph), Math.sin(ELEV), ce * Math.cos(ph)); }
// force de l'éclat : lobe en azimut (pow(cos, 50) : ±9.5° à mi-hauteur) pondéré par l'écart 3D réel à l'axe
function flareAt(t) {
  if (t < T.beam) return 0;
  const [c] = camPose(t); const d = c.sub(LENS).normalize();
  const caz = Math.atan2(d.x, d.z), cel = Math.asin(clamp(d.y, -1, 1));
  let best = 0;
  for (let k = 0; k < 2; k++) {
    const ph = beamPhi(t) + k * Math.PI, daz = Math.atan2(Math.sin(caz - ph), Math.cos(caz - ph));
    const lobe = Math.pow(Math.max(0, Math.cos(daz)), 50);
    const cos3 = Math.cos(ELEV) * Math.cos(cel) * Math.cos(daz) + Math.sin(ELEV) * Math.sin(cel);
    best = Math.max(best, lobe * lerp(.45, 1, Math.pow(Math.max(0, cos3), 30)));
  }
  return best * beamK(t);
}
let beamMesh = null;
function buildBeam() {
  const NEAR = C(0xfff0c8), FAR = C(0xfff8ea), parts = [];
  for (const k of [0, 1]) {
    const g = new THREE.ConeGeometry(BEAM.len * BEAM.tan, BEAM.len, 28, 8, true);
    g.translate(0, -BEAM.len / 2, 0);                                // sommet à l'origine, base à y = -len
    const axis = V(0, Math.sin(ELEV), Math.cos(ELEV) * (k ? -1 : 1));
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, -1, 0), axis));
    g.deleteAttribute("uv"); g.deleteAttribute("normal");
    const P = g.attributes.position, n = P.count, ax = new Float32Array(n * 3), col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      _v.fromBufferAttribute(P, i); const u = clamp(_v.dot(axis) / BEAM.len);
      _c.copy(NEAR).lerp(FAR, u).multiplyScalar(lerp(1.15, .75, u));   // dégradé par sommets : or pâle → blanc froid
      ax[i * 3] = axis.x; ax[i * 3 + 1] = axis.y; ax[i * 3 + 2] = axis.z; col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b;
    }
    g.setAttribute("aAxis", new THREE.BufferAttribute(ax, 3)); g.setAttribute("aCol", new THREE.BufferAttribute(col, 3));
    parts.push(g);
  }
  // Volume « analytique » : sur la paroi du fond (BackSide, 1 fragment par rayon), l'opacité suit la corde du rayon
  // dans le cône (bords doux, cœur plus dense), et s'éteint avec la distance à la lentille.
  const mat = new THREE.ShaderMaterial({
    uniforms: { uBody: { value: 0 }, uCore: { value: 0 }, uTan: { value: BEAM.tan }, uCoreTan: { value: BEAM.tan * BEAM.coreK }, uLen: { value: BEAM.len }, uTint: { value: C(COL.beam) } },
    vertexShader: `attribute vec3 aAxis; attribute vec3 aCol; varying vec3 vW; varying vec3 vAx; varying vec3 vAp; varying vec3 vCol;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.);
        vW = w.xyz; vAx = normalize(mat3(modelMatrix) * aAxis); vAp = (modelMatrix * vec4(0., 0., 0., 1.)).xyz; vCol = aCol;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `uniform float uBody, uCore, uTan, uCoreTan, uLen; uniform vec3 uTint;
      varying vec3 vW; varying vec3 vAx; varying vec3 vAp; varying vec3 vCol;
      void main() {
        vec3 a = normalize(vAx), rd = normalize(vW - cameraPosition), w0 = cameraPosition - vAp;
        float b = dot(rd, a), d = dot(rd, w0), e = dot(a, w0), den = max(1. - b * b, 1e-5);
        float s = (b * e - d) / den, u = (e - b * d) / den;
        vec3 p = cameraPosition + rd * s;
        if (s < 0.) { p = cameraPosition; u = e; }
        float uw = dot(vW - vAp, a);
        float uc = clamp(u, 0., uLen);
        float dist = length(p - vAp - a * uc);
        float q = u < 0. ? .55 : dist / max(uc * uTan, 1e-3);
        float qc = u < 0. ? 2. : dist / max(uc * uCoreTan, 1e-3);
        float body = sqrt(max(0., 1. - q * q)), core = max(0., 1. - qc * qc);
        float ue = min(uc, uw);
        float fade = pow(max(0., 1. - ue / uLen), 1.7) * smoothstep(0., 1.1, ue) * smoothstep(uLen, uLen * .55, uw);   // pas de bord franc au bout du cône
        float al = (uBody * body + uCore * core) * fade;
        if (al < .0015) discard;
        gl_FragColor = vec4(uTint * vCol, al);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide,
  });
  beamMesh = new THREE.Mesh(mergeGeometries(parts), mat);
  beamMesh.position.copy(LENS); beamMesh.renderOrder = 4; beamMesh.frustumCulled = false; beamMesh.visible = false;
  ROOT.add(beamMesh);
}

// ---------------------------------------------------------------- halo de la lentille (sprites additifs)
function flareTex() {
  const N = 256, cv = document.createElement("canvas"); cv.width = cv.height = N;
  const g = cv.getContext("2d"), img = g.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = (x + .5) / N * 2 - 1, v = (y + .5) / N * 2 - 1, r = Math.hypot(u, v);
    const glow = Math.exp(-r * r * 22) + .42 * Math.exp(-r * 4.6);
    const hs = Math.exp(-Math.abs(v) * 60) * Math.exp(-Math.abs(u) * 2.2) * .85;   // traînée horizontale
    const vs = Math.exp(-Math.abs(u) * 80) * Math.exp(-Math.abs(v) * 4.5) * .3;
    const a = Math.min(1, glow + hs + vs) * (1 - u ** 4) * (1 - v ** 4) * Math.min(1, 3 * (1 - r * .72));
    const o = (y * N + x) * 4; img.data[o] = img.data[o + 1] = img.data[o + 2] = 255; img.data[o + 3] = Math.round(255 * clamp(a));
  }
  g.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function veilTex() {                                   // halo très doux (gaussienne) avec tramage : pas de bandes
  const N = 256, cv = document.createElement("canvas"); cv.width = cv.height = N;
  const g = cv.getContext("2d"), img = g.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = (x + .5) / N * 2 - 1, v = (y + .5) / N * 2 - 1, r2 = u * u + v * v;
    const a = r2 >= 1 ? 0 : (Math.exp(-r2 * 5) - Math.exp(-5)) / (1 - Math.exp(-5)) * (1 - r2);
    const o = (y * N + x) * 4; img.data[o] = img.data[o + 1] = img.data[o + 2] = 255;
    img.data[o + 3] = clamp(Math.floor(255 * a + hr(x, y, 3.3)), 0, 255);
  }
  g.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
let halo = null, veil = null;
function buildHalo() {
  const mk = (map, order) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: 0xffffff, transparent: true, opacity: 1, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, toneMapped: true }));
    s.position.copy(LENS); s.renderOrder = order; s.visible = false; s.frustumCulled = false; ROOT.add(s); return s;
  };
  halo = mk(flareTex(), 6); veil = mk(veilTex(), 5.5);
}

// ===========================================================================================================
// NEIGE QUI TOMBE : 480 flocons, positions fermées (chute en boucle + balancement), couleur par instance.
const NFL = 480, SNOW_KEYS = [[44, 0], [46, 140], [50, 300], [55, 480]];
const FL = [];
let flakes = null;
function flakeT0(i) {
  for (let k = 1; k < SNOW_KEYS.length; k++) {
    const [t0, n0] = SNOW_KEYS[k - 1], [t1, n1] = SNOW_KEYS[k];
    if (i < n1) return t0 + (t1 - t0) * (i - n0) / (n1 - n0);
  }
  return SNOW_KEYS[SNOW_KEYS.length - 1][0];
}
// teinte de base (sRGB) : blanc du jour, doré, rose du crépuscule, heure bleue, nuit
const FLAKE_KEYS = [[44, 0xf3f7fc], [45.8, 0xf6f6f4], [46.6, 0xfff0dc], [47.8, 0xf3d9dc], [49.2, 0xbac6e2], [51, 0x9eafcf]];
const BEAM_WARM = C(COL.beam).multiplyScalar(2.3), AMBER = C(0xffc58a).multiplyScalar(1.15);
function buildFlakes() {
  flakes = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), NFL);
  flakes.count = 0; flakes.frustumCulled = false; flakes.castShadow = flakes.receiveShadow = false; flakes.renderOrder = 3;
  for (let i = 0; i < NFL; i++) flakes.setColorAt(i, _c.set(0xffffff));
  ROOT.add(flakes);
  // répartition ciblée : 45 % dans le coin vu par S9 et par le cadre de fin (θ ≈ 32°), 22 % dans celui du début de S10
  // (θ ≈ -30°), le reste tout autour du phare ; jamais à moins de 1.9 de l'axe (galerie, dôme) ni trop près des caméras
  for (let i = 0; i < NFL; i++) {
    const u = R(0, 1);
    let x, z;
    if (u < .67) {
      const main = u < .45, az = (main ? 32 : -30) * DEG, Dc = main ? 21 : 16.5;
      const dd = lerp(main ? -9 : -7, main ? 11.5 : 9, Math.pow(R(0, 1), .8)), half = .18 * (Dc - dd) + .4;
      const l = R(-half, half);
      x = Math.sin(az) * dd + Math.cos(az) * l; z = Math.cos(az) * dd - Math.sin(az) * l;
    } else { const a = R(0, TAU), r = lerp(1.9, 9, Math.sqrt(R(0, 1))); x = Math.sin(a) * r; z = Math.cos(a) * r; }
    const r = Math.hypot(x, z);
    if (r < 1.9) { const k = 1.9 / Math.max(r, 1e-3); x *= k; z *= k; }
    const rr = Math.hypot(x, z);
    const bot = rr < HILL.r - .05 ? HILL.top + .05 : rr < ISL - .15 ? .1 : -4.5;
    const top = R(12.6, 14.2);
    FL.push({ x, z, top, bot, H: top - bot, v: R(.72, 1.08), ph: R(0, 1), a: R(.06, .2), w: R(1.1, 2.4), p: R(0, TAU), s: R(.024, .04), t0: flakeT0(i) });
  }
}
// sources chaudes qui teintent les flocons (positions fixes, force k(t))
const WARM = [];
function updFlakes(t) {
  if (t < T.snow) { flakes.count = 0; return; }
  const base = colAt(FLAKE_KEYS, t), bk = beamK(t);
  if (bk > 0) { beamAxis(t, 0, _ax0); beamAxis(t, 1, _ax1); }
  const tan2 = (BEAM.tan * 1.4) ** 2;
  let n = 0;
  for (let i = 0; i < NFL; i++) {
    const f = FL[i]; if (t < f.t0) break;
    const y = f.top - ((f.ph * f.H + f.v * (t - T.snow)) % f.H);
    const x = f.x + f.a * Math.sin(f.w * t + f.p), z = f.z + f.a * Math.cos(f.w * .83 * t + 1.7 * f.p);
    const s = f.s * Math.min(1, (t - f.t0) / .5) * clamp((f.top - y) / .8) * clamp((y - f.bot) / .12);
    if (s < .003) continue;
    _m4.makeScale(s, s, s).setPosition(x, y, z); flakes.setMatrixAt(n, _m4);
    _c.copy(base);
    // dans le faisceau : or pâle, au-dessus du seuil de bloom
    if (bk > 0) {
      const dx = x - LENS.x, dy = y - LENS.y, dz = z - LENS.z, d2 = dx * dx + dy * dy + dz * dz;
      let w = 0;
      for (const A of [_ax0, _ax1]) {
        const pr = dx * A.x + dy * A.y + dz * A.z; if (pr < .4 || pr > BEAM.len) continue;
        const q2 = (d2 - pr * pr) / (pr * pr * tan2);
        if (q2 < 1) w = Math.max(w, (1 - q2) * Math.pow(1 - pr / BEAM.len, 1.2) * (.3 + .7 * sm(1.9, 4.5, pr)));
      }
      if (w > .005) _c.lerp(BEAM_WARM, Math.min(1, w * bk * 1.3));
    }
    // près des lumières : ambre
    let wa = 0;
    for (const L of WARM) { if (L.k < .01) continue; const ex = x - L.x, ey = y - L.y, ez = z - L.z; wa = Math.max(wa, L.k * Math.exp(-(ex * ex + ey * ey + ez * ez) / L.r2)); }
    if (wa > .01) _c.lerp(AMBER, Math.min(.85, wa));
    flakes.setColorAt(n, _c); n++;
  }
  flakes.count = n;
  if (n) { flakes.instanceMatrix.needsUpdate = true; flakes.instanceColor.needsUpdate = true; }
}


// ---------------------------------------------------------------- paillettes du faisceau : des flocons qu'on ne voit
// que lorsque le faisceau les éclaire. Ils vivent dans la bande balayée par les cônes (élévation ELEV ± H vue de la
// lentille), descendent lentement et bouclent aux bords de la bande, là où ils sont invisibles. Formules fermées.
const NMO = 400, MO = [];
let motes = null;
const MOTE_H = Math.atan(BEAM.tan) * 1.25;
function buildMotes() {
  motes = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), NMO);
  motes.count = 0; motes.frustumCulled = false; motes.castShadow = motes.receiveShadow = false; motes.renderOrder = 3;
  for (let i = 0; i < NMO; i++) motes.setColorAt(i, _c.set(0xffffff));
  ROOT.add(motes);
  for (let j = 0; j < NMO; j++) MO.push({ az: R(0, TAU), rho: 1.75 + 14 * Math.pow(R(0, 1), 1.8), b0: R(-MOTE_H, MOTE_H), v: R(.55, .9), s: R(.016, .03), sw: R(0, TAU) });
}
function updMotes(t) {
  const bk = beamK(t);
  if (bk <= 0) { motes.count = 0; return; }
  const H = MOTE_H, ce = Math.cos(ELEV), se = Math.sin(ELEV), ph = beamPhi(t);
  let n = 0;
  for (const m of MO) {
    let b = m.b0 - m.v * (t - T.beam) / m.rho; b = ((b + H) % (2 * H) + 2 * H) % (2 * H) - H;
    const el = ELEV + b, az = m.az + .012 * Math.sin(1.3 * t + m.sw), cel = Math.cos(el), sel = Math.sin(el);
    let best = 0;
    for (let k = 0; k < 2; k++) {
      const a = Math.acos(clamp(ce * cel * Math.cos(az - ph - k * Math.PI) + se * sel, -1, 1)) / H;
      if (a < 1) best = Math.max(best, 1 - a * a);
    }
    const L = best * bk * Math.pow(1 - m.rho / BEAM.len, .8);
    if (L < .03) continue;
    const s = m.s * (.4 + .6 * L);
    _m4.makeScale(s, s, s).setPosition(Math.sin(az) * m.rho, LENS.y + m.rho * Math.tan(el), Math.cos(az) * m.rho); motes.setMatrixAt(n, _m4);
    const nk = .3 + .7 * sm(1.9, 4.5, m.rho);                         // pas de point chaud collé à la vitre de la lanterne
    _c.copy(BEAM_WARM).multiplyScalar((.45 + .75 * L) * nk); motes.setColorAt(n, _c); n++;
  }
  motes.count = n;
  if (n) { motes.instanceMatrix.needsUpdate = true; motes.instanceColor.needsUpdate = true; }
}

// ===========================================================================================================
// FUMÉE DU TUYAU (46.9 → fin) : 14 icosaèdres flat-shading qui montent en dérivant vers -x, gonflent et s'effacent.
const NSM = 14, SMK = [];
let pipeTop = V(-1.35, 5.45, 0);
function buildSmoke() {
  for (let j = 0; j < NSM; j++) {
    const mat = new THREE.MeshStandardMaterial({ color: 0xcfc9bf, roughness: 1, flatShading: true, transparent: true, opacity: 0, depthWrite: false, emissive: 0x2a3348, emissiveIntensity: 0 });
    const m = part(new THREE.IcosahedronGeometry(.17, 0), mat); m.renderOrder = 2; m.visible = false;
    SMK.push({ m, mat, sp: R(-1.2, 1.2), dz: R(-.12, .12), sw: R(.6, 1.2) });
  }
}
function updSmoke(t, night) {
  const P = T.smokeP, col = C(0xd9d3c9).lerp(C(0x8d93a6), night);
  SMK.forEach((s, j) => {
    const start = T.smoke + j * P / NSM, a = t < start ? -1 : (t - start) % P;
    if (a < 0) { s.m.visible = false; return; }
    const k = a / P, burst = 1 + .6 * Math.exp(-(t - T.smoke) * 1.5);          // premières bouffées plus denses
    s.m.visible = true;
    s.m.position.set(pipeTop.x + .06 - .34 * a - .05 * a * a + .09 * s.sw * Math.sin(a * 2.1 + j), pipeTop.y + .12 + .58 * a + .05 * a * a, pipeTop.z + s.dz * a + .06 * Math.cos(a * 1.7 + 2 * j));
    s.m.scale.setScalar((.55 + .62 * a) * burst);
    s.m.rotation.set(j + a * .5 * s.sp, j * 1.7 + a * .4, a * .3 * s.sp);
    s.mat.opacity = .5 * Math.min(1, a / .3) * Math.pow(1 - k, 1.4) * Math.min(1.2, burst);
    s.mat.color.copy(col); s.mat.emissiveIntensity = 1.1 * night;
  });
}

// ===========================================================================================================
// STALACTITES (47.4 → 48.3) : 16 cônes sous le bord du plancher de la galerie, pivot en haut, pointe en bas.
const NICE = 16, ICE = [];
let iceMesh = null;
function buildIcicles() {
  let rr = GALLERY.r - .02, y0 = GALLERY.y;
  if (SH.galleryFloor) {                                 // bord réel du plancher (m3), si c'est bien un disque mince
    try {
      const b = new THREE.Box3().setFromObject(SH.galleryFloor);
      if (!b.isEmpty() && b.max.y - b.min.y < .3 && b.max.x - b.min.x > 2.6) { rr = clamp((b.max.x - b.min.x) / 2 - .03, 1.35, 1.6); y0 = clamp(b.min.y, 7.3, 7.45); }
    } catch (e) { /* valeurs du contrat */ }
  }
  const g = new THREE.ConeGeometry(1, 1, 5); g.rotateX(Math.PI); g.translate(0, -.5, 0);   // base en haut (y 0), pointe à y -1
  iceMesh = new THREE.InstancedMesh(g, M(0xd7f1fb, { roughness: .12, metalness: .05, emissive: 0x9fdcf5, emissiveIntensity: .35 }), NICE);
  iceMesh.count = 0; iceMesh.frustumCulled = false; iceMesh.castShadow = iceMesh.receiveShadow = false; ROOT.add(iceMesh);
  for (let k = 0; k < NICE; k++) {                                   // arc vu par S9 et S10 (θ -105° → 130°), gauche → droite
    const a = (-105 + k * 235 / (NICE - 1) + R(-3, 3)) * DEG;
    const L = (.15 + .22 * hr(k, 3.1)) * (k % 3 === 1 ? 1.2 : 1);
    ICE.push({ x: Math.sin(a) * rr, y: y0 + .004, z: Math.cos(a) * rr, L, r: .026 + .014 * hr(k, 5.3), t0: T.ice + T.iceDt * k });
  }
}
function updIcicles(t) {
  if (t < T.ice) { iceMesh.count = 0; return; }
  let n = 0;
  for (const c of ICE) {
    if (t < c.t0) continue;
    const k = eOut(k01(t, c.t0, T.iceD)), w = c.r * (.45 + .55 * Math.min(1, k * 1.5));
    _m4.makeScale(w, Math.max(.002, c.L * k), w).setPosition(c.x, c.y, c.z); iceMesh.setMatrixAt(n++, _m4);
  }
  iceMesh.count = n; if (n) iceMesh.instanceMatrix.needsUpdate = true;
}

// ===========================================================================================================
// ÉCLATS (billboards additifs, étoile à 4 branches) : pointes des stalactites, étoile du sapin, lanterne de la barque.
function glintTex() {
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
const GLINTS = [];
let GL = null;
function buildGlints() {
  const n = 40, g = new THREE.PlaneGeometry(1, 1);
  const aA = new THREE.InstancedBufferAttribute(new Float32Array(n), 1), aR = new THREE.InstancedBufferAttribute(new Float32Array(n), 1);
  g.setAttribute("aA", aA); g.setAttribute("aR", aR);
  const mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: glintTex() } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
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
  const mesh = new THREE.InstancedMesh(g, mat, n); mesh.count = 0; mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = false; mesh.renderOrder = 4.5;
  for (let i = 0; i < n; i++) mesh.setColorAt(i, _c.set(0xffffff));
  ROOT.add(mesh); GL = { mesh, aA, aR, n };
}
const addGlint = o => GLINTS.push({ spin: .8, life: .4, ...o });
function updGlints(t) {
  let k = 0;
  for (const g of GLINTS) {
    const a = t - g.t0; if (a < 0 || a > g.life || k >= GL.n) continue;
    const u = a / g.life, s = g.s * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.15)), .7);
    if (s <= 0) continue;
    _m4.makeScale(s, s, s).setPosition(g.p.x, g.p.y, g.p.z);
    GL.mesh.setMatrixAt(k, _m4); GL.mesh.setColorAt(k, g.col); GL.aA.array[k] = 1 - u * u; GL.aR.array[k] = g.spin * a + .3; k++;
  }
  GL.mesh.count = k;
  if (k) { GL.mesh.instanceMatrix.needsUpdate = true; GL.mesh.instanceColor.needsUpdate = true; GL.aA.needsUpdate = true; GL.aR.needsUpdate = true; }
}

// ===========================================================================================================
// LUMIÈRES : 5 PointLight (lampe, fenêtres côté θ+30° et θ-30°, porte, guirlande) + émissifs partagés (m3, m4).
let Llamp, LwinA, LwinB, Ldoor, Lgar;
const BASE = new Map();
const base = m => (BASE.has(m) ? BASE.get(m) : 0);
const mats = x => (Array.isArray(x) ? x : x ? [x] : []).filter(m => m && "emissiveIntensity" in m);
function captureBase() {
  const DEF = new Map([[SH.lensMat, COL.lens], [SH.bulbMat, COL.bulb], [SH.paneMat, 0xffd9a0], [SH.starMat, 0xffc43a], [SH.boatLanternMat, COL.amber], [SH.wreathMat, COL.bulb]]);
  const all = [SH.lensMat, SH.bulbMat, SH.paneMat, SH.starMat, SH.boatLanternMat, SH.wreathMat, ...mats(SH.winGlassMats), ...mats(SH.doorLanternMats), ...mats(SH.garlandBulbMats), ...mats(SH.baubleMats)];
  for (const m of all) {
    if (!m || !("emissiveIntensity" in m) || BASE.has(m)) continue;
    BASE.set(m, m.emissiveIntensity ?? 0);
    // filet de sécurité : sans couleur émissive, l'intensité ne ferait rien
    if (m.emissive && m.emissive.getHex() === 0) m.emissive.set(DEF.get(m) ?? (mats(SH.garlandBulbMats).includes(m) ? COL.bulb : mats(SH.baubleMats).includes(m) ? m.color.getHex() : COL.amber));
  }
}
function restoreBase() { for (const [m, v] of BASE) m.emissiveIntensity = v; }

// lampe : éclair 50.35 → 50.42, noir, faible à 50.6 (qui grésille), pleine à 50.75 avec un petit dépassement
function lampK(t) {
  if (t < T.flash[0]) return 0;
  if (t < T.flash[1]) return .85;
  if (t < T.dim) return 0;
  if (t < T.full) return .3 + .1 * Math.sin(t * 157) * Math.sin(t * 61);
  return 1 + .3 * Math.exp(-(t - T.full) * 6);
}
const winK = (t, i) => sm(T.win[i], T.win[i] + .12, t);
const doorK = t => sm(T.door, T.door + .12, t);
const bulbT = k => T.chase0 + (T.chase1 - T.chase0) * k / 35;
const xmasK = t => sm(T.xmas, T.xmas + .15, t);
const starK = t => sm(T.xmas + .25, T.xmas + .4, t);
const boatK = t => sm(T.boat, T.boat + .08, t);
const fire = (t, i = 0) => 1 + .045 * Math.sin(7.1 * t + i) + .03 * Math.sin(12.7 * t + 2 * i) + .02 * Math.sin(19.3 * t + 1 + i);

const WIN_POS = WINS.map(w => { const a = w.th * DEG, d = rAt(w.y) * APO + .3; return V(Math.sin(a) * d, w.y, Math.cos(a) * d); });
let doorPos = V(0, 2.1, rAt(2.1) * APO + .2), doorPts = [], xmasPts = [], boatPos = V(3.7, .55, 1.6), garPos = V(0, 0, 0);
function buildLights() {
  // lampe posée juste sous le bas des vitres (y0 - .07) : éclaire galerie, rambarde, stalactites et avant-toit du dôme,
  // sans reflet spéculaire ponctuel de l'ampoule sur la face intérieure des vitres du fond (vitres DoubleSide, peu rugueuses)
  Llamp = pointLight(scene, 0xffd9a0, LENS.x, LANTERN.y0 - .07, LENS.z, 12);
  const pA = (th, y, out) => { const a = th * DEG, d = rAt(y) * APO + out; return [Math.sin(a) * d, y, Math.cos(a) * d]; };
  LwinA = pointLight(scene, COL.amber, ...pA(30, 3.95, 1.0), 5);
  LwinB = pointLight(scene, COL.amber, ...pA(-30, 5.0, 1.0), 5);
  Ldoor = pointLight(scene, 0xffb060, doorPos.x, doorPos.y + .15, doorPos.z + .45, 5);
  garPos.set(...pA(22, 4.6, 1.05));
  Lgar = pointLight(scene, 0xffc070, garPos.x, garPos.y, garPos.z, 6.5);
  for (const L of [Llamp, LwinA, LwinB, Ldoor, Lgar]) { L.castShadow = false; L.intensity = 0; }
}
function setLightsOff() {
  for (const L of [Llamp, LwinA, LwinB, Ldoor, Lgar]) L.intensity = 0;
  restoreBase();
}
function updLights(t) {
  if (t < T.breaker) { setLightsOff(); for (const w of WARM) w.k = 0; return 0; }
  const lk = lampK(t), lkc = Math.min(1, lk);
  Llamp.intensity = 4.5 * lk * (1 + .02 * Math.sin(t * 9.1));
  if (SH.lensMat) SH.lensMat.emissiveIntensity = Math.max(base(SH.lensMat), 1.7 * lk);
  if (SH.bulbMat) SH.bulbMat.emissiveIntensity = Math.max(base(SH.bulbMat), 2.4 * lk);
  if (SH.paneMat) SH.paneMat.emissiveIntensity = lerp(base(SH.paneMat), .45, lkc) + .2 * Math.max(0, lk - 1);
  // fenêtres w1 → w4 : .12 → 1.2, petit éclat à l'allumage, feu qui danse ensuite
  const W = mats(SH.winGlassMats);
  for (let i = 0; i < 4; i++) {
    const k = winK(t, i), v = lerp(SH.winGlassMats?.[i] ? base(SH.winGlassMats[i]) : .12, 1.2 * fire(t, i), k) + .55 * bump(T.win[i], T.win[i] + .35, t);
    if (SH.winGlassMats?.[i]) SH.winGlassMats[i].emissiveIntensity = v;
  }
  if (W.length > 4) for (let i = 4; i < W.length; i++) W[i].emissiveIntensity = lerp(base(W[i]), 1.2, winK(t, 3));
  LwinA.intensity = 1.1 * (winK(t, 0) + winK(t, 2)) * .5 * fire(t, 1);
  LwinB.intensity = 1.1 * (winK(t, 1) + winK(t, 3)) * .5 * fire(t, 2);
  // lanternes de la porte
  const dk = doorK(t);
  for (const m of mats(SH.doorLanternMats)) m.emissiveIntensity = lerp(base(m), 1.6 * fire(t, 5), dk) + .8 * bump(T.door, T.door + .3, t);
  Ldoor.intensity = 1.7 * dk * fire(t, 4);
  // perles de la couronne (m4, facultatif) : juste après les lanternes, respiration lente
  if (SH.wreathMat) { const wk = sm(T.door + .15, T.door + .3, t);
    SH.wreathMat.emissiveIntensity = lerp(base(SH.wreathMat), 1.5 + .2 * Math.sin(t * 2.7), wk) + .9 * bump(T.door + .15, T.door + .45, t); }
  // guirlande : chenillard du haut vers le bas, puis scintillement doux
  const G = mats(SH.garlandBulbMats); let on = 0;
  G.forEach((m, k) => {
    const t1 = bulbT(k * 35 / Math.max(1, G.length - 1)), kk = sm(t1, t1 + .07, t); on += kk;
    m.emissiveIntensity = lerp(base(m), 2.0, kk) + 1.3 * bump(t1, t1 + .22, t) + (kk > .99 ? .18 * Math.sin(t * 2.3 + k * 1.9) : 0);
  });
  if (!G.length) for (let k = 0; k < 36; k++) on += sm(bulbT(k), bulbT(k) + .07, t);
  const gk = on / Math.max(1, G.length || 36);
  Lgar.intensity = 2.2 * gk;
  // boules et étoile du petit sapin
  const xk = xmasK(t), sk = starK(t);
  for (const m of mats(SH.baubleMats)) m.emissiveIntensity = lerp(base(m), .75, xk) + .9 * bump(T.xmas, T.xmas + .3, t);
  if (SH.starMat) SH.starMat.emissiveIntensity = lerp(base(SH.starMat), 1.9 + .25 * Math.sin(t * 4.1), sk) + 2.2 * bump(T.xmas + .25, T.xmas + .75, t);
  // lanterne de la barque
  const bk = boatK(t);
  if (SH.boatLanternMat) SH.boatLanternMat.emissiveIntensity = lerp(base(SH.boatLanternMat), 1.5 * fire(t, 7), bk) + .8 * bump(T.boat, T.boat + .25, t);
  // sources chaudes pour la neige
  WARM.forEach(w => { w.k = w.f(t); });
  return lk;
}
function buildWarm() {
  WIN_POS.forEach((p, i) => WARM.push({ x: p.x, y: p.y, z: p.z, r2: .5, f: t => .9 * winK(t, i) }));
  WARM.push({ x: doorPos.x, y: doorPos.y, z: doorPos.z + .2, r2: .7, f: t => .9 * doorK(t) });
  WARM.push({ x: garPos.x, y: garPos.y, z: garPos.z, r2: 2.2, f: t => .45 * sm(T.chase0, T.chase1, t) });
  WARM.push({ x: LENS.x, y: LENS.y, z: LENS.z, r2: 2.6, f: t => .55 * Math.min(1, lampK(t)) });
  WARM.push({ x: boatPos.x, y: boatPos.y, z: boatPos.z, r2: .5, f: t => .8 * boatK(t) });
}

// ===========================================================================================================
// RECADRAGE DES ALLUMAGES : un allumage doit se voir dans le plan qui le couvre. Si l'objet (trouvé par son matériau)
// n'est pas dans le cadre à l'heure prévue, l'allumage est retardé jusqu'à ce qu'il y entre (sinon heure prévue).
function meshesOf(list, near = null, rad = 99) {      // maillages qui portent l'un de ces matériaux (près d'un point)
  const set = new Set(list.filter(Boolean)), out = [];
  if (!set.size) return out;
  scene.updateMatrixWorld(true);
  scene.traverse(o => {
    if (!o.isMesh || !(set.has(o.material) || (Array.isArray(o.material) && o.material.some(m => set.has(m))))) return;
    if (near) { o.getWorldPosition(_v); if (Math.hypot(_v.x - near.x, _v.z - near.z) > rad) return; }
    out.push(o);
  });
  return out;
}
function boxOf(list) { const b = new THREE.Box3(); for (const m of list) b.expandByObject(m); return b.isEmpty() ? null : b; }
function firstVisible(t0, pts, tMax) {
  for (let t = t0; t <= tMax + 1e-6; t += 1 / 30) if (pts.every(p => inFrame(project(t, p)))) return t;
  return null;
}
function retime() {
  // positions réelles (m4) ou repli sur le contrat
  const db = boxOf(meshesOf(mats(SH.doorLanternMats), V(0, 0, 1.2), 1.3));
  if (db) { doorPos = db.getCenter(V()); doorPts = [V(db.min.x, doorPos.y, db.max.z), V(db.max.x, doorPos.y, db.max.z)]; }
  else doorPts = [V(-.38, 2.05, 1.25), V(.38, 2.05, 1.25)];
  const [px, pz] = PINES[PINES.length - 1];
  const sb = boxOf(meshesOf([SH.starMat], V(px, 0, pz), 1.2));
  const star = sb ? sb.getCenter(V()) : V(px, 2.75, pz);
  xmasPts = [star];
  const lb = boxOf(meshesOf([SH.boatLanternMat], V(BOAT.x, 0, BOAT.z), 1.6));
  if (lb) boatPos = lb.getCenter(V());
  Ldoor.position.set(doorPos.x, doorPos.y + .1, doorPos.z + .45);
  const lead = .25;
  let tv = firstVisible(NOM.door, doorPts, 61.0);
  T.door = tv == null || tv <= NOM.door + 1e-3 ? NOM.door : tv + lead;
  tv = firstVisible(NOM.xmas, xmasPts, 61.0);
  T.xmas = tv == null || tv <= NOM.xmas + 1e-3 ? NOM.xmas : Math.max(tv + lead, T.door + .5);
  tv = firstVisible(NOM.boat, [boatPos], 60.5);
  T.boat = tv == null || tv <= NOM.boat + 1e-3 ? NOM.boat : Math.max(tv + lead, T.xmas + .5);
  return star;
}

// ===========================================================================================================
export function build() {
  setSeed(533);
  scene.add(ROOT); ROOT.name = "m5_nuit"; ROOT.visible = false;
  if (SH.pipeTop && SH.pipeTop.isVector3) pipeTop = SH.pipeTop.clone();
  // faisceau : inclinaison et phase pour viser exactement la caméra de 62.3 (cadre de boucle)
  const [cEnd] = camPose(T.loop), dEnd = cEnd.clone().sub(LENS);
  ELEV = Math.atan2(dEnd.y, Math.hypot(dEnd.x, dEnd.z));
  const azEnd = Math.atan2(dEnd.x, dEnd.z);
  PHI0 = ((azEnd - spinAcc(T.loop)) % Math.PI + Math.PI) % Math.PI;
  buildBeam(); buildHalo(); buildFlakes(); buildMotes(); buildSmoke(); buildIcicles(); buildGlints(); buildLights();
  captureBase();
  const star = retime();
  buildWarm();
  // éclats : pointes des stalactites, étoile, lanterne de la barque
  ICE.forEach(c => addGlint({ t0: c.t0 + T.iceD * .8, p: V(c.x, c.y - c.L, c.z), s: .42, life: .34, col: C(0xd8f4ff).multiplyScalar(2.2) }));
  addGlint({ t0: T.xmas + .25, p: star.clone().add(V(0, .03, .05)), s: .9, life: .6, spin: 1.3, col: C(0xfff0c0).multiplyScalar(2.6) });
  addGlint({ t0: T.boat, p: boatPos.clone().add(V(0, .05, .05)), s: .55, life: .4, col: C(0xffd9a0).multiplyScalar(2.2) });

  // ---- sons
  ev(T.snow, "neige", { d: +(62.5 - T.snow).toFixed(2) });
  ev(T.stove, "poele_allume");
  ev(T.smoke, "feu_on", { d: +(62.5 - T.smoke).toFixed(2) });
  [0, 3, 6, 9, 12, 15].forEach((k, j) => ev(ICE[k].t0, "glace", { v: +(.55 + .3 * hr(j, 7.7)).toFixed(2) }));
  ev(T.breaker, "disjoncteur");
  ev(T.breaker, "bourdon", { d: +(62.5 - T.breaker).toFixed(2) });
  ev(T.flash[0], "clignote", { v: .8 }); ev(T.dim, "clignote", { v: .5 }); ev(T.full, "clignote", { v: 1 });
  ev(T.horn, "corne_brume", { d: 2.6 });
  // passages du faisceau vers la caméra : maxima de l'éclat (le « whoom » culmine ~.5 s après son départ)
  let prev = 0, cur = flareAt(T.beam);
  const PASSES = [];
  for (let t = T.beam + .004; t <= 62.5; t += .004) {
    const nx = flareAt(t);
    if (cur > prev && cur >= nx && cur > .25) PASSES.push([t - .004, cur]);
    prev = cur; cur = nx;
  }
  PASSES.forEach(([tp, f]) => ev(Math.max(T.beam, tp - .5), "faisceau", { v: +Math.min(1, .45 + .55 * f).toFixed(2) }));
  T.passes = PASSES;
  T.win.forEach((tw, i) => ev(tw, "fenetre_allume", { f: [880, 988, 1175, 1319][i] }));
  ev(T.door, "interrupteur");
  ev(T.chase0, "guirlande_allume", { d: +(T.chase1 - T.chase0).toFixed(2) });
  ev(T.xmas + .25, "etoile");
  ev(T.boat, "barque_lanterne");
}

export function update(t) {
  if (t < T.t0 - .02) { ROOT.visible = false; setLightsOff(); return; }      // sans état : rejouable dans n'importe quel ordre
  ROOT.visible = true;
  const night = nightK(t);
  const lk = updLights(t);
  updFlakes(t);
  updMotes(t);
  updSmoke(t, night);
  updIcicles(t);
  updGlints(t);
  // faisceau
  const bk = beamK(t);
  beamMesh.visible = bk > 0;
  if (bk > 0) {
    beamMesh.rotation.set(0, beamPhi(t), 0);
    beamMesh.material.uniforms.uBody.value = BEAM.body * bk;
    beamMesh.material.uniforms.uCore.value = BEAM.core * bk;
  }
  // halo de la lentille : lueur douce quand la lampe brûle, éclat aux passages, voile chaud à la boucle (62.3 → 62.5)
  const F = flareAt(t), lkc = Math.min(1.3, lk), loopV = sm(61.95, 62.3, t);
  halo.visible = lkc > .01;
  if (halo.visible) {
    const s = .9 + .5 * lkc + 2.4 * F + 1.0 * loopV;
    halo.scale.set(s * 1.25, s, 1);
    halo.material.color.copy(C(0xffe2b0)).multiplyScalar(.5 * lkc + .9 * F + .35 * loopV);
  }
  // voile : léger aux passages ; à la boucle il s'élargit jusqu'à couvrir le cadre (fondu vers le blanc de l'image 0)
  const vk = Math.max(.55 * sm(.55, 1, F), loopV) * Math.min(1, lkc), wo = sm(62.22, 62.47, t) * Math.min(1, lkc);
  veil.visible = vk > .005;
  if (veil.visible) {
    const s = 8 + 9 * vk + 34 * wo;
    veil.scale.set(s, s, 1);
    veil.material.color.copy(C(0xffe6bc)).lerp(C(0xf4f1ea), wo).multiplyScalar(.32 * vk + .3 * wo);
  }
}
