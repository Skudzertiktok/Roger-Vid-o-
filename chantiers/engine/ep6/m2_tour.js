// Épisode 6, acte 2 « on restaure la tour » (11 → 21.6), plans S4 (enduit), S5 (chapeau), S6 (porte, fenêtres, volets).
//  - charpente du chapeau, présente dès 0 (sous la vieille couverture de m1) : anneau d'égout, plancher, 20 chevrons,
//    4 rangs de liteaux, poinçon. Couches : chevrons jusqu'à -.02 sous le cône, liteaux jusqu'à +.005, bardeaux neufs dès +.012 ;
//  - 11.05 → 13.6 : enduit à la chaux (coque à +.03) en 6 passes horizontales, du haut vers le bas, en aller-retour,
//    lissées par une taloche ; boulettes de mortier jetées devant la taloche. L'enduit frais est grisé et brillant,
//    il blanchit en séchant (shader : discard + teinte selon l'instant de pose de chaque point, pure fonction de t) ;
//  - 13.6 → 17.13 : bardeaux neufs (InstancedMesh), 11 rangs décalés d'un demi-bardeau, de l'égout vers la pointe,
//    en spirale qui suit la caméra S5 ; coiffe ; 17.25 : épi doré ;
//  - seuil en pierre dès 11.0 ; 17.5 → 18.1 : encadrement en pierre de taille (piédroits puis claveaux, clé) ; 17.98 → 18.6 : porte en chêne qui arrive
//    ouverte et se ferme dans l'arc ;
//  - 18.76 → 19.75 : cadres (petits bois, appui en pierre) puis vitres, fenêtre par fenêtre ;
//  - 19.72 → 21.45 : volets bleus (planches + écharpe en Z) qui arrivent fermés puis s'ouvrent contre le mur, un par un.
// Pure fonction de t : hasard par R() au build (après setSeed) ; aucun état d'une image à l'autre (seul un mémo de matrices figées).
import { THREE, scene, M, mk, ev, instanced, jit, clamp, lerp, lin, eOut, eIn, eInOut, backOut, R, setSeed, V, C } from "../core.js";
import { MILL, towerR, towerPoint, towerNormal, capPoint, capNormal, CAP_SLOPE, DOOR, WINDOWS, WIN, COL, SH, DEG, softTex } from "./layout.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const TAU = Math.PI * 2, f4 = x => x.toFixed(5), UP = V(0, 1, 0);
const ni = g => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (k !== "position" && k !== "normal") n.deleteAttribute(k); return n; };
const merge = gs => mergeGeometries(gs.map(ni));
const boxAt = (w, h, d, x, y, z, rz = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (rz) g.rotateZ(rz); return g.translate(x, y, z); };
function sector(r0, r1, a0, a1, n = 6) {          // secteur d'anneau dans le plan XY
  const s = new THREE.Shape();
  for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n), x = r1 * Math.cos(a), y = r1 * Math.sin(a); i ? s.lineTo(x, y) : s.moveTo(x, y); }
  for (let i = n; i >= 0; i--) { const a = lerp(a0, a1, i / n); s.lineTo(r0 * Math.cos(a), r0 * Math.sin(a)); }
  return s;
}
const ext = (shape, depth, z0) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, z0);
function wallFrame(thDeg, y) {                    // repère local posé sur la tour : +x à droite, +y vers le haut (fruit), +z vers l'extérieur
  const th = thDeg * DEG, p = towerPoint(th, y, 0), g = new THREE.Group();
  g.position.copy(p); g.lookAt(p.clone().add(towerNormal(th))); scene.add(g); g.updateMatrixWorld(true); return g;
}
const shadowless = o => { o.traverse(m => { if (m.isMesh) m.castShadow = false; }); return o; };

// ---------------------------------------------------------------- horaires du module
const RY0 = .14, RY1 = MILL.h, NB = 6, BH = (RY1 - RY0) / NB;           // enduit : 6 passes de .71 m
const RT0 = 11.05, BD = (13.6 - RT0) / NB, DS = BD * .86;               // durée d'une passe, d'un balayage
const THA = -110 * DEG, THB = 85 * DEG, DRY = 1.3, ROFF = .03;          // arc balayé (face filmée), séchage
const FALL = .24, L0 = 13.6 + FALL, LEND = 17.13;                       // bardeaux : premier et dernier posés
const T_EPI = 17.25;
const T_DOOR_IN = 17.98, T_DOOR_CL = 18.26, T_DOOR_SHUT = 18.56;
const T_WIN = i => 18.92 + .2 * i;                                       // cadre i posé ; vitre 0.1 s après
const T_SHUT = i => 19.72 + .34 * i;                                     // volets i : arrivent fermés, puis s'ouvrent
const SHUT_A = (180 + 20) * DEG;                                         // ouverture : rabattus contre le mur (qui fuit de 20°)

