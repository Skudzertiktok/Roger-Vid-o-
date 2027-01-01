"""Épisode court (≈ 28 s, 22 h) : « Pose cet arrosoir ! » — plante d'intérieur trop arrosée : avant d'arroser, le test du doigt :
on l'enfonce dans la terre jusqu'à la deuxième phalange ; humide = on n'arrose pas, sec = on arrose. Trop d'eau asphyxie les
racines, elles pourrissent : feuilles jaunes et molles. On attend deux ou trois jours et on refait le test.
Sources : Truffaut (« sauver une plante malade » : racines pourries, soucoupe vidée), consoGlobe (« savoir si j'arrose trop »,
test du doigt jusqu'à la 2e phalange), Futura (« vos plantes jaunissent malgré l'arrosage : le problème vient des racines »)."""
from epcore import *
from set_tv import tv_corner, env_tv
from w_plante import WORDS, VEND, M
from kit import make_K, make_talk, face, card
from PIL import ImageDraw

OFF, TAIL = 0.3, 1.2
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("oui", "ou", "non", "?"), "OUI OU NON ?"), (("Oui", "ou", "non", "?"), "OUI OU NON ?"), (("deux", "ou", "trois", "jours,"), "2 OU 3 JOURS,"),
         (("test", "du", "doigt."), "TEST DU DOIGT."), (("deuxième", "phalange."), "2E PHALANGE.")]
HL = {"POSE", "ARROSOIR !", "TROP", "BU.", "TEST DU DOIGT.", "ENFONCES", "TERRE,", "2E PHALANGE.", "HUMIDE,", "T'ARROSES", "PAS.", "SEC,", "VAS-Y.",
      "ÉTOUFFE", "RACINES,", "POURRISSENT.", "JAUNES", "MOLLES.", "2 OU 3 JOURS,", "REFAIS", "TEST.", "SAUVE", "JOURS ?", "OUI OU NON ?"}
HL |= {h.strip(",.…:;") for h in HL}
SUBS = build_subs(WORDS, MERGE)

T_TA = K("Ta"); T_FA = K("Fais"); T_TU = K("Tu"); T_ET = K("Et"); T_SI = K("Si"); T_TR = K("Trop")
T_CE = K("C'est"); T_ATT = K("Attends"); T_FR = K("Franchement"); T_BON = K("Bon"); T_OUI = K("Oui")
HOOK = ("POSE CET", "ARROSOIR !", T_TA)
CTA = ("TU ARROSAIS TOUS LES JOURS ?", "OUI OU NON ?", T_BON)

BLUE = (40, 120, 230); HOT = (232, 64, 52); GRN = (40, 160, 80); DARK = (30, 30, 40)
PX, PZ = 0.95, -1.15            # guéridon
TOP = 0.55                      # dessus du guéridon
PH = 0.26                       # hauteur du pot
SOIL = TOP + 0.03 + PH - 0.03   # surface de la terre
ROG = (0.05, 0, -0.75); CAMP = (0.3, 1.45, 2.4)
CAM_ROG = (((0.2, 1.5, 2.3), (0.15, 1.1, -1.0), 50), ((0.22, 1.5, 2.1), (0.15, 1.12, -1.0), 48))
PLANT_C = (PX, SOIL + 0.2, PZ)
_C = {}


def _m(k, f):
    if k not in _C: _C[k] = f()
    return _C[k]


def gueridon():
    def f():
        w = hexc('C9A57A')
        m = merge([cylinder(0.3, 0.03, 18, w).xf(T(PX, TOP - 0.03, PZ)), cylinder(0.025, TOP - 0.03, 8, hexc('2B2D31')).xf(T(PX, 0, PZ)),
                   cylinder(0.18, 0.02, 14, hexc('2B2D31')).xf(T(PX, 0, PZ))])
        return m
    return [(_m('gue', f), np.eye(4))]


