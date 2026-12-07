"""Voix off « Roger » (voix D) : Qwen3-TTS 0.6B Base cloné depuis voix/roger_ref.wav, contrôlé par faster-whisper.

Usage :
  voix/.venv/bin/python voix/roger_tts.py script.txt sortie.wav sortie_words.json [--essais 4] [--graine 0]

- Le script est découpé en phrases ; chaque phrase est générée seule (CPU, float32), puis transcrite par
  faster-whisper small (fr) et comparée au texte attendu. En cas d'écart, la phrase est régénérée
  (jusqu'à --essais prises) et la meilleure prise est gardée.
- Les phrases sont assemblées avec des silences fixes (PAUSES) ; sortie.wav est en mono 48 kHz.
- sortie_words.json suit le format Scribe d'ElevenLabs attendu par moteur/words_tool.py :
  {"words": [{"text", "type": "word"|"spacing", "start", "end"}, ...]} ; les mots sont ceux du script
  (orthographe exacte, ponctuation rattachée au mot précédent), les temps ceux de faster-whisper.
- Un bilan est aussi écrit dans sortie_rapport.json (à côté de sortie.wav).
"""
import argparse, difflib, json, os, re, sys, tempfile, time, unicodedata, subprocess
from pathlib import Path

ICI = Path(__file__).resolve().parent
REF_WAV, REF_TXT = ICI / "roger_ref.wav", ICI / "roger_ref.txt"
MODELE_TTS = "Qwen/Qwen3-TTS-12Hz-0.6B-Base"
MODELE_STT = "small"
SR_SORTIE = 48000

# Silences insérés APRÈS chaque morceau, selon sa ponctuation finale (secondes)
PAUSES = {".": 0.30, "?": 0.42, "!": 0.40, ":": 0.40, ";": 0.34, "…": 0.38}
PAUSE_DEFAUT = 0.30
MARGE_AVANT, MARGE_APRES = 0.04, 0.06   # silence gardé autour de la parole lors du rognage de chaque prise
FIN = 0.15                              # silence après le dernier mot
SEUIL_DB = -42                          # seuil de rognage (dB sous le crête de la prise)
NB_ESSAIS = 4

# ----------------------------------------------------------------------------- texte

_UNITES = ["zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze",
           "treize", "quatorze", "quinze", "seize", "dix-sept", "dix-huit", "dix-neuf"]
_DIZAINES = {2: "vingt", 3: "trente", 4: "quarante", 5: "cinquante", 6: "soixante"}


def _n99(n):
    if n < 20:
        return _UNITES[n]
    d, u = divmod(n, 10)
    if d in (7, 9):  # soixante-dix, quatre-vingt-dix
        base = "soixante" if d == 7 else "quatre-vingt"
        return base + ("-et-" if (d == 7 and u == 1) else "-") + _UNITES[10 + u]
    base = "quatre-vingt" if d == 8 else _DIZAINES[d]
    if u == 0:
        return "quatre-vingts" if d == 8 else base
    return base + ("-et-un" if (u == 1 and d != 8) else "-" + _UNITES[u])


def nombre_en_lettres(n):
    """Entier 0..999 999 999 -> lettres (orthographe 1990, traits d'union)."""
    if n < 100:
        return _n99(n)
    if n < 1000:
        c, r = divmod(n, 100)
        t = ("cent" if c == 1 else _UNITES[c] + "-cent" + ("s" if r == 0 else ""))
        return t + ("" if r == 0 else "-" + _n99(r))
    if n < 1_000_000:
        m, r = divmod(n, 1000)
        t = "mille" if m == 1 else nombre_en_lettres(m).removesuffix("s") + "-mille"
        return t + ("" if r == 0 else "-" + nombre_en_lettres(r))
    m, r = divmod(n, 1_000_000)
    t = nombre_en_lettres(m) + " million" + ("s" if m > 1 else "")
    return t + ("" if r == 0 else " " + nombre_en_lettres(r))


