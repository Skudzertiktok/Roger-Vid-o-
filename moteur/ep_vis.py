"""Épisode court (30 s, 12 h) : « Ta vis tourne dans le vide ? Arrête de forcer ! » — l'élastique large posé à plat sur la tête
abîmée, le tournevis appuyé fort par-dessus, on tourne doucement : le caoutchouc remplit l'empreinte et donne de l'adhérence, la vis
remonte. Si ça glisse encore, on arrête (sinon on abîme davantage) et on prend un élastique neuf ; marche aussi avec un chiffon fin.
Sources : Accu (« comment retirer une vis dénudée » : élastique large entre la pointe et la tête, basse vitesse et couple élevé, arrêter
si l'embout ne prend pas), info.fr (guide « retirer une vis foirée » : élastique épais à plat sur toute la tête), iFixit (guide 13213)."""
from epcore import *
from set_bed import bedroom, outside, sashes, env_bed, ZW
from set_vis import batten, screw, second_screw, driver_at, band, rag, shavings, imprint, HP, SL
from w_vis import WORDS, VEND, M
from kit import make_K, make_talk, face, card

OFF, TAIL = 0.3, 1.2
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("oui", "ou", "non", "!"), "OUI OU NON !")]
HL = {"VIS", "VIDE ?", "ARRÊTE", "FORCER !", "TIROIR", "ÉLASTIQUE.", "LARGE,", "ÉPAIS.", "PLAT", "TÊTE", "APPUIES", "FORT.", "DOUCEMENT.",
      "CAOUTCHOUC", "REMPLIT", "ACCROCHE.", "REMONTE", "SEULE !", "GLISSE", "ARRÊTES,", "NEUF.", "CHIFFON", "FIN.", "OUI OU NON !"}
SUBS = build_subs(WORDS, MERGE)

T_ARR = K("Arrête"); T_LE = K("Le"); T_ELA = K("élastique"); T_TU = K("Tu"); T_PUIS = K("Puis"); T_ETLA = K("Et"); T_REG = K("Regarde")
T_LA = K("La"); T_SI = K("Si"); T_CA = K("Ça"); T_Q = K("Tu", 2); T_ECR = K("Écris")
HOOK = ("TA VIS TOURNE", "DANS LE VIDE ?", T_LE)
CTA = ("TU LE SAVAIS,", "CE COUP-LÀ ?", T_Q)

BLUE = (40, 120, 230); HOT = (232, 64, 52); GRN = (40, 160, 80)
ROG = (0.95, 0, -1.55); CAMP = (0.9, 1.5, 1.6)
HX, HY, HZ = HP
CAM_CLOSE = ((HX + 0.12, HY + 0.07, HZ + 0.42), (HX + 0.0, HY - 0.005, HZ), 34)
CAM_MACRO = ((HX + 0.03, HY + 0.035, HZ + 0.13), (HX, HY, HZ), 34)
CAM_SIDE = ((HX + 0.3, HY + 0.08, HZ + 0.3), (HX, HY - 0.01, HZ + 0.06), 38)
CAM_ROG = ((CAMP, (1.2, 1.15, -2.0), 50), ((0.95, 1.5, 1.15), (1.2, 1.2, -2.0), 48))

def sub_y(tv):
    roger = (T_ARR <= tv < T_LE) or tv >= T_Q
    return 1080 if roger else 1320

def scene(extra=()):
    return list(bedroom()) + list(outside()) + sashes(0.0) + batten() + second_screw() + list(extra)

def rpose(tv, **kw):
    d = dict(pos=ROG, yaw=face(ROG, CAMP, -0.1), armL=(0.2, 0.1), armR=(0.2, 0.1), brow=0.2, mouth=talk(tv), t=tv); d.update(kw); return d

# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : le tournevis tourne, patine, la vis ne bouge pas, des copeaux brillent."""
    items = scene(screw(0.0, 0.0) + driver_at(1.0, tv * 9, wob=1.0, t=tv) + shavings(at(tv, 0.3, 1.6)))
    cam = cam_lerp(((HX + 0.2, HY + 0.07, HZ + 0.3), (HX + 0.02, HY, HZ + 0.04), 38), ((HX + 0.14, HY + 0.05, HZ + 0.2), (HX, HY, HZ + 0.02), 36), ease(at(tv, 0, T_ARR)))
    def post(img, cam):
        if tv > 0.7:
            x, y = proj(cam, (HX, HY, HZ)); ov.ring(img, x, y, 120, 120, at(tv, 0.7, 1.2), HOT)
        if tv > 1.0:
            ov.paste(img, ov.pill("ÇA PATINE", 58, HOT), W / 2, 1500, scale=ov.pop(tv - 1.0))
    return items, cam, env_bed(), post

