"""Épisode court (≈ 28 s, 22 h) : « Arrête de forcer sur la sangle ! » — volet roulant qui coince : forcer finit par casser la sangle ;
regarder les coulisses sur les côtés, souvent pleines de poussière ; un coup de brosse et un chiffon humide de haut en bas ; puis une bombe
de lubrifiant au silicone (pas d'huile : elle colle la poussière), vaporisée dans les coulisses, on monte, on descend : il glisse tout seul.
Sources : ootravaux (« volet roulant qui bloque » : rails encrassés, chiffon humide, brosse), Mes Dépanneurs (« entretenir ses volets
roulants » : lubrifiant silicone, pas d'huile qui attire la poussière ; vaporiser de bas en haut puis ouvrir-fermer), documentation
fabricant K-Line (coulisses dépoussiérées au pinceau, pas de graisse ni d'huile)."""
from epcore import *
from w_voletroul import WORDS, VEND, M
from kit import make_K, make_talk, face, card

OFF, TAIL = 0.3, 1.3
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("oui", "ou", "non", "?"), "OUI OU NON ?"), (("Oui", "ou", "non", "?"), "OUI OU NON ?"), (("Oui", "ou", "non ?"), "OUI OU NON ?"),
         (("haut", "en", "bas."), "HAUT EN BAS."), (("tout", "seul", "!"), "TOUT SEUL !"), (("tout", "seul !"), "TOUT SEUL !"),
         (("d'huile,",), "D'HUILE,")]
HL = {"ARRÊTE", "FORCER", "SANGLE !", "CASSER.", "COINCE ?", "COULISSES,", "CÔTÉS", "POUSSIÈRE.", "BROSSE,", "CHIFFON", "HUMIDE,",
      "HAUT EN BAS.", "MIEUX.", "MALIN", "SILICONE.", "PAS", "D'HUILE,", "COLLE", "VAPORISES", "MONTES,", "DESCENDS.", "HOP,", "TOUT SEUL !",
      "AUSSI ?", "OUI OU NON ?"}
HL |= {h.strip(",.…:;") for h in HL}
SUBS = build_subs(WORDS, MERGE)

T_TU = K("Tu"); T_TON = K("Ton"); T_REG = K("Regarde"); T_ET = K("Et"); T_DEJ = K("Déjà"); T_LE = K("Le")
T_SUR = K("Surtout"); T_TU2 = K("Tu", 2); T_ET2 = K("Et", 2); T_AL = K("Alors"); T_OUI = K("Oui")
HOOK = ("ARRÊTE DE FORCER", "SUR LA SANGLE !", T_TU)
CTA = ("LE TIEN COINCE AUSSI ?", "OUI OU NON ?", T_AL)

BLUE = (40, 120, 230); HOT = (232, 64, 52); GRN = (40, 160, 80); DARK = (30, 30, 40)
ZW = -2.30
WX, WW = 1.2, 1.1                 # fenêtre du salon (centre x, largeur)
WY0, WY1 = 1.1, 2.1
XL, XR = WX - WW / 2, WX + WW / 2
ZS = ZW + 0.06                    # plan du tablier
SX = XR + 0.22                    # sangle
ROG = (0.2, 0, -1.0); CAMP = (0.5, 1.5, 2.2)
CAM_ROG = (((0.32, 1.45, 1.9), (0.3, 1.08, -1.6), 50), ((0.32, 1.42, 1.6), (0.3, 1.1, -1.6), 48))
_C = {}


def _m(k, f):
    if k not in _C: _C[k] = f()
    return _C[k]


def sub_y(tv):
    return 1080 if (T_LE <= tv < T_TU2) or tv >= T_AL else 1320


def env_s():
    return env_room(0.15)


