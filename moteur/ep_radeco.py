"""Épisode court (≈ 28 s, 18 h) : « Arrête de le laisser sur confort la nuit ! » — radiateur électrique : la nuit, on appuie sur la
petite lune (mode éco), environ 3 °C de moins que la consigne confort (3 à 3,5 °C selon les marques) : 19 °C le jour, à peu près 16 °C
la nuit. Chaque degré en moins ≈ 7 % de chauffage en moins (ADEME). Avec un programmateur, réglé une fois, il bascule tout seul.
Sources : Thermor (« fil pilote » : éco = confort − 3,5 °C), Atlantic (− 3 °C), Selectra (« radiateur électrique mode éco / hors-gel »),
ADEME via les guides grand public (1 °C de moins ≈ 7 % de consommation de chauffage ; 16-17 °C dans la chambre la nuit)."""
from epcore import *
from set_bed import outside, bedroom, sashes, env_bed, sleeper, TABLE, RADB, ZW, WX
from w_radeco import WORDS, VEND, M
from kit import make_K, make_talk, face, card
from PIL import ImageDraw

OFF, TAIL = 0.3, 1.2
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("oui", "ou", "non", "?"), "OUI OU NON ?"), (("la", "nuit", "!"), "LA NUIT !"), (("petite", "lune."), "PETITE LUNE."),
         (("trois", "degrés"), "3 DEGRÉS"), (("sept", "pour", "cent"), "7 %"), (("dix-neuf",), "19"), (("seize",), "16")]
HL = {"ARRÊTE", "CONFORT", "LA NUIT !", "LUNE.", "PETITE LUNE.", "ÉCO,", "3 DEGRÉS", "19", "16", "COUETTE,", "RIEN.", "COMPTEUR,", "DIFFÉRENCE.",
      "DEGRÉ", "7 %", "PROGRAMMATEUR,", "SEUL.", "LUNE ?", "OUI OU NON ?"}
SUBS = build_subs(WORDS, MERGE)

ETS = [w[1] for w in WORDS if w[0] == 'Et']
T_APP = K("Appuie"); T_LE = K("Le"); T_ET1 = ETS[0]; T_SOUS = K("Sous"); T_PAR = K("Par"); T_CHA = K("Chaque"); T_ET2 = ETS[1]
T_BON = K("Bon"); T_OUI = K("Oui")
HOOK = ("ARRÊTE LE CONFORT", "LA NUIT !", T_APP)
CTA = ("LA NUIT, T'ES SUR LA LUNE ?", "OUI OU NON ?", T_BON)

HOT = (232, 64, 52); GRN = (40, 160, 80); DARK = (30, 30, 40); BLUE = (40, 120, 230); ORG = (255, 150, 40)
RZ_ = -2.15                       # centre du radiateur électrique (profondeur)
RF = RZ_ + 0.045                  # façade
RX0, RY0, RW_, RH_ = WX, 0.12, 1.1, 0.6
SUN_P = np.array((RX0 + 0.36, 0.63, RF + 0.012))
MOON_P = np.array((RX0 + 0.45, 0.63, RF + 0.012))
SCREEN_P = np.array((RX0 + 0.405, 0.665, RF + 0.012))
ROG = (1.65, 0, -1.25); CAMP = (1.0, 1.5, 1.8)
CAM_PANEL = ((RX0 + 0.33, 0.86, RF + 0.62), tuple(SCREEN_P + np.array((0, -0.03, 0))), 40)
CAM_PANEL2 = ((RX0 + 0.38, 0.8, RF + 0.48), tuple(SCREEN_P + np.array((0, -0.03, 0))), 38)
CAM_BED = ((-1.3, 1.6, 0.4), (-2.7, 0.85, -1.5), 48)
_C = {}


def _m(k, f):
    if k not in _C: _C[k] = f()
    return _C[k]


