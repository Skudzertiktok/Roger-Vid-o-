"""Épisode court (30 s, 12 h) : « Ta clé force dans la serrure ? Range cette huile ! » — l'huile (ou un dégrippant gras) colle la
poussière et encrasse le cylindre ; le bon lubrifiant d'une serrure est sec : le graphite. Dépannage gratuit : frotter la mine d'un
crayon à papier sur les deux faces de la clé jusqu'à ce qu'elle brille, puis l'enfoncer, la tourner, la ressortir 5 ou 6 fois.
Sources : prix-pose.com (« serrure qui coince » : l'huile risque d'encrasser le mécanisme), blog Pièces et Pneus (« serrures grippées » :
les résidus huileux attirent la saleté, la poudre de graphite reste la référence), Le Tribunal du Net (crayon HB, poudre de graphite),
Bricozor (poudre graphite pour cylindres)."""
from epcore import *
from ep_porte import door_static, entree, env_e, DX, DZ, DW, DH
from w_serrure import WORDS, VEND, M
from kit import make_K, make_talk, face, card

OFF, TAIL = 0.3, 1.2
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("oui", "ou", "non !"), "OUI OU NON !"), (("crayon", "à", "papier."), "CRAYON À PAPIER."), (("six", "mois,"), "6 MOIS,"),
         (("cinq", "ou", "six", "fois."), "5 OU 6 FOIS.")]
HL = {"CLÉ", "FORCE", "SERRURE ?", "HUILE !", "L'HUILE,", "POUSSIÈRE,", "PIRE.", "TRUC,", "TROUSSE", "CRAYON À PAPIER.", "FROTTES", "MINE",
      "BRILLE.", "ENFONCES,", "TOURNES,", "RESSORS,", "5 OU 6 FOIS.", "GRAPHITE,", "POUDRE", "GLISSE,", "SEUL.", "RIEN.", "OUI OU NON !", "6 MOIS,"}
SUBS = build_subs(WORDS, MERGE)

T_RANGE = K("Range"); T_HUILE = K("L'huile"); T_VRAI = K("Le"); T_TU = K("Tu"); T_ET = K("Et"); T_GR = K("Le", 2)
T_ECO = K("Écoute"); T_FR = K("Franchement"); T_Q = K("Toi"); T_ECR = K("Écris")
HOOK = ("TA CLÉ FORCE", "DANS LA SERRURE ?", T_RANGE)
CTA = ("TA SERRURE,", "ELLE FORCE ?", T_Q)

HOT = (232, 64, 52); GRN = (40, 160, 80); DARK = (30, 30, 40); BRN = (120, 80, 50); GREY = (90, 96, 104)
LC = np.array((DX - DW / 2 + DW / 2 + 0.35, 0.86, DZ + 0.028))       # centre du cylindre, sous la poignée
ROG = (-1.0, 0, -1.0); CAMP = (-0.55, 1.35, 2.4)
CAM_L = ((LC[0] + 0.1, LC[1] + 0.06, LC[2] + 0.36), tuple(LC + (0.0, -0.005, 0)), 40)
CAM_L2 = ((LC[0] + 0.07, LC[1] + 0.04, LC[2] + 0.25), tuple(LC + (0.0, -0.003, 0)), 38)
CAM_ROG = (((-0.55, 1.35, 2.4), (-1.0, 1.0, -1.0), 50), ((-0.6, 1.35, 2.0), (-1.0, 1.05, -1.0), 48))
CX, CY = 6.0, 1.0                                                    # vue en coupe (décor à part)
_C = {}

def _m(k, f, bias=0.0):
    if k not in _C:
        m = f()
        if bias: m.bias = bias
        _C[k] = m
    return _C[k]

def env():
    return env_e()