# ---------------------------------------------------------------- volet roulant
def fixe():
    def f():
        rail = hexc('E6E8EA'); dark = hexc('7C8288')
        parts = [box(0.05, WY1 - WY0, 0.05, rail).xf(T(XL - 0.025, WY0, ZW + 0.045)), box(0.05, WY1 - WY0, 0.05, rail).xf(T(XR + 0.025, WY0, ZW + 0.045)),
                 box(0.014, WY1 - WY0, 0.01, dark).xf(T(XL - 0.005, WY0, ZW + 0.071)), box(0.014, WY1 - WY0, 0.01, dark).xf(T(XR + 0.005, WY0, ZW + 0.071)),
                 box(WW + 0.16, 0.2, 0.2, hexc('F2F2F0')).xf(T(WX, WY1, ZW + 0.1)),
                 box(0.08, 0.14, 0.04, hexc('F2F2F0')).xf(T(SX, 0.92, ZW + 0.02)), box(0.016, 0.02, 0.02, hexc('C9A46A')).xf(T(SX, 1.06, ZW + 0.045))]
        m = merge(parts); m.bias = 0.3; return m
    return [(_m('fixe', f), np.eye(4))]


def tablier(h, tilt=0.0):
    """Tablier de lames : h = part fermée (0 ouvert, 1 fermé) ; tilt = de travers (coince d'un côté)."""
    hq = round(h * 40) / 40; tq = round(tilt * 20) / 20
    def f():
        n = int((WY1 - WY0) / 0.045 * hq) + 1
        parts = []
        for k in range(n):
            y = WY1 - 0.045 * (k + 1)
            parts.append(box(WW, 0.042, 0.02, hexc('F4F4F2') * (0.96 if k % 2 else 1.0)).xf(ch(T(WX, y, ZS), Rz(tq * 0.04))))
            parts.append(box(WW, 0.004, 0.021, hexc('B8BCC0')).xf(ch(T(WX, y + 0.02, ZS), Rz(tq * 0.04))))
        m = merge(parts); m.bias = 0.4; return m
    if hq <= 0: return []
    return [(_m('tab%.3f_%.2f' % (hq, tq), f), np.eye(4))]


def sangle(shift=0.0, fray=0.0):
    def f():
        c = hexc('D9C7A3')
        parts = [box(0.022, 1.05, 0.004, c).xf(T(SX, 1.06, ZW + 0.045))]
        m = merge(parts); m.bias = 0.5; return m
    out = [(_m('sangle', f), np.eye(4))]
    # repères qui défilent (coutures) pour voir la sangle bouger
    g = _m('couture', lambda: box(0.024, 0.006, 0.005, hexc('A8916A')))
    for k in range(8):
        y = 1.1 + ((0.13 * k + shift) % 1.0)
        out.append((g, T(SX, y, ZW + 0.047)))
    if fray > 0:
        fm = _m('fil', lambda: box(0.005, 0.045, 0.004, hexc('FFF6E0'), emit=0.3))
        for k in range(6):
            out.append((fm, ch(T(SX + 0.011 * (1 if k % 2 else -1), 1.45 + 0.012 * k, ZW + 0.048), Rz((0.6 + 0.2 * k) * (1 if k % 2 else -1) * fray))))
    return out


def poussiere(clean=0.0, cote='R'):
    """Moutons de poussière dans la coulisse (clean : part nettoyée depuis le haut)."""
    def fd():
        m = merge([jitter(sphere(0.014, 6, 4, hexc('5A544C')), 0.004, 3)]); m.bias = 1.0; return m
    g = _m('dust', fd)
    out = []
    rng = np.random.default_rng(8)
    x = XR + 0.005 if cote == 'R' else XL - 0.005
    for k in range(22):
        y = WY0 + 0.05 + (WY1 - WY0 - 0.1) * rng.random()
        if (WY1 - y) / (WY1 - WY0) < clean: continue
        s = 0.6 + 0.9 * rng.random()
        out.append((g, ch(T(x + 0.004 * rng.standard_normal(), y, ZW + 0.078), S(s))))
    return out


