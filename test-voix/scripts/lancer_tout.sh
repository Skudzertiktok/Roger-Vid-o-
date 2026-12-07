#!/usr/bin/env bash
# Prérequis réseau : huggingface.co (+ cdn-lfs*.huggingface.co / *.hf.co) accessibles. Prérequis système : ffmpeg, sox.
set -euo pipefail
cd "$(dirname "$0")"
uv venv -p 3.12 .vq && VIRTUAL_ENV=$PWD/.vq uv pip install -U qwen-tts faster-whisper soundfile
uv venv -p 3.11 .vc && VIRTUAL_ENV=$PWD/.vc uv pip install chatterbox-tts faster-whisper soundfile
.vq/bin/python decoupe_ref_moi.py "${1:?chemin du MP3 radiateur}"
/usr/bin/time -v .vq/bin/python variante_A_qwen_moi.py
/usr/bin/time -v .vc/bin/python variante_B_chatterbox_moi.py
/usr/bin/time -v .vq/bin/python variante_C_qwen_design.py
/usr/bin/time -v .vq/bin/python variante_D_qwen_roger_clone.py
rm -f ../_*.wav
