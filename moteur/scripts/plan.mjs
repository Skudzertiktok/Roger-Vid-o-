// Transforme le script + les voix en « feuille de montage » : plans caméra, poses de Léo,
// humeur et place de Claude, bandeaux, carte du prompt, pastilles, effets.
// Usage : node scripts/plan.mjs <episode>  ->  build/<episode>/timeline.json
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");   // marche aussi avec espaces et accents
const EP = process.argv[2];
const script = JSON.parse(fs.readFileSync(path.join(ROOT, "videos", EP, "script.json"), "utf8"));
const voices = JSON.parse(fs.readFileSync(path.join(ROOT, "build", EP, "voices.json"), "utf8"));

// La mise en scène (plans, poses, bandeaux, carte, site…) vient uniquement de script.json, le timing de voices.json :
// changer la mise en scène ne demande pas de refaire les voix. Changer le texte d'une réplique, si.
const lines = script.lines.map(s => {
  const v = voices.lines.find(v => v.id === s.id);
  if (!v || v.text !== s.text || (v.tts || "") !== (s.tts || "")) {
    console.error(`La réplique ${s.id} a changé depuis la génération des voix : relance d'abord npm run voix -- ${EP}`);
    process.exit(1);
  }
  return { ...s, start: v.start, duration: v.duration, words: v.words, env: v.env, wav: v.wav };
});
if (voices.lines.length !== lines.length) {
  console.error(`Des répliques ont été retirées depuis la génération des voix : relance d'abord npm run voix -- ${EP}`);
  process.exit(1);
}
const end = l => l.start + l.duration;
const r3 = x => +x.toFixed(3);
const norm = s => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/g, "");

// instant où chaque mot-clé est prononcé dans la réplique (dans l'ordre) ; sinon réparti sur la réplique
function wordTimes(l, keys) {
  let from = 0;
  return keys.map((text, k) => {
    if (typeof text === "number") return r3(l.start + text);   // écran : -9 = déjà affiché à l'ouverture, 999 = jamais
    const key = norm(String(text).split(/\s+/).find(w => norm(w)) || "");   // premier vrai mot (pas un guillemet seul)
    let idx = key ? -1 : -2;
    if (idx === -1) for (let j = from; j < l.words.length; j++) { const w = norm(l.words[j].text); if (w && (w === key || w.startsWith(key.slice(0, 5)) || (w.length > 2 && key.startsWith(w)))) { idx = j; break; } }
    if (idx >= 0) from = idx + 1;
    return r3(idx >= 0 ? l.start + l.words[idx].start : l.start + (k + 0.5) * l.duration / keys.length);
  });
}

const OUTRO = script.outroDuration ?? 2.8;
const outroStart = r3(end(lines[lines.length - 1]) + 0.6);
let total = outroStart + OUTRO;
if (script.minDuration && total < script.minDuration) {
  console.log(`Vidéo trop courte (${total.toFixed(1)} s) : carton de fin allongé jusqu'à ${script.minDuration} s.`);
  total = script.minDuration;
}

// ---------- arrivée de Claude ----------
const firstClaude = lines.find(l => l.speaker === "claude");
const claudeIn = script.claudeFromStart ? 0 : r3(Math.max(0, (firstClaude?.start ?? 0) - 0.6));

// ---------- carte du prompt (ouverte / fermée par les répliques) ----------
const cards = [];
let card = null;
for (const l of lines) {
  const op = l.card;
  if (!op) continue;
  if (op.off) { if (card) { card.t1 = r3(l.start - 0.1); cards.push(card); card = null; } continue; }
  if (!card) card = { type: "card", t0: r3(l.start - 0.15), t1: null, title: op.title || "PROMPT", rows: [], replies: [] };
  if (op.title) card.title = op.title;
  if (op.add) {
    const dur = Math.min(Math.max(0.7, op.add.text.length * 0.03), Math.max(0.9, l.duration * 0.95));
    card.rows.push({ label: op.add.label, text: op.add.text, mono: !!op.add.mono, t: r3(l.start + 0.1), dur: r3(dur) });
  }
  if (op.reply) {
    const dur = Math.min(op.reply.length * 0.022, l.duration + (l.pauseAfter || 0) + 0.2);
    card.replies.push({ text: op.reply, t: r3(l.start + 0.15), dur: r3(dur) });
  }
}
if (card) { card.t1 = r3(outroStart - 0.2); cards.push(card); }
// une réponse disparaît quand Léo recommence à écrire dans la même carte
for (const c of cards) for (const rep of c.replies) {
  const next = c.rows.find(r => r.t > rep.t);
  rep.t1 = next ? r3(next.t - 0.05) : c.t1;
}
const cardAt = t => cards.find(c => t >= c.t0 && t < c.t1);

