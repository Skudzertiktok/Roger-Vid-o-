"""Épisode : « Ton radiateur est froid en haut ? C'est une bulle d'air. »"""
from epcore import *
from w_radiateur import WORDS, MERGE, HL, VEND

OFF, TAIL = 0.4, 2.8
SUBS = build_subs(WORDS, MERGE)
HOOK = ("RADIATEUR FROID EN HAUT ?", "C'EST UNE BULLE D'AIR", 3.65)
CTA = ("TON DERNIER COUP DE PURGE,", "IL DATE DE QUAND ?", 59.95)

RAD_X, RAD_Y, RAD_Z = 1.2, 0.18, -2.2          # coin bas-centre du radiateur, collé au mur
RW_, RH_, NRIB, NSEG = 1.0, 0.56, 10, 7
BOIL = (-0.7, 1.05, -2.12)                       # centre de la chaudière
THERMO = (0.25, 1.45, -2.28)

C_COLD, C_MID, C_HOT = np.array((0.25, 0.48, 0.95)), np.array((0.98, 0.86, 0.25)), np.array((0.95, 0.3, 0.14))
def tcol(u):
    u = clamp01(u)
    return lerp(C_COLD, C_MID, u / 0.5) if u < 0.5 else lerp(C_MID, C_HOT, (u - 0.5) / 0.5)

def radiator(profile=None, warm=0.0):
    """profile(yn) -> température 0..1 (vue thermique) ; None = radiateur blanc normal."""
    parts = []; rw = RW_ / NRIB
    for i in range(NRIB):
        x = -RW_ / 2 + (i + 0.5) * rw
        for s in range(NSEG):
            yn = (s + 0.5) / NSEG
            col = tcol(profile(yn)) if profile else lerp(hexc('F1F1EE'), hexc('F6E2D2'), warm)
            emit = 0.55 if profile else 0.0
            parts.append(box(rw * 0.82, RH_ / NSEG + 0.002, 0.09, col, emit=emit).xf(T(x, s * RH_ / NSEG, 0)))
    wh = hexc('E4E4E0')
    parts += [box(RW_ + 0.02, 0.03, 0.1, wh).xf(T(0, RH_, 0)), box(RW_ + 0.02, 0.03, 0.1, wh).xf(T(0, -0.02, 0))]
    m = merge(parts)
    pipes = [cylinder(0.018, RAD_Y + 0.02, 7, hexc('C98A4B')).xf(T(s * (RW_ / 2 + 0.05), -RAD_Y - 0.01, 0.0)) for s in (-1, 1)]
    pipes += [cylinder(0.018, 0.1, 7, hexc('C98A4B')).xf(ch(T(s * (RW_ / 2 + 0.05), 0.0, 0.0), Rz(s * PI / 2))) for s in (-1, 1)]
    valve = merge([cylinder(0.03, 0.06, 9, hexc('FAFAFA')).xf(T(-RW_ / 2 - 0.05, RH_ - 0.04, 0.0)),
                   cylinder(0.04, 0.07, 9, hexc('F5F5F5')).xf(T(-RW_ / 2 - 0.05, RH_ + 0.02, 0.0)),
                   cylinder(0.018, RH_ - 0.04, 7, hexc('C98A4B')).xf(T(-RW_ / 2 - 0.05, 0, 0))])
    screw = cylinder(0.014, 0.035, 8, hexc('D4A84A')).xf(ch(T(RW_ / 2 + 0.005, RH_ - 0.04, 0.02), Rz(-PI / 2)))
    return [(m, T(RAD_X, RAD_Y, RAD_Z)), (merge(pipes), T(RAD_X, RAD_Y, RAD_Z)), (valve, T(RAD_X, RAD_Y, RAD_Z)), (screw, T(RAD_X, RAD_Y, RAD_Z))]

SCREW_W = np.array((RAD_X + RW_ / 2 + 0.04, RAD_Y + RH_ - 0.04, RAD_Z + 0.02))