let renderMesh, tal, blobs, shingles, coiffe, finial, glint, doorG, leafPivot, sill0;
const RU = { uT: { value: 0 } };
const BLOB = [], SHL = [], PIECES = [], WINS = [];
let shState = "";

// ---------------------------------------------------------------- enduit
function renderMaterial() {
  const m = M(COL.render, { roughness: .92 }), wet = C(0xc3c6c1);
  m.onBeforeCompile = sh => {
    sh.uniforms.uT = RU.uT;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vRw;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvRw = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uT; varying vec3 vRw; float rWet = 0.;")
      .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
{
  float th = atan(vRw.x - (${f4(MILL.x)}), vRw.z - (${f4(MILL.z)}));
  float b = clamp(floor((${f4(RY1)} - vRw.y) / ${f4(BH)}), 0., ${NB - 1}.);
  float f = clamp((th - (${f4(THA)})) / ${f4(THB - THA)}, 0., 1.);
  if (mod(b, 2.) > .5) f = 1. - f;
  if (th < ${f4(THA)} || th > ${f4(THB)}) f = 0.;
  float ta = ${f4(RT0)} + b * ${f4(BD)} + f * ${f4(DS)};
  if (uT < ta) discard;
  rWet = 1. - smoothstep(0., ${f4(DRY)}, uT - ta);
}`)
      .replace("#include <color_fragment>", `#include <color_fragment>
float rN = sin(vRw.x * 6.1 + sin(vRw.y * 4.3) * 1.7) * sin(vRw.y * 5.7 + vRw.z * 4.9);   // marbrure douce de la chaux
diffuseColor.rgb *= 1. - .03 * (rN * .5 + .5);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(${f4(wet.r)}, ${f4(wet.g)}, ${f4(wet.b)}), rWet);`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, .36, rWet);`);
  };
  m.customProgramCacheKey = () => "ep6m2render";
  return m;
}
const bandY = b => RY1 - (b + .5) * BH;
function inOpening(th, y) {                       // un point de la façade tombe-t-il dans une ouverture (porte, fenêtres) ?
  const d = a => Math.abs(((a - th) / DEG + 540) % 360 - 180);
  if (d(0) < 20 && y < DOOR.h + .25) return true;
  return WINDOWS.some(w => d(w.th * DEG) < 15 && Math.abs(y - w.y) < .48);
}
function frontTh(b, f) { return b % 2 ? lerp(THB, THA, f) : lerp(THA, THB, f); }
function buildRender() {
  const mat = renderMaterial(); SH.renderMat = mat;
  const g = new THREE.CylinderGeometry(towerR(RY1) + ROFF, towerR(RY0) + ROFF, RY1 - RY0, 48, 1, true);   // 48 pans : couvre les joints partout (« bien lisse »)
  renderMesh = mk(g, mat, MILL.x, (RY0 + RY1) / 2, MILL.z); renderMesh.castShadow = false; renderMesh.visible = false;
  // taloche : planche de bois, poignée
  tal = new THREE.Group(); scene.add(tal);
  const wood = M(0xc79a62), dark = M(COL.darkWood);
  mk(new THREE.BoxGeometry(.52, .2, .022), wood, 0, 0, .011, tal);
  mk(new THREE.BoxGeometry(.035, .035, .08), dark, -.12, 0, .06, tal);
  mk(new THREE.BoxGeometry(.035, .035, .08), dark, .12, 0, .06, tal);
  const h = mk(new THREE.CylinderGeometry(.024, .024, .32, 6), dark, 0, 0, .105, tal); h.rotation.z = Math.PI / 2;
  shadowless(tal); tal.visible = false;
  // boulettes de mortier jetées devant la taloche (s'écrasent sur la pierre, puis la taloche les étale)
  const bm = M(0xc9cbc5, { roughness: .4 });
  for (let b = 0; b < NB; b++) for (let j = 0; j < 2; j++) {
    let fb, th, y, k = 0;
    do { fb = .38 + .4 * j + R(-.07, .07); th = frontTh(b, fb); y = bandY(b) + R(-.22, .22); } while (inOpening(th, y) && ++k < 12);
    const tA = RT0 + b * BD + fb * DS, tl = tA - .16, t0 = Math.max(11.0, tl - .22);
    const n = towerNormal(th), p = towerPoint(th, y, ROFF + .012), tg = V(Math.cos(th), 0, -Math.sin(th));
    const from = p.clone().addScaledVector(n, 1.6).add(V(0, -.45, 0)).addScaledVector(tg, (b % 2 ? 1 : -1) * .5); from.y = Math.max(from.y, .35);
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), n).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), R(0, 6)));
    BLOB.push({ p, from, q, t0, tl, tA, s: R(.85, 1.2) });
    ev(tl, "enduit", { v: +R(.55, .8).toFixed(2) });
  }
  blobs = instanced(jit(new THREE.IcosahedronGeometry(.085, 1), .012), bm, BLOB.length);
  for (let b = 0; b < NB; b++) ev(RT0 + b * BD - .02, "taloche", { d: +(DS + .06).toFixed(3), v: b ? .85 : 1 });
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler();
const ZERO = new THREE.Matrix4().makeScale(1e-5, 1e-5, 1e-5);
function updRender(t) {
  RU.uT.value = t;
  renderMesh.visible = t >= RT0;
  // taloche
  if (t >= 11.0 && t < 13.6) {
    const b = clamp(Math.floor((t - RT0) / BD), 0, NB - 1), tau = t - (RT0 + b * BD), dir = b % 2 ? -1 : 1;
    let th, y, lift = 0, lean;
    if (t < RT0) { th = THA; y = bandY(0); lift = (RT0 - t) * 3; }
    else if (tau < DS) { const f = tau / DS; th = frontTh(b, f) - dir * .07; y = bandY(b) + .22 * Math.sin(tau * TAU * 4.2); }
    else { const k = (tau - DS) / (BD - DS); th = frontTh(b, 1) - dir * .07; y = lerp(bandY(b), bandY(Math.min(b + 1, NB - 1)), eInOut(k)); lift = Math.sin(k * Math.PI) * .12; }
    lean = dir * .22 + .25 * Math.cos(tau * TAU * 4.2);
    const p = towerPoint(th, y, ROFF + .006 + lift);
    tal.position.copy(p); tal.lookAt(p.clone().add(towerNormal(th))); tal.rotateZ(lean);
    tal.visible = true;
  } else tal.visible = false;
  // boulettes
  if (t > 10.9 && t < 13.75) {
    blobs.count = BLOB.length;
    BLOB.forEach((o, i) => {
      if (t < o.t0 || t > o.tA + .06) { blobs.setMatrixAt(i, ZERO); return; }
      if (t < o.tl) {
        const k = (t - o.t0) / (o.tl - o.t0);
        _p.copy(o.from).lerp(o.p, k); _p.y += Math.sin(k * Math.PI) * .35;
        _s.setScalar(o.s); _m.compose(_p, o.q, _s);
      } else {
        const k = clamp((t - o.tl) / .08), sq = t > o.tA ? 1 - (t - o.tA) / .06 : 1;
        _s.set(o.s * lerp(1, 1.5, k) * sq, o.s * lerp(1, 1.3, k) * sq, o.s * lerp(1, .35, k) * sq);
        _m.compose(o.p, o.q, _s);
      }
      blobs.setMatrixAt(i, _m);
    });
    blobs.instanceMatrix.needsUpdate = true;
  } else blobs.count = 0;
}

