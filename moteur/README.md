# Claude et Léo

Le moteur des vidéos « L'IA au travail » : Léo (pull violet) et Claude (robot orange) règlent un problème de site web,
en 3D low-poly, au format vertical 1080 × 1920.

Tout est fabriqué par le code : script → voix → montage → musique → rendu 3D image par image (Three.js dans Edge ou
Chrome sans écran) → MP4.

## Installer

- Node.js 20 ou plus récent.
- Microsoft Edge ou Google Chrome. S'il n'est pas à l'emplacement habituel, donner le chemin de l'exécutable dans la
  variable `CHROME_PATH`. Sous Linux sans carte graphique, le WebGL passe par le processeur (SwiftShader) : c'est plus lent.
- `npm install` (Three.js, puppeteer-core, ffmpeg). Si le téléchargement de ffmpeg est impossible (conteneur sans accès
  à GitHub) : `npm install --ignore-scripts` et le ffmpeg du système dans `FFMPEG_BIN` (par ex. `/usr/bin/ffmpeg`).

## Rendre un épisode

```
npm run video -- ep02-site-casse
```

La vidéo sort dans `out/ep02-site-casse.mp4`. Compter environ 4 minutes pour une minute de vidéo sur un PC avec carte
graphique.

Étape par étape :

| Commande | Ce qu'elle fait |
|---|---|
| `npm run voix -- <ep>` | Voix et instant de chaque mot (`build/<ep>/voices.json`, `build/<ep>/audio/`) |
| `npm run montage -- <ep>` | Feuille de montage : plans, sous-titres, bandeaux (`build/<ep>/timeline.json`) |
| `npm run musique -- <ep>` | Musique et bruitages fabriqués par le code |
| `npm run rendu -- <ep>` | Rendu 3D, mixage du son, encodage : `out/<ep>.mp4` |

Options du rendu : `--preview 2,10,30` (quelques images dans `build/<ep>/preview/`), `--cadrage` (vérifie que Claude
n'est jamais coupé par un bord de l'image), `--plage 0,4.5` (refait seulement ces secondes).

**Sans payer de voix** : `node scripts/maquette.mjs <ep>` fait une fausse piste de voix (durées estimées d'après le
texte) et le montage, puis `npm run rendu -- <ep> --preview 2,10,30` rend quelques images.

Autres outils : `node scripts/planche.mjs <ep> planche.jpg` (une image par plan), `node scripts/telephone.mjs <ep>`
(copie de moins de 30 Mo), `node scripts/portrait.mjs <ep> image.png` (Léo et Claude sans texte ; réglages en JSON en
troisième argument), `node scripts/verifier-voix.mjs <ep>` (retranscrit chaque réplique et signale les mots mal prononcés).

## Voix

Avec une clé ElevenLabs dans la variable d'environnement `ELEVENLABS_API_KEY`, chaque personnage prend la voix donnée
dans `voices` de `script.json` : Zak pour Léo, Antoine pour Claude, modèle Eleven v4. Sans clé, ce sont les voix
gratuites de Microsoft Edge (`fr-FR-RemyMultilingualNeural` et `fr-FR-HenriNeural`).

La clé ne s'écrit jamais dans un fichier du dépôt (un fichier `.env` est lu, mais git l'ignore).

Les répliques déjà générées restent en cache (`build/audio/cache`) : modifier une réplique ne refait que celle-là.
Des balises d'émotion en anglais dans `tts` règlent l'intonation sans être prononcées : `[sighs]`, `[stressed]`,
`[surprised]`, `[curious]`, `[thoughtful]`, `[determined]`, `[skeptical]`, `[excited]`, `[laughs]`.

