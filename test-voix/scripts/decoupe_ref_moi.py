"""Étape 1 : découpe la référence « Moi » jusqu'à la fin de « eau chaude. » grâce aux horodatages par mot de faster-whisper.
Usage : python decoupe_ref_moi.py chemin/vers/content.mp3"""
import json, subprocess, sys
from commun import ICI, transcrire

src = sys.argv[1]
texte, mots = transcrire(src)
(ICI / "horodatages_ref_moi.json").write_text(json.dumps(mots, ensure_ascii=False, indent=1))
fin = None
for i in range(1, len(mots)):
    if mots[i - 1][0].lower().strip(",.'’").endswith("eau") and mots[i][0].lower().startswith("chaude"):
        fin = mots[i][2]
        suivant = mots[i + 1][1] if i + 1 < len(mots) else fin + 0.3
        break
if fin is None:
    sys.exit("« eau chaude » introuvable dans la transcription : " + texte)
coupe = round((fin + suivant) / 2, 2)  # milieu de la pause qui suit
print(f"fin de « eau chaude » : {fin} s, mot suivant : {suivant} s, coupe à {coupe} s")
subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", src, "-t", str(coupe),
                "-af", f"afade=t=out:st={coupe - 0.1}:d=0.1", "-ac", "1", "-ar", "24000",
                "-c:a", "pcm_s16le", str(ICI / "ref_moi.wav")], check=True)
