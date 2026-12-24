"""Épisode court (30 s, 22 h) : « Ta planche sent encore l'oignon d'hier ? » — le liquide vaisselle ne suffit pas, l'odeur est rentrée
dans le bois ; une poignée de gros sel semée sur la planche, frottée avec un demi-citron côté coupé ; 5 minutes, rinçage à l'eau chaude,
séchage debout ; plus d'odeur d'oignon.
Sources : Croq-Kilos (« nettoyer une planche à découper en bois » : gros sel + demi-citron, 5 à 10 min, rincer, sécher), ConsoGlobe
(« entretenir une planche à découper en bois » : citron et gros sel neutralisent les odeurs), Darty (bois poreux, absorbe les odeurs)."""
from epcore import *
from set_cuisine import kitchen, env_kitchen, TOP, ZB
from set_cire import knife
from w_planche import WORDS, VEND, M
from kit import make_K, make_talk, face, card

OFF, TAIL = 0.3, 1.2
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("oui", "ou", "non", "!"), "OUI OU NON !"), (("gros", "sel."), "GROS SEL."), (("cinq", "minutes."), "5 MINUTES."),
         (("demi-citron",), "DEMI-CITRON")]
HL = {"PLANCHE", "L'OIGNON", "D'HIER ?", "TRUC", "CUISINE.", "SUFFIT", "BOIS.", "DEMI-CITRON", "GROS SEL.", "SÈMES", "SEL", "FROTTES",
      "CITRON,", "COUPÉ.", "GRATTE,", "CHASSE", "L'ODEUR.", "5 MINUTES.", "RINCES", "CHAUDE,", "DEBOUT.", "SENS !", "D'OIGNON,", "CITRON.",
      "OUI OU NON !"}
SUBS = build_subs(WORDS, MERGE)

T_LE1 = K("Le"); T_LE2 = K("Le", 2); T_PR = K("Prends"); T_SEM = K("Tu"); T_FROT = K("Et"); T_LE3 = K("Le", 3); T_LAIS = K("Tu", 2)
T_RINC = K("Tu", 3); T_SENS = K("Et", 2); T_PLUS = K("Plus"); T_Q = K("Tu", 4); T_ECR = K("Écris"); T_SECH = K("sèches")
HOOK = ("TA PLANCHE SENT", "ENCORE L'OIGNON ?", T_LE1)
CTA = ("TU L'AVAIS", "DÉJÀ TESTÉ ?", T_Q)

BLUE = (40, 120, 230); HOT = (232, 64, 52); GRN = (40, 160, 80); DARK = (30, 30, 40); ONI = (150, 90, 160)
ROG = (0.55, 0, 0.55); CAMP = (0.4, 1.5, 3.6)
CAM_ROG = ((CAMP, (0.45, 1.25, 0.4), 48), ((0.5, 1.5, 3.2), (0.5, 1.28, 0.4), 46))
PX, PZ = -0.8, -0.68                 # centre de la planche, sur le plan de travail
PY = TOP + 0.025
CAM_P = ((PX + 0.12, TOP + 0.6, PZ + 0.62), (PX, TOP + 0.03, PZ - 0.02), 42)
CAM_P2 = ((PX + 0.08, TOP + 0.48, PZ + 0.46), (PX, TOP + 0.03, PZ - 0.02), 40)
_C = {}

def _m(k, f):
    if k not in _C: _C[k] = f()
    return _C[k]

def sub_y(tv):
    return 1080 if (T_LE1 <= tv < T_LE2) or tv >= T_Q else 1320

def env():
    return env_kitchen(dark=0.1)

def board(M=None, wet=0.0):
    k = 'bd%.1f' % round(wet, 1)
    m = _m(k, lambda: merge([box(0.28, 0.025, 0.42, lerp(hexc('C8925A'), hexc('9C6A3C'), wet)),
                             box(0.26, 0.001, 0.004, hexc('A87543'), cast=False).xf(T(0, 0.0255, -0.1)),
                             box(0.26, 0.001, 0.004, hexc('A87543'), cast=False).xf(T(0, 0.0255, 0.08)),
                             cylinder(0.022, 0.026, 10, hexc('6E4A2A')).xf(T(0, 0.001, -0.17))]))
    return [(m, T(PX, TOP, PZ) if M is None else M)]

