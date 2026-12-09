// Épisode 6 : un moulin à vent abandonné devient une maison d'hiver (diorama 3D, rendu image par image).
// Ce fichier (intégrateur) construit le décor commun (île, pelouse, rochers, touffes, sapins, tour en pierre du moulin,
// joints de maçonnerie, socle, ouvertures sombres de la porte et des fenêtres), la caméra, le ciel, le compteur,
// et charge les 5 modules d'actes :
//   ep6/m1_ruine.js    (0 → 11)     aile cassée qui s'écrase, vieux chapeau déposé, lierre arraché, débris, haute pression
//   ep6/m2_tour.js     (11 → 21.6)  charpente du chapeau, enduit à la chaux, bardeaux, porte, fenêtres, volets
//   ep6/m3_ailes.js    (21.6 → 35)  arbre et moyeu, 4 ailes, treillis, toiles, les ailes démarrent
//   ep6/m4_jardin.js   (35 → 46.6)  allée, clôture, meule-table, banc, guirlandes sur les ailes, couronne, lanterne, tasses
//   ep6/m5_nuit.js     (45 → 62.5)  neige, allumage (fenêtres, lanterne, ailes), rafale, fin en boucle
// Chaque module exporte build() (construit, une fois), update(t) (pure fonction de t) et éventuellement link().
import {
  THREE, scene, camera, composer, bloom, W, H, skyU, sun, hemi, cloudMat, makeClouds, updClouds,
  M, mk, cyl, group, jit, pine, island, instanced, dummy, camAt, cutEvents, setTitle, setDay, updItems, META,
  lerp, sm, lin, eInOut, hr, R, setSeed, V, C, colAt, numAt,
} from "./core.js";
import { DUR, ISL, PINES, MILL, towerR, towerPoint, towerNormal, mx, mz, DOOR, WINDOWS, WIN, HUB, COL, SH, DEG, SHAKES, nightK, snowK, T } from "./ep6/layout.js";

window.DUR = DUR;
setTitle("UN MOULIN ABANDONNÉ", "→ MAISON D'HIVER");
setSeed(61);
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
for (let i = 0; i < 34; i++) {
  const a = R(0, Math.PI * 2), r = R(2.4, 5.3), x = Math.sin(a) * r, z = Math.cos(a) * r;
  if (Math.hypot(x - MILL.x, z - MILL.z) < MILL.r0 + .5) continue;   // tour
  if (Math.abs(x) < .7 && z > -0.2) continue;                         // future allée
  if (Math.hypot(x - 2.15, z - 1.75) < 1.3) continue;                 // future table et banc
  const g = group(x, 0, z);
  for (let k = 0; k < 3; k++) { const c = mk(new THREE.ConeGeometry(.04, R(.22, .36), 4), tuftMat, R(-.07, .07), .12, R(-.07, .07), g); c.rotation.set(R(-.3, .3), 0, R(-.3, .3)); c.castShadow = false; }
  SH.tufts.push(g);
}
SH.pines = PINES.map(([x, z, s]) => pine(x, z, s));
makeClouds(8);
cloudMat.transparent = true;

