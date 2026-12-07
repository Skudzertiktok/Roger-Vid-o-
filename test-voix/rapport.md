<!-- relance-3 -->
# Test des voix de synthèse gratuites sur CPU : Les Chantiers De Roger

Relance n° 3 du 7 décembre 2026 (vers 03:50–04:20 UTC), en exécution automatique sans surveillance.
**Les quatre variantes ont été générées.** Le réseau passe désormais : `huggingface.co` répond 200 et les poids arrivent
par `us.aws.cdn.hf.co` (206 sur une requête Range).
**ElevenLabs : aucun crédit consommé.** Le seul appel a été `creative_get_flow_run_status`, une lecture gratuite qui a servi à obtenir l'URL fraîche du MP3 radiateur.

## Tableau des variantes

Texte de test : « Tu sens un courant d'air glacé… elle laisse passer le froid ? » (8 phrases, 75 mots), généré phrase par phrase avec 350 ms de silence entre les phrases.
Les temps de génération ne comptent pas le chargement du modèle (15 à 25 s). La RAM max est celle du processus entier, transcription Whisper comprise.

| Var. | Moteur | Licence (fiche HF) | Durée audio | Génération | Facteur temps réel | RAM max | Écarts de transcription | Problèmes |
|---|---|---|---|---|---|---|---|---|
| 0 | ElevenLabs eleven_v4, voix « Moi » (extrait de référence) | — (payant) | 11,9 s | — | — | — | « brûlant » transcrit « brûlure » (erreur de Whisper small : le modèle medium l'entend bien) | aucun |
| A | Qwen3-TTS-12Hz-**0.6B-Base**, clone de « Moi » | Apache 2.0 | 23,9 s | 166 s | **6,95** | 6,3 Gio | **« Roger a » → « regez »**. Un/Deux/Trois → 1/2/3 (simple écriture de Whisper, pas une faute) | Le nom « Roger » semble mal prononcé. Débit rapide (environ 3,1 mots/s) |
| B | Chatterbox Multilingual **V2** (chatterbox-tts 0.1.7, PyPI), clone de « Moi » | MIT | 36,0 s | 218 s | 6,05 | 6,9 Gio | aucun (hors 1/2/3) | Débit lent et longs silences : 8 pauses de 0,8 à 1,5 s. 2 « forcing EOS » (fin de phrase forcée après répétition de jetons) sans perte de texte. V3 indisponible sur PyPI. Filigrane audio Perth intégré |
| C | Qwen3-TTS-12Hz-**1.7B-VoiceDesign**, « Roger » (essai 1 sur 3 retenu) | Apache 2.0 | 24,2 s | 133 s | 5,51 | 9,9 Gio | **aucun, transcription parfaite** | L'essai 2 a oublié un mot (« en »). L'essai 3 a fait 4 écarts (« glaissé », « conne à joie »). Il faut donc toujours contrôler avec Whisper |
| D | Qwen3-TTS-12Hz-0.6B-Base, clone de C (`roger_ref.wav`) | Apache 2.0 | 23,3 s | 128 s | 5,50 | 6,2 Gio | aucun (hors 1/2/3) | **La voix dérive vers le grave** (F0 médiane de 99 Hz contre 121 Hz pour la référence). La référence ne dure que 7,5 s, voir plus bas |

### Contrôle sans écoute : similarité de locuteur et hauteur de voix

`scripts/similarite_locuteur.py` mesure le cosinus entre empreintes vocales (encodeur vocal de Chatterbox ; 1 = même voix)
et la F0 médiane (pyin). Résultats dans `mesures_similarite.json`.

| Comparaison | Similarité | F0 médiane |
|---|---|---|
| ref_moi ↔ A (Qwen) | 0,964 | 118,6 → 128,6 Hz |
| ref_moi ↔ B (Chatterbox) | 0,963 | 118,6 → 134,7 Hz |
| ref_moi ↔ C (Roger) | 0,769 | 118,6 → 120,0 Hz (« Roger » est donc bien une autre voix, pas plus grave) |
| roger_ref ↔ D | 0,872 | 121,4 → **99,2 Hz** |
| C ↔ D | 0,920 | — |
| *Essai annexe D-bis : référence de 11,5 s (jusqu'à « allumée. »)* | ***0,947 / 0,948*** | *118,6 → 110,7 Hz* |

Lecture : A et B clonent « Moi » aussi bien l'un que l'autre, un peu plus aigu que l'original. D, avec une référence de 7,5 s, s'éloigne nettement de C.
Avec une référence de 11,5 s (essai annexe, non conservé), la ressemblance remonte à 0,95. Mais cet essai a lui aussi transformé « Roger a » en « rejet à ».
La coupe « environ 12 s, à la fin de « gestes. » » prévue dans le script ne tombe qu'à 7,5 s, parce que C parle vite.
**Pour la routine quotidienne, il faut une référence Roger de 11 à 15 s.**

### Points de vigilance

- **« Roger a » est mal prononcé (ou mal lié) par le clone Qwen 0.6B dans 2 essais sur 3** (A, D-bis). C'est le nom de la chaîne. Pistes : écrire « Roger, il a… » ou « Roger a enfin… » avec une virgule, puis contrôler automatiquement par Whisper et régénérer la phrase en cas d'écart (la génération se fait phrase par phrase, donc on ne refait que la phrase fautive).
- C (VoiceDesign) n'est pas déterministe : 1 essai sur 3 est parfait, 1 sur 3 est mauvais. Ce n'est pas gênant, car il ne sert qu'une fois, pour créer la voix.
- B est un tiers plus lent à l'écoute (36 s au lieu de 24 s) pour le même texte : mauvais pour un format TikTok de 60 s, sauf à raccourcir les silences après coup.

## Horodatages par mot de faster-whisper pour les sous-titres

Évalués sur l'épisode radiateur complet (62 s, 215 mots, `horodatages_ref_moi.json`) et sur chaque sortie (`horodatages_*.json`).

- **Calage : bon.** Aucun chevauchement, aucun mot de plus d'une seconde, les pauses sont bien respectées, et la fin tombe à 62,18 s pour un audio de 62,28 s. C'est utilisable pour des sous-titres mot à mot.
- **À nettoyer avant usage (simple post-traitement) :**
  - Les élisions sont coupées en deux jetons (« n » + « 'est », « l » + « 'eau ») avec des durées de 40 à 60 ms. Il faut les recoller (`commun.transcrire` le fait déjà pour le texte).
  - Les « ? » sont isolés comme des mots, avec une durée parasite (jusqu'à 0,48 s). Il faut les rattacher au mot précédent.
  - 23 jetons sur 215 durent moins de 80 ms : à regrouper par groupes de 2 ou 3 mots pour l'affichage.
  - Les nombres sont écrits en chiffres (« Un : » devient « 1. »).
- **Le texte reconnu n'est pas fiable mot pour mot.** Avec le modèle small : « brûlure » pour « brûlant », « bouts » pour « boues », « camp » pour « quand ». Le modèle medium (69 s pour 62 s d'audio) corrige « brûlant » et « quand », mais garde « bouts », « barres » et « tuyau ».
- **Conclusion :** ne pas afficher le texte de Whisper. Il vaut mieux **aligner le script connu sur les horodatages de Whisper**
  (on garde les mots du script et les temps de Whisper, appariés par `difflib`, comme dans `commun.comparer`). Ainsi l'orthographe est exacte et le calage reste celui de Whisper.
  Avec ce traitement, les horodatages de faster-whisper (small suffit) peuvent remplacer ceux d'ElevenLabs.

## Estimation : 3 voix off d'environ 60 s par jour sur ce CPU

Machine : 4 cœurs Xeon à 2,1 GHz, 15,7 Gio de RAM, sans GPU, en float32.

| Poste | Qwen 0.6B Base (clone Roger, comme D) | Chatterbox V2 |
|---|---|---|
| Génération de 60 s d'audio (RTF de 5,5 à 7) | 5,5 à 7 min | ~6 min, mais pour seulement ~40 s de texte « utile » au rythme de Qwen |
| Chargement du modèle (une fois par lot) | ~20 s | ~25 s |
| Contrôle Whisper small par voix off | ~25 s | ~25 s |
| **3 voix off** | **≈ 18 à 23 min** | ≈ 27 à 30 min pour le même texte |
| Avec ~1 phrase sur 8 régénérée après contrôle | **≈ 20 à 26 min par jour** | — |

C'est jouable en tâche de nuit. Il faut tout faire tourner **en séquence**, car C seul monte à 10 Gio de RAM.
La création de la voix (C) est un coût unique : 2 à 3 min par essai et 3 essais conseillés.

## Recommandation

**D est la bonne voie** : Roger conçu une fois avec VoiceDesign 1.7B, puis cloné chaque jour avec le 0.6B Base. C'est gratuit, sous licence Apache 2.0, et c'est le plus rapide (RTF 5,5).
Deux conditions : une référence Roger de 11 à 15 s, et un contrôle Whisper avec régénération automatique des phrases fautives (surtout autour de « Roger »).
Rien ne remplace une **écoute humaine** des 5 MP3 avant de décider : les mesures ci-dessus ne disent rien du naturel, de l'intonation ni de l'accent.

## Modifications apportées aux scripts (ils tournent maintenant de bout en bout)

- `av<17` : PyAV 18 et 19 ont retiré l'argument `metadata_errors` qu'utilise faster-whisper 1.2.1, ce qui faisait planter toute transcription.
- `setuptools<81` dans le venv Chatterbox : sans `pkg_resources`, le filigrane Perth valait `None` et `from_pretrained` plantait.
- `commun.transcrire` recolle les mots avec leurs espaces d'origine (« l'eau » au lieu de « l 'eau ») et `_mots` normalise « ' ».
  Sans cela, les comparaisons signalaient de faux écarts et `decoupe_ref_moi.py` ne trouvait pas « eau chaude ».
- `commun.bilan` enregistre désormais `horodatages_<variante>.json`.
- `lancer_tout.sh` : `/usr/bin/time` est absent du conteneur, donc il n'est utilisé que s'il existe. Ajout de `similarite_locuteur.py`.
- `sox` installé par apt (OK). Le texte de test, la description de « Roger » et la normalisation n'ont pas été modifiés.
- La découpe de `ref_moi.wav` par Whisper tombe exactement à 11,90 s, comme l'ancienne découpe par silences. Le fichier est inchangé à l'octet près.

## Licences (vérifiées sur les fiches Hugging Face)

| Modèle | Licence | Usage commercial |
|---|---|---|
| `Qwen/Qwen3-TTS-12Hz-0.6B-Base`, `Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign`, `Qwen/Qwen3-TTS-Tokenizer-12Hz` | Apache 2.0, sans accès restreint | oui |
| `ResembleAI/chatterbox` | MIT | oui (dépôt archivé, filigrane Perth dans les sorties) |
| `Systran/faster-whisper-small` (et medium) | MIT | oui |

## Contenu du dossier

- MP3 normalisés (loudnorm I=−16, TP=−1,5, LRA=11, mono 44,1 kHz 128 kb/s) : `0_ref_moi_elevenlabs`, `A_moi_qwen`, `B_moi_chatterbox`,
  `C_roger_design` (= essai 1), `D_roger_clone`, ainsi que `C_essai1..3` pour comparer.
- Références : `ref_moi.wav` (11,9 s), `roger_ref.wav` (7,5 s) avec `roger_ref.txt`.
- Mesures : `mesures_*.json` (durée, temps, RTF, RAM, transcription, écarts), `mesures_similarite.json`, horodatages `horodatages_*.json`.
- `scripts/` : `lancer_tout.sh <content.mp3>` refait tout (environ 25 min, plus environ 12 Gio de poids et 12 Gio de venvs au premier lancement).
  Les venvs (`scripts/.vq`, `scripts/.vc`) et les poids ne sont pas versionnés (`.gitignore`).
