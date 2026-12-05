"""Épisode : « Ton feu fume ? C'est ton bois. » — rendu 3D complet + habillage + son."""
import os, sys, math, json, subprocess
import numpy as np
from PIL import Image, ImageDraw
from assets import *
import ov
import aud

W, H = 1080, 1920
FPS = int(os.environ.get('FPS', '30'))
OFF = 0.4                      # la voix démarre à 0,4 s
VEND = 44.32
TAIL = 2.8
DUR = OFF + VEND + TAIL
SS = int(os.environ.get('SS', '2'))

from ep_words import WORDS, MERGE, HL

def build_subs():
    toks = []; i = 0; ws = WORDS
    while i < len(ws):
        done = False
        for seq, rep in MERGE:
            if tuple(w[0] for w in ws[i:i + len(seq)]) == seq:
                toks.append([rep, ws[i][1], ws[i + len(seq) - 1][2]]); i += len(seq); done = True; break
        if done: continue
        w, s, e = ws[i]
        if w == '?':
            if toks and e - toks[-1][2] < 0.5: toks[-1][0] += ' ?'; toks[-1][2] = e
            i += 1; continue
        toks.append([w.strip(',.…:').upper(), s, e]); i += 1
    for k, tk in enumerate(toks):
        nxt = toks[k + 1][1] if k + 1 < len(toks) else tk[2] + 0.5
        tk[2] = nxt if nxt - tk[2] < 0.45 else tk[2] + 0.3
        tk[2] = max(tk[2], tk[1] + 0.1)
    return toks
SUBS = build_subs()

def at(tv, a, b): return clamp01((tv - a) / (b - a))
STOVE = T(-1.25, 0, -1.65)

# ---------------------------------------------------------------- particules
_PC = {}
def puffm(col):
    k = tuple(np.round(col, 2))
    if k not in _PC: _PC[k] = puff(1.0, np.asarray(col), emit=0.45)
    return _PC[k]

def smoke(tv, t0, t1, src, rate, life, vel, spread, r0, r1, c0, c1, seed, M=np.eye(4)):
    rng = np.random.default_rng(seed); n = int((t1 - t0) * rate) + 1
    offs = rng.uniform(-1, 1, (n, 3)); ph = rng.uniform(0, 6.3, n); out = []
    src = np.asarray(src, float); vel = np.asarray(vel, float)
    for i in range(n):
        tb = t0 + i / rate; age = tv - tb
        if age < 0 or age > life: continue
        u = age / life
        p = src + vel * age + offs[i] * spread * (0.4 + u) + np.array([0.05 * math.sin(age * 3 + ph[i]), 0, 0.05 * math.cos(age * 2.4 + ph[i])])
        r = (r0 + (r1 - r0) * ease_out(u)) * (1 - clamp01((u - 0.82) / 0.18))
        if r < 0.005: continue
        col = lerp(np.asarray(c0, float), np.asarray(c1, float), round(u * 3) / 3)
        out.append((puffm(col), ch(M, T(*p), S(r))))
    return out

def drops(tv, t0, t1, srcs, every, seed, g=9.0, floor=0.0, M=np.eye(4)):
    out = []; rng = np.random.default_rng(seed); srcs = np.asarray(srcs, float)
    n = int((t1 - t0) / every) + 1; pick = rng.integers(0, len(srcs), n); jit = rng.uniform(-0.03, 0.03, (n, 3))
    for i in range(n):
        tb = t0 + i * every; age = tv - tb
        if age < 0: continue
        p = srcs[pick[i]] + jit[i] * [1, 0, 1]
        y = p[1] - 0.5 * g * age * age
        if y < floor: continue
        out.append((DROP, ch(M, T(p[0], y, p[2]), S(1, 1.3, 1))))
    return out

def rog(**kw):
    items, anc = roger(kw); return items, anc

def hero_log(dry=0.0):
    return log_round(0.5, 0.13, dry, seg=10, seed=11)

# ---------------------------------------------------------------- plans
def env_mix(a, b, u):
    u = round(clamp01(u) * 8) / 8
    e = dict(a)
    for k in ('sun_col', 'sky_amb', 'gnd_amb'): e[k] = lerp(np.asarray(a[k], float), np.asarray(b[k], float), u)
    e['sky'] = (lerp(np.asarray(a['sky'][0]), np.asarray(b['sky'][0]), u), lerp(np.asarray(a['sky'][1]), np.asarray(b['sky'][1]), u))
    e['sky_key'] = 'mix%.3f' % u; e['shadow'] = lerp(a['shadow'], b['shadow'], u)
    fa, fb = a['fog'], b['fog']; e['fog'] = (lerp(np.asarray(fa[0]), np.asarray(fb[0]), u), fa[1], fa[2], fa[3])
    return e

