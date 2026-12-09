// ===========================================================================================================
// Module m3_vitres — épisode 4 « UNE SERRE ABANDONNÉE → JARDIN D'HIVER », fenêtre 22 → 35 s (plans S7, S8, S9).
//
//   22.00→24.04  pignon avant F : 7 vitres une à une (bas, haut, puis les 3 du pignon) ; vol en arc, clip, tintement
//   24.24→26.04  flanc droit R : 10 vitres de l'avant vers l'arrière (.2 s)
//   26.20→27.69  pan de toit droit RR : 10 vitres de l'avant vers l'arrière (.165 s)
//   23.72 / 25.72 / 27.92  faces cachées B, L, RL en 3 rafales (vitre_lot)
//                À la pose, chaque vitre porte un voile de poussière blanc laiteux (opacité ~.45) ; au clip, elle s'enfonce
//                d'un cheveu, le voile s'éclaire et un reflet en biais balaie la vitre (faces filmées).
//   28.46→29.44  pistolet à mastic : cordon blanc le long du poteau d'angle avant droit (côté F), puis de la traverse FR
//   29.66→30.30  pulvérisateur : 5 pschits (F.2.1, F.2.0, colonnes R.4, R.3, R.2) → plaques de mousse bulleuse
//   30.42→33.18  HÉROS 2 raclette : 2 passes horizontales en S (F.2.1 puis F.2.0, plan S8B), puis 3 longues passes
//                verticales de haut en bas sur les colonnes R.4, R.3, R.2 (elles suivent le travelling S8 vers l'arrière).
//                Mousse et voile coupés net derrière la lame (plans de coupe monde), reflets, gouttes qui coulent avec
//                leur traînée, éclat en étoile au bout de chaque passe ; le dernier (33.21) est le plus gros.
//   33.40→33.60  toutes les autres vitres deviennent claires d'un coup (vague de l'avant vers l'arrière, reflet qui balaie)
//   33.78→34.54  5 segments de crête en fonte ajourée vert sauge tombent sur le faîtage (avant → arrière)
//   34.62/34.78  2 épis à boule se plantent aux deux bouts
//
// Registre déposé au build : SH.paneMat (verre neuf, état final ; émissif 0xffc27a à 0, piloté par m5 la nuit),
// SH.newPanes ({ id: mesh }, pose finale dès 28.2), SH.crest (groupe à l'origine ; pose finale après 34.8).
// update(t) est une fonction pure de t ; hasard : R() au build (après setSeed) ou hr().
// ===========================================================================================================
import { THREE, scene, M, ev, instanced, dummy, clamp, lerp, sm, lin, eOut, eIn, eInOut, hr, R, setSeed, V } from "../core.js";
import { SH, COL, PANES, PANE, paneGeo, placeOnPane, glassMat, GH, softTex } from "./layout.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const TAU = Math.PI * 2, UP = V(0, 1, 0), ZAX = V(0, 0, 1), XAX = V(1, 0, 0);
const _v = V(0, 0, 0), _v2 = V(0, 0, 0), _v3 = V(0, 0, 0), _cam = V(0, 0, 0);
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _e = new THREE.Euler(), _m4 = new THREE.Matrix4();
function mesh(geo, mat, parent = scene, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = false; m.receiveShadow = false; parent.add(m); return m; }
function grp(parent = scene) { const g = new THREE.Group(); parent.add(g); return g; }
function canvas(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; }
function texOf(c, rep) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
function basisQ(x, y, z, out) { _m4.makeBasis(x, y, z); return out.setFromRotationMatrix(_m4); }
function frameQ(Z, out) {   // +Z donné, +Y au plus près du haut du monde
  const Y = _v3.copy(UP).addScaledVector(Z, -UP.dot(Z)).normalize(), X = V(0, 0, 0).crossVectors(Y, Z);
  return basisQ(X, Y.clone(), Z.clone(), out);
}
const bump = (t, t0, d) => (t > t0 && t < t0 + d) ? Math.sin(Math.PI * (t - t0) / d) : 0;
function fallY(t, tl, h, dF = .25, bh = .03, bd = .13) {   // tombe de h pendant dF (gravité), touche à tl, petit rebond
  if (t < tl) { const u = clamp(1 - (tl - t) / dF); return h * (1 - u * u); }
  const b = (t - tl) / bd; return b < 1 ? bh * Math.sin(Math.PI * b) : 0;
}
// position de la caméra (sans secousse), même logique que camAt de core.js
function camPos(t, out) {
  const S = SH.SHOTS; if (!S) return out.set(4, 3, 10);
  const s = S.find(s => t >= s.t0 && t < s.t1) || S[S.length - 1];
  if (s.f) return out.copy(s.f(t)[0]);
  return out.copy(s.a[0]).lerp(s.b[0], eInOut(clamp((t - s.t0) / (s.t1 - s.t0))));
}

// ---------------------------------------------------------------- horaires
const FD = .42;                         // durée du vol d'une vitre
const VEIL_A = .58;                     // opacité du voile de poussière (× alpha de la texture ≈ .8)
const PENTA = [1047, 1175, 1319, 1568, 1760, 2093, 2349, 2637, 3136];   // do majeur pentatonique, tiré au hasard
const SPRAYS = [
  { t: 29.66, panes: ["F.2.1"] }, { t: 29.82, panes: ["F.2.0"] },
  { t: 29.98, panes: ["R.4.1", "R.4.0"] }, { t: 30.14, panes: ["R.3.1", "R.3.0"] }, { t: 30.30, panes: ["R.2.1", "R.2.0"] },
];
// passes de raclette : "u" / "-u" = horizontale le long de la vitre ; "col" = verticale de haut en bas sur une colonne (2 vitres)
const PASSES = [
  { panes: ["F.2.1"], dir: "-u", t0: 30.42, t1: 30.68 },
  { panes: ["F.2.0"], dir: "u", t0: 30.76, t1: 31.02 },
  { panes: ["R.4.1", "R.4.0"], dir: "col", t0: 31.12, t1: 31.42 },
  { panes: ["R.3.1", "R.3.0"], dir: "col", t0: 31.66, t1: 32.12 },
  { panes: ["R.2.1", "R.2.0"], dir: "col", t0: 32.58, t1: 33.18 },
];
const RUNS = [   // cordons de mastic : poteau d'angle avant droit (côté F), puis traverse FR (la sablière R est hors champ en S8A/S8B)
  { a: V(1.3445, .45, 2.018), b: V(1.3445, 1.85, 2.018), n: V(0, 0, 1), t0: 28.46, t1: 28.9 },
  { a: V(1.3475, 1.198, 2.016), b: V(.452, 1.198, 2.016), n: V(0, 0, 1), t0: 29.0, t1: 29.44 },
];
const CREST_T = [33.78, 33.97, 34.16, 34.35, 34.54], EPI_T = [34.62, 34.78];

