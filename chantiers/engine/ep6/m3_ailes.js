// ===========================================================================================================
// Module m3_ailes — épisode 6 « UN MOULIN ABANDONNÉ → MAISON D'HIVER », fenêtre 21.6 → 35 s (rotation jusqu'à 62.5)
// (plans S7 : gros plan du moyeu 21.6 → 23 ; S8 : les ailes 23 → 31.6 ; S9 : contre-plongée HÉROS 31.6 → 35).
//
//   21.60          un collier en fonte (palier) apparaît sur le devant du chapeau
//   21.62 → 22.30  l'arbre moteur (bois sombre octogonal cerclé de fer) sort du chapeau et avance
//   22.12 → 22.75  le moyeu (croix en fonte à 4 mortaises) arrive d'en haut, glisse sur l'arbre en vissant
//                  un demi-tour et se bloque (22.75, petit rebond)
//   23.00 → 25.70  les 4 ailes (vergue + longeron + barreaux du pied et du bout + planche d'attaque) descendent
//                  d'au-dessus du cadre (de derrière le titre), s'emboîtent EN HAUT à T.arms[k] et se bloquent ;
//                  la croix tourne (cliquet) de 90° après chacune, puis de 45° : croix de Saint-André
//   26.40 → 29.00  treillis : les 13 barreaux de chaque aile s'enclenchent un par un, du moyeu vers le bout,
//                  sur les 4 ailes à la fois (chaque barreau sort de la vergue et file jusqu'au longeron)
//   29.05 → 31.30  toiles : sur chaque aile (à tour de rôle), un rouleau écru avance du pied vers le bout derrière
//                  le treillis, la toile se déroule (bord qui ondule, mou), puis se tend d'un coup (claquement)
//   32.20 → 34.20  HÉROS : frein desserré (bouffée de poussière au palier), coup de vent (feuilles et poussière
//                  qui traversent l'image de gauche à droite), les toiles se gonflent, la croix démarre
//   → 62.5         SH.sailRoot.rotation.z = sailAngle(t) à chaque image ; les toiles restent gonflées et frémissent
//
// Registre déposé au build : SH.sailRoot (groupe en HUB), SH.sailArms[k] (repères propres des 4 ailes, jamais
// animés après le build : tout ce que m3 anime est dans un groupe intérieur), SH.canvasMat (toile finale),
// SH.hub (groupe du moyeu, enfant de SH.sailRoot), SH.sailInfo (cotes utiles dans le repère d'aile).
// Tout est fonction pure de t (formules fermées) ; hasard : R() au build (après setSeed) ou hr().
// ===========================================================================================================
import { THREE, scene, M, mk, jit, ev, instanced, dummy, clamp, lerp, sm, lin, eOut, eIn, eInOut, backOut, hr, R, setSeed, V, C } from "../core.js";
import { HUB, SAIL, MILL, sailDir, sailAngle, sailSpeed, T, COL, SH, DEG, softTex, capNormal, capPoint } from "./layout.js";

const TAU = Math.PI * 2;
const LAND = T.arms;                                   // 23.6, 24.3, 25.0, 25.7 : chaque aile arrive en haut
const TM = {
  plate: 21.6, sh0: 21.62, sh1: 22.3,                  // palier, arbre qui sort du chapeau
  hubA: 22.12, hub0: 22.4, hub1: 22.75,                // moyeu : arrive d'en haut, glisse en vissant, se bloque
  fall: .62,                                           // durée de la descente d'une aile
  bar0: 26.4, barD: (28.84 - 26.4) / 12, barP: .16,    // barreaux : début, écart, durée d'un enclenchement
  cl0: 29.05, clD: .33, clU: 1.15,                     // toiles : début, décalage entre ailes, durée du déroulé
};
// cotes dans le repère d'une aile (+y du moyeu vers le bout, +x côté treillis, +z vers la caméra)
const STOCK0 = .12;                                    // pied de la vergue (dans la mortaise du moyeu)
const FOOT = .52, TIP = 3.03;                          // barreau du pied, barreau du bout
const SPAR_X = SAIL.w;                                 // longeron extérieur
const LEAD_X = -.16;                                   // bord de la planche d'attaque (côté menant)
const NB = SAIL.bars;                                  // 13 barreaux
const barY = i => FOOT + (i + 1) * (TIP - FOOT) / (NB + 1);
const CX0 = .055, CX1 = .59, CY0 = .57, CY1 = 2.99, CZ = -.032;   // toile (derrière le treillis)
const ROLL_R0 = .024, ROLL_R1 = .014;                  // rayon du rouleau de toile (plein → vide)