def S2(tv):
    """Roger : « Arrête de forcer ! »"""
    items = scene(screw(0.0, 0.0)) + rog(**rpose(tv, armR=(0.4, 1.3), elbowR=1.1, armL=(0.3, 0.2), brow=0.6))[0]
    cam = cam_lerp(*CAM_ROG, at(tv, T_ARR, T_LE + 0.4))
    return items, cam, env_bed(), lambda img, cam: None

def S3(tv):
    """L'élastique arrive en tournoyant devant la vis abîmée."""
    u = ease(at(tv, T_LE + 0.1, T_ELA + 0.2))
    p = lerp(np.array((HX + 0.12, HY + 0.1, HZ + 0.25)), np.array((HX + 0.0, HY + 0.015, HZ + 0.09)), u)
    Mb = ch(T(*p), Ry(1.4 * (1 - u) + 0.15 * math.sin(tv * 3)), Rx(0.6 * (1 - u)))
    items = scene(screw(0.0, 0.0) + band(Mb))
    cam = cam_lerp(((HX + 0.2, HY + 0.1, HZ + 0.5), (HX + 0.02, HY + 0.01, HZ + 0.05), 36), CAM_CLOSE, at(tv, T_LE, T_TU))
    def post(img, cam):
        if tv >= K("tiroir") - 0.2: ov.paste(img, ov.pill("UN TRUC DE TON TIROIR", 50, BLUE), W / 2, 300, scale=ov.pop(tv - K("tiroir") + 0.2))
        if tv >= T_ELA - 0.15: ov.paste(img, ov.pill("UN ÉLASTIQUE", 64, ov.ORANGE), W / 2, 1480, scale=ov.pop(tv - T_ELA + 0.15))
        if tv >= K("large") - 0.1: ov.paste(img, ov.pill("LARGE ET ÉPAIS", 50, GRN), W / 2, 1600, scale=ov.pop(tv - K("large") + 0.1))
    return items, cam, env_bed(), post

def S4(tv):
    """Posé à plat sur la tête de la vis."""
    u = ease(at(tv, T_TU, T_TU + 0.8))
    p = lerp(np.array((HX, HY + 0.015, HZ + 0.09)), np.array((HX, HY, HZ + 0.0068)), u)
    items = scene(screw(0.0, 0.0) + band(T(*p)))
    cam = cam_lerp(CAM_CLOSE, ((HX + 0.06, HY + 0.05, HZ + 0.24), (HX, HY, HZ), 34), at(tv, T_TU, T_PUIS))
    def post(img, cam):
        ov.paste(img, ov.pill("À PLAT SUR LA TÊTE", 58, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_TU))
        x, y = proj(cam, (HX, HY, HZ))
        ov.arrow(img, [(x + 190, y - 170), (x + 40, y - 40)], at(tv, T_TU + 0.6, T_TU + 1.1), ov.YEL)
    return items, cam, env_bed(), post

def S5(tv):
    """Le tournevis arrive et appuie fort par-dessus."""
    u = ease(at(tv, T_PUIS + 0.1, T_PUIS + 1.0))
    pr = at(tv, T_PUIS + 1.0, T_PUIS + 1.4)
    items = scene(screw(0.0, 0.0) + band(wrap=0.6 * pr) + driver_at(pr, 0.0, back=0.18 * (1 - u)))
    cam = cam_lerp(CAM_SIDE, ((HX + 0.26, HY + 0.06, HZ + 0.26), (HX, HY - 0.01, HZ + 0.05), 36), at(tv, T_PUIS, T_ETLA))
    def post(img, cam):
        ov.paste(img, ov.pill("TU APPUIES FORT", 60, BLUE), W / 2, 300, scale=ov.pop(tv - T_PUIS))
        if pr > 0.5:
            x, y = proj(cam, (HX, HY, HZ + 0.2)); x2, y2 = proj(cam, (HX, HY, HZ + 0.06))
            ov.arrow(img, [(x, y - 60), (x2, y2 - 60)], at(tv, T_PUIS + 1.1, T_PUIS + 1.5), ov.YEL)
    return items, cam, env_bed(), post

