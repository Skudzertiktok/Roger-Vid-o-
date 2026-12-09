// Épisode 5 : un kiosque abandonné devient une patinoire de Noël (diorama 3D, rendu image par image).
// Ce fichier (intégrateur) construit le décor commun (île, pelouse, rochers, touffes, sapins, socle octogonal du kiosque,
// marches, dalle d'origine, margelle et fond du bassin), la caméra, le ciel, le compteur, et charge les 5 modules d'actes :
//   ep5/m1_ruine.js     (0 → 11)     girouette qui tombe, vieille couverture déposée, boue à la pelle, bric-à-brac, haute pression
//   ep5/m2_kiosque.js   (11 → 23)    fonte (vieille → sablée → vert bouteille + or), garde-corps, ardoises en écailles, épi et girouette
//   ep5/m3_glace.js     (23 → 35)    bâche, eau, gel, surfaceuse, glace miroir
//   ep5/m4_noel.js      (35 → 45)    plancher, sapin décoré, réverbères, guirlandes, banc, patins, panneau
//   ep5/m5_nuit.js      (45 → 62.5)  neige, allumage, patins qui glissent seuls, fin en boucle
// Chaque module exporte build() (construit, une fois), update(t) (pure fonction de t) et éventuellement link().
import {
  THREE, scene, camera, composer, bloom, W, H, skyU, sun, hemi, cloudMat, makeClouds, updClouds,
  M, mk, cyl, group, jit, pine, island, instanced, dummy, camAt, cutEvents, setTitle, setDay, updItems, META,
  lerp, sm, lin, eInOut, hr, R, setSeed, V, C, colAt, numAt,
} from "./core.js";
import { DUR, ISL, PINES, K, KIOSK, STEPS, RINK, rinkOutline, rinkShapeGeo, inRink, COL, SH, DEG, SHAKES, nightK, snowK, T } from "./ep5/layout.js";

window.DUR = DUR;
setTitle("UN KIOSQUE ABANDONNÉ", "→ PATINOIRE DE NOËL");
setSeed(51);
camera.setViewOffset(W, H, 0, -211, W, H);   // cadre décalé vers le bas : le sujet passe sous le titre et le compteur
camera.far = 600; camera.updateProjectionMatrix();

// ---------------------------------------------------------------- île, pelouse, rochers, touffes, sapins
const isl = island(ISL, { top: COL.autumn, soil: COL.soil, rock: COL.rock, pebble: COL.pebble });
const lawnMat = isl.topMat; SH.lawnMat = lawnMat;
SH.rimRocks = [];
const rimMat = M(COL.rimRock);
for (let i = 0; i < 26; i++) {
  const a = i / 26 * Math.PI * 2 + R(-.08, .08), r = R(5.55, 5.85), s = R(.28, .5);
  const m = mk(jit(new THREE.IcosahedronGeometry(s, 0), .07), rimMat, Math.sin(a) * r, .02, Math.cos(a) * r);
  m.scale.y = R(.5, .75); m.rotation.y = R(0, 6);
  SH.rimRocks.push({ x: m.position.x, y: .02 + s * m.scale.y, z: m.position.z, r: s, mesh: m });
}
const tuftMat = M(0xa59a62); SH.tuftMat = tuftMat;
SH.tufts = [];
for (let i = 0; i < 30; i++) {
  const a = R(0, Math.PI * 2), r = R(2.6, 5.3), x = Math.sin(a) * r, z = Math.cos(a) * r;
  if (inRink(x, z, -0.5)) continue;                                   // bassin et margelle
  if (Math.hypot(x - K.x, z - K.z) < 2.6) continue;                    // kiosque
  if (Math.abs(x) < .9 && z > -0.8 && z < 0.6) continue;               // marches
  const g = group(x, 0, z);
  for (let k = 0; k < 3; k++) { const c = mk(new THREE.ConeGeometry(.04, R(.22, .36), 4), tuftMat, R(-.07, .07), .12, R(-.07, .07), g); c.rotation.set(R(-.3, .3), 0, R(-.3, .3)); c.castShadow = false; }
  SH.tufts.push(g);
}
SH.pines = PINES.map(([x, z, s]) => pine(x, z, s));
makeClouds(8);
cloudMat.transparent = true;

