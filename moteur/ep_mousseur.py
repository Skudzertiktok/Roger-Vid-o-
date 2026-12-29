"""Épisode court (≈ 27 s, 22 h) : « Arrête de laisser couler ton robinet à fond ! » — un mousseur (embout à quelques euros qui
mélange de l'air à l'eau) ; test du seau : 10 s sans mousseur ≈ 2 L (12 L/min), 10 s avec ≈ 1 L (6 L/min) ; jet aussi doux,
deux fois moins d'eau ; il se visse à la main au bout du robinet.
Sources : Leroy Merlin (« choisir son mousseur » : 12 L/min en moyenne pour un robinet classique, 5 à 8 L/min avec mousseur), ADEME
via Selectra (débit réduit de 30 à 50 % sans perte de confort), guides éco-gestes (mesure : 10 s dans un récipient, × 6 = débit/min)."""
from epcore import *
from set_cuisine import kitchen, env_kitchen, bucket, SX, SZ, TOP, BY, ZB
from w_mousseur import WORDS, VEND, M
from kit import make_K, make_talk, face, card

OFF, TAIL = 0.3, 1.2
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("oui", "ou", "non", "?"), "OUI OU NON ?"), (("à", "fond", "!"), "À FOND !"), (("deux", "litres."), "2 LITRES."),
         (("un", "litre."), "1 LITRE."), (("Dix", "secondes"), "10 SECONDES"), (("deux", "fois", "moins."), "2 FOIS MOINS."), (("deux", "fois", "moins"), "2 FOIS MOINS")]
HL = {"ARRÊTE", "COULER", "À FOND !", "MOUSSEUR.", "EMBOUT", "EUROS,", "L'AIR", "SEAU.", "10 SECONDES", "2 LITRES.", "1 LITRE.", "DOUX,",
      "2 FOIS MOINS.", "2 FOIS MOINS", "D'EAU.", "VISSE", "MAIN,", "MOUSSEUR ?", "OUI OU NON ?"}
SUBS = build_subs(WORDS, MERGE)

T_VISSE = K("Visse"); T_UN = K("Un"); T_ET = K("Et"); T_DIX1 = K("Dix"); T_DIX2 = K("Dix", 2); T_LE = K("Et", 2); T_IL = K("Il")
T_BON = K("Bon"); T_OUI = K("Oui")
HOOK = ("ARRÊTE DE LAISSER", "COULER À FOND !", T_VISSE)
CTA = ("TON ROBINET A", "UN MOUSSEUR ?", T_BON)

HOT = (232, 64, 52); GRN = (40, 160, 80); DARK = (30, 30, 40); BLUE = (40, 120, 230)
SPOUT = np.array((SX, TOP + 0.33, SZ - 0.05))
BK = (SX, BY, SZ - 0.04)                 # seau posé dans l'évier
BK_TOP = BY + 0.2
ROG = (0.75, 0, -0.05); CAMP = (0.5, 1.5, 2.5)
CAM_ROG = (((0.75, 1.5, 2.5), (0.92, 1.12, -0.1), 46), ((0.77, 1.5, 2.2), (0.92, 1.15, -0.1), 44))
CAM_S = ((SX + 0.45, 1.35, SZ + 1.05), (SX, 1.0, SZ - 0.05), 42)      # évier + robinet
CAM_S2 = ((SX + 0.38, 1.32, SZ + 0.9), (SX, 1.0, SZ - 0.05), 40)
CAM_T = ((SX + 0.22, 1.3, SZ + 0.55), (SX, 1.18, SZ - 0.06), 40)       # bout du robinet
CX, CY = 6.0, 1.0
ENV_CUT = dict(bg=(0.86, 0.9, 0.95), sun=(0.2, 0.6, 0.8), sun_col=(0.5, 0.5, 0.5), sky_amb=(0.62, 0.62, 0.66), gnd_amb=(0.5, 0.5, 0.5),
               points=[], shadow=0.0, shadow_col=(0.2, 0.2, 0.2), shadow_box=(5, 7, -1, 1))
_C = {}


def _m(k, f, bias=0.0):
    if k not in _C:
        m = f()
        if bias: m.bias = bias
        _C[k] = m
    return _C[k]