def main_sangle(y):
    def fm():
        m = merge([sphere(0.04, 10, 7, SKIN).xf(S(1.0, 1.25, 0.85)), cylinder(0.045, 0.16, 10, SWEAT).xf(ch(T(0.02, -0.03, 0.02), Rz(2.5)))]); m.bias = 2.0; return m
    m = _m('mainS', fm)
    return [(m, T(SX + 0.035, y, ZW + 0.08))]


def brosse(y):
    m = _m('brosse', lambda: merge([box(0.05, 0.16, 0.03, hexc('C0392B')).xf(T(0, 0, 0.03)), box(0.045, 0.15, 0.025, hexc('F5D76E')).xf(T(0, 0, 0.0)),
                                    sphere(0.045, 10, 7, SKIN).xf(T(0.0, 0.05, 0.07))]))
    m.bias = 2.0
    return [(m, T(XR + 0.02, y, ZW + 0.08))]


def chiffon(y):
    m = _m('chif', lambda: merge([jitter(box(0.09, 0.1, 0.03, hexc('5FA8D3')), 0.01, 4), sphere(0.045, 10, 7, SKIN).xf(T(0.0, 0.02, 0.05))]))
    m.bias = 2.0
    return [(m, T(XR + 0.02, y, ZW + 0.085))]


def bombe(Mb, main=True):
    def f():
        p = [cylinder(0.03, 0.17, 12, hexc('2E86DE')), cylinder(0.031, 0.06, 12, hexc('FFFFFF')).xf(T(0, 0.06, 0)),
             cylinder(0.024, 0.03, 10, hexc('F1C40F')).xf(T(0, 0.17, 0)), cylinder(0.003, 0.09, 5, hexc('E74C3C')).xf(ch(T(0, 0.19, 0), Rx(PI / 2)))]
        if main: p.append(sphere(0.045, 10, 7, SKIN).xf(ch(T(0.03, 0.08, 0.02), S(1.0, 1.2, 1.0))))
        m = merge(p); m.bias = 2.0; return m
    return [(_m('bombe%d' % main, f), Mb)]


def brume(tv, t0, t1, src, dst):
    if not (t0 <= tv < t1): return []
    g = _m('brume', lambda: sphere(0.008, 6, 4, hexc('EAF4FF'), emit=0.6, cast=False))
    out = []
    for k in range(14):
        ph = ((tv - t0) * 2.5 + k / 14) % 1.0
        p = lerp(np.array(src), np.array(dst), ph) + np.array((0.02 * math.sin(k * 2.3), 0.03 * math.cos(k * 1.7), 0.0)) * ph
        out.append((g, ch(T(*p), S(0.6 + 1.5 * ph))))
    return out


def salon(extra=()):
    return list(room(False)['static']) + fixe() + list(extra)


def rpose(tv, **kw):
    d = dict(pos=ROG, yaw=face(ROG, CAMP, 0.1), armL=(0.2, 0.1), armR=(0.2, 0.1), brow=0.2, mouth=talk(tv), t=tv); d.update(kw); return d


def cam_pt(x, y, d, fov=44, dx=-0.1, dy=0.1):
    return ((x + dx, y + dy, ZW + d), (x, y, ZW), fov)


CAM_WIN = ((WX - 0.2, 1.6, ZW + 2.6), (WX + 0.1, 1.5, ZW), 46)

# ---------------------------------------------------------------- plans


def S1(tv):
    """Accroche : la main tire sur la sangle par à-coups, le volet ne bouge pas (de travers)."""
    tug = abs(math.sin(tv * 7))
    items = salon(tablier(0.55, 1.0) + poussiere(0.0) + sangle(0.02 * tug) + main_sangle(1.25 - 0.06 * tug))
    cam = cam_lerp(cam_pt(SX - 0.07, 1.42, 1.3, 44, -0.3, 0.05), cam_pt(SX - 0.07, 1.42, 1.15, 44, -0.25, 0.05), ease(at(tv, 0, T_TU)))
    def post(img, cam):
        if tv > 0.35:
            x, y = proj(cam, (SX, 1.35, ZW)); ov.ring(img, x, y, 110, 260, at(tv, 0.35, 0.75), HOT, 10)
    return items, cam, env_s(), post


