"""Épisode court (≈ 28 s, 12 h) : « Le jette pas ! » — lave-linge qui ne vidange plus : la petite trappe en bas cache le filtre de la
pompe de vidange. Machine débranchée, serviette et plat bien bas devant, on dévisse doucement (l'eau coule), on retire cheveux,
peluches, pièces, élastiques, on rince sous le robinet et on revisse bien serré. Tous les 3 mois environ.
Sources : Samsung (« nettoyer le filtre de la pompe », serviette et récipient bas, au moins tous les mois à 5-6 fois par an), Bosch et
Neff (débrancher l'appareil), Siemens (signes : linge trempé, cycle qui traîne), Que Choisir (grand bac, serpillière), Le Tribunal du
Net (trappe du bas, filtre à vider tous les 3-4 mois)."""
from epcore import *
from set_cuisine import kitchen, sink_doors, siphon, env_kitchen, TOP, WM_X, SX, SZ
from w_filtre import WORDS, VEND, M
from kit import make_K, make_talk, face, card
from PIL import ImageDraw

OFF, TAIL = 0.3, 1.2
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("oui", "ou", "non", "?"), "OUI OU NON ?"), (("pas", "!"), "PAS !"), (("petite", "trappe."), "PETITE TRAPPE."),
         (("trois", "mois,"), "3 MOIS,"), (("bien", "serré."), "BIEN SERRÉ.")]
HL = {"JETTE", "PAS !", "MORTE.", "BAS", "PETITE TRAPPE.", "DÉBRANCHES,", "SERVIETTE", "PLAT", "DÉVISSES", "DOUCEMENT", "COULE.", "CHEVEUX,",
      "PELUCHES,", "PIÈCE,", "ÉLASTIQUE.", "RINCES", "BIEN SERRÉ.", "VIDANGE", "NEUVE.", "3 MOIS,", "OUVERTE ?", "OUI OU NON ?"}
SUBS = build_subs(WORDS, MERGE)

ETS = [w[1] for w in WORDS if w[0] == 'Et']
T_TA = K("Ta"); T_REG = K("Regarde"); T_DEB = K("débranches")
T_ET1 = ETS[0]; T_DED = K("Dedans"); T_RIN = K("rinces"); T_REV = K("revisses"); T_ET2 = ETS[1]
T_ALL = K("Allez"); T_BON = K("Bon"); T_OUI = K("Oui")
HOOK = ("LE JETTE PAS !", "ELLE EST PAS MORTE", T_TA)
CTA = ("TA TRAPPE, DÉJÀ OUVERTE ?", "OUI OU NON ?", T_BON)

HOT = (232, 64, 52); GRN = (40, 160, 80); DARK = (30, 30, 40); BLUE = (40, 120, 230)
WZ = -0.71                         # centre du lave-linge (profondeur)
FRONT = WZ + 0.3                   # façade
TRX, TRY = 0.19, 0.07              # trappe (repère de la machine)
P_TR = np.array((WM_X + TRX, TRY, FRONT))
ROG = (1.45, 0, 0.05); CAMP = (1.9, 1.5, 2.6)
_C = {}
FINE = sphere(0.008, 6, 4, hexc('8FB8D8'), emit=0.35, cast=False); FINE.bias = 0.35


def _m(k, f):
    if k not in _C: _C[k] = f()
    return _C[k]


def wm_body():
    def f():
        p = [box(0.6, 0.85, 0.6, hexc('F7F7F7')).xf(T(0, 0, 0)),
             box(0.5, 0.08, 0.02, hexc('D6D6D6')).xf(T(0, 0.72, 0.3)),
             box(0.1, 0.035, 0.012, hexc('22303C'), emit=0.5).xf(T(0.12, 0.745, 0.312)),
             cylinder(0.03, 0.02, 10, hexc('BFC4C8')).xf(ch(T(-0.15, 0.76, 0.31), Rx(PI / 2))),
             box(0.6, 0.04, 0.02, hexc('E2E2E2')).xf(T(0, 0.0, 0.3)),
             box(0.6, 0.004, 0.005, hexc('DADADA')).xf(T(0, 0.15, 0.302))]
        return merge(p)
    return _m('wm', f)