let root, hub, shaftG, plate, collar;
const arms = [], bodies = [], barIM = [], canv = [], rolls = [];
let leaves, LV = [], dust, DU = [], puff, PU = [], bump, BU = [];
let barKey = null;

function stockGeo() {          // vergue de section SAIL.stock, effilée vers le bout
  const L = SAIL.r1 - STOCK0, g = new THREE.BoxGeometry(SAIL.stock, L, SAIL.stock, 1, 3, 1);
  g.translate(0, STOCK0 + L / 2, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const k = lerp(1, .68, clamp((p.getY(i) - .5) / (SAIL.r1 - .5)));
    p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k);
  }
  g.computeVertexNormals(); return g;
}
function canvasTex() {         // toile écrue : trame légère, deux coutures en long, ourlets
  const c = document.createElement("canvas"); c.width = 64; c.height = 256; const g = c.getContext("2d");
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, 64, 256);
  for (let i = 0; i < 420; i++) { g.fillStyle = `rgba(120,98,66,${R(.02, .055).toFixed(3)})`; g.fillRect(R(0, 64), R(0, 256), 1, R(1, 5)); }
  g.fillStyle = "rgba(128,104,72,.42)"; for (const x of [21, 43]) g.fillRect(x, 0, 1, 256);
  g.fillStyle = "rgba(128,104,72,.5)"; g.fillRect(0, 0, 64, 4); g.fillRect(0, 252, 64, 4); g.fillRect(0, 0, 3, 256); g.fillRect(61, 0, 3, 256);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx;
}
function leafGeo() {
  const s = new THREE.Shape(); s.moveTo(0, -.5); s.quadraticCurveTo(.46, -.12, 0, .5); s.quadraticCurveTo(-.46, -.12, 0, -.5);
  return new THREE.ShapeGeometry(s, 3);
}
// base de la caméra (lue dans SH.SHOTS, sinon valeurs du plan S9A) pour faire traverser l'image au coup de vent
function camBasis(t) {
  let pos = V(MILL.x + 13.8 * Math.sin(12.5 * DEG), .9, MILL.z + 13.8 * Math.cos(12.5 * DEG)), tg = V(0, 4.0, -.5);
  const S = SH.SHOTS;
  if (S) { const s = S.find(s => t >= s.t0 && t < s.t1); if (s && s.f) { const r = s.f(t); pos = r[0].clone(); tg = r[1].clone(); } }
  const f = tg.clone().sub(pos).normalize(), r = f.clone().cross(V(0, 1, 0)).normalize(), u = r.clone().cross(f);
  return { pos, f, r, u };
}
const TANV = Math.tan(17 * DEG), TANH = TANV * 1080 / 1920;

