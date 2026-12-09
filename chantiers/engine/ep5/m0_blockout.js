// Maquette grise du kiosque et de la patinoire finis (contrôle des cadrages uniquement, jamais chargée par défaut).
import { THREE, scene, M, mk } from "../core.js";
import { K, KIOSK, COLS, RAIL_BAYS, RINK, rinkShapeGeo, TREE, LAMPS, LAMP_Y, BENCH, COL } from "./layout.js";
export function build() {
  const g = M(COL.bottle);
  for (const c of COLS) mk(new THREE.CylinderGeometry(KIOSK.colW, KIOSK.colW, KIOSK.col1 - KIOSK.col0, 8), g, c.x, (KIOSK.col0 + KIOSK.col1) / 2, c.z);
  for (const [a, b] of RAIL_BAYS) {
    const A = COLS[a], B = COLS[b], L = Math.hypot(B.x - A.x, B.z - A.z);
    const m = mk(new THREE.BoxGeometry(L, KIOSK.railY1 - KIOSK.railY0, .04), g, (A.x + B.x) / 2, (KIOSK.railY0 + KIOSK.railY1) / 2, (A.z + B.z) / 2);
    m.rotation.y = Math.atan2(-(B.z - A.z), B.x - A.x);
  }
  mk(new THREE.CylinderGeometry(KIOSK.colR + .08, KIOSK.colR + .08, KIOSK.beamTop - KIOSK.beamY, 8, 1, false, Math.PI / 8), g, K.x, (KIOSK.beamY + KIOSK.beamTop) / 2, K.z);
  mk(new THREE.ConeGeometry(KIOSK.eaveR, KIOSK.apexY - KIOSK.eaveY, 8, 1, false, Math.PI / 8), M(COL.slate), K.x, (KIOSK.eaveY + KIOSK.apexY) / 2, K.z);
  mk(new THREE.CylinderGeometry(.03, .06, KIOSK.vaneY - KIOSK.apexY, 6), M(COL.gold), K.x, (KIOSK.apexY + KIOSK.vaneY) / 2, K.z);
  mk(new THREE.CylinderGeometry(KIOSK.plinthR - .05, KIOSK.plinthR - .05, .05, 8, 1, false, Math.PI / 8), M(COL.wood), K.x, KIOSK.floor - .025, K.z);
  const ice = mk(rinkShapeGeo(0), M(COL.ice, { roughness: .15, metalness: .1 }), 0, RINK.ice, 0); ice.castShadow = false;
  mk(new THREE.ConeGeometry(1.2, TREE.h, 8), M(COL.pine), TREE.x, TREE.h / 2, TREE.z);
  for (const [x, z] of LAMPS) { mk(new THREE.CylinderGeometry(.04, .06, LAMP_Y, 6), M(COL.bottle), x, LAMP_Y / 2, z); mk(new THREE.BoxGeometry(.2, .28, .2), M(COL.warm), x, LAMP_Y + .1, z); }
  const b = mk(new THREE.BoxGeometry(1.3, .45, .45), M(COL.wood), BENCH.x, .23, BENCH.z); b.rotation.y = BENCH.ry;
}
export function update() {}