def boiler(fill_ang=0.0):
    w = hexc('F4F4F2')
    parts = [box(0.48, 0.72, 0.3, w, base=False), box(0.3, 0.08, 0.01, hexc('203040'), base=False, emit=0.6).xf(T(0, 0.2, 0.155)),
             box(0.44, 0.06, 0.28, hexc('DADAD6'), base=False).xf(T(0, -0.36, 0)),
             cylinder(0.055, 0.012, 14, hexc('FFFFFF'), emit=0.3).xf(ch(T(0.12, -0.08, 0.152), Rx(PI / 2))),
             cylinder(0.06, 0.012, 14, hexc('333333')).xf(ch(T(0.12, -0.08, 0.148), Rx(PI / 2)))]
    for k, xx in enumerate((-0.15, -0.05, 0.05, 0.15)):
        parts.append(cylinder(0.018, 0.4, 7, hexc('C98A4B')).xf(T(xx, -0.8, 0.0)))
    knob = merge([cylinder(0.03, 0.04, 8, hexc('2E6FD8')).xf(ch(Rx(PI / 2))), box(0.08, 0.018, 0.02, hexc('2E6FD8'), base=False).xf(T(0, 0, 0.04))])
    return [(merge(parts), T(*BOIL)), (knob, ch(T(BOIL[0] - 0.05, BOIL[1] - 0.5, BOIL[2] + 0.05), Rz(fill_ang)))]

def thermostat():
    return [(merge([box(0.12, 0.12, 0.03, hexc('FAFAFA'), base=False), cylinder(0.04, 0.02, 12, hexc('DDDDDD')).xf(ch(T(0, 0, 0.015), Rx(PI / 2)))]), T(*THERMO))]

def purge_key():
    return merge([box(0.012, 0.012, 0.05, hexc('D4A84A'), base=False).xf(T(0, 0, 0.025)), box(0.07, 0.022, 0.008, hexc('D4A84A'), base=False).xf(T(0, 0, 0.05))])

def cloth_cup(u1, u2):
    out = []
    if u1 > 0:
        k = back_out(u1)
        cl = merge([box(0.006, 0.15, 0.13, hexc('5B8DEF'), base=False), box(0.007, 0.02, 0.13, hexc('F2F2F2'), base=False).xf(T(0, -0.05, 0))])
        out.append((cl, ch(T(SCREW_W[0] + 0.012, SCREW_W[1] - 0.05, SCREW_W[2] - 0.02), S(1, k, k))))
    if u2 > 0:
        dy = -0.45 * (1 - ease_out(u2))
        cup = merge([cylinder(0.05, 0.08, 12, hexc('E25D5D')), cylinder(0.042, 0.081, 12, hexc('7A2A2A')).xf(T(0, 0.001, 0))])
        hand = merge([sphere(0.05, 8, 6, SKIN).xf(T(0.06, 0.03, 0.02)), cylinder(0.055, 0.5, 8, SWEAT).xf(ch(T(0.07, 0.0, 0.03), Rz(-0.9), T(0, -0.5, 0)))])
        base_p = SCREW_W + np.array((0.04, -0.2 + dy, 0.06))
        out += [(cup, T(*base_p)), (hand, T(*base_p))]
    return out

def env_r(heat=0.0, cold=0.0):
    pts = [((RAD_X, 0.6, RAD_Z + 0.4), (1.0, 0.55, 0.25), 0.15 + 0.9 * heat, 1.6)]
    e = dict(bg=(0.1, 0.1, 0.12), sun=(0.35, 0.75, 0.6), sun_col=lerp(np.array((0.55, 0.58, 0.66)), np.array((0.66, 0.6, 0.52)), heat),
             sky_amb=lerp(np.array((0.62, 0.66, 0.76)), np.array((0.7, 0.63, 0.55)), heat), gnd_amb=(0.34, 0.31, 0.3), points=pts, shadow=0.3,
             shadow_col=(0.12, 0.08, 0.1), shadow_box=(-3.15, 3.2, -2.3, 3.5))
    return e

def base(tv):
    return list(room(False)['static']) + boiler() + thermostat()

