// ===========================================================================================================
// Module m5_nuit — épisode 2, fenêtre 47.6 → 62.5 s : finitions cosy, la nuit tombe, tout s'allume, première neige.
// Plans de scene2.js : S9 (orbite lente 47.6 → 55.4) puis S10 (grand plan de nuit qui se resserre jusqu'au cadre
// d'ouverture, pour la boucle). Cadrages vérifiés par projection : en S9, le banc, le grand sapin et l'avant gauche de
// la terrasse ne sont jamais dans le cadre, le poteau de la guirlande en sort vers 50.7 s. D'où les choix ci-dessous.
//
//   47.70 / 47.86 / 48.02  trois serviettes roulées tombent en pyramide sur la terrasse, devant le bain
//   48.26 → 48.77  quatre lanternes à bougie surgissent : avant de la terrasse (2), de part et d'autre de l'allée du
//          sauna (2) ; toutes restent dans le cadre de S9 jusqu'à l'allumage des mèches
//   49.00  couronne sur la porte du sauna (grelot)
//   49.28  le poteau de la guirlande pousse, son bras se déplie (49.52) ; 49.66 le fil se tend de la porte du sauna au
//          bras (clips) ; 50.08 → 50.48 treize ampoules s'accrochent de gauche à droite (pop)
//   50.56  le carillon à vent apparaît sous le bras et se balance (pendule amorti, formule fermée)
//   50.96 / 51.08  seau en bois puis louche, à côté de la porte du sauna
//   51.60  le canard (scene2.js) tombe dans le bain : couronne de gouttes et écume (les ronds sont dans m3)
//   52.60  projecteurs du bassin : 2 PointLight cyan + émissif de l'eau et des carreaux, scintillement de caustiques
//   53.20 → 53.80  les mèches des lanternes prennent une à une (émissif + bloom, flamme qui vacille, halo au sol)
//   54.10  la guirlande s'allume en chenillard + 1 PointLight chaude au-dessus du bain
//   54.60  la vitre de la porte du sauna s'allume + 1 PointLight devant la porte
//   55.00  jets : ~150 bulles montent des 4 buses des murs longs, écume et ronds en surface, jusqu'à la fin
//   55.48 → 56.09  (S10, le grand sapin entre enfin dans le cadre) douze boules de verre s'accrochent au grand sapin,
//          de bas en haut en spirale ; 56.20 l'étoile dorée apparaît avec un scintillement
//   55.90 → 57.50  les flocons arrivent (teinte par flocon : cyan au-dessus du bain, ambre près des lumières)
//   56.65  vague de neige : un tapis blanc part du bord du bassin et s'étale jusqu'au bord de l'île (2.4 s, eOut),
//          avec une crête lumineuse, de la poudre soulevée et des paillettes
//   57.30 → 58.60  chapeaux de neige dans l'ordre de la distance au bassin (margelles, lanternes, poteau, sauna, arbre
//          mort, sapins), chacun avec un flump
//   58.55 → 59.72  14 stalactites poussent sur le bord avant du sauna (glace)
//   59.00 / 61.30  le carillon tinte encore ; 60.15 un paquet de neige glisse du toit du sauna et tombe (61.19)
//   62.10  une bouffée de vapeur passe devant l'objectif pour masquer la coupe de la boucle
//
// Lumières : 4 PointLight (2 cyan dans le bassin, 1 chaude de la guirlande, 1 à la porte du sauna), créées au build à
// intensité 0. Les lanternes : émissif + bloom + halo additif au sol. Aucune ombre portée sauf le poteau.
// Registre lu (toujours avec une garde) : SH.pines, SH.treeBranches, SH.tree, SH.grassMat (intégrateur) ; SH.tileMat
// (m2) ; SH.waterMat (m3) ; SH.saunaGroup, SH.saunaGlassMat, SH.saunaDoorGlass (m4). m5 écrit chaque image
// emissiveIntensity de SH.waterMat, SH.tileMat et SH.saunaGlassMat (personne d'autre ne les touche).
// Tout est une fonction pure de t (formules fermées) ; hasard : R() au build (après setSeed) ou hr().
// ===========================================================================================================
import { THREE, scene, M, jit, ev, instanced, clamp, lerp, sm, lin, eOut, eIn, eInOut, backOut, bounce, hr, R, setSeed, V, C } from "../core.js";
import { POOL, SH, COL, DECK, SAUNA, POST, PINES, DUCK, WATER_TOP, ISL, nightK, softTex, pointLight } from "./layout.js";

const TAU = Math.PI * 2, GRAV = 9.8;
const { x0: PX0, x1: PX1, z0: PZ0, z1: PZ1, cx: PCX, cz: PCZ } = POOL;
const PHX = (PX1 - PX0) / 2, PHZ = (PZ1 - PZ0) / 2;
const dPool = (x, z) => Math.hypot(Math.max(Math.abs(x - PCX) - PHX, 0), Math.max(Math.abs(z - PCZ) - PHZ, 0));
const inPool = (x, z) => x > PX0 && x < PX1 && z > PZ0 && z < PZ1;
const _o = new THREE.Object3D(), _m4 = new THREE.Matrix4(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3();
const _c = new THREE.Color(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();

// ---------------------------------------------------------------- horaires (s)
const T = {
  t0: 47.6,
  towel: [47.70, 47.86, 48.02], towelFall: .30,
  lantern: [48.26, 48.43, 48.60, 48.77],
  wreath: 49.00,
  post: 49.28, postD: .32, arm: 49.52,
  wire: 49.66, wireD: .40,
  bulb: 50.08, bulbD: .40,
  chime: 50.56,
  bucket: 50.96, ladle: 51.08,
  splash: 51.60,
  pool: 52.60, poolD: .9,
  wick: [53.20, 53.40, 53.60, 53.80],
  chase: 54.10, chaseD: .50,
  door: 54.60,
  jets: 55.00,
  xmas: 55.48, xmasDt: .055, star: 56.20,
  flakes: [55.90, 57.50],
  wave: 56.65, waveD: 2.4,
  caps: [57.30, 58.60],
  ice: 58.55, iceDt: .09,
  chime2: 59.00, clump: 60.15, chime3: 61.30, plic: 62.00, puff: 62.10,
};

// ---------------------------------------------------------------- petites aides
const k01 = (t, t0, d) => clamp((t - t0) / d);
const bump = (a, b, t) => { const k = (t - a) / (b - a); return k <= 0 || k >= 1 ? 0 : Math.sin(Math.PI * k); };
const popS = (t, t0, d = .28) => t < t0 ? 0 : Math.max(.001, backOut(k01(t, t0, d)));
const wob = (t, t0, a, w = 26, k = 9) => t < t0 ? 0 : a * Math.exp(-(t - t0) * k) * Math.sin((t - t0) * w);
const ROOT = new THREE.Group();
function part(geo, mat, x = 0, y = 0, z = 0, parent = ROOT, shadow = false) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m;
}
function grp(x = 0, y = 0, z = 0, parent = ROOT) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }
function noShadow(o) { o.traverse(m => { if (m.isMesh) { m.castShadow = false; } }); return o; }

let MAT = null;
function buildMats() {
  MAT = {
    iron: M(COL.iron, { roughness: .5, metalness: .45 }),
    post: M(0x5d4632), wood: M(0xb88150), woodDark: M(0x6e4b2e),
    wire: M(0x1c1c1e, { roughness: .6 }),
    metal: M(0xd2d7dc, { roughness: .22, metalness: .85 }),
    green: [M(0x2f6a3a), M(0x3f7d45), M(0x285c33)],
    red: M(0xc0392b, { roughness: .5 }), gold: M(0xe8b84a, { roughness: .3, metalness: .6 }),
    // neige : blanc bleuté + émissif « clair de lune » la nuit (sinon tout serait noir) ; double face (coquilles fines)
    snow: M(COL.snow, { roughness: .85, emissive: 0x7d93c0, emissiveIntensity: 0, side: THREE.DoubleSide }),
    ice: M(COL.ice, { roughness: .12, metalness: .1, emissive: 0xa8ecf8, emissiveIntensity: .25 }),
  };
}

