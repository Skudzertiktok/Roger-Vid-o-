"""Épisode court (30 s, 18 h) : « Tes outils sont tout rouillés ? Les jette pas ! » — le soir, les outils couchés dans une bassine et
couverts de vinaigre blanc, une nuit (pas plus : l'acide finit par attaquer le métal) ; le matin, brosse métallique : la rouille part en
poudre ; rincer, sécher tout de suite, une goutte d'huile pour protéger, sinon la rouille revient.
Sources : Futura-Sciences (« se débarrasser de la rouille avec du vinaigre » : bassine, outils couverts de vinaigre blanc, une nuit ;
« enlever la rouille des outils »), Famigros/Migros (« éliminer la rouille » : brosse, rincer, sécher, huiler), RTBF (usages du vinaigre)."""
from epcore import *
from set_bed import bedroom, outside, sashes, env_bed
from set_cheville import bench, BX, BY, BZ
from w_outils import WORDS, VEND, M
from kit import make_K, make_talk, face, card

OFF, TAIL = 0.3, 1.2
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("oui", "ou", "non !"), "OUI OU NON !"), (("vinaigre", "blanc."), "VINAIGRE BLANC."), (("brosse", "métallique,"), "BROSSE MÉTALLIQUE,"),
         (("tout", "de", "suite."), "TOUT DE SUITE."), (("comme", "neufs."), "COMME NEUFS.")]
HL = {"OUTILS", "ROUILLÉS ?", "JETTE", "PAS !", "BASSINE,", "VINAIGRE BLANC.", "NUIT,", "PLUS.", "ACIDE", "DOUX", "ROUILLE.", "MATIN,",
      "BROSSE MÉTALLIQUE,", "POUDRE.", "RINCES,", "SÈCHES", "TOUT DE SUITE.", "GOUTTE", "D'HUILE", "REVIENT.", "COMME NEUFS.", "OUI OU NON !"}
SUBS = build_subs(WORDS, MERGE)

T_LES = K("Les"); T_CE = K("Ce"); T_COUV = K("couvres"); T_NUIT = K("Une"); T_VIN = K("Le"); T_MAT = K("Le", 2); T_ATT = K("attends")
T_RIN = K("Tu"); T_GOU = K("Une", 2); T_FR = K("Franchement"); T_Q = K("Toi"); T_ECR = K("Écris")
HOOK = ("TES OUTILS", "TOUT ROUILLÉS ?", T_LES)
CTA = ("UN VIEIL OUTIL", "ROUILLÉ QUI TRAÎNE ?", T_Q)

HOT = (232, 64, 52); GRN = (40, 160, 80); DARK = (30, 30, 40); RUST = (176, 84, 36); BLUE = (40, 120, 230)
ROG = (0.22, 0, -1.15); CAMP = (1.05, 1.35, 1.9)
CAM_ROG = (((1.05, 1.35, 1.9), (0.55, 0.95, -1.2), 50), ((0.95, 1.32, 1.6), (0.5, 0.98, -1.2), 48))
TP = np.array((BX - 0.32, BY, BZ + 0.08))         # outils posés sur l'établi
BP = np.array((BX + 0.3, BY, BZ - 0.02))          # bassine
BR, BH = 0.22, 0.1
LV, LVT = 0.03, 0.024                             # niveau du vinaigre, outils à fleur
CAM_T = ((TP[0] + 0.15, TP[1] + 0.62, TP[2] + 0.72), (TP[0], TP[1] + 0.01, TP[2] - 0.02), 40)
CAM_T2 = ((TP[0] + 0.12, TP[1] + 0.5, TP[2] + 0.55), (TP[0], TP[1] + 0.01, TP[2] - 0.02), 38)
CAM_B = ((BP[0] + 0.08, BP[1] + 1.0, BP[2] + 1.05), (BP[0], BP[1] + 0.04, BP[2]), 40)
CAM_B2 = ((BP[0] + 0.06, BP[1] + 0.82, BP[2] + 0.85), (BP[0], BP[1] + 0.04, BP[2]), 38)
_C = {}

