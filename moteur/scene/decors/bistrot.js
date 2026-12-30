// Décor « bistrot » (épisode 49, astuce Claude) : le bistrot de Léo après le service. Le planning du personnel est
// gribouillé sur une nappe en papier accrochée au mur : flèches, noms rayés, café renversé. Ardoise et bouteilles.
// États : "" la nappe gribouillée · "excel" : la nappe pivote et devient un fichier « Planning.xlsx » propre, avec
// un bouton « Télécharger ».
import outils from "./_outils.js";

export default function bistrot(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, rnd, clamp, backOut } = k;
  const o = outils(k), lx = -.15, lz = -1.08, by = .95, MZ = -1.9;
  scene.background = new THREE.Color("#2c2430");
  renderer.toneMappingExposure = 1.08;
  scene.add(new THREE.HemisphereLight("#fff2e4", "#4a3c50", 1.25));
  o.lampe("#ffe2b0", 3.3, 4, [lx - .5, 2.35, -.5], { ombre: true });
  const face = new THREE.DirectionalLight("#fff0e0", .85); face.position.set(1, 2.4, 4); scene.add(face);
  o.piece({ mur: "#8a3b3b", murG: "#7d3434", murD: "#964343", sol: "#5a4a3e", plafond: "#f2ede6", z: MZ, haut: 3.0 });

  const ard = o.groupe(.95, 1.95, MZ + .08); mesh(box(.7, .5, .03), "#2b2d2f", 0, 0, 0, ard);
  const ap = new THREE.Mesh(new THREE.PlaneGeometry(.64, .44), new THREE.MeshBasicMaterial({ map: o.toile(640, 440, (g, w, h) => { g.fillStyle = "#2b2d2f"; g.fillRect(0, 0, w, h); g.fillStyle = "#f4f1e8"; g.textAlign = "center"; g.font = "900 56px 'Segoe UI Black', sans-serif"; g.fillText("PLAT DU JOUR", w / 2, 110); g.font = "700 44px 'Segoe UI', sans-serif"; g.fillText("Blanquette", w / 2, 220); g.fillText("14,50 €", w / 2, 300); }) }));
  ap.position.z = .02; ard.add(ap);
  for (let i = 0; i < 7; i++) { const b = o.groupe(.55 + i * .13, 1.32, MZ + .18); mesh(o.cyl(.04, .045, .26, 8), ["#2f6b3a", "#6b2f3a", "#c9a26a"][i % 3], 0, .13, 0, b); mesh(o.cyl(.015, .02, .08, 6), "#1b1320", 0, .3, 0, b); }
  mesh(box(1.1, .03, .22), "#5a3d2b", 1.0, 1.31, MZ + .18, scene);
  mesh(box(1.6, .04, .7), mat("#6b4a35"), 0, by - .02, -.42, scene);
  mesh(box(1.6, by - .04, .04), "#4a3226", 0, (by - .04) / 2, -.09, scene);
  const tasse = o.tasse(.4, by, -.35, "#f4f1e8"); const vap = o.vapeur(.4, by + .1, -.35);
  const AVANT = (g, w, h) => {
    g.fillStyle = "#f7f1e3"; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(120,80,40,.35)"; g.beginPath(); g.arc(380, 640, 90, 0, 7); g.fill();
    g.strokeStyle = "#2a2a6a"; g.lineWidth = 5; g.fillStyle = "#2a2a6a"; g.font = "700 40px 'Segoe UI', cursive";
    ["Lun : Sam ? Inès", "Mar : Tom → Sam", "Mer : ???", "Jeu : Inès (matin)", "Ven : Tom + Sam ?", "Sam : TOUT LE MONDE", "Dim : fermé ?"].forEach((s, i) => { g.save(); g.translate(30, 90 + i * 100); g.rotate((i % 2 ? -1 : 1) * .03); g.fillText(s, 0, 0); g.restore(); });
    g.strokeStyle = "#c0322a"; g.lineWidth = 7; for (const [x0, y0, x1, y1] of [[40, 170, 330, 150], [60, 380, 300, 360], [300, 90, 470, 300]]) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
  };
  const APRES = (g, w, h) => {
    g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.fillStyle = "#1d6f42"; g.fillRect(0, 0, w, 90); g.fillStyle = "#fff"; g.font = "900 42px 'Segoe UI Black', sans-serif"; g.fillText("Planning.xlsx", 30, 60);
    const j = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"], p = ["Inès", "Tom", "Sam", "Inès", "Tom", "Tous", "—"];
    g.strokeStyle = "#cfd8cf"; g.lineWidth = 2; g.font = "800 34px 'Segoe UI', sans-serif";
    j.forEach((d, i) => { const y = 120 + i * 80; g.fillStyle = i % 2 ? "#f2f8f3" : "#fff"; g.fillRect(20, y, w - 40, 80); g.strokeRect(20, y, w - 40, 80); g.fillStyle = "#1b1320"; g.fillText(d, 40, y + 52); g.fillText(p[i], 200, y + 52); g.fillStyle = "#6b6478"; g.fillText(i === 6 ? "" : "9h–17h", 340, y + 52); });
    g.fillStyle = "#1d6f42"; g.beginPath(); g.roundRect(60, 720, w - 120, 110, 30); g.fill(); g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "900 46px 'Segoe UI Black', sans-serif"; g.fillText("⬇ Télécharger", w / 2, 793);
  };
  const anim = (t, a, fini) => { vap(t); };

  // ---------- le grand panneau du problème, à gauche de Léo ----------
  const pan = o.groupe(-.92, 1.62, -.75); pan.rotation.y = .35;
  mesh(box(.56, .9, .04), "#5a3d2b", 0, 0, 0, pan);
  const tx = o.toile(560, 900, AVANT);
  const sm = new THREE.MeshBasicMaterial({ map: tx }); const sc = new THREE.Mesh(new THREE.PlaneGeometry(.52, .86), sm); sc.position.z = .021; pan.add(sc);
  const tx2 = o.toile(560, 900, APRES);

  const leo = [lx, .33, lz]; o.jambes("debout", leo);
  const eX = (k.tl.decor || []).find(e => e.etat === "excel"), tX = eX ? eX.t : 1e9;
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