// ===========================================================================================================
// PARTICULES DOUCES (billboards dans le shader, alpha et couleur par instance) : poudre de neige, écume, vapeur ;
// et ÉCLATS (étoiles à 4 branches, additifs) : boules, étoile, stalactites.
function billboards(n, tex, additive, order) {
  const g = new THREE.PlaneGeometry(1, 1);
  const aA = new THREE.InstancedBufferAttribute(new Float32Array(n), 1), aR = new THREE.InstancedBufferAttribute(new Float32Array(n), 1);
  g.setAttribute("aA", aA); g.setAttribute("aR", aR);
  const mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: tex } }, transparent: true, depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: `attribute float aA; attribute float aR; varying float vA; varying vec2 vUv; varying vec3 vC;
      void main() {
        vec4 c = modelViewMatrix * instanceMatrix * vec4(0., 0., 0., 1.);
        float s = length(instanceMatrix[0].xyz), cs = cos(aR), sn = sin(aR);
        c.xy += mat2(cs, sn, -sn, cs) * position.xy * s;
        gl_Position = projectionMatrix * c; vUv = uv; vA = aA;
        #ifdef USE_INSTANCING_COLOR
          vC = instanceColor;
        #else
          vC = vec3(1.);
        #endif
      }`,
    fragmentShader: `uniform sampler2D map; varying float vA; varying vec2 vUv; varying vec3 vC;
      void main() { float a = texture2D(map, vUv).a * vA; if (a < .003) discard; gl_FragColor = vec4(vC, a); }`,
  });
  const mesh = new THREE.InstancedMesh(g, mat, n); mesh.count = 0; mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = false;
  mesh.renderOrder = order; ROOT.add(mesh);
  for (let i = 0; i < n; i++) mesh.setColorAt(i, _c.set(0xffffff));
  return { mesh, aA, aR, n, k: 0 };
}
function bbReset(B) { B.k = 0; }
function bbPush(B, x, y, z, s, a, col, rot = 0) {
  if (B.k >= B.n || a < .003 || s <= 0) return;
  _m4.makeScale(s, s, s).setPosition(x, y, z);
  B.mesh.setMatrixAt(B.k, _m4); B.mesh.setColorAt(B.k, col); B.aA.array[B.k] = a; B.aR.array[B.k] = rot; B.k++;
}
function bbDone(B) {
  B.mesh.count = B.k;
  if (B.k) { B.mesh.instanceMatrix.needsUpdate = true; B.mesh.instanceColor.needsUpdate = true; B.aA.needsUpdate = true; B.aR.needsUpdate = true; }
}
function glintTex() {                                  // éclat : cœur doux + 4 branches fines + 4 diagonales faibles
  const N = 128, cv = document.createElement("canvas"); cv.width = cv.height = N; const g = cv.getContext("2d"), img = g.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = (x + .5) / N * 2 - 1, v = (y + .5) / N * 2 - 1, r = Math.hypot(u, v);
    const rays = Math.exp(-Math.abs(u) * 34) * Math.exp(-Math.abs(v) * 2.6) + Math.exp(-Math.abs(v) * 34) * Math.exp(-Math.abs(u) * 2.6);
    const diag = .3 * (Math.exp(-Math.abs(u - v) * 26) + Math.exp(-Math.abs(u + v) * 26)) * Math.exp(-r * 3.5);
    const a = Math.min(1, Math.exp(-r * r * 30) + rays + diag) * Math.max(0, 1 - r * r);
    const o = (y * N + x) * 4; img.data[o] = img.data[o + 1] = img.data[o + 2] = 255; img.data[o + 3] = Math.round(255 * a);
  }
  g.putImageData(img, 0, 0); return new THREE.CanvasTexture(cv);
}
// bouffées décrites au build : {t0, p, v, drag, rise, s0, s1, life, a0, col}
const PUFFS = [];
let PUFF = null, GLINT = null;
function addPuff(o) { PUFFS.push({ drag: 4, rise: .1, ...o, col: C(o.col ?? 0xffffff) }); }
// éclats décrits au build : {t0, p, s, life, col (Color linéaire, peut dépasser 1 : bloom), spin}
const GLINTS = [];
function addGlint(o) { GLINTS.push({ spin: .8, life: .4, ...o }); }

// ===========================================================================================================
// FINITIONS (S9) : serviettes, lanternes, couronne, guirlande, carillon, seau et louche.
// Terrasse : dessus à DECK.top (construite par m4). Positions choisies pour rester dans le cadre de S9 (voir en-tête).
const TOWEL_AT = { x: 1.05, z: 3.36 };
const TOWELS = [ // couleur, rayures, position dans la pyramide (rouleaux couchés le long de x)
  { col: 0xf4f1ea, st: 0x8aa58a, dx: -.01, dy: 0, dz: -.092 },
  { col: 0xb5503a, st: 0xf4f1ea, dx: .015, dy: 0, dz: .092 },
  { col: 0x8aa58a, st: 0xf4f1ea, dx: .03, dy: .156, dz: 0 },
];
const LANT = [   // x, z ; dessus du sol (terrasse ou herbe) ; ordre d'apparition = ordre des mèches
  { x: 1.85, z: 4.08, deck: true }, { x: .22, z: 4.08, deck: true }, { x: -.55, z: -1.7, deck: false }, { x: -2.5, z: -1.75, deck: false },
];
const BUCKET = { x: -1.0, z: -2.0 };
let towels = [], lanterns = [], wreath, post, postMesh, armG, wireMesh, wireCurve, bulbs = [], chime, chimeSw, chimeTubes = [], bucket, ladle;
let wreathAt = V(SAUNA.x, 1.5, SAUNA.doorZ + .05), wireA = V(SAUNA.x, SAUNA.y + SAUNA.r + .02, SAUNA.doorZ + .03);
const POST_H = 2.3, ARM_L = .52;
let armDir = V(1, 0, 0), armTip = V(), chimeAt = V();

class Sag extends THREE.Curve {                      // fil qui pend : segment droit moins une parabole
  constructor(a, b, s) { super(); this.a = a; this.b = b; this.s = s; }
  getPoint(u, o = new THREE.Vector3()) { o.lerpVectors(this.a, this.b, u); o.y -= 4 * this.s * u * (1 - u); return o; }
}

function towelGroup(o) {
  const g = grp(), mat = M(o.col, { roughness: 1 }), stm = M(o.st, { roughness: 1 });
  const roll = new THREE.CylinderGeometry(.09, .09, .4, 12, 1); roll.rotateZ(Math.PI / 2); part(jit(roll, .004), mat, 0, 0, 0, g);
  for (const s of [-.135, .135]) { const r = new THREE.CylinderGeometry(.095, .095, .026, 12); r.rotateZ(Math.PI / 2); part(r, stm, s, 0, 0, g); }
  const core = new THREE.CylinderGeometry(.052, .052, .406, 10); core.rotateZ(Math.PI / 2);   // spirale visible aux bouts
  part(core, M(C(o.col).multiplyScalar(.72), { roughness: 1 }), 0, 0, 0, g);
  return g;
}
function lanternGroup() {
  const g = grp(), glass = M(0xfff1c9, { roughness: .45, emissive: COL.amber, emissiveIntensity: 0 });
  part(new THREE.BoxGeometry(.18, .024, .18), MAT.iron, 0, .012, 0, g);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) part(new THREE.BoxGeometry(.017, .2, .017), MAT.iron, sx * .074, .124, sz * .074, g);
  part(new THREE.BoxGeometry(.132, .16, .132), glass, 0, .107, 0, g);
  part(new THREE.BoxGeometry(.18, .018, .18), MAT.iron, 0, .233, 0, g);
  const roof = new THREE.ConeGeometry(.128, .075, 4); roof.rotateY(Math.PI / 4); part(roof, MAT.iron, 0, .279, 0, g);
  const ring = part(new THREE.TorusGeometry(.034, .006, 4, 10, Math.PI), MAT.iron, 0, .314, 0, g); ring.rotation.y = .4;
  const flame = part(new THREE.ConeGeometry(.013, .032, 5), new THREE.MeshBasicMaterial({ color: C(0xffd27a).multiplyScalar(3) }), 0, .204, 0, g);
  flame.castShadow = flame.receiveShadow = false;
  const capG = new THREE.ConeGeometry(.15, .055, 4); capG.rotateY(Math.PI / 4); capG.translate(0, .0275, 0);
  const cap = part(capG, MAT.snow, 0, .3, 0, g);   // chapeau de neige (plus tard)
  // halo chaud au sol (additif) : la lanterne « éclaire » la neige sans PointLight
  const halo = part(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: softTex(), color: C(COL.amber), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), 0, .012, 0, g);
  halo.rotation.x = -Math.PI / 2; halo.scale.setScalar(.95); halo.renderOrder = 1.3; halo.receiveShadow = false;
  return { g, glass, flame, cap, halo };
}
function wreathGroup() {
  const g = grp(), inner = grp(0, 0, 0, g);
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * TAU, r = .17 + R(-.012, .012);
    const m = part(jit(new THREE.IcosahedronGeometry(R(.05, .062), 0), .012), MAT.green[i % 3], Math.cos(a) * r, Math.sin(a) * r, R(-.012, .012), inner);
    m.rotation.set(R(0, 6), R(0, 6), R(0, 6));
  }
  for (let i = 0; i < 7; i++) { const a = R(0, TAU), r = .17 + R(-.03, .03); part(new THREE.IcosahedronGeometry(.016, 0), MAT.red, Math.cos(a) * r, Math.sin(a) * r, .05, inner); }
  for (const s of [-1, 1]) { const b = part(new THREE.BoxGeometry(.08, .046, .02), MAT.red, s * .045, -.185, .05, inner); b.rotation.z = s * .45; }
  for (const s of [-1, 1]) { const b = part(new THREE.BoxGeometry(.022, .085, .012), MAT.red, s * .025, -.235, .048, inner); b.rotation.z = s * .25; }
  part(new THREE.BoxGeometry(.032, .034, .03), MAT.red, 0, -.185, .056, inner);
  part(new THREE.SphereGeometry(.024, 8, 6), MAT.gold, 0, -.218, .07, inner);
  return { g, inner };
}
function buildProps() {
  // serviettes
  towels = TOWELS.map(o => ({ ...o, g: noShadow(towelGroup(o)) }));
  // lanternes
  lanterns = LANT.map(o => { const L = lanternGroup(); noShadow(L.g); L.g.position.set(o.x, o.deck ? DECK.top : 0, o.z); return { ...o, ...L, ry: R(-.4, .4) }; });
  // couronne
  const W = wreathGroup(); noShadow(W.g); wreath = W;
  // poteau + bras (le bras vise l'accroche du fil sur le sauna)
  post = grp(POST.x, 0, POST.z);
  const pg = new THREE.CylinderGeometry(.052, .064, POST_H, 7); pg.translate(0, POST_H / 2, 0);
  postMesh = part(pg, MAT.post, 0, 0, 0, post, true);
  part(new THREE.ConeGeometry(.075, .07, 7), MAT.post, 0, POST_H + .035, 0, postMesh);
  armG = grp(0, POST_H - .08, 0, post);
  const ag = new THREE.BoxGeometry(ARM_L, .05, .05); ag.translate(ARM_L / 2, 0, 0); part(ag, MAT.post, 0, 0, 0, armG, true);
  const br = new THREE.BoxGeometry(.03, .32, .03); br.translate(0, -.16, 0);       // jambe de force
  const brace = part(br, MAT.post, .22, 0, 0, armG); brace.rotation.z = .75;
  // bonnet de neige du poteau + arête de neige sur le bras
  post.userData.cap = part(new THREE.SphereGeometry(.085, 8, 4, 0, TAU, 0, Math.PI / 2), MAT.snow, 0, POST_H + .055, 0, postMesh);
  post.userData.cap.scale.set(1, .55, 1);
  const rg = new THREE.BoxGeometry(ARM_L - .04, .03, .06); rg.translate((ARM_L - .04) / 2 + .02, .04, 0);
  armG.userData.cap = part(rg, MAT.snow, 0, 0, 0, armG);
  // carillon
  chime = grp(); chimeSw = grp(0, 0, 0, chime);
  part(new THREE.CylinderGeometry(.003, .003, .1, 4), MAT.wire, 0, -.05, 0, chimeSw);
  part(new THREE.CylinderGeometry(.075, .075, .014, 10), MAT.woodDark, 0, -.107, 0, chimeSw);
  [.30, .27, .24, .21, .18].forEach((L, k) => {
    const a = k / 5 * TAU + .3, tg = grp(Math.cos(a) * .052, -.114, Math.sin(a) * .052, chimeSw);
    part(new THREE.CylinderGeometry(.0022, .0022, .035, 3), MAT.wire, 0, -.0175, 0, tg);
    part(new THREE.CylinderGeometry(.013, .013, L, 6), MAT.metal, 0, -.035 - L / 2, 0, tg);
    chimeTubes.push(tg);
  });
  part(new THREE.CylinderGeometry(.0022, .0022, .22, 3), MAT.wire, 0, -.22, 0, chimeSw);
  part(new THREE.CylinderGeometry(.028, .028, .012, 8), MAT.woodDark, 0, -.2, 0, chimeSw);
  part(new THREE.BoxGeometry(.055, .085, .006), MAT.wood, 0, -.37, 0, chimeSw);
  noShadow(chime);
  // seau et louche
  bucket = grp(BUCKET.x, 0, BUCKET.z);
  const bg = new THREE.CylinderGeometry(.14, .12, .2, 12, 1, true); bg.translate(0, .1, 0);
  part(bg, M(COL.honey, { side: THREE.DoubleSide }), 0, 0, 0, bucket);
  part(new THREE.CylinderGeometry(.12, .12, .016, 12), MAT.woodDark, 0, .008, 0, bucket);
  const wat = part(new THREE.CircleGeometry(.132, 12), M(0x2f7f94, { roughness: .1, emissive: COL.waterGlow, emissiveIntensity: 0 }), 0, .165, 0, bucket);
  wat.rotation.x = -Math.PI / 2; bucket.userData.water = wat;
  for (const [y, r] of [[.05, .127], [.155, .137]]) part(new THREE.CylinderGeometry(r + .005, r + .005, .022, 12, 1, true), MAT.iron, 0, y, 0, bucket);
  const hd = part(new THREE.TorusGeometry(.135, .006, 4, 14, Math.PI), MAT.iron, 0, .2, 0, bucket); hd.rotation.y = .5;
  ladle = grp(0, 0, 0, bucket);
  const lh = new THREE.CylinderGeometry(.01, .012, .38, 6); lh.translate(0, .19, 0);
  const lm = part(lh, MAT.wood, 0, 0, 0, ladle); lm.rotation.z = -.38;
  part(new THREE.SphereGeometry(.045, 8, 4, 0, TAU, Math.PI / 2, Math.PI / 2), MAT.woodDark, 0, .03, 0, ladle);
  noShadow(bucket);
}
// placement dépendant du sauna (m4) : appelé au build avec les valeurs du contrat, puis par link() si m4 est là
function placeSaunaProps(R0, doorZ, wreathY) {
  wireA.set(SAUNA.x, SAUNA.y + R0 + .015, doorZ + .025);
  wreathAt.set(SAUNA.x, wreathY, doorZ + .045);
  const d = V(wireA.x - POST.x, 0, wireA.z - POST.z).normalize(); armDir.copy(d);
  armG.rotation.y = Math.atan2(-d.z, d.x);
  armTip.set(POST.x + d.x * (ARM_L - .04), POST_H - .1, POST.z + d.z * (ARM_L - .04));
  chimeAt.set(POST.x + d.x * .3, POST_H - .105, POST.z + d.z * .3);
  chime.position.copy(chimeAt);
  // fil et ampoules
  wireCurve = new Sag(wireA.clone(), armTip.clone(), .55);
  if (wireMesh) { wireMesh.geometry.dispose(); ROOT.remove(wireMesh); }
  wireMesh = part(new THREE.TubeGeometry(wireCurve, 96, .0075, 4, false), MAT.wire); wireMesh.castShadow = false;
  bulbs.forEach((b, k) => { wireCurve.getPoint((k + 1) / 14, b.at); b.g.position.copy(b.at); });
}
function buildBulbs() {
  for (let k = 0; k < 13; k++) {
    const g = grp(), mat = M(0xfff3dc, { roughness: .3, emissive: COL.bulb, emissiveIntensity: 0 });
    part(new THREE.CylinderGeometry(.013, .016, .03, 6), MAT.wire, 0, -.016, 0, g);
    const b = part(new THREE.SphereGeometry(.04, 10, 8), mat, 0, -.068, 0, g); b.scale.set(1, 1.22, 1);
    noShadow(g); bulbs.push({ g, mat, at: V() });
  }
}