// ---------- titre-accroche : affiché dès la première image (c'est aussi la couverture du profil) ----------
// "until" : un mot de la première réplique (le titre part juste avant qu'il soit prononcé) ou un nombre de secondes
let hookEv = null;
if (script.hook) {
  const h = script.hook, l0 = lines[0];
  let t1 = typeof h.until === "number" ? h.until : null;
  if (t1 == null) {
    const key = norm(String(h.until || ""));
    const w = key ? l0.words.find(w => norm(w.text) === key) : null;
    t1 = w ? l0.start + w.start - 0.25 : Math.min(2.5, end(l0));   // parti avant que le mot s'affiche
  }
  hookEv = { type: "hook", t0: 0, t1: r3(t1), kicker: h.kicker || "", title: h.title || "", sub: h.sub || "" };
}
const hookEnd = hookEv ? hookEv.t1 : 0;

// ---------- le site à l'écran : "avant" (se construit sur les mots de "steps") puis "après" ----------
const sites = [];
let site = null;
for (const l of lines) {
  if (l.site === undefined) continue;
  if (l.site.add) { if (site) site.steps.push(...wordTimes(l, l.site.add)); continue; }   // l'écran continue de se remplir sur cette réplique
  if (site) { site.t1 = r3(l.start - 0.1); sites.push(site); site = null; }
  const show = typeof l.site === "string" ? l.site : l.site.show;
  if (!show || show === "off") continue;
  site = { type: "site", variant: show, t0: r3(l.start - 0.1), t1: null, steps: wordTimes(l, l.site.steps || []) };
}
if (site) { site.t1 = r3(outroStart - 0.2); sites.push(site); }
const siteAt = t => sites.find(s => t >= s.t0 && t < s.t1);

// ---------- plans caméra ----------
const CYCLE = { leo: ["leo", "two", "leo_close"], claude: ["claude", "two", "claude_low"] };
const CARD_VARIANT = { leo: "leo_card", leo_close: "leo_card", claude: "claude_card", claude_low: "claude_card", two: "two_card", two_wide: "two_card", wide: "two_card" };
const counters = { leo: 0, claude: 0 };
const shots = [];
let prev = null, prevSpeaker = null;
lines.forEach((l, i) => {
  let preset = l.shot;
  if (!preset) {
    const cyc = CYCLE[l.speaker];
    for (let k = 0; k < cyc.length; k++) { preset = cyc[counters[l.speaker]++ % cyc.length]; if (preset !== prev) break; }
  }
  if (cardAt(l.start + 0.3) || siteAt(l.start + 0.3)) preset = CARD_VARIANT[preset] || preset;   // personnages cadrés plus haut
  const t0 = i === 0 ? 0 : r3(l.start - 0.06);
  const sameSpeaker = l.speaker === prevSpeaker; prevSpeaker = l.speaker;
  const garde = preset === prev && sameSpeaker && shots.length && t0 - shots[shots.length - 1].t0 < 6;   // même cadre, même personne : pas de coupe
  if (!garde) {
    if (preset === prev && shots.length) preset = preset === "two_card" ? (l.speaker === "leo" ? "leo_card" : "claude_card") : preset;
    if (shots.length) shots[shots.length - 1].t1 = t0;
    shots.push({ t0, t1: null, preset });
    prev = preset;
  }
  // réplique longue : un changement de plan au milieu, à la fin d'une phrase, pour qu'aucune image ne s'installe ("coupe": false l'évite)
  const autre = { two_card: "claude_card", claude_card: "two_card", two: "claude", claude: "two", claude_low: "two" }[prev];
  if (l.duration > 4.3 && l.coupe !== false && autre) {
    let mieux = null;
    l.words.forEach((w, j) => {
      if (!j || !/[.,:?!…]$/.test(l.words[j - 1].text) || w.start < 1.3 || l.duration - w.start < 1.2) return;
      const ecart = Math.abs(w.start - l.duration / 2); if (!mieux || ecart < mieux.ecart) mieux = { ecart, t: w.start };
    });
    if (mieux) { const t = r3(l.start + mieux.t - 0.05); shots[shots.length - 1].t1 = t; shots.push({ t0: t, t1: null, preset: autre }); prev = autre; }
  }
  if (l.reaction) {   // plan de réaction pendant le silence qui suit la réplique (à combiner avec pauseAfter)
    const t = r3(end(l) + 0.08);
    shots[shots.length - 1].t1 = t;
    shots.push({ t0: t, t1: null, preset: l.reaction });
    prev = l.reaction;
  }
});
shots[shots.length - 1].t1 = r3(total);

