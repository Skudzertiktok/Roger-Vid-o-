// Module m2_bassin de l'épisode 2 (11.6 → 26 s) : la coque du bassin, de la vieille peinture écaillée à la mosaïque qui brille.
//   dès t = 0     vieille peinture bleue passée sur les 5 faces (algues, ligne d'eau, écailles), frise de vieux carreaux cassés
//   11.6 → 15     le racloir gratte la peinture (copeaux, frisures qui tombent) et révèle le béton nu fissuré
//   15 → 18       burin + massette : la frise saute en cascade ; truelle de rejointoiement dans les fissures ; la lisseuse
//                 pose l'enduit blanc, dont le front avale au passage les débris restés au sol
//   18 → 22.4     mosaïque : vague d'anneaux depuis le centre (flocon de neige), puis domino des carreaux muraux
//   22.4 → 26     taloche à joints (voile), éponge qui fait briller (éclats), essorage dans le seau, l'éponge frotte le canard
// Registre : SH.tiles (InstancedMesh des 613 carreaux), SH.tileMat (émissif blanc, intensité 0 : m5 l'allume la nuit,
// l'émissif est multiplié par la couleur de chaque carreau), SH.renderMat (enduit des murs du fond et de devant).
// Couches collées aux faces intérieures du béton (SH.concreteMat, intégrateur), du fond vers l'intérieur du bassin :
//   béton 0 | taches du béton nu 1.5 mm | fissures 0 → 3 mm | enduit S2 4.5 mm | peinture S0 6 mm | carreaux 0 → 25 mm | voile 28 mm
import { THREE, scene, renderer, M, mk, box, cyl, jit, ev, dummy, instanced, clamp, lerp, sm, lin, eOut, eIn, eInOut, backOut, bounce, hr, R, setSeed, V, C } from "../core.js";
import { POOL, SH, COL, DUCK, X_SCRAPE, Y_SCRAPE, nightK, skinMat, cutPlane, setCut } from "./layout.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const { x0: PX0, x1: PX1, z0: PZ0, z1: PZ1, floor: FY, cz: PCZ } = POOL;
const PW = PX1 - PX0, PD = PZ1 - PZ0, PH = -FY;          // 4.2 x 2.6, profondeur 1.1
const TAU = Math.PI * 2;
const OFF = { stain: .0015, crack: .0005, render: .0045, paint: .006, haze: .028 };
const GRAV = 9.8;

// ---------------------------------------------------------------- horaires du module
const SCR_END = 14.75;                                    // la peinture a entièrement disparu
const W_SCR = TAU * 1.4;                                  // pulsation du va-et-vient du racloir (Y_SCRAPE)
const CURL_T = [0, 1, 2, 3].map(n => 11.7 + (.75 + n) / 1.4);   // fonds de course où naissent les 4 frisures
const CURL_GROW = .25;                                    // durée de formation d'une frisure (montée du racloir)
// burin + massette : le burin file sur la frise du mur du fond de droite à gauche (au rythme du panoramique vers S3B) ;
// chaque coup (JAB_T) fait sauter la frise à gauche du tranchant jusqu'à la position du coup suivant, puis le burin
// glisse dans le vide ainsi créé. Le 1er coup fait aussi sauter le bout droit, le dernier tout le bout gauche.
const JAB_T = [15.05, 15.2, 15.35, 15.5, 15.65], JAB_X = [1.6, 1.0, .4, -.25, -.85];
const BAND_T0 = 15.0;                                     // la frise bouge de 15.0 s jusqu'à ce que l'enduit avale ses débris
const CRACK_T = [15.8, 16.15, 16.5], CRACK_D = .3;        // truelle de rejointoiement (une fissure chacune)
const REND_T0 = 16.7, REND_T1 = 17.9;                     // lisseuse : enduit blanc
const TILE_T0 = 18.2, TILE_T1 = 22.5;                     // fenêtre où les carreaux bougent (sinon figés)
const WAVE_T0 = 18.3, WAVE_D = 2.3;                       // vague de pose du fond
const DOM_T0 = 21.0, DOM_T1 = 22.35;                      // domino mural
const FLOAT_T0 = 22.42, FLOAT_T1 = 23.58;                 // taloche à joints
const SPONGE_T0 = 23.75, SPONGE_T1 = 24.9;                // éponge sur le fond
const SQUEEZE_T = 25.0, DUCK_T = 25.4;                   // essorage au-dessus du seau, saut sur le canard
const SPARK_T = [25.55, 25.72], SPARK_D = .26;            // étincelles : fond propre, puis canard propre (finies avant la coupe de 26 s)

// ---------------------------------------------------------------- petites aides
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3();
const _s = new THREE.Vector3(), _col = new THREE.Color();
const AX = V(1, 0, 0), AY = V(0, 1, 0), AZ = V(0, 0, 1);
// quaternions de repères orthonormés : quatXZ (axe Z prioritaire, X ré-orthogonalisé), quatXY (axe Y prioritaire = normale)
const _bx = new THREE.Vector3(), _by = new THREE.Vector3(), _bz = new THREE.Vector3();
function quatXZ(q, x, z) {
  _bz.copy(z).normalize(); _bx.copy(x).addScaledVector(_bz, -x.dot(_bz)).normalize(); _by.crossVectors(_bz, _bx);
  _m4.makeBasis(_bx, _by, _bz); return q.setFromRotationMatrix(_m4);
}
function quatXY(q, x, y) {
  _by.copy(y).normalize(); _bz.crossVectors(x, _by).normalize(); _bx.crossVectors(_by, _bz);
  _m4.makeBasis(_bx, _by, _bz); return q.setFromRotationMatrix(_m4);
}
const noShadow = o => { o.traverse(c => { if (c.isMesh) { c.castShadow = false; c.receiveShadow = true; } }); return o; };
const noShadowTool = o => { o.traverse(c => { if (c.isMesh) { c.castShadow = false; c.receiveShadow = false; } }); return o; };   // petits outils : ni ombre portée ni reçue
const V2 = (x, y) => new THREE.Vector2(x, y);
// lame en trapèze (racloir, burin) : tranchant le long de X en z = 0, dos en z = len, épaisseur th le long de Y
function bladeGeo(wEdge, wBack, len, th) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape([V2(-wEdge / 2, 0), V2(wEdge / 2, 0), V2(wBack / 2, len), V2(-wBack / 2, len)]), { depth: th, bevelEnabled: false });
  g.rotateX(Math.PI / 2); g.translate(0, th / 2, 0); return g;
}
// 5 faces intérieures : place un plan (PlaneGeometry, face +z) collé à la face, décalé de d vers l'intérieur
const FACE = {
  floor: (m, d) => { m.rotation.set(-Math.PI / 2, 0, 0); m.position.set(0, FY + d, PCZ); },
  back: (m, d) => { m.rotation.set(0, 0, 0); m.position.set(0, FY / 2, PZ0 + d); },
  front: (m, d) => { m.rotation.set(0, Math.PI, 0); m.position.set(0, FY / 2, PZ1 - d); },
  left: (m, d) => { m.rotation.set(0, Math.PI / 2, 0); m.position.set(PX0 + d, FY / 2, PCZ); },
  right: (m, d) => { m.rotation.set(0, -Math.PI / 2, 0); m.position.set(PX1 - d, FY / 2, PCZ); },
};
const FACE_WH = { floor: [PW, PD], back: [PW, PH], front: [PW, PH], left: [PD, PH], right: [PD, PH] };
function facePlane(face, d, mat, w, h, parent) {
  const [fw, fh] = FACE_WH[face]; const m = new THREE.Mesh(new THREE.PlaneGeometry(w ?? fw, h ?? fh), mat);
  FACE[face](m, d); m.receiveShadow = true; (parent || scene).add(m); return m;
}

// ---------------------------------------------------------------- textures peintes (aplats à contours irréguliers, style low-poly)
function canvasTex(wM, hM, ppm, draw, alpha = false) {
  const c = document.createElement("canvas"); c.width = Math.round(wM * ppm); c.height = Math.round(hM * ppm);
  const g = c.getContext("2d"); g.setTransform(ppm, 0, 0, ppm, 0, 0);     // on dessine en mètres
  if (alpha) g.clearRect(0, 0, wM, hM);
  draw(g, wM, hM);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return tx;
}
function fillPoly(g, pts, col) { g.fillStyle = col; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); }
function blob(cx, cy, rx, ry, n = 9, j = .35) {
  const a0 = R(0, TAU), pts = [];
  for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU, k = 1 + R(-j, j); pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); }
  return pts;
}
// bande dont le bord haut est irrégulier (profondeur d0 ± amp, quelques « flammes » qui montent), jusqu'au bas (h)
function bandUp(len, d0, amp, step, h, flame = 0) {
  const pts = [[-.01, h]];
  for (let s = -.01; s <= len + .02; s += step) pts.push([s, d0 + R(-amp, amp) - (R() < flame ? R(.05, .16) : 0)]);
  pts.push([len + .02, h]); return pts;
}
// fine bande horizontale à deux bords irréguliers
function strip(len, dTop, dBot, amp, step) {
  const top = [], bot = [];
  for (let s = -.01; s <= len + .02; s += step) { top.push([s, dTop + R(-amp, amp)]); bot.push([s, dBot + R(-amp, amp)]); }
  return top.concat(bot.reverse());
}
// coulure verticale effilée
function streak(x, d0, len, w) { return [[x - w, d0], [x + w, d0], [x + w * .35, d0 + len], [x - w * .1, d0 + len * 1.04]]; }

