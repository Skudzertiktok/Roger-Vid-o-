"""Épisode : « Ton linge à 60 °C ? Erreur ! » — la machine dépense l'essentiel de son énergie à chauffer l'eau ; 30 °C consomme environ
2 fois moins qu'à 60 °C (ADEME, cité par TotalEnergies ; « 3 fois moins qu'à 90 °C », guide ADEME « 50 trucs et astuces ») ;
remplir le tambour sans tasser (une main au-dessus du linge) ; programme éco : plus long mais chauffe moins l'eau ; draps et serviettes
à 60 °C de temps en temps. Sources : ADEME (librairie.ademe.fr, agirpourlatransition.ademe.fr), Que Choisir, Selectra, Engie."""
from epcore import *
from set_cuisine import kitchen, sink_doors, siphon, env_kitchen, TOP, WM_X
from w_linge import WORDS, VEND, M
from kit import make_K, make_talk, face, card
from PIL import ImageDraw

OFF, TAIL = 0.3, 3.0
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("soixante", "degrés"), "60 °C"), (("trente", "degrés"), "30 °C"), (("trente", "degrés."), "30 °C."),
         (("deux", "fois", "plus,"), "2× PLUS"), (("deux", "fois", "moins"), "2× MOINS"), (("trois", "réglages,"), "3 RÉGLAGES"),
         (("trente", "degrés,"), "30 °C,"), (("soixante", "degrés."), "60 °C."), (("soixante", "degrés,"), "60 °C,"),
         (("soixante", "degrés ?"), "60 °C ?")]
HL = {"60 °C", "60 °C ?", "60 °C.", "60 °C,", "ERREUR !", "2× PLUS", "RIEN.", "3 RÉGLAGES", "DERNIER,", "CHAUFFER", "CHAUFFER.", "L'EAU.",
      "UN", "30 °C", "30 °C.", "30 °C,", "2× MOINS", "UN,", "DEUX,", "COMMENTAIRE.", "DEUX", "REMPLIS", "TAMBOUR.", "AUTANT", "TASSER :",
      "MAIN", "TROIS", "ÉCO.", "MOINS.", "DRAPS,", "SERVIETTES ?", "SUFFIT."}
SUBS = build_subs(WORDS, MERGE)

ETS = [w[1] for w in WORDS if w[0] == 'Et']
T_CA = K("Ça"); T_SEC = K("secret") - 0.15; T_UN = K("Un"); T_Q = ETS[0]; T_DEUX = K("Deux", 2); T_TROIS = K("Trois", 2); T_DRAP = ETS[-1]
T_CTA = K("Alors")
HOOK = ("TON LINGE À 60 °C ?", "ERREUR !", T_CA)
CTA = ("ET TOI : 1 · 30 °C", "OU 2 · 60 °C ?", T_CTA)

BLUE = (40, 120, 230); HOT = (232, 64, 52); DARK = (30, 30, 40); GRN = (40, 160, 80)
ROG = (1.25, 0, 0.15); CAMP = (1.4, 1.6, 2.9)
DRUM = np.array((WM_X, 0.42, -0.385))
CAM_WM = ((WM_X - 0.45, 1.0, 1.45), (WM_X, 0.5, -0.4), 46)
CAM_WM2 = ((WM_X - 0.3, 0.9, 1.15), (WM_X, 0.48, -0.4), 44)
CAM_WIDE = ((1.4, 1.6, 2.9), (1.6, 0.9, -0.5), 56)

def sub_y(tv):
    return 1330 if (T_UN <= tv < T_Q or T_DEUX <= tv < T_DRAP) else 1080

def laundry(fill, tv, spin=1.0):
    return []

