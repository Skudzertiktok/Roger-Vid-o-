// Décor « photocopieuse » (épisode 45, astuce Claude) : le bureau du fond. Léo imprime trente captures d'écran de sa
// conversation avec Claude pour son comptable : la photocopieuse crache des feuilles, une pile monte, une enveloppe
// géante attend.
// États : "" les captures · "lien" : la photocopieuse s'arrête, la pile disparaît et une carte « 🔗 Lien partagé »
// s'envole vers l'enveloppe, marquée « Envoyé ✓ ».
import outils from "./_outils.js";

export default function photocopieuse(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, rnd, clamp, backOut, easeOut } = k;
  const o = outils(k), lx = -.15, lz = -1.08, by = .95, MZ = -1.9;
  scene.background = new THREE.Color("#2b2a3a");
  renderer.toneMappingExposure = 1.08;
  scene.add(new THREE.HemisphereLight("#fff0e0", "#45405c", 1.2));
  o.lampe("#ffe0b0", 3.4, 4, [lx - .5, 2.3, -.6], { ombre: true });
  const face = new THREE.DirectionalLight("#fff0e0", .85); face.position.set(1, 2.4, 4); scene.add(face);

  o.piece({ mur: "#4a7fb0", murG: "#41729f", murD: "#5289bb", sol: "#8b8f98", plafond: "#eef0f4", z: MZ, haut: 3.0 });
  mesh(box(12, .03, .03), "#2f5c86", 0, 1.2, MZ + .07, scene);
  o.cadre(-1.3, 2.0, MZ + .08, .45, .32, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.fillStyle = "#1b1320"; g.textAlign = "center"; g.font = "900 40px 'Segoe UI Black', sans-serif"; g.fillText("COMPTA", w / 2, 90); g.font = "700 26px 'Segoe UI', sans-serif"; g.fillText("à rendre lundi", w / 2, 140); });

  // ---------- la photocopieuse (à gauche de Léo) ----------
  const px = -.8, pz = -.5, pc = o.groupe(px, 0, pz);
  mesh(box(.5, .9, .5), "#e8e6ef", 0, .45, 0, pc); mesh(box(.5, .06, .5), "#3a3f55", 0, .93, 0, pc);
  mesh(box(.24, .12, .02), "#12b76a", .08, .78, .26, pc);
  const voy = mesh(box(.04, .04, .02), mat("#e2473b", { emissive: "#e2473b", emissiveIntensity: 1 }), -.17, .8, .26, pc);
  const bac = mesh(box(.02, .3, .34), "#c9cfdd", 0, 1.1, -.2, pc);
  // la pile de captures sur le bac et le comptoir
  const pile = o.groupe(px, .96, pz + .02), feuilles = [];
  for (let i = 0; i < 30; i++) { const f = mesh(box(.3, .008, .22), mat("#fbf8f1"), (rnd() - .5) * .03, i * .01, (rnd() - .5) * .03, pile); f.rotation.y = (rnd() - .5) * .3; feuilles.push(f); }
  const capt = o.toile(300, 220, (g, w, h) => { g.fillStyle = "#fbf8f1"; g.fillRect(0, 0, w, h); g.fillStyle = "#e06a1f"; g.font = "900 30px 'Segoe UI Black', sans-serif"; g.fillText("Capture 1/30", 18, 44); g.fillStyle = "#c9c2d6"; for (let i = 0; i < 6; i++) g.fillRect(18, 70 + i * 22, 200 + (i * 37) % 70, 10); });
  const sort = Array.from({ length: 5 }, (_, i) => ({ m: new THREE.Mesh(new THREE.PlaneGeometry(.26, .19), new THREE.MeshStandardMaterial({ map: capt, side: THREE.DoubleSide })), ph: i / 5 }));
  sort.forEach(s => scene.add(s.m));

  // ---------- le bureau, l'enveloppe géante ----------
  mesh(box(1.3, .04, .7), mat("#d9b07c"), .45, by - .02, -.42, scene);
  for (const [x, z] of [[-.15, -.73], [1.05, -.73], [-.15, -.11], [1.05, -.11]]) mesh(box(.04, by - .04, .04), "#2b2836", x, (by - .04) / 2, z, scene);
  const env = o.groupe(.95, 1.75, -1.45);
  mesh(box(.75, .5, .03), "#f2dfb8", 0, 0, 0, env);
  const rabat = mesh(new THREE.ConeGeometry(.42, .25, 4), "#e8cf9f", 0, .12, .02, env); rabat.rotation.set(Math.PI / 2, Math.PI / 4, 0); rabat.scale.set(1.25, .1, .7);
  const etq = new THREE.Mesh(new THREE.PlaneGeometry(.5, .14), new THREE.MeshBasicMaterial({ map: o.toile(500, 140, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.fillStyle = "#1b1320"; g.textAlign = "center"; g.font = "900 54px 'Segoe UI Black', sans-serif"; g.fillText("COMPTABLE", w / 2, 92); }) }));
  etq.position.set(0, -.08, .02); env.add(etq);
  const ok = new THREE.Mesh(new THREE.PlaneGeometry(.5, .16), new THREE.MeshBasicMaterial({ transparent: true, map: o.toile(500, 160, (g, w, h) => { g.fillStyle = "#12b76a"; g.beginPath(); g.roundRect(0, 0, w, h, 30); g.fill(); g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "900 70px 'Segoe UI Black', sans-serif"; g.fillText("ENVOYÉ ✓", w / 2, 108); }) }));
  ok.position.set(0, .38, .04); env.add(ok); ok.visible = false;
  const lien = o.groupe(0, 0, 0);
  const lp = new THREE.Mesh(new THREE.PlaneGeometry(.5, .2), new THREE.MeshBasicMaterial({ transparent: true, map: o.toile(500, 200, (g, w, h) => { g.fillStyle = "#ff8a3d"; g.beginPath(); g.roundRect(0, 0, w, h, 36); g.fill(); g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "900 58px 'Segoe UI Black', sans-serif"; g.fillText("🔗 LIEN PARTAGÉ", w / 2, 122, w - 20); }) }));
  lien.add(lp); lien.visible = false;

  const leo = [lx, .33, lz]; o.jambes("debout", leo);
  const eL = (k.tl.decor || []).find(e => e.etat === "lien"), tL = eL ? eL.t : 1e9;
  return {
    leo, nuit: false,
    update(t) {
      const a = t - tL, fini = a >= 0;
      voy.visible = !fini && Math.sin(t * 9) > 0;
      sort.forEach(({ m, ph }, i) => { const u = (t * .6 + ph) % 1; m.visible = !fini; m.position.set(px + Math.sin(u * 6 + i) * .25, 1.0 + u * 1.3, pz + .1 + u * .3); m.rotation.set(-1.2 + u * .8, u * 2 + i, u); });
      const k2 = fini ? clamp(1 - a * 2) : 1; pile.scale.set(1, Math.max(.01, k2), 1); pile.visible = k2 > .02;
      if (fini) { const u = easeOut(clamp((a - .2) / 1.1)); lien.visible = u < .98; lien.position.set(-.2 + u * 1.15, 1.45 + Math.sin(u * 3.1) * .45 + u * .3, -.6 - u * .8); lien.rotation.z = Math.sin(t * 3) * .08; lien.scale.setScalar(.7 + Math.sin(u * 3.1) * .5); }
      const c = fini ? backOut(clamp((a - 1.2) / .4)) : 0; ok.visible = c > .01; ok.scale.setScalar(Math.max(.001, c));
    },
    surf: { x0: -.6, x1: 1, z0: -.77, z1: -.07, y: by + .006 },
    shots: {
      ouverture: (C, H) => ({ p0: V(H.x - .1, H.y + .1, H.z + 4.6), p1: V(H.x - .1, H.y + .06, H.z + 4.1), c0: V(H.x - .12, H.y - .18, H.z + .3), c1: V(H.x - .12, H.y - .2, H.z + .3) }),
      copieuse: () => ({ p0: V(px + .35, 1.5, .9), p1: V(px + .3, 1.55, .75), c0: V(px, 1.3, pz), c1: V(px, 1.45, pz) }),
      envoye: () => ({ p0: V(1.05, 1.95, .55), p1: V(1.06, 1.95, .4), c0: V(.95, 1.95, -1.45), c1: V(.95, 1.95, -1.45) }),
    },
    desk: { hA: [.28, .7, .42], hB: [-.28, .7, .42], pA: [1, -.5, -.3], pB: [-1, -.5, -.3] },
    type: { hA: [.02, .71, .48], hB: [-.2, .71, .48], pA: [1, -.8, 0], pB: [-1, -.8, 0], head: [.22, -.06, 0], lean: .12 },
  };
}
