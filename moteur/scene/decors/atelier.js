// Décor « atelier » (épisode 21, technique) : petit matin dans un atelier de peintre. Le site est tout blanc, alors Léo le repeint sur une toile.
// États : "" la toile est blanche · "couleurs" : la toile montre le site, en couleurs · "neige" : il se met à neiger dans l'atelier.
import outils from "./_outils.js";

export default function atelier(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, rnd, lerp, clamp, easeOut, head, arms, leo: corps } = k;
  const o = outils(k), lx = -.15, by = .93;
  scene.background = new THREE.Color("#dfeaf2");
  scene.fog = new THREE.Fog("#e6eef4", 9, 24);
  renderer.toneMappingExposure = 1.08;
  scene.add(new THREE.HemisphereLight("#f6fbff", "#8a7468", 1.35));
  o.soleil("#fff3dc", 2.4, [2.7, 3.4, 2.1], [-.1, .9, -1.0], { champ: 2.8 });
  const face = new THREE.DirectionalLight("#e9f2ff", .75); face.position.set(-1.6, 1.9, 4); scene.add(face);

  // la pièce : murs bleu canard, grande verrière à droite, ciel pâle du matin
  const fen = { x0: .42, x1: 1.62, y0: .95, y1: 2.55 };
  o.ciel([[0, "#a9cbe6"], [.5, "#dcebf5"], [.7, "#fff0dc"], [1, "#ffe0bd"]]); o.disque("#fffbe9", .75, 4.3, 3.0, -13.6);
  o.ville({ couleurs: ["#b9c6d6", "#c9d3df", "#adbccd"], allumees: .12, lumiere: "#fff0c2", z: -7, y: -1.2, haut: [1.6, 2.9] });
  o.piece({ mur: "#2f7d86", murG: "#2a6f78", sol: "#b98a62", gauche: -1.75, haut: 3.3, z: -1.9, fen });
  o.chassis(fen, -1.9, { nx: 3, ny: 4, color: "#22333b", ep: .035 });
  o.rayon([.5, 2.4, -1.8], [1.6, 2.4, -1.8], [.9, .02, .6], [-.5, .02, .6], "#fff2d0", .1);
  for (let i = 0; i < 9; i++) mesh(box(12, .006, .012), "#9c7250", 0, .004, -1.6 + i * .42, scene).castShadow = false;

  // taches de peinture au sol et au mur, toiles colorées accrochées, étagère de pots
  const pal = ["#e2473b", "#ffd23f", "#3fa4e6", "#5ce1b9", "#f2843f", "#ff8fb1", "#7b4fe0"];
  for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(new THREE.CircleGeometry(.025 + rnd() * .06, 9), o.lum(pal[i % 7], { fog: true })); m.rotation.x = -Math.PI / 2; m.position.set(-1.4 + rnd() * 2.6, .009 + i * .0002, -1.3 + rnd() * 2.2); m.scale.y = .6 + rnd() * .8; scene.add(m); }
  const art = (x, y, w, h, f) => o.cadre(x, y, -1.8, w, h, f, { bois: "#f2e4cf", bord: .02 });
  art(-1.28, 2.42, .42, .42, (g, w, h) => { g.fillStyle = "#ffd98a"; g.fillRect(0, 0, w, h); g.fillStyle = "#e2473b"; g.beginPath(); g.arc(w * .4, h * .45, w * .26, 0, 7); g.fill(); g.fillStyle = "#3b2f6b"; g.fillRect(w * .5, h * .5, w * .36, h * .32); });
  art(-.02, 2.62, .5, .34, (g, w, h) => { g.fillStyle = "#c9b3ea"; g.fillRect(0, 0, w, h); g.fillStyle = "#f2843f"; g.beginPath(); g.moveTo(w * .1, h * .9); g.lineTo(w * .45, h * .2); g.lineTo(w * .8, h * .9); g.fill(); });
  mesh(box(.78, .04, .24), "#f2e4cf", .02, .86, -1.74, scene); for (let i = 0; i < 6; i++) { mesh(o.cyl(.05, .05, .11, 10), "#d9dde6", -.28 + i * .12, .935, -1.72, scene); mesh(o.cyl(.046, .046, .012, 10), pal[i], -.28 + i * .12, .994, -1.72, scene); }

  // le chevalet et la grande toile, derrière lui
  const tx0 = -.5, ty0 = 1.5, TW = 1.2, TH = .98, tz = -1.52, bois = "#a9764a";
  for (const s of [-1, 1]) { const p = mesh(box(.05, 2.25, .04), bois, tx0 + s * .4, 1.08, tz - .06, scene); p.rotation.z = s * .07; } mesh(box(1.1, .06, .1), bois, tx0, ty0 - TH / 2 - .03, tz, scene); mesh(box(.12, .08, .1), bois, tx0, ty0 + TH / 2 + .03, tz, scene);
  mesh(box(TW + .03, TH + .03, .035), "#cfd6dc", tx0, ty0, tz, scene);
  const toile = f => { const tx = o.toile(1200, 980, f), m = new THREE.Mesh(new THREE.PlaneGeometry(TW, TH), new THREE.MeshStandardMaterial({ roughness: .95, map: tx, emissive: "#ffffff", emissiveMap: tx, emissiveIntensity: .42 })); m.position.set(tx0, ty0, tz + .02); m.receiveShadow = true; scene.add(m); return m; };
  const blanche = toile((g, w, h) => { g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h); g.lineCap = "round"; g.strokeStyle = "#3fa4e6"; g.lineWidth = 26; g.beginPath(); g.moveTo(90, 120); g.quadraticCurveTo(220, 90, 350, 128); g.stroke(); g.strokeStyle = "#f2843f"; g.lineWidth = 20; g.strokeRect(100, 210, 190, 110); });
  const peinte = toile((g, w, h) => {
    g.fillStyle = "#fff6e6"; g.fillRect(0, 0, w, h); g.fillStyle = "#7b4fe0"; g.fillRect(0, 0, w, 170); g.fillStyle = "#fff"; g.font = "900 100px 'Segoe UI Black', sans-serif"; g.fillText("MON SITE", 44, 120);
    g.fillStyle = "#ffd23f"; g.beginPath(); g.arc(w - 120, 86, 56, 0, 7); g.fill();
    [["#e2473b", 44], ["#3fa4e6", 334], ["#5ce1b9", 624], ["#ffd23f", 914]].forEach(([c, x]) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, 230, 262, 330, 40); g.fill(); g.fillStyle = "rgba(255,255,255,.85)"; g.beginPath(); g.arc(x + 131, 395, 74, 0, 7); g.fill(); });
    g.fillStyle = "#f2843f"; g.beginPath(); g.roundRect(44, 640, 560, 220, 60); g.fill(); g.fillStyle = "#1b1320"; g.textAlign = "center"; g.font = "900 108px 'Segoe UI Black', sans-serif"; g.fillText("ACHETER", 324, 790);
  });

  // la table : tubes, pot de pinceaux, ordinateur à l'écran tout blanc
  mesh(box(1.6, .05, .62), "#e8d9c4", -.12, by - .025, -.42, scene); for (const x of [-.84, .6]) for (const z of [-.66, -.18]) mesh(box(.055, by, .055), "#cdb899", x, by / 2, z, scene);
  o.ordi(-.2, by, -.42, { ry: Math.PI + .1, ouv: .38, w: .38 }); const lueur = o.lampe("#ffffff", .35, 1.3, [-.2, by + .3, -.62]);
  const pot = o.groupe(-.68, by, -.46); mesh(o.cyl(.07, .062, .15, 12), "#f2843f", 0, .075, 0, pot); for (let i = 0; i < 6; i++) { const a = i * 1.05, p = o.groupe(Math.cos(a) * .03, .13, Math.sin(a) * .03, pot); p.rotation.set(Math.sin(a) * .3, 0, -Math.cos(a) * .3); mesh(o.cyl(.007, .007, .22, 5), "#d9b98a", 0, .09, 0, p); mesh(o.ico(.02, 0), pal[i], 0, .21, 0, p).scale.y = 1.5; }
  for (let i = 0; i < 4; i++) { const c = o.groupe(.2 + (i % 2) * .14, by + .02, -.5 + Math.floor(i / 2) * .16); c.rotation.y = i * .7; const a = mesh(o.cyl(.02, .024, .12, 8), pal[i + 2], 0, 0, 0, c); a.rotation.x = Math.PI / 2; const b = mesh(o.cyl(.01, .012, .025, 6), "#fffaf0", 0, 0, .07, c); b.rotation.x = Math.PI / 2; }

  // Léo : béret, pinceau, palette, quelques taches
  const ber = o.groupe(-.03, .2, -.01, head); ber.rotation.set(-.12, 0, .2); const bm = mat("#e2473b", { roughness: .9 }); const b1 = mesh(new THREE.SphereGeometry(.262, 14, 8), bm, 0, .05, 0, ber); b1.scale.set(1.06, .36, 1.04); mesh(o.cyl(.212, .222, .05, 16), "#a92f27", 0, -.015, .0, ber); mesh(o.cyl(.012, .016, .05, 6), bm, .02, .155, 0, ber);
  const pin = o.groupe(0, .01, .02, arms[1].hand); pin.rotation.set(-.9, 0, .75); mesh(o.cyl(.009, .012, .3, 6), "#d9b98a", 0, .1, 0, pin); mesh(o.cyl(.016, .016, .04, 8), "#c9cfdd", 0, .26, 0, pin); mesh(o.ico(.026, 1), "#3fa4e6", 0, .305, 0, pin).scale.y = 1.7;
  const pale = o.groupe(0, .03, .05, arms[0].hand); pale.rotation.set(1.05, .1, .25); const pd = mesh(o.cyl(.16, .16, .014, 18), "#d9a86a", 0, 0, 0, pale); pd.scale.z = .72; for (let i = 0; i < 6; i++) mesh(o.ico(.026, 1), pal[i], Math.cos(i * .95 + .4) * .1, .012, Math.sin(i * .95 + .4) * .068, pale).scale.y = .45;
  for (const [x, y, z, c, r] of [[-.1, .95, .236, 1, .026], [.07, .78, .236, 2, .034], [-.04, .66, .226, 0, .022], [.12, 1.0, .225, 3, .018]]) { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 8), o.lum(pal[c])); m.position.set(x, y, z); corps.add(m); }

  // la neige, dans l'atelier
  const avant = scene.children.length, neige = o.neige({ x0: -1.4, x1: 1.3, y0: 0, y1: 3.1, z0: -1.75, z1: -.5, n: 360, v: .7, r: .0125 }), flocons = scene.children[avant];
  const tasN = o.groupe(0, .115, 0, ber); const tn = mesh(new THREE.SphereGeometry(.2, 12, 6, 0, 6.2832, 0, Math.PI / 2), o.lum("#ffffff"), 0, 0, 0, tasN); tn.scale.set(1, .42, 1);
  const bords = [mesh(box(TW + .06, .05, .07), o.lum("#ffffff"), tx0, ty0 + TH / 2 + .035, tz, scene), mesh(box(1.58, .02, .6), o.lum("#f6fbff"), -.12, by + .002, -.42, scene)]; bords.forEach(b => { b.castShadow = false; });

  const leo = [lx, .36, -1.06]; o.jambes("debout", leo);
  return {
    leo, nuit: false,
    update(t, { etat, pose }) {
      const n = etat.nom, a = t - etat.t, coul = n !== "", ne = n === "neige";
      blanche.visible = !coul; peinte.visible = coul; lueur.intensity = coul ? .15 : .35;
      flocons.visible = ne; if (ne) neige(t);
      const f = ne ? easeOut(clamp(a / 2.4)) : 0; tasN.visible = ne; tasN.scale.set(.5 + f * .5, Math.max(.02, f), .5 + f * .5); bords.forEach((b, i) => { b.visible = ne; b.scale.y = i ? 1 : Math.max(.05, f); if (i) { b.material.transparent = true; b.material.opacity = f * .75; } });
      pin.visible = pale.visible = n === "";
    },
    surf: { x0: -.9, x1: .66, z0: -.72, z1: -.12, y: by + .006 },
    spots: { home: [.57, 1.86, -.68], near: [.34, 1.66, -.3] },
    shots: {
      // ouverture : la grande toile blanche, le béret, la palette, sous le titre
      leo_hook: (C, H) => ({ p0: V(H.x + .14, H.y + .18, H.z + 3.15), p1: V(H.x + .1, H.y + .1, H.z + 2.65), c0: V(H.x - .12, H.y + .0, H.z), c1: V(H.x - .12, H.y - .04, H.z) }),
      // le site revenu, peint sur la toile
      tableau: (C, H) => ({ p0: V(H.x - .2, H.y + .02, H.z + 2.7), p1: V(H.x - .24, H.y, H.z + 2.45), c0: V(H.x - .32, H.y - .12, H.z - .2), c1: V(H.x - .34, H.y - .13, H.z - .2) }),
      // « je le repeins » : la toile et son premier coup de pinceau
      toile: (C, H) => ({ p0: V(H.x - .02, H.y - .02, H.z + 2.15), p1: V(H.x - .1, H.y - .04, H.z + 1.85), c0: V(H.x - .26, H.y - .13, H.z - .1), c1: V(H.x - .3, H.y - .14, H.z - .1) }),
    },
    desk: { hA: [.28, .7, .42], hB: [-.28, .7, .42], pA: [1, -.5, -.3], pB: [-1, -.5, -.3] },
    type: { hA: [.02, .71, .48], hB: [-.2, .71, .48], pA: [1, -.8, 0], pB: [-1, -.8, 0], head: [.22, -.06, 0], lean: .12 },
    poses: {
      // ouverture : le pinceau levé vers la toile, la palette contre lui
      peint: { hB: [-.5, 1.2, .04], pB: [-1, -.6, -.2], hA: [.2, .93, .34], pA: [1, -1, .1], head: [.02, -.1, -.04], lookC: .1, brow: .36, browY: .022, yeux: .25, o: .45 },
    },
  };
}
