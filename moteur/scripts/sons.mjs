// Sons d'ambiance et bruitages de sons/*.wav, fabriqués par le code (aucun service extérieur, aucun droit d'auteur).
// Déterministe : un même nom donne toujours le même fichier. Format : 48 kHz, stéréo, 16 bits, -18 LUFS (comme les
// anciens fichiers faits avec ElevenLabs), pics sous -2 dB.
//   node scripts/sons.mjs                  -> fabrique ceux qui manquent dans sons/
//   node scripts/sons.mjs --tout           -> les refait tous
//   node scripts/sons.mjs grincement ...   -> refait seulement ceux-là
// music.mjs appelle fabriquerSon(nom) dès qu'un sons/<nom>.wav manque : rien à faire à la main.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SR = 48000, TAU = 2 * Math.PI;

// ---------- outils ----------
function hasard(nom) {   // générateur pseudo-aléatoire (mulberry32) dont la graine est le nom du son
  let h = 2166136261; for (const c of nom) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  let a = h >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function atelier(nom, duree) {
  const n = Math.round(duree * SR), r = hasard(nom);
  const k = {
    n, L: new Float32Array(n), R: new Float32Array(n), r,
    u: (a, b) => a + (b - a) * r(),                       // uniforme entre a et b
    b: () => r() * 2 - 1,                                 // bruit blanc
    // ajoute une source mono à l'instant t (s), gain g, panoramique p (0 = gauche, 1 = droite)
    pose(src, t, g = 1, p = .5) {
      const s0 = Math.round(t * SR), gl = Math.cos(p * Math.PI / 2) * Math.SQRT2 * g, gr = Math.sin(p * Math.PI / 2) * Math.SQRT2 * g;
      for (let i = 0; i < src.length; i++) { const j = s0 + i; if (j >= 0 && j < n) { k.L[j] += src[i] * gl; k.R[j] += src[i] * gr; } }
    },
    blanc(m) { const x = new Float32Array(m); for (let i = 0; i < m; i++) x[i] = k.b(); return x; },
    rose(m) {   // bruit rose (filtre de Paul Kellett)
      const x = new Float32Array(m); let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < m; i++) {
        const w = k.b(); b0 = .99886 * b0 + w * .0555179; b1 = .99332 * b1 + w * .0750759; b2 = .969 * b2 + w * .153852;
        b3 = .8665 * b3 + w * .3104856; b4 = .55 * b4 + w * .5329522; b5 = -.7616 * b5 - w * .016898;
        x[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * .5362) * .11; b6 = w * .115926;
      }
      return x;
    },
    brun(m) { const x = new Float32Array(m); let v = 0; for (let i = 0; i < m; i++) { v = (v + .02 * k.b()) * .998; x[i] = v * 3.5; } return x; },
    // variation lente et douce entre 0 et 1 (bruit lissé), pour les rafales, les vagues, les flammes
    lent(m, hz) { const x = new Float32Array(m), pas = Math.max(1, Math.round(SR / hz)); let a = k.r(), b = k.r();
      for (let i = 0; i < m; i++) { if (i % pas === 0) { a = b; b = k.r(); } const f = (i % pas) / pas; x[i] = a + (b - a) * f * f * (3 - 2 * f); } return x; },
  };
  return k;
}
// filtre à variables d'état (Simper) : fréquence et Q fixes ou variables (fonctions de l'indice), sortie bas/bande/haut
function svf(x, fc, q = .707, type = "bas") {
  const y = new Float32Array(x.length); let ic1 = 0, ic2 = 0, g = 0, kq = 0, a1 = 0, a2 = 0, a3 = 0;
  const fixe = typeof fc === "number" && typeof q === "number";
  const regle = (f, qq) => { g = Math.tan(Math.PI * Math.min(f, SR * .45) / SR); kq = 1 / qq; a1 = 1 / (1 + g * (g + kq)); a2 = g * a1; a3 = g * a2; };
  if (fixe) regle(fc, q);
  for (let i = 0; i < x.length; i++) {
    if (!fixe && (i & 15) === 0) regle(typeof fc === "number" ? fc : fc(i), typeof q === "number" ? q : q(i));
    const v3 = x[i] - ic2, v1 = a1 * ic1 + a2 * v3, v2 = ic2 + a2 * ic1 + a3 * v3;
    ic1 = 2 * v1 - ic1; ic2 = 2 * v2 - ic2;
    y[i] = type === "bas" ? v2 : type === "bande" ? v1 * kq : x[i] - kq * v1 - v2;
  }
  return y;
}
const bas = (x, f, q) => svf(x, f, q, "bas"), haut = (x, f, q) => svf(x, f, q, "haut"), bande = (x, f, q) => svf(x, f, q, "bande");
const env = (x, f) => { for (let i = 0; i < x.length; i++) x[i] *= f(i / SR); return x; };
const melange = (...xs) => { const y = new Float32Array(Math.max(...xs.map(([x]) => x.length))); for (const [x, g] of xs) for (let i = 0; i < x.length; i++) y[i] += x[i] * g; return y; };
const monte = (t, a) => Math.min(1, t / a);                         // attaque linéaire
const cloche = (t, c, l) => Math.exp(-(((t - c) / l) ** 2));       // bosse en cloche
// oscillateur : fréquence variable f(t) ; harmoniques [[rang, gain]], coupées au-dessus de 18 kHz
function osc(duree, f, harm = [[1, 1]]) {
  const m = Math.round(duree * SR), y = new Float32Array(m); let ph = 0;
  for (let i = 0; i < m; i++) {
    const fr = f(i / SR); ph += TAU * fr / SR; let v = 0;
    for (const [h, g] of harm) if (h * fr < 18000) v += Math.sin(ph * h) * g;
    y[i] = v;
  }
  return y;
}
const scie = (n, pente = 1) => Array.from({ length: n }, (_, k) => [k + 1, 1 / (k + 1) ** pente]);
// petit écho de pièce (Schroeder) : quatre peignes et deux passe-tout par côté, légèrement décalés en stéréo
function salle(k, mix = .25, taille = 1, amorti = .35) {
  const traite = (x, dec) => {
    const y = new Float32Array(x.length);
    for (const d0 of [1116, 1188, 1277, 1356]) {
      const d = Math.round((d0 + dec) * taille), buf = new Float32Array(d); let p = 0, lp = 0;
      for (let i = 0; i < x.length; i++) { const o = buf[p]; lp = o * (1 - amorti) + lp * amorti; buf[p] = x[i] + lp * .8; p = (p + 1) % d; y[i] += o * .25; }
    }
    for (const d0 of [556, 441]) {
      const d = Math.round((d0 + dec) * taille), buf = new Float32Array(d); let p = 0;
      for (let i = 0; i < y.length; i++) { const o = buf[p], v = y[i] + o * .5; buf[p] = v; y[i] = o - v * .5; p = (p + 1) % d; }
    }
    return y;
  };
  const wl = traite(k.L, 0), wr = traite(k.R, 23);
  for (let i = 0; i < k.n; i++) { k.L[i] = k.L[i] * (1 - mix * .5) + wl[i] * mix; k.R[i] = k.R[i] * (1 - mix * .5) + wr[i] * mix; }
}
// impulsion filtrée : choc bref (goutte, bois, clic) = bruit très court dans des résonances [fréquence, Q, gain]
function choc(k, modes, duree = .3, bruitMs = 1.5) {
  const m = Math.round(duree * SR), e = new Float32Array(m), nb = Math.max(1, Math.round(bruitMs * SR / 1000));
  for (let i = 0; i < nb; i++) e[i] = k.b() * (1 - i / nb);
  return melange(...modes.map(([f, q, g]) => [bande(e, f, q), g * q]));
}

