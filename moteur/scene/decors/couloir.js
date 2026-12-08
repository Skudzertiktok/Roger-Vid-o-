// Décor « couloir » (épisode 24, technique) : un couloir d'hôtel, la nuit. Chaque porte est une page du site : derrière, un mur de briques, « 404 ».
// États : "" porte BOUTIQUE · "contact" : porte CONTACT, Léo s'est cogné · "ouvert" : la boutique est revenue, en pleine lumière ·
// "lecteur" : la porte « Conditions générales » s'ouvre sur le client le plus patient.
import outils from "./_outils.js";

export default function couloir(k) {
  const { THREE, scene, renderer, mat, mesh, box, V, rnd, lerp, clamp, easeOut, easeInOut, placeSeg, head, leo: corps, tl } = k;
  const o = outils(k), lx = -.02, Z = -2.1, HP = 2.16;
  scene.background = new THREE.Color("#1b3346");
  scene.fog = new THREE.Fog("#20394d", 8, 20);
  renderer.toneMappingExposure = 1.12;
  scene.add(new THREE.HemisphereLight("#ffeeda", "#7a4b46", 1.25));
  o.soleil("#ffe2b8", 1.9, [-1.5, 3.1, 2.4], [-.1, 1, -1.2], { champ: 2.7 });
  const face = new THREE.DirectionalLight("#ffe9d6", .8); face.position.set(1.5, 1.9, 4); scene.add(face);

  // ---------- le couloir : papier peint, boiserie, tapis à losanges ----------
  const D1 = { x: -.72, l: .86 }, D3 = { x: .86, l: .74 }, trous = [D1, D3].map(d => [d.x - d.l / 2, d.x + d.l / 2]);
  const papier = new THREE.MeshStandardMaterial({ roughness: .95, map: (() => { const tx = o.toile(256, 256, (g, w, h) => { g.fillStyle = "#23677f"; g.fillRect(0, 0, w, h); g.fillStyle = "#2c7690"; for (let i = 0; i < 4; i++) g.fillRect(i * 64, 0, 32, h); g.fillStyle = "#e0b45c"; for (const [x, y] of [[48, 60], [176, 188]]) { g.beginPath(); g.moveTo(x, y - 24); g.quadraticCurveTo(x + 6, y - 6, x + 20, y); g.quadraticCurveTo(x + 6, y + 6, x, y + 24); g.quadraticCurveTo(x - 6, y + 6, x - 20, y); g.quadraticCurveTo(x - 6, y - 6, x, y - 24); g.fill(); } }); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; return tx; })() });
  const pan = (x0, x1, y0, y1) => { const g = new THREE.PlaneGeometry(x1 - x0, y1 - y0), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (x0 + uv.getX(i) * (x1 - x0)) * 1.7, (y0 + uv.getY(i) * (y1 - y0)) * 1.7); const m = new THREE.Mesh(g, papier); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, Z); m.receiveShadow = true; scene.add(m); };
  const bords = [-3, ...trous.flat(), 3]; for (let i = 0; i < bords.length; i += 2) { pan(bords[i], bords[i + 1], .9, 3.3); const w = bords[i + 1] - bords[i], x = (bords[i] + bords[i + 1]) / 2; mesh(box(w, .9, .04), "#f3e6cd", x, .45, Z, scene); mesh(box(w, .05, .07), "#ffffff", x, .92, Z + .02, scene); mesh(box(w, .12, .06), "#d8c49f", x, .06, Z + .02, scene); }
  for (const [a, b] of trous) pan(a, b, HP, 3.3);
  const cote = mesh(new THREE.PlaneGeometry(9, 3.3), "#1f5c73", -1.85, 1.65, 2.4, scene); cote.rotation.y = Math.PI / 2;
  const tapis = new THREE.Mesh(new THREE.PlaneGeometry(12, 8), new THREE.MeshStandardMaterial({ roughness: 1, map: (() => { const tx = o.toile(256, 256, (g, w, h) => { g.fillStyle = "#b3303c"; g.fillRect(0, 0, w, h); const l = (r, c) => { g.fillStyle = c; for (const [x, y] of [[128, 128], [0, 0], [256, 0], [0, 256], [256, 256]]) { g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.fill(); } }; l(104, "#f2a24a"); l(80, "#7d1f2e"); l(44, "#f2a24a"); l(26, "#b3303c"); }); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(15, 10); return tx; })() })); tapis.rotation.x = -Math.PI / 2; tapis.position.set(0, 0, Z + 4); tapis.receiveShadow = true; scene.add(tapis);

  // encadrements de porte, appliques
  const cadre = ({ x, l }) => { for (const s of [-1, 1]) mesh(box(.09, HP + .06, .12), "#f7ecd6", x + s * (l / 2 + .03), HP / 2 + .03, Z + .02, scene); mesh(box(l + .22, .11, .14), "#f7ecd6", x, HP + .05, Z + .02, scene); mesh(box(l + .28, .035, .18), "#e0b45c", x, HP + .12, Z + .02, scene); };
  cadre(D1); cadre(D3);
  const ap = o.groupe(.12, 1.98, Z + .08); mesh(box(.07, .16, .03), "#e0b45c", 0, 0, 0, ap); const ab = new THREE.Mesh(new THREE.SphereGeometry(.085, 12, 8), new THREE.MeshStandardMaterial({ color: "#ffe2a8", emissive: "#ffb35c", emissiveIntensity: .9, flatShading: true })); ab.position.set(0, .13, .07); ap.add(ab); mesh(o.cyl(.05, .035, .03, 10), "#e0b45c", 0, .045, .07, ap); o.lampe("#ffc27a", 1.7, 2.6, [.12, 2.12, Z + .3]);

  // ---------- porte de gauche : le mur de briques, ou la boutique ----------
  const battant = (d, coul, sens) => { const g = o.groupe(d.x - sens * d.l / 2, 0, Z + .03), c = o.groupe(sens * d.l / 2, 0, 0, g); mesh(box(d.l - .02, HP - .02, .05), coul, 0, HP / 2, 0, c); for (const y of [.55, 1.5]) { const p = mesh(box(d.l * .68, y > 1 ? .78 : .62, .02), "#a5405a", 0, y, .026, c); p.castShadow = false; } mesh(o.ico(.034, 1), mat("#e0b45c", { metalness: .5, roughness: .3 }), sens * d.l * .39, 1.02, .07, c); mesh(box(.04, .14, .012), "#c9973e", sens * d.l * .39, 1.02, .03, c); return { g, c }; };
  const b1 = battant(D1, "#8a2f48", 1); b1.g.rotation.y = -1.82;
  const murB = o.groupe(D1.x, 0, Z - .1); mesh(box(D1.l, HP, .04), "#d9cbb8", 0, HP / 2, -.03, murB); const cb = ["#b5533c", "#c4614a", "#a84a36", "#cc6d52", "#b95a42"];
  for (let j = 0; j < 18; j++) for (let i = -1; i < 5; i++) { const w = .2, x = -D1.l / 2 + i * .212 + (j % 2 ? .106 : 0) + w / 2, a = Math.max(x - w / 2, -D1.l / 2), b = Math.min(x + w / 2, D1.l / 2); if (b - a < .02) continue; mesh(box(b - a, .105, .05), cb[(i * 3 + j * 7 + 9) % 5], (a + b) / 2, .062 + j * .119, rnd() * .012, murB); }
  const graff = txt => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.8, .8), new THREE.MeshBasicMaterial({ transparent: true, map: o.toile(800, 800, (g, w, h) => { g.textAlign = "center"; g.fillStyle = "#fffaf0"; g.font = "900 330px 'Segoe UI Black', sans-serif"; g.fillText("404", w / 2, 420, w - 40); g.font = "900 104px 'Segoe UI Black', sans-serif"; g.fillText(txt, w / 2, 150, w - 60); g.font = "900 74px 'Segoe UI Black', sans-serif"; g.fillText("introuvable", w / 2, 540); }) })); m.position.set(-.03, 1.46, .045); murB.add(m); return m; };
  const gBou = graff("BOUTIQUE"), gCon = graff("CONTACT");
  // la boutique revenue : étagères colorées, lumière
  const bou = o.groupe(D1.x, 0, Z - .06); mesh(box(2.2, 3, .05), "#f7b955", 0, 1.5, -1.5, bou); for (const s of [-1, 1]) mesh(box(.05, 3, 1.5), "#f0a94a", s * 1.0, 1.5, -.75, bou); const pb = mesh(new THREE.PlaneGeometry(2.1, 1.5), "#e6b36a", 0, .005, -.75, bou); pb.rotation.x = -Math.PI / 2;
  for (const y of [.62, 1.12, 1.62]) { mesh(box(1.8, .035, .3), "#fffaf0", 0, y, -1.3, bou); for (let i = 0; i < 8; i++) { const c = ["#7b4fe0", "#e2473b", "#2fc7a0", "#f2843f", "#3fa4e6"][(i * 2 + Math.round(y * 4)) % 5], h = .14 + ((i * 7) % 5) * .035; i % 3 ? mesh(box(.14, h, .14), c, -.78 + i * .22, y + .02 + h / 2, -1.28, bou) : mesh(o.cyl(.06, .07, h, 9), c, -.78 + i * .22, y + .02 + h / 2, -1.28, bou); } }
  const ouv = new THREE.Mesh(new THREE.PlaneGeometry(.66, .24), new THREE.MeshBasicMaterial({ map: o.toile(660, 240, (g, w, h) => { g.fillStyle = "#12b76a"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "900 124px 'Segoe UI Black', sans-serif"; g.fillText("BOUTIQUE", w / 2, 162, w - 40); }) })); ouv.position.set(-.04, 1.86, -.3); bou.add(ouv); const lb = o.lampe("#ffdf9a", 0, 4, [D1.x, 1.8, Z - .5]);
  const ray = o.rayon([D1.x - .4, 2.1, Z], [D1.x + .4, 2.1, Z], [D1.x + .95, .02, Z + 1.7], [D1.x - .5, .02, Z + 1.7], "#ffe3a0", .16);

  // ---------- porte de droite : « Conditions générales », fermée, de la lumière dessous ----------
  const b3 = battant(D3, "#8a2f48", -1), pl = new THREE.Mesh(new THREE.PlaneGeometry(.56, .22), new THREE.MeshStandardMaterial({ roughness: .5, metalness: .2, map: o.toile(1120, 440, (g, w, h) => { g.fillStyle = "#e0b45c"; g.fillRect(0, 0, w, h); g.strokeStyle = "#6b4a1e"; g.lineWidth = 18; g.strokeRect(20, 20, w - 40, h - 40); g.fillStyle = "#3a2612"; g.textAlign = "center"; g.font = "900 150px 'Segoe UI Black', sans-serif"; g.fillText("CONDITIONS", w / 2, 200, w - 100); g.fillText("GÉNÉRALES", w / 2, 350, w - 100); }) })); pl.position.set(0, 1.62, .042); b3.c.add(pl);
  const fente = new THREE.Mesh(box(D3.l - .02, .05, .02), o.lum("#ffd98a")); fente.position.set(D3.x, .025, Z + .07); scene.add(fente); const fent2 = new THREE.Mesh(box(.024, HP - .04, .02), o.lum("#ffd98a")); fent2.position.set(D3.x - D3.l / 2 + .012, HP / 2, Z + .07); scene.add(fent2);
  const halo = o.rayon([D3.x - .35, .012, Z + .08], [D3.x + .35, .012, Z + .08], [D3.x + .56, .012, Z + .95], [D3.x - .56, .012, Z + .95], "#ffc968", .5), halo2 = o.rayon([D3.x - D3.l / 2 + .01, .03, Z + .075], [D3.x - D3.l / 2 + .01, HP - .03, Z + .075], [D3.x - D3.l / 2 - .2, HP - .25, Z + .16], [D3.x - D3.l / 2 - .2, .1, Z + .16], "#ffc968", .22);
  const lf = o.lampe("#ffc46b", 1.1, 1.6, [D3.x, .16, Z + .3]);
  const toileA = (x, y, s, parent = scene) => { const p = []; for (let r = 1; r <= 4; r++) for (let i = 0; i < 4; i++) { const a = -Math.PI / 2 + i * .393, b = a + .393, q = r * .075; p.push(Math.cos(a) * q * s, Math.sin(a) * q, 0, Math.cos(b) * q * s, Math.sin(b) * q, 0); } for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * .393; p.push(0, 0, 0, Math.cos(a) * .32 * s, Math.sin(a) * .32, 0); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: "#ffffff", transparent: true, opacity: .75 })); m.position.set(x, y, 0); parent.add(m); return m; };
  toileA(D3.x - D3.l / 2, HP, 1).position.z = Z + .11; toileA(D3.x + D3.l / 2, HP, -1).position.z = Z + .11;

  // ---------- derrière : le client le plus patient ----------
  const sal = o.groupe(D3.x, 0, Z - .06); mesh(box(1.9, 2.9, .05), "#6b3d5c", 0, 1.45, -1.75, sal); for (const s of [-1, 1]) mesh(box(.05, 2.9, 1.75), "#5c3450", s * .93, 1.45, -.88, sal); const ps = mesh(new THREE.PlaneGeometry(1.9, 1.75), "#7a4a3a", 0, .004, -.88, sal); ps.rotation.x = -Math.PI / 2;
  const fau = mat("#2b8a6f"); mesh(box(.72, .2, .6), fau, 0, .34, -1.2, sal); mesh(box(.76, .95, .16), fau, 0, .75, -1.48, sal); for (const s of [-1, 1]) mesh(box(.13, .34, .6), fau, s * .4, .52, -1.2, sal);
  const ls = o.lampe("#ffc37a", 0, 3.2, [D3.x - .25, 1.75, Z - .75]), os = mat("#fbf3df", { roughness: .7 }), sk = o.groupe(0, 0, -1.12, sal);
  const seg = (a, b, r = .022) => { placeSeg(mesh(o.cyl(r, r, 1, 6), os, 0, 0, 0, sk), V(...a), V(...b)); for (const p of [a, b]) mesh(o.ico(r * 1.5, 0), os, ...p, sk); };
  seg([0, .5, -.1], [0, 1.02, -.08], .026); for (let i = 0; i < 4; i++) { const r = mesh(new THREE.TorusGeometry(.125 - i * .013, .013, 5, 14), os, 0, .95 - i * .075, -.04, sk); r.rotation.x = Math.PI / 2; r.scale.y = .72; } mesh(box(.22, .07, .12), os, 0, .5, -.08, sk); seg([-.17, 1.0, -.06], [.17, 1.0, -.06], .018);
  for (const s of [-1, 1]) { seg([s * .17, 1.0, -.06], [s * .27, .76, .06]); seg([s * .27, .76, .06], [s * .15, .86, .27]); seg([s * .08, .49, -.04], [s * .13, .5, .36]); seg([s * .13, .5, .36], [s * .13, .06, .4]); mesh(box(.07, .04, .17), os, s * .13, .03, .46, sk); for (let i = 0; i < 3; i++) mesh(box(.012, .012, .05), os, s * (.13 - i * .018), .865 + i * .004, .3, sk); }
  const cr = o.groupe(0, 1.17, -.03, sk); const c1 = mesh(o.ico(.125, 1), os, 0, .02, 0, cr); c1.scale.set(.95, 1.02, 1); mesh(box(.125, .06, .1), os, 0, -.105, .04, cr); for (let i = 0; i < 5; i++) mesh(box(.014, .022, .008), "#ffffff", -.044 + i * .022, -.084, .093, cr); mesh(box(.12, .006, .006), o.lum("#3a2a2a"), 0, -.099, .095, cr);
  for (const s of [-1, 1]) { const y = new THREE.Mesh(o.ico(.034, 1), o.lum("#2a1c24")); y.position.set(s * .046, .016, .098); y.scale.z = .5; cr.add(y); const l = mesh(new THREE.TorusGeometry(.046, .006, 5, 16), mat("#e2473b"), s * .05, .012, .128, cr); l.castShadow = false; } mesh(box(.02, .006, .006), "#e2473b", 0, .016, .13, cr); const nz = new THREE.Mesh(new THREE.ConeGeometry(.014, .026, 3), o.lum("#2a1c24")); nz.position.set(0, -.034, .118); cr.add(nz);
  toileA(-.02, .1, 1, cr).position.z = .02;
  // le rouleau de papier : dans ses mains, puis par terre, jusque dans le couloir
  const tp = o.toile(300, 1200, (g, w, h) => { g.fillStyle = "#fffdf4"; g.fillRect(0, 0, w, h); g.fillStyle = "#b9b2c6"; for (let y = 24; y < h - 10; y += 22) g.fillRect(26, y, w - 52 - ((y * 7) % 90), 8); }), pm = new THREE.MeshStandardMaterial({ map: tp, side: THREE.DoubleSide, roughness: .95, emissive: "#ffffff", emissiveMap: tp, emissiveIntensity: .3 });
  const pts = [V(0, 1.0, .27), V(0, .84, .33), V(0, .6, .4), V(0, .3, .52), V(0, .06, .62), V(.01, .012, .8), V(.05, .012, 1.15), V(.1, .012, 1.55), V(.04, .012, 2.1), V(-.05, .012, 2.6)], cu = new THREE.CatmullRomCurve3(pts), n = 44, pos = [], uv = [], idx = [];
  for (let i = 0; i <= n; i++) { const p = cu.getPoint(i / n); for (const s of [-1, 1]) { pos.push(p.x + s * .125, p.y, p.z); uv.push(s > 0 ? 1 : 0, 1 - i / n); } if (i < n) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const gp = new THREE.BufferGeometry(); gp.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); gp.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); gp.setIndex(idx); gp.computeVertexNormals(); const rub = new THREE.Mesh(gp, pm); rub.castShadow = rub.receiveShadow = true; sk.add(rub);
  const p2 = new THREE.Mesh(new THREE.PlaneGeometry(.25, .12), new THREE.MeshBasicMaterial({ map: o.toile(500, 240, (g, w, h) => { g.fillStyle = "#7b4fe0"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "900 150px 'Segoe UI Black', sans-serif"; g.fillText("PAGE 2", w / 2, 172, w - 40); }) })); p2.position.set(0, .72, .385); p2.rotation.x = -.3; sk.add(p2);

  // ---------- Léo en groom ; un pansement après le choc ; valises ----------
  const ch = o.groupe(.0, .255, .01, head); ch.rotation.set(-.06, 0, -.13); mesh(o.cyl(.125, .135, .11, 14), "#d8343f", 0, .045, 0, ch); mesh(o.cyl(.129, .129, .016, 14), "#f2c14e", 0, .092, 0, ch); mesh(o.cyl(.139, .139, .016, 14), "#f2c14e", 0, -.002, 0, ch); mesh(o.ico(.018, 1), "#f2c14e", 0, .108, 0, ch);
  for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) mesh(o.ico(.018, 1), mat("#f2c14e", { metalness: .4, roughness: .35 }), s * .075, .74 + i * .13, .238 - i * .004, corps); mesh(box(.13, .022, .12), "#f2c14e", s * .235, 1.155, 0, corps); }
  const pans = o.groupe(-.085, .12, .205, head); pans.rotation.set(-.15, -.35, 0); for (const a of [.75, -.75]) { const b = mesh(box(.095, .03, .01), "#ffffff", 0, 0, a > 0 ? 0 : .004, pans); b.rotation.z = a; }
  const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .018 : .042; st[i ? "lineTo" : "moveTo"](Math.cos(a) * r, -Math.sin(a) * r); } const etoiles = Array.from({ length: 5 }, () => { const m = new THREE.Mesh(new THREE.ShapeGeometry(st), o.lum("#ffd23f", { side: THREE.DoubleSide })); scene.add(m); return m; });
  const val = (x, y, z, w, h, d, c, ry) => { const g = o.groupe(x, y, z); g.rotation.y = ry; mesh(box(w, h, d), c, 0, h / 2, 0, g); for (const s of [-1, 1]) mesh(box(.035, h * 1.01, d * 1.02), "#5c3b25", s * w * .3, h / 2, 0, g).castShadow = false; const a = mesh(new THREE.TorusGeometry(.055, .011, 5, 12, Math.PI), "#5c3b25", 0, h, 0, g); a.castShadow = false; return g; };
  const valises = [val(.66, 0, -.62, .56, .36, .24, "#c98a4b", -.2), val(.7, .36, -.64, .42, .26, .2, "#2b8a8f", .12)];
  const tCho = (tl.decor || []).find(e => e.etat === "contact")?.t ?? 1e9;

  const leo = [lx, .33, -1.08]; o.jambes("debout", leo);
  return {
    leo, nuit: true,
    update(t, { etat }) {
      const nm = etat.nom, a = t - etat.t, ok = nm === "ouvert" || nm === "lecteur", le = nm === "lecteur";
      murB.visible = !ok; gBou.visible = nm !== "contact"; gCon.visible = nm === "contact"; bou.visible = ray.visible = ok; lb.intensity = ok ? 1.5 : 0; ray.material.opacity = ok ? .13 + .03 * Math.sin(t * 1.7) : 0;
      pans.visible = t > tCho + .05; etoiles.forEach((e, i) => { const u = t - tCho; e.visible = u > .1 && u < 2.1; if (!e.visible) return; const an = u * 4.2 + i * 1.2566; e.position.set(lx + Math.cos(an) * .29, 2.02 + Math.sin(an * 2) * .02, -1.06 + Math.sin(an) * .26); e.rotation.z = u * 3 + i; });
      // la porte « Conditions générales » : elle vibre un peu, puis s'ouvre vers nous
      const ou = le ? easeInOut(clamp(a / .55)) : 0; b3.g.rotation.y = ou * 1.75; sal.visible = le; ls.intensity = le ? 3.6 : 0; fente.visible = fent2.visible = halo.visible = halo2.visible = !le; halo.material.opacity = .62 * (.75 + .25 * Math.sin(t * 5.3) * Math.sin(t * 2.1)); const v = .75 + .25 * Math.sin(t * 5.3) * Math.sin(t * 2.1); fente.material.color.setRGB(1, .82 * v, .46 * v); lf.intensity = le ? .4 : 1.1 * v;
      const plan = (tl.shots.find(s => t >= s.t0 && t < s.t1) || {}).preset; valises.forEach(v2 => { v2.visible = plan !== "porte" && plan !== "lecteur"; });
      cr.rotation.set(.16 + Math.sin(t * .7) * .03, Math.sin(t * .9) * .12, Math.sin(t * .6) * .03);
    },
    spots: { home: [.69, 1.84, -.68], near: [.45, 1.66, -.3], gauche: [-.73, 1.84, -.68] },
    shots: {
      // ouverture : la porte ouverte sur le mur « 404 », sous le titre
      leo_hook: (C, h) => ({ p0: V(h.x + .04, h.y + .2, h.z + 3.35), p1: V(h.x + .01, h.y + .14, h.z + 2.95), c0: V(h.x - .22, h.y - .1, h.z), c1: V(h.x - .22, h.y - .13, h.z) }),
      // « aïe » : Léo et le mur, plus près
      mur: (C, h) => ({ p0: V(h.x - .12, h.y + .06, h.z + 2.5), p1: V(h.x - .14, h.y + .04, h.z + 2.3), c0: V(h.x - .22, h.y - .08, h.z), c1: V(h.x - .22, h.y - .08, h.z) }),
      // Léo et la porte « Conditions générales »
      porte: (C, h) => ({ p0: V(h.x + .42, h.y - .02, h.z + 3.5), p1: V(h.x + .5, h.y - .04, h.z + 3.1), c0: V(h.x + .42, h.y - .5, h.z - .5), c1: V(h.x + .5, h.y - .52, h.z - .5) }),
      // le lecteur
      lecteur: () => ({ p0: V(.78, 1.46, .2), p1: V(.83, 1.38, -.4), c0: V(D3.x, 1.2, -2.9), c1: V(D3.x, 1.12, -2.9) }),
    },
    desk: { hA: [.34, .6, .1], hB: [-.34, .6, .1], pA: [1, -.1, -.6], pB: [-1, -.1, -.6] },
    type: { hA: [.1, .9, .36], hB: [-.1, .9, .36], pA: [1, -.8, 0], pB: [-1, -.8, 0], head: [.2, 0, 0] },
    poses: {
      // ouverture : il montre le mur derrière la porte
      mur: { hB: [-.46, .93, .06], pB: [-1, -.4, -.3], hA: [.34, .6, .1], pA: [1, -.1, -.6], head: [.0, -.06, -.03], lookC: .1, brow: .38, browY: .026, yeux: .45, o: .7 },
      // il s'est cogné : la main sur le front
      aie: { hB: [-.12, 1.5, .18], pB: [-1, -.3, .7], hA: [.34, .6, .1], pA: [1, -.1, -.6], head: [.1, .05, .1], lookC: 0, brow: .42, browY: .004, plisse: 1, o: .5 },
      // la boutique est revenue : il la montre, ravi
      fier: { hB: [-.46, .98, .06], pB: [-1, -.4, -.3], hA: [.34, 1.5, .12], pA: [1, -.6, -.1], head: [-.06, -.04, .03], lookC: .1, brow: -.14, browY: .018, smile: 1, sway: .4 },
      // il montre la porte de droite
      cote: { hA: [.5, 1.16, .0], pA: [1, -.8, .1], hB: [-.34, .6, .1], pB: [-1, -.1, -.6], head: [0, .3, .02], lookC: .1, brow: .2, browY: .022, yeux: .25 },
    },
  };
}
