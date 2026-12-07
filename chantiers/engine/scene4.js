// Épisode 4 : une serre abandonnée devient un jardin d'hiver (diorama 3D, rendu image par image).
// Ce fichier (intégrateur) construit le décor commun (île, pelouse, rochers, touffes, sapins, muret de briques, sol de la serre,
// pluie fine du début), la caméra, le ciel, le compteur, et charge les 5 modules d'actes :
//   ep4/m1_ruine.js   (0 → 11)     vitre qui glisse et éclate, ronces au sécateur, souche arrachée, bric-à-brac, souffleur, dépose des vitres
//   ep4/m2_cadre.js   (11 → 22)    armature (vieille puis neuve) : ponceuse, briques à la brosse, peinture vert sauge au pinceau
//   ep4/m3_vitres.js  (22 → 35)    56 vitres neuves, mastic, mousse et raclette, crête de faîtage
//   ep4/m4_jardin.js  (35 → 45.4)  porte, bacs, terreau, plantes, citronnier, poêle, table, tapis, pas japonais, guirlandes
//   ep4/m5_nuit.js    (45 → 62.5)  neige, poêle allumé, fumée, lumières, fin en boucle
// Chaque module exporte build() (construit, une fois), update(t) (pure fonction de t) et éventuellement link().
import {
  THREE, scene, camera, composer, bloom, W, H, skyU, sun, hemi, cloudMat, makeClouds, updClouds,
  M, mk, cyl, group, jit, pine, island, instanced, dummy, camAt, cutEvents, setTitle, setDay, updItems, META,
  lerp, sm, lin, eInOut, hr, R, setSeed, V, C, colAt, numAt,
} from "./core.js";
import { DUR, ISL, PINES, GH, DOOR, COL, SH, DEG, SHAKES, nightK, snowK, rainK, T } from "./ep4/layout.js";

window.DUR = DUR;
setTitle("UNE SERRE ABANDONNÉE", "→ JARDIN D'HIVER");
setSeed(41);
camera.setViewOffset(W, H, 0, -211, W, H);   // cadre décalé vers le bas : le sujet passe sous le titre et le compteur
camera.far = 600; camera.updateProjectionMatrix();

// ---------------------------------------------------------------- île, pelouse, rochers, touffes
const isl = island(ISL, { top: COL.autumn, soil: COL.soil, rock: COL.rock, pebble: COL.pebble });
const lawnMat = isl.topMat; SH.lawnMat = lawnMat;
SH.rimRocks = [];
const rimMat = M(COL.rimRock);
for (let i = 0; i < 24; i++) {
  const a = i / 24 * Math.PI * 2 + R(-.08, .08), r = R(5.15, 5.45), s = R(.28, .5);
  const m = mk(jit(new THREE.IcosahedronGeometry(s, 0), .07), rimMat, Math.sin(a) * r, .02, Math.cos(a) * r);
  m.scale.y = R(.5, .75); m.rotation.y = R(0, 6);
  SH.rimRocks.push({ x: m.position.x, y: .02 + s * m.scale.y, z: m.position.z, r: s, mesh: m });
}
// touffes d'herbe sèche (à l'écart de la serre, du chemin et de la benne)
const tuftMat = M(0xa59a62); SH.tuftMat = tuftMat;
SH.tufts = [];
for (let i = 0; i < 26; i++) {
  const a = R(0, Math.PI * 2), r = R(2.9, 4.9), x = Math.sin(a) * r, z = Math.cos(a) * r;
  if (Math.abs(x) < .7 && z > 1.8) continue;            // chemin de la porte
  if (x > 1.9 && x < 3.9 && z > -1.6 && z < 1.6) continue;   // benne et bac à verre
  const g = group(x, 0, z);
  for (let k = 0; k < 3; k++) { const c = mk(new THREE.ConeGeometry(.04, R(.22, .36), 4), tuftMat, R(-.07, .07), .12, R(-.07, .07), g); c.rotation.set(R(-.3, .3), 0, R(-.3, .3)); c.castShadow = false; }
  SH.tufts.push(g);
}
// sapins
SH.pines = PINES.map(([x, z, s]) => pine(x, z, s));
makeClouds(8);
cloudMat.transparent = true;

