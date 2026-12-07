"""Épisode : « Ton robinet de jardin peut exploser cet hiver… »"""
from epcore import *
from set_ext import *
from PIL import ImageDraw
from w_robinet import WORDS, MERGE, HL, VEND

OFF, TAIL = 0.4, 2.8
SUBS = build_subs(WORDS, MERGE)
HOOK = ("TON ROBINET DE JARDIN", "PEUT EXPLOSER CET HIVER", 4.5)
CTA = ("TON ROBINET DE JARDIN,", "IL EST ENCORE PLEIN ?", 57.16)

def face(p, c, extra=0.0): return math.atan2(c[0] - p[0], c[2] - p[2]) + extra

def roger_w(**kw):
    items, anc = rog(**kw)
    items.append((beanie(), ch(anc['head'], T(0, 0.08, 0))))
    return items, anc

def crack_line(img, x, y, scale=1.0, col=(232, 64, 52), seed=3, u=1.0):
    rng = np.random.default_rng(seed); d = ImageDraw.Draw(img)
    pts = [(x, y - 70 * scale)]
    for k in range(6): pts.append((x + rng.uniform(-28, 28) * scale, y - 70 * scale + (k + 1) * 24 * scale))
    n = max(2, int(len(pts) * clamp01(u)))
    d.line(pts[:n], fill=col + (255,), width=int(9 * scale), joint='curve')

def shake(tv, t0, dur, amp):
    k = clamp01(1 - (tv - t0) / dur) if tv >= t0 else 0
    return np.array((math.sin(tv * 83) * amp * k, math.cos(tv * 71) * amp * k, 0))

def snowfx(img, tv, amt=0.8): ov.snow(img, tv, amt)

# ---------------------------------------------------------------- plans
def S1(tv):
    items = list(facade(1.0)) + tap_items(0.0, frost=1.0)
    sh = shake(tv, 1.5, 0.5, 0.012)
    e0 = np.array((0.75, 1.25, 2.0)); t0 = np.array((0.0, 0.62, 0.08))
    cam = cam_lerp((tuple(e0 + sh), tuple(t0 + sh), 44), (tuple(e0 + np.array((-0.3, -0.3, -0.95)) + sh), tuple(t0 + sh), 44), at(tv, 0, 4.5))
    def post(img, cam):
        snowfx(img, tv)
        if 1.5 <= tv < 2.3:
            x, y = proj(cam, TAP + np.array((0, 0, 0.15))); crack_line(img, x, y, 1.4, u=at(tv, 1.5, 1.65))
        if tv >= 2.96: ov.paste(img, ov.pill("SANS AUCUN BRUIT", 54, (30, 30, 40)), W / 2, 1500, scale=ov.pop(tv - 2.96))
    return items, cam, ENV_SNOW, post

def studio_cam(tv, a, b, t0, t1, sh=np.zeros(3)):
    (e0, g0, f0), (e1, g1, f1) = a, b
    u = at(tv, t0, t1)
    return Cam(tuple(lerp(np.array(e0), np.array(e1), ease(u)) + sh), tuple(lerp(np.array(g0), np.array(g1), ease(u)) + sh), lerp(f0, f1, u))

def S2(tv):
    ice = ease(at(tv, 5.8, 8.4)); grow = ease(at(tv, 7.3, 8.6))
    items = pipe_cut() + water_core(ice, grow) + ice_crystals(ice)
    cam = studio_cam(tv, ((0.9, 1.35, 3.0), (0, 1.0, 0), 44), ((0.75, 1.3, 2.6), (0, 1.0, 0), 44), 4.5, 9.3)
    def post(img, cam):
        ov.paste(img, ov.pill("VUE EN COUPE", 44, (30, 30, 40)), W / 2, 1680, scale=ov.pop(tv - 4.6))
        x, y = proj(cam, pipe_pt(0.0, PR + 0.05))
        ov.paste(img, ov.pill("EAU" if ice < 0.5 else "GLACE", 52, (40, 120, 230) if ice < 0.5 else (120, 190, 240)), x - 190, y, scale=ov.pop(tv - 4.7) if ice < 0.5 else ov.pop(tv - 7.1))
        if tv >= 7.36: ov.paste(img, ov.pill("+9 % DE VOLUME", 62, ov.RED), W / 2, 1480, scale=ov.pop(tv - 7.36))
    return items, cam, ENV_STUDIO, post

