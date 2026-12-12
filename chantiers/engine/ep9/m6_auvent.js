// Module m6_auvent (11 → 62.5) : le préau neuf de l'école (épisode 9 : + clocheton sur le faîtage, étagère à livres), à droite du bâtiment. Poteaux (11.2 → 12.1), longerons (12.3 → 12.7),
// toiture posée « bien solide » (13.45 → 13.75, rebond), bandeau blanc ; dessous : banc + plaids (T.bench) ;
// enseigne « LIVRES » posée sur le bandeau (41.6) et allumée en néon à T.glow (53.4).
import { THREE, scene, M, mk, box, cyl, group, anim, ev, clamp, lerp, sm, eOut, hr, R, setSeed, V, C } from "../core.js";
import { CAN, COL, SH, T, pointLight } from "./layout.js";

let signMat, signLight, neonMat;

function signTexture() {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 256; const g = c.getContext("2d");
  g.fillStyle = "#2a1c14"; g.fillRect(0, 0, 1024, 256);
  g.strokeStyle = "#f2ece0"; g.lineWidth = 14; g.strokeRect(10, 10, 1004, 236);
  g.font = "900 190px Inter, Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillStyle = "#ffd28a"; g.font = "900 150px Inter, Arial, sans-serif"; g.fillText("LIVRES", 512, 140);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function build() {
  setSeed(78);
  const wd = [M(COL.beam), M(COL.beam2)], wt = M(COL.trim), roofM = M(COL.roof, { roughness: .55, metalness: .35 });
  const H = CAN.h, cx = (CAN.x0 + CAN.x1) / 2, cz = (CAN.z0 + CAN.z1) / 2, w = CAN.x1 - CAN.x0, d = CAN.z1 - CAN.z0;
  // poteaux
  const posts = [[CAN.x1 - .12, CAN.z1 - .12], [CAN.x1 - .12, CAN.z0 + .12], [CAN.x0 + .1, CAN.z1 - .12], [CAN.x0 + .1, CAN.z0 + .12], [CAN.x1 - .12, cz]];
  posts.forEach(([x, z], i) => {
    const m = box(.14, H, .14, wd[i % 2], x, H / 2, z); m.geometry.translate(0, 0, 0);
    const g = group(x, 0, z); scene.remove(m); g.add(m); m.position.set(0, H / 2, 0);
    anim(g, { in: T.frame0 + .2 + i * .18, kind: "grow", d: .3, sIn: "poutre", so: { v: .55 } });
  });
  // longerons
  for (const x of [CAN.x0 + .1, CAN.x1 - .12]) {
    const m = box(.16, .18, d, wd[0], x, H - .09, cz);
    anim(m, { in: T.frame0 + 1.3 + (x > cx ? .2 : 0), kind: "drop", h: 1.8, d: .4, sIn: "poutre", so: { v: .7 } });
  }
  // toiture : un seul bloc qui se pose et rebondit (13.75)
  const top = group(cx, H, cz);
  box(w + .3, .1, d + .3, roofM, 0, .05, 0, top);
  for (let i = 0; i < 7; i++) box(.16, .1, d + .1, wd[1], -w / 2 + .1 + i * (w - .2) / 6, -.06, 0, top);
  box(w + .34, .28, .08, wt, 0, .0, d / 2 + .17, top);                // bandeau avant
  box(.08, .28, d + .34, wt, w / 2 + .17, .0, 0, top);                 // bandeau côté
  SH.canopyTop = top;
  anim(top, { in: 13.45, kind: "drop", h: 3.0, d: .5 });
  ev(13.62, "poutre", { v: .9 });
  // banc sous l'auvent, contre le mur du bâtiment, avec deux plaids
  const hm = [M(COL.honey), M(COL.honey2)], dk = M(0x7a5532);
  const bench = group(CAN.x0 + .38, 0, cz - .2); bench.rotation.y = Math.PI / 2;
  box(1.5, .06, .36, hm[0], 0, .42, 0, bench); box(1.5, .3, .05, hm[1], 0, .72, -.18, bench);
  for (const x of [-.65, .65]) box(.07, .42, .3, dk, x, .21, 0, bench);
  anim(bench, { in: T.deck1 + .2, kind: "drop", h: 2, d: .4, sIn: "banc" });
  const pl = [M(0xb8392e), M(0x2f6a40), M(0xe0c48a)];
  [[-.4, 0], [.35, 1], [.05, 2]].forEach(([x, k], i) => {
    const p = box(.42, .07, .32, pl[k], x, .49 + (i === 2 ? .07 : 0), .01, bench); p.rotation.y = R(-.2, .2);
    anim(p, { in: T.deck1 + .7 + i * .25, kind: "drop", h: 1.2, d: .3, sIn: "plaid", so: { v: .6 } });
  });
  // petite table + deux chocolats chauds sous l'auvent
  const tb = group(CAN.x0 + 1.05, 0, cz - .2);
  cyl(.3, .3, .04, 14, hm[0], 0, .62, 0, tb); cyl(.04, .05, .6, 8, M(COL.iron), 0, .3, 0, tb); cyl(.2, .2, .03, 12, M(COL.iron), 0, .015, 0, tb);
  anim(tb, { in: T.deck1 + 1.5, kind: "drop", h: 2, d: .4, sIn: "toc" });
  // enseigne LIVRES sur le bandeau avant
  const tex = signTexture();
  signMat = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffd28a, emissiveIntensity: 0, roughness: .6 });
  const sg = group(cx, H + .32, CAN.z1 + .22);
  const pane = mk(new THREE.PlaneGeometry(1.5, .38), signMat, 0, 0, .03, sg); pane.castShadow = false;
  box(1.56, .44, .05, M(0x1d1410), 0, 0, 0, sg);
  for (const x of [-.55, .55]) box(.04, .2, .04, M(COL.iron), x, -.25, -.02, sg);
  anim(sg, { in: 47.9, kind: "drop", h: 1.6, d: .4, sIn: "clac", so: { v: .8 } });
  signLight = pointLight(scene, 0xffc070, cx, H + .3, CAN.z1 + .8, 4, 1.8);
  // petites appliques sous l'auvent
  neonMat = M(0xfff1d0, { emissive: 0xffb060, emissiveIntensity: 0 });
  for (const z of [CAN.z0 + .6, cz, CAN.z1 - .5]) { const b = mk(new THREE.SphereGeometry(.06, 8, 6), neonMat, cx, H - .12, z); b.castShadow = false; anim(b, { in: T.bulbs0 + .3, kind: "pop", d: .2 }); }
  ev(T.glow - .05, "interrupteur", { v: .7 });
  [0, .12, .3].forEach((dt, i) => ev(T.glow + dt, "ampoule", { f: 1100 + 200 * i, v: .5 }));

  // grande étagère à livres sous le préau, contre le poteau du fond (épisode 9)
  {
    const sh = group(CAN.x1 - .35, 0, CAN.z0 + .55); sh.rotation.y = -Math.PI / 2;
    const fr = M(COL.honey2);
    box(1.2, 1.6, .06, fr, 0, .8, -.16, sh); for (const x of [-.58, .58]) box(.05, 1.6, .34, fr, x, .8, 0, sh);
    const bc = [0xb8392e, 0x2f6a40, 0xe0c48a, 0x2f4f8a, 0x8a5a2a, 0xd9a43a];
    for (let r = 0; r < 4; r++) {
      box(1.16, .04, .32, fr, 0, .1 + r * .4, 0, sh);
      let x = -.52; let k = 0;
      while (x < .5) { const w = .04 + R(0, .04), h = .24 + R(0, .1); const b = box(w, h, .24, M(bc[(r * 3 + k++) % bc.length]), x + w / 2, .12 + r * .4 + h / 2, .02, sh); b.castShadow = false; x += w + .01; }
    }
    anim(sh, { in: T.deck1 + 1.0, kind: "drop", h: 2.2, d: .45, sIn: "toc", so: { v: .7 } });
  }
  // clocheton de l'école sur le faîtage avant, avec sa cloche (posé après le toit neuf)
  {
    const cg = group(0, 4.2, -.1);
    const wt2 = M(COL.trim), rf = M(COL.roof2, { roughness: .55, metalness: .35 });
    for (const [x, z] of [[-.22, -.22], [.22, -.22], [-.22, .22], [.22, .22]]) box(.06, .6, .06, wt2, x, .3, z, cg);
    box(.56, .06, .56, wt2, 0, .02, 0, cg);
    const cap = mk(new THREE.ConeGeometry(.45, .45, 4), rf, 0, .82, 0, cg); cap.rotation.y = Math.PI / 4;
    const bell = mk(new THREE.CylinderGeometry(.07, .15, .22, 12, 1, true), M(0xc9a040, { metalness: .7, roughness: .35, side: THREE.DoubleSide }), 0, .42, 0, cg);
    SH.bell = bell;
    anim(cg, { in: T.roofN1 + .2, kind: "drop", h: 2.5, d: .45, sIn: "poutre", so: { v: .8 } });
    ev(T.roofN1 + .7, "carillon", { n: 2, v: .8 });
  }
}
