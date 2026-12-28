"""Épisode court (≈ 28 s) : « Arrête d'appuyer sur Rapide ! » — le programme éco du lave-vaisselle dure longtemps mais consomme moins :
il chauffe l'eau moins fort (≈ 45-50 °C contre 65-70 °C) et compense par un trempage plus long ; le chauffage de l'eau fait l'essentiel
de la consommation d'un cycle ; jusqu'à ≈ 40 % d'électricité en moins (exemple Selectra : 0,725 kWh en éco contre 1,2 kWh en express).
Sources : Bosch (« programme éco lave-vaisselle »), Darty (« mode éco et mode rapide »), Selectra (« lave-vaisselle programme éco ou rapide »),
consoGlobe (« pourquoi le programme éco dure près de 4 heures »), EDF (« réduire la consommation du lave-vaisselle »)."""
from epcore import *
from set_cuisine import kitchen, env_kitchen, ZB, TOP
from set_lv import *
from w_eco import WORDS, VEND, M
from kit import make_K, make_talk, face, card

OFF, TAIL = 0.3, 1.2
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("quarante", "pour", "cent"), "40 %"), (("trois", "heures."), "3 HEURES."), (("oui", "ou", "non", "?"), "OUI OU NON ?"),
         (("Oui", "ou", "non", "?"), "OUI OU NON ?")]
HL = {"ARRÊTE", "RAPIDE !", "ÉCO,", "3 HEURES.", "FOU,", "COMPTEUR.", "FORT,", "VITE.", "MOINS,", "TREMPER", "LONGTEMPS.", "DÉCOLLER.",
      "PROPRE,", "40 %", "MOINS.", "RAPIDE ?", "OUI OU NON ?"}
SUBS = build_subs(WORDS, MERGE)

T_PRENDS = K("Prends"); T_CA = K("Ça"); T_ET = K("Et"); T_LE = K("Le"); T_ECO = K("L'éco"); T_PROD = K("Le", 2); T_RES = K("Résultat")
T_ALLEZ = K("Allez"); T_TROIS = K("trois"); T_FORT = K("fort"); T_VITE = K("vite"); T_TREMPE = K("tremper"); T_DEC = K("décoller")
T_PROPRE = K("propre"); T_40 = K("quarante"); T_OUI = K("Oui")
HOOK = ("ARRÊTE D'APPUYER", "SUR RAPIDE !", T_PRENDS)
CTA = ("TU APPUIES SUR RAPIDE ?", "OUI OU NON ?", T_ALLEZ)

BLUE = (40, 120, 230); HOT = (232, 64, 52); DARK = (30, 30, 40); GRN = (40, 160, 80)
ROG = (0.15, 0, 0.35); CAMP = (-0.2, 1.5, 3.3)
CAM_WIDE = ((-0.25, 1.6, 3.9), (-0.3, 1.3, -0.5), 54)
BY_ = DY0 + DH - 0.05                         # hauteur des boutons sur le bandeau
BZ = DZF + 0.05                                 # face avant des boutons
B_RAP = np.array((DX - 0.11, BY_, BZ)); B_ECO = np.array((DX + 0.07, BY_, BZ))
SKIN = hexc('E9A47C')
CAM_PANEL = ((DX + 0.02, BY_ + 0.14, BZ + 0.9), (DX - 0.02, BY_ - 0.04, BZ), 40)
CAM_PANEL2 = ((DX - 0.01, BY_ + 0.12, BZ + 0.78), (DX - 0.02, BY_ - 0.04, BZ), 40)


def sub_y(tv):
    return 1080 if (T_CA <= tv < T_ET or tv >= T_ALLEZ) else 1330


_C2 = {}
def _mm(k, f):
    if k not in _C2: _C2[k] = f()
    return _C2[k]


def buttons(press_r=0.0, press_e=0.0, lit=None):
    """Deux gros boutons sur le bandeau : rouge (rapide) et vert (éco) ; press_* : enfoncement 0..1 ; lit : 'r' / 'e'."""
    out = []
    for p, pr, col, key in ((B_RAP, press_r, 'D9443A', 'r'), (B_ECO, press_e, '3FA34D', 'e')):
        em = 0.9 if lit == key else 0.25
        m = _mm(('btn', col, em), lambda col=col, em=em: box(0.1, 0.045, 0.014, hexc(col), emit=em))
        out.append((m, T(p[0], p[1] - 0.0225, p[2] - 0.007 - 0.006 * pr)))
    return out


