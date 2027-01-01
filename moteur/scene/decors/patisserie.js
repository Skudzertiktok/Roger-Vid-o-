// Décor « patisserie » (épisode 54, astuce Claude) : le laboratoire de pâtisserie de Léo. Une pièce montée de mariage
// penche dangereusement sur le plan de travail ; au mur, le calcul du prix de revient faux (réponse trop rapide de
// Claude), barré en rouge.
// États : "" le calcul faux · "reflexion" : le panneau pivote et montre le calcul détaillé, juste ; la pièce montée
// se redresse.
import outils from "./_outils.js";

export default function patisserie(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, rnd, clamp, backOut } = k;
  const o = outils(k), lx = -.15, lz = -1.08, by = .95, MZ = -1.9;
  scene.background = new THREE.Color("#2a2230");
  renderer.toneMappingExposure = 1.08;
  scene.add(new THREE.HemisphereLight("#fff2e4", "#4c3f55", 1.25));
  o.lampe("#ffe2b0", 3.3, 4, [lx - .5, 2.35, -.5], { ombre: true });
  const face = new THREE.DirectionalLight("#fff0e0", .85); face.position.set(1, 2.4, 4); scene.add(face);
  o.piece({ mur: "#f4e6ee", murG: "#ead9e3", murD: "#f8edf3", sol: "#7d6c6c", plafond: "#f2ede6", z: MZ, haut: 3.0 });


  mesh(box(1.6, .04, .7), mat("#e8e2ea"), 0, by - .02, -.42, scene);
  mesh(box(1.6, by - .04, .04), "#c9c2d6", 0, (by - .04) / 2, -.09, scene);
  const pm = o.groupe(.45, by, -.42);
  [[.22, .14], [.17, .13], [.12, .12], [.08, .11]].reduce((y, [r, hh], i) => { mesh(o.cyl(r, r, hh, 20), ["#fff6e6", "#ffe0ea", "#fff6e6", "#ffe0ea"][i], 0, y + hh / 2, 0, pm); mesh(new THREE.TorusGeometry(r, .012, 6, 20), "#ff9aa8", 0, y + hh, 0, pm).rotation.x = Math.PI / 2; return y + hh; }, 0);
  const coeur = mesh(o.ico(.04, 1), "#e2473b", 0, .56, 0, pm);
  const fouet = o.groupe(-.45, by + .05, -.4); fouet.rotation.z = 1.2; mesh(o.cyl(.015, .015, .25, 6), "#9aa0ad", 0, 0, 0, fouet); mesh(o.ico(.05, 1), "#c9cfdd", 0, .15, 0, fouet);
  for (let i = 0; i < 3; i++) mesh(o.cyl(.06, .07, .1, 10), ["#f4f1e8", "#ffd166", "#8a5a3c"][i], -.2 + i * .15, by + .05, -.6, scene);
  const AVANT = (g, w, h) => {
    g.fillStyle = "#fffdf8"; g.fillRect(0, 0, w, h); g.fillStyle = "#1b1320"; g.font = "900 40px 'Segoe UI Black', sans-serif"; g.fillText("Pièce montée", 30, 70); g.fillText("120 parts", 30, 120);
    g.font = "800 34px 'Segoe UI', sans-serif"; ["Farine, beurre…", "Œufs, sucre…", "Main-d'œuvre : ?", "Électricité : ?"].forEach((s, i) => g.fillText(s, 30, 220 + i * 70));
    g.fillStyle = "#1b1320"; g.font = "900 60px 'Segoe UI Black', sans-serif"; g.fillText("Prix : 90 €", 30, 620);
    g.strokeStyle = "#e2473b"; g.lineWidth = 12; g.beginPath(); g.moveTo(20, 660); g.lineTo(w - 20, 540); g.stroke(); g.fillStyle = "#c0322a"; g.font = "900 44px 'Segoe UI Black', sans-serif"; g.fillText("Trop vite. Faux.", 30, 760);
  };
  const APRES = (g, w, h) => {
    g.fillStyle = "#fffdf8"; g.fillRect(0, 0, w, h); g.fillStyle = "#e06a1f"; g.font = "900 40px 'Segoe UI Black', sans-serif"; g.fillText("Réflexion : calcul détaillé", 24, 70, w - 40);
    [["Ingrédients", "182 €"], ["Main-d'œuvre 9 h", "225 €"], ["Énergie, emballage", "38 €"], ["Marge 30 %", "134 €"]].forEach(([a, b], i) => { const y = 120 + i * 110; g.fillStyle = i % 2 ? "#f6f2fb" : "#fff"; g.fillRect(20, y, w - 40, 100); g.fillStyle = "#1b1320"; g.font = "800 34px 'Segoe UI', sans-serif"; g.fillText(a, 36, y + 62); g.textAlign = "right"; g.fillText(b, w - 36, y + 62); g.textAlign = "left"; });
    g.fillStyle = "#12b76a"; g.beginPath(); g.roundRect(20, 600, w - 40, 150, 24); g.fill(); g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "900 64px 'Segoe UI Black', sans-serif"; g.fillText("Prix : 579 €", w / 2, 700);
  };
  const anim = (t, a, fini) => { const k2 = fini ? Math.max(0, 1 - a * 2) : 1; pm.rotation.z = (.18 + Math.sin(t * 2) * .03) * k2; coeur.position.y = .56 + Math.abs(Math.sin(t * 3)) * .01; };
  // ---------- le grand panneau du problème, à gauche de Léo ----------
  const pan = o.groupe(-.92, 1.62, -.75); pan.rotation.y = .35;
  mesh(box(.56, .9, .04), "#5a3d2b", 0, 0, 0, pan);
  const tx = o.toile(560, 900, AVANT);
  const sm = new THREE.MeshBasicMaterial({ map: tx }); const sc = new THREE.Mesh(new THREE.PlaneGeometry(.52, .86), sm); sc.position.z = .021; pan.add(sc);
  const tx2 = o.toile(560, 900, APRES);

  const leo = [lx, .33, lz]; o.jambes("debout", leo);
  const eX = (k.tl.decor || []).find(e => e.etat === "reflexion"), tX = eX ? eX.t : 1e9;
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
