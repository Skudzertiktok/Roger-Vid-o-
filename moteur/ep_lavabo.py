"""Épisode court (30 s, 22 h) : « Ton lavabo se vide tout doucement ? Pose ce déboucheur ! » — le bouchon est juste sous la bonde :
des cheveux collés au savon. Un collier de serrage en plastique, des petites entailles en biais au cutter tout du long (des petits
crochets), on le glisse dans la bonde, on tourne, on tire doucement : la boule de cheveux remonte. Un coup d'eau chaude, ça file.
Sources : HG (« un lavabo bouché ? » : cheveux, savon et sébum, cause principale dans la salle de bain), mesdepanneurs.fr (« comment
déboucher un lavabo » : crochet ou cintre déplié pour les amas visibles près de la bonde), Espace Aubade (« déboucher une vasque »)."""
from epcore import *
from set_douche import bath_room, env_bath, VAN_X, VAN_TOP, VAN_Z, ZB
from set_ext import _seg
from w_lavabo import WORDS, VEND, M
from kit import make_K, make_talk, face, card

OFF, TAIL = 0.3, 1.2
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("oui", "ou", "non !"), "OUI OU NON !"), (("oui", "ou", "non", "!"), "OUI OU NON !"), (("collier", "de", "serrage"), "COLLIER DE SERRAGE"), (("d'eau", "chaude,"), "D'EAU CHAUDE,")]
HL = {"LAVABO", "DOUCEMENT ?", "DÉBOUCHEUR !", "BOUCHON", "BONDE", "CHEVEUX,", "SAVON", "COLLIER DE SERRAGE", "PLASTIQUE", "CUTTER,", "ENTAILLES",
      "BIAIS,", "CROCHETS", "GLISSES", "TOURNES,", "TIRES", "ÇA !", "BOULE", "CHEVEUX", "REMONTE", "D'EAU CHAUDE,", "FILE", "OUI OU NON !"}
SUBS = build_subs(WORDS, MERGE)

T_POSE = K("Pose"); T_LE = K("Le"); T_DES = K("Des"); T_PR = K("Prends"); T_AU = K("Au"); T_CA = K("Ça"); T_TU = K("Tu")
T_ATT = K("Attends"); T_UN = K("Un"); T_Q = K("Toi"); T_ECR = K("Écris")
HOOK = ("TON LAVABO", "SE VIDE MAL ?", T_LE)
CTA = ("TON LAVABO,", "IL SE VIDE BIEN ?", T_Q)

BLUE = (40, 120, 230); HOT = (232, 64, 52); GRN = (40, 160, 80); DARK = (30, 30, 40); BRN = (120, 80, 50)
ROG = (-0.32, 0, 0.05); CAMP = (-0.6, 1.5, 3.4)
CAM_ROG = ((CAMP, (-0.55, 1.15, -0.4), 52), ((-0.55, 1.45, 3.0), (-0.55, 1.2, -0.4), 50))
BX, BZ = VAN_X - 0.1, VAN_Z            # centre de la vasque
BY = VAN_TOP + 0.01                    # fond de la vasque
BR, BH = 0.16, 0.12
SPOUT = (BX, VAN_TOP + 0.165, VAN_Z - 0.09)
CAM_B = ((BX + 0.08, BY + 0.85, BZ + 0.85), (BX, BY + 0.02, BZ - 0.02), 40)
CAM_B2 = ((BX + 0.06, BY + 0.7, BZ + 0.68), (BX, BY + 0.03, BZ - 0.02), 38)
CAM_W = ((BX + 0.4, BY + 0.75, BZ + 1.5), (BX, BY + 0.05, BZ), 44)
# vue en coupe (décor à part, x = 6)
CX, CY = 6.0, 1.0
CAM_C = ((CX, CY - 0.05, 1.25), (CX, CY - 0.12, 0.0), 34)
CAM_C2 = ((CX, CY - 0.06, 0.85), (CX, CY - 0.1, 0.0), 32)
_C = {}
BIAS = {'wat': 0.01, 'bon': 0.02, 'clump': 0.06, 'strip': 0.07, 'teeth': 0.07, 'cut': 0.08}