def finger(tip):
    """Main de Roger qui appuie : index pointé vers -z, bout du doigt en `tip`."""
    m = _mm('finger', lambda: merge([cylinder(0.011, 0.07, 8, SKIN).xf(ch(T(0, 0, 0.0), Rx(PI / 2))),
                                     sphere(0.04, 10, 8, SKIN).xf(ch(T(0, -0.012, 0.095), S(1.0, 0.8, 1.15))),
                                     sphere(0.014, 6, 5, SKIN).xf(T(0.03, -0.01, 0.07)),
                                     cylinder(0.034, 0.16, 10, hexc('F2B21B')).xf(ch(T(0.03, -0.025, 0.11), Rz(-PI / 2 + 0.35), Rx(0.5)))]))
    return [(m, T(tip[0], tip[1], tip[2]))]


def plates_in(dirty):
    """Assiettes dans le panier du bas, sales ou propres."""
    out = []
    y = DY0 + 0.05
    for k in range(4):
        Mk = ch(T(DX - 0.08, y + 0.11, DZC - 0.15 + 0.08 * k), Rx(PI / 2 - 0.15))
        out.append((dirty_plate() if dirty else _mm('cplate', lambda: cylinder(0.11, 0.012, 16, hexc('FBFBF7'), emit=0.25)), Mk))
    return out


def scene(rog_kw=None, tv=0.0, dopen=0.0, extra=(), press_r=0.0, press_e=0.0, lit=None, plates=None):
    items = list(kitchen(True)) + tub() + door(dopen) + basket(0.0, False) + arm(tv * 6 if dopen < 0.5 else 0.0)
    if dopen < 0.2: items += buttons(press_r, press_e, lit)
    if plates is not None: items += plates_in(plates)
    items += list(extra)
    if rog_kw is not None: items += rog(t=tv, **rog_kw)[0]
    return items


def roger_kw(tv, **kw):
    d = dict(pos=ROG, yaw=face(ROG, CAMP, 0.0), armR=(0.3, 0.9), elbowR=1.5, armL=(0.2, 0.1), brow=0.0, mouth=talk(tv))
    d.update(kw); return d


def label(img, cam, p, txt, col, sc=1.0, dy=-95):
    x, y = proj(cam, p); ov.paste(img, ov.pill(txt, 46, col), x, y + dy, scale=sc)


def taps(tv, t0, period, n):
    """Enfoncement d'un bouton : n petits appuis répétés."""
    if tv < t0: return 0.0
    k = (tv - t0) / period
    if k >= n: return 0.0
    u = k - int(k); return math.sin(math.pi * min(1.0, u / 0.5)) if u < 0.5 else 0.0


# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : le doigt appuie et ré-appuie sur RAPIDE."""
    pr = taps(tv, -0.3, 0.45, 4)
    tip = B_RAP + np.array((0, 0, 0.003 - 0.006 * pr + 0.03 * (1 - min(1.0, (tv + 0.3) / 0.3))))
    items = scene(tv=tv, press_r=pr, lit='r', extra=finger(tip))
    cam = cam_lerp(CAM_PANEL, CAM_PANEL2, ease(at(tv, -0.3, T_PRENDS)))
    def post(img, cam):
        label(img, cam, B_RAP, "RAPIDE", HOT)
        label(img, cam, B_ECO, "ÉCO", GRN, dy=95)
        if tv > 0.25:
            x, y = proj(cam, B_RAP); ov.ring(img, x, y, 150, 110, at(tv, 0.25, 0.7), HOT)
    return items, cam, env_kitchen(), post


def S2(tv):
    """Le doigt glisse vers ÉCO et appuie : « même s'il dure trois heures »."""
    mv = ease(at(tv, T_PRENDS, T_PRENDS + 0.6))
    pe = taps(tv, T_PRENDS + 0.6, 0.6, 1)
    tip = lerp(B_RAP, B_ECO, mv) + np.array((0, 0, 0.003 - 0.006 * pe + 0.025 * math.sin(math.pi * mv)))
    items = scene(tv=tv, press_e=pe, lit='e' if tv > T_PRENDS + 0.7 else 'r', extra=finger(tip))
    cam = cam_lerp(CAM_PANEL2, ((DX + 0.05, BY_ + 0.11, BZ + 0.7), (DX + 0.04, BY_ - 0.04, BZ), 40), at(tv, T_PRENDS, T_CA))
    def post(img, cam):
        label(img, cam, B_ECO, "ÉCO", GRN, sc=ov.pop(tv - T_PRENDS) * (1.25 if tv > T_PRENDS + 0.7 else 1.0))
        if tv >= T_TROIS - 0.2:
            ov.paste(img, ov.pill("3 HEURES", 72, DARK), W / 2, 1600, scale=ov.pop(tv - T_TROIS + 0.2))
    return items, cam, env_kitchen(), post


