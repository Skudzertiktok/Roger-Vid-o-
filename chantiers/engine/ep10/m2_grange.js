// Module m2_grange — charpente (présente dès 0, penchée et noircie ; lavée par m1 ; poutres neuves et redressée 11 → 14),
// bardage en bois naturel planche par planche (14.2 → 17.4), toit neuf en tôle anthracite, faîtière, rives blanches (17.6 → 21.2).
import { THREE, scene, M, mk, box, group, jit, anim, ev, clamp, lerp, sm, eOut, eInOut, hr, R, setSeed, V, C } from "../core.js";
import { B, X0, X1, Z0, Z1, OV, SLOPE, RAFTER, gableY, OPEN, OCULUS, COL, SH, T } from "./layout.js";

const OLDC = C(COL.oldDark), WASHC = C(0x8e7458), NEWC = C(COL.beam), NEWC2 = C(COL.beam2);
let frame = [];          // { mesh, mat, k0 } : poutres d'origine (recolorées)
const S = .14;           // section des poutres

function beam(a, b, mat, parent, s = S) {   // poutre de a à b (Vector3, repère du groupe parent)
  const d = b.clone().sub(a), L = d.length();
  const m = mk(new THREE.BoxGeometry(s, L, s), mat, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, parent);
  m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  return m;
}
// Groupe d'un pan de toit : origine au faîtage, +x·s descend vers l'égout, y = normale, z le long de la grange.
export function roofGroup(s, parent) {
  const g = group(B.x, B.ridge, 0, parent); g.rotation.z = -s * SLOPE; return g;
}

