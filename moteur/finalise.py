"""Finition d'une vidéo d'épisode : son compressé (acompressor + alimiter) puis normalisation en deux passes (loudfix.py).
Usage : python3 finalise.py entree.mp4 sortie.mp4"""
import sys, os, subprocess, tempfile
src, dst = sys.argv[1], sys.argv[2]
tmp = os.path.join(tempfile.mkdtemp(prefix='fin_'), 'c.mp4')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-map', '0:v', '-map', '0:a', '-c:v', 'copy',
                '-af', 'acompressor=threshold=-20dB:ratio=3:attack=5:release=120:makeup=4,alimiter=limit=0.9',
                '-ar', '48000', '-ac', '2', '-c:a', 'aac', '-b:a', '256k', tmp], check=True)
subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'loudfix.py'), tmp, dst], check=True)
print(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration,size:stream=codec_name,width,height',
                               '-of', 'compact=p=0', dst]).decode())
