// Épisode 3 : un phare abandonné devient un refuge d'hiver (diorama 3D, rendu image par image).
// Ce fichier (intégrateur) construit le décor commun (île, mer animée, écume, îlot, sapins, socle du phare, renfoncements
// de la porte et des fenêtres w1/w2), la caméra, le ciel, le compteur, et charge les 5 modules d'actes :
//   ep3/m1_ruine.js     (0 → 9.6 s)    pierre qui tombe, vague, planches arrachées, épave, pierres qui reviennent, maçonnerie
//   ep3/m2_facade.js    (9.6 → 22.4 s) brosse métallique, couche blanche, scotch, bandes rouges, arrachage du scotch
//   ep3/m3_lanterne.js  (22.4 → 36.2 s) galerie en fer, soudure, lanterne vitrée, lentille, dôme en cuivre hissé (BONG)
//   ep3/m4_finitions.js (36.2 → 46 s)  fenêtres, porte, marches, lanternes, tuyau, banc, guirlande, barque, sapin décoré, chapeaux de neige
//   ep3/m5_nuit.js      (44 → 62.5 s)  neige qui tombe, fumée, stalactites, allumage, faisceau, lumières, fin en boucle
// Chaque module exporte build() (construit, une fois), update(t) (pure fonction de t) et éventuellement link().
import {
  THREE, scene, camera, composer, bloom, W, H, skyU, sun, hemi, cloudMat, makeClouds, updClouds,
  M, mk, cyl, group, jit, pine, island, instanced, dummy, camAt, cutEvents, setTitle, setDay, updItems, META,
  lerp, sm, lin, eInOut, hr, R, setSeed, V, C, colAt, numAt,
} from "./core.js";
import {
  DUR, ISL, SEA, HILL, PINES, TOWER, rAt, APO, DR, DOOR, WINS, WIN, SHAKES, COL, SH, YB, nightK, snowK, waveA, seaY, DOME_PATH, onFacet, DEG,
} from "./ep3/layout.js";

window.DUR = DUR;
setTitle("UN PHARE ABANDONNÉ", "→ REFUGE D'HIVER");
setSeed(31);
camera.setViewOffset(W, H, 0, -211, W, H);   // cadre décalé vers le bas : le sujet passe sous le titre et le compteur
camera.far = 600; camera.updateProjectionMatrix();

// ---------------------------------------------------------------- île flottante, mer, îlot
const isl = island(ISL, { top: COL.islTop, soil: COL.soil, rock: COL.rock, pebble: COL.pebble });
const islTopMat = isl.topMat; SH.islTopMat = islTopMat;

