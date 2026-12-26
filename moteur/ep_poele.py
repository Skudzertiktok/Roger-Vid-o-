"""Épisode court (30 s, 12 h) : « Tu mets l'huile dans ta poêle froide ? Arrête ! » — poêle inox qui accroche : on chauffe la poêle
vide 2 à 3 min à feu moyen, test de la goutte d'eau (elle s'évapore tout de suite = trop tôt ; elle roule en bille = prêt, effet
Leidenfrost), puis l'huile, puis la viande, et on n'y touche plus : quand la croûte est faite, ça se décolle tout seul.
Sources : Larousse Cuisine (« la bonne technique pour que rien n'attache » : 2 à 3 min feu moyen, goutte qui perle), Zwilling
(« préchauffer une poêle en inox »), Meilleur du Chef (« cuisson poêle inox » : la viande se décolle d'elle-même une fois saisie),
Le Tribunal du Net (test de la goutte, effet Leidenfrost vers 160 °C)."""
from epcore import *
from set_cuisine import kitchen, env_kitchen, TOP, OVEN_X
from set_ext import _seg
from w_poele import WORDS, VEND, M
from kit import make_K, make_talk, face, card

OFF, TAIL = 0.3, 1.2
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("oui", "ou", "non !"), "OUI OU NON !"), (("oui", "ou", "non", "!"), "OUI OU NON !"), (("deux", "ou", "trois", "minutes,"), "2-3 MINUTES,"), (("feu", "moyen."), "FEU MOYEN.")]
HL = {"L'HUILE", "FROIDE ?", "ARRÊTE !", "ACCROCHE", "GESTE", "VIDE", "2-3 MINUTES,", "FEU MOYEN.", "GOUTTE", "D'EAU.", "S'ÉVAPORE", "TÔT.",
      "ROULE", "BILLE ?", "PRÊT !", "SEULEMENT,", "VIANDE.", "RIEN.", "CROÛTE", "SEUL.", "OUI OU NON !"}
SUBS = build_subs(WORDS, MERGE)

T_AR = K("Arrête"); T_CE = K("C'est"); T_REG = K("Regarde"); T_FAIS = K("Tu", 2); T_ET = K("Et"); T_SI1 = K("Si"); T_SI2 = K("Si", 2)
T_LA = K("Là"); T_ET2 = K("Et", 2); T_QD = K("Quand"); T_Q = K("Tu", 3); T_ECR = K("Écris")
HOOK = ("L'HUILE DANS LA", "POÊLE FROIDE ?", T_CE)
CTA = ("LE COUP DE", "LA GOUTTE ?", T_Q)

BLUE = (40, 120, 230); HOT = (232, 64, 52); GRN = (40, 160, 80); DARK = (30, 30, 40)
ROG = (0.55, 0, 0.55); CAMP = (0.4, 1.5, 3.6)
CAM_ROG = ((CAMP, (0.45, 1.25, 0.4), 48), ((0.5, 1.5, 3.2), (0.5, 1.28, 0.4), 46))
PX, PZ = OVEN_X - 0.14, -0.58          # centre de la poêle, sur le foyer avant gauche
FY = TOP + 0.012                       # dessus de la plaque
PY = FY + 0.012                        # fond intérieur de la poêle
CAM_P = ((PX - 0.14, TOP + 0.85, PZ + 0.85), (PX, PY, PZ - 0.01), 40)
CAM_P2 = ((PX - 0.1, TOP + 0.72, PZ + 0.66), (PX, PY, PZ - 0.01), 38)
CAM_W = ((PX - 0.35, TOP + 0.9, PZ + 1.2), (PX, TOP + 0.05, PZ - 0.05), 44)
_C = {}

BIAS = {'st': 0.06, 'oil': 0.012, 'dr': 0.08, 'fl': 0.05, 'bits': 0.02, 'spa': 0.07}

def _m(k, f):
    if k not in _C:
        m = f()
        for p, b in BIAS.items():
            if k.startswith(p): m.bias = b
        _C[k] = m
    return _C[k]