def room_bad(tv, roger_kw, fire=0.35, smoke_on=True):
    items = list(room()['static'])
    items += [(m, ch(STOVE, M)) for m, M in stove('dirty', fire, tv)]
    if smoke_on:
        items += smoke(tv, -3, 9, (0.05, 0.8, 0.3), 5, 3.2, (0.18, 0.3, 0.22), 0.07, 0.07, 0.3, (0.55, 0.55, 0.57), (0.8, 0.8, 0.82), 1, M=STOVE)
        items += smoke(tv, -3, 9, (-0.15, 0.78, 0.28), 3, 2.8, (0.1, 0.34, 0.25), 0.06, 0.05, 0.25, (0.5, 0.5, 0.52), (0.78, 0.78, 0.8), 2, M=STOVE)
    ri, _ = rog(**roger_kw); items += ri
    return items

def cold_roger(tv):
    cough = max(math.exp(-((tv - 0.62) / 0.12) ** 2), math.exp(-((tv - 0.98) / 0.12) ** 2)) if tv < 1.5 else 0
    return dict(pos=(0.3, 0, -0.85), yaw=-0.75, armL=(-0.9, 0.85), armR=(-0.9, 0.85), brow=-0.9, shiver=1.0, t=tv,
                lean=0.28 * cough, mouth=0.9 * cough, bob=-0.03 * cough, nod=0.15 * cough)

def S1(tv):
    items = room_bad(tv, cold_roger(tv))
    cam = cam_lerp(((1.0, 1.65, 3.4), (-0.45, 0.85, -1.2), 46), ((0.75, 1.45, 2.6), (-0.45, 0.8, -1.2), 46), at(tv, 0, 4.2))
    def post(img, cam): ov.tint(img, (120, 120, 125), 0.10)
    return items, cam, env_room(0.0), post

def S2(tv):
    rk = cold_roger(tv); rk['yaw'] = -1.05 if tv > 6.2 else -0.75
    items = room_bad(tv, rk)
    items += drops(tv, 4.0, 8, [(-0.35, 0.36, -1.72), (0.05, 0.36, -1.72), (-0.15, 0.34, -1.6)], 0.22, 3, floor=0.02)
    a = ((0.75, 1.45, 2.6), (-0.45, 0.8, -1.2), 46); b = ((-0.75, 1.2, 0.55), (-1.25, 0.6, -1.65), 46); c = ((-0.5, 0.95, -0.4), (-0.15, 0.36, -1.78), 46)
    cam = cam_lerp(a, b, at(tv, 4.2, 5.1)) if tv < 6.15 else cam_lerp(b, c, at(tv, 6.15, 6.75))
    def post(img, cam):
        ov.tint(img, (120, 120, 125), 0.10)
        if 5.64 <= tv < 6.3:
            p, _ = cam.project((-1.25, 1.15, -1.65), W, H)
            ov.paste(img, ov.check_icon(62), p[0, 0], p[0, 1] - 60, scale=ov.pop(tv - 5.64))
        if tv >= 6.35:
            p, _ = cam.project((-0.15, 0.42, -1.75), W, H)
            ov.ring(img, p[0, 0], p[0, 1], 270, 170, at(tv, 6.35, 6.85), ov.RED, 16)
    return items, cam, env_room(0.0), post

def hero_items(tv, pos, yaw, pac_t=None, pac_off=None, must_t=None, dry=0.0):
    M = ch(T(*pos), Ry(yaw))
    items = [(hero_log(dry), M)]
    face = ch(M, T(0.255, 0, 0), Ry(PI / 2))
    if pac_t is not None and tv >= pac_t:
        s = back_out(at(tv, pac_t, pac_t + 0.22))
        if pac_off is not None and tv >= pac_off:
            u = tv - pac_off; items.append((pacifier(), ch(face, T(0.5 * u, 1.2 * u - 2.5 * u * u, 0.4 * u), Rz(8 * u), S(max(0, 1 - u * 1.6)))))
        else:
            items.append((pacifier(), ch(face, S(s))))
    if must_t is not None and tv >= must_t:
        items.append((mini_mustache(), ch(face, T(0, -0.03, 0.005), S(back_out(at(tv, must_t, must_t + 0.25))))))
    return items

