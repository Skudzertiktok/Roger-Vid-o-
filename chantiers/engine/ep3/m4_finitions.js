// ===========================================================================================================
// Module m4_finitions — épisode 3, fenêtre 36.2 → 46 s (les objets restent jusqu'à 62.5 s).
// Plan S8 de scene3.js : fenêtres de haut en bas (36.2 → 38.2), porte en gros plan (38.2 → 40.4), puis long recul en
// orbite jusqu'au cadre héros (40.4 → 46.0). Les horaires ont été vérifiés par projection : ce qui n'entre pas dans le
// cadre au moment prévu par le storyboard a été décalé DANS la fenêtre (voir le rapport) :
//   36.30 / 36.60 / 36.90 / 37.20  cadres blancs w4, w3, w2, w1 qui glissent depuis le large (intérieurs en CanvasTexture :
//          lit à l'édredon rouge, bibliothèque et fauteuil, poêle et bouilloire avec plante, escalier en colimaçon et applique)
//   37.70  la porte arrondie bleu canard glisse en place, ouverte ; 38.05 → 38.45 elle se ferme sur sa charnière (rebond)
//   38.60  poignée en laiton ; 38.90 / 39.10 deux marches en pierre tombent ; 39.40 / 39.60 deux lanternes murales (θ ±20°)
//   40.50  couronne de Noël sur la porte (gros plan : la porte est le seul sujet du cadre à ce moment)
//   41.55  le fil de la guirlande se déroule en hélice de 2 tours (du haut vers le bas) ; 41.60 → 42.65 36 ampoules
//   42.25 / 42.35 / 42.75  tuyau de poêle (θ −90°) : coude, conduit qui pousse, chapeau qui tombe (visible à gauche du fût)
//   42.85  le banc tombe (il entre dans le cadre à ce moment-là)
//   43.10  le poteau d'amarrage pousse ; 43.25 la barque rouge tombe dans la mer (éclaboussure, ronds) puis danse sur
//          seaY() jusqu'à la fin ; 43.42 la corde se tend du poteau à la proue
//   43.40 → 44.20  10 boules sur le petit sapin ; 44.30 étoile dorée (éclat)
//   44.50 → 45.95  chapeaux de neige, du bas vers le haut : rochers du bord, gros rochers, rebord du socle, banc, poteau,
//          lanternes, sapins (étage par étage), appuis de fenêtres, plancher de la galerie (45.80, vu dans le cadre héros) ;
//   46.15  sommet du dôme : la plaque de neige s'étale depuis le sommet (premier gros plan de S9 sur la lanterne)
// Registre déposé au build : SH.winGlassMats [w1..w4] (émissif .12), SH.doorLanternMats, SH.garlandBulbMats (36, du haut
// vers le bas), SH.baubleMats, SH.starMat, SH.boatLanternMat, SH.wreathMat (perles lumineuses de la couronne),
// SH.pipeTop, SH.boat, SH.bench (+ SH.snowCapMat). Émissifs à 0 au build ; m4 n'y touche plus ensuite (m5 les pilote).
// Lu : SH.rimRocks, SH.boulders, SH.pines, SH.smallPine (scene3.js) ; SH.galleryFloor, SH.dome (+ userData R/apex) (m3 :
// neige de la galerie et du dôme seulement si m3 est là ; le chapeau du dôme est un enfant de SH.dome, parallèle à ses facettes).
// Tout est une fonction pure de t ; hasard : R() au build (après setSeed) ou hr(). Aucune PointLight, aucune ombre portée
// pour les petits objets.
// ===========================================================================================================
import { THREE, scene, M, jit, ev, clamp, lerp, sm, lin, eOut, eIn, eInOut, backOut, bounce, hr, R, setSeed, V, C } from "../core.js";
import {
  SH, COL, DEG, DR, rAt, APO, TILT, onFacet, DOOR, WINS, PIPE, BENCH, MOOR, BOAT, GALLERY, seaY, softTex,
} from "./layout.js";

const TAU = Math.PI * 2;
const ROOT = new THREE.Group();

// ---------------------------------------------------------------- horaires (s)
const T = {
  win: { w4: 36.3, w3: 36.6, w2: 36.9, w1: 37.2 }, winD: .25,
  door: 37.7, doorD: .3, swing0: 38.05, swing1: 38.45,
  knob: 38.6, steps: [38.9, 39.1], lant: [39.4, 39.6],
  wreath: 40.5,
  wire: 41.55, wireEnd: 42.62, bulb0: 41.6, bulbDt: .03,
  stub: 42.25, pipe: 42.35, cap: 42.75,
  bench: 42.85,
  moor: 43.1, boat: 43.25, boatFall: .3, rope: 43.42, ropeD: .25,
  baub0: 43.4, baub1: 44.2, star: 44.3,
  caps: [44.5, 46.15],
};

// ---------------------------------------------------------------- petites aides
const k01 = (t, t0, d) => clamp((t - t0) / d);
const popS = (t, t0, d = .28) => t < t0 ? 0 : Math.max(.001, backOut(k01(t, t0, d)));
const wob = (t, t0, a, w = 26, k = 9) => t < t0 ? 0 : a * Math.exp(-(t - t0) * k) * Math.sin((t - t0) * w);
const dropY = (t, t0, d, h) => (1 - bounce(k01(t, t0, d))) * h;        // chute avec rebonds (contact à t0 + .364 d)
function part(geo, mat, x = 0, y = 0, z = 0, parent = ROOT, shadow = false) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m;
}
function grp(x = 0, y = 0, z = 0, parent = ROOT) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }
const boxG = (w, h, d) => new THREE.BoxGeometry(w, h, d);
// fusion simple (non indexée) de géométries déjà placées : un seul draw call par matériau
function merge(list) {
  const pos = [];
  for (const [geo, mtx] of list) {
    const g = (geo.index ? geo.toNonIndexed() : geo.clone()); if (mtx) g.applyMatrix4(mtx);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) pos.push(p.getX(i), p.getY(i), p.getZ(i));
  }
  const out = new THREE.BufferGeometry(); out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); out.computeVertexNormals();
  return out;
}
const mtx = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(s, s, s));

let MAT = null;
function buildMats() {
  MAT = {
    white: M(COL.white, { roughness: .6 }),
    door: M(COL.door, { roughness: .65 }), doorDark: M(0x1f4c4f, { roughness: .8 }),
    iron: M(COL.ironDark, { roughness: .55, metalness: .4 }),
    brass: M(COL.brass, { roughness: .28, metalness: .75 }),
    stone: [M(0x9d968a), M(0x8f887c)],
    pipe: M(0x1e1e1e, { roughness: .45, metalness: .5 }),
    wood: M(COL.wood, { roughness: .75 }), woodDark: M(0x6b5240, { roughness: .85 }), oar: M(0xc9a06a, { roughness: .7 }),
    rope: M(0xd9c39a, { roughness: 1 }),
    boat: M(COL.boat, { roughness: .55, side: THREE.DoubleSide }), boatIn: M(0x8a2a22, { roughness: .8 }),
    wire: M(0x1e3326, { roughness: .6 }),
    green: [M(0x2d5a3a), M(0x3a6e45), M(0x24503a)], berry: M(0xc0392b, { roughness: .45 }), bow: M(0xb8282b, { roughness: .5 }),
    gold: M(0xe8b84a, { roughness: .3, metalness: .6 }),
    snow: M(COL.snow, { roughness: .85, side: THREE.DoubleSide }),
    splash: M(0xeefaff, { roughness: .2, emissive: 0x9fd8e6, emissiveIntensity: .25 }),
  };
  SH.snowCapMat = MAT.snow;
}

