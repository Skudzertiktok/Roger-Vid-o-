"""Habillage, son et montage de la vidéo test Blender « Range ce mètre ! » (cadre droit au ruban de masquage, ≈ 28 s).
Textes, pastilles et sous-titres : moteur/ov.py (même habillage que les vidéos de la routine). Son : voix de Roger
(roger_tts, réglage « plus fluide »), bruitages et musique de moteur/aud.py, musique baissée sous la voix, puis
normalisation en deux passes (moteur/loudfix.py).
Usage : python3 compose_cadre.py <dossier_images> <voix.wav> <sortie.mp4>"""
import sys, os, json, math, subprocess, tempfile
import numpy as np
from PIL import Image, ImageDraw
ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(ICI, "..", "moteur")); sys.path.insert(0, os.path.join(ICI, "moteur")); sys.path.insert(0, os.path.join(ICI, "cadre"))
import ov, aud
from w_cadre import WORDS, VEND

DOSSIER, VOIX, SORTIE = sys.argv[1], sys.argv[2], sys.argv[3]
W, H, FPS, OFF = 1080, 1920, 30, 0.3
HOT = (232, 64, 52); DARK = (30, 30, 40); GRN = (40, 160, 80)


def K(mot, n=1):
    c = 0
    for w, s, e in WORDS:
        if w.strip(",.…:;?! ").lower() == mot.lower():
            c += 1
            if c == n:
                return s
    raise KeyError(mot)


def at(tv, a, b): return max(0.0, min(1.0, (tv - a) / (b - a)))


def build_subs(words, merges):     # copie de moteur/epcore.py
    toks = []; i = 0
    while i < len(words):
        done = False
        for seq, rep in merges:
            if tuple(w[0] for w in words[i:i + len(seq)]) == seq:
                toks.append([rep, words[i][1], words[i + len(seq) - 1][2]]); i += len(seq); done = True; break
        if done:
            continue
        w, s, e = words[i]
        if w == '?':
            if toks and e - toks[-1][2] < 0.6:
                toks[-1][0] += ' ?'; toks[-1][2] = e
            i += 1; continue
        t = w.strip(',.…:;').upper()
        if t:
            toks.append([t, s, e])
        i += 1
    for k, tk in enumerate(toks):
        nxt = toks[k + 1][1] if k + 1 < len(toks) else tk[2] + 0.5
        tk[2] = nxt if nxt - tk[2] < 0.45 else tk[2] + 0.3
        tk[2] = max(tk[2], tk[1] + 0.1)
    return toks


MERGE = [(("oui", "ou", "non", "?"), "OUI OU NON ?"), (("ce", "mètre !"), "CE MÈTRE !"), (("ruban", "de", "masquage."), "RUBAN DE MASQUAGE."),
         (("coup", "!"), "COUP !")]
HL = {"RANGE", "CE MÈTRE !", "RUBAN DE MASQUAGE.", "DOS", "ATTACHES.", "CRAYON,", "TROUS", "MUR,", "NIVEAU:", "DROIT.", "CROCHETS", "TROUS.",
      "CALCUL", "L'ARRACHES,", "ACCROCHES,", "PREMIER", "COUP !", "PENCHENT ?", "OUI OU NON ?"}
SUBS = build_subs(WORDS, MERGE)
T_PRENDS, T_COLLES, T_LA, T_CRAYON, T_TROUS = K("Prends"), K("colles"), K("là"), K("crayon"), K("trous")
T_DECOLLES, T_NIVEAU, T_DROIT, T_PLANTES, T_FRANCH = K("décolles"), K("niveau"), K("droit"), K("plantes"), K("Franchement")
T_ARRACHES, T_ACCROCHES, T_PREMIER, T_BON, T_OUI = K("l'arraches"), K("accroches"), K("premier"), K("Bon"), K("Oui")
T_CALCUL, T_PILE2, T_DOS = K("calcul"), K("pile", 3), K("dos")
COUPES = [T_PRENDS, T_COLLES, T_LA, T_DECOLLES, T_PLANTES, T_FRANCH, T_ARRACHES, T_PREMIER]
PILL_Y, SUB_Y = 1600, 1420


def vis(p): return p[2] > 0 and -100 < p[0] < W + 100 and -100 < p[1] < H + 100


