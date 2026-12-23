"""Épisode long (62 s, 18 h) : « Ton aspirateur n'aspire plus rien ? Le jette pas ! » — 3 vérifications en 5 minutes :
1/3 le sac ou le bac (un sac colmaté de poussière fine bouche même à moitié vide ; le changer aux deux tiers ; vider le bac après chaque
ménage) ; 2/3 les filtres (souvent deux : devant le moteur et à la sortie ; les tapoter au-dessus de la poubelle ; lavables : eau claire
puis 24 h de séchage, un filtre humide peut abîmer le moteur) ; 3/3 la pépite : la brosse (cheveux enroulés, coup de ciseaux) et le
tuyau (bille qui ne ressort pas = bouché, manche à balai).
Sources : Darty SAV (« mon aspirateur n'aspire plus correctement » : sac colmaté, filtres, filtre humide = risque pour le moteur,
bille dans le tube, manche à balai), Test-Achats (repair guide aspirateurs), Bosch (« pourquoi mon aspirateur n'aspire pas »), Spareka."""
from epcore import *
from set_tv import tv_corner, env_tv
from set_aspi import (body, bag, motor_filter, exit_filter, brush_head, assembly, crumbs, dust_cloud, trash, scissors, marble, plug,
                      towel_flat, rod, VB, BR, HD, NOZ, GREY)
from w_aspi import WORDS, VEND, M
from kit import make_K, make_talk, face, card

OFF, TAIL = 0.3, 1.2
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("oui", "ou", "non", "!"), "OUI OU NON !"), (("oui", "ou", "non", "?"), "OUI OU NON ?")]
HL = {"ASPIRATEUR", "RIEN ?", "JETTE", "PAS !", "TROISIÈME,", "PERSONNE", "SAC,", "BAC.", "VIDE,", "FINE", "BOUCHE.", "TIERS,", "DÉBORDE.",
      "VIDES", "DÉBORDE ?", "MALIN", "FILTRES.", "MOTEUR,", "SORTIE.", "TAPOTES", "POUBELLE.", "LAVABLES ?", "RINCES", "ROBINET,", "SURTOUT,", "SÉCHER", "HEURES.",
      "MOUILLÉ,", "ABÎME", "PÉPITE", "TUYAU", "BROSSE.", "CHEVEUX", "PARTOUT.", "CISEAUX,", "TOURNE", "BILLE", "BOUCHÉ.", "BALAI,", "REPART.",
      "BRUIT !", "OUI", "AVANT.", "OUI OU NON !", "OUI OU NON ?"}
SUBS = build_subs(WORDS, MERGE)

T_LE = K("Le"); T_TROIS = K("Trois"); T_PREM = K("Premier"); T_MEME = K("Même"); T_UNSAC = K("Un"); T_UNBAC = K("Un", 2)
T_Q1 = K("Alors"); T_ECR = K("Écris"); T_DEUX = K("Deuxième"); T_YEN = K("Y'en"); T_TAP = K("Tu"); T_SILS = K("Lavables"); T_MOUI = K("Un", 3)
T_TROI = K("Troisième"); T_RET = K("Tu", 3); T_CIS = K("Un", 4); T_ETP = K("Et"); T_ELLE = K("Elle"); T_MAN = K("Un", 5)
T_REB = K("Tu", 4); T_BON = K("Bon"); T_ETT = K("Et", 2)
HOOK = ("TON ASPIRATEUR", "N'ASPIRE PLUS ?", T_TROIS)
CTA = ("ET TOI,", "OUI OU NON ?", T_BON)

BLUE = (40, 120, 230); HOT = (232, 64, 52); GRN = (40, 160, 80)
ROG = (-0.55, 0, 0.2); CAMP = (-0.2, 1.5, 3.3)
CAM_ROG = ((CAMP, (-0.5, 1.1, 0.0), 48), ((-0.3, 1.45, 2.8), (-0.5, 1.15, 0.0), 46))
VX, VY, VZ = VB
CAM_BODY = ((VX - 0.3, 1.0, VZ + 0.75), (VX + 0.0, 0.15, VZ), 42)
CAM_IN = ((VX - 0.12, 0.85, VZ + 0.38), (VX - 0.02, 0.12, VZ), 40)

def sub_y(tv):
    roger = (T_LE <= tv < T_TROIS) or (T_Q1 <= tv < T_DEUX) or tv >= T_BON
    return 1080 if roger else 1320

def scene(extra=()):
    return list(tv_corner()) + list(extra)

