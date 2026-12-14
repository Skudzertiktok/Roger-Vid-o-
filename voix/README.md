# Voix de « Claude et Léo » (gratuites, sur le processeur)

Deux voix inventées, qui ne sont celles de personne : chacune a été créée à partir d'une description écrite avec
Qwen3-TTS VoiceDesign, puis chaque réplique est dite par Qwen3-TTS 1.7B Base, qui clone la référence du personnage.
faster-whisper (small) réécoute chaque prise et la refait (jusqu'à 4 fois) si un mot manque ou si un prénom est avalé.

Depuis le 14 déc. 2026 (voix retravaillées pour être plus naturelles, mêmes personnages) : modèle 1.7B au lieu du
0.6B, texte entier donné d'avance au modèle (l'intonation suit le sens de la phrase), répliques générées par lots de 4,
silences trop longs à l'intérieur d'une réplique raccourcis. Claude retrouve la hauteur de sa référence (le 0.6B le
rendait plus grave).
ElevenLabs n'est plus utilisé.

- `references/leo.wav` + `leo.txt` : Léo. `references/claude.wav` + `claude.txt` : Claude. Les descriptions sont dans
  `references/choix.json`. Ne pas les modifier : ce sont les voix de la série.

## Installer

`bash voix/installer.sh` : environnement Python `voix/.venv` et poids dans `~/.cache/huggingface` (environ 2 à 4 min
la première fois, ~5 Go de poids ; huggingface.co et ses CDN, pypi.org, files.pythonhosted.org). `--conception` ajoute le modèle
VoiceDesign, utile seulement pour refaire des références.

## Avec le moteur

Depuis `moteur/` :

```
CEL_VOIX=locale CEL_VOIX_CMD="python3 ../voix/cel_voix_moteur.py" npm run voix -- <episode>
```

`cel_voix_moteur.py` reçoit du moteur la liste des répliques absentes du cache, appelle `cel_tts.py` avec les deux
références, puis rend au moteur un wav et les mots horodatés par réplique. Les répliques que Whisper entend encore
mal après toutes les prises sont listées à la fin : reformule-les dans `script.json` et relance (seules les répliques
changées sont refaites).

## Seul

```
voix/.venv/bin/python voix/cel_tts.py repliques.json sortie/ --voix leo=voix/references/leo.wav,claude=voix/references/claude.wav
```

`repliques.json` : `{"repliques": [{"id": "k01", "personnage": "leo", "texte": "…", "tts": "…"}]}`, ou directement un
`script.json` de la série. Options : `--essais`, `--graine`, `--assemblage dialogue.mp3`, `--fils`,
`--lot`, `--precision`, `--modele`. Voir l'en-tête de
`cel_tts.py`.

## Repères

- Environ 11 s de calcul par seconde de voix (4 cœurs, bf16, ≈ 5 Gio de mémoire) : 10 à 12 min pour un épisode de
  60 s. Une voix à la fois. Sans bf16 sur le processeur, `cel_tts.py` passe tout seul en fp32 par lots de 2 (plus lent).
- Les balises d'émotion entre crochets ne sont pas lues : le ton vient de la référence et de la ponctuation.
- Licences : Qwen3-TTS (Apache 2.0), faster-whisper et poids Whisper (MIT).
