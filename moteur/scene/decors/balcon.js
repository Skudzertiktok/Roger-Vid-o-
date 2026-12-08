// Décor « balcon » (épisode 8) : coucher de soleil sur la ville, les poteries de sa mère ; la nuit tombe quand c'est résolu.
import outils from "./_outils.js";

export default function balcon(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, rnd, lerp, smooth, placeSeg } = k;
  const o = outils(k);
  scene.background = new THREE.Color("#f08a5d");
  scene.fog = new THREE.Fog("#e98f78", 9, 30);
  renderer.toneMappingExposure = 1.06;
  const hemi = new THREE.HemisphereLight("#ffd4b4", "#6b5498", 1.55); scene.add(hemi);
  const contre = o.soleil("#ff8f4a", 2.6, [1.9, 2.5, -4.5], [-.1, 1.1, -1]);
  const face = new THREE.DirectionalLight("#ffd6c8", 1.75); face.position.set(-1.3, 1.9, 4); scene.add(face);

  // ciel du soir, puis ciel de nuit (état « nuit ») en fondu
  const jour = o.ciel([[0, "#4b3f95"], [.3, "#a15a9e"], [.55, "#f0785f"], [.74, "#ffae5c"], [1, "#ffd98a"]]);
  const nuit = o.ciel([[0, "#0b1030"], [.5, "#27265c"], [.8, "#5a3f7a"], [1, "#8a5577"]], { z: -13.4 }); nuit.material.transparent = true; nuit.material.opacity = 0;
  const sol1 = o.disque("#fff3c4", 1.25, 1.35, 1.5, -13), halo = o.disque("#ffc46b", 2.3, 1.35, 1.5, -13.1, { transparent: true, opacity: .4 });
  const nuages = [[-2.4, 4.4, 1.3, "#e2788a"], [3.4, 5.1, 1.5, "#c9659a"], [.2, 5.6, 1.0, "#f59a7c"]].map(([x, y, s, c]) => o.nuage(x, y, -12.6, s, c));
  const etoiles = o.groupe(); const em = o.lum("#e8ecff", { fog: false, transparent: true, opacity: 0 }); for (let i = 0; i < 60; i++) { const e = new THREE.Mesh(new THREE.CircleGeometry(.02 + rnd() * .028, 4), em); e.position.set(-6 + rnd() * 13, 2.8 + rnd() * 5, -12.9); etoiles.add(e); }
  const lune = o.disque("#fff6dc", .5, 2.3, 4.6, -12.8, { transparent: true, opacity: 0 });
  // la ville, en contrebas
  o.ville({ couleurs: ["#7a4677", "#6a3d70", "#8a4f78", "#5d3768"], allumees: .4, lumiere: "#ffdc94", n: 26, z: -6.5, y: -2.6, haut: [2.6, 4.6] });

  // le balcon : sol de bois, rambarde, mur de côté avec la porte-fenêtre, guirlande
  for (let i = 0; i < 12; i++) mesh(box(.28, .05, 5), i % 2 ? "#a8734d" : "#9a6845", -1.9 + i * .29, -.025, .3, scene);
  const gz = -1.62, gh = 1.02, fer = mat("#2b2440", { roughness: .5 });
  mesh(box(4.4, .06, .09), "#8a5c3a", .1, gh, gz, scene); mesh(box(4.4, .035, .035), fer, .1, .12, gz, scene);
  for (let i = 0; i < 30; i++) mesh(o.cyl(.011, .011, gh - .1, 5), fer, -1.98 + i * .147, gh / 2 + .04, gz, scene);
  const murG = mesh(new THREE.PlaneGeometry(4, 3.6), "#c9765e", -1.9, 1.8, .3, scene); murG.rotation.y = Math.PI / 2;
  mesh(box(.06, 3.6, .14), "#e8c9a8", -1.88, 1.8, -1.62, scene);
  for (const [z, c] of [[-.9, "#e8c9a8"]]) { mesh(box(.04, 2.2, 1.0), c, -1.89, 1.1, z + .55, scene); mesh(box(.05, 1.9, .8), mat("#ffcf8a", { emissive: "#ff9d4a", emissiveIntensity: .55 }), -1.88, 1.12, z + .55, scene); }
  const pts = []; for (let i = 0; i <= 24; i++) { const u = i / 24; pts.push(V(-1.85 + u * 3.9, 2.62 - Math.sin(Math.PI * ((u * 2) % 1)) * .26, -1.5 + u * .12)); }
  const fil = new THREE.CatmullRomCurve3(pts); scene.add(new THREE.Mesh(new THREE.TubeGeometry(fil, 60, .006, 4), o.lum("#2a2238")));
  const am = o.lum("#ffe3a3"), ampoules = []; for (let i = 1; i < 17; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.032, 7, 5), am); b.position.copy(fil.getPoint(i / 17)); b.position.y -= .045; scene.add(b); ampoules.push(b); }
  const gl = [.28, .72].map(u => o.lampe("#ffcf87", .5, 3, [...fil.getPoint(u).add(V(0, -.1, .2)).toArray()]));
  // jardinières et plantes
  for (const x of [-1.35, 1.35]) { mesh(box(.62, .18, .2), "#c96d52", x, gh + .05, gz + .12, scene); for (let i = 0; i < 9; i++) { const f = mesh(o.ico(.055, 0), i % 3 ? "#3f9b6e" : ["#ff9fb5", "#ffd166", "#fff6e6"][i % 9 / 3 | 0], x - .26 + i * .065, gh + .18 + rnd() * .08, gz + .12 + (rnd() - .5) * .1, scene); f.rotation.set(i, i, 0); } }
  o.plante(-1.55, 0, -1.2, 1.5, { pot: "#7b4fe0", haut: .6 });

  // table : l'ordinateur et les vases de travers de maman, avec l'étiquette « FAIT MAIN »
  const ty = .9;
  mesh(box(1.75, .05, .56), "#8a5c3a", -.12, ty - .025, -.42, scene);
  for (const x of [-.9, .66]) for (const z of [-.62, -.22]) { const p = mesh(box(.05, ty - .05, .05), "#6e4730", x, (ty - .05) / 2, z, scene); p.castShadow = true; }
  o.ordi(-.42, ty, -.42, { ry: Math.PI + .32, ouv: .3, w: .38 });
  function vase(x, z, s, c, travers, formes) {
    const g = o.groupe(x, ty, z); const pr = formes.map(([r, y]) => new THREE.Vector2(r, y));
    const m = mesh(new THREE.LatheGeometry(pr, 9), mat(c, { side: THREE.DoubleSide, roughness: .75 }), 0, 0, 0, g); m.rotation.z = travers; g.scale.setScalar(s); return g;
  }
  vase(.2, -.36, 1, "#d98a5f", .13, [[0, 0], [.06, 0], [.085, .08], [.05, .17], [.062, .22]]);
  vase(.38, -.44, 1.12, "#7b4fe0", -.16, [[0, 0], [.05, 0], [.06, .05], [.09, .15], [.04, .24], [.055, .28]]);
  vase(.52, -.32, .8, "#2b8a8f", .2, [[0, 0], [.07, 0], [.09, .1], [.07, .16]]);
  const fl = o.groupe(.4, ty + .3, -.44); for (let i = 0; i < 3; i++) { const t = mesh(o.cyl(.004, .004, 1, 4), "#3f9b6e", 0, 0, 0, fl), b = V((i - 1) * .06, .13 + i * .02, .01); placeSeg(t, V(0, -.06, 0), b); mesh(o.ico(.028, 0), ["#ffd166", "#ff9fb5", "#fff6e6"][i], b.x, b.y, b.z, fl); }
  o.tasse(-.02, ty, -.26, "#ffd166");

  // Léo, debout devant la rambarde
  const leo = [-.15, .33, -1.08];
  o.jambes("debout", leo);

  function update(t, { etat }) {
    const n = etat.nom === "nuit" ? smooth(0, .7, t - etat.t) : 0;
    nuit.material.opacity = n; em.opacity = n * (.75 + .25 * Math.sin(t * 2)); lune.material.opacity = n; sol1.visible = halo.visible = n < .5; nuages.forEach(g => { g.visible = n < .5; g.position.x += 0; });
    hemi.intensity = lerp(1.55, .8, n); hemi.color.set("#ffd4b4").lerp(new THREE.Color("#7f86d8"), n);
    contre.intensity = lerp(2.6, .8, n); contre.color.set("#ff8f4a").lerp(new THREE.Color("#8ea6ff"), n);
    face.intensity = lerp(1.75, .95, n); face.color.set("#ffd6c8").lerp(new THREE.Color("#ffcfa0"), n);
    gl.forEach(l => l.intensity = lerp(.5, 4.2, n)); am.color.set("#ffe3a3").multiplyScalar(lerp(.85, 1.25, n));
    scene.fog.color.set("#e98f78").lerp(new THREE.Color("#2a2850"), n);
    ampoules.forEach((b, i) => b.scale.setScalar(1 + n * .18 * Math.sin(t * 3 + i)));
  }

  return {
    leo, nuit: false, update,
    surf: { x0: -.98, x1: .74, z0: -.7, z1: -.15, y: ty + .004 },
    spots: { home: [.48, 1.8, -.68], near: [.27, 1.62, -.3] },
    desk: { hA: [.3, .64, .42], hB: [-.3, .64, .42], pA: [1, -.5, -.3], pB: [-1, -.5, -.3] },
    type: { hA: [-.02, .65, .48], hB: [-.28, .65, .48], pA: [1, -.8, 0], pB: [-1, -.8, 0], head: [.24, -.08, 0], lean: .12 },
    poses: {
      // ouverture : accoudé, la joue dans la main, le regard au loin
      accoude: { hA: [.34, .66, .4], hB: [-.17, 1.3, .13], pA: [1, -.5, -.3], pB: [-.9, -1, .4], head: [.02, -.08, .16], lookC: 0, brow: .32, browY: .01, tilt: .07, lean: .06 },
    },
  };
}