def hublot(img, cam, fill, tv, spin=1.0, heat=0.0):
    """Hublot dessiné en 2D (évite les défauts de tri des disques 3D) : anneau gris, vitre sombre, linge qui tourne."""
    cx, cy = proj(cam, DRUM); ex, ey = proj(cam, DRUM + np.array((0.235, 0, 0))); R = math.hypot(ex - cx, ey - cy)
    lay = Image.new('RGBA', img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    d.ellipse([cx - R, cy - R, cx + R, cy + R], fill=(205, 208, 212, 255), outline=(150, 150, 155, 255), width=max(2, int(R * 0.03)))
    r = R * 0.82
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(int(40 + 60 * heat), 52, int(66 - 20 * heat), 255))
    rng = np.random.default_rng(4); cols = [(232, 74, 63), (63, 127, 216), (242, 194, 48), (250, 250, 250), (88, 179, 106), (217, 123, 181)]
    n = int(round(16 * fill)); a0 = tv * 2.4 * spin
    for k in range(n):
        ph = rng.uniform(0, 2 * PI); rr = rng.uniform(0.15, 0.62) * (0.55 + 0.45 * fill)
        ang = PI / 2 + 0.9 * math.sin(a0 * 0.8 + ph) + (a0 * 0.5 + ph) * (0.15 if fill > 0.7 else 0.0)
        x = cx + r * rr * math.cos(ang) * 1.1; y = cy + r * (0.75 - 0.9 * fill * rng.uniform(0.2, 1.0)) * (0.9 if fill > 0.7 else 1) + r * 0.12 * math.sin(a0 + ph)
        if fill < 0.5: y = cy + r * rng.uniform(0.45, 0.7) + r * 0.08 * math.sin(a0 + ph)
        b = r * rng.uniform(0.18, 0.3)
        if math.hypot(x - cx, y - cy) > r - b * 0.6:
            v = np.array((x - cx, y - cy)); v = v / max(1e-6, np.linalg.norm(v)) * (r - b * 0.6); x, y = cx + v[0], cy + v[1]
        d.ellipse([x - b, y - b * 0.8, x + b, y + b * 0.8], fill=cols[k % 6] + (255,))
    d.arc([cx - r * 0.8, cy - r * 0.8, cx + r * 0.8, cy + r * 0.8], 200, 250, fill=(255, 255, 255, 150), width=max(2, int(r * 0.08)))
    img.alpha_composite(lay)

def base(extra=()):
    return list(kitchen()) + sink_doors(0.0) + siphon(0.0, 0.0) + list(extra)

def dial(img, cx, cy, temp, col, label=None, scale=1.0, w=600):
    """Écran de lave-linge : grande valeur + ligne d'état."""
    h = 290 if label else 220
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, w - 1, h - 1], 46, fill=(246, 246, 242, 250), outline=(0, 0, 0, 255), width=7)
    d.rounded_rectangle([26, 22, w - 27, 196], 30, fill=(22, 34, 46, 255))
    fz = 124
    while True:
        f = ov.font(fz); l, t, r, b = d.textbbox((0, 0), temp, font=f)
        if r - l <= w - 90 or fz <= 60: break
        fz -= 6
    d.text((w / 2 - (r - l) / 2 - l, 109 - (b - t) / 2 - t), temp, font=f, fill=col)
    if label:
        fs = 44
        while True:
            f2 = ov.font(fs); l, t, r, b = d.textbbox((0, 0), label, font=f2)
            if r - l <= w - 50 or fs <= 28: break
            fs -= 2
        d.text((w / 2 - (r - l) / 2 - l, 244 - (b - t) / 2 - t), label, font=f2, fill=(30, 30, 30))
    ov.paste(img, im, cx, cy, scale=scale)

def bar(img, u, cx=540, cy=1460):
    """Barre d'énergie d'un lavage : presque tout = chauffer l'eau."""
    if u <= 0: return
    w, h = 900, 250
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, w - 1, h - 1], 40, fill=(255, 255, 255, 244), outline=(0, 0, 0, 255), width=6)
    d.text((40, 26), "ÉNERGIE D'UN LAVAGE", font=ov.font(42), fill=(30, 30, 30))
    x0, x1, y0, y1 = 40, w - 40, 100, 180
    k = clamp01(u)
    d.rounded_rectangle([x0, y0, x1, y1], 20, fill=(225, 225, 225))
    xs = x0 + (x1 - x0) * 0.8 * k
    if xs > x0 + 20: d.rounded_rectangle([x0, y0, xs, y1], 20, fill=HOT)
    if k > 0.6:
        d.text((x0 + 30, y0 + 16), "CHAUFFER L'EAU", font=ov.font(44), fill=(255, 255, 255))
        d.text((x1 - 150, y0 + 16), "LE RESTE", font=ov.font(30), fill=(60, 60, 60))
    ov.paste(img, im, cx, cy, scale=ov.pop(u, 0.18))

def hand_icon(img, x, y, s=1.0):
    ov.paste(img, ov.text_img("✋", 120, ov.WHITE), x, y, scale=s)

# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : le hublot qui tourne, l'écran affiche 60 °C, croix rouge sur « Erreur »."""
    items = base(laundry(0.7, tv))
    cam = cam_lerp(CAM_WM, CAM_WM2, at(tv, 0, T_CA))
    def post(img, cam):
        hublot(img, cam, 0.7, tv, heat=0.6)
        x, y = proj(cam, DRUM); ov.glow(img, x, y, 260, (255, 90, 40), 0.35)
        dial(img, W / 2, 1460, "60 °C", (255, 120, 80), "COTON", scale=ov.pop(tv - 0.05))
        te = K("Erreur")
        if tv >= te - 0.1: ov.paste(img, ov.cross_icon(70), W / 2 + 270, 1360, scale=ov.pop(tv - te + 0.1))
    return items, cam, env_kitchen(), post

def S2(tv):
    point = tv >= T_CA + 1.0
    items = base(laundry(0.7, tv)) + rog(pos=ROG, yaw=face(ROG, CAMP, -0.3), armR=(0.3, 0.9) if point else (2.6, 0.2), elbowR=1.5 if point else 0.0,
                                       armL=(0.2, 0.1), brow=-0.2 if not point else 0.2, mouth=talk(tv), t=tv)[0]
    cam = cam_lerp(((1.4, 1.5, 2.5), (1.7, 0.85, -0.5), 54), CAM_WIDE, at(tv, T_CA, T_SEC))
    def post(img, cam):
        hublot(img, cam, 0.7, tv)
        if tv >= K("coûte") - 0.2 and tv < K("Trois") - 0.2: ov.paste(img, ov.pill("2× PLUS CHER… POUR RIEN", 56, HOT), W / 2, 1480, scale=ov.pop(tv - K("coûte") + 0.2))
        if tv >= K("Trois") - 0.2: ov.paste(img, ov.text_img("3 RÉGLAGES", 130, ov.YEL), W / 2, 330, scale=ov.pop(tv - K("Trois") + 0.2, 0.2))
        if tv >= K("dernier") - 0.2: ov.paste(img, ov.pill("LE 3e : PRESQUE PERSONNE", 50, HOT), W / 2, 1480, scale=ov.pop(tv - K("dernier") + 0.2))
        if tv >= K("l'utilise") - 0.2: ov.paste(img, ov.pill("NE L'UTILISE", 50, DARK), W / 2, 1600, scale=ov.pop(tv - K("l'utilise") + 0.2))
    return items, cam, env_kitchen(), post

def S3(tv):
    """Le secret : presque toute l'énergie sert à chauffer l'eau (barre), le tambour rougeoie."""
    items = base(laundry(0.7, tv))
    cam = cam_lerp(((WM_X - 0.8, 1.1, 1.6), (WM_X, 0.5, -0.4), 46), CAM_WM2, at(tv, T_SEC, T_UN))
    def post(img, cam):
        hublot(img, cam, 0.7, tv, heat=0.6)
        x, y = proj(cam, DRUM); ov.glow(img, x, y, 300, (255, 80, 30), 0.25 + 0.3 * at(tv, K("chauffer") - 0.3, K("chauffer") + 0.4))
        ov.paste(img, ov.pill("LE SECRET", 60, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_SEC))
        bar(img, at(tv, K("chauffer") - 0.4, K("chauffer") + 1.4), cy=1500)
        if tv >= K("tourner") - 0.2: ov.paste(img, ov.pill("PAS TOURNER · PAS ESSORER", 48, DARK), W / 2, 1720, scale=ov.pop(tv - K("tourner") + 0.2))
    return items, cam, env_kitchen(), post

def S4(tv):
    """1 · 30 °C : l'écran passe de 60 à 30 °C (moment preuve), ≈ 2× moins d'énergie (ADEME)."""
    t_p = K("passe"); t_m = K("moins")
    items = base(laundry(0.7, tv))
    cam = cam_lerp(CAM_WM2, ((WM_X - 0.2, 0.85, 1.0), (WM_X, 0.48, -0.4), 42), at(tv, T_UN, T_Q))
    def post(img, cam):
        hublot(img, cam, 0.7, tv)
        ov.paste(img, ov.pill("1 · PASSE À 30 °C", 60, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_UN))
        v = lerp(60, 30, ease(at(tv, t_p + 0.3, t_p + 1.4)))
        x, y = proj(cam, DRUM); ov.glow(img, x, y, 280, (255, 90, 40) if v > 45 else (80, 160, 255), 0.3)
        dial(img, W / 2, 1560, f"{v:.0f} °C", (255, 120, 80) if v > 45 else (120, 190, 255), "LESSIVE D'AUJOURD'HUI : OK" if tv >= K("lessives") else None,
             scale=ov.pop(tv - T_UN - 0.2))
        if tv >= t_m - 0.3: ov.paste(img, ov.pill("≈ 2× MOINS D'ÉNERGIE (ADEME)", 50, GRN), W / 2, 1800, scale=ov.pop(tv - t_m + 0.3))
    return items, cam, env_kitchen(), post

