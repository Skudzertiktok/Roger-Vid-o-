// Contrôle des voix : chaque réplique générée est retranscrite par la reconnaissance vocale d'ElevenLabs,
// puis comparée au texte attendu (mots mal prononcés, balises d'émotion lues à voix haute…)
// et aux sous-titres (un mot affiché plus de 0,3 s avant ou après qu'il est prononcé est signalé).
// Le dernier mot est contrôlé à part : la synthèse coupe parfois la fin d'une réplique (« au nom de… » sans « Test »).
// Usage : node scripts/verifier-voix.mjs <episode> [id1,id2,...]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { alignTokens, transcribe, spellNumber } from "./aligne.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");   // marche aussi avec espaces et accents
const EP = process.argv[2];
const only = process.argv[3] ? process.argv[3].split(",") : null;
const voices = JSON.parse(fs.readFileSync(path.join(ROOT, "build", EP, "voices.json"), "utf8"));
let KEY = process.env.ELEVENLABS_API_KEY;
if (!KEY) { const out = execFileSync("reg", ["query", "HKCU\\Environment", "/v", "ELEVENLABS_API_KEY"], { encoding: "utf8" }); KEY = out.match(/ELEVENLABS_API_KEY\s+REG_\w+\s+(\S+)/)[1]; }

const norm = s => s.toLowerCase()
  .replace(/\[[^\]]*\]/g, " ")                       // balises d'émotion
  .replace(/\bi\.a\.?/g, "ia")
  .replace(/\b(\d{1,3})\b/g, (m, n) => spellNumber(n))   // 9 -> neuf, 20 -> vingt
  .normalize("NFD").replace(/[̀-ͯ]/g, "")
  .replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
function similarity(a, b) {
  const m = a.length, n = b.length; if (!m || !n) return 0;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) { const cur = [i]; for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; }
  return 1 - prev[n] / Math.max(m, n);
}

let alerts = 0;
for (const l of voices.lines) {
  if (only && !only.includes(l.id)) continue;
  let res;
  try { res = await transcribe(path.join(ROOT, l.wav), KEY, path.join(ROOT, "build", "audio", "cache")); }
  catch (e) { console.log(l.id, e.message); continue; }
  const heard = res.text;
  const expected = l.tts || l.text;
  const sim = similarity(norm(expected), norm(heard));
  const tagSpoken = /\b(sighs|stressed|surprised|curious|thoughtful|determined|skeptical|excited|laughs)\b/i.test(heard);
  // synchro : l'instant où les sous-titres affichent chaque mot, comparé à l'instant où il est prononcé
  const ref = alignTokens(l.words.map(w => w.text), res.words, l.duration);
  const lag = Math.max(0, ...ref.map((r, i) => Math.abs(r.start - l.words[i].start)));
  const fin = s => norm(s).split(" ").filter(Boolean).slice(-2).join(""), a = fin(expected), b = fin(heard);
  const coupee = !a.endsWith(b.slice(-3)) && similarity(a, b) < 0.6 && !/[0-9]/.test(heard.slice(-8));   // les derniers mots attendus ne sont pas ceux entendus
  const flag = sim < 0.85 || tagSpoken || lag > 0.3 || coupee;
  if (flag) alerts++;
  console.log(`${flag ? "⚠" : "✓"} ${l.id} [${l.speaker}] ${(sim * 100).toFixed(0)} %  synchro ±${lag.toFixed(2)} s  ${coupee ? "FIN COUPÉE ?  " : ""}entendu : ${heard}`);
}
console.log(alerts ? `${alerts} réplique(s) à vérifier.` : "Toutes les répliques correspondent au texte et aux sous-titres.");