def hole_mesh():
    def f():
        m = box(0.13, 0.11, 0.004, hexc('2A2E33')).xf(T(TRX, TRY - 0.055, 0.302)); m.bias = 0.25; return m
    return _m('hole', f)


def door_mesh():
    def f():
        m = merge([box(0.135, 0.11, 0.012, hexc('B9BEC3')).xf(T(0, 0, 0.006)), box(0.115, 0.09, 0.004, hexc('D9DCDF')).xf(T(0, 0.01, 0.013)),
                   box(0.04, 0.012, 0.008, hexc('6F767C')).xf(T(0, 0.088, 0.016))])
        m.bias = 0.3; return m
    return _m('door', f)


def filter_mesh(dirty=1.0):
    k = int(round(dirty * 3))
    def f():
        p = [cylinder(0.036, 0.03, 14, hexc('E8E8E8')).xf(Rx(PI / 2)),                        # bouchon (vers +z)
             box(0.016, 0.06, 0.02, hexc('D0D0D0'), base=False).xf(T(0, 0, 0.035)),           # poignée
             cylinder(0.028, 0.12, 12, hexc('C9CED3')).xf(ch(T(0, 0, 0), Rx(-PI / 2)))]       # panier, vers -z
        if k:
            rng = np.random.default_rng(3)
            for i in range(4 * k):
                a = rng.uniform(0, 2 * PI); z = -rng.uniform(0.02, 0.11)
                p.append(sphere(0.012, 5, 4, hexc('8A8478') * rng.uniform(0.8, 1.1)).xf(T(0.029 * math.cos(a), 0.029 * math.sin(a), z)))
        return merge(p)
    def g():
        m = f(); m.bias = 0.3; return m
    return _m('filt%d' % k, g)


def gunk():
    """Ce qu'on trouve dedans : cheveux, peluches, pièce, élastique (posés autour du filtre tenu en main)."""
    return {
        'cheveux': _m('hair', lambda: merge([cylinder(0.003, 0.16, 4, hexc('2A1E16')).xf(ch(Rz(0.6 + 0.35 * i), T(0, -0.08, 0))) for i in range(6)])),
        'peluches': _m('lint', lambda: merge([sphere(0.03, 6, 4, hexc('A9A9B4')).xf(T(0.03 * i, 0.01 * (i % 2), 0)) for i in range(3)])),
        'piece': _m('coin', lambda: cylinder(0.03, 0.006, 16, hexc('E2B33C'), emit=0.25).xf(Rx(PI / 2))),
        'elastique': _m('band', lambda: merge([box(0.012, 0.012, 0.012, hexc('E0453A')).xf(ch(Rz(2 * PI * i / 14), T(0.035, 0, 0))) for i in range(14)])),
    }


def hand_mesh():
    return _m('hand', lambda: merge([sphere(0.042, 8, 6, SKIN).xf(S(1.0, 0.8, 1.1)), sphere(0.02, 6, 4, SKIN).xf(T(0.045, 0.01, -0.01)),
                                     cylinder(0.034, 0.2, 10, SWEAT).xf(ch(T(0, 0, 0.03), Rx(PI / 2)))]))


def hand_side():
    """Main qui arrive par la droite (manche vers +x), pour les gros plans de la trappe."""
    def f():
        m = merge([sphere(0.03, 8, 6, SKIN).xf(S(1.0, 0.9, 1.0)), sphere(0.014, 6, 4, SKIN).xf(T(-0.01, 0.025, 0.01)),
                   cylinder(0.026, 0.16, 10, SWEAT).xf(ch(T(0.025, 0, 0), Rz(-PI / 2)))])
        m.bias = 0.4; return m
    return _m('hside', f)


