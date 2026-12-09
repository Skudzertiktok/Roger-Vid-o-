// Épisode 5 « UN KIOSQUE ABANDONNÉ → PATINOIRE DE NOËL » : le CONTRAT partagé par tous les modules.
// Coordonnées, couleurs, horaires communs, registre d'objets partagés et petites aides.
// Ce fichier appartient à l'intégrateur : les modules le LISENT, ils ne le modifient pas.
import { THREE, M, C, clamp, lin, lerp, sm, eInOut } from "../core.js";

export const DUR = 62.5;
export const DEG = Math.PI / 180;

// ---------------------------------------------------------------- île (construite par scene5.js)
// Île flottante de rayon 6.0, dessus (pelouse) à y = 0. Rochers du bord à r 5.55 → 5.85.
export const ISL = 6.0;
// Sapins (scene5.js, posés à y = 0) : [x, z, taille]. Tous à l'arrière et sur les côtés (la caméra vient de +z).
export const PINES = [[-3.7, -3.9, 0.72], [-1.3, -5.25, 0.6], [1.5, -5.1, 0.56], [4.1, -1.6, 0.5], [-4.5, -0.9, 0.55], [-4.6, 2.5, 0.42], [4.7, 2.2, 0.4]];
export const PINE_CONES = { RAD: [1.05, 0.82, 0.55], HGT: [1.3, 1.1, 0.95], CY: [0.9, 1.65, 2.35] };

// ---------------------------------------------------------------- le kiosque à musique (unités = mètres)
// Octogone de centre K. Angle θ mesuré autour de K depuis +z vers +x : x = K.x + r·sin θ, z = K.z + r·cos θ.
// Les FACES de l'octogone sont centrées sur θ = 45°·k (k = 0..7) ; la face k = 0 regarde +z (l'avant, vers la patinoire) : c'est l'ENTRÉE (marches).
// Les SOMMETS (et les 8 colonnes) sont à θ = 22.5° + 45°·k.
// Socle en pierre (scene5.js) : prisme octogonal, rayon aux sommets 2.0, de y 0 à 0.55 (dessus = plancher d'origine en ciment fissuré).
// 3 marches devant la face 0 (scene5.js). m4 pose un plancher en bois sur le socle (y .55 → .6).
export const K = { x: 0, z: -2.4 };
export const KIOSK = {
  plinthR: 2.0, deck: 0.55, floor: 0.6,            // socle et plancher bois (m4)
  colR: 1.72, col0: 0.6, col1: 2.85, colW: 0.065,   // 8 colonnes en fonte (m2) : rayon de pose, bas, haut (chapiteau compris), rayon du fût
  railY0: 0.62, railY1: 1.32,                      // garde-corps entre colonnes (m2) ; ouverture à l'avant entre les colonnes 7 et 0
  beamY: 2.85, beamTop: 2.97,                      // ceinture (sablière) sur les colonnes (m2)
  eaveR: 2.18, eaveY: 2.97, apexY: 4.45,           // toit : pyramide octogonale (sommets à θ 22.5 + 45k), égout r 2.18 à y 2.97, sommet y 4.45
  finialY: 4.72, vaneY: 5.25,                      // épi et girouette
};
export const kx = (r, th) => K.x + r * Math.sin(th);
export const kz = (r, th) => K.z + r * Math.cos(th);
export const COLS = Array.from({ length: 8 }, (_, i) => { const th = (22.5 + 45 * i) * DEG; return { i, th, x: kx(KIOSK.colR, th), z: kz(KIOSK.colR, th) }; });
// Garde-corps : 7 travées entre colonnes consécutives [i, i+1], sauf l'entrée (entre la colonne 7 à -22.5° et la colonne 0 à +22.5°).
export const RAIL_BAYS = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7]];
export const STEPS = { w: 1.25, n: 3, rise: 0.1375, run: 0.24 };   // marche k (0 = la plus basse) : dessus à y = rise·(k+1), de z = K.z + 1.848 jusqu'à + run·(3-k)
// Toit : facette k (k = 0..7) entre les sommets d'égout θ = 22.5 + 45(k-1) et 22.5 + 45k, centrée sur θ = 45k ; sommet commun (K.x, apexY, K.z).
// Point du toit : roofPoint(k, s, u) avec s ∈ [0,1] de l'égout (0) au sommet (1) et u ∈ [-1,1] en travers de la facette.
const _apo = Math.cos(22.5 * DEG), _half = Math.sin(22.5 * DEG);
export function roofPoint(k, s, u) {
  const th = 45 * k * DEG, a = KIOSK.eaveR * _apo * (1 - s), w = KIOSK.eaveR * _half * (1 - s) * u;
  return new THREE.Vector3(K.x + a * Math.sin(th) + w * Math.cos(th), lerp(KIOSK.eaveY, KIOSK.apexY, s), K.z + a * Math.cos(th) - w * Math.sin(th));
}
// Normale sortante de la facette k (unitaire).
export function roofNormal(k) {
  const th = 45 * k * DEG, a = KIOSK.eaveR * _apo, h = KIOSK.apexY - KIOSK.eaveY, L = Math.hypot(a, h);
  return new THREE.Vector3(Math.sin(th) * h / L, a / L, Math.cos(th) * h / L);
}
export const ROOF_SLOPE = Math.hypot(KIOSK.eaveR * _apo, KIOSK.apexY - KIOSK.eaveY);   // 2.50 : longueur d'une facette au milieu