export function build() {
  setSeed(72);
  const P = SH.lean || scene;
  // ------------------------------------------------ charpente d'origine (un matériau par poutre : recoloration en vague)
  const ix = B.w / 2 - S / 2, zb = Z0 + S / 2, zf = Z1 - S / 2;
  const posts = [[-ix, zb], [ix, zb], [-ix, B.z], [ix, B.z], [-ix, zf], [ix, zf], [-OPEN.w / 2 - S / 2, zf], [OPEN.w / 2 + S / 2, zf], [0, zb]];
  const add = (a, b, k0) => { const mat = M(COL.oldDark); const m = beam(a, b, mat, P); frame.push({ mesh: m, mat, k0 }); return m; };
  posts.forEach(([x, z], i) => add(V(x, B.plinth, z), V(x, x === 0 ? B.ridge - .1 : (Math.abs(x) < 1.2 ? gableY(x) - .1 : B.hw), z), i * .05));
  for (const s of [-1, 1]) add(V(s * ix, B.hw - S / 2, Z0), V(s * ix, B.hw - S / 2, Z1), .5);                  // sablières
  for (const z of [zb, zf]) add(V(-ix - .05, B.hw - S / 2, z), V(ix + .05, B.hw - S / 2, z), .55);             // entraits des pignons
  add(V(-OPEN.w / 2 - S, OPEN.h + S / 2, zf), V(OPEN.w / 2 + S, OPEN.h + S / 2, zf), .6);                       // linteau
  const zs = [Z0 + S / 2, Z0 + .85, B.z, B.z + .85, Z1 - S / 2];
  zs.forEach((z, i) => { for (const s of [-1, 1]) add(V(s * (B.w / 2 + OV * Math.cos(SLOPE)), B.hw - OV * Math.sin(SLOPE) - .08, z), V(0, B.ridge - .08, z), .7 + i * .06); });   // chevrons
  add(V(0, B.ridge - .1, Z0 - OV), V(0, B.ridge - .1, Z1 + OV), .95);                                          // faîtière
  for (const s of [-1, 1]) add(V(s * B.w / 4, (B.hw + B.ridge) / 2 - .12, Z0 - OV), V(s * B.w / 4, (B.hw + B.ridge) / 2 - .12, Z1 + OV), 1.0);   // pannes
  // contreventements neufs (tombent pendant T.frame0 → T.frame0 + 1.4)
  const nb = M(COL.beam);
  const braces = [[V(-ix, .9, B.z - .05), V(-ix, B.hw - .2, Z0 + .3)], [V(ix, .9, B.z - .05), V(ix, B.hw - .2, Z0 + .3)],
    [V(-ix, .9, B.z + .05), V(-ix, B.hw - .2, Z1 - .3)], [V(ix, .9, B.z + .05), V(ix, B.hw - .2, Z1 - .3)]];
  braces.forEach(([a, b], i) => { const m = beam(a, b, nb, P, .1); anim(m, { in: T.frame0 + .3 + i * .3, kind: "drop", h: 2.2, d: .4, sIn: "poutre", so: { v: .6 } }); });
  ev(T.frame0 + .05, "ponceuse", { d: 1.4, v: .5 });
  ev(12.95, "craque", { v: .8 }); ev(13.8, "clac", { v: 1.0 });

  // ------------------------------------------------ bardage rouge (planches verticales) + couvre-joints
  const red = [M(COL.falun), M(COL.falun2), M(0xbd8550)];
  const bw = .2, th = .045, off = .025;
  let n = 0;
  const T0 = T.clad0, T1 = T.clad1 - .5;
  const front = [], sides = [];
  for (let x = X0 + bw / 2; x < X1 - .01; x += bw) {
    const top = gableY(x) - .03;
    if (Math.abs(x) < OPEN.w / 2 + .02) { if (top - OPEN.h > .05) front.push([x, OPEN.h + .02, top]); }
    else front.push([x, B.plinth, top]);
  }
  for (let z = Z1 - bw / 2; z > Z0; z -= bw) sides.push(z);
  const nTot = front.length + sides.length;
  const tOf = i => T0 + (T1 - T0) * i / nTot;
  front.forEach(([x, y0, y1], i) => {
    const m = mk(new THREE.BoxGeometry(bw - .012, y1 - y0, th), red[i % 3], x, (y0 + y1) / 2, Z1 + off);
    const t = tOf(i); anim(m, { in: t, kind: "drop", h: 1.4, d: .32 }); if (i % 2 === 0) ev(t + .12, "bardeau_pose", { v: .8 });
  });
  sides.forEach((z, i) => {
    for (const s of [-1, 1]) {
      const m = mk(new THREE.BoxGeometry(th, B.hw - B.plinth - .02, bw - .012), red[(i + (s > 0)) % 3], s * (B.w / 2 + off), (B.hw + B.plinth) / 2, z);
      anim(m, { in: tOf(front.length + i) + (s > 0 ? .05 : 0), kind: "drop", h: 1.4, d: .32 });
    }
    if (i % 2 === 0) ev(tOf(front.length + i) + .12, "bardeau_pose", { v: .7 });
  });
  { // pignon arrière : un seul panneau
    const sh = new THREE.Shape(); sh.moveTo(X0, B.plinth); sh.lineTo(X1, B.plinth); sh.lineTo(X1, B.hw); sh.lineTo(0, B.ridge); sh.lineTo(X0, B.hw); sh.closePath();
    const m = mk(new THREE.ExtrudeGeometry(sh, { depth: th, bevelEnabled: false }), red[0], 0, 0, Z0 - off - th);
    anim(m, { in: T1, kind: "pop", d: .3 });
  }
  // rives et chambranles blancs (pignon avant) + œil-de-bœuf
  const wt = M(COL.trim);
  const corners = [];
  for (const s of [-1, 1]) {
    corners.push(mk(new THREE.BoxGeometry(.12, B.hw - B.plinth, .12), wt, s * (B.w / 2 + .02), (B.hw + B.plinth) / 2, Z1 + .03));
    corners.push(mk(new THREE.BoxGeometry(.12, B.hw - B.plinth, .12), wt, s * (B.w / 2 + .02), (B.hw + B.plinth) / 2, Z0 - .03));
  }
  corners.forEach((m, i) => anim(m, { in: T.clad1 - .35 + i * .05, kind: "grow", d: .35 }));
  ev(T.clad1 - .3, "clac", { v: .6 });
  const ring = mk(new THREE.TorusGeometry(OCULUS.r, .055, 6, 16), wt, 0, OCULUS.y, Z1 + .08);
  const oc = mk(new THREE.CircleGeometry(OCULUS.r, 16), M(COL.glass, { roughness: .15, metalness: .3 }), 0, OCULUS.y, Z1 + .075);
  const cross1 = mk(new THREE.BoxGeometry(OCULUS.r * 2, .03, .03), wt, 0, OCULUS.y, Z1 + .085), cross2 = mk(new THREE.BoxGeometry(.03, OCULUS.r * 2, .03), wt, 0, OCULUS.y, Z1 + .085);
  [ring, oc, cross1, cross2].forEach(m => anim(m, { in: T.clad1 - .2, kind: "pop", d: .35 }));
  SH.oculusMat = oc.material;
  ev(T.clad1 - .15, "vitre", { f: 1400, v: .6 });

  // ------------------------------------------------ toit neuf (tôle à joint debout anthracite)
  const L = RAFTER + OV, pw = .5, nP = Math.round((B.d + 2 * OV) / pw);
  const roofM = [M(COL.roof, { roughness: .55, metalness: .35 }), M(COL.roof2, { roughness: .55, metalness: .35 })];
  const ribM = M(0x4a525b, { roughness: .5, metalness: .4 });
  SH.roofSides = [];
  for (const s of [-1, 1]) {
    const g = roofGroup(s, scene); SH.roofSides.push(g);
    for (let i = 0; i < nP; i++) {
      const z = Z0 - OV + pw * (i + .5);
      const p = group(s * L / 2, .05, z, g);
      mk(new THREE.BoxGeometry(L, .035, pw - .006), roofM[i % 2], 0, 0, 0, p);
      mk(new THREE.BoxGeometry(L, .06, .03), ribM, 0, .03, pw / 2 - .02, p).castShadow = false;
      const k = s < 0 ? i : nP - 1 - i;
      const t = T.roofN0 + .1 + k * .38 + (s > 0 ? .19 : 0);
      anim(p, { in: t, kind: "slide", from: V(-s * 1.6, .9, 0), d: .32 });
      ev(t + .26, "tole", { v: .55 });
    }
  }
  // faîtière et rives blanches
  const cap = mk(new THREE.BoxGeometry(.34, .08, B.d + 2 * OV + .04), M(COL.roof2, { roughness: .5, metalness: .35 }), 0, B.ridge + .09, B.z);
  anim(cap, { in: T.roofN1 - .4, kind: "slide", from: V(0, 0, 4.5), d: .5, sIn: "zinc" });
  for (const z of [Z1 + OV + .02, Z0 - OV - .02]) for (const s of [-1, 1]) {
    const g = roofGroup(s, scene); g.position.z = z;
    const f = mk(new THREE.BoxGeometry(L + .05, .16, .05), wt, s * L / 2, -.02, 0, g);
    anim(f, { in: T.roofN1 - .1 + (z > 0 ? 0 : .1) + (s > 0 ? .08 : 0), kind: "pop", d: .3 });
  }
  ev(T.roofN1 - .05, "clac", { v: .7 });
}

export function update(t) {
  // charpente : noircie, lavée (m1, 9.0 → 10.4), puis bois neuf en vague (11.0 → 12.4)
  const wash = sm(T.wash0, T.wash1, t);
  for (const f of frame) {
    const k = sm(T.frame0 + f.k0, T.frame0 + f.k0 + .45, t);
    f.mat.color.copy(OLDC).lerp(WASHC, wash).lerp(f.k0 * 7 % 1 > .5 ? NEWC2 : NEWC, k);
  }
}
