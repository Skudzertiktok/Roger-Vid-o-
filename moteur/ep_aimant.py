"""Épisode court (≈ 28 s, 12 h) : « Arrête de taper au hasard sur ton mur ! » — trouver le montant derrière le placo avec un aimant :
on fait glisser un aimant puissant à plat sur la plaque ; il colle sur la tête d'une vis ; un peu plus bas, il recolle pile en dessous :
les vis sont alignées sur le montant (ossature métallique), en général tous les 60 cm (entraxe maximal 60 cm pour une cloison BA13,
DTU 25.41 ; 40 cm si la cloison est carrelée). Un trait au crayon et on sait où visser.
Sources : Placo (« L'Intégrale Placo », cloisons Placostil : montants à 0,60 m d'entraxe), Castorama / Bricomarché (montage de
cloison sur ossature métallique), astuce de l'aimant courante dans les guides de bricolage."""
from epcore import *
from set_bed import bedroom, outside, sashes, env_bed, ZW
from w_aimant import WORDS, VEND, M
from kit import make_K, make_talk, face, card
from PIL import ImageDraw

OFF, TAIL = 0.3, 1.2
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("oui", "ou", "non", "?"), "OUI OU NON ?"), (("Oui", "ou", "non", "?"), "OUI OU NON ?"), (("soixante", "centimètres."), "60 CM."),
         (("zéro", "euro,"), "0 €"), (("y'a",), "Y'A")]
HL = {"ARRÊTE", "HASARD", "MUR !", "AIMANT,", "AIMANT.", "GLISSER", "PLAT", "PLACO,", "CLAC,", "COLLE !", "VIS.", "RECOLLE,", "DESSOUS.",
      "ALIGNÉES", "MONTANT,", "60 CM.", "TRAIT", "CRAYON,", "MONTANT.", "0 €", "ZÉRO", "TROU", "HASARD ?", "OUI OU NON ?"}
SUBS = build_subs(WORDS, MERGE)

T_PR = K("Prends"); T_TU = K("Tu"); T_ET = K("Et"); T_DER = K("Derrière"); T_DESC = K("descends") - 0.15
T_LES = K("Les"); T_TR = K("traces") - 0.1; T_FR = K("Franchement"); T_BON = K("Bon"); T_OUI = K("Oui")
HOOK = ("ARRÊTE DE TAPER", "AU HASARD !", T_PR)
CTA = ("TU TAPAIS AU HASARD ?", "OUI OU NON ?", T_BON)

BLUE = (40, 120, 230); HOT = (232, 64, 52); GRN = (40, 160, 80); DARK = (30, 30, 40)
FZ = ZW + 0.05                       # face du mur
MX = 2.05                            # montant trouvé
MX2 = MX + 0.6                       # montant suivant (60 cm)
SCR = [0.65, 0.95, 1.25, 1.55, 1.85]  # vis du montant (sous la peinture)
Y1, Y2 = 1.55, 1.25                  # vis trouvées : 1re, puis pile en dessous
ROG = (0.95, 0, -1.55); CAMP = (0.9, 1.5, 1.6)
CAM_WALL = ((MX - 0.05, 1.45, FZ + 1.1), (MX - 0.05, 1.4, FZ), 46)
CAM_ROG = ((CAMP, (1.2, 1.15, -2.0), 50), ((0.95, 1.5, 1.15), (1.2, 1.2, -2.0), 48))
_C = {}


def _m(k, f):
    if k not in _C: _C[k] = f()
    return _C[k]


def magnet_mesh():
    """Aimant en U rouge à bouts gris, à plat contre le mur (dans le plan xy), fond du U en haut."""
    def f():
        red = hexc('D8322B'); st = hexc('C9CDD3'); d = 0.022
        p = [box(0.095, 0.028, d, red).xf(T(0, 0.045, 0)),
             box(0.028, 0.065, d, red).xf(T(-0.034, -0.02, 0)), box(0.028, 0.065, d, red).xf(T(0.034, -0.02, 0)),
             box(0.028, 0.024, d, st).xf(T(-0.034, -0.044, 0)), box(0.028, 0.024, d, st).xf(T(0.034, -0.044, 0))]
        m = merge(p); m.bias = 0.3; return m
    return _m('mag', f)