def sub_y(tv):
    return 1080 if (T_AR <= tv < T_CE) or (T_REG <= tv < T_FAIS) or tv >= T_Q else 1320

def env():
    return env_kitchen(dark=0.05)

def pan():
    def f():
        st = hexc('C9CED3'); st2 = hexc('9EA5AB')
        rim = [box(0.012, 0.05, 0.05, st, cull=False).xf(ch(Ry(a), T(0.135, 0, 0))) for a in np.linspace(0, 2 * PI, 22, endpoint=False)]
        g = np.arange(-0.12, 0.121, 0.03)
        fl = [box(0.031, 0.002, 0.031, hexc('9DA4AA')).xf(T(x, 0.01, z)) for x in g for z in g if x * x + z * z < 0.128 ** 2]
        return merge([cylinder(0.14, 0.01, 22, st2)] + fl + rim +
                     [_seg((0.14, 0.035, 0.03), (0.42, 0.07, 0.12), 0.014, hexc('B9C0C6'))])
    return [(_m('pan', f), T(PX, FY, PZ))]

def burner(u):
    if u <= 0.02: return []
    col = lerp(hexc('3A3A40'), hexc('FF4A2A'), u)
    m = merge([box(0.03, 0.004, 0.018, col, emit=0.85 * u, cast=False).xf(ch(Ry(a), T(0.152, 0, 0))) for a in np.linspace(0, 2 * PI, 26, endpoint=False)])
    return [(m, T(PX, FY, PZ))]

def oil_film(r):
    if r <= 0.005: return []
    k = 'oil%.2f' % round(r, 2)
    g = np.arange(-0.12, 0.121, 0.03)
    m = _m(k, lambda: merge([box(0.031, 0.002, 0.031, hexc('F2C94A'), emit=0.45, cast=False).xf(T(x, 0, z)) for x in g for z in g if x * x + z * z < max(r, 0.02) ** 2]))
    return [(m, T(PX, PY + 0.001, PZ))]

def bottle(M):
    return [(_m('bo', lambda: merge([cylinder(0.04, 0.2, 12, hexc('D9B23A'), emit=0.15), cylinder(0.02, 0.06, 10, hexc('D9B23A')).xf(T(0, 0.2, 0)),
                                      cylinder(0.022, 0.02, 10, hexc('2E7D32')).xf(T(0, 0.26, 0)), box(0.06, 0.08, 0.002, hexc('FFFFFF')).xf(T(0, 0.06, 0.041))])), M)]

def steak(M, cook=0.0):
    k = 'st%.1f' % round(cook, 1)
    top = lerp(hexc('C2505E'), hexc('B07060'), cook); bot = lerp(hexc('C2505E'), hexc('6B3A1E'), cook)
    m = _m(k, lambda: merge([box(0.13, 0.012, 0.09, bot).xf(T(0, 0.004, 0)), box(0.13, 0.016, 0.09, top).xf(T(0, 0.016, 0)),
                             box(0.12, 0.004, 0.012, hexc('F2E1D0')).xf(T(0, 0.03, 0.03))]))
    return [(m, M)]

def bits(n=10):
    rng = np.random.default_rng(3)
    m = _m('bits', lambda: merge([box(0.016, 0.004, 0.012, hexc('5A2E1A')).xf(ch(T(rng.uniform(-0.06, 0.06), 0, rng.uniform(-0.05, 0.05)), Ry(rng.uniform(0, 3))))
                                  for _ in range(n)]))
    return [(m, T(PX, PY + 0.001, PZ))]

def spatula(M):
    return [(_m('spa', lambda: merge([box(0.08, 0.004, 0.07, hexc('D0D4D8')).xf(T(0.04, 0, 0)), _seg((0.0, 0.0, 0.0), (-0.24, 0.06, 0.0), 0.01, hexc('2B2B2B'))])), M)]

def drop_mesh():
    return _m('dr', lambda: sphere(0.015, 8, 6, hexc('7FC8FF'), emit=0.6, cast=False))