// ===========================================================================================================
export function build() {
  setSeed(63);
  const wood = M(COL.wood), wood2 = M(new THREE.Color(COL.wood).offsetHSL(0, -.04, .05)), dark = M(COL.darkWood);
  const iron = M(C(COL.iron).lerp(C(0x77716a), .22), { roughness: .48, metalness: .3 }), iron2 = M(0x3b3836, { roughness: .6, metalness: .25 });

  // ---------------------------------------------------------------- groupe tournant
  root = new THREE.Group(); root.position.set(HUB.x, HUB.y, HUB.z); scene.add(root);
  SH.sailRoot = root;

  // palier (fixe) sur le devant du chapeau, là où sort l'arbre
  {
    const s = (HUB.y - MILL.capY0) / (MILL.capY1 - MILL.capY0), n = capNormal(0), p = capPoint(0, s, .06);
    plate = mk(new THREE.BoxGeometry(.46, .46, .05), iron2, p.x, p.y, p.z); plate.lookAt(p.clone().add(n));
    plate.userData.base = p.clone();
    for (const [bx, by] of [[-.17, -.17], [.17, -.17], [-.17, .17], [.17, .17]]) {
      const b = mk(new THREE.CylinderGeometry(.026, .026, .04, 6), iron, bx, by, .035, plate); b.rotation.x = Math.PI / 2; b.castShadow = false;
    }
    collar = mk(new THREE.CylinderGeometry(.18, .19, .12, 10).rotateX(Math.PI / 2), iron, HUB.x, HUB.y, p.z + .04);
  }
  // arbre moteur (enfant du groupe tournant : il tourne avec les ailes)
  {
    shaftG = new THREE.Group(); root.add(shaftG);
    const g = jit(new THREE.CylinderGeometry(.13, .13, 1.62, 8, 3).rotateX(Math.PI / 2), .006);
    mk(g, dark, 0, 0, -.73, shaftG);
    for (const z of [-1.0, -.62, -.34]) mk(new THREE.CylinderGeometry(.143, .143, .05, 8).rotateX(Math.PI / 2), iron, 0, 0, z, shaftG).castShadow = false;
  }
  // moyeu : croix en fonte à 4 mortaises
  {
    hub = new THREE.Group(); root.add(hub); SH.hub = hub;
    mk(new THREE.CylinderGeometry(.21, .23, .3, 10).rotateX(Math.PI / 2), iron, 0, 0, 0, hub);
    mk(new THREE.CylinderGeometry(.12, .15, .1, 8).rotateX(Math.PI / 2), iron, 0, 0, .19, hub);
    mk(new THREE.CylinderGeometry(.055, .055, .06, 6).rotateX(Math.PI / 2), iron2, 0, 0, .265, hub).castShadow = false;
    for (let k = 0; k < 4; k++) {
      const a = sailDir(k) - 90 * DEG, dx = -Math.sin(a), dy = Math.cos(a);
      const s = mk(new THREE.BoxGeometry(.17, .32, .21), iron, dx * .31, dy * .31, 0, hub); s.rotation.z = a;
      for (const rr of [.24, .4]) {
        const b = mk(new THREE.CylinderGeometry(.022, .022, .03, 6).rotateX(Math.PI / 2), iron2, dx * rr, dy * rr, .115, hub); b.castShadow = false;
      }
    }
  }
  // ---------------------------------------------------------------- les 4 ailes
  const cTex = canvasTex();
  const canvasMat = M(COL.canvas, { map: cTex, side: THREE.DoubleSide, roughness: .95 }); SH.canvasMat = canvasMat;
  const rollMat = M(new THREE.Color(COL.canvas).offsetHSL(0, 0, -.06), { roughness: .95 });
  const sGeo = stockGeo();
  const barGeo = new THREE.BoxGeometry(SPAR_X + .02 - LEAD_X, .032, .028);
  for (let k = 0; k < SAIL.n; k++) {
    const arm = new THREE.Group(); arm.rotation.z = sailDir(k) - 90 * DEG; root.add(arm); arms.push(arm);
    const body = new THREE.Group(); arm.add(body); bodies.push(body);   // tout ce que m3 anime est ici
    mk(sGeo, wood, 0, 0, 0, body);                                                        // vergue
    for (const y of [.5, 1.55]) mk(new THREE.BoxGeometry(.11, .045, .11), iron, 0, y, 0, body).castShadow = false;   // ferrures
    mk(new THREE.BoxGeometry(.045, TIP - FOOT + .04, .05), wood, SPAR_X, (FOOT + TIP) / 2, 0, body);   // longeron extérieur
    for (const y of [FOOT, TIP]) mk(new THREE.BoxGeometry(SPAR_X + .02 - LEAD_X, .04, .034), wood, (SPAR_X + .02 + LEAD_X) / 2, y, 0, body);   // pied, bout
    mk(new THREE.BoxGeometry(-LEAD_X - .045, TIP - FOOT, .02), wood2, (LEAD_X - .045) / 2, (FOOT + TIP) / 2, .004, body);   // planche d'attaque
    for (const x of [.215, .415]) mk(new THREE.BoxGeometry(.02, TIP - FOOT, .02), wood2, x, (FOOT + TIP) / 2, -.006, body).castShadow = false;   // lattes en long
    // barreaux du treillis
    const bi = new THREE.InstancedMesh(barGeo, wood2, NB); bi.count = 0; bi.castShadow = true; bi.receiveShadow = true; bi.frustumCulled = false;
    for (let i = 0; i < NB; i++) bi.setColorAt(i, C(0xffffff).offsetHSL(R(-.012, .012), R(-.05, .02), R(-.09, .03)));   // bois un peu varié
    bi.instanceColor.needsUpdate = true;
    body.add(bi); barIM.push(bi);
    // toile (déformée à chaque image à partir de sa forme au repos)
    const cg = new THREE.PlaneGeometry(CX1 - CX0, CY1 - CY0, 4, 26); cg.translate((CX0 + CX1) / 2, (CY0 + CY1) / 2, CZ);
    const cm = mk(cg, canvasMat, 0, 0, 0, body); cm.frustumCulled = false; cm.visible = false;
    canv.push({ mesh: cm, rest: Float32Array.from(cg.attributes.position.array), ph: R(0, TAU) });
    const rl = mk(new THREE.CylinderGeometry(1, 1, CX1 - CX0 + .01, 8).rotateZ(Math.PI / 2), rollMat, (CX0 + CX1) / 2, CY0, CZ - ROLL_R0, body);
    rl.castShadow = false; rl.visible = false; rolls.push(rl);
    body.visible = false;
  }
  SH.sailArms = arms;
  SH.canvasZAt = canvasZAt;
  SH.sailInfo = { stockZ: SAIL.stock / 2, sparX: SPAR_X, sparZ: .025, foot: FOOT, tip: TIP, barY: Array.from({ length: NB }, (_, i) => barY(i)), canvasZ: CZ, canvas: [CX0, CX1, CY0, CY1] };

  // ---------------------------------------------------------------- coup de vent : feuilles, poussière, bouffée du frein
  const B = camBasis(32.9);
  {
    const N = 120, cols = [0x7a9a3a, 0xa8a040, 0xc98a2e, 0x6d9447, 0xb5652a, 0x8fae4a, 0xd0a43c];
    leaves = instanced(leafGeo(), M(0xffffff, { side: THREE.DoubleSide, roughness: .8, emissive: 0x2e2a20 }), N);
    for (let i = 0; i < N; i++) {
      const d = i % 4 === 3 ? R(9.5, 11) : R(3.2, 9.5), ts = 32.28 + 1.55 * Math.pow(R(0, 1), 1.25);
      LV.push({ d, ts, cd: R(.5, .95) * (.75 + .3 * d / 9.5), vy: R(-.72, .62), dv: R(-.12, .32), s: R(.1, .19) * (.8 + .04 * d),
        p1: R(0, TAU), p2: R(0, TAU), w: [R(4, 11), R(3, 9), R(5, 13)] });
      leaves.setColorAt(i, C(cols[i % cols.length]).offsetHSL(R(-.02, .02), 0, R(-.05, .05)));
    }
    leaves.instanceColor.needsUpdate = true;
    LV.B = B;
  }
  function points(n, size, color) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(n * 4), 4));
    const m = new THREE.Points(g, new THREE.PointsMaterial({ size, map: softTex(), vertexColors: true, transparent: true, depthWrite: false, color }));
    m.renderOrder = 2; m.frustumCulled = false; m.visible = false; scene.add(m); return m;
  }
  dust = points(26, 1.35, 0xd2c6ad);
  for (let i = 0; i < 26; i++) DU.push({ d: R(4.5, 11), ts: 32.25 + R(0, 1.5), cd: R(.8, 1.3), vy: R(-.8, .5), dv: R(.0, .3), p: R(0, TAU) });
  bump = points(5 * 12, .5, 0xe6dcc6);   // petites bouffées de poussière : moyeu bloqué, ailes emboîtées
  [TM.hub1, ...LAND].forEach((tb, j) => {
    for (let i = 0; i < 12; i++) {
      const a = j === 0 ? R(0, TAU) : (i % 2 ? 0 : Math.PI) + R(-.7, .7);
      BU.push({ j, tb: tb + R(0, .04), a, sp: R(.25, .6), life: R(.45, .75), up: R(.05, .3) });
    }
  });
  puff = points(26, .62, 0xe2d7c0);
  for (let i = 0; i < 26; i++) { const a = R(0, TAU); PU.push({ a, sp: R(.5, 1.1), ts: 32.2 + R(0, .12), life: R(.7, 1.1), y: R(-.08, .08) }); }

  // ---------------------------------------------------------------- sons
  ev(TM.sh0, "arbre", { d: +(TM.sh1 - TM.sh0 + .05).toFixed(2) });
  ev(TM.hub1, "moyeu");
  for (let k = 0; k < 4; k++) {
    ev(LAND[k], "aile_pose");
    if (k < 3) ev(LAND[k] + .12, "cliquet", { d: .3 }); else ev(25.85, "cliquet", { d: .4 });
  }
  const SC = [392.0, 440.0, 493.88, 587.33, 659.25, 783.99, 880.0];   // gamme (sans mélodie : tirage au hasard)
  for (let i = 0, prev = -1; i < NB; i++) {
    let j = Math.floor(R(0, SC.length)); if (j === prev) j = (j + 1 + Math.floor(R(0, SC.length - 1))) % SC.length; prev = j;
    ev(TM.bar0 + i * TM.barD + TM.barP * .8, "barreau", { f: SC[j], n: 4, v: .75 });
  }
  for (let k = 0; k < 4; k++) {
    const u0 = TM.cl0 + k * TM.clD;
    ev(u0, "toile", { d: TM.clU });
    ev(u0 + TM.clU + .08, "toile_claque");
  }
  ev(T.brake, "frein");
  ev(T.brake + .15, "rafale", { v: 1 });
  ev(T.brake, "ailes_tournent", { d: +(62.5 - T.brake).toFixed(2) });
}

