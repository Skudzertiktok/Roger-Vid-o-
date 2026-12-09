// Épisode 6 « UN MOULIN ABANDONNÉ → MAISON D'HIVER » : le CONTRAT partagé par tous les modules.
// Coordonnées, couleurs, horaires communs, registre d'objets partagés et petites aides.
// Ce fichier appartient à l'intégrateur : les modules le LISENT, ils ne le modifient pas.
import { THREE, M, C, clamp, lin, lerp, sm, eInOut } from "../core.js";

export const DUR = 62.5;
export const DEG = Math.PI / 180;

// ---------------------------------------------------------------- île (construite par scene6.js)
// Île flottante de rayon 6.0, dessus (pelouse) à y = 0. Rochers du bord à r 5.55 → 5.85.
export const ISL = 6.0;
// Sapins (scene6.js, posés à y = 0) : [x, z, taille]. À l'arrière et sur les côtés (la caméra vient de +z).
export const PINES = [[-3.6, -4.1, 0.72], [-1.4, -5.2, 0.6], [1.7, -5.0, 0.56], [3.9, -3.2, 0.6], [-4.7, -1.4, 0.55], [-4.8, 2.0, 0.42], [4.9, 0.9, 0.42]];
export const PINE_CONES = { RAD: [1.05, 0.82, 0.55], HGT: [1.3, 1.1, 0.95], CY: [0.9, 1.65, 2.35] };

// ---------------------------------------------------------------- le moulin (unités = mètres)
// Moulin-tour : tour tronconique en pierre (scene6.js), chapeau conique en bois (m2), arbre moteur et 4 ailes (m3).
// Angle θ mesuré autour de l'axe de la tour depuis +z vers +x : x = MILL.x + r·sin θ, z = MILL.z + r·cos θ.
// θ = 0 regarde +z (vers la caméra) : c'est la face avant (porte, ailes).
export const MILL = {
  x: 0, z: -1.6,
  r0: 1.55, r1: 1.2, h: 4.4, seg: 16,          // tour : rayon au sol r0, au sommet r1, sommet à y = h, 16 facettes
  capR: 1.38, capY0: 4.4, capY1: 6.05,         // chapeau conique (m2) : rayon à la base (débord de .18), base, pointe
  finialY: 6.3,                                // boule d'épi (m2), centre
};
export const mx = (r, th) => MILL.x + r * Math.sin(th);
export const mz = (r, th) => MILL.z + r * Math.cos(th);
// Rayon de la tour à la hauteur y (pierre nue ; l'enduit de m2 ajoute .03).
export const towerR = y => MILL.r0 + (MILL.r1 - MILL.r0) * clamp(y / MILL.h, 0, 1);
// Point de la surface de la tour (θ en radians), décalé de off vers l'extérieur.
export function towerPoint(th, y, off = 0) { const r = towerR(y) + off; return new THREE.Vector3(mx(r, th), y, mz(r, th)); }
// Normale sortante de la tour à l'angle θ (tient compte du fruit de la tour).
export function towerNormal(th) { const k = (MILL.r0 - MILL.r1) / MILL.h; return new THREE.Vector3(Math.sin(th), k, Math.cos(th)).normalize(); }
// Chapeau : point à l'angle θ et à la fraction s (0 = égout, 1 = pointe), décalé de off le long de la normale.
const _capL = Math.hypot(MILL.capR, MILL.capY1 - MILL.capY0);
export function capNormal(th) { const h = MILL.capY1 - MILL.capY0; return new THREE.Vector3(Math.sin(th) * h / _capL, MILL.capR / _capL, Math.cos(th) * h / _capL); }
export function capPoint(th, s, off = 0) {
  const r = MILL.capR * (1 - s), p = new THREE.Vector3(mx(r, th), lerp(MILL.capY0, MILL.capY1, s), mz(r, th));
  return off ? p.addScaledVector(capNormal(th), off) : p;
}
export const CAP_SLOPE = _capL;                // 2.18 : longueur du rampant du chapeau

// Porte (face θ = 0) : arc en plein cintre, seuil à y 0, sommet de l'arc à DOOR.h. Ouverture sombre peinte par scene6.js.
export const DOOR = { th: 0, w: 0.82, h: 1.62 };
// Fenêtres (centres) : θ en degrés, y. Ouvertures sombres peintes par scene6.js ; cadres, vitres et volets par m2.
// L'ordre est celui de l'allumage la nuit (m5) : du bas vers le haut.
export const WINDOWS = [{ th: 40, y: 1.2 }, { th: -36, y: 2.2 }, { th: 0, y: 3.15 }, { th: 64, y: 3.55 }];
export const WIN = { w: 0.46, h: 0.62 };