// ---------------------------------------------------------------- socle du kiosque, marches, dalle d'origine
// SH.plinthMat et SH.curbMat : couleur sale (COL.stoneDirty) ; m1 les nettoie au jet haute pression (7.6 → 10.4).
const plinthMat = M(COL.stoneDirty); SH.plinthMat = plinthMat;
mk(jit(new THREE.CylinderGeometry(KIOSK.plinthR, KIOSK.plinthR + .05, KIOSK.deck, 8, 1, false, Math.PI / 8), .01), plinthMat, K.x, KIOSK.deck / 2, K.z);
// assises de pierre : 2 fines lignes sombres autour du socle
const jointMat = M(0x4a453d); SH.jointMat = jointMat;
for (const y of [.19, .37]) { const j = mk(new THREE.CylinderGeometry(KIOSK.plinthR + .028, KIOSK.plinthR + .03, .018, 8, 1, true, Math.PI / 8), jointMat, K.x, y, K.z); j.castShadow = false; }
const deckMat = M(COL.cement); SH.deckMat = deckMat;   // dalle d'origine en ciment (m4 pose un plancher en bois par-dessus)
mk(new THREE.CylinderGeometry(KIOSK.plinthR - .04, KIOSK.plinthR - .04, .02, 8, 1, false, Math.PI / 8), deckMat, K.x, KIOSK.deck + .005, K.z).castShadow = false;
const apo = KIOSK.plinthR * Math.cos(22.5 * DEG);
SH.steps = [];
for (let k = 0; k < STEPS.n; k++) {
  const h = STEPS.rise * (k + 1), d = STEPS.run * (STEPS.n - k);
  SH.steps.push(mk(new THREE.BoxGeometry(STEPS.w, h, d), plinthMat, K.x, h / 2, K.z + apo + d / 2 - .02));
}

// ---------------------------------------------------------------- bassin : margelle et fond
const curbMat = M(COL.stoneDirty); SH.curbMat = curbMat;
{
  const outer = new THREE.Shape(rinkOutline(64, RINK.curbW).map(p => new THREE.Vector2(p.x, -p.y)));
  outer.holes.push(new THREE.Path(rinkOutline(64, 0).map(p => new THREE.Vector2(p.x, -p.y)).reverse()));
  const g = new THREE.ExtrudeGeometry(outer, { depth: RINK.curbH, bevelEnabled: false, curveSegments: 4 }); g.rotateX(-Math.PI / 2);
  SH.curb = mk(g, curbMat, 0, 0, 0);
}
const basinMat = M(COL.mud); SH.basinMat = basinMat;   // fond du bassin : boue sèche (m1 le nettoie : couleur ciment clair)
SH.basinFloor = mk(rinkShapeGeo(0.01), basinMat, 0, RINK.floor, 0); SH.basinFloor.castShadow = false;