def hand_mesh():
    """Main (poing) et manche jaune qui part vers le bas à droite, vers la caméra."""
    def f():
        m = merge([sphere(0.042, 10, 7, SKIN).xf(S(1.0, 0.95, 0.8)), sphere(0.017, 6, 4, SKIN).xf(T(-0.03, 0.02, 0.0)),
                   cylinder(0.046, 0.2, 10, SWEAT).xf(ch(T(0.02, -0.03, 0.01), Rz(-2.5), Rx(0.6))), cylinder(0.05, 0.03, 10, SWEAT * 0.88).xf(ch(T(0.02, -0.03, 0.01), Rz(-2.5), Rx(0.6)))])
        m.bias = 0.3; return m
    return _m('hand', f)


def magnet_at(x, y, snap=0.0):
    """Aimant tenu en main, posé à plat sur le mur en (x, y)."""
    M_ = T(x, y, FZ + 0.012 - 0.004 * snap)
    return [(magnet_mesh(), M_), (hand_mesh(), ch(M_, T(0.035, -0.02, 0.04)))]


def fist_at(x, y, knock):
    """Poing qui toque sur le mur (knock 0..1 : contact)."""
    M_ = T(x, y, FZ + 0.045 + 0.06 * (1 - knock))
    return [(hand_mesh(), M_)]


def pencil_line(u):
    if u <= 0.01: return []
    L = 1.1 * u
    m = _m('line', lambda: box(0.004, 1.0, 0.001, hexc('4A4A50'), cast=False))
    pen = _m('pen', lambda: merge([cylinder(0.006, 0.12, 6, hexc('F2C230')).xf(T(0, 0.012, 0)), cylinder(0.006, 0.012, 6, hexc('E8C9A0'), r2=0.0005).xf(Rx(PI))]))
    y0 = 0.6
    return [(m, ch(T(MX, y0, FZ + 0.002), S(1, L, 1))), (pen, ch(T(MX, y0 + L, FZ + 0.01), Rx(0.5))),
            (hand_mesh(), T(MX + 0.03, y0 + L + 0.06, FZ + 0.05))]


def scene(extra=()):
    return list(bedroom()) + list(outside()) + sashes(0.0) + list(extra)


def rpose(tv, **kw):
    d = dict(pos=ROG, yaw=face(ROG, CAMP, -0.1), armL=(0.2, 0.1), armR=(0.2, 0.1), brow=0.2, mouth=talk(tv), t=tv); d.update(kw); return d


def xray(img, cam, u, both=False, found=()):
    """Vue « rayons X » : le montant métallique et ses vis derrière la plaque."""
    if u <= 0: return
    lay = Image.new('RGBA', img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    for k, x in enumerate((MX, MX2) if both else (MX,)):
        pts = [proj(cam, (x + dx, y, FZ)) for dx, y in ((-0.024, 0.15), (0.024, 0.15), (0.024, 2.4), (-0.024, 2.4))]
        d.polygon(pts, fill=(150, 165, 180, int(150 * u)), outline=(60, 80, 100, int(230 * u)))
        for y in SCR:
            cx, cy = proj(cam, (x, y, FZ)); cx2, _ = proj(cam, (x + 0.02, y, FZ)); r = max(4, abs(cx2 - cx))
            on = (x == MX and y in found)
            d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(255, 210, 31, int(255 * u)) if on else (90, 95, 105, int(240 * u)),
                      outline=(0, 0, 0, int(255 * u)), width=2)
    img.alpha_composite(lay)


def screw_badge(img, cam, y, u, col=GRN):
    if u <= 0: return
    x, yy = proj(cam, (MX, y, FZ)); ov.ring(img, x, yy, 95, 95, u, col, 12)


# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : on toque au hasard sur le mur, partout (le poing saute d'un point à l'autre)."""
    spots = [(1.98, 1.45), (2.17, 1.25), (2.0, 1.15), (2.18, 1.5), (2.08, 1.32)]
    k = min(len(spots) - 1, int(tv / 0.5)); ph = (tv % 0.5) / 0.5
    knock = max(0.0, math.sin(ph * PI * 2)) if ph < 0.5 else 0.0
    x, y = spots[k]
    items = scene(fist_at(x, y, knock))
    cam = cam_lerp(((MX + 0.1, 1.4, FZ + 1.05), (MX + 0.05, 1.3, FZ), 52), ((MX + 0.05, 1.4, FZ + 0.9), (MX + 0.05, 1.3, FZ), 50), ease(at(tv, 0, T_PR)))
    def post(img, cam):
        for j in range(k + 1):
            xx, yy = proj(cam, (spots[j][0], spots[j][1], FZ))
            ov.paste(img, ov.text_img("?", 90, ov.YEL), xx + 50, yy - 60, scale=ov.pop(tv - 0.5 * j - 0.1))
        if tv > 0.3: ov.paste(img, ov.pill("TOC TOC… AU HASARD", 52, HOT), W / 2, 1500, scale=ov.pop(tv - 0.3))
    return items, cam, env_bed(), post


