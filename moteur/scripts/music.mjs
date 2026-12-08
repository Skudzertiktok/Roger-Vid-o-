// Musique et bruitages générés par le code (aucun droit d'auteur).
// Usage : node scripts/music.mjs <episode>  ->  build/<episode>/music.wav + sfx.wav
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { fabriquerSon } from "./sons.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");   // marche aussi avec espaces et accents
const EP = process.argv[2];
const BUILD = path.join(ROOT, "build", EP);
const tl = JSON.parse(fs.readFileSync(path.join(BUILD, "timeline.json"), "utf8"));
const SR = 48000;
const LEN = Math.ceil((tl.total + 0.5) * SR);

function writeWav(file, L, R) {
  const n = L.length, buf = Buffer.alloc(44 + n * 4);
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + n * 4, 4); buf.write("WAVE", 8);
  buf.write("fmt ", 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34);
  buf.write("data", 36); buf.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) {
    buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(Math.tanh(L[i]) * 30000))), 44 + i * 4);
    buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(Math.tanh(R[i]) * 30000))), 46 + i * 4);
  }
  fs.writeFileSync(file, buf);
}

const midi = m => 440 * 2 ** ((m - 69) / 12);
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
function add(buf, i, v) { if (i >= 0 && i < LEN) buf[i] += v; }

// lit un bruitage (sons/<nom>.wav, 48 kHz stéréo) ; s'il manque, scripts/sons.mjs le fabrique ; null s'il est inconnu
function son(nom) {
  const f = path.join(ROOT, "sons", nom + ".wav");
  if (!fs.existsSync(f) && fabriquerSon(nom)) console.log("son fabriqué :", path.relative(ROOT, f));
  if (!fs.existsSync(f)) { console.log("bruitage manquant :", nom); return null; }
  const b = fs.readFileSync(f); let o = 12;
  while (o < b.length && b.toString("ascii", o, o + 4) !== "data") o += 8 + b.readUInt32LE(o + 4);
  const n = Math.floor(Math.min(b.readUInt32LE(o + 4), b.length - o - 8) / 4), l = new Float32Array(n), r = new Float32Array(n);
  for (let i = 0; i < n; i++) { l[i] = b.readInt16LE(o + 8 + i * 4) / 32768; r[i] = b.readInt16LE(o + 10 + i * 4) / 32768; }
  return { l, r, n };
}

