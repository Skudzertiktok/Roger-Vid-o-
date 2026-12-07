// Épisode 4 « UNE SERRE ABANDONNÉE → JARDIN D'HIVER » : le CONTRAT partagé par tous les modules.
// Coordonnées, couleurs, horaires communs, registre d'objets partagés et petites aides.
// Ce fichier appartient à l'intégrateur : les modules le LISENT, ils ne le modifient pas.
import { THREE, M, C, clamp, lin, lerp, sm, eInOut } from "../core.js";

export const DUR = 62.5;
export const DEG = Math.PI / 180;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------------------------------------------------------------- île (construite par scene4.js)
// Île flottante de rayon 5.6, dessus (pelouse) à y = 0. Pas de mer. Rochers du bord à r 5.2 → 5.5.
export const ISL = 5.6;
// Sapins (scene4.js, posés à y = 0) : [x, z, taille]. Tous à l'ARRIÈRE et sur les côtés (la caméra vient de +z / +x).
export const PINES = [[-3.4, -2.6, 0.72], [-0.9, -4.3, 0.62], [2.7, -3.5, 0.56], [-4.3, 0.6, 0.5], [3.9, -1.4, 0.42]];
export const PINE_CONES = { RAD: [1.05, 0.82, 0.55], HGT: [1.3, 1.1, 0.95], CY: [0.9, 1.65, 2.35] };

// ---------------------------------------------------------------- la serre (unités = mètres)
// Rectangle x ∈ [-1.4, 1.4] (largeur 2.8), z ∈ [-2, 2] (longueur 4). Toit à deux pans, faîtage le long de z (x = 0, y = 3.0).
// La PORTE est au pignon AVANT (z = +2), face à la caméra d'ouverture. Le flanc DROIT (x = +1.4) et le pan de toit droit
// sont les faces les plus filmées (la caméra tourne surtout entre θ 10° et 70°, θ mesuré depuis +z vers +x).
// Muret de briques (scene4.js) : y 0 → 0.4, épaisseur .16 centrée sur la ligne du mur, coupé à la porte (x -0.4 → 0.4).
// Sol intérieur (scene4.js) : dalles, dessus à y = 0.04.
export const GH = { x0: -1.4, x1: 1.4, z0: -2.0, z1: 2.0, base: 0.4, mid: 1.15, eave: 1.9, ridge: 3.0, floor: 0.04 };
export const ZB = [-2.0, -1.2, -0.4, 0.4, 1.2, 2.0];       // limites des 5 travées des longs pans (travée k : ZB[k] → ZB[k+1] ; k = 4 = avant)
export const XB = [-1.4, -0.4, 0.4, 1.4];                   // limites des 3 colonnes des pignons (colonne 1 = porte à l'avant)
export const DOOR = { x0: -0.4, x1: 0.4, y0: 0.04, y1: 1.9, z: 2.0 };   // baie de la porte (charnière côté x = -0.4)
export const roofY = x => GH.eave + (GH.ridge - GH.eave) * (1 - Math.abs(x) / GH.x1);   // hauteur du dessus du toit au-dessus de x
export const SLOPE_L = Math.hypot(GH.x1, GH.ridge - GH.eave);   // 1.78 : longueur d'un pan de toit
export const BAR = 0.07;                                     // section des barres de l'armature