// ---------- éléments partagés ----------
function oiseau(k, t, type, g, p) {   // chants d'oiseaux simples : pépiement, trille, sifflet (merle), « ti-tu »
  const note = (t0, d, f) => k.pose(env(osc(d, f, [[1, 1], [2, .08]]), x => Math.sin(Math.PI * Math.min(1, x / d)) ** 1.5), t0, g, p);
  if (type === 0) { const nb = 2 + Math.floor(k.r() * 3), f0 = k.u(3800, 5200); for (let j = 0; j < nb; j++) { const d = k.u(.04, .08); note(t + j * k.u(.1, .14), d, x => f0 * (1.25 - .35 * x / d)); } }
  if (type === 1) { const nb = 8 + Math.floor(k.r() * 8), f0 = k.u(4000, 5500), v = k.u(14, 20); for (let j = 0; j < nb; j++) note(t + j / v, .028, x => f0 * (1 - 3 * x) * (1 - .01 * j)); }
  if (type === 2) { const nb = 3 + Math.floor(k.r() * 4); let t0 = t; for (let j = 0; j < nb; j++) { const d = k.u(.1, .26), a = k.u(1700, 2900), b = a * k.u(.8, 1.3); note(t0, d, x => (a + (b - a) * x / d) * (1 + .015 * Math.sin(TAU * 28 * x))); t0 += d + k.u(.04, .12); } }
  if (type === 3) { const a = k.u(4600, 5400), b = a * .7; for (let j = 0; j < 3; j++) { note(t + j * .26, .09, () => a); note(t + j * .26 + .12, .09, () => b); } }
}
function goutteSon(k, f0, g = 1) {   // « plic » : une bulle dont la note monte vite, et un petit choc
  const d = .09, f1 = f0 * k.u(1.6, 2.2);
  const x = env(osc(d, t => f0 * (f1 / f0) ** Math.min(1, t / .022)), t => Math.min(1, t / .001) * Math.exp(-t / .028));
  const c = env(haut(k.blanc(Math.round(.003 * SR)), 2500), t => 1 - t / .003);
  return melange([x, g], [c, .25 * g]);
}
function pluie(k, densite, vol) {
  const fondL = bas(haut(k.rose(k.n), 400), 7000), fondR = bas(haut(k.rose(k.n), 400), 7000), m = k.lent(k.n, .3);
  for (let i = 0; i < k.n; i++) { const a = (.8 + .2 * m[i]) * vol; k.L[i] += fondL[i] * a; k.R[i] += fondR[i] * a; }
  const nb = Math.round(densite * k.n / SR);
  for (let j = 0; j < nb; j++) {
    const d = choc(k, [[k.u(2000, 7000), k.u(1.5, 4), 1]], .02, .6), g = vol * .5 * k.r() ** 2;
    k.pose(d, k.r() * k.n / SR, g, k.r());
  }
  for (let j = 0; j < nb / 25; j++) k.pose(goutteSon(k, k.u(1200, 2600), .3 * vol * k.r()), k.r() * k.n / SR, 1, k.r());
}
function vent(k, vol, centre = 400, rafales = .12) {
  const g = k.lent(k.n, rafales), ml = k.rose(k.n), mr = k.rose(k.n), c = k.lent(k.n, .2);
  const fl = svf(ml, i => centre * (.6 + .9 * c[i]), 1.2, "bande"), fr = svf(mr, i => centre * (.7 + .8 * c[i]), 1.2, "bande");
  for (let i = 0; i < k.n; i++) { const a = vol * (.25 + .75 * g[i] ** 2); k.L[i] += fl[i] * a; k.R[i] += fr[i] * a; }
}
function tonnerreSon(k, t0, vol, loin = 1) {
  const d = 4.6, m = Math.round(d * SR), bosses = Array.from({ length: 4 }, (_, j) => [k.u(.15, 2.6), k.u(.25, .7), .55 ** j]);
  for (const p of [.35, .65]) {
    const grave = bas(bas(k.brun(m), 140 / loin), 140 / loin), mil = bas(k.rose(m), 420 / loin);
    const x = melange([grave, 1], [mil, .5]);
    env(x, t => monte(t, .08) * Math.exp(-t / 1.6) * (.35 + bosses.reduce((s, [c, l, a]) => s + a * cloche(t, c, l), 0)));
    k.pose(x, t0, vol, p);
  }
  if (loin < 1.5) { const cr = env(haut(k.blanc(Math.round(.25 * SR)), 900), t => Math.exp(-t / .06) * (.5 + .5 * Math.abs(k.b()))); k.pose(cr, t0, vol * .5, .5); }
}
function mouetteSon(k, t, g, p, nb = 3) {
  for (let j = 0; j < nb; j++) {
    const d = j === nb - 1 ? .5 : .36, f0 = k.u(850, 1000);
    const f = x => (x < .06 ? f0 + 400 * x / .06 : f0 + 400 - (f0 * .7) * Math.min(1, (x - .06) / (d - .06))) * (1 + .02 * Math.sin(TAU * 11 * x));
    let x = osc(d, f, scie(10, 1.1));
    for (let i = 0; i < x.length; i++) x[i] *= 1 - .3 * (Math.sin(TAU * 90 * i / SR) > 0 ? 1 : 0);
    x = melange([bande(x, 1900, 2.5), .7], [bande(x, 3100, 4), .5], [bas(x, 1200), .3]);
    k.pose(env(x, s => monte(s, .02) * Math.min(1, (d - s) / .1)), t + j * .48, g, p);
  }
}
function miaulement(k, d, f, F1, F2, grogne = 0) {   // voix de chat : harmoniques, deux formants qui bougent, souffle
  const src = osc(d, s => f(s) * (1 + .015 * Math.sin(TAU * 6 * s)), scie(14, 1.2));
  if (grogne) for (let i = 0; i < src.length; i++) { const s = i / SR; if (s < grogne) src[i] *= 1 - .7 * (.5 + .5 * Math.sin(TAU * 28 * s)) * (1 - s / grogne); }
  const v = melange([svf(src, i => F1(i / SR), 4, "bande"), 1.6], [svf(src, i => F2(i / SR), 6, "bande"), 1], [bande(k.blanc(src.length), 3000, 2), .02]);
  return env(v, s => monte(s, .04) * Math.min(1, (d - s) / .15));
}
const rampe = (pts) => s => { for (let j = 1; j < pts.length; j++) if (s <= pts[j][0]) { const [a, va] = pts[j - 1], [b, vb] = pts[j]; return va + (vb - va) * (s - a) / (b - a); } return pts[pts.length - 1][1]; };