// ===========================================================================================================
const _v = new THREE.Vector3();
function windK(t) { return sm(32.3, 32.72, t) * (1.22 - .34 * sm(32.75, 33.9, t)); }

// Profondeur z de la toile de l'aile k (repère d'aile) au point de repos (x, y), à l'instant t. Pure fonction de t.
// Déposée en SH.canvasZAt pour m5 (liseré de neige collé à la toile gonflée).
function canvasZAt(k, x, y, t) {
  const c = canv[k], u0 = TM.cl0 + k * TM.clD, u1 = u0 + TM.clU, tc = u1 + .08;
  const p = lin(u0, u1, t), front = lerp(CY0, CY1, p * p * (3 - 2 * p));
  if (y > front) return CZ;
  const u = clamp((x - CX0) / (CX1 - CX0)), v = clamp((y - CY0) / (CY1 - CY0)), su = Math.sin(Math.PI * u);
  const dt = t - tc, slack = t < tc ? 1 : Math.max(-.4, Math.exp(-dt * 10) * Math.cos(dt * TAU * 6));   // mou, puis claquement amorti
  const wind = windK(t), spin = sailSpeed(t) / (40 * DEG);
  let z = CZ;
  const behind = front - y;
  if (t < u1 + .05) z += .016 * Math.sin(behind * 24 - t * 15 + c.ph) * Math.exp(-behind * 2.4) * (.25 + .75 * u) * (1 - p * p);
  z -= .028 * slack * su * (.55 + .45 * Math.sin(v * 17 + c.ph));
  z -= .036 * wind * su * Math.pow(Math.sin(Math.PI * v), .6);                  // gonflée vers l'arrière par le vent
  z += .005 * wind * (.5 + .5 * spin) * Math.sin(t * 11 + v * 9 + c.ph) * su;   // frémit en tournant
  return Math.max(-.078, Math.min(-.02, z));
}