// ===========================================================================================================
// INTÉRIEURS (CanvasTexture) : pièce chaude vue à travers la vitre, rideaux crème, reflet du verre.
function interiorTex(kind) {
  const W = 256, H = 352, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const g = cv.getContext("2d");
  const rect = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const ell = (c, x, y, rx, ry, rot = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); g.fill(); };
  const poly = (c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); };
  const glow = (x, y, r, a = .7, col = "255,206,140") => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  };
  // mur courbe de la tour : enduit ocre éclairé chaud, plancher en bois
  let gr = g.createLinearGradient(0, 0, W, 0);
  gr.addColorStop(0, "#8a4a2c"); gr.addColorStop(.5, "#c9844f"); gr.addColorStop(1, "#8a4a2c");
  rect(gr, 0, 0, W, H);
  for (let i = 0; i < 6; i++) rect("rgba(90,40,20,.10)", 0, 40 + i * 44, W, 2);           // joints de l'enduit
  const FY = 270;
  gr = g.createLinearGradient(0, FY, 0, H); gr.addColorStop(0, "#6e4527"); gr.addColorStop(1, "#4a2d18"); rect(gr, 0, FY, W, H - FY);
  for (let i = 0; i < 5; i++) rect("rgba(30,15,5,.35)", 0, FY + 8 + i * 17, W, 2);
  if (kind === "w1") {          // escalier en colimaçon + applique murale
    glow(70, 95, 120, .65);
    rect("#3a2414", 150, 20, 14, 252);                                         // fût central
    for (let i = 0; i < 9; i++) {                                              // marches en éventail qui montent
      const y = 262 - i * 28, left = i % 2 === 0, x0 = 157, len = 70 - (i % 3) * 6;
      const x1 = left ? x0 - len : x0 + len;
      poly(i % 2 ? "#b07a48" : "#9c6a3c", [[x0, y], [x1, y + (left ? 6 : 4)], [x1, y + 16], [x0, y + 12]]);
      poly("#d9a56c", [[x0, y], [x1, y + (left ? 6 : 4)], [x1 + (left ? 8 : -8), y - 4], [x0, y - 6]]);
    }
    g.strokeStyle = "#2a180c"; g.lineWidth = 5; g.beginPath(); g.moveTo(92, 270); g.bezierCurveTo(240, 220, 60, 150, 220, 60); g.stroke();
    rect("#2b1b10", 60, 92, 22, 8); ell("#2b1b10", 72, 104, 14, 9);                // applique
    glow(72, 112, 40, 1, "255,236,180"); ell("#fff3c8", 72, 112, 9, 11);
    ell("rgba(120,40,30,.85)", 60, 300, 50, 12);                               // tapis
  } else if (kind === "w2") {   // poêle en fonte, bouilloire, plante
    glow(110, 205, 120, .7, "255,170,90");
    rect("#26201c", 56, 60, 16, 125); rect("#26201c", 22, 52, 50, 16);          // conduit qui part à gauche (vers le tuyau)
    rect("#2c2622", 40, 180, 100, 86); rect("#1d1916", 36, 172, 108, 12);       // corps du poêle
    rect("#1d1916", 44, 264, 10, 12); rect("#1d1916", 126, 264, 10, 12);
    gr = g.createRadialGradient(90, 228, 2, 90, 228, 34); gr.addColorStop(0, "#fff0a0"); gr.addColorStop(.5, "#ff9a30"); gr.addColorStop(1, "#a83a10");
    g.fillStyle = gr; g.beginPath(); g.roundRect(64, 204, 52, 44, 10); g.fill();
    ell("#2f7f84", 92, 156, 26, 18); rect("#2f7f84", 70, 156, 44, 14);         // bouilloire
    poly("#2f7f84", [[116, 152], [140, 136], [143, 140], [118, 162]]);
    g.strokeStyle = "#1c4c50"; g.lineWidth = 5; g.beginPath(); g.arc(92, 146, 18, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
    ell("rgba(255,255,255,.35)", 146, 120, 10, 14); ell("rgba(255,255,255,.22)", 154, 96, 14, 18);
    rect("#b4552e", 182, 222, 46, 46); rect("#c86a3c", 178, 216, 54, 10);       // pot de terre cuite
    for (let i = 0; i < 9; i++) { const a = -2.6 + i * .4; ell(i % 2 ? "#4f8a3c" : "#3d7232", 205 + Math.cos(a) * 26, 196 + Math.sin(a) * 30, 9, 22, a + Math.PI / 2); }
    rect("#7a4a2a", 170, 70, 80, 8);                                            // étagère + tasses
    rect("#e9e2d0", 182, 54, 14, 16); rect("#c0392b", 204, 54, 14, 16); rect("#e8b84a", 226, 56, 12, 14);
  } else if (kind === "w3") {   // bibliothèque, fauteuil, lampadaire
    glow(196, 120, 110, .7);
    rect("#5a3420", 14, 40, 112, 232);                                          // bibliothèque
    const BOOK = ["#c0392b", "#2f6f73", "#e8b84a", "#3d7232", "#e9e2d0", "#8e44ad", "#d35400", "#1f4c6e"];
    for (let s = 0; s < 4; s++) {
      const y0 = 52 + s * 56; rect("#3b2213", 20, y0 + 46, 100, 6);
      let x = 22; let k = s * 3;
      while (x < 114) { const w = 8 + (hr(k, s) * 8 | 0), h = 30 + (hr(s, k) * 14 | 0); rect(BOOK[k % 8], x, y0 + 46 - h, Math.min(w, 118 - x), h); x += w + 1; k++; }
    }
    rect("#2a1a10", 210, 60, 5, 210); poly("#f3d9a0", [[188, 62], [236, 62], [226, 28], [198, 28]]);   // lampadaire
    glow(212, 70, 46, .9, "255,236,180");
    poly("#a8322a", [[136, 196], [236, 196], [240, 270], [132, 270]]);          // fauteuil
    rect("#8e2a22", 140, 150, 92, 56); rect("#c0392b", 128, 186, 20, 70); rect("#c0392b", 224, 186, 20, 70);
    rect("#e8b84a", 160, 176, 40, 26);
  } else {                      // w4 : lit à l'édredon rouge, table de nuit, cadre
    glow(128, 110, 130, .6);
    rect("#6e4426", 26, 150, 204, 18); rect("#7a4a2a", 26, 120, 18, 150); rect("#7a4a2a", 212, 120, 18, 150);   // tête de lit
    ell("#f4efe4", 84, 178, 36, 16); ell("#f4efe4", 172, 178, 36, 16);         // oreillers
    poly("#c0392b", [[30, 196], [226, 196], [240, 268], [16, 268]]);             // édredon
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) rect((i + j) % 2 ? "#e06a50" : "#f2d2b8", 42 + i * 48, 206 + j * 30, 18, 12);
    rect("#a02a22", 16, 262, 224, 8);
    rect("#5a3420", 96, 46, 64, 52); rect("#9fc8d8", 102, 52, 52, 40);          // cadre : un petit phare !
    rect("#f1ede4", 124, 60, 8, 28); rect("#c23b2f", 124, 70, 8, 6); rect("#c23b2f", 122, 58, 12, 4);
    rect("#4a2d18", 0, 228, 22, 44); glow(10, 214, 30, .9, "255,230,160"); ell("#fff3c8", 10, 220, 4, 7);
  }
  // rideaux crème, tringle
  for (const side of [0, 1]) {
    const x0 = side ? W - 46 : 0, cx = side ? W : 0;
    poly("#efe2c6", side ? [[W, 0], [W - 46, 0], [W - 30, 150], [W - 52, H], [W, H]] : [[0, 0], [46, 0], [30, 150], [52, H], [0, H]]);
    for (let i = 0; i < 3; i++) rect("rgba(150,110,70,.28)", x0 + 8 + i * 12, 0, 3, H);
    rect("#b4552e", cx - (side ? 40 : 0), 160, 40, 9);                          // embrasse
  }
  rect("#5a3420", 0, 0, W, 10);
  // vignette et reflet du verre
  gr = g.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, 230); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(30,12,4,.45)");
  rect(gr, 0, 0, W, H);
  g.fillStyle = "rgba(255,255,255,.13)"; g.beginPath(); g.moveTo(0, 120); g.lineTo(150, 0); g.lineTo(200, 0); g.lineTo(0, 170); g.fill();
  g.fillStyle = "rgba(255,255,255,.08)"; g.beginPath(); g.moveTo(0, 200); g.lineTo(240, 0); g.lineTo(256, 0); g.lineTo(256, 14); g.lineTo(0, 222); g.fill();
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}

// ===========================================================================================================
// FENÊTRES : cadre blanc (4 montants + croisillon + appui), vitre à intérieur, chapeau de neige sur l'appui.
const WINDOWS = [];
function buildWindows() {
  const mats = {};
  for (const w of WINS) {
    const th = w.th * DEG, g = grp();
    onFacet(g, th, w.y, DR.frame);
    const OW = .42, OH = .56, S = .05, DEP = .12, ZC = -.02;
    const fr = merge([
      [boxG(OW, S, DEP), mtx(0, OH / 2 - S / 2, ZC)], [boxG(OW, S, DEP), mtx(0, -OH / 2 + S / 2, ZC)],
      [boxG(S, OH - 2 * S, DEP), mtx(-OW / 2 + S / 2, 0, ZC)], [boxG(S, OH - 2 * S, DEP), mtx(OW / 2 - S / 2, 0, ZC)],
      [boxG(.024, OH - 2 * S, .03), mtx(0, 0, .015)], [boxG(OW - 2 * S, .024, .03), mtx(0, .05, .015)],
      [boxG(.44, .035, .16), mtx(0, -OH / 2 - .012, .0)],
    ]);
    part(fr, MAT.white, 0, 0, 0, g, true);
    const glassMat = M(0xffffff, { map: interiorTex(w.name), emissive: 0xffd2a0, emissiveIntensity: .12, roughness: .35 });
    glassMat.emissiveMap = glassMat.map;
    part(new THREE.PlaneGeometry(.34, .48), glassMat, 0, 0, .005, g).renderOrder = 1;     // vitre (ordre 1 du contrat)
    const cap = part(jit(boxG(.42, .03, .1, 4, 1, 1), .006), MAT.snow, 0, -OH / 2 + .02, .03, g); cap.visible = false;
    mats[w.name] = glassMat;
    WINDOWS.push({ w, g, base: g.position.clone(), nrm: V(Math.sin(th), 0, Math.cos(th)), t0: T.win[w.name], cap });
  }
  SH.winGlassMats = [mats.w1, mats.w2, mats.w3, mats.w4];
  for (const W of WINDOWS) ev(W.t0 + T.winD * .8, "fenetre", { v: .8 });
}
function updWindows(t) {
  for (const W of WINDOWS) {
    W.g.visible = t >= W.t0;
    if (!W.g.visible) continue;
    const k = k01(t, W.t0, T.winD);
    W.g.position.copy(W.base).addScaledVector(W.nrm, .8 * (1 - eOut(k)));
    W.g.scale.setScalar(1 + wob(t, W.t0 + T.winD, .05, 30, 10));
  }
}