def pot(water=1.0):
    """Pot en terre cuite, soucoupe (avec eau stagnante si water > 0), terre (plus sombre si humide)."""
    k = 'pot%d' % int(round(water * 4))
    def f():
        p = [cylinder(0.19, 0.03, 18, hexc('B85E34')).xf(T(PX, TOP, PZ)),
             cylinder(0.12, PH, 16, hexc('C46A3A'), r2=0.15).xf(T(PX, TOP + 0.03, PZ)),
             cylinder(0.155, 0.04, 16, hexc('B35C33')).xf(T(PX, TOP + 0.03 + PH - 0.04, PZ)),
             cylinder(0.145, 0.012, 16, lerp(hexc('6B4A2E'), hexc('2E1F14'), water)).xf(T(PX, SOIL - 0.006, PZ))]
        if water > 0.05:
            p.append(cylinder(0.185, 0.008, 18, hexc('6FA7D8'), emit=0.15).xf(T(PX, TOP + 0.024, PZ)))
        m = merge(p); m.bias = 0.2; return m
    return [(_m(k, f), np.eye(4))]


def plant(h):
    """Plante (h = santé : 0 feuilles jaunes et tombantes, 1 vertes et dressées)."""
    hq = round(h * 5) / 5
    def f():
        p = []
        n = 9
        for k in range(n):
            a = 2 * PI * k / n + 0.3 * (k % 2)
            L = 0.32 + 0.08 * ((k * 7) % 3)
            droop = lerp(1.25, 0.35, hq) + 0.1 * (k % 3)
            col = lerp(lerp(hexc('D9C23C'), hexc('B8A23A'), (k % 3) / 2), lerp(hexc('3E9A4E'), hexc('2F7F3E'), (k % 2)), hq)
            Mk = ch(T(PX, SOIL, PZ), Ry(a), Rx(-droop))
            p.append(cylinder(0.008, L, 5, lerp(hexc('A8973A'), hexc('3C7A35'), hq)).xf(Mk))
            p.append(sphere(1, 8, 5, col).xf(ch(Mk, T(0, L, 0), Rx(0.2), S(0.07, 0.13, 0.018))))
        m = merge(p); m.bias = 0.3; return m
    return [(_m('plant%.1f' % hq, f), np.eye(4))]


def can(M_, tilt=0.0):
    """Arrosoir vert : corps, bec, anse ; tilt incline vers l'avant (verse)."""
    def f():
        g = hexc('3FA34D')
        m = merge([cylinder(0.09, 0.2, 14, g), cylinder(0.092, 0.02, 14, g * 0.85).xf(T(0, 0.2, 0)),
                   cylinder(0.014, 0.36, 8, g).xf(ch(T(-0.06, 0.05, 0), Rz(1.0))), cylinder(0.03, 0.04, 8, g * 0.8, r2=0.02).xf(ch(T(-0.06, 0.05, 0), Rz(1.0), T(0, 0.36, 0))),
                   box(0.02, 0.2, 0.03, g * 0.9).xf(T(0.1, 0.08, 0)), box(0.12, 0.02, 0.03, g * 0.9).xf(T(0.04, 0.28, 0))])
        m.bias = 0.5; return m
    return [(_m('can', f), ch(M_, Rz(tilt)))]


def spout_tip(M_, tilt):
    tip = ch(M_, Rz(tilt), T(-0.06, 0.05, 0), Rz(1.0), T(0, 0.38, 0))
    return tip[:3, 3]


def finger(depth, x=PX + 0.06, z=PZ + 0.06):
    """Main qui enfonce l'index dans la terre (depth en m sous la surface)."""
    def f():
        m = merge([sphere(0.05, 10, 7, SKIN).xf(ch(T(0, 0.13, 0), S(1.0, 0.8, 0.9))), cylinder(0.013, 0.11, 7, SKIN).xf(T(0, 0.02, 0)),
                   sphere(0.013, 6, 4, SKIN).xf(T(0, 0.02, 0)), cylinder(0.055, 0.22, 10, SWEAT).xf(ch(T(0.0, 0.16, 0.0), Rz(-0.9)))])
        m.bias = 0.6; return m
    return [(_m('finger', f), T(x, SOIL - depth - 0.02, z))]