def _m(k, f, bias=0.0):
    if k not in _C:
        m = f()
        if bias: m.bias = bias
        _C[k] = m
    return _C[k]

def env(night=0.0):
    return env_bed(night)

def mcol(c):
    """c = 0 : rouillé, 1 : acier propre."""
    return lerp(hexc('9A4A22'), hexc('B9C1C9'), c)

# ---------------------------------------------------------------- objets
def wrench(c):
    q = int(round(c * 5))
    def f():
        col = mcol(q / 5); em = 0.15 * (q / 5) ** 2
        rust = [] if q >= 5 else [box(0.03 * (1 - q / 5) + 0.006, 0.003, 0.02, hexc('B5652E'), emit=0.0).xf(T(-0.08 + 0.05 * k, 0.012, 0.0)) for k in range(4)]
        return merge([box(0.2, 0.012, 0.026, col, emit=em), box(0.05, 0.012, 0.05, col, emit=em).xf(T(0.12, 0, 0)), box(0.045, 0.012, 0.045, col, emit=em).xf(T(-0.12, 0, 0)),
                      box(0.03, 0.014, 0.02, hexc('6B5A4A')).xf(T(0.14, 0, 0))] + rust)
    return _m('wr%d' % q, f, 0.01)

def pliers(c):
    q = int(round(c * 5))
    def f():
        col = mcol(q / 5); em = 0.15 * (q / 5) ** 2
        rust = [] if q >= 5 else [box(0.025 * (1 - q / 5) + 0.006, 0.003, 0.018, hexc('B5652E')).xf(T(0.06 - 0.04 * k, 0.014, 0.0)) for k in range(3)]
        return merge([box(0.07, 0.014, 0.03, col, emit=em).xf(T(0.06, 0, 0)), cylinder(0.014, 0.018, 10, col, emit=em),
                      box(0.15, 0.016, 0.02, hexc('C8352B')).xf(ch(Ry(0.18), T(-0.09, 0, 0))), box(0.15, 0.016, 0.02, hexc('C8352B')).xf(ch(Ry(-0.18), T(-0.09, 0, 0)))] + rust)
    return _m('pl%d' % q, f, 0.01)

def screwdriver(c):
    q = int(round(c * 5))
    def f():
        col = mcol(q / 5); em = 0.15 * (q / 5) ** 2
        return merge([cylinder(0.006, 0.14, 8, col, emit=em).xf(ch(T(0.0, 0.012, 0), Rz(-PI / 2))), cylinder(0.018, 0.1, 8, hexc('F2C21F')).xf(ch(T(-0.1, 0.018, 0), Rz(-PI / 2)))])
    return _m('sd%d' % q, f, 0.01)

def tools(M, c=0.0, spread=1.0):
    return [(wrench(c), ch(M, T(0, 0, -0.08 * spread), Ry(0.1))), (pliers(c), ch(M, T(0.02, 0, 0.0), Ry(-0.05))),
            (screwdriver(c), ch(M, T(0.02, 0, 0.08 * spread), Ry(0.08)))]

def basin(level=0.0, col='E9E2BE'):
    def f():
        bl = hexc('3B7FC4')
        rim = [box(0.025, BH, 0.06, bl, cull=False).xf(ch(Ry(a), T(BR, 0, 0))) for a in np.linspace(0, 2 * PI, 28, endpoint=False)]
        return merge([cylinder(BR, 0.01, 24, bl)] + rim)
    out = [(_m('basin', f), T(*BP))]
    if level > 0.005:
        k = 'liq%s%d' % (col, int(level * 200))
        out.append((_m(k, lambda: cylinder(BR - 0.012, level, 24, hexc(col), emit=0.3, cast=False)), T(*BP)))
    return out