const PAL = {
  up: "#a5d4dd", chalk: "#c4e4e8", mid: "#7cc0cf", low: "#78b0b0", alg1: "#5e7444", alg2: "#3f4a2a",
  scum: "#4a4932", crust: "#d6dccb", bare: "#9a978f", primer: "#e4eeee", speck: "rgba(48,56,40,.55)",
  floor: "#82bcc8", floorDark: "#6fa3a6", leaf: "#6e5a39", rust: "rgba(140,74,47,.62)",
};
const WL = .25;                                            // profondeur de la ligne d'eau verte (GREEN_TOP = -0.25)
// mur peint (s = abscisse le long du mur, d = profondeur sous le bord) ; rust = abscisses des montants de l'échelle rouillée
function paintWall(g, len, rust = []) {
  g.fillStyle = PAL.up; g.fillRect(-.01, -.01, len + .02, PH + .02);
  for (let i = 0; i < len * 3.5; i++) fillPoly(g, blob(R(0, len), R(.03, WL - .04), R(.07, .22), R(.02, .05), 8), PAL.chalk);
  fillPoly(g, bandUp(len, WL, .003, .1, PH + .01), PAL.mid);
  for (let i = 0; i < len * 2; i++) fillPoly(g, blob(R(0, len), R(.3, .55), R(.08, .25), R(.03, .07), 8), PAL.chalk + "80");
  fillPoly(g, bandUp(len, .6, .045, .07, PH + .01, .12), PAL.low);
  fillPoly(g, bandUp(len, .82, .06, .06, PH + .01, .2), PAL.alg1);
  for (let i = 0; i < len * 5; i++) { const d = R(.5, 1.0); fillPoly(g, blob(R(0, len), d, R(.03, .11), R(.025, .08), 8), d > .78 ? PAL.alg2 : PAL.alg1); }
  fillPoly(g, bandUp(len, .98, .035, .05, PH + .01, .25), PAL.alg2);
  for (let i = 0; i < len * 4; i++) fillPoly(g, streak(R(0, len), WL + .01, R(.06, .3), R(.006, .016)), "rgba(70,78,48,.45)");
  fillPoly(g, strip(len, WL - .02, WL - .006, .003, .12), PAL.crust);
  fillPoly(g, strip(len, WL - .008, WL + .014, .004, .09), PAL.scum);
  for (const s of rust) for (const dx of [-.025, 0, .025]) fillPoly(g, streak(s + dx + R(-.01, .01), 0, R(.25, .5), R(.008, .014)), PAL.rust);
  // écaillures : la peinture est tombée, on voit le béton (liseré clair de sous-couche autour)
  for (let i = 0; i < len * 2.2; i++) {
    const cx = R(.05, len - .05), cy = R(.06, .95), rx = R(.04, .13), ry = R(.03, .08), pts = blob(cx, cy, rx, ry, 9, .4);
    fillPoly(g, pts.map(([x, y]) => [cx + (x - cx) * 1.18, cy + (y - cy) * 1.25]), PAL.primer); fillPoly(g, pts, PAL.bare);
  }
  for (let i = 0; i < len * 40; i++) { g.fillStyle = PAL.speck; g.fillRect(R(0, len), R(0, PH), R(.004, .012), R(.004, .01)); }
}
// fond peint (u = x - x0, v = z - z0)
function paintFloor(g) {
  g.fillStyle = PAL.floor; g.fillRect(-.01, -.01, PW + .02, PD + .02);
  for (let i = 0; i < 16; i++) fillPoly(g, blob(R(0, PW), R(0, PD), R(.15, .45), R(.12, .3), 9), PAL.chalk + "70");
  // auréoles sombres le long des murs (algues), plus larges dans les coins
  const edge = (len, f) => { const pts = []; for (let s = -.01; s <= len + .02; s += .08) pts.push(f(s, R(.05, .14))); pts.push(f(len + .02, -.02), f(-.01, -.02)); fillPoly(g, pts, PAL.floorDark); };
  edge(PW, (s, d) => [s, d]); edge(PW, (s, d) => [s, PD - d]); edge(PD, (s, d) => [d, s]); edge(PD, (s, d) => [PW - d, s]);
  for (let i = 0; i < 40; i++) {
    const side = i % 4, s = R(0, side < 2 ? PW : PD), w = R(.05, .16);
    const [x, y] = side === 0 ? [s, w * .4] : side === 1 ? [s, PD - w * .4] : side === 2 ? [w * .4, s] : [PW - w * .4, s];
    fillPoly(g, blob(x, y, R(.08, .2), R(.06, .14), 8), i % 3 ? PAL.alg1 : PAL.alg2);
  }
  for (let i = 0; i < 26; i++) fillPoly(g, blob(R(.1, PW - .1), R(.1, PD - .1), R(.04, .14), R(.03, .1), 8), i % 4 ? PAL.floorDark : PAL.alg1);
  // empreintes de feuilles mortes
  for (let i = 0; i < 18; i++) {
    const x = R(.2, PW - .2), y = R(.2, PD - .2), a = R(0, TAU), l = R(.05, .09);
    g.save(); g.translate(x, y); g.rotate(a); fillPoly(g, [[-l, 0], [-l * .3, -l * .45], [l * .5, -l * .3], [l, 0], [l * .5, l * .3], [-l * .3, l * .45]], PAL.leaf + "b0"); g.restore();
  }
  // auréole de rouille autour de la bonde
  fillPoly(g, blob(PW / 2, PCZ - PZ0, .26, .24, 12, .15), "rgba(90,70,40,.55)");
  for (let i = 0; i < 10; i++) {
    const cx = R(.1, PW - .1), cy = R(.1, PD - .1), pts = blob(cx, cy, R(.04, .11), R(.03, .08), 9, .4);
    fillPoly(g, pts.map(([x, y]) => [cx + (x - cx) * 1.2, cy + (y - cy) * 1.25]), PAL.primer); fillPoly(g, pts, PAL.bare);
  }
  for (let i = 0; i < 400; i++) { g.fillStyle = PAL.speck; g.fillRect(R(0, PW), R(0, PD), R(.004, .014), R(.004, .012)); }
}
// détails du béton nu (révélés par le grattage) : auréoles humides, coulures, restes de peinture bleue
function concreteDetail(g, len, h, isFloor) {
  for (let i = 0; i < len * (isFloor ? 2.5 : 3); i++) {
    const x = R(0, len), y = isFloor ? R(0, h) : R(.55, h);
    fillPoly(g, blob(x, y, R(.08, .28), R(.05, .16), 9, .4), i % 3 ? "#86857b" : "#7c8073");
  }
  if (!isFloor) for (let i = 0; i < len * 3; i++) fillPoly(g, streak(R(0, len), R(0, .3), R(.15, .5), R(.008, .02)), "#8a887e");
  for (let i = 0; i < len * h * 30; i++) fillPoly(g, blob(R(0, len), R(0, h), R(.01, .035), R(.008, .025), 6, .4), i % 3 ? "#8ec0c8" : "#b7d4d6");
  for (let i = 0; i < len * h * 120; i++) { g.fillStyle = i % 2 ? "#7d7a72" : "#b0ada4"; g.fillRect(R(0, len), R(0, h), R(.005, .012), R(.005, .012)); }
}
// voile de joint (blanc translucide, traces de taloche en arcs)
function hazeTex(wM, hM, arcs) {
  return canvasTex(wM, hM, 160, (g) => {
    g.fillStyle = "rgba(246,246,240,.5)"; g.fillRect(0, 0, wM, hM);
    g.lineCap = "round";
    for (let i = 0; i < arcs; i++) {
      g.strokeStyle = `rgba(250,250,246,${R(.25, .45).toFixed(2)})`; g.lineWidth = R(.04, .1);
      const cx = R(0, wM), cy = R(0, hM), r = R(.15, .4), a0 = R(0, TAU);
      g.beginPath(); g.arc(cx, cy, r, a0, a0 + R(1.2, 2.6)); g.stroke();
    }
  }, true);
}

// ---------------------------------------------------------------- mosaïque : règle du flocon (concept 0, vérifiée en ASCII dans le blockout)
const TILE_COLS = [0x2bb3c0, 0x1f9fb0, 0x49c6cf];
function flake(i, j) {
  const dx = i - 10, dz = j - 6, ax = Math.abs(dx), az = Math.abs(dz);
  if (i === 0 || i === 20 || j === 0 || j === 12) return COL.border;
  if (ax + az <= 1) return COL.ice;
  if ((dz === 0 && ax <= 5) || (dx === 0 && az <= 5) || (ax === az && ax >= 2 && ax <= 3) || (ax === 3 && az === 1) || (az === 3 && ax === 1) || (ax === 4 && az === 2) || (az === 4 && ax === 2)) return COL.flake;
  for (const sx of [-8, 8]) if ((dx === sx && az <= 1) || (dz === 0 && Math.abs(dx - sx) <= 1)) return COL.flake;
  return TILE_COLS[Math.floor(hr(i, j) * 3)];
}
const wallCol = (r, k) => r === 4 ? (k % 2 ? COL.flake : COL.border) : TILE_COLS[Math.floor(hr(k, r, 9) * 3)];

// ---------------------------------------------------------------- état construit
let paintGrp, paintStrips = [], pFloorPaint, leftPaint, leftFlakes = [];
let band, bandInfo = [], bandState = "";
let s1Grp, cracks, crackSegs = [], crackState = "";
let renderGrp, pRender;
let scraper, chips, chipInfo = [], curls = [];
let chisel, pointer, trowel;
let tiles, tileMat, tileInfo = [], tileState = "", grate, grateBase = new THREE.Vector3();
let hazeGrp, pHaze;
let floatTool, sponge, spongeBody, bucket, drips, sparks = [], glints;

// =================================================================================================================
export function build() {
  setSeed(202);
  buildSkyEnv();
  buildPaint();
  buildBand();
  buildConcrete();
  buildRender();
  buildScrape();
  buildChisel();
  buildPointer();
  buildTrowel();
  buildTiles();
  buildHaze();
  buildFloatSponge();
  buildSounds();
}

