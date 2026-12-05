"""Décors : façade enneigée avec robinet extérieur, tuyau en coupe, cave avec vanne d'arrêt."""
from assets import *

TAP = np.array((0.0, 0.62, 0.0))
SPOUT = TAP + np.array((0.0, -0.13, 0.15))
_C = {}

def _hemi(r, col, seg=12):
    m = sphere(1, seg, 8, col); m.V = m.V.copy(); m.V[:, 1] = np.maximum(m.V[:, 1], 0.0); return m.xf(S(*r))

def beanie():
    if 'beanie' in _C: return _C['beanie']
    m = merge([_hemi((0.315, 0.27, 0.3), hexc('D9443A')).xf(T(0, 0.06, 0)), cylinder(0.32, 0.08, 14, hexc('F4F4F4')).xf(T(0, 0.03, 0)),
               sphere(0.075, 8, 6, hexc('F4F4F4')).xf(T(0, 0.34, 0))])
    _C['beanie'] = m; return m

def facade(snow=1.0):
    k = 'fac%.1f' % snow
    if k in _C: return _C[k]
    gcol = lerp(hexc('86B95A'), hexc('EEF3F7'), snow)
    gr = quad_grid(-8, 8, 0.0, 9, 16, 9, gcol, layer=0, cast=False, amt=0.05, seed=21)
    path = box(1.0, 0.012, 9, lerp(hexc('C9B48C'), hexc('DCE3EA'), snow), layer=0, cast=False).xf(T(-1.6, 0, 4.5)); path.bias = 40
    wall = hexc('EFE2C8')
    w = merge([box(16, 3.4, 0.3, wall, cull=False).xf(T(0, 0, -0.15)), box(16, 0.35, 0.32, hexc('B9A58A')).xf(T(0, 0, -0.14))]); w.layer = 1; w.cast = False
    win = merge([box(1.3, 1.25, 0.04, hexc('FFFFFF')).xf(T(-1.6, 1.25, 0.02)), box(1.12, 1.07, 0.02, hexc('2E4A6B'), emit=0.4).xf(T(-1.6, 1.34, 0.04)),
                 box(0.04, 1.07, 0.03, hexc('FFFFFF')).xf(T(-1.6, 1.34, 0.05)), box(1.4, 0.05, 0.16, hexc('FFFFFF')).xf(T(-1.6, 1.22, 0.08))])
    win.cast = False
    down = merge([cylinder(0.05, 3.3, 8, hexc('9AA3AD')).xf(T(1.7, 0, 0.12))]); down.cast = False
    bush = merge([jitter(sphere(r, 9, 6, hexc('4E8F4A') * (0.6 + 0.4 * (1 - snow)) + hexc('FFFFFF') * 0.35 * snow), 0.07, k).xf(T(x, r * 0.7, z)) for k, (x, z, r) in enumerate([(2.6, 0.5, 0.45), (3.1, 0.7, 0.35), (-3.3, 0.6, 0.5)])])
    st = [(gr, np.eye(4)), (path, np.eye(4)), (w, np.eye(4)), (win, np.eye(4)), (down, np.eye(4)), (bush, np.eye(4))]
    if snow > 0.5:
        sn = merge([box(1.4, 0.04, 0.17, hexc('F7FAFC')).xf(T(-1.6, 1.27, 0.08))]); st.append((sn, np.eye(4)))
    _C[k] = st; return st

def tap_body(frost=0.0):
    k = 'tap%.1f' % frost
    if k in _C: return _C[k]
    brass = lerp(hexc('C9A23E'), hexc('DDE8F0'), frost * 0.6); cu = lerp(hexc('C98A4B'), hexc('DDE8F0'), frost * 0.5)
    parts = [cylinder(0.03, 0.12, 9, cu).xf(ch(T(*TAP), Rx(PI / 2))),
             cylinder(0.05, 0.05, 10, hexc('E0E0E0')).xf(ch(T(*TAP), Rx(PI / 2))),
             box(0.08, 0.1, 0.08, brass, base=False).xf(T(TAP[0], TAP[1], 0.15)),
             cylinder(0.028, 0.11, 9, brass).xf(T(SPOUT[0], SPOUT[1], SPOUT[2])),
             cylinder(0.034, 0.03, 9, brass * 0.9).xf(T(SPOUT[0], SPOUT[1] - 0.005, SPOUT[2])),
             cylinder(0.012, 0.06, 6, hexc('B0B0B0')).xf(T(TAP[0], TAP[1] + 0.05, 0.15))]
    if frost > 0.5:
        parts += [cylinder(0.012 + 0.004 * (i % 2), 0.09 + 0.04 * (i % 3), 6, hexc('CFE8F7'), r2=0.0, emit=0.3).xf(ch(T(SPOUT[0] + 0.02 * (i - 1), SPOUT[1] + 0.005, SPOUT[2] + 0.01 * (i % 2)), Rx(PI))) for i in range(3)]
        parts += [_hemi((0.07, 0.035, 0.07), hexc('F7FAFC')).xf(T(TAP[0], TAP[1] + 0.05, 0.15))]
    m = merge(parts); _C[k] = m; return m