// ---------------------------------------------------------------- textures
function makeVeilTex() {
  const [c, g] = canvas(256, 256);
  g.fillStyle = "rgba(236,236,228,.8)"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 80; i++) {
    const x = R(0, 256), y = R(0, 256), r = R(10, 46), a = R(.06, .2), col = hr(i, 3) < .5 ? "255,255,250" : "172,166,150";
    const s = g.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, `rgba(${col},${a})`); s.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = s; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  for (let i = 0; i < 16; i++) { const x = R(0, 256), y0 = R(0, 140); g.strokeStyle = `rgba(160,155,140,${R(.08, .2)})`; g.lineWidth = R(2, 6); g.beginPath(); g.moveTo(x, y0); g.lineTo(x + R(-5, 5), y0 + R(60, 130)); g.stroke(); }
  for (let i = 0; i < 70; i++) { const x = R(0, 256), y = R(0, 256), r = R(1.5, 4); g.strokeStyle = `rgba(150,145,130,${R(.15, .35)})`; g.lineWidth = 1; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); }
  return texOf(c, true);
}
function makeShineTex() {   // bande claire en biais (+ un filet), bords transparents : balayage de brillance à la pose
  const [c, g] = canvas(128, 128);
  for (const [o, w, a] of [[0, 15, .95], [21, 5, .8]]) {
    const cx = 64 + o / Math.SQRT2, cy = 64 + o / Math.SQRT2;       // décalage perpendiculaire à la bande
    const gr = g.createLinearGradient(cx - w, cy + w, cx + w, cy - w);
    gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(.5, `rgba(255,255,255,${a})`); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.beginPath();
    g.moveTo(cx - 54 - w, cy - 54 + w); g.lineTo(cx - 54 + w, cy - 54 - w); g.lineTo(cx + 54 + w, cy + 54 - w); g.lineTo(cx + 54 - w, cy + 54 + w); g.closePath(); g.fill();
  }
  const t = texOf(c, false); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
function makeFoamTex() {
  const [c, g] = canvas(256, 256);
  g.fillStyle = "#fff";
  for (let i = 0; i < 26; i++) { const x = R(.15, .85) * 256, y = R(.13, .8) * 256, r = R(.1, .22) * 256; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  for (let i = 0; i < 7; i++) {   // coulures vers le bas
    const x = R(.18, .82) * 256, y0 = R(.62, .8) * 256, l = R(.08, .17) * 256, w = R(5, 11);
    g.fillRect(x - w / 2, y0, w, l); g.beginPath(); g.arc(x, y0 + l, w * .75, 0, TAU); g.fill();
  }
  g.globalCompositeOperation = "source-atop";
  g.fillStyle = "rgb(247,250,252)"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 520; i++) {
    const x = R(0, 256), y = R(0, 256), r = R(1.5, 7) * (hr(i, 7) < .08 ? 2.2 : 1);
    g.fillStyle = `rgb(${226 + R(0, 22) | 0},${234 + R(0, 18) | 0},${242 + R(0, 12) | 0})`; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    g.strokeStyle = "rgba(158,182,204,.8)"; g.lineWidth = 1; g.stroke();
    g.fillStyle = "rgba(255,255,255,.95)"; g.beginPath(); g.arc(x - r * .35, y - r * .35, Math.max(.6, r * .3), 0, TAU); g.fill();
  }
  g.globalCompositeOperation = "source-over";
  return texOf(c, false);
}

// ===========================================================================================================
// VITRES NEUVES (verre final SH.paneMat + voile de poussière par vitre)
const PS = {}; let PSA = [];
function buildPasses() {
  PASSES.forEach(P => {
    const p = PANE[P.panes[0]];
    P.n = p.n.clone();
    if (P.dir === "col") { P.O = V(p.c.x, GH.mid, p.c.z); P.d = V(0, -1, 0); P.s0 = -(GH.eave - .045 - GH.mid - .022); P.s1 = GH.mid - GH.base - .035 - .022; }
    else { P.O = p.c.clone(); P.d = p.u.clone().multiplyScalar(P.dir === "u" ? 1 : -1); const h = p.w / 2 - .045 - .018; P.s0 = -h; P.s1 = h; }
    P.b = V(0, 0, 0).crossVectors(P.n, P.d);                                   // axe de la lame (b × n = d)
    P.q = basisQ(P.b.clone(), P.n.clone(), P.d.clone(), new THREE.Quaternion());   // X = lame, Y = normale, Z = sens de passe
    P.plane = new THREE.Plane(P.d.clone(), 0);                                 // garde ce qui est DEVANT la lame
    P.inv = new THREE.Plane(P.d.clone().negate(), 0);                          // garde ce qui est DERRIÈRE la lame
    ev(P.t0, "raclette", { d: +(P.t1 - P.t0).toFixed(2) });
  });
}
function buildPanes() {
  const paneMat = glassMat({ emissive: 0xffc27a, emissiveIntensity: 0 });
  SH.paneMat = paneMat; SH.newPanes = {};
  const veilTex = makeVeilTex(), shineTex = makeShineTex();
  for (const p of PANES) {
    const g = paneGeo(p, .02);
    const m = new THREE.Mesh(g, paneMat); m.renderOrder = 1; m.visible = false; placeOnPane(m, p, 0); scene.add(m);
    const vm = M(0xf2f0e8, { map: veilTex, transparent: true, opacity: VEIL_A, depthWrite: false, side: THREE.DoubleSide, roughness: .85 });
    const veil = new THREE.Mesh(g, vm); veil.position.z = .004; veil.renderOrder = 1; m.add(veil);
    SH.newPanes[p.id] = m;
    PS[p.id] = { p, m, veil, vm, tl: 99, pass: -1, tc: 33.4, dist: R(1.2, 1.6), rise: R(.35, .6), side: R(-.35, .35), rx: R(-.6, .6), ry: R(-.5, .5), rz: R(-.45, .45) };
    if (!p.poly && ["F", "R", "RR"].includes(p.face)) {   // balayage de brillance au clip (faces filmées)
      const st = shineTex.clone(); st.needsUpdate = true;
      const sm_ = new THREE.MeshBasicMaterial({ map: st, transparent: true, opacity: .85, depthWrite: false, side: THREE.DoubleSide });
      const sh = new THREE.Mesh(g, sm_); sh.position.z = .007; sh.renderOrder = 2; sh.visible = false; m.add(sh);
      Object.assign(PS[p.id], { shine: sh, st });
    }
  }
  PSA = Object.values(PS);
  PASSES.forEach((P, i) => { for (const id of P.panes) { PS[id].pass = i; PS[id].vm.clippingPlanes = [P.plane]; } });
  // horaires de pose et sons
  let prev = -1;
  const pick = () => { let i; do i = Math.floor(R(0, PENTA.length)); while (i === prev); prev = i; return PENTA[i]; };
  const seq = (ids, t0, dt) => ids.forEach((id, i) => {
    const o = PS[id]; o.tl = t0 + i * dt;
    ev(o.tl, "clip", { v: .75 }); ev(o.tl + .03, "vitre", { f: pick(), v: .85 });
  });
  const col = f => { const a = []; for (let k = 4; k >= 0; k--) for (let r = 0; r < 2; r++) a.push(`${f}.${k}.${r}`); return a; };
  seq(["F.0.0", "F.2.0", "F.0.1", "F.2.1", "F.G0", "F.G2", "F.G1"], 22.42, .27);
  seq(col("R"), 24.24, .2);
  seq(col("RR"), 26.2, .165);
  for (const [face, tb] of [["B", 23.3], ["L", 25.3], ["RL", 27.5]]) {
    const list = PANES.filter(p => p.face === face);
    list.forEach((p, i) => { const o = PS[p.id]; o.tl = tb + FD + i * .03; o.dist *= .6; o.rise *= .5; });   // faces cachées : vol court
    ev(tb + FD, "vitre_lot", { n: list.length });
  }
  // 33.4 : les vitres non raclées deviennent claires (petite vague de l'avant vers l'arrière)
  for (const o of PSA) {
    if (o.p.face === "R" || o.p.face === "RR") o.tc = 33.4 + clamp((2 - o.p.c.z) * .045, 0, .2);
    else if (o.p.face !== "F") o.tc = 33.48;
  }
}
function updPanes(t) {
  if (t < 22) { for (const o of PSA) o.m.visible = false; return; }
  for (const o of PSA) {
    const p = o.p, m = o.m, t0 = o.tl - FD;
    if (t < t0) { m.visible = false; continue; }
    m.visible = true; m.position.copy(p.c); m.quaternion.copy(p.q);
    if (t < o.tl) {
      const k = (t - t0) / FD, s = 1 - eOut(k);
      m.position.addScaledVector(p.n, o.dist * s).addScaledVector(UP, o.rise * s * s + .2 * Math.sin(Math.PI * k) * s).addScaledVector(p.u, o.side * s);
      m.quaternion.multiply(_q.setFromEuler(_e.set(o.rx * s, o.ry * s, o.rz * s)));
    } else if (t < o.tl + .16) {
      m.position.addScaledVector(p.n, -.014 * Math.sin(Math.PI * (t - o.tl) / .16));   // le clip enfonce la vitre
    }
    let a = VEIL_A + .25 * bump(t, o.tl, .14);                                      // petit éclair laiteux au clip
    if (o.pass >= 0) { if (t >= PASSES[o.pass].t1 + .02) a = 0; }
    else a *= 1 - sm(o.tc, o.tc + .14, t);
    o.vm.opacity = a; o.veil.visible = a > .004;
    if (o.shine) {   // balayage de brillance : au clip, puis (vitres non raclées) quand le voile part à 33.4
      let u = (t - o.tl + .02) / .3;
      if (o.pass < 0 && t > o.tc - .05) u = (t - o.tc + .05) / .34;
      o.shine.visible = u > 0 && u < 1;
      if (o.shine.visible) { const f = lerp(-.62, .62, u); o.st.offset.set(f, f); }
    }
  }
}

// ===========================================================================================================
// MASTIC : pistolet et cordon qui pousse
let gun;
function buildMastic() {
  const cm = M(0xf1ede4, { roughness: .5 });
  const cg = new THREE.CylinderGeometry(.0125, .0125, 1, 6, 1); cg.translate(0, .5, 0);
  const tg = new THREE.SphereGeometry(.016, 6, 5);
  for (const r of RUNS) {
    r.d = r.b.clone().sub(r.a); r.L = r.d.length(); r.d.normalize();
    r.cord = mesh(cg, cm); r.cord.position.copy(r.a); r.cord.quaternion.setFromUnitVectors(UP, r.d); r.cord.visible = false;
    r.tip = mesh(tg, cm); r.tip.visible = false;
    r.q = frameQ(r.n.clone().multiplyScalar(.75).addScaledVector(r.d, -.65).normalize(), new THREE.Quaternion());
    ev(r.t0, "mastic", { d: +(r.t1 - r.t0).toFixed(2) });
  }
  gun = grp(); gun.visible = false;
  const steel = M(0x8d949b, { roughness: .35, metalness: .6 }), cream = M(0xf3efe4, { roughness: .6 }), blk = M(0x1d1e20, { roughness: .55 });
  const blue = M(COL.tool, { roughness: .45 });
  const along = (geo, z) => { geo.rotateX(Math.PI / 2); geo.translate(0, 0, z); return geo; };
  const noz = new THREE.ConeGeometry(.013, .085, 6); noz.rotateX(-Math.PI / 2); noz.translate(0, 0, .0425);
  mesh(noz, cream, gun);
  mesh(along(new THREE.CylinderGeometry(.033, .033, .25, 10), .21), cream, gun);
  mesh(along(new THREE.CylinderGeometry(.0345, .0345, .08, 10), .2), blue, gun);
  mesh(along(new THREE.CylinderGeometry(.036, .036, .016, 10), .09), steel, gun);
  for (const x of [-.024, .024]) mesh(new THREE.BoxGeometry(.01, .01, .27), steel, gun, x, -.036, .215);
  mesh(new THREE.BoxGeometry(.07, .075, .014), steel, gun, 0, -.01, .345);
  mesh(along(new THREE.CylinderGeometry(.0055, .0055, .2, 5), .44), steel, gun);
  mesh(new THREE.TorusGeometry(.02, .005, 4, 8), steel, gun, 0, 0, .545);
  const h = mesh(new THREE.BoxGeometry(.032, .13, .045), blk, gun, 0, -.1, .37); h.rotation.x = .28;
  const tr = mesh(new THREE.BoxGeometry(.02, .1, .02), blue, gun, 0, -.09, .31); tr.rotation.x = -.35;
}
function updMastic(t) {
  for (const r of RUNS) {
    const k = lin(r.t0, r.t1, t), on = t >= r.t0;
    r.cord.visible = on; r.tip.visible = on && k < 1;
    if (on) { r.cord.scale.set(1, Math.max(.001, r.L * k), 1); r.tip.position.copy(r.a).addScaledVector(r.d, r.L * k); }
  }
  const A = RUNS[0], B = RUNS[1], tin = A.t0 - .2, tout = B.t1 + .18;
  gun.visible = t >= tin && t < tout;
  if (!gun.visible) return;
  if (t < A.t0) { const s = 1 - eOut(lin(tin, A.t0, t)); gun.position.copy(A.a).addScaledVector(A.n, .9 * s).addScaledVector(UP, .3 * s); gun.quaternion.copy(A.q); }
  else if (t < A.t1) { gun.position.copy(A.a).addScaledVector(A.d, A.L * lin(A.t0, A.t1, t)); gun.quaternion.copy(A.q); }
  else if (t < B.t0) { const k = eInOut(lin(A.t1, B.t0, t)); gun.position.copy(A.b).lerp(B.a, k).addScaledVector(UP, .1 * Math.sin(Math.PI * k)); gun.quaternion.copy(A.q).slerp(B.q, k); }
  else if (t < B.t1) { gun.position.copy(B.a).addScaledVector(B.d, B.L * lin(B.t0, B.t1, t)); gun.quaternion.copy(B.q); }
  else { const k = eIn(lin(B.t1, tout, t)); gun.position.copy(B.b).addScaledVector(B.n, .8 * k).addScaledVector(UP, .9 * k); gun.quaternion.copy(B.q); }
  const r = t < B.t0 - .03 ? A : B;
  gun.position.addScaledVector(r.n, .006 + .002 * Math.sin(TAU * 19 * t));
}

// ===========================================================================================================
// PULVÉRISATEUR ET MOUSSE
let spr, sprTrig, mist, mistMat; const mistSpr = [];
function buildSpray() {
  for (const S of SPRAYS) {
    const p = PANE[S.panes[0]];
    if (S.panes.length === 1) S.hit = p.c.clone().addScaledVector(p.u, R(-.07, .07)).addScaledVector(p.v, R(-.04, .07));
    else S.hit = V(p.c.x, GH.mid + R(-.04, .04), p.c.z + R(-.06, .06));
    S.n = p.n.clone();
    S.pos = S.hit.clone().addScaledVector(S.n, .42).addScaledVector(UP, .07);
    S.len = S.pos.distanceTo(S.hit);
    S.q = frameQ(S.pos.clone().sub(S.hit).normalize(), new THREE.Quaternion());
    ev(S.t, "spray");
  }
  ev(SPRAYS[0].t + .05, "mousse", { d: .8 });
  spr = grp(); spr.visible = false;
  const head = M(COL.tool, { roughness: .45 }), white = M(0xf2f2ee, { roughness: .5 }), bottle = M(0x9fcbe6, { roughness: .25 });
  mesh(new THREE.BoxGeometry(.024, .024, .03), white, spr, 0, 0, .015);
  mesh(new THREE.BoxGeometry(.058, .065, .14), head, spr, 0, .006, .095);
  sprTrig = mesh(new THREE.BoxGeometry(.018, .078, .022), white, spr, 0, -.062, .055); sprTrig.rotation.x = -.25;
  mesh(new THREE.CylinderGeometry(.022, .03, .045, 8), white, spr, 0, -.048, .125);
  mesh(new THREE.CylinderGeometry(.052, .052, .21, 10), bottle, spr, 0, -.175, .125);
  mesh(new THREE.CylinderGeometry(.0535, .0535, .075, 10), white, spr, 0, -.17, .125);
  const cg = new THREE.ConeGeometry(.15, 1, 10, 1, true); cg.translate(0, -.5, 0); cg.rotateX(Math.PI / 2);   // pointe à 0, base en z = -1
  mistMat = new THREE.MeshBasicMaterial({ color: 0xf2f8ff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
  mist = mesh(cg, mistMat); mist.renderOrder = 2; mist.visible = false;
  for (let i = 0; i < SPRAYS.length * 2; i++) {
    const mat = new THREE.SpriteMaterial({ map: softTex(), color: 0xffffff, transparent: true, opacity: 0, depthWrite: false });
    const s = new THREE.Sprite(mat); s.renderOrder = 2; s.visible = false; scene.add(s);
    mistSpr.push({ s, mat, off: V(R(-.08, .08), R(-.05, .09), R(-.08, .08)) });
  }
}
function updSpray(t) {
  mist.visible = false; for (const m of mistSpr) m.s.visible = false;
  const S0 = SPRAYS[0], SL = SPRAYS[SPRAYS.length - 1], tin = S0.t - .2, tout = SL.t + .22;
  spr.visible = t >= tin && t < tout;
  if (t < tin || t > SL.t + .7) return;
  if (spr.visible) {
    let Z = null;
    if (t < S0.t - .02) { const s = 1 - eOut(lin(tin, S0.t - .02, t)); spr.position.copy(S0.pos).addScaledVector(S0.n, .7 * s).addScaledVector(UP, .45 * s); spr.quaternion.copy(S0.q); }
    else if (t >= SL.t + .05) { const k = eIn(lin(SL.t + .05, tout, t)); spr.position.copy(SL.pos).addScaledVector(SL.n, .6 * k).addScaledVector(UP, .9 * k); spr.quaternion.copy(SL.q); }
    else {
      let j = 0; while (j < SPRAYS.length - 1 && t >= SPRAYS[j + 1].t - .02) j++;
      const A = SPRAYS[j], B = SPRAYS[j + 1];
      if (!B || t < A.t + .04) { spr.position.copy(A.pos); spr.quaternion.copy(A.q); }
      else { const k = eInOut(lin(A.t + .04, B.t - .02, t)); spr.position.copy(A.pos).lerp(B.pos, k).addScaledVector(UP, .06 * Math.sin(Math.PI * k)); spr.quaternion.copy(A.q).slerp(B.q, k); }
      Z = true;
    }
    let rec = 0; for (const S of SPRAYS) rec = Math.max(rec, bump(t, S.t, .11));
    if (Z) spr.position.addScaledVector(_v.set(0, 0, 1).applyQuaternion(spr.quaternion), .025 * rec);
    sprTrig.rotation.x = -.25 - .55 * rec;
  }
  SPRAYS.forEach((S, j) => {
    const u = (t - S.t) / .13;
    if (u >= 0 && u < 1) { mist.visible = true; mist.position.copy(S.pos); mist.quaternion.copy(S.q); mist.scale.set(1 + .4 * u, 1 + .4 * u, S.len); mistMat.opacity = .5 * Math.sin(Math.PI * u); }
    for (let k = 0; k < 2; k++) {
      const M_ = mistSpr[j * 2 + k], w = (t - S.t - .02 - k * .04) / .42;
      if (w < 0 || w >= 1) continue;
      M_.s.visible = true; M_.s.position.copy(S.hit).addScaledVector(S.n, .06).addScaledVector(M_.off, .5 + w);
      M_.s.scale.setScalar(.14 + .32 * w); M_.mat.opacity = .55 * (1 - w) * Math.min(1, w * 6);
    }
  });
}
function buildFoam() {
  const texs = [makeFoamTex(), makeFoamTex(), makeFoamTex()];
  let n = 0;
  for (const P of PASSES) {
    P.foams = [];
    for (const id of P.panes) {
      const p = PANE[id], S = SPRAYS.find(S => S.panes.includes(id));
      const du = _v.copy(S.hit).sub(p.c).dot(p.u), dv = _v.copy(S.hit).sub(p.c).dot(p.v);
      const g = new THREE.PlaneGeometry(p.w - .05, p.h - .05); g.translate(-du, -dv, 0);
      const mat = M(0xffffff, { map: texs[n++ % 3], transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: .7, emissive: 0xffffff, emissiveIntensity: .14, clippingPlanes: [P.plane] });
      const f = mesh(g, mat); f.renderOrder = 2; placeOnPane(f, p, .009, du, dv); f.visible = false;
      P.foams.push({ f, ts: S.t });
    }
  }
}
function updFoam(t) {
  for (const P of PASSES) for (const F of P.foams) {
    const on = t >= F.ts + .015 && t < P.t1 + .03; F.f.visible = on;
    if (on) { const k = clamp((t - F.ts - .015) / .26); F.f.scale.setScalar(Math.max(.001, eOut(k) * (1 + .07 * Math.sin(Math.PI * k)))); }
  }
}

// ===========================================================================================================
// RACLETTE (HÉROS 2) : lame, plans de coupe, reflets, gouttes
let sq, sqRidge, sqWet, dropIM, trailIM; const DROPS = [];
const D_L = V(0, 0, 1), N_L = V(0, 1, 0);   // direction de passe et normale de la vitre dans le repère de la raclette
function passS(P, t) {
  if (t < P.t0) return P.s0 - 6;          // tout garder (même une vitre encore en vol)
  if (t >= P.t1) return P.s1 + 6;
  const p = (t - P.t0) / (P.t1 - P.t0), k = p - .6 * Math.sin(TAU * p) / TAU;   // départ franc, vitesse soutenue, arrêt net
  return lerp(P.s0, P.s1, k);
}
const hop = (P, s) => P.dir === "col" ? .05 * Math.max(0, 1 - Math.abs(s) / .075) : 0;   // la lame saute la traverse
function sqPose(P, s, lift, pos, quat) { pos.copy(P.O).addScaledVector(P.d, s).addScaledVector(P.n, .012 + lift); quat.copy(P.q); }
function buildSqueegee() {
  sq = grp(); sq.visible = false;
  const rub = M(COL.rubber, { roughness: .55 }), steel = M(0xa3a9b0, { roughness: .28, metalness: .7 }), blk = M(0x161718, { roughness: .45 });
  mesh(new THREE.BoxGeometry(.66, .036, .014), rub, sq, 0, .018, 0);           // lame en caoutchouc (bord à y = 0)
  mesh(new THREE.BoxGeometry(.68, .032, .036), steel, sq, 0, .052, 0);         // profilé
  mesh(new THREE.BoxGeometry(.1, .03, .05), blk, sq, 0, .075, 0);              // pince centrale
  const hg = grp(sq); hg.position.set(0, .085, 0); hg.rotation.x = -.95;      // manche incliné vers l'arrière (vu de profil)
  mesh(new THREE.CylinderGeometry(.024, .021, .05, 8), steel, hg, 0, .02, 0);  // virole
  mesh(new THREE.CylinderGeometry(.019, .017, .27, 8), blk, hg, 0, .175, 0);   // manche
  mesh(new THREE.SphereGeometry(.024, 8, 6), blk, hg, 0, .31, 0);
  const rm = M(0xffffff, { roughness: .7, emissive: 0xffffff, emissiveIntensity: .14 });
  sqRidge = mesh(new THREE.BoxGeometry(.6, .03, .03), rm, sq);               // bourrelet de mousse poussé par la lame
  sqRidge.position.copy(D_L).multiplyScalar(.026).addScaledVector(N_L, .006);
  const wm = M(0xd6eef8, { transparent: true, opacity: .6, depthWrite: false, roughness: .05, metalness: .3, emissive: 0x9fd0e8, emissiveIntensity: .25 });
  sqWet = mesh(new THREE.BoxGeometry(.62, .003, .028), wm, sq); sqWet.renderOrder = 2;   // film d'eau juste derrière la lame
  sqWet.position.copy(D_L).multiplyScalar(-.03).addScaledVector(N_L, .002);
  // reflets (bandes en biais) qui n'existent que derrière la lame
  const g1 = new THREE.PlaneGeometry(.07, 1), g2 = new THREE.PlaneGeometry(.026, 1), g3 = new THREE.PlaneGeometry(.013, 1);
  PASSES.forEach(P => {
    P.streakMat = new THREE.MeshBasicMaterial({ color: 0xf4fbff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, clippingPlanes: [P.inv] });
    P.streaks = [];
    for (const id of P.panes) {
      const p = PANE[id], h = grp(); placeOnPane(h, p, .007, R(-.06, .06), R(-.03, .03)); h.quaternion.multiply(_q.setFromAxisAngle(ZAX, -.62)); h.visible = false;
      const L = Math.min(p.w - .1, p.h - .08) * .9;
      [[g1, -.07, 1], [g2, .035, .8], [g3, .085, .62]].forEach(([g, x, l]) => { const m = mesh(g, P.streakMat, h, x, 0, 0); m.scale.y = L * l; m.renderOrder = 2; });
      P.streaks.push(h);
    }
  });
  // gouttes : apparaissent derrière la lame puis coulent ; traînée fine
  const counts = [6, 6, 7, 7, 9], GT = PASSES.map(() => []);
  PASSES.forEach((P, i) => {
    const col = P.dir === "col";
    for (let j = 0; j < counts[i]; j++) {
      let frac = col ? R(.06, .9) : (j + R(.15, .85)) / counts[i];
      if (col && Math.abs(lerp(P.s0, P.s1, frac)) < .06) frac = (.07 - P.s0) / (P.s1 - P.s0);   // pas sur la traverse
      const s = lerp(P.s0, P.s1, frac), bp = col ? R(-.3, .3) : R(-.26, .26);
      const x0 = P.O.clone().addScaledVector(P.d, s).addScaledVector(P.b, bp).addScaledVector(P.n, .011);
      let lo = 0, hi = 1; for (let it = 0; it < 24; it++) { const m = (lo + hi) / 2; if (m - .6 * Math.sin(TAU * m) / TAU < frac) lo = m; else hi = m; }   // instant où la lame passe
      const id = col ? (x0.y > GH.mid ? P.panes[0] : P.panes[1]) : P.panes[0], p = PANE[id];
      const yStop = p.c.y - p.h / 2 + .035 + .014;
      if (x0.y < yStop + .06) x0.y = yStop + .06 + R(0, .08);
      const t0 = P.t0 + lo * (P.t1 - P.t0) + .025, a = R(.45, .95), v0 = R(.04, .12), Lm = x0.y - yStop;
      const tau = (-v0 + Math.sqrt(v0 * v0 + 2 * a * Lm)) / a;
      DROPS.push({ x0, q: p.q, t0, a, v0, Lm, tStop: t0 + tau, r: R(.012, .018) });
      GT[i].push(t0 + .06);
    }
  });
  // sons de gouttes : la 1re de chaque passe, jusqu'à 4 dans la dernière ; jamais à moins de .15 s d'écart
  let lastG = -9;
  GT.forEach((ts, i) => {
    ts.sort((a, b) => a - b); let n = 0;
    for (const tg of ts) {
      if (tg - lastG < .15) continue;
      ev(tg, "goutte", { v: n ? .42 : .5 }); lastG = tg;
      if (++n >= (i === GT.length - 1 ? 4 : 1)) break;
    }
  });
  const dropMat = M(0xe6f6ff, { roughness: .05, metalness: .3, transparent: true, opacity: .9, depthWrite: false, emissive: 0x7fb8d8, emissiveIntensity: .35 });
  const trailMat = new THREE.MeshBasicMaterial({ color: 0xeaf6ff, transparent: true, opacity: .4, depthWrite: false });
  dropIM = instanced(new THREE.IcosahedronGeometry(1, 1), dropMat, DROPS.length); dropIM.renderOrder = 2;
  trailIM = instanced(new THREE.BoxGeometry(1, 1, 1), trailMat, DROPS.length); trailIM.renderOrder = 2;
}
function updPlanes(t) {
  for (const P of PASSES) {
    const s = passS(P, t), od = P.d.dot(P.O);
    P.plane.constant = -(od + s); P.inv.constant = od + s;
    const a = t < P.t0 ? 0 : .5 * (1 - sm(P.t1 + .35, P.t1 + 1.5, t));
    P.streakMat.opacity = a; for (const h of P.streaks) h.visible = a > .004;
  }
}
function updSqueegee(t) {
  const P0 = PASSES[0], PL = PASSES[PASSES.length - 1], tin = P0.t0 - .22, tout = PL.t1 + .34;
  sq.visible = t >= tin && t < tout; sqRidge.visible = false; sqWet.visible = false;
  if (!sq.visible) return;
  if (t < P0.t0) {   // arrivée : glisse depuis le côté du départ, se plaque sur la vitre
    const s = 1 - eOut(lin(tin, P0.t0 - .02, t));
    sqPose(P0, P0.s0, 0, sq.position, sq.quaternion);
    sq.position.addScaledVector(P0.d, -.9 * s).addScaledVector(P0.n, .3 * s).addScaledVector(UP, .2 * s);
    sq.quaternion.multiply(_q.setFromEuler(_e.set(0, -.5 * s, .35 * s)));
    return;
  }
  for (let i = 0; i < PASSES.length; i++) {
    const P = PASSES[i];
    if (t >= P.t1) continue;
    if (t >= P.t0) {   // passe
      const s = passS(P, t), p = (t - P.t0) / (P.t1 - P.t0);
      sqPose(P, s, hop(P, s) + .0018 * Math.sin(TAU * 27 * t), sq.position, sq.quaternion);
      sqRidge.visible = true; sqRidge.scale.set(Math.max(.001, sm(0, .1, p) * (1 - .5 * sm(.8, 1, p))), 1, 1);
      sqWet.visible = p > .04;
      return;
    }
    // entre deux passes : la lame se décolle, file vers le départ suivant (petit coup de poignet si la pause est longue)
    const Q = PASSES[i - 1], k = eInOut(lin(Q.t1, P.t0, t));
    sqPose(Q, Q.s1, 0, _v, _q2); sqPose(P, P.s0, 0, _v2, _q3);
    sq.position.copy(_v).lerp(_v2, k).addScaledVector(_v3.copy(Q.n).add(P.n).normalize(), .16 * Math.sin(Math.PI * k));
    sq.quaternion.copy(_q2).slerp(_q3, k);
    if (P.t0 - Q.t1 > .3) sq.quaternion.multiply(_q.setFromAxisAngle(XAX, .55 * Math.sin(TAU * 2 * k) * Math.sin(Math.PI * k)));
    return;
  }
  // départ : la raclette s'envole
  const k = eIn(lin(PL.t1, tout, t));
  sqPose(PL, PL.s1, 0, sq.position, sq.quaternion);
  sq.position.addScaledVector(PL.n, 1.0 * k).addScaledVector(UP, 1.3 * k);
  sq.quaternion.multiply(_q.setFromEuler(_e.set(-.9 * k, .6 * k, 0)));
}
function updDrops(t) {
  if (t < 30.4 || t >= 35) { dropIM.count = 0; trailIM.count = 0; return; }
  let n = 0; const fade = 1 - sm(34.3, 34.95, t);
  for (const d of DROPS) {
    if (t < d.t0) continue;
    const tau = t - d.t0, fall = Math.min(d.Lm, d.v0 * tau + .5 * d.a * tau * tau), moving = t < d.tStop, grow = Math.min(1, tau / .08) * fade;
    dummy.position.copy(d.x0); dummy.position.y -= fall; dummy.quaternion.copy(d.q);
    const st = moving ? 1.45 + Math.min(.7, (d.v0 + d.a * tau) * .9) : 1.2;
    dummy.scale.set(Math.max(1e-4, d.r * grow), Math.max(1e-4, d.r * st * grow), Math.max(1e-4, d.r * .55 * grow));
    dummy.updateMatrix(); dropIM.setMatrixAt(n, dummy.matrix);
    const w = .0075 * (1 - sm(d.tStop + .25, d.tStop + 1.3, t)) * fade;
    dummy.position.copy(d.x0); dummy.position.y -= fall / 2;
    dummy.scale.set(Math.max(1e-4, w), Math.max(1e-4, fall), .0015);
    dummy.updateMatrix(); trailIM.setMatrixAt(n, dummy.matrix);
    n++;
  }
  dropIM.count = n; trailIM.count = n;
  dropIM.instanceMatrix.needsUpdate = true; trailIM.instanceMatrix.needsUpdate = true;
}

// ===========================================================================================================
// ÉCLATS EN ÉTOILE (bloom)
const STARS = [];
function buildStars() {
  const gm = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4.7, 4.0) });
  const ga = new THREE.OctahedronGeometry(1, 0).scale(.018, .17, .01), gb = new THREE.OctahedronGeometry(1, 0).scale(.17, .018, .01), gc = new THREE.OctahedronGeometry(1, 0).scale(.05, .05, .01);
  const add = (t0, p, s) => {
    const g = grp(); g.visible = false;
    mesh(ga, gm, g); mesh(gb, gm, g); mesh(gc, gm, g).rotation.z = Math.PI / 4;
    const hm = new THREE.SpriteMaterial({ map: softTex(), color: new THREE.Color(2.2, 2.0, 1.6), transparent: true, opacity: 0, depthWrite: false });
    const halo = new THREE.Sprite(hm); halo.visible = false; halo.renderOrder = 2; scene.add(halo);
    STARS.push({ t0, p, s, g, halo, hm });
  };
  PASSES.forEach((P, i) => {   // au bout de chaque passe, côté caméra
    const last = i === PASSES.length - 1;
    const e = P.O.clone().addScaledVector(P.d, P.s1).addScaledVector(P.n, .03);
    camPos(P.t1, _cam); const side = Math.sign(P.b.dot(_v.copy(_cam).sub(e))) || 1;
    e.addScaledVector(P.b, side * (P.dir === "col" ? .2 : .16));
    add(P.t1 + .02, e, last ? 1.75 : 1);
    ev(P.t1 + .03, "brillance", { v: last ? 1 : .3 });
    if (last) {   // pluie de petits éclats sur la colonne propre
      [[.1, .55, -.15], [.17, .2, .18], [.24, -.3, -.05]].forEach(([dt, sv, bv]) => add(P.t1 + dt, P.O.clone().addScaledVector(P.d, sv).addScaledVector(P.b, bv).addScaledVector(P.n, .03), .7));
    }
  });
  for (const [id, dt] of [["RR.2.0", .02], ["RR.3.0", .1], ["R.1.1", .14], ["RR.1.0", .2]]) {   // vague de 33.4
    const p = PANE[id]; add(PS[id].tc + dt, p.c.clone().addScaledVector(p.n, .03).addScaledVector(p.u, R(-.15, .15)).addScaledVector(p.v, R(-.1, .1)), .75);
  }
  return add;
}
function updStars(t) {
  for (const S of STARS) {
    const u = (t - S.t0 + .04) / .36, vis = u > 0 && u < 1; S.g.visible = vis; S.halo.visible = vis;
    if (!vis) continue;
    const k = Math.pow(Math.sin(Math.PI * u), .8) * S.s;
    camPos(t, _cam);
    S.g.position.copy(S.p); S.g.lookAt(_cam); S.g.rotateZ(1.5 * u); S.g.scale.setScalar(Math.max(.001, k));
    S.halo.position.copy(S.p); S.halo.scale.setScalar(Math.max(.001, .45 * k)); S.hm.opacity = .6 * Math.min(1, k);
  }
}

