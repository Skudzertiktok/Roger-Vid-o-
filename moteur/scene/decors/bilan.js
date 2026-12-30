// Décor « bilan » (épisode 48, astuce Claude) : le bureau de Léo un soir de bilan. Trois ans de ventes en papier :
// des classeurs « VENTES 2024 / 2025 / 2026 » qui débordent et une montagne de relevés. Un panneau montre un tableau
// de chiffres illisible.
// États : "" les chiffres · "graphique" : le panneau pivote et affiche un graphique en barres, décembre en vert.
import outils from "./_outils.js";

export default function bilan(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, rnd, clamp, backOut } = k;
  const o = outils(k), lx = -.15, lz = -1.08, by = .95, MZ = -1.9;
  scene.background = new THREE.Color("#232a3a");
  renderer.toneMappingExposure = 1.08;
  scene.add(new THREE.HemisphereLight("#fff2e4", "#3d4860", 1.25));
  o.lampe("#ffe2b0", 3.3, 4, [lx - .5, 2.35, -.5], { ombre: true });
  const face = new THREE.DirectionalLight("#fff0e0", .85); face.position.set(1, 2.4, 4); scene.add(face);
  o.piece({ mur: "#3f6b5e", murG: "#38604f", murD: "#467669", sol: "#6e5e52", plafond: "#f2ede6", z: MZ, haut: 3.0 });

  const coul = ["#e2473b", "#ffd166", "#2b8a8f", "#7b4fe0"];
  for (let r = 0; r < 2; r++) { const y = 1.15 + r * .55; mesh(box(2.2, .03, .3), "#c79a68", .55, y - .02, MZ + .17, scene);
    for (let i = 0; i < 8; i++) { const b = mesh(box(.12, .42, .28), coul[(i + r) % 4], -.3 + i * .25, y + .21, MZ + .17, scene); b.rotation.z = (i % 3 === 2) ? .12 : 0; } }
  const lab = (txt, x, y) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(.34, .1), new THREE.MeshBasicMaterial({ map: o.toile(340, 100, (g, w, h) => { g.fillStyle = "#fbf7ef"; g.fillRect(0, 0, w, h); g.fillStyle = "#1b1320"; g.textAlign = "center"; g.font = "900 38px 'Segoe UI Black', sans-serif"; g.fillText(txt, w / 2, 66); }) })); p.position.set(x, y, MZ + .33); scene.add(p); };
  lab("VENTES 2024", .1, 1.9); lab("VENTES 2025", .65, 1.9); lab("VENTES 2026", 1.2, 1.9);
  mesh(box(1.6, .04, .7), mat("#d9b07c"), 0, by - .02, -.42, scene);
  for (const [x, z] of [[-.75, -.73], [.75, -.73], [-.75, -.11], [.75, -.11]]) mesh(box(.04, by - .04, .04), "#2b2836", x, (by - .04) / 2, z, scene);
  const papiers = []; for (let i = 0; i < 26; i++) { const f = mesh(box(.28, .01, .2), mat("#fbf8f1"), .35 + (rnd() - .5) * .25, by + .01 + i * .012, -.45 + (rnd() - .5) * .15, scene); f.rotation.y = (rnd() - .5) * .8; papiers.push(f); }
  const vol = Array.from({ length: 6 }, (_, i) => ({ m: mesh(new THREE.PlaneGeometry(.16, .2), mat("#fbf8f1", { side: THREE.DoubleSide }), 0, 0, 0, scene), ph: i / 6 }));
  const AVANT = (g, w, h) => {
    g.fillStyle = "#fffdf8"; g.fillRect(0, 0, w, h); g.fillStyle = "#1b1320"; g.font = "900 40px 'Segoe UI Black', sans-serif"; g.fillText("ventes.csv", 30, 60);
    g.font = "700 22px 'Cascadia Mono', monospace"; g.fillStyle = "#4a4358";
    for (let i = 0; i < 30; i++) g.fillText(`${String(i % 12 + 1).padStart(2, "0")}/${2024 + Math.floor(i / 12)};${(1000 + (i * 397) % 2300)},${(i * 13) % 100};${(i * 7) % 40}`, 30, 110 + i * 25);
  };
  const APRES = (g, w, h) => {
    g.fillStyle = "#fffdf8"; g.fillRect(0, 0, w, h); g.fillStyle = "#e06a1f"; g.font = "900 44px 'Segoe UI Black', sans-serif"; g.fillText("Ventes par mois", 30, 70);
    const v = [5, 4, 6, 6, 7, 5, 4, 3, 6, 7, 9, 14];
    v.forEach((x, i) => { const hh = x * 40; g.fillStyle = i === 11 ? "#12b76a" : "#7b4fe0"; g.fillRect(40 + i * 41, 760 - hh, 30, hh); });
    g.fillStyle = "#1b1320"; g.font = "800 22px 'Segoe UI', sans-serif"; "JFMAMJJASOND".split("").forEach((c, i) => g.fillText(c, 48 + i * 41, 795));
    g.fillStyle = "#12b76a"; g.font = "900 40px 'Segoe UI Black', sans-serif"; g.fillText("Meilleur mois :", 30, 150); g.fillText("DÉCEMBRE ✓", 30, 200);
  };
  const anim = (t, a, fini) => { vol.forEach(({ m, ph }, i) => { const u = (t * .3 + ph) % 1, k2 = fini ? Math.max(0, 1 - a * 1.5) : 1; m.visible = k2 > .02; m.position.set(.35 + Math.sin(u * 6 + i) * .3, by + .2 + u * 1.4, -.45 + Math.cos(u * 4) * .2); m.rotation.set(t * 2 + i, t + i, t); m.scale.setScalar(Math.max(.01, k2)); }); };

  // ---------- le grand panneau du problème, à gauche de Léo ----------
  const pan = o.groupe(-.92, 1.62, -.75); pan.rotation.y = .35;
  mesh(box(.56, .9, .04), "#1b1d24", 0, 0, 0, pan);
  const tx = o.toile(560, 900, AVANT);
  const sm = new THREE.MeshBasicMaterial({ map: tx }); const sc = new THREE.Mesh(new THREE.PlaneGeometry(.52, .86), sm); sc.position.z = .021; pan.add(sc);
  const tx2 = o.toile(560, 900, APRES);

  const leo = [lx, .33, lz]; o.jambes("debout", leo);
  const eX = (k.tl.decor || []).find(e => e.etat === "graphique"), tX = eX ? eX.t : 1e9;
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