def tap_handle():
    if 'handle' in _C: return _C['handle']
    m = merge([cylinder(0.055, 0.02, 12, hexc('D9443A')), box(0.12, 0.02, 0.02, hexc('B8352D')).xf(T(0, 0.02, 0)), box(0.02, 0.02, 0.12, hexc('B8352D')).xf(T(0, 0.02, 0))])
    _C['handle'] = m; return m

def tap_items(turn=0.0, frost=0.0):
    return [(tap_body(frost), np.eye(4)), (tap_handle(), ch(T(TAP[0], TAP[1] + 0.11, 0.15), Ry(turn)))]

def hose(attach=1.0, slide=0.0):
    """attach 1 = branché ; slide 0..1 = rangé (s'éloigne)."""
    g = hexc('3FA34D'); parts = []
    end = SPOUT + np.array((0, -0.07, 0)) + np.array((0.0, -0.12, 0.08)) * (1 - attach)
    pts = [end, end + np.array((0.0, -0.18, 0.05)), np.array((0.12, 0.08, 0.32)), np.array((0.4, 0.05, 0.55))]
    cen = np.array((0.75, 0.0, 0.6)); R = 0.3
    for k in range(10):
        a0, a1 = k / 10 * 2 * PI, (k + 1) / 10 * 2 * PI
        pts_c = [cen + np.array((R * math.cos(a), 0.05 + 0.025 * (k % 2), R * math.sin(a))) for a in (a0, a1)]
        parts.append(_seg(pts_c[0], pts_c[1], 0.024, g))
    for a, b in zip(pts[:-1], pts[1:]): parts.append(_seg(a, b, 0.024, g))
    parts.append(cylinder(0.034, 0.05, 8, hexc('2C7A36')).xf(T(*(end + np.array((0, -0.01, 0))))))
    m = merge(parts)
    return [(m, ch(T(1.2 * ease(slide), 0, 0.3 * ease(slide)), S(1.0 - 0.999 * at_(slide, 0.85, 1.0))))]

def at_(u, a, b): return clamp01((u - a) / (b - a))

def _seg(a, b, r, col):
    a = np.asarray(a, float); b = np.asarray(b, float); d = b - a; L = np.linalg.norm(d)
    m = cylinder(r, L, 7, col)
    y = d / L; ref = np.array((1.0, 0, 0)) if abs(y[0]) < 0.9 else np.array((0, 0, 1.0))
    x = np.cross(y, ref); x /= np.linalg.norm(x); z = np.cross(x, y)
    M = np.eye(4); M[:3, 0] = x; M[:3, 1] = y; M[:3, 2] = z; M[:3, 3] = a
    return m.xf(M)

def puddle(r):
    m = cylinder(1, 0.006, 16, hexc('8CC4F6'), emit=0.35, cast=False).xf(S(r, 1, r * 0.7)); m.layer = 0; m.bias = 45; return m

def wet_patch(u):
    out = []; rng = np.random.default_rng(5)
    disc = cylinder(1, 0.004, 14, hexc('D2BE97'), emit=0.6, cast=False)
    for k in range(9):
        rr = rng.uniform(0.06, 0.11) * ease_out(clamp01(u * 1.4 - k * 0.05))
        if rr < 0.005: continue
        p = TAP + np.array((rng.uniform(-0.18, 0.18), rng.uniform(-0.35, 0.05), 0.003 + 0.0005 * k))
        out.append((disc, ch(T(*p), Rx(PI / 2), S(rr, 1, rr * 1.3))))
    return out

# ---------------------------------------------------------------- tuyau en coupe
PIPE_Y = 1.0
def _inv(m):
    seg = (len(m.V) - 2) // 2; keep = ~np.isin(m.F, [2 * seg, 2 * seg + 1]).any(1)
    m.F = m.F[keep][:, ::-1].copy(); m.C = m.C[keep]; m.E = m.E[keep]; return m

