// Décor « salon-coiffure » (épisode 50, astuce Claude) : le salon de coiffure de Léo. Deux fauteuils, deux clientes
// arrivées à la même heure ; au mur, l'agenda papier plein de rendez-vous qui se chevauchent, entourés en rouge.
// États : "" l'agenda papier · "agenda" : le panneau pivote et montre un agenda en ligne propre, avec un créneau
// libre en vert ; les clientes arrêtent de taper du pied.
import outils from "./_outils.js";

export default function salonCoiffure(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, rnd, clamp, backOut } = k;
  const o = outils(k), lx = -.15, lz = -1.08, by = .95, MZ = -1.9;
  scene.background = new THREE.Color("#262b3a");
  renderer.toneMappingExposure = 1.08;
  scene.add(new THREE.HemisphereLight("#fff2e4", "#3d4660", 1.25));
  o.lampe("#ffe2b0", 3.3, 4, [lx - .5, 2.35, -.5], { ombre: true });
  const face = new THREE.DirectionalLight("#fff0e0", .85); face.position.set(1, 2.4, 4); scene.add(face);
  o.piece({ mur: "#f0d6dc", murG: "#e6c9d0", murD: "#f6dfe4", sol: "#4c4f5c", plafond: "#f2ede6", z: MZ, haut: 3.0 });


  const cli = [];
  for (const [x, c] of [[.36, "#2b8a8f"], [.8, "#e2654a"]]) {
    const g = o.groupe(x, 0, -1.6); mesh(box(.5, .08, .45), "#1b1d24", 0, .45, 0, g); mesh(box(.5, .55, .08), "#1b1d24", 0, .75, -.2, g); mesh(o.cyl(.05, .07, .45, 8), "#9aa0ad", 0, .22, 0, g);
    const p = o.groupe(0, .5, .02, g); mesh(o.cyl(.13, .15, .45, 10), c, 0, .25, 0, p); mesh(o.ico(.12, 1), "#f0c9a8", 0, .6, 0, p); mesh(o.ico(.13, 1), "#4a2d1f", 0, .66, -.03, p);
    const pied = mesh(box(.08, .05, .16), "#1b1320", .06, -.45, .2, g); cli.push({ g, pied });
  }
  const mir = o.groupe(1.05, 1.75, MZ + .07); mesh(box(1.2, .7, .03), "#c9cfdd", 0, 0, 0, mir); mesh(box(1.26, .76, .02), "#d9b46a", 0, 0, -.02, mir);
  mesh(box(1.6, .04, .7), mat("#e8e2ea"), 0, by - .02, -.42, scene);
  mesh(box(1.6, by - .04, .04), "#c9c2d6", 0, (by - .04) / 2, -.09, scene);
  const cis = o.groupe(.4, by + .02, -.4); for (const s of [-1, 1]) { const l = mesh(box(.18, .015, .03), "#9aa0ad", 0, 0, 0, cis); l.rotation.y = s * .3; }
  const tel = o.groupe(-.4, by, -.45); mesh(box(.1, .01, .19), "#1b1d24", 0, .005, 0, tel);
  const AVANT = (g, w, h) => {
    g.fillStyle = "#fffdf6"; g.fillRect(0, 0, w, h); g.fillStyle = "#1b1320"; g.font = "900 46px 'Segoe UI Black', sans-serif"; g.fillText("JEUDI", 30, 70);
    g.font = "700 34px 'Segoe UI', cursive"; g.fillStyle = "#2a2a6a";
    [["10 h", "Mme Bernard"], ["10 h", "M. Petit ?!"], ["11 h", "Coloration Julie"], ["11 h 30", "Mme Roux"], ["11 h 30", "Karim ??"], ["14 h", "Mme Bernard (encore ?)"]].forEach(([hh, n], i) => { g.fillText(hh, 30, 150 + i * 105); g.fillText(n, 170, 150 + i * 105, w - 190); });
    g.strokeStyle = "#e2473b"; g.lineWidth = 8; for (const y of [175, 490]) { g.beginPath(); g.ellipse(270, y, 250, 75, 0, 0, 7); g.stroke(); }
  };
  const APRES = (g, w, h) => {
    g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.fillStyle = "#4285f4"; g.fillRect(0, 0, w, 90); g.fillStyle = "#fff"; g.font = "900 40px 'Segoe UI Black', sans-serif"; g.fillText("Agenda · jeudi", 30, 60);
    const r = [["10 h", "Mme Bernard", "#c7d8fb"], ["11 h", "Coloration Julie", "#c7d8fb"], ["14 h", "M. Petit", "#c7d8fb"], ["15 h", "LIBRE ✓", "#c9f2dc"], ["16 h", "Mme Roux", "#c7d8fb"]];
    r.forEach(([hh, n, c], i) => { const y = 130 + i * 140; g.fillStyle = "#6b6478"; g.font = "800 32px 'Segoe UI', sans-serif"; g.fillText(hh, 24, y + 70); g.fillStyle = c; g.beginPath(); g.roundRect(140, y, w - 170, 115, 18); g.fill(); g.fillStyle = n.startsWith("LIBRE") ? "#0b7a47" : "#1b1320"; g.font = "900 38px 'Segoe UI Black', sans-serif"; g.fillText(n, 165, y + 72, w - 210); });
  };
  const anim = (t, a, fini) => { cli.forEach(({ pied }, i) => { pied.rotation.x = fini ? 0 : Math.max(0, Math.sin(t * 8 + i * 2)) * .5; }); };
  // ---------- le grand panneau du problème, à gauche de Léo ----------
  const pan = o.groupe(-.92, 1.62, -.75); pan.rotation.y = .35;
  mesh(box(.56, .9, .04), "#5a3d2b", 0, 0, 0, pan);
  const tx = o.toile(560, 900, AVANT);
  const sm = new THREE.MeshBasicMaterial({ map: tx }); const sc = new THREE.Mesh(new THREE.PlaneGeometry(.52, .86), sm); sc.position.z = .021; pan.add(sc);
  const tx2 = o.toile(560, 900, APRES);

  const leo = [lx, .33, lz]; o.jambes("debout", leo);
  const eX = (k.tl.decor || []).find(e => e.etat === "agenda"), tX = eX ? eX.t : 1e9;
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