// ---------------------------------------------------------------- caméra : plans successifs
const P = (x, y, z) => V(x, y, z);
const orbit = (thd, Rr, y, tg) => [P(Rr * Math.sin(thd * DEG), y, Rr * Math.cos(thd * DEG)), tg];
const korbit = (thd, Rr, y, tg) => [P(K.x + Rr * Math.sin(thd * DEG), y, K.z + Rr * Math.cos(thd * DEG)), tg];   // autour du kiosque
const mix = (a, b, k) => [a[0].clone().lerp(b[0], k), a[1].clone().lerp(b[1], k)];
const cylm = (a, b, k, c = P(0, 0, 0)) => {   // interpolation en coordonnées cylindriques autour de l'axe vertical passant par c
  const ax = a[0].x - c.x, az = a[0].z - c.z, bx = b[0].x - c.x, bz = b[0].z - c.z;
  const ta = Math.atan2(ax, az), tb = Math.atan2(bx, bz), ra = Math.hypot(ax, az), rb = Math.hypot(bx, bz), th = lerp(ta, tb, k), rr = lerp(ra, rb, k);
  return [P(c.x + rr * Math.sin(th), lerp(a[0].y, b[0].y, k), c.z + rr * Math.cos(th)), a[1].clone().lerp(b[1], k)];
};
const LOOP = orbit(16, 16.0, 7.4, P(0, 1.35, -0.4));          // cadre de la dernière image (boucle TikTok)
const LOOP0 = orbit(14, 13.8, 6.4, P(.15, 1.95, -.9));        // image 0 : plus près (l'accroche se lit sur téléphone)
const S1B = korbit(24, 11.6, 6.4, P(0, 3.1, K.z + .3));         // dépose de la couverture
const S2A = orbit(6, 12.0, 5.6, P(0, .25, 2.2)), S2B = orbit(-20, 11.6, 4.6, P(-.9, .35, 1.4));
const S3A = korbit(20, 9.4, 2.4, P(.4, .3, K.z + 1.55)), S3B = orbit(30, 7.6, 2.4, P(.6, .25, 2.0));
const S4A = korbit(30, 9.4, 2.6, P(.5, 1.6, K.z + .9)), S4B = korbit(55, 9.0, 2.8, P(.8, 1.6, K.z + .5));
const S5A = korbit(18, 10.6, 6.6, P(0, 3.45, K.z)), S5B = korbit(72, 10.0, 6.4, P(0, 3.55, K.z));
const S6A = korbit(26, 8.2, 2.6, P(.45, 1.7, K.z + .9)), S6B = korbit(48, 7.6, 3.4, P(.6, 2.4, K.z + .6));
const S7A = korbit(20, 3.8, 5.0, P(0, 4.7, K.z)), S7B = korbit(18, 11.5, 6.2, P(0, 3.6, K.z));
const S8A = orbit(4, 11.2, 7.6, P(0, .1, 2.2)), S8B = orbit(14, 11.6, 7.0, P(0, .15, 2.1));
const S9A = orbit(24, 10.6, 5.6, P(.1, .25, 2.5)), S9B = orbit(-20, 10.8, 5.8, P(-.1, .25, 2.4));
const S10A = korbit(26, 7.4, 3.6, P(.3, .9, K.z + .3)), S10B = orbit(34, 10.6, 4.4, P(1.4, 1.5, -1.6));
const S11A = orbit(-14, 11.6, 4.2, P(-.3, 1.3, .2)), S11B = orbit(12, 12.2, 4.6, P(0, 1.3, 0));
const S12A = orbit(22, 14.6, 6.2, P(0, 1.4, -.2)), S12B = orbit(10, 8.8, 2.4, P(0, .55, 2.0));
const S10D = korbit(31, 7.5, 3.7, P(.35, .95, K.z + .25)), S10T = [P(1.2, 3.6, 7.6), P(2.5, 1.85, -3.0)];      // m4 : le sapin
const S11M = orbit(-4, 11.0, 4.0, P(.2, 1.2, .6)), S11BEN = orbit(-44, 8.6, 2.8, P(-2.9, .7, 2.2)), S11SGN = orbit(24, 9.5, 3.0, P(1.9, .9, 3.8));
const S12W = orbit(10, 17.5, 5.4, P(.9, 1.9, -2.6)), S12W2 = orbit(12, 17.0, 5.3, P(.9, 1.9, -2.6));   // allumage : kiosque + sapin
const S12J = orbit(-12, 9.0, 2.6, P(-1.3, .6, 2.0));                                                   // fin du saut des patins
const SHOTS = [
  { t0: 0, t1: 3.4, f: t => t < 1.3 ? mix(LOOP0, orbit(16, 12.4, 6.2, P(.15, 1.7, -.8)), lin(0, 1.3, t)) : mix(orbit(16, 12.4, 6.2, P(.15, 1.7, -.8)), S1B, eInOut(lin(1.3, 2.2, t))) },
  { t0: 3.4, t1: 7.6, f: t => t < 6.0 ? mix(S2A, orbit(2, 11.4, 5.3, P(0, .25, 2.2)), lin(3.4, 6.0, t)) : cylm(orbit(2, 11.4, 5.3, P(0, .25, 2.2)), S2B, eInOut(lin(6.0, 7.2, t))) },
  { t0: 7.6, t1: 11.0, f: t => t < 9.2 ? mix(S3A, korbit(24, 9.0, 2.3, P(.4, .3, K.z + 1.5)), lin(7.6, 9.2, t)) : mix(S3B, orbit(16, 7.2, 2.2, P(.2, .25, 2.2)), lin(9.2, 11.0, t)) },
  { t0: 11.0, t1: 13.6, f: t => mix(S4A, S4B, eInOut(lin(11.0, 13.6, t))) },
  { t0: 13.6, t1: 17.4, f: t => cylm(S5A, S5B, eInOut(lin(13.6, 17.4, t)), P(K.x, 0, K.z)) },
  { t0: 17.4, t1: 21.6, f: t => mix(S6A, S6B, eInOut(lin(17.4, 21.6, t))) },
  { t0: 21.6, t1: 23.0, f: t => t < 22.5 ? S7A : mix(S7A, S7B, eInOut(lin(22.5, 23.0, t))) },
  { t0: 23.0, t1: 30.0, f: t => mix(S8A, S8B, lin(23.0, 30.0, t)) },
  { t0: 30.0, t1: 35.0, f: t => cylm(S9A, S9B, eInOut(lin(30.0, 35.0, t)), P(RINK.x, 0, RINK.z)) },
  { t0: 35.0, t1: 41.0, f: t => t < 36.6 ? mix(S10A, S10D, lin(35.0, 36.6, t)) : t < 38.6 ? mix(S10D, S10T, eInOut(lin(36.6, 37.2, t))) : mix(S10T, S10B, eInOut(lin(38.6, 39.6, t))) },
  { t0: 41.0, t1: 47.0, f: t => t < 42.9 ? cylm(S11A, S11M, eInOut(lin(41.0, 42.9, t))) : t < 43.9 ? cylm(S11M, S11BEN, eInOut(lin(42.9, 43.25, t))) : t < 44.55 ? cylm(S11BEN, S11M, eInOut(lin(43.9, 44.3, t))) : t < 45.3 ? cylm(S11M, S11SGN, eInOut(lin(44.55, 44.85, t))) : cylm(S11SGN, S12A, eInOut(lin(45.3, 47.0, t))) },
  { t0: 47.0, t1: 52.43, f: t => t < 50.4 ? mix(S12A, S12W, eInOut(lin(47.0, 50.4, t))) : mix(S12W, S12W2, lin(50.4, 52.43, t)) },
  { t0: 52.43, t1: 56.0, f: t => t < 54.6 ? mix(S12J, S12B, eInOut(lin(52.43, 54.6, t))) : S12B },
  { t0: 56.0, t1: DUR + 1, f: t => cylm(S12B, LOOP0, eInOut(lin(56.0, DUR, t))) },
];
SH.SHOTS = SHOTS;
cutEvents(SHOTS);
function shake(t) {
  let x = 0, y = 0;
  for (const [t0, a] of SHAKES) if (t >= t0 && t < t0 + .6) { const d = t - t0, e = a * Math.exp(-d * 9); x += e * Math.sin(d * 2 * Math.PI * 13); y += e * Math.cos(d * 2 * Math.PI * 11); }
  return [x, y];
}
const DAYS = [[0, 1], [1.4, 2], [3.5, 3], [6.0, 4], [7.6, 5], [11.0, 6], [13.6, 7], [15.6, 8], [17.4, 9], [19.6, 10], [21.6, 11], [23.0, 12], [24.2, 13], [27.4, 14], [30.0, 15], [35.0, 16], [38.6, 17], [41.0, 18], [43.0, 19], [47.0, 20]];