def S2(tv):
    """Un aimant, un bon gros aimant : il arrive en main, gros plan."""
    u = ease(at(tv, T_PR, T_PR + 0.7))
    x = lerp(MX - 0.45, MX - 0.32, u); y = lerp(1.2, 1.5, u)
    items = scene(magnet_at(x, y))
    cam = cam_lerp(((MX - 0.28, 1.5, FZ + 0.8), (MX - 0.3, 1.45, FZ), 42), ((MX - 0.28, 1.5, FZ + 0.68), (MX - 0.3, 1.46, FZ), 40), at(tv, T_PR, T_TU))
    def post(img, cam):
        if tv >= K("aimant") - 0.2: ov.paste(img, ov.pill("UN AIMANT", 64, ov.ORANGE), W / 2, 1480, scale=ov.pop(tv - K("aimant") + 0.2))
        if tv >= K("gros") - 0.1: ov.paste(img, ov.pill("UN BON GROS", 50, BLUE), W / 2, 1610, scale=ov.pop(tv - K("gros") + 0.1))
    return items, cam, env_bed(), post


def S3(tv):
    """On le fait glisser à plat, tout doucement (de gauche à droite)."""
    u = at(tv, T_TU + 0.2, T_ET + 0.25)
    x = lerp(MX - 0.32, MX - 0.06, u)
    items = scene(magnet_at(x, Y1))
    cam = cam_lerp(((MX - 0.15, 1.52, FZ + 0.9), (MX - 0.15, 1.45, FZ), 44), ((MX - 0.1, 1.52, FZ + 0.85), (MX - 0.08, 1.45, FZ), 44), at(tv, T_TU, T_ET))
    def post(img, cam):
        ov.paste(img, ov.pill("À PLAT, TOUT DOUCEMENT", 54, BLUE), W / 2, 1480, scale=ov.pop(tv - T_TU))
        xx, yy = proj(cam, (x, Y1 - 0.09, FZ))
        ov.arrow(img, [(xx - 160, yy), (xx - 30, yy)], 1.0, ov.WHITE)
    return items, cam, env_bed(), post


def S4(tv):
    """Et là, regarde : clac, il colle !"""
    tc = K("clac") - 0.05
    u = at(tv, T_ET, tc)
    x = lerp(MX - 0.06, MX, ease(u)); snap = at(tv, tc, tc + 0.08)
    sh = 0.006 * math.sin((tv - tc) * 60) * (1 - at(tv, tc, tc + 0.3)) if tv > tc else 0.0
    items = scene(magnet_at(x + sh, Y1, snap))
    zoom = ease(at(tv, tc - 0.1, tc + 0.2))
    cam = cam_lerp(((MX - 0.05, 1.52, FZ + 0.8), (MX - 0.03, 1.46, FZ), 44), ((MX + 0.02, 1.52, FZ + 0.6), (MX, 1.47, FZ), 40), zoom)
    def post(img, cam):
        if tv >= tc:
            xx, yy = proj(cam, (MX, Y1, FZ))
            ov.paste(img, ov.text_img("CLAC !", 130, ov.YEL), xx, yy - 260, scale=ov.pop(tv - tc, 0.12))
            ov.paste(img, ov.pill("IL COLLE !", 64, GRN), W / 2, 1480, scale=ov.pop(tv - K("colle") + 0.1))
    return items, cam, env_bed(), post


