// ===========================================================================================================
// Module m3_glace — épisode 5 « UN KIOSQUE ABANDONNÉ → PATINOIRE DE NOËL », fenêtre 23 → 35 s
// (plans S8 : vue plongeante sur le bassin, 23 → 30 ; S9 : la surfaceuse, 30 → 35).
//
//   23.02 → 24.12  bâche : un rouleau blanc tombe au fond du bassin puis se déroule de l'arrière vers l'avant ; la
//                  bâche épouse le fond et remonte contre la margelle (plan de coupe qui avance avec le rouleau)
//   24.20 → 24.42  un tuyau d'arrosage jaune glisse sur la pelouse (à droite des marches) et se pose sur la margelle
//   24.45 → 27.15  le jet tombe dans le bassin : colonne d'eau, écume, gouttes ; l'eau s'étale depuis le point de chute
//                  puis monte de RINK.floor à RINK.ice (bleue, transparente, ronds de vagues, reflets du ciel)
//   27.18 → 27.40  le jet s'arrête, le tuyau repart
//   27.40 → 29.85  gel : des fougères de givre (fractale) poussent depuis la margelle, le front de gel les suit vers le
//                  centre ; derrière lui l'eau devient une glace blanc-bleu mate et givrée
//   29.60 → 29.95  la surfaceuse (rouge et blanche, trapue, sans marque) tombe sur la glace et rebondit
//   30.05 → 33.72  HÉROS : 2 tours de piste sur rinkLoop (spirale : inset .5 → 1.4) ; derrière la lame, une bande
//                  mouillée qui devient une glace MIROIR (frontière nette, liseré blanc, reflet du ciel et du kiosque) ;
//                  filet de vapeur à l'arrière, bruine à la lame, petits éclats sur la glace neuve
//   33.72 → 35.00  elle file vers la droite, saute la margelle (≈ 34.2) et sort du champ
//   34.60          éclat : une bande de lumière traverse toute la glace (et polit les coins restés mats), étincelles
//
// La glace est UN SEUL maillage (eau → givre → glace mate → miroir) : MeshStandardMaterial + onBeforeCompile.
//   - miroir sans vraie réflexion : dégradé du ciel recopié de skyU à chaque image + kiosque en imposteur peint
//     (CanvasTexture) que l'on retrouve par un lancer de rayon réfléchi sur un plan vertical passant par K ;
//   - masque de passage de la surfaceuse : DataTexture précalculée au build (instant de passage de la lame, couverture) ;
//   - fougères de givre : CanvasTexture précalculée, révélée par la distance au bord (SDF du bassin) et un front.
// Registre : SH.iceMat (glace finale, miroir : roughness .05, metalness .3), SH.ice (maillage, dessus à RINK.ice),
//            SH.scratchY (= RINK.ice + .002). La glace est transparente (renderOrder 1, depthWrite false) : les taches
//            lumineuses posées juste sous RINK.ice (m5) restent visibles si elles sont dessinées après (renderOrder > 1).
// Tout est fonction pure de t (formules fermées) ; hasard : R() au build (après setSeed) ou hr().
// ===========================================================================================================
import { THREE, scene, M, mk, group, jit, ev, instanced, clamp, lerp, sm, lin, eOut, eInOut, bounce, hr, R, setSeed, V, C, skyU, sun, hemi, cloudMat } from "../core.js";
import { RINK, rinkOutline, rinkLoop, rinkShapeGeo, T, COL, SH, K, PINES, PINE_CONES, softTex } from "./layout.js";

const TAU = Math.PI * 2, GRAV = 9.8;
const RX = RINK.x, RZ = RINK.z, HX = RINK.hx, HZ = RINK.hz, RC = RINK.rc;
const X0 = RX - HX, Z0 = RZ - HZ, WX = 2 * HX, WZ = 2 * HZ;
const ICE = RINK.ice, LINER_Y = RINK.floor + .012;
const g4 = x => (+x).toFixed(4);
const _o = new THREE.Object3D(), _m4 = new THREE.Matrix4(), _c = C(0xffffff), _q = new THREE.Quaternion();
const AXY = V(0, 1, 0);

// ---------------------------------------------------------------- horaires (s)
const TM = {
  roll0: T.liner0 + .02, roll1: 23.22, unroll1: 24.02, flat: 24.12,
  hose0: T.fill0, hose1: 24.42, flow0: 24.45, flow1: 27.15, hoseOut0: 27.2, hoseOut1: 27.42,
  fz0: T.freeze0, fz1: 29.85,
  drop0: 29.6, drop1: 29.95, lap0: 30.05, lap1: 33.72, gone: T.deck0,
  shine: T.shine,
};

// SDF du bassin (rectangle à coins arrondis), négatif à l'intérieur
function rinkSD(x, z) {
  const qx = Math.abs(x - RX) - (HX - RC), qz = Math.abs(z - RZ) - (HZ - RC);
  return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - RC;
}
function canvas(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; }
// coordonnées « bassin » des textures : u = (x - X0)/WX, v = (z - Z0)/WZ (CanvasTexture : ligne de canevas = (1 - v)·h)
const cX = (x, w) => (x - X0) / WX * w, cY = (z, h) => (1 - (z - Z0) / WZ) * h;
function rinkUV(g) {
  const p = g.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[2 * i] = (p.getX(i) - X0) / WX; uv[2 * i + 1] = (p.getZ(i) - Z0) / WZ; }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); return g;
}
// anneau plat entre deux contours du bassin (décalages offOut > offIn)
function ringGeo(offOut, offIn, n = 96) {
  const sh = new THREE.Shape(rinkOutline(n, offOut).map(p => new THREE.Vector2(p.x, -p.y)));
  sh.holes.push(new THREE.Path(rinkOutline(n, offIn).map(p => new THREE.Vector2(p.x, -p.y)).reverse()));
  const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); return g;
}