// ---------------------------------------------------------------- S0 : vieille peinture
const NSTRIP = 22, STRIP_H = PH / NSTRIP;                  // le mur du fond est découpé en 22 bandes horizontales
function buildPaint() {
  paintGrp = new THREE.Group(); scene.add(paintGrp);
  const PPM = 470;
  const backTex = canvasTex(PW, PH, PPM, (g) => paintWall(g, PW, [1.4 - .22 - PX0, 1.4 + .22 - PX0]));
  const sideTex = canvasTex(PD, PH, PPM, (g) => paintWall(g, PD));
  const floorTex = canvasTex(PW, PD, 380, paintFloor);
  // mur du fond : chaque bande a son propre plan de coupe (le front de grattage suit la trace en zigzag du racloir)
  for (let j = 0; j < NSTRIP; j++) {
    const y0 = FY + j * STRIP_H, y1 = y0 + STRIP_H, g = new THREE.PlaneGeometry(PW, STRIP_H), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setY(i, lerp((y0 - FY) / PH, (y1 - FY) / PH, uv.getY(i)));
    const p = cutPlane("x", "above"), m = new THREE.Mesh(g, skinMat(0xffffff, [p], { map: backTex }));
    m.position.set(0, (y0 + y1) / 2, PZ0 + OFF.paint); m.receiveShadow = true; paintGrp.add(m);
    paintStrips.push({ p, yc: (y0 + y1) / 2 });
  }
  // fond, mur de devant et mur de droite : un seul plan qui suit le racloir
  pFloorPaint = cutPlane("x", "above");
  facePlane("floor", OFF.paint, skinMat(0xffffff, [pFloorPaint], { map: floorTex }), null, null, paintGrp);
  facePlane("front", OFF.paint, skinMat(0xffffff, [pFloorPaint], { map: backTex }), null, null, paintGrp);
  facePlane("right", OFF.paint, skinMat(0xffffff, [pFloorPaint], { map: sideTex }), null, null, paintGrp);
  // mur de gauche : déjà gratté quand le plan S3 commence (le racloir démarre dans ce coin)
  leftPaint = facePlane("left", OFF.paint, skinMat(0xffffff, [], { map: sideTex }), null, null, paintGrp);

  // écailles soulevées (dessus bleu, dessous crayeux) : mur du fond, mur de gauche, fond
  const topMat = [], botCol = 0xdfe9e8;
  const mkFlake = (face, a, b, size, planes) => {
    const n = 7, pts = [], lift = R(.007, .018), liftDir = R(0, TAU);
    for (let i = 0; i < n; i++) { const ang = i / n * TAU, r = size * R(.65, 1.15); pts.push([Math.cos(ang) * r, Math.sin(ang) * r]); }
    const pos = [0, 0, 0];
    for (const [u, v] of pts) { const k = Math.max(0, (u * Math.cos(liftDir) + v * Math.sin(liftDir)) / size); pos.push(u, v, lift * k * k + .001); }
    const idx = []; for (let i = 0; i < n; i++) idx.push(0, 1 + i, 1 + (i + 1) % n);
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const col = C(0x7fb3bd).offsetHSL(R(-.01, .01), R(-.05, .05), R(-.06, .02));
    const top = new THREE.Mesh(geo, skinMat(col, planes, { side: THREE.FrontSide }));
    const bot = new THREE.Mesh(geo, skinMat(botCol, planes, { side: THREE.BackSide }));
    const g = new THREE.Group(); g.add(top, bot); noShadow(g); paintGrp.add(g);
    if (face === "back") g.position.set(a, b, PZ0 + OFF.paint);
    else if (face === "left") { g.position.set(PX0 + OFF.paint, b, a); g.rotation.y = Math.PI / 2; }
    else { g.position.set(a, FY + OFF.paint, b); g.rotation.x = -Math.PI / 2; }
    return g;
  };
  const stripAt = y => paintStrips[clamp(Math.floor((y - FY) / STRIP_H), 0, NSTRIP - 1)].p;
  for (let i = 0; i < 16; i++) {
    const x = R(PX0 + .15, PX1 - .15), y = i < 4 ? R(-.04, -.02) : R(-1.0, -.28), s = R(.035, .075);
    mkFlake("back", x, y, s, [stripAt(y - s), stripAt(y), stripAt(y + s)]);
  }
  for (let i = 0; i < 6; i++) leftFlakes.push(mkFlake("left", R(PZ0 + .2, PZ1 - .2), R(-1.0, -.3), R(.035, .07), []));
  for (let i = 0; i < 9; i++) { const s = R(.04, .08); mkFlake("floor", R(PX0 + .2, PX1 - .2), R(PZ0 + .15, PZ1 - .2), s, [pFloorPaint]); }
}

// ---------------------------------------------------------------- vieille frise de carreaux (ligne d'eau) : 2 moitiés par carreau
const BAND_Y = -.125, BT = .12, BTH = .018;
function buildBand() {
  const slots = [];
  const addWall = (n, at) => { for (let k = 0; k < n; k++) slots.push(at((k + .5) / n, k)); };
  addWall(32, (u) => ({ w: "back", x: lerp(PX0, PX1, u), z: PZ0, n: [0, 0, 1], tg: [1, 0, 0] }));
  addWall(32, (u) => ({ w: "front", x: lerp(PX1, PX0, u), z: PZ1, n: [0, 0, -1], tg: [-1, 0, 0] }));
  addWall(20, (u) => ({ w: "left", x: PX0, z: lerp(PZ1, PZ0, u), n: [1, 0, 0], tg: [0, 0, -1] }));
  addWall(20, (u) => ({ w: "right", x: PX1, z: lerp(PZ0, PZ1, u), n: [-1, 0, 0], tg: [0, 0, 1] }));
  const cream = C(0xe8e0c8), pale = C(0x9cc3c9), grime = C(0x8a8a62), mortar = C(0x8b877c);
  const inst = [];
  slots.forEach((s, si) => {
    const nrm = V(...s.n), tg = V(...s.tg);
    const centre = V(s.x, BAND_Y, s.z).addScaledVector(nrm, BTH / 2);
    const qWall = quatXZ(new THREE.Quaternion(), tg, nrm);
    // instant où ce carreau saute : mur du fond = coup j dont la portion (à gauche du tranchant) le contient,
    // en cascade vers la gauche ; les trois autres murs (hors champ en S3) tombent en pluie
    let tk, dir = 0;
    if (s.w === "back") {
      let j = 0; while (j < 4 && s.x < JAB_X[j + 1]) j++;
      tk = JAB_T[j] + .012 + Math.min(.14, .07 * Math.abs(JAB_X[j] - s.x) / .6) + .01 * hr(si, 3);
      dir = s.x < JAB_X[j] ? -1 : 1;                        // sens de la cascade (et de la projection des moitiés)
    } else tk = (s.w === "left" ? 15.66 : s.w === "right" ? 15.06 : 15.1) + .45 * hr(si, 4);
    if (R() < .3) { inst.push({ kind: "scar", centre, q: qWall, col: mortar.clone().offsetHSL(0, 0, R(-.04, .03)), tk, nrm, tg }); return; }
    const col = (R() < .58 ? cream : pale).clone().lerp(grime, R(0, .3)).offsetHSL(0, 0, R(-.04, .03));
    // carreau de travers (12 %) ou pendu par un coin (5 %)
    let q = qWall.clone(), c = centre.clone(); const roll = R();
    if (roll < .05) {
      const side = R() < .5 ? -1 : 1, ang = side * R(.5, .9);
      const piv = V(side * BT / 2, BT / 2, 0).applyQuaternion(qWall).add(centre);
      q = qWall.clone().multiply(_q.setFromAxisAngle(AZ, ang)); c = centre.clone().sub(piv).applyQuaternion(_q2.setFromAxisAngle(nrm, ang)).add(piv).addScaledVector(nrm, .003);
    } else if (roll < .17) { const ang = R(-.15, .15); q = qWall.clone().multiply(_q.setFromAxisAngle(AZ, ang)); c.addScaledVector(nrm, .002); }
    const cracked = R() < .25;
    for (const h of [-1, 1]) {
      const off = V(h * (BT / 4 + (cracked ? .0015 : 0)), cracked && h > 0 ? -.004 : 0, 0).applyQuaternion(q);
      const late = dir ? h === dir : h > 0;                   // la moitié la plus loin du tranchant part un peu après
      inst.push({ kind: "half", dir, centre: c.clone().add(off), q: q.clone(), col: col.clone().offsetHSL(0, 0, cracked && h > 0 ? -.03 : 0), tk: tk + (late ? .012 : 0), nrm, tg, h });
    }
  });
  band = instanced(new THREE.BoxGeometry(BT / 2 - .001, BT, BTH), M(0xffffff, { roughness: .45 }), inst.length);
  band.castShadow = false; band.receiveShadow = true;
  // trajectoires des moitiés qui tombent (calculées une fois : l'état à t reste une formule fermée)
  inst.forEach((o, i) => {
    band.setColorAt(i, o.col);
    if (o.kind === "half") {
      // mur du fond : projetées vers l'avant et dans le sens de la cascade ; ailleurs : au hasard
      o.v = o.nrm.clone().multiplyScalar((o.dir ? .45 : .55) + .45 * hr(i, 5))
        .addScaledVector(o.tg, o.dir ? o.dir * (.12 + .4 * hr(i, 6)) : o.h * (.18 + .3 * hr(i, 6))).add(V(0, .25 + .45 * hr(i, 7), 0));
      const y0 = o.centre.y - (FY + BTH / 2);
      o.tl = (o.v.y + Math.sqrt(o.v.y * o.v.y + 2 * GRAV * y0)) / GRAV;     // durée de la chute jusqu'au fond
      o.spin = V(hr(i, 8) - .5, hr(i, 9) - .5, hr(i, 10) - .5).normalize(); o.w = 9 + 8 * hr(i, 11); o.yaw = hr(i, 12) * TAU;
      // les débris restent au sol jusqu'au passage du front d'enduit, qui les avale
      o.tv = frontTime(clamp(o.centre.x + o.v.x * (o.tl + .25), PX0 + .05, PX1 - .05));
    }
  });
  bandInfo = inst;
  bandPose(0, true);
}
function bandPose(t, force) {
  // figée hors de sa fenêtre : on ne réécrit les matrices que lorsqu'on y entre ou qu'on en sort
  const st = t < BAND_T0 ? "pre" : t > REND_T1 + .05 ? "post" : "live";
  band.visible = st !== "post"; if (!force && st !== "live" && st === bandState) return; bandState = st;
  if (st === "post") return;
  let n = 0;
  for (const o of bandInfo) {
    const a = t - o.tk;
    if (st === "pre" || a < 0) {
      _s.set(o.kind === "scar" ? 2 : 1, 1, o.kind === "scar" ? .47 : 1);
      _v.copy(o.centre); if (o.kind === "scar") _v.addScaledVector(o.nrm, -.00475);
      _m4.compose(_v, o.q, _s); band.setMatrixAt(n++, _m4); continue;
    }
    if (o.kind === "scar") { _m4.makeScale(0, 0, 0); band.setMatrixAt(n++, _m4); continue; }
    // chute : balistique + culbute, petit rebond au sol, glisse, puis disparaît
    const ta = Math.min(a, o.tl);
    _v.copy(o.centre).addScaledVector(o.v, ta); _v.y -= .5 * GRAV * ta * ta;
    let sc = 1;
    if (a < o.tl) _q.setFromAxisAngle(o.spin, o.w * a).multiply(o.q);
    else {
      const b = a - o.tl;
      _v.x += o.v.x * .25 * (1 - Math.exp(-b * 8)); _v.z += o.v.z * .25 * (1 - Math.exp(-b * 8));
      _v.y = FY + BTH / 2 + (b < .14 ? .025 * Math.sin(Math.PI * b / .14) : 0);
      _q.setFromAxisAngle(AY, o.yaw).multiply(_q2.setFromAxisAngle(AX, -Math.PI / 2));
      sc = 1 - sm(o.tv - .06, o.tv + .02, t);
    }
    _v.x = clamp(_v.x, PX0 + .05, PX1 - .05); _v.z = clamp(_v.z, PZ0 + .05, PZ1 - .05);
    _s.setScalar(Math.max(.001, sc)); _m4.compose(_v, _q, _s); band.setMatrixAt(n++, _m4);
  }
  band.count = n; band.instanceMatrix.needsUpdate = true;
}