// ---------------------------------------------------------------- muret de briques (y 0 → 0.4) et sol de la serre
// noyau de mortier + briques en InstancedMesh (couleur par brique ; SH.brickMat.color = teinte sale → blanche, pilotée par m2)
const mortarMat = M(COL.mortar); SH.mortarMat = mortarMat;
const brickMat = M(0xffffff, { roughness: .95 }); brickMat.color.set(COL.brickDirty); SH.brickMat = brickMat;
const WALLS = [   // segments du muret : [xa, za, xb, zb]
  [GH.x1, GH.z0, GH.x1, GH.z1], [GH.x0, GH.z0, GH.x0, GH.z1], [GH.x0, GH.z0, GH.x1, GH.z0],
  [GH.x0, GH.z1, DOOR.x0, GH.z1], [DOOR.x1, GH.z1, GH.x1, GH.z1],
];
const BW = .2, BH = .068, BD = .17, ROWS = 5, PITCH = .075;
const bricks = [];
for (const [xa, za, xb, zb] of WALLS) {
  const L = Math.hypot(xb - xa, zb - za), ang = Math.atan2(xb - xa, zb - za), cx = (xa + xb) / 2, cz = (za + zb) / 2;
  const core = mk(new THREE.BoxGeometry(.14, .4, L + .14), mortarMat, cx, .2, cz); core.rotation.y = ang;
  const cap = mk(new THREE.BoxGeometry(.19, .035, L + .19), mortarMat, cx, .4 - .0175 + .004, cz); cap.rotation.y = ang;
  for (let r = 0; r < ROWS; r++) {
    const n = Math.round((L + .14) / (BW + .012)), off = r % 2 ? .5 : 0;
    for (let i = 0; i < n + (r % 2 ? 0 : 0); i++) {
      const s = ((i + off) / n - .5) * (L + .14) + (BW + .012) / 2 - (r % 2 ? (BW + .012) / 2 : 0);
      if (Math.abs(s) > (L + .14) / 2 - BW / 2 + .001) continue;
      bricks.push({ x: cx + Math.sin(ang) * s, y: .04 + r * PITCH, z: cz + Math.cos(ang) * s, ry: ang, c: COL.bricks[Math.floor(R(0, 5))] });
    }
  }
}
const brickIM = new THREE.InstancedMesh(new THREE.BoxGeometry(BD, BH, BW), brickMat, bricks.length);
brickIM.castShadow = true; brickIM.receiveShadow = true; scene.add(brickIM);
bricks.forEach((b, i) => {
  dummy.position.set(b.x, b.y, b.z); dummy.rotation.set(0, b.ry, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
  brickIM.setMatrixAt(i, dummy.matrix); brickIM.setColorAt(i, C(b.c).offsetHSL(0, 0, R(-.03, .03)));
});
SH.brickIM = brickIM;
// sol intérieur : dalles
const floorMat = M(COL.floor); SH.floorMat = floorMat;
mk(new THREE.BoxGeometry(GH.x1 * 2 - .1, .04, GH.z1 * 2 - .1), floorMat, 0, .02, 0).castShadow = false;
mk(new THREE.BoxGeometry(.8, .04, .2), floorMat, 0, .02, GH.z1 + .02).castShadow = false;   // seuil de la porte

// ---------------------------------------------------------------- pluie fine du début (0 → 11)
const RAIN_N = 170, rainMat = new THREE.MeshBasicMaterial({ color: 0xc8d2da, transparent: true, opacity: .45, depthWrite: false });
const rain = instanced(new THREE.BoxGeometry(.009, .3, .009), rainMat, RAIN_N); rain.renderOrder = 3;
const rainD = []; for (let i = 0; i < RAIN_N; i++) { const a = R(0, Math.PI * 2), r = Math.sqrt(R(0, 1)) * 5.4; rainD.push({ x: Math.sin(a) * r, z: Math.cos(a) * r, ph: R(0, 1), sp: R(7, 9) }); }
function updRain(t) {
  const k = rainK(t);
  if (k <= .001) { rain.count = 0; return; }
  rain.count = RAIN_N; rainMat.opacity = .45 * k;
  rainD.forEach((d, i) => {
    const y = 9 - ((t * d.sp / 9 + d.ph) % 1) * 9.2;
    dummy.position.set(d.x + y * .06, y, d.z); dummy.rotation.set(0, 0, .06); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); rain.setMatrixAt(i, dummy.matrix);
  });
  rain.instanceMatrix.needsUpdate = true;
}

