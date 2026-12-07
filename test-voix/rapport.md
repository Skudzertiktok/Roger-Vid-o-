<!-- relance-2 -->
## Relance du 2026-12-07 03:42 UTC : toujours bloqué

L'autorisation de `huggingface.co` **n'est pas active** dans ce conteneur. Le proxy de sortie répond toujours
`HTTP/1.1 403 Forbidden (agent proxy: no rule or network setting allows this host)` au `CONNECT`.
Rien n'a été installé ni généré. **ElevenLabs : aucun appel, aucun crédit** (même pas `creative_get_flow_run_status`, inutile tant que les modèles sont inaccessibles).

| URL testée | Résultat |
|---|---|
| `https://huggingface.co/Qwen/Qwen3-TTS-12Hz-0.6B-Base/resolve/main/config.json` | 403 proxy (CONNECT refusé) |
| `https://huggingface.co/api/models/Qwen/Qwen3-TTS-12Hz-0.6B-Base` | 403 proxy (impossible de lister les fichiers de poids) |
| `https://cdn-lfs.huggingface.co/` (Range 0-1023) | 403 proxy |
| `https://cdn-lfs-us-1.hf.co/` | 403 proxy |
| `https://cas-bridge.xethub.hf.co/` | 403 proxy |
| `https://hf.co/` | 403 proxy |
| `https://modelscope.cn/` | 403 proxy |
| `https://pypi.org/simple/` (témoin) | 206 OK |

Domaines exacts refusés : `huggingface.co`, `hf.co`, `cdn-lfs.huggingface.co`, `cdn-lfs-us-1.hf.co`, `cas-bridge.xethub.hf.co`, `modelscope.cn`.

**À faire :** la politique réseau se règle au niveau de *l'environnement* cloud (pas de la session). Vérifier que la modification
a bien été enregistrée sur l'environnement utilisé par cette tâche planifiée, avec `huggingface.co` **et** ses CDN
(`*.hf.co`, `cdn-lfs.huggingface.co`, `cas-bridge.xethub.hf.co`), puis relancer. Voir https://code.claude.com/docs/en/claude-code-on-the-web.
Le serveur MCP GitHub du plugin a aussi été refusé par le proxy (sans effet ici : git et `gh api` passent).

---

# Test voix de synthèse gratuites (CPU) — Les Chantiers De Roger

Date : 7 décembre 2026 — exécution automatique, sans surveillance.

## Résultat principal : test bloqué par le réseau, aucune variante générée

Le proxy de sortie de ce conteneur **refuse huggingface.co (HTTP 403)**. Or tous les poids nécessaires n'y sont publiés
(Qwen3-TTS, Chatterbox, et les modèles CTranslate2 de faster-whisper). Les sources officielles de secours sont refusées
elles aussi (ModelScope pour Qwen, le CDN OpenAI pour Whisper). Résultat : **aucun MP3 A, B, C ou D n'a pu être produit**,
et la transcription faster-whisper (contrôle objectif et horodatages) n'a pas pu tourner non plus.

**ElevenLabs : aucun crédit consommé.** L'URL de l'épisode radiateur était encore valide (HTTP 200) : aucun appel ElevenLabs n'a été fait,
pas même `creative_get_flow_run_status`.

### Domaines réseau bloqués (403 du proxy, `connect_rejected`)

| Domaine | Utilité | Contournement officiel ? |
|---|---|---|
| `huggingface.co` | poids Qwen3-TTS, Chatterbox, faster-whisper (`Systran/faster-whisper-small`) | ModelScope pour Qwen uniquement, bloqué aussi |
| `modelscope.cn`, `www.modelscope.cn` | miroir officiel des poids Qwen3-TTS (README Qwen) | — |
| `download.pytorch.org` | roues PyTorch CPU | oui : PyPI (torch 2.15.0+cu132 installé, tourne sur CPU, mais plus lourd) |
| `openaipublic.azureedge.net` | poids Whisper d'origine (openai-whisper) | — |
| `hf-mirror.com`, `www.kaggle.com` | testés par curiosité, refusés aussi (et non officiels, donc non utilisés) | — |
| `github.com` (pages web), `codeload.github.com` (archives) | README Qwen3-TTS, code source Chatterbox V3 | README via `raw.githubusercontent.com` ; Chatterbox V3 non |

