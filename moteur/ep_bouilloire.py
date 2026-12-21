"""Épisode court (30 s) : « Tu frottes ta bouilloire à l'éponge ? Arrête tout ! » — le vinaigre blanc décolle le calcaire :
bouilloire remplie à moitié (1/3 vinaigre blanc, 2/3 eau), ébullition, 30 min d'attente, vider, rincer, refaire bouillir
de l'eau claire. Le calcaire allonge le temps de chauffe.
Sources : Mediamarkt (à moitié, ébullition, 30 min mini), KitchenAid et Midea (1 volume de vinaigre pour 3 d'eau),
Séloger, Darty (rincer puis refaire bouillir de l'eau claire), Selectra (calcaire = chauffe plus longue ; notice Tefal)."""
from epcore import *
from set_cuisine import kitchen, env_kitchen, SX, SZ, BY, TOP
from set_bouilloire import kettle, bottle, sponge, stream, bubbles, env_kettle, KX, KZ, KY, TOPK, R0
from w_bouilloire import WORDS, VEND, M
from kit import make_K, make_talk, face, card

OFF, TAIL = 0.3, 1.2
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("trente", "minutes."), "30 MINUTES."), (("un", "tiers"), "UN TIERS"), (("oui", "ou", "non", "!"), "OUI OU NON !")]
HL = {"FROTTES", "ARRÊTE", "TOUT !", "CROÛTES", "BLANCHES", "CALCAIRE,", "LONGTEMPS.", "VINAIGRE", "BLANC.", "MOITIÉ :", "UN TIERS",
      "BOUILLIR,", "30 MINUTES.", "REGARDE :", "CALCAIRE", "SEUL.", "RINCES,", "CLAIRE.", "BLANCHE", "OUI OU NON !"}
SUBS = build_subs(WORDS, MERGE)

T_ARR = K("Arrête"); T_REG = K("Regarde"); T_CAL = K("C'est"); T_CH = K("chauffe"); T_TRUC = K("Le"); T_VIN = K("vinaigre")
T_REM = K("remplis"); T_TIERS = K("tiers"); T_BOUIL = K("fais"); T_30 = K("trente"); T_ETLA = K("Et"); T_DEC = K("décolle")
T_VID = K("vides"); T_RIN = K("rinces"); T_REF = K("refais"); T_Q = K("Toi"); T_ECR = K("Écris")
HOOK = ("TU FROTTES TA", "BOUILLOIRE ?", T_REG)
CTA = ("TA BOUILLOIRE,", "BLANCHE DEDANS ?", T_Q)

BLUE = (40, 120, 230); HOT = (232, 64, 52); DARK = (30, 30, 40); GRN = (40, 160, 80)
ROG = (-0.02, 0, 0.0); CAMP = (-0.38, 1.45, 3.5)
TOPV = ((KX + 0.02, TOPK + 0.78, KZ + 0.52), (KX, TOPK - 0.05, KZ), 40)       # vue plongeante dans la bouilloire
TOPV2 = ((KX + 0.01, TOPK + 0.64, KZ + 0.38), (KX, TOPK - 0.03, KZ), 38)
MIDV = ((KX + 0.45, TOPK + 0.3, KZ + 1.35), (KX, TOPK - 0.12, KZ), 42)

def base(**kw):
    return list(kitchen()) + kettle(**kw)

def sub_y(tv):
    roger = (T_TRUC <= tv < T_REM) or tv >= T_Q
    return 1080 if roger else 1330

def timer(img, tv, t0, dur, label, y=1620, mins=30):
    u = at(tv, t0, t0 + dur); s = int(round(mins * 60 * (1 - u))); txt = f"{s // 60}:{s % 60:02d}"
    ov.paste(img, ov.pill(label, 46, DARK), W / 2, y - 120, scale=ov.pop(tv - t0))
    ov.paste(img, ov.text_img(txt, 150, (124, 255, 154)), W / 2, y + 20, scale=ov.pop(tv - t0))

# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : une éponge frotte frénétiquement dans la bouilloire entartrée ; croix sur « Arrête »."""
    items = base(open_=1.0, scale_u=1.0)
    p = (KX + 0.04 * math.sin(tv * 15), TOPK + 0.03 + 0.012 * math.cos(tv * 11), KZ + 0.03 * math.cos(tv * 13))
    items.append((sponge(), ch(T(*p), Ry(0.4 * math.sin(tv * 15)))))
    cam = cam_lerp(TOPV, TOPV2, at(tv, 0, T_REG))
    def post(img, cam):
        if tv >= T_ARR - 0.1:
            ov.paste(img, ov.cross_icon(110), W / 2, 1500, scale=ov.pop(tv - T_ARR + 0.1, 0.2))
            ov.paste(img, ov.pill("FROTTER NE SERT À RIEN", 50, HOT), W / 2, 1680, scale=ov.pop(tv - T_ARR - 0.2))
    return items, cam, env_kettle(), post

def S2(tv):
    """Les croûtes blanches au fond ; « chauffe plus longtemps »."""
    items = base(open_=1.0, scale_u=1.0)
    cam = cam_lerp(TOPV2, ((KX, TOPK + 0.5, KZ + 0.26), (KX, TOPK - 0.03, KZ), 38), at(tv, T_REG, T_CH)) if tv < T_CH else \
        cam_lerp(MIDV, ((KX + 0.38, TOPK + 0.25, KZ + 1.15), (KX, TOPK - 0.12, KZ), 42), at(tv, T_CH, T_TRUC))
    def post(img, cam):
        if tv < T_CH:
            x, y = proj(cam, (KX, TOPK, KZ)); ov.ring(img, x, y, 330, 260, at(tv, T_REG + 0.2, T_REG + 0.6), ov.YEL, 12)
            if tv >= T_CAL - 0.1: ov.paste(img, ov.pill("CALCAIRE", 66, DARK), W / 2, 1560, scale=ov.pop(tv - T_CAL + 0.1))
        else:
            ov.paste(img, ov.pill("CHAUFFE PLUS LONGTEMPS", 54, HOT), W / 2, 1530, scale=ov.pop(tv - T_CH))
            ov.paste(img, ov.text_img("+ ÉLECTRICITÉ", 80, ov.YEL), W / 2, 1680, scale=ov.pop(tv - T_CH - 0.4))
    return items, cam, env_kettle(on=1.0 if tv >= T_CH else 0.0), post

def S3(tv):
    """Roger : « le truc, t'as déjà ça dans ta cuisine : du vinaigre blanc »."""
    show = tv >= T_VIN - 0.2
    items = base(open_=1.0, scale_u=1.0) + rog(pos=ROG, yaw=face(ROG, CAMP, -0.25), armR=(0.3, 0.1), armL=(0.3, 0.9) if show else (0.2, 0.1),
                                              elbowL=1.5 if show else 0.0, brow=0.3, mouth=talk(tv), t=tv)[0]
    if show:
        u = ease(at(tv, T_VIN - 0.2, T_VIN + 0.2))
        items += bottle(ch(T(-0.62, TOP + 0.3 * (1 - u), -0.4), S(1.5)))
    cam = cam_lerp((CAMP, (-0.38, 1.1, -0.3), 52), ((-0.3, 1.4, 3.1), (-0.38, 1.1, -0.3), 50), at(tv, T_TRUC, T_REM))
    def post(img, cam):
        if show:
            x, y = proj(cam, (-0.25, TOP + 0.35, -0.6))
            ov.paste(img, ov.pill("VINAIGRE BLANC", 60, BLUE), W / 2, 1520, scale=ov.pop(tv - T_VIN + 0.2))
            ov.paste(img, ov.check_icon(70), W / 2, 1680, scale=ov.pop(tv - T_VIN - 0.2))
    return items, cam, env_kettle(), post

def S4(tv):
    """1/3 de vinaigre, 2/3 d'eau : la bouteille verse, le niveau monte."""
    u = at(tv, T_REM, T_BOUIL - 0.2)
    pour = 0.15 < u < 0.95
    items = base(open_=1.0, scale_u=1.0, level=ease(u), liq_col='E3EAD9' if u < 0.4 else 'CFE6F2')
    bp = np.array((KX + 0.16, TOPK + 0.2, KZ + 0.02))
    if u < 0.45:
        items += bottle(ch(T(*bp), Rz(1.9 * ease(at(tv, T_REM, T_REM + 0.4)))))
        if pour: items += stream(bp + np.array((-0.12, 0.08, 0)) * 0 + np.array((-0.17, -0.02, 0)), (KX + 0.03, TOPK + 0.01, KZ), 'EEF0E2')
    elif pour:
        items += stream((KX + 0.02, TOPK + 0.45, KZ), (KX + 0.02, TOPK + 0.01, KZ), 'BFE0F2', 0.014)   # eau du robinet
    cam = cam_lerp(MIDV, ((KX + 0.2, TOPK + 0.5, KZ + 1.0), (KX, TOPK + 0.02, KZ), 44), u)
    def post(img, cam):
        ov.paste(img, ov.pill("À MOITIÉ", 62, ov.ORANGE), W / 2, 300 if tv > T_REM + 0.6 else 520, scale=ov.pop(tv - T_REM))
        if tv >= T_TIERS - 0.3:
            card(img, [("1/3 VINAIGRE BLANC", "", BLUE), ("2/3 EAU", "", BLUE)], at(tv, T_TIERS - 0.3, T_TIERS + 0.8), 540, 1560, 780, None, hl=None, fs=52)
    return items, cam, env_kettle(), post

