"""Épisode : « Ta fenêtre est fermée… et pourtant, tu sens le froid passer ? » (test de la feuille, joints, volets, grille d'aération)"""
from epcore import *
from set_bed import *
from w_fenetre import WORDS, VEND
from PIL import ImageDraw

OFF, TAIL = 0.4, 2.8
MERGE = [(("zéro", "euro."), "0 €"), (("dix", "euros"), "10 €"), (("quart", "d'heure."), "1/4 D'HEURE")]
HL = {"FENÊTRE", "FERMÉE…", "FROID", "0 €", "JOINT", "S'ÉCRASE", "DURCIT", "GLACÉ", "RADIATEUR", "JARDIN", "UN", "FEUILLE", "TIRE", "GLISSE",
      "HAUT", "BAS", "CÔTÉS", "DEUX", "NETTOIE", "SÉCHER", "ADHÉSIF", "MOUSSE", "CAOUTCHOUC", "L'ÉTIRER", "10 €", "RÉSISTER", "TROIS", "VOLETS",
      "RIDEAUX", "NUIT", "ATTENTION", "GRILLE", "JAMAIS", "L'AÉRATION", "ROGER", "1/4 D'HEURE", "RÉSISTE ?"}
SUBS = build_subs(WORDS, MERGE)
HOOK = ("TA FENÊTRE EST FERMÉE…", "ET IL FAIT FROID ?", 3.64)
CTA = ("ET TOI, TA FEUILLE,", "ELLE GLISSE OU ELLE RÉSISTE ?", 56.28)

BLUE = (40, 120, 230); ICE = (150, 205, 255); HEAT = (255, 120, 40)
XL, XR = WX - WW / 2 + 0.08, WX + WW / 2 - 0.08      # bords intérieurs du dormant

def face(p, c, extra=0.0): return math.atan2(c[0] - p[0], c[2] - p[2]) + extra

def talk(tv):
    for w, s, e in WORDS:
        if s <= tv < e: return 0.25 + 0.25 * abs(math.sin(tv * 22))
    return 0.08

# ---------------------------------------------------------------- accessoires
_A = {}
def sheet_mesh():
    if 'sheet' not in _A:
        m = merge([box(0.006, 0.297, 0.21, hexc('FFFFFF'), emit=0.25)] +
                  [box(0.007, 0.004, 0.15, hexc('9DB4CC')).xf(T(0, 0.08 + 0.035 * k, 0.0)) for k in range(4)])
        m.cast = False; _A['sheet'] = m
    return _A['sheet']

SHEET0 = np.array((XL - 0.045, 1.3, ZS + 0.06))     # feuille coincée côté gauche, à moitié dedans
def sheet_at(dz=0.0, drop=0.0, spin=0.0, wig=0.0):
    p = SHEET0 + np.array((0, -drop, dz))
    return [(sheet_mesh(), ch(T(*p), Rx(spin), Rz(wig)))]

def curtains(u):
    """u 0 = ouverts (sur les côtés), 1 = fermés."""
    if 'cur' not in _A:
        c = hexc('7A3B52'); parts = [box(0.72, 2.35, 0.05, c)]
        parts += [box(0.03, 2.35, 0.06, c * 0.82).xf(T(-0.3 + 0.12 * k, 0, 0.004)) for k in range(6)]
        m = merge(parts); m.cast = False; _A['cur'] = m
        rod = merge([cylinder(0.018, 2.4, 8, hexc('3A3A3A')).xf(ch(T(WX - 1.2, 2.42, -2.18), Rz(-PI / 2)))]); rod.cast = False; _A['rod'] = rod
    out = [(_A['rod'], np.eye(4))]
    for s in (-1, 1):
        x_open = WX + s * (WW / 2 + 0.45); x_shut = WX + s * 0.34
        out.append((_A['cur'], T(lerp(x_open, x_shut, ease(u)), 0.05, -2.16)))
    return out