// ---------------------------------------------------------------- S1 : béton nu (détails peints + 3 fissures)
const CRACKS = [
  // mur du fond : du haut (sous la frise) jusqu'au pied du mur, en zigzag (x, y)
  { face: "back", pts: [[-.56, -.27], [-.47, -.37], [-.51, -.47], [-.38, -.57], [-.33, -.69], [-.19, -.78], [-.15, -.9], [-.01, -.98], [.12, -1.1]], branch: [[-.38, -.57], [-.22, -.54], [-.12, -.6]] },
  // fond : prolonge la fissure du mur vers l'avant gauche (x, z)
  { face: "floor", pts: [[.12, -.4], [.05, -.26], [.13, -.12], [-.02, .05], [.04, .22], [-.12, .4], [-.08, .58], [-.24, .74], [-.3, .9]] },
  // fond : part de la fin de la précédente vers la droite
  { face: "floor", pts: [[-.24, 1.0], [-.05, .96], [.06, .82], [.25, .8], [.34, .64], [.52, .6], [.6, .44], [.78, .38]], branch: [[.25, .8], [.36, .9], [.5, .92]] },
];
function buildConcrete() {
  s1Grp = new THREE.Group(); scene.add(s1Grp);
  const backTex = canvasTex(PW, PH, 200, (g) => concreteDetail(g, PW, PH, false), true);
  const sideTex = canvasTex(PD, PH, 200, (g) => concreteDetail(g, PD, PH, false), true);
  const floorTex = canvasTex(PW, PD, 160, (g) => concreteDetail(g, PW, PD, true), true);
  const dm = (tx) => skinMat(0xffffff, [], { map: tx, alphaTest: .5 });
  facePlane("back", OFF.stain, dm(backTex), null, null, s1Grp);
  facePlane("left", OFF.stain, dm(sideTex), null, null, s1Grp);
  facePlane("right", OFF.stain, dm(sideTex), null, null, s1Grp);
  facePlane("floor", OFF.stain, dm(floorTex), null, null, s1Grp);
  // fissures : petits pavés sombres le long des polylignes ; la truelle les remplit (couleur mortier + bourrelet)
  const segs = [];
  CRACKS.forEach((c, ci) => {
    const add = (pts, isBranch) => {
      let acc = 0; const L = pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
      for (let i = 0; i < pts.length - 1; i++) {
        const [a0, b0] = pts[i], [a1, b1] = pts[i + 1], len = Math.hypot(a1 - a0, b1 - b0);
        segs.push({ ci, face: c.face, a: (a0 + a1) / 2, b: (b0 + b1) / 2, len: len + .012, ang: Math.atan2(b1 - b0, a1 - a0), w: isBranch ? R(.012, .018) : R(.018, .03), u: isBranch ? 1 : (acc + len / 2) / L });
        acc += len;
      }
    };
    add(c.pts, false); if (c.branch) add(c.branch, true);
    c.L = c.pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - c.pts[i][0], p[1] - c.pts[i][1]), 0);
  });
  crackSegs = segs;
  cracks = instanced(new THREE.BoxGeometry(1, .003, 1), M(0xffffff, { roughness: .95 }), segs.length);
  cracks.castShadow = false; cracks.receiveShadow = true;
  segs.forEach((s, i) => cracks.setColorAt(i, C(0x2a2622)));
  s1Grp.add(cracks);
  crackPose(0, true);
}
function crackPose(t, force) {
  const st = t < CRACK_T[0] ? "pre" : t > CRACK_T[2] + CRACK_D + .1 ? "post" : "live";
  if (!force && st !== "live" && st === crackState) return; crackState = st;
  const dark = C(0x2a2622), filled = C(0xc9c4b8);
  crackSegs.forEach((s, i) => {
    const tf = CRACK_T[s.ci] + CRACK_D * s.u, k = st === "pre" ? 0 : st === "post" ? 1 : sm(tf, tf + .07, t);
    const wk = 1 + .6 * k;
    if (s.face === "back") {
      _v.set(s.a, s.b, PZ0 + OFF.crack); _q.setFromAxisAngle(AZ, s.ang).multiply(_q2.setFromAxisAngle(AX, Math.PI / 2));
    } else { _v.set(s.a, FY + OFF.crack, s.b); _q.setFromAxisAngle(AY, -s.ang); }
    _s.set(s.len, wk, s.w * wk); _m4.compose(_v, _q, _s); cracks.setMatrixAt(i, _m4);
    cracks.setColorAt(i, _col.copy(dark).lerp(filled, k));
  });
  cracks.count = crackSegs.length; cracks.instanceMatrix.needsUpdate = true; cracks.instanceColor.needsUpdate = true;
}

// ---------------------------------------------------------------- S2 : enduit frais (révélé par la lisseuse)
function renderTex(wM, hM) {
  return canvasTex(wM, hM, 120, (g) => {
    g.fillStyle = "#e6e1d6"; g.fillRect(0, 0, wM, hM);
    g.lineCap = "round";
    for (let i = 0; i < wM * hM * 10; i++) {                 // arcs de lisseuse, à peine plus clairs ou plus foncés
      g.strokeStyle = R() < .6 ? "rgba(255,253,247,.3)" : "rgba(170,160,140,.07)"; g.lineWidth = R(.05, .13);
      const cx = R(-.2, wM + .2), cy = R(-.2, hM + .2), r = R(.3, .75), a0 = R(0, TAU);
      g.beginPath(); g.arc(cx, cy, r, a0, a0 + R(.6, 1.5)); g.stroke();
    }
    for (let i = 0; i < wM * hM * 160; i++) { g.fillStyle = i % 2 ? "rgba(150,142,128,.35)" : "rgba(255,255,250,.5)"; g.fillRect(R(0, wM), R(0, hM), R(.004, .009), R(.004, .009)); }
  });
}
function buildRender() {
  renderGrp = new THREE.Group(); scene.add(renderGrp);
  pRender = cutPlane("x", "below");
  const mm = (tx) => skinMat(0xffffff, [pRender], { map: tx, roughness: .95 });
  const wall = mm(renderTex(PW, PH)), side = mm(renderTex(PD, PH)), floor = mm(renderTex(PW, PD)); SH.renderMat = wall;
  for (const f of ["floor", "back", "front", "left", "right"]) facePlane(f, OFF.render, f === "floor" ? floor : f === "back" || f === "front" ? wall : side, null, null, renderGrp);
}

// ---------------------------------------------------------------- reflets : petit ciel pré-filtré (dégradé + nuages)
// Sert d'envMap à la faïence (spéculaire seul, voir buildTiles) et à l'acier des outils : un reflet de ciel, pas de pièce.
let skyEnv = null;
function buildSkyEnv() {
  const s = new THREE.Scene(), geo = new THREE.SphereGeometry(10, 24, 12), p = geo.attributes.position, col = [];
  const top = C(0x4f8fd0), hor = C(0xdcecf6), gnd = C(0x5a6440);
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) / 10, c = y > 0 ? hor.clone().lerp(top, Math.pow(y, .7)) : hor.clone().lerp(gnd, Math.min(1, -y * 5));
    col.push(c.r, c.g, c.b);
  }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  s.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const cm = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.2, 2.1) });
  for (const [az, el, r] of [[.4, .45, 1.5], [1.7, .75, 1.1], [2.9, .35, 1.8], [4.2, .6, 1.3], [5.4, .3, 1.6], [3.6, 1.2, 1.0]]) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), cm);
    m.position.set(Math.cos(az) * Math.cos(el) * 8, Math.sin(el) * 8, Math.sin(az) * Math.cos(el) * 8); m.scale.set(1.5, .5, 1.5); s.add(m);
  }
  const pm = new THREE.PMREMGenerator(renderer); skyEnv = pm.fromScene(s, .02).texture; pm.dispose();
}

