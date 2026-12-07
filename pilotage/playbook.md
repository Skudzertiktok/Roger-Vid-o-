# Playbook — version initiale (6 déc. 2026)
## Règles fixes (seul le propriétaire peut les changer)
- 3 vidéos par jour, 7 j/7, à 12 h, 18 h et 22 h (Paris) ; plus de 60 s ; isAiGenerated.
- 75 % « Roger explique », 25 % « Chantier avant → après ».
- Voix « Roger » (voix D, choisie par le propriétaire le 7 déc. 2026) : Qwen3-TTS 0.6B Base cloné depuis voix/roger_ref.wav de la branche claude/voix, outil voix/roger_tts.py. ElevenLabs n'est plus utilisé. Régénérer une phrase est gratuit.
## Calendrier des Chantiers (semaine du 7 déc.)
lundi 12 h (wagon, déjà programmé), mardi 18 h, mercredi 22 h, vendredi 12 h, samedi 18 h.
## Constat de départ
Les gens décrochent tôt : 15 s regardées en moyenne sur 47 s (feu fume, 1 068 vues), 11 s sur 65 s (radiateur, 313 vues). Priorité absolue : les 3 premières secondes.
## Règles de contenu (hypothèses à tester)
- Pas d'intro ni de logo : la première image montre déjà le problème, et Roger parle dès 0,3 s.
- Accroche = problème concret + promesse chiffrée (« en 5 minutes », « sans plombier »), en gros texte à l'écran.
- Étapes numérotées à l'écran (1/3, 2/3, 3/3) ; changement de plan, zoom ou icône toutes les 3 à 5 s.
- Phrases courtes, tutoiement, ton complice de Roger.
- Question finale facile à commenter (oui/non ou un chiffre).
- Sujets de saison (décembre à février) : chauffage, humidité, gel, isolation, courants d'air, cheminée, VMC, chaudière, économies d'énergie.
- Déjà traités : bois humide, purge de radiateur, buée, robinet de jardin ; Chantiers : wagon, piscine, phare.
## Voix
Réglages de `voix/roger_tts.py` (branche claude/voix ; installation `bash voix/installer.sh`) :
- Commande : `voix/.venv/bin/python voix/roger_tts.py script.txt voix.wav voix_words.json`, puis `python3 moteur/words_tool.py voix_words.json voix.wav w_<nom>.py voix_out.wav`.
- Référence fixe : `voix/roger_ref.wav` (12,9 s extraites de la voix D) + `voix/roger_ref.txt` ; CPU, float32.
- Découpe en phrases (après . ? ! ; après « : » ou « ; » si chaque côté a au moins 4 mots) ; chiffres lus en lettres.
- Contrôle de chaque phrase par faster-whisper small (fr) ; en cas d'écart (homophones tolérés), jusqu'à 4 prises, la meilleure est gardée ; à partir de la 3e prise, « Roger » mal entendu est réécrit « Roger, ».
- Silences entre phrases : 0,30 s après « . », 0,42 s après « ? », 0,40 s après « ! » et « : », 0,38 s après « … », 0,34 s après « ; » ; 0,15 s après le dernier mot.
- Sortie : WAV mono 48 kHz + words.json au format Scribe (mots du script, temps de Whisper).
- Durée cible de la voix : 58 à 63 s. Roger lit environ 3 mots/s pauses comprises : viser 170 à 185 mots. Hors cible : réécrire le script et relancer (gratuit).
