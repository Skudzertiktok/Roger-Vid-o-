// Épisode 14 : un vieux hangar à bateaux devient une maison au bord du lac (copie de scene13.js, été, étang + ponton + barque dans ep14/m7_lac.js) (diorama 3D, rendu image par image).
// Intégrateur : île, pelouse, rochers, touffes, sapins, socle en pierre de la grange, doublure intérieure, caméra, ciel,
// compteur, et chargement des modules d'actes :
//   ep7/m1_ruine.js     (0 → 11)     porte qui s'écrase, tôles rouillées, foin, ronces, charrette, bidons, vieilles planches → benne ; haute pression
//   ep7/m2_grange.js    (0 → 21.6)   charpente (redressée), bardage rouge, toit neuf en tôle, rives blanches
//   ep7/m3_baie.js      (21.6 → 35)  rail, baie vitrée géante, porte coulissante (HÉROS)
//   ep7/m4_terrasse.js  (35 → 46.6)  terrasse, poêle + fumée, bûches, banc, tonneau, guirlande, couronne, lanterne, tasses
//   ep7/m5_nuit.js      (45 → 62.5)  neige, allumage, fin en boucle
import {
  THREE, scene, camera, composer, bloom, W, H, skyU, sun, hemi, cloudMat, makeClouds, updClouds,
  M, mk, box, cyl, group, jit, pine, island, instanced, dummy, camAt, cutEvents, setTitle, setDay, updItems, META,
  lerp, sm, lin, eInOut, hr, R, setSeed, V, C, colAt, numAt,
} from "./core.js";
import { CAN, DUR, ISL, PINES, B, X0, X1, Z0, Z1, OV, SLOPE, RAFTER, gableY, OPEN, COL, SH, DEG, SHAKES, nightK, snowK, leanK, T } from "./ep14/layout.js";

window.DUR = DUR;
setTitle("VIEUX HANGAR À BATEAUX", "→ MAISON DU LAC");
document.querySelector("#title .l1").style.fontSize = "62px";
setSeed(141);
camera.setViewOffset(W, H, 0, -211, W, H);
camera.far = 600; camera.updateProjectionMatrix();

// ---------------------------------------------------------------- île, pelouse, rochers, touffes, sapins
const isl = island(ISL, { top: COL.autumn, soil: COL.soil, rock: COL.rock, pebble: COL.pebble });
const lawnMat = isl.topMat; SH.lawnMat = lawnMat;
SH.rimRocks = [];
const rimMat = M(COL.rimRock); SH.rimMat = rimMat;
for (let i = 0; i < 26; i++) {
  const a = i / 26 * Math.PI * 2 + R(-.08, .08), r = R(5.55, 5.85), s = R(.28, .5);
  const m = mk(jit(new THREE.IcosahedronGeometry(s, 0), .07), rimMat, Math.sin(a) * r, .02, Math.cos(a) * r);
  m.scale.y = R(.5, .75); m.rotation.y = R(0, 6);
  SH.rimRocks.push({ x: m.position.x, y: .02 + s * m.scale.y, z: m.position.z, r: s, mesh: m });
}
const tuftMat = M(0xa59a62); SH.tuftMat = tuftMat;
for (let i = 0; i < 40; i++) {
  const a = R(0, Math.PI * 2), r = R(2.6, 5.3), x = Math.sin(a) * r, z = Math.cos(a) * r;
  if (x > X0 - .9 && x < X1 + .9 && z > Z0 - .6 && z < Z1 + 2.4) continue;   // grange et terrasse
  if (Math.hypot(x + 3.45, z - 1.7) < 1.3) continue;
  if (((x + 2.2) / 2.05) ** 2 + ((z - 3.65) / 1.3) ** 2 < 1) continue;   // étang (m7_lac)
  if (x > CAN.x0 - .3 && x < CAN.x1 + .4 && z > CAN.z0 - .4 && z < CAN.z1 + .5) continue;      // auvent
  if (Math.hypot(x - 2.65, z - 2.0) < .6) continue;                          // benne
  const g = group(x, 0, z);
  for (let k = 0; k < 3; k++) { const c = mk(new THREE.ConeGeometry(.04, R(.22, .36), 4), tuftMat, R(-.07, .07), .12, R(-.07, .07), g); c.rotation.set(R(-.3, .3), 0, R(-.3, .3)); c.castShadow = false; }
}
SH.pines = PINES.map(([x, z, s]) => pine(x, z, s));
makeClouds(8);
cloudMat.transparent = true;

