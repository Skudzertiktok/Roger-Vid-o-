// Décor « jouets » (épisode 20, technique) : salle de jeux au crépuscule. Léo fête 50 000 visites, chapeau pointu et confettis…
// États : "" la fête · "eux" : des dizaines de petits robots mangent les pages du site · "partis" : ils ont disparu.
import outils from "./_outils.js";

export default function jouets(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, rnd, lerp, clamp, easeOut, backOut, placeSeg, head, bip } = k;
  const o = outils(k), ty = .74, lx = -.15;
  scene.background = new THREE.Color("#f2b487");
  scene.fog = new THREE.Fog("#f6c79a", 8, 20);
  renderer.toneMappingExposure = 1.08;
  scene.add(new THREE.HemisphereLight("#fff0e2", "#a7705a", 1.35));
  o.soleil("#ffe2b0", 1.9, [-2.0, 3.2, 2.6], [-.1, .8, -.9], { champ: 2.8 });
  const face = new THREE.DirectionalLight("#fff1e6", .7); face.position.set(1.6, 1.9, 4); scene.add(face);

  // la pièce : murs abricot semés d'étoiles, fenêtre sur un ciel rose, guirlande de fanions
  const fen = { x0: .5, x1: 1.34, y0: 1.2, y1: 2.15 };
  o.ciel([[0, "#5b3f8f"], [.5, "#c56a9c"], [.72, "#ff9f7a"], [1, "#ffd08f"]]); o.disque("#fff0c8", .9, 2.9, 3.2, -13.6);
  o.piece({ mur: "#ffd597", murG: "#f9c57f", sol: "#c08a62", gauche: -1.8, haut: 3.1, z: -1.85, fen });
  o.chassis(fen, -1.86, { nx: 2, ny: 2, color: "#fffaf0" }); o.rideau(.4, 1.0, 2.4, -1.72, "#7b4fe0", 3, .06); o.rideau(1.44, 1.0, 2.4, -1.72, "#7b4fe0", 3, .06);
  const et = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .025 : .058; et[i ? "lineTo" : "moveTo"](Math.cos(a) * r, -Math.sin(a) * r); }
  for (let i = 0; i < 26; i++) { const x = -1.7 + (i % 7) * .34 + (i > 13 ? .17 : 0), y = .95 + Math.floor(i / 7) * .48; if (x > .3 && y > 1) continue; const m = new THREE.Mesh(new THREE.ShapeGeometry(et), o.lum("#ffb86a")); m.position.set(x, y, -1.783); m.rotation.z = i; scene.add(m); }
  const fan = ["#e2654a", "#2b8a8f", "#7b4fe0", "#5ce1b9", "#ffffff"], ptF = u => V(lerp(-1.7, 1.5, u), 2.72 - Math.sin(Math.PI * u) * .3, -1.62); let av = null;
  for (let i = 0; i <= 12; i++) { const p = ptF(i / 12); if (av) { placeSeg(mesh(o.cyl(.006, .006, 1, 4), "#fffaf0", 0, 0, 0, scene), av, p); const t = new THREE.Shape(); t.moveTo(-.085, 0); t.lineTo(.085, 0); t.lineTo(0, -.19); const f = new THREE.Mesh(new THREE.ShapeGeometry(t), mat(fan[i % 5], { side: THREE.DoubleSide })); f.position.set((av.x + p.x) / 2, (av.y + p.y) / 2, -1.61); f.castShadow = true; scene.add(f); } av = p; }

  // étagère à jouets, cubes, ballon, tipi, tapis rond
  for (const y of [.46, .96, 1.46]) mesh(box(.98, .04, .32), "#fffaf0", -1.14, y, -1.64, scene); for (const x of [-1.63, -.65]) mesh(box(.04, 1.62, .32), "#fffaf0", x, .81, -1.64, scene);
  const cube = (x, y, z, c, l, s = .15, ry = 0) => { const g = o.groupe(x, y + s / 2, z); g.rotation.y = ry; mesh(box(s, s, s), c, 0, 0, 0, g); const e = new THREE.Mesh(new THREE.PlaneGeometry(s * .78, s * .78), new THREE.MeshStandardMaterial({ roughness: .9, map: o.toile(128, 128, (q, w, h) => { q.fillStyle = "#fffaf0"; q.fillRect(0, 0, w, h); q.fillStyle = c; q.textAlign = "center"; q.font = "900 112px 'Segoe UI Black', sans-serif"; q.fillText(l, w / 2, 104); }) })); e.position.z = s / 2 + .002; g.add(e); };
  cube(-1.46, .98, -1.6, "#e2654a", "I"); cube(-1.28, .98, -1.6, "#2b8a8f", "A", .15, .1); cube(1.02, 0, -1.2, "#7b4fe0", "C", .22, -.3); cube(1.24, 0, -1.25, "#e2654a", "L", .2, .2);
  [["#e2654a", 1.25], ["#ffd166", 1.0], ["#fffaf0", .76], ["#5ce1b9", .5], ["#7b4fe0", .26]].forEach(([c, r], i) => { const m = mesh(o.cyl(r, r, .012, 30), c, -.1, .006 + i * .003, .5, scene); m.castShadow = false; });

  // la table basse, l'ordinateur, le gâteau des 50 000
  mesh(box(1.66, .06, .62), "#fffaf0", -.13, ty - .03, -.42, scene); for (const [x, c] of [[-.86, "#e2654a"], [.6, "#2b8a8f"]]) for (const z of [-.66, -.18]) mesh(o.cyl(.035, .035, ty - .06, 8), c, x, (ty - .06) / 2, z, scene);
  o.ordi(-.2, ty, -.4, { ry: Math.PI + .08, ouv: .42, w: .38 });
  const gat = o.groupe(-.585, ty, -.44); gat.scale.setScalar(.92); mesh(o.cyl(.15, .15, .09, 16), "#ff9fb5", 0, .045, 0, gat); mesh(o.cyl(.155, .15, .035, 16), "#fffaf0", 0, .1, 0, gat); for (let i = 0; i < 7; i++) mesh(o.ico(.018, 1), "#e2473b", Math.cos(i * .9) * .115, .125, Math.sin(i * .9) * .115, gat);
  const dr = new THREE.Mesh(new THREE.PlaneGeometry(.3, .12), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, map: o.toile(450, 180, (q, w, h) => { q.fillStyle = "#7b4fe0"; q.fillRect(0, 0, w, h); q.fillStyle = "#fff"; q.textAlign = "center"; q.font = "900 120px 'Segoe UI Black', sans-serif"; q.fillText("50 000", w / 2, 134); }) })); dr.position.set(.0, .31, .0); gat.add(dr); for (const x of [-.14, .14]) mesh(o.cyl(.005, .005, .26, 5), "#a9764a", x, .22, 0, gat);

  // le chapeau de fête
  const cha = o.groupe(.03, .25, .0, head); cha.rotation.set(-.02, 0, -.16); const cn = new THREE.Mesh(new THREE.ConeGeometry(.115, .28, 14), new THREE.MeshStandardMaterial({ roughness: .7, map: o.toile(256, 128, (q, w, h) => { for (let i = 0; i < 8; i++) { q.fillStyle = i % 2 ? "#ffd23f" : "#e2473b"; q.beginPath(); q.moveTo(i * 32, 0); q.lineTo(i * 32 + 32, 0); q.lineTo(i * 32 + 60, 128); q.lineTo(i * 32 + 28, 128); q.fill(); } q.fillStyle = "#e2473b"; q.fillRect(0, 0, 28, 128); }) })); cn.position.y = .12; cn.castShadow = true; cha.add(cn); mesh(o.ico(.034, 1), "#fffaf0", 0, .27, 0, cha);

  // les confettis
  const NC = 190, con = new THREE.InstancedMesh(new THREE.PlaneGeometry(.03, .02), new THREE.MeshBasicMaterial({ color: "#ffffff", side: THREE.DoubleSide }), NC); con.frustumCulled = false; scene.add(con);
  const dc = Array.from({ length: NC }, (_, i) => { con.setColorAt(i, new THREE.Color(["#e2473b", "#ffd23f", "#5ce1b9", "#7b4fe0", "#ff8fb1", "#3fa4e6"][i % 6])); return [lerp(-1.1, .95, rnd()), lerp(-2.6, 1.5, rnd()), lerp(-1.5, .6, rnd()), .95 + rnd() * .5, rnd() * 6.28]; });

  // ---------- les robots ----------
  const R = [], tete = (x, y, z, ry, s = 1, dodo = false) => R.push({ x, y, z, ry, s, dodo, d: rnd() * .55, p: rnd() * 6.28 });
  // sur l'étagère : quatre « jouets » endormis dès le début, les autres arrivent ensuite
  tete(-.82, .98, -1.58, .15, 1.25, true); tete(-1.02, 1.48, -1.58, .05, 1.35, true); tete(-.78, 1.48, -1.58, -.1, 1.2, true); tete(-1.4, 1.48, -1.58, .2, 1.3, true);
  for (let i = 0; i < 5; i++) tete(-1.5 + i * .19, .48, -1.56, (rnd() - .5) * .5, 1.15); tete(-1.22, 1.48, -1.56, .1, 1.2);
  for (const [x, z] of [[-.93, -.2], [-.76, -.18], [-.5, -.19], [-.34, -.17], [-.02, -.16], [.62, -.2], [.12, -.62], [.6, -.5], [-.88, -.6]]) tete(x, ty, z, (rnd() - .5) * .9, 1.05 + rnd() * .2);
  tete(-.2, ty + .275, -.235, .05, .95); for (let i = 0; i < 3; i++) tete(.64 + i * .22, 1.225, -1.78, (rnd() - .5) * .5, 1.1);
  for (let i = 0; i < 30; i++) tete(-1.15 + (i % 6) * .39 + (Math.floor(i / 6) % 2) * .17 + (rnd() - .5) * .1, .02, .08 + Math.floor(i / 6) * .3 + (rnd() - .5) * .1, (rnd() - .5) * 1.1, 1.15 + rnd() * .35);
  const N = R.length, cl = ["#4f8df0", "#e2654a", "#38c99b", "#ffc23d", "#d3d8e6", "#ff7fa6", "#8a63f2"].map(c => new THREE.Color(c));
  const inst = (g, m, color) => { const x = new THREE.InstancedMesh(g, m, N); x.castShadow = x.receiveShadow = true; x.frustumCulled = false; if (color) for (let i = 0; i < N; i++) x.setColorAt(i, cl[(i * 5 + 2) % 7]); scene.add(x); return x; };
  const bl = () => mat("#ffffff", { roughness: .45 }), so = mat("#2a2438"), lu = o.lum("#fff6c9");
  const P = [
    [inst(box(.09, .03, .085), so), 0, .015, 0], [inst(box(.105, .1, .08), bl(), true), 0, .082, 0], [inst(box(.1, .078, .08), bl(), true), 0, .178, 0],
    [inst(box(.084, .044, .01), so), 0, .18, .038], [inst(box(.017, .02, .01), lu), -.02, .184, .042, "oeil"], [inst(box(.017, .02, .01), lu), .02, .184, .042, "oeil"],
    [inst(o.cyl(.004, .004, .045, 5), so), 0, .238, 0], [inst(o.ico(.012, 1), lu), 0, .264, 0],
    [inst(box(.018, .018, .08), bl(), true), -.058, .1, .04], [inst(box(.018, .018, .08), bl(), true), .058, .1, .04],
    [inst(box(.105, .13, .004), o.lum("#ffffff")), 0, .135, .088, "page"],
  ];
  const W = new THREE.Matrix4(), LM = new THREE.Matrix4(), Z = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), vp = V(0, 0, 0), vs = V(1, 1, 1), q0 = new THREE.Quaternion();

  // le cousin de Claude : un mini-Claude, très bien élevé, avec un nœud papillon
  const cou = bip.clone(true); { const lum = []; cou.traverse(x => { if (x.isLight) lum.push(x); }); lum.forEach(l => l.parent.remove(l)); } scene.add(cou);
  for (const s of [-1, 1]) { const n = mesh(new THREE.ConeGeometry(.055, .085, 4), "#e2473b", s * .045, -.125, .13, cou); n.rotation.z = s * Math.PI / 2; } mesh(o.ico(.02, 0), "#b8302a", 0, -.125, .14, cou);
  const pg = new THREE.Mesh(box(.15, .19, .006), o.lum("#ffffff")); pg.position.set(0, -.15, .24); pg.scale.set(.85, 1, 1); cou.add(pg);

  const leo = [lx, 0, -1.06]; o.jambes("assis", leo, { avance: .4 }); mesh(box(.42, .48, .42), "#e2654a", lx, .25, leo[2], scene);
  return {
    leo, nuit: false,
    update(t, { etat }) {
      const n = etat.nom, a = t - etat.t;
      dc.forEach(([x, d, z, v, f], i) => { const u = t - d, y = Math.max(.02, 2.9 - u * v); E.set(y > .03 ? t * 3 + f : -Math.PI / 2, y > .03 ? t * 2 + f : 0, f); Q.setFromEuler(E); vp.set(x + (y > .03 ? Math.sin(t * 2 + f) * .06 : 0), u < 0 ? 9 : y, z); vs.set(1, 1, 1); W.compose(vp, Q, vs); con.setMatrixAt(i, W); }); con.instanceMatrix.needsUpdate = true;
      R.forEach((r, i) => {
        const la = n === "" ? (r.dodo ? 1 : 0) : n === "eux" ? (r.dodo ? 1 : backOut(clamp((a - r.d) / .35))) : 1 - easeOut(clamp((a - r.d * .6) / .25));
        const vif = n === "eux" && a > r.d, w = vif ? Math.sin(t * 7 + r.p) : 0, s = Math.max(0, la) * r.s;
        E.set(0, r.ry + (vif ? Math.sin(t * 1.1 + r.p) * .25 : 0), w * .1); Q.setFromEuler(E); vp.set(r.x, r.y + Math.abs(w) * .014 * r.s, r.z); vs.set(s, s, s); W.compose(vp, Q, vs);
        const faim = 1 - ((t * .55 + r.p) % 1) * .72;                                     // la page rétrécit, puis il en prend une autre
        for (const [m, x, y, z, quoi] of P) {
          const e = quoi === "page" ? (vif ? faim : 0) : quoi === "oeil" && !vif ? .16 : 1;
          vp.set(x, y - (quoi === "page" ? (1 - faim) * .06 : 0), z); vs.set(quoi === "page" && !vif ? 0 : 1, e, 1); LM.compose(vp, q0, vs); Z.multiplyMatrices(W, LM); m.setMatrixAt(i, Z);
        }
      });
      P.forEach(([m]) => { m.instanceMatrix.needsUpdate = true; });
      const c = n === "eux" ? backOut(clamp((a - .5) / .35)) : n === "partis" ? 1 - easeOut(clamp(a / .3)) : 0;
      cou.visible = c > .01; cou.scale.setScalar(.62 * Math.max(0, c)); cou.position.set(.33, ty + .125 + Math.abs(Math.sin(t * 3)) * .012, -.36); cou.rotation.set(0, -.3 + Math.sin(t * 1.4) * .1, Math.sin(t * 2.6) * .05);
      const f2 = 1 - ((t * .4) % 1) * .6; pg.scale.y = f2 * .8; pg.position.y = -.15 - (1 - f2) * .06;
    },
    surf: { x0: -.94, x1: .68, z0: -.72, z1: -.12, y: ty + .004 },
    spots: { home: [.54, 1.52, -.68], near: [.3, 1.33, -.3] },
    shots: {
      leo_hook: (C, H) => ({ p0: V(H.x + .24, H.y + .16, H.z + 3.0), p1: V(H.x + .2, H.y + .1, H.z + 2.5), c0: V(H.x - .07, H.y + .03, H.z), c1: V(H.x - .07, H.y - .02, H.z) }),
      // la révélation : la pièce entière, envahie
      invasion: () => ({ p0: V(.34, 2.05, 2.75), p1: V(.42, 2.35, 3.4), c0: V(.04, .95, -.55), c1: V(.02, .84, -.45) }),
      // le cousin, de près
      cousin: () => ({ p0: V(-.02, .99, .4), p1: V(.03, .98, .3), c0: V(.35, .865, -.36), c1: V(.35, .86, -.36) }),
    },
    desk: { hA: [.26, .79, .46], hB: [-.26, .79, .46], pA: [1, -.7, -.1], pB: [-1, -.7, -.1], lean: .02 },
    type: { hA: [.02, .8, .5], hB: [-.2, .8, .5], head: [.22, -.04, 0], lean: .08 },
    poses: {
      fete: { hA: [.36, 1.5, .16], hB: [-.36, 1.52, .16], pA: [1, -.6, -.1], pB: [-1, -.6, -.1], head: [-.08, 0, .03], lookC: .1, brow: -.14, browY: .016, smile: 1, sway: .6 },
      // il remonte les pieds, l'air inquiet
      serre: { hA: [.12, 1.08, .27], hB: [-.12, 1.06, .27], pA: [1, -1, .3], pB: [-1, -1, .3], head: [.1, .1, .04], lookC: .1, brow: .38, browY: .028, yeux: .6, o: .5, shake: .5 },
    },
  };
}
