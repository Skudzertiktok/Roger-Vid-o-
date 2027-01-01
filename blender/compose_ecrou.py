"""Habillage, son et montage de la vidéo test Blender « Arrête de forcer ! » (écrou rouillé, dégrippant, ≈ 29 s).
Textes, pastilles et sous-titres : moteur/ov.py (même habillage que les vidéos de la routine). Son : voix de Roger
(roger_tts, réglage « plus fluide »), bruitages et musique de moteur/aud.py, musique baissée sous la voix, puis
normalisation en deux passes (moteur/loudfix.py).
Usage : python3 compose_ecrou.py <dossier_images> <voix.wav> <sortie.mp4>"""
import sys, os, json, math, subprocess, tempfile
import numpy as np
from PIL import Image, ImageDraw
ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(ICI, "..", "moteur")); sys.path.insert(0, os.path.join(ICI, "moteur")); sys.path.insert(0, os.path.join(ICI, "ecrou"))
import ov, aud
from w_ecrou import WORDS, VEND

DOSSIER, VOIX, SORTIE = sys.argv[1], sys.argv[2], sys.argv[3]
W, H, FPS, OFF = 1080, 1920, 30, 0.3
HOT = (232, 64, 52); DARK = (30, 30, 40); GRN = (40, 160, 80)


def K(mot, n=1):
    c = 0
    for w, s, e in WORDS:
        if w.strip(",.…:;?! ") == mot:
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


MERGE = [(("oui", "ou", "non", "?"), "OUI OU NON ?"), (("Oui", "ou", "non", "?"), "OUI OU NON ?"), (("dix", "minutes."), "10 MINUTES."),
         (("coup", "sec."), "COUP SEC."), (("zéro", "effort."), "ZÉRO EFFORT.")]
HL = {"ARRÊTE", "FORCER !", "ARRONDIR", "ÉCROU.", "DÉGRIPPANT.", "GICLÉE,", "FILETAGE.", "10 MINUTES.", "MARTEAU", "CÔTÉS,", "DOUCEMENT.",
      "VIBRER", "ROUILLE,", "S'INFILTRE.", "CLÉ", "CALÉE,", "PINCE,", "COUP SEC.", "HOP,", "DÉBLOQUE !", "ZÉRO EFFORT.", "FOU ?", "OUI OU NON ?"}
HL |= {h.strip(",.…:;") for h in HL}
SUBS = build_subs(WORDS, MERGE)
T_TU, T_PRENDS, T_TU2, T_ET, T_PEND = K("Tu"), K("Prends"), K("Tu", 2), K("Et"), K("Pendant")
T_CA, T_APRES, T_HOP, T_FR, T_BON, T_OUI = K("Ça"), K("Après"), K("Et", 2), K("Franchement"), K("Bon"), K("Oui")
COUPES = [T_TU, T_PRENDS, T_TU2, T_ET, T_PEND, T_CA, T_APRES, T_HOP, T_FR]
PILL_Y, SUB_Y = 1600, 1420
BLUE = (40, 120, 230)


def vis(p): return p[2] > 0 and -100 < p[0] < W + 100 and -100 < p[1] < H + 100