// ---------------------------------------------------------------- armature : 45 barres (m2 les construit, vieilles puis neuves)
// { id, a, b, s (section), kind } : segment droit de a à b. kind : sill, transom, eave, post, mullion, doorpost, rafter, purlin, ridge.
export const BARS = [];
(function () {
  const add = (id, a, b, kind, s = BAR) => BARS.push({ id, a, b, s, kind });
  const { x0, x1, z0, z1, base, mid, eave, ridge } = GH;
  for (const [y, kind] of [[base, "sill"], [mid, "transom"]]) {
    add(`${kind}.R`, V3(x1, y, z0), V3(x1, y, z1), kind); add(`${kind}.L`, V3(x0, y, z0), V3(x0, y, z1), kind);
    add(`${kind}.B`, V3(x0, y, z0), V3(x1, y, z0), kind);
    add(`${kind}.FL`, V3(x0, y, z1), V3(-0.4, y, z1), kind); add(`${kind}.FR`, V3(0.4, y, z1), V3(x1, y, z1), kind);
  }
  add("eave.R", V3(x1, eave, z0), V3(x1, eave, z1), "eave", .09); add("eave.L", V3(x0, eave, z0), V3(x0, eave, z1), "eave", .09);
  add("eave.B", V3(x0, eave, z0), V3(x1, eave, z0), "eave", .08); add("eave.F", V3(x0, eave, z1), V3(x1, eave, z1), "eave", .08);
  for (const x of [x0, x1]) for (const z of [z0, z1]) add(`post.${x > 0 ? "R" : "L"}${z > 0 ? "F" : "B"}`, V3(x, base, z), V3(x, eave, z), "post", .085);
  for (const z of [-1.2, -0.4, 0.4, 1.2]) { add(`mullion.R${z}`, V3(x1, base, z), V3(x1, eave, z), "mullion"); add(`mullion.L${z}`, V3(x0, base, z), V3(x0, eave, z), "mullion"); }
  for (const x of [-0.4, 0.4]) {
    add(`mullion.B${x}`, V3(x, base, z0), V3(x, roofY(x), z0), "mullion");
    add(`doorpost.${x > 0 ? "R" : "L"}`, V3(x, GH.floor, z1), V3(x, roofY(x), z1), "doorpost", .08);
  }
  for (const z of ZB) { add(`rafter.R${z}`, V3(x1, eave, z), V3(0, ridge, z), "rafter"); add(`rafter.L${z}`, V3(x0, eave, z), V3(0, ridge, z), "rafter"); }
  add("purlin.R", V3(0.7, (eave + ridge) / 2, z0), V3(0.7, (eave + ridge) / 2, z1), "purlin"); add("purlin.L", V3(-0.7, (eave + ridge) / 2, z0), V3(-0.7, (eave + ridge) / 2, z1), "purlin");
  add("ridge", V3(0, ridge, z0 - .05), V3(0, ridge, z1 + .05), "ridge", .1);
})();
// Place un mesh « barre » (BoxGeometry(s, s, 1), longueur le long de z local) entre a et b ; len = fraction de longueur (0 → 1) depuis a.
const _up = V3(0, 1, 0), _x = V3(1, 0, 0);
export function placeBar(mesh, bar, len = 1, grow = 0) {
  const d = bar.b.clone().sub(bar.a), L = d.length(); d.normalize();
  mesh.position.copy(bar.a).addScaledVector(d, L * len / 2);
  mesh.quaternion.setFromUnitVectors(V3(0, 0, 1), d);
  mesh.scale.set(1 + grow, 1 + grow, Math.max(1e-3, L * len));
  return mesh;
}