def S3(tv):
    gap = ease_out(at(tv, 14.72, 14.95))
    items = pipe_cut(gap) + water_core(1.0, 1.0 + 0.4 * at(tv, 13.4, 14.7)) + ice_crystals(1.0)
    sh = shake(tv, 14.72, 0.6, 0.03) + (shake(tv, 13.4, 1.3, 0.006) if tv < 14.72 else 0)
    cam = studio_cam(tv, ((0.8, 1.35, 3.0), (0, 1.0, 0), 44), ((0.4, 1.15, 2.1), (0, 1.0, 0), 44), 9.3, 15.55, sh)
    def post(img, cam):
        for k, (xx, tt) in enumerate(((-PH - 0.08, 10.0), (PH + 0.08, 10.64))):
            if tv >= tt:
                x, y = proj(cam, pipe_pt(xx)); ov.paste(img, ov.pill("FERMÉ", 44, ov.RED), x + 230, y, scale=ov.pop(tv - tt))
        if 12.3 <= tv < 14.72:
            x, y = proj(cam, pipe_pt(0.0))
            for k in range(3):
                ph = (tv * 1.4 + k / 3) % 1.0
                for s in (-1, 1): ov.arrow(img, [(x + s * 70, y + (k - 1) * 170), (x + s * (70 + 160 * ph), y + (k - 1) * 170)], 1.0, (255, 255, 255), 14, int(230 * (1 - ph)))
        if tv >= 14.72:
            x, y = proj(cam, pipe_pt(0.0, 0.0, PR)); crack_line(img, x, y, 2.2, u=at(tv, 14.72, 14.85))
            ov.paste(img, ov.text_img("CRAC !", 120, ov.RED), W / 2, 420, scale=ov.pop(tv - 14.72))
    return items, cam, ENV_STUDIO, post

def S4(tv):
    items = list(facade(1.0)) + tap_items(0.0, frost=1.0)
    cam = cam_lerp(((0.45, 0.85, 0.75), (0.0, 0.55, 0.1), 42), ((0.35, 0.8, 0.6), (0.0, 0.55, 0.1), 42), at(tv, 15.55, 18.52))
    def post(img, cam):
        snowfx(img, tv, 0.6)
        x, y = proj(cam, TAP + np.array((0, 0.0, 0.17))); crack_line(img, x, y, 1.0)
        if tv >= 16.64: ov.paste(img, ov.pill("RIEN NE COULE...", 56, (30, 30, 40)), W / 2, 1500, scale=ov.pop(tv - 16.64))
        if tv >= 17.84: ov.paste(img, ov.pill("TANT QUE C'EST GELÉ", 50, (40, 120, 230)), W / 2, 300, scale=ov.pop(tv - 17.84))
    return items, cam, ENV_SNOW, post

def S5(tv):
    items = list(facade(0.5)) + tap_items(0.0, frost=0.0)
    crack = TAP + np.array((0.03, 0.0, 0.17))
    items += smoke(tv, 18.6, 23.0, crack, 26, 0.45, (0.5, 0.2, 0.35), 0.02, 0.008, 0.014, (0.55, 0.78, 0.98), (0.7, 0.86, 1.0), 11, emit=0.4)
    items += drops(tv, 18.6, 23.0, [SPOUT + np.array((0, -0.06, 0)), crack + np.array((0, -0.04, 0))], 0.05, 12, g=6.0)
    items.append((puddle(0.12 + 0.22 * ease_out(at(tv, 18.7, 22.5))), T(0.05, 0.002, 0.3)))
    if tv >= 20.92: items += wet_patch(at(tv, 20.92, 22.4))
    cam = cam_lerp(((0.7, 1.0, 1.25), (0.0, 0.5, 0.1), 46), ((0.55, 1.05, 1.5), (0.0, 0.55, 0.05), 50), at(tv, 18.52, 22.9))
    def post(img, cam):
        ov.paste(img, ov.pill("AU DÉGEL : LA FUITE", 54, (40, 120, 230)), W / 2, 300, scale=ov.pop(tv - 19.0))
        if tv >= 20.92: ov.paste(img, ov.pill("PARFOIS DANS LE MUR", 54, ov.RED), W / 2, 1500, scale=ov.pop(tv - 20.92))
    return items, cam, ENV_THAW, post

