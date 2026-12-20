"""Épisode : « Tu choisis ton ampoule en watts ? Erreur ! » — avec les LED, lire 3 chiffres sur la boîte :
1 · les lumens (quantité de lumière) : ~800 lm ≈ ancienne ampoule à incandescence de 60 W, pour ~9 W en LED ;
2 · le culot : E27 (gros à vis, 27 mm), E14 (petit) ; dévisser l'ancienne lampe éteinte et prendre le même ;
3 · les kelvins (couleur) : 2700 K blanc chaud, salon et chambre ; au-delà de 4000 K blanc froid/bleuté, cuisine, atelier.
Sources : ADEME, Agir pour la transition (« 10 conseils pour bien choisir son éclairage » : choisir en lumens, culot E27 = 27 mm,
moins de 3000 K jaune chaud reposant, plus de 4000 K blanc bleuté pour la cuisine), règlement UE 2019/2015 via Selectra
(806 lm ≈ 60 W), Que Choisir, Test-Achats."""
from epcore import *
from set_led import salon, table, bulb, bulb_box, shade, env_led, kelvin_rgb, TX, TZ, TY, LAMP
from set_tv import ZW
from w_led import WORDS, VEND, M
from kit import make_K, make_talk, face, card

OFF, TAIL = 0.3, 3.0
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("watts", "?"), "WATTS ?"), (("Trois", "chiffres"), "3 CHIFFRES"), (("huit", "cents", "lumens,"), "800 LUMENS,"),
         (("soixante", "watts."), "60 WATTS."), (("neuf.",), "9 WATTS."), (("E", "vingt-sept."), "E27."), (("E", "quatorze."), "E14."),
         (("Deux", "mille", "sept", "cents", "kelvins,"), "2700 KELVINS,"), (("quatre", "mille,"), "4000 K,")]
HL = {"WATTS ?", "ERREUR !", "3 CHIFFRES", "BOÎTE.", "DERNIER,", "PERSONNE", "LUMENS.", "LUMIÈRE.", "800 LUMENS,", "60 WATTS.", "9 WATTS.",
      "MALIN", "CULOT.", "E27.", "E14.", "ÉTEINTE,", "MÊME.", "JAUNE,", "BLANCHE ?", "ÉCRIS-LE", "PÉPITE", "KELVINS.", "COULEUR",
      "2700 KELVINS,", "CHAUD,", "4000 K,", "BLANC,", "BLEU", "CUISINE", "LUMENS,", "CULOT,", "KELVINS.", "RATÉE."}
SUBS = build_subs(WORDS, MERGE)

T_ERR = K("Erreur"); T_AVEC = K("Avec"); T_TROIS = K("Trois"); T_DER = K("dernier"); T_P1 = K("Premier"); T_LUM = K("lumens")
T_ENV = K("Environ"); T_SOIX = K("soixante"); T_POUR = K("pourtant"); T_NEUF = K("neuf"); T_P2 = K("Deuxième"); T_CUL = K("culot")
T_GROS = K("gros"); T_PET = K("petit"); T_BON = K("Bon"); T_ETE = K("éteinte"); T_Q = K("Alors"); T_P3 = K("Troisième")
T_KEL = K("kelvins");
T_CUL3 = next(s_ for w_, s_, e_ in WORDS if s_ > K("voilà") and w_.strip(",.!?") == "culot") if True else 0; T_2700 = K("Deux"); T_4000 = K("Au-dessus"); T_VOI = K("voilà"); T_CTA = K("Alors", 2)
HOOK = ("TON AMPOULE", "EN WATTS ?", T_AVEC)
CTA = ("1 · LUMIÈRE JAUNE", "OU 2 · BLANCHE ?", T_CTA)

BLUE = (40, 120, 230); HOT = (232, 64, 52); DARK = (30, 30, 40); GRN = (40, 160, 80)
ROG = (-0.55, 0, -0.9); CAMP = (-0.45, 1.45, 2.4)
B27 = np.array((TX - 0.045, TY, TZ + 0.05)); B14 = np.array((TX + 0.045, TY, TZ + 0.05))
BOX1 = np.array((TX - 0.2, TY, TZ - 0.1)); BOX2 = np.array((TX + 0.2, TY, TZ - 0.12))
CAM_T = ((TX, TY + 0.3, TZ + 0.7), (TX, TY + 0.06, TZ), 34)
CAM_T2 = ((TX, TY + 0.2, TZ + 0.5), (TX, TY + 0.05, TZ), 34)
CAM_WIDE = ((-0.2, 1.55, 2.6), (0.6, 0.95, -1.2), 52)

