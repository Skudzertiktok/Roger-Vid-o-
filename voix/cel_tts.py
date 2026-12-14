"""Voix « Claude et Léo » : Qwen3-TTS 1.7B Base cloné depuis une référence par personnage, contrôlé par faster-whisper.
Dérivé de voix/roger_tts.py (branche claude/voix du dépôt Roger) : même contrôle, une voix par personnage.

Usage :
  .venv/bin/python cel_tts.py repliques.json sortie/ [--voix leo=references/leo_A.wav,claude=references/claude_A.wav]
        [--seul k01,k04] [--essais 4] [--graine 0] [--precision auto|bf16|fp32] [--lot 4] [--modele …]
        [--assemblage dialogue.mp3] [--fils 4]

Entrée (JSON), l'une des deux formes :
  {"voix": {"leo": "references/leo_A.wav", "claude": {"wav": "references/claude_A.wav", "txt": "references/claude_A.txt"}},
   "repliques": [{"id": "k01", "personnage": "leo", "texte": "Claude, ma boutique est un mur !"}, ...]}
  ou directement un videos/<ep>/script.json de la série ({"lines": [{"id", "speaker", "text", "tts"}]}),
  les références étant alors données par --voix.
  - « texte » (ou « text ») : le sous-titre, orthographe exacte ; les temps des mots sont donnés pour ces mots-là.
  - « tts » (facultatif) : le texte réellement lu s'il diffère (chiffres en lettres, prononciation). Les balises
    d'émotion entre crochets ([surprised], [curious]…) sont retirées : Qwen ne les comprend pas.
  - La référence d'un personnage = un wav de 12 à 15 s + le texte exact dans le .txt de même nom (ou « txt »).

Chaque réplique est générée d'un seul tenant, le texte entier donné d'avance au modèle (intonation qui suit le sens),
par lots de --lot répliques de longueurs voisines (plus rapide sur le processeur). Les silences de plus de 0,55 s à
l'intérieur d'une réplique sont ramenés entre 0,32 et 0,45 s. Chaque prise est transcrite par faster-whisper small (fr)
et comparée au texte (homophones et élisions tolérés, ainsi que le « il » de « il y a » et le « ne » que Whisper ajoute
au français familier ; jamais pour les prénoms Claude et Léo). Prise refusée aussi si elle est tronquée ou s'emballe
(durée attendue d'après le débit de la référence) ou si elle contient un silence de plus de 1,2 s. Jusqu'à --essais
prises ; la meilleure est gardée.
Durée de calcul mesurée (4 cœurs, bf16) : environ 11 s par seconde de voix, contrôle compris ; ≈ 5 Gio de mémoire.

Sorties (dans sortie/) :
  <id>.wav     mono 48 kHz 16 bits (40 ms de silence avant la parole, 60 ms après)
  voix.json    {"repliques": [{"id", "personnage", "texte", "texte_lu", "wav", "duree", "mots": [{"text", "start", "end"}],
               "prises", "score", "entendu", "ecarts"}]}  (temps des mots en s depuis le début du wav de la réplique)
  rapport.json bilan : durée de voix, temps de calcul, s de calcul par s de voix, prises, écarts restants
  --assemblage x.mp3|x.wav : toutes les répliques à la suite (blanc « gap » + « pauseAfter » de chaque réplique),
               sonie -16 LUFS ±0,2 (gain mesuré par ebur128 sur le fichier final, limiteur de crête à -1,5 dB),
               mp3 mono 44,1 kHz 128 kb/s.
"""
import argparse, difflib, json, os, random, re, sys, tempfile, time, unicodedata, subprocess, zlib
from pathlib import Path

MODELE_TTS = "Qwen/Qwen3-TTS-12Hz-1.7B-Base"
MODELE_STT = "small"
SR_SORTIE = 48000
MARGE_AVANT, MARGE_APRES = 0.04, 0.06   # silence gardé autour de la parole lors du rognage de chaque prise
SEUIL_DB = -42                          # seuil de rognage (dB sous la crête de la prise)
NB_ESSAIS = 4
NOMS_STRICTS = ("claude", "léo")        # toujours vérifiés à l'identique (pas de tolérance d'homophone)
GAP_DEFAUT = 0.3                        # blanc entre deux répliques dans l'assemblage
LOT = 4                                 # répliques générées ensemble (lot) : plus rapide sur le processeur
SEUIL_PAUSE_DB = -40                    # seuil des silences internes
PAUSE_INTERNE_MAX = 0.55                # un silence plus long à l'intérieur d'une réplique…
PAUSE_INTERNE = (0.32, 0.45)            # … est ramené dans cet intervalle (le timing comique reste, sans trou)