def bottle(M):
    return [(_m('vbot', lambda: merge([cylinder(0.04, 0.2, 12, hexc('F4F4EE')), cylinder(0.018, 0.05, 10, hexc('F4F4EE')).xf(T(0, 0.2, 0)),
                                         cylinder(0.019, 0.02, 10, hexc('2F6FD0')).xf(T(0, 0.25, 0)), box(0.06, 0.08, 0.002, hexc('FFD21F'), base=False).xf(T(0, 0.1, 0.041))])), M)]

def brush(M):
    def f():
        return merge([box(0.16, 0.03, 0.05, hexc('A8753D')), box(0.1, 0.05, 0.02, hexc('A8753D')).xf(ch(T(-0.12, 0.03, 0), Rz(0.4)))] +
                     [box(0.006, 0.02, 0.006, hexc('9AA2AA')).xf(T(-0.07 + 0.014 * i, -0.02, -0.018 + 0.012 * j)) for i in range(11) for j in range(4)])
    return [(_m('brush', f), M)]

def oilcan(M):
    def f():
        return merge([cylinder(0.04, 0.09, 14, hexc('C8352B')), cylinder(0.04, 0.012, 14, hexc('E8C23A')).xf(T(0, 0.05, 0)),
                      cylinder(0.012, 0.13, 8, hexc('B9BEC4'), r2=0.004).xf(ch(T(0, 0.09, 0), Rz(0.9)))])
    return [(_m('oil', f), M)]

def towel(M):
    return [(_m('towel', lambda: merge([box(0.2, 0.03, 0.14, hexc('3F8FD8')), box(0.2, 0.005, 0.02, hexc('F2F2F2')).xf(T(0, 0.03, 0.05))])), M)]

def bubbles(tv, t0, t1, n=30, seed=4, top=0.08):
    rng = np.random.default_rng(seed); out = []
    m = _m('bub', lambda: sphere(0.006, 6, 4, hexc('FFFFFF'), emit=0.6, cast=False))
    for i in range(n):
        ph = rng.uniform(0, 1); x, z = rng.uniform(-0.14, 0.14, 2)
        u = ((tv - t0) * 0.6 + ph) % 1.0
        if tv < t0: continue
        out.append((m, T(BP[0] + x, BP[1] + 0.02 + top * u, BP[2] + z)))
    return out

def flakes(tv, t0, t1, src, n=30, seed=6, col='B5652E', r=0.004, up=0.4):
    rng = np.random.default_rng(seed); out = []
    m = _m('fl%s' % col, lambda: box(r * 2, r, r * 2, hexc(col), emit=0.1, cast=False))
    for i in range(n):
        tb = t0 + (t1 - t0) * i / n; age = tv - tb
        if age < 0 or age > 0.9: continue
        v = rng.uniform(-0.35, 0.35, 3); v[1] = rng.uniform(0.1, up)
        p = np.asarray(src) + v * age + np.array((0, -2.5 * age * age, 0))
        if p[1] < BY + 0.003: p[1] = BY + 0.003
        out.append((m, ch(T(*p), Ry(i))))
    return out

def rpose(tv, **kw):
    d = dict(pos=ROG, yaw=face(ROG, CAMP, 0.2), armL=(0.2, 0.1), armR=(0.2, 0.1), brow=0.2, mouth=talk(tv), t=tv); d.update(kw); return d

def scene(extra=()):
    return list(bedroom()) + list(outside()) + sashes(0.0) + bench() + list(extra)

# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : les outils rouillés tombent sur l'établi, la rouille s'écaille."""
    out = []
    for k, (fn, dz, d0) in enumerate(((wrench, -0.08, 0.0), (pliers, 0.0, 0.18), (screwdriver, 0.08, 0.36))):
        u = at(tv, d0, d0 + 0.35); y = 0.35 * (1 - u * u) if u < 1 else 0.012 * abs(math.sin((tv - d0 - 0.35) * 18)) * max(0, 1 - (tv - d0 - 0.35) * 3)
        out.append((fn(0.0), ch(T(TP[0] + 0.02 * k, TP[1] + y, TP[2] + dz), Ry(0.1 - 0.08 * k), Rz(0.3 * (1 - u)))))
        out += flakes(tv, d0 + 0.35, d0 + 0.6, TP + (0, 0.02, dz), 10, seed=k)
    items = scene(out)
    cam = cam_lerp(((TP[0] + 0.16, TP[1] + 0.62, TP[2] + 0.75), tuple(TP + (0, 0.02, 0)), 42), CAM_T, ease(at(tv, 0, T_LES)))
    def post(img, cam):
        if tv > 0.9:
            x, y = proj(cam, tuple(TP + (0, 0.02, 0))); ov.ring(img, x, y, 300, 200, at(tv, 0.9, 1.4), HOT)
    return items, cam, env(), post

BIN = (ROG[0] + 0.45, 0, ROG[2] + 0.25)
def S2(tv):
    """« Les jette pas ! » : Roger tient la clé au-dessus de la poubelle, on l'arrête."""
    bin_ = [(_m('bin', lambda: merge([cylinder(0.17, 0.42, 14, hexc('6E7680'), r2=0.19), cylinder(0.2, 0.02, 14, hexc('4E555C')).xf(T(0, 0.42, 0))])), T(*BIN))]
    p, anc = rog(**rpose(tv, armR=(1.0, 0.7), elbowR=0.6, brow=-0.2))
    items = scene(tools(T(*TP), 0.0)[1:] + bin_) + p + [(wrench(0.0), ch(anc['handR'], T(0, -0.03, 0.05), Rz(PI / 2), S(1.6)))]
    cam = cam_lerp(((0.85, 1.3, 1.9), (0.4, 0.9, -1.2), 50), ((0.8, 1.28, 1.65), (0.4, 0.92, -1.2), 48), at(tv, T_LES, T_CE))
    def post(img, cam):
        k = K("jette") - 0.05
        if tv >= k:
            x, y = proj(cam, (BIN[0], 0.85, BIN[2])); ov.paste(img, ov.cross_icon(100), x, y, scale=ov.pop(tv - k))
            ov.paste(img, ov.pill("LES JETTE PAS !", 66, HOT), W / 2, 1480, scale=ov.pop(tv - k))
    return items, cam, env(), post

def S3(tv):
    """Ce soir : tu les couches dans une bassine."""
    u = ease(at(tv, T_CE + 0.2, T_COUV - 0.2))
    p0 = TP + (0, 0, 0); p1 = BP + (0, LVT, 0)
    Mt = ch(T(*lerp(p0, p1, u)), T(0, 0.25 * math.sin(PI * u), 0))
    items = scene(basin() + tools(Mt, 0.0, 0.8))
    cam = cam_lerp(((BX + 0.05, BY + 0.7, BZ + 0.95), (BX, BY + 0.03, BZ), 42), ((BP[0] + 0.06, BP[1] + 0.95, BP[2] + 1.05), tuple(BP + (0, 0.03, 0)), 40), at(tv, T_CE, T_COUV))
    def post(img, cam):
        ov.tint(img, (255, 150, 60), 0.08)
        ov.paste(img, ov.pill("LE SOIR", 60, DARK), W / 2, 300, scale=ov.pop(tv - T_CE - 0.1))
        k = K("bassine") - 0.2
        if tv >= k: ov.paste(img, ov.pill("UNE BASSINE", 58, BLUE), W / 2, 1480, scale=ov.pop(tv - k))
    return items, cam, env(0.3), post

