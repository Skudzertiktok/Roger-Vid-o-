// Mixage du son : les voix devant, la musique et l'ambiance loin derrière, à niveau constant (le fond ne « respire » pas).
// C'est ici, et seulement ici, qu'on règle les volumes de fond de TOUTES les vidéos.
//   node scripts/son.mjs <episode>   -> refait musique, bruitages et mixage, puis remplace le son de out/<episode>.mp4
//                                       sans toucher à l'image (quelques secondes)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const ffmpeg = require("ffmpeg-static");
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// ---------- réglages : combien de décibels SOUS les voix (plus le chiffre est grand, plus c'est discret) ----------
const SOUS_LES_VOIX = {
  musique: 17,
  ambiance: { orage: 24, pluie: 25, neige: 27, matin: 28, aube: 29, soir: 28, ete: 29, machine: 30, feu: 30, fuite: 31, jardin: 29, plage: 30 },
};
const BRUITAGES = 0.55;      // clavier, bandeaux, pastilles (les bruitages des gags compensent dans music.mjs)
const ECART = 0.6;           // part du réglage « gainDb » de chaque personnage (garde l'écart Léo / Claude déjà validé)
const VOIX = -20;            // chaque réplique est ramenée à ce volume (LUFS), avant le réglage final
const EFFETS = { micro: ",highpass=f=200,aecho=0.85:0.75:90|185|290:0.34|0.2|0.1" };   // champ « effet » d'une réplique : voix dans un micro, avec l'écho de la salle
const FINAL = -14;           // volume final de la vidéo, celui de TikTok

// « repete » : une réplique de moins d'une demi-seconde (« Qui ?! ») est trop courte pour être mesurée seule ; on la mesure en boucle.
const lufs = (file, repete = 0) => {
  const out = spawnSync(ffmpeg, ["-hide_banner", ...(repete ? ["-stream_loop", String(repete)] : []), "-i", file, "-af", "ebur128=framelog=quiet", "-f", "null", "-"], { encoding: "utf8" }).stderr || "";
  const all = [...out.matchAll(/I:\s+(-?[\d.]+) LUFS/g)];
  return all.length ? parseFloat(all[all.length - 1][1]) : VOIX;
};

export function mixer(EP) {
  const BUILD = path.join(ROOT, "build", EP);
  const tl = JSON.parse(fs.readFileSync(path.join(BUILD, "timeline.json"), "utf8"));
  const musique = path.join(BUILD, "music.wav"), sfx = path.join(BUILD, "sfx.wav"), amb = path.join(BUILD, "ambiance.wav");
  const avecAmbiance = !!tl.ambiance && fs.existsSync(amb);
  const inputs = ["-i", musique, "-i", sfx, ...(avecAmbiance ? ["-i", amb] : [])], k0 = avecAmbiance ? 3 : 2, f = [];
  // voix : chaque réplique au même volume, puis le réglage du personnage (gainDb dans script.json)
  tl.lines.forEach((l, k) => {
    const wav = path.join(ROOT, l.wav);
    inputs.push("-i", wav);
    const ms = Math.round(l.start * 1000), gain = Math.max(-12, Math.min(12, VOIX - lufs(wav, l.duration < 1.2 ? 6 : 0) + ECART * ((tl.gains || {})[l.speaker] ?? 0)));
    f.push(`[${k + k0}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=${gain.toFixed(2)}dB${EFFETS[l.effet] ?? ""},adelay=${ms}|${ms},apad[v${k}]`);
  });
  f.push(`${tl.lines.map((_, k) => `[v${k}]`).join("")}amix=inputs=${tl.lines.length}:normalize=0:duration=longest,asplit=2[vox][key]`);
  // musique : basse, et un peu plus basse encore quand quelqu'un parle (mouvement lent, qu'on n'entend pas)
  f.push(`[0:a]volume=${(VOIX - SOUS_LES_VOIX.musique - lufs(musique)).toFixed(2)}dB[mus]`);
  f.push("[mus][key]sidechaincompress=threshold=0.03:ratio=2.5:attack=80:release=900[fond]");
  f.push(`[1:a]volume=${BRUITAGES}[bruits]`);
  const pistes = ["[vox]", "[fond]", "[bruits]"];
  if (avecAmbiance) {   // ambiance : toujours au même niveau, comme un vrai bruit de fond
    f.push(`[2:a]highpass=f=130,volume=${(VOIX - (SOUS_LES_VOIX.ambiance[tl.ambiance] ?? 27) - lufs(amb)).toFixed(2)}dB[amb]`);
    pistes.push("[amb]");
  }
  f.push(`${pistes.join("")}amix=inputs=${pistes.length}:normalize=0:duration=first[a]`);
  const brut = path.join(BUILD, "mix-brut.wav"), mix = path.join(BUILD, "mix.wav");
  let r = spawnSync(ffmpeg, ["-y", "-loglevel", "error", ...inputs, "-filter_complex", f.join(";"), "-map", "[a]", "-t", String(tl.total), "-ar", "48000", "-c:a", "pcm_f32le", brut], { stdio: "inherit" });
  if (r.status !== 0) process.exit(r.status ?? 1);
  // volume final : un seul réglage pour toute la vidéo (pas de remontée automatique du fond dans les silences), pics arrondis
  r = spawnSync(ffmpeg, ["-y", "-loglevel", "error", "-i", brut, "-af", `volume=${(FINAL - lufs(brut)).toFixed(2)}dB,alimiter=limit=0.84:attack=4:release=80:level=disabled`, "-c:a", "pcm_s16le", mix], { stdio: "inherit" });
  if (r.status !== 0) process.exit(r.status ?? 1);
  fs.rmSync(brut);
  return mix;
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  const EP = process.argv[2], video = path.join(ROOT, "out", EP + ".mp4"), tmp = path.join(ROOT, "out", EP + ".tmp.mp4");
  const m = spawnSync(process.execPath, [path.join(ROOT, "scripts", "music.mjs"), EP], { stdio: "inherit", cwd: ROOT });
  if (m.status !== 0) process.exit(m.status ?? 1);
  const mix = mixer(EP);
  const r = spawnSync(ffmpeg, ["-y", "-loglevel", "error", "-i", video, "-i", mix, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", tmp], { stdio: "inherit" });
  if (r.status !== 0) process.exit(r.status ?? 1);
  fs.renameSync(tmp, video);
  console.log("Son refait :", video);
}
