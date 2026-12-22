"""Épisode court (30 s, 22 h) : « Du sel sur ta tache de vin ? Erreur ! » — le sel peut fixer la couleur ; le bon geste : un chiffon blanc
et de l'eau bien froide, tamponner sans frotter, du bord vers le centre (frotter étale, l'eau chaude fixe) ; puis rincer à l'eau froide par
l'envers et laver vite ; plus on agit tôt, mieux ça part.
Sources : Liebherr (« Éliminer les taches de vin rouge » : le sel fait partie des remèdes inefficaces), Siemens (taches de vin rouge :
tamponner, eau froide), Lemonade, HG (« enlever une tache de vin »), Le Tribunal du Net (sel qui fixe les tanins)."""
from epcore import *
from set_cuisine import kitchen, env_kitchen, WM_X
from set_vin import drop_mesh, table, stain, salt_pile, shaker, wine_glass, splash, rag, water_glass, STAIN, TX, TY, TZ
from w_vin import WORDS, VEND, M
from kit import make_K, make_talk, face, card

OFF, TAIL = 0.3, 1.2
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("oui", "ou", "non", "!"), "OUI OU NON !")]
HL = {"SEL", "VIN ?", "ERREUR !", "FIXER", "COULEUR", "CHIFFON", "BLANC,", "FROIDE.", "TAMPONNES,", "JAMAIS", "FROTTER,", "BORD", "CENTRE.",
      "ÉTALE", "CHAUDE,", "FIXE.", "ROUGE,", "S'ÉCLAIRCIT.", "L'ENVERS,", "MACHINE,", "VITE.", "TÔT,", "SEL ?", "OUI OU NON !"}
SUBS = build_subs(WORDS, MERGE)

T_ERR = K("Erreur"); T_LE = K("Le"); T_BON = K("Le", 2); T_CHIF = K("chiffon"); T_FROI = K("froide"); T_TU = K("Tu"); T_BORD = K("bord")
T_FRO = K("Frotter"); T_ETL = K("Et"); T_REG = K("Regarde"); T_ECL = K("s'éclaircit"); T_ENS = K("Ensuite"); T_MACH = K("machine")
T_PLUS = K("Plus"); T_Q = K("Toi"); T_ECR = K("Écris")
HOOK = ("DU SEL SUR TA", "TACHE DE VIN ?", T_LE)
CTA = ("TOI, T'AVAIS DÉJÀ", "MIS DU SEL ?", T_Q)

BLUE = (40, 120, 230); HOT = (232, 64, 52); GRN = (40, 160, 80)
ROG = (0.55, 0, 0.55); CAMP = (0.4, 1.5, 3.6)
CAM_ROG = ((CAMP, (0.85, 1.1, 0.4), 48), ((0.5, 1.45, 3.1), (0.85, 1.15, 0.4), 46))
SX_, SY_, SZ_ = STAIN
CAM_T = ((SX_ + 0.12, TY + 0.55, SZ_ + 0.42), (SX_, TY, SZ_ - 0.02), 44)
CAM_T2 = ((SX_ + 0.06, TY + 0.42, SZ_ + 0.3), (SX_, TY, SZ_ - 0.02), 40)

def sub_y(tv):
    roger = (T_LE <= tv < T_BON) or tv >= T_Q
    return 1080 if roger else 1300

def base(extra=()):
    return list(kitchen()) + table() + list(extra)

def rpose(tv, **kw):
    d = dict(pos=ROG, yaw=face(ROG, CAMP, 0.1), armL=(0.2, 0.1), armR=(0.2, 0.1), brow=0.2, mouth=talk(tv), t=tv); d.update(kw); return d

def dab(tv, t0, x=0.0, z=0.0, red=0.0):
    h = 0.05 * abs(math.sin((tv - t0) * 7))
    return rag(T(SX_ + x, TY + 0.012 + h, SZ_ + z), red)

# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : le verre se renverse, la tache s'étend, la salière arrive et verse du sel ; croix."""
    tip = ease(at(tv, 0.0, 0.5))
    gM = ch(T(SX_ - 0.16, TY + 0.006, SZ_ + 0.02), Rz(-1.35 * tip))
    items = base(wine_glass(gM, 1 - tip) + splash(tv, 0.1, 0.9, (SX_ - 0.12, TY + 0.06, SZ_)) + stain(0.3 + 0.7 * at(tv, 0.2, 1.2)))
    sh = at(tv, 1.0, 1.6)
    if tv >= 0.9:
        items += shaker(ch(T(SX_ + 0.03, TY + 0.2 - 0.05 * sh, SZ_), Rz(2.6 * sh)))
        items += salt_pile(at(tv, 1.5, T_ERR))
    cam = cam_lerp(((SX_ + 0.25, TY + 0.6, SZ_ + 0.65), (SX_ - 0.05, TY + 0.05, SZ_), 46), CAM_T, ease(at(tv, 0, T_LE)))
    def post(img, cam):
        if tv >= T_ERR:
            x, y = proj(cam, tuple(STAIN)); ov.paste(img, ov.cross_icon(100), x + 120, y - 90, scale=ov.pop(tv - T_ERR))
            ov.paste(img, ov.pill("LE SEL ? NON !", 66, HOT), W / 2, 1500, scale=ov.pop(tv - T_ERR))
    return items, cam, env_kitchen(), post

def S2(tv):
    """Roger : le sel peut fixer la couleur."""
    items = base(stain(1.0) + salt_pile(1.0)) + rog(**rpose(tv, armR=(0.4, 1.0), elbowR=1.3, brow=0.5))[0]
    cam = cam_lerp(*CAM_ROG, at(tv, T_LE, T_BON))
    def post(img, cam):
        tf = K("fixer") - 0.1
        if tv >= tf: ov.paste(img, ov.pill("LE SEL PEUT FIXER LA COULEUR", 46, HOT), W / 2, 1480, scale=ov.pop(tv - tf))
    return items, cam, env_kitchen(), post

def S3(tv):
    """Le bon geste : chiffon blanc + eau bien froide."""
    items = base(stain(1.0) + rag(T(SX_ - 0.16, TY + 0.006, SZ_ + 0.1)) + water_glass(T(SX_ + 0.17, TY + 0.006, SZ_ - 0.02)))
    cam = cam_lerp(((SX_ + 0.15, TY + 0.5, SZ_ + 0.55), (SX_, TY + 0.03, SZ_), 44), CAM_T, at(tv, T_BON, T_TU))
    def post(img, cam):
        ov.paste(img, ov.pill("LE BON GESTE", 62, GRN), W / 2, 300, scale=ov.pop(tv - T_BON))
        if tv >= T_CHIF - 0.1: ov.paste(img, ov.pill("CHIFFON BLANC", 56, BLUE), W / 2, 1440, scale=ov.pop(tv - T_CHIF + 0.1))
        if tv >= T_FROI - 0.3: ov.paste(img, ov.pill("+ EAU BIEN FROIDE", 56, BLUE), W / 2, 1560, scale=ov.pop(tv - T_FROI + 0.3))
    return items, cam, env_kitchen(), post

