// Décor « rouleau » (épisode 34, technique) : le bureau de Léo, la nuit. Sa conversation avec Claude sort de l'ordinateur
// comme un rouleau de papier sans fin : elle couvre le bureau, tombe par terre et serpente jusqu'à nous. Au mur, la jauge
// « LIMITE », à zéro.
// États : "" la jauge est vide · "neuf" : le rouleau rentre dans l'ordinateur, il ne reste qu'une feuille, la jauge
// remonte · "recolle" : il recolle tout, le rouleau ressort d'un coup et la jauge retombe.
import outils from "./_outils.js";

export default function rouleau(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, lerp, clamp, easeOut, easeInOut, backOut, nightSky } = k;
  const o = outils(k), lx = -.15, lz = -1.08, by = .95, MZ = -1.9;
  scene.background = new THREE.Color("#141a33");
  renderer.toneMappingExposure = 1.1;
  nightSky();
  scene.add(new THREE.HemisphereLight("#c9d4ff", "#3a2c3a", 1.05));
  o.lampe("#ffd9a8", 3.4, 4, [lx - .6, 2.25, -.6], { ombre: true });
  const face = new THREE.DirectionalLight("#fff0e0", .9); face.position.set(1, 2.4, 4); scene.add(face);
  o.lampe("#bcd4ff", .8, 1.5, [lx, by + .35, -.72]);   // la lueur de l'écran

  // ---------- la pièce : mur bleu nuit, fenêtre sur la ville ----------
  const FEN = { x0: .45, x1: 1.65, y0: 1.0, y1: 2.25 };
  o.piece({ mur: "#2e4a6b", murG: "#29425f", murD: "#335274", sol: "#7a5a42", plafond: "#e9e4f2", z: MZ, haut: 3.0, fen: FEN });
  o.chassis(FEN, MZ + .03, { color: "#e9e4f2", nx: 2, ny: 1 });
  o.ville({ couleurs: ["#1f2747", "#2a2550", "#1d3150"], allumees: .45, lumiere: "#ffcf73", n: 16, z: -5.5, y: -.6, haut: [1.8, 3.6] });
  mesh(box(12, .12, .03), "#e9e4f2", 0, .06, MZ + .075, scene);
  o.plante(-1.6, 0, -1.55, 1.1);

  // ---------- le bureau debout, l'ordinateur, la lampe ----------
  const bois = mat("#c79a68");
  mesh(box(1.5, .04, .7), bois, -.05, by - .02, -.42, scene);
  for (const [x, z] of [[-.75, -.73], [.65, -.73], [-.75, -.11], [.65, -.11]]) mesh(box(.04, by - .04, .04), "#2b2836", x, (by - .04) / 2, z, scene);
  o.ordi(-.12, by, -.47, { ry: Math.PI + .05, ouv: .35, w: .42 });
  o.tasse(.45, by, -.5, "#f2843f");
  const lp = o.groupe(lx - .62, by, -.62); mesh(o.cyl(.08, .09, .02, 12), "#2b2836", 0, .01, 0, lp); mesh(o.cyl(.01, .01, .42, 6), "#2b2836", 0, .22, 0, lp);
  const abat = mesh(new THREE.ConeGeometry(.12, .14, 14, 1, true), mat("#ffd166", { side: THREE.DoubleSide, emissive: "#ffb23f", emissiveIntensity: .5 }), .06, .45, 0, lp); abat.rotation.z = -.4;

  // ---------- la jauge « LIMITE », au mur ----------
  const JX = -.78, JY = 2.0;
  const jauge = o.groupe(JX, JY, MZ + .07);
  mesh(o.cyl(.29, .29, .04, 32), "#1b1320", 0, 0, 0, jauge).rotation.x = Math.PI / 2;
  const cad = new THREE.Mesh(new THREE.CircleGeometry(.26, 40), new THREE.MeshBasicMaterial({ map: o.toile(512, 512, (g, w, h) => {
    g.fillStyle = "#fffaf0"; g.beginPath(); g.arc(256, 256, 250, 0, Math.PI * 2); g.fill();
    for (let i = 0; i < 40; i++) { const a = Math.PI * (1.2 - i / 39 * 1.4), c = i < 10 ? "#e2473b" : i < 22 ? "#ffd166" : "#12b76a"; g.strokeStyle = c; g.lineWidth = 34; g.beginPath(); g.arc(256, 256, 190, -a - .02, -a + .045); g.stroke(); }
    g.fillStyle = "#1b1320"; g.textAlign = "center"; g.font = "900 64px 'Segoe UI Black', sans-serif"; g.fillText("LIMITE", 256, 380);
    g.font = "900 54px 'Segoe UI Black', sans-serif"; g.fillStyle = "#e2473b"; g.fillText("0", 96, 330); g.fillStyle = "#12b76a"; g.fillText("100", 412, 330);
  }) }));
  cad.position.z = .021; jauge.add(cad);
  const aig = o.groupe(0, 0, .03, jauge); const ai = mesh(box(.018, .2, .01), "#1b1320", 0, .09, 0, aig); ai.castShadow = false; mesh(o.cyl(.025, .025, .02, 12), "#1b1320", 0, 0, .005, aig).rotation.x = Math.PI / 2;
  const alarme = new THREE.Mesh(new THREE.CircleGeometry(.04, 16), o.lum("#ff3b30")); alarme.position.set(0, -.15, .024); jauge.add(alarme);

  // ---------- le rouleau : la conversation imprimée ----------
  const tPap = o.toile(512, 1024, (g, w, h) => {
    g.fillStyle = "#fffdf6"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) { const y = 26 + i * 168, lui = i % 2 === 0, bw = 300 + (i * 37) % 90, x = lui ? w - bw - 24 : 24;
      g.fillStyle = lui ? "#c7a8ff" : "#ffa064"; g.beginPath(); g.roundRect(x, y, bw, 128, 30); g.fill();
      g.fillStyle = "rgba(27,19,32,.5)"; for (let j = 0; j < 3; j++) g.fillRect(x + 24, y + 26 + j * 30, bw - 48 - (j === 2 ? 80 : 0), 13); }
  });
  tPap.wrapS = tPap.wrapT = THREE.RepeatWrapping;
  const P = [[-.02, by + .03, -.47], [.2, by + .008, -.44], [.45, by + .008, -.4], [.66, by + .006, -.37], [.76, by - .03, -.35], [.79, .55, -.33], [.8, .08, -.3],
    [.74, .009, -.06], [.38, .009, .3], [.86, .009, .68], [.3, .009, 1.08], [.82, .009, 1.5], [.36, .009, 1.98], [.72, .009, 2.6], [.4, .009, 3.4]].map(p => V(...p));
  const courbe = new THREE.CatmullRomCurve3(P, false, "centripetal"), N = 170, pts = courbe.getSpacedPoints(N), up = V(0, 1, 0), W = .34;
  const pos = [], uv = [], idx = []; let L = 0, prev = V(1, 0, 0);
  pts.forEach((p, i) => {
    if (i) L += p.distanceTo(pts[i - 1]);
    const tg = courbe.getTangentAt(i / N), lat = new THREE.Vector3().crossVectors(tg, up);
    if (lat.length() < .35) lat.set(1, 0, 0); lat.normalize(); if (lat.dot(prev) < 0) lat.negate(); prev = lat.clone();
    pos.push(p.x - lat.x * W / 2, p.y - lat.y * W / 2, p.z - lat.z * W / 2, p.x + lat.x * W / 2, p.y + lat.y * W / 2, p.z + lat.z * W / 2);
    uv.push(0, -L / .62, 1, -L / .62);
    if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  });
  const gR = new THREE.BufferGeometry(); gR.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); gR.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); gR.setIndex(idx); gR.computeVertexNormals();
  const ruban = new THREE.Mesh(gR, new THREE.MeshStandardMaterial({ map: tPap, roughness: .9, side: THREE.DoubleSide })); ruban.receiveShadow = true; ruban.castShadow = true; ruban.frustumCulled = false; scene.add(ruban);
  // des boucles de papier au pied du bureau
  const papier = mat("#fffdf6", { side: THREE.DoubleSide, roughness: .9 });
  const boucles = [[.5, .06, .02, .07], [1.02, .07, .1, .08], [.62, .05, .45, .06], [1.1, .06, .42, .065], [.45, .07, .78, .07]].map(([x, r, z, rr]) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, .3, 16, 1, true), papier); b.position.set(x, rr * .95, z); b.rotation.set(0, x * 2, Math.PI / 2); b.castShadow = true; scene.add(b); return b; });
  // la feuille unique, quand il recommence proprement
  const feuille = new THREE.Mesh(new THREE.PlaneGeometry(.24, .32), new THREE.MeshStandardMaterial({ roughness: .9, map: o.toile(240, 320, (g, w, h) => { g.fillStyle = "#fffdf6"; g.fillRect(0, 0, w, h); g.fillStyle = "#1b1320"; g.font = "900 22px 'Segoe UI Black', sans-serif"; g.fillText("Résumé :", 18, 36);
    for (let i = 0; i < 5; i++) { g.fillStyle = "rgba(27,19,32,.55)"; g.fillRect(18, 58 + i * 26, 190 - (i % 2) * 40, 10); } g.fillStyle = "#ffa064"; g.beginPath(); g.roundRect(18, 210, 150, 70, 16); g.fill(); }) }));
  feuille.rotation.x = -Math.PI / 2; feuille.position.set(.32, by + .004, -.3); feuille.rotation.z = -.15; scene.add(feuille);

  const leo = [lx, .33, lz]; o.jambes("debout", leo);
  return {
    leo, nuit: true,
    update(t, { etat }) {
      const n = etat.nom, a = t - etat.t;
      // longueur du rouleau : plein, il rentre (neuf), il ressort d'un coup (recolle)
      let f = 1, jaugeV = .03;
      if (n === "neuf") { f = lerp(1, .05, easeInOut(clamp(a / 1.3))); jaugeV = lerp(.03, .97, easeOut(clamp((a - .3) / 1.1))); }
      if (n === "recolle") { f = lerp(.05, 1, easeOut(clamp(a / .7))); jaugeV = lerp(.97, .03, easeInOut(clamp((a - .2) / .8))); }
      gR.setDrawRange(0, Math.max(1, Math.floor(N * f)) * 6);
      tPap.offset.y = n === "" ? -(t * .06) % 1 : tPap.offset.y;
      boucles.forEach((b, i) => b.scale.setScalar(Math.max(.001, f > .6 ? 1 : f / .6)));
      feuille.visible = n === "neuf" || n === "recolle"; feuille.scale.setScalar(n === "neuf" ? Math.max(.001, backOut(clamp((a - .9) / .4))) : 1);
      // la jauge : l'aiguille tremble à zéro, l'alarme clignote
      const tremble = jaugeV < .1 ? Math.sin(t * 31) * .03 : 0;
      aig.rotation.z = lerp(1.25, -1.25, jaugeV) + tremble;
      alarme.material.color.set(jaugeV < .1 ? (Math.sin(t * 9) > 0 ? "#ff3b30" : "#5a1d1a") : "#12b76a");
    },
    surf: { x0: -.8, x1: .7, z0: -.77, z1: -.07, y: by + .006 },
    shots: {
      // ouverture : Léo à son bureau, le rouleau qui coule jusqu'à nous, la jauge vide, sous le titre
      ouverture: (C, H) => ({ p0: V(H.x + .3, H.y + .1, H.z + 3.7), p1: V(H.x + .26, H.y + .05, H.z + 3.1), c0: V(H.x + .2, H.y - .18, H.z + .3), c1: V(H.x + .19, H.y - .2, H.z + .3) }),
      // au ras du sol : le rouleau sans fin, jusqu'au bureau
      rouleau: () => ({ p0: V(.05, .38, 2.5), p1: V(.1, .42, 2.05), c0: V(.7, .22, -.3), c1: V(.7, .3, -.3) }),
      // la jauge, de près
      jauge: () => ({ p0: V(JX + .12, JY - .02, -.5), p1: V(JX + .1, JY - .01, -.75), c0: V(JX, JY, MZ), c1: V(JX, JY, MZ) }),
    },
    desk: { hA: [.28, .7, .42], hB: [-.28, .7, .42], pA: [1, -.5, -.3], pB: [-1, -.5, -.3] },
    type: { hA: [.02, .71, .48], hB: [-.2, .71, .48], pA: [1, -.8, 0], pB: [-1, -.8, 0], head: [.22, -.06, 0], lean: .12 },
  };
}
