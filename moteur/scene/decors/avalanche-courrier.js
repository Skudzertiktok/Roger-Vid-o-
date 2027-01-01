// Décor « avalanche-courrier » (épisode 52, astuce Claude) : le bureau de Léo au retour des fêtes. Une boîte aux lettres
// géante déborde et crache des enveloppes en continu ; un tas d'enveloppes monte sur le bureau.
// États : "" l'avalanche · "tri" : le panneau pivote et montre un résumé propre des 3 mails importants ; les enveloppes
// s'arrêtent de tomber.
import outils from "./_outils.js";

export default function avalancheCourrier(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, rnd, clamp, backOut } = k;
  const o = outils(k), lx = -.15, lz = -1.08, by = .95, MZ = -1.9;
  scene.background = new THREE.Color("#22314a");
  renderer.toneMappingExposure = 1.08;
  scene.add(new THREE.HemisphereLight("#fff2e4", "#3c4d6e", 1.25));
  o.lampe("#ffe2b0", 3.3, 4, [lx - .5, 2.35, -.5], { ombre: true });
  const face = new THREE.DirectionalLight("#fff0e0", .85); face.position.set(1, 2.4, 4); scene.add(face);
  o.piece({ mur: "#e3d9c6", murG: "#d6cbb6", murD: "#ebe2d1", sol: "#6a7488", plafond: "#f2ede6", z: MZ, haut: 3.0 });


  const bal = o.groupe(1.05, 1.5, MZ + .3); mesh(box(.6, .5, .45), "#ffd166", 0, 0, 0, bal); mesh(box(.42, .06, .02), "#1b1320", 0, .1, .23, bal);
  mesh(o.cyl(.04, .04, 1.5, 8), "#5a3d2b", 0, -.98, 0, bal);
  const env = Array.from({ length: 14 }, (_, i) => ({ m: mesh(box(.2, .012, .13), mat(["#fbf7ef", "#f4e3c1", "#e8f1ff"][i % 3]), 0, 0, 0, scene), ph: i / 14 }));
  mesh(box(1.6, .04, .7), mat("#a8724a"), 0, by - .02, -.42, scene);
  mesh(box(1.6, by - .04, .04), "#8a5a3c", 0, (by - .04) / 2, -.09, scene);
  const tas = []; for (let i = 0; i < 30; i++) { const e = mesh(box(.2, .012, .13), mat(["#fbf7ef", "#f4e3c1", "#e8f1ff"][i % 3]), .35 + (rnd() - .5) * .4, by + .01 + i * .009, -.45 + (rnd() - .5) * .2, scene); e.rotation.y = rnd() * 3; tas.push(e); }
  o.ordi(-.35, by, -.45, { ry: .3, w: .34 });
  const AVANT = (g, w, h) => {
    g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.fillStyle = "#c5221f"; g.fillRect(0, 0, w, 100); g.fillStyle = "#fff"; g.font = "900 46px 'Segoe UI Black', sans-serif"; g.fillText("Boîte de réception", 24, 66, w - 40);
    g.fillStyle = "#c5221f"; g.font = "900 90px 'Segoe UI Black', sans-serif"; g.fillText("312", 30, 210); g.font = "800 34px 'Segoe UI', sans-serif"; g.fillText("non lus", 230, 205);
    const l = ["Promo -70 % !!!", "Newsletter n°48", "RE: RE: RE: devis", "Votre colis…", "URGENT ?", "Facture 12/2026", "Joyeuses fêtes 🎄", "Promo -80 % !!!"];
    l.forEach((s, i) => { g.fillStyle = i % 2 ? "#f6f6f6" : "#fff"; g.fillRect(0, 250 + i * 80, w, 80); g.fillStyle = "#1b1320"; g.font = "800 32px 'Segoe UI', sans-serif"; g.fillText(s, 30, 300 + i * 80, w - 60); });
  };
  const APRES = (g, w, h) => {
    g.fillStyle = "#fffaf3"; g.fillRect(0, 0, w, h); g.fillStyle = "#e06a1f"; g.font = "900 44px 'Segoe UI Black', sans-serif"; g.fillText("À traiter : 3", 30, 80);
    [["Facture fournisseur", "à payer avant le 10"], ["Mme Roux", "veut un devis"], ["Banque", "rendez-vous jeudi"]].forEach(([a, b], i) => { const y = 130 + i * 190; g.fillStyle = "#e8f8ef"; g.beginPath(); g.roundRect(24, y, w - 48, 160, 22); g.fill(); g.fillStyle = "#0b7a47"; g.font = "900 40px 'Segoe UI Black', sans-serif"; g.fillText((i + 1) + ". " + a, 44, y + 65, w - 90); g.fillStyle = "#1b1320"; g.font = "800 32px 'Segoe UI', sans-serif"; g.fillText(b, 44, y + 120); });
    g.fillStyle = "#6b6478"; g.font = "800 30px 'Segoe UI', sans-serif"; g.fillText("309 autres : pas urgents", 30, 760);
  };
  const anim = (t, a, fini) => { env.forEach(({ m, ph }, i) => { const u = (t * .45 + ph) % 1, k2 = fini ? Math.max(0, 1 - a * 2) : 1; m.visible = k2 > .02; m.position.set(1.05 - u * .8 + Math.sin(i) * .1, 1.5 - u * u * .55, MZ + .6 + u * 1.2); m.rotation.set(u * 5 + i, u * 3, u * 4); }); };
  // ---------- le grand panneau du problème, à gauche de Léo ----------
  const pan = o.groupe(-.92, 1.62, -.75); pan.rotation.y = .35;
  mesh(box(.56, .9, .04), "#5a3d2b", 0, 0, 0, pan);
  const tx = o.toile(560, 900, AVANT);
  const sm = new THREE.MeshBasicMaterial({ map: tx }); const sc = new THREE.Mesh(new THREE.PlaneGeometry(.52, .86), sm); sc.position.z = .021; pan.add(sc);
  const tx2 = o.toile(560, 900, APRES);

  const leo = [lx, .33, lz]; o.jambes("debout", leo);
  const eX = (k.tl.decor || []).find(e => e.etat === "tri"), tX = eX ? eX.t : 1e9;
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