// ---------------------------------------------------------------- racloir, copeaux, frisures
const steel = () => M(0xc4c8cc, { metalness: .6, roughness: .32, envMap: skyEnv });
function buildScrape() {
  // racloir : arête du tranchant = axe X local à l'origine ; la lame (trapèze fin), la virole puis le manche partent le long de +Z local
  scraper = new THREE.Group(); scene.add(scraper);
  const st = steel();
  mk(bladeGeo(.27, .08, .14, .006), st, 0, 0, 0, scraper);
  box(.27, .008, .016, M(0xeef1f3, { metalness: .7, roughness: .2, envMap: skyEnv }), 0, 0, .008, scraper);   // fil du tranchant, brillant
  const fer = cyl(.019, .024, .05, 8, st, 0, 0, .162, scraper); fer.rotation.x = Math.PI / 2;
  const hd = cyl(.029, .022, .26, 8, M(0xc49a5a, { roughness: .7 }), 0, 0, .315, scraper); hd.rotation.x = Math.PI / 2;
  const cap = cyl(.03, .03, .022, 8, M(0x2a2a2c), 0, 0, .456, scraper); cap.rotation.x = Math.PI / 2;
  noShadowTool(scraper);
  // copeaux de peinture
  chips = instanced(new THREE.BoxGeometry(.045, .005, .035), M(0xffffff, { roughness: .8 }), 120);
  const chipCols = [C(0x86c3cf), C(0xc9dcdc), C(0x74aebb)];
  for (let i = 0; i < 120; i++) {
    const t0 = 11.72 + 2.92 * (i + .7 * hr(i, 1)) / 120;
    const o = { t0, x: X_SCRAPE(t0) + (hr(i, 2) - .5) * .28, y: Y_SCRAPE(t0) + (hr(i, 3) - .5) * .05, z: PZ0 + .015,
      v: V((hr(i, 4) - .5) * .7, .15 + .75 * hr(i, 5), .3 + .7 * hr(i, 6)), spin: V(hr(i, 7) - .5, hr(i, 8) - .5, hr(i, 9) - .5).normalize(), w: 10 + 14 * hr(i, 10), yaw: hr(i, 11) * TAU };
    o.tl = (o.v.y + Math.sqrt(o.v.y * o.v.y + 2 * GRAV * (o.y - (FY + OFF.paint + .003)))) / GRAV;
    chipInfo.push(o); chips.setColorAt(i, chipCols[i % 3]);
  }
  // frisures : ruban enroulé en spirale (bleu dehors, crayeux dedans), reconstruit pendant qu'il se forme
  const NSEG = 40;
  CURL_T.forEach((tb, k) => {
    const n = (NSEG + 1) * 2, pos = new Float32Array(n * 3), idx = [];
    for (let i = 0; i < NSEG; i++) { const a = 2 * i, b = a + 1, c = a + 2, d = a + 3; idx.push(a, c, b, b, c, d); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); geo.setIndex(idx);
    const g = new THREE.Group(); scene.add(g);
    const outer = new THREE.Mesh(geo, M(0x84c0cc, { side: THREE.FrontSide })), inner = new THREE.Mesh(geo, M(0xd2dfdd, { side: THREE.BackSide }));
    g.add(outer, inner); noShadow(g);
    const c = { tb, td: tb + CURL_GROW, L: k === 3 ? .62 : .48 + .04 * k, w: .15 + .02 * (k % 2), g, geo, pos, nseg: NSEG, k, pts: [] };
    // forme figée au décrochage : centre de l'enroulement et rayon (pour la chute et la pose au sol)
    curlShape(c, c.L); let ca = 0, cb = 0; for (const [a, b] of c.pts) { ca += a; cb += b; } ca /= c.pts.length; cb /= c.pts.length;
    c.centre = [ca, cb]; c.rmax = Math.max(...c.pts.map(([a, b]) => Math.hypot(a - ca, b - cb)));
    // position du point d'attache au décrochage et chute
    c.A = V(X_SCRAPE(c.td), Y_SCRAPE(c.td) + .035, PZ0 + OFF.paint + .002);
    c.v = V(.35, .55, .5); c.yRest = FY + OFF.paint + c.rmax * .8;
    const y0 = c.A.y + ca - c.yRest; c.tl = (c.v.y + Math.sqrt(c.v.y * c.v.y + 2 * GRAV * y0)) / GRAV;
    curls.push(c);
  });
}
// spirale plane : abscisse a le long du mur (vers le haut), b vers l'intérieur du bassin ; le bout libre est le plus serré
function curlShape(c, L) {
  const n = c.nseg, du = L / n, TAIL = .05; let a = 0, b = 0, th = .26; c.pts.length = 0; c.pts.push([0, 0]);
  for (let i = 1; i <= n; i++) {
    const u = (i - .5) * du, kap = u < TAIL ? 0 : 1 / (.017 + .17 * Math.max(0, L - u));
    const tm = th + .5 * kap * du; a += Math.cos(tm) * du; b += Math.sin(tm) * du; th += kap * du;
    c.pts.push([a, b]);
  }
}
function curlGeom(c, L) {
  curlShape(c, L); c.builtL = L;
  const p = c.pos;
  c.pts.forEach(([a, b], i) => {
    const u = i / c.nseg, w = c.w * (1 - .35 * u ** 3) / 2, j1 = (hr(c.k, i, 1) - .5) * .014, j2 = (hr(c.k, i, 2) - .5) * .014;
    p.set([-w + j1, a, b, w + j2, a, b], i * 6);
  });
  c.geo.attributes.position.needsUpdate = true; c.geo.computeBoundingSphere();
}

// ---------------------------------------------------------------- burin + massette
// Repère local du burin : tranchant à l'origine, axe +Z vers la tête de frappe (z = CH_L), +X « vers le haut ».
// La massette pivote autour de la main (axe Y local) : à l'angle 0 sa tête touche la tête du burin.
const CH_L = .365, CH_AX = V(.8, .3, .52).normalize();    // axe du burin posé sur la frise : vers la droite, le haut et l'avant
let hammer;
function buildChisel() {
  chisel = new THREE.Group(); scene.add(chisel);
  const st = steel();
  mk(bladeGeo(.05, .03, .06, .009), st, 0, 0, 0, chisel);                          // tranchant plat
  const shaft = cyl(.016, .018, .2, 8, st, 0, 0, .16, chisel); shaft.rotation.x = Math.PI / 2;
  const guard = cyl(.034, .03, .11, 10, M(0xc0392b, { roughness: .6 }), 0, 0, .29, chisel); guard.rotation.x = Math.PI / 2;   // protège-main
  const cap = cyl(.021, .019, .03, 8, st, 0, 0, .35, chisel); cap.rotation.x = Math.PI / 2;
  hammer = new THREE.Group(); hammer.position.set(.3, 0, CH_L + .08); chisel.add(hammer);
  box(.07, .07, .16, M(0x3a3d42, { metalness: .5, roughness: .45, envMap: skyEnv }), -.3, 0, 0, hammer);
  const h = cyl(.016, .02, .29, 8, M(0xb07a45, { roughness: .7 }), -.15, 0, 0, hammer); h.rotation.z = Math.PI / 2;
  noShadowTool(chisel);
}

// ---------------------------------------------------------------- truelle de rejointoiement (losange) et lisseuse
function buildPointer() {
  pointer = new THREE.Group(); scene.add(pointer);
  const plate = mk(new THREE.CylinderGeometry(.065, .065, .004, 4), steel(), 0, .002, 0, pointer); plate.scale.set(1, 1, .55);
  const neck = box(.012, .012, .07, M(0x8a8f94, { metalness: .5, roughness: .4 }), -.07, .028, 0, pointer); neck.rotation.set(0, Math.PI / 2, 0); neck.rotation.z = .7;
  const h = cyl(.013, .011, .1, 7, M(0xc49a5a), -.14, .07, 0, pointer); h.rotation.z = Math.PI / 2 - .55;
  pointer.scale.setScalar(1.6);                            // lisible au téléphone dans le plan S3B
  noShadowTool(pointer);
}
function buildTrowel() {
  trowel = new THREE.Group(); scene.add(trowel);
  box(.42, .008, .16, steel(), 0, .004, 0, trowel);
  box(.03, .05, .03, M(0x8a8f94, { metalness: .5, roughness: .4 }), -.04, .03, 0, trowel);
  const h = cyl(.022, .022, .24, 8, M(0xc49a5a), .0, .065, 0, trowel); h.rotation.z = Math.PI / 2;
  noShadowTool(trowel);
}

