// Décor « allée » (épisode 11) : devant la maison, plein soleil d'été, la voiture vendue 1 € avec son nœud cadeau.
import outils from "./_outils.js";

export default function allee(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, rnd } = k;
  const o = outils(k);
  scene.background = new THREE.Color("#7fc9f2");
  scene.fog = new THREE.Fog("#bfe4f6", 10, 30);
  renderer.toneMappingExposure = 1.05;
  scene.add(new THREE.HemisphereLight("#f2faff", "#9db08a", 1.6));
  o.soleil("#fff0c4", 3.2, [2.6, 4.2, 2.2], [-.1, .7, -1.2], { champ: 3.6 });
  const face = new THREE.DirectionalLight("#fff2e2", .8); face.position.set(-1.6, 1.8, 4); scene.add(face);

  // ciel, soleil, nuages, arbres, haie, maison
  o.ciel([[0, "#3fa4e6"], [.6, "#9bd8f5"], [1, "#eaf8ff"]]);
  o.disque("#fff8d8", .95, 2.7, 5.6); o.disque("#fff1b8", 1.7, 2.7, 5.6, -13.7, { transparent: true, opacity: .45 });
  o.nuage(-1.2, 5.0, -12, 1.1); o.nuage(1.2, 4.1, -12.5, .8); o.nuage(4.3, 4.4, -12, 1);
  const herbe = mesh(new THREE.PlaneGeometry(20, 20), "#7cc05f", 0, -.02, -4, scene); herbe.rotation.x = -Math.PI / 2;
  const dalles = mesh(new THREE.PlaneGeometry(3.6, 9), "#c9c2cf", .1, 0, -.4, scene); dalles.rotation.x = -Math.PI / 2;
  for (let i = -3; i < 4; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) { const d = mesh(new THREE.PlaneGeometry(.49, .49), "#b9b1c2", .1 + i * .5, .004, -3.6 + j * .5, scene); d.rotation.x = -Math.PI / 2; d.castShadow = false; }
  for (const [x, z, s, c] of [[-2.6, -5.4, 1.2, "#4fa05c"], [3.1, -5.6, 1.35, "#5cae66"], [1.9, -6.4, 1.0, "#6bbd72"]]) { mesh(o.cyl(.12, .16, 1.3, 6), "#7a5c45", x, .6, z, scene); for (const [a, b, r] of [[0, 1.8, .8], [.5, 1.5, .55], [-.5, 1.5, .55]]) mesh(o.ico(r * s, 1), c, x + a * s, b, z, scene); }
  for (let i = 0; i < 15; i++) { const h = mesh(o.ico(.42, 1), i % 2 ? "#3f8f55" : "#4a9c60", -3.2 + i * .46, .38, -4.1, scene); h.scale.set(1, 1.15, .8); }
  mesh(box(1.3, 3.2, 2.6), "#f3dcc0", -2.45, 1.6, -2.5, scene); const toit = mesh(box(1.7, .14, 3), "#d9694a", -2.2, 3.1, -2.5, scene); toit.rotation.z = -.35;
  mesh(box(.04, .9, .8), "#8ecae6", -1.79, 1.75, -2.6, scene); for (const z of [-3.1, -2.1]) mesh(box(.05, .95, .2), "#2b8a8f", -1.78, 1.75, z, scene);

  // la voiture, de face, à gauche de Léo : phares, plaque « 1 EURO », pancarte sur le capot, nœud cadeau sur le toit
  const v = o.groupe(-.9, 0, -2.9); v.rotation.y = .3; const rouge = mat("#e2473b", { roughness: .35 }), vit = mat("#2a4058", { roughness: .2 }), noir = mat("#1b1826");
  mesh(box(1.5, .5, 2.3), rouge, 0, .56, 0, v); mesh(box(1.4, .12, 1.0), rouge, 0, .86, .6, v); mesh(box(1.56, .16, .1), "#d9d6e4", 0, .4, 1.17, v);
  const cab = mesh(new THREE.CylinderGeometry(.66, .96, .62, 4), rouge, 0, 1.2, -.25, v); cab.rotation.y = Math.PI / 4; cab.scale.set(1, 1, 1.02);
  const pb = mesh(box(1.02, .46, .02), vit, 0, 1.2, .35, v); pb.rotation.x = -.34;
  for (const s of [-1, 1]) { const f = mesh(o.cyl(.16, .16, .06, 14), "#f7f2e9", s * .5, .66, 1.16, v); f.rotation.x = Math.PI / 2; const l = new THREE.Mesh(o.cyl(.115, .115, .07, 14), o.lum("#fff3b8")); l.position.set(s * .5, .66, 1.17); l.rotation.x = Math.PI / 2; v.add(l); mesh(box(.24, .46, .46), noir, s * .66, .24, .78, v); mesh(box(.08, .12, .16), rouge, s * .86, 1.0, .42, v); }
  mesh(box(.46, .1, .04), noir, 0, .62, 1.16, v);
  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(.44, .12), new THREE.MeshStandardMaterial({ map: o.toile(330, 90, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.fillStyle = "#1b1320"; g.textAlign = "center"; g.font = "900 66px 'Segoe UI Black', sans-serif"; g.fillText("1-EURO", w / 2, 68); }) })); plaque.position.set(0, .4, 1.225); v.add(plaque);
  const pl = o.groupe(-.2, 1.14, .95, v); pl.rotation.x = -.2; pl.scale.setScalar(.82); mesh(box(.98, .68, .03), "#8a6446", 0, 0, -.02, pl);
  const pa1 = new THREE.Mesh(new THREE.PlaneGeometry(.94, .64), new THREE.MeshStandardMaterial({ roughness: .9, map: o.toile(470, 320, (g, w, h) => { g.fillStyle = "#ffd23f"; g.fillRect(0, 0, w, h); g.strokeStyle = "#1b1320"; g.lineWidth = 18; g.strokeRect(9, 9, w - 18, h - 18); g.fillStyle = "#1b1320"; g.textAlign = "center"; g.font = "900 76px 'Segoe UI Black', sans-serif"; g.fillText("VENDUE", w / 2, 104); g.fillStyle = "#e2473b"; g.font = "900 162px 'Segoe UI Black', sans-serif"; g.fillText("1 €", w / 2, 258); }) })); pl.add(pa1);
  const or = mat("#ffd23f", { roughness: .45 }), n = o.groupe(0, 1.6, -.2, v); for (const s of [-1, 1]) { const b = mesh(o.ico(.2, 1), or, s * .21, .06, 0, n); b.scale.set(1.15, .7, .5); b.rotation.z = s * .35; } mesh(o.ico(.085, 0), "#f2843f", 0, .05, .05, n);

  // table de jardin : ordinateur, citronnade, clés
  const by = .95; const tab = mesh(o.cyl(.72, .72, .045, 18), "#fffaf0", -.12, by - .022, -.4, scene); tab.scale.z = .5; mesh(o.cyl(.05, .07, by, 8), "#d9d6e4", -.12, by / 2, -.4, scene); mesh(o.cyl(.3, .34, .04, 12), "#d9d6e4", -.12, .02, -.4, scene);
  o.ordi(-.26, by, -.42, { ry: Math.PI + .14, ouv: .3, w: .38 });
  const ver = o.groupe(.26, by, -.34); mesh(o.cyl(.045, .036, .14, 10), mat("#fff2a8", { transparent: true, opacity: .85 }), 0, .07, 0, ver); const pa = mesh(o.cyl(.005, .005, .2, 5), "#e2473b", .015, .13, 0, ver); pa.rotation.z = -.25; const cit = mesh(o.cyl(.035, .035, .01, 12), "#ffd23f", -.04, .14, 0, ver); cit.rotation.z = Math.PI / 2;
  const cle = o.groupe(.08, by + .006, -.27); mesh(new THREE.TorusGeometry(.024, .004, 4, 10), "#f2c14e", 0, 0, 0, cle).rotation.x = Math.PI / 2; mesh(box(.034, .014, .07), "#1b1826", .01, .004, .05, cle);

  const leo = [-.15, .33, -1.08]; o.jambes("debout", leo);
  return {
    leo, nuit: false,
    update(t) { v.position.y = Math.abs(Math.sin(t * 1.1)) * .004; n.rotation.z = Math.sin(t * 1.6) * .05; },
    surf: { x0: -.8, x1: .56, z0: -.74, z1: -.06, y: by + .004 },
    spots: { home: [.5, 1.8, -.68], near: [.29, 1.62, -.3] },
    shots: {   // ouverture : Léo et la voiture vendue, côte à côte
      leo_hook: (C, H) => ({ p0: V(H.x + .05, H.y + .1, H.z + 2.6), p1: V(H.x - .06, H.y + .05, H.z + 2.1), c0: V(H.x - .15, H.y + .02, H.z), c1: V(H.x - .19, H.y - .06, H.z) }),
    },
    desk: { hA: [.28, .68, .42], hB: [-.28, .68, .42], pA: [1, -.5, -.3], pB: [-1, -.5, -.3] },
    type: { hA: [.02, .69, .48], hB: [-.2, .69, .48], pA: [1, -.8, 0], pB: [-1, -.8, 0], head: [.22, -.06, 0], lean: .12 },
    poses: {
      // ouverture : une main sur la tête, l'autre vers la voiture (la pancarte reste visible)
      vendue: { hA: [.2, 1.5, .09], pA: [1, .2, .8], hB: [-.13, .72, .42], pB: [-.15, -1, .1], head: [-.02, -.12, 0], lookC: 0, brow: .34, browY: .02, o: .75, yeux: .25 },
    },
  };
}