def base(k=2700, lamp=1.0, g27=0.0, g14=0.0, col=None, b27=True, b14=True, b27M=None):
    col = tuple(kelvin_rgb(k)) if col is None else col
    items = list(salon()) + shade(k, lamp)
    items += [(bulb_box((0.95, 0.55, 0.15)), T(*BOX1)), (bulb_box((0.2, 0.55, 0.85)), T(*BOX2))]
    if b27: items.append((bulb('e27', g27, col), b27M if b27M is not None else T(*B27)))
    if b14: items.append((bulb('e14', g14, col), T(*B14)))
    return items

def sub_y(tv):
    roger = (T_AVEC <= tv < T_P1) or (T_Q <= tv < T_P3) or tv >= T_VOI
    return 1080 if roger else 1330

def big(img, txt, y, col=ov.YEL, size=130, t0=0.0, tv=0.0):
    ov.paste(img, ov.text_img(txt, size, col), W / 2, y, scale=ov.pop(tv - t0, 0.2))

# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : une ampoule sur la table, « 60 W » barré ; ERREUR !"""
    items = base(g27=0.6, col=(1.0, 0.8, 0.5))
    cam = cam_lerp(((TX - 0.045, TY + 0.12, TZ + 0.3), (TX - 0.045, TY + 0.07, TZ), 34), CAM_T2, at(tv, 0, T_AVEC))
    def post(img, cam):
        x, y = proj(cam, B27 + np.array((0, 0.12, 0)))
        ov.paste(img, ov.pill("60 W", 90, DARK), W / 2, 1540, scale=ov.pop(tv - 0.4))
        if tv >= T_ERR - 0.1:
            ov.paste(img, ov.cross_icon(80), W / 2 + 170, 1500, scale=ov.pop(tv - T_ERR + 0.1, 0.2))
            ov.paste(img, ov.pill("LES WATTS NE DISENT PLUS RIEN", 46, HOT), W / 2, 1690, scale=ov.pop(tv - T_ERR - 0.2))
    return items, cam, env_led(2700, 1.0), post

def S2(tv):
    point = tv >= T_TROIS
    items = base() + rog(pos=ROG, yaw=face(ROG, CAMP, 0.1), armR=(0.3, 0.1), armL=(0.3, 0.9) if point else (0.2, 0.1),
                         elbowL=1.5 if point else 0.0, brow=0.3, mouth=talk(tv), t=tv)[0]
    cam = cam_lerp((CAMP, (-0.45, 1.0, -1.6), 50), ((-0.45, 1.45, 2.0), (-0.45, 1.05, -1.6), 48), at(tv, T_AVEC, T_P1))
    def post(img, cam):
        if tv >= T_TROIS - 0.1: big(img, "3 CHIFFRES", 330, t0=T_TROIS - 0.1, tv=tv)
        tb = K("boîte")
        if tv >= tb - 0.1: ov.paste(img, ov.pill("SUR LA BOÎTE", 56, BLUE), W / 2, 470, scale=ov.pop(tv - tb + 0.1))
        if tv >= T_DER - 0.2: ov.paste(img, ov.pill("LE 3e : PRESQUE PERSONNE NE LE REGARDE", 42, HOT), W / 2, 1520, scale=ov.pop(tv - T_DER + 0.2))
    return items, cam, env_led(2700, 1.0), post

def S3(tv):
    """1 · Les lumens : l'ampoule s'allume, compteur de lumens, puis les watts qui fondent de 60 à 9 (preuve)."""
    g = at(tv, T_LUM - 0.2, T_LUM + 0.6)
    items = base(g27=g)
    cam = cam_lerp(CAM_T2, ((TX - 0.045, TY + 0.12, TZ + 0.32), (TX - 0.045, TY + 0.07, TZ), 34), at(tv, T_P1, T_P2))
    def post(img, cam):
        ov.paste(img, ov.pill("1 · LES LUMENS", 60, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_P1))
        if tv >= T_LUM:
            u = at(tv, T_LUM, T_ENV + 0.8); n = int(round(800 * u / 10) * 10)
            ov.paste(img, ov.pill("QUANTITÉ DE LUMIÈRE", 46, DARK), W / 2, 1450, scale=ov.pop(tv - T_LUM))
            ov.paste(img, ov.text_img(f"{n} lm", 130, ov.YEL), W / 2, 1600, scale=ov.pop(tv - T_LUM))
        if tv >= T_SOIX - 0.1:
            u = at(tv, T_POUR, T_NEUF + 0.4); w = int(round(60 - 51 * ease(u)))
            col = HOT if u < 0.5 else GRN
            ov.paste(img, ov.pill(f"{w} W", 70, col), W / 2, 1770, scale=ov.pop(tv - T_SOIX + 0.1))
        if tv >= T_NEUF + 0.4:
            ov.paste(img, ov.check_icon(60), W / 2 + 190, 1770, scale=ov.pop(tv - T_NEUF - 0.4))
    return items, cam, env_led(2700, 1.0), post