// ---------------------------------------------------------------- charpente du chapeau (présente dès 0)
function buildFrame() {
  const raf = M(COL.rafter), rafD = M(0x6a4c33);
  // anneau d'égout épais qui pose le chapeau sur la tour, plancher
  const ring = new THREE.Shape(); ring.absarc(0, 0, 1.37, 0, TAU, false);
  const hole = new THREE.Path(); hole.absarc(0, 0, 1.04, 0, TAU, true); ring.holes.push(hole);
  const rg = new THREE.ExtrudeGeometry(ring, { depth: .12, bevelEnabled: false, curveSegments: 20 }); rg.rotateX(-Math.PI / 2);
  mk(rg, rafD, MILL.x, 4.30, MILL.z);
  mk(new THREE.CylinderGeometry(1.06, 1.06, .04, 20), M(COL.darkWood), MILL.x, 4.42, MILL.z);
  // 20 chevrons (un sur deux s'arrête au dernier liteau), l'arbre moteur passe entre deux chevrons à θ = 0
  const N = 20, ths = [...Array(N).keys()].map(k => (9 + 18 * k) * DEG);
  const rg2 = new THREE.BoxGeometry(.065, 1, .08).translate(0, .5, 0);
  const rafters = instanced(rg2, raf, N, true); rafters.count = N; rafters.receiveShadow = true;
  ths.forEach((th, k) => {
    const a = capPoint(th, -.045, -.06), b = capPoint(th, k % 2 ? .735 : .885, -.06), Y = b.clone().sub(a), len = Y.length(); Y.normalize();
    const Z = capNormal(th), X = new THREE.Vector3().crossVectors(Y, Z);
    _m.makeBasis(X, Y.multiplyScalar(len), Z).setPosition(a); rafters.setMatrixAt(k, _m);
  });
  rafters.instanceMatrix.needsUpdate = true;
  // liteaux : 4 anneaux de 20 tronçons posés sur les chevrons
  const SS = [.15, .35, .55, .735];
  const laths = instanced(new THREE.BoxGeometry(1, .05, .026), raf, SS.length * N, true); laths.count = SS.length * N; laths.receiveShadow = true;
  let i = 0;
  for (const s of SS) for (let k = 0; k < N; k++) {
    const a = capPoint(ths[k], s, -.008), b = capPoint(ths[(k + 1) % N], s, -.008), X = b.clone().sub(a), len = X.length() + .035; X.normalize();
    const Z = capNormal(ths[k] + 9 * DEG), Y = new THREE.Vector3().crossVectors(Z, X);
    _m.makeBasis(X.multiplyScalar(len), Y, Z).setPosition(a.clone().add(b).multiplyScalar(.5)); laths.setMatrixAt(i++, _m);
  }
  laths.instanceMatrix.needsUpdate = true;
  // poinçon (où se rejoignent les chevrons)
  mk(new THREE.CylinderGeometry(.1, .1, .5, 8), rafD, MILL.x, 5.64, MILL.z);
  SH.capFrame = rafters;
}

