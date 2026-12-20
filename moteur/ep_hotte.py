"""Épisode : « Ta hotte aspire plus rien ? Erreur : c'est le filtre ! » — 3 gestes, 0 € :
1 · sortir la grille (filtre à graisse métallique, loquet sous la hotte) ;
2 · tremper une demi-heure dans l'eau bien chaude + liquide vaisselle ou bicarbonate, brosse douce ; inox : souvent lave-vaisselle (voir la notice) ;
3 · le filtre à charbon (hottes en recyclage) ne se lave pas : il se change, environ tous les 6 mois (4 à 6 selon l'usage) ;
rythme : grille nettoyée environ une fois par mois.
Sources : Bosch (entretien des filtres : métal tous les mois en usage régulier ; hotte à évacuation = filtre métallique seul),
Boulanger (charbon tous les 6 mois ; lave-vaisselle selon le fabricant), Spareka (charbon 4 à 6 mois), MediaMarkt (trempage
eau chaude + liquide vaisselle ou bicarbonate, au moins 30 min ; aluminium à la main), Bricomarché."""
from epcore import *
from set_cuisine import kitchen, env_kitchen, water, grease_film, SX, SZ, BY, TOP, OVEN_X
from set_hotte import hood, grille, grille_M, charcoal, brush, frypan, HX, HY, HZ, GZ0, GW, GD, GY, PAN
from w_hotte import WORDS, VEND, M
from kit import make_K, make_talk, face, card

OFF, TAIL = 0.3, 3.0
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("Trois", "gestes,"), "3 GESTES,"), (("zéro", "euro."), "0 EURO."), (("six", "mois."), "6 MOIS."),
         (("demi-heure.",), "½ HEURE."), (("hotte", "?"), "HOTTE ?")]
HL = {"ASPIRE", "ERREUR", "FILTRE !", "3 GESTES,", "0 EURO.", "DERNIER,", "PERSONNE", "GRILLE.", "LOQUET.", "GRAISSE !", "MALIN",
      "L'ÉVIER,", "CHAUDE.", "LIQUIDE", "VAISSELLE,", "BICARBONATE.", "½ HEURE.", "BROSSE", "SEULE.", "INOX,", "LAVE-VAISSELLE.",
      "NOTICE", "BRILLE,", "JAMAIS", "OUVERTE ?", "ÉCRIS-LE", "PÉPITE", "NOIR.", "CHARBON.", "LAVE", "CHANGE,", "6 MOIS.", "ODEURS",
      "MOIS,", "PREMIER", "JOUR."}
SUBS = build_subs(WORDS, MERGE)

T_ERR = K("Erreur"); T_FIL = K("filtre"); T_TROIS = K("Trois"); T_DER = K("dernier"); T_P1 = K("Premier"); T_LOQ = K("loquet")
T_APP = K("appuies"); T_REG = K("regarde-moi"); T_P2 = K("Deuxième"); T_EVI = K("l'évier"); T_LIQ = K("liquide")
T_TREMP = K("tremper"); T_BRO = K("brosse"); T_INOX = K("inox"); T_Q = K("Alors"); T_P3 = K("Troisième"); T_CHA = K("charbon")
T_CHG = K("change"); T_SIX = K("six"); T_SIN = K("Sinon"); T_ALLEZ = K("Allez"); T_CTA = K("Alors", 2)
HOOK = ("TA HOTTE", "N'ASPIRE PLUS ?", T_TROIS)
CTA = ("1 · ELLE BRILLE", "OU 2 · JAMAIS OUVERTE ?", T_CTA)

BLUE = (40, 120, 230); HOT = (232, 64, 52); DARK = (30, 30, 40); GRN = (40, 160, 80)
ROG = (0.35, 0, 0.15); CAMP = (-0.15, 1.5, 3.4)
CAM_UNDER = ((HX - 0.15, 1.02, 0.35), (HX, 1.42, -0.8), 50)
CAM_UNDER2 = ((HX - 0.08, 1.12, 0.12), (HX, 1.45, -0.8), 54)
CAM_SINK = ((SX + 0.05, 1.62, 0.3), (SX, BY + 0.05, SZ), 46)
SINK_M = ch(T(SX, BY + 0.05, SZ - GD / 2), Rz(PI))