// ---------------------------------------------------------------- caméra : plans successifs
const P = (x, y, z) => V(x, y, z);
const orbit = (thd, Rr, y, tg) => [P(Rr * Math.sin(thd * DEG), y, Rr * Math.cos(thd * DEG)), tg];
const mix = (a, b, k) => [a[0].clone().lerp(b[0], k), a[1].clone().lerp(b[1], k)];
const cylm = (a, b, k) => {   // interpolation en coordonnées cylindriques autour de l'axe y
  const ta = Math.atan2(a[0].x, a[0].z), tb = Math.atan2(b[0].x, b[0].z), ra = Math.hypot(a[0].x, a[0].z), rb = Math.hypot(b[0].x, b[0].z);
  const th = lerp(ta, tb, k), rr = lerp(ra, rb, k);
  return [P(rr * Math.sin(th), lerp(a[0].y, b[0].y, k), rr * Math.cos(th)), a[1].clone().lerp(b[1], k)];
};
const LOOP = orbit(34, 14.2, 6.0, P(0, 1.45, 0));            // cadre de la dernière image (boucle TikTok)
const LOOP0 = orbit(31, 11.9, 4.8, P(.3, 1.45, .45));        // image 0 : plus près (l'accroche se lit sur téléphone)
const S1B = orbit(18, 7.4, 2.9, P(.5, 1.35, 1.2));           // sécateur dans les ronces (porte et coin avant droit)
const S2A = orbit(8, 8.2, 2.6, P(.1, 1.0, 1.3)), S2B = orbit(48, 9.8, 3.4, P(1.8, .9, -.1));
const S3A = orbit(38, 10.6, 6.2, P(.35, 1.6, .1)), S3B = orbit(62, 10.2, 5.0, P(.9, 1.2, .4));
const S4A = [P(5.3, 1.75, 2.9), P(1.4, 1.2, 1.2)], S4B = [P(5.0, 1.65, -.9), P(1.4, 1.15, -.9)];
const S4C = [P(4.1, .55, 1.6), P(1.4, .25, .4)];
const S5A = orbit(14, 6.2, 1.9, P(.2, 1.4, 2.0)), S5B = [P(5.1, 2.0, 2.1), P(1.4, 1.2, .3)], S5C = [P(5.6, 4.2, 1.6), P(.8, 2.35, -.2)];
const WIDE = orbit(28, 12.2, 5.0, P(0, 1.5, 0));
const S7A = orbit(16, 11.0, 4.6, P(0, 1.55, .2)), S7B = orbit(62, 10.2, 5.6, P(.3, 1.6, 0));
const S8A = [P(3.6, 1.5, 4.6), P(1.2, 1.15, 1.8)], S8B = [P(2.4, 1.6, 4.9), P(.9, 1.2, 2.0)], S8C = [P(4.9, 1.7, 2.6), P(1.4, 1.25, .8)];
const S8R4 = [P(4.9, 1.7, 3.4), P(1.4, 1.25, 1.6)];   // passe de raclette sur la colonne R.4 (31.12 → 31.42)
const S9A = [P(2.2, 3.9, 4.6), P(0, 3.0, 1.6)], S9B = orbit(24, 9.0, 4.4, P(0, 1.8, 0));
const S10A = orbit(6, 5.6, 1.7, P(0, 1.0, 2.0)), S10B = orbit(42, 5.4, 7.8, P(.1, .4, -.3));
const S11A = orbit(30, 7.2, 3.4, P(-.1, .7, -.3)), S11B = orbit(14, 8.6, 2.4, P(0, .9, 1.6));
const S12A = orbit(38, 14.4, 5.0, P(0, 1.5, 0)), S12B = orbit(28, 9.2, 3.0, P(0, 1.35, .3));
const SHOTS = [
  { t0: 0, t1: 4.6, f: t => t < 1.25 ? mix(LOOP0, orbit(29, 11.0, 4.4, P(.4, 1.4, .55)), lin(0, 1.25, t)) : mix(orbit(29, 11.0, 4.4, P(.4, 1.4, .55)), S1B, eInOut(lin(1.25, 2.4, t))) },
  { t0: 4.6, t1: 7.6, f: t => t < 5.8 ? mix(S2A, orbit(10, 8.6, 2.8, P(.2, 1.1, 1.6)), lin(4.6, 5.8, t)) : cylm(orbit(10, 8.6, 2.8, P(.2, 1.1, 1.6)), S2B, eInOut(lin(5.8, 7.2, t))) },
  { t0: 7.6, t1: 11.0, f: t => cylm(S3A, S3B, eInOut(lin(7.6, 11.0, t))) },
  { t0: 11.0, t1: 15.4, f: t => t < 14.0 ? mix(S4A, S4B, eInOut(lin(11.0, 14.0, t))) : mix(S4B, S4C, eInOut(lin(14.0, 14.5, t))) },
  { t0: 15.4, t1: 21.2, f: t => {
    if (t < 16.6) return mix(S5A, orbit(18, 6.4, 2.0, P(.3, 1.4, 1.9)), lin(15.4, 16.6, t));
    if (t < 18.9) return mix(cylm(orbit(18, 6.4, 2.0, P(.3, 1.4, 1.9)), S5B, eInOut(lin(16.6, 17.3, t))), S5B, 0) ;
    return mix(S5B, S5C, eInOut(lin(18.9, 19.6, t)));
  } },
  { t0: 21.2, t1: 22.0, f: t => mix(orbit(30, 10.8, 4.4, P(0, 1.55, 0)), WIDE, lin(21.2, 22.0, t)) },
  { t0: 22.0, t1: 28.4, f: t => cylm(S7A, S7B, eInOut(lin(22.0, 28.4, t))) },
  { t0: 28.4, t1: 33.6, f: t => t < 29.6 ? mix(S8A, S8B, lin(28.4, 29.6, t)) : t < 31.2 ? mix(S8B, S8R4, eInOut(lin(30.92, 31.2, t))) : t < 31.75 ? mix(S8R4, S8C, eInOut(lin(31.45, 31.75, t))) : mix(S8C, [P(5.2, 1.8, 1.4), P(1.4, 1.3, .2)], lin(31.75, 33.6, t)) },
  { t0: 33.6, t1: 35.0, f: t => mix(S9A, S9B, eInOut(lin(34.1, 35.0, t))) },
  { t0: 35.0, t1: 41.4, f: t => t < 36.6 ? mix(S10A, orbit(8, 5.4, 1.8, P(0, 1.0, 2.0)), lin(35.0, 36.6, t)) : mix(S10B, orbit(52, 5.2, 7.5, P(.1, .4, -.4)), lin(36.6, 41.4, t)) },
  { t0: 41.4, t1: 45.4, f: t => t < 43.6 ? mix(S11A, orbit(40, 7.0, 3.2, P(-.2, .7, -.4)), lin(41.4, 43.6, t)) : mix(S11B, orbit(22, 8.9, 2.6, P(0, 1.0, 1.4)), lin(43.6, 45.4, t)) },
  { t0: 45.4, t1: 55.0, f: t => mix(S12A, S12B, eInOut(lin(45.4, 55.0, t))) },
  { t0: 55.0, t1: DUR + 1, f: t => cylm(S12B, LOOP, eInOut(lin(55.0, DUR, t))) },
];
SH.SHOTS = SHOTS;
cutEvents(SHOTS);
function shake(t) {
  let x = 0, y = 0;
  for (const [t0, a] of SHAKES) if (t >= t0 && t < t0 + .6) { const d = t - t0, e = a * Math.exp(-d * 9); x += e * Math.sin(d * 2 * Math.PI * 13); y += e * Math.cos(d * 2 * Math.PI * 11); }
  return [x, y];
}
const DAYS = [[0, 1], [1.2, 2], [4.6, 3], [7.6, 4], [11.0, 5], [14.1, 6], [15.4, 7], [18.9, 8], [22.0, 9], [25.2, 10], [28.4, 11], [30.4, 12], [33.6, 13], [35.0, 14], [38.6, 15], [41.4, 16], [43.6, 17], [47.0, 18]];

