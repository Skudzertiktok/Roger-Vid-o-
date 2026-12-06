// Maquette grise du phare fini (contrôle des cadrages uniquement, jamais chargée par défaut).
import { THREE, scene, M, mk } from "../core.js";
import { towerShellGeo, RED_BANDS, GALLERY, LANTERN } from "./layout.js";
export function build() {
  mk(towerShellGeo(1.4, 7.4, .03), M(0xf1ede4), 0, 0, 0);
  for (const [a, b] of RED_BANDS) mk(towerShellGeo(a, b, .045), M(0xc23b2f), 0, 0, 0);
  mk(new THREE.CylinderGeometry(GALLERY.r, GALLERY.r, .12, 24), M(0x3b3f42), 0, 7.46, 0);
  mk(new THREE.CylinderGeometry(LANTERN.r, LANTERN.r, .9, 8), M(0xbfe6f0), 0, 8.32, 0);
  const d = mk(new THREE.SphereGeometry(.9, 8, 3, 0, Math.PI * 2, 0, Math.PI / 2), M(0xc47a3a), 0, LANTERN.domeY, 0);
  mk(new THREE.CylinderGeometry(.015, .015, 1.4, 6), M(0x111111), 0, 9.55, 0);
}
export function update() {}