PH, PR = 0.7, 0.16
PM = ch(T(0, PIPE_Y, 0), Rz(PI / 2), T(0, -PIPE_Y, 0))
def pipe_pt(x, dy=0.0, z=0.0):
    """Coordonnées « le long du tuyau » -> monde (le tuyau est vertical à l'écran)."""
    return (PM @ np.array((x, PIPE_Y + dy, z, 1.0)))[:3]

def pipe_cut(gap=0.0):
    """Tuyau de cuivre vu en coupe (seule la paroi du fond est visible)."""
    cu = hexc('C98A4B')
    L = merge([_inv(cylinder(PR, PH, 20, cu * 0.85)).xf(ch(T(-PH, PIPE_Y, 0), Rz(-PI / 2))),
               cylinder(PR + 0.006, 0.04, 20, cu).xf(ch(T(-PH - 0.04, PIPE_Y, 0), Rz(-PI / 2)))])
    Rr = merge([_inv(cylinder(PR, PH, 20, cu * 0.85)).xf(ch(T(0.0, PIPE_Y, 0), Rz(-PI / 2))),
                cylinder(PR + 0.006, 0.04, 20, cu).xf(ch(T(PH, PIPE_Y, 0), Rz(-PI / 2)))])
    caps = merge([cylinder(PR + 0.035, 0.09, 16, hexc('C9A23E')).xf(ch(T(-PH - 0.12, PIPE_Y, 0), Rz(-PI / 2))),
                  cylinder(PR + 0.035, 0.09, 16, hexc('C9A23E')).xf(ch(T(PH + 0.03, PIPE_Y, 0), Rz(-PI / 2)))])
    return [(L, ch(PM, T(0, PIPE_Y, 0), Ry(gap * 0.07), T(0, -PIPE_Y, 0))), (Rr, ch(PM, T(0.0, PIPE_Y, 0.02 * gap), Ry(-gap * 0.1), T(0, -PIPE_Y, 0))), (caps, PM)]

def water_core(u_ice, grow):
    col = lerp(hexc('3E8EE8'), hexc('DDF1FF'), u_ice)
    r = (PR - 0.004) * (1 + 0.09 * grow)
    m = cylinder(r, 2 * PH, 18, col, emit=0.35 + 0.25 * u_ice).xf(ch(T(-PH, PIPE_Y, 0), Rz(-PI / 2)))
    m.bias = -0.05
    return [(m, PM)]

def ice_crystals(u):
    out = []; rng = np.random.default_rng(8)
    for k in range(int(22 * u)):
        x = rng.uniform(-PH + 0.05, PH - 0.05); a = rng.uniform(0, 2 * PI); rr = rng.uniform(0.0, PR * 0.6)
        out.append((box(0.04, 0.04, 0.04, hexc('FFFFFF'), base=False, emit=0.6), ch(PM, T(x, PIPE_Y + rr * math.sin(a), rr * math.cos(a) * 0.5 + 0.03), Rz(a), Rx(a * 1.3))))
    return out

ENV_STUDIO = dict(sky=(hexc('16233A'), hexc('2E4766')), sky_key='studio', sun=(0.3, 0.8, 0.6), sun_col=(0.75, 0.72, 0.68), sky_amb=(0.5, 0.54, 0.62), gnd_amb=(0.3, 0.3, 0.34), shadow=0.0)
ENV_SNOW = dict(sky=(hexc('A9CBE8'), hexc('E9F1F7')), sky_key='snowext', sun=(0.45, 0.8, 0.55), sun_col=(0.62, 0.62, 0.66), sky_amb=(0.6, 0.64, 0.72),
                gnd_amb=(0.42, 0.42, 0.45), fog=(hexc('E9F1F7'), 6, 24, 0.5), shadow=0.25, shadow_col=(0.25, 0.3, 0.42), shadow_box=(-8, 8, 0.02, 9))
ENV_THAW = dict(ENV_SNOW, sky=(hexc('7EC0F0'), hexc('DFF0FA')), sky_key='thaw', sun_col=(0.8, 0.75, 0.62), shadow=0.32)

