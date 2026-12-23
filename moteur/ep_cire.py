"""Épisode court (30 s, 22 h, sujet de Noël) : « De la cire de bougie sur ta table ? Pose ce couteau ! » — un glaçon dans un petit sachet
posé sur la cire, elle durcit et devient cassante ; une vieille carte en plastique glissée dessous la fait sauter sans rayer le bois ;
le voile restant : sèche-cheveux tout doux et papier absorbant qu'on tamponne ; sur un vernis, tester d'abord dans un coin.
Sources : Action (« nettoyer la cire de bougie » : glaçon dans un sac de congélation, carte rigide en plastique, sèche-cheveux en position
basse + papier absorbant, pas de couteau), Tom's Guide (« how to remove candle wax from wood »), NR Magazine (bois verni : prudence)."""
from epcore import *
from set_cuisine import kitchen, env_kitchen
from set_cire import table, candle, wax, flakes, knife, ice_bag, ice_cube, card_, dryer, towel, WAX, CANDLE, TX, TY, TZ
from w_cire import WORDS, VEND, M
from kit import make_K, make_talk, face, card

OFF, TAIL = 0.3, 1.2
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("oui", "ou", "non", "!"), "OUI OU NON !")]
HL = {"CIRE", "TABLE ?", "POSE", "COUTEAU !", "CONGÉLO", "GLAÇON.", "SAC,", "DURE", "CASSANTE.", "CARTE", "PLASTIQUE", "SAUTE",
      "RAYER", "BOIS.", "VOILE ?", "SÈCHE-CHEVEUX", "DOUX,", "TAMPONNES", "ABSORBANT.", "VERNIS,", "COIN.", "OUI OU NON !"}
SUBS = build_subs(WORDS, MERGE)

T_POSE = K("Pose"); T_AVEC = K("Avec"); T_GLA = K("glaçon"); T_TU = K("Tu"); T_DEUX = K("Deux"); T_ETLA = K("Et"); T_REG = K("Regarde")
T_IL = K("Il"); T_SECH = K("Sèche-cheveux"); T_SUR = K("Sur"); T_Q = K("Tu", 2); T_ECR = K("Écris")
HOOK = ("DE LA CIRE", "SUR TA TABLE ?", T_AVEC)
CTA = ("TU LE SAVAIS,", "ÇA ?", T_Q)

BLUE = (40, 120, 230); HOT = (232, 64, 52); GRN = (40, 160, 80)
ROG = (0.55, 0, 0.55); CAMP = (0.4, 1.5, 3.6)
CAM_ROG = ((CAMP, (0.85, 1.1, 0.4), 48), ((0.5, 1.45, 3.1), (0.85, 1.15, 0.4), 46))
WX, WY, WZ = WAX
CAM_W = ((WX + 0.16, TY + 0.5, WZ + 0.5), (WX, TY + 0.01, WZ - 0.01), 40)
CAM_W2 = ((WX + 0.08, TY + 0.36, WZ + 0.36), (WX, TY + 0.01, WZ - 0.01), 38)
CAM_LOW = ((WX + 0.36, TY + 0.14, WZ + 0.3), (WX, TY + 0.02, WZ), 40)

def sub_y(tv):
    roger = (T_POSE <= tv < T_AVEC) or tv >= T_Q
    return 1080 if roger else 1320

def env():
    e = dict(env_kitchen(dark=0.25))
    e['points'] = list(e.get('points', [])) + [((CANDLE[0], CANDLE[1] + 0.26, CANDLE[2]), (1.0, 0.75, 0.45), 0.6, 1.2)]
    return e

def base(extra=()):
    return list(kitchen()) + table() + list(extra)

def rpose(tv, **kw):
    d = dict(pos=ROG, yaw=face(ROG, CAMP, -0.1), armL=(0.2, 0.1), armR=(0.2, 0.1), brow=0.2, mouth=talk(tv), t=tv); d.update(kw); return d

def drips(tv, t0, t1):
    """Gouttes de cire qui tombent de la bougie vers la flaque."""
    out = []; m = None
    from set_cire import _m
    m = _m('wd', lambda: merge([sphere(0.006, 6, 3, hexc('C2283A'), cast=False)]))
    src = np.array((CANDLE[0] + 0.03, CANDLE[1] + 0.2, CANDLE[2] + 0.02))
    for i in range(int((t1 - t0) / 0.35) + 1):
        tb = t0 + i * 0.35; age = tv - tb
        if age < 0: continue
        u = min(1.0, age / 0.45)
        p = lerp(src, WAX + np.array((0, 0.01, 0)), u); p[1] = src[1] - (src[1] - WAX[1] - 0.01) * u * u
        if u < 1.0: out.append((m, T(*p)))
    return out

# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : la bougie coule, la flaque grossit, un couteau arrive pour gratter."""
    u = ease(at(tv, 0.6, T_POSE))
    items = base(candle(0.16, True, tv) + wax(0.55 + 0.45 * at(tv, 0, 1.4)) + drips(tv, -0.4, 1.2) +
                 knife(ch(T(WX + 0.28 - 0.18 * u, TY + 0.09 - 0.06 * u, WZ + 0.12 - 0.05 * u), Ry(2.6), Rz(-0.4))))
    cam = cam_lerp(((WX + 0.1, TY + 0.55, WZ + 0.75), (WX - 0.02, TY + 0.08, WZ - 0.03), 44), ((WX + 0.14, TY + 0.46, WZ + 0.6), (WX + 0.03, TY + 0.03, WZ), 42), ease(at(tv, 0, T_POSE)))
    def post(img, cam):
        if tv > 0.6:
            x, y = proj(cam, (WX, TY, WZ)); ov.ring(img, x, y, 170, 110, at(tv, 0.6, 1.1), HOT)
    return items, cam, env(), post

def S2(tv):
    """Roger : « Pose ce couteau ! »"""
    items = base(candle(0.16, True, tv) + wax(1.0)) + rog(**rpose(tv, armR=(0.4, 1.3), elbowR=1.1, armL=(0.3, 0.2), brow=0.6))[0]
    cam = cam_lerp(*CAM_ROG, at(tv, T_POSE, T_AVEC + 0.4))
    def post(img, cam):
        ov.paste(img, ov.cross_icon(80), 800, 560, scale=ov.pop(tv - T_POSE - 0.2))
        ov.paste(img, ov.pill("PAS DE COUTEAU", 54, HOT), W / 2, 1480, scale=ov.pop(tv - T_POSE - 0.1))
    return items, cam, env(), post

def S3(tv):
    """Le glaçon sort du congélo et tombe dans le sachet."""
    u = ease(at(tv, T_AVEC, T_GLA + 0.2))
    p = lerp(np.array((WX + 0.12, TY + 0.3, WZ + 0.05)), np.array((WX + 0.12, TY + 0.06, WZ + 0.05)), u)
    items = base(candle(0.16, False) + wax(1.0) + ice_cube(ch(T(*p), Ry(tv * 2), Rx(0.4))))
    cam = cam_lerp(((WX + 0.26, TY + 0.4, WZ + 0.65), (WX + 0.08, TY + 0.1, WZ), 40), ((WX + 0.22, TY + 0.32, WZ + 0.5), (WX + 0.08, TY + 0.06, WZ), 38), at(tv, T_AVEC, T_TU))
    def post(img, cam):
        if tv >= K("congélo") - 0.3: ov.paste(img, ov.pill("UN TRUC DE TON CONGÉLO", 50, BLUE), W / 2, 300, scale=ov.pop(tv - K("congélo") + 0.3))
        if tv >= T_GLA - 0.15: ov.paste(img, ov.pill("UN GLAÇON", 66, ov.ORANGE), W / 2, 1480, scale=ov.pop(tv - T_GLA + 0.15))
    return items, cam, env(), post

def S4(tv):
    """Dans un petit sachet, posé sur la cire."""
    u = ease(at(tv, T_TU + 0.6, T_DEUX - 0.3))
    p = lerp(np.array((WX + 0.14, TY + 0.12, WZ + 0.06)), np.array((WX, TY + 0.006, WZ)), u)
    items = base(candle(0.16, False) + wax(1.0) + ice_bag(T(*p)))
    cam = cam_lerp(CAM_W, CAM_W2, at(tv, T_TU, T_DEUX))
    def post(img, cam):
        ov.paste(img, ov.pill("DANS UN PETIT SAC", 58, BLUE), W / 2, 300, scale=ov.pop(tv - T_TU))
        if u > 0.6: ov.paste(img, ov.pill("POSÉ SUR LA CIRE", 58, ov.ORANGE), W / 2, 1480, scale=ov.pop(tv - T_TU - 1.0))
    return items, cam, env(), post

