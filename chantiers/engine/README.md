# Les Chantiers de Roger — moteur 3D

Vidéos « avant → après » en 3D faites par le code, sans voix, avec des bruitages ASMR synthétisés (aucune banque de sons, aucune IA).

- `index.html` + `scene.js` : la scène Three.js, rendue image par image avec `renderAt(t)`.
- `render.mjs` : rendu dans Chromium sans écran (Playwright).
- `sfx.py` : bruitages fabriqués d'après `events.json` (numpy + scipy).

```bash
npm install
node render.mjs preview 1,20,40,60      # aperçus dans preview/
node render.mjs frames 30 4             # images dans frames/ + events.json
python3 sfx.py events.json 62.5 sons.wav
ffmpeg -framerate 30 -i frames/f_%05d.jpg -i sons.wav -map 0:v -map 1:a -c:v libx264 -crf 18 -pix_fmt yuv420p \
  -af "acompressor=threshold=-20dB:ratio=2.5:attack=8:release=150,alimiter=limit=0.85,loudnorm=I=-14:TP=-1.5:LRA=11" \
  -c:a aac -b:a 192k -shortest video.mp4
```

## Épisodes 2 et suivants (scènes en modules, voix off)

- `core.js` : outils communs (rendu, `anim()`, ciel, caméra). Chaque épisode a son intégrateur `sceneN.js` et ses modules `epN/m*.js` (contrat dans `epN/layout.js`, règles dans `epN/BRIEF.md`).
- `sfxN.py` : bruitages de l'épisode N. `vo_mix.py` : voix off (répliques dans `vo/manifest.json`, mp3 dans `vo/raw/`), bruitages baissés seulement pendant les phrases, sous-titres mot à mot. `encode.sh` : encodage final.

```bash
SCENE=scene2.js OUT=ep02 node render.mjs frames 30 4   # images + events.json + meta.json dans ep02/
python3 sfx2.py ep02                                   # ep02/sons.wav
python3 vo_mix.py 2 ep02                               # ep02/mix.wav + ep02/capt/
./encode.sh ep02 Chantier_02_piscine_bain_nordique.mp4
```

Épisode 3 (phare en ruine → refuge d'hiver), même chaîne :

```bash
SCENE=scene3.js OUT=ep03 node render.mjs frames 30 4
python3 sfx3.py ep03
python3 vo_mix.py 3 ep03
./encode.sh ep03 Chantier_03_phare_refuge_hiver.mp4
```

Épisode 4 (serre abandonnée → jardin d'hiver), même chaîne :

```bash
SCENE=scene4.js OUT=ep04 node render.mjs frames 30 4
python3 sfx4.py ep04
python3 vo_mix.py 4 ep04
./encode.sh ep04 Chantier_04_serre_jardin_hiver.mp4
```

`ep4/m0_blockout.js` est une maquette grise pour régler les cadrages : elle n'est chargée que si on la demande (`MODS=m0,m1`).

Épisode 5 (kiosque abandonné → patinoire de Noël), même chaîne :

```bash
SCENE=scene5.js OUT=ep05 node render.mjs frames 30 4
python3 sfx5.py ep05
python3 vo_mix.py 5 ep05
./encode.sh ep05 Chantier_05_kiosque_patinoire.mp4
```

Même découpage que l'épisode 4 : `ep5/layout.js` fixe les positions et le minutage communs, `ep5/m1_ruine.js` à `ep5/m5_nuit.js` construisent chacun un acte, et `ep5/m0_blockout.js` est la maquette grise (`MODS=m0,m1`).

Épisode 6 (moulin abandonné → maison d'hiver), même chaîne :

```bash
SCENE=scene6.js OUT=ep06 node render.mjs frames 30 4
python3 sfx6.py ep06
python3 vo_mix.py 6 ep06
./encode.sh ep06 Chantier_06_moulin_maison_hiver.mp4
```

`ep6/layout.js` fixe le moulin, les ailes (`sailAngle`), les positions et le minutage. `ep6/m1_ruine.js` (aile cassée, bardeaux, lierre, benne, haute pression), `m2_tour.js` (enduit, chapeau, porte, fenêtres), `m3_ailes.js` (arbre, moyeu, ailes, toiles), `m4_jardin.js` (allée, clôture, meule-table, banc, couronne, lanterne) et `m5_nuit.js` (neige, lumières) construisent chacun une partie. `ep6/m0_blockout.js` est la maquette grise (`MODS=m0,m4`) et `tools/camtool.mjs` projette des points de la scène pour régler un cadrage.

Épisode 1 avec voix off (images et bruitages de `scene.js` / `sfx.py`, rendus dans le dossier courant) :

```bash
mkdir -p ep01 && ln -sfn ../frames ep01/frames && ln -sf ../sons.wav ep01/sons.wav
python3 vo_mix.py 1 ep01
./encode.sh ep01 Chantier_01_wagon_chalet_voix.mp4
```

`vo_mix.py` ramène le mix à -20 LUFS avant le master pour que chaque épisode entre au même niveau dans le compresseur.