def towel_tray(water=0.0, show=1.0):
    if show <= 0: return []
    out = [(_m('towel', lambda: box(0.46, 0.012, 0.34, hexc('4E8FD1'))), T(P_TR[0] - 0.04, 0.0, FRONT + 0.2 + 0.4 * (1 - show))),
           (_m('tray', lambda: merge([box(0.3, 0.008, 0.2, hexc('9AA3AA')), box(0.3, 0.035, 0.008, hexc('8A939A')).xf(T(0, 0, -0.1)),
                                       box(0.3, 0.035, 0.008, hexc('8A939A')).xf(T(0, 0, 0.1)), box(0.008, 0.035, 0.2, hexc('8A939A')).xf(T(-0.15, 0, 0)),
                                       box(0.008, 0.035, 0.2, hexc('8A939A')).xf(T(0.15, 0, 0))])), T(P_TR[0], 0.012, FRONT + 0.12 + 0.4 * (1 - show)))]
    if water > 0.02:
        out.append((_m('trayw', lambda: box(0.28, 1.0, 0.18, hexc('8E9A86'), emit=0.15)), ch(T(P_TR[0], 0.02, FRONT + 0.12), S(1, 0.022 * water, 1))))
    return out


def machine(M=None, door=0.0, filt=0.0, filt_spin=0.0, dirty=1.0, with_filter=True):
    """door 0..1 (trappe ouverte vers le bas) ; filt 0..1 (filtre sorti de 0 à 14 cm)."""
    if M is None: M = T(WM_X, 0, WZ)
    out = [(wm_body(), M), (hole_mesh(), M), (door_mesh(), ch(M, T(TRX, TRY - 0.055, 0.302), Rx(PI / 2 * 0.95 * door)))]
    if with_filter and door > 0.2:
        out.append((filter_mesh(dirty), ch(M, T(TRX, TRY, 0.27 + 0.16 * filt), Rz(filt_spin))))
    return out


def base(extra=()):
    return list(kitchen(wm=False)) + sink_doors(0.0) + siphon(0.0, 0.0) + list(extra)


def drum_xy(cam, M=None):
    if M is None: M = T(WM_X, 0, WZ)
    c = (M @ np.array((0, 0.44, 0.305, 1.0)))[:3]; e = (M @ np.array((0.235, 0.44, 0.305, 1.0)))[:3]
    cx, cy = proj(cam, c); ex, ey = proj(cam, e)
    return cx, cy, math.hypot(ex - cx, ey - cy)


def hublot(img, cam, level, tv, M=None, spin=0.0):
    """Hublot dessiné en 2D : anneau gris, vitre sombre, eau grise jusqu'à `level` (0..1), linge."""
    cx, cy, R = drum_xy(cam, M)
    lay = Image.new('RGBA', img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    d.ellipse([cx - R, cy - R, cx + R, cy + R], fill=(205, 208, 212, 255), outline=(150, 150, 155, 255), width=max(2, int(R * 0.03)))
    r = R * 0.82
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(46, 56, 68, 255))
    rng = np.random.default_rng(4); cols = [(232, 74, 63), (63, 127, 216), (242, 194, 48), (250, 250, 250), (88, 179, 106)]
    for k in range(10):
        ph = rng.uniform(0, 2 * PI); a = PI / 2 + 0.8 * math.sin(tv * 2.0 * spin + ph) + (k - 5) * 0.18
        rr = r * rng.uniform(0.3, 0.6); x = cx + rr * math.cos(a); y = cy + abs(rr * math.sin(a)) * 0.9 + r * 0.05
        b = r * rng.uniform(0.17, 0.26)
        d.ellipse([x - b, y - b * 0.8, x + b, y + b * 0.8], fill=cols[k % 5] + (255,))
    if level > 0.01:
        wl = Image.new('L', img.size, 0); dw = ImageDraw.Draw(wl)
        top = cy + r - 2 * r * level + 0.03 * r * math.sin(tv * 5)
        dw.rectangle([cx - r, top, cx + r, cy + r], fill=170)
        m = Image.new('L', img.size, 0); ImageDraw.Draw(m).ellipse([cx - r, cy - r, cx + r, cy + r], fill=255)
        from PIL import ImageChops
        wl = ImageChops.multiply(wl, m)
        water = Image.new('RGBA', img.size, (120, 130, 110, 0)); water.putalpha(wl)
        lay.alpha_composite(water)
        d.line([(cx - math.sqrt(max(0, r * r - (top - cy) ** 2)), top), (cx + math.sqrt(max(0, r * r - (top - cy) ** 2)), top)], fill=(190, 200, 180, 200), width=4)
    d.arc([cx - r * 0.8, cy - r * 0.8, cx + r * 0.8, cy + r * 0.8], 200, 250, fill=(255, 255, 255, 150), width=max(2, int(r * 0.08)))
    img.alpha_composite(lay)