def thermal_pill(img, tv, t0):
    ov.paste(img, ov.pill("VUE THERMIQUE", 38, (30, 30, 40)), W / 2, 1680, scale=ov.pop(tv - t0))

half = lambda yn: 0.95 if yn < 0.5 else (0.12 if yn > 0.62 else 0.5)
def warmup(u): return lambda yn: lerp(half(yn), 0.95, clamp01(u))

def face(p, c, extra=0.0): return math.atan2(c[0] - p[0], c[2] - p[2]) + extra

def roger_at_rad(tv, **kw):
    d = dict(pos=(2.05, 0, -1.6), yaw=-PI / 2 - 0.55, armR=(0.15, 1.05), armL=(0.15, 0.1), brow=-0.7, t=tv)
    d.update(kw); return rog(**d)[0]

def S1(tv):
    p = (0.3, 0, -1.45); c = (0.85, 1.35, 1.8)
    items = base(tv) + radiator(half) + roger_at_rad(tv, pos=p, yaw=face(p, c, 0.45), shiver=0.7, armR=(0.35, 0.9), armL=(0.35, 0.9), elbowR=1.4, elbowL=1.4, brow=-0.8)
    cam = cam_lerp(((0.9, 1.45, 1.95), (0.7, 0.78, -1.9), 50), ((0.85, 1.35, 1.55), (0.72, 0.75, -1.9), 50), at(tv, 0, 3.65))
    def post(img, cam): thermal_pill(img, tv, 0.6)
    return items, cam, env_r(0.2), post

def bubbles_items(tv, t0, n=14, rise=True):
    out = []; rng = np.random.default_rng(4)
    xs = rng.uniform(-0.42, 0.42, n); ph = rng.uniform(0, 6.3, n)
    for k in range(n):
        tb = t0 + k * 0.22
        u = clamp01((tv - tb) / 1.2)
        if tv < tb and rise: continue
        y = lerp(0.05, RH_ - 0.07 - 0.05 * (k % 3), ease_out(u)) if rise else RH_ - 0.07 - 0.05 * (k % 3)
        out.append((puffm((0.86, 0.94, 1.0), 0.8), ch(T(RAD_X + xs[k] + 0.02 * math.sin(tv * 3 + ph[k]), RAD_Y + y, RAD_Z + 0.075), S(0.018 + 0.006 * (k % 3)))))
    return out

def water_items(tv, n=10, col=(0.95, 0.45, 0.2)):
    out = []
    for k in range(n):
        x = ((tv * 0.25 + k / n) % 1.0) * RW_ - RW_ / 2
        out.append((puffm(col, 0.7), ch(T(RAD_X + x, RAD_Y + 0.08 + 0.05 * (k % 3), RAD_Z + 0.075), S(0.02))))
    return out

def S2(tv):
    items = base(tv) + radiator(half)
    if tv >= 5.5: items += bubbles_items(tv, -10, rise=False)[:int(14 * clamp01((tv - 5.5) / 0.6))]
    cam = cam_lerp(((1.35, 0.85, -0.6), (1.2, 0.48, -2.2), 42), ((1.3, 0.75, -1.0), (1.2, 0.46, -2.2), 42), at(tv, 3.65, 6.52))
    def post(img, cam):
        thermal_pill(img, tv, 3.65)
        if tv >= 5.52:
            x, y = proj(cam, (RAD_X, RAD_Y + RH_ - 0.08, RAD_Z + 0.08)); ov.ring(img, x, y, 330, 95, at(tv, 5.52, 5.95), (255, 255, 255), 12)
    return items, cam, env_r(0.2), post

def S3(tv):
    items = base(tv) + radiator(half) + water_items(tv) + bubbles_items(tv, 7.0)
    cam = cam_lerp(((1.3, 0.75, -1.0), (1.2, 0.45, -2.2), 42), ((1.25, 0.7, -1.2), (1.2, 0.45, -2.2), 42), at(tv, 6.52, 12.1))
    def post(img, cam):
        thermal_pill(img, tv, 6.52)
        if tv >= 8.4:
            ov.arrow(img, [(150, 1450), (150, 560)], at(tv, 8.4, 8.9), (255, 255, 255), 22)
            ov.paste(img, ov.pill("L'AIR MONTE ↑", 48, (40, 120, 230)), W / 2, 300, scale=ov.pop(tv - 8.5))
    return items, cam, env_r(0.2), post

