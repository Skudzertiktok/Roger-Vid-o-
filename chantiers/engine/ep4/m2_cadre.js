// Épisode 4, module m2_cadre (11 → 22 s) : l'armature de la serre, de la vieille ferraille au vert sauge.
//   dès 0         45 barres en VIEILLE peau : rouille + vieille peinture blanche écaillée (3 textures peintes, décalées par barre),
//                 écailles en relief ; mousse verte au pied et sur la couvertine du muret
//   11.0 → 14.0   ponceuse orbitale sur la traverse du flanc droit, de l'avant vers l'arrière (suivie par S4) ; un front de ponçage
//                 balaie toute la serre à la même cote z ; la peau POncée (métal nu) pousse derrière ; poussière, éclats, écailles
//   14.1 → 15.3   brosse à récurer + mousse de savon sur le muret droit (S4C) : la mousse verte disparaît, les briques se révèlent
//   15.4 → 21.2   pot qui s'ouvre, pinceau : la peau vert sauge pousse derrière le pinceau, barre par barre (pignon avant, flanc droit,
//                 pan droit) ; les barres cachées sont peintes en lot
//   21.5          couvercle refermé (3 coups de manche), le pot et le pinceau s'envolent
// Couches (grow) : barres horizontales/obliques 0 | .02 | .04 ; verticales -.01 | .01 | .03 (jamais deux faces au même plan).
// Registre : SH.frameMat (vert sauge final), SH.barMesh ({ id: mesh vert sauge }).
import { THREE, scene, M, mk, box, cyl, ev, instanced, clamp, lerp, sm, lin, eOut, eIn, eInOut, backOut, hr, R, setSeed, V, C } from "../core.js";
import { BARS, GH, COL, SH, softTex } from "./layout.js";

const TAU = Math.PI * 2, GRAV = 9.8, UP = V(0, 1, 0);
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _q = new THREE.Quaternion();
const _m4 = new THREE.Matrix4(), _s = new THREE.Vector3(), _bx = new THREE.Vector3(), _by = new THREE.Vector3(), _bz = new THREE.Vector3();
const ZM = new THREE.Matrix4().makeScale(0, 0, 0);

// ---------------------------------------------------------------- courbes lisses (Hermite monotone)
function curve(keys) {
  const n = keys.length, sec = [];
  for (let i = 0; i < n - 1; i++) sec.push((keys[i + 1][1] - keys[i][1]) / (keys[i + 1][0] - keys[i][0]));
  const m = keys.map((k, i) => {
    if (n < 2) return 0;
    if (i === 0) return sec[0]; if (i === n - 1) return sec[n - 2];
    const a = sec[i - 1], b = sec[i]; if (a * b <= 0) return 0;
    const v = (a + b) / 2, lim = 3 * Math.min(Math.abs(a), Math.abs(b));
    return Math.sign(v) * Math.min(Math.abs(v), lim);
  });
  return t => {
    if (t <= keys[0][0]) return keys[0][1];
    if (t >= keys[n - 1][0]) return keys[n - 1][1];
    let i = 0; while (t > keys[i + 1][0]) i++;
    const [t0, v0] = keys[i], [t1, v1] = keys[i + 1], h = t1 - t0, s = (t - t0) / h, s2 = s * s, s3 = s2 * s;
    return (2 * s3 - 3 * s2 + 1) * v0 + (s3 - 2 * s2 + s) * h * m[i] + (-2 * s3 + 3 * s2) * v1 + (s3 - s2) * h * m[i + 1];
  };
}

// ---------------------------------------------------------------- caméra (lue dans SH.SHOTS)
const _cp = new THREE.Vector3(), _ct = new THREE.Vector3(), _lm = new THREE.Matrix4(), _camQ = new THREE.Quaternion();
function camPos(t) {
  const S = SH.SHOTS; if (!S) return _cp.set(5, 2.5, 5);
  const s = S.find(s => t >= s.t0 && t < s.t1) || S[S.length - 1];
  if (s.f) { const [p, g] = s.f(t); _cp.copy(p); _ct.copy(g); }
  else { const k = eInOut(clamp((t - s.t0) / (s.t1 - s.t0))); _cp.copy(s.a[0]).lerp(s.b[0], k); _ct.copy(s.a[1]).lerp(s.b[1], k); }
  return _cp;
}
function camQuat(t) { camPos(t); _lm.lookAt(_cp, _ct, UP); return _camQ.setFromRotationMatrix(_lm); }
function basisQ(q, X, Y, Z) { _m4.makeBasis(X, Y, Z); return q.setFromRotationMatrix(_m4); }

// ---------------------------------------------------------------- horaires du module
const SAND0 = 11.0, SAND1 = 14.0;
const ZS = curve([[11.0, 1.55], [11.4, 1.2], [12.0, .95], [12.5, .2], [13.0, -.55], [13.5, -1.15], [13.85, -1.55], [14.0, -2.2]]);
const SCR0 = 14.1, SCR1 = 15.3;                                        // brosse sur les briques
const PAINT0 = 15.4, LID = 21.5, AWAY = 21.82;
const DIPS = [15.52, 16.7, 19.21, 20.39];