ENV_CUT = dict(bg=(0.86, 0.88, 0.92), sun=(0.2, 0.6, 0.8), sun_col=(0.45, 0.45, 0.45), sky_amb=(0.6, 0.6, 0.62), gnd_amb=(0.5, 0.5, 0.5),
               points=[], shadow=0.0, shadow_col=(0.2, 0.2, 0.2), shadow_box=(5, 7, -1, 1))

# ---------------------------------------------------------------- objets
def rosette():
    def f():
        return merge([cylinder(0.032, 0.008, 18, hexc('C9A24A')).xf(Rx(PI / 2)), cylinder(0.02, 0.012, 16, hexc('D9B65C')).xf(Rx(PI / 2)),
                      box(0.0055, 0.024, 0.004, hexc('1E1A16'), base=False).xf(T(0, -0.002, 0.0135))])
    return [(_m('ros', f, 0.01), T(*LC))]

def key_mesh(g):
    """Clé (pointe en z = 0, lame vers +z, tête en z ≈ 0,065) ; g = 0 laiton, 1 graphite brillant."""
    gi = int(round(g * 6))
    def f():
        col = lerp(hexc('D9B04E'), hexc('5C6268'), gi / 6); em = 0.12 * gi / 6
        teeth = [box(0.004, 0.004, 0.006, col, base=False, emit=em).xf(T(0, 0.007 + 0.002 * (k % 2), 0.008 + 0.009 * k)) for k in range(5)]
        return merge([box(0.004, 0.011, 0.052, col, base=False, emit=em).xf(T(0, 0, 0.026)),
                      box(0.007, 0.016, 0.008, col, base=False, emit=em).xf(T(0, 0, 0.054))] + teeth +
                     [cylinder(0.021, 0.006, 16, col, emit=em).xf(ch(T(-0.003, 0, 0.078), Rz(PI / 2))),
                      cylinder(0.005, 0.008, 8, hexc('2A2622')).xf(ch(T(-0.004, 0, 0.088), Rz(PI / 2)))])
    return _m('key%d' % gi, f, 0.012)

def key_at(depth, ang, g=0.0, shake=0.0):
    return [(key_mesh(g), ch(T(LC[0] + shake, LC[1], LC[2] + depth), Rz(ang)))]

def oilcan(M):
    def f():
        return merge([cylinder(0.04, 0.09, 14, hexc('C8352B')), cylinder(0.04, 0.012, 14, hexc('E8C23A')).xf(T(0, 0.05, 0)),
                      cylinder(0.012, 0.13, 8, hexc('B9BEC4'), r2=0.004).xf(ch(T(0, 0.09, 0), Rz(0.9)))])
    return [(_m('oil', f), M)]

def oil_tip(M):
    return (M @ np.array([-0.13 * math.sin(0.9) * 1.0, 0.09 + 0.13 * math.cos(0.9), 0, 1]))[:3]

def pencil(M):
    def f():
        return merge([cylinder(0.0075, 0.15, 6, hexc('F2C21F')), cylinder(0.0075, 0.022, 6, hexc('E6C9A0'), r2=0.0025).xf(T(0, 0.15, 0)),
                      cylinder(0.0026, 0.008, 6, hexc('3A3D42'), r2=0.0).xf(T(0, 0.172, 0)), cylinder(0.0078, 0.012, 6, hexc('C9CDD2')).xf(T(0, -0.012, 0)),
                      cylinder(0.0078, 0.014, 6, hexc('E88A9A')).xf(T(0, -0.026, 0))])
    return [(_m('pen', f), M)]

def dust(tv, t0, t1, n=40, seed=3, stick=1.0):
    """Poussière grise qui arrive et se colle autour du trou de serrure."""
    rng = np.random.default_rng(seed); out = []
    m = _m('dust', lambda: sphere(0.0035, 5, 4, hexc('6D6458'), emit=0.15, cast=False))
    for i in range(n):
        tb = t0 + (t1 - t0) * i / n; u = ease(at(tv, tb, tb + 0.9))
        if u <= 0: continue
        a = rng.uniform(0, 2 * PI); r = rng.uniform(0.004, 0.02)
        p0 = LC + (rng.uniform(-0.15, 0.15), rng.uniform(0.05, 0.15), rng.uniform(0.05, 0.2))
        p1 = LC + (r * math.cos(a) * 0.5, r * math.sin(a), 0.014 + rng.uniform(0, 0.004))
        out.append((m, T(*lerp(p0, p1, u * stick))))
    return out

