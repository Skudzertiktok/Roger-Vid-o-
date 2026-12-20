// Épisode 14 « UN VIEUX HANGAR À BATEAUX → MAISON DU LAC » (copie de l’épisode 13 ; bardage bleu lac, panneau HANGAR, enseigne LE LAC, étang + ponton + barque) : le CONTRAT partagé par tous les modules (repris de l'épisode 10).
// Coordonnées, couleurs, horaires communs, registre d'objets partagés et petites aides.
import { THREE, M, C, clamp, lin, lerp, sm, eInOut, eOut } from "../core.js";

export const DUR = 62.5;
export const DEG = Math.PI / 180;

// ---------------------------------------------------------------- île (scene7.js)
export const ISL = 6.0;
export const PINES = [[-3.7, -4.2, 0.72], [-1.2, -5.3, 0.62], [1.9, -5.0, 0.58], [4.5, -3.7, 0.6], [-4.9, -1.6, 0.55], [4.9, 0.6, 0.45], [-5.0, 1.7, 0.42]];

// ---------------------------------------------------------------- la grange (unités = mètres)
// Pignon face à la caméra (+z). Murs de x = -W/2 à +W/2, de z = Z0 (arrière) à Z1 (pignon avant).
// Toit à deux pans : faîtage parallèle à z, égouts à y = HW sur les murs latéraux, faîtage à y = RIDGE.
export const B = { x: 0, z: -1.3, w: 3.6, d: 3.4, hw: 2.5, ridge: 4.25, plinth: 0.15 };
export const X0 = -B.w / 2, X1 = B.w / 2, Z0 = B.z - B.d / 2, Z1 = B.z + B.d / 2;   // -1.8, 1.8, -3.0, 0.4
export const OV = 0.3;                                      // débord du toit (côtés et pignons)
export const SLOPE = Math.atan2(B.ridge - B.hw, B.w / 2);  // pente du toit (rad)
export const RAFTER = Math.hypot(B.ridge - B.hw, B.w / 2); // longueur du rampant (égout -> faîtage), sans débord
// Hauteur du pignon (mur avant ou arrière) à l'abscisse x.
export const gableY = x => B.hw + (B.ridge - B.hw) * clamp(1 - Math.abs(x - B.x) / (B.w / 2), 0, 1);
// Ouverture du pignon avant (l'ancienne porte, puis la baie vitrée) : x de -OPEN.w/2 à +OPEN.w/2, y de plinth à OPEN.h.
export const OPEN = { w: 1.8, h: 2.15 };
// Rail de la porte coulissante (m3) au-dessus de l'ouverture, et les deux vantaux (fermés : bord à bord au centre).
export const RAIL = { y: 2.32, x0: -1.85, x1: 1.85, z: Z1 + 0.12 };
export const LEAF = { w: 0.92, h: 2.12 };                   // chaque vantail ; ouvert : centre en ±(OPEN.w/2 + LEAF.w/2 - .03)
// Œil-de-bœuf dans le pignon avant.
export const OCULUS = { y: 3.3, r: 0.28 };

// ---------------------------------------------------------------- abords
// ---------------------------------------------------------------- scierie : abri à droite du bâtiment (CAN), troncs sur chevalets (PUMPS), vieux panneau SCIERIE (OLDSIGN)
// Auvent (vieux : effondré, m1 → benne ; neuf : m6, monté 11 → 13.75), pompes sous le vieil auvent, vieux panneau (accroche).
export const CAN = { x0: 1.98, x1: 3.95, z0: -2.7, z1: 0.75, h: 2.25 };
export const PUMPS = [[2.75, -0.35], [3.35, -1.65]];
export const OLDSIGN = { x: -0.5, z: 1.25 };
export const SKIP = { x: -3.45, z: 1.7, ry: 0.35 };      // benne (m1), part à T.skip
export const DECK = { x0: -2.3, x1: 2.3, z0: Z1 + 0.02, z1: Z1 + 2.0, y: 0.2 };   // terrasse (m4), dessus à y
export const BENCH = { x: 1.25, z: Z1 + 1.0 };           // banc (m4) sur la terrasse, à droite, dos à la grange
export const BARREL = { x: 0.35, z: Z1 + 1.15 };         // tonneau-table (m4) : les deux tasses
export const TUB = { x: -1.2, z: Z1 + 1.12, r: 0.6, h: 0.72 };   // bain chaud en bois (m4), sur la terrasse à gauche
// étang devant le hangar (m7_lac) : centre, rayons ; ponton (abscisse) ; barque (position)
export const POND = { x: -2.2, z: 3.65, rx: 1.75, rz: 1.0, dockX: -1.45, boatX: -2.75, boatZ: 3.75 };
export const LOGS = { x: -2.45, z: -0.9 };               // tas de bûches contre le mur gauche (m4)
export const LANTERN = { x: 1.05, y: 1.75, z: Z1 + 0.1 };// lanterne accrochée à droite de la baie (m4)
export const STOVE = { x: 0.55, z: -2.4 };               // poêle à l'intérieur, cheminée qui sort du pan droit
export const PIPE = { x: 0.55, z: -2.4 };                // conduit : même x, z que le poêle

