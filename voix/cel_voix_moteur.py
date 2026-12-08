#!/usr/bin/env python3
"""Pont entre le moteur « Claude et Léo » (voix locale) et cel_tts.py. Python standard seulement.

Le moteur (scripts/tts.mjs avec CEL_VOIX=locale) lance une fois par épisode :
    <CEL_VOIX_CMD> <entree.json> <dossier de sortie>
  entree.json : [{"id": "k01", "perso": "leo", "texte": "texte lu", "sous_titre": "texte affiché", "emotion": "surprised"}]
  (émotion ignorée : Qwen ne la comprend pas ; sans « sous_titre », le texte lu sert aussi de sous-titre)
  attendu pour chaque id : <id>.wav et <id>.json = [{"mot", "debut", "fin"}] (secondes depuis le début du wav).

Exemple (les références font partie de la commande, donc de la clé du cache du moteur : changer de voix
ne réutilise pas les anciennes répliques) :
  CEL_VOIX=locale CEL_VOIX_CMD="python3 /x/voix/cel_voix_moteur.py --voix leo=/x/voix/references/leo.wav,claude=/x/voix/references/claude.wav" \
    npm run video -- ep24
Sans --voix : references/<perso>.wav (+ .txt) à côté de ce fichier.
Python de cel_tts.py : .venv/bin/python à côté de ce fichier (créé par installer.sh), ou CEL_TTS_PYTHON.
Les répliques que Whisper entend encore mal après toutes les prises sont listées à la fin (rapport.json dans la sortie).
"""
import argparse, json, os, subprocess, sys
from pathlib import Path

ICI = Path(__file__).resolve().parent


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--voix", default="", help="perso=ref.wav,... (défaut : references/<perso>.wav)")
    ap.add_argument("--essais", type=int, default=0, help="prises maximales par réplique (défaut : celui de cel_tts.py)")
    ap.add_argument("entree"); ap.add_argument("sortie")
    a = ap.parse_args()

    entree, sortie = Path(a.entree), Path(a.sortie)
    sortie.mkdir(parents=True, exist_ok=True)
    items = json.loads(entree.read_text(encoding="utf-8"))
    if not items:
        return
    voix = a.voix or ",".join(f"{p}={ICI / 'references' / (p + '.wav')}" for p in sorted({it["perso"] for it in items}))
    demande = sortie / "_repliques.json"
    # cel_tts.py : « texte » = sous-titre (les temps des mots sont donnés pour ces mots-là), « tts » = texte lu.
    # Whisper est comparé aux deux : une prononciation écrite à l'oreille (« Ouorde Presse ») n'est plus une erreur.
    demande.write_text(json.dumps({"repliques": [{"id": it["id"], "personnage": it["perso"],
                                                  "texte": it.get("sous_titre") or it["texte"], "tts": it["texte"]}
                                                 for it in items]}, ensure_ascii=False, indent=1), encoding="utf-8")
    py = os.environ.get("CEL_TTS_PYTHON") or str(ICI / ".venv" / "bin" / "python")
    cmd = [py, str(ICI / "cel_tts.py"), str(demande), str(sortie), "--voix", voix]
    if a.essais:
        cmd += ["--essais", str(a.essais)]
    r = subprocess.run(cmd)
    if r.returncode != 0:
        sys.exit(f"cel_tts.py a échoué (code {r.returncode})")

    faites = {l["id"]: l for l in json.loads((sortie / "voix.json").read_text(encoding="utf-8"))["repliques"]}
    manquantes = [it["id"] for it in items if it["id"] not in faites or not (sortie / f"{it['id']}.wav").exists()]
    if manquantes:
        sys.exit("répliques manquantes : " + ", ".join(manquantes))
    douteuses = []
    for it in items:
        l = faites[it["id"]]
        mots = [{"mot": m["text"], "debut": m["start"], "fin": m["end"]} for m in l["mots"]]
        (sortie / f"{it['id']}.json").write_text(json.dumps(mots, ensure_ascii=False), encoding="utf-8")
        if l.get("score"):
            douteuses.append(f"  {it['id']} ({it['perso']}) : « {l['texte']} » entendu « {l['entendu']} »")
    if douteuses:
        print("Répliques à vérifier (Whisper n'entend pas exactement le texte) :\n" + "\n".join(douteuses), flush=True)


if __name__ == "__main__":
    main()
