// Module m1_ruine (0 → 11) : la vieille grange. Porte de grange de travers qui s'écrase (accroche), toit en tôle rouillée
// affaissé et troué, bardage gris troué aux planches qui pendent, foin pourri, ronces, charrette, bidons.
// Tôles → benne (1.4 → 3.6), débris → benne (3.6 → 6.0), vieilles planches → benne (6.0 → 9.0),
// haute pression sur la charpente et le socle (9.0 → 10.4), la benne part (10.6).
import { THREE, scene, M, mk, box, cyl, group, jit, ev, clamp, lerp, sm, eOut, eIn, eInOut, hr, R, setSeed, V, C } from "../core.js";
import { B, X0, X1, Z0, Z1, OV, SLOPE, RAFTER, gableY, OPEN, SKIP, CAN, PUMPS, OLDSIGN, COL, SH, T, softTex, arc } from "./layout.js";

const FLY = [];          // { o, a(Vector3 monde), t0, t1, h, spin } : objets qui volent vers la benne
const SKIPTOP = V(SKIP.x, .95, SKIP.z);
const _v = V(0, 0, 0);
let door, sign, skipG, fill, gun, spray, spraySprites = [], puffs = [], puffSprites = [];
const PLINTH0 = C(COL.stoneDirty), PLINTH1 = C(COL.stone);

// objet posé (repère du groupe parent), qui vole vers la benne de t0 à t1. Position de départ mémorisée en coordonnées monde.
function toSkip(o, t0, dur = .75, h = 1.6) {
  o.updateWorldMatrix(true, false);
  const a = V(0, 0, 0); o.getWorldPosition(a);
  const q = new THREE.Quaternion(); o.getWorldQuaternion(q);
  const s = o.scale.clone();
  // l'objet est re-parenté dans la scène (pas dans le groupe penché) pour voler librement
  FLY.push({ o, par: o.parent, lp: o.position.clone(), lq: o.quaternion.clone(), a, q, s, t0, t1: t0 + dur, h, spin: R(-5, 5), spin2: R(-3, 3), off: V(R(-.4, .4), 0, R(-.25, .25)) });
}
function puff(t0, x, y, z, n = 8, size = .6, spread = .8, col = 0xb8ab94) { puffs.push({ t0, x, y, z, n, size, spread, col }); }