def S2(tv):
    """Tu vas la casser : la sangle s'effiloche."""
    fr = ease(at(tv, T_TU, T_TON - 0.2))
    tug = abs(math.sin(tv * 7))
    items = salon(tablier(0.55, 1.0) + sangle(0.02 * tug, fr) + main_sangle(1.25 - 0.06 * tug))
    cam = cam_lerp(cam_pt(SX, 1.5, 0.55, 40, -0.12, 0.04), cam_pt(SX, 1.5, 0.48, 38, -0.1, 0.03), at(tv, T_TU, T_TON))
    def post(img, cam):
        tc = K("casser") - 0.3
        if tv >= tc:
            ov.paste(img, ov.pill("ELLE VA LÂCHER !", 62, HOT), W / 2, 1480, scale=ov.pop(tv - tc))
            x, y = proj(cam, (SX, 1.48, ZW)); ov.paste(img, ov.cross_icon(70), x + 230, y - 180, scale=ov.pop(tv - tc - 0.1))
    return items, cam, env_s(), post


def S3(tv):
    """Ton volet coince ? La fenêtre entière, le tablier de travers à mi-hauteur."""
    items = salon(tablier(0.55, 1.0) + poussiere(0.0) + sangle())
    cam = cam_lerp(CAM_WIN, ((WX - 0.15, 1.6, ZW + 2.35), (WX + 0.1, 1.5, ZW), 46), at(tv, T_TON, T_REG))
    def post(img, cam):
        ov.paste(img, ov.pill("IL COINCE ?", 64, DARK), W / 2, 300, scale=ov.pop(tv - T_TON))
    return items, cam, env_s(), post


def S4(tv):
    """Regarde les coulisses, sur les côtés : pleines de poussière (gros plan, cercle)."""
    items = salon(tablier(0.55, 1.0) + poussiere(0.0) + sangle())
    cam = cam_lerp(cam_pt(XR, 1.55, 0.75, 42, -0.18, 0.08), cam_pt(XR, 1.5, 0.6, 40, -0.15, 0.06), at(tv, T_REG, T_ET))
    def post(img, cam):
        ov.paste(img, ov.pill("LES COULISSES", 64, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_REG))
        tp = K("poussière") - 0.4
        if tv >= tp:
            x, y = proj(cam, (XR + 0.005, 1.5, ZW + 0.07)); ov.ring(img, x, y, 110, 330, at(tv, tp, tp + 0.4), HOT, 10)
            ov.paste(img, ov.pill("PLEINES DE POUSSIÈRE", 58, HOT), W / 2, 1480, scale=ov.pop(tv - tp))
    return items, cam, env_s(), post


def S5(tv):
    """Et là, regarde : la brosse puis le chiffon humide descendent dans la coulisse, la poussière disparaît."""
    tc = K("chiffon")
    u1 = ease(at(tv, T_ET + 0.2, tc)); u2 = ease(at(tv, tc, T_DEJ - 0.1))
    clean = max(u1, u2) if tv < tc else u2
    y = 1.88 - 0.7 * (u1 if tv < tc else u2)
    tool = brosse(y) if tv < tc else chiffon(y)
    items = salon(tablier(0.55, 1.0) + poussiere(u1 if tv < tc else max(u1, u2)) + tool + sangle())
    cam = cam_lerp(cam_pt(XR, 1.58, 1.15, 42, -0.2, 0.1), cam_pt(XR, 1.55, 1.05, 42, -0.18, 0.08), at(tv, T_ET, T_DEJ))
    def post(img, cam):
        ov.paste(img, ov.pill("UN COUP DE BROSSE", 60, DARK), W / 2, 300, scale=ov.pop(tv - T_ET - 0.1))
        if tv >= tc - 0.2: ov.paste(img, ov.pill("+ CHIFFON HUMIDE", 60, BLUE), W / 2, 1480, scale=ov.pop(tv - tc + 0.2))
        th = K("haut") - 0.3
        if tv >= th:
            x, y0 = proj(cam, (XR + 0.15, 1.9, ZW)); x, y1 = proj(cam, (XR + 0.15, 1.25, ZW))
            ov.arrow(img, [(x, y0), (x, y1)], ((tv - th) * 1.2) % 1.0, (255, 255, 255), 16, 220)
    return items, cam, env_s(), post


