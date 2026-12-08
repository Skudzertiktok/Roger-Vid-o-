// Décor « buanderie » (épisode 13) : soirée, lumière froide, le tambour de la machine tourne comme un site qui charge.
import outils from "./_outils.js";

export default function buanderie(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, rnd, smooth } = k;
  const o = outils(k);
  scene.background = new THREE.Color("#1a2036");
  scene.fog = new THREE.Fog("#222a46", 7, 18);
  renderer.toneMappingExposure = 1.12;
  scene.add(new THREE.HemisphereLight("#dff0ff", "#5a5378", 1.05));
  const haut = new THREE.DirectionalLight("#e4f4ff", 1.15); haut.position.set(.4, 4, 1.6); haut.castShadow = true; haut.shadow.mapSize.set(2048, 2048); haut.shadow.bias = -.0015; Object.assign(haut.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6 }); scene.add(haut);
  const face = new THREE.DirectionalLight("#ffead8", 1.35); face.position.set(-1.3, 1.8, 4); scene.add(face);

  // murs bleu-vert, fenêtre de soupirail, néon
  const fen = { x0: .62, x1: 1.6, y0: 1.75, y1: 2.35 };
  o.ciel([[0, "#1c2350"], [1, "#5a4a86"]]); o.disque("#fff3d6", .3, 1.5, 3.1, -11.8);
  o.piece({ mur: "#7fa9b5", murG: "#7099a6", sol: "#c9cfd6", plafond: "#e8eef2", fen });
  o.chassis(fen, -1.86, { nx: 2, ny: 1, color: "#f4f7f9" });
  for (let i = -4; i < 6; i++) for (let j = 0; j < 7; j++) if ((i + j) % 2) { const c = mesh(new THREE.PlaneGeometry(.42, .42), "#aab4bf", i * .42, .004, -1.7 + j * .42, scene); c.rotation.x = -Math.PI / 2; c.castShadow = false; }
  const neon = new THREE.Mesh(box(1.5, .05, .1), o.lum("#f2fbff")); neon.position.set(.1, 2.95, -1.1); scene.add(neon); mesh(box(1.6, .05, .16), "#d5dde3", .1, 3.0, -1.1, scene);

  // colonne : lave-linge et sèche-linge, hublots orange, tambours qui tournent
  const tambours = [], ecran = [];
  [[.46, 0], [1.4, 1]].forEach(([y, i]) => {
    const g = o.groupe(-.86, y, -1.5); mesh(box(.86, .9, .62), mat("#f7f9fa", { roughness: .4 }), 0, 0, 0, g); mesh(box(.86, .16, .02), "#dbe3e8", 0, .36, .315, g);
    mesh(new THREE.TorusGeometry(.275, .042, 8, 26), "#f2843f", 0, -.06, .32, g); const v = new THREE.Mesh(new THREE.CircleGeometry(.26, 24), o.lum("#141a2c")); v.position.set(0, -.06, .318); g.add(v);
    const t = o.groupe(0, -.06, .33, g); const cl = ["#7b4fe0", "#ffd166", "#e2654a", "#5ce1b9", "#f7f2e9", "#c7a8ff"];
    for (let n = 0; n < 9; n++) { const a = n * .7, r = .09 + (n % 3) * .05, l = mesh(o.ico(.062 + (n % 2) * .02, 0), cl[n % 6], Math.cos(a) * r, Math.sin(a) * r, 0, t); l.scale.z = .25; l.castShadow = false; } tambours.push(t);
    for (const x of [-.32, -.22]) mesh(o.cyl(.026, .026, .03, 10), "#8f9bb0", x, .36, .33, g).rotation.x = Math.PI / 2;
    const tx = o.toile(256, 80, () => {}), e = new THREE.Mesh(new THREE.PlaneGeometry(.4, .125), new THREE.MeshBasicMaterial({ map: tx })); e.position.set(.16, .36, .328); g.add(e); ecran.push(tx);
  });
  const affiche = (tx, txt, c) => { const { g, w, h } = tx.userData; g.fillStyle = "#10182a"; g.fillRect(0, 0, w, h); g.fillStyle = c; g.textAlign = "center"; g.font = "900 46px Consolas, monospace"; g.fillText(txt, w / 2, 56); tx.needsUpdate = true; };
  let etatEcran = "";
  // étagère, lessives, corde à linge, panier
  mesh(box(1.35, .04, .28), "#b98055", 1.15, 1.5, -1.7, scene); [["#7b4fe0", .3], ["#f2843f", .24], ["#2b8a8f", .28], ["#ffd166", .2]].forEach(([c, h], i) => { const x = .68 + i * .27; mesh(box(.15, h, .12), c, x, 1.52 + h / 2, -1.7, scene); mesh(o.cyl(.03, .03, .05, 8), "#ffffff", x, 1.545 + h, -1.7, scene); });
  const fil = new THREE.CatmullRomCurve3([V(-.3, 2.62, -1.3), V(.6, 2.52, -1.2), V(1.6, 2.64, -1.1)]); scene.add(new THREE.Mesh(new THREE.TubeGeometry(fil, 20, .006, 4), o.lum("#4a4268")));
  const linge = [["#ffd166", .13, .26], ["#e2654a", .13, .26], ["#f7f2e9", .3, .34], ["#5ce1b9", .13, .25]].map(([c, w, h], i) => { const p = fil.getPoint(.16 + i * .21), g = o.groupe(p.x, p.y, p.z); mesh(box(w, h, .025), c, 0, -h / 2, 0, g); if (w < .2) mesh(box(w * 1.5, .08, .025), c, w * .25, -h, 0, g); mesh(box(.02, .06, .03), "#f2843f", 0, .01, 0, g); return g; });
  const pa = o.groupe(1.35, 0, -1.2); mesh(o.cyl(.28, .22, .42, 10), "#d9b483", 0, .21, 0, pa); for (let i = 0; i < 8; i++) mesh(o.ico(.1, 0), ["#7b4fe0", "#ffd166", "#f7f2e9", "#e2654a"][i % 4], (rnd() - .5) * .3, .45, (rnd() - .5) * .3, pa);

  // table à repasser : ordinateur, fer, baguette de la boulangère
  const by = .95; const pl = mesh(o.cyl(.5, .5, .05, 20), "#c7a8ff", -.12, by - .025, -.42, scene); pl.scale.set(1.75, 1, .52); mesh(box(1.5, .02, .4), "#8f7fc4", -.12, by - .06, -.42, scene);
  for (const s of [-1, 1]) { const j = mesh(o.cyl(.018, .018, 1.2, 6), "#aab4bf", -.12, by / 2, -.42, scene); j.rotation.z = s * .62; }
  o.ordi(-.26, by, -.42, { ry: Math.PI + .14, ouv: .3, w: .38 });
  const bag = o.groupe(.3, by + .035, -.38); bag.rotation.y = .5; const bb = mesh(o.cyl(.034, .034, .46, 8), "#d8923f", 0, 0, 0, bag); bb.rotation.z = Math.PI / 2; for (let i = 0; i < 4; i++) { const e = mesh(box(.05, .01, .035), "#f3cf94", -.14 + i * .09, .03, 0, bag); e.rotation.y = .6; } mesh(box(.2, .075, .085), "#fff6e6", -.1, 0, 0, bag);

  const leo = [-.15, .33, -1.08]; o.jambes("debout", leo);
  return {
    leo, nuit: false,
    update(t, { etat }) {
      const f = etat.nom === "fini", v = f ? 1 - smooth(0, 1.2, t - etat.t) : 1;
      tambours.forEach((g, i) => { g.rotation.z = -(f ? etat.t * 2.6 + (t - etat.t) * 2.6 * v * .5 : t * 2.6) * (i ? 1 : .8) + Math.sin(t * 5) * .06; });
      linge.forEach((g, i) => g.rotation.z = Math.sin(t * 1.1 + i) * .05);
      const s = f ? "fini" : Math.floor(t * 1.5) % 3; if (s !== etatEcran) { etatEcran = s; ecran.forEach(tx => affiche(tx, f ? "FINI" : "CHARGE" + ".".repeat(s + 1), f ? "#5ce1b9" : "#ffa064")); }
    },
    surf: { x0: -.95, x1: .72, z0: -.66, z1: -.18, y: by + .004 },
    spots: { home: [.49, 1.8, -.68], near: [.28, 1.62, -.3] },
    desk: { hA: [.28, .68, .42], hB: [-.28, .68, .42], pA: [1, -.5, -.3], pB: [-1, -.5, -.3] },
    type: { hA: [.02, .69, .48], hB: [-.2, .69, .48], pA: [1, -.8, 0], pB: [-1, -.8, 0], head: [.22, -.06, 0], lean: .12 },
    poses: {
      // ouverture : accoudé, il attend, le regard vers le tambour qui tourne
      attend: { hB: [-.15, 1.29, .14], pB: [-.9, -1, .4], head: [.02, -.28, .12], lookC: 0, brow: .2, plisse: .3, tilt: .05 },
    },
  };
}