def habiller(img, f, info):
    t = f / FPS; tv = t - OFF; p = info["points"]
    if tv < T_PRENDS:
        ov.paste(img, ov.text_img("RANGE", 110, ov.WHITE), W / 2, 250, scale=ov.pop(t - 0.05))
        ov.paste(img, ov.text_img("CE MÈTRE !", 120, ov.YEL), W / 2, 385, scale=ov.pop(t - 0.3))
        m = p["metre"]
        if vis(m) and tv > 0.2:
            ov.ring(img, m[0], m[1], 150, 260, at(tv, 0.2, 0.6), HOT, 12)
    elif tv < T_COLLES:
        ov.paste(img, ov.text_img("UN RUBAN", 104, ov.WHITE), W / 2, 250, scale=ov.pop(tv - T_PRENDS, 0.2))
        ov.paste(img, ov.text_img("DE MASQUAGE", 104, ov.YEL), W / 2, 370, scale=ov.pop(tv - T_PRENDS - 0.2, 0.2))
    elif tv < T_LA:
        ov.paste(img, ov.pill("AU DOS DU CADRE", 58, DARK), W / 2, 330, scale=ov.pop(tv - T_COLLES))
        if tv >= K("attaches") - 0.3:
            ov.paste(img, ov.pill("PILE SUR LES 2 ATTACHES", 56, ov.ORANGE), W / 2, PILL_Y, scale=ov.pop(tv - K("attaches") + 0.3))
            for k in ("trou1", "trou2"):
                q = p[k]
                if vis(q): ov.ring(img, q[0], q[1], 80, 80, at(tv, K("attaches") - 0.3, K("attaches") + 0.1), ov.YEL, 10)
    elif tv < T_DECOLLES:
        ov.paste(img, ov.pill("ET LÀ, REGARDE…", 58, DARK), W / 2, 330, scale=ov.pop(tv - T_LA))
        t1, t2 = T_CRAYON + 0.1, T_TROUS - 0.05
        for k, tk in (("trou1", t1), ("trou2", t2)):
            q = p[k]
            if tv >= tk and vis(q):
                ov.ring(img, q[0], q[1], 70, 70, at(tv, tk, tk + 0.3), ov.YEL, 10)
        if tv >= T_TROUS - 0.1:
            ov.paste(img, ov.pill("2 TROUS = 2 ATTACHES", 58, GRN), W / 2, PILL_Y, scale=ov.pop(tv - T_TROUS + 0.1))
    elif tv < T_PLANTES:
        ov.paste(img, ov.pill("LE RUBAN AU MUR", 58, DARK), W / 2, 330, scale=ov.pop(tv - T_DECOLLES))
        if tv >= T_NIVEAU - 0.2 and tv < T_DROIT:
            ov.paste(img, ov.pill("UN COUP DE NIVEAU", 58, ov.ORANGE), W / 2, PILL_Y, scale=ov.pop(tv - T_NIVEAU + 0.2))
        b = p["bulle"]
        if tv >= T_NIVEAU and vis(b):
            ov.ring(img, b[0], b[1], 90, 60, at(tv, T_NIVEAU, T_NIVEAU + 0.3), ov.YEL if tv < T_DROIT else GRN, 9)
        if tv >= T_DROIT:
            ov.paste(img, ov.pill("BIEN DROIT", 64, GRN), W / 2, PILL_Y, scale=ov.pop(tv - T_DROIT))
            ov.paste(img, ov.check_icon(70), W / 2 + 290, PILL_Y - 110, scale=ov.pop(tv - T_DROIT - 0.15, 0.2))
    elif tv < T_ARRACHES:
        if tv < T_FRANCH:
            ov.paste(img, ov.pill("CROCHETS PILE DANS LES TROUS", 50, ov.ORANGE), W / 2, 330, scale=ov.pop(tv - T_PLANTES))
            for k in ("crochet1", "crochet2"):
                q = p[k]
                if vis(q) and tv >= T_PLANTES + 0.4: ov.ring(img, q[0], q[1], 80, 90, at(tv, T_PLANTES + 0.4, T_PLANTES + 0.8), ov.YEL, 10)
        else:
            ov.paste(img, ov.text_img("ZÉRO CALCUL", 130, ov.YEL), W / 2, 360, scale=ov.pop(tv - T_CALCUL + 0.3, 0.2) if tv >= T_CALCUL - 0.3 else 0.0)
            ov.paste(img, ov.cross_icon(60), W / 2 + 330, 520, scale=ov.pop(tv - T_CALCUL) if tv >= T_CALCUL else 0.0)
    elif tv < T_PREMIER:
        if tv < T_PILE2 - 0.2:
            ov.paste(img, ov.pill("TU ARRACHES, TU ACCROCHES", 54, DARK), W / 2, 330, scale=ov.pop(tv - T_ARRACHES))
        else:
            ov.paste(img, ov.text_img("PILE DROIT !", 130, ov.YEL), W / 2, 340, scale=ov.pop(tv - T_PILE2 + 0.2, 0.2))
            ov.paste(img, ov.check_icon(70), W / 2, PILL_Y, scale=ov.pop(tv - T_PILE2, 0.2))
    else:
        if tv < T_BON:
            ov.paste(img, ov.text_img("DU PREMIER", 110, ov.WHITE), W / 2, 250, scale=ov.pop(tv - T_PREMIER + 0.2))
            ov.paste(img, ov.text_img("COUP !", 130, ov.YEL), W / 2, 385, scale=ov.pop(tv - T_PREMIER))
        else:
            ov.paste(img, ov.text_img("TES CADRES PENCHENT ?", 86, ov.WHITE), W / 2, 250, scale=ov.pop(tv - T_BON))
            ov.paste(img, ov.text_img("OUI OU NON ?", 110, ov.YEL), W / 2, 375, scale=ov.pop(tv - T_BON - 0.3))
            if tv >= T_OUI - 0.2:
                ov.paste(img, ov.pill("DIS-LE EN COMMENTAIRE", 54, ov.ORANGE), W / 2, PILL_Y, scale=ov.pop(tv - T_OUI + 0.2))
    sy = 1080 if (T_PRENDS <= tv < T_COLLES) else (1320 if tv >= T_PREMIER else SUB_Y)
    for w, s, e in SUBS:
        if s <= tv < e:
            col = ov.YEL if w in HL else ov.WHITE
            ov.paste(img, ov.text_img(w, 118 if len(w) < 11 else 96, col), W / 2, sy, scale=ov.pop(tv - s, 0.1))
            break
    ov.vignette(img, 0.3)