def S6(tv):
    turn = -PI * 1.5 * ease(at(tv, 24.1, 24.9))
    items = list(facade(1.0)) + tap_items(turn, frost=0.0)
    p = (-0.33, 0, 0.42)
    items += roger_w(pos=p, yaw=PI, armL=(0.0, 0.55 if 23.6 < tv < 25.2 else 0.1), armR=(0.12, 0.05), t=tv)[0]
    cam = cam_lerp(((2.1, 1.5, 3.4), (-0.1, 1.08, 0.2), 46), ((1.95, 1.45, 3.1), (-0.1, 1.06, 0.2), 46), at(tv, 22.9, 25.85))
    def post(img, cam):
        snowfx(img, tv, 0.5)
        if tv >= 23.76: ov.paste(img, ov.pill("FERMER DEHORS ?", 56, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - 23.76))
        if tv >= 25.04:
            ov.paste(img, ov.cross_icon(60), W / 2, 450, scale=ov.pop(tv - 25.04))
            ov.paste(img, ov.pill("NE SUFFIT PAS", 54, ov.RED), W / 2, 1500, scale=ov.pop(tv - 25.1))
    return items, cam, ENV_SNOW, post

def S6b(tv):
    items = pipe_cut() + water_core(0.0, 0.0)
    cam = studio_cam(tv, ((0.9, 1.35, 3.0), (0, 1.0, 0), 44), ((0.8, 1.32, 2.8), (0, 1.0, 0), 44), 25.85, 27.95)
    def post(img, cam):
        ov.paste(img, ov.pill("VUE EN COUPE", 40, (30, 30, 40)), W / 2, 1740)
        x, y = proj(cam, pipe_pt(-PH - 0.08)); ov.paste(img, ov.pill("CÔTÉ MAISON", 42, (30, 30, 40)), x + 250, y)
        x, y = proj(cam, pipe_pt(PH + 0.08)); ov.paste(img, ov.pill("ROBINET FERMÉ", 42, ov.RED), x + 270, y)
        ov.paste(img, ov.pill("L'EAU RESTE COINCÉE", 56, (40, 120, 230)), W / 2, 1625, scale=ov.pop(tv - 25.92))
    return items, cam, ENV_STUDIO, post

def S7(tv):
    items = list(facade(1.0)) + tap_items(-PI * 1.5, frost=0.0)
    p = (0.55, 0, 0.75); c = (0.15, 1.45, 2.6)
    items += roger_w(pos=p, yaw=face(p, c), armR=(0.3 + 2.3 * at(tv, 28.3, 28.6), 0.1), armL=(0.15, 0.05), brow=0.4, mouth=0.25, t=tv)[0]
    cam = cam_lerp(((0.15, 1.6, 3.9), (0.4, 1.0, 0.3), 46), ((0.18, 1.55, 3.6), (0.4, 1.0, 0.3), 46), at(tv, 27.95, 30.2))
    def post(img, cam):
        snowfx(img, tv, 0.5)
        ov.paste(img, ov.pill("LA BONNE MÉTHODE", 56, ov.GREEN), W / 2, 300, scale=ov.pop(tv - 28.08))
        if tv >= 29.2: ov.paste(img, ov.text_img("3 GESTES", 110, ov.YEL), W / 2, 430, scale=ov.pop(tv - 29.2))
    return items, cam, ENV_SNOW, post