// ambiances pour sfx5.py : courbes [t, gain] et instants
Object.assign(META, {
  title: "UN KIOSQUE ABANDONNÉ → PATINOIRE DE NOËL",
  amb: {
    vent: [[0, .7], [10.6, .6], [11.6, .3], [45, .35], [50, .2], [DUR + .5, .18]],
    corbeaux: [0.15, 2.6, 5.4, 9.1],
    oiseaux: [12.4, 15.0, 18.9, 25.6, 29.1, 36.2, 40.3],
    cloches: [51.6],
  },
});

// ---------------------------------------------------------------- ciel et lumière
const SKY = {
  top: [[0, 0x7b8794], [10.6, 0x7b8794], [11.8, 0x62a2d6], [45, 0x62a2d6], [46.5, 0x6a5a92], [48.8, 0x2a2f6a], [51, 0x0a1230]],
  bot: [[0, 0xc1c6c9], [10.6, 0xc1c6c9], [11.8, 0xdcedf6], [44.6, 0xdcedf6], [45.6, 0xf7c48a], [47, 0xf4a37c], [48.8, 0xd88a78], [51, 0x1b2a52]],
  sunC: [[0, 0xdfe2e4], [10.6, 0xdfe2e4], [11.8, 0xfff3e0], [44.6, 0xfff3e0], [45.6, 0xffd39a], [47.4, 0xff9a5a], [50, 0x8fa8ff]],
  hemiS: [[0, 0xcdd3d8], [11.8, 0xe6f0ff], [45, 0xe6f0ff], [47.4, 0xd8b8c8], [51, 0x4a5a88]],
};
const SNOW = C(COL.snow), LAWN = C(COL.lawn), AUT = C(COL.autumn);