def rpose(tv, **kw):
    d = dict(pos=ROG, yaw=face(ROG, CAMP, -0.1), armL=(0.2, 0.1), armR=(0.2, 0.1), brow=0.2, mouth=talk(tv), t=tv); d.update(kw); return d

def base(extra=()):
    return entree() + rosette() + list(extra)

# ---------------------------------------------------------------- vue en coupe du cylindre
PINX = [CX - 0.12 + 0.06 * k for k in range(5)]
def cut_scene(key_x, lift, graph=0.0, tv=0.0):
    def f():
        br = hexc('C9A24A'); pl = hexc('E2C878')
        return merge([box(1.6, 1.2, 0.02, hexc('E9E2D6'), cast=False).xf(T(CX, CY - 0.6, -0.1)),
                      box(0.42, 0.34, 0.04, br, base=False).xf(T(CX, CY + 0.02, -0.03)),
                      box(0.38, 0.08, 0.042, pl, base=False).xf(T(CX, CY - 0.07, -0.028))] +
                     [box(0.026, 0.2, 0.043, hexc('8A6F2E'), base=False).xf(T(x, CY + 0.06, -0.027)) for x in PINX])
    out = [(_m('cut', f), np.eye(4))]
    lo = _m('pinlo', lambda: box(0.02, 0.06, 0.03, hexc('D04A3A'), base=False)); up = _m('pinup', lambda: box(0.02, 0.06, 0.03, hexc('3A6FD0'), base=False))
    spr = _m('spr', lambda: merge([box(0.016, 0.004, 0.03, hexc('B5BBC2'), base=False).xf(T(0, 0.012 * k, 0)) for k in range(5)]))
    for k, x in enumerate(PINX):
        h = lift[k]
        out += [(lo, T(x, CY - 0.035 + h, 0.0)), (up, T(x, CY + 0.03 + h, 0.0)), (spr, ch(T(x, CY + 0.075 + h, 0.0), S(1, 1 - 0.8 * h / 0.04 if h > 0 else 1, 1)))]
    blade = _m('cblade%d' % int(graph > 0.5), lambda: merge([box(0.34, 0.05, 0.02, lerp(hexc('D9B04E'), hexc('5C6268'), 1.0 if graph > 0.5 else 0.0), base=False)] +
                                                            [box(0.03, 0.012, 0.02, lerp(hexc('D9B04E'), hexc('5C6268'), 1.0 if graph > 0.5 else 0.0), base=False).xf(T(-0.12 + 0.06 * k, 0.03, 0)) for k in range(5)]))
    out.append((blade, T(key_x, CY - 0.07, 0.03)))
    if graph > 0:
        rng = np.random.default_rng(5)
        gm = _m('gdot', lambda: sphere(0.004, 5, 4, hexc('9EA6AE'), emit=0.5, cast=False))
        for i in range(int(36 * graph)):
            x = CX + rng.uniform(-0.18, 0.18); y = CY + rng.uniform(-0.1, 0.1)
            out.append((gm, T(x + 0.004 * math.sin(tv * 5 + i), y + 0.004 * math.cos(tv * 4 + i), 0.03)))
    return out

def cut_post(img, tv, t0):
    ov.paste(img, ov.pill("VUE EN COUPE", 40, DARK), 230, 520, scale=ov.pop(tv - t0))

# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : la clé est dedans, elle force, elle ne tourne pas."""
    ang = 0.18 * math.sin(tv * 9) * (0.5 + 0.5 * at(tv, 0, 1.0)); sh = 0.0015 * math.sin(tv * 31)
    items = base(key_at(0.012, ang, 0.0, sh))
    cam = cam_lerp(((LC[0] + 0.14, LC[1] + 0.09, LC[2] + 0.52), tuple(LC), 42), CAM_L, ease(at(tv, 0, T_RANGE)))
    def post(img, cam):
        if tv > 0.7:
            x, y = proj(cam, tuple(LC)); ov.ring(img, x, y, 230, 230, at(tv, 0.7, 1.2), HOT)
    return items, cam, env(), post

def S2(tv):
    """« Range cette huile ! » : la burette arrive et graisse la serrure."""
    u = ease(at(tv, T_RANGE - 0.2, T_RANGE + 0.35))
    Mo = ch(T(LC[0] + 0.2 - 0.08 * u, LC[1] - 0.04, LC[2] + 0.12), Rz(0.25 * u), Ry(-0.6))
    tip = oil_tip(Mo)
    items = base(key_at(0.06, 0.0) + oilcan(Mo) +
                 drops(tv, T_RANGE + 0.3, T_HUILE, [tip], 0.12, 4, g=1.5, floor=LC[1] - 0.12,
                       mesh=_m('oild', lambda: sphere(0.003, 6, 4, hexc('D9A520'), emit=0.4, cast=False)), vel=(-0.25, 0, -0.2)))
    cam = cam_lerp(CAM_L, ((LC[0] + 0.15, LC[1] + 0.05, LC[2] + 0.42), tuple(LC + (0.05, -0.02, 0)), 42), at(tv, T_RANGE, T_HUILE))
    def post(img, cam):
        k = K("huile") - 0.05
        if tv >= k:
            x, y = proj(cam, tuple(LC + (0.1, 0.06, 0.1))); ov.paste(img, ov.cross_icon(90), x, y, scale=ov.pop(tv - k))
            ov.paste(img, ov.pill("PAS D'HUILE !", 66, HOT), W / 2, 1480, scale=ov.pop(tv - k))
    return items, cam, env(), post

def S3(tv):
    """L'huile colle la poussière : ça s'encrasse, dans six mois c'est pire."""
    items = base(key_at(0.06, 0.0) + dust(tv, T_HUILE - 0.2, T_VRAI - 0.6, 46))
    cam = cam_lerp(CAM_L, CAM_L2, at(tv, T_HUILE, T_VRAI))
    def post(img, cam):
        ov.paste(img, ov.pill("HUILE + POUSSIÈRE", 58, BRN), W / 2, 300, scale=ov.pop(tv - T_HUILE - 0.1))
        k = K("six") - 0.1
        if tv >= k: ov.paste(img, ov.pill("= ÇA BOUCHE", 62, HOT), W / 2, 1480, scale=ov.pop(tv - k))
    return items, cam, env(), post

def S4(tv):
    """Roger sort le vrai truc de sa trousse : un crayon à papier."""
    kc = K("crayon")
    up = 0.3 + 1.5 * ease(at(tv, kc - 0.6, kc))
    p, anc = rog(**rpose(tv, armR=(up, 0.6), elbowR=0.9, brow=0.4))
    items = base() + p + pencil(ch(anc['handR'], T(0, -0.05, 0.06), Rx(-0.9), S(4.0)))
    cam = cam_lerp(*CAM_ROG, at(tv, T_VRAI, T_TU))
    def post(img, cam):
        if tv >= kc - 0.1:
            ov.paste(img, ov.pill("UN CRAYON À PAPIER", 60, GRN), W / 2, 300, scale=ov.pop(tv - kc + 0.1))
    return items, cam, env(), post

