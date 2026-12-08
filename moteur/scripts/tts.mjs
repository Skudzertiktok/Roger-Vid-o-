// Génère les voix, les timings des mots et l'enveloppe audio pour la synchro labiale.
// Trois moteurs :
//   - voix locale si CEL_VOIX=locale : une commande externe (CEL_VOIX_CMD) fabrique les répliques, voir plus bas
//   - ElevenLabs (comme SystemIA) si une clé ELEVENLABS_API_KEY est disponible et qu'un voice_id est choisi
//   - sinon les voix neuronales gratuites de Microsoft Edge
// Usage : node scripts/tts.mjs <episode>   (lit videos/<episode>/script.json)
// Sortie : build/<episode>/voices.json + build/<episode>/audio/<id>.wav
//
// Voix locale (CEL_VOIX=locale) : la commande est lancée une fois par épisode, depuis la racine du projet, pour les
// répliques qui ne sont pas déjà en cache :   <CEL_VOIX_CMD> <entree.json> <dossier de sortie>
//   entree.json : [{ "id": "k01", "perso": "leo", "texte": "Claude, ma boutique est un mur !", "sous_titre": "…", "emotion": "surprised" }]
//     texte = champ « tts » (sinon « text ») sans les balises d'émotion entre crochets, c'est le texte à lire ;
//     sous_titre = champ « text », le texte affiché ; « emotion » (facultatif, à ignorer si inutile) = la première
//     balise, sans crochets.
//   sortie : pour chaque réplique, <id>.wav (WAV lisible par ffmpeg, toute fréquence, mono ou stéréo) et <id>.json, les
//     mots prononcés : [{ "mot": "Claude,", "debut": 0.12, "fin": 0.48 }] en secondes depuis le début du wav.
//   Code de sortie différent de 0 = échec (rien n'est mis en cache). CEL_VOIX_CMD vaut « python3 cel_tts.py » par défaut.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import crypto from "node:crypto";
import { execFileSync, spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { alignTokens, transcribe } from "./aligne.mjs";

const require = createRequire(import.meta.url);
const { MsEdgeTTS, OUTPUT_FORMAT } = require("msedge-tts");
const ffmpeg = require("ffmpeg-static");

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");   // marche aussi avec espaces et accents
const FPS = 30;
const LEAD_IN = 0.2;      // silence avant la première réplique
const SR = 48000;

const EP = process.argv[2];
if (!EP || !fs.existsSync(path.join(ROOT, "videos", EP, "script.json"))) {
  console.error("Indique l'épisode : node scripts/tts.mjs <dossier de videos/>"); process.exit(1);
}
const script = JSON.parse(fs.readFileSync(path.join(ROOT, "videos", EP, "script.json"), "utf8"));
const GAP = script.gap ?? 0.3;   // respiration entre deux répliques
const BUILD = path.join(ROOT, "build", EP);
const outDir = path.join(BUILD, "audio");
const cacheDir = path.join(ROOT, "build", "audio", "cache");   // cache partagé entre épisodes
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(cacheDir, { recursive: true });

// ---------- clé ElevenLabs : variable d'environnement, fichier .env, ou variable utilisateur Windows ----------
function elevenKey() {
  if (process.env.ELEVENLABS_API_KEY) return process.env.ELEVENLABS_API_KEY.trim();
  const envFile = path.join(ROOT, ".env");
  if (fs.existsSync(envFile)) {
    const m = fs.readFileSync(envFile, "utf8").match(/^\s*ELEVENLABS_API_KEY\s*=\s*"?([^"\r\n]+)"?/m);
    if (m) return m[1].trim();
  }
  if (process.platform === "win32") {
    try {
      const out = execFileSync("reg", ["query", "HKCU\\Environment", "/v", "ELEVENLABS_API_KEY"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
      const m = out.match(/ELEVENLABS_API_KEY\s+REG_\w+\s+(\S+)/);
      if (m) return m[1].trim();
    } catch { /* pas de clé */ }
  }
  return null;
}
const LOCALE = (process.env.CEL_VOIX || "").trim().toLowerCase() === "locale";
const KEY = LOCALE ? null : elevenKey();   // voix locale : ni ElevenLabs ni reconnaissance vocale en ligne

function readWavMono(file) {
  const buf = fs.readFileSync(file);
  let off = 12;
  while (off < buf.length) {
    const id = buf.toString("ascii", off, off + 4);
    const size = buf.readUInt32LE(off + 4);
    if (id === "data") return new Int16Array(buf.buffer.slice(buf.byteOffset + off + 8, buf.byteOffset + off + 8 + size));
    off += 8 + size;
  }
  throw new Error("pas de chunk data dans " + file);
}

function envelope(samples) {
  const hop = SR / FPS;
  const n = Math.ceil(samples.length / hop);
  const env = [];
  let max = 1e-6;
  for (let i = 0; i < n; i++) {
    let s = 0, c = 0;
    for (let j = Math.floor(i * hop); j < Math.min(samples.length, Math.floor((i + 1) * hop)); j++) { s += (samples[j] / 32768) ** 2; c++; }
    const v = c ? Math.sqrt(s / c) : 0;
    env.push(v); if (v > max) max = v;
  }
  return env.map(v => +Math.min(1, v / (max * 0.8)).toFixed(3));
}

// ---------- moteur Edge (gratuit) ----------
async function edgeTTS(text, v) {
  const tts = new MsEdgeTTS();
  await tts.setMetadata(v.name, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3, { wordBoundaryEnabled: true });
  const dir = fs.mkdtempSync(path.join(cacheDir, "edge-"));
  const { audioFilePath, metadataFilePath } = await tts.toFile(dir, text, { rate: v.rate, pitch: v.pitch });
  tts.close();
  let words = [];
  if (metadataFilePath && fs.existsSync(metadataFilePath)) {
    const meta = JSON.parse(fs.readFileSync(metadataFilePath, "utf8")).Metadata.filter(m => m.Type === "WordBoundary");
    const first = meta.length ? meta[0].Data.Offset : 0;
    words = meta.map(m => ({ text: m.Data.text.Text, start: +((m.Data.Offset - first) / 1e7).toFixed(3) }));
  }
  const audio = fs.readFileSync(audioFilePath);
  fs.rmSync(dir, { recursive: true, force: true });
  return { audio, words };
}

// ---------- moteur ElevenLabs (voix utilisées par SystemIA) ----------
async function elevenTTS(text, v) {
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(v.voice_id)}/with-timestamps?output_format=mp3_44100_128`;
  const body = { text, model_id: v.model || "eleven_v4" };
  // réglages facultatifs : sans eux, la voix garde ses réglages par défaut
  const settings = {};
  for (const k of ["stability", "similarity_boost", "style", "speed"]) if (v[k] !== undefined) settings[k] = v[k];
  if (Object.keys(settings).length) body.voice_settings = settings;
  const res = await fetch(url, {
    method: "POST",
    headers: { "xi-api-key": KEY, "Content-Type": "application/json", "Accept": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`ElevenLabs a refusé la demande (${res.status}) : ${(await res.text()).slice(0, 300)}`);
  const j = await res.json();
  const al = j.alignment || j.normalized_alignment;
  const words = [];
  if (al) {
    let cur = null, inTag = false;
    al.characters.forEach((ch, i) => {
      // les balises d'émotion [sighs], [excited]… ne sont pas des mots : on les ignore
      if (ch === "[") { inTag = true; cur = null; return; }
      if (inTag) { if (ch === "]") inTag = false; return; }
      if (/\s/.test(ch)) { cur = null; return; }
      if (!cur) { cur = { text: "", start: al.character_start_times_seconds[i] }; words.push(cur); }
      cur.text += ch;
    });
    const first = words.length ? words[0].start : 0;
    words.forEach(w => w.start = +(w.start - first).toFixed(3));
  }
  return { audio: Buffer.from(j.audio_base64, "base64"), words };
}

// ---------- voix locale : une commande externe, lancée une fois pour toutes les répliques absentes du cache ----------
const LOCALE_CMD = (process.env.CEL_VOIX_CMD || "python3 cel_tts.py").trim();
const BALISE = /\[([^\]]*)\]/g;
const texteLocal = s => s.replace(BALISE, " ").replace(/\s+/g, " ").trim();   // les balises d'émotion ne sont pas lues
const emotionLocale = s => [...s.matchAll(BALISE)].map(m => m[1].trim()).find(Boolean);
const cleLocale = (perso, texte) => "locale-" + crypto.createHash("sha1").update(JSON.stringify(["locale", LOCALE_CMD, perso, texte])).digest("hex").slice(0, 16);
function voixLocales(lines) {
  const todo = [], vus = new Set();
  for (const l of lines) {
    const texte = texteLocal(l.tts || l.text), cle = cleLocale(l.speaker, texte);
    if (vus.has(cle) || (fs.existsSync(path.join(cacheDir, cle + ".wav")) && fs.existsSync(path.join(cacheDir, cle + ".json")))) continue;
    vus.add(cle);
    const emotion = emotionLocale(l.tts || "");
    todo.push({ cle, item: { id: l.id, perso: l.speaker, texte, sous_titre: l.text, ...(emotion ? { emotion } : {}) } });
  }
  if (!todo.length) return;
  const dir = path.join(BUILD, "voix-locale"), entree = path.join(dir, "entree.json"), sortie = path.join(dir, "sortie");
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(sortie, { recursive: true });
  fs.writeFileSync(entree, JSON.stringify(todo.map(x => x.item), null, 1));
  const q = s => `"${s.replace(/(["\\$`])/g, "\\$1")}"`;
  console.log(`Voix locale : ${todo.length} réplique(s) -> ${LOCALE_CMD}`);
  const r = spawnSync(`${LOCALE_CMD} ${q(entree)} ${q(sortie)}`, { shell: true, stdio: "inherit", cwd: ROOT });
  if (r.status !== 0) { console.error(`La voix locale a échoué (code ${r.status ?? r.signal}) : ${LOCALE_CMD}`); process.exit(1); }
  for (const { cle, item } of todo) {
    const wav = path.join(sortie, item.id + ".wav"), mots = path.join(sortie, item.id + ".json");
    if (!fs.existsSync(wav) || !fs.existsSync(mots)) { console.error(`Voix locale : ${item.id}.wav ou ${item.id}.json manquant dans ${sortie}`); process.exit(1); }
    const words = JSON.parse(fs.readFileSync(mots, "utf8"));
    if (!Array.isArray(words) || words.some(w => typeof w.mot !== "string" || !Number.isFinite(+w.debut))) { console.error(`Voix locale : ${item.id}.json n'est pas une liste [{ mot, debut, fin }]`); process.exit(1); }
    fs.copyFileSync(wav, path.join(cacheDir, cle + ".wav"));
    fs.writeFileSync(path.join(cacheDir, cle + ".json"), JSON.stringify(words.map(w => ({ mot: w.mot, debut: +w.debut, fin: +(w.fin ?? w.debut) }))));
  }
}

function writeWavMono(file, samples) {
  const buf = Buffer.alloc(44 + samples.length * 2);
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + samples.length * 2, 4); buf.write("WAVE", 8);
  buf.write("fmt ", 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write("data", 36); buf.writeUInt32LE(samples.length * 2, 40);
  Buffer.from(samples.buffer, samples.byteOffset, samples.length * 2).copy(buf, 44);
  fs.writeFileSync(file, buf);
}
// silences de début et de fin retirés (seuil -45 dB, comme pour les autres voix) ; renvoie le temps coupé au début,
// à retirer de l'heure des mots. Un fichier entièrement muet (fausse voix de test) est gardé tel quel.
function rogneLocale(src, wav) {
  execFileSync(ffmpeg, ["-y", "-loglevel", "error", "-i", src, "-ar", String(SR), "-ac", "1", "-c:a", "pcm_s16le", wav]);
  const s = readWavMono(wav), seuil = 32768 * 10 ** (-45 / 20);
  let a = 0, b = s.length - 1;
  while (a < s.length && Math.abs(s[a]) < seuil) a++;
  if (a >= s.length) return 0;
  while (b > a && Math.abs(s[b]) < seuil) b--;
  writeWavMono(wav, s.slice(a, b + 1));
  return a / SR;
}

// ---------- synthèse avec cache (ne repaie pas les crédits ElevenLabs pour une réplique inchangée) ----------
async function synth(text, voice, speaker) {
  if (LOCALE) {
    const cle = cleLocale(speaker, texteLocal(text));
    const words = JSON.parse(fs.readFileSync(path.join(cacheDir, cle + ".json"), "utf8")).map(w => ({ text: w.mot, start: w.debut, end: w.fin }));
    return { file: path.join(cacheDir, cle + ".wav"), words, engine: "locale", cached: true };
  }
  const useEleven = !!(KEY && voice.elevenlabs && voice.elevenlabs.voice_id);
  const engine = useEleven ? "elevenlabs" : "edge";
  const params = useEleven ? voice.elevenlabs : voice.edge;
  const hash = crypto.createHash("sha1").update(JSON.stringify([engine, params, text])).digest("hex").slice(0, 16);
  const mp3 = path.join(cacheDir, hash + ".mp3"), meta = path.join(cacheDir, hash + ".json");
  if (fs.existsSync(mp3) && fs.existsSync(meta)) return { file: mp3, words: JSON.parse(fs.readFileSync(meta, "utf8")), engine, cached: true };
  const r = useEleven ? await elevenTTS(text, params) : await edgeTTS(text, params);
  fs.writeFileSync(mp3, r.audio); fs.writeFileSync(meta, JSON.stringify(r.words));
  return { file: mp3, words: r.words, engine, cached: false };
}

const timeline = { fps: FPS, lines: [] };
let t = LEAD_IN;
const avantLocale = new Set(LOCALE ? fs.readdirSync(cacheDir) : []);
if (LOCALE) voixLocales(script.lines);

for (const line of script.lines) {
  const voice = script.voices[line.speaker];
  const r = await synth(line.tts || line.text, voice, line.speaker);
  const { file, engine } = r;
  const cached = engine === "locale" ? avantLocale.has(path.basename(file)) : r.cached;

  const wav = path.join(outDir, line.id + ".wav");
  // supprime les silences de début/fin pour un rythme serré (voix locale : l'heure des mots recule d'autant)
  let coupe = 0;
  if (engine === "locale") coupe = rogneLocale(file, wav);
  else execFileSync(ffmpeg, ["-y", "-loglevel", "error", "-i", file,
    "-af", "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse",
    "-ar", String(SR), "-ac", "1", "-c:a", "pcm_s16le", wav]);
  const samples = readWavMono(wav);
  // « quoi ? » : la ponctuation isolée rejoint le mot précédent, comme dans les sous-titres
  const words = [];
  for (const w of r.words) {
    if (/^[?!:;»]+$/.test(w.text) && words.length) words[words.length - 1].text += " " + w.text;
    else words.push({ ...w, start: +Math.max(0, w.start - coupe).toFixed(3) });
  }
  const duration = samples.length / SR;

  // mots affichés (texte d'écran) calés sur les timings de la voix
  const tokens = [];
  for (const w of line.text.split(/\s+/).filter(Boolean)) {
    if (tokens.at(-1) === "«" || (/^[?!:;»][?!:;».,…]*$/.test(w) && tokens.length)) tokens[tokens.length - 1] += " " + w; // « quoi ? » reste collé
    else tokens.push(w);
  }
  // Heure de chaque mot. Avec une balise d'émotion (soupir, rire…), l'alignement de la synthèse se décale ; et quand
  // le texte lu n'a pas les mêmes mots que le sous-titre (« .env » / « point env »), l'appariement peut se tromper :
  // on mesure alors le vrai fichier audio avec la reconnaissance vocale (en cache, payée une seule fois).
  const compte = s => s.replace(/\[[^\]]*\]/g, " ").split(/\s+/).filter(w => /[\p{L}\d]/u.test(w)).length;
  let spoken = words, source = "synthèse";
  if (engine === "elevenlabs" && line.tts && (/\[[^\]]+\]/.test(line.tts) || compte(line.tts) !== compte(line.text))) {
    try {
      const heard = await transcribe(wav, KEY, cacheDir);
      if (heard.words.some(w => w.type === "word")) { spoken = heard.words; source = "reconnaissance vocale"; }
    } catch (e) { console.log(`  ${line.id} : ${e.message}, mots calés sur la synthèse`); }
  }
  const subs = alignTokens(tokens, spoken, duration);

  timeline.lines.push({ ...line, start: +t.toFixed(3), duration: +duration.toFixed(3), words: subs, env: envelope(samples), wav: path.relative(ROOT, wav).replace(/\\/g, "/") });
  console.log(`${line.id} [${line.speaker}] ${engine}${cached ? " (cache)" : ""}  ${duration.toFixed(2)}s  mots calés par ${source}`);
  t += duration + GAP + (line.pauseAfter || 0);
}

fs.writeFileSync(path.join(BUILD, "voices.json"), JSON.stringify(timeline, null, 1));
const last = timeline.lines[timeline.lines.length - 1];
console.log(LOCALE ? `Voix locale (${LOCALE_CMD}).` : KEY ? "Clé ElevenLabs trouvée." : "Pas de clé ElevenLabs : voix Microsoft utilisées.");
console.log("Fin de la dernière réplique :", (last.start + last.duration).toFixed(2), "s");