def env():
    return env_kitchen()


def aerator(M):
    """Mousseur : bague chromée + grille ; origine = haut (se visse sous le bec), corps vers -y."""
    def f():
        return merge([cylinder(0.021, 0.026, 14, hexc('DDE2E6')).xf(T(0, -0.026, 0)), cylinder(0.022, 0.006, 14, hexc('B9C0C6')).xf(T(0, -0.012, 0)),
                      cylinder(0.016, 0.002, 12, hexc('5A6470')).xf(T(0, -0.0275, 0))] +
                     [cylinder(0.0025, 0.002, 6, hexc('E8EEF2')).xf(T(0.009 * math.cos(a), -0.0285, 0.009 * math.sin(a))) for a in np.linspace(0, 2 * PI, 7)[:-1]])
    return [(_m('aer', f, 0.004), M)]


def stream(tv, foamy, power=1.0, floor=BY + 0.01):
    """Jet d'eau du bec jusqu'au fond (ou au niveau du seau) ; foamy = jet aéré (blanc, plus fin, perles d'air)."""
    top = SPOUT[1] - (0.03 if foamy else 0.0)
    h = top - floor
    if h <= 0.01:
        return []
    k = 'jf' if foamy else 'jc'
    r = 0.01 if foamy else 0.013 * power
    col = hexc('EAF4FA') if foamy else hexc('7FB9E6')
    m = _m(k + '%d' % int(power * 10), lambda: cylinder(r, 1.0, 10, col, emit=0.45, cast=False))
    out = [(m, ch(T(SPOUT[0], floor, SPOUT[2]), S(1, h, 1)))]
    rng = np.random.default_rng(3)
    bub = _m('bub', lambda: sphere(0.0045, 5, 4, hexc('FFFFFF'), emit=0.6, cast=False))
    spl = _m('spl', lambda: sphere(0.006, 5, 4, hexc('A8D2F0'), emit=0.5, cast=False))
    if foamy:
        for i in range(14):
            v = ((tv * 1.6 + i / 14) % 1.0)
            out.append((bub, T(SPOUT[0] + rng.uniform(-0.006, 0.006), top - h * v, SPOUT[2] + rng.uniform(-0.006, 0.006))))
    for i in range(10 if not foamy else 4):          # éclaboussures au point d'impact
        a = rng.uniform(0, 2 * PI); ph = (tv * 2.5 + i / 10) % 1.0
        rr = (0.07 if not foamy else 0.03) * ph * power
        out.append((spl, T(SPOUT[0] + rr * math.cos(a), floor + 0.05 * math.sin(PI * ph) * (1.0 if not foamy else 0.4), SPOUT[2] + rr * math.sin(a))))
    return out


def bucket_water(level):
    if level <= 0.01:
        return []
    m = _m('bw', lambda: cylinder(0.125, 0.004, 16, hexc('6FB0E2'), emit=0.25, cast=False))
    r = 0.12 + 0.025 * level
    return [(m, ch(T(BK[0], BY + 0.01 + 0.17 * level, BK[2]), S(r / 0.125, 1, r / 0.125)))]


def hand(M):
    def f():
        return merge([sphere(0.042, 8, 6, SKIN).xf(S(1.0, 0.8, 1.1)), sphere(0.018, 6, 4, SKIN).xf(T(0.04, 0.01, -0.01)),
                      cylinder(0.034, 0.2, 10, SWEAT).xf(ch(T(0, 0, 0.03), Rx(PI / 2)))])
    return [(_m('hand', f), M)]


LEVER = np.array((SX + 0.06, TOP + 0.11, SZ - 0.3))


def rpose(tv, **kw):
    d = dict(pos=ROG, yaw=face(ROG, CAMP, -0.1), armL=(0.2, 0.1), armR=(0.2, 0.1), brow=0.2, mouth=talk(tv), t=tv); d.update(kw); return d


def base(extra=()):
    return list(kitchen()) + list(extra)


