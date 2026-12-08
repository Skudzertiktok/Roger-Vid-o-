// Outils communs aux décors (scene/decors/<set>.js) : pièce, fenêtre, ciel, jambes de Léo, objets, chat, pluie, neige.
// Tout est déterministe : les fonctions « update(t) » ne dépendent que du temps t.
export default function outils(k) {
  const { THREE, scene, mat, mesh, box, V, rnd, clamp, lerp, smooth, easeOut, easeInOut, backOut, placeSeg } = k;
  const cyl = (r0, r1, h, n = 8) => new THREE.CylinderGeometry(r0, r1, h, n);
  const ico = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);
  const lum = (color, o = {}) => new THREE.MeshBasicMaterial({ color, ...o });          // matière qui ne dépend pas de la lumière
  const groupe = (x = 0, y = 0, z = 0, parent = scene) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
  function toile(w, h, draw) {
    const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); draw(g, w, h);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
    tx.userData = { g, w, h }; return tx;
  }

  // ---------- lumières ----------
  function soleil(color, force, pos, cible = [0, .9, -1], { ombre = true, champ = 3 } = {}) {
    const l = new THREE.DirectionalLight(color, force); l.position.set(...pos); l.target.position.set(...cible); scene.add(l.target);
    if (ombre) {
      l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.bias = -.0012; l.shadow.normalBias = .02;
      Object.assign(l.shadow.camera, { left: -champ, right: champ, top: champ, bottom: -champ, near: .3, far: 16 });
    }
    scene.add(l); return l;
  }
  function lampe(color, force, dist, pos, { ombre = false, decroit = 1.7 } = {}) {
    const l = new THREE.PointLight(color, force, dist, decroit); l.position.set(...pos);
    if (ombre) { l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -.002; }
    scene.add(l); return l;
  }

  // ---------- ciel, nuages, soleil, ville, sapins ----------
  function ciel(stops, { y = 4, z = -14, w = 46, h = 24 } = {}) {
    const tx = toile(16, 512, (g, W, H) => { const gr = g.createLinearGradient(0, 0, 0, H); for (const [p, c] of stops) gr.addColorStop(p, c); g.fillStyle = gr; g.fillRect(0, 0, W, H); });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tx, fog: false })); m.position.set(0, y, z); scene.add(m); return m;
  }
  function disque(color, r, x, y, z = -13.6, o = {}) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(r, 28), lum(color, { fog: false, ...o })); m.position.set(x, y, z); scene.add(m); return m;
  }
  function nuage(x, y, z, s = 1, color = "#ffffff", o = {}) {
    const g = groupe(x, y, z), m = lum(color, { fog: false, ...o });
    for (const [a, b, r] of [[0, 0, .5], [.55, -.05, .38], [-.55, -.08, .36], [.2, .25, .34], [-.25, .2, .3]]) { const p = new THREE.Mesh(ico(r, 1), m); p.position.set(a, b, 0); p.scale.set(1.2, .7, .4); g.add(p); }
    g.scale.setScalar(s); return g;
  }
  // immeubles au loin ; part de fenêtres allumées de 0 à 1
  function ville({ couleurs, allumees = .5, lumiere = "#ffcf73", n = 22, z = -6, y = -1, haut = [1.4, 3] }) {
    const lm = lum(lumiere);
    for (let i = 0; i < n; i++) {
      const w = .8 + rnd() * 1.2, h = haut[0] + rnd() * (haut[1] - haut[0]), d = .8 + rnd() * .8, x = -7 + i * 14 / n + rnd() * .4, zz = z - rnd() * 3.5;
      const b = mesh(box(w, h, d), mat(couleurs[i % couleurs.length], { roughness: 1 }), x, h / 2 + y, zz, scene); b.castShadow = b.receiveShadow = false;
      for (let j = 0; j < 12; j++) if (rnd() < allumees) { const f = new THREE.Mesh(new THREE.PlaneGeometry(.11, .15), lm); f.position.set(x + (rnd() - .5) * (w - .2), y + .3 + rnd() * (h - .5), zz + d / 2 + .01); scene.add(f); }
    }
  }
  function sapin(x, y, z, s = 1, neige = false, vert = "#2f6b57") {
    const g = groupe(x, y, z); mesh(cyl(.06, .08, .3, 6), "#6b4a35", 0, .15, 0, g);
    [[.5, .62, .55], [.4, .56, .95], [.28, .5, 1.32]].forEach(([r, h, yy]) => {
      mesh(new THREE.ConeGeometry(r, h, 7), vert, 0, yy, 0, g);
      if (neige) { const n = mesh(new THREE.ConeGeometry(r * .78, h * .55, 7), "#f4f8ff", 0, yy + h * .24, 0, g); n.castShadow = false; }
    });
    g.scale.setScalar(s); return g;
  }

  // ---------- pièce : mur du fond percé d'une ouverture { x0, x1, y0, y1 }, murs de côté, sol, plafond ----------
  function piece({ mur, murG = mur, murD = null, sol, plafond, z = -1.9, gauche = -2.1, droite = 2.4, haut = 3.2, fen = null, profond = 8 }) {
    const m = mat(mur), X0 = -6, X1 = 6, bloc = (x0, x1, y0, y1) => { if (x1 - x0 > .001 && y1 - y0 > .001) mesh(box(x1 - x0, y1 - y0, .12), m, (x0 + x1) / 2, (y0 + y1) / 2, z, scene); };
    if (!fen) bloc(X0, X1, 0, haut);
    else { bloc(X0, fen.x0, 0, haut); bloc(fen.x1, X1, 0, haut); bloc(fen.x0, fen.x1, 0, fen.y0); bloc(fen.x0, fen.x1, fen.y1, haut); }
    mesh(new THREE.PlaneGeometry(12, profond), mat(sol), 0, 0, z + profond / 2, scene).rotation.x = -Math.PI / 2;   // sol et plafond s'arrêtent au mur
    const g = mesh(new THREE.PlaneGeometry(profond, haut), mat(murG), gauche, haut / 2, z + profond / 2, scene); g.rotation.y = Math.PI / 2;
    if (murD) { const d = mesh(new THREE.PlaneGeometry(profond, haut), mat(murD), droite, haut / 2, z + profond / 2, scene); d.rotation.y = -Math.PI / 2; }
    if (plafond) mesh(new THREE.PlaneGeometry(12, profond), mat(plafond), 0, haut, z + profond / 2, scene).rotation.x = Math.PI / 2;
  }
  // encadrement de fenêtre avec croisillons
  function chassis({ x0, x1, y0, y1 }, z, { color = "#efe6d6", nx = 1, ny = 1, ep = .05, rebord = true } = {}) {
    const m = mat(color);
    for (let i = 0; i <= nx + 0; i++) mesh(box(ep, y1 - y0 + ep, .1), m, lerp(x0, x1, i / nx), (y0 + y1) / 2, z, scene);
    for (let j = 0; j <= ny; j++) mesh(box(x1 - x0 + ep, ep, .1), m, (x0 + x1) / 2, lerp(y0, y1, j / ny), z, scene);
    if (rebord) mesh(box(x1 - x0 + .18, .04, .2), m, (x0 + x1) / 2, y0 - .02, z + .07, scene);
  }
  // rideau plissé
  function rideau(x, y0, y1, z, color, plis = 5, pas = .07) {
    const m = mat(color, { side: THREE.DoubleSide });
    for (let i = 0; i < plis; i++) { const p = mesh(box(pas * 1.05, y1 - y0, .035), m, x + (i - (plis - 1) / 2) * pas, (y0 + y1) / 2, z + (i % 2 ? .03 : 0), scene); p.rotation.y = (i % 2 ? 1 : -1) * .35; }
  }
  // rayon de soleil : un voile clair translucide, de la fenêtre vers le sol
  function rayon(a, b, c, d, color = "#ffe9b8", opacity = .13) {
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3));
    const m = new THREE.Mesh(g, lum(color, { transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); scene.add(m); return m;
  }

  // ---------- jambes de Léo (le buste, lui, peut se pencher) ----------
  // hanche et sol en coordonnées du décor ; mode "assis" (genoux vers nous) ou "debout"
  function jambes(mode, [x, y, z], { jean = "#2f3560", basket = "#f1ecfb", semelle = "#f2843f", ecart = .12, avance = .46, sol = 0, croise = false } = {}) {
    const j = mat(jean), g = groupe();
    const seg = (a, b, r0, r1) => { const m = mesh(cyl(r1, r0, 1, 7), j, 0, 0, 0, g); placeSeg(m, a, b); };
    const bas = mesh(cyl(.23, .21, .14, 7), j, x, y + .53, z, g); bas.scale.z = .9;
    for (const s of [-1, 1]) {
      const H = V(x + s * ecart * .85, y + .55, z + .02);
      let K, A;
      if (mode === "assis") { K = V(x + s * (ecart + .04), y + .55, z + avance); A = V(x + s * (ecart + .03), sol + .1, z + avance + .04); }
      else { K = V(x + s * (ecart + .01), (y + .55 + sol) / 2 + .03, z + .05); A = V(x + s * (ecart + .02) + (croise ? -s * .2 : 0), sol + .1, z + (croise && s > 0 ? .12 : .01)); }
      seg(H, K, .095, .08); seg(K, A, .078, .06); mesh(ico(.082, 1), j, K.x, K.y, K.z, g);
      const pied = mesh(box(.11, .075, .24), mat(basket), A.x, sol + .055, A.z + .06, g); pied.rotation.y = s * .12;
      const sem = mesh(box(.115, .025, .25), mat(semelle), A.x, sol + .014, A.z + .06, g); sem.rotation.y = s * .12;
    }
    return g;
  }

  // ---------- objets ----------
  function ordi(x, y, z, { ry = 0, ouv = .28, ecran = null, coque = "#dcd9e8", w = .42, parent = scene } = {}) {
    const g = groupe(x, y, z, parent); g.rotation.y = ry;
    mesh(box(w, .018, .29), coque, 0, .009, 0, g);
    mesh(box(w * .88, .004, .12), "#3a3350", 0, .02, -.04, g);
    const lid = groupe(0, .018, -.145, g); lid.rotation.x = -ouv;
    mesh(box(w, .28, .014), coque, 0, .14, 0, lid);
    const tx = toile(512, 340, ecran || ((c, W, H) => { c.fillStyle = "#0f1430"; c.fillRect(0, 0, W, H); const cl = ["#8fb3ff", "#c7a8ff", "#ffa064", "#5ce1b9"]; for (let i = 0; i < 10; i++) { c.fillStyle = cl[i % 4]; c.fillRect(26 + (i % 3) * 24, 26 + i * 29, 120 + (i * 73) % 240, 13); } }));
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(w * .93, .25), new THREE.MeshBasicMaterial({ map: tx })); sc.position.set(0, .143, .0085); lid.add(sc);
    const st = new THREE.Mesh(new THREE.CircleGeometry(.03, 8), mat("#f2843f")); st.position.set(0, .15, -.0085); st.rotation.y = Math.PI; lid.add(st);
    return { g, lid, tx, dessine(fn) { fn(tx.userData.g, tx.userData.w, tx.userData.h); tx.needsUpdate = true; } };
  }
  // vapeur au-dessus d'une tasse ou d'une casserole
  function vapeur(x, y, z, { n = 5, h = .28, r = .022, opacity = .35, parent = scene } = {}) {
    const ps = Array.from({ length: n }, (_, i) => { const m = new THREE.Mesh(ico(r, 1), lum("#ffffff", { transparent: true, opacity: 0, depthWrite: false })); parent.add(m); return { m, p: i / n }; });
    return t => ps.forEach(({ m, p }) => { const a = (t * .35 + p) % 1; m.position.set(x + Math.sin(a * 7 + p * 9) * .018, y + a * h, z + Math.cos(a * 5 + p * 4) * .012); m.scale.setScalar(.6 + a * 1.6); m.material.opacity = opacity * Math.sin(Math.PI * a); });
  }
  function tasse(x, y, z, color = "#f2843f", { liquide = "#4a2d1f", parent = scene } = {}) {
    const g = groupe(x, y, z, parent); mesh(cyl(.042, .036, .085, 10), color, 0, .043, 0, g); mesh(cyl(.036, .036, .004, 10), liquide, 0, .084, 0, g);
    const an = mesh(new THREE.TorusGeometry(.024, .007, 5, 10), color, .048, .045, 0, g); an.rotation.y = 0; return g;
  }
  function plante(x, y, z, s = 1, { pot = "#c96d52", vert = ["#3f9b6e", "#4fb07e", "#2f7f5a"], haut = .5 } = {}) {
    const g = groupe(x, y, z); mesh(cyl(.14, .1, .22, 8), pot, 0, .11, 0, g); mesh(cyl(.125, .125, .01, 8), "#4a3226", 0, .222, 0, g);
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4, r = .06 + rnd() * .13, h = .28 + rnd() * haut, l = mesh(ico(.085 + rnd() * .05, 0), vert[i % vert.length], Math.cos(a) * r, h, Math.sin(a) * r, g);
      l.scale.set(.55, 1.5, .28); l.rotation.set(rnd() - .5, a, (rnd() - .5) * 1.1);
      const t = mesh(cyl(.006, .008, 1, 4), vert[2], 0, 0, 0, g); placeSeg(t, V(0, .2, 0), V(Math.cos(a) * r, h, Math.sin(a) * r));
    }
    g.scale.setScalar(s); return g;
  }
  function carton(x, y, z, w, h, d, ry = 0, { etiquette = true, color = "#c79a68" } = {}) {
    const g = groupe(x, y + h / 2, z); g.rotation.y = ry; mesh(box(w, h, d), color, 0, 0, 0, g);
    mesh(box(w * 1.004, h * 1.004, .05), "#e7c99a", 0, 0, 0, g);
    if (etiquette) { const e = mesh(new THREE.PlaneGeometry(Math.min(.14, w * .42), Math.min(.1, h * .42)), "#fbf7ef", -w * .2, h * .05, d / 2 + .003, g); e.castShadow = false; mesh(new THREE.PlaneGeometry(.06, .012), "#1b1320", -w * .2, h * .05, d / 2 + .005, g).castShadow = false; }
    return g;
  }
  function cadre(x, y, z, w, h, draw, { ry = 0, bois = "#6b4a35", bord = .025 } = {}) {
    const g = groupe(x, y, z); g.rotation.y = ry; mesh(box(w + bord * 2, h + bord * 2, .025), bois, 0, 0, 0, g);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: toile(320, Math.round(320 * h / w), draw), roughness: .9 })); p.position.z = .015; g.add(p); return g;
  }
  function livres(x0, y, z, n, d = .18, axe = "x", coul = ["#c7a8ff", "#ffa064", "#2b8a8f", "#f1ecfb", "#e2654a", "#ffd166"]) {
    let p = 0; for (let i = 0; i < n; i++) { const w = .032 + rnd() * .03, h = .15 + rnd() * .09; const b = mesh(axe === "x" ? box(w, h, d) : box(d, h, w), coul[(i * 5 + n) % coul.length], axe === "x" ? x0 + p + w / 2 : x0, y + h / 2, axe === "x" ? z : z + p + w / 2, scene); if (i === n - 1) b.rotation[axe === "x" ? "z" : "x"] = axe === "x" ? .16 : -.16; p += w + .006; }
    return p;
  }

  // ---------- météo ----------
  function pluie({ x0, x1, y0, y1, z0, z1, n = 260, v = 7, long = .22, vent = .08, color = "#cfe0ff", opacity = .5 }) {
    const pos = new Float32Array(n * 6), d = Array.from({ length: n }, () => [lerp(x0, x1, rnd()), rnd(), lerp(z0, z1, rnd()), .8 + rnd() * .5]);
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color, transparent: true, opacity, fog: false })); m.frustumCulled = false; scene.add(m);
    const H = y1 - y0;
    return t => { d.forEach(([x, p, z, s], i) => { const y = y1 - ((p * H + t * v * s) % H), o = i * 6; pos[o] = x; pos[o + 1] = y; pos[o + 2] = z; pos[o + 3] = x + vent * long; pos[o + 4] = y + long; pos[o + 5] = z; }); g.attributes.position.needsUpdate = true; };
  }
  function neige({ x0, x1, y0, y1, z0, z1, n = 220, v = .55, r = .022, color = "#ffffff" }) {
    const m = new THREE.InstancedMesh(ico(r, 0), lum(color, { fog: false }), n); m.frustumCulled = false; scene.add(m);
    const d = Array.from({ length: n }, () => [lerp(x0, x1, rnd()), rnd(), lerp(z0, z1, rnd()), .6 + rnd() * .8, rnd() * 6.28]), M = new THREE.Matrix4(), H = y1 - y0;
    return t => { d.forEach(([x, p, z, s, a], i) => { M.makeScale(s, s, s); M.setPosition(x + Math.sin(t * .9 * s + a) * .16, y1 - ((p * H + t * v * s) % H), z + Math.cos(t * .7 + a) * .08); m.setMatrixAt(i, M); }); m.instanceMatrix.needsUpdate = true; };
  }

  // ---------- le chat (noir et blanc, très sérieux) ----------
  // update(t, { mode: "assis" | "pain", regard: [x, y] (tête), patte: 0..1 (tape), oreilles: 0..1 (vexé), lent: 0..1 (clignement lent) })
  function chat({ poil = "#2b2636", blanc = "#f7f2e9", iris = "#c9e265", collier = "#f2843f" } = {}) {
    const g = groupe(), n = mat(poil), b = mat(blanc), rose = mat("#e88f97");
    const assis = groupe(0, 0, 0, g), pain = groupe(0, 0, 0, g);
    { const c = mesh(ico(.13, 1), n, 0, .165, -.03, assis); c.scale.set(.9, 1.28, .98); const p = mesh(ico(.085, 1), b, 0, .2, .055, assis); p.scale.set(.78, 1.3, .62);
      for (const s of [-1, 1]) { const h = mesh(ico(.075, 1), n, s * .085, .065, -.01, assis); h.scale.set(.75, .85, 1.25); const j = mesh(cyl(.021, .024, .17, 6), n, s * .04, .09, .085, assis); j.rotation.x = -.08; const f = mesh(ico(.031, 1), b, s * .042, .02, .105, assis); f.scale.set(.9, .65, 1.25); } }
    { const c = mesh(ico(.15, 1), n, 0, .095, -.04, pain); c.scale.set(.92, .66, 1.42); const p = mesh(ico(.085, 1), b, 0, .085, .115, pain); p.scale.set(1, .75, .7); }
    const pattes = [-1, 1].map(s => { const p = groupe(s * .05, .075, .12, pain); const j = mesh(cyl(.02, .022, .12, 6), n, 0, 0, .05, p); j.rotation.x = Math.PI / 2; const f = mesh(ico(.03, 1), b, 0, -.005, .115, p); f.scale.set(.95, .7, 1.1); return p; });
    const tete = groupe(0, 0, 0, g);
    { const c = mesh(ico(.1, 1), n, 0, 0, 0, tete); c.scale.set(1.12, .96, .95); const m = mesh(ico(.052, 1), b, 0, -.032, .068, tete); m.scale.set(1.2, .78, .8); const fl = mesh(ico(.03, 0), b, 0, .03, .086, tete); fl.scale.set(.42, 1.35, .4);
      const nez = mesh(new THREE.ConeGeometry(.012, .014, 4), rose, 0, -.012, .112, tete); nez.rotation.x = Math.PI;
      const bo = mat("#4a2f3a"); for (const s of [-1, 1]) { const l = mesh(box(.024, .004, .004), bo, s * .011, -.034, .111, tete); l.rotation.z = s * -.5;
        for (const a of [-.16, 0, .16]) { const w = mesh(box(.085, .0022, .0022), lum("#fbf7ef"), s * .088, -.02 + a * .09, .085, tete); w.rotation.z = s * a; w.rotation.y = s * .35; w.castShadow = false; } } }
    const oreilles = [-1, 1].map(s => { const o = groupe(s * .062, .075, -.005, tete); mesh(new THREE.ConeGeometry(.038, .085, 4), n, 0, .03, 0, o); const i = mesh(new THREE.ConeGeometry(.02, .05, 4), rose, 0, .026, .014, o); i.castShadow = false; return o; });
    const yeux = [-1, 1].map(s => { const e = groupe(s * .042, .012, .083, tete); const ir = new THREE.Mesh(new THREE.SphereGeometry(.021, 8, 6), mat(iris, { emissive: iris, emissiveIntensity: .25, roughness: .4 })); ir.scale.set(1, 1, .5); e.add(ir); const pu = new THREE.Mesh(new THREE.SphereGeometry(.0165, 8, 6), lum("#15101a")); pu.scale.set(.5, 1, .5); pu.position.z = .0045; e.add(pu); const hl = new THREE.Mesh(new THREE.SphereGeometry(.0045, 5, 4), lum("#ffffff")); hl.position.set(.005, .007, .0125); e.add(hl); e.userData = { pu }; return e; });
    const col = mesh(new THREE.TorusGeometry(.066, .011, 5, 12), collier, 0, 0, 0, g); const gr = mesh(ico(.017, 0), mat("#ffd166", { metalness: .3, roughness: .4 }), 0, 0, 0, g);
    const queue = Array.from({ length: 9 }, (_, i) => mesh(cyl(.0245 - i * .0012, .0255 - i * .0012, 1, 6), i > 6 ? b : n, 0, 0, 0, g)), bout = mesh(ico(.017, 1), b, 0, 0, 0, g);
    function update(t, { mode = "assis", regard = [0, 0], patte = 0, oreilles: vexe = 0, lent = 0 } = {}) {
      const as = mode === "assis"; assis.visible = as; pain.visible = !as;
      const resp = Math.sin(t * 2.1) * .004;
      tete.position.set(0, (as ? .365 : .205) + resp, as ? .035 : .15);
      tete.rotation.set(regard[0] + Math.sin(t * .8) * .03, regard[1] + Math.sin(t * .6 + 1) * .05, Math.sin(t * .5) * .04);
      col.position.set(0, as ? .29 : .15, as ? .03 : .115); col.rotation.x = as ? 1.45 : 1.1; gr.position.set(0, as ? .268 : .108, as ? .098 : .168);
      const cl = (t + .7) % 3.7, ferme = Math.max(cl < .14 ? 1 : 0, lent);
      yeux.forEach(e => e.scale.set(1, Math.max(.08, 1 - ferme * .92), 1));
      oreilles.forEach((o, i) => { const s = i ? 1 : -1; o.rotation.set(-vexe * .5, 0, -s * (.12 + vexe * .95) + (((t * 1.3 + i * .4) % 4.3) < .12 ? s * .3 : 0)); });
      pattes.forEach((p, i) => { const a = patte * Math.max(0, Math.sin(t * 13 + i * 3.14)); p.rotation.x = -a * .75; p.position.y = .075 + a * .035; });
      const pt = u => { const w = Math.sin(t * 2.6 - u * 2.4) * .055 * u; return as ? V(-.05 - u * .17 + w, .035 + u * u * .2 + Math.abs(w) * .4, -.1 - Math.sin(u * 2.6) * .05) : V(.03 + u * .12 + w * 1.4, .06 + u * u * .26, -.2 - u * .07); };
      queue.forEach((q, i) => placeSeg(q, pt(i / 9), pt((i + 1.12) / 9)));
      bout.position.copy(pt(1));
    }
    update(0);
    return { g, update };
  }

  return { cyl, ico, lum, groupe, toile, soleil, lampe, ciel, disque, nuage, ville, sapin, piece, chassis, rideau, rayon, jambes, ordi, vapeur, tasse, plante, carton, cadre, livres, pluie, neige, chat };
}