def shutters(u):
    """Volets extérieurs qui se rabattent devant la vitre (u 0..1)."""
    if 'shut' not in _A:
        c = hexc('3E7D5A'); parts = [box(WW / 2, WY1 - WY0, 0.04, c)]
        parts += [box(WW / 2 - 0.08, 0.02, 0.045, c * 0.8).xf(T(0, 0.15 + 0.14 * k, 0)) for k in range(8)]
        m = merge(parts); m.cast = False; _A['shut'] = m
    out = []
    for s in (-1, 1):
        hinge = WX + s * WW / 2; a = (1 - ease(u)) * PI * 0.5
        out.append((_A['shut'], ch(T(hinge, WY0, ZW - 0.08), Ry(s * a), T(-s * WW / 4, 0, 0))))
    return out

def cloth(u, tv):
    if 'cloth' not in _A:
        m = merge([box(0.16, 0.05, 0.1, hexc('4FA3E8')), box(0.16, 0.01, 0.1, hexc('FFFFFF')).xf(T(0, 0.05, 0))]); _A['cloth'] = m
    x = XL + 0.1 + (XR - XL - 0.2) * (0.5 + 0.5 * math.sin(tv * 7))
    return [(_A['cloth'], T(x, WY0 + 0.0, ZS + 0.12))]

# ---------------------------------------------------------------- effets 2D
def frame_loop(cam, inset=0.0, z=ZS + 0.035):
    pts = [(XL + inset, SY0 + inset), (XR - inset, SY0 + inset), (XR - inset, SY1 - inset), (XL + inset, SY1 - inset), (XL + inset, SY0 + inset)]
    return [proj(cam, np.array((x, y, z))) for x, y in pts]

def draw_joint(img, cam, u, col, width=14, cracks=False):
    P = frame_loop(cam, 0.0)
    ov.arrow(img, P, u, col, width, 255) if u < 1 else ImageDraw.Draw(img).line(P, fill=col + (255,), width=width, joint='curve')
    if cracks:
        d = ImageDraw.Draw(img); rng = np.random.default_rng(4)
        for k in range(14):
            a = np.array(P[k % 4]); b = np.array(P[k % 4 + 1]); q = lerp(a, b, rng.uniform(0.1, 0.9))
            d.line([tuple(q - (6, 10)), tuple(q + (6, 10))], fill=(255, 255, 255, 255), width=4)

def cold_air(img, cam, tv, t0, amt=1.0, n=10):
    """Filets d'air glacé qui entrent tout autour du battant."""
    if tv < t0 or amt <= 0: return
    rng = np.random.default_rng(21)
    for k in range(n):
        side = k % 4; f = rng.uniform(0.15, 0.85); ph = rng.uniform(0, 1)
        if side == 0: p = np.array((lerp(XL, XR, f), SY0, ZS))
        elif side == 1: p = np.array((XR, lerp(SY0, SY1, f), ZS))
        elif side == 2: p = np.array((lerp(XL, XR, f), SY1, ZS))
        else: p = np.array((XL, lerp(SY0, SY1, f), ZS))
        u = ((tv - t0) * 0.9 + ph) % 1.0
        q = [proj(cam, p + np.array((0, -0.05 * j, 0.25 * j))) for j in range(4)]
        ov.arrow(img, q, u, (90, 170, 255), 14, int(240 * amt * (1 - u * 0.5)))

def heat_out(img, cam, tv, t0):
    if tv < t0: return
    for k in range(3):
        u = ((tv - t0) * 0.55 + k / 3) % 1.0; dx = (k - 1) * 0.3
        pts = [proj(cam, np.array(p)) for p in ((WX + dx, 0.75, -2.05), (WX + dx * 0.6, 1.3, -2.0), (WX + dx * 0.5, 1.55, -2.5), (WX + dx * 0.4, 1.7, -4.5))]
        ov.arrow(img, pts, u, HEAT, 16, int(230 * (1 - 0.5 * u)))

def scene(tv, night=0.0, warm=0.0):
    items = list(outside()) + list(bedroom()) + sashes(0.0)
    return items, env_bed(night, warm)

