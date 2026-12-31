"""Épisode court (≈ 28 s, 18 h) : « Range ce désodorisant ! » — évier qui sent mauvais : l'odeur vient du siphon (graisse et restes de
repas coincés dedans). Bassine dessous, culot dévissé à la main, on vide, on brosse (vieille brosse à dents), on rince, on revisse bien
serré, on fait couler un peu d'eau : l'eau qui reste dans le siphon (la garde d'eau) bloque les odeurs des égouts. Le désodorisant ne fait
que masquer. Sources : La Maison Saint-Gobain (« canalisations et mauvaises odeurs »), Futura (rôle du siphon, garde d'eau qui s'évapore
ou se désamorce), mesdepanneurs.fr (« 8 astuces contre les odeurs de canalisation ») ; si l'odeur persiste : ventilation, plombier."""
from epcore import *
from set_cuisine import kitchen, sink_doors, siphon, bucket, env_kitchen, SX, SZ, BY, TOP
from w_siphon import WORDS, VEND, M
from kit import make_K, make_talk, face, card
from PIL import ImageDraw

OFF, TAIL = 0.3, 1.2
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("oui", "ou", "non", "?"), "OUI OU NON ?"), (("Oui", "ou", "non", "?"), "OUI OU NON ?"), (("brosse", "à", "dents,"), "BROSSE À DENTS")]
HL = {"RANGE", "DÉSODORISANT !", "MAUVAIS ?", "SIPHON,", "BASSINE,", "DÉVISSES", "CULOT,", "MAIN.", "GRAISSE,", "RESTES", "SENT !",
      "VIDES", "BROSSE À DENTS", "RINCES.", "REVISSES", "SERRÉ,", "D'EAU.", "EAU", "BLOQUE", "ODEURS", "ÉGOUTS.", "CACHAIT", "PROBLÈME.",
      "SIPHON ?", "OUI OU NON ?"}
SUBS = build_subs(WORDS, MERGE)

T_TON = K("Ton"); T_MET = K("Tu"); T_ET = K("Et"); T_VID = K("Tu", 2); T_REV = K("Tu", 3); T_CET = K("Cette"); T_LE = K("Le")
T_Q = K("Et", 2); T_OUI = K("Oui")
HOOK = ("RANGE CE", "DÉSODORISANT !", T_TON)
CTA = ("T'AS DÉJÀ OUVERT TON SIPHON ?", "OUI OU NON ?", T_Q)

BLUE = (40, 120, 230); HOT = (232, 64, 52); GRN = (40, 160, 80); DARK = (30, 30, 40); STINK = (130, 170, 60)
ROG = (0.75, 0, 0.05); CAMP = (0.35, 1.6, 2.9)
CAM_SINK = ((0.25, 1.55, 0.55), (0.0, 0.85, -0.66), 50)
CAM_UNDER = ((0.3, 0.68, 0.85), (0.0, 0.36, -0.7), 50)
CAM_UNDER2 = ((0.2, 0.55, 0.55), (0.0, 0.3, -0.66), 44)
_C = {}


def _m(k, f):
    if k not in _C: _C[k] = f()
    return _C[k]


def spray_mesh():
    def f():
        m = merge([cylinder(0.032, 0.17, 12, hexc('7B5BD6')), cylinder(0.033, 0.01, 12, hexc('E8E8F0')).xf(T(0, 0.06, 0)),
                   cylinder(0.026, 0.035, 10, hexc('F2F2F2')).xf(T(0, 0.17, 0)), box(0.012, 0.012, 0.02, hexc('D0D0D0')).xf(T(0, 0.19, 0.02)),
                   sphere(0.045, 10, 7, SKIN).xf(T(0.0, 0.1, -0.04)), cylinder(0.034, 0.3, 10, SWEAT).xf(ch(T(0.02, 0.08, -0.06), Rz(-2.3), Rx(-0.5)))])
        m.bias = 0.3; return m
    return _m('spray', f)


