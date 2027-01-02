"""Habillage, son et montage de la vidéo test Blender « Arrête de chauffer le plafond ! » (couvercle sur la casserole, ≈ 27 s).
Textes, pastilles et sous-titres : moteur/ov.py (même habillage que les vidéos de la routine). Son : voix de Roger
(roger_tts, réglage « plus fluide »), bruitages et musique de moteur/aud.py, musique baissée sous la voix, puis
normalisation en deux passes (moteur/loudfix.py).
Usage : python3 compose_couvercle.py <dossier_images> <voix.wav> <sortie.mp4>"""
import sys, os, json, math, subprocess, tempfile
import numpy as np
from PIL import Image, ImageDraw
ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(ICI, "..", "moteur")); sys.path.insert(0, os.path.join(ICI, "moteur")); sys.path.insert(0, os.path.join(ICI, "couvercle"))
import ov, aud
from w_couvercle import WORDS, VEND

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


MERGE = [(("oui", "ou", "non", "?"), "OUI OU NON ?"), (("Oui", "ou", "non", "?"), "OUI OU NON ?"), (("Oui", "ou", "non ?"), "OUI OU NON ?"),
         (("vingt-cinq", "pour", "cent"), "25 %"), (("même", "eau,"), "MÊME EAU,"), (("même", "feu."), "MÊME FEU.")]
HL = {"ARRÊTE", "CHAUFFER", "PLAFOND !", "COUVERCLE", "CASSEROLE.", "MÊME EAU,", "MÊME FEU.", "SANS", "CHALEUR", "S'ENVOLE", "VAPEUR.",
      "REGARDE", "DEDANS.", "BOUT", "AVANT", "25 %", "MOINS,", "L'ADEME.", "SIMPLE", "COUVERCLE ?", "OUI OU NON ?"}
HL |= {h.strip(",.…:;") for h in HL}
SUBS = build_subs(WORDS, MERGE)
T_METS, T_DEUX, T_SANS, T_ET, T_RES = K("Mets"), K("Deux"), K("Sans"), K("Et"), K("Résultat")
T_ET2, T_FR, T_BON, T_OUI = K("Et", 2), K("Franchement"), K("Bon"), K("Oui")
COUPES = [T_METS, T_DEUX, T_SANS, T_ET, T_RES, T_ET2, T_FR, T_BON]
PILL_Y, SUB_Y = 1600, 1420
BLUE = (40, 120, 230)


def vis(p): return p[2] > 0 and -100 < p[0] < W + 100 and -100 < p[1] < H + 100


def fleches(img, x, y, tv, haut=True, col=(232, 64, 52)):
    """Flèches de chaleur : elles montent et s'échappent (haut=True) ou rebondissent sous le couvercle."""
    for k in range(3):
        ph = (tv * 0.9 + k / 3) % 1.0
        dx = (k - 1) * 90
        if haut:
            ov.arrow(img, [(x + dx, y - 20), (x + dx, y - 20 - 380)], ph, col, 16, 230)
        else:
            ov.arrow(img, [(x + dx, y + 60), (x + dx, y - 30)], ph, col, 16, 230)


