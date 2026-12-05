"""Épisode : « Tous les matins, ta fenêtre ruisselle ? »"""
from epcore import *
from set_bed import *
from PIL import ImageDraw, ImageFilter
from w_buee import WORDS, MERGE, HL, VEND

OFF, TAIL = 0.4, 2.8
SUBS = build_subs(WORDS, MERGE)
HOOK = ("TOUS LES MATINS,", "TA FENÊTRE RUISSELLE ?", 2.7)
CTA = ("ET CHEZ TOI,", "LES FENÊTRES PLEURENT ?", 59.12)

def ang(tv):
    if 37.24 <= tv < 50.35: return 0.0
    return 1.55 * ease(at(tv, 28.75, 29.35)) * (1 - ease(at(tv, 51.7, 52.4)))

def fog_amt(tv):
    if tv < 5.4: return 0.85
    if tv < 13.24: return lerp(0.25, 0.65, at(tv, 5.4, 13.2))
    if tv < 18.92: return 0.7
    if tv < 22.02: return 0.85 * ease(at(tv, 19.4, 21.0))
    if tv < 28.75: return 0.85
    return 0.85 * (1 - ease(at(tv, 28.8, 29.8)))

def drip_t0(tv):
    if tv < 5.4: return -3.0
    if 18.92 <= tv < 28.75: return 21.2
    return None

_DR = {}
def _drops(side):
    if side not in _DR:
        rng = np.random.default_rng(30 + side)
        _DR[side] = [(rng.uniform(0.08, 0.92), rng.uniform(0.25, 0.95), rng.uniform(0.06, 0.16), rng.uniform(0, 2.5)) for _ in range(16)]
    return _DR[side]

