"""Habillage, son et montage de la vidéo test Blender « Arrête de frotter tes verres ! » (verres ternis, vinaigre blanc tiède, ≈ 28 s).
Textes, pastilles et sous-titres : moteur/ov.py (même habillage que les vidéos de la routine). Son : voix de Roger
(roger_tts, réglage « plus fluide »), bruitages et musique de moteur/aud.py, musique baissée sous la voix, puis
normalisation en deux passes (moteur/loudfix.py).
Usage : python3 compose_cadre.py <dossier_images> <voix.wav> <sortie.mp4>"""
import sys, os, json, math, subprocess, tempfile
import numpy as np
from PIL import Image, ImageDraw
ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(ICI, "..", "moteur")); sys.path.insert(0, os.path.join(ICI, "moteur")); sys.path.insert(0, os.path.join(ICI, "verres"))
import ov, aud
from w_verres import WORDS, VEND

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


MERGE = [(("oui", "ou", "non", "?"), "OUI OU NON ?"), (("Oui", "ou", "non", "?"), "OUI OU NON ?"), (("vinaigre", "blanc", "tiède,"), "VINAIGRE BLANC TIÈDE"),
         (("dix", "minutes."), "10 MINUTES.")]
HL = {"ARRÊTE", "FROTTER", "VERRES !", "VOILE", "BLANC,", "CALCAIRE.", "VINAIGRE BLANC TIÈDE", "BASSINE.", "PLONGES", "10 MINUTES.", "SEUL,",
      "FROTTER.", "DISSOUT", "FORCER.", "RINCES", "CLAIRE,", "TORCHON", "PELUCHE", "BRILLENT", "RÉVEILLON !", "RESTE,", "USÉ.", "TERNES ?", "OUI OU NON ?"}