// ===========================================================================================================
// PISTE DE LA SURFACEUSE : spirale sur rinkLoop (2 tours, inset .5 → 1.4), table d'abscisse curviligne
const U0 = 0, LAPS = 2, INS0 = .5, INS1 = 1.38, INS2 = 1.45;
// tour 1 au large, changement de couloir (côté droit), tour 2 au centre qui se resserre un peu (couvre le milieu)
const inset = s => lerp(INS0, INS1, sm(.44, .56, s)) + (INS2 - INS1) * sm(.56, 1, s);
// bande miroir : centrée presque sous la machine (la caisse cache le front de la bande ; la lame visible est à l'arrière)
const BLADE_HW = .46, BLADE_BACK = .05;
const NP = 3000;
const PX = new Float32Array(NP + 1), PZ = new Float32Array(NP + 1), PL = new Float32Array(NP + 1);
let LT = 1, VMAX = 1, P1 = null, T1 = null, EC = 1.8;
const NE = 120, EX = new Float32Array(NE + 1), EZ = new Float32Array(NE + 1), EL = new Float32Array(NE + 1);
const TA = .45;                                 // durée de l'accélération au départ
function buildPath() {
  for (let j = 0; j <= NP; j++) {
    const s = j / NP, p = rinkLoop(U0 + LAPS * s, inset(s));
    PX[j] = p.x; PZ[j] = p.z; PL[j] = j ? PL[j - 1] + Math.hypot(PX[j] - PX[j - 1], PZ[j] - PZ[j - 1]) : 0;
  }
  LT = PL[NP];
  VMAX = LT / (TM.lap1 - TM.lap0 - TA / 2);
  const a = pathAt(1), b = pathAt(1 - 1e-3);
  P1 = { x: a.x, z: a.z }; const tx = a.x - b.x, tz = a.z - b.z, tl = Math.hypot(tx, tz); T1 = { x: tx / tl, z: tz / tl };
  // sortie : courbe de Bézier qui tourne vers la droite, puis ligne droite hors du champ
  const Bc = { x: P1.x + T1.x * 1.0, z: P1.z + T1.z * 1.0 }, B2 = { x: RX + HX + .45, z: RZ + 1.2 };
  const dx = B2.x - Bc.x, dz = B2.z - Bc.z, dl = Math.hypot(dx, dz);
  for (let i = 0; i <= NE; i++) {
    const k = i / NE * 1.6;
    if (k <= 1) { const m = 1 - k; EX[i] = m * m * P1.x + 2 * m * k * Bc.x + k * k * B2.x; EZ[i] = m * m * P1.z + 2 * m * k * Bc.z + k * k * B2.z; }
    else { EX[i] = B2.x + dx / dl * (k - 1) * 5; EZ[i] = B2.z + dz / dl * (k - 1) * 5; }
    EL[i] = i ? EL[i - 1] + Math.hypot(EX[i] - EX[i - 1], EZ[i] - EZ[i - 1]) : 0;
    if (i && rinkSD(EX[i - 1], EZ[i - 1]) < 0 && rinkSD(EX[i], EZ[i]) >= 0) EC = EL[i];
  }
  DSW = LT + Math.max(0, EC - .62);
}
function pathAt(s) {                              // s ∈ [0, 1] → {x, z, yaw}
  const f = clamp(s) * NP, j = Math.min(NP - 1, Math.floor(f)), k = f - j;
  const x = lerp(PX[j], PX[j + 1], k), z = lerp(PZ[j], PZ[j + 1], k);
  return { x, z, yaw: Math.atan2(PX[j + 1] - PX[j], PZ[j + 1] - PZ[j]) };
}
function sOfL(d) {
  if (d <= 0) return 0; if (d >= LT) return 1;
  let lo = 0, hi = NP; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (PL[m] <= d) lo = m; else hi = m; }
  return (lo + (d - PL[lo]) / Math.max(1e-6, PL[hi] - PL[lo])) / NP;
}
function dOfT(t) {                                // distance parcourue (accélération puis vitesse constante)
  const a = t - TM.lap0; if (a <= 0) return 0;
  return a < TA ? VMAX * a * a / (2 * TA) : VMAX * (a - TA / 2);
}
// point de la piste à la distance d (tours puis sortie) : {x, z, yaw, e} (e = distance dans la sortie, ou -1)
function pathPoint(d) {
  if (d < LT) { const p = pathAt(sOfL(d)); p.e = -1; return p; }
  const e = Math.min(d - LT, EL[NE] - .01); let lo = 0, hi = NE; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (EL[m] <= e) lo = m; else hi = m; }
  const k = (e - EL[lo]) / Math.max(1e-6, EL[hi] - EL[lo]);
  return { x: lerp(EX[lo], EX[hi], k), z: lerp(EZ[lo], EZ[hi], k), yaw: Math.atan2(EX[hi] - EX[lo], EZ[hi] - EZ[lo]), e };
}
let DSW = 1;                                    // distance balayée (la lame se relève avant la margelle de sortie)
// pose de la machine : {vis, x, y, z, yaw, pitch, d}
function pose(t, o = {}) {
  o.vis = t >= TM.drop0 && t < TM.gone; o.pitch = 0;
  const d = dOfT(t); o.d = d;
  const p = pathPoint(d); o.x = p.x; o.z = p.z; o.yaw = p.yaw; o.y = ICE;
  if (p.e >= 0) {
    const e = p.e, kh = lin(EC - .5, EC + .7, e);   // saut de la margelle puis pelouse
    if (kh > 0) { o.y = lerp(ICE, 0, kh) + .3 * Math.sin(Math.PI * kh); o.pitch = -.32 * Math.sin(TAU * kh); }
  }
  if (t < TM.drop1) o.y += (1 - bounce(lin(TM.drop0, TM.drop1, t))) * 2.6;
  return o;
}
// position monde d'un point du repère de la machine (lx, ly, lz) pour une pose
function local(P, lx, ly, lz, out) {
  const c = Math.cos(P.yaw), s = Math.sin(P.yaw);
  out.set(P.x + lx * c + lz * s, P.y + ly, P.z - lx * s + lz * c); return out;
}

// ===========================================================================================================
// TEXTURES PEINTES
function linerTexture() {
  const w = 256, h = 312, [c, g] = canvas(w, h);
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 30; i++) {                  // ondulations douces
    const x = R(0, w), y = R(0, h), r = R(18, 64), gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(140,152,165,${R(.05, .13).toFixed(3)})`); gr.addColorStop(1, "rgba(140,152,165,0)");
    g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  for (let z = Z0 + .85; z < Z0 + WZ - .1; z += .85) {   // soudures des lés
    const y = cY(z, h);
    g.fillStyle = "rgba(160,170,180,.6)"; g.fillRect(0, y - 1, w, 1.6);
    g.fillStyle = "rgba(255,255,255,.9)"; g.fillRect(0, y + .8, w, 1.2);
  }
  for (let i = 0; i < 12; i++) {                  // plis nets
    const x = R(0, w), y = R(0, h), a = R(0, Math.PI), L = R(22, 70);
    g.strokeStyle = `rgba(185,195,205,${R(.18, .3).toFixed(2)})`; g.lineWidth = 2.2;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * L * .5 + R(-9, 9), y + Math.sin(a) * L * .5 + R(-9, 9), x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// fougères de givre : blanc sur noir ; R = intensité (tiges .95, branches .72, brindilles .5) ; grain de fond
function fernTexture() {
  const w = 720, h = 880, [c, g] = canvas(w, h), ppm = w / WX;
  g.fillStyle = "#000"; g.fillRect(0, 0, w, h); g.lineCap = "round";
  for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(255,255,255,${R(.04, .17).toFixed(3)})`; const s = R(1, 3.2); g.fillRect(R(0, w), R(0, h), s, s); }
  const LW = [3.4, 2.0, 1.2], AL = [.95, .74, .52];
  function frond(x, y, ang, len, lvl) {
    const n = lvl === 0 ? 6 : lvl === 1 ? 4 : 1, sl = len / n;
    let a = ang, px = x, py = y;
    for (let i = 0; i < n; i++) {
      const nx = px + Math.cos(a) * sl, ny = py + Math.sin(a) * sl;
      g.strokeStyle = `rgba(255,255,255,${AL[lvl]})`; g.lineWidth = LW[lvl] * (1 - .35 * i / n);
      g.beginPath(); g.moveTo(px, py); g.lineTo(nx, ny); g.stroke();
      if (lvl < 2) {
        const bl = len * (lvl === 0 ? .42 : .48) * (1 - .5 * i / n), sp = R(.8, 1.1);
        frond(nx, ny, a + sp, bl, lvl + 1); frond(nx, ny, a - sp, bl, lvl + 1);
      }
      px = nx; py = ny; a += R(-.2, .2);
    }
  }
  const inward = (x, z) => {                      // direction vers l'intérieur (−∇SDF), en coordonnées canevas
    const e = .01, gx = rinkSD(x + e, z) - rinkSD(x - e, z), gz = rinkSD(x, z + e) - rinkSD(x, z - e);
    return Math.atan2(gz, -gx);                   // canevas : x → x, z → −y ; direction (−gx, −gz) → (−gx, +gz)
  };
  for (const p of rinkOutline(104, -.025)) {      // depuis la margelle
    frond(cX(p.x, w), cY(p.y, h), inward(p.x, p.y) + R(-.45, .45), R(.38, .8) * ppm, 0);
  }
  for (let i = 0; i < 70; i++) {                  // relais à l'intérieur (le front les rencontre en avançant)
    const x = R(X0 + .3, X0 + WX - .3), z = R(Z0 + .3, Z0 + WZ - .3); if (rinkSD(x, z) > -.35) continue;
    frond(cX(x, w), cY(z, h), inward(x, z) + R(-.6, .6), R(.3, .62) * ppm, 0);
  }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
