"""Habillage, son et montage de la vidéo test Blender « Ta porte frotte par terre ? » (30 s).
Textes, pastilles et sous-titres : moteur/ov.py (même habillage que les vidéos de la routine). Son : voix de Roger
(roger_tts, réglage « plus fluide »), bruitages et musique de moteur/aud.py, musique baissée sous la voix, puis
normalisation en deux passes (moteur/loudfix.py).
Usage : python3 compose_frotte.py <dossier_images> <voix.wav> <sortie.mp4>"""
import sys, os, json, math, subprocess, tempfile
import numpy as np
from PIL import Image, ImageDraw
ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(ICI, "moteur")); sys.path.insert(0, os.path.join(ICI, "frotte"))
import ov, aud
from w_frotte import WORDS, VEND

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


MERGE = [(("deux", "ou", "trois", "millimètres."), "2 OU 3 MM.")]
HL = {"FROTTE", "TERRE ?", "RABOT !", "BAGUE", "PAUMELLE", "2 OU 3 MM.", "SOULEVEZ", "HOP", "GONDS", "AXE", "REMONTE",
      "SOL", "ATTENTION", "JEU", "OUI", "NON !", "FROTTE ?"}
SUBS = build_subs(WORDS, MERGE)
T_RANGE, T_VRAI, T_BAGUE, T_OUV, T_SOUL, T_HOP = K("Range"), K("vrai"), K("bague"), K("ouvres"), K("soulevez"), K("Hop")
T_DEUX = K("deux", 2)
T_GLI, T_REP, T_REM, T_TOU, T_ATT, T_JEU, T_CHEZ, T_ECR = (K("glisses"), K("reposes"), K("remonte"), K("touche"), K("Attention"),
                                                           K("jeu"), K("chez"), K("Écris"))
COUPES = [T_RANGE, T_VRAI, T_OUV, T_GLI, T_REP, T_ATT, T_CHEZ]