Domaines accessibles : `pypi.org`, `files.pythonhosted.org`, `raw.githubusercontent.com`, `api.github.com`, `elevenlabsusercontent.com`.

**Pour débloquer :** autoriser `huggingface.co` dans la politique réseau de l'environnement (avec ses CDN de fichiers :
`cdn-lfs.huggingface.co`, `cdn-lfs-us-1.hf.co`, `cas-bridge.xethub.hf.co`), puis relancer
`scripts/lancer_tout.sh <content.mp3>`. Tout le reste est prêt.

## Environnement

- 4 cœurs Intel Xeon 2,1 GHz, 15,7 Gio de RAM (sans swap), ~49 Gio disque libre au moment du test.
- Python 3.13 système, mais venvs `uv` séparés : 3.12 pour Qwen (qwen-tts 0.x, transformers 4.57.3, faster-whisper 1.2.1),
  3.11 pour Chatterbox (version de Python recommandée par Resemble AI).
- `pip install -U qwen-tts faster-whisper` : **OK** depuis PyPI. Torch vient de PyPI (version CUDA, utilisable sur CPU) car download.pytorch.org est bloqué.
- `pip install chatterbox-tts` : **OK** sur Python 3.11 (version 0.1.7, torch 2.6.0 fixé par le paquet). Attention : la version PyPI 0.1.7 n'accepte que `from_pretrained(device)`, ce qui donne le multilingue **V2**. La V3 recommandée par le README n'existe que dans le dépôt GitHub, et `codeload.github.com` renvoie 403 pour l'archive (pas de `git clone` possible non plus). Le script B essaie la V3 et revient à la V2 sinon. `ChatterboxMultilingualTTS.generate(text, language_id, audio_prompt_path, …)` est vérifié dans le code installé.
- ffmpeg 6.1.1 présent. **`sox` absent** : qwen-tts l'avertit à l'import (« SoX could not be found »). À installer (`apt-get install sox`) avant le vrai test.
- flash-attn absent : normal sur CPU, qwen-tts bascule sur l'implémentation PyTorch.

## Licences (vérifiées sur les dépôts officiels ; fiches Hugging Face inaccessibles)

| Modèle | Licence | Usage commercial |
|---|---|---|
| Qwen3-TTS (code et poids, `Qwen/Qwen3-TTS-*`) | Apache 2.0 (LICENSE du dépôt QwenLM/Qwen3-TTS) | oui. À reconfirmer sur la fiche HF dès qu'elle sera accessible |
| Chatterbox / Chatterbox Multilingual (Resemble AI) | MIT | oui. Le README précise que le dépôt est désormais une archive sans support ni mises à jour. Les sorties contiennent un filigrane audio imperceptible (Perth) |
| faster-whisper + Whisper small | MIT | oui |

**À noter pour C :** il n'existe pas de VoiceDesign 0.6B. Le seul modèle VoiceDesign publié est `Qwen3-TTS-12Hz-1.7B-VoiceDesign`.
Le script C l'utilise. Il sera environ 3 fois plus lent sur CPU que le 0.6B, mais il ne sert qu'une fois pour créer la voix de Roger.
La routine quotidienne (D) reste sur le 0.6B Base.

## Tableau des variantes

