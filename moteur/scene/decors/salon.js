// Décor « salon » (épisode 3) : matin ensoleillé, Léo dans le canapé, le chat sur le dossier puis sur le clavier.
import outils from "./_outils.js";

export default function salon(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, clamp, lerp, smooth, easeInOut } = k;
  const o = outils(k);
  scene.background = new THREE.Color("#bfe3f5");
  scene.fog = new THREE.Fog("#dff0f7", 9, 26);
  renderer.toneMappingExposure = 1.08;
  scene.add(new THREE.HemisphereLight("#fff4e0", "#a98ba8", 1.9));
  o.soleil("#ffd894", 3.1, [3.0, 3.4, 2.4], [-.2, .8, -1.1]);
  const face = new THREE.DirectionalLight("#ffeedd", 1.0); face.position.set(-1.6, 1.8, 4); scene.add(face);

  // dehors : ciel du matin, soleil, nuages, collines
  o.ciel([[0, "#5fb4e8"], [.5, "#a9dcf3"], [.8, "#fdf0cf"], [1, "#ffe3a8"]]);
  o.disque("#fff6d8", 1.0, 2.6, 4.3); o.disque("#fff1c0", 1.7, 2.6, 4.3, -13.7, { transparent: true, opacity: .45 });
  o.nuage(.2, 4.6, -12, 1.1); o.nuage(3.9, 3.2, -12.4, .9);
  for (const [x, y, s, c] of [[-1, -1.2, 3.2, "#7cbf8a"], [3.2, -1.4, 3.6, "#6bb07c"], [1.4, -1.9, 3.4, "#8fcc98"]]) { const h = mesh(o.ico(1, 1), c, x, y, -9, scene); h.scale.set(s, 2.1, 1); h.castShadow = false; }

  // pièce : murs lavande, parquet clair, grande fenêtre à droite (derrière Claude)
  const fen = { x0: .42, x1: 1.72, y0: .78, y1: 2.45 };
  o.piece({ mur: "#a99be0", murG: "#9c8ed8", sol: "#c08d5c", plafond: "#efe9fb", fen });
  o.chassis(fen, -1.86, { nx: 2, ny: 2, color: "#fbf6ec" });
  o.rideau(.2, .25, 2.7, -1.74, "#fff3df", 6, .075); o.rideau(1.95, .25, 2.7, -1.74, "#fff3df", 6, .075);
  const tringle = mesh(o.cyl(.015, .015, 2.3, 6), "#6b4a35", 1.07, 2.72, -1.74, scene); tringle.rotation.z = Math.PI / 2;
  const tapis = new THREE.Mesh(new THREE.CircleGeometry(1.35, 14), mat("#f4dcc0")); tapis.rotation.x = -Math.PI / 2; tapis.position.set(-.1, .006, -.25); tapis.receiveShadow = true; scene.add(tapis);
  const tapis2 = new THREE.Mesh(new THREE.RingGeometry(.95, 1.08, 14), mat("#f2843f")); tapis2.rotation.x = -Math.PI / 2; tapis2.position.set(-.1, .009, -.25); tapis2.receiveShadow = true; scene.add(tapis2);

  // canapé bleu canard, coussins
  const tissu = mat("#2b8a8f"), tissuF = mat("#237479");
  mesh(box(2.1, .26, .82), tissuF, -.2, .24, -1.18, scene);
  for (const x of [-.66, .26]) mesh(box(.88, .15, .74), tissu, x, .4, -1.14, scene);
  mesh(box(2.1, .62, .22), tissu, -.2, .66, -1.56, scene);
  for (const x of [-.66, .26]) { const d = mesh(box(.86, .42, .15), tissu, x, .7, -1.42, scene); d.rotation.x = -.16; }
  for (const x of [-1.3, .9]) mesh(box(.2, .5, .84), tissu, x, .36, -1.18, scene);
  for (const [x, c, r] of [[.6, "#f2843f", .35], [-.98, "#ffd166", -.3]]) { const q = mesh(box(.34, .34, .12), c, x, .64, -1.3, scene); q.rotation.set(-.35, r, r * .4); }
  for (const x of [-1.12, .72]) mesh(o.cyl(.025, .02, .12, 6), "#6b4a35", x, .06, -.84, scene);

  // au mur : le portrait du chat « employé du mois », un tableau, une étagère de livres
  const portrait = o.cadre(-.62, 1.96, -1.82, .46, .56, (g, w, h) => {
    g.fillStyle = "#f7efe0"; g.fillRect(0, 0, w, h); g.fillStyle = "#7b4fe0"; g.fillRect(w * .12, h * .1, w * .76, h * .56);
    g.fillStyle = "#2b2636"; g.beginPath(); g.ellipse(w / 2, h * .42, w * .2, h * .15, 0, 0, 7); g.fill();
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w / 2 + s * w * .19, h * .38); g.lineTo(w / 2 + s * w * .16, h * .2); g.lineTo(w / 2 + s * w * .05, h * .3); g.fill(); }
    g.beginPath(); g.ellipse(w / 2, h * .66, w * .26, h * .12, 0, Math.PI, 0); g.fill();
    g.fillStyle = "#f7f2e9"; g.beginPath(); g.ellipse(w / 2, h * .465, w * .1, h * .055, 0, 0, 7); g.fill();
    g.fillStyle = "#c9e265"; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(w / 2 + s * w * .085, h * .4, w * .038, h * .032, 0, 0, 7); g.fill(); }
    g.fillStyle = "#15101a"; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(w / 2 + s * w * .085, h * .4, w * .013, h * .03, 0, 0, 7); g.fill(); }
    g.fillStyle = "#f2843f"; g.fillRect(w * .38, h * .54, w * .24, h * .035);
    g.fillStyle = "#1b1320"; g.textAlign = "center"; g.font = `900 ${Math.round(w * .13)}px 'Segoe UI Black', sans-serif`; g.fillText("EMPLOYÉ", w / 2, h * .8); g.fillText("DU MOIS", w / 2, h * .93);
  }, { bois: "#e0b04a" });
  o.cadre(-1.35, 1.9, -1.82, .5, .4, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#ffd9a0"); gr.addColorStop(1, "#f2843f"); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = "#7b4fe0"; g.beginPath(); g.moveTo(0, h); g.lineTo(w * .3, h * .45); g.lineTo(w * .52, h * .75); g.lineTo(w * .74, h * .38); g.lineTo(w, h * .8); g.lineTo(w, h); g.fill(); g.fillStyle = "#fff6d8"; g.beginPath(); g.arc(w * .25, h * .28, h * .11, 0, 7); g.fill(); });
  mesh(box(.22, .03, 1.1), "#8a6446", -1.98, 1.5, -.6, scene); o.livres(-1.98, 1.515, -1.1, 14, .16, "z");
  mesh(box(.22, .03, 1.1), "#8a6446", -1.98, 1.1, -.6, scene); o.livres(-1.98, 1.115, -1.05, 9, .16, "z");
  o.plante(-1.72, 0, -1.45, 1.5, { pot: "#f1ecfb", haut: .62 });

  // table basse, ordinateur resté ouvert (le lieu du crime), tasse qui fume
  const tz = .02, ty = .4;
  mesh(box(1.1, .05, .56), "#8a6446", -.2, ty - .025, tz, scene);
  for (const [x, z] of [[-.68, -.2], [.28, -.2], [-.68, .22], [.28, .22]]) mesh(o.cyl(.022, .016, ty - .05, 6), "#6b4a35", x, (ty - .05) / 2, tz + z, scene);
  const ecranNormal = (c, W, H) => {
    c.fillStyle = "#17122a"; c.fillRect(0, 0, W, H); c.textAlign = "left"; c.font = "700 34px Consolas, monospace";
    c.fillStyle = "#ffa064"; c.fillText("● Je publie le site ?", 34, 76); c.fillStyle = "#5ce1b9"; c.fillText("❯ 1. Oui", 34, 150); c.fillStyle = "#8d84a8"; c.fillText("  2. Non", 34, 206);
  };
  const ecranRefuse = (c, W, H) => {
    c.fillStyle = "#3a0f1a"; c.fillRect(0, 0, W, H); c.textAlign = "center"; c.fillStyle = "#ff6b5e"; c.font = "900 96px 'Segoe UI Black', sans-serif"; c.fillText("NON.", W * .74, 190);
    c.font = "700 27px Consolas, monospace"; c.fillStyle = "#ffd9d4"; c.fillText("deny", W * .74, 240);
  };
  const pc = o.ordi(-.2, ty, tz - .04, { ecran: ecranNormal, w: .5, ouv: .2 });
  o.tasse(.22, ty, tz + .1, "#f2843f"); const fume = o.vapeur(.22, ty + .1, tz + .1);
  const mag = mesh(box(.22, .014, .3), "#c7a8ff", -.62, ty + .007, tz + .05, scene); mag.rotation.y = .4;

  // Léo, enfoncé dans le canapé
  const leo = [-.15, -.06, -1.1];
  o.jambes("assis", leo, { avance: .42 });

  // le chat : sur le dossier, puis couché sur le clavier
  const chat = o.chat();
  const PERCHE = V(-.66, .97, -1.5), CLAVIER = V(-.3, ty + .02, tz + .06);
  let ecran = "";
  function update(t, { etat }) {
    fume(t);
    portrait.visible = t >= k.tl.lines[1].start - .07;   // mur nu derrière le titre-accroche, le portrait arrive à la première coupe
    const clav = etat.nom === "clavier", kx = clav ? 1 : 0;
    chat.g.position.copy(kx ? CLAVIER : PERCHE);
    chat.g.rotation.y = kx ? 0 : .3;
    chat.g.scale.setScalar(kx ? 1.12 : 1.15);
    const dt = t - etat.t, refuse = clav && dt > 2.2;
    chat.update(t, kx
      ? { mode: "pain", regard: [refuse ? .02 : .16, refuse ? 0 : Math.sin(t * 2) * .12], patte: refuse ? 0 : 1, oreilles: refuse ? 1 : 0 }
      : { mode: "assis", regard: [.02, Math.sin(t * .45) * .22], lent: smooth(0, .25, (t % 5.2) - 4.1) * (1 - smooth(.5, .8, (t % 5.2) - 4.1)) });
    const e = clav ? "refuse" : "normal";
    if (e !== ecran) { pc.dessine(e === "refuse" ? ecranRefuse : ecranNormal); ecran = e; }
  }

  return {
    leo, nuit: false, update,
    spots: { home: [.55, 1.42, -.72], near: [.36, 1.22, -.4], loin: [1.7, 1.5, -.9] },
    desk: { hA: [.2, .68, .32], hB: [-.22, .68, .3], pA: [1, -.8, -.1], pB: [-1, -.8, -.1], lean: -.13 },
    type: { hA: [.1, .72, .34], hB: [-.1, .72, .34], head: [.24, 0, 0], lean: 0 },
    poses: {
      montre_chat: { hA: [.06, .98, .5], pA: [1, -.6, 0], head: [.1, .02, 0], lookC: 0, brow: -.16, browY: .016, smile: 1, lean: .3 },
    },
    shots: {
      // ouverture : Léo et le chat côte à côte, sous le titre ; puis lent zoom avant
      leo_hook: (C, H) => ({ p0: V(H.x + .02, H.y + .1, H.z + 2.6), p1: V(H.x - .1, H.y + .05, H.z + 2.05), c0: V(H.x - .17, H.y + .04, H.z), c1: V(H.x - .21, H.y - .05, H.z) }),
      // le chat sur le dossier, l'air innocent ; puis la table basse, Léo derrière
      chat: () => ({ p0: V(-.5, 1.3, -.15), p1: V(-.56, 1.28, -.5), c0: V(-.62, 1.24, -1.5), c1: V(-.64, 1.25, -1.5) }),
      chat_clavier: () => ({ p0: V(-.1, 1.0, 2.2), p1: V(-.13, .96, 2.0), c0: V(-.2, .98, 0), c1: V(-.2, .95, 0) }),
      chat_vexe: () => ({ p0: V(-.26, .84, 1.16), p1: V(-.27, .8, .96), c0: V(-.27, .6, .05), c1: V(-.28, .6, .05) }),
    },
  };
}
