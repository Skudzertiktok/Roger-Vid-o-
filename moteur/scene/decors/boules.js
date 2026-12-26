// Décor « boules » (épisode 39, technique) : le bureau de Léo, en fin d'après-midi. Le sol est couvert de boules de
// papier froissé, une par « non, pas comme ça » envoyé à Claude ; la corbeille déborde et Léo en lance encore.
// États : "" les boules · "propre" : elles disparaissent, un grand crayon dans sa main, une feuille propre sur le bureau
// · "reflexe" : par réflexe, il froisse la bonne feuille et la lance.
import outils from "./_outils.js";

export default function boules(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, rnd, lerp, clamp, easeOut, easeInOut, backOut, arms } = k;
  const o = outils(k), lx = -.15, lz = -1.08, by = .95, MZ = -1.9;
  scene.background = new THREE.Color("#f2d3a8");
  renderer.toneMappingExposure = 1.06;
  scene.add(new THREE.HemisphereLight("#fff5e8", "#a37a58", 1.45));
  o.soleil("#ffcf8f", 2.3, [2.2, 3.0, 2.6], [-.1, .9, -1.1], { champ: 3 });
  const face = new THREE.DirectionalLight("#fff3e6", .7); face.position.set(-1.4, 2, 4); scene.add(face);

  // ---------- la pièce : mur bleu ciel, grande fenêtre, liège ----------
  const FEN = { x0: .55, x1: 1.6, y0: 1.0, y1: 2.3 };
  o.piece({ mur: "#8ec5e8", murG: "#82bce0", murD: "#9acded", sol: "#c9a27a", plafond: "#fbf7f0", z: MZ, haut: 3.0, fen: FEN });
  o.chassis(FEN, MZ + .03, { color: "#fbf7f0", nx: 2, ny: 1 });
  o.ciel([[0, "#7fc4ff"], [.6, "#cfeaff"], [1, "#ffe7c2"]], { y: 3, z: -9 });
  o.ville({ couleurs: ["#e9dccb", "#d8c6b0", "#f2e6d6"], allumees: .1, n: 14, z: -6.5, y: -.5, haut: [1.6, 3.2] });
  mesh(box(.9, .65, .03), "#c79a68", -.95, 1.75, MZ + .08, scene); mesh(box(.84, .59, .02), "#d9b07c", -.95, 1.75, MZ + .1, scene);
  for (let i = 0; i < 5; i++) { const p = mesh(new THREE.PlaneGeometry(.14, .14), ["#ffe066", "#9fe0ff", "#ff9aa8", "#b8f28f", "#ffe066"][i], -1.22 + i * .14, 1.82 - (i % 2) * .2, MZ + .115, scene); p.rotation.z = (i - 2) * .08; }

  // ---------- le bureau, l'ordinateur, la corbeille ----------
  mesh(box(1.6, .04, .7), mat("#e9dccb"), 0, by - .02, -.42, scene);
  for (const [x, z] of [[-.75, -.73], [.75, -.73], [-.75, -.11], [.75, -.11]]) mesh(box(.04, by - .04, .04), "#2b2836", x, (by - .04) / 2, z, scene);
  o.ordi(-.2, by, -.47, { ry: Math.PI + .05, ouv: .35, w: .42 });
  const CX = .62, CZ = .05;
  mesh(new THREE.CylinderGeometry(.17, .13, .36, 18, 1, true), mat("#4a4358", { side: THREE.DoubleSide }), CX, .18, CZ, scene);
  mesh(o.cyl(.13, .13, .01, 18), "#4a4358", CX, .005, CZ, scene);

  // ---------- les boules de papier ----------
  const papier = mat("#fbfaf5", { roughness: .95, flatShading: true });
  const geo = new THREE.IcosahedronGeometry(1, 1); { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const f = .78 + rnd() * .4; p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f); } geo.computeVertexNormals(); }
  const sol = [];
  for (let i = 0; i < 46; i++) { const r = .045 + rnd() * .035; let x, z; do { x = (rnd() - .5) * 2.6; z = -1.6 + rnd() * 2.0; } while (Math.abs(x - lx) < .3 && z < -.75 && z > -1.35);
    const m = new THREE.Mesh(geo, papier); m.scale.setScalar(r); m.position.set(x, r * .85, z); m.rotation.set(rnd() * 6, rnd() * 6, 0); m.castShadow = true; scene.add(m); sol.push({ m, d: rnd() * .6 }); }
  for (let i = 0; i < 10; i++) { const r = .05 + rnd() * .03; const m = new THREE.Mesh(geo, papier); m.scale.setScalar(r); m.position.set(CX + (rnd() - .5) * .22, .36 + rnd() * .14, CZ + (rnd() - .5) * .22); m.castShadow = true; scene.add(m); sol.push({ m, d: rnd() * .6 }); }
  for (let i = 0; i < 6; i++) { const r = .05; const m = new THREE.Mesh(geo, papier); m.scale.setScalar(r); m.position.set(-.55 + rnd() * .3, by + r, -.3 - rnd() * .3); m.castShadow = true; scene.add(m); sol.push({ m, d: rnd() * .6 }); }
  // trois boules en vol, de sa main à la corbeille
  const volantes = [0, 1, 2].map(i => { const m = new THREE.Mesh(geo, papier); m.scale.setScalar(.055); m.castShadow = true; scene.add(m); return { m, p: i / 3 }; });
  const depart = V(lx + .25, 1.45, lz + .35), arrivee = V(CX, .42, CZ);

  // ---------- le crayon géant et la feuille propre ----------
  const crayon = o.groupe(0, .03, .02, arms[0].hand); crayon.rotation.set(-.4, 0, -.5);
  mesh(o.cyl(.022, .022, .42, 6), "#ffd166", 0, .12, 0, crayon); mesh(new THREE.ConeGeometry(.022, .07, 6), "#f2d3a8", 0, -.125, 0, crayon).rotation.x = Math.PI;
  mesh(new THREE.ConeGeometry(.008, .025, 6), "#2b2836", 0, -.16, 0, crayon).rotation.x = Math.PI; mesh(o.cyl(.023, .023, .05, 6), "#ff8fbf", 0, .355, 0, crayon);
  const feuille = new THREE.Mesh(new THREE.PlaneGeometry(.26, .34), new THREE.MeshStandardMaterial({ roughness: .9, side: THREE.DoubleSide, map: o.toile(260, 340, (g, w, h) => { g.fillStyle = "#fffdf6"; g.fillRect(0, 0, w, h); g.fillStyle = "#1b1320"; g.font = "900 24px 'Segoe UI Black', sans-serif"; g.fillText("Ta question :", 18, 40); for (let i = 0; i < 3; i++) { g.fillStyle = "rgba(27,19,32,.5)"; g.fillRect(18, 62 + i * 26, 200 - i * 30, 10); } g.fillStyle = "#12b76a"; g.font = "900 26px 'Segoe UI Black', sans-serif"; g.fillText("+ en 3 lignes", 18, 170); g.fillStyle = "#ffa064"; g.beginPath(); g.roundRect(18, 200, 220, 110, 16); g.fill(); }) }));
  feuille.rotation.x = -Math.PI / 2; feuille.position.set(.18, by + .004, -.3); feuille.rotation.z = -.12; scene.add(feuille);
  const boule2 = new THREE.Mesh(geo, papier); boule2.scale.setScalar(.06); scene.add(boule2);

  const leo = [lx, .33, lz]; o.jambes("debout", leo);
  const ev = n => { const e = (k.tl.decor || []).find(d => d.etat === n); return e ? e.t : 1e9; }, tP = ev("propre"), tR = ev("reflexe");
  const tmp = V(0, 0, 0);
  return {
    leo, nuit: false,
    update(t) {
      const a = t - tP, propre = a >= 0;
      sol.forEach(({ m, d }) => { const u = propre ? easeInOut(clamp((a - d) / .45)) : 0; m.visible = u < .98; m.scale.setScalar(Math.max(.001, (m.userData.r ??= m.scale.x) * (1 - u))); });
      // tant que ce n'est pas propre, il lance des boules vers la corbeille
      volantes.forEach(({ m, p }) => { const u = ((t * .55 + p) % 1); m.visible = !propre; if (!propre) { tmp.copy(depart).lerp(arrivee, u); tmp.y += Math.sin(Math.PI * u) * .55; m.position.copy(tmp); m.rotation.set(t * 5 + p, t * 3, 0); } });
      crayon.visible = propre && t < tR;
      // la feuille propre ; au réflexe, elle se froisse et part à la corbeille
      const fIn = propre ? backOut(clamp((a - .5) / .4)) : 0, r = t - tR;
      feuille.visible = fIn > .01 && r < .25; feuille.scale.setScalar(Math.max(.001, fIn * (r > 0 ? 1 - r / .25 : 1)));
      boule2.visible = r >= .2 && r < 1.3;
      if (boule2.visible) { const u = clamp((r - .2) / 1.0); tmp.set(.18, by + .06, -.3).lerp(arrivee, u); tmp.y += Math.sin(Math.PI * u) * .5; boule2.position.copy(tmp); boule2.rotation.set(t * 6, t * 4, 0); }
    },
    surf: { x0: -.8, x1: .8, z0: -.77, z1: -.07, y: by + .006 },
    shots: {
      // ouverture : Léo au milieu des boules de papier, sous le titre
      ouverture: (C, H) => ({ p0: V(H.x + .25, H.y + .12, H.z + 3.7), p1: V(H.x + .22, H.y + .08, H.z + 3.2), c0: V(H.x + .15, H.y - .2, H.z + .2), c1: V(H.x + .15, H.y - .22, H.z + .2) }),
      // au ras du sol : la mer de boules et la corbeille qui déborde
      boules: () => ({ p0: V(.1, .5, 1.6), p1: V(.14, .55, 1.25), c0: V(.35, .2, -.4), c1: V(.35, .22, -.4) }),
    },
    desk: { hA: [.28, .7, .42], hB: [-.28, .7, .42], pA: [1, -.5, -.3], pB: [-1, -.5, -.3] },
    type: { hA: [.02, .71, .48], hB: [-.2, .71, .48], pA: [1, -.8, 0], pB: [-1, -.8, 0], head: [.22, -.06, 0], lean: .12 },
    poses: {
      // il lance une boule vers la corbeille
      lance: { hA: [.32, 1.25, .32], pA: [1, -1, -.2], hB: [-.28, .72, .2], pB: [-1, -.3, -.3], head: [.05, .4, 0], lookC: .2, brow: .35, browY: .02, o: .4 },
      // le crayon levé
      crayon: { hA: [.25, 1.15, .36], pA: [1, -1, -.2], hB: [-.28, .72, .2], pB: [-1, -.3, -.3], head: [-.05, 0, .04], lookC: .4, brow: -.12, browY: .015, smile: 1 },
    },
  };
}