def S6(tv):
    """On tourne doucement : cette fois la vis suit."""
    r = -1.4 * at(tv, T_ETLA + 0.3, T_REG + 0.3)
    items = scene(screw(0.08 * at(tv, T_ETLA + 0.3, T_REG + 0.3), r) + band(wrap=0.6) + driver_at(1.0, r))
    cam = cam_lerp(((HX + 0.26, HY + 0.06, HZ + 0.26), (HX, HY - 0.01, HZ + 0.05), 36), ((HX + 0.3, HY + 0.12, HZ + 0.24), (HX, HY, HZ + 0.05), 38), at(tv, T_ETLA, T_REG))
    def post(img, cam):
        ov.paste(img, ov.pill("TU TOURNES DOUCEMENT", 56, BLUE), W / 2, 300, scale=ov.pop(tv - T_ETLA))
        x, y = proj(cam, (HX, HY + 0.05, HZ + 0.12))
        ov.arrow(img, [(x + 90, y - 30), (x, y - 70), (x - 90, y - 30)], at(tv, T_ETLA + 0.3, T_ETLA + 0.9), ov.YEL)
    return items, cam, env_bed(), post

def S7(tv):
    """Gros plan : le caoutchouc remplit l'empreinte abîmée (vue sans le tournevis, élastique enfoncé)."""
    zb = HZ + 0.0068 + 0.08 * SL
    items = scene(screw(0.08, -1.4) + band(T(HX, HY, zb), wrap=1.0) + (imprint(ch(T(HX, HY, zb + 0.0012), Rz(-1.4))) if tv > T_REG + 0.4 else []))
    cam = cam_lerp(((HX + 0.05, HY + 0.05, HZ + 0.2), (HX, HY, HZ + 0.004), 32), CAM_MACRO, ease(at(tv, T_REG, T_LA)))
    def post(img, cam):
        ov.paste(img, ov.pill("LE CAOUTCHOUC REMPLIT", 52, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_REG - 0.2))
        if tv >= K("accroche") - 0.2:
            ov.paste(img, ov.pill("ÇA ACCROCHE", 64, GRN), W / 2, 1480, scale=ov.pop(tv - K("accroche") + 0.2))
    return items, cam, env_bed(), post

def S8(tv):
    """Preuve : la vis remonte toute seule et sort du tasseau."""
    u = at(tv, T_LA, T_SI - 0.2)
    r = -1.4 - 14 * u
    items = scene(screw(0.1 + 0.9 * ease(u), r) + band(T(HX, HY, HZ + 0.0068 + (0.1 + 0.9 * ease(u)) * SL), wrap=0.6) +
                  driver_at(1.0, r, back=(0.1 + 0.9 * ease(u)) * SL))
    cam = cam_lerp(((HX - 0.26, HY + 0.07, HZ + 0.24), (HX, HY, HZ + 0.03), 40), ((HX - 0.3, HY + 0.09, HZ + 0.16), (HX, HY, HZ + 0.04), 42), at(tv, T_LA, T_SI))
    def post(img, cam):
        if tv >= T_LA + 0.6:
            x, y = proj(cam, (HX, HY, HZ + 0.03)); ov.paste(img, ov.check_icon(80), x, y - 170, scale=ov.pop(tv - T_LA - 0.6))
        ov.paste(img, ov.pill("ELLE REMONTE !", 64, GRN), W / 2, 300, scale=ov.pop(tv - T_LA))
    return items, cam, env_bed(), post

