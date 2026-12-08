// Décor « entrée » (épisode 7) : matin de neige, Léo en doudoune et bonnet, prêt à partir chez son client.
import outils from "./_outils.js";

export default function entree(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, rnd, smooth, lerp, leo: corps, head, hairM, arms } = k;
  const o = outils(k);
  scene.background = new THREE.Color("#dfeaf7");
  scene.fog = new THREE.Fog("#e3edf8", 8, 22);
  renderer.toneMappingExposure = 1.04;
  scene.add(new THREE.HemisphereLight("#eaf2ff", "#9c8793", 1.45));
  const jour = o.soleil("#e3eeff", 1.5, [2.6, 3.4, -.6], [-.2, .9, -1]);
  const face = new THREE.DirectionalLight("#ffe6cf", 1.05); face.position.set(-1.3, 2, 4); scene.add(face);

  // dehors : ciel blanc, sapins enneigés, maison, congères, flocons
  o.ciel([[0, "#b9cde6"], [.6, "#dde9f6"], [1, "#f5f9ff"]]);
  const sol = mesh(new THREE.PlaneGeometry(16, 12), "#f4f8ff", 0, -.03, -8, scene); sol.rotation.x = -Math.PI / 2;
  for (const [x, z, s] of [[.35, -6.2, 1.5], [1.5, -5.2, 1.15], [2.6, -6.4, 1.7], [-1.5, -6, 1.4], [3.6, -5.4, 1.2], [-.6, -7.4, 1.8]]) o.sapin(x, 0, z, s, true, "#3a7a66");
  mesh(box(1.5, 1.1, 1), "#c98a6a", 2.2, .55, -8.4, scene); const toit = mesh(new THREE.ConeGeometry(1.25, .8, 4), "#f7fbff", 2.2, 1.5, -8.4, scene); toit.rotation.y = Math.PI / 4;
  for (const x of [1.9, 2.5]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(.22, .28), o.lum("#ffd98a")); f.position.set(x, .62, -7.89); scene.add(f); }
  for (let i = 0; i < 8; i++) { const c = mesh(o.ico(.5 + rnd() * .4, 1), "#ffffff", -2 + i * .85, -.12, -3.4 - rnd() * 1.5, scene); c.scale.y = .42; c.castShadow = false; }
  const neige = o.neige({ x0: -1.6, x1: 3.2, y0: 0, y1: 3.6, z0: -5, z1: -2.2, n: 260, r: .024 });

  // l'entrée : murs terracotta doux, carrelage, fenêtre à droite (derrière Claude), porte verte à gauche avec couronne
  const fen = { x0: .4, x1: 1.62, y0: .95, y1: 2.4 };
  o.piece({ mur: "#e0a58a", murG: "#d4977c", sol: "#8d7a8f", plafond: "#fbeee2", fen });
  o.chassis(fen, -1.86, { nx: 2, ny: 2, color: "#ffffff" });
  for (let i = 0; i < 6; i++) { const n = mesh(o.ico(.07 + rnd() * .05, 1), "#ffffff", fen.x0 + .1 + i * .205, fen.y0 + .015, -1.93, scene); n.scale.y = .55; n.castShadow = false; }
  for (let i = -4; i < 5; i++) for (let j = 0; j < 7; j++) if ((i + j) % 2 === 0) { const c = mesh(new THREE.PlaneGeometry(.5, .5), "#a08ca2", i * .5, .004, -1.6 + j * .5, scene); c.rotation.x = -Math.PI / 2; c.castShadow = false; }
  const porte = o.groupe(-.98, 0, -1.8);
  mesh(box(1.02, 2.3, .07), "#fbf3e6", 0, 1.15, 0, porte); mesh(box(.88, 2.16, .08), "#2f7f6b", 0, 1.08, .02, porte);
  for (const y of [.52, 1.62]) mesh(box(.62, .72, .02), "#3a917c", 0, y, .066, porte);
  mesh(o.ico(.038, 1), mat("#f2c14e", { metalness: .4, roughness: .35 }), .35, 1.05, .11, porte);
  const cour = o.groupe(0, 1.68, .12, porte);
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; mesh(o.ico(.062, 0), i % 2 ? "#2f6b4f" : "#3f8a64", Math.cos(a) * .2, Math.sin(a) * .2, 0, cour).rotation.set(i, i * 2, 0); if (i % 3 === 0) mesh(o.ico(.026, 0), "#e2473b", Math.cos(a) * .2, Math.sin(a) * .2, .06, cour); }
  for (const s of [-1, 1]) { const n = mesh(new THREE.ConeGeometry(.055, .12, 4), "#e2473b", s * .06, -.22, .05, cour); n.rotation.z = s * Math.PI / 2; }
  const pail = mesh(box(.95, .012, .45), "#b5674a", -.98, .008, -1.35, scene); pail.castShadow = false;
  // patère : manteaux, parapluie ; meuble à chaussures, bottes ; miroir
  mesh(box(.04, .1, .9), "#6b4a35", -2.07, 1.85, -.6, scene);
  for (const [z, c, h] of [[-.9, "#e2654a", .8], [-.6, "#2b8a8f", .9], [-.3, "#ffd166", .7]]) { mesh(box(.17, h, .24), c, -1.98, 1.78 - h / 2, z, scene); mesh(o.ico(.05, 0), c, -1.98, 1.8, z, scene); }
  mesh(box(.34, .42, 1), "#8a6446", -1.9, .21, -.6, scene);
  for (const z of [-.9, -.72]) { mesh(box(.12, .2, .12), "#e2654a", -1.86, .52, z, scene); mesh(box(.22, .07, .11), "#e2654a", -1.81, .455, z, scene); }
  o.cadre(.06, 1.72, -1.82, .34, .5, (g, w, h) => { g.fillStyle = "#fff6e6"; g.fillRect(0, 0, w, h); g.fillStyle = "#1b1320"; g.textAlign = "center"; g.font = `900 ${Math.round(w * .2)}px 'Segoe UI Black', sans-serif`; g.fillText("RESTER", w / 2, h * .34); g.fillStyle = "#f2843f"; g.fillText("POLI", w / 2, h * .54); g.fillStyle = "#7b4fe0"; g.beginPath(); g.arc(w / 2, h * .76, w * .13, 0, 7); g.fill(); }, { bois: "#6b4a35" });
  // plafonnier allumé
  const pf = new THREE.Mesh(new THREE.SphereGeometry(.17, 10, 6, 0, 6.3, 1.4, 1.75), o.lum("#fff0cf")); pf.position.set(-.35, 3.14, -.7); scene.add(pf); o.lampe("#ffcf96", 2.2, 4, [-.35, 2.8, -.6]);
  // console devant Léo : ordinateur, clés, gants, café à emporter
  const by = .96;
  mesh(box(1.7, .05, .42), "#8a6446", -.15, by - .025, -.46, scene); mesh(box(1.6, .16, .36), "#7a583d", -.15, by - .13, -.47, scene);
  for (const x of [-.88, .58]) for (const z of [-.6, -.32]) mesh(box(.05, by - .05, .05), "#7a583d", x, (by - .05) / 2, z, scene);
  o.ordi(-.3, by, -.42, { ry: Math.PI + .25, ouv: .3, w: .38 });
  const go = o.groupe(.3, by, -.38); mesh(o.cyl(.045, .034, .14, 10), "#fffaf2", 0, .07, 0, go); mesh(o.cyl(.048, .048, .02, 10), "#1b1320", 0, .148, 0, go); mesh(o.cyl(.0435, .038, .06, 10), "#f2843f", 0, .072, 0, go); const fume = o.vapeur(.3, by + .17, -.38, { opacity: .3 });
  const cle = o.groupe(.47, by + .008, -.4); mesh(new THREE.TorusGeometry(.022, .004, 4, 10), "#f2c14e", 0, 0, 0, cle).rotation.x = Math.PI / 2; mesh(box(.012, .004, .06), "#f2c14e", .01, 0, .05, cle); mesh(box(.03, .008, .04), "#7b4fe0", -.035, 0, .01, cle);

  // Léo : doudoune sans manches ouverte sur le pull violet, écharpe, bonnet à pompon
  const leo = [-.15, .33, -1.08];
  o.jambes("debout", leo);
  const dou = mat("#2f3a6e", { side: THREE.DoubleSide });
  for (let i = 0; i < 4; i++) { const g = new THREE.Mesh(new THREE.CylinderGeometry(.292 - i * .006, .268 - i * .006, .146, 10, 1, true, .46, 2 * Math.PI - .92), dou); g.position.set(0, 1.085 - i * .145, 0); g.castShadow = g.receiveShadow = true; g.scale.set(1, 1, 1); corps.add(g); }
  const ech = mesh(new THREE.TorusGeometry(.135, .052, 6, 12), "#f2843f", 0, 1.185, 0, corps); ech.rotation.x = Math.PI / 2; ech.scale.set(1, 1, 1);
  const pan = mesh(box(.1, .3, .035), "#f2843f", -.085, 1.02, .235, corps); pan.rotation.set(-.1, 0, .1); for (let i = 0; i < 4; i++) mesh(box(.014, .04, .014), "#ffd166", -.115 + i * .025, .855 + i * .002, .25, corps);
  head.children.filter(m => m.material === hairM && m.geometry.type === "IcosahedronGeometry").forEach(m => { m.visible = m.position.y < .11; });
  const bon = mat("#e2654a"); const cal = mesh(new THREE.SphereGeometry(.236, 9, 6, 0, 6.3, 0, 1.45), bon, 0, .075, -.012, head); cal.scale.set(1, 1.08, 1);
  const rev = mesh(new THREE.TorusGeometry(.222, .034, 6, 14), "#fff6e6", 0, .105, -.008, head); rev.rotation.x = Math.PI / 2; mesh(o.ico(.062, 1), "#fff6e6", 0, .345, -.015, head);
  // téléphone dans la main droite (à gauche de l'image), visible seulement dans certaines postures
  const tel = new THREE.Group(); arms[1].hand.add(tel); mesh(box(.085, .16, .012), "#1b1320", 0, .04, .03, tel); const te = new THREE.Mesh(new THREE.PlaneGeometry(.075, .145), o.lum("#bfe3ff")); te.position.set(0, .04, .023); te.rotation.y = Math.PI; tel.add(te); tel.rotation.set(-.2, .35, 0);

  function update(t, { pose }) {
    neige(t); fume(t);
    tel.visible = (pose.tel || 0) > .5;
  }

  return {
    leo, nuit: false, update,
    surf: { x0: -1, x1: .7, z0: -.67, z1: -.25, y: by + .004 },
    spots: { home: [.5, 1.8, -.68], near: [.29, 1.62, -.3] },
    desk: { hA: [.3, .68, .44], hB: [-.3, .68, .44], pA: [1, -.6, -.3], pB: [-1, -.6, -.3] },
    type: { hA: [0, .69, .5], hB: [-.24, .69, .5], pA: [1, -.8, 0], pB: [-1, -.8, 0], head: [.22, -.06, 0], lean: .12 },
    poses: {
      // ouverture : le téléphone dans une main, l'autre sur le bonnet
      tel_choc: { hA: [.19, 1.53, .1], pA: [1, .2, .8], hB: [-.26, 1.1, .36], pB: [-1, -.9, .1], head: [.04, -.05, 0], lookC: 0, brow: .34, browY: .014, o: .5, yeux: .2, shake: .5, tel: 1 },
    },
    cles: ["tel"],
  };
}
