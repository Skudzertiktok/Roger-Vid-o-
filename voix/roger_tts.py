"""Voix off « Roger » (voix E) : Qwen3-TTS 1.7B Base cloné depuis voix/roger_ref.wav, contrôlé par faster-whisper.

Usage :
  voix/.venv/bin/python voix/roger_tts.py script.txt sortie.wav sortie_words.json [--essais 4] [--graine 0]

- Le script est découpé en phrases, regroupées en paragraphes (BLOC_MOTS mots au plus, ≈ 20 s) : chaque bloc est
  dit d'un seul souffle, ce qui garde l'intonation naturelle d'une phrase à l'autre (plus de « liste » mécanique).
  Réglage « plus fluide » choisi par le propriétaire le 18 déc. 2026 (avant : 36 mots, blocs de 2 ou 3 phrases).
  Les blocs sont générés par lots (plus rapide sur le processeur), puis transcrits par faster-whisper small (fr) et
  comparés au texte attendu. En cas d'écart, le bloc est régénéré (jusqu'à --essais prises) ; la meilleure prise est gardée.
- Les silences trop longs à l'intérieur d'un bloc sont raccourcis (0,26 à 0,36 s) ; entre deux blocs, la pause dépend
  de la ponctuation, avec une petite variation pour éviter un rythme de métronome. sortie.wav est en mono 48 kHz.
- sortie_words.json suit le format Scribe d'ElevenLabs attendu par moteur/words_tool.py :
  {"words": [{"text", "type": "word"|"spacing", "start", "end"}, ...]} ; les mots sont ceux du script
  (orthographe exacte, ponctuation rattachée au mot précédent), les temps ceux de faster-whisper.
- Un bilan est aussi écrit dans sortie_rapport.json (à côté de sortie.wav).
"""
import argparse, difflib, json, os, random, re, sys, tempfile, time, unicodedata, subprocess
from pathlib import Path

ICI = Path(__file__).resolve().parent
REF_WAV, REF_TXT = ICI / "roger_ref.wav", ICI / "roger_ref.txt"
MODELE_TTS = "Qwen/Qwen3-TTS-12Hz-1.7B-Base"
MODELE_STT = "small"
SR_SORTIE = 48000

BLOC_MOTS = 70                          # mots au plus par bloc (un paragraphe, ≈ 20 s ; 36 avant le 18 déc.)
LOT = 4                                 # blocs générés ensemble (lot) : plus rapide sur le processeur
# Pause entre deux blocs selon la ponctuation finale (secondes, tirée au hasard dans l'intervalle)
PAUSES = {".": (0.30, 0.40), "?": (0.40, 0.52), "!": (0.34, 0.44), ":": (0.30, 0.38), ";": (0.28, 0.36), "…": (0.38, 0.48)}
PAUSE_DEFAUT = (0.30, 0.38)
PAUSE_INTERNE_MAX = 0.45                # un silence plus long à l'intérieur d'un bloc…
PAUSE_INTERNE = (0.26, 0.36)            # … est ramené dans cet intervalle
MARGE_AVANT, MARGE_APRES = 0.04, 0.06   # silence gardé autour de la parole lors du rognage de chaque prise
FIN = 0.15                              # silence après le dernier mot
SEUIL_DB = -42                          # seuil de rognage (dB sous le crête de la prise)
SEUIL_PAUSE_DB = -40                    # seuil des silences internes
NB_ESSAIS = 4
# Hauteur d'un bloc (F0 médiane) par rapport à la référence, en demi-tons : en dehors, le bloc est refait.
# La voix clonée parle d'ordinaire 2 à 3 dt sous la référence ; un bloc à -5,5 dt retombe dans la voix trop grave
# que le propriétaire a refusée (voix D), un bloc à +5 dt sonne comme un autre personnage.
# Les blocs longs ont tendance à retomber dans le grave : depuis le 18 déc., tout bloc à plus de 3 dt sous la référence est refait.
HAUTEUR_MIN_DT, HAUTEUR_MAX_DT = -3.0, 5.0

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
                 ("c", "k"), ("ph", "f"), ("y", "i"), ("ll", "l"), ("ss", "s"), ("ff", "f"), ("tt", "t"), ("nn", "n"), ("mm", "m"),
                 ("pp", "p"), ("rr", "r"), ("kk", "k"), ("bb", "b"), ("dd", "d"), ("gg", "g")):
        m = m.replace(a, b)
    if len(m) > 3:
        m = re.sub(r"(er|ez)$", "e", m)          # trouver / trouvez / trouvé : même son
    m = re.sub(r"(ent|es|s|t|x|d|e|z|p)+$", "", m) if len(m) > 2 else m
    return m or "_"