def onion(M):
    return [(_m('on', lambda: merge([sphere(0.045, 10, 6, hexc('F3E9F2')).xf(S(1, 0.55, 1)), cylinder(0.046, 0.004, 12, hexc('D9B8D9')).xf(T(0, 0, 0))])), M)]

def onion_bits():
    rng = np.random.default_rng(2)
    m = _m('ob', lambda: merge([box(0.014, 0.008, 0.01, hexc('EFE2EF')).xf(ch(T(rng.uniform(-0.06, 0.06), 0, rng.uniform(-0.05, 0.12)), Ry(rng.uniform(0, 3)))) for _ in range(12)]))
    return [(m, T(PX, PY, PZ))]

def lemon(M):
    return [(_m('lem', lambda: merge([sphere(0.045, 10, 6, hexc('F4D03F')).xf(S(1, 0.85, 1.2)),
                                       cylinder(0.044, 0.004, 12, hexc('FBEFA8'), emit=0.2).xf(ch(T(0, -0.002, 0), S(1, 1, 1.2)))])), M)]

def lemon_half(M):
    """Demi-citron, côté coupé vers le bas (y = 0)."""
    return [(_m('lh', lambda: merge([sphere(0.045, 10, 6, hexc('F4D03F')).xf(ch(S(1, 0.85, 1.2))),
                                      cylinder(0.045, 0.006, 12, hexc('FBEFA8'), emit=0.25).xf(S(1, 1, 1.2))])), ch(M, T(0, 0.004, 0)))]

def salt(u, seed=4):
    if u <= 0.02: return []
    rng = np.random.default_rng(seed); n = 46; out = []
    m = _m('salt', lambda: box(0.009, 0.007, 0.009, hexc('FFFFFF'), emit=0.45, cast=False))
    for i in range(int(n * min(1, u))):
        out.append((m, ch(T(PX + rng.uniform(-0.11, 0.11), PY + 0.001, PZ + rng.uniform(-0.17, 0.17)), Ry(rng.uniform(0, 3)))))
    return out

def salt_box(M):
    return [(_m('sb', lambda: merge([cylinder(0.04, 0.12, 12, hexc('2F6FE0')), cylinder(0.041, 0.03, 12, hexc('FFFFFF')).xf(T(0, 0.05, 0)),
                                      cylinder(0.02, 0.01, 8, hexc('E04A3A')).xf(T(0, 0.12, 0))])), M)]

def soap(M):
    return [(_m('so', lambda: merge([box(0.07, 0.17, 0.04, hexc('3FB34F'), emit=0.2), box(0.02, 0.04, 0.02, hexc('F2F2F2')).xf(T(0, 0.17, 0))])), M)]

def smell(tv, t0, t1, col=(0.62, 0.78, 0.32), amt=1.0, seed=5, src=None):
    if amt <= 0.02: return []
    src = (PX, PY + 0.02, PZ + 0.02) if src is None else src
    return smoke(tv, t0, t1, src, 4, 1.5, (0, 0.16, 0), 0.07, 0.006 * amt, 0.02 * amt, col, np.array(col) * 0.9 + 0.1, seed, emit=0.55)

def rpose(tv, **kw):
    d = dict(pos=ROG, yaw=face(ROG, CAMP, -0.1), armL=(0.2, 0.1), armR=(0.2, 0.1), brow=0.2, mouth=talk(tv), t=tv); d.update(kw); return d

def base(extra=()):
    return list(kitchen()) + list(extra)

# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : le couteau hache l'oignon, l'odeur verte monte de la planche."""
    ch_ = abs(math.sin(tv * 10))
    items = base(board() + onion(ch(T(PX - 0.04, PY, PZ + 0.06))) + onion_bits() +
                 knife(ch(T(PX + 0.02, PY + 0.012 + 0.05 * ch_, PZ + 0.03), Ry(1.2), S(1.4))) + smell(tv, -1.5, T_LE1, amt=1.2))
    cam = cam_lerp(((PX + 0.2, TOP + 0.7, PZ + 0.75), (PX, TOP + 0.05, PZ), 44), CAM_P, ease(at(tv, 0, T_LE1)))
    def post(img, cam):
        if tv > 0.5:
            x, y = proj(cam, (PX, PY + 0.12, PZ)); ov.ring(img, x, y, 230, 170, at(tv, 0.5, 1.0), HOT)
    return items, cam, env(), post