def S3(tv):
    """Roger : « Ça paraît fou, hein ? »"""
    items = scene(rog_kw=roger_kw(tv, armR=(0.9, 0.2), armL=(0.9, 0.2), brow=0.6), tv=tv, lit='e')
    cam = cam_lerp(CAM_WIDE, ((-0.25, 1.55, 3.5), (-0.3, 1.32, -0.5), 52), at(tv, T_CA, T_ET))
    def post(img, cam):
        ov.paste(img, ov.text_img("3 H > 30 MIN ?!", 110, ov.YEL), W / 2, 330, scale=ov.pop(tv - T_CA, 0.2))
    return items, cam, env_kitchen(), post


def thermo(img, x, y, temp, col, title):
    ov.paste(img, ov.pill(title, 50, col), x, y - 330)
    ov.gauge(img, x - 55, y - 260, 110, 520, min(1.0, temp / 75.0), " ", f"{int(temp)} °C", col)


def S4(tv):
    """« Regarde le compteur » : le rapide chauffe l'eau à fond (vapeur, compteur qui s'emballe)."""
    hot = ease(at(tv, T_LE, T_VITE + 0.3))
    items = scene(tv=tv, dopen=0.0, lit='r')
    items += smoke(tv, T_LE, tv, (DX, DY0 + DH + 0.02, DZF + 0.03), 10 * hot + 0.5, 1.4, (0.0, 0.25, 0.08), 0.06, 0.03, 0.1,
                   hexc('FFFFFF'), hexc('EAF2F8'), 7, emit=0.6) if tv > T_LE else []
    cam = cam_lerp(((DX + 0.55, 1.15, 0.9), (DX, 0.55, DZF), 50), ((DX + 0.45, 1.1, 0.75), (DX, 0.55, DZF), 48), at(tv, T_ET, T_ECO))
    def post(img, cam):
        ov.paste(img, ov.pill("LE COMPTEUR", 60, DARK), W / 2, 300, scale=ov.pop(tv - T_ET))
        if tv >= T_LE - 0.1:
            thermo(img, 250, 800, 20 + 48 * hot, HOT, "RAPIDE")
            kwh = 1.2 * hot
            ov.paste(img, ov.text_img(f"{kwh:.1f} kWh".replace('.', ','), 96, ov.YEL), 700, 700, scale=ov.pop(tv - T_LE + 0.1))
        if tv >= T_FORT - 0.1:
            ov.paste(img, ov.pill("TRÈS CHAUD, TRÈS VITE", 56, HOT), W / 2, 1600, scale=ov.pop(tv - T_FORT + 0.1))
    return items, cam, env_kitchen(), post


def S5(tv):
    """L'éco chauffe moins et laisse tremper : porte ouverte, eau tiède, bulles."""
    warm = ease(at(tv, T_ECO, T_ECO + 1.2))
    items = scene(tv=tv, dopen=0.0 + 0.0, lit='e')
    cam = cam_lerp(((DX + 0.55, 1.15, 0.9), (DX, 0.55, DZF), 50), ((DX + 0.4, 1.05, 0.7), (DX, 0.55, DZF), 46), at(tv, T_ECO, T_PROD))
    def post(img, cam):
        thermo(img, 250, 800, 20 + 28 * warm, BLUE, "ÉCO")
        ov.paste(img, ov.text_img("0,7 kWh", 96, ov.YEL), 700, 700, scale=ov.pop(tv - T_ECO))
        if tv >= T_TREMPE - 0.2:
            u = at(tv, T_TREMPE - 0.2, T_PROD)
            ov.paste(img, ov.pill(f"TREMPAGE {int(30 + 150 * u)} MIN", 56, BLUE), W / 2, 1600, scale=ov.pop(tv - T_TREMPE + 0.2))
    return items, cam, env_kitchen(), post


