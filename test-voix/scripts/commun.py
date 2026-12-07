"""Outils partagés : texte de test, mesure (temps, RTF, RAM), normalisation, contrôle par faster-whisper."""
import json, re, resource, subprocess, time, unicodedata, difflib
from pathlib import Path

ICI = Path(__file__).resolve().parent.parent  # dossier test-voix/

TEXTE_TEST = ("Tu sens un courant d'air glacé sous ta porte d'entrée ? Pas de panique, ça se règle en un après-midi. "
              "La solution tient en trois gestes. Un : repère la fuite avec une bougie allumée. "
              "Deux : colle un joint en mousse tout autour du cadre. Trois : ajoute un bas de porte à brosse. "
              "Et voilà, Roger a enfin les pieds au chaud. Et toi, ta porte, elle laisse passer le froid ?")
PHRASES = [p.strip() for p in re.split(r"(?<=[.?!])\s+", TEXTE_TEST) if p.strip()]

REF_MOI_TEXTE = ("Ton radiateur est brûlant en bas… mais froid en haut ? Ce n'est pas une panne. C'est une bulle d'air. "
                 "L'air est plus léger que l'eau : il monte et se coince en haut du radiateur, pile à la place de l'eau chaude.")


def ram_max_mo():
    return resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / 1024  # Linux : Ko -> Mo


def assembler(morceaux, sr, silence_s=0.35):
    import numpy as np
    pause = np.zeros(int(sr * silence_s), dtype=np.float32)
    out = []
    for i, m in enumerate(morceaux):
        out.append(np.asarray(m, dtype=np.float32).reshape(-1))
        if i < len(morceaux) - 1:
            out.append(pause)
    return np.concatenate(out)


def normaliser_mp3(wav_in, mp3_out):
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(wav_in),
                    "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-ac", "1", "-ar", "44100",
                    "-c:a", "libmp3lame", "-b:a", "128k", str(mp3_out)], check=True)


def _mots(t):
    t = unicodedata.normalize("NFC", t.lower()).replace("’", "'").replace(" '", "'")
    return re.findall(r"[\wàâäçéèêëîïôöùûüÿœæ'-]+", t)


def comparer(reference, hypothese):
    a, b = _mots(reference), _mots(hypothese)
    faux, oublies, ajoutes = [], [], []
    for op, i1, i2, j1, j2 in difflib.SequenceMatcher(a=a, b=b, autojunk=False).get_opcodes():
        if op == "replace":
            faux.append(f"{' '.join(a[i1:i2])} → {' '.join(b[j1:j2])}")
        elif op == "delete":
            oublies.append(" ".join(a[i1:i2]))
        elif op == "insert":
            ajoutes.append(" ".join(b[j1:j2]))
    return {"faux": faux, "oublies": oublies, "ajoutes": ajoutes}


def transcrire(chemin, modele="small"):
    from faster_whisper import WhisperModel
    m = WhisperModel(modele, device="cpu", compute_type="int8")
    segs, _ = m.transcribe(str(chemin), language="fr", word_timestamps=True, beam_size=5)
    brut = [w for s in segs for w in s.words]
    mots = [(w.word.strip(), round(w.start, 2), round(w.end, 2), round(w.probability, 2)) for w in brut]
    # les mots de faster-whisper portent leur propre espace initial (« l » + « 'eau ») : on les recolle tels quels
    return "".join(w.word for w in brut).strip(), mots


def bilan(nom, wav, sr, t_gen, mp3_out):
    import soundfile as sf
    sf.write(str(ICI / f"_{nom}.wav"), wav, sr)
    normaliser_mp3(ICI / f"_{nom}.wav", mp3_out)
    duree = len(wav) / sr
    res = {"variante": nom, "duree_s": round(duree, 2), "generation_s": round(t_gen, 1),
           "rtf": round(t_gen / duree, 2), "ram_max_mo": round(ram_max_mo())}
    texte, mots = transcrire(mp3_out)
    (ICI / f"horodatages_{nom}.json").write_text(json.dumps(mots, ensure_ascii=False, indent=1))
    res["transcription"] = texte
    res["ecarts"] = comparer(TEXTE_TEST, texte)
    (ICI / f"mesures_{nom}.json").write_text(json.dumps(res, ensure_ascii=False, indent=2))
    print(json.dumps(res, ensure_ascii=False, indent=2))
    return res