// ---------------------------------------------------------------- bardeaux neufs, coiffe, épi
function buildShingles() {
  const TW = .2, TLEN = .3, TH = .016, E = .165, ALPHA = .115, SOFF = .012, L = CAP_SLOPE;
  const geo = new THREE.BoxGeometry(TW, TLEN, TH).translate(0, TLEN / 2, TH / 2);
  const camTh = t => lerp(-20, 40, eInOut(lin(13.6, 17.4, t)));
  let NR = 0; while (NR * E / L - .015 <= .78) NR++;
  const DR = (LEND - L0) / NR, qa = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -ALPHA);
  const rowN = [];
  for (let r = 0; r < NR; r++) {
    const s0 = r * E / L - .015, circ0 = TAU * MILL.capR * (1 - s0), circ = TAU * MILL.capR * (1 - s0 - .5 * E / L);
    const n = Math.max(6, Math.round(circ / TW)), step = 360 / n, ph = (r % 2) * step / 2 + R(-2, 2);
    const ths = camTh(L0 + r * DR) - 95;
    rowN.push(n);
    for (let j = 0; j < n; j++) {
      const thd = ph + j * step + R(-.05, .05) * step, th = thd * DEG;
      const N = capNormal(th), X = V(Math.cos(th), 0, -Math.sin(th)), Y = new THREE.Vector3().crossVectors(N, X);
      const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, N))
        .multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), R(-.035, .035))).multiply(qa);
      const u = (((thd - ths) % 360) + 360) % 360 / 360, phi = u < .5 ? u / .5 * .8 : .8 + (u - .5) / .5 * .2;
      SHL.push({ p: capPoint(th, s0, SOFF + R(0, .003)), q, s: V(circ0 / n / TW * 1.03, R(.97, 1.03), 1), N, X, tl: L0 + (r + phi * .97) * DR, tilt: R(.5, .9), sw: R(-.4, .4) });
    }
    ev(L0 + (r + .42) * DR, "bardeau_pose", { n, v: r < NR - 2 ? .9 : .75 });
  }
  const mat = M(0xffffff, { roughness: .85 }); SH.capMat = mat;
  shingles = instanced(geo, mat, SHL.length, true); shingles.receiveShadow = true;
  const ca = C(COL.shingle), cb = C(COL.shingle2), c = C(0xffffff);
  SHL.forEach((o, i) => {
    c.copy(ca).lerp(cb, R(0, 1)).multiplyScalar(R(.86, 1.1)); if (R(0, 1) < .08) c.multiplyScalar(1.16);
    shingles.setColorAt(i, c); o.m = new THREE.Matrix4().compose(o.p, o.q, o.s); shingles.setMatrixAt(i, ZERO);
  });
  shingles.instanceColor.needsUpdate = true;
  SH.capShingles = shingles;
  // coiffe (couvre la convergence des bardeaux à la pointe), épi doré
  coiffe = mk(new THREE.ConeGeometry(.4, .48, 12), M(0x687075, { roughness: .55, metalness: .2 }), MILL.x, 5.88, MILL.z);
  mk(new THREE.CylinderGeometry(.41, .43, .05, 12), coiffe.material, 0, -.24, 0, coiffe);   // bourrelet au pied de la coiffe
  coiffe.visible = false;
  const gold = M(COL.tool, { roughness: .32, metalness: .35, emissive: C(0x3a2a05), emissiveIntensity: .6 });
  finial = mk(new THREE.SphereGeometry(.095, 10, 7), gold, MILL.x, MILL.finialY, MILL.z);
  mk(new THREE.CylinderGeometry(.022, .03, .2, 6), gold, 0, -.15, 0, finial);
  mk(new THREE.SphereGeometry(.04, 8, 5), gold, 0, -.17, 0, finial);
  finial.visible = false; SH.finial = finial;
  glint = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: 0xfff0c0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  glint.renderOrder = 2; glint.position.set(MILL.x + .05, MILL.finialY + .04, MILL.z + .08); scene.add(glint); glint.visible = false;
  ev(T_EPI, "epi", { v: 1 });
}
function updShingles(t) {
  if (t < 13.6 - .01) { if (shState !== "none") { shingles.count = 0; shState = "none"; } }
  else if (t > LEND + .02) {
    if (shState !== "final") { shingles.count = SHL.length; SHL.forEach((o, i) => shingles.setMatrixAt(i, o.m)); shingles.instanceMatrix.needsUpdate = true; shState = "final"; }
  } else {
    shState = "mid"; shingles.count = SHL.length;
    SHL.forEach((o, i) => {
      const k = (t - (o.tl - FALL)) / FALL;
      if (k < 0) { shingles.setMatrixAt(i, ZERO); return; }
      if (k >= 1) { shingles.setMatrixAt(i, o.m); return; }
      const a = 1 - k * k;
      _p.copy(o.p).addScaledVector(UP, .55 * a).addScaledVector(o.N, .14 * a);
      _q.copy(o.q).multiply(_q2.setFromEuler(_e.set(o.tilt * (1 - k) ** 1.5, o.sw * (1 - k), 0)));
      _m.compose(_p, _q, o.s); shingles.setMatrixAt(i, _m);
    });
    shingles.instanceMatrix.needsUpdate = true;
  }
  // coiffe et épi
  { const k = clamp((t - (LEND - .2)) / .2); coiffe.visible = t >= LEND - .2; coiffe.position.y = 5.88 + .9 * (1 - k * k); }
  if (t < T_EPI - .28) { finial.visible = false; glint.visible = false; }
  else {
    finial.visible = true;
    const k = clamp((t - (T_EPI - .28)) / .28), bo = t > T_EPI ? .05 * Math.exp(-(t - T_EPI) * 14) * Math.abs(Math.sin((t - T_EPI) * 30)) : 0;
    finial.position.y = MILL.finialY + 1.4 * (1 - k * k) + bo; finial.rotation.y = (1 - k) * 4;
    const g = t > T_EPI ? Math.exp(-(t - T_EPI) * 5) : 0;
    glint.visible = g > .02; glint.material.opacity = g; glint.scale.setScalar(.35 + .5 * g + .2 * Math.sin((t - T_EPI) * 20) * g);
  }
}