// ---------------------------------------------------------------- le bassin → la patinoire (devant le kiosque)
// Rectangle à coins arrondis de centre (0, RINK.z), demi-côtés hx (x) et hz (z), rayon de coin rc.
// Margelle en pierre (scene5.js) : largeur .24 autour du bord, de y 0 à .3. Fond du bassin y .02 (boue sèche, m1 ; propre ensuite).
// Eau puis glace (m3) : dessus à y RINK.ice = .24.
export const RINK = { x: 0, z: 2.55, hx: 1.8, hz: 2.2, rc: 0.9, curbW: 0.24, curbH: 0.3, floor: 0.02, ice: 0.24 };
// Contour du bassin (intérieur de la margelle) : n points dans l'ordre trigonométrique vu de dessus, décalés de off (positif = vers l'extérieur).
export function rinkOutline(n = 64, off = 0) {
  const pts = [], { hx, hz, rc } = RINK, ax = hx - rc, az = hz - rc, r = rc + off;
  const per = n / 4;
  const corners = [[ax, az, 0], [-ax, az, 90], [-ax, -az, 180], [ax, -az, 270]];
  for (const [cx, cz, a0] of corners) for (let i = 0; i < per; i++) { const a = (a0 + 90 * i / per) * DEG; pts.push(new THREE.Vector2(RINK.x + cx + r * Math.cos(a), RINK.z + cz + r * Math.sin(a))); }
  return pts;   // Vector2(x, z)
}
// Vrai si (x, z) est dans le bassin (intérieur de la margelle), avec une marge m.
export function inRink(x, z, m = 0) {
  const { hx, hz, rc } = RINK, dx = Math.max(0, Math.abs(x - RINK.x) - (hx - rc)), dz = Math.max(0, Math.abs(z - RINK.z) - (hz - rc));
  return Math.hypot(dx, dz) <= rc - m && Math.abs(x - RINK.x) <= hx - m && Math.abs(z - RINK.z) <= hz - m;
}
// Piste de la surfaceuse (m3) et des patins (m5) : ovale dans le bassin, paramètre u ∈ [0, 1) (sens trigonométrique vu de dessus).
export function rinkLoop(u, inset = 0.55) {
  const a = u * Math.PI * 2, rx = RINK.hx - inset, rz = RINK.hz - inset;
  return new THREE.Vector3(RINK.x + rx * Math.cos(a), RINK.ice, RINK.z + rz * Math.sin(a));
}

// ---------------------------------------------------------------- repères
export const HOOK_HIT = { x: 0.75, y: 0.02, z: 1.05 };   // la vieille girouette tombe du toit et frappe le fond du bassin (0.95)
export const TREE = { x: 2.95, z: -3.2, h: 3.3 };          // grand sapin de Noël (m4) à droite du kiosque
export const LAMPS = [[-2.55, 0.75], [2.55, 0.75], [-2.55, 4.15], [2.55, 4.15]];   // 4 réverbères (m4) aux coins de la patinoire ; lanterne à y ≈ 2.3
export const LAMP_Y = 2.3;
export const BENCH = { x: -3.3, z: 2.4, ry: Math.PI / 2 };  // banc (m4) face à la patinoire (regarde +x)
export const SIGN = { x: 2.6, z: 5.0 };                     // panneau en bois « PATINOIRE » (m4), au bord avant droit
export const SKIP = { x: -3.4, z: -0.4, ry: 0.3 };          // benne (m1) à gauche ; partie à 10.6

