// Décor « ponton » (épisode 28, humour) : un ponton en bois sur un lac, au crépuscule. Au fond, dans une barque, un
// pêcheur encapuchonné tend une canne géante : au bout du fil, juste à côté de Léo, un hameçon avec un mail « URGENT ».
// États : "" le mail se balance devant Léo · "parti" : le pêcheur remballe, l'hameçon remonte et la barque s'éloigne.
import outils from "./_outils.js";

export default function ponton(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, lerp, clamp, easeOut, easeInOut, placeSeg } = k;
  const o = outils(k), lx = -.02;
  scene.background = new THREE.Color("#f1a98a");
  scene.fog = new THREE.Fog("#e7a3a0", 10, 34);
  renderer.toneMappingExposure = 1.1;
  scene.add(new THREE.HemisphereLight("#ffe6dc", "#5a4a7a", 1.3));
  o.soleil("#ffc89a", 2.2, [-2.6, 3.0, 2.6], [-.1, 1, -1.2], { champ: 3.2 });
  const face = new THREE.DirectionalLight("#fff0ea", .75); face.position.set(1.6, 1.9, 4); scene.add(face);
  o.ciel([[0, "#5a5fb8"], [.4, "#b47fc2"], [.62, "#ff9f8a"], [.8, "#ffc98a"], [1, "#ffd9a0"]]);
  o.disque("#fff1c8", .9, 2.6, 1.3); o.disque("#ffd59a", 1.7, 2.6, 1.3, -13.7, { transparent: true, opacity: .4 });
  o.nuage(-3.2, 5.2, -12.6, .8, "#ffd6e6"); o.nuage(3.6, 5.8, -12.8, .7, "#ffe3d0");

  // le lac et les collines au loin
  const eau = mesh(new THREE.PlaneGeometry(60, 40), mat("#5a6fb8", { roughness: .2, metalness: .2 }), 0, -.35, -8, scene); eau.rotation.x = -Math.PI / 2;
  for (const [x, s, c] of [[-6, 3.2, "#5d4f8f"], [-1.5, 2.4, "#6a5a9a"], [4.5, 3.6, "#57498a"]]) { const h = mesh(o.ico(s, 1), c, x, -1.6, -15, scene); h.scale.set(1.6, .7, .6); }
  const reflets = []; for (let i = 0; i < 14; i++) { const r = mesh(box(.5 + (i % 3) * .3, .005, .03), o.lum("#ffd9a0"), 2.6 + Math.sin(i * 2.3) * .6, -.34, -12 + i * .7, scene); r.castShadow = false; reflets.push(r); }

  // le ponton : planches, poteaux, une bitte d'amarrage, un seau
  const bois = ["#9a6a46", "#a8774f", "#8e6040"];
  for (let i = 0; i < 18; i++) mesh(box(2.4, .06, .23), bois[i % 3], .1, -.03, -3.2 + i * .25, scene);
  for (const x of [-1.1, 1.3]) for (const z of [-3.1, -1.6, -.1]) mesh(o.cyl(.08, .08, 1.0, 8), "#6b4a35", x, -.5, z, scene);
  mesh(o.cyl(.09, .11, .3, 10), "#5a3f2d", 1.05, .15, -2.0, scene);
  const seau = o.groupe(.95, 0, -.95); mesh(o.cyl(.13, .1, .24, 12), "#3fa4e6", 0, .12, 0, seau); mesh(o.cyl(.12, .12, .02, 12), "#5a6fb8", 0, .22, 0, seau);
  o.plante(-1.05, 0, -2.6, .7, { pot: "#c96d52" });

  // la barque du pêcheur, au loin, et sa canne géante
  const barque = o.groupe(-2.6, -.3, -6.5);
  { const c = mesh(box(1.6, .3, .6), "#c96d52", 0, .1, 0, barque); c.scale.x = 1; mesh(box(1.4, .05, .5), "#8e6040", 0, .25, 0, barque);
    const p = o.groupe(.1, .28, 0, barque); mesh(o.cyl(.16, .22, .6, 10), "#1b1320", 0, .3, 0, p); const tete = mesh(o.ico(.17, 1), "#1b1320", 0, .72, 0, p); tete.scale.y = 1.15;
    for (const s of [-1, 1]) mesh(o.ico(.025, 0), o.lum("#ff4a3d"), s * .06, .72, .15, p); }
  const canne = mesh(o.cyl(.035, .02, 1, 6), "#2a2438", 0, 0, 0, scene); canne.castShadow = false;
  const fil = mesh(o.cyl(.006, .006, 1, 4), o.lum("#f4f0ff"), 0, 0, 0, scene); fil.castShadow = false;
  // l'hameçon et le mail
  const ham = o.groupe(-.5, 1.25, -.85);
  const acier = mat("#c9d3dc", { metalness: .8, roughness: .25 });
  { const t = mesh(o.cyl(.02, .02, .36, 8), acier, 0, .18, 0, ham); t.castShadow = false; const c = mesh(new THREE.TorusGeometry(.1, .02, 8, 18, Math.PI * 1.25), acier, .1 - .1, 0, 0, ham); c.rotation.z = Math.PI; const pointe = mesh(new THREE.ConeGeometry(.03, .09, 6), acier, .1, .06, 0, ham); pointe.rotation.z = .3; }
  const mail = o.groupe(0, -.2, .02, ham);
  mesh(box(.46, .3, .02), "#fffaf0", 0, 0, 0, mail);
  const rabat = mesh(new THREE.ConeGeometry(.33, .15, 4), "#efe6d6", 0, .08, .015, mail); rabat.rotation.set(0, Math.PI / 4, Math.PI); rabat.scale.z = .05;
  const tampon = new THREE.Mesh(new THREE.PlaneGeometry(.34, .1), new THREE.MeshBasicMaterial({ transparent: true, map: o.toile(340, 100, (g, w, h) => { g.strokeStyle = "#e2473b"; g.lineWidth = 9; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = "#e2473b"; g.textAlign = "center"; g.font = "900 70px 'Segoe UI Black', sans-serif"; g.fillText("URGENT", w / 2, 76); }) }));
  tampon.position.set(0, -.04, .03); tampon.rotation.z = -.12; mail.add(tampon);

  const leo = [lx, .33, -1.08]; o.jambes("debout", leo);
  return {
    leo,
    update(t, { etat }) {
      const a = t - etat.t, part = etat.nom === "parti", u = part ? easeInOut(clamp((a - .2) / 1.2)) : 0;
      ham.position.set(-.5 + Math.sin(t * 1.1) * .03 - u * .6, 1.25 + Math.sin(t * 1.7) * .04 + u * 3.2, -.85 - u * 1.5);
      ham.rotation.z = Math.sin(t * 1.3) * .12; mail.rotation.y = Math.sin(t * .9) * .35;
      barque.position.x = -2.6 - (part ? easeInOut(clamp((a - .8) / 3)) * 2.5 : 0); barque.position.y = -.3 + Math.sin(t * 1.2) * .02;
      const base = V(barque.position.x + .35, .45, -6.4), tip = V(-.7 - u * .6, 3.4 + u * 1.2, -2.8 - u * 1.5);
      canne.visible = true; placeSeg(canne, base, tip);
      placeSeg(fil, tip, V(ham.position.x, ham.position.y + .36, ham.position.z));
      reflets.forEach((r, i) => { r.scale.x = .8 + .3 * Math.sin(t * 1.5 + i); });
    },
    spots: { home: [.69, 1.84, -.68], near: [.45, 1.66, -.3] },
    desk: { hA: [.34, .6, .1], hB: [-.34, .6, .1], pA: [1, -.1, -.6], pB: [-1, -.1, -.6] },
    type: { hA: [.1, .9, .36], hB: [-.1, .9, .36], pA: [1, -.8, 0], pB: [-1, -.8, 0], head: [.2, 0, 0] },
    shots: {
      // large : Léo, l'hameçon à côté de lui, la canne qui file vers la barque
      ponton: (C, h) => ({ p0: V(h.x + .2, h.y + .1, h.z + 5.7), p1: V(h.x + .2, h.y + .05, h.z + 5.3), c0: V(h.x + .06, h.y - .2, h.z - .8), c1: V(h.x + .06, h.y - .2, h.z - .8) }),
    },
    poses: {},
  };
}
