// Module m5_nuit (45 → 62.5) : la neige tombe et tient (toit, terrasse, bûches, banc, sapins), puis on allume :
// intérieur chaud derrière la baie, poêle, œil-de-bœuf (50.2), lanterne (51.0), guirlande des rives en chenillard (53.4).
// 4 PointLight : intérieur, terrasse (lumière de la baie), lanterne, guirlande. Fin en boucle, aucun fondu.
import { THREE, scene, M, mk, box, cyl, group, instanced, dummy, ev, clamp, lerp, sm, eOut, hr, R, setSeed, V, C } from "../core.js";
import { B, X0, X1, Z0, Z1, OV, SLOPE, RAFTER, DECK, BENCH, BARREL, LOGS, COL, SH, T, DUR, nightK, snowK, pointLight } from "./layout.js";

const NF = 400;
let flakes, roofSnow = [], extra = [], pineCaps = [], L = {}, deckSnow;
const SNOWC = C(COL.snow);
const T_ON = T.lightsOn, T_LANT = T.lightsOn + .8, T_G0 = T.glow, T_G1 = T.glow + 1.1;

export function build() {
  setSeed(76);
  // ------------------------------------------------ flocons
  const fm = new THREE.MeshBasicMaterial({ color: 0xffffff });
  flakes = instanced(new THREE.IcosahedronGeometry(.026, 0), fm, NF); flakes.renderOrder = 3;
  // ------------------------------------------------ neige qui tient
  const sw = M(COL.snow, { roughness: 1 });
  const Lr = RAFTER + OV;
  for (const s of [-1, 1]) {
    const g = group(B.x, B.ridge, 0); g.rotation.z = -s * SLOPE;
    const m = mk(new THREE.BoxGeometry(Lr + .02, .1, B.d + 2 * OV + .02), sw, s * Lr / 2, .1, B.z, g);
    m.castShadow = false; m.geometry.translate(0, .05, 0); roofSnow.push(m);
    // bourrelet d'égout
    const lip = mk(new THREE.CylinderGeometry(.06, .06, B.d + 2 * OV, 6), sw, s * (Lr - .02), .1, B.z, g); lip.rotation.x = Math.PI / 2; lip.castShadow = false; roofSnow.push(lip);
  }
  deckSnow = box(DECK.x1 - DECK.x0 - .05, .03, DECK.z1 - DECK.z0 - .6, sw, 0, DECK.y + .016, (DECK.z0 + DECK.z1) / 2 + .3); deckSnow.castShadow = false;
  if (SH.logTop) extra.push(box(.9, .07, 1.2, sw, SH.logTop.x, SH.logTop.y, SH.logTop.z));
  extra.push(box(1.05, .05, .3, sw, BENCH.x, DECK.y + .47, BENCH.z), box(1.05, .04, .06, sw, BENCH.x, DECK.y + .87, BENCH.z - .17));
  extra.forEach(m => { m.castShadow = false; m.geometry.translate(0, 0, 0); });
  for (const p of SH.pines || []) {
    const cones = p.userData.cones || [];
    cones.forEach((c, i) => {
      const cap = c.clone(); cap.material = sw; cap.castShadow = false; cap.scale.set(1.04, .55, 1.04);
      cap.position.y += c.geometry.parameters.height * .25 + .02; p.add(cap); pineCaps.push(cap);
    });
  }
  // ------------------------------------------------ lumières
  L.in = pointLight(scene, 0xffb46a, 0, 1.6, B.z, 7, 1.6);
  L.deck = pointLight(scene, 0xffc27a, 0, 2.35, Z1 + .45, 5, 1.8);
  L.lant = pointLight(scene, 0xffa860, SH.lanternPos ? SH.lanternPos.x : 2.1, SH.lanternPos ? SH.lanternPos.y : 1.6, SH.lanternPos ? SH.lanternPos.z : 2.2, 4, 2);
  L.gar = pointLight(scene, 0xffbf66, 0, B.ridge - .3, Z1 + .9, 6, 1.8);
  // sons
  ev(T.snow0 + 1.0, "neige", { d: +(DUR - T.snow0 - 1).toFixed(2) });
  [47.2, 48.0, 48.8].forEach((t, i) => ev(t, "neige_pose", { v: +(.35 + .1 * i).toFixed(2) }));
  ev(T_ON, "interrupteur");
  ev(T_ON + .08, "fenetre_allume", { f: 900 });
  ev(T_ON + .3, "poele_allume", { v: .7 });
  ev(T_ON + .05, "bourdon", { d: +(DUR - T_ON - .05).toFixed(2), v: .5 });
  ev(T_LANT, "lanterne_allume");
  ev(T_G0, "guirlande_allume", { d: +(T_G1 - T_G0 + .2).toFixed(2) });
  [0, 4, 8, 12].forEach(i => ev(T_G0 + i * (T_G1 - T_G0) / 13, "ampoule", { f: 1500 + 120 * (i % 3), v: .45 }));
}
function RAILZ() { return Z1 + .16; }

