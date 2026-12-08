// Outils partagés par tts.mjs et verifier-voix.mjs :
//  - transcribe() : reconnaissance vocale ElevenLabs (texte + heure de chaque mot), gardée en cache ;
//  - alignTokens() : cale chaque mot du sous-titre sur le mot réellement prononcé, même quand les deux textes
//    diffèrent (« 9h » affiché, « neuf heures » prononcé ; ponctuation ; soupir ou rire avant les mots).
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const NUMBERS = ["zero", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize", "dix-sept", "dix-huit", "dix-neuf", "vingt"];
const TENS = { 30: "trente", 40: "quarante", 50: "cinquante", 60: "soixante", 100: "cent" };
// « 20 » écrit par la reconnaissance vocale = « vingt » écrit dans le texte lu
export const spellNumber = n => NUMBERS[+n] ?? TENS[+n] ?? String(n);

// forme simplifiée d'un mot pour comparer l'écrit et l'oral : « IA, » -> « ia », « 9h. » -> « neufheures »
export function normWord(s) {
  return s.toLowerCase()
    .replace(/\bi\.a\.?/g, "ia")
    .replace(/(\d+)\s*h\b/g, (m, n) => spellNumber(n) + "heures")
    .replace(/\d+/g, n => spellNumber(n))
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

function lev(a, b) {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}
const sim = (a, b) => (a && b ? 1 - lev(a, b) / Math.max(a.length, b.length) : 0);

// Reconnaissance vocale d'un fichier .wav, en cache (clé = contenu du fichier) : rien n'est payé deux fois.
export async function transcribe(wavFile, key, cacheDir) {
  const buf = fs.readFileSync(wavFile);
  const hash = crypto.createHash("sha1").update(buf).digest("hex").slice(0, 16);
  const cache = path.join(cacheDir, `stt-${hash}.json`);
  if (fs.existsSync(cache)) return JSON.parse(fs.readFileSync(cache, "utf8"));
  const fd = new FormData();
  fd.append("model_id", "scribe_v1");
  fd.append("language_code", "fra");
  fd.append("timestamps_granularity", "word");
  fd.append("file", new Blob([buf], { type: "audio/wav" }), "ligne.wav");
  const r = await fetch("https://api.elevenlabs.io/v1/speech-to-text", { method: "POST", headers: { "xi-api-key": key }, body: fd });
  if (!r.ok) throw new Error(`reconnaissance vocale refusée (${r.status})`);
  const j = await r.json();
  const out = {
    text: j.text || "",
    words: (j.words || []).filter(w => w.type !== "spacing").map(w => ({ text: w.text, start: +(+w.start).toFixed(3), type: w.type })),
  };
  fs.mkdirSync(cacheDir, { recursive: true });
  fs.writeFileSync(cache, JSON.stringify(out));
  return out;
}

// tokens : mots du sous-titre ; spoken : [{ text, start }] mots prononcés (synthèse ou reconnaissance vocale).
// Alignement par programmation dynamique ; les mots sans correspondance sont placés entre leurs voisins.
export function alignTokens(tokens, spoken, duration) {
  const toks = tokens.map(text => ({ text, n: normWord(text) }));
  const sp = spoken.filter(w => w.type !== "audio_event").map(w => ({ start: w.start, n: normWord(w.text) })).filter(w => w.n);
  const starts = new Array(toks.length).fill(null);
  const real = [];                                   // mots affichés qui se prononcent (pas « … » seul)
  toks.forEach((t, k) => { if (t.n) real.push(k); });

  if (sp.length && real.length) {
    const I = real.length, J = sp.length, INF = 1e9;
    const n = i => toks[real[i]].n;
    const D = Array.from({ length: I + 1 }, () => new Array(J + 1).fill(INF));
    const B = Array.from({ length: I + 1 }, () => new Array(J + 1).fill(null));
    D[0][0] = 0;
    for (let i = 0; i <= I; i++) for (let j = 0; j <= J; j++) {
      const d = D[i][j];
      if (d >= INF) continue;
      const go = (ni, nj, cost, move) => {
        if (ni > I || nj > J || d + cost >= D[ni][nj]) return;
        D[ni][nj] = d + cost; B[ni][nj] = { i, j, move };
      };
      if (i < I && j < J) go(i + 1, j + 1, 1 - sim(n(i), sp[j].n), "1-1");
      if (i < I && j + 1 < J) go(i + 1, j + 2, 1.1 - sim(n(i), sp[j].n + sp[j + 1].n), "1-2");   // « 9h » = « neuf heures »
      if (i + 1 < I && j < J) go(i + 2, j + 1, 1.1 - sim(n(i) + n(i + 1), sp[j].n), "2-1");
      if (i < I) go(i + 1, j, 1, "affiché seul");
      if (j < J) go(i, j + 1, 1, "prononcé seul");
    }
    for (let i = I, j = J; B[i][j]; ) {
      const { i: pi, j: pj, move } = B[i][j];
      if (move === "1-1" || move === "1-2") starts[real[pi]] = sp[pj].start;
      if (move === "2-1") {
        const next = pj + 1 < J ? sp[pj + 1].start : duration;
        starts[real[pi]] = sp[pj].start;
        starts[real[pi + 1]] = sp[pj].start + (next - sp[pj].start) / 2;
      }
      i = pi; j = pj;
    }
  }

  // mots sans correspondance : répartis selon leur place dans la phrase, entre les voisins connus
  const pos = []; let acc = 0;
  toks.forEach(t => { pos.push(acc); acc += t.text.length + 1; });
  const end = duration * 0.95;
  for (let k = 0; k < toks.length; k++) {
    if (starts[k] !== null || !toks[k].n) continue;
    let p = k - 1; while (p >= 0 && (starts[p] === null || !toks[p].n)) p--;
    let q = k + 1; while (q < toks.length && (starts[q] === null || !toks[q].n)) q++;
    const t0 = p >= 0 ? starts[p] : 0, x0 = p >= 0 ? pos[p] : 0;
    const t1 = q < toks.length ? starts[q] : end, x1 = q < toks.length ? pos[q] : acc;
    starts[k] = t0 + (t1 - t0) * (pos[k] - x0) / Math.max(1, x1 - x0);
  }
  // ponctuation seule (« … ») : apparaît avec le mot suivant
  for (let k = toks.length - 1; k >= 0; k--) if (starts[k] === null) starts[k] = k + 1 < toks.length ? starts[k + 1] : (k > 0 ? starts[k - 1] : 0);
  for (let k = 1; k < starts.length; k++) if (starts[k] < starts[k - 1]) starts[k] = starts[k - 1];
  return toks.map((t, k) => ({ text: t.text, start: +Math.max(0, starts[k]).toFixed(3) }));
}