def S5(tv):
    """Question à commenter : 1 · 30 °C, 2 · 60 °C."""
    items = base(laundry(0.7, tv)) + rog(pos=ROG, yaw=face(ROG, CAMP, -0.1), armR=(0.3, 0.9), elbowR=1.5, armL=(0.2, 0.1), brow=0.3, mouth=talk(tv), t=tv)[0]
    cam = cam_lerp(((1.3, 1.6, 2.3), (1.4, 1.15, -0.4), 50), ((1.3, 1.6, 2.0), (1.4, 1.2, -0.4), 48), at(tv, T_Q, T_DEUX))
    def post(img, cam):
        hublot(img, cam, 0.7, tv)
        ov.paste(img, ov.pill("ET TOI, TON RÉGLAGE ?", 60, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_Q))
        card(img, [("1 · TRENTE", "30 °C", BLUE), ("2 · SOIXANTE", "60 °C", HOT)], at(tv, T_Q + 0.6, T_Q + 1.6), 540, 1440, 760, None, hl=None, fs=56)
        if tv >= K("Écris-le") - 0.2: ov.paste(img, ov.pill("ÉCRIS 1 OU 2 EN COMMENTAIRE", 46, DARK), W / 2, 1680, scale=ov.pop(tv - K("Écris-le") + 0.2))
    return items, cam, env_kitchen(), post

def S6(tv):
    """2 · Remplis le tambour : à moitié vide, puis plein ; une main au-dessus du linge."""
    t_a = K("Attends"); full = tv >= t_a - 0.1
    items = base(laundry(1.0 if full else 0.35, tv, 0.6))
    cam = cam_lerp(CAM_WM2, ((WM_X + 0.1, 0.85, 1.0), (WM_X, 0.48, -0.4), 42), at(tv, T_DEUX, T_TROIS))
    def post(img, cam):
        hublot(img, cam, (1.0 if full else 0.35), tv)
        ov.paste(img, ov.pill("2 · REMPLIS LE TAMBOUR", 58, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_DEUX))
        if not full:
            if tv >= K("moitié") - 0.3: ov.paste(img, ov.pill("À MOITIÉ VIDE", 56, HOT), W / 2, 1480, scale=ov.pop(tv - K("moitié") + 0.3))
            if tv >= K("autant") - 0.3: ov.paste(img, ov.pill("≈ PRESQUE AUTANT D'ÉNERGIE", 48, DARK), W / 2, 1600, scale=ov.pop(tv - K("autant") + 0.3))
        else:
            ov.paste(img, ov.pill("UNE VRAIE CHARGE", 56, GRN), W / 2, 1480, scale=ov.pop(tv - t_a + 0.1))
            if tv >= K("main") - 0.3:
                ov.paste(img, ov.pill("SANS TASSER : UNE MAIN AU-DESSUS", 44, DARK), W / 2, 1600, scale=ov.pop(tv - K("main") + 0.3))
                x, y = proj(cam, DRUM + np.array((0, 0.1, 0))); ov.ring(img, x, y - 40, 120, 60, at(tv, K("main") - 0.3, K("main") + 0.3), ov.YEL, 10)
    return items, cam, env_kitchen(), post