// ---------------------------------------------------------------- vitres : 56 emplacements (m1 : vieilles vitres ; m3 : neuves)
// { id, face, k, row, c (centre), u (droite vue de dehors), v (haut), n (normale sortante), w, h, poly (contour local [[u, v], …] ou null), q (quaternion) }
// faces : F pignon avant (z = 2 ; colonnes 0 et 2, la 1 est la porte ; + 3 vitres de pignon « G » au-dessus de 1.9),
//         B pignon arrière (z = -2 ; 3 colonnes + 3 de pignon), R flanc droit (x = 1.4), L flanc gauche, RR pan de toit droit, RL pan gauche.
// Rangées : murs row 0 = 0.4 → 1.15, row 1 = 1.15 → 1.9 ; toits row 0 = gouttière → panne (mi-pente), row 1 = panne → faîtage.
// id : `${face}.${k}.${row}` (k = travée 0..4 le long de z pour R, L, RR, RL ; colonne 0..2 pour F et B) ; pignons : `${face}.G0`, `.G1`, `.G2`.
export const PANES = [];
(function () {
  const ex = V3(1, 0, 0), ey = V3(0, 1, 0), ez = V3(0, 0, 1), m4 = new THREE.Matrix4();
  const P = (id, face, k, row, c, u, v, n, w, h, poly = null) => PANES.push({ id, face, k, row, c, u, v, n, w, h, poly, q: new THREE.Quaternion().setFromRotationMatrix(m4.makeBasis(u, v, n)) });
  const rows = [[GH.base, GH.mid], [GH.mid, GH.eave]];
  for (const [face, z, u, n, cols] of [["F", GH.z1, ex, ez, [0, 2]], ["B", GH.z0, ex.clone().negate(), ez.clone().negate(), [0, 1, 2]]]) {
    for (const k of cols) for (let r = 0; r < 2; r++) { const [xa, xb] = [XB[k], XB[k + 1]], [ya, yb] = rows[r]; P(`${face}.${k}.${r}`, face, k, r, V3((xa + xb) / 2, (ya + yb) / 2, z), u, ey, n, xb - xa, yb - ya); }
    // pignon : 3 vitres au-dessus de 1.9 (triangle gauche, pentagone central, triangle droit)
    const ry = roofY(0.4), sx = face === "F" ? 1 : -1;
    const shapes = [
      [[-1.4, 1.9], [-0.4, 1.9], [-0.4, ry]],
      [[-0.4, 1.9], [0.4, 1.9], [0.4, ry], [0, GH.ridge], [-0.4, ry]],
      [[0.4, 1.9], [1.4, 1.9], [0.4, ry]],
    ];
    shapes.forEach((pts, i) => {
      const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
      const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
      let poly = pts.map(([x, y]) => [sx * (x - cx), y - cy]); if (sx < 0) poly = poly.reverse();
      P(`${face}.G${i}`, face, i, 2, V3(cx, cy, z), u, ey, n, Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), poly);
    });
  }
  for (const [face, x, u, n] of [["R", GH.x1, ez.clone().negate(), ex], ["L", GH.x0, ez, ex.clone().negate()]])
    for (let k = 0; k < 5; k++) for (let r = 0; r < 2; r++) { const [za, zb] = [ZB[k], ZB[k + 1]], [ya, yb] = rows[r]; P(`${face}.${k}.${r}`, face, k, r, V3(x, (ya + yb) / 2, (za + zb) / 2), u, ey, n, zb - za, yb - ya); }
  const L = SLOPE_L, H = GH.ridge - GH.eave;
  for (const [face, s] of [["RR", 1], ["RL", -1]]) {
    const n = V3(s * H / L, GH.x1 / L, 0), v = V3(-s * GH.x1 / L, H / L, 0), u = s > 0 ? ez.clone().negate() : ez.clone();
    for (let k = 0; k < 5; k++) for (let r = 0; r < 2; r++) {
      const sm_ = (r + .5) / 2, [za, zb] = [ZB[k], ZB[k + 1]];
      P(`${face}.${k}.${r}`, face, k, r, V3(s * GH.x1 * (1 - sm_), GH.eave + H * sm_, (za + zb) / 2), u, v, n, zb - za, L / 2);
    }
  }
})();
export const PANE = Object.fromEntries(PANES.map(p => [p.id, p]));
// Géométrie d'une vitre (plan local xy, normale +z), rétrécie de inset sur chaque bord (les bords passent sous les barres).
export function paneGeo(p, inset = 0.0) {
  if (!p.poly) return new THREE.PlaneGeometry(Math.max(.01, p.w - 2 * inset), Math.max(.01, p.h - 2 * inset));
  const k = 1 - 2 * inset / Math.min(p.w, p.h);
  const sh = new THREE.Shape(p.poly.map(([a, b]) => new THREE.Vector2(a * k, b * k)));
  return new THREE.ShapeGeometry(sh);
}
// Place un objet dans le plan de la vitre p : centre + off le long de la normale sortante, orientation (u, v, n).
export function placeOnPane(obj, p, off = 0, du = 0, dv = 0) {
  obj.position.copy(p.c).addScaledVector(p.n, off).addScaledVector(p.u, du).addScaledVector(p.v, dv);
  obj.quaternion.copy(p.q); return obj;
}
// Vitres VISIBLES depuis les caméras (ordre conseillé de pose / dépose) : pignon avant, flanc droit (avant → arrière), pan droit.
export const VISIBLE_PANES = PANES.filter(p => ["F", "R", "RR"].includes(p.face)).map(p => p.id);