def water_drops(tv, t0, t1, src, dst_y, n=10):
    if not (t0 <= tv < t1): return []
    g = _m('drop', lambda: merge([sphere(0.012, 6, 4, hexc('6FB3F0'), emit=0.3)]))
    out = []
    for k in range(n):
        ph = ((tv - t0) * 2.8 + k / n) % 1.0
        out.append((g, T(src[0] - 0.03 * ph + 0.01 * math.sin(k), src[1] - (src[1] - dst_y) * ph * ph, src[2] + 0.015 * math.cos(k * 2))))
    return out


def scene(extra=()):
    return list(tv_corner()) + gueridon() + list(extra)


def rpose(tv, **kw):
    d = dict(pos=ROG, yaw=face(ROG, CAMP, 0.25), armL=(0.2, 0.1), armR=(0.2, 0.1), brow=0.2, mouth=talk(tv), t=tv); d.update(kw); return d


def inset(img, u, wet, depth_u, roots_rot=0.0, cx=540, cy=560, r=230, label=None):
    """Coupe du pot dans une pastille : terre (humide = sombre), racines (pourries = brunes), doigt qui descend à la 2e phalange."""
    if u <= 0: return
    a = int(255 * u)
    lay = Image.new('RGBA', img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(245, 240, 230, int(245 * u)), outline=(255, 255, 255, a), width=10)
    top, bot = cy - 95, cy + 150
    d.polygon([(cx - 150, top), (cx + 150, top), (cx + 115, bot), (cx - 115, bot)], fill=(196, 106, 58, a))
    soil = tuple(int(x) for x in lerp(np.array((140, 100, 62)), np.array((58, 38, 24)), wet))
    d.polygon([(cx - 135, top + 12), (cx + 135, top + 12), (cx + 104, bot - 12), (cx - 104, bot - 12)], fill=(*soil, a))
    rc = tuple(int(x) for x in lerp(np.array((236, 226, 200)), np.array((92, 60, 34)), roots_rot))
    for k in range(7):
        x0 = cx - 60 + 20 * k
        d.line([(x0, top + 20), (x0 + 18 * math.sin(k), top + 80), (x0 - 10 + 5 * k, bot - 30)], fill=(*rc, a), width=7)
    if wet > 0.5:
        for k in range(8):
            x = cx - 90 + 26 * k; y = top + 50 + 60 * ((k * 3) % 3)
            d.ellipse([x - 8, y - 11, x + 8, y + 8], fill=(90, 170, 240, a))
    if depth_u > 0:
        fy = top + 12 + 70 * depth_u
        d.rounded_rectangle([cx - 14, top - 150, cx + 14, fy], radius=14, fill=(236, 178, 140, a), outline=(120, 70, 40, a), width=4)
        for k in (1, 2):
            yk = fy - 35 * k
            d.line([(cx - 12, yk), (cx + 12, yk)], fill=(150, 90, 60, a), width=4)
        if depth_u > 0.95:
            d.line([(cx + 40, top + 12), (cx + 40, fy)], fill=(255, 210, 31, a), width=8)
            d.line([(cx + 28, top + 12), (cx + 52, top + 12)], fill=(255, 210, 31, a), width=8)
            d.line([(cx + 28, fy), (cx + 52, fy)], fill=(255, 210, 31, a), width=8)
    img.alpha_composite(lay)
    if label:
        ov.paste(img, ov.pill(label[0], 50, label[1]), cx, cy + r + 10, scale=ov.pop(u, 0.2))


# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : l'arrosoir verse encore et encore, la soucoupe déborde déjà."""
    tilt = 0.55 + 0.1 * math.sin(tv * 6)
    Mc = T(PX + 0.28, SOIL + 0.12, PZ + 0.02)
    tip = spout_tip(Mc, tilt)
    items = scene(pot(1.0) + plant(0.35) + can(Mc, tilt) + water_drops(tv, 0.0, T_TA + 0.3, tip, SOIL))
    cam = cam_lerp(((PX - 0.1, 1.35, PZ + 2.3), (PX + 0.05, SOIL + 0.1, PZ), 46), ((PX - 0.08, 1.3, PZ + 2.0), (PX + 0.05, SOIL + 0.1, PZ), 44), ease(at(tv, 0, T_TA)))
    def post(img, cam):
        if tv > 0.3:
            x, y = proj(cam, (PX, TOP + 0.03, PZ + 0.18)); ov.ring(img, x, y, 170, 80, at(tv, 0.3, 0.7), HOT, 10)
            ov.paste(img, ov.pill("ENCORE DE L'EAU ?", 56, HOT), W / 2, 1560, scale=ov.pop(tv - 0.5))
    return items, cam, env_tv(), post