// ---------------------------------------------------------------- modules d'actes
const ALL = ["m0_blockout", "m1_ruine", "m2_kiosque", "m3_glace", "m4_noel", "m5_nuit"];
const want = (new URLSearchParams(location.search).get("mods") || "").split(",").filter(Boolean);
const MODS = [];
for (const name of ALL) {
  if (want.length && !want.some(w => name.startsWith(w))) continue;
  if (name.startsWith("m0") && !want.some(w => name.startsWith(w))) continue;
  try { const m = await import(`./ep5/${name}.js`); m.build?.(); MODS.push({ name, m, err: false }); }
  catch (e) { console.error(`[ep5] module ${name} : ${e.stack || e.message}`); }
}
for (const o of MODS) { try { o.m.link?.(); } catch (e) { console.error(`[ep5] link ${o.name} : ${e.message}`); } }

// ---------------------------------------------------------------- image à l'instant t
window.renderAt = function (t) {
  const night = nightK(t), snow = snowK(t);
  skyU.top.value.copy(colAt(SKY.top, t)); skyU.bot.value.copy(colAt(SKY.bot, t));
  skyU.glow.value.copy(C(0xff8a3a)).multiplyScalar(sm(45.6, 47, t) * (1 - sm(48.4, 50, t)) * .6);
  sun.color.copy(colAt(SKY.sunC, t));
  sun.intensity = numAt([[0, 1.25], [10.6, 1.25], [11.8, 2.8], [44.6, 2.8], [46.4, 2.0], [48.8, 1.0], [51, .3]], t);
  const low = sm(44.6, 48.2, t);
  sun.position.set(lerp(9, 13, low), lerp(15, 6.5, low) + 9 * night, lerp(11, 5, low)); sun.target.position.set(0, 1, 0);
  hemi.color.copy(colAt(SKY.hemiS, t)); hemi.intensity = numAt([[0, 1.0], [11.8, 1.15], [45, 1.15], [48.8, .8], [51, .25]], t);
  bloom.strength = lerp(.2, .55, night);
  cloudMat.color.copy(C(0xffffff).lerp(C(0x8a96a6), (1 - sm(10.6, 11.8, t)) * .7).lerp(C(0x3a4466), night));
  { const cf = (1 - sm(47, 50, t)) * (t >= 3.4 && t < 7.6 ? 0 : 1); cloudMat.opacity = cf; cloudMat.visible = cf > .01; }   // pas de nuage dans S2 (il passait derrière le titre)
  updClouds(t);
  lawnMat.color.copy(AUT.clone().lerp(LAWN, sm(10.6, 11.8, t))).lerp(SNOW, snow);
  tuftMat.color.copy(C(0xa59a62).lerp(C(0x8aa65a), sm(10.6, 11.8, t))).lerp(SNOW, snow * .85);

  for (const o of MODS) {
    try { o.m.update?.(t); }
    catch (e) { if (!o.err) { console.error(`[ep5] update ${o.name} @${t} : ${e.stack || e.message}`); o.err = true; } }
  }
  updItems(t);
  setDay(DAYS, t);

  camAt(SHOTS, t);
  const [sx, sy] = shake(t); camera.position.x += sx; camera.position.y += sy;
  composer.render();
};

window.renderAt(0);
window.__ready = true;
