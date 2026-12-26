// Décor « kiosque » (épisode 42, astuce Claude) : un kiosque à journaux au petit matin. Léo lit un journal géant,
// jauni et plein de toiles d'araignée : « SALON DU COMMERCE · ÉDITION 2025 ». Présentoirs de magazines tout autour.
// États : "" le vieux journal · "frais" : le journal tombe, un panneau vert « ÉDITION 2027 · source ✓ » s'allume
// avec trois liens de sources.
import outils from "./_outils.js";

export default function kiosque(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, rnd, lerp, clamp, easeOut, backOut } = k;
  const o = outils(k), lx = -.15, lz = -1.08, by = .95, MZ = -1.9;
  scene.background = new THREE.Color("#2a3550");
  renderer.toneMappingExposure = 1.1;
  scene.add(new THREE.HemisphereLight("#fff4e6", "#40507a", 1.25));
  o.lampe("#ffe2b0", 3.2, 4, [lx - .5, 2.4, -.5], { ombre: true });
  const face = new THREE.DirectionalLight("#fff4e6", .85); face.position.set(1, 2.4, 4); scene.add(face);

  // ---------- le kiosque : mur vert bouteille, présentoirs de magazines ----------
  o.piece({ mur: "#1f5a4a", murG: "#1b5042", murD: "#246553", sol: "#7d6a58", plafond: "#efe9e0", z: MZ, haut: 3.0 });
  const coul = ["#e2473b", "#ffd166", "#2b8a8f", "#7b4fe0", "#ff9f45", "#12b76a", "#ff6b8a", "#4a90d9"];
  const mags = [];
  for (let r = 0; r < 4; r++) { const y = .75 + r * .5; mesh(box(4.2, .03, .2), "#c79a68", 0, y - .02, MZ + .14, scene);
    for (let i = 0; i < 14; i++) { const x = -2 + i * .3 + (r % 2) * .1; if (Math.abs(x - lx) < .45 && r < 3) continue;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(.24, .32), new THREE.MeshStandardMaterial({ roughness: .8, map: o.toile(120, 160, (g, w, h) => { const c = coul[(i * 3 + r) % 8]; g.fillStyle = c; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.font = "900 26px 'Segoe UI Black', sans-serif"; g.fillText(["MAG", "NEWS", "INFO", "ÉCO"][(i + r) % 4], 10, 32); g.fillStyle = "rgba(255,255,255,.6)"; g.fillRect(10, 60, w - 20, 60); }) }));
      m.position.set(x, y + .17, MZ + .2); m.rotation.x = -.12; scene.add(m); mags.push({ m, ph: rnd() * 6 }); } }

  // ---------- le comptoir ----------
  mesh(box(1.6, .04, .7), mat("#a8724a"), 0, by - .02, -.42, scene);
  mesh(box(1.6, by - .04, .04), "#8a5a3c", 0, (by - .04) / 2, -.09, scene);
  for (let i = 0; i < 5; i++) o.carton(-.6 + i * .3, by, -.55, .24, .05 + (i % 2) * .03, .3, (i - 2) * .05, { etiquette: false, color: "#efe9dc" });
  const tasse = o.tasse(.55, by, -.3, "#ff9f45"); const vap = o.vapeur(.55, by + .1, -.3);

  // ---------- le journal géant jauni ----------
  const jx = lx + .05, jy = 1.02, jz = lz + .5;
  const jo = o.groupe(jx, jy, jz);
  const page = (sx) => new THREE.Mesh(new THREE.PlaneGeometry(.62, .8), new THREE.MeshStandardMaterial({ roughness: .95, side: THREE.DoubleSide, map: o.toile(310, 400, (g, w, h) => {
    g.fillStyle = "#e8d9a8"; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(120,90,40,.25)"; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(rnd() * w, rnd() * h, 6 + rnd() * 18, 0, 7); g.fill(); }
    g.fillStyle = "#2a2018"; g.textAlign = "center";
    if (sx < 0) { g.font = "900 40px 'Segoe UI Black', sans-serif"; g.fillText("SALON DU", w / 2, 70); g.fillText("COMMERCE", w / 2, 112); g.font = "900 34px 'Segoe UI Black', sans-serif"; g.fillStyle = "#a33b2c"; g.fillText("ÉDITION 2025", w / 2, 165); }
    else { g.font = "900 36px 'Segoe UI Black', sans-serif"; g.fillText("Hôtel : 89 €", w / 2, 70); g.font = "800 24px 'Segoe UI', sans-serif"; g.fillText("(c'était il y a", w / 2, 110); g.fillText("deux ans)", w / 2, 140); }
    g.fillStyle = "#8a7a5a"; for (let i = 0; i < 9; i++) g.fillRect(24, 200 + i * 20, w - 48, 7);
    g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = 2; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(sx < 0 ? 0 : w, 0); g.lineTo((sx < 0 ? 0 : w) + (sx < 0 ? 1 : -1) * (40 + i * 18), 30 + i * 22); g.stroke(); }
  }) }));
  const pg = page(-1), pd = page(1); pg.position.set(-.31, 0, 0); pg.rotation.y = .12; pd.position.set(.31, 0, 0); pd.rotation.y = -.12; jo.add(pg, pd);

  // ---------- le panneau frais (la recherche web) ----------
  const pan = o.groupe(-.98, 1.8, -1.3);
  mesh(box(.86, .9, .03), mat("#12b76a", { emissive: "#12b76a", emissiveIntensity: .15 }), 0, 0, 0, pan);
  const ec = new THREE.Mesh(new THREE.PlaneGeometry(.8, .84), new THREE.MeshBasicMaterial({ map: o.toile(800, 840, (g, w, h) => {
    g.fillStyle = "#fffaf0"; g.beginPath(); g.roundRect(0, 0, w, h, 30); g.fill();
    g.fillStyle = "#1b1320"; g.textAlign = "center"; g.font = "900 64px 'Segoe UI Black', sans-serif"; g.fillText("SALON DU COMMERCE", w / 2, 110, w - 40);
    g.fillStyle = "#12b76a"; g.font = "900 80px 'Segoe UI Black', sans-serif"; g.fillText("ÉDITION 2027 ✓", w / 2, 220, w - 40);
    g.textAlign = "left"; ["Site officiel du salon", "Page de l'exposition", "Billetterie"].forEach((s, i) => { const y = 330 + i * 150; g.fillStyle = "#e8f8ef"; g.beginPath(); g.roundRect(40, y, w - 80, 112, 20); g.fill(); g.fillStyle = "#12b76a"; g.font = "900 54px 'Segoe UI Black', sans-serif"; g.fillText(String(i + 1), 70, y + 76); g.fillStyle = "#2a5bd7"; g.font = "800 46px 'Segoe UI', sans-serif"; g.fillText("🔗 " + s, 130, y + 72, w - 200); });
  }) }));
  ec.position.z = .017; pan.add(ec); pan.visible = false;

  const leo = [lx, .33, lz]; o.jambes("debout", leo);
  const eF = (k.tl.decor || []).find(e => e.etat === "frais"), tF = eF ? eF.t : 1e9;
  return {
    leo, nuit: false,
    update(t) {
      const a = t - tF, fini = a >= 0;
      vap(t);
      mags.forEach(({ m, ph }) => { m.rotation.z = Math.sin(t * 1.1 + ph) * .02; });
      // le journal tremble dans les mains de Léo, puis tombe
      const ch = fini ? clamp(a / .6) : 0;
      jo.position.set(jx + Math.sin(t * 9) * .006 * (1 - ch), jy - ch * ch * 1.2, jz + ch * .2); jo.rotation.x = -ch * 1.3; jo.visible = ch < .99;
      const c = fini ? backOut(clamp((a - .3) / .5)) : 0; pan.visible = c > .01; pan.scale.setScalar(Math.max(.001, c * .85)); pan.rotation.y = .2 + Math.sin(t * 1.2) * .03;
    },
    surf: { x0: -.8, x1: .8, z0: -.77, z1: -.07, y: by + .006 },
    shots: {
      // ouverture : Léo caché derrière son journal jauni
      ouverture: (C, H) => ({ p0: V(H.x + .22, H.y + .08, H.z + 3.7), p1: V(H.x + .2, H.y + .05, H.z + 3.2), c0: V(H.x + .12, H.y - .2, H.z + .3), c1: V(H.x + .12, H.y - .22, H.z + .3) }),
      // gros plan sur le vieux journal
      journal: () => ({ p0: V(.12, 1.38, 1.45), p1: V(.12, 1.36, 1.2), c0: V(.15, 1.22, -.7), c1: V(.15, 1.22, -.7) }),
      // le panneau vert
      frais: () => ({ p0: V(-.78, 1.9, 1.15), p1: V(-.8, 1.9, .95), c0: V(-.98, 1.93, -1.3), c1: V(-.98, 1.93, -1.3) }),
    },
    desk: { hA: [.28, .7, .42], hB: [-.28, .7, .42], pA: [1, -.5, -.3], pB: [-1, -.5, -.3] },
    type: { hA: [.02, .71, .48], hB: [-.2, .71, .48], pA: [1, -.8, 0], pB: [-1, -.8, 0], head: [.22, -.06, 0], lean: .12 },
  };
}