**Voix locale** : avec `CEL_VOIX=locale`, ni ElevenLabs ni Microsoft ; `npm run voix` lance une seule fois par épisode
la commande `CEL_VOIX_CMD` (par défaut `python3 cel_tts.py`) pour les répliques absentes du cache :
`<commande> <entree.json> <dossier de sortie>`. `entree.json` : `[{ "id", "perso", "texte", "sous_titre", "emotion" }]`
(`texte` = `tts` ou `text` sans les balises entre crochets, c'est le texte à lire ; `sous_titre` = `text`, le texte affiché ;
`emotion` = la première balise, facultative). La commande écrit pour
chaque réplique `<id>.wav` et `<id>.json` : `[{ "mot", "debut", "fin" }]` en secondes depuis le début du wav ; les
silences du début et de la fin sont retirés ensuite et l'heure des mots suit. Pour essayer sans moteur de voix :
`CEL_VOIX=locale CEL_VOIX_CMD="node scripts/fausse-voix.mjs" npm run video -- <ep>` (répliques muettes, durées estimées).

## Pas dans le dépôt

- Les sons `sons/*.wav` (ambiances et bruitages) : `scripts/sons.mjs` les fabrique par le code, toujours à
  l'identique, dès que `music.mjs` en demande un qui manque (`node scripts/sons.mjs --tout` les refait tous).
  `scripts/bruitage.mjs` (ElevenLabs, payant) n'est plus nécessaire.
- Les vidéos finies et tout ce qui sort dans `build/` et `out/`.

## Polices

Sous-titres et écrans utilisent Segoe UI, Segoe UI Black et Consolas, les polices de Windows. `scene/index.html` les
prend sur le système quand elles y sont ; sinon, il charge leurs remplaçantes libres (licence OFL) rangées dans
`fonts/` sous les mêmes noms : Selawik (Microsoft, mêmes largeurs que Segoe UI), Nunito Sans Black et Cascadia Mono.

## Fichiers