export function build() {
  setSeed(73);
  const L = SH.lean || scene;
  // ------------------------------------------------ benne
  skipG = group(SKIP.x, 0, SKIP.z); skipG.rotation.y = SKIP.ry;
  const sm_ = M(COL.skip, { roughness: .7, metalness: .2 });
  box(1.7, .08, 1.0, sm_, 0, .1, 0, skipG);
  box(1.9, .8, .07, sm_, 0, .5, .5, skipG); box(1.9, .8, .07, sm_, 0, .5, -.5, skipG);
  box(.07, .8, 1.0, sm_, -.95, .5, 0, skipG); box(.07, .8, 1.0, sm_, .95, .5, 0, skipG);
  box(1.95, .06, .1, M(0xe3b23c), 0, .88, .52, skipG);
  fill = box(1.8, .6, .94, M(0x5e5240), 0, .45, 0, skipG); fill.scale.y = .01;
  ev(T.skip, "benne_part");

  // ------------------------------------------------ vieux toit : tôles ondulées rouillées (affaissées, trouées)
  const rustM = [M(COL.rust, { roughness: .95 }), M(COL.rust2, { roughness: .95 }), M(COL.rust3, { roughness: .95 })];
  const Lr = RAFTER + OV * .7, pw = .52, nP = 8;
  const roofItems = [];
  for (const s of [-1, 1]) {
    const g = group(B.x, B.ridge, 0, L); g.rotation.z = -s * SLOPE;
    for (let i = 0; i < nP; i++) {
      if ((s < 0 && (i === 2 || i === 5)) || (s > 0 && i === 3)) continue;   // trous
      const z = Z0 - OV + .1 + pw * (i + .5);
      const p = group(s * Lr / 2 + R(-.08, .08), .07, z, g);
      const len = (i === 4 && s < 0) ? Lr * .6 : Lr;
      mk(new THREE.BoxGeometry(len, .025, pw + .04), rustM[(i + (s > 0)) % 3], len === Lr ? 0 : s * (Lr - len) / 2, 0, 0, p);
      for (let k = 0; k < 5; k++) mk(new THREE.BoxGeometry(len, .045, .035), rustM[(i + k) % 3], len === Lr ? 0 : s * (Lr - len) / 2, .02, -pw / 2 + .06 + k * .1, p).castShadow = false;
      p.rotation.set(R(-.05, .05), R(-.04, .04), s * R(-.02, .1));
      if (s > 0 && i === 6) p.rotation.z += .2;   // tôle soulevée
      roofItems.push({ p, s, i });
    }
  }
  // vieil auvent effondré (poteaux rouillés, un poteau plié, dalle qui pique vers le sol) : part avec les tôles
  {
    const rm = M(0x8c8a84, { roughness: .9 }), rp = M(COL.rust, { roughness: .8, metalness: .3 });
    const cx = (CAN.x0 + CAN.x1) / 2, cz = (CAN.z0 + CAN.z1) / 2;
    const slab = group(cx, 1.55, cz); slab.rotation.set(.1, 0, -.38);
    box(CAN.x1 - CAN.x0 + .2, .12, CAN.z1 - CAN.z0 + .2, rm, 0, 0, 0, slab);
    box(CAN.x1 - CAN.x0 + .2, .3, .06, M(0xb7b0a0), 0, -.1, (CAN.z1 - CAN.z0) / 2 + .12, slab);   // bandeau délavé
    roofItems.push({ p: slab, s: -1, i: 9 });
    [[CAN.x0 + .15, CAN.z0 + .15, 0], [CAN.x0 + .15, CAN.z1 - .15, .0], [CAN.x1 - .15, CAN.z0 + .15, .5], [CAN.x1 - .15, CAN.z1 - .15, .9]].forEach(([x, z, b], i) => {
      const g = group(x, 0, z); const h = i < 2 ? 1.9 : 1.1;
      cyl(.06, .06, h, 6, rp, 0, h / 2, 0, g); g.rotation.set(R(-.1, .1), 0, -b * .6);
      roofItems.push({ p: g, s: 1, i: 10 + i });
    });
  }
  roofItems.sort((a, b) => (a.i * 2 + (a.s > 0)) - (b.i * 2 + (b.s > 0)));
  roofItems.forEach((r, k) => { const t0 = T.roof0 + .05 + k * (2.0 / roofItems.length); toSkip(r.p, t0, .85, 2.4); if (k % 2 === 0) ev(t0 + .02, "tole", { v: .7 }); });
  ev(T.roof0 + .7, "benne", { v: .6 }); ev(T.roof0 + 1.8, "benne", { v: .6 });

  // ------------------------------------------------ vieux bardage gris (planches verticales, trous, planches qui pendent)
  const oldM = [M(COL.oldWood), M(COL.oldWood2), M(0x6b665c), M(0x837b6c)];
  const bw = .2, th = .04, off = .02, boards = [];
  for (let x = X0 + bw / 2; x < X1 - .01; x += bw) {
    if (Math.abs(x) < OPEN.w / 2 + .02) { const y0 = OPEN.h + .02, y1 = gableY(x) - .05; if (y1 - y0 > .05) boards.push({ kind: "f", x, y0, y1 }); continue; }
    boards.push({ kind: "f", x, y0: B.plinth + R(0, .12), y1: gableY(x) - R(.03, .2) });
  }
  for (let z = Z1 - bw / 2; z > Z0; z -= bw) for (const s of [-1, 1]) boards.push({ kind: s, z, y0: B.plinth + R(0, .15), y1: B.hw - R(.02, .25) });
  const live = [];
  boards.forEach((b, i) => {
    const r = hr(i, 3.3);
    if (r < .13) return;                                                     // planche manquante
    const m = oldM[i % 4], h = b.y1 - b.y0;
    const piv = b.kind === "f" ? group(b.x, b.y1, Z1 + off, L) : group(b.kind * (B.w / 2 + off), b.y1, b.z, L);
    const geo = b.kind === "f" ? new THREE.BoxGeometry(bw - .03 - R(0, .03), h, th) : new THREE.BoxGeometry(th, h, bw - .03 - R(0, .03));
    mk(jit(geo, .008), m, 0, -h / 2, 0, piv);
    if (r > .9) { if (b.kind === "f") piv.rotation.z = R(.25, .5) * (hr(i, 1) > .5 ? 1 : -1); else piv.rotation.x = R(.25, .45) * (hr(i, 2) > .5 ? 1 : -1); }   // pend
    live.push(piv);
  });
  // ordre d'arrachage : de gauche à droite, avant puis côtés, par paquets
  live.forEach((p, k) => { const t0 = T.planks0 + .05 + (k / live.length) * 2.7; toSkip(p, t0, .7, 1.8); });
  for (let k = 0; k < 14; k++) ev(T.planks0 + .1 + k * .2, k % 3 === 0 ? "pied_de_biche" : "planches", { v: .55 });
  [6.9, 7.9, 8.7].forEach(t => ev(t, "benne", { v: .55 }));

  // ------------------------------------------------ la vieille porte de grange (vantail de travers, pend à un gond)
  door = group(OPEN.w / 2 - .05, OPEN.h - .05, Z1 + .09, L);             // pivot : coin haut droit
  {
    const dm = M(0x6e675b), dm2 = M(0x5d574d);
    for (let k = 0; k < 5; k++) mk(jit(new THREE.BoxGeometry(.18, 1.95 - (k === 0 ? .25 : 0), .05), .01), k % 2 ? dm : dm2, -.1 - k * .185, -.98 + (k === 0 ? .12 : 0), 0, door);
    const z1 = mk(new THREE.BoxGeometry(.95, .12, .04), dm2, -.47, -.35, .045, door), z2 = mk(new THREE.BoxGeometry(.95, .12, .04), dm2, -.47, -1.6, .045, door);
    const zd = mk(new THREE.BoxGeometry(.12, 1.45, .04), dm2, -.47, -.98, .05, door); zd.rotation.z = .62;
  }
  // vieux panneau « SCIERIE » délavé sur son mât rouillé : penché, il tombe vers la caméra à T.crash (accroche)
  sign = group(OLDSIGN.x, 0, OLDSIGN.z);
  {
    const rp = M(COL.rust, { roughness: .8, metalness: .3 });
    cyl(.06, .07, 2.5, 7, rp, 0, 1.25, 0, sign);
    const disc = group(0, 2.75, 0, sign);
    const c = document.createElement("canvas"); c.width = 512; c.height = 200; const g = c.getContext("2d");
    g.fillStyle = "#6a4a2e"; g.fillRect(0, 0, 512, 200);
    g.strokeStyle = "#d9d2bd"; g.lineWidth = 10; g.strokeRect(8, 8, 496, 184);
    g.font = "900 88px Inter, Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = "#e6dfc8"; g.fillText("BERGERIE", 256, 108);
    g.fillStyle = "rgba(120,70,40,.55)"; for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(Math.random() * 512, Math.random() * 200, 6 + Math.random() * 22, 0, 6.3); g.fill(); }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    box(1.12, .48, .05, M(0x4a3420, { roughness: .9 }), 0, 0, 0, disc);
    const pane = mk(new THREE.PlaneGeometry(1.06, .42), new THREE.MeshStandardMaterial({ map: tex, roughness: .9 }), 0, 0, .03, disc); pane.castShadow = false;
    box(.5, .08, .08, M(0x3a3a3a), 0, -.28, -.02, disc);
  }
  signPose(0);
  ev(T.creak, "grince", { v: .8 }); ev(T.crash, "fracas");
  puff(T.crash, OLDSIGN.x - 2.2, .15, OLDSIGN.z + .9, 14, .9, 1.4);
  // ------------------------------------------------ débris : foin pourri, ronces, charrette, bidons
  const junk = [];
  const hayM = M(0x8a7350), hayM2 = M(0x7a6448);   // cartons et vieux sacs
  [[-2.4, .9, 0], [-2.55, -.3, .3], [2.45, .4, -.2], [-2.3, .9, 1]].forEach(([x, z, ry], i) => {
    const h = mk(jit(new THREE.BoxGeometry(.75, .42, .5, 2, 1, 1), .05), i % 2 ? hayM : hayM2, x, i === 3 ? .63 : .21, z); h.rotation.y = ry + R(-.2, .2);
    if (i === 3) h.rotation.z = .2;
    junk.push([h, "sac"]);
  });
  const brM = M(COL.bramble);
  [[1.3, 1.25], [-1.4, 1.15], [2.6, -1.6], [-2.6, -2.2], [2.2, 1.6]].forEach(([x, z]) => {
    const g = group(x, 0, z);
    for (let k = 0; k < 7; k++) { const c = mk(new THREE.TorusGeometry(R(.18, .32), .018, 4, 8, R(2.5, 4.5)), brM, R(-.2, .2), R(.1, .25), R(-.2, .2), g); c.rotation.set(R(0, 3), R(0, 3), R(0, 3)); c.castShadow = false; }
    junk.push([g, "feuilles"]);
  });
  { // pile de vieux pneus
    const g = group(2.65, 0, 2.0);
    for (let k = 0; k < 4; k++) { const tr = mk(new THREE.TorusGeometry(.3, .11, 6, 14), M(COL.rubber), R(-.04, .04), .11 + k * .21, R(-.04, .04), g); tr.rotation.x = Math.PI / 2; }
    junk.push([g, "sac"]);
  }
  // vieux troncs grisés sur leurs chevalets et une vieille lame de scie circulaire rouillée, là où était l'abri (épisode 10)
  PUMPS.forEach(([x, z], i) => {
    const g = group(x, 0, z); g.rotation.set(0, R(-.4, .4) + (i ? 1.2 : 0), 0);
    const bark = M(i ? 0x6b5a46 : 0x5e5040, { roughness: .95 }), cut = M(0xb89a6a, { roughness: .9 }), fe = M(0x4a443c, { roughness: .9 });
    for (const sx of [-.4, .4]) { const a1 = box(.06, .6, .06, fe, sx, .28, .14, g); a1.rotation.x = .35; const a2 = box(.06, .6, .06, fe, sx, .28, -.14, g); a2.rotation.x = -.35; }
    const lg = cyl(.2, .22, 1.2, 10, bark, 0, .66, 0, g); lg.rotation.z = Math.PI / 2;
    for (const sx of [-.605, .605]) { const e = cyl(.19, .19, .02, 10, cut, sx, .66, 0, g); e.rotation.z = Math.PI / 2; }
    junk.push([g, "bois"]);
  });
  {
    const g = group(3.0, 0, -2.1); g.rotation.set(-.45, .3, .05);
    const blade = cyl(.5, .5, .03, 24, M(COL.rust, { roughness: .7, metalness: .5 }), 0, .55, 0, g); blade.rotation.x = Math.PI / 2;
    cyl(.08, .08, .06, 10, M(0x2e2e30), 0, .55, 0, g).rotation.x = Math.PI / 2;
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; const tth = box(.06, .06, .03, M(COL.rust2), Math.cos(a) * .52, .55 + Math.sin(a) * .52, 0, g); tth.rotation.z = a; }
    junk.push([g, "ferraille"]);
  }
  if (false) { // (charrette de l'épisode 7, retirée)
    const g = group(2.65, 0, 2.2); g.rotation.y = -.5;
    const wm = M(0x6a5a46), iron = M(COL.iron);
    const bed = mk(new THREE.BoxGeometry(1.0, .08, .7), wm, 0, .5, 0, g); bed.rotation.z = .12;
    box(1.0, .2, .05, wm, 0, .62, .33, g); box(1.0, .2, .05, wm, 0, .62, -.33, g);
    for (const s of [-1, 1]) { const w = mk(new THREE.TorusGeometry(.33, .04, 5, 12), wm, .1, .34, s * .42, g); w.castShadow = true; box(.06, .06, .66, iron, .1, .34, s * .42 * .5, g).castShadow = false; }
    const sh = box(1.1, .06, .06, wm, -.95, .3, .2, g); sh.rotation.z = -.35; const sh2 = box(1.1, .06, .06, wm, -.95, .3, -.2, g); sh2.rotation.z = -.35;
    junk.push([g, "bois"]);
  }
  const rb = [M(COL.rust, { roughness: .8, metalness: .3 }), M(0x55606a, { roughness: .6, metalness: .4 })];
  [[1.95, 1.0, 0], [2.15, .75, 1], [-1.75, 1.45, 0]].forEach(([x, z, k], i) => {
    const b = cyl(.2, .2, .56, 10, rb[k], x, i === 2 ? .2 : .28, z); if (i === 2) { b.rotation.z = Math.PI / 2; b.rotation.y = .6; }
    junk.push([b, "ferraille"]);
  });
  doorPose(T.junk0); junk.push([door, "bois"]); signPose(T.junk0); junk.push([sign, "ferraille"]);
  const order = [16, 15, 9, 12, 13, 14, 0, 4, 10, 11, 1, 5, 2, 6, 3, 7, 8, 17];   // varié (17 : le vieux panneau part aussi à la benne)
  order.filter(i => i < junk.length).forEach((j, k) => { const t0 = T.junk0 + .05 + k * .15; toSkip(junk[j][0], t0, .8, 2.0); ev(t0 + .02, junk[j][1], { v: .6 }); });
  ev(T.junk0 + .9, "benne", { v: .7 }); ev(T.junk1 - .5, "benne", { v: .7 });

  // ------------------------------------------------ haute pression (lance jaune + jet)
  gun = group(0, 0, 0);
  const yel = M(COL.tool, { roughness: .5 });
  box(.1, .22, .3, yel, 0, 0, 0, gun); box(.04, .04, .9, M(0x333333), 0, .07, -.6, gun);
  cyl(.03, .03, .12, 6, M(0x888888), 0, .07, -1.08, gun).rotation.x = Math.PI / 2;
  const hose = mk(new THREE.TorusGeometry(.6, .025, 4, 14, 2.2), M(0x1a1a1a), .3, -.3, .4, gun); hose.rotation.set(.3, .5, 1.2);
  gun.traverse(o => { if (o.isMesh) o.castShadow = false; });
  const tex = softTex();
  spray = mk(new THREE.ConeGeometry(.16, 1.0, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xeef6ff, transparent: true, opacity: .45, depthWrite: false }), 0, 0, 0);
  spray.castShadow = false; spray.renderOrder = 2;
  for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: 0xf4f8ff, transparent: true, opacity: 0, depthWrite: false })); s.renderOrder = 2; scene.add(s); spraySprites.push(s); }
  ev(T.wash0 + .05, "karcher", { d: +(T.wash1 - T.wash0 - .1).toFixed(2) });
  for (let k = 0; k < 4; k++) ev(T.wash0 + .3 + k * .3, "goutte", { v: .5 });
  // ------------------------------------------------ poussière
  for (let i = 0; i < 26; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: 0xb8ab94, transparent: true, opacity: 0, depthWrite: false })); s.renderOrder = 2; scene.add(s); puffSprites.push(s); }
  FLY.forEach((f, i) => { if (i % 6 === 2) puff(f.t1, SKIPTOP.x, SKIPTOP.y, SKIPTOP.z, 4, .5, .5); });
}