// ===========================================================================================================
// PORTE : groupe extérieur qui glisse ; groupe charnière (bord gauche) qui se ferme ; poignée ; couronne.
let door = null;
const DW = .565, DH = .8, DR0 = DW / 2;     // largeur (renfoncement .58), partie droite sous le centre de l'arc (y 2.2)
function buildDoor() {
  const g = grp(); onFacet(g, 0, DOOR.y1, 0);
  const sh = new THREE.Shape();
  sh.moveTo(0, -DH); sh.lineTo(DW, -DH); sh.lineTo(DW, 0); sh.absarc(DR0, 0, DR0, 0, Math.PI, false); sh.lineTo(0, -DH);
  const slabG = new THREE.ExtrudeGeometry(sh, { depth: .05, bevelEnabled: false, curveSegments: 5 });
  const hinge = grp(-DW / 2, 0, .095, g);
  part(slabG, MAT.door, 0, 0, 0, hinge, true);
  // rainures verticales (planches), pentures en fer, deux clous
  const grooves = [];
  for (const fx of [.25, .5, .75]) {
    const x = DW * fx, top = Math.sqrt(DR0 * DR0 - (x - DR0) ** 2) - .045, len = top + DH - .05;
    grooves.push([boxG(.012, len, .006), mtx(x, -DH + .025 + len / 2, .052)]);
  }
  part(merge(grooves), MAT.doorDark, 0, 0, 0, hinge);
  const straps = [];
  for (const y of [-.64, -.18]) { straps.push([boxG(.27, .032, .01), mtx(.135, y, .055)]); straps.push([new THREE.CylinderGeometry(.02, .02, .012, 8), mtx(.02, y, .057, Math.PI / 2)]); }
  part(merge(straps), MAT.iron, 0, 0, 0, hinge);
  // poignée en laiton (rosace + bouton) : enfant de la charnière, apparaît à 38.6
  const knob = grp(DW - .075, -.42, .05, hinge);
  part(new THREE.CylinderGeometry(.028, .028, .012, 10).rotateX(Math.PI / 2), MAT.brass, 0, 0, .006, knob);
  part(new THREE.CylinderGeometry(.009, .009, .04, 6).rotateX(Math.PI / 2), MAT.brass, 0, 0, .025, knob);
  part(new THREE.SphereGeometry(.035, 10, 7), MAT.brass, 0, 0, .055, knob);
  knob.visible = false;
  // couronne : 16 touffes vertes en anneau, baies, nœud rouge, 8 perles lumineuses (SH.wreathMat)
  const wreath = grp(DW / 2, -.05, .055, hinge), inner = grp(0, 0, 0, wreath);
  const tuft = [[], [], []];
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * TAU, r = .16 + R(-.01, .01);
    tuft[i % 3].push([jit(new THREE.IcosahedronGeometry(R(.052, .064), 0), .012), mtx(Math.cos(a) * r, Math.sin(a) * r, R(.0, .03), R(0, 6), R(0, 6), R(0, 6))]);
  }
  tuft.forEach((l, k) => part(merge(l), MAT.green[k], 0, 0, 0, inner));
  const ber = [];
  for (let i = 0; i < 6; i++) { const a = .5 + i * 1.02 + R(-.2, .2), r = .16 + R(-.03, .03); ber.push([new THREE.IcosahedronGeometry(.018, 0), mtx(Math.cos(a) * r, Math.sin(a) * r, .07)]); }
  part(merge(ber), MAT.berry, 0, 0, 0, inner);
  const bow = [];
  for (const s of [-1, 1]) bow.push([boxG(.085, .05, .022), mtx(s * .048, -.17, .075, 0, 0, s * .45)]);
  for (const s of [-1, 1]) bow.push([boxG(.024, .095, .014), mtx(s * .03, -.225, .07, 0, 0, s * .25)]);
  bow.push([boxG(.036, .036, .032), mtx(0, -.17, .082)]);
  part(merge(bow), MAT.bow, 0, 0, 0, inner);
  const wreathMat = M(0xfff1d0, { roughness: .35, emissive: COL.bulb, emissiveIntensity: 0 });
  const beads = [];
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .2; beads.push([new THREE.SphereGeometry(.014, 6, 4), mtx(Math.cos(a) * .158, Math.sin(a) * .158, .085)]); }
  part(merge(beads), wreathMat, 0, 0, 0, inner);
  SH.wreathMat = wreathMat;
  wreath.visible = false;
  door = { g, hinge, knob, wreath, base: g.position.clone(), nrm: V(0, 0, 1) };
  ev(T.door + T.doorD * .8, "toc", { v: .7 });
  ev(T.swing0 + .05, "charniere");
  ev(T.swing1, "porte");
  ev(T.swing1 + .07, "loquet");
  ev(T.knob, "poignee");
  ev(T.wreath, "couronne");
}
function updDoor(t) {
  const D = door;
  D.g.visible = t >= T.door;
  if (!D.g.visible) return;
  const k = k01(t, T.door, T.doorD);
  D.g.position.copy(D.base).addScaledVector(D.nrm, .8 * (1 - eOut(k)));
  let a;
  if (t < T.swing0) a = -1.5 + .03 * Math.sin((t - T.door) * 7) * (1 - k01(t, T.door, .35));
  else if (t < T.swing1) a = -1.5 * (1 - eIn(k01(t, T.swing0, T.swing1 - T.swing0)));
  else a = -.07 * Math.exp(-(t - T.swing1) * 13) * Math.abs(Math.sin((t - T.swing1) * 26));
  D.hinge.rotation.y = a;
  D.knob.visible = t >= T.knob;
  if (D.knob.visible) D.knob.scale.setScalar(popS(t, T.knob, .22));
  D.wreath.visible = t >= T.wreath;
  if (D.wreath.visible) {
    D.wreath.scale.setScalar(popS(t, T.wreath, .3));
    D.wreath.rotation.z = wob(t, T.wreath + .1, .2, 14, 4.5);
  }
}

// ===========================================================================================================
// ENTRÉE : deux marches en pierre (chute) et deux lanternes murales à θ ±20° (pop).
const STEPS = [{ y: 1.165, z: 1.66, w: 1.0 }, { y: 1.04, z: 1.96, w: 1.1 }];
let steps = [], lanterns = [];
function buildEntrance() {
  steps = STEPS.map((s, i) => {
    const m = part(jit(boxG(s.w, .13, .3, 3, 1, 1), .012), MAT.stone[i], 0, s.y, s.z, ROOT, false);
    m.visible = false;
    const t0 = T.steps[i]; ev(t0 + .45 * .364, "marche", { v: i ? .8 : 1 });
    return { m, y: s.y, t0 };
  });
  const mats = [];
  for (const sgn of [-1, 1]) {
    const thF = sgn * 30 * DEG, thL = sgn * 20 * DEG, y = 2.3, g = grp();
    onFacet(g, thF, y, .03);
    const p = rAt(y) * APO + .03, dt = p * Math.tan(thL - thF);
    g.position.addScaledVector(V(Math.cos(thF), 0, -Math.sin(thF)), dt);
    const glass = M(0xfff1c9, { roughness: .4, emissive: COL.amber, emissiveIntensity: 0 });
    mats.push(glass);
    const z = .14;
    part(merge([
      [boxG(.065, .2, .016), mtx(0, .03, .008)],                          // platine murale
      [boxG(.02, .02, .15), mtx(0, .13, .075)],                           // potence
      [boxG(.014, .016, .16), mtx(0, .065, .06, Math.PI / 4.2)],          // jambe de force
      [new THREE.CylinderGeometry(.004, .004, .03, 4), mtx(0, .105, z)],  // crochet
      [new THREE.ConeGeometry(.072, .055, 4).rotateY(Math.PI / 4), mtx(0, .065, z)],
      [boxG(.105, .012, .105), mtx(0, .036, z)],
      [boxG(.012, .15, .012), mtx(-.049, -.045, z - .049)], [boxG(.012, .15, .012), mtx(.049, -.045, z - .049)],
      [boxG(.012, .15, .012), mtx(-.049, -.045, z + .049)], [boxG(.012, .15, .012), mtx(.049, -.045, z + .049)],
      [boxG(.105, .014, .105), mtx(0, -.125, z)],
      [new THREE.ConeGeometry(.022, .035, 4).rotateX(Math.PI), mtx(0, -.15, z)],
    ]), MAT.iron, 0, 0, 0, g);
    part(boxG(.09, .14, .09), glass, 0, -.045, z, g);
    const cap = part(jit(new THREE.ConeGeometry(.08, .03, 4, 1).rotateY(Math.PI / 4), .004), MAT.snow, 0, .1, z, g); cap.visible = false;
    g.visible = false;
    const t0 = T.lant[sgn < 0 ? 0 : 1];
    lanterns.push({ g, t0, cap });
    ev(t0, "lanterne");
  }
  SH.doorLanternMats = mats;
}
function updEntrance(t) {
  for (const s of steps) {
    s.m.visible = t >= s.t0;
    if (s.m.visible) s.m.position.y = s.y + dropY(t, s.t0, .45, 1.3);
  }
  for (const L of lanterns) {
    L.g.visible = t >= L.t0;
    if (L.g.visible) L.g.scale.setScalar(popS(t, L.t0, .26));
  }
}

