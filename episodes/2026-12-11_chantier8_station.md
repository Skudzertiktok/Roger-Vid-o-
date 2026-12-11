# Épisode 8 — « STATION-SERVICE ABANDONNÉE → CAFÉ D'HIVER »

Fichier final : videos/Chantier_20261211_station-cafe.mp4 (branche claude/videos) (h264 + aac, 1080×1920, 30 i/s,
vidéo 62,5 s / conteneur 62,6 s, 22,5 Mo, -14,2 LUFS intégrés, une seule piste audio).

## Voix off (voix D, Qwen3-TTS sur CPU, `voix/roger_tts.py`)
Génération 1 (`vo8/`, 12 répliques) : 36,2 s de voix, 537 s de calcul (rendu 3D en parallèle), 3 phrases sur 13 régénérées (19 prises).
Écarts restants signalés par Whisper :
- « Les pompes rouillées… » → « ponts prouillés » : **réplique réécrite** « Les vieilles pompes… direction la benne. » ;
- « Un auvent tout neuf… » → « oven » : **réplique réécrite** « Un grand abri tout neuf… bien solide. ».
Génération 2 (`vo8b/`, les 2 répliques réécrites) : 5,0 s, 79 s de calcul, 2 phrases régénérées ; reste « la benne → laben »
(liaison mal transcrite, voix juste, déjà vu à l'épisode 7 : gardée).
Aucune déformation de la voix (pas d'atempo) : chaque réplique est coupée dans voix.wav et posée à son départ.

## Les 12 répliques (début du 1er mot → fin du dernier, dans la vidéo)
| id | début (s) | fin (s) | réplique |
|---|---|---|---|
| e8_01 | 1.15 | 4.27 | Une vieille station-service… oubliée depuis trente ans. |
| e8_02 | 4.60 | 6.64 | Les vieilles pompes… direction la benne. |
| e8_03 | 11.93 | 14.33 | Un grand abri tout neuf… bien solide. |
| e8_04 | 14.60 | 17.36 | Un bardage en bois… planche par planche. |
| e8_05 | 18.00 | 20.64 | Et un toit neuf… fini les fuites. |
| e8_06 | 22.60 | 26.06 | À la place de la vitrine cassée… une grande baie vitrée. |
| e8_07 | 30.45 | 32.39 | Écoute… la porte s'ouvre. |
| e8_08 | 35.80 | 38.98 | Une terrasse, des bancs… et des plaids pour l'hiver. |
| e8_09 | 43.29 | 46.73 | Une couronne, une lanterne… et deux chocolats chauds. |
| e8_10 | 48.55 | 50.55 | Il neige… allez, on allume. |
| e8_11 | 51.70 | 54.04 | Et regarde… l'enseigne s'illumine. |
| e8_12 | 58.58 | 62.30 | Et toi, tu t'arrêterais pour un café ? Dis-le en commentaire. |

Calages : « solide. » sur la toiture de l'auvent qui se pose (13,75), « couronne » 43,45, « allume. » 50,15, « s'illumine. »
(enseigne CAFÉ en néon qui grésille puis tient + guirlande en chenillard, 53,4). Les pompes partent à la benne vers 4,9-5,0 s, sur « pompes ».

## Chaîne
```bash
cd chantiers/engine
SCENE=scene8.js OUT=ep08 node render.mjs frames 30 3        # 1875 images en 855 s (3 onglets)
python3 sfx8.py ep08
python3 vo_mix8.py ep08 ../../vo8/voix.wav ../../vo8/voix_words.json ../../vo8/script.txt \
        ../../vo8b/voix.wav ../../vo8b/voix_words.json ../../vo8b/script.txt
./encode.sh ep08 ep08/brut.mp4                              # 38,2 Mo : trop gros
ffmpeg -i ep08/brut.mp4 -c:v libx264 -crf 21 -maxrate 2.9M -bufsize 5.8M -preset slow -c:a copy ep08/brut2.mp4
python3 ../../moteur/loudfix.py ep08/brut2.mp4 Chantier_20261211_station-cafe.mp4
```

## Code (dans chantiers/engine)
- `scene8.js` : copie adaptée de scene7.js (titre sur 2 lignes, l1 en 62 px ; plans de l'auvent, de la terrasse et de l'allumage recadrés vers la droite pour l'auvent et l'enseigne).
- `ep8/layout.js` : contrat de l'épisode 7 + CAN (auvent), PUMPS, OLDSIGN ; bardage en bois naturel.
- `ep8/m1_ruine.js` : vieux panneau rond de station sur mât rouillé qui s'abat (accroche, 0,3 → 0,95), vieil auvent effondré (part avec les tôles), deux pompes rouillées, pile de pneus, cartons, ronces, bidons → benne ; haute pression.
- `ep8/m2_grange.js` … `m5_nuit.js` : repris de l'épisode 7 (bardage bois au lieu du rouge de Falun).
- `ep8/m6_auvent.js` : auvent neuf (poteaux, longerons, toiture qui se pose « bien solide » à 13,75), banc + 3 plaids, guéridon, enseigne « CAFÉ » (texture canvas) posée à 47,9 et allumée en néon à 53,4, appliques.
- `sfx8.py` : copie de sfx7.py (aucune recette nouvelle). `vo_mix8.py` : vo_mix7.py avec les CUES et REPLACE de l'épisode 8.

## Problèmes
- Bâtiment toujours en forme de grange (pignon) : la station se lit surtout par le panneau, les pompes, l'auvent et l'enseigne.
- encode.sh (crf 18) donne 38,2 Mo : ré-encodage crf 21 plafonné à 2,9 Mb/s → 22,5 Mo.
- Aucun téléchargement bloqué (npm three OK).