// mer : anneau plat animé par sommets (flatShading : pas de normales à recalculer)
const seaGeo = new THREE.RingGeometry(SEA.r0, SEA.r1, 48, 4); seaGeo.rotateX(-Math.PI / 2);
const seaBase = seaGeo.attributes.position.array.slice();
const seaMat = M(COL.sea1, { roughness: .3, metalness: .05 }); SH.seaMat = seaMat;
const sea = mk(seaGeo, seaMat, 0, 0, 0); sea.castShadow = false; sea.receiveShadow = true; SH.sea = sea;
function updSea(t) {
  const p = seaGeo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = seaBase[i * 3], z = seaBase[i * 3 + 2]; p.setY(i, seaY(x, z, t)); }
  p.needsUpdate = true;
}
// écume le long du rivage de l'îlot : 36 petits blocs blancs qui dansent
const FOAM_N = 36, foamMat = M(COL.foam, { roughness: .6 });
const foam = instanced(new THREE.IcosahedronGeometry(1, 0), foamMat, FOAM_N); foam.count = FOAM_N;
const foamD = []; for (let i = 0; i < FOAM_N; i++) foamD.push({ a: i / FOAM_N * Math.PI * 2 + R(-.05, .05), r: R(3.22, 3.4), s: R(.09, .16), ph: R(0, 6) });
function updFoam(t) {
  const A = waveA(t);
  foamD.forEach((f, i) => {
    const x = Math.sin(f.a) * f.r, z = Math.cos(f.a) * f.r, pulse = .75 + .25 * Math.sin(2.2 * t + f.ph) * Math.min(1, A);
    dummy.position.set(x, seaY(x, z, t) + .02, z); dummy.rotation.set(f.ph, f.ph * 1.7 + t * .3, 0); dummy.scale.set(f.s * pulse * 1.3, f.s * pulse * .55, f.s * pulse * 1.3);
    dummy.updateMatrix(); foam.setMatrixAt(i, dummy.matrix);
  });
  foam.instanceMatrix.needsUpdate = true;
}
// rochers du bord de mer (22) : positions exportées pour les chapeaux de neige (m4)
SH.rimRocks = [];
const rimMat = M(COL.rimRock);
for (let i = 0; i < 22; i++) {
  const a = i / 22 * Math.PI * 2 + R(-.08, .08), r = R(5.2, 5.5), s = R(.35, .6);
  const m = mk(jit(new THREE.IcosahedronGeometry(s, 0), .08), rimMat, Math.sin(a) * r, .05, Math.cos(a) * r);
  m.scale.y = R(.55, .8); m.rotation.y = R(0, 6);
  SH.rimRocks.push({ x: m.position.x, y: .05 + s * m.scale.y, z: m.position.z, r: s, mesh: m });
}
// îlot rocheux central + disque d'herbe sèche (qui blanchit sous la neige)
const hillMat = M(COL.hill); SH.hillMat = hillMat;
mk(jit(new THREE.CylinderGeometry(HILL.r, HILL.rb, .9, 14, 2), .12), hillMat, 0, .55, 0);
const grassMat = M(COL.grass); SH.grassMat = grassMat;
mk(new THREE.CylinderGeometry(2.72, 2.75, .1, 14), grassMat, 0, 1.0, 0);
SH.boulders = [];
const boulderMat = M(0x7e776b);
for (const [thd, rr, sz] of [[100, 2.5, .42], [192, 2.5, .55], [262, 2.5, .5]]) {   // à l'écart des sapins, du dôme et de la porte
  const a = thd * DEG, m = mk(jit(new THREE.IcosahedronGeometry(sz, 0), .1), boulderMat, Math.sin(a) * rr, 1.0, Math.cos(a) * rr);
  m.scale.y = .6; m.rotation.y = R(0, 6);
  SH.boulders.push({ x: m.position.x, y: 1.0 + sz * .6, z: m.position.z, r: sz, mesh: m });
}
const tuftMat = M(0xb7a978);
for (let i = 0; i < 12; i++) {
  const a = R(0, Math.PI * 2), r = R(1.9, 2.6);
  if (Math.cos(a) > .8 && Math.abs(Math.sin(a)) < .45) continue;
  const g = group(Math.sin(a) * r, 1.03, Math.cos(a) * r);
  for (let k = 0; k < 3; k++) { const c = mk(new THREE.ConeGeometry(.035, R(.22, .34), 4), tuftMat, R(-.06, .06), .12, R(-.06, .06), g); c.rotation.set(R(-.3, .3), 0, R(-.3, .3)); c.castShadow = false; }
}

// sapins (posés sur l'îlot, y = 1.0)
SH.pines = PINES.map(([x, z, s]) => { const g = pine(x, z, s); g.position.y = HILL.top; return g; });
SH.smallPine = SH.pines[SH.pines.length - 1];
makeClouds(8);
cloudMat.transparent = true;   // les nuages s'effacent au crépuscule (sinon aplats sombres la nuit)

// ---------------------------------------------------------------- socle du phare et renfoncements fixes
const plinthMat = M(COL.plinth); SH.plinthMat = plinthMat;
const plinth = mk(new THREE.CylinderGeometry(1.55, 1.65, .4, 12, 1, false, -Math.PI / 12), plinthMat, 0, 1.2, 0); SH.plinth = plinth;
// intérieur sombre du fût (visible par le haut cassé)
const inner = mk(new THREE.CylinderGeometry(rAt(7.4) - .3, rAt(1.4) - .3, 6.0, 12, 1, true, -Math.PI / 12), M(0x2a2622, { side: THREE.BackSide }), 0, 4.4, 0);
inner.castShadow = false;
mk(new THREE.CircleGeometry(rAt(1.4) - .3, 12), M(0x1e1b18), 0, 1.45, 0).rotation.x = -Math.PI / 2;
// renfoncement de la porte (θ 0) : rectangle sombre + demi-disque
const darkMat = M(0x161412, { roughness: 1 }); SH.darkMat = darkMat;
{
  const g = new THREE.Group(); scene.add(g);
  const rect = new THREE.Mesh(new THREE.BoxGeometry(DOOR.w, DOOR.y1 - DOOR.y0, .03), darkMat); rect.position.y = -(DOOR.y1 - DOOR.y0) / 2; g.add(rect);
  const arch = new THREE.Mesh(new THREE.CylinderGeometry(DOOR.archR, DOOR.archR, .03, 12, 1, false, -Math.PI / 2, Math.PI), darkMat);
  arch.rotation.x = Math.PI / 2; g.add(arch);
  onFacet(g, 0, DOOR.y1, DR.recess); SH.doorRecess = g;
}
// renfoncements des fenêtres w1 et w2 (w3 et w4 apparaissent à 9.4, m1)
SH.winRecess = {};
for (const w of WINS.slice(0, 2)) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(WIN.w, WIN.h, .03), darkMat); scene.add(m);
  onFacet(m, w.th * DEG, w.y, DR.recess); SH.winRecess[w.name] = m;
}

