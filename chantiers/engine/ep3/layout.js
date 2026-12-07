// Épisode 3 « UN PHARE ABANDONNÉ → REFUGE D'HIVER » : le CONTRAT partagé par tous les modules.
// Coordonnées, couleurs, horaires communs, registre d'objets partagés et petites aides.
// Ce fichier appartient à l'intégrateur : les modules le LISENT, ils ne le modifient pas.
import { THREE, M, C, clamp, lin, lerp, sm, eInOut } from "../core.js";

export const DUR = 62.5;

// ---------------------------------------------------------------- île, mer, îlot (construits par scene3.js)
// Île flottante de rayon 5.6, dessus à y = 0. Anneau de mer animé de r 3.05 à 5.3 à y ≈ .08.
// Îlot rocheux central : cylindre 2.75 (haut) / 3.25 (bas), de y .1 à 1.0 ; disque d'herbe sèche dessus (y ≈ 1.0 à 1.05).
export const ISL = 5.6;
export const SEA = { r0: 3.05, r1: 5.3, y: 0.08 };
export const HILL = { r: 2.75, rb: 3.25, top: 1.0 };
// Sapins (construits par scene3.js, posés à y = 1.0) : [x, z, taille]. Le DERNIER est le petit sapin à DROITE de la porte (1.2, 2.3) (le dôme couché occupe la gauche),
// décoré à 43.4 (boules) et 44.3 (étoile). Cônes du sapin i : rayon RAD[k]*s, hauteur HGT[k]*s, centre à y = 1.0 + CY[k]*s.
export const PINES = [[-1.9, -1.5, 0.62], [0.9, -2.35, 0.55], [2.15, -1.25, 0.5], [-0.45, 2.6, 0.5]];   // le dernier (petit sapin décoré) est à gauche de la porte : il ne masque plus la porte
export const PINE_CONES = { RAD: [1.05, 0.82, 0.55], HGT: [1.3, 1.1, 0.95], CY: [0.9, 1.65, 2.35] };

// ---------------------------------------------------------------- le phare (unités = mètres)
// Angle θ mesuré depuis +z vers +x : x = r·sin θ, z = r·cos θ. La PORTE est à θ = 0 (côté +z, face à la caméra d'ouverture).
// Fût : socle en pierre y 1.0 → 1.4 (scene3.js) ; vieille coque lisse y 1.4 → 4.6 (m2) ; couronne maçonnée y 4.6 → 7.4 (m1).
// rAt(y) = rayon des SOMMETS du fût à la hauteur y. Distance au centre d'une facette = rAt(y)·APO.
// TOUTES les coques du fût : CylinderGeometry ouverte, 12 segments radiaux, thetaStart = -π/12
//   → facettes plates centrées sur θ = 30°·i (i = 0..11), la facette i = 0 fait face à +z (la porte).
// Le fût penche vers l'intérieur : un objet plaqué sur une facette prend rotation.y = θ et rotation.x = -TILT.
export const TOWER = { plinthY0: 1.0, plinthY1: 1.4, y0: 1.4, oldTop: 4.6, top: 7.4, seg: 12, thetaStart: -Math.PI / 12 };
export const rAt = y => 1.15 - 0.0583 * (y - 1.4);
export const APO = Math.cos(Math.PI / 12);           // 0.966
export const TILT = Math.atan(0.0583);               // 0.058 rad
// Décalages radiaux des couches (au-dessus de la coque de base) : blanc +.03, rouge +.045, scotch +.06, renfoncements +.075,
// cadres / guirlande +.10. Respecte-les pour éviter le z-fighting.
export const DR = { white: 0.03, red: 0.045, tape: 0.06, recess: 0.075, frame: 0.10 };
// Géométrie d'une coque du fût entre y0 et y1, décalée de dr (ouverte, 12 segments, thetaStart -π/12, déjà positionnée).
export function towerShellGeo(y0, y1, dr = 0, heightSegs = 1) {
  const g = new THREE.CylinderGeometry(rAt(y1) + dr, rAt(y0) + dr, y1 - y0, 12, heightSegs, true, -Math.PI / 12);
  g.translate(0, (y0 + y1) / 2, 0); return g;
}
// Place un objet au centre de la facette θ (radians) à la hauteur y, décalé de off vers l'extérieur, plaqué sur le mur.
export function onFacet(obj, theta, y, off = 0) {
  const d = rAt(y) * APO + off;
  obj.position.set(Math.sin(theta) * d, y, Math.cos(theta) * d);
  obj.rotation.set(0, theta, 0); obj.rotateX(-TILT);
  return obj;
}
export const DEG = Math.PI / 180;