def brush_mesh():
    def f():
        m = merge([box(0.16, 0.012, 0.014, hexc('3FA7E0')), box(0.035, 0.02, 0.016, hexc('F4F4F4')).xf(T(-0.07, 0.01, 0)),
                   sphere(0.04, 9, 6, SKIN).xf(T(0.09, 0.0, 0.0)), cylinder(0.032, 0.3, 10, SWEAT).xf(ch(T(0.1, 0.0, 0.0), Rz(-1.9), Rx(0.6)))])
        m.bias = 0.3; return m
    return _m('brush', f)


def gunk(u):
    """Graisse et restes de repas sortis du culot, dans la bassine."""
    if u <= 0.02: return []
    def f():
        rng = np.random.default_rng(3); p = []
        for k in range(9):
            col = hexc(['B8A67A', '8C7A4E', 'D9C27A', '6E8A3C', 'A0522D'][k % 5])
            p.append(jitter(sphere(0.018 + 0.01 * rng.random(), 6, 4, col), 0.1, k).xf(T(rng.uniform(-0.05, 0.05), 0, rng.uniform(-0.04, 0.04))))
        return merge(p)
    return [(_m('gunk', f), ch(T(SX, 0.355, SZ + 0.12), S(u)))]


def stink(img, x, y, t, a=1.0, n=3, h=220):
    """Lignes d'odeur vertes et ondulées qui montent de (x, y)."""
    if a <= 0: return
    lay = Image.new('RGBA', img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    for k in range(n):
        x0 = x + (k - (n - 1) / 2) * 55; ph = t * 4 + k * 1.7
        pts = [(x0 + 18 * math.sin(ph + j * 0.5), y - j * h / 14 - (t * 60 % 30)) for j in range(15)]
        d.line(pts, fill=STINK + (int(230 * a),), width=12, joint='curve')
    img.alpha_composite(lay)


def base(doors=0.0, drop=0.0, clog=1.0, extra=()):
    return list(kitchen()) + sink_doors(doors) + siphon(drop, clog) + list(extra)


def rpose(tv, **kw):
    d = dict(pos=ROG, yaw=face(ROG, CAMP, -0.2), armL=(0.2, 0.1), armR=(0.2, 0.1), brow=0.2, mouth=talk(tv), t=tv); d.update(kw); return d


def seal_card(img, u, t):
    """Schéma : siphon en coupe, l'eau (garde d'eau) bloque l'odeur qui remonte des égouts."""
    if u <= 0: return
    w, h = 620, 620
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, w - 1, h - 1], 46, fill=(250, 250, 246, 248), outline=(0, 0, 0, 255), width=7)
    g = (150, 150, 145); wcol = (90, 170, 240)
    d.rectangle([150, 60, 230, 330], fill=g)                       # tuyau d'arrivée (bonde)
    d.rounded_rectangle([110, 300, 370, 520], 40, fill=g)          # bouteille
    d.rounded_rectangle([130, 380, 350, 500], 30, fill=wcol)       # eau qui reste
    d.rectangle([160, 60, 220, 410], fill=(235, 235, 230))         # intérieur du tuyau
    d.rectangle([160, 380, 220, 410], fill=wcol)
    d.rectangle([370, 330, 560, 390], fill=g)                      # sortie vers l'égout
    d.rectangle([370, 342, 560, 378], fill=(235, 235, 230))
    d.rounded_rectangle([290, 330, 370, 395], 10, fill=(235, 235, 230))
    for k in range(3):                                             # odeur qui arrive de l'égout
        x0 = 540 - k * 50
        pts = [(x0 - j * 6, 300 - 14 * math.sin(t * 5 + j * 0.8 + k)) for j in range(12)]
        d.line(pts, fill=STINK + (255,), width=9)
    d.line([(345, 250), (395, 300)], fill=(232, 64, 52, 255), width=14); d.line([(395, 250), (345, 300)], fill=(232, 64, 52, 255), width=14)
    f = ov.font(40)
    d.text((40, 540), "L'EAU FAIT BOUCHON", font=f, fill=(30, 30, 30))
    d.text((395, 400), "ÉGOUT", font=ov.font(34), fill=(90, 90, 90))
    ov.paste(img, im, W / 2, 1380, scale=ov.pop(u, 0.18))


# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : pschht de désodorisant au-dessus de l'évier, l'odeur verte remonte quand même."""
    sp = np.array((SX + 0.17, TOP + 0.13, SZ + 0.2))
    jig = 0.01 * math.sin(tv * 30)
    items = base() + [(spray_mesh(), ch(T(sp[0] + jig, sp[1], sp[2]), Ry(-0.9), Rz(0.35)))]
    items += smoke(tv, -0.5, T_TON, sp + np.array((-0.05, 0.2, -0.05)), 25, 1.0, (-0.25, -0.05, -0.2), 0.04, 0.02, 0.08,
                   (0.85, 0.8, 0.98), (0.92, 0.9, 1.0), 5, emit=0.7)
    cam = cam_lerp(((0.32, 1.42, 0.42), (0.06, 1.0, -0.55), 50), ((0.28, 1.5, 0.5), (0.03, 0.92, -0.6), 50), ease(at(tv, 0, T_TON)))
    def post(img, cam):
        x, y = proj(cam, (SX, BY + 0.02, SZ)); stink(img, x, y, tv, at(tv, 0.2, 0.6))
        if tv > 0.5: ov.paste(img, ov.pill("PSCHHT… ÇA SENT TOUJOURS", 50, HOT), W / 2, 1500, scale=ov.pop(tv - 0.5))
    return items, cam, env_kitchen(), post


def S2(tv):
    """Ça vient du siphon, juste en dessous : les portes s'ouvrent, la caméra descend."""
    doors = at(tv, T_TON + 0.3, T_TON + 1.1)
    items = base(doors=doors)
    cam = cam_lerp(CAM_SINK, CAM_UNDER, ease(at(tv, T_TON + 0.6, K("dessous"))))
    def post(img, cam):
        ts = K("siphon") - 0.2
        if tv >= ts:
            x, y = proj(cam, (SX, 0.4, SZ)); ov.ring(img, x, y, 150, 190, at(tv, ts, ts + 0.5), ov.YEL, 12)
            stink(img, x, y - 150, tv, 0.8)
            ov.paste(img, ov.pill("LE SIPHON", 64, ov.ORANGE), W / 2, 1500, scale=ov.pop(tv - ts))
        elif tv < T_TON + 0.9:
            ov.paste(img, ov.pill("ÇA SENT MAUVAIS ?", 54, DARK), W / 2, 1500, scale=ov.pop(tv - T_TON))
    return items, cam, env_kitchen(), post


def S3(tv):
    """Une bassine dessous, et on dévisse le culot à la main."""
    tb = K("bassine") - 0.3; td = K("dévisses")
    u = ease(at(tv, tb, tb + 0.6))
    drop = 0.35 * at(tv, td, T_ET)
    spin = (tv - td) * 3 if tv > td else 0.0
    items = base(doors=1.0, drop=drop, clog=0.0, extra=bucket((SX + 0.4 * (1 - u), 0.09, SZ + 0.05)))
    if tv > td - 0.3:
        hp = (SX + 0.07, 0.3 - 0.16 * ease(drop) * 0.5, SZ + 0.1)
        items.append((_m('hand2', lambda: merge([sphere(0.05, 10, 7, SKIN), cylinder(0.035, 0.3, 10, SWEAT).xf(ch(Rz(-1.9), Rx(0.7)))])), ch(T(*hp), Ry(spin))))
    cam = cam_lerp(CAM_UNDER, ((0.25, 0.6, 0.72), (0.0, 0.32, -0.68), 46), at(tv, T_MET, T_ET))
    def post(img, cam):
        if tv >= tb: ov.paste(img, ov.pill("UNE BASSINE DESSOUS", 56, BLUE), W / 2, 1500, scale=ov.pop(tv - tb))
        if tv >= td - 0.2:
            ov.paste(img, ov.pill("DÉVISSE LE CULOT, À LA MAIN", 48, ov.ORANGE), W / 2, 1630, scale=ov.pop(tv - td + 0.2))
            x, y = proj(cam, (SX, 0.3, SZ)); ov.arrow(img, [(x - 140, y + 40), (x, y + 90), (x + 140, y + 40)], at(tv, td, td + 0.5), ov.YEL)
    return items, cam, env_kitchen(), post