def rpose(tv, **kw):
    d = dict(pos=ROG, yaw=face(ROG, CAMP, -0.2), armL=(0.2, 0.1), armR=(0.2, 0.1), brow=0.2, mouth=talk(tv), t=tv); d.update(kw); return d


def stream(tv, t0, t1, src, floor, seed=1):
    """Filet d'eau (gouttes) qui tombe d'un point."""
    return drops(tv, t0, t1, [src], 0.015, seed, g=6.0, floor=floor, vel=(0, 0, 0.25), mesh=FINE)


CAM_LOW = ((P_TR[0] - 0.18, 0.42, FRONT + 0.85), tuple(P_TR + np.array((0, 0.02, 0))), 40)
CAM_LOW2 = ((P_TR[0] - 0.12, 0.34, FRONT + 0.62), tuple(P_TR + np.array((0, 0.01, 0))), 38)


# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : Roger traîne la machine vers la sortie (elle tangue), hublot plein d'eau grise."""
    u = ease(at(tv, -0.3, T_TA - 0.15))
    stop = at(tv, T_TA - 0.4, T_TA - 0.2)
    mx = WM_X + 0.35 * u; mz = WZ + 0.55
    rock = 0.06 * math.sin(tv * 13) * (1 - stop)
    Mw = ch(T(mx, 0, mz), T(0.3, 0, 0), Rz(-abs(rock)), T(-0.3, 0, 0), Ry(-0.15))
    rp = (mx - 0.62, 0, mz + 0.05)
    p, _ = rog(**rpose(tv, pos=rp, yaw=PI / 2 - 0.3, armL=(0.4, 1.4), armR=(0.4, 1.4), lean=0.35, brow=-0.4, mouth=0.1))
    items = base(machine(Mw, with_filter=False) + p)
    cam = cam_lerp(((WM_X - 0.3, 1.4, 3.2), (WM_X + 0.0, 0.75, WZ + 0.4), 46), ((WM_X - 0.2, 1.35, 2.9), (WM_X + 0.15, 0.72, WZ + 0.45), 45), at(tv, 0, T_TA))
    def post(img, cam):
        hublot(img, cam, 0.55, tv, Mw)
        cx, cy, R = drum_xy(cam, Mw)
        if tv > 0.35: ov.ring(img, cx, cy, R * 1.5, R * 1.5, at(tv, 0.35, 0.75), HOT)
    return items, cam, env_kitchen(), post


def S2(tv):
    """Elle est pas morte : Roger, main levée, à côté de la machine (eau grise dans le hublot)."""
    p, _ = rog(**rpose(tv, armR=(2.4, 0.3), elbowR=0.6, brow=0.5))
    items = base(machine() + p)
    cam = cam_lerp(((1.8, 1.4, 3.3), (1.85, 0.9, -0.4), 46), ((1.85, 1.38, 3.0), (1.9, 0.88, -0.4), 45), at(tv, T_TA, T_REG))
    def post(img, cam):
        hublot(img, cam, 0.55, tv)
        ov.paste(img, ov.pill("LINGE TREMPÉ = FILTRE BOUCHÉ", 50, DARK), W / 2, 1500, scale=ov.pop(tv - T_TA - 0.3))
    return items, cam, env_kitchen(), post


def S3(tv):
    """Regarde en bas : la caméra descend vers la petite trappe, qui s'ouvre."""
    u = at(tv, T_REG, T_DEB)
    door = ease(at(tv, T_DEB - 0.5, T_DEB))
    items = base(machine(door=door))
    cam = cam_lerp(((WM_X - 0.1, 1.0, 1.2), (WM_X + 0.05, 0.35, FRONT), 44), CAM_LOW, ease(u))
    def post(img, cam):
        hublot(img, cam, 0.55, tv)
        x, y = proj(cam, tuple(P_TR))
        ov.ring(img, x, y, 150, 120, at(tv, T_REG + 0.5, T_REG + 0.9), ov.YEL, 12)
        if tv >= K("petite") - 0.2:
            ov.paste(img, ov.pill("LA PETITE TRAPPE", 60, ov.ORANGE), W / 2, 330, scale=ov.pop(tv - K("petite") + 0.2))
    return items, cam, env_kitchen(), post