def S3(tv):
    items = room_bad(tv, cold_roger(tv))
    items += hero_items(tv, (0.35, 0.13, 0.3), -1.16, pac_t=7.66)
    items += drops(tv, 7.3, 9, [(0.33, 0.02, 0.33), (0.4, 0.02, 0.2)], 0.18, 4, floor=-0.2)
    cam = cam_lerp(((0.92, 0.5, 1.6), (0.43, 0.15, 0.5), 40), ((0.82, 0.44, 1.38), (0.43, 0.14, 0.5), 40), at(tv, 7.45, 8.5))
    def post(img, cam): ov.tint(img, (120, 120, 125), 0.06)
    return items, cam, env_room(0.0), post

TREE = None
def S4(tv):
    global TREE
    if TREE is None:
        trunk = log_round(2.2, 0.17, 0, seg=10, seed=5).xf(ch(T(0, 1.1, 0), Rz(PI / 2)))
        can = [jitter(sphere(0.75, 8, 6, hexc('5DA43F')), 0.08, k).xf(T(0.25 * (k - 1), 2.4 + 0.35 * (k % 2), 0.2 * (k - 1))) for k in range(3)]
        TREE = merge([trunk] + can)
    items = list(yard('green')['static'])
    stump = merge([cylinder(0.18, 0.3, 10, BARK), cylinder(0.17, 0.302, 10, WOOD_FRESH)])
    items.append((stump, np.eye(4)))
    u = at(tv, 8.55, 9.25); ang = (PI / 2 - 0.1) * (u ** 2.2)
    if tv > 9.25: ang = (PI / 2 - 0.1) - 0.06 * math.exp(-(tv - 9.25) * 9) * abs(math.sin((tv - 9.25) * 30))
    items.append((TREE, ch(T(0, 0.3, 0), Rz(ang))))
    if tv > 9.3:
        items += drops(tv, 9.3, 12, [(-0.02, 0.38, 0.12), (-0.02, 0.25, -0.1), (-0.02, 0.45, 0.0), (-0.02, 0.22, 0.08)], 0.09, 6, floor=0.0)
    cam = cam_lerp(((1.0, 1.7, 5.0), (-0.6, 1.1, 0), 48), ((0.9, 1.0, 3.2), (-0.5, 0.45, 0), 46), at(tv, 8.5, 11.7))
    def post(img, cam):
        lv = 0.5 * ease(at(tv, 9.9, 10.9))
        if tv > 9.75:
            a = at(tv, 9.75, 9.95)
            ov.gauge(img, 880, 620, 120, 560, lv, "EAU", "50 %" if tv > 10.4 else "")
    return items, cam, ENV_YARD, post

def S5(tv):
    items = list(room()['static'])
    fire = 0.35
    items += [(m, ch(STOVE, M)) for m, M in stove('open', fire, tv)]
    items += smoke(tv, 11.6, 15.4, (0.0, 0.42, 0.0), 9, 1.6, (0.0, 0.45, 0.32), 0.05, 0.03, 0.12, (0.97, 0.98, 1.0), (0.9, 0.93, 0.97), 7, M=STOVE)
    items += smoke(tv, 15.4, 19.5, (0.0, 0.55, 0.12), 7, 2.4, (0.0, 0.38, 0.35), 0.07, 0.06, 0.3, (0.32, 0.32, 0.34), (0.62, 0.62, 0.64), 8, M=STOVE)
    ri, _ = rog(**dict(cold_roger(tv), pos=(0.5, 0, -0.2))); items += ri
    A = ((-1.2, 0.62, -0.45), (-1.25, 0.48, -1.65), 44); B = ((-1.18, 0.6, -0.72), (-1.25, 0.46, -1.65), 44)
    C = ((-0.95, 1.45, -0.8), (-1.25, 1.95, -1.7), 46); D = ((-0.35, 1.2, 0.45), (-1.25, 0.65, -1.65), 48)
    if tv < 15.4: cam = cam_lerp(A, B, at(tv, 11.7, 15.4))
    elif tv < 16.35: cam = cam_lerp(B, ((-1.1, 0.75, -0.3), (-1.25, 0.6, -1.65), 46), at(tv, 15.4, 16.35))
    elif tv < 17.55: cam = cam_lerp(((-1.1, 0.75, -0.3), (-1.25, 0.6, -1.65), 46), C, at(tv, 16.35, 16.8))
    else: cam = cam_lerp(C, D, at(tv, 17.55, 18.0))
    def post(img, cam):
        if 12.37 <= tv < 15.4:
            ov.paste(img, ov.pill("L'ÉNERGIE FAIT BOUILLIR L'EAU", 44, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - 12.37))
        if 16.48 <= tv < 17.6: ov.tar_inset(img, at(tv, 16.48, 17.5), 780, 720)
        if tv >= 15.6: ov.tint(img, (90, 90, 95), 0.12 * at(tv, 15.6, 16.6))
        if tv >= 17.68: ov.bars_card(img, at(tv, 17.68, 18.7), 540, 1330)
    return items, cam, env_room(0.15), post

