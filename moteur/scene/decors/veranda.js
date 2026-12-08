// Décor « véranda » (épisode 14) : soir de Noël, neige derrière les vitres, sapin, poêle, chocolat chaud.
import outils from "./_outils.js";

export default function veranda(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, rnd, head, hairM, placeSeg } = k;
  const o = outils(k);
  scene.background = new THREE.Color("#0f1634");
  scene.fog = new THREE.Fog("#18214a", 7, 20);
  renderer.toneMappingExposure = 1.16;
  scene.add(new THREE.HemisphereLight("#8f9be0", "#3a2230", .85));
  const lune = new THREE.DirectionalLight("#a9bdff", .9); lune.position.set(2.2, 3.4, -4); scene.add(lune);
  const face = new THREE.DirectionalLight("#ffd9b0", .75); face.position.set(-1.2, 1.9, 4); scene.add(face);

  // dehors : nuit claire, sapins enneigés, flocons
  o.ciel([[0, "#0c1234"], [.55, "#24306a"], [1, "#5b5f9c"]]); o.disque("#fff6dc", .5, 1.7, 4.3, -12.5); o.disque("#9fb0f0", 1.1, 1.7, 4.3, -12.6, { transparent: true, opacity: .22 });
  const em = o.lum("#e8ecff", { fog: false }); for (let i = 0; i < 50; i++) { const e = new THREE.Mesh(new THREE.CircleGeometry(.018 + rnd() * .025, 4), em); e.position.set(-6 + rnd() * 13, 2.4 + rnd() * 5, -12.7); scene.add(e); }
  const neigeSol = mesh(new THREE.PlaneGeometry(18, 12), "#dfe9ff", 0, -.03, -8, scene); neigeSol.rotation.x = -Math.PI / 2;
  for (const [x, z, s] of [[.5, -6, 1.5], [1.9, -5.2, 1.2], [3.1, -6.3, 1.7], [-1.0, -5.6, 1.35], [-2.5, -6.2, 1.6]]) o.sapin(x, 0, z, s, true, "#2f6b5e");
  const neige = o.neige({ x0: -2.6, x1: 3, y0: 0, y1: 3.8, z0: -5, z1: -2.2, n: 260, r: .022 });

  // verrière : montants de bois blanc, muret, toit à guirlande
  const mb = mat("#f3e8da"); mesh(box(7, .62, .12), "#b5674a", 0, .31, -1.9, scene); mesh(box(7, .06, .24), mb, 0, .64, -1.86, scene);
  for (let i = 0; i < 8; i++) mesh(box(.07, 2.6, .1), mb, -2.45 + i * .72, 1.9, -1.88, scene); for (const y of [1.45, 2.2, 2.95]) mesh(box(7, .05, .09), mb, 0, y, -1.88, scene);
  const sol = mesh(new THREE.PlaneGeometry(12, 8), "#8a5c3f", 0, 0, 2.1, scene); sol.rotation.x = -Math.PI / 2; const mg = mesh(new THREE.PlaneGeometry(8, 3.2), "#a5604c", -2.15, 1.6, 2, scene); mg.rotation.y = Math.PI / 2;
  const pl = mesh(new THREE.PlaneGeometry(12, 8), "#4a3550", 0, 3.2, 2.1, scene); pl.rotation.x = Math.PI / 2;
  const coul = ["#ffd166", "#ff6b5e", "#5ce1b9", "#8fb3ff"], mats = coul.map(c => o.lum(c)), pts = []; for (let i = 0; i <= 24; i++) { const u = i / 24; pts.push(V(-2.0 + u * 4.2, 2.86 - Math.sin(Math.PI * ((u * 3) % 1)) * .17, -1.78)); }
  const fil = new THREE.CatmullRomCurve3(pts); scene.add(new THREE.Mesh(new THREE.TubeGeometry(fil, 60, .006, 4), o.lum("#24402f"))); for (let i = 1; i < 26; i++) { const b = new THREE.Mesh(o.ico(.028, 1), mats[i % 4]); b.position.copy(fil.getPoint(i / 26)); b.position.y -= .03; scene.add(b); }

  // le sapin décoré, à gauche, et ses cadeaux
  const sap = o.groupe(-.98, 0, -1.42); mesh(o.cyl(.08, .1, .3, 6), "#6b4a35", 0, .15, 0, sap);
  [[.62, .8, .62], [.5, .7, 1.08], [.36, .6, 1.5], [.22, .44, 1.86]].forEach(([r, h, y]) => mesh(new THREE.ConeGeometry(r, h, 9), "#2f7f58", 0, y, 0, sap));
  for (let i = 0; i < 30; i++) { const u = i / 30, y = .42 + u * 1.5, r = .6 * (1 - u * .78) - .02, a = i * 2.4, b = i % 3 ? new THREE.Mesh(o.ico(.034, 1), mats[i % 4]) : mesh(o.ico(.05, 1), mat(["#e2473b", "#ffd166", "#c7a8ff"][i % 9 / 3 | 0], { roughness: .3, metalness: .2 }), 0, 0, 0, sap); b.position.set(Math.cos(a) * r, y, Math.sin(a) * r); sap.add(b); }
  const et = new THREE.Mesh(o.ico(.095, 0), o.lum("#ffe58a")); et.position.y = 2.13; sap.add(et); const ls = o.lampe("#ffcf87", 1.6, 2.6, [-.8, 1.5, -.9]);
  [[-1.45, -.95, .32, "#e2473b"], [-1.1, -.82, .24, "#7b4fe0"], [-.72, -.98, .2, "#ffd166"]].forEach(([x, z, s, c], i) => { mesh(box(s, s * .8, s), c, x, s * .4, z, scene).rotation.y = i * .4; const r = mesh(box(s * 1.02, s * .82, s * .16), "#fff6e6", x, s * .4, z, scene); r.rotation.y = i * .4; });
  // poêle allumé à droite
  const po = o.groupe(1.5, 0, -1.35); po.rotation.y = -.35; mesh(box(.62, .78, .5), "#2a2438", 0, .52, 0, po); mesh(o.cyl(.07, .07, 2.4, 8), "#2a2438", 0, 2.1, -.05, po); const vi = new THREE.Mesh(new THREE.PlaneGeometry(.42, .34), o.lum("#ff8a3c")); vi.position.set(0, .56, .255); po.add(vi); for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(.05, .2, 5), o.lum(i % 2 ? "#ffd27a" : "#ffb04a")); f.position.set(-.13 + i * .085, .5, .262); po.add(f); f.userData = i; }
  const flammes = po.children.filter(c => c.geometry?.type === "ConeGeometry"), feu = o.lampe("#ff8a3c", 3.4, 3.2, [1.15, .75, -.7], { ombre: true });

  // table : ordinateur, chocolat chaud, maison en pain d'épices
  const ty = .76; mesh(box(1.9, .06, .62), "#8a5c3a", -.12, ty - .03, -.42, scene); mesh(box(.5, .008, .64), "#e2473b", .3, ty + .002, -.42, scene); for (const x of [-.95, .72]) for (const z of [-.66, -.18]) mesh(box(.07, ty - .05, .07), "#6e4730", x, (ty - .05) / 2, z, scene);
  o.ordi(-.28, ty, -.4, { ry: Math.PI + .12, ouv: .45, w: .4 });
  o.tasse(.1, ty, -.24, "#e2473b", { liquide: "#5a3322" }); for (const [a, b] of [[-.012, .01], [.014, -.008]]) mesh(box(.018, .014, .018), "#ffffff", .1 + a, ty + .09, -.24 + b, scene); const fume = o.vapeur(.1, ty + .1, -.24);
  const ma = o.groupe(.42, ty, -.36); ma.rotation.y = -.4; mesh(box(.2, .13, .15), "#c57d31", 0, .065, 0, ma); for (const s of [-1, 1]) { const t = mesh(box(.15, .016, .18), "#fff6e6", s * .052, .165, 0, ma); t.rotation.z = -s * .72; } mesh(box(.045, .07, .01), "#fff6e6", 0, .035, .076, ma);

  // Léo : bonnet de Noël
  const leo = [-.15, 0, -1.06]; o.jambes("assis", leo, { avance: .4 }); mesh(box(.5, .46, .46), "#8a5c3a", leo[0], .25, leo[2], scene); mesh(box(.5, .5, .06), "#8a5c3a", leo[0], .86, leo[2] - .28, scene);
  head.children.filter(m => m.material === hairM && m.geometry.type === "IcosahedronGeometry").forEach(m => { m.visible = m.position.y < .11; });
  const rouge = mat("#e2473b"), cal = mesh(new THREE.ConeGeometry(.232, .3, 10), rouge, 0, .245, -.01, head); const b1 = mesh(new THREE.ConeGeometry(.13, .28, 8), rouge, .1, .36, -.02, head); b1.rotation.z = -1.0; const bl = mesh(new THREE.TorusGeometry(.222, .042, 6, 14), "#fffaf2", 0, .105, -.008, head); bl.rotation.x = Math.PI / 2; const pp = mesh(o.ico(.06, 1), "#fffaf2", .235, .31, -.02, head);

  return {
    leo, nuit: true,
    update(t) {
      neige(t); fume(t); pp.position.y = .31 + Math.sin(t * 2.2) * .008;
      mats.forEach((m, i) => m.color.set(coul[i]).multiplyScalar(.55 + .5 * Math.max(0, Math.sin(t * 2.4 + i * 1.57)))); et.rotation.y = t * .6; ls.intensity = 1.5 + .25 * Math.sin(t * 2.4);
      feu.intensity = 3.4 + .5 * Math.sin(t * 9) + .3 * Math.sin(t * 14); flammes.forEach((f, i) => f.scale.y = 1 + .35 * Math.sin(t * (8 + i) + i * 2));
    },
    surf: { x0: -1, x1: .8, z0: -.73, z1: -.11, y: ty + .004 },
    spots: { home: [.48, 1.48, -.68], near: [.27, 1.3, -.3] },
    desk: { hA: [.26, .81, .46], hB: [-.26, .81, .46], pA: [1, -.7, -.1], pB: [-1, -.7, -.1], lean: .04 },
    type: { hA: [.0, .82, .5], hB: [-.22, .82, .5], head: [.22, -.06, 0], lean: .08 },
  };
}