def steam(tv, t0, t1, src, amt=1.0, seed=7, rate=8):
    return smoke(tv, t0, t1, src, rate, 0.9, (0, 0.22, 0), 0.03, 0.004 * amt, 0.014 * amt, (0.96, 0.96, 0.98), (0.88, 0.88, 0.9), seed, emit=0.55)

def shimmer(tv, t0, t1, amt=1.0):
    return []
    return smoke(tv, t0, t1, (PX, PY + 0.01, PZ), 5, 1.2, (0, 0.14, 0), 0.07, 0.004 * amt, 0.014 * amt, (1.0, 0.72, 0.5), (1.0, 0.85, 0.7), 21, emit=0.5)

def rpose(tv, **kw):
    d = dict(pos=ROG, yaw=face(ROG, CAMP, -0.1), armL=(0.2, 0.1), armR=(0.2, 0.1), brow=0.2, mouth=talk(tv), t=tv); d.update(kw); return d

def base(extra=()):
    return list(kitchen()) + list(extra)

# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : l'huile coule dans la poêle froide, le steak tombe dedans."""
    u = ease(at(tv, 0.0, 0.5)); r = 0.09 * at(tv, 0.3, 1.6)
    sd = ease(at(tv, 1.4, 1.8))
    items = base(pan() + oil_film(r) + bottle(ch(T(PX + 0.02, PY + 0.24 - 0.04 * u, PZ - 0.02), Rz(2.2 * u))) +
                 drops(tv, 0.3, 1.4, [(PX + 0.0, PY + 0.16, PZ - 0.02)], 0.05, 4, g=5, floor=PY,
                       mesh=_m('od', lambda: sphere(0.008, 6, 4, hexc('F2C94A'), emit=0.4, cast=False))) +
                 (steak(ch(T(PX, PY + 0.25 * (1 - sd), PZ), Ry(0.3))) if tv > 1.3 else []))
    cam = cam_lerp(((PX - 0.15, TOP + 0.75, PZ + 0.75), (PX, PY + 0.03, PZ), 44), CAM_P, ease(at(tv, 0, T_AR + 0.3)))
    def post(img, cam):
        if tv > 0.6:
            x, y = proj(cam, (PX, PY, PZ)); ov.ring(img, x, y, 250, 150, at(tv, 0.6, 1.1), HOT)
            ov.paste(img, ov.pill("POÊLE FROIDE", 56, BLUE), W / 2, 1480, scale=ov.pop(tv - 0.6))
    return items, cam, env(), post

def S2(tv):
    """Roger : « Arrête ! »"""
    items = base(pan() + steak(ch(T(PX, PY, PZ), Ry(0.3)))) + rog(**rpose(tv, armR=(0.5, 1.45), elbowR=0.3, brow=0.7))[0]
    cam = cam_lerp(*CAM_ROG, at(tv, T_AR, T_CE + 0.3))
    def post(img, cam):
        ov.paste(img, ov.pill("STOP !", 70, HOT), W / 2, 1480, scale=ov.pop(tv - T_AR - 0.1))
    return items, cam, env(), post

def S3(tv):
    """C'est pour ça que tout accroche : la spatule racle, le steak se déchire, des morceaux restent collés."""
    a = (tv - T_CE) * 9; push = 0.03 * math.sin(a)
    lift = 0.02 * ease(at(tv, T_CE + 0.5, T_REG))
    items = base(pan() + bits(12) + steak(ch(T(PX + 0.02, PY + lift, PZ), Ry(0.3), Rz(-0.25 * lift / 0.02)), 0.3) +
                 spatula(ch(T(PX - 0.06 + push, PY + 0.004, PZ + 0.01), Rz(-0.05))) + steam(tv, T_CE - 0.5, T_REG, (PX, PY + 0.02, PZ), 0.6))
    cam = cam_lerp(CAM_P, CAM_P2, at(tv, T_CE, T_REG))
    def post(img, cam):
        ov.paste(img, ov.pill("TOUT ACCROCHE", 62, HOT), W / 2, 300, scale=ov.pop(tv - T_CE))
        if tv >= K("accroche") + 0.1: ov.paste(img, ov.cross_icon(80), 820, 560, scale=ov.pop(tv - K("accroche") - 0.1))
    return items, cam, env(), post