// mise à jour des finitions
function updProps(t) {
  // serviettes : chute (accélérée) puis écrasement mou
  towels.forEach((o, i) => {
    const t0 = T.towel[i], g = o.g; g.visible = t >= t0;
    if (!g.visible) return;
    const p = k01(t, t0, T.towelFall), base = DECK.top + .09 + o.dy, ti = t0 + T.towelFall;
    g.position.set(TOWEL_AT.x + o.dx, base + .85 * (1 - p * p), TOWEL_AT.z + o.dz);
    const sq = t < ti ? 0 : .28 * Math.exp(-(t - ti) * 11) * Math.cos((t - ti) * 30);
    g.scale.set(1, 1 - sq, 1 + sq * .7);
    g.rotation.set((1 - p) * .9 * (i % 2 ? 1 : -1), .06 * (i - 1), 0);
  });
  // lanternes : surgissent (backOut) puis petite oscillation ; anneau qui bascule
  lanterns.forEach((L, i) => {
    const t0 = T.lantern[i]; L.g.visible = t >= t0;
    if (!L.g.visible) return;
    L.g.scale.setScalar(popS(t, t0, .26));
    L.g.rotation.set(wob(t, t0 + .1, .08, 24, 8), L.ry, wob(t, t0 + .1, .05, 30, 8));
  });
  // couronne : pop puis balancement amorti
  const W = wreath; W.g.visible = t >= T.wreath;
  if (W.g.visible) { W.g.position.copy(wreathAt); W.g.scale.setScalar(popS(t, T.wreath, .3)); W.inner.rotation.z = wob(t, T.wreath + .12, .22, 14, 4.5); }
  // poteau qui pousse, bras qui se déplie
  post.visible = t >= T.post;
  if (post.visible) {
    postMesh.scale.set(1, Math.max(.001, eOut(k01(t, T.post, T.postD))), 1);
    armG.visible = t >= T.arm; armG.scale.set(Math.max(.001, backOut(k01(t, T.arm, .22))), 1, 1);
  }
  // fil qui se tend depuis la porte du sauna
  wireMesh.visible = t >= T.wire;
  if (wireMesh.visible) wireMesh.geometry.setDrawRange(0, Math.ceil(eOut(k01(t, T.wire, T.wireD)) * 96) * 24);
  // ampoules qui s'accrochent de gauche à droite (pop + petit balancement)
  bulbs.forEach((b, k) => {
    const t0 = T.bulb + T.bulbD * k / 12; b.g.visible = t >= t0;
    if (!b.g.visible) return;
    b.g.scale.setScalar(popS(t, t0, .16)); b.g.rotation.set(wob(t, t0, .35, 20, 5), 0, wob(t, t0 + .03, .2, 17, 5));
  });
  // carillon : apparaît puis pendule amorti (formule fermée), relancé à 59.0 et 61.3, souffle permanent très léger
  chime.visible = t >= T.chime;
  if (chime.visible) {
    chime.scale.setScalar(popS(t, T.chime, .25));
    const sw = (t1, a, ph = 0) => t < t1 ? 0 : a * Math.exp(-(t - t1) * 1.1) * Math.sin((t - t1) * 5.6 + ph);
    const ax = sw(T.chime, .3) + sw(T.chime2, .09, .4) + sw(T.chime3, .07, .2) + .012 * Math.sin(t * 1.3);
    const az = sw(T.chime, .14, 1.1) + sw(T.chime2, .06, 1.6) + sw(T.chime3, .05, 1.3) + .01 * Math.sin(t * 1.7 + 1);
    chimeSw.rotation.set(ax, 0, az);
    chimeTubes.forEach((tg, k) => {               // chaque tube suit avec retard : ils s'entrechoquent
      const d = .06 * (k + 1);
      tg.rotation.set(.8 * (sw(T.chime, .3, -d * 5.6) + sw(T.chime2, .09, .4 - d * 5.6) + sw(T.chime3, .07, .2 - d * 5.6)) - .8 * ax * (1 - Math.exp(-(t - T.chime) * 3)) * 0, 0,
        .6 * (sw(T.chime, .14, 1.1 - d * 5.6) + sw(T.chime2, .06, 1.6 - d * 5.6) + sw(T.chime3, .05, 1.3 - d * 5.6)));
    });
  }
  // seau qui tombe (rebonds) puis la louche qui plonge dedans
  bucket.visible = t >= T.bucket;
  if (bucket.visible) {
    const p = k01(t, T.bucket, .42);
    bucket.position.set(BUCKET.x, (1 - bounce(p)) * .7, BUCKET.z);
    const ti = T.bucket + .42 * .364, sq = t < ti ? 0 : .12 * Math.exp(-(t - ti) * 12) * Math.cos((t - ti) * 34);
    bucket.scale.set(1 + sq * .5, 1 - sq, 1 + sq * .5);
    ladle.visible = t >= T.ladle;
    const q = k01(t, T.ladle, .2);
    ladle.position.set(.035, .45 * (1 - q * q) + .02, -.02); ladle.rotation.set(0, 0, wob(t, T.ladle + .2, .12, 22, 7));
  }
}