// masque de passage de la lame : R = instant (s ∈ [0,1] → 0..250 ; 255 = jamais), G = couverture
const SWX = 288, SWZ = 352;
function sweepTexture() {
  const N = SWX * SWZ, cell = WX / SWX, tim = new Float32Array(N).fill(9), cov = new Uint8Array(N), cv = new Float32Array(N);
  const step = .008, tol = .022;
  for (let d = 0; d <= DSW; d += step) {
    const s = d / DSW, p = pathPoint(d), tx = Math.sin(p.yaw), tz = Math.cos(p.yaw), nx = -tz, nz = tx;
    const bx = p.x - tx * BLADE_BACK, bz = p.z - tz * BLADE_BACK, ext = BLADE_HW + tol + cell;
    const ix0 = Math.max(0, Math.floor((bx - ext - X0) / cell)), ix1 = Math.min(SWX - 1, Math.ceil((bx + ext - X0) / cell));
    const iz0 = Math.max(0, Math.floor((bz - ext - Z0) / cell)), iz1 = Math.min(SWZ - 1, Math.ceil((bz + ext - Z0) / cell));
    for (let iz = iz0; iz <= iz1; iz++) for (let ix = ix0; ix <= ix1; ix++) {
      const k = iz * SWX + ix;
      const dx = X0 + (ix + .5) * cell - bx, dz = Z0 + (iz + .5) * cell - bz;
      if (Math.abs(dx * tx + dz * tz) > tol) continue;
      // couverture anticrénelée : bord de la bande placé à la fraction de texel près
      const c = clamp(.5 + (BLADE_HW - Math.abs(dx * nx + dz * nz)) / cell);
      if (c > cv[k]) cv[k] = c;
      if (c >= .5 && !cov[k]) { cov[k] = 1; tim[k] = s; }
    }
  }
  // l'instant déborde de 4 texels hors de la bande (le filtrage linéaire ne fait plus ramper le bord)
  for (let pass = 0; pass < 4; pass++) {
    const src = Float32Array.from(tim);
    for (let iz = 1; iz < SWZ - 1; iz++) for (let ix = 1; ix < SWX - 1; ix++) {
      const k = iz * SWX + ix; if (cov[k] || src[k] < 9) continue;
      const m = Math.min(src[k - 1], src[k + 1], src[k - SWX], src[k + SWX]); if (m < 9) tim[k] = m;
    }
  }
  const cb = new Float32Array(N);                // couverture adoucie (flou 3×3) : bords lisses après seuil
  for (let iz = 0; iz < SWZ; iz++) for (let ix = 0; ix < SWX; ix++) {
    let a = 0, n = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const x = ix + i, z = iz + j; if (x < 0 || z < 0 || x >= SWX || z >= SWZ) continue; const w = i || j ? 1 : 2; a += cv[z * SWX + x] * w; n += w; }
    cb[iz * SWX + ix] = a / n;
  }
  const data = new Uint8Array(N * 4);
  for (let k = 0; k < N; k++) { data[4 * k] = tim[k] < 9 ? Math.round(tim[k] * 250) : 255; data[4 * k + 1] = Math.round(cb[k] * 255); data[4 * k + 3] = 255; }
  const tex = new THREE.DataTexture(data, SWX, SWZ, THREE.RGBAFormat);
  tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true; return tex;
}
// imposteur du kiosque (vue de face, x ∈ [-3, 3], y ∈ [0, 6]) : ce que la glace miroir reflète
function impostorTexture(deco = false) {        // deco : décorations de m4 (guirlandes, festons) pour le fondu après 41.4 s
  const N = 512, [c, g] = canvas(N, N), S = N / 6, X = x => (x + 3) * S, Y = y => (6 - y) * S;
  g.clearRect(0, 0, N, N);
  const poly = (pts, col) => { g.fillStyle = col; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))); g.closePath(); g.fill(); };
  const rect = (x0, y0, x1, y1, col) => { g.fillStyle = col; g.fillRect(X(x0), Y(y1), (x1 - x0) * S, (y1 - y0) * S); };
  for (const [px, pz, s] of PINES) {             // sapins de l'arrière, projetés depuis le centre du bassin
    if (pz > K.z - .5) continue;
    const f = (RZ - K.z) / (RZ - pz), x = px * f;
    for (let k = 0; k < 3; k++) {
      const r = PINE_CONES.RAD[k] * s * f, hh = PINE_CONES.HGT[k] * s * f, cy = PINE_CONES.CY[k] * s * f;
      poly([[x - r, cy - hh / 2], [x + r, cy - hh / 2], [x, cy + hh / 2]], k % 2 ? "#2a4b33" : "#22402c");
    }
  }
  // dessous du toit (pénombre vue entre les colonnes)
  const gr = g.createLinearGradient(0, Y(2.85), 0, Y(1.9)); gr.addColorStop(0, "rgba(28,32,36,.95)"); gr.addColorStop(1, "rgba(28,32,36,0)");
  g.fillStyle = gr; g.fillRect(X(-1.7), Y(2.85), 3.4 * S, .95 * S);
  rect(-2.0, 0, 2.0, .55, "#9a9385"); rect(-2.02, .5, 2.02, .56, "#7a7468"); rect(-1.9, .56, 1.9, .62, "#8a8378");
  // garde-corps ajouré
  rect(-1.62, .62, 1.62, 1.32, "rgba(22,62,47,.92)");
  g.globalCompositeOperation = "destination-out";
  for (let x = -1.55; x < 1.55; x += .11) { g.fillStyle = "rgba(0,0,0,.6)"; g.fillRect(X(x), Y(1.24), .055 * S, .52 * S); }
  g.globalCompositeOperation = "source-over";
  rect(-1.64, 1.28, 1.64, 1.34, "#1c5440"); rect(-1.64, .62, 1.64, .67, "#1c5440");
  for (const x of [-1.589, -.658, .658, 1.589]) {  // colonnes, bases et chapiteaux dorés
    rect(x - .07, .6, x + .07, 2.85, "#173f30"); rect(x - .02, .6, x + .01, 2.85, "#24604a");
    rect(x - .1, .6, x + .1, .72, "#c9a23f"); rect(x - .11, 2.7, x + .11, 2.85, "#d9b04a");
  }
  rect(-1.86, 2.85, 1.86, 2.97, "#1d5140"); rect(-1.86, 2.9, 1.86, 2.925, "#d9b04a");
  // toit : facette de face + 2 facettes de côté, rangs d'écailles, arêtiers en zinc
  poly([[-.834, 2.97], [.834, 2.97], [0, 4.45]], "#56626f");
  poly([[.834, 2.97], [2.02, 2.97], [0, 4.45]], "#414b57"); poly([[-.834, 2.97], [-2.02, 2.97], [0, 4.45]], "#3c4650");
  g.strokeStyle = "rgba(30,36,44,.55)"; g.lineWidth = 2;
  for (let y = 3.12; y < 4.4; y += .16) { const hw = 2.02 * (4.45 - y) / 1.48; g.beginPath(); g.moveTo(X(-hw), Y(y)); g.lineTo(X(hw), Y(y)); g.stroke(); }
  g.strokeStyle = "#9aa3a8"; g.lineWidth = 3;
  for (const x of [-.834, .834]) { g.beginPath(); g.moveTo(X(x), Y(2.97)); g.lineTo(X(0), Y(4.45)); g.stroke(); }
  rect(-2.04, 2.93, 2.04, 2.99, "#8d969b");
  // épi et girouette dorés
  rect(-.035, 4.45, .035, 4.72, "#e0b44a"); g.fillStyle = "#e0b44a"; g.beginPath(); g.arc(X(0), Y(4.74), .055 * S, 0, TAU); g.fill();
  rect(-.014, 4.74, .014, 5.3, "#d8ac45"); rect(-.3, 5.1, .3, 5.13, "#d8ac45");
  poly([[-.06, 5.13], [.04, 5.13], [.1, 5.32], [.02, 5.42], [-.08, 5.3]], "#d8ac45");
  if (deco) {
    const line = (x0, y0, x1, y1, w, col) => { g.strokeStyle = col; g.lineWidth = w * S; g.lineCap = "round"; g.beginPath(); g.moveTo(X(x0), Y(y0)); g.lineTo(X(x1), Y(y1)); g.stroke(); };
    const dot = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(X(x), Y(y), r * S, 0, TAU); g.fill(); };
    for (const x of [-1.589, -.658, .658, 1.589]) {   // guirlandes de sapin en spirale + nœud rouge en haut
      for (let k = 0; k < 8; k++) {
        const y0 = .8 + k * .235;
        line(x - .085, y0, x + .085, y0 + .12, .06, "#21482a"); line(x - .07, y0 + .02, x + .07, y0 + .11, .02, "#3a7442");
        if (k % 2 === 0) dot(x + .035, y0 + .07, .02, "#b8252d");
      }
      poly([[x, 2.6], [x - .1, 2.67], [x - .1, 2.52]], "#c4262e"); poly([[x, 2.6], [x + .1, 2.67], [x + .1, 2.52]], "#c4262e");
      dot(x, 2.6, .028, "#a51e26"); line(x - .01, 2.58, x - .05, 2.44, .018, "#c4262e"); line(x + .01, 2.58, x + .05, 2.44, .018, "#c4262e");
    }
    const XS = [-2.02, -.834, .834, 2.02];          // festons d'ampoules sous l'égout (3 arcs vus de face)
    for (let i = 0; i < 3; i++) {
      const xa = XS[i], xb = XS[i + 1], ya = 2.91, sag = .2, n = Math.max(6, Math.round((xb - xa) / .17));
      g.strokeStyle = "#2b2b28"; g.lineWidth = 1.4; g.beginPath();
      for (let j = 0; j <= 24; j++) { const u = j / 24, x = lerp(xa, xb, u), y = ya - sag * 4 * u * (1 - u); j ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)); }
      g.stroke();
      for (let j = 1; j < n; j++) { const u = j / n, x = lerp(xa, xb, u), y = ya - sag * 4 * u * (1 - u) - .035; dot(x, y, .028, "#f7eed8"); }
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// nuages doux (reflétés par le miroir), raccordables
function cloudTexture() {
  const N = 256, [c, g] = canvas(N, N);
  g.clearRect(0, 0, N, N);
  for (let i = 0; i < 9; i++) {
    const cx = R(0, N), cy = R(0, N), n = 6 + Math.floor(R(0, 6));
    for (let k = 0; k < n; k++) {
      const x = cx + R(-34, 34), y = cy + R(-12, 12), r = R(12, 26);
      for (const [ox, oy] of [[0, 0], [N, 0], [-N, 0], [0, N], [0, -N], [N, N], [-N, -N], [N, -N], [-N, N]]) {
        const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
        gr.addColorStop(0, "rgba(255,255,255,.55)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(x + ox - r, y + oy - r, 2 * r, 2 * r);
      }
    }
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function streamTexture() {
  const [c, g] = canvas(32, 128);
  g.fillStyle = "#a9c6d4"; g.fillRect(0, 0, 32, 128);
  for (let i = 0; i < 40; i++) {
    const x = R(0, 32), w = R(1, 3.5), y = R(0, 128), hh = R(20, 90);
    g.fillStyle = `rgba(255,255,255,${R(.3, .9).toFixed(2)})`; g.fillRect(x, y, w, hh); g.fillRect(x, y - 128, w, hh);
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
function starTexture() {
  const [c, g] = canvas(64, 64);
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 14); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  for (const [w, h] of [[64, 3], [3, 64]]) {
    const l = g.createLinearGradient(w > h ? 0 : 0, w > h ? 0 : 0, w > h ? 64 : 0, w > h ? 0 : 64);
    l.addColorStop(0, "rgba(255,255,255,0)"); l.addColorStop(.5, "rgba(255,255,255,1)"); l.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = l; g.fillRect(32 - w / 2, 32 - h / 2, w, h);
  }
  return new THREE.CanvasTexture(c);
}

// ===========================================================================================================
// BÂCHE : fond + bande contre la margelle, révélés par un plan de coupe qui suit le rouleau
let linerClip, linerFloor, linerWall, roll;
function halfW(z) { const dz = Math.max(0, Math.abs(z - RZ) - (HZ - RC)); return HX - RC + Math.sqrt(Math.max(0, RC * RC - dz * dz)); }
const rollR = t => lerp(.085, .03, lin(TM.roll1, TM.unroll1, t));
function rollZ(t) { return lerp(Z0 + .02, Z0 + WZ + .06, eInOut(lin(TM.roll1, TM.unroll1, t))); }
function buildLiner() {
  linerClip = new THREE.Plane(V(0, 0, -1), Z0);
  const lm = M(0xffffff, { map: linerTexture(), roughness: .55, clippingPlanes: [linerClip] });
  linerFloor = mk(rinkUV(rinkShapeGeo(0)), lm, 0, LINER_Y, 0); linerFloor.castShadow = false;
  // bande verticale contre la margelle (4 mm à l'intérieur), de LINER_Y à .275
  const n = 128, pts = rinkOutline(n, -.004), pos = [], idx = [];
  pts.forEach(p => pos.push(p.x, LINER_Y - .005, p.y, p.x, .275, p.y));
  for (let i = 0; i < n; i++) { const a = 2 * i, b = 2 * ((i + 1) % n); idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const wg = new THREE.BufferGeometry(); wg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); wg.setIndex(idx); wg.computeVertexNormals();
  linerWall = mk(wg, M(COL.liner, { roughness: .55, side: THREE.DoubleSide, clippingPlanes: [linerClip] }), 0, 0, 0); linerWall.castShadow = false;
  // rouleau (axe x) : longueur fixe, ses bouts se cachent dans la margelle aux coins
  const rg = new THREE.CylinderGeometry(1, 1, 1, 14, 1); rg.rotateZ(Math.PI / 2);
  roll = mk(rg, M(COL.liner, { roughness: .5 }), 0, 0, 0); roll.castShadow = false;
  const core = mk(new THREE.CylinderGeometry(.35, .35, 1.004, 8).rotateZ(Math.PI / 2), M(0x9a8a70), 0, 0, 0, roll); core.castShadow = false;
  linerFloor.visible = linerWall.visible = roll.visible = false;
}
function updLiner(t) {
  const on = t >= TM.roll0;
  linerFloor.visible = linerWall.visible = on && t >= TM.roll1;
  linerClip.constant = rollZ(t) - .01;
  roll.visible = on && t < TM.flat;
  if (roll.visible) {
    const r = rollR(t) * (t > TM.unroll1 ? 1 - lin(TM.unroll1, TM.flat, t) : 1) + .001, z = rollZ(t) + r * .6;
    let y = LINER_Y + r;
    if (t < TM.roll1) y += (1 - bounce(lin(TM.roll0, TM.roll1, t))) * 1.6;
    roll.position.set(RX, y, z); roll.scale.set(2 * halfW(z) + .08, r, r);
    roll.rotation.x = (z - Z0) / Math.max(.03, r) * .6;
  }
  // petite vague quand la bâche retombe à plat
  linerFloor.position.y = LINER_Y + .012 * Math.max(0, Math.sin((t - TM.unroll1) * 18)) * Math.exp(-Math.max(0, t - TM.unroll1) * 9) * (t > TM.unroll1 ? 1 : 0);
}

// ===========================================================================================================
// TUYAU, JET, GOUTTES, ÉCUME
const HOSE_PTS = [[3.7, .04, -.75], [3.1, .04, -.42], [2.45, .04, -.2], [1.75, .04, -.05], [1.25, .05, .05], [1.12, .22, .11], [1.09, .345, .2], [1.07, .35, .29]];
const NOZ = V(1.07, .35, .29), NOZ_DIR = V(0, Math.sin(8 * Math.PI / 180), Math.cos(8 * Math.PI / 180));
const TIP = NOZ.clone().addScaledVector(NOZ_DIR, .15), JET_V = 1.25;
let hose, hoseCurve, nozzle, stream, streamTex, streamClip, foam, drops, IMP = { x: 1.07, z: .8 }, TAU_FLOOR = .3;
const HOSE_SEG = 90, HOSE_RAD = 6, STREAM_SEG = 28, STREAM_RAD = 8;
const jetY = tau => TIP.y + JET_V * NOZ_DIR.y * tau - .5 * GRAV * tau * tau;
function jetTau(y) { const a = .5 * GRAV, b = -JET_V * NOZ_DIR.y, c = y - TIP.y; return (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a); }
function level(t) {
  if (t < TM.flow0 + jetTau(LINER_Y)) return LINER_Y;
  const k = lin(TM.flow0 + jetTau(LINER_Y), TM.flow1 + .1, t);
  return lerp(LINER_Y + .002, ICE, 1 - Math.pow(1 - k, 1.45));
}
function buildHose() {
  hoseCurve = new THREE.CatmullRomCurve3(HOSE_PTS.map(p => V(...p)), false, "centripetal");
  const yellow = M(COL.tool, { roughness: .5 });
  hose = mk(new THREE.TubeGeometry(hoseCurve, HOSE_SEG, .042, HOSE_RAD, false), yellow, 0, 0, 0); hose.castShadow = true;
  nozzle = group();
  const nb = mk(new THREE.CylinderGeometry(.05, .056, .11, 8).rotateX(Math.PI / 2).translate(0, 0, .055), M(COL.red, { roughness: .45 }), 0, 0, 0, nozzle);
  mk(new THREE.CylinderGeometry(.034, .045, .04, 8).rotateX(Math.PI / 2).translate(0, 0, .128), M(0xd0a040, { metalness: .5, roughness: .35 }), 0, 0, 0, nozzle);
  mk(new THREE.TorusGeometry(.055, .014, 5, 10).translate(0, 0, .015), M(COL.rubber, { roughness: .6 }), 0, 0, 0, nozzle);
  nozzle.traverse(o => { if (o.isMesh) o.castShadow = false; });
  hose.visible = nozzle.visible = false; void nb;
}
function buildStream() {
  TAU_FLOOR = jetTau(LINER_Y);
  const pts = []; for (let i = 0; i <= 14; i++) { const tau = TAU_FLOOR * i / 14; pts.push(TIP.clone().addScaledVector(NOZ_DIR, JET_V * tau).setY(jetY(tau))); }
  IMP = { x: pts[14].x, z: pts[14].z };
  streamTex = streamTexture();
  streamClip = new THREE.Plane(V(0, 1, 0), -LINER_Y);
  const mat = new THREE.MeshStandardMaterial({ color: 0xeaf8ff, map: streamTex, transparent: true, opacity: .8, roughness: .1, depthWrite: false, clippingPlanes: [streamClip] });
  stream = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), STREAM_SEG, .03, STREAM_RAD, false), mat);
  stream.renderOrder = 1.2; stream.castShadow = false; stream.visible = false; scene.add(stream);
  foam = new THREE.Mesh(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: softTex(), color: 0xf4fdff, transparent: true, opacity: .8, depthWrite: false }));
  foam.renderOrder = 2; foam.visible = false; scene.add(foam);
  drops = instanced(new THREE.IcosahedronGeometry(1, 0), M(0xf2fbff, { roughness: .15, emissive: 0x9fdcea, emissiveIntensity: .25 }), 48);
}
function hoseHead(t) {                                       // part visible du tuyau (0 → 1)
  if (t < TM.hose0 || t >= TM.hoseOut1) return 0;
  if (t < TM.hose1) return eOut(lin(TM.hose0, TM.hose1, t));
  if (t >= TM.hoseOut0) return 1 - eInOut(lin(TM.hoseOut0, TM.hoseOut1, t));
  return 1;
}
function streamSpan(t) {                                     // [tau début, tau fin] le long du jet, ou null
  if (t < TM.flow0) return null;
  const a = t - TM.flow0, b = t - TM.flow1;
  const t0 = b > 0 ? b : 0, t1 = Math.min(TAU_FLOOR, a);
  return t1 - t0 > .004 ? [t0, t1] : null;
}
function updHose(t) {
  const h = hoseHead(t);
  hose.visible = nozzle.visible = h > .002;
  if (hose.visible) {
    const seg = Math.max(1, Math.round(h * HOSE_SEG));
    hose.geometry.setDrawRange(0, seg * HOSE_RAD * 6);
    if (h > .999) { nozzle.position.copy(NOZ); _q.setFromUnitVectors(V(0, 0, 1), NOZ_DIR); nozzle.quaternion.copy(_q); }
    else {
      const p = hoseCurve.getPointAt(h), d = hoseCurve.getTangentAt(h);
      nozzle.position.copy(p); _q.setFromUnitVectors(V(0, 0, 1), d); nozzle.quaternion.copy(_q);
    }
  }
  // jet
  const S = streamSpan(t), L = level(t);
  stream.visible = !!S;
  if (S) {
    const i0 = Math.floor(S[0] / TAU_FLOOR * STREAM_SEG), i1 = Math.ceil(S[1] / TAU_FLOOR * STREAM_SEG);
    stream.geometry.setDrawRange(i0 * STREAM_RAD * 6, Math.max(0, i1 - i0) * STREAM_RAD * 6);
    streamTex.offset.set(0, (-t * 3.1) % 1); streamTex.repeat.set(1, 3);
    streamClip.constant = -(L - .004);
  }
  const hitting = !!S && S[1] >= jetTau(L) - .01 && t < TM.flow1 + .02;
  foam.visible = hitting;
  if (hitting) { const tz = jetTau(L), fx = TIP.x, fz = TIP.z + NOZ_DIR.z * JET_V * tz; foam.position.set(fx, L + .006, fz); foam.scale.setScalar(.13 * (1 + .12 * Math.sin(t * 19)) * lin(TM.flow0 + .25, TM.flow0 + .45, t)); }
  // gouttes
  if (!hitting) drops.count = 0;
  else {
    const tz = jetTau(L), ix = TIP.x, iz = TIP.z + NOZ_DIR.z * JET_V * tz;
    let n = 0;
    for (let i = 0; i < 44; i++) {
      const P = .28 + .22 * hr(i, 1), ph = P * hr(i, 2), cyc = Math.floor((t - TM.flow0 + ph) / P), a = (t - TM.flow0 + ph) - cyc * P;
      const az = TAU * hr(i, cyc, 3), vh = .3 + .8 * hr(i, cyc, 4), vu = .9 + 1.2 * hr(i, cyc, 5), sz = .008 + .01 * hr(i, cyc, 6);
      const y = L + .01 + vu * a - .5 * GRAV * a * a; if (y < L) continue;
      _o.position.set(ix + Math.cos(az) * (vh * a + .03), y, iz + Math.sin(az) * (vh * a + .03)); _o.rotation.set(0, 0, 0);
      const sc = sz * Math.max(.2, 1 - a / P); _o.scale.set(sc, sc * 1.3, sc); _o.updateMatrix(); drops.setMatrixAt(n++, _o.matrix);
    }
    drops.count = n; if (n) drops.instanceMatrix.needsUpdate = true;
  }
}