def habiller(img, f, info):
    t = f / FPS; tv = t - OFF; p = info["points"]
    if tv < T_RANGE:
        out = at(tv, T_RANGE - 0.15, T_RANGE)
        ov.paste(img, ov.text_img("TA PORTE FROTTE", 100, ov.WHITE), W / 2, 250, scale=ov.pop(t - 0.05) * (1 - out))
        ov.paste(img, ov.text_img("PAR TERRE ?", 100, ov.YEL), W / 2, 380, scale=ov.pop(t - 0.35) * (1 - out))
    elif tv < T_VRAI:
        ov.paste(img, ov.text_img("RANGE LE RABOT !", 110, ov.YEL), W / 2, 330, scale=ov.pop(tv - T_RANGE, 0.2))
    elif tv < T_OUV:
        if tv >= T_BAGUE - 0.1:
            ov.paste(img, ov.pill("BAGUE DE PAUMELLE · 2 À 3 MM", 52, ov.ORANGE), W / 2, 1600, scale=ov.pop(tv - T_BAGUE + 0.1))
            b = p["bague"]
            if b[2] > 0:
                ov.ring(img, b[0], b[1], 95, 95, at(tv, T_BAGUE - 0.1, T_BAGUE + 0.35), ov.YEL, 10)
    elif tv < T_GLI:
        if tv >= T_DEUX - 0.1:
            ov.paste(img, ov.pill("À DEUX, BIEN DROIT", 54, DARK), W / 2, 1600, scale=ov.pop(tv - T_DEUX + 0.1))
        if T_HOP - 0.05 <= tv < T_HOP + 1.2:
            ov.paste(img, ov.text_img("HOP !", 170, ov.YEL), W / 2, 420, scale=ov.pop(tv - T_HOP + 0.05, 0.18))
    elif tv < T_REP:
        ov.paste(img, ov.pill("UNE BAGUE SUR CHAQUE AXE", 54, ov.ORANGE), W / 2, 1600, scale=ov.pop(tv - T_GLI))
    elif tv < T_ATT:
        if tv >= T_REM - 0.1:
            ov.paste(img, ov.pill("+ 2 À 3 MM : PLUS DE FROTTEMENT", 52, GRN), W / 2, 1600, scale=ov.pop(tv - T_REM + 0.1))
        if tv >= T_TOU:
            ov.paste(img, ov.check_icon(70), W / 2, 420, scale=ov.pop(tv - T_TOU, 0.2))
    elif tv < T_CHEZ:
        ov.paste(img, ov.pill("ATTENTION : GARDE DU JEU EN HAUT", 50, HOT), W / 2, 1600, scale=ov.pop(tv - T_ATT))
        hp = p["haut_porte"]
        if hp[2] > 0 and tv >= T_JEU - 0.2:
            ov.ring(img, hp[0], hp[1], 170, 90, at(tv, T_JEU - 0.2, T_JEU + 0.3), ov.YEL, 10)
    else:
        ov.paste(img, ov.text_img("ET CHEZ TOI ?", 96, ov.WHITE), W / 2, 250, scale=ov.pop(tv - T_CHEZ))
        ov.paste(img, ov.text_img("OUI OU NON ?", 96, ov.YEL), W / 2, 375, scale=ov.pop(tv - T_CHEZ - 0.3))
        if tv >= T_ECR:
            ov.paste(img, ov.pill("ÉCRIS JUSTE OUI OU NON", 54, ov.ORANGE), W / 2, 1420, scale=ov.pop(tv - T_ECR))
    sy = 1250 if T_GLI <= tv < T_REP else 1080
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
    P(aud.bp(aud.noise(1.1), 900, 3500) * aud.env(int(1.1 * SR), 0.1, 0.5), -0.25, 0.35)     # raclement du bas de la porte
    P(aud.creak(0.7), 0.15, 0.25)
    P(aud.whoosh(0.4), T_RANGE + 0.5, 0.5); P(aud.clunk(), T_RANGE + 1.0, 0.45)                 # le rabot part, retombe hors champ
    P(aud.ding(), T_BAGUE, 0.5); P(aud.pop(), T_DEUX, 0.4)
    P(aud.riser(0.8), T_SOUL - 0.2, 0.3); P(aud.thud(0.3, 110), T_HOP, 0.55)
    P(aud.pop(), T_GLI, 0.4); P(aud.plink(), T_GLI + 1.0, 0.6)
    P(aud.thud(0.3, 90), T_REP + 0.4, 0.5); P(aud.pop(), T_REM, 0.4); P(aud.ding(), T_TOU, 0.6)
    P(aud.beep(0.12, 700), T_ATT, 0.4); P(aud.pop(), T_CHEZ, 0.5); P(aud.pop(), T_ECR, 0.6)
    mu = aud.music(N / SR)[:N]
    envv = np.sqrt(np.convolve(vo ** 2, np.ones(2400) / 2400, "same")); duck = 1 - 0.55 * np.clip(envv / 0.03, 0, 1)
    tail = np.clip((np.arange(N) / SR - (OFF + VEND)) / 0.5, 0, 1)
    mixage = vo * 1.0 + fx * 0.32 + mu * duck * (0.085 + 0.06 * tail)
    mixage *= np.clip((duree - np.arange(N) / SR) / 0.8, 0, 1)
    mixage = mixage / max(1e-9, np.abs(mixage).max()) * 0.9
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f64le", "-ar", str(SR), "-ac", "1", "-i", "-", sortie_wav], input=mixage.tobytes(), check=True)


def main():
    infos = json.load(open(os.path.join(DOSSIER, "images.json")))
    images = sorted(int(k) for k in infos)
    duree = (images[-1] + 1) / FPS
    tmp = tempfile.mkdtemp(prefix="frotte_")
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
    subprocess.run([sys.executable, os.path.join(ICI, "moteur", "loudfix.py"), brut, SORTIE], check=True)
    print("vidéo :", SORTIE, f"({duree:.1f} s)")


main()