def chrono_gauge(img, tv, t0, t1, lv_max, litres):
    u = at(tv, t0 + 0.1, t1 - 0.3)
    ov.gauge(img, 90, 620, 120, 420, u * lv_max, "SEAU", f"{litres * u:.1f} L".replace('.', ','), BLUE)
    ov.paste(img, ov.pill(f"{int(round(10 * u)):d} s", 64, DARK), 150, 1210, scale=ov.pop(tv - t0))


# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : le robinet ouvert à fond, le jet tape fort dans l'évier ; la main pousse le levier."""
    items = base(stream(tv, False, 1.5))
    cam = cam_lerp(((SX + 0.55, 1.4, SZ + 1.3), (SX, 1.0, SZ - 0.05), 44), CAM_S, ease(at(tv, 0, T_VISSE)))
    def post(img, cam):
        if tv > 0.5:
            x, y = proj(cam, (SPOUT[0], (SPOUT[1] + BY) / 2, SPOUT[2])); ov.ring(img, x, y, 160, 300, at(tv, 0.5, 0.9), HOT)
    return items, cam, env(), post


def S2(tv):
    """Roger montre le mousseur."""
    up = 0.3 + 1.4 * ease(at(tv, T_VISSE - 0.1, T_VISSE + 0.4))
    p, anc = rog(**rpose(tv, armR=(up, 0.5), elbowR=0.9, brow=0.45))
    items = base() + p + aerator(ch(anc['handR'], T(0, 0.14, 0.08), S(4.0)))
    cam = cam_lerp(*CAM_ROG, at(tv, T_VISSE, T_UN))
    def post(img, cam):
        k = K("mousseur.") if False else K("mousseur")
        if tv >= k - 0.1:
            ov.paste(img, ov.pill("UN MOUSSEUR", 64, GRN), W / 2, 300, scale=ov.pop(tv - k + 0.1))
    return items, cam, env(), post


def S3(tv):
    """Gros plan : le mousseur, l'air qui entre par les côtés et se mélange à l'eau."""
    ang = tv * 0.8
    items = [(_m('bgcut', lambda: box(2.4, 2.0, 0.02, hexc('E6EEF4'), cast=False)), T(CX, CY - 1.0, -0.4))]
    items += aerator(ch(T(CX, CY + 0.12, 0), Rx(0.35), Ry(ang), S(7.0)))
    rng = np.random.default_rng(8)
    bub = _m('bub2', lambda: sphere(0.012, 6, 4, hexc('FFFFFF'), emit=0.5, cast=False))
    dr = _m('dr2', lambda: sphere(0.014, 6, 4, hexc('5FA8E8'), emit=0.4, cast=False))
    for i in range(16):
        v = (tv * 0.9 + i / 16) % 1.0; s = 1 if i % 2 else -1
        items.append((bub, T(CX + s * (0.35 - 0.33 * v), CY - 0.02 + rng.uniform(-0.03, 0.03), 0.05)))
        items.append((dr, T(CX + rng.uniform(-0.05, 0.05), CY - 0.12 - 0.4 * v, 0.06)))
    cam = cam_lerp(((CX, CY, 1.6), (CX, CY - 0.02, 0), 34), ((CX, CY, 1.4), (CX, CY - 0.02, 0), 32), at(tv, T_UN, T_ET))
    def post(img, cam):
        ke = K("euros,") if False else K("euros")
        if tv >= ke - 0.2:
            ov.paste(img, ov.pill("QUELQUES EUROS", 58, DARK), W / 2, 300, scale=ov.pop(tv - ke + 0.2))
        ka = K("l'air") if True else 0
        if tv >= ka - 0.1:
            ov.paste(img, ov.pill("AIR + EAU", 66, ov.ORANGE), W / 2, 1480, scale=ov.pop(tv - ka + 0.1))
            for s in (-1, 1):
                x0, y0 = proj(cam, (CX + s * 0.38, CY - 0.02, 0.05)); x1, y1 = proj(cam, (CX + s * 0.1, CY - 0.02, 0.05))
                ov.arrow(img, [(x0, y0), (x1, y1)], at(tv, ka - 0.1, ka + 0.3), ov.WHITE)
    return items, cam, ENV_CUT, post