def radiator_e(glow=0.0):
    """Radiateur électrique (panneau blanc à lamelles) devant l'ancien radiateur ; boîtier de commande en haut à droite."""
    k = int(round(glow * 4))
    def f():
        p = [box(RW_, RH_, 0.09, hexc('F4F4F1')).xf(T(RX0, RY0, RZ_))]
        for i in range(9):
            p.append(box(RW_ - 0.24, 0.012, 0.006, hexc('DCDCD8')).xf(T(RX0 - 0.1, RY0 + 0.06 + 0.06 * i, RF + 0.002)))
        p += [box(0.025, RY0, 0.03, hexc('BDBDB8')).xf(T(RX0 + s * 0.45, 0, RZ_ - 0.02)) for s in (-1, 1)]
        p.append(box(0.2, 0.14, 0.012, hexc('E6E6E2')).xf(T(RX0 + 0.405, 0.56, RF + 0.003)))
        if k:
            p.append(box(RW_ - 0.3, 0.02, 0.004, hexc('FF8A3A'), emit=0.25 * k).xf(T(RX0 - 0.1, RY0 + RH_ - 0.035, RF + 0.006)))
        m = merge(p); return m
    return _m('rad%d' % k, f)


def finger_mesh():
    def f():
        m = merge([sphere(0.035, 8, 6, SKIN).xf(S(1.0, 0.85, 1.1)), cylinder(0.011, 0.05, 6, SKIN).xf(ch(T(-0.01, 0.0, -0.02), Rx(-PI / 2))),
                   sphere(0.016, 6, 4, SKIN).xf(T(0.03, -0.01, 0.0)), cylinder(0.03, 0.18, 10, SWEAT).xf(ch(T(0.02, -0.02, 0.02), Rx(PI / 2 - 0.4)))])
        m.bias = 0.3; return m
    return _m('finger', f)


def finger_at(p, press):
    """Main dont l'index touche le point p (press 0..1 : appui)."""
    return [(finger_mesh(), T(p[0] + 0.01, p[1], p[2] + 0.075 - 0.02 * press))]


def scene(extra=(), rog_kw=None, sleep=False, tv=0.0, glow=0.0):
    items = list(outside()) + list(bedroom()) + sashes(0.0) + [(radiator_e(glow), np.eye(4))] + list(extra)
    if sleep: items += sleeper(tv, mouth=0.1)
    if rog_kw is not None: items += rog(t=tv, **rog_kw)[0]
    return items