def S4(tv):
    """Roger : « Regarde ce geste. »"""
    items = base(pan()) + rog(**rpose(tv, armR=(0.9, 1.1), elbowR=0.6, brow=0.5, yaw=face(ROG, CAMP, -0.35)))[0]
    cam = cam_lerp(CAM_ROG[1], ((0.52, 1.48, 2.9), (0.5, 1.3, 0.4), 44), at(tv, T_REG, T_FAIS))
    def post(img, cam):
        ov.paste(img, ov.pill("LE GESTE QUI CHANGE TOUT", 50, ov.ORANGE), W / 2, 1480, scale=ov.pop(tv - T_REG - 0.1))
    return items, cam, env(), post

def S5(tv):
    """La poêle vide chauffe : le foyer rougit, l'air tremble."""
    g = at(tv, T_FAIS, T_FAIS + 1.5)
    items = base(pan() + burner(g) + shimmer(tv, T_FAIS + 0.5, T_ET + 1, g))
    cam = cam_lerp(CAM_W, CAM_P, at(tv, T_FAIS, T_ET))
    def post(img, cam):
        ov.paste(img, ov.pill("POÊLE VIDE", 62, DARK), W / 2, 300, scale=ov.pop(tv - T_FAIS))
        k = K("deux") - 0.2
        if tv >= k: ov.paste(img, ov.pill("2-3 MIN · FEU MOYEN", 56, ov.ORANGE), W / 2, 1480, scale=ov.pop(tv - k))
    return items, cam, env(), post

def S6(tv):
    """Une goutte d'eau tombe des doigts."""
    items = base(pan() + burner(1.0) + shimmer(tv, T_FAIS + 0.5, T_SI1 + 1) +
                 drops(tv, K("lâches"), K("lâches") + 0.05, [(PX + 0.02, PY + 0.2, PZ)], 0.2, 5, g=1.2, floor=PY + 0.008, mesh=drop_mesh()))
    cam = cam_lerp(CAM_P, CAM_P2, at(tv, T_ET, T_SI1))
    def post(img, cam):
        a = tv - K("lâches")
        if 0 <= a < 0.58:
            x, y = proj(cam, (PX + 0.02, PY + 0.2 - 0.6 * a * a, PZ)); ov.ring(img, x, y, 50, 50, 1.0, BLUE, 8)
        k = K("goutte") - 0.2
        if tv >= k: ov.paste(img, ov.pill("UNE GOUTTE D'EAU", 58, BLUE), W / 2, 300, scale=ov.pop(tv - k))
    return items, cam, env(), post

def S7(tv):
    """Trop tôt : la goutte s'écrase et s'évapore aussitôt (ça siffle, ça fume)."""
    t0 = T_SI1 + 0.2
    sh = 1 - at(tv, t0, t0 + 0.6)
    flat = [(_m('fl', lambda: cylinder(0.022, 0.003, 10, hexc('7FC8FF'), emit=0.5, cast=False)), ch(T(PX + 0.02, PY + 0.001, PZ), S(0.4 + sh)))] if sh > 0.05 else []
    items = base(pan() + burner(0.7) + flat + steam(tv, t0, t0 + 0.7, (PX + 0.02, PY + 0.01, PZ), 1.0, rate=14))
    cam = cam_lerp(CAM_P2, ((PX - 0.06, TOP + 0.62, PZ + 0.58), (PX + 0.01, PY, PZ), 36), at(tv, T_SI1, T_SI2))
    def post(img, cam):
        ov.paste(img, ov.pill("ELLE S'ÉVAPORE", 58, DARK), W / 2, 300, scale=ov.pop(tv - T_SI1))
        k = K("trop") - 0.2
        if tv >= k:
            ov.paste(img, ov.pill("TROP TÔT", 66, HOT), W / 2, 1480, scale=ov.pop(tv - k))
            ov.paste(img, ov.cross_icon(80), 820, 560, scale=ov.pop(tv - k))
    return items, cam, env(), post