def chrono(img, u, secs, cx, cy, col):
    if u <= 0: return
    w, h = 300, 150
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([4, 4, w - 4, h - 4], 30, fill=(255, 255, 255, 245), outline=(0, 0, 0, 255), width=6)
    f = ov.font(84); txt = "%d:%02d" % (secs // 60, secs % 60); l, t, r, b = d.textbbox((0, 0), txt, font=f)
    d.text((w / 2 - (r - l) / 2 - l, h / 2 - (b - t) / 2 - t), txt, font=f, fill=col)
    ov.paste(img, im, cx, cy, scale=ov.pop(u, 0.18))


def habiller(img, f, info):
    t = f / FPS; tv = t - OFF; p = info["points"]; q0 = p["cas0"]; q1 = p["cas1"]
    if tv < T_METS:
        ov.paste(img, ov.text_img("ARRÊTE DE CHAUFFER", 100, ov.WHITE), W / 2, 250, scale=ov.pop(t - 0.05))
        ov.paste(img, ov.text_img("LE PLAFOND !", 120, ov.YEL), W / 2, 385, scale=ov.pop(t - 0.3))
        if vis(q1) and tv > 0.2: fleches(img, q1[0], q1[1], tv, True)
    elif tv < T_DEUX:
        tc = K("couvercle") - 0.2
        if tv >= tc: ov.paste(img, ov.text_img("UN COUVERCLE !", 110, ov.YEL), W / 2, 300, scale=ov.pop(tv - tc, 0.2))
    elif tv < T_SANS:
        ov.paste(img, ov.pill("MÊME EAU, MÊME FEU", 62, DARK), W / 2, 330, scale=ov.pop(tv - T_DEUX))
        if vis(q0): ov.paste(img, ov.pill("SANS", 50, HOT), q0[0], q0[1] - 150, scale=ov.pop(tv - T_DEUX - 0.3))
        if vis(q1): ov.paste(img, ov.pill("AVEC", 50, GRN), q1[0], q1[1] - 150, scale=ov.pop(tv - T_DEUX - 0.5))
    elif tv < T_ET:
        ov.paste(img, ov.pill("SANS COUVERCLE", 62, HOT), W / 2, 330, scale=ov.pop(tv - T_SANS))
        if vis(q0): fleches(img, q0[0], q0[1], tv, True)
        tv_ = K("vapeur") - 0.4
        if tv >= tv_: ov.paste(img, ov.pill("LA CHALEUR PART AVEC LA VAPEUR", 48, DARK), W / 2, PILL_Y, scale=ov.pop(tv - tv_))
    elif tv < T_RES:
        ov.paste(img, ov.pill("ET LÀ, REGARDE…", 60, DARK), W / 2, 330, scale=ov.pop(tv - T_ET))
        if vis(q1): fleches(img, q1[0], q1[1], tv, False, (255, 150, 40))
        td = K("dedans") - 0.4
        if tv >= td: ov.paste(img, ov.pill("LA CHALEUR RESTE DEDANS", 54, GRN), W / 2, PILL_Y, scale=ov.pop(tv - td))
    elif tv < T_ET2:
        ov.paste(img, ov.text_img("ELLE BOUT AVANT L'AUTRE !", 86, ov.YEL), W / 2, 300, scale=ov.pop(tv - T_RES, 0.2))
        u = at(tv, T_RES, T_ET2)
        if vis(q1) and u > 0.15:
            ov.paste(img, ov.pill("ÇA BOUT !", 56, GRN), q1[0], q1[1] - 240, scale=ov.pop(u - 0.15, 0.05))
            ov.paste(img, ov.check_icon(56), q1[0] + 150, q1[1] - 330, scale=ov.pop(u - 0.2, 0.05))
        if vis(q0) and u > 0.35:
            ov.paste(img, ov.pill("PAS ENCORE…", 50, HOT), q0[0], q0[1] - 240, scale=ov.pop(u - 0.35, 0.05))
    elif tv < T_FR:
        tp = K("vingt-cinq") - 0.3
        if tv >= tp: ov.paste(img, ov.text_img("JUSQU'À -25 %", 120, ov.YEL), W / 2, 300, scale=ov.pop(tv - tp, 0.2))
        ta = K("l'ADEME") - 0.4 if any(w[0].startswith("l'ADEME") for w in WORDS) else tp + 1.5
        if tv >= ta: ov.paste(img, ov.pill("D'ÉNERGIE À LA CUISSON (ADEME)", 48, DARK), W / 2, 450, scale=ov.pop(tv - ta))
    elif tv < T_BON:
        ts = K("simple") - 0.3
        if tv >= ts: ov.paste(img, ov.pill("LE GESTE LE PLUS SIMPLE", 60, GRN), W / 2, 330, scale=ov.pop(tv - ts))
    else:
        ov.paste(img, ov.text_img("TU LE METS, TON COUVERCLE ?", 72, ov.WHITE), W / 2, 250, scale=ov.pop(tv - T_BON))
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
    P(aud.hiss(max(0.6, T_METS)), 0.0, 0.25)
    P(aud.clunk(), T_METS + 0.85, 0.6); P(aud.pop(), K("couvercle") - 0.2, 0.4)
    P(aud.pop(), T_DEUX + 0.3, 0.4); P(aud.pop(), T_DEUX + 0.5, 0.4)
    P(aud.hiss(max(0.6, T_ET - T_SANS)), T_SANS, 0.25)
    k = 0
    while T_ET + k * 0.27 < T_RES:
        P(aud.tick(), T_ET + k * 0.27, 0.2); k += 1
    for k in range(8): P(aud.tick(), T_RES + 0.35 * k, 0.35)
    P(aud.ding(), T_RES + 0.55 * (T_ET2 - T_RES), 0.6)
    P(aud.pop(), K("vingt-cinq") - 0.3, 0.5); P(aud.pop(), K("simple") - 0.3, 0.45)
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
    tmp = tempfile.mkdtemp(prefix="couvercle_")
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