// ---------------------------------------------------------------- repères (intérieur, abords)
export const HOOK_PANE = "RR.4.0";                 // vitre fêlée qui glisse du toit et éclate au sol (0.35 → 0.80)
export const HOOK_HIT = { x: 1.95, y: 0, z: 1.55 }; // point d'impact au sol
export const ROOT = { x: 0.05, z: 0.35 };           // souche de ronces au milieu de l'allée (arrachée 4.6 → 5.6)
export const SKIP = { x: 3.05, z: -0.7, ry: -0.35 };       // benne jaune (junk) : 1.5 × 0.7 × 0.9 ; partie à 10.6
export const GLASS_BIN = { x: 2.55, z: 0.95, ry: 0.2 };   // bac à verre vert : 0.8 × 0.6 × 0.7 ; parti à 10.6
export const BEDS = [{ x0: 0.8, x1: 1.32, z0: -1.9, z1: 1.3, h: 0.42 }, { x0: -1.32, x1: -0.8, z0: -1.05, z1: 1.3, h: 0.42 }];   // bacs de culture (m4)
export const LEMON = { x: 0.0, z: -0.85 };          // citronnier en grand pot (m4)
export const TABLE = { x: 0.0, z: 0.55, r: 0.3 };   // table bistro ronde + 2 chaises en x ±0.45 (m4)
export const RUG = { x: 0.0, z: 0.55, w: 1.1, d: 1.25 };
export const STOVE = { x: -0.95, z: -1.6 };         // petit poêle en fonte (m4) ; tuyau jusqu'à y 3.35 (dépasse le faîtage)
export const PIPE_TOP = { x: -0.95, y: 3.38, z: -1.6 };   // départ de la fumée (m5)
export const STONES = [[0, 2.55], [0.16, 3.15], [-0.08, 3.75], [0.12, 4.35], [0, 4.95]];   // pas japonais devant la porte (m4)
export const LANTERN_POST = { x: 0.78, z: 2.45 };   // lanterne sur piquet à droite de la porte (m4)

// ---------------------------------------------------------------- horaires partagés (pour la caméra et les modules)
// Ces moments sont FIXES : la caméra (SHOTS de scene4.js), la voix off et le son en dépendent.
export const T = {
  hookSlide: 0.35, hookHit: 0.80,             // m1 : la vitre glisse, éclate
  cut0: 1.2, cut1: 4.5,                       // m1 : sécateur dans les ronces
  root0: 4.6, rootPull: 5.05, root1: 5.6,     // m1 : souche arrachée (coup HÉROS 1 à 5.05)
  junk0: 5.6, junk1: 6.6, blow0: 6.6, blow1: 7.6,   // m1 : pots et bric-à-brac dans la benne ; souffleur de feuilles
  unglaze0: 7.6, unglaze1: 10.4, oldDoor: 10.2, bins: 10.6,   // m1 : dépose des vieilles vitres ; vieille porte ; benne et bac partent
  sand0: 11.0, sand1: 14.0, brick0: 14.1, brick1: 15.3,       // m2 : ponceuse ; brosse à l'eau sur les briques
  paintF: 15.4, paintR: 16.6, paintRoof: 18.9, paint1: 21.0, lid: 21.5,   // m2 : peinture pignon avant, flanc droit, toit ; couvercle
  glaze0: 22.0, glaze1: 28.2,                 // m3 : pose des 56 vitres
  seal0: 28.4, seal1: 29.5,                   // m3 : mastic
  foam0: 29.6, squeegee0: 30.4, squeegee1: 33.4,   // m3 : mousse puis raclette (coup HÉROS 2, la fin du dernier passage à 33.2)
  crest0: 33.6, crest1: 34.8,                 // m3 : crête de faîtage et 2 épis
  door0: 35.0, door1: 36.5,                   // m4 : porte neuve
  beds0: 36.6, soil0: 37.2, soil1: 38.6,      // m4 : bacs, terreau
  plants0: 38.6, lemons: 40.0, water0: 40.6, water1: 41.4,   // m4 : plantes, citrons, arrosoir
  furn0: 41.4, furn1: 43.6,                   // m4 : poêle, tuyau, tapis, table, chaises, théière, bûches
  out0: 43.6, out1: 45.4,                     // m4 : pas japonais, lanterne, guirlandes posées, couronne
  snow0: 45.0, stove: 47.6, lights: 50.6, night: 51.0,   // m5 : neige, poêle allumé, lumières
};