def rpose(tv, **kw):
    d = dict(pos=ROG, yaw=face(ROG, CAMP, 0.1), armL=(0.2, 0.1), armR=(0.2, 0.1), brow=0.2, mouth=talk(tv), t=tv); d.update(kw); return d

def step(img, tv, t0, n, txt, col=ov.ORANGE):
    ov.paste(img, ov.pill(f"{n}/3  {txt}", 56, col), W / 2, 300, scale=ov.pop(tv - t0))

# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : la brosse passe et repasse, les miettes restent sur le tapis."""
    run = tv * 4.5
    items = scene(body() + assembly(run=run) + crumbs(1.0))
    cam = cam_lerp(((BR[0] + 0.3, 0.65, BR[2] + 0.95), (BR[0] + 0.05, 0.08, BR[2] + 0.2), 46), ((BR[0] + 0.2, 0.5, BR[2] + 0.8), (BR[0], 0.06, BR[2] + 0.22), 44), ease(at(tv, 0, T_LE)))
    def post(img, cam):
        if tv > 0.9:
            x, y = proj(cam, BR + np.array((0, 0, 0.22))); ov.ring(img, x, y, 200, 90, at(tv, 0.9, 1.4), HOT)
            ov.paste(img, ov.pill("RIEN NE PART", 58, HOT), W / 2, 1500, scale=ov.pop(tv - 1.1))
    return items, cam, env_tv(), post

def S2(tv):
    """Roger : « Le jette pas ! »"""
    items = scene(body() + assembly() + crumbs(1.0)) + rog(**rpose(tv, armR=(0.4, 1.3), elbowR=1.1, armL=(0.3, 0.2), brow=0.6))[0]
    cam = cam_lerp(*CAM_ROG, at(tv, T_LE, T_TROIS + 0.3))
    return items, cam, env_tv(), lambda img, cam: None

def S3(tv):
    """Trois vérifs, cinq minutes, et la 3e, presque personne ne la connaît."""
    items = scene(body() + assembly())
    cam = cam_lerp(((0.5, 1.35, 1.6), (0.55, 0.2, 0.05), 46), ((0.5, 1.2, 1.35), (0.6, 0.18, 0.05), 44), at(tv, T_TROIS, T_PREM))
    def post(img, cam):
        ov.paste(img, ov.pill("3 VÉRIFS · 5 MINUTES", 58, BLUE), W / 2, 300, scale=ov.pop(tv - T_TROIS))
        if tv >= K("troisième") - 0.2:
            card(img, [("1/3", "", GRN), ("2/3", "", GRN), ("3/3", "???", HOT)], at(tv, K("troisième") - 0.2, K("troisième") + 0.6), 540, 1420, 520, None, hl=2, fs=56)
    return items, cam, env_tv(), post

def S4(tv):
    """1/3 : on ouvre le capot, le sac paraît à moitié vide mais il est gris de poussière fine."""
    lid = at(tv, T_PREM + 0.2, T_PREM + 1.0)
    items = scene(body(lid) + bag(0.55, clog=at(tv, T_MEME + 0.5, T_UNSAC - 0.3) * 0.9 + 0.1) + assembly())
    cam = cam_lerp(CAM_BODY, CAM_IN, ease(at(tv, T_PREM, T_MEME + 0.5)))
    def post(img, cam):
        step(img, tv, T_PREM, 1, "LE SAC OU LE BAC")
        if tv >= T_MEME:
            ov.paste(img, ov.pill("À MOITIÉ VIDE...", 54, BLUE), W / 2, 1480, scale=ov.pop(tv - T_MEME))
        if tv >= K("bouche") - 0.2:
            ov.paste(img, ov.pill("...MAIS BOUCHÉ", 60, HOT), W / 2, 1600, scale=ov.pop(tv - K("bouche") + 0.2))
    return items, cam, env_tv(), post

