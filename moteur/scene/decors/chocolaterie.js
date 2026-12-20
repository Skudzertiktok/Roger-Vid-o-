// Décor « chocolaterie » (épisode 31, humour) : la chocolaterie de Léo, le 25 décembre à six heures du matin. Léo en pyjama,
// bonnet de nuit et tasse à la main ; derrière lui, une foule colle son nez à la vitrine et lui montre ses téléphones : « OUVERT ».
// États : "" ils frappent à la vitre · "partis" : les écrans passent au rouge « FERMÉ », la foule s'en va, le soleil se lève
// · "mere" : il en reste une, sa mère, une dinde dans les bras : le repas de Noël, c'est chez lui.
import outils from "./_outils.js";

export default function chocolaterie(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, lerp, clamp, easeOut, easeInOut, placeSeg, head, arms, bip } = k;
  const o = outils(k), lx = -.15, lz = -1.1, by = .95, MZ = -2.0;
  const F = { x0: -1.75, x1: 1.65, y0: .52, y1: 2.32 };   // la vitrine
  scene.background = new THREE.Color("#2a3570");
  scene.fog = new THREE.Fog("#3a4377", 9, 30);
  renderer.toneMappingExposure = 1.06;
  scene.add(new THREE.HemisphereLight("#d6ddff", "#6b4a35", 1.15));
  o.lampe("#ffc98a", 4.4, 5, [lx + .15, 2.55, -.8], { ombre: true });          // la suspension, au-dessus du comptoir
  const face = new THREE.DirectionalLight("#ffe6cc", .8); face.position.set(.8, 2.0, 4); scene.add(face);
  const dos = new THREE.DirectionalLight("#9fb2ff", .9); dos.position.set(-1.5, 3, -7); dos.target.position.set(0, 1.2, MZ); scene.add(dos.target); scene.add(dos);
  o.lampe("#ffbf7a", 2.6, 4.2, [1.6, 2.45, MZ - .8]);                           // le lampadaire, dehors

  // ---------- dehors : l'aube, la rue, les immeubles d'en face ----------
  const ciel = o.ciel([[0, "#16204d"], [.42, "#33407e"], [.6, "#8d6fa6"], [.68, "#f19a86"], [.75, "#ffc48f"], [1, "#ffe1b0"]], { y: 3.4 });
  const astre = o.disque("#fff0c2", .45, -2.4, .9); const halo = o.disque("#ffd59a", .95, -2.4, .9, -13.7, { transparent: true, opacity: .35 });
  const sol = (w, d, c, x, y, z) => { const p = mesh(new THREE.PlaneGeometry(w, d), c, x, y, z, scene); p.rotation.x = -Math.PI / 2; return p; };
  sol(20, 2.4, "#7c7f93", 0, .002, MZ - 1.2); sol(30, 5, "#353849", 0, 0, MZ - 4.8);
  for (let i = 0; i < 7; i++) sol(.9, .1, "#d9dbe6", -6 + i * 2, .004, MZ - 4.8);
  o.ville({ couleurs: ["#4b4f7a", "#5a4a6e", "#3f5a78", "#6a5470"], allumees: .28, lumiere: "#ffd38a", n: 18, z: -7.4, y: -.2, haut: [1.6, 3.2] });
  const lp = o.groupe(1.95, 0, MZ - .8); mesh(o.cyl(.035, .05, 2.6, 8), "#2b2d3d", 0, 1.3, 0, lp); mesh(box(.42, .05, .08), "#2b2d3d", -.18, 2.58, 0, lp);
  mesh(o.cyl(.1, .14, .1, 8), "#2b2d3d", -.36, 2.52, 0, lp); mesh(o.ico(.07, 1), o.lum("#ffd9a0"), -.36, 2.46, 0, lp);

  // ---------- la boutique : murs crème, soubassement chocolat, vitrine et porte ----------
  o.piece({ mur: "#f2dcc2", murG: "#ecd2b6", murD: "#f6e3cc", sol: "#7a4b33", plafond: "#fbefe0", z: MZ, haut: 3.0, fen: F });
  mesh(box(12, .5, .03), "#5a3426", 0, .25, MZ + .075, scene);
  o.chassis(F, MZ + .03, { color: "#5a3426", nx: 3, ny: 1, ep: .05, rebord: true });
  const vitre = new THREE.Mesh(new THREE.PlaneGeometry(F.x1 - F.x0, F.y1 - F.y0), new THREE.MeshStandardMaterial({ color: "#cfe3ff", transparent: true, opacity: .09, roughness: .05, metalness: .2, depthWrite: false }));
  vitre.position.set((F.x0 + F.x1) / 2, (F.y0 + F.y1) / 2, MZ); scene.add(vitre);
  for (const [x, w] of [[-1.15, .16], [.05, .09], [1.2, .12]]) { const r = new THREE.Mesh(new THREE.PlaneGeometry(w, 2.3), o.lum("#ffffff", { transparent: true, opacity: .055, depthWrite: false, blending: THREE.AdditiveBlending })); r.position.set(x, 1.42, MZ + .006); r.rotation.z = .55; scene.add(r); }
  mesh(box(.035, .42, .04), mat("#d8b24a", { metalness: .5, roughness: .3 }), .62, 1.3, MZ + .08, scene);   // poignée de la porte
  // le nom peint sur la vitre, à l'envers vu de l'intérieur
  const nom = new THREE.Mesh(new THREE.PlaneGeometry(1.5, .2), new THREE.MeshBasicMaterial({ transparent: true, map: o.toile(1500, 200, (g, w, h) => { g.fillStyle = "#e8bf5a"; g.textAlign = "center"; g.font = "900 150px 'Segoe UI Black', sans-serif"; g.fillText("CHOCOLATS LÉO", w / 2, 158, w - 40); }) }));
  nom.position.set(-.95, 2.17, MZ + .004); nom.scale.x = -1; scene.add(nom);
  // la pancarte FERMÉ, accrochée à la porte
  const pan = o.groupe(1.08, 2.06, MZ + .07);
  for (const s of [-1, 1]) { const f = mesh(o.cyl(.004, .004, .16, 4), "#c9a227", s * .07, .05, 0, pan); f.rotation.z = -s * .75; }
  const pf = new THREE.Mesh(new THREE.PlaneGeometry(.4, .19), new THREE.MeshStandardMaterial({ roughness: .8, map: o.toile(840, 400, (g, w, h) => { g.fillStyle = "#c8102e"; g.fillRect(0, 0, w, h); g.strokeStyle = "#fff"; g.lineWidth = 18; g.strokeRect(22, 22, w - 44, h - 44); g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "900 190px 'Segoe UI Black', sans-serif"; g.fillText("FERMÉ", w / 2, 268, w - 80); }) }));
  pf.position.y = -.08; pan.add(pf);
  // guirlande lumineuse en haut de la vitrine
  const perles = Array.from({ length: 22 }, (_, i) => { const u = i / 21, x = lerp(F.x0 + .08, F.x1 - .08, u); const m = new THREE.Mesh(o.ico(.022, 1), o.lum(["#ffd166", "#ff6b6b", "#7fe0ff", "#9dff8a"][i % 4])); m.position.set(x, F.y1 - .04 - Math.sin(((u * 3) % 1) * Math.PI) * .09, MZ + .1); scene.add(m); return m; });

  // ---------- le comptoir et sa vitrine à chocolats ----------
  const bois = mat("#5a3426");
  mesh(box(2.3, .05, .64), "#f6ead8", -.05, by - .025, -.42, scene);
  mesh(box(2.26, by - .05, .05), bois, -.05, (by - .05) / 2, -.12, scene);
  for (let i = 0; i < 5; i++) mesh(box(.42, .5, .012), "#6d412e", -.95 + i * .45, .45, -.09, scene);
  const verre = mat("#e6f4ff", { transparent: true, opacity: .2, roughness: .08, depthWrite: false });
  const vit = mesh(box(.9, .3, .44), verre, -.62, by + .15, -.42, scene); vit.castShadow = false;
  mesh(box(.86, .012, .4), "#ffffff", -.62, by + .14, -.42, scene).castShadow = false;
  const choco = ["#3b2117", "#5a3426", "#8a5a3c", "#efe0c4", "#8a2f2f"];
  for (let r = 0; r < 2; r++) for (let j = 0; j < 2; j++) for (let i = 0; i < 8; i++) { const c = choco[(i + r * 2 + j) % 5], x = -.99 + i * .105, y = by + .028 + r * .135, z = -.52 + j * .14;
    const m = (i + j) % 3 ? mesh(box(.055, .03, .055), c, x, y, z, scene) : mesh(o.ico(.03, 1), c, x, y + .006, z, scene); m.castShadow = false; }
  // les ballotins enrubannés, à droite
  for (const [x, z, w, h, c] of [[.42, -.4, .26, .12, "#c8102e"], [.45, -.4, .2, .1, "#e8bf5a"], [.72, -.5, .22, .14, "#2b8a8f"], [.7, -.32, .16, .09, "#f2e3cc"]]) {
    const yy = by + (c === "#e8bf5a" ? .12 : 0); const b = mesh(box(w, h, w * .8), c, x, yy + h / 2, z, scene);
    mesh(box(w + .004, h + .004, .02), c === "#e8bf5a" ? "#c8102e" : "#e8bf5a", x, yy + h / 2, z, scene); mesh(box(.02, h + .004, w * .8 + .004), c === "#e8bf5a" ? "#c8102e" : "#e8bf5a", x, yy + h / 2, z, scene); b.castShadow = true; }

  // ---------- la foule, le nez collé à la vitre ----------
  const ecran = (fond, mot, sous) => o.toile(300, 560, (g, w, h) => { g.fillStyle = fond; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "900 84px 'Segoe UI Black', sans-serif"; g.fillText(mot, w / 2, 290, w - 24); g.font = "800 46px 'Segoe UI', sans-serif"; g.fillText(sous, w / 2, 360, w - 30); g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(40, 440, w - 80, 14); g.fillRect(40, 474, w - 130, 14); });
  const TV = ecran("#12b76a", "OUVERT", "25 déc."), TR = ecran("#e2473b", "FERMÉ", "25 déc.");
  const telephone = (parent, s = 1) => { const g = o.groupe(0, 0, 0, parent); g.scale.setScalar(s); mesh(box(.1, .19, .012), "#1b1320", 0, 0, 0, g);
    const ev = new THREE.Mesh(new THREE.PlaneGeometry(.088, .17), new THREE.MeshBasicMaterial({ map: TV })), er = new THREE.Mesh(new THREE.PlaneGeometry(.088, .17), new THREE.MeshBasicMaterial({ map: TR }));
    for (const e of [ev, er]) { e.position.z = .0065; g.add(e); } er.visible = false; return { g, ev, er }; };
  const buee = (parent) => { const m = new THREE.Mesh(new THREE.CircleGeometry(.075, 18), o.lum("#eef4ff", { transparent: true, opacity: 0, depthWrite: false })); scene.add(m); return m; };
  const gens = [];
  // devant : collés à la vitre ; dir : sens du départ ; tel : côté du téléphone (le bras libre frappe)
  const personne = (x, { s = 1, z = MZ - .135, manteau, peau = "#f2bf98", ch = "#3a2a24", bonnet = null, echarpe = "#ffd23f", tel = 1, dir = 1, rang = 0, ordre = 0, chignon = false, lunettes = false }, i) => {
    const g = o.groupe(x, 0, z), GZ = (MZ - z) / s;   // la vitre, en repère local
    g.scale.setScalar(s);
    const cp = mesh(o.cyl(.17, .22, .95, 8), manteau, 0, .97, 0, g); cp.scale.z = .72;
    const ep = mesh(o.ico(.19, 1), manteau, 0, 1.42, 0, g); ep.scale.set(1.05, .42, .7);
    const ec = mesh(new THREE.TorusGeometry(.085, .042, 6, 12), echarpe, 0, 1.47, .01, g); ec.rotation.x = Math.PI / 2;
    const t = o.groupe(0, 1.62, 0, g); mesh(o.ico(.125, 1), peau, 0, 0, 0, t);
    for (const e of [-1, 1]) mesh(o.ico(.026, 0), peau, e * .122, -.005, 0, t);
    if (bonnet) { const b = new THREE.Mesh(new THREE.SphereGeometry(.136, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat(bonnet)); b.position.y = .025; b.castShadow = true; t.add(b); mesh(new THREE.TorusGeometry(.128, .028, 6, 14), "#fffaf0", 0, .03, 0, t).rotation.x = Math.PI / 2; mesh(o.ico(.042, 1), "#fffaf0", 0, .17, 0, t); }
    else { mesh(o.ico(.132, 1), ch, 0, .04, -.03, t); if (chignon) mesh(o.ico(.065, 1), ch, 0, .16, -.05, t); }
    const yeux = [-1, 1].map(e => { const m = new THREE.Mesh(new THREE.SphereGeometry(.017, 8, 6), o.lum("#20182a")); m.position.set(e * .045, .02, .108); m.scale.set(1, 1.3, .6); t.add(m); return m; });
    if (lunettes) for (const e of [-1, 1]) mesh(new THREE.TorusGeometry(.03, .006, 5, 14), "#2b2836", e * .046, .02, .118, t);
    const nez = mesh(o.ico(.032, 1), peau, 0, -.012, .118, t); nez.scale.set(1.35, 1, .45);   // écrasé contre la vitre
    const ouvre = mesh(o.cyl(.024, .024, .01, 12), "#6a2430", 0, -.058, .108, t); ouvre.rotation.x = Math.PI / 2;
    const triste = mesh(new THREE.TorusGeometry(.03, .008, 5, 12, Math.PI), "#6a2430", 0, -.07, .11, t); triste.visible = false;
    const br = [0, 1].map(() => mesh(o.cyl(.045, .04, 1, 6), manteau, 0, 0, 0, g)), ma = [0, 1].map(() => mesh(o.ico(.042, 0), peau, 0, 0, 0, g));
    const ph = telephone(g, rang ? 1.05 : 1.15), bu = rang ? null : buee();
    const ph0 = i * 1.37;
    gens.push({ update(tt, ap) {
      const rouge = ap >= .05 + ordre * .07, a0 = .4 + ordre * .12, w = ap < 0 ? 0 : easeInOut(clamp((ap - a0) / 1.25));
      g.visible = w < .999; if (bu) bu.material.opacity = 0;
      if (!g.visible) return;
      ph.ev.visible = !rouge; ph.er.visible = rouge; ouvre.visible = !rouge; triste.visible = rouge;
      const marche = w > 0, pas = marche ? Math.abs(Math.sin(w * 16)) * .03 : 0;
      g.position.set(x + dir * w * 3.4, pas, z - Math.min(1, w * 3) * .32 * s);
      g.rotation.y = dir * Math.PI / 2 * easeOut(clamp(w * 3.5));
      if (rang) {   // derrière : sur la pointe des pieds, le téléphone brandi
        const saut = marche ? 0 : Math.abs(Math.sin(tt * 4.2 + ph0)) * .05; g.position.y += saut;
        const T = V(tel * .14, marche ? 1.25 : 1.98, .12), L = V(-tel * .2, 1.05, .08);
        placeSeg(br[0], V(tel * .17, 1.4, 0), T); placeSeg(br[1], V(-tel * .17, 1.4, 0), L); ma[0].position.copy(T); ma[1].position.copy(L);
        ph.g.position.set(T.x, T.y + .09, T.z + .02); ph.g.rotation.set(-.15, 0, Math.sin(tt * 3 + ph0) * .12);
        t.rotation.set(-.12, 0, Math.sin(tt * 2 + ph0) * .08);
        return;
      }
      // devant : un bras tient le téléphone contre la vitre, l'autre frappe
      const frappe = marche || rouge ? 0 : Math.max(0, Math.sin(tt * 15 + ph0)) * ((((tt * 1.1 + ph0 * .23) % 1) < .55) ? 1 : 0);
      const T = marche ? V(tel * .2, 1.05, .1) : V(tel * .14, 1.47, GZ - .03), K = marche ? V(-tel * .2, 1.05, .1) : V(-tel * .16, 1.7 + Math.sin(tt * 2 + ph0) * .02, GZ - .018 - frappe * .07);
      placeSeg(br[0], V(tel * .18, 1.4, 0), T); placeSeg(br[1], V(-tel * .18, 1.4, 0), K); ma[0].position.copy(T); ma[1].position.copy(K); ma[1].scale.z = marche ? 1 : .55;
      ph.g.position.set(T.x, T.y + .07, marche ? .14 : GZ - .009); ph.g.rotation.set(0, 0, tel * .1);
      t.position.set(0, 1.62 + Math.sin(tt * 2.3 + ph0) * .008, 0); t.rotation.set(0, 0, Math.sin(tt * 1.6 + ph0) * .06);
      yeux.forEach(m => { m.scale.y = ((tt + ph0) % 3.3) < .13 ? .2 : rouge ? .7 : 1.3; });
      if (!marche && bu) { bu.position.set(g.position.x, (1.62 - .055) * s, MZ - .004); bu.material.opacity = (.16 + .2 * Math.max(0, Math.sin(tt * 2.4 + ph0))) * (rouge ? .5 : 1); }
    } });
  };
  // devant
  personne(-1.38, { manteau: "#2f8fd0", bonnet: "#ffd23f", echarpe: "#e2473b", tel: 1, dir: -1, ordre: 2 }, 0);
  personne(-.84, { manteau: "#e2473b", peau: "#a9713f", ch: "#1f1720", echarpe: "#ffffff", tel: -1, dir: -1, ordre: 1, s: .97 }, 1);
  personne(-.4, { manteau: "#12a16a", peau: "#f7cfae", bonnet: "#e2473b", echarpe: "#ffd23f", tel: 1, dir: -1, ordre: 0, s: 1.06 }, 2);
  personne(.27, { manteau: "#ff9f1c", ch: "#f2b03a", echarpe: "#2f8fd0", tel: 1, dir: 1, ordre: 3, s: .74 }, 3);    // l'enfant
  personne(.84, { manteau: "#7b4fe0", peau: "#eeb48c", bonnet: "#1f1720", echarpe: "#ff7fbb", tel: -1, dir: 1, ordre: 1, s: 1.02 }, 4);
  personne(1.32, { manteau: "#f0609f", ch: "#1f1720", chignon: true, echarpe: "#12a16a", tel: 1, dir: 1, ordre: 4, s: .96, lunettes: true }, 5);
  // derrière
  personne(-1.12, { z: MZ - .62, manteau: "#3a4a78", peau: "#c98b5b", bonnet: "#7fe0ff", tel: 1, dir: -1, rang: 1, ordre: 3, s: 1.04 }, 6);
  personne(-.1, { z: MZ - .66, manteau: "#8a2f2f", ch: "#5a3a2a", tel: 1, dir: -1, rang: 1, ordre: 5, s: 1.12 }, 7);
  personne(.55, { z: MZ - .6, manteau: "#2b8a8f", peau: "#f2bf98", bonnet: "#ffd23f", tel: -1, dir: 1, rang: 1, ordre: 2, s: 1.05 }, 8);
  personne(1.12, { z: MZ - .64, manteau: "#5a4a6e", peau: "#a9713f", ch: "#1f1720", tel: 1, dir: 1, rang: 1, ordre: 5, s: 1.08 }, 9);

  // ---------- sa mère, une dinde dans les bras ----------
  const MX = .86, mg = o.groupe(MX, 0, MZ - .16), mpeau = "#f2c7a5";
  { const cp = mesh(o.cyl(.18, .23, .95, 8), "#c8102e", 0, .97, 0, mg); cp.scale.z = .72; const ep = mesh(o.ico(.19, 1), "#c8102e", 0, 1.42, 0, mg); ep.scale.set(1.05, .42, .7);
    mesh(new THREE.TorusGeometry(.085, .045, 6, 12), "#12a16a", 0, 1.47, .01, mg).rotation.x = Math.PI / 2; }
  const mt = o.groupe(0, 1.62, 0, mg); mesh(o.ico(.125, 1), mpeau, 0, 0, 0, mt); mesh(o.ico(.134, 1), "#d9d6e2", 0, .045, -.035, mt); mesh(o.ico(.068, 1), "#d9d6e2", 0, .17, -.06, mt);
  for (const e of [-1, 1]) { mesh(new THREE.TorusGeometry(.032, .007, 5, 14), "#7b4fe0", e * .047, .02, .118, mt); const y = new THREE.Mesh(new THREE.SphereGeometry(.015, 8, 6), o.lum("#20182a")); y.position.set(e * .047, .02, .11); mt.add(y); const j = new THREE.Mesh(new THREE.CircleGeometry(.022, 10), o.lum("#ff9aa8", { transparent: true, opacity: .7 })); j.position.set(e * .075, -.035, .108); mt.add(j); }
  const mr = mesh(new THREE.TorusGeometry(.038, .009, 5, 12, Math.PI), "#6a2430", 0, -.045, .113, mt); mr.rotation.z = Math.PI;
  const dinde = o.groupe(-.02, 1.2, .07, mg); dinde.rotation.x = .6;
  mesh(o.cyl(.2, .17, .025, 20), "#fffaf0", 0, 0, 0, dinde); mesh(new THREE.TorusGeometry(.19, .008, 5, 24), "#2f8fd0", 0, .014, 0, dinde).rotation.x = Math.PI / 2;
  const cd = mesh(o.ico(.11, 1), "#b5612a", 0, .085, 0, dinde); cd.scale.set(1.3, .78, 1.0); const hl = mesh(o.ico(.07, 1), "#dc8d45", .02, .13, .02, dinde); hl.scale.set(1.2, .5, .9);
  for (const s of [-1, 1]) { const p = o.groupe(s * .1, .1, .07, dinde); p.rotation.set(-.5, 0, s * -.6); mesh(o.cyl(.028, .04, .12, 7), "#a65526", 0, .05, 0, p); mesh(o.cyl(.012, .012, .06, 6), "#f3e6cc", 0, .13, 0, p); mesh(new THREE.ConeGeometry(.03, .045, 8, 1, true), mat("#ffffff", { side: THREE.DoubleSide }), 0, .17, 0, p); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; mesh(o.ico(.026, 0), i % 2 ? "#3f9b6e" : "#ff9f1c", Math.cos(a) * .16, .03, Math.sin(a) * .16, dinde); }
  const mbr = [0, 1].map(() => mesh(o.cyl(.046, .041, 1, 6), "#c8102e", 0, 0, 0, mg)), mma = [0, 1].map(() => mesh(o.ico(.043, 0), mpeau, 0, 0, 0, mg)), mbu = buee();
  mg.visible = false;

  // ---------- Léo : bonnet de nuit, pantoufles, tasse ; Claude : bonnet de Noël ----------
  const bdn = o.groupe(0, .14, -.01, head); bdn.rotation.set(-.08, 0, .16);
  mesh(o.cyl(.222, .226, .07, 14), "#fffaf0", 0, 0, 0, bdn); mesh(o.cyl(.13, .218, .2, 14), "#3f63c9", 0, .135, 0, bdn);
  const pte = o.groupe(0, .23, 0, bdn); pte.rotation.z = -1.05; mesh(new THREE.ConeGeometry(.13, .34, 12), "#3f63c9", 0, .17, 0, pte);
  for (const y of [.08, .2]) mesh(o.cyl(.13 - y * .37, .132 - y * .33, .03, 12), "#fffaf0", 0, y, 0, pte);
  mesh(o.ico(.052, 1), "#fffaf0", 0, .35, 0, pte);
  const tasse = o.tasse(0, -.02, .045, "#fffaf0", { parent: arms[0].hand }); tasse.scale.setScalar(1.15);
  const fume = o.vapeur(0, .09, .045, { parent: arms[0].hand, h: .2, opacity: .3 });
  const bb = bip.children[0], bon = o.groupe(0, .115, 0, bb); bon.rotation.z = -.28;
  mesh(new THREE.TorusGeometry(.118, .03, 6, 16), "#fffaf0", 0, 0, 0, bon).rotation.x = Math.PI / 2;
  mesh(new THREE.ConeGeometry(.112, .25, 12), "#d7263d", 0, .125, 0, bon); mesh(o.ico(.036, 1), "#fffaf0", 0, .26, 0, bon);

  const leo = [lx, .36, lz]; o.jambes("debout", leo, { jean: "#4b6cc1", basket: "#f5e6ff", semelle: "#c7a8ff" });
  return {
    leo, nuit: true,
    update(t, { etat }) {
      const n = etat.nom, a = t - etat.t;
      const ap = n === "partis" ? a : n === "mere" ? 99 : -1;
      gens.forEach(g => g.update(t, ap));
      // le soleil se lève quand ils sont partis
      const jour = n === "partis" ? easeInOut(clamp((a - .6) / 2.4)) : n === "mere" ? 1 : 0;
      astre.position.y = halo.position.y = lerp(.9, 2.75, jour); ciel.material.color.setScalar(lerp(.8, 1.06, jour));
      scene.background.setRGB(lerp(.16, .5, jour), lerp(.21, .45, jour), lerp(.44, .62, jour));
      perles.forEach((p, i) => p.material.color.setScalar(.55 + .45 * Math.max(0, Math.sin(t * 3 + i * 1.7))));
      pan.rotation.z = Math.sin(t * 1.4) * .04;
      fume(t);
      // sa mère : elle arrive, se tourne vers la vitre et fait coucou
      mg.visible = n === "mere"; mbu.material.opacity = 0;
      if (mg.visible) {
        const w = easeOut(clamp(a / .75)), tourne = easeInOut(clamp((a - .55) / .35)), coucou = a > .8 ? Math.sin(t * 9) : 0;
        mg.position.set(lerp(2.4, MX, w), Math.abs(Math.sin(w * 12)) * .025 * (1 - tourne), MZ - .16); mg.rotation.y = -Math.PI / 2 * (1 - tourne);
        const S = V(-.04, 1.17, .17), C2 = V(.24, 1.74 + coucou * .02, .1 + Math.max(0, coucou) * .02);
        placeSeg(mbr[0], V(-.18, 1.4, 0), S); placeSeg(mbr[1], V(.18, 1.4, 0), C2); mma[0].position.copy(S); mma[1].position.copy(C2); mma[1].position.x += coucou * .05;
        mt.rotation.set(0, 0, Math.sin(t * 2.4) * .08);
        if (tourne > .9) { mbu.position.set(MX, 1.565, MZ - .004); mbu.material.opacity = .14 + .14 * Math.max(0, Math.sin(t * 2.4)); }
      }
    },
    surf: { x0: -1.15, x1: 1.0, z0: -.74, z1: -.1, y: by + .006 },
    spots: { home: [-.86, 1.8, -.66], near: [-.6, 1.62, -.28] },
    shots: {
      // ouverture : Léo à gauche, la foule collée à la vitre à droite, sous le titre
      leo_hook: (C, H) => ({ p0: V(H.x + .46, H.y + .1, H.z + 3.0), p1: V(H.x + .4, H.y + .05, H.z + 2.5), c0: V(H.x + .38, H.y - .12, H.z - .3), c1: V(H.x + .36, H.y - .14, H.z - .3) }),
      // les téléphones contre la vitre, et la pancarte FERMÉ au-dessus
      vitre: () => ({ p0: V(.86, 1.8, -.2), p1: V(.9, 1.79, -.42), c0: V(1.0, 1.8, MZ), c1: V(1.0, 1.79, MZ) }),
      // Léo fête ça, la foule s'en va derrière lui
      partis: (C, H) => ({ p0: V(H.x + .3, H.y - .02, H.z + 2.5), p1: V(H.x + .26, H.y, H.z + 2.15), c0: V(H.x + .12, H.y - .2, H.z - .5), c1: V(H.x + .12, H.y - .2, H.z - .5) }),
      // sa mère, la dinde, le coucou
      mere: () => ({ p0: V(.78, 1.56, -.38), p1: V(.82, 1.55, -.6), c0: V(.87, 1.5, MZ), c1: V(.87, 1.49, MZ) }),
    },
    desk: { hA: [.3, .71, .43], hB: [-.3, .71, .43], pA: [1, -.5, -.3], pB: [-1, -.5, -.3] },
    type: { hA: [.08, .73, .5], hB: [-.12, .73, .5], pA: [1, -.8, 0], pB: [-1, -.8, 0], head: [.22, -.06, 0], lean: .12 },
    poses: {
      // la tasse serrée contre lui, les yeux ronds
      pyjama: { hA: [.1, 1.02, .3], pA: [1, -1, .2], hB: [-.1, 1.0, .32], pB: [-1, -1, .2], head: [.05, 0, .04], lookC: 0, brow: .4, browY: .026, yeux: .32, o: .3, shake: .25 },
      // il se retourne vers la vitrine
      tourne: { hA: [.1, 1.02, .3], pA: [1, -1, .2], hB: [-.3, .72, .1], pB: [-1, .1, -.5], head: [-.04, -.9, 0], lookC: 0, brow: -.25, browY: .03, yeux: .4, o: .5 },
    },
  };
}