def S4(tv):
    if tv < 15.2:
        p = (0.35, 0, -1.65); c = (0.9, 1.25, 1.0)
        items = base(tv) + radiator(half) + roger_at_rad(tv, pos=p, yaw=face(p, c, 0.7), armR=(0.3, 0.4), armL=(0.1, 0.05), elbowR=1.7, brow=-0.6, tilt=0.15)
        cam = cam_lerp(((0.8, 1.3, 1.4), (0.85, 0.68, -2.0), 50), ((0.78, 1.22, 1.05), (0.88, 0.65, -2.0), 50), at(tv, 12.1, 15.2))
    else:
        items = base(tv) + radiator(half)
        cam = cam_lerp(((-0.15, 1.5, -0.95), (0.3, 1.38, -2.28), 44), ((-0.05, 1.48, -1.15), (0.3, 1.38, -2.28), 44), at(tv, 15.2, 16.95))
    def post(img, cam):
        thermal_pill(img, tv, 12.1)
        if 13.2 <= tv < 15.2:
            x, y = proj(cam, (RAD_X, RAD_Y + RH_ + 0.05, RAD_Z + 0.08)); ov.paste(img, ov.pill("50 % FROID", 52, (40, 120, 230)), x, y - 70, scale=ov.pop(tv - 13.2))
        if tv >= 15.5:
            x, y = proj(cam, THERMO); v = int(round(lerp(19, 24, ease(at(tv, 15.6, 16.2)))))
            ov.readout(img, x, y - 230, f"{v}°", (255, 140, 90) if v > 20 else (140, 200, 255))
        if tv >= 16.16: ov.paste(img, ov.pill("FACTURE ↑", 56, ov.RED), W / 2, 1500, scale=ov.pop(tv - 16.16))
    return items, cam, env_r(0.2), post

def S5(tv):
    items = base(tv) + radiator() + []
    ri, anc = rog(pos=(1.0, 0, -1.2), yaw=-0.25, armR=(0.6, 1.1), armL=(0.15, 0.05), brow=0.4, t=tv, mouth=0.0)
    items += ri; hp = anc['handR'][:3, 3]
    items.append((purge_key(), ch(T(hp[0], hp[1] + 0.06, hp[2] + 0.04), Rx(-1.2), S(3.2))))
    cam = cam_lerp(((1.45, 1.45, 1.9), (1.0, 0.95, -1.4), 44), ((1.35, 1.4, 1.5), (1.0, 0.98, -1.4), 44), at(tv, 16.95, 20.52))
    def post(img, cam):
        ov.paste(img, ov.pill("LA SOLUTION : PURGER", 54, ov.GREEN), W / 2, 300, scale=ov.pop(tv - 17.28))
    return items, cam, env_r(0.1), post

def S6(tv):
    items = base(tv) + radiator(half)
    p = (0.0, 0, -1.5); c = (-0.25, 1.3, 1.0)
    press = at(tv, 20.9, 21.25) * (1 - at(tv, 21.8, 22.1))
    ri, _ = rog(pos=p, yaw=face(p, c, -0.75), armR=(0.15, 0.05), armL=(0.4 + 0.9 * press, 1.25), brow=0.3, t=tv); items += ri
    cam = cam_lerp(((-0.2, 1.35, 1.2), (-0.45, 0.95, -2.1), 50), ((-0.25, 1.3, 0.95), (-0.48, 0.95, -2.1), 50), at(tv, 20.52, 22.2))
    def post(img, cam):
        ov.paste(img, ov.pill("1 · COUPE LE CHAUFFAGE", 50, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - 20.56))
        x, y = proj(cam, (BOIL[0], BOIL[1] + 0.4, BOIL[2] + 0.16))
        on = tv <= 21.4
        ov.paste(img, ov.pill("ON" if on else "OFF", 52, (40, 160, 90) if on else ov.RED), x, y - 60, scale=1.0 if on else ov.pop(tv - 21.4))
    return items, cam, env_r(0.1), post

