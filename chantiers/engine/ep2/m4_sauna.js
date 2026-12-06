// ===========================================================================================================
// Module m4_sauna — épisode 2, fenêtre 34.6 → 47.6 s (plans S7 puis S8 de scene2.js), plus la terrasse et le banc
// patinés, visibles dès l'image 0 (l'accroche), et la vapeur / les fumées qui durent jusqu'à la fin.
//
//   0 → 39.75   terrasse (8 lames) et banc gris argenté, mousse et lichen
//   34.75/34.95 deux berceaux tombent derrière le bassin (poutre)
//   35.15→37.35 22 douves glissent en place, du bas vers le haut en alternant (douve : 2 douves par note pentatonique)
//   37.50       la douve-clé ferme le fût par le haut (cle, coup HÉROS) : le tonneau se tasse, sciure
//   37.75/37.95 fond arrière, puis façade avec son encadrement de porte (toc)
//   38.08/38.38/38.68  trois cerclages glissent sur le fût et se serrent en 6 crans calés sur le son (cliquet)
//   39.00       la cheminée tombe sur le dos du tonneau (tole)
//   39.03→39.14 la porte vitrée se referme et claque (vitre, loquet)
//   39.20→39.52 le film de protection bleu se décolle de la vitre en s'enroulant (comme la bâche), puis s'envole
//   39.58→42.62 ponceuse : elle arrive, ponce la terrasse en zigzag (le bois miel apparaît derrière le patin, front en V
//               qui suit le patin), saute sur le banc et le ponce, redescend, finit au coin, s'arrête et s'envole
//   42.50→43.32 chiffon huilé en 3 passes de droite à gauche : le bois fonce et brille (huile)
//   43.55       le poêle en fonte atterrit à côté du bassin (fonte, coup HÉROS 2)
//   43.90/44.05 deux tuyaux de cuivre poussent du poêle, passent par-dessus la margelle et plongent dans l'eau
//   44.25→44.89 9 pierres de sauna tombent dans le panier, autour du conduit (pierre, hauteur montante)
//   44.84→45.50 billot ; la porte du foyer s'ouvre (loquet) ; une bûche tombe sur le billot (buche), la hache la fend
//               (hache), les deux moitiés volent dans le foyer (buche ×2), la porte claque (porte_fonte)
//   45.64→46.13 une boîte d'allumettes tombe sur le billot, l'allumette craque (allumette), s'enflamme et file dans la
//               grille d'air du poêle
//   46.15       le feu prend (feu_on) : vitre du foyer, lumière qui vacille, fumée du poêle jusqu'à la fin
//   46.36→46.98 une louche verse de l'eau sur les pierres : bouffée de vapeur (vapeur)
//   47.0 → fin  vapeur au-dessus du bassin (plus dense la nuit, teintée de cyan près de l'eau)
//   54.6 → fin  fumée de la cheminée du sauna
//
// Registre : SH.saunaGroup (le tonneau, origine sur son axe), SH.saunaDoor (groupe dont l'origine est le centre de la
// face extérieure de la porte fermée, +z local vers l'extérieur, monde ≈ (-1.6, .96, -2.15)), SH.saunaDoorGlass,
// SH.saunaGlassMat (émissif 0xffa860, intensité .2 posée au build : ce module n'y touche plus, m5 l'allume la nuit),
// SH.stove (groupe), SH.stoveWindowMat, SH.fireLight, SH.steam (InstancedMesh des quads doux), SH.deck (8 lames),
// SH.bench (groupe du banc).
// Tout est une fonction pure de t (formules fermées) ; hasard : R() au build (après setSeed) ou hr().
// ===========================================================================================================
import { THREE, scene, M, mk, box, cyl, group, jit, ev, instanced, clamp, lerp, sm, lin, eOut, eIn, eInOut, backOut, hr, R, setSeed, V, C } from "../core.js";
import { SH, COL, DECK, BENCH, SAUNA, STOVE, X_SAND, WATER_TOP, POOL, nightK, skinMat, cutPlane, setCut, softTex, pointLight } from "./layout.js";

const TAU = Math.PI * 2, GRAV = 9.8;
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _c = new THREE.Color(), _c2 = new THREE.Color();
const _e = new THREE.Euler(), _s = new THREE.Vector3();
const bump = (a, b, t) => { const k = (t - a) / (b - a); return k <= 0 || k >= 1 ? 0 : Math.sin(Math.PI * k); };
const vnoise = (t, s) => { const i = Math.floor(t), f = t - i; return lerp(hr(i, s, 3.1), hr(i + 1, s, 3.1), f * f * (3 - 2 * f)); };
const keys = (K, t) => {                                   // [[t, valeur], ...] interpolé (smoothstep)
  if (t <= K[0][0]) return K[0][1];
  for (let i = 1; i < K.length; i++) if (t <= K[i][0]) return lerp(K[i - 1][1], K[i][1], sm(K[i - 1][0], K[i][0], t));
  return K[K.length - 1][1];
};
const colKeys = (K, t, out) => {
  if (t <= K[0][0]) return out.set(K[0][1]);
  for (let i = 1; i < K.length; i++) if (t <= K[i][0]) return out.set(K[i - 1][1]).lerp(_c2.set(K[i][1]), sm(K[i - 1][0], K[i][0], t));
  return out.set(K[K.length - 1][1]);
};
function canvas(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; }
function texOf(c, wrap = false) {
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const rgba = (r, g, b, a) => `rgba(${r | 0},${g | 0},${b | 0},${a.toFixed(3)})`;
const noShadow = m => { m.castShadow = false; return m; };

// ---------------------------------------------------------------- horaires (s)
const T = {
  cradle: [34.75, 34.95], cradleFall: .2, cradleH: 1.6,
  stave0: 35.15, staveDt: (37.35 - 35.15) / 21, slide: .12,
  key: 37.50, keySlide: .17,
  disc: [37.75, 37.95],
  band: [38.08, 38.38, 38.68],
  chimney: 39.00,
  door: [39.03, 39.14],                     // la porte (déjà ouverte) pivote et claque
  film: [39.20, 39.52], filmFly: 39.60,     // décollement (le « zip » final du son tombe à 39.52), envol avant la coupe
  sIn: [39.58, 39.68], sand: [39.75, 42.30], sOff: [42.30, 42.36], sLift: [42.36, 42.62],
  oil: [42.50, 42.78, 43.06, 43.32],       // début de chaque passe, fin de la dernière
  stove: 43.55, stoveFall: .3,
  pipe: [43.90, 44.05], pipeGrow: .15,
  stone0: 44.25, stoneDt: .08, stoneFall: .15,
  stump: 44.84, fDoorOpen: [44.92, 45.02], log: 45.00, logFall: .13, chop: 45.12, swing: .11,
  half: [[45.14, 45.30], [45.19, 45.37]], fDoorShut: [45.42, 45.50],
  mbox: 45.64, strike: [45.85, 45.93], flip: [46.03, 46.13], fire: 46.15,
  ladle: [46.36, 46.98], tip: [46.55, 46.65], vapeur: 46.70,
  steam: 47.0, saunaSmoke: 54.6,
};
// coups de la sangle à cliquet (recette r_cliquet de sfx2.py : écart .055 s × .93 par coup, dent la plus forte à +19 ms)
const CLICKS = (() => { const a = []; let x = 0, g = .055; for (let k = 0; k < 6; k++) { a.push(x + .019); x += g; g *= .93; } return a; })();
const NOTES = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.26, 783.99, 880.0, 1046.5];

