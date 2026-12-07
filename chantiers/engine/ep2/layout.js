// Épisode 2 « PISCINE ABANDONNÉE → BAIN NORDIQUE » : le CONTRAT partagé par tous les modules.
// Coordonnées, couleurs, horaires communs, registre d'objets partagés et petites aides.
// Ce fichier appartient à l'intégrateur : les modules le LISENT, ils ne le modifient pas.
import { THREE, M, C, clamp, lin, lerp, sm } from "../core.js";

export const DUR = 62.5;

// ---------------------------------------------------------------- géométrie de la piscine (unités = mètres)
// Intérieur du bassin : x de -2.1 à 2.1, z de -0.4 à 2.2, fond (dessus du sol du bassin) à y = -1.1, bord à y = 0.
// Centre du bassin : (0, ·, 0.9). Bonde au centre du fond : (0, -1.095, 0.9).
export const POOL = { x0: -2.1, x1: 2.1, z0: -0.4, z1: 2.2, cx: 0, cz: 0.9, floor: -1.1, rim: 0, wall: 0.12 };
export const GREEN_TOP = -0.25;            // surface de l'eau verte croupie au début
export const WATER_TOP = -0.08;            // surface de l'eau claire une fois remplie (34.2 s et après)
export const ISL = 6.0;                    // rayon de l'île (18 côtés)

// Terrasse en bois devant le bassin : 8 lames 5.2 x .1 x .19, centres z = 2.85 + .2k, dessus à y = .1, x de -2.6 à 2.6.
export const DECK = { x0: -2.6, x1: 2.6, z0: 2.755, z1: 4.345, top: 0.1, n: 8, plankW: 0.19, pitch: 0.2, zFirst: 2.85 };
// Banc sur la terrasse : centre (-1.2, ·, 4.05), assise 1.4 x .08 x .42, dessus de l'assise à y = .56.
export const BENCH = { x: -1.2, z: 4.05, seatTop: 0.56, w: 1.4, d: 0.42 };
// Sauna tonneau : axe le long de z, centre (-1.6, 1.08, -3.2), rayon .95, longueur 2.2, porte côté +z (z = -2.1).
export const SAUNA = { x: -1.6, y: 1.08, z: -3.2, r: 0.95, len: 2.2, doorZ: -2.1 };
// Poêle en fonte (chauffe le bain) : (3.3, 0, 0.25).
export const STOVE = { x: 3.3, y: 0, z: 0.25 };
// Poteau de la guirlande : (3.4, 0, 3.6). Arbre mort : (-4.3, 0, -1.4).
export const POST = { x: 3.4, z: 3.6 };
export const TREE = { x: -4.3, z: -1.4 };
// Sapins (construits par scene2.js) : [x, z, taille]. Le premier est le « grand sapin » qui sera décoré.
// Chaque sapin : tronc puis 3 cônes ; cône i : rayon RAD[i]*s, hauteur HGT[i]*s, centre à y = CY[i]*s.
export const PINES = [[2.9, -3.7, 1.3], [4.5, -1.9, 1.0], [0.9, -4.8, 1.1], [-4.6, 2.0, 0.8]];
export const PINE_CONES = { RAD: [1.05, 0.82, 0.55], HGT: [1.3, 1.1, 0.95], CY: [0.9, 1.65, 2.35] };

// Positions successives du canard en plastique (piloté par scene2.js) :
export const DUCK = {
  float0: [0.4, 1.2],                      // flotte dans l'eau verte (x, z) jusqu'à 4.20 s
  corner: [2.35, 0.204, 2.85],             // 4.55 s -> 42.0 s : coin arrière droit de la terrasse
  bench: [-1.2, 0.664, 4.05],              // 42.5 s -> 51.2 s : sur le banc
  bath: [-0.3, 1.2],                       // 51.6 s -> fin : flotte dans le bain chaud
};