def moon_icon(img, x, y, r, col=(255, 236, 160), a=1.0):
    im = Image.new('RGBA', (2 * r + 8, 2 * r + 8), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.ellipse([4, 4, 2 * r + 4, 2 * r + 4], fill=col + (int(255 * a),))
    d.ellipse([4 + r * 0.55, 4 - r * 0.15, 2 * r + 4 + r * 0.55, 2 * r + 4 - r * 0.15], fill=(0, 0, 0, 0))
    ov.comp(img, im, x - r - 4, y - r - 4)


def sun_icon(img, x, y, r, col=(255, 170, 40)):
    im = Image.new('RGBA', (4 * r, 4 * r), (0, 0, 0, 0)); d = ImageDraw.Draw(im); c = 2 * r
    for k in range(8):
        a = k * PI / 4
        d.line([(c + 1.25 * r * math.cos(a), c + 1.25 * r * math.sin(a)), (c + 1.8 * r * math.cos(a), c + 1.8 * r * math.sin(a))], fill=col + (255,), width=max(2, r // 4))
    d.ellipse([c - r, c - r, c + r, c + r], fill=col + (255,))
    ov.comp(img, im, x - 2 * r, y - 2 * r)


def controls(img, cam, mode, flash=0.0):
    """Boutons et petit écran du boîtier, dessinés en 2D sur leurs points projetés. mode : 'confort' ou 'eco'."""
    xs, ys = proj(cam, tuple(SUN_P)); xm, ym = proj(cam, tuple(MOON_P)); xe, ye = proj(cam, tuple(SCREEN_P))
    x2, _ = proj(cam, tuple(SUN_P + np.array((0.03, 0, 0)))); r = max(8, int(abs(x2 - xs) * 0.9))
    lay = Image.new('RGBA', img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    d.rounded_rectangle([xe - 3.0 * r, ye - 1.0 * r, xe + 3.0 * r, ye + 1.0 * r], int(r * 0.4), fill=(22, 30, 40, 255))
    for (x, y), on in (((xs, ys), mode == 'confort'), ((xm, ym), mode == 'eco')):
        d.ellipse([x - r, y - r, x + r, y + r], fill=(250, 250, 248, 255) if not on else ((255, 226, 190, 255) if mode == 'confort' else (205, 225, 255, 255)),
                  outline=(120, 120, 120, 255), width=max(2, r // 6))
    img.alpha_composite(lay)
    sun_icon(img, int(xs), int(ys), max(4, int(r * 0.45)), (255, 150, 30) if mode == 'confort' else (170, 170, 170))
    moon_icon(img, int(xm), int(ym), max(4, int(r * 0.55)), (70, 120, 220) if mode == 'eco' else (170, 170, 170))
    txt = "19 °C" if mode == 'confort' else "16 °C"
    f = ov.font(max(12, int(r * 1.1))); dd = ImageDraw.Draw(img)
    l, t, rr, b = dd.textbbox((0, 0), txt, font=f)
    dd.text((xe - (rr - l) / 2 - l, ye - (b - t) / 2 - t), txt, font=f, fill=(255, 170, 80) if mode == 'confort' else (130, 190, 255))
    if flash > 0:
        xx, yy = (xs, ys) if mode == 'confort' else (xm, ym)
        ov.glow(img, xx, yy, int(r * 3), (255, 200, 120) if mode == 'confort' else (140, 190, 255), 0.6 * flash)


def big_panel(img, cx, cy, temp, col, label, scale=1.0, icon=None, w=640):
    h = 300
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, w - 1, h - 1], 46, fill=(246, 246, 242, 250), outline=(0, 0, 0, 255), width=7)
    d.rounded_rectangle([26, 24, w - 27, 206], 30, fill=(22, 34, 46, 255))
    f = ov.font(120); l, t, r, b = d.textbbox((0, 0), temp, font=f)
    off = 50 if icon else 0
    d.text((w / 2 - (r - l) / 2 - l + off, 115 - (b - t) / 2 - t), temp, font=f, fill=col)
    f2 = ov.font(44); l, t, r, b = d.textbbox((0, 0), label, font=f2)
    d.text((w / 2 - (r - l) / 2 - l, 252 - (b - t) / 2 - t), label, font=f2, fill=(30, 30, 30))
    if icon == 'sun': sun_icon(im, 110, 115, 34)
    if icon == 'moon': moon_icon(im, 110, 115, 48, (130, 180, 255))
    ov.paste(img, im, cx, cy, scale=scale)


def meter_card(img, u, value, rate_txt, col, cx=540, cy=1420):
    """Compteur électrique (2D) : index en kWh qui défile."""
    if u <= 0: return
    w, h = 700, 330
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, w - 1, h - 1], 40, fill=(250, 250, 246, 246), outline=(0, 0, 0, 255), width=6)
    d.text((40, 24), "TON COMPTEUR", font=ov.font(40), fill=(30, 30, 30))
    d.rounded_rectangle([40, 86, w - 40, 210], 20, fill=(150, 200, 120))
    txt = f"{value:07.1f} kWh"; f = ov.font(76); l, t, r, b = d.textbbox((0, 0), txt, font=f)
    d.text((w / 2 - (r - l) / 2 - l, 148 - (b - t) / 2 - t), txt, font=f, fill=(25, 45, 25))
    f2 = ov.font(44); l, t, r, b = d.textbbox((0, 0), rate_txt, font=f2)
    d.text((w / 2 - (r - l) / 2 - l, 268 - (b - t) / 2 - t), rate_txt, font=f2, fill=col)
    ov.paste(img, im, cx, cy, scale=ov.pop(u, 0.18))


def rpose(tv, **kw):
    d = dict(pos=ROG, yaw=face(ROG, CAMP, -0.1), armL=(0.2, 0.1), armR=(0.2, 0.1), brow=0.2, mouth=talk(tv), t=tv); d.update(kw); return d


# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : la nuit, le doigt rappuie sur le soleil (confort) ; le radiateur chauffe à fond."""
    press = abs(math.sin(tv * 6.0)) if tv < T_APP - 0.3 else 0.0
    items = scene(finger_at(SUN_P, press), glow=1.0)
    cam = cam_lerp(((RX0 + 0.1, 1.05, RF + 1.25), tuple(SCREEN_P + np.array((-0.15, -0.12, 0))), 42), CAM_PANEL, ease(at(tv, -0.3, T_APP)))
    def post(img, cam):
        controls(img, cam, 'confort', flash=press)
        moon_icon(img, 880, 560, 46)
        x, y = proj(cam, tuple(SUN_P))
        if tv > 0.35: ov.ring(img, x, y, 130, 130, at(tv, 0.35, 0.75), HOT, 12)
        if tv > 0.6: ov.paste(img, ov.pill("CONFORT TOUTE LA NUIT", 50, HOT), W / 2, 1500, scale=ov.pop(tv - 0.6))
    return items, cam, env_bed(night=1.0, warm=0.8), post


def S2(tv):
    """Appuie sur la petite lune : le mode éco s'allume."""
    t_l = K("lune") if True else 0
    move = ease(at(tv, T_APP, t_l - 0.1))
    p = SUN_P + (MOON_P - SUN_P) * move
    press = at(tv, t_l - 0.15, t_l + 0.05) * (1 - at(tv, t_l + 0.25, t_l + 0.45))
    eco = tv >= t_l
    items = scene(finger_at(p, press), glow=0.2 if eco else 1.0)
    cam = cam_lerp(CAM_PANEL, CAM_PANEL2, at(tv, T_APP, T_LE))
    def post(img, cam):
        controls(img, cam, 'eco' if eco else 'confort', flash=at(tv, t_l, t_l + 0.15) * (1 - at(tv, t_l + 0.4, t_l + 0.9)) if eco else 0)
        moon_icon(img, 880, 560, 46)
        if eco: ov.paste(img, ov.pill("MODE ÉCO", 60, BLUE), W / 2, 1500, scale=ov.pop(tv - t_l))
    return items, cam, env_bed(night=1.0, warm=0.3), post


def S3(tv):
    """Le mode éco, c'est environ 3 degrés de moins que ton confort (Roger à côté du radiateur)."""
    p, _ = rog(**rpose(tv, armR=(0.4, 1.1), elbowR=0.7, brow=0.4))
    items = scene(glow=0.2) + p
    cam = cam_lerp(((1.5, 1.45, 2.1), (1.62, 1.0, -1.6), 46), ((1.5, 1.42, 1.85), (1.62, 1.0, -1.6), 45), at(tv, T_LE, T_ET1))
    def post(img, cam):
        moon_icon(img, 880, 560, 46)
        t3 = K("trois") - 0.2
        if tv >= t3:
            big_panel(img, W / 2, 1450, "− 3 °C", (130, 190, 255), "ÉCO ≈ CONFORT − 3 °C", scale=ov.pop(tv - t3), icon='moon', w=700)
    return items, cam, env_bed(night=0.45, warm=0.2), post


def S4(tv):
    """Et là : 19 le jour, à peu près 16 la nuit (la consigne descend)."""
    t19 = K("dix-neuf"); t16 = K("seize")
    night = tv >= t16 - 0.4
    items = scene(glow=0.2 if night else 0.8)
    cam = cam_lerp(((0.3, 1.5, 1.2), (0.55, 1.1, -2.3), 46), ((0.35, 1.45, 0.95), (0.55, 1.1, -2.3), 44), at(tv, T_ET1, T_SOUS))
    def post(img, cam):
        if tv >= t19 - 0.2:
            v = 19 if tv < t16 - 0.3 else round(lerp(19, 16, ease(at(tv, t16 - 0.3, t16 + 0.5))))
            big_panel(img, W / 2, 1450, f"{v} °C", (255, 170, 80) if v > 17 else (130, 190, 255), "LE JOUR" if v > 17 else "LA NUIT",
                      scale=ov.pop(tv - t19 + 0.2), icon='sun' if v > 17 else 'moon')
        if night: moon_icon(img, 880, 560, 46)
    return items, cam, env_bed(night=1.0 if night else 0.0, warm=0.2), post


def S5(tv):
    """Sous la couette, tu sens rien : Roger dort bien."""
    items = scene(sleep=True, tv=tv, glow=0.2)
    cam = cam_lerp(CAM_BED, ((-1.4, 1.55, 0.2), (-2.7, 0.85, -1.5), 45), at(tv, T_SOUS, T_PAR))
    def post(img, cam):
        moon_icon(img, 880, 560, 46)
        tr = K("rien") - 0.2
        if tv >= tr: ov.paste(img, ov.pill("TU SENS RIEN", 64, GRN), W / 2, 1500, scale=ov.pop(tv - tr))
        x, y = proj(cam, (-2.75, 1.05, -1.5))
        ov.paste(img, ov.text_img("Z", 80, ov.WHITE), x + 40 + 20 * math.sin(tv * 2), y - 60 - 40 * ((tv * 0.8) % 1), scale=0.8)
    return items, cam, env_bed(night=1.0), post


def S6(tv):
    """Par contre ton compteur, lui, il sent la différence : l'index défile moins vite."""
    td = K("différence") - 0.2
    v0 = 4821.0
    if tv < td:
        val = v0 + 1.8 * (tv - T_PAR) * 4; txt, col = "CONFORT : ÇA DÉFILE", HOT
    else:
        val = v0 + 1.8 * (td - T_PAR) * 4 + 1.8 * (tv - td); txt, col = "ÉCO : ÇA RALENTIT", GRN
    items = scene(glow=0.2)
    cam = cam_lerp(((0.3, 1.5, 1.2), (0.55, 1.0, -2.3), 46), ((0.3, 1.45, 1.0), (0.55, 1.0, -2.3), 45), at(tv, T_PAR, T_CHA))
    def post(img, cam):
        moon_icon(img, 880, 560, 46)
        meter_card(img, at(tv, T_PAR, T_PAR + 0.5), val, txt, col, cy=1500)
    return items, cam, env_bed(night=1.0), post


def S7(tv):
    """Chaque degré en moins ≈ 7 % de chauffage en moins."""
    p, _ = rog(**rpose(tv, armR=(2.5, 0.2), elbowR=0.3, brow=0.5))
    items = scene(glow=0.2) + p
    cam = cam_lerp(((1.5, 1.45, 2.1), (1.62, 1.0, -1.6), 46), ((1.5, 1.42, 1.85), (1.62, 1.0, -1.6), 45), at(tv, T_CHA, T_ET2))
    def post(img, cam):
        t1 = K("degré") - 0.2; t7 = K("sept") - 0.2
        if tv >= t1: ov.paste(img, ov.text_img("− 1 °C", 140, ov.WHITE), W / 2, 1450, scale=ov.pop(tv - t1, 0.2))
        if tv >= t7: ov.paste(img, ov.text_img("≈ − 7 % DE CHAUFFAGE", 84, ov.YEL), W / 2, 1600, scale=ov.pop(tv - t7, 0.2))
        if tv >= t7 + 0.6: ov.paste(img, ov.pill("SOURCE : ADEME", 40, DARK), W / 2, 1730, scale=ov.pop(tv - t7 - 0.6))
    return items, cam, env_bed(night=0.45), post


def S8(tv):
    """Avec un programmateur : réglé une fois, il bascule tout seul (22 h éco, 6 h confort)."""
    tf = K("fois") - 0.2; ts = K("seul") - 0.3
    eco = tv >= ts + 0.4
    items = scene(glow=0.2 if eco else 0.8)
    cam = cam_lerp(CAM_PANEL2, CAM_PANEL, at(tv, T_ET2, T_BON))
    def post(img, cam):
        controls(img, cam, 'eco' if eco else 'confort', flash=at(tv, ts + 0.4, ts + 0.55) * (1 - at(tv, ts + 0.8, ts + 1.2)) if eco else 0)
        ov.paste(img, ov.pill("PROGRAMMATEUR", 58, ov.ORANGE), W / 2, 330, scale=ov.pop(tv - K("programmateur") + 0.2))
        if tv >= tf:
            card(img, [("22 H", "ÉCO", BLUE), ("6 H", "CONFORT", HOT)], at(tv, tf, tf + 0.8), 540, 1450, 640, "RÉGLÉ UNE FOIS", fs=54)
        if eco: ov.paste(img, ov.pill("IL BASCULE TOUT SEUL", 52, GRN), W / 2, 1700, scale=ov.pop(tv - ts - 0.4))
    return items, cam, env_bed(night=1.0 if eco else 0.5, warm=0.2), post


def S9(tv):
    """Question finale."""
    up = 0.3 + 1.9 * at(tv, T_OUI - 0.3, T_OUI + 0.1)
    p, _ = rog(**rpose(tv, armR=(up, 0.1), armL=(0.3, 0.9), elbowL=1.5, brow=0.35,
                       mouth=max(talk(tv), 0.25) if tv < VEND else 0.5, blush=1.0 if tv > VEND else 0.0))
    items = scene(glow=0.2) + p
    cam = cam_lerp(((1.45, 1.5, 2.0), (1.6, 1.25, -1.25), 46), ((1.45, 1.5, 1.75), (1.6, 1.27, -1.25), 44), at(tv, T_BON, VEND + TAIL))
    def post(img, cam):
        moon_icon(img, 880, 560, 46)
        if tv >= T_OUI - 0.2:
            card(img, [("OUI", "", GRN), ("NON", "", HOT)], at(tv, T_OUI - 0.2, T_OUI + 0.6), 540, 1620, 600, None, hl=None, fs=60)
    return items, cam, env_bed(night=0.45, warm=0.1), post


def sub_y(tv):
    if tv >= T_BON: return 1080
    if T_ET2 <= tv < T_BON: return 1140
    if T_CHA <= tv < T_ET2: return 1250
    return 1120


SHOTS = [(T_APP, S1), (T_LE, S2), (T_ET1, S3), (T_SOUS, S4), (T_PAR, S5), (T_CHA, S6), (T_ET2, S7), (T_BON, S8), (99, S9)]


def sfx(P):
    for k in range(4): P(aud.beep(0.08, 900), 0.05 + 0.52 * k, 0.4)
    P(aud.pop(), T_APP, 0.4); P(aud.beep(0.12, 520), K("lune"), 0.5); P(aud.ding(), K("lune") + 0.15, 0.4)
    P(aud.pop(), K("trois"), 0.45)
    P(aud.pop(), K("dix-neuf"), 0.4); [P(aud.tick(), K("seize") - 0.3 + 0.25 * k, 0.5) for k in range(3)]; P(aud.ding(), K("seize") + 0.5, 0.4)
    P(aud.pop(), K("rien"), 0.4)
    for k in range(10): P(aud.tick(), T_PAR + 0.12 * k, 0.3)
    P(aud.ding(), K("différence"), 0.4)
    P(aud.pop(), K("degré"), 0.45); P(aud.ding(), K("sept"), 0.5)
    P(aud.pop(), K("programmateur"), 0.4); P(aud.pop(), K("fois"), 0.4); P(aud.beep(0.12, 520), K("seul") + 0.1, 0.5)
    P(aud.pop(), T_BON, 0.5); P(aud.pop(), T_OUI, 0.5); P(aud.pop(), VEND + 0.2, 0.6)


if __name__ == '__main__':
    main("ep_radeco")