ELISIONS = {"je": "j", "le": "l", "la": "l", "de": "d", "ne": "n", "me": "m", "te": "t", "se": "s", "que": "qu", "ce": "c"}


def tolerer(a, b):
    """Retire de la transcription les mots que Whisper ajoute par correction grammaticale alors que la voix lit
    bien le script familier : « il » devant « y a » et le « ne » de négation (« ça bouge pas »)."""
    b = list(b)
    for mot, cond in (("il", lambda k: b[k + 1:k + 3] == ["y", "a"]), ("ne", lambda k: True), ("n", lambda k: True)):
        exces = b.count(mot) - a.count(mot)
        k = len(b) - 1
        while exces > 0 and k >= 0:
            if b[k] == mot and cond(k):
                del b[k]; exces -= 1
            k -= 1
    return b


def ecarts(attendu, entendu):
    a, b = normaliser(attendu), normaliser(entendu)
    b = tolerer(a, b)
    faux, oublies, ajoutes = [], [], []
    n = 0
    for op, i1, i2, j1, j2 in difflib.SequenceMatcher(a=a, b=b, autojunk=False).get_opcodes():
        if op == "replace":
            ka = [cle_phon(ELISIONS.get(x, x)) for x in a[i1:i2]]; kb = [cle_phon(ELISIONS.get(x, x)) for x in b[j1:j2]]
            if (ka == kb or "".join(ka) == "".join(kb)) and "roger" not in a[i1:i2]:
                continue   # homophone, ou mêmes sons découpés autrement (« l'évier » / « lévier ») : pas un écart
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


# ----------------------------------------------------------------------------- blocs et pauses

def duree_attendue(texte):
    """Durée attendue d'un texte : Roger lit environ 15 lettres par seconde (≈ 3,3 mots/s)."""
    return len(re.sub(r"[^a-zàâäçéèêëîïôöùûüÿœæ]", "", texte.lower())) / 15.0


def f0_mediane(w, sr):
    """F0 médiane (Hz) des parties voisées, par pyin ; None si rien n'est voisé."""
    import numpy as np, librosa
    w = np.asarray(w, dtype=np.float32)
    y = librosa.resample(w.mean(1) if w.ndim > 1 else w, orig_sr=sr, target_sr=16000)
    f0, voise, _ = librosa.pyin(y, fmin=65, fmax=400, sr=16000, frame_length=1024, hop_length=160)
    f0 = f0[voise & ~np.isnan(f0)]
    return float(np.median(f0)) if len(f0) >= 20 else None


def bf16_materiel():
    """Vrai si le processeur calcule en bf16 (AVX512-BF16 ou AMX) : sinon fp32 est plus sûr et plus rapide."""
    try:
        drapeaux = Path("/proc/cpuinfo").read_text()
    except OSError:
        return False
    return "avx512_bf16" in drapeaux or "amx_bf16" in drapeaux


def grouper(phrases, max_mots=BLOC_MOTS):
    """Blocs de phrases consécutives d'au plus max_mots mots (une phrase plus longue reste seule).
    max_mots <= 0 : une phrase par bloc (ancien fonctionnement, rythme plus haché)."""
    if max_mots <= 0:
        return [[p] for p in phrases]
    blocs, cur, n = [], [], 0
    for p in phrases:
        k = len(normaliser(p))
        if cur and n + k > max_mots:
            blocs.append(cur); cur, n = [], 0
        cur.append(p); n += k
    if cur:
        blocs.append(cur)
    return blocs