def S2(tv):
    """Roger : « Le truc est déjà dans ta cuisine. »"""
    items = base(board() + onion_bits() + lemon(T(PX + 0.25, TOP + 0.04, PZ + 0.1))) + rog(**rpose(tv, armR=(0.4, 1.3), elbowR=1.1, brow=0.5))[0]
    cam = cam_lerp(*CAM_ROG, at(tv, T_LE1, T_LE2 + 0.3))
    def post(img, cam):
        ov.paste(img, ov.pill("LE TRUC EST DANS TA CUISINE", 48, ov.ORANGE), W / 2, 1480, scale=ov.pop(tv - T_LE1 - 0.2))
    return items, cam, env(), post

def S3(tv):
    """Le liquide vaisselle ne suffit pas : l'odeur est rentrée dans le bois."""
    sq = abs(math.sin((tv - T_LE2) * 6)) if tv < T_LE2 + 1.2 else 0
    items = base(board(wet=0.4) + soap(ch(T(PX + 0.13, PY + 0.16 + 0.02 * sq, PZ - 0.05), Rz(2.5), S(0.7))) + smell(tv, T_LE2 - 1.6, T_PR, amt=1.0))
    cam = cam_lerp(CAM_P, CAM_P2, at(tv, T_LE2, T_PR))
    def post(img, cam):
        ov.paste(img, ov.pill("LIQUIDE VAISSELLE ?", 58, GRN), W / 2, 300, scale=ov.pop(tv - T_LE2))
        if tv >= K("suffit") - 0.1: ov.paste(img, ov.cross_icon(80), 800, 560, scale=ov.pop(tv - K("suffit") + 0.1))
        if tv >= K("bois") - 0.3: ov.paste(img, ov.pill("L'ODEUR EST DANS LE BOIS", 52, ONI), W / 2, 1480, scale=ov.pop(tv - K("bois") + 0.3))
    return items, cam, env(), post

def S4(tv):
    """Un demi-citron et une poignée de gros sel arrivent."""
    u1 = ease(at(tv, T_PR, T_PR + 0.5)); u2 = ease(at(tv, K("poignée") - 0.3, K("poignée") + 0.2))
    items = base(board() + smell(tv, T_LE2 - 1.6, T_SEM, amt=0.9) +
                 lemon_half(ch(T(PX + 0.2, TOP + 0.3 * (1 - u1), PZ + 0.05), Rz(PI))) + salt_box(T(PX - 0.2, TOP + 0.3 * (1 - u2), PZ - 0.05)))
    cam = cam_lerp(((PX + 0.05, TOP + 0.65, PZ + 0.75), (PX, TOP + 0.06, PZ - 0.02), 46), ((PX + 0.05, TOP + 0.58, PZ + 0.66), (PX, TOP + 0.06, PZ - 0.02), 44), at(tv, T_PR, T_SEM))
    def post(img, cam):
        ov.paste(img, ov.pill("1/2 CITRON", 62, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_PR - 0.1))
        if tv >= K("poignée") - 0.3: ov.paste(img, ov.pill("+ GROS SEL", 62, BLUE), W / 2, 1480, scale=ov.pop(tv - K("poignée") + 0.3))
    return items, cam, env(), post

def S5(tv):
    """On sème le sel sur la planche."""
    u = at(tv, T_SEM + 0.2, T_FROT - 0.1)
    items = base(board() + salt(u) + smell(tv, T_LE2 - 1.6, T_FROT, amt=0.8) + lemon_half(ch(T(PX + 0.2, TOP, PZ + 0.05), Rz(PI))) +
                 salt_box(ch(T(PX + 0.02, PY + 0.2, PZ - 0.02), Rz(2.3))) +
                 drops(tv, T_SEM + 0.2, T_FROT - 0.2, [(PX - 0.05, PY + 0.17, PZ), (PX + 0.04, PY + 0.17, PZ - 0.05)], 0.04, 3, g=4, floor=PY,
                       mesh=_m('sd', lambda: box(0.009, 0.007, 0.009, hexc('FFFFFF'), emit=0.45, cast=False))))
    cam = cam_lerp(CAM_P, CAM_P2, at(tv, T_SEM, T_FROT))
    def post(img, cam):
        ov.paste(img, ov.pill("TU SÈMES LE SEL", 58, BLUE), W / 2, 300, scale=ov.pop(tv - T_SEM))
    return items, cam, env(), post