// ---------- catalogue : nom -> [durée en secondes, fabrication] ----------
const AMB = 20;
export const CATALOGUE = {
  // ambiances (en boucle dans music.mjs, fondu enchaîné de 2 s)
  amb_pluie: [AMB, k => { pluie(k, 130, 1); salle(k, .12); }],
  amb_orage: [AMB, k => { pluie(k, 260, 1.4); vent(k, .5, 300, .15); tonnerreSon(k, 3.2, .9, 1.6); tonnerreSon(k, 12.5, .6, 2.2); }],
  amb_matin: [AMB, k => {
    const fond = bas(k.brun(k.n), 300); for (let i = 0; i < k.n; i++) { k.L[i] += fond[i] * .15; k.R[i] += fond[i] * .15; }
    vent(k, .05, 2500, .2);
    for (let t = .3; t < AMB - 1.5; t += k.u(.6, 1.8)) oiseau(k, t, Math.floor(k.r() * 4), k.u(.08, .3), k.u(.15, .85));
    salle(k, .15, 1.4);
  }],
  amb_aube: [AMB, k => {
    vent(k, .25, 350, .08);
    for (let t = .8; t < AMB - 2; t += k.u(2, 4.2)) oiseau(k, t, k.r() < .6 ? 2 : 0, k.u(.05, .16), k.u(.1, .9));
    salle(k, .3, 1.8);
  }],
  amb_neige: [AMB, k => {
    vent(k, .45, 260, .07);
    const s = haut(k.rose(k.n), 3500); for (let i = 0; i < k.n; i++) { k.L[i] += s[i] * .01; k.R[i] += s[(i + 977) % k.n] * .01; }
  }],
  amb_soir: [AMB, k => {
    const fond = bas(bas(k.brun(k.n), 220), 220), m = k.lent(k.n, .1); for (let i = 0; i < k.n; i++) { const v = fond[i] * (.025 + .015 * m[i]); k.L[i] += v; k.R[i] += v; }
    for (let c = 0; c < 4; c++) {   // grillons : trains de 3 ou 4 impulsions, chacun à son rythme
      const f = k.u(4200, 5000), per = k.u(.45, .9), nb = 3 + Math.floor(k.r() * 2), g = k.u(.04, .1), p = k.u(.1, .9);
      const imp = env(osc(.014, () => f), s => Math.sin(Math.PI * s / .014) ** 2);
      for (let t = k.u(0, per); t < AMB - .2; t += per * k.u(.95, 1.05)) for (let j = 0; j < nb; j++) k.pose(imp, t + j * .022, g, p);
    }
    salle(k, .2, 1.6);
  }],
  amb_ete: [AMB, k => {
    vent(k, .12, 600, .1);
    for (let c = 0; c < 3; c++) {   // cigales : bruit aigu haché très vite, qui enfle puis retombe
      const f = k.u(4800, 6500), rythme = k.u(110, 190), p = k.u(.15, .85);
      for (let t = k.u(0, 3); t < AMB - 2; t += k.u(6, 9)) {
        const d = Math.min(k.u(4, 7), AMB - t), x = bande(k.blanc(Math.round(d * SR)), f, 3);
        k.pose(env(x, s => (.5 + .5 * Math.sin(TAU * rythme * s)) ** 2 * monte(s, 1.2) * Math.min(1, (d - s) / .8)), t, k.u(.25, .45), p);
      }
    }
    for (let t = 1; t < AMB - 1.5; t += k.u(2.5, 5)) oiseau(k, t, 0, .05, k.u(.2, .8));
  }],
  amb_machine: [AMB, k => {
    const air = bas(haut(k.rose(k.n), 80), 1800), ronfle = osc(AMB, s => 118 * (1 + .004 * Math.sin(TAU * .3 * s)), [[1, 1], [2, .5], [3, .2], [5, .1]]);
    for (let i = 0; i < k.n; i++) { const v = air[i] * .35 + ronfle[i] * .05; k.L[i] += v; k.R[i] += v * .95 + air[(i + 311) % k.n] * .05; }
    for (let t = .4; t < AMB - .5; t += 1.27) {   // la machine peine : un « clonc » régulier, et parfois un grattement de disque
      k.pose(choc(k, [[95, 3, 1], [420, 6, .3]], .35, 3), t, .5, .45);
      k.pose(choc(k, [[2600, 8, .6]], .05, .5), t + .32, .25, .55);
      if (k.r() < .35) for (let j = 0; j < 8; j++) k.pose(choc(k, [[k.u(2000, 4000), 6, 1]], .03, .3), t + .55 + j * k.u(.02, .05), .12, .6);
    }
    salle(k, .15, .8);
  }],
  amb_feu: [AMB, k => {
    const gr = bas(k.brun(k.n), 380), mi = bande(k.rose(k.n), 800, .9), fl = k.lent(k.n, 3);
    for (let i = 0; i < k.n; i++) { const v = gr[i] * (.35 + .25 * fl[i]) + mi[i] * .12 * fl[i]; k.L[i] += v; k.R[i] += v; }
    for (let t = 0; t < AMB; t += -Math.log(1 - k.r()) / 9) {   // crépitements, parfois un gros « pop »
      const fort = k.r() ** 3, nb = 1 + Math.floor(k.r() * 3);
      for (let j = 0; j < nb; j++) k.pose(choc(k, [[k.u(1500, 5000), 1.2, 1]], .015, k.u(.3, 1.5)), t + j * k.u(.004, .02), .25 + 1.6 * fort, k.u(.3, .7));
      if (fort > .5) k.pose(choc(k, [[k.u(150, 260), 2, 1]], .12, 2), t, .8 * fort, .5);
    }
    salle(k, .12, .9);
  }],
  amb_fuite: [AMB, k => {
    const filet = bande(k.rose(k.n), 2200, 1.5), m = k.lent(k.n, 2); for (let i = 0; i < k.n; i++) { const v = filet[i] * .05 * (.6 + .4 * m[i]); k.L[i] += v; k.R[i] += v * .9; }
    for (let t = .2; t < AMB - .3; t += .93 * k.u(.92, 1.08)) k.pose(goutteSon(k, 980 * k.u(.95, 1.05)), t, .45, .38);
    for (let t = .7; t < AMB - .3; t += k.u(1.6, 3.2)) k.pose(goutteSon(k, k.u(1300, 1700)), t, .25, .7);
    salle(k, .45, 1.3, .25);
  }],
  amb_jardin: [AMB, k => {
    const eauL = bande(k.rose(k.n), 1400, .6), eauR = bande(k.rose(k.n), 1600, .6), m = k.lent(k.n, 1.5);
    for (let i = 0; i < k.n; i++) { const a = .3 * (.8 + .2 * m[i]); k.L[i] += eauL[i] * a; k.R[i] += eauR[i] * a; }
    for (let t = 0; t < AMB - .1; t += k.u(.005, .03)) {   // ruisseau : petites bulles
      const d = k.u(.008, .025), f0 = k.u(350, 1300), x = env(osc(d, s => f0 * (1 + 1.5 * s / d)), s => Math.sin(Math.PI * s / d));
      k.pose(x, t, k.u(.02, .09), k.u(.2, .8));
    }
    for (let t = 1.5; t < AMB - 2; t += k.u(3, 5.5)) oiseau(k, t, k.r() < .5 ? 2 : 3, k.u(.05, .12), k.u(.1, .9));
    salle(k, .18, 1.5);
  }],
  amb_plage: [AMB, k => {
    vent(k, .12, 700, .1);
    for (let t = -1; t < AMB; t += k.u(6.5, 8.5)) {   // vagues : la mer monte, se brise, redescend en écume
      const d = 7.5, m = Math.round(d * SR), p = k.u(.35, .65);
      for (const [dp, dt] of [[-.15, 0], [.15, .07]]) {
        const x = svf(k.rose(m), i => { const s = i / SR; return 250 + 2600 * cloche(s, 2.3, 1.1) + 500 * cloche(s, 3, 2.5); }, .8, "bas");
        env(x, s => (s < 2.3 ? (s / 2.3) ** 2 : Math.exp(-(s - 2.3) / 1.8)) * (1 + .6 * cloche(s, 2.3, .25)));
        k.pose(x, t + dt, .9, p + dp);
        const ecume = env(bande(k.blanc(m), 4500, .8), s => s < 2.4 ? 0 : Math.exp(-(s - 2.4) / 1.2) * Math.min(1, (s - 2.4) / .3));
        k.pose(ecume, t + dt, .12, p - dp);
      }
    }
    mouetteSon(k, 5.2, .06, .2, 2); mouetteSon(k, 14, .04, .8, 3);
  }],

  amb_chambre: [AMB, k => {   // chambre la nuit : silence habité, ville lointaine, une voiture qui passe au loin
    const fond = bas(k.brun(k.n), 180), ville = bas(k.rose(k.n), 320), m = k.lent(k.n, .15);
    for (let i = 0; i < k.n; i++) { const v = fond[i] * .06 + ville[i] * (.12 + .08 * m[i]); k.L[i] += v; k.R[i] += v * .9 + ville[(i + 1531) % k.n] * .02; }
    for (const [t, p] of [[3, .2], [12.5, .8]]) { const d = 5, x = svf(k.rose(Math.round(d * SR)), i => 300 + 900 * cloche(i / SR, d / 2, 1.2), .7, "bas"); k.pose(env(x, s => cloche(s, d / 2, 1.3)), t, .5, p); }
    salle(k, .2, 1.2);
  }],
  amb_bureau: [AMB, k => {   // bureau : ventilation, néon, un clavier et une souris de temps en temps
    const air = bas(haut(k.rose(k.n), 120), 1600), neon = osc(AMB, () => 100, [[1, 1], [2, .4], [3, .15]]);
    for (let i = 0; i < k.n; i++) { const v = air[i] * .3 + neon[i] * .006; k.L[i] += v; k.R[i] += v * .95 + air[(i + 733) % k.n] * .04; }
    for (let t = 1; t < AMB - 2; t += k.u(3, 6)) { const p = k.u(.2, .8); for (let s = 0, d = k.u(.6, 1.6); s < d; s += k.u(.07, .16)) k.pose(choc(k, [[k.u(1800, 3200), 4, 1]], .03, .4), t + s, k.u(.05, .1), p); }
    for (let t = 2.5; t < AMB - 1; t += k.u(4, 8)) k.pose(choc(k, [[2900, 10, 1]], .03, .3), t, .12, k.u(.3, .7));
    salle(k, .2, 1);
  }],

  // bruitages ponctuels
  tonnerre: [4.8, k => { tonnerreSon(k, 0, 1, 1); salle(k, .3, 1.5); }],
  grincement: [1.5, k => {   // porte qui grince : frottement saccadé (impulsions irrégulières) dans les résonances du bois
    const d = 1.35, m = Math.round(d * SR), e = new Float32Array(m), f = rampe([[0, 45], [.15, 160], [.45, 120], [.7, 210], [1, 95], [1.35, 60]]);
    for (let s = .02; s < d - .05;) { const i = Math.round(s * SR); e[i] = (.6 + .4 * k.r()) * (s < .1 ? s / .1 : 1); s += 1 / (f(s) * k.u(.85, 1.15)); }
    const x = melange([bande(e, 620, 9), 9], [bande(e, 1380, 12), 10], [bande(e, 2700, 14), 6], [bande(e, 230, 4), 3]);
    k.pose(env(x, s => monte(s, .05) * Math.min(1, (d - s) / .25)), .02, 1, .55);
    salle(k, .25, 1.1);
  }],
  miaou: [.95, k => {
    k.pose(miaulement(k, .78, rampe([[0, 520], [.12, 700], [.32, 820], [.78, 470]]), rampe([[0, 450], [.15, 1050], [.5, 950], [.78, 620]]), rampe([[0, 1500], [.2, 1900], [.5, 1600], [.78, 950]])), .02, 1, .5);
    salle(k, .15, .9);
  }],
  miaou2: [1.35, k => {   // miaulement indigné, plus long, qui commence en grognant
    k.pose(miaulement(k, 1.15, rampe([[0, 380], [.3, 520], [.62, 660], [1.15, 410]]), rampe([[0, 420], [.3, 700], [.6, 1100], [1.15, 600]]), rampe([[0, 1300], [.4, 1600], [.7, 2000], [1.15, 900]]), .35), .02, 1, .5);
    salle(k, .15, .9);
  }],
  caisse: [1.6, k => {   // caisse enregistreuse : touches, tiroir, « tching » et pièces
    for (const t of [0, .06]) k.pose(choc(k, [[2500, 5, 1]], .04, .6), t, .5, .5);
    k.pose(choc(k, [[110, 3, 1], [700, 4, .3]], .3, 4), .14, .9, .5);
    const cl = osc(1.3, () => 2093, [[1, 1], [1.004, .6], [2.32, .5], [4.25, .25], [6.63, .12]]);
    k.pose(env(cl, s => monte(s, .002) * Math.exp(-s / .45)), .12, .35, .5);
    for (let j = 0; j < 9; j++) k.pose(choc(k, [[k.u(3000, 6500), 30, 1]], .15, .3), .2 + k.r() * .35, k.u(.08, .2), k.u(.35, .65));
    salle(k, .15, .9);
  }],
  reve: [2.8, k => {   // glissando de harpe vers l'aigu, nappe scintillante
    const gamme = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96, 98];
    gamme.forEach((n, j) => { const f = 440 * 2 ** ((n - 69) / 12); k.pose(env(osc(1.6, () => f, [[1, 1], [2, .25], [3, .1]]), s => monte(s, .003) * Math.exp(-s / .5)), j * .07, .2, .2 + .6 * j / gamme.length); });
    for (const n of [84, 88, 91, 95]) { const f = 440 * 2 ** ((n - 69) / 12); k.pose(env(osc(2.4, s => f * (1 + .003 * Math.sin(TAU * 5 * s))), s => monte(s, .5) * Math.exp(-s / .9)), .3, .06, .5); }
    salle(k, .45, 1.6, .2);
  }],
  brille: [1.5, k => {   // scintillement : petites clochettes très aiguës et un souffle qui monte
    [0, .07, .15, .22, .32, .45, .6].forEach(t => { const f = [2637, 3136, 3520, 4186, 4699, 5274][Math.floor(k.r() * 6)]; k.pose(env(osc(.6, () => f, [[1, 1], [2.76, .3]]), s => monte(s, .002) * Math.exp(-s / .18)), t, .2, k.u(.2, .8)); });
    k.pose(env(svf(k.blanc(Math.round(.4 * SR)), i => 3000 + 7000 * i / (.4 * SR), 3, "bande"), s => Math.sin(Math.PI * s / .4)), 0, .12, .5);
    salle(k, .35, 1.2, .2);
  }],
  goutte: [.7, k => { k.pose(goutteSon(k, 950), .01, .9, .5); salle(k, .35, 1.2, .25); }],
  camion: [3.2, k => {   // camion-poubelle qui arrive et s'arrête : moteur diesel, freins, souffle d'air
    const d = 2.6, m = Math.round(d * SR), e = new Float32Array(m), rythme = rampe([[0, 30], [1.6, 24], [2.6, 17]]);
    for (let s = 0; s < d;) { const i = Math.round(s * SR); for (let j = 0; j < 90 && i + j < m; j++) e[i + j] += Math.sin(TAU * 70 * j / SR) * Math.exp(-j / 40) * k.u(.7, 1); s += 1 / rythme(s); }
    const mot = melange([svf(e, i => 250 + 400 * Math.min(1, i / SR / 1.5), .9, "bas"), 1], [bande(e, 1300, 1.2), .5], [bas(k.brun(m), 200), .4]);
    k.pose(env(mot, s => (.35 + .65 * Math.min(1, s / 1.5)) * Math.min(1, (d - s) / .3)), 0, .9, .45);
    k.pose(env(osc(.45, s => 2750 * (1 + .01 * Math.sin(TAU * 7 * s))), s => Math.sin(Math.PI * s / .45)), 1.75, .04, .5);
    k.pose(env(haut(k.blanc(Math.round(.7 * SR)), 2000), s => monte(s, .015) * Math.exp(-s / .22)), 2.35, .5, .55);
    salle(k, .15, 1.4);
  }],
  leve: [2.1, k => {   // lève-conteneur hydraulique : moteur qui siffle, choc en haut, le contenu qui tombe
    const x = osc(1.3, rampe([[0, 92], [1.3, 112]]), scie(30, 1));
    k.pose(env(melange([bande(x, 650, 2), 1], [bas(x, 300), .4]), s => monte(s, .08) * Math.min(1, (1.3 - s) / .1)), .05, .35, .5);
    for (const [t, g] of [[.04, .5], [1.32, 1]]) k.pose(choc(k, [[140, 3, 1], [900, 5, .3]], .3, 3), t, g, .5);
    for (let j = 0; j < 14; j++) k.pose(choc(k, [[k.u(150, 450), 3, 1], [k.u(1200, 2500), 4, .3]], .15, 2), 1.38 + j * k.u(.02, .04), k.u(.2, .6) * (1 - j / 16), k.u(.35, .65));
    salle(k, .15, 1.3);
  }],
  recul: [2.7, k => {   // bip de recul, trois fois
    for (const t of [0, .9, 1.8]) k.pose(env(osc(.45, () => 1040, [[1, 1], [3, .3], [5, .12]]), s => Math.min(1, s / .005, (.45 - s) / .005)), t, .3, .5);
    salle(k, .2, 1.6);
  }],
  bambou: [1.1, k => {   // shishi-odoshi : coup creux du bambou, écho du jardin
    const x = melange([choc(k, [[510, 14, 1], [1240, 18, .5], [2150, 20, .25]], .4, 2), 1], [choc(k, [[180, 4, 1]], .2, 2), .5]);
    k.pose(x, .01, 1, .5); k.pose(bas(x, 2000), .19, .2, .4);
    salle(k, .25, 1.4);
  }],
  roucoule: [1.9, k => {   // pigeon : « rrou… rou… rouuu »
    for (const [t, d, f] of [[0, .36, 400], [.46, .26, 430], [.84, .7, 380]]) {
      const x = osc(d, s => f * (1 + .06 * Math.sin(Math.PI * s / d)), [[1, 1], [2, .3], [3, .08]]);
      k.pose(env(bande(x, 520, 1.2), s => (1 - .6 * (.5 + .5 * Math.sin(TAU * 36 * s)) * Math.max(0, 1 - s / .2)) * monte(s, .04) * Math.min(1, (d - s) / .08)), t, 1, .5);
    }
    salle(k, .12, 1);
  }],
  arrosage: [2.4, k => {   // jet d'eau : souffle turbulent et éclaboussures
    const d = 2.2, m = Math.round(d * SR), tu = k.lent(m, 30);
    const jet = melange([bas(haut(k.blanc(m), 1200), 7000), .5], [bande(k.blanc(m), 3500, 1.5), .5], [bande(k.rose(m), 500, 1), .6]);
    k.pose(env(jet, s => (.75 + .25 * tu[Math.min(m - 1, Math.round(s * SR))]) * monte(s, .08) * Math.min(1, (d - s) / .3)), 0, .6, .5);
    for (let j = 0; j < 400; j++) k.pose(choc(k, [[k.u(2000, 8000), 2, 1]], .01, .3), .05 + k.r() * (d - .3), k.u(.02, .12), k.u(.2, .8));
  }],
  interrupteur: [.4, k => {   // interrupteur : un « clac » sec, un petit rebond
    const x = choc(k, [[3200, 12, 1], [1600, 6, .5], [120, 2, .4]], .1, .6);
    k.pose(x, .005, 1, .5); k.pose(x, .023, .2, .5);
    salle(k, .12, .8);
  }],
  mouette: [1.8, k => { mouetteSon(k, .02, .5, .5, 3); salle(k, .2, 1.6); }],
  jouets: [1.6, k => {   // jouets qui couinent, et un jouet mécanique qu'on remonte
    for (const [t, a, b] of [[0, 1100, 1900], [.22, 1800, 1200], [.5, 1300, 2100]]) {
      const d = .16, x = osc(d, s => a + (b - a) * s / d, [[1, 1], [2, .4], [3, .2]]);
      k.pose(env(melange([x, 1], [bande(k.blanc(x.length), 2500, 2), .3]), s => Math.sin(Math.PI * s / d)), t, .35, k.u(.3, .7));
    }
    for (let s = .75; s < 1.5; s += .028 + (s - .75) * .03) k.pose(choc(k, [[3500, 10, 1]], .02, .3), s, .25, .6);
  }],
};