// ===========================================================================================================
// GRAND SAPIN DE NOËL (SH.pines[0]) : 12 boules de verre suspendues sous les bords des 3 étages, posées en spirale
// sur la face vue par S10, de bas en haut ; puis l'étoile dorée au sommet. (S9 ne voit jamais ce sapin.)
let baubles = [], star = null, starAt = V();
const BAUBLE_COLS = [0xc8302a, 0xe8b13c, 0x4fa9d8, 0xd8dde3];
// direction de la caméra de S10 vue du sapin (début du plan) : la face décorée regarde par là
const CAM10 = V(18, 13, 25);
function buildXmas() {
  const pine = SH.pines?.[0], cones = pine?.userData?.cones;
  if (!pine || !cones || cones.length < 3) return;
  pine.updateMatrixWorld(true);
  const axis = V().setFromMatrixPosition(pine.matrixWorld);
  const cam = V(CAM10.x - axis.x, 0, CAM10.z - axis.z).normalize();
  const camAng = Math.atan2(cam.z, cam.x);
  // azimuts (relatifs à la caméra) : on balaie la moitié gauche de la silhouette, le bord droit sort du cadre
  const PLAN = [{ tier: 0, n: 5, a0: 74, a1: -6, r: .1 }, { tier: 1, n: 4, a0: 70, a1: -2, r: .09 }, { tier: 2, n: 3, a0: 62, a1: 4, r: .078 }];
  let k = 0;
  for (const P of PLAN) {
    const cone = cones[P.tier], pos = cone.geometry.attributes.position;
    const B = []; for (let j = 0; j < 7; j++) B.push(V().fromBufferAttribute(pos, 8 + j).applyMatrix4(cone.matrixWorld));
    for (let i = 0; i < P.n; i++) {
      const ang = camAng + (lerp(P.a0, P.a1, i / Math.max(1, P.n - 1)) + R(-4, 4)) * Math.PI / 180;
      const dir = V(Math.cos(ang), 0, Math.sin(ang));
      // point du bord de l'étage dans cette direction (intersection rayon / polygone de base)
      let hit = null;
      for (let j = 0; j < 7; j++) {
        const a = B[j], b = B[(j + 1) % 7];
        const ax = a.x - axis.x, az = a.z - axis.z, bx = b.x - axis.x, bz = b.z - axis.z;
        const den = dir.x * (bz - az) - dir.z * (bx - ax); if (Math.abs(den) < 1e-6) continue;
        const s = (ax * (bz - az) - az * (bx - ax)) / den, u = (ax * dir.z - az * dir.x) / den;
        if (s > 0 && u >= 0 && u <= 1) hit = V().lerpVectors(a, b, u);
      }
      if (!hit) continue;
      const hang = V(axis.x + (hit.x - axis.x) * .9, hit.y - .012, axis.z + (hit.z - axis.z) * .9);
      const g = grp(hang.x, hang.y, hang.z), col = BAUBLE_COLS[k % 4];
      const mat = M(col, { roughness: .16, metalness: .35, emissive: col, emissiveIntensity: .1 });
      part(new THREE.CylinderGeometry(.0025, .0025, .05, 3), MAT.gold, 0, -.025, 0, g);
      part(new THREE.CylinderGeometry(.016, .016, .02, 6), MAT.gold, 0, -.055, 0, g);
      part(new THREE.IcosahedronGeometry(P.r, 1), mat, 0, -.06 - P.r, 0, g);
      noShadow(g);
      const t0 = T.xmas + T.xmasDt * k;
      baubles.push({ g, mat, t0, col: C(col), at: V(hang.x, hang.y - .06 - P.r, hang.z) });
      addGlint({ t0, p: [hang.x, hang.y - .06 - P.r, hang.z], s: .5, life: .3, col: C(col).lerp(C(0xffffff), .6).multiplyScalar(2.2) });
      ev(t0, "boule", { f: +(1480 * Math.pow(2, k * 1.15 / 11)).toFixed(1), v: .8 });
      k++;
    }
  }
  // étoile dorée à 5 branches, debout sur la pointe, face à la caméra de S10
  const apex = V().fromBufferAttribute(cones[2].geometry.attributes.position, 0).applyMatrix4(cones[2].matrixWorld);
  const sh = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .068 : .165; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const sg = new THREE.ExtrudeGeometry(sh, { depth: .035, bevelEnabled: true, bevelThickness: .012, bevelSize: .01, bevelSegments: 1 }); sg.translate(0, 0, -.0175);
  const smat = M(0xffcf4a, { roughness: .3, metalness: .5, emissive: 0xffb020, emissiveIntensity: .3 });
  starAt.set(apex.x, apex.y + .2, apex.z);
  star = { g: grp(starAt.x, starAt.y, starAt.z), mat: smat };
  part(sg, smat, 0, 0, 0, star.g); part(new THREE.CylinderGeometry(.008, .008, .12, 4), MAT.gold, 0, -.1, 0, star.g);
  star.g.rotation.y = Math.atan2(cam.x, cam.z); noShadow(star.g);
  addGlint({ t0: T.star, p: [starAt.x, starAt.y, starAt.z], s: 1.4, life: .75, spin: 1.2, col: C(0xfff0c0).multiplyScalar(3) });
  addGlint({ t0: T.star + .18, p: [starAt.x + .05, starAt.y + .04, starAt.z], s: .7, life: .45, spin: -1.6, col: C(0xffe8a0).multiplyScalar(2.2) });
  ev(T.star, "etoile");
}
function updXmas(t, night) {
  for (const b of baubles) {
    b.g.visible = t >= b.t0;
    if (!b.g.visible) continue;
    b.g.scale.setScalar(popS(t, b.t0, .2));
    b.g.rotation.set(wob(t, b.t0, .35, 13, 3.5), 0, wob(t, b.t0 + .05, .25, 11, 3.5));
    b.mat.emissiveIntensity = lerp(.08, .55, night) + 1.2 * bump(b.t0, b.t0 + .3, t);
  }
  if (star) {
    star.g.visible = t >= T.star;
    if (star.g.visible) {
      star.g.scale.setScalar(popS(t, T.star, .32));
      star.mat.emissiveIntensity = lerp(.3, 1.6, night) + 2.5 * bump(T.star, T.star + .5, t) + .15 * Math.sin(t * 5.3);
    }
  }
}

// ===========================================================================================================
// PLOUF DU CANARD (51.60) : couronne de gouttes balistiques + écume (les ronds et les ondes sont faits par m3)
const NSPL = 16;
let splashMesh, SPL = [];
function buildSplash() {
  splashMesh = instanced(new THREE.IcosahedronGeometry(1, 0), M(0xeefcff, { roughness: .15, emissive: 0x9fdcea, emissiveIntensity: .3 }), NSPL);
  ROOT.add(splashMesh);
  for (let i = 0; i < NSPL; i++) SPL.push({ az: i / NSPL * TAU + R(-.2, .2), vh: R(.4, 1.0), vu: R(1.2, 2.1), s: R(.013, .024), d: R(0, .04) });
  const [x, z] = DUCK.bath;
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; addPuff({ t0: T.splash + R(0, .05), p: [x + Math.cos(a) * .08, WATER_TOP + .03, z + Math.sin(a) * .08], v: [Math.cos(a) * .6, R(.2, .4), Math.sin(a) * .6], s0: .1, s1: .26, life: .5, a0: .55, col: 0xf2fcff, rise: 0 }); }
}
function updSplash(t) {
  const a0 = t - T.splash;
  if (a0 < 0 || a0 > 1.2) { splashMesh.count = 0; return; }
  const [x, z] = DUCK.bath; let n = 0;
  for (const s of SPL) {
    const a = a0 - s.d; if (a < 0) continue;
    const y = WATER_TOP + .03 + s.vu * a - .5 * GRAV * a * a; if (y < WATER_TOP) continue;
    _m4.makeScale(s.s, s.s * 1.3, s.s).setPosition(x + Math.cos(s.az) * (.07 + s.vh * a), y, z + Math.sin(s.az) * (.07 + s.vh * a));
    splashMesh.setMatrixAt(n++, _m4);
  }
  splashMesh.count = n; if (n) splashMesh.instanceMatrix.needsUpdate = true;
}

// ===========================================================================================================
// LUMIÈRES DE LA NUIT : bassin (2 PointLight cyan + émissifs de l'eau et des carreaux), lanternes (émissif + halo),
// guirlande (chenillard + 1 PointLight chaude), vitre du sauna (+ 1 PointLight). Budget : 4 PointLight.
let Lpool = [], Lbulb = null, Ldoor = null, glassBase = null;
const flick = (t, i = 0) => 1 + .05 * Math.sin(6.3 * t + i) + .035 * Math.sin(9.7 * t + 1.3 + 2 * i) + .025 * Math.sin(15.1 * t + .7 + i);
function buildLights() {
  Lpool = [pointLight(scene, COL.poolLight, -1, -.6, .9, 6), pointLight(scene, COL.poolLight, 1, -.6, .9, 6)];
  Lbulb = pointLight(scene, 0xffc070, .9, 1.45, .7, 7);
  Ldoor = pointLight(scene, 0xffa860, SAUNA.x, 1.0, SAUNA.doorZ + .5, 4.5);
}
const poolK = t => sm(T.pool, T.pool + T.poolD, t);
const wickK = (t, i) => eOut(k01(t, T.wick[i], .25));
const bulbK = (t, k) => eOut(k01(t, T.chase + T.chaseD * k / 12, .12));
const doorK = t => sm(T.door, T.door + .35, t);
function updLights(t, night) {
  const pk = poolK(t), fl = flick(t);
  Lpool[0].intensity = 8 * pk * flick(t, 1); Lpool[1].intensity = 8 * pk * flick(t, 2.5);
  if (SH.waterMat) SH.waterMat.emissiveIntensity = .9 * pk * fl;
  if (SH.tileMat) SH.tileMat.emissiveIntensity = .15 * pk * flick(t, 4);
  if (bucket.userData.water) bucket.userData.water.material.emissiveIntensity = 0;
  // lanternes : la mèche prend (éclat), puis la bougie vacille
  lanterns.forEach((L, i) => {
    const k = wickK(t, i), f = 1 + .09 * Math.sin(19 * t + i * 2.1) + .06 * Math.sin(31 * t + i) + .04 * Math.sin(47 * t + 3 * i);
    L.glass.emissiveIntensity = k * 1.5 * f + .9 * bump(T.wick[i], T.wick[i] + .25, t);
    L.flame.visible = k > .01;
    if (L.flame.visible) L.flame.scale.set(1, k * (1 + .18 * Math.sin(23 * t + i) + .1 * Math.sin(37 * t + 2 * i)), 1);
    L.halo.material.opacity = .42 * k * f; L.halo.visible = k > .01;
  });
  // guirlande en chenillard
  let on = 0;
  bulbs.forEach((b, k) => {
    const kk = bulbK(t, k), t1 = T.chase + T.chaseD * k / 12; on += kk;
    b.mat.emissiveIntensity = 2.2 * kk + 1.4 * bump(t1, t1 + .18, t) + (kk > .99 ? .08 * Math.sin(t * 3.1 + k * 1.7) : 0);
  });
  Lbulb.intensity = 3 * on / 13;
  // porte du sauna
  const dk = doorK(t);
  Ldoor.intensity = 2.6 * dk * (1 + .06 * Math.sin(11 * t) + .04 * Math.sin(17 * t + 1));
  if (SH.saunaGlassMat) SH.saunaGlassMat.emissiveIntensity = t < T.door ? (glassBase ?? .2) : lerp(glassBase ?? .2, 1.2, dk) * (1 + .05 * Math.sin(13 * t));
}