// ---------------------------------------------------------------- la tour en pierre
// SH.towerMat, SH.plinthMat : couleur sale (COL.stoneDirty) ; m1 les nettoie au jet (7.6 → 10.4) vers COL.stone.
// m2 recouvre ensuite la tour d'un enduit à la chaux (coque de rayon towerR(y) + .03).
const towerMat = M(COL.stoneDirty); SH.towerMat = towerMat;
{
  const g = jit(new THREE.CylinderGeometry(MILL.r1, MILL.r0, MILL.h, MILL.seg, 8, false), .012);
  SH.tower = mk(g, towerMat, MILL.x, MILL.h / 2, MILL.z);
}
const plinthMat = M(COL.stoneDirty); SH.plinthMat = plinthMat;   // socle en grosses pierres au pied de la tour
SH.plinth = mk(new THREE.CylinderGeometry(MILL.r0 + .07, MILL.r0 + .1, .16, MILL.seg, 1, false), plinthMat, MILL.x, .08, MILL.z);
// Joints de maçonnerie : anneaux horizontaux + joints verticaux décalés (sous l'enduit de m2 : décalage .008).
const jointMat = M(0x8c806b); SH.jointMat = jointMat;   // mortier : à peine plus sombre que la pierre propre (pas de cerclage noir)
{
  const rows = [];
  for (let y = .42; y < MILL.h - .1; y += .42) rows.push(y);
  for (const y of rows) { const r = towerR(y) + .008; const j = mk(new THREE.CylinderGeometry(r, r + .001, .022, MILL.seg * 2, 1, true), jointMat, MILL.x, y, MILL.z); j.castShadow = false; }
  const vert = [];
  for (let i = 0; i <= rows.length; i++) {
    const y0 = i ? rows[i - 1] : .16, y1 = i < rows.length ? rows[i] : MILL.h, n = 22;
    for (let k = 0; k < n; k++) vert.push({ th: (k + (i % 2) * .5 + R(-.12, .12)) / n * Math.PI * 2, y0, y1 });
  }
  const jm = instanced(new THREE.BoxGeometry(.022, 1, .02), jointMat, vert.length); jm.count = vert.length;
  const tilt = -Math.atan((MILL.r0 - MILL.r1) / MILL.h);   // suit le fruit de la tour
  vert.forEach((v, i) => {
    const y = (v.y0 + v.y1) / 2, p = towerPoint(v.th, y, .01);
    dummy.position.copy(p); dummy.rotation.set(tilt, v.th, 0, 'YXZ'); dummy.scale.set(1, v.y1 - v.y0, 1); dummy.updateMatrix(); jm.setMatrixAt(i, dummy.matrix);
  });
  jm.instanceMatrix.needsUpdate = true; SH.joints = jm;
}
// Ouvertures sombres (porte, fenêtres) : panneaux plats posés à .04 devant la pierre, donc aussi devant l'enduit de m2.
const recessMat = M(COL.recess, { roughness: 1 }); SH.recessMat = recessMat;
function archShape(w, h) {   // rectangle surmonté d'un demi-cercle, base en (0, 0)
  const s = new THREE.Shape(), r = w / 2;
  s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h - r); s.absarc(0, h - r, r, 0, Math.PI, false); s.lineTo(-r, 0);
  return s;
}
function onTower(obj, thDeg, y, off) {   // pose un objet plat (face +z) sur la tour, incliné selon le fruit
  const th = thDeg * DEG, p = towerPoint(th, y, off), n = towerNormal(th);
  obj.position.copy(p); obj.lookAt(p.clone().add(n)); return obj;
}
{
  const d = new THREE.Mesh(new THREE.ShapeGeometry(archShape(DOOR.w, DOOR.h - .16), 12), recessMat);
  d.geometry.translate(0, .16, 0);   // commence au-dessus du socle (sinon deux « pattes » noires passent devant ses facettes)
  scene.add(onTower(d, 0, 0, .04)); d.castShadow = false; SH.doorRecess = d;
  SH.winRecess = WINDOWS.map(w => {
    const m = new THREE.Mesh(new THREE.ShapeGeometry(archShape(WIN.w, WIN.h), 8), recessMat);
    m.geometry.translate(0, -WIN.h / 2, 0); scene.add(onTower(m, w.th, w.y, .04)); m.castShadow = false; return m;
  });
}