def S4(tv):
    """Tu débranches ; serviette et plat bien bas devant."""
    show = ease(at(tv, K("serviette") - 0.3, K("plat") + 0.2))
    items = base(machine(door=1.0) + towel_tray(0.0, show))
    cam = cam_lerp(CAM_LOW, ((P_TR[0] - 0.25, 0.55, FRONT + 0.95), tuple(P_TR + np.array((0, 0.0, 0.1))), 42), at(tv, T_DEB, T_ET1))
    def post(img, cam):
        ov.paste(img, ov.pill("MACHINE DÉBRANCHÉE", 56, DARK), W / 2, 330, scale=ov.pop(tv - T_DEB))
        if tv >= K("serviette") - 0.2:
            ov.paste(img, ov.pill("SERVIETTE + PLAT BAS", 56, BLUE), W / 2, 1500, scale=ov.pop(tv - K("serviette") + 0.2))
    return items, cam, env_kitchen(), post


def S5(tv):
    """Et là : tu dévisses doucement le filtre… et l'eau coule dans le plat."""
    t_dev = K("dévisses"); t_coule = K("coule")
    spin = -2.5 * ease(at(tv, t_dev - 0.1, t_coule))
    out = 0.35 * ease(at(tv, t_dev, t_coule + 0.2))
    water = at(tv, t_coule - 0.4, T_DED + 0.3)
    hM = T(P_TR[0] + 0.035, P_TR[1] + 0.01, FRONT + 0.05 + 0.16 * out)
    fl = [(hand_side(), hM)]
    src = (P_TR[0], P_TR[1] - 0.025, FRONT + 0.01)
    fl += stream(tv, t_coule - 0.5, T_DED + 0.4, src, 0.03) if tv >= t_coule - 0.5 else []
    items = base(machine(door=1.0, filt=out, filt_spin=spin) + towel_tray(water) + fl)
    cam = cam_lerp(CAM_LOW2, ((P_TR[0] - 0.08, 0.28, FRONT + 0.5), tuple(P_TR + np.array((0, -0.01, 0.05))), 36), at(tv, T_ET1, T_DED))
    def post(img, cam):
        ov.paste(img, ov.pill("DÉVISSE DOUCEMENT", 58, ov.ORANGE), W / 2, 330, scale=ov.pop(tv - t_dev + 0.2))
        if tv >= t_coule - 0.2:
            ov.paste(img, ov.pill("L'EAU COULE", 60, BLUE), W / 2, 1500, scale=ov.pop(tv - t_coule + 0.2))
    return items, cam, env_kitchen(), post


GUNK_T = ("cheveux", "peluches", "pièce", "élastique")


def S6(tv):
    """Dedans ? Gros plan sur le filtre sorti : cheveux, peluches, pièce, élastique."""
    c = np.array((WM_X - 0.4, 0.9, 0.3))
    Mf = ch(T(*c), Ry(0.9 + 0.15 * math.sin(tv * 1.5)), Rx(0.25))
    G = gunk(); keys = ['cheveux', 'peluches', 'piece', 'elastique']
    offs = [(-0.06, 0.05, 0.03), (0.07, 0.04, -0.02), (-0.05, -0.05, 0.0), (0.07, -0.05, 0.02)]
    items = base([(filter_mesh(1.0), Mf), (hand_mesh(), ch(T(*(c + np.array((0.05, -0.04, -0.05)))), Ry(0.6)))])
    tk = [K(w) for w in GUNK_T]
    for k, (key, o) in enumerate(zip(keys, offs)):
        if tv >= tk[k] - 0.15:
            s = ease_out(at(tv, tk[k] - 0.15, tk[k] + 0.1))
            items.append((G[key], ch(T(*(c + np.array(o))), Rx(0.3 * math.sin(tv + k)), S(max(0.01, s)))))
    cc = tuple(c + np.array((0.03, -0.01, 0)))
    cam = cam_lerp(((c[0] + 0.12, c[1] + 0.05, c[2] + 0.66), cc, 40), ((c[0] + 0.1, c[1] + 0.04, c[2] + 0.58), cc, 38), at(tv, T_DED, T_RIN))
    def post(img, cam):
        ov.paste(img, ov.text_img("DEDANS ?", 120, ov.YEL), W / 2, 330, scale=ov.pop(tv - T_DED, 0.2))
        labels = ["CHEVEUX", "PELUCHES", "PIÈCE", "ÉLASTIQUE"]
        for k, (lab, o) in enumerate(zip(labels, offs)):
            if tv >= tk[k] - 0.1:
                x, y = proj(cam, tuple(c + np.array(o)))
                ov.paste(img, ov.pill(lab, 44, (DARK, (120, 120, 130), (200, 150, 30), HOT)[k]), min(870, max(210, x)), y - 110, scale=ov.pop(tv - tk[k] + 0.1))
    return items, cam, env_kitchen(), post


