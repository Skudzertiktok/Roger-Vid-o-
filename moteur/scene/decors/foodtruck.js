// Décor « foodtruck » (épisode 33, humour) : le camion à pizzas de Léo, un soir, sur une place pleine de guirlandes.
// Sur la carrosserie, un grand QR code « SCANNEZ LE MENU » ; la file brandit des téléphones rouges : « QR CODE DÉSACTIVÉ ».
// Alors Léo lit le menu au mégaphone.
// États : "" écrans rouges, la file râle · "ok" : un nouveau QR code est collé par-dessus, les écrans passent au vert (le menu),
// la file saute de joie.
import outils from "./_outils.js";

export default function foodtruck(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, rnd, lerp, clamp, easeOut, easeInOut, backOut, placeSeg, nightSky, arms } = k;
  const o = outils(k), lx = -.15, lz = -1.1, PL = .25, by = 1.2, FZ = -.35;   // PL : plancher du camion ; by : la tablette du guichet ; FZ : le flanc
  const QX = -1.1, QY = 1.98;   // le QR code
  scene.background = new THREE.Color("#0b0f2a");
  scene.fog = new THREE.Fog("#141433", 10, 34);
  renderer.toneMappingExposure = 1.1;
  nightSky();
  scene.add(new THREE.HemisphereLight("#8f9bd8", "#2a2238", .75));
  const four = o.lampe("#ff9a4a", 4.5, 3.2, [lx + .25, 2.0, -1.75]);                      // le four, dans le camion
  o.lampe("#ffe2b8", 2.6, 4.5, [lx, 2.75, -.6], { ombre: true });                          // néon du guichet
  const face = new THREE.DirectionalLight("#ffd9b0", .85); face.position.set(-1.2, 3.2, 4.5); scene.add(face);
  const bleu = new THREE.DirectionalLight("#8fa6ff", .5); bleu.position.set(3, 2.5, 2); scene.add(bleu);

  // ---------- la place : pavés, immeubles, guirlandes ----------
  const sol = mesh(new THREE.PlaneGeometry(40, 30), "#3a3346", 0, 0, 2, scene); sol.rotation.x = -Math.PI / 2; sol.receiveShadow = true;
  for (let i = 0; i < 30; i++) { const d = mesh(new THREE.PlaneGeometry(.9, .012), "#4a4258", -6 + (i % 10) * 1.3, .002, -1 + Math.floor(i / 10) * .9, scene); d.rotation.x = -Math.PI / 2; }
  o.ville({ couleurs: ["#2b2f55", "#3a2c4e", "#23385a", "#3d3156"], allumees: .5, lumiere: "#ffcf73", n: 22, z: -7.5, y: -.2, haut: [1.8, 3.8] });
  const guirl = [];
  for (const [z, y0, n] of [[-3.2, 3.3, 30], [.6, 3.4, 26]]) for (let i = 0; i < n; i++) { const u = i / (n - 1), x = lerp(-3.6, 3.6, u), y = y0 - Math.sin(u * Math.PI) * .55;
    const b = new THREE.Mesh(o.ico(.035, 1), o.lum(["#ffd166", "#ff8fa3", "#8fe3ff", "#b6ff8a"][i % 4])); b.position.set(x, y, z); scene.add(b); guirl.push(b); }

  // ---------- le camion : flanc bleu-vert, bande crème, guichet ouvert ----------
  const car = mat("#2fb3a8", { roughness: .55 }), creme = mat("#f4ead2"), X0 = -1.85, X1 = 1.55, Y0 = PL, Y1 = 2.85, G = { x0: -.78, x1: .58, y0: by, y1: 2.55 };
  const bloc = (x0, x1, y0, y1, m = car) => mesh(box(x1 - x0, y1 - y0, .08), m, (x0 + x1) / 2, (y0 + y1) / 2, FZ, scene);
  bloc(X0, G.x0, Y0, Y1); bloc(G.x1, X1, Y0, Y1); bloc(G.x0, G.x1, Y0, G.y0); bloc(G.x0, G.x1, G.y1, Y1);
  mesh(box(X1 - X0 + .01, .14, .09), creme, (X0 + X1) / 2, 1.05, FZ, scene); mesh(box(X1 - X0 + .01, .05, .09), "#e2473b", (X0 + X1) / 2, .96, FZ, scene);
  mesh(box(X1 - X0, .1, 1.7), "#269a90", (X0 + X1) / 2, Y1 + .05, FZ - .82, scene);                       // toit
  mesh(box(X1 - X0, PL - .18, 1.6), "#1f2433", (X0 + X1) / 2, .18 + (PL - .18) / 2, FZ - .82, scene);       // dessous
  for (const x of [X0 + .02, X1 - .02]) mesh(box(.06, Y1 - Y0, 1.66), car, x, (Y0 + Y1) / 2, FZ - .82, scene);
  for (const x of [-1.25, 1.0]) { const r = mesh(o.cyl(.33, .33, .26, 18), "#17141f", x, .33, FZ + .02, scene); r.rotation.x = Math.PI / 2; const j = mesh(o.cyl(.15, .15, .27, 12), "#c9cfdd", x, .33, FZ + .02, scene); j.rotation.x = Math.PI / 2; }
  // dedans : plancher, mur du fond, four à pizza qui rougeoie, boîtes à pizza
  mesh(box(X1 - X0, .04, 1.6), "#8a8f9e", (X0 + X1) / 2, PL, FZ - .82, scene);
  mesh(box(X1 - X0, Y1 - PL, .06), "#d9e0e6", (X0 + X1) / 2, (PL + Y1) / 2, -1.95, scene);
  const fo = o.groupe(lx + .55, PL, -1.7); mesh(box(.8, .9, .45), "#7a7f8e", 0, .45, 0, fo); const dome = mesh(new THREE.SphereGeometry(.42, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat("#b35a3a", { roughness: .9 }), 0, .9, 0, fo); dome.scale.set(1, .8, .6);
  const bouche = new THREE.Mesh(new THREE.CircleGeometry(.17, 16, 0, Math.PI), o.lum("#ff8a2a")); bouche.position.set(0, .93, .26); fo.add(bouche);
  for (let i = 0; i < 6; i++) mesh(box(.42, .05, .42), i % 2 ? "#f4ead2" : "#e9dcc3", lx - .85, PL + .03 + i * .055, -1.62, scene);
  // tablette du guichet, auvent relevé, néon
  mesh(box(G.x1 - G.x0 + .2, .05, .34), "#c9cfdd", (G.x0 + G.x1) / 2, by - .02, FZ + .1, scene);
  const auv = mesh(box(G.x1 - G.x0 + .3, .04, .62), "#e2473b", (G.x0 + G.x1) / 2, G.y1 + .14, FZ + .3, scene); auv.rotation.x = .38;
  for (let i = 0; i < 7; i++) mesh(box(.1, .012, .63), "#f4ead2", G.x0 - .1 + i * .22, G.y1 + .15, FZ + .3, scene).rotation.x = .38;
  // une pizza qui fume sur la tablette
  const pz = o.groupe(.25, by + .01, FZ + .1); mesh(o.cyl(.16, .16, .02, 20), "#e8b86a", 0, .01, 0, pz); mesh(o.cyl(.14, .14, .022, 20), "#d8452f", 0, .012, 0, pz);
  for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .03 + (i % 3) * .035; mesh(o.cyl(.022, .022, .026, 8), i % 2 ? "#fff1c9" : "#7a2d35", Math.cos(a) * r, .013, Math.sin(a) * r, pz); }
  const fumee = o.vapeur(.25, by + .05, FZ + .1, { h: .3, opacity: .3 });
  // l'enseigne sur le toit
  const ens = new THREE.Mesh(new THREE.PlaneGeometry(1.9, .42), new THREE.MeshBasicMaterial({ transparent: true, map: o.toile(1520, 336, (g, w, h) => { g.fillStyle = "#1f2433"; g.beginPath(); g.roundRect(0, 0, w, h, 60); g.fill(); g.strokeStyle = "#ffd166"; g.lineWidth = 16; g.beginPath(); g.roundRect(14, 14, w - 28, h - 28, 50); g.stroke(); g.fillStyle = "#ffd166"; g.textAlign = "center"; g.font = "900 220px 'Segoe UI Black', sans-serif"; g.fillText("PIZZA LÉO", w / 2, 250, w - 80); }) }));
  ens.position.set(-.15, Y1 + .38, FZ - .3); scene.add(ens);
  // à droite du guichet : « LE MENU ? DANS LE QR CODE »
  const pan = new THREE.Mesh(new THREE.PlaneGeometry(.62, .5), new THREE.MeshStandardMaterial({ roughness: .9, map: o.toile(620, 500, (g, w, h) => { g.fillStyle = "#1f2a26"; g.fillRect(0, 0, w, h); g.strokeStyle = "#f7f3e8"; g.lineWidth = 10; g.strokeRect(14, 14, w - 28, h - 28); g.fillStyle = "#f7f3e8"; g.textAlign = "center"; g.font = "900 84px 'Segoe UI Black', sans-serif"; g.fillText("LE MENU ?", w / 2, 150, w - 50); g.font = "800 60px 'Segoe UI', sans-serif"; g.fillText("dans le", w / 2, 250, w - 50); g.font = "900 92px 'Segoe UI Black', sans-serif"; g.fillStyle = "#ffd166"; g.fillText("QR CODE", w / 2, 360, w - 50); g.beginPath(); g.moveTo(170, 440); g.lineTo(250, 395); g.lineTo(250, 422); g.lineTo(450, 422); g.lineTo(450, 458); g.lineTo(250, 458); g.lineTo(250, 485); g.closePath(); g.fill(); }) }));
  pan.position.set(1.02, 1.78, FZ + .045); scene.add(pan);

  // ---------- le QR code : l'ancien (mort) et le nouveau ----------
  const motif = (g, x0, y0, s, graine) => { let r = graine; const al = () => { r = (r * 9301 + 49297) % 233280; return r / 233280; };
    const n = 25, c = s / n; g.fillStyle = "#fff"; g.fillRect(x0, y0, s, s); g.fillStyle = "#111";
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (al() < .5) g.fillRect(x0 + i * c, y0 + j * c, c + .5, c + .5);
    for (const [a, b] of [[0, 0], [n - 7, 0], [0, n - 7]]) { g.fillStyle = "#fff"; g.fillRect(x0 + a * c - c, y0 + b * c - c, c * 9, c * 9); g.fillStyle = "#111"; g.fillRect(x0 + a * c, y0 + b * c, c * 7, c * 7); g.fillStyle = "#fff"; g.fillRect(x0 + (a + 1) * c, y0 + (b + 1) * c, c * 5, c * 5); g.fillStyle = "#111"; g.fillRect(x0 + (a + 2) * c, y0 + (b + 2) * c, c * 3, c * 3); } };
  const etiquette = (fond, titre, graine, bas) => o.toile(560, 700, (g, w, h) => { g.fillStyle = fond; g.beginPath(); g.roundRect(0, 0, w, h, 40); g.fill(); g.fillStyle = "#1b1320"; g.textAlign = "center"; g.font = "900 64px 'Segoe UI Black', sans-serif"; g.fillText(titre, w / 2, 86, w - 40); motif(g, 60, 120, 440, graine); g.font = "800 44px 'Segoe UI', sans-serif"; g.fillStyle = "#1b1320"; g.fillText(bas, w / 2, 650, w - 40); });
  const vieux = new THREE.Mesh(new THREE.PlaneGeometry(.46, .575), new THREE.MeshStandardMaterial({ roughness: .8, map: etiquette("#ffd166", "SCANNEZ LE MENU", 7, "QR gratuit · essai 14 j") }));
  vieux.position.set(QX, QY, FZ + .045); scene.add(vieux);
  const neuf = new THREE.Mesh(new THREE.PlaneGeometry(.46, .575), new THREE.MeshStandardMaterial({ roughness: .8, map: etiquette("#7fe3c9", "LE MENU", 42, "tonsite.fr/menu") }));
  neuf.position.set(QX, QY, FZ + .05); scene.add(neuf);

  // ---------- la file : de dos, les téléphones brandis vers nous ----------
  const ecran = (fond, l1, l2, l3) => o.toile(300, 560, (g, w, h) => { g.fillStyle = fond; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "900 64px 'Segoe UI Black', sans-serif"; g.fillText(l1, w / 2, 210, w - 24); g.fillText(l2, w / 2, 285, w - 24); g.font = "800 36px 'Segoe UI', sans-serif"; g.fillText(l3, w / 2, 370, w - 24); });
  const ERT = o.toile(560, 390, (g, w, h) => { g.fillStyle = "#e2473b"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "900 76px 'Segoe UI Black', sans-serif"; g.fillText("QR CODE", w / 2, 140, w - 30); g.fillText("DÉSACTIVÉ", w / 2, 225, w - 30); g.font = "800 40px 'Segoe UI', sans-serif"; g.fillText("fin de l'essai gratuit", w / 2, 300, w - 30); });
  const EVT = o.toile(560, 390, (g, w, h) => { g.fillStyle = "#12b76a"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "900 80px 'Segoe UI Black', sans-serif"; g.fillText("MENU", w / 2, 100); g.font = "800 44px 'Segoe UI', sans-serif"; ["Margherita 9 €", "4 fromages 11 €", "Calzone 12 €"].forEach((l, i) => g.fillText(l, w / 2, 190 + i * 70, w - 40)); });
  const ER = ecran("#e2473b", "QR CODE", "DÉSACTIVÉ", "fin de l'essai gratuit"), EV = o.toile(300, 560, (g, w, h) => { g.fillStyle = "#12b76a"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "900 70px 'Segoe UI Black', sans-serif"; g.fillText("MENU", w / 2, 120); g.font = "800 36px 'Segoe UI', sans-serif"; ["Margherita 9 €", "4 fromages 11 €", "Calzone 12 €"].forEach((l, i) => { g.fillStyle = "rgba(255,255,255,.18)"; g.fillRect(24, 170 + i * 110, w - 48, 86); g.fillStyle = "#fff"; g.fillText(l, w / 2, 226 + i * 110, w - 60); }); });
  const gens = [];
  const client = (x, z, { s = 1, manteau, ch = "#3a2a24", bonnet = null, peau = "#f2bf98", ry = 0, tablette = false, i = 0 }) => {
    const g = o.groupe(x, 0, z); g.scale.setScalar(s); g.rotation.y = ry;
    const cp = mesh(o.cyl(.17, .22, 1.0, 8), manteau, 0, .95, 0, g); cp.scale.z = .72; const ep = mesh(o.ico(.19, 1), manteau, 0, 1.42, 0, g); ep.scale.set(1.05, .42, .7);
    for (const e of [-1, 1]) mesh(o.cyl(.065, .06, .5, 7), "#2b2836", e * .09, .25, 0, g);
    const t = o.groupe(0, 1.6, 0, g); mesh(o.ico(.125, 1), peau, 0, 0, 0, t);
    if (bonnet) { const b = new THREE.Mesh(new THREE.SphereGeometry(.136, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat(bonnet)); b.position.y = .025; t.add(b); mesh(new THREE.TorusGeometry(.128, .028, 6, 14), "#fffaf0", 0, .03, 0, t).rotation.x = Math.PI / 2; mesh(o.ico(.042, 1), "#fffaf0", 0, .17, 0, t); }
    else mesh(o.ico(.135, 1), ch, 0, .035, -.03, t);
    const yeux = [-1, 1].map(e => { const m = new THREE.Mesh(new THREE.SphereGeometry(.017, 8, 6), o.lum("#20182a")); m.position.set(e * .045, .02, .108); m.scale.set(1, 1.3, .6); t.add(m); return m; });
    const sourc = [-1, 1].map(e => { const b = mesh(box(.05, .012, .012), ch === "#f2b03a" ? "#b07a1a" : "#2b2026", e * .046, .065, .112, t); return b; });
    const fache = mesh(new THREE.TorusGeometry(.03, .008, 5, 12, Math.PI), "#6a2430", 0, -.07, .11, t), joie = mesh(new THREE.TorusGeometry(.036, .009, 5, 12, Math.PI), "#6a2430", 0, -.04, .11, t); joie.rotation.z = Math.PI;
    const br = [0, 1].map(() => mesh(o.cyl(.045, .04, 1, 6), manteau, 0, 0, 0, g)), ma = [0, 1].map(() => mesh(o.ico(.042, 0), peau, 0, 0, 0, g));
    const [w, h] = tablette ? [.3, .21] : [.1, .19], tel = o.groupe(0, 0, 0, g); mesh(box(w, h, .014), "#1b1320", 0, 0, 0, tel);
    const sr = new THREE.Mesh(new THREE.PlaneGeometry(w * .88, h * .88), new THREE.MeshBasicMaterial({ map: tablette ? ERT : ER })), sv = new THREE.Mesh(new THREE.PlaneGeometry(w * .88, h * .88), new THREE.MeshBasicMaterial({ map: tablette ? EVT : EV }));
    for (const e of [sr, sv]) { e.position.z = .0075; tel.add(e); }
    const ph = i * 1.9;
    gens.push((tt, ok) => {
      sr.visible = !ok; sv.visible = ok; fache.visible = !ok; joie.visible = ok;
      sourc.forEach((b, j) => { b.rotation.z = (j ? -1 : 1) * (ok ? -.15 : .45); b.position.y = ok ? .075 : .06; });
      const saut = ok ? Math.abs(Math.sin(tt * 7 + ph)) : 0, rale = ok ? 0 : Math.sin(tt * 2.2 + ph);
      g.position.y = saut * .08;
      // le téléphone brandi vers nous ; l'autre main râle, ou applaudit
      const T = tablette ? V(0, 2.12 + saut * .06, .22) : V(.2, 1.76 + saut * .1, .16), L = ok ? V(-.2, 1.8 + saut * .12, .08) : tablette ? V(-.12, 2.04, .2) : V(-.3, 1.25 + Math.max(0, rale) * .15, .12);
      placeSeg(br[0], V(.18, 1.4, 0), tablette ? V(.13, 2.06, .2) : T); placeSeg(br[1], V(-.18, 1.4, 0), L); ma[0].position.copy(tablette ? V(.13, 2.06, .2) : T); ma[1].position.copy(L);
      tel.position.set(T.x, T.y + (tablette ? .02 : .1), T.z + .02); tel.rotation.set(-.1, 0, (tablette ? 0 : -.08) + Math.sin(tt * 1.7 + ph) * .05);
      t.rotation.set(ok ? -.12 : .02, ok ? 0 : Math.sin(tt * 2.6 + ph) * .3, 0);
      yeux.forEach(m => { m.scale.y = ((tt + ph) % 3.1) < .12 ? .2 : 1.3; });
    });
  };
  client(-1.68, .3, { manteau: "#e2473b", bonnet: "#ffd23f", i: 0, ry: .3 });
  client(-.98, .16, { manteau: "#ff9f1c", ch: "#f2b03a", i: 1, s: .72, ry: .08, tablette: true });   // l'enfant et sa tablette, à côté du QR code
  client(-2.15, .75, { manteau: "#2f8fd0", ch: "#1f1720", i: 2, s: 1.05, ry: .4 });
  client(-1.12, 1.3, { manteau: "#12a16a", bonnet: "#e2473b", i: 3, s: .97, ry: .2 });
  client(-2.75, .5, { manteau: "#7b4fe0", bonnet: "#1f1720", i: 4, s: 1.04, ry: .5 });

  // ---------- Léo : le mégaphone ----------
  const meg = o.groupe(0, .02, .03, arms[0].hand);
  const cone = mesh(new THREE.ConeGeometry(.12, .3, 16, 1, true), mat("#fffaf0", { side: THREE.DoubleSide }), 0, 0, .15, meg); cone.rotation.x = -Math.PI / 2;
  mesh(new THREE.TorusGeometry(.12, .018, 6, 18), "#e2473b", 0, 0, .3, meg);
  const em = mesh(o.cyl(.035, .035, .08, 10), "#e2473b", 0, 0, -.02, meg); em.rotation.x = Math.PI / 2; mesh(box(.035, .1, .045), "#2b2836", 0, -.07, .06, meg);
  const leo = [lx, .36 + PL, lz]; o.jambes("debout", leo, { sol: PL });
  const eOk = (k.tl.decor || []).find(e => e.etat === "ok"), tOk = eOk ? eOk.t : 1e9;
  return {
    leo, nuit: true,
    update(t, { pose }) {
      const ok = t >= tOk, a = t - tOk;
      gens.forEach(f => f(t, ok, a));
      // le nouveau QR code arrive par-dessus l'ancien, avec un petit rebond
      const c = ok ? backOut(clamp(a / .45)) : 0; neuf.visible = ok; neuf.scale.setScalar(Math.max(.001, c)); neuf.rotation.z = (1 - c) * .5;
      guirl.forEach((b, i) => b.material.color.setScalar((ok ? .75 : .5) + .3 * Math.max(0, Math.sin(t * 2.5 + i * 1.3))));
      four.intensity = 4.2 + Math.sin(t * 9) * .4 + Math.sin(t * 23) * .2; bouche.material.color.setRGB(1, .5 + .1 * Math.sin(t * 9), .16);
      fumee(t);
      meg.visible = (pose.mega || 0) > .5; meg.rotation.y = -.65 * (pose.megd ?? 1);
    },
    surf: { x0: G.x0 - .1, x1: G.x1 + .1, z0: FZ - .07, z1: FZ + .27, y: by + .006 },
    spots: { home: [.3, 2.02, -.68], near: [.18, 1.88, -.45] },
    shots: {
      // ouverture (avant l'arrivée de Claude) : Léo au guichet avec son mégaphone, le QR code et la file, sous le titre
      ouverture: () => ({ p0: V(-.52, 1.78, 3.2), p1: V(-.5, 1.76, 2.65), c0: V(-.58, 1.68, -1.1), c1: V(-.58, 1.68, -1.1) }),
      // par-dessus l'épaule : le téléphone rouge devant le QR code
      qr: () => ({ p0: V(-1.0, 1.87, 1.38), p1: V(-1.02, 1.86, 1.1), c0: V(-1.06, 1.86, FZ), c1: V(-1.06, 1.85, FZ) }),
    },
    desk: { hA: [.3, .71, .43], hB: [-.3, .71, .43], pA: [1, -.5, -.3], pB: [-1, -.5, -.3] },
    type: { hA: [.08, .73, .5], hB: [-.12, .73, .5], pA: [1, -.8, 0], pB: [-1, -.8, 0], head: [.22, -.06, 0], lean: .12 },
    poses: {
      // le mégaphone à la bouche, l'autre main sur la hanche
      megaphone: { hA: [.06, 1.36, .3], pA: [1, -1, .3], hB: [-.29, .72, .08], pB: [-1, .1, -.5], head: [-.04, 0, 0], lookC: 0, brow: -.1, browY: .02, o: .7, mega: 1, megd: 1 },
      // pareil, tout penaud
      pardon: { hA: [.1, 1.34, .3], pA: [1, -1, .3], hB: [-.25, .78, .2], pB: [-1, -.4, -.2], head: [.1, .15, .05], lookC: .6, brow: .38, browY: .02, o: .25, mega: 1, megd: -1 },
    },
    cles: ["mega", "megd"],
  };
}