def base(drop=0.0, dirt=1.0, gM=None, char=True, clean_u=None, pan=True):
    items = list(kitchen()) + [(hood(), np.eye(4))]
    if char: items += charcoal()
    if gM is not False: items += grille(drop, dirt, gM, clean_u)
    if pan: items.append((frypan(), T(*PAN)))
    return items

def fumes(tv, t0, t1, suck=0.0, seed=3):
    """Fumée de la poêle : suck 0 = elle stagne et s'étale, 1 = aspirée vers la hotte."""
    src = PAN + np.array((0, 0.06, 0))
    vel = (0.12 * (1 - suck), 0.18 + 0.5 * suck, 0.22 * (1 - suck) - 0.06 * suck)
    return smoke(tv, t0, t1, src, 9, 1.6 if suck < 0.5 else 1.0, vel, 0.06, 0.015, 0.05 if suck < 0.5 else 0.035,
                 (0.9, 0.9, 0.9), (0.75, 0.76, 0.78), seed, emit=0.5)

def sub_y(tv):
    roger = (T_TROIS <= tv < T_P1) or (T_Q <= tv < T_P3) or tv >= T_CTA
    return 1080 if roger else 1330

def timer(img, tv, t0, dur, label, y=1600):
    u = at(tv, t0, t0 + dur); s = int(round(30 * (1 - u))); txt = f"{s:02d}:00"
    ov.paste(img, ov.pill(label, 46, DARK), W / 2, y - 120, scale=ov.pop(tv - t0))
    ov.paste(img, ov.text_img(txt, 140, (124, 255, 154)), W / 2, y + 20, scale=ov.pop(tv - t0))

# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : la poêle fume, la fumée s'étale sous une grille couverte de gras ; ERREUR !"""
    items = base() + fumes(tv, -1.5, T_TROIS + 1, 0.0)
    cam = cam_lerp(((HX - 0.35, 1.25, 0.9), (HX - 0.05, 1.3, -0.75), 52), CAM_UNDER, at(tv, 0, T_TROIS))
    def post(img, cam):
        if tv >= T_ERR - 0.1:
            ov.paste(img, ov.cross_icon(100), W / 2, 1500, scale=ov.pop(tv - T_ERR + 0.1, 0.2))
        if tv >= T_FIL - 0.1:
            x, y = proj(cam, (HX, GY - 0.01, GZ0 + GD / 2)); ov.ring(img, x, y, 330, 120, at(tv, T_FIL - 0.1, T_FIL + 0.3), ov.YEL, 12)
            ov.paste(img, ov.pill("C'EST LE FILTRE !", 56, HOT), W / 2, 1660, scale=ov.pop(tv - T_FIL))
    return items, cam, env_kitchen(), post

def S2(tv):
    point = tv >= T_TROIS + 0.5
    items = base() + rog(pos=ROG, yaw=face(ROG, CAMP, -0.15), armR=(0.3, 0.1), armL=(0.3, 0.9) if point else (0.2, 0.1),
                         elbowL=1.5 if point else 0.0, brow=0.3, mouth=talk(tv), t=tv)[0]
    cam = cam_lerp((CAMP, (0.25, 1.2, -0.5), 50), ((-0.1, 1.5, 3.0), (0.25, 1.2, -0.5), 47), at(tv, T_TROIS, T_P1))
    def post(img, cam):
        ov.paste(img, ov.text_img("3 GESTES", 120, ov.YEL), W / 2, 330, scale=ov.pop(tv - T_TROIS, 0.2))
        te = K("zéro")
        if tv >= te - 0.1: ov.paste(img, ov.pill("0 €", 70, GRN), W / 2, 480, scale=ov.pop(tv - te + 0.1))
        if tv >= T_DER - 0.2: ov.paste(img, ov.pill("LE 3e : PRESQUE PERSONNE NE LE CONNAÎT", 42, HOT), W / 2, 1520, scale=ov.pop(tv - T_DER + 0.2))
    return items, cam, env_kitchen(), post