def S6(tv):
    """Déjà, ça glisse mieux : le tablier se redresse et commence à monter."""
    u = ease(at(tv, T_DEJ, T_LE))
    items = salon(tablier(0.55 - 0.15 * u, 1.0 - u) + sangle(0.3 * u))
    cam = cam_lerp(CAM_WIN, ((WX - 0.15, 1.6, ZW + 2.35), (WX + 0.1, 1.5, ZW), 46), at(tv, T_DEJ, T_LE))
    def post(img, cam):
        ov.paste(img, ov.pill("ÇA GLISSE DÉJÀ MIEUX", 58, GRN), W / 2, 1480, scale=ov.pop(tv - T_DEJ - 0.1))
    return items, cam, env_s(), post


def S7(tv):
    """Roger brandit la bombe de silicone ; « surtout pas d'huile » : il fait non du doigt."""
    wag = math.sin(tv * 14) * 0.25 if tv >= T_SUR else 0.0
    it, anc = rog(**rpose(tv, armR=(0.35, 1.5), elbowR=0.6, armL=((0.5 + wag, 1.3) if tv >= T_SUR else (0.2, 0.3)), elbowL=(1.2 if tv >= T_SUR else 0.2), brow=0.5 if tv < T_SUR else -0.3))
    hp = anc['handR'][:3, 3]
    items = salon(tablier(0.4) + sangle()) + it + bombe(T(hp[0], hp[1] - 0.02, hp[2] + 0.04), main=False)
    cam = cam_lerp(*CAM_ROG, at(tv, T_LE, T_TU2))
    def post(img, cam):
        tb = K("silicone") - 0.5
        if tv >= tb: ov.paste(img, ov.text_img("BOMBE DE SILICONE", 92, ov.YEL), W / 2, 300, scale=ov.pop(tv - tb, 0.2))
        if tv >= T_SUR:
            ov.paste(img, ov.pill("PAS D'HUILE !", 66, HOT), W / 2, 1480, scale=ov.pop(tv - T_SUR))
            tc = K("colle") - 0.3
            if tv >= tc: ov.paste(img, ov.pill("ELLE COLLE LA POUSSIÈRE", 52, DARK), W / 2, 1600, scale=ov.pop(tv - tc))
    return items, cam, env_s(), post


def S8(tv):
    """Tu vaporises dans les coulisses, tu montes, tu descends."""
    tm = K("montes") - 0.2
    src = np.array((XR + 0.09, 1.72, ZW + 0.16)); dst = np.array((XR + 0.005, 1.62, ZW + 0.07))
    if tv < tm:
        items = salon(tablier(0.4) + sangle() + bombe(ch(T(XR + 0.12, 1.62, ZW + 0.2), Rz(0.5), Ry(0.6))) + brume(tv, T_TU2 + 0.2, tm, src, dst))
        cam = cam_lerp(cam_pt(XR + 0.05, 1.62, 1.1, 42, -0.15, 0.08), cam_pt(XR + 0.05, 1.6, 1.0, 42, -0.12, 0.06), at(tv, T_TU2, tm))
    else:
        td = K("descends") - 0.1
        h = 0.4 - 0.3 * ease(at(tv, tm, td)) + 0.75 * ease(at(tv, td, T_ET2))
        items = salon(tablier(h) + sangle(1.5 * (tv - tm)))
        cam = cam_lerp(CAM_WIN, ((WX - 0.15, 1.6, ZW + 2.4), (WX + 0.1, 1.5, ZW), 46), at(tv, tm, T_ET2))
    def post(img, cam):
        ov.paste(img, ov.pill("DANS LES COULISSES", 58, BLUE), W / 2, 300, scale=ov.pop(tv - T_TU2))
        if tv >= tm:
            ov.paste(img, ov.pill("TU MONTES, TU DESCENDS", 56, ov.ORANGE), W / 2, 1480, scale=ov.pop(tv - tm))
    return items, cam, env_s(), post