// ===========================================================================================================
// CRÊTE DE FAÎTAGE EN FONTE AJOURÉE ET ÉPIS
let crest; const crestSegs = [], epis = [], crestMeshes = [];
const RIDGE_TOP = GH.ridge + .05;
function crestGeo(len) {
  const parts = [], B = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  parts.push(B(.046, .026, len, 0, .013, 0));                     // semelle
  parts.push(B(.024, .02, len, 0, .17, 0));                       // lisse haute
  const nM = 4, sp = len / nM;
  for (let i = 0; i < nM; i++) {
    const z = -len / 2 + sp * (i + .5);
    parts.push(new THREE.TorusGeometry(.055, .012, 4, 10).rotateY(Math.PI / 2).translate(0, .095, z));   // anneau
    parts.push(new THREE.OctahedronGeometry(.024, 0).translate(0, .095, z));                              // bouton
    parts.push(new THREE.ConeGeometry(.019, .1, 4).translate(0, .23, z));                                 // fleuron
    parts.push(new THREE.OctahedronGeometry(.017, 0).translate(0, .29, z));
    parts.push(B(.012, .16, .012, 0, .095, z - sp / 2 + .006));                                         // barreau
    parts.push(new THREE.ConeGeometry(.011, .055, 4).translate(0, .205, z + sp / 2));                     // pointe
  }
  parts.push(B(.012, .16, .012, 0, .095, len / 2 - .006));
  const g = mergeGeometries(parts.map(p => p.index ? p.toNonIndexed() : p));
  g.computeVertexNormals(); return g;
}
function buildCrest(addStar) {
  crest = grp(); SH.crest = crest;
  const cm = M(COL.sage, { roughness: .5, metalness: .15 });
  const seg = crestGeo(.78);
  CREST_T.forEach((tl, i) => {
    const m = mesh(seg, cm, crest, 0, RIDGE_TOP, 1.56 - i * .78); m.visible = false;
    crestSegs.push({ m, tl, z: m.position.z, tw: R(-.25, .25) }); crestMeshes.push(m);
    ev(tl, "faitage", { v: i === 0 ? 1 : .85 });
  });
  EPI_T.forEach((tl, i) => {
    const g = grp(crest), z = i === 0 ? 1.99 : -1.99; g.position.set(0, RIDGE_TOP, z); g.visible = false;
    crestMeshes.push(mesh(new THREE.CylinderGeometry(.034, .04, .03, 8), cm, g, 0, .015, 0));
    crestMeshes.push(mesh(new THREE.CylinderGeometry(.015, .02, .17, 6), cm, g, 0, .115, 0));
    crestMeshes.push(mesh(new THREE.IcosahedronGeometry(.052, 1), cm, g, 0, .235, 0));
    crestMeshes.push(mesh(new THREE.CylinderGeometry(.022, .016, .02, 6), cm, g, 0, .292, 0));
    crestMeshes.push(mesh(new THREE.ConeGeometry(.014, .1, 5), cm, g, 0, .35, 0));
    epis.push({ g, tl, z });
    ev(tl, "epi", { f: i === 0 ? 2349 : 2637 });
    addStar(tl + .03, V(.03, RIDGE_TOP + .26, z + (i === 0 ? .05 : -.05)), .6);
  });
}
function updCrest(t) {
  for (const S of crestSegs) {
    const dF = .3, vis = t >= S.tl - dF; S.m.visible = vis;
    if (!vis) continue;
    const u = clamp((t - S.tl + dF) / dF);
    S.m.position.y = RIDGE_TOP + fallY(t, S.tl, 1.4, dF, .025, .12);
    S.m.rotation.set(0, S.tw * (1 - u), .22 * (1 - u) * (1 - u) + .03 * bump(t, S.tl, .14));
  }
  for (const E of epis) {
    const dF = .26, vis = t >= E.tl - dF; E.g.visible = vis;
    if (!vis) continue;
    const u = clamp((t - E.tl + dF) / dF);
    E.g.position.y = RIDGE_TOP + fallY(t, E.tl, 1.0, dF, .02, .1);
    E.g.rotation.set(0, 4 * (1 - u) * (1 - u), 0);
  }
}

// ===========================================================================================================
export function build() {
  setSeed(43);
  buildPasses();
  buildPanes();
  buildMastic();
  buildSpray();
  buildFoam();
  buildSqueegee();
  const addStar = buildStars();
  buildCrest(addStar);
}
export function link() {
  if (SH.frameMat) for (const m of crestMeshes) m.material = SH.frameMat;   // même vert sauge que l'armature (m2)
}
export function update(t) {
  updPanes(t);
  updMastic(t);
  updSpray(t);
  updFoam(t);
  updPlanes(t);
  updSqueegee(t);
  updDrops(t);
  updStars(t);
  updCrest(t);
}