def S6(tv):
    """On frotte avec le citron, côté coupé."""
    a = (tv - T_FROT) * 7
    p = (PX + 0.06 * math.sin(a), PY + 0.006, PZ + 0.12 * math.sin(a * 0.5))
    items = base(board(wet=0.15) + salt(1.0) + smell(tv, T_LE2 - 1.6, T_LE3, amt=0.6) + lemon_half(ch(T(*p), Ry(0.3 * math.sin(a)))))
    cam = cam_lerp(CAM_P2, ((PX + 0.05, TOP + 0.38, PZ + 0.36), (PX, TOP + 0.03, PZ - 0.02), 40), at(tv, T_FROT, T_LE3))
    def post(img, cam):
        ov.paste(img, ov.pill("TU FROTTES", 60, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_FROT))
        if tv >= K("coupé") - 0.4: ov.paste(img, ov.pill("CÔTÉ COUPÉ", 62, ov.ORANGE), W / 2, 1480, scale=ov.pop(tv - K("coupé") + 0.4))
    return items, cam, env(), post

def S7(tv):
    """Le sel gratte, le citron chasse l'odeur (l'odeur verte disparaît, le jaune monte)."""
    g = at(tv, T_LE3, T_LAIS)
    a = (tv - T_FROT) * 7
    p = (PX + 0.06 * math.sin(a), PY + 0.006, PZ + 0.12 * math.sin(a * 0.5))
    items = base(board(wet=0.15) + salt(1.0 - 0.5 * g) + smell(tv, T_LE2 - 1.6, T_LE3 + 0.6, amt=0.6 * (1 - g)) +
                 smell(tv, T_LE3, T_LAIS + 3, col=(0.98, 0.86, 0.3), amt=0.8 * g, seed=9) + lemon_half(ch(T(*p), Ry(0.3 * math.sin(a)))))
    cam = cam_lerp(((PX + 0.05, TOP + 0.38, PZ + 0.36), (PX, TOP + 0.03, PZ - 0.02), 40), CAM_P2, at(tv, T_LE3, T_LAIS))
    def post(img, cam):
        ov.paste(img, ov.pill("LE SEL GRATTE", 58, BLUE), W / 2, 300, scale=ov.pop(tv - T_LE3))
        if tv >= K("chasse") - 0.2: ov.paste(img, ov.pill("LE CITRON CHASSE L'ODEUR", 50, GRN), W / 2, 1480, scale=ov.pop(tv - K("chasse") + 0.2))
    return items, cam, env(), post

def S8(tv):
    """5 minutes de pose."""
    items = base(board(wet=0.15) + salt(0.5) + lemon_half(ch(T(PX + 0.2, TOP, PZ + 0.05))) + smell(tv, T_LE3, T_LAIS + 3, col=(0.98, 0.86, 0.3), amt=0.7, seed=9))
    cam = cam_lerp(CAM_P2, CAM_P, at(tv, T_LAIS, T_RINC))
    def post(img, cam):
        ov.paste(img, ov.pill("5 MINUTES", 70, DARK), W / 2, 300, scale=ov.pop(tv - T_LAIS))
    return items, cam, env(), post

def S9(tv):
    """Rinçage à l'eau chaude, puis la planche sèche debout contre le mur."""
    up = ease(at(tv, T_SECH - 0.2, T_SECH + 0.5))
    Mb = ch(T(PX, TOP, PZ - 0.21), Rx(-1.3 * up), T(0, 0, 0.21))
    rinse = drops(tv, T_RINC, T_SECH - 0.3, [(PX + dx, PY + 0.3, PZ + dz) for dx in (-0.06, 0, 0.06) for dz in (-0.1, 0.05)], 0.02, 8, g=6, floor=PY,
                  mesh=_m('wd', lambda: sphere(0.008, 6, 4, hexc('8FC4EE'), emit=0.35, cast=False))) if tv < T_SECH - 0.3 else []
    items = base(board(Mb, wet=0.5 * (1 - up) + 0.2) + rinse +
                 smoke(tv, T_RINC, T_SECH, (PX, PY + 0.03, PZ), 4, 1.0, (0, 0.2, 0), 0.07, 0.005, 0.018, (0.95, 0.95, 0.95), (0.9, 0.9, 0.92), 12) if tv < T_SECH else
                 board(Mb, wet=0.2))
    cam = cam_lerp(CAM_P, ((PX + 0.15, TOP + 0.55, PZ + 0.8), (PX, TOP + 0.15, PZ - 0.15), 44), at(tv, T_RINC, T_SENS))
    def post(img, cam):
        ov.paste(img, ov.pill("RINCE À L'EAU CHAUDE", 56, BLUE), W / 2, 300, scale=ov.pop(tv - T_RINC))
        if tv >= T_SECH - 0.1: ov.paste(img, ov.pill("SÈCHE DEBOUT", 62, GRN), W / 2, 1480, scale=ov.pop(tv - T_SECH + 0.1))
    return items, cam, env(), post