def S5(tv):
    """Ébullition, voyant rouge, vapeur ; puis 30 min d'attente."""
    boil = tv < T_30 - 0.1
    items = base(open_=0.0 if boil else 0.0, on=boil, scale_u=1.0, level=1.0)
    if boil:
        spout = (KX, TOPK + 0.02, KZ + R0 + 0.06)
        items += smoke(tv, T_BOUIL, T_30 + 1, spout, 8, 1.2, (0, 0.25, 0.05), 0.02, 0.015, 0.05, (0.98, 0.98, 0.98), (0.88, 0.9, 0.92), 3, emit=0.6)
    cam = cam_lerp(MIDV, ((KX + 0.35, TOPK + 0.2, KZ + 1.1), (KX, TOPK - 0.1, KZ), 44), at(tv, T_BOUIL, T_ETLA))
    def post(img, cam):
        if boil:
            ov.paste(img, ov.pill("ÇA BOUT", 64, HOT), W / 2, 300, scale=ov.pop(tv - T_BOUIL))
        else:
            timer(img, tv, T_30 - 0.1, max(0.8, T_ETLA - T_30 - 0.2), "ON LAISSE AGIR", 1600)
    return items, cam, env_kettle(on=1.0 if boil else 0.0), post

def S6(tv):
    """Preuve : vue plongeante, le calcaire se décolle et disparaît."""
    u = at(tv, T_ETLA + 0.4, T_VID - 0.4)
    items = base(open_=1.0, scale_u=1.0 - u, level=0.0)
    cam = cam_lerp(TOPV2, ((KX, TOPK + 0.55, KZ + 0.3), (KX, TOPK - 0.03, KZ), 36), at(tv, T_ETLA, T_VID))
    def post(img, cam):
        ov.paste(img, ov.pill("AVANT" if u < 0.5 else "APRÈS", 62, HOT if u < 0.5 else GRN), W / 2, 300, scale=1.0)
        if tv >= T_DEC - 0.2: ov.paste(img, ov.pill("ÇA SE DÉCOLLE TOUT SEUL", 52, GRN), W / 2, 1560, scale=ov.pop(tv - T_DEC + 0.2))
        if u >= 0.95: ov.paste(img, ov.check_icon(80), W / 2, 1720, scale=ov.pop(tv - (T_VID - 0.4)))
    return items, cam, env_kettle(), post