def etincelle(img, x, y, r, a):
    if a <= 0: return
    lay = Image.new("RGBA", img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    pts = [(x, y - r), (x + r * 0.22, y - r * 0.22), (x + r, y), (x + r * 0.22, y + r * 0.22), (x, y + r), (x - r * 0.22, y + r * 0.22), (x - r, y), (x - r * 0.22, y - r * 0.22)]
    d.polygon(pts, fill=(255, 255, 255, int(255 * a))); img.alpha_composite(lay)


def chrono(img, u, frac, cx=540, cy=1600):
    if u <= 0: return
    w, h = 360, 360
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.ellipse([10, 10, w - 10, h - 10], fill=(255, 255, 255, 245), outline=(0, 0, 0, 255), width=8)
    d.pieslice([40, 40, w - 40, h - 40], -90, -90 + 360 * frac, fill=(255, 210, 31, 255))
    f = ov.font(92); txt = "10 MIN"; l, t, r, b = d.textbbox((0, 0), txt, font=f)
    d.text((w / 2 - (r - l) / 2 - l, h / 2 - (b - t) / 2 - t), txt, font=f, fill=(30, 30, 30), stroke_width=6, stroke_fill=(255, 255, 255))
    ov.paste(img, im, cx, cy, scale=ov.pop(u, 0.18))


def habiller(img, f, info):
    t = f / FPS; tv = t - OFF; p = info["points"]; q = p["ecrou"]
    if tv < T_TU:
        ov.paste(img, ov.text_img("ARRÊTE", 120, ov.WHITE), W / 2, 250, scale=ov.pop(t - 0.05))
        ov.paste(img, ov.text_img("DE FORCER !", 120, ov.YEL), W / 2, 385, scale=ov.pop(t - 0.3))
        if vis(q) and tv > 0.3: ov.ring(img, q[0], q[1], 200, 200, at(tv, 0.3, 0.7), HOT, 12)
    elif tv < T_PRENDS:
        ta = K("arrondir") - 0.2
        if tv >= ta: ov.paste(img, ov.pill("TU VAS L'ARRONDIR !", 62, HOT), W / 2, 330, scale=ov.pop(tv - ta))
        if vis(q):
            for k in range(6):
                a = math.pi / 6 + k * math.pi / 3
                ov.paste(img, ov.cross_icon(34), q[0] + 250 * math.cos(a), q[1] + 250 * math.sin(a), scale=ov.pop(tv - ta - 0.08 * k))
    elif tv < T_TU2:
        ov.paste(img, ov.text_img("UN DÉGRIPPANT", 110, ov.YEL), W / 2, 300, scale=ov.pop(tv - T_PRENDS, 0.2))
    elif tv < T_ET:
        ov.paste(img, ov.pill("UNE BONNE GICLÉE", 60, DARK), W / 2, 330, scale=ov.pop(tv - T_TU2))
        tf = K("filetage") - 0.3
        if tv >= tf: ov.paste(img, ov.pill("TOUT AUTOUR DU FILETAGE", 54, ov.ORANGE), W / 2, PILL_Y, scale=ov.pop(tv - tf))
    elif tv < T_PEND:
        ov.paste(img, ov.pill("ET LÀ, TU ATTENDS…", 58, DARK), W / 2, 330, scale=ov.pop(tv - T_ET))
        td = K("dix") - 0.3
        if tv >= td: chrono(img, at(tv, td, td + 0.3), at(tv, td, T_PEND), cy=1640)
        if vis(q):
            for k, (dx, dy) in enumerate(((-150, -110), (140, -40), (-90, 150))):
                etincelle(img, q[0] + dx, q[1] + dy, 40, abs(math.sin((tv - T_ET) * 5 + k)))
    elif tv < T_CA:
        ov.paste(img, ov.pill("PETITS COUPS SUR LES CÔTÉS", 52, DARK), W / 2, 330, scale=ov.pop(tv - T_PEND))
        td = K("doucement") - 0.3
        if tv >= td: ov.paste(img, ov.pill("TOUT DOUCEMENT", 60, GRN), W / 2, PILL_Y, scale=ov.pop(tv - td))
        if vis(q):
            ph = ((tv - T_PEND) * 2.6) % 1.0
            if ph < 0.25: ov.paste(img, ov.text_img("TOC", 90, ov.YEL), q[0] - 160, q[1] - 170, scale=1.0)
    elif tv < T_APRES:
        tv_ = K("vibrer") - 0.3
        if tv >= tv_: ov.paste(img, ov.pill("ÇA FAIT VIBRER LA ROUILLE", 50, ov.ORANGE), W / 2, 330, scale=ov.pop(tv - tv_))
        ti = K("s'infiltre") - 0.4
        if tv >= ti: ov.paste(img, ov.pill("LE PRODUIT S'INFILTRE", 56, GRN), W / 2, PILL_Y, scale=ov.pop(tv - ti))
    elif tv < T_HOP:
        ov.paste(img, ov.pill("CLÉ PLATE BIEN CALÉE", 58, BLUE), W / 2, 330, scale=ov.pop(tv - T_APRES))
        tp = K("pince") - 0.3
        if tv >= tp: ov.paste(img, ov.pill("PAS UNE PINCE !", 58, HOT), W / 2, PILL_Y, scale=ov.pop(tv - tp))
        ts = K("sec") - 0.3
        if tv >= ts: ov.paste(img, ov.text_img("COUP SEC !", 110, ov.YEL), W / 2, 500, scale=ov.pop(tv - ts))
    elif tv < T_FR:
        ov.paste(img, ov.text_img("IL SE DÉBLOQUE !", 110, ov.YEL), W / 2, 300, scale=ov.pop(tv - T_HOP, 0.2))
        if vis(q):
            ov.paste(img, ov.check_icon(70), q[0] + 230, q[1] - 200, scale=ov.pop(tv - T_HOP - 0.3))
            for k, (dx, dy) in enumerate(((-140, -90), (120, 80))):
                etincelle(img, q[0] + dx, q[1] + dy, 36, abs(math.sin((tv - T_HOP) * 4 + k * 2)))
    elif tv < T_BON:
        tz = K("zéro") - 0.2
        if tv >= tz: ov.paste(img, ov.pill("ZÉRO EFFORT", 64, GRN), W / 2, 330, scale=ov.pop(tv - tz))
    else:
        ov.paste(img, ov.text_img("TU FORÇAIS COMME UN FOU ?", 76, ov.WHITE), W / 2, 250, scale=ov.pop(tv - T_BON))
        ov.paste(img, ov.text_img("OUI OU NON ?", 110, ov.YEL), W / 2, 375, scale=ov.pop(tv - T_BON - 0.3))
        if tv >= T_OUI - 0.2:
            ov.paste(img, ov.pill("DIS-LE EN COMMENTAIRE", 54, ov.ORANGE), W / 2, PILL_Y, scale=ov.pop(tv - T_OUI + 0.2))
    roger_plan = info["plan"] in ("C", "G", "J")
    sy = 1080 if roger_plan and tv < T_BON else (1320 if tv >= T_BON else SUB_Y)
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
    for k in range(int(max(1, T_TU) / 0.12)): P(aud.tick(), 0.05 + 0.12 * k, 0.25)
    P(aud.pop(), K("arrondir"), 0.4); P(aud.ding(), T_PRENDS + 0.2, 0.45)
    P(aud.hiss(max(0.6, T_ET - T_TU2 - 0.3)), T_TU2 + 0.3, 0.3)
    for k in range(6): P(aud.tick(), K("dix") + 0.15 * k, 0.45)
    k = 0
    while T_PEND + (k + 0.5) / 2.6 < T_CA:
        P(aud.clunk(), T_PEND + (k + 0.02) / 2.6, 0.35); k += 1
    P(aud.pop(), K("vibrer"), 0.4); P(aud.pop(), K("s'infiltre"), 0.4)
    P(aud.clunk(), T_APRES + 0.5, 0.4); P(aud.pop(), K("pince"), 0.4); P(aud.clunk(), T_HOP - 0.3, 0.7)
    P(aud.ding(), T_HOP + 0.1, 0.6); P(aud.pop(), K("zéro"), 0.45)
    P(aud.pop(), T_BON, 0.5); P(aud.pop(), T_OUI, 0.6)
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
    tmp = tempfile.mkdtemp(prefix="ecrou_")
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
