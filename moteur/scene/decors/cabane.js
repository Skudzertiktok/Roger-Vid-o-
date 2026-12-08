// Décor « cabane » (épisode 15) : cabane au fond du jardin, matin de brouillard en automne, Léo noyé sous le papier.
import outils from "./_outils.js";

export default function cabane(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, rnd } = k;
  const o = outils(k);
  scene.background = new THREE.Color("#d9cbb8");
  scene.fog = new THREE.Fog("#dccfbe", 3.6, 13);
  renderer.toneMappingExposure = 1.06;
  scene.add(new THREE.HemisphereLight("#fff3e4", "#a5897a", 1.75));
  o.soleil("#ffd9a8", 1.7, [2.8, 2.8, .6], [-.2, .8, -1.1]);
  const face = new THREE.DirectionalLight("#fff0e2", 1.4); face.position.set(-1.3, 1.9, 4); scene.add(face);

  // dehors : brouillard, arbres d'automne, feuilles qui tombent
  o.ciel([[0, "#cdbfb0"], [.6, "#e6d6c0"], [1, "#f3e2c6"]]); o.disque("#fff3da", .8, 1.6, 3.4, -13.6, { transparent: true, opacity: .75 });
  const sol = mesh(new THREE.PlaneGeometry(18, 12), "#b98a52", 0, -.03, -8, scene); sol.rotation.x = -Math.PI / 2;
  for (const [x, z, s, c] of [[.5, -4.4, 1, "#e2843f"], [1.7, -5.2, 1.25, "#d9603a"], [2.9, -4.8, 1.05, "#f0a83f"], [-.8, -5.4, 1.2, "#c9502f"], [-2.2, -4.9, 1.1, "#e8963a"], [1.1, -7, 1.5, "#d98a45"]]) { mesh(o.cyl(.09, .14, 1.9 * s, 6), "#6b4a3a", x, .95 * s, z, scene); for (const [a, b, r] of [[0, 2.3, .72], [.45, 1.95, .5], [-.45, 2.0, .52], [.1, 2.85, .46]]) mesh(o.ico(r * s, 0), c, x + a * s, b * s, z, scene); }
  const fe = Array.from({ length: 26 }, (_, i) => { const m = new THREE.Mesh(new THREE.CircleGeometry(.04, 4), mat(["#e2843f", "#d9603a", "#f0a83f"][i % 3], { side: THREE.DoubleSide })); m.userData = [-.6 + rnd() * 3, rnd(), -2.4 - rnd() * 1.6, rnd() * 6]; scene.add(m); return m; });

  // cabane de planches, fenêtre à droite, lanterne, carte au mur
  const fen = { x0: .42, x1: 1.6, y0: 1.0, y1: 2.2 };
  o.piece({ mur: "#c9a27c", murG: "#bb926b", sol: "#8a5c3a", plafond: "#93613c", fen, haut: 2.9 });
  for (let j = 0; j < 14; j++) { const y = .1 + j * .205, m = "#a9815c"; if (y > fen.y0 - .05 && y < fen.y1 + .05) { mesh(box(2.4, .014, .012), m, -.85, y, -1.835, scene).castShadow = false; } else mesh(box(6, .014, .012), m, .4, y, -1.835, scene).castShadow = false; }
  o.chassis(fen, -1.86, { nx: 2, ny: 2, color: "#f3e3c8" });
  const lan = o.groupe(-.95, 2.28, -1.35); mesh(o.cyl(.006, .006, .6, 4), "#2a2438", 0, .42, 0, lan); mesh(o.cyl(.09, .1, .03, 8), "#2a2438", 0, -.12, 0, lan); mesh(o.cyl(.075, .075, .2, 8), mat("#ffe2ae", { transparent: true, opacity: .6, emissive: "#ffb04a", emissiveIntensity: .8 }), 0, 0, 0, lan); mesh(new THREE.ConeGeometry(.11, .1, 8), "#2a2438", 0, .14, 0, lan); o.lampe("#ffc27a", 1.6, 2.6, [-.95, 2.2, -1.2]);
  o.cadre(-1.5, 1.7, -1.81, .5, .36, (g, w, h) => { g.fillStyle = "#f7ead2"; g.fillRect(0, 0, w, h); g.strokeStyle = "#e2473b"; g.lineWidth = 9; g.lineJoin = "round"; g.beginPath(); g.moveTo(w * .08, h * .22); g.lineTo(w * .3, h * .3); g.lineTo(w * .45, h * .24); g.lineTo(w * .62, h * .62); g.lineTo(w * .92, h * .86); g.stroke(); g.fillStyle = "#1b1320"; g.font = "900 34px 'Segoe UI Black', sans-serif"; g.fillText("VENTES", w * .5, h * .2); });

  // papier partout : piles qui montent jusqu'aux épaules, rouleau d'imprimante qui déborde
  const pap = [mat("#fffdf6"), mat("#f4efe2"), mat("#e9f1fb")];
  const pile = (x, y, z, n, w = .3, h = .026) => { for (let i = 0; i < n; i++) { const b = mesh(box(w + (rnd() - .5) * .04, h * .94, w * 1.3), pap[i % 5 === 0 ? 2 : i % 2], x + (rnd() - .5) * .035, y + h * (i + .5), z + (rnd() - .5) * .03, scene); b.rotation.y = (rnd() - .5) * .3; } };
  pile(-1.15, 0, -1.4, 58, .42); pile(-1.62, 0, -1.2, 44, .42); pile(1.15, 0, -1.45, 30, .42); pile(1.6, 0, -1.3, 40, .4);
  const ty = .78; mesh(box(1.9, .06, .66), "#7a4f30", -.12, ty - .03, -.42, scene); for (const x of [-.95, .72]) for (const z of [-.68, -.16]) mesh(box(.08, ty - .05, .08), "#63402a", x, (ty - .05) / 2, z, scene);
  pile(-.68, ty, -.5, 17, .24, .024); pile(.42, ty, -.5, 11, .24, .024); o.ordi(-.18, ty, -.38, { ry: Math.PI + .06, ouv: .4, w: .4 });
  const bande = toile => { const c = new THREE.CatmullRomCurve3([V(.42, ty + .27, -.44), V(.43, ty + .24, -.22), V(.45, ty + .02, -.07), V(.47, .42, -.03), V(.44, .1, .03), V(.4, .02, .3), V(.2, .015, .62)]); const n = 40, p = [], uv = [], idx = []; for (let i = 0; i <= n; i++) { const q = c.getPoint(i / n); p.push(q.x - .12, q.y, q.z, q.x + .12, q.y, q.z); uv.push(0, i / 8, 1, i / 8); if (i < n) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: toile, side: THREE.DoubleSide, roughness: .9 })); m.castShadow = true; scene.add(m); };
  const tx = o.toile(128, 128, (g, w, h) => { g.fillStyle = "#fffdf6"; g.fillRect(0, 0, w, h); g.fillStyle = "#b9c4d6"; for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) g.fillRect(8 + j * 30, 6 + i * 16, 22, 6); }); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; bande(tx);
  o.tasse(.12, ty, -.2, "#f2843f"); const fume = o.vapeur(.12, ty + .1, -.2);
  const vol = Array.from({ length: 5 }, (_, i) => { const m = mesh(box(.16, .003, .22), pap[i % 3], 0, 0, 0, scene); m.userData = [-.8 + i * .42, i * 1.3]; return m; });

  const leo = [-.15, 0, -1.06]; o.jambes("assis", leo, { avance: .4 }); mesh(box(.46, .46, .44), "#7a4f30", leo[0], .25, leo[2], scene);
  return {
    leo, nuit: false,
    update(t) {
      fume(t); lan.rotation.z = Math.sin(t * 1.2) * .04;
      fe.forEach(m => { const [x, p, z, a] = m.userData, u = (p + t * .09) % 1; m.position.set(x + Math.sin(t * 1.3 + a) * .2, 3 - u * 3, z); m.rotation.set(t * 1.5 + a, t + a, 0); });
      vol.forEach(m => { const [x, p] = m.userData, u = ((t * .16 + p * .37) % 1); m.position.set(x + Math.sin(t * 1.4 + p) * .14, 2.75 - u * 1.9, -1.45 + Math.cos(t + p) * .08); m.rotation.set(Math.sin(t * 1.7 + p) * .7, t * .5 + p, Math.cos(t * 1.3 + p) * .5); m.visible = u < .97; });
    },
    surf: { x0: -1, x1: .8, z0: -.75, z1: -.09, y: ty + .004 },
    spots: { home: [.48, 1.48, -.68], near: [.27, 1.3, -.3] },
    desk: { hA: [.24, .83, .47], hB: [-.26, .83, .47], pA: [1, -.7, -.1], pB: [-1, -.7, -.1], lean: .04 },
    type: { hA: [.04, .84, .5], hB: [-.16, .84, .5], head: [.22, 0, 0], lean: .08 },
    poses: {
      // ouverture : les deux bras levés, comme quelqu'un qui se noie
      noye: { hA: [.33, 1.56, .12], hB: [-.33, 1.52, .16], pA: [1, -.5, -.1], pB: [-1, -.5, -.1], head: [-.08, 0, .05], lookC: 0, brow: .38, browY: .016, o: .7, yeux: .3, sway: 1 },
    },
  };
}
