"""Planche contact des aperçus : python3 sheet.py <dossier preview> <sortie.jpg> [colonnes]"""
import sys, glob
from PIL import Image, ImageDraw
fs = sorted(glob.glob(sys.argv[1].rstrip('/') + '/t_*.jpg')); cols = int(sys.argv[3]) if len(sys.argv) > 3 else 5
w, h = 360, 640; rows = (len(fs) + cols - 1) // cols
S = Image.new('RGB', (w * cols, h * rows), 'black'); d = ImageDraw.Draw(S)
for i, f in enumerate(fs):
    x, y = (i % cols) * w, (i // cols) * h
    S.paste(Image.open(f).resize((w, h)), (x, y)); d.rectangle([x, y, x + 64, y + 18], fill='black'); d.text((x + 4, y + 3), f.split('t_')[-1][:-4], fill='yellow')
S.save(sys.argv[2], quality=88); print(sys.argv[2], len(fs), 'images')