// ---------------------------------------------------------------- caméra : plans successifs
const P = (x, y, z) => V(x, y, z);
const orbit = (thd, Rr, y, tg) => [P(Rr * Math.sin(thd * DEG), y, Rr * Math.cos(thd * DEG)), tg];
const morbit = (thd, Rr, y, tg) => [P(MILL.x + Rr * Math.sin(thd * DEG), y, MILL.z + Rr * Math.cos(thd * DEG)), tg];   // autour du moulin
const mix = (a, b, k) => [a[0].clone().lerp(b[0], k), a[1].clone().lerp(b[1], k)];
const cylm = (a, b, k, c = P(MILL.x, 0, MILL.z)) => {   // interpolation en coordonnées cylindriques autour de l'axe vertical passant par c
  const ax = a[0].x - c.x, az = a[0].z - c.z, bx = b[0].x - c.x, bz = b[0].z - c.z;
  const ta = Math.atan2(ax, az), tb = Math.atan2(bx, bz), ra = Math.hypot(ax, az), rb = Math.hypot(bx, bz), th = lerp(ta, tb, k), rr = lerp(ra, rb, k);
  return [P(c.x + rr * Math.sin(th), lerp(a[0].y, b[0].y, k), c.z + rr * Math.cos(th)), a[1].clone().lerp(b[1], k)];
};
const LOOP0 = morbit(8, 20.5, 5.0, P(.3, 2.55, -1.0));            // image 0 et dernière image (boucle TikTok) : tout le moulin
const S1A = morbit(8, 19.4, 5.1, P(.3, 2.7, -1.0));                 // l'aile cassée tombe (0.95, au sol en bas à droite)
const S1B = morbit(12, 11.5, 7.0, P(.1, 4.4, -1.2)), S1B2 = morbit(16, 11.3, 7.0, P(.1, 4.45, -1.2));   // vieux chapeau
const S2A = morbit(-10, 13.5, 2.4, P(-.2, 2.1, -1.0)), S2A2 = morbit(2, 13.0, 2.4, P(0, 2.1, -1.0));     // lierre
const S2B = orbit(-30, 15.0, 5.0, P(-1.6, 1.2, .2));                                                   // débris → benne
const S3A = morbit(-18, 12.5, 2.6, P(-.3, 2.1, -1.1)), S3A2 = morbit(-10, 12.2, 2.5, P(-.2, 2.1, -1.1)); // haute pression
const S3B = morbit(24, 12.5, 2.8, P(.3, 2.2, -1.1)), S3B2 = morbit(16, 12.8, 2.7, P(.2, 2.2, -1.1));
const S4A = morbit(-28, 12.5, 2.0, P(-.2, 2.2, -1.2)), S4B = morbit(-6, 12.8, 2.4, P(0, 2.2, -1.1));     // enduit
const S5A = morbit(-20, 11.5, 8.4, P(0, 4.6, -1.6)), S5B = morbit(40, 11.2, 8.2, P(0, 4.7, -1.6));      // bardeaux du chapeau, épi
const S6A = morbit(14, 8.2, 1.5, P(.05, 1.1, -.4)), S6A2 = morbit(10, 8.0, 1.45, P(.05, 1.1, -.4));     // porte
const S6B = morbit(12, 12.0, 2.9, P(.15, 2.25, -1.3)), S6B2 = morbit(18, 11.6, 3.0, P(.2, 2.3, -1.3));  // fenêtres, volets
const S7A = morbit(32, 6.8, 5.5, P(0, 4.85, .1)), S7A2 = morbit(24, 6.4, 5.4, P(0, 4.85, .1));      // arbre et moyeu
const S8A = morbit(6, 19.5, 4.6, P(0, 4.4, -.6)), S8A2 = morbit(8, 19.0, 4.7, P(0, 4.4, -.6));          // les ailes arrivent en haut
const S8B = morbit(12, 16.5, 5.4, P(.1, 4.7, -.5)), S8C = morbit(-6, 17.0, 5.0, P(0, 4.6, -.5));        // treillis, toiles
const S9A = morbit(14, 14.0, .9, P(0, 4.0, -.5)), S9A2 = morbit(11, 13.6, .9, P(0, 4.0, -.5));          // les ailes démarrent (héros)
const S9B = morbit(6, 19.0, 2.4, P(0, 3.9, -.6));
const S10A = orbit(4, 13.5, 5.2, P(0, .8, .8)), S10A2 = orbit(6, 13.0, 4.8, P(-.3, .75, .5));           // allée, clôture
const S10B = orbit(16, 11.5, 4.2, P(1.7, .7, 1.4)), S10B2 = orbit(20, 11.0, 4.0, P(1.9, .7, 1.5));      // la meule roule → table ; banc
const S11A = morbit(-8, 20, 3.4, P(-.4, 3.9, -.6)), S11A2 = morbit(-4, 20, 3.4, P(-.35, 3.9, -.6));    // guirlandes sur les ailes, bûches
const S11W = morbit(-10, 8.0, 1.4, P(.2, 1.15, -.3)), S11W2 = morbit(-4, 7.8, 1.4, P(.3, 1.15, -.3));   // couronne, lanterne
const S11T = [P(1.0, 1.5, 4.6), P(2.2, .75, 1.6)], S11T2 = [P(1.1, 1.45, 4.4), P(2.2, .75, 1.6)];       // deux tasses
const S12A = morbit(10, 19.5, 3.4, P(0, 3.4, -1.0)), S12B = morbit(6, 24.0, 3.6, P(0, 3.85, -1.0));     // neige, allumage, puis recul : toute la roue de lumière
const S13A = [P(7.2, 2.3, 8.9), P(1.1, 1.9, .1)], S13B = [P(6.8, 2.1, 8.4), P(1.2, 1.7, .2)];            // la table, le moulin illuminé
const SHOTS = [
  { t0: 0, t1: 3.4, f: t => t < 1.3 ? mix(LOOP0, S1A, lin(0, 1.3, t)) : t < 2.2 ? mix(S1A, S1B, eInOut(lin(1.3, 2.2, t))) : mix(S1B, S1B2, lin(2.2, 3.4, t)) },
  { t0: 3.4, t1: 7.6, f: t => t < 6.0 ? mix(S2A, S2A2, lin(3.4, 6.0, t)) : cylm(S2A2, S2B, eInOut(lin(6.0, 6.9, t))) },
  { t0: 7.6, t1: 11.0, f: t => t < 9.2 ? mix(S3A, S3A2, lin(7.6, 9.2, t)) : mix(S3B, S3B2, lin(9.2, 11.0, t)) },
  { t0: 11.0, t1: 13.6, f: t => cylm(S4A, S4B, eInOut(lin(11.0, 13.6, t))) },
  { t0: 13.6, t1: 17.4, f: t => cylm(S5A, S5B, eInOut(lin(13.6, 17.4, t))) },
  { t0: 17.4, t1: 21.6, f: t => t < 18.75 ? mix(S6A, S6A2, lin(17.4, 18.75, t)) : mix(S6B, S6B2, lin(18.75, 21.6, t)) },
  { t0: 21.6, t1: 23.0, f: t => mix(S7A, S7A2, lin(21.6, 23.0, t)) },
  { t0: 23.0, t1: 31.6, f: t => t < 26.2 ? mix(S8A, S8A2, lin(23.0, 26.2, t)) : t < 29.0 ? mix(S8A2, S8B, eInOut(lin(26.2, 26.9, t))) : cylm(S8B, S8C, eInOut(lin(29.0, 30.0, t))) },
  { t0: 31.6, t1: 35.0, f: t => t < 33.6 ? mix(S9A, S9A2, lin(31.6, 33.6, t)) : mix(S9A2, S9B, eInOut(lin(33.6, 35.0, t))) },
  { t0: 35.0, t1: 41.0, f: t => t < 37.8 ? mix(S10A, S10A2, lin(35.0, 37.8, t)) : t < 39.5 ? mix(S10A2, S10B, eInOut(lin(37.8, 39.5, t))) : mix(S10B, S10B2, lin(39.5, 41.0, t)) },
  { t0: 41.0, t1: 47.0, f: t => t < 43.1 ? mix(S11A, S11A2, lin(41.0, 43.1, t)) : t < 45.4 ? mix(S11W, S11W2, lin(43.1, 45.4, t)) : mix(S11T, S11T2, lin(45.4, 47.0, t)) },
  { t0: 47.0, t1: 55.6, f: t => mix(S12A, S12B, eInOut(lin(47.0, 55.6, t))) },
  { t0: 55.6, t1: 58.4, f: t => mix(S13A, S13B, lin(55.6, 58.4, t)) },
  { t0: 58.4, t1: DUR + 1, f: t => cylm(S13B, LOOP0, eInOut(lin(58.4, DUR, t))) },
];
SH.SHOTS = SHOTS;
cutEvents(SHOTS);
function shake(t) {
  let x = 0, y = 0;
  for (const [t0, a] of SHAKES) if (t >= t0 && t < t0 + .6) { const d = t - t0, e = a * Math.exp(-d * 9); x += e * Math.sin(d * 2 * Math.PI * 13); y += e * Math.cos(d * 2 * Math.PI * 11); }
  return [x, y];
}
const DAYS = [[0, 1], [1.4, 2], [3.5, 3], [6.0, 4], [7.6, 5], [11.0, 6], [13.6, 7], [15.4, 8], [17.4, 9], [18.8, 10], [19.7, 11], [21.6, 12], [23.0, 13], [26.3, 14], [29.0, 15], [32.2, 16], [35.0, 17], [37.9, 18], [40.6, 19], [43.5, 20]];