def S10(tv):
    """Preuve : Roger renifle la planche, plus d'oignon, juste le citron."""
    Mb = ch(T(PX, TOP, PZ - 0.21), Rx(-1.3), T(0, 0, 0.21))
    rp = (PX - 0.42, 0, PZ + 0.42)
    items = base(board(Mb, wet=0.1) + smell(tv, T_SENS - 1, T_Q + 2, col=(0.98, 0.86, 0.3), amt=0.7, seed=9, src=(PX, TOP + 0.25, PZ - 0.15))) + \
        rog(**rpose(tv, pos=rp, yaw=face(rp, (PX, 0, PZ - 0.3), 0.0), lean=0.25, armR=(0.3, 0.6), brow=0.5, mouth=talk(tv), blush=1.0 if tv > T_PLUS else 0))[0]
    cam = cam_lerp(((PX + 1.5, 1.5, PZ + 1.9), (PX - 0.2, 1.0, PZ - 0.05), 48), ((PX + 1.4, 1.48, PZ + 1.7), (PX - 0.2, 1.02, PZ - 0.05), 46), at(tv, T_SENS, T_Q))
    def post(img, cam):
        ov.paste(img, ov.pill("SENS !", 66, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_SENS))
        if tv >= T_PLUS - 0.1:
            ov.paste(img, ov.pill("PLUS D'OIGNON", 62, GRN), W / 2, 1480, scale=ov.pop(tv - T_PLUS + 0.1))
            ov.paste(img, ov.check_icon(80), 800, 560, scale=ov.pop(tv - T_PLUS))
    return items, cam, env(), post

def S11(tv):
    """Question finale."""
    Mb = ch(T(PX, TOP, PZ - 0.21), Rx(-1.3), T(0, 0, 0.21))
    up = 0.3 + 1.9 * at(tv, T_ECR - 0.3, T_ECR + 0.1)
    items = base(board(Mb) + lemon_half(T(PX + 0.25, TOP, PZ + 0.05))) + rog(**rpose(tv, armR=(up, 0.1), armL=(0.3, 0.9), elbowL=1.5, brow=0.35,
                                                                                  mouth=max(talk(tv), 0.25) if tv < VEND else 0.5, blush=1.0 if tv > VEND else 0.0))[0]
    cam = cam_lerp(*CAM_ROG, at(tv, T_Q, VEND + TAIL))
    def post(img, cam):
        if tv >= T_ECR - 0.2:
            card(img, [("OUI", "", GRN), ("NON", "", HOT)], at(tv, T_ECR - 0.2, T_ECR + 0.6), 540, 1620, 600, None, hl=None, fs=60)
    return items, cam, env(), post

SHOTS = [(T_LE1, S1), (T_LE2, S2), (T_PR, S3), (T_SEM, S4), (T_FROT, S5), (T_LE3, S6), (T_LAIS, S7), (T_RINC, S8), (T_SENS, S9), (T_Q, S10), (99, S11)]

def sfx(P):
    for k in range(5): P(aud.chop(0.3), 0.1 + 0.3 * k, 0.35)
    P(aud.pop(), T_LE1, 0.5); P(aud.pop(), T_LE2, 0.5); P(aud.thud(), K("suffit"), 0.4)
    P(aud.pop(), T_PR, 0.5); P(aud.clunk(), K("poignée"), 0.4); P(aud.rainnoise(1.0), T_SEM + 0.2, 0.2)
    P(aud.pop(), T_FROT, 0.5); P(aud.pop(), T_LE3, 0.5); P(aud.ding(), K("chasse"), 0.4)
    P(aud.tick(), T_LAIS, 0.5); P(aud.rainnoise(1.2), T_RINC, 0.3); P(aud.clunk(), T_SECH + 0.3, 0.4)
    P(aud.pop(), T_SENS, 0.5); P(aud.ding(), T_PLUS, 0.5); P(aud.pop(), T_Q, 0.5); P(aud.pop(), T_ECR, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_planche')