// ---------- MUSIQUE : lo-fi douce, 96 BPM, deux motifs d'arpège qui alternent ----------
// script.json "musique": "comique" → mêmes accords, joués en pizzicato sautillant (épisodes humoristiques)
const COMIQUE = tl.musique === "comique";
const L = new Float32Array(LEN), R = new Float32Array(LEN);
const BPM = COMIQUE ? 108 : 96, beat = 60 / BPM, bar = beat * 4;
// corde pincée (Karplus-Strong), vite étouffée
function pizz(t, m, vol, pan = .5, amorti = 8) {
  const per = SR / midi(m) - .5, N = Math.floor(per), fr = per - N, C = (1 - fr) / (1 + fr);   // accordage fin (retard fractionnaire)
  const d = new Float32Array(N), s0 = Math.floor(t * SR); let lp = 0, p = 0, x1 = 0, y1 = 0;
  for (let i = 0; i < N; i++) { lp += (rnd() - lp) * .55; d[i] = lp; }
  for (let i = 0; i < SR * .5; i++) { const v = d[p], q = (p + 1) % N; const x = (d[p] + d[q]) * .4975, y = C * x + x1 - C * y1; x1 = x; y1 = y; d[p] = y; p = q; const e = Math.exp(-i / SR * amorti) * Math.min(1, i / 60) * vol; add(L, s0 + i, v * e * (1 - pan) * 2); add(R, s0 + i, v * e * pan * 2); }
}
function bois(t, f, vol) { const s0 = Math.floor(t * SR); for (let i = 0; i < SR * .06; i++) { const x = i / SR, v = Math.sin(2 * Math.PI * f * x) * Math.exp(-x * 75) * vol; add(L, s0 + i, v * .8); add(R, s0 + i, v); } }
const chords = [[48, 55, 59, 62, 64], [45, 52, 55, 59, 60], [41, 48, 52, 57, 60], [43, 50, 55, 59, 64]];
const bars = Math.ceil(tl.total / bar) + 1;
for (let b = 0; b < bars; b++) {
  const ch = chords[b % 4], t0 = b * bar;
  for (const [k, n] of ch.entries()) {
    const f = midi(n + 12), pan = (k / (ch.length - 1)) * 0.6 + 0.2;
    const s0 = Math.floor(t0 * SR), dur = Math.floor(bar * SR * 1.05);
    for (let i = 0; i < dur; i++) {
      const t = i / SR, env = Math.min(1, t / 0.35) * Math.min(1, (bar * 1.05 - t) / 0.3);
      const v = (Math.sin(2 * Math.PI * f * t) + 0.5 * Math.sin(2 * Math.PI * f * 1.003 * t) + 0.25 * Math.sin(2 * Math.PI * f * 2 * t)) * (COMIQUE ? 0.009 : 0.022) * env;
      add(L, s0 + i, v * (1 - pan)); add(R, s0 + i, v * pan);
    }
  }
  if (COMIQUE) {   // pom-tchic-pom-tchic, une petite mélodie qui marche sur la pointe des pieds, un bloc de bois
    pizz(t0, ch[0], .5, .5, 6); pizz(t0 + 2 * beat, ch[0] + 7 - (ch[0] > 44 ? 12 : 0), .45, .5, 6);
    for (const k of [1, 3]) for (const n of [1, 2, 3]) pizz(t0 + k * beat, ch[n] + 12, .1, .3 + n * .1, 13);
    const mel = [[4, null, 3, null, 2, 3, 4, null], [3, null, 4, null, null, 2, 1, null], [2, 3, 4, null, 3, null, 2, null], [4, null, null, 4, 3, 2, 1, null]][b % 4];
    if (b > 0) mel.forEach((n, k) => { if (n != null) pizz(t0 + k * beat / 2, ch[n] + 24, .13, k % 2 ? .35 : .65, 9); });
    if (b >= 1 && t0 < tl.outroStart + .3) for (let k = 0; k < 4; k++) bois(t0 + k * beat + beat / 2, k % 2 ? 980 : 1310, .06);
    continue;
  }
  for (const off of [0, 2]) {
    const f = midi(ch[0] - 12), s0 = Math.floor((t0 + off * beat) * SR);
    for (let i = 0; i < SR * beat * 1.8; i++) { const t = i / SR; const v = Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 2.2) * 0.16; add(L, s0 + i, v); add(R, s0 + i, v); }
  }
  const pattern = Math.floor(b / 4) % 2 === 0 ? [1, 2, 3, 4, 3, 2, 4, 3] : [4, 3, 1, 2, 4, 2, 3, 1];
  for (let k = 0; k < 8; k++) {
    if (b === 0 && k < 4) continue;
    const f = midi(ch[pattern[k]] + 12), s0 = Math.floor((t0 + k * beat / 2) * SR), pan = k % 2 ? 0.35 : 0.65;
    for (let i = 0; i < SR * 0.6; i++) { const t = i / SR; const v = (Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(2 * Math.PI * f * 4 * t) * Math.exp(-t * 30)) * Math.exp(-t * 7) * 0.07; add(L, s0 + i, v * (1 - pan)); add(R, s0 + i, v * pan); }
  }
  if (b >= 1 && t0 < tl.outroStart + 0.3) {
    for (let k = 0; k < 4; k++) {
      const s0 = Math.floor((t0 + k * beat) * SR);
      if (k === 0 || k === 2) for (let i = 0; i < SR * 0.25; i++) { const t = i / SR; const f = 50 + 70 * Math.exp(-t * 30); const v = Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 14) * 0.32; add(L, s0 + i, v); add(R, s0 + i, v); }
      if (k === 1 || k === 3) { let lp = 0; for (let i = 0; i < SR * 0.18; i++) { const t = i / SR; lp += (rnd() - lp) * 0.35; const v = lp * Math.exp(-t * 22) * 0.12; add(L, s0 + i, v); add(R, s0 + i, v); } }
      const sh = Math.floor((t0 + k * beat + beat / 2) * SR); let prevN = 0;
      for (let i = 0; i < SR * 0.05; i++) { const n = rnd(); const v = (n - prevN) * Math.exp(-(i / SR) * 90) * 0.035; prevN = n; add(L, sh + i, v * 0.8); add(R, sh + i, v); }
    }
  }
}
// ---------- AMBIANCE (script.json "ambiance") : pluie, oiseaux… en boucle, dans son propre fichier (niveau réglé dans son.mjs) ----------
{
  const f = path.join(BUILD, "ambiance.wav"), s = tl.ambiance ? son("amb_" + tl.ambiance) : null;
  fs.rmSync(f, { force: true });
  if (s) {
    const AL = new Float32Array(LEN), AR = new Float32Array(LEN), fondu = Math.floor(2 * SR), pas = s.n - fondu, sortie = LEN - 1.2 * SR;
    const bord = x => Math.sin(Math.PI / 2 * Math.max(0, Math.min(1, x)));   // fondu enchaîné à puissance constante : pas de creux à la boucle
    for (let k = 0; k * pas < LEN; k++) for (let i = 0; i < s.n; i++) {
      const t = k * pas + i, e = bord(k ? i / fondu : i / (.4 * SR)) * bord((s.n - i) / fondu) * bord((LEN - t) / (LEN - sortie)) * .6;
      add(AL, t, s.l[i] * e); add(AR, t, s.r[i] * e);
    }
    writeWav(f, AL, AR);
  }
}
const fadeStart = Math.floor((tl.total - 1.4) * SR);
for (let i = fadeStart; i < LEN; i++) { const g = Math.max(0, 1 - (i - fadeStart) / (1.4 * SR)); L[i] *= g; R[i] *= g; }
writeWav(path.join(BUILD, "music.wav"), L, R);