def faconner_pauses(w, sr, rng):
    """Raccourcit les silences internes de plus de PAUSE_INTERNE_MAX s : on garde le début et la fin du silence
    (durée totale tirée dans PAUSE_INTERNE), avec un fondu de 10 ms au raccord. Renvoie (audio, nb de silences raccourcis)."""
    import numpy as np
    fr = max(1, int(0.01 * sr)); n = len(w) // fr
    if n < 3:
        return w, 0
    e = np.sqrt((w[: n * fr].reshape(n, fr) ** 2).mean(1) + 1e-12)
    sil = 20 * np.log10(e / e.max()) < SEUIL_PAUSE_DB
    runs, i = [], 0
    while i < n:
        if sil[i]:
            j = i
            while j < n and sil[j]:
                j += 1
            if i > 0 and j < n and (j - i) / 100 > PAUSE_INTERNE_MAX:
                runs.append((i, j))
            i = j
        else:
            i += 1
    if not runs:
        return w, 0
    xf = int(0.01 * sr)
    bornes, dernier = [], 0
    for a, b in runs:
        garde = rng.uniform(*PAUSE_INTERNE)
        bornes.append((dernier, a * fr + int(garde / 2 * sr))); dernier = b * fr - int(garde / 2 * sr)
    bornes.append((dernier, len(w)))
    out = w[bornes[0][0]: bornes[0][1]].copy()
    for s, t in bornes[1:]:
        seg = w[s:t]
        k = min(xf, len(out), len(seg))
        if k:
            r = np.linspace(0.0, 1.0, k, dtype=np.float32)
            out[-k:] = out[-k:] * (1 - r) + seg[:k] * r
        out = np.concatenate([out, seg[k:]])
    return out, len(runs)


# ----------------------------------------------------------------------------- principal

