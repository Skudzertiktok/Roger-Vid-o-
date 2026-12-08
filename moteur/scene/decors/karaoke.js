// Décor « karaoke » (épisode 23, humour) : la petite scène d'un karaoké, la nuit. Monsieur Test hurle au téléphone.
// États : "" le téléphone hurle · "calme" : il a raccroché · "micros" : quatorze micros bien rangés · "famille" : la famille Test est dans la salle,
// de dos, avec « 1 », « 2 » et « TEST » sur les maillots ; chacun lève la main quand Léo l'appelle.
import outils from "./_outils.js";

export default function karaoke(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, rnd, lerp, clamp, easeOut, backOut, placeSeg, head, arms, tl } = k;
  const o = outils(k), lx = -.12, by = .9;
  scene.background = new THREE.Color("#171235");
  scene.fog = new THREE.Fog("#1d1742", 8, 22);
  renderer.toneMappingExposure = 1.14;
  scene.add(new THREE.HemisphereLight("#dcd6ff", "#6a4f86", 1.4));
  o.soleil("#ffe9d0", 2.2, [-1.6, 3.4, 2.6], [-.1, 1, -1], { champ: 2.8 });
  const face = new THREE.DirectionalLight("#ffe8d8", .95); face.position.set(1.4, 1.9, 4); scene.add(face);
  const rose = o.lampe("#ff5fa8", 3.2, 4.5, [-1.5, 2.3, -.9]), cyan = o.lampe("#46d9ff", 3.2, 4.5, [1.4, 2.2, -.9]);

  // la scène : plancher, rideau bleu nuit semé de paillettes, estrade
  mesh(new THREE.PlaneGeometry(14, 10), "#5a3f86", 0, 0, 1.6, scene).rotation.x = -Math.PI / 2; for (let i = 0; i < 12; i++) mesh(box(14, .006, .012), "#2d2149", 0, .004, -1.7 + i * .4, scene).castShadow = false;
  const rid = [mat("#1b74a8", { side: THREE.DoubleSide }), mat("#155f8f", { side: THREE.DoubleSide })]; for (let i = 0; i < 26; i++) { const p = mesh(o.cyl(.11, .13, 3.5, 7), rid[i % 2], -2.6 + i * .21, 1.75, -2.05 + (i % 2) * .05, scene); p.scale.z = .6; }
  const NP = 130, pail = new THREE.InstancedMesh(new THREE.PlaneGeometry(.026, .026), o.lum("#ffffff"), NP), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = V(0, 0, 0), SS = V(1, 1, 1); pail.frustumCulled = false; scene.add(pail);
  const dp = Array.from({ length: NP }, (_, i) => { pail.setColorAt(i, new THREE.Color(["#fff3c9", "#9fe8ff", "#ffc2e0", "#ffffff"][i % 4])); return [-1.9 + rnd() * 3.6, .3 + rnd() * 2.8, -1.9 + rnd() * .03, rnd() * 6.28, .5 + rnd()]; });

  // l'enseigne en ampoules
  const neon = o.groupe(-.36, 3.02, -1.82); const nt = new THREE.Mesh(new THREE.PlaneGeometry(1.5, .4), new THREE.MeshBasicMaterial({ transparent: true, map: o.toile(1500, 400, (g, w, h) => { g.textAlign = "center"; g.font = "900 250px 'Segoe UI Black', sans-serif"; g.shadowColor = "#ff4f9e"; g.shadowBlur = 46; g.fillStyle = "#ff7fbb"; for (let i = 0; i < 3; i++) g.fillText("KARAOKÉ", w / 2, 290); g.shadowBlur = 0; g.fillStyle = "#fff0f7"; g.fillText("KARAOKÉ", w / 2, 290); }) })); neon.add(nt);

  // la boule à facettes et ses points de lumière
  const boule = o.groupe(.98, 2.62, -1.2); mesh(o.cyl(.008, .008, .9, 5), "#c9cfdd", 0, .6, 0, boule); const bo = mesh(new THREE.IcosahedronGeometry(.19, 3), mat("#dfe6ff", { metalness: .75, roughness: .18, emissive: "#8fa6ff", emissiveIntensity: .35 }), 0, 0, 0, boule);
  const NT = 46, taches = new THREE.InstancedMesh(new THREE.CircleGeometry(.05, 8), o.lum("#ffffff", { transparent: true, opacity: .34, depthWrite: false }), NT); taches.frustumCulled = false; scene.add(taches); const dt = Array.from({ length: NT }, (_, i) => { taches.setColorAt(i, new THREE.Color(["#ff9fd0", "#9fe8ff", "#fff3c9"][i % 3])); return [rnd() * 6, .2 + rnd() * 2.9, .6 + rnd() * 1.1]; });
  // projecteurs : deux faisceaux
  const faisceau = (x, c, vers) => { const g = new THREE.Mesh(new THREE.ConeGeometry(.55, 3.3, 18, 1, true), o.lum(c, { transparent: true, opacity: .1, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); const p = o.groupe(x, 3.25, -1.5); g.position.y = -1.65; p.add(g); p.userData.v = vers; mesh(o.cyl(.1, .14, .2, 10), "#2a2438", 0, 0, 0, p); return p; };
  const f1 = faisceau(-1.15, "#ff6fb4", .3), f2 = faisceau(1.15, "#58dcff", -.3);

  // la table de mixage : plateau, boutons lumineux, micros
  mesh(box(1.9, .06, .62), "#6a54a8", -.1, by - .03, -.42, scene); mesh(box(1.84, by - .08, .05), "#4d3b82", -.1, (by - .08) / 2, -.14, scene);
  for (const x of [-1.03, .83]) mesh(box(.04, by, .64), "#c9cfdd", x, by / 2, -.42, scene); const ba = mesh(box(1.82, .02, .02), o.lum("#ff7fbb"), -.1, by - .085, -.105, scene); ba.castShadow = false;
  const fa = new THREE.Mesh(new THREE.PlaneGeometry(1.3, .42), new THREE.MeshBasicMaterial({ transparent: true, map: o.toile(1300, 420, (g, w, h) => { const c = ["#ff7fbb", "#58dcff", "#ffd23f", "#5ce1b9"]; for (let i = 0; i < 13; i++) { const n = 2 + (i * 5) % 6; for (let j = 0; j < n; j++) { g.fillStyle = c[j > 4 ? 0 : j > 2 ? 2 : 3]; g.fillRect(30 + i * 96, 370 - j * 56, 74, 40); } } }) })); fa.position.set(-.1, .42, -.11); scene.add(fa);
  const bout = Array.from({ length: 12 }, (_, i) => { const m = new THREE.Mesh(o.cyl(.02, .022, .022, 10), o.lum(["#ff7fbb", "#58dcff", "#ffd23f", "#5ce1b9"][i % 4])); m.position.set(.16 + (i % 6) * .085, by + .012, -.3 - Math.floor(i / 6) * .1); scene.add(m); return m; });

  // micros : sur pied, devant lui ; et les quatorze de la commande
  const tete = mat("#c9cfdd", { metalness: .55, roughness: .35 }), noir = mat("#2a2438", { roughness: .5 });
  const micro = (parent, s = 1, bague = "#ff7fbb", corps = noir) => { const g = o.groupe(0, 0, 0, parent); mesh(o.cyl(.026, .018, .15, 9), corps, 0, .075, 0, g); mesh(o.cyl(.03, .03, .014, 9), bague, 0, .155, 0, g); mesh(o.ico(.038, 1), tete, 0, .19, 0, g); g.scale.setScalar(s); return g; };
  const pied = o.groupe(.3, by, -.5); mesh(o.cyl(.08, .09, .02, 12), noir, 0, .01, 0, pied); mesh(o.cyl(.011, .011, .5, 6), "#c9cfdd", 0, .25, 0, pied); const mp = micro(pied, 1.15); mp.position.set(0, .49, 0); mp.rotation.set(-.35, 0, .45);
  const rang = o.groupe(-.17, by, -.34); const M14 = Array.from({ length: 14 }, (_, i) => { const g = micro(rang, 1.3, "#fffaf0", ["#ff5fa8", "#ffd23f", "#2fc7a0"][i % 3]); g.position.set(-.465 + (i % 7) * .155, .012, i < 7 ? -.12 : .05); return g; });
  const eti = new THREE.Mesh(new THREE.PlaneGeometry(.62, .16), new THREE.MeshBasicMaterial({ map: o.toile(930, 240, (g, w, h) => { g.fillStyle = "#fffaf0"; g.fillRect(0, 0, w, h); g.fillStyle = "#1b1320"; g.textAlign = "center"; g.font = "900 150px 'Segoe UI Black', sans-serif"; g.fillText("POUR M. TEST", w / 2, 172, w - 50); }) })); eti.position.set(0, -.12, .25); rang.add(eti); mesh(box(1.16, .02, .4), "#fffaf0", 0, .005, -.02, rang);

  // Léo : lunettes de star (relevées, puis baissées pour la scène), téléphone qui hurle
  const lun = o.groupe(0, 0, 0, head), et = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .038 : .082; et[i ? "lineTo" : "moveTo"](Math.cos(a) * r, -Math.sin(a) * r); }
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.ExtrudeGeometry(et, { depth: .014, bevelEnabled: false }), mat("#ff4f9e", { roughness: .35 })); m.position.set(s * .088, 0, 0); m.castShadow = true; lun.add(m); const i2 = new THREE.Mesh(new THREE.ShapeGeometry(et), o.lum("#2a1440")); i2.scale.setScalar(.66); i2.position.set(s * .088, 0, .0155); lun.add(i2); const b = mesh(box(.012, .012, .2), "#ff4f9e", s * .175, .01, -.1, lun); b.rotation.y = s * .06; } mesh(box(.05, .014, .014), "#ff4f9e", 0, .012, .008, lun);
  const tel = o.groupe(0, .05, .03, arms[1].hand); tel.scale.setScalar(1.55); mesh(box(.095, .18, .014), "#1b1320", 0, .04, 0, tel); const te = new THREE.Mesh(new THREE.PlaneGeometry(.084, .164), new THREE.MeshBasicMaterial({ map: o.toile(168, 328, (g, w, h) => { g.fillStyle = "#e2473b"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "900 50px 'Segoe UI Black', sans-serif"; g.fillText("M.", w / 2, 130); g.fillText("TEST", w / 2, 190); }) })); te.position.set(0, .04, .0085); tel.add(te);
  const cri = Array.from({ length: 7 }, (_, i) => { const m = new THREE.Mesh(box(.016, .1, .008), o.lum(i % 2 ? "#ffd23f" : "#ff6a5a")); tel.add(m); return m; });

  // la famille Test, de dos : 1, 2, TEST (elle lit de gauche à droite)
  const salle = o.groupe(0, 0, 0), gens = [["1", -.345, .78, "#e2473b", "#f2d08a", .95], ["2", -.065, .78, "#e2473b", "#f2d08a", .95], ["TEST", .245, 1.02, "#12b76a", "#4a3226", 1.08]].map(([txt, x, y, c, ch, s]) => {
    const g = o.groupe(x, y, 1.02, salle); const b = mesh(o.cyl(.13, .15, .42, 8), c, 0, -.1, 0, g); b.scale.z = .7; mesh(o.cyl(.045, .05, .07, 7), "#f2bf98", 0, .14, 0, g); mesh(o.ico(.115, 1), "#f2bf98", 0, .25, 0, g); const cc = mesh(o.ico(.123, 1), ch, 0, .275, .012, g); cc.scale.set(1.02, .96, 1);
    const d = new THREE.Mesh(new THREE.PlaneGeometry(txt.length > 1 ? .27 : .2, .16), new THREE.MeshBasicMaterial({ transparent: true, map: o.toile(txt.length > 1 ? 540 : 400, 320, (q, w, h) => { q.fillStyle = "#fff"; q.textAlign = "center"; q.font = `900 ${txt.length > 1 ? 190 : 300}px 'Segoe UI Black', sans-serif`; q.fillText(txt, w / 2, txt.length > 1 ? 226 : 270); }) })); d.position.set(0, -.02, .112); g.add(d);
    const bras = mesh(o.cyl(.034, .03, 1, 6), c, 0, 0, 0, g), main = mesh(o.ico(.04, 0), "#f2bf98", 0, 0, 0, g); g.scale.setScalar(s); return { g, bras, main, cote: txt === "TEST" ? 1 : -1 };
  });
  // chacun lève la main quand Léo l'appelle
  const ev = (tl.decor || []).find(e => e.etat === "famille"), rep = ev && tl.lines.find(l => l.start > ev.t - .3 && /Deux.*Test/i.test(l.text)), mots = rep ? rep.words.map(w => rep.start + w.start) : [];

  const leo = [lx, .36, -1.1]; o.jambes("debout", leo);
  return {
    leo, nuit: true,
    update(t, { etat, pose }) {
      const n = etat.nom, a = t - etat.t, fam = n === "famille";
      bo.rotation.y = t * .8; taches.visible = true;
      dt.forEach(([x, y, v], i) => { const u = ((x + t * v * .5) % 5.2) - 2.6; P.set(u, y, -1.86); SS.setScalar(.7 + .3 * Math.sin(t * 2 + i)); M.compose(P, Q.identity(), SS); taches.setMatrixAt(i, M); }); taches.instanceMatrix.needsUpdate = true;
      dp.forEach(([x, y, z, f, v], i) => { const s = Math.max(.08, Math.sin(t * 2.4 * v + f)); E.set(0, 0, f); Q.setFromEuler(E); P.set(x, y, z + .06); SS.setScalar(s); M.compose(P, Q, SS); pail.setMatrixAt(i, M); }); pail.instanceMatrix.needsUpdate = true;
      f1.rotation.z = fam ? .33 : .1 + Math.sin(t * .9) * .22; f2.rotation.z = fam ? -.36 : -.1 + Math.sin(t * .8 + 2) * .22; nt.material.color.setScalar(.92 + .08 * Math.sin(t * 8)); bout.forEach((b, i) => { b.scale.y = 1 + .6 * Math.max(0, Math.sin(t * 6 + i * 1.3)); });
      rose.intensity = 3.2 + Math.sin(t * 3.3) * .5; cyan.intensity = 3.2 + Math.sin(t * 2.9 + 1) * .5;
      // le téléphone hurle et tremble
      const tv = (pose.tel || 0) > .5, h = tv && n === ""; tel.visible = tv; tel.position.x = h ? Math.sin(t * 61) * .006 : 0; tel.rotation.set(.05, -.15, h ? Math.sin(t * 47) * .07 : 0);
      cri.forEach((c, i) => { const an = -1.75 + i * .42, r = .15 + (h ? .035 * Math.abs(Math.sin(t * 17 + i * 2)) : 0); c.visible = h; c.position.set(Math.sin(an) * r, .05 + Math.cos(an) * r * 1.15, .01); c.rotation.z = -an; c.scale.y = .7 + .5 * Math.abs(Math.sin(t * 15 + i)); });
      // les lunettes : sur les cheveux, puis sur le nez
      const b = fam ? easeOut(clamp((a + .1) / .25)) : 0; lun.position.set(0, lerp(.2, .035, b), lerp(.165, .205, b)); lun.rotation.x = lerp(-.62, 0, b);
      rang.visible = n === "micros"; M14.forEach((m, i) => { m.scale.setScalar(1.3 * Math.max(.01, n === "micros" ? backOut(clamp((a - i * .035) / .22)) : 1)); });
      pied.position.set(fam ? -.2 : .3, by, -.5); mp.rotation.z = fam ? .25 : .45;
      salle.visible = fam; if (fam) gens.forEach((p, i) => { const u = easeOut(clamp((t - (mots[i] ?? 1e9) - .06) / .2)), s = p.cote, S = V(s * .13, .06, 0), T = V(s * lerp(.17, .16, u), lerp(-.2, .46, u), .03); placeSeg(p.bras, S, T); p.main.position.copy(T); p.g.position.y = (i < 2 ? .78 : 1.02) + u * .03 + Math.abs(Math.sin(t * 5 + i)) * .006; });
    },
    surf: { x0: -1.04, x1: .84, z0: -.72, z1: -.12, y: by + .006 },
    spots: { home: [.57, 1.86, -.7], near: [.34, 1.66, -.32] },
    shots: {
      // ouverture : le téléphone qui hurle, l'enseigne, sous le titre
      leo_hook: (C, H) => ({ p0: V(H.x + .1, H.y + .16, H.z + 3.2), p1: V(H.x + .06, H.y + .1, H.z + 2.75), c0: V(H.x - .07, H.y - .04, H.z), c1: V(H.x - .07, H.y - .08, H.z) }),
      // la salle : la famille de dos, « 1 », « 2 », « TEST », et Léo sur scène
      salle: (C, H) => ({ p0: V(-.02, 1.5, 3.35), p1: V(-.02, 1.48, 3.05), c0: V(-.03, 1.38, -.6), c1: V(-.03, 1.37, -.6) }),
      // les quatorze micros
      quatorze: (C, H) => ({ p0: V(H.x - .1, H.y + .12, H.z + 3.2), p1: V(H.x - .1, H.y + .08, H.z + 2.95), c0: V(H.x - .17, H.y - .28, H.z), c1: V(H.x - .16, H.y - .3, H.z) }),
    },
    desk: { hA: [.28, .68, .44], hB: [-.28, .68, .42], pA: [1, -.5, -.3], pB: [-1, -.5, -.3] },
    type: { hA: [.1, .7, .5], hB: [-.12, .7, .5], pA: [1, -.8, 0], pB: [-1, -.8, 0], head: [.22, -.06, 0], lean: .12 },
    poses: {
      // ouverture : le téléphone à bout de bras, une main sur l'oreille
      hurle: { hA: [.235, 1.4, .06], pA: [1, -.4, .5], hB: [-.46, 1.2, .22], pB: [-1, -.9, -.1], head: [.02, .24, .1], lookC: 0, brow: .4, browY: .018, plisse: .75, o: .55, shake: .2, tel: 1 },
      // il montre le téléphone à Claude
      montreTel: { hB: [-.2, 1.13, .36], pB: [-1, -1, 0], hA: [.3, .9, .4], pA: [1, -1, -.2], head: [0, .05, 0], lookC: .45, brow: .32, browY: .02, o: .4, yeux: .2, tel: 1 },
      // sur scène : le micro tout près, l'autre main tendue vers la salle
      chante: { hB: [-.1, 1.2, .3], pB: [-1, -1, .2], hA: [.42, 1.28, .34], pA: [1, -1, -.2], head: [-.02, 0, .03], lookC: 0, brow: -.2, browY: .02, smile: .3 },
    },
    cles: ["tel"],
  };
}