// ---------- poses de Léo, humeur et place de Claude ----------
const poses = [];
for (const l of lines) {
  const pose = l.pose || (l.speaker === "leo" ? "talk" : "listen");
  if (!poses.length || poses[poses.length - 1].pose !== pose) poses.push({ t: r3(Math.max(0, l.start - 0.15)), pose });
}
const moods = [{ t: 0, mood: "normal" }];
for (const l of lines) {
  const mood = l.mood || (l.speaker === "claude" ? "normal" : null);
  if (mood && moods[moods.length - 1].mood !== mood) moods.push({ t: r3(l.start - 0.1), mood });
}
const spots = [];
for (const l of lines) if (l.spot) {
  // sur un plan de Léo seul (ou "spotCut"), Claude change de place pendant la coupe : personne ne le voit traverser l'image
  const plan = shots.find(s => l.start >= s.t0 && l.start < s.t1), coupe = l.spotCut ?? (!!plan && plan.preset.startsWith("leo"));
  spots.push({ t: r3(l.start - (coupe ? 0.06 : 0.35)), spot: l.spot, ...(coupe ? { coupe } : {}) });
}

// ---------- événements visuels (et sonores) ----------
const events = [];
let banner = null;
for (const l of lines) {
  if (l.banner === undefined) continue;
  if (banner) banner.t1 = r3(l.start - 0.1);
  banner = l.banner && l.banner !== "off" ? { type: "banner", t0: r3(Math.max(l.start - 0.1, hookEnd)), t1: null, kicker: l.banner.kicker, title: l.banner.title } : null;
  if (banner) events.push(banner);
}
if (banner) banner.t1 = r3(outroStart);
events.forEach(e => { if (e.type === "banner" && e.t1 == null) e.t1 = r3(outroStart); });

lines.forEach((l, i) => {
  if (l.chips) {
    const times = wordTimes(l, l.chips);
    const items = l.chips.map((text, k) => ({ text, t: times[k] }));
    const hold = l.chipsHold ?? 2;
    const t1 = (lines[i + hold]?.start ?? outroStart) - 0.1;
    events.push({ type: "chips", t0: items[0].t, t1: r3(Math.min(t1, outroStart)), items });
  }
  if (l.emph) events.push({ type: "emph", t: r3(l.start) });
  if (l.fx === "rapport") events.push({ type: "fx", name: "rapport", t: r3(end(l) + 0.05), hold: l.fxHold ?? 3.5 });
  if (l.fx === "eclair") events.push({ type: "eclair", t: r3(l.start + (l.fxDt ?? 0)) });
  // bruitage d'une réplique : { "name": "miaou", "at": "debut" | "fin" | <un mot>, "dt": décalage }
  for (const b of l.sfx ? [l.sfx].flat() : []) {
    const at = b.at || "debut";
    const t = at === "debut" ? l.start : at === "fin" ? end(l) + 0.05 : wordTimes(l, [at])[0];
    events.push({ type: "sfx", name: b.name, t: r3(Math.max(0, t + (b.dt || 0))), vol: b.vol ?? 1 });
  }
});
// états du décor (le chat monte sur le clavier, les croissants arrivent…) : champ "decor" d'une réplique
const decor = lines.filter(l => l.decor !== undefined).map(l => ({ t: r3(l.start + (l.decorDt ?? -0.1)), etat: l.decor }));
events.push(...cards, ...sites);
if (hookEv) events.push(hookEv);

const timeline = {
  fps: voices.fps, episode: EP, title: script.title, set: script.set || "chambre",
  ambiance: script.ambiance || "", musique: script.musique || "", decor,
  speakers: script.speakers, outro: script.outro,
  gains: Object.fromEntries(Object.entries(script.voices || {}).map(([k, v]) => [k, v.gainDb ?? 0])),
  total: r3(total), outroStart, claudeIn,
  lines: lines.map(l => ({ id: l.id, speaker: l.speaker, text: l.text, start: l.start, duration: l.duration, words: l.words, env: l.env, wav: l.wav, ...(l.effet ? { effet: l.effet } : {}) })),
  shots, poses, moods, spots, events,
};
fs.writeFileSync(path.join(ROOT, "build", EP, "timeline.json"), JSON.stringify(timeline));
console.log(`Plan : ${shots.length} plans, ${poses.length} poses, ${events.length} événements, durée ${total.toFixed(1)} s`);