// ===========================================================================================================
// EAU → GLACE → MIROIR : un seul maillage, un seul matériau (SH.iceMat)
const MIRROR_COL = 0x4f93bd;
const SHINE_DIR = [Math.cos(-.3), Math.sin(-.3)];     // sens de la bande d'éclat (de gauche à droite, un peu vers le fond)
let iceMat, ice, rim, U;
function iceMaterial(fernTex, sweepTex, impTex, impTex2) {
  U = {
    uFern: { value: fernTex }, uSweepTex: { value: sweepTex }, uImpTex: { value: impTex }, uImpTex2: { value: impTex2 }, uImpMix: { value: 0 }, uCloud: { value: cloudTexture() }, uCloudC: { value: C(0xffffff) },
    uDepth: { value: 0 }, uSpread: { value: 0 }, uRip: { value: 0 }, uFront: { value: -9 }, uSweep: { value: -1 }, uWet: { value: .12 }, uWetA: { value: 1 },
    uAll: { value: -9 }, uShine: { value: -9 }, uShineA: { value: 0 }, uTime: { value: 0 }, uEdge: { value: 0 },
    uImp: { value: new THREE.Vector2(IMP.x, IMP.z) },
    uSkyTop: { value: C(0x62a2d6) }, uSkyBot: { value: C(0xdcedf6) }, uSkyGlow: { value: C(0x000000) },
    uWaterC: { value: C(COL.water) }, uIceC: { value: C(COL.ice) }, uFrostC: { value: C(COL.frost) },
    uImpN: { value: V(0, 0, 1) }, uImpL: { value: C(0xffffff) },
  };
  const DECL = `
    uniform sampler2D uFern, uSweepTex, uImpTex, uImpTex2, uCloud;
    uniform float uDepth, uSpread, uRip, uFront, uSweep, uWet, uWetA, uImpMix, uAll, uShine, uShineA, uTime, uEdge;
    uniform vec2 uImp;
    uniform vec3 uSkyTop, uSkyBot, uSkyGlow, uWaterC, uIceC, uFrostC, uImpN, uImpL, uCloudC;
    varying vec3 vWPos;
    float rinkSD(vec2 p) { vec2 q = abs(p - vec2(${g4(RX)}, ${g4(RZ)})) - vec2(${g4(HX - RC)}, ${g4(HZ - RC)}); return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - ${g4(RC)}; }`;
  const COLOR = `
    vec2 pw = vWPos.xz;
    vec2 ruv = vec2((pw.x - ${g4(X0)}) / ${g4(WX)}, (pw.y - ${g4(Z0)}) / ${g4(WZ)});
    float din = -rinkSD(pw);
    float m3F = texture2D(uFern, ruv).r;
    // eau : flaque qui s'étale depuis le point de chute, ronds
    float rr = length(pw - uImp);
    float wat = 1. - smoothstep(uSpread - .05, uSpread, rr);
    float ph = rr * 26. - uTime * 10.5, att = exp(-rr * .85) * uRip;
    float wv = sin(ph) * att;
    vec2 slope = (pw - uImp) / max(rr, 1e-3) * cos(ph) * att * .14;
    float ringL = smoothstep(.45, .9, wv) * wat;
    // gel : fougères en avant du front, glace mate derrière
    float ahead = (din - uFront) / .36;
    float iceK = 1. - smoothstep(-.12, 0., ahead);
    float fernK = (1. - iceK) * smoothstep(ahead - .05, ahead + .02, m3F) * step(ahead, 1.);
    float frontL = exp(-ahead * ahead * 60.) * step(-1., uFront) * .55;
    // passage de la surfaceuse
    vec4 sw = texture2D(uSweepTex, ruv);
    float done = step(sw.r, uSweep);
    float mir = smoothstep(.32, .68, sw.g) * done;
    float wet = mir * (1. - smoothstep(0., uWet, uSweep - sw.r)) * uWetA;
    float edgeL = smoothstep(.05, .22, sw.g) * (1. - smoothstep(.3, .44, sw.g)) * done * uEdge;
    float conv = step(dot(pw - vec2(${g4(RX)}, ${g4(RZ)}), vec2(${g4(SHINE_DIR[0])}, ${g4(SHINE_DIR[1])})), uAll);
    mir = max(mir, conv); edgeL *= 1. - conv;
    vec3 mirBase = diffuseColor.rgb;
    vec3 m3c = mix(uWaterC, vec3(1.), ringL * .45);
    float m3a = mix(.34, .84, uDepth) * wat;
    m3c = mix(m3c, uFrostC, max(fernK, frontL * (1. - iceK)));
    m3a = mix(m3a, .92, max(fernK, frontL * (1. - iceK)));
    vec3 matte = mix(uIceC, uFrostC, smoothstep(.15, .75, m3F) * .85);
    m3c = mix(m3c, matte, iceK); m3a = mix(m3a, .97, iceK);
    m3c = mix(m3c, uFrostC * 1.04, edgeL);
    m3c = mix(m3c, mirBase, mir); m3a = mix(m3a, .975, mir);
    diffuseColor.rgb = m3c; diffuseColor.a = m3a;`;
  const ROUGH = `roughnessFactor = mix(mix(.1, .8, max(iceK, fernK)), roughnessFactor, mir);`;
  const METAL = `metalnessFactor *= mir;`;
  const REFL = `
    {
      vec3 Vd = normalize(vWPos - cameraPosition);
      float wk = wat * (1. - iceK) * (1. - mir);
      vec3 Nn = normalize(vec3(-slope.x * wk, 1., -slope.y * wk));
      vec3 Rf = reflect(Vd, Nn);
      vec3 env = mix(uSkyBot, uSkyTop, smoothstep(-.1, .95, Rf.y)) + uSkyGlow * pow(max(0., 1. - abs(Rf.y + .05) * 3.), 2.);
      float cl = texture2D(uCloud, Rf.xz / (Rf.y + .3) * 1.1 + vec2(uTime * .01, .31)).a;
      env = mix(env, uCloudC, cl * .85);
      float den = dot(Rf, uImpN);
      if (den < -.02) {
        vec3 Kp = vec3(${g4(K.x)}, 0., ${g4(K.z)});
        float th = dot(Kp - vWPos, uImpN) / den;
        vec3 Hh = vWPos + Rf * th;
        vec2 iu = vec2(dot(Hh - Kp, vec3(uImpN.z, 0., -uImpN.x)) / 6. + .5, Hh.y / 6.);
        if (th > 0. && iu.x > 0. && iu.x < 1. && iu.y > 0. && iu.y < 1.) { vec4 im = mix(texture2D(uImpTex, iu), texture2D(uImpTex2, iu), uImpMix); env = mix(env, im.rgb * uImpL, im.a); }
      }
      float fr = pow(1. - clamp(-Vd.y, 0., 1.), 2.2);
      float refl = (.05 + .5 * fr) * wat * (1. - max(iceK, fernK));
      refl = mix(refl, .03, iceK);
      refl = mix(refl, clamp(.42 + .75 * fr + .15 * wet, 0., .96), mir);
      outgoingLight = mix(outgoingLight, env, refl);
      // eau fraîche derrière la lame : bande plus sombre et plus profonde qui « sèche » en quelques dixièmes de seconde
      outgoingLight = mix(outgoingLight, outgoingLight * vec3(.7, .82, .95) + vec3(0., .015, .04), wet * wet * .65);
      float sb = dot(pw - vec2(${g4(RX)}, ${g4(RZ)}), vec2(${g4(SHINE_DIR[0])}, ${g4(SHINE_DIR[1])})) - uShine;
      outgoingLight += vec3(1., .97, .88) * uShineA * exp(-sb * sb * 30.) * mir;
    }`;
  const mat = new THREE.MeshStandardMaterial({ color: MIRROR_COL, roughness: .05, metalness: .3, transparent: true, depthWrite: false });
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWPos;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\n" + DECL)
      .replace("#include <color_fragment>", "#include <color_fragment>\n" + COLOR)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n" + ROUGH)
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\n" + METAL)
      .replace("#include <opaque_fragment>", REFL + "\n#include <opaque_fragment>");
  };
  mat.customProgramCacheKey = () => "m3_glace_ice";
  return mat;
}
function buildIce() {
  iceMat = iceMaterial(fernTexture(), sweepTexture(), impostorTexture(), impostorTexture(true));
  ice = new THREE.Mesh(rinkShapeGeo(-.006), iceMat);
  ice.position.y = ICE; ice.renderOrder = 1; ice.castShadow = false; ice.receiveShadow = true; ice.visible = false; scene.add(ice);
  // liseré au bord : ménisque pendant le remplissage, givre ensuite
  rim = new THREE.Mesh(ringGeo(-.004, -.028), new THREE.MeshBasicMaterial({ color: 0xf4fbff, transparent: true, opacity: .5, depthWrite: false }));
  rim.renderOrder = 1.1; rim.visible = false; scene.add(rim);
}
function camPose(t) {
  const S = SH.SHOTS; if (!S) return null;
  const s = S.find(s => t >= s.t0 && t < s.t1) || S[S.length - 1];
  return s.f ? s.f(t) : null;
}
function updIce(t) {
  const t0 = TM.flow0 + TAU_FLOOR;
  ice.visible = t >= t0; rim.visible = ice.visible;
  if (!ice.visible) return;
  const L = level(t);
  ice.position.y = L; rim.position.y = L + .003;
  U.uTime.value = t;
  U.uDepth.value = clamp((L - LINER_Y) / (ICE - LINER_Y));
  U.uSpread.value = t < t0 ? 0 : .02 + 6.5 * Math.pow(lin(t0, t0 + 1.5, t), 1.4);
  U.uRip.value = sm(t0, t0 + .3, t) * (1 - sm(TM.flow1, TM.fz0 + .2, t));
  U.uFront.value = t < TM.fz0 ? -9 : lerp(-.36, 1.95, eInOut(lin(TM.fz0, TM.fz1, t)));
  U.uSweep.value = t < TM.lap0 ? -1 : clamp(dOfT(t) / DSW) * 250 / 255 + .2 / 255;
  U.uWetA.value = 1 - sm(TM.lap1 + .15, TM.gone + .2, t);
  U.uImpMix.value = sm(T.lights0 + .75, T.lights1 - .1, t);   // le reflet du kiosque prend les guirlandes de m4 pendant leur pose   // la dernière bande d'eau sèche après le départ
  U.uEdge.value = 1 - sm(T.shine - .1, T.shine + .4, t);
  const sh = lerp(-3.2, 3.2, lin(T.shine - .05, T.shine + .45, t));
  U.uShine.value = sh; U.uShineA.value = t > T.shine - .05 && t < T.shine + .5 ? .85 : 0;
  U.uAll.value = t < T.shine - .05 ? -9 : sh;
  U.uSkyTop.value.copy(skyU.top.value); U.uSkyBot.value.copy(skyU.bot.value); U.uSkyGlow.value.copy(skyU.glow.value);
  // lumière de l'imposteur : ciel + soleil (le kiosque reflété s'assombrit avec la nuit)
  U.uCloudC.value.copy(cloudMat.color).multiplyScalar(cloudMat.visible ? cloudMat.opacity * 1.05 : 0);
  U.uImpL.value.copy(hemi.color).multiplyScalar(hemi.intensity * .72).add(_c.copy(sun.color).multiplyScalar(sun.intensity * .12));
  const cp = camPose(t);
  if (cp) { const dx = cp[0].x - K.x, dz = cp[0].z - K.z, l = Math.hypot(dx, dz) || 1; U.uImpN.value.set(dx / l, 0, dz / l); }
  rim.material.opacity = t < TM.fz0 ? .45 * U.uDepth.value : lerp(.45, .7, sm(TM.fz0, TM.fz0 + .6, t)) * (1 - .6 * sm(TM.lap0, TM.lap1, t));
}