// ===========================================================================================================
// TUYAU DE POÊLE (θ −90°, côté −x) : manchette + coude, conduit vertical qui pousse (4.0 → 5.3), colliers, chapeau.
const PX = -1.35;
let pipe = null;
function buildPipe() {
  const yS = PIPE.y0, yT = PIPE.y1, wall = rAt(yS) * APO;
  const stub = grp();
  const len = -PX - wall + .02;
  part(merge([
    [new THREE.CylinderGeometry(.07, .07, len, 10), mtx(-(wall - .02 + len / 2), yS, 0, 0, 0, Math.PI / 2)],
    [new THREE.CylinderGeometry(.095, .095, .03, 10), mtx(-(wall + .01), yS, 0, 0, 0, Math.PI / 2)],
    [new THREE.SphereGeometry(.072, 10, 6), mtx(PX, yS, 0)],
  ]), MAT.pipe, 0, 0, 0, stub, true);
  stub.visible = false;
  const vert = grp(PX, yS, 0);
  const vg = new THREE.CylinderGeometry(.07, .07, yT - yS, 10); vg.translate(0, (yT - yS) / 2, 0);
  const rings = [];
  for (const y of [.5, .95]) rings.push([new THREE.CylinderGeometry(.078, .078, .03, 10), mtx(0, y, 0)]);
  rings.push([new THREE.CylinderGeometry(.08, .08, .04, 10), mtx(0, yT - yS - .02, 0)]);
  part(merge([[vg, null], ...rings]), MAT.pipe, 0, 0, 0, vert, true);
  // colliers vers le mur (hors du passage de la guirlande, qui croise θ −90° vers y 5.06)
  const br = [];
  for (const y of [4.45, 4.8]) {
    const w = rAt(y) * APO, L = -PX - w - .06;
    br.push([boxG(L, .022, .03), mtx(-(w + L / 2), y - yS, 0)]);
    br.push([new THREE.TorusGeometry(.078, .009, 4, 12).rotateX(Math.PI / 2), mtx(PX + 0, y - yS, 0)]);
  }
  const brM = part(merge(br.map(([g, m]) => [g, new THREE.Matrix4().makeTranslation(-PX, 0, 0).multiply(m)])), MAT.iron, 0, 0, 0, vert);
  brM.position.x = 0;
  vert.visible = false;
  const cap = grp(PX, yT, 0);
  part(merge([
    [new THREE.ConeGeometry(.16, .1, 10), mtx(0, .13, 0)],
    [new THREE.CylinderGeometry(.006, .006, .09, 3), mtx(.06, .04, 0, 0, 0, -.5)],
    [new THREE.CylinderGeometry(.006, .006, .09, 3), mtx(-.03, .04, .052, .5, 0, .25)],
    [new THREE.CylinderGeometry(.006, .006, .09, 3), mtx(-.03, .04, -.052, -.5, 0, .25)],
  ]), MAT.pipe, 0, 0, 0, cap, true);
  cap.visible = false;
  pipe = { stub, vert, cap, wall };
  SH.pipeTop = V(PX, 5.45, 0);
  ev(T.stub + .04, "poele", { v: .8 });
  ev(T.pipe + .2, "poele", { v: .9 });
  ev(T.cap + .45 * .364, "poele", { v: .7 });
}
function updPipe(t) {
  const P = pipe;
  P.stub.visible = t >= T.stub;
  if (P.stub.visible) { const s = popS(t, T.stub, .22); P.stub.scale.set(s, 1, 1); P.stub.position.x = (1 - s) * -P.wall; }
  P.vert.visible = t >= T.pipe;
  if (P.vert.visible) P.vert.scale.set(1, Math.max(.001, eOut(k01(t, T.pipe, .3))), 1);
  P.cap.visible = t >= T.cap;
  if (P.cap.visible) P.cap.position.y = PIPE.y1 + dropY(t, T.cap, .45, 1.0);
}

// ===========================================================================================================
// BANC (bois sur pieds en fonte) : tombe à 42.85 ; neige sur l'assise et le dossier.
let bench = null;
function buildBench() {
  const g = grp(BENCH.x, BENCH.y, BENCH.z); g.rotation.y = BENCH.ry;
  const wd = [];
  for (const z of [-.085, 0, .085]) wd.push([boxG(.92, .03, .075), mtx(0, .43, z)]);
  for (const y of [.6, .72]) wd.push([boxG(.92, .07, .025), mtx(0, y, -.15 - (y - .6) * .25, -.22)]);
  part(merge(wd), MAT.wood, 0, 0, 0, g, true);
  const ir = [];
  for (const x of [-.4, .4]) {
    ir.push([boxG(.04, .43, .04), mtx(x, .215, .1)]);
    ir.push([boxG(.04, .8, .04), mtx(x, .4, -.15, -.12)]);
    ir.push([boxG(.04, .04, .3), mtx(x, .41, -.03)]);
    ir.push([boxG(.04, .03, .3), mtx(x, .58, -.01)]);
    ir.push([boxG(.04, .16, .03), mtx(x, .5, .11)]);
  }
  part(merge(ir), MAT.iron, 0, 0, 0, g, true);
  const snow = grp(0, 0, 0, g);
  part(jit(boxG(.86, .028, .24, 6, 1, 2), .006), MAT.snow, 0, .458, 0, snow);
  part(jit(boxG(.86, .022, .05, 6, 1, 1), .005), MAT.snow, 0, .765, -.18, snow);
  for (const x of [-.4, .4]) part(boxG(.05, .018, .28), MAT.snow, x, .604, -.01, snow);
  for (const m of snow.children) m.visible = false;
  g.visible = false;
  bench = { g, snow };
  SH.bench = g;
  ev(T.bench + .5 * .364, "poutre", { v: .9 });
}
function updBench(t) {
  const B = bench;
  B.g.visible = t >= T.bench;
  if (B.g.visible) {
    B.g.position.y = BENCH.y + dropY(t, T.bench, .5, 2.4);
    B.g.rotation.z = wob(t, T.bench + .18, .05, 30, 9);
  }
}

// ===========================================================================================================
// GUIRLANDE : hélice de 2 tours à r(y) + .10, de (θ −50°, y 6.95) à (θ −50°, y 2.70), pas constant 2.125 m/tour.
// Ce tracé (cherché par calcul) passe à ≥ .25 m des 4 cadres, de la porte, des lanternes et du manchon du tuyau ;
// il croise θ −90° vers y 5.06, entre le conduit et le mur (au-dessus des colliers). Fil qui se déroule (drawRange),
// 36 ampoules qui éclosent derrière la tête du fil.
const GAR = { th0: -50, y0: 6.95, y1: 2.70, turns: 2, NB: 36 };
let garland = null;
const garPt = u => {         // u ∈ [0, 1] du haut vers le bas
  const th = (GAR.th0 + 360 * GAR.turns * u) * DEG, y = lerp(GAR.y0, GAR.y1, u), r = rAt(y) + DR.frame;
  return V(Math.sin(th) * r, y, Math.cos(th) * r);
};
function buildGarland() {
  const pts = []; for (let i = 0; i <= 240; i++) pts.push(garPt(i / 240));
  const curve = new THREE.CatmullRomCurve3(pts);
  const SEG = 480, RS = 4;
  const wire = part(new THREE.TubeGeometry(curve, SEG, .008, RS, false), MAT.wire);
  wire.visible = false;
  const bulbs = [], mats = [];
  const sockG = new THREE.CylinderGeometry(.012, .015, .028, 6), bulbG = new THREE.SphereGeometry(.042, 8, 6);
  for (let i = 0; i < GAR.NB; i++) {
    const u = (i + .5) / GAR.NB, p = garPt(u), g = grp(p.x, p.y, p.z);
    const mat = M(0xfff3d6, { roughness: .3, emissive: COL.bulb, emissiveIntensity: 0 });
    part(sockG, MAT.wire, 0, -.016, 0, g);
    const b = part(bulbG, mat, 0, -.062, 0, g); b.scale.set(1, 1.2, 1);
    g.rotation.set(hr(i, 1) * .3 - .15, 0, hr(i, 2) * .3 - .15);
    g.visible = false;
    bulbs.push({ g, t0: T.bulb0 + T.bulbDt * i, u });
    mats.push(mat);
  }
  SH.garlandBulbMats = mats;
  garland = { wire, bulbs, idx: wire.geometry.index.count, SEG, RS };
  ev(T.wire, "pop", { v: .35 });
  ev(T.bulb0, "guirlande_pose", { n: GAR.NB, d: +(T.bulbDt * (GAR.NB - 1)).toFixed(2) });
}
function updGarland(t) {
  const G = garland;
  G.wire.visible = t >= T.wire;
  if (G.wire.visible) {
    const k = k01(t, T.wire, T.wireEnd - T.wire);
    const segs = Math.max(1, Math.ceil(G.SEG * k));
    G.wire.geometry.setDrawRange(0, k >= 1 ? Infinity : segs * G.RS * 6);
  }
  for (const b of G.bulbs) {
    b.g.visible = t >= b.t0;
    if (b.g.visible) b.g.scale.setScalar(popS(t, b.t0, .14));
  }
}