# ----------------------------------------------------------------------------- texte (repris de roger_tts.py)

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


def nettoyer_tts(t):
    """Texte de la réplique tel qu'il sera lu : sans balises [émotion], sans guillemets, sans « … » final
    (astuce de pause pour ElevenLabs), espaces normalisées."""
    t = re.sub(r"\[[^\]]*\]", " ", t)
    t = re.sub(r"[«»“”\"]", " ", t)
    t = re.sub(r"(\s*…)+\s*$", "", t.strip())
    t = re.sub(r"\s+([,.?!:;…])", r"\1", re.sub(r"\s+", " ", t)).strip()
    t = re.sub(r"\s*([?!:;]+)", r" \1", t)   # typographie française : espace avant ? ! : ;
    return re.sub(r"\s+", " ", t).strip()


def texte_pour_tts(t):
    """Texte réellement lu par le modèle : chiffres et symboles écrits en lettres, apostrophes droites."""
    return _chiffres_en_lettres(t.replace("’", "'"))


def normaliser(t):
    """Suite de mots comparables : minuscules, sans ponctuation, élisions et traits d'union séparés, nombres en lettres."""
    t = unicodedata.normalize("NFC", t).replace("’", "'").replace("‑", "-")
    t = re.sub(r"\[[^\]]*\]", " ", t)
    t = _chiffres_en_lettres(t).lower()
    return re.findall(r"[a-zàâäçéèêëîïôöùûüÿœæ]+", t)


def jetons_affiches(texte):
    """Mots du sous-titre, découpés comme scripts/tts.mjs de la série : « suivi du mot suivant (« Contact »),
    ponctuation isolée (? ! : ; ») rattachée au mot précédent avec une espace (« là ? », « Un : »)."""
    out = []
    for w in texte.split():
        if out and (out[-1] == "«" or re.fullmatch(r"[?!:;»][?!:;».,…]*", w)):
            out[-1] += " " + w
        else:
            out.append(w)
    return out


# ----------------------------------------------------------------------------- comparaison (repris de roger_tts.py)

def cle_phon(m):
    """Clé phonétique grossière : rend égaux les homophones que Whisper confond (attends/attend, tuyaux/tuyau,
    boues/bouts, au/aux). Ces écarts ne comptent pas : la voix est juste, c'est l'orthographe de Whisper qui diffère."""
    m = re.sub(r"c(?=[eiy])", "s", m.replace("ç", "s"))
    m = re.sub(r"(?<![cpst])h", "", m)                 # h muet (« hélie » = « élie »)
    m = unicodedata.normalize("NFD", m)
    m = "".join(c for c in m if unicodedata.category(c) != "Mn")
    for a, b in (("eaux", "o"), ("eau", "o"), ("aux", "o"), ("au", "o"), ("ai", "e"), ("ei", "e"), ("qu", "k"),
                 ("c", "k"), ("ph", "f"), ("y", "i"), ("ll", "l"), ("ss", "s"), ("ff", "f"), ("tt", "t"), ("nn", "n"), ("mm", "m")):
        m = m.replace(a, b)
    m = re.sub(r"(ent|es|s|t|x|d|e|z|p)+$", "", m) if len(m) > 2 else m
    return m or "_"


def _strict(mots):
    return any(x in NOMS_STRICTS or x == "leo" for x in mots)


ELISIONS = {"je": "j", "le": "l", "la": "l", "de": "d", "ne": "n", "me": "m", "te": "t", "se": "s", "que": "qu", "ce": "c"}


def tolerer(a, b):
    """Retire de la transcription les mots que Whisper ajoute par correction grammaticale alors que la voix lit
    bien le script familier : « il » devant « y a » (« y a de la lumière ») et le « ne » de négation (« j'ai rien »)."""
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
            if (ka == kb or "".join(ka) == "".join(kb)) and not _strict(a[i1:i2]):
                continue   # homophone, ou mêmes sons découpés autrement (« qui lit mes » / « qu'il y met ») : pas un écart
            faux.append(f"{' '.join(a[i1:i2])} → {' '.join(b[j1:j2])}")
            n += max(i2 - i1, j2 - j1)
        elif op == "delete":
            oublies.append(" ".join(a[i1:i2])); n += i2 - i1
        elif op == "insert":
            ajoutes.append(" ".join(b[j1:j2])); n += j2 - j1
    return {"faux": faux, "oublies": oublies, "ajoutes": ajoutes, "nb": n}