def fog_overlay(img, cam, tv, a, amount, t0):
    lay = Image.new('RGBA', img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    for side in (-1, 1):
        q = glass_quad(side, a)
        P = [proj(cam, p) for p in q]
        d.polygon(P, fill=(235, 241, 246, int(30 + 190 * amount)))
        if amount < 0.3:
            (x0, y0), (x1, y1), (x2, y2), (x3, y3) = P
            for k, f in enumerate((0.25, 0.42)):
                d.line([tuple(map(float, lerp(np.array((x0, y0)), np.array((x3, y3)), f + 0.2))), tuple(map(float, lerp(np.array((x1, y1)), np.array((x2, y2)), f)))], fill=(255, 255, 255, 60), width=10 - 4 * k)
        if t0 is not None and amount > 0.3:
            for (u, v, sp, dl) in _drops(side):
                age = tv - t0 - dl * 0.4
                if age < 0: continue
                vv = max(0.02, v - sp * age)
                def at_uv(uu, vv_):
                    top = lerp(np.array(P[3]), np.array(P[2]), uu); bot = lerp(np.array(P[0]), np.array(P[1]), uu)
                    return lerp(bot, top, vv_)
                p0 = at_uv(u, v); p1 = at_uv(u, vv)
                d.line([tuple(map(float, p0)), tuple(map(float, p1))], fill=(150, 175, 195, 70), width=9)
                r = 9
                d.ellipse([p1[0] - r, p1[1] - r * 1.25, p1[0] + r, p1[1] + r * 1.25], fill=(170, 200, 225, 235))
                d.ellipse([p1[0] - 3, p1[1] - 6, p1[0] + 2, p1[1] - 1], fill=(255, 255, 255, 255))
    lay = lay.filter(ImageFilter.GaussianBlur(1.5))
    img.alpha_composite(lay)

def scene(tv, night=0.0, warm=0.0, mold=False):
    items = list(outside()) + list(bedroom()) + sashes(ang(tv))
    if mold: items += [(m, np.eye(4)) for m in mold_spots()]
    return items, env_bed(night, warm)

def finish(img, cam, tv):
    fog_overlay(img, cam, tv, ang(tv), fog_amt(tv), drip_t0(tv))

def face(p, c, extra=0.0): return math.atan2(c[0] - p[0], c[2] - p[2]) + extra

# ---------------------------------------------------------------- plans
def S1(tv):
    items, env = scene(tv)
    cam = cam_lerp(((0.6, 1.5, -0.55), (0.6, 1.45, -2.35), 48), ((0.6, 1.5, -0.95), (0.6, 1.45, -2.35), 48), at(tv, 0, 2.7))
    def post(img, cam): finish(img, cam, tv)
    return items, cam, env, post

def S2(tv):
    items, env = scene(tv)
    items += sleeper(tv)
    u = ease(at(tv, 2.7, 4.6))
    cam = cam_lerp(((0.9, 1.6, 1.3), (0.2, 1.2, -2.2), 52), ((-1.45, 2.05, -0.55), (-2.7, 0.9, -1.5), 46), u)
    def post(img, cam):
        finish(img, cam, tv)
        if tv >= 3.28: ov.paste(img, ov.pill("PAS LE VITRAGE", 54, ov.RED), W / 2, 300, scale=ov.pop(tv - 3.28))
        if tv >= 4.6:
            x, y = proj(cam, HEAD_W); ov.ring(img, x, y, 150, 120, at(tv, 4.6, 5.0), ov.YEL, 12)
    return items, cam, env, post

def breath(tv, t0, t1):
    out = []
    for k in range(int((t1 - t0) / 1.6) + 1):
        tb = t0 + k * 1.6
        out += smoke(tv, tb, tb + 0.6, HEAD_W + np.array((0.18, 0.3, 0.0)), 7, 2.2, (0.3, 0.2, 0.08), 0.03, 0.015, 0.045, (0.85, 0.9, 1.0), (0.95, 0.97, 1.0), 40 + k, emit=0.6)
    return out

def S3(tv):
    items, env = scene(tv, night=1.0)
    items += sleeper(tv, mouth=0.25, nod=0.03 * math.sin(tv * 2)) + breath(tv, 5.4, 13.3)
    cam = cam_lerp(((-1.55, 2.75, -1.0), (-2.6, 0.95, -1.5), 46), ((-1.65, 2.6, -1.1), (-2.62, 0.95, -1.5), 46), at(tv, 5.4, 9.95))
    def post(img, cam):
        ov.tint(img, (20, 30, 80), 0.16)
        x, y = proj(cam, HEAD_W)
        for k in range(3):
            ph = (tv * 0.6 + k / 3) % 1.0
            ov.paste(img, ov.text_img("Z", 56 + 22 * k, ov.WHITE), x + 120 + 60 * ph + 30 * k, y - 160 - 220 * ph, alpha=1 - ph)
        if tv >= 8.16: ov.paste(img, ov.pill("≈ 30 G D'EAU / HEURE", 54, (40, 120, 230)), W / 2, 1500, scale=ov.pop(tv - 8.16))
    return items, cam, env, post

def S4(tv):
    items, env = scene(tv, night=1.0)
    items += sleeper(tv, mouth=0.25) + breath(tv, 5.4, 13.3)
    cam = cam_lerp(((0.4, 1.7, 1.1), (-1.0, 1.0, -1.9), 52), ((0.2, 1.65, 0.8), (-0.9, 1.05, -1.95), 52), at(tv, 9.95, 13.24))
    def post(img, cam):
        finish(img, cam, tv); ov.tint(img, (20, 30, 80), 0.16)
        if tv >= 10.24: ov.paste(img, ov.pill("À 2 · PORTE FERMÉE", 50, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - 10.24))
        lvl = ease(at(tv, 10.3, 12.9))
        if tv >= 10.2:
            ov.gauge(img, 860, 1170, 160, 330, lvl, "EAU", ("≈ 0,5 L" if lvl > 0.95 else f"{int(lvl * 500)} ml"), (90, 170, 245))
    return items, cam, env, post

def S5(tv):
    items, env = scene(tv)
    for k in range(10):
        tb = 16.72 + k * 0.1; u = at(tv, tb, tb + 0.2)
        if u <= 0: continue
        x = -0.6 + (k % 5) * 0.28; z = 0.25 + (k // 5) * 0.3
        items.append((bottle(), ch(T(x, 0, z), S(back_out(u) * 1.15))))
    cam = cam_lerp(((0.25, 1.25, 2.7), (-0.15, 0.45, 0.0), 46), ((0.15, 1.1, 2.35), (-0.15, 0.42, 0.05), 46), at(tv, 13.24, 18.92))
    def post(img, cam):
        finish(img, cam, tv)
        for k, (w_, t_) in enumerate((("🚿 DOUCHES", 14.44), ("CUISINE", 14.96), ("LINGE", 15.68))):
            if tv >= t_: ov.paste(img, ov.pill(w_.replace("🚿 ", ""), 50, (40, 120, 230)), W / 2, 260 + k * 105, scale=ov.pop(tv - t_))
        if tv >= 16.72: ov.paste(img, ov.pill("≈ 10 L DE VAPEUR / JOUR", 56, ov.RED), W / 2, 1500, scale=ov.pop(tv - 16.72))
    return items, cam, env, post

def S6(tv):
    items, env = scene(tv)
    items += smoke(tv, 18.9, 21.2, (0.3, 1.0, -1.55), 9, 1.8, (0.08, 0.2, -0.4), 0.06, 0.025, 0.06, (0.9, 0.93, 0.97), (1, 1, 1), 61, emit=0.55)
    items += smoke(tv, 18.9, 21.2, (0.95, 1.0, -1.55), 9, 1.8, (-0.05, 0.2, -0.4), 0.06, 0.025, 0.06, (0.9, 0.93, 0.97), (1, 1, 1), 62, emit=0.55)
    cam = cam_lerp(((1.25, 1.35, -0.2), (0.6, 1.35, -2.35), 50), ((1.15, 1.4, -0.55), (0.6, 1.4, -2.35), 50), at(tv, 18.92, 22.02))
    def post(img, cam):
        finish(img, cam, tv)
        if tv >= 19.84: ov.paste(img, ov.pill("VITRE FROIDE", 52, (40, 120, 230)), W / 2, 300, scale=ov.pop(tv - 19.84))
    return items, cam, env, post

def S7(tv):
    items, env = scene(tv, mold=tv >= 24.04)
    cam = cam_lerp(((0.8, 1.5, 1.0), (0.6, 1.4, -2.35), 52), ((0.72, 1.48, 0.6), (0.6, 1.4, -2.35), 52), at(tv, 22.02, 26.1))
    def post(img, cam):
        finish(img, cam, tv)
        if tv >= 23.2: ov.paste(img, ov.pill("1. BUÉE", 52, (40, 120, 230)), W / 2, 290, scale=ov.pop(tv - 23.2))
        if tv >= 24.04: ov.paste(img, ov.pill("2. MOISISSURES", 52, ov.RED), W / 2, 400, scale=ov.pop(tv - 24.04))
    return items, cam, env, post

def S8(tv):
    items, env = scene(tv)
    p = (1.75, 0, -1.55); c = (1.0, 1.4, 1.6)
    if tv < 28.6: kw = dict(armR=(0.35, 1.2), elbowR=2.1, brow=-0.3, tilt=0.12)
    else: kw = dict(armR=(1.2 * ease(at(tv, 28.6, 28.9)) + 0.2, 0.35), brow=0.5, mouth=0.4)
    items += rog(pos=p, yaw=face(p, c, 0.1), t=tv, **kw)[0]
    items += smoke(tv, 28.9, 29.65, (0.6, 1.5, -2.0), 14, 1.2, (0, 0.15, -1.2), 0.15, 0.05, 0.12, (0.92, 0.95, 1.0), (1, 1, 1), 70, emit=0.55)
    cam = cam_lerp(((1.15, 1.45, 1.75), (1.0, 1.25, -2.2), 50), ((1.1, 1.42, 1.45), (1.0, 1.25, -2.2), 50), at(tv, 26.1, 29.65))
    def post(img, cam):
        finish(img, cam, tv)
        if tv >= 26.24: ov.paste(img, ov.pill("LA SOLUTION :", 52, ov.GREEN), W / 2, 300, scale=ov.pop(tv - 26.24))
        if tv >= 28.75: ov.paste(img, ov.text_img("AÉRER !", 110, ov.YEL), W / 2, 420, scale=ov.pop(tv - 28.75))
    return items, cam, env, post

def cold_arrows(img, cam, tv):
    c0 = np.array(proj(cam, (WX, 1.5, -2.3)))
    for k, (dx, dy) in enumerate(((-330, 230), (0, 330), (330, 230))):
        ph = (tv * 0.7 + k * 0.33) % 1.0
        pts = [tuple(c0 + np.array((dx, dy)) * f + np.array((0, 26 * math.sin(f * 6 + k)))) for f in np.linspace(0.05, 1.0, 9)]
        ov.arrow(img, pts, ph * 1.4, (120, 190, 255), 16, int(230 * (1 - max(0, ph - 0.7) / 0.3)))

def S9(tv):
    items, env = scene(tv)
    p = (1.6, 0, -1.2); c = (0.7, 1.4, 1.9)
    items += rog(pos=p, yaw=face(p, c, -0.2), armR=(0.35, 0.9), armL=(0.35, 0.9), elbowR=1.4, elbowL=1.4, shiver=0.5, brow=-0.3, t=tv)[0]
    for k in range(3):
        items += smoke(tv, 29.6 + k * 2.4, 31.6 + k * 2.4, (0.2 + 0.4 * k, 1.1, -0.6), 6, 1.4, (0.0, 0.25, -1.4), 0.12, 0.04, 0.1, (0.9, 0.93, 0.97), (1, 1, 1), 80 + k, emit=0.55)
    cam = cam_lerp(((0.6, 1.5, 2.2), (0.85, 1.15, -2.2), 54), ((0.65, 1.45, 1.9), (0.85, 1.15, -2.2), 54), at(tv, 29.65, 37.24))
    def post(img, cam):
        cold_arrows(img, cam, tv)
        ov.paste(img, ov.pill("1 · AÈRE MATIN ET SOIR", 50, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - 29.68))
        if 33.2 <= tv < 35.3: ov.paste(img, ov.pill("5 À 10 MIN", 56, (40, 120, 230)), W / 2, 420, scale=ov.pop(tv - 33.2))
        if 34.24 <= tv < 35.3:
            x, y = proj(cam, (RADB[0], RADB[1] + 0.55, RADB[2])); ov.paste(img, ov.pill("CHAUFFAGE OFF", 44, ov.RED), x, y - 50, scale=ov.pop(tv - 34.24))
        if tv >= 35.32:
            ov.paste(img, ov.pill("GRAND OUVERT", 42, ov.GREEN), 280, 470, scale=ov.pop(tv - 35.32))
            ov.paste(img, ov.check_icon(46), 280, 580, scale=ov.pop(tv - 35.45))
        if tv >= 36.16:
            ov.paste(img, ov.pill("ENTREBÂILLÉ", 42, ov.RED), 800, 470, scale=ov.pop(tv - 36.16))
            ov.paste(img, ov.cross_icon(46), 800, 580, scale=ov.pop(tv - 36.3))
    return items, cam, env, post

def S10(tv):
    items, env = scene(tv)
    cam = cam_lerp(((0.62, 2.0, -1.35), (0.6, 1.93, -2.3), 40), ((0.6, 2.0, -1.55), (0.6, 1.93, -2.3), 40), at(tv, 37.24, 41.6))
    def post(img, cam):
        ov.paste(img, ov.pill("2 · NE BOUCHE PAS LES GRILLES", 46, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - 37.24))
        x, y = proj(cam, GRILLE)
        if tv >= 38.0: ov.ring(img, x, y, 360, 90, at(tv, 38.0, 38.5), ov.YEL, 12)
        if tv >= 38.6:
            for k in range(4):
                ph = (tv * 0.8 + k * 0.25) % 1.0
                ov.arrow(img, [(x - 240 + 160 * k, y - 40), (x - 240 + 160 * k, y - 40 - 260 * min(1, ph * 1.3))], 1.0, (120, 190, 255), 14, int(220 * (1 - ph)))
    return items, cam, env, post

def S11(tv):
    items, env = scene(tv)
    suck = []
    for k in range(10):
        ph = (tv * 0.55 + k / 10) % 1.0; a_ = k * 2.4 + ph * 4
        r = 0.55 * (1 - ph)
        p = np.array(VMC) + np.array((r * math.cos(a_), r * math.sin(a_) * 0.6, 0.35 * (1 - ph) + 0.04))
        suck.append((puffm((0.92, 0.95, 1.0), 0.6), ch(T(*p), S(0.015 + 0.02 * (1 - ph)))))
    tissue = box(0.22, 0.28, 0.006, hexc('FFFFFF'), base=False, emit=0.55)
    u = ease_out(at(tv, 42.1, 42.6))
    tp = lerp(np.array((VMC[0] - 0.3, VMC[1] - 0.5, VMC[2] + 0.5)), np.array((VMC[0], VMC[1], VMC[2] + 0.04)), u)
    items += suck + [(tissue, ch(T(*tp), Rx(-0.6 * (1 - u)), Rz(0.3 * (1 - u))))]
    cam = cam_lerp(((1.85, 2.2, -1.0), (2.35, 2.5, -2.3), 46), ((1.9, 2.25, -1.25), (2.35, 2.52, -2.3), 46), at(tv, 41.6, 43.28))
    def post(img, cam):
        ov.paste(img, ov.pill("VMC", 60, (40, 120, 230)), W / 2, 300, scale=ov.pop(tv - 41.68))
        if tv >= 42.6: ov.paste(img, ov.pill("LA FEUILLE TIENT = ÇA ASPIRE", 44, ov.GREEN), W / 2, 1500, scale=ov.pop(tv - 42.6))
    return items, cam, env, post

def hum_bar(img, cx, cy, val, zone):
    card = Image.new('RGBA', (900, 250), (0, 0, 0, 0)); d = ImageDraw.Draw(card)
    d.rounded_rectangle([0, 0, 899, 249], 36, fill=(22, 28, 36, 240), outline=(255, 255, 255), width=6)
    x0, x1, yb = 60, 840, 170
    X = lambda v: x0 + (x1 - x0) * v / 100
    d.rounded_rectangle([X(0), yb - 18, X(40), yb + 18], 18, fill=(240, 150, 60))
    d.rounded_rectangle([X(60), yb - 18, X(100), yb + 18], 18, fill=(70, 140, 235))
    d.rectangle([X(40), yb - 18 - 8 * zone, X(60), yb + 18 + 8 * zone], fill=(46, 184, 114))
    f = ov.font(30)
    for v in (40, 60):
        l, t, r, b = d.textbbox((0, 0), str(v), font=f); d.text((X(v) - (r - l) / 2, yb + 26), str(v), font=f, fill=(255, 255, 255))
    xm = X(val); d.polygon([(xm - 20, yb - 52), (xm + 20, yb - 52), (xm, yb - 22)], fill=(255, 255, 255))
    txt = f"{int(round(val))} %"; f2 = ov.font(84); l, t, r, b = d.textbbox((0, 0), txt, font=f2)
    col = (120, 255, 150) if 40 <= val <= 60 else (255, 140, 90)
    d.text((450 - (r - l) / 2 - l, 22 - t), txt, font=f2, fill=col)
    ov.comp(img, card, int(cx - 450), int(cy - 125))

def S12(tv):
    items, env = scene(tv)
    pop_ = back_out(at(tv, 44.0, 44.3))
    if pop_ > 0: items.append((hygrometer(), ch(T(TABLE[0] + 0.08, 0.5, TABLE[2] + 0.08), Ry(0.5), S(pop_ * 1.3))))
    cam = cam_lerp(((-2.3, 0.78, 0.45), (-2.66, 0.57, -0.27), 40), ((-2.38, 0.74, 0.25), (-2.66, 0.57, -0.27), 40), at(tv, 43.28, 50.35))
    def post(img, cam):
        ov.paste(img, ov.pill("3 · UN HYGROMÈTRE", 52, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - 43.28))
        if tv >= 46.12: ov.paste(img, ov.pill("MOINS DE 10 €", 50, ov.GREEN), W / 2, 410, scale=ov.pop(tv - 46.12))
        if tv >= 44.6:
            val = 78 - 28 * ease(at(tv, 48.3, 49.3))
            hum_bar(img, W / 2, 1460, val, at(tv, 48.64, 49.0))
            Mh = ch(T(TABLE[0] + 0.08, 0.5, TABLE[2] + 0.08), Ry(0.5), S(1.3)); sp = (Mh @ np.array((0, 0.0675, 0.03, 1)))[:3]
            x, y = proj(cam, sp)
            ov.paste(img, ov.text_img(f"{int(round(val))}%", 68, (120, 255, 150) if val <= 60 else (255, 140, 90), shadow=False), x, y)
    return items, cam, env, post

def S13(tv):
    warm = ease(at(tv, 53.76, 54.6))
    items, env = scene(tv, warm=warm)
    cam = cam_lerp(((0.2, 1.6, 2.4), (0.3, 1.05, -2.2), 56), ((0.25, 1.55, 2.0), (0.35, 1.05, -2.2), 56), at(tv, 50.35, 56.5))
    def post(img, cam):
        if tv < 52.3: cold_arrows(img, cam, tv)
        if tv >= 51.4: ov.paste(img, ov.pill("10 MIN = MURS TOUJOURS CHAUDS", 46, ov.GREEN), W / 2, 300, scale=ov.pop(tv - 51.4))
        if tv >= 52.24: ov.readout(img, 290, 470, "19°", (120, 255, 150))
        if tv >= 54.44:
            x, y = proj(cam, (RADB[0], 0.45, RADB[2])); ov.glow(img, x, y, 380, (255, 150, 70), 0.45 * warm)
            ov.paste(img, ov.pill("AIR SEC = CHAUFFE MIEUX", 50, ov.ORANGE), W / 2, 1500, scale=ov.pop(tv - 54.44))
    return items, cam, env, post

def S14(tv):
    items, env = scene(tv)
    p = (1.55, 0, -1.55); c = (1.05, 1.45, 1.4); up = 0.3 + 2.0 * at(tv, 57.4, 57.8)
    items += rog(pos=p, yaw=face(p, c, 0.0), armR=(up, 0.1), armL=(up, 0.1), brow=0.2, mouth=0.6, blush=1.0, t=tv)[0]
    cam = cam_lerp(((1.0, 1.5, 1.75), (1.05, 1.2, -2.2), 52), ((0.98, 1.45, 1.4), (1.05, 1.22, -2.2), 52), at(tv, 56.5, VEND + TAIL))
    def post(img, cam):
        ov.tint(img, (255, 230, 170), 0.05)
    return items, cam, env, post

SHOTS = [(2.7, S1), (5.4, S2), (9.95, S3), (13.24, S4), (18.92, S5), (22.02, S6), (26.1, S7), (29.65, S8), (37.24, S9), (41.6, S10), (43.28, S11), (50.35, S12), (56.5, S13), (99, S14)]

def sfx(P):
    for k in range(6): P(aud.plink(), 0.4 + k * 0.35, 0.3)
    P(aud.pop(), 3.28, 0.6); P(aud.pop(), 4.6, 0.6)
    P(aud.pop(), 8.16, 0.6); P(aud.pop(), 10.24, 0.5)
    for k in range(8): P(aud.plink(), 10.4 + k * 0.32, 0.25)
    P(aud.pop(), 14.44, 0.5); P(aud.pop(), 14.96, 0.5); P(aud.pop(), 15.68, 0.5)
    for k in range(10): P(aud.pop(0.1), 16.72 + k * 0.1, 0.35)
    P(aud.thud(0.4, 90), 16.8, 0.4)
    P(aud.whoosh(1.0), 19.2, 0.3); P(aud.pop(), 19.84, 0.5)
    for k in range(6): P(aud.plink(), 21.3 + k * 0.28, 0.35)
    P(aud.pop(), 23.2, 0.5); P(aud.pop(), 24.04, 0.6)
    P(aud.pop(), 26.24, 0.6); P(aud.creak(), 28.7, 0.7); P(aud.wind(2.5), 28.9, 0.5); P(aud.ding(), 28.8, 0.5)
    P(aud.pop(), 29.68, 0.5); P(aud.tick(), 33.2, 0.8); P(aud.pop(), 34.24, 0.5); P(aud.ding(), 35.45, 0.45); P(aud.thud(0.3, 120), 36.3, 0.5)
    P(aud.pop(), 37.24, 0.5); P(aud.pop(), 38.0, 0.4); P(aud.pop(), 41.68, 0.6); P(aud.hiss(1.2), 41.9, 0.35); P(aud.ding(), 42.6, 0.45)
    P(aud.pop(), 43.28, 0.5); P(aud.pop(), 44.0, 0.6); P(aud.beep(0.1, 1800), 44.6, 0.6); P(aud.pop(), 46.12, 0.5); P(aud.riser(0.9), 48.3, 0.35); P(aud.ding(), 49.3, 0.5)
    P(aud.creak(), 51.7, 0.5); P(aud.thud(0.3, 110), 52.35, 0.5); P(aud.pop(), 51.4, 0.5); P(aud.pop(), 54.44, 0.6)
    P(aud.ding(), 56.7, 0.7); P(aud.pop(), CTA[2], 0.5); P(aud.pop(), CTA[2] + 0.3, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_buee')