def S4(tv):
    """Le test du seau : le seau arrive sous le robinet."""
    u = ease(at(tv, T_ET, T_ET + 0.8))
    items = base(bucket((BK[0] + 0.5 * (1 - u), BK[1] + 0.25 * (1 - u), BK[2])))
    cam = cam_lerp(CAM_S, CAM_S2, at(tv, T_ET, T_DIX1))
    def post(img, cam):
        ks = K("seau") - 0.2
        if tv >= ks:
            ov.paste(img, ov.pill("LE TEST DU SEAU", 62, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - ks))
    return items, cam, env(), post


def S5(tv):
    """10 s sans mousseur : deux litres."""
    lv = at(tv, T_DIX1 + 0.1, T_DIX2 - 0.3)
    items = base(bucket(BK) + bucket_water(lv) + stream(tv, False, 1.0, floor=BY + 0.01 + 0.17 * lv))
    cam = cam_lerp(CAM_S2, CAM_S, at(tv, T_DIX1, T_DIX2))
    def post(img, cam):
        ov.paste(img, ov.pill("SANS MOUSSEUR", 60, HOT), W / 2, 300, scale=ov.pop(tv - T_DIX1))
        chrono_gauge(img, tv, T_DIX1, T_DIX2, 1.0, 2.0)
    return items, cam, env(), post


def S6(tv):
    """10 s avec : à peine un litre ; le mousseur est au bout du bec."""
    lv = 0.5 * at(tv, T_DIX2 + 0.1, T_LE - 0.3)
    items = base(bucket(BK) + bucket_water(lv) + aerator(T(*SPOUT)) + stream(tv, True, 1.0, floor=BY + 0.01 + 0.17 * lv))
    cam = cam_lerp(CAM_S, CAM_S2, at(tv, T_DIX2, T_LE))
    def post(img, cam):
        ov.paste(img, ov.pill("AVEC MOUSSEUR", 60, GRN), W / 2, 300, scale=ov.pop(tv - T_DIX2))
        u = at(tv, T_DIX2 + 0.1, T_LE - 0.3)
        ov.gauge(img, 90, 620, 120, 420, 0.5 * u, "SEAU", f"{1.0 * u:.1f} L".replace('.', ','), (110, 200, 120))
        ov.paste(img, ov.pill(f"{int(round(10 * u)):d} s", 64, DARK), 150, 1210, scale=ov.pop(tv - T_DIX2))
        ov.paste(img, ov.text_img("2 L", 64, ov.WHITE), 440, 700, scale=ov.pop(tv - T_DIX2 - 0.2))
        ov.paste(img, ov.pill("AVANT : SANS", 36, HOT), 440, 620, scale=ov.pop(tv - T_DIX2 - 0.2))
    return items, cam, env(), post


def S7(tv):
    """Le jet est aussi doux, mais deux fois moins d'eau (gros plan du jet aéré + carte)."""
    items = base(bucket(BK) + bucket_water(0.5) + aerator(T(*SPOUT)) + stream(tv, True, 1.0, floor=BY + 0.01 + 0.085))
    cam = cam_lerp(CAM_T, ((SX + 0.2, 1.22, SZ + 0.5), (SX, 1.1, SZ - 0.06), 40), at(tv, T_LE, T_IL))
    def post(img, cam):
        kd = K("doux") - 0.1
        if tv >= kd:
            ov.paste(img, ov.pill("AUSSI DOUX", 60, DARK), W / 2, 300, scale=ov.pop(tv - kd))
        km = K("fois") - 0.3
        if tv >= km:
            card(img, [("SANS", "12 L/min", HOT), ("AVEC", "6 L/min", GRN)], at(tv, km, km + 0.6), 540, 1380, 760, None, hl=1, fs=58)
            ov.paste(img, ov.text_img("÷ 2", 150, ov.YEL), W / 2, 1640, scale=ov.pop(tv - km - 0.4, 0.2))
    return items, cam, env(), post


