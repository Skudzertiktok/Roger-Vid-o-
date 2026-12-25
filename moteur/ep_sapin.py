"""Épisode court (30 s, 22 h) : « Ton sapin perd ses aiguilles partout ? Il a juste soif ! » — un sapin coupé boit beaucoup, surtout les
premiers jours ; sans eau il sèche et perd ses aiguilles. Le geste : un pied à réservoir, de l'eau remise tous les jours, le bas du tronc
toujours dans l'eau ; et loin du radiateur (la chaleur le dessèche). Aiguilles vertes, parquet propre.
Sources : Futura (« 6 secrets pour garder son sapin vert » : base du tronc dans l'eau, loin des sources de chaleur), ConsoGlobe (sapin près
d'un radiateur sans eau dans le pied : aiguilles au sol avant Noël), Jardiner malin (« sapin qui perd ses aiguilles » : il a cessé de boire ou
il a trop chaud)."""
from epcore import *
from ep_rad import radiator, env_r, RAD_X, RAD_Z
from w_sapin import WORDS, VEND, M
from kit import make_K, make_talk, face, card

OFF, TAIL = 0.3, 1.2
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("vrai", "ou", "faux", "!"), "VRAI OU FAUX !"), (("tous", "les", "jours."), "TOUS LES JOURS."), (("pied", "à", "réservoir,"), "PIED À RÉSERVOIR,")]
HL = {"SAPIN", "AIGUILLES", "PARTOUT ?", "SOIF !", "BOIT,", "BEAUCOUP,", "PREMIERS", "D'EAU,", "SÈCHE,", "TOMBENT.", "GESTE", "PIED À RÉSERVOIR,",
      "TOUS LES JOURS.", "TREMPER.", "RADIATEUR", "DESSÈCHE.", "VERTES,", "PROPRE.", "VRAI OU FAUX !"}
SUBS = build_subs(WORDS, MERGE)

T_IL = K("Il"); T_UN = K("Un"); T_SIL = K("S'il"); T_GES = K("Le"); T_BAS = K("Le", 2); T_ELO = K("Et"); T_REG = K("Regarde")
T_Q = K("Toi"); T_ECR = K("Écris")
HOOK = ("TON SAPIN PERD", "SES AIGUILLES ?", T_IL)
CTA = ("TON SAPIN :", "VRAI OU FAUX ?", T_Q)

BLUE = (40, 120, 230); HOT = (232, 64, 52); GRN = (40, 160, 80); DARK = (30, 30, 40)
TS = 0.85
TREE_HOT = np.array((0.35, 0.0, -1.75))      # collé au radiateur
TREE_OK = np.array((-1.2, 0.0, -1.5))        # loin du radiateur
ROG = (-0.35, 0, -0.75); CAMP = (0.0, 1.5, 2.1)
CAM_ROG = (((-0.5, 1.45, 2.0), (-0.55, 1.05, -1.2), 52), ((-0.5, 1.42, 1.7), (-0.55, 1.07, -1.2), 50))
_C = {}

def _m(k, f):
    if k not in _C: _C[k] = f()
    return _C[k]

def sub_y(tv):
    return 1080 if (T_UN <= tv < T_SIL) or tv >= T_Q else 1320

def tree_mesh(dry=0.0):
    k = 'tr%.1f' % round(dry, 1)
    def mk():
        m = tree(11, 'pine').xf(S(TS))
        m.C = lerp(m.C, np.ones_like(m.C) * hexc('A8893E'), 0.9 * dry)
        return m
    return _m(k, mk)

def pot(water=1.0, top=False):
    L = 3 if top else 2
    """Pied à réservoir rouge ; disque d'eau à hauteur `water`."""
    out = [(_m('pot', lambda: merge([cylinder(0.24, 0.19, 14, hexc('B03A2E')), cylinder(0.25, 0.03, 14, hexc('E8C46A')).xf(T(0, 0.0, 0))])), None)]
    if water > 0.02:
        k = 'wat%.1f%d' % (round(water, 1), L)
        out.append((_m(k, lambda: cylinder(0.215, 0.004, 14, lerp(hexc('6E6258'), hexc('5FA8E0'), water), emit=0.4 * water, cast=False, layer=L)), ('w', 0.197)))
    else:
        out.append((_m('dry%d' % L, lambda: cylinder(0.215, 0.004, 14, hexc('6E6258'), cast=False, layer=L)), ('w', 0.197)))
    return out