// ---------------------------------------------------------------- textures de la vieille peau (rouille + peinture écaillée)
const TU = 4, TV = .5, PPM = 512;
function blob(cx, cy, rx, ry, n = 9, j = .35) {
  const a0 = R(0, TAU), pts = [];
  for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU, k = 1 + R(-j, j); pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); }
  return pts;
}
function fillW(g, pts, col) {   // remplit un polygone et ses copies (texture répétée)
  g.fillStyle = col;
  for (const dx of [-TU, 0, TU]) for (const dy of [-TV, 0, TV]) {
    g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x + dx, y + dy) : g.moveTo(x + dx, y + dy)); g.closePath(); g.fill();
  }
}
const pick = a => a[Math.floor(R(0, a.length * .999))];
function oldTex(cover) {
  const c = document.createElement("canvas"); c.width = TU * PPM; c.height = TV * PPM;
  const g = c.getContext("2d"); g.setTransform(PPM, 0, 0, PPM, 0, 0);
  g.fillStyle = "#6a3c24"; g.fillRect(0, 0, TU, TV);
  const rusts = ["#7a4a2e", "#5a3320", "#8e5530", "#a0602f", "#4a2a1a", "#6e4026", "#b06c34"];
  for (let i = 0; i < 420; i++) fillW(g, blob(R(0, TU), R(0, TV), R(.01, .09), R(.008, .05), 8, .45), pick(rusts));
  for (let i = 0; i < 2600; i++) { g.fillStyle = pick(["#3a2216", "#c07a3c", "#54301c", "#9a5a2e"]); g.fillRect(R(0, TU), R(0, TV), R(.003, .008), R(.003, .007)); }
  // vieille peinture blanche : plaques qui s'écaillent, avec ombre portée et trous de rouille
  const nP = Math.round(70 * cover);
  for (let i = 0; i < nP; i++) {
    const cx = R(0, TU), cy = R(0, TV), rx = R(.05, .32) * (.6 + cover), ry = R(.05, .2);
    fillW(g, blob(cx + .005, cy + .007, rx * 1.04, ry * 1.06, 12, .4), "rgba(36,20,12,.6)");
    fillW(g, blob(cx, cy, rx, ry, 12, .4), pick(["#d6d0bf", "#cfc8b4", "#dcd7c7", "#c9c2ad"]));
    for (let k = 0; k < 3; k++) fillW(g, blob(cx + R(-rx, rx) * .6, cy + R(-ry, ry) * .6, rx * R(.2, .45), ry * R(.2, .45), 9, .4), pick(["#e2ddcf", "#bfb8a2", "#d0cab6"]));
    const holes = Math.round(R(2, 9));
    for (let k = 0; k < holes; k++) {
      const hx = cx + R(-rx, rx) * .8, hy = cy + R(-ry, ry) * .8, hr_ = R(.008, .045);
      fillW(g, blob(hx + .003, hy + .003, hr_ * 1.1, hr_ * .8, 8, .5), "rgba(60,34,20,.7)");
      fillW(g, blob(hx, hy, hr_, hr_ * .75, 8, .5), pick(rusts));
    }
    for (let k = 0; k < 3; k++) fillW(g, blob(cx + R(-rx, rx) * .7, cy + R(-ry, ry) * .7, R(.01, .04), R(.006, .02), 7, .4), "rgba(120,110,70,.35)");
  }
  // fissures et petites écailles
  g.lineCap = "round"; g.lineJoin = "round";
  for (let i = 0; i < 140; i++) {
    let x = R(0, TU), y = R(0, TV); g.strokeStyle = pick(["rgba(52,30,18,.7)", "rgba(80,46,26,.55)"]); g.lineWidth = R(.0015, .003);
    g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += R(-.02, .02); y += R(-.015, .015); g.lineTo(x, y); } g.stroke();
  }
  for (let i = 0; i < 520; i++) fillW(g, blob(R(0, TU), R(0, TV), R(.003, .012), R(.003, .009), 6, .5), pick(["#d9d3c2", "#c7c0aa", "#e4dfd2"]));
  for (let i = 0; i < 380; i++) fillW(g, blob(R(0, TU), R(0, TV), R(.003, .01), R(.003, .008), 6, .5), pick(["#5a3320", "#7a4a2e", "#3e2416"]));
  // coulures de rouille sur la peinture
  for (let i = 0; i < 60; i++) {
    const x = R(0, TU), y = R(0, TV), l = R(.04, .16), w = R(.003, .008);
    fillW(g, [[x - w, y], [x + w, y], [x + w * .5, y + l], [x - w * .5, y + l]], "rgba(150,80,36,.45)");
  }
  for (let i = 0; i < 1400; i++) { g.fillStyle = pick(["rgba(30,18,10,.35)", "rgba(230,225,210,.3)"]); g.fillRect(R(0, TU), R(0, TV), R(.002, .005), R(.002, .005)); }
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = 4;
  return tx;
}
// boîte de barre (s, s, 1) avec UV en mètres (le long : u ; autour : v), décalés par barre
function oldGeo(s, L) {
  const geo = new THREE.BoxGeometry(s, s, 1), p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
  const ou = R(0, TU), ov = R(0, TV);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), nx = n.getX(i), ny = n.getY(i);
    let a;
    if (ny > .5) a = x + s / 2; else if (nx > .5) a = s + (s / 2 - y); else if (ny < -.5) a = 2 * s + (s / 2 - x); else if (nx < -.5) a = 3 * s + (y + s / 2);
    else a = x + s / 2 + (y + s / 2) * .5;
    uv.setXY(i, ((z + .5) * L + ou) / TU, (a + ov) / TV);
  }
  return geo;
}

// ---------------------------------------------------------------- barres : 3 peaux
const BL = [], BB = {};
let wetMat, dryMat;
const WET1 = 21.2;   // la peinture « sèche » à la coupe vers S6
const VERT = ["post", "mullion", "doorpost"];
const GROW = { h: [0, .02, .04], v: [-.01, .01, .03] }, EXT = [0, .003, .006];
function placeSeg(mesh, o, lo, hi, grow, ext) {
  const st = lo * o.L - (lo <= 1e-4 ? ext : 0), en = hi * o.L + (hi >= 1 - 1e-4 ? ext : 0);
  mesh.position.copy(o.bar.a).addScaledVector(o.d, (st + en) / 2);
  mesh.quaternion.copy(o.q);
  mesh.scale.set(1 + grow, 1 + grow, Math.max(1e-3, en - st));
}
// intervalle couvert par une liste de passes { t0, u0, f(t) } (passes contiguës par construction)
function cover(list, t) {
  let lo = 2, hi = -1;
  for (const s of list) { if (t < s.t0) continue; const u = clamp(s.f(t)); lo = Math.min(lo, s.u0, u); hi = Math.max(hi, s.u0, u); }
  return hi - lo > 1e-4 ? [clamp(lo), clamp(hi)] : null;
}
const linPass = (u0, u1, t0, t1, e = eInOut) => ({ t0, u0, f: t => lerp(u0, u1, e(lin(t0, t1, t))) });
const keyPass = keys => ({ t0: keys[0][0], u0: keys[0][1], f: curve(keys) });
const uZ = (o, z) => (z - o.bar.a.z) / (o.bar.b.z - o.bar.a.z);
const uY = (o, y) => (y - o.bar.a.y) / (o.bar.b.y - o.bar.a.y);
// point de la barre à la fraction u, décalé de off le long de n
const barPt = (out, o, u, n, off) => out.copy(o.bar.a).addScaledVector(o.d, u * o.L).addScaledVector(n, off);
// face de la barre la plus tournée vers la caméra à l'instant t (normale monde)
function faceN(o, u, t) {
  const p = barPt(new THREE.Vector3(), o, u, UP, 0), c = camPos(t).clone().sub(p).normalize();
  let best = null, bd = -2;
  for (const ax of [V(1, 0, 0), V(-1, 0, 0), V(0, 1, 0), V(0, -1, 0)]) {
    const w = ax.applyQuaternion(o.q); const d = w.dot(c); if (d > bd) { bd = d; best = w; }
  }
  return best;
}
// temps où le front de ponçage passe la cote z
function passT(z) {
  if (z >= ZS(SAND0)) return SAND0; if (z <= ZS(SAND1)) return SAND1;
  let a = SAND0, b = SAND1; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (ZS(m) > z) a = m; else b = m; }
  return (a + b) / 2;
}

