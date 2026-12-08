// Décor « grenier » (épisode 10) : nuit de grand froid, plus de chauffage, la tirelire vide. Léo dans un plaid.
import outils from "./_outils.js";

export default function grenier(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, rnd, nightSky, leo: corps, placeSeg } = k;
  const o = outils(k);
  scene.background = new THREE.Color("#0b0e20");
  scene.fog = new THREE.Fog("#12172f", 6, 15);
  renderer.toneMappingExposure = 1.2;
  scene.add(new THREE.HemisphereLight("#6f86cf", "#231a2c", .8));
  const lune = new THREE.DirectionalLight("#9db8ff", 1.25); lune.position.set(2.6, 3.2, -3.2); scene.add(lune);
  const face = new THREE.DirectionalLight("#bfd0ff", .42); face.position.set(.8, 2, 4); scene.add(face);
  nightSky();

  // sous les toits : murs de planches, pentes, poutres, fenêtre givrée
  const fen = { x0: .5, x1: 1.42, y0: 1.25, y1: 2.3 };
  o.piece({ mur: "#6a5470", murG: "#5f4b66", sol: "#5b4438", fen, gauche: -2.3, haut: 3.6 });
  for (let i = 0; i < 16; i++) { const x = -2.2 + i * .3; if (x > fen.x0 - .1 && x < fen.x1 + .1) continue; mesh(box(.012, 3.2, .01), "#4c3b52", x, 1.6, -1.835, scene).castShadow = false; }
  o.chassis(fen, -1.85, { nx: 2, ny: 2, color: "#8a6f7c" });
  const givre = o.lum("#e9f3ff", { transparent: true, opacity: .75 });
  for (const [x, y, s] of [[fen.x0 + .08, fen.y0 + .08, .13], [fen.x0 + .24, fen.y0 + .05, .09], [fen.x1 - .08, fen.y0 + .08, .12], [fen.x1 - .24, fen.y0 + .05, .08], [fen.x0 + .06, fen.y1 - .08, .09]]) { const g = new THREE.Mesh(o.ico(s, 0), givre); g.position.set(x, y, -1.87); g.scale.z = .1; scene.add(g); }
  for (const s of [-1, 1]) {
    const toit = mesh(box(3.4, .07, 8), "#54425c", s * 1.95 + .1, 2.72, 1.6, scene); toit.rotation.z = -s * .78;
    for (const z of [-1.5, -.55]) { const p = mesh(box(3.3, .13, .13), "#7a5c52", s * 1.83 + .1, 2.64, z, scene); p.rotation.z = -s * .78; }
  }
  mesh(box(.14, .14, 8), "#7a5c52", .1, 3.45, 1.6, scene);
  const gel = o.groupe();   // poutre givrée, cachée pendant le titre-accroche
  for (let i = 0; i < 7; i++) { const g = mesh(new THREE.ConeGeometry(.016, .12 + rnd() * .1, 5), o.lum("#cfe4ff"), -.95 + i * .13, 2.18, -1.78, gel); g.rotation.x = Math.PI; }
  mesh(box(1.05, .05, .1), "#7a5c52", -.56, 2.27, -1.78, gel);

  // vieux trésors : malle, cartons, radiateur éteint, carte postale de Bali
  mesh(box(.8, .4, .45), "#8a5c3a", -1.5, .2, -1.45, scene); mesh(box(.84, .1, .49), "#a06c44", -1.5, .44, -1.45, scene); for (const x of [-1.75, -1.25]) mesh(box(.05, .52, .5), "#f2c14e", x, .25, -1.45, scene);
  o.carton(-1.6, .49, -1.5, .42, .3, .34, .2); o.carton(-1.42, .79, -1.5, .34, .26, .3, -.25); o.carton(1.35, 0, -1.5, .5, .4, .4, .15); o.carton(1.5, .4, -1.52, .38, .3, .34, -.2); o.carton(.82, 0, -1.55, .4, .3, .36, -.1);
  for (let i = 0; i < 6; i++) mesh(box(.075, .62, .09), "#c9cfdd", -.95 + i * .095, .4, -1.72, scene);
  const bali = o.cadre(-.5, 1.72, -1.81, .46, .32, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#ff9f5a"); gr.addColorStop(1, "#ffd98a"); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = "#2b8a8f"; g.fillRect(0, h * .66, w, h); g.fillStyle = "#fff3c4"; g.beginPath(); g.arc(w * .3, h * .6, h * .17, 0, 7); g.fill(); g.fillStyle = "#1b1320"; g.fillRect(w * .76, h * .3, w * .025, h * .42); for (const a of [-.9, -.3, .4, 1]) { g.save(); g.translate(w * .77, h * .31); g.rotate(a); g.fillRect(0, -4, w * .13, 8); g.restore(); } g.font = "900 58px 'Segoe UI Black', sans-serif"; g.fillText("BALI", w * .06, h * .28); }, { bois: "#ffffff", bord: .012 });

  // la table : lanterne, tirelire vide avec un pansement, ordinateur
  const ty = .76; mesh(box(1.7, .06, .6), "#7a583d", -.15, ty - .03, -.42, scene); for (const x of [-.88, .58]) for (const z of [-.64, -.2]) mesh(box(.07, ty - .05, .07), "#634630", x, (ty - .05) / 2, z, scene);
  o.ordi(-.24, ty, -.4, { ry: Math.PI + .1, ouv: .45, w: .4 });
  const lan = o.groupe(-.72, ty, -.36); mesh(o.cyl(.065, .07, .03, 8), "#2a2438", 0, .015, 0, lan); mesh(o.cyl(.05, .05, .15, 8), mat("#ffd9a0", { transparent: true, opacity: .45, emissive: "#ff9a3c", emissiveIntensity: .7 }), 0, .105, 0, lan); mesh(new THREE.ConeGeometry(.072, .06, 8), "#2a2438", 0, .21, 0, lan); const fl = new THREE.Mesh(o.ico(.02, 1), o.lum("#ffd27a")); fl.position.y = .09; lan.add(fl);
  const feu = o.lampe("#ffa24d", 3.6, 3, [-.7, ty + .32, -.42], { ombre: true });
  const coc = o.groupe(.28, ty, -.34); coc.rotation.y = -.5; const rose = mat("#ff9fb5"); mesh(o.ico(.085, 1), rose, 0, .1, 0, coc).scale.set(1, .9, 1.2); const gr = mesh(o.cyl(.034, .034, .04, 8), "#ff7f9c", 0, .1, .11, coc); gr.rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) { mesh(new THREE.ConeGeometry(.022, .045, 4), rose, s * .05, .185, .04, coc); const e = new THREE.Mesh(o.ico(.009, 0), o.lum("#1b1320")); e.position.set(s * .035, .128, .088); coc.add(e); for (const z of [-.05, .05]) mesh(o.cyl(.018, .018, .05, 6), rose, s * .045, .025, z, coc); }
  for (const r of [.7, -.7]) { const p = mesh(box(.07, .018, .004), "#fff3df", .045, .15, .062, coc); p.rotation.set(-.4, .5, r); }

  // Léo : plaid sur les épaules, la buée qui sort de la bouche
  const leo = [-.15, 0, -1.06]; o.jambes("assis", leo, { avance: .4 }); mesh(box(.5, .46, .46), "#8a5c3a", leo[0], .25, leo[2], scene);
  for (let i = 0; i < 5; i++) { const m = mat(i % 2 ? "#f6e3c8" : "#d9694a", { side: THREE.DoubleSide }), g = new THREE.Mesh(new THREE.CylinderGeometry(.3 + i * .012, .312 + i * .012, .13, 10, 1, true, .62, 2 * Math.PI - 1.24), m); g.position.set(0, 1.075 - i * .128, -.01); g.castShadow = g.receiveShadow = true; corps.add(g); }
  const buee = Array.from({ length: 5 }, (_, i) => { const m = new THREE.Mesh(o.ico(.03, 1), o.lum("#eef4ff", { transparent: true, opacity: 0, depthWrite: false })); corps.add(m); return { m, p: i * .16 }; });

  return {
    leo, nuit: true,
    update(t) {
      gel.visible = bali.visible = t >= k.tl.lines[1].start - .07;   // mur nu derrière le titre-accroche
      feu.intensity = 3.6 + .35 * Math.sin(t * 9) + .2 * Math.sin(t * 15); fl.scale.set(1, 1.5 + .3 * Math.sin(t * 10), 1);
      buee.forEach(({ m, p }) => { const a = ((t * .42) % 1.6) - p, on = a > 0 && a < .9; m.visible = on; if (on) { m.position.set(.06 + .3 * a, 1.27 + .06 * a, .27 + .12 * a); m.scale.setScalar(.45 + a * 1.1); m.material.opacity = .26 * Math.sin(Math.PI * a / .9); } });
    },
    surf: { x0: -1, x1: .7, z0: -.72, z1: -.12, y: ty + .004 },
    spots: { home: [.48, 1.47, -.68], near: [.27, 1.3, -.3] },
    desk: { hA: [.22, .81, .46], hB: [-.24, .81, .46], pA: [1, -.7, -.1], pB: [-1, -.7, -.1], lean: .04 },
    type: { hA: [.06, .82, .5], hB: [-.16, .82, .5], head: [.22, 0, 0], lean: .08 },
    poses: {
      // ouverture : recroquevillé, les bras serrés, il tremble
      frileux: { hA: [-.16, 1.03, .27], hB: [.16, .98, .25], pA: [1, -.8, .3], pB: [-1, -.8, .3], head: [.08, 0, .04], lookC: .1, brow: .36, browY: .01, shake: .55, lean: .07 },
    },
  };
}
