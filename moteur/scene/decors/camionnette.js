// Décor « camionnette » (épisode 46, astuce Claude) : la camionnette de livraison de Léo, garée. Par le pare-brise,
// la rue ; sur le tableau de bord, des colis. Léo tape un long mail à Claude avec un seul pouce sur un téléphone
// géant, plein de fautes ; le compteur de minutes défile.
// États : "" le pouce · "dictee" : le téléphone affiche le micro et une onde, le texte se remplit d'un coup, propre.
import outils from "./_outils.js";

export default function camionnette(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, rnd, clamp, backOut } = k;
  const o = outils(k), lx = -.15, lz = -1.08, by = .95, MZ = -2.4;
  scene.background = new THREE.Color("#8ec5ff");
  renderer.toneMappingExposure = 1.08;
  scene.add(new THREE.HemisphereLight("#fff6e8", "#4a5a7a", 1.3));
  o.soleil("#fff2d8", 1.6, [2, 4, 3], [0, 1, -1]);
  const face = new THREE.DirectionalLight("#fff0e0", .7); face.position.set(1, 2.4, 4); scene.add(face);

  // ---------- dehors : la rue par le pare-brise ----------
  o.ciel([[0, "#6fb2ff"], [1, "#d9ecff"]], { z: -9 });
  o.ville({ couleurs: ["#e9c9a8", "#d9a88a", "#c7d3e0", "#f0dcc0"], allumees: .1, z: -6, y: 0, haut: [1.6, 3.2] });
  mesh(new THREE.PlaneGeometry(14, 8), mat("#7c8190"), 0, .01, -5, scene).rotation.x = -Math.PI / 2;
  const nuages = [o.nuage(-2, 3.2, -8.5, .9), o.nuage(2.5, 3.6, -8.5, 1.1)];

  // ---------- l'habitacle : montants, plafond, tableau de bord ----------
  const tole = mat("#f4f4f6");
  for (const x of [-1.9, 1.9]) mesh(box(.25, 3, .2), tole, x, 1.5, MZ + .4, scene);
  mesh(box(4.2, .35, .3), tole, 0, 2.95, MZ + .4, scene);
  mesh(box(4.2, .6, .5), mat("#2b2f3a"), 0, .3, MZ + .5, scene);
  const vitre = mesh(new THREE.PlaneGeometry(3.6, 2.2), new THREE.MeshBasicMaterial({ color: "#cfe8ff", transparent: true, opacity: .12 }), 0, 1.75, MZ + .4, scene);
  const retro = o.groupe(.2, 2.6, MZ + .6); mesh(box(.32, .1, .04), "#1b1d24", 0, 0, 0, retro);
  const sapinD = o.groupe(.2, 2.4, MZ + .62); mesh(new THREE.ConeGeometry(.05, .14, 5), "#2f8a57", 0, 0, 0, sapinD);

  // ---------- le volant et le tableau de bord devant Léo ----------
  mesh(box(1.6, .04, .7), mat("#3a3f4c"), 0, by - .02, -.42, scene);
  mesh(box(1.6, by - .04, .04), "#2b2f3a", 0, (by - .04) / 2, -.09, scene);
  const vol = o.groupe(-.15, by + .12, -.5); vol.rotation.x = -1.1; mesh(new THREE.TorusGeometry(.2, .025, 8, 24), "#1b1d24", 0, 0, 0, vol); mesh(o.cyl(.05, .05, .03, 12), "#e2473b", 0, 0, 0, vol).rotation.x = Math.PI / 2;
  for (let i = 0; i < 3; i++) o.carton(.35 + i * .22, by, -.45, .18, .12 + (i % 2) * .05, .2, (i - 1) * .2);

  // ---------- le téléphone géant (à gauche de Léo) ----------
  const tel = o.groupe(-.92, 1.62, -.75); tel.rotation.y = .35;
  mesh(box(.5, .92, .04), "#1b1d24", 0, 0, 0, tel);
  const T = (dicte, frac) => (g, w, h) => {
    g.fillStyle = "#fffaf3"; g.fillRect(0, 0, w, h); g.fillStyle = "#e06a1f"; g.font = "900 40px 'Segoe UI Black', sans-serif"; g.fillText("Claude", 30, 60);
    g.fillStyle = "#1b1320"; g.font = "700 30px 'Segoe UI', sans-serif";
    const txt = dicte ? ["Bonjour Monsieur Martin,", "votre commande de six", "chaises arrive demain", "entre 9 h et 11 h.", "Merci de prévenir si", "vous êtes absent.", "Bonne journée, Léo"] : ["Bnojour monsier Marin", "votre comande de sxi", "chiase arive dem"];
    const n = Math.ceil(txt.length * frac); txt.slice(0, n).forEach((l, i) => g.fillText(l, 30, 130 + i * 48));
    if (!dicte) { g.fillStyle = "#e2473b"; g.font = "900 34px 'Segoe UI Black', sans-serif"; g.fillText("⏱ 20 min…", 30, 560); }
    g.fillStyle = "#eee8f6"; g.beginPath(); g.roundRect(20, h - 130, w - 40, 100, 50); g.fill();
    g.fillStyle = dicte ? "#e06a1f" : "#8a8296"; g.beginPath(); g.arc(w - 80, h - 80, 36, 0, 7); g.fill();
    g.fillStyle = "#fff"; g.fillRect(w - 88, h - 102, 16, 30); g.fillRect(w - 96, h - 66, 32, 6);
    if (dicte) { g.fillStyle = "#e06a1f"; for (let i = 0; i < 14; i++) { const hh = 10 + Math.abs(Math.sin(i * 1.7)) * 50; g.fillRect(50 + i * 22, h - 80 - hh / 2, 12, hh); } }
  };
  const tx = o.toile(500, 920, T(false, 1)); const sc = new THREE.Mesh(new THREE.PlaneGeometry(.46, .86), new THREE.MeshBasicMaterial({ map: tx })); sc.position.z = .021; tel.add(sc);
  // le pouce géant qui tape
  const pouce = o.groupe(-.86, 1.35, -.6); const pm = mesh(o.cyl(.06, .07, .22, 10), "#f0c9a8", 0, 0, 0, pouce); pm.rotation.z = .4;

  const leo = [lx, .33, lz]; o.jambes("debout", leo);
  const eD = (k.tl.decor || []).find(e => e.etat === "dictee"), tD = eD ? eD.t : 1e9;
  let last = -1;
  return {
    leo, nuit: false,
    update(t) {
      const a = t - tD, fini = a >= 0;
      nuages.forEach((n, i) => { n.position.x = (i ? 2.5 : -2) + Math.sin(t * .1 + i) * .3; });
      pouce.visible = !fini; pouce.position.y = 1.35 + Math.abs(Math.sin(t * 7)) * .06;
      const etat = fini ? Math.min(10, Math.floor(a * 6)) : -1;
      if (etat !== last) { last = etat; const g = tx.userData.g; T(fini, fini ? Math.min(1, a * .9) : 1)(g, tx.userData.w, tx.userData.h); tx.needsUpdate = true; }
      tel.scale.setScalar(fini ? 1 + .08 * backOut(clamp(a / .4)) : 1);
    },
    surf: { x0: -.8, x1: .8, z0: -.77, z1: -.07, y: by + .006 },
    shots: {
      ouverture: (C, H) => ({ p0: V(H.x - .04, H.y + .14, H.z + 4.8), p1: V(H.x - .04, H.y + .1, H.z + 4.3), c0: V(H.x - .05, H.y - .1, H.z + .3), c1: V(H.x - .05, H.y - .13, H.z + .3) }),
      telephone: () => ({ p0: V(-.62, 1.82, 1.0), p1: V(-.63, 1.82, .85), c0: V(-.92, 1.8, -.75), c1: V(-.92, 1.8, -.75) }),
    },
    desk: { hA: [.28, .7, .42], hB: [-.28, .7, .42], pA: [1, -.5, -.3], pB: [-1, -.5, -.3] },
    type: { hA: [.02, .71, .48], hB: [-.2, .71, .48], pA: [1, -.8, 0], pB: [-1, -.8, 0], head: [.22, -.06, 0], lean: .12 },
  };
}
