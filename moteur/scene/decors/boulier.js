// Décor « boulier » (épisode 40, technique) : l'arrière-boutique de Léo, le soir. Pour calculer ses prix de vente
// (achat + marge + TVA), il fait glisser les perles d'un boulier géant posé sur son bureau ; des post-it de calculs
// raturés partout.
// États : "" le boulier · "calculette" : une calculette orange (un artifact) apparaît au-dessus du bureau et affiche
// le prix de vente ; les perles s'arrêtent.
import outils from "./_outils.js";

export default function boulier(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, rnd, lerp, clamp, easeOut, easeInOut, backOut } = k;
  const o = outils(k), lx = -.15, lz = -1.08, by = .95, MZ = -1.9;
  scene.background = new THREE.Color("#22303f");
  renderer.toneMappingExposure = 1.08;
  scene.add(new THREE.HemisphereLight("#fff0e0", "#3d4a5a", 1.2));
  o.lampe("#ffd9a8", 3.4, 4, [lx - .6, 2.3, -.6], { ombre: true });
  const face = new THREE.DirectionalLight("#fff0e0", .85); face.position.set(1, 2.4, 4); scene.add(face);

  // ---------- l'arrière-boutique : mur vert canard, étagères de cartons, horloge ----------
  o.piece({ mur: "#2f6b6e", murG: "#2a6164", murD: "#357478", sol: "#8a6a4e", plafond: "#efe9e0", z: MZ, haut: 3.0 });
  mesh(box(12, .7, .03), "#e9dccb", 0, .35, MZ + .075, scene);
  for (const y of [1.55, 2.15]) { mesh(box(1.1, .04, .32), "#c79a68", -1.05, y, MZ + .18, scene);
    for (let i = 0; i < 3; i++) o.carton(-1.42 + i * .37, y + .02, MZ + .18, .3, .24 + (i % 2) * .05, .26, (i - 1) * .1); }
  const hor = o.groupe(.95, 2.15, MZ + .08); mesh(o.cyl(.2, .2, .04, 24), "#fffaf0", 0, 0, 0, hor).rotation.x = Math.PI / 2; mesh(new THREE.TorusGeometry(.2, .02, 6, 24), "#1b1320", 0, 0, .02, hor);
  const aig1 = mesh(box(.012, .12, .01), "#1b1320", 0, .05, .03, hor), aig2 = mesh(box(.01, .16, .01), "#e2473b", 0, .07, .035, hor);
  // post-it de calculs raturés
  const pi = (txt, x, y, rz, c) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(.16, .16), new THREE.MeshStandardMaterial({ roughness: .9, map: o.toile(200, 200, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); g.fillStyle = "#1b1320"; g.textAlign = "center"; g.font = "800 34px 'Segoe UI', sans-serif"; txt.split("|").forEach((l, i) => g.fillText(l, w / 2, 60 + i * 44, w - 16)); g.strokeStyle = "#e2473b"; g.lineWidth = 7; g.beginPath(); g.moveTo(20, 150); g.lineTo(180, 60); g.stroke(); }) })); p.position.set(x, y, MZ + .09); p.rotation.z = rz; scene.add(p); };
  pi("12 × 1,4|= 16,8 ?", .35, 1.55, .08, "#ffe066"); pi("+ TVA|20 % ??", .58, 1.72, -.1, "#9fe0ff"); pi("× 1,2|= 19,9 ?", .45, 1.9, .05, "#ff9aa8"); pi("marge|40 % de|quoi ?", .72, 1.48, -.06, "#b8f28f");

  // ---------- le bureau et le boulier géant ----------
  mesh(box(1.6, .04, .7), mat("#d9b07c"), 0, by - .02, -.42, scene);
  for (const [x, z] of [[-.75, -.73], [.75, -.73], [-.75, -.11], [.75, -.11]]) mesh(box(.04, by - .04, .04), "#2b2836", x, (by - .04) / 2, z, scene);
  const bo = o.groupe(.02, by, -.3); bo.rotation.y = -.05;
  const bois = mat("#8a5a3c"), W = .9, Hh = .62;
  mesh(box(W, .05, .08), bois, 0, .025, 0, bo); mesh(box(W, .05, .08), bois, 0, Hh, 0, bo);
  for (const s of [-1, 1]) mesh(box(.05, Hh + .05, .08), bois, s * W / 2, Hh / 2, 0, bo);
  const tiges = 8, perles = [], cp = ["#e2473b", "#ffd166", "#2b8a8f", "#7b4fe0", "#ff9f45", "#12b76a", "#ff6b8a", "#4a90d9"];
  for (let r = 0; r < tiges; r++) { const y = .07 + r * (Hh - .1) / (tiges - 1);
    const t = mesh(o.cyl(.006, .006, W - .05, 6), "#c9cfdd", 0, y, 0, bo); t.rotation.z = Math.PI / 2;
    for (let i = 0; i < 7; i++) { const p = mesh(new THREE.SphereGeometry(.028, 10, 8), mat(cp[r % 8], { roughness: .4 }), 0, y, 0, bo); p.scale.set(.8, 1, 1); perles.push({ p, r, i, ph: rnd() * 6.28 }); } }

  // ---------- la calculette (l'artifact) ----------
  const calc = o.groupe(-.76, 2.02, -1.45);
  mesh(box(.62, .78, .03), mat("#ff8a3d", { roughness: .5, emissive: "#ff8a3d", emissiveIntensity: .12 }), 0, 0, 0, calc);
  const ec = new THREE.Mesh(new THREE.PlaneGeometry(.56, .72), new THREE.MeshBasicMaterial({ map: o.toile(560, 720, (g, w, h) => {
    g.fillStyle = "#fffaf0"; g.beginPath(); g.roundRect(0, 0, w, h, 28); g.fill();
    g.fillStyle = "#e06a1f"; g.textAlign = "center"; g.font = "900 46px 'Segoe UI Black', sans-serif"; g.fillText("CALCULETTE DE PRIX", w / 2, 70, w - 40);
    const champ = (lab, val, y) => { g.textAlign = "left"; g.fillStyle = "#4a4358"; g.font = "800 32px 'Segoe UI', sans-serif"; g.fillText(lab, 40, y); g.fillStyle = "#f1ecfb"; g.beginPath(); g.roundRect(40, y + 14, w - 80, 64, 14); g.fill(); g.fillStyle = "#1b1320"; g.font = "900 40px 'Segoe UI Black', sans-serif"; g.fillText(val, 60, y + 60); };
    champ("Prix d'achat", "12,00 €", 130); champ("Marge", "40 %", 250); champ("TVA", "20 %", 370);
    g.fillStyle = "#12b76a"; g.beginPath(); g.roundRect(40, 500, w - 80, 150, 22); g.fill(); g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "800 34px 'Segoe UI', sans-serif"; g.fillText("Prix de vente TTC", w / 2, 552); g.font = "900 72px 'Segoe UI Black', sans-serif"; g.fillText("20,16 €", w / 2, 630);
  }) }));
  ec.position.z = .017; calc.add(ec); calc.visible = false;

  const leo = [lx, .33, lz]; o.jambes("debout", leo);
  const eC = (k.tl.decor || []).find(e => e.etat === "calculette"), tC = eC ? eC.t : 1e9;
  return {
    leo, nuit: true,
    update(t) {
      const a = t - tC, fini = a >= 0;
      const tt = fini ? tC : t;
      // les perles glissent de gauche à droite, rangée par rangée, puis se figent
      perles.forEach(({ p, r, i, ph }) => { const g = Math.max(0, Math.sin(tt * 1.3 + r * .9 + ph * .1)); const x0 = -W / 2 + .06 + i * .06, x1 = W / 2 - .06 - (6 - i) * .06; p.position.x = lerp(x0, x1, i < 3 ? g : g * .4); });
      aig1.rotation.z = -t * .5; aig2.rotation.z = -t * 6;
      const c = fini ? backOut(clamp((a - .2) / .5)) : 0; calc.visible = c > .01; calc.scale.setScalar(Math.max(.001, c * .8)); calc.rotation.y = .18 + Math.sin(t * 1.3) * .03;
    },
    surf: { x0: -.8, x1: .8, z0: -.77, z1: -.07, y: by + .006 },
    shots: {
      // ouverture : Léo derrière son boulier géant, sous le titre
      ouverture: (C, H) => ({ p0: V(H.x + .22, H.y + .08, H.z + 3.7), p1: V(H.x + .2, H.y + .05, H.z + 3.2), c0: V(H.x + .12, H.y - .2, H.z + .3), c1: V(H.x + .12, H.y - .22, H.z + .3) }),
      // le boulier et les post-it raturés
      boulier: () => ({ p0: V(-.18, 1.18, .5), p1: V(-.16, 1.17, .4), c0: V(-.1, 1.14, -.5), c1: V(-.1, 1.14, -.5) }),
      // la calculette
      calculette: () => ({ p0: V(-.98, 2.11, -.05), p1: V(-.96, 2.11, -.28), c0: V(-.76, 2.11, -1.45), c1: V(-.76, 2.11, -1.45) }),
    },
    desk: { hA: [.28, .7, .42], hB: [-.28, .7, .42], pA: [1, -.5, -.3], pB: [-1, -.5, -.3] },
    type: { hA: [.02, .71, .48], hB: [-.2, .71, .48], pA: [1, -.8, 0], pB: [-1, -.8, 0], head: [.22, -.06, 0], lean: .12 },
  };
}