def S4(tv):
    """2 · Le culot : E27 (gros) et E14 (petit) côte à côte ; puis on dévisse l'ancienne, lampe éteinte."""
    rot = at(tv, T_BON, T_Q - 0.3)
    b27M = ch(T(*(B27 + np.array((0, 0.06 * ease(rot), 0)))), Ry(6 * rot)) if tv >= T_BON else None
    items = base(b27M=b27M)
    cam = cam_lerp(((TX, TY + 0.14, TZ + 0.6), (TX, TY + 0.05, TZ + 0.05), 34), ((TX, TY + 0.11, TZ + 0.52), (TX, TY + 0.045, TZ + 0.05), 34), at(tv, T_P2, T_Q))
    def post(img, cam):
        ov.paste(img, ov.pill("2 · LE CULOT", 60, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_P2))
        if T_GROS - 0.1 <= tv < T_BON:
            x, y = proj(cam, B27 + np.array((0, 0.02, 0))); ov.ring(img, x, y, 110, 130, at(tv, T_GROS - 0.1, T_GROS + 0.3), ov.YEL, 10)
            ov.paste(img, ov.pill("E27 · GROS", 52, DARK), x, 560, scale=ov.pop(tv - T_GROS))
        if T_PET - 0.1 <= tv < T_BON:
            x, y = proj(cam, B14 + np.array((0, 0.015, 0))); ov.ring(img, x, y, 70, 100, at(tv, T_PET - 0.1, T_PET + 0.3), ov.YEL, 10)
            ov.paste(img, ov.pill("E14 · PETIT", 52, DARK), x, 680, scale=ov.pop(tv - T_PET))
        if tv >= T_ETE - 0.2:
            ov.paste(img, ov.pill("LAMPE ÉTEINTE ET FROIDE", 48, HOT), W / 2, 1560, scale=ov.pop(tv - T_ETE + 0.2))
            tm = K("même")
            if tv >= tm - 0.2: ov.paste(img, ov.pill("ON PREND LE MÊME CULOT", 48, GRN), W / 2, 1690, scale=ov.pop(tv - tm + 0.2))
    return items, cam, env_led(2700, 1.0), post

def S5(tv):
    """Question à commenter : Roger, la lampe alterne jaune / blanc."""
    k = 2700 if (tv < T_Q + 1.4 or int((tv - T_Q) * 1.2) % 2 == 0) else 5000
    items = base(k=k) + rog(pos=ROG, yaw=face(ROG, CAMP, 0.1), armR=(0.3, 0.9), elbowR=1.5, armL=(0.2, 0.1), brow=0.3, mouth=talk(tv), t=tv)[0]
    cam = cam_lerp(((-0.3, 1.5, 2.6), (0.0, 1.05, -1.6), 50), ((-0.3, 1.5, 2.2), (0.0, 1.1, -1.6), 48), at(tv, T_Q, T_P3))
    def post(img, cam):
        ov.paste(img, ov.pill("ET CHEZ TOI ?", 58, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_Q))
        card(img, [("1 · LUMIÈRE JAUNE", "", (220, 150, 20)), ("2 · LUMIÈRE BLANCHE", "", BLUE)], at(tv, T_Q + 0.5, T_Q + 1.6), 540, 1440, 900, None, hl=None, fs=50)
        te = K("Écris-le")
        if tv >= te - 0.2: ov.paste(img, ov.pill("ÉCRIS 1 OU 2 EN COMMENTAIRE", 46, DARK), W / 2, 1680, scale=ov.pop(tv - te + 0.2))
    return items, cam, env_led(k, 1.0), post

def kbar(img, k, y=1580):
    """Barre de température de couleur 2200 → 6500 K avec curseur."""
    from PIL import Image as _I, ImageDraw as _D
    w, h = 860, 54; im = _I.new('RGBA', (w + 20, h + 20), (0, 0, 0, 0)); d = _D.Draw(im)
    for x in range(w):
        c = kelvin_rgb(2200 + 4300 * x / (w - 1)); d.line([(10 + x, 10), (10 + x, 10 + h)], fill=tuple(int(255 * v) for v in c) + (255,))
    d.rectangle([8, 8, w + 11, h + 11], outline=(0, 0, 0, 255), width=5)
    xx = 10 + int((k - 2200) / 4300 * (w - 1)); d.polygon([(xx - 16, 0), (xx + 16, 0), (xx, 22)], fill=(30, 30, 40, 255))
    ov.paste(img, im, W / 2, y)

