"""Épisode : « Ton radiateur est sur 5 pour chauffer plus vite ? » — robinet thermostatique : 3 ≈ 20 °C, pièce par pièce, étoile pour aérer, 5 l'été."""
from epcore import *
from ep_rad import radiator, thermostat, env_r, RAD_X, RAD_Y, RAD_Z, RW_, RH_
from w_thermo import WORDS, VEND, M
from kit import make_K, make_talk, face, card
from PIL import ImageDraw

OFF, TAIL = 0.3, 3.0
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("trois", "gestes."), "3 GESTES"), (("vingt", "degrés."), "20 °C"), (("trois", "à", "quatre", "degrés."), "3 À 4 °C"),
         (("cinq", "minutes,"), "5 MINUTES")]
HL = {"CINQ", "ERREUR", "VITE", "LONGTEMPS", "ROGER", "3 GESTES", "THERMOSTATIQUE", "CIRE", "LIQUIDE", "GONFLE", "FERME", "TEMPÉRATURE",
      "UN", "TROIS", "20 °C", "3 À 4 °C", "NOTICE", "DEUX", "SALON", "CHAMBRE", "FRAIS", "L'ÉTOILE", "HORS-GEL", "MALIN", "5 MINUTES",
      "JARDIN", "PRINTEMPS", "GRAND", "BLOQUÉ", "CHALEUR", "GASPILLER", "CHIFFRE ?"}
SUBS = build_subs(WORDS, MERGE)

T_ROGER = K("Roger"); T_CE = K("Ce"); T_UN = K("Un"); T_DEUX = K("Deux", 1); T_TROIS = K("Trois", 2)
T_PRINT = K("printemps") - 0.35; T_LA = K("La"); T_CTA = [w[1] for w in WORDS if w[0] == 'Et'][-1]
HOOK = ("RADIATEUR SUR 5 ?", "ERREUR !", T_ROGER)
CTA = ("ET TOI, TON ROBINET,", "IL EST SUR QUEL CHIFFRE ?", T_CTA)

BLUE = (40, 120, 230); HOT = (232, 64, 52); DARK = (30, 30, 40)
VALVE = np.array((RAD_X - RW_ / 2 - 0.05, RAD_Y + RH_ + 0.05, RAD_Z + 0.02))
WIN = np.array((1.2, 1.2, -2.25))

def salon(warm=0.3, open_win=0.0):
    items = list(room(False)['static']) + radiator(warm=warm) + thermostat()
    # tête thermostatique plus visible (blanche, cannelée) + repère
    head = merge([cylinder(0.045, 0.1, 14, hexc('FBFBF8')).xf(T(0, 0, 0))] +
                 [box(0.012, 0.1, 0.012, hexc('E2E2DE')).xf(ch(Ry(k * PI / 6), T(0.045, 0.005, 0))) for k in range(12)])
    items.append((head, T(VALVE[0], VALVE[1] - 0.03, VALVE[2])))
    if open_win > 0:   # battant de fenêtre entrouvert (vers l'intérieur)
        sash = box(0.46, 0.82, 0.04, hexc('FFFFFF'), base=False, cast=False)
        items.append((sash, ch(T(0.75, 1.585, -2.24), Ry(-1.1 * open_win), T(0.23, 0, 0))))
    return items

def head_dial(img, cx, cy, r, val, col=None, label=True):
    """Tête de robinet vue de face : graduation * 1 2 3 4 5, repère en haut ; val de 0 (*) à 5."""
    lay = Image.new('RGBA', (2 * r + 60, 2 * r + 60), (0, 0, 0, 0)); d = ImageDraw.Draw(lay); c = r + 30
    d.ellipse([c - r - 10, c - r - 10, c + r + 10, c + r + 10], fill=(30, 30, 34, 255))
    d.ellipse([c - r, c - r, c + r, c + r], fill=(250, 250, 247, 255))
    for k in range(24):
        a = math.radians(k * 15); d.line([(c + (r - 8) * math.cos(a), c + (r - 8) * math.sin(a)), (c + (r - 26) * math.cos(a), c + (r - 26) * math.sin(a))], fill=(215, 215, 210, 255), width=6)
    labs = ['*', '1', '2', '3', '4', '5']
    for k, s in enumerate(labs):
        a = math.radians(-90 + (k - val) * 42)
        tx, ty = c + (r - 70) * math.cos(a), c + (r - 70) * math.sin(a)
        f = ov.font(int(r * 0.36) if s != '*' else int(r * 0.5)); l, t, rr, b = d.textbbox((0, 0), s, font=f)
        fill = col if (col and abs(k - val) < 0.3) else (40, 40, 40)
        d.text((tx - (rr - l) / 2 - l, ty - (b - t) / 2 - t + (8 if s == '*' else 0)), s, font=f, fill=fill)
    d.polygon([(c, c - r - 6), (c - 22, c - r - 44), (c + 22, c - r - 44)], fill=(232, 64, 52, 255))
    d.ellipse([c - 30, c - 30, c + 30, c + 30], fill=(232, 232, 228, 255))
    ov.comp(img, lay, cx - c, cy - c)