def _m(k, f):
    if k not in _C:
        m = f()
        for p, b in BIAS.items():
            if k.startswith(p): m.bias = b
        _C[k] = m
    return _C[k]

def sub_y(tv):
    return 1080 if tv >= T_Q else 1320

def env():
    return env_bath()

ENV_CUT = dict(bg=(0.85, 0.9, 0.93), sun=(0.2, 0.6, 0.8), sun_col=(0.45, 0.45, 0.45), sky_amb=(0.6, 0.6, 0.62), gnd_amb=(0.5, 0.5, 0.5),
               points=[], shadow=0.0, shadow_col=(0.2, 0.2, 0.2), shadow_box=(5, 7, -1, 1))

# ---------------------------------------------------------------- vasque (vue normale)
def bowl():
    def f():
        wh = hexc('DCE2E5')
        rim = [box(0.022, BH, 0.048, wh, cull=False).xf(ch(Ry(a), T(BR, 0, 0))) for a in np.linspace(0, 2 * PI, 26, endpoint=False)]
        g = np.arange(-0.14, 0.141, 0.035)
        fl = [box(0.036, 0.004, 0.036, hexc('D9DFE2')).xf(T(x, 0, z)) for x in g for z in g if x * x + z * z < 0.15 ** 2]
        spout = [_seg((BX - BX, SPOUT[1] - BY + 0.015, -0.2 + 0.0), (0, SPOUT[1] - BY, SPOUT[2] - BZ), 0.014, hexc('D5DADF'))]
        return merge(rim + fl + spout)
    return [(_m('bowl', f), T(BX, BY, BZ)), (_m('bon', lambda: merge([cylinder(0.03, 0.006, 12, hexc('A9B0B6')), cylinder(0.018, 0.007, 10, hexc('3A3F44'))])), T(BX, BY + 0.003, BZ))]

def water(level, col='8FA9B5'):
    if level <= 0.004: return []
    k = 'wat%s' % col
    g = np.arange(-0.14, 0.141, 0.035)
    m = _m(k, lambda: merge([box(0.036, 0.003, 0.036, hexc(col), emit=0.35, cast=False).xf(T(x, 0, z)) for x in g for z in g if x * x + z * z < 0.15 ** 2]))
    return [(m, T(BX, BY + level, BZ))]

def swirl(tv, level, amt=1.0, fast=1.0):
    out = []
    m = _m('cut_sw', lambda: box(0.03, 0.002, 0.008, hexc('E9F2F6'), emit=0.6, cast=False))
    for k in range(8):
        a = tv * 2.5 * fast + k * PI / 4; r = 0.03 + 0.012 * (k % 3)
        out.append((m, ch(T(BX + r * math.cos(a), BY + level + 0.004, BZ + r * math.sin(a)), Ry(-a))))
    return out if amt > 0.1 else []

def bottle(M):
    return [(_m('cut_bo', lambda: merge([box(0.09, 0.22, 0.06, hexc('D93A2E')), cylinder(0.022, 0.05, 10, hexc('F2F2F2')).xf(T(0, 0.22, 0)),
                                          box(0.07, 0.07, 0.002, hexc('FFD21F')).xf(T(0, 0.08, 0.031))])), M)]

def strip(M, teeth=1.0, L=0.32):
    """Collier de serrage posé à plat le long de +x (bout en x = 0), dents qui apparaissent au fil de `teeth`."""
    out = [(_m('strip', lambda: merge([box(L, 0.004, 0.012, hexc('202226')).xf(T(L / 2, 0, 0)), box(0.025, 0.012, 0.02, hexc('202226')).xf(T(L + 0.01, 0, 0))])), M)]
    n = int(14 * teeth)
    if n > 0:
        k = 'teeth%d' % n
        out.append((_m(k, lambda: merge([box(0.014, 0.004, 0.004, hexc('3A3E44')).xf(ch(T(0.02 + 0.021 * i, 0.0, 0.007 * (1 if i % 2 else -1)), Ry(0.6 if i % 2 else -0.6)))
                                         for i in range(n)])), M))
    return out