def S5(tv):
    """Sac changé aux deux tiers (jauge), bac vidé après chaque ménage."""
    u = ease(at(tv, T_UNSAC + 1.2, T_UNBAC))
    old = bag(0.9, M=ch(T(VX - 0.04 + 0.45 * u, 0.1 + 0.25 * u - 0.2 * u * u, VZ - 0.1 * u)), clog=1.0)
    new = bag(0.3, M=ch(T(VX - 0.04, 0.1 + 0.4 * (1 - u), VZ)), clog=0.0) if u > 0.3 else []
    items = scene(body(1.0) + old + new)
    cam = cam_lerp(CAM_IN, ((VX - 0.3, 0.95, VZ + 0.6), (VX + 0.05, 0.2, VZ), 44), at(tv, T_UNSAC, T_Q1))
    def post(img, cam):
        step(img, tv, T_PREM, 1, "LE SAC OU LE BAC")
        ov.gauge(img, 120, 1250, 70, 420, 0.67, "", "2/3", (240, 160, 40))
        if tv >= K("tiers") - 0.2: ov.paste(img, ov.pill("SAC : AUX 2/3", 58, GRN), W / 2, 1480, scale=ov.pop(tv - K("tiers") + 0.2))
        if tv >= T_UNBAC: ov.paste(img, ov.pill("BAC : APRÈS CHAQUE MÉNAGE", 48, BLUE), W / 2, 1600, scale=ov.pop(tv - T_UNBAC))
    return items, cam, env_tv(), post

def S6(tv):
    """Question à 25-30 s : Roger + carte OUI / NON."""
    up = 0.3 + 1.9 * at(tv, T_ECR - 0.3, T_ECR + 0.1)
    items = scene(body(1.0) + assembly()) + rog(**rpose(tv, armR=(up, 0.1), armL=(0.3, 0.9), elbowL=1.5, brow=0.4, mouth=max(talk(tv), 0.2)))[0]
    cam = cam_lerp(*CAM_ROG, at(tv, T_Q1, T_DEUX))
    def post(img, cam):
        ov.paste(img, ov.text_img("TON SAC, TU LE CHANGES", 76, ov.WHITE), W / 2, 260, scale=ov.pop(tv - T_Q1))
        ov.paste(img, ov.text_img("QUAND IL DÉBORDE ?", 88, ov.YEL), W / 2, 370, scale=ov.pop(tv - T_Q1 - 0.3))
        if tv >= T_ECR - 0.2:
            card(img, [("OUI", "", GRN), ("NON", "", HOT)], at(tv, T_ECR - 0.2, T_ECR + 0.6), 540, 1620, 600, None, hl=None, fs=60)
    return items, cam, env_tv(), post

def S7(tv):
    """2/3 : les filtres, souvent deux (devant le moteur, à la sortie)."""
    items = scene(body(1.0) + motor_filter(1.0) + exit_filter(1.0) + assembly())
    cam = cam_lerp(((VX + 0.05, 0.95, VZ + 0.6), (VX + 0.15, 0.13, VZ), 40), ((VX + 0.4, 0.75, VZ + 0.55), (VX + 0.18, 0.12, VZ), 40), at(tv, T_DEUX, T_TAP))
    def post(img, cam):
        step(img, tv, T_DEUX, 2, "LES FILTRES", BLUE)
        if tv >= T_YEN:
            x, y = proj(cam, (VX + 0.13, 0.17, VZ)); ov.ring(img, x, y, 110, 80, at(tv, K("moteur") - 0.2, K("moteur") + 0.3), ov.YEL)
            if tv >= K("moteur") - 0.2: ov.paste(img, ov.pill("MOTEUR", 46, ov.ORANGE), x, y - 130, scale=ov.pop(tv - K("moteur") + 0.2))
            x2, y2 = proj(cam, (VX + 0.27, 0.08, VZ)); ov.ring(img, x2, y2, 110, 80, at(tv, K("sortie") - 0.2, K("sortie") + 0.3), ov.YEL)
            if tv >= K("sortie") - 0.2: ov.paste(img, ov.pill("SORTIE", 46, ov.ORANGE), x2, y2 + 130, scale=ov.pop(tv - K("sortie") + 0.2))
    return items, cam, env_tv(), post

TR = np.array((1.75, 0.0, 0.6))
def S8(tv):
    """On tapote le filtre au-dessus de la poubelle : la poussière tombe."""
    k = tv - T_TAP
    b = 0.03 * abs(math.sin(k * 14)) if k > 0.4 else 0.0
    d = 1.0 - 0.7 * at(tv, T_TAP + 0.4, T_SILS)
    Mf = ch(T(TR[0], 0.48 + b, TR[2]), Rx(1.2))
    items = scene(trash(TR) + motor_filter(d, Mf) + dust_cloud(tv, T_TAP + 0.4, T_SILS, (TR[0], 0.45, TR[2])))
    cam = cam_lerp(((TR[0] - 0.3, 0.75, TR[2] + 0.6), (TR[0], 0.38, TR[2]), 42), ((TR[0] - 0.2, 0.7, TR[2] + 0.5), (TR[0], 0.38, TR[2]), 40), at(tv, T_TAP, T_SILS))
    def post(img, cam):
        step(img, tv, T_DEUX, 2, "LES FILTRES", BLUE)
        ov.paste(img, ov.pill("TU TAPOTES", 60, ov.ORANGE), W / 2, 1480, scale=ov.pop(tv - T_TAP - 0.2))
    return items, cam, env_tv(), post

