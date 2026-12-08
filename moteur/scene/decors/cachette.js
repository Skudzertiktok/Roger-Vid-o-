// Décor « cachette » (épisode 18) : sous l'escalier, dans le noir. Léo sous une couverture, éclairé en rouge par l'alerte de son site.
// Derrière lui, deux yeux brillent. États : "" alerte rouge · "ok" le site est rassurant, lumière douce · "lumiere" on allume : c'est l'aspirateur.
import outils from "./_outils.js";

export default function cachette(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, rnd, clamp, placeSeg, leo: corps, head } = k;
  const o = outils(k);
  scene.background = new THREE.Color("#08060f");
  scene.fog = new THREE.Fog("#0c0916", 5, 14);
  renderer.toneMappingExposure = 1.22;
  const hemi = new THREE.HemisphereLight("#6a64a8", "#1c1528", .7); scene.add(hemi);
  const face = new THREE.DirectionalLight("#b4bcff", .45); face.position.set(1.4, 2, 3.5); scene.add(face);

  // réduit : murs sombres, dessous des marches qui descend vers la gauche
  o.piece({ mur: "#4a3f68", murG: "#413760", sol: "#3b2d2e", gauche: -1.7, haut: 3.2, z: -1.75 });
  for (let i = 0; i < 9; i++) { mesh(box(.36, .07, 2.6), "#7a5c52", -1.6 + i * .33, 1.86 + i * .24, -.5, scene); mesh(box(.05, .26, 2.6), "#6a4e46", -1.43 + i * .33, 2.0 + i * .24, -.5, scene); }
  // manteaux, balai, étagère de bocaux et de rouleaux
  mesh(box(.9, .05, .06), "#6b4a35", -1.15, 1.72, -1.66, scene);
  for (const [x, c, h] of [[-1.45, "#c96d52", .85], [-1.2, "#2b8a8f", .95]]) { mesh(box(.24, h, .14), c, x, 1.66 - h / 2, -1.58, scene); mesh(o.ico(.06, 0), c, x, 1.68, -1.58, scene); }
  const ba = mesh(o.cyl(.014, .014, 1.6, 6), "#c9a06a", .45, .95, -1.62, scene); ba.rotation.z = .1; mesh(box(.3, .16, .08), "#f2c14e", .37, .16, -1.6, scene);
  for (const y of [.95, 1.5]) mesh(box(.75, .035, .28), "#6b4a35", 1.15, y, -1.58, scene);
  for (let i = 0; i < 5; i++) mesh(o.cyl(.055, .055, .12, 10), i % 2 ? "#f7f2e9" : "#e9e2f5", .86 + i * .135, 1.03, -1.56, scene); for (let i = 0; i < 4; i++) mesh(o.cyl(.06, .06, .17, 8), ["#e2654a", "#ffd166", "#5ce1b9", "#c7a8ff"][i], .88 + i * .17, 1.605, -1.56, scene);

  // l'aspirateur, posé sur des cartons derrière Léo : dans le noir, on ne voit que ses deux voyants
  o.carton(-.82, 0, -1.4, .62, .5, .44, .08); o.carton(-.8, .5, -1.42, .52, .4, .4, -.1);
  const asp = o.groupe(-.74, .9, -1.4); asp.rotation.y = .34; asp.scale.setScalar(1.12); const rg = mat("#e2473b", { roughness: .4 }), nr = mat("#1b1826", { roughness: .5 });
  const cor = mesh(o.cyl(.165, .185, .22, 16), rg, 0, .15, 0, asp); cor.scale.z = .95; const cha = mesh(new THREE.SphereGeometry(.168, 14, 6, 0, 6.2832, 0, Math.PI / 2), nr, 0, .26, 0, asp); cha.scale.set(1, .62, .95); mesh(o.cyl(.19, .2, .06, 16), nr, 0, .04, 0, asp).scale.z = .95;
  const poig = mesh(new THREE.TorusGeometry(.07, .014, 6, 12, Math.PI), "#8b86a0", 0, .355, 0, asp);
  const yeuxB = [], yeux = [-1, 1].map(s => { const f = mesh(o.cyl(.044, .044, .02, 16), "#fffaf0", s * .064, .19, .168, asp); f.rotation.x = Math.PI / 2; const p = new THREE.Mesh(o.cyl(.034, .034, .026, 16), o.lum("#ffe27a")); p.rotation.x = Math.PI / 2; p.position.set(s * .064, .19, .17); asp.add(p); yeuxB.push(f); return p; });
  const nez = mesh(o.cyl(.034, .04, .05, 12), nr, 0, .115, .18, asp); nez.rotation.x = Math.PI / 2;
  const tu = [V(0, .115, .2), V(.05, .06, .34), V(.22, .0, .36), V(.34, -.16, .28), V(.36, -.42, .24)]; const tuyau = []; for (let i = 0; i < 4; i++) { const s = mesh(o.cyl(.024, .024, 1, 8), "#5a5470", 0, 0, 0, asp); placeSeg(s, tu[i], tu[i + 1]); tuyau.push(s); }

  // porte entrouverte à droite : un fil de lumière ; ampoule au plafond, éteinte
  const jour = new THREE.Mesh(box(.03, 2.3, .02), o.lum("#ffdf9e")); jour.position.set(1.62, 1.15, -1.1); scene.add(jour); o.lampe("#ffcf87", .6, 2.2, [1.5, 1.2, -1.0]);
  const filA = mesh(o.cyl(.005, .005, .6, 4), "#1b1826", -.42, 2.45, -1.2, scene), amp = new THREE.Mesh(o.ico(.06, 1), o.lum("#5a5470")); amp.position.set(-.42, 2.12, -1.2); scene.add(amp); filA.castShadow = false;
  const plaf = o.lampe("#ffe0a8", 0, 4.5, [-.42, 2.02, -.95], { ombre: false, decroit: 1.2 });

  // caisse devant Léo : ordinateur ouvert, sa lumière rouge sur le visage
  const ty = .74; mesh(box(1.4, .5, .56), "#8a6446", -.15, ty - .25, -.42, scene); for (let i = 0; i < 3; i++) mesh(box(1.42, .03, .58), "#6b4a35", -.15, ty - .06 - i * .19, -.42, scene);
  o.ordi(-.2, ty, -.4, { ry: Math.PI + .1, ouv: .5, w: .4 });
  const spot = new THREE.SpotLight("#ff4a3a", 5.2, 4.5, .78, .6, 1.3); spot.position.set(-.12, ty + .22, -.42); spot.target.position.set(-.15, 1.46, -1.1); spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -.002; scene.add(spot, spot.target);
  const halo = o.lampe("#ff3b30", 1.2, 2.4, [-.15, 1.15, -.62]);
  // biscuits et petite veilleuse : il compte rester
  const ass = mesh(o.cyl(.12, .09, .02, 14), "#fffaf0", .3, ty + .012, -.36, scene); ass.castShadow = false; for (let i = 0; i < 4; i++) { const c = mesh(o.cyl(.036, .036, .016, 10), "#d99a55", .27 + (i % 2) * .05, ty + .032 + (i > 1 ? .016 : 0), -.38 + (i > 1 ? .03 : 0), scene); c.rotation.x = i * .04; }

  // la couverture : capuche sur la tête, pans sur les épaules (le pull violet reste visible devant)
  const C1 = mat("#f2c14e", { side: THREE.DoubleSide, roughness: 1 }), C2 = mat("#e2654a", { side: THREE.DoubleSide, roughness: 1 });
  const noirA = new THREE.Color("#07050c"), jourA = [[rg, "#e2473b"], [nr, "#1b1826"]].map(([m, c]) => [m, new THREE.Color(c)]);
  const ouv = 1.5, cap = o.groupe(0, .0, -.02, head);
  for (let i = 0; i < 5; i++) { const b0 = i * .31, g = new THREE.Mesh(new THREE.SphereGeometry(.335, 14, 3, Math.PI / 2 + ouv / 2, 2 * Math.PI - ouv, b0, .315), i % 2 ? C2 : C1); g.scale.set(.98, 1.02, 1.0); g.position.y = .03; g.castShadow = true; cap.add(g); }
  const plis = []; for (let i = 0; i < 5; i++) { const g = new THREE.Mesh(new THREE.CylinderGeometry(.3 + i * .022, .322 + i * .022, .14, 12, 1, true, .78, 2 * Math.PI - 1.56), i % 2 ? C1 : C2); g.position.set(0, 1.19 - i * .136, -.02); g.castShadow = g.receiveShadow = true; corps.add(g); plis.push(g); }

  const pm = o.lum("#ffb0a0", { transparent: true, opacity: .28 }), pous = Array.from({ length: 16 }, () => { const m = new THREE.Mesh(o.ico(.0025 + rnd() * .0025, 0), pm); m.userData = [rnd(), rnd(), rnd(), rnd() * 6]; scene.add(m); return m; });
  const rougeC = new THREE.Color("#ff4a3a"), douxC = new THREE.Color("#ffd6a0"), leo = [-.15, 0, -1.05]; o.jambes("assis", leo, { avance: .36 }); mesh(o.cyl(.2, .17, .46, 12), "#5aa9c9", leo[0], .25, leo[2], scene);
  return {
    leo, nuit: true,
    update(t, { etat }) {
      const n = etat.nom, a = t - etat.t, jourN = n === "lumiere", ok = n === "ok" || jourN, al = jourN ? clamp(a / .12) * (a > .16 && a < .3 ? .35 : 1) : 0;
      spot.color.copy(ok ? douxC : rougeC); halo.color.copy(ok ? douxC : rougeC);
      spot.intensity = jourN ? .3 : ok ? 1.15 : 5.2 * (.86 + .14 * Math.sin(t * 4.2)); halo.intensity = jourN ? 0 : ok ? .35 : 1.2 * (.8 + .2 * Math.sin(t * 4.2));
      hemi.intensity = .7 + al * .75; face.intensity = .45 + al * .45; plaf.intensity = al * 5; amp.material.color.set(al > .5 ? "#fff0c2" : "#5a5470");
      // les deux yeux : ils clignent, et s'éteignent en petits voyants quand la lumière est allumée
      const cl = (t + .4) % 4.6, ferme = !jourN && cl < .16 ? .1 : 1; yeux.forEach(y => { y.scale.set(1, 1, ferme); y.material.color.set(jourN ? "#1b1826" : "#ffe27a"); });
      yeuxB.forEach(f => { f.visible = jourN; }); jourA.forEach(([m, c]) => m.color.copy(jourN ? c : noirA)); [nez, poig, ...tuyau].forEach(m => { m.visible = jourN; });
      pous.forEach(m => { const [x, b, c, d] = m.userData, u = (x + t * .035) % 1; m.position.set(-.4 + b * .6 + Math.sin(t * .5 + d) * .03, ty + .25 + u * 1.2, -.45 - u * .75 + c * .2); });
    },
    surf: { x0: -.85, x1: .55, z0: -.7, z1: -.14, y: ty + .004 },
    spots: { home: [.47, 1.47, -.68], near: [.27, 1.3, -.3] },
    shots: {
      // ouverture : Léo sous sa couverture, les deux yeux derrière lui
      leo_hook: (C, H) => ({ p0: V(H.x + .3, H.y + .1, H.z + 2.5), p1: V(H.x + .26, H.y + .06, H.z + 2.05), c0: V(H.x - .06, H.y + .06, H.z), c1: V(H.x - .07, H.y + .0, H.z) }),
      // ce qu'il y a derrière lui
      derriere: (C, H) => ({ p0: V(H.x + .42, H.y + .12, H.z + 1.75), p1: V(H.x + .36, H.y + .1, H.z + 1.6), c0: V(H.x - .26, H.y - .08, H.z - .1), c1: V(H.x - .3, H.y - .1, H.z - .15) }),
    },
    desk: { hA: [.26, .79, .46], hB: [-.26, .79, .46], pA: [1, -.7, -.1], pB: [-1, -.7, -.1], lean: .04 },
    type: { hA: [-.02, .8, .5], hB: [-.24, .8, .5], head: [.22, -.06, 0], lean: .1 },
    poses: {
      // ouverture : il tient sa couverture sous le menton, les yeux ronds
      cache: { hA: [.1, 1.13, .25], pA: [1, -1.1, .3], hB: [-.1, 1.11, .25], pB: [-1, -1.1, .3], head: [.06, -.03, .02], lookC: .05, brow: .36, browY: .03, yeux: .6, o: .3, shake: .5, lean: .06 },
      // il entend quelque chose : les yeux vers l'arrière, sans bouger
      entend: { hA: [.1, 1.13, .25], pA: [1, -1.1, .3], hB: [-.1, 1.11, .25], pB: [-1, -1.1, .3], head: [.02, -.42, -.05], lookC: 0, brow: .38, browY: .034, yeux: .75, o: .4, shake: .7 },
      souffle: { hA: [-.03, 1.0, .27], pA: [1, -1, .4], head: [-.12, 0, .04], lookC: .25, brow: .12, browY: .012, smile: 1 },
    },
  };
}