KP = LC + np.array((0.0, 0.02, 0.22))            # clé tenue devant la porte, lame le long de +x
def S5(tv):
    """Tu frottes la mine sur la clé, des deux côtés, jusqu'à ce qu'elle brille."""
    kd = K("deux"); kb = K("brille")
    g = at(tv, T_TU + 0.3, kb + 0.2)
    side = 1 if tv < kd else -1
    flip = ease(at(tv, kd - 0.25, kd + 0.05))
    Mk = ch(T(*KP), Ry(PI / 2), Rz(PI * flip))
    s = 0.5 + 0.5 * math.sin(tv * 12)
    Mp = ch(T(KP[0] + 0.01 + 0.04 * s, KP[1] + 0.008, KP[2] + 0.004), Rz(0.7), Rx(0.15))
    items = base([(key_mesh(g), Mk)] + (pencil(ch(Mp, T(0, -0.18, 0))) if tv < kb + 0.3 else []))
    cam = cam_lerp(((KP[0] + 0.04, KP[1] + 0.08, KP[2] + 0.3), (KP[0] + 0.04, KP[1], KP[2]), 38),
                   ((KP[0] + 0.04, KP[1] + 0.07, KP[2] + 0.25), (KP[0] + 0.04, KP[1], KP[2]), 36), at(tv, T_TU, T_ET))
    def post(img, cam):
        ov.paste(img, ov.pill("FROTTE LA MINE", 60, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_TU - 0.1))
        if tv >= kd - 0.1: ov.paste(img, ov.pill("DES 2 CÔTÉS", 58, DARK), W / 2, 1480, scale=ov.pop(tv - kd + 0.1))
        if tv >= kb:
            x, y = proj(cam, (KP[0] + 0.03, KP[1] + 0.02, KP[2])); ov.glow(img, x, y, 120, (255, 255, 255), 0.5 * (1 - at(tv, kb + 0.4, kb + 1.2)))
    return items, cam, env(), post

def S6(tv):
    """Tu l'enfonces, tu la tournes, tu la ressors : cinq ou six fois."""
    per = (T_GR - (T_ET + 0.2)) / 4.0
    ph = max(0.0, tv - T_ET - 0.2) / per; c = int(ph); u = ph - c
    depth = 0.06 - 0.048 * ease(at(u, 0.0, 0.3)) * (1 - ease(at(u, 0.75, 1.0)))
    ang = 1.2 * math.sin(PI * at(u, 0.3, 0.75))
    items = base(key_at(depth, ang, 1.0))
    cam = cam_lerp(CAM_L, CAM_L2, at(tv, T_ET, T_GR))
    def post(img, cam):
        lab = "ENFONCE · TOURNE · RESSORS"
        ov.paste(img, ov.pill(lab, 50, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_ET - 0.1))
        kf = K("cinq") - 0.1
        if tv >= kf: ov.paste(img, ov.pill("× 5 OU 6", 70, GRN), W / 2, 1480, scale=ov.pop(tv - kf))
    return items, cam, env(), post

def S7(tv):
    """Vue en coupe : la poudre de graphite, les goupilles glissent sans coller."""
    kx = CX + 0.02 + 0.3 * (1 - ease(at(tv, T_GR, T_GR + 0.8)))
    lift = [0.02 + 0.015 * math.sin(tv * 7 + k) * at(tv, T_GR + 0.8, T_GR + 1.2) for k in range(5)]
    items = cut_scene(kx, lift, graph=at(tv, T_GR + 0.2, T_GR + 1.0), tv=tv)
    cam = cam_lerp(((CX, CY, 1.35), (CX, CY, 0.0), 34), ((CX, CY, 1.2), (CX, CY, 0.0), 32), at(tv, T_GR, T_ECO))
    def post(img, cam):
        cut_post(img, tv, T_GR)
        kp = K("poudre") - 0.1
        if tv >= kp: ov.paste(img, ov.pill("GRAPHITE = ÇA GLISSE", 58, GREY), W / 2, 1480, scale=ov.pop(tv - kp))
    return items, cam, ENV_CUT, post

