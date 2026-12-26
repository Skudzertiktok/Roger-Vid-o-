// Décor « contrat » (épisode 41, astuce Claude) : le bureau de Léo, tard le soir. Une tour de 40 pages de contrat
// fournisseur monte jusqu'au plafond sur le bureau ; un stylo plume géant attend la signature ; des feuilles volent.
// États : "" la tour de papier · "pieges" : trois étiquettes rouges sortent de la pile (préavis, renouvellement,
// pénalités) et les feuilles cessent de voler.
import outils from "./_outils.js";

export default function contrat(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, rnd, lerp, clamp, easeOut, backOut } = k;
  const o = outils(k), lx = -.15, lz = -1.08, by = .95, MZ = -1.9;
  scene.background = new THREE.Color("#1d2238");
  renderer.toneMappingExposure = 1.08;
  scene.add(new THREE.HemisphereLight("#fff0e0", "#3a3f5c", 1.2));
  o.lampe("#ffd9a8", 3.4, 4, [lx - .6, 2.3, -.6], { ombre: true });
  const face = new THREE.DirectionalLight("#fff0e0", .85); face.position.set(1, 2.4, 4); scene.add(face);

  // ---------- le bureau : mur bordeaux, diplôme encadré, fenêtre de nuit ----------
  o.piece({ mur: "#6e2f3f", murG: "#622a38", murD: "#7a3646", sol: "#5b4a6b", plafond: "#ece6dc", z: MZ, haut: 3.0, fen: { x0: .55, x1: 1.45, y0: 1.2, y1: 2.2 } });
  o.ciel([[0, "#0e1330"], [1, "#2a3160"]], { z: -6 });
  o.chassis({ x0: .55, x1: 1.45, y0: 1.2, y1: 2.2 }, MZ, { color: "#efe6d6", nx: 2, ny: 2 });
  for (let i = 0; i < 14; i++) o.disque("#fff6d0", .015 + rnd() * .01, .6 + rnd() * .8, 1.3 + rnd() * .85, -5.9);
  o.cadre(-1.2, 1.95, MZ + .08, .5, .36, (g, w, h) => { g.fillStyle = "#fbf3df"; g.fillRect(0, 0, w, h); g.fillStyle = "#6e2f3f"; g.textAlign = "center"; g.font = "900 34px 'Segoe UI Black', sans-serif"; g.fillText("MEILLEUR", w / 2, 80); g.fillText("COMMERÇANT", w / 2, 122); g.font = "700 22px 'Segoe UI', sans-serif"; g.fillText("(signé sans lire)", w / 2, 170); });
  o.plante(1.75, 0, -1.4, 1.1); o.plante(-1.6, 0, -1.3, .9);

  // ---------- la table et la tour de papier ----------
  mesh(box(1.6, .04, .7), mat("#3b2f4f"), 0, by - .02, -.42, scene);
  for (const [x, z] of [[-.75, -.73], [.75, -.73], [-.75, -.11], [.75, -.11]]) mesh(box(.04, by - .04, .04), "#2b2836", x, (by - .04) / 2, z, scene);
  const px = -.64, pz = -.5, pile = o.groupe(px, by, pz), feuilles = [];
  const NB = 40, eH = .042;
  for (let i = 0; i < NB; i++) { const f = mesh(box(.42, eH * .8, .3), mat(i % 7 === 3 ? "#f3ead3" : "#fbf8f1", { roughness: .95 }), (rnd() - .5) * .04, i * eH + eH / 2, (rnd() - .5) * .03, pile); f.rotation.y = (rnd() - .5) * .18; feuilles.push(f); }
  // page de garde : CONTRAT 40 PAGES
  const garde = new THREE.Mesh(new THREE.PlaneGeometry(.4, .28), new THREE.MeshStandardMaterial({ roughness: .9, map: o.toile(400, 280, (g, w, h) => { g.fillStyle = "#fbf8f1"; g.fillRect(0, 0, w, h); g.fillStyle = "#1b1320"; g.textAlign = "center"; g.font = "900 54px 'Segoe UI Black', sans-serif"; g.fillText("CONTRAT", w / 2, 110); g.font = "800 34px 'Segoe UI', sans-serif"; g.fillText("40 pages", w / 2, 170); g.fillStyle = "#8a8296"; for (let i = 0; i < 4; i++) g.fillRect(60, 200 + i * 16, w - 120, 6); }) }));
  garde.position.set(0, NB * eH / 2, .152); pile.add(garde); garde.scale.set(1, 1, 1);
  // le stylo plume géant
  const st = o.groupe(.15, by + .04, -.25); st.rotation.set(0, .5, Math.PI / 2 - .15);
  mesh(o.cyl(.035, .035, .55, 10), "#1b1320", 0, 0, 0, st); mesh(o.cyl(.037, .037, .06, 10), "#ffd166", 0, .14, 0, st);
  mesh(new THREE.ConeGeometry(.035, .12, 10), "#d9b46a", 0, -.33, 0, st).rotation.x = Math.PI;
  // feuilles qui volent
  const vol = Array.from({ length: 9 }, (_, i) => ({ m: mesh(new THREE.PlaneGeometry(.18, .24), mat("#fbf8f1", { side: THREE.DoubleSide, roughness: .95 }), 0, 0, 0, scene), ph: i / 9, r: .5 + rnd() * .6 }));

  // ---------- les trois pièges (étiquettes rouges) ----------
  const etiq = ["6 MOIS DE PRÉAVIS", "RECONDUIT TOUT SEUL", "PÉNALITÉS"].map((txt, i) => {
    const g = o.groupe(px + .05, by + .42 + i * .3, pz + .2);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(.56, .2), new THREE.MeshBasicMaterial({ transparent: true, map: o.toile(560, 200, (c, w, h) => { c.fillStyle = "#e2473b"; c.beginPath(); c.roundRect(0, 0, w, h, 30); c.fill(); c.fillStyle = "#fff"; c.textAlign = "center"; c.font = "900 54px 'Segoe UI Black', sans-serif"; c.fillText("⚠ " + txt, w / 2, 122, w - 30); }) }));
    g.add(p); g.visible = false; return g;
  });

  const leo = [lx, .33, lz]; o.jambes("debout", leo);
  const eP = (k.tl.decor || []).find(e => e.etat === "pieges"), tP = eP ? eP.t : 1e9;
  return {
    leo, nuit: true,
    update(t) {
      const a = t - tP, fini = a >= 0;
      vol.forEach(({ m, ph, r }, i) => { const u = (t * .22 + ph) % 1, ang = u * 6.28 + i; const k2 = fini ? Math.max(0, 1 - a * 1.5) : 1;
        m.visible = k2 > .02; m.position.set(px - .15 + Math.cos(ang) * r * .45, by + .3 + u * 1.6, pz - .25 + Math.sin(ang) * .2); m.rotation.set(t * 2 + i, t * 1.4 + i * 2, t + i); m.scale.setScalar(Math.max(.01, k2)); });
      feuilles.forEach((f, i) => { f.position.x = Math.sin(t * 1.7 + i * .6) * .008 * (fini ? 0 : 1); });
      etiq.forEach((g, i) => { const c = fini ? backOut(clamp((a - .15 - i * .25) / .45)) : 0; g.visible = c > .01; g.scale.setScalar(Math.max(.001, c)); g.rotation.z = Math.sin(t * 1.5 + i) * .05; });
    },
    surf: { x0: -.8, x1: .8, z0: -.77, z1: -.07, y: by + .006 },
    shots: {
      // ouverture : Léo derrière sa tour de papier, sous le titre
      ouverture: (C, H) => ({ p0: V(H.x + .04, H.y + .14, H.z + 4.4), p1: V(H.x + .04, H.y + .1, H.z + 3.9), c0: V(H.x + .01, H.y - .1, H.z + .3), c1: V(H.x + .01, H.y - .13, H.z + .3) }),
      // la tour de papier, de bas en haut
      pile: () => ({ p0: V(-.5, 1.25, .75), p1: V(-.5, 1.75, .8), c0: V(-.72, 1.3, -.5), c1: V(-.72, 1.85, -.5) }),
      // les trois étiquettes rouges
      pieges: () => ({ p0: V(-.42, 1.72, 1.95), p1: V(-.42, 1.72, 1.8), c0: V(-.6, 1.8, -.3), c1: V(-.6, 1.8, -.3) }),
    },
    desk: { hA: [.28, .7, .42], hB: [-.28, .7, .42], pA: [1, -.5, -.3], pB: [-1, -.5, -.3] },
    type: { hA: [.02, .71, .48], hB: [-.2, .71, .48], pA: [1, -.8, 0], pB: [-1, -.8, 0], head: [.22, -.06, 0], lean: .12 },
  };
}