def S5(tv):
    """Derrière, y'a une vis : vue « rayons X » de la vis sous l'aimant."""
    u = at(tv, T_DER, T_DER + 0.4)
    items = scene(magnet_at(MX, Y1, 1.0))
    cam = cam_lerp(((MX + 0.02, 1.52, FZ + 0.6), (MX, 1.47, FZ), 40), ((MX + 0.02, 1.5, FZ + 0.72), (MX, 1.44, FZ), 42), at(tv, T_DER, T_DESC))
    def post(img, cam):
        xx, yy = proj(cam, (MX, Y1, FZ))
        r = 150
        lay = Image.new('RGBA', img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
        cx, cy = xx + 230, yy - 240
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(30, 40, 55, int(235 * u)), outline=(255, 255, 255, int(255 * u)), width=8)
        d.rectangle([cx - 30, cy - r + 12, cx + 30, cy + r - 12], fill=(150, 165, 180, int(255 * u)))
        d.ellipse([cx - 48, cy - 48, cx + 48, cy + 48], fill=(200, 205, 212, int(255 * u)), outline=(0, 0, 0, int(255 * u)), width=4)
        d.line([cx - 28, cy, cx + 28, cy], fill=(40, 40, 40, int(255 * u)), width=10); d.line([cx, cy - 28, cx, cy + 28], fill=(40, 40, 40, int(255 * u)), width=10)
        d.line([xx + 40, yy - 40, cx - r * 0.7, cy + r * 0.7], fill=(255, 255, 255, int(255 * u)), width=6)
        img.alpha_composite(lay)
        if tv >= K("vis") - 0.2: ov.paste(img, ov.pill("UNE VIS !", 64, ov.ORANGE), W / 2, 1480, scale=ov.pop(tv - K("vis") + 0.2))
    return items, cam, env_bed(), post


def S6(tv):
    """Tu descends un peu : il recolle, pile en dessous."""
    tr = K("recolle") - 0.1
    u = ease(at(tv, T_DESC + 0.15, tr))
    y = lerp(Y1, Y2, u); snap = at(tv, tr, tr + 0.08)
    items = scene(magnet_at(MX, y, snap))
    cam = cam_lerp(((MX + 0.05, 1.42, FZ + 1.0), (MX, 1.36, FZ), 44), ((MX + 0.05, 1.4, FZ + 0.95), (MX, 1.34, FZ), 44), at(tv, T_DESC, T_LES))
    def post(img, cam):
        xx, yy = proj(cam, (MX, Y1, FZ)); ov.paste(img, ov.check_icon(55), xx - 120, yy, scale=1.0)
        if tv >= tr:
            screw_badge(img, cam, Y2, at(tv, tr, tr + 0.4))
            ov.paste(img, ov.pill("PILE EN DESSOUS", 60, GRN), W / 2, 1480, scale=ov.pop(tv - tr))
            xb, yb = proj(cam, (MX, Y2, FZ)); ov.paste(img, ov.check_icon(55), xb - 120, yb, scale=ov.pop(tv - tr - 0.2))
    return items, cam, env_bed(), post


def S7(tv):
    """Les vis sont alignées sur le montant, tous les 60 cm en général (rayons X sur toute la cloison)."""
    t60 = K("soixante") - 0.2
    items = scene()
    cam = cam_lerp(((MX + 0.0, 1.45, FZ + 2.1), (MX + 0.3, 1.2, FZ), 56), ((MX + 0.05, 1.45, FZ + 1.95), (MX + 0.3, 1.2, FZ), 56), at(tv, T_LES, T_TR))
    def post(img, cam):
        xray(img, cam, at(tv, T_LES, T_LES + 0.5), both=tv >= t60 - 0.4, found=(Y1, Y2))
        if tv >= K("montant") - 0.2:
            x, y = proj(cam, (MX, 2.25, FZ)); ov.paste(img, ov.pill("LE MONTANT", 46, BLUE), x, y - 50, scale=ov.pop(tv - K("montant") + 0.2))
        if tv >= t60:
            xa, ya = proj(cam, (MX, 0.42, FZ)); xb, yb = proj(cam, (MX2, 0.42, FZ))
            ov.arrow(img, [(xa + 10, ya), (xb - 10, yb)], at(tv, t60, t60 + 0.4), ov.YEL)
            ov.paste(img, ov.pill("≈ 60 CM", 64, ov.ORANGE), W / 2, 1480, scale=ov.pop(tv - t60))
    return items, cam, env_bed(), post


