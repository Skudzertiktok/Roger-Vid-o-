// Décor « salle à manger » (épisode 6) : l'aube, ciel rose, le petit-déjeuner ne passe pas. Les croissants arrivent à la fin.
import outils from "./_outils.js";

export default function salleAManger(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, clamp, lerp, smooth, backOut, arms } = k;
  const o = outils(k);
  scene.background = new THREE.Color("#f2b59a");
  scene.fog = new THREE.Fog("#f0b8a8", 8, 24);
  renderer.toneMappingExposure = 1.06;
  scene.add(new THREE.HemisphereLight("#ffe0d4", "#8468a0", 1.6));
  o.soleil("#ff9d6a", 2.7, [3.2, 1.9, -.4], [-.3, .9, -1]);
  const face = new THREE.DirectionalLight("#ffe6dc", 1.55); face.position.set(-1.2, 1.6, 4); scene.add(face);

  // dehors : lever de soleil derrière les toits
  o.ciel([[0, "#6d63b8"], [.35, "#c57fae"], [.62, "#ff9f86"], [.82, "#ffc98a"], [1, "#ffe0a3"]]);
  o.disque("#fff1c9", .95, .75, 1.75); o.disque("#ffd79a", 1.75, .75, 1.75, -13.7, { transparent: true, opacity: .45 });
  o.nuage(2.8, 4.3, -12, 1.2, "#ffb9a6"); o.nuage(-1.4, 5.0, -12, 1.0, "#e8a0b4"); o.nuage(.4, 3.5, -12.6, .7, "#ffd0b0");
  o.ville({ couleurs: ["#8a5f8f", "#7a5488", "#9a6a94"], allumees: .22, lumiere: "#ffe3a6", n: 20, z: -7, y: -1.1, haut: [1.5, 2.7] });

  // pièce : murs prune clair, baie vitrée large derrière eux
  const fen = { x0: -.05, x1: 1.85, y0: .7, y1: 2.5 };
  o.piece({ mur: "#8d78bd", murG: "#7f6bb0", sol: "#a8754c", plafond: "#d9c9ee", fen });
  o.chassis(fen, -1.86, { nx: 3, ny: 1, color: "#fbf0e6" });
  o.rideau(-.3, .2, 2.75, -1.72, "#f7c9b0", 6, .07); o.rideau(2.1, .2, 2.75, -1.72, "#f7c9b0", 6, .07);
  // buffet, vaisselle, horloge qui marque 6 h 12, affiche
  mesh(box(1.25, .78, .42), "#6b4a6e", -1.4, .39, -1.6, scene); mesh(box(1.32, .04, .46), "#8a6446", -1.4, .8, -1.6, scene);
  for (const x of [-1.7, -1.1]) { mesh(box(.54, .62, .02), "#7c587f", x, .39, -1.38, scene); mesh(o.ico(.018, 0), "#f2c14e", x + (x < -1.4 ? .2 : -.2), .42, -1.365, scene); }
  o.plante(-1.72, .82, -1.62, .8, { pot: "#f2843f", haut: .42 });
  for (let i = 0; i < 4; i++) { const a = mesh(o.cyl(.12, .12, .014, 14), i % 2 ? "#f7f2e9" : "#c7a8ff", -1.2, .83 + i * .016, -1.6, scene); a.rotation.y = i; }
  const hor = o.groupe(-.86, 1.98, -1.82); const cad = mesh(o.cyl(.2, .2, .04, 18), "#fbf0e6", 0, 0, 0, hor); cad.rotation.x = Math.PI / 2; const ann = mesh(new THREE.TorusGeometry(.2, .022, 6, 20), "#f2843f", 0, 0, .02, hor); ann.castShadow = false;
  for (const [l, a, e] of [[.1, Math.PI * 1.03, .02], [.15, -Math.PI * .4, .014]]) { const g = new THREE.Group(); g.position.z = .03; g.rotation.z = a; hor.add(g); mesh(box(e, l, .008), "#1b1320", 0, l / 2, 0, g); }
  o.cadre(-1.5, 1.78, -1.82, .46, .58, (g, w, h) => { g.fillStyle = "#ffd9a0"; g.fillRect(0, 0, w, h); g.fillStyle = "#e2654a"; g.beginPath(); g.arc(w * .5, h * .4, w * .3, 0, 7); g.fill(); g.fillStyle = "#7b4fe0"; for (let i = 0; i < 4; i++) g.fillRect(0, h * (.6 + i * .1), w, h * .045); });
  // suspension éteinte
  mesh(o.cyl(.005, .005, .6, 4), "#1b1320", -.15, 2.9, -.55, scene);
  const a = new THREE.Mesh(new THREE.SphereGeometry(.24, 10, 5, 0, 6.3, 0, 1.6), mat("#f7f2e9", { side: THREE.DoubleSide })); a.position.set(-.15, 2.42, -.55); scene.add(a);

  // table du petit-déjeuner
  const ty = .76;
  const pl = mesh(box(2.2, .055, .86), "#b98055", -.15, ty - .028, -.42, scene); pl.receiveShadow = true;
  for (const x of [-1.12, .82]) for (const z of [-.78, -.06]) mesh(box(.07, ty - .05, .07), "#8a5c3a", x, (ty - .05) / 2, z, scene);
  const chemin = mesh(box(.5, .006, .9), "#f7e3d4", .3, ty + .003, -.42, scene); chemin.castShadow = false;
  const bol = o.groupe(-.56, ty, -.34); mesh(o.cyl(.1, .055, .08, 12), "#7b4fe0", 0, .04, 0, bol); mesh(o.cyl(.09, .09, .006, 12), "#fffaf0", 0, .078, 0, bol);
  for (let i = 0; i < 9; i++) { const c = mesh(new THREE.TorusGeometry(.013, .006, 4, 7), ["#f2843f", "#ffd166", "#e2654a"][i % 3], Math.cos(i * 2.4) * .05 * ((i % 3) + 1) / 3, .086, Math.sin(i * 2.4) * .05 * ((i % 3) + 1) / 3, bol); c.rotation.set(1.3, i, 0); }
  o.tasse(.46, ty, -.2, "#f2843f"); const fume = o.vapeur(.46, ty + .1, -.2);
  // la boîte de céréales « BUGS »
  const cer = o.groupe(-.86, ty, -.52); cer.rotation.y = .35; mesh(box(.22, .32, .08), "#f2843f", 0, .16, 0, cer);
  const ce = new THREE.Mesh(new THREE.PlaneGeometry(.21, .31), new THREE.MeshStandardMaterial({ roughness: .9, map: o.toile(260, 380, (g, w, h) => { g.fillStyle = "#f2843f"; g.fillRect(0, 0, w, h); g.fillStyle = "#1b1320"; g.textAlign = "center"; g.font = "900 78px 'Segoe UI Black', sans-serif"; g.fillText("BUGS", w / 2, 92); g.font = "900 27px 'Segoe UI Black', sans-serif"; g.fillText("100 % CROUSTILLANTS", w / 2, 132, w - 24); g.fillStyle = "#fff6e6"; g.beginPath(); g.arc(w / 2, 260, 84, 0, 7); g.fill(); g.fillStyle = "#7b4fe0"; for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(w / 2 + Math.cos(i * 2.4) * 46, 260 + Math.sin(i * 2.4) * 40, 14, 0, 7); g.fill(); } }) })); ce.position.set(0, .16, .042); cer.add(ce);
  // l'ordinateur tourné vers Léo, la facture à côté
  o.ordi(-.14, ty, -.3, { ry: Math.PI - .08, ouv: .5, w: .4 });
  const fact = o.groupe(.2, ty + .006, -.5); fact.rotation.y = -.35; mesh(box(.17, .003, .24), "#fffaf2", 0, 0, 0, fact); mesh(box(.1, .004, .02), "#e2473b", -.01, .002, .08, fact); for (let i = 0; i < 4; i++) mesh(box(.12, .004, .006), "#8d84a8", 0, .002, -.08 + i * .03, fact);

  // les croissants du stagiaire : l'assiette glisse sur la table à la fin, un croissant dans la main de Léo
  function croissant(parent, s = 1) {
    const g = new THREE.Group(); parent.add(g);
    for (let i = 0; i < 7; i++) { const u = (i - 3) / 3, r = .034 * (1 - Math.abs(u) * .62); const m = mesh(o.ico(r, 0), i % 2 ? "#d8923f" : "#c57d31", Math.sin(u * 1.25) * .075, .02, Math.cos(u * 1.25) * .05 - .04, g); m.scale.set(.85, .95, 1.15); m.rotation.y = -u * 1.25; }
    g.scale.setScalar(s); return g;
  }
  const ass = o.groupe(-.35, ty, -.06); mesh(o.cyl(.16, .1, .022, 16), "#f7f2e9", 0, .011, 0, ass);
  [[-.06, .02, 0], [.07, .03, 1.2], [0, -.05, 2.3], [.01, .03, .5]].forEach(([x, z, r], i) => { const c = croissant(ass, 1.1); c.position.set(x, i === 3 ? .07 : .022, z); c.rotation.y = r; });
  const tenu = croissant(arms[1].hand, 1.35); tenu.position.set(0, .03, .05); tenu.rotation.set(1.2, 0, .3);

  // chaise et Léo
  const bois = mat("#6b4a35"), leo = [-.15, 0, -1.08];
  mesh(box(.46, .05, .44), bois, leo[0], .51, leo[2], scene); mesh(box(.46, .5, .05), bois, leo[0], .86, leo[2] - .27, scene);
  for (const x of [-.2, .2]) for (const z of [-.18, .18]) mesh(box(.045, .5, .045), bois, leo[0] + x, .25, leo[2] + z, scene);
  o.jambes("assis", leo, { avance: .4 });

  function update(t, { etat }) {
    fume(t);
    hor.visible = t >= k.tl.lines[1].start - .07;   // mur nu derrière le titre-accroche
    const c = etat.nom === "croissants", k1 = c ? smooth(0, .45, t - etat.t) : 0;
    ass.visible = tenu.visible = c; ass.position.x = lerp(-1.3, -.42, k1); tenu.scale.setScalar(1.35);
  }

  return {
    leo, nuit: false, update,
    surf: { x0: -1.2, x1: .95, z0: -.85, z1: .01, y: ty + .006 },
    spots: { home: [.47, 1.47, -.68], near: [.26, 1.3, -.3] },
    desk: { hA: [.26, .8, .46], hB: [-.26, .8, .44], pA: [1, -.7, -.1], pB: [-1, -.7, -.1], lean: .06 },
    type: { hA: [.1, .81, .5], hB: [-.12, .81, .5], head: [.24, 0, 0], lean: .1 },
    poses: {
      // ouverture : effondré, les joues dans les mains, les coudes sur la table
      effondre: { hA: [.15, 1.31, .15], hB: [-.15, 1.31, .15], pA: [.8, -1, .35], pB: [-.8, -1, .35], head: [-.02, 0, .1], lookC: 0, brow: .42, browY: .012, lean: .22, shake: .25 },
      croissant: { hB: [-.2, 1.18, .34], pB: [-1, -.9, .1], hA: [.26, .8, .46], head: [-.03, 0, .04], lookC: .45, brow: -.14, browY: .014, smile: 1 },
    },
  };
}
