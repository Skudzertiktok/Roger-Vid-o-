"""Normalisation sonore en deux passes (loudnorm I=-14 TP=-1.5 LRA=11), vidéo copiée telle quelle.
Usage : python3 loudfix.py entree.mp4 sortie.mp4"""
import sys, json, subprocess, re

src, dst = sys.argv[1], sys.argv[2]
F = 'loudnorm=I=-14:TP=-1.5:LRA=11'
err = subprocess.run(['ffmpeg', '-hide_banner', '-i', src, '-af', F + ':print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
m = json.loads(re.findall(r'\{[^{}]*"input_i"[^{}]*\}', err)[-1])
f2 = (F + f":measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
      f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-map', '0:v', '-map', '0:a', '-c:v', 'copy', '-af', f2, '-ar', '48000', '-ac', '2',
                '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', dst], check=True)
out = subprocess.run(['ffmpeg', '-hide_banner', '-i', dst, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
print(re.findall(r'I:\s+(-?[\d.]+) LUFS', out)[-1], 'LUFS')
