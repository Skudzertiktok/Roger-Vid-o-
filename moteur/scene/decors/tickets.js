// Décor « tickets » (épisode 37, technique) : le bureau de Léo, un soir. Une boîte à chaussures déborde de tickets de
// caisse, et des dizaines de tickets tourbillonnent autour de lui pendant qu'il recopie tout à la main.
// États : "" la tempête de tickets · "tableau" : les tickets filent dans l'ordinateur et deviennent un tableau propre
// qui flotte au-dessus du bureau.
import outils from "./_outils.js";

export default function tickets(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, rnd, lerp, clamp, easeOut, easeInOut, backOut, arms } = k;
  const o = outils(k), lx = -.15, lz = -1.08, by = .95, MZ = -1.9;
  scene.background = new THREE.Color("#2a2140");
  renderer.toneMappingExposure = 1.08;
  scene.add(new THREE.HemisphereLight("#ffe9d6", "#4a3550", 1.2));
  o.lampe("#ffd29a", 3.6, 4, [lx + .7, 2.3, -.55], { ombre: true });
  const face = new THREE.DirectionalLight("#fff0e0", .85); face.position.set(-1, 2.4, 4); scene.add(face);

  // ---------- la pièce : mur prune, étagère à classeurs, fenêtre du soir ----------
  const FEN = { x0: -1.75, x1: -.95, y0: 1.15, y1: 2.2 };
  o.piece({ mur: "#6a4a72", murG: "#5f4268", murD: "#74527c", sol: "#a07850", plafond: "#efe6f2", z: MZ, haut: 3.0, fen: FEN });
  o.chassis(FEN, MZ + .03, { color: "#efe6f2", nx: 1, ny: 2 });
  const soir = o.toile(64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#1b2457"); gr.addColorStop(.7, "#7b5aa0"); gr.addColorStop(1, "#f2a07a"); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  mesh(new THREE.PlaneGeometry(1.2, 1.5), new THREE.MeshBasicMaterial({ map: soir }), -1.35, 1.65, MZ - .4, scene);
  mesh(box(1.4, .04, .3), "#c79a68", .9, 1.95, MZ + .17, scene);
  for (let i = 0; i < 7; i++) { const c = ["#2b8a8f", "#ffa064", "#c7a8ff", "#ffd166", "#e2473b", "#2b8a8f", "#f1ecfb"][i]; mesh(box(.12, .32, .26), c, .35 + i * .16, 2.13, MZ + .17, scene); }
  o.plante(1.55, 0, -1.5, 1.05);

  // ---------- le bureau, l'ordinateur, la boîte à chaussures ----------
  mesh(box(1.6, .04, .7), mat("#d9b07c"), 0, by - .02, -.42, scene);
  for (const [x, z] of [[-.75, -.73], [.75, -.73], [-.75, -.11], [.75, -.11]]) mesh(box(.04, by - .04, .04), "#2b2836", x, (by - .04) / 2, z, scene);
  o.ordi(-.18, by, -.47, { ry: Math.PI + .05, ouv: .35, w: .42 });
  const BX = .45, BZ = -.42;
  const bt = o.groupe(BX, by, BZ); bt.rotation.y = -.25;
  mesh(box(.42, .17, .26), "#e9e2d6", 0, .085, 0, bt); mesh(box(.425, .03, .265), "#e2473b", 0, .155, 0, bt);
  const cou = mesh(box(.44, .04, .28), "#e9e2d6", -.05, .29, -.17, bt); cou.rotation.x = -1.1;
  const papier = new THREE.MeshStandardMaterial({ roughness: .9, side: THREE.DoubleSide, map: o.toile(64, 128, (g, w, h) => { g.fillStyle = "#fbfaf5"; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(27,19,32,.45)"; for (let i = 0; i < 9; i++) g.fillRect(8, 12 + i * 12, 40 - (i % 3) * 10, 4); g.fillRect(8, 116, 48, 6); }) });
  for (let i = 0; i < 22; i++) { const t = mesh(new THREE.PlaneGeometry(.07, .14), papier, (rnd() - .5) * .34, .17 + rnd() * .12, (rnd() - .5) * .18, bt); t.rotation.set(-Math.PI / 2 + (rnd() - .5) * 1.6, rnd() * 3, (rnd() - .5) * 1.2); }

  // ---------- la tempête de tickets ----------
  const N = 70, vol = new THREE.InstancedMesh(new THREE.PlaneGeometry(.065, .13), papier, N); vol.frustumCulled = false; vol.castShadow = true; scene.add(vol);
  const T = Array.from({ length: N }, (_, i) => ({ r: .55 + rnd() * .8, a: rnd() * 6.28, y: .9 + rnd() * 1.6, v: .35 + rnd() * .5, s: rnd() * 6.28, d: rnd() * .6 }));
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = V(0, 0, 0), S = V(1, 1, 1), cible = V(-.18, by + .15, -.5);

  // ---------- le tableau propre ----------
  const tab = new THREE.Mesh(new THREE.PlaneGeometry(.92, .64), new THREE.MeshBasicMaterial({ transparent: true, map: o.toile(920, 640, (g, w, h) => {
    g.fillStyle = "rgba(255,250,240,.97)"; g.beginPath(); g.roundRect(0, 0, w, h, 30); g.fill(); g.strokeStyle = "#12b76a"; g.lineWidth = 12; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 26); g.stroke();
    g.fillStyle = "#12804f"; g.font = "900 56px 'Segoe UI Black', sans-serif"; g.fillText("TICKETS · DÉCEMBRE", 40, 82, w - 80);
    const cols = [40, 250, 690]; g.fillStyle = "#1b1320"; g.font = "900 38px 'Segoe UI Black', sans-serif"; ["Date", "Magasin", "TTC"].forEach((c, i) => g.fillText(c, cols[i], 150));
    const L = [["02/12", "Quincaillerie", "48,90 €"], ["05/12", "Papeterie", "12,40 €"], ["09/12", "Grossiste", "312,00 €"], ["14/12", "La Poste", "26,15 €"], ["18/12", "Station", "61,30 €"]];
    g.font = "800 36px 'Segoe UI', sans-serif"; L.forEach((r, j) => { if (j % 2 === 0) { g.fillStyle = "rgba(18,183,106,.1)"; g.fillRect(28, 172 + j * 64, w - 56, 60); } g.fillStyle = "#1b1320"; r.forEach((c, i) => g.fillText(c, cols[i], 214 + j * 64)); });
    g.fillStyle = "#12804f"; g.font = "900 40px 'Segoe UI Black', sans-serif"; g.fillText("… 200 lignes", 40, 612); g.fillText("TOTAL OK", 640, 612);
  }) }));
  tab.position.set(-.97, 1.92, -1.5); scene.add(tab);

  // ---------- le ticket du kebab, dans sa main ----------
  const kebab = new THREE.Mesh(new THREE.PlaneGeometry(.12, .22), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .9, map: o.toile(240, 440, (g, w, h) => { g.fillStyle = "#fbfaf5"; g.fillRect(0, 0, w, h); g.fillStyle = "#1b1320"; g.textAlign = "center"; g.font = "900 52px 'Segoe UI Black', sans-serif"; g.fillText("KEBAB", w / 2, 80); g.font = "800 40px 'Segoe UI', sans-serif"; g.fillText("26/12", w / 2, 150); g.fillText("23 h 45", w / 2, 205); g.fillStyle = "rgba(27,19,32,.4)"; for (let i = 0; i < 4; i++) g.fillRect(30, 240 + i * 26, w - 60, 8); g.fillStyle = "#1b1320"; g.font = "900 54px 'Segoe UI Black', sans-serif"; g.fillText("14,00 €", w / 2, 400); }) }));
  kebab.position.set(-.07, .09, .03); arms[0].hand.add(kebab);

  const leo = [lx, .33, lz]; o.jambes("debout", leo);
  const eT = (k.tl.decor || []).find(e => e.etat === "tableau"), tT = eT ? eT.t : 1e9;
  return {
    leo, nuit: true,
    update(t, { pose }) {
      const a = t - tT, range = a >= 0;
      T.forEach((p, i) => {
        const u = range ? easeInOut(clamp((a - p.d) / .7)) : 0;
        const ang = p.a + t * p.v, rx = Math.cos(ang) * p.r, rz = Math.sin(ang) * p.r * .55;
        P.set(lx + rx, p.y + Math.sin(t * 1.3 + p.s) * .12, lz + .25 + rz);
        if (range) P.lerp(cible, u);
        E.set(t * 1.7 + p.s, t * 1.1 + p.s * 2, t * .9 + p.s); Q.setFromEuler(E);
        S.setScalar(Math.max(.001, 1 - u)); M.compose(P, Q, S); vol.setMatrixAt(i, M);
      });
      vol.instanceMatrix.needsUpdate = true;
      const c = range ? backOut(clamp((a - .7) / .5)) : 0; tab.visible = c > .01; tab.scale.setScalar(Math.max(.001, c));
      kebab.visible = (pose.ticket || 0) > .5;
    },
    surf: { x0: -.8, x1: .8, z0: -.77, z1: -.07, y: by + .006 },
    shots: {
      // ouverture : Léo dans la tempête de tickets, la boîte qui déborde, sous le titre
      ouverture: (C, H) => ({ p0: V(H.x + .22, H.y + .08, H.z + 3.7), p1: V(H.x + .2, H.y + .05, H.z + 3.2), c0: V(H.x + .1, H.y - .06, H.z), c1: V(H.x + .1, H.y - .08, H.z) }),
      // la boîte à chaussures, de près
      boite: () => ({ p0: V(BX - .05, by + .62, BZ + .95), p1: V(BX - .04, by + .55, BZ + .75), c0: V(BX, by + .12, BZ), c1: V(BX, by + .12, BZ) }),
      // le tableau qui flotte
      tableau: () => ({ p0: V(-1.2, 1.92, .78), p1: V(-1.18, 1.92, .52), c0: V(-.97, 1.92, -1.5), c1: V(-.97, 1.92, -1.5) }),
    },
    desk: { hA: [.28, .7, .42], hB: [-.28, .7, .42], pA: [1, -.5, -.3], pB: [-1, -.5, -.3] },
    type: { hA: [.02, .71, .48], hB: [-.2, .71, .48], pA: [1, -.8, 0], pB: [-1, -.8, 0], head: [.22, -.06, 0], lean: .12 },
    poses: {
      // il lit le ticket du kebab
      lit: { hA: [.09, 1.22, .36], pA: [1, -1, .1], hB: [-.13, 1.2, .36], pB: [-1, -1, .1], head: [.2, 0, 0], lookC: 0, brow: .3, browY: .02, o: .3, ticket: 1 },
    },
    cles: ["ticket"],
  };
}