def S8(tv):
    closed = ease(at(tv, 32.0, 32.5))
    items = list(cellar()) + valve_lever(closed)
    p = (0.66, 0, -0.32)
    reach = 1.2 if 31.4 < tv < 33.0 else 0.15
    items += rog(pos=p, yaw=PI + 0.15, armR=(0.05, reach), armL=(0.12, 0.05), brow=0.3, t=tv)[0]
    cam = cam_lerp(((-1.15, 1.5, 2.5), (0.1, 0.85, -0.7), 50), ((-1.05, 1.45, 2.25), (0.1, 0.85, -0.7), 50), at(tv, 30.2, 37.55))
    def post(img, cam):
        ov.paste(img, ov.pill("1 · FERME LA VANNE INTÉRIEURE", 46, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - 30.24))
        if tv >= 32.5:
            x, y = proj(cam, VALVE); ov.ring(img, x, y, 110, 110, at(tv, 32.5, 32.9), ov.GREEN, 12)
        for k, (w_, t_) in enumerate((("GARAGE", 35.2), ("CAVE", 36.0), ("BUANDERIE", 36.56))):
            if tv >= t_: ov.paste(img, ov.pill(w_, 48, (40, 120, 230)), 230 + k * 310, 1500, scale=ov.pop(tv - t_))
    return items, cam, ENV_CELLAR, post

def S9(tv):
    attach = 1 - ease(at(tv, 38.3, 38.7)); slide = at(tv, 39.0, 40.4)
    items = list(facade(1.0)) + tap_items(-PI * 1.5, frost=0.0) + hose(attach, slide)
    cam = cam_lerp(((1.0, 1.25, 1.75), (0.35, 0.35, 0.3), 48), ((0.9, 1.2, 1.55), (0.35, 0.38, 0.3), 48), at(tv, 37.55, 43.0))
    def post(img, cam):
        snowfx(img, tv, 0.4)
        ov.paste(img, ov.pill("2 · DÉBRANCHE LE TUYAU", 52, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - 37.56))
        if tv >= 40.72:
            ov.paste(img, ov.pill("BRANCHÉ = EAU PRISONNIÈRE", 48, ov.RED), W / 2, 1500, scale=ov.pop(tv - 40.72))
    return items, cam, ENV_SNOW, post

def S10(tv):
    turn = -PI * 1.5 * (1 - ease(at(tv, 43.7, 44.4)))
    items = list(facade(1.0)) + tap_items(turn, frost=0.0)
    flow = at(tv, 44.2, 44.5) * (1 - at(tv, 46.8, 47.8))
    if 44.2 <= tv < 48.2:
        items += drops(tv, 44.2, 47.6, [SPOUT + np.array((0, -0.06, 0))], 0.035 + 0.1 * at(tv, 46.5, 47.6), 13, g=7.0)
    items.append((puddle(0.12 + 0.3 * ease_out(at(tv, 44.4, 47.6))), T(0.0, 0.002, 0.15)))
    cam = cam_lerp(((0.55, 0.95, 0.95), (0.0, 0.45, 0.1), 46), ((0.45, 0.9, 0.8), (0.0, 0.45, 0.1), 46), at(tv, 43.0, 50.4))
    def post(img, cam):
        snowfx(img, tv, 0.4)
        ov.paste(img, ov.pill("3 · OUVRE EN GRAND", 54, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - 43.04))
        if 47.2 <= tv < 48.72: ov.paste(img, ov.pill("LA PRESSION DISPARAÎT", 50, (40, 120, 230)), W / 2, 1500, scale=ov.pop(tv - 47.2))
        if tv >= 48.72:
            ov.paste(img, ov.pill("OUVERT TOUT L'HIVER", 54, ov.GREEN), W / 2, 1500, scale=ov.pop(tv - 48.72))
            ov.paste(img, ov.check_icon(56), W / 2, 1640, scale=ov.pop(tv - 48.9))
    return items, cam, ENV_SNOW, post

def S11(tv):
    items = list(cellar()) + valve_lever(1.0) + foam_sleeve(at(tv, 51.6, 53.4))
    cam = cam_lerp(((0.6, 1.45, 0.9), (1.2, 1.0, -0.88), 48), ((0.7, 1.4, 0.7), (1.25, 1.0, -0.88), 48), at(tv, 50.4, 54.45))
    def post(img, cam):
        ov.paste(img, ov.pill("BONUS", 56, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - 50.8))
        if tv >= 51.6: ov.paste(img, ov.pill("MANCHON ISOLANT", 54, (40, 120, 230)), W / 2, 410, scale=ov.pop(tv - 51.6))
    return items, cam, ENV_CELLAR, post