// Ouvertures (θ en degrés) : porte θ 0 (renfoncement sombre .58 × .8 de y 1.4 à 2.2 + demi-disque r .29, sommet 2.49 ; scene3.js)
// fenêtres : w1 et w2 existent dès le départ (renfoncements sombres de scene3.js), w3 et w4 apparaissent à 9.4 (m1).
export const DOOR = { theta: 0, y0: 1.4, y1: 2.2, w: 0.58, archR: 0.29, top: 2.49 };
export const WINS = [
  { name: "w1", y: 2.9, th: 30 }, { name: "w2", y: 3.95, th: -30 },
  { name: "w3", y: 5.0, th: 30 }, { name: "w4", y: 6.05, th: -30 },
];
export const WIN = { w: 0.36, h: 0.5 };
// Bandes rouges et anneaux de scotch
export const RED_BANDS = [[2.4, 3.4], [4.4, 5.4], [6.4, 7.4]];
export const TAPE_Y = [2.365, 3.435, 4.365, 5.435, 6.365];
// Galerie et lanterne (m3) : consoles y 7.25 ; plancher y 7.4 → 7.52, rayon 1.5 ; balustres r 1.42 ; main courante y 8.08 ;
// lanterne octogonale r .78, de 7.87 à 8.77 ; dôme : bord à y 8.85 une fois posé ; boule y 9.82 ; girouette jusqu'à ~10.25.
export const GALLERY = { y: 7.4, top: 7.52, r: 1.5, railY: 8.08, railR: 1.42 };
export const LANTERN = { r: 0.78, y0: 7.87, y1: 8.77, lensY: 8.27, domeY: 8.85 };
// Autour du phare
export const BENCH = { x: 1.85, y: 1.0, z: 1.25, ry: 0.88 };
export const MOOR = { x: 2.55, y: 1.0, z: 0.35 };          // poteau d'amarrage
export const BOAT = { x: 3.7, y: 0.1, z: 1.6 };             // barque rouge (dans la mer) à partir de 43.25
export const WRECK = { x: 2.1, y: 1.08, z: 1.4 };           // épave grise échouée (part à 4.6)
export const DOME_LYING = { x: -1.85, y: 1.2, z: 1.85 };    // vieux dôme vert-de-gris couché sur l'îlot
export const PIPE = { theta: -90, y0: 4.0, y1: 5.3 };       // tuyau de poêle (θ -90° = côté -x) ; fumée depuis ~(-1.35, 5.45, 0)

// ---------------------------------------------------------------- horaires partagés
// Brosse métallique : hauteur du front propre, de 4.6 à 1.4 entre 9.75 et 12.45 (la caméra S3 la suit).
export const YB = t => lerp(4.6, 1.4, lin(9.75, 12.45, t));
// Pistolet à peinture blanche : front blanc de 1.4 à 7.4 entre 12.75 et 15.6, avec deux arrêts gâchette (13.9 et 14.8, .2 s).
export function YW(t) {
  const v = 6.0 / 2.45;
  if (t <= 12.75) return 1.4;
  if (t <= 13.9) return 1.4 + v * (t - 12.75);
  if (t <= 14.1) return 1.4 + v * 1.15;
  if (t <= 14.8) return 1.4 + v * (1.15 + t - 14.1);
  if (t <= 15.0) return 1.4 + v * 1.85;
  return Math.min(7.4, 1.4 + v * (1.85 + t - 15.0));
}
// Bombe rouge : front rouge (un seul plan pour les 3 bandes) ; sauts entre les bandes.
export const YR_KEYS = [[18.0, 2.4], [18.75, 3.4], [18.9, 4.4], [19.65, 5.4], [19.8, 6.4], [20.45, 7.4]];
export function YR(t) {
  const K = YR_KEYS;
  if (t <= K[0][0]) return K[0][1];
  for (let i = 1; i < K.length; i++) if (t <= K[i][0]) return lerp(K[i - 1][1], K[i][1], (t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]));
  return K[K.length - 1][1];
}
// Trajet du dôme (centre du bord du dôme, sans le balancement) : couché sur l'îlot, hissé sous la potence (pointe du bras en
// (-1.9, 10.0, 1.9)), le bras pivote de 180° autour du poteau (-0.947, ·, 0.947), puis le dôme descend et se pose (35.7, BONG).
export const POLE = { x: -0.947, z: 0.947, armY: 10.0 };
export function DOME_PATH(t) {
  const L = DOME_LYING;
  if (t <= 33.7) return new THREE.Vector3(L.x, L.y, L.z);
  if (t <= 35.0) { const k = eInOut(lin(33.7, 35.0, t)); return new THREE.Vector3(lerp(L.x, -1.9, k), lerp(L.y, 8.95, k), lerp(L.z, 1.9, k)); }
  if (t <= 35.45) {
    const k = eInOut(lin(35.0, 35.45, t)), a0 = Math.atan2(-1.9 - POLE.x, 1.9 - POLE.z), a = a0 + Math.PI * k, rr = Math.hypot(-1.9 - POLE.x, 1.9 - POLE.z);
    return new THREE.Vector3(POLE.x + Math.sin(a) * rr, 8.95, POLE.z + Math.cos(a) * rr);
  }
  return new THREE.Vector3(0, lerp(8.95, LANTERN.domeY, eInOut(lin(35.45, 35.7, t))), 0);
}
// Mer : amplitude des vagues (1.6 agitée → 1.0 à partir du jour 5 → .55 la nuit). Hauteur d'un point de la mer :
export const waveA = t => (t < 9.6 ? 1.6 : lerp(1.6, 1.0, sm(9.6, 11, t))) * (1 - .45 * sm(48.8, 51, t));
export const seaY = (x, z, t) => SEA.y + waveA(t) * (0.045 * Math.sin(1.3 * t + 2.1 * x + 0.7 * z) + 0.035 * Math.sin(1.9 * t - 1.4 * x + 2.6 * z));
// Nuit : 0 le jour, 1 en pleine nuit. Crépuscule doré 46 → 47.3, rose 47.5 → 48.8, heure bleue → nuit 48.8 → 51.
export const nightK = t => sm(48.8, 51, t);
// Neige au sol : 0 → 1 entre 44 et 47.5 (scene3.js blanchit l'herbe de l'îlot et le dessus de l'île).
export const snowK = t => sm(44, 47.5, t);

