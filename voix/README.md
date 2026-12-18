# Voix off « Roger » (voix E) — mode d'emploi pour la routine

Voix choisie par le propriétaire le 14 déc. 2026, à la place de la voix D jugée trop grave et trop mécanique
(rangée dans `anciennes/`). Voix inventée, qui n'est celle de personne : dessinée à partir d'une description écrite
avec Qwen3-TTS VoiceDesign 1.7B, puis dite par **Qwen3-TTS-12Hz-1.7B-Base** (Apache 2.0), qui la clone depuis
`roger_ref.wav` (17 s, texte exact dans `roger_ref.txt`). CPU seul, gratuit, sans ElevenLabs.
**Ne pas modifier `roger_ref.wav` ni `roger_ref.txt`** : c'est ce qui fixe le timbre. Détails et mesures : `RAPPORT.md`.

## 1. Installation (une fois par conteneur)
```bash
bash voix/installer.sh
```
ffmpeg + sox (apt), venv `voix/.venv` (Python 3.12 : qwen-tts, faster-whisper, soundfile, `av<17`), poids
pré-téléchargés dans `~/.cache/huggingface` (~5 Go). Compter 1 à 5 min.

## 2. Générer une voix off
```bash
voix/.venv/bin/python voix/roger_tts.py script.txt voix.wav voix_words.json
python3 moteur/words_tool.py voix_words.json voix.wav w_<nom>.py voix_out.wav   # branche claude/pilotage
```
- `script.txt` : le texte tel qu'il doit s'afficher (orthographe exacte ; « Un : », « cinq minutes », « ? » isolé à la
  française : tout va). La ponctuation donne le rythme : virgules pour respirer, « : » avant une étape, « ! » ou « ? »
  pour relancer.
- Sorties : `voix.wav` (mono 48 kHz), `voix_words.json` (format Scribe : mots du script, temps de faster-whisper),
  `voix_rapport.json` (détail par bloc : prises, transcription, écarts, hauteur).
- Ce qui rend la voix naturelle : les phrases sont dites **par paragraphes** (70 mots au plus, environ 20 s ; réglage
  « plus fluide » choisi par le propriétaire le 18 déc. 2026, à la place des blocs de 2 ou 3 phrases), le modèle voyant
  tout le paragraphe d'avance, donc l'intonation suit le sens au lieu de réciter phrase par phrase. Entre deux blocs, la pause
  dépend de la ponctuation (0,30 à 0,52 s, un peu variée) ; un silence de plus de 0,45 s dans un bloc est raccourci.
- Chaque bloc est réécouté par Whisper. Il est refait (jusqu'à 4 prises, la meilleure est gardée) si un mot manque
  (homophones et élisions tolérés, sauf « Roger »), s'il s'emballe, s'il contient un trou, ou si sa hauteur sort de
  -3 à +5 demi-tons autour de la référence : un paragraphe long a tendance à retomber dans le grave, il est alors refait.
- `--graine N` change toutes les prises (utile pour refaire une voix entière différente).

## 3. Durées attendues (CPU 4 cœurs, bf16)
- Avec les paragraphes (depuis le 18 déc.) : **10 à 14 min pour 60 s**, contrôle compris (un paragraphe retombé dans le
  grave est refait, chaque prise coûte 2 à 3 min). Le premier lancement du conteneur ajoute 1 à 3 min de chargement.
- Mémoire : pic de **9 Gio** : lancer les voix l'une après l'autre, jamais en parallèle ni pendant un rendu 3D.
- Sans bf16 sur le processeur, `roger_tts.py` passe tout seul en fp32 par lots de 2 (plus lent, même voix).

## 4. Si la voix est trop longue ou trop courte (cible 58 à 63 s)
Roger lit environ **3,1 mots/s pauses comprises** : 58-63 s ≈ **180 à 190 mots**.
Réécrire le script (enlever ou ajouter une phrase) et relancer : c'est gratuit. Ne pas accélérer l'audio
(sauf petit réglage `tempo` de words_tool.py, 0,97 à 1,03).

## 5. Si une phrase reste fautive
Les écarts restants sont listés à la fin. Souvent c'est Whisper qui entend mal (« boues » → « bouts ») :
vérifier dans `voix_rapport.json`. Sinon reformuler la phrase (mot plus courant, virgule après « Roger ») et relancer.

## 6. Revenir à l'ancienne voix D
Tout est dans `anciennes/` (référence, rapport, essai) ; l'outil de la voix D est dans l'historique git
(commit e213416). Ne pas mélanger : une vidéo = une seule voix.