def _chiffres_en_lettres(t):
    t = re.sub(r"(\d)[  ](\d{3})\b", r"\1\2", t)                      # 1 500 -> 1500
    t = re.sub(r"(\d+),(\d+)", lambda m: f"{m[1]} virgule {m[2]}", t)    # 1,5 -> 1 virgule 5
    t = re.sub(r"\s*%", " pour cent", t)
    t = re.sub(r"\s*°\s*C\b", " degrés", t)
    t = re.sub(r"\s*°", " degrés", t)
    t = re.sub(r"\s*€", " euros", t)
    return re.sub(r"\d+", lambda m: nombre_en_lettres(int(m[0])), t)


def texte_pour_tts(t):
    """Texte réellement lu par le modèle : chiffres et symboles écrits en lettres, apostrophes droites."""
    return _chiffres_en_lettres(t.replace("’", "'"))


def normaliser(t):
    """Suite de mots comparables : minuscules, sans ponctuation, élisions et traits d'union séparés, nombres en lettres."""
    t = unicodedata.normalize("NFC", t).replace("’", "'").replace("‑", "-")
    t = _chiffres_en_lettres(t).lower()
    return re.findall(r"[a-zàâäçéèêëîïôöùûüÿœæ]+", t)


def decouper(script):
    """Phrases (coupure après . ? ! et après … suivi d'une majuscule). Les phrases longues sont aussi coupées
    après « : » ou « ; » quand chaque côté compte au moins 4 mots."""
    script = re.sub(r"\s+", " ", script.replace("’", "'")).strip()
    phrases = [p.strip() for p in re.split(r"(?<=[.?!])\s+|(?<=…)\s+(?=[A-ZÀÂÇÉÈÊÎÔÛ])", script) if p.strip()]
    out = []
    for p in phrases:
        morceaux = [m for m in re.split(r"(?<=[:;])\s+", p)]
        cur = morceaux[0]
        for m in morceaux[1:]:
            if len(normaliser(cur.split(" ; ")[-1])) >= 4 and len(normaliser(m)) >= 4:
                out.append(cur); cur = m
            else:
                cur += " " + m
        out.append(cur)
    return out


def jetons_affiches(phrase):
    """Mots du script tels qu'ils seront affichés : la ponctuation isolée (« ? », « : ») est rattachée au mot
    précédent (« quand ? » avec espace pour ? et !, « l'eau: » sans espace pour : et ;)."""
    out = []
    for tok in phrase.split():
        if out and not re.search(r"[\wÀ-ÿœæ]", tok):
            out[-1] += (" " + tok) if tok[0] in "?!»" else tok
        else:
            out.append(tok)
    return out


# ----------------------------------------------------------------------------- comparaison

def cle_phon(m):
    """Clé phonétique grossière : rend égaux les homophones que Whisper confond (attends/attend, tuyaux/tuyau,
    boues/bouts, au/aux). Ces écarts ne comptent pas : la voix est juste, c'est l'orthographe de Whisper qui diffère."""
    m = re.sub(r"c(?=[eiy])", "s", m.replace("ç", "s"))
    m = unicodedata.normalize("NFD", m)
    m = "".join(c for c in m if unicodedata.category(c) != "Mn")
    for a, b in (("eaux", "o"), ("eau", "o"), ("aux", "o"), ("au", "o"), ("ai", "e"), ("ei", "e"), ("qu", "k"),
                 ("c", "k"), ("ph", "f"), ("y", "i"), ("ll", "l"), ("ss", "s"), ("ff", "f"), ("tt", "t"), ("nn", "n"), ("mm", "m")):
        m = m.replace(a, b)
    m = re.sub(r"(ent|es|s|t|x|d|e|z|p)+$", "", m) if len(m) > 2 else m
    return m or "_"


def ecarts(attendu, entendu):
    a, b = normaliser(attendu), normaliser(entendu)
    faux, oublies, ajoutes = [], [], []
    n = 0
    for op, i1, i2, j1, j2 in difflib.SequenceMatcher(a=a, b=b, autojunk=False).get_opcodes():
        if op == "replace":
            if [cle_phon(x) for x in a[i1:i2]] == [cle_phon(x) for x in b[j1:j2]] and "roger" not in a[i1:i2]:
                continue   # homophone : pas un écart de prononciation
            faux.append(f"{' '.join(a[i1:i2])} → {' '.join(b[j1:j2])}")
            n += max(i2 - i1, j2 - j1)
        elif op == "delete":
            oublies.append(" ".join(a[i1:i2])); n += i2 - i1
        elif op == "insert":
            ajoutes.append(" ".join(b[j1:j2])); n += j2 - j1
    return {"faux": faux, "oublies": oublies, "ajoutes": ajoutes, "nb": n}