def cutter(M):
    return [(_m('cut_c', lambda: merge([box(0.1, 0.018, 0.022, hexc('F2C21F')).xf(T(-0.05, 0, 0)), box(0.03, 0.004, 0.012, hexc('D8DCE0')).xf(T(0.012, 0.004, 0))])), M)]

def clump(M, s=1.0):
    def f():
        rng = np.random.default_rng(8)
        hair = [box(0.002, 0.06, 0.002, hexc('3A2618')).xf(ch(T(rng.uniform(-0.015, 0.015), -0.03, rng.uniform(-0.01, 0.01)), Rz(rng.uniform(-0.6, 0.6)), Rx(rng.uniform(-0.6, 0.6))))
                for _ in range(30)]
        return merge([jitter(sphere(0.028, 8, 6, hexc('4A3424')), 0.25, 3).xf(S(1, 1.4, 1)), jitter(sphere(0.016, 6, 4, hexc('B9B2A0')), 0.2, 4).xf(T(0.012, 0.01, 0.01))] + hair)
    return [(_m('clump', f), ch(M, S(s)))]

def tap_stream(tv, t0, t1):
    return drops(tv, t0, t1, [SPOUT], 0.025, 6, g=7, floor=BY + 0.01,
                 mesh=_m('cut_wd', lambda: sphere(0.009, 6, 4, hexc('8FC4EE'), emit=0.4, cast=False)))

def rpose(tv, **kw):
    d = dict(pos=ROG, yaw=face(ROG, CAMP, -0.2), armL=(0.2, 0.1), armR=(0.2, 0.1), brow=0.2, mouth=talk(tv), t=tv); d.update(kw); return d

def base(extra=()):
    return list(bath_room()) + bowl() + list(extra)

# ---------------------------------------------------------------- vue en coupe
def cut_scene(level=0.1, clog=1.0, extra=()):
    def f():
        wh = hexc('F4F6F7'); d = 0.08
        parts = [box(2.0, 1.4, 0.02, hexc('F1E2C6'), cast=False).xf(T(CX, CY - 0.8, -0.12)),
                 box(0.185, 0.025, d, wh).xf(T(CX - 0.1075, CY - 0.025, 0)), box(0.185, 0.025, d, wh).xf(T(CX + 0.1075, CY - 0.025, 0)),
                 box(0.025, 0.16, d, wh).xf(T(CX - 0.2, CY - 0.025, 0)), box(0.025, 0.16, d, wh).xf(T(CX + 0.2, CY - 0.025, 0)),
                 box(0.012, 0.32, d, hexc('5E666E')).xf(T(CX - 0.026, CY - 0.345, 0)), box(0.012, 0.32, d, hexc('5E666E')).xf(T(CX + 0.026, CY - 0.345, 0)),
                 box(0.04, 0.32, 0.01, hexc('3E454C'), cast=False).xf(T(CX, CY - 0.345, -0.03)),
                 box(0.03, 0.008, d + 0.004, hexc('A9B0B6')).xf(T(CX - 0.035, CY - 0.004, 0)), box(0.03, 0.008, d + 0.004, hexc('A9B0B6')).xf(T(CX + 0.035, CY - 0.004, 0))]
        return merge(parts)
    out = [(_m('cut_sc', f), np.eye(4))]
    if level > 0.004:
        out.append((box(0.37, level, 0.07, hexc('5E9FCC'), emit=0.3, cast=False), T(CX, CY, 0.0)))
    out.append((_m('cut_pw', lambda: box(0.04, 0.3, 0.06, hexc('5E9FCC'), emit=0.3, cast=False)), T(CX, CY - 0.33, 0.0)))
    if clog > 0.02: out += clump(ch(T(CX, CY - 0.05, 0.045)), 1.3 * clog)
    return out + list(extra)

def cut_post(img, tv, t0):
    ov.paste(img, ov.pill("VUE EN COUPE", 40, DARK), 230, 520, scale=ov.pop(tv - t0))

# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : la vasque pleine d'eau grise ne se vide presque pas."""
    lv = 0.09 - 0.008 * at(tv, 0, T_LE)
    items = base(water(lv) + swirl(tv, lv, fast=0.3) + tap_stream(tv, -0.5, 0.6))
    cam = cam_lerp(((BX + 0.15, BY + 1.05, BZ + 1.2), (BX, BY + 0.04, BZ), 42), CAM_B, ease(at(tv, 0, T_POSE)))
    def post(img, cam):
        if tv > 0.7:
            x, y = proj(cam, (BX, BY + lv, BZ)); ov.ring(img, x, y, 260, 150, at(tv, 0.7, 1.2), HOT)
    return items, cam, env(), post

def S2(tv):
    """« Pose ce déboucheur ! » : la bouteille arrive au-dessus de la vasque, barrée."""
    u = ease(at(tv, T_POSE - 0.2, T_POSE + 0.4))
    items = base(water(0.082) + bottle(ch(T(BX + 0.32 - 0.12 * u, BY + 0.16, BZ + 0.12), Rz(0.9 * u), S(0.8))))
    cam = cam_lerp(CAM_B, CAM_B2, at(tv, T_POSE, T_LE))
    def post(img, cam):
        k = K("déboucheur") - 0.1
        if tv >= k:
            x, y = proj(cam, (BX + 0.2, BY + 0.3, BZ + 0.12)); ov.paste(img, ov.cross_icon(90), x, y, scale=ov.pop(tv - k))
            ov.paste(img, ov.pill("POSE ÇA !", 66, HOT), W / 2, 1480, scale=ov.pop(tv - k))
    return items, cam, env(), post

def S3(tv):
    """Vue en coupe : le bouchon est juste sous la bonde."""
    items = cut_scene()
    cam = cam_lerp(CAM_C, CAM_C2, at(tv, T_LE, T_DES + 1))
    def post(img, cam):
        cut_post(img, tv, T_LE)
        k = K("bonde") - 0.3
        if tv >= k:
            x, y = proj(cam, (CX, CY - 0.06, 0.03)); ov.ring(img, x, y, 110, 140, at(tv, k, k + 0.5), HOT)
            ov.paste(img, ov.pill("JUSTE SOUS LA BONDE", 54, HOT), W / 2, 1480, scale=ov.pop(tv - k))
    return items, cam, ENV_CUT, post

def S4(tv):
    """Zoom : des cheveux collés au savon."""
    items = cut_scene()
    cam = cam_lerp(CAM_C2, ((CX, CY - 0.06, 0.55), (CX, CY - 0.08, 0.0), 30), at(tv, T_DES, T_PR))
    def post(img, cam):
        cut_post(img, tv, T_DES - 2)
        ov.paste(img, ov.pill("CHEVEUX + SAVON", 60, BRN), W / 2, 300, scale=ov.pop(tv - T_DES))
    return items, cam, ENV_CUT, post

S_POS = (BX + 0.08, VAN_TOP + 0.002, BZ + 0.2)
def S5(tv):
    """Le collier de serrage arrive sur le plan de la vasque."""
    u = ease(at(tv, T_PR - 0.1, T_PR + 0.4))
    items = base(water(0.08) + strip(ch(T(S_POS[0], S_POS[1] + 0.2 * (1 - u), S_POS[2]), Ry(0.15)), teeth=0.0))
    cam = cam_lerp(((S_POS[0] + 0.16, S_POS[1] + 0.5, S_POS[2] + 0.5), (S_POS[0] + 0.16, S_POS[1], S_POS[2] - 0.05), 40),
                   ((S_POS[0] + 0.16, S_POS[1] + 0.4, S_POS[2] + 0.4), (S_POS[0] + 0.16, S_POS[1], S_POS[2] - 0.03), 38), at(tv, T_PR, T_AU))
    def post(img, cam):
        ov.paste(img, ov.pill("COLLIER DE SERRAGE", 58, DARK), W / 2, 300, scale=ov.pop(tv - T_PR - 0.1))
    return items, cam, env(), post