def sapin(at_, dry=0.0, water=1.0, top=False):
    items = [(tree_mesh(dry), T(*at_))]
    for m, M in pot(water, top):
        items.append((m, T(*at_) if M is None else T(at_[0], M[1], at_[2])))
    return items

def needle_mesh():
    return _m('nd', lambda: box(0.04, 0.006, 0.008, hexc('7A8A3A'), cast=False))

def floor_needles(at_, amt):
    if amt <= 0.02: return []
    rng = np.random.default_rng(3); n = int(70 * amt); out = []
    for i in range(n):
        r = rng.uniform(0.28, 0.85); a = rng.uniform(0, 6.3)
        out.append((needle_mesh(), ch(T(at_[0] + r * math.cos(a), 0.003, at_[2] + r * math.sin(a) * 0.8 + 0.1), Ry(rng.uniform(0, 3)))))
    return out

def falling(tv, at_, t0, t1, rate=0.06):
    rng = np.random.default_rng(8)
    srcs = [at_ + np.array((rng.uniform(-0.6, 0.6), rng.uniform(0.6, 1.6), rng.uniform(-0.2, 0.5))) for _ in range(14)]
    return drops(tv, t0, t1, srcs, rate, 5, g=1.2, floor=0.0, mesh=needle_mesh())

def can(M):
    return [(_m('can', lambda: merge([cylinder(0.13, 0.24, 12, hexc('2F8F55')), cylinder(0.025, 0.34, 6, hexc('2F8F55')).xf(ch(T(-0.1, 0.12, 0), Rz(1.0))),
                                       box(0.03, 0.18, 0.03, hexc('2F8F55')).xf(T(0.12, 0.2, 0))])), M)]

def salon(extra=(), rad=True):
    items = list(room(False)['static'])
    if rad: items += radiator(warm=0.7)
    return items + list(extra)

def rpose(tv, **kw):
    d = dict(pos=ROG, yaw=face(ROG, CAMP, 0.0), armL=(0.2, 0.1), armR=(0.2, 0.1), brow=0.2, mouth=talk(tv), t=tv); d.update(kw); return d

def heat(img, cam, tv, amt=1.0):
    x, y = proj(cam, (RAD_X, 0.5, RAD_Z + 0.1))
    ov.glow(img, x, y, int(230 + 30 * math.sin(tv * 6)), (255, 110, 40), 0.55 * amt)

# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : les aiguilles tombent du sapin collé au radiateur ; tapis d'aiguilles au sol."""
    items = salon(sapin(TREE_HOT, dry=0.7, water=0.0) + floor_needles(TREE_HOT, 0.6 + 0.4 * at(tv, 0, T_UN)) + falling(tv, TREE_HOT, -2, T_UN + 1, 0.04))
    cam = cam_lerp(((0.9, 1.9, 1.0), (0.3, 0.9, -1.7), 54), ((0.8, 1.5, 0.6), (0.3, 0.7, -1.7), 52), ease(at(tv, 0, T_UN)))
    def post(img, cam):
        heat(img, cam, tv, 0.6)
        if tv > 0.6:
            x, y = proj(cam, TREE_HOT + (0, 0.02, 0.3)); ov.ring(img, x, y, 300, 110, at(tv, 0.6, 1.1), HOT)
        if tv >= T_IL - 0.1: ov.paste(img, ov.pill("IL A JUSTE SOIF !", 60, BLUE), W / 2, 1480, scale=ov.pop(tv - T_IL + 0.1))
    return items, cam, env_r(heat=0.5), post

def S2(tv):
    """Roger : un sapin coupé, ça boit beaucoup, surtout les premiers jours."""
    items = salon(sapin(TREE_OK, dry=0.0)) + rog(**rpose(tv, armR=(0.4, 1.3), elbowR=1.2, brow=0.4))[0]
    cam = cam_lerp(*CAM_ROG, at(tv, T_UN, T_SIL))
    def post(img, cam):
        if tv >= K("boit") - 0.2: ov.paste(img, ov.pill("UN SAPIN COUPÉ, ÇA BOIT", 52, BLUE), W / 2, 1480, scale=ov.pop(tv - K("boit") + 0.2))
        if tv >= K("premiers") - 0.2: ov.paste(img, ov.pill("SURTOUT LES 1ers JOURS", 52, ov.ORANGE), W / 2, 1600, scale=ov.pop(tv - K("premiers") + 0.2))
    return items, cam, env_r(heat=0.3), post

