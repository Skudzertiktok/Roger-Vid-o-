// Décor « terrasse » (épisode 17) : nuit d'été, guirlandes. Léo, casque de pompier, arrose son ordinateur au tuyau.
// États : "" il arrose · "stop" il a compris, l'ordinateur fume · "fini" le site est revenu, l'ordinateur dégouline.
import outils from "./_outils.js";

export default function terrasse(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, rnd, lerp, clamp, placeSeg, head, arms } = k;
  const o = outils(k), lx = -.15, by = .93;
  scene.background = new THREE.Color("#1a1f4a");
  scene.fog = new THREE.Fog("#2a2a5e", 8, 24);
  renderer.toneMappingExposure = 1.2;
  scene.add(new THREE.HemisphereLight("#8f9dff", "#4a3350", 1.05));
  o.soleil("#ffd9a8", 1.5, [-1.6, 3.0, 3.2], [-.1, .9, -1.0], { champ: 2.6 });
  const contre = new THREE.DirectionalLight("#7f9bff", 1.5); contre.position.set(2.4, 2.8, -4.5); scene.add(contre);
  o.ciel([[0, "#141a4e"], [.45, "#2b2f7a"], [.62, "#5a4a9a"], [.8, "#a8688f"], [1, "#c9807a"]]);
  o.disque("#fff6dc", .5, 1.15, 5.1); o.disque("#ffe9b5", .95, 1.15, 5.1, -13.7, { transparent: true, opacity: .25 });
  for (let i = 0; i < 70; i++) o.disque("#ffffff", .012 + rnd() * .02, -5 + rnd() * 10, 3.6 + rnd() * 5.5, -13.5, { transparent: true, opacity: .5 + rnd() * .5 });

  // jardin dans la nuit : haie, arbres, maison du voisin, lune
  const sol = (w, d, c, x, y, z) => { const p = mesh(new THREE.PlaneGeometry(w, d), c, x, y, z, scene); p.rotation.x = -Math.PI / 2; return p; };
  sol(24, 20, "#2c4a4a", 0, -.06, -8);
  for (let i = 0; i < 17; i++) { const h = mesh(o.ico(.5, 1), i % 2 ? "#2c5a56" : "#35685f", -3.8 + i * .48, .5, -5.2, scene); h.scale.set(1, 1.25, .8); }
  for (const [x, z, s] of [[-2.5, -5.9, 1.2], [2.9, -6.2, 1.35], [.2, -7, 1.0]]) { mesh(o.cyl(.1, .14, 1.4, 6), "#4a3550", x, .7, z, scene); for (const [a, b, r] of [[0, 2.0, .8], [.5, 1.7, .55], [-.5, 1.7, .55]]) mesh(o.ico(r * s, 1), "#3a6a68", x + a * s, b, z, scene); }
  mesh(box(2.6, 1.9, 1.4), "#4a4378", 1.5, .95, -7.6, scene); const toit = mesh(new THREE.ConeGeometry(2.0, 1.0, 4), "#6a3f6e", 1.5, 2.36, -7.6, scene); toit.rotation.y = Math.PI / 4;
  for (const x of [.9, 1.5, 2.1]) { const f = new THREE.Mesh(box(.34, .42, .03), o.lum("#ffd98a")); f.position.set(x, 1.15, -6.88); scene.add(f); }

  // la terrasse : lames de bois, garde-corps, poteaux, guirlandes
  for (let i = 0; i < 20; i++) mesh(box(.25, .05, 6), i % 2 ? "#8a6248" : "#946a4e", -2.5 + i * .26, -.025, .0, scene).castShadow = false;
  for (let i = 0; i < 19; i++) mesh(box(.04, .78, .04), "#f1e6da", -2.34 + i * .26, .42, -2.6, scene); mesh(box(5.2, .06, .09), "#fffaf0", 0, .83, -2.6, scene); mesh(box(5.2, .05, .06), "#f1e6da", 0, .1, -2.6, scene);
  for (const x of [-1.5, 1.55]) mesh(box(.1, 2.75, .1), "#f1e6da", x, 1.37, -2.55, scene);
  const bulbes = [], amp = ["#ffd98a", "#ffb35c", "#fff0c2"];
  const cable = (a, b, creux, n) => { let av = null; for (let i = 0; i <= n; i++) { const u = i / n, p = V(lerp(a.x, b.x, u), lerp(a.y, b.y, u) - Math.sin(Math.PI * u) * creux, lerp(a.z, b.z, u)); if (av) placeSeg(mesh(o.cyl(.006, .006, 1, 4), "#241d38", 0, 0, 0, scene), av, p); if (i && i < n) { const m = new THREE.Mesh(o.ico(.036, 1), o.lum(amp[i % 3])); m.position.set(p.x, p.y - .045, p.z); scene.add(m); bulbes.push(m); } av = p; } };
  cable(V(-1.5, 2.7, -2.55), V(1.55, 2.7, -2.55), .5, 11); cable(V(-1.5, 2.7, -2.55), V(-1.9, 2.9, .6), .4, 7); cable(V(1.55, 2.7, -2.55), V(2.0, 2.9, .6), .4, 7);
  o.lampe("#ffb765", 1.5, 3.4, [-.95, 2.2, -2.0]); o.lampe("#ffb765", 1.1, 3, [1.2, 2.1, -1.9]);
  o.plante(-1.12, 0, -2.1, 1.15, { pot: "#f2843f", haut: .6 }); o.plante(1.36, 0, -2.2, 1.0, { pot: "#7b4fe0", haut: .45 });

  // barbecue éteint à la va-vite : voilà d'où vient la fumée
  const bbq = o.groupe(.82, 0, -1.85); for (const a of [.4, 2.5, 4.6]) { const p = mesh(o.cyl(.012, .012, .72, 5), "#2a2438", Math.cos(a) * .16, .34, Math.sin(a) * .16, bbq); p.rotation.set(Math.sin(a) * .22, 0, -Math.cos(a) * .22); }
  const cuve = mesh(new THREE.SphereGeometry(.26, 14, 8, 0, 6.3, Math.PI / 2, Math.PI / 2), mat("#c9382f", { side: THREE.DoubleSide, roughness: .5 }), 0, .86, 0, bbq); cuve.scale.y = .8; const br = new THREE.Mesh(o.cyl(.23, .23, .02, 14), o.lum("#ff6a2e")); br.position.y = .82; bbq.add(br);
  for (let i = 0; i < 6; i++) mesh(box(.5 - Math.abs(i - 2.5) * .05, .008, .008), "#d9d6e4", 0, .87, -.17 + i * .068, bbq); o.lampe("#ff7a3c", .9, 1.6, [.82, 1.05, -1.75]);
  const fumB = o.vapeur(.82, .9, -1.85, { n: 7, h: 1.1, r: .05, opacity: .3 });

  // la table, l'ordinateur sous l'eau, la flaque
  mesh(box(1.5, .05, .62), "#fffaf0", -.14, by - .025, -.4, scene); for (const x of [-.8, .52]) for (const z of [-.64, -.16]) mesh(box(.05, by, .05), "#e7d9cb", x, by / 2, z, scene);
  const pc = o.ordi(-.26, by, -.42, { ry: Math.PI + .12, ouv: .36, w: .4 });
  const eauM = new THREE.MeshStandardMaterial({ color: "#9fdcff", transparent: true, opacity: .55, roughness: .05, metalness: .1 });
  const flaque = new THREE.Mesh(new THREE.CircleGeometry(.36, 20), eauM); flaque.rotation.x = -Math.PI / 2; flaque.position.set(-.26, by + .003, -.34); flaque.scale.set(1.25, .62, 1); scene.add(flaque);
  const flaque2 = flaque.clone(); flaque2.position.set(-.3, .006, .05); flaque2.scale.set(2, 1, 1); scene.add(flaque2);
  const ver = o.groupe(.4, by, -.3); mesh(o.cyl(.04, .032, .13, 10), mat("#ff9f6b", { transparent: true, opacity: .85 }), 0, .065, 0, ver); const pai = mesh(o.cyl(.005, .005, .19, 5), "#fffaf0", .012, .12, 0, ver); pai.rotation.z = -.25;

  // le casque de pompier
  const cas = o.groupe(0, .15, -.005, head), rouge = mat("#e2382e", { roughness: .4 }), jaune = mat("#ffd23f", { roughness: .4 }); cas.rotation.x = -.06;
  const dome = mesh(new THREE.SphereGeometry(.252, 12, 7, 0, 6.2832, 0, Math.PI / 2), rouge, 0, 0, 0, cas); dome.scale.set(1.0, .95, 1.1);
  const bo = mesh(o.cyl(.275, .3, .026, 18), rouge, 0, .0, -.02, cas); bo.scale.set(1, 1, 1.18);
  const crete = mesh(new THREE.TorusGeometry(.23, .028, 5, 14, Math.PI), jaune, 0, .02, -.005, cas); crete.rotation.y = Math.PI / 2; crete.scale.set(1.12, 1.02, 1);
  const badge = mesh(o.cyl(.075, .075, .02, 6), jaune, 0, .1, .262, cas); badge.rotation.x = Math.PI / 2 - .28;
  const fl = new THREE.Mesh(new THREE.ConeGeometry(.03, .062, 5), o.lum("#e2382e")); fl.position.set(0, .1, .277); fl.rotation.x = -.28; cas.add(fl);

  // le tuyau : la lance dans sa main, puis trois segments jusqu'au sol
  const lance = o.groupe(0, .02, .04, arms[0].hand); const l1 = mesh(o.cyl(.02, .028, .17, 8), jaune, 0, .02, .05, lance); l1.rotation.x = Math.PI / 2 + .25; const l2 = mesh(o.cyl(.03, .02, .05, 8), "#2a2438", 0, .043, .145, lance); l2.rotation.x = Math.PI / 2 + .25;
  const vert = mat("#3fae6a", { roughness: .5 }), tuy = Array.from({ length: 7 }, () => mesh(o.cyl(.021, .021, 1, 7), vert, 0, 0, 0, scene));
  for (let i = 0; i < 3; i++) { const b = mesh(new THREE.TorusGeometry(.2 + i * .03, .022, 6, 20), vert, -.92, .03 + i * .03, -.75, scene); b.rotation.x = Math.PI / 2; }

  // l'eau : le jet (un arc continu) et les éclaboussures
  const jetM = new THREE.MeshStandardMaterial({ color: "#c4ecff", emissive: "#6fc3f5", emissiveIntensity: .4, transparent: true, opacity: .62, roughness: .08, depthWrite: false }), arc = Array.from({ length: 12 }, (_, i) => { const m = new THREE.Mesh(o.cyl(.017 + i * .0012, .016 + i * .0012, 1, 8), jetM); scene.add(m); return m; });
  const N = 150, jet = new THREE.InstancedMesh(o.ico(.0095, 1), new THREE.MeshStandardMaterial({ color: "#bfe9ff", emissive: "#5fb8f2", emissiveIntensity: .35, transparent: true, opacity: .88, roughness: .1 }), N); jet.frustumCulled = false; scene.add(jet);
  const g = Array.from({ length: N }, () => [rnd(), rnd(), rnd(), rnd()]), M = new THREE.Matrix4(), H = V(0, 0, 0), BUT = V(-.27, by + .05, -.4);
  const fumP = o.vapeur(-.26, by + .03, -.42, { n: 6, h: .4, r: .026, opacity: .24 });
  const eti = Array.from({ length: 7 }, () => { const m = new THREE.Mesh(o.ico(.009, 0), o.lum("#ffe27a")); scene.add(m); return m; });

  const leo = [lx, .36, -1.1]; o.jambes("debout", leo);
  return {
    leo, nuit: true,
    update(t, { etat }) {
      const n = etat.nom, a = t - etat.t, arrose = n === "", coupe = n === "stop" ? clamp(1 - a / .45) : n === "" ? 1 : 0;
      bulbes.forEach((b, i) => b.scale.setScalar(1 + .14 * Math.sin(t * 2.3 + i * 1.7)));
      fumB(t); fumP(n === "stop" ? t : -50); br.material.color.setScalar(1).set(Math.sin(t * 5) > 0 ? "#ff6a2e" : "#ff8a3e");
      arms[0].hand.getWorldPosition(H); lance.visible = n !== "fini"; tuy.forEach(s => { s.visible = lance.visible; });
      const bas = V(-.92, .12, -.75), mil = V(.62, .62, -.72), ch = [H.clone(), V(H.x + .13, H.y - .16, H.z - .06), V(.5, .86, -.78), mil, V(.46, .2, -.86), V(0, .03, -.8), V(-.5, .03, -.72), bas];
      tuy.forEach((s, i) => placeSeg(s, ch[i], ch[i + 1]));
      const dep = V(H.x - .02, H.y + .055, H.z + .19), l = .5;
      const pa = u => V(lerp(dep.x, BUT.x, u) + Math.sin(t * 19 - u * 9) * .004 * u, lerp(dep.y, BUT.y, u) + Math.sin(Math.PI * u) * .12 + Math.sin(t * 23 - u * 12) * .004 * u, lerp(dep.z, BUT.z, u));
      arc.forEach((m, i) => { m.visible = arrose; if (arrose) placeSeg(m, pa(i / 12), pa((i + 1.15) / 12)); });
      g.forEach(([p, q, r, s], i) => {
        if (i < 72) {                                                            // le jet, en arc
          const u = (p + t * 2.1) % 1, e = u > coupe && !arrose ? 0 : 1, w = .011 + u * .02;
          M.makeScale(e * (1 + q * .7), e * (1 + q * .7), e * (1 + q * .7)); M.setPosition(lerp(dep.x, BUT.x, u) + (q - .5) * w, lerp(dep.y, BUT.y, u) + Math.sin(Math.PI * u) * .12 + (r - .5) * w, lerp(dep.z, BUT.z, u) + (s - .5) * w);
        } else {                                                                 // les éclaboussures
          const u = (p + t * 1.7) % 1, an = q * 6.28, f = arrose ? .8 + r * .9 : 0; M.makeScale(f, f, f);
          M.setPosition(BUT.x + Math.cos(an) * u * (.16 + r * .2), BUT.y + (1.5 + s) * u * (1 - u) * .34 - u * .06, BUT.z + Math.sin(an) * u * (.1 + r * .14));
        }
        jet.setMatrixAt(i, M);
      });
      if (n === "fini") g.forEach(([p, q, r], i) => { if (i < 34) { const u = (p + t * .9) % 1; M.makeScale(.6, 1.5, .6); M.setPosition(-.46 + q * .4, by - .03 - u * u * .85, -.09 + r * .02); } else M.makeScale(0, 0, 0); jet.setMatrixAt(i, M); });   // ça goutte du bord de la table
      jet.instanceMatrix.needsUpdate = true;
      eti.forEach((m, i) => { const u = (t * 1.9 + i * .37) % 1, on = n === "stop" && Math.sin(t * 9 + i * 2) > -.2; m.visible = on; m.position.set(-.26 + Math.cos(i * 2.4) * u * .2, by + .06 + u * (1 - u) * .5, -.4 + Math.sin(i * 2.4) * u * .12); });
      pc.g.rotation.z = arrose ? Math.sin(t * 27) * .006 : 0;
    },
    surf: { x0: -.82, x1: .56, z0: -.7, z1: -.12, y: by + .006 },
    spots: { home: [.56, 1.86, -.7], near: [.34, 1.66, -.32] },
    shots: {
      // ouverture : le casque, le jet d'eau et l'ordinateur, sous le titre
      leo_hook: (C, H2) => ({ p0: V(H2.x + .28, H2.y + .34, H2.z + 2.95), p1: V(H2.x + .22, H2.y + .26, H2.z + 2.55), c0: V(H2.x + .02, H2.y + .04, H2.z), c1: V(H2.x + .02, H2.y - .06, H2.z) }),
      // plans rapprochés : un peu d'air au-dessus du casque, pour les sous-titres
      leo: (C, H2) => ({ p0: V(H2.x + .3, H2.y + .1, H2.z + 2.15), p1: V(H2.x + .25, H2.y + .08, H2.z + 1.95), c0: V(H2.x + .02, H2.y + .04, H2.z), c1: V(H2.x + .02, H2.y + .04, H2.z) }),
      leo_close: (C, H2) => ({ p0: V(H2.x - .22, H2.y + .08, H2.z + 1.7), p1: V(H2.x - .18, H2.y + .07, H2.z + 1.52), c0: V(H2.x, H2.y + .05, H2.z), c1: V(H2.x, H2.y + .05, H2.z) }),
      // l'ordinateur noyé, de près
      noye: () => ({ p0: V(.12, 1.42, .95), p1: V(.04, 1.36, .72), c0: V(-.24, 1.0, -.42), c1: V(-.25, 1.0, -.42) }),
      // le même, vu d'en haut pendant qu'il l'arrose : le clavier, le jet et la flaque
      dessus: () => ({ p0: V(.1, 2.5, .5), p1: V(.04, 2.3, .32), c0: V(-.22, 1.0, -.5), c1: V(-.24, 1.0, -.5) }),
    },
    desk: { hA: [.28, .7, .42], hB: [-.28, .7, .42], pA: [1, -.5, -.3], pB: [-1, -.5, -.3] },
    type: { hA: [.02, .71, .48], hB: [-.2, .71, .48], pA: [1, -.8, 0], pB: [-1, -.8, 0], head: [.22, -.06, 0], lean: .12 },
    poses: {
      // ouverture : la lance à la main, il vise l'ordinateur
      arrose: { hA: [.26, 1.1, .34], pA: [1, -1, -.1], hB: [.0, .98, .36], pB: [-1, -1, .1], head: [.16, -.04, .03], lookC: 0, brow: .34, browY: .012, yeux: .2, o: .55, shake: .35 },
      // il s'arrête net
      fige: { hA: [.3, .92, .32], pA: [1, -1, -.1], hB: [-.3, .72, .4], pB: [-1, -.5, -.3], head: [.1, -.05, 0], lookC: .1, brow: .3, browY: .03, yeux: .6, o: .4 },
      secoue: { hA: [.26, .98, .4], pA: [1, -1, .1], hB: [-.22, .98, .4], pB: [-1, -1, .1], head: [.14, 0, .04], lookC: .1, brow: .32, browY: .02, o: .3 },
    },
  };
}
