// Décor « cuisine » (épisode 5) : midi pluvieux, Léo au comptoir avec son kebab (il ne le lâche jamais).
import outils from "./_outils.js";

export default function cuisine(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, rnd, arms } = k;
  const o = outils(k);
  scene.background = new THREE.Color("#9fb3c4");
  scene.fog = new THREE.Fog("#a9bccb", 8, 24);
  renderer.toneMappingExposure = 1.08;
  scene.add(new THREE.HemisphereLight("#e6eef8", "#a08a86", 1.35));
  const jour = new THREE.DirectionalLight("#cfe2f5", 1.1); jour.position.set(3, 3, -1.5); scene.add(jour);
  const face = new THREE.DirectionalLight("#ffe9d2", 1.0); face.position.set(-1.2, 2.2, 4); scene.add(face);

  // dehors : ciel gris, immeubles, pluie
  o.ciel([[0, "#7f95aa"], [.6, "#a9bccb"], [1, "#c8d4dc"]]);
  for (const [x, y, s] of [[.4, 4.4, 1.4], [3, 4.9, 1.7], [5, 4.0, 1.2]]) o.nuage(x, y, -12, s, "#8fa3b6");
  o.ville({ couleurs: ["#8296aa", "#7488a0", "#91a3b5"], allumees: .35, lumiere: "#ffe3a6", n: 16, z: -6, y: 0, haut: [1.6, 3.2] });
  const pluie = o.pluie({ x0: -.2, x1: 3, y0: .4, y1: 3.4, z0: -4, z1: -2.15, n: 260, v: 7, long: .2, vent: .1, color: "#eaf3ff", opacity: .6 });

  // pièce : murs crème, carrelage, fenêtre à droite (derrière Claude)
  const fen = { x0: .42, x1: 1.6, y0: 1.22, y1: 2.45 };
  o.piece({ mur: "#f3e3cd", murG: "#e9d6bd", sol: "#b98a64", plafond: "#fbf3e6", fen, haut: 3.1 });
  o.chassis(fen, -1.86, { nx: 2, ny: 1, color: "#ffffff" });
  for (let i = 0; i < 3; i++) for (let j = 0; j < 12; j++) { const c = mesh(box(.185, .125, .012), (i + j) % 5 === 0 ? "#8fd0bd" : "#dff0ea", -1.98 + j * .195, 1.02 + i * .133, -1.835, scene); c.castShadow = false; }
  // gouttes sur la vitre
  const gm = o.lum("#ffffff", { transparent: true, opacity: .5 }), gouttes = Array.from({ length: 26 }, () => { const g = new THREE.Mesh(o.ico(.008 + rnd() * .008, 0), gm); g.userData = { x: .5 + rnd() * 1.02, p: rnd(), v: .05 + rnd() * .12 }; g.scale.y = 1.8; scene.add(g); return g; });

  // meubles : plan de travail du fond, placards verts, étagère à bocaux, hotte et casserole qui fume, frigo à aimants
  const vert = "#3f8f7c", vertC = "#4da28d";
  mesh(box(3.4, .9, .5), vert, -.4, .45, -1.6, scene); mesh(box(3.5, .05, .56), "#f7efe2", -.4, .925, -1.58, scene);
  for (let i = 0; i < 6; i++) { mesh(box(.5, .74, .02), vertC, -1.75 + i * .56, .45, -1.34, scene); mesh(box(.12, .018, .02), "#f2c14e", -1.75 + i * .56, .72, -1.325, scene); }
  for (const x of [-1.72, -1.17]) { mesh(box(.53, .72, .34), vertC, x, 2.1, -1.68, scene); mesh(box(.12, .018, .02), "#f2c14e", x, 1.82, -1.5, scene); }
  mesh(box(.86, .035, .22), "#8a6446", -.36, 1.72, -1.74, scene); mesh(box(.86, .035, .22), "#8a6446", -.36, 2.12, -1.74, scene);
  [["#f2843f", .14], ["#ffd166", .18], ["#c7a8ff", .13], ["#e2654a", .17], ["#5ce1b9", .15]].forEach(([c, h], i) => { const x = -.7 + i * .165; mesh(o.cyl(.05, .05, h, 9), mat(c, { roughness: .4 }), x, 1.74 + h / 2, -1.74, scene); mesh(o.cyl(.052, .052, .025, 9), "#6b4a35", x, 1.75 + h, -1.74, scene); });
  [["#7b4fe0", .1], ["#f1ecfb", .12], ["#f2843f", .09], ["#8fd0bd", .12]].forEach(([c, h], i) => { const t = mesh(o.cyl(.048, .036, h, 9), c, -.66 + i * .2, 2.14 + h / 2, -1.74, scene); t.rotation.y = i; });
  mesh(o.cyl(.13, .12, .16, 12), mat("#e2473b", { roughness: .4 }), .22, 1.03, -1.56, scene); mesh(o.cyl(.135, .135, .02, 12), "#b8362c", .22, 1.12, -1.56, scene); mesh(o.ico(.022, 0), "#1b1320", .22, 1.145, -1.56, scene);
  const fume = o.vapeur(.22, 1.18, -1.54, { n: 7, h: .6, r: .035, opacity: .4 });
  mesh(box(.66, 1.95, .6), mat("#f7f2e9", { roughness: .5 }), -1.95, .98, -.75, scene);

  // suspensions chaudes au-dessus du comptoir
  for (const x of [-.72, .38]) {
    mesh(o.cyl(.005, .005, .62, 4), "#1b1320", x, 2.8, -.75, scene);
    const a = new THREE.Mesh(new THREE.ConeGeometry(.15, .17, 10, 1, true), mat("#f2843f", { side: THREE.DoubleSide, emissive: "#b04d12", emissiveIntensity: .7 })); a.position.set(x, 2.44, -.75); scene.add(a);
    const b = new THREE.Mesh(o.ico(.045, 1), o.lum("#fff0cc")); b.position.set(x, 2.38, -.75); scene.add(b);
    o.lampe("#ffbf7a", 2.6, 3.2, [x, 2.28, -.72], { ombre: x < 0 });
  }

  // le comptoir (devant Léo) : plateau bois, panneau vert, sac « CHEZ MOMO ★★★ », frites, sauce blanche, ordinateur
  const by = 1.0;
  mesh(box(2.3, .06, .6), "#c79a6b", -.1, by - .03, -.44, scene);
  mesh(box(2.2, .94, .05), vert, -.1, .47, -.2, scene);
  for (let i = 0; i < 5; i++) mesh(box(.4, .78, .02), vertC, -.98 + i * .44, .47, -.168, scene);
  const sac = o.groupe(.36, by, -.36); sac.rotation.y = -.3;
  mesh(box(.2, .27, .12), "#d9b483", 0, .135, 0, sac);
  const et = new THREE.Mesh(new THREE.PlaneGeometry(.17, .16), new THREE.MeshStandardMaterial({ roughness: .9, map: o.toile(340, 320, (g, w, h) => { g.fillStyle = "#e2473b"; g.fillRect(0, 0, w, h); g.textAlign = "center"; g.fillStyle = "#fff6e6"; g.font = "900 46px 'Segoe UI Black', sans-serif"; g.fillText("CHEZ", w / 2, 78); g.font = "900 84px 'Segoe UI Black', sans-serif"; g.fillText("MOMO", w / 2, 160); g.fillStyle = "#ffd166"; g.font = "900 78px 'Segoe UI Symbol', sans-serif"; g.fillText("★★★", w / 2, 262); }) }));
  et.position.set(0, .13, .062); sac.add(et);
  const bq = o.groupe(.1, by, -.28); mesh(box(.16, .05, .1), "#fff6e6", 0, .025, 0, bq);
  for (let i = 0; i < 16; i++) { const f = mesh(box(.012, .075 + rnd() * .03, .012), i % 3 ? "#ffd166" : "#f5b83d", (rnd() - .5) * .12, .065, (rnd() - .5) * .07, bq); f.rotation.set((rnd() - .5) * .7, 0, (rnd() - .5) * .7); }
  mesh(o.cyl(.026, .03, .13, 8), "#ffffff", -.66, by + .065, -.34, scene); mesh(new THREE.ConeGeometry(.02, .05, 8), "#e2473b", -.66, by + .155, -.34, scene);
  o.ordi(-.38, by, -.4, { ry: Math.PI - .35, ouv: .22, w: .38 });

  // Léo sur un tabouret haut ; le kebab est tenu dans sa main droite (à gauche de l'image)
  const leo = [-.15, .2, -1.05];
  o.jambes("assis", leo, { avance: .3, sol: .28 });
  mesh(o.cyl(.2, .2, .06, 10), "#f2843f", leo[0], .69, leo[2], scene); mesh(o.cyl(.03, .03, .68, 6), "#1b1320", leo[0], .34, leo[2], scene);
  const keb = new THREE.Group(); keb.position.set(.005, .045, .045); keb.rotation.set(.22, 0, .2); keb.scale.setScalar(1.3); arms[1].hand.add(keb);
  { const papier = mesh(o.cyl(.05, .027, .17, 9), mat("#e6e9f2", { roughness: .35, metalness: .25 }), 0, -.02, 0, keb); papier.rotation.y = .3;
    mesh(o.cyl(.052, .05, .06, 9), "#e0a860", 0, .09, 0, keb);
    const garn = [["#8a4a2a", 5], ["#4fb07e", 4], ["#e2473b", 3], ["#fffaf0", 4]]; let a = 0;
    for (const [c, n] of garn) for (let i = 0; i < n; i++) { a += 2.4; const m = mesh(o.ico(.014 + rnd() * .009, 0), c, Math.cos(a) * .03 * rnd() * 1.5, .126 + rnd() * .022, Math.sin(a) * .03 * rnd() * 1.5, keb); m.rotation.set(a, a, 0); } }

  function update(t) {
    pluie(t); fume(t);
    gouttes.forEach(g => { const u = g.userData; g.position.set(u.x, fen.y1 - ((u.p + t * u.v) % 1) * (fen.y1 - fen.y0), -1.845); });
  }

  const tient = { hB: [-.25, 1.02, .36], pB: [-1, -1, .1] };   // la main qui tient le kebab
  return {
    leo, nuit: false, update,
    surf: { x0: -1.2, x1: 1.0, z0: -.73, z1: -.15, y: by + .004 },
    spots: { home: [.5, 1.68, -.66], near: [.28, 1.5, -.26] },
    desk: { hA: [.28, .83, .42], pA: [1, -.7, -.1], ...tient, lean: .04 },
    type: { hA: [.02, .84, .42], head: [.2, -.12, 0], lean: .1 },
    poses: {
      kebab: { lookC: .75, brow: -.12 },
      kebab_choc: { hA: [.4, 1.2, .3], pA: [1, -1, -.2], hB: [-.3, 1.2, .34], head: [-.04, 0, 0], lookC: .35, brow: .3, browY: .02, o: .6, yeux: .25 },
      kebab_point: { hA: [.5, 1.12, .34], pA: [1, -1, -.2], lookC: .85, brow: -.12 },
      kebab_rire: { hA: [.28, .83, .42], hB: [-.21, 1.13, .3], head: [-.14, 0, .05], lookC: .25, brow: -.16, browY: .016, smile: 1, sway: .7 },
      mange: { hB: [-.07, 1.17, .3], pB: [-1, -.9, .2], head: [.08, .06, -.04], lookC: .35, brow: -.06, mache: 1 },
      think: { hA: [.09, 1.25, .22], pA: [1, -1, .6], head: [-.04, 0, .08], lookC: .45, brow: .15, browY: .01, mache: .6 },
    },
  };
}