// ---------- BRUITAGES (calés sur les événements de la feuille de montage) ----------
const SL = new Float32Array(LEN), SRr = new Float32Array(LEN);
const both = (i, v, pan = 0.5) => { add(SL, i, v * (1 - pan) * 2); add(SRr, i, v * pan * 2); };
function blip(t, f1, f2, dur = 0.12, vol = 0.25) {
  const s0 = Math.floor(t * SR); let ph = 0;
  for (let i = 0; i < dur * SR; i++) { const x = i / (dur * SR); ph += 2 * Math.PI * (f1 + (f2 - f1) * x) / SR; both(s0 + i, Math.sin(ph) * Math.sin(Math.PI * x) * vol); }
}
function whoosh(t, dur = 0.7, vol = 0.22) {
  const s0 = Math.floor(t * SR); let lp = 0, bp = 0;
  for (let i = 0; i < dur * SR; i++) { const x = i / (dur * SR); const c = 0.02 + 0.25 * Math.sin(Math.PI * x); lp += (rnd() - lp) * c; bp = lp - bp * 0.2; both(s0 + i, bp * Math.sin(Math.PI * x) ** 2 * vol, 0.3 + 0.4 * x); }
}
function paper(t, vol = 0.1) { const s0 = Math.floor(t * SR); let lp = 0; for (let i = 0; i < 0.09 * SR; i++) { lp += (rnd() - lp) * 0.6; both(s0 + i, lp * Math.exp(-i / SR * 45) * vol, 0.5 + rnd() * 0.3); } }
function ding(t, f = 1568, vol = 0.12) { const s0 = Math.floor(t * SR); for (let i = 0; i < 0.6 * SR; i++) { const tt = i / SR; both(s0 + i, (Math.sin(2 * Math.PI * f * tt) + 0.4 * Math.sin(2 * Math.PI * f * 2.76 * tt)) * Math.exp(-tt * 6) * vol); } }
function click(t, vol = 0.05) { const s0 = Math.floor(t * SR); let lp = 0; for (let i = 0; i < 0.025 * SR; i++) { lp += (rnd() - lp) * 0.8; both(s0 + i, lp * Math.exp(-i / SR * 260) * vol, 0.4 + rnd() * 0.2); } }
function thump(t, vol = 0.22) { const s0 = Math.floor(t * SR); for (let i = 0; i < 0.35 * SR; i++) { const tt = i / SR; const f = 45 + 60 * Math.exp(-tt * 25); both(s0 + i, Math.sin(2 * Math.PI * f * tt) * Math.exp(-tt * 9) * vol); } }
function typing(t, dur) { for (let x = 0; x < dur; x += 0.055 + Math.abs(rnd()) * 0.05) click(t + x, 0.035 + Math.abs(rnd()) * 0.03); }