// ---------------------------------------------------------------- arbre moteur et ailes (m3)
// L'arbre sort du chapeau à l'avant (z = MILL.z + 1.0 à y = HUB.y) et porte le moyeu dont le centre est HUB.
// Les ailes tournent dans le plan vertical z = HUB.z, face à la caméra.
export const HUB = { x: 0, y: 4.85, z: MILL.z + 1.75 };
// 4 ailes : de r0 à r1 depuis HUB ; treillis de largeur w, 13 barreaux ; vergue (poutre principale) de section .09.
export const SAIL = { n: 4, r0: 0.5, r1: 3.05, w: 0.62, bars: 13, stock: 0.09 };
// Repère : SH.sailRoot est un groupe placé en HUB ; son rotation.z vaut sailAngle(t) (m3 l'écrit à chaque image).
// SH.sailArms[k] (k = 0..3) sont ses enfants. Dans le repère d'une aile : +y va du moyeu vers le bout (r de 0 à SAIL.r1),
// +x pointe vers le côté du treillis (côté « suiveur »), +z vers l'avant (la caméra). Vergue en x = 0, treillis de x = 0 à x = SAIL.w.
// L'aile k est orientée par rotation.z = sailDir(k) - 90° (aile 0 vers le haut, puis 1 à droite, 2 en bas, 3 à gauche, avant rotation du groupe).
export const sailDir = k => (90 - 90 * k) * DEG;
// Arrivée des 4 ailes (m3) : chacune arrive EN HAUT, puis la croix tourne de +90° pour présenter la suivante.
const LAND = [23.6, 24.3, 25.0, 25.7];
const OMEGA = 40 * DEG;                        // régime de croisière : 40°/s (un tour en 9 s), sens trigonométrique vu de face
const REST = 315 * DEG;                        // repos en croix de Saint-André (X) après le montage
// Angle (radians) de SH.sailRoot à l'instant t. Pure fonction de t.
export function sailAngle(t) {
  let a = 0;
  for (let k = 0; k < 3; k++) a += 90 * DEG * eInOut(clamp((t - LAND[k] - .12) / .3, 0, 1));
  a += 45 * DEG * eInOut(clamp((t - 25.85) / .4, 0, 1));
  if (t <= T.brake) return a;
  const d = T.spin1 - T.brake;
  if (t < T.spin1) { const u = (t - T.brake) / d; return REST + OMEGA * d * (u * u * u - u * u * u * u / 2); }
  return REST + OMEGA * d / 2 + OMEGA * (t - T.spin1);
}
// Vitesse angulaire (rad/s), pour le son et les traînées.
export function sailSpeed(t) {
  if (t <= T.brake) return 0;
  if (t < T.spin1) { const u = (t - T.brake) / (T.spin1 - T.brake); return OMEGA * u * u * (3 - 2 * u); }
  return OMEGA;
}

// ---------------------------------------------------------------- jardin (m4) et repères
export const HOOK_HIT = { x: 1.35, y: 0, z: 1.05 };   // la vieille aile cassée s'écrase ici (0.95)
export const SKIP = { x: -3.3, z: 1.2, ry: 0.4 };      // benne (m1) à gauche ; partie à 10.6
// Allée (m4) : dalles de pierre de la porte (z ≈ .3) vers l'avant de l'île (z ≈ 5.0), le long de x = 0.
export const PATH = { x: 0, z0: 0.3, z1: 5.0, n: 9 };
// Clôture basse en bois (m4) : arc de cercle centré sur la tour, rayon r, de θ = -55° à +55°, portail ouvert pour |θ| < 7°.
export const FENCE = { r: 4.9, th0: -55, th1: 55, gate: 7, h: 0.6 };
// La vieille meule : au départ (m4, présente dès 0) debout sur la tranche, appuyée contre la tour à gauche de la porte.
// Elle roule jusqu'à TABLE et se couche sur une souche : elle devient la table.
export const STONE0 = { x: -1.3, z: -0.05, ry: -0.7 };
export const STONE = { r: 0.55, th: 0.18 };
export const TABLE = { x: 2.15, z: 1.75, y: 0.63 };   // dessus de la meule-table
export const BENCH = { x: 2.2, z: 0.62, ry: 0 };   // banc (m4) derrière la table vu de la caméra, long de 1.3 selon x, assise tournée vers +z
export const LANTERN = { x: 0.72, z: 0.32, y: 1.35 };  // lanterne sur un poteau, à droite de la porte
export const WOOD = { x: -2.35, z: -0.6 };             // tas de bûches contre la tour, à gauche

