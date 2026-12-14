#!/usr/bin/env python3
"""Flash d'ouverture (playbook du 13 déc.) : les 0,5 premières secondes montrent le résultat final, puis l'« avant » reprend.
Usage : python3 flash.py <dossier> [instant_final=56.0] [durée=0.5] [fps=30]
Remplace <dossier>/frames/f_00000.jpg … par l'image de l'instant final (copie de sauvegarde dans frames_orig/)."""
import os, shutil, sys
D = sys.argv[1]; tf = float(sys.argv[2]) if len(sys.argv) > 2 else 56.0
dur = float(sys.argv[3]) if len(sys.argv) > 3 else 0.5; fps = int(sys.argv[4]) if len(sys.argv) > 4 else 30
src = os.path.join(D, "frames", f"f_{int(round(tf * fps)):05d}.jpg"); bk = os.path.join(D, "frames_orig"); os.makedirs(bk, exist_ok=True)
for i in range(int(round(dur * fps))):
    f = os.path.join(D, "frames", f"f_{i:05d}.jpg")
    if not os.path.exists(os.path.join(bk, os.path.basename(f))): shutil.copy(f, bk)
    shutil.copy(src, f)
print(f"flash : {int(round(dur * fps))} images remplacées par {os.path.basename(src)}")