function buildBars() {
  const texs = [oldTex(1.15), oldTex(.75), oldTex(.4)];
  const oldMats = texs.map(tx => M(0xffffff, { map: tx, roughness: .88 }));
  const sc = document.createElement("canvas"); sc.width = 4; sc.height = 512; const sg = sc.getContext("2d");
  for (let y = 0; y < 512; y++) { const r = R(0, 1), v = r < .08 ? R(150, 185) : r < .2 ? R(250, 255) : R(208, 240); sg.fillStyle = `rgb(${v | 0},${v | 0},${(v + 4) | 0})`; sg.fillRect(0, y, 4, 1); }
  const stx = new THREE.CanvasTexture(sc); stx.colorSpace = THREE.SRGBColorSpace; stx.wrapS = stx.wrapT = THREE.RepeatWrapping;
  const bareMat = M(0xd6e0ea, { map: stx, metalness: .5, roughness: .38 });
  const sageMat = M(COL.sage, { roughness: .5 });
  SH.frameMat = sageMat;
  wetMat = M(C(COL.sage).lerp(C(COL.sageDark), .18), { roughness: .26, metalness: .04 }); dryMat = sageMat;
  const geoCache = {};
  const bgeo = s => geoCache[s] || (geoCache[s] = oldGeo(s, 1));
  for (const bar of BARS) {
    const d = bar.b.clone().sub(bar.a), L = d.length(); d.normalize();
    const q = new THREE.Quaternion();
    if (bar.kind === "rafter") {
      const sg = bar.a.x > 0 ? 1 : -1, Y = V(sg * (GH.ridge - GH.eave), GH.x1, 0).normalize(), X = new THREE.Vector3().crossVectors(Y, d).normalize();
      basisQ(q, X, Y, d);
    } else q.setFromUnitVectors(V(0, 0, 1), d);
    const cls = VERT.includes(bar.kind) ? "v" : "h";
    const o = { bar, d, L, q, cls, gr: GROW[cls], sand: [], paint: [] };
    const sk = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; scene.add(m); return m; };
    o.old = sk(oldGeo(bar.s, L), oldMats[Math.floor(R(0, 2.999))]);
    o.bare = sk(bgeo(bar.s), bareMat); o.bare.visible = false;
    o.sage = sk(bgeo(bar.s), sageMat); o.sage.visible = false;
    placeSeg(o.old, o, 0, 1, o.gr[0], 0);
    placeSeg(o.bare, o, 0, 1, o.gr[1], EXT[1]);
    placeSeg(o.sage, o, 0, 1, o.gr[2], EXT[2]);
    BL.push(o); BB[bar.id] = o;
  }
  SH.barMesh = Object.fromEntries(BL.map(o => [o.bar.id, o.sage]));
}

// ---------------------------------------------------------------- plan de ponçage : front z qui balaie la serre avec la ponceuse
function planSand() {
  for (const o of BL) {
    const id = o.bar.id, alongZ = Math.abs(o.d.z) > .99;
    let lag = .12;
    if (id === "transom.R") lag = 0; else if (id === "sill.R") lag = .06; else if (id === "eave.R") lag = .1;
    else if (id.startsWith("purlin")) lag = .16; else if (id === "ridge") lag = .2;
    else if (o.bar.a.x < -1 && o.bar.b.x < -1) lag = .24;
    if (alongZ) { const L0 = lag; o.sand.push({ t0: SAND0 + L0, u0: 1, f: t => uZ(o, ZS(t - L0)) }); continue; }
    const z = (o.bar.a.z + o.bar.b.z) / 2, tp = passT(z) + lag;
    const k = o.bar.kind;
    if (k === "post" || k === "mullion" && Math.abs(o.d.y) > .99 && Math.abs(o.bar.a.x) > 1) {
      o.sand.push(linPass(.5, 0, tp, tp + .3, eOut), linPass(.5, 1, tp, tp + .3, eOut));
    } else if (k === "doorpost") {
      const uj = uY(o, 1.15); o.sand.push(linPass(uj, 0, tp, tp + .32, eOut), linPass(uj, 1, tp, tp + .4, eOut));
    } else o.sand.push(linPass(0, 1, tp, tp + .32, eInOut));
  }
}

// ---------------------------------------------------------------- plan de peinture : passes du pinceau (héros) + lots
const HERO = [
  { id: "doorpost.R", k: o => [[15.62, 0], [15.67, uY(o, .4)], [16.1, uY(o, 1.9)]] },
  { id: "transom.FR", k: o => [[16.18, 0], [16.42, .53], [16.5, 1]] },
  { id: "transom.R", k: o => [[16.8, 1], [16.9, uZ(o, 1.05)], [17.42, uZ(o, -.6)], [17.52, 0]] },
  { id: "mullion.R-0.4", k: o => [[17.6, 0], [18.0, 1]] },
  { id: "eave.R", k: o => [[18.08, 0], [18.16, uZ(o, -.6)], [18.62, uZ(o, 1.05)], [18.7, 1]] },
  { id: "mullion.R0.4", k: o => [[18.76, 1], [19.12, 0]] },
  { id: "rafter.R0.4", k: o => [[19.3, 0], [19.72, 1]] },
  { id: "purlin.R", k: o => [[19.8, uZ(o, .9)], [20.25, uZ(o, -1.0)], [20.32, 0]] },
  { id: "rafter.R-0.4", k: o => [[20.46, 0], [20.84, 1]] },
  { id: "ridge", k: o => [[20.9, uZ(o, .6)], [21.12, uZ(o, -1.6)], [21.17, 0]] },
];
// [id, t0, durée, u0, u1]
const LOT = [
  ["post.LF", 15.7, .3], ["post.RF", 15.8, .3],
  ["doorpost.L", 17.36, .3], ["eave.F", 17.4, .32], ["sill.FR", 17.44, .3], ["rafter.R2", 17.48, .3], ["doorpost.R", 17.5, .22, -1, 1],
  ["transom.FL", 17.54, .28], ["rafter.L2", 17.58, .3], ["sill.FL", 17.62, .28],
  ["mullion.R1.2", 17.7, .3], ["rafter.R1.2", 17.78, .3], ["rafter.R-1.2", 17.86, .3], ["rafter.R-2", 17.94, .3], ["mullion.R-1.2", 18.02, .3],
  ["post.RB", 18.1, .3], ["purlin.R", 18.18, .3, -2, 1], ["ridge", 18.26, .3, -3, 1], ["sill.R", 19.66, .28, 1, 0],
];
const HIDDEN = ["sill.L", "transom.L", "eave.L", "post.LB", "mullion.L1.2", "mullion.L0.4", "mullion.L-0.4", "mullion.L-1.2", "rafter.L1.2",
  "rafter.L0.4", "rafter.L-0.4", "rafter.L-1.2", "rafter.L-2", "purlin.L", "sill.B", "transom.B", "eave.B", "mullion.B-0.4", "mullion.B0.4"];
