<!-- voix-pret -->
# Voix « Roger » (voix E) prête pour la routine — 14 déc. 2026

Demande du propriétaire : la voix D est « un peu trop grave et trop robotique » ; il la veut plus naturelle, avec des
intonations et un rythme plus humains, comme l'ancienne voix ElevenLabs, mais toujours faite ici (sans ElevenLabs).
Il a choisi à l'écoute la voix E (« nouvelle voix ») parmi trois extraits. Tout tourne sur le CPU (4 cœurs, sans GPU).

## 1. Diagnostic de la voix D
Mesures sur le même texte (pyin pour la hauteur, silences < -40 dB pour les pauses) :

| Voix | Hauteur médiane | Intonation (écart-type) | Pauses / min | Pause moyenne | Part de parole |
|---|---|---|---|---|---|
| Ancienne voix ElevenLabs (cible) | 120,6 Hz | 4,29 dt | 25,8 | 0,29 s | 87 % |
| Voix D (essai radiateur) | 99,1 Hz | 4,15 dt | 42,5 | 0,39 s | 73 % |

D est 3 demi-tons trop grave (le clone 0.6B dérive vers le grave : sa référence C était à ~120 Hz) et hachée :
chaque phrase était générée seule puis recollée avec une pause fixe, d'où le rythme de liste récitée.

## 2. Ce qui a changé dans `roger_tts.py`
- Modèle **1.7B Base** au lieu du 0.6B, en bf16 (moitié moins de mémoire que fp32).
- Texte donné en entier au modèle (`non_streaming_mode`) et **phrases dites par blocs de 2 ou 3** (36 mots au plus) :
  l'intonation enchaîne d'une phrase à l'autre. Blocs générés par lots de 4 (plus rapide).
- Pauses entre blocs selon la ponctuation (. 0,30-0,40 s ; ? 0,40-0,52 ; ! 0,34-0,44 ; : 0,30-0,38), tirées au hasard ;
  silences de plus de 0,45 s dans un bloc ramenés à 0,26-0,36 s.