// ---------- volume commun (BS.1770, comme ffmpeg loudnorm) et écriture ----------
function sonie(L, R) {
  const kw = x => {   // pondération K à 48 kHz
    const y = new Float32Array(x.length); let a1 = 0, a2 = 0, b1 = 0, b2 = 0, c1 = 0, c2 = 0, d1 = 0, d2 = 0;
    for (let i = 0; i < x.length; i++) {
      const u = 1.53512485958697 * x[i] - 2.69169618940638 * a1 + 1.19839281085285 * a2 + 1.69065929318241 * b1 - .73248077421585 * b2;
      a2 = a1; a1 = x[i]; b2 = b1; b1 = u;
      const v = u - 2 * c1 + c2 + 1.99004745483398 * d1 - .99007225036621 * d2;
      c2 = c1; c1 = u; d2 = d1; d1 = v; y[i] = v;
    }
    return y;
  };
  const l = kw(L), r = kw(R), blk = Math.min(L.length, Math.round(.4 * SR)), pas = Math.round(.1 * SR), ms = [];
  for (let s = 0; s + blk <= L.length; s += pas) { let a = 0; for (let i = s; i < s + blk; i++) a += l[i] * l[i] + r[i] * r[i]; ms.push(a / blk); }
  const lk = m => -.691 + 10 * Math.log10(m + 1e-12), moy = a => a.reduce((s, v) => s + v, 0) / a.length;
  let g = ms.filter(m => lk(m) > -70); if (!g.length) return -70;
  const rel = lk(moy(g)) - 10; g = g.filter(m => lk(m) > rel);
  return lk(moy(g));
}
function ecrire(file, L, R) {
  const n = L.length, buf = Buffer.alloc(44 + n * 4);
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + n * 4, 4); buf.write("WAVE", 8);
  buf.write("fmt ", 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34);
  buf.write("data", 36); buf.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) { buf.writeInt16LE(Math.round(L[i] * 32767), 44 + i * 4); buf.writeInt16LE(Math.round(R[i] * 32767), 46 + i * 4); }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, buf);
}

