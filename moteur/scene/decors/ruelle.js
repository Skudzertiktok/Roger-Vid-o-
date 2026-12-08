// Décor « ruelle » (épisode 10) : petit matin, jour des poubelles. Léo cherche ses mails dans le bac à papier.
// États : "" il fouille · "jours" 2 jours après, il s'y est installé · "camion" le camion arrive puis soulève le bac · "parti" il repart avec.
import outils from "./_outils.js";

export default function ruelle(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, rnd, clamp, lerp, easeInOut, easeOut, tl, leo: LEO, head, arms } = k;
  const o = outils(k), cx = -.15, bz = -1.08, BORD = 1.16;
  scene.background = new THREE.Color("#ffd9b4");
  scene.fog = new THREE.Fog("#ffdfc4", 8, 30);
  renderer.toneMappingExposure = 1.1;
  scene.add(new THREE.HemisphereLight("#fff1e2", "#9a8fb5", 1.45));
  o.soleil("#fff0da", 1.9, [-2.2, 3.6, 2.8], [-.1, .9, -1.1], { champ: 3 });            // de face, pour les visages
  const contre = new THREE.DirectionalLight("#ffb765", 2.1); contre.position.set(1.8, 1.9, -6); scene.add(contre);   // le soleil qui se lève derrière eux

  // ciel du matin, soleil au bout de la rue
  o.ciel([[.3, "#3f9be8"], [.44, "#8fd0f6"], [.54, "#ffe9c9"], [.62, "#ffc184"], [1, "#ff8f5c"]]);
  o.disque("#fff6d8", .95, .75, 3.1); o.disque("#ffe6ad", 1.8, .75, 3.1, -13.7, { transparent: true, opacity: .5 });
  o.nuage(-1.9, 5.1, -12.6, .75, "#fff0e4"); o.nuage(2.6, 5.5, -12.8, .9, "#ffe7d6"); o.nuage(.4, 6.3, -13, .7, "#ffffff");
  for (let i = 0; i < 9; i++) { const a = mesh(o.ico(.75 + rnd() * .4, 1), ["#8a7fb0", "#9c8ab5", "#7f77a8"][i % 3], -4.4 + i * 1.1, .75 + rnd() * .3, -12.4 - rnd(), scene); a.castShadow = false; }

  // la rue, les trottoirs, les maisons de chaque côté
  mesh(new THREE.PlaneGeometry(24, 22), "#b8a7c2", 0, -.02, -6, scene).rotation.x = -Math.PI / 2;
  mesh(new THREE.PlaneGeometry(2.5, 20), "#8f86a6", cx, 0, -5, scene).rotation.x = -Math.PI / 2;
  for (const s of [-1, 1]) mesh(box(.12, .09, 20), "#e7dccb", cx + s * 1.3, .03, -5, scene);
  for (let i = 0; i < 9; i++) { const d = mesh(new THREE.PlaneGeometry(.11, .7), "#f7efe2", cx, .006, -2.6 - i * 1.25, scene); d.rotation.x = -Math.PI / 2; d.castShadow = false; }
  const murs = ["#f2b98f", "#c9b3ea", "#9fd0cb", "#f6d9a0", "#ec9a86", "#b9cfe8"], toits = ["#b4553f", "#7a4f8f", "#c9694a"];
  const vitre = o.lum("#ffe9a8"), vitre2 = mat("#8fb7d6", { roughness: .3 });
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
    const z = -2.7 - i * 2.15, h = 2.1 + ((i * 7 + (s > 0 ? 3 : 0)) % 4) * .28, x = cx + s * 2.62;
    mesh(box(1.7, h, 2.0), murs[(i * 2 + (s > 0 ? 1 : 0)) % 6], x, h / 2, z, scene);
    const t = mesh(new THREE.ConeGeometry(1.5, .95, 4), toits[(i + (s > 0 ? 1 : 0)) % 3], x, h + .46, z, scene); t.rotation.y = Math.PI / 4; t.scale.set(.9, 1, 1.04);
    for (const [dy, dz] of [[.62, -.5], [.62, .5], [1.5, -.5], [1.5, .5]]) {
      if (dy > h - .4) continue;
      const f = new THREE.Mesh(box(.03, .44, .36), (i + dy * 10 + dz * 2) % 3 < 1 ? vitre : vitre2); f.position.set(x - s * .86, dy + .1, z + dz); scene.add(f);
      for (const e of [-1, 1]) mesh(box(.04, .48, .1), "#fff7ea", x - s * .87, dy + .1, z + dz + e * .24, scene).castShadow = false;
    }
  }
  // les bacs des voisins, sortis sur le trottoir
  const petit = (x, z, c, l, ry = 0) => { const g = o.groupe(x, 0, z); g.rotation.y = ry; mesh(box(.42, .78, .44), c, 0, .45, 0, g); const cv = mesh(box(.47, .07, .52), l, 0, .87, .01, g); cv.rotation.x = .08; for (const e of [-1, 1]) mesh(o.cyl(.08, .08, .05, 10), "#2a2438", e * .2, .08, -.2, g).rotation.z = Math.PI / 2; return g; };
  petit(cx + 1.16, -2.75, "#4a4460", "#ffd23f", .12); petit(cx + 1.2, -3.35, "#4a4460", "#4fa57a", -.1); petit(cx - 1.18, -4.9, "#4a4460", "#ffd23f", .2); petit(cx + 1.2, -5.6, "#4a4460", "#f2843f");
  const sac = (x, z, r) => { const s = mesh(o.ico(r, 1), "#3b3352", x, r * .85, z, scene); s.scale.set(1, .92, 1); mesh(new THREE.ConeGeometry(r * .28, r * .5, 5), "#3b3352", x, r * 1.9, z, scene).rotation.x = Math.PI; };
  sac(cx - 1.0, -1.35, .24); sac(cx - 1.3, -1.75, .3); sac(cx + 1.02, -1.75, .22);
  // lampadaire encore allumé
  mesh(o.cyl(.03, .045, 2.7, 6), "#4a4460", cx - 1.42, 1.35, -3.6, scene); mesh(box(.4, .04, .04), "#4a4460", cx - 1.24, 2.68, -3.6, scene);
  const amp = new THREE.Mesh(o.ico(.1, 1), o.lum("#fff0b5")); amp.position.set(cx - 1.06, 2.6, -3.6); scene.add(amp);

  // ---------- le bac à papier, ouvert, avec Léo dedans ----------
  const bac = o.groupe(cx, 0, bz), corps = mat("#2b8a8f", { side: THREE.DoubleSide }), jaune = mat("#ffd23f", { roughness: .6 }), noir = mat("#2a2438");
  const w = .58, d = .37, gc = o.groupe(0, 0, 0, bac); gc.scale.z = d / w;
  const caisse = mesh(new THREE.CylinderGeometry(w * Math.SQRT2, w * .88 * Math.SQRT2, .98, 4, 1, true), corps, 0, BORD - .49, 0, gc); caisse.rotation.y = Math.PI / 4;
  const fond = mesh(box(w * 1.76, .03, w * 1.76), corps, 0, BORD - .96, 0, gc); fond.castShadow = false;
  for (const s of [-1, 1]) { mesh(box(w * 2 + .12, .075, .075), jaune, 0, BORD, s * (d + .01), bac); mesh(box(.075, .075, d * 2 + .06), jaune, s * (w + .02), BORD, 0, bac); const p = mesh(o.cyl(.032, .032, .2, 8), noir, s * (w + .08), BORD - .16, 0, bac); p.rotation.z = Math.PI / 2; }
  for (const x of [-.44, .44]) for (const z of [-.24, .24]) { const r = mesh(o.cyl(.085, .085, .06, 10), noir, x, .085, z, bac); r.rotation.z = Math.PI / 2; mesh(box(.05, .12, .05), "#8b86a0", x, .17, z, bac); }
  for (const x of [-.5, .5]) { const n = mesh(box(.05, .84, .04), "#237479", x, BORD - .5, d - .012, bac); n.rotation.x = .045; }
  // étiquette du bac, puis (2 jours après) son panneau à lui
  const plaque = (texte, fondC, encre, larg) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(larg, .2), new THREE.MeshStandardMaterial({ roughness: .9, map: o.toile(Math.round(larg * 900), 180, (g, W, H) => { g.fillStyle = fondC; g.fillRect(0, 0, W, H); g.strokeStyle = encre; g.lineWidth = 12; g.strokeRect(6, 6, W - 12, H - 12); g.fillStyle = encre; g.textAlign = "center"; g.font = "900 112px 'Segoe UI Black', sans-serif"; g.fillText(texte, W / 2, 130); }) })); p.position.set(0, BORD - .2, d + .022); bac.add(p); return p; };
  const etiq = plaque("PAPIERS", "#fffaf0", "#1b1320", .72), chez = plaque("CHEZ LÉO", "#c98a58", "#fff7ea", .78);
  // les papiers : feuilles et boules, tout autour de lui
  const pap = ["#ffffff", "#fff7ea", "#e9e2f7", "#fdf0d8"];
  for (let i = 0; i < 46; i++) {
    const x = (rnd() - .5) * 1.02, z = (rnd() - .5) * .6; if (Math.hypot(x, z * 1.2) < .24) continue;
    if (i % 3) { const f = mesh(box(.17, .006, .22), pap[i % 4], x, BORD - .1 + rnd() * .08, z, bac); f.rotation.set((rnd() - .5) * .9, rnd() * 3, (rnd() - .5) * .9); }
    else mesh(o.ico(.05 + rnd() * .03, 0), pap[i % 4], x, BORD - .07 + rnd() * .05, z, bac).rotation.set(rnd() * 3, rnd() * 3, 0);
  }
  // le devis qu'il tient, et les feuilles qu'il jette par-dessus bord
  const feuilleT = o.toile(170, 220, (g, W, H) => { g.fillStyle = "#ffffff"; g.fillRect(0, 0, W, H); g.fillStyle = "#7b4fe0"; g.fillRect(0, 0, W, 54); g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "900 40px 'Segoe UI Black', sans-serif"; g.fillText("PUB", W / 2, 42); g.fillStyle = "#b9aed0"; for (let i = 0; i < 6; i++) g.fillRect(18, 76 + i * 22, i % 3 === 2 ? 70 : 134, 9); });
  const tenue = new THREE.Mesh(new THREE.PlaneGeometry(.17, .22), new THREE.MeshStandardMaterial({ map: feuilleT, side: THREE.DoubleSide, roughness: .9 })); tenue.position.set(.02, .08, .03); tenue.rotation.set(-.15, -.2, -.18); arms[0].hand.add(tenue);
  const vols = Array.from({ length: 7 }, (_, i) => ({ m: mesh(box(.15, .005, .2), pap[i % 4], 0, 0, 0, scene), s: i % 2 ? 1 : -1, p: i * .37, v: .8 + rnd() * .5 }));

  // sur sa tête : une peau de banane, puis un chapeau en papier
  const peau = o.groupe(.0, .3, .0, head); peau.rotation.set(.05, 0, -.12);
  mesh(o.cyl(.017, .03, .09, 6), "#8a6a2f", .012, .06, 0, peau).rotation.z = -.25; mesh(o.ico(.07, 1), jaune, 0, .0, 0, peau).scale.y = .62;
  for (let i = 0; i < 4; i++) { const g = o.groupe(0, 0, 0, peau); g.rotation.y = i * Math.PI / 2 + .55; const a = mesh(box(.125, .022, .17), jaune, 0, -.022, .1, g); a.rotation.x = .3; const b = mesh(box(.1, .02, .15), jaune, 0, -.115, .215, g); b.rotation.x = 1.2; const c = mesh(box(.05, .02, .045), "#8a6a2f", 0, -.2, .238, g); c.rotation.x = 1.35; }
  const chapeau = o.groupe(0, .3, -.01, head); chapeau.rotation.set(-.06, 0, .07); const ch = mesh(new THREE.ConeGeometry(.3, .3, 4), "#ffffff", 0, .12, 0, chapeau); ch.scale.set(1.12, 1, .72); mesh(box(.5, .07, .34), "#e9e2f7", 0, -.02, 0, chapeau);

  // 2 jours après : il s'est installé (guirlande, plante, tasse)
  const cosy = o.groupe(0, 0, 0, bac), ampoules = [];
  for (let i = 0; i <= 10; i++) { const u = i / 10, b = new THREE.Mesh(o.ico(.026, 1), o.lum(["#ffd23f", "#f2843f", "#c7a8ff"][i % 3])); b.position.set(lerp(-.6, .6, u), BORD - .05 - Math.sin(Math.PI * ((u * 2) % 1)) * .07, d + .07); cosy.add(b); ampoules.push(b); }
  const pl = o.plante(0, 0, 0, .42, { pot: "#f2843f", haut: .34 }); pl.position.set(-.5, BORD + .03, .16); cosy.add(pl);
  o.tasse(.5, BORD + .035, .24, "#7b4fe0", { parent: cosy });

  // ---------- le camion : il arrive de face, du bout de la rue ----------
  const cam = o.groupe(cx, 0, -20), creme = mat("#fffaf0"), vert = mat("#4fa57a");
  mesh(box(1.7, 1.5, 1.2), creme, 0, 1.34, -.62, cam); mesh(box(1.72, .2, 1.22), "#f2843f", 0, 1.16, -.62, cam);
  const pb = mesh(box(1.46, .62, .03), mat("#2a4058", { roughness: .25 }), 0, 1.66, -.005, cam); pb.rotation.x = -.05;
  for (const s of [-1, 1]) { const e = mesh(box(.5, .02, .02), "#1b1826", s * .34, 1.45, .03, cam); e.rotation.z = s * .5; }
  mesh(box(.86, .26, .04), "#3b3352", 0, .93, 0, cam); for (const y of [.86, .93, 1.0]) mesh(box(.78, .022, .05), "#d9d6e4", 0, y, .004, cam);
  for (const s of [-1, 1]) { const b = mesh(o.cyl(.17, .17, .05, 16), "#8b86a0", s * .62, .92, .01, cam); b.rotation.x = Math.PI / 2; const f = new THREE.Mesh(o.cyl(.13, .13, .07, 16), o.lum("#fff6c9")); f.rotation.x = Math.PI / 2; f.position.set(s * .62, .92, .015); cam.add(f); mesh(box(.1, .34, .2), "#3b3352", s * .95, 1.7, -.1, cam); for (const z of [-.75, -3.5, -4.3]) { const r = mesh(o.cyl(.36, .36, .24, 14), "#2a2438", s * .74, .36, z, cam); r.rotation.z = Math.PI / 2; } }
  const pare = new THREE.Mesh(box(1.76, .22, .1), new THREE.MeshStandardMaterial({ map: o.toile(880, 110, (g, W, H) => { g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.fillStyle = "#e2473b"; for (let i = -1; i < 12; i++) { g.beginPath(); g.moveTo(i * 92, H); g.lineTo(i * 92 + 46, H); g.lineTo(i * 92 + 96, 0); g.lineTo(i * 92 + 50, 0); g.fill(); } }), roughness: .7 })); pare.position.set(0, .6, .02); cam.add(pare);
  const pan = new THREE.Mesh(box(1.24, .3, .06), new THREE.MeshBasicMaterial({ map: o.toile(620, 150, (g, W, H) => { g.fillStyle = "#1b1320"; g.fillRect(0, 0, W, H); g.fillStyle = "#ffb03a"; g.textAlign = "center"; g.font = "900 118px 'Segoe UI Black', sans-serif"; g.fillText("MARDI", W / 2, 118); }) })); pan.position.set(0, 2.25, -.02); cam.add(pan);
  mesh(box(1.8, 2.1, 3.7), vert, 0, 1.55, -3.2, cam); mesh(box(1.84, .2, 3.72), "#fffaf0", 0, 1.3, -3.2, cam);
  const gyros = [-1, 1].map(s => { const m = new THREE.Mesh(o.cyl(.07, .09, .14, 10), o.lum("#ff9a2e")); m.position.set(s * .7, 2.17, -.35); cam.add(m); return m; });
  const eclat = new THREE.PointLight("#ff9a3c", 0, 6, 1.4); eclat.position.set(-1.1, 2.6, .5); cam.add(eclat);
  const four = o.groupe(0, 0, 0, cam); for (const s of [-1, 1]) { mesh(box(.1, .07, 1.0), "#f2843f", s * .36, .16, .52, four); mesh(box(.1, .5, .1), "#f2843f", s * .36, .36, .04, four); }

  const leo = [cx, .42, bz], ARRET = bz - d - .13, ARR = 2.35, MONTE = 1.35;
  return {
    leo, nuit: false,
    update(t, { etat }) {
      const n = etat.nom, a = t - etat.t, chezLui = n === "jours" || n === "camion" || n === "parti", fouille = n === "" && t < tl.lines[1].start + .1;
      etiq.visible = peau.visible = !chezLui; chez.visible = cosy.visible = chapeau.visible = chezLui; tenue.visible = fouille;
      ampoules.forEach((b, i) => b.scale.setScalar(1 + .25 * Math.sin(t * 4 + i * 2)));
      vols.forEach(f => {
        const u = ((t + f.p) % 1.5) / 1.1; f.m.visible = fouille && u < 1; if (!f.m.visible) return;
        f.m.position.set(cx + f.s * (.3 + u * .62 * f.v), BORD + .1 + 2.6 * u * (1 - u) * .62 * f.v - u * .55, bz + .12 - u * .3); f.m.rotation.set(t * 5 * f.s, t * 3 + f.p, t * 4);
      });
      // camion
      cam.visible = n === "camion" || n === "parti";
      let z = ARRET, haut = 0, secoue = 0;
      if (n === "camion") { z = lerp(-11.8, ARRET, easeInOut(clamp((a + .5) / (ARR + .5)))); haut = 1.02 * easeInOut(clamp((a - ARR - .05) / MONTE)); secoue = haut > 0 ? 1 : 0; }
      if (n === "parti") { z = ARRET - 3.9 - 5 * (1 - Math.exp(-a * a / 24)); haut = .46; secoue = 1; }
      cam.position.z = z + (n === "camion" && a < ARR ? 0 : Math.sin(t * 31) * .003); four.position.y = haut;
      const dz = n === "parti" ? z - ARRET : 0, rz = secoue * Math.sin(t * 6.5) * .035;
      bac.position.set(cx, haut, bz + dz); bac.rotation.z = rz;
      LEO.position.y += haut; LEO.position.z += dz; LEO.position.x -= Math.sin(rz) * .42; LEO.rotation.z += rz + (n === "parti" ? Math.sin(t * 9) * .07 : 0);
      const fl = cam.visible ? Math.max(0, Math.sin(t * 9)) : 0; eclat.intensity = fl * 2.6; gyros.forEach((g, i) => g.scale.setScalar(.85 + .5 * Math.max(0, Math.sin(t * 9 + i * Math.PI))));
    },
    spots: { home: [.6, 1.9, -.44], near: [.4, 1.66, -.3] },
    shots: {
      // ouverture : un peu plus loin, pour voir le bac en entier sous le titre
      leo_hook: (C, H) => ({ p0: V(H.x + .24, H.y + .2, H.z + 2.95), p1: V(H.x + .2, H.y + .14, H.z + 2.45), c0: V(H.x + .02, H.y + .12, H.z), c1: V(H.x + .02, H.y + .06, H.z) }),
      // le camion derrière lui, puis le bac qui monte
      derriere: (C, H) => ({ p0: V(H.x + .34, H.y + .06, H.z + 2.5), p1: V(H.x + .28, H.y + .05, H.z + 2.35), c0: V(H.x + .03, H.y - .02, H.z), c1: V(H.x + .03, H.y - .02, H.z) }),
      camion: () => ({ p0: V(cx + .8, 1.66, 3.2), p1: V(cx + .72, 1.7, 3.6), c0: V(cx + .16, 1.95, -1.2), c1: V(cx + .16, 2.56, -1.2) }),
      // l'appel à commenter : Claude devant, le camion qui s'en va au fond avec Léo
      fin: C => ({ p0: V(C.x - .46, C.y + .05, C.z + 2.2), p1: V(C.x - .44, C.y + .04, C.z + 2.02), c0: V(C.x - .23, C.y - .05, C.z), c1: V(C.x - .23, C.y - .04, C.z) }),
    },
    desk: { hA: [.3, .8, .38], hB: [-.3, .8, .38], pA: [1, -.6, -.2], pB: [-1, -.6, -.2] },
    poses: {
      // ouverture : une feuille à la main, l'autre main plongée dans le tas
      fouille: { hA: [.27, 1.2, .3], pA: [1, -1, -.1], hB: [-.27, .74, .16], pB: [-1, -.4, -.3], head: [-.02, 0, .05], lookC: 0, brow: .34, browY: .022, yeux: .3, o: .35 },
      installe: { hA: [.44, .86, .22], hB: [-.3, .8, .38], pA: [1, -.5, -.4], pB: [-1, -.6, -.2], head: [-.03, 0, .06], lookC: .6, brow: -.1, browY: .012, smile: 1 },
      panique: { hA: [.33, 1.5, .14], hB: [-.33, 1.5, .14], pA: [1, -.4, -.1], pB: [-1, -.4, -.1], head: [.05, 0, 0], lookC: .15, brow: .36, browY: .03, o: 1, yeux: .5, shake: .6 },
    },
  };
}