// position du jet : balaie le socle avant et la charpente de gauche à droite (9.0 → 10.4)
function nozzle(t) {
  const k = clamp((t - T.wash0) / (T.wash1 - T.wash0));
  const x = lerp(-1.7, 1.7, k), y = .7 + .9 * Math.sin(k * Math.PI * 3) ** 2;
  return { x, y, z: Z1 + 1.6, tx: x * .9, ty: y * .7, tz: Z1 - .1 };
}

// vieux panneau : penché (oscille), part à T.creak et s'abat vers l'avant à T.crash avec un rebond
function signPose(t) {
  const sw = .2 + .02 * Math.sin(t * 6);
  sign.position.set(OLDSIGN.x, 0, OLDSIGN.z);
  if (t < T.creak) { sign.rotation.set(.12, 0, sw); return; }
  const k = clamp((t - T.creak) / (T.crash - T.creak)), e = eIn(k);
  sign.rotation.set(lerp(.12, .45, e), 0, lerp(sw, Math.PI / 2 - .08, e));
  if (t > T.crash) sign.rotation.z -= Math.max(0, Math.sin((t - T.crash) * 16) * Math.exp(-(t - T.crash) * 8)) * .12;
}

// vieille porte : pend de travers, oscille, se décroche à T.creak et tombe à plat vers l'avant à T.crash
function doorPose(t) {
  const sw = .3 + .04 * Math.sin(t * 7);
  if (t < T.creak) { door.position.set(OPEN.w / 2 - .05, OPEN.h - .05, Z1 + .09); door.rotation.set(0, 0, sw); return; }
  const k = clamp((t - T.creak) / (T.crash - T.creak)), e = eIn(k);
  door.position.set(OPEN.w / 2 - .05 - .7 * e, lerp(OPEN.h - .05, .06, e), Z1 + .09 + 1.9 * e);
  door.rotation.set(-Math.PI / 2 * e, 0, lerp(sw, Math.PI / 2 + .25, e));
  if (t > T.crash) { const b = Math.max(0, Math.sin((t - T.crash) * 18) * Math.exp(-(t - T.crash) * 9)) * .06; door.position.y += b; }
}