// ---------------------------------------------------------------- mosaïque (613 carreaux) + grille de bonde
function buildTiles() {
  tileMat = M(0xffffff, { roughness: .55, emissive: 0xffffff, emissiveIntensity: 0 });
  // l'émissif (piloté la nuit par m5) prend la couleur de chaque carreau : le flocon blanc brille plus que le turquoise
  // le ciel pré-filtré ne donne que le reflet spéculaire (vernis) : son éclairage diffus est retiré du shader,
  // sinon il délave le turquoise et fait « baver » les carreaux blancs dans le bloom
  tileMat.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n#ifdef USE_COLOR\n\ttotalEmissiveRadiance *= vColor.rgb;\n#endif")
      .replace("#include <lights_fragment_maps>", THREE.ShaderChunk.lights_fragment_maps.replace("iblIrradiance += getIBLIrradiance( geometryNormal );", ""));
  };
  tileMat.customProgramCacheKey = () => "m2tiles";
  tileMat.envMap = skyEnv; tileMat.envMapIntensity = 1;
  const info = [];
  // fond : 21 x 13, vague depuis le centre
  for (let i = 0; i < 21; i++) for (let j = 0; j < 13; j++) {
    const dx = i - 10, dz = j - 6, r = Math.hypot(dx, dz), k = info.length;
    info.push({ kind: "floor", p: V(-2 + .2 * i, FY + .0125, -.3 + .2 * j), q: new THREE.Quaternion(), col: flake(i, j), t: WAVE_T0 + WAVE_D * (r / 11.7) ** .85 + .04 * hr(k, 17) });
  }
  // murs : 34 clics de domino, 5 rangs par colonne. À chaque clic, une colonne visible depuis la caméra S4B
  // (mur du fond de droite à gauche, puis mur de gauche du fond vers l'avant, en continu) et une colonne cachée
  // (mur de devant puis mur de droite) se posent ensemble.
  const qBack = new THREE.Quaternion().setFromAxisAngle(AX, Math.PI / 2), qSide = new THREE.Quaternion().setFromAxisAngle(AZ, Math.PI / 2);
  const back = [], right = [], front = [], left = [];
  for (let i = 0; i < 21; i++) back.push({ ck: i, p: (r) => V(-2 + .2 * i, -1 + .2 * r, PZ0 + .0125), n: V(0, 0, 1), q: qBack });
  for (let j = 0; j < 13; j++) right.push({ ck: j + 3, p: (r) => V(PX1 - .0125, -1 + .2 * r, -.3 + .2 * j), n: V(-1, 0, 0), q: qSide });
  for (let i = 0; i < 21; i++) front.push({ ck: i + 40, p: (r) => V(-2 + .2 * i, -1 + .2 * r, PZ1 - .0125), n: V(0, 0, -1), q: qBack });
  for (let j = 0; j < 13; j++) left.push({ ck: j + 70, p: (r) => V(PX0 + .0125, -1 + .2 * r, -.3 + .2 * j), n: V(1, 0, 0), q: qSide });
  const vis = [...back.reverse(), ...left], hid = [...front, ...right.reverse()];
  vis.forEach((c, n) => {
    const tc = domT(n, vis.length);
    for (const cc of [c, hid[n]]) for (let r = 0; r < 5; r++) info.push({ kind: "wall", p: cc.p(r), n: cc.n, q: cc.q, col: wallCol(r, cc.ck), t: tc + .012 * r });
  });
  tiles = instanced(new THREE.BoxGeometry(.185, .025, .185), tileMat, info.length);
  tiles.castShadow = false; tiles.receiveShadow = true;
  // le blanc du flocon un peu cassé : reste blanc à l'écran sans dépasser le seuil du bloom en plein soleil
  info.forEach((o, i) => tiles.setColorAt(i, C(o.col).multiplyScalar(o.col === COL.flake ? .8 : o.col === COL.ice ? .92 : 1)));
  tileInfo = info;
  SH.tiles = tiles; SH.tileMat = tileMat;
  // grille chromée de la bonde, posée sur le carreau central
  grate = new THREE.Group(); scene.add(grate);
  const gm = M(0xdfe4e8, { metalness: .75, roughness: .25, envMap: skyEnv });
  cyl(.085, .085, .006, 14, gm, 0, .003, 0, grate);
  for (let k = -2; k <= 2; k++) box(.012, .003, .12 - Math.abs(k) * .022, M(0x30353a, { metalness: .4, roughness: .5 }), k * .028, .0065, 0, grate);
  noShadow(grate);
  grateBase.set(0, FY + .025, PCZ);
  tilePose(0, true);
}
// instant du clic n sur N : l'intervalle rétrécit linéairement de 1/19.6 s à 1/32.6 s (≈ 18 → 30 clics/s), de 21.00 à 22.35 s
function domT(n, N) {
  const a = 2 * (DOM_T1 - DOM_T0) / (N - 1) / (1 + 19.6 / 32.6), b = a * 19.6 / 32.6;  // premier et dernier intervalle
  let t = DOM_T0; for (let k = 0; k < n; k++) t += lerp(a, b, k / (N - 2)); return t;
}
function tilePose(t, force) {
  const st = t < TILE_T0 ? "pre" : t > TILE_T1 ? "post" : "live";
  tiles.visible = grate.visible = st !== "pre";
  if (!force && st !== "live" && st === tileState) return; tileState = st;
  if (st === "pre") return;
  tileInfo.forEach((o, i) => {
    const a = st === "post" ? 9 : t - o.t;
    if (a < 0) { _m4.makeScale(0, 0, 0); tiles.setMatrixAt(i, _m4); return; }
    _v.copy(o.p);
    if (o.kind === "floor") {
      const p = clamp(a / .18); _v.y += .12 * (1 - bounce(p)); _s.setScalar(Math.max(.001, lerp(.55, 1, backOut(p))));
    } else {
      const p = clamp(a / .05); _v.addScaledVector(o.n, .1 * (1 - eOut(p))); _s.setScalar(Math.max(.001, lerp(.7, 1, eOut(p))));
    }
    _m4.compose(_v, o.q, _s); tiles.setMatrixAt(i, _m4);
  });
  tiles.count = tileInfo.length; tiles.instanceMatrix.needsUpdate = true;
  // la grille suit le carreau central
  const c = tileInfo[10 * 13 + 6], a = st === "post" ? 9 : t - c.t, p = clamp(a / .18);
  grate.visible = a >= 0; grate.position.copy(grateBase); grate.position.y += .12 * (1 - bounce(p)); grate.scale.setScalar(Math.max(.001, lerp(.55, 1, backOut(p))));
}

// ---------------------------------------------------------------- voile de joint (S4)
function buildHaze() {
  hazeGrp = new THREE.Group(); scene.add(hazeGrp);
  pHaze = cutPlane("x", "above");
  const hm = (tx) => new THREE.MeshStandardMaterial({ map: tx, color: 0xffffff, transparent: true, depthWrite: false, roughness: 1, clippingPlanes: [pHaze], clipShadows: false });
  const fl = facePlane("floor", .0, hm(hazeTex(PW, PD, 60)), PW - .056, PD - .056, hazeGrp); fl.position.y = FY + .025 + .003;
  const wallTex = hazeTex(PW, .97, 22), sideTex = hazeTex(PD, .97, 14);
  for (const f of ["back", "front", "left", "right"]) {
    const m = facePlane(f, OFF.haze, hm(f === "back" || f === "front" ? wallTex : sideTex), (f === "back" || f === "front" ? PW : PD) - .056, .97, hazeGrp);
    m.position.y = FY + .025 + .97 / 2;
  }
  hazeGrp.traverse(c => { if (c.isMesh) { c.renderOrder = 1; c.castShadow = false; c.receiveShadow = false; } });
}

// ---------------------------------------------------------------- taloche à joints, éponge, seau, gouttes, étincelles
const BUCKET = V(1.2, FY + .025, .85);        // seau posé dans le coin avant droit du fond (zone visible en S4B)
function buildFloatSponge() {
  floatTool = new THREE.Group(); scene.add(floatTool);
  box(.3, .03, .15, M(0xd0d0d0, { roughness: .8 }), 0, .015, 0, floatTool);
  box(.3, .014, .15, M(0xe0602a, { roughness: .6 }), 0, .037, 0, floatTool);
  for (const x of [-.08, .08]) box(.025, .05, .025, M(0x2a2a2c), x, .068, 0, floatTool);
  box(.22, .03, .035, M(0x2a2a2c, { roughness: .6 }), 0, .1, 0, floatTool);
  noShadowTool(floatTool);
  sponge = new THREE.Group(); scene.add(sponge);
  spongeBody = new THREE.Group(); sponge.add(spongeBody);
  mk(jit(new THREE.BoxGeometry(.22, .065, .14, 3, 1, 2), .006), M(0xf2c230, { roughness: .95 }), 0, .0325, 0, spongeBody);
  mk(jit(new THREE.BoxGeometry(.22, .02, .14, 3, 1, 2), .004), M(0x2f7a3a, { roughness: 1 }), 0, .075, 0, spongeBody);
  noShadowTool(sponge);
  // seau
  bucket = new THREE.Group(); scene.add(bucket);
  const bm = M(0x2f6fb8, { roughness: .5, side: THREE.DoubleSide });
  mk(new THREE.CylinderGeometry(.115, .09, .2, 12, 1, true), bm, 0, .1, 0, bucket);
  mk(new THREE.CircleGeometry(.09, 12), bm, 0, .002, 0, bucket).rotation.x = -Math.PI / 2;
  mk(new THREE.CircleGeometry(.108, 12), M(0xcfdcd6, { roughness: .2 }), 0, .15, 0, bucket).rotation.x = -Math.PI / 2;
  mk(new THREE.TorusGeometry(.115, .008, 4, 14), M(0x24578f, { roughness: .5 }), 0, .2, 0, bucket).rotation.x = Math.PI / 2;
  const hd = mk(new THREE.TorusGeometry(.11, .005, 4, 12, Math.PI), M(0x9aa0a6, { metalness: .5, roughness: .4 }), 0, .2, 0, bucket); hd.rotation.y = .6;
  bucket.position.copy(BUCKET); noShadowTool(bucket);
  // gouttes de l'essorage
  drips = instanced(new THREE.IcosahedronGeometry(.013, 0), M(0xdff2f6, { roughness: .2 }), 12);
  // étincelles de propreté : étoile à 4 branches (2 plans croisés + 2 petits), blanc très lumineux pour le bloom
  const sm1 = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(4), transparent: true, depthWrite: false, side: THREE.DoubleSide });
  for (let k = 0; k < 2; k++) {
    const g = new THREE.Group(); scene.add(g);
    const a = new THREE.Mesh(new THREE.PlaneGeometry(.34, .03), sm1), b = new THREE.Mesh(new THREE.PlaneGeometry(.03, .34), sm1);
    const c = new THREE.Mesh(new THREE.PlaneGeometry(.16, .022), sm1), d = new THREE.Mesh(new THREE.PlaneGeometry(.022, .16), sm1);
    c.rotation.z = d.rotation.z = Math.PI / 4; g.add(a, b, c, d);
    g.traverse(o => { o.castShadow = false; o.renderOrder = 4; });
    sparks.push(g);
  }
  // petits éclats de brillance qui s'allument sur les carreaux propres, dans le sillage de l'éponge (muets)
  const star = mergeGeometries([new THREE.PlaneGeometry(.2, .018), new THREE.PlaneGeometry(.018, .2), new THREE.PlaneGeometry(.09, .012).rotateZ(Math.PI / 4), new THREE.PlaneGeometry(.012, .09).rotateZ(Math.PI / 4)]);
  glints = instanced(star, new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(3), transparent: true, depthWrite: false, side: THREE.DoubleSide }), GLINT_N);
  glints.renderOrder = 4;
}

// ---------------------------------------------------------------- sons
function buildSounds() {
  [11.7, 12.06, 12.42, 12.78, 13.14, 13.5, 13.86, 14.22].forEach(t => ev(t, "grattoir", { v: .7 }));
  CURL_T.forEach((t, k) => ev(t, "pele", { v: k === 3 ? .9 : .75, d: k === 3 ? .6 : .4 }));
  JAB_T.forEach(t => ev(t, "burin", { v: .8 }));
  // tesson : quand les premières moitiés de chaque coup touchent le fond
  JAB_T.forEach((tj, j) => {
    const hits = bandInfo.filter(o => o.kind === "half" && o.tk >= tj && o.tk < tj + .12 && Math.abs(o.centre.z - PZ0) < .1);
    if (hits.length) ev(Math.min(...hits.map(o => o.tk + o.tl)), "tesson", { v: .55 + .05 * Math.min(6, hits.length), n: hits.length });
  });
  CRACK_T.forEach(t => ev(t, "truelle", { v: .7 }));
  ev(REND_T0, "enduit", { v: .8 }); ev(17.3, "enduit", { v: .8 });
  // vague de carreaux : un accord par anneau (rayon entier), de plus en plus fourni et fort
  const floorInfo = tileInfo.filter(o => o.kind === "floor");
  for (let r = 0; r <= 12; r++) {
    const n = floorInfo.filter(o => Math.round(Math.hypot((o.p.x + 2) / .2 - 10, (o.p.z + .3) / .2 - 6)) === r).length;
    if (!n) continue;
    ev(WAVE_T0 + WAVE_D * (r / 11.7) ** .85, "carreau", { n: clamp(Math.round(2 + n / 9), 3, 6), v: +lerp(.45, .85, r / 12).toFixed(2) });
  }
  const NCL = 34;
  for (let n = 0; n < NCL; n++) ev(domT(n, NCL), "clic", { f: Math.round(2200 * 2 ** (.35 * n / (NCL - 1))), v: .6 });
  [FLOAT_T0 + .04, 22.72, 23.0, 23.29].forEach(t => ev(t, "joint", { v: .7 }));
  [SPONGE_T0 + .03, 24.13, 24.51].forEach(t => ev(t, "eponge", { v: .75 }));
  ev(SQUEEZE_T, "essorage", { v: .8 });
  ev(DUCK_T, "couic", { v: .8 });
  ev(SPARK_T[0], "ting", { f: 1976, v: .6 }); ev(SPARK_T[1], "ting", { f: 2637, v: .6 });
}

