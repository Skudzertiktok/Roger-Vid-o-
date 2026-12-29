// Décor « vitrine-ecran » (épisode 44, astuce Claude) : la boutique de Léo, l'ordinateur de la caisse branché sur un
// grand écran mural que tout le monde voit. L'historique de Claude s'y affiche en gros : « Idée cadeau pour Julie »,
// « Régime avant l'été »… Une cliente (silhouette) lit par la vitrine.
// États : "" l'historique affiché · "incognito" : l'écran passe en noir avec un fantôme et la mention « Incognito »,
// l'historique disparaît.
import outils from "./_outils.js";

export default function vitrineEcran(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, rnd, clamp, backOut } = k;
  const o = outils(k), lx = -.15, lz = -1.08, by = .95, MZ = -1.9;
  scene.background = new THREE.Color("#203040");
  renderer.toneMappingExposure = 1.1;
  scene.add(new THREE.HemisphereLight("#fff4e6", "#3a4a6a", 1.25));
  o.lampe("#ffe2b0", 3.2, 4, [lx - .5, 2.4, -.5], { ombre: true });
  const face = new THREE.DirectionalLight("#fff4e6", .85); face.position.set(1, 2.4, 4); scene.add(face);

  o.piece({ mur: "#e8ddd0", murG: "#ddd1c3", murD: "#efe5d9", sol: "#5d6b7a", plafond: "#f4efe8", z: MZ, haut: 3.0 });
  mesh(box(12, .9, .03), "#2b8a8f", 0, .45, MZ + .075, scene);
  for (const y of [1.0, 1.45]) { mesh(box(.9, .03, .26), "#c79a68", -1.45, y, MZ + .16, scene); for (let i = 0; i < 4; i++) mesh(o.cyl(.05, .05, .2, 8), ["#e2473b", "#ffd166", "#7b4fe0", "#12b76a"][i], -1.75 + i * .2, y + .11, MZ + .16, scene); }
  o.plante(1.8, 0, -1.3, 1.1);

  // ---------- le grand écran mural ----------
  const ex = -.78, ey = 2.12, W = 1.0, H = .6;
  const ecran = o.groupe(ex, ey, MZ + .1);
  mesh(box(W + .06, H + .06, .05), "#15131c", 0, 0, 0, ecran);
  const histo = o.toile(1200, 720, (g, w, h) => {
    g.fillStyle = "#f6f3ee"; g.fillRect(0, 0, w, h); g.fillStyle = "#e9e3da"; g.fillRect(0, 0, 330, h);
    g.fillStyle = "#e06a1f"; g.font = "900 46px 'Segoe UI Black', sans-serif"; g.fillText("Claude", 40, 80);
    g.fillStyle = "#6b6478"; g.font = "800 28px 'Segoe UI', sans-serif"; g.fillText("Récents", 40, 150);
    const l = ["Idée cadeau pour Julie 🎁", "Régime avant l'été", "Mon fournisseur m'énerve", "Faire semblant d'aimer le jazz"];
    l.forEach((s, i) => { g.fillStyle = i === 0 ? "#ffd9b8" : "#f6f3ee"; g.beginPath(); g.roundRect(360, 60 + i * 160, 800, 130, 22); g.fill(); g.fillStyle = "#1b1320"; g.font = "900 54px 'Segoe UI Black', sans-serif"; g.fillText(s, 390, 145 + i * 160, 750); });
  });
  const inco = o.toile(1200, 720, (g, w, h) => {
    g.fillStyle = "#16141c"; g.fillRect(0, 0, w, h); g.strokeStyle = "#000"; g.lineWidth = 30; g.strokeRect(0, 0, w, h);
    g.fillStyle = "#fff"; g.font = "900 60px 'Segoe UI Black', sans-serif"; g.fillText("Incognito", 60, 110);
    // fantôme
    g.fillStyle = "#f4f1ff"; g.beginPath(); g.arc(600, 330, 140, Math.PI, 0); g.lineTo(740, 520); for (let i = 0; i < 4; i++) { g.lineTo(740 - 35 - i * 70, 480); g.lineTo(740 - 70 - i * 70, 520); } g.closePath(); g.fill();
    g.fillStyle = "#16141c"; g.beginPath(); g.arc(550, 320, 22, 0, 7); g.arc(650, 320, 22, 0, 7); g.fill();
    g.fillStyle = "#b9b3c9"; g.textAlign = "center"; g.font = "800 40px 'Segoe UI', sans-serif"; g.fillText("Pas d'historique. Pas de mémoire.", w / 2, 640);
  });
  const sm = new THREE.MeshBasicMaterial({ map: histo }); const sc = new THREE.Mesh(new THREE.PlaneGeometry(W, H), sm); sc.position.z = .03; ecran.add(sc);
  // câble qui descend vers la caisse
  mesh(box(.02, ey - H / 2 - by, .02), "#15131c", ex + W / 2 - .1, (ey - H / 2 + by) / 2, MZ + .12, scene);

  // ---------- la caisse ----------
  mesh(box(1.6, .04, .7), mat("#3d4a5c"), 0, by - .02, -.42, scene);
  mesh(box(1.6, by - .04, .04), "#2e3846", 0, (by - .04) / 2, -.09, scene);
  o.ordi(.35, by, -.45, { ry: -.3, w: .36 });
  const sac = o.groupe(-.55, by, -.4); mesh(box(.22, .26, .12), "#e2473b", 0, .13, 0, sac); mesh(new THREE.TorusGeometry(.06, .01, 5, 12, Math.PI), "#1b1320", 0, .28, 0, sac);
  // la cliente qui lit (silhouette) derrière la vitre à droite
  const cl = o.groupe(1.55, 0, -1.4); mesh(o.cyl(.16, .2, .9, 10), "#7b4fe0", 0, .95, 0, cl); mesh(o.ico(.14, 1), "#f0c9a8", 0, 1.55, 0, cl); mesh(o.ico(.15, 1), "#4a2d1f", 0, 1.62, -.03, cl);
  const lun = mesh(box(.2, .04, .02), "#1b1320", 0, 1.56, .13, cl);

  const leo = [lx, .33, lz]; o.jambes("debout", leo);
  const eI = (k.tl.decor || []).find(e => e.etat === "incognito"), tI = eI ? eI.t : 1e9;
  return {
    leo, nuit: false,
    update(t) {
      const a = t - tI, fini = a >= 0;
      const m = fini && a > .25 ? inco : histo; if (sm.map !== m) { sm.map = m; sm.needsUpdate = true; }
      sc.scale.y = fini ? (a < .25 ? Math.max(.02, 1 - a * 4) : Math.min(1, (a - .25) * 4)) : 1;
      cl.rotation.y = -.6 + Math.sin(t * .8) * .08; cl.position.x = 1.55 + (fini ? Math.min(.6, a * .5) : Math.sin(t * .5) * .03);
      lun.scale.x = 1 + Math.max(0, Math.sin(t * 3)) * .1;
    },
    surf: { x0: -.8, x1: .8, z0: -.77, z1: -.07, y: by + .006 },
    shots: {
      ouverture: (C, H2) => ({ p0: V(H2.x + .05, H2.y + .22, H2.z + 4.4), p1: V(H2.x + .05, H2.y + .18, H2.z + 3.8), c0: V(H2.x + .0, H2.y + .05, H2.z + .3), c1: V(H2.x + .0, H2.y + .02, H2.z + .3) }),
      ecran: () => ({ p0: V(ex - .1, ey - .1, .35), p1: V(ex - .08, ey - .1, .15), c0: V(ex, ey, MZ), c1: V(ex, ey, MZ) }),
    },
    desk: { hA: [.28, .7, .42], hB: [-.28, .7, .42], pA: [1, -.5, -.3], pB: [-1, -.5, -.3] },
    type: { hA: [.02, .71, .48], hB: [-.2, .71, .48], pA: [1, -.8, 0], pB: [-1, -.8, 0], head: [.22, -.06, 0], lean: .12 },
  };
}