if (tl.claudeIn > 0.05) { blip(tl.claudeIn, 900, 1500, 0.09); blip(tl.claudeIn + 0.13, 1300, 2100, 0.1); }
const notes = [1318, 1568, 1760, 2093, 2349, 2637];
for (const e of tl.events) {
  if (e.type === "banner") whoosh(e.t0, 0.4, 0.13);
  if (e.type === "chips") e.items.forEach((it, k) => ding(it.t, notes[k % notes.length], 0.09));
  if (e.type === "emph") thump(e.t);
  if (e.type === "card") {
    blip(e.t0, 500, 900, 0.1, 0.16);
    for (const r of e.rows) typing(r.t, r.dur);
    for (const r of e.replies) { typing(r.t, Math.min(r.dur, 2.5)); ding(r.t + r.dur, 2093, 0.07); }
  }
  if (e.type === "fx" && e.name === "rapport") { whoosh(e.t, 0.9); for (let k = 0; k < 7; k++) paper(e.t + 0.12 + k * 0.09); ding(e.t + 0.85, 2093, 0.1); }
  if (e.type === "site") {
    blip(e.t0, 500, 900, 0.1, 0.16);
    if (e.variant === "avant") {                       // dégradé, trois cartes, titre (une étape déjà affichée ou jamais montrée reste muette)
      const vu = k => e.steps[k] != null && e.steps[k] > e.t0 - 0.2 && e.steps[k] < e.t1;
      if (vu(0)) whoosh(e.steps[0], 0.5, 0.12);
      if (vu(1)) for (let k = 0; k < 3; k++) ding(e.steps[1] + k * 0.1, notes[k], 0.07);
      if (vu(2)) blip(e.steps[2], 800, 1600, 0.12, 0.14);
    }
    if (e.variant === "apres") { whoosh(e.t0 + 0.45, 0.7, 0.16); ding(e.t0 + 1.15, 2093, 0.1); }   // balayage (scene.js)
  }
}
// bruitages des répliques ("sfx") et tonnerre des éclairs (fx: "eclair"), un peu après la lumière
const SONS = new Map(), jouer = (nom, t, vol) => {
  if (!SONS.has(nom)) SONS.set(nom, son(nom));
  const s = SONS.get(nom), s0 = Math.floor(t * SR);
  if (s) for (let i = 0; i < s.n; i++) { add(SL, s0 + i, s.l[i] * vol); add(SRr, s0 + i, s.r[i] * vol); }
};
// grillon : trois groupes de « cri-cri » (silence gêné), fabriqué ici
function grillon(t, vol = .13) {
  for (let g = 0; g < 3; g++) for (let k = 0; k < 4; k++) {
    const s0 = Math.floor((t + g * .62 + k * .052) * SR), d = .03;
    for (let i = 0; i < d * SR; i++) { const x = i / SR; both(s0 + i, (Math.sin(2 * Math.PI * 4350 * x) + .35 * Math.sin(2 * Math.PI * 4470 * x)) * Math.sin(Math.PI * x / d) ** 2 * vol, .62); }
  }
}
// « ba-doum-tss » : caisse claire, tom, cymbale (chute d'un gag), fabriqué ici
function badoumtss(t, vol = 1) {
  const peau = (t, f0, f1, d, v, bruit) => { const s0 = Math.floor(t * SR); let ph = 0, lp = 0; for (let i = 0; i < d * SR; i++) { const x = i / SR; ph += 2 * Math.PI * (f1 + (f0 - f1) * Math.exp(-x * 28)) / SR; lp += (rnd() - lp) * .7; both(s0 + i, (Math.sin(ph) * Math.exp(-x * 13) + lp * bruit * Math.exp(-x * 24)) * v * vol); } };
  peau(t, 260, 185, .25, .2, .9); peau(t + .15, 190, 98, .4, .3, .15); peau(t + .34, 120, 55, .3, .22, 0);
  const s0 = Math.floor((t + .34) * SR); let h1 = 0, h2 = 0;
  for (let i = 0; i < 1.3 * SR; i++) { const x = i / SR, n = rnd(); h1 += (n - h1) * .45; h2 += ((n - h1) - h2) * .85; both(s0 + i, h2 * Math.exp(-x * 4.2) * Math.min(1, i / 40) * .13 * vol, .58); }
}
// sifflement de micro (larsen), très court et doux
function larsen(t, vol = 1) { const s0 = Math.floor(t * SR); let ph = 0; for (let i = 0; i < .42 * SR; i++) { const x = i / SR; ph += 2 * Math.PI * (1750 + 260 * Math.min(1, x / .2)) / SR; both(s0 + i, (Math.sin(ph) + .25 * Math.sin(2 * ph)) * Math.sin(Math.PI * Math.min(1, x / .42)) ** 1.5 * .075 * vol, .55); } }
// voix furieuse au bout du fil : un « wah-wah » nasillard, sans aucun mot
function furieux(t, vol = 1) {
  const s0 = Math.floor(t * SR), d = 1.75; let ph = 0, lo = 0, ba = 0, hp = 0, av = 0;
  for (let i = 0; i < d * SR; i++) {
    const x = i / SR, u = x * 5.6 + .35 * Math.sin(x * 9), syl = Math.sin(Math.PI * (u % 1)) ** .7, f0 = 190 + 70 * Math.sin(2 * Math.PI * .9 * x) + 70 * syl;
    ph += f0 / SR; const scie = 2 * (ph % 1) - 1, fc = 620 + 1150 * syl, f = 2 * Math.sin(Math.PI * fc / SR); lo += f * ba; const hi = scie - lo - .32 * ba; ba += f * hi;
    hp = .965 * (hp + ba - av); av = ba; both(s0 + i, Math.tanh(hp * 1.6) * syl * Math.min(1, x / .05) * Math.min(1, (d - x) / .12) * .12 * vol, .3);
  }
}
const FAITS = { furieux, larsen, store: (t, v) => { whoosh(t, .3, .34 * v); thump(t + .2, .5 * v); for (let i = 0; i < 6; i++) click(t + .2 + i * (.05 + i * .006), .62 * v * (1 - i * .13)); }, cogne: (t, v) => { thump(t, .75 * v); thump(t + .02, .4 * v); click(t, .5 * v); }, grillons: (t, v) => grillon(t, .17 * v), badoumtss: (t, v) => badoumtss(t, 1.4 * v) };
for (const e of tl.events) {
  if (e.type === "sfx") FAITS[e.name] ? FAITS[e.name](e.t, e.vol) : jouer(e.name, e.t, .75 * e.vol);
  if (e.type === "eclair") jouer("tonnerre", e.t + .3, .2);   // loin derrière la voix
}
blip(tl.outroStart, 700, 1400, 0.14, 0.2); ding(tl.outroStart + 0.12, 1046, 0.08);
writeWav(path.join(BUILD, "sfx.wav"), SL, SRr);
console.log("Musique et bruitages :", (LEN / SR).toFixed(1), "s");
