#!/usr/bin/env bash
# Prérequis réseau : huggingface.co (+ cdn-lfs*.huggingface.co / *.hf.co) accessibles. Prérequis système : ffmpeg, sox.
set -euo pipefail
TIME=""; [ -x /usr/bin/time ] && TIME="/usr/bin/time -v"
cd "$(dirname "$0")"
uv venv -p 3.12 .vq && VIRTUAL_ENV=$PWD/.vq uv pip install -U qwen-tts faster-whisper soundfile 'av<17'
uv venv -p 3.11 .vc && VIRTUAL_ENV=$PWD/.vc uv pip install chatterbox-tts faster-whisper soundfile 'setuptools<81' 'av<17'
.vq/bin/python decoupe_ref_moi.py "${1:?chemin du MP3 radiateur}"
$TIME .vq/bin/python variante_A_qwen_moi.py
$TIME .vc/bin/python variante_B_chatterbox_moi.py
$TIME .vq/bin/python variante_C_qwen_design.py
$TIME .vq/bin/python variante_D_qwen_roger_clone.py
.vc/bin/python similarite_locuteur.py
rm -f ../_*.wav