// Fabrique sons/<nom>.wav ; renvoie false si ce son n'est pas au catalogue.
export function fabriquerSon(nom, dossier = path.join(ROOT, "sons")) {
  const def = CATALOGUE[nom];
  if (!def) return false;
  const k = atelier(nom, def[0]);
  def[1](k);
  const fin = Math.round(.01 * SR);   // pas de clic à la fin
  for (let i = 0; i < fin; i++) { const g = i / fin; k.L[k.n - 1 - i] *= g; k.R[k.n - 1 - i] *= g; }
  let pic = 1e-9; for (let i = 0; i < k.n; i++) pic = Math.max(pic, Math.abs(k.L[i]), Math.abs(k.R[i]));
  const gain = Math.min(10 ** ((-18 - sonie(k.L, k.R)) / 20), .79 / pic);
  for (let i = 0; i < k.n; i++) { k.L[i] *= gain; k.R[i] *= gain; }
  ecrire(path.join(dossier, nom + ".wav"), k.L, k.R);
  return true;
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  const args = process.argv.slice(2), tout = args.includes("--tout"), noms = args.filter(a => !a.startsWith("--"));
  const liste = noms.length ? noms : Object.keys(CATALOGUE).filter(n => tout || !fs.existsSync(path.join(ROOT, "sons", n + ".wav")));
  for (const nom of liste) {
    const t0 = Date.now();
    if (!fabriquerSon(nom)) { console.log(`inconnu : ${nom} (connus : ${Object.keys(CATALOGUE).join(", ")})`); process.exitCode = 1; continue; }
    console.log(`sons/${nom}.wav  (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  }
  if (!liste.length) console.log("Tous les sons sont déjà là (--tout pour les refaire).");
}