def S4(tv):
    """Et là, regarde : graisse et restes de repas, c'est ça qui sent !"""
    drop = 0.35 + 0.65 * at(tv, T_ET, T_ET + 0.5)
    g = at(tv, T_ET + 0.3, T_ET + 0.9)
    items = base(doors=1.0, drop=drop, clog=1.0, extra=bucket()) + gunk(g)
    cam = cam_lerp(((0.25, 0.6, 0.72), (0.0, 0.3, -0.62), 46), CAM_UNDER2, ease(at(tv, T_ET, T_ET + 1.2)))
    def post(img, cam):
        x, y = proj(cam, (SX, 0.37, SZ + 0.12)); stink(img, x, y - 60, tv, at(tv, T_ET + 0.4, T_ET + 0.8), n=3, h=260)
        tg = K("graisse") - 0.2
        if tv >= tg:
            ov.ring(img, x, y, 170, 120, at(tv, tg, tg + 0.5), HOT, 12)
            ov.paste(img, ov.pill("GRAISSE + RESTES DE REPAS", 50, DARK), W / 2, 1500, scale=ov.pop(tv - tg))
        ts = K("sent") - 0.3
        if tv >= ts: ov.paste(img, ov.pill("= L'ODEUR !", 64, HOT), W / 2, 1630, scale=ov.pop(tv - ts))
    return items, cam, env_kitchen(), post


def S5(tv):
    """On vide tout, un coup de vieille brosse à dents, on rince."""
    g = 1.0 - at(tv, T_VID + 0.1, T_VID + 0.6)
    tbr = K("brosse") - 0.3
    items = base(doors=1.0, drop=1.0, clog=1.0 - at(tv, T_VID, T_VID + 0.5), extra=bucket()) + gunk(g)
    if tv >= tbr:
        items.append((brush_mesh(), ch(T(SX + 0.06 + 0.02 * math.sin(tv * 25), 0.25, SZ + 0.14), Rz(0.3))))
    cam = cam_lerp(CAM_UNDER2, ((0.18, 0.5, 0.5), (0.0, 0.26, -0.64), 42), at(tv, T_VID, T_REV))
    def post(img, cam):
        rows = [("TU VIDES", "✓", GRN)]
        if tv >= tbr: rows.append(("VIEILLE BROSSE À DENTS", "✓", GRN))
        if tv >= K("rinces") - 0.2: rows.append(("TU RINCES", "✓", GRN))
        card(img, rows, at(tv, T_VID, T_VID + 1.0), 540, 1460, 860, None, hl=len(rows) - 1, fs=48)
    return items, cam, env_kitchen(), post


def S6(tv):
    """On revisse bien serré, on fait couler un peu d'eau : propre, plus d'odeur."""
    drop = 1.0 - at(tv, T_REV + 0.1, T_REV + 0.9)
    tc = K("couler") - 0.2
    flow = drops(tv, tc, T_CET + 0.3, [(SX, BY + 0.55, SZ)], 0.04, 9, g=6.0, floor=BY) if tv >= tc else []
    items = base(doors=1.0, drop=drop, clog=0.0, extra=bucket()) + flow
    cam = cam_lerp(CAM_UNDER, ((0.3, 1.25, 0.9), (0.0, 0.62, -0.66), 52), ease(at(tv, tc - 0.3, tc + 0.6)))
    def post(img, cam):
        if tv < tc: ov.paste(img, ov.pill("REVISSE BIEN SERRÉ", 58, BLUE), W / 2, 1500, scale=ov.pop(tv - T_REV))
        else:
            ov.paste(img, ov.pill("UN PEU D'EAU", 60, BLUE), W / 2, 1500, scale=ov.pop(tv - tc))
            x, y = proj(cam, (SX, 0.4, SZ)); ov.paste(img, ov.check_icon(80), x + 150, y, scale=ov.pop(tv - tc - 0.4))
    return items, cam, env_kitchen(), post