// ===========================================================================================================
// POTEAU D'AMARRAGE, BARQUE ROUGE, CORDE, ÉCLABOUSSURE ET RONDS DANS L'EAU
let moor = null, boat = null, rope = null, splash = null, ripples = [];
const BOAT_YAW = (260 - 90) * DEG;   // rotation.y : proue vers θ 260° (vers l'îlot, ≈ 37° du poteau), vue de trois quarts du cadre héros
const BOAT_L = 1.0;
const BP = BOAT;                     // position du contrat (layout.js)
function hullGeo() {
  const U = [-1, -.66, -.33, 0, .33, .66, 1], Wd = [.17, .215, .235, .235, .215, .15, .012], Dp = [.11, .15, .165, .165, .155, .13, .09], Sh = [.04, .03, .025, .025, .035, .06, .11];
  const NP = 7, pos = [], idx = [];
  U.forEach((u, i) => {
    for (let j = 0; j < NP; j++) {
      const ph = lerp(-Math.PI / 2, Math.PI / 2, j / (NP - 1));
      pos.push(u * BOAT_L / 2, Sh[i] - (Dp[i] + Sh[i]) * Math.pow(Math.cos(ph), .75), Wd[i] * Math.sin(ph));
    }
  });
  for (let i = 0; i < U.length - 1; i++) for (let j = 0; j < NP - 1; j++) {
    const a = i * NP + j, b = a + 1, c = a + NP, d = c + 1; idx.push(a, c, b, b, c, d);
  }
  for (let j = 1; j < NP - 1; j++) idx.push(0, j, j + 1);          // tableau arrière
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const ng = g.toNonIndexed(); ng.computeVertexNormals();
  return { g: ng, U, Wd, Sh };
}
function buildBoat() {
  // poteau
  const mg = grp(MOOR.x, MOOR.y, MOOR.z);
  const pg = new THREE.CylinderGeometry(.06, .068, .62, 7); pg.translate(0, .31, 0);
  part(merge([[jit(pg, .006), null]]), MAT.woodDark, 0, 0, 0, mg, true);
  part(merge([[new THREE.CylinderGeometry(.072, .072, .03, 7), mtx(0, .6, 0)], [new THREE.SphereGeometry(.05, 7, 3, 0, TAU, 0, Math.PI / 2), mtx(0, .615, 0)]]), MAT.iron, 0, 0, 0, mg);
  part(new THREE.TorusGeometry(.078, .022, 5, 10).rotateX(Math.PI / 2), MAT.rope, 0, .47, 0, mg);
  part(new THREE.TorusGeometry(.076, .02, 5, 10).rotateX(Math.PI / 2), MAT.rope, 0, .51, 0, mg);
  const mcap = part(jit(new THREE.SphereGeometry(.08, 7, 3, 0, TAU, 0, Math.PI / 2), .006), MAT.snow, 0, .63, 0, mg); mcap.scale.y = .45; mcap.visible = false;
  mg.visible = false;
  moor = { g: mg, top: V(MOOR.x, MOOR.y + .5, MOOR.z), cap: mcap };
  ev(T.moor + .2, "toc", { v: .6 });
  // barque
  const bg = grp(BP.x, BP.y, BP.z), body = grp(0, 0, 0, bg);
  const H = hullGeo();
  part(H.g, MAT.boat, 0, 0, 0, body, true);
  const strip = (s) => new THREE.CatmullRomCurve3(H.U.map((u, i) => V(u * BOAT_L / 2, H.Sh[i] + .004, s * H.Wd[i])));
  part(new THREE.TubeGeometry(strip(1), 24, .016, 4, false), MAT.white, 0, 0, 0, body);
  part(new THREE.TubeGeometry(strip(-1), 24, .016, 4, false), MAT.white, 0, 0, 0, body);
  part(merge([
    [boxG(.66, .014, .26), mtx(-.02, -.11, 0)],                 // plancher
    [boxG(.06, .024, .44), mtx(.08, -.005, 0)],                 // banc de nage
    [boxG(.13, .022, .3), mtx(-.37, .005, 0)],                  // banc arrière
  ]), MAT.wood, 0, 0, 0, body);
  const oar = [];
  for (const s of [-1, 1]) {
    oar.push([new THREE.CylinderGeometry(.011, .011, .78, 5), mtx(-.02, .03, s * .1, 0, s * .14, Math.PI / 2 - .06)]);
    oar.push([boxG(.15, .008, .065), mtx(.38, .055, s * .1 + s * .055, 0, s * .14, -.06)]);
  }
  part(merge(oar), MAT.oar, 0, 0, 0, body);
  part(new THREE.TorusGeometry(.022, .006, 4, 8), MAT.iron, BOAT_L / 2 - .02, .1, 0, body);
  // petite lanterne sur le banc arrière
  const lanMat = M(0xfff1c9, { roughness: .4, emissive: COL.amber, emissiveIntensity: 0 });
  const lg = grp(-.37, .016, 0, body);
  part(merge([
    [boxG(.07, .012, .07), mtx(0, .006, 0)], [boxG(.075, .01, .075), mtx(0, .098, 0)],
    [new THREE.ConeGeometry(.05, .035, 4).rotateY(Math.PI / 4), mtx(0, .12, 0)],
    [new THREE.TorusGeometry(.018, .004, 4, 8, Math.PI), mtx(0, .14, 0)],
    [boxG(.008, .09, .008), mtx(-.031, .052, -.031)], [boxG(.008, .09, .008), mtx(.031, .052, -.031)],
    [boxG(.008, .09, .008), mtx(-.031, .052, .031)], [boxG(.008, .09, .008), mtx(.031, .052, .031)],
  ]), MAT.iron, 0, 0, 0, lg);
  part(boxG(.055, .08, .055), lanMat, 0, .052, 0, lg);
  SH.boatLanternMat = lanMat;
  bg.visible = false;
  boat = { g: bg, body, bow: V(BOAT_L / 2 - .02, .1, 0) };
  SH.boat = bg;
  ev(T.boat, "petit_plouf");
  ev(T.rope + .1, "toc", { v: .3 });
  // corde : 12 tronçons (InstancedMesh) entre le haut du poteau et l'anneau de proue
  rope = new THREE.InstancedMesh(new THREE.CylinderGeometry(.009, .009, 1, 4).translate(0, .5, 0), MAT.rope, 12);
  rope.count = 0; rope.frustumCulled = false; rope.castShadow = false; ROOT.add(rope);
  // éclaboussure : 22 gouttes balistiques
  const NS = 22, sm_ = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), MAT.splash, NS);
  sm_.count = 0; sm_.frustumCulled = false; sm_.castShadow = false; ROOT.add(sm_);
  const D = []; for (let i = 0; i < NS; i++) D.push({ az: i / NS * TAU + R(-.2, .2), vh: R(.5, 1.3), vu: R(1.4, 2.6), s: R(.016, .03), d: R(0, .05) });
  splash = { mesh: sm_, D };
  // deux ronds dans l'eau (anneaux plats qui épousent la mer)
  for (let k = 0; k < 2; k++) {
    const N = 40, geo = new THREE.BufferGeometry(), pos = new Float32Array((N + 1) * 2 * 3), idx = [];
    for (let i = 0; i < N; i++) { const a = 2 * i, b = a + 1, c = a + 2, d = a + 3; idx.push(a, c, b, b, c, d); }
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setIndex(idx);
    const mat = new THREE.MeshBasicMaterial({ color: 0xf2fbff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
    const m = new THREE.Mesh(geo, mat); m.renderOrder = 2; m.frustumCulled = false; m.visible = false; ROOT.add(m);
    ripples.push({ m, mat, N, t0: T.boat + k * .28 });
  }
}
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = V(0, 0, 0), _v2 = V(0, 0, 0), _up = V(0, 1, 0), _s = V(1, 1, 1);
function boatPose(t, out) {        // position et orientation de la barque (formules fermées)
  const x = BP.x, z = BP.z, ca = Math.cos(BOAT_YAW + .06 * Math.sin(.5 * t)), sa = Math.sin(BOAT_YAW + .06 * Math.sin(.5 * t));
  // axe de la barque (local +x) en monde : (cos yaw·…) : rotation.y = yaw → x' = (cos, 0, −sin)
  const ax = ca, az = -sa, h = BOAT_L * .4, w = .2;
  const yB = seaY(x + ax * h, z + az * h, t), yS = seaY(x - ax * h, z - az * h, t);
  const yP = seaY(x - az * w, z + ax * w, t), yQ = seaY(x + az * w, z - ax * w, t);
  let y = (yB + yS + yP + yQ) / 4 + .03;
  const pitch = Math.atan2(yB - yS, 2 * h), roll = Math.atan2(yQ - yP, 2 * w);
  const s = t - T.boat;
  let fallY = 0, dip = 0, extraR = 0;
  if (s < 0) { const k = clamp(1 + s / T.boatFall); fallY = 1.7 * (1 - k * k); extraR = .25 * (1 - k); }
  else { dip = -.07 * Math.exp(-s * 5.5) * Math.cos(s * 11); extraR = .12 * Math.exp(-s * 3.2) * Math.sin(s * 9); }
  out.y = y + fallY + dip; out.pitch = pitch + extraR * .5; out.roll = roll + .035 * Math.sin(1.7 * t) + extraR;
  out.yaw = Math.atan2(sa, ca);
  return out;
}
const _pose = {};
function updBoat(t) {
  // poteau
  moor.g.visible = t >= T.moor;
  if (moor.g.visible) moor.g.scale.set(1, Math.max(.001, backOut(k01(t, T.moor, .28))), 1);
  // barque
  const B = boat, t0 = T.boat - T.boatFall;
  B.g.visible = t >= t0;
  if (!B.g.visible) { rope.count = 0; splash.mesh.count = 0; for (const r of ripples) r.m.visible = false; return; }
  const P = boatPose(t, _pose);
  B.g.position.set(BP.x, P.y, BP.z);
  B.g.rotation.set(P.roll, P.yaw, P.pitch, "YXZ");
  // corde (tendue en chaînette entre le poteau et la proue)
  if (t >= T.rope) {
    B.g.updateMatrixWorld(true);
    const bow = _v2.copy(B.bow).applyMatrix4(B.g.matrixWorld), top = moor.top;
    const k = eOut(k01(t, T.rope, T.ropeD)), N = 12, n = Math.max(1, Math.ceil(N * k));
    const sag = .22 + .03 * Math.sin(1.3 * t);
    const pt = (u, o) => o.lerpVectors(top, bow, u).setY(lerp(top.y, bow.y, u) - 4 * sag * u * (1 - u));
    const a = V(0, 0, 0), b = V(0, 0, 0);
    for (let i = 0; i < n; i++) {
      pt(i / N, a); pt(Math.min(k, (i + 1) / N), b);
      const L = a.distanceTo(b); _v.subVectors(b, a).normalize();
      _q.setFromUnitVectors(_up, _v); _s.set(1, Math.max(.0001, L), 1); _m4.compose(a, _q, _s); rope.setMatrixAt(i, _m4);
    }
    rope.count = n; rope.instanceMatrix.needsUpdate = true;
  } else rope.count = 0;
  // éclaboussure
  const s = t - T.boat;
  if (s >= 0 && s < 1.2) {
    let n = 0;
    const y0 = seaY(BP.x, BP.z, T.boat) + .02;
    for (const d of splash.D) {
      const a = s - d.d; if (a < 0) continue;
      const y = y0 + d.vu * a - 4.9 * a * a; if (y < y0 - .05) continue;
      const r = .32 + d.vh * a;
      _m4.makeScale(d.s, d.s * 1.3, d.s).setPosition(BP.x + Math.cos(d.az) * r, y, BP.z + Math.sin(d.az) * r * .8);
      splash.mesh.setMatrixAt(n++, _m4);
    }
    splash.mesh.count = n; if (n) splash.mesh.instanceMatrix.needsUpdate = true;
  } else splash.mesh.count = 0;
  // ronds dans l'eau
  for (const r of ripples) {
    const a = t - r.t0;
    r.m.visible = a >= 0 && a < 1.6;
    if (!r.m.visible) continue;
    const k = a / 1.6, rad = .45 + 1.25 * eOut(k), wdt = .05 + .05 * k;
    r.mat.opacity = .55 * (1 - k) * Math.min(1, a / .08);
    const p = r.m.geometry.attributes.position;
    for (let i = 0; i <= r.N; i++) {
      const an = i / r.N * TAU, c = Math.cos(an), sn = Math.sin(an);
      for (let j = 0; j < 2; j++) {
        const rr = rad + (j ? wdt : 0), x = BP.x + c * rr * 1.15, z = BP.z + sn * rr;
        p.setXYZ(2 * i + j, x, seaY(x, z, t) + .012, z);
      }
    }
    p.needsUpdate = true;
  }
}

// ===========================================================================================================
// PETIT SAPIN : 10 boules sur les bords des étages (face au cadre héros) puis étoile dorée ; éclats.
let baubles = [], star = null;
const BAUBLE_COLS = [0xc0392b, 0xe8b84a, 0xf4efe4, 0xc0392b, 0x2f6f9e, 0xe8b84a, 0xc0392b, 0xf4efe4, 0xe8b84a, 0xc0392b];
const HERO_CAM = V(14.2, 10.5, 21.8);
function buildPineDeco() {
  const pine = SH.smallPine, cones = pine?.userData?.cones;
  if (!pine || !cones || cones.length < 3) return;
  pine.updateMatrixWorld(true);
  const axis = V().setFromMatrixPosition(pine.matrixWorld);
  const camAng = Math.atan2(HERO_CAM.x - axis.x, HERO_CAM.z - axis.z);   // θ (depuis +z vers +x) de la caméra vue du sapin
  const PLAN = [{ tier: 0, n: 4, a0: -64, a1: 60, r: .052, f: .74 }, { tier: 1, n: 3, a0: -50, a1: 54, r: .047, f: .76 }, { tier: 2, n: 3, a0: -42, a1: 46, r: .042, f: .78 }];
  const mats = [];
  let k = 0;
  for (const P of PLAN) {
    const cone = cones[P.tier], pos = cone.geometry.attributes.position;
    const A = V().fromBufferAttribute(pos, 0).applyMatrix4(cone.matrixWorld);
    const B = []; for (let j = 0; j < 7; j++) B.push(V().fromBufferAttribute(pos, 8 + j).applyMatrix4(cone.matrixWorld));
    for (let i = 0; i < P.n; i++) {
      const ang = camAng + (lerp(P.a0, P.a1, i / Math.max(1, P.n - 1)) + R(-5, 5)) * DEG;
      const dir = V(Math.sin(ang), 0, Math.cos(ang));
      let hit = null;
      for (let j = 0; j < 7; j++) {
        const a = B[j], b = B[(j + 1) % 7];
        const ax = a.x - axis.x, az = a.z - axis.z, bx = b.x - axis.x, bz = b.z - axis.z;
        const den = dir.x * (bz - az) - dir.z * (bx - ax); if (Math.abs(den) < 1e-6) continue;
        const s = (ax * (bz - az) - az * (bx - ax)) / den, u = (ax * dir.z - az * dir.x) / den;
        if (s > 0 && u >= 0 && u <= 1) hit = V().lerpVectors(a, b, u);
      }
      if (!hit) continue;
      // accrochée sur la pente de l'étage (aux 3/4 de la pointe vers le bord), un peu détachée de la surface
      const S = V().lerpVectors(A, hit, P.f + .04 * (hr(k, 7) - .5)), out = V(hit.x - axis.x, 0, hit.z - axis.z).normalize();
      const hang = S.clone().addScaledVector(out, P.r * .55);
      const g = grp(hang.x, hang.y, hang.z), col = BAUBLE_COLS[k % BAUBLE_COLS.length];
      const mat = M(col, { roughness: .18, metalness: .35, emissive: col, emissiveIntensity: 0 });
      part(new THREE.CylinderGeometry(P.r * .32, P.r * .32, P.r * .4, 6), MAT.gold, 0, -P.r * .1, 0, g);
      part(new THREE.IcosahedronGeometry(P.r, 1), mat, 0, -P.r * 1.2, 0, g);
      g.visible = false;
      const t0 = T.baub0 + (T.baub1 - T.baub0) * k / 9;
      baubles.push({ g, t0 });
      mats.push(mat);
      addGlint(t0, V(hang.x, hang.y - P.r * 1.2, hang.z), .3, .28, C(col).lerp(C(0xffffff), .6).multiplyScalar(2));
      ev(t0, "pop", { v: .35 });
      k++;
    }
  }
  SH.baubleMats = mats;
  // étoile à 5 branches extrudée, debout sur la pointe, face au cadre héros
  const apex = V().fromBufferAttribute(cones[2].geometry.attributes.position, 0).applyMatrix4(cones[2].matrixWorld);
  const sh = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .05 : .118; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const sg = new THREE.ExtrudeGeometry(sh, { depth: .03, bevelEnabled: true, bevelThickness: .01, bevelSize: .008, bevelSegments: 1 }); sg.translate(0, 0, -.015);
  const smat = M(0xffcf4a, { roughness: .3, metalness: .5, emissive: 0xffb020, emissiveIntensity: 0 });
  const at = V(apex.x, apex.y + .13, apex.z), g = grp(at.x, at.y, at.z);
  part(sg, smat, 0, 0, 0, g);
  part(new THREE.CylinderGeometry(.007, .007, .1, 4), MAT.gold, 0, -.09, 0, g);
  g.rotation.y = camAng; g.visible = false;
  star = { g, ry: camAng };
  SH.starMat = smat;
  addGlint(T.star, at, 1.1, .7, C(0xfff0c0).multiplyScalar(3), 1.2);
  addGlint(T.star + .16, V(at.x + .04, at.y + .04, at.z), .55, .45, C(0xffe8a0).multiplyScalar(2.2), -1.6);
  ev(T.star, "etoile");
}
function updPineDeco(t) {
  for (const b of baubles) {
    b.g.visible = t >= b.t0;
    if (!b.g.visible) continue;
    b.g.scale.setScalar(popS(t, b.t0, .2));
    b.g.rotation.set(wob(t, b.t0, .35, 13, 3.5), 0, wob(t, b.t0 + .05, .25, 11, 3.5));
  }
  if (star) {
    star.g.visible = t >= T.star;
    if (star.g.visible) { star.g.scale.setScalar(popS(t, T.star, .32)); star.g.rotation.y = star.ry + 2 * TAU * (1 - eOut(k01(t, T.star, .5))); }
  }
}

// ---------------------------------------------------------------- éclats (sprites additifs)
let GLINT_TEX = null;
const GLINTS = [];
function glintTex() {
  const N = 128, cv = document.createElement("canvas"); cv.width = cv.height = N; const g = cv.getContext("2d"), img = g.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = (x + .5) / N * 2 - 1, v = (y + .5) / N * 2 - 1, r = Math.hypot(u, v);
    const rays = Math.exp(-Math.abs(u) * 34) * Math.exp(-Math.abs(v) * 2.6) + Math.exp(-Math.abs(v) * 34) * Math.exp(-Math.abs(u) * 2.6);
    const a = Math.min(1, Math.exp(-r * r * 30) + rays) * Math.max(0, 1 - r * r);
    const o = (y * N + x) * 4; img.data[o] = img.data[o + 1] = img.data[o + 2] = 255; img.data[o + 3] = Math.round(255 * a);
  }
  g.putImageData(img, 0, 0); const tex = new THREE.CanvasTexture(cv); return tex;
}
function addGlint(t0, p, s, life, col, spin = .8) {
  if (!GLINT_TEX) GLINT_TEX = glintTex();
  const mat = new THREE.SpriteMaterial({ map: GLINT_TEX, color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 });
  const sp = new THREE.Sprite(mat); sp.position.copy(p); sp.visible = false; sp.renderOrder = 4; ROOT.add(sp);
  GLINTS.push({ sp, mat, t0, s, life, spin });
}
function updGlints(t) {
  for (const G of GLINTS) {
    const a = t - G.t0;
    G.sp.visible = a >= 0 && a < G.life;
    if (!G.sp.visible) continue;
    const k = a / G.life;
    G.sp.scale.setScalar(Math.max(.001, G.s * Math.sin(Math.PI * Math.min(1, k * 1.15)) ** .7));
    G.mat.opacity = 1 - k * k; G.mat.rotation = G.spin * a + .3;
  }
}