CAM_POT = lambda p: (((p[0] + 0.6, 0.5, p[2] + 1.6), (p[0], 0.2, p[2]), 48), ((p[0] + 0.5, 0.46, p[2] + 1.35), (p[0], 0.2, p[2]), 46))

def S3(tv):
    """Pied vide : il sèche, les aiguilles tombent."""
    d = 0.3 + 0.5 * at(tv, T_SIL, T_GES)
    items = salon(sapin(TREE_HOT, dry=d, water=0.0, top=True) + floor_needles(TREE_HOT, 0.4 + 0.5 * at(tv, T_SIL, T_GES)) + falling(tv, TREE_HOT, T_SIL - 1, T_GES, 0.05))
    cam = cam_lerp(*CAM_POT(TREE_HOT), at(tv, T_SIL, T_GES))
    def post(img, cam):
        ov.paste(img, ov.pill("PLUS D'EAU DANS LE PIED", 54, HOT), W / 2, 300, scale=ov.pop(tv - T_SIL))
        if tv >= K("sèche") - 0.2: ov.paste(img, ov.pill("IL SÈCHE", 60, ov.ORANGE), W / 2, 1480, scale=ov.pop(tv - K("sèche") + 0.2))
        if tv >= K("tombent") - 0.3: ov.paste(img, ov.pill("LES AIGUILLES TOMBENT", 52, HOT), W / 2, 1600, scale=ov.pop(tv - K("tombent") + 0.3))
    return items, cam, env_r(heat=0.4), post

def S4(tv):
    """Le geste : pied à réservoir, on remet de l'eau tous les jours (arrosoir)."""
    t_rem = K("remets"); w = 0.2 + 0.8 * at(tv, t_rem, T_BAS - 0.2)
    cp = TREE_OK + np.array((0.42, 0.42, 0.2))
    extra = sapin(TREE_OK, dry=0.0, water=w, top=True)
    if tv >= t_rem - 0.4:
        extra += can(ch(T(*cp), Rz(0.5))) + drops(tv, t_rem, T_BAS, [cp + (-0.3, 0.02, -0.05)], 0.05, 4, g=6, floor=0.1,
                                                  mesh=_m('dr', lambda: sphere(0.016, 5, 4, hexc('7EC8FF'), emit=0.5, cast=False)), vel=(-0.25, 0, -0.05))
    items = salon(extra)
    cam = cam_lerp(*CAM_POT(TREE_OK), at(tv, T_GES, T_BAS))
    def post(img, cam):
        ov.paste(img, ov.pill("UN PIED À RÉSERVOIR", 56, GRN), W / 2, 300, scale=ov.pop(tv - T_GES - 0.2))
        if tv >= t_rem - 0.2: ov.paste(img, ov.pill("DE L'EAU TOUS LES JOURS", 54, BLUE), W / 2, 1480, scale=ov.pop(tv - t_rem + 0.2))
    return items, cam, env_r(heat=0.3), post

def S5(tv):
    """Le bas du tronc doit toujours tremper (plongée dans le pied)."""
    items = salon(sapin(TREE_OK, dry=0.0, water=1.0, top=True))
    p = TREE_OK
    cam = cam_lerp(((p[0] + 0.25, 0.38, p[2] + 0.62), (p[0], 0.17, p[2]), 44), ((p[0] + 0.2, 0.37, p[2] + 0.52), (p[0], 0.17, p[2]), 42), at(tv, T_BAS, T_ELO))
    def post(img, cam):
        ov.paste(img, ov.pill("LE TRONC TOUJOURS DANS L'EAU", 50, BLUE), W / 2, 300, scale=ov.pop(tv - T_BAS))
        x, y = proj(cam, (p[0], 0.18, p[2])); ov.ring(img, x, y, 200, 130, at(tv, T_BAS + 0.2, T_BAS + 0.7), ov.YEL, 10)
    return items, cam, env_r(heat=0.3), post