def S2(tv):
    """Ta plante a peut-être déjà trop bu : feuilles jaunes qui tombent, eau qui stagne dans la soucoupe (la caméra tourne)."""
    items = scene(pot(1.0) + plant(0.2))
    a = 0.5 * at(tv, T_TA, T_FA) - 0.25
    cv0 = ((PX + 1.9 * math.sin(a), 1.3, PZ + 1.9 * math.cos(a)), (PX, SOIL + 0.1, PZ), 44)
    cam = cam_lerp(cv0, cv0, 0.0)
    def post(img, cam):
        tb = K("bu") - 0.3
        if tv >= tb: ov.paste(img, ov.pill("ELLE A DÉJÀ TROP BU", 58, HOT), W / 2, 1560, scale=ov.pop(tv - tb))
    return items, cam, env_tv(), post


def S3(tv):
    """Roger lève l'index : le test du doigt."""
    up = at(tv, T_FA, T_FA + 0.4)
    items = scene(pot(1.0) + plant(0.2)) + rog(**rpose(tv, armR=(0.3 + 2.0 * up, 0.3), elbowR=0.4, brow=0.6))[0]
    cam = cam_lerp(*CAM_ROG, at(tv, T_FA, T_TU))
    def post(img, cam):
        ov.paste(img, ov.text_img("LE TEST DU DOIGT", 100, ov.YEL), W / 2, 300, scale=ov.pop(tv - T_FA - 0.1, 0.2))
    return items, cam, env_tv(), post


def S4(tv):
    """Tu l'enfonces dans la terre jusqu'à la 2e phalange (3D + coupe en pastille)."""
    dpt = ease(at(tv, T_TU + 0.2, K("phalange") + 0.2))
    items = scene(pot(1.0) + plant(0.2) + finger(0.045 * dpt))
    cam = cam_lerp(((PX + 0.1, 1.35, PZ + 1.5), (PX + 0.03, SOIL - 0.05, PZ), 44), ((PX + 0.09, 1.3, PZ + 1.3), (PX + 0.04, SOIL - 0.05, PZ), 42), at(tv, T_TU, T_ET))
    def post(img, cam):
        inset(img, at(tv, T_TU + 0.1, T_TU + 0.4), 0.0, dpt)
        tp = K("phalange") - 0.3
        if tv >= tp: ov.paste(img, ov.pill("JUSQU'À LA 2E PHALANGE", 54, ov.ORANGE), W / 2, 1560, scale=ov.pop(tv - tp))
    return items, cam, env_tv(), post


def S5(tv):
    """Et là, regarde : si c'est humide, t'arroses pas (terre sombre + gouttes dans la coupe, arrosoir barré)."""
    items = scene(pot(1.0) + plant(0.2) + finger(0.045))
    cam = cam_lerp(((PX + 0.09, 1.3, PZ + 1.3), (PX + 0.04, SOIL - 0.05, PZ), 42), ((PX + 0.08, 1.28, PZ + 1.2), (PX + 0.04, SOIL - 0.05, PZ), 40), at(tv, T_ET, T_SI))
    def post(img, cam):
        th = K("humide") - 0.3
        inset(img, 1.0, at(tv, th, th + 0.4), 1.0, label=("HUMIDE", BLUE) if tv >= th else None)
        tp = K("pas") - 0.3
        if tv >= tp:
            ov.paste(img, ov.pill("= T'ARROSES PAS", 62, HOT), W / 2, 1560, scale=ov.pop(tv - tp))
            ov.paste(img, ov.cross_icon(70), W / 2 + 260, 560, scale=ov.pop(tv - tp))
    return items, cam, env_tv(), post