def S12(tv):
    items = list(facade(1.0)) + tap_items(0.0, frost=0.0)
    p = (0.6, 0, 0.7); c = (0.25, 1.45, 2.5); up = 0.3 + 2.1 * at(tv, 55.0, 55.4)
    items += roger_w(pos=p, yaw=face(p, c, -0.1), armR=(up, 0.1), armL=(up, 0.1), brow=0.2, mouth=0.6, blush=1.0, t=tv)[0]
    cam = cam_lerp(((0.2, 1.6, 3.9), (0.35, 0.95, 0.3), 46), ((0.22, 1.55, 3.5), (0.35, 0.98, 0.3), 46), at(tv, 54.45, VEND + TAIL))
    def post(img, cam):
        snowfx(img, tv, 0.7)
        if 55.5 <= tv < 57.16:
            x, y = proj(cam, SPOUT); ov.paste(img, ov.pill("VIDÉ", 44, ov.GREEN), x + 20, y - 260, scale=ov.pop(tv - 55.5))
    return items, cam, ENV_SNOW, post

SHOTS = [(4.5, S1), (9.3, S2), (15.55, S3), (18.52, S4), (22.9, S5), (25.85, S6), (27.95, S6b), (30.2, S7), (37.55, S8), (43.0, S9), (50.4, S10), (54.45, S11), (99, S12)]

def sfx(P):
    P(aud.wind(4.4), 0.0, 0.35); P(aud.chop(), 1.5, 0.5); P(aud.pop(), 2.96, 0.5)
    P(aud.pop(), 4.7, 0.5); P(aud.riser(2.4), 5.8, 0.3); P(aud.pop(), 7.1, 0.5); P(aud.pop(), 7.36, 0.6)
    P(aud.pop(), 10.0, 0.5); P(aud.pop(), 10.64, 0.5); P(aud.creak(), 12.4, 0.6); P(aud.creak(), 13.4, 0.7); P(aud.clang(), 14.72, 0.9); P(aud.thud(), 14.72, 0.8)
    P(aud.wind(3.0), 15.55, 0.3); P(aud.pop(), 16.64, 0.5); P(aud.pop(), 17.84, 0.5)
    P(aud.hiss(4.2), 18.6, 0.35)
    for k in range(18): P(aud.plink(), 18.7 + k * 0.22, 0.3)
    P(aud.pop(), 19.0, 0.5); P(aud.pop(), 20.92, 0.6)
    P(aud.creak(0.7), 24.1, 0.6); P(aud.pop(), 23.76, 0.5); P(aud.thud(0.3, 120), 25.04, 0.6); P(aud.pop(), 25.92, 0.5)
    P(aud.pop(), 28.08, 0.5); P(aud.ding(), 29.2, 0.5)
    P(aud.pop(), 30.24, 0.5); P(aud.clunk(), 32.4, 0.8); P(aud.ding(), 32.6, 0.4); P(aud.pop(), 35.2, 0.5); P(aud.pop(), 36.0, 0.5); P(aud.pop(), 36.56, 0.5)
    P(aud.pop(), 37.56, 0.5); P(aud.clunk(), 38.5, 0.6); P(aud.whoosh(0.7), 39.1, 0.4); P(aud.pop(), 40.72, 0.6)
    P(aud.pop(), 43.04, 0.5); P(aud.creak(0.7), 43.7, 0.6); P(aud.hiss(3.4), 44.2, 0.3)
    for k in range(14): P(aud.plink(), 44.3 + k * 0.25, 0.35)
    P(aud.pop(), 47.2, 0.5); P(aud.ding(), 48.8, 0.5)
    P(aud.pop(), 50.8, 0.6); P(aud.whoosh(1.2), 51.6, 0.35); P(aud.pop(), 51.6, 0.5)
    P(aud.ding(), 55.0, 0.7); P(aud.pop(), 55.5, 0.4); P(aud.pop(), CTA[2], 0.5); P(aud.pop(), CTA[2] + 0.3, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_robinet')