// Nuit : 0 le jour, 1 en pleine nuit. Heure dorée 45 → 47, rose 47 → 48.8, heure bleue → nuit 48.8 → 51.
export const nightK = t => sm(48.8, 51, t);
// Neige au sol : 0 → 1 entre 45.5 et 49 (scene4.js blanchit la pelouse).
export const snowK = t => sm(45.5, 49, t);
// Pluie fine du début (scene4.js) : 1 → 0 entre 9.8 et 11.
export const rainK = t => 1 - sm(9.8, 11, t);

// Secousses de caméra (coups « héros ») : [t, amplitude en m]. Appliquées par scene4.js.
export const SHAKES = [[0.80, 0.035], [5.05, 0.03]];

// ---------------------------------------------------------------- palette
export const COL = {
  autumn: 0x8c8752, lawn: 0x6d9447, soil: 0x5b4636, rock: 0x6e6a64, pebble: 0x8f8a82, rimRock: 0x77726b,
  brickDirty: 0x8a8376, mortar: 0xd2c8b8, bricks: [0xb5573e, 0xa84e36, 0xc0623f, 0x9c4a35, 0xb0603f], floor: 0x8e877b,
  rust: 0x7a4a2e, oldPaint: 0xd6d0bf, bare: 0xa6a6a2, sage: 0x8fae8b, sageDark: 0x6f8f6d,
  oldGlass: 0x7e8b68, glass: 0xd2ecf0, frost: 0xeef4f6,
  bramble: 0x4b5d2c, bramble2: 0x5e6b33, thorn: 0x6b3a2a, deadLeaf: [0xb5652c, 0xc98a2e, 0x8a4a24, 0xa8743a],
  terracotta: 0xb8643f, green: [0x3f7a3a, 0x5a9a48, 0x2f6a40, 0x6fae52], lemon: 0xf2d33a,
  wood: 0xa8743f, darkWood: 0x6a4a32, iron: 0x2a2c2e, brass: 0xd4a94a, rug: 0xa8433a, china: 0xf3efe6,
  skip: 0xd9a52b, bin: 0x3d6b4a, tool: 0x2f6fb0, handle: 0xc98a4a, rubber: 0x2b2b2b,
  snow: 0xe6ecf1, amber: 0xffa860, bulb: 0xffbf66, fire: 0xff7a2a, pine: 0x2f5e3a,
};

// ---------------------------------------------------------------- registre partagé
// Un module y dépose ce que d'autres doivent retrouver (dans build()) ; les autres le lisent dans link() ou update(t),
// toujours avec une garde (if (SH.x) ...) pour rester testables seuls. Voir ep4/BRIEF.md pour la liste des clés.
export const SH = {};

// ---------------------------------------------------------------- aides
// Matériau du verre neuf (transparent, sans écriture de profondeur, renderOrder 1 conseillé).
export function glassMat(o = {}) {
  return M(COL.glass, { transparent: true, opacity: .22, roughness: .05, metalness: .1, depthWrite: false, side: THREE.DoubleSide, ...o });
}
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
// Budget total : 4, toutes pour m5. Les petites lampes = émissif + bloom.
export function pointLight(scene, color, x, y, z, dist = 5, decay = 2) {
  const l = new THREE.PointLight(color, 0, dist, decay); l.position.set(x, y, z); scene.add(l); return l;
}
export { C, clamp, lin, lerp, sm, eInOut };