// ambiances pour sfx4.py : courbes [t, gain] et instants
Object.assign(META, {
  title: "UNE SERRE ABANDONNÉE → JARDIN D'HIVER",
  amb: {
    pluie: [[0, .9], [9.6, .8], [11, 0], [DUR + .5, 0]],
    vent: [[0, .45], [11, .3], [45, .35], [50, .22], [DUR + .5, .2]],
    oiseaux: [11.6, 13.0, 16.2, 19.8, 23.4, 26.0, 31.2, 36.8, 39.9, 43.0],
  },
});

// ---------------------------------------------------------------- ciel et lumière
const SKY = {
  top: [[0, 0x7d8b98], [10.4, 0x7d8b98], [11.6, 0x62a2d6], [45, 0x62a2d6], [46.5, 0x6a5a92], [48.8, 0x2a2f6a], [51, 0x0a1230]],
  bot: [[0, 0xbfc7cc], [10.4, 0xbfc7cc], [11.6, 0xdcedf6], [44.6, 0xdcedf6], [45.6, 0xf7c48a], [47, 0xf4a37c], [48.8, 0xd88a78], [51, 0x1b2a52]],
  sunC: [[0, 0xdfe4e8], [10.4, 0xdfe4e8], [11.6, 0xfff3e0], [44.6, 0xfff3e0], [45.6, 0xffd39a], [47.4, 0xff9a5a], [50, 0x8fa8ff]],
  hemiS: [[0, 0xcfd6dc], [11.6, 0xe6f0ff], [45, 0xe6f0ff], [47.4, 0xd8b8c8], [51, 0x4a5a88]],
};
const SNOW = C(COL.snow), LAWN = C(COL.lawn), AUT = C(COL.autumn);