def S8(tv):
    """Preuve : la clé tourne toute seule, d'un coup, et le pêne s'ouvre."""
    ang = 1.6 * ease(at(tv, T_ECO + 0.5, T_ECO + 1.0))
    items = base(key_at(0.012, ang, 1.0))
    cam = cam_lerp(CAM_L2, CAM_L, at(tv, T_ECO, T_FR))
    def post(img, cam):
        k = K("tourne") - 0.05
        if tv >= k:
            ov.paste(img, ov.pill("ÇA TOURNE TOUT SEUL !", 58, GRN), W / 2, 1480, scale=ov.pop(tv - k))
            ov.paste(img, ov.check_icon(80), 820, 560, scale=ov.pop(tv - k - 0.2))
    return items, cam, env(), post

def S9(tv):
    """Roger, content : ça coûte rien."""
    up = 0.3 + 1.6 * ease(at(tv, T_FR, T_FR + 0.4))
    items = base() + rog(**rpose(tv, armR=(up, 0.2), armL=(up, 0.2), brow=0.4, blush=1.0))[0]
    cam = cam_lerp(*CAM_ROG, at(tv, T_FR, T_Q))
    def post(img, cam):
        k = K("rien", 2) - 0.2
        if tv >= k: ov.paste(img, ov.pill("0 €", 90, GRN), W / 2, 300, scale=ov.pop(tv - k))
    return items, cam, env(), post

def S10(tv):
    """Question finale."""
    up = 0.3 + 1.9 * at(tv, T_ECR - 0.3, T_ECR + 0.1)
    items = base() + rog(**rpose(tv, armR=(up, 0.1), armL=(0.3, 0.9), elbowL=1.5, brow=0.35, mouth=max(talk(tv), 0.25) if tv < VEND else 0.5,
                                 blush=1.0 if tv > VEND else 0.0))[0]
    cam = cam_lerp(((-0.6, 1.38, 2.0), (-1.0, 1.05, -1.0), 48), ((-0.65, 1.4, 1.7), (-1.0, 1.1, -1.0), 46), at(tv, T_Q, VEND + TAIL))
    def post(img, cam):
        if tv >= T_ECR - 0.2:
            card(img, [("OUI", "", GRN), ("NON", "", HOT)], at(tv, T_ECR - 0.2, T_ECR + 0.6), 540, 1620, 600, None, hl=None, fs=60)
    return items, cam, env(), post

def sub_y(tv):
    return 1080 if tv >= T_Q else 1320

SHOTS = [(T_RANGE, S1), (T_HUILE, S2), (T_VRAI, S3), (T_TU, S4), (T_ET, S5), (T_GR, S6), (T_ECO, S7), (T_FR, S8), (T_Q, S9), (99, S10)]

def sfx(P):
    for k in range(4): P(aud.clunk(0.2), 0.15 + 0.35 * k, 0.35)
    P(aud.pop(), T_RANGE, 0.5); P(aud.hiss(0.5), T_RANGE + 0.3, 0.3); P(aud.thud(), K("huile"), 0.4)
    P(aud.pop(), T_HUILE, 0.5); P(aud.pop(), K("six"), 0.4)
    P(aud.pop(), T_VRAI, 0.5); P(aud.ding(), K("crayon"), 0.3)
    for k in range(8): P(aud.tick(), T_TU + 0.3 + 0.25 * k, 0.35)
    P(aud.ding(), K("brille"), 0.3)
    per = (T_GR - (T_ET + 0.2)) / 4.0
    for k in range(4): P(aud.clunk(0.25), T_ET + 0.2 + per * (k + 0.5), 0.35)
    P(aud.pop(), T_GR, 0.5); P(aud.pop(), K("poudre"), 0.4)
    P(aud.clunk(), T_ECO + 0.9, 0.6); P(aud.ding(), K("tourne"), 0.5)
    P(aud.pop(), T_FR, 0.5); P(aud.pop(), T_Q, 0.5); P(aud.pop(), T_ECR, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_serrure')