- Contrôle Whisper par bloc, homophones et élisions tolérés (« l'évier » / « lévier »), sauf « Roger ».
- **Contrôle de hauteur** : un bloc dont la F0 médiane sort de -5,5 à +5 dt autour de la référence (133 Hz) est refait.
  Dans l'essai, un bloc explicatif était retombé à 87 Hz (le grave de D) : refait du premier coup à 112 Hz.
- Longueur de génération plafonnée (un bloc qui s'emballe ne bloque plus un lot).

## 3. La voix E : une voix inventée
- Dessinée avec Qwen3-TTS-12Hz-1.7B-VoiceDesign, graine 7, sur le texte de `roger_ref.txt`, d'après cette description :
  « French man in his fifties with a deep, warm and friendly voice. He talks like a cheerful neighbour explaining a
  DIY trick: spontaneous, natural conversational rhythm, varied melody, emphasis on key words, a smile in his voice.
  Standard French accent, very human. » Ce n'est la voix de personne (aucun clonage d'une vraie voix).
- Hauteur de la référence relevée de 112 à 133 Hz (Praat, « Change gender », formants inchangés) : le clone parle
  2 à 3 dt sous sa référence, il retombe ainsi vers 113-115 Hz, la hauteur de l'ancienne voix ElevenLabs.
- Référence : `roger_ref.wav` (17,0 s, mono 24 kHz) + `roger_ref.txt`. Ne pas les modifier.

Comparaison à l'écoute (texte « évier » de 83 mots, mêmes réglages sauf la référence) :

| Version | Hauteur | Intonation | Pauses / min | Pause moy. | Parole |
|---|---|---|---|---|---|
| D, ancien outil (0.6B, phrase par phrase) | 95,7 Hz | 3,98 dt | 40,7 | 0,39 s | 74 % |
| Même timbre (référence C), nouvel outil | 107,7 Hz | 4,41 dt | 38,0 | 0,30 s | 81 % |
| **E, nouvel outil (retenue)** | **115,1 Hz** | **4,58 dt** | **24,5** | **0,28 s** | **88 %** |

## 4. Essai en conditions réelles : épisode radiateur (199 mots, même script que l'essai D)

| Mesure | Voix D | Voix E |
|---|---|---|
| Durée de la voix | 66,6 s | **64,5 s** |
| Hauteur médiane | 99,1 Hz | **113,2 Hz** |
| Intonation (écart-type ; étendue p10-p90) | 4,15 dt ; 11,0 dt | 4,22 dt ; 11,1 dt |
| Pauses / min ; pause moyenne | 42,5 ; 0,39 s | 36,4 ; 0,31 s |
| Part de parole | 73 % | 81 % |
| Prises | 21 pour 20 phrases | 9 pour 8 blocs (1 bloc refait : hauteur) |
| Écarts restants | aucun | aucun |
| Temps de calcul | 458 s (6,9 s par s de voix) | **320 s (4,9 s par s de voix)** ; 1er lancement à froid : 540 s |
| Pic de mémoire | ~6 Gio | **8,9 Gio** |

- `moteur/words_tool.py` (branche claude/pilotage) accepte la sortie : « voix 64.52 s ; VEND 64.24 », 199 mots.
- Hauteur par bloc : 117, 112, 121, 115, 108, 112, 102 et 129 Hz (de -4,6 à -0,5 dt sous la référence).
- Fichiers : `essai_radiateur_E.mp3` (loudnorm I=-16 TP=-1,5 LRA=11, mono 44,1 kHz 128 kb/s),
  `essai_radiateur_E_words.json`, `essai_radiateur_E_rapport.json`.

## 5. Points d'attention
- **Durée** : 199 mots donnent 64,5 s. Pour la cible de 58 à 63 s, viser **180 à 190 mots**.
- Les exclamations et la question finale montent nettement (ton enjoué) : c'est ce que le propriétaire a entendu et
  choisi. Le contrôle de hauteur n'arrête que les écarts extrêmes.
- Whisper ne juge ni l'intonation ni l'accent : écouter de temps en temps.
- 9 Gio de mémoire au pic : une voix à la fois, jamais pendant un rendu 3D.
- Une vidéo = une seule voix : ne pas mélanger D et E dans un même montage.

## 6. Réglage « plus fluide » (18 déc. 2026)

Demande du propriétaire (17 déc.) : la voix de Roger doit être « un peu plus humaine ». Trois extraits du même texte
oral (« porte qui grince », 84 mots) lui ont été envoyés ; il a choisi le **n° 2**.

| Extrait | Réglage | Hauteur par bloc | Intonation |
|---|---|---|---|
| 1, actuelle | voix E, blocs de 36 mots (3 blocs) | 122, 139, 121 Hz | 4,47 dt |
| **2, plus fluide (retenu)** | voix E, paragraphes de 70 mots (2 blocs), bloc refait sous -3 dt | 118, 121 Hz | 3,90 dt |
| 3, nouveau timbre | nouvelle référence VoiceDesign à 132 Hz sans retouche de hauteur, paragraphes | 112, 109 Hz | 3,84 dt |

Ce qui change dans `roger_tts.py` :
- `BLOC_MOTS` passe de 36 à 70 : le texte est dit par paragraphes d'environ 20 s, avec moins de coupures.
- `HAUTEUR_MIN_DT` passe de -5,5 à -3 dt : les longs paragraphes retombaient dans le grave (jusqu'à -5,3 dt), ils
  sont refaits.
- Comparaison avec Whisper plus tolérante pour les mots qui se prononcent pareil (« ta porte » / « t'apporte »,
  « trouver » / « trouvez »), qui faisaient refaire des paragraphes justes pour rien.
- Les règles d'écriture vont avec (playbook, 17 déc.) : textes écrits pour l'oreille, voix non accélérée (tempo 1,00).

Essai en conditions réelles (script « porte qui grince » du 18 déc., 188 mots, ancienne tolérance) : voix de 59,3 s,
3 paragraphes à 119, 119 et 130 Hz (-1,9, -2,0 et -0,4 dt), 6 prises, 807 s de calcul (dont 93 s de chargement).
