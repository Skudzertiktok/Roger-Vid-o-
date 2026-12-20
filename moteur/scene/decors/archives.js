// Décor « archives » (épisode 35, technique) : l'arrière-boutique de Léo, fin d'après-midi. Sur la table et par terre,
// cinq piles identiques « CATALOGUE · TARIFS · CGV », une par conversation (« Conv. 1 » à « Conv. 5 »). Léo arrive avec la
// sixième dans les bras.
// États : "" les piles, le carton dans ses bras · "projet" : les piles disparaissent une à une, il ne reste qu'un classeur
// orange sur l'étagère, « PROJET · BOUTIQUE LÉO ».
import outils from "./_outils.js";

export default function archives(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, lerp, clamp, easeOut, easeInOut, backOut, arms } = k;
  const o = outils(k), lx = -.15, lz = -1.08, by = .95, MZ = -1.9;
  scene.background = new THREE.Color("#f3d9b8");
  renderer.toneMappingExposure = 1.06;
  scene.add(new THREE.HemisphereLight("#fff6ea", "#a98366", 1.45));
  o.soleil("#ffd9a0", 2.3, [-2.2, 3.4, 2.6], [-.1, .9, -1.1], { champ: 3 });
  const face = new THREE.DirectionalLight("#fff3e6", .7); face.position.set(1.4, 2, 4); scene.add(face);

  // ---------- la pièce : mur vert d'eau, petite fenêtre haute, étagères métalliques ----------
  const FEN = { x0: -1.65, x1: -.95, y0: 1.95, y1: 2.5 };
  o.piece({ mur: "#9cc9b4", murG: "#8fbfa9", murD: "#a8d2bf", sol: "#b98d62", plafond: "#fbf3e6", z: MZ, haut: 3.0, fen: FEN });
  o.chassis(FEN, MZ + .03, { color: "#fbf3e6", nx: 1, ny: 1 });
  const ciel = mesh(new THREE.PlaneGeometry(1.2, .9), o.lum("#ffd6a0"), -1.3, 2.2, MZ - .3, scene); ciel.castShadow = false;
  const metal = mat("#6f7a86", { metalness: .4, roughness: .5 });
  for (const x of [-.95, 1.45]) for (const z of [MZ + .1, MZ + .5]) mesh(box(.04, 2.3, .04), metal, x, 1.15, z, scene);
  const caisses = ["#c79a68", "#d6ad7b", "#b88a5a"];
  for (const y of [.35, .95, 1.55, 2.15]) { mesh(box(2.42, .03, .44), metal, .25, y, MZ + .3, scene);
    for (let i = 0; i < 6; i++) if (!(y === 1.55 && (i === 0 || i === 1))) { const c = mesh(box(.34, .3, .36), caisses[(i + y * 10) % 3 | 0], -.75 + i * .4, y + .165, MZ + .3, scene); const e = mesh(new THREE.PlaneGeometry(.14, .06), "#fbf7ef", -.75 + i * .4, y + .19, MZ + .481, scene); e.castShadow = false; } }

  // ---------- le classeur « PROJET », sur l'étagère (caché au début) ----------
  const cl = o.groupe(-.72, 1.585, MZ + .32);
  mesh(box(.62, .5, .16), mat("#ff8a3d", { roughness: .5 }), 0, .25, 0, cl); mesh(box(.04, .5, .17), "#e06a1f", -.29, .25, 0, cl);
  const et = new THREE.Mesh(new THREE.PlaneGeometry(.52, .36), new THREE.MeshBasicMaterial({ map: o.toile(520, 360, (g, w, h) => { g.fillStyle = "#fffaf0"; g.beginPath(); g.roundRect(0, 0, w, h, 26); g.fill(); g.fillStyle = "#1b1320"; g.textAlign = "center"; g.font = "900 84px 'Segoe UI Black', sans-serif"; g.fillText("PROJET", w / 2, 120, w - 40); g.fillStyle = "#e06a1f"; g.font = "900 58px 'Segoe UI Black', sans-serif"; g.fillText("BOUTIQUE LÉO", w / 2, 210, w - 40); g.fillStyle = "#4a4358"; g.font = "800 36px 'Segoe UI', sans-serif"; g.fillText("catalogue · tarifs · CGV", w / 2, 290, w - 40); }) }));
  et.position.set(.02, .25, .082); cl.add(et);
  const halo = new THREE.Mesh(new THREE.CircleGeometry(.5, 32), o.lum("#ffd166", { transparent: true, opacity: 0, depthWrite: false })); halo.position.set(0, .25, -.09); cl.add(halo);
  cl.visible = false;

  // ---------- la table et les piles identiques ----------
  mesh(box(1.7, .04, .7), mat("#e9dccb"), .05, by - .02, -.42, scene);
  for (const [x, z] of [[-.75, -.73], [.85, -.73], [-.75, -.11], [.85, -.11]]) mesh(box(.04, by - .04, .04), metal, x, (by - .04) / 2, z, scene);
  const couv = n => new THREE.MeshStandardMaterial({ roughness: .9, map: o.toile(300, 380, (g, w, h) => { g.fillStyle = "#fffaf0"; g.fillRect(0, 0, w, h); g.fillStyle = "#7b4fe0"; g.fillRect(0, 0, w, 70); g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "900 40px 'Segoe UI Black', sans-serif"; g.fillText("CATALOGUE", w / 2, 50, w - 20);
    g.fillStyle = "#1b1320"; g.font = "800 34px 'Segoe UI', sans-serif"; g.fillText("tarifs · CGV", w / 2, 120, w - 20); for (let i = 0; i < 4; i++) { g.fillStyle = "rgba(27,19,32,.3)"; g.fillRect(30, 160 + i * 28, w - 60 - (i % 2) * 60, 12); }
    g.fillStyle = "#ffd166"; g.save(); g.translate(w - 90, h - 70); g.rotate(-.12); g.fillRect(-70, -36, 150, 74); g.fillStyle = "#1b1320"; g.font = "900 38px 'Segoe UI Black', sans-serif"; g.fillText(`Conv. ${n}`, 4, 14); g.restore(); }) });
  const pile = (n, x, y, z, ry, hauteur = .2) => { const g = o.groupe(x, y, z); g.rotation.y = ry;
    for (let i = 0; i < Math.round(hauteur / .025); i++) { const f = mesh(box(.3, .022, .38), i % 2 ? "#fffaf0" : "#f1e9dc", (i % 3 - 1) * .006, .011 + i * .025, (i % 2) * .005, g); f.rotation.y = (i % 4 - 1.5) * .02; }
    const c = new THREE.Mesh(new THREE.PlaneGeometry(.3, .38), couv(n)); c.rotation.x = -Math.PI / 2; c.position.y = hauteur + .003; g.add(c); return g; };
  const piles = [pile(1, -.5, by, -.42, .15, .22), pile(2, -.1, by, -.3, -.1, .18), pile(3, .32, by, -.44, .2, .24), pile(4, .95, 0, .1, -.3, .3), pile(5, -1.0, 0, .05, .4, .26)];

  // ---------- Léo : le carton du catalogue dans les bras ----------
  const carton = o.groupe(.0, 0, 0, arms[0].hand);
  const cb = mesh(box(.42, .28, .3), "#c79a68", -.16, .02, .06, carton); mesh(box(.424, .05, .304), "#e7c99a", -.16, .15, .06, carton);
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(.3, .1), new THREE.MeshBasicMaterial({ map: o.toile(300, 100, (g, w, h) => { g.fillStyle = "#fbf7ef"; g.fillRect(0, 0, w, h); g.fillStyle = "#1b1320"; g.textAlign = "center"; g.font = "900 46px 'Segoe UI Black', sans-serif"; g.fillText("CATALOGUE", w / 2, 68, w - 16); }) }));
  lab.position.set(-.16, .02, .212); carton.add(lab);

  const leo = [lx, .33, lz]; o.jambes("debout", leo);
  return {
    leo, nuit: false,
    update(t, { etat, pose }) {
      const n = etat.nom, a = t - etat.t, fini = n === "projet";
      piles.forEach((p, i) => { const s = fini ? 1 - easeInOut(clamp((a - i * .14) / .35)) : 1; p.visible = s > .01; p.scale.setScalar(Math.max(.001, s)); p.position.y = (i < 3 ? by : 0) + (fini ? (1 - s) * .25 : 0); });
      cl.visible = fini; const c = fini ? backOut(clamp((a - .8) / .45)) : 0; cl.scale.setScalar(Math.max(.001, c)); halo.material.opacity = fini ? .35 + .15 * Math.sin(t * 3) : 0;
      carton.visible = (pose.boite || 0) > .5;
    },
    surf: { x0: -.8, x1: .9, z0: -.77, z1: -.07, y: by + .006 },
    shots: {
      // ouverture : Léo arrive avec son carton, les cinq piles identiques, sous le titre
      ouverture: (C, H) => ({ p0: V(H.x + .3, H.y + .05, H.z + 3.7), p1: V(H.x + .28, H.y + .02, H.z + 3.25), c0: V(H.x + .2, H.y - .16, H.z + .4), c1: V(H.x + .2, H.y - .18, H.z + .4) }),
      // RÉSOLU : les piles s'envolent, le classeur du projet apparaît sur l'étagère
      resolu: (C, H) => ({ p0: V(H.x + .02, H.y + .05, H.z + 4.7), p1: V(H.x + .02, H.y + .03, H.z + 4.3), c0: V(H.x, H.y - .12, H.z - .3), c1: V(H.x, H.y - .12, H.z - .3) }),
      // les piles « Conv. 1 » à « Conv. 3 », sur la table
      piles: () => ({ p0: V(-.58, 2.1, 1.45), p1: V(-.55, 1.98, 1.2), c0: V(-.36, by + .05, -.42), c1: V(-.36, by + .05, -.42) }),
      // le classeur du projet, sur l'étagère
      classeur: () => ({ p0: V(-.72, 1.85, -.25), p1: V(-.72, 1.83, -.5), c0: V(-.72, 1.83, MZ), c1: V(-.72, 1.83, MZ) }),
    },
    desk: { hA: [.28, .7, .42], hB: [-.28, .7, .42], pA: [1, -.5, -.3], pB: [-1, -.5, -.3] },
    type: { hA: [.02, .71, .48], hB: [-.2, .71, .48], pA: [1, -.8, 0], pB: [-1, -.8, 0], head: [.22, -.06, 0], lean: .12 },
    poses: {
      // le carton du catalogue dans les bras
      porte: { hA: [.2, .98, .36], pA: [1, -.2, .3], hB: [-.2, .98, .36], pB: [-1, -.2, .3], head: [-.04, 0, 0], lookC: .2, brow: .3, browY: .02, o: .3, boite: 1 },
    },
    cles: ["boite"],
  };
}