SUBS = build_subs(WORDS, MERGE)
T_CE, T_PRENDS, T_PLONGES, T_ET, T_LE = K("Ce"), K("Prends"), K("Tu"), K("Et"), K("Le")
T_RINCES, T_BRILLENT, T_SI, T_Q, T_OUI = K("Tu", 2), K("Et", 2), K("Si"), K("Et", 3), K("Oui")
COUPES = [T_CE, T_PRENDS, T_PLONGES, T_ET, T_LE, T_RINCES, T_BRILLENT, T_SI, T_Q]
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
    t = f / FPS; tv = t - OFF; p = info["points"]
    if tv < T_CE:
        ov.paste(img, ov.text_img("ARRÊTE DE FROTTER", 100, ov.WHITE), W / 2, 250, scale=ov.pop(t - 0.05))
        ov.paste(img, ov.text_img("TES VERRES !", 120, ov.YEL), W / 2, 385, scale=ov.pop(t - 0.3))
        q = p["verre0"]
        if vis(q) and tv > 0.3: ov.ring(img, q[0], q[1] + 60, 260, 380, at(tv, 0.3, 0.7), HOT, 12)
    elif tv < T_PRENDS:
        ov.paste(img, ov.pill("CE VOILE BLANC…", 60, DARK), W / 2, 330, scale=ov.pop(tv - T_CE))
        tc = K("calcaire") - 0.3
        if tv >= tc: ov.paste(img, ov.pill("= DU CALCAIRE", 64, ov.ORANGE), W / 2, PILL_Y, scale=ov.pop(tv - tc))
    elif tv < T_PLONGES:
        ov.paste(img, ov.text_img("VINAIGRE BLANC", 104, ov.WHITE), W / 2, 250, scale=ov.pop(tv - T_PRENDS, 0.2))
        ov.paste(img, ov.text_img("TIÈDE", 120, ov.YEL), W / 2, 375, scale=ov.pop(tv - T_PRENDS - 0.2, 0.2))
        tb = K("bassine") - 0.3
        if tv >= tb: ov.paste(img, ov.pill("DANS UNE BASSINE", 58, BLUE), W / 2, PILL_Y, scale=ov.pop(tv - tb))
    elif tv < T_ET:
        ov.paste(img, ov.pill("TU PLONGES TES VERRES", 58, DARK), W / 2, 330, scale=ov.pop(tv - T_PLONGES))
        td = K("dix") - 0.3
        if tv >= td: chrono(img, at(tv, td, td + 0.3), at(tv, td, T_ET), cy=1640)
    elif tv < T_LE:
        ov.paste(img, ov.pill("ET LÀ, REGARDE…", 58, DARK), W / 2, 330, scale=ov.pop(tv - T_ET))
        ts = K("seul") - 0.4
        q = p["verre1"]
        if tv >= ts:
            ov.paste(img, ov.pill("LE VOILE PART TOUT SEUL", 56, GRN), W / 2, PILL_Y, scale=ov.pop(tv - ts))
            if vis(q):
                for k, (dx, dy) in enumerate(((-120, -80), (110, 20), (-60, 160))):
                    etincelle(img, q[0] + dx, q[1] + dy, 40, abs(math.sin((tv - ts) * 5 + k)))
        tf = K("frotter", 2) - 0.2
        if tv >= tf: ov.paste(img, ov.pill("SANS FROTTER", 54, ov.ORANGE), W / 2, PILL_Y + 130, scale=ov.pop(tv - tf))
    elif tv < T_RINCES:
        td = K("dissout") - 0.3
        if tv >= td: ov.paste(img, ov.pill("LE VINAIGRE DISSOUT LE CALCAIRE", 46, ov.ORANGE), W / 2, 330, scale=ov.pop(tv - td))
        tf = K("forcer") - 0.4
        if tv >= tf: ov.paste(img, ov.pill("PAS BESOIN DE FORCER", 56, GRN), W / 2, PILL_Y, scale=ov.pop(tv - tf))
    elif tv < T_BRILLENT:
        ov.paste(img, ov.pill("RINCE À L'EAU CLAIRE", 58, BLUE), W / 2, 330, scale=ov.pop(tv - T_RINCES))
        tt = K("torchon") - 0.3
        if tv >= tt: ov.paste(img, ov.pill("TORCHON QUI NE PELUCHE PAS", 52, ov.ORANGE), W / 2, PILL_Y, scale=ov.pop(tv - tt))
    elif tv < T_SI:
        ov.paste(img, ov.text_img("ILS BRILLENT !", 120, ov.YEL), W / 2, 280, scale=ov.pop(tv - T_BRILLENT, 0.2))
        tr = K("réveillon") - 0.3
        if tv >= tr: ov.paste(img, ov.pill("PRÊTS POUR LE RÉVEILLON", 54, GRN), W / 2, PILL_Y, scale=ov.pop(tv - tr))
        for j, k in enumerate(("verre0", "verre1", "verre2")):
            q = p[k]
            if vis(q):
                for i, (dx, dy) in enumerate(((-70, -60), (60, 30))):
                    etincelle(img, q[0] + dx, q[1] + dy, 34, abs(math.sin((tv - T_BRILLENT) * 4 + j * 1.3 + i * 2)))
    elif tv < T_Q:
        ov.paste(img, ov.pill("SI LE VOILE RESTE…", 58, DARK), W / 2, 330, scale=ov.pop(tv - T_SI))
        q0, q1 = p["verre0"], p["use"]
        if vis(q0): ov.paste(img, ov.check_icon(60), q0[0], q0[1] - 260, scale=ov.pop(tv - T_SI - 0.2))
        tu = K("usé") - 0.3
        if vis(q1) and tv >= tu: ov.paste(img, ov.cross_icon(60), q1[0], q1[1] - 260, scale=ov.pop(tv - tu))
        if tv >= tu: ov.paste(img, ov.pill("= VERRE USÉ (PAS DU CALCAIRE)", 48, HOT), W / 2, PILL_Y, scale=ov.pop(tv - tu))
    else:
        ov.paste(img, ov.text_img("TES VERRES SONT TERNES ?", 80, ov.WHITE), W / 2, 250, scale=ov.pop(tv - T_Q))
        ov.paste(img, ov.text_img("OUI OU NON ?", 110, ov.YEL), W / 2, 375, scale=ov.pop(tv - T_Q - 0.3))
        if tv >= T_OUI - 0.2:
            ov.paste(img, ov.pill("DIS-LE EN COMMENTAIRE", 54, ov.ORANGE), W / 2, PILL_Y, scale=ov.pop(tv - T_OUI + 0.2))
    sy = 1080 if (T_PRENDS <= tv < T_PLONGES or T_LE <= tv < T_RINCES) else (1320 if tv >= T_Q else SUB_Y)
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
    for k in range(int(max(1, T_CE) / 0.18)): P(aud.tick(), 0.05 + 0.18 * k, 0.25)
    P(aud.pop(), T_CE + 0.2, 0.4); P(aud.pop(), K("calcaire"), 0.45)
    P(aud.ding(), T_PRENDS + 0.2, 0.45); P(aud.pop(), K("bassine"), 0.4)
    for k in range(3): P(aud.clunk(), T_PLONGES + 0.8 + 0.35 * k, 0.3)
    for k in range(6): P(aud.tick(), K("dix") + 0.15 * k, 0.45)
    P(aud.ding(), K("seul"), 0.6); P(aud.pop(), K("frotter", 2), 0.4)
    P(aud.pop(), K("dissout"), 0.4); P(aud.pop(), K("forcer"), 0.4)
    P(aud.whoosh(0.4), T_RINCES + 0.1, 0.3); P(aud.pop(), K("torchon"), 0.4)
    P(aud.ding(), T_BRILLENT + 0.2, 0.6); P(aud.ding(), K("réveillon"), 0.45)
    P(aud.pop(), T_SI, 0.4); P(aud.pop(), K("usé"), 0.45)
    P(aud.pop(), T_Q, 0.5); P(aud.pop(), T_OUI, 0.6)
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
    tmp = tempfile.mkdtemp(prefix="verres_")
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