def S3(tv):
    """1 · On sort la grille : le loquet, elle bascule, gros plan sur le gras (preuve)."""
    drop = at(tv, T_APP, T_APP + 0.8)
    items = base(drop=drop)
    cam = cam_lerp(CAM_UNDER, CAM_UNDER2, at(tv, T_P1, T_REG)) if tv < T_REG - 0.2 else \
        cam_lerp(((HX - 0.12, 1.22, 0.1), (HX, 1.33, -0.9), 46), ((HX - 0.08, 1.24, -0.02), (HX, 1.33, -0.9), 46), at(tv, T_REG - 0.2, T_P2))
    def post(img, cam):
        ov.paste(img, ov.pill("1 · SORS LA GRILLE", 60, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_P1))
        if T_LOQ - 0.2 <= tv < T_REG - 0.2:
            x, y = proj(cam, (HX, GY - 0.03, GZ0 + GD - 0.02)); ov.ring(img, x, y, 90, 60, at(tv, T_LOQ - 0.2, T_LOQ + 0.3), ov.YEL, 10)
            ov.paste(img, ov.pill("LE LOQUET", 46, DARK), x, y + 130, scale=ov.pop(tv - T_LOQ + 0.2))
        if tv >= T_REG - 0.1:
            ov.paste(img, ov.pill("TOUTE CETTE GRAISSE !", 54, HOT), W / 2, 1560, scale=ov.pop(tv - T_REG + 0.1))
    return items, cam, env_kitchen(), post

def S4(tv):
    """2 · La grille part à l'évier, tremper dans l'eau bien chaude ; la carte des produits ; le chrono d'une demi-heure."""
    u = at(tv, T_P2 - 0.1, T_EVI + 0.3)
    a = np.array((HX, GY, GZ0)); b = np.array((SX, BY + 0.05, SZ - GD / 2)); k = ease(u)
    p = lerp(a, b, k) + np.array((0, 0.3 * math.sin(PI * k), 0.35 * math.sin(PI * k)))
    gM = ch(T(*p), Rx(1.25 * (1 - k)), Rz(PI * k))
    items = base(gM=gM) + water(at(tv, T_P2 - 0.4, T_EVI + 0.6) * 0.3, 0.0) + grease_film(at(tv, T_TREMP, T_BRO) * 0.8)
    if tv >= T_EVI - 0.3:
        items += smoke(tv, T_EVI - 0.3, T_BRO + 1, (SX, BY + 0.1, SZ), 4, 1.2, (0, 0.2, 0.05), 0.15, 0.02, 0.06, (0.95, 0.95, 0.95), (0.85, 0.87, 0.9), 11, emit=0.6)
    cam = cam_lerp(((SX + 0.5, 1.7, 0.6), (0.4, 1.0, -0.7), 54), CAM_SINK, at(tv, T_P2, T_EVI + 0.3))
    def post(img, cam):
        ov.paste(img, ov.pill("2 · TREMPAGE", 60, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_P2))
        if tv >= T_EVI - 0.1 and tv < T_TREMP - 0.1:
            card(img, [("EAU BIEN CHAUDE", "✓", GRN), ("LIQUIDE VAISSELLE", "✓", GRN), ("OU BICARBONATE", "✓", GRN)],
                 at(tv, T_EVI - 0.1, K("bicarbonate") + 0.3), 540, 1540, 800, None, hl=None, fs=48)
        if tv >= T_TREMP - 0.1: timer(img, tv, T_TREMP - 0.1, max(0.8, T_BRO - T_TREMP - 0.2), "ON LAISSE TREMPER")
    return items, cam, env_kitchen(), post

def S5(tv):
    """La brosse douce : le gras part (preuve), puis « inox : souvent au lave-vaisselle, voir la notice »."""
    cu = at(tv, T_BRO, T_INOX - 0.3)
    items = base(gM=SINK_M, clean_u=cu) + water(0.3, 0.25 * cu) + grease_film(0.8 * (1 - cu))
    bx = SX + 0.18 * math.sin(tv * 11); bz = SZ + GD / 2 - GD * cu
    if tv < T_INOX - 0.2: items.append((brush(), ch(T(bx, BY + 0.11, bz), Ry(0.2 * math.sin(tv * 7)))))
    cam = cam_lerp(CAM_SINK, ((SX + 0.04, 1.45, 0.05), (SX, BY + 0.05, SZ), 48), at(tv, T_BRO, T_Q))
    def post(img, cam):
        ov.paste(img, ov.pill("BROSSE DOUCE", 56, GRN), W / 2, 300, scale=ov.pop(tv - T_BRO))
        tg = K("graisse", 2)
        if T_BRO + 0.5 <= tv < T_INOX - 0.2:
            ov.paste(img, ov.pill("LE GRAS PART TOUT SEUL", 52, DARK), W / 2, 1560, scale=ov.pop(tv - T_BRO - 0.5))
        if tv >= T_INOX - 0.2:
            card(img, [("GRILLE EN INOX", "", DARK), ("LAVE-VAISSELLE", "SOUVENT ✓", GRN), ("REGARDE LA NOTICE", "!", HOT)],
                 at(tv, T_INOX - 0.2, K("notice") + 0.3), 540, 1540, 860, None, hl=None, fs=48)
    return items, cam, env_kitchen(), post

