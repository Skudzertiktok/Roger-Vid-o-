"""Habillage, son et montage de la vidéo test Blender « Arrête de tenir ce clou ! » (≈ 28 s).
Textes, pastilles et sous-titres : moteur/ov.py (même habillage que les vidéos de la routine). Son : voix de Roger
(roger_tts, réglage « plus fluide »), bruitages et musique de moteur/aud.py, musique baissée sous la voix, puis
normalisation en deux passes (moteur/loudfix.py).
Usage : python3 compose_frotte.py <dossier_images> <voix.wav> <sortie.mp4>"""
import sys, os, json, math, subprocess, tempfile
import numpy as np
from PIL import Image, ImageDraw
ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(ICI, "..", "moteur")); sys.path.insert(0, os.path.join(ICI, "moteur")); sys.path.insert(0, os.path.join(ICI, "clou"))
import ov, aud
from w_clou import WORDS, VEND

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


MERGE = [(("oui", "ou", "non", "?"), "OUI OU NON ?"), (("à", "grands", "coups."), "À GRANDS COUPS."), (("pince", "à", "linge."), "PINCE À LINGE.")]
HL = {"ARRÊTE", "CLOU !", "PINCE À LINGE.", "MILIEU,", "BOUT.", "LOIN", "MARTEAU.", "DOUX,", "DEBOUT.", "RATES,", "PINCE,", "POUCE.",
      "RETIRES", "À GRANDS COUPS.", "FLEUR.", "DOIGT,", "OUI OU NON ?", "HEIN ?"}
SUBS = build_subs(WORDS, MERGE)
T_PRENDS, T_PINCES, T_TIENS, T_LA, T_DOIGTS = K("Prends"), K("pinces"), K("tiens"), K("là"), K("doigts")
T_PREMIER, T_DOUX, T_SI, T_POUCE, T_APRES, T_RETIRES, T_FINIS, T_BON = (K("Premier"), K("doux"), K("si"), K("pouce"),
                                                                       K("Après"), K("retires"), K("finis"), K("Bon"))
T_MALIN, T_TROIS, T_FLEUR, T_OUI = K("Malin"), K("Trois"), K("fleur"), K("Oui")
COUPES = [T_PRENDS, T_PINCES, T_LA, T_PREMIER, T_SI, T_APRES, T_BON]
PILL_Y, SUB_Y = 1600, 1420