// ---------------------------------------------------------------- pièces posées (encadrement, cadres) : vol puis pose
function piece(o, t0, d, from, spin) { PIECES.push({ o, t0, d, p: o.position.clone(), r: o.rotation.clone(), from, spin }); o.visible = false; return o; }
function updPieces(t) {
  for (const it of PIECES) {
    const o = it.o;
    if (t < it.t0) { o.visible = false; continue; }
    o.visible = true;
    const k = clamp((t - it.t0) / it.d), a = 1 - eOut(k);
    o.position.copy(it.p).addScaledVector(it.from, a);
    o.rotation.set(it.r.x + it.spin.x * a, it.r.y + it.spin.y * a, it.r.z + it.spin.z * a);
  }
}

// ---------------------------------------------------------------- porte : encadrement en pierre de taille, porte en chêne
function buildDoor() {
  const g = wallFrame(DOOR.th, 0), CY = DOOR.h - DOOR.w / 2, RI = DOOR.w / 2 - .01;
  const stones = [M(0xe8ddc7), M(0xdfd2ba), M(0xf0e6d4)];
  // piédroits : blocs alternés (harpage), de bas en haut, des deux côtés ; les blocs étroits en haut laissent passer les volets de la fenêtre 0
  const JB = [[.17, .42, .17], [.42, .66, .13], [.66, .86, .17], [.86, CY, .13]];
  // seuil en pierre (couvre le pied de l'ouverture devant le socle, présent dès 11.0) : la porte se pose dessus
  sill0 = mk(new THREE.BoxGeometry(2 * RI + .2, .17, .32), stones[1], 0, .085, .04, g); sill0.visible = false;
  JB.forEach(([y0, y1, w], j) => {
    for (const sx of [-1, 1]) {
      const m = mk(new THREE.BoxGeometry(w, y1 - y0 - .008, .25), stones[(j + (sx > 0 ? 1 : 0)) % 3], sx * (RI + w / 2), (y0 + y1) / 2, -.025, g);
      piece(m, 17.5 + .08 * j, .2, V(sx * .5, .55, .9), V(.5, sx * .6, sx * .4));
    }
  });
  // claveaux de l'arc (9, clé au milieu un peu plus grande)
  const NV = 9;
  for (let k = 0; k < NV; k++) {
    const a0 = Math.PI * k / NV + .006, a1 = Math.PI * (k + 1) / NV - .006, key = k === 4;
    const m = mk(ext(sector(RI, key ? .59 : .53, a0, a1, 3), .25, -.15), key ? stones[2] : stones[k % 2], 0, CY, 0, g);
    const ord = Math.min(k, NV - 1 - k), sx = k < 4 ? -1 : k > 4 ? 1 : 0;
    piece(m, key ? 17.94 : 17.76 + .045 * ord, key ? .16 : .17, V(sx * .4, .7, .8), V(.4, 0, sx * .7));
  }
  ev(17.55, "pierre_pose", { v: .8 }); ev(17.8, "pierre_pose", { v: .75 }); ev(18.08, "pierre_pose", { v: 1 });
  // porte en chêne : 5 planches verticales sous l'arc, pentures en fer, anneau
  doorG = new THREE.Group(); g.add(doorG); SH.door = doorG;
  leafPivot = new THREE.Group(); leafPivot.position.set(-RI + .005, 0, 0); doorG.add(leafPivot);
  const oaks = [M(COL.oak), M(0x7d5130), M(0x946239)], LW = RI - .005, NP = 5, PW = 2 * LW / NP;
  const yTop = x => CY + Math.sqrt(Math.max(0, LW * LW - x * x));
  for (let p = 0; p < NP; p++) {
    const x0 = -LW + p * PW + .004, x1 = x0 + PW - .008, s = new THREE.Shape();
    s.moveTo(x0, .175); s.lineTo(x1, .175);
    for (let i = 0; i <= 4; i++) { const x = lerp(x1, x0, i / 4); s.lineTo(x, yTop(x) - .004); }
    const geo = new THREE.ExtrudeGeometry(s, { depth: .045, bevelEnabled: false }).translate(LW, 0, .05);   // vantail de +.05 à +.095
    mk(geo, oaks[p % 3], 0, 0, 0, leafPivot);
  }
  const iron = M(COL.iron, { roughness: .55, metalness: .4 });
  const straps = merge([boxAt(.6, .055, .012, .32, .42, .102), boxAt(.6, .055, .012, .32, 1.12, .102),
    new THREE.CylinderGeometry(.04, .04, .012, 10).rotateX(Math.PI / 2).translate(.62, .42, .102),
    new THREE.CylinderGeometry(.04, .04, .012, 10).rotateX(Math.PI / 2).translate(.62, 1.12, .102),
    new THREE.CylinderGeometry(.03, .03, .012, 10).rotateX(Math.PI / 2).translate(LW * 2 - .17, .97, .102),
    boxAt(.05, .09, .01, LW * 2 - .17, .8, .101),
    ...[.42, 1.12].flatMap(y => [.08, .2, .32, .44, .56].map(x => boxAt(.022, .022, .012, x, y, .111)))]);   // clous
  mk(straps, iron, 0, 0, 0, leafPivot).castShadow = false;
  const ringM = mk(new THREE.TorusGeometry(.05, .009, 6, 14), iron, LW * 2 - .17, .91, .113, leafPivot); ringM.castShadow = false;
  doorG.visible = false;
  ev(T_DOOR_CL + .04, "porte", { v: 1 });
}
function updDoor(t) {
  sill0.visible = t >= 11.0;
  if (t < T_DOOR_IN) { doorG.visible = false; return; }
  doorG.visible = true;
  const ka = clamp((t - T_DOOR_IN) / .24), a = 1 - eOut(ka), OPEN = -1.4;
  leafPivot.position.set(-DOOR.w / 2 + .015 + .8 * a, .3 * a, 1.1 * a);
  let ang = OPEN;
  if (t >= T_DOOR_CL) { const kc = clamp((t - T_DOOR_CL) / (T_DOOR_SHUT - T_DOOR_CL)); ang = OPEN * (1 - kc * kc); }
  if (t > T_DOOR_SHUT) { const d = t - T_DOOR_SHUT; ang = d < .16 ? -.07 * Math.sin(d / .16 * Math.PI) : 0; }
  leafPivot.rotation.y = ang;
}

