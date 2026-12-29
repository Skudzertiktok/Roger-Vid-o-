"""Habillage, son et montage de la vidéo test Blender « Arrête de frotter ta paroi ! » (≈ 28 s).
Textes, pastilles et sous-titres : moteur/ov.py (même habillage que les vidéos de la routine). Son : voix de Roger
(roger_tts, réglage « plus fluide »), bruitages et musique de moteur/aud.py, musique baissée sous la voix, puis
normalisation en deux passes (moteur/loudfix.py).
Usage : python3 compose_douche.py <dossier_images> <voix.wav> <sortie.mp4>"""
import sys, os, json, math, subprocess, tempfile
import numpy as np
from PIL import Image, ImageDraw
ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(ICI, "..", "moteur")); sys.path.insert(0, os.path.join(ICI, "moteur")); sys.path.insert(0, os.path.join(ICI, "douche"))
import ov, aud
from w_douche import WORDS, VEND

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


MERGE = [(("oui", "ou", "non", "?"), "OUI OU NON ?"), (("vinaigre", "blanc."), "VINAIGRE BLANC."), (("un", "quart", "d'heure,"), "UN QUART D'HEURE,")]
HL = {"ARRÊTE", "PAROI !", "VINAIGRE BLANC.", "CHAUDE,", "VAPORISES", "FONDRE.", "UN QUART D'HEURE,", "DISSOUT", "CALCAIRE.", "ABÎME",
      "DOUCE,", "BRILLE.", "RACLETTE", "TRACE.", "BLANCHE,", "OUI OU NON ?"}
SUBS = build_subs(WORDS, MERGE)
T_PRENDS, T_MOITIE, T_VAPO, T_LA, T_LAISSES, T_DISSOUT = K("Prends"), K("Moitié"), K("vaporises"), K("là"), K("laisses"), K("dissout")
T_FROTTER, T_UN, T_RINCES, T_BRILLE, T_APRES, T_RACLETTE, T_BON = (K("Frotter", 2), K("Un", 2), K("rinces"), K("brille"), K("après"),
                                                                   K("raclette"), K("Bon"))
T_MOITIE2, T_RAYE, T_PLUS, T_OUI = K("moitié", 2), K("abîme"), K("plus"), K("Oui")
COUPES = [T_PRENDS, T_MOITIE, T_LA, T_LAISSES, T_FROTTER, T_UN, T_APRES, T_BON]
PILL_Y, SUB_Y = 1600, 1420


def reflet(img, p, u):
    """Éclat de lumière qui traverse la vitre (preuve « ça brille »), découpé dans le quadrilatère de la paroi."""
    if u <= 0 or u >= 1:
        return
    quad = [tuple(p[k][:2]) for k in ("v_hg", "v_hd", "v_bd", "v_bg")]
    xs = [q[0] for q in quad]; ys = [q[1] for q in quad]
    x0, x1 = min(xs), max(xs); y0, y1 = min(ys), max(ys)
    m = Image.new("L", (W, H), 0); ImageDraw.Draw(m).polygon(quad, fill=255)
    b = Image.new("L", (W, H), 0); d = ImageDraw.Draw(b)
    cx = x0 - 400 + (x1 - x0 + 800) * u
    for larg, a in ((140, 70), (60, 150)):
        d.polygon([(cx - larg, y1), (cx + larg, y1), (cx + larg + 500, y0), (cx - larg + 500, y0)], fill=a)
    from PIL import ImageChops
    b = ImageChops.multiply(b, m)
    blanc = Image.new("RGBA", (W, H), (255, 255, 255, 0)); blanc.putalpha(b)
    img.alpha_composite(blanc)


