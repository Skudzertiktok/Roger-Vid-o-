// Décor « loge-miroir » (épisode 51, astuce Claude) : l'arrière-boutique de Léo, la veille d'un rendez-vous avec son
// fournisseur. Il répète ses arguments tout seul devant un grand miroir de loge entouré d'ampoules, couvert de
// post-it (« -10 % ? », « délai 48 h »).
// États : "" le miroir et les post-it · "vocal" : le panneau devient l'écran du mode vocal de Claude, une onde
// orange qui bouge ; les ampoules s'allument toutes.
import outils from "./_outils.js";

export default function logeMiroir(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, rnd, clamp, backOut } = k;
  const o = outils(k), lx = -.15, lz = -1.08, by = .95, MZ = -1.9;
  scene.background = new THREE.Color("#1f1c2c");
  renderer.toneMappingExposure = 1.08;
  scene.add(new THREE.HemisphereLight("#fff2e4", "#3d3756", 1.25));
  o.lampe("#ffe2b0", 3.3, 4, [lx - .5, 2.35, -.5], { ombre: true });
  const face = new THREE.DirectionalLight("#fff0e0", .85); face.position.set(1, 2.4, 4); scene.add(face);
  o.piece({ mur: "#3a3f6b", murG: "#33385f", murD: "#424877", sol: "#5d5048", plafond: "#f2ede6", z: MZ, haut: 3.0 });


  const amp = [];
  const cadreM = o.groupe(.95, 1.8, MZ + .08); mesh(box(1.1, .8, .03), "#d9dde8", 0, 0, 0, cadreM); mesh(box(1.2, .9, .02), "#e0b45a", 0, 0, -.02, cadreM);
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; const b = mesh(o.ico(.035, 1), mat("#fff3c4", { emissive: "#ffd166", emissiveIntensity: .2 }), Math.cos(a) * .6, Math.sin(a) * .44, .03, cadreM); amp.push(b); }
  const pi = (txt, x, y, rz, c) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(.16, .16), new THREE.MeshStandardMaterial({ roughness: .9, map: o.toile(200, 200, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); g.fillStyle = "#1b1320"; g.textAlign = "center"; g.font = "800 36px 'Segoe UI', sans-serif"; txt.split("|").forEach((l, i) => g.fillText(l, w / 2, 70 + i * 50, w - 16)); }) })); p.position.set(x, y, MZ + .11); p.rotation.z = rz; scene.add(p); };
  pi("-10 % ?", .55, 2.05, .1, "#ffe066"); pi("délai|48 h", 1.35, 2.0, -.08, "#9fe0ff"); pi("rester|calme", 1.3, 1.5, .06, "#ff9aa8"); pi("prix|2025 ?", .6, 1.5, -.1, "#b8f28f");
  mesh(box(1.6, .04, .7), mat("#7d6a5a"), 0, by - .02, -.42, scene);
  mesh(box(1.6, by - .04, .04), "#5d4c3e", 0, (by - .04) / 2, -.09, scene);
  for (let i = 0; i < 3; i++) o.carton(.25 + i * .25, by, -.5, .2, .14, .2, (i - 1) * .2);
  const AVANT = (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, "#dfe6f2"); gr.addColorStop(1, "#b9c3d6"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(255,255,255,.5)"; g.beginPath(); g.moveTo(60, 0); g.lineTo(200, 0); g.lineTo(60, 300); g.closePath(); g.fill();
    g.fillStyle = "#7b4fe0"; g.beginPath(); g.ellipse(w / 2, 560, 150, 200, 0, 0, 7); g.fill(); g.fillStyle = "#e9c3a0"; g.beginPath(); g.arc(w / 2, 300, 95, 0, 7); g.fill(); g.fillStyle = "#4a2d1f"; g.beginPath(); g.arc(w / 2, 260, 100, Math.PI, 0); g.fill();
    g.fillStyle = "#1b1320"; g.font = "900 40px 'Segoe UI Black', sans-serif"; g.textAlign = "center"; g.fillText("« Euh… -10 % ? »", w / 2, 840);
  };
  const APRES = (g, w, h) => {
    g.fillStyle = "#16141c"; g.fillRect(0, 0, w, h); g.fillStyle = "#ff8a3d"; g.textAlign = "center"; g.font = "900 44px 'Segoe UI Black', sans-serif"; g.fillText("Mode vocal", w / 2, 90);
    const rg = g.createRadialGradient(w / 2, 430, 20, w / 2, 430, 210); rg.addColorStop(0, "#ffb27a"); rg.addColorStop(1, "rgba(255,138,61,0)"); g.fillStyle = rg; g.beginPath(); g.arc(w / 2, 430, 210, 0, 7); g.fill();
    g.fillStyle = "#ff8a3d"; for (let i = 0; i < 15; i++) { const hh = 20 + Math.abs(Math.sin(i * 1.3)) * 120; g.fillRect(70 + i * 29, 720 - hh / 2, 16, hh); }
    g.fillStyle = "#f4f1ff"; g.font = "800 34px 'Segoe UI', sans-serif"; g.fillText("Claude joue ton fournisseur", w / 2, 850);
  };
  const anim = (t, a, fini) => { amp.forEach((b, i) => { b.material.emissiveIntensity = fini ? 1.2 : (Math.sin(t * 3 + i) > .6 ? 1 : .15); }); };
  // ---------- le grand panneau du problème, à gauche de Léo ----------
  const pan = o.groupe(-.92, 1.62, -.75); pan.rotation.y = .35;
  mesh(box(.56, .9, .04), "#5a3d2b", 0, 0, 0, pan);
  const tx = o.toile(560, 900, AVANT);
  const sm = new THREE.MeshBasicMaterial({ map: tx }); const sc = new THREE.Mesh(new THREE.PlaneGeometry(.52, .86), sm); sc.position.z = .021; pan.add(sc);
  const tx2 = o.toile(560, 900, APRES);

  const leo = [lx, .33, lz]; o.jambes("debout", leo);
  const eX = (k.tl.decor || []).find(e => e.etat === "vocal"), tX = eX ? eX.t : 1e9;
  return {
    leo, nuit: false,
    update(t) {
      const a = t - tX, fini = a >= 0;
      const flip = fini ? Math.min(1, a / .5) : 0;
      pan.rotation.y = .35 + Math.sin(flip * Math.PI) * 1.2;
      const m = flip > .5 ? tx2 : tx; if (sm.map !== m) { sm.map = m; sm.needsUpdate = true; }
      pan.scale.setScalar(fini ? 1 + .08 * backOut(clamp((a - .4) / .4)) : 1 + Math.sin(t * 2.2) * .01);
      anim(t, a, fini);
    },
    surf: { x0: -.8, x1: .8, z0: -.77, z1: -.07, y: by + .006 },
    shots: {
      ouverture: (C, H) => ({ p0: V(H.x - .04, H.y + .14, H.z + 4.8), p1: V(H.x - .04, H.y + .1, H.z + 4.3), c0: V(H.x - .05, H.y - .1, H.z + .3), c1: V(H.x - .05, H.y - .13, H.z + .3) }),
      panneau: () => ({ p0: V(-.62, 1.82, 1.0), p1: V(-.63, 1.82, .85), c0: V(-.92, 1.8, -.75), c1: V(-.92, 1.8, -.75) }),
    },
    desk: { hA: [.28, .7, .42], hB: [-.28, .7, .42], pA: [1, -.5, -.3], pB: [-1, -.5, -.3] },
    type: { hA: [.02, .71, .48], hB: [-.2, .71, .48], pA: [1, -.8, 0], pB: [-1, -.8, 0], head: [.22, -.06, 0], lean: .12 },
  };
}