// ---------------------------------------------------------------- horaires partagés (pour la caméra et les modules)
// Ces moments sont FIXES : la caméra (SHOTS de scene5.js), la voix off et le son en dépendent.
export const T = {
  vane: 0.35, vaneHit: 0.95,                  // m1 : la vieille girouette bascule, glisse sur le toit, frappe le fond du bassin (accroche)
  roof0: 1.4, roof1: 3.4,                     // m1 : dépose de la vieille couverture (ardoises qui glissent en cascade)
  mud0: 3.5, mud1: 6.0,                       // m1 : boue et feuilles du bassin à la pelle, dans la brouette
  junk0: 6.0, junk1: 7.5,                     // m1 : vélo rouillé, pneus, canettes, vieux banc → benne
  wash0: 7.6, wash1: 10.4, skip: 10.6,        // m1 : nettoyeur haute pression en bandes (socle, marches, margelle) ; la benne part
  blast0: 11.0, blast1: 13.6,                 // m2 : sablage des colonnes et du garde-corps (rouille → métal nu)
  tiles0: 13.6, tiles1: 17.4,                 // m2 : écailles d'ardoise posées rang par rang (de l'égout au sommet, en spirale)
  pour0: 17.4, pour1: 19.6,                   // m2 : peinture vert bouteille versée en haut de chaque colonne, qui coule et la recouvre
  gold0: 19.6, gold1: 21.6,                   // m2 : feuille d'or sur les chapiteaux et les volutes
  vane0: 21.6, vane1: 22.8,                   // m2 : épi doré et girouette neuve (une patineuse) posés au sommet ; la girouette tourne
  liner0: 23.0, liner1: 24.2,                 // m3 : bâche blanche déroulée dans le bassin
  fill0: 24.2, fill1: 27.4,                   // m3 : l'eau monte (tuyau)
  freeze0: 27.4, freeze1: 30.0,               // m3 : le gel gagne depuis les bords (fougères de givre)
  resurf0: 30.0, resurf1: 34.2,               // m3 : surfaceuse (coup HÉROS) : glace miroir derrière elle
  shine: 34.6,                                // m3 : éclat sur toute la glace
  deck0: 35.0, deck1: 36.6,                   // m4 : plancher en bois du kiosque
  tree0: 36.6, tree1: 38.6,                   // m4 : sapin, boules, étoile
  lamps0: 38.6, lamps1: 40.6,                 // m4 : 4 réverbères
  lights0: 40.6, lights1: 43.0,               // m4 : guirlandes (éteintes) : festons kiosque → réverbères, tour de l'égout, spirales sur les colonnes
  props0: 43.0, props1: 45.0,                 // m4 : banc, plaid, patins, thermos et tasses, couronne, panneau « PATINOIRE »
  snow0: 45.0, lightsOn: 50.4,                // m5 : neige ; allumage
  skate0: 52.0, spin: 57.4, skate1: 58.2,     // m5 : les patins glissent seuls, gravent la glace, pirouette finale (gerbe de glace)
};

// Nuit : 0 le jour, 1 en pleine nuit. Heure dorée 45 → 47, rose 47 → 48.8, heure bleue → nuit 48.8 → 51.
export const nightK = t => sm(48.8, 51, t);
// Neige au sol : 0 → 1 entre 45.5 et 49 (scene5.js blanchit la pelouse).
export const snowK = t => sm(45.5, 49, t);

// Secousses de caméra (coups « héros ») : [t, amplitude en m]. Appliquées par scene5.js.
export const SHAKES = [[0.95, 0.035]];

// ---------------------------------------------------------------- palette
export const COL = {
  autumn: 0x8a8452, lawn: 0x6d9447, soil: 0x5b4636, rock: 0x6e6a64, pebble: 0x8f8a82, rimRock: 0x77726b,
  stone: 0xa39b8c, stoneDirty: 0x6f685c, cement: 0x8f8a80, curb: 0xb3ab9c, mud: 0x5a4632, liner: 0xeef1f2,
  rust: 0x7a4a2e, oldGreen: 0x4f6b55, bare: 0xa6a6a2, bottle: 0x1f4a3a, gold: 0xe0b44a,
  slateOld: 0x5b6064, moss: 0x5d6b3a, slate: 0x46515e, slate2: 0x3d4753, zinc: 0x9aa3a8,
  water: 0x3f8fb0, ice: 0xcfe9f3, iceDeep: 0x9fd0e6, frost: 0xf4f9fc,
  wood: 0xa8743f, darkWood: 0x6a4a32, red: 0xc23b2f, green: 0x2f6a40, pine: 0x2f5e3a,
  machine: 0xd9473a, machineWhite: 0xf1ede4, rubber: 0x2b2b2b, tool: 0xd9a52b, skip: 0x3d6b8a,
  snow: 0xe6ecf1, amber: 0xffa860, bulb: 0xffbf66, warm: 0xffd59a,
};

// ---------------------------------------------------------------- registre partagé
// Un module y dépose ce que d'autres doivent retrouver (dans build()) ; les autres le lisent dans link() ou update(t),
// toujours avec une garde (if (SH.x) ...) pour rester testables seuls. Voir ep5/BRIEF.md pour la liste des clés.
export const SH = {};

// ---------------------------------------------------------------- aides
// Texture ronde et douce (vapeur, fumée, poussière, halo, embruns).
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
// Budget total : 4, toutes pour m5. Les petites lampes = émissif + bloom.
export function pointLight(scene, color, x, y, z, dist = 5, decay = 2) {
  const l = new THREE.PointLight(color, 0, dist, decay); l.position.set(x, y, z); scene.add(l); return l;
}
// Géométrie plane du bassin (forme du contour, à plat, normale +y), décalée de off ; à poser à la hauteur voulue.
export function rinkShapeGeo(off = 0, n = 64) {
  const sh = new THREE.Shape(rinkOutline(n, off).map(p => new THREE.Vector2(p.x, -p.y)));
  const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); return g;   // (x, -z) puis rotation : retrouve (x, z)
}
export { C, clamp, lin, lerp, sm, eInOut };