def S9(tv):
    """Si ça glisse : on arrête et on prend un élastique neuf."""
    u = ease(at(tv, K("élastique", 2) - 0.4, K("élastique", 2) + 0.3))
    old = band(ch(T(HX + 0.15 * u, HY - 0.1 * u * u, HZ + 0.0068 + 0.15 * u), Rz(1.5 * u)), wrap=0.6 * (1 - u))
    new = band(ch(T(HX - 0.2 * (1 - u), HY + 0.06 * (1 - u), HZ + 0.0068 + 0.04 * (1 - u))), col='3F8FE0') if u > 0.01 else []
    items = scene(screw(0.0, 0.0) + old + new)
    cam = cam_lerp(((HX + 0.08, HY + 0.06, HZ + 0.3), (HX, HY, HZ), 36), ((HX + 0.05, HY + 0.07, HZ + 0.36), (HX, HY + 0.01, HZ), 38), at(tv, T_SI, T_CA))
    def post(img, cam):
        ov.paste(img, ov.pill("ÇA GLISSE ? TU ARRÊTES", 52, HOT), W / 2, 300, scale=ov.pop(tv - T_SI))
        if tv >= K("élastique", 2) - 0.3: ov.paste(img, ov.pill("ÉLASTIQUE NEUF", 60, BLUE), W / 2, 1480, scale=ov.pop(tv - K("élastique", 2) + 0.3))
    return items, cam, env_bed(), post

def S10(tv):
    """Variante : un bout de chiffon fin."""
    u = ease(at(tv, T_CA, T_CA + 0.7))
    items = scene(screw(0.0, 0.0) + rag(ch(T(HX, HY + 0.12 * (1 - u), HZ + 0.008 + 0.06 * (1 - u)), Rz(0.3))) +
                  driver_at(at(tv, T_CA + 0.8, T_CA + 1.1), 0.0, back=0.15 * (1 - at(tv, T_CA + 0.5, T_CA + 1.0)) + 0.0025))
    cam = cam_lerp(CAM_SIDE, ((HX + 0.22, HY + 0.08, HZ + 0.32), (HX, HY, HZ + 0.06), 38), at(tv, T_CA, T_Q))
    def post(img, cam):
        ov.paste(img, ov.pill("OU UN CHIFFON FIN", 58, ov.ORANGE), W / 2, 1480, scale=ov.pop(tv - T_CA - 0.2))
    return items, cam, env_bed(), post

def S11(tv):
    """Question finale."""
    up = 0.3 + 1.9 * at(tv, T_ECR - 0.3, T_ECR + 0.1)
    items = scene(screw(1.0, 0.0)) + rog(**rpose(tv, armR=(up, 0.1), armL=(0.3, 0.9), elbowL=1.5, brow=0.35,
                                                 mouth=max(talk(tv), 0.25) if tv < VEND else 0.5, blush=1.0 if tv > VEND else 0.0))[0]
    cam = cam_lerp(*CAM_ROG, at(tv, T_Q, VEND + TAIL))
    def post(img, cam):
        if tv >= T_ECR - 0.2:
            card(img, [("OUI", "", GRN), ("NON", "", HOT)], at(tv, T_ECR - 0.2, T_ECR + 0.6), 540, 1620, 600, None, hl=None, fs=60)
    return items, cam, env_bed(), post

SHOTS = [(T_ARR, S1), (T_LE, S2), (T_TU, S3), (T_PUIS, S4), (T_ETLA, S5), (T_REG, S6), (T_LA, S7), (T_SI, S8), (T_CA, S9), (T_Q, S10), (99, S11)]

def sfx(P):
    P(aud.hiss(max(0.85, T_ARR)), 0.0, 0.25)
    for k in range(int(T_ARR / 0.18)): P(aud.tick(), 0.1 + 0.18 * k, 0.5)
    P(aud.pop(), T_ARR, 0.5); P(aud.pop(), K("tiroir"), 0.4); P(aud.ding(), T_ELA, 0.4)
    P(aud.pop(), T_TU, 0.5); P(aud.plink(), T_TU + 0.8, 0.4)
    P(aud.pop(), T_PUIS, 0.5); P(aud.clunk(), T_PUIS + 1.0, 0.4)
    P(aud.creak(), T_ETLA + 0.3, 0.3); P(aud.pop(), T_REG, 0.4); P(aud.ding(), K("accroche"), 0.5)
    P(aud.creak(), T_LA, 0.35); P(aud.ding(), T_LA + 0.6, 0.6)
    P(aud.pop(), T_SI, 0.5); P(aud.pop(), K("élastique", 2), 0.4); P(aud.pop(), T_CA, 0.5)
    P(aud.pop(), T_Q, 0.5); P(aud.pop(), T_ECR, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_vis')