def wax_inset(img, u, cx, cy):
    """Coupe de la tête : la cire gonfle avec la chaleur et pousse le clapet."""
    im = Image.new('RGBA', (520, 560), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, 519, 559], 40, fill=(255, 255, 255, 240), outline=(0, 0, 0, 255), width=6)
    d.rounded_rectangle([150, 50, 370, 250], 30, fill=(235, 235, 232), outline=(60, 60, 60), width=5)
    g = int(40 * u)
    d.rounded_rectangle([190 - g // 3, 90, 330 + g // 3, 200 + g], 26, fill=(255, 196, 60), outline=(180, 120, 20), width=4)
    d.rectangle([245, 200 + g, 275, 330 + g], fill=(120, 120, 120))
    d.rectangle([60, 360, 460, 440], fill=(201, 138, 75))
    d.rectangle([60, 360, 460, 440], outline=(120, 80, 40), width=4)
    gap = int(70 * (1 - u))
    d.rectangle([200, 330 + g, 320, 350 + g], fill=(60, 60, 60))
    col = lerp(np.array((240, 90, 50)), np.array((90, 140, 220)), u).astype(int)
    for k in range(3):
        x = 80 + ((k * 130 + int(u * 0)) % 380)
        if gap > 8: d.polygon([(x, 380), (x + 50, 400), (x, 420)], fill=tuple(col))
    t2, cc = ('CHAUD → ÇA FERME', (232, 64, 52)) if u > 0.5 else ('FROID → ÇA OUVRE', (40, 120, 230))
    f = ov.font(44); l, t, rr, b = d.textbbox((0, 0), t2, font=f); d.text((260 - (rr - l) / 2 - l, 475), t2, font=f, fill=cc)
    ov.paste(img, im, cx, cy, scale=ov.pop(u + 0.2, 0.2))

def cold_in(img, cam, tv, t0, amt=1.0):
    if tv < t0: return
    for k in range(3):
        ph = ((tv - t0) * 0.7 + k / 3) % 1.0
        x = 1.0 + 0.2 * k
        P = [proj(cam, np.array(p)) for p in ((x, 1.5, -2.2), (x - 0.15, 1.1, -1.6), (x - 0.6, 0.85, -0.9))]
        ov.arrow(img, P, ph, (120, 190, 255), 16, int(230 * amt * (1 - 0.6 * ph)))

# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : Roger tourne le robinet à fond sur 5."""
    p = (0.05, 0, -1.7)
    items = salon(0.9)
    items += rog(pos=p, yaw=face(p, VALVE, -0.35), armR=(0.35, 1.2), elbowR=0.4, armL=(0.3, 0.2), brow=-0.6, mouth=talk(tv), shiver=0.5, t=tv)[0]
    cam = cam_lerp(((1.5, 1.5, 1.3), (0.4, 1.15, -1.9), 56), ((1.35, 1.45, 0.9), (0.45, 1.1, -1.9), 52), at(tv, 0, T_ROGER))
    def post(img, cam):
        x, y = proj(cam, VALVE); ov.ring(img, x, y, 80, 80, at(tv, 0.3, 0.8), ov.RED, 12)
        head_dial(img, 720, 1430, 150, lerp(3, 5, ease(at(tv, 0.4, 1.1))), HOT)
        if tv >= K("Il") - 0.1: ov.paste(img, ov.pill("PAS PLUS VITE…", 50, DARK), 330, 1400, scale=ov.pop(tv - K("Il") + 0.1))
        if tv >= K("longtemps") - 0.2: ov.paste(img, ov.pill("JUSTE PLUS LONGTEMPS", 50, HOT), 330, 1520, scale=ov.pop(tv - K("longtemps") + 0.2))
        ov.glow(img, x + 200, y, 220, (255, 110, 40), 0.35)
    return items, cam, env_r(heat=0.7), post

def S2(tv):
    p = (0.3, 0, -1.0); c = (0.3, 1.5, 2.0)
    point = tv >= T_ROGER + 1.0
    items = salon(0.6)
    items += rog(pos=p, yaw=face(p, c, 0.1), armR=(0.3, 0.9) if point else (0.3, 0.1), elbowR=1.5 if point else 0.0, armL=(0.2, 0.1), brow=0.2, mouth=talk(tv), t=tv)[0]
    cam = cam_lerp(((0.4, 1.6, 1.4), (0.3, 1.15, -1.6), 48), ((0.35, 1.55, 0.8), (0.3, 1.15, -1.6), 46), at(tv, T_ROGER, T_CE))
    def post(img, cam):
        if tv >= T_ROGER + 1.0: ov.paste(img, ov.text_img("3 GESTES", 130, ov.YEL), W / 2, 330, scale=ov.pop(tv - T_ROGER - 1.0, 0.2))
        if tv >= T_ROGER + 1.6: ov.paste(img, ov.pill("0 € · 1 MINUTE", 52, ov.GREEN), W / 2, 1480, scale=ov.pop(tv - T_ROGER - 1.6))
    return items, cam, env_r(heat=0.5), post

def S3(tv):
    """Comment ça marche : la cire gonfle avec la chaleur et ferme l'eau chaude."""
    t_cire = K("cire"); t_ch = K("chiffres")
    items = salon(0.5)
    cam = cam_lerp(((0.75, 1.05, -1.1), (0.62, 0.72, -2.2), 44), ((0.7, 0.98, -1.35), (0.64, 0.72, -2.2), 40), at(tv, T_CE, T_UN))
    def post(img, cam):
        ov.paste(img, ov.pill("ROBINET THERMOSTATIQUE", 54, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_CE))
        x, y = proj(cam, VALVE); ov.ring(img, x, y, 110, 110, at(tv, T_CE + 0.2, T_CE + 0.7), ov.YEL, 12)
        if t_cire - 0.2 <= tv < t_ch - 0.2:
            wax_inset(img, ease(at(tv, t_cire + 0.5, t_cire + 2.6)), W / 2, 1440)
        if tv >= t_ch - 0.2:
            head_dial(img, 250, 1400, 150, 3, ov.GREEN)
            ov.paste(img, ov.pill("CHIFFRE ≠ PUISSANCE", 44, DARK), 700, 1330, scale=ov.pop(tv - t_ch + 0.2))
            if tv >= K("température") - 0.2: ov.paste(img, ov.pill("CHIFFRE = TEMPÉRATURE", 44, ov.GREEN), 700, 1460, scale=ov.pop(tv - K("température") + 0.2))
    return items, cam, env_r(heat=0.4), post

def S4(tv):
    """1 · retiens le 3 ≈ 20 °C ; chaque cran ≈ 3 à 4 °C ; notice."""
    t_ch = K("Chaque"); t_not = K("notice")
    items = salon(0.5)
    cam = cam_lerp(((0.7, 0.98, -1.35), (0.64, 0.72, -2.2), 40), ((0.85, 1.05, -1.2), (0.62, 0.74, -2.2), 42), at(tv, T_UN, T_DEUX))
    def post(img, cam):
        ov.paste(img, ov.pill("1 · RETIENS LE 3", 60, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_UN))
        rows = [("SUR 2", "≈ 17 °C", BLUE), ("SUR 3", "≈ 20 °C", (30, 150, 90)), ("SUR 4", "≈ 23 °C", HOT)]
        if tv >= t_ch - 0.2:
            ov.paste(img, ov.pill("1 CRAN ≈ 3 À 4 °C", 50, DARK), W / 2, 420, scale=ov.pop(tv - t_ch + 0.2))
            card(img, rows, at(tv, t_ch - 0.2, t_ch + 1.2), 540, 1400, 700, "SELON LES MODÈLES", hl=1)
            if tv >= t_not - 0.2: ov.paste(img, ov.pill("VALEUR EXACTE : TA NOTICE", 44, BLUE), W / 2, 540, scale=ov.pop(tv - t_not + 0.2))
        else:
            head_dial(img, W / 2, 1360, 190, lerp(5, 3, ease(at(tv, T_UN + 0.4, T_UN + 1.2))), ov.GREEN)
            if tv >= K("vingt") - 0.1: ov.paste(img, ov.text_img("3 ≈ 20 °C", 120, ov.YEL), W / 2, 1660, scale=ov.pop(tv - K("vingt") + 0.1))
    return items, cam, env_r(heat=0.4), post

def S5(tv):
    """2 · pièce par pièce : salon 3, chambre 2, absent : étoile."""
    t_s = K("Trois", 1); t_c = K("Deux", 2); t_e = K("l'étoile")
    p = (-0.2, 0, -1.1); c = (0.3, 1.5, 2.0)
    items = salon(0.5)
    items += rog(pos=p, yaw=face(p, c, 0.2), armR=(0.3, 0.9), elbowR=1.5, armL=(0.2, 0.1), brow=0.2, mouth=talk(tv), t=tv)[0]
    cam = cam_lerp(((0.1, 1.5, 1.6), (0.2, 1.1, -1.6), 48), ((0.0, 1.45, 1.1), (0.1, 1.1, -1.6), 46), at(tv, T_DEUX, T_TROIS))
    def post(img, cam):
        ov.paste(img, ov.pill("2 · PIÈCE PAR PIÈCE", 60, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_DEUX))
        rows = []
        if tv >= t_s - 0.1: rows.append(("SALON", "SUR 3", (30, 150, 90)))
        if tv >= t_c - 0.1: rows.append(("CHAMBRE", "SUR 2", BLUE))
        if tv >= t_e - 0.1: rows.append(("ABSENT", "SUR *", DARK))
        if rows: card(img, rows, 1.0, 540, 1420, 760, None, hl=len(rows) - 1)
    return items, cam, env_r(heat=0.4), post

def S6(tv):
    """3 · aère malin : étoile avant d'ouvrir, sinon il chauffe pour le jardin."""
    t_av = K("Avant"); t_sin = K("Sinon"); t_fer = K("Fenêtre")
    ow = ease(at(tv, t_av + 1.0, t_av + 1.8)) * (1 - ease(at(tv, t_fer, t_fer + 0.6)))
    items = salon(0.7 if t_sin <= tv < t_fer else 0.4, ow)
    cam = cam_lerp(((0.9, 1.35, 0.4), (0.9, 1.0, -2.2), 50), ((0.9, 1.3, 0.0), (0.9, 0.95, -2.2), 48), at(tv, T_TROIS, T_PRINT))
    def post(img, cam):
        ov.paste(img, ov.pill("3 · AÈRE MALIN", 60, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_TROIS))
        if ow > 0.3: cold_in(img, cam, tv, t_av + 1.2, ow)
        if t_sin <= tv < t_fer:
            head_dial(img, 720, 1430, 150, 5, HOT)
            ov.paste(img, ov.pill("IL CHAUFFE LE JARDIN", 46, HOT), 330, 1430, scale=ov.pop(tv - t_sin))
            x, y = proj(cam, VALVE); ov.glow(img, x + 200, y, 240, (255, 110, 40), 0.4)
        elif tv >= t_fer:
            head_dial(img, 720, 1430, 150, lerp(0, 3, ease(at(tv, t_fer + 0.5, t_fer + 1.2))), ov.GREEN)
            ov.paste(img, ov.pill("FERMÉE → SUR 3", 46, ov.GREEN), 330, 1430, scale=ov.pop(tv - t_fer))
        elif tv >= t_av - 0.1:
            head_dial(img, 720, 1430, 150, lerp(3, 0, ease(at(tv, t_av + 0.2, t_av + 0.9))), BLUE)
            ov.paste(img, ov.pill("AVANT D'OUVRIR : *", 46, BLUE), 330, 1430, scale=ov.pop(tv - t_av + 0.1))
            ov.paste(img, ov.pill("5 MIN", 46, DARK), 330, 1550, scale=ov.pop(tv - t_av - 1.0))
    return items, cam, env_r(heat=0.3, cold=0.5 * ow), post

def S7(tv):
    """Au printemps : sur 5, le clapet ne reste pas bloqué l'été."""
    t_cl = K("clapet")
    items = salon(0.0)
    cam = cam_lerp(((0.75, 1.05, -1.1), (0.62, 0.72, -2.2), 44), ((0.7, 1.0, -1.3), (0.64, 0.72, -2.2), 42), at(tv, T_PRINT, T_LA))
    def post(img, cam):
        ov.paste(img, ov.pill("BONUS : AU PRINTEMPS", 56, ov.GREEN), W / 2, 300, scale=ov.pop(tv - T_PRINT))
        head_dial(img, W / 2, 1380, 180, lerp(3, 5, ease(at(tv, T_PRINT + 0.8, T_PRINT + 1.5))), ov.GREEN)
        if tv >= t_cl - 0.2: ov.paste(img, ov.pill("SUR 5 : PAS DE CLAPET BLOQUÉ", 44, DARK), W / 2, 1650, scale=ov.pop(tv - t_cl + 0.2))
    return items, cam, env_r(heat=0.0), post

def S8(tv):
    p = (0.3, 0, -1.0); c = (0.3, 1.5, 2.0)
    up = 0.3 + 2.1 * at(tv, T_CTA - 0.4, T_CTA)
    items = salon(0.6)
    items += rog(pos=p, yaw=face(p, c, 0.1), armR=(up, 0.1), armL=(up, 0.1), brow=0.2, mouth=max(talk(tv), 0.3) if tv < VEND else 0.5, blush=1.0, t=tv)[0]
    cam = cam_lerp(((0.4, 1.6, 1.5), (0.3, 1.1, -1.7), 50), ((0.35, 1.55, 1.0), (0.3, 1.15, -1.7), 48), at(tv, T_LA, VEND + TAIL))
    def post(img, cam):
        if tv < T_CTA:
            ov.paste(img, ov.pill("MÊME CHALEUR", 56, ov.GREEN), W / 2, 300, scale=ov.pop(tv - T_LA))
            ov.paste(img, ov.pill("SANS GASPILLER", 56, ov.ORANGE), W / 2, 420, scale=ov.pop(tv - T_LA - 0.5))
        ov.tint(img, (255, 160, 70), 0.05)
    return items, cam, env_r(heat=0.6), post

SHOTS = [(T_ROGER, S1), (T_CE, S2), (T_UN, S3), (T_DEUX, S4), (T_TROIS, S5), (T_PRINT, S6), (T_LA, S7), (99, S8)]

def sfx(P):
    P(aud.clunk(), 0.4, 0.5); P(aud.tick(), 0.6, 0.6); P(aud.tick(), 0.8, 0.6); P(aud.tick(), 1.0, 0.6); P(aud.beep(0.12, 700), K("Erreur"), 0.5)
    P(aud.pop(), K("Il") - 0.1, 0.4); P(aud.pop(), K("longtemps") - 0.2, 0.4)
    P(aud.riser(1.0), T_ROGER + 0.2, 0.3); P(aud.ding(), T_ROGER + 1.0, 0.6); P(aud.pop(), T_ROGER + 1.6, 0.4)
    P(aud.pop(), T_CE, 0.5); P(aud.pop(), K("cire") - 0.2, 0.4); P(aud.creak(0.6), K("cire") + 0.6, 0.25); P(aud.pop(), K("chiffres") - 0.2, 0.4); P(aud.ding(), K("température") - 0.2, 0.5)
    P(aud.pop(), T_UN, 0.5); [P(aud.tick(), T_UN + 0.45 + 0.2 * k, 0.6) for k in range(3)]; P(aud.ding(), K("vingt"), 0.5)
    P(aud.pop(), K("Chaque") - 0.2, 0.4); P(aud.pop(), K("notice") - 0.2, 0.4)
    P(aud.pop(), T_DEUX, 0.5); P(aud.pop(), K("Trois", 1), 0.4); P(aud.pop(), K("Deux", 2), 0.4); P(aud.pop(), K("l'étoile"), 0.4)
    P(aud.pop(), T_TROIS, 0.5); [P(aud.tick(), K("Avant") + 0.25 + 0.15 * k, 0.6) for k in range(3)]; P(aud.creak(0.8), K("Avant") + 1.0, 0.35)
    P(aud.wind(2.0), K("Avant") + 1.3, 0.3); P(aud.beep(0.12, 700), K("Sinon"), 0.4); P(aud.clunk(), K("Fenêtre"), 0.5); P(aud.ding(), K("Fenêtre") + 1.2, 0.5)
    P(aud.pop(), T_PRINT, 0.5); [P(aud.tick(), T_PRINT + 0.85 + 0.2 * k, 0.6) for k in range(3)]; P(aud.pop(), K("clapet") - 0.2, 0.4)
    P(aud.pop(), T_LA, 0.5); P(aud.pop(), T_LA + 0.5, 0.4); P(aud.ding(), T_CTA - 0.3, 0.4)
    P(aud.pop(), T_CTA, 0.5); P(aud.pop(), T_CTA + 0.3, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_thermo')