def S7(tv):
    """Tu rinces sous le robinet (filtre propre), puis tu revisses bien serré."""
    if tv < T_REV - 0.15:
        c = np.array((SX, TOP + 0.12, SZ))
        clean = at(tv, T_RIN, T_REV - 0.3)
        Mf = ch(T(*c), Ry(0.4 + tv * 2.0), Rx(PI / 2 - 0.3))
        items = base([(filter_mesh(1.0 - clean), Mf), (hand_mesh(), ch(T(c[0] + 0.07, c[1] - 0.03, c[2] + 0.05), Ry(0.6)))] +
                     drops(tv, T_RIN - 0.3, T_REV, [(SX, TOP + 0.33, SZ - 0.05)], 0.012, 5, g=6.0, floor=TOP + 0.13, mesh=FINE))
        cam = cam_lerp(((SX + 0.25, TOP + 0.45, SZ + 0.75), (SX, TOP + 0.15, SZ), 40), ((SX + 0.2, TOP + 0.4, SZ + 0.62), (SX, TOP + 0.15, SZ), 38), at(tv, T_RIN, T_REV))
        def post(img, cam):
            ov.paste(img, ov.pill("RINCE SOUS LE ROBINET", 56, BLUE), W / 2, 330, scale=ov.pop(tv - T_RIN))
            if clean > 0.6:
                x, y = proj(cam, tuple(c)); ov.glow(img, x, y, 140, (255, 255, 240), 0.4 * clean)
        return items, cam, env_kitchen(), post
    t_s = K("serré")
    spin = 3.0 * ease(at(tv, T_REV - 0.1, t_s + 0.2))
    inn = 1 - ease(at(tv, T_REV - 0.15, T_REV + 0.35))
    hM = T(P_TR[0] + 0.035, P_TR[1] + 0.01, FRONT + 0.05 + 0.16 * 0.35 * inn)
    items = base(machine(door=1.0, filt=0.35 * inn, filt_spin=spin, dirty=0.0) + towel_tray(1.0) + [(hand_side(), hM)])
    cam = cam_lerp(CAM_LOW2, CAM_LOW, at(tv, T_REV, T_ET2))
    def post(img, cam):
        ov.paste(img, ov.pill("REVISSE BIEN SERRÉ", 58, ov.ORANGE), W / 2, 330, scale=ov.pop(tv - T_REV + 0.1))
        if tv >= t_s:
            ov.paste(img, ov.check_icon(80), W / 2, 1500, scale=ov.pop(tv - t_s))
    return items, cam, env_kitchen(), post


def S8(tv):
    """Preuve : la machine vidange, le hublot se vide, comme neuve."""
    t_v = K("vidange")
    lvl = 0.55 * (1 - ease(at(tv, t_v - 0.2, t_v + 1.4)))
    items = base(machine())
    cam = cam_lerp(((WM_X - 0.15, 0.9, 1.25), (WM_X, 0.48, WZ), 42), ((WM_X - 0.1, 0.85, 1.05), (WM_X, 0.46, WZ), 40), at(tv, T_ET2, T_ALL))
    def post(img, cam):
        hublot(img, cam, lvl, tv, spin=1.0)
        if tv >= t_v + 0.6:
            cx, cy, R = drum_xy(cam); ov.glow(img, cx, cy, int(R * 1.4), (255, 255, 230), 0.3)
            ov.paste(img, ov.pill("ÇA VIDANGE !", 64, GRN), W / 2, 330, scale=ov.pop(tv - t_v - 0.6))
            ov.paste(img, ov.check_icon(80), W / 2, 1500, scale=ov.pop(tv - t_v - 0.8))
    return items, cam, env_kitchen(), post