def S4(tv):
    """Tu les couvres de vinaigre blanc."""
    lv = LV * at(tv, T_COUV + 0.1, T_NUIT - 0.1)
    u = ease(at(tv, T_COUV - 0.1, T_COUV + 0.3))
    Mb = ch(T(BP[0] + 0.25, BP[1] + 0.16, BP[2] + 0.02), Rz(1.9 * u))
    spout = BP + (0.25 - 0.27 * math.sin(1.9 * u) * 1.0, 0.16 + 0.27 * math.cos(1.9 * u), 0.02)
    items = scene(basin(lv) + tools(T(*(BP + (0, LVT, 0))), 0.0, 0.8) + bottle(Mb) +
                  (drops(tv, T_COUV + 0.1, T_NUIT - 0.2, [spout], 0.03, 3, g=4, floor=BP[1] + lv,
                         mesh=_m('vd', lambda: sphere(0.008, 6, 4, hexc('EFEAD0'), emit=0.4, cast=False)), vel=(-0.3, 0, 0)) if u > 0.8 else []))
    cam = cam_lerp(CAM_B, CAM_B2, at(tv, T_COUV, T_NUIT))
    def post(img, cam):
        ov.tint(img, (255, 150, 60), 0.08)
        k = K("vinaigre") - 0.1
        if tv >= k: ov.paste(img, ov.pill("VINAIGRE BLANC", 62, GRN), W / 2, 300, scale=ov.pop(tv - k))
    return items, cam, env(0.3), post

def S5(tv):
    """Une nuit, pas plus : la nuit tombe sur la bassine, ça bulle."""
    nt = at(tv, T_NUIT - 0.1, T_NUIT + 0.4)
    items = scene(basin(LV) + tools(T(*(BP + (0, LVT, 0))), 0.0, 0.8) + bubbles(tv, T_NUIT, T_VIN))
    cam = cam_lerp(((BX + 0.4, BY + 1.1, BZ + 1.8), (BP[0], BP[1] + 0.05, BP[2]), 44), CAM_B, at(tv, T_NUIT, T_VIN))
    def post(img, cam):
        ov.tint(img, (20, 30, 80), 0.25 * nt)
        ov.paste(img, ov.pill("1 NUIT, PAS PLUS", 62, DARK), W / 2, 300, scale=ov.pop(tv - T_NUIT - 0.1))
    return items, cam, env(nt), post

def S6(tv):
    """Le vinaigre, un acide doux : il attaque la rouille (gros plan, bulles)."""
    items = scene(basin(LV) + tools(T(*(BP + (0, LVT, 0))), 0.25 * at(tv, T_VIN, T_MAT), 0.8) + bubbles(tv, T_VIN, T_MAT, 40, 7))
    cam = cam_lerp(CAM_B2, ((BP[0] + 0.05, BP[1] + 0.66, BP[2] + 0.66), (BP[0], BP[1] + 0.03, BP[2]), 36), at(tv, T_VIN, T_MAT))
    def post(img, cam):
        ov.tint(img, (20, 30, 80), 0.25)
        k = K("acide") - 0.1
        if tv >= k: ov.paste(img, ov.pill("ACIDE DOUX", 62, GRN), W / 2, 300, scale=ov.pop(tv - k))
        k2 = K("rouille") - 0.1
        if tv >= k2: ov.paste(img, ov.pill("IL ATTAQUE LA ROUILLE", 54, RUST), W / 2, 1480, scale=ov.pop(tv - k2))
    return items, cam, env(1.0), post

def S7(tv):
    """Le matin : un coup de brosse métallique."""
    s = math.sin(tv * 14)
    items = scene(basin(LV, 'D9C9A0') + tools(T(*TP), 0.3) + brush(ch(T(TP[0] + 0.04 * s, TP[1] + 0.045, TP[2]), Ry(0.1))) +
                  flakes(tv, T_MAT + 0.6, T_ATT + 0.3, TP + (0, 0.02, 0), 26, seed=8, col='B5652E', r=0.003, up=0.2))
    cam = cam_lerp(CAM_T, CAM_T2, at(tv, T_MAT, T_ATT))
    def post(img, cam):
        ov.tint(img, (255, 230, 170), 0.06)
        ov.paste(img, ov.pill("LE MATIN", 60, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_MAT - 0.1))
        k = K("brosse") - 0.1
        if tv >= k: ov.paste(img, ov.pill("BROSSE MÉTALLIQUE", 58, DARK), W / 2, 1480, scale=ov.pop(tv - k))
    return items, cam, env(), post