// ---------------------------------------------------------------- horaires partagés
// Racloir (peinture) : x du racloir, de -1.9 à +1.9 entre 11.70 et 14.60 s (la caméra S3 le suit).
export const X_SCRAPE = t => lerp(-1.9, 1.9, lin(11.7, 14.6, t));
export const Y_SCRAPE = t => -0.6 + 0.4 * Math.sin(2 * Math.PI * 1.4 * (t - 11.7));
// Ponceuse (terrasse) : x de -2.4 à +2.4 entre 39.75 et 42.30 s (la caméra S8 la suit).
export const X_SAND = t => lerp(-2.4, 2.4, lin(39.75, 42.3, t));
// Niveau de l'eau claire : de -1.10 à -0.08 entre 30.70 et 34.20 s.
export const waterLevel = t => lerp(POOL.floor, WATER_TOP, sm(30.7, 34.2, t));
// Nuit : 0 le jour, 1 en pleine nuit.
export const nightK = t => sm(52.6, 56, t);

// Secousses de caméra (coups « héros ») : [t, amplitude en m]. Appliquées par scene2.js.
export const SHAKES = [[0.30, 0.05], [5.15, 0.035], [37.5, 0.05], [43.55, 0.06]];

// ---------------------------------------------------------------- palette
export const COL = {
  ground0: 0x7a7046, ground1: 0x7f8a5a,
  green: 0x56602c, sludge: 0x3b3220, oldPaint: 0x8fb3b8, concrete: 0x9a978f, render: 0xe6e1d6,
  tileA: 0x2bb3c0, tileB: 0x1f9fb0, tileC: 0x49c6cf, flake: 0xf4fbff, ice: 0xbfeef5, border: 0x17607a,
  sand: [0xd9c7a3, 0xcdb892, 0xe2d2b0], woodGrey: 0x8a8578, honey: 0xc8945a, oiled: 0xb87a40,
  stave: [0xb98552, 0xa8743f, 0xc79461], copper: 0xc0703a, iron: 0x2a2a2c, rust: 0x8c4a2f, tarp: 0x3f78ad,
  duckGrime: 0xa89a52, duck: 0xf2c80f, water: 0x48c8d8, waterGlow: 0x1fb8d8, poolLight: 0x3fe0ff,
  amber: 0xffb860, bulb: 0xffbf66, fire: 0xff7a30, snow: 0xdfe8f2,
};

// ---------------------------------------------------------------- registre partagé
// Un module y dépose ce que d'autres doivent retrouver (dans build()), les autres le lisent dans update(t)
// ou dans link(), toujours avec une garde (if (SH.x) ...) pour rester testables seuls.
// Clés prévues : pines (groupes de sapins), tree (arbre mort), grassMat, duck (groupe), tileMat (m2),
// waterMat / waterSurface (m3), saunaGroup / saunaGlassMat / saunaDoorGlass (m4), fireLight (m4), steam (m4)…
export const SH = {};

// ---------------------------------------------------------------- aides
// Matériau d'une « peau » (couche fine plaquée sur une surface et révélée/effacée par plans de coupe).
export function skinMat(color, planes = [], o = {}) {
  return M(color, { clippingPlanes: planes, clipShadows: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, ...o });
}
// Plan de coupe le long d'un axe : keep = "below" garde ce qui est sous la valeur, "above" ce qui est au-dessus.
// Exemple : const p = cutPlane("x", "above"); p.constant chaque image via setCut(p, valeur).
export function cutPlane(axis, keep) {
  const n = new THREE.Vector3(axis === "x" ? 1 : 0, axis === "y" ? 1 : 0, axis === "z" ? 1 : 0);
  const p = new THREE.Plane(keep === "above" ? n : n.clone().negate(), 0); p.userData = { keep }; return p;
}
export function setCut(p, v) { p.constant = p.userData.keep === "above" ? -v : v; }
// Texture ronde et douce (vapeur, fumée, poussière, halo) : à utiliser avec SpriteMaterial ou MeshBasicMaterial.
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
// Budget total de PointLight pour tout l'épisode : 6 (m4 : 2, m5 : 4). Les petites lanternes = émissif + bloom.
export function pointLight(scene, color, x, y, z, dist = 5, decay = 2) {
  const l = new THREE.PointLight(color, 0, dist, decay); l.position.set(x, y, z); scene.add(l); return l;
}
export { C };