def habiller(img, f, info):
    t = f / FPS; tv = t - OFF; p = info["points"]
    if tv < T_PRENDS:
        ov.paste(img, ov.text_img("ARRÊTE", 120, ov.WHITE), W / 2, 250, scale=ov.pop(t - 0.05))
        ov.paste(img, ov.text_img("DE FROTTER !", 112, ov.YEL), W / 2, 385, scale=ov.pop(t - 0.3))
        e = p["eponge"]
        if e[2] > 0 and tv > 0.3:
            ov.ring(img, e[0], e[1], 170, 130, at(tv, 0.3, 0.7), HOT, 12)
    elif tv < T_MOITIE:
        ov.paste(img, ov.text_img("DU VINAIGRE BLANC", 98, ov.YEL), W / 2, 330, scale=ov.pop(tv - T_PRENDS, 0.2))
    elif tv < T_LA:
        ov.paste(img, ov.pill("MOITIÉ VINAIGRE", 58, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_MOITIE))
        if tv >= T_MOITIE2 - 0.1:
            ov.paste(img, ov.pill("MOITIÉ EAU CHAUDE", 58, HOT), W / 2, 410, scale=ov.pop(tv - T_MOITIE2 + 0.1))
        if tv >= T_VAPO:
            ov.paste(img, ov.pill("TOUTE LA VITRE", 56, DARK), W / 2, PILL_Y, scale=ov.pop(tv - T_VAPO))
    elif tv < T_LAISSES:
        ov.paste(img, ov.text_img("ÇA FOND…", 130, ov.YEL), W / 2, 330, scale=ov.pop(tv - T_LA, 0.2))
    elif tv < T_FROTTER:
        ov.paste(img, ov.pill("15 MIN, SANS TOUCHER", 56, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_LAISSES))
        mins = int(15 * at(tv, T_LAISSES + 0.3, T_DISSOUT))
        ov.paste(img, ov.text_img(f"{mins:02d}:00", 110, ov.WHITE), W / 2, 430, scale=ov.pop(tv - T_LAISSES - 0.2))
        if tv >= T_DISSOUT - 0.2:
            ov.paste(img, ov.pill("LE VINAIGRE DISSOUT LE CALCAIRE", 48, GRN), W / 2, PILL_Y, scale=ov.pop(tv - T_DISSOUT + 0.2))
    elif tv < T_UN:
        ov.paste(img, ov.pill("FROTTER FORT", 60, DARK), W / 2, 300, scale=ov.pop(tv - T_FROTTER))
        if tv >= T_RAYE - 0.1:
            e = p["eponge"]
            ov.paste(img, ov.cross_icon(90), e[0] if e[2] > 0 else W / 2, (e[1] - 210) if e[2] > 0 else 700, scale=ov.pop(tv - T_RAYE + 0.1, 0.2))
            ov.paste(img, ov.pill("ÇA RAYE LE VERRE", 58, HOT), W / 2, PILL_Y, scale=ov.pop(tv - T_RAYE + 0.1))
    elif tv < T_APRES:
        ov.paste(img, ov.pill("ÉPONGE DOUCE", 60, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_UN))
        if tv >= T_RINCES - 0.1:
            ov.paste(img, ov.pill("ON RINCE", 56, DARK), W / 2, 410, scale=ov.pop(tv - T_RINCES + 0.1))
        if tv >= T_BRILLE - 0.25:
            reflet(img, p, at(tv, T_BRILLE - 0.25, T_BRILLE + 0.9))
            ov.paste(img, ov.check_icon(80), W / 2, PILL_Y - 150, scale=ov.pop(tv - T_BRILLE + 0.25, 0.2))
            ov.paste(img, ov.pill("ÇA BRILLE !", 64, GRN), W / 2, PILL_Y, scale=ov.pop(tv - T_BRILLE + 0.25))
    elif tv < T_BON:
        ov.paste(img, ov.pill("APRÈS CHAQUE DOUCHE", 56, DARK), W / 2, 300, scale=ov.pop(tv - T_APRES))
        if tv >= T_RACLETTE - 0.1:
            ov.paste(img, ov.text_img("LA RACLETTE", 110, ov.YEL), W / 2, 420, scale=ov.pop(tv - T_RACLETTE + 0.1))
        if tv >= T_PLUS - 0.1:
            ov.paste(img, ov.pill("PLUS UNE TRACE", 60, GRN), W / 2, PILL_Y, scale=ov.pop(tv - T_PLUS + 0.1))
    else:
        ov.paste(img, ov.text_img("TA PAROI EST BLANCHE ?", 82, ov.WHITE), W / 2, 250, scale=ov.pop(tv - T_BON))
        ov.paste(img, ov.text_img("OUI OU NON ?", 110, ov.YEL), W / 2, 375, scale=ov.pop(tv - T_BON - 0.3))
        if tv >= T_OUI - 0.2:
            ov.paste(img, ov.pill("DIS-LE EN COMMENTAIRE", 54, ov.ORANGE), W / 2, PILL_Y, scale=ov.pop(tv - T_OUI + 0.2))
    sy = 1080 if (T_PRENDS <= tv < T_MOITIE or T_LAISSES <= tv < T_FROTTER or tv >= T_BON) else SUB_Y
    for w, s, e in SUBS:
        if s <= tv < e:
            col = ov.YEL if w in HL else ov.WHITE
            ov.paste(img, ov.text_img(w, 118 if len(w) < 11 else 92, col), W / 2, sy, scale=ov.pop(tv - s, 0.1))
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
    P(aud.hiss(T_PRENDS + 0.3) * 0.5, -0.3, 0.35)              # l'éponge qui frotte
    P(aud.beep(0.12, 500), 0.1, 0.35)
    P(aud.ding(), T_PRENDS + 0.2, 0.5); P(aud.pop(), T_MOITIE, 0.4); P(aud.pop(), T_MOITIE2, 0.4)
    for k in range(5):
        P(aud.hiss(0.25), T_VAPO + 0.5 * k, 0.4)                  # pressions du vaporisateur
    P(aud.riser(1.2), T_LA - 0.2, 0.3)
    for k in range(6):
        P(aud.tick(), T_LAISSES + 0.3 + 0.35 * k, 0.5)
    P(aud.ding(), T_DISSOUT, 0.5)
    P(aud.hiss(T_UN - T_FROTTER) * 0.6, T_FROTTER, 0.35); P(aud.clunk(), T_RAYE, 0.4)
    P(aud.pop(), T_UN, 0.4); P(aud.pop(), T_RINCES, 0.4); P(aud.ding(), T_BRILLE, 0.65); P(aud.plink(), T_BRILLE + 0.3, 0.5)
    P(aud.pop(), T_APRES, 0.4); P(aud.whoosh(0.8), T_RACLETTE, 0.35); P(aud.ding(), T_PLUS, 0.55)
    P(aud.pop(), T_BON, 0.5); P(aud.pop(), T_OUI, 0.6)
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
    tmp = tempfile.mkdtemp(prefix="douche_")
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
