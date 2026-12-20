// Décor « cafe » (épisode 32, humour) : le café de Léo, un soir d'hiver. Le mot de passe du WiFi est écrit à la craie au mur.
// L'imprimante à tickets de la caisse crache un ruban sans fin, « COUCOU LÉO ! », qui coule du comptoir jusqu'au sol.
// À la table 4, un ado rigole devant son téléphone.
// États : "" ça imprime · "invite" : WiFi invité, plus rien ne sort, l'ardoise change, l'ado boude
// · "ticket" : Léo lit le dernier ticket, « TON CROISSANT EST TROP CUIT ».
import outils from "./_outils.js";

export default function cafe(k) {
  const { THREE, scene, renderer, tl, mat, mesh, box, V, rnd, lerp, clamp, easeOut, easeInOut, placeSeg, leo: corps, head, arms } = k;
  const o = outils(k), lx = -.15, lz = -1.1, by = .95, MZ = -2.0, IX = .45;   // IX : l'imprimante
  scene.background = new THREE.Color("#1d2440");
  scene.fog = new THREE.Fog("#2a2440", 10, 30);
  renderer.toneMappingExposure = 1.08;
  scene.add(new THREE.HemisphereLight("#ffe9d2", "#5a3a2a", 1.25));
  for (const x of [-.55, .75]) { o.lampe("#ffc48a", 3.2, 4.5, [x, 2.45, -.75], { ombre: x > 0 }); const g = o.groupe(x, 2.62, -.75); mesh(o.cyl(.004, .004, .5, 4), "#2b2836", 0, .25, 0, g); const c = mesh(new THREE.ConeGeometry(.13, .14, 14, 1, true), mat("#e8a33a", { side: THREE.DoubleSide, emissive: "#ff9a3c", emissiveIntensity: .25 }), 0, -.02, 0, g); c.castShadow = false; mesh(o.ico(.045, 1), o.lum("#fff1cf"), 0, -.08, 0, g); }
  const face = new THREE.DirectionalLight("#fff0de", .75); face.position.set(-1, 2.2, 4); scene.add(face);

  // ---------- la salle : mur bleu canard, lambris, fenêtre sur la rue du soir ----------
  const FEN = { x0: -2.0, x1: -1.25, y0: .95, y1: 2.25 };
  o.piece({ mur: "#2f6f73", murG: "#2a6569", murD: "#367a7e", sol: "#c9a27a", plafond: "#f4eadc", z: MZ, haut: 3.0, fen: FEN });
  mesh(box(12, .85, .03), "#8a5a3c", 0, .425, MZ + .075, scene); mesh(box(12, .04, .05), "#e8bf5a", 0, .87, MZ + .08, scene);
  o.chassis(FEN, MZ + .03, { color: "#f4eadc", nx: 1, ny: 2 });
  const rue = o.toile(64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#1b2457"); gr.addColorStop(.6, "#5b4a8a"); gr.addColorStop(1, "#f29b7a"); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const dehors = mesh(new THREE.PlaneGeometry(1.4, 1.8), new THREE.MeshBasicMaterial({ map: rue }), -1.62, 1.6, MZ - .5, scene); dehors.castShadow = false;
  for (let i = 0; i < 9; i++) { const f = new THREE.Mesh(new THREE.PlaneGeometry(.07, .09), o.lum(i % 3 ? "#ffd38a" : "#7f8fb8")); f.position.set(-1.95 + (i % 3) * .3, 1.1 + Math.floor(i / 3) * .3, MZ - .45); scene.add(f); }

  // ---------- l'ardoise : le WiFi à la craie ----------
  const craie = (lignes) => o.toile(1000, 820, (g, w, h) => {
    g.fillStyle = "#1f2a26"; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(255,255,255,.06)"; for (let i = 0; i < 60; i++) g.fillRect(rnd() * w, rnd() * h, 80 + rnd() * 160, 6);
    g.textAlign = "center"; g.fillStyle = "#f7f3e8";
    for (const [txt, taille, y, c] of lignes) { g.fillStyle = c || "#f7f3e8"; g.font = `900 ${taille}px 'Segoe UI Black', sans-serif`; g.fillText(txt, w / 2, y, w - 70); }
    g.strokeStyle = "#f7f3e8"; g.lineWidth = 8; g.setLineDash([26, 18]); g.strokeRect(34, 34, w - 68, h - 68);
  });
  const A1 = craie([["WIFI", 170, 220, "#ffd166"], ["CAFE-LEO", 120, 400], ["mot de passe :", 74, 540, "#bfe6d6"], ["croissant", 120, 690]]);
  const A2 = craie([["WIFI CLIENTS", 120, 200, "#ffd166"], ["CAFE-LEO-INVITES", 92, 370], ["mot de passe :", 74, 540, "#bfe6d6"], ["croissant", 120, 690]]);
  const ardoise = o.groupe(.88, 1.78, MZ + .08); mesh(box(1.04, .86, .04), "#8a5a3c", 0, 0, 0, ardoise);
  const ard = new THREE.Mesh(new THREE.PlaneGeometry(.96, .78), new THREE.MeshStandardMaterial({ map: A1, roughness: .95 })); ard.position.z = .022; ardoise.add(ard);

  // ---------- derrière Léo : la machine à café, les tasses, les bocaux ----------
  mesh(box(1.5, .9, .45), "#8a5a3c", -.85, .45, -1.72, scene); mesh(box(1.54, .04, .5), "#e9dccb", -.85, .92, -1.72, scene);
  const chrome = mat("#d5dbe6", { metalness: .6, roughness: .25 });
  const mac = o.groupe(-.95, .94, -1.75); mesh(box(.62, .42, .4), chrome, 0, .21, 0, mac); mesh(box(.64, .06, .42), "#c8102e", 0, .45, 0, mac);
  for (const s of [-1, 1]) { mesh(o.cyl(.045, .045, .06, 10), "#2b2836", s * .15, .12, .22, mac); mesh(box(.05, .02, .18), "#2b2836", s * .15, .12, .32, mac); o.tasse(s * .15, -.0, .23, "#fffaf0", { parent: mac }); }
  for (let i = 0; i < 5; i++) o.tasse(-.24 + i * .12, .48, .02, ["#f2843f", "#fffaf0", "#2b8a8f", "#fffaf0", "#e8bf5a"][i], { parent: mac });
  const vap = o.vapeur(-.95 - .15, 1.12, -1.48, { h: .3, opacity: .28 }), vap2 = o.vapeur(-.95 + .15, 1.12, -1.48, { h: .3, opacity: .28 });
  mesh(box(1.5, .04, .3), "#8a5a3c", -.85, 2.0, MZ + .17, scene);
  for (let i = 0; i < 6; i++) { const b = o.groupe(-1.45 + i * .23, 2.02, MZ + .17); mesh(o.cyl(.065, .065, .2, 10), mat("#e6f4ff", { transparent: true, opacity: .45, roughness: .1 }), 0, .1, 0, b); mesh(o.cyl(.058, .058, .12, 10), ["#6b3e26", "#f2d59a", "#3b2117", "#e8a33a", "#6b3e26", "#c8102e"][i], 0, .07, 0, b); mesh(o.cyl(.068, .068, .025, 10), "#8a5a3c", 0, .21, 0, b); }

  // ---------- le comptoir, la caisse et l'imprimante à tickets ----------
  const bois = mat("#a0663a");
  mesh(box(2.9, .05, .64), "#3b2a24", .25, by - .025, -.42, scene);
  mesh(box(2.86, by - .05, .05), bois, .25, (by - .05) / 2, -.12, scene);
  for (let i = 0; i < 9; i++) mesh(box(.04, by - .12, .02), "#8a5a3c", -1.1 + i * .33, (by - .05) / 2, -.09, scene);
  // la caisse (écran tourné vers Léo)
  const caisse = o.groupe(.86, by, -.46); mesh(box(.34, .1, .3), "#2b2836", 0, .05, 0, caisse); const ec = mesh(box(.3, .2, .02), "#2b2836", 0, .2, -.06, caisse); ec.rotation.x = -.35;
  // l'imprimante : son voyant clignote tant qu'elle imprime
  const imp = o.groupe(IX, by, -.44); mesh(box(.17, .12, .2), "#3a3550", 0, .06, 0, imp); mesh(box(.15, .012, .05), "#1b1320", 0, .121, .06, imp);
  const voyant = new THREE.Mesh(o.ico(.012, 1), o.lum("#3dff8f")); voyant.position.set(.06, .09, .101); imp.add(voyant);
  // le ruban : un long ticket qui sort de la fente, glisse sur le comptoir et tombe jusqu'au sol
  const tRuban = o.toile(400, 1600, (g, w, h) => {
    g.fillStyle = "#fffdf6"; g.fillRect(0, 0, w, h); g.fillStyle = "#1b1320"; g.textAlign = "center";
    for (let r = 0; r < 2; r++) { const y0 = r * 800; g.font = "900 104px 'Segoe UI Black', sans-serif"; g.fillText("COUCOU", w / 2, y0 + 170, w - 30); g.fillText("LÉO !", w / 2, y0 + 300, w - 30);
      g.font = "800 58px 'Segoe UI', sans-serif"; g.fillText("— table 4 —", w / 2, y0 + 420, w - 30); g.setLineDash([16, 12]); g.lineWidth = 5; g.strokeStyle = "#1b1320"; g.beginPath(); g.moveTo(30, y0 + 520); g.lineTo(w - 30, y0 + 520); g.stroke(); g.setLineDash([]);
      g.font = "700 46px 'Consolas', monospace"; g.fillText("CAISSE-LEO 192.168.1.42", w / 2, y0 + 610, w - 30); g.fillText("* * * * * * * *", w / 2, y0 + 700, w - 30); }
  });
  tRuban.wrapS = tRuban.wrapT = THREE.RepeatWrapping;
  const chemin = [[by + .072, -.37], [by + .03, -.33], [by + .008, -.27], [by + .006, -.19], [by + .005, -.12], [by - .012, -.088], [by - .06, -.076], [.62, -.07], [.32, -.066], [.1, -.055], [.02, -.01], [.008, .07], [.01, .15], [.02, .2]];
  const ruban = (() => {
    const pts = chemin.map(([y, z]) => V(IX, y, z)), n = pts.length, pos = [], uv = [], idx = []; let L = 0;
    pts.forEach((p, i) => { if (i) L += p.distanceTo(pts[i - 1]); pos.push(p.x - .05, p.y, p.z, p.x + .05, p.y, p.z); uv.push(0, -L / .55, 1, -L / .55); if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tRuban, roughness: .9, side: THREE.DoubleSide })); m.receiveShadow = true; scene.add(m); return m;
  })();
  // les boucles de papier qui s'entassent, sur le comptoir et par terre
  const papier = mat("#fffdf6", { side: THREE.DoubleSide, roughness: .9 });
  const boucles = Array.from({ length: 26 }, (_, i) => { const sol = i % 3 !== 0, r = .045 + rnd() * .05; const b = new THREE.Mesh(new THREE.CylinderGeometry(r, r, .1, 14, 1, true), papier); b.castShadow = true;
    if (sol) b.position.set(IX + (rnd() - .5) * .62, r * .9, .02 + rnd() * .42); else b.position.set(IX - .12 - rnd() * .45, by + r * .9, -.42 + (rnd() - .5) * .34);
    b.rotation.set(0, (rnd() - .5) * 2.4, Math.PI / 2); b.userData = { quand: i * .55 + rnd() * .3 }; b.scale.setScalar(.001); scene.add(b); return b; });

  // ---------- table 4 : l'ado, son téléphone et son chocolat chaud ----------
  const TX = 1.42, TZ = .28;
  mesh(o.cyl(.3, .3, .035, 20), "#e9dccb", TX, .74, TZ, scene); mesh(o.cyl(.03, .04, .72, 8), "#2b2836", TX, .37, TZ, scene); mesh(o.cyl(.2, .22, .02, 16), "#2b2836", TX, .01, TZ, scene);
  const chevalet = o.groupe(TX - .12, .757, TZ + .12); chevalet.rotation.y = -.5; for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(.11, .1), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, map: o.toile(220, 200, (g, w, h) => { g.fillStyle = "#ffd166"; g.fillRect(0, 0, w, h); g.fillStyle = "#1b1320"; g.textAlign = "center"; g.font = "900 170px 'Segoe UI Black', sans-serif"; g.fillText("4", w / 2, 172); }) })); p.position.set(0, .045, s * .02); p.rotation.x = s * .22; chevalet.add(p); }
  o.tasse(TX + .14, .757, TZ - .06, "#fffaf0"); mesh(o.ico(.04, 1), "#fffaf0", TX + .14, .85, TZ - .06, scene).scale.y = .7;
  const ado = o.groupe(TX + .05, 0, TZ - .42); ado.rotation.y = -.55;
  mesh(o.cyl(.06, .06, .5, 8), "#2b2836", 0, .25, 0, ado); mesh(o.cyl(.19, .19, .04, 14), "#2b2836", 0, .5, 0, ado);   // tabouret
  const sweat = mat("#ffcf3a"), peau = "#c98b5b";
  const tor = mesh(o.cyl(.15, .19, .52, 8), sweat, 0, .82, 0, ado); tor.scale.z = .75; const cap = mesh(o.ico(.14, 1), sweat, 0, 1.06, -.1, ado); cap.scale.set(1.2, .7, .8);
  for (const s of [-1, 1]) { const j = mesh(o.cyl(.06, .055, .34, 7), "#3a4a78", s * .08, .56, .16, ado); j.rotation.x = Math.PI / 2; mesh(o.cyl(.055, .05, .42, 7), "#3a4a78", s * .08, .35, .33, ado); mesh(box(.1, .06, .2), "#f1ecfb", s * .08, .03, .38, ado); }
  const at = o.groupe(0, 1.22, .02, ado); mesh(o.ico(.12, 1), peau, 0, 0, 0, at); mesh(o.ico(.128, 1), "#1f1720", 0, .045, -.03, at);
  const casq = o.groupe(0, .07, 0, at); casq.rotation.y = Math.PI; mesh(new THREE.SphereGeometry(.13, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), "#e2473b", 0, 0, 0, casq); const vis = mesh(box(.16, .015, .1), "#e2473b", 0, .005, .14, casq);
  const ayeux = [-1, 1].map(e => { const m = new THREE.Mesh(new THREE.SphereGeometry(.016, 8, 6), o.lum("#20182a")); m.position.set(e * .044, .02, .108); m.scale.set(1, 1.2, .6); at.add(m); return m; });
  const rire = mesh(new THREE.TorusGeometry(.036, .009, 5, 12, Math.PI), "#6a2430", 0, -.04, .108, at); rire.rotation.z = Math.PI;
  const boude = mesh(new THREE.TorusGeometry(.028, .008, 5, 12, Math.PI), "#6a2430", 0, -.062, .11, at); boude.visible = false;
  const abr = [0, 1].map(() => mesh(o.cyl(.05, .045, 1, 6), sweat, 0, 0, 0, ado)), ama = [0, 1].map(() => mesh(o.ico(.04, 0), peau, 0, 0, 0, ado));
  const atel = o.groupe(0, 0, 0, ado); mesh(box(.085, .165, .012), "#1b1320", 0, 0, 0, atel);
  const ecr = (fond, l1, l2) => o.toile(240, 460, (g, w, h) => { g.fillStyle = fond; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "900 44px 'Segoe UI Black', sans-serif"; g.fillText(l1, w / 2, 200, w - 20); g.font = "800 34px 'Segoe UI', sans-serif"; g.fillText(l2, w / 2, 260, w - 20); });
  const sOui = new THREE.Mesh(new THREE.PlaneGeometry(.075, .148), new THREE.MeshBasicMaterial({ map: ecr("#12b76a", "IMPRIMER", "CAISSE-LEO") })), sNon = new THREE.Mesh(new THREE.PlaneGeometry(.075, .148), new THREE.MeshBasicMaterial({ map: ecr("#5b6078", "AUCUN", "appareil") }));
  for (const s of [sOui, sNon]) { s.position.z = .0065; atel.add(s); } atel.rotation.x = -.5;

  // ---------- Léo : tablier de barista ; le dernier ticket ----------
  const tab = new THREE.Mesh(new THREE.CylinderGeometry(.254, .236, .42, 8, 1, true, -.72, 1.44), mat("#6b3e26", { side: THREE.DoubleSide })); tab.position.set(0, .77, .004); tab.castShadow = true; corps.add(tab);
  for (const s of [-1, 1]) { const b = mesh(box(.03, .24, .012), "#6b3e26", s * .1, 1.07, .222, corps); b.rotation.set(-.14, 0, s * -.3); }
  const dernier = new THREE.Mesh(new THREE.PlaneGeometry(.13, .2), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .9, map: o.toile(260, 400, (g, w, h) => { g.fillStyle = "#fffdf6"; g.fillRect(0, 0, w, h); g.fillStyle = "#1b1320"; g.textAlign = "center"; g.font = "900 48px 'Segoe UI Black', sans-serif"; ["TON", "CROISSANT", "EST TROP", "CUIT"].forEach((l, i) => g.fillText(l, w / 2, 95 + i * 72, w - 16)); g.font = "700 28px 'Segoe UI', sans-serif"; g.fillText("— table 4 —", w / 2, 380, w - 16); }) }));
  dernier.position.set(-.07, .09, .03); arms[0].hand.add(dernier);

  const leo = [lx, .36, lz]; o.jambes("debout", leo);
  const eInv = (tl.decor || []).find(e => e.etat === "invite"), arret = eInv ? eInv.t : 1e9;   // l'imprimante s'arrête net au WiFi invité
  return {
    leo, nuit: false,
    update(t, { etat, pose }) {
      const n = etat.nom, a = t - etat.t, calme = n === "invite" || n === "ticket";
      // le ruban défile tant que ça imprime ; il s'arrête net au WiFi invité
      const tt = Math.min(t, arret); tRuban.offset.y = (tt * .55) % 1;
      voyant.material.color.set(calme ? "#5b6078" : Math.sin(t * 22) > 0 ? "#3dff8f" : "#0d5a32");
      imp.position.y = by + (calme ? 0 : Math.abs(Math.sin(t * 30)) * .004);
      boucles.forEach(b => { const s = easeOut(clamp((tt + 2.5 - b.userData.quand) / .4)); b.scale.setScalar(Math.max(.001, s)); });
      ard.material.map = calme ? A2 : A1;
      vap(t); vap2(t);
      // l'ado : il rigole et tapote ; au WiFi invité, il boude
      const tap = calme ? 0 : Math.max(0, Math.sin(t * 13)) * .02, rit = calme ? 0 : Math.abs(Math.sin(t * 7)) * .03;
      const Pd = V(.07, .98 + tap, .25), Pg = V(-.07, .96, .25);
      placeSeg(abr[0], V(.17, 1.0, .02), Pd); placeSeg(abr[1], V(-.17, 1.0, .02), Pg); ama[0].position.copy(Pd); ama[1].position.copy(Pg);
      atel.position.set(0, 1.03, .27); sOui.visible = !calme; sNon.visible = calme; rire.visible = !calme; boude.visible = calme;
      at.position.y = 1.22 + rit; at.rotation.set(calme ? .05 : .32 + rit * 2, calme ? .3 : 0, calme ? -.1 : Math.sin(t * 7) * .05);
      ayeux.forEach(m => { m.scale.y = calme ? .6 : (t % 2.9 < .12 ? .15 : .5); });
      // le dernier ticket, dans sa main
      dernier.visible = (pose.ticket || 0) > .5;
    },
    surf: { x0: -1.2, x1: 1.7, z0: -.74, z1: -.1, y: by + .006 },
    spots: { home: [-.86, 1.82, -.62], near: [-.6, 1.62, -.26] },
    shots: {
      // ouverture : Léo, l'imprimante folle et la montagne de papier, sous le titre
      leo_hook: (C, H) => ({ p0: V(H.x + .45, H.y - .02, H.z + 3.35), p1: V(H.x + .4, H.y - .06, H.z + 2.85), c0: V(H.x + .33, H.y - .5, H.z + .4), c1: V(H.x + .31, H.y - .52, H.z + .4) }),
      // le ruban, de près : « COUCOU LÉO ! »
      ticket: () => ({ p0: V(IX + .06, by + .5, .26), p1: V(IX + .04, by + .42, .12), c0: V(IX, by, -.25), c1: V(IX, by, -.25) }),
      // la table 4
      table: () => ({ p0: V(TX - .62, 1.36, 1.55), p1: V(TX - .54, 1.33, 1.33), c0: V(TX + .02, 1.14, TZ - .3), c1: V(TX + .02, 1.13, TZ - .3) }),
      // l'ardoise qui change
      ardoise: () => ({ p0: V(.86, 1.74, .25), p1: V(.87, 1.76, .02), c0: V(.88, 1.76, MZ), c1: V(.88, 1.76, MZ) }),
    },
    desk: { hA: [.3, .71, .43], hB: [-.3, .71, .43], pA: [1, -.5, -.3], pB: [-1, -.5, -.3] },
    type: { hA: [.08, .73, .5], hB: [-.12, .73, .5], pA: [1, -.8, 0], pB: [-1, -.8, 0], head: [.22, -.06, 0], lean: .12 },
    poses: {
      // il lit le dernier ticket, tenu à deux mains
      lit: { hA: [.09, 1.22, .36], pA: [1, -1, .1], hB: [-.13, 1.2, .36], pB: [-1, -1, .1], head: [.2, 0, 0], lookC: 0, brow: .3, browY: .02, o: .3, ticket: 1 },
    },
    cles: ["ticket"],
  };
}
