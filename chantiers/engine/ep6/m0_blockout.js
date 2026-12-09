// Maquette grise du moulin fini (contrôle des cadrages uniquement, jamais chargée par défaut : MODS=m0).
import { THREE, scene, M, mk, group } from "../core.js";
import { SH } from "./layout.js";
import { MILL, HUB, SAIL, sailDir, sailAngle, DEG, PATH, FENCE, TABLE, BENCH, LANTERN, WOOD, DOOR, WINDOWS, WIN, towerPoint, towerNormal, mx, mz, COL } from "./layout.js";
let root; const VIS = [];   // [objet, t0] : visible à partir de t0 (maquette réaliste dans le temps)
const at = (o, t0) => { VIS.push([o, t0]); return o; };
export function build() {
  const g = M(0xb8b4ac), w = M(COL.wood), dk = M(COL.darkWood);
  // enduit
  at(mk(new THREE.CylinderGeometry(MILL.r1 + .03, MILL.r0 + .03, MILL.h, MILL.seg, 1, true), M(COL.render), MILL.x, MILL.h / 2, MILL.z), 11.0);
  // chapeau, épi
  mk(new THREE.ConeGeometry(MILL.capR, MILL.capY1 - MILL.capY0, 16), M(COL.shingle), MILL.x, (MILL.capY0 + MILL.capY1) / 2, MILL.z);
  mk(new THREE.SphereGeometry(.12, 8, 6), M(COL.tool), MILL.x, MILL.finialY, MILL.z);
  // arbre + moyeu
  const sh = at(mk(new THREE.CylinderGeometry(.13, .13, 1.0, 8), dk, HUB.x, HUB.y, HUB.z - .5), 21.6); sh.rotation.x = Math.PI / 2;
  const hb = at(mk(new THREE.CylinderGeometry(.24, .24, .22, 10), M(COL.iron), HUB.x, HUB.y, HUB.z), 22.4); hb.rotation.x = Math.PI / 2;
  // ailes
  root = group(HUB.x, HUB.y, HUB.z); const arms = [];
  for (let k = 0; k < SAIL.n; k++) {
    const a = at(group(0, 0, 0, root), [23.6, 24.3, 25.0, 25.7][k]); a.rotation.z = sailDir(k) - 90 * DEG; arms.push(a);
    mk(new THREE.BoxGeometry(SAIL.stock, SAIL.r1, SAIL.stock), dk, 0, SAIL.r1 / 2, .05, a);
    mk(new THREE.BoxGeometry(SAIL.w, SAIL.r1 - SAIL.r0, .03), M(COL.canvas), SAIL.w / 2 + .03, (SAIL.r0 + SAIL.r1) / 2, .02, a);
  }
  SH.sailRoot = root; SH.sailArms = arms;   // remplacés par ceux de m3 quand m3 est chargé (m3 construit après m0)
  // porte, fenêtres
  { const p = towerPoint(0, DOOR.h / 2 - .1, .06), d = mk(new THREE.BoxGeometry(DOOR.w, DOOR.h - .2, .06), M(COL.oak), p.x, p.y, p.z); d.lookAt(p.clone().add(towerNormal(0))); }
  for (const wd of WINDOWS) { const th = wd.th * DEG, p = towerPoint(th, wd.y, .06), m = mk(new THREE.BoxGeometry(WIN.w, WIN.h, .05), M(COL.glass), p.x, p.y, p.z); m.lookAt(p.clone().add(towerNormal(th))); }
  // allée
  for (let i = 0; i < PATH.n; i++) { const z = PATH.z0 + (PATH.z1 - PATH.z0) * (i + .5) / PATH.n; at(mk(new THREE.BoxGeometry(.75, .05, .42), g, PATH.x, .025, z), 35 + i * .15); }
  // clôture
  for (let th = FENCE.th0; th <= FENCE.th1; th += 5) {
    if (Math.abs(th) < FENCE.gate) continue;
    at(mk(new THREE.BoxGeometry(.06, FENCE.h, .06), w, mx(FENCE.r, th * DEG), FENCE.h / 2, mz(FENCE.r, th * DEG)), 36.4 + (th - FENCE.th0) / 110 * 1.4);
  }
  // meule-table, banc, lanterne, bûches
  at(mk(new THREE.CylinderGeometry(.22, .26, TABLE.y - .1, 8), dk, TABLE.x, (TABLE.y - .1) / 2, TABLE.z), 38.6);
  at(mk(new THREE.CylinderGeometry(.55, .55, .18, 16), M(COL.millstone), TABLE.x, TABLE.y - .09, TABLE.z), 39.3);
  { const b = at(mk(new THREE.BoxGeometry(1.3, .45, .4), w, BENCH.x, .23, BENCH.z), 40.0); b.rotation.y = BENCH.ry; }
  at(mk(new THREE.CylinderGeometry(.035, .05, LANTERN.y, 6), M(COL.iron), LANTERN.x, LANTERN.y / 2, LANTERN.z), 44.5);
  at(mk(new THREE.BoxGeometry(.18, .26, .18), M(COL.warm), LANTERN.x, LANTERN.y + .1, LANTERN.z), 44.7);
  at(mk(new THREE.BoxGeometry(.9, .55, .45), dk, WOOD.x, .28, WOOD.z), 40.0);
  // vieille aile cassée (tombe à 0.95)
  old = mk(new THREE.BoxGeometry(.5, 2.6, .06), M(COL.canvasOld), 0, 0, 0); old.geometry.translate(0, -1.3, 0);
}
let old;
export function update(t) {
  if (root) root.rotation.z = sailAngle(t);
  for (const [o, t0] of VIS) o.visible = t >= t0;
  if (old) {   // pend du moyeu vers le bas-droite, puis tombe sur CRASH (0.95)
    const k = Math.min(1, Math.max(0, (t - .35) / .6)), y = 4.7 - 4.6 * k * k;
    old.position.set(.25 + 1.1 * k, y, .2 + .85 * k); old.rotation.set(-k * 1.2, 0, .5 + 1.0 * k); old.visible = t < 3.4;
  }
}