def S7(tv):
    """3 · Le bouton éco : cycle plus long, mais l'eau chauffe moins."""
    items = base(laundry(0.9, tv, 0.5)) + rog(pos=(1.5, 0, -0.15), yaw=face((1.5, 0, -0.15), (WM_X, 0.7, -0.4), 0.0), armR=(1.4, 0.3), elbowR=0.2,
                                              armL=(0.2, 0.1), brow=0.3, mouth=talk(tv), t=tv)[0]
    cam = cam_lerp(((1.75, 1.35, 2.0), (1.95, 0.85, -0.4), 56), ((1.75, 1.3, 1.8), (1.95, 0.85, -0.4), 54), at(tv, T_TROIS, T_DRAP))
    def post(img, cam):
        hublot(img, cam, 0.7, tv)
        ov.paste(img, ov.pill("3 · LE BOUTON ÉCO", 60, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_TROIS))
        x, y = proj(cam, (WM_X + 0.18, 0.76, -0.39)); ov.ring(img, x, y, 70, 60, at(tv, T_TROIS + 0.2, T_TROIS + 0.7), ov.YEL, 10)
        dial(img, W / 2, 1560, "ÉCO", (120, 220, 140), "LE PLUS SOUVENT OUBLIÉ" if tv < K("Le", 2) else "PLUS LONG… MAIS MOINS CHAUD",
             scale=ov.pop(tv - T_TROIS - 0.3))
        if tv >= K("consomme", 3) - 0.3: ov.paste(img, ov.pill("SOUVENT LE MOINS GOURMAND", 50, GRN), W / 2, 1790, scale=ov.pop(tv - K("consomme", 3) + 0.3))
    return items, cam, env_kitchen(), post

def S8(tv):
    """Bonus : draps et serviettes à 60 °C de temps en temps."""
    items = base(laundry(0.8, tv))
    cam = cam_lerp(CAM_WM, CAM_WM2, at(tv, T_DRAP, T_CTA))
    def post(img, cam):
        hublot(img, cam, 0.7, tv)
        ov.paste(img, ov.pill("BONUS : DRAPS, SERVIETTES ?", 52, BLUE), W / 2, 300, scale=ov.pop(tv - T_DRAP))
        if tv >= K("Soixante") - 0.3: dial(img, W / 2, 1480, "60 °C", (255, 120, 80), "DE TEMPS EN TEMPS", scale=ov.pop(tv - K("Soixante") + 0.3))
    return items, cam, env_kitchen(), post

def S9(tv):
    up = 0.3 + 2.1 * at(tv, T_CTA - 0.4, T_CTA)
    items = base(laundry(0.7, tv)) + rog(pos=ROG, yaw=face(ROG, CAMP, -0.1), armR=(up, 0.1), armL=(up, 0.1), brow=0.2,
                                       mouth=max(talk(tv), 0.3) if tv < VEND else 0.5, blush=1.0, t=tv)[0]
    cam = cam_lerp(CAM_WIDE, ((1.4, 1.6, 2.5), (1.5, 1.2, -0.4), 54), at(tv, T_CTA, VEND + TAIL))
    def post(img, cam):
        hublot(img, cam, 0.7, tv)
        ov.tint(img, (255, 160, 70), 0.04)
    return items, cam, env_kitchen(), post

SHOTS = [(T_CA, S1), (T_SEC, S2), (T_UN, S3), (T_Q, S4), (T_DEUX, S5), (T_TROIS, S6), (T_DRAP, S7), (T_CTA, S8), (99, S9)]

def sfx(P):
    P(aud.hiss(1.5), 0.1, 0.15); P(aud.beep(0.12, 700), K("Erreur"), 0.5)
    P(aud.riser(1.0), T_CA + 0.2, 0.3); P(aud.ding(), K("Trois"), 0.6); P(aud.pop(), K("dernier"), 0.4); P(aud.pop(), K("l'utilise"), 0.4)
    P(aud.pop(), T_SEC, 0.5); P(aud.ding(), K("chauffer"), 0.5); P(aud.pop(), K("tourner"), 0.4)
    P(aud.pop(), T_UN, 0.5); [P(aud.tick(), K("passe") + 0.35 + 0.18 * k, 0.6) for k in range(6)]; P(aud.ding(), K("moins"), 0.6)
    P(aud.pop(), T_Q, 0.5); P(aud.pop(), T_Q + 0.6, 0.4); P(aud.pop(), T_Q + 0.75, 0.4); P(aud.pop(), K("Écris-le"), 0.4)
    P(aud.pop(), T_DEUX, 0.5); P(aud.pop(), K("moitié"), 0.4); P(aud.thud(0.3, 110), K("Attends"), 0.5); P(aud.pop(), K("main"), 0.4)
    P(aud.pop(), T_TROIS, 0.5); P(aud.beep(0.1, 900), T_TROIS + 0.4, 0.4); P(aud.ding(), K("consomme", 3), 0.5)
    P(aud.pop(), T_DRAP, 0.5); P(aud.ding(), K("Soixante"), 0.4)
    P(aud.pop(), T_CTA, 0.5); P(aud.pop(), T_CTA + 0.3, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_linge')