def S6(tv):
    items = list(yard('green')['static'])
    items += hero_items(tv, (0.0, 0.13, 0.35), -1.28, pac_t=-1, pac_off=20.96, must_t=21.02)
    laugh = at(tv, 21.05, 21.25)
    rk = dict(pos=(0.8, 0, -0.75), yaw=-0.55, armL=(0.35 + 2.0 * laugh, 0.15), armR=(0.35 + 2.0 * laugh, 0.15), brow=-0.3,
              mouth=0.6 * laugh, bob=0.04 * laugh * abs(math.sin(tv * 14)), t=tv, blush=laugh)
    ri, _ = rog(**rk); items += ri
    cam = cam_lerp(((0.95, 1.4, 3.6), (0.4, 0.82, 0.0), 42), ((0.85, 1.3, 3.25), (0.4, 0.8, 0.0), 42), at(tv, 19.1, 21.8))
    def post(img, cam):
        ov.paste(img, ov.pill("LA SOLUTION", 56, ov.GREEN), W / 2, 300, scale=ov.pop(tv - 19.64))
    return items, cam, ENV_YARD, post

def quarters(tv, t_split, base_y, center=(0, 0, 0), dry=0.0, r=0.13, L=0.42):
    out = []; u = ease_out(at(tv, t_split, t_split + 0.55))
    for k in range(4):
        a = k * PI / 2 + PI / 4
        rad = 0.015 + 0.42 * u
        y = base_y + L / 2 + 0.22 * math.sin(PI * u) - (base_y + L / 2 - r * 0.6) * u
        tilt = (PI / 2) * u
        M = ch(T(center[0] + rad * math.cos(a), y, center[2] + rad * math.sin(a)), Ry(-a), Rz(-tilt), Rz(PI / 2), Ry(PI / 4 + PI))
        out.append((log_quarter(L, r, dry, seed=30 + k), M))
    return out

STUMP = None
def stump():
    global STUMP
    if STUMP is None: STUMP = merge([cylinder(0.28, 0.42, 12, BARK), cylinder(0.265, 0.422, 12, hexc('D8B57E'))])
    return STUMP

def S7(tv):
    items = list(yard('green')['static']); items.append((stump(), np.eye(4)))
    ts = 22.33
    if tv < ts:
        items.append((log_round(0.42, 0.13, 0, seg=10, seed=40), ch(T(0, 0.42 + 0.21, 0), Rz(PI / 2))))
    else:
        items += quarters(tv, ts, 0.42)
    if tv < 22.05: fw = lerp(0.4, 2.95, ease(at(tv, 21.8, 22.05)))
    elif tv < ts: fw = lerp(2.95, 1.25, at(tv, 22.15, ts) ** 2)
    else: fw = 1.25 + 0.06 * math.exp(-(tv - ts) * 8)
    rk = dict(pos=(0.0, 0, -0.8), yaw=0.0, armR=(0.1, fw), armL=(0.1, fw * 0.96), brow=0.7, t=tv, lean=0.18 * (fw < 1.5))
    ri, anc = rog(**rk); items += ri
    items.append((axe(), ch(anc['handR'], T(0.07, 0.02, 0), Rx(PI), Ry(PI / 2), T(0, 0.05, 0))))
    if tv > 23.1:
        items += smoke(tv, 23.1, 24.6, (0, 0.25, 0), 10, 1.0, (0, 0.6, 0), 0.25, 0.02, 0.07, (0.86, 0.94, 1.0), (0.95, 0.98, 1.0), 9)
    cam = cam_lerp(((1.45, 1.5, 2.9), (0.0, 0.8, -0.25), 44), ((1.25, 1.4, 2.5), (0.0, 0.75, -0.25), 44), at(tv, 21.8, 24.5))
    def post(img, cam):
        ov.paste(img, ov.pill("1 · FENDS TES BÛCHES", 52, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - 21.84))
        if 22.33 <= tv < 22.42: ov.tint(img, (255, 255, 255), 0.5 * (1 - at(tv, 22.33, 22.42)))
    return items, cam, ENV_YARD, post

STACK = [(i, row) for row in range(3) for i in range(6)]
def stack_items(tv, t0=None, dt=0.065, dry=0.0):
    out = []
    for k, (i, row) in enumerate(STACK):
        M = ch(T(-0.45 + i * 0.18, 0.115 + 0.09 + row * 0.13, 0), Ry(PI / 2), Rx((k % 4) * PI / 2))
        if t0 is not None:
            tl = t0 + k * dt; u = at(tv, tl - 0.28, tl)
            if tv < tl - 0.28: continue
            dy = 1.4 * (1 - u * u) if tv < tl else 0.05 * math.exp(-(tv - tl) * 14) * abs(math.sin((tv - tl) * 30))
            M = ch(T(0, dy, 0), M)
        out.append((log_quarter(0.5, 0.13, dry, seed=k), M))
    return out

