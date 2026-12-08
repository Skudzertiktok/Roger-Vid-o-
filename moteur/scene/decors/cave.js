// Décor « cave » (épisode 12) : la cave à vin, la nuit. Sa grille en fer fait penser à une cellule… et elle n'est pas fermée.
// La grille n'est là qu'à l'ouverture et à la fin (états « fini » puis « ouvre ») ; entre les deux, un tonneau sert de table.
import outils from "./_outils.js";

export default function cave(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, rnd, clamp, easeInOut, tl } = k;
  const o = outils(k);
  scene.background = new THREE.Color("#161129");
  scene.fog = new THREE.Fog("#211a3a", 6, 16);
  renderer.toneMappingExposure = 1.16;
  scene.add(new THREE.HemisphereLight("#bdb0ea", "#5b443c", 1.05));
  const face = new THREE.DirectionalLight("#ffe9d2", 1.3); face.position.set(-1.3, 2, 4); scene.add(face);
  o.soleil("#ffc98a", 1.5, [-1.3, 3.1, .9], [-.1, 1, -1.3], { champ: 2.4 });   // l'ampoule du plafond
  o.lampe("#7f9bff", 1.6, 3, [.55, 2.1, -1.55]);                                  // la lune, par le soupirail

  // murs de pierre, petite fenêtre à barreaux
  const fen = { x0: .24, x1: .66, y0: 1.76, y1: 2.16 }, cx = -.15, yc = 1.73;
  o.ciel([[0, "#0c1136"], [1, "#39327a"]]); o.disque("#fff1cf", .62, 1.85, 2.75);
  o.piece({ mur: "#4a3d42", murG: "#43363c", sol: "#6a564c", plafond: "#2c2444", fen });
  const pierres = ["#8f7d70", "#9c897a", "#826f66", "#a8947f", "#937f74"];
  for (let j = 0; j < 13; j++) for (let i = 0; i < 12; i++) {
    const x = -2.15 + i * .42 + (j % 2) * .21, y = .12 + j * .245;
    if (x > fen.x0 - .2 && x < fen.x1 + .2 && y > fen.y0 - .11 && y < fen.y1 + .11) continue;
    const p = mesh(box(.395, .222, .07 + rnd() * .05), pierres[(i * 7 + j * 3) % 5], x, y, -1.82, scene); p.rotation.z = (rnd() - .5) * .03;
  }
  const fer = mat("#5f5a80", { metalness: .4, roughness: .42 });
  mesh(box(.62, .09, .16), "#b7a48f", .45, fen.y0 - .05, -1.8, scene); mesh(box(.62, .1, .16), "#b7a48f", .45, fen.y1 + .05, -1.8, scene);
  for (const s of [-1, 1]) mesh(box(.09, .5, .16), "#a8947f", .45 + s * .26, 1.96, -1.8, scene);
  for (let i = 0; i < 4; i++) mesh(o.cyl(.014, .014, .42, 6), fer, .3 + i * .1, 1.96, -1.8, scene);

  // au mur, un trait à la craie : « JOUR 1 »
  const craie = new THREE.Mesh(new THREE.PlaneGeometry(.44, .26), new THREE.MeshBasicMaterial({ transparent: true, map: o.toile(440, 260, (g, w, h) => {
    g.strokeStyle = g.fillStyle = "#f7f2e9"; g.lineWidth = 15; g.lineCap = "round"; g.font = "900 88px 'Segoe Print', 'Segoe UI Black', sans-serif"; g.fillText("JOUR", 18, 112); g.beginPath(); g.moveTo(330, 40); g.lineTo(322, 176); g.stroke(); }) }));
  craie.position.set(.52, 1.46, -1.755); craie.rotation.z = .05; scene.add(craie);

  // casier à bouteilles, cartons de chaussettes
  const rx = -1.5, bois = "#7a4f38"; mesh(box(1.12, 1.9, .04), "#4d3226", rx + .52, 1.05, -1.72, scene);
  for (let i = 0; i <= 5; i++) mesh(box(.03, 1.92, .3), bois, rx + i * .208, 1.05, -1.6, scene);
  for (let j = 0; j <= 8; j++) mesh(box(1.07, .03, .3), bois, rx + .52, .1 + j * .237, -1.6, scene);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 8; j++) {
    if ((i * 3 + j * 5) % 7 === 0) continue;
    const x = rx + .104 + i * .208, y = .188 + j * .237, v = ["#2f7f5a", "#7d2f45", "#3f6b4d", "#8a5a2b"][(i + j * 2) % 4];
    const b = mesh(o.cyl(.062, .062, .2, 9), v, x, y, -1.6, scene); b.rotation.x = Math.PI / 2; const g = mesh(o.cyl(.02, .04, .1, 7), v, x, y, -1.45, scene); g.rotation.x = Math.PI / 2;
    const c = mesh(o.cyl(.024, .024, .05, 7), ["#f2c14e", "#e2473b", "#f2843f"][(i * 2 + j) % 3], x, y, -1.4, scene); c.rotation.x = Math.PI / 2;
  }
  const etiq = (x, y, z, w, ry) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, w * .26), new THREE.MeshStandardMaterial({ roughness: .9, map: o.toile(460, 120, (g, W, H) => { g.fillStyle = "#fffaf0"; g.fillRect(0, 0, W, H); g.fillStyle = "#7b4fe0"; g.textAlign = "center"; g.font = "900 62px 'Segoe UI Black', sans-serif"; g.fillText("CHAUSSETTES", W / 2, 82); }) })); p.position.set(x, y, z); p.rotation.y = ry; scene.add(p); };
  for (const [x, y, w, h, ry] of [[1.02, 0, .62, .42, -.12], [1.06, .42, .56, .38, .08], [.98, .8, .5, .34, -.05]]) { o.carton(x, y, -1.42, w, h, .42, ry, { etiquette: false }); etiq(x + Math.sin(ry) * .22, y + h / 2, -1.42 + Math.cos(ry) * .218, w * .86, ry); }
  const chaussette = (x, y, z, c, rz) => { const g = o.groupe(x, y, z); g.rotation.z = rz; mesh(box(.085, .2, .05), c, 0, .1, 0, g); mesh(box(.15, .075, .05), c, .035, 0, 0, g); mesh(box(.09, .03, .054), "#fffaf0", 0, .19, 0, g); };
  chaussette(.88, 1.15, -1.36, "#f2843f", .25); chaussette(1.04, 1.14, -1.4, "#5ce1b9", -.12); chaussette(1.17, 1.13, -1.34, "#e2654a", -.4);

  // le tonneau qui sert de table : ordinateur, bougie, lettre recommandée
  const by = .95, table = o.groupe();
  const profil = [[.3, 0], [.37, .2], [.4, .45], [.37, .7], [.3, .9]].map(([r, y]) => new THREE.Vector2(r, y));
  mesh(new THREE.LatheGeometry(profil, 14), "#a8693f", cx, 0, -.42, table);
  for (const [y, r] of [[.16, .365], [.3, .392], [.62, .39], [.77, .358]]) { const c = mesh(new THREE.TorusGeometry(r, .017, 5, 18), fer, cx, y, -.42, table); c.rotation.x = Math.PI / 2; }
  const pl = mesh(o.cyl(.5, .5, .045, 18), "#c98a58", cx, by - .022, -.42, table); pl.scale.set(1.15, 1, .72);
  o.ordi(-.27, by, -.42, { ry: Math.PI + .14, ouv: .3, w: .38, parent: table });
  const let_ = o.groupe(.2, by + .006, -.36, table); let_.rotation.y = -.25; mesh(box(.27, .008, .18), "#fffaf0", 0, 0, 0, let_);
  const ts = new THREE.Mesh(new THREE.PlaneGeometry(.25, .075), new THREE.MeshStandardMaterial({ map: o.toile(400, 120, (g, w, h) => { g.fillStyle = "#e2473b"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "900 60px 'Segoe UI Black', sans-serif"; g.fillText("RECOMMANDÉ", w / 2, 82); }) })); ts.rotation.x = -Math.PI / 2; ts.position.y = .006; let_.add(ts);

  // la grille : barreaux écartés par la tête de Léo, porte au milieu (elle pivote à gauche), panneaux fixes sur les côtés
  const gz = -.7, dl = .47, grille = o.groupe(0, 0, gz), porte = o.groupe(cx - dl, 0, 0, grille);
  const sansOmbre = m => { m.castShadow = false; return m; };
  const barre = (u, parent, x0, tordu) => {
    const a = tordu ? .17 * Math.exp(-(Math.abs(u) - .0775) / .25) * Math.sign(u) : 0, pts = [];
    for (let y = .06; y <= 2.5; y += .08) pts.push(V(x0 + u + a * Math.exp(-(((y - yc) / .2) ** 2)), y, 0));
    sansOmbre(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, .0185, 6), fer, 0, 0, 0, parent));
  };
  for (const u of [-.3875, -.2325, -.0775, .0775, .2325, .3875]) barre(u, porte, dl, true);
  for (const y of [.06, .62, 2.48]) sansOmbre(mesh(box(dl * 2, .05, .035), fer, dl, y, 0, porte));
  for (const x of [0, dl * 2]) sansOmbre(mesh(box(.045, 2.46, .045), fer, x, 1.27, 0, porte));
  sansOmbre(mesh(box(.1, .17, .06), "#f2c14e", dl * 2 - .06, 1.1, .02, porte)); sansOmbre(mesh(box(.02, .06, .01), "#2a2438", dl * 2 - .06, 1.1, .055, porte));
  for (const s of [-1, 1]) { for (let i = 0; i < 7; i++) barre(s * (dl + .13 + i * .155), grille, cx, false); for (const y of [.06, .62, 2.48]) sansOmbre(mesh(box(1.15, .05, .035), fer, cx + s * (dl + .6), y, 0, grille)); }
  sansOmbre(mesh(box(3.4, .12, .1), "#5a5478", cx, 2.58, 0, grille));
  // la porte s'ouvre quand Claude dit « porte »
  const ev = (tl.decor || []).find(e => e.etat === "ouvre"), rep = ev && tl.lines.find(l => l.start > ev.t), mot = rep?.words.find(w => /porte/i.test(w.text));
  const tOuv = rep ? rep.start + (mot ? mot.start : rep.duration * .6) : 1e9;

  const leo = [cx, .33, -1.08]; o.jambes("debout", leo);
  return {
    leo, nuit: true,
    update(t, { etat }) {
      const cellule = t < tl.lines[1].start - .06 || etat.nom === "fini" || etat.nom === "ouvre";
      grille.visible = cellule; table.visible = !cellule;
      porte.rotation.y = -1.75 * easeInOut(clamp((t - tOuv) / 1.2)) + (t < tOuv ? Math.sin(t * 17) * .006 : 0);
    },
    surf: { x0: -.68, x1: .4, z0: -.74, z1: -.1, y: by + .004 },
    spots: { home: [.49, 1.8, -.68], near: [.28, 1.62, -.3], dehors: [.4, 1.72, -.2] },
    shots: {
      // la chute : Léo derrière la grille, Claude devant, la porte qui s'ouvre vers nous
      grille: () => ({ p0: V(.35, 1.95, 2.75), p1: V(.3, 1.9, 2.45), c0: V(.02, 1.5, -.7), c1: V(.02, 1.52, -.7) }),
    },
    desk: { hA: [.28, .68, .42], hB: [-.28, .68, .42], pA: [1, -.5, -.3], pB: [-1, -.5, -.3] },
    type: { hA: [.02, .69, .48], hB: [-.2, .69, .48], pA: [1, -.8, 0], pB: [-1, -.8, 0], head: [.22, -.06, 0], lean: .12 },
    poses: {
      // ouverture : les deux mains serrées sur les barreaux, la tête entre les deux
      barreaux: { hA: [.235, 1.1, .375], hB: [-.235, 1.1, .375], pA: [1, -1.3, -.2], pB: [-1, -1.3, -.2], head: [0, 0, .05], lookC: .1, brow: .38, browY: .02, yeux: .22 },
      libre: { hA: [.235, 1.16, .375], hB: [-.235, 1.16, .375], pA: [1, -1.3, -.2], pB: [-1, -1.3, -.2], head: [-.06, 0, .05], lookC: .1, brow: -.14, browY: .018, smile: 1, sway: .5 },
      // la porte s'est ouverte, ses mains serrent toujours… plus rien
      vide: { hA: [.235, 1.12, .375], hB: [-.235, 1.12, .375], pA: [1, -1.3, -.2], pB: [-1, -1.3, -.2], head: [0, 0, 0], lookC: .55, brow: -.1, browY: .024, yeux: .4 },
      souffle: { hA: [-.03, 1.0, .27], pA: [1, -1, .4], head: [.1, 0, .04], lookC: .25, brow: .25, browY: .006 },
    },
  };
}