// ===========================================================================================================
// JETS DU BAIN (55.0 → fin) : 150 bulles (InstancedMesh) montent des 4 buses des murs longs en .6 s et éclatent ;
// écume et ronds au-dessus de chaque buse.
const NBUB = 150, NOZ = [[-1.2, PZ0 + .12, 1], [1.2, PZ0 + .12, 1], [-1.2, PZ1 - .12, -1], [1.2, PZ1 - .12, -1]];
const BUB_Y0 = -.72, RISE = .6;
let bubMesh, BUB = [], foamDiscs = [], foamRings = [];
function buildJets() {
  bubMesh = instanced(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xdffaff, transparent: true, opacity: .75, depthWrite: false }), NBUB);
  bubMesh.renderOrder = 1.9; ROOT.add(bubMesh);
  for (let i = 0; i < NBUB; i++) BUB.push({ n: i % 4, P: R(.62, .8), ph: R(0, 1), r: R(.014, .032), w: R(18, 30) });
  for (const [x, z] of NOZ) {
    const d = new THREE.Mesh(new THREE.CircleGeometry(1, 20), new THREE.MeshBasicMaterial({ map: softTex(), color: 0xf4feff, transparent: true, opacity: 0, depthWrite: false }));
    d.rotation.x = -Math.PI / 2; d.position.set(x, WATER_TOP + .012, z); d.renderOrder = 2.6; ROOT.add(d); foamDiscs.push(d);
    for (let j = 0; j < 2; j++) {
      const r = new THREE.Mesh(new THREE.TorusGeometry(1, .012, 3, 36), new THREE.MeshBasicMaterial({ color: 0xeafcff, transparent: true, opacity: 0, depthWrite: false }));
      r.rotation.x = Math.PI / 2; r.renderOrder = 2.5; ROOT.add(r); foamRings.push({ m: r, x, z, ph: j * .5 });
    }
  }
}
function updJets(t) {
  const a0 = t - T.jets;
  if (a0 < 0) { bubMesh.count = 0; foamDiscs.forEach(d => d.visible = false); foamRings.forEach(r => r.m.visible = false); return; }
  const ramp = clamp(a0 / .5);
  let n = 0;
  for (let i = 0; i < NBUB; i++) {
    const b = BUB[i], u = a0 / b.P - b.ph; if (u < 0) continue;
    const c = Math.floor(u), a = (u - c) * b.P; if (a > RISE + .07) continue;
    const [nx, nz, sz] = NOZ[b.n];
    const lat = (hr(i, c, 1) - .5) * .34, push = .05 + .16 * hr(i, c, 2);
    const k = Math.min(1, a / RISE), y = lerp(BUB_Y0, WATER_TOP - .01, Math.pow(k, .85));
    let s = b.r * (1 + .5 * k) * ramp;
    if (a > RISE) s *= 1.35 * (1 - (a - RISE) / .07);          // éclate en surface
    const x = nx + lat * (.4 + .6 * k) + .012 * Math.sin(b.w * a + i), z = nz + sz * push * (.3 + .7 * k) + .01 * Math.cos(b.w * a + 2 * i);
    _m4.makeScale(s, s, s).setPosition(x, y, z); bubMesh.setMatrixAt(n++, _m4);
  }
  bubMesh.count = n; if (n) bubMesh.instanceMatrix.needsUpdate = true;
  foamDiscs.forEach((d, i) => { d.visible = true; d.scale.setScalar(.3 + .04 * Math.sin(t * 7 + i * 2)); d.material.opacity = ramp * (.5 + .12 * Math.sin(t * 11 + i)); });
  foamRings.forEach((r, i) => {
    const P = .8, u = (a0 / P + r.ph) % 1, rad = .08 + .32 * eOut(u);
    r.m.visible = true; r.m.position.set(r.x, WATER_TOP + .008, r.z); r.m.scale.set(rad, rad, 1); r.m.material.opacity = .45 * ramp * (1 - u);
  });
}

// ===========================================================================================================
// NEIGE : flocons, tapis qui s'étale depuis le bassin, chapeaux sur les objets, stalactites, paquet qui glisse.
// ---------------------------------------------------------------- flocons (InstancedMesh, couleur par instance)
const NFL = 700, FL = [];
const FLAKE_BASE = C(0xaebdd2), FLAKE_CYAN = C(0x8fe9f7), FLAKE_AMBER = C(0xffcf96);
let flakeMesh, WARM = [];
function buildFlakes() {
  flakeMesh = instanced(new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .85, depthWrite: false }), NFL);
  flakeMesh.renderOrder = 4; ROOT.add(flakeMesh);
  for (let i = 0; i < NFL; i++) flakeMesh.setColorAt(i, FLAKE_BASE);
  for (let i = 0; i < NFL; i++) {
    const a = R(0, TAU), r = 8.5 * Math.sqrt(R(0, 1)), x = Math.cos(a) * r, z = .5 + Math.sin(a) * r;
    const onIsl = Math.hypot(x, z) < ISL - .15;
    FL.push({ x, z, top: 8, bot: onIsl ? 0 : -4.5, v: R(.75, 1.05), ph: R(0, 1), a: R(.08, .22), w: R(1.6, 3.2), p: R(0, TAU),
      s: R(.02, .03), t0: lerp(T.flakes[0], T.flakes[1], Math.pow(R(0, 1), .8)) });
  }
}
function updFlakes(t) {
  if (t < T.flakes[0]) { flakeMesh.count = 0; return; }
  const pk = poolK(t); let n = 0;
  for (let i = 0; i < NFL; i++) {
    const f = FL[i], age = t - f.t0; if (age < 0) continue;
    const H = f.top - f.bot, y = f.top - ((f.ph * H + f.v * (t - T.flakes[0])) % H);
    const x = f.x + f.a * Math.sin(f.w * t + f.p), z = f.z + f.a * Math.cos(f.w * .83 * t + 1.7 * f.p);
    if (y < WATER_TOP + .03 && inPool(x, z)) continue;               // fond dans l'eau chaude
    const s = f.s * Math.min(1, age / .35) * clamp((f.top - y) / .6);
    if (s < .002) continue;
    _m4.makeScale(s, s * 1.7, s).setPosition(x, y, z); flakeMesh.setMatrixAt(n, _m4);
    _c.copy(FLAKE_BASE);
    const wc = pk * clamp(1 - dPool(x, z) / 1.3) * clamp((3.4 - y) / 2.4);
    if (wc > .01) _c.lerp(FLAKE_CYAN, wc);
    let wa = 0; for (const L of WARM) { if (L.k < .01) continue; const dx = x - L.x, dy = y - L.y, dz = z - L.z; wa = Math.max(wa, L.k * Math.exp(-(dx * dx + dy * dy + dz * dz) / L.r2)); }
    if (wa > .01) _c.lerp(FLAKE_AMBER, Math.min(1, wa));
    flakeMesh.setColorAt(n, _c); n++;
  }
  flakeMesh.count = n;
  if (n) { flakeMesh.instanceMatrix.needsUpdate = true; flakeMesh.instanceColor.needsUpdate = true; }
}
function updWarm(t) {                                // sources chaudes qui teintent les flocons
  WARM.length = 0;
  bulbs.forEach((b, k) => WARM.push({ x: b.at.x, y: b.at.y - .07, z: b.at.z, r2: .45, k: bulbK(t, k) }));
  lanterns.forEach((L, i) => WARM.push({ x: L.g.position.x, y: L.g.position.y + .15, z: L.g.position.z, r2: .35, k: wickK(t, i) }));
  WARM.push({ x: SAUNA.x, y: 1.1, z: SAUNA.doorZ + .3, r2: .8, k: doorK(t) });
}