function updCanvas(k, t) {
  const c = canv[k], rl = rolls[k], u0 = TM.cl0 + k * TM.clD, u1 = u0 + TM.clU, tc = u1 + .08;
  if (t < u0 - .22) { c.mesh.visible = false; rl.visible = false; return; }
  const p = lin(u0, u1, t), pe = p * p * (3 - 2 * p), front = lerp(CY0, CY1, pe);
  // rouleau : arrive au pied (pop), avance en roulant, disparaît quand la toile est tendue
  rl.visible = t < tc;
  if (rl.visible) {
    const r = lerp(ROLL_R0, ROLL_R1, pe), pop = backOut(lin(u0 - .22, u0 - .02, t));
    rl.position.set((CX0 + CX1) / 2, front, CZ - r);
    rl.scale.set(Math.max(.001, pop), r, r);
    rl.rotation.x = -(front - CY0) / ((ROLL_R0 + ROLL_R1) / 2);
  }
  c.mesh.visible = t >= u0;
  if (!c.mesh.visible) return;
  const pos = c.mesh.geometry.attributes.position, a = pos.array, rest = c.rest;
  for (let i = 0; i < pos.count; i++) {
    const x = rest[3 * i], y = rest[3 * i + 1];
    a[3 * i + 1] = Math.min(y, front); a[3 * i + 2] = canvasZAt(k, x, y, t);
  }
  pos.needsUpdate = true;
}