PUDDLE = None
def S8(tv):
    global PUDDLE
    items = list(yard('green')['static'])
    s = back_out(at(tv, 24.55, 24.85))
    if tv >= 24.55: items.append((palette(), ch(S(max(s, 0.01)))))
    items += stack_items(tv, 25.12)
    if tv >= 26.38:
        if PUDDLE is None:
            PUDDLE = cylinder(0.5, 0.008, 14, hexc('6FA6D8'), layer=0, cast=False, emit=0.2); PUDDLE.bias = 50.0
        ps = ease_out(at(tv, 26.38, 26.7))
        items.append((PUDDLE, ch(T(1.05, 0, 1.0), S(ps, 1, ps * 0.8))))
        for j in range(3):
            items.append((log_quarter(0.5, 0.13, 0, seed=60 + j), ch(T(0.9 + 0.16 * j, 0.07 + 0.1 * (j == 1), 1.0), Ry(PI / 2 + 0.2), Rx(j * PI / 2))))
        items += drops(tv, 26.4, 28, [(0.9, 0.2, 1.0), (1.06, 0.25, 1.0), (1.22, 0.2, 1.0)], 0.12, 12, g=-0.8, floor=-1)
    cam = cam_lerp(((1.8, 2.0, 3.5), (0.45, 0.3, 0.4), 44), ((1.6, 1.85, 3.15), (0.5, 0.28, 0.45), 44), at(tv, 24.5, 27.9))
    def post(img, cam):
        ov.paste(img, ov.pill("2 · SUR UNE PALETTE", 52, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - 24.52))
        if tv >= 25.95:
            p, _ = cam.project((0.0, 0.75, 0.0), W, H); ov.paste(img, ov.check_icon(58), p[0, 0], p[0, 1], scale=ov.pop(tv - 25.95))
        if tv >= 26.45:
            p, _ = cam.project((1.05, 0.62, 1.0), W, H); ov.paste(img, ov.cross_icon(58), p[0, 0], p[0, 1], scale=ov.pop(tv - 26.45))
    return items, cam, ENV_YARD, post

def shelter_items(tv, t_posts=None, t_roof=None):
    out = []
    if t_posts is None or tv >= t_posts:
        g = 1.0 if t_posts is None else max(0.01, back_out(at(tv, t_posts, t_posts + 0.3)))
        out.append((shelter_posts(), S(1, g, 1)))
    if t_roof is None or tv >= t_roof:
        if t_roof is None: dy = 0
        else:
            u = at(tv, t_roof, t_roof + 0.45); dy = 2.2 * (1 - bounce(u))
        out.append((shelter_roof(), ch(T(0, 1.32 + dy, 0), Rx(0.17))))
    return out

def S9(tv):
    rainu = at(tv, 28.55, 29.0)
    env = env_mix(ENV_YARD, ENV_RAIN, rainu)
    items = list(yard('green')['static']); items.append((palette(), np.eye(4)))
    items += stack_items(tv); items += shelter_items(tv, 28.0, 28.4)
    cam = cam_lerp(((2.7, 1.7, 3.9), (0.0, 0.65, 0.0), 44), ((2.25, 1.45, 3.25), (0.0, 0.6, 0.0), 44), at(tv, 27.9, 31.45))
    def post(img, cam):
        ov.rain(img, tv, rainu)
        for j, (yy, zz, t0) in enumerate(((0.32, 0.25, 29.55), (0.5, -0.1, 29.85), (0.68, 0.15, 30.2))):
            u = at(tv, t0, t0 + 1.1)
            if 0 < u:
                xs = np.linspace(-1.9, 1.9, 24)
                pts3 = np.stack([xs, yy + 0.06 * np.sin(xs * 2.5 + j), np.full_like(xs, zz)], 1)
                p, _ = cam.project(pts3, W, H)
                ov.arrow(img, p, u, (255, 255, 255), 14, int(235 * (1 - at(tv, t0 + 1.2, t0 + 1.6))))
        ov.paste(img, ov.pill("3 · TOIT + CÔTÉS OUVERTS", 50, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - 27.92))
    return items, cam, env, post