// ---------------------------------------------------------------- groupe « de travers » : la vieille grange penche
// (cisaillement x += k·y), redressée par m2 (leanK). m1 (vieux bardage, vieux toit, vieille porte) et m2 (charpente) y vivent.
const lean = new THREE.Group(); lean.matrixAutoUpdate = false; scene.add(lean); SH.lean = lean;
function setLean(t) { lean.matrix.makeShear(0, 0, leanK(t), 0, 0, 0); lean.matrixWorldNeedsUpdate = true; }
setLean(0); lean.updateMatrixWorld(true);

// ---------------------------------------------------------------- socle en pierre de la grange
// SH.plinthMat : sale (COL.stoneDirty) ; m1 le nettoie au jet (T.wash0 → T.wash1).
const plinthMat = M(COL.stoneDirty); SH.plinthMat = plinthMat;
{
  const h = B.plinth, t = .22;
  const parts = [[B.w + .1, t, B.x, Z0 + t / 2 - .05], [t, B.d + .1, X0 + t / 2 - .05, B.z], [t, B.d + .1, X1 - t / 2 + .05, B.z],
    [(B.w - OPEN.w) / 2 + .05, t, X0 + (B.w - OPEN.w) / 4 - .025, Z1 - t / 2 + .05], [(B.w - OPEN.w) / 2 + .05, t, X1 - (B.w - OPEN.w) / 4 + .025, Z1 - t / 2 + .05]];
  for (const [w, d, x, z] of parts) mk(jit(new THREE.BoxGeometry(w, h, d, Math.max(1, Math.round(w * 3)), 1, Math.max(1, Math.round(d * 3))), .012), plinthMat, x, h / 2, z);
  // seuil de l'ouverture et plancher (terre battue → parquet, m2/m3 changent la couleur)
  const floorMat = M(0x5a4a38); SH.floorMat = floorMat;
  SH.floor = mk(new THREE.BoxGeometry(B.w - .2, .04, B.d - .2), floorMat, B.x, h - .02, B.z);
}
// Doublure intérieure (lambris clair) : murs et rampants vus par la baie. Visible quand la grange est fermée (T.clad1).
{
  const lin = M(COL.interior, { side: THREE.DoubleSide }); SH.liningMat = lin;
  const g = group(); SH.lining = g;
  const back = new THREE.Shape(); back.moveTo(X0 + .08, B.plinth); back.lineTo(X1 - .08, B.plinth); back.lineTo(X1 - .08, B.hw - .05); back.lineTo(B.x, B.ridge - .12); back.lineTo(X0 + .08, B.hw - .05); back.closePath();
  const bk = mk(new THREE.ShapeGeometry(back), lin, 0, 0, Z0 + .09, g); bk.castShadow = false;
  for (const s of [-1, 1]) {
    const sd = mk(new THREE.PlaneGeometry(B.d - .18, B.hw - B.plinth), lin, B.x + s * (B.w / 2 - .09), (B.hw + B.plinth) / 2, B.z, g);
    sd.rotation.y = -s * Math.PI / 2; sd.castShadow = false;
    const rf = mk(new THREE.PlaneGeometry(RAFTER - .1, B.d - .18), lin, B.x + s * B.w / 4, (B.hw + B.ridge) / 2 - .1, B.z, g);
    rf.rotation.set(-Math.PI / 2, 0, 0); rf.rotateOnWorldAxis(new THREE.Vector3(0, 0, 1), -s * SLOPE); rf.castShadow = false;
  }
  g.visible = false;
}

