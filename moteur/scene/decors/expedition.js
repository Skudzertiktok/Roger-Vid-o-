// Décor « expedition » (épisode 22, technique) : l'atelier des colis de Noël, un après-midi de neige. Une plume dans une boîte géante : la balance affiche 19 kg.
// États : "" la grande boîte sur la balance · "petite" : une petite boîte, 0,3 kg (le chat a disparu de l'étagère) · "occupe" : le chat est dans la grande boîte.
// Indice pour ceux qui revoient la vidéo : le chat fixe la boîte dès la première image.
import outils from "./_outils.js";

export default function expedition(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, rnd, lerp, clamp, easeOut, backOut, fairyLights, head, arms } = k;
  const o = outils(k), lx = -.1, by = .93;
  scene.background = new THREE.Color("#dbe8f6");
  scene.fog = new THREE.Fog("#e4edf8", 9, 26);
  renderer.toneMappingExposure = 1.08;
  scene.add(new THREE.HemisphereLight("#f4f8ff", "#86705c", 1.3));
  o.soleil("#fff0d6", 2.0, [-1.9, 3.5, 2.7], [-.1, .9, -.9], { champ: 2.8 });
  const face = new THREE.DirectionalLight("#ffe9d2", .7); face.position.set(1.5, 1.9, 4); scene.add(face);
  const froid = new THREE.DirectionalLight("#cfe2ff", 1.0); froid.position.set(3, 2.6, -4); scene.add(froid);

  // dehors : neige, sapins, la camionnette qui attend les colis
  const fen = { x0: .22, x1: 1.8, y0: 0, y1: 2.42 };
  o.ciel([[0, "#9dbde3"], [.6, "#d9e7f6"], [1, "#fff4e4"]]);
  mesh(new THREE.PlaneGeometry(16, 12), "#f5f9ff", 0, -.03, -8.1, scene).rotation.x = -Math.PI / 2;
  for (const [x, z, s] of [[.1, -8, 1.7], [2.7, -7.2, 1.9], [3.4, -8.4, 1.5], [-.9, -7.4, 1.4]]) o.sapin(x, 0, z, s, true, "#3a7a66");
  const van = o.groupe(1.12, 0, -5.4); mesh(box(1.5, 1.55, .06), "#39415c", 0, 1.02, -.6, van); for (const s of [-1, 1]) { mesh(box(.07, 1.6, 2.2), "#ffffff", s * .77, 1.05, -.6, van); const p = o.groupe(s * .8, 1.05, .52, van); p.rotation.y = s * 2.1; mesh(box(.74, 1.5, .05), "#ffffff", s * -.37, 0, 0, p); mesh(box(.5, .34, .06), "#bcd9f2", s * -.37, .42, 0, p); const r = mesh(o.cyl(.22, .22, .16, 12), "#2a2438", s * .66, .22, .2, van); r.rotation.z = Math.PI / 2; }
  mesh(box(1.6, .07, 2.2), "#ffffff", 0, 1.86, -.6, van); mesh(box(1.6, .1, 2.2), "#f5f9ff", 0, 1.94, -.6, van).castShadow = false; mesh(box(1.6, .1, 1.2), "#8f9bb5", 0, .27, -.1, van);
  for (const [x, y, w, h, c] of [[-.46, .32, .5, .4, "#d3a672"], [.06, .32, .46, .52, "#c79a68"], [.5, .32, .34, .34, "#e0b481"], [-.42, .72, .42, .34, "#c79a68"], [.12, .84, .4, .3, "#e0b481"]]) mesh(box(w, h, .5), c, x, y + h / 2, .12, van);
  const neige = o.neige({ x0: -.4, x1: 3.2, y0: 0, y1: 3.6, z0: -5, z1: -2.5, n: 260, r: .022 });

  // l'atelier : murs vert sapin, grande porte relevée, guirlande lumineuse
  o.piece({ mur: "#2f6f5c", murG: "#2a6453", sol: "#b98f68", gauche: -1.9, haut: 3.3, z: -2.15, fen });
  for (const x of [fen.x0, fen.x1]) mesh(box(.09, 2.46, .18), "#f2c14e", x, 1.22, -2.1, scene); const rou = mesh(o.cyl(.13, .13, 1.7, 10), "#d7dde8", 1.01, 2.5, -2.0, scene); rou.rotation.z = Math.PI / 2; for (let i = 0; i < 3; i++) mesh(box(1.56, .07, .03), i % 2 ? "#c3ccda" : "#d7dde8", 1.01, 2.4 - i * .075, -2.08, scene);
  fairyLights(Array.from({ length: 17 }, (_, i) => V(-1.85 + i * .23, 2.78 - Math.abs(Math.sin(i * Math.PI / 4)) * .2, -1.98)), [.25, .7]);

  // l'étagère : cartons, rubans
  for (const y of [1.46, 2.06]) mesh(box(1.5, .04, .36), "#d3a672", -1.06, y, -1.95, scene); for (const x of [-.36, -1.76]) mesh(box(.05, 1.2, .05), "#8a6446", x, 1.74, -1.8, scene);
  const colis = (x, y, z, w, h, d, c, ruban, parent = scene) => { const g = o.groupe(x, y, z, parent); mesh(box(w, h, d), c, 0, h / 2, 0, g); if (ruban) { const a = mesh(box(.035, h * 1.01, d * 1.02), ruban, 0, h / 2, 0, g), b = mesh(box(w * 1.02, h * 1.01, .035), ruban, 0, h / 2, 0, g); a.castShadow = b.castShadow = false; for (const s of [-1, 1]) { const n = mesh(new THREE.ConeGeometry(.032, .07, 4), ruban, s * .035, h + .02, 0, g); n.rotation.z = s * Math.PI / 2; } } return g; };
  colis(-1.12, 1.48, -1.95, .26, .24, .24, "#d3a672", "#e2473b"); colis(-1.46, 1.48, -1.95, .34, .32, .26, "#c79a68", null); colis(-.58, 2.08, -1.95, .3, .2, .24, "#f1ecfb", "#7b4fe0"); colis(-.98, 2.08, -1.95, .24, .3, .24, "#e0b481", "#e2473b"); colis(-1.4, 2.08, -1.95, .36, .24, .26, "#d3a672", "#ffd166");

  // le tapis roulant : les colis de Noël défilent
  const ty = .72, tz = -1.6; mesh(box(4.4, .05, .04), "#6b7690", 0, ty - .02, tz + .22, scene); mesh(box(4.4, .05, .04), "#6b7690", 0, ty - .02, tz - .22, scene); for (const x of [-1.5, -.2, 1.1]) mesh(box(.05, ty, .4), "#59627c", x, ty / 2 - .03, tz, scene);
  const rouleaux = Array.from({ length: 30 }, (_, i) => { const r = mesh(o.cyl(.022, .022, .42, 6), "#c3ccda", -2.1 + i * .145, ty, tz, scene); r.rotation.x = Math.PI / 2; return r; });
  const file = [[.34, .3, "#d3a672", "#e2473b"], [.26, .2, "#f1ecfb", "#7b4fe0"], [.4, .24, "#c79a68", null], [.24, .34, "#e0b481", "#2b8a8f"], [.32, .18, "#ffd166", "#e2473b"], [.28, .28, "#d3a672", "#ffffff"], [.38, .2, "#c79a68", "#5ce1b9"]].map(([w, h, c, r], i) => { const g = colis(0, ty + .022, tz, w, h, .3, c, r); g.userData.p = i / 7; return g; });

  // l'établi : plateau, façade en carton avec ses pictogrammes
  mesh(box(1.9, .05, .66), "#f0d7b4", -.1, by - .025, -.42, scene); mesh(box(1.84, by - .06, .03), "#c79a68", -.1, (by - .06) / 2, -.12, scene);
  const fa = new THREE.Mesh(new THREE.PlaneGeometry(1.5, .46), new THREE.MeshStandardMaterial({ roughness: .95, transparent: true, map: o.toile(1500, 460, (g, w, h) => {
    g.fillStyle = "#6b4426"; g.textAlign = "center"; g.font = "900 190px 'Segoe UI Black', sans-serif"; g.fillText("FRAGILE", w / 2, 300);
    for (const x of [110, w - 110]) { g.beginPath(); g.moveTo(x, 110); g.lineTo(x + 62, 200); g.lineTo(x + 24, 200); g.lineTo(x + 24, 320); g.lineTo(x - 24, 320); g.lineTo(x - 24, 200); g.lineTo(x - 62, 200); g.fill(); } }) })); fa.position.set(-.1, .46, -.1); scene.add(fa);

  // la balance et son afficheur
  const bx = -.56, bz = -.42, plat = o.groupe(bx, by, bz); mesh(box(.62, .03, .46), "#8f9bb5", 0, .015, 0, plat); mesh(box(.58, .03, .42), "#dfe5ef", 0, .052, 0, plat);
  const aff = o.groupe(-.03, by, -.17); aff.rotation.y = -.06; aff.scale.setScalar(.88); mesh(box(.56, .27, .07), "#232a3f", 0, .17, 0, aff); for (const s of [-.2, .2]) mesh(box(.03, .05, .12), "#232a3f", s, .02, 0, aff);
  const cadran = (txt, c, fond, taille = 212) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.5, .21), new THREE.MeshBasicMaterial({ map: o.toile(750, 315, (g, w, h) => { g.fillStyle = fond; g.fillRect(0, 0, w, h); g.fillStyle = c; g.textAlign = "center"; g.font = `900 ${taille}px 'Segoe UI Black', sans-serif`; g.fillText(txt, w / 2, h / 2 + taille * .36); }) })); m.position.set(0, .17, .037); aff.add(m); return m; };
  const c19 = cadran("19 KG", "#ff5a4a", "#2a0d10"), c03 = cadran("0,3 KG", "#5dffb0", "#06281a", 190), cOc = cadran("OCCUPÉ", "#ffffff", "#e2473b", 168), lueur = o.lampe("#ff5a4a", .5, 1.1, [.12, by + .25, 0]);

  // la plume
  const forme = new THREE.Shape(); forme.moveTo(0, 0); forme.bezierCurveTo(.03, .03, .052, .12, .014, .215); forme.lineTo(0, .232); forme.bezierCurveTo(-.034, .18, -.052, .11, -.026, .075); forme.lineTo(-.012, .082); forme.lineTo(-.022, .05); forme.lineTo(0, 0);
  const geoP = new THREE.ShapeGeometry(forme, 7), plume = (parent, s = 1) => { const g = o.groupe(0, 0, 0, parent), v = new THREE.Mesh(geoP, mat("#ffffff", { side: THREE.DoubleSide, emissive: "#ffffff", emissiveIntensity: .25 })); v.castShadow = true; g.add(v); mesh(o.cyl(.0022, .004, .28, 4), "#f2843f", 0, .085, .002, g); g.scale.setScalar(s); return g; };

  // la grande boîte ouverte (60 × 40 × 40), vide ; au fond, la plume
  const gb = o.groupe(bx, by + .068, bz), W = .6, H = .4, D = .4, ep = .012, ka = "#cf9f69", ki = "#b98a56";
  mesh(box(W, ep, D), ki, 0, ep / 2, 0, gb); for (const s of [-1, 1]) { mesh(box(W, H, ep), ka, 0, H / 2, s * D / 2, gb); mesh(box(ep, H, D), ka, s * W / 2, H / 2, 0, gb); }
  const rabat = (w, d, x, z, rx, rz) => { const g = o.groupe(x, H, z, gb); g.rotation.set(rx, 0, rz); mesh(box(w, ep, d), ka, 0, 0, 0, g).position.set(x ? Math.sign(x) * w / 2 : 0, 0, z ? Math.sign(z) * d / 2 : 0); };
  rabat(W, .19, 0, D / 2, .95, 0); rabat(W, .19, 0, -D / 2, .55, 0); rabat(.19, D, W / 2, 0, 0, -.5); rabat(.19, D, -W / 2, 0, 0, .6);
  const et = new THREE.Mesh(new THREE.PlaneGeometry(.34, .17), new THREE.MeshStandardMaterial({ roughness: .9, map: o.toile(510, 255, (g, w, h) => { g.fillStyle = "#fffaf0"; g.fillRect(0, 0, w, h); g.fillStyle = "#1b1320"; g.font = "900 50px 'Segoe UI Black', sans-serif"; g.fillText("60 × 40 × 40", 34, 92); g.fillStyle = "#7b4fe0"; g.fillRect(34, 130, 300, 24); g.fillRect(34, 178, 220, 24); }) })); et.position.set(.07, .17, D / 2 + ep / 2 + .003); gb.add(et);
  const pf = plume(gb, 1); pf.position.set(-.04, .03, .02); pf.rotation.set(-Math.PI / 2, 0, -.5);

  // la petite boîte, la plume en main, l'étiquette sur le front, le chat
  const pb = colis(bx, by + .068, bz, .24, .075, .17, "#d3a672", "#e2473b"); pb.rotation.y = .2;
  const main = plume(arms[0].hand, .85); main.position.set(0, .02, .05); main.rotation.set(.1, 0, .1);
  const eti = new THREE.Mesh(new THREE.PlaneGeometry(.215, .08), new THREE.MeshBasicMaterial({ map: o.toile(430, 160, (g, w, h) => { g.fillStyle = "#e2473b"; g.fillRect(0, 0, w, h); g.strokeStyle = "#fff"; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20); g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "900 88px 'Segoe UI Black', sans-serif"; g.fillText("FRAGILE", w / 2, 112); }) })); eti.position.set(.02, .152, .222); eti.rotation.set(-.18, 0, .1); head.add(eti);
  const chat = o.chat();

  // ruban adhésif, mètre
  const sc = o.groupe(.56, by, -.4); const t1 = mesh(new THREE.TorusGeometry(.055, .024, 6, 14), "#b5814a", 0, .075, 0, sc); t1.rotation.y = .5; mesh(box(.2, .03, .07), "#e2473b", .02, .015, 0, sc);
  const me = mesh(box(.42, .006, .035), "#ffd23f", .5, by + .004, -.2, scene); me.rotation.y = .12; for (let i = 0; i < 9; i++) { const l = mesh(box(.003, .007, i % 3 ? .014 : .024), "#1b1320", .5 - .18 + i * .045, by + .0045, -.2 - (i - 4) * .0054, scene); l.castShadow = false; }

  const leo = [lx, .36, -1.08]; o.jambes("debout", leo);
  return {
    leo, nuit: false,
    update(t, { etat, pose }) {
      const n = etat.nom, a = t - etat.t, oc = n === "occupe", pe = n === "petite";
      neige(t); rouleaux.forEach((r, i) => { r.rotation.y = t * 4 + i; });
      file.forEach(g => { g.position.x = ((g.userData.p * 4.3 + t * .2) % 4.3) - 2.15; });
      gb.visible = !pe; pf.visible = !oc; pb.visible = pe; pb.scale.setScalar(pe ? Math.max(.01, backOut(clamp(a / .35))) : 1);
      c19.visible = n === ""; c03.visible = pe; cOc.visible = oc; aff.position.set(oc ? bx + .03 : -.03, by, oc ? -.13 : -.17); lueur.color.set(pe ? "#5dffb0" : "#ff5a4a"); c19.material.color.setScalar(.9 + .1 * Math.sin(t * 7));
      main.visible = (pose.plume || 0) > .5;
      // le chat : sur l'étagère, il fixe la boîte ; puis il n'y est plus ; puis il est dedans, très digne
      chat.g.visible = !pe;
      if (oc) { const m = easeOut(clamp(a / .4)); chat.g.position.set(bx, by + .09 + m * .12, bz - .02); chat.g.rotation.y = .28; chat.g.scale.setScalar(1.12); chat.update(t, { mode: "assis", regard: [-.02, .05], lent: clamp((a - 1.0) / .3) * (1 - clamp((a - 1.7) / .3)) }); }
      else { chat.g.position.set(-.76, 1.48, -1.84); chat.g.rotation.y = .12; chat.g.scale.setScalar(1.08); chat.update(t, { mode: "assis", regard: [.3, .02] }); }
    },
    surf: { x0: -1.04, x1: .84, z0: -.74, z1: -.1, y: by + .006 },
    spots: { home: [.58, 1.87, -.7], near: [.34, 1.66, -.32] },
    shots: {
      // ouverture : la boîte géante et l'afficheur rouge sous le titre, le chat derrière
      leo_hook: (C, h) => ({ p0: V(h.x + .12, h.y + .22, h.z + 3.65), p1: V(h.x + .1, h.y + .16, h.z + 3.25), c0: V(h.x - .05, h.y - .06, h.z), c1: V(h.x - .06, h.y - .1, h.z) }),
      // « une plume » : on plonge dans la boîte, presque vide
      dedans: () => ({ p0: V(bx + .1, 3.2, .62), p1: V(bx + .06, 2.95, .42), c0: V(bx + .04, 1.12, -.5), c1: V(bx + .02, 1.08, -.46) }),
      // le chat, de près, les yeux sur la boîte
      chat: () => ({ p0: V(-.6, 1.9, -.5), p1: V(-.64, 1.88, -.72), c0: V(-.75, 1.87, -1.84), c1: V(-.755, 1.87, -1.84) }),
      // la chute : le chat dans la boîte, l'afficheur « occupé »
      boite: () => ({ p0: V(bx + .3, 1.66, 1.6), p1: V(bx + .25, 1.63, 1.38), c0: V(bx + .07, 1.47, -.42), c1: V(bx + .06, 1.47, -.42) }),
      // résolu : la petite boîte, l'afficheur vert, Léo les bras en l'air
      petite: (C, h) => ({ p0: V(h.x - .04, h.y + .12, h.z + 3.35), p1: V(h.x - .06, h.y + .08, h.z + 3.05), c0: V(h.x - .29, h.y - .22, h.z), c1: V(h.x - .28, h.y - .24, h.z) }),
    },
    desk: { hA: [.3, .68, .44], hB: [-.24, .72, .34], pA: [1, -.5, -.3], pB: [-1, -.5, -.3] },
    type: { hA: [.12, .7, .5], hB: [-.14, .7, .48], pA: [1, -.8, 0], pB: [-1, -.8, 0], head: [.22, -.06, 0], lean: .12 },
    poses: {
      // ouverture : les deux mains sur les joues, bouche ouverte
      joues: { hA: [.205, 1.34, .1], hB: [-.205, 1.34, .1], pA: [1, -1, .45], pB: [-1, -1, .45], head: [.02, -.06, 0], lookC: .05, brow: .36, browY: .03, yeux: .55, o: 1, shake: .25 },
      // il compte sur ses doigts en regardant la boîte
      compte: { hA: [.16, 1.12, .32], hB: [-.24, .72, .34], pA: [1, -1, .1], pB: [-1, -.5, -.3], head: [.12, -.3, .05], lookC: .05, brow: .12, browY: .012 },
      // il montre la plume
      plume: { hA: [.1, 1.08, .36], hB: [-.24, .72, .34], pA: [1, -1, 0], pB: [-1, -.5, -.3], head: [.05, .12, .06], lookC: .2, brow: .34, browY: .02, plume: 1, o: .5, yeux: .3 },
      // il regarde le chat, derrière lui
      derriere: { hA: [.3, .68, .44], hB: [-.24, .72, .34], pA: [1, -.5, -.3], pB: [-1, -.5, -.3], head: [0, -.85, -.04], lookC: 0, brow: .2, browY: .016 },
    },
    cles: ["plume"],
  };
}