def S6b(tv):
    cool = at(tv, 22.3, 24.0)
    items = base(tv) + radiator(lambda yn: lerp(half(yn), 0.08, cool))
    cam = cam_lerp(((1.2, 1.0, -0.4), (1.2, 0.5, -2.2), 44), ((1.2, 0.92, -0.7), (1.2, 0.48, -2.2), 44), at(tv, 22.2, 24.2))
    def post(img, cam):
        ov.paste(img, ov.pill("1 · COUPE LE CHAUFFAGE", 50, ov.ORANGE), W / 2, 300)
        thermal_pill(img, tv, 22.2)
        ov.paste(img, ov.pill("ATTENDS QU'IL REFROIDISSE", 46, (40, 120, 230)), W / 2, 1500, scale=ov.pop(tv - 22.4))
    return items, cam, env_r(0.0), post

def S7(tv):
    items = base(tv) + radiator() + cloth_cup(at(tv, 29.36, 29.6), at(tv, 30.37, 30.6))
    cam = cam_lerp(((2.25, 1.0, -1.05), (1.6, 0.6, -2.2), 44), ((2.12, 0.92, -1.3), (1.64, 0.58, -2.2), 44), at(tv, 24.2, 31.88))
    def post(img, cam):
        ov.paste(img, ov.pill("2 · REPÈRE LE PURGEUR", 50, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - 24.24))
        if tv >= 27.6:
            x, y = proj(cam, SCREW_W); ov.ring(img, x, y, 70, 70, at(tv, 27.6, 28.1), ov.RED, 12)
            ov.paste(img, ov.pill("PURGEUR", 40, ov.RED), x, y - 120, scale=ov.pop(tv - 28.16))
    return items, cam, env_r(0.0), post

def S8(tv):
    warm = at(tv, 39.2, 40.0)
    items = base(tv) + (radiator(lambda yn: lerp(0.08, 0.95 if yn < 0.85 else 0.85, warm)) if tv > 39.2 else radiator()) + cloth_cup(1, 1)
    if tv >= 32.5:
        u = ease_out(at(tv, 32.5, 32.9)); rot = (PI * 0.9) * ease(at(tv, 33.1, 33.8)) - (PI * 0.9) * ease(at(tv, 39.1, 39.7))
        kp = lerp(SCREW_W + np.array((0.25, 0.08, 0.1)), SCREW_W + np.array((0.03, 0, 0)), u)
        items.append((purge_key(), ch(T(*kp), Ry(PI / 2), Rz(rot), S(1.5))))
    if 36.0 <= tv < 38.4:
        items += smoke(tv, 36.0, 38.1, SCREW_W + np.array((0.04, 0.01, 0.02)), 18, 0.6, (0.35, 0.25, 0.25), 0.01, 0.008, 0.035, (0.95, 0.97, 1.0), (1, 1, 1), 21)
    if tv >= 38.3:
        items += drops(tv, 38.3, 39.1, [SCREW_W + np.array((0.03, -0.02, 0.0))], 0.07, 22, floor=RAD_Y + 0.07)
    cam = cam_lerp(((2.15, 0.95, -1.3), (1.64, 0.6, -2.2), 44), ((2.05, 0.9, -1.5), (1.66, 0.6, -2.2), 42), at(tv, 31.88, 40.05))
    def post(img, cam):
        ov.paste(img, ov.pill("3 · OUVRE… PUIS REFERME", 50, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - 31.92))
        if 36.1 <= tv < 38.3:
            x, y = proj(cam, SCREW_W); ov.paste(img, ov.text_img("PSSSHHH", 64, ov.WHITE), x + 120, y - 220, scale=ov.pop(tv - 36.1))
        if tv >= 39.2: thermal_pill(img, tv, 39.2)
    return items, cam, env_r(0.5 * warm), post