def S6(tv):
    """Question à commenter : Roger, grille propre posée sur le plan de travail."""
    items = base(gM=ch(T(-0.55, TOP + 0.016, -0.95))) + rog(pos=ROG, yaw=face(ROG, CAMP, -0.15), armR=(0.3, 0.9), elbowR=1.5,
                                                            armL=(0.2, 0.1), brow=0.3, mouth=talk(tv), t=tv)[0]
    items = [it for it in items]
    cam = cam_lerp(((-0.1, 1.5, 3.2), (0.25, 1.15, -0.5), 48), ((-0.1, 1.5, 2.8), (0.25, 1.2, -0.5), 46), at(tv, T_Q, T_P3))
    def post(img, cam):
        ov.paste(img, ov.pill("ET TA GRILLE À TOI ?", 58, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_Q))
        card(img, [("1 · ELLE BRILLE", "", GRN), ("2 · JAMAIS OUVERTE", "", HOT)], at(tv, T_Q + 0.5, T_Q + 1.6), 540, 1440, 900, None, hl=None, fs=50)
        te = K("Écris-le")
        if tv >= te - 0.2: ov.paste(img, ov.pill("ÉCRIS 1 OU 2 EN COMMENTAIRE", 46, DARK), W / 2, 1680, scale=ov.pop(tv - te + 0.2))
    return items, cam, env_kitchen(), post

def S7(tv):
    """3 · Derrière la grille : le filtre à charbon, tout noir ; il se change (l'ancien sort, le neuf entre)."""
    out_u = at(tv, T_CHG - 0.1, T_CHG + 0.6); in_u = at(tv, T_SIX - 0.3, T_SIX + 0.4)
    items = list(kitchen()) + [(hood(), np.eye(4)), (frypan(), T(*PAN))]
    c0 = np.array((HX, HY - 0.003, GZ0 + GD / 2))
    if out_u < 1: items += charcoal(T(*(c0 + np.array((0, -0.45 * ease(out_u), 0.35 * ease(out_u))))))
    if in_u > 0: items += charcoal(T(*(c0 + np.array((0, -0.45 * (1 - ease(in_u)), 0.35 * (1 - ease(in_u)))))), new=True)
    cam = cam_lerp(CAM_UNDER, CAM_UNDER2, at(tv, T_P3, T_SIN))
    def post(img, cam):
        ov.paste(img, ov.pill("3 · LE FILTRE À CHARBON", 58, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_P3))
        if T_CHA - 0.2 <= tv < T_CHG - 0.1:
            x, y = proj(cam, c0); ov.ring(img, x, y, 300, 110, at(tv, T_CHA - 0.2, T_CHA + 0.3), ov.YEL, 12)
        tl = K("lave")
        if tv >= tl - 0.1:
            card(img, [("SE LAVE", "✗", HOT), ("SE CHANGE", "✓", GRN), ("TOUS LES ~6 MOIS", "", DARK)], at(tv, tl - 0.1, T_SIX + 0.4), 540, 1540, 820, None, hl=None, fs=50)
    return items, cam, env_kitchen(), post

