// Décor « onglets » (épisode 53, astuce Claude) : le bureau de Léo, la nuit. Il compare des terminaux de paiement :
// autour de lui flottent des dizaines d'onglets de navigateur (cartes colorées « Comparatif », « Avis », « Tarifs »…)
// et un panneau affiche « 47 onglets ouverts ».
// États : "" les onglets · "research" : les onglets s'envolent, le panneau affiche une synthèse avec trois offres et
// leurs sources.
import outils from "./_outils.js";

export default function onglets(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, rnd, clamp, backOut } = k;
  const o = outils(k), lx = -.15, lz = -1.08, by = .95, MZ = -1.9;
  scene.background = new THREE.Color("#161a2c");
  renderer.toneMappingExposure = 1.08;
  scene.add(new THREE.HemisphereLight("#fff2e4", "#2e3558", 1.25));
  o.lampe("#ffe2b0", 3.3, 4, [lx - .5, 2.35, -.5], { ombre: true });
  const face = new THREE.DirectionalLight("#fff0e0", .85); face.position.set(1, 2.4, 4); scene.add(face);
  o.piece({ mur: "#2d3354", murG: "#282d4b", murD: "#333a5e", sol: "#4c4658", plafond: "#f2ede6", z: MZ, haut: 3.0 });


  const ong = [];
  const lbl = ["Comparatif", "Avis", "Tarifs", "Forum", "Frais ?", "Top 10", "Contrat", "SumUp ?", "Avis 2", "Promo"];
  for (let i = 0; i < 16; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(.34, .2), new THREE.MeshBasicMaterial({ transparent: true, map: o.toile(340, 200, (g, w, h) => { g.fillStyle = ["#ffd166", "#9fe0ff", "#ff9aa8", "#b8f28f", "#c7a8ff"][i % 5]; g.beginPath(); g.roundRect(0, 0, w, h, 18); g.fill(); g.fillStyle = "#1b1320"; g.font = "900 42px 'Segoe UI Black', sans-serif"; g.fillText(lbl[i % lbl.length], 18, 70, w - 30); g.fillStyle = "rgba(0,0,0,.25)"; for (let j = 0; j < 3; j++) g.fillRect(18, 100 + j * 28, 200 + (j * 50) % 90, 12); }) }));
    scene.add(p); ong.push({ p, a: i / 16 * 6.28, r: .5 + (i % 3) * .22, y: 1.2 + (i % 5) * .22 }); }
  mesh(box(1.6, .04, .7), mat("#3b2f4f"), 0, by - .02, -.42, scene);
  for (const [x, z] of [[-.75, -.73], [.75, -.73], [-.75, -.11], [.75, -.11]]) mesh(box(.04, by - .04, .04), "#2b2836", x, (by - .04) / 2, z, scene);
  o.ordi(.3, by, -.45, { ry: -.3, w: .36 }); const tas = o.tasse(-.4, by, -.35, "#ff9f45");
  const AVANT = (g, w, h) => {
    g.fillStyle = "#f1f3f8"; g.fillRect(0, 0, w, h); for (let r = 0; r < 6; r++) for (let c = 0; c < 4; c++) { g.fillStyle = ["#dfe4ee", "#e9ecf3"][(r + c) % 2]; g.beginPath(); g.roundRect(10 + c * 137, 20 + r * 60, 128, 50, 10); g.fill(); }
    g.fillStyle = "#c0322a"; g.font = "900 110px 'Segoe UI Black', sans-serif"; g.textAlign = "center"; g.fillText("47", w / 2, 560); g.font = "900 48px 'Segoe UI Black', sans-serif"; g.fillText("onglets ouverts", w / 2, 630);
    g.fillStyle = "#1b1320"; g.font = "800 34px 'Segoe UI', sans-serif"; g.fillText("… depuis trois jours", w / 2, 720);
  };
  const APRES = (g, w, h) => {
    g.fillStyle = "#fffaf3"; g.fillRect(0, 0, w, h); g.fillStyle = "#e06a1f"; g.font = "900 44px 'Segoe UI Black', sans-serif"; g.fillText("Synthèse : 3 offres", 30, 80);
    ["Offre A · sans abonnement", "Offre B · frais les plus bas", "Offre C · caisse incluse"].forEach((s, i) => { const y = 130 + i * 170; g.fillStyle = "#f1ecfb"; g.beginPath(); g.roundRect(24, y, w - 48, 140, 22); g.fill(); g.fillStyle = "#1b1320"; g.font = "900 36px 'Segoe UI Black', sans-serif"; g.fillText(s, 44, y + 60, w - 90); g.fillStyle = "#2a5bd7"; g.font = "800 30px 'Segoe UI', sans-serif"; g.fillText("🔗 sources", 44, y + 112); });
    g.fillStyle = "#12b76a"; g.font = "900 40px 'Segoe UI Black', sans-serif"; g.fillText("0 onglet ouvert ✓", 30, 760);
  };
  const anim = (t, a, fini) => { ong.forEach(({ p, a: a0, r, y }, i) => { const f = fini ? Math.min(1, a * .8) : 0; const an = a0 + t * .35; p.visible = f < .98; p.position.set(.2 + Math.cos(an) * (r + .5 + f * 2), y + .35 + f * 1.5 + Math.sin(t + i) * .03, -1.62 + Math.sin(an) * .12); p.lookAt(.2, 1.6, 4); }); };
  // ---------- le grand panneau du problème, à gauche de Léo ----------
  const pan = o.groupe(-.92, 1.62, -.75); pan.rotation.y = .35;
  mesh(box(.56, .9, .04), "#5a3d2b", 0, 0, 0, pan);
  const tx = o.toile(560, 900, AVANT);
  const sm = new THREE.MeshBasicMaterial({ map: tx }); const sc = new THREE.Mesh(new THREE.PlaneGeometry(.52, .86), sm); sc.position.z = .021; pan.add(sc);
  const tx2 = o.toile(560, 900, APRES);

  const leo = [lx, .33, lz]; o.jambes("debout", leo);
  const eX = (k.tl.decor || []).find(e => e.etat === "research"), tX = eX ? eX.t : 1e9;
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
