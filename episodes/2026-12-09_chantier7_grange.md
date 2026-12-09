# Épisode 7 — « UNE GRANGE ABANDONNÉE → GÎTE D'HIVER »

Fichier final : videos/Chantier_20261209_grange-gite.mp4 (branche claude/videos) (h264 + aac stéréo, 1080×1920, 30 i/s,
vidéo 62,5 s / conteneur 62,6 s, 22,2 Mo, -14,3 LUFS intégrés, crête -0,7 dBFS, une seule piste audio).

## Voix off (voix D, Qwen3-TTS sur CPU, `voix/roger_tts.py`)
Génération 1 (`vo7/`, 12 répliques en un script) : 34,7 s de voix, 1038 s de calcul (rendu 3D en parallèle),
8 phrases sur 13 régénérées (23 prises). Écarts restants signalés par Whisper :
- « direction la benne » → « Laben » : liaison mal transcrite, voix juste (gardée) ;
- « un poêle » → « un poil » : homophone exact (gardée) ;
- « bien d'aplomb » → « bien d'appelon » : **réplique réécrite** « Une charpente neuve… bien droite. » ;
- « tu y passerais l'hiver ? » → « passeras » : **réplique réécrite** « Et toi, prêt à y passer l'hiver ? Dis-le en commentaire. ».
Génération 2 (`vo7b/`, les 2 répliques réécrites) : 6,4 s, 75 s de calcul, 1 phrase régénérée, aucun écart restant.
Aucune déformation de la voix (pas d'atempo) : chaque réplique est coupée dans voix.wav (mot 1 - 0,06 s → dernier mot + 0,14 s).

## Les 12 répliques (temps dans la vidéo, début du 1er mot → fin du dernier)
| id | début (s) | fin (s) | réplique |
|---|---|---|---|
| e7_01 | 1.15 | 3.33 | Une vieille grange… oubliée depuis quarante ans. |
| e7_02 | 6.40 | 8.82 | Les planches pourries… direction la benne. |
| e7_03 | 11.79 | 13.97 | Une charpente neuve… bien droite. |
| e7_04 | 14.60 | 17.22 | Un bardage rouge… planche par planche. |
| e7_05 | 18.00 | 20.54 | Et un toit neuf… fini les fuites. |
| e7_06 | 22.60 | 25.28 | À la place de la vieille porte… une baie vitrée géante. |
| e7_07 | 30.45 | 32.23 | Écoute… la porte glisse. |
| e7_08 | 35.80 | 38.64 | Une terrasse, un poêle… et du bois pour l'hiver. |
| e7_09 | 43.31 | 45.99 | Une couronne, une lanterne… et deux tasses. |
| e7_10 | 48.55 | 50.45 | Il neige… allez, on allume. |
| e7_11 | 51.52 | 53.92 | Et regarde… la grange s'illumine. |
| e7_12 | 58.70 | 62.02 | Et toi, prêt à y passer l'hiver ? Dis-le en commentaire. |

Calages : « droite. » sur la charpente redressée (13,75), « couronne » 43,45, « allume. » 50,15, « s'illumine. » 53,4 (chenillard
de la guirlande) ; « Écoute… la porte glisse. » finit juste avant la porte coulissante (32,4 → 34,0) pour laisser le son héros à découvert.

## Chaîne
```bash
cd chantiers/engine
SCENE=scene7.js OUT=ep07 node render.mjs frames 30 4        # 1875 images en 874 s (4 onglets)
python3 sfx7.py ep07                                       # bruitages (moteur sfx6 + recettes « baie » et « coulisse »)
python3 vo_mix7.py ep07 ../../vo7/voix.wav ../../vo7/voix_words.json ../../vo7/script.txt \
        ../../vo7b/voix.wav ../../vo7b/voix_words.json ../../vo7b/script.txt   # mix + sous-titres mot à mot
./encode.sh ep07 ep07/brut.mp4                              # (37,7 Mo : trop gros)
ffmpeg -i ep07/brut.mp4 -c:v libx264 -crf 21 -maxrate 2.9M -bufsize 5.8M -preset slow -c:a copy ep07/brut2.mp4
python3 loudfix.py ep07/brut2.mp4 Chantier_20261209_grange-gite.mp4    # 2 passes I=-14 TP=-1.5 LRA=11, +faststart
```

## Code (dans chantiers/engine)
- `scene7.js` : intégrateur (île, socle, doublure intérieure, groupe « penché » cisaillé, caméra, ciel, compteur JOUR 1 → 19).
- `ep7/layout.js` : contrat (grange, ouverture, rail, horaires T, palette, leanK, aides).
- `ep7/m1_ruine.js` : vieille porte qui s'écrase (accroche, 0,95 s), tôles rouillées, foin, ronces, charrette, bidons, vieilles planches → benne, haute pression, départ de la benne.
- `ep7/m2_grange.js` : charpente (noircie → lavée → bois neuf, redressée d'aplomb à 13,8), bardage rouge de Falun planche par planche, rives blanches, œil-de-bœuf, toit en tôle anthracite.
- `ep7/m3_baie.js` : rail, encadrement, baie vitrée géante qui descend (héros 1, 27,0), vantaux en bois miel, porte coulissante (héros 2, 32,4 → 34,0).
- `ep7/m4_terrasse.js` : terrasse, poêle + conduit qui fume, bûches, banc, tonneau, guirlande, couronne, lanterne, deux tasses fumantes.
- `ep7/m5_nuit.js` : neige (flocons + neige qui tient), allumage (intérieur, poêle, lanterne, guirlande en chenillard).
- `sfx7.py` : importe sfx6.py et ajoute « baie » et « coulisse ».
- `vo_mix7.py` : découpe d'une génération roger_tts (voix_words.json) en répliques, calage, mix et sous-titres (fonctions de vo_mix.py).

## Problèmes
- Une autre voix (autre session) tournait au départ : attente avant génération ; génération faite pendant le rendu 3D (plus lente, sans effet sur le résultat).
- encode.sh (crf 18) donne 37,7 Mo : ré-encodage vidéo crf 21 plafonné à 2,9 Mb/s → 22,2 Mo.
- La durée du conteneur est 62,6 s (amorce AAC), la piste vidéo fait 62,5 s.
- Au passage « la baie descend » (24,4 → 25,5) la baie passe brièvement derrière le titre en descendant (voulu : elle arrive du ciel).
- Aucun téléchargement bloqué (npm three, pip scipy OK).