def _sans_accent(m):
    return "".join(c for c in unicodedata.normalize("NFD", m) if unicodedata.category(c) != "Mn")


def nom_rate(attendu, entendu):
    """Un prénom (Claude, Léo) attendu mais pas entendu."""
    a = [_sans_accent(x) for x in normaliser(attendu)]; b = [_sans_accent(x) for x in normaliser(entendu)]
    return any(a.count(n) > b.count(n) for n in ("claude", "leo"))


# ----------------------------------------------------------------------------- audio (repris de roger_tts.py)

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
    if n == 0:
        return 0.0
    e = np.sqrt((w[: n * fr].reshape(n, fr) ** 2).mean(1) + 1e-12)
    sil = 20 * np.log10(e / e.max()) < SEUIL_DB
    best = cur = 0
    for s in sil:
        cur = cur + 1 if s else 0; best = max(best, cur)
    return best / 100


def lettres(t):
    return len(re.sub(r"[^a-zàâäçéèêëîïôöùûüÿœæ]", "", t.lower()))


def bf16_materiel():
    """Vrai si le processeur calcule en bf16 (AVX512-BF16 ou AMX) : sinon fp32 est plus sûr et plus rapide."""
    try:
        drapeaux = Path("/proc/cpuinfo").read_text()
    except OSError:
        return False
    return "avx512_bf16" in drapeaux or "amx_bf16" in drapeaux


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


# ----------------------------------------------------------------------------- horodatages (repris de roger_tts.py)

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
    out = []; prev = t0
    for j, s, e in zip(jetons, deb, fin):
        s = max(s, prev); e = max(e, s + 0.04); out.append([j, s, e]); prev = e
    return out


# ----------------------------------------------------------------------------- entrée

def lire_entree(chemin, voix_cli):
    d = json.loads(Path(chemin).read_text(encoding="utf-8"))
    base = Path(chemin).resolve().parent
    voix = {}
    for perso, v in (d.get("voix") or {}).items():
        voix[perso] = v
    for item in filter(None, (voix_cli or "").split(",")):
        perso, wav = item.split("=", 1); voix[perso.strip()] = wav.strip()
    refs = {}
    for perso, v in voix.items():
        wav = Path(v["wav"] if isinstance(v, dict) else v)
        txt = Path(v["txt"]) if isinstance(v, dict) and v.get("txt") else wav.with_suffix(".txt")
        wav = wav if wav.is_absolute() or wav.exists() else base / wav
        txt = txt if txt.is_absolute() or txt.exists() else base / txt
        if not wav.exists() or not txt.exists():
            sys.exit(f"référence introuvable pour {perso} : {wav} / {txt}")
        refs[perso] = (wav, txt.read_text(encoding="utf-8").strip())
    repl = []
    for k, r in enumerate(d.get("repliques") or d.get("lines") or []):
        texte = r.get("texte") or r.get("text") or ""
        if not texte.strip():
            continue
        perso = r.get("personnage") or r.get("speaker")
        lu = nettoyer_tts(r.get("tts") or texte)
        repl.append({"id": str(r.get("id") or f"r{k + 1:02d}"), "personnage": perso, "texte": texte.strip(),
                     "texte_lu": texte_pour_tts(lu), "pause_apres": float(r.get("pauseAfter", 0) or 0)})
    gap = float(d.get("gap", GAP_DEFAUT))
    return refs, repl, gap


# ----------------------------------------------------------------------------- assemblage