def main():
    ap = argparse.ArgumentParser(description="Voix off Roger (Qwen3-TTS Base, clone de voix/roger_ref.wav)")
    ap.add_argument("script"); ap.add_argument("sortie_wav"); ap.add_argument("sortie_words")
    ap.add_argument("--essais", type=int, default=NB_ESSAIS, help="nombre maximal de prises par bloc")
    ap.add_argument("--graine", type=int, default=0, help="change toutes les prises (relancer avec une autre graine)")
    ap.add_argument("--modele", default=MODELE_TTS, help="modèle Qwen3-TTS Base (défaut : 1.7B)")
    ap.add_argument("--ref", default=str(REF_WAV), help="référence wav ; son texte exact dans le .txt de même nom")
    ap.add_argument("--bloc-mots", type=int, default=BLOC_MOTS, help="mots au plus par bloc (0 : une phrase par bloc)")
    ap.add_argument("--lot", type=int, default=LOT, help="blocs générés ensemble")
    ap.add_argument("--flux", action="store_true", help="texte donné au fil de la parole (ancien réglage : intonation moins bonne)")
    ap.add_argument("--precision", choices=["auto", "bf16", "fp32"], default="auto",
                    help="auto (défaut) : bf16 si le processeur le gère (≈ 5 Gio de mémoire), sinon fp32 par lots de 2")
    args = ap.parse_args()

    import numpy as np, soundfile as sf, torch
    from faster_whisper import WhisperModel
    from qwen_tts import Qwen3TTSModel

    script = Path(args.script).read_text(encoding="utf-8")
    phrases = decouper(script)
    if not phrases:
        sys.exit("script vide")
    blocs = grouper(phrases, args.bloc_mots)
    textes = [" ".join(b) for b in blocs]
    rng = random.Random(args.graine * 7919 + 17)
    ref_wav = Path(args.ref); ref_txt = ref_wav.with_suffix(".txt")
    t_debut = time.time()
    torch.set_num_threads(os.cpu_count() or 4)
    if args.precision == "auto":
        args.precision = "bf16" if bf16_materiel() else "fp32"
        if args.precision == "fp32" and args.lot == LOT:
            args.lot = 2                                   # fp32 : deux fois plus de mémoire, lots plus petits
    tts = Qwen3TTSModel.from_pretrained(args.modele, device_map="cpu",
                                      dtype=torch.bfloat16 if args.precision == "bf16" else torch.float32)
    stt = WhisperModel(MODELE_STT, device="cpu", compute_type="int8", cpu_threads=os.cpu_count() or 4)
    prompt = tts.create_voice_clone_prompt(ref_audio=str(ref_wav), ref_text=ref_txt.read_text(encoding="utf-8").strip())
    f0_ref = f0_mediane(*sf.read(str(ref_wav), dtype="float32"))
    t_charge = time.time() - t_debut
    print(f"modèles chargés en {t_charge:.0f} s ({args.precision}) ; {len(phrases)} phrases en {len(blocs)} blocs ; "
          f"hauteur de la référence {f0_ref or 0:.0f} Hz", flush=True)
    attendues = [duree_attendue(texte_pour_tts(tx)) for tx in textes]

    tmp = Path(tempfile.mkdtemp(prefix="roger_tts_"))
    vus = [[] for _ in blocs]; meilleures = [None] * len(blocs); finis = [False] * len(blocs)
    prises = 0; t_gen = 0.0
    for essai in range(args.essais):
        todo = [i for i in range(len(blocs)) if not finis[i]]
        if not todo:
            break
        for k0 in range(0, len(todo), max(1, args.lot)):
            lot = todo[k0: k0 + max(1, args.lot)]
            lus = []
            for i in lot:
                texte = texte_pour_tts(textes[i])
                if essai >= 2 and vus[i] and vus[i][-1]["roger"]:
                    # « Roger a » lié en « regez » : on force une petite coupure après le nom
                    texte = re.sub(r"\bRoger\b(?![,.?!:;])", "Roger,", texte)
                lus.append(texte)
            torch.manual_seed(args.graine * 100003 + essai * 1009 + lot[0])
            max_tok = max(int(12.5 * (2.2 * attendues[i] + 4)) for i in lot)   # coupe les emballements
            t0 = time.time()
            wavs, sr = tts.generate_voice_clone(text=lus, language="French", voice_clone_prompt=prompt,
                                                max_new_tokens=max_tok, non_streaming_mode=not args.flux)
            dt = time.time() - t0; t_gen += dt
            for i, texte, wv in zip(lot, lus, wavs):
                w, _ = rogner(np.asarray(wv, dtype=np.float32).reshape(-1), sr)
                trou = plus_long_silence(w, sr)
                w, raccourcis = faconner_pauses(w, sr, rng)
                f = tmp / f"b{i:02d}_{essai}.wav"; sf.write(str(f), w, sr)
                segs, _ = stt.transcribe(str(f), language="fr", word_timestamps=True, beam_size=5,
                                         condition_on_previous_text=False, vad_filter=False)
                mots = [(x.word, x.start, x.end) for s in segs for x in s.words]
                entendu = "".join(m[0] for m in mots).strip()
                ec = ecarts(textes[i], entendu)
                duree = len(w) / sr
                attendue = duree_attendue(texte)
                rate = roger_rate(textes[i], entendu)
                score = ec["nb"] + (3 if rate else 0)
                score += 3 if (duree > 2.2 * attendue + 1.0 or duree < 0.4 * attendue) else 0  # emballement ou bloc tronqué
                score += 2 if trou > 1.2 else 0                       # trou anormal au milieu du bloc
                f0 = f0_mediane(w, sr)
                hauteur = round(12 * np.log2(f0 / f0_ref), 1) if (f0 and f0_ref) else 0.0
                hors = not HAUTEUR_MIN_DT <= hauteur <= HAUTEUR_MAX_DT
                score += 2 if hors else 0                             # bloc trop grave ou trop aigu
                prise = {"essai": essai + 1, "score": score, "ecarts": ec, "roger": rate, "entendu": entendu,
                         "duree": round(duree, 2), "fichier": f, "sr": sr, "mots": mots, "texte_tts": texte,
                         "silences_raccourcis": raccourcis, "f0_hz": round(f0, 1) if f0 else None,
                         "hauteur_dt": hauteur}
                vus[i].append(prise); prises += 1
                print(f"  [bloc {i + 1}/{len(blocs)}] essai {essai + 1} : {duree:4.1f} s, score {score}"
                      + (f", écarts {ec['faux'] + ec['oublies'] + ec['ajoutes']}" if ec["nb"] else "")
                      + (" (Roger)" if rate else "")
                      + (f" (hauteur {hauteur:+.1f} dt)" if hors else ""), flush=True)
                if meilleures[i] is None or score < meilleures[i]["score"]:
                    meilleures[i] = prise
                if score == 0:
                    finis[i] = True
                elif not rate and not hors and any(normaliser(v["entendu"]) == normaliser(entendu) for v in vus[i][:-1]):
                    finis[i] = True   # même transcription déjà vue : c'est Whisper qui entend mal, inutile d'insister
            print(f"    lot de {len(lot)} bloc(s) généré en {dt:.0f} s", flush=True)

    # assemblage
    sr = meilleures[0]["sr"]; morceaux = []; mots_json = []; t = 0.0
    for k, (bloc, p) in enumerate(zip(blocs, meilleures)):
        w, _ = sf.read(str(p["fichier"]), dtype="float32")
        d = len(w) / sr
        jetons = [j for ph in bloc for j in jetons_affiches(ph)]
        for j, s, e in aligner(jetons, p["mots"], 0.0, d):
            mots_json.append([j, round(t + s, 3), round(t + min(e, d), 3)])
        morceaux.append(w); t += d
        if k < len(blocs) - 1:
            pause = rng.uniform(*PAUSES.get(bloc[-1].rstrip(" »")[-1:], PAUSE_DEFAUT))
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

    restants = [{"bloc": tx, "entendu": p["entendu"], "ecarts": p["ecarts"]} for tx, p in zip(textes, meilleures) if p["score"]]
    regeneres = sum(1 for v in vus if len(v) > 1)
    t_total = time.time() - t_debut
    rapport = {"modele": args.modele, "precision": args.precision, "reference": ref_wav.name,
               "f0_reference_hz": round(f0_ref, 1) if f0_ref else None, "duree_voix_s": round(duree_voix, 2),
               "dernier_mot_s": mots_json[-1][2], "nb_phrases": len(phrases), "nb_blocs": len(blocs),
               "blocs_regeneres": regeneres, "prises_totales": prises, "temps_total_s": round(t_total, 1),
               "chargement_s": round(t_charge, 1), "generation_s": round(t_gen, 1),
               "calcul_par_s_de_voix": round((t_total - t_charge) / max(duree_voix, 0.1), 1),
               "ecarts_restants": restants,
               "blocs": [{"texte": tx, "essais": p["essai"], "score": p["score"], "duree": p["duree"],
                          "silences_raccourcis": p["silences_raccourcis"], "f0_hz": p["f0_hz"],
                          "hauteur_dt": p["hauteur_dt"], "entendu": p["entendu"],
                          "texte_tts": p["texte_tts"]} for tx, p in zip(textes, meilleures)]}
    Path(args.sortie_wav).with_name(Path(args.sortie_wav).stem + "_rapport.json").write_text(
        json.dumps(rapport, ensure_ascii=False, indent=1), encoding="utf-8")
    for f in tmp.iterdir():
        f.unlink()
    tmp.rmdir()

    print("\n=== Bilan roger_tts ===")
    print(f"durée de la voix     : {duree_voix:.1f} s (dernier mot à {mots_json[-1][2]:.1f} s)")
    print(f"temps de génération  : {t_total:.0f} s (dont chargement {t_charge:.0f} s) ; "
          f"{rapport['calcul_par_s_de_voix']} s de calcul par s de voix")
    print(f"blocs régénérés      : {regeneres} sur {len(blocs)} ({prises} prises au total)")
    if restants:
        print(f"écarts restants      : {len(restants)} bloc(s)")
        for r in restants:
            e = r["ecarts"]; print(f"  - « {r['bloc']} » : {e['faux'] + e['oublies'] + e['ajoutes']}")
    else:
        print("écarts restants      : aucun")
    if not 58 <= duree_voix <= 63:
        print(f"ATTENTION : durée hors cible 58-63 s ({duree_voix:.1f} s) : ajuster le script et relancer.")


if __name__ == "__main__":
    main()