// ===========================================================================================================
// LA SURFACEUSE (design original : trapue, rouge et blanche, sans marque)
let mach, body, wheels = [], beacon, beaconMat, lamps;
function buildMachine() {
  mach = group(); body = group(0, 0, 0, mach);
  const red = M(COL.machine, { roughness: .42, metalness: .05 }), white = M(COL.machineWhite, { roughness: .5 }), rub = M(COL.rubber, { roughness: .8 });
  const steel = M(0x8c9398, { roughness: .35, metalness: .6 });
  // roues
  for (const [x, z] of [[-.37, .3], [.37, .3], [-.37, -.3], [.37, -.3]]) {
    const w = mk(new THREE.CylinderGeometry(.08, .08, .08, 10).rotateZ(Math.PI / 2), rub, x, .08, z, mach); w.castShadow = false; wheels.push(w);
  }
  // jupe blanche
  mk(jit(new THREE.BoxGeometry(.86, .15, 1.0), .006), white, 0, .165, 0, body);
  // caisse rouge : profil latéral extrudé (capot incliné à l'avant)
  const prof = new THREE.Shape([[-.5, .235], [.5, .235], [.53, .33], [.44, .5], [.0, .57], [-.5, .57]].map(([z, y]) => new THREE.Vector2(z, y)));
  const cg = new THREE.ExtrudeGeometry(prof, { depth: .82, bevelEnabled: false }); cg.translate(0, 0, -.41); cg.rotateY(-Math.PI / 2);
  mk(cg, red, 0, 0, 0, body);
  // bandeau blanc sur les flancs et le capot
  for (const s of [-1, 1]) mk(new THREE.BoxGeometry(.012, .065, .9), white, s * .415, .4, -.04, body).castShadow = false;
  const hb = mk(new THREE.BoxGeometry(.5, .012, .3), white, 0, .53, .25, body); hb.rotation.x = .16; hb.castShadow = false;
  // réservoir d'eau blanc (cylindre couché) et bouchon rouge
  mk(new THREE.CylinderGeometry(.13, .13, .66, 12).rotateZ(Math.PI / 2), white, 0, .66, -.24, body);
  mk(new THREE.CylinderGeometry(.045, .045, .05, 8), red, .18, .79, -.24, body);
  // cheminée de vapeur
  mk(new THREE.CylinderGeometry(.024, .03, .16, 8), steel, .27, .65, -.42, body);
  // pare-chocs, phares
  mk(new THREE.BoxGeometry(.88, .07, .06), rub, 0, .13, .52, body);
  lamps = M(0xfff4d8, { emissive: 0xfff0c8, emissiveIntensity: 1.2, roughness: .3 });
  for (const s of [-1, 1]) { const l = mk(new THREE.CylinderGeometry(.045, .045, .02, 10).rotateX(Math.PI / 2), lamps, s * .24, .4, .5, body); l.rotation.x = -.45; l.castShadow = false; }
  // gyrophare orange
  beaconMat = M(COL.amber, { emissive: 0xff8a20, emissiveIntensity: 1, roughness: .3 });
  beacon = mk(new THREE.CylinderGeometry(.05, .06, .08, 8), beaconMat, 0, .62, .05, body); beacon.castShadow = false;
  mk(new THREE.CylinderGeometry(.07, .07, .02, 8), rub, 0, .575, .05, body).castShadow = false;
  // lame à l'arrière (conditionneur) + raclette en caoutchouc
  mk(new THREE.BoxGeometry(.9, .12, .16), steel, 0, .1, -.55, body);
  mk(new THREE.BoxGeometry(.92, .05, .04), rub, 0, .03, -.64, body).castShadow = false;
  mk(new THREE.BoxGeometry(.06, .12, .1), red, -.43, .2, -.52, body); mk(new THREE.BoxGeometry(.06, .12, .1), red, .43, .2, -.52, body);
  mach.visible = false;
}
const _pa = {}, _pb = {}, _pc = {};
function updMachine(t) {
  const P = pose(t, _pa);
  mach.visible = P.vis;
  if (!P.vis) return;
  mach.position.set(P.x, P.y, P.z); mach.rotation.set(0, P.yaw, 0);
  // roulis dans les virages, vibration du moteur, tangage au saut
  const A = pose(t - .04, _pb), B = pose(t + .04, _pc);
  let dy = B.yaw - A.yaw; while (dy > Math.PI) dy -= TAU; while (dy < -Math.PI) dy += TAU;
  const sp = (B.d - A.d) / .08, yawRate = dy / .08, run = t > TM.lap0 ? 1 : 0;
  body.rotation.set(P.pitch, 0, clamp(yawRate * sp * .012, -.09, .09));
  body.position.y = run * .004 * Math.sin(t * 83) + (t < TM.drop1 + .25 && t > TM.drop1 ? -.03 * Math.sin((t - TM.drop1) / .25 * Math.PI) : 0);
  const sq = t > TM.drop1 && t < TM.drop1 + .25 ? 1 - .1 * Math.sin((t - TM.drop1) / .25 * Math.PI) : 1;
  body.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
  for (const w of wheels) w.rotation.x = P.d / .08;
  beacon.rotation.y = t * 9;
  beaconMat.emissiveIntensity = run ? .6 + .9 * Math.max(0, Math.sin(t * 13)) : .4;
}