// Secousses de caméra (coups « héros ») : [t, amplitude en m]. Appliquées par scene3.js.
export const SHAKES = [[0.74, 0.04], [35.7, 0.05]];

// ---------------------------------------------------------------- palette
export const COL = {
  islTop: 0x7d7a5c, soil: 0x5b4636, rock: 0x6e6a64, pebble: 0x8f8a82, hill: 0x857d6e, grass: 0x8f8757, rimRock: 0x77726b,
  sea1: 0x3a5d66, sea2: 0x2a7f8e, seaDusk: 0x2c4a6e, seaNight: 0x0e1b33, foam: 0xf2f6f7,
  grime: 0x7d7a66, streak: 0x2e2c26, moss: 0x5d6b3a, stone: [0x8e877c, 0x9a9387, 0x837c72], cleanStone: 0xb9b2a4, plinth: 0x8a847a,
  white: 0xf1ede4, red: 0xc23b2f, tape: 0xe6d6a2, iron: 0x23443a, ironDark: 0x1d2224, corbel: 0x2a2e30, floor: 0x3b3f42,
  copper: 0xc47a3a, verdigris: 0x5f9e88, door: 0x2f6f73, brass: 0xd4a94a, glass: 0xbfe6f0, boat: 0xb3392e, wreck: 0x7d776c,
  plank: 0x6f6252, wood: 0xa8743f, snow: 0xe6ecf1, amber: 0xffa860, bulb: 0xffbf66, beam: 0xfff1c4, lens: 0xfff2c8,
  pine: 0x2f5e3a, crowbar: 0x8a2a22,
};

// ---------------------------------------------------------------- registre partagé
// Un module y dépose ce que d'autres doivent retrouver (dans build()) ; les autres le lisent dans link() ou update(t),
// toujours avec une garde (if (SH.x) ...) pour rester testables seuls. Voir ep3/BRIEF.md pour la liste des clés.
export const SH = {};

// ---------------------------------------------------------------- aides
// Matériau d'une « peau » (couche fine révélée/effacée par plans de coupe).
export function skinMat(color, planes = [], o = {}) {
  return M(color, { clippingPlanes: planes, clipShadows: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, ...o });
}
// Plan de coupe le long d'un axe : keep = "below" garde ce qui est sous la valeur, "above" ce qui est au-dessus.
export function cutPlane(axis, keep) {
  const n = new THREE.Vector3(axis === "x" ? 1 : 0, axis === "y" ? 1 : 0, axis === "z" ? 1 : 0);
  const p = new THREE.Plane(keep === "above" ? n : n.clone().negate(), 0); p.userData = { keep }; return p;
}
export function setCut(p, v) { p.constant = p.userData.keep === "above" ? -v : v; }
// Texture ronde et douce (vapeur, fumée, poussière, halo).
let _soft = null;
export function softTex() {
  if (_soft) return _soft;
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d");
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(.45, "rgba(255,255,255,.55)"); r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  _soft = new THREE.CanvasTexture(c); _soft.colorSpace = THREE.SRGBColorSpace; return _soft;
}
// Lumière ponctuelle créée dès le départ à intensité 0 (évite les recompilations de shaders en cours de rendu).
// Budget total : 6 (m3 : 1 bleue de soudure ; m5 : 5). Les petites lampes = émissif + bloom.
export function pointLight(scene, color, x, y, z, dist = 5, decay = 2) {
  const l = new THREE.PointLight(color, 0, dist, decay); l.position.set(x, y, z); scene.add(l); return l;
}
export { C, clamp };