// ---------------------------------------------------------------- modules d'actes
const ALL = ["m0_blockout", "m1_ruine", "m2_cadre", "m3_vitres", "m4_jardin", "m5_nuit"];
const want = (new URLSearchParams(location.search).get("mods") || "").split(",").filter(Boolean);
const MODS = [];
for (const name of ALL) {
  if (want.length && !want.some(w => name.startsWith(w))) continue;
  if (name.startsWith("m0") && !want.some(w => name.startsWith(w))) continue;
  try { const m = await import(`./ep4/${name}.js`); m.build?.(); MODS.push({ name, m, err: false }); }
  catch (e) { console.error(`[ep4] module ${name} : ${e.stack || e.message}`); }
}
for (const o of MODS) { try { o.m.link?.(); } catch (e) { console.error(`[ep4] link ${o.name} : ${e.message}`); } }

// ---------------------------------------------------------------- image à l'instant t
window.renderAt = function (t) {
  const night = nightK(t), snow = snowK(t);
  skyU.top.value.copy(colAt(SKY.top, t)); skyU.bot.value.copy(colAt(SKY.bot, t));
  skyU.glow.value.copy(C(0xff8a3a)).multiplyScalar(sm(45.6, 47, t) * (1 - sm(48.4, 50, t)) * .6);
  sun.color.copy(colAt(SKY.sunC, t));
  sun.intensity = numAt([[0, 1.25], [10.4, 1.25], [11.6, 2.8], [44.6, 2.8], [46.4, 2.0], [48.8, 1.0], [51, .3]], t);
  const low = sm(44.6, 48.2, t);
  sun.position.set(lerp(9, 13, low), lerp(15, 6.5, low) + 9 * night, lerp(11, 5, low)); sun.target.position.set(0, 1, 0);
  hemi.color.copy(colAt(SKY.hemiS, t)); hemi.intensity = numAt([[0, 1.0], [11.6, 1.15], [45, 1.15], [48.8, .8], [51, .25]], t);
  bloom.strength = lerp(.2, .55, night);
  cloudMat.color.copy(C(0xffffff).lerp(C(0x8a96a6), (1 - sm(10.4, 11.6, t)) * .7).lerp(C(0x3a4466), night));
  { const cf = t < 45.4 ? 1 : 0; cloudMat.opacity = cf; cloudMat.visible = cf > .01; }   // nuages retirés à la coupe de 45.4 (sinon gros blocs dans le plan du crépuscule)
  updClouds(t);
  lawnMat.color.copy(AUT.clone().lerp(LAWN, sm(10.6, 11.6, t))).lerp(SNOW, snow);
  tuftMat.color.copy(C(0xa59a62).lerp(C(0x8aa65a), sm(10.6, 11.6, t))).lerp(SNOW, snow * .85);
  updRain(t);

  for (const o of MODS) {
    try { o.m.update?.(t); }
    catch (e) { if (!o.err) { console.error(`[ep4] update ${o.name} @${t} : ${e.stack || e.message}`); o.err = true; } }
  }
  updItems(t);
  // S10B (36.6 → 41.4, vue plongeante à travers le toit) : verre plus clair pour lire le jardin ; les coupes masquent le changement.
  if (SH.paneMat) SH.paneMat.opacity = (t >= 36.6 && t < 41.4) ? .1 : .22;
  setDay(DAYS, t);

  camAt(SHOTS, t);
  const [sx, sy] = shake(t); camera.position.x += sx; camera.position.y += sy;
  composer.render();
};

window.renderAt(0);
window.__ready = true;