def dial(img, cx, cy, r, val, u_zone=0.0):
    from PIL import ImageDraw
    d = ImageDraw.Draw(img)
    d.ellipse([cx - r - 10, cy - r - 10, cx + r + 10, cy + r + 10], fill=(30, 30, 34, 255))
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(250, 250, 248, 255))
    a0, a1 = 150, 390; ang = lambda v: a0 + (a1 - a0) * v / 3.0
    d.arc([cx - r + 18, cy - r + 18, cx + r - 18, cy + r - 18], ang(0), ang(1), fill=(230, 70, 60, 255), width=22)
    d.arc([cx - r + 18, cy - r + 18, cx + r - 18, cy + r - 18], ang(1), ang(2), fill=(46, 184, 114, 255), width=22 + int(14 * u_zone))
    d.arc([cx - r + 18, cy - r + 18, cx + r - 18, cy + r - 18], ang(2), ang(3), fill=(230, 70, 60, 255), width=22)
    for v in (0, 1, 2, 3):
        a = math.radians(ang(v)); tx, ty = cx + (r - 62) * math.cos(a), cy + (r - 62) * math.sin(a)
        f = ov.font(40); l, t, rr, b = d.textbbox((0, 0), str(v), font=f); d.text((tx - (rr - l) / 2, ty - (b - t) / 2 - t), str(v), font=f, fill=(30, 30, 30))
    a = math.radians(ang(val)); d.line([(cx, cy), (cx + (r - 40) * math.cos(a), cy + (r - 40) * math.sin(a))], fill=(20, 20, 20, 255), width=12)
    d.ellipse([cx - 18, cy - 18, cx + 18, cy + 18], fill=(20, 20, 20, 255))
    txt = f"{val:.1f} bar".replace('.', ',')
    ov.paste(img, ov.text_img(txt, 58, (120, 255, 150) if 1 <= val <= 2 else (255, 120, 90)), cx, cy + r * 0.55)

def S9(tv):
    fill = (PI / 2) * ease(at(tv, 50.1, 50.6))
    items = list(room(False)['static']) + boiler(fill) + thermostat() + radiator()
    cam = cam_lerp(((-0.15, 1.05, -0.2), (-0.72, 0.72, -2.12), 44), ((-0.25, 1.0, -0.5), (-0.72, 0.7, -2.12), 44), at(tv, 40.05, 51.6))
    def post(img, cam):
        ov.paste(img, ov.pill("VÉRIFIE LA PRESSION", 52, ov.GREEN), W / 2, 300, scale=ov.pop(tv - 40.1))
        val = 1.5
        if tv > 43.2: val = lerp(1.5, 0.7, ease(at(tv, 43.2, 43.9)))
        if tv > 50.4: val = lerp(0.7, 1.5, ease(at(tv, 50.4, 51.3)))
        if tv >= 44.0:
            dial(img, 760, 1380, 200, val, at(tv, 46.96, 47.5))
        if tv >= 50.08:
            x, y = proj(cam, (BOIL[0] - 0.05, BOIL[1] - 0.5, BOIL[2] + 0.08)); ov.ring(img, x, y, 70, 70, at(tv, 50.08, 50.5), (60, 140, 255), 12)
    return items, cam, env_r(0.0), post

def sludge_items(tv):
    out = []; rng = np.random.default_rng(9)
    for k in range(18):
        x = rng.uniform(-0.45, 0.45); y = rng.uniform(0.02, 0.12)
        out.append((puffm((0.42, 0.3, 0.18), 0.3), ch(T(RAD_X + x, RAD_Y + y, RAD_Z + 0.075), S(0.03 + 0.012 * (k % 3), 0.02, 0.02))))
    return out