// ===========================================================================================================
// PARTICULES : vapeur et bruine (quads tournés vers la caméra dans le shader), éclats (étoiles additives)
function billboards(n, tex, additive) {
  const g = new THREE.PlaneGeometry(1, 1), alpha = new THREE.InstancedBufferAttribute(new Float32Array(n), 1);
  g.setAttribute("aAlpha", alpha);
  const mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: tex } }, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: `attribute float aAlpha; varying float vA; varying vec2 vUv;
      void main() { vec4 c = modelViewMatrix * instanceMatrix * vec4(0., 0., 0., 1.); c.xy += position.xy * length(instanceMatrix[0].xyz);
        gl_Position = projectionMatrix * c; vUv = uv; vA = aAlpha; }`,
    fragmentShader: `uniform sampler2D map; varying float vA; varying vec2 vUv;
      void main() { vec4 tx = texture2D(map, vUv); float a = tx.a * vA; if (a < .004) discard; gl_FragColor = vec4(vec3(1.) * ${additive ? "a" : "1."}, ${additive ? "1." : "a"}); }`,
  });
  const m = instanced(g, mat, n); m.renderOrder = 2; m.receiveShadow = false; m.userData.alpha = alpha; return m;
}
let puffs, stars;
const PUFFS = [], GLINTS = [];
function buildFx() {
  puffs = billboards(90, softTex(), false);
  stars = billboards(24, starTexture(), true);
  const P = {}, v = V(0, 0, 0);
  // vapeur à la cheminée et bruine à la lame, pendant le travail
  for (let te = TM.lap0 + .05; te < TM.lap1 + .45; te += .05) {
    pose(te, P); local(P, .27 + R(-.02, .02), .75, -.42, v);
    PUFFS.push({ t0: te, x: v.x, y: v.y, z: v.z, vx: -Math.sin(P.yaw) * .25 + R(-.08, .08), vy: R(.35, .55), vz: -Math.cos(P.yaw) * .25 + R(-.08, .08), s0: .06, s1: R(.22, .32), life: R(.6, .85), a0: R(.16, .24) });
  }
  for (let te = TM.lap0 + .1; te < TM.lap1; te += .07) {
    pose(te, P); local(P, R(-.38, .38), .05, -.68, v);
    PUFFS.push({ t0: te, x: v.x, y: v.y, z: v.z, vx: R(-.1, .1), vy: R(.08, .18), vz: R(-.1, .1), s0: .05, s1: R(.14, .2), life: R(.35, .5), a0: R(.14, .2) });
  }
  // petits éclats sur la glace neuve, juste derrière la lame
  for (let te = TM.lap0 + .4; te < TM.lap1; te += .19) {
    pose(te - .22, P); local(P, R(-.35, .35), .012, -.75, v);
    GLINTS.push({ t0: te, x: v.x, y: ICE + .015, z: v.z, s: R(.07, .12), life: .32 });
  }
  // étincelles de l'éclat final (34.6) : chacune s'allume au passage de la bande
  for (let i = 0; i < 12; i++) {
    let x, z; do { x = R(X0 + .2, X0 + WX - .2); z = R(Z0 + .2, Z0 + WZ - .2); } while (rinkSD(x, z) > -.15);
    const pr = (x - RX) * SHINE_DIR[0] + (z - RZ) * SHINE_DIR[1];
    GLINTS.push({ t0: T.shine - .05 + (pr + 3.2) / 6.4 * .5, x, y: ICE + .02, z, s: R(.12, .22), life: .4 });
  }
}
function updFx(t) {
  let n = 0;
  if (t > TM.lap0 && t < TM.lap1 + 1.4) for (const p of PUFFS) {
    const a = t - p.t0; if (a < 0 || a > p.life || n >= 90) continue;
    const k = a / p.life, dr = (1 - Math.exp(-3 * a)) / 3, s = lerp(p.s0, p.s1, eOut(k));
    _m4.makeScale(s, s, s).setPosition(p.x + p.vx * dr, p.y + p.vy * dr, p.z + p.vz * dr);
    puffs.setMatrixAt(n, _m4); puffs.userData.alpha.array[n] = p.a0 * Math.min(1, a / .06) * Math.pow(1 - k, 1.5); n++;
  }
  puffs.count = n; if (n) { puffs.instanceMatrix.needsUpdate = true; puffs.userData.alpha.needsUpdate = true; }
  let m = 0;
  if (t > TM.lap0 && t < T.shine + 1) for (const g of GLINTS) {
    const a = t - g.t0; if (a < 0 || a > g.life || m >= 24) continue;
    const k = a / g.life, s = g.s * Math.sin(Math.PI * k);
    if (s < .003) continue;
    _o.position.set(g.x, g.y, g.z); _o.rotation.set(0, 0, 0); _o.scale.setScalar(s); _o.updateMatrix();
    stars.setMatrixAt(m, _o.matrix); stars.userData.alpha.array[m] = .9 * Math.sin(Math.PI * k); m++;
  }
  stars.count = m; if (m) { stars.instanceMatrix.needsUpdate = true; stars.userData.alpha.needsUpdate = true; }
}

// ===========================================================================================================
export function build() {
  setSeed(53);
  buildPath();
  buildLiner();
  buildHose(); buildStream();
  buildIce();
  buildMachine();
  buildFx();
  SH.iceMat = iceMat; SH.ice = ice; SH.scratchY = RINK.ice + .002;
  // sons
  ev(TM.roll0 + .12, "bache");
  ev(TM.unroll1 - .05, "bache", { v: .6 });
  ev(TM.hose0 + .05, "tuyau");
  ev(TM.flow0 + .1, "remplissage", { d: +(TM.flow1 - TM.flow0 + .05).toFixed(2) });
  ev(TM.fz0 + .05, "gel", { d: +(TM.fz1 - TM.fz0 + .1).toFixed(2) });
  ev(28.05, "craque_glace"); ev(28.85, "craque_glace", { v: .8 }); ev(29.55, "craque_glace", { v: .9 });
  ev(TM.drop1 - .02, "surfaceuse", { d: +(T.resurf1 + .35 - TM.drop1).toFixed(2) });
  ev(T.shine, "brillance");
}
export function update(t) {
  updLiner(t);
  updHose(t);
  updIce(t);
  updMachine(t);
  updFx(t);
}
