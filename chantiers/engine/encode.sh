#!/usr/bin/env bash
# Usage : ./encode.sh <dossier> <sortie.mp4>
# Images <dossier>/frames/f_%05d.jpg + sous-titres <dossier>/capt/c_%05d.png (bande posée en y = 1250)
# + son <dossier>/mix.wav, master : compresseur doux, limiteur, loudnorm -14 LUFS.
set -euo pipefail
D="$1"; OUT="$2"
ffmpeg -v error -y -framerate 30 -i "$D/frames/f_%05d.jpg" -framerate 30 -i "$D/capt/c_%05d.png" -i "$D/mix.wav" \
  -filter_complex "[0:v][1:v]overlay=0:1250,format=yuv420p[v];[2:a]acompressor=threshold=-20dB:ratio=2.5:attack=8:release=150:makeup=1,alimiter=limit=0.85,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[a]" \
  -map "[v]" -map "[a]" -c:v libx264 -crf ${CRF:-18} -preset medium ${MAXRATE:+-maxrate $MAXRATE -bufsize 6M} -pix_fmt yuv420p -r 30 \
  -c:a aac -b:a 192k -ar 48000 -movflags +faststart -t 62.5 "$OUT"
ffprobe -v error -show_entries format=duration,size:stream=codec_name,width,height,r_frame_rate -of compact "$OUT"