def S8(tv):
    """Preuve : la rouille part en poudre, l'acier brille."""
    c = 0.3 + 0.7 * ease(at(tv, T_ATT + 0.2, T_RIN - 0.3))
    s = math.sin(tv * 14)
    items = scene(tools(T(*TP), c) + (brush(ch(T(TP[0] + 0.04 * s, TP[1] + 0.045, TP[2] + 0.1), Ry(0.1))) if tv < T_ATT + 0.5 else []) +
                  flakes(tv, T_ATT, T_RIN - 0.4, TP + (0, 0.02, 0), 40, seed=9, col='C0703A', r=0.0025, up=0.3))
    cam = cam_lerp(CAM_T2, ((TP[0] + 0.08, TP[1] + 0.42, TP[2] + 0.45), (TP[0], TP[1] + 0.01, TP[2] - 0.02), 36), at(tv, T_ATT, T_RIN))
    def post(img, cam):
        k = K("poudre") - 0.1
        if tv >= k:
            ov.paste(img, ov.pill("LA ROUILLE PART !", 62, GRN), W / 2, 1480, scale=ov.pop(tv - k))
            ov.paste(img, ov.check_icon(80), 820, 560, scale=ov.pop(tv - k - 0.2))
    return items, cam, env(), post

def S9(tv):
    """Tu rinces, et tu sèches bien, tout de suite."""
    ks = K("sèches")
    tw = ease(at(tv, ks - 0.2, ks + 0.2)); s = math.sin(tv * 10)
    src = [TP + (dx, 0.4, dz) for dx in (-0.06, 0.0, 0.06) for dz in (-0.05, 0.05)]
    items = scene(tools(T(*TP), 1.0) + (drops(tv, T_RIN, ks - 0.2, src, 0.04, 5, g=5, floor=TP[1] + 0.02,
                                              mesh=_m('wd', lambda: sphere(0.007, 6, 4, hexc('8FC4EE'), emit=0.4, cast=False))) if tv < ks else []) +
                  (towel(ch(T(TP[0] + 0.05 * s, TP[1] + 0.02 + 0.2 * (1 - tw), TP[2]), Ry(0.2))) if tw > 0 else []))
    cam = cam_lerp(CAM_T, CAM_T2, at(tv, T_RIN, T_GOU))
    def post(img, cam):
        ov.paste(img, ov.pill("RINCE", 60, BLUE), W / 2, 300, scale=ov.pop(tv - T_RIN - 0.1))
        if tv >= ks - 0.1: ov.paste(img, ov.pill("SÈCHE TOUT DE SUITE !", 56, HOT), W / 2, 1480, scale=ov.pop(tv - ks + 0.1))
    return items, cam, env(), post

def S10(tv):
    """Une goutte d'huile pour finir, sinon la rouille revient."""
    u = ease(at(tv, T_GOU - 0.2, T_GOU + 0.3))
    Mo = ch(T(TP[0] + 0.2, TP[1] + 0.12 + 0.05 * (1 - u), TP[2] + 0.0), Rz(0.3 + 1.3 * u))
    tip = (Mo @ np.array([-0.13 * math.sin(0.9), 0.09 + 0.13 * math.cos(0.9), 0, 1]))[:3]
    items = scene(tools(T(*TP), 1.0) + oilcan(Mo) +
                  drops(tv, T_GOU + 0.4, T_FR - 0.3, [tip], 0.35, 2, g=3, floor=TP[1] + 0.015,
                        mesh=_m('od', lambda: sphere(0.006, 6, 4, hexc('E0A820'), emit=0.5, cast=False))))
    cam = cam_lerp(CAM_T2, CAM_T, at(tv, T_GOU, T_FR))
    def post(img, cam):
        ov.paste(img, ov.pill("1 GOUTTE D'HUILE", 60, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_GOU - 0.1))
        k = K("revient") - 0.3
        if tv >= k: ov.paste(img, ov.pill("SINON, ÇA REVIENT", 56, RUST), W / 2, 1480, scale=ov.pop(tv - k))
    return items, cam, env(), post

