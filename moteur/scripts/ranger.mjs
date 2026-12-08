// Range un épisode fini dans le dossier qui contient le projet (TIKTOK CLAUDE VIDEOS) :
//   videos\ep.N - <titre>.mp4                  la vidéo prête à publier
//   videos\ep.N - <titre> - description.txt    le texte à coller sous la vidéo sur TikTok
// Le prompt n'est pas copié : il est écrit directement, et uniquement, dans prompts\prompt ep.N - <titre>.txt
// (envoyé à la main à ceux qui le demandent). Le script signale seulement s'il manque.
// Le titre vient du carton de fin (outro.title de script.json).
// Usage : node scripts/ranger.mjs <episode>   (lancé automatiquement à la fin de npm run video)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const EP = process.argv[2];
const num = parseInt((EP || "").match(/^ep0*(\d+)/)?.[1] ?? "", 10);
if (!num) { console.log(`${EP} : pas un épisode numéroté (epNN-…), rien à ranger.`); process.exit(0); }
const script = JSON.parse(fs.readFileSync(path.join(ROOT, "videos", EP, "script.json"), "utf8"));
const titre = (script.outro?.title || script.title).replace(/[\\/:*?"<>|]/g, "").trim();
const nom = `ep.${num} - ${titre}`;
const RANGE = path.resolve(ROOT, "..");
const dirVideos = path.join(RANGE, "videos"), dirPrompts = path.join(RANGE, "prompts");
fs.mkdirSync(dirVideos, { recursive: true });
fs.mkdirSync(dirPrompts, { recursive: true });
const pad = String(num).padStart(2, "0");
const copies = [
  [`${EP}.mp4`, path.join(dirVideos, `${nom}.mp4`)],
  [`ep${pad}-description.txt`, path.join(dirVideos, `${nom} - description.txt`)],
];
// Tout est copié et vérifié avant d'écrire la première ligne : une sortie coupée (« | Select-Object -First 1 ») ne peut plus interrompre une copie.
const compte = [];
for (const [file, dst] of copies) {
  const src = path.join(ROOT, "out", file);
  if (!fs.existsSync(src)) { compte.push(`pas encore écrit : out/${file}`); continue; }
  fs.copyFileSync(src, dst);
  if (fs.statSync(dst).size !== fs.statSync(src).size) throw new Error(`copie incomplète : ${dst}`);
  compte.push(`rangé : ${path.relative(RANGE, dst)}`);
}
compte.forEach(l => console.log(l));
const prompt = path.join(dirPrompts, `prompt ${nom}.txt`);
console.log(fs.existsSync(prompt) ? "prompt présent : " : "prompt à écrire : ", path.relative(RANGE, prompt));