def S9(tv):
    """Lavable : eau claire, puis 24 h de séchage ; mouillé, il abîme le moteur."""
    TW = np.array((0.45, 0.0, 0.7))
    items = scene(body(1.0) + towel_flat(TW + np.array((0, 0.003, 0))) + exit_filter(0.0, T(TW[0] - 0.06, 0.01, TW[2])) + motor_filter(0.0, T(TW[0] + 0.09, 0.012, TW[2])))
    cam = cam_lerp(((TW[0] + 0.1, 0.6, TW[2] + 0.42), (TW[0], 0.0, TW[2] - 0.02), 42), ((TW[0] + 0.05, 0.48, TW[2] + 0.34), (TW[0], 0.0, TW[2]), 40), at(tv, T_SILS, T_TROI))
    def post(img, cam):
        step(img, tv, T_DEUX, 2, "LES FILTRES", BLUE)
        ov.paste(img, ov.pill("LAVABLE ? SOUS LE ROBINET", 46, BLUE), W / 2, 420, scale=ov.pop(tv - T_SILS))
        if tv >= K("sécher") - 0.2: ov.paste(img, ov.pill("24 H DE SÉCHAGE", 62, GRN), W / 2, 1480, scale=ov.pop(tv - K("sécher") + 0.2))
        if tv >= T_MOUI: ov.paste(img, ov.pill("MOUILLÉ = MOTEUR ABÎMÉ", 50, HOT), W / 2, 1600, scale=ov.pop(tv - T_MOUI))
    return items, cam, env_tv(), post

BU = np.array((-0.3, 0.0, 0.55))       # brosse retournée au sol
def S10(tv):
    """3/3 la pépite : on retourne la brosse, des cheveux enroulés partout."""
    f = ease(at(tv, T_RET + 0.1, T_RET + 0.9))
    M = ch(T(*BU), T(0, 0.06 * f, 0), Rx(PI * f), T(0, -0.06 * f, 0)) if f < 1 else T(*BU)
    items = scene(brush_head(M, 1.0, 0.0, up=f >= 1) if f >= 1 else brush_head(M))
    cam = cam_lerp(((BU[0] + 0.15, 0.7, BU[2] + 0.55), (BU[0], 0.05, BU[2]), 42), ((BU[0] + 0.06, 0.5, BU[2] + 0.38), (BU[0], 0.06, BU[2]), 40), at(tv, T_TROI, T_CIS))
    def post(img, cam):
        step(img, tv, T_TROI, 3, "LA PÉPITE", HOT)
        if tv >= K("tuyau") - 0.2: ov.paste(img, ov.pill("LE TUYAU ET LA BROSSE", 52, BLUE), W / 2, 420, scale=ov.pop(tv - K("tuyau") + 0.2))
        if tv >= K("cheveux") - 0.2:
            x, y = proj(cam, BU + np.array((0, 0.065, 0))); ov.ring(img, x, y, 260, 90, at(tv, K("cheveux") - 0.2, K("cheveux") + 0.3), HOT)
            ov.paste(img, ov.pill("DES CHEVEUX PARTOUT", 56, HOT), W / 2, 1480, scale=ov.pop(tv - K("cheveux") + 0.2))
    return items, cam, env_tv(), post

def S11(tv):
    """Coup de ciseaux : les cheveux partent, le rouleau tourne."""
    c = at(tv, T_CIS + 0.3, T_CIS + 1.0)
    hair = 1.0 - c
    spin = 8 * max(0.0, tv - (T_CIS + 1.2))
    Ms = ch(T(BU[0] - 0.13 + 0.26 * c, 0.1, BU[2] + 0.03), Ry(-0.2), Rz(0.2))
    items = scene(brush_head(T(*BU), hair, spin, up=True) + (scissors(Ms, 0.5 + 0.5 * math.sin(tv * 20)) if c < 1 else []))
    c0 = ((BU[0] + 0.06, 0.5, BU[2] + 0.38), (BU[0], 0.06, BU[2]), 40); cam = cam_lerp(c0, c0, 0.0)
    def post(img, cam):
        step(img, tv, T_TROI, 3, "LA PÉPITE", HOT)
        ov.paste(img, ov.pill("UN COUP DE CISEAUX", 56, ov.ORANGE), W / 2, 1480, scale=ov.pop(tv - T_CIS - 0.2))
        if tv >= K("tourne") - 0.2:
            x, y = proj(cam, BU + np.array((0, 0.065, 0))); ov.paste(img, ov.check_icon(80), x + 260, y - 120, scale=ov.pop(tv - K("tourne") + 0.2))
    return items, cam, env_tv(), post