def S10(tv):
    u = at(tv, 31.45, 33.47)
    season = 'green' if u < 0.18 else ('autumn' if u < 0.3 else ('snow' if u < 0.58 else 'green'))
    items = list(yard(season)['static']); items.append((palette(), np.eye(4)))
    items += stack_items(tv, dry=ease(at(u, 0.1, 0.95))); items += shelter_items(tv)
    a = 0.35 + 0.8 * ease(u); R = 4.3
    cam = Cam((R * math.sin(a), 2.1, R * math.cos(a)), (0, 0.6, 0), 44)
    env = ENV_YARD if season != 'snow' else dict(ENV_YARD, sky=(hexc('B7C7D6'), hexc('EEF2F6')), sky_key='snow')
    def post(img, cam):
        night = 0.38 * max(0, math.sin(2 * PI * 3.5 * u)) ** 2
        ov.tint(img, (20, 30, 70), night)
        if season == 'snow': ov.snow(img, tv, 1.0)
        n = int(round(18 * ease(at(u, 0.05, 0.92))))
        ov.paste(img, ov.text_img(f"{n}", 190, ov.YEL), W / 2, 330)
        ov.paste(img, ov.text_img("MOIS", 70, ov.WHITE), W / 2, 470)
    return items, cam, env, post

def _face():
    m = log_quarter(0.42, 0.15, 0.9, seed=70).xf(ch(T(0.0, 0.42 + 0.21, -0.02), Ry(PI), Rz(PI / 2)))
    tri = m.V[m.F]; n = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]); n /= np.linalg.norm(n, axis=1, keepdims=True)
    sel = n[:, 2] > 0.9
    return tri[sel].reshape(-1, 3).mean(0) if sel.any() else np.array([0, 0.63, 0.05])
FACE = _face()

def S11(tv):
    items = list(yard('green')['static'])
    if tv < 36.6:
        items.append((stump(), T(-0.7, 0, -0.5)))
        rk = dict(pos=(0, 0, 0), yaw=0.15, armL=(0.12, 1.15 if tv > 34.3 else 0.15 + 1.0 * at(tv, 33.6, 34.3)), armR=(0.2, 0.0), brow=-0.25, t=tv,
                  mouth=0.0, nod=-0.08)
        ri, anc = rog(**rk); items += ri
        if tv >= 34.42:
            hp = anc['handL'][:3, 3]
            items.append((meter(), ch(T(hp[0], hp[1] + 0.06, hp[2] + 0.05), Ry(0.15), S(1.4 * back_out(at(tv, 34.42, 34.7))))))
        cam = cam_lerp(((-0.05, 1.3, 3.2), (-0.15, 1.0, 0), 40), ((-0.08, 1.25, 2.8), (-0.15, 0.98, 0), 40), at(tv, 33.47, 36.6))
        def post(img, cam):
            ov.paste(img, ov.pill("VÉRIFIE", 56, ov.GREEN), W / 2, 300, scale=ov.pop(tv - 33.6))
            pass
        return items, cam, ENV_YARD, post
    items.append((stump(), np.eye(4)))
    LQM = ch(T(0.0, 0.42 + 0.21, -0.02), Ry(PI), Rz(PI / 2))
    items.append((log_quarter(0.42, 0.15, 0.9, seed=70), LQM))
    u = ease_out(at(tv, 36.75, 37.3))
    mp = lerp(np.array([0.7, 1.0, 0.7]), np.array([FACE[0], 0.66, FACE[2] + 0.13]), u)
    items.append((meter(), ch(T(*mp), Rx(-PI / 2), S(1.3))))
    cam = cam_lerp(((0.85, 1.3, 2.3), (0.0, 0.62, 0), 38), ((0.7, 1.2, 1.95), (0.0, 0.62, 0), 38), at(tv, 36.6, 40.3))
    def post(img, cam):
        if tv >= 37.3:
            p, _ = cam.project((FACE[0], 0.66, FACE[2] + 0.13), W, H)
            if tv < 38.45:
                k = int(tv * 14); v = [48, 41, 37, 33, 29, 26, 24, 22, 21, 19, 18, 17][min(11, int(at(tv, 37.3, 38.45) * 11.99))]
                ov.readout(img, p[0, 0] + 260, p[0, 1] - 260, f"{v} %", (255, 120, 80) if v > 20 else (120, 255, 150))
            else:
                ov.readout(img, p[0, 0] + 260, p[0, 1] - 260, "17 %", (120, 255, 150))
        if tv >= 38.9: ov.paste(img, ov.pill("SOUS 20 % = PRÊT", 58, ov.GREEN), W / 2, 300, scale=ov.pop(tv - 38.9))
        if tv >= 39.88: ov.paste(img, ov.check_icon(90), W / 2 - 250, 1350, scale=ov.pop(tv - 39.88, 0.2))
    return items, cam, ENV_YARD, post