# ---------------------------------------------------------------- plans
def S1(tv):
    items, env = scene(tv)
    p = (1.3, 0, -1.45); c = (0.5, 1.5, 1.3)
    items += rog(pos=p, yaw=face(p, c, -0.2), armR=(0.35, 0.9), armL=(0.35, 0.9), elbowR=1.4, elbowL=1.4, shiver=0.8, brow=-0.6, mouth=talk(tv), t=tv)[0]
    cam = cam_lerp(((0.45, 1.6, 1.5), (0.95, 1.2, -2.0), 50), ((0.5, 1.55, 0.9), (0.95, 1.2, -2.0), 50), at(tv, 0, 3.64))
    def post(img, cam):
        cold_air(img, cam, tv, 0.0, 1.0, 12)
        ov.snow(img, tv, 0.25)
    return items, cam, env, post

def S2(tv):
    items, env = scene(tv)
    u = back_out(clamp01((tv - 4.3) / 0.35)) if tv >= 4.3 else 0
    if u > 0: items.append((sheet_mesh(), ch(T(WX, 1.45, -1.3), Ry(PI / 2 + 0.3 * math.sin(tv * 2)), S(1.6 * u))))
    cam = cam_lerp(((0.6, 1.5, 0.4), (0.6, 1.4, -2.3), 46), ((0.6, 1.5, 0.1), (0.6, 1.4, -2.3), 46), at(tv, 3.64, 6.1))
    def post(img, cam):
        if tv >= 4.4: ov.paste(img, ov.pill("UN TEST TOUT SIMPLE", 54, BLUE), W / 2, 300, scale=ov.pop(tv - 4.4))
        if tv >= 5.28: ov.paste(img, ov.text_img("0 €", 170, ov.GREEN), W / 2, 1480, scale=ov.pop(tv - 5.28, 0.2))
    return items, cam, env, post

def S3(tv):
    items, env = scene(tv)
    cam = cam_lerp(((0.75, 1.45, -0.9), (1.0, 1.3, -2.3), 46), ((0.8, 1.4, -1.2), (1.02, 1.3, -2.3), 46), at(tv, 6.1, 13.84))
    def post(img, cam):
        if tv >= 7.76:
            draw_joint(img, cam, 1.0, (105, 100, 95), 26, cracks=tv >= 9.44)
            x, y = proj(cam, np.array((XR, 1.5, ZS + 0.03))); ov.ring(img, x, y, 130, 200, at(tv, 7.76, 8.2), ov.YEL, 12)
            ov.paste(img, ov.pill("LE JOINT", 56, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - 7.76))
        if tv >= 9.44: ov.paste(img, ov.pill("ÉCRASÉ", 52, ov.RED), 320, 1480, scale=ov.pop(tv - 9.44))
        if tv >= 10.52: ov.paste(img, ov.pill("DURCI", 52, ov.RED), 720, 1480, scale=ov.pop(tv - 10.52))
        cold_air(img, cam, tv, 11.3, ease(at(tv, 11.3, 11.8)), 14)
        if tv >= 11.6: ov.paste(img, ov.pill("AIR GLACÉ", 52, BLUE), W / 2, 1600, scale=ov.pop(tv - 11.6))
    return items, cam, env, post

def S4(tv):
    items, env = scene(tv, warm=0.8)
    cam = cam_lerp(((0.6, 1.3, 1.9), (0.6, 1.0, -2.3), 52), ((0.6, 1.25, 1.2), (0.6, 1.05, -2.3), 50), at(tv, 13.84, 17.2))
    def post(img, cam):
        heat_out(img, cam, tv, 14.2)
        x, y = proj(cam, np.array(RADB) + np.array((0, 0.3, 0.05)))
        ov.glow(img, x, y, 260, HEAT, 0.5)
        if tv >= 14.92: ov.paste(img, ov.pill("TON RADIATEUR CHAUFFE…", 52, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - 14.92))
        if tv >= 16.32: ov.paste(img, ov.text_img("LE JARDIN !", 120, ov.RED), W / 2, 1480, scale=ov.pop(tv - 16.32, 0.2))
    return items, cam, env, post

