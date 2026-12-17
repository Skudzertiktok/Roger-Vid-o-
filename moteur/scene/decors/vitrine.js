// Décor « vitrine » (épisode 26, humour) : la rue commerçante, fin d'après-midi d'hiver. Léo devant son magasin de vélos,
// dont l'enseigne lumineuse dit seulement « ACCUEIL ». À côté, « VÉLOS MARTIN » a une file de clients.
// États : "" l'enseigne dit ACCUEIL, la file attend chez le voisin · "nom" : l'enseigne clignote puis affiche
// « RÉPARATION VÉLO · LYON / Léo Cycles » · "clients" : même enseigne, la file traverse et entre chez Léo.
import outils from "./_outils.js";

export default function vitrine(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, lerp, clamp, easeOut, easeInOut, backOut } = k;
  const o = outils(k), lx = -.02, Z = -2.05;
  scene.background = new THREE.Color("#f4c9a4");
  scene.fog = new THREE.Fog("#f0c6a8", 9, 30);
  renderer.toneMappingExposure = 1.1;
  scene.add(new THREE.HemisphereLight("#fff1e6", "#8a6a7a", 1.3));
  o.soleil("#ffd9a8", 2.2, [-2.4, 3.4, 2.8], [-.1, 1, -1.3], { champ: 3.2 });
  const face = new THREE.DirectionalLight("#fff0e6", .75); face.position.set(1.6, 1.9, 4); scene.add(face);
  o.ciel([[0, "#6c8fd6"], [.45, "#b8b6e6"], [.7, "#ffd2a8"], [1, "#ffb48a"]]);

  // trottoir pavé et rue
  const sol = (w, d, c, x, y, z) => { const p = mesh(new THREE.PlaneGeometry(w, d), c, x, y, z, scene); p.rotation.x = -Math.PI / 2; return p; };
  sol(16, 6, "#d6cdd8", 0, 0, 1); sol(20, 20, "#7d7590", 0, -.02, 12);
  for (let i = 0; i < 16; i++) sol(.016, 6, "#bdb2c4", -5 + i * .66, .003, 1).castShadow = false;
  for (let i = 0; i < 8; i++) sol(16, .016, "#bdb2c4", 0, .003, -1.9 + i * .7).castShadow = false;

  // façades : la sienne (violette) à gauche, celle du voisin (verte) à droite
  const facade = (x0, x1, coul, bord) => {
    mesh(box(x1 - x0, 3.6, .2), coul, (x0 + x1) / 2, 1.8, Z - .1, scene);
    mesh(box(x1 - x0 + .04, .14, .3), bord, (x0 + x1) / 2, 3.6, Z - .05, scene);
    mesh(box(x1 - x0, .22, .24), bord, (x0 + x1) / 2, .11, Z - .05, scene);
  };
  facade(-2.6, 1.05, "#6a4fb0", "#4a3486"); facade(1.05, 4.2, "#2f8a6a", "#20664e");
  // sa vitrine : grande vitre, deux vélos, une porte
  const verre = mat("#bfe1f2", { roughness: .15, metalness: .1, transparent: true, opacity: .55 });
  mesh(box(2.0, 1.55, .04), "#2a2438", -1.3, 1.08, Z + .02, scene);
  const vitre = new THREE.Mesh(box(1.9, 1.45, .02), verre); vitre.position.set(-1.3, 1.08, Z + .05); scene.add(vitre);
  const lumIn = o.lum("#ffe7b5"); mesh(box(1.9, 1.45, .02), lumIn, -1.3, 1.08, Z - .01, scene);
  const velo = (x, c) => { const g = o.groupe(x, .5, Z + .0); for (const dx of [-.22, .22]) { const r = mesh(new THREE.TorusGeometry(.17, .018, 6, 22), "#1b1320", dx, 0, 0, g); r.castShadow = false; } const c1 = mesh(box(.46, .03, .03), c, 0, .14, 0, g); c1.rotation.z = .05; const c2 = mesh(box(.03, .3, .03), c, -.05, .05, 0, g); c2.rotation.z = .5; mesh(box(.12, .03, .05), "#1b1320", -.12, .3, 0, g); mesh(box(.03, .2, .03), "#1b1320", .2, .22, 0, g); return g; };
  velo(-1.75, "#f2843f"); velo(-.9, "#3fa4e6");
  mesh(box(.86, 2.05, .06), "#2a2438", .45, 1.03, Z + .02, scene);
  const porte = o.groupe(.06, 0, Z + .06); mesh(box(.76, 1.96, .04), "#c7a8ff", .38, .98, 0, porte); const pv = new THREE.Mesh(box(.5, 1.0, .02), verre); pv.position.set(.38, 1.25, .03); porte.add(pv); mesh(box(.05, .2, .05), "#f2c14e", .68, .95, .04, porte);

  // l'enseigne : un caisson lumineux au-dessus de la vitrine, deux faces qu'on échange
  const ens = o.groupe(-.3, 3.0, Z + .14);
  mesh(box(2.6, .7, .14), "#1b1320", 0, 0, 0, ens);
  const pan = (draw) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.48, .58), new THREE.MeshBasicMaterial({ map: o.toile(1144, 264, draw) })); m.position.z = .075; ens.add(m); return m; };
  const accueil = pan((g, w, h) => { g.fillStyle = "#fffaf0"; g.fillRect(0, 0, w, h); g.fillStyle = "#1b1320"; g.textAlign = "center"; g.font = "900 190px 'Segoe UI Black', sans-serif"; g.fillText("ACCUEIL", w / 2, 200); });
  const nom = pan((g, w, h) => { g.fillStyle = "#fff4dc"; g.fillRect(0, 0, w, h); g.fillStyle = "#f2843f"; g.fillRect(0, 0, w, 18); g.fillRect(0, h - 18, w, 18); g.fillStyle = "#1b1320"; g.textAlign = "center"; g.font = "900 118px 'Segoe UI Black', sans-serif"; g.fillText("RÉPARATION VÉLO · LYON", w / 2, 130, w - 60); g.fillStyle = "#6a41c9"; g.font = "800 84px 'Segoe UI', sans-serif"; g.fillText("Léo Cycles", w / 2, 228); });
  const neon = o.lampe("#fff0c8", 0, 3.2, [-.3, 2.9, Z + .9]);

  // le voisin : enseigne claire, vitrine, et la file de clients sur le trottoir
  const ensV = new THREE.Mesh(new THREE.PlaneGeometry(2.6, .6), new THREE.MeshBasicMaterial({ map: o.toile(1040, 240, (g, w, h) => { g.fillStyle = "#fffaf0"; g.fillRect(0, 0, w, h); g.fillStyle = "#20664e"; g.textAlign = "center"; g.font = "900 120px 'Segoe UI Black', sans-serif"; g.fillText("VÉLOS MARTIN", w / 2, 128); g.font = "800 66px 'Segoe UI', sans-serif"; g.fillText("Réparation en 1 h", w / 2, 210); }) }));
  ensV.position.set(2.75, 3.0, Z + .06); scene.add(ensV);
  mesh(box(1.6, 1.5, .04), "#1b1320", 2.4, 1.05, Z + .02, scene); mesh(box(1.5, 1.4, .02), lumIn, 2.4, 1.05, Z + .03, scene);
  const coul = [["#e2654a", "#f7c9a6"], ["#ffd166", "#c98a5a"], ["#3fa4e6", "#f2d1b3"], ["#ff8fab", "#8a5a3a"], ["#5ce1b9", "#f7c9a6"]];
  const gens = coul.map(([c, peau], i) => {
    const g = o.groupe(0, 0, 0); mesh(o.cyl(.13, .16, .7, 10), c, 0, .45, 0, g); mesh(o.ico(.12, 1), peau, 0, .92, 0, g);
    mesh(box(.2, .1, .1), "#2f3560", 0, .06, .02, g);
    for (const s of [-1, 1]) mesh(o.ico(.025, 0), "#1b1320", s * .04, .94, .11, g);
    return { g, x0: 1.75 + i * .42, z0: -1.55 + (i % 2) * .08, i };
  });

  const leo = [lx, .33, -1.08]; o.jambes("debout", leo);
  return {
    leo,
    update(t, { etat }) {
      const nm = etat.nom, a = t - etat.t, change = nm === "nom" || nm === "clients";
      const cl = nm === "nom" ? (a < .9 ? (Math.sin(a * 40) > 0 ? 1 : 0) : 1) : 1;
      accueil.visible = !change || (nm === "nom" && a < .9 && cl === 0);
      nom.visible = change && !accueil.visible;
      neon.intensity = change ? 1.1 * cl : 0;
      for (const p of gens) {
        let x = p.x0, z = p.z0, ry = -Math.PI / 2 * .3;
        if (nm === "clients") { const u = easeInOut(clamp((a - .2 - p.i * .18) / 1.6)); x = lerp(p.x0, .35 - p.i * .08, u); z = lerp(p.z0, Z + .35 + (u > .9 ? -(u - .9) * 3 : 0), u); ry = lerp(ry, Math.PI * .9, u); }
        p.g.position.set(x, Math.abs(Math.sin(t * (nm === "clients" ? 9 : 1.5) + p.i)) * (nm === "clients" ? .04 : .01), z); p.g.rotation.y = ry;
        p.g.visible = !(nm === "clients" && a > 2.6 + p.i * .18);
      }
      porte.rotation.y = nm === "clients" && a > .6 && a < 3.4 ? -1.0 * easeOut(clamp((a - .6) / .4)) : 0;
    },
    spots: { home: [.69, 1.84, -.68], near: [.45, 1.66, -.3] },
    desk: { hA: [.34, .6, .1], hB: [-.34, .6, .1], pA: [1, -.1, -.6], pB: [-1, -.1, -.6] },
    type: { hA: [.1, .9, .36], hB: [-.1, .9, .36], pA: [1, -.8, 0], pB: [-1, -.8, 0], head: [.2, 0, 0] },
    shots: {
      // la façade en large, l'enseigne lisible en haut, Léo devant
      vitrine: (C, h) => ({ p0: V(h.x + .05, h.y + .1, h.z + 6.2), p1: V(h.x + .05, h.y + .12, h.z + 5.8), c0: V(h.x + .05, h.y + .3, h.z - .8), c1: V(h.x + .05, h.y + .32, h.z - .8) }),
    },
    poses: {
      montre: { hB: [-.48, 1.55, .06], pB: [-1, -.6, -.3], hA: [.34, .6, .1], pA: [1, -.1, -.6], head: [-.2, -.2, -.03], lookC: .1, brow: .4, browY: .026, yeux: .5, o: .8 },
      fier: { hB: [-.46, 1.5, .1], pB: [-1, -.5, -.2], hA: [.46, 1.5, .1], pA: [1, -.5, -.2], head: [-.06, 0, .0], lookC: .1, brow: -.14, browY: .018, smile: 1, sway: .4 },
      gene: { hA: [.18, 1.62, -.08], pA: [1, -.6, -.4], hB: [-.34, .6, .1], pB: [-1, -.1, -.6], head: [.08, .12, .1], lookC: .2, brow: .25, browY: .02, smile: .5 },
    },
  };
}