def S11(tv):
    """Franchement, comme neufs : Roger montre la pince qui brille."""
    up = 0.3 + 1.2 * ease(at(tv, T_FR, T_FR + 0.4))
    p, anc = rog(**rpose(tv, armR=(up, 0.7), elbowR=0.7, brow=0.45, blush=1.0))
    items = scene(tools(T(*TP), 1.0)[0:1] + tools(T(*TP), 1.0)[2:]) + p + [(pliers(1.0), ch(anc['handR'], T(0, -0.03, 0.05), Rz(PI / 2), S(1.8)))]
    cam = cam_lerp(*CAM_ROG, at(tv, T_FR, T_Q))
    def post(img, cam):
        k = K("neufs") - 0.3
        if tv >= k:
            ov.paste(img, ov.pill("COMME NEUFS !", 70, GRN), W / 2, 300, scale=ov.pop(tv - k))
            x, y = proj(cam, tuple(anc['handR'][:3, 3])); ov.glow(img, x, y, 140, (255, 255, 255), 0.45)
    return items, cam, env(), post

def S12(tv):
    """Question finale."""
    up = 0.3 + 1.9 * at(tv, T_ECR - 0.3, T_ECR + 0.1)
    items = scene(tools(T(*TP), 1.0)) + rog(**rpose(tv, armR=(up, 0.1), armL=(0.3, 0.9), elbowL=1.5, brow=0.35, mouth=max(talk(tv), 0.25) if tv < VEND else 0.5,
                                                   blush=1.0 if tv > VEND else 0.0))[0]
    cam = cam_lerp(((0.95, 1.32, 1.6), (0.45, 0.98, -1.2), 48), ((0.9, 1.32, 1.35), (0.42, 1.0, -1.2), 46), at(tv, T_Q, VEND + TAIL))
    def post(img, cam):
        if tv >= T_ECR - 0.2:
            card(img, [("OUI", "", GRN), ("NON", "", HOT)], at(tv, T_ECR - 0.2, T_ECR + 0.6), 540, 1620, 600, None, hl=None, fs=60)
    return items, cam, env(), post

def sub_y(tv):
    return 1080 if tv >= T_Q else 1320

SHOTS = [(T_LES, S1), (T_CE, S2), (T_COUV, S3), (T_NUIT, S4), (T_VIN, S5), (T_MAT, S6), (T_ATT, S7), (T_RIN, S8), (T_GOU, S9), (T_FR, S10), (T_Q, S11), (99, S12)]

def sfx(P):
    for k in range(3): P(aud.clang(0.6), 0.35 + 0.18 * k, 0.3)
    P(aud.pop(), T_LES, 0.5); P(aud.thud(), K("jette"), 0.4)
    P(aud.pop(), T_CE, 0.4); P(aud.clunk(), T_COUV - 0.3, 0.4)
    P(aud.rainnoise(1.2), T_COUV + 0.1, 0.25); P(aud.pop(), K("vinaigre"), 0.4)
    P(aud.whoosh(0.8), T_NUIT, 0.3)
    for k in range(6): P(aud.plink(), T_NUIT + 0.4 + 0.45 * k, 0.25)
    P(aud.pop(), K("acide"), 0.4)
    for k in range(10): P(aud.tick(), T_MAT + 0.6 + 0.2 * k, 0.4)
    P(aud.ding(), K("poudre"), 0.5)
    P(aud.rainnoise(1.0), T_RIN, 0.25); P(aud.pop(), K("sèches"), 0.4)
    P(aud.plink(), T_GOU + 0.8, 0.4); P(aud.pop(), K("revient"), 0.4)
    P(aud.ding(), K("neufs"), 0.5); P(aud.pop(), T_Q, 0.5); P(aud.pop(), T_ECR, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_outils')