def S5(tv):
    items, env = scene(tv)
    ins = ease(at(tv, 19.9, 20.7)); pull = ease(at(tv, 22.45, 23.3))
    items += sheet_at(dz=0.45 * (1 - ins) + 0.12 * pull)
    p = (-0.45, 0, -1.7); c = (1.0, 1.5, 1.0)
    reach = 1.25 if 19.6 < tv < 23.5 else 0.2
    items += rog(pos=p, yaw=face(p, c, 0.9 if reach > 1 else 0.2), armR=(0.1, reach), armL=(0.15, 0.2), brow=0.2, mouth=talk(tv), t=tv)[0]
    cam = cam_lerp(((1.0, 1.6, 0.7), (-0.05, 1.15, -2.0), 48), ((0.9, 1.55, 0.4), (-0.05, 1.15, -2.0), 48), at(tv, 17.2, 23.6))
    def post(img, cam):
        ov.paste(img, ov.pill("1 · LE TEST DE LA FEUILLE", 50, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - 17.28))
        if tv >= 21.6: ov.paste(img, ov.pill("FERME", 50, BLUE), 300, 1480, scale=ov.pop(tv - 21.6))
        if tv >= 22.44: ov.paste(img, ov.pill("TIRE DOUCEMENT", 50, BLUE), 700, 1480, scale=ov.pop(tv - 22.44))
    return items, cam, env, post

def S6(tv):
    items, env = scene(tv)
    out = ease_out(at(tv, 23.7, 24.3)); fall = at(tv, 24.25, 25.0)
    items += sheet_at(dz=0.12 + 0.35 * out, drop=1.2 * fall ** 2, spin=1.2 * fall)
    cam = cam_lerp(((0.6, 1.45, -1.0), (0.0, 1.25, -2.25), 46), ((0.75, 1.5, -0.6), (0.2, 1.4, -2.25), 50), at(tv, 23.6, 29.7))
    def post(img, cam):
        if tv >= 24.0:
            ov.paste(img, ov.pill("ÇA GLISSE = JOINT FICHU", 52, ov.RED), W / 2, 300, scale=ov.pop(tv - 24.0))
        for k, (lab, pt, t_) in enumerate((("HAUT", (WX - 0.3, SY1, ZS), 27.32), ("BAS", (WX - 0.3, SY0, ZS), 28.0), ("CÔTÉS", (XL, 1.6, ZS), 28.84))):
            if tv >= t_:
                x, y = proj(cam, np.array(pt)); ov.ring(img, x, y, 90, 90, at(tv, t_, t_ + 0.3), ov.YEL, 10)
                ov.paste(img, ov.pill(lab, 46, ov.ORANGE), 250 + k * 290, 1500, scale=ov.pop(tv - t_))
    return items, cam, env, post

def S7(tv):
    items, env = scene(tv)
    if 30.4 <= tv < 31.7: items += cloth(1.0, tv)
    p = (1.5, 0, -1.55)
    items += rog(pos=p, yaw=face(p, (0.6, 1.5, 1.0), -0.3), armL=(0.1, 1.15 if 30.4 <= tv < 31.7 or 32.5 <= tv < 35.5 else 0.2), armR=(0.15, 0.1), t=tv)[0]
    cam = cam_lerp(((0.75, 1.55, 0.3), (0.8, 1.35, -2.3), 50), ((0.75, 1.5, 0.0), (0.8, 1.35, -2.3), 50), at(tv, 29.7, 36.5))
    def post(img, cam):
        ov.paste(img, ov.pill("2 · UN JOINT NEUF", 54, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - 29.76))
        if tv >= 30.48: ov.paste(img, ov.pill("NETTOIE", 46, BLUE), 300, 1480, scale=ov.pop(tv - 30.48))
        if tv >= 31.72: ov.paste(img, ov.pill("SÈCHE", 46, BLUE), 700, 1480, scale=ov.pop(tv - 31.72))
        if tv >= 32.56: draw_joint(img, cam, at(tv, 32.56, 35.4), (25, 25, 30), 20)
        if tv >= 34.24: ov.paste(img, ov.pill("MOUSSE OU CAOUTCHOUC", 48, ov.GREEN), W / 2, 1600, scale=ov.pop(tv - 34.24))
        if tv >= 35.6: ov.paste(img, ov.pill("SANS L'ÉTIRER", 48, ov.RED), W / 2, 410, scale=ov.pop(tv - 35.6))
    return items, cam, env, post