def S6(tv):
    """3 · Les kelvins : le salon passe du jaune chaud (2700 K) au blanc bleuté (4000 K et plus)."""
    if tv < T_2700: k = 2700 + 2300 * (0.5 + 0.5 * math.sin((tv - T_KEL) * 3.0)) if tv >= T_KEL else 2700
    elif tv < T_4000: k = 2700
    else: k = 2700 + 2600 * ease(at(tv, T_4000, T_4000 + 1.2))
    items = base(k=k, g27=1.0)
    cam = cam_lerp(CAM_WIDE, ((-0.1, 1.5, 2.3), (0.8, 1.0, -1.2), 50), at(tv, T_P3, T_VOI))
    def post(img, cam):
        ov.tint(img, tuple(int(255 * v) for v in kelvin_rgb(k)), 0.18)
        ov.paste(img, ov.pill("3 · LES KELVINS", 60, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_P3))
        if tv >= T_KEL - 0.1: kbar(img, k)
        if tv >= T_2700 - 0.1:
            ov.paste(img, ov.pill("2700 K : SALON, CHAMBRE", 48, (200, 120, 20)), W / 2, 1700, scale=ov.pop(tv - T_2700 + 0.1)) if tv < T_4000 else \
                ov.paste(img, ov.pill("4000 K+ : CUISINE, ATELIER", 48, BLUE), W / 2, 1700, scale=ov.pop(tv - T_4000))
    return items, cam, env_led(k, 1.0), post

def S7(tv):
    """Récap : lumens, culot, kelvins."""
    items = base(g27=1.0, g14=1.0)
    cam = cam_lerp(CAM_T, CAM_T2, at(tv, T_VOI, T_CTA))
    def post(img, cam):
        tl = K("Lumens"); tc = T_CUL3; tk = K("kelvins", 3) if len([w for w in WORDS if w[0].strip(',.!?') == 'kelvins']) >= 3 else tc + 0.6
        card(img, [("LUMENS", "✓", GRN), ("CULOT", "✓", GRN), ("KELVINS", "✓", GRN)], at(tv, tl - 0.2, tk + 0.4), 540, 1520, 760, "SUR LA BOÎTE", hl=None, fs=54)
    return items, cam, env_led(2700, 1.0), post

def S8(tv):
    up = 0.3 + 2.1 * at(tv, T_CTA - 0.4, T_CTA)
    items = base() + rog(pos=ROG, yaw=face(ROG, CAMP, 0.1), armR=(up, 0.1), armL=(up, 0.1), brow=0.2,
                         mouth=max(talk(tv), 0.3) if tv < VEND else 0.5, blush=1.0, t=tv)[0]
    cam = cam_lerp((CAMP, (-0.45, 1.05, -1.6), 50), ((-0.45, 1.45, 2.0), (-0.45, 1.1, -1.6), 48), at(tv, T_CTA, VEND + TAIL))
    def post(img, cam):
        ov.tint(img, (255, 160, 70), 0.06)
    return items, cam, env_led(2700, 1.0), post

SHOTS = [(T_AVEC, S1), (T_P1, S2), (T_P2, S3), (T_Q, S4), (T_P3, S5), (T_VOI, S6), (T_CTA, S7), (99, S8)]

def sfx(P):
    P(aud.beep(0.25, 300), T_ERR, 0.5); P(aud.pop(), T_TROIS, 0.5); P(aud.pop(), K("boîte"), 0.4); P(aud.pop(), T_DER, 0.4)
    P(aud.pop(), T_P1, 0.5); P(aud.tick(), T_LUM - 0.2, 0.7); P(aud.riser(0.8), T_LUM, 0.25); P(aud.ding(), T_ENV + 0.8, 0.4)
    [P(aud.tick(), T_POUR + 0.1 * k, 0.35) for k in range(6)]; P(aud.ding(), T_NEUF + 0.4, 0.5)
    P(aud.pop(), T_P2, 0.5); P(aud.pop(), T_GROS, 0.45); P(aud.pop(), T_PET, 0.45); P(aud.tick(), T_ETE - 0.2, 0.6); P(aud.creak(0.6), T_BON + 0.3, 0.2)
    P(aud.pop(), T_Q, 0.5); P(aud.pop(), T_Q + 0.5, 0.4); P(aud.pop(), T_Q + 0.65, 0.4); P(aud.pop(), K("Écris-le"), 0.4)
    P(aud.pop(), T_P3, 0.5); P(aud.riser(1.0), T_KEL, 0.2); P(aud.pop(), T_2700, 0.45); P(aud.riser(1.2), T_4000, 0.25)
    P(aud.ding(), T_VOI, 0.5); P(aud.pop(), K("Lumens"), 0.4); P(aud.pop(), T_CUL3, 0.4)
    P(aud.pop(), T_CTA, 0.5); P(aud.pop(), T_CTA + 0.3, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_led')