def bead_pos(tv, t0):
    a = (tv - t0) * 3.2
    return (PX + 0.06 * math.sin(a) + 0.02 * math.sin(a * 2.3), PY + 0.011 + 0.004 * abs(math.sin(a * 6)), PZ + 0.05 * math.cos(a * 1.3))

def S8(tv):
    """Preuve : la goutte roule comme une bille. C'est prêt."""
    p = bead_pos(tv, T_SI2)
    items = base(pan() + burner(1.0) + [(drop_mesh(), ch(T(*p), S(1.25)))] +
                 [(_m('dr2', lambda: sphere(0.011, 6, 4, hexc('7FC8FF'), emit=0.6, cast=False)), T(*bead_pos(tv + 0.7, T_SI2 + 2)))])
    cam = cam_lerp(((PX - 0.06, TOP + 0.62, PZ + 0.58), (PX, PY, PZ), 36), CAM_P2, at(tv, T_SI2, T_LA))
    def post(img, cam):
        ov.paste(img, ov.pill("ELLE ROULE = PRÊT", 58, GRN), W / 2, 300, scale=ov.pop(tv - T_SI2 - 0.2))
        x, y = proj(cam, p); ov.ring(img, x, y, 70, 60, at(tv, T_SI2 + 0.1, T_SI2 + 0.5), GRN, 8)
        k = K("prêt") - 0.1
        if tv >= k: ov.paste(img, ov.check_icon(80), 820, 560, scale=ov.pop(tv - k))
    return items, cam, env(), post

def S9(tv):
    """L'huile, puis la viande : ça saisit."""
    r = 0.1 * ease(at(tv, T_LA + 0.3, T_LA + 1.0))
    kv = K("viande") - 0.3; sd = ease(at(tv, kv, kv + 0.35))
    items = base(pan() + burner(1.0) + oil_film(r) +
                 (bottle(ch(T(PX + 0.02, PY + 0.2, PZ - 0.02), Rz(2.0), S(0.75))) if tv < kv - 0.2 else []) +
                 (steak(ch(T(PX, PY + 0.003 + 0.22 * (1 - sd), PZ), Ry(0.3)), 0.1) + steam(tv, kv + 0.35, T_ET2 + 2, (PX, PY + 0.02, PZ), 0.9, rate=10) if tv >= kv else []))
    cam = cam_lerp(CAM_P2, CAM_P, at(tv, T_LA, T_ET2))
    def post(img, cam):
        ov.paste(img, ov.pill("PUIS L'HUILE", 58, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_LA - 0.1))
        if tv >= kv: ov.paste(img, ov.pill("PUIS LA VIANDE", 58, HOT), W / 2, 1480, scale=ov.pop(tv - kv))
    return items, cam, env(), post

def S10(tv):
    """Tu touches à rien : la spatule reste loin (barrée), ça grésille."""
    items = base(pan() + burner(1.0) + oil_film(0.1) + steak(ch(T(PX, PY + 0.003, PZ), Ry(0.3)), 0.3 + 0.3 * at(tv, T_ET2, T_QD)) +
                 steam(tv, T_ET2 - 1.5, T_QD + 2, (PX, PY + 0.02, PZ), 0.9, rate=10) +
                 spatula(ch(T(PX - 0.2, PY + 0.12 + 0.01 * math.sin(tv * 5), PZ + 0.1), Rz(0.3))))
    cam = cam_lerp(CAM_P, ((PX - 0.2, TOP + 0.5, PZ + 0.55), (PX - 0.05, PY + 0.03, PZ), 40), at(tv, T_ET2, T_QD))
    def post(img, cam):
        ov.paste(img, ov.pill("TU TOUCHES À RIEN", 58, DARK), W / 2, 300, scale=ov.pop(tv - T_ET2))
        x, y = proj(cam, (PX - 0.2, PY + 0.12, PZ + 0.1)); ov.paste(img, ov.cross_icon(70), x, y, scale=ov.pop(tv - T_ET2 - 0.3))
    return items, cam, env(), post