def S8(tv):
    items, env = scene(tv)
    wig = 0.06 * math.sin(tv * 40) * (1 if 39.3 <= tv < 40.4 else 0)
    if tv >= 38.6: items += sheet_at(dz=0.12, wig=wig)
    cam = cam_lerp(((0.6, 1.45, -1.0), (0.0, 1.25, -2.25), 46), ((0.55, 1.4, -1.2), (0.0, 1.27, -2.25), 46), at(tv, 36.5, 41.4))
    def post(img, cam):
        draw_joint(img, cam, 1.0, (25, 25, 30), 18)
        if 36.6 <= tv < 38.7:
            ov.paste(img, ov.text_img("MOINS DE 10 €", 120, ov.YEL), W / 2, 330, scale=ov.pop(tv - 36.6, 0.2))
            ov.paste(img, ov.pill("PAR FENÊTRE", 52, ov.ORANGE), W / 2, 470, scale=ov.pop(tv - 36.9))
        if tv >= 38.7: ov.paste(img, ov.pill("ON REFAIT LE TEST", 52, BLUE), W / 2, 300, scale=ov.pop(tv - 38.7))
        if tv >= 40.4:
            ov.paste(img, ov.pill("LA FEUILLE RÉSISTE", 54, ov.GREEN), W / 2, 1480, scale=ov.pop(tv - 40.4))
            ov.paste(img, ov.check_icon(56), W / 2, 1630, scale=ov.pop(tv - 40.55))
    return items, cam, env, post

def S9(tv):
    night = ease(at(tv, 41.4, 42.2))
    items, env = scene(tv, night=night, warm=0.6)
    items += shutters(at(tv, 42.88, 43.6)) + curtains(at(tv, 44.0, 44.9))
    p = (1.15, 0, -0.7); c = (0.6, 1.5, 2.4)
    items += rog(pos=p, yaw=face(p, c, 0.3), armR=(0.3, 0.1), armL=(0.15, 0.05), mouth=talk(tv), t=tv)[0]
    cam = cam_lerp(((0.6, 1.6, 2.4), (0.4, 1.2, -2.3), 52), ((0.6, 1.55, 1.9), (0.4, 1.2, -2.3), 52), at(tv, 41.4, 47.7))
    def post(img, cam):
        ov.paste(img, ov.pill("3 · LE SOIR", 54, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - 41.44))
        if tv >= 43.36: ov.paste(img, ov.pill("VOLETS", 48, BLUE), 320, 1480, scale=ov.pop(tv - 43.36))
        if tv >= 44.36: ov.paste(img, ov.pill("RIDEAUX", 48, BLUE), 740, 1480, scale=ov.pop(tv - 44.36))
        if tv >= 45.44: ov.paste(img, ov.pill("MOINS DE PERTES LA NUIT", 50, ov.GREEN), W / 2, 1600, scale=ov.pop(tv - 45.44))
    return items, cam, env, post

def S10(tv):
    items, env = scene(tv)
    cam = cam_lerp(((0.6, 1.6, -0.5), (0.6, 1.85, -2.3), 46), ((0.6, 1.65, -0.85), (0.6, 1.87, -2.3), 46), at(tv, 47.7, 53.5))
    def post(img, cam):
        ov.paste(img, ov.pill("ATTENTION", 60, ov.RED), W / 2, 300, scale=ov.pop(tv - 47.84))
        x, y = proj(cam, np.array(GRILLE) + np.array((0, -0.04, 0)))
        if tv >= 48.88: ov.ring(img, x, y, 300, 90, at(tv, 48.88, 49.3), ov.YEL, 12)
        if tv >= 50.6:
            ov.paste(img, ov.cross_icon(60), W / 2, 1330, scale=ov.pop(tv - 50.6))
            ov.paste(img, ov.pill("ON NE LA BOUCHE JAMAIS", 52, ov.RED), W / 2, 1480, scale=ov.pop(tv - 50.7))
        if tv >= 51.88:
            ov.paste(img, ov.pill("C'EST L'AÉRATION", 52, ov.GREEN), W / 2, 1600, scale=ov.pop(tv - 51.88))
            for k in range(3):
                u = ((tv - 51.88) * 0.8 + k / 3) % 1.0
                ov.arrow(img, [(x - 150 + 150 * k, y + 60), (x - 150 + 150 * k, y + 60 + 200 * 1.0)], u, ICE, 12, int(220 * (1 - u)))
    return items, cam, env, post