def S7(tv):
    """Cette eau qui reste dans le siphon bloque les odeurs des égouts (schéma en coupe)."""
    items = base(doors=1.0, clog=0.0)
    cam = cam_lerp(CAM_UNDER, ((0.28, 0.66, 0.8), (0.0, 0.36, -0.7), 48), at(tv, T_CET, T_LE))
    def post(img, cam):
        seal_card(img, at(tv, T_CET, T_CET + 0.6), tv)
        tb = K("bloque") - 0.2
        if tv >= tb: ov.paste(img, ov.pill("L'EAU BLOQUE LES ODEURS", 54, GRN), W / 2, 1800, scale=ov.pop(tv - tb))
    return items, cam, env_kitchen(), post


def S8(tv):
    """Le désodorisant, lui, cachait juste le problème (Roger)."""
    p, _ = rog(**rpose(tv, armR=(0.4, 1.1), elbowR=0.7, brow=0.45))
    items = base() + p
    cam = cam_lerp((CAMP, (0.45, 1.15, -0.5), 56), ((0.4, 1.6, 2.6), (0.5, 1.15, -0.5), 54), at(tv, T_LE, T_Q))
    def post(img, cam):
        tc = K("cachait") - 0.2
        if tv >= tc:
            card(img, [("DÉSODORISANT", "CACHE", HOT), ("SIPHON PROPRE", "RÈGLE", GRN)], at(tv, tc, tc + 0.9), 540, 1500, 800, None, fs=52)
    return items, cam, env_kitchen(), post


def S9(tv):
    """Question finale."""
    up = 0.3 + 1.9 * at(tv, T_OUI - 0.3, T_OUI + 0.1)
    items = base() + rog(**rpose(tv, armR=(up, 0.1), armL=(0.3, 0.9), elbowL=1.5, brow=0.35,
                                 mouth=max(talk(tv), 0.25) if tv < VEND else 0.5, blush=1.0 if tv > VEND else 0.0))[0]
    cam = cam_lerp(((0.4, 1.6, 2.6), (0.55, 1.2, -0.5), 54), ((0.45, 1.6, 2.35), (0.6, 1.22, -0.5), 52), at(tv, T_Q, VEND + TAIL))
    def post(img, cam):
        if tv >= T_OUI - 0.2:
            card(img, [("OUI", "", GRN), ("NON", "", HOT)], at(tv, T_OUI - 0.2, T_OUI + 0.6), 540, 1620, 600, None, hl=None, fs=60)
    return items, cam, env_kitchen(), post


def sub_y(tv):
    if tv >= T_LE: return 1080
    if T_CET <= tv < T_LE: return 900
    return 1250


SHOTS = [(T_TON, S1), (T_MET, S2), (T_ET, S3), (T_VID, S4), (T_REV, S5), (T_CET, S6), (T_LE, S7), (T_Q, S8), (99, S9)]


def sfx(P):
    P(aud.hiss(max(0.8, T_TON - 0.1)), 0.0, 0.45); P(aud.pop(), T_TON, 0.4)
    P(aud.clunk(), T_TON + 0.4, 0.35); P(aud.ding(), K("siphon"), 0.45)
    P(aud.clunk(), K("bassine"), 0.4); [P(aud.tick(), K("dévisses") + 0.2 * k, 0.4) for k in range(4)]
    P(aud.clunk(), T_ET + 0.2, 0.5); P(aud.pop(), K("graisse"), 0.45); P(aud.pop(), K("sent"), 0.5)
    P(aud.pop(), T_VID, 0.4); P(aud.hiss(0.8), K("brosse"), 0.2); P(aud.ding(), K("rinces"), 0.4)
    [P(aud.tick(), T_REV + 0.2 * k, 0.4) for k in range(4)]; P(aud.hiss(1.2), K("couler"), 0.25)
    P(aud.pop(), T_CET + 0.1, 0.45); P(aud.ding(), K("bloque"), 0.5)
    P(aud.pop(), K("cachait"), 0.45)
    P(aud.pop(), T_Q, 0.5); P(aud.pop(), T_OUI, 0.5); P(aud.pop(), VEND + 0.2, 0.6)


if __name__ == '__main__':
    main('ep_siphon')
