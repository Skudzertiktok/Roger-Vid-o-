<!-- voix-pret -->
# Voix « Roger » (voix D) prête pour la routine — 7 déc. 2026

Tout tourne sur le CPU du conteneur (4 cœurs, sans GPU). ElevenLabs n'a pas été utilisé.

## 1. Référence fixe : `roger_ref.wav` + `roger_ref.txt`
- **Découpe retenue : phrases 5 à 8 de D, de 10,36 à 23,25 s (12,9 s)**, WAV mono 24 kHz. Elle commence et finit au milieu des silences entre phrases (énergie < −45 dB), donc aucun mot n'est coupé. Elle contient « Roger a ».
- Texte exact (celui du script) : « Deux : colle un joint en mousse tout autour du cadre. Trois : ajoute un bas de porte à brosse. Et voilà, Roger a enfin les pieds au chaud. Et toi, ta porte, elle laisse passer le froid ? »
- Validation : phrase neutre de ~10,5 s générée avec le 0.6B Base (2 graines). Mesures : similarité de locuteur avec D (encodeur Chatterbox, même script que le test) et F0 médiane. **D : F0 = 99,2 Hz.**

| Découpe | Durée | Similarité (graine 1 / 2) | F0 (graine 1 / 2) | Objectif atteint |
|---|---|---|---|---|
| R1 phrases 1-5 | 13,5 s | 0,950 / 0,935 | 91,2 / 91,7 Hz | limite (F0 à −8 Hz) |
| R2 phrases 2-6 | 13,8 s | 0,940 / 0,947 | 88,6 / 82,9 Hz | non (trop grave) |
| R3 phrases 3-7 | 14,9 s | 0,946 / 0,951 | 94,2 / 88,9 Hz | une graine sur deux |
| **R4 phrases 5-8 (retenue)** | **12,9 s** | **0,947 / 0,953** | **103,3 / 100,9 Hz** | **oui, les deux** |
| R5 phrases 4-7 | 12,5 s | 0,944 / 0,949 | 88,9 / 88,9 Hz | non |

Détails dans `mesures_reference.json`. Pour comparer : l'ancienne référence de 7,5 s donnait 0,872.

## 2. Essai en conditions réelles : épisode radiateur (199 mots de `w_radiateur.py`, branche moteur)
Le script a été reconstitué depuis WORDS : les 199 mots sont identiques, avec les « : » remis aux pauses.

| Mesure | Résultat |
|---|---|
| Durée de la voix | **66,6 s** (dernier mot à 66,35 s). La version ElevenLabs durait 62,3 s : Roger D est un peu plus posé |
| Temps total (installation à part) | **458 s** (7 min 38), dont 5 s de chargement des modèles |
| Phrases régénérées | **1 sur 20** (« Dès que l'eau coule » entendu « le coul » à la 1re prise), 21 prises en tout |
| Écarts restants | **aucun** |
| Similarité avec D | **0,975** |
| F0 médiane | **98,0 Hz** (D : 99,2 Hz) |
| Calage des mots | écart médian de 0,01 s (p95 0,17 s) avec une transcription Whisper du fichier entier ; aucun chevauchement |

Un premier passage (même script) a pris 639 s pour 31 prises : la notation pénalisait à tort le débit des phrases courtes et les homophones de Whisper (« attends/attend », « tuyaux/tuyau », « boues/bouts »). Corrigé : clé phonétique pour les homophones (sauf « Roger »), contrôle de débit en lettres/s, arrêt quand une transcription déjà vue revient.

Fichiers : `essai_radiateur_D.mp3` (loudnorm I=−16 TP=−1,5 LRA=11, mono 44,1 kHz 128 kb/s ; un passage de loudnorm mesure −17,2 LUFS, comme les MP3 du test), `essai_radiateur_D_words.json`, `essai_radiateur_D_rapport.json`.

## 3. Compatibilité `moteur/words_tool.py` (branche claude/pilotage)
- `words_tool.py essai_radiateur_D_words.json essai_radiateur_D.mp3 w_radD.py out.wav` fonctionne : « voix 66,62 s ; VEND 66,35 ».
- Module obtenu avec MERGE et HL de l'épisode : 199 mots → 195 sous-titres. Les deux MERGE (« 5 MIN », « 1 À 2 BARS ») et **les 34 HL sont tous trouvés** (dont « ROGER » et « QUAND ? »). `ep_rad.py stills` produit bien une planche.
- Format : `{"words": [{"text", "type": "word"|"spacing", "start", "end", "speaker_id"}]}`. Les mots sont ceux du script. « ? » et « ! » sont rattachés avec une espace (« quand ? », comme le fait `build_subs`) ; « : » et « ; » sans espace (« l'eau: »), pour que `strip(',.…:;')` les enlève proprement. Les élisions restent collées (« c'est », « l'eau »).
- À noter : les plans (`SHOTS`) de `ep_rad.py` sont calés sur l'ancienne voix de 62,3 s. Un épisode refait avec la voix D doit être recalé sur les nouveaux temps.

## 4. Temps estimé pour 3 voix off de 60 s par jour
Environ 6,9 s de calcul par seconde de voix, contrôle Whisper compris : **≈ 7 min par voix off, ≈ 21 min pour 3** (jusqu'à ~30 min si beaucoup de phrases sont régénérées). Il faut les lancer en séquence (≈ 6 Gio de RAM). L'installation prend 47 s ici (poids : ~2,5 Go).

## 5. Problèmes et points d'attention
- **Durée** : 199 mots donnent 66,6 s. Pour la cible de 58 à 63 s, viser **170 à 185 mots**.
- La génération reste aléatoire. Chaque prise est contrôlée, mais Whisper ne juge ni l'intonation ni l'accent : écouter de temps en temps.
- Les homophones sont tolérés, donc un vrai défaut qui sonne pareil (rare) passe le contrôle. « Roger » est toujours vérifié strictement ; il a été bien prononcé du premier coup dans l'essai (« Roger, lui, a… »). À partir de la 3e prise, « Roger » mal entendu est réécrit « Roger, » dans le texte lu.
- Phrases très courtes (1 à 2 mots) : non testées. Mieux vaut les rattacher à la phrase voisine.
- Le MP3 de l'essai mesure −17,2 LUFS intégrés (loudnorm en un passage, comme demandé) ; le moteur renormalise au mixage.