CAM_S = ((S_POS[0] + 0.16, S_POS[1] + 0.3, S_POS[2] + 0.28), (S_POS[0] + 0.16, S_POS[1], S_POS[2] - 0.02), 36)
def S6(tv):
    """Au cutter : des petites entailles en biais, tout du long."""
    u = at(tv, T_AU + 0.3, T_CA - 0.1)
    xs = 0.02 + 0.3 * u
    Ms = ch(T(*S_POS), Ry(0.15))
    items = base(strip(Ms, teeth=u) + cutter(ch(Ms, T(xs, 0.01 + 0.006 * abs(math.sin(tv * 14)), 0.012), Ry(-0.9))))
    cam = cam_lerp(((S_POS[0] + 0.16, S_POS[1] + 0.4, S_POS[2] + 0.4), (S_POS[0] + 0.16, S_POS[1], S_POS[2] - 0.03), 38), CAM_S, at(tv, T_AU, T_CA))
    def post(img, cam):
        ov.paste(img, ov.pill("ENTAILLES EN BIAIS", 58, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_AU))
    return items, cam, env(), post

def S7(tv):
    """Ça fait des petits crochets (gros plan)."""
    Ms = ch(T(*S_POS), Ry(0.15))
    items = base(strip(Ms, teeth=1.0))
    cam = cam_lerp(CAM_S, ((S_POS[0] + 0.12, S_POS[1] + 0.16, S_POS[2] + 0.14), (S_POS[0] + 0.12, S_POS[1], S_POS[2] - 0.01), 34), at(tv, T_CA, T_TU))
    def post(img, cam):
        ov.paste(img, ov.pill("= DES CROCHETS", 62, GRN), W / 2, 300, scale=ov.pop(tv - T_CA - 0.1))
    return items, cam, env(), post

def S8(tv):
    """Vue en coupe : on glisse, on tourne, on tire doucement."""
    kt = K("tournes"); kr = K("tires")
    down = ease(at(tv, T_TU, kt - 0.1)); up = ease(at(tv, kr, T_ATT + 0.2))
    rot = 6 * at(tv, kt, kr)
    y0 = CY + 0.25 - 0.36 * down + 0.3 * up
    Ms = ch(T(CX, y0, 0.05), Ry(rot), Rz(-PI / 2), S(1, 2.2, 1.8))
    clog_M = ch(T(CX, CY - 0.05 + 0.3 * up, 0.045))
    items = cut_scene(clog=0.0, extra=strip(Ms, teeth=1.0, L=0.3) + clump(clog_M, 1.3))
    cam = cam_lerp(CAM_C, CAM_C2, at(tv, T_TU, T_ATT))
    def post(img, cam):
        cut_post(img, tv, T_TU)
        lab = "GLISSE" if tv < kt - 0.1 else ("TOURNE" if tv < kr - 0.1 else "TIRE DOUCEMENT")
        k = T_TU if tv < kt - 0.1 else (kt - 0.1 if tv < kr - 0.1 else kr - 0.1)
        ov.paste(img, ov.pill(lab, 62, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - k))
    return items, cam, ENV_CUT, post

def S9(tv):
    """Preuve : le collier ressort de la bonde avec toute la boule de cheveux."""
    up = ease(at(tv, T_ATT - 0.1, T_ATT + 1.0))
    y = BY + 0.03 + 0.22 * up
    Ms = ch(T(BX, y + 0.3, BZ), Rz(-PI / 2))
    items = base(water(0.06 - 0.02 * up) + strip(Ms, teeth=1.0, L=0.3) + clump(ch(T(BX, y, BZ + 0.01)), 1.2) +
                 drops(tv, T_ATT + 0.6, T_UN, [(BX, y - 0.04, BZ)], 0.18, 9, g=6, floor=BY + 0.04,
                       mesh=_m('cut_wd2', lambda: sphere(0.007, 6, 4, hexc('8FA9B5'), emit=0.4, cast=False))))
    cam = cam_lerp(((BX + 0.08, BY + 0.6, BZ + 0.85), (BX, BY + 0.15, BZ), 40), ((BX + 0.06, BY + 0.52, BZ + 0.7), (BX, BY + 0.18, BZ), 38), at(tv, T_ATT, T_UN))
    def post(img, cam):
        ov.paste(img, ov.pill("BEURK !", 70, BRN), W / 2, 300, scale=ov.pop(tv - T_ATT - 0.4))
        k = K("boule") - 0.2
        if tv >= k: ov.paste(img, ov.pill("TOUTE LA BOULE", 60, HOT), W / 2, 1480, scale=ov.pop(tv - k))
    return items, cam, env(), post

