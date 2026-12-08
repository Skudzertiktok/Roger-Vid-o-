// Décor « salle de bain » (épisode 9) : dégât des eaux. Un tuyau a lâché, la baignoire déborde, Léo a sorti les brassards.
// État « semaine » (une semaine plus tard) : la fuite coule toujours, l'eau est montée, les canards se sont multipliés.
import outils from "./_outils.js";

export default function salleDeBain(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, rnd, lerp } = k;
  const o = outils(k);
  scene.background = new THREE.Color("#cfe4ea");
  scene.fog = new THREE.Fog("#d9ebf0", 8, 24);
  renderer.toneMappingExposure = 1.24;
  scene.add(new THREE.HemisphereLight("#f1faff", "#8fb0b4", 1.5));
  o.soleil("#fff0da", 1.6, [2.6, 3.4, 1.4], [-.2, .8, -1.1]);
  const face = new THREE.DirectionalLight("#ffe9d6", 1.55); face.position.set(-1.4, 1.8, 4); scene.add(face);

  // murs carrelés, fenêtre en verre dépoli
  const fen = { x0: .48, x1: 1.5, y0: 1.2, y1: 2.35 };
  o.ciel([[0, "#8ec3dc"], [1, "#e7f4f7"]]);
  o.piece({ mur: "#f7d9b8", murG: "#efcfac", sol: "#7f93a8", plafond: "#fbf4ec", fen });
  for (let j = 0; j < 9; j++) for (let i = 0; i < 16; i++) { const x = -2.0 + i * .24, y = .1 + j * .165; if (x > fen.x0 - .1 && x < fen.x1 + .05 && y > fen.y0 - .1) continue; const c = mesh(box(.23, .155, .014), (i * 3 + j * 5) % 11 === 0 ? "#f2a36b" : (i + j) % 2 ? "#e3f4f6" : "#bfe3e6", x, y, -1.835, scene); c.castShadow = false; }
  mesh(box(4.2, .05, .04), "#2b8a8f", .1, 1.53, -1.82, scene);
  const vitre = new THREE.Mesh(new THREE.PlaneGeometry(fen.x1 - fen.x0, fen.y1 - fen.y0), o.lum("#eef8fb", { transparent: true, opacity: .78 })); vitre.position.set((fen.x0 + fen.x1) / 2, (fen.y0 + fen.y1) / 2, -1.88); scene.add(vitre);
  o.chassis(fen, -1.85, { nx: 2, ny: 1, color: "#ffffff" });
  mesh(box(.3, .5, .03), "#c7a8ff", 1.75, .86, -1.74, scene); o.plante(1.0, 1.2, -1.74, .42, { pot: "#7b4fe0", haut: .3 });

  // le tuyau qui a lâché, réparé au ruban adhésif violet (ça n'a pas suffi), et sa grosse vanne rouge
  const tuyau = mat("#c9d3da", { metalness: .5, roughness: .3 }), px = -.78, py = 1.66;
  mesh(o.cyl(.034, .034, 3.2, 8), tuyau, px, 1.6, -1.64, scene); for (const y of [.5, 1.24, 2.3]) mesh(o.cyl(.052, .052, .07, 8), tuyau, px, y, -1.64, scene);
  const ruban = mesh(o.cyl(.056, .05, .2, 7), "#7b4fe0", px, py, -1.64, scene); ruban.rotation.z = .08; mesh(box(.14, .045, .03), "#8f66f0", px + .03, py + .03, -1.585, scene).rotation.z = .5;
  const van = mesh(new THREE.TorusGeometry(.075, .017, 5, 12), "#e2473b", px, 1.24, -1.55, scene); van.rotation.z = .3; for (const a of [0, Math.PI / 2]) { const b = mesh(box(.14, .02, .02), "#e2473b", px, 1.24, -1.55, scene); b.rotation.z = a + .3; }

  // la baignoire ovale, sur pieds, vue par le bout ; Léo dedans, une planche en travers
  const blanc = mat("#fbfbf8", { side: THREE.DoubleSide, roughness: .35 }), bx = -.15, bz = -.86;
  const cuve = mesh(new THREE.CylinderGeometry(.5, .4, .54, 18, 1, true), blanc, bx, .56, bz, scene); cuve.scale.set(1.02, 1, 1.5);
  const bord = mesh(new THREE.TorusGeometry(.505, .042, 6, 26), "#ffffff", bx, .835, bz, scene); bord.rotation.x = Math.PI / 2; bord.scale.set(1.02, 1.5, 1);
  for (const [x, z] of [[-.28, .42], [.28, .42], [-.28, -.42], [.28, -.42]]) mesh(o.ico(.07, 0), mat("#f2c14e", { metalness: .4, roughness: .35 }), bx + x, .22, bz + z, scene).scale.y = 1.7;
  const by = .9; mesh(box(1.2, .035, .3), "#b98055", bx, by - .017, -.5, scene);
  o.ordi(bx - .17, by, -.49, { ry: Math.PI + .14, ouv: .28, w: .36 }); o.tasse(bx + .42, by, -.46, "#7b4fe0");

  // l'eau : surface qui ondule, débordements sur le devant, flaque
  const eauM = mat("#7fd0f0", { transparent: true, opacity: .86, roughness: .18 }), eau = mesh(new THREE.CylinderGeometry(.475, .475, .02, 22), eauM, bx, .8, bz, scene); eau.scale.set(1.02, 1, 1.5); eau.castShadow = false;
  const flaque = mesh(new THREE.CircleGeometry(.95, 18), mat("#8fd6f2", { transparent: true, opacity: .7, roughness: .15 }), bx + .1, .006, -.1, scene); flaque.rotation.x = -Math.PI / 2; flaque.scale.set(1.2, .8, 1); flaque.castShadow = false;
  const coulM = o.lum("#a9e2f8", { transparent: true, opacity: .85 }), coulees = [[-.36, .46], [-.12, .3], [.2, .52], [.36, .34]].map(([x, h]) => { const g = o.groupe(bx + x, .86, bz + .757 * Math.sqrt(Math.max(.05, 1 - (x / .52) ** 2)) + .03); const m = new THREE.Mesh(box(.055, h, .012), coulM); m.position.y = -h / 2; g.add(m); const b = new THREE.Mesh(o.ico(.034, 0), coulM); b.position.y = -h; g.add(b); g.rotation.x = .24; return g; });

  // les canards : un sur la planche, en cravate ; les autres flottent
  const jaune = mat("#ffd23f", { roughness: .5 });
  const canard = (x, y, z, s = 1, cravate = null) => {
    const c = o.groupe(x, y, z); c.scale.setScalar(s);
    mesh(o.ico(.066, 1), jaune, 0, .055, 0, c).scale.set(1, .82, 1.2); mesh(o.ico(.045, 1), jaune, 0, .125, .03, c); const b = mesh(new THREE.ConeGeometry(.02, .04, 5), "#f2843f", 0, .118, .082, c); b.rotation.x = Math.PI / 2; b.scale.x = 1.5;
    for (const e of [-1, 1]) { const m = new THREE.Mesh(o.ico(.0075, 0), o.lum("#1b1320")); m.position.set(e * .02, .138, .066); c.add(m); }
    if (cravate) { const n = mesh(new THREE.ConeGeometry(.014, .05, 4), cravate, 0, .062, .083, c); n.rotation.x = Math.PI - .25; }
    return c;
  };
  const can = canard(bx + .2, by, -.45, 1, "#7b4fe0");
  const flotte = [[.02, -.2, 1, .25], [-.15, -.23, .9, -.35], [.17, -.25, .85, .5], [-.27, -.31, .72, -.1], [.28, -.32, .72, -.5]].map(([x, z, s, r], i) => { const c = canard(bx + x, .8, z, s); c.userData = { r, i }; return c; });

  // brassards de piscine, accrochés aux bras
  for (const a of k.arms) { const b = mesh(o.ico(1, 1), mat("#f2843f", { roughness: .45 }), 0, .06, 0, a.up); b.scale.set(.104, .27, .104); const r = mesh(o.cyl(1.02, 1.02, 1, 12), "#fffaf0", 0, .06, 0, a.up); r.scale.set(.101, .1, .101); }

  // les jets : un cœur translucide et des gouttes qui suivent la courbe puis éclaboussent
  function jet(A, B, { n = 80, haut = .1, r = .016, coeur = .022, ecart = .05 } = {}) {
    const P = u => V(lerp(A.x, B.x, u), lerp(A.y, B.y, u) + haut * 4 * u * (1 - u), lerp(A.z, B.z, u));
    const c = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 12 }, (_, i) => P(i / 11))), 20, coeur, 6), o.lum("#6fcff5", { transparent: true, opacity: .74 })); scene.add(c);
    const m = new THREE.InstancedMesh(o.ico(r, 0), o.lum("#c8f0ff"), n); m.frustumCulled = false; scene.add(m);
    const d = Array.from({ length: n }, () => [rnd(), (rnd() - .5) * ecart, (rnd() - .5) * ecart, .6 + rnd() * .8, rnd() * 6.28, .4 + rnd()]), M = new THREE.Matrix4(), VOL = .46, TOT = .74;
    return t => { d.forEach(([p, ex, ey, s, a, v], i) => {
      const q = (t + p * TOT) % TOT;
      if (q < VOL) { const u = q / VOL, w = P(u); M.makeScale(s, s * 1.3, s); M.setPosition(w.x + ex * u, w.y + ey * u, w.z + ex * u); }
      else { const e = (q - VOL) / (TOT - VOL), z = s * (1 - e * .7); M.makeScale(z, z, z); M.setPosition(B.x + Math.cos(a) * v * .16 * e, B.y + (.24 * e - .3 * e * e) * v, B.z + Math.sin(a) * v * .12 * e); }
      m.setMatrixAt(i, M);
    }); m.instanceMatrix.needsUpdate = true; };
  }
  const jets = [jet(V(px + .04, py + .02, -1.58), V(-.5, .82, -.98), { n: 130, haut: .16, coeur: .042, r: .02, ecart: .08 }), jet(V(px + .02, py + .08, -1.6), V(-.36, 1.0, -1.5), { n: 60, haut: .36, coeur: .016, r: .015 }), jet(V(px - .02, py - .05, -1.6), V(-.98, .1, -1.1), { n: 34, haut: .12, coeur: .012, r: .012 })];

  const leo = [bx, -.08, -1.1];
  return {
    leo, nuit: false,
    update(t, { etat }) {
      const w = etat.nom === "semaine" ? 1 : 0, niv = .8 + w * .062;
      jets.forEach(f => f(t)); eau.position.y = niv + Math.sin(t * 2.3) * .004; eau.rotation.z = Math.sin(t * 1.7) * .008;
      coulees.forEach((g, i) => { g.visible = !!w || i === 1; g.scale.y = .85 + .15 * Math.sin(t * 6 + i * 2); });
      flotte.forEach(c => { const { r, i } = c.userData; c.visible = !!w || i === 0; c.position.y = niv - .012 + Math.sin(t * 2.1 + i * 1.7) * .012; c.rotation.set(Math.sin(t * 1.6 + i) * .07, r + Math.sin(t * .7 + i * 2) * .35, Math.sin(t * 1.9 + i * 1.3) * .1); });
      can.rotation.set(0, -.25 + Math.sin(t * .6) * .12, Math.sin(t * 1.7) * .07);
    },
    spots: { home: [.5, 1.42, -.72], near: [.3, 1.26, -.3] },
    desk: { hA: [.25, .99, .44], hB: [-.25, .99, .44], pA: [1, -.6, -.1], pB: [-1, -.6, -.1] },
    type: { hA: [.02, 1.0, .48], hB: [-.2, 1.0, .48], head: [.2, -.06, 0] },
    poses: {
      // ouverture : les mains ouvertes vers nous, sidéré
      fuite: { hA: [.29, 1.2, .27], hB: [-.36, 1.04, .33], pA: [.55, -1, .1], pB: [-1, -1, -.2], head: [0, 0, -.06], lookC: .05, brow: .34, browY: .024, yeux: .3, o: .3 },
      // une semaine plus tard : la joue dans la main, résigné
      attend: { hB: [-.145, 1.3, .14], pB: [-.9, -1, .45], head: [.04, .05, .13], lookC: 0, brow: .24, plisse: .35 },
    },
  };
}