def S4(tv):
    """On tamponne, sans frotter, du bord vers le centre."""
    u = at(tv, T_TU, T_FRO)
    a = 1.6 - 1.6 * u; r = 0.085 * (1 - 0.8 * u)
    items = base(stain(1.0, 0.15 * u) + dab(tv, T_TU, r * math.cos(a), r * math.sin(a), 0.3 * u))
    cam = cam_lerp(CAM_T, CAM_T2, at(tv, T_TU, T_FRO))
    def post(img, cam):
        ov.paste(img, ov.pill("TU TAMPONNES", 62, GRN), W / 2, 300, scale=ov.pop(tv - T_TU))
        if tv >= T_BORD - 0.2:
            for k in range(4):
                b = k * PI / 2 + 0.4
                x0, y0 = proj(cam, (SX_ + 0.16 * math.cos(b), TY, SZ_ + 0.16 * math.sin(b))); x1, y1 = proj(cam, (SX_ + 0.05 * math.cos(b), TY, SZ_ + 0.05 * math.sin(b)))
                ov.arrow(img, [(x0, y0), (x1, y1)], at(tv, T_BORD - 0.2, T_BORD + 0.4), ov.YEL)
            ov.paste(img, ov.pill("DU BORD VERS LE CENTRE", 52, BLUE), W / 2, 1480, scale=ov.pop(tv - T_BORD + 0.2))
    return items, cam, env_kitchen(), post

def S5(tv):
    """Frotter étale la tache ; l'eau chaude la fixe (deux croix)."""
    sp = at(tv, T_FRO, T_FRO + 0.8)
    items = base(stain(1.0, 0.15, spread=sp) + (rag(T(SX_ + 0.06 * math.sin(tv * 14), TY + 0.012, SZ_), 0.3) if tv < T_ETL else []))
    cam = cam_lerp(CAM_T2, CAM_T, at(tv, T_FRO, T_REG))
    def post(img, cam):
        ov.paste(img, ov.pill("FROTTER = ÇA S'ÉTALE", 56, HOT), W / 2, 300, scale=ov.pop(tv - T_FRO))
        ov.paste(img, ov.cross_icon(70), 120, 300, scale=ov.pop(tv - T_FRO - 0.2))
        if tv >= T_ETL:
            ov.paste(img, ov.pill("EAU CHAUDE = ÇA SE FIXE", 52, HOT), W / 2, 1480, scale=ov.pop(tv - T_ETL))
            ov.paste(img, ov.cross_icon(70), 120, 1480, scale=ov.pop(tv - T_ETL - 0.2))
    return items, cam, env_kitchen(), post

def S6(tv):
    """Preuve : le chiffon rougit, la nappe s'éclaircit."""
    u = at(tv, T_REG, T_ENS - 0.2)
    items = base(stain(1.0, 0.15 + 0.75 * u) + dab(tv, T_REG, 0.0, 0.0, 0.3 + 0.7 * u))
    cam = cam_lerp(CAM_T2, ((SX_ + 0.05, TY + 0.36, SZ_ + 0.24), (SX_, TY, SZ_ - 0.02), 40), at(tv, T_REG, T_ENS))
    def post(img, cam):
        if tv >= K("rouge") - 0.2: ov.paste(img, ov.pill("LE CHIFFON ROUGIT", 56, HOT), W / 2, 300, scale=ov.pop(tv - K("rouge") + 0.2))
        if tv >= T_ECL - 0.2:
            ov.paste(img, ov.pill("LA NAPPE S'ÉCLAIRCIT", 56, GRN), W / 2, 1480, scale=ov.pop(tv - T_ECL + 0.2))
    return items, cam, env_kitchen(), post

def S7(tv):
    """Rinçage à l'eau froide par l'envers, puis la machine, vite."""
    items = base(stain(1.0, 0.9) + drops(tv, T_ENS, T_MACH, [(SX_ + dx, TY + 0.35, SZ_ + dz) for dx in (-0.02, 0.02) for dz in (-0.02, 0.02)], 0.03, 3, floor=TY + 0.01, mesh=drop_mesh()))
    m = ease(at(tv, T_MACH - 0.4, T_MACH + 0.3))
    cam = cam_lerp(((SX_ + 0.15, TY + 0.6, SZ_ + 0.5), (SX_, TY + 0.1, SZ_), 46), ((WM_X - 0.1, 1.2, 0.8), (WM_X, 0.42, -0.4), 50), m)
    def post(img, cam):
        ov.paste(img, ov.pill("RINCE À L'EAU FROIDE", 56, BLUE), W / 2, 300, scale=ov.pop(tv - T_ENS))
        tl = K("l'envers") - 0.2
        if tv >= tl and tv < T_MACH - 0.3: ov.paste(img, ov.pill("PAR L'ENVERS", 56, BLUE), W / 2, 1480, scale=ov.pop(tv - tl))
        if tv >= T_MACH - 0.1: ov.paste(img, ov.pill("À LA MACHINE, VITE", 56, GRN), W / 2, 1480, scale=ov.pop(tv - T_MACH + 0.1))
    return items, cam, env_kitchen(), post