def S5(tv):
    """Deux minutes : on enlève le sachet, la cire est dure et givrée."""
    h = at(tv, T_DEUX, T_DEUX + 1.2)
    lift = ease(at(tv, T_DEUX + 1.0, T_ETLA))
    items = base(candle(0.16, False) + wax(1.0, h) + ice_bag(T(WX + 0.2 * lift, TY + 0.006 + 0.1 * lift, WZ), melt=h))
    cam = cam_lerp(CAM_W2, ((WX + 0.05, TY + 0.28, WZ + 0.24), (WX, TY + 0.01, WZ - 0.01), 36), at(tv, T_DEUX, T_ETLA))
    def post(img, cam):
        ov.paste(img, ov.pill("2 MINUTES", 66, BLUE), W / 2, 300, scale=ov.pop(tv - T_DEUX))
        if tv >= K("dure") - 0.2: ov.paste(img, ov.pill("DURE ET CASSANTE", 58, GRN), W / 2, 1480, scale=ov.pop(tv - K("dure") + 0.2))
    return items, cam, env(), post

def S6(tv):
    """La vieille carte glisse sous la cire (vue rasante)."""
    u = ease(at(tv, T_ETLA + 0.3, T_REG))
    items = base(candle(0.16, False) + wax(1.0, 1.0) + card_(ch(T(WX + 0.13 - 0.07 * u, TY + 0.004, WZ + 0.01), Ry(0.2), Rz(0.12))))
    cam = cam_lerp(CAM_LOW, ((WX + 0.3, TY + 0.12, WZ + 0.26), (WX, TY + 0.015, WZ), 38), at(tv, T_ETLA, T_REG))
    def post(img, cam):
        ov.paste(img, ov.pill("UNE VIEILLE CARTE", 58, BLUE), W / 2, 300, scale=ov.pop(tv - T_ETLA - 0.2))
        x, y = proj(cam, (WX + 0.1, TY, WZ + 0.01))
        ov.arrow(img, [(x + 160, y + 40), (x - 10, y + 10)], at(tv, T_ETLA + 0.5, T_ETLA + 1.0), ov.YEL)
    return items, cam, env(), post

def S7(tv):
    """Preuve : la cire saute d'un coup, le bois est intact."""
    g = at(tv, T_REG + 0.25, T_REG + 0.45)
    items = base(candle(0.16, False) + wax(1.0, 1.0, gone=g, film=0.8 * g) + flakes(tv, T_REG + 0.25) +
                 card_(ch(T(WX + 0.06 - 0.05 * at(tv, T_REG, T_REG + 0.3), TY + 0.004, WZ + 0.01), Ry(0.2), Rz(0.12))))
    cam = cam_lerp(((WX + 0.3, TY + 0.12, WZ + 0.26), (WX, TY + 0.015, WZ), 38), ((WX + 0.12, TY + 0.34, WZ + 0.36), (WX, TY + 0.01, WZ), 38), ease(at(tv, T_REG + 0.7, T_IL)))
    def post(img, cam):
        if tv >= T_REG + 0.3: ov.paste(img, ov.pill("ELLE SAUTE D'UN COUP", 56, GRN), W / 2, 300, scale=ov.pop(tv - T_REG - 0.3))
        if tv >= K("rayer") - 0.2:
            ov.paste(img, ov.pill("SANS RAYER LE BOIS", 56, GRN), W / 2, 1480, scale=ov.pop(tv - K("rayer") + 0.2))
            x, y = proj(cam, (WX, TY, WZ)); ov.paste(img, ov.check_icon(80), x + 200, y - 160, scale=ov.pop(tv - K("rayer")))
    return items, cam, env(), post