// ---------------------------------------------------------------- horaires partagés (pour la caméra et les modules)
// Ces moments sont FIXES : la caméra (SHOTS de scene6.js), la voix off et le son en dépendent.
export const T = {
  crack: 0.35, crash: 0.95,                   // m1 : la vieille aile cassée craque, se décroche et s'écrase au sol (accroche)
  cap0: 1.4, cap1: 3.4,                       // m1 : vieux bardeaux pourris et moignon d'arbre déposés (il reste la charpente du chapeau, m2)
  ivy0: 3.5, ivy1: 6.0,                       // m1 : le lierre arraché en longues lanières
  junk0: 6.0, junk1: 7.5,                     // m1 : débris, planches de la porte condamnée, vieille roue → benne
  wash0: 7.6, wash1: 10.4, skip: 10.6,        // m1 : haute pression sur la tour en bandes ; la benne part
  render0: 11.0, render1: 13.6,               // m2 : enduit à la chaux, lissé à la taloche en bandes
  shingle0: 13.6, shingle1: 17.2, finial: 17.25, // m2 : bardeaux du chapeau rang par rang ; boule d'épi
  door0: 17.4, door1: 18.8,                   // m2 : porte en chêne
  win0: 18.8, win1: 19.7,                     // m2 : fenêtres (cadres et vitres)
  shut0: 19.7, shut1: 21.4,                   // m2 : volets
  shaft0: 21.6, shaft1: 23.0,                 // m3 : arbre moteur et moyeu
  arms: LAND,                                 // m3 : les 4 ailes arrivent en haut et se fixent ; la croix tourne de 90° après chacune
  bars0: 26.3, bars1: 29.0,                   // m3 : barreaux du treillis
  cloth0: 29.0, cloth1: 31.6,                 // m3 : toiles déroulées sur les treillis
  brake: 32.2, spin1: 34.2,                   // m3 : frein desserré, les ailes démarrent (HÉROS) ; régime de croisière à 34.2
  path0: 35.0, path1: 36.4,                   // m4 : allée en dalles
  fence0: 36.4, fence1: 37.8,                 // m4 : clôture
  stone0: 37.9, stoneFlat: 39.3, table1: 40.5, // m4 : la meule roule, se couche sur sa souche (39.3) ; banc
  bulbs0: 40.6, bulbs1: 43.0,                 // m4 : guirlandes (éteintes) posées sur les ailes qui tournent, et sur la clôture
  wreath: 43.5, lantern: 44.7, mugs: 46.2,    // m4 : couronne sur la porte, lanterne, deux tasses fumantes sur la table
  snow0: 45.0, lightsOn: 50.6, sailsOn: 53.2, // m5 : neige ; fenêtres et lanterne ; ailes illuminées
  gust: 57.4,                                 // m5 : rafale : la neige s'envole des ailes en poudre scintillante
};

// Nuit : 0 le jour, 1 en pleine nuit. Heure dorée 45 → 47, rose 47 → 48.8, heure bleue → nuit 48.8 → 51.
export const nightK = t => sm(48.8, 51, t);
// Neige au sol : 0 → 1 entre 45.5 et 49 (scene6.js blanchit la pelouse).
export const snowK = t => sm(45.5, 49, t);

// Secousses de caméra (coups « héros ») : [t, amplitude en m]. Appliquées par scene6.js.
export const SHAKES = [[0.95, 0.04], [32.2, 0.012]];   // aile cassée qui s'écrase ; frein desserré

// ---------------------------------------------------------------- palette
export const COL = {
  autumn: 0x8a8452, lawn: 0x6d9447, soil: 0x5b4636, rock: 0x6e6a64, pebble: 0x8f8a82, rimRock: 0x77726b,
  stone: 0xcdbfa6, stoneDirty: 0x6c6a5d, joint: 0x4a453d, moss: 0x5d6b3a, ivy: 0x3f5f2c, ivyDark: 0x2f4722,
  render: 0xf1ebdf, recess: 0x1d1a17,
  shingleOld: 0x5a574f, shingle: 0x7d5a3c, shingle2: 0x6a4b31, rafter: 0x7a5a3e,
  wood: 0xa8743f, darkWood: 0x6a4a32, oak: 0x8a5a34, iron: 0x2b2b2b, glass: 0x9fc3d6, shutter: 0x4f7a8c,
  canvas: 0xefe5d0, canvasOld: 0x9d9078, millstone: 0x9a948a,
  red: 0xc23b2f, green: 0x2f6a40, pine: 0x2f5e3a, tool: 0xd9a52b, skip: 0x3d6b8a, rubber: 0x2b2b2b,
  snow: 0xe6ecf1, amber: 0xffa860, bulb: 0xffbf66, warm: 0xffd59a,
};

// ---------------------------------------------------------------- registre partagé
// Un module y dépose ce que d'autres doivent retrouver (dans build()) ; les autres le lisent dans link() ou update(t),
// toujours avec une garde (if (SH.x) ...) pour rester testables seuls. Voir ep6/BRIEF.md pour la liste des clés.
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
export { C, clamp, lin, lerp, sm, eInOut };