// ambiances pour sfx6.py : courbes [t, gain] et instants
Object.assign(META, {
  title: "UN MOULIN ABANDONNÉ → MAISON D'HIVER",
  amb: {
    vent: [[0, .7], [10.6, .6], [11.6, .3], [31.0, .3], [32.2, .6], [35.0, .5], [36.5, .32], [45, .35], [50, .2], [DUR + .5, .18]],
    corbeaux: [0.15, 2.6, 5.4, 9.1],
    oiseaux: [12.4, 15.0, 18.9, 25.6, 29.1, 36.2, 40.3],
    chouette: [55.4, 60.2],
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
const ALL = ["m0_blockout", "m1_ruine", "m2_tour", "m3_ailes", "m4_jardin", "m5_nuit"];
const want = (new URLSearchParams(location.search).get("mods") || "").split(",").filter(Boolean);
const MODS = [];
for (const name of ALL) {
  if (want.length && !want.some(w => name.startsWith(w))) continue;
  if (name.startsWith("m0") && !want.some(w => name.startsWith(w))) continue;
  try { const m = await import(`./ep6/${name}.js`); m.build?.(); MODS.push({ name, m, err: false }); }
  catch (e) { console.error(`[ep6] module ${name} : ${e.stack || e.message}`); }
}
for (const o of MODS) { try { o.m.link?.(); } catch (e) { console.error(`[ep6] link ${o.name} : ${e.message}`); } }

// ---------------------------------------------------------------- image à l'instant t
window.renderAt = function (t) {
  const night = nightK(t), snow = snowK(t);
  skyU.top.value.copy(colAt(SKY.top, t)); skyU.bot.value.copy(colAt(SKY.bot, t));
  skyU.glow.value.copy(C(0xff8a3a)).multiplyScalar(sm(45.6, 47, t) * (1 - sm(48.4, 50, t)) * .6);
  sun.color.copy(colAt(SKY.sunC, t));
  sun.intensity = numAt([[0, 1.25], [10.6, 1.25], [11.8, 2.8], [44.6, 2.8], [46.4, 2.0], [48.8, 1.0], [51, .3]], t);
  const low = sm(44.6, 48.2, t);
  sun.position.set(lerp(9, 13, low), lerp(15, 6.5, low) + 9 * night, lerp(11, 5, low)); sun.target.position.set(0, 1, 0);
  hemi.color.copy(colAt(SKY.hemiS, t)); hemi.intensity = numAt([[0, 1.0], [11.8, 1.15], [45, 1.15], [48.8, .8], [51, .34]], t);
  bloom.strength = lerp(.2, .55, night);
  cloudMat.color.copy(C(0xffffff).lerp(C(0x8a96a6), (1 - sm(10.6, 11.8, t)) * .7).lerp(C(0x3a4466), night));
  cloudMat.visible = false;   // nuages low-poly = « rochers volants » derrière un sujet aussi haut : ciel en dégradé seul
  updClouds(t);
  lawnMat.color.copy(AUT.clone().lerp(LAWN, sm(10.6, 11.8, t))).lerp(SNOW, snow);
  tuftMat.color.copy(C(0xa59a62).lerp(C(0x8aa65a), sm(10.6, 11.8, t))).lerp(SNOW, snow * .85);

  for (const o of MODS) {
    try { o.m.update?.(t); }
    catch (e) { if (!o.err) { console.error(`[ep6] update ${o.name} @${t} : ${e.stack || e.message}`); o.err = true; } }
  }
  updItems(t);
  setDay(DAYS, t);

  camAt(SHOTS, t);
  const [sx, sy] = shake(t); camera.position.x += sx; camera.position.y += sy;
  composer.render();
};

window.renderAt(0);
window.__ready = true;