def roger_rate(attendu, entendu):
    return normaliser(attendu).count("roger") > normaliser(entendu).count("roger")


# ----------------------------------------------------------------------------- audio

def rogner(w, sr):
    import numpy as np
    fr = max(1, int(0.01 * sr))
    n = len(w) // fr
    if n == 0:
        return w, 0.0
    e = np.sqrt((w[: n * fr].reshape(n, fr) ** 2).mean(1) + 1e-12)
    db = 20 * np.log10(e / e.max())
    v = np.where(db > SEUIL_DB)[0]
    if len(v) == 0:
        return w, 0.0
    a = max(0, v[0] * fr - int(MARGE_AVANT * sr))
    b = min(len(w), (v[-1] + 1) * fr + int(MARGE_APRES * sr))
    return w[a:b], a / sr


def plus_long_silence(w, sr):
    import numpy as np
    fr = int(0.01 * sr); n = len(w) // fr
    e = np.sqrt((w[: n * fr].reshape(n, fr) ** 2).mean(1) + 1e-12)
    sil = 20 * np.log10(e / e.max()) < SEUIL_DB
    best = cur = 0
    for s in sil:
        cur = cur + 1 if s else 0; best = max(best, cur)
    return best / 100


# ----------------------------------------------------------------------------- horodatages

def aligner(jetons, mots_whisper, t0, t1):
    """Temps de chaque jeton du script d'après les mots de Whisper (appariement difflib sur les mots normalisés).
    Les jetons non appariés sont répartis au prorata des lettres dans le trou qui les entoure."""
    sa, ia = [], []
    for k, j in enumerate(jetons):
        for x in normaliser(j):
            sa.append(x); ia.append(k)
    sb, tb = [], []
    for (w, s, e) in mots_whisper:
        for x in normaliser(w):
            sb.append(x); tb.append((s, e))
    deb = [None] * len(jetons); fin = [None] * len(jetons)

    def poser(k, s, e):
        deb[k] = s if deb[k] is None else min(deb[k], s)
        fin[k] = e if fin[k] is None else max(fin[k], e)

    for op, i1, i2, j1, j2 in difflib.SequenceMatcher(a=sa, b=sb, autojunk=False).get_opcodes():
        if op == "equal":
            for d in range(i2 - i1):
                poser(ia[i1 + d], *tb[j1 + d])
        elif op == "replace":
            s, e = tb[j1][0], tb[j2 - 1][1]
            poids = [len(sa[i]) for i in range(i1, i2)]; tot = sum(poids); c = s
            for d, p in zip(range(i1, i2), poids):
                nc = c + (e - s) * p / tot; poser(ia[d], c, nc); c = nc
    # jetons sans temps (oubliés par Whisper, ou sans lettres) : interpolation
    k = 0
    while k < len(jetons):
        if deb[k] is not None:
            k += 1; continue
        m = k
        while m < len(jetons) and deb[m] is None:
            m += 1
        s = fin[k - 1] if k > 0 else t0
        e = deb[m] if m < len(jetons) else t1
        poids = [max(1, len(jetons[i])) for i in range(k, m)]; tot = sum(poids); c = s
        for i, p in zip(range(k, m), poids):
            nc = c + max(0.0, e - s) * p / tot; deb[i], fin[i] = c, nc; c = nc
        k = m
    # monotonie, durées minimales
    out = []; prev = t0
    for j, s, e in zip(jetons, deb, fin):
        s = max(s, prev); e = max(e, s + 0.04); out.append([j, s, e]); prev = e
    return out


# ----------------------------------------------------------------------------- principal

