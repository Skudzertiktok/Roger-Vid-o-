// Module m7_lac (épisode 14) : l'étang devant le hangar (vase verdâtre au début, eau claire après le nettoyage 10.6 → 11.8),
// roseaux, ponton en bois depuis la terrasse (lames posées 37.2 → 38.6), barque qui tombe à l'eau (40.9) et se balance,
// reflets dorés au coucher du soleil puis lueur bleutée la nuit.
import { THREE, scene, M, mk, box, cyl, group, jit, anim, ev, clamp, lerp, sm, eOut, R, setSeed, V, C } from "../core.js";
import { DECK, POND, COL, SH, T } from "./layout.js";

let waterMat, water, boat, ripples = [];
const MURK = C(0x5c5a36), CLEAR = C(0x3e8fbf), DUSK = C(0xd08a5a), NIGHT = C(0x1c3a66);

export function build() {
  setSeed(147);
  // eau : disque elliptique légèrement au-dessus de la pelouse, bord de galets
  waterMat = M(0x5c5a36, { roughness: .15, metalness: .1, emissive: 0x2a5a8a, emissiveIntensity: 0 });
  water = mk(new THREE.CircleGeometry(1, 40), waterMat, POND.x, .03, POND.z); water.rotation.x = -Math.PI / 2;
  water.scale.set(POND.rx, POND.rz, 1); water.castShadow = false; water.receiveShadow = true;
  const bank = M(0x7d7468);
  for (let i = 0; i < 30; i++) {
    const a = i / 30 * Math.PI * 2 + R(-.05, .05), s = R(.09, .17);
    const m = mk(jit(new THREE.IcosahedronGeometry(s, 0), .03), bank, POND.x + Math.cos(a) * (POND.rx + .05), .02, POND.z + Math.sin(a) * (POND.rz + .05));
    m.scale.y = .55;
  }
  // roseaux (côté gauche et fond de l'étang)
  const reed = M(0x6f8a3e), cat = M(0x6a4a2a);
  for (let i = 0; i < 22; i++) {
    const a = R(2.2, 4.4), k = R(.85, 1.05), h = R(.45, .8);
    const x = POND.x + Math.cos(a) * POND.rx * k, z = POND.z + Math.sin(a) * POND.rz * k;
    const c = mk(new THREE.CylinderGeometry(.012, .018, h, 4), reed, x, h / 2, z); c.rotation.set(R(-.15, .15), 0, R(-.15, .15)); c.castShadow = false;
    if (i % 3 === 0) { const t = mk(new THREE.CylinderGeometry(.03, .03, .12, 5), cat, x, h + .02, z); t.castShadow = false; }
  }
  // ponton : 2 paires de pieux, longerons, 8 lames (de la terrasse vers l'étang)
  const wd = [M(COL.honey), M(COL.honey2), M(0xd6a463)], dk = M(0x7a5532);
  const x0 = POND.dockX, z0 = DECK.z1 - .05, z1 = POND.z + .35, w = .62, y = DECK.y;
  for (const [px, pz] of [[x0 - w / 2 + .05, z1 - .1], [x0 + w / 2 - .05, z1 - .1], [x0 - w / 2 + .05, (z0 + z1) / 2], [x0 + w / 2 - .05, (z0 + z1) / 2]]) {
    const p = cyl(.045, .05, y + .25, 6, dk, px, (y + .25) / 2 - .1, pz); anim(p, { in: T.deck1 + .1, kind: "grow", d: .3 });
  }
  for (const s of [-1, 1]) { const l = box(.08, .06, z1 - z0, dk, x0 + s * (w / 2 - .06), y - .07, (z0 + z1) / 2); anim(l, { in: T.deck1 + .3, kind: "drop", h: .8, d: .3, sIn: "poutre", so: { v: .5 } }); }
  const nb = 8, bw = (z1 - z0) / nb;
  for (let i = 0; i < nb; i++) {
    const m = box(w, .04, bw - .02, wd[i % 3], x0, y - .02, z0 + bw * (i + .5));
    anim(m, { in: T.deck1 + .5 + i * .14, kind: "slide", from: V(i % 2 ? 3 : -3, .3, 0), d: .25 });
    if (i % 2 === 0) ev(T.deck1 + .7 + i * .14, "planche", { v: .5 });
  }
  // barque en bois (coque en V faite de planches), amarrée à côté du ponton
  boat = group(POND.boatX, 0, POND.boatZ); boat.rotation.y = .35;
  const hullA = M(0x2f6a8a), hullB = M(0xf2ece0), seat = M(COL.honey);
  const L = 1.25, Wb = .46;
  box(L * .8, .04, Wb * .55, hullA, 0, .02, 0, boat);
  for (const s of [-1, 1]) {
    const side = box(L * .85, .2, .035, hullA, 0, .11, s * Wb * .42, boat); side.rotation.x = s * .35;
    const st = box(L * .85, .035, .04, hullB, 0, .22, s * Wb * .48, boat);
  }
  const bow = box(.04, .2, Wb * .8, hullA, L * .43, .11, 0, boat); bow.rotation.z = -.5;
  const stern = box(.04, .2, Wb * .85, hullA, -L * .43, .11, 0, boat); stern.rotation.z = .3;
  box(.12, .03, Wb * .8, seat, .1, .16, 0, boat); box(.12, .03, Wb * .8, seat, -.32, .16, 0, boat);
  const oar = M(0xb07d42);
  for (const s of [-1, 1]) { const o = box(.9, .025, .04, oar, -.05, .2, s * .12, boat); o.rotation.y = s * .12; }
  anim(boat, { in: T.barrel + .7, kind: "drop", h: 1.6, d: .5, sIn: "planche", so: { v: .8 } });
  // ronds dans l'eau autour de la barque
  const rm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false });
  for (let i = 0; i < 3; i++) { const r = mk(new THREE.RingGeometry(.9, 1, 32), rm.clone(), POND.boatX, .035, POND.boatZ); r.rotation.x = -Math.PI / 2; r.castShadow = false; ripples.push(r); }
}

export function update(t) {
  const clean = sm(10.6, 11.8, t), dusk = sm(45, 47.5, t) * (1 - sm(48.8, 51, t)), night = sm(48.8, 51, t);
  waterMat.color.copy(MURK.clone().lerp(CLEAR, clean).lerp(DUSK, dusk * .6).lerp(NIGHT, night));
  waterMat.emissiveIntensity = .5 * night;
  water.position.y = .03 + .004 * Math.sin(t * 1.7);
  if (t > T.barrel + .7) { boat.position.y += .012 * Math.sin(t * 1.9); boat.rotation.z = .03 * Math.sin(t * 1.4); }
  ripples.forEach((r, i) => {
    const ph = ((t - T.barrel - .5) / 2.4 + i / 3) % 1;
    const on = t > T.barrel + .5 ? 1 : 0;
    r.scale.setScalar(.25 + 1.1 * ph); r.material.opacity = on * .35 * (1 - ph) * (1 - .6 * night);
  });
}