// ===========================================================================================================
// CHAPEAUX DE NEIGE (44.5 → 46.15), du bas vers le haut.
const CAPS = [];
// couche de neige sur les faces tournées vers le haut d'un rocher (relevées de « lift ») + jupe sur le bord
function topShell(mesh, lift = .04, minNy = .42) {
  mesh.updateMatrixWorld(true);
  let g = mesh.geometry; if (g.index) g = g.toNonIndexed();
  const P = g.attributes.position, mw = mesh.matrixWorld, tris = [];
  const a = V(), b = V(), c = V(), n = V(), e1 = V(), e2 = V();
  for (let i = 0; i + 2 < P.count; i += 3) {
    a.fromBufferAttribute(P, i).applyMatrix4(mw); b.fromBufferAttribute(P, i + 1).applyMatrix4(mw); c.fromBufferAttribute(P, i + 2).applyMatrix4(mw);
    n.crossVectors(e1.subVectors(b, a), e2.subVectors(c, a)).normalize();
    if (n.y > minNy) tris.push([a.clone(), b.clone(), c.clone()]);
  }
  if (!tris.length) return null;
  const key = p => `${p.x.toFixed(3)},${p.y.toFixed(3)},${p.z.toFixed(3)}`;
  const edges = new Map();
  for (const tr of tris) for (let k = 0; k < 3; k++) {
    const p = tr[k], q = tr[(k + 1) % 3], kp = key(p), kq = key(q), ek = kp < kq ? kp + "|" + kq : kq + "|" + kp;
    const e = edges.get(ek); if (e) e.n++; else edges.set(ek, { n: 1, p, q });
  }
  let top = tris[0][0]; for (const tr of tris) for (const p of tr) if (p.y > top.y) top = p;
  const piv = V(top.x, top.y + lift, top.z), pos = [];
  const push = (p, dy) => pos.push(p.x - piv.x, p.y + dy - piv.y, p.z - piv.z);
  for (const tr of tris) for (const p of tr) push(p, lift);
  for (const e of edges.values()) if (e.n === 1) { push(e.p, lift); push(e.p, -.012); push(e.q, -.012); push(e.p, lift); push(e.q, -.012); push(e.q, lift); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
  return { geo, piv };
}
// chapeau d'un étage de sapin (repris de l'épisode 2) : coquille au-dessus de la moitié haute du cône, bord en zigzag
function tierCap(cone, seed) {
  const P = cone.geometry.attributes.position;
  const A = V().fromBufferAttribute(P, 0), B = []; for (let k = 0; k < 7; k++) B.push(V().fromBufferAttribute(P, 8 + k));
  const nf = [], ne = [];
  for (let k = 0; k < 7; k++) {
    const b0 = B[k], b1 = B[(k + 1) % 7], n = V().crossVectors(V().subVectors(b0, A), V().subVectors(b1, A)).normalize();
    const mid = V().addVectors(b0, b1).multiplyScalar(.5); if (n.dot(V(mid.x, 0, mid.z)) < 0) n.negate(); nf.push(n);
  }
  for (let k = 0; k < 7; k++) ne.push(V().addVectors(nf[(k + 6) % 7], nf[k]).normalize());
  const f = .46, dl = .022, out = [], Ap = A.clone().add(V(0, dl * 1.6, 0));
  const E = [], D = [], E2 = [], D2 = [];
  for (let k = 0; k < 7; k++) {
    const fe = f + .05 * (hr(seed, k, 1) - .5);
    E.push(V().lerpVectors(A, B[k], fe).addScaledVector(ne[k], dl));
    E2.push(V().lerpVectors(A, B[k], fe + .02).addScaledVector(ne[k], -.004));
    const mid = V().addVectors(B[k], B[(k + 1) % 7]).multiplyScalar(.5), fd = f + .07 + .11 * hr(seed, k, 2);
    D.push(V().lerpVectors(A, mid, fd).addScaledVector(nf[k], dl));
    D2.push(V().lerpVectors(A, mid, fd + .02).addScaledVector(nf[k], -.004));
  }
  const tri = (p, q, r) => out.push(p.x, p.y, p.z, q.x, q.y, q.z, r.x, r.y, r.z);
  for (let k = 0; k < 7; k++) {
    const k1 = (k + 1) % 7;
    tri(Ap, E[k], D[k]); tri(Ap, D[k], E[k1]);
    tri(E[k], E2[k], D2[k]); tri(E[k], D2[k], D[k]); tri(D[k], D2[k], E2[k1]); tri(D[k], E2[k1], E[k1]);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(out, 3)); g.computeVertexNormals();
  const m = part(g, MAT.snow, 0, 0, 0, cone); m.visible = false;
  return { m, apex: A };
}
// anneau de neige sur le rebord du socle (dodécagone, sans la facette de la porte)
function plinthSnowGeo() {
  const pos = [], y0 = 1.4, y1 = 1.437, ri = rAt(1.4) + .045, ro = 1.53;
  const P = (r, a, y) => V(Math.sin(a) * r, y, Math.cos(a) * r);
  const quad = (a, b, c, d) => { for (const p of [a, b, c, a, c, d]) pos.push(p.x, p.y, p.z); };
  for (let k = 1; k < 12; k++) {
    const a0 = (30 * k - 15) * DEG, a1 = (30 * k + 15) * DEG;
    const dyo = .008 * (hr(k, 3) - .5);
    quad(P(ri, a0, y1), P(ri, a1, y1), P(ro - .02, a1, y1 + dyo), P(ro - .02, a0, y1 + dyo));
    quad(P(ro - .02, a0, y1 + dyo), P(ro - .02, a1, y1 + dyo), P(ro, a1, y0 - .005), P(ro, a0, y0 - .005));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  return g;
}
function addCap(kind, ms, t0, extra = {}) { for (const m of ms) m.userData.s0 = m.scale.clone(); CAPS.push({ kind, ms, t0, ...extra }); }
let domeCap = null;
function buildCaps() {
  const shell = (mesh, lift) => {
    const S = topShell(mesh, lift); if (!S) return null;
    const m = part(S.geo, MAT.snow, S.piv.x, S.piv.y, S.piv.z); m.visible = false; return m;
  };
  // rochers du bord de mer : balayage gauche → droite vu du cadre héros
  const camTh = Math.atan2(HERO_CAM.x, HERO_CAM.z);
  const rim = (SH.rimRocks || []).map(r => ({ r, d: ((Math.atan2(r.x, r.z) - camTh + 3 * Math.PI) % TAU) - Math.PI }));
  rim.sort((a, b) => a.d - b.d);
  rim.forEach((o, i) => { const m = shell(o.r.mesh, .045); if (m) addCap("pop", [m], lerp(44.5, 45.0, i / Math.max(1, rim.length - 1)) + .01 * hr(i, 5)); });
  (SH.boulders || []).forEach((b, i) => { const m = shell(b.mesh, .05); if (m) addCap("pop", [m], 45.08 + .07 * i); });
  // rebord du socle
  const pm = part(plinthSnowGeo().translate(0, -1.4, 0), MAT.snow, 0, 1.4, 0); pm.visible = false; addCap("grow", [pm], 45.3);
  // banc
  addCap("pop", [...bench.snow.children], 45.4);
  // poteau, lanternes murales
  addCap("pop", [moor.cap], 45.45);
  lanterns.forEach((L, i) => addCap("pop", [L.cap], 45.5 + .04 * i));
  // sapins : 3 étages, de bas en haut, sapin après sapin (le petit sapin décoré en dernier)
  (SH.pines || []).forEach((pine, pi) => {
    const cones = pine.userData?.cones; if (!cones) return;
    pine.updateMatrixWorld(true);
    cones.forEach((c, j) => { const tc = tierCap(c, pi * 3 + j); addCap("tier", [tc.m], 45.55 + .09 * pi + .05 * j, { apex: tc.apex }); });
  });
  // appuis de fenêtres (de bas en haut)
  [...WINDOWS].sort((a, b) => a.w.y - b.w.y).forEach((W, i) => addCap("pop", [W.cap], 45.62 + .04 * i));
  // plancher de la galerie (entre la lanterne et le garde-corps)
  // (seulement si m3 a construit la galerie et le dôme : jamais de neige suspendue dans le vide)
  if (SH.galleryFloor) {
    const prof = [[.86, 0], [.88, .03], [1.1, .04], [1.38, .036], [1.47, .014], [1.49, 0]].map(([r, y]) => new THREE.Vector2(r, y));
    const gm = part(jit(new THREE.LatheGeometry(prof, 24), .006), MAT.snow, 0, GALLERY.top, 0); gm.visible = false;
    addCap("grow", [gm], 45.8);           // dans le cadre héros (en S9 la caméra est sous le plancher)
  }
  // sommet du dôme : enfant de SH.dome (suit sa pose), s'étale depuis le sommet comme les étages de sapin
  if (SH.dome) {
    const ud = SH.dome.userData || {}, Rd = ud.R ?? .9, cy = (ud.apex ?? .97) - Rd, D = domeCapGeo(Rd, cy);
    domeCap = part(D.geo, MAT.snow, 0, 0, 0, SH.dome); domeCap.visible = false;
    addCap("tier", [domeCap], 46.15, { apex: D.apex });
  }
  // sons : quelques tapes, jamais à moins de .1 s
  for (const [tt, v] of [[44.56, .45], [44.74, .4], [44.93, .45], [45.1, .55], [45.3, .5], [45.42, .5], [45.58, .45], [45.68, .45], [45.8, .5], [45.92, .4], ...(domeCap ? [[46.17, .6]] : [])]) ev(tt, "neige_pose", { v });
}
// Coquille de neige parallèle aux facettes du dôme de m3 (sphère R centrée à y local cy, fuseaux tous les 22.5° — θ 0
// compris —, rangs de 15°) : épaisseur .04 partout (les nervures, à +.03, restent dessous), bord en dents de scie entre
// 46° et 60° depuis le zénith (coulées entre les nervures), lèvre qui replonge sous la surface. Fermée au sommet : le
// collier est recouvert, la boule de la girouette sort de la neige.
function domeCapGeo(R, cy) {
  const d = .04, Ro = R + d, pos = [], N = 16;
  const P = (th, ps, r) => V(Math.sin(th) * Math.sin(ps) * r, cy + Math.cos(th) * r, Math.sin(th) * Math.cos(ps) * r);
  const tri = (a, b, c) => pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  const ps = k => (22.5 * k) * DEG, rows = [15, 30, 45].map(a => a * DEG), top = P(0, 0, Ro);
  for (let k = 0; k < N; k++) {
    const k1 = (k + 1) % N;
    tri(top, P(rows[0], ps(k), Ro), P(rows[0], ps(k1), Ro));
    for (let i = 0; i + 1 < rows.length; i++) {
      const a = P(rows[i], ps(k), Ro), b = P(rows[i + 1], ps(k), Ro), c = P(rows[i + 1], ps(k1), Ro), e = P(rows[i], ps(k1), Ro);
      tri(a, b, c); tri(a, c, e);
    }
  }
  // bord : E_k sur les méridiens des sommets, D_k au milieu des fuseaux (plus bas : la neige coule entre les nervures)
  const thE = k => (46.5 + 5 * hr(k, 41)) * DEG, thD = k => (52.5 + 7 * hr(k, 43)) * DEG, edge = [];
  for (let k = 0; k < N; k++) {
    const k1 = (k + 1) % N, A0 = P(rows[2], ps(k), Ro), A1 = P(rows[2], ps(k1), Ro);
    const E0 = P(thE(k), ps(k), Ro), Dm = P(thD(k), ps(k) + 11.25 * DEG, Ro), E1 = P(thE(k1), ps(k1), Ro);
    tri(A0, E0, Dm); tri(A0, Dm, A1); tri(A1, Dm, E1);
    edge.push([thE(k), ps(k)], [thD(k), ps(k) + 11.25 * DEG]);
  }
  for (let j = 0; j < edge.length; j++) {        // lèvre : du bord extérieur jusque sous la surface du dôme
    const [ta, pa] = edge[j], [tb, pb] = edge[(j + 1) % edge.length];
    const a = P(ta, pa, Ro), b = P(tb, pb, Ro), a2 = P(ta + 2.5 * DEG, pa, R - .03), b2 = P(tb + 2.5 * DEG, pb, R - .03);
    tri(a, a2, b2); tri(a, b2, b);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
  return { geo, apex: V(0, cy + Ro, 0) };
}
function updCaps(t) {
  for (const c of CAPS) {
    const on = t >= c.t0;
    for (const m of c.ms) m.visible = on;
    if (!on) continue;
    if (c.kind === "pop") { const s = popS(t, c.t0, .3); for (const m of c.ms) m.scale.copy(m.userData.s0).multiplyScalar(s); }
    else if (c.kind === "grow") { const s = Math.max(.001, backOut(k01(t, c.t0, .35))); for (const m of c.ms) m.scale.set(1, s, 1); }
    else if (c.kind === "tier") { const s = popS(t, c.t0, .3), m = c.ms[0]; m.scale.setScalar(s); m.position.copy(c.apex).multiplyScalar(1 - s); }
  }
}

// ===========================================================================================================
export function build() {
  setSeed(404);
  scene.add(ROOT); ROOT.name = "m4_finitions";
  buildMats();
  buildWindows(); buildDoor(); buildEntrance(); buildPipe(); buildBench(); buildGarland(); buildBoat(); buildPineDeco();
  buildCaps();
  ROOT.visible = false;
}

export function update(t) {
  if (t < 36.25) { ROOT.visible = false; for (const c of CAPS) if (c.kind === "tier") c.ms[0].visible = false; return; }
  ROOT.visible = true;
  updWindows(t); updDoor(t); updEntrance(t); updPipe(t); updBench(t); updGarland(t); updBoat(t); updPineDeco(t);
  updCaps(t); updGlints(t);
}