export function update(t) {
  if (!root) return;
  root.rotation.z = sailAngle(t);
  root.updateMatrixWorld(true);   // matrices monde à jour tout de suite : m4/m5 peuvent lire la pose des ailes dans leur update(t)

  // ---------------------------------------------------------------- palier, arbre, moyeu
  plate.visible = collar.visible = t >= TM.plate;
  if (plate.visible) { const s = Math.max(.001, backOut(lin(TM.plate, TM.plate + .22, t))); plate.scale.setScalar(s); collar.scale.setScalar(s); }
  shaftG.visible = t >= TM.sh0;
  if (shaftG.visible) {
    const p = lin(TM.sh0, TM.sh1, t);
    let z = -.95 * (1 - p * p * (3 - 2 * p));
    const d = t - TM.sh1; if (d > 0 && d < .4) z -= .02 * Math.exp(-d * 12) * Math.sin(d * TAU * 6);   // petit choc en butée
    shaftG.position.z = z;
  }
  hub.visible = t >= TM.hubA;
  if (hub.visible) {
    const pa = lin(TM.hubA, TM.hub0, t), pb = lin(TM.hub0, TM.hub1, t);
    let y = 1.1 * (1 - eOut(pa)), z = .5 * (1 - eIn(pb));
    const d = t - TM.hub1; if (d > 0 && d < .6) z += .035 * Math.exp(-d * 11) * Math.abs(Math.sin(d * Math.PI * 7));
    hub.position.set(0, y, z);
    hub.rotation.z = -Math.PI * (1 - eInOut(pb));
  }

  // ---------------------------------------------------------------- les ailes descendent et s'emboîtent
  const ang = root.rotation.z;
  for (let k = 0; k < 4; k++) {
    const b = bodies[k], L = LAND[k], t0 = L - TM.fall;
    b.visible = t >= t0;
    if (!b.visible) continue;
    if (t < L) {
      const p = lin(t0, L, t), off = 6.8 * (1 - p) * (1 - .7 * p);
      const c = k * 90 * DEG - ang;                         // compense la rotation de la croix : l'aile descend droit
      const sway = .05 * (1 - p) * Math.sin(p * 7 + k);
      b.rotation.set(0, 0, c + sway);
      b.position.set(-Math.sin(c) * off, Math.cos(c) * off, 0);
    } else {
      const d = t - L;
      if (d < .6) {
        b.position.set(0, .05 * Math.exp(-d * 12) * Math.abs(Math.sin(d * TAU * 5)), 0);
        b.rotation.set(0, 0, .022 * Math.exp(-d * 9) * Math.sin(d * TAU * 4.5));
      } else { b.position.set(0, 0, 0); b.rotation.set(0, 0, 0); }
      const dj = t - T.brake;   // frein desserré : petite secousse des ailes (groupes intérieurs, finie à 32.65)
      if (dj > 0 && dj < .45) b.rotation.z = .011 * Math.exp(-dj * 9) * Math.sin(dj * TAU * 7);
    }
  }

  // ---------------------------------------------------------------- barreaux du treillis
  const barEnd = TM.bar0 + (NB - 1) * TM.barD + TM.barP;
  const key = t < TM.bar0 ? "none" : t >= barEnd ? "done" : t;
  if (key !== barKey) {
    barKey = key;
    let n = 0;
    if (key === "done") n = NB; else if (key !== "none") n = Math.min(NB, Math.floor((t - TM.bar0) / TM.barD) + 1);
    const len = SPAR_X + .02 - LEAD_X;
    for (const bi of barIM) {
      bi.count = n;
      for (let i = 0; i < n; i++) {
        const p = key === "done" ? 1 : lin(TM.bar0 + i * TM.barD, TM.bar0 + i * TM.barD + TM.barP, t);
        const s = Math.max(.02, backOut(p));
        dummy.position.set(LEAD_X + len * s / 2, barY(i), .05 * Math.sin(Math.PI * p));
        dummy.rotation.set(0, 0, 0); dummy.scale.set(s, 1, 1); dummy.updateMatrix(); bi.setMatrixAt(i, dummy.matrix);
      }
      bi.instanceMatrix.needsUpdate = true;
    }
  }

  // ---------------------------------------------------------------- toiles
  for (let k = 0; k < 4; k++) updCanvas(k, t);

  // ---------------------------------------------------------------- bouffées d'impact (22.75 → 26.5)
  bump.visible = t >= TM.hub1 && t < LAND[3] + .8;
  if (bump.visible) {
    const P = bump.geometry.attributes.position, Cc = bump.geometry.attributes.color;
    BU.forEach((b, i) => {
      const q = (t - b.tb) / b.life, ok = q >= 0 && q <= 1, qq = clamp(q), r = b.sp * eOut(qq);
      if (b.j === 0) P.setXYZ(i, HUB.x + Math.cos(b.a) * (.25 + r), HUB.y + Math.sin(b.a) * (.25 + r) + b.up * qq, HUB.z - .12 + .15 * qq);
      else P.setXYZ(i, HUB.x + Math.cos(b.a) * (.12 + r), HUB.y + .48 + Math.sin(b.a) * r * .5 + b.up * qq, HUB.z + .06 + .1 * qq);
      Cc.setXYZW(i, 1, 1, 1, ok ? .38 * (1 - qq) * sm(0, .15, qq) : 0);
    });
    P.needsUpdate = Cc.needsUpdate = true;
  }

  // ---------------------------------------------------------------- coup de vent (32.2 → 34.8)
  const gust = t >= T.brake - .05 && t < 34.9;
  leaves.count = gust ? LV.length : 0;
  dust.visible = puff.visible = gust;
  if (gust) {
    const B = LV.B;
    LV.forEach((l, i) => {
      const q = (t - l.ts) / l.cd;
      if (q < 0 || q > 1) { dummy.position.set(0, -50, 0); dummy.scale.setScalar(.001); dummy.rotation.set(0, 0, 0); }
      else {
        const sx = -1.35 + 2.7 * q, vy = l.vy + l.dv * q + .07 * Math.sin(q * 7 + l.p1), dd = l.d + .5 * Math.sin(q * 4 + l.p2);
        dummy.position.copy(B.pos).addScaledVector(B.f, dd).addScaledVector(B.r, sx * TANH * dd).addScaledVector(B.u, vy * TANV * dd);
        const dt = t - l.ts;
        dummy.rotation.set(l.p1 + dt * l.w[0], l.p2 + dt * l.w[1], dt * l.w[2]);
        dummy.scale.setScalar(l.s);
      }
      dummy.updateMatrix(); leaves.setMatrixAt(i, dummy.matrix);
    });
    leaves.instanceMatrix.needsUpdate = true;
    {
      const P = dust.geometry.attributes.position, Cc = dust.geometry.attributes.color;
      DU.forEach((d, i) => {
        const q = (t - d.ts) / d.cd, ok = q >= 0 && q <= 1, qq = clamp(q);
        const sx = -1.4 + 2.8 * qq, vy = d.vy + d.dv * qq + .05 * Math.sin(qq * 5 + d.p);
        _v.copy(B.pos).addScaledVector(B.f, d.d).addScaledVector(B.r, sx * TANH * d.d).addScaledVector(B.u, vy * TANV * d.d);
        P.setXYZ(i, _v.x, _v.y, _v.z); Cc.setXYZW(i, 1, 1, 1, ok ? .16 * Math.sin(Math.PI * qq) : 0);
      });
      P.needsUpdate = Cc.needsUpdate = true;
    }
    {
      const P = puff.geometry.attributes.position, Cc = puff.geometry.attributes.color, z0 = plate.userData.base.z + .1;
      PU.forEach((u, i) => {
        const q = (t - u.ts) / u.life, ok = q >= 0 && q <= 1, qq = clamp(q), r = .2 + u.sp * eOut(qq) * 1.25;
        P.setXYZ(i, HUB.x + Math.cos(u.a) * r, HUB.y + u.y + Math.sin(u.a) * r * .8 + .25 * qq, z0 + .5 * eOut(qq));
        Cc.setXYZW(i, 1, 1, 1, ok ? .55 * (1 - qq) * (1 - qq) * sm(0, .08, qq) : 0);
      });
      P.needsUpdate = Cc.needsUpdate = true;
    }
  }
}