def S10(tv):
    inv = lambda yn: 0.12 if yn < 0.3 else 0.9
    items = base(tv) + radiator(inv) + (sludge_items(tv) if tv > 54.8 else [])
    cam = cam_lerp(((1.25, 0.7, -0.9), (1.2, 0.42, -2.2), 42), ((1.22, 0.62, -1.15), (1.2, 0.4, -2.2), 42), at(tv, 51.6, 56.95))
    def post(img, cam):
        thermal_pill(img, tv, 51.6)
        ov.paste(img, ov.pill("FROID EN BAS = BOUES", 50, ov.RED), W / 2, 300, scale=ov.pop(tv - 52.72))
        if tv >= 56.3: ov.paste(img, ov.pill("→ APPELLE UN PRO", 50, (30, 30, 40)), W / 2, 1500, scale=ov.pop(tv - 56.3))
        if tv >= 55.0:
            x, y = proj(cam, (RAD_X, RAD_Y + 0.05, RAD_Z + 0.08)); ov.ring(img, x, y, 360, 70, at(tv, 55.0, 55.4), ov.RED, 12)
    return items, cam, env_r(0.0), post

def S11(tv):
    p = (1.5, 0, -1.45); c = (1.9, 1.45, 1.3); up = 0.3 + 2.2 * at(tv, 57.2, 57.6)
    items = base(tv) + radiator(lambda yn: 0.95) + roger_at_rad(tv, pos=p, yaw=face(p, c, -0.15), armR=(up, 0.1), armL=(up, 0.1), brow=0.2, mouth=0.6, blush=1.0, shiver=0)
    cam = cam_lerp(((2.0, 1.5, 1.6), (1.3, 0.85, -1.9), 50), ((1.9, 1.42, 1.2), (1.3, 0.88, -1.9), 50), at(tv, 56.95, VEND + TAIL))
    def post(img, cam):
        x, y = proj(cam, (RAD_X, RAD_Y + 0.3, RAD_Z + 0.1)); ov.glow(img, x, y, 420, (255, 150, 70), 0.5)
        ov.tint(img, (255, 160, 70), 0.06)
    return items, cam, env_r(1.0), post

SHOTS = [(3.65, S1), (6.52, S2), (12.1, S3), (16.95, S4), (20.52, S5), (22.2, S6), (24.2, S6b), (31.88, S7), (40.05, S8), (51.6, S9), (56.95, S10), (99, S11)]

def sfx(P):
    P(aud.pop(), 0.6, 0.4); P(aud.pop(), 5.52, 0.7)
    for k in range(10): P(aud.plink(), 7.1 + k * 0.22, 0.18)
    P(aud.pop(), 8.5, 0.5); P(aud.pop(), 13.2, 0.5)
    for k in range(5): P(aud.tick(), 15.6 + k * 0.12, 0.6)
    P(aud.thud(0.4, 90), 16.16, 0.6)
    P(aud.pop(), 17.28, 0.6); P(aud.pop(), 20.56, 0.5); P(aud.beep(0.12, 1200), 21.4, 0.9); P(aud.beep(0.12, 900), 21.55, 0.9)
    P(aud.pop(), 24.24, 0.5); P(aud.pop(), 28.16, 0.6); P(aud.pop(), 29.36, 0.6); P(aud.pop(), 30.37, 0.6)
    P(aud.pop(), 31.92, 0.5); P(aud.tick(), 33.1, 0.9); P(aud.tick(), 33.4, 0.9)
    P(aud.hiss(2.3), 36.0, 0.9)
    for k in range(9): P(aud.plink(), 38.35 + k * 0.08, 0.35)
    P(aud.tick(), 39.15, 0.9); P(aud.tick(), 39.45, 0.9); P(aud.ding(), 39.9, 0.5)
    P(aud.pop(), 40.1, 0.5); P(aud.pop(), 44.0, 0.6); P(aud.whoosh(0.5), 43.2, 0.3); P(aud.pop(), 46.96, 0.5); P(aud.tick(), 50.15, 0.8); P(aud.riser(0.9), 50.4, 0.4)
    P(aud.pop(), 52.72, 0.6); P(aud.pop(), 55.0, 0.5); P(aud.pop(), 56.3, 0.6)
    P(aud.ding(), 57.0, 0.7); P(aud.pop(), CTA[2], 0.5); P(aud.pop(), CTA[2] + 0.3, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_rad')
