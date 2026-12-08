// Décor « garage » (épisode 4) : nuit d'orage, porte ouverte sur la pluie, des dizaines de colis jamais partis.
import outils from "./_outils.js";

export default function garage(k) {
  const { THREE, scene, renderer, tl, mat, mesh, box, V, rnd, clamp, placeSeg } = k;
  const o = outils(k);
  scene.background = new THREE.Color("#0c1024");
  scene.fog = new THREE.Fog("#151b38", 5, 17);
  renderer.toneMappingExposure = 1.18;
  const hemi = new THREE.HemisphereLight("#5a68b0", "#1d1526", .75); scene.add(hemi);
  const lune = new THREE.DirectionalLight("#7f9bff", .8); lune.position.set(2.4, 3.2, -5); scene.add(lune);
  const face = new THREE.DirectionalLight("#ffcfa0", .3); face.position.set(.8, 2, 4); scene.add(face);

  // dehors : ciel d'orage, maisons, lampadaire, sapins, sol mouillé
  const ciel = o.ciel([[0, "#0b1030"], [.45, "#1d2552"], [.8, "#3a3a6e"], [1, "#4a4272"]]);
  const nuages = [[-2.6, 5.4, 1.9], [.6, 6.0, 2.2], [3.8, 5.1, 1.9]].map(([x, y, s]) => o.nuage(x, y, -12.5, s, "#2a3160"));
  o.ville({ couleurs: ["#1a2146", "#202850", "#252c5a"], allumees: .3, n: 12, z: -7.5, y: 0, haut: [1.6, 2.9] });
  for (const [x, z, s] of [[-1.7, -4.6, 1.2], [2.5, -5, 1.4], [3.3, -4.2, 1.1]]) o.sapin(x, 0, z, s, false, "#1f3f4a");
  const route = mesh(new THREE.PlaneGeometry(14, 10), mat("#2a3152", { roughness: .35, metalness: .15 }), 0, -.02, -7.2, scene); route.rotation.x = -Math.PI / 2;
  mesh(o.cyl(.035, .05, 2.9, 6), "#141a30", 1.35, 1.45, -4.4, scene); const bras = mesh(box(.5, .05, .05), "#141a30", 1.14, 2.9, -4.4, scene); bras.castShadow = false;
  const ampoule = new THREE.Mesh(o.ico(.1, 1), o.lum("#ffd9a0")); ampoule.position.set(.92, 2.82, -4.4); scene.add(ampoule);
  o.lampe("#ffb865", 9, 5, [.92, 2.6, -4.3]);
  for (let i = 0; i < 7; i++) { const f = new THREE.Mesh(new THREE.CircleGeometry(.12 + rnd() * .3, 9), o.lum("#6d7bc0", { transparent: true, opacity: .22 })); f.rotation.x = -Math.PI / 2; f.scale.y = .45; f.position.set(-1.6 + rnd() * 3.6, -.012, -3.1 - rnd() * 2.2); scene.add(f); }
  const pluie = o.pluie({ x0: -2.6, x1: 3.2, y0: -.1, y1: 4.2, z0: -5.5, z1: -2.55, n: 420, v: 8.5, long: .26, vent: .3, color: "#b9ccff", opacity: .5 });

  // éclairs : calés sur les répliques (fx: "eclair"), avec un vrai trait de foudre dans le ciel
  const eclairs = tl.events.filter(e => e.type === "eclair").map(e => e.t);
  const coup = new THREE.DirectionalLight("#cfdcff", 0); coup.position.set(1.8, 4, -5); scene.add(coup);
  const coupF = new THREE.DirectionalLight("#dfe7ff", 0); coupF.position.set(-1, 3, 4); scene.add(coupF);
  const foudre = o.groupe(1.55, 0, -11.8), fm = o.lum("#f3f6ff", { fog: false });
  let p = V(0, 7.6, 0); for (const [dx, y] of [[-.35, 6.5], [.12, 5.9], [-.5, 4.9], [-.2, 4.3], [-.75, 2.6]]) { const q = V(dx, y, 0), s = new THREE.Mesh(o.cyl(.045, .06, 1, 5), fm); placeSeg(s, p, q); foudre.add(s); p = q; }
  const flash = t => eclairs.reduce((m, e) => { const a = t - e; return a < 0 || a > 1.1 ? m : Math.max(m, Math.exp(-a * 11), a > .17 ? .85 * Math.exp(-(a - .17) * 7) : 0); }, 0);

  // le garage : murs de parpaing, sol de béton, porte relevée au plafond
  o.piece({ mur: "#4b5382", murG: "#434a77", sol: "#565b78", plafond: "#2b2f52", z: -2.35, gauche: -2.0, haut: 3.0, fen: { x0: -1.35, x1: 1.95, y0: 0, y1: 2.5 } });
  for (const x of [-1.35, 1.95]) mesh(box(.1, 2.55, .2), "#8a93c4", x, 1.27, -2.3, scene);
  mesh(box(3.4, .1, .2), "#8a93c4", .3, 2.52, -2.3, scene);
  for (let i = 0; i < 4; i++) mesh(box(3.2, .05, .42), "#9aa3d2", .3, 2.66, -2.05 + i * .46, scene);
  for (let i = 0; i < 14; i++) { const l = mesh(new THREE.PlaneGeometry(.95, .006), "#3a4170", -1.99, .25 + i * .2, -1.2, scene); l.rotation.y = Math.PI / 2; l.castShadow = false; }

  // les cent colis : deux murs de cartons, l'un derrière Léo, l'autre derrière Claude
  const pile = (x0, z, cols, rangs, l = .42) => { for (let r = 0; r < rangs; r++) for (let c = 0; c < cols - (r > rangs - 2 ? 1 : 0); c++) { const h = .3, w = l - .03 - rnd() * .04; o.carton(x0 + c * l + (rnd() - .5) * .04, r * h, z + (rnd() - .5) * .06, w, h - .006, .36, (rnd() - .5) * .16, { color: ["#c79a68", "#bd8f5e", "#d0a675"][(r + c) % 3] }); } };
  pile(-1.5, -1.95, 3, 6, .4); pile(.62, -1.95, 4, 4); pile(.98, -1.5, 3, 3);
  pile(-1.8, -.75, 1, 5); o.carton(1.5, 0, -.6, .5, .42, .42, .3); o.carton(1.46, .42, -.62, .4, .3, .36, -.2);
  // panneau à outils sur le mur de gauche
  const pan = mesh(box(.03, .8, 1.1), "#a9794e", -1.97, 2.0, -.95, scene); pan.castShadow = false;
  for (const [z, h, c] of [[-1.3, .34, "#e2654a"], [-1.1, .26, "#ffd166"], [-.9, .38, "#c7a8ff"], [-.7, .3, "#5ce1b9"]]) { mesh(box(.03, h, .035), "#d9d6e4", -1.94, 2.05, z, scene); mesh(box(.04, h * .4, .05), c, -1.94, 2.05 - h * .55, z, scene); }

  // l'établi : plateau, pieds, rouleau de scotch, bougies de la boutique, ordinateur tourné vers Léo
  const by = .97;
  mesh(box(2.05, .07, .66), "#9a6b42", -.12, by - .035, -.42, scene);
  mesh(box(1.9, .22, .04), "#7d5433", -.12, by - .18, -.12, scene);
  for (const x of [-1.05, .8]) for (const z of [-.68, -.16]) mesh(box(.08, by - .07, .08), "#7d5433", x, (by - .07) / 2, z, scene);
  mesh(box(1.8, .04, .5), "#7d5433", -.12, .3, -.42, scene);
  for (const [x, w, h] of [[-.75, .4, .28], [-.28, .42, .32], [.2, .4, .26], [.6, .34, .3]]) o.carton(x, .32, -.4, w, h, .38, (rnd() - .5) * .1);
  o.ordi(-.2, by, -.5, { ry: Math.PI + .12, ouv: .25 });
  const lueur = o.lampe("#9cc3ff", .28, 1.3, [-.2, by + .28, -.72]); lueur.castShadow = false;
  const sc = mesh(new THREE.TorusGeometry(.05, .022, 6, 14), "#e7c99a", -.72, by + .024, -.25, scene); sc.rotation.x = Math.PI / 2;
  const flammes = [];
  const bougie = (x, z, h, c, verre) => {
    mesh(o.cyl(.045, .045, h, 10), verre ? mat(c, { transparent: true, opacity: .95 }) : c, x, by + h / 2, z, scene);
    mesh(o.cyl(.003, .003, .02, 4), "#1b1320", x, by + h + .01, z, scene);
    const f = new THREE.Mesh(o.ico(.016, 1), o.lum("#ffd27a")); f.position.set(x, by + h + .036, z); scene.add(f); flammes.push(f);
  };
  bougie(.36, -.26, .1, "#c7a8ff"); bougie(.48, -.34, .14, "#f2843f"); bougie(.25, -.36, .075, "#f7f2e9");
  const feu = o.lampe("#ff9d45", 1.1, 1.6, [.37, by + .24, -.24]);
  o.carton(-.98, by, -.45, .3, .22, .3, .25);

  // lampe d'atelier suspendue, qui se balance avec le vent
  const susp = o.groupe(-.42, 3.0, -.62);
  mesh(o.cyl(.006, .006, .62, 4), "#141a30", 0, -.31, 0, susp);
  const abat = new THREE.Mesh(new THREE.ConeGeometry(.19, .16, 12, 1, true), mat("#e2654a", { side: THREE.DoubleSide, emissive: "#7a2410", emissiveIntensity: .5 })); abat.position.y = -.68; susp.add(abat);
  const bulb = new THREE.Mesh(o.ico(.05, 1), o.lum("#ffe2ae")); bulb.position.y = -.74; susp.add(bulb);
  const lampe = new THREE.PointLight("#ffb368", 5.2, 5, 1.5); lampe.position.y = -.84; lampe.castShadow = true; lampe.shadow.mapSize.set(1024, 1024); lampe.shadow.bias = -.002; susp.add(lampe);

  // Léo, debout derrière l'établi
  const leo = [-.15, .33, -1.08];
  o.jambes("debout", leo);

  function update(t) {
    pluie(t);
    const f = flash(t), coupure = f > .5 ? .25 : 1;   // la lampe vacille pendant l'éclair
    coup.intensity = f * 7; coupF.intensity = f * 1.6; hemi.intensity = .75 + f * 2.2;
    foudre.visible = f > .12; ciel.material.color.setScalar(1 + f * 2.6); nuages.forEach(n => n.children[0].material.color.set("#2a3160").multiplyScalar(1 + f * 2.4));
    susp.rotation.z = Math.sin(t * 1.25) * .07; susp.rotation.x = Math.cos(t * .9) * .03;
    lampe.intensity = 5.2 * coupure * (1 + .03 * Math.sin(t * 23)); bulb.material.color.set("#ffe2ae").multiplyScalar(coupure);
    flammes.forEach((m, i) => { m.scale.set(1, 1.7 + .35 * Math.sin(t * 9 + i * 2), 1); m.position.x += Math.sin(t * 7 + i) * .0002; });
    feu.intensity = 1.1 + .18 * Math.sin(t * 11) + .1 * Math.sin(t * 17);
  }

  return {
    leo, nuit: true, update,
    surf: { x0: -1.1, x1: .9, z0: -.75, z1: -.09, y: by + .004 },
    spots: { home: [.47, 1.8, -.66], near: [.26, 1.62, -.28] },
    desk: { hA: [.33, .68, .42], hB: [-.33, .68, .42], pA: [1, -.5, -.3], pB: [-1, -.5, -.3], lean: .08 },
    type: { hA: [.06, .7, .42], hB: [-.16, .7, .42], pA: [1, -.8, 0], pB: [-1, -.8, 0], head: [.26, 0, 0], lean: .16 },
    poses: {
      // ouverture : appuyé des deux mains sur l'établi, la tête basse puis relevée
      etabli: { hA: [.42, .68, .42], hB: [-.42, .68, .42], pA: [1, -.3, -.4], pB: [-1, -.3, -.4], head: [.06, 0, 0], lookC: .15, brow: .36, browY: .01, lean: .2, shake: .3 },
    },
  };
}