// ---------------------------------------------------------------- fenêtres : cadres, petits bois, appuis, vitres ; volets
function buildWindows() {
  const wood = M(0xdcc7a1), sill = M(0xe2d6bf), blue = M(COL.shutter), blue2 = M(0x426a7a);
  const HW = WIN.w / 2, CY = WIN.h / 2 - HW;                       // demi-largeur .23 ; centre de l'arc à y = .08
  SH.paneMats = []; SH.sills = [];
  // géométries communes
  const frameGeo = merge([
    boxAt(.05, CY + .31, .145, -(HW + .01), (CY - .31) / 2, .0125), boxAt(.05, CY + .31, .145, HW + .01, (CY - .31) / 2, .0125),
    ext(sector(HW - .015, HW + .035, 0, Math.PI, 8), .145, -.06).translate(0, CY, 0),
    boxAt(2 * HW + .02, .04, .145, 0, -.29, .0125),
    boxAt(.022, CY + HW - .015 + .27, .02, 0, (CY + HW - .015 - .27) / 2, .066), boxAt(2 * HW - .02, .022, .02, 0, -.06, .066)]);
  const sillGeo = boxAt(.64, .05, .23, 0, -.335, .015);
  const paneShape = new THREE.Shape(); paneShape.moveTo(-.22, -.275); paneShape.lineTo(.22, -.275); paneShape.lineTo(.22, CY); paneShape.absarc(0, CY, .22, 0, Math.PI, false); paneShape.lineTo(-.22, -.275);
  const paneGeo = new THREE.ShapeGeometry(paneShape, 8).translate(0, 0, .052);
  // volet (repère de la charnière ; côté gauche, il s'étend vers +x) : 3 planches, 2 traverses, écharpe en Z
  const SW = .262, SY0 = -.305, SY1 = .35, SHH = SY1 - SY0, SC = (SY0 + SY1) / 2;
  const plankGeo = s => merge([0, 1, 2].map(p => boxAt(SW / 3 - .004, SHH, .022, s * (.004 + SW / 6 + p * SW / 3), SC, 0)));
  const braceGeo = s => { const dx = .2, dy = .42, len = Math.hypot(dx, dy);
    return merge([boxAt(.23, .05, .012, s * .135, -.2, .017), boxAt(.23, .05, .012, s * .135, .22, .017), boxAt(.04, len, .012, s * .135, .01, .017, -s * Math.atan2(dx, dy))]); };
  const PG = { [-1]: plankGeo(1), [1]: plankGeo(-1) }, BG = { [-1]: braceGeo(1), [1]: braceGeo(-1) };
  const NOTES = [1318.5, 1480.0, 1661.2, 1975.5, 2217.5, 2637.0].map(f => [R(0, 1), f]).sort((a, b) => a[0] - b[0]).map(a => a[1]);   // notes tirées sans répétition
  WINDOWS.forEach((w, i) => {
    const g = wallFrame(w.th, w.y), tf = T_WIN(i);
    const fr = new THREE.Group(); g.add(fr);
    mk(frameGeo, wood, 0, 0, 0, fr); mk(sillGeo, sill, 0, 0, 0, fr);
    piece(fr, tf - .16, .16, V(0, .45, .6), V(-.5, 0, (i % 2 ? 1 : -1) * .3));   // vole après la coupe de 18.75
    const pm = M(COL.glass, { roughness: .16, metalness: .08, emissive: C(COL.warm), emissiveIntensity: 0 });
    SH.paneMats.push(pm);
    const pane = mk(paneGeo, pm, 0, 0, 0, g); pane.castShadow = false;
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    gl.renderOrder = 2; gl.position.set(.06, .1, .09); g.add(gl); gl.visible = false;
    SH.sills.push((() => { const v = g.localToWorld(V(0, -.31, .08)); return { x: v.x, y: v.y, z: v.z }; })());
    ev(tf, "cadre", { v: .85 }); ev(tf + .14, "vitre", { f: NOTES[i], v: .8 });
    // volets
    const ts = T_SHUT(i), sh = [];
    for (const side of [-1, 1]) {
      const hinge = new THREE.Group(); g.add(hinge);
      mk(PG[side], blue, 0, 0, 0, hinge); mk(BG[side], blue2, 0, 0, 0, hinge).castShadow = false;
      hinge.visible = false;
      const to = ts + .3 + (side > 0 ? .1 : 0);
      sh.push({ hinge, side, to });
      ev(to + .24, "volet", { v: side < 0 ? 1 : .85 });
    }
    ev(ts + .17, "clac", { v: .55 });
    WINS.push({ g, pane, gl, tf, ts, sh });
  });
}
function updWindows(t) {
  for (const W of WINS) {
    // vitre : s'enclenche (petit rebond d'échelle)
    const kp = clamp((t - (W.tf + .1)) / .12);
    W.pane.visible = t >= W.tf + .1;
    if (W.pane.visible) { const s = Math.max(.001, backOut(kp)); W.pane.scale.set(s, s, 1); }
    { const d = t - (W.tf + .2), o = d > 0 ? .85 * Math.exp(-d * 9) : 0; W.gl.visible = o > .02; W.gl.material.opacity = o; W.gl.scale.setScalar(.3 + .25 * o); }
    // volets : arrivent fermés (vol), puis s'ouvrent et se rabattent contre le mur avec un petit rebond
    for (const S of W.sh) {
      const h = S.hinge;
      if (t < W.ts) { h.visible = false; continue; }
      h.visible = true;
      const ka = clamp((t - W.ts) / .17), a = 1 - eOut(ka);
      let ang = 0;
      if (t >= S.to) {
        const d = t - S.to, k = clamp(d / .26);
        ang = SHUT_A * (k < 1 ? 1 - (1 - k) ** 2.2 : 1);
        if (d > .26) { const e = d - .26; ang -= e < .14 ? .1 * Math.sin(e / .14 * Math.PI) : 0; }
      }
      const out = clamp((ang - Math.PI / 2) / (SHUT_A - Math.PI / 2));   // au-delà de 90°, la charnière recule contre le mur
      h.position.set(S.side * (WIN.w / 2 + .038 + .012 * out), .25 * a, .098 - .063 * out + .7 * a);
      h.rotation.set(-.35 * a, S.side * ang, 0);
    }
  }
}

// ---------------------------------------------------------------- module
export function build() {
  setSeed(62);
  buildFrame();
  buildRender();
  buildShingles();
  buildDoor();
  buildWindows();
}
export function update(t) {
  updRender(t);
  updShingles(t);
  updPieces(t);
  updDoor(t);
  updWindows(t);
}