def S8(tv):
    """Le voile : sèche-cheveux tout doux puis papier absorbant qu'on tamponne."""
    tamp = at(tv, K("tamponnes") - 0.2, T_SUR)
    f = 0.8 * (1 - 0.9 * tamp)
    dry_u = ease(at(tv, T_SECH - 0.3, T_SECH + 0.3)) * (1 - ease(at(tv, K("tamponnes") - 0.25, K("tamponnes") + 0.2)))
    items = base(candle(0.16, False) + wax(0.0, film=f) +
                 dryer(ch(T(WX + 0.11 + 0.3 * (1 - dry_u), TY + 0.12, WZ + 0.03), Ry(PI / 2), Rx(-0.45)), True, tv))
    if tamp > 0:
        b = abs(math.sin((tv - K("tamponnes")) * 9)) * 0.03
        items += towel(T(WX, TY + 0.004 + b + 0.12 * (1 - ease(at(tv, K("tamponnes") - 0.3, K("tamponnes")))), WZ), red=tamp)
    cam = cam_lerp(((WX + 0.18, TY + 0.48, WZ + 0.6), (WX, TY + 0.06, WZ), 40), ((WX + 0.1, TY + 0.4, WZ + 0.5), (WX, TY + 0.04, WZ), 38), at(tv, T_IL, T_SUR))
    def post(img, cam):
        ov.paste(img, ov.pill("UN VOILE ?", 60, HOT), W / 2, 300, scale=ov.pop(tv - T_IL))
        if tv >= T_SECH - 0.1: ov.paste(img, ov.pill("SÈCHE-CHEVEUX TOUT DOUX", 50, BLUE), W / 2, 420, scale=ov.pop(tv - T_SECH + 0.1))
        if tamp > 0: ov.paste(img, ov.pill("PAPIER ABSORBANT", 58, ov.ORANGE), W / 2, 1480, scale=ov.pop(tv - K("tamponnes") + 0.2))
    return items, cam, env(), post

def S9(tv):
    """Sur un vernis : tester d'abord dans un coin."""
    items = base(candle(0.16, True, tv) + ice_bag(T(TX + 0.5, TY + 0.006, TZ + 0.33)))
    cam = cam_lerp(((TX + 0.75, TY + 0.4, TZ + 0.75), (TX + 0.45, TY, TZ + 0.3), 42), ((TX + 0.7, TY + 0.32, TZ + 0.68), (TX + 0.48, TY, TZ + 0.32), 40), at(tv, T_SUR, T_Q))
    def post(img, cam):
        ov.paste(img, ov.pill("BOIS VERNI ?", 60, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_SUR))
        if tv >= K("coin") - 0.3:
            ov.paste(img, ov.pill("TESTE DANS UN COIN", 58, BLUE), W / 2, 1480, scale=ov.pop(tv - K("coin") + 0.3))
            x, y = proj(cam, (TX + 0.5, TY, TZ + 0.33)); ov.ring(img, x, y, 140, 90, at(tv, K("coin") - 0.2, K("coin") + 0.3), ov.YEL)
    return items, cam, env(), post

def S10(tv):
    """Question finale."""
    up = 0.3 + 1.9 * at(tv, T_ECR - 0.3, T_ECR + 0.1)
    items = base(candle(0.16, True, tv)) + rog(**rpose(tv, armR=(up, 0.1), armL=(0.3, 0.9), elbowL=1.5, brow=0.35,
                                                       mouth=max(talk(tv), 0.25) if tv < VEND else 0.5, blush=1.0 if tv > VEND else 0.0))[0]
    cam = cam_lerp(*CAM_ROG, at(tv, T_Q, VEND + TAIL))
    def post(img, cam):
        if tv >= T_ECR - 0.2:
            card(img, [("OUI", "", GRN), ("NON", "", HOT)], at(tv, T_ECR - 0.2, T_ECR + 0.6), 540, 1620, 600, None, hl=None, fs=60)
    return items, cam, env(), post

SHOTS = [(T_POSE, S1), (T_AVEC, S2), (T_TU, S3), (T_DEUX, S4), (T_ETLA, S5), (T_REG, S6), (T_IL, S7), (T_SUR, S8), (T_Q, S9), (99, S10)]

def sfx(P):
    for k in range(4): P(aud.plink(), 0.2 + 0.35 * k, 0.4)
    P(aud.pop(), T_POSE, 0.5); P(aud.pop(), K("congélo"), 0.4); P(aud.clunk(), T_GLA, 0.4)
    P(aud.pop(), T_TU, 0.5); P(aud.thud(), T_DEUX - 0.3, 0.3)
    P(aud.tick(), T_DEUX, 0.5); P(aud.ding(), K("dure"), 0.5)
    P(aud.pop(), T_ETLA, 0.5); P(aud.chop(), T_REG + 0.25, 0.5); P(aud.ding(), K("rayer"), 0.5)
    P(aud.pop(), T_IL, 0.5); P(aud.hiss(1.4), T_SECH, 0.25); P(aud.pop(), K("tamponnes"), 0.4)
    P(aud.pop(), T_SUR, 0.5); P(aud.pop(), T_Q, 0.5); P(aud.pop(), T_ECR, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_cire')