const strokes = [];   // passes du pinceau : { o, pass, t0, t1, n, dir }
function planPaint() {
  for (const h of HERO) {
    const o = BB[h.id]; if (!o) continue;
    const keys = h.k(o), pass = keyPass(keys), t0 = keys[0][0], t1 = keys[keys.length - 1][0];
    const tm = (t0 + t1) / 2, um = clamp(pass.f(tm));
    const dir = o.d.clone().multiplyScalar(Math.sign(keys[keys.length - 1][1] - keys[0][1]));
    o.paint.push(pass); if (o.wet0 == null) o.wet0 = t0;
    strokes.push({ o, pass, t0, t1, n: faceN(o, um, tm), dir });
    ev(t0, "pinceau", { d: +(t1 - t0).toFixed(2) });
  }
  for (const [id, t0, d, u0 = 0, u1 = 1] of LOT) {
    const o = BB[id]; if (!o) continue;
    let a = u0, b = u1;
    if (u0 === -1) a = uY(o, 1.9); if (u0 === -2) a = uZ(o, .9); if (u0 === -3) a = uZ(o, .6);
    o.paint.push(linPass(a, b, t0, t0 + d, eInOut));
  }
  HIDDEN.forEach((id, i) => { const o = BB[id]; if (o) { const t0 = 15.6 + i * (20.6 - 15.6) / HIDDEN.length; o.paint.push(linPass(0, 1, t0, t0 + .4, eInOut)); } });
  for (const o of BL) if (!o.paint.length) o.paint.push(linPass(0, 1, 20.8, 21.1));   // filet de sécurité
}

function updBars(t) {
  for (const o of BL) {
    const sc = t >= SAND0 ? cover(o.sand, t) : null, pc = t >= PAINT0 ? cover(o.paint, t) : null;
    const sandFull = sc && sc[0] <= 1e-4 && sc[1] >= 1 - 1e-4, paintFull = pc && pc[0] <= 1e-4 && pc[1] >= 1 - 1e-4;
    o.old.visible = !sandFull;
    o.bare.visible = !!sc && !paintFull;
    if (o.bare.visible) placeSeg(o.bare, o, sc[0], sc[1], o.gr[1], EXT[1]);
    o.sage.visible = !!pc;
    o.sage.material = o.wet0 != null && t >= o.wet0 && t < WET1 ? wetMat : dryMat;
    if (pc) placeSeg(o.sage, o, pc[0], pc[1], o.gr[2], EXT[2]);
    else placeSeg(o.sage, o, 0, 1, o.gr[2], EXT[2]);
  }
}

// ---------------------------------------------------------------- écailles de peinture en relief (sautent au ponçage)
const FLK_N = 170, flk = [];
let flkIM, flkDirty = true;
function firstCover(o, u) {
  for (let t = SAND0; t <= 14.8; t += .01) { const c = cover(o.sand, t); if (c && u >= c[0] && u <= c[1]) return t; }
  return 14.8;
}
function buildFlakes() {
  flkIM = instanced(new THREE.BoxGeometry(1, .12, .8), M(0xffffff, { roughness: .8, side: THREE.DoubleSide }), FLK_N);
  flkIM.receiveShadow = true;
  const cols = [C(0xd6d0bf), C(0xcfc8b4), C(0xe0dbcc), C(0xbdb59f)];
  const w = BL.map(o => o.L * (o.bar.a.x > 1 || o.bar.b.x > 1 || o.bar.a.z > 1.9 ? 2 : 1));
  const tot = w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < FLK_N; i++) {
    let r = R(0, tot), j = 0; while (r > w[j]) { r -= w[j]; j++; }
    const o = BL[Math.min(j, BL.length - 1)], u = R(.06, .94);
    const ax = [V(1, 0, 0), V(-1, 0, 0), V(0, 1, 0), V(0, -1, 0)][Math.floor(R(0, 3.999))].applyQuaternion(o.q);
    const sz = R(.03, .06), half = o.bar.s / 2 * (1 + o.gr[0]);
    const p = barPt(new THREE.Vector3(), o, u, ax, half + .002);
    // plaquette posée sur la face, soulevée sur une charnière
    const side = new THREE.Vector3().crossVectors(ax, o.d).normalize();
    const lift = R(.35, .9), hinge = R() < .5 ? o.d.clone() : side.clone();
    const qa = basisQ(new THREE.Quaternion(), side, ax, o.d);
    const qb = new THREE.Quaternion().setFromAxisAngle(hinge, lift).multiply(qa);
    p.addScaledVector(ax, sz * .25 * Math.sin(lift));
    const tPop = firstCover(o, u);
    const vel = ax.clone().multiplyScalar(R(.8, 1.6)).add(V(R(-.4, .4), R(.6, 1.4), R(-.4, .4)));
    flk.push({ p, q: qb, sz, tPop, vel, spin: V(R(-1, 1), R(-1, 1), R(-1, 1)).normalize(), w: R(10, 22) });
    flkIM.setColorAt(i, cols[i % cols.length]);
  }
}
function updFlakes(t) {
  if (t < SAND0 - .05) {
    if (flkDirty) { flk.forEach((f, i) => { _s.setScalar(f.sz); _m4.compose(f.p, f.q, _s); flkIM.setMatrixAt(i, _m4); }); flkIM.instanceMatrix.needsUpdate = true; flkDirty = false; }
    flkIM.count = FLK_N; return;
  }
  if (t > 15.4) { flkIM.count = 0; flkDirty = true; return; }
  flkDirty = true; flkIM.count = FLK_N;
  flk.forEach((f, i) => {
    const a = t - f.tPop;
    if (a < 0) { _s.setScalar(f.sz); _m4.compose(f.p, f.q, _s); flkIM.setMatrixAt(i, _m4); return; }
    if (a > .75) { flkIM.setMatrixAt(i, ZM); return; }
    _v.copy(f.p).addScaledVector(f.vel, a); _v.y -= .5 * GRAV * a * a;
    _q.setFromAxisAngle(f.spin, f.w * a).multiply(f.q);
    _s.setScalar(f.sz * (1 - sm(.5, .75, a))); _m4.compose(_v, _q, _s); flkIM.setMatrixAt(i, _m4);
  });
  flkIM.instanceMatrix.needsUpdate = true;
}

