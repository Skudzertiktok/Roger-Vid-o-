// Décor « jardin » (épisode 15) : le site parle japonais, alors Léo s'y met. Cerisier en fleurs, lanternes, mont Fuji en carton.
// État « nouilles » : il a commandé UN bol de nouilles en japonais… il y en a trente.
import outils from "./_outils.js";

export default function jardin(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, rnd, clamp, lerp, easeOut, backOut, placeSeg, tl, head } = k;
  const o = outils(k), cx = -.15, lz = -1.12;
  scene.background = new THREE.Color("#bfe3f5");
  scene.fog = new THREE.Fog("#f6dfe6", 9, 30);
  renderer.toneMappingExposure = 1.1;
  scene.add(new THREE.HemisphereLight("#fff4f7", "#a3b58c", 1.5));
  o.soleil("#fff0d6", 2.2, [2.4, 3.8, 2.4], [-.1, .5, -1.1], { champ: 3 });
  const face = new THREE.DirectionalLight("#ffe6e0", .95); face.position.set(-1.6, 1.4, 4); scene.add(face);

  // ciel de printemps, collines, herbe
  o.ciel([[.3, "#2f9be6"], [.47, "#6fc6f5"], [.56, "#b9e6fb"], [.63, "#ffe1ea"], [1, "#ffd0dc"]]);
  o.nuage(-1.7, 4.6, -12.6, .8); o.nuage(2.4, 5.2, -12.8, 1); o.nuage(.3, 6.1, -13, .7);
  mesh(new THREE.PlaneGeometry(26, 22), "#8ccf6b", 0, -.02, -5, scene).rotation.x = -Math.PI / 2;
  for (let i = 0; i < 9; i++) { const a = mesh(o.ico(1.1 + rnd() * .5, 1), ["#7fbf7a", "#93cb86", "#6fb27a"][i % 3], -5 + i * 1.25, .35, -10.5 - rnd(), scene); a.castShadow = false; }
  // clôture de bambous
  for (let i = 0; i < 30; i++) { const h = 1.22 + rnd() * .16, x = -3.1 + i * .21, b = mesh(o.cyl(.048, .052, h, 7), ["#c9b45c", "#bda64e", "#d4c170"][i % 3], x, h / 2, -3.6 + Math.sin(i * 1.7) * .02, scene); b.rotation.z = (rnd() - .5) * .02; mesh(o.cyl(.056, .056, .018, 7), "#9c8638", x, h * .42, -3.6, scene); }
  for (const y of [.42, .96]) mesh(box(6.4, .05, .05), "#8a6a2f", -.1, y, -3.53, scene);
  // mont Fuji en carton, tenu au ruban adhésif
  const fuji = o.groupe(.98, 0, -3.1); fuji.rotation.y = -.1;
  const forme = pts => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); return new THREE.ExtrudeGeometry(s, { depth: .04, bevelEnabled: false }); };
  mesh(forme([[-1.15, 0], [-.22, 1.72], [.22, 1.72], [1.15, 0]]), "#6f86c9", 0, 0, 0, fuji);
  mesh(forme([[-.5, 1.2], [-.22, 1.72], [.22, 1.72], [.5, 1.2], [.3, 1.32], [.14, 1.12], [0, 1.3], [-.16, 1.1], [-.3, 1.32]]), "#ffffff", 0, 0, .015, fuji);
  for (const [x, y, r] of [[-.72, .62, .5], [.64, .8, -.6], [.1, .3, .1]]) { const s = mesh(box(.34, .1, .01), "#d8b483", x, y, .062, fuji); s.rotation.z = r; s.castShadow = false; }

  // le cerisier : tronc, branches, boules de fleurs
  const ecorce = mat("#7a5148"), br = (a, b, r0, r1) => { const m = mesh(new THREE.CylinderGeometry(r1, r0, 1, 7), ecorce, 0, 0, 0, scene); placeSeg(m, V(...a), V(...b)); };
  br([-1.35, 0, -2.15], [-1.18, 1.15, -2.1], .15, .11); br([-1.18, 1.12, -2.1], [-.72, 2.02, -1.95], .105, .06); br([-1.18, 1.1, -2.1], [-1.62, 1.95, -2.15], .085, .05); br([-.72, 2.0, -1.95], [.12, 2.44, -1.8], .055, .03);
  const roses = ["#ff9cc2", "#ffb4d2", "#ff86b3", "#ffc9df"].map(c => mat(c, { emissive: c, emissiveIntensity: .3 }));
  for (const [x, y, z, r] of [[-1.65, 2.15, -2.2, .5], [-1.15, 2.5, -2.2, .56], [-.62, 2.36, -2.05, .46], [-.15, 2.62, -1.95, .42], [.34, 2.56, -1.85, .34], [-1.95, 1.75, -2.3, .36], [-.9, 2.85, -2.3, .46], [-1.5, 2.8, -2.4, .44], [-.42, 2.05, -1.95, .22], [.66, 2.46, -1.8, .22]]) {
    const b = mesh(o.ico(r, 1), roses[Math.floor(rnd() * 4)], x, y, z, scene); b.rotation.set(rnd() * 3, rnd() * 3, 0); b.scale.y = .82;
    for (let i = 0; i < 5; i++) { const a = rnd() * 6.28, p = mesh(o.ico(r * .34, 0), roses[(i + 1) % 4], x + Math.cos(a) * r * .8, y + (rnd() - .4) * r * .9, z + Math.sin(a) * r * .7, scene); p.castShadow = false; }
  }
  const petales = o.neige({ x0: -1.6, x1: 1.5, y0: 0, y1: 3, z0: -2.6, z1: -.35, n: 64, v: .34, r: .017, color: "#ffb3d1" });
  for (let i = 0; i < 60; i++) { const p = mesh(new THREE.CircleGeometry(.022 + rnd() * .014, 5), roses[i % 4], -2 + rnd() * 4, .075, -2.4 + rnd() * 2.9, scene); p.rotation.x = -Math.PI / 2; p.castShadow = false; }

  // lanternes en papier, accrochées à la branche
  const lanternes = [[-.5, 1.98, -1.9, "#f2843f"], [.2, 2.12, -1.8, "#e2473b"], [.78, 2.02, -1.8, "#f2843f"]].map(([x, y, z, c], i) => {
    const g = o.groupe(x, y + .26, z); mesh(o.cyl(.004, .004, .34, 4), "#4a3226", 0, -.1, 0, g);
    const l = new THREE.Mesh(new THREE.SphereGeometry(.13, 9, 7), mat(c, { emissive: c, emissiveIntensity: .45 })); l.position.y = -.32; l.scale.y = 1.12; g.add(l);
    for (const s of [-1, 1]) mesh(o.cyl(.055, .055, .022, 9), "#2a2438", 0, -.32 + s * .14, 0, g); mesh(box(.012, .08, .012), "#ffd23f", 0, -.52, 0, g); g.userData.i = i; return g;
  });
  // lanterne de pierre
  { const g = o.groupe(1.22, 0, -2.05), p = mat("#b3adba"); mesh(box(.34, .1, .34), p, 0, .05, 0, g); mesh(o.cyl(.07, .09, .46, 6), p, 0, .32, 0, g); mesh(box(.32, .07, .32), p, 0, .58, 0, g); mesh(box(.22, .2, .22), p, 0, .71, 0, g); const f = new THREE.Mesh(box(.12, .12, .23), o.lum("#ffd98f")); f.position.y = .71; g.add(f); const t = mesh(new THREE.ConeGeometry(.3, .2, 4), p, 0, .91, 0, g); t.rotation.y = Math.PI / 4; mesh(o.ico(.05, 0), p, 0, 1.03, 0, g); }

  // la fontaine en bambou qui bascule (« toc ») : calée sur le bruitage « bambou »
  const toc = tl.events.filter(e => e.type === "sfx" && e.name === "bambou").map(e => e.t), font = o.groupe(.68, 0, -1.12), vb = mat("#a9b04a");
  for (const s of [-1, 1]) mesh(o.cyl(.022, .026, .62, 6), "#8a9138", s * .075, .31, 0, font);
  mesh(o.cyl(.014, .014, .2, 6), "#6f7430", 0, .52, 0, font).rotation.z = Math.PI / 2;
  const tube = o.groupe(0, .52, 0, font); const tb = mesh(o.cyl(.038, .042, .56, 8), vb, 0, 0, .04, tube); tb.rotation.x = Math.PI / 2; mesh(o.cyl(.045, .045, .02, 8), "#8a9138", 0, 0, -.1, tube).rotation.x = Math.PI / 2;
  mesh(o.ico(.14, 0), "#a7a1b0", 0, .24, -.24, font).scale.y = .8; mesh(o.cyl(.22, .18, .16, 9), "#8e8899", 0, .08, .3, font); const eau = mesh(o.cyl(.18, .18, .01, 12), mat("#7fd0f0", { roughness: .2 }), 0, .16, .3, font); eau.castShadow = false;

  // la terrasse, la table basse, les coussins
  for (let i = 0; i < 9; i++) mesh(box(.36, .06, 2.5), i % 2 ? "#d9a673" : "#cf9a66", -1.62 + i * .365, .03, -.85, scene);
  mesh(o.cyl(.4, .42, .1, 12), "#f2843f", cx, .11, lz + .02, scene).scale.z = .85;
  const by = .47, tz = -.6; mesh(box(1.14, .05, .56), "#8a4b38", cx, by - .025, tz, scene); mesh(box(1.02, .06, .46), "#6b3a2d", cx, by - .075, tz, scene);
  for (const x of [-.5, .5]) for (const z of [-.2, .2]) mesh(box(.07, by - .1, .07), "#6b3a2d", cx + x, (by - .1) / 2 + .05, tz + z, scene);
  for (const s of [-1, 1]) { const g = mesh(o.ico(.15, 1), "#2f3560", cx + s * .3, .24, lz + .26, scene); g.scale.set(1.5, .62, .95); g.rotation.y = s * .5; }   // ses genoux, en tailleur
  // sur la table : l'ordinateur, la théière, les cartes de vocabulaire
  const jp = "'Yu Gothic UI', 'Yu Gothic', Meiryo, 'MS Gothic', sans-serif", table = o.groupe();
  o.ordi(cx - .3, by, tz - .02, { ry: Math.PI + .3, ouv: .3, w: .36, parent: table });
  const th = o.groupe(cx + .42, by, tz - .04, table); mesh(o.ico(.075, 1), "#2b8a8f", 0, .06, 0, th).scale.y = .8; mesh(o.cyl(.03, .035, .02, 8), "#237479", 0, .12, 0, th); mesh(o.ico(.014, 0), "#ffd23f", 0, .14, 0, th); const bec = mesh(o.cyl(.011, .018, .08, 6), "#2b8a8f", -.08, .07, 0, th); bec.rotation.z = .9; const anse = mesh(new THREE.TorusGeometry(.055, .009, 5, 12, Math.PI), "#8a6a2f", 0, .105, 0, th); anse.rotation.y = Math.PI / 2 * 0;
  const carte = (x, z, ry, txt, c) => { const g = o.groupe(x, by + .004, z, table); g.rotation.y = ry; mesh(box(.13, .006, .17), "#fffaf0", 0, 0, 0, g); const p = new THREE.Mesh(new THREE.PlaneGeometry(.12, .16), new THREE.MeshStandardMaterial({ roughness: .9, map: o.toile(120, 160, (q, W, H) => { q.fillStyle = "#fffaf0"; q.fillRect(0, 0, W, H); q.fillStyle = c; q.textAlign = "center"; q.font = `900 96px ${jp}`; q.fillText(txt, W / 2, 114); }) })); p.rotation.x = -Math.PI / 2; p.position.y = .0045; g.add(p); };
  carte(cx + .06, tz + .12, .2, "水", "#e2473b"); carte(cx + .22, tz + .14, -.25, "火", "#7b4fe0");
  // le manuel qu'il tient, et le casque pour écouter les leçons
  const livre = o.groupe(), couv = o.toile(260, 340, (q, W, H) => { q.fillStyle = "#e2473b"; q.fillRect(0, 0, W, H); q.fillStyle = "#ffffff"; q.beginPath(); q.arc(W / 2, 122, 78, 0, 7); q.fill(); q.fillStyle = "#e2473b"; q.textAlign = "center"; q.font = `900 104px ${jp}`; q.fillText("あ", W / 2, 160); q.fillStyle = "#fff"; q.font = "900 46px 'Segoe UI Black', sans-serif"; q.fillText("JAPONAIS", W / 2, 254); q.font = "900 34px 'Segoe UI Black', sans-serif"; q.fillText("en 3 jours", W / 2, 304); });
  mesh(box(.25, .33, .03), "#fffaf0", 0, 0, 0, livre); const cv = new THREE.Mesh(new THREE.PlaneGeometry(.26, .34), new THREE.MeshStandardMaterial({ map: couv, roughness: .85 })); cv.position.z = .017; livre.add(cv);
  const arc = new THREE.Mesh(new THREE.TorusGeometry(.262, .018, 6, 18, Math.PI), mat("#2a2438")); arc.position.set(0, .02, -.02); head.add(arc);
  for (const s of [-1, 1]) { const e = mesh(o.cyl(.078, .078, .06, 12), "#f2843f", s * .235, -.01, -.005, head); e.rotation.z = Math.PI / 2; const i = mesh(o.cyl(.05, .05, .07, 12), "#2a2438", s * .24, -.01, -.005, head); i.rotation.z = Math.PI / 2; }

  // ---------- trente bols de nouilles : deux pyramides de dix, dix sur la table ----------
  const bols = o.groupe(), coul = ["#e2473b", "#2a2438", "#f2843f"], vap = [];
  const gBol = new THREE.LatheGeometry([[.0, 0], [.05, 0], [.055, .012], [.095, .06], [.1, .075], [.092, .075]].map(([r, y]) => new THREE.Vector2(r, y)), 12);
  let nb = 0;
  const bol = (x, y, z, s = 1) => {
    const g = o.groupe(x, y, z, bols); g.scale.setScalar(s); g.rotation.y = nb * 1.9; mesh(gBol, mat(coul[nb % 3], { side: THREE.DoubleSide, roughness: .5 }), 0, 0, 0, g);
    mesh(o.cyl(.088, .08, .012, 12), "#ffe08a", 0, .062, 0, g); for (let i = 0; i < 3; i++) { const n = mesh(new THREE.TorusGeometry(.03 + i * .014, .008, 4, 10), "#ffd166", (i - 1) * .014, .07, (i % 2) * .014, g); n.rotation.x = Math.PI / 2; n.castShadow = false; }
    const oe = mesh(o.ico(.026, 1), "#ffffff", .042, .075, .03, g); oe.scale.y = .5; mesh(o.ico(.013, 0), "#f2843f", .042, .085, .03, g); mesh(box(.03, .05, .004), "#2f6b57", -.05, .085, -.02, g).rotation.y = .6;
    if (nb % 3 === 0) vap.push(o.vapeur(0, .09, 0, { n: 3, h: .2, r: .02, opacity: .3, parent: g }));
    nb++; return g;
  };
  for (let i = 0; i < 10; i++) bol(cx - .45 + (i % 5) * .225, by, tz - .13 + Math.floor(i / 5) * .24, 1.02);
  for (const s of [-1, 1]) for (let r = 0; r < 4; r++) bol(cx + s * .47 + Math.sin(r * 2.1 + s) * .012, by + .0 + r * .118 - .41, lz - .16, 1.3).position.y = .06 + r * .15;
  for (let i = 0; i < 12; i++) bol(cx - .44 + (i % 4) * .29 + (Math.floor(i / 4) % 2) * .05, .06, -.08 + Math.floor(i / 4) * .36, 1.25);

  const bag = o.groupe(0, 0, 0, k.arms[0].hand); for (const s of [-1, 1]) { const b = mesh(o.cyl(.006, .009, .3, 5), "#2a2438", -.06, .05, .03 + s * .012, bag); b.rotation.set(0, 0, .95 + s * .05); }
  for (let i = 0; i < 4; i++) mesh(o.cyl(.007, .007, .16 + i * .012, 5), "#ffe08a", -.172 + i * .011, .05, .03 + (i % 2) * .012, bag).castShadow = false;

  const leo = [cx, -.3, lz];
  return {
    leo, nuit: false,
    update(t, { etat, pose }) {
      const n = etat.nom === "nouilles";
      bols.visible = n; table.visible = !n; bag.visible = n && etat.t < t - 2.4 && pose.mache > .3; if (n) vap.forEach(f => f(t));
      petales(t);
      lanternes.forEach(g => { g.rotation.z = Math.sin(t * 1.3 + g.userData.i * 1.4) * .06; });
      // le bambou se remplit doucement, bascule, puis retombe et tape la pierre : toc
      let inc = -.2 + Math.sin(t * .9) * .03;
      for (const q of toc) { const d = t - q; if (d > -.7 && d < -.12) inc = lerp(-.2, .52, easeOut(clamp((d + .7) / .5))); else if (d >= -.12 && d < 0) inc = lerp(.52, -.2, clamp((d + .12) / .12)); else if (d >= 0 && d < .4) inc = -.2 + Math.abs(Math.sin(d * 18)) * .05 * (1 - d / .4); }
      tube.rotation.x = inc;
      // le manuel reste dans sa main gauche tant qu'il étudie
      const p = k.arms[1].hand.position, etudie = t < tl.lines[1].start + .1; livre.visible = etudie;
      if (etudie) { livre.position.set(cx + p.x - .03, leo[1] + p.y + .14, lz + p.z + .05); livre.rotation.set(-.12, .12, .06); }
    },
    surf: { x0: cx - .57, x1: cx + .57, z0: tz - .28, z1: tz + .28, y: by + .004 },
    spots: { home: [.53, 1.2, -.7], near: [.3, 1.02, -.34] },
    shots: {
      leo_hook: (C, H) => ({ p0: V(H.x + .26, H.y + .2, H.z + 2.8), p1: V(H.x + .22, H.y + .14, H.z + 2.4), c0: V(H.x + .02, H.y + .1, H.z), c1: V(H.x + .02, H.y + .05, H.z) }),
      // l'appel à commenter : Claude devant, Léo mange ses nouilles derrière
      fin: () => ({ p0: V(.2, 1.42, 1.9), p1: V(.2, 1.4, 1.72), c0: V(.2, 1.1, -.9), c1: V(.2, 1.1, -.9) }),
      bols: () => ({ p0: V(cx + .3, 1.95, 2.75), p1: V(cx + .26, 1.85, 2.5), c0: V(cx + .14, .74, -.85), c1: V(cx + .14, .74, -.85) }),
    },
    desk: { hA: [.27, .82, .42], hB: [-.27, .82, .42], pA: [1, -.6, -.1], pB: [-1, -.6, -.1] },
    type: { hA: [.0, .82, .44], hB: [-.22, .82, .44], pA: [1, -.8, 0], pB: [-1, -.8, 0], head: [.2, -.1, 0] },
    poses: {
      // ouverture : le manuel dans une main, un doigt levé, très appliqué
      etudie: { hA: [.3, 1.24, .28], pA: [1, -1, 0], hB: [-.27, 1.0, .36], pB: [-1, -.8, -.1], head: [-.03, -.04, .04], lookC: 0, brow: .2, browY: .02, yeux: .15 },
      mange: { hA: [.17, 1.19, .27], pA: [1, -1.1, 0], head: [.04, .05, .03], lookC: 0, brow: -.1, browY: .01, smile: .3, mache: 1 },
      bols: { hA: [.4, 1.02, .3], hB: [-.4, 1.02, .3], pA: [1, -1, -.3], pB: [-1, -1, -.3], head: [.04, 0, 0], lookC: .1, brow: .34, browY: .026, yeux: .4, o: .25 },
    },
  };
}