def S8(tv):
    """Sinon les odeurs restent… puis « un nettoyage par mois » : la fumée est enfin aspirée (preuve)."""
    suck = 0.0 if tv < T_ALLEZ else 1.0
    items = base(dirt=0.0, char=False) + charcoal(new=True) + fumes(tv, T_SIN - 1.5 if suck == 0 else T_ALLEZ - 0.2, T_CTA + 1, suck, seed=7 if suck else 5)
    cam = cam_lerp(((HX - 0.35, 1.25, 0.9), (HX - 0.05, 1.3, -0.75), 52), ((HX - 0.3, 1.2, 0.75), (HX - 0.05, 1.32, -0.75), 54), at(tv, T_SIN, T_CTA))
    def post(img, cam):
        if tv < T_ALLEZ:
            ov.paste(img, ov.pill("SINON : LES ODEURS RESTENT", 50, HOT), W / 2, 1560, scale=ov.pop(tv - T_SIN))
        else:
            ov.paste(img, ov.pill("1 NETTOYAGE PAR MOIS", 58, GRN), W / 2, 300, scale=ov.pop(tv - T_ALLEZ))
            tp = K("premier")
            if tv >= tp - 0.2:
                ov.paste(img, ov.pill("ÇA ASPIRE COMME NEUF", 52, DARK), W / 2, 1560, scale=ov.pop(tv - tp + 0.2))
                ov.paste(img, ov.check_icon(70), W / 2, 1720, scale=ov.pop(tv - tp))
    return items, cam, env_kitchen(), post

def S9(tv):
    up = 0.3 + 2.1 * at(tv, T_CTA - 0.4, T_CTA)
    items = base(dirt=0.0, pan=True) + rog(pos=ROG, yaw=face(ROG, CAMP, -0.15), armR=(up, 0.1), armL=(up, 0.1), brow=0.2,
                                           mouth=max(talk(tv), 0.3) if tv < VEND else 0.5, blush=1.0, t=tv)[0]
    cam = cam_lerp((CAMP, (0.25, 1.15, -0.5), 50), ((-0.2, 1.5, 3.0), (0.25, 1.2, -0.5), 48), at(tv, T_CTA, VEND + TAIL))
    def post(img, cam):
        ov.tint(img, (255, 160, 70), 0.06)
    return items, cam, env_kitchen(), post

SHOTS = [(T_TROIS, S1), (T_P1, S2), (T_P2, S3), (T_BRO, S4), (T_Q, S5), (T_P3, S6), (T_SIN, S7), (T_CTA, S8), (99, S9)]

def H(d): return aud.hiss(max(0.85, d))

def sfx(P):
    P(H(max(1.0, T_TROIS)), 0.0, 0.18)
    P(aud.beep(0.25, 300), T_ERR, 0.5); P(aud.ding(), T_FIL, 0.45); P(aud.pop(), T_TROIS, 0.5); P(aud.pop(), K("zéro"), 0.5); P(aud.pop(), T_DER, 0.4)
    P(aud.pop(), T_P1, 0.5); P(aud.tick(), T_LOQ, 0.6); P(aud.clunk(), T_APP + 0.1, 0.6); P(aud.creak(0.6), T_APP + 0.2, 0.3); P(aud.beep(0.15, 500), T_REG, 0.35)
    P(aud.pop(), T_P2, 0.5); P(aud.rainnoise(max(0.85, T_LIQ - T_EVI + 0.5)), T_EVI - 0.4, 0.2); P(aud.plink(), T_EVI + 0.3, 0.6)
    P(aud.pop(), T_LIQ, 0.4); P(aud.pop(), K("bicarbonate"), 0.4); [P(aud.tick(), T_TREMP + 0.25 * k, 0.4) for k in range(4)]
    P(aud.ding(), T_BRO - 0.3, 0.4); P(aud.pop(), T_BRO, 0.5); P(H(max(0.85, T_INOX - T_BRO - 0.4)), T_BRO + 0.1, 0.15)
    P(aud.pop(), T_INOX, 0.45); P(aud.pop(), K("notice"), 0.4)
    P(aud.pop(), T_Q, 0.5); P(aud.pop(), T_Q + 0.5, 0.4); P(aud.pop(), T_Q + 0.65, 0.4); P(aud.pop(), K("Écris-le"), 0.4)
    P(aud.pop(), T_P3, 0.5); P(aud.pop(), T_CHA, 0.45); P(aud.beep(0.2, 400), K("lave"), 0.4); P(aud.clunk(), T_CHG + 0.1, 0.5); P(aud.clunk(), T_SIX + 0.3, 0.5)
    P(aud.beep(0.2, 350), T_SIN, 0.35); P(aud.pop(), T_ALLEZ, 0.5); P(H(1.5), T_ALLEZ, 0.2); P(aud.ding(), K("premier"), 0.45)
    P(aud.pop(), T_CTA, 0.5); P(aud.pop(), T_CTA + 0.3, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_hotte')