def S6(tv):
    """On l'éloigne du radiateur : la chaleur le dessèche."""
    u = ease(at(tv, T_ELO + 0.3, K("chaleur")))
    pos = TREE_HOT + (TREE_OK - TREE_HOT) * u
    items = salon(sapin(pos, dry=0.3 * (1 - u)))
    cam = cam_lerp(((0.1, 1.8, 2.9), (0.0, 0.8, -1.8), 64), ((0.05, 1.75, 2.6), (-0.05, 0.8, -1.8), 62), at(tv, T_ELO, T_REG))
    def post(img, cam):
        heat(img, cam, tv, 1.0)
        a = proj(cam, (TREE_HOT[0] + 0.1, 1.3, TREE_HOT[2])); b = proj(cam, (TREE_OK[0] + 0.1, 1.3, TREE_OK[2]))
        ov.arrow(img, [a, ((a[0] + b[0]) / 2, a[1] - 60), b], ((tv - T_ELO) * 0.9) % 1.0, (255, 255, 255), 16, 220)
        ov.paste(img, ov.pill("LOIN DU RADIATEUR", 58, HOT), W / 2, 300, scale=ov.pop(tv - T_ELO))
        if tv >= K("chaleur") - 0.2: ov.paste(img, ov.pill("LA CHALEUR LE DESSÈCHE", 52, ov.ORANGE), W / 2, 1480, scale=ov.pop(tv - K("chaleur") + 0.2))
    return items, cam, env_r(heat=0.5), post

def S7(tv):
    """Preuve : aiguilles bien vertes, parquet propre."""
    items = salon(sapin(TREE_OK, dry=0.0, water=1.0))
    cam = cam_lerp(((-0.4, 1.3, 1.0), (-1.1, 0.8, -1.5), 54), ((-0.5, 1.2, 0.7), (-1.1, 0.75, -1.5), 52), at(tv, T_REG, T_Q))
    def post(img, cam):
        if tv >= K("vertes") - 0.3:
            ov.paste(img, ov.pill("AIGUILLES BIEN VERTES", 54, GRN), W / 2, 300, scale=ov.pop(tv - K("vertes") + 0.3))
            ov.paste(img, ov.check_icon(80), 830, 620, scale=ov.pop(tv - K("vertes")))
        if tv >= K("parquet") - 0.2: ov.paste(img, ov.pill("PARQUET PROPRE", 58, GRN), W / 2, 1480, scale=ov.pop(tv - K("parquet") + 0.2))
    return items, cam, env_r(heat=0.3), post

def S8(tv):
    up = 0.3 + 1.9 * at(tv, T_ECR - 0.3, T_ECR + 0.1)
    items = salon(sapin(TREE_OK, dry=0.0)) + rog(**rpose(tv, armR=(up, 0.1), armL=(0.3, 0.9), elbowL=1.5, brow=0.35,
                                                       mouth=max(talk(tv), 0.25) if tv < VEND else 0.5, blush=1.0 if tv > VEND else 0.0))[0]
    cam = cam_lerp(*CAM_ROG, at(tv, T_Q, VEND + TAIL))
    def post(img, cam):
        if tv >= T_ECR - 0.2:
            card(img, [("VRAI", "", GRN), ("FAUX", "", BLUE)], at(tv, T_ECR - 0.2, T_ECR + 0.6), 540, 1620, 600, None, hl=None, fs=60)
    return items, cam, env_r(heat=0.3), post

SHOTS = [(T_UN, S1), (T_SIL, S2), (T_GES, S3), (T_BAS, S4), (T_ELO, S5), (T_REG, S6), (T_Q, S7), (99, S8)]

def sfx(P):
    for k in range(8): P(aud.plink(), 0.15 + 0.22 * k, 0.25)
    P(aud.pop(), T_IL, 0.5); P(aud.pop(), T_UN, 0.5); P(aud.pop(), K("premiers"), 0.4)
    P(aud.thud(), T_SIL, 0.4); P(aud.pop(), K("tombent"), 0.4)
    P(aud.pop(), T_GES, 0.5); P(aud.rainnoise(1.4), K("remets"), 0.3); P(aud.ding(), T_BAS, 0.4)
    P(aud.whoosh(), T_ELO + 0.3, 0.4); P(aud.pop(), K("chaleur"), 0.4); P(aud.ding(), K("vertes"), 0.5); P(aud.pop(), K("parquet"), 0.4)
    P(aud.pop(), T_Q, 0.5); P(aud.pop(), T_ECR, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_sapin')