def S6(tv):
    """Si c'est sec, vas-y : terre claire, petit arrosage."""
    tilt = 0.5 * ease(at(tv, K("vas-y") - 0.3, K("vas-y") + 0.2))
    Mc = T(PX + 0.28, SOIL + 0.12, PZ + 0.02)
    items = scene(pot(0.0) + plant(0.6) + can(Mc, tilt) + (water_drops(tv, K("vas-y"), T_TR, spout_tip(Mc, tilt), SOIL, 6) if tilt > 0.3 else []))
    cam = cam_lerp(((PX + 0.0, 1.3, PZ + 2.1), (PX + 0.08, SOIL, PZ), 46), ((PX + 0.0, 1.28, PZ + 1.95), (PX + 0.08, SOIL, PZ), 45), at(tv, T_SI, T_TR))
    def post(img, cam):
        inset(img, 1.0, 0.0, 0.0, label=("SEC", ov.ORANGE))
        tv_ = K("vas-y") - 0.3
        if tv >= tv_:
            ov.paste(img, ov.pill("= VAS-Y, ARROSE", 62, GRN), W / 2, 1560, scale=ov.pop(tv - tv_))
            ov.paste(img, ov.check_icon(70), W / 2 + 260, 560, scale=ov.pop(tv - tv_))
    return items, cam, env_tv(), post


def S7(tv):
    """Trop d'eau, ça étouffe les racines, elles pourrissent (coupe en grand : racines qui brunissent dans la terre détrempée)."""
    items = scene(pot(1.0) + plant(0.2))
    cam = cam_lerp(((PX - 0.5, 1.45, PZ + 2.2), (PX, SOIL + 0.2, PZ), 44), ((PX - 0.45, 1.4, PZ + 2.05), (PX, SOIL + 0.2, PZ), 44), at(tv, T_TR, T_CE))
    def post(img, cam):
        rot = at(tv, K("pourrissent") - 0.4, K("pourrissent") + 0.4)
        inset(img, at(tv, T_TR, T_TR + 0.3), 1.0, 0.0, roots_rot=rot, cx=540, cy=760, r=300)
        te = K("étouffe") - 0.3
        if tv >= te: ov.paste(img, ov.pill("LES RACINES ÉTOUFFENT", 56, HOT), W / 2, 1300, scale=ov.pop(tv - te))
        tp = K("pourrissent") - 0.3
        if tv >= tp: ov.paste(img, ov.pill("ELLES POURRISSENT", 60, DARK), W / 2, 1430, scale=ov.pop(tv - tp))
    return items, cam, env_tv(), post


def S8(tv):
    """C'est ça, les feuilles jaunes et molles (gros plan, cercles rouges)."""
    items = scene(pot(1.0) + plant(0.0))
    cam = cam_lerp(((PX + 0.3, 1.2, PZ + 1.4), (PX, SOIL + 0.08, PZ), 44), ((PX + 0.28, 1.18, PZ + 1.25), (PX, SOIL + 0.08, PZ), 42), at(tv, T_CE, T_ATT))
    def post(img, cam):
        tj = K("jaunes") - 0.3
        if tv >= tj:
            for k, a in enumerate((0.3, 2.4, 4.4)):
                x, y = proj(cam, (PX + 0.28 * math.sin(a), SOIL + 0.05, PZ + 0.28 * math.cos(a)))
                ov.ring(img, x, y, 110, 90, at(tv, tj + 0.12 * k, tj + 0.35 + 0.12 * k), HOT, 10)
            ov.paste(img, ov.pill("JAUNES ET MOLLES", 62, HOT), W / 2, 1560, scale=ov.pop(tv - tj))
    return items, cam, env_tv(), post


