#!/usr/bin/env bash
# Installe tout ce qu'il faut pour cel_tts.py (voix « Claude et Léo », CPU seul, sans GPU, sans ElevenLabs).
# Adapté de voix/installer.sh (voix Roger, branche claude/voix).
# Usage : bash installer.sh              -> venv .venv + poids pour la routine (1.7B Base, tokenizer, faster-whisper small ; ~5 Go)
#         bash installer.sh --conception -> ajoute le modèle VoiceDesign 1.7B (seulement pour refaire les références)
# Les poids vont dans le cache Hugging Face (~/.cache/huggingface).
set -uo pipefail
DEBUT=$(date +%s)
cd "$(dirname "$0")"
if ! command -v ffmpeg >/dev/null || ! command -v sox >/dev/null; then
  (apt-get update -qq && apt-get install -y -qq sox ffmpeg) || echo "AVERTISSEMENT : apt-get a échoué, on continue (ffmpeg est nécessaire, sox conseillé)."
fi
command -v uv >/dev/null || { curl -LsSf https://astral.sh/uv/install.sh | sh; export PATH="$HOME/.local/bin:$PATH"; }
set -e
[ -x .venv/bin/python ] || uv venv -q -p 3.12 .venv
# av<17 : PyAV 18+ a retiré l'argument metadata_errors utilisé par faster-whisper 1.2.x (toute transcription plante)
# librosa : F0 (pyin) pour les mesures
VIRTUAL_ENV=$PWD/.venv uv pip install -q -U qwen-tts faster-whisper soundfile 'av<17' librosa
echo "paquets installés en $(( $(date +%s) - DEBUT )) s"
REPOS="Qwen/Qwen3-TTS-12Hz-1.7B-Base Qwen/Qwen3-TTS-Tokenizer-12Hz Systran/faster-whisper-small"
[ "${1:-}" = "--conception" ] && REPOS="$REPOS Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign"
.venv/bin/python - $REPOS <<'PY'
import sys
from huggingface_hub import snapshot_download
for repo in sys.argv[1:]:
    print("poids :", repo, "->", snapshot_download(repo), flush=True)
PY
echo "Installation terminée en $(( $(date +%s) - DEBUT )) s. Lancer : .venv/bin/python cel_tts.py repliques.json sortie/"