def S7(tv):
    """On vide à l'évier, on rince, on refait bouillir de l'eau claire."""
    u = at(tv, T_VID - 0.1, T_RIN)
    if tv < T_REF:
        a = np.array((KX, KY, KZ)); b = np.array((SX - 0.15, BY + 0.35, SZ + 0.02)); q = ease(u)
        p = lerp(a, b, q) + np.array((0, 0.15 * math.sin(PI * q), 0))
        Mk = ch(T(*p), Rz(-1.3 * ease(at(tv, T_VID + 0.3, T_RIN))))
        items = base(M=Mk)
        if tv >= T_VID + 0.4:
            items += drops(tv, T_VID + 0.4, T_REF, [(SX - 0.0, BY + 0.38, SZ + 0.02)], 0.025, 7, g=6.0, floor=BY + 0.02)
        cam = cam_lerp(((-0.3, 1.5, 0.75), (-0.35, 0.98, -0.7), 50), ((-0.2, 1.45, 0.65), (-0.25, 0.98, -0.7), 50), at(tv, T_VID, T_REF))
    else:
        items = base(open_=0.0, on=True, scale_u=0.0, level=1.0)
        items += smoke(tv, T_REF + 0.3, T_Q + 1, (KX, TOPK + 0.02, KZ + R0 + 0.06), 8, 1.1, (0, 0.25, 0.05), 0.02, 0.015, 0.05, (0.98, 0.98, 0.98), (0.88, 0.9, 0.92), 6, emit=0.6)
        cam = cam_lerp(MIDV, ((KX + 0.4, TOPK + 0.22, KZ + 1.15), (KX, TOPK - 0.12, KZ), 42), at(tv, T_REF, T_Q))
    def post(img, cam):
        if tv < T_RIN - 0.1: ov.paste(img, ov.pill("TU VIDES", 60, BLUE), W / 2, 300, scale=ov.pop(tv - T_VID))
        elif tv < T_REF: ov.paste(img, ov.pill("TU RINCES", 60, BLUE), W / 2, 300, scale=ov.pop(tv - T_RIN + 0.1))
        else:
            ov.paste(img, ov.pill("EAU CLAIRE : ON REBOUT", 54, GRN), W / 2, 300, scale=ov.pop(tv - T_REF))
            ov.paste(img, ov.pill("ADIEU L'ODEUR DE VINAIGRE", 46, DARK), W / 2, 1560, scale=ov.pop(tv - T_REF - 0.5))
    return items, cam, env_kettle(on=1.0 if tv >= T_REF else 0.0), post

def S8(tv):
    """Question finale."""
    up = 0.3 + 1.9 * at(tv, T_ECR - 0.3, T_ECR + 0.1)
    items = base(open_=0.0, scale_u=0.0) + rog(pos=ROG, yaw=face(ROG, CAMP, -0.25), armR=(up, 0.1), armL=(0.3, 0.9), elbowL=1.5, brow=0.35,
                                              mouth=max(talk(tv), 0.25) if tv < VEND else 0.5, blush=1.0 if tv > VEND else 0.0, t=tv)[0]
    cam = cam_lerp((CAMP, (-0.38, 1.1, -0.3), 52), ((-0.3, 1.4, 3.0), (-0.38, 1.15, -0.3), 50), at(tv, T_Q, VEND + TAIL))
    def post(img, cam):
        if tv >= T_ECR - 0.2:
            card(img, [("OUI", "", GRN), ("NON", "", HOT)], at(tv, T_ECR - 0.2, T_ECR + 0.6), 540, 1620, 600, None, hl=None, fs=60)
    return items, cam, env_kettle(), post

SHOTS = [(T_REG, S1), (T_TRUC, S2), (T_REM, S3), (T_BOUIL, S4), (T_ETLA, S5), (T_VID, S6), (T_Q, S7), (99, S8)]

def H(d): return aud.hiss(max(0.85, d))

def sfx(P):
    for k in range(2): P(H(0.9), 0.05 + 0.8 * k, 0.25)
    P(aud.beep(0.25, 300), T_ARR, 0.5); P(aud.ding(), T_REG + 0.2, 0.4); P(aud.pop(), T_CAL, 0.5); P(aud.beep(0.15, 500), T_CH, 0.4)
    P(aud.pop(), T_VIN - 0.2, 0.5); P(aud.ding(), T_VIN + 0.2, 0.4)
    P(aud.pop(), T_REM, 0.5); P(aud.rainnoise(max(0.5, T_BOUIL - T_REM - 0.6)), T_REM + 0.4, 0.18); P(aud.pop(), T_TIERS, 0.4)
    P(aud.clunk(), T_BOUIL - 0.05, 0.5); P(H(max(1.0, T_30 - T_BOUIL)), T_BOUIL + 0.2, 0.25); P(aud.tick(), T_30, 0.5)
    [P(aud.tick(), T_30 + 0.25 * k, 0.35) for k in range(1, int(max(1, (T_ETLA - T_30) / 0.25)))]
    P(aud.ding(), T_ETLA - 0.15, 0.5); P(aud.riser(max(0.6, T_DEC - T_ETLA)), T_ETLA, 0.25); P(aud.ding(), T_VID - 0.4, 0.5)
    P(aud.rainnoise(max(0.5, T_REF - T_VID - 0.4)), T_VID + 0.4, 0.2); P(aud.pop(), T_RIN, 0.4)
    P(aud.clunk(), T_REF, 0.5); P(H(max(0.9, T_Q - T_REF)), T_REF + 0.3, 0.2)
    P(aud.pop(), T_Q, 0.5); P(aud.pop(), T_ECR, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_bouilloire')