def S8(tv):
    """Il se visse à la main, au bout du robinet."""
    u = ease(at(tv, T_IL, T_BON - 0.3))
    ang = 6.0 * u
    Ma = ch(T(SPOUT[0], SPOUT[1] - 0.03 * (1 - u), SPOUT[2]), Ry(ang))
    Mh = ch(T(SPOUT[0] + 0.03, SPOUT[1] - 0.05 - 0.03 * (1 - u), SPOUT[2] - 0.03), Ry(PI + 0.3 * math.sin(ang)), Rz(-0.3))
    items = base(aerator(Ma) + hand(Mh))
    cam = cam_lerp(CAM_T, ((SX + 0.18, 1.27, SZ + 0.45), (SX, 1.2, SZ - 0.06), 38), at(tv, T_IL, T_BON))
    def post(img, cam):
        ov.paste(img, ov.pill("À LA MAIN, SANS OUTIL", 56, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_IL))
        x, y = proj(cam, tuple(SPOUT + (0, -0.02, 0)))
        ov.arrow(img, [(x - 130, y + 90), (x - 40, y + 20)], at(tv, T_IL, T_IL + 0.4), ov.YEL)
        kr = K("robinet.") if False else K("robinet", 2)
        if tv >= kr:
            ov.paste(img, ov.check_icon(80), W / 2, 1480, scale=ov.pop(tv - kr))
    return items, cam, env(), post


def S9(tv):
    """Question finale."""
    up = 0.3 + 1.9 * at(tv, T_OUI - 0.3, T_OUI + 0.1)
    items = base() + rog(**rpose(tv, armR=(up, 0.1), armL=(0.3, 0.9), elbowL=1.5, brow=0.35,
                                 mouth=max(talk(tv), 0.25) if tv < VEND else 0.5, blush=1.0 if tv > VEND else 0.0))[0]
    cam = cam_lerp(((0.6, 1.5, 2.6), (0.72, 1.45, -0.1), 46), ((0.6, 1.5, 2.35), (0.72, 1.45, -0.1), 44), at(tv, T_BON, VEND + TAIL))
    def post(img, cam):
        if tv >= T_OUI - 0.2:
            card(img, [("OUI", "", GRN), ("NON", "", HOT)], at(tv, T_OUI - 0.2, T_OUI + 0.6), 540, 1620, 600, None, hl=None, fs=60)
    return items, cam, env(), post


def sub_y(tv):
    if T_VISSE <= tv < T_UN or tv >= T_BON:
        return 1080
    if T_LE + 0.0 <= tv < T_IL:
        return 1080
    return 1320


SHOTS = [(T_VISSE, S1), (T_UN, S2), (T_ET, S3), (T_DIX1, S4), (T_DIX2, S5), (T_LE, S6), (T_IL, S7), (T_BON, S8), (99, S9)]


def sfx(P):
    P(aud.rainnoise(T_VISSE + 0.3) * 0.6, -0.3, 0.45)
    P(aud.pop(), T_VISSE, 0.5); P(aud.ding(), K("mousseur"), 0.3)
    P(aud.pop(), T_UN, 0.4); P(aud.plink(), K("l'air"), 0.4)
    P(aud.clunk(), T_ET + 0.8, 0.4); P(aud.pop(), K("seau"), 0.4)
    P(aud.rainnoise(T_DIX2 - T_DIX1) * 0.5, T_DIX1, 0.35)
    for k in range(8): P(aud.tick(), T_DIX1 + 0.1 + 0.3 * k, 0.35)
    P(aud.ding(), K("litres"), 0.4)
    P(aud.hiss(T_LE - T_DIX2) * 0.6, T_DIX2, 0.3)
    for k in range(8): P(aud.tick(), T_DIX2 + 0.1 + 0.3 * k, 0.35)
    P(aud.ding(), K("litre"), 0.5)
    P(aud.pop(), K("fois") - 0.3, 0.5); P(aud.ding(), K("moins"), 0.5)
    for k in range(4): P(aud.tick(), T_IL + 0.2 + 0.25 * k, 0.4)
    P(aud.ding(), K("robinet", 2), 0.4)
    P(aud.pop(), T_BON, 0.5); P(aud.pop(), T_OUI, 0.5); P(aud.pop(), VEND + 0.2, 0.6)


if __name__ == '__main__':
    main('ep_mousseur')