// ---------------------------------------------------------------- caméra : plans successifs (storyboard concept 2)
const P = (x, y, z) => V(x, y, z);
const LOOP = [P(12.9, 11.04, 21.82), P(0, 5.3, 0)];          // cadre de la première ET de la dernière image (boucle TikTok)
const mix = (a, b, k) => [a[0].clone().lerp(b[0], k), a[1].clone().lerp(b[1], k)];
const orbit = (th, Rr, y, tg) => [P(Rr * Math.sin(th), y, Rr * Math.cos(th)), tg];
const LOOP0 = [P(8.33, 8.15, 18.71), P(0, 3.5, 0)];   // image 0 : plus près que LOOP (l'accroche se lit sur téléphone) ; le voile blanc final masque la différence
const S1A = [P(8.41, 7.61, 16.51), P(0, 3.4, 0)], S1B = [P(7.6, 3.6, 11.4), P(1.0, 2.5, 1.1)], S1C = [P(7.9, 3.4, 11.0), P(1.2, 2.3, 1.2)];
const YWcam = t => lerp(1.4, 7.4, lin(12.75, 15.6, t));
const S4W = t => [P(lerp(2.3, 2.15, lin(15.8, 17.5, t)), 4.5, lerp(12.8, 12.2, lin(15.8, 17.5, t))), P(0, 4.5, 0)];   // ~12.5 m : les anneaux de scotch restent lisibles
const S4T = t => { const yc = lerp(2.9, 6.9, sm(17.95, 20.55, t) * .3 + lin(17.95, 20.55, t) * .7); return [P(2.0, yc + .35, 6.9), P(0, yc, 0)]; };
const domeCam = t => { const s = V(0, 0, 0); for (const d of [-.15, -.05, .05, .15]) s.add(DOME_PATH(t - d)); return s.multiplyScalar(.25).add(V(0, .4, 0)); };   // moyenne centrée : le dôme reste dans le cadre
const cyl3 = (a, b, k) => {        // interpolation en coordonnées cylindriques autour de l'axe du phare
  const ta = Math.atan2(a[0].x, a[0].z), tb = Math.atan2(b[0].x, b[0].z), ra = Math.hypot(a[0].x, a[0].z), rb = Math.hypot(b[0].x, b[0].z);
  return orbit(lerp(ta, tb, k), lerp(ra, rb, k), lerp(a[0].y, b[0].y, k), a[1].clone().lerp(b[1], k));
};
const S8A = [P(1.8, 5.4, 9.8), P(0, 5.4, 0)], S8B = [P(1.6, 3.0, 8.4), P(0, 2.1, .6)], S8C = [P(1.3, 2.5, 6.8), P(0, 1.95, .9)], HERO = [P(14.2, 10.5, 21.8), P(0, 6.1, 0)];
const SHOTS = [
  { t0: 0, t1: 5.6, f: t => {
    if (t < 3.3) { const a = mix(LOOP0, S1A, lin(0, 2.3, t)); return mix(a, S1B, eInOut(lin(2.3, 3.3, t))); }
    return mix(S1B, S1C, lin(3.3, 5.6, t));
  } },
  { t0: 5.6, t1: 9.6, f: t => cyl3([P(9.4, 4.8, 13.4), P(0, 3.9, 0)], [P(5.4, 7.6, 9.4), P(0, 6.1, 0)], eInOut(lin(5.6, 9.4, t))) },
  { t0: 9.6, t1: 15.8, f: t => { const th = lerp(-15, 10, lin(9.6, 15.8, t)) * DEG, yA = t < 12.6 ? YB(t) : YWcam(t); return orbit(th, 7.0, yA + .55, P(0, yA - .1, 0)); } },
  { t0: 15.8, t1: 20.6, f: t => t < 17.5 ? S4W(t) : mix(S4W(17.5), S4T(t), eInOut(lin(17.5, 17.95, t))) },
  { t0: 20.6, t1: 22.4, f: t => mix([P(2.6, 3.35, 6.2), P(0, 3.3, .4)], [P(2.5, 5.75, 6.0), P(0, 5.7, .45)], eInOut(lin(21.2, 22.1, t))) },
  { t0: 22.4, t1: 31.6, f: t => { const k = eInOut(lin(22.4, 31.6, t)); return orbit(lerp(35, 185, k) * DEG, lerp(6.8, 4.6, k), lerp(12.6, 8.7, k), P(0, lerp(7.5, 8.25, k), 0)); } },
  { t0: 31.6, t1: 36.2, f: t => {
    if (t < 33.5) return mix([P(-.2, 2.0, 4.6), P(-1.85, 1.3, 1.85)], [P(-.4, 1.9, 4.3), P(-1.85, 1.3, 1.85)], lin(31.6, 33.5, t));
    const k = eInOut(lin(33.5, 35.8, t)); return [P(-.4, 1.9, 4.3).lerp(P(.6, 3.2, 7.8), k), domeCam(t)];
  } },
  { t0: 36.2, t1: 46.0, f: t => {
    if (t < 38.2) return mix(S8A, S8B, eInOut(lin(36.2, 38.2, t)));
    if (t < 40.4) return mix(S8B, S8C, sm(38.2, 40.4, t));
    return cyl3(S8C, HERO, eInOut(lin(40.4, 46.0, t)));
  } },
  { t0: 46.0, t1: 55.0, a: [P(10.5, 4.2, 15.6), P(0, 7.1, 0)], b: [P(9.8, 4.1, 14.6), P(0, 7.1, 0)] },
  { t0: 55.0, t1: DUR + 1, f: t => { const k = eInOut(lin(55, DUR, t)); return orbit(lerp(-30, Math.atan2(12.9, 21.82) / DEG, k) * DEG, lerp(15.5, Math.hypot(12.9, 21.82), k), lerp(4.2, 11.04, k), P(0, lerp(7.0, 5.3, k), 0)); } },
];
SH.SHOTS = SHOTS;
cutEvents(SHOTS);
function shake(t) {
  let x = 0, y = 0;
  for (const [t0, a] of SHAKES) if (t >= t0 && t < t0 + .6) { const d = t - t0, e = a * Math.exp(-d * 9); x += e * Math.sin(d * 2 * Math.PI * 13); y += e * Math.cos(d * 2 * Math.PI * 11); }
  return [x, y];
}
const DAYS = [[0, 1], [2.6, 2], [5.6, 3], [7.45, 4], [9.6, 5], [12.6, 6], [15.8, 7], [17.6, 8], [20.6, 9], [22.4, 10], [25.0, 11], [27.2, 12], [31.6, 13], [36.2, 14], [38.4, 15], [40.4, 16], [43.4, 17], [46.0, 18]];

