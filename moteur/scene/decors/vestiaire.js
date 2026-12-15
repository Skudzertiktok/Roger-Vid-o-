// Décor « vestiaire » (épisode 25, humour) : un vestiaire de salle de sport. Chaque casier est un compte de Léo (MAIL,
// BANQUE, BOUTIQUE, RÉSEAUX), et une seule grosse clé dorée « Leo2026 » les ouvre tous, accrochée au mur.
// États : "" casiers fermés, la clé au crochet · "ouvert" : le pirate a pris la clé, tous les casiers s'ouvrent l'un
// après l'autre, gyrophare rouge · "verrou" : casiers refermés, un cadenas différent sur chacun et un téléphone vert
// (double authentification), le crochet de la vieille clé est vide.
import outils from "./_outils.js";

export default function vestiaire(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, rnd, clamp, easeOut, easeInOut, backOut } = k;
  const o = outils(k), lx = -.02, Z = -2.1;
  scene.background = new THREE.Color("#1d2c40");
  scene.fog = new THREE.Fog("#22324a", 8, 20);
  renderer.toneMappingExposure = 1.12;
  scene.add(new THREE.HemisphereLight("#eef4ff", "#5a4a5e", 1.25));
  o.soleil("#fff1dc", 1.8, [-1.5, 3.1, 2.4], [-.1, 1, -1.2], { champ: 2.7 });
  const face = new THREE.DirectionalLight("#e9f0ff", .8); face.position.set(1.5, 1.9, 4); scene.add(face);

  // ---------- la pièce : carrelage blanc en bas, peinture bleue en haut, sol en lino vert ----------
  o.piece({ mur: "#3d6b8f", murG: "#355f80", sol: "#2f7d6a", z: Z, gauche: -1.85, haut: 3.3 });
  const carreaux = new THREE.MeshStandardMaterial({ roughness: .5, map: (() => { const tx = o.toile(128, 128, (g, w, h) => { g.fillStyle = "#c9d3dc"; g.fillRect(0, 0, w, h); g.fillStyle = "#f4f7fa"; for (const [x, y] of [[2, 2], [66, 2], [2, 66], [66, 66]]) g.fillRect(x, y, 60, 60); }); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(24, 5); return tx; })() });
  const bas = new THREE.Mesh(new THREE.PlaneGeometry(12, 1.25), carreaux); bas.position.set(0, .625, Z + .065); bas.receiveShadow = true; scene.add(bas);
  mesh(box(12, .05, .05), "#f2843f", 0, 1.26, Z + .08, scene);

  // ---------- les casiers ----------
  const comptes = [
    { nom: "MAIL", c: "#e2473b", x: -1.05 }, { nom: "BANQUE", c: "#2b8a8f", x: -.5 },
    { nom: "BOUTIQUE", c: "#7b4fe0", x: .55 }, { nom: "RÉSEAUX", c: "#3fa4e6", x: 1.1 },
  ];
  const W = .5, H = 1.9, zc = Z + .42, metal = mat("#9aa7b4", { metalness: .35, roughness: .5 });
  // le bâti : un bloc à gauche, un bloc à droite (Léo se tient au milieu, devant le banc)
  for (const [x0, x1] of [[-1.32, -.23], [.28, 1.37]]) { mesh(box(x1 - x0, H + .1, .04), "#77838f", (x0 + x1) / 2, (H + .1) / 2, zc - .34, scene); mesh(box(x1 - x0 + .04, .06, .4), "#5d6772", (x0 + x1) / 2, H + .12, zc - .17, scene); mesh(box(x1 - x0, .06, .34), "#77838f", (x0 + x1) / 2, .03, zc - .17, scene); for (const x of [x0, (x0 + x1) / 2, x1]) mesh(box(.03, H + .1, .34), "#77838f", x, (H + .1) / 2, zc - .17, scene); }
  const etiq = (txt, c) => new THREE.MeshBasicMaterial({ map: o.toile(420, 150, (g, w, h) => { g.fillStyle = "#fffaf0"; g.fillRect(0, 0, w, h); g.fillStyle = c; g.fillRect(0, 0, 22, h); g.fillStyle = "#1b1320"; g.textAlign = "center"; g.font = "900 92px 'Segoe UI Black', sans-serif"; g.fillText(txt, w / 2 + 10, 108, w - 50); }) });
  const casiers = comptes.map((cp, i) => {
    // l'intérieur : fond sombre et le trésor du compte
    const inn = o.groupe(cp.x, 0, zc - .05);
    mesh(box(W - .04, H - .1, .02), o.lum("#d9e2ec"), 0, H / 2, -.27, inn);
    mesh(box(W - .06, .02, .28), "#f4f7fa", 0, 1.25, -.14, inn);
    const tresor = o.groupe(0, 1.26, -.13, inn);
    if (i === 0) { for (let j = 0; j < 3; j++) { const e = mesh(box(.3, .2, .02), "#fbf7ef", 0, .12 + j * .03, -.05 + j * .05, tresor); e.rotation.x = -.15; const r = mesh(new THREE.ConeGeometry(.15, .1, 4), "#e7dcc6", 0, .2 + j * .03, -.04 + j * .05, tresor); r.rotation.set(Math.PI, Math.PI / 4, 0); r.scale.z = .1; } }
    if (i === 1) { for (let j = 0; j < 5; j++) mesh(o.cyl(.06, .06, .025, 14), mat("#f2c14e", { metalness: .6, roughness: .3 }), -.08 + (j % 2) * .14, .013 + Math.floor(j / 2) * .026, 0, tresor); mesh(box(.22, .02, .12), "#5fb36b", .02, .1, 0, tresor); }
    if (i === 2) { const cb = o.carton(0, 0, 0, .28, .2, .22, .2); tresor.add(cb); cb.position.set(0, .1, 0); }
    if (i === 3) { const p = o.groupe(0, .02, 0, tresor); mesh(box(.12, .15, .1), "#f7c9a6", 0, .075, 0, p); mesh(box(.05, .12, .06), "#f7c9a6", 0, .2, .0, p); mesh(box(.14, .05, .12), cp.c, 0, .03, 0, p); }
    // la porte, gondée à gauche
    const g = o.groupe(cp.x - W / 2 + .01, 0, zc + .005), c = o.groupe(W / 2 - .01, 0, 0, g);
    mesh(box(W - .03, H - .06, .03), cp.c, 0, H / 2, 0, c);
    for (let j = 0; j < 4; j++) mesh(box(W * .55, .025, .012), "#1b1320", 0, H - .2 - j * .06, .02, c).castShadow = false;
    const et = new THREE.Mesh(new THREE.PlaneGeometry(.36, .13), etiq(cp.nom, cp.c)); et.position.set(0, 1.42, .018); c.add(et);
    mesh(box(.05, .14, .03), metal, W * .36, 1.0, .03, c);
    // serrure dorée (la même pour tous) et, plus tard, un cadenas à elle
    const serr = mesh(o.cyl(.028, .028, .02, 12), mat("#e0b45c", { metalness: .6, roughness: .3 }), W * .36, .88, .025, c); serr.rotation.x = Math.PI / 2;
    const cad = o.groupe(W * .2, 1.16, .06, c), cc = ["#ffd166", "#5ce1b9", "#ff8fab", "#c7a8ff"][i];
    mesh(box(.12, .1, .05), mat(cc, { metalness: .3, roughness: .4 }), 0, 0, 0, cad);
    const an = mesh(new THREE.TorusGeometry(.04, .011, 6, 14, Math.PI), metal, 0, .05, 0, cad); an.castShadow = false;
    mesh(o.cyl(.012, .012, .01, 8), "#1b1320", 0, -.01, .03, cad).rotation.x = Math.PI / 2;
    return { g, inn, cad, i };
  });
  // le banc devant
  mesh(box(2.3, .06, .3), "#c98a4b", .05, .45, -1.42, scene); for (const x of [-1, 1.1]) mesh(box(.06, .42, .26), metal, x, .21, -1.42, scene);
  const serviette = mesh(box(.42, .05, .26), "#ffd166", .72, .5, -1.42, scene); serviette.rotation.y = .2; o.tasse(-.72, .48, -1.42, "#e2654a", { liquide: "#7fd3ff" });

  // ---------- la clé unique, au mur entre les deux blocs ----------
  const cro = o.groupe(.4, 2.04, zc + .04); mesh(box(.26, .06, .03), "#5d6772", 0, 0, 0, cro); mesh(o.cyl(.012, .012, .08, 6), metal, 0, -.02, .04, cro).rotation.x = Math.PI / 2;
  const cle = o.groupe(0, -.08, .06, cro), or = mat("#f2c14e", { metalness: .7, roughness: .25 });
  { const r = mesh(new THREE.TorusGeometry(.08, .022, 8, 18), or, 0, -.06, 0, cle); r.castShadow = false; mesh(box(.035, .32, .03), or, 0, -.3, 0, cle); for (const [y, l] of [[-.42, .09], [-.36, .065]]) mesh(box(l, .04, .03), or, .04, y, 0, cle); }
  const pancarte = new THREE.Mesh(new THREE.PlaneGeometry(.3, .11), new THREE.MeshBasicMaterial({ map: o.toile(600, 220, (g, w, h) => { g.fillStyle = "#fffaf0"; g.fillRect(0, 0, w, h); g.strokeStyle = "#1b1320"; g.lineWidth = 12; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = "#1b1320"; g.textAlign = "center"; g.font = "900 120px 'Cascadia Mono', Consolas, monospace"; g.fillText("Leo2026", w / 2, 150, w - 40); }) }));
  pancarte.position.set(.12, -.2, .02); pancarte.rotation.z = -.12; cle.add(pancarte);

  // ---------- gyrophare (piratage) et voyant vert (double authentification) ----------
  const gyro = o.groupe(.82, 2.18, zc - .15); mesh(o.cyl(.1, .12, .05, 12), "#2a2f3a", 0, 0, 0, gyro);
  const bulbe = new THREE.Mesh(new THREE.SphereGeometry(.09, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#ff4a3d", emissive: "#ff2a1d", emissiveIntensity: 0, transparent: true, opacity: .9 })); bulbe.position.y = .025; gyro.add(bulbe);
  const lr = o.lampe("#ff3b30", 0, 4.5, [.82, 2.3, zc + .3]);
  const tel = o.groupe(-.78, 2.33, zc - .12); mesh(box(.2, .36, .03), "#1b1320", 0, 0, 0, tel);
  const ecr = new THREE.Mesh(new THREE.PlaneGeometry(.17, .31), new THREE.MeshBasicMaterial({ map: o.toile(170, 310, (g, w, h) => { g.fillStyle = "#12b76a"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "900 44px 'Segoe UI Black', sans-serif"; g.fillText("CODE", w / 2, 110); g.font = "900 40px 'Cascadia Mono', monospace"; g.fillText("482", w / 2, 175); g.fillText("913", w / 2, 220); }) })); ecr.position.z = .017; tel.add(ecr);
  const lv = o.lampe("#5cff9d", 0, 3, [-.78, 2.3, zc + .3]);

  const leo = [lx, .33, -1.08]; o.jambes("debout", leo);
  return {
    leo,
    update(t, { etat }) {
      const nm = etat.nom, a = t - etat.t, ouv = nm === "ouvert", ver = nm === "verrou";
      casiers.forEach(({ g, cad, i }) => {
        const u = ouv ? backOut(clamp((a - .15 - i * .22) / .45)) : 0;
        g.rotation.y = -1.25 * u + (ouv && u > .98 ? Math.sin(t * 9 + i) * .02 : 0);
        cad.visible = ver; const s = ver ? backOut(clamp((a - .1 - i * .15) / .35)) : 0; cad.scale.setScalar(Math.max(.001, s));
      });
      cle.visible = nm === ""; cle.rotation.z = Math.sin(t * 1.3) * .06;
      gyro.visible = ouv; const fl = ouv ? (Math.sin(t * 12) > 0 ? 1 : .15) : 0; bulbe.material.emissiveIntensity = 2.2 * fl; lr.intensity = 2.4 * fl; gyro.rotation.y = t * 6;
      tel.visible = ver; const s2 = ver ? easeOut(clamp((a - .5) / .4)) : 0; tel.scale.setScalar(Math.max(.001, s2)); lv.intensity = ver ? 1.2 * s2 * (.85 + .15 * Math.sin(t * 3)) : 0;
    },
    spots: { home: [.69, 1.84, -.68], near: [.45, 1.66, -.3] },
    desk: { hA: [.34, .6, .1], hB: [-.34, .6, .1], pA: [1, -.1, -.6], pB: [-1, -.1, -.6] },
    type: { hA: [.1, .9, .36], hB: [-.1, .9, .36], pA: [1, -.8, 0], pB: [-1, -.8, 0], head: [.2, 0, 0] },
    shots: {
      // les casiers ouverts, en large, Léo au milieu
      casiers: (C, h) => ({ p0: V(h.x + .12, h.y - .05, h.z + 5.3), p1: V(h.x + .12, h.y - .1, h.z + 4.9), c0: V(h.x + .12, h.y - .5, h.z - .6), c1: V(h.x + .12, h.y - .52, h.z - .6) }),
    },
    poses: {
      // il montre les casiers ouverts, effaré
      montre: { hB: [-.48, 1.0, .06], pB: [-1, -.4, -.3], hA: [.34, .6, .1], pA: [1, -.1, -.6], head: [.0, -.2, -.03], lookC: .1, brow: .4, browY: .026, yeux: .5, o: .8 },
      // fier : bras levés devant les casiers verrouillés
      fier: { hB: [-.46, 1.5, .1], pB: [-1, -.5, -.2], hA: [.46, 1.5, .1], pA: [1, -.5, -.2], head: [-.06, 0, .0], lookC: .1, brow: -.14, browY: .018, smile: 1, sway: .4 },
      // gêné, la main derrière la tête
      gene: { hA: [.18, 1.62, -.08], pA: [1, -.6, -.4], hB: [-.34, .6, .1], pB: [-1, -.1, -.6], head: [.08, .12, .1], lookC: .2, brow: .25, browY: .02, smile: .5 },
    },
  };
}