def S8(tv):
    """Un trait au crayon, et voilà ton montant."""
    u = ease(at(tv, T_TR + 0.2, K("voilà")))
    items = scene(pencil_line(u) if u < 0.999 else pencil_line(1.0)[:1])
    cam = cam_lerp(((MX + 0.05, 1.3, FZ + 1.3), (MX, 1.2, FZ), 48), ((MX + 0.05, 1.3, FZ + 1.15), (MX, 1.2, FZ), 46), at(tv, T_TR, T_FR))
    def post(img, cam):
        ov.paste(img, ov.pill("UN TRAIT AU CRAYON", 56, BLUE), W / 2, 1480, scale=ov.pop(tv - T_TR))
        tv_ = K("voilà") - 0.1
        if tv >= tv_:
            x, y = proj(cam, (MX, 1.75, FZ)); ov.paste(img, ov.check_icon(70), x + 90, y, scale=ov.pop(tv - tv_))
            ov.paste(img, ov.pill("TON MONTANT", 64, GRN), W / 2, 1610, scale=ov.pop(tv - tv_))
    return items, cam, env_bed(), post


def S9(tv):
    """Franchement : zéro euro, zéro trou pour rien (Roger)."""
    p, _ = rog(**rpose(tv, armR=(0.4, 1.1), elbowR=0.7, brow=0.45))
    items = scene(pencil_line(1.0)[:1]) + p
    cam = cam_lerp(*CAM_ROG, at(tv, T_FR, T_BON))
    def post(img, cam):
        t0 = K("zéro") - 0.2
        if tv >= t0: card(img, [("PRIX", "0 €", GRN), ("TROUS POUR RIEN", "0", GRN)], at(tv, t0, t0 + 0.9), 540, 1500, 700, None, fs=54)
    return items, cam, env_bed(), post


def S10(tv):
    """Question finale."""
    up = 0.3 + 1.9 * at(tv, T_OUI - 0.3, T_OUI + 0.1)
    items = scene(pencil_line(1.0)[:1]) + rog(**rpose(tv, armR=(up, 0.1), armL=(0.3, 0.9), elbowL=1.5, brow=0.35,
                                                      mouth=max(talk(tv), 0.25) if tv < VEND else 0.5, blush=1.0 if tv > VEND else 0.0))[0]
    cam = cam_lerp(((0.95, 1.5, 1.15), (1.2, 1.2, -2.0), 48), ((0.95, 1.5, 0.95), (1.2, 1.22, -2.0), 46), at(tv, T_BON, VEND + TAIL))
    def post(img, cam):
        if tv >= T_OUI - 0.2:
            card(img, [("OUI", "", GRN), ("NON", "", HOT)], at(tv, T_OUI - 0.2, T_OUI + 0.6), 540, 1620, 600, None, hl=None, fs=60)
    return items, cam, env_bed(), post


def sub_y(tv):
    if tv >= T_BON or T_FR <= tv < T_BON: return 1080
    return 1300


SHOTS = [(T_PR, S1), (T_TU, S2), (T_ET, S3), (T_DER, S4), (T_DESC, S5), (T_LES, S6), (T_TR, S7), (T_FR, S8), (T_BON, S9), (99, S10)]


def sfx(P):
    for k in range(int(T_PR / 0.5) + 1): P(aud.clunk(), 0.5 * k + 0.1, 0.35)
    P(aud.pop(), T_PR, 0.4); P(aud.pop(), K("gros"), 0.4)
    P(aud.hiss(max(0.6, T_ET - T_TU)), T_TU + 0.2, 0.15)
    P(aud.clunk(), K("clac") - 0.05, 0.7); P(aud.ding(), K("colle"), 0.45)
    P(aud.pop(), K("vis"), 0.45)
    P(aud.clunk(), K("recolle") - 0.1, 0.7); P(aud.ding(), K("recolle") + 0.2, 0.4)
    P(aud.pop(), T_LES, 0.4); P(aud.ding(), K("soixante"), 0.45)
    P(aud.hiss(0.8), T_TR + 0.2, 0.2); P(aud.ding(), K("voilà"), 0.5)
    P(aud.pop(), K("zéro"), 0.45); P(aud.pop(), K("zéro", 2), 0.45)
    P(aud.pop(), T_BON, 0.5); P(aud.pop(), T_OUI, 0.5); P(aud.pop(), VEND + 0.2, 0.6)


if __name__ == '__main__':
    main('ep_aimant')
