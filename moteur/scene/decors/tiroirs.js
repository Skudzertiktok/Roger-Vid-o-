// Décor « tiroirs » (épisode 43, astuce Claude) : la réserve de Léo. Tout le mur du fond est un meuble à tiroirs
// identiques, et chaque étiquette dit « Nouvelle conversation ». Léo ouvre les tiroirs un par un pour retrouver le
// devis d'hier ; des feuilles volent.
// États : "" les tiroirs anonymes · "ranges" : les étiquettes prennent un vrai nom (DEVIS DUPONT en vert, qui
// s'ouvre), les tiroirs se referment.
import outils from "./_outils.js";

export default function tiroirs(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, rnd, lerp, clamp, easeOut, backOut } = k;
  const o = outils(k), lx = -.15, lz = -1.08, by = .95, MZ = -1.9;
  scene.background = new THREE.Color("#2a2433");
  renderer.toneMappingExposure = 1.08;
  scene.add(new THREE.HemisphereLight("#fff0e0", "#4a3f5c", 1.2));
  o.lampe("#ffe0b0", 3.4, 4, [lx - .5, 2.3, -.6], { ombre: true });
  const face = new THREE.DirectionalLight("#fff0e0", .85); face.position.set(1, 2.4, 4); scene.add(face);

  o.piece({ mur: "#c9a24a", murG: "#b8933f", murD: "#d1ac55", sol: "#6b5a4a", plafond: "#efe9e0", z: MZ, haut: 3.0 });

  // ---------- le meuble à tiroirs ----------
  const C = 7, R = 6, tw = .5, th = .36, x0 = -1.75, y0 = .3, zM = MZ + .2;
  mesh(box(C * tw + .1, R * th + .1, .32), mat("#5a3d2b"), x0 + (C - 1) * tw / 2, y0 + (R - 1) * th / 2, zM - .1, scene);
  const noms = ["DEVIS MARTIN", "FACTURES 2026", "MENU DE NOËL", "STOCK", "PROMO JANVIER", "IDÉES VITRINE", "MAILS FOURNISSEURS", "HORAIRES", "CATALOGUE", "LISTE DE COURSES"];
  const etiq = (txt, vert) => o.toile(240, 80, (g, w, h) => { g.fillStyle = vert ? "#12b76a" : "#fbf7ef"; g.fillRect(0, 0, w, h); g.fillStyle = vert ? "#fff" : "#2a2018"; g.textAlign = "center"; g.font = `900 ${txt.length > 14 ? 22 : 28}px 'Segoe UI Black', sans-serif`; g.fillText(txt, w / 2, 50, w - 14); });
  const anonyme = o.toile(240, 80, (g, w, h) => { g.fillStyle = "#fbf7ef"; g.fillRect(0, 0, w, h); g.fillStyle = "#7a6f86"; g.textAlign = "center"; g.font = "800 22px 'Segoe UI', sans-serif"; g.fillText("Nouvelle", w / 2, 34); g.fillText("conversation", w / 2, 62); });
  const tir = [];
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
    const g = o.groupe(x0 + c * tw, y0 + r * th, zM + .07);
    mesh(box(tw - .03, th - .03, .06), mat(["#8a5a3c", "#7d5136"][(r + c) % 2]), 0, 0, 0, g);
    mesh(box(.12, .025, .03), "#d9b46a", 0, -.12, .04, g);
    const i = r * C + c, nom = noms[i % noms.length];
    const m = new THREE.MeshBasicMaterial({ map: anonyme }); const p = new THREE.Mesh(new THREE.PlaneGeometry(.44, .16), m); p.position.set(0, .04, .032); g.add(p);
    tir.push({ g, m, nom, vert: nom === "DEVIS DUPONT" && r === 3 && c === 5, ph: rnd(), r, c, t2: etiq(nom, nom === "DEVIS DUPONT" && r === 3 && c === 5) });
  }
  // le tiroir du devis : on force un emplacement visible, à droite de Léo
  const dv = tir.find(t => t.r === 3 && t.c === 5); dv.nom = "DEVIS DUPONT"; dv.vert = true; dv.t2 = etiq("DEVIS DUPONT", true);

  // ---------- le comptoir et les feuilles ----------
  mesh(box(1.6, .04, .7), mat("#a8724a"), 0, by - .02, -.42, scene);
  mesh(box(1.6, by - .04, .04), "#8a5a3c", 0, (by - .04) / 2, -.09, scene);
  for (let i = 0; i < 4; i++) o.carton(-.6 + i * .38, by, -.5, .3, .06 + (i % 2) * .05, .25, (i - 1.5) * .1, { etiquette: false, color: "#efe9dc" });
  const vol = Array.from({ length: 8 }, (_, i) => ({ m: mesh(new THREE.PlaneGeometry(.17, .22), mat("#fbf8f1", { side: THREE.DoubleSide }), 0, 0, 0, scene), ph: i / 8 }));

  const leo = [lx, .33, lz]; o.jambes("debout", leo);
  const eR = (k.tl.decor || []).find(e => e.etat === "ranges"), tR = eR ? eR.t : 1e9;
  return {
    leo, nuit: false,
    update(t) {
      const a = t - tR, fini = a >= 0;
      tir.forEach((d, i) => {
        // avant : des tiroirs s'ouvrent et se ferment au hasard ; après : tout se ferme, le devis s'ouvre
        let ouv = Math.max(0, Math.sin(t * 2.2 + d.ph * 20)) ** 6 * .22;
        if (fini) { const k2 = clamp(a / .4); ouv = d.vert ? .18 * backOut(clamp((a - .6) / .5)) : ouv * (1 - k2); }
        d.g.position.z = zM + .07 + ouv;
        const renomme = fini && a > .1 + (d.r * C + d.c) * .012;
        if (renomme && d.m.map !== d.t2) { d.m.map = d.t2; d.m.needsUpdate = true; }
      });
      vol.forEach(({ m, ph }, i) => { const u = (t * .3 + ph) % 1, k2 = fini ? Math.max(0, 1 - a * 1.5) : 1; m.visible = k2 > .02;
        m.position.set(-.9 + u * 2.2, .7 + Math.sin(u * 3.1) * 1.3, -1.2 + Math.cos(u * 5 + i) * .25); m.rotation.set(t * 2 + i, t + i, t * 1.3); m.scale.setScalar(Math.max(.01, k2)); });
    },
    surf: { x0: -.8, x1: .8, z0: -.77, z1: -.07, y: by + .006 },
    shots: {
      ouverture: (C2, H) => ({ p0: V(H.x + .2, H.y + .12, H.z + 4.2), p1: V(H.x + .2, H.y + .08, H.z + 3.6), c0: V(H.x + .12, H.y - .1, H.z + .3), c1: V(H.x + .12, H.y - .13, H.z + .3) }),
      // le mur de tiroirs « Nouvelle conversation »
      mur: () => ({ p0: V(-.85, 1.45, .75), p1: V(-.7, 1.4, .55), c0: V(-1.0, 1.25, -1.7), c1: V(-.85, 1.2, -1.7) }),
      // le tiroir du devis, en vert
      devis: () => ({ p0: V(1.05, 1.45, -.2), p1: V(1.03, 1.42, -.4), c0: V(.75, 1.38, -1.6), c1: V(.75, 1.38, -1.6) }),
    },
    desk: { hA: [.28, .7, .42], hB: [-.28, .7, .42], pA: [1, -.5, -.3], pB: [-1, -.5, -.3] },
    type: { hA: [.02, .71, .48], hB: [-.2, .71, .48], pA: [1, -.8, 0], pB: [-1, -.8, 0], head: [.22, -.06, 0], lean: .12 },
  };
}
