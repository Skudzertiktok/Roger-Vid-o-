// Module m3_baie (21.6 → 35) : rail de la porte coulissante, encadrement blanc, baie vitrée géante qui descend et se pose
// (HÉROS 1, 27.0), les deux vantaux en bois miel s'accrochent au rail, puis la porte coulissante s'ouvre (HÉROS 2, 32.4 → 34.0).
import { THREE, scene, M, mk, box, cyl, group, anim, ev, clamp, lerp, sm, eOut, eInOut, backOut, hr, R, setSeed, V, C } from "../core.js";
import { B, Z1, OPEN, RAIL, LEAF, COL, SH, T } from "./layout.js";

let bay, straps, glint, leaves = [], rollers = [];
const HB = OPEN.h - B.plinth;               // hauteur de la baie
const XOPEN = OPEN.w / 2 + LEAF.w / 2 - .02; // centre d'un vantail ouvert

export function build() {
  setSeed(74);
  const iron = M(COL.iron, { roughness: .5, metalness: .5 }), wt = M(COL.trim);
  // ------------------------------------------------ rail + pattes
  const rail = group(0, RAIL.y, RAIL.z);
  box(RAIL.x1 - RAIL.x0, .06, .05, iron, (RAIL.x0 + RAIL.x1) / 2, 0, 0, rail);
  for (let x = RAIL.x0 + .1; x < RAIL.x1; x += .6) box(.05, .1, .14, iron, x, 0, -.06, rail);
  anim(rail, { in: T.rail, kind: "slide", from: V(-4.5, 0, 0), d: .45, sIn: "clac", so: { v: .8 } });
  ev(T.rail + .55, "cliquet", { v: .7 });
  // ------------------------------------------------ encadrement blanc de l'ouverture
  const jl = box(.12, HB + .12, .1, wt, -OPEN.w / 2 - .06, B.plinth + HB / 2 + .06, Z1 + .05);
  const jr = box(.12, HB + .12, .1, wt, OPEN.w / 2 + .06, B.plinth + HB / 2 + .06, Z1 + .05);
  const hd = box(OPEN.w + .36, .12, .1, wt, 0, OPEN.h + .07, Z1 + .05);
  [jl, jr].forEach((m, i) => anim(m, { in: T.trim + i * .2, kind: "grow", d: .35, sIn: "clac", so: { v: .55 } }));
  anim(hd, { in: T.trim + .45, kind: "drop", h: 1.5, d: .4, sIn: "clac", so: { v: .7 } });

  // ------------------------------------------------ la baie vitrée géante (cadre anthracite + 6 vitres)
  bay = group(0, B.plinth, Z1 - .01);
  const fr = M(COL.frameDark, { roughness: .45, metalness: .3 });
  const glassMat = M(COL.glass, { roughness: .08, metalness: .55, transparent: true, opacity: .55, emissive: 0x000000 });
  SH.glassMat = glassMat;
  const w = OPEN.w, f = .07;
  box(w, f, .09, fr, 0, f / 2, 0, bay); box(w, f, .09, fr, 0, HB - f / 2, 0, bay);
  box(f, HB, .09, fr, -w / 2 + f / 2, HB / 2, 0, bay); box(f, HB, .09, fr, w / 2 - f / 2, HB / 2, 0, bay);
  for (const x of [-w / 6, w / 6]) box(.045, HB, .08, fr, x, HB / 2, .005, bay);
  box(w, .045, .08, fr, 0, HB * .72, .005, bay);
  const pane = mk(new THREE.PlaneGeometry(w - .1, HB - .1), glassMat, 0, HB / 2, 0, bay); pane.castShadow = false; pane.receiveShadow = false;
  bay.traverse(o => { if (o.isMesh) o.castShadow = false; });
  // sangles de levage (montent hors champ) + ventouses
  straps = group(0, 0, 0, bay);
  for (const x of [-.55, .55]) {
    box(.05, 6, .02, M(0xe8a23a), x, HB + 3, .07, straps);
    cyl(.09, .09, .04, 10, M(0x333333), x, HB - .25, .07, straps).rotation.x = Math.PI / 2;
  }
  // reflet qui balaie la vitre
  glint = mk(new THREE.PlaneGeometry(.35, HB * 1.6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false,
    clippingPlanes: [new THREE.Plane(V(1, 0, 0), w / 2 - .06), new THREE.Plane(V(-1, 0, 0), w / 2 - .06), new THREE.Plane(V(0, 1, 0), -B.plinth - .06), new THREE.Plane(V(0, -1, 0), B.plinth + HB - .06)] }), 0, B.plinth + HB / 2, Z1 + .05);
  glint.rotation.z = -.5; glint.castShadow = false; glint.renderOrder = 2;
  ev(T.bay0, "treuil", { v: .5 }); ev(T.bay0 + .1, "cliquet", { v: .5 });
  ev(T.bayIn - .05, "baie"); ev(T.glint, "brillance", { v: .7 });
  ev(T.bayIn + .6, "pop", { v: .5 }); ev(T.bayIn + .75, "pop", { v: .45 });   // ventouses qui lâchent

  // ------------------------------------------------ les deux vantaux (planches miel, écharpe, roulettes)
  const hm = [M(COL.honey), M(COL.honey2), M(0xd29f5c)], hb = M(0x9a6a38);
  for (const s of [-1, 1]) {
    const g = group(0, 0, RAIL.z + .07); const L = group(0, 0, 0, g);
    const nb = 5, bw = LEAF.w / nb;
    for (let k = 0; k < nb; k++) box(bw - .01, LEAF.h, .05, hm[(k + (s > 0)) % 3], -LEAF.w / 2 + bw * (k + .5), LEAF.h / 2, 0, L);
    for (const y of [.18, LEAF.h / 2, LEAF.h - .18]) box(LEAF.w, .13, .04, hb, 0, y, .04, L);
    const br = box(.12, Math.hypot(LEAF.w - .1, LEAF.h / 2 - .36), .04, hb, 0, LEAF.h * .25 + .05, .045, L); br.rotation.z = Math.atan2(LEAF.w - .1, LEAF.h / 2 - .36) * s;
    const br2 = box(.12, Math.hypot(LEAF.w - .1, LEAF.h / 2 - .36), .04, hb, 0, LEAF.h * .75 - .05, .045, L); br2.rotation.z = Math.atan2(LEAF.w - .1, LEAF.h / 2 - .36) * s;
    box(.04, .5, .05, iron, -s * (LEAF.w / 2 - .12), LEAF.h * .5, .09, L);    // poignée
    for (const x of [-LEAF.w / 3, LEAF.w / 3]) {
      box(.05, .3, .03, iron, x, LEAF.h + .1, -.04, L);
      const r = cyl(.07, .07, .04, 12, iron, x, LEAF.h + .2, -.07, L); r.rotation.x = Math.PI / 2; rollers.push({ r, s });
    }
    L.traverse(o => { if (o.isMesh) { o.castShadow = true; } });
    g.position.y = RAIL.y - LEAF.h - .2;
    leaves.push({ g, s, t: s < 0 ? T.leafL : T.leafR });
    ev((s < 0 ? T.leafL : T.leafR) + .35, "clac", { v: .9 });
    ev((s < 0 ? T.leafL : T.leafR) + .45, "porte", { v: .5 });
  }
  ev(T.slide0 - .25, "loquet", { v: .8 });
  ev(T.slide0, "coulisse", { d: +(T.slide1 - T.slide0).toFixed(2) });
}