TU0 = np.array((-0.3, 0.02, 0.75)); DT = np.array((0.0, 0.0, -1.0)); TU1 = TU0 + 0.6 * DT     # tube posé au sol
def S12(tv):
    """La bille dans le tuyau : elle ne ressort pas = bouché."""
    u = at(tv, K("bille") - 0.3, K("bille") + 0.5)
    pm = lerp(TU0 - 0.14 * DT + np.array((0, 0.12, 0)), TU0 + 0.02 * DT, u); pm[1] = TU0[1] + 0.12 * (1 - u) ** 2
    items = scene(rod(TU0, TU1, 0.032, hexc('5E6670'), 'tube2') + (marble(pm) if u < 1 else []) + [])
    cam = cam_lerp(((TU0[0] + 0.22, 0.5, TU0[2] + 0.3), (TU0[0], 0.02, TU0[2] - 0.12), 46), ((TU0[0] + 0.25, 0.62, TU0[2] + 0.32), (TU0[0], 0.02, TU0[2] - 0.32), 48), ease(at(tv, T_ELLE - 0.4, T_ELLE + 0.3)))
    def post(img, cam):
        step(img, tv, T_TROI, 3, "LA PÉPITE", HOT)
        ov.paste(img, ov.pill("UNE BILLE DANS LE TUYAU", 50, BLUE), W / 2, 420, scale=ov.pop(tv - T_ETP - 0.2))
        if tv >= T_ELLE:
            ov.paste(img, ov.pill("ELLE NE RESSORT PAS ?", 52, ov.ORANGE), W / 2, 1600, scale=ov.pop(tv - T_ELLE))
            x, y = proj(cam, TU1); ov.ring(img, x, y, 90, 90, at(tv, T_ELLE, T_ELLE + 0.5), ov.YEL)
        if tv >= K("bouché") - 0.2:
            ov.paste(img, ov.pill("BOUCHÉ", 66, HOT), W / 2, 1480, scale=ov.pop(tv - K("bouché") + 0.2))
    return items, cam, env_tv(), post

def S13(tv):
    """Le manche à balai pousse : le bouchon et la bille sortent."""
    u = at(tv, T_MAN + 0.3, T_REB - 0.2)
    tip = TU0 + (-0.6 + 0.75 * u) * DT
    out_u = at(tv, T_MAN + 0.9, T_REB - 0.1)
    pp = TU1 + (0.04 + 0.25 * out_u) * DT + np.array((0.03 * out_u, 0, 0)); pp[1] = 0.03
    pm = TU1 + (0.02 + 0.35 * out_u) * DT + np.array((-0.06 * out_u, 0, 0)); pm[1] = 0.022
    items = scene(rod(TU0, TU1, 0.032, hexc('5E6670'), 'tube2') + rod(tip - 1.2 * DT, tip, 0.012, hexc('C08A55'), 'broom') +
                  (plug(pp, 1.8) + marble(pm) if out_u > 0 else []))
    c0 = ((TU0[0] + 0.25, 0.62, TU0[2] + 0.32), (TU0[0], 0.02, TU0[2] - 0.36), 50); cam = cam_lerp(c0, c0, 0.0)
    def post(img, cam):
        step(img, tv, T_TROI, 3, "LA PÉPITE", HOT)
        ov.paste(img, ov.pill("UN MANCHE À BALAI", 56, ov.ORANGE), W / 2, 1480, scale=ov.pop(tv - T_MAN - 0.1))
        if out_u > 0.5: ov.paste(img, ov.pill("ÇA REPART", 60, GRN), W / 2, 1600, scale=ov.pop(tv - T_MAN - 1.4))
    return items, cam, env_tv(), post