def S6(tv):
    """Dans la cuve : le produit décolle tout, les assiettes passent de sales à propres."""
    clean = tv >= T_DEC + 0.25
    items = scene(tv=tv, dopen=1.0, plates=not clean)
    items += [] if True else smoke(tv, T_PROD, tv, (DX + 0.12, DY0 + 0.2, DZC - 0.1), 1.5, 1.2, (0.0, 0.12, 0.05), 0.1, 0.015, 0.035, hexc('FFFFFF'), hexc('DDEBF7'), 9, emit=0.6)
    cam = cam_lerp(((DX + 0.02, 0.7, 0.4), (DX - 0.08, 0.2, DZC), 44), ((DX + 0.0, 0.62, 0.3), (DX - 0.08, 0.2, DZC), 42), at(tv, T_PROD, T_RES))
    def post(img, cam):
        ov.paste(img, ov.pill("LE PRODUIT A LE TEMPS", 54, BLUE), W / 2, 300, scale=ov.pop(tv - T_PROD))
        if clean:
            ov.paste(img, ov.check_icon(80), W / 2 + 300, 760, scale=ov.pop(tv - T_DEC - 0.25, 0.2))
            ov.paste(img, ov.pill("TOUT SE DÉCOLLE", 60, GRN), W / 2, 1600, scale=ov.pop(tv - T_DEC - 0.25))
    return items, cam, env_kitchen(), post


def S7(tv):
    """Preuve : vaisselle propre + deux barres : 1,2 kWh contre 0,7 kWh → jusqu'à −40 %."""
    items = scene(tv=tv, dopen=1.0, plates=False)
    cam = cam_lerp(((DX + 0.0, 0.62, 0.3), (DX - 0.08, 0.2, DZC), 42), ((DX + 0.1, 0.95, 0.75), (DX - 0.05, 0.3, DZC), 48), at(tv, T_RES, T_ALLEZ))
    def post(img, cam):
        ov.paste(img, ov.pill("PROPRE", 64, GRN), W / 2, 300, scale=ov.pop(tv - T_RES))
        if tv >= T_RES + 0.3:
            u = at(tv, T_RES + 0.3, T_RES + 1.2)
            ov.gauge(img, 260, 560, 130, 560, 0.85 * u, " ", "RAPIDE 1,2", HOT)
            ov.gauge(img, 690, 560, 130, 560, 0.5 * u, " ", "ÉCO 0,7", GRN)
        if tv >= T_40 - 0.2:
            ov.paste(img, ov.text_img("JUSQU'À −40 %", 120, ov.YEL), W / 2, 1600, scale=ov.pop(tv - T_40 + 0.2, 0.2))
    return items, cam, env_kitchen(), post


def S8(tv):
    """Question finale."""
    up = 0.3 + 1.9 * at(tv, T_OUI - 0.3, T_OUI + 0.1)
    items = scene(rog_kw=roger_kw(tv, armR=(up, 0.1), armL=(0.3, 0.9), elbowL=1.5, brow=0.35,
                                  mouth=max(talk(tv), 0.25) if tv < VEND else 0.5, blush=1.0 if tv > VEND else 0.0), tv=tv, lit='e')
    cam = cam_lerp(CAM_WIDE, ((-0.25, 1.55, 3.5), (-0.3, 1.32, -0.5), 52), at(tv, T_ALLEZ, VEND + TAIL))
    def post(img, cam):
        if tv >= T_OUI - 0.2:
            card(img, [("OUI", "", HOT), ("NON", "", GRN)], at(tv, T_OUI - 0.2, T_OUI + 0.6), 540, 1620, 600, None, hl=None, fs=60)
    return items, cam, env_kitchen(), post


SHOTS = [(T_PRENDS, S1), (T_CA, S2), (T_ET, S3), (T_ECO, S4), (T_PROD, S5), (T_RES, S6), (T_ALLEZ, S7), (99, S8)]


def sfx(P):
    for k in range(4): P(aud.tick(), -0.3 + 0.45 * k + 0.1, 0.6)
    P(aud.beep(0.12, 900), 0.2, 0.4)
    P(aud.tick(), T_PRENDS + 0.7, 0.7); P(aud.ding(), T_PRENDS + 0.75, 0.4); P(aud.pop(), T_TROIS, 0.5)
    P(aud.pop(), T_CA, 0.5); P(aud.pop(), T_ET, 0.5); P(aud.hiss(1.6), T_LE, 0.3); P(aud.pop(), T_FORT, 0.4)
    P(aud.pop(), T_ECO, 0.5); P(aud.pop(), T_TREMPE, 0.4)
    P(aud.pop(), T_PROD, 0.5); P(aud.ding(), T_DEC + 0.25, 0.6)
    P(aud.pop(), T_RES, 0.5); P(aud.ding(), T_40, 0.6)
    P(aud.pop(), T_ALLEZ, 0.5); P(aud.pop(), T_OUI, 0.5); P(aud.pop(), VEND + 0.2, 0.6)


if __name__ == '__main__':
    main('ep_eco')