function flakeCount(t) { return Math.round(NF * clamp(sm(45.6, 50, t) * .55 + sm(50, 54, t) * .45)); }

export function update(t) {
  const sk = snowK(t), night = nightK(t);
  // flocons : chute lente + dérive, en boîte autour de la grange (boucle verticale, fonction pure de t)
  const n = t < 45.6 ? 0 : flakeCount(t);
  flakes.count = n;
  for (let i = 0; i < n; i++) {
    const x0 = (hr(i, 1) - .5) * 14, z0 = (hr(i, 2) - .5) * 11 + .5, sp = .45 + .35 * hr(i, 3), H = 8;
    const y = 7 - ((hr(i, 4) * H + (t - 45) * sp) % H);
    dummy.position.set(x0 + .25 * Math.sin(t * .7 + i), y, z0 + .2 * Math.cos(t * .5 + i * 1.3));
    const sc = .7 + .7 * hr(i, 5); dummy.scale.setScalar(sc); dummy.rotation.set(0, 0, 0); dummy.updateMatrix();
    flakes.setMatrixAt(i, dummy.matrix);
  }
  flakes.instanceMatrix.needsUpdate = true;
  // neige qui tient
  const vis = sk > .001;
  roofSnow.forEach(m => { m.visible = vis; m.scale.y = Math.max(.01, sk); });
  deckSnow.visible = vis; deckSnow.scale.set(1, Math.max(.01, sk), 1); deckSnow.material.opacity = 1;
  extra.forEach(m => { m.visible = vis; m.scale.y = Math.max(.01, sk); });
  pineCaps.forEach(m => { m.visible = vis; m.scale.set(1.04 * Math.max(.3, sk), .55 * Math.max(.01, sk), 1.04 * Math.max(.3, sk)); });
  // allumage
  const on = sm(T_ON, T_ON + .25, t) * (t < T_ON + .12 ? .6 + .4 * Math.sin(t * 90) ** 2 : 1);
  const lant = sm(T_LANT, T_LANT + .2, t);
  const flick = .92 + .08 * Math.sin(t * 11) * Math.sin(t * 7.3);
  L.in.intensity = 6 * on * flick; L.deck.intensity = 2.2 * on * night; L.lant.intensity = 3.5 * lant * flick;
  if (SH.liningMat) { SH.liningMat.emissive.setHex(0xffa860); SH.liningMat.emissiveIntensity = .55 * on; }
  if (SH.glassMat) { SH.glassMat.emissive.setHex(0xffb060); SH.glassMat.emissiveIntensity = .55 * on; SH.glassMat.opacity = lerp(.55, .4, on); }
  if (SH.oculusMat) { SH.oculusMat.emissive.setHex(0xffb060); SH.oculusMat.emissiveIntensity = 1.4 * on; }
  if (SH.fireMat) SH.fireMat.emissiveIntensity = (t > T.smoke ? 1.2 : 0) * (1 + 1.5 * on) * flick;
  if (SH.lanternMat) SH.lanternMat.emissiveIntensity = 2.6 * lant * flick;
  // guirlande : chenillard des égouts vers le faîtage (deux côtés en même temps), puis scintillement doux
  const bm = SH.bulbMats || [], nb = bm.length, half = (nb - 1) / 2;
  let gsum = 0;
  bm.forEach((m, i) => {
    const d = Math.abs(i - half) / half;                       // 1 aux égouts, 0 au faîtage
    const ti = T_G0 + (1 - d) * (T_G1 - T_G0);
    const k = sm(ti, ti + .12, t);
    m.emissiveIntensity = k * (2.4 + .5 * Math.sin(t * 2.2 + i * .9)); gsum += k;
  });
  L.gar.intensity = 3 * (nb ? gsum / nb : 0);
}
