// Fausse voix locale, pour tester la chaîne sans moteur de voix : même contrat que la vraie commande (voir tts.mjs).
// Chaque réplique devient un wav muet (24 kHz mono), d'une durée estimée d'après le texte comme scripts/maquette.mjs,
// et ses mots sont répartis selon leur longueur.
// Usage : CEL_VOIX=locale CEL_VOIX_CMD="node scripts/fausse-voix.mjs" npm run video -- <episode>
//         (ou directement : node scripts/fausse-voix.mjs <entree.json> <dossier de sortie>)
import fs from "node:fs";
import path from "node:path";

const [entree, sortie] = process.argv.slice(2);
if (!entree || !sortie) { console.error("Usage : node scripts/fausse-voix.mjs <entree.json> <dossier de sortie>"); process.exit(1); }
const SR = 24000;
fs.mkdirSync(sortie, { recursive: true });
for (const { id, texte } of JSON.parse(fs.readFileSync(entree, "utf8"))) {
  const duree = 0.25 + texte.length / 17.5, n = Math.round(duree * SR);
  const wav = Buffer.alloc(44 + n * 2);   // échantillons à zéro : silence
  wav.write("RIFF", 0); wav.writeUInt32LE(36 + n * 2, 4); wav.write("WAVE", 8);
  wav.write("fmt ", 12); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(SR, 24); wav.writeUInt32LE(SR * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34);
  wav.write("data", 36); wav.writeUInt32LE(n * 2, 40);
  fs.writeFileSync(path.join(sortie, id + ".wav"), wav);
  const mots = texte.split(/\s+/).filter(Boolean), total = mots.reduce((s, m) => s + m.length + 1, 0);
  let acc = 0;
  const liste = mots.map(mot => {
    const debut = duree * 0.95 * acc / total; acc += mot.length + 1;
    return { mot, debut: +debut.toFixed(3), fin: +(duree * 0.95 * (acc - 1) / total).toFixed(3) };
  });
  fs.writeFileSync(path.join(sortie, id + ".json"), JSON.stringify(liste));
}
console.log("fausse voix :", sortie);