def S12(tv):
    items = list(room()['static'])
    items += [(m, ch(STOVE, M)) for m, M in stove('clean', 1.0, tv)]
    st = at(tv, 40.5, 41.0) * (1 - at(tv, 42.0, 42.6))
    rk = dict(pos=(0.35, 0, -0.35), yaw=-0.45, armL=(0.3 + 2.3 * st, 0.1), armR=(0.3 + 2.3 * st, 0.1), brow=-0.25, t=tv, mouth=0.45, blush=1.0,
              sway=0.05 * math.sin(tv * 3), bob=0.02 * st)
    ri, _ = rog(**rk); items += ri
    cam = cam_lerp(((1.9, 1.55, 3.3), (-0.45, 0.85, -1.0), 46), ((1.45, 1.35, 2.55), (-0.45, 0.8, -1.0), 46), at(tv, 40.3, VEND + TAIL))
    def post(img, cam):
        p, _ = cam.project((-1.25, 0.5, -1.38), W, H)
        ov.glow(img, p[0, 0], p[0, 1], 420, (255, 170, 70), 0.55 + 0.08 * math.sin(tv * 9))
        ov.tint(img, (255, 160, 70), 0.07)
        if tv >= 42.45:
            ov.paste(img, ov.text_img("ET TON BOIS,", 104, ov.WHITE), W / 2, 250, scale=ov.pop(tv - 42.45))
            ov.paste(img, ov.text_img("IL A QUEL ÂGE ?", 104, ov.YEL), W / 2, 380, scale=ov.pop(tv - 42.8))
        if tv >= VEND + 0.2:
            ov.paste(img, ov.pill("DIS-LE EN COMMENTAIRE", 50, ov.ORANGE), W / 2, 1380, scale=ov.pop(tv - VEND - 0.2))
    return items, cam, env_room(1.0), post

SHOTS = [(4.2, S1), (7.45, S2), (8.5, S3), (11.7, S4), (19.1, S5), (21.8, S6), (24.5, S7), (27.9, S8), (31.45, S9), (33.47, S10), (40.3, S11), (99, S12)]
CUTS = [s for s, _ in SHOTS[:-1]]

def frame(i):
    t = i / FPS; tv = max(0.0, t - OFF)
    fn = next(f for end, f in SHOTS if tv < end)
    items, cam, env, post = fn(tv)
    RW = int(os.environ.get('RW', str(W)))
    img = render(items, cam, env, RW, RW * 16 // 9, SS)
    if RW != W: img = img.resize((W, H), Image.BICUBIC)
    img = img.convert('RGBA')
    post(img, cam)
    # accroche
    if tv < 4.15:
        out = at(tv, 3.95, 4.15)
        ov.paste(img, ov.text_img("TON FEU FUME ?", 108, ov.WHITE), W / 2, 250, scale=ov.pop(t - 0.05) * (1 - out))
        ov.paste(img, ov.text_img("C'EST TON BOIS !", 108, ov.YEL), W / 2, 385, scale=ov.pop(t - 0.45) * (1 - out))
    # sous-titres mot à mot
    for w, s, e in SUBS:
        if s <= tv < e:
            col = ov.YEL if w in HL else ov.WHITE
            ov.paste(img, ov.text_img(w, 118 if len(w) < 11 else 96, col), W / 2, 1080, scale=ov.pop(tv - s, 0.1))
            break
    ov.vignette(img, 0.3)
    return img.convert('RGB')

def render_range(args):
    a, b, path = args
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                          '-c:v', 'libx264', '-preset', os.environ.get('PRESET', 'medium'), '-crf', '19', '-pix_fmt', 'yuv420p', path], stdin=subprocess.PIPE)
    for i in range(a, b): p.stdin.write(frame(i).tobytes())
    p.stdin.close(); p.wait(); return path