// ---------------------------------------------------------------- ponceuse orbitale
let sander, sPad;
const SS = 1.25;
function buildSander() {
  sander = new THREE.Group(); scene.add(sander);
  sPad = new THREE.Group(); sander.add(sPad);
  const blue = M(COL.tool, { roughness: .45 }), dark = M(0x2e3033, { roughness: .6 }), rub = M(COL.rubber, { roughness: .9 });
  cyl(.088, .088, .007, 16, M(0xd9c39a, { roughness: 1 }), 0, .0035, 0, sPad);
  cyl(.086, .082, .026, 16, rub, 0, .02, 0, sPad);
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; cyl(.009, .009, .008, 6, M(0x1a1a1a), Math.cos(a) * .05, .0025, Math.sin(a) * .05, sPad); }
  cyl(.074, .066, .06, 14, blue, 0, .062, 0, sander);
  const dome = mk(new THREE.SphereGeometry(.066, 12, 6, 0, TAU, 0, Math.PI / 2), blue, 0, .092, 0, sander); dome.scale.y = .75;
  cyl(.03, .034, .05, 10, dark, 0, .15, 0, sander);
  const grip = mk(new THREE.SphereGeometry(.036, 10, 6), dark, 0, .176, 0, sander); grip.scale.y = .55;
  box(.03, .016, .022, M(0xf2c230, { roughness: .5 }), 0, .1, .055, sander);
  const port = cyl(.02, .024, .09, 8, dark, 0, .06, -.1, sander); port.rotation.x = Math.PI / 2;
  const bag = mk(new THREE.BoxGeometry(.075, .07, .12), M(0x7d8378, { roughness: 1 }), 0, .07, -.19, sander); bag.rotation.x = -.15;
  sander.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
  sander.scale.setScalar(SS);
}
const _sn = V(0, 1, 0), _sz = V(0, 0, -1), _sx = V(-1, 0, 0);
function sanderAt(t, out) { const o = BB["transom.R"]; const half = o.bar.s / 2 * (1 + o.gr[1]); return out.set(GH.x1, GH.mid + half + .002, ZS(t)); }
function updSander(t) {
  if (t < SAND0 || t > SAND1 + .3) { sander.visible = false; return; }
  sander.visible = true;
  const tt = Math.min(t, SAND1 - .02);
  sanderAt(tt, sander.position);
  const w = TAU * 9;
  sander.position.x += .004 * Math.sin(w * t); sander.position.z += .004 * Math.cos(w * t);
  basisQ(sander.quaternion, _sx, _sn, _sz);
  sPad.rotation.y = t * 7;
  const ko = eIn(lin(SAND1 - .02, SAND1 + .3, t));   // s'envole vers le haut et l'arrière
  sander.position.x += .5 * ko; sander.position.y += 1.6 * ko; sander.position.z -= .6 * ko;
  const ki = 1 - eOut(lin(SAND0, SAND0 + .12, t)); sander.position.y += .4 * ki;
}

// ---------------------------------------------------------------- poussière de ponçage + éclats de rouille
const DU_N = 130, CH_N = 160, dust = [], chips = [];
let dustIM, chipIM;
function buildDust() {
  dustIM = instanced(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: softTex(), color: 0xc9ab8e, transparent: true, opacity: .62, depthWrite: false }), DU_N);
  dustIM.renderOrder = 2;
  const pt = new THREE.Vector3();
  for (let i = 0; i < DU_N; i++) {
    const t0 = SAND0 + .08 + (SAND1 - SAND0 - .15) * (i + hr(i, 1)) / DU_N;
    let p;
    if (i % 3 === 2) {   // fronts du lot (lisse basse et sablière)
      const low = i % 2 === 0; p = V(GH.x1 + .05, low ? GH.base : GH.eave, ZS(t0 - (low ? .06 : .1)));
      dust.push({ t0, p, dr: V(R(.1, .25), R(.05, .2), R(-.05, .15)), s: R(.05, .1) }); continue;
    } else { sanderAt(t0, pt); p = pt.clone().add(V(R(-.08, .06), R(-.03, .02), R(.1, .16))); }
    dust.push({ t0, p, dr: V(R(.02, .18), R(.12, .38), R(.18, .5)), s: R(.12, .26) });
  }
  chipIM = instanced(new THREE.BoxGeometry(1, .3, .8), M(0xffffff, { roughness: .9 }), CH_N);
  const cols = [C(0x7a4a2e), C(0x5a3320), C(0xd6d0bf), C(0xa0602f), C(0xcfc8b4)];
  for (let i = 0; i < CH_N; i++) {
    const t0 = SAND0 + .05 + (SAND1 - SAND0 - .1) * (i + hr(i, 7)) / CH_N;
    sanderAt(t0, pt); const a = R(0, TAU);
    const p = pt.clone().add(V(Math.sin(a) * .11, .01, Math.cos(a) * .11));
    const v = V(R(.4, 1.3), R(-.2, 1.2), R(-.9, .9));
    const yg = .42;   // retombe sur la couvertine / au sol
    const tl = (v.y + Math.sqrt(v.y * v.y + 2 * GRAV * Math.max(.01, p.y - (p.x + v.x * .4 > 1.52 ? 0 : yg)))) / GRAV;
    chips.push({ t0, p, v, tl, yg: p.x + v.x * tl > 1.52 ? 0.005 : yg, s: R(.008, .018), spin: V(R(-1, 1), R(-1, 1), R(-1, 1)).normalize(), w: R(12, 30) });
    chipIM.setColorAt(i, cols[i % cols.length]);
  }
}
function updDust(t) {
  if (t < SAND0 || t > SAND1 + 1.2) { dustIM.count = 0; chipIM.count = 0; return; }
  let n = 0; const cq = camQuat(t);
  for (const d of dust) {
    const a = t - d.t0; if (a < 0 || a > .9) continue;
    const k = a / .9;
    _v.copy(d.p).addScaledVector(d.dr, eOut(k)); _v.y += .1 * a;
    _s.setScalar(Math.max(.001, d.s * (.35 + .9 * eOut(k)) * (1 - sm(.55, 1, k)))); _m4.compose(_v, cq, _s); dustIM.setMatrixAt(n++, _m4);
  }
  dustIM.count = n; dustIM.instanceMatrix.needsUpdate = true;
  n = 0;
  for (const c of chips) {
    const a = t - c.t0; if (a < 0 || a > c.tl + .4) continue;
    const ta = Math.min(a, c.tl);
    _v.copy(c.p).addScaledVector(c.v, ta); _v.y -= .5 * GRAV * ta * ta; if (a >= c.tl) _v.y = c.yg;
    _q.setFromAxisAngle(c.spin, c.w * ta);
    _s.setScalar(c.s * (1 - sm(c.tl + .15, c.tl + .4, a))); _m4.compose(_v, _q, _s); chipIM.setMatrixAt(n++, _m4);
  }
  chipIM.count = n; chipIM.instanceMatrix.needsUpdate = true;
}

