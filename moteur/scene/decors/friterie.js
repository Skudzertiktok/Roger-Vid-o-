// Décor « friterie » (épisode 19, humour) : plein midi au bord de la mer. Léo derrière son comptoir, une montagne de frites, une mouette, zéro client.
// États : "" elle picore · "suspect" : la mouette regarde ailleurs · "commandes" : cornets prêts, la montagne a fondu · "aveu" : il tient un cornet.
import outils from "./_outils.js";

export default function friterie(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, rnd, lerp, clamp, easeOut, placeSeg, leo: corps, head, arms } = k;
  const o = outils(k), lx = -.15, by = .95;
  scene.background = new THREE.Color("#8fd6ff");
  scene.fog = new THREE.Fog("#dff4ff", 14, 44);
  renderer.toneMappingExposure = 1.1;
  scene.add(new THREE.HemisphereLight("#eef9ff", "#e6b983", 1.5));
  o.soleil("#fff2cf", 2.5, [-2.4, 3.9, 3.0], [-.1, .9, -1.0], { champ: 3 });
  const face = new THREE.DirectionalLight("#fff4e6", .6); face.position.set(1.6, 1.8, 4); scene.add(face);
  const contre = new THREE.DirectionalLight("#ffe6b0", 1.1); contre.position.set(1.6, 2.8, -5); scene.add(contre);

  // ciel, soleil, mer, sable
  o.ciel([[0, "#1f95e6"], [.45, "#6cc6f7"], [.6, "#cdefff"], [.66, "#f4fbff"], [1, "#fff4d8"]]);
  o.disque("#fffbe0", .62, 2.1, 6.2); o.disque("#fff3b8", 1.25, 2.1, 6.2, -13.7, { transparent: true, opacity: .4 });
  o.nuage(-2.4, 4.9, -12.8, .85); o.nuage(.9, 5.7, -13, .6); o.nuage(3.6, 4.2, -12.9, .7);
  const sol = (w, d, c, x, y, z) => { const p = mesh(new THREE.PlaneGeometry(w, d), c, x, y, z, scene); p.rotation.x = -Math.PI / 2; return p; };
  sol(30, 12, "#f3d59a", 0, -.03, 1); sol(40, 9.4, mat("#22a9bd", { roughness: .35 }), 0, -.035, -9.4); sol(40, 1.2, mat("#63d0d3", { roughness: .4 }), 0, -.032, -5.1);
  const ecume = Array.from({ length: 5 }, (_, i) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(30, .07 + i * .015), o.lum("#ffffff", { transparent: true, opacity: .85 })); p.rotation.x = -Math.PI / 2; p.position.set(0, -.025, -4.6 - i * 1.15); scene.add(p); return p; });
  // plage vide : parasols, transats, château de sable, voilier
  const parasol = (x, z, c, s = 1) => { const g = o.groupe(x, 0, z); mesh(o.cyl(.02, .02, 1.7, 6), "#fffaf0", 0, .85, 0, g); for (let i = 0; i < 8; i++) { const p = new THREE.Mesh(new THREE.ConeGeometry(.78, .42, 3, 1, true, i * Math.PI / 4, Math.PI / 4), mat(i % 2 ? "#fffaf0" : c, { side: THREE.DoubleSide })); p.position.y = 1.72; p.castShadow = true; g.add(p); } g.scale.setScalar(s); g.rotation.z = .1; };
  parasol(-1.25, -3.6, "#e2473b"); parasol(1.5, -3.9, "#2b8a8f", .95);
  const transat = (x, z, ry, c) => { const g = o.groupe(x, 0, z); g.rotation.y = ry; const a = mesh(box(.42, .03, .62), c, 0, .24, .1, g); a.rotation.x = -.06; const d = mesh(box(.42, .03, .6), c, 0, .46, -.4, g); d.rotation.x = 1.0; for (const s of [-.2, .2]) for (const zz of [-.15, .36]) mesh(box(.03, .24, .03), "#a9764a", s, .12, zz, g); };
  transat(-.72, -3.35, .25, "#7fc4ff"); transat(.95, -3.2, -.3, "#ffd166");
  for (const [x, y, h] of [[0, 0, .2], [-.13, 0, .15], [.13, 0, .15], [0, .2, .12]]) mesh(o.cyl(.055, .075, h, 8), "#e6bd78", .28 + x, y + h / 2, -2.9, scene);
  const voile = o.groupe(1.9, -.02, -11.5); mesh(box(.7, .14, .2), "#fffaf0", 0, .07, 0, voile); const v1 = mesh(new THREE.ConeGeometry(.4, 1.15, 3), "#ff9f5a", 0, .75, 0, voile); v1.scale.z = .08;
  const vols = Array.from({ length: 4 }, (_, i) => { const g = o.groupe(); const a = [-1, 1].map(s => { const w = groupeAile(g, s); return w; }); g.userData = { a, x: -2 + i * 1.3, y: 3.2 + (i % 3) * .55, p: i * 1.7 }; g.scale.setScalar(.8 + (i % 2) * .3); return g; });
  function groupeAile(g, s) { const w = o.groupe(0, 0, 0, g), m = new THREE.Mesh(box(.3, .012, .07), o.lum("#ffffff", { fog: false })); m.position.x = s * .15; w.add(m); return w; }

  // la baraque : poteaux, toile rayée, comptoir rouge et blanc
  for (const x of [-1.08, .98]) { const p = mesh(box(.07, 2.7, .07), "#fffaf0", x, 1.35, -.16, scene); p.castShadow = false; }
  const raies = []; for (let i = 0; i < 13; i++) { const c = i % 2 ? "#fffaf0" : "#e2473b"; const b = mesh(box(.17, .26, .03), c, -1.07 + i * .17, 2.63, -.1, scene); raies.push(b); const r = mesh(o.cyl(.085, .085, .03, 12), c, -1.07 + i * .17, 2.5, -.1, scene); r.rotation.x = Math.PI / 2; b.castShadow = r.castShadow = false; }
  mesh(box(2.3, .05, .64), "#fffaf0", -.05, by - .025, -.42, scene);
  for (let i = 0; i < 13; i++) mesh(box(.172, by - .06, .04), i % 2 ? "#fffaf0" : "#e2473b", -1.08 + i * .172, (by - .06) / 2, -.16, scene);
  const en = new THREE.Mesh(new THREE.PlaneGeometry(1.05, .34), new THREE.MeshStandardMaterial({ roughness: .9, map: o.toile(1050, 340, (g, w, h) => { g.fillStyle = "#ffd23f"; g.fillRect(0, 0, w, h); g.strokeStyle = "#1b1320"; g.lineWidth = 22; g.strokeRect(11, 11, w - 22, h - 22); g.fillStyle = "#1b1320"; g.textAlign = "center"; g.font = "900 220px 'Segoe UI Black', sans-serif"; g.fillText("FRITES", w / 2, 246); }) })); en.position.set(-.1, .5, -.135); scene.add(en);

  // l'enseigne lumineuse : OUVERT
  const ens = o.groupe(.05, by, -.28); ens.rotation.y = -.05; ens.scale.setScalar(.88); mesh(box(.5, .26, .06), "#1f3a3a", 0, .17, 0, ens); for (const s of [-.18, .18]) mesh(box(.03, .05, .1), "#1f3a3a", s, .02, 0, ens);
  const ouv = new THREE.Mesh(new THREE.PlaneGeometry(.46, .22), new THREE.MeshBasicMaterial({ map: o.toile(690, 330, (g, w, h) => { g.fillStyle = "#12b76a"; g.fillRect(0, 0, w, h); g.strokeStyle = "#eafff3"; g.lineWidth = 16; g.strokeRect(18, 18, w - 36, h - 36); g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "900 152px 'Segoe UI Black', sans-serif"; g.fillText("OUVERT", w / 2, 220); }) })); ouv.position.set(0, .17, .032); ens.add(ouv); o.lampe("#5dffb0", .5, 1.1, [.13, by + .25, -.1]);

  // la montagne de frites (une par une)
  const R = .27, H = .46, tas = o.groupe(-.7, by, -.43), cf = ["#ffd65c", "#ffc94a", "#f2b63c", "#ffe08a", "#eda93a"].map(c => new THREE.Color(c));
  mesh(o.cyl(.3, .27, .035, 18), "#c9cfdd", 0, .018, 0, tas); mesh(new THREE.ConeGeometry(R * .86, H * .93, 14), "#eda93a", 0, H * .46 + .03, 0, tas);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), U = V(1, 1, 1), P = V(0, 0, 0);
  const seme = (n, parent, place, g = box(.015, .015, .1)) => { const m = new THREE.InstancedMesh(g, mat("#ffffff", { roughness: .7 }), n); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; for (let i = 0; i < n; i++) { place(i); Q.setFromEuler(E); M.compose(P, Q, U); m.setMatrixAt(i, M); m.setColorAt(i, cf[i % 5]); } parent.add(m); return m; };
  seme(560, tas, () => { const h = 1 - Math.sqrt(rnd()), a = rnd() * 6.283, r = R * (1 - h) * (.86 + rnd() * .2); P.set(Math.cos(a) * r, .04 + h * H, Math.sin(a) * r); E.set((rnd() - .5) * 1.5, a + (rnd() - .5) * 2.4, (rnd() - .5) * 1.4); });
  seme(26, scene, () => { P.set(-1.0 + rnd() * .75, by + .009, -.2 - rnd() * .12); E.set(0, rnd() * 3.1, 0); });

  // cornets
  const cornet = (parent, x, y, z, s = 1) => { const g = o.groupe(x, y, z, parent), c = mesh(new THREE.ConeGeometry(.056, .17, 10, 1, true), mat("#fffaf0", { side: THREE.DoubleSide }), 0, 0, 0, g); c.rotation.x = Math.PI; for (let i = 0; i < 3; i++) { const b = mesh(o.cyl(.05 - i * .015, .043 - i * .015, .016, 10), "#e2473b", 0, .05 - i * .045, 0, g); b.castShadow = false; } for (let i = 0; i < 9; i++) { const a = i * 2.4, f = mesh(box(.013, .12, .013), cf[i % 5].getStyle(), Math.cos(a) * .028, .1 + (i % 3) * .012, Math.sin(a) * .028, g); f.rotation.set(Math.sin(a) * .25, 0, -Math.cos(a) * .25); } g.scale.setScalar(s); return g; };
  const prets = o.groupe(-.66, by, -.18); for (let i = 0; i < 4; i++) cornet(prets, -.21 + i * .14, .1, 0, 1.1); mesh(box(.6, .06, .13), "#a9764a", 0, .03, 0, prets);
  const enMain = cornet(arms[0].hand, .005, .06, .045, 1.1);

  // la mouette, sur le tas
  const mo = o.groupe(-.7, by + H, -.43); mo.scale.setScalar(1.2); mo.rotation.y = .38; const bl = mat("#fffdf8"), gr = mat("#9aabc2"), no = mat("#2b2836"), ja = mat("#ffb52e");
  mesh(o.ico(.1, 1), bl, 0, .12, 0, mo).scale.set(.82, .86, 1.45); for (const s of [-1, 1]) { const a = mesh(o.ico(.085, 1), gr, s * .07, .135, -.03, mo); a.scale.set(.32, .68, 1.6); a.rotation.y = s * .08; const b = mesh(box(.02, .03, .1), no, s * .05, .13, -.17, mo); b.rotation.x = .12; mesh(o.cyl(.008, .008, .06, 5), ja, s * .03, .025, .0, mo); mesh(box(.045, .008, .06), ja, s * .03, .0, .02, mo); }
  const te = o.groupe(0, .2, .105, mo); mesh(o.ico(.05, 1), bl, 0, -.035, -.012, te).scale.y = 1.3; mesh(o.ico(.056, 1), bl, 0, .028, 0, te);
  const be = mesh(new THREE.ConeGeometry(.019, .085, 5), ja, 0, .018, .085, te); be.rotation.x = Math.PI / 2 + .12; mesh(o.ico(.008, 0), "#e2473b", 0, .004, .1, te);
  const yo = [-1, 1].map(s => { const e = new THREE.Mesh(o.ico(.0115, 1), o.lum("#1b1320")); e.position.set(s * .044, .04, .03); te.add(e); const b = mesh(box(.034, .008, .012), gr, s * .041, .058, .036, te); b.rotation.set(0, s * .6, s * -.38); return e; });
  const frb = mesh(box(.015, .015, .13), "#ffd65c", 0, -.004, .115, te); frb.rotation.y = Math.PI / 2 - .25;

  // Léo : calot de papier et tablier (le pull violet reste visible)
  const cal = o.groupe(.01, .29, .035, head); cal.rotation.set(.06, 0, -.12); const cb = mesh(box(.2, .105, .34), "#fffaf0", 0, .01, 0, cal); cb.scale.x = 1; mesh(box(.206, .03, .346), "#e2473b", 0, -.025, 0, cal); const cp = mesh(new THREE.ConeGeometry(.13, .05, 4), "#fffaf0", 0, .075, 0, cal); cp.rotation.y = Math.PI / 4; cp.scale.set(.78, 1, 1.75);
  const tab = new THREE.Mesh(new THREE.CylinderGeometry(.254, .236, .42, 8, 1, true, -.72, 1.44), mat("#fffaf0", { side: THREE.DoubleSide })); tab.position.set(0, .77, .004); tab.castShadow = tab.receiveShadow = true; corps.add(tab);
  for (const s of [-1, 1]) { const b = mesh(box(.03, .24, .012), "#fffaf0", s * .1, 1.07, .222, corps); b.rotation.set(-.14, 0, s * -.3); }
  const po = new THREE.Mesh(new THREE.CircleGeometry(.075, 18), o.lum("#e2473b")); po.position.set(0, .83, .262); po.rotation.x = -.03; corps.add(po); for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(box(.012, .075, .006), o.lum("#ffd65c")); f.position.set(-.03 + i * .02, .845, .268); f.rotation.z = .25 - i * .16; corps.add(f); }

  const leo = [lx, .36, -1.1]; o.jambes("debout", leo);
  return {
    leo, nuit: false,
    update(t, { etat }) {
      const n = etat.nom, a = t - etat.t, fini = n === "commandes" || n === "aveu";
      ecume.forEach((p, i) => { p.position.z = -4.6 - i * 1.15 + Math.sin(t * .8 + i * 1.3) * .16; p.material.opacity = .55 + .3 * Math.sin(t * .8 + i * 1.3 + 1); });
      voile.position.x = 1.9 - t * .012; voile.rotation.z = Math.sin(t * .9) * .04;
      vols.forEach(g => { const { a: ai, x, y, p } = g.userData; g.position.set(((x + t * .22 + 4) % 7) - 3.5, y + Math.sin(t * .7 + p) * .15, -9); ai.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (.28 + .42 * Math.sin(t * 5 + p)); }); });
      const fo = n === "commandes" ? easeOut(clamp(a / .5)) : fini ? 1 : 0; tas.scale.set(1 - fo * .25, 1 - fo * .55, 1 - fo * .25); prets.visible = fini; prets.scale.setScalar(n === "commandes" ? .4 + .6 * easeOut(clamp(a / .3)) : 1); enMain.visible = n === "aveu";
      ouv.material.color.setScalar(.94 + .06 * Math.sin(t * 9));
      // elle picore ; quand on l'accuse, elle regarde ailleurs, la frite au bec
      const c = t % 2.7, pic = n === "suspect" ? 0 : Math.max(0, Math.sin(clamp(c / .55) * Math.PI)), su = n === "suspect" ? easeOut(clamp((a - .15) / .35)) : 0;
      te.rotation.set(pic * 1.15 - su * .3, lerp(Math.sin(t * .6) * .35 - .3, -1.5, su), 0); te.position.y = .2 - pic * .05 + su * .03; te.position.z = .105 + pic * .05;
      frb.visible = pic < .2; yo.forEach(e => { e.scale.y = (t + .5) % 3.1 < .12 ? .15 : 1; }); mo.position.y = by + H * tas.scale.y + Math.abs(Math.sin(t * 1.3)) * .006;
    },
    surf: { x0: -1.15, x1: 1.0, z0: -.74, z1: -.1, y: by + .006 },
    spots: { home: [.56, 1.86, -.7], near: [.34, 1.66, -.32] },
    shots: {
      // ouverture : la toile rayée, la montagne de frites, la mouette et l'enseigne, sous le titre
      leo_hook: (C, h) => ({ p0: V(h.x + .16, h.y + .2, h.z + 3.35), p1: V(h.x + .12, h.y + .14, h.z + 2.9), c0: V(h.x - .07, h.y - .06, h.z), c1: V(h.x - .08, h.y - .1, h.z) }),
      // la suspecte, de près
      mouette: () => ({ p0: V(-.42, 1.74, .95), p1: V(-.47, 1.72, .78), c0: V(-.66, 1.58, -.43), c1: V(-.67, 1.59, -.43) }),
    },
    desk: { hA: [.3, .71, .43], hB: [-.3, .71, .43], pA: [1, -.5, -.3], pB: [-1, -.5, -.3] },
    type: { hA: [.08, .73, .5], hB: [-.12, .73, .5], pA: [1, -.8, 0], pB: [-1, -.8, 0], head: [.22, -.06, 0], lean: .12 },
    poses: {
      // ouverture : il montre l'enseigne, sans comprendre
      enseigne: { hA: [.36, .92, .46], pA: [1, -1, -.2], hB: [-.3, .72, .1], pB: [-1, .1, -.5], head: [.04, .05, -.05], lookC: .25, brow: .36, browY: .026, yeux: .3, o: .35 },
      // pris sur le fait, le cornet contre lui
      penaud: { hA: [.09, 1.0, .33], pA: [1, -1, .2], hB: [-.3, .72, .1], pB: [-1, .1, -.5], head: [.2, .06, .08], lookC: .15, brow: .4, browY: .022, yeux: .25 },
    },
  };
}