def S10(tv):
    """Un coup d'eau chaude : l'eau tourne et file d'un coup."""
    lv = 0.07 * (1 - ease(at(tv, K("file") - 0.6, T_Q - 0.2)))
    items = base(water(lv, 'A9CFE6') + swirl(tv, lv, fast=2.5) + (tap_stream(tv, T_UN, K("file") - 0.3) if tv < K("file") else []) +
                 smoke(tv, T_UN, T_Q, (BX, BY + 0.06, BZ), 5, 1.0, (0, 0.18, 0), 0.06, 0.004, 0.012, (0.95, 0.95, 0.97), (0.9, 0.9, 0.92), 11))
    cam = cam_lerp(CAM_B, CAM_B2, at(tv, T_UN, T_Q))
    def post(img, cam):
        ov.paste(img, ov.pill("EAU CHAUDE", 60, HOT), W / 2, 300, scale=ov.pop(tv - T_UN))
        k = K("file") - 0.1
        if tv >= k:
            ov.paste(img, ov.pill("ÇA FILE !", 66, GRN), W / 2, 1480, scale=ov.pop(tv - k))
            ov.paste(img, ov.check_icon(80), 820, 560, scale=ov.pop(tv - k - 0.2))
    return items, cam, env(), post

def S11(tv):
    """Question finale."""
    up = 0.3 + 1.9 * at(tv, T_ECR - 0.3, T_ECR + 0.1)
    items = base() + rog(**rpose(tv, armR=(up, 0.1), armL=(0.3, 0.9), elbowL=1.5, brow=0.35, mouth=max(talk(tv), 0.25) if tv < VEND else 0.5,
                                 blush=1.0 if tv > VEND else 0.0))[0]
    cam = cam_lerp(*CAM_ROG, at(tv, T_Q, VEND + TAIL))
    def post(img, cam):
        if tv >= T_ECR - 0.2:
            card(img, [("OUI", "", GRN), ("NON", "", HOT)], at(tv, T_ECR - 0.2, T_ECR + 0.6), 540, 1620, 600, None, hl=None, fs=60)
    return items, cam, env(), post

SHOTS = [(T_POSE, S1), (T_LE, S2), (T_DES, S3), (T_PR, S4), (T_AU, S5), (T_CA, S6), (T_TU, S7), (T_ATT, S8), (T_UN, S9), (T_Q, S10), (99, S11)]

def sfx(P):
    P(aud.rainnoise(0.8), 0.0, 0.2); P(aud.pop(), T_POSE, 0.5); P(aud.thud(), K("déboucheur"), 0.4)
    P(aud.pop(), T_LE, 0.5); P(aud.ding(), K("bonde"), 0.3); P(aud.pop(), T_DES, 0.5)
    P(aud.clunk(), T_PR + 0.3, 0.4)
    for k in range(6): P(aud.tick(), T_AU + 0.3 + 0.3 * k, 0.4)
    P(aud.pop(), T_CA, 0.5); P(aud.pop(), T_TU, 0.4); P(aud.creak(), K("tournes"), 0.25)
    P(aud.pop(), T_ATT, 0.6); P(aud.plink(), T_ATT + 0.8, 0.4)
    P(aud.rainnoise(1.5), T_UN, 0.3); P(aud.whoosh(0.8), K("file") - 0.3, 0.5); P(aud.ding(), K("file"), 0.5)
    P(aud.pop(), T_Q, 0.5); P(aud.pop(), T_ECR, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_lavabo')