def bande_son(duree, sortie_wav):
    SR = aud.SR; N = int((duree + 0.3) * SR)
    raw = subprocess.check_output(["ffmpeg", "-v", "error", "-i", VOIX, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"])
    vo = np.zeros(N); fx = np.zeros(N)
    aud.place(vo, np.frombuffer(raw, np.float32).astype(float), OFF)
    P = lambda clip, tv, g=1.0: aud.place(fx, clip, tv + OFF, g)
    for c in COUPES:
        P(aud.whoosh(), c - 0.28, 0.3)
    P(aud.beep(0.12, 500), 0.1, 0.35)
    for k in range(4): P(aud.tick(), -0.2 + 0.3 * k, 0.5)
    P(aud.ding(), T_PRENDS + 0.2, 0.5); P(aud.pop(), T_COLLES + 0.3, 0.45); P(aud.pop(), K("attaches"), 0.4)
    P(aud.tick(), T_CRAYON + 0.1, 0.7); P(aud.tick(), T_TROUS - 0.05, 0.7); P(aud.ding(), T_TROUS + 0.1, 0.4)
    P(aud.whoosh(0.4), T_DECOLLES, 0.35); P(aud.pop(), T_NIVEAU, 0.4); P(aud.ding(), T_DROIT, 0.55)
    P(aud.thud(0.25, 150), T_PLANTES + 0.35, 0.3); P(aud.thud(0.25, 150), T_PLANTES + 0.8, 0.3)
    P(aud.pop(), T_CALCUL, 0.45)
    P(aud.whoosh(0.5), T_ARRACHES, 0.45); P(aud.clunk(), T_ACCROCHES + 0.5, 0.35); P(aud.ding(), T_PILE2, 0.6)
    P(aud.pop(), T_PREMIER, 0.5); P(aud.pop(), T_BON, 0.5); P(aud.pop(), T_OUI, 0.6)
    mu = aud.music(N / SR)[:N]
    envv = np.sqrt(np.convolve(vo ** 2, np.ones(2400) / 2400, "same")); duck = 1 - 0.55 * np.clip(envv / 0.03, 0, 1)
    tail = np.clip((np.arange(N) / SR - (OFF + VEND)) / 0.5, 0, 1)
    mixage = vo * 1.0 + fx * 0.32 + mu * duck * (0.085 + 0.06 * tail)
    mixage *= np.clip((duree - np.arange(N) / SR) / 0.8, 0, 1)
    mixage = mixage / max(1e-9, np.abs(mixage).max()) * 0.9
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f64le", "-ar", str(SR), "-ac", "1", "-i", "-", sortie_wav], input=mixage.tobytes(), check=True)


def main():
    import glob
    infos = {}
    for j in sorted(glob.glob(os.path.join(DOSSIER, "images_*.json"))):
        infos.update(json.load(open(j)))
    images = sorted(int(k) for k in infos)
    duree = (images[-1] + 1) / FPS
    tmp = tempfile.mkdtemp(prefix="cadre_")
    son = os.path.join(tmp, "son.wav"); bande_son(duree, son)
    brut = os.path.join(tmp, "brut.mp4")
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
           "-i", son, "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p",
           "-c:a", "aac", "-b:a", "192k", "-shortest", brut]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for f in images:
        img = Image.open(os.path.join(DOSSIER, f"f_{f:05d}.png")).convert("RGB").resize((W, H), Image.LANCZOS).convert("RGBA")
        habiller(img, f, infos[str(f)])
        p.stdin.write(img.convert("RGB").tobytes())
    p.stdin.close(); p.wait()
    subprocess.run([sys.executable, os.path.join(ICI, "..", "moteur", "loudfix.py"), brut, SORTIE], check=True)
    print("vidéo :", SORTIE, f"({duree:.1f} s)")


main()