def assembler(fichiers_pauses, sortie, sr=SR_SORTIE):
    """Répliques à la suite, puis sonie -16 LUFS ; mp3 mono 44,1 kHz 128 kb/s ou wav 48 kHz."""
    import numpy as np, soundfile as sf
    morceaux = []
    for f, pause in fichiers_pauses:
        w, s = sf.read(str(f), dtype="float32")
        assert s == sr
        morceaux += [w, np.zeros(int(round(pause * sr)), dtype=np.float32)]
    y = np.concatenate(morceaux[:-1] + [np.zeros(int(0.3 * sr), dtype=np.float32)])
    tmp = Path(tempfile.mkdtemp(prefix="cel_asm_")); brut = tmp / "brut.wav"
    sf.write(str(brut), y, sr)
    # sonie : gain vers -16 LUFS puis limiteur de crête à -1,5 dB ; le gain est corrigé tant que la mesure
    # (ffmpeg ebur128, sonie intégrée) s'écarte de plus de 0,2 LU de la cible (3 passes au plus)
    def mesure(f):
        p = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(f), "-af", "ebur128", "-f", "null", "-"],
                           capture_output=True, text=True)
        return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", p.stderr)[-1])
    if str(sortie).lower().endswith(".mp3"):
        enc = ["-ar", "44100", "-ac", "1", "-c:a", "libmp3lame", "-b:a", "128k"]
    else:
        enc = ["-ar", str(sr), "-ac", "1", "-c:a", "pcm_s16le"]
    gain = -16.0 - mesure(brut)
    for _ in range(3):   # la mesure se fait sur le fichier final (l'encodage mp3 retire ~0,4 LU)
        af = f"volume={gain:.2f}dB,alimiter=limit={10 ** (-1.5 / 20):.4f}:level=disabled:attack=2:release=40"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(brut), "-af", af] + enc + [str(sortie)], check=True)
        ecart = -16.0 - mesure(sortie)
        if abs(ecart) <= 0.2:
            break
        gain += ecart
    brut.unlink(); tmp.rmdir()
    return len(y) / sr


# ----------------------------------------------------------------------------- principal