// ---------------------------------------------------------------- mousse verte sur les briques + brosse à l'eau
const MOSS = [];
let mossIM, mossDirty = true, scrub, foamIM, dropIM;
const FOAM = [], DROPS = [];
const zAdv = curve([[SCR0, -1.0], [14.5, -.05], [15.0, .62], [SCR1, 1.05]]);
function scrubAt(t, out) {
  const a = t - SCR0;
  return out.set(GH.x1 + .085 + .004, .21 + .1 * Math.sin(TAU * 1.15 * a + .4), zAdv(t) + .085 * Math.sin(TAU * 3.1 * a));
}
function buildMoss() {
  mossIM = instanced(new THREE.IcosahedronGeometry(1, 0), M(0xffffff, { roughness: 1 }), 150);
  mossIM.receiveShadow = true;
  const cols = [0x5d6b3a, 0x46512b, 0x7d8b47, 0x6b7a3a, 0x52602f].map(C);
  const OUT = .085 + .002;
  const faces = [   // [nombre, générateur de point -> {p, n}]
    [40, () => ({ p: V(GH.x1 + OUT, 0, R(-1.05, 1.15)), n: V(1, 0, 0) })],
    [12, () => ({ p: V(GH.x1 + OUT, 0, R() < .5 ? R(-2.05, -1.05) : R(1.15, 2.05)), n: V(1, 0, 0) })],
    [12, () => ({ p: V(R(.45, 1.5), 0, GH.z1 + OUT), n: V(0, 0, 1) })],
    [12, () => ({ p: V(R(-1.5, -.45), 0, GH.z1 + OUT), n: V(0, 0, 1) })],
    [14, () => ({ p: V(-GH.x1 - OUT, 0, R(-2.05, 2.05)), n: V(-1, 0, 0) })],
    [12, () => ({ p: V(R(-1.5, 1.5), 0, GH.z0 - OUT), n: V(0, 0, -1) })],
  ];
  const pt = new THREE.Vector3();
  for (const [cnt, gen] of faces) for (let i = 0; i < cnt; i++) {
    const { p, n } = gen();
    const onCap = R() < .22;
    let q, sc;
    if (onCap) { p.addScaledVector(n, -.085 - .002 + R(-.06, .06)); p.y = .405; q = new THREE.Quaternion().setFromAxisAngle(UP, R(0, TAU)); sc = V(R(.03, .07), .012, R(.025, .05)); }
    else {
      p.y = .02 + Math.pow(R(0, 1), 1.6) * .34;
      q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), n).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), R(-.4, .4)));
      sc = V(R(.03, .085), R(.018, .045), .012);
    }
    // temps de nettoyage : passage de la brosse (muret droit visible) ou lot
    let tc = n.x > .5 ? 15.37 : R(14.35, 15.25);
    if (n.x > .5 && p.z > -1.12 && p.z < 1.2) {
      tc = SCR1;
      for (let t = SCR0; t <= SCR1; t += .004) { scrubAt(t, pt); if (Math.abs(pt.z - p.z) < .12 && Math.abs(pt.y - p.y) < .075 + (onCap ? .1 : 0)) { tc = t; break; } }
    }
    MOSS.push({ p, q, sc, tc });
    mossIM.setColorAt(MOSS.length - 1, cols[Math.floor(R(0, cols.length - .001))]);
  }
  // brosse à récurer
  scrub = new THREE.Group(); scene.add(scrub);
  const bri = M(0xf0dc8a, { roughness: 1 });
  for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) box(.016, .036, .016, bri, -.088 + i * .022, .018, -.024 + j * .024, scrub);
  box(.21, .036, .085, M(COL.wood, { roughness: .7 }), 0, .054, 0, scrub);
  const hd = box(.15, .03, .03, M(COL.wood, { roughness: .6 }), 0, .1, 0, scrub);
  box(.03, .045, .03, M(COL.wood, { roughness: .6 }), -.06, .08, 0, scrub); box(.03, .045, .03, M(COL.wood, { roughness: .6 }), .06, .08, 0, scrub);
  hd.castShadow = true;
  scrub.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
  scrub.scale.setScalar(1.2);
  // mousse de savon et gouttes
  foamIM = instanced(new THREE.IcosahedronGeometry(1, 0), M(0xffffff, { roughness: .55 }), 60);
  for (let i = 0; i < 60; i++) {
    const t0 = SCR0 + .08 + (SCR1 - SCR0 - .1) * (i + hr(i, 31)) / 60;
    scrubAt(t0, pt);
    FOAM.push({ t0, p: V(GH.x1 + .087, clamp(pt.y + R(-.06, .06), .03, .39), pt.z + R(-.09, .09)), s: R(.018, .036), life: R(.55, .95) });
  }
  dropIM = instanced(new THREE.SphereGeometry(1, 6, 4), M(0xcfe8f2, { roughness: .2, metalness: .1 }), 16);
  for (let i = 0; i < 16; i++) {
    const t0 = SCR0 + .15 + (SCR1 - SCR0 - .3) * (i + hr(i, 41)) / 16;
    scrubAt(t0, pt);
    DROPS.push({ t0, p: V(GH.x1 + .1 + R(0, .03), pt.y - .02, pt.z + R(-.08, .08)), s: R(.008, .013) });
  }
}
function updMoss(t) {
  if (t < SCR0) {
    if (mossDirty) { MOSS.forEach((m, i) => { _m4.compose(m.p, m.q, m.sc); mossIM.setMatrixAt(i, _m4); }); mossIM.instanceMatrix.needsUpdate = true; mossDirty = false; }
    mossIM.count = MOSS.length;
  } else if (t > SCR1 + .3) { mossIM.count = 0; mossDirty = true; }
  else {
    mossDirty = true; mossIM.count = MOSS.length;
    MOSS.forEach((m, i) => {
      const k = 1 - eIn(lin(m.tc, m.tc + .12, t));
      if (k <= 0) { mossIM.setMatrixAt(i, ZM); return; }
      _s.copy(m.sc).multiplyScalar(k); _m4.compose(m.p, m.q, _s); mossIM.setMatrixAt(i, _m4);
    });
    mossIM.instanceMatrix.needsUpdate = true;
  }
  // couleur des briques : crasse → teinte propre (blanc = couleurs d'origine)
  if (SH.brickMat) SH.brickMat.color.set(COL.brickDirty).lerp(_wh, sm(SCR0 + .05, SCR1, t));
  // brosse
  if (t < SCR0 - .15 || t > SCR1 + .25) scrub.visible = false;
  else {
    scrub.visible = true;
    scrubAt(clamp(t, SCR0, SCR1), scrub.position);
    const ki = 1 - eOut(lin(SCR0 - .15, SCR0, t)), ko = eIn(lin(SCR1, SCR1 + .25, t));
    scrub.position.x += .5 * ki + .6 * ko; scrub.position.y += .3 * ki + .8 * ko;
    basisQ(scrub.quaternion, _scX, _scY, _scZ);
    scrub.rotateZ(.12 * Math.sin(TAU * 3.1 * (t - SCR0)));
  }
  // mousse de savon
  if (t < SCR0 || t > SCR1 + 1.2) { foamIM.count = 0; dropIM.count = 0; return; }
  let n = 0;
  for (const f of FOAM) {
    const a = t - f.t0; if (a < 0 || a > f.life + .25) continue;
    const k = backOut(clamp(a / .12)) * (1 - sm(f.life, f.life + .25, a));
    _s.set(f.s, f.s * .8, f.s * .55).multiplyScalar(Math.max(.001, k)); _q.setFromAxisAngle(UP, hr(n, 3) * 6);
    _m4.compose(f.p, _q, _s); foamIM.setMatrixAt(n++, _m4);
  }
  foamIM.count = n; foamIM.instanceMatrix.needsUpdate = true;
  n = 0;
  for (const d of DROPS) {
    const a = t - d.t0; const tl = Math.sqrt(2 * Math.max(.01, d.p.y) / GRAV); if (a < 0 || a > tl + .12) continue;
    _v.copy(d.p); _v.y = Math.max(.004, d.p.y - .5 * GRAV * a * a);
    const sq = a > tl ? 1 - (a - tl) / .12 : 1;
    _s.set(d.s * (a > tl ? 1.8 : 1), d.s * (a > tl ? .3 * sq : 1.3), d.s * (a > tl ? 1.8 : 1)); _q.identity();
    _m4.compose(_v, _q, _s); dropIM.setMatrixAt(n++, _m4);
  }
  dropIM.count = n; dropIM.instanceMatrix.needsUpdate = true;
}
const _wh = C(0xffffff), _scY = V(1, 0, 0), _scX = V(0, 0, -1), _scZ = V(0, -1, 0);

