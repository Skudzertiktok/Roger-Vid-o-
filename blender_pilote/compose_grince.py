"""Habillage et montage du pilote Blender : mêmes textes, pastilles et sous-titres que la vidéo du 18 déc.
(fonctions de moteur/ov.py), ondes du grincement et cercles placés sur les gonds (points 2D exportés par Blender),
puis encodage avec le son de la vidéo d'origine.
Usage : python3 compose_grince.py <dossier_images> <video_origine.mp4> <sortie.mp4> [comparaison.mp4]"""
import sys, os, json, math, subprocess
from PIL import Image, ImageDraw
ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(ICI, "moteur"))
import ov
from w_grince import WORDS

DOSSIER, ORIGINE, SORTIE = sys.argv[1], sys.argv[2], sys.argv[3]
COMPARAISON = sys.argv[4] if len(sys.argv) > 4 else None
W, H, FPS, OFF = 1080, 1920, 30, 0.3
BLUE = (40, 120, 230); HOT = (232, 64, 52); DARK = (30, 30, 40); GRN = (40, 160, 80)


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


MERGE = [(("cinq", "minutes,"), "5 MINUTES,"), (("trois", "gestes,"), "3 GESTES,"), (("dix", "fois."), "10 FOIS.")]
HL = {"GRINCE", "NUIT ?", "5 MINUTES,", "3 GESTES,", "DERNIER,", "PERSONNE", "GOND.", "HAUT,", "BAS ?"}
SUBS = build_subs(WORDS, MERGE)
T_REG, T_APP, T_TROIS, T_DER = K("Réglé"), K("appeler"), K("Trois"), K("dernier")
T_P1, T_OUV, T_HAUT, T_BAS, T_P2 = K("Premier"), K("ouvres"), K("haut"), K("bas"), K("Deuxième")


def ondes(img, x, y, tv, amt):
    """Ondes jaunes autour d'un gond qui grince (comme creak_waves de ep_grince.py)."""
    if amt <= 0.02:
        return
    lay = Image.new('RGBA', img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    for k in range(3):
        ph = (tv * 1.6 + k / 3) % 1.0; r = 40 + 150 * ph; a = int(255 * amt * (1 - ph))
        d.arc([x - r, y - r, x + r, y + r], -50, 50, fill=(255, 210, 31, a), width=12)
        d.arc([x - r, y - r, x + r, y + r], 130, 230, fill=(255, 210, 31, a), width=12)
    img.alpha_composite(lay)


def habiller(img, f, info):
    t = f / FPS; tv = t - OFF
    gh, gb = info["gonds"][1], info["gonds"][0]          # gond du haut, gond du bas (x, y, profondeur)
    plan = info["plan"]
    if plan == "A":
        a = abs(math.sin((tv + OFF) * 1.9))
        ondes(img, gh[0], gh[1], tv, a)
    if tv < T_TROIS:
        if tv >= T_REG - 0.1:
            ov.paste(img, ov.pill("RÉGLÉ EN 5 MINUTES", 58, GRN), W / 2, 1500, scale=ov.pop(tv - T_REG + 0.1))
        if tv >= T_APP - 0.1:
            ov.paste(img, ov.pill("SANS APPELER PERSONNE", 48, DARK), W / 2, 1620, scale=ov.pop(tv - T_APP + 0.1))
        out = at(tv, T_TROIS - 0.2, T_TROIS)
        ov.paste(img, ov.text_img("TA PORTE GRINCE", 100, ov.WHITE), W / 2, 250, scale=ov.pop(t - 0.05) * (1 - out))
        ov.paste(img, ov.text_img("LA NUIT ?", 100, ov.YEL), W / 2, 380, scale=ov.pop(t - 0.45) * (1 - out))
    elif tv < T_P1:
        ov.paste(img, ov.text_img("3 GESTES", 130, ov.YEL), W / 2, 330, scale=ov.pop(tv - T_TROIS, 0.2))
        if tv >= T_DER - 0.2:
            ov.paste(img, ov.pill("LE 3e : PRESQUE PERSONNE N'OSE", 48, HOT), W / 2, 1500, scale=ov.pop(tv - T_DER + 0.2))
    else:
        ov.paste(img, ov.pill("1 · TROUVE LE BON GOND", 58, ov.ORANGE), W / 2, 1600, scale=ov.pop(tv - T_P1))
        g = gh if tv < T_BAS else gb
        ondes(img, g[0], g[1], tv, 0.8 * at(tv, T_OUV, T_OUV + 0.3))
        if tv >= T_HAUT - 0.2 and gh[2] > 0:
            ov.ring(img, gh[0], gh[1], 90, 120, at(tv, T_HAUT - 0.2, T_HAUT + 0.3), ov.YEL, 10)
            ov.paste(img, ov.pill("EN HAUT ?", 46, DARK), gh[0] + 230, gh[1], scale=ov.pop(tv - T_HAUT + 0.2))
        if tv >= T_BAS - 0.2 and gb[2] > 0:
            ov.ring(img, gb[0], gb[1], 90, 120, at(tv, T_BAS - 0.2, T_BAS + 0.3), ov.YEL, 10)
            ov.paste(img, ov.pill("EN BAS ?", 46, DARK), gb[0] + 230, gb[1], scale=ov.pop(tv - T_BAS + 0.2))
    for w, s, e in SUBS:
        if s <= tv < e:
            col = ov.YEL if w in HL else ov.WHITE
            ov.paste(img, ov.text_img(w, 118 if len(w) < 11 else 96, col), W / 2, 1080, scale=ov.pop(tv - s, 0.1))
            break
    ov.vignette(img, 0.3)


def main():
    infos = json.load(open(os.path.join(DOSSIER, "images.json")))
    images = sorted(int(k) for k in infos)
    duree = (images[-1] + 1) / FPS
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
           "-ss", "0", "-t", f"{duree:.3f}", "-i", ORIGINE, "-map", "0:v", "-map", "1:a",
           "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k",
           "-movflags", "+faststart", "-shortest", SORTIE]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for f in images:
        img = Image.open(os.path.join(DOSSIER, f"f_{f:05d}.png")).convert("RGB").resize((W, H), Image.LANCZOS).convert("RGBA")
        habiller(img, f, infos[str(f)])
        p.stdin.write(img.convert("RGB").tobytes())
    p.stdin.close(); p.wait()
    print("vidéo :", SORTIE, f"({duree:.1f} s)")
    if COMPARAISON:
        filtre = ("[0:v]scale=540:960,drawbox=x=0:y=0:w=540:h=70:color=black@0.6:t=fill,"
                  "drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf:text='ACTUEL':x=(w-tw)/2:y=18:fontsize=36:fontcolor=white[a];"
                  "[1:v]scale=540:960,drawbox=x=0:y=0:w=540:h=70:color=black@0.6:t=fill,"
                  "drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf:text='BLENDER':x=(w-tw)/2:y=18:fontsize=36:fontcolor=yellow[b];"
                  "[a][b]hstack=inputs=2[v]")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-t", f"{duree:.3f}", "-i", ORIGINE, "-i", SORTIE, "-filter_complex", filtre,
                        "-map", "[v]", "-map", "1:a", "-c:v", "libx264", "-crf", "21", "-pix_fmt", "yuv420p", "-c:a", "aac",
                        "-b:a", "128k", "-movflags", "+faststart", COMPARAISON], check=True)
        print("comparaison :", COMPARAISON)


main()