def S11(tv):
    """Preuve : la croûte est faite, la spatule glisse dessous et le steak se décolle tout seul (dessous bien doré)."""
    s = ease(at(tv, T_QD + 0.4, T_QD + 1.2)); fl = ease(at(tv, T_QD + 1.3, T_QD + 2.2))
    Ms = ch(T(PX + 0.0, PY + 0.003 + 0.09 * fl, PZ), Ry(0.3), Rx(PI * fl), T(0, -0.014 * fl, 0))
    items = base(pan() + burner(1.0) + oil_film(0.1) + steak(Ms, 1.0) + steam(tv, T_QD - 1, T_Q + 1, (PX, PY + 0.02, PZ), 0.7, rate=8) +
                 spatula(ch(T(PX - 0.15 + 0.1 * s, PY + 0.004 + 0.06 * fl, PZ), Rz(-0.05 - 0.4 * fl))))
    cam = cam_lerp(CAM_P2, ((PX - 0.1, TOP + 0.62, PZ + 0.58), (PX, PY + 0.03, PZ), 38), at(tv, T_QD, T_Q))
    def post(img, cam):
        ov.paste(img, ov.pill("LA CROÛTE EST FAITE", 56, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_QD))
        k = K("décolle") - 0.2
        if tv >= k:
            ov.paste(img, ov.pill("ÇA SE DÉCOLLE TOUT SEUL", 50, GRN), W / 2, 1480, scale=ov.pop(tv - k))
            ov.paste(img, ov.check_icon(80), 820, 560, scale=ov.pop(tv - k - 0.2))
    return items, cam, env(), post

def S12(tv):
    """Question finale."""
    up = 0.3 + 1.9 * at(tv, T_ECR - 0.3, T_ECR + 0.1)
    items = base(pan() + steak(ch(T(PX, PY + 0.003, PZ), Ry(0.3)), 1.0)) + \
        rog(**rpose(tv, armR=(up, 0.1), armL=(0.3, 0.9), elbowL=1.5, brow=0.35, mouth=max(talk(tv), 0.25) if tv < VEND else 0.5, blush=1.0 if tv > VEND else 0.0))[0]
    cam = cam_lerp(*CAM_ROG, at(tv, T_Q, VEND + TAIL))
    def post(img, cam):
        if tv >= T_ECR - 0.2:
            card(img, [("OUI", "", GRN), ("NON", "", HOT)], at(tv, T_ECR - 0.2, T_ECR + 0.6), 540, 1620, 600, None, hl=None, fs=60)
    return items, cam, env(), post

SHOTS = [(T_AR, S1), (T_CE, S2), (T_REG, S3), (T_FAIS, S4), (T_ET, S5), (T_SI1, S6), (T_SI2, S7), (T_LA, S8), (T_ET2, S9), (T_QD, S10), (T_Q, S11), (99, S12)]

def sfx(P):
    P(aud.plink(), 0.4, 0.4); P(aud.thud(), 1.75, 0.4)
    P(aud.pop(), T_AR, 0.6); P(aud.creak(), T_CE + 0.2, 0.25); P(aud.thud(), K("accroche"), 0.4)
    P(aud.pop(), T_REG, 0.5); P(aud.riser(1.2), T_FAIS + 0.2, 0.25)
    P(aud.plink(), K("goutte"), 0.5); P(aud.hiss(0.6), T_SI1 + 0.2, 0.35)
    for k in range(6): P(aud.tick(), T_SI2 + 0.25 * k, 0.35)
    P(aud.ding(), K("prêt"), 0.5); P(aud.hiss(2.5), K("viande"), 0.25); P(aud.hiss(2.0), T_ET2, 0.18)
    P(aud.pop(), T_QD, 0.4); P(aud.ding(), K("décolle"), 0.5); P(aud.pop(), T_Q, 0.5); P(aud.pop(), T_ECR, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_poele')