// ---------------------------------------------------------------- pot de peinture et pinceau
let pot, lid, lidPiv, brush;
const BS = 1.75;
const POTK = [[15.4, V(.78, .8, 2.38)], [16.74, V(.78, .8, 2.38)], [16.98, V(2.0, .72, 1.0)], [18.86, V(2.0, .72, 1.0)], [19.1, V(2.0, 2.05, .6)], [21.18, V(2.0, 2.05, .6)], [21.4, V(1.9, 2.45, 1.0)]];
function potAt(t, out) {
  let i = 0; while (i < POTK.length - 2 && t > POTK[i + 1][0]) i++;
  const [t0, a] = POTK[i], [t1, b] = POTK[i + 1], k = sm(t0, t1, t);
  out.copy(a).lerp(b, k); out.y += .25 * Math.sin(Math.PI * k) * (b.distanceTo(a) > .05 ? 1 : 0) + .012 * Math.sin(t * 2.3);
  const ka = eIn(lin(AWAY, 22.0, t)); out.y += 2.2 * ka; out.x += .6 * ka;
  return out;
}
function buildPot() {
  pot = new THREE.Group(); scene.add(pot);
  const tin = M(0xc3c7cb, { metalness: .45, roughness: .45 });
  cyl(.11, .11, .16, 16, tin, 0, .08, 0, pot);
  cyl(.1125, .1125, .075, 16, M(COL.sage, { roughness: .5 }), 0, .075, 0, pot);
  box(.07, .04, .012, M(0xf3efe6), 0, .078, .108, pot);
  cyl(.114, .114, .012, 16, tin, 0, .158, 0, pot);
  cyl(.1, .1, .004, 16, M(COL.sage, { roughness: .35 }), 0, .15, 0, pot);
  const handle = mk(new THREE.TorusGeometry(.115, .004, 4, 14, Math.PI), M(0x8a8e92, { metalness: .5, roughness: .4 }), 0, .1, 0, pot);
  handle.rotation.y = Math.PI / 2;
  lidPiv = new THREE.Group(); lidPiv.position.set(0, .164, -.112); pot.add(lidPiv);
  lid = new THREE.Group(); lid.position.set(0, 0, .112); lidPiv.add(lid);
  cyl(.116, .116, .012, 16, tin, 0, .006, 0, lid);
  cyl(.06, .06, .003, 10, M(COL.sage), 0, .0135, .03, lid);
  pot.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
  // pinceau (pointe des poils à l'origine, manche vers +y)
  brush = new THREE.Group(); scene.add(brush);
  box(.072, .024, .021, M(COL.sage, { roughness: .35 }), 0, .012, 0, brush);
  box(.07, .042, .018, M(0x3b2d22, { roughness: .9 }), 0, .045, 0, brush);
  box(.076, .03, .026, M(0xb9bdc1, { metalness: .5, roughness: .35 }), 0, .08, 0, brush);
  cyl(.012, .014, .2, 8, M(COL.handle, { roughness: .55 }), 0, .195, 0, brush);
  mk(new THREE.SphereGeometry(.015, 8, 5), M(COL.handle, { roughness: .55 }), 0, .295, 0, brush);
  brush.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
  brush.scale.setScalar(BS);
}
// pose du pinceau : position de la pointe + quaternion
function strokePose(st, t, P, Q) {
  const o = st.o, u = clamp(st.pass.f(clamp(t, st.t0, st.t1))), half = o.bar.s / 2 * (1 + o.gr[2]);
  barPt(P, o, u, st.n, half + .004);
  _bx.crossVectors(st.n, st.dir).normalize();
  _by.copy(st.n).addScaledVector(st.dir, .6).normalize();
  _bz.crossVectors(_bx, _by).normalize(); _by.crossVectors(_bz, _bx);
  basisQ(Q, _bx, _by, _bz);
}
const _pp = new THREE.Vector3(), _pq = new THREE.Quaternion(), _ap = new THREE.Vector3(), _aq = new THREE.Quaternion();
const _bp = new THREE.Vector3(), _bq = new THREE.Quaternion();
const QV = new THREE.Quaternion();   // pinceau vertical, manche en haut
function dipPose(t, P, Q) { potAt(t, P); P.y += .15; Q.copy(QV); }
// chronologie : segments de pose
const SEG = [];
function planBrush() {
  const items = [];
  strokes.forEach(s => items.push({ t0: s.t0, t1: s.t1, kind: "stroke", s }));
  DIPS.forEach(d => items.push({ t0: d - .05, t1: d + .05, kind: "dip", d }));
  items.sort((a, b) => a.t0 - b.t0);
  const poseAt = (it, t, P, Q) => {
    if (it.kind === "stroke") strokePose(it.s, t, P, Q);
    else { dipPose(t, P, Q); P.y -= .06 * Math.sin(Math.PI * clamp((t - it.t0) / (it.t1 - it.t0))); }
  };
  // entrée : du ciel vers le premier trempage
  SEG.push({ t0: PAINT0 - .02, t1: items[0].t0, fly: true, a: (t, P, Q) => { potAt(t, P); P.y += 1.4; P.z += .4; Q.copy(QV); }, b: (t, P, Q) => poseAt(items[0], items[0].t0, P, Q) });
  items.forEach((it, i) => {
    SEG.push({ t0: it.t0, t1: it.t1, p: (t, P, Q) => poseAt(it, t, P, Q) });
    const nx = items[i + 1];
    if (nx) SEG.push({ t0: it.t1, t1: nx.t0, fly: true, a: (t, P, Q) => poseAt(it, it.t1, P, Q), b: (t, P, Q) => poseAt(nx, nx.t0, P, Q) });
  });
  const last = items[items.length - 1];
  // fin : vers le pot, couvercle, 3 coups de manche, envol
  const QD = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI);
  const tapPose = (t, P, Q) => { potAt(t, P); P.y += (.17 + .3 * BS + .02) * 1.55; P.x += .03; Q.copy(QD); };
  SEG.push({ t0: last.t1, t1: 21.4, fly: true, a: (t, P, Q) => poseAt(last, last.t1, P, Q), b: (t, P, Q) => { tapPose(21.4, P, Q); P.y += .12; } });
  SEG.push({ t0: 21.4, t1: 22.05, p: (t, P, Q) => {
    tapPose(t, P, Q);
    let up = .12 * (1 - sm(21.4, 21.47, t));
    for (const tt of [21.5, 21.62, 21.74]) { const a = t - tt; if (a > -.06 && a < .06) up = Math.min(up, .06 * Math.abs(a) / .06); else if (a >= -.12 && a <= -.06) up = Math.min(up, .06); }
    if (t > 21.74) up = .06 * sm(21.76, 21.82, t);
    P.y += up;
    const ka = eIn(lin(AWAY, 22.0, t)); P.y += 2.4 * ka; P.x += .9 * ka;
  } });
}
function updPaintTools(t) {
  if (t < PAINT0 || t >= 22.0) { pot.visible = brush.visible = false; return; }
  pot.visible = brush.visible = true;
  potAt(t, pot.position); pot.rotation.set(0, -.5, 0);
  const big = 1 + .55 * sm(21.18, 21.4, t); pot.scale.setScalar(big); brush.scale.setScalar(BS * big);
  // couvercle : saute à 15.4, reste ouvert, se referme à 21.42
  const kO = backOut(clamp((t - PAINT0) / .16)), kC = eIn(lin(21.4, 21.48, t));
  const open = clamp(kO) * (1 - kC);
  lidPiv.rotation.x = -1.95 * open; lidPiv.position.y = .164 + .05 * Math.sin(Math.PI * clamp((t - PAINT0) / .16)) * (t < PAINT0 + .16 ? 1 : 0);
  // tassement des 3 coups
  let dip = 0; for (const tt of [21.5, 21.62, 21.74]) { const a = t - tt; if (a >= 0 && a < .08) dip = Math.max(dip, .006 * (1 - a / .08)); }
  lid.position.y = -dip;
  // pinceau
  const s = SEG.find(s => t >= s.t0 && t < s.t1) || SEG[SEG.length - 1];
  if (s.fly) {
    const k = eInOut(clamp((t - s.t0) / Math.max(1e-3, s.t1 - s.t0)));
    s.a(s.t0, _ap, _aq); s.b(s.t1, _bp, _bq);
    _pp.copy(_ap).lerp(_bp, k); _pp.y += Math.min(.35, .2 + .1 * _ap.distanceTo(_bp)) * Math.sin(Math.PI * k);
    _pq.copy(_aq).slerp(_bq, k);
  } else s.p(t, _pp, _pq);
  brush.position.copy(_pp); brush.quaternion.copy(_pq);
  if (!s.fly && t > PAINT0 + .1) { brush.position.x += .002 * Math.sin(t * 61); brush.position.y += .002 * Math.sin(t * 53); }
}

