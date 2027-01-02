// Décor « nuage-fichiers » (épisode 55, astuce Claude) : le bureau de Léo sous un gros nuage de fichiers. Des dizaines
// de documents identiques « Document sans titre » tournent autour d'un nuage gris au-dessus de lui.
// États : "" le nuage de fichiers · "trouve" : les fichiers s'éloignent, le panneau affiche « Tarifs 2026 » avec le
// bon prix en vert.
import outils from "./_outils.js";

export default function nuageFichiers(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, rnd, clamp, backOut } = k;
  const o = outils(k), lx = -.15, lz = -1.08, by = .95, MZ = -1.9;
  scene.background = new THREE.Color("#1d2a3e");
  renderer.toneMappingExposure = 1.08;
  scene.add(new THREE.HemisphereLight("#fff2e4", "#3a4c6a", 1.25));
  o.lampe("#ffe2b0", 3.3, 4, [lx - .5, 2.35, -.5], { ombre: true });
  const face = new THREE.DirectionalLight("#fff0e0", .85); face.position.set(1, 2.4, 4); scene.add(face);
  o.piece({ mur: "#cfe0ef", murG: "#c2d4e6", murD: "#d9e8f4", sol: "#5b6a7e", plafond: "#f2ede6", z: MZ, haut: 3.0 });


  const nu = o.nuage(.55, 2.35, -1.5, .7, "#d9dde8");
  const doc = o.toile(120, 150, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.fillStyle = "#4285f4"; g.fillRect(0, 0, w, 24); g.fillStyle = "#8a8296"; for (let i = 0; i < 6; i++) g.fillRect(12, 40 + i * 16, 90 - (i % 3) * 15, 6); g.fillStyle = "#1b1320"; g.font = "800 13px 'Segoe UI', sans-serif"; g.fillText("sans titre", 12, 140); });
  const fic = Array.from({ length: 18 }, (_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.16, .2), new THREE.MeshBasicMaterial({ map: doc, side: THREE.DoubleSide })); scene.add(m); return { m, a: i / 18 * 6.28, r: .45 + (i % 3) * .2, y: 1.85 + (i % 4) * .12 }; });
  mesh(box(1.6, .04, .7), mat("#d9b07c"), 0, by - .02, -.42, scene);
  for (const [x, z] of [[-.75, -.73], [.75, -.73], [-.75, -.11], [.75, -.11]]) mesh(box(.04, by - .04, .04), "#2b2836", x, (by - .04) / 2, z, scene);
  o.ordi(.3, by, -.45, { ry: -.3, w: .36 }); const ta = o.tasse(-.4, by, -.35, "#4285f4");
  const AVANT = (g, w, h) => {
    g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.fillStyle = "#1b1320"; g.font = "900 42px 'Segoe UI Black', sans-serif"; g.fillText("Mon Drive", 24, 64);
    for (let i = 0; i < 9; i++) { const y = 100 + i * 84; g.fillStyle = i % 2 ? "#f6f7fb" : "#fff"; g.fillRect(0, y, w, 84); g.fillStyle = "#4285f4"; g.fillRect(24, y + 22, 34, 40); g.fillStyle = "#1b1320"; g.font = "800 30px 'Segoe UI', sans-serif"; g.fillText(`Document sans titre (${[3, 7, 12, 14, 19, 22, 27, 31, 37][i]})`, 76, y + 54, w - 90); }
    g.fillStyle = "#c0322a"; g.font = "900 36px 'Segoe UI Black', sans-serif"; g.fillText("… 812 fichiers", 24, 880);
  };
  const APRES = (g, w, h) => {
    g.fillStyle = "#fffaf3"; g.fillRect(0, 0, w, h); g.fillStyle = "#0f9d58"; g.fillRect(0, 0, w, 100); g.fillStyle = "#fff"; g.font = "900 44px 'Segoe UI Black', sans-serif"; g.fillText("Tarifs 2026", 24, 66);
    g.fillStyle = "#6b6478"; g.font = "800 30px 'Segoe UI', sans-serif"; g.fillText("trouvé dans ton Drive ✓", 24, 160);
    [["Bouquet S", "18 €"], ["Bouquet M", "24 €"], ["Bouquet L", "35 €"]].forEach(([a, b], i) => { const y = 220 + i * 150; g.fillStyle = i === 1 ? "#e8f8ef" : "#f4f1fa"; g.beginPath(); g.roundRect(24, y, w - 48, 120, 20); g.fill(); g.fillStyle = i === 1 ? "#0b7a47" : "#1b1320"; g.font = "900 44px 'Segoe UI Black', sans-serif"; g.fillText(a, 50, y + 76); g.textAlign = "right"; g.fillText(b, w - 50, y + 76); g.textAlign = "left"; });
  };
  const anim = (t, a, fini) => { nu.position.x = .55 + Math.sin(t * .4) * .05; fic.forEach(({ m, a: a0, r, y }, i) => { const f = fini ? Math.min(1, a * .8) : 0, an = a0 + t * .6; m.visible = f < .98; m.position.set(.55 + Math.cos(an) * (r + f * 2), y + f, -1.45 + Math.sin(an) * .2); m.rotation.y = an; }); };
  // ---------- le grand panneau du problème, à gauche de Léo ----------
  const pan = o.groupe(-.92, 1.62, -.75); pan.rotation.y = .35;
  mesh(box(.56, .9, .04), "#5a3d2b", 0, 0, 0, pan);
  const tx = o.toile(560, 900, AVANT);
  const sm = new THREE.MeshBasicMaterial({ map: tx }); const sc = new THREE.Mesh(new THREE.PlaneGeometry(.52, .86), sm); sc.position.z = .021; pan.add(sc);
  const tx2 = o.toile(560, 900, APRES);

  const leo = [lx, .33, lz]; o.jambes("debout", leo);
  const eX = (k.tl.decor || []).find(e => e.etat === "trouve"), tX = eX ? eX.t : 1e9;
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
