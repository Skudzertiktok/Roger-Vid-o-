#!/usr/bin/env bash
# Installe tout ce qu'il faut pour roger_tts.py (CPU, sans GPU). Durée : ~2 à 6 min au premier lancement (poids : ~5 Go).
# Usage : bash voix/installer.sh        (crée voix/.venv ; les poids vont dans le cache Hugging Face ~/.cache/huggingface)
set -uo pipefail
DEBUT=$(date +%s)
cd "$(dirname "$0")"
if ! command -v ffmpeg >/dev/null || ! command -v sox >/dev/null; then
  (apt-get update -qq && apt-get install -y -qq sox ffmpeg) || echo "AVERTISSEMENT : apt-get a échoué, on continue (ffmpeg et sox sont nécessaires)."
fi
command -v uv >/dev/null || { curl -LsSf https://astral.sh/uv/install.sh | sh; export PATH="$HOME/.local/bin:$PATH"; }
set -e
[ -x .venv/bin/python ] || uv venv -q -p 3.12 .venv
# av<17 : PyAV 18+ a retiré l'argument metadata_errors utilisé par faster-whisper 1.2.x (toute transcription plante)
VIRTUAL_ENV=$PWD/.venv uv pip install -q -U qwen-tts faster-whisper soundfile 'av<17'
.venv/bin/python - <<'PY'
from huggingface_hub import snapshot_download
for repo in ["Qwen/Qwen3-TTS-12Hz-1.7B-Base", "Qwen/Qwen3-TTS-Tokenizer-12Hz", "Systran/faster-whisper-small"]:
    print("poids :", repo, "->", snapshot_download(repo))
PY
echo "Installation terminée en $(( $(date +%s) - DEBUT )) s. Lancer : voix/.venv/bin/python voix/roger_tts.py script.txt sortie.wav sortie_words.json"