// ---------------------------------------------------------------- sons
function buildSounds() {
  ev(11.0, "ponceuse", { d: .98 }); ev(11.98, "ponceuse", { d: 1.0, v: .95 }); ev(12.98, "ponceuse", { d: 1.02 });
  ev(11.45, "poussiere", { v: .5 }); ev(12.45, "poussiere", { v: .55 }); ev(13.4, "poussiere", { v: .5 });
  ev(SCR0, "brosse_eau", { d: +(SCR1 - SCR0).toFixed(2) });
  for (const i of [3, 8, 13]) { const d = DROPS[i]; if (d) ev(d.t0 + Math.sqrt(2 * Math.max(.01, d.p.y) / GRAV), "goutte", { v: .45 }); }
  ev(PAINT0, "pot_ouvre");
  for (const d of DIPS) ev(d, "trempe", { v: .85 });
  ev(LID, "pot_ferme", { n: 3 });
}

// =================================================================================================================
export function build() {
  setSeed(2204);
  buildBars();
  planSand();
  planPaint();
  buildFlakes();
  buildSander();
  buildDust();
  buildMoss();
  buildPot();
  planBrush();
  buildSounds();
}

export function update(t) {
  updBars(t);
  updFlakes(t);
  updSander(t);
  updDust(t);
  updMoss(t);
  updPaintTools(t);
}