export function update(t) {
  // pas d'état d'une image à l'autre : un objet re-parenté pour voler retrouve sa place si t < t0
  for (const f of FLY) if (t < f.t0 && f.o.parent !== f.par) { f.par.add(f.o); f.o.position.copy(f.lp); f.o.quaternion.copy(f.lq); f.o.scale.copy(f.s); }
  if (door && t < T.junk0 + 1) doorPose(t);
  if (sign && t < T.junk0 + 1) signPose(t);
  // objets qui volent vers la benne
  let landed = 0;
  for (const f of FLY) {
    if (t < f.t0) { f.o.visible = true; continue; }   // posé à sa place d'origine
    if (f.o.parent !== scene) { scene.attach(f.o); }
    const k = arc(_v, f.a, SKIPTOP.clone().add(f.off), f.t0, f.t1, f.h, t);
    f.o.position.copy(_v);
    f.o.quaternion.copy(f.q); f.o.rotateX(f.spin * k); f.o.rotateZ(f.spin2 * k);
    f.o.scale.copy(f.s).multiplyScalar(lerp(1, .55, k));
    f.o.visible = t < f.t1;
    if (t >= f.t1) landed++;
  }
  if (fill) fill.scale.y = Math.max(.01, Math.min(1, landed / Math.max(1, FLY.length)));
  if (fill) fill.position.y = .1 + .3 * fill.scale.y;
  // la benne part (glisse vers la gauche et sort de l'île)
  if (skipG) {
    const k = eIn(clamp((t - T.skip) / .9));
    skipG.position.set(SKIP.x - 6 * k, 0, SKIP.z + 1.5 * k); skipG.visible = k < 1;
  }
  // haute pression
  const on = t >= T.wash0 && t < T.wash1;
  gun.visible = on; spray.visible = on;
  if (on) {
    const n = nozzle(t);
    gun.position.set(n.x + .1, n.y, n.z + 1.1); gun.lookAt(n.tx, n.ty, n.tz);
    gun.rotateY(Math.PI);
    const a = V(n.x + .1, n.y + .07, n.z - .05), b = V(n.tx, n.ty, n.tz), d = b.clone().sub(a), Ld = d.length();
    spray.position.copy(a).addScaledVector(d, .5); spray.scale.set(1, Ld, 1);
    spray.quaternion.setFromUnitVectors(V(0, -1, 0), d.normalize());
    spraySprites.forEach((s, i) => {
      const ph = (t * 3 + hr(i, 7)) % 1;
      s.visible = true; s.position.set(n.tx + (hr(i, 1) - .5) * .6 * ph, n.ty + (hr(i, 2) - .2) * .6 * ph, n.tz + .15 + .4 * ph);
      s.scale.setScalar(.15 + .45 * ph); s.material.opacity = .55 * (1 - ph);
    });
  } else spraySprites.forEach(s => (s.visible = false));
  if (SH.plinthMat) SH.plinthMat.color.copy(PLINTH0).lerp(PLINTH1, sm(T.wash0, T.wash1, t));
  // poussière
  let j = 0;
  for (const p of puffs) {
    const age = t - p.t0;
    if (age < 0 || age > 1.6) continue;
    for (let i = 0; i < p.n && j < puffSprites.length; i++, j++) {
      const s = puffSprites[j], a = hr(i, p.t0) * Math.PI * 2, r = p.spread * eOut(clamp(age / 1.2)) * (.4 + .6 * hr(i, 9, p.t0));
      s.visible = true; s.material.color.setHex(p.col);
      s.position.set(p.x + Math.cos(a) * r, p.y + .1 + .5 * eOut(clamp(age / 1.6)) * hr(i, 4), p.z + Math.sin(a) * r * .6);
      s.scale.setScalar(p.size * (.5 + age));
      s.material.opacity = .7 * (1 - clamp(age / 1.6));
    }
  }
  for (; j < puffSprites.length; j++) puffSprites[j].visible = false;
}
