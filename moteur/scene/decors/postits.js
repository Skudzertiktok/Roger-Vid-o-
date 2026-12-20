// Décor « postits » (épisode 36, technique) : l'atelier de menuiserie de Léo, en fin de journée. Derrière son établi, le
// mur est couvert de post-it : les règles de ses devis (LOGO, TVA 20 %, ACOMPTE 30 %…), qu'il réécrit à chaque fois.
// États : "" le mur de post-it · "skill" : les post-it s'envolent vers Claude et deviennent une fiche orange « SKILL ·
// DEVIS » ; il n'en reste qu'un, rose : « Appeler maman ».
import outils from "./_outils.js";

export default function postits(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, rnd, lerp, clamp, easeOut, easeInOut, backOut } = k;
  const o = outils(k), lx = -.15, lz = -1.08, by = .95, MZ = -1.9;
  scene.background = new THREE.Color("#e9c99a");
  renderer.toneMappingExposure = 1.06;
  scene.add(new THREE.HemisphereLight("#fff3e2", "#8a6a4a", 1.45));
  o.soleil("#ffcf8f", 2.3, [2.4, 3.2, 2.4], [-.1, .9, -1.1], { champ: 3 });
  const face = new THREE.DirectionalLight("#fff3e6", .7); face.position.set(-1.4, 2, 4); scene.add(face);

  // ---------- l'atelier : mur en planches, établi, outils ----------
  const planches = o.toile(512, 512, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = ["#b98d62", "#c79a68", "#ad8156", "#bf9465"][i % 4]; g.fillRect(i * 64, 0, 64, h); g.fillStyle = "rgba(60,35,20,.35)"; g.fillRect(i * 64, 0, 3, h); } });
  planches.wrapS = planches.wrapT = THREE.RepeatWrapping; planches.repeat.set(3, 1);
  o.piece({ mur: "#c79a68", murG: "#b98d62", murD: "#bf9465", sol: "#8a8f9e", plafond: "#f4ead8", z: MZ, haut: 3.0 });
  const mur = mesh(new THREE.PlaneGeometry(5.5, 3), new THREE.MeshStandardMaterial({ map: planches, roughness: .9 }), 0, 1.5, MZ + .065, scene); mur.receiveShadow = true;
  // panneau à outils, à droite
  mesh(box(.9, .7, .03), "#e9dccb", 1.25, 1.55, MZ + .08, scene);
  for (const [x, y, w, h, c] of [[1.0, 1.7, .05, .32, "#e2473b"], [1.15, 1.62, .04, .4, "#2b2836"], [1.32, 1.68, .22, .05, "#ffd166"], [1.5, 1.55, .05, .3, "#2b8a8f"], [1.3, 1.36, .3, .04, "#6b4a35"]]) mesh(box(w, h, .03), c, x, y, MZ + .11, scene);
  // l'établi
  mesh(box(1.7, .08, .7), mat("#d9b07c"), .05, by - .04, -.42, scene);
  for (const [x, z] of [[-.72, -.72], [.82, -.72], [-.72, -.12], [.82, -.12]]) mesh(box(.08, by - .08, .08), "#8a5a3c", x, (by - .08) / 2, z, scene);
  o.ordi(-.12, by, -.47, { ry: Math.PI + .05, ouv: .35, w: .42 });
  for (let i = 0; i < 4; i++) { const p = mesh(box(.6, .03, .1), "#e0b47e", .5, by + .015 + i * .031, -.3 + (i % 2) * .02, scene); p.rotation.y = .1 * (i % 2); }   // planches
  const sciure = mesh(new THREE.CircleGeometry(.5, 20), o.lum("#e9cfa6", { transparent: true, opacity: .6 }), .9, .004, .1, scene); sciure.rotation.x = -Math.PI / 2;

  // ---------- le mur de post-it ----------
  const mots = ["LOGO EN HAUT", "TVA 20 %", "ACOMPTE 30 %", "VALIDITÉ 30 J", "N° SIRET", "MON IBAN", "DÉLAI 3 SEM.", "MENTIONS", "SIGNATURE", "TOTAL TTC"];
  const coul = ["#ffe066", "#9fe0ff", "#b8f28f", "#ffc28a", "#ffe066"];
  const tex = new Map();
  const texte = (m, c) => { const k2 = m + c; if (!tex.has(k2)) tex.set(k2, o.toile(200, 200, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(0,0,0,.06)"; g.fillRect(0, 0, w, 26); g.fillStyle = "#1b1320"; g.textAlign = "center"; const p = m.split(" "); g.font = "900 44px 'Segoe UI Black', sans-serif"; if (p.length === 1) g.fillText(m, w / 2, 118, w - 16); else { g.fillText(p[0], w / 2, 95, w - 16); g.fillText(p.slice(1).join(" "), w / 2, 150, w - 16); } })); return tex.get(k2); };
  const notes = [];
  for (let r = 0; r < 5; r++) for (let c = 0; c < 9; c++) {
    const x = -1.15 + c * .26 + (r % 2) * .06 + (rnd() - .5) * .05, y = 1.25 + r * .26 + (rnd() - .5) * .04;
    if (x > .3 && x < .75 && y > 1.6) continue;   // la place de la fenêtre sur Claude
    const m = new THREE.Mesh(new THREE.PlaneGeometry(.19, .19), new THREE.MeshStandardMaterial({ map: texte(mots[(r * 9 + c) % mots.length], coul[(r + c) % coul.length]), roughness: .9, side: THREE.DoubleSide }));
    const p0 = V(x, y, MZ + .085 + rnd() * .006), rz = (rnd() - .5) * .25; m.position.copy(p0); m.rotation.z = rz; m.castShadow = true; scene.add(m);
    notes.push({ m, p0, rz, d: rnd() * .5 });
  }
  const maman = new THREE.Mesh(new THREE.PlaneGeometry(.21, .21), new THREE.MeshStandardMaterial({ roughness: .9, map: o.toile(220, 220, (g, w, h) => { g.fillStyle = "#ff8fbf"; g.fillRect(0, 0, w, h); g.fillStyle = "#1b1320"; g.textAlign = "center"; g.font = "900 44px 'Segoe UI Black', sans-serif"; g.fillText("Appeler", w / 2, 95, w - 16); g.fillText("maman", w / 2, 155, w - 16); }) }));
  const MX = -.62, MY = 1.62; maman.position.set(MX, MY, MZ + .095); maman.rotation.z = .08; scene.add(maman);

  // ---------- la fiche « SKILL · DEVIS » ----------
  const fiche = o.groupe(0, 0, 0);
  mesh(box(.42, .28, .02), mat("#ff8a3d", { roughness: .5, emissive: "#ff8a3d", emissiveIntensity: .15 }), 0, 0, 0, fiche);
  const fe = new THREE.Mesh(new THREE.PlaneGeometry(.38, .24), new THREE.MeshBasicMaterial({ map: o.toile(380, 240, (g, w, h) => { g.fillStyle = "#fffaf0"; g.beginPath(); g.roundRect(0, 0, w, h, 20); g.fill(); g.fillStyle = "#e06a1f"; g.textAlign = "center"; g.font = "900 64px 'Segoe UI Black', sans-serif"; g.fillText("SKILL", w / 2, 88, w - 30); g.fillStyle = "#1b1320"; g.font = "900 56px 'Segoe UI Black', sans-serif"; g.fillText("DEVIS", w / 2, 160, w - 30); g.fillStyle = "#4a4358"; g.font = "800 26px 'Segoe UI', sans-serif"; g.fillText("logo · TVA · acompte · …", w / 2, 210, w - 30); }) }));
  fe.position.z = .011; fiche.add(fe); fiche.visible = false;

  const leo = [lx, .33, lz]; o.jambes("debout", leo);
  const eS = (k.tl.decor || []).find(e => e.etat === "skill"), tS = eS ? eS.t : 1e9;
  const tmp = V(0, 0, 0);
  return {
    leo, nuit: false,
    update(t, { claude }) {
      const a = t - tS, vole = a >= 0;
      // les post-it s'envolent un à un vers Claude
      notes.forEach(({ m, p0, rz, d }) => {
        const u = vole ? easeInOut(clamp((a - d) / .55)) : 0;
        m.visible = u < .98;
        if (!m.visible) return;
        tmp.copy(p0).lerp(claude, u); tmp.y += Math.sin(Math.PI * u) * .25; m.position.copy(tmp);
        m.rotation.set(0, u * 3, rz + u * 4); m.scale.setScalar(1 - u * .7);
        if (!vole) m.rotation.z = rz + Math.sin(t * 2 + p0.x * 9) * .02;   // ils frémissent
      });
      // la fiche apparaît devant Claude
      const c = vole ? backOut(clamp((a - 1.0) / .45)) : 0;
      fiche.visible = c > .01; fiche.scale.setScalar(Math.max(.001, c));
      fiche.position.set(claude.x - .1, claude.y - .32, claude.z + .12); fiche.rotation.set(-.1, -.3 + Math.sin(t * 1.5) * .05, Math.sin(t * 1.2) * .04);
      maman.rotation.z = .08 + Math.sin(t * 1.7) * .03;
    },
    surf: { x0: -.8, x1: .9, z0: -.77, z1: -.07, y: by + .006 },
    shots: {
      // ouverture : Léo devant son mur de post-it, sous le titre
      ouverture: (C, H) => ({ p0: V(H.x + .3, H.y + .08, H.z + 3.6), p1: V(H.x + .27, H.y + .04, H.z + 3.15), c0: V(H.x + .2, H.y - .12, H.z), c1: V(H.x + .2, H.y - .14, H.z) }),
      // les post-it de près : les mêmes, partout
      postits: () => ({ p0: V(-.55, 1.72, -.6), p1: V(-.5, 1.7, -.85), c0: V(-.45, 1.68, MZ), c1: V(-.44, 1.68, MZ) }),
      // le dernier post-it, « Appeler maman »
      maman: () => ({ p0: V(MX + .05, MY + .02, -1.05), p1: V(MX + .04, MY + .01, -1.25), c0: V(MX, MY, MZ), c1: V(MX, MY, MZ) }),
    },
    desk: { hA: [.28, .7, .42], hB: [-.28, .7, .42], pA: [1, -.5, -.3], pB: [-1, -.5, -.3] },
    type: { hA: [.02, .71, .48], hB: [-.2, .71, .48], pA: [1, -.8, 0], pB: [-1, -.8, 0], head: [.22, -.06, 0], lean: .12 },
  };
}