// ---------------------------------------------------------------- tapis de neige : copie du dessus de l'île (même
// triangles que la dalle d'herbe, 6 mm plus haut) + liseré qui déborde sur le bord ; révélé par un front radial
// (distance au bassin) dans le shader : bord doux, crête lumineuse, paillettes.
const BL = { front: { value: -1 }, crest: { value: 0 }, spark: { value: 0 }, pool: { value: new THREE.Vector4(PCX, PCZ, PHX, PHZ) } };
const FRONT_MAX = 6.4;
let blanket = null;
function blanketMaterial() {
  const m = M(COL.snow, { roughness: .9, emissive: 0x7d93c0, emissiveIntensity: 0, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uFront: BL.front, uCrest: BL.crest, uSpark: BL.spark, uPool: BL.pool });
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.)).xyz;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
      uniform float uFront, uCrest, uSpark; uniform vec4 uPool; varying vec3 vWP;
      float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }`)
      .replace("#include <color_fragment>", `#include <color_fragment>
      vec2 q = vWP.xz - uPool.xy; float dR = length(max(abs(q) - uPool.zw, 0.)); float ang = atan(q.y, q.x);
      float edge = uFront + .1 * sin(ang * 7. + 1.3) + .06 * sin(ang * 13. + 4.1) + .035 * sin(dR * 11.);
      float cov = 1. - smoothstep(edge - .06, edge + .02, dR);
      if (cov < .004) discard;
      diffuseColor.a *= cov;
      float crest = uCrest * smoothstep(edge - .6, edge - .02, dR) * cov;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.), crest * .35);
      vec2 cell = floor(vWP.xz / .09), fc = fract(vWP.xz / .09) - .5; float hs = h21(cell);
      float behind = edge - dR;
      float spk = uSpark * step(.975, hs) * smoothstep(.18, .05, length(fc)) * exp(-max(behind, 0.) * 2.2) * step(0., behind);`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
      totalEmissiveRadiance += vec3(.55, .62, .75) * crest + vec3(2.6, 2.8, 3.2) * spk;`);
  };
  m.customProgramCacheKey = () => "m5blanket";
  return m;
}
function buildBlanket() {
  let grass = null;
  if (SH.grassMat) scene.traverse(o => { if (!grass && o.isMesh && o.material === SH.grassMat) grass = o; });
  if (!grass) return;
  grass.updateMatrixWorld(true);
  const P = grass.geometry.attributes.position, mw = grass.matrixWorld, idx = grass.geometry.index;
  const vid = i => idx ? idx.getX(i) : i;
  const nTri = (idx ? idx.count : P.count) / 3, out = [], a = V(), b = V(), c = V(), n = V(), e1 = V(), e2 = V();
  const topRing = [], botRing = [];
  for (let f = 0; f < nTri; f++) {
    a.fromBufferAttribute(P, vid(3 * f)).applyMatrix4(mw); b.fromBufferAttribute(P, vid(3 * f + 1)).applyMatrix4(mw); c.fromBufferAttribute(P, vid(3 * f + 2)).applyMatrix4(mw);
    n.crossVectors(e1.subVectors(b, a), e2.subVectors(c, a));
    if (n.y > 0 && a.y > -.15 && b.y > -.15 && c.y > -.15) { for (const p of [a, b, c]) out.push(p.x, p.y + .006, p.z); continue; }
    if (n.y < 0 && a.y > -.15 && b.y > -.15 && c.y > -.15) { for (const p of [a, c, b]) out.push(p.x, p.y + .006, p.z); continue; }
    for (const p of [a, b, c]) {                      // sommets du pourtour (haut et bas des faces latérales extérieures)
      if (Math.hypot(p.x, p.z) < ISL * .9) continue;
      const ring = p.y > -.15 ? topRing : botRing;
      if (!ring.some(q => q.distanceToSquared(p) < 1e-6)) ring.push(p.clone());
    }
  }
  // liseré : bourrelet qui déborde puis coulures sur la face latérale de la dalle d'herbe
  const angOf = p => Math.atan2(p.z, p.x);
  topRing.sort((p, q) => angOf(p) - angOf(q)); botRing.sort((p, q) => angOf(p) - angOf(q));
  if (topRing.length >= 12 && topRing.length === botRing.length) {
    const N = topRing.length, SUB = 4, pts = [];
    for (let i = 0; i < N; i++) for (let s = 0; s < SUB; s++) {
      const u = s / SUB, j = (i + 1) % N;
      const tp = V().lerpVectors(topRing[i], topRing[j], u), bp = V().lerpVectors(botRing[i], botRing[j], u);
      const outv = V(tp.x, 0, tp.z).normalize(), dn = V().subVectors(bp, tp), depth = .05 + .09 * hr(i * 7 + s, 3.3);
      pts.push([tp.clone().add(V(0, .006, 0)), tp.clone().addScaledVector(outv, .04).add(V(0, -.012, 0)), tp.clone().addScaledVector(dn, depth / .4).addScaledVector(outv, .012)]);
    }
    const M3 = pts.length;
    for (let i = 0; i < M3; i++) {
      const A = pts[i], B = pts[(i + 1) % M3];
      for (let r = 0; r < 2; r++) {
        out.push(A[r].x, A[r].y, A[r].z, B[r].x, B[r].y, B[r].z, B[r + 1].x, B[r + 1].y, B[r + 1].z);
        out.push(A[r].x, A[r].y, A[r].z, B[r + 1].x, B[r + 1].y, B[r + 1].z, A[r + 1].x, A[r + 1].y, A[r + 1].z);
      }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(out, 3)); g.computeVertexNormals();
  blanket = new THREE.Mesh(g, blanketMaterial()); blanket.receiveShadow = true; blanket.castShadow = false; blanket.renderOrder = .5;
  blanket.material.side = THREE.DoubleSide; blanket.visible = false; ROOT.add(blanket);
}
// poudre soulevée par le front et paillettes : décrites au build
function buildWaveDust() {
  for (let i = 0; i < 70; i++) {
    const ang = i / 70 * TAU + R(-.04, .04), d = R(.3, 5.6);
    // point du sol à la distance d du bassin dans cette direction (depuis le bord du rectangle)
    const bx = PCX + Math.cos(ang) * 1e3, bz = PCZ + Math.sin(ang) * 1e3;
    const ex = clamp(bx, PX0, PX1), ez = clamp(bz, PZ0, PZ1);           // point du bord dans la direction
    const x = ex + Math.cos(ang) * d, z = ez + Math.sin(ang) * d;
    if (Math.hypot(x, z) > ISL - .2) continue;
    const td = T.wave + T.waveD * invEOut(clamp(dPool(x, z) / FRONT_MAX));
    addPuff({ t0: td, p: [x, .05, z], v: [Math.cos(ang) * R(.5, 1.0), R(.35, .6), Math.sin(ang) * R(.5, 1.0)], s0: .18, s1: R(.45, .7), life: R(.6, .9), a0: .5, col: 0xe8f0ff, rise: .05, night: true });
  }
}
function invEOut(y) { return 1 - Math.cbrt(1 - clamp(y)); }
function updBlanket(t) {
  if (!blanket) return;
  blanket.visible = t >= T.wave;
  if (!blanket.visible) return;
  const k = k01(t, T.wave, T.waveD);
  BL.front.value = k >= 1 ? 99 : FRONT_MAX * eOut(k);
  BL.crest.value = k >= 1 ? 0 : 1 - sm(.75, 1, k);
  BL.spark.value = k >= 1 ? 0 : 1 - sm(.6, 1, k);
}

// ---------------------------------------------------------------- chapeaux de neige (pop dans l'ordre de la distance)
const CAPS = [];
// chapeau d'un étage de sapin : coquille 2 cm au-dessus de la moitié haute du cône (sommets réels, jittés), bord en
// zigzag (coulures) et lèvre qui referme l'épaisseur ; enfant du cône, grandit depuis la pointe.
function tierCap(cone, seed) {
  const P = cone.geometry.attributes.position;
  const A = V().fromBufferAttribute(P, 0), B = []; for (let k = 0; k < 7; k++) B.push(V().fromBufferAttribute(P, 8 + k));
  const yMid = B.reduce((s, b) => s + b.y, 0) / 7, nf = [], ne = [];
  for (let k = 0; k < 7; k++) {
    const b0 = B[k], b1 = B[(k + 1) % 7], n = V().crossVectors(V().subVectors(b0, A), V().subVectors(b1, A)).normalize();
    const mid = V().addVectors(b0, b1).multiplyScalar(.5); if (n.dot(V(mid.x, 0, mid.z)) < 0) n.negate(); nf.push(n);
  }
  for (let k = 0; k < 7; k++) ne.push(V().addVectors(nf[(k + 6) % 7], nf[k]).normalize());
  const f = .46, dl = .022, out = [], Ap = A.clone().add(V(0, dl * 1.6, 0));
  const E = [], D = [], E2 = [], D2 = [];
  for (let k = 0; k < 7; k++) {
    const fe = f + .05 * (hr(seed, k, 1) - .5);
    E.push(V().lerpVectors(A, B[k], fe).addScaledVector(ne[k], dl));
    E2.push(V().lerpVectors(A, B[k], fe + .02).addScaledVector(ne[k], -.004));
    const mid = V().addVectors(B[k], B[(k + 1) % 7]).multiplyScalar(.5), fd = f + .07 + .11 * hr(seed, k, 2);
    D.push(V().lerpVectors(A, mid, fd).addScaledVector(nf[k], dl));
    D2.push(V().lerpVectors(A, mid, fd + .02).addScaledVector(nf[k], -.004));
  }
  const tri = (p, q, r) => out.push(p.x, p.y, p.z, q.x, q.y, q.z, r.x, r.y, r.z);
  for (let k = 0; k < 7; k++) {
    const k1 = (k + 1) % 7;
    tri(Ap, E[k], D[k]); tri(Ap, D[k], E[k1]);
    tri(E[k], E2[k], D2[k]); tri(E[k], D2[k], D[k]); tri(D[k], D2[k], E2[k1]); tri(D[k], E2[k1], E[k1]);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(out, 3)); g.computeVertexNormals();
  const m = part(g, MAT.snow, 0, 0, 0, cone); m.visible = false;
  return { m, apex: A, yMid };
}
// arête de neige sur une branche de l'arbre mort (enfant de la branche, sur son dessus)
function branchCap(br) {
  br.updateMatrixWorld(true);
  const p = br.geometry.parameters, L = p.height, rTop = p.radiusTop, rBot = p.radiusBottom;
  _q.setFromRotationMatrix(_m4.extractRotation(br.matrixWorld)).invert();
  const up = V(0, 1, 0).applyQuaternion(_q); up.y = 0; if (up.lengthSq() < 1e-6) up.set(1, 0, 0); up.normalize();   // « haut » ⟂ à l'axe
  const g = new THREE.CylinderGeometry(rTop * .75, rBot * .75, L * .86, 6); g.scale(1, 1, .5);
  g.rotateY(Math.atan2(up.x, up.z));
  const m = part(g, MAT.snow, up.x * (rTop + rBot) * .36, -L * .02, up.z * (rTop + rBot) * .36, br); m.visible = false;
  return m;
}
// chapeau du tonneau du sauna : croissant extrudé le long de l'axe (épais au sommet, fin sur les flancs)
let saunaCap = null, clump = null, saunaR = SAUNA.r;
function saunaCapGeometry(R0) {
  const sh = new THREE.Shape(), N = 22, th = a => .012 + .085 * Math.pow(Math.max(0, Math.cos(a * 1.15)), 1.4) + .01 * Math.sin(a * 9 + 1);
  for (let i = 0; i <= N; i++) { const a = lerp(-1.3, 1.3, i / N), r = R0 + th(a); i ? sh.lineTo(r * Math.sin(a), r * Math.cos(a)) : sh.moveTo(r * Math.sin(a), r * Math.cos(a)); }
  for (let i = N; i >= 0; i--) { const a = lerp(-1.3, 1.3, i / N), r = R0 - .015; sh.lineTo(r * Math.sin(a), r * Math.cos(a)); }
  const L = SAUNA.len + .07, g = new THREE.ExtrudeGeometry(sh, { depth: L, bevelEnabled: false, curveSegments: 1 });
  return { g, L, th };
}
function buildSaunaSnow(R0, doorZ) {
  saunaR = R0;
  const { g, L, th } = saunaCapGeometry(R0);
  if (saunaCap) { saunaCap.geometry.dispose(); ROOT.remove(saunaCap); }
  saunaCap = part(g, MAT.snow, SAUNA.x, SAUNA.y, doorZ + .035 - L); saunaCap.visible = false;
  saunaCap.userData.th = th;
  if (!clump) { clump = part(jit(new THREE.IcosahedronGeometry(.15, 1), .025), MAT.snow); clump.scale.set(1.15, .55, 1); }
  clump.userData.z = doorZ - .5;
}
// stalactites (InstancedMesh de 14 cônes, pivot en haut, pointe en bas) le long du bord avant du tonneau
const NICE = 14;
let iceMesh = null, ICE = [];
function buildIcicles(R0, doorZ) {
  if (!iceMesh) {
    const g = new THREE.ConeGeometry(1, 1, 5); g.rotateX(Math.PI); g.translate(0, -.5, 0);
    iceMesh = instanced(g, MAT.ice, NICE); ROOT.add(iceMesh);
  }
  ICE = [];
  const angs = [-70, -61, -52, -43, -34, -25, -15, 15, 25, 34, 43, 52, 61, 70];
  angs.forEach((deg, k) => {
    const a = deg * Math.PI / 180, x = SAUNA.x + (R0 + .005) * Math.sin(a), y = SAUNA.y + (R0 + .005) * Math.cos(a) - .01;
    const L = (.09 + .2 * Math.pow(Math.abs(deg) / 70, .7)) * (.7 + .5 * hr(k, 9.1));
    ICE.push({ x, y, z: doorZ + .03, L, r: .016 + .012 * hr(k, 4.4), t0: T.ice + T.iceDt * k });
  });
}
function updIcicles(t) {
  if (!iceMesh) return;
  if (t < T.ice) { iceMesh.count = 0; return; }
  let n = 0;
  for (const c of ICE) {
    if (t < c.t0) continue;
    const k = eOut(k01(t, c.t0, .32)), w = c.r * (.4 + .6 * Math.min(1, k * 1.6));
    _m4.makeScale(w, Math.max(.001, c.L * k), w).setPosition(c.x, c.y, c.z); iceMesh.setMatrixAt(n++, _m4);
  }
  iceMesh.count = n; if (n && t < T.ice + T.iceDt * NICE + .4) iceMesh.instanceMatrix.needsUpdate = true;
  else if (n) iceMesh.instanceMatrix.needsUpdate = true;
}
// paquet de neige qui glisse sur le flanc droit du tonneau (vers la caméra) puis tombe ; formule fermée
const CL = { a0: .42, a1: 1.26, slide: .7 };
function clumpAt(t, out) {
  const th = saunaCap?.userData.th || (() => .05), z = clump.userData.z;
  const rOn = a => saunaR + th(a) + .045;
  const s = t - T.clump;
  if (s < CL.slide) {
    const k = s < 0 ? 0 : s / CL.slide, a = CL.a0 + (CL.a1 - CL.a0) * k * k, r = rOn(a);
    out.set(SAUNA.x + r * Math.sin(a), SAUNA.y + r * Math.cos(a), z); return { a, air: 0 };
  }
  const a = CL.a1, r = rOn(a), w = 2 * (CL.a1 - CL.a0) / CL.slide * r, f = s - CL.slide;
  const x0 = SAUNA.x + r * Math.sin(a), y0 = SAUNA.y + r * Math.cos(a), vx = w * Math.cos(a), vy = -w * Math.sin(a);
  const y = y0 + vy * f - .5 * GRAV * f * f;
  out.set(x0 + vx * f, Math.max(.07, y), z); return { a, air: f, landed: y <= .07 };
}
function clumpLanding() {                               // instant d'arrivée au sol (pour le son et la poudre)
  const a = CL.a1, r = saunaR + .05 + .045, w = 2 * (CL.a1 - CL.a0) / CL.slide * r, y0 = SAUNA.y + r * Math.cos(a), vy = -w * Math.sin(a);
  const f = (vy + Math.sqrt(vy * vy + 2 * GRAV * (y0 - .07))) / GRAV;
  return { t: T.clump + CL.slide + f, x: SAUNA.x + r * Math.sin(a) + w * Math.cos(a) * f };
}
function updClump(t) {
  if (!clump) return;
  clump.visible = t >= saunaCapT;
  if (!clump.visible) return;
  if (t < T.clump) { clumpAt(T.clump, clump.position); clump.scale.set(1.15, .55, 1).multiplyScalar(Math.max(.001, backOut(k01(t, saunaCapT, .3)))); clump.rotation.set(0, 0, -CL.a0); return; }
  const st = clumpAt(t, clump.position);
  clump.rotation.set(0, 0, -st.a - st.air * 3);
  const L = clumpLanding(), dl = t - L.t;
  if (dl > 0) { const sq = Math.min(1, dl / .08); clump.scale.set(1.15 + .35 * sq, .55 - .25 * sq, 1 + .3 * sq); }
  else clump.scale.set(1.15, .55, 1);
}
let saunaCapT = 99;
// liste des chapeaux, horaires par distance au bassin, sons
function buildCaps() {
  const items = [];
  // sapins (y compris le grand sapin décoré) : les 3 étages éclatent de bas en haut
  (SH.pines || []).forEach((pine, pi) => {
    const cones = pine.userData?.cones; if (!cones) return;
    pine.updateMatrixWorld(true);
    const tiers = cones.map((c, j) => tierCap(c, pi * 3 + j));
    const p = V().setFromMatrixPosition(pine.matrixWorld);
    items.push({ kind: "pine", tiers, x: p.x, z: p.z, y: 1.6, v: .75, puff: tiers.map((tc, j) => V().copy(tc.apex).applyMatrix4(cones[j].matrixWorld)) });
  });
  // arbre mort : 3 branches + sommet du tronc
  if (SH.treeBranches?.length) {
    const ms = SH.treeBranches.map(branchCap), tp = SH.tree ? V().setFromMatrixPosition(SH.tree.matrixWorld) : V(-4.3, 0, -1.4);
    const top = part(new THREE.SphereGeometry(.12, 7, 3, 0, TAU, 0, Math.PI / 2), MAT.snow, tp.x, 2.2, tp.z); top.scale.set(1, .5, 1); top.visible = false;
    items.push({ kind: "tree", ms: [...ms, top], x: tp.x, z: tp.z, y: 2, v: .55 });
  }
  // sauna (croissant + paquet de neige)
  items.push({ kind: "sauna", x: SAUNA.x, z: SAUNA.z, y: SAUNA.y + SAUNA.r, v: .9 });
  // lanternes, poteau
  lanterns.forEach((L, i) => items.push({ kind: "small", ms: [L.cap], x: L.x, z: L.z, y: .35, v: .3, rot: true }));
  items.push({ kind: "small", ms: [post.userData.cap, armG.userData.cap], x: POST.x, z: POST.z, y: 2.3, v: .45 });
  // margelles : petits tas aux 4 coins extérieurs (loin de la vapeur du bain)
  for (const [sx, sz] of [[-1, PZ0 - .38], [1, PZ0 - .38], [-1, PZ1 + .38], [1, PZ1 + .38]]) {
    const m = part(jit(new THREE.SphereGeometry(.2, 8, 4, 0, TAU, 0, Math.PI / 2), .02), MAT.snow, sx * 2.47, .078, sz); m.scale.set(1, .32, 1); m.visible = false;
    items.push({ kind: "small", ms: [m], x: sx * 2.47, z: sz, y: .1, v: .3 });
  }
  // horaires : proportionnels à la distance au bassin, puis écartés d'au moins 75 ms pour les sons
  items.forEach(it => it.d = dPool(it.x, it.z));
  items.sort((a, b) => a.d - b.d);
  const dmin = items[0].d, dmax = items[items.length - 1].d;
  let last = -1;
  items.forEach(it => {
    let tt = lerp(T.caps[0], T.caps[1], (it.d - dmin) / Math.max(.01, dmax - dmin));
    if (tt < last + .075) tt = last + .075; last = tt; it.t0 = tt;
    ev(tt, "flump", { v: it.v });
    if (it.kind === "sauna") saunaCapT = tt;
    // poudre au moment du pop
    const pts = it.puff || [V(it.x, it.y, it.z)];
    pts.forEach((p, j) => { for (let q = 0; q < 4; q++) { const a = R(0, TAU); addPuff({ t0: tt + .04 * j, p: [p.x, p.y, p.z], v: [Math.cos(a) * R(.4, .8), R(.1, .4), Math.sin(a) * R(.4, .8)], s0: .12, s1: R(.35, .55), life: R(.45, .7), a0: .4, col: 0xeef4ff, night: true }); } });
    CAPS.push(it);
  });
}
function updCaps(t) {
  for (const it of CAPS) {
    const on = t >= it.t0;
    if (it.kind === "pine") it.tiers.forEach((tc, j) => {
      const t0 = it.t0 + .05 * j; tc.m.visible = t >= t0;
      if (tc.m.visible) { const s = popS(t, t0, .3); tc.m.scale.setScalar(s); tc.m.position.copy(tc.apex).multiplyScalar(1 - s); }
    });
    else if (it.kind === "sauna") {
      if (!saunaCap) continue;
      saunaCap.visible = on; if (on) { const s = lerp(.9, 1, backOut(k01(t, it.t0, .32))); saunaCap.scale.set(s, s, 1); }
    } else it.ms.forEach((m, j) => { const t0 = it.t0 + .04 * j; m.visible = t >= t0; if (m.visible) { const s = popS(t, t0, .26); m.userData.s0 ??= m.scale.clone(); m.scale.copy(m.userData.s0).multiplyScalar(s); } });
  }
}

// ---------------------------------------------------------------- bande de neige au bord de la terrasse (si m4 l'a
// construite) : apparaît quand le front de la vague la dépasse
let deckStrip = null;

// ===========================================================================================================
// BOUFFÉE DE VAPEUR DEVANT L'OBJECTIF (62.10 → 62.5) : masque la coupe de la boucle (retour au jour 1)
function buildLensPuff() {
  // la caméra de fin est connue (pose d'ouverture) : la bouffée passe entre elle et le bain
  const cam = V(12.0, 9.4, 17.2), tgt = V(0, 0, .8), dir = V().subVectors(tgt, cam).normalize();
  for (let i = 0; i < 5; i++) {
    const d = 3.2 + i * .35, p = V().copy(cam).addScaledVector(dir, d);
    addPuff({ t0: T.puff + i * .05, p: [p.x - 1.1 + i * .3, p.y - .5 + R(-.15, .15), p.z + R(-.2, .2)], v: [.9, .55, 0], drag: 1.5, s0: .9, s1: R(2.0, 2.6), life: .55, a0: .38, col: 0xe8f4ff, rise: .2, lens: true });
  }
}

// ---------------------------------------------------------------- mise à jour des particules
const _pc = new THREE.Color();
function updFx(t, moonK) {
  bbReset(PUFF);
  for (const p of PUFFS) {
    const a = t - p.t0; if (a < 0 || a > p.life) continue;
    const k = a / p.life, dr = (1 - Math.exp(-p.drag * a)) / p.drag;
    let al = p.a0 * Math.min(1, a / .05) * Math.pow(1 - k, 1.6);
    if (p.lens) al = p.a0 * Math.sin(Math.PI * k);
    _pc.copy(p.col); if (p.night) _pc.multiplyScalar(lerp(1, .55, moonK));
    bbPush(PUFF, p.p[0] + p.v[0] * dr, p.p[1] + p.v[1] * dr + p.rise * a, p.p[2] + p.v[2] * dr, lerp(p.s0, p.s1, eOut(k)), al, _pc);
  }
  bbDone(PUFF);
  bbReset(GLINT);
  for (const g of GLINTS) {
    const a = t - g.t0; if (a < 0 || a > g.life) continue;
    const k = a / g.life, s = g.s * Math.sin(Math.PI * Math.min(1, k * 1.15)) ** .7;
    bbPush(GLINT, g.p[0], g.p[1], g.p[2], s, 1 - k * k, g.col, g.spin * a + .3);
  }
  // pointes des stalactites qui scintillent à la fin de leur pousse
  for (const c of ICE) { const a = t - (c.t0 + .26); if (a < 0 || a > .3) continue; _pc.setRGB(1.8, 2.3, 2.6); bbPush(GLINT, c.x, c.y - c.L, c.z + .01, .2 * Math.sin(Math.PI * a / .3), 1, _pc, a * 2); }
  bbDone(GLINT);
}

// ===========================================================================================================
let state = "";
function resetPre() {                                   // avant la fenêtre : tout est caché, les émissifs partagés à 0
  if (state === "pre") return;
  ROOT.visible = false;
  for (const L of [...Lpool, Lbulb, Ldoor]) if (L) L.intensity = 0;
  if (SH.waterMat) SH.waterMat.emissiveIntensity = 0;
  if (SH.tileMat) SH.tileMat.emissiveIntensity = 0;
  if (SH.saunaGlassMat && glassBase != null) SH.saunaGlassMat.emissiveIntensity = glassBase;
  state = "pre";
}

export function build() {
  setSeed(505);
  scene.add(ROOT); ROOT.name = "m5_nuit";
  buildMats();
  PUFF = billboards(240, softTex(), false, 3.2); GLINT = billboards(48, glintTex(), true, 4.5);
  buildProps(); buildBulbs();
  placeSaunaProps(SAUNA.r, SAUNA.doorZ, 1.47);
  buildXmas(); buildSplash(); buildLights(); buildJets();
  buildFlakes(); buildBlanket(); buildWaveDust();
  buildSaunaSnow(SAUNA.r, SAUNA.doorZ); buildIcicles(SAUNA.r, SAUNA.doorZ);
  buildCaps(); buildLensPuff();
  // ---- sons
  T.towel.forEach((t0, i) => ev(t0 + T.towelFall, "serviette", { v: [.9, .8, .75][i] }));
  T.lantern.forEach(t0 => ev(t0, "lanterne"));
  ev(T.wreath, "couronne");
  ev(T.arm + .2, "toc", { f: 520, v: .45 });
  ev(T.wire, "clips", { n: 8 });
  ev(T.bulb, "pop", { n: 13, v: .3 });
  ev(T.chime, "carillon", { n: 6 });
  ev(T.bucket + .42 * .364, "toc", { f: 380, v: .8 });
  ev(T.ladle + .2, "toc", { f: 820, v: .5 });
  ev(T.pool, "projecteur");
  T.wick.forEach(t0 => ev(t0, "meche"));
  ev(T.chase, "guirlande", { n: 13 });
  ev(T.door, "interrupteur");
  ev(T.jets, "bulles_on");
  ev(T.wave, "neige", { d: 2.5 }); ev(T.wave, "neige_vague");
  ICE.forEach((c, k) => ev(c.t0, "glace", { v: +(.55 + .3 * hr(k, 2.2)).toFixed(2) }));
  ev(T.chime2, "carillon", { n: 2 });
  const L = clumpLanding(); ev(T.clump, "flump", { d: +(L.t - T.clump).toFixed(2), v: .8 });
  for (let i = 0; i < 6; i++) { const a = R(0, TAU); addPuff({ t0: L.t, p: [L.x, .08, clump.userData.z], v: [Math.cos(a) * R(.4, .9), R(.15, .45), Math.sin(a) * R(.4, .9)], s0: .12, s1: R(.35, .5), life: R(.5, .7), a0: .5, col: 0xeef4ff, night: true }); }
  ev(T.chime3, "carillon", { n: 1 });
  ev(T.plic, "plic", { v: .4 });
}

// link : ajuste ce qui dépend du sauna et de la terrasse de m4 (si présents) ; sinon les valeurs du contrat restent
export function link() {
  if (SH.saunaGlassMat) glassBase = SH.saunaGlassMat.emissiveIntensity ?? .2;
  const ray = new THREE.Raycaster(), hits = [];
  const probe = (objs, from, dir, ok) => {
    ray.set(from, dir); hits.length = 0; ray.intersectObjects(objs, true, hits);
    const h = hits.find(h => h.object.visible !== false && ok(h)); return h || null;
  };
  try {
    if (SH.saunaGroup) {
      SH.saunaGroup.updateMatrixWorld(true);
      const top = probe([SH.saunaGroup], V(SAUNA.x, 4, SAUNA.z + .3), V(0, -1, 0), h => h.point.y > SAUNA.y + .6);
      const R0 = top ? clamp(top.point.y - SAUNA.y, .85, 1.15) : SAUNA.r;
      const front = probe([SH.saunaGroup], V(SAUNA.x - .55, 1.0, 0), V(0, 0, -1), h => h.point.z > SAUNA.doorZ - .35);
      const doorZ = front ? clamp(front.point.z, SAUNA.doorZ - .3, SAUNA.doorZ + .1) : SAUNA.doorZ;
      let wy = 1.47;
      if (SH.saunaDoorGlass) { const bb = new THREE.Box3().setFromObject(SH.saunaDoorGlass); if (!bb.isEmpty()) wy = clamp((bb.min.y + bb.max.y) / 2, 1.1, 1.75); }
      placeSaunaProps(R0, doorZ, wy); buildSaunaSnow(R0, doorZ); buildIcicles(R0, doorZ);
      Ldoor.position.set(SAUNA.x, 1.0, doorZ + .5);
    }
  } catch (e) { console.warn(`[m5] sauna : ${e.message}`); }
  try {                                                 // terrasse : bande de neige sur le bord avant
    const objs = scene.children.filter(o => o !== ROOT && o.isMesh !== undefined);
    const h = probe(objs, V(0, 1, DECK.z1 - .05), V(0, -1, 0), h => h.point.y > .05 && h.point.y < .2);
    if (h) {
      const y = h.point.y;
      deckStrip = part(jit(new THREE.BoxGeometry(DECK.x1 - DECK.x0 - .06, .024, .09, 24, 1, 1), .006), MAT.snow, 0, y + .012, DECK.z1 - .05);
      deckStrip.visible = false;
      lanterns.forEach(L => { if (L.deck) L.g.position.y = y; });
    }
  } catch (e) { console.warn(`[m5] terrasse : ${e.message}`); }
}

export function update(t) {
  if (t < T.t0 - .02) { resetPre(); return; }
  state = "on"; ROOT.visible = true;
  const night = nightK(t), moonK = sm(54.5, 57, t);
  MAT.snow.emissiveIntensity = .5 * moonK;
  if (blanket) blanket.material.emissiveIntensity = .5 * moonK;
  updProps(t); updXmas(t, night); updSplash(t);
  updLights(t, night); updJets(t);
  updWarm(t); updFlakes(t);
  updBlanket(t); updCaps(t); updIcicles(t); updClump(t);
  if (deckStrip) { deckStrip.visible = t >= T.wave + T.waveD * invEOut((DECK.z1 - PZ1) / FRONT_MAX); }
  updFx(t, moonK);
}