# ---------------------------------------------------------------- son
def build_audio(voice_path, out_wav):
    SR = aud.SR; N = int((DUR + 0.5) * SR)
    vo = np.zeros(N); fx = np.zeros(N); bed = np.zeros(N)
    if voice_path and os.path.exists(voice_path):
        raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', voice_path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'])
        v = np.frombuffer(raw, np.float32).astype(float); aud.place(vo, v, OFF)
    P = lambda clip, tv, g=1.0: aud.place(fx, clip, tv + OFF, g)
    for c in CUTS: P(aud.whoosh(), c - 0.28, 0.35)
    P(aud.cough(), 0.55, 0.5); P(aud.cough(), 0.92, 0.4)
    for a_, b_, g in ((0, 7.45, 0.18), (7.45, 8.5, 0.12), (11.7, 19.1, 0.2), (40.3, VEND + TAIL, 0.45)):
        P(aud.crackle(b_ - a_, 22 if g > 0.3 else 12, 1.0), a_, g)
    for k in range(12): P(aud.plink(), 4.3 + k * 0.33 + 0.05 * (k % 3), 0.25)
    P(aud.pop(), 7.66, 0.8)
    P(aud.creak(), 8.5, 0.5); P(aud.thud(0.9, 55), 9.25, 1.0)
    for k in range(14): P(aud.plink(), 9.4 + k * 0.17, 0.2)
    P(aud.hiss(3.6), 11.8, 0.5)
    P(aud.pop(), 16.48, 0.5); P(aud.pop(), 17.7, 0.6)
    P(aud.pop(), 19.64, 0.6); P(aud.whoosh(0.4), 20.96, 0.4); P(aud.pop(), 21.02, 0.9)
    P(aud.pop(), 21.84, 0.5); P(aud.whoosh(0.35), 22.05, 0.5); P(aud.chop(), 22.33, 1.0)
    P(aud.pop(), 24.52, 0.5); P(aud.pop(), 24.6, 0.7)
    for k in range(len(STACK)): P(aud.clunk(), 25.12 + k * 0.065, 0.35)
    P(aud.pop(), 25.95, 0.6); P(aud.pop(0.2), 26.45, 0.7)
    P(aud.pop(), 27.92, 0.5); P(aud.clang(), 28.62, 0.6)
    P(aud.rainnoise(3.2), 28.55, 0.45); P(aud.wind(2.2), 29.4, 0.6)
    P(aud.riser(2.0), 31.45, 0.5)
    for k in range(18): P(aud.tick(), 31.5 + k * 0.105, 0.5)
    P(aud.pop(), 33.6, 0.5); P(aud.pop(), 34.42, 0.8); P(aud.pop(), 35.44, 0.6)
    P(aud.whoosh(0.35), 36.85, 0.4); P(aud.thud(0.3, 140), 37.3, 0.5)
    for k in range(10): P(aud.beep(0.06, 1800 + 120 * k), 37.35 + k * 0.11, 0.6)
    P(aud.pop(), 38.9, 0.6); P(aud.ding(), 39.88, 0.9)
    P(aud.pop(), 42.45, 0.5); P(aud.pop(), 42.8, 0.5); P(aud.pop(), VEND + 0.2, 0.6)
    mu = aud.music(N / SR)
    envv = np.sqrt(np.convolve(vo ** 2, np.ones(2400) / 2400, 'same')); duck = 1 - 0.55 * np.clip(envv / 0.03, 0, 1)
    tail = np.clip((np.arange(N) / SR - (OFF + VEND)) / 0.5, 0, 1)
    mix = vo * 1.0 + fx * 0.32 + mu * duck * (0.085 + 0.06 * tail)
    fade = np.clip((DUR - np.arange(N) / SR) / 0.8, 0, 1); mix *= fade
    mix = mix / max(1e-9, np.abs(mix).max()) * 0.9
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f64le', '-ar', str(SR), '-ac', '1', '-i', '-', out_wav], input=mix.tobytes(), check=True)

if __name__ == '__main__':
    from multiprocessing import Pool
    mode = sys.argv[1]
    if mode == 'stills':
        for tv in [float(x) for x in sys.argv[2].split(',')]:
            i = int(round((tv + OFF) * FPS)); frame(i).save(f'still_{tv:05.2f}.png')
    elif mode == 'video':
        voice = sys.argv[2] if len(sys.argv) > 2 else ''
        out = sys.argv[3] if len(sys.argv) > 3 else 'out.mp4'
        n = int(DUR * FPS); k = int(os.environ.get('POOL', '2')); parts = int(os.environ.get('PARTS', str(k * 4)))
        edges = np.linspace(0, n, parts + 1).astype(int)
        jobs = [(edges[j], edges[j + 1], os.path.abspath(f'tmp_part{j:02d}.mp4')) for j in range(parts)]
        with Pool(k) as p: paths = p.map(render_range, jobs, chunksize=1)
        open('parts.txt', 'w').write(''.join(f"file '{q}'\n" for q in paths))
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', 'parts.txt', '-c', 'copy', 'tmp_video.mp4'], check=True)
        build_audio(voice, 'tmp_mix.wav')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', 'tmp_video.mp4', '-i', 'tmp_mix.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'copy',
                        '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', '48000', '-ac', '2', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], check=True)
        print(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration,size', '-of', 'csv=p=0', out]).decode())