// =================================================================================================================
export function update(t) {
  updPaint(t);
  bandPose(t, false);
  updConcrete(t);
  updRender(t);
  updScraper(t);
  updChips(t);
  updCurls(t);
  updChisel(t);
  updPointer(t);
  updTrowel(t);
  tilePose(t, false);
  const gloss = sm(SPONGE_T0, SPONGE_T1, t);
  tileMat.roughness = lerp(.55, .12, gloss);
  tileMat.envMapIntensity = lerp(.7, 1.6, gloss) * (1 - .85 * nightK(t));
  updHaze(t);
  updFloat(t);
  updSponge(t);
  updSparks(t);
  updGlints(t);
}

// ---------------------------------------------------------------- grattage
// dernier instant ≤ t où le racloir est passé à la hauteur yc (va-et-vient Y_SCRAPE, forme fermée)
function lastPass(yc, t) {
  const s = clamp((yc + .6) / .4, -1, 1), p1 = Math.asin(s), p2 = Math.PI - p1, pt = W_SCR * (t - 11.7);
  const a = p1 + TAU * Math.floor((pt - p1) / TAU), b = p2 + TAU * Math.floor((pt - p2) / TAU);
  return 11.7 + Math.max(a, b) / W_SCR;
}
// front de grattage d'une bande : jusqu'où le racloir est allé lors de son dernier passage à cette hauteur, et au moins
// .42 m derrière lui ; pendant les dernières courses au bout droit (14.45 → 14.72) ce retard se résorbe, si bien que
// toute la peinture est partie avant que la couche soit masquée (SCR_END)
const endSweep = t => sm(14.45, 14.72, t);
const stripFront = (yc, t) => Math.max(X_SCRAPE(lastPass(yc, t)) + .17, X_SCRAPE(t) - .42 + .65 * endSweep(t));
function updPaint(t) {
  paintGrp.visible = t < SCR_END;
  if (!paintGrp.visible) return;
  const on = t >= 11.6;
  for (const s of paintStrips) setCut(s.p, on ? stripFront(s.yc, t) : -9);
  setCut(pFloorPaint, on ? X_SCRAPE(t) - .15 + .4 * endSweep(t) : -9);
  leftPaint.visible = !on; for (const f of leftFlakes) f.visible = !on;
}
function updConcrete(t) {
  s1Grp.visible = t >= 11.6 && t < REND_T1 + .05;
  if (s1Grp.visible) crackPose(t, false);
}
function updRender(t) {
  renderGrp.visible = t >= REND_T0;
  setCut(pRender, t >= REND_T1 ? 9 : trowelX(t) - .04);
}
function scrapeVy(t) { return Math.cos(W_SCR * (t - 11.7)); }
function updScraper(t) {
  scraper.visible = t >= 11.6 && t < 15.0;
  if (!scraper.visible) return;
  const x = X_SCRAPE(t), y = Y_SCRAPE(t), vy = scrapeVy(t);
  // le manche traîne derrière le mouvement (vers le bas en montant), un peu vers -x ; tremblement du tranchant
  const ay = -.55 * vy * (vy > 0 ? sm(-1.0, -.72, y) : 1);
  const ch = .03 * Math.sin(t * 97) + .02 * Math.sin(t * 61);
  quatXZ(scraper.quaternion, _v2.set(1, ch, 0), _v.set(-.35, ay, .6));
  scraper.position.set(x + .002 * Math.sin(t * 83), y, PZ0 + OFF.paint + .003);
  // sortie : le racloir s'envole après sa dernière course
  const out = eIn(lin(14.74, 15.0, t));
  scraper.position.y += out * 1.2; scraper.position.z += out * .9; scraper.scale.setScalar(1 - .6 * out);
}
function updChips(t) {
  chips.visible = t >= 11.7 && t < 16.2;
  if (!chips.visible) return;
  let n = 0;
  for (const o of chipInfo) {
    const a = t - o.t0; if (a < 0) continue;
    let sc = 1;
    if (a < o.tl) {
      _v.set(o.x + o.v.x * a, o.y + o.v.y * a - .5 * GRAV * a * a, o.z + o.v.z * a);
      _q.setFromAxisAngle(o.spin, o.w * a);
    } else {
      const b = a - o.tl; _v.set(o.x + o.v.x * o.tl, FY + OFF.paint + .003, o.z + o.v.z * o.tl);
      _q.setFromAxisAngle(AY, o.yaw); sc = 1 - sm(.9, 1.2, b);
      if (sc <= 0) continue;
    }
    _v.x = clamp(_v.x, PX0 + .03, PX1 - .03); _v.z = clamp(_v.z, PZ0 + .02, PZ1 - .03);
    _s.setScalar(sc); _m4.compose(_v, _q, _s); chips.setMatrixAt(n++, _m4);
  }
  chips.count = n; chips.instanceMatrix.needsUpdate = true;
}
function updCurls(t) {
  for (const c of curls) {
    const a = t - c.tb, vis = a >= 0 && t < c.td + c.tl + 1.6;
    c.g.visible = vis; if (!vis) continue;
    if (t < c.td) {
      // la frisure se forme sur le tranchant pendant la montée du racloir
      const yb = Y_SCRAPE(c.tb), k = clamp((Y_SCRAPE(t) - yb) / (Y_SCRAPE(c.td) - yb));
      curlGeom(c, Math.max(.03, c.L * k));
      c.g.position.set(X_SCRAPE(t), Y_SCRAPE(t) + .035, PZ0 + OFF.paint + .002); c.g.rotation.set(0, 0, 0); c.g.scale.setScalar(1);
      continue;
    }
    if (c.builtL !== c.L) curlGeom(c, c.L);
    // décrochée : chute balistique en roulant, rebond, puis rétrécit et disparaît
    const b = t - c.td, [ca, cb] = c.centre, tb = Math.min(b, c.tl);
    _v.set(c.A.x + c.v.x * tb, c.A.y + ca + c.v.y * tb - .5 * GRAV * tb * tb, c.A.z + cb + c.v.z * tb);
    let rot = -7 * tb;
    if (b > c.tl) {
      const d = b - c.tl, k = 1 - Math.exp(-d * 5);
      _v.x += c.v.x * .3 * k; _v.z += c.v.z * .3 * k; rot -= 2.2 * k;
      _v.y = c.yRest + (d < .2 ? .04 * Math.sin(Math.PI * d / .2) : 0);
    }
    _v.z = Math.min(_v.z, PZ1 - .15);
    const sc = 1 - sm(1.25, 1.55, b);
    c.g.rotation.set(rot, 0, .15 * Math.sin(c.k * 2.1));
    c.g.scale.setScalar(Math.max(.001, sc));
    // position = centre voulu - R·S·centre local (rotation autour du centre de l'enroulement)
    _v2.set(0, ca, cb).multiplyScalar(Math.max(.001, sc)).applyEuler(c.g.rotation);
    c.g.position.copy(_v).sub(_v2);
  }
}
// burin + massette : le tranchant se pose sur la frise, la massette s'abat à chaque JAB_T, le burin s'enfonce d'un cran,
// puis glisse jusqu'au coup suivant (dans le vide laissé par les carreaux qui viennent de sauter) pendant que la massette remonte
const CH_SWING = 1.15;                                     // angle de la massette levée (rad)
const chiselTip = (j, out) => out.set(JAB_X[j], BAND_Y + .02, PZ0 + .012);
function updChisel(t) {
  chisel.visible = t >= 14.85 && t < 15.9;
  if (!chisel.visible) return;
  const p = chisel.position; let th;
  if (t < JAB_T[0]) {                                      // arrive d'en haut à droite, massette levée qui s'abat sur le 1er coup
    chiselTip(0, p).add(_v.set(.3, .45, .35).multiplyScalar(1 - eOut(lin(14.85, JAB_T[0] - .06, t))));
    th = CH_SWING * (1 - eIn(lin(JAB_T[0] - .08, JAB_T[0], t)));
  } else {
    let j = 0; while (j < 4 && t >= JAB_T[j + 1]) j++;
    const a = t - JAB_T[j];
    if (j < 4) {
      const T1 = JAB_T[j + 1] - JAB_T[j];
      chiselTip(j, p).lerp(chiselTip(j + 1, _v), eInOut(lin(.04, T1 - .03, a)));
      th = a < T1 - .07 ? CH_SWING * eOut(clamp(a / .06)) : CH_SWING * (1 - eIn(lin(T1 - .07, T1, a)));
    } else {                                               // dernier coup, puis le burin repart vers le haut
      chiselTip(4, p).add(_v.set(-.1, .5, .4).multiplyScalar(eIn(lin(.06, .25, a))));
      th = CH_SWING * eOut(clamp(a / .08));
    }
    p.addScaledVector(CH_AX, -.012 * Math.exp(-a * 45));   // le burin s'enfonce à l'impact puis revient
  }
  quatXZ(chisel.quaternion, AY, CH_AX);
  hammer.rotation.set(0, th, 0);
}
// truelle de rejointoiement : file le long de chaque fissure
function crackPoint(c, u) {
  const P = c.pts; let L = c.L * clamp(u), i = 0;
  while (i < P.length - 2 && L > Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1])) { L -= Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); i++; }
  const [a0, b0] = P[i], [a1, b1] = P[i + 1], l = Math.hypot(a1 - a0, b1 - b0), k = clamp(L / l);
  return [lerp(a0, a1, k), lerp(b0, b1, k), (a1 - a0) / l, (b1 - b0) / l];
}
function updPointer(t) {
  pointer.visible = t >= CRACK_T[0] - .08 && t < CRACK_T[2] + CRACK_D + .1;
  if (!pointer.visible) return;
  let ci = 0; while (ci < 2 && t >= CRACK_T[ci + 1] - .03) ci++;
  const c = CRACKS[ci], u = (t - CRACK_T[ci]) / CRACK_D;
  const [a, b, da, db] = crackPoint(c, u);
  const lift = .03 * (1 - sm(-.25, 0, u)) + .04 * sm(1, 1.3, u);
  if (c.face === "back") { pointer.position.set(a, b, PZ0 + OFF.crack + .004 + lift); quatXY(pointer.quaternion, _v2.set(da, db, 0), AZ); }
  else { pointer.position.set(a, FY + OFF.crack + .004 + lift, b); quatXY(pointer.quaternion, _v2.set(da, 0, db), AY); }
}

