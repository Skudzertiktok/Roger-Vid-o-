# Voix off « Roger » (voix D) — mode d'emploi pour la routine

Voix choisie par le propriétaire le 7 déc. 2026 : Qwen3-TTS-12Hz-0.6B-Base (Apache 2.0) cloné depuis
`roger_ref.wav` (12,9 s extraites de la voix D, texte exact dans `roger_ref.txt`). CPU seul, gratuit, sans ElevenLabs.
**Ne pas modifier `roger_ref.wav` ni `roger_ref.txt`** : c'est ce qui fixe le timbre.

## 1. Installation (une fois par conteneur)
```bash
bash voix/installer.sh
```
ffmpeg + sox (apt), venv `voix/.venv` (Python 3.12 : qwen-tts, faster-whisper, soundfile, `av<17`), poids
pré-téléchargés dans `~/.cache/huggingface`. Durée mesurée : 47 s (réseau rapide), compter 1 à 5 min.

## 2. Générer une voix off
```bash
voix/.venv/bin/python voix/roger_tts.py script.txt voix.wav voix_words.json
python3 moteur/words_tool.py voix_words.json voix.wav w_<nom>.py voix_out.wav   # branche claude/pilotage
```
- `script.txt` : le texte tel qu'il doit s'afficher (orthographe exacte ; « Un : », « cinq minutes », « ? » isolé à la française : tout va).
- Sorties : `voix.wav` (mono 48 kHz), `voix_words.json` (format Scribe : mots du script, temps de faster-whisper),
  `voix_rapport.json` (détail par phrase : prises, transcription, écarts).
- Chaque phrase est générée seule puis contrôlée par Whisper ; en cas d'écart (homophones tolérés), jusqu'à 4 prises,
  la meilleure est gardée. Le bilan affiché donne la durée, le temps, les phrases régénérées et les écarts restants.
- `--graine N` change toutes les prises (utile pour refaire une voix entière différente).

## 3. Durées attendues (CPU 4 cœurs)
- Environ **7 s de calcul par seconde de voix**, contrôle compris : ~7 min pour 60 s ; chargement des modèles ~5 s.
- Essai radiateur (199 mots) : 66,6 s de voix en 452 s (1 phrase régénérée sur 20).
- 3 voix off de 60 s : **≈ 20 à 25 min par jour**, à lancer l'une après l'autre (6 Gio de RAM chacune).

## 4. Si la voix est trop longue ou trop courte (cible 58 à 63 s)
Roger lit environ **3 mots/s pauses comprises** : 58-63 s ≈ **170 à 185 mots**.
Réécrire le script (enlever ou ajouter une phrase) et relancer : c'est gratuit. Ne pas accélérer l'audio
(sauf petit réglage `tempo` de words_tool.py, 0,97 à 1,03).

## 5. Si une phrase reste fautive
Les écarts restants sont listés à la fin. Souvent c'est Whisper qui entend mal (« boues » → « bouts ») :
vérifier dans `voix_rapport.json`. Sinon reformuler la phrase (mot plus courant, virgule après « Roger ») et relancer.