| Var. | Moteur | Licence | Génération | Facteur temps réel | RAM max | Écarts de transcription | Problèmes |
|---|---|---|---|---|---|---|---|
| 0 | ElevenLabs eleven_v4 (référence « Moi ») | — | — | — | — | non vérifiés (pas de Whisper) | extrait coupé sans Whisper, voir plus bas |
| A | Qwen3-TTS 0.6B Base, clone « Moi » | Apache 2.0 | — | — | — | — | poids non téléchargeables (huggingface.co 403) |
| B | Chatterbox Multilingual (V2 via PyPI, V3 si dispo), clone « Moi » | MIT | — | — | — | — | poids non téléchargeables (huggingface.co 403) |
| C | Qwen3-TTS **1.7B** VoiceDesign, « Roger » | Apache 2.0 | — | — | — | — | poids non téléchargeables ; pas de VoiceDesign 0.6B |
| D | Qwen3-TTS 0.6B Base, clone de C | Apache 2.0 | — | — | — | — | dépend de C |

## Référence « Moi » (`ref_moi.wav`, `0_ref_moi_elevenlabs.mp3`)

Sans faster-whisper, la découpe a été faite par **détection des silences** (ffmpeg `silencedetect`, −35 dB, 150 ms) :

| Plage (s) | Proposition de la citation |
|---|---|
| 0,17 – 1,78 | Ton radiateur est brûlant en bas… |
| 2,09 – 3,11 | mais froid en haut ? |
| 3,67 – 4,92 | Ce n'est pas une panne. |
| 5,12 – 6,05 | C'est une bulle d'air. |
| 6,28 – 7,79 | L'air est plus léger que l'eau : |
| 8,14 – 10,38 | il monte et se coince en haut du radiateur, |
| 10,60 – 11,72 | pile à la place de l'eau chaude. |
| *pause 11,72 – 12,06* | |

Les 7 blocs de parole correspondent exactement aux 7 propositions de la citation, et leur durée suit la longueur du texte.
Coupe faite à **11,90 s**, au milieu de la pause, avec un fondu de 100 ms. Sortie en WAV mono 24 kHz, 16 bits.
C'est très probablement juste, mais **non vérifié à l'oreille ni par Whisper**. `scripts/decoupe_ref_moi.py` refait la découpe
proprement avec les horodatages par mot de faster-whisper dès que le réseau le permet.

**Horodatages par mot de faster-whisper : non évalués.** Le modèle n'a pas pu être téléchargé, donc impossible de dire s'ils sont assez
propres pour remplacer ceux d'ElevenLabs dans les sous-titres. Le script les enregistre dans `horodatages_ref_moi.json` pour cette vérification.

## Contenu du dossier

- `ref_moi.wav`, `0_ref_moi_elevenlabs.mp3` (loudnorm I=−16, TP=−1,5, LRA=11, MP3 mono 44,1 kHz 128 kb/s).
- `roger_ref.wav` : **absent**, car il dépend de C.
- `scripts/commun.py` : texte de test, découpe phrase par phrase avec silences de 350 ms, mesures (temps, facteur temps réel, RAM max),
  normalisation, transcription faster-whisper (small, fr, `word_timestamps=True`), et calcul des mots faux, oubliés ou ajoutés.
- `scripts/decoupe_ref_moi.py`, `variante_A_qwen_moi.py`, `variante_B_chatterbox_moi.py`, `variante_C_qwen_design.py`
  (3 essais, garde celui qui a le moins d'écarts de transcription), `variante_D_qwen_roger_clone.py` (environ 12 s de C, coupées à la fin de « gestes. »).
- `scripts/lancer_tout.sh` : installe les deux venvs et enchaîne tout.

Les appels d'API ont été vérifiés contre le code installé de qwen-tts (`create_voice_clone_prompt`, `generate_voice_clone`,
`generate_voice_design`, `language="French"`) et contre le code installé de chatterbox-tts 0.1.7 (`from_pretrained(device)`, `generate(text, language_id="fr", audio_prompt_path=…)`). Les scripts **n'ont pas pu être exécutés** de bout en bout, faute de poids.
