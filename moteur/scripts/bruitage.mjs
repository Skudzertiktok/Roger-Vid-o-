// Fabrique un bruitage avec ElevenLabs (compris dans l'abonnement, usage commercial autorisé) et le range dans sons/<nom>.wav.
// Un son déjà fabriqué n'est jamais refait (rien n'est payé deux fois) : supprimer le fichier pour le refaire.
// Usage : node scripts/bruitage.mjs <nom> <durée en secondes> "<description en anglais>"
// Dans script.json : "sfx": { "name": "<nom>", "at": "debut" | "fin" | "<un mot>" }
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const ffmpeg = require("ffmpeg-static");
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [nom, duree, texte] = process.argv.slice(2);
if (!nom || !duree || !texte) { console.error('Usage : node scripts/bruitage.mjs <nom> <durée> "<description>"'); process.exit(1); }
const dir = path.join(ROOT, "sons"), wav = path.join(dir, nom + ".wav");
fs.mkdirSync(dir, { recursive: true });
if (fs.existsSync(wav)) { console.log("déjà là :", wav); process.exit(0); }
let KEY = process.env.ELEVENLABS_API_KEY;
if (!KEY) KEY = execFileSync("reg", ["query", "HKCU\\Environment", "/v", "ELEVENLABS_API_KEY"], { encoding: "utf8" }).match(/ELEVENLABS_API_KEY\s+REG_\w+\s+(\S+)/)[1];
const r = await fetch("https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128", {
  method: "POST", headers: { "xi-api-key": KEY, "Content-Type": "application/json" },
  body: JSON.stringify({ text: texte, duration_seconds: +duree, prompt_influence: 0.6, ...(nom.startsWith("amb_") ? { loop: true } : {}) }),   // ambiances : boucle sans raccord
});
if (!r.ok) { console.error(`ElevenLabs a refusé (${r.status}) : ${(await r.text()).slice(0, 200)}`); process.exit(1); }
const mp3 = path.join(dir, nom + ".mp3");
fs.writeFileSync(mp3, Buffer.from(await r.arrayBuffer()));
// silence de début retiré (pas pour les ambiances « amb_… », trop douces), volume ramené à un niveau commun
execFileSync(ffmpeg, ["-y", "-loglevel", "error", "-i", mp3, "-af", (nom.startsWith("amb_") ? "" : "silenceremove=start_periods=1:start_threshold=-42dB,") + "loudnorm=I=-18:TP=-2:LRA=11", "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le", wav]);
fs.rmSync(mp3);
console.log("bruitage :", wav);
