// Module m4_terrasse (35 → 46.6) : terrasse en bois, poêle (dedans) dont le conduit sort du toit et fume, tas de bûches,
// banc, tonneau-table, guirlande sur les rives du pignon (éteinte), couronne, lanterne, deux tasses fumantes.
import { THREE, scene, M, mk, box, cyl, group, jit, anim, ev, clamp, lerp, sm, eOut, eInOut, hr, R, setSeed, V, C } from "../core.js";
import { B, X0, X1, Z0, Z1, OV, SLOPE, gableY, OPEN, DECK, BENCH, BARREL, LOGS, TUB, LANTERN, STOVE, PIPE, OCULUS, COL, SH, T, softTex } from "./layout.js";

let smoke = [], steam = [], tubSteam = [], water, waterMat, tubLight;
const PIPE_TOP = V(PIPE.x, 0, PIPE.z);

export function build() {
  setSeed(75);
  const hm = [M(COL.honey), M(COL.honey2), M(0xd6a463)], dk = M(0x7a5532), iron = M(COL.iron, { roughness: .5, metalness: .4 });
  // ------------------------------------------------ terrasse : lambourdes puis lames (du mur vers l'avant)
  const dw = DECK.x1 - DECK.x0, nb = 9, bw = (DECK.z1 - DECK.z0) / nb;
  for (let i = 0; i < 3; i++) { const j = box(.1, DECK.y - .04, DECK.z1 - DECK.z0, dk, lerp(DECK.x0 + .2, DECK.x1 - .2, i / 2), (DECK.y - .04) / 2, (DECK.z0 + DECK.z1) / 2); anim(j, { in: T.deck0 + i * .12, kind: "drop", h: 1.2, d: .3 }); }
  ev(T.deck0 + .15, "poutre", { v: .6 });
  SH.deckBoards = [];
  for (let i = 0; i < nb; i++) {
    const z = DECK.z0 + bw * (i + .5);
    const m = box(dw, .04, bw - .02, hm[i % 3], (DECK.x0 + DECK.x1) / 2, DECK.y - .02, z);
    const t = T.deck0 + .45 + i * .16; anim(m, { in: t, kind: "slide", from: V(i % 2 ? 5 : -5, .3, 0), d: .28 });
    if (i % 2 === 0) ev(t + .2, "planche", { v: .7 }); SH.deckBoards.push(m);
  }
  const step = box(dw * .5, .04, .3, hm[1], 0, .1, DECK.z1 + .15); anim(step, { in: T.deck1 - .1, kind: "drop", h: 1, d: .3, sIn: "toc" });

  // ------------------------------------------------ poêle (à l'intérieur, visible par la baie) + tapis
  const rug = box(1.6, .015, 1.1, M(COL.rug), -.1, B.plinth + .01, -1.3); anim(rug, { in: T.stove - .3, kind: "pop", d: .3, sIn: "plaid", so: { v: .5 } });
  const st = group(STOVE.x, B.plinth, STOVE.z);
  box(.6, .6, .5, iron, 0, .45, 0, st);
  for (const [x, z] of [[-.25, -.2], [.25, -.2], [-.25, .2], [.25, .2]]) box(.05, .15, .05, iron, x, .075, z, st);
  const fireMat = M(0x2a1208, { emissive: 0xff7a2a, emissiveIntensity: 0 }); SH.fireMat = fireMat;
  box(.34, .26, .02, fireMat, 0, .45, .26, st);
  cyl(.08, .08, B.ridge - .9, 8, iron, 0, .75 + (B.ridge - .9) / 2, 0, st);
  anim(st, { in: T.stove, kind: "drop", h: 2.4, d: .45, sIn: "poele" });
  SH.stove = st;
  // conduit extérieur : sort du pan droit
  const roofY = B.ridge - Math.tan(SLOPE) * Math.abs(PIPE.x - B.x) + .06;
  const pipe = group(PIPE.x, roofY, PIPE.z);
  cyl(.09, .09, .9, 10, iron, 0, .45, 0, pipe); cyl(.15, .15, .05, 10, iron, 0, .95, 0, pipe); cyl(.17, .12, .08, 10, iron, 0, 1.02, 0, pipe);
  cyl(.16, .16, .05, 10, M(0x4a525b, { metalness: .4 }), 0, .02, 0, pipe);
  anim(pipe, { in: T.pipe, kind: "grow", d: .4, sIn: "tuyau" });
  PIPE_TOP.y = roofY + 1.06;
  const tex = softTex();
  for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: 0xe8e4de, transparent: true, opacity: 0, depthWrite: false })); s.renderOrder = 2; scene.add(s); smoke.push(s); }
  ev(T.smoke, "feu_on", { v: .6 });

  // ------------------------------------------------ tas de bûches contre le mur gauche
  const lm = [M(0x8a6440), M(0x9a7048), M(0x7a5636)], endM = M(0xd8b27a);
  let k = 0;
  const rows = [[5, .0], [4, .5], [3, 1.0]];
  rows.forEach(([n, yo], r) => {
    for (let i = 0; i < n; i++) {
      const z = LOGS.z - .9 + .36 * (i + r * .5) + .1, y = .17 + r * .3;
      const g = group(LOGS.x, y, z);
      const c = cyl(.15, .15, .9, 7, lm[(i + r) % 3], 0, 0, 0, g); // bûche couchée le long de x
      c.rotation.set(0, 0, Math.PI / 2);
      const e1 = cyl(.13, .13, .01, 7, endM, -.455, 0, 0, g); e1.rotation.z = Math.PI / 2;
      const t = T.logs0 + k * .11; anim(g, { in: t, kind: "drop", h: 1.6, d: .3 }); if (k % 2 === 0) ev(t + .1, "buches", { v: .6 });
      k++;
    }
  });
  SH.logTop = { x: LOGS.x, y: .17 + 2 * .3 + .15, z: LOGS.z - .9 + .36 * 2 + .1 };

  // ------------------------------------------------ banc et tonneau-table
  const bench = group(BENCH.x, DECK.y, BENCH.z);
  box(1.1, .06, .34, hm[0], 0, .42, 0, bench); box(1.1, .3, .05, hm[2], 0, .7, -.17, bench);
  for (const x of [-.45, .45]) { box(.07, .42, .3, dk, x, .21, 0, bench); }
  anim(bench, { in: T.bench, kind: "drop", h: 2, d: .4, sIn: "banc" });
  SH.bench = bench;
  const barrel = group(BARREL.x, DECK.y, BARREL.z);
  const bm = M(0x8a5a32);
  const bd = cyl(.28, .26, .62, 12, bm, 0, .31, 0, barrel);
  for (const y of [.1, .52]) cyl(.285, .285, .04, 12, iron, 0, y, 0, barrel);
  cyl(.26, .26, .02, 12, M(0xa06c3c), 0, .62, 0, barrel);
  anim(barrel, { in: T.barrel, kind: "drop", h: 2, d: .4, sIn: "douve", so: { v: .7 } });

  // ------------------------------------------------ bain chaud en bois (spa) : cuve en douelles, cerclages, marche ; l'eau monte et fume
  {
    const tub = group(TUB.x, DECK.y, TUB.z);
    const st = M(0x9a6a3e, { side: THREE.DoubleSide }), st2 = M(0x7e5530, { side: THREE.DoubleSide });
    const n = 22;
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, b = box(.17, TUB.h, .06, i % 2 ? st : st2, Math.sin(a) * TUB.r, TUB.h / 2, Math.cos(a) * TUB.r, tub);
      b.rotation.y = a;
    }
    cyl(TUB.r - .02, TUB.r - .02, .05, 22, st2, 0, .03, 0, tub);
    for (const y of [.14, TUB.h - .14]) { const hp = mk(new THREE.TorusGeometry(TUB.r + .035, .018, 5, 28), iron, 0, y, 0, tub); hp.rotation.x = Math.PI / 2; hp.castShadow = false; }
    const rim = mk(new THREE.TorusGeometry(TUB.r, .045, 5, 28), M(0xc08a52), 0, TUB.h, 0, tub); rim.rotation.x = Math.PI / 2;
    box(.5, .2, .3, st2, TUB.r * .55, .1, TUB.r + .2, tub).rotation.y = .5;
    anim(tub, { in: T.tub0, kind: "drop", h: 2.6, d: .5, sIn: "douve", so: { v: 1.0 } });
    waterMat = M(0x3f9fc4, { roughness: .15, metalness: .1, emissive: 0x2a9fd8, emissiveIntensity: 0, transparent: true, opacity: .92 });
    water = mk(new THREE.CircleGeometry(TUB.r - .05, 24), waterMat, TUB.x, DECK.y + .08, TUB.z); water.rotation.x = -Math.PI / 2; water.castShadow = false; water.visible = false;
    ev(T.fill0, "remplissage", { d: T.fill1 - T.fill0, v: .8 });
    ev(T.bubbles, "bulles_on", { v: .35 });
    tubLight = new THREE.PointLight(0x6fd0ff, 0, 3.2, 2); tubLight.position.set(TUB.x, DECK.y + .9, TUB.z); scene.add(tubLight);
    SH.tubWater = water;
  }
  for (let i = 0; i < 10; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })); s.renderOrder = 2; scene.add(s); tubSteam.push(s); }

  // ------------------------------------------------ guirlande sur les rives du pignon avant (éteinte ; m5 l'allume)
  SH.bulbMats = [];
  const wire = M(0x1a1a1a);
  const pts = [];
  const zF = Z1 + OV + .06, ov = OV / Math.cos(SLOPE);
  const eL = V(X0 - OV * Math.cos(SLOPE) + .05, B.hw - OV * Math.sin(SLOPE) - .12, zF), top = V(0, B.ridge - .14, zF), eR = V(-eL.x, eL.y, zF);
  const nB = 13;
  for (let i = 0; i <= nB; i++) pts.push(eL.clone().lerp(top, i / nB));
  for (let i = 1; i <= nB; i++) pts.push(top.clone().lerp(eR, i / nB));
  pts.forEach((p, i) => {
    const mat = M(0xf0e6c8, { emissive: COL.bulb, emissiveIntensity: 0, roughness: .4 }); SH.bulbMats.push(mat);
    const b = mk(new THREE.SphereGeometry(.05, 8, 6), mat, p.x, p.y - .06 - .03 * Math.sin(i * 1.3) ** 2, p.z); b.castShadow = false;
    const t = T.bulbs0 + i * (T.bulbs1 - T.bulbs0) / pts.length;
    anim(b, { in: t, kind: "pop", d: .2 }); if (i % 3 === 0) ev(t, "clips", { v: .5 });
    if (i < pts.length - 1) {
      const q = pts[i + 1], d = q.clone().sub(p), w = mk(new THREE.CylinderGeometry(.008, .008, d.length(), 4), wire, (p.x + q.x) / 2, (p.y + q.y) / 2 - .04, p.z);
      w.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); w.castShadow = false;
      anim(w, { in: t, kind: "pop", d: .2 });
    }
  });
  SH.bulbPts = pts;
  // ------------------------------------------------ couronne au-dessus de la baie
  const wr = group(0, 2.78, Z1 + .1);
  const gm = M(0x2f6a3a), gm2 = M(0x3d7d45);
  mk(new THREE.TorusGeometry(.26, .08, 6, 14), gm, 0, 0, 0, wr);
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; mk(new THREE.IcosahedronGeometry(.07, 0), i % 2 ? gm2 : gm, Math.cos(a) * .26, Math.sin(a) * .26, .05, wr); }
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + .4; mk(new THREE.SphereGeometry(.035, 6, 4), M(COL.red), Math.cos(a) * .3, Math.sin(a) * .3, .09, wr); }
  box(.16, .1, .04, M(COL.red), 0, -.27, .08, wr);
  anim(wr, { in: T.wreath, kind: "pop", d: .35, sIn: "couronne" });
  // ------------------------------------------------ lanterne sur un poteau, coin avant droit de la terrasse
  const lp = group(DECK.x1 - .15, DECK.y, DECK.z1 - .15);
  box(.09, 1.25, .09, dk, 0, .62, 0, lp);
  const lant = group(0, 1.25, 0, lp);
  box(.2, .03, .2, iron, 0, 0, 0, lant); box(.2, .03, .2, iron, 0, .3, 0, lant);
  for (const [x, z] of [[-.09, -.09], [.09, -.09], [-.09, .09], [.09, .09]]) box(.02, .3, .02, iron, x, .15, z, lant);
  const lm2 = M(0xfff1d0, { emissive: COL.amber, emissiveIntensity: 0, transparent: true, opacity: .85 }); SH.lanternMat = lm2;
  box(.15, .24, .15, lm2, 0, .15, 0, lant).castShadow = false;
  cyl(.0, .14, .12, 4, iron, 0, .37, 0, lant).rotation.y = Math.PI / 4;
  anim(lp, { in: T.lantern, kind: "grow", d: .35, sIn: "lanterne" });
  SH.lanternPos = V(DECK.x1 - .15, DECK.y + 1.4, DECK.z1 - .15);
  // ------------------------------------------------ deux tasses fumantes sur le tonneau
  const mugM = [M(0xc23b2f), M(0xf2ece0)];
  [[-.09, .03], [.1, -.04]].forEach(([x, z], i) => {
    const g = group(BARREL.x + x, DECK.y + .63, BARREL.z + z);
    cyl(.055, .05, .12, 10, mugM[i], 0, .06, 0, g); cyl(.045, .045, .005, 10, M(0x4a2a18), 0, .115, 0, g);
    const h = mk(new THREE.TorusGeometry(.035, .012, 4, 8), mugM[i], .065, .06, 0, g); h.castShadow = false;
    anim(g, { in: T.mugs + i * .3, kind: "drop", h: .8, d: .3, sIn: "tasse" });
  });
  for (let i = 0; i < 8; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })); s.renderOrder = 2; scene.add(s); steam.push(s); }
}