// ouverture : 0 fermé → 1 ouvert, glisse puis amorti doux en fin de course
export function slideK(t) {
  const u = clamp((t - T.slide0) / (T.slide1 - T.slide0));
  return u < 1 ? eInOut(u) : 1 + Math.sin((t - T.slide1) * 14) * Math.exp(-(t - T.slide1) * 7) * .012;
}

export function update(t) {
  // baie : descend de haut (balancement léger), se pose à T.bayIn
  const u = clamp((t - T.bay0) / (T.bayIn - T.bay0));
  bay.visible = t >= T.bay0;
  const drop = (1 - eOut(u)) * 4.2, sway = Math.sin(t * 2.3) * .05 * (1 - u);
  bay.position.set(sway * 2, B.plinth + drop, Z1 - .01 + .4 * (1 - eOut(u)));
  bay.rotation.z = sway * .15;
  if (t > T.bayIn) bay.position.y -= Math.max(0, Math.sin((t - T.bayIn) * 20)) * Math.exp(-(t - T.bayIn) * 10) * .025;
  straps.visible = t < T.bayIn + .8;
  straps.position.y = t < T.bayIn + .5 ? 0 : eOut(clamp((t - T.bayIn - .5) / .3)) * 4;
  // reflet
  const g = clamp((t - T.glint) / .7);
  glint.visible = g > 0 && g < 1; glint.position.x = lerp(-1.4, 1.4, g); glint.material.opacity = .6 * Math.sin(Math.PI * g);
  // vantaux : arrivent d'en haut sur le rail (fermés), puis glissent
  const k = slideK(t);
  for (const lf of leaves) {
    const a = clamp((t - lf.t) / .45);
    lf.g.visible = t >= lf.t;
    const closedX = lf.s * (LEAF.w / 2 - .005);
    lf.g.position.x = lerp(closedX, lf.s * XOPEN, k);
    lf.g.position.y = RAIL.y - LEAF.h - .2 + (1 - Math.min(1, backOut(a) * 1.0)) * 1.4 + (a < 1 ? 0 : 0);
    lf.g.rotation.z = (1 - a) * .08 * lf.s;
  }
  for (const r of rollers) r.r.rotation.y = r.s * k * (XOPEN - LEAF.w / 2) / .07;
}