def habiller(img, f, info):
    t = f / FPS; tv = t - OFF; p = info["points"]
    if tv < T_PRENDS:
        ov.paste(img, ov.text_img("ARRÊTE DE TENIR", 100, ov.WHITE), W / 2, 250, scale=ov.pop(t - 0.05))
        ov.paste(img, ov.text_img("CE CLOU !", 120, ov.YEL), W / 2, 385, scale=ov.pop(t - 0.3))
        d = p["doigts"]
        if d[2] > 0 and tv > 0.3:
            ov.ring(img, d[0], d[1], 150, 120, at(tv, 0.3, 0.7), HOT, 12)
    elif tv < T_PINCES:
        ov.paste(img, ov.text_img("UNE PINCE À LINGE", 104, ov.YEL), W / 2, 330, scale=ov.pop(tv - T_PRENDS, 0.2))
    elif tv < T_LA:
        ov.paste(img, ov.pill("LE CLOU AU MILIEU", 56, ov.ORANGE), W / 2, PILL_Y, scale=ov.pop(tv - T_PINCES))
        if tv >= T_TIENS - 0.1:
            m = p["main_pince"]
            if m[2] > 0:
                ov.ring(img, m[0], m[1], 140, 120, at(tv, T_TIENS - 0.1, T_TIENS + 0.3), ov.YEL, 10)
            ov.paste(img, ov.pill("TU TIENS LE BOUT", 56, DARK), W / 2, 330, scale=ov.pop(tv - T_TIENS + 0.1))
    elif tv < T_PREMIER:
        m, h = p["main_pince"], p["marteau"]
        if m[2] > 0 and h[2] > 0 and tv >= T_DOIGTS - 0.2:
            ov.arrow(img, [(h[0], h[1] + 60), (m[0], m[1] - 60)], at(tv, T_DOIGTS - 0.2, T_DOIGTS + 0.3), ov.YEL)
        ov.paste(img, ov.pill("DOIGTS LOIN DU MARTEAU", 54, GRN), W / 2, PILL_Y, scale=ov.pop(tv - T_LA))
        if tv >= T_DOIGTS:
            ov.paste(img, ov.check_icon(70), W / 2, 330, scale=ov.pop(tv - T_DOIGTS, 0.2))
    elif tv < T_SI:
        ov.paste(img, ov.pill("1er COUP : TOUT DOUX", 56, ov.ORANGE), W / 2, 330, scale=ov.pop(tv - T_PREMIER))
        if tv >= T_DOUX + 0.3:
            ov.paste(img, ov.pill("IL TIENT DEBOUT", 56, GRN), W / 2, PILL_Y, scale=ov.pop(tv - T_DOUX - 0.3))
    elif tv < T_APRES:
        t_rate = T_SI + 0.55
        if tv >= t_rate:
            ov.paste(img, ov.text_img("PAF !", 150, ov.YEL), W / 2, 360, scale=ov.pop(tv - t_rate, 0.15))
        if tv >= T_POUCE - 0.2:
            ov.paste(img, ov.pill("LA PINCE PREND, PAS TON POUCE", 50, GRN), W / 2, PILL_Y, scale=ov.pop(tv - T_POUCE + 0.2))
        if tv >= T_MALIN - 0.1:
            ov.paste(img, ov.check_icon(70), W / 2 + 330, 360, scale=ov.pop(tv - T_MALIN + 0.1, 0.2))
    elif tv < T_BON:
        if tv < T_FINIS:
            ov.paste(img, ov.pill("TU RETIRES LA PINCE", 56, DARK), W / 2, 330, scale=ov.pop(tv - T_APRES))
        else:
            ov.paste(img, ov.pill("À GRANDS COUPS", 60, ov.ORANGE), W / 2, 330, scale=ov.pop(tv - T_FINIS))
        if tv >= T_FLEUR - 0.3:
            ov.paste(img, ov.pill("À FLEUR, ZÉRO BOBO", 58, GRN), W / 2, PILL_Y, scale=ov.pop(tv - T_FLEUR + 0.3))
            c = p["tete_clou"]
            if c[2] > 0:
                ov.ring(img, c[0], c[1], 110, 70, at(tv, T_FLEUR - 0.3, T_FLEUR + 0.2), ov.YEL, 10)
    else:
        ov.paste(img, ov.text_img("UN COUP SUR LE DOIGT ?", 84, ov.WHITE), W / 2, 250, scale=ov.pop(tv - T_BON))
        ov.paste(img, ov.text_img("OUI OU NON ?", 110, ov.YEL), W / 2, 375, scale=ov.pop(tv - T_BON - 0.3))
        if tv >= T_OUI - 0.2:
            ov.paste(img, ov.pill("DIS-LE EN COMMENTAIRE", 54, ov.ORANGE), W / 2, PILL_Y, scale=ov.pop(tv - T_OUI + 0.2))
    sy = 1080 if (T_PRENDS <= tv < T_PINCES or tv >= T_BON) else SUB_Y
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
    P(aud.thud(0.25, 140), -0.3 + 0.55 * 0.75, 0.25); P(aud.thud(0.25, 140), -0.3 + 0.55 * 1.75, 0.25)   # les deux frappes de l'accroche
    P(aud.beep(0.12, 500), 0.1, 0.35)
    P(aud.ding(), T_PRENDS + 0.2, 0.5); P(aud.pop(), T_PINCES + 0.6, 0.45); P(aud.pop(), T_TIENS, 0.4)
    P(aud.pop(), T_LA, 0.4); P(aud.ding(), T_DOIGTS, 0.5)
    P(aud.tick(), T_DOUX, 0.6)
    P(aud.clunk(), T_SI + 0.55, 0.35); P(aud.ding(), T_MALIN, 0.5)
    P(aud.pop(), T_RETIRES + 0.2, 0.4)
    for k in range(5):
        P(aud.thud(0.25, 130), T_FINIS - 0.1 + 0.45 * k + 0.45 * 0.75, 0.28)
    P(aud.ding(), T_FLEUR, 0.6); P(aud.pop(), T_BON, 0.5); P(aud.pop(), T_OUI, 0.6)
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
    tmp = tempfile.mkdtemp(prefix="clou_")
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