- `scene/index.html`, `scene/scene.js` : personnages, caméra, sous-titres, bandeaux, carte, pastilles
- `scene/decors/<décor>.js` : un fichier par décor ; `_outils.js` : pièces communes
- `videos/<épisode>/script.json` : texte et mise en scène ; `ecran.html` : l'écran du problème montré dans la vidéo
- `scripts/` : `tts` (voix), `aligne` (sous-titres calés sur la voix), `plan` (montage), `music` (musique et
  bruitages), `sons` (ambiances et bruitages de `sons/`), `son` (mixage), `render` (rendu), `navigateur` (choix d'Edge
  ou de Chrome), `make` (tout d'un coup), `fausse-voix` (voix locale de test)
- `fonts/` : polices libres de remplacement et leurs licences

## Le fichier script.json

| Champ | Rôle |
|---|---|
| `title`, `outro` | Titre ; carton de fin `{ kicker, title, next }` |
| `hook` | Titre-accroche affiché dès la première image : `{ "kicker": "ÉPISODE 1", "title": "Son site\n« *fait IA* »", "sub": "Livraison demain 9 h", "until": "Le" }`. `*…*` = mots en orange, `\n` = retour à la ligne, `until` = mot de la 1re réplique (ou nombre de secondes) où le titre laisse place aux sous-titres |
| `set` | Décor : `chambre` ou `bureau` (dans `scene.js`), sinon le nom d'un fichier de `scene/decors/` |
| `theme`, `format` | Étiquettes de publication : thème, et `Humour` ou `Technique` |
| `ambiance` | Son d'ambiance très bas : `matin`, `orage`, `pluie`, `aube`, `neige`, `soir`, `ete`, `machine`, `feu`, `fuite`, `jardin`, `plage`, `chambre`, `bureau` (fichiers `sons/amb_*.wav`, fabriqués par `scripts/sons.mjs`) |
| `musique` | `"comique"` : version légère de la musique |
| `minDuration` | Durée minimale (61,5 s pour dépasser 1 minute) ; le carton de fin s'allonge si besoin |
| `gap`, `outroDuration` | Silence entre deux répliques (0,22 s conseillé) et durée du carton de fin |
| `claudeFromStart` | `true` : Claude est déjà là ; sinon il arrive juste avant sa première réplique |
| `voices` | Voix ElevenLabs par personnage (`voice_id`, modèle `eleven_v4`, `gainDb`) et voix Microsoft de secours |
| `lines` | Les répliques, dans l'ordre |

Chaque réplique : `speaker` (`leo` ou `claude`) et `text`, puis au choix :

| Champ | Valeurs |
|---|---|
| `tts` | Texte lu par la voix s'il diffère du sous-titre (chiffres écrits en lettres, « I.A. » pour bien prononcer « IA ») |
| `shot` | `leo_hook` (ouverture : Léo plus bas sous le titre, puis zoom avant), `leo`, `leo_close`, `claude`, `claude_low`, `two`, `two_wide`, `wide` ; sinon choisi automatiquement |
| `pose` (Léo) | `talk`, `listen`, `stress`, `desespoir` (la tête dans les mains), `surprise`, `shrug`, `type`, `think`, `watch`, `happy`, `relax` (renversé, mains derrière la tête), `thumbs`, `point`, plus les postures propres à certains décors |
| `mood` (Claude) | `normal`, `happy`, `think`, `blase` (pince-sans-rire) |
| `spot` (Claude) | `home`, `near`, `left`, `high` : Claude se déplace |
| `banner` | `{ "kicker": "1/5", "title": "LE PUBLIC" }` ou `"off"` |
| `card` | `{ "title": "...", "add": { "label": "Chemin", "text": "...", "mono": true } }`, `{ "reply": "..." }`, `{ "off": true }` : la carte où le prompt ou le fichier s'écrit (`mono` = police code, `\n` = retour à la ligne) |
| `chips` | Pastilles qui apparaissent au mot prononcé, ex. `["Public", "Ambiance"]` |
| `site` | L'écran du problème : `{ "show": "avant", "steps": ["recopier", "trente", "trois"] }` ; `"off"` le retire. Son contenu est dans `videos/<épisode>/ecran.html`. Un élément marqué `data-step="k"` apparaît sur le k-ième mot de `steps` ; `data-anim="fade"` = fondu seul ; `data-stagger=".07"` = écart entre les éléments d'une même étape. `{ "add": ["mot"] }` sur une réplique suivante ajoute une étape. Un nombre remplace un mot : secondes après le début de la réplique (`-9` = déjà affiché, `999` = jamais). Fond de la page : `linear-gradient(#fff6e6, #fff6e6)` plutôt qu'une couleur pleine (dans ep25, une couleur pleine a effacé le décor 3D au-dessus de la fenêtre : bug d'affichage de Chromium) |
| `emph` | `true` : petit zoom sur la réplique |
| `fx` | `"rapport"` : Claude fait voler des feuilles et projette un rapport ; `"eclair"` : éclair et tonnerre (`fxDt` : décalage en secondes) |
| `sfx` | Bruitage : `{ "name": "miaou", "at": "debut" \| "fin" \| "<un mot>", "dt": 0, "vol": 1 }` (fichiers `sons/<nom>.wav`, fabriqués par `scripts/sons.mjs` ; `grillons`, `badoumtss`, `larsen`, `cogne`, `furieux` et `store` sont fabriqués directement dans `music.mjs`) |
| `effet` | `"micro"` : la voix de la réplique passe dans un micro, avec l'écho de la salle |
| `coupe` | `false` : pas de changement de plan automatique au milieu d'une réplique longue (plus de 4,3 s) |
| `reaction` | Plan de caméra montré pendant le silence après la réplique (avec `pauseAfter`) |
| `decor` | Change l'état du décor (propre à chaque décor) |
| `spotCut` | `true` : Claude change de place pendant la coupe, sans traverser l'image |
| `pauseAfter` | Silence après la réplique (secondes) |