// ambiances pour sfx3.py : courbes [t, gain] et instants
Object.assign(META, {
  title: "UN PHARE ABANDONNÉ → REFUGE D'HIVER",
  amb: {
    vent: [[0, .8], [9, .8], [12, .3], [44, .35], [50, .18], [DUR + .5, .16]],
    vagues: [[0, 1], [9, 1], [12, .6], [46, .45], [DUR + .5, .35]],
    goelands: [.2, 1.9, 6.6, 13.2, 24.2, 47.2],
  },
});

// ---------------------------------------------------------------- ciel et lumière
const SKY = {
  top: [[0, 0x7f8f9e], [9.6, 0x7f8f9e], [11, 0x5f9fd3], [46, 0x5f9fd3], [47.5, 0x6a5a92], [48.8, 0x2a2f6a], [51, 0x0a1230]],
  bot: [[0, 0xc3ccd1], [9.6, 0xc3ccd1], [11, 0xdcedf6], [45.5, 0xdcedf6], [46.5, 0xf7c48a], [47.5, 0xf4a37c], [48.8, 0xd88a78], [51, 0x1b2a52]],
  sunC: [[0, 0xdfe6ea], [9.6, 0xdfe6ea], [11, 0xfff3e0], [45.5, 0xfff3e0], [46.5, 0xffd39a], [48, 0xff9a5a], [50, 0x8fa8ff]],
  hemiS: [[0, 0xd0d8de], [11, 0xe6f0ff], [46, 0xe6f0ff], [48, 0xd8b8c8], [51, 0x4a5a88]],
  sea: [[0, COL.sea1], [9.6, COL.sea1], [11, COL.sea2], [47.5, COL.sea2], [48.8, COL.seaDusk], [51, COL.seaNight]],
};
const SNOW = C(COL.snow);

