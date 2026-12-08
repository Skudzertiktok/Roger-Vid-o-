// Décor « ophtalmo » (épisode 23, humour) : le cabinet d'un ophtalmo. Léo lit son téléphone à la loupe.
// Derrière le tableau de lettres (un store), la salle d'attente : ses clients essaient de lire son site, avec loupe, jumelles et télescope.
// États : "" le tableau est baissé · "clients" : il s'enroule d'un coup · "joie" : ils ont trouvé le bouton · "baisse" : il redescend
// · "prix" : la minuscule dernière ligne grossit.
import outils from "./_outils.js";

export default function ophtalmo(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, rnd, lerp, clamp, easeOut, easeInOut, backOut, placeSeg, head, arms, bip, tl } = k;
  const o = outils(k), lx = .06, lz = -1.1, MZ = -1.9, TX = -.7, TW = .74, TH = 1.04, TY = 1.8;   // tableau : centre, largeur, hauteur, bord du haut
  scene.background = new THREE.Color("#ffd58c");
  renderer.toneMappingExposure = 1.06;
  scene.add(new THREE.HemisphereLight("#ffffff", "#c9bba8", 1.5));
  o.soleil("#fff1dc", 2.1, [1.9, 3.3, 2.9], [-.1, .9, -1.1], { champ: 3 });
  const face = new THREE.DirectionalLight("#fff3ea", .85); face.position.set(-1.4, 1.9, 4); scene.add(face);

  // la pièce : mur bleu ciel, soubassement blanc, ouverture vers la salle d'attente
  const F = { x0: TX - TW / 2 + .035, x1: TX + TW / 2 - .035, y0: TY - TH + .035, y1: TY - .02 };
  o.piece({ mur: "#6fc0e6", murG: "#62b3da", murD: "#84cdee", sol: "#f0e4d0", plafond: "#ffffff", z: MZ, haut: 3.3, fen: F });
  mesh(box(12, .7, .03), "#ffffff", 0, .35, MZ + .07, scene); mesh(box(12, .04, .05), "#ffd23f", 0, .71, MZ + .075, scene);
  o.chassis(F, MZ + .02, { color: "#ffffff", nx: 1, ny: 1, ep: .05, rebord: false });

  // fauteuil d'examen
  const cuir = mat("#2b3f7a", { roughness: .5 }), cuirF = mat("#22336a", { roughness: .5 }), metal = mat("#d5dbe6", { metalness: .35, roughness: .35 });
  mesh(o.cyl(.27, .31, .05, 18), metal, lx, .025, lz - .04, scene); mesh(o.cyl(.07, .07, .36, 10), metal, lx, .2, lz - .04, scene);
  mesh(box(.58, .13, .58), cuir, lx, .43, lz + .02, scene); const dos = mesh(box(.58, .8, .12), cuir, lx, .9, lz - .33, scene); dos.rotation.x = -.05;
  const tet = mesh(box(.36, .2, .1), cuirF, lx, 1.42, lz - .36, scene); tet.rotation.x = -.05; mesh(box(.06, .2, .04), metal, lx, 1.3, lz - .37, scene);
  for (const s of [-1, 1]) { mesh(box(.1, .06, .44), cuirF, lx + s * .37, .64, lz + .04, scene); mesh(box(.05, .2, .06), metal, lx + s * .37, .53, lz - .04, scene); }

  // meuble blanc et gros œil en plastique, qui regarde partout
  mesh(box(.72, .84, .42), "#ffffff", .84, .42, -1.62, scene); mesh(box(.76, .04, .46), "#ffd23f", .84, .86, -1.62, scene);
  for (const y of [.2, .46, .7]) { mesh(box(.62, .2, .02), "#e9f2f8", .84, y, -1.4, scene); mesh(o.cyl(.016, .016, .03, 8), "#2b3f7a", .84, y, -1.38, scene).rotation.x = Math.PI / 2; }
  mesh(o.cyl(.09, .11, .03, 16), "#2b3f7a", .66, .895, -1.6, scene); mesh(o.cyl(.02, .02, .1, 8), "#2b3f7a", .66, .95, -1.6, scene);
  const gros = o.groupe(.66, 1.14, -1.6); mesh(new THREE.SphereGeometry(.155, 22, 16), mat("#fffaf3", { roughness: .3 }), 0, 0, 0, gros);
  for (const [r, c, z] of [[.078, "#2f8fd0", .137], [.04, "#15101a", .1535], [.014, "#ffffff", .157]]) { const d = new THREE.Mesh(new THREE.CircleGeometry(r, 22), o.lum(c)); d.position.set(c === "#ffffff" ? .02 : 0, c === "#ffffff" ? .022 : 0, z); gros.add(d); }

  // ---------- la salle d'attente, derrière le tableau ----------
  const fond = mesh(new THREE.PlaneGeometry(4.4, 3.4), "#ffc76a", TX, 1.4, -3.5, scene); fond.receiveShadow = false;
  o.lampe("#fff2d6", 5.5, 4.5, [TX - .1, 1.85, -2.05]);
  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(.96, .16), new THREE.MeshBasicMaterial({ map: o.toile(1200, 200, (g, w, h) => { g.fillStyle = "#2b3f7a"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "900 122px 'Segoe UI Black', sans-serif"; g.fillText("SALLE D'ATTENTE", w / 2, 144, w - 60); }) })); plaque.position.set(TX + .02, 1.94, -3.48); scene.add(plaque);

  // un œil énorme derrière un verre : il cherche, il cligne
  const oeilGeant = (r, parent, iris = "#7b4a2c", peau = "#f2bf98") => {
    const g = o.groupe(0, 0, 0, parent), d = (rr, c, z, p) => { const m = new THREE.Mesh(new THREE.CircleGeometry(rr, 26), o.lum(c)); m.position.z = z; p.add(m); return m; };
    d(r * .98, peau, 0, g); const blanc = o.groupe(0, 0, 0, g); d(r * .9, "#fffdf6", .002, blanc); const ir = o.groupe(0, 0, 0, blanc); d(r * .52, iris, .004, ir); d(r * .3, "#15101a", .005, ir); const hl = d(r * .12, "#ffffff", .006, ir); hl.position.x = r * .16; hl.position.y = r * .18;
    return { g, vit(t, f = 0) { const c = ((t * .9 + f) % 2.6) < .13; blanc.scale.y = c ? .06 : 1; ir.position.set(Math.sin(t * 2.1 + f * 3) * r * .26, Math.sin(t * 1.3 + f * 5) * r * .12, 0); } };
  };
  const loupe = (parent, r, iris, peau, cercle = "#ffd23f", manche = "#22336a") => { const g = o.groupe(0, 0, 0, parent), e = oeilGeant(r, g, iris, peau); mesh(new THREE.TorusGeometry(r, r * .15, 8, 26), mat(cercle, { roughness: .35, metalness: .2 }), 0, 0, .006, g); mesh(o.cyl(r * .17, r * .21, r * 1.9, 9), manche, 0, -r * 2.05, .004, g); return { g, vit: e.vit }; };

  const telephone = (parent, coque, s = 1) => { const g = o.groupe(0, 0, 0, parent); g.scale.setScalar(s); mesh(box(.085, .165, .013), coque, 0, 0, 0, g); mesh(box(.034, .042, .006), "#1b1320", -.018, .052, .0085, g); for (const y of [.061, .043]) mesh(o.cyl(.007, .007, .004, 8), "#6f86b8", -.018, y, .0125, g).rotation.x = Math.PI / 2; return g; };

  const client = (x, y, z, { pull, peau = "#f2bf98", ch, outil, coque, iris = "#7b4a2c", chauve = false, chignon = false, s = 1 }, i) => {
    const g = o.groupe(TX + x, y, z); g.scale.setScalar(s); const b = mesh(o.cyl(.15, .18, .6, 7), pull, 0, -.23, 0, g); b.scale.z = .7; mesh(o.cyl(.046, .052, .09, 7), peau, 0, .11, 0, g);
    const t = o.groupe(0, .25, 0, g); mesh(o.ico(.12, 1), peau, 0, 0, 0, t); for (const e of [-1, 1]) mesh(o.ico(.024, 0), peau, e * .118, -.005, 0, t);
    if (chauve) { for (const e of [-1, 1]) mesh(o.ico(.05, 0), ch, e * .1, .015, -.03, t); } else mesh(o.ico(.13, 1), ch, 0, .036, -.03, t); if (chignon) mesh(o.ico(.06, 0), ch, 0, .17, -.03, t);
    const yeux = [-1, 1].map(e => { const m = new THREE.Mesh(new THREE.SphereGeometry(.0165, 8, 6), o.lum("#20182a")); m.position.set(e * .043, .012, .11); m.scale.set(1, 1.25, .6); t.add(m); return m; });
    const bouche = mesh(o.cyl(.016, .016, .008, 10), "#7a2d35", 0, -.055, .106, t); bouche.rotation.x = Math.PI / 2; const ri = mesh(new THREE.TorusGeometry(.034, .008, 5, 12, Math.PI), "#7a2d35", 0, -.035, .112, t); ri.rotation.z = Math.PI;
    const br = [-1, 1].map(() => mesh(o.cyl(.04, .036, 1, 6), pull, 0, 0, 0, g)), ma = [-1, 1].map(() => mesh(o.ico(.038, 0), peau, 0, 0, 0, g)), tel = telephone(g, coque);
    const ob = o.groupe(0, 0, 0, g), vits = []; let mR = V(.12, .02, .19), mT = V(-.06, -.02, .22);   // main de l'outil, main du téléphone
    if (outil === "loupe") { const l = loupe(ob, .07, iris, peau); l.g.position.set(.045, .262, .17); l.g.rotation.z = .42; vits.push(l.vit); mR = V(.125, .085, .18); }
    if (outil === "jumelles") { for (const e of [-1, 1]) { const c = mesh(o.cyl(.056, .04, .12, 14), "#26304f", e * .056, .262, .17, ob); c.rotation.x = Math.PI / 2; const q = oeilGeant(.05, ob, iris, "#8fd6f2"); q.g.position.set(e * .056, .262, .233); vits.push(q.vit); } mesh(box(.05, .03, .06), "#26304f", 0, .262, .15, ob); mR = V(.12, .22, .17); }
    if (outil === "telescope") { const a = V(.045, .262, .13), c = V(.36, .37, .3); placeSeg(mesh(o.cyl(.07, .046, 1, 14), "#fffaf0", 0, 0, 0, ob), a, c); placeSeg(mesh(o.cyl(.078, .076, 1, 14), "#e2473b", 0, 0, 0, ob), a.clone().lerp(c, .86), c); placeSeg(mesh(o.cyl(.056, .052, 1, 14), "#e2473b", 0, 0, 0, ob), a.clone().lerp(c, .3), a.clone().lerp(c, .38)); mR = V(.2, .25, .2); mT = V(.5, .4, .34); }
    if (outil === "lunettes") { const C = ["#e2473b", "#ffd23f", "#12b76a", "#7b4fe0", "#ff7fbb"]; for (let n = 0; n < 5; n++) for (const e of [-1, 1]) { const r = mesh(new THREE.TorusGeometry(.04 + n * .002, .0085, 6, 18), C[n], e * .05, .262, .128 + n * .022, ob); r.castShadow = false; } const q = [-1, 1].map(e => { const w = oeilGeant(.036, ob, iris, "#d8f1fb"); w.g.position.set(e * .05, .262, .222); return w; }); vits.push(...q.map(w => w.vit)); mR = V(.14, .05, .2); }
    return { g, base: y, update(tt, joie) {
      ob.visible = !joie; yeux.forEach((m, j) => { m.visible = joie || !outil || (outil === "loupe" && j === 0) || (outil === "telescope" && j === 0); m.scale.y = outil === "telescope" && !joie ? .25 : 1.25; }); ri.visible = joie; bouche.visible = !joie; vits.forEach((v, j) => v(tt, i * .7 + j * 0));
      const saut = joie ? Math.abs(Math.sin(tt * 8 + i * 1.3)) : 0; g.position.y = y + saut * .07; t.rotation.z = joie ? Math.sin(tt * 8 + i) * .08 : Math.sin(tt * 1.4 + i * 2) * .05;
      const R = joie ? V(.2, .44 + saut * .03, .05) : mR, T = joie ? V(-.2, .42 + saut * .03, .06) : mT; placeSeg(br[1], V(.13, .05, 0), R); placeSeg(br[0], V(-.13, .05, 0), T); ma[1].position.copy(R); ma[0].position.copy(T);
      tel.position.set(T.x, T.y + .055, T.z + .035); tel.rotation.set(joie ? 0 : -.28, outil === "telescope" && !joie ? -.5 : 0, 0);
    } };
  };
  const gens = [
    client(-.2, .92, -2.36, { pull: "#e2473b", ch: "#3a2a24", outil: "loupe", coque: "#fffaf0" }, 0),
    client(.2, .9, -2.42, { pull: "#12a16a", ch: "#e9e4f2", peau: "#eeb48c", outil: "jumelles", coque: "#ff7fbb", iris: "#2f8fd0", chauve: true }, 1),
    client(-.05, 1.24, -2.86, { pull: "#f0609f", ch: "#f2b03a", peau: "#f7cfae", outil: "telescope", coque: "#2fc7a0", chignon: true }, 2),
    client(-.4, 1.22, -2.9, { pull: "#2f8fd0", ch: "#1f1720", peau: "#a9713f", outil: "lunettes", coque: "#ffd23f" }, 3),
  ];

  // ---------- le tableau de lettres, imprimé sur un store ----------
  const lettres = [["E", 375], ["F P", 262], ["T O Z", 188], ["L P E D", 134], ["P E C F D", 98]];
  const tx = o.toile(1110, 1560, (g, w, h) => {
    g.fillStyle = "#fffef8"; g.fillRect(0, 0, w, h); g.strokeStyle = "#1b1320"; g.lineWidth = 14; g.strokeRect(7, 7, w - 14, h - 14); g.textAlign = "center"; let y = 34;
    for (const [m, s] of lettres) { g.fillStyle = "#1b1320"; g.font = `900 ${s}px 'Segoe UI Black', sans-serif`; y += s * .86; g.fillText(m, w / 2, y); y += s * .16 + 16; if (s === 134) { g.fillStyle = "#12a150"; g.fillRect(150, y - 6, w - 300, 14); y += 18; } }
    g.fillStyle = "#e2473b"; g.fillRect(150, y + 8, w - 300, 14);
  });
  const geo = new THREE.PlaneGeometry(TW, TH); geo.translate(0, -TH / 2, 0);
  const store = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tx, side: THREE.DoubleSide })); store.position.set(TX, TY, MZ + .1); scene.add(store);
  const rouleau = mesh(o.cyl(.036, .036, TW + .1, 12), "#eef2f8", TX, TY + .02, MZ + .115, scene); rouleau.rotation.z = Math.PI / 2; for (const s of [-1, 1]) mesh(box(.03, .1, .1), "#2b3f7a", TX + s * (TW / 2 + .06), TY + .02, MZ + .1, scene);
  const barre = mesh(box(TW + .02, .03, .026), "#2b3f7a", TX, TY - TH, MZ + .105, scene);
  // la dernière ligne : le même texte, minuscule puis énorme
  const prix = new THREE.Mesh(new THREE.PlaneGeometry(TW * .96, TH * .97), new THREE.MeshBasicMaterial({ map: o.toile(1066, 1513, (g, w, h) => {
    g.fillStyle = "#fffef8"; g.fillRect(0, 0, w, h); g.textAlign = "center"; g.fillStyle = "#1b1320"; g.font = "900 130px 'Segoe UI Black', sans-serif"; g.fillText("CONSULTATION", w / 2, 360, w - 90);
    g.fillStyle = "#e2473b"; g.font = "900 420px 'Segoe UI Black', sans-serif"; g.fillText("300 €", w / 2, 840, w - 70); g.fillStyle = "#1b1320"; g.font = "900 230px 'Segoe UI Black', sans-serif"; g.fillText("PAR ŒIL", w / 2, 1180, w - 90);
  }) })); scene.add(prix);
  const mini = new THREE.Mesh(new THREE.PlaneGeometry(.105, .0075), new THREE.MeshBasicMaterial({ map: o.toile(1400, 100, (g, w, h) => { g.fillStyle = "#fffef8"; g.fillRect(0, 0, w, h); g.fillStyle = "#1b1320"; g.textAlign = "center"; g.font = "800 92px 'Segoe UI', sans-serif"; g.fillText("CONSULTATION : 300 € PAR ŒIL", w / 2, 82, w - 10); }) })); mini.position.set(TX, TY - TH + .085, MZ + .104); scene.add(mini);

  // ---------- Léo : la loupe et le téléphone ; Claude : le miroir du docteur ----------
  const ll = loupe(head, .088, "#3a2a24", "#f2bf98"); ll.g.position.set(.082, .03, .245); ll.g.rotation.z = .55;
  const tel = telephone(arms[1].hand, "#fffaf0", 1.25); tel.position.set(0, .07, .04); tel.rotation.set(-.35, .12, .05);
  const bb = bip.children[0], band = mesh(new THREE.TorusGeometry(.15, .013, 6, 26), "#fffaf0", 0, .088, 0, bb); band.rotation.x = Math.PI / 2; band.scale.y = .9;
  const mir = o.groupe(0, .115, .142, bb); mir.rotation.x = -.3; const dq = mesh(o.cyl(.056, .056, .014, 20), mat("#f3f7fd", { metalness: .35, roughness: .2 }), 0, 0, 0, mir); dq.rotation.x = Math.PI / 2; const tr = new THREE.Mesh(new THREE.CircleGeometry(.014, 14), o.lum("#22336a")); tr.position.z = .009; mir.add(tr);

  const leo = [lx, -.02, lz]; o.jambes("assis", leo, { avance: .42 });
  const leve = n => n === "clients" || n === "joie", ec = (tl.decor || []).find(e => e.etat === "clients"), finPlan = ec ? (tl.lines.find(l => l.start > ec.t)?.start ?? 1e9) - .12 : 0;
  return {
    leo, nuit: false,
    update(t, { etat, pose }) {
      const n = etat.nom, a = t - etat.t, haut = leve(n), avant = leve(etat.avant);
      // le store : il s'enroule en un clin d'œil, puis redescend
      const u = haut ? (avant ? 1 : easeOut(clamp(a / .2))) : avant ? 1 - easeInOut(clamp(a / .4)) : 0, vis = Math.max(.03, 1 - u);
      store.scale.y = vis; tx.repeat.set(1, vis); tx.offset.set(0, 0); barre.position.y = TY - TH * vis + (u > .97 ? Math.abs(Math.sin(a * 26)) * .03 * Math.exp(-a * 5) : 0); rouleau.rotation.x = u * 14;
      gens.forEach(c => { c.g.visible = haut || avant; if (haut || avant) c.update(t, n === "joie"); });
      plaque.visible = n === "joie" || (n === "clients" && t < finPlan);
      // la dernière ligne
      const g = n === "prix" ? backOut(clamp(a / .5)) : 0; prix.visible = n === "prix"; mini.visible = vis > .99 && n !== "prix"; prix.scale.setScalar(lerp(.09, 1, g)); prix.position.set(TX, lerp(TY - TH + .085, TY - TH / 2, g), MZ + .108 + g * .01);
      // loupe, téléphone, gros œil
      ll.g.visible = (pose.loupe || 0) > .5; ll.vit(t, 1.1); tel.visible = (pose.tel || 0) > .5;
      gros.rotation.set(Math.sin(t * .7) * .16, -.25 + Math.sin(t * .9) * .5, 0);
    },
    spots: { home: [.7, 1.5, -.72], near: [.46, 1.3, -.36] },
    shots: {
      // ouverture : le tableau de lettres, la loupe, sous le titre
      leo_hook: (C, H) => ({ p0: V(H.x - .02, H.y + .16, H.z + 3.2), p1: V(H.x - .04, H.y + .1, H.z + 2.75), c0: V(H.x - .22, H.y - .03, H.z), c1: V(H.x - .2, H.y - .07, H.z) }),
      // le tableau, puis sa dernière ligne
      tableau: (C, H) => ({ p0: V(TX + .02, 1.4, .42), p1: V(TX, 1.02, -.66), c0: V(TX, 1.4, MZ), c1: V(TX, .96, MZ) }),
      // la salle d'attente, par l'ouverture
      clients: (C, H) => ({ p0: V(TX + .02, 1.42, .2), p1: V(TX + .01, 1.41, .02), c0: V(TX, 1.4, MZ), c1: V(TX, 1.39, MZ) }),
      lui: (C, H) => ({ p0: V(TX - .14, 1.22, -1.02), p1: V(TX - .15, 1.21, -1.12), c0: V(TX - .17, 1.06, -2.3), c1: V(TX - .17, 1.06, -2.3) }),
      elle: (C, H) => ({ p0: V(TX + .04, 1.46, -1.2), p1: V(TX + .05, 1.46, -1.3), c0: V(TX + .13, 1.4, -2.8), c1: V(TX + .13, 1.4, -2.8) }),
      prix2: (C, H) => ({ p0: V(TX, 1.39, .1), p1: V(TX, 1.385, -.06), c0: V(TX, 1.38, MZ), c1: V(TX, 1.38, MZ) }),
      prix: (C, H) => ({ p0: V(TX + .02, 1.4, .26), p1: V(TX, 1.39, .1), c0: V(TX, 1.38, MZ), c1: V(TX, 1.38, MZ) }),
    },
    desk: { hA: [.37, .72, .2], hB: [-.37, .72, .2], pA: [1, -.4, -.4], pB: [-1, -.4, -.4] },
    type: { hA: [.1, .74, .42], hB: [-.14, .74, .42], head: [.22, 0, 0], lean: .06 },
    poses: {
      // ouverture : la loupe devant l'œil, le téléphone sous le nez
      loupe: { hA: [.215, 1.17, .27], pA: [1, -1, -.2], hB: [-.2, 1.06, .36], pB: [-1, -1, 0], head: [.06, -.1, .04], lookC: 0, brow: .34, browY: .022, o: .5, loupe: 1, tel: 1 },
      // il lit, penché sur l'écran
      lit: { hA: [.2, 1.14, .3], pA: [1, -1, -.2], hB: [-.12, 1.06, .38], pB: [-1, -1, 0], head: [.16, -.06, 0], lookC: 0, brow: .28, browY: .016, lean: .06, loupe: 1, tel: 1 },
      // il plisse les yeux vers le tableau
      plisse: { hA: [.37, .72, .2], hB: [-.2, 1.0, .34], pB: [-1, -1, 0], head: [.04, -.5, 0], lookC: 0, brow: .3, plisse: .62, o: .3, lean: .08, tel: 1 },
      // il se retourne vers la salle d'attente
      tourne: { hA: [.37, .72, .2], hB: [-.46, 1.02, .16], pB: [-1, -1, -.2], head: [-.03, -.85, 0], lookC: 0, brow: -.28, browY: .03, yeux: .4, o: .7 },
      // les mains sur les yeux
      cache: { hA: [.085, 1.44, .215], hB: [-.085, 1.44, .215], pA: [1, -.7, .5], pB: [-1, -.7, .5], head: [.03, 0, .04], lookC: 0, brow: .2, plisse: 1, o: .35 },
    },
    cles: ["loupe", "tel"],
  };
}
