// Décor « demenagement » (épisode 47, astuce Claude) : la nouvelle boutique de Léo, pleine de cartons de déménagement.
// Au mur, le devis que Claude vient d'écrire porte encore l'ANCIENNE adresse, entourée en rouge.
// États : "" l'ancienne adresse · "corrige" : le devis pivote et affiche la nouvelle adresse en vert ; les cartons s'arrêtent de trembler.
import outils from "./_outils.js";

export default function demenagement(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, rnd, clamp, backOut } = k;
  const o = outils(k), lx = -.15, lz = -1.08, by = .95, MZ = -1.9;
  scene.background = new THREE.Color("#2a3346");
  renderer.toneMappingExposure = 1.08;
  scene.add(new THREE.HemisphereLight("#fff2e4", "#43506a", 1.25));
  o.lampe("#ffe2b0", 3.3, 4, [lx - .5, 2.35, -.5], { ombre: true });
  const face = new THREE.DirectionalLight("#fff0e0", .85); face.position.set(1, 2.4, 4); scene.add(face);
  o.piece({ mur: "#d9c7a8", murG: "#cdb998", murD: "#e2d2b6", sol: "#7a6450", plafond: "#f2ede6", z: MZ, haut: 3.0 });

  const cart = [];
  for (let i = 0; i < 7; i++) { const c = o.carton(-1.75 + (i % 4) * .38 + (i > 3 ? .2 : 0), (i > 3 ? .42 : 0), -1.55 + (i % 2) * .12, .36, .4, .34, (i - 3) * .07); cart.push(c); }
  for (let i = 0; i < 3; i++) cart.push(o.carton(1.25 + i * .32, 0, -1.4 - (i % 2) * .1, .3, .32 + (i % 2) * .1, .3, i * .2));
  const etq = new THREE.Mesh(new THREE.PlaneGeometry(.5, .14), new THREE.MeshBasicMaterial({ map: o.toile(500, 140, (g, w, h) => { g.fillStyle = "#fbf7ef"; g.fillRect(0, 0, w, h); g.fillStyle = "#1b1320"; g.textAlign = "center"; g.font = "900 50px 'Segoe UI Black', sans-serif"; g.fillText("FRAGILE ↑", w / 2, 90); }) }));
  etq.position.set(1.57, .5, -1.19); scene.add(etq);
  mesh(box(1.6, .04, .7), mat("#a8724a"), 0, by - .02, -.42, scene);
  mesh(box(1.6, by - .04, .04), "#8a5a3c", 0, (by - .04) / 2, -.09, scene);
  o.ordi(.35, by, -.45, { ry: -.3, w: .36 });
  const ruban = o.groupe(-.45, by, -.4); mesh(o.cyl(.08, .08, .05, 14), "#c9a26a", 0, .03, 0, ruban);
  const devis = (nouv) => (g, w, h) => {
    g.fillStyle = "#fffdf8"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#e06a1f"; g.font = "900 64px 'Segoe UI Black', sans-serif"; g.fillText("DEVIS", 40, 90);
    g.fillStyle = "#1b1320"; g.font = "800 34px 'Segoe UI', sans-serif"; g.fillText("Boutique de Léo", 40, 160);
    g.fillStyle = nouv ? "#e8f8ef" : "#ffe3df"; g.beginPath(); g.roundRect(26, 190, w - 52, 150, 24); g.fill();
    g.lineWidth = 8; g.strokeStyle = nouv ? "#12b76a" : "#e2473b"; g.stroke();
    g.fillStyle = nouv ? "#0b7a47" : "#c0322a"; g.font = "900 46px 'Segoe UI Black', sans-serif";
    g.fillText(nouv ? "8 place du Marché" : "12 rue des Lilas", 50, 258); g.font = "800 32px 'Segoe UI', sans-serif"; g.fillText(nouv ? "nouvelle adresse ✓" : "ancienne adresse ✗", 50, 312);
    g.fillStyle = "#c9c2d6"; for (let i = 0; i < 8; i++) g.fillRect(40, 400 + i * 46, 300 + (i * 61) % 160, 16);
    g.fillStyle = "#1b1320"; g.font = "900 44px 'Segoe UI Black', sans-serif"; g.fillText("Total : 480 €", 40, 820);
  };
  const AVANT = devis(false), APRES = devis(true);
  const anim = (t, a, fini) => { cart.forEach((c, i) => { c.rotation.z = fini ? 0 : Math.sin(t * 9 + i) * .015; }); };

  // ---------- le grand panneau du problème, à gauche de Léo ----------
  const pan = o.groupe(-.92, 1.62, -.75); pan.rotation.y = .35;
  mesh(box(.56, .9, .04), "#2b2836", 0, 0, 0, pan);
  const tx = o.toile(560, 900, AVANT);
  const sm = new THREE.MeshBasicMaterial({ map: tx }); const sc = new THREE.Mesh(new THREE.PlaneGeometry(.52, .86), sm); sc.position.z = .021; pan.add(sc);
  const tx2 = o.toile(560, 900, APRES);

  const leo = [lx, .33, lz]; o.jambes("debout", leo);
  const eX = (k.tl.decor || []).find(e => e.etat === "corrige"), tX = eX ? eX.t : 1e9;
  return {
    leo, nuit: false,
    update(t) {
      const a = t - tX, fini = a >= 0;
      const flip = fini ? Math.min(1, a / .5) : 0;
      pan.rotation.y = .35 + Math.sin(flip * Math.PI) * 1.2;
      const m = flip > .5 ? tx2 : tx; if (sm.map !== m) { sm.map = m; sm.needsUpdate = true; }
      pan.scale.setScalar(fini ? 1 + .08 * backOut(clamp((a - .4) / .4)) : 1 + Math.sin(t * 2.2) * .01);
      anim(t, a, fini);
    },
    surf: { x0: -.8, x1: .8, z0: -.77, z1: -.07, y: by + .006 },
    shots: {
      ouverture: (C, H) => ({ p0: V(H.x - .04, H.y + .14, H.z + 4.8), p1: V(H.x - .04, H.y + .1, H.z + 4.3), c0: V(H.x - .05, H.y - .1, H.z + .3), c1: V(H.x - .05, H.y - .13, H.z + .3) }),
      panneau: () => ({ p0: V(-.62, 1.82, 1.0), p1: V(-.63, 1.82, .85), c0: V(-.92, 1.8, -.75), c1: V(-.92, 1.8, -.75) }),
    },
    desk: { hA: [.28, .7, .42], hB: [-.28, .7, .42], pA: [1, -.5, -.3], pB: [-1, -.5, -.3] },
    type: { hA: [.02, .71, .48], hB: [-.2, .71, .48], pA: [1, -.8, 0], pB: [-1, -.8, 0], head: [.22, -.06, 0], lean: .12 },
  };
}