// ---------------------------------------------------------------- horaires partagés
export const T = {
  creak: 0.3, crash: 0.95,                     // m1 : la vieille porte de grange se décroche et s'écrase (accroche)
  roof0: 1.4, roof1: 3.6,                      // m1 : tôles rouillées arrachées → benne
  junk0: 3.6, junk1: 6.0,                      // m1 : foin pourri, ronces, bidons, charrette → benne
  planks0: 6.0, planks1: 9.0,                  // m1 : vieilles planches du bardage → benne
  wash0: 9.0, wash1: 10.4, skip: 10.6,         // m1 : haute pression sur la charpente et le socle ; la benne part
  frame0: 11.0, frame1: 14.0,                  // m2 : charpente redressée, poutres neuves
  clad0: 14.2, clad1: 17.4,                    // m2 : bardage rouge planche par planche
  roofN0: 17.6, roofN1: 21.2,                  // m2 : toit neuf en tôle anthracite, faîtière, rives blanches
  rail: 21.8, trim: 22.6,                      // m3 : rail et encadrement blanc de la baie
  bay0: 24.4, bayIn: 27.0, glint: 27.6,        // m3 : la baie vitrée géante descend et se pose (HÉROS 1)
  leafL: 28.6, leafR: 29.6,                    // m3 : les deux vantaux s'accrochent au rail (fermés)
  slide0: 32.4, slide1: 34.0,                  // m3 : la porte coulissante s'ouvre (HÉROS 2)
  deck0: 35.0, deck1: 37.0,                    // m4 : terrasse
  stove: 37.3, pipe: 37.9, smoke: 38.6,        // m4 : poêle, conduit, fumée
  logs0: 38.6, logs1: 40.0,                    // m4 : tas de bûches
  tub0: 36.1, fill0: 37.0, fill1: 39.2, bubbles: 39.4,   // m4 : le bain en bois se pose, se remplit, bouillonne
  bench: 40.3, barrel: 40.9, bulbs0: 41.3, bulbs1: 43.0,   // m4 : banc, tonneau, guirlande (éteinte)
  wreath: 43.4, lantern: 44.7, mugs: 46.2,     // m4 : couronne, lanterne, deux tasses
  snow0: 45.0, lightsOn: 50.2, glow: 53.4,     // m5 : neige ; on allume ; la grange s'illumine
};

// Inclinaison de la vieille grange (cisaillement) : penchée jusqu'à 12.9, redressée « d'aplomb » à 13.8 (léger rebond).
export const leanK = t => { const k = clamp((t - 12.9) / .9); const b = 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2; return 0.075 * (1 - b); };
export const nightK = t => sm(48.8, 51, t);
export const snowK = t => 0;   // été : pas de neige
export const SHAKES = [[0.95, 0.045], [27.0, 0.012], [34.0, 0.01]];

// ---------------------------------------------------------------- palette
export const COL = {
  autumn: 0x8a8452, lawn: 0x6d9447, soil: 0x5b4636, rock: 0x6e6a64, pebble: 0x8f8a82, rimRock: 0x77726b,
  oldWood: 0x7a7468, oldWood2: 0x5f5a52, oldDark: 0x4a443c, rust: 0x8a4a2a, rust2: 0x6b3a22, rust3: 0x9c5a32,
  hay: 0x8a7a45, hayRot: 0x6a6040, bramble: 0x3c3a26, stone: 0xb9ae9a, stoneDirty: 0x5f5b50,
  falun: 0x5f8aa8, falun2: 0x4f7896, trim: 0xf2ece0, beam: 0xc08a52, beam2: 0xa9773f, honey: 0xc8934f, honey2: 0xb07d42,
  roof: 0x3a4047, roof2: 0x30353b, iron: 0x26272a, glass: 0x9fc3d6, frameDark: 0x2c2f33,
  interior: 0xd9b27c, floor: 0x9a6a3e, rug: 0xa8433a,
  red: 0xc23b2f, green: 0x2f6a40, pine: 0x2f5e3a, tool: 0xd9a52b, skip: 0x3d6b8a, rubber: 0x2b2b2b,
  snow: 0xe6ecf1, amber: 0xffa860, bulb: 0xffbf66, warm: 0xffd59a,
};

export const SH = {};

// ---------------------------------------------------------------- aides
let _soft = null;
export function softTex() {
  if (_soft) return _soft;
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d");
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(.45, "rgba(255,255,255,.55)"); r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  _soft = new THREE.CanvasTexture(c); _soft.colorSpace = THREE.SRGBColorSpace; return _soft;
}
export function pointLight(scene, color, x, y, z, dist = 5, decay = 2) {
  const l = new THREE.PointLight(color, 0, dist, decay); l.position.set(x, y, z); scene.add(l); return l;
}
// Trajectoire en cloche de a vers b (Vector3) entre t0 et t1, hauteur h : position pour l'instant t (pure).
export function arc(out, a, b, t0, t1, h, t) {
  const k = eInOut(clamp((t - t0) / (t1 - t0)));
  out.set(lerp(a.x, b.x, k), lerp(a.y, b.y, k) + h * 4 * k * (1 - k), lerp(a.z, b.z, k));
  return k;
}
export { C, clamp, lin, lerp, sm, eInOut, eOut };
