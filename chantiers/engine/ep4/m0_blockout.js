// Maquette grise de la serre finie (contrôle des cadrages uniquement, jamais chargée par défaut).
import { THREE, scene, M, mk } from "../core.js";
import { BARS, PANES, paneGeo, placeOnPane, placeBar, glassMat, COL, STOVE, LEMON, TABLE, BEDS } from "./layout.js";
export function build() {
  const bm = M(COL.sage), gm = glassMat({ opacity: .35 });
  for (const b of BARS) { const m = mk(new THREE.BoxGeometry(b.s, b.s, 1), bm); placeBar(m, b); }
  for (const p of PANES) { const m = new THREE.Mesh(paneGeo(p, .02), gm); m.renderOrder = 1; placeOnPane(m, p); scene.add(m); }
  for (const b of BEDS) mk(new THREE.BoxGeometry(b.x1 - b.x0, b.h, b.z1 - b.z0), M(COL.wood), (b.x0 + b.x1) / 2, b.h / 2, (b.z0 + b.z1) / 2);
  mk(new THREE.CylinderGeometry(.28, .22, .45, 10), M(COL.terracotta), LEMON.x, .25, LEMON.z);
  mk(new THREE.SphereGeometry(.45, 8, 6), M(0x3f7a3a), LEMON.x, 1.35, LEMON.z);
  mk(new THREE.CylinderGeometry(TABLE.r, TABLE.r, .04, 12), M(COL.sage), TABLE.x, .72, TABLE.z);
  mk(new THREE.BoxGeometry(.42, .55, .4), M(COL.iron), STOVE.x, .3, STOVE.z);
  mk(new THREE.CylinderGeometry(.06, .06, 2.8, 8), M(COL.iron), STOVE.x, 1.95, STOVE.z);
  mk(new THREE.BoxGeometry(.78, 1.84, .05), M(COL.sage), 0, .96, 2.0);
}
export function update() {}