// ---------------------------------------------------------------- modules d'actes
const ALL = ["m0_blockout", "m1_ruine", "m2_facade", "m3_lanterne", "m4_finitions", "m5_nuit"];
const want = (new URLSearchParams(location.search).get("mods") || "").split(",").filter(Boolean);
const MODS = [];
for (const name of ALL) {
  if (want.length && !want.some(w => name.startsWith(w))) continue;
  if (name.startsWith("m0") && !want.some(w => name.startsWith(w))) continue;
  try { const m = await import(`./ep3/${name}.js`); m.build?.(); MODS.push({ name, m, err: false }); }
  catch (e) { console.error(`[ep3] module ${name} : ${e.stack || e.message}`); }
}
for (const o of MODS) { try { o.m.link?.(); } catch (e) { console.error(`[ep3] link ${o.name} : ${e.message}`); } }

// ---------------------------------------------------------------- image à l'instant t
window.renderAt = function (t) {
  const night = nightK(t), snow = snowK(t);
  skyU.top.value.copy(colAt(SKY.top, t)); skyU.bot.value.copy(colAt(SKY.bot, t));
  skyU.glow.value.copy(C(0xff8a3a)).multiplyScalar(sm(46.5, 47.8, t) * (1 - sm(48.6, 50, t)) * .6);
  sun.color.copy(colAt(SKY.sunC, t));
  sun.intensity = numAt([[0, 1.2], [9.6, 1.2], [11, 2.8], [45.5, 2.8], [47, 2.0], [48.8, 1.0], [51, .3]], t);
  const low = sm(45.5, 48.5, t);
  sun.position.set(lerp(9, 13, low), lerp(15, 6.5, low) + 9 * night, lerp(11, 5, low)); sun.target.position.set(0, 3, 0);
  hemi.color.copy(colAt(SKY.hemiS, t)); hemi.intensity = numAt([[0, 1.0], [11, 1.15], [46, 1.15], [48.8, .8], [51, .25]], t);
  bloom.strength = lerp(.2, .55, night);
  cloudMat.color.copy(C(0xffffff).lerp(C(0x8a96a6), (1 - sm(9.6, 11, t)) * .7).lerp(C(0x3a4466), night));
  { const cf = 1 - sm(47.5, 50.5, t); cloudMat.opacity = cf; cloudMat.visible = cf > .01; }
  updClouds(t);
  seaMat.color.copy(colAt(SKY.sea, t));
  foamMat.color.copy(C(COL.foam)).lerp(C(0x8fa0b8), night * .6);
  grassMat.color.copy(C(COL.grass)).lerp(SNOW, snow);
  islTopMat.color.copy(C(COL.islTop)).lerp(SNOW, snow);
  updSea(t); updFoam(t);

  for (const o of MODS) {
    try { o.m.update?.(t); }
    catch (e) { if (!o.err) { console.error(`[ep3] update ${o.name} @${t} : ${e.stack || e.message}`); o.err = true; } }
  }
  updItems(t);
  setDay(DAYS, t);
  SH.smallPine.visible = !(t >= SHOTS[2].t0 && t < SHOTS[2].t1);   // gros plan façade (9.6 → 15.8 s) : au premier plan, le petit sapin cachait la brosse et la peinture

  camAt(SHOTS, t);
  const [sx, sy] = shake(t); camera.position.x += sx; camera.position.y += sy;
  composer.render();
};

window.renderAt(0);
window.__ready = true;
