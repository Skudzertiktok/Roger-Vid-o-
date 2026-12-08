// Décor « trottoir » (épisode 16) : automne, Léo dans son fauteuil, dehors, avec ses cartons, sa lampe et son poisson rouge.
// États : "" · "loue" : la pancarte « À LOUER » est plantée devant chez lui · "carte" : il regarde sa carte bancaire périmée.
import outils from "./_outils.js";

export default function trottoir(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, rnd, lerp, clamp, easeOut, arms } = k;
  const o = outils(k), lx = -.15, lz = -1.1;
  scene.background = new THREE.Color("#cfe0f5");
  scene.fog = new THREE.Fog("#f6e6d6", 9, 32);
  renderer.toneMappingExposure = 1.08;
  scene.add(new THREE.HemisphereLight("#f4f3ff", "#b08a6a", 1.4));
  o.soleil("#ffe6b8", 2.5, [-2.6, 3.4, 2.8], [-.1, .8, -1.1], { champ: 3.2 });
  const face = new THREE.DirectionalLight("#fff1e6", .7); face.position.set(1.8, 1.8, 4); scene.add(face);
  const contre = new THREE.DirectionalLight("#ffb46b", 1.4); contre.position.set(1.4, 2.6, -5); scene.add(contre);

  // ciel d'automne, soleil bas, nuages
  o.ciel([[0, "#5fa8e6"], [.42, "#a9d2f3"], [.6, "#ffeed6"], [1, "#ffcf9c"]]);
  o.disque("#fff6da", .8, -2.2, 4.6); o.disque("#ffe9b5", 1.5, -2.2, 4.6, -13.7, { transparent: true, opacity: .45 });
  o.nuage(.6, 5.6, -12.6, .8, "#ffffff"); o.nuage(2.9, 4.7, -12.8, .9, "#fff3e6"); o.nuage(-3.6, 6.1, -13, .7, "#fff8ef");

  // trottoir, rue, maisons d'en face
  const sol = (w, d, c, x, y, z) => { const p = mesh(new THREE.PlaneGeometry(w, d), c, x, y, z, scene); p.rotation.x = -Math.PI / 2; return p; };
  sol(26, 26, "#c9a987", 0, -.03, -8); sol(14, 5.4, "#d8cfdb", 0, 0, .7); sol(26, 2.6, "#8f86a0", 0, -.015, -3.6);
  for (let i = 0; i < 11; i++) sol(.016, 5.4, "#b9aec2", -3.4 + i * .66, .004, .7).castShadow = false;
  for (let i = 0; i < 6; i++) sol(8, .016, "#b9aec2", 0, .004, -1.75 + i * .72).castShadow = false;
  mesh(box(14, .12, .16), "#efe6ee", 0, .0, -2.08, scene);
  for (let i = 0; i < 9; i++) sol(.62, .09, "#f7efe2", -4.6 + i * 1.15, -.008, -3.6).castShadow = false;
  const murs = ["#f2b98f", "#c9b3ea", "#9fd0cb", "#f6d9a0", "#ec9a86"], toits = ["#b4553f", "#7a4f8f", "#c9694a"], vit = mat("#8fb7d6", { roughness: .3 }), lum = o.lum("#ffe9a8");
  for (let i = 0; i < 7; i++) {
    const x = -5.4 + i * 1.75, h = 1.9 + ((i * 5) % 3) * .32; mesh(box(1.6, h, 1.4), murs[i % 5], x, h / 2, -6.6, scene);
    const t = mesh(new THREE.ConeGeometry(1.3, .9, 4), toits[i % 3], x, h + .42, -6.6, scene); t.rotation.y = Math.PI / 4;
    for (const [a, b] of [[-.4, .62], [.4, .62], [-.4, 1.4], [.4, 1.4]]) { if (b > h - .35) continue; const f = new THREE.Mesh(box(.34, .42, .03), (i + a * 5 + b * 3) % 3 < 1 ? lum : vit); f.position.set(x + a, b + .08, -5.89); scene.add(f); }
  }
  // arbres rouges et dorés
  const feu = ["#e2654a", "#f2843f", "#ffb03a", "#d9523f"];
  const arbre = (x, z, s, d) => { mesh(o.cyl(.07 * s, .12 * s, 1.5 * s, 6), "#6b4a3a", x, .75 * s, z, scene); for (let i = 0; i < 6; i++) { const a = i * 1.05 + d, m = mesh(o.ico((.46 + rnd() * .16) * s, 1), feu[(i + d) % 4], x + Math.cos(a) * .42 * s, (1.75 + (i % 3) * .34) * s, z + Math.sin(a) * .3 * s, scene); m.scale.y = .86; } };
  arbre(-1.75, -2.75, 1.05, 0); arbre(-3.4, -5.0, 1.15, 1); arbre(.55, -5.1, .95, 2); arbre(3.9, -4.9, 1.2, 3);

  // sa maison, à droite : la porte, le numéro, la pancarte
  mesh(box(2.8, 3.3, 2.4), "#f3dcc0", 2.16, 1.65, -3.15, scene); mesh(box(3.0, .16, 2.7), "#d9694a", 2.16, 3.36, -3.1, scene); mesh(box(2.82, .3, .04), "#c9a68a", 2.16, .15, -1.94, scene);
  const pz = -1.93; mesh(box(.86, 1.86, .05), "#fffaf0", 1.36, .95, pz, scene); mesh(box(.74, 1.76, .07), "#7b4fe0", 1.36, .9, pz + .005, scene);
  for (const y of [.5, 1.2]) mesh(box(.5, .5, .02), "#6a41c9", 1.36, y, pz + .045, scene); mesh(o.ico(.035, 1), "#ffd23f", 1.1, .9, pz + .07, scene);
  const num = new THREE.Mesh(new THREE.PlaneGeometry(.2, .16), new THREE.MeshStandardMaterial({ map: o.toile(200, 160, (g, w, h) => { g.fillStyle = "#2b4a8f"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "900 118px 'Segoe UI Black', sans-serif"; g.fillText("12", w / 2, 122); }) })); num.position.set(.8, 1.62, pz + .02); scene.add(num);
  const panc = o.groupe(.57, 1.56, -1.72); panc.rotation.z = -.05; mesh(box(.86, .54, .03), "#8a6446", 0, 0, -.02, panc); mesh(box(.06, 1.7, .04), "#8a6446", 0, -.75, -.05, panc);
  const pt = new THREE.Mesh(new THREE.PlaneGeometry(.82, .5), new THREE.MeshStandardMaterial({ roughness: .9, map: o.toile(658, 392, (g, w, h) => { g.fillStyle = "#e2473b"; g.fillRect(0, 0, w, h); g.strokeStyle = "#fff"; g.lineWidth = 16; g.strokeRect(14, 14, w - 28, h - 28); g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "900 140px 'Segoe UI Black', sans-serif"; g.fillText("À LOUER", w / 2, 190); g.font = "800 62px 'Segoe UI', sans-serif"; g.fillText("libre tout de suite", w / 2, 308); }) })); panc.add(pt);

  // son salon, dehors : tapis, fauteuil, lampe, cartons, poisson rouge
  const tapis = mesh(o.cyl(1.0, 1.0, .02, 26), "#c96d52", lx, .012, -.95, scene); tapis.scale.z = .74; const ta2 = mesh(o.cyl(.82, .82, .022, 26), "#f2c14e", lx, .013, -.95, scene); ta2.scale.z = .74;
  const tissu = mat("#2b8a8f"), tissuF = mat("#237479");
  mesh(box(.86, .24, .78), tissuF, lx, .24, -1.16, scene); mesh(box(.72, .15, .7), tissu, lx, .4, -1.1, scene); mesh(box(1.02, .86, .2), tissu, lx, .72, -1.53, scene); const dos = mesh(box(.74, .62, .14), tissu, lx, .78, -1.4, scene); dos.rotation.x = -.14;
  for (const s of [-1, 1]) { mesh(box(.17, .46, .8), tissu, lx + s * .46, .4, -1.16, scene); const a = mesh(o.cyl(.095, .095, .8, 10), tissuF, lx + s * .46, .63, -1.16, scene); a.rotation.x = Math.PI / 2; for (const z of [-.86, -1.46]) mesh(o.cyl(.026, .02, .13, 6), "#6b4a35", lx + s * .38, .065, z, scene); }
  mesh(o.cyl(.15, .17, .035, 14), "#4a3a5e", -.92, .02, -1.5, scene); mesh(o.cyl(.014, .014, 1.36, 6), "#4a3a5e", -.92, .7, -1.5, scene);
  const abat = mesh(o.cyl(.13, .21, .24, 14), mat("#ffe2a8", { emissive: "#ffb85c", emissiveIntensity: .75 }), -.92, 1.46, -1.5, scene); abat.castShadow = false; o.lampe("#ffc46b", 1.1, 2.2, [-.92, 1.36, -1.42]);
  const fil = mesh(o.cyl(.007, .007, 1, 5), "#2a2438", 0, 0, 0, scene); k.placeSeg(fil, V(-.92, .02, -1.5), V(-1.28, .02, -.9)); mesh(box(.06, .035, .045), "#fffaf0", -1.3, .02, -.87, scene);   // la prise ne va nulle part
  const et = (texte, fond, x, y, z, ry, w = .3) => { const e = new THREE.Mesh(new THREE.PlaneGeometry(w, w * .36), new THREE.MeshStandardMaterial({ roughness: .9, map: o.toile(400, 144, (g, W, H) => { g.fillStyle = fond; g.fillRect(0, 0, W, H); g.fillStyle = "#1b1320"; g.textAlign = "center"; g.font = "900 92px 'Segoe UI Black', sans-serif"; g.fillText(texte, W / 2, 106); }) })); e.position.set(x, y, z); e.rotation.y = ry; scene.add(e); };
  o.carton(-.78, 0, -.72, .42, .36, .36, .12, { etiquette: false }); et("FRAGILE", "#fffaf0", -.76, .18, -.532, .12); o.carton(-.8, .36, -.74, .36, .24, .3, -.1, { etiquette: false });
  o.carton(.66, 0, -1.28, .46, .4, .4, -.15, { etiquette: false }); o.carton(.68, .4, -1.3, .38, .28, .32, .18, { etiquette: false }); et("SLIPS", "#fffaf0", .7, .54, -1.135, .18, .26);
  const boc = o.groupe(-.8, .6, -.74); mesh(o.cyl(.06, .08, .02, 14), "#cfe6f5", 0, .012, 0, boc); const eau = new THREE.Mesh(new THREE.SphereGeometry(.125, 16, 12), new THREE.MeshStandardMaterial({ color: "#8fd3f5", transparent: true, opacity: .42, roughness: .15 })); eau.position.y = .12; boc.add(eau);
  const bord = mesh(new THREE.TorusGeometry(.07, .008, 6, 18), "#e9f6ff", 0, .225, 0, boc); bord.rotation.x = Math.PI / 2;
  const poi = o.groupe(0, .12, 0, boc); mesh(o.ico(.03, 1), o.lum("#ff7a2e"), 0, 0, 0, poi).scale.set(1.5, 1, .6); const que = mesh(new THREE.ConeGeometry(.024, .04, 4), o.lum("#ff9a4a"), -.055, 0, 0, poi); que.rotation.z = -Math.PI / 2; que.scale.z = .3;

  // carton-table : ordinateur
  const by = .64; const tb = o.carton(-.2, 0, -.4, .86, by, .42, 0, { etiquette: false }); et("SALON", "#fffaf0", -.2, .42, -.187, 0, .36);
  o.ordi(-.24, by, -.42, { ry: Math.PI + .08, ouv: .36, w: .38 });

  // le pigeon, sur le carton de droite : il trouve ça normal
  const pig = o.groupe(.68, .68, -1.26); pig.rotation.y = -.7; pig.scale.setScalar(1.15); const gris = mat("#8f8aa6");
  mesh(o.ico(.07, 1), gris, 0, .085, 0, pig).scale.set(.82, .86, 1.35); const qp = mesh(box(.05, .015, .1), "#6b6684", 0, .07, -.11, pig); qp.rotation.x = .2; for (const s of [-1, 1]) { mesh(o.cyl(.006, .006, .04, 5), "#e2654a", s * .022, .02, .01, pig); const a = mesh(o.ico(.05, 0), "#757090", s * .052, .09, -.015, pig); a.scale.set(.3, .7, 1.4); }
  const tp = o.groupe(0, .15, .065, pig); mesh(o.ico(.034, 1), "#5c8f86", 0, -.018, -.006, tp).scale.y = 1.25; mesh(o.ico(.032, 1), gris, 0, .022, 0, tp); const bec = mesh(new THREE.ConeGeometry(.009, .03, 4), "#f2843f", 0, .018, .04, tp); bec.rotation.x = Math.PI / 2; for (const s of [-1, 1]) { const e = new THREE.Mesh(o.ico(.007, 0), o.lum("#1b1320")); e.position.set(s * .027, .028, .014); tp.add(e); }

  // la carte bancaire périmée
  const carte = new THREE.Mesh(box(.2, .126, .006), [0, 1, 2, 3].map(() => mat("#3b2f6b")).concat([0, 1].map(() => new THREE.MeshStandardMaterial({ roughness: .5, map: o.toile(600, 378, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, "#5b3fb5"); gr.addColorStop(1, "#8a5cf0"); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = "#ffd98a"; g.fillRect(44, 60, 100, 76); g.fillStyle = "#fff"; g.font = "800 52px 'Segoe UI', sans-serif"; g.fillText("CARTE DE LÉO", 176, 116); g.font = "800 44px 'Segoe UI', sans-serif"; g.fillText("EXPIRE FIN", 44, 214); g.fillStyle = "#e2473b"; g.fillRect(36, 236, 528, 116); g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "900 100px 'Segoe UI Black', sans-serif"; g.fillText("11 / 26", w / 2, 330); }) }))));
  carte.position.set(0, .07, .045); carte.rotation.set(-.1, 0, .04); arms[0].hand.add(carte); carte.castShadow = false;

  // feuilles mortes : au sol et en l'air
  const fm = new THREE.InstancedMesh(new THREE.PlaneGeometry(.075, .055), new THREE.MeshStandardMaterial({ color: "#ffffff", side: THREE.DoubleSide, roughness: 1 }), 90); fm.frustumCulled = false; scene.add(fm);
  const d = Array.from({ length: 90 }, (_, i) => { fm.setColorAt(i, new THREE.Color(feu[i % 4])); return [lerp(-2.3, 1.9, rnd()), rnd(), lerp(-3.0, .5, rnd()), .7 + rnd() * .6, rnd() * 6.28]; }), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(1, 1, 1), P = new THREE.Vector3();

  const leo = [lx, -.04, lz]; o.jambes("assis", leo, { avance: .42 });
  return {
    leo, nuit: false,
    update(t, { etat }) {
      panc.visible = etat.nom === "loue" || etat.nom === "carte"; carte.visible = etat.nom === "carte";
      poi.position.set(Math.cos(t * .9) * .045, .12 + Math.sin(t * 1.7) * .012, Math.sin(t * .9) * .04); poi.rotation.y = -t * .9 - Math.PI / 2;
      const b = (t * 1.1) % 2.4; tp.position.z = .065 + (b < .5 ? Math.sin(b * Math.PI * 4) * .012 : 0); tp.rotation.y = Math.sin(t * .7) > .3 ? .7 : -.25; tp.rotation.x = Math.sin(t * .43) > .75 ? .5 : 0;
      d.forEach(([x, p, z, s, a], i) => {
        if (i < 46) { P.set(x, .012 + (i % 5) * .002, z); E.set(-Math.PI / 2 + .12 * Math.sin(a), 0, a); }
        else { const u = (p + t * .085 * s) % 1; P.set(x + Math.sin(t * 1.3 * s + a) * .24 - u * .5, 3.2 * (1 - u), z - .6); E.set(t * 1.7 * s + a, t * 1.1 + a, t * .9); }
        Q.setFromEuler(E); M.compose(P, Q, S); fm.setMatrixAt(i, M);
      });
      fm.instanceMatrix.needsUpdate = true;
    },
    surf: { x0: -.6, x1: .2, z0: -.6, z1: -.2, y: by + .004 },
    spots: { home: [.55, 1.46, -.72], near: [.36, 1.28, -.36], gauche: [-.8, 1.52, -.7] },
    shots: {
      // ouverture : le fauteuil, la lampe, les cartons et la rue, sous le titre
      leo_hook: (C, H) => ({ p0: V(H.x + .26, H.y + .22, H.z + 3.1), p1: V(H.x + .2, H.y + .14, H.z + 2.5), c0: V(H.x - .03, H.y + .06, H.z), c1: V(H.x - .02, H.y + .02, H.z) }),
      // la pancarte sur sa porte, derrière lui
      porte: (C, H) => ({ p0: V(H.x + .16, H.y + .1, H.z + 2.7), p1: V(H.x + .2, H.y + .12, H.z + 2.95), c0: V(H.x + .3, H.y - .02, H.z - .3), c1: V(H.x + .32, H.y - .02, H.z - .3) }),
      // gros plan sur la carte, dans sa main
      carte: (C, H) => ({ p0: V(H.x + .12, H.y + .0, H.z + 1.5), p1: V(H.x + .1, H.y - .02, H.z + 1.3), c0: V(H.x + .05, H.y - .12, H.z + .2), c1: V(H.x + .05, H.y - .13, H.z + .2) }),
    },
    desk: { hA: [.43, .7, .26], hB: [-.43, .7, .26], pA: [1, -.5, -.3], pB: [-1, -.5, -.3] },
    type: { hA: [.1, .74, .42], hB: [-.14, .74, .42], head: [.22, 0, 0], lean: .06 },
    poses: {
      // ouverture : les bras ouverts, il montre l'écran, l'air perdu
      perdu: { hA: [.44, 1.02, .3], pA: [1, -1, -.3], hB: [-.42, .98, .34], pB: [-1, -1, -.3], head: [.02, -.04, -.04], lookC: .1, brow: .36, browY: .024, yeux: .35, o: .5 },
      installe: { hA: [.43, .7, .26], hB: [-.43, .7, .26], pA: [1, -.5, -.3], pB: [-1, -.5, -.3], head: [-.06, 0, .05], lookC: .55, brow: -.1, browY: .012, smile: 1, lean: -.06 },
      // il regarde sa carte, puis il comprend
      carte: { hA: [.1, 1.16, .34], pA: [1, -1, .2], hB: [-.43, .7, .26], pB: [-1, -.5, -.3], head: [.16, .05, 0], lookC: 0, brow: -.1, browY: .012 },
      carte_lit: { hA: [.1, 1.18, .36], pA: [1, -1, .2], hB: [-.43, .7, .26], pB: [-1, -.5, -.3], head: [.1, .02, 0], lookC: 0, brow: .34, browY: .03, yeux: .55, o: .5 },
    },
  };
}