// ---------------------------------------------------------------- caméra : plans successifs
const P = (x, y, z) => V(x, y, z);
const borbit = (thd, Rr, y, tg) => [P(B.x + Rr * Math.sin(thd * DEG), y, B.z + Rr * Math.cos(thd * DEG)), tg];
const orbit = (thd, Rr, y, tg) => [P(Rr * Math.sin(thd * DEG), y, Rr * Math.cos(thd * DEG)), tg];
const mix = (a, b, k) => [a[0].clone().lerp(b[0], k), a[1].clone().lerp(b[1], k)];
const cylm = (a, b, k, c = P(B.x, 0, B.z)) => {
  const ax = a[0].x - c.x, az = a[0].z - c.z, bx = b[0].x - c.x, bz = b[0].z - c.z;
  const ta = Math.atan2(ax, az), tb = Math.atan2(bx, bz), ra = Math.hypot(ax, az), rb = Math.hypot(bx, bz), th = lerp(ta, tb, k), rr = lerp(ra, rb, k);
  return [P(c.x + rr * Math.sin(th), lerp(a[0].y, b[0].y, k), c.z + rr * Math.cos(th)), a[1].clone().lerp(b[1], k)];
};
const LOOP0 = borbit(16, 17.5, 5.0, P(.2, 1.85, -1.0));             // image 0 et dernière image (boucle)
const S1A = borbit(12, 14.5, 3.6, P(0, 1.55, -.6));                    // la vieille porte s'écrase (0.95)
const S1B = borbit(24, 16.0, 9.0, P(0, 3.0, -1.3)), S1B2 = borbit(32, 15.6, 8.8, P(0, 3.0, -1.3));   // tôles arrachées
const S2A = orbit(-22, 16.5, 5.0, P(-1.6, 1.0, .1)), S2A2 = orbit(-14, 16.0, 4.8, P(-1.4, 1.0, 0));   // débris → benne
const S2B = borbit(-24, 15.0, 3.5, P(-.4, 1.8, -.9)), S2B2 = borbit(-10, 14.6, 3.5, P(-.3, 1.8, -.9)); // vieilles planches
const S3A = borbit(26, 13.5, 2.8, P(.2, 1.6, -.8)), S3A2 = borbit(18, 13.2, 2.8, P(.2, 1.6, -.8));     // haute pression
const S4A = borbit(10, 19.5, 5.6, P(1.4, 1.7, -1.0)), S4B = borbit(30, 19.0, 5.2, P(1.5, 1.7, -1.0));      // l'auvent neuf
const S5A = borbit(-34, 15.0, 3.2, P(0, 2.0, -1.0)), S5B = borbit(-6, 14.6, 3.2, P(0, 2.0, -1.0));     // bardage
const S6A = borbit(30, 15.5, 8.8, P(0, 3.2, -1.3)), S6B = borbit(48, 15.0, 8.2, P(0, 3.2, -1.3));      // toit
const S7A = borbit(6, 13.0, 2.8, P(0, 2.0, -.4)), S7A2 = borbit(2, 12.6, 2.7, P(0, 2.0, -.4));        // rail, encadrement
const S8A = borbit(0, 14.0, 3.0, P(0, 2.1, -.4)), S8A2 = borbit(0, 12.6, 2.6, P(0, 1.9, -.3));      // la baie descend
const S8B = borbit(-14, 12.4, 2.4, P(0, 1.8, -.2)), S8B2 = borbit(-8, 12.0, 2.4, P(0, 1.8, -.2));   // les vantaux
const S9A = borbit(0, 10.6, 1.5, P(0, 1.75, .2)), S9A2 = borbit(0, 9.9, 1.5, P(0, 1.75, .2));       // HÉROS : ça glisse
const S10A = borbit(-14, 13.5, 3.6, P(-.8, 1.0, .6)), S10A2 = borbit(-24, 12.6, 3.2, P(-1.0, .9, .8));     // terrasse, bain en bois qui se remplit
const S10B = borbit(-38, 12.0, 2.8, P(-1.4, 1.2, -.5)), S10B2 = borbit(-28, 11.6, 2.8, P(-1.1, 1.2, -.3)); // bûches, banc
const S11A = [P(.6, 1.7, 9.2), P(-2.3, .35, 3.4)], S11A2 = [P(.2, 1.55, 8.4), P(-2.4, .4, 3.5)];    // ép. 14 : l'étang, le ponton, la barque tombe à l'eau
const S11W = borbit(14, 10.0, 2.6, P(.3, 2.1, .3)), S11W2 = borbit(18, 9.6, 2.5, P(.4, 2.0, .3));      // couronne, lanterne
const S11T = [P(2.0, 2.0, 5.6), P(.3, 1.0, Z1 + 1.0)], S11T2 = [P(1.85, 1.9, 5.3), P(.3, 1.0, Z1 + 1.0)];   // deux tasses
const S12A = borbit(18, 16.0, 3.4, P(1.55, 1.9, -.6)), S12B = borbit(12, 19.5, 3.8, P(1.7, 2.0, -.8));     // neige, allumage
const S13A = [P(-4.9, 2.0, 9.0), P(-.6, 1.1, 1.2)], S13B = [P(-4.4, 1.9, 8.4), P(-.5, 1.1, 1.0)];   // ép. 14 : étang + barque au premier plan          // la terrasse illuminée
const SHOTS = [
  { t0: 0, t1: 3.6, f: t => t < 1.3 ? mix(LOOP0, S1A, lin(0, 1.3, t)) : t < 2.1 ? mix(S1A, S1B, eInOut(lin(1.3, 2.1, t))) : mix(S1B, S1B2, lin(2.1, 3.6, t)) },
  { t0: 3.6, t1: 9.0, f: t => t < 6.0 ? mix(S2A, S2A2, lin(3.6, 6.0, t)) : t < 6.6 ? cylm(S2A2, S2B, eInOut(lin(6.0, 6.6, t))) : mix(S2B, S2B2, lin(6.6, 9.0, t)) },
  { t0: 9.0, t1: 11.0, f: t => mix(S3A, S3A2, lin(9.0, 11.0, t)) },
  { t0: 11.0, t1: 14.2, f: t => cylm(S4A, S4B, eInOut(lin(11.0, 14.2, t))) },
  { t0: 14.2, t1: 17.6, f: t => cylm(S5A, S5B, eInOut(lin(14.2, 17.6, t))) },
  { t0: 17.6, t1: 21.6, f: t => cylm(S6A, S6B, eInOut(lin(17.6, 21.6, t))) },
  { t0: 21.6, t1: 24.2, f: t => mix(S7A, S7A2, lin(21.6, 24.2, t)) },
  { t0: 24.2, t1: 28.3, f: t => mix(S8A, S8A2, eInOut(lin(24.2, 28.3, t))) },
  { t0: 28.3, t1: 31.6, f: t => mix(S8B, S8B2, lin(28.3, 31.6, t)) },
  { t0: 31.6, t1: 35.0, f: t => mix(S9A, S9A2, lin(31.6, 35.0, t)) },
  { t0: 35.0, t1: 38.6, f: t => cylm(S10A, S10A2, lin(35.0, 38.6, t)) },
  { t0: 38.6, t1: 41.2, f: t => cylm(S10B, S10B2, lin(38.6, 41.2, t)) },
  { t0: 41.2, t1: 43.3, f: t => mix(S11A, S11A2, lin(41.2, 43.3, t)) },
  { t0: 43.3, t1: 45.6, f: t => mix(S11W, S11W2, lin(43.3, 45.6, t)) },
  { t0: 45.6, t1: 47.4, f: t => mix(S11T, S11T2, lin(45.6, 47.4, t)) },
  { t0: 47.4, t1: 55.6, f: t => mix(S12A, S12B, eInOut(lin(47.4, 55.6, t))) },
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
const DAYS = [[0, 1], [1.4, 2], [3.6, 3], [6.0, 4], [9.0, 5], [11.0, 6], [12.6, 7], [14.2, 8], [15.8, 9], [17.6, 10], [19.4, 11], [21.6, 12], [24.4, 13], [28.4, 14], [32.4, 15], [35.0, 16], [38.6, 17], [41.2, 18], [43.4, 19]];

Object.assign(META, {
  title: "UN VIEUX HANGAR À BATEAUX → MAISON DU LAC",
  amb: {
    vent: [[0, .7], [10.6, .6], [11.6, .3], [45, .35], [50, .2], [DUR + .5, .18]],
    corbeaux: [0.15, 2.9, 5.6, 8.6],
    oiseaux: [12.4, 15.6, 19.2, 25.0, 29.4, 36.2, 40.6],
    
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
const FLOOR0 = C(0x5a4a38), FLOOR1 = C(COL.floor);

// ---------------------------------------------------------------- modules d'actes
const ALL = ["m1_ruine", "m2_grange", "m3_baie", "m4_terrasse", "m5_nuit", "m6_auvent", "m7_lac"];
const want = (new URLSearchParams(location.search).get("mods") || "").split(",").filter(Boolean);
const MODS = [];
for (const name of ALL) {
  if (want.length && !want.some(w => name.startsWith(w))) continue;
  try { const m = await import(`./ep14/${name}.js`); m.build?.(); MODS.push({ name, m, err: false }); }
  catch (e) { console.error(`[ep14] module ${name} : ${e.stack || e.message}`); }
}
for (const o of MODS) { try { o.m.link?.(); } catch (e) { console.error(`[ep14] link ${o.name} : ${e.message}`); } }

window.renderAt = function (t) {
  const night = nightK(t), snow = snowK(t);
  skyU.top.value.copy(colAt(SKY.top, t)); skyU.bot.value.copy(colAt(SKY.bot, t));
  skyU.glow.value.copy(C(0xff8a3a)).multiplyScalar(sm(45.6, 47, t) * (1 - sm(48.4, 50, t)) * .6);
  sun.color.copy(colAt(SKY.sunC, t));
  sun.intensity = numAt([[0, 1.25], [10.6, 1.25], [11.8, 2.8], [44.6, 2.8], [46.4, 2.0], [48.8, 1.0], [51, .3]], t);
  const low = sm(44.6, 48.2, t);
  sun.position.set(lerp(9, 13, low), lerp(15, 6.5, low) + 9 * night, lerp(11, 5, low)); sun.target.position.set(0, 1, 0);
  hemi.color.copy(colAt(SKY.hemiS, t)); hemi.intensity = numAt([[0, 1.0], [11.8, 1.15], [45, 1.15], [48.8, .8], [51, .34]], t);
  bloom.strength = lerp(.2, .6, night);
  cloudMat.visible = false;
  updClouds(t);
  lawnMat.color.copy(AUT.clone().lerp(LAWN, sm(10.6, 11.8, t))).lerp(SNOW, snow);
  tuftMat.color.copy(C(0xa59a62).lerp(C(0x8aa65a), sm(10.6, 11.8, t))).lerp(SNOW, snow * .85);
  rimMat.color.copy(C(COL.rimRock)).lerp(SNOW, snow * .55);
  SH.floorMat.color.copy(FLOOR0).lerp(FLOOR1, sm(T.trim - .4, T.trim + .4, t));
  SH.lining.visible = t >= T.clad1;

  setLean(t);
  for (const o of MODS) {
    try { o.m.update?.(t); }
    catch (e) { if (!o.err) { console.error(`[ep14] update ${o.name} @${t} : ${e.stack || e.message}`); o.err = true; } }
  }
  updItems(t);
  setDay(DAYS, t);

  camAt(SHOTS, t);
  const [sx, sy] = shake(t); camera.position.x += sx; camera.position.y += sy;
  composer.render();
};

window.renderAt(0);
window.__ready = true;