def S9(tv):
    """Attends deux ou trois jours et refais le test : la plante se redresse et reverdit (preuve nette, tenue)."""
    h = ease(at(tv, T_ATT + 0.3, T_FR - 0.4))
    items = scene(pot(1.0 - h) + plant(h))
    a = 0.4 * at(tv, T_ATT, T_FR) - 0.2
    cv = ((PX + 1.9 * math.sin(a), 1.3, PZ + 1.9 * math.cos(a)), (PX, SOIL + 0.12, PZ), 44)
    cam = cam_lerp(cv, cv, 0.0)
    def post(img, cam):
        ov.paste(img, ov.pill("ATTENDS 2 OU 3 JOURS", 58, BLUE), W / 2, 1430, scale=ov.pop(tv - T_ATT))
        tr = K("refais") - 0.3
        if tv >= tr: ov.paste(img, ov.pill("ET REFAIS LE TEST", 58, ov.ORANGE), W / 2, 1560, scale=ov.pop(tv - tr))
        if h > 0.9:
            x, y = proj(cam, (PX, SOIL + 0.5, PZ)); ov.paste(img, ov.check_icon(70), x + 170, y, scale=ov.pop((h - 0.9) * 2))
    return items, cam, env_tv(), post


def S10(tv):
    """Franchement, ça sauve plein de plantes (Roger à côté de la plante en forme)."""
    items = scene(pot(0.0) + plant(1.0)) + rog(**rpose(tv, armR=(0.5, 1.2), elbowR=0.6, brow=0.45))[0]
    cam = cam_lerp(*CAM_ROG, at(tv, T_FR, T_BON))
    def post(img, cam):
        ts = K("sauve") - 0.2
        if tv >= ts: ov.paste(img, ov.pill("ÇA SAUVE PLEIN DE PLANTES", 54, GRN), W / 2, 1500, scale=ov.pop(tv - ts))
    return items, cam, env_tv(), post


def S11(tv):
    up = 0.3 + 1.9 * at(tv, T_OUI - 0.3, T_OUI + 0.1)
    items = scene(pot(0.0) + plant(1.0)) + rog(**rpose(tv, armR=(up, 0.1), armL=(0.3, 0.9), elbowL=1.5, brow=0.35,
                                                       mouth=max(talk(tv), 0.25) if tv < VEND else 0.5, blush=1.0 if tv > VEND else 0.0))[0]
    cam = cam_lerp(((0.2, 1.5, 2.2), (0.15, 1.12, -1.0), 48), ((0.2, 1.5, 2.0), (0.15, 1.14, -1.0), 46), at(tv, T_BON, VEND + TAIL))
    def post(img, cam):
        if tv >= T_OUI - 0.2:
            card(img, [("OUI", "", GRN), ("NON", "", HOT)], at(tv, T_OUI - 0.2, T_OUI + 0.6), 540, 1620, 600, None, hl=None, fs=60)
    return items, cam, env_tv(), post


def sub_y(tv):
    if tv >= T_BON or T_FA <= tv < T_TU or T_FR <= tv < T_BON: return 1080
    if T_TR <= tv < T_CE: return 1180
    return 1300


SHOTS = [(T_TA, S1), (T_FA, S2), (T_TU, S3), (T_ET, S4), (T_SI, S5), (T_TR, S6), (T_CE, S7), (T_ATT, S8), (T_FR, S9), (T_BON, S10), (99, S11)]


def sfx(P_):
    P_(aud.hiss(max(0.6, T_TA)), 0.0, 0.3)
    P_(aud.pop(), K("bu") - 0.3, 0.4); P_(aud.ding(), T_FA + 0.2, 0.45)
    P_(aud.pop(), K("phalange") - 0.3, 0.4)
    P_(aud.pop(), K("humide") - 0.3, 0.4); P_(aud.clunk(), K("pas") - 0.3, 0.5)
    P_(aud.ding(), K("vas-y") - 0.3, 0.45); P_(aud.hiss(0.8), K("vas-y"), 0.2)
    P_(aud.pop(), K("étouffe") - 0.3, 0.4); P_(aud.clunk(), K("pourrissent") - 0.3, 0.5)
    P_(aud.pop(), K("jaunes") - 0.3, 0.45)
    P_(aud.pop(), T_ATT, 0.4); P_(aud.ding(), T_FR - 0.4, 0.6)
    P_(aud.pop(), K("sauve"), 0.45)
    P_(aud.pop(), T_BON, 0.5); P_(aud.pop(), T_OUI, 0.5); P_(aud.pop(), VEND + 0.2, 0.6)


if __name__ == '__main__':
    main('ep_plante')