// ===========================================================================================================
// QUADS DOUX (vapeur, fumées, poussières, flammes) : InstancedMesh de quads tournés vers la caméra dans le shader
// (aucune lecture de la caméra côté JS), alpha et rotation par instance ; couleur linéaire (> 1 : halo du bloom).
function billboards(n, tex) {
  const g = new THREE.PlaneGeometry(1, 1);
  const aA = new THREE.InstancedBufferAttribute(new Float32Array(n), 1), aR = new THREE.InstancedBufferAttribute(new Float32Array(n), 1);
  g.setAttribute("aAlpha", aA); g.setAttribute("aRot", aR);
  const mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: tex } }, transparent: true, depthWrite: false,
    vertexShader: `attribute float aAlpha; attribute float aRot; varying float vA; varying vec2 vUv; varying vec3 vC;
      void main() {
        vec4 c = modelViewMatrix * instanceMatrix * vec4(0., 0., 0., 1.);
        float s = length(instanceMatrix[0].xyz), cr = cos(aRot), sr = sin(aRot);
        c.xy += mat2(cr, sr, -sr, cr) * position.xy * s;
        gl_Position = projectionMatrix * c; vUv = uv; vA = aAlpha;
        #ifdef USE_INSTANCING_COLOR
          vC = instanceColor;
        #else
          vC = vec3(1.);
        #endif
      }`,
    fragmentShader: `uniform sampler2D map; varying float vA; varying vec2 vUv; varying vec3 vC;
      void main() { float a = texture2D(map, vUv).a * vA; if (a < .003) discard; gl_FragColor = vec4(vC, a); }`,
  });
  const mesh = instanced(g, mat, n); mesh.renderOrder = 3; mesh.receiveShadow = false;
  for (let i = 0; i < n; i++) mesh.setColorAt(i, _c.set(0xffffff));
  return { mesh, aA, aR, n: 0, max: n };
}
function bbPush(B, x, y, z, s, a, col, rot = 0) {
  if (B.n >= B.max || a < .003 || s <= 0) return;
  _m4.makeScale(s, s, s).setPosition(x, y, z);
  B.mesh.setMatrixAt(B.n, _m4); B.mesh.setColorAt(B.n, col); B.aA.array[B.n] = a; B.aR.array[B.n] = rot; B.n++;
}
function bbEnd(B) {
  B.mesh.count = B.n;
  if (B.n) { B.mesh.instanceMatrix.needsUpdate = true; B.mesh.instanceColor.needsUpdate = true; B.aA.needsUpdate = true; B.aR.needsUpdate = true; }
}
function cloudTex() {                                      // bouffée bosselée (plusieurs disques doux) pour la fumée
  const [c, g] = canvas(128, 128);
  for (let k = 0; k < 8; k++) {
    const a = k / 7 * TAU + R(-.4, .4), r = k ? R(16, 30) : 0, x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r, rr = k ? R(20, 30) : 36;
    const gr = g.createRadialGradient(x, y, 0, x, y, rr);
    gr.addColorStop(0, "rgba(255,255,255,.5)"); gr.addColorStop(.55, "rgba(255,255,255,.28)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  }
  return texOf(c);
}
// bouffée décrite au build : { t0, p:[x,y,z], v:[vx,vy,vz], drag, rise, s0, s1, life, a0, col, rot }
let soft, smoke;
const PUFFS = [];
function addPuff(o) { PUFFS.push({ drag: 3, rise: .2, rot: R(0, TAU), ...o, col: C(o.col) }); }
function updPuffs(t) {
  for (const p of PUFFS) {
    const a = t - p.t0; if (a < 0 || a > p.life) continue;
    const k = a / p.life, dr = (1 - Math.exp(-p.drag * a)) / p.drag;
    const al = p.a0 * Math.min(1, a / .05) * Math.pow(1 - k, 1.5);
    bbPush(soft, p.p[0] + p.v[0] * dr, p.p[1] + p.v[1] * dr + p.rise * a, p.p[2] + p.v[2] * dr, lerp(p.s0, p.s1, eOut(k)), al, p.col, p.rot + .4 * a);
  }
}
function dustRing(t0, x, y, z, n, r, col = 0xb9ab8c, s1 = .5, a0 = .45) {
  for (let j = 0; j < n; j++) {
    const a = j / n * TAU + R(-.3, .3), c = Math.cos(a), s = Math.sin(a);
    addPuff({ t0: t0 + R(0, .03), p: [x + c * r, y, z + s * r], v: [c * R(.8, 1.3), R(.1, .3), s * R(.8, 1.3)], s0: .12, s1: s1 * R(.8, 1.2), life: R(.5, .75), a0, col });
  }
}

// ===========================================================================================================
// ÉCLATS SOLIDES (sciure, copeaux, gouttes) : InstancedMesh, trajectoire balistique fermée, posés au sol puis fondus.
// éclat : { t0, p, v, g, life, s, spin:[ax,ay,az], floor, col }
function bitsMesh(n, geo, mat) {
  const mesh = instanced(geo, mat, n); mesh.receiveShadow = false;
  for (let i = 0; i < n; i++) mesh.setColorAt(i, _c.set(0xffffff));
  return { mesh, list: [], n: 0 };
}
let chips, drops;
function addBit(B, o) {
  const b = { g: GRAV, floor: -9, spin: [R(-14, 14), R(-14, 14), R(-14, 14)], ...o, col: C(o.col ?? 0xffffff) };
  const dy = b.p[1] - b.floor;                             // instant d'arrivée au sol (formule fermée)
  b.land = dy <= 0 ? 0 : (b.v[1] + Math.sqrt(b.v[1] * b.v[1] + 2 * b.g * dy)) / b.g;
  B.list.push(b);
}
function updBits(B, t) {
  B.n = 0;
  for (const b of B.list) {
    const a = t - b.t0; if (a < 0 || a > b.life) continue;
    const af = Math.min(a, b.land);
    const x = b.p[0] + b.v[0] * af, y = b.p[1] + b.v[1] * af - .5 * b.g * af * af, z = b.p[2] + b.v[2] * af;
    const sc = b.s * (1 - eIn(clamp((a - b.life * .6) / (b.life * .4))));
    if (sc <= 0) continue;
    _e.set(b.spin[0] * af, b.spin[1] * af, b.spin[2] * af); _q.setFromEuler(_e);
    _m4.compose(_v.set(x, Math.max(y, b.floor), z), _q, _s.set(sc, sc * (b.flat ?? 1), sc));
    B.mesh.setMatrixAt(B.n, _m4); B.mesh.setColorAt(B.n, b.col); B.n++;
  }
  B.mesh.count = B.n;
  if (B.n) { B.mesh.instanceMatrix.needsUpdate = true; B.mesh.instanceColor.needsUpdate = true; }
}

// ===========================================================================================================
// TERRASSE ET BANC. Chaque pièce = bois neuf « miel » (base), peau huilée (+3 mm) et peau grise patinée (+6 mm),
// révélées / effacées par des plans de coupe en x. Le ponçage suit le patin : sur chaque lame, le front est en retard
// de SAND_LAG·|z patin − z lame|/1.3 (un V qui pointe vers le patin et ne recule jamais). Mousse en relief : elle saute
// quand le front passe.
const SAND = { x0: -2.55, x1: 2.55, zMid: 3.55, zAmp: .65, f: 1.6, up: [-2.08, -1.78], down: [-.62, -.32] };
const SAND_LAG = .25;
const plankZ = k => DECK.zFirst + DECK.pitch * k;
const sandU = t => lin(T.sand[0], T.sand[1], t);
const padX = t => lerp(SAND.x0, SAND.x1, sandU(t));
const zigZ = t => SAND.zMid - SAND.zAmp * Math.cos(TAU * SAND.f * (Math.max(t, T.sand[0]) - T.sand[0]));
const onBench = x => x < BENCH.x ? sm(SAND.up[0], SAND.up[1], x) : 1 - sm(SAND.down[0], SAND.down[1], x);
function padPos(t, out) {                                  // centre du dessous du patin (x, y, z)
  const x = padX(t), b = onBench(x);
  const zb = BENCH.z + .05 * Math.sin(TAU * 2.4 * (t - T.sand[0]));
  out[0] = x; out[2] = lerp(zigZ(t), zb, b);
  out[1] = lerp(DECK.top + .006, BENCH.seatTop + .006, b) + .17 * Math.sin(Math.PI * b);
  return out;
}
const _pp = [0, 0, 0];
function sandFront(zk, t) {                                // x du front de ponçage sur une lame centrée en zk
  if (t < T.sand[0]) return -9;
  if (t >= T.sand[1]) return 9;
  padPos(t, _pp);
  return _pp[0] + .12 - SAND_LAG * Math.abs(_pp[2] - zk) / 1.3 * (1 - sm(42.05, T.sand[1], t));
}
const benchFront = t => t < T.sand[0] ? -9 : t >= T.sand[1] ? 9 : padX(t) + .05;
function clothX(t) {                                       // chiffon : 3 passes de droite à gauche
  const X = [2.68, .95, -.85, -2.68], K = T.oil;
  if (t <= K[0]) return X[0];
  for (let i = 0; i < 3; i++) if (t <= K[i + 1]) return lerp(X[i], X[i + 1], eInOut(lin(K[i], K[i + 1], t)));
  return X[3];
}
const oilFront = t => t < T.oil[0] ? 9 : t >= T.oil[3] ? -9 : clothX(t);

// bois gris patiné (fibres, fentes, nœuds, lichen, mousse sur les bords) : u le long de la pièce
function greyWood(W, H, o = {}) {
  const [c, g] = canvas(W, H);
  g.fillStyle = "#8d887b"; g.fillRect(0, 0, W, H);
  for (let i = 0; i < W / 18; i++) {                       // longues nuances
    const l = R(-1, 1); g.fillStyle = l > 0 ? rgba(214, 210, 196, l * .14) : rgba(48, 45, 38, -l * .16);
    g.fillRect(R(-40, W), 0, R(W * .02, W * .16), H);
  }
  for (let i = 0; i < H * .9; i++) {                       // fibres ondulées
    const y0 = R(0, H), a = R(.2, H * .03), ph = R(0, TAU), f = R(.003, .012);
    g.strokeStyle = R(0, 1) < .7 ? rgba(58, 54, 46, R(.1, .3)) : rgba(196, 192, 178, R(.1, .22)); g.lineWidth = R(.5, 1.3);
    g.beginPath(); for (let x = -8; x <= W + 8; x += 12) { const y = y0 + a * Math.sin(x * f + ph); x > -8 ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
  }
  for (let i = 0; i < W / 170; i++) {                      // fentes
    const x = R(0, W), y = R(H * .2, H * .8), l = R(30, 150);
    g.strokeStyle = rgba(36, 33, 28, R(.45, .75)); g.lineWidth = R(.8, 1.8);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + l * .5, y + R(-1.5, 1.5)); g.lineTo(x + l, y + R(-2, 2)); g.stroke();
  }
  for (let i = 0; i < W / 330; i++) {                      // nœuds
    const x = R(20, W - 20), y = R(H * .25, H * .75), r = R(3, 6);
    g.fillStyle = rgba(68, 60, 48, .7); g.beginPath(); g.ellipse(x, y, r * 1.8, r, 0, 0, TAU); g.fill();
    g.strokeStyle = rgba(60, 54, 44, .35); g.lineWidth = 1; g.beginPath(); g.ellipse(x, y, r * 3, r * 1.7, 0, 0, TAU); g.stroke();
  }
  for (const u of o.nails || []) for (const v of [.28, .72]) {   // clous rouillés sur les solives
    const x = u * W, y = v * H; g.fillStyle = rgba(108, 58, 30, .85); g.beginPath(); g.arc(x, y, 2.4, 0, TAU); g.fill();
    g.fillStyle = rgba(120, 66, 36, .25); g.beginPath(); g.ellipse(x + 4, y, 7, 3, 0, 0, TAU); g.fill();
  }
  for (let i = 0; i < W / 70; i++) {                       // lichen pâle
    const x = R(0, W), y = R(0, H), r = R(1.5, 4.5);
    g.fillStyle = rgba(204, 202, 160, R(.35, .6)); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    g.strokeStyle = rgba(170, 168, 120, .5); g.lineWidth = .8; g.beginPath(); g.arc(x, y, r * 1.5, 0, TAU); g.stroke();
  }
  const moss = ["#5c7a2c", "#6f8f36", "#4b6626", "#86a046"];
  const blob = (x, y, r) => {
    for (let k = 0; k < 6; k++) {
      g.fillStyle = moss[(k + (x | 0)) % 4]; g.globalAlpha = R(.6, .95);
      g.beginPath(); g.arc(x + R(-r, r), y + R(-r * .6, r * .6), r * R(.35, .8), 0, TAU); g.fill();
    }
    g.globalAlpha = 1;
  };
  const edge = o.moss ?? 1;
  for (let i = 0; i < W / 26 * edge; i++) { const top = R(0, 1) < .5; blob(R(0, W), top ? R(0, H * .14) : R(H * .86, H), R(2, 5)); }
  for (let i = 0; i < W / 140 * edge; i++) blob(R(0, W), R(H * .2, H * .8), R(2, 4));
  for (let i = 0; i < 8 * edge; i++) blob(R(0, 1) < .5 ? R(0, W * .04) : R(W * .96, W), R(0, H), R(3, 6));
  return texOf(c);
}
// bois neuf (fibres claires) : multiplié par la couleur miel, puis huilée
function freshWood(W, H) {
  const [c, g] = canvas(W, H);
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, W, H);
  for (let i = 0; i < W / 22; i++) { g.fillStyle = rgba(222, 196, 170, R(.08, .28)); g.fillRect(R(-40, W), 0, R(W * .02, W * .12), H); }
  for (let i = 0; i < H * .8; i++) {
    const y0 = R(0, H), a = R(.2, H * .04), ph = R(0, TAU), f = R(.003, .014);
    g.strokeStyle = rgba(170, 116, 70, R(.08, .26)); g.lineWidth = R(.5, 1.4);
    g.beginPath(); for (let x = -8; x <= W + 8; x += 12) { const y = y0 + a * Math.sin(x * f + ph); x > -8 ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
  }
  for (let i = 0; i < W / 420; i++) {
    const x = R(20, W - 20), y = R(H * .25, H * .75), r = R(3, 5);
    g.fillStyle = rgba(150, 96, 56, .55); g.beginPath(); g.ellipse(x, y, r * 1.7, r, 0, 0, TAU); g.fill();
  }
  return texOf(c);
}
// une pièce de bois à 3 couches ; planes = [plan du ponçage, plan de l'huile]
function layeredPiece(w, h, d, x, y, z, parent, greyTex, freshTex, sandPlane, oilPlane, tint = 0) {
  const honey = M(C(COL.honey).offsetHSL(tint * .01, 0, tint * .025), { map: freshTex });
  const base = box(w, h, d, honey, x, y, z, parent);
  const oilM = skinMat(C(COL.oiled).offsetHSL(tint * .01, 0, tint * .02), [oilPlane], { map: freshTex, roughness: .42, metalness: .05 });
  const oil = noShadow(box(w + .006, h + .003, d + .006, oilM, x, y + .0015, z, parent));
  const greyM = skinMat(C(0xffffff).offsetHSL(0, 0, tint * .03), [sandPlane], { map: greyTex, roughness: .95 });
  const grey = noShadow(box(w + .012, h + .006, d + .012, greyM, x, y + .003, z, parent));
  return { base, oil, grey };
}
let deckPlanes = [], benchPlane, oilPlane, deckPieces = [], bench, tufts, tuftList = [];
function buildDeck() {
  oilPlane = cutPlane("x", "above"); setCut(oilPlane, 9);
  const L = DECK.x1 - DECK.x0, nails = [-2.4, -1.2, 0, 1.2, 2.4].map(x => (x - DECK.x0) / L);
  // sous-couche sombre : les joints entre lames ne laissent pas voir l'herbe
  noShadow(box(L - .02, .06, DECK.z1 - DECK.z0 - .01, M(0x2d2922), 0, .03, (DECK.z0 + DECK.z1) / 2));
  for (let k = 0; k < DECK.n; k++) {
    const p = cutPlane("x", "above"); setCut(p, -9); deckPlanes.push(p);
    const piece = layeredPiece(L, DECK.top, DECK.plankW, 0, DECK.top / 2, plankZ(k), scene,
      greyWood(1024, 44, { nails, moss: k === 0 || k === DECK.n - 1 ? 1.4 : 1 }), freshWood(1024, 44), p, oilPlane, R(-1, 1));
    deckPieces.push(piece);
  }
  SH.deck = deckPieces.map(p => p.base);
}
function buildBench() {
  benchPlane = cutPlane("x", "above"); setCut(benchPlane, -9);
  bench = group(BENCH.x, DECK.top, BENCH.z);
  const seatY = BENCH.seatTop - DECK.top - .04, sw = (BENCH.d - .03) / 3;
  for (let k = 0; k < 3; k++) layeredPiece(BENCH.w, .08, sw, 0, seatY, (k - 1) * (sw + .015), bench, greyWood(512, 26, { moss: .8 }), freshWood(512, 26), benchPlane, oilPlane, R(-1, 1));
  for (const sx of [-1, 1]) layeredPiece(.08, seatY - .04, .38, sx * .55, (seatY - .04) / 2, 0, bench, greyWood(128, 128, { moss: .5 }), freshWood(128, 128), benchPlane, oilPlane, R(-1, 1));
  layeredPiece(1.02, .05, .05, 0, .12, 0, bench, greyWood(256, 16, { moss: .3 }), freshWood(256, 16), benchPlane, oilPlane, 0);
  SH.bench = bench;
}
// touffes de mousse en relief : dans les joints, sur les bords, sur le banc ; chacune saute quand le ponçage la rattrape
function buildTufts() {
  const geo = new THREE.IcosahedronGeometry(1, 0);
  tufts = instanced(geo, M(0xffffff, { roughness: 1 }), 90);
  tufts.castShadow = false; tufts.receiveShadow = true;
  const greens = [0x5c7a2c, 0x6f8f36, 0x4b6626, 0x7d9a3e];
  const add = (x, y, z, s, front) => {
    // instant où le front de ponçage atteint la touffe (échantillonné au build)
    let tr = 99; for (let t = T.sand[0]; t <= T.sand[1] + .01; t += .004) if (front(t) >= x - .02) { tr = t; break; }
    tuftList.push({ x, y, z, s, sy: R(.35, .55), yaw: R(0, TAU), tr, j: [R(-.4, .4), R(.6, 1.1), R(-.4, .4)] });
    tufts.setColorAt(tuftList.length - 1, _c.set(greens[tuftList.length % 4]).offsetHSL(0, 0, R(-.04, .04)));
  };
  for (let k = 0; k < DECK.n - 1; k++) for (let i = 0; i < 6; i++) {
    const x = R(-2.5, 2.5), z = plankZ(k) + .1; if (Math.hypot(x - 2.35, z - 2.85) < .25) continue;   // coin du canard
    add(x, DECK.top + .004, z, R(.018, .03), t => sandFront(z, t));
  }
  for (let i = 0; i < 10; i++) { const x = R(-2.5, 2.5), z = DECK.z1 - .01; add(x, DECK.top - .01, z, R(.022, .035), t => sandFront(plankZ(7), t)); }
  for (let i = 0; i < 8; i++) {
    const x = R(-2.5, 2.5), k = Math.floor(R(0, DECK.n)), z = plankZ(k) + R(-.06, .06);
    if (Math.hypot(x - 2.35, z - 2.85) < .25) continue;
    add(x, DECK.top + .008, z, R(.014, .022), t => sandFront(plankZ(k), t));
  }
  for (let i = 0; i < 7; i++) add(BENCH.x + R(-.65, .65), BENCH.seatTop + .006, BENCH.z + R(-.18, .18), R(.012, .02), benchFront);
  tufts.count = tuftList.length; tufts.instanceColor.needsUpdate = true;
}
function updDeck(t) {
  deckPlanes.forEach((p, k) => setCut(p, sandFront(plankZ(k), t)));
  setCut(benchPlane, benchFront(t));
  setCut(oilPlane, oilFront(t));
  if (t > T.sand[1] + .3 && tufts.userData.done) return;
  tufts.userData.done = t > T.sand[1] + .3;
  let n = 0;
  for (const f of tuftList) {
    const a = t - f.tr;
    if (a > .35) continue;
    let x = f.x, y = f.y, z = f.z, sc = f.s, rot = 0;
    if (a > 0) {                                           // arrachée par le patin : petit saut, puis disparaît
      x += f.j[0] * a; y += f.j[1] * a - .5 * GRAV * a * a; z += f.j[2] * a; rot = 9 * a;
      sc *= 1 - eIn(clamp(a / .35)); y = Math.max(y, f.y);
    }
    _e.set(rot, f.yaw, rot * .7); _q.setFromEuler(_e);
    _m4.compose(_v.set(x, y, z), _q, _s.set(sc, sc * f.sy, sc * 1.3));
    tufts.setMatrixAt(n, _m4); n++;
  }
  // l'ordre des instances ne change pas tant que rien ne part ; sinon on recopie les couleurs dans l'ordre
  let i = 0; for (const f of tuftList) { if (t - f.tr > .35) continue; tufts.setColorAt(i++, _c.copy(f.col || (f.col = new THREE.Color().fromArray(tufts.instanceColor.array, tuftList.indexOf(f) * 3)))); }
  tufts.count = n; tufts.instanceMatrix.needsUpdate = true; tufts.instanceColor.needsUpdate = true;
}

// ===========================================================================================================
// PONCEUSE ORBITALE (jaune, dessus noir, patin rond, cartouche à poussière) et CHIFFON HUILÉ
let sander, sPad, sBody, cloth;
function buildSander() {
  sander = group(); sander.visible = false;
  const yellow = M(0xf2c230, { roughness: .5 }), black = M(0x222222, { roughness: .6 }), grey = M(0x7b8084, { metalness: .3, roughness: .45 });
  sPad = group(0, 0, 0, sander);
  cyl(.12, .12, .03, 16, black, 0, .021, 0, sPad);
  noShadow(cyl(.117, .117, .006, 16, M(0xc9b27e, { roughness: 1 }), 0, .003, 0, sPad));          // papier de verre
  sBody = group(0, 0, 0, sander);
  cyl(.11, .125, .05, 16, yellow, 0, .06, 0, sBody);
  box(.22, .09, .26, yellow, -.02, .125, 0, sBody);
  box(.2, .035, .22, black, -.02, .185, 0, sBody);
  mk(new THREE.SphereGeometry(.055, 10, 7), black, .05, .2, 0, sBody).scale.y = .8;              // pommeau
  const can = cyl(.04, .04, .14, 12, grey, -.17, .12, 0, sBody); can.rotation.z = Math.PI / 2;     // cartouche
  noShadow(cyl(.042, .042, .02, 12, M(0x3a3d40), -.245, .12, 0, sBody)).rotation.z = Math.PI / 2;
  box(.05, .03, .08, black, .07, .125, .132, sBody);                                                // interrupteur
}
function buildCloth() {
  cloth = group(); cloth.visible = false;
  const g = jit(new THREE.BoxGeometry(.2, .035, .15, 3, 1, 2), .006);
  mk(g, M(0xd8d2c4, { roughness: 1 }), 0, .0175, 0, cloth);
  noShadow(box(.17, .004, .12, M(0xb8834a, { roughness: .5 }), 0, .0005, 0, cloth));              // dessous imbibé
  noShadow(box(.06, .02, .15, M(0xcfc8b8, { roughness: 1 }), -.05, .04, 0, cloth));                // pli
}
const _sp = [0, 0, 0];
function updSander(t) {
  sander.visible = t >= T.sIn[0] && t < T.sLift[1];
  if (!sander.visible) return;
  const ts = clamp(t, T.sand[0], T.sand[1]);
  padPos(ts, _sp);
  let [x, y, z] = _sp, rz = 0, rx = 0, sc = 1;
  const run = t >= T.sand[0] - .05 && t < T.sOff[1];
  if (t < T.sIn[1]) { const k = lin(T.sIn[0], T.sIn[1], t); y += .6 * (1 - k * k); }               // arrive d'en haut
  else if (t < T.sIn[1] + .1) y += .012 * bump(T.sIn[1], T.sIn[1] + .1, t);
  if (t >= T.sLift[0]) { const k = lin(T.sLift[0], T.sLift[1], t); y += 1.5 * eIn(k); rz = .5 * eIn(k); rx = -.3 * k; sc = 1 - eIn(clamp((k - .55) / .45)); }
  // vibration (moteur) : corps ±5 mm, patin en orbite
  const spin = run ? sm(39.70, 39.80, t) * (1 - sm(T.sOff[0], T.sOff[1], t)) : 0;
  const ox = .005 * spin * Math.sin(t * 611), oz = .005 * spin * Math.cos(t * 557), oy = .002 * spin * Math.sin(t * 733);
  const yaw = .06 * Math.sin(TAU * SAND.f * (ts - T.sand[0]) + 1) * (1 - onBench(x));
  sander.position.set(x, y, z); sander.rotation.set(rx, yaw, rz); sander.scale.setScalar(Math.max(sc, .001));
  sBody.position.set(ox, oy, oz);
  sPad.position.set(.004 * spin * Math.cos(t * 260), 0, .004 * spin * Math.sin(t * 260));
}
function updCloth(t) {
  cloth.visible = t >= T.oil[0] - .06 && t < T.oil[3] + .1;
  if (!cloth.visible) return;
  const x = clothX(t), z = 3.55 + .6 * Math.sin(TAU * 2.6 * (t - T.oil[0]));
  let y = DECK.top + .004, sc = 1;
  if (t < T.oil[0]) y += .3 * (1 - lin(T.oil[0] - .06, T.oil[0], t));
  if (t > T.oil[3]) { const k = lin(T.oil[3], T.oil[3] + .1, t); y += .4 * k; sc = 1 - k; }
  const vz = Math.cos(TAU * 2.6 * (t - T.oil[0]));
  cloth.position.set(x, y, z); cloth.rotation.set(0, .5 * vz, 0); cloth.scale.setScalar(Math.max(sc, .001));
}

// ===========================================================================================================
// SAUNA TONNEAU : berceaux, 22 douves + la clé, fonds, cerclages à cliquet, porte vitrée (film de protection),
// cheminée. Repère local du groupe : origine sur l'axe, axe du fût = z, porte côté +z.
const SR = SAUNA.r, SLEN = SAUNA.len, NST = 23, ST_T = .09, ST_W = TAU * SR / NST * .985;
const DISC_Z = SLEN / 2 - .1 - .04;                        // fonds en retrait de 10 cm sous l'avancée des douves
const BAND_Z = [-.75, 0, .75], BAND_R = 1.0, BAND_LOOSE = 1.075;
const DOOR = { w: .62, h: 1.4, y: -.12, z: DISC_Z + .04 + .0255 };
const CHIM = { x: .28, z: -.6 };
let sauna, cradles = [], staves = [], discs = [], doorDark, doorFrame, bands = [], chimney, doorHinge, door, glass, filmF, filmB, filmGeo, filmRest;
function staveTex() {
  const [c, g] = canvas(32, 256);
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, 32, 256);
  for (let i = 0; i < 14; i++) { g.fillStyle = rgba(150, 104, 62, R(.08, .22)); g.fillRect(R(0, 32), 0, R(.6, 2), 256); }
  for (let i = 0; i < 3; i++) { g.fillStyle = rgba(120, 78, 44, .4); g.beginPath(); g.ellipse(R(6, 26), R(20, 236), 2.5, 5, 0, 0, TAU); g.fill(); }
  return texOf(c);
}
function boardsTex(cols) {                                 // fonds : planches verticales
  const [c, g] = canvas(256, 256);
  for (let i = 0; i < 9; i++) {
    g.fillStyle = cols[i % cols.length]; g.fillRect(i * 28.5, 0, 29, 256);
    for (let k = 0; k < 7; k++) { g.fillStyle = rgba(120, 74, 40, R(.06, .18)); g.fillRect(i * 28.5 + R(2, 26), 0, R(.6, 1.6), 256); }
    g.fillStyle = "rgba(60,34,18,.55)"; g.fillRect(i * 28.5, 0, 1.6, 256);
  }
  return texOf(c);
}
function saunaInterior() {                                 // vue à travers la vitre : lambris, gradins, seau, poêle rougeoyant
  const [c, g] = canvas(256, 512);
  const grd = g.createLinearGradient(0, 0, 0, 512); grd.addColorStop(0, "#ffd9a0"); grd.addColorStop(.55, "#eaa35c"); grd.addColorStop(1, "#9c5a2c");
  g.fillStyle = grd; g.fillRect(0, 0, 256, 512);
  for (let x = 6; x < 256; x += 22) { g.fillStyle = "rgba(122,62,22,.18)"; g.fillRect(x, 0, 2, 512); }
  const lamp = g.createRadialGradient(70, 80, 4, 70, 80, 130); lamp.addColorStop(0, "rgba(255,248,214,.95)"); lamp.addColorStop(1, "rgba(255,226,160,0)");
  g.fillStyle = lamp; g.fillRect(0, 0, 256, 300);
  g.fillStyle = "#6b3b1c"; g.fillRect(52, 60, 36, 10);                                     // applique
  const bench = (y, h) => {
    for (let k = 0; k < 3; k++) { g.fillStyle = k % 2 ? "#d9a060" : "#e6b072"; g.fillRect(0, y + k * 9, 256, 8); }
    g.fillStyle = "#7a4220"; g.fillRect(0, y + 27, 256, 3);
    for (let x = 0; x < 256; x += 16) { g.fillStyle = x % 32 ? "#b97a40" : "#c88a4c"; g.fillRect(x, y + 30, 15, h); }
    g.fillStyle = "rgba(60,30,12,.35)"; g.fillRect(0, y + 30, 256, 4);
  };
  bench(228, 70); bench(352, 66);
  g.fillStyle = "#f2ece0"; g.fillRect(28, 214, 70, 16); g.fillStyle = "#c0503a"; g.fillRect(28, 219, 70, 3); g.fillRect(28, 225, 70, 2);  // serviette
  g.fillStyle = "#a8642c"; g.beginPath(); g.moveTo(36, 316); g.lineTo(84, 316); g.lineTo(80, 352); g.lineTo(40, 352); g.fill();        // seau
  g.fillStyle = "#3a2a20"; g.fillRect(37, 322, 46, 3); g.fillRect(39, 342, 42, 3);
  g.strokeStyle = "#7a4a22"; g.lineWidth = 4; g.beginPath(); g.moveTo(66, 318); g.lineTo(96, 270); g.stroke();
  g.fillStyle = "#2b2420"; g.fillRect(168, 330, 70, 130); g.fillRect(196, 0, 14, 300);                                                 // poêle
  const fire = g.createRadialGradient(203, 400, 2, 203, 400, 40); fire.addColorStop(0, "#fff0a0"); fire.addColorStop(.5, "#ff9a30"); fire.addColorStop(1, "#c04010");
  g.fillStyle = fire; g.fillRect(180, 378, 46, 44);
  for (let k = 0; k < 9; k++) { g.fillStyle = k % 2 ? "#7a7570" : "#9a948c"; g.beginPath(); g.ellipse(176 + (k % 5) * 14, 322 - Math.floor(k / 5) * 9, 9, 7, 0, 0, TAU); g.fill(); }
  g.fillStyle = "#5a3418"; g.fillRect(0, 470, 256, 42); for (let x = 0; x < 256; x += 40) { g.fillStyle = "rgba(0,0,0,.25)"; g.fillRect(x, 470, 2, 42); }
  return texOf(c);
}
function filmTex() {                                       // film bleu imprimé (texte en biais) : se lit comme un film
  const [c, g] = canvas(128, 256);
  g.fillStyle = "rgba(150,205,240,.85)"; g.fillRect(0, 0, 128, 256);
  g.save(); g.translate(64, 128); g.rotate(-.6); g.fillStyle = "rgba(255,255,255,.55)"; g.font = "bold 15px sans-serif";
  for (let y = -200; y < 200; y += 34) for (let x = -160; x < 160; x += 104) g.fillText("PROTECT", x + (y / 34 % 2) * 52, y);
  g.restore();
  g.strokeStyle = "rgba(255,255,255,.6)"; g.lineWidth = 3; g.strokeRect(3, 3, 122, 250);
  return texOf(c);
}
function cradleGeo() {                                     // berceau : bloc dont le dessus épouse le fût (rayon 1.0)
  const sh = new THREE.Shape(), Rr = SR + ST_T / 2 + .005, hw = .8, n = 14;
  sh.moveTo(-hw, 0); sh.lineTo(hw, 0); sh.lineTo(hw, .52);
  for (let i = 0; i <= n; i++) { const x = lerp(hw - .06, -hw + .06, i / n); sh.lineTo(x, SAUNA.y - Math.sqrt(Rr * Rr - x * x)); }
  sh.lineTo(-hw, .52); sh.lineTo(-hw, 0);
  const g = new THREE.ExtrudeGeometry(sh, { depth: .25, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 1 });
  g.translate(0, 0, -.125); return g;
}
function buildSauna() {
  // berceaux (dans la scène, pas dans le groupe : le fût se tasse dessus)
  const cradleMat = M(0x8a5a33), cg = cradleGeo();
  for (const dz of [.7, -.7]) { const m = mk(cg, cradleMat, SAUNA.x, 0, SAUNA.z + dz); m.visible = false; cradles.push(m); }
  sauna = group(SAUNA.x, SAUNA.y, SAUNA.z); sauna.visible = false;
  const stex = staveTex(), smats = COL.stave.map(c => M(c, { map: stex, roughness: .8 }));
  const sgeo = new THREE.BoxGeometry(ST_W, ST_T, SLEN);
  // ordre de pose : les deux du bas, puis en alternant gauche / droite vers le haut ; la clé (i = 0) en dernier
  const order = []; for (let i = 11; i >= 1; i--) order.push(i, -i);
  order.forEach((i, n) => {
    const th = Math.PI / 2 + i * TAU / NST, m = mk(sgeo, smats[(i + 33) % 3], 0, 0, 0, sauna);
    staves.push({ m, th, t1: T.stave0 + n * T.staveDt, d: T.slide, off: .5 });
    ev(T.stave0 + n * T.staveDt, "douve", { f: NOTES[n >> 1], v: .75 });
  });
  const key = mk(sgeo, M(COL.stave[2], { map: stex, roughness: .8 }), 0, 0, 0, sauna);
  staves.push({ m: key, th: Math.PI / 2, t1: T.key, d: T.keySlide, off: .85, key: true });
  // fonds : planches verticales ; la façade porte l'encadrement de porte et l'ouverture sombre
  const dgeo = new THREE.CylinderGeometry(SR - .03, SR - .03, .08, NST); dgeo.rotateX(Math.PI / 2);
  const dmat = M(0xffffff, { map: boardsTex(["#a8743f", "#b98552", "#9c6a3a"]), roughness: .85 });
  for (const s of [-1, 1]) { const m = mk(dgeo, dmat, 0, 0, s * DISC_Z, sauna); discs.push(m); }
  doorFrame = group(0, 0, 0, discs[1]);
  doorFrame.position.set(0, 0, 0);
  const fm = M(0x8a5530, { roughness: .8 }), fz = .04 + .015;
  for (const sx of [-1, 1]) box(.06, DOOR.h + .06, .03, fm, sx * (DOOR.w / 2 + .03), DOOR.y, fz, doorFrame);
  box(DOOR.w + .12, .06, .03, fm, 0, DOOR.y + DOOR.h / 2 + .03, fz, doorFrame);
  box(DOOR.w + .16, .05, .05, fm, 0, DOOR.y - DOOR.h / 2 - .02, fz + .01, doorFrame);
  doorDark = noShadow(mk(new THREE.PlaneGeometry(DOOR.w, DOOR.h), M(0x2a1608, { roughness: 1 }), 0, DOOR.y, .0405, doorFrame));
  // cerclages : tore + boucle à cliquet (côté caméra, en haut à gauche)
  const bm = M(0x2c2b2a, { metalness: .55, roughness: .45 }), tg = new THREE.TorusGeometry(BAND_R, .018, 6, 56);
  BAND_Z.forEach((z, i) => {
    const g = group(0, 0, z, sauna);
    noShadow(mk(tg, bm, 0, 0, 0, g));
    const th = 2.45, buckle = group(Math.cos(th) * (BAND_R + .02), Math.sin(th) * (BAND_R + .02), 0, g);
    buckle.rotation.z = th - Math.PI / 2;
    box(.11, .03, .06, bm, 0, 0, 0, buckle);
    const lever = group(-.04, .015, 0, buckle); box(.1, .012, .045, M(0x8a8f94, { metalness: .6, roughness: .35 }), .05, .006, 0, lever);
    bands.push({ g, buckle, lever, t0: T.band[i], z, from: z > 0 ? 1.35 : -1.35 });
    ev(T.band[i], "cliquet");
  });
  // cheminée sur le dos du tonneau
  chimney = group(CHIM.x, 0, CHIM.z, sauna);
  const cm = M(0x1e1e1e, { metalness: .4, roughness: .5 });
  cyl(.07, .07, .95, 10, cm, 0, 1.38, 0, chimney);
  cyl(.13, .15, .05, 12, M(0x3a3a3c, { metalness: .4, roughness: .5 }), 0, .955, 0, chimney);
  const cap = cyl(.0, .15, .07, 10, cm, 0, 1.97, 0, chimney); cap.castShadow = true;
  for (const a of [0, 2.1, 4.2]) box(.012, .08, .012, cm, Math.cos(a) * .065, 1.9, Math.sin(a) * .065, chimney);
  // porte vitrée (charnière à droite, ouvre vers l'extérieur)
  doorHinge = group(DOOR.w / 2, DOOR.y, DOOR.z, sauna);
  door = group(-DOOR.w / 2, 0, 0, doorHinge);
  const wm = M(0x7a4b2a, { roughness: .75 }), dt = .045, rail = .08;
  for (const sx of [-1, 1]) box(rail, DOOR.h, dt, wm, sx * (DOOR.w / 2 - rail / 2), 0, 0, door);
  box(DOOR.w - 2 * rail, rail, dt, wm, 0, DOOR.h / 2 - rail / 2, 0, door);
  box(DOOR.w - 2 * rail, rail, dt, wm, 0, -.32, 0, door);
  box(DOOR.w - 2 * rail, rail, dt, wm, 0, -DOOR.h / 2 + rail / 2, 0, door);
  for (let k = 0; k < 3; k++) box((DOOR.w - 2 * rail) / 3 - .006, .26, dt * .7, M(k % 2 ? 0x82512e : 0x744627, { roughness: .8 }), (k - 1) * (DOOR.w - 2 * rail) / 3, -.49, 0, door);
  const itex = saunaInterior();
  const gm = new THREE.MeshStandardMaterial({ map: itex, emissive: 0xffa860, emissiveMap: itex, emissiveIntensity: .2, roughness: .15, metalness: .1 });
  glass = noShadow(mk(new THREE.PlaneGeometry(DOOR.w - 2 * rail, .9), gm, 0, .17, 0, door));
  box(.03, .24, .03, M(0x4a2a16, { roughness: .6 }), -DOOR.w / 2 + .12, -.02, dt / 2 + .02, door);    // poignée
  for (const y of [.5, -.5]) noShadow(box(.02, .1, .02, M(0x2a2a2a, { metalness: .6 }), DOOR.w / 2 - .01, y, dt / 2 + .006, door));
  // film de protection : grille déformée à chaque image pendant le décollement (dessus bleu, dessous blanchâtre)
  filmGeo = new THREE.PlaneGeometry(DOOR.w - 2 * rail - .012, .888, 12, 24);
  filmRest = Float32Array.from(filmGeo.attributes.position.array);
  const ftex = filmTex();
  filmF = noShadow(mk(filmGeo, new THREE.MeshStandardMaterial({ map: ftex, transparent: true, roughness: .25, metalness: 0, depthWrite: false, side: THREE.FrontSide }), 0, .17, .004, door));
  const gB = new THREE.BufferGeometry(); gB.setAttribute("position", filmGeo.attributes.position); gB.setAttribute("normal", filmGeo.attributes.normal); gB.setIndex(filmGeo.index);
  filmB = noShadow(mk(gB, new THREE.MeshStandardMaterial({ color: 0xe9f3f8, transparent: true, opacity: .85, roughness: .5, side: THREE.BackSide, depthWrite: false }), 0, .17, .004, door));
  filmF.renderOrder = filmB.renderOrder = 1.5; filmF.frustumCulled = filmB.frustumCulled = false;
  SH.saunaGroup = sauna; SH.saunaDoor = door; SH.saunaDoorGlass = glass; SH.saunaGlassMat = gm;
  // sons
  ev(T.cradle[0], "poutre"); ev(T.cradle[1], "poutre");
  ev(T.key, "cle"); ev(T.disc[0], "toc", { f: 520 }); ev(T.disc[1], "toc", { f: 610 });
  ev(T.chimney, "tole", { v: .45 }); ev(T.door[1], "vitre"); ev(T.door[1] + .025, "loquet"); ev(T.film[0], "scotch", { d: T.film[1] - T.film[0] + .02 });
  // poussières et sciure
  T.cradle.forEach((t, i) => dustRing(t, SAUNA.x, .06, SAUNA.z + (i ? -.7 : .7), 8, .75, 0xa89a7a, .55));
  for (let j = 0; j < 10; j++) {                           // clé : sciure qui gicle des deux joints du haut
    const z = R(-1, 1), s = j % 2 ? 1 : -1;
    addPuff({ t0: T.key + R(0, .03), p: [SAUNA.x + s * .14, SAUNA.y + SR + .06, SAUNA.z + z], v: [s * R(.4, .9), R(.5, 1.1), R(-.3, .3)], s0: .1, s1: R(.35, .5), life: R(.55, .8), a0: .5, col: 0xe2c79a });
  }
  for (let j = 0; j < 18; j++) {
    const z = R(-1.05, 1.05), s = j % 2 ? 1 : -1;
    addBit(chips, { t0: T.key + R(0, .04), p: [SAUNA.x + s * .14, SAUNA.y + SR + .05, SAUNA.z + z], v: [s * R(.5, 1.4), R(1, 2.2), R(-.4, .4)], life: R(.7, 1.1), s: R(.012, .022), floor: 0, col: [0xe6cfa5, 0xd9b98a, 0xc8a070][j % 3] });
  }
}
// décollement du film : rouleau qui avance en diagonale depuis le coin haut gauche (formule de la bâche de m1)
const FILM_D = (() => { const w = DOOR.w - .16, h = .888, l = Math.hypot(w, h); return [w / l, -h / l]; })();
function updFilm(t) {
  const show = t >= T.door[0] && t < T.filmFly;
  filmF.visible = filmB.visible = show;
  if (!show) return;
  const P = filmGeo.attributes.position, n = P.count, W2 = (DOOR.w - .16) / 2, H2 = .888 / 2;
  const kp = lin(T.film[0], T.film[1], t), L = (2 * W2) * FILM_D[0] - (2 * H2) * FILM_D[1];
  const hq = (L + .02) * Math.pow(kp, 1.25), Rc = .03 + .03 * kp, PM = 2.75;
  const w = lin(T.film[1], T.filmFly, t), ew = eIn(w);
  for (let k = 0; k < n; k++) {
    let x = filmRest[k * 3], y = filmRest[k * 3 + 1], z = 0;
    const q = (x + W2) * FILM_D[0] + (y - H2) * FILM_D[1], s = hq - q;   // distance derrière la ligne de décollement
    if (kp > 0 && s > 0) {
      const phi = s / Rc; let a, b;
      if (phi <= PM) { a = Rc * Math.sin(phi); b = Rc * (1 - Math.cos(phi)); }
      else { const l = s - Rc * PM; a = Rc * Math.sin(PM) + l * Math.cos(PM); b = Rc * (1 - Math.cos(PM)) + l * Math.sin(PM); }
      x = x + (s - a) * FILM_D[0]; y = y + (s - a) * FILM_D[1]; z = b;
      z += .012 * Math.sin(30 * t + 9 * s) * Math.min(1, s * 4) * kp;          // le bord libre frémit
    }
    if (w > 0) {                                           // envol : le film plié part en haut à droite et se froisse
      const f = (y + H2) / (2 * H2);
      x = x * (1 - .5 * ew) + .55 * ew + .1 * Math.sin(20 * t + 3 * f) * w;
      y = y * (1 - .55 * ew) + .7 * ew; z = z + .5 * ew + .15 * f * w;
    }
    P.setXYZ(k, x, y, z);
  }
  P.needsUpdate = true; filmGeo.computeVertexNormals();
}
function updSauna(t) {
  const on = t >= T.cradle[0] - T.cradleFall;
  cradles.forEach((m, i) => {
    const ti = T.cradle[i]; m.visible = t >= ti - T.cradleFall;
    if (!m.visible) return;
    let y = 0;
    if (t < ti) { const u = 1 - (ti - t) / T.cradleFall; y = T.cradleH * (1 - u * u); }
    else y = .03 * bump(ti, ti + .12, t);
    m.position.y = y; m.rotation.z = t < ti ? .06 * (1 - lin(ti - T.cradleFall, ti, t)) * (i ? -1 : 1) : 0;
  });
  sauna.visible = t >= T.stave0 - T.slide - .01;
  if (!on || !sauna.visible) return;
  // douves : glissent vers l'axe en accélérant (claquement), puis frémissent
  for (const s of staves) {
    const t0 = s.t1 - s.d; s.m.visible = t >= t0;
    if (!s.m.visible) continue;
    let r = SR;
    if (t < s.t1) { const u = lin(t0, s.t1, t); r += s.off * (1 - u * u); }
    else { const a = t - s.t1; r -= .008 * Math.exp(-a * 30) * Math.sin(a * 95); }
    s.m.position.set(r * Math.cos(s.th), r * Math.sin(s.th), 0); s.m.rotation.set(0, 0, s.th + Math.PI / 2);
  }
  // la clé : le fût se tasse (échelle 1.03 → 1 avec un petit rebond), le bas reste posé sur les berceaux
  const a = t - T.key, w = a > 0 ? Math.exp(-a * 13) * Math.cos(a * 36) : 0;
  const sx = 1 + .03 * w, sy = 1 - .03 * w;
  sauna.scale.set(sx, sy, 1); sauna.position.y = SAUNA.y + (sy - 1) * (SR + ST_T / 2);
  // fonds : apparaissent en grossissant (backOut)
  discs.forEach((m, i) => {
    const k = lin(T.disc[i], T.disc[i] + .2, t); m.visible = t >= T.disc[i];
    m.scale.setScalar(Math.max(.001, backOut(k)));
  });
  // cerclages : glissent sur le fût (lâches), puis 6 crans de serrage calés sur les clics du cliquet
  for (const b of bands) {
    b.g.visible = t >= b.t0 - .16;
    if (!b.g.visible) continue;
    let z = b.z, sc = BAND_LOOSE, tilt = 0;
    if (t < b.t0) { const u = lin(b.t0 - .16, b.t0, t); z = lerp(b.from, b.z, eOut(u)); tilt = .1 * (1 - u); }
    else {
      let k = 0; for (const c of CLICKS) if (t >= b.t0 + c) k++;
      const last = k ? b.t0 + CLICKS[k - 1] : b.t0, jolt = k ? Math.exp(-(t - last) * 40) : 0;
      sc = lerp(BAND_LOOSE, 1, k / 6) + .004 * jolt;
      tilt = .02 * (1 - k / 6) * Math.sin((t - b.t0) * 25);
      b.lever.rotation.z = .9 * jolt;
    }
    b.g.position.z = z; b.g.scale.set(sc, sc, 1); b.g.rotation.set(tilt, 0, 0);
  }
  // cheminée : tombe sur le dos du tonneau
  chimney.visible = t >= T.chimney - .12;
  if (chimney.visible) {
    const y = t < T.chimney ? .9 * (1 - (lin(T.chimney - .12, T.chimney, t)) ** 2) : .02 * bump(T.chimney, T.chimney + .1, t);
    chimney.position.y = y; chimney.rotation.z = t < T.chimney ? .15 * (1 - lin(T.chimney - .12, T.chimney, t)) : 0;
  }
  // porte : apparaît ouverte, se referme en accélérant et claque, petit rebond
  doorHinge.visible = t >= T.door[0] - .06;
  if (doorHinge.visible) {
    let ang = 1.55, sc = 1;
    if (t < T.door[0]) sc = backOut(lin(T.door[0] - .06, T.door[0], t));
    else if (t < T.door[1]) ang = 1.55 * (1 - eIn(lin(T.door[0], T.door[1], t)));
    else { const a2 = t - T.door[1]; ang = .05 * Math.exp(-a2 * 18) * Math.abs(Math.sin(a2 * 30)); }
    doorHinge.rotation.y = ang; doorHinge.scale.setScalar(Math.max(sc, .001));
  }
  updFilm(t);
}

// ===========================================================================================================
// POÊLE EN FONTE (chauffe le bain) : corps sur 4 pieds, porte du foyer vitrée (pivot à gauche), grille d'air, panier à
// pierres autour du conduit, cheminée ; tuyaux de cuivre vers l'eau ; billot, bûche, hache, allumette, louche.
const STOVE_RY = .3;
let stove, fDoorHinge, fWindowMat, fireTex, fireLight, flareLight, pipes = [], stones = [], stump, logHalves = [], axe, mbox, match, matchHead, ladle;
const SW = (x, y, z) => { _v.set(x, y, z).applyAxisAngle(V(0, 1, 0), STOVE_RY); return [STOVE.x + _v.x, STOVE.y + y, STOVE.z + _v.z]; };   // repère du poêle -> monde
function fireCanvas() {                                    // flammes vues par la vitre (2 images côte à côte)
  const [c, g] = canvas(128, 48);
  g.fillStyle = "#1a0a04"; g.fillRect(0, 0, 128, 48);
  for (let f = 0; f < 2; f++) for (let k = 0; k < 6; k++) {
    const x = f * 64 + 6 + k * 10 + R(-3, 3), h = R(22, 40), w = R(7, 12);
    const gr = g.createLinearGradient(0, 48, 0, 48 - h); gr.addColorStop(0, "#fff3b0"); gr.addColorStop(.4, "#ffb040"); gr.addColorStop(1, "rgba(255,80,10,0)");
    g.fillStyle = gr; g.beginPath(); g.moveTo(x - w / 2, 48); g.quadraticCurveTo(x - w * .4, 48 - h * .5, x + R(-2, 2), 48 - h); g.quadraticCurveTo(x + w * .4, 48 - h * .5, x + w / 2, 48); g.fill();
  }
  const t = texOf(c); t.repeat.set(.5, 1); return t;
}
function buildStove() {
  stove = group(STOVE.x, 0, STOVE.z); stove.rotation.y = STOVE_RY; stove.visible = false;
  const iron = M(COL.iron, { metalness: .45, roughness: .55 }), ironD = M(0x1b1b1d, { metalness: .4, roughness: .6 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(.05, .16, .05, ironD, sx * .22, .08, sz * .19, stove);
  box(.55, .6, .5, iron, 0, .45, 0, stove);
  box(.6, .03, .55, ironD, 0, .765, 0, stove);
  box(.58, .03, .53, ironD, 0, .165, 0, stove);
  for (const y of [.3, .42, .54, .66]) for (const sx of [-1, 1]) noShadow(box(.012, .022, .42, ironD, sx * .281, y, 0, stove));
  for (const y of [.3, .42, .54, .66]) noShadow(box(.42, .022, .012, ironD, 0, y, -.256, stove));
  // ouverture du foyer (sombre) et cadre, porte vitrée sur charnière à gauche
  noShadow(mk(new THREE.PlaneGeometry(.25, .27), M(0x0c0604, { roughness: 1 }), 0, .48, .2505, stove));
  const fm = M(0x3a3a3d, { metalness: .5, roughness: .45 });
  for (const sx of [-1, 1]) noShadow(box(.025, .33, .02, fm, sx * .152, .48, .258, stove));
  for (const sy of [-1, 1]) noShadow(box(.33, .025, .02, fm, 0, .48 + sy * .152, .258, stove));
  fDoorHinge = group(-.14, .48, .262, stove);
  const fdoor = group(.14, 0, 0, fDoorHinge);
  box(.28, .3, .02, iron, 0, 0, 0, fdoor);
  fireTex = fireCanvas();
  fWindowMat = new THREE.MeshStandardMaterial({ color: 0x1a1210, map: fireTex, emissive: COL.fire, emissiveMap: fireTex, emissiveIntensity: 0, roughness: .2, metalness: .1 });
  noShadow(mk(new THREE.PlaneGeometry(.18, .12), fWindowMat, 0, .03, .0105, fdoor));
  noShadow(box(.2, .016, .012, fm, 0, .1, .012, fdoor)); noShadow(box(.2, .016, .012, fm, 0, -.04, .012, fdoor));
  const handle = cyl(.012, .012, .1, 8, M(0x8a8f94, { metalness: .7, roughness: .3 }), .115, -.03, .03, fdoor); handle.castShadow = false;
  // grille d'air (là où file l'allumette) et sa lueur
  noShadow(box(.18, .045, .012, fm, 0, .25, .256, stove));
  const vent = noShadow(mk(new THREE.PlaneGeometry(.14, .02), fWindowMat, 0, .25, .263, stove));
  vent.userData.vent = true;
  // panier à pierres autour du conduit, conduit, chapeau
  const bm = M(0x262628, { metalness: .5, roughness: .5 });
  for (const y of [.785, .95]) noShadow(mk(new THREE.TorusGeometry(.26, .011, 5, 28), bm, 0, y, 0, stove)).rotation.x = Math.PI / 2;
  for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; noShadow(cyl(.008, .008, .17, 4, bm, Math.cos(a) * .26, .868, Math.sin(a) * .26, stove)); }
  noShadow(cyl(.26, .26, .012, 20, bm, 0, .784, 0, stove));
  cyl(.06, .06, 1.25, 12, M(0x1e1e1e, { metalness: .45, roughness: .45 }), 0, 1.405, 0, stove);
  cyl(.0, .13, .08, 12, M(0x1e1e1e, { metalness: .45, roughness: .45 }), 0, 2.1, 0, stove);
  for (const a of [.5, 2.6, 4.7]) noShadow(box(.01, .07, .01, bm, Math.cos(a) * .055, 2.04, Math.sin(a) * .055, stove));
  // raccords en cuivre sur le flanc gauche (vers le bassin)
  const cu = M(COL.copper, { metalness: .6, roughness: .35 });
  for (const [y, z] of [[.58, .1], [.38, -.1]]) { const f = cyl(.045, .045, .06, 12, cu, -.3, y, z, stove); f.rotation.z = Math.PI / 2; }
  SH.stove = stove; SH.stoveWindowMat = fWindowMat;
  ev(T.stove, "fonte");
  const [lx, , lz] = SW(0, 0, 0);
  dustRing(T.stove, lx, .05, lz, 12, .38, 0xb0a17e, .7, .55);
  for (let j = 0; j < 12; j++) {
    const a = R(0, TAU);
    addBit(chips, { t0: T.stove + R(0, .03), p: [lx + Math.cos(a) * .3, .02, lz + Math.sin(a) * .3], v: [Math.cos(a) * R(.6, 1.4), R(.8, 1.8), Math.sin(a) * R(.6, 1.4)], life: R(.6, .9), s: R(.012, .02), floor: 0, col: [0x7a6a4c, 0x8c7c5a, 0x5e5038][j % 3] });
  }
}
function pipeCurve(fit, z) {                               // raccord du poêle -> par-dessus la margelle droite -> dans l'eau
  const [x0, y0, z0] = SW(...fit);
  const pts = [[x0, y0, z0], [x0 - .1, y0 + .01, z0 + .03 * (z - z0)], [2.78, y0 - .02, lerp(z0, z, .7)], [2.45, y0 - .14, z], [2.16, y0 - .3, z], [2.0, -.06, z], [1.96, -.42, z]];
  return new THREE.CatmullRomCurve3(pts.map(p => V(...p)), false, "centripetal", .5);
}
function buildPipes() {
  const cu = M(COL.copper, { metalness: .6, roughness: .32 });
  [[[-.33, .58, .1], .44], [[-.33, .38, -.1], .16]].forEach(([fit, z], i) => {
    const curve = pipeCurve(fit, z), g = new THREE.TubeGeometry(curve, 48, .035, 8, false);
    const m = mk(g, cu); m.visible = false; m.frustumCulled = false;
    pipes.push({ m, t0: T.pipe[i], n: g.index.count, segs: 48 });
    ev(T.pipe[i], "tuyau_cuivre");
    // éclaboussure où le tuyau plonge
    const tw = T.pipe[i] + T.pipeGrow * .86, ex = 1.99, ez = z;
    for (let j = 0; j < 7; j++) addBit(drops, { t0: tw, p: [ex, WATER_TOP + .01, ez], v: [R(-.6, .6), R(.9, 1.6), R(-.6, .6)], life: .45, s: R(.012, .02), floor: WATER_TOP - .02, col: 0xe8fbff });
    addPuff({ t0: tw, p: [ex, WATER_TOP + .03, ez], v: [0, .05, 0], s0: .08, s1: .35, life: .45, a0: .55, col: 0xf2fdff, rise: 0 });
  });
}
function buildStones() {
  const sm8 = [0x7d7a75, 0x8a8680, 0x6e6b66, 0x908b84];
  for (let k = 0; k < 9; k++) {
    const r = R(.07, .095), lay = k < 6 ? 0 : 1, a = lay ? (k - 6) / 3 * TAU + .5 : k / 6 * TAU;
    const rr = lay ? .15 : .175, y = lay ? .9 : .83;
    const m = mk(jit(new THREE.IcosahedronGeometry(r, 0), r * .18), M(sm8[k % 4], { roughness: .85 }), Math.cos(a) * rr, y, Math.sin(a) * rr, stove);
    m.scale.y = .8; m.visible = false;
    const t1 = T.stone0 + k * T.stoneDt;
    stones.push({ m, t1, y, rot: [R(-1, 1), R(0, 6), R(-1, 1)] });
    ev(t1, "pierre", { f: +(700 * Math.pow(2, k / 8)).toFixed(1) });
  }
}
// billot, bûche fendue, hache, boîte d'allumettes et allumette (dans le repère du monde, posés autour du poêle)
const STUMP = (() => { const [x, , z] = SW(.36, 0, .72); return { x, z, r: .19, h: .34 }; })();
function endGrainTex() {
  const [c, g] = canvas(128, 128);
  g.fillStyle = "#d8b07a"; g.fillRect(0, 0, 128, 128);
  for (let r = 6; r < 64; r += R(4, 7)) { g.strokeStyle = rgba(150, 100, 56, R(.25, .5)); g.lineWidth = R(.8, 1.8); g.beginPath(); g.arc(64 + R(-2, 2), 64 + R(-2, 2), r, 0, TAU); g.stroke(); }
  for (let k = 0; k < 3; k++) { g.strokeStyle = "rgba(90,56,30,.5)"; g.lineWidth = 1.2; const a = R(0, TAU); g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + Math.cos(a) * 50, 64 + Math.sin(a) * 50); g.stroke(); }
  g.strokeStyle = "#5a3a22"; g.lineWidth = 7; g.beginPath(); g.arc(64, 64, 61, 0, TAU); g.stroke();
  return texOf(c);
}
function buildFirewood() {
  const bark = M(0x5e4330, { roughness: 1 }), egMat = M(0xffffff, { map: endGrainTex(), roughness: .9 }), split = M(0xdcc096, { roughness: .9 });
  stump = group(STUMP.x, 0, STUMP.z); stump.visible = false;
  mk(jit(new THREE.CylinderGeometry(STUMP.r, STUMP.r * 1.08, STUMP.h, 10), .008), bark, 0, STUMP.h / 2, 0, stump);
  noShadow(mk(new THREE.CircleGeometry(STUMP.r - .004, 20), egMat, 0, STUMP.h + .003, 0, stump)).rotation.x = -Math.PI / 2;
  // bûche ronde en deux moitiés (demi-cylindres) ; la fente est le plan x = 0 du repère de la bûche
  const lr = .105, lh = .26;
  for (const s of [-1, 1]) {
    const h = group(); h.visible = false;
    const g = new THREE.CylinderGeometry(lr, lr, lh, 9, 1, false, s > 0 ? 0 : Math.PI, Math.PI);
    mk(g, bark, 0, 0, 0, h);
    noShadow(mk(new THREE.PlaneGeometry(lr * 2, lh), split, 0, 0, 0, h)).rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2;
    for (const e of [-1, 1]) { const cg = new THREE.CircleGeometry(lr - .003, 9, s > 0 ? 0 : Math.PI, Math.PI); const cap = noShadow(mk(cg, egMat, 0, e * (lh / 2 + .002), 0, h)); cap.rotation.x = -e * Math.PI / 2; }
    logHalves.push({ g: h, s });
  }
  // hache : manche + fer (repère : origine au fil du tranchant, manche vers +y local)
  axe = group(); axe.visible = false;
  cyl(.016, .02, .6, 7, M(0xc69a62, { roughness: .7 }), 0, .34, 0, axe);
  const head = group(0, .05, 0, axe);
  box(.05, .11, .028, M(0x34373b, { metalness: .6, roughness: .4 }), 0, 0, 0, head);
  noShadow(box(.012, .12, .024, M(0xc9d0d6, { metalness: .8, roughness: .25 }), 0, -.055, 0, head)).rotation.z = Math.PI / 2;
  box(.035, .07, .03, M(0x2a2c30, { metalness: .6, roughness: .4 }), 0, .075, 0, head);
  // boîte d'allumettes (frottoir brun sur le côté) et allumette (tête rouge)
  mbox = group(); mbox.visible = false;
  box(.1, .028, .065, M(0xd24a2a, { roughness: .7 }), 0, .014, 0, mbox);
  noShadow(box(.07, .002, .04, M(0xf2d24a, { roughness: .7 }), 0, .029, 0, mbox));
  noShadow(box(.1, .022, .003, M(0x5a3a26, { roughness: 1 }), 0, .014, .033, mbox));
  match = group(); match.visible = false;
  box(.008, .008, .12, M(0xe8d2a8, { roughness: .8 }), 0, 0, .06, match);
  matchHead = mk(new THREE.SphereGeometry(.011, 8, 6), M(0xb02020, { roughness: .6, emissive: 0xff9a30, emissiveIntensity: 0 }), 0, 0, .123, match);
  matchHead.scale.set(1, 1, 1.3);
  // louche en bois
  ladle = group(); ladle.visible = false;
  const lw = M(0xa87a4a, { roughness: .7 });
  mk(new THREE.CylinderGeometry(.055, .045, .055, 10, 1, true), M(0xa87a4a, { roughness: .7, side: THREE.DoubleSide }), 0, 0, 0, ladle);
  noShadow(cyl(.045, .045, .006, 10, lw, 0, -.026, 0, ladle));
  const lh2 = cyl(.011, .013, .36, 6, lw, -.2, .07, 0, ladle); lh2.rotation.z = Math.PI / 2 - .35;
  noShadow(mk(new THREE.CircleGeometry(.05, 10), M(0x9fd8ef, { roughness: .1, transparent: true, opacity: .85 }), 0, .018, 0, ladle)).rotation.x = -Math.PI / 2;
  // sons
  ev(T.stump, "toc", { f: 240, v: .5 }); ev(T.fDoorOpen[0], "loquet", { v: .5 }); ev(T.log, "buche"); ev(T.chop, "hache");
  ev(T.half[0][1], "buche", { v: .8 }); ev(T.half[1][1], "buche", { v: .75 }); ev(T.fDoorShut[1], "porte_fonte");
  ev(T.mbox, "toc", { f: 900, v: .3 }); ev(T.strike[0], "allumette"); ev(T.fire, "feu_on"); ev(T.vapeur, "vapeur");
  // copeaux de la fente, poussière du billot
  const top = STUMP.h + .26;
  for (let j = 0; j < 16; j++) {
    const a = R(0, TAU);
    addBit(chips, { t0: T.chop + R(0, .02), p: [STUMP.x + Math.cos(a) * .03, top - R(0, .1), STUMP.z + Math.sin(a) * .03], v: [Math.cos(a) * R(.5, 1.4), R(.8, 2.0), Math.sin(a) * R(.5, 1.4)], life: R(.6, 1.0), s: R(.012, .024), floor: 0, col: [0xe6cfa5, 0xd9b98a, 0xb88a5a][j % 3] });
  }
  addPuff({ t0: T.chop, p: [STUMP.x, top - .05, STUMP.z], v: [0, .2, 0], s0: .1, s1: .45, life: .5, a0: .35, col: 0xe2cfa8 });
  dustRing(T.stump, STUMP.x, .04, STUMP.z, 6, .2, 0xa89a7a, .35, .4);
}
function buildLights() {
  const [fx, , fz] = SW(0, 0, .45);
  fireLight = pointLight(scene, COL.fire, fx, .45, fz, 5, 2);
  flareLight = pointLight(scene, 0xffa040, STUMP.x, .5, STUMP.z, 4, 2);
  SH.fireLight = fireLight;
}
const FIRE_ON = t => sm(T.fire, T.fire + .25, t);
const flick = t => .55 * vnoise(t * 7, 1) + .3 * vnoise(t * 13, 2) + .15 * vnoise(t * 29, 3);
function updStove(t) {
  stove.visible = t >= T.stove - T.stoveFall;
  if (!stove.visible) return;
  let y = 0, sq = 1;
  if (t < T.stove) { const u = lin(T.stove - T.stoveFall, T.stove, t); y = 2.5 * (1 - u * u); }
  else { const a = t - T.stove; y = .035 * bump(0, .13, a); sq = 1 - .05 * Math.exp(-a * 22) * Math.cos(a * 50); }
  stove.position.y = y; stove.scale.set(2 - sq, sq, 2 - sq);
  // pierres : tombent dans le panier, petit rebond
  for (const s of stones) {
    s.m.visible = t >= s.t1 - T.stoneFall;
    if (!s.m.visible) continue;
    const u = lin(s.t1 - T.stoneFall, s.t1, t), a = t - s.t1;
    s.m.position.y = s.y + (t < s.t1 ? .8 * (1 - u * u) : .025 * bump(0, .09, a));
    s.m.rotation.set(s.rot[0] * (1 - u), s.rot[1], s.rot[2] * (1 - u));
  }
  // porte du foyer : s'ouvre pour les bûches, claque à 45.50
  let ang = 0;
  if (t >= T.fDoorOpen[0] && t < T.fDoorShut[1]) ang = -1.85 * (t < T.fDoorShut[0] ? eOut(lin(T.fDoorOpen[0], T.fDoorOpen[1], t)) : 1 - eIn(lin(T.fDoorShut[0], T.fDoorShut[1], t)));
  else if (t >= T.fDoorShut[1]) ang = -.06 * Math.exp(-(t - T.fDoorShut[1]) * 16) * Math.abs(Math.sin((t - T.fDoorShut[1]) * 34));
  fDoorHinge.rotation.y = ang;
  // feu : vitre et lumière qui vacillent ; deux images de flammes en alternance
  const on = FIRE_ON(t), fl = flick(t), night = nightK(t);
  fWindowMat.emissiveIntensity = on * (1.7 + 1.4 * fl) * (1 + .3 * night) + 2.2 * bump(T.fire, T.fire + .35, t);
  fireTex.offset.x = (Math.floor(t * 9) % 2) * .5;
  fireLight.intensity = on * (2 + 1.5 * fl) * (1 + .6 * night) + 3 * bump(T.fire, T.fire + .35, t);
}
function updPipes(t) {
  for (const p of pipes) {
    p.m.visible = t >= p.t0;
    if (!p.m.visible) continue;
    const k = eOut(lin(p.t0, p.t0 + T.pipeGrow, t)), segs = Math.max(1, Math.ceil(k * p.segs));
    p.m.geometry.setDrawRange(0, Math.min(p.n, segs * 8 * 6));
  }
}
const _ax = new THREE.Vector3(), _p0 = new THREE.Vector3();
function updFirewood(t) {
  const sx = STUMP.x, sz = STUMP.z, top = STUMP.h;
  stump.visible = t >= T.stump - .12;
  if (stump.visible) { const u = lin(T.stump - .12, T.stump, t); stump.position.y = t < T.stump ? .9 * (1 - u * u) : .015 * bump(T.stump, T.stump + .08, t); }
  // la bûche tombe sur le billot, la hache la fend, les moitiés volent dans le foyer
  const door = SW(0, .48, .1);                              // un peu derrière l'ouverture : elles disparaissent dedans
  const right = V(Math.cos(STOVE_RY), 0, -Math.sin(STOVE_RY));   // x du poêle dans le monde (droite vue de face)
  logHalves.forEach((h, i) => {
    const [tf0, tf1] = T.half[i];
    h.g.visible = t >= T.log - T.logFall && t < tf1;
    if (!h.g.visible) return;
    let x = sx + right.x * h.s * .0, y = top + .13, z = sz + right.z * h.s * .0, rx = 0, ry = -STOVE_RY + Math.PI / 2, rz = 0, sc = 1;
    if (t < T.log) y += .7 * (1 - lin(T.log - T.logFall, T.log, t) ** 2);
    else if (t < T.chop) y += .012 * bump(T.log, T.log + .06, t);
    else if (t < tf0) {                                     // s'ouvre en V sous le fer
      const k = eOut(lin(T.chop, tf0, t)); x += right.x * h.s * .05 * k; z += right.z * h.s * .05 * k; rz = h.s * .5 * k;
    } else {                                                // vol en cloche vers l'ouverture du foyer, en tournant
      const k = lin(tf0, tf1, t), e = eInOut(k);
      const x0 = sx + right.x * h.s * .05, z0 = sz + right.z * h.s * .05;
      x = lerp(x0, door[0], e); y = lerp(top + .13, door[1], e) + .32 * 4 * k * (1 - k); z = lerp(z0, door[2], e);
      rz = h.s * (.5 + 5 * k); rx = 3 * k; sc = 1 - eIn(clamp((k - .7) / .3));
    }
    h.g.position.set(x, y, z); h.g.rotation.set(rx, ry, rz); h.g.scale.setScalar(Math.max(sc, .001));
  });
  // hache : arc de cercle autour d'un pivot au-dessus, à droite (vue caméra) ; le fer traverse la bûche et mord le billot
  axe.visible = t >= T.chop - T.swing - .12;
  if (axe.visible) {
    const piv = V(sx + right.x * .42, top + .62, sz + right.z * .42), rad = .5;
    const hit = Math.atan2(top + .26 - piv.y, -.42);       // angle (dans le plan vertical « droite ») du sommet de la bûche
    let ang, dy = 0, sc = 1;
    if (t < T.chop - T.swing) { ang = hit + 2.3; sc = backOut(lin(T.chop - T.swing - .12, T.chop - T.swing, t)); }
    else if (t < T.chop) ang = hit + 2.3 * (1 - eIn(lin(T.chop - T.swing, T.chop, t)));
    else { ang = hit; dy = -.24 * eOut(lin(T.chop, T.chop + .04, t)); }
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const hx = piv.x + right.x * rad * ca, hy = piv.y + rad * sa + dy, hz = piv.z + right.z * rad * ca;
    axe.position.set(hx, hy, hz);
    // manche dirigé vers le pivot : rotation dans le plan vertical (droite, haut)
    axe.rotation.set(0, -STOVE_RY, ang - Math.PI / 2 + Math.PI);
    axe.scale.setScalar(Math.max(sc, .001));
  }
  // boîte d'allumettes sur le billot, l'allumette frotte, s'enflamme, puis file dans la grille d'air
  mbox.visible = t >= T.mbox - .1 && t < T.flip[1] + .3;
  if (mbox.visible) {
    const u = lin(T.mbox - .1, T.mbox, t), out = lin(T.flip[1], T.flip[1] + .3, t);
    mbox.position.set(sx - right.x * .07 + .06, top + .003 + (t < T.mbox ? .5 * (1 - u * u) : .4 * eIn(out)), sz - right.z * .07 + .02);
    mbox.rotation.set(0, -STOVE_RY + .5, 0); mbox.scale.setScalar(Math.max(.001, 1 - eIn(out)));
  }
  match.visible = t >= T.strike[0] - .08 && t < T.flip[1];
  matchHead.material.emissiveIntensity = 0;
  if (match.visible) {
    const bx = mbox.position.x, by = mbox.position.y, bz = mbox.position.z, yaw = -STOVE_RY + .5;
    const along = V(Math.cos(yaw), 0, -Math.sin(yaw)), side = V(Math.sin(yaw), 0, Math.cos(yaw));
    let p, rotY = yaw - Math.PI / 2, rotX = 0;
    if (t < T.strike[1]) {                                  // frotte le long du frottoir
      const k = eIn(lin(T.strike[0], T.strike[1], t));
      p = V(bx, by + .016, bz).addScaledVector(side, .045).addScaledVector(along, lerp(-.11, .02, k));
      p.y += .01 * (1 - lin(T.strike[0] - .08, T.strike[0], t));
    } else if (t < T.flip[0]) {                             // se redresse, flamme
      const k = eOut(lin(T.strike[1], T.flip[0], t));
      p = V(bx, by + .016, bz).addScaledVector(side, .045).addScaledVector(along, .02);
      p.y += .12 * k; rotX = -1.1 * k;
    } else {                                                // file en tournant dans la grille d'air du poêle
      const k = lin(T.flip[0], T.flip[1], t), vent = SW(0, .25, .27);
      const p0 = V(bx, by + .136, bz).addScaledVector(side, .045).addScaledVector(along, .02);
      p = p0.clone().lerp(V(...vent), eIn(k)); p.y += .12 * Math.sin(Math.PI * k);
      rotX = -1.1 - 5 * k;
    }
    match.position.copy(p); match.rotation.set(rotX, rotY, 0, "YXZ");
    if (t >= T.strike[1] - .02) matchHead.material.emissiveIntensity = 3 + 1.5 * flick(t * 2);
  }
  // louche : arrive au-dessus du panier, bascule, l'eau tombe sur les pierres
  ladle.visible = t >= T.ladle[0] && t < T.ladle[1];
  if (ladle.visible) {
    const [cx, , cz] = SW(.05, 0, .06);
    const k0 = eOut(lin(T.ladle[0], T.ladle[0] + .14, t)), k1 = eIn(lin(T.ladle[1] - .18, T.ladle[1], t));
    const tip = eInOut(lin(T.tip[0], T.tip[1], t)) * (1 - eInOut(lin(T.tip[1] + .1, T.tip[1] + .25, t)));
    ladle.position.set(cx + .35 * (1 - k0) + .3 * k1, 1.17 + .25 * (1 - k0) + .4 * k1, cz);
    ladle.rotation.set(0, -STOVE_RY, -1.9 * tip);
    ladle.scale.setScalar(Math.max(.001, backOut(lin(T.ladle[0], T.ladle[0] + .14, t)) * (1 - k1)));
  }
}
function buildLadleWater() {                               // eau de la louche (gouttes) et bouffée de vapeur sur les pierres
  const [cx, , cz] = SW(.05, 0, .06);
  for (let j = 0; j < 12; j++) addBit(drops, { t0: T.tip[0] + .04 + j * .007, p: [cx - .05 + R(-.02, .02), 1.13, cz + R(-.03, .03)], v: [R(-.25, .05), R(-.3, .1), R(-.15, .15)], life: .2, s: R(.012, .02), floor: .9, col: 0xd8f3ff });
  for (let j = 0; j < 20; j++) {
    const a = R(0, TAU), r = R(0, .18);
    addPuff({ t0: T.vapeur + R(0, .25), p: [cx + Math.cos(a) * r, .95, cz + Math.sin(a) * r], v: [Math.cos(a) * R(.1, .4), R(1.2, 1.8), Math.sin(a) * R(.1, .4)], drag: 1.2, rise: .35, s0: .2, s1: R(1.0, 1.3), life: R(.9, 1.3), a0: .5, col: 0xffffff });
  }
}

// ===========================================================================================================
// FUMÉES (formule fermée, comme l'épisode 1) et VAPEUR au-dessus du bassin
const WIND = [.3, -.1];                                    // dérive (m/s) : vers la droite et le fond
function updSmoke(t, t0, top, seed, night) {
  if (t < t0) return;
  _c.set(0xbcb7b0).lerp(_c2.set(0x5c6478), night);
  const ramp = sm(t0, t0 + 1.5, t);
  for (let j = 0; j < 12; j++) {
    const per = 5.4, st = t0 + j * .45; if (t < st) continue;
    const a = (t - st) % per; if (a > 3.6) continue;
    const k = a / 3.6, n = Math.floor((t - st) / per);
    const x = top[0] + WIND[0] * a + .08 * Math.sin(a * 1.7 + j + seed), y = top[1] + .08 + a * (.55 + .1 * hr(j, n, seed)), z = top[2] + WIND[1] * a + .06 * Math.cos(a * 1.3 + j);
    const s = .2 + a * (.3 + .06 * hr(n, j, seed)), al = .5 * ramp * Math.sin(Math.PI * Math.min(1, k * 1.25)) * (1 - k);
    bbPush(smoke, x, y, z, s, al, _c, j * 1.9 + a * .3 * (hr(j, n, 7) - .5));
  }
}
const STEAM_N = 60, STEAM_DAY = 36;
const STEAM_HI = [[47, 0xf2f5f7], [50.5, 0xf2f5f7], [52.5, 0xffe0c6], [54.2, 0xb4b4cc], [56, 0x7e8eae]];
function updSteam(t, night) {
  if (t < T.steam) return;
  const ramp = sm(T.steam, 52, t), hi = colKeys(STEAM_HI, t, new THREE.Color()), lo = new THREE.Color(0x8fe8f0);
  const W2 = (POOL.x1 - POOL.x0) / 2 - .35, z0 = POOL.z0 + .35, z1 = POOL.z1 - .35;
  for (let i = 0; i < STEAM_N; i++) {
    if (i >= STEAM_DAY && hr(i, 5) > night) continue;     // la nuit : plus de volutes
    const L = 3.6 + 1.4 * hr(i, 1), u = t - T.steam + hr(i, 2) * L, n = Math.floor(u / L), age = u - n * L;
    if (t - age < T.steam) continue;                       // pas de volute « déjà née » avant 47 s
    const k = age / L;
    const x0 = POOL.cx + (hr(i, n, 3) * 2 - 1) * W2, zz = lerp(z0, z1, hr(i, n, 4));
    const x = x0 + .12 * age + .1 * Math.sin(1.3 * age + i), z = zz - .04 * age + .07 * Math.sin(1.1 * age + 2 * i);
    const y = WATER_TOP + .04 + (.28 + .1 * hr(i, 6)) * age;
    const s = lerp(.35, 1.45, eOut(k)) * (1 + .25 * night);
    const al = .3 * ramp * (1 + .45 * night) * Math.min(1, k / .18) * Math.pow(1 - k, 1.3);
    const h = clamp((y - WATER_TOP) / 1.3);
    _c.copy(hi).lerp(_c2.copy(lo).lerp(hi, h * .7), night * (1 - h * .5));
    bbPush(soft, x, y, z, s, al, _c, i * 2.3 + .2 * age);
  }
}

// ===========================================================================================================
let stoveTop, saunaTop;
export function build() {
  setSeed(44);
  soft = billboards(260, softTex()); smoke = billboards(40, cloudTex());
  chips = bitsMesh(160, new THREE.BoxGeometry(1, 1, 1), M(0xffffff, { roughness: .9 }));
  drops = bitsMesh(40, new THREE.IcosahedronGeometry(1, 0), M(0xffffff, { roughness: .1, metalness: 0 }));
  SH.steam = soft.mesh;
  buildDeck(); buildBench(); buildTufts(); buildSander(); buildCloth();
  buildSauna(); buildStove(); buildPipes(); buildStones(); buildFirewood(); buildLadleWater(); buildLights();
  stoveTop = SW(0, 2.14, 0);
  saunaTop = [SAUNA.x + CHIM.x, SAUNA.y + 1.98, SAUNA.z + CHIM.z];
  // ponçage : sciure (grains et nuage) qui sort sous le patin, ponceuse et huile
  for (let i = 0; i < 130; i++) {
    const t0 = 39.8 + i * (T.sand[1] - 39.8) / 130; padPos(t0, _pp);
    const a = R(-1.2, 1.2) + Math.PI, c = Math.cos(a), s = Math.sin(a);
    addBit(chips, { t0, p: [_pp[0] + c * .12, _pp[1] + .01, _pp[2] + s * .12], v: [c * R(.3, .8), R(.4, 1.1), s * R(.3, .8)], g: 3.2, life: R(.5, .8), s: R(.008, .016), floor: _pp[1] - .004, col: [0xe6cfa5, 0xdcc39a, 0xefdcb8][i % 3], flat: .6 });
  }
  for (let i = 0; i < 44; i++) {
    const t0 = 39.8 + i * (T.sand[1] - 39.8) / 44; padPos(t0, _pp);
    addPuff({ t0, p: [_pp[0] - .1, _pp[1] + .04, _pp[2]], v: [R(-.3, .1), R(.05, .2), R(-.2, .2)], s0: .14, s1: R(.4, .6), life: R(.5, .7), a0: .32, col: 0xeadbbd, rise: .25 });
  }
  ev(39.70, "ponceuse", { d: T.sOff[1] - 39.70 });
  T.oil.slice(0, 3).forEach(t => ev(t, "huile"));
}

export function update(t) {
  const night = nightK(t);
  soft.n = 0; smoke.n = 0;
  updDeck(t);
  updSander(t); updCloth(t);
  updSauna(t);
  updStove(t); updPipes(t); updFirewood(t);
  // lumière de l'allumette
  flareLight.intensity = 0;
  if (t >= T.strike[1] - .02 && t < T.flip[1]) {
    const k = t - (T.strike[1] - .02);
    flareLight.intensity = (2.4 * Math.exp(-k * 6) + .8) * (.8 + .4 * flick(t * 3));
    flareLight.position.set(match.position.x, match.position.y + .08, match.position.z);
    bbPush(soft, matchHead.getWorldPosition(_v).x, _v.y + .02, _v.z, .07 + .05 * Math.exp(-k * 8), .9, _c.setRGB(6, 3, .9));
  }
  // flamme dans la grille d'air, au moment où l'allumette y entre
  if (t >= T.flip[1] - .05 && t < T.fire + .3) {
    const [vx, vy, vz] = SW(0, .27, .3), k = lin(T.flip[1] - .05, T.fire + .3, t);
    bbPush(soft, vx, vy, vz, .12 + .15 * k, .8 * (1 - k), _c.setRGB(5, 2.2, .6));
  }
  updPuffs(t);
  updSmoke(t, T.fire, stoveTop, 1, night);
  updSmoke(t, T.saunaSmoke, saunaTop, 2, night);
  updSteam(t, night);
  bbEnd(soft); bbEnd(smoke);
  updBits(chips, t); updBits(drops, t);
}