def S8(tv):
    """(nappe propre)"""
    return S8b(tv)

def S8b(tv):
    """Plus tu agis tôt, plus elle part : nappe propre."""
    items = base()
    cam = cam_lerp(((SX_ + 0.3, TY + 0.7, SZ_ + 0.8), (SX_, TY, SZ_), 48), ((SX_ + 0.2, TY + 0.6, SZ_ + 0.6), (SX_, TY, SZ_), 46), at(tv, T_PLUS, T_Q))
    def post(img, cam):
        ov.paste(img, ov.pill("AGIS VITE", 64, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_PLUS))
        x, y = proj(cam, tuple(STAIN)); ov.paste(img, ov.check_icon(90), x, y - 80, scale=ov.pop(tv - T_PLUS - 0.4))
    return items, cam, env_kitchen(), post

def S9(tv):
    """Question finale."""
    up = 0.3 + 1.9 * at(tv, T_ECR - 0.3, T_ECR + 0.1)
    items = base() + rog(**rpose(tv, armR=(up, 0.1), armL=(0.3, 0.9), elbowL=1.5, brow=0.35,
                                 mouth=max(talk(tv), 0.25) if tv < VEND else 0.5, blush=1.0 if tv > VEND else 0.0))[0]
    cam = cam_lerp(*CAM_ROG, at(tv, T_Q, VEND + TAIL))
    def post(img, cam):
        if tv >= T_ECR - 0.2:
            card(img, [("OUI", "", GRN), ("NON", "", HOT)], at(tv, T_ECR - 0.2, T_ECR + 0.6), 540, 1620, 600, None, hl=None, fs=60)
    return items, cam, env_kitchen(), post

SHOTS = [(T_LE, S1), (T_BON, S2), (T_TU, S3), (T_FRO, S4), (T_REG, S5), (T_ENS, S6), (T_PLUS, S7), (T_Q, S8), (99, S9)]

def sfx(P):
    P(aud.clunk(), 0.1, 0.5); P(aud.hiss(0.9), 0.2, 0.2); P(aud.hiss(0.9), 1.4, 0.25); P(aud.beep(0.25, 300), T_ERR, 0.5)
    P(aud.pop(), T_LE, 0.5); P(aud.pop(), K("fixer"), 0.4)
    P(aud.pop(), T_BON, 0.5); P(aud.pop(), T_CHIF, 0.4); P(aud.pop(), T_FROI, 0.4)
    P(aud.pop(), T_TU, 0.5); [P(aud.pop(), T_TU + 0.45 * k, 0.15) for k in range(int(max(1, (T_FRO - T_TU) / 0.45)))]
    P(aud.beep(0.2, 300), T_FRO, 0.4); P(aud.beep(0.2, 300), T_ETL, 0.4)
    P(aud.pop(), T_REG, 0.5); P(aud.ding(), T_ECL, 0.5)
    P(aud.rainnoise(max(0.8, T_MACH - T_ENS)), T_ENS, 0.2); P(aud.pop(), T_MACH, 0.5)
    P(aud.ding(), T_PLUS + 0.4, 0.5); P(aud.pop(), T_Q, 0.5); P(aud.pop(), T_ECR, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_vin')