def S11(tv):
    items, env = scene(tv)
    items += curtains(0.0)
    p = (1.6, 0, -1.3); c = (0.9, 1.5, 1.5); up = 0.3 + 2.1 * at(tv, 54.4, 54.8) * (1 - at(tv, 56.0, 56.4))
    items += rog(pos=p, yaw=face(p, c), armR=(up, 0.1), armL=(up, 0.1), brow=0.2, mouth=max(talk(tv), 0.3), blush=1.0, t=tv)[0]
    cam = cam_lerp(((0.95, 1.6, 1.4), (1.3, 1.15, -1.6), 48), ((0.98, 1.55, 1.0), (1.3, 1.2, -1.6), 48), at(tv, 53.5, VEND + TAIL))
    def post(img, cam):
        if 55.48 <= tv < 56.28: ov.paste(img, ov.pill("JOINTS REFAITS EN 15 MIN", 50, ov.GREEN), W / 2, 300, scale=ov.pop(tv - 55.48))
    return items, cam, env, post

SHOTS = [(3.64, S1), (6.1, S2), (13.84, S3), (17.2, S4), (23.6, S5), (29.7, S6), (36.5, S7), (41.4, S8), (47.7, S9), (53.5, S10), (99, S11)]

def sfx(P):
    P(aud.wind(3.6), 0.0, 0.45)
    P(aud.pop(), 4.4, 0.5); P(aud.ding(), 5.28, 0.5)
    P(aud.pop(), 7.76, 0.5); P(aud.creak(0.6), 9.44, 0.5); P(aud.pop(), 9.44, 0.4); P(aud.pop(), 10.52, 0.4); P(aud.wind(2.4), 11.3, 0.5); P(aud.pop(), 11.6, 0.4)
    P(aud.riser(1.2), 14.2, 0.3); P(aud.pop(), 14.92, 0.5); P(aud.thud(0.4, 90), 16.32, 0.6)
    P(aud.pop(), 17.28, 0.5); P(aud.whoosh(0.4), 19.95, 0.4); P(aud.clunk(), 21.6, 0.6); P(aud.whoosh(0.6), 22.5, 0.35)
    P(aud.whoosh(0.5), 23.75, 0.4); P(aud.pop(), 24.0, 0.6); P(aud.thud(0.3, 140), 25.0, 0.3)
    for t_ in (27.32, 28.0, 28.84): P(aud.pop(), t_, 0.5)
    P(aud.pop(), 29.76, 0.5); P(aud.hiss(1.2), 30.45, 0.25); P(aud.ding(), 31.72, 0.4); P(aud.hiss(2.8), 32.6, 0.18); P(aud.pop(), 34.24, 0.5); P(aud.pop(), 35.6, 0.5)
    P(aud.ding(), 36.6, 0.5); P(aud.pop(), 38.7, 0.5); P(aud.creak(1.0), 39.3, 0.4); P(aud.ding(), 40.4, 0.6)
    P(aud.pop(), 41.44, 0.5); P(aud.clunk(), 43.5, 0.7); P(aud.whoosh(0.9), 44.0, 0.4); P(aud.pop(), 44.36, 0.4); P(aud.ding(), 45.44, 0.5)
    P(aud.pop(), 47.84, 0.6); P(aud.riser(1.0), 48.0, 0.3); P(aud.thud(0.3, 120), 50.6, 0.6); P(aud.pop(), 51.88, 0.5); P(aud.wind(1.6), 51.9, 0.25)
    P(aud.ding(), 54.4, 0.7); P(aud.pop(), 55.48, 0.4); P(aud.pop(), CTA[2], 0.5); P(aud.pop(), CTA[2] + 0.3, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_fenetre')