def S9(tv):
    """Une fois tous les trois mois."""
    p, _ = rog(**rpose(tv, armR=(0.5, 1.2), elbowR=0.8, brow=0.3))
    items = base(machine() + p)
    cam = cam_lerp(((1.8, 1.4, 3.3), (1.85, 0.9, -0.4), 46), ((1.8, 1.38, 3.1), (1.85, 0.9, -0.4), 45), at(tv, T_ALL, T_BON))
    def post(img, cam):
        hublot(img, cam, 0.0, tv)
        card(img, [("JANVIER", "✓", GRN), ("AVRIL", "✓", GRN), ("JUILLET", "✓", GRN), ("OCTOBRE", "✓", GRN)], at(tv, T_ALL + 0.2, T_ALL + 1.0),
             540, 1350, 640, "TOUS LES 3 MOIS", fs=50)
    return items, cam, env_kitchen(), post


def S10(tv):
    """Question finale."""
    up = 0.3 + 1.9 * at(tv, T_OUI - 0.3, T_OUI + 0.1)
    p, _ = rog(**rpose(tv, armR=(up, 0.1), armL=(0.3, 0.9), elbowL=1.5, brow=0.35,
                       mouth=max(talk(tv), 0.25) if tv < VEND else 0.5, blush=1.0 if tv > VEND else 0.0))
    items = base(machine() + p)
    cam = cam_lerp(((1.6, 1.5, 3.2), (1.5, 1.25, 0.0), 46), ((1.6, 1.5, 2.95), (1.5, 1.27, 0.0), 44), at(tv, T_BON, VEND + TAIL))
    def post(img, cam):
        if tv >= T_OUI - 0.2:
            card(img, [("OUI", "", GRN), ("NON", "", HOT)], at(tv, T_OUI - 0.2, T_OUI + 0.6), 540, 1620, 600, None, hl=None, fs=60)
    return items, cam, env_kitchen(), post


def sub_y(tv):
    if T_TA <= tv < T_REG or tv >= T_BON:
        return 1080
    if T_ALL <= tv < T_BON:
        return 1720
    return 1300


SHOTS = [(T_TA, S1), (T_REG, S2), (T_DEB, S3), (T_ET1, S4), (T_DED, S5), (T_RIN, S6), (T_ET2, S7), (T_ALL, S8), (T_BON, S9), (99, S10)]


def sfx(P):
    for k in range(5): P(aud.clunk(0.2), 0.05 + 0.25 * k, 0.4)
    P(aud.beep(0.12, 500), 0.1, 0.3)
    P(aud.pop(), T_TA, 0.5); P(aud.pop(), K("petite"), 0.4); P(aud.clunk(), T_DEB - 0.3, 0.35)
    P(aud.pop(), T_DEB, 0.4); P(aud.pop(), K("serviette"), 0.35); P(aud.pop(), K("plat"), 0.35)
    for k in range(6): P(aud.tick(), K("dévisses") + 0.15 * k, 0.3)
    P(aud.whoosh(0.8), K("coule") - 0.3, 0.45)
    for k, w in enumerate(("cheveux", "peluches", "pièce", "élastique")): P(aud.pop(), K(w), 0.45)
    P(aud.ding(), K("pièce") + 0.1, 0.3)
    P(aud.whoosh(1.0), T_RIN, 0.35)
    for k in range(5): P(aud.tick(), T_REV + 0.12 * k, 0.35)
    P(aud.ding(), T_REV + 0.8, 0.4)
    P(aud.whoosh(1.2), K("vidange"), 0.5); P(aud.ding(), K("vidange") + 0.7, 0.5)
    P(aud.pop(), T_ALL + 0.2, 0.4)
    P(aud.pop(), T_BON, 0.5); P(aud.pop(), T_OUI, 0.5); P(aud.pop(), VEND + 0.2, 0.6)


if __name__ == '__main__':
    main('ep_filtre')