export function update(t) {
  // fumée du conduit : bouffées qui montent et dérivent (boucle de 3 s, fonction pure de t)
  const on = sm(T.smoke, T.smoke + 1.5, t), night = sm(48.8, 51, t);
  smoke.forEach((s, i) => {
    const ph = ((t - T.smoke) / 3 + i / smoke.length) % 1;
    s.visible = t > T.smoke && ph >= 0;
    s.position.set(PIPE_TOP.x + .5 * ph * ph + .05 * Math.sin(t * 2 + i), PIPE_TOP.y + 1.5 * ph, PIPE_TOP.z + .1 * Math.sin(i));
    s.scale.setScalar(.18 + .55 * ph);
    s.material.opacity = on * .5 * Math.sin(Math.PI * ph) * (1 - .45 * night);
    s.material.color.setHex(night > .5 ? 0x9aa0b4 : 0xe8e4de);
  });
  // bain : l'eau monte (fill0 → fill1), vapeur, lumière bleue la nuit
  const fk = sm(T.fill0, T.fill1, t), night2 = sm(48.8, 51, t);
  water.visible = t > T.fill0;
  water.position.y = DECK.y + .08 + fk * (TUB.h - .2);
  water.position.x = TUB.x + .008 * Math.sin(t * 7); waterMat.emissiveIntensity = .05 + 1.1 * night2;
  tubLight.intensity = 2.2 * night2;
  tubSteam.forEach((s, i) => {
    const ph = ((t - T.fill0) / 2.6 + i / tubSteam.length) % 1, a = i * 2.4;
    s.visible = t > T.fill0 + .8;
    s.position.set(TUB.x + Math.cos(a) * .3 + .1 * ph, water.position.y + .05 + .8 * ph, TUB.z + Math.sin(a) * .3);
    s.scale.setScalar(.2 + .45 * ph); s.material.opacity = .42 * sm(T.fill0 + .8, T.fill1, t) * Math.sin(Math.PI * ph);
  });
  // vapeur des tasses
  steam.forEach((s, i) => {
    const ph = ((t - T.mugs) / 1.6 + i / steam.length) % 1, mi = i % 2;
    s.visible = t > T.mugs + .4 + mi * .3;
    s.position.set(BARREL.x + (mi ? .1 : -.09) + .03 * Math.sin(t * 3 + i), DECK.y + .78 + .35 * ph, BARREL.z + (mi ? -.04 : .03));
    s.scale.setScalar(.05 + .12 * ph); s.material.opacity = .45 * Math.sin(Math.PI * ph);
  });
}
