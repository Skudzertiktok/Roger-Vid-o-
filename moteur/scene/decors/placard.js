// Décor « placard » (épisode 12) : caché sous l'escalier, dans le noir, une lampe torche qui éclaire Léo par en dessous.
import outils from "./_outils.js";

export default function placard(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, rnd, placeSeg } = k;
  const o = outils(k);
  scene.background = new THREE.Color("#08060f");
  scene.fog = new THREE.Fog("#0c0916", 5, 14);
  renderer.toneMappingExposure = 1.22;
  scene.add(new THREE.HemisphereLight("#6a64a8", "#1c1528", .85));
  const face = new THREE.DirectionalLight("#b4bcff", .5); face.position.set(1.4, 2, 3.5); scene.add(face);

  // réduit : murs sombres, dessous des marches qui descend vers la gauche
  o.piece({ mur: "#4a3f68", murG: "#413760", sol: "#3b2d2e", gauche: -1.7, haut: 3.2, z: -1.75 });
  for (let i = 0; i < 9; i++) { mesh(box(.36, .07, 2.6), "#7a5c52", -1.6 + i * .33, 1.72 + i * .24, -.5, scene); mesh(box(.05, .26, 2.6), "#6a4e46", -1.43 + i * .33, 1.86 + i * .24, -.5, scene); }
  // manteaux, balai, aspirateur, étagère de bocaux et de rouleaux
  mesh(box(1.5, .05, .06), "#6b4a35", -.75, 1.75, -1.66, scene);
  for (const [x, c, h] of [[-1.25, "#c96d52", .85], [-.98, "#2b8a8f", .95], [-.7, "#8a6fc0", .8]]) { mesh(box(.24, h, .14), c, x, 1.68 - h / 2, -1.58, scene); mesh(o.ico(.06, 0), c, x, 1.7, -1.58, scene); }
  const ba = mesh(o.cyl(.014, .014, 1.6, 6), "#c9a06a", .62, .95, -1.6, scene); ba.rotation.z = .12; mesh(box(.3, .16, .08), "#f2c14e", .53, .16, -1.58, scene);
  for (const y of [.95, 1.5]) mesh(box(.75, .035, .28), "#6b4a35", 1.15, y, -1.58, scene);
  for (let i = 0; i < 5; i++) mesh(o.cyl(.055, .055, .12, 10), i % 2 ? "#f7f2e9" : "#e9e2f5", .86 + i * .135, 1.03, -1.56, scene); for (let i = 0; i < 4; i++) mesh(o.cyl(.06, .06, .17, 8), ["#e2654a", "#ffd166", "#5ce1b9", "#c7a8ff"][i], .88 + i * .17, 1.605, -1.56, scene);
  const asp = o.groupe(1.2, 0, -1.35); mesh(o.ico(.2, 1), "#e2473b", 0, .2, 0, asp).scale.set(1.3, .85, 1); for (const s of [-1, 1]) { const r = mesh(o.cyl(.1, .1, .05, 10), "#1b1826", s * .2, .1, .12, asp); r.rotation.x = Math.PI / 2; }
  o.carton(-1.25, 0, -1.4, .48, .34, .36, .15); o.carton(-1.2, .34, -1.42, .36, .26, .32, -.2);
  // porte entrouverte à droite : un fil de lumière
  const jour = new THREE.Mesh(box(.03, 2.3, .02), o.lum("#ffdf9e")); jour.position.set(1.62, 1.15, -1.1); scene.add(jour); o.lampe("#ffcf87", .8, 2.2, [1.5, 1.2, -1.0]);

  // caisse devant Léo : ordinateur, lampe torche braquée vers le haut, dossier « CONFIDENTIEL »
  const ty = .74; mesh(box(1.4, .5, .56), "#8a6446", -.15, ty - .25, -.42, scene); for (let i = 0; i < 3; i++) mesh(box(1.42, .03, .58), "#6b4a35", -.15, ty - .06 - i * .19, -.42, scene);
  o.ordi(-.3, ty, -.42, { ry: Math.PI + .2, ouv: .5, w: .38 });
  const tor = o.groupe(.06, ty, -.36); tor.rotation.set(-.5, 0, .08); mesh(o.cyl(.026, .026, .15, 8), "#f2843f", 0, .075, 0, tor); mesh(o.cyl(.048, .03, .06, 10), "#2a2438", 0, .175, 0, tor); const ver = new THREE.Mesh(new THREE.CircleGeometry(.042, 12), o.lum("#fffbe8")); ver.position.y = .207; ver.rotation.x = -Math.PI / 2; tor.add(ver);
  const spot = new THREE.SpotLight("#ffe0b0", 3.6, 4.5, .66, .6, 1.4); spot.position.set(.05, ty + .2, -.4); spot.target.position.set(-.15, 1.55, -1.12); spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -.002; scene.add(spot, spot.target);
  const dos = o.groupe(.36, ty + .008, -.4); dos.rotation.y = -.3; mesh(box(.24, .014, .32), "#e7c99a", 0, 0, 0, dos);
  const et = new THREE.Mesh(new THREE.PlaneGeometry(.21, .09), new THREE.MeshStandardMaterial({ map: o.toile(300, 130, (g, w, h) => { g.fillStyle = "#e2473b"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "900 54px 'Segoe UI Black', sans-serif"; g.fillText("SECRET", w / 2, 84); }) })); et.rotation.x = -Math.PI / 2; et.position.y = .009; dos.add(et);
  // poussière dans le faisceau
  const pm = o.lum("#fff2cf", { transparent: true, opacity: .3 }), pous = Array.from({ length: 16 }, () => { const m = new THREE.Mesh(o.ico(.0025 + rnd() * .0025, 0), pm); m.userData = [rnd(), rnd(), rnd(), rnd() * 6]; scene.add(m); return m; });

  const leo = [-.15, 0, -1.05]; o.jambes("assis", leo, { avance: .36 }); mesh(o.cyl(.2, .17, .46, 12), "#5aa9c9", leo[0], .25, leo[2], scene);
  return {
    leo, nuit: true,
    update(t) { spot.intensity = 3.6 * (1 - (((t * .9) % 5.3) < .07 ? .55 : 0)) + Math.sin(t * 21) * .07; pous.forEach(m => { const [a, b, c, d] = m.userData, u = (a + t * .035) % 1; m.position.set(-.4 + b * .6 + Math.sin(t * .5 + d) * .03, ty + .25 + u * 1.2, -.45 - u * .75 + c * .2); }); },
    surf: { x0: -.85, x1: .55, z0: -.7, z1: -.14, y: ty + .004 },
    spots: { home: [.47, 1.47, -.68], near: [.27, 1.3, -.3] },
    desk: { hA: [.26, .79, .46], hB: [-.26, .79, .46], pA: [1, -.7, -.1], pB: [-1, -.7, -.1], lean: .04 },
    type: { hA: [-.02, .8, .5], hB: [-.24, .8, .5], head: [.22, -.06, 0], lean: .1 },
    poses: {
      // ouverture : un doigt devant la bouche, les yeux ronds
      chut: { hA: [.025, 1.275, .245], pA: [1, -1.2, .4], head: [.05, -.06, .03], lookC: .1, brow: -.22, browY: .024, yeux: .4, lean: .12 },
      // soulagé, la main sur le cœur
      souffle: { hA: [-.03, 1.0, .27], pA: [1, -1, .4], head: [-.12, 0, .04], lookC: .25, brow: .12, browY: .012, smile: 1 },
    },
  };
}