def S14(tv):
    """Preuve : on rebranche, les miettes filent dans la brosse."""
    items = scene(body() + assembly(run=0.0) + crumbs(1.0, tv, T_REB + 0.6))
    cam = cam_lerp(((BR[0] + 0.15, 0.45, BR[2] + 0.8), (BR[0], 0.06, BR[2] + 0.22), 42), ((BR[0] + 0.1, 0.35, BR[2] + 0.65), (BR[0], 0.05, BR[2] + 0.15), 40), at(tv, T_REB, T_BON))
    def post(img, cam):
        ov.paste(img, ov.pill("TU REBRANCHES", 58, BLUE), W / 2, 300, scale=ov.pop(tv - T_REB))
        if tv >= T_REB + 0.9:
            ov.paste(img, ov.pill("TOUT PART !", 64, GRN), W / 2, 1480, scale=ov.pop(tv - T_REB - 0.9))
    return items, cam, env_tv(), post

def S15(tv):
    """Fin : Roger donne son choix et repose la question."""
    up = 0.3 + 1.9 * at(tv, T_ETT - 0.3, T_ETT + 0.1)
    items = scene(body() + assembly()) + rog(**rpose(tv, armR=(up, 0.1), armL=(0.3, 0.9), elbowL=1.5, brow=0.35,
                                                     mouth=max(talk(tv), 0.25) if tv < VEND else 0.5, blush=1.0 if tv > VEND else 0.0))[0]
    cam = cam_lerp(*CAM_ROG, at(tv, T_BON, VEND + TAIL))
    def post(img, cam):
        if T_BON + 0.4 <= tv < T_ETT: ov.paste(img, ov.pill("MOI : OUI... AVANT", 56, ov.ORANGE), W / 2, 1300, scale=ov.pop(tv - T_BON - 0.4))
        if tv >= T_ETT - 0.2:
            card(img, [("OUI", "", GRN), ("NON", "", HOT)], at(tv, T_ETT - 0.2, T_ETT + 0.6), 540, 1620, 600, None, hl=None, fs=60)
    return items, cam, env_tv(), post

SHOTS = [(T_LE, S1), (T_TROIS, S2), (T_PREM, S3), (T_UNSAC, S4), (T_Q1, S5), (T_DEUX, S6), (T_TAP, S7), (T_SILS, S8), (T_TROI, S9),
         (T_CIS, S10), (T_ETP, S11), (T_MAN, S12), (T_REB, S13), (T_BON, S14), (99, S15)]

def sfx(P):
    P(aud.hiss(max(0.85, T_LE)), 0.0, 0.25)
    P(aud.pop(), T_LE, 0.5); P(aud.pop(), T_TROIS, 0.5); P(aud.riser(1.0), K("troisième") - 0.6, 0.3); P(aud.ding(), K("troisième"), 0.4)
    P(aud.pop(), T_PREM, 0.5); P(aud.clunk(), T_PREM + 0.6, 0.4); P(aud.thud(), K("bouche"), 0.4)
    P(aud.pop(), T_UNSAC, 0.5); P(aud.ding(), K("tiers"), 0.4); P(aud.pop(), T_UNBAC, 0.5)
    P(aud.pop(), T_Q1, 0.6); P(aud.pop(), T_ECR, 0.5)
    P(aud.pop(), T_DEUX, 0.5); P(aud.pop(), K("moteur"), 0.4); P(aud.pop(), K("sortie"), 0.4)
    for k in range(6): P(aud.tick(), T_TAP + 0.4 + 0.22 * k, 0.6)
    P(aud.pop(), T_SILS, 0.5); P(aud.ding(), K("sécher"), 0.4); P(aud.thud(), T_MOUI, 0.4)
    P(aud.riser(0.8), T_TROI - 0.7, 0.3); P(aud.pop(), T_TROI, 0.6); P(aud.clunk(), T_RET + 0.9, 0.4); P(aud.pop(), K("cheveux"), 0.5)
    P(aud.chop(), T_CIS + 0.4, 0.5); P(aud.ding(), K("tourne"), 0.5)
    P(aud.plink(), K("bille"), 0.5); P(aud.pop(), T_ELLE, 0.4); P(aud.thud(), K("bouché"), 0.5)
    P(aud.clunk(), T_MAN + 0.9, 0.5); P(aud.ding(), T_MAN + 1.4, 0.5)
    P(aud.hiss(2.0), T_REB + 0.5, 0.4); P(aud.ding(), T_REB + 0.9, 0.5)
    P(aud.pop(), T_BON, 0.5); P(aud.pop(), T_ETT, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_aspi')