def main():
    ap = argparse.ArgumentParser(description="Voix off Roger (Qwen3-TTS 0.6B Base, clone de la voix D)")
    ap.add_argument("script"); ap.add_argument("sortie_wav"); ap.add_argument("sortie_words")
    ap.add_argument("--essais", type=int, default=NB_ESSAIS, help="nombre maximal de prises par phrase")
    ap.add_argument("--graine", type=int, default=0, help="change toutes les prises (relancer avec une autre graine)")
    args = ap.parse_args()

    import numpy as np, soundfile as sf, torch
    from faster_whisper import WhisperModel
    from qwen_tts import Qwen3TTSModel

    script = Path(args.script).read_text(encoding="utf-8")
    phrases = decouper(script)
    if not phrases:
        sys.exit("script vide")
    t_debut = time.time()
    torch.set_num_threads(os.cpu_count() or 4)
    tts = Qwen3TTSModel.from_pretrained(MODELE_TTS, device_map="cpu", dtype=torch.float32)
    stt = WhisperModel(MODELE_STT, device="cpu", compute_type="int8", cpu_threads=os.cpu_count() or 4)
    prompt = tts.create_voice_clone_prompt(ref_audio=str(REF_WAV), ref_text=REF_TXT.read_text(encoding="utf-8").strip())
    t_charge = time.time() - t_debut
    print(f"modèles chargés en {t_charge:.0f} s ; {len(phrases)} phrases", flush=True)

    tmp = Path(tempfile.mkdtemp(prefix="roger_tts_"))
    retenues = []; regenerees = 0; restants = []; prises = 0
    for i, phrase in enumerate(phrases):
        meilleure = None; vus = []
        for essai in range(args.essais):
            texte = texte_pour_tts(phrase)
            if essai >= 2 and vus and vus[-1]["roger"]:
                # « Roger a » lié en « regez » : on force une petite coupure après le nom
                texte = re.sub(r"\bRoger\b(?![,.?!:;])", "Roger,", texte)
            torch.manual_seed(args.graine * 100003 + i * 101 + essai)
            t0 = time.time()
            wavs, sr = tts.generate_voice_clone(text=texte, language="French", voice_clone_prompt=prompt)
            w, decal = rogner(np.asarray(wavs[0], dtype=np.float32).reshape(-1), sr)
            f = tmp / f"p{i:02d}_{essai}.wav"; sf.write(str(f), w, sr)
            segs, _ = stt.transcribe(str(f), language="fr", word_timestamps=True, beam_size=5,
                                     condition_on_previous_text=False, vad_filter=False)
            mots = [(x.word, x.start, x.end) for s in segs for x in s.words]
            entendu = "".join(m[0] for m in mots).strip()
            ec = ecarts(phrase, entendu)
            duree = len(w) / sr
            lettres = len(re.sub(r"[^a-zàâäçéèêëîïôöùûüÿœæ]", "", texte.lower()))
            attendue = lettres / 15.0                            # Roger lit ~15 lettres/s (≈ 3 mots/s)
            score = ec["nb"] + (3 if roger_rate(phrase, entendu) else 0)
            score += 3 if (duree > 2.2 * attendue + 1.0 or duree < 0.4 * attendue) else 0  # emballement ou phrase tronquée
            score += 2 if plus_long_silence(w, sr) > 0.9 else 0   # trou au milieu de la phrase
            prise = {"essai": essai + 1, "score": score, "ecarts": ec, "roger": roger_rate(phrase, entendu),
                     "entendu": entendu, "duree": round(duree, 2), "gen_s": round(time.time() - t0, 1),
                     "fichier": f, "sr": sr, "mots": mots, "texte_tts": texte}
            vus.append(prise); prises += 1
            print(f"  [{i + 1}/{len(phrases)}] essai {essai + 1} : {duree:4.1f} s, score {score}"
                  + (f", écarts {ec['faux'] + ec['oublies'] + ec['ajoutes']}" if ec["nb"] else "")
                  + (" (Roger)" if prise["roger"] else ""), flush=True)
            if meilleure is None or score < meilleure["score"]:
                meilleure = prise
            if score == 0:
                break
            # même transcription déjà vue (hors « Roger ») : c'est Whisper qui entend mal, inutile d'insister
            if not prise["roger"] and any(normaliser(v["entendu"]) == normaliser(entendu) for v in vus[:-1]):
                break
        if len(vus) > 1:
            regenerees += 1
        if meilleure["score"]:
            restants.append({"phrase": phrase, "entendu": meilleure["entendu"], "ecarts": meilleure["ecarts"]})
        retenues.append(meilleure)

    # assemblage
    sr = retenues[0]["sr"]; morceaux = []; mots_json = []; t = 0.0
    for k, (phrase, p) in enumerate(zip(phrases, retenues)):
        w, _ = sf.read(str(p["fichier"]), dtype="float32")
        d = len(w) / sr
        for j, s, e in aligner(jetons_affiches(phrase), p["mots"], 0.0, d):
            mots_json.append([j, round(t + s, 3), round(t + min(e, d), 3)])
        morceaux.append(w); t += d
        if k < len(phrases) - 1:
            pause = PAUSES.get(phrase.rstrip(" »")[-1:], PAUSE_DEFAUT)
            morceaux.append(np.zeros(int(round(pause * sr)), dtype=np.float32)); t += pause
    morceaux.append(np.zeros(int(FIN * sr), dtype=np.float32))
    y = np.concatenate(morceaux)
    pic = float(np.abs(y).max())
    if pic > 0.98:
        y *= 0.98 / pic
    brut = tmp / "assemble.wav"; sf.write(str(brut), y, sr)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(brut), "-af", "aresample=resampler=soxr",
                    "-ar", str(SR_SORTIE), "-ac", "1", "-c:a", "pcm_s16le", args.sortie_wav], check=True)
    duree_voix = len(y) / sr

    words = []
    for n, (j, s, e) in enumerate(mots_json):
        if n:
            words.append({"text": " ", "type": "spacing", "start": mots_json[n - 1][2], "end": s, "speaker_id": "speaker_0"})
        words.append({"text": j, "type": "word", "start": s, "end": e, "speaker_id": "speaker_0"})
    Path(args.sortie_words).write_text(json.dumps(
        {"language_code": "fr", "language_probability": 1.0, "text": " ".join(phrases), "words": words},
        ensure_ascii=False, indent=1), encoding="utf-8")

    t_total = time.time() - t_debut
    rapport = {"duree_voix_s": round(duree_voix, 2), "dernier_mot_s": mots_json[-1][2], "nb_phrases": len(phrases),
               "phrases_regenerees": regenerees, "prises_totales": prises,
               "temps_total_s": round(t_total, 1), "chargement_s": round(t_charge, 1),
               "ecarts_restants": restants,
               "phrases": [{"phrase": ph, "essais": p["essai"], "score": p["score"], "duree": p["duree"],
                            "entendu": p["entendu"], "texte_tts": p["texte_tts"]} for ph, p in zip(phrases, retenues)]}
    Path(args.sortie_wav).with_name(Path(args.sortie_wav).stem + "_rapport.json").write_text(
        json.dumps(rapport, ensure_ascii=False, indent=1), encoding="utf-8")
    for f in tmp.iterdir():
        f.unlink()
    tmp.rmdir()

    print("\n=== Bilan roger_tts ===")
    print(f"durée de la voix     : {duree_voix:.1f} s (dernier mot à {mots_json[-1][2]:.1f} s)")
    print(f"temps de génération  : {t_total:.0f} s (dont chargement {t_charge:.0f} s)")
    print(f"phrases régénérées   : {regenerees} sur {len(phrases)} ({prises} prises au total)")
    if restants:
        print(f"écarts restants      : {len(restants)} phrase(s)")
        for r in restants:
            e = r["ecarts"]; print(f"  - « {r['phrase']} » : {e['faux'] + e['oublies'] + e['ajoutes']}")
    else:
        print("écarts restants      : aucun")
    if not 58 <= duree_voix <= 63:
        print(f"ATTENTION : durée hors cible 58-63 s ({duree_voix:.1f} s) : ajuster le script et relancer.")


if __name__ == "__main__":
    main()