// lisseuse : deux grands arcs de gauche à droite sur le mur du fond, dans la partie cadrée par S3B/S3C (|x| < 1.2) ;
// au-delà (hors champ), l'enduit est déjà posé à REND_T0 à gauche et finit d'apparaître à REND_T1 à droite
const TROWEL_X = 1.2;
function trowelX(t) {
  const p = lin(REND_T0, REND_T1, t), s = p < .5 ? 0 : 1, q = p < .5 ? p * 2 : p * 2 - 1;
  return lerp(-TROWEL_X, TROWEL_X, (s + eInOut(q)) / 2);
}
// instant où le front d'enduit (trowelX - .04, croissant) atteint l'abscisse x (inversion par dichotomie, au build)
function frontTime(x) {
  let a = REND_T0, b = REND_T1;
  if (trowelX(b) - .04 <= x) return b;
  for (let k = 0; k < 32; k++) { const m = (a + b) / 2; if (trowelX(m) - .04 < x) a = m; else b = m; }
  return b;
}
function updTrowel(t) {
  trowel.visible = t >= REND_T0 - .1 && t < 17.99;          // sorti avant la coupe vers S4 (18 s)
  if (!trowel.visible) return;
  const p = lin(REND_T0, REND_T1, t), q = p < .5 ? p * 2 : p * 2 - 1;
  const x = trowelX(t), y = -.32 - .46 * Math.sin(Math.PI * q), dy = -Math.cos(Math.PI * q);
  const enter = 1 - eOut(lin(REND_T0 - .1, REND_T0, t)), leave = eIn(lin(REND_T1, 17.99, t));
  trowel.position.set(x + .3 * leave, y + .5 * leave, PZ0 + OFF.render + .002 + .25 * enter + .3 * leave);
  quatXY(trowel.quaternion, _v2.set(1, dy * .35, 0), AZ);
}

// ---------------------------------------------------------------- voile, taloche, éponge, seau, canard, étincelles
function floatPos(t) {   // zigzag de droite à gauche sur le fond (4 passes)
  const p = lin(FLOAT_T0, FLOAT_T1, t);
  return [lerp(1.75, -1.95, p), .55 - .62 * Math.cos(TAU * 2 * p), Math.sin(TAU * 2 * p)];
}
function spongePos(t) {  // 3 arcs de gauche à droite
  const p = lin(SPONGE_T0, SPONGE_T1, t);
  return [lerp(-1.85, 1.85, p), .5 - .55 * Math.cos(TAU * 1.5 * p) + .12 * Math.sin(TAU * 3 * p), Math.sin(TAU * 1.5 * p)];
}
function updHaze(t) {
  hazeGrp.visible = t >= FLOAT_T0 && t < SPONGE_T1 + .05;
  if (!hazeGrp.visible) return;
  setCut(pHaze, t < FLOAT_T1 ? floatPos(t)[0] + .12 : t < SPONGE_T0 ? -9 : spongePos(t)[0] - .1);
}
function updFloat(t) {
  floatTool.visible = t >= FLOAT_T0 - .12 && t < FLOAT_T1 + .15;
  if (!floatTool.visible) return;
  const [x, z, dz] = floatPos(t), lift = 1 - eOut(lin(FLOAT_T0 - .12, FLOAT_T0, t)) + eIn(lin(FLOAT_T1, FLOAT_T1 + .15, t));
  floatTool.position.set(x, FY + .025 + .001 + .6 * lift, z);
  floatTool.rotation.set(0, .5 * dz, -.12);
}
function duckTop() {
  const ry = Math.atan2(-(PCZ - DUCK.corner[2]), POOL.cx - DUCK.corner[0]);
  return [V(DUCK.corner[0], DUCK.corner[1] + .104 + .005, DUCK.corner[2]).add(V(-.035, 0, 0).applyAxisAngle(AY, ry)), ry];
}
function updSponge(t) {
  sponge.visible = t >= SPONGE_T0 - .12 && t < 25.78;
  bucket.visible = t >= 23.62 && t < 25.95;
  drips.visible = t >= SQUEEZE_T && t < SQUEEZE_T + .45;
  if (bucket.visible) bucket.scale.setScalar(Math.max(.001, backOut(lin(23.62, 23.8, t)) * (1 - eIn(lin(25.8, 25.95, t)))));
  if (!sponge.visible) return;
  const bTop = V(BUCKET.x, BUCKET.y + .3, BUCKET.z);
  let pos = new THREE.Vector3(), ry = 0, sq = 1, rz = 0;
  if (t < SPONGE_T1) {
    const [x, z, dz] = spongePos(t), drop = 1 - eOut(lin(SPONGE_T0 - .12, SPONGE_T0, t));
    pos.set(x, FY + .026 + .5 * drop, z); ry = .6 * dz + .3; rz = .08 * Math.sin(t * 40);
  } else if (t < SQUEEZE_T - .04) {                       // petit saut jusqu'au-dessus du seau
    const k = eInOut(lin(SPONGE_T1, SQUEEZE_T - .04, t)), [x, z] = spongePos(SPONGE_T1);
    pos.set(lerp(x, bTop.x, k), lerp(FY + .026, bTop.y, k) + .25 * 4 * k * (1 - k), lerp(z, bTop.z, k)); ry = .3 + 1.2 * k;
  } else if (t < 25.18) {                                 // essorage : écrasée puis regonflée
    pos.copy(bTop); ry = 1.5; const k = lin(SQUEEZE_T - .04, 25.18, t); sq = 1 - .5 * Math.sin(Math.PI * Math.min(1, k * 1.6)) ** 2;
  } else {
    const [dTop, dry] = duckTop();
    if (t < DUCK_T) {                                     // bond jusqu'au dos du canard
      const k = eInOut(lin(25.18, DUCK_T, t)); pos.copy(bTop).lerp(dTop, k); pos.y += .45 * 4 * k * (1 - k); ry = lerp(1.5, dry, k);
    } else if (t < 25.58) {                               // frotte : va-et-vient le long du dos
      const k = lin(DUCK_T, 25.58, t); pos.copy(dTop).add(V(.05 * Math.sin(k * TAU * 2), 0, 0).applyAxisAngle(AY, dry)); ry = dry; sq = 1 - .18 * Math.abs(Math.sin(k * TAU * 2));
    } else {                                              // saute dans le seau et disparaît
      const k = eInOut(lin(25.58, 25.78, t)); pos.copy(dTop).lerp(bTop, k); pos.y += .3 * 4 * k * (1 - k); ry = dry + 2 * k; sq = 1 - .7 * k;
    }
  }
  sponge.position.copy(pos); sponge.rotation.set(0, ry, rz); spongeBody.scale.set(1 + (1 - sq) * .35, sq, 1 + (1 - sq) * .2);
  // gouttes qui tombent dans le seau pendant l'essorage
  if (drips.visible) {
    let n = 0;
    for (let i = 0; i < 12; i++) {
      const a = t - (SQUEEZE_T + .025 * i); if (a < 0) continue;
      const y = bTop.y - .01 - 3 * a * a * GRAV / 3 - .4 * a; if (y < BUCKET.y + .15) continue;
      dummy.position.set(bTop.x + (hr(i, 31) - .5) * .14, y, bTop.z + (hr(i, 32) - .5) * .08); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1.5, 1); dummy.updateMatrix(); drips.setMatrixAt(n++, dummy.matrix);
    }
    drips.count = n; drips.instanceMatrix.needsUpdate = true;
  }
}
const S4B_CAM = V(4.9, 5.8, 6.2);
const GLINT_N = 11, GLINT_D = .3;
const glintT = i => SPONGE_T0 + .14 + i * (SPONGE_T1 - SPONGE_T0 - .05) / GLINT_N;
function updGlints(t) {
  glints.visible = t >= glintT(0) && t < glintT(GLINT_N - 1) + GLINT_D;
  if (!glints.visible) return;
  let n = 0;
  for (let i = 0; i < GLINT_N; i++) {
    const a = t - glintT(i); if (a < 0 || a >= GLINT_D) continue;
    const [x, z] = spongePos(glintT(i) - .12);
    const s = a < .08 ? eOut(a / .08) : 1 - eIn((a - .08) / (GLINT_D - .08));
    dummy.position.set(x + (hr(i, 41) - .5) * .25, FY + .11, clamp(z + (hr(i, 42) - .5) * .4, PZ0 + .15, PZ1 - .15));
    dummy.lookAt(S4B_CAM); dummy.rotateZ(.6 * a + hr(i, 43)); dummy.scale.setScalar(Math.max(.001, s) * (.7 + .5 * hr(i, 44)));
    dummy.updateMatrix(); glints.setMatrixAt(n++, dummy.matrix);
  }
  glints.count = n; glints.instanceMatrix.needsUpdate = true;
}
function updSparks(t) {
  const at = [V(0, FY + .2, PCZ), duckTop()[0].add(V(0, .16, 0))];
  sparks.forEach((g, k) => {
    const a = t - SPARK_T[k]; g.visible = a >= 0 && a < SPARK_D;
    if (!g.visible) return;
    const s = a < .07 ? eOut(a / .07) * 1.15 : 1.15 * (1 - eIn((a - .07) / (SPARK_D - .07)));
    g.position.copy(at[k]); g.lookAt(S4B_CAM); g.rotateZ(.8 * a + k * .4); g.scale.setScalar(Math.max(.001, s) * (k ? .8 : 1.5));
  });
}
