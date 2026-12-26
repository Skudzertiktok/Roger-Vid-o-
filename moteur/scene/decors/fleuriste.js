// Décor « fleuriste » (épisode 38, technique) : la boutique de fleurs de Léo, un matin. Léo porte un panneau-sandwich
// « JE SUIS LÉO · FLEURISTE · TUTOIE-MOI · FAIS COURT » : il le répète à Claude à chaque conversation.
// États : "" le panneau sur Léo · "prefs" : le panneau s'envole sur un crochet au mur, une fiche orange « PRÉFÉRENCES »
// apparaît près de Claude · "recycle" : le panneau se retourne, côté « BOUQUETS 15 € ».
import outils from "./_outils.js";

export default function fleuriste(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, rnd, lerp, clamp, easeOut, easeInOut, backOut, leo: corps } = k;
  const o = outils(k), lx = -.15, lz = -1.0, MZ = -1.9;
  scene.background = new THREE.Color("#fde9d2");
  renderer.toneMappingExposure = 1.05;
  scene.add(new THREE.HemisphereLight("#fffaf0", "#b48a6a", 1.5));
  o.soleil("#fff1d6", 2.2, [-2.2, 3.4, 2.8], [-.1, .9, -1.0], { champ: 3 });
  const face = new THREE.DirectionalLight("#fff4ea", .7); face.position.set(1.5, 2, 4); scene.add(face);

  // ---------- la boutique : mur vert sauge, étagères de plantes, seaux de fleurs ----------
  o.piece({ mur: "#a8c3a0", murG: "#9cb894", murD: "#b2cbab", sol: "#e2d2bc", plafond: "#fffaf2", z: MZ, haut: 3.0 });
  mesh(box(12, .6, .03), "#f4ead8", 0, .3, MZ + .075, scene);
  for (const y of [1.5, 2.1]) { mesh(box(2.6, .04, .3), "#c79a68", .1, y, MZ + .17, scene);
    for (let i = 0; i < 7; i++) { const p = o.plante(-1.05 + i * .36, y + .02, MZ + .17, .42); } }
  const fleurs = ["#ff6b8a", "#ffd166", "#ff9f45", "#c77dff", "#ffffff", "#ff4d6d", "#7bdff2"];
  const seau = (x, z, c1, c2, s = 1) => { const g = o.groupe(x, 0, z); g.scale.setScalar(s);
    mesh(o.cyl(.16, .12, .34, 14), "#8fa3b8", 0, .17, 0, g); mesh(o.cyl(.165, .165, .02, 14), "#6f8399", 0, .34, 0, g);
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .03 + (i % 3) * .045, h = .62 + (i % 4) * .07; const tige = mesh(o.cyl(.006, .006, h - .3, 4), "#3f9b6e", Math.cos(a) * r * .6, .3 + (h - .3) / 2, Math.sin(a) * r * .6, g); tige.rotation.z = Math.cos(a) * .12;
      const f = mesh(o.ico(.055, 1), i % 2 ? c1 : c2, Math.cos(a) * r, h, Math.sin(a) * r, g); f.scale.y = .75; mesh(o.ico(.02, 0), "#ffd166", Math.cos(a) * r, h + .035, Math.sin(a) * r, g); } return g; };
  for (const [x, z, s] of [[-1.35, -1.55, 1.05], [-.95, -1.62, .95], [.62, -1.6, 1.0], [1.02, -1.5, 1.08], [1.42, -1.62, .92], [-1.6, -.9, 1.0], [1.55, -.95, 1.0]])
    seau(x, z, fleurs[(x * 10 | 0) % 7 < 0 ? 0 : (x * 10 | 0) % 7], fleurs[(z * 10 | 0) % 7 < 0 ? (z * -10 | 0) % 7 : 3], s);
  // une petite table haute avec l'ordinateur, à droite de Léo
  mesh(box(.6, .04, .45), "#c79a68", .62, .95, -.55, scene); mesh(o.cyl(.03, .04, .93, 8), "#2b2836", .62, .465, -.55, scene); mesh(o.cyl(.18, .2, .02, 14), "#2b2836", .62, .01, -.55, scene);
  o.ordi(.6, .97, -.55, { ry: -2.3, ouv: .35, w: .36 });
  // le crochet au mur, à gauche, où le panneau finira
  const HX = -.78, HY = 1.4; mesh(o.cyl(.012, .012, .08, 6), "#4a4358", HX, HY, MZ + .12, scene).rotation.x = Math.PI / 2;

  // ---------- le panneau-sandwich ----------
  const face1 = o.toile(520, 640, (g, w, h) => { g.fillStyle = "#fffaf0"; g.fillRect(0, 0, w, h); g.strokeStyle = "#1b1320"; g.lineWidth = 16; g.strokeRect(14, 14, w - 28, h - 28); g.textAlign = "center"; g.fillStyle = "#7b4fe0"; g.font = "900 70px 'Segoe UI Black', sans-serif"; g.fillText("JE SUIS LÉO", w / 2, 130, w - 50); g.fillStyle = "#1b1320"; g.font = "900 82px 'Segoe UI Black', sans-serif"; g.fillText("FLEURISTE", w / 2, 270, w - 50); g.fillStyle = "#e2473b"; g.font = "900 64px 'Segoe UI Black', sans-serif"; g.fillText("TUTOIE-MOI", w / 2, 410, w - 50); g.fillText("FAIS COURT", w / 2, 530, w - 50); });
  const face2 = o.toile(520, 640, (g, w, h) => { g.fillStyle = "#ff6b8a"; g.fillRect(0, 0, w, h); g.strokeStyle = "#fffaf0"; g.lineWidth = 16; g.strokeRect(14, 14, w - 28, h - 28); g.textAlign = "center"; g.fillStyle = "#fffaf0"; g.font = "900 96px 'Segoe UI Black', sans-serif"; g.fillText("BOUQUETS", w / 2, 250, w - 50); g.font = "900 170px 'Segoe UI Black', sans-serif"; g.fillText("15 €", w / 2, 450, w - 50); });
  const pan = o.groupe(0, 0, 0); scene.add(pan);
  mesh(box(.54, .66, .02), "#c79a68", 0, 0, 0, pan);
  const pv = new THREE.Mesh(new THREE.PlaneGeometry(.5, .62), new THREE.MeshStandardMaterial({ map: face1, roughness: .85 })); pv.position.z = .011; pan.add(pv);
  const pr = new THREE.Mesh(new THREE.PlaneGeometry(.5, .62), new THREE.MeshStandardMaterial({ map: face2, roughness: .85 })); pr.position.z = -.011; pr.rotation.y = Math.PI; pan.add(pr);
  const tmp = V(0, 0, 0);

  // ---------- la fiche « PRÉFÉRENCES » près de Claude ----------
  const fiche = o.groupe(0, 0, 0);
  mesh(box(.44, .28, .02), mat("#ff8a3d", { roughness: .5, emissive: "#ff8a3d", emissiveIntensity: .15 }), 0, 0, 0, fiche);
  const fe = new THREE.Mesh(new THREE.PlaneGeometry(.4, .24), new THREE.MeshBasicMaterial({ map: o.toile(400, 240, (g, w, h) => { g.fillStyle = "#fffaf0"; g.beginPath(); g.roundRect(0, 0, w, h, 20); g.fill(); g.textAlign = "center"; g.fillStyle = "#e06a1f"; g.font = "900 50px 'Segoe UI Black', sans-serif"; g.fillText("PRÉFÉRENCES", w / 2, 70, w - 30); g.fillStyle = "#1b1320"; g.font = "800 32px 'Segoe UI', sans-serif"; ["fleuriste", "tutoiement", "réponses courtes"].forEach((l, i) => g.fillText(l, w / 2, 120 + i * 40, w - 30)); }) }));
  fe.position.z = .011; fiche.add(fe); fiche.visible = false;

  const leo = [lx, .33, lz]; o.jambes("debout", leo);
  const ev = n => { const e = (k.tl.decor || []).find(d => d.etat === n); return e ? e.t : 1e9; }, tP = ev("prefs"), tR = ev("recycle");
  const surLeo = V(0, 0, 0);
  return {
    leo, nuit: false,
    update(t, { claude }) {
      // le panneau : sur Léo, puis au crochet, puis retourné
      surLeo.set(lx, .33 + .86 + Math.sin(t * 2.2) * .004, lz + .3);
      const u = t >= tP ? easeInOut(clamp((t - tP) / .8)) : 0, hautVol = Math.sin(Math.PI * u) * .35;
      tmp.set(HX, HY - .38, MZ + .14);
      pan.position.copy(surLeo).lerp(tmp, u); pan.position.y += hautVol;
      const flip = t >= tR ? easeInOut(clamp((t - tR) / .55)) : 0;
      pan.rotation.set(0, flip * Math.PI, (u > 0 && u < 1) ? Math.sin(u * Math.PI) * .4 : 0);
      // la fiche des préférences, près de Claude
      const c = t >= tP ? backOut(clamp((t - tP - .7) / .45)) : 0; fiche.visible = c > .01; fiche.scale.setScalar(Math.max(.001, c));
      fiche.position.set(claude.x - .05, claude.y - .33, claude.z + .12); fiche.rotation.set(-.1, -.3 + Math.sin(t * 1.5) * .05, Math.sin(t * 1.2) * .04);
    },
    shots: {
      // ouverture : Léo en homme-sandwich dans sa boutique, sous le titre
      ouverture: (C, H) => ({ p0: V(H.x + .26, H.y + .05, H.z + 3.7), p1: V(H.x + .23, H.y + .02, H.z + 3.2), c0: V(H.x + .16, H.y - .16, H.z), c1: V(H.x + .16, H.y - .18, H.z) }),
      // le panneau, de près
      panneau: (C, H) => ({ p0: V(H.x + .05, H.y - .45, H.z + 1.6), p1: V(H.x + .04, H.y - .5, H.z + 1.35), c0: V(H.x, H.y - .55, H.z + .3), c1: V(H.x, H.y - .56, H.z + .3) }),
      // le panneau au crochet, retourné
      crochet: () => ({ p0: V(HX + .08, HY - .35, -.35), p1: V(HX + .07, HY - .36, -.6), c0: V(HX, HY - .38, MZ), c1: V(HX, HY - .38, MZ) }),
    },
    desk: { hA: [.27, .86, .3], hB: [-.27, .86, .3], pA: [1, -.3, .2], pB: [-1, -.3, .2] },
    type: { hA: [.27, .86, .3], hB: [-.27, .86, .3], pA: [1, -.3, .2], pB: [-1, -.3, .2], head: [.1, -.3, 0] },
  };
}