def S9(tv):
    """Et hop, il glisse tout seul : un doigt sur la sangle, le tablier descend tout droit (preuve, tenue)."""
    u = ease(at(tv, T_ET2, T_AL - 0.3))
    items = salon(tablier(0.15 + 0.85 * u) + sangle(-1.2 * u) + main_sangle(1.3 + 0.05 * math.sin(tv * 3)))
    cam = cam_lerp(((WX + 0.1, 1.55, ZW + 2.5), (WX + 0.2, 1.5, ZW), 48), ((WX + 0.1, 1.55, ZW + 2.3), (WX + 0.2, 1.5, ZW), 48), at(tv, T_ET2, T_AL))
    def post(img, cam):
        ov.paste(img, ov.text_img("IL GLISSE TOUT SEUL !", 96, ov.YEL), W / 2, 300, scale=ov.pop(tv - T_ET2, 0.2))
        ov.paste(img, ov.check_icon(80), W / 2 + 300, 560, scale=ov.pop(tv - T_ET2 - 0.4))
    return items, cam, env_s(), post


def S10(tv):
    up = 0.3 + 1.9 * at(tv, T_OUI - 0.3, T_OUI + 0.1)
    items = salon(tablier(1.0) + sangle()) + rog(**rpose(tv, armR=(up, 0.1), armL=(0.3, 0.9), elbowL=1.5, brow=0.35,
                                                        mouth=max(talk(tv), 0.25) if tv < VEND else 0.5, blush=1.0 if tv > VEND else 0.0))[0]
    cam = cam_lerp(((0.32, 1.45, 1.9), (0.28, 1.1, -1.6), 50), ((0.32, 1.42, 1.6), (0.28, 1.12, -1.6), 48), at(tv, T_AL, VEND + TAIL))
    def post(img, cam):
        if tv >= T_OUI - 0.2:
            card(img, [("OUI", "", GRN), ("NON", "", HOT)], at(tv, T_OUI - 0.2, T_OUI + 0.6), 540, 1620, 600, None, hl=None, fs=60)
    return items, cam, env_s(), post


SHOTS = [(T_TU, S1), (T_TON, S2), (T_REG, S3), (T_ET, S4), (T_DEJ, S5), (T_LE, S6), (T_TU2, S7), (T_ET2, S8), (T_AL, S9), (99, S10)]


def sfx(P_):
    for k in range(int(max(1, T_TU) / (PI / 7))): P_(aud.clunk(), 0.05 + k * PI / 7, 0.3)
    P_(aud.creak(0.6), T_TU + 0.2, 0.35); P_(aud.pop(), K("casser") - 0.3, 0.45)
    P_(aud.pop(), T_TON, 0.4); P_(aud.pop(), T_REG, 0.4); P_(aud.clunk(), K("poussière") - 0.4, 0.4)
    P_(aud.hiss(1.0), T_ET + 0.3, 0.15); P_(aud.pop(), K("chiffon") - 0.2, 0.4)
    P_(aud.ding(), T_DEJ, 0.45); P_(aud.pop(), K("silicone") - 0.5, 0.45); P_(aud.clunk(), T_SUR, 0.45)
    P_(aud.hiss(0.9), T_TU2 + 0.2, 0.3); P_(aud.riser(1.0), K("montes") - 0.2, 0.2)
    P_(aud.ding(), T_ET2, 0.6)
    P_(aud.pop(), T_AL, 0.5); P_(aud.pop(), T_OUI, 0.5); P_(aud.pop(), VEND + 0.2, 0.6)


if __name__ == '__main__':
    main('ep_voletroul')