# ---------------------------------------------------------------- cave / buanderie
VALVE = np.array((0.25, 1.0, -0.88))
def cellar():
    if 'cellar' in _C: return _C['cellar']
    fl = quad_grid(-3, 3, -1.0, 3.0, 12, 8, hexc('9C9A96'), layer=0, cast=False, amt=0.05, seed=31)
    wl = merge([box(6, 3, 0.1, hexc('D8D2C4'), cull=False).xf(T(0, 0, -1.05)), box(0.1, 3, 4, hexc('CEC8BA'), cull=False).xf(T(-3, 0, 1.0))]); wl.layer = 1; wl.cast = False
    cu = hexc('C98A4B')
    pipe = merge([_seg((-3.0, 1.0, -0.88), (3.0, 1.0, -0.88), 0.022, cu), _seg((-0.6, 1.0, -0.88), (-0.6, 0.86, -0.88), 0.018, cu),
                  _seg((2.2, 1.0, -0.88), (2.2, 2.5, -0.88), 0.022, cu)]
                 + [box(0.05, 0.06, 0.05, hexc('8A8A8A'), base=False).xf(T(x, 1.0, -0.93)) for x in (-2.4, -0.8, 1.2, 2.6)])
    vbody = merge([cylinder(0.04, 0.12, 10, hexc('C9A23E')).xf(ch(T(VALVE[0] - 0.06, VALVE[1], VALVE[2]), Rz(-PI / 2))), box(0.05, 0.05, 0.05, hexc('C9A23E'), base=False).xf(T(VALVE[0], VALVE[1], VALVE[2] + 0.04))])
    WM = -0.6
    wm = merge([box(0.62, 0.86, 0.6, hexc('F7F7F7')).xf(T(WM, 0, -0.68)), cylinder(0.2, 0.02, 16, hexc('3A4A5A'), emit=0.2).xf(ch(T(WM, 0.42, -0.37), Rx(PI / 2))),
                cylinder(0.24, 0.02, 16, hexc('D0D0D0')).xf(ch(T(WM, 0.42, -0.375), Rx(PI / 2))), box(0.5, 0.08, 0.02, hexc('D6D6D6')).xf(T(WM, 0.72, -0.37)),
                cylinder(0.24, 1.5, 14, hexc('F2F2F0')).xf(T(2.65, 0.0, -0.72)), _hemi((0.24, 0.1, 0.24), hexc('F2F2F0')).xf(T(2.65, 1.5, -0.72)),
                box(0.16, 0.12, 0.08, hexc('3A6FD0')).xf(T(-1.6, 0.94, -0.9)), cylinder(0.04, 0.02, 10, hexc('FFFFFF'), emit=0.4).xf(ch(T(-1.6, 1.0, -0.855), Rx(PI / 2)))])
    SX = -2.2
    sh = [box(0.9, 0.03, 0.4, hexc('B98557')).xf(T(SX, y, -0.7)) for y in (0.35, 0.85)] + [box(0.03, 1.0, 0.4, hexc('A67648')).xf(T(SX + s * 0.45, 0, -0.7)) for s in (-1, 1)]
    sh += [box(0.28, 0.22, 0.3, hexc(c)).xf(T(x, y + 0.015, -0.7)) for x, y, c in ((SX - 0.2, 0.35, 'C8A070'), (SX + 0.15, 0.35, 'D9B27C'), (SX - 0.15, 0.85, '5B8DEF'), (SX + 0.2, 0.85, 'C8A070'))]
    st = [(fl, np.eye(4)), (wl, np.eye(4)), (pipe, np.eye(4)), (vbody, np.eye(4)), (wm, np.eye(4)), (merge(sh), np.eye(4))]
    _C['cellar'] = st; return st

def valve_lever(closed):
    m = merge([cylinder(0.012, 0.05, 6, hexc('8A8A8A')).xf(Rx(PI / 2)), box(0.2, 0.035, 0.02, hexc('D9443A'), base=False).xf(T(0.09, 0, 0.055))])
    return [(m, ch(T(VALVE[0], VALVE[1], VALVE[2] + 0.06), Rz(-PI / 2 * closed)))]

def foam_sleeve(u):
    if u <= 0: return []
    L = 2.2 * ease(u)
    m = cylinder(0.045, L, 12, hexc('5A5F66')).xf(ch(T(2.1 - L, 1.0, -0.88), Rz(-PI / 2)))
    return [(m, np.eye(4))]

ENV_CELLAR = dict(bg=(0.1, 0.1, 0.12), sun=(0.3, 0.8, 0.6), sun_col=(0.45, 0.44, 0.42), sky_amb=(0.55, 0.55, 0.58), gnd_amb=(0.32, 0.3, 0.28),
                  points=[((0.0, 2.4, 0.4), (1.0, 0.82, 0.55), 0.9, 2.2)], shadow=0.3, shadow_col=(0.12, 0.1, 0.1), shadow_box=(-2.95, 3, -0.95, 3))