def main():
    ap = argparse.ArgumentParser(description="Voix Claude et Léo (Qwen3-TTS 0.6B Base, clonage d'une référence par personnage)")
    ap.add_argument("entree"); ap.add_argument("sortie")
    ap.add_argument("--voix", default="", help="perso=ref.wav,... (le texte exact est dans ref.txt)")
    ap.add_argument("--seul", default="", help="ids des répliques à générer (séparés par des virgules)")
    ap.add_argument("--essais", type=int, default=NB_ESSAIS, help="nombre maximal de prises par réplique")
    ap.add_argument("--graine", type=int, default=0, help="change toutes les prises")
    ap.add_argument("--precision", choices=["auto", "bf16", "fp32"], default="auto",
                    help="auto (défaut) : bf16 si le processeur le gère (≈ 5 Gio de mémoire), sinon fp32 par lots de 2")
    ap.add_argument("--assemblage", default="", help="fichier .mp3 ou .wav : toutes les répliques à la suite, -16 LUFS")
    ap.add_argument("--fils", type=int, default=0, help="nombre de fils de calcul (défaut : tous les cœurs ; moins si la machine est partagée)")
    ap.add_argument("--modele", default=MODELE_TTS, help="modèle Qwen3-TTS Base (défaut : 1.7B ; 0.6B plus rapide, moins naturel)")
    ap.add_argument("--lot", type=int, default=LOT, help="répliques générées ensemble")
    ap.add_argument("--flux", action="store_true", help="texte donné au fil de la parole (ancien réglage : intonation moins bonne)")
    args = ap.parse_args()

    refs, repl, gap = lire_entree(args.entree, args.voix)
    if args.seul:
        garder = set(args.seul.split(","))
        repl = [r for r in repl if r["id"] in garder]
    if not repl:
        sys.exit("aucune réplique")
    for r in repl:
        if r["personnage"] not in refs:
            sys.exit(f"pas de référence pour le personnage « {r['personnage']} » (réplique {r['id']}) : utiliser --voix")
    out = Path(args.sortie); out.mkdir(parents=True, exist_ok=True)

    import numpy as np, soundfile as sf, torch
    from faster_whisper import WhisperModel
    from qwen_tts import Qwen3TTSModel

    t_debut = time.time(); charge_debut = [round(x, 1) for x in os.getloadavg()]
    nthreads = args.fils or os.cpu_count() or 4
    torch.set_num_threads(nthreads)
    if args.precision == "auto":
        args.precision = "bf16" if bf16_materiel() else "fp32"
        if args.precision == "fp32" and args.lot == LOT:
            args.lot = 2                                   # fp32 : deux fois plus de mémoire, lots plus petits
    dtype = torch.bfloat16 if args.precision == "bf16" else torch.float32
    tts = Qwen3TTSModel.from_pretrained(args.modele, device_map="cpu", dtype=dtype)
    stt = WhisperModel(MODELE_STT, device="cpu", compute_type="int8", cpu_threads=nthreads)
    prompts, debit = {}, {}
    for perso in sorted({r["personnage"] for r in repl}):
        wav, txt = refs[perso]
        prompts[perso] = tts.create_voice_clone_prompt(ref_audio=str(wav), ref_text=txt)
        y, s = sf.read(str(wav), dtype="float32")
        y = y.mean(1) if y.ndim > 1 else y
        debit[perso] = lettres(texte_pour_tts(txt)) / max(1.0, len(rogner(y, s)[0]) / s)   # lettres/s du personnage
    t_charge = time.time() - t_debut
    print(f"modèles chargés en {t_charge:.0f} s ({args.precision}) ; {len(repl)} répliques ; débit des références (lettres/s) : "
          + ", ".join(f"{p} {v:.1f}" for p, v in debit.items()), flush=True)

    tmp = Path(tempfile.mkdtemp(prefix="cel_tts_"))
    rng = random.Random(args.graine * 7919 + 17)
    n = len(repl)
    attendues = [lettres(r["texte_lu"]) / debit[r["personnage"]] for r in repl]
    vus = [[] for _ in repl]; meilleures = [None] * n; finis = [False] * n
    prises = 0; t_gen = 0.0
    for essai in range(args.essais):
        # répliques de longueurs voisines dans le même lot (un lot dure autant que sa plus longue réplique)
        todo = sorted((i for i in range(n) if not finis[i]), key=lambda i: attendues[i])
        if not todo:
            break
        for k0 in range(0, len(todo), max(1, args.lot)):
            lot = todo[k0: k0 + max(1, args.lot)]
            textes = []
            for i in lot:
                texte = repl[i]["texte_lu"]
                if essai >= 2 and vus[i] and vus[i][-1]["nom"]:
                    # prénom avalé : on force une petite coupure après lui
                    texte = re.sub(r"\b(Claude|Léo)\b(?![,.?!:;])", r"\1,", texte)
                textes.append(texte)
            max_tok = max(int(12.5 * (2.2 * attendues[i] + 4)) for i in lot)   # coupe les emballements
            torch.manual_seed(args.graine * 100003 + essai * 1009 + (zlib.crc32(repl[lot[0]]["id"].encode()) % 99991))
            t0 = time.time()
            wavs, sr = tts.generate_voice_clone(text=textes, language="French",
                                                voice_clone_prompt=[prompts[repl[i]["personnage"]][0] for i in lot],
                                                max_new_tokens=max_tok, non_streaming_mode=not args.flux)
            dt = time.time() - t0
            for i, texte, wv in zip(lot, textes, wavs):
                r = repl[i]
                t1 = time.time()
                w, _ = rogner(np.asarray(wv, dtype=np.float32).reshape(-1), sr)
                trou = plus_long_silence(w, sr)
                w, raccourcis = faconner_pauses(w, sr, rng)
                f = tmp / f"{r['id']}_{essai}.wav"; sf.write(str(f), w, sr)
                segs, _ = stt.transcribe(str(f), language="fr", word_timestamps=True, beam_size=5,
                                         condition_on_previous_text=False, vad_filter=False)
                mots = [(x.word, x.start, x.end) for s in segs for x in (s.words or [])]
                entendu = "".join(m[0] for m in mots).strip()
                ec = min((ecarts(r["texte"], entendu), ecarts(r["texte_lu"], entendu)), key=lambda e: e["nb"])
                duree = len(w) / sr
                nom = nom_rate(r["texte"], entendu)
                score = ec["nb"] + (3 if nom else 0)
                score += 3 if (duree > 2.2 * attendues[i] + 1.0 or duree < 0.4 * attendues[i]) else 0  # emballement ou tronqué
                score += 2 if trou > 1.2 else 0   # trou anormal au milieu de la réplique
                prise = {"essai": essai + 1, "score": score, "ecarts": ec, "nom": nom, "entendu": entendu,
                         "duree": round(duree, 2), "gen_s": round(dt / len(lot) + time.time() - t1, 1), "fichier": f,
                         "sr": sr, "mots": mots, "texte_tts": texte, "silences_raccourcis": raccourcis}
                vus[i].append(prise); prises += 1
                print(f"  {r['id']} ({r['personnage']}) essai {essai + 1} : {duree:4.1f} s, score {score}"
                      + (f", écarts {ec['faux'] + ec['oublies'] + ec['ajoutes']}" if ec["nb"] else "")
                      + (" (prénom)" if nom else ""), flush=True)
                if meilleures[i] is None or score < meilleures[i]["score"]:
                    meilleures[i] = prise
                if score == 0:
                    finis[i] = True
                elif not nom and any(normaliser(v["entendu"]) == normaliser(entendu) for v in vus[i][:-1]):
                    finis[i] = True   # même transcription déjà vue : c'est Whisper qui entend mal, inutile d'insister
            t_gen += time.time() - t0
            print(f"    lot de {len(lot)} réplique(s) : {dt:.0f} s de génération", flush=True)
    regenerees = sum(1 for v in vus if len(v) > 1)
    restants = [{"id": r["id"], "texte": r["texte"], "entendu": p["entendu"], "ecarts": p["ecarts"]}
                for r, p in zip(repl, meilleures) if p["score"]]
    retenues = meilleures

    # écriture : un wav 48 kHz par réplique + mots horodatés
    lignes = []; duree_voix = 0.0
    for r, p in zip(repl, retenues):
        w, sr = sf.read(str(p["fichier"]), dtype="float32")
        d = len(w) / sr
        pic = float(np.abs(w).max())
        if pic > 0.98:
            w *= 0.98 / pic; sf.write(str(p["fichier"]), w, sr)
        dest = out / f"{r['id']}.wav"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(p["fichier"]), "-af", "aresample=resampler=soxr",
                        "-ar", str(SR_SORTIE), "-ac", "1", "-c:a", "pcm_s16le", str(dest)], check=True)
        mots = [{"text": j, "start": round(s, 3), "end": round(min(e, d), 3)}
                for j, s, e in aligner(jetons_affiches(r["texte"]), p["mots"], 0.0, d)]
        duree_voix += d
        lignes.append({"id": r["id"], "personnage": r["personnage"], "texte": r["texte"], "texte_lu": p["texte_tts"],
                       "wav": dest.name, "duree": round(d, 3), "pause_apres": r["pause_apres"], "mots": mots,
                       "prises": p["essai"], "score": p["score"], "entendu": p["entendu"],
                       "ecarts": p["ecarts"]["faux"] + p["ecarts"]["oublies"] + p["ecarts"]["ajoutes"]})
    (out / "voix.json").write_text(json.dumps({"modele": args.modele, "precision": args.precision,
                                               "references": {k: str(v[0]) for k, v in refs.items()},
                                               "repliques": lignes}, ensure_ascii=False, indent=1), encoding="utf-8")
    for f in tmp.iterdir():
        f.unlink()
    tmp.rmdir()

    duree_asm = None
    if args.assemblage:
        duree_asm = assembler([(out / l["wav"], gap + l["pause_apres"]) for l in lignes], args.assemblage)

    t_total = time.time() - t_debut
    rapport = {"repliques": len(repl), "duree_voix_s": round(duree_voix, 2), "temps_total_s": round(t_total, 1),
               "chargement_s": round(t_charge, 1), "generation_et_controle_s": round(t_gen, 1),
               "calcul_par_s_de_voix": round(t_gen / max(duree_voix, 1e-6), 2),
               "calcul_par_s_de_voix_chargement_compris": round(t_total / max(duree_voix, 1e-6), 2),
               "repliques_regenerees": regenerees, "prises_totales": prises, "precision": args.precision,
               "fils": nthreads, "charge_machine_debut_fin": [charge_debut, [round(x, 1) for x in os.getloadavg()]],
               "ecarts_restants": restants, "assemblage": args.assemblage or None,
               "duree_assemblage_s": round(duree_asm, 2) if duree_asm else None,
               "detail": [{"id": l["id"], "prises": l["prises"], "score": l["score"], "duree": l["duree"],
                           "entendu": l["entendu"]} for l in lignes]}
    (out / "rapport.json").write_text(json.dumps(rapport, ensure_ascii=False, indent=1), encoding="utf-8")

    print("\n=== Bilan cel_tts ===")
    print(f"voix générée         : {duree_voix:.1f} s ({len(repl)} répliques)"
          + (f" ; assemblage {duree_asm:.1f} s -> {args.assemblage}" if duree_asm else ""))
    print(f"temps                : {t_total:.0f} s dont chargement {t_charge:.0f} s ; "
          f"{t_gen / max(duree_voix, 1e-6):.1f} s de calcul par s de voix (génération + contrôle)")
    print(f"répliques régénérées : {regenerees} sur {len(repl)} ({prises} prises au total)")
    if restants:
        print(f"écarts restants      : {len(restants)} réplique(s)")
        for x in restants:
            e = x["ecarts"]; print(f"  - {x['id']} « {x['texte']} » : {e['faux'] + e['oublies'] + e['ajoutes']}")
    else:
        print("écarts restants      : aucun")


if __name__ == "__main__":
    main()
