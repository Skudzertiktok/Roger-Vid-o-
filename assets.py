"""Décors, accessoires et personnage (Roger) en low-poly."""
import math
import numpy as np
from eng import *

PI = math.pi
SKIN, SWEAT, JEAN = hexc('F2B98E'), hexc('E9AE1F'), hexc('3E6FD1')
SHOE, SOLE, MUST = hexc('F4F4F4'), hexc('9A9A9A'), hexc('5A3418')
BARK, BARK2, WOOD_FRESH, WOOD_DRY = hexc('6B4226'), hexc('5A361E'), hexc('F0D9A6'), hexc('A88A62')

# ---------------------------------------------------------------- Roger
_R = {}
def _roger_parts():
    if _R: return _R
    _R['shoe'] = merge([box(0.17, 0.035, 0.27, SOLE).xf(T(0, 0, 0.03)), box(0.16, 0.08, 0.25, SHOE).xf(T(0, 0.03, 0.03))])
    _R['leg'] = cylinder(0.095, 0.56, 9, JEAN).xf(T(0, -0.58, 0))
    _R['hips'] = sphere(1, 10, 6, JEAN).xf(S(0.25, 0.14, 0.19))
    _R['torso'] = sphere(1, 12, 8, SWEAT).xf(S(0.31, 0.37, 0.24))
    _R['collar'] = cylinder(0.12, 0.05, 10, SWEAT * 0.9)
    _R['arm'] = cylinder(0.075, 0.46, 8, SWEAT).xf(T(0, -0.46, 0))
    _R['cuff'] = cylinder(0.082, 0.05, 8, SWEAT * 0.88).xf(T(0, -0.48, 0))
    _R['hand'] = sphere(0.085, 8, 6, SKIN).xf(T(0, -0.56, 0))
    _R['shoulder'] = sphere(0.1, 9, 6, SWEAT)
    _R['uarm'] = cylinder(0.075, 0.27, 8, SWEAT).xf(T(0, -0.27, 0))
    _R['elbow'] = sphere(0.08, 8, 6, SWEAT)
    _R['farm'] = cylinder(0.075, 0.22, 8, SWEAT).xf(T(0, -0.22, 0))
    _R['fcuff'] = cylinder(0.082, 0.05, 8, SWEAT * 0.88).xf(T(0, -0.25, 0))
    _R['fhand'] = sphere(0.085, 8, 6, SKIN).xf(T(0, -0.32, 0))
    head = sphere(1, 14, 10, SKIN).xf(S(0.3, 0.29, 0.28))
    ears = [sphere(0.07, 6, 5, SKIN * 0.95).xf(ch(T(s * 0.29, 0, -0.01), S(0.6, 1, 1))) for s in (-1, 1)]
    nose = sphere(0.065, 8, 6, hexc('EBA27B')).xf(T(0, -0.03, 0.29))
    must = [sphere(1, 8, 5, MUST).xf(ch(T(s * 0.085, -0.1, 0.255), Rz(s * 0.35), S(0.115, 0.05, 0.055))) for s in (-1, 1)]
    eyes = [sphere(0.033, 6, 5, hexc('151515'), emit=1.0).xf(T(s * 0.1, 0.06, 0.262)) for s in (-1, 1)]
    _R['head'] = merge([head] + ears + [nose] + must + eyes)
    _R['brow'] = box(0.12, 0.03, 0.03, MUST, base=False)
    _R['mouth'] = sphere(1, 8, 5, hexc('7A2A2A'), emit=0.3).xf(S(0.06, 0.045, 0.03))
    _R['blush'] = sphere(1, 7, 5, hexc('F08A8A'), emit=0.2).xf(S(0.06, 0.035, 0.02))
    lid = merge([sphere(1, 8, 6, SKIN * 0.96).xf(S(0.05, 0.042, 0.026)), box(0.075, 0.012, 0.01, hexc('3A2A20'), base=False).xf(T(0, -0.012, 0.026))])
    lid.bias = 0.02; _R['lid'] = lid
    return _R

def roger(p):
    """p: dict de pose. Retourne (items, ancres)."""
    R = _roger_parts()
    g = lambda k, d: p.get(k, d)
    x, y, z = g('pos', (0, 0, 0)); sc = g('scale', 1.0)
    t = g('t', 0.0); shiver = g('shiver', 0.0)
    jx = shiver * 0.012 * math.sin(t * 61) ; jz = shiver * 0.008 * math.sin(t * 47 + 1)
    root = ch(T(x + jx, y, z + jz), Ry(g('yaw', 0.0)), S(sc))
    body = ch(root, T(0, g('bob', 0.0), 0))
    items = []
    for s, kl in ((-1, 'legL'), (1, 'legR')):
        Ml = ch(body, T(s * 0.12, 0.62, 0), Rx(g(kl, 0.0)))
        items += [(R['leg'], Ml), (R['shoe'], ch(Ml, T(0, -0.62, 0)))]
    items.append((R['hips'], ch(body, T(0, 0.66, 0))))
    up = ch(body, T(0, 0.64, 0), Rx(g('lean', 0.0)), Rz(g('sway', 0.0)), T(0, -0.64, 0))
    items.append((R['torso'], ch(up, T(0, 0.98, 0))))
    items.append((R['collar'], ch(up, T(0, 1.28, 0))))
    anchors = {}
    for s, ka in ((-1, 'armL'), (1, 'armR')):
        rs, fw = g(ka, (0.15, 0.0))
        Ma = ch(up, T(s * 0.31, 1.2, 0), Rz(s * rs), Rx(-fw))
        eb = g('elbow' + ('L' if s < 0 else 'R'), 0.0)
        if abs(eb) < 1e-3:
            items += [(R['arm'], Ma), (R['cuff'], Ma), (R['hand'], Ma), (R['shoulder'], Ma)]
            anchors['hand' + ('L' if s < 0 else 'R')] = ch(Ma, T(0, -0.58, 0))
        else:
            Me = ch(Ma, T(0, -0.27, 0), Rz(s * eb))
            items += [(R['uarm'], Ma), (R['shoulder'], Ma), (R['elbow'], Me), (R['farm'], Me), (R['fcuff'], Me), (R['fhand'], Me)]
            anchors['hand' + ('L' if s < 0 else 'R')] = ch(Me, T(0, -0.34, 0))
    Mh = ch(up, T(0, 1.5, 0), Rz(g('tilt', 0.0)), Rx(g('nod', 0.0)))
    items.append((R['head'], Mh))
    br = g('brow', 0.0)
    for s in (-1, 1):
        items.append((R['brow'], ch(Mh, T(s * 0.1, 0.15 + 0.02 * br, 0.265), Rz(s * br * 0.5))))
    if g('mouth', 0.0) > 0.05:
        m = g('mouth', 0.0)
        items.append((R['mouth'], ch(Mh, T(0, -0.17, 0.25), S(1, m, 1))))
    if g('blush', 0.0) > 0.05:
        for s in (-1, 1): items.append((R['blush'], ch(Mh, T(s * 0.17, -0.06, 0.235), Ry(s * 0.5))))
    if g('sleep', 0.0) > 0.5:
        for s in (-1, 1): items.append((R['lid'], ch(Mh, T(s * 0.1, 0.06, 0.28))))
    anchors['head'] = Mh; anchors['root'] = root
    return items, anchors

# ---------------------------------------------------------------- bois
def log_round(L=0.45, r=0.09, dry=0.0, seg=9, seed=0):
    cap = lerp(WOOD_FRESH, WOOD_DRY, dry); bark = lerp(BARK, hexc('5C4A3A'), dry)
    m = cylinder(r, L, seg, bark, cap=cap).xf(ch(Rz(-PI / 2), T(0, -L / 2, 0)))
    ring = [cylinder(r * 0.5, 0.004, seg, cap * 0.86).xf(ch(Rz(-PI / 2), T(0, s * (L / 2) - (0.004 if s > 0 else 0), 0))) for s in (-1, 1)]
    out = merge([m] + ring); jitter(out, 0.05, seed); return out

def log_quarter(L=0.45, r=0.12, dry=0.0, seed=0):
    cap = lerp(WOOD_FRESH, WOOD_DRY, dry); split = lerp(hexc('E8CB91'), hexc('B2946B'), dry); bark = lerp(BARK, hexc('5C4A3A'), dry)
    pts = [(0.0, 0.0)] + [(r * math.cos(a), r * math.sin(a)) for a in np.linspace(0, PI / 2, 4)]
    cols = [split] + [bark] * 3 + [split]
    m = prism(pts, L, cols, cap=cap).xf(T(0, -r * 0.35, -r * 0.35))
    jitter(m, 0.05, seed); return m

def palette():
    c = hexc('D9B27C'); parts = []
    for zz in (-0.34, 0, 0.34): parts.append(jitter(box(1.2, 0.09, 0.09, c * 0.92), 0.05, int(zz * 10 + 5)).xf(T(0, 0, zz)))
    for i, xx in enumerate(np.linspace(-0.52, 0.52, 6)): parts.append(jitter(box(0.15, 0.025, 0.82, c), 0.05, i).xf(T(xx, 0.09, 0)))
    return merge(parts)

def shelter_roof():
    c = hexc('3F8F5A'); parts = [box(1.75, 0.04, 1.3, c, base=False)]
    for xx in np.linspace(-0.8, 0.8, 9): parts.append(box(0.04, 0.03, 1.3, c * 0.8, base=False).xf(T(xx, 0.03, 0)))
    return merge(parts)

def shelter_posts():
    c = hexc('8A5A34'); parts = []
    for sx in (-0.78, 0.78):
        parts.append(box(0.07, 1.42, 0.07, c).xf(T(sx, 0, 0.55)))
        parts.append(box(0.07, 1.18, 0.07, c).xf(T(sx, 0, -0.55)))
    return merge(parts)

def axe():
    return merge([cylinder(0.025, 0.58, 6, hexc('B07A44')).xf(T(0, -0.08, 0)),
                  box(0.05, 0.12, 0.2, hexc('9AA3AD')).xf(T(0, 0.4, 0.09)), box(0.052, 0.12, 0.03, hexc('D9DEE3'), emit=0.2).xf(T(0, 0.4, 0.2))])

def meter():
    return merge([box(0.13, 0.22, 0.05, hexc('F2C230'), base=False),
                  box(0.1, 0.09, 0.006, hexc('203028'), base=False, emit=0.6).xf(T(0, 0.04, 0.026)),
                  box(0.03, 0.03, 0.006, hexc('D04848'), base=False, emit=0.4).xf(T(0, -0.06, 0.026)),
                  cylinder(0.006, 0.07, 5, hexc('D0D4D8')).xf(T(-0.03, 0.11, 0)), cylinder(0.006, 0.07, 5, hexc('D0D4D8')).xf(T(0.03, 0.11, 0))])

def pacifier():
    return merge([cylinder(0.065, 0.015, 10, hexc('F49AC1')).xf(Rx(PI / 2)),
                  sphere(0.035, 7, 5, hexc('FFE3A0')).xf(T(0, 0, -0.02)),
                  cylinder(0.04, 0.015, 8, hexc('F7C6DB')).xf(ch(T(0, 0.0, 0.03), Rx(PI / 2)))])

def mini_mustache():
    return merge([sphere(1, 7, 5, hexc('D8D8D8')).xf(ch(T(s * 0.04, 0, 0), Rz(s * 0.35), S(0.055, 0.022, 0.02))) for s in (-1, 1)])

def puff(r, col, emit=0.35):
    return sphere(r, 7, 5, col, emit=emit, cast=False)

DROP = sphere(0.022, 6, 4, hexc('5BB6F0'), emit=0.35, cast=False)

# ---------------------------------------------------------------- poêle
def stove(mode='dirty', fire=0.5, t=0.0, soot=1.0):
    blk, blk2 = hexc('2C2D33'), hexc('3A3B42')
    parts = []
    for sx in (-0.3, 0.3):
        for sz in (-0.18, 0.18): parts.append(box(0.06, 0.16, 0.06, blk).xf(T(sx, 0, sz)))
    parts += [box(0.7, 0.04, 0.5, blk2).xf(T(0, 0.15, 0)), box(0.7, 0.72, 0.04, blk).xf(T(0, 0.17, -0.23)),
              box(0.04, 0.72, 0.5, blk).xf(T(-0.33, 0.17, 0)), box(0.04, 0.72, 0.5, blk).xf(T(0.33, 0.17, 0)),
              box(0.76, 0.05, 0.56, blk2).xf(T(0, 0.89, 0))]
    # façade (cadre autour de la vitre)
    parts += [box(0.7, 0.16, 0.04, blk).xf(T(0, 0.17, 0.23)), box(0.7, 0.18, 0.04, blk).xf(T(0, 0.72, 0.23)),
              box(0.12, 0.4, 0.04, blk).xf(T(-0.29, 0.33, 0.23)), box(0.12, 0.4, 0.04, blk).xf(T(0.29, 0.33, 0.23)),
              box(0.03, 0.1, 0.04, hexc('8C8F96')).xf(T(0.28, 0.48, 0.27))]
    items = [(merge(parts), np.eye(4))]
    inner = box(0.6, 0.66, 0.02, hexc('2A1E18'), emit=0.2).xf(T(0, 0.19, -0.2))
    items.append((inner, np.eye(4)))
    rng = np.random.default_rng(3)
    # flammes (cônes émissifs) dans le foyer
    fl = []
    for i in range(7):
        ph = rng.uniform(0, 6.28); hx = -0.16 + i * 0.053
        h = (0.1 + 0.18 * fire) * (0.75 + 0.25 * math.sin(t * 9 + ph) + 0.15 * math.sin(t * 23 + ph * 2))
        colf = hexc('FFB020') if i % 2 else hexc('FF6A1A')
        fl.append(cylinder(0.035 + 0.02 * fire, max(h, 0.03), 5, colf, r2=0.0, emit=1.0, cast=False).xf(T(hx, 0.26, -0.02 + 0.03 * (i % 3))))
    items.append((merge(fl), np.eye(4)))
    items.append((merge([log_round(0.42, 0.06, 0, seg=7, seed=1).xf(T(0, 0.26, -0.05)), log_round(0.4, 0.055, 0, seg=7, seed=2).xf(T(0.02, 0.33, 0.04))]), np.eye(4)))
    if mode in ('dirty', 'clean'):
        gl = box(0.46, 0.4, 0.006, hexc('FF9A3A') if mode == 'clean' else hexc('3A2A22'), base=False,
                 emit=0.55 if mode == 'clean' else 0.15, cast=False).xf(T(0, 0.53, 0.235))
        gl.E[:] = gl.E; items_gl = [gl]
        if mode == 'dirty':
            # vitre noircie : on voit à peine les flammes à travers
            for i in range(5):
                hx = -0.15 + i * 0.075; h = 0.06 + 0.07 * fire * (0.7 + 0.3 * math.sin(t * 8 + i))
                items_gl.append(cylinder(0.03, h, 4, hexc('9A4A1A'), r2=0, emit=0.8, cast=False).xf(ch(T(hx, 0.36, 0.24), S(1, 1, 0.05))))
            sp = rng.uniform(-1, 1, (9, 2))
            for k in range(9):
                items_gl.append(sphere(1, 6, 4, hexc('1C1612'), emit=0.5, cast=False).xf(ch(T(sp[k, 0] * 0.17, 0.53 + sp[k, 1] * 0.13, 0.243), S(0.09 * soot + 0.01, 0.06 * soot + 0.01, 0.004))))
        else:
            for i in range(6):
                hx = -0.17 + i * 0.068; h = (0.12 + 0.16 * fire) * (0.75 + 0.25 * math.sin(t * 10 + i * 1.7))
                items_gl.append(cylinder(0.045, h, 4, hexc('FFE070') if i % 2 else hexc('FFC040'), r2=0, emit=1.0, cast=False).xf(ch(T(hx, 0.35, 0.24), S(1, 1, 0.05))))
        items.append((merge(items_gl), np.eye(4)))
    items.append((cylinder(0.085, 2.6, 10, hexc('26272B'), cast=False), T(0, 0.9, -0.05)))
    return items

# ---------------------------------------------------------------- décors
_CACHE = {}
def room(basket=True):
    key = 'room' if basket else 'room_nb'
    if key in _CACHE: return _CACHE[key]
    fl = quad_grid(-3.2, 3.2, -2.3, 3.5, 16, 12, hexc('C08A55'), layer=0, cast=False, amt=0.05, seed=7)
    cx = ((fl.V[fl.F].mean(1)[:, 0] + 3.2) / 0.4).astype(int)
    fl.C = fl.C * np.where(cx % 2 == 0, 1.0, 0.88)[:, None]
    rug = quad_grid(-0.6, 1.3, -0.35, 0.95, 10, 6, hexc('C0504D'), y=0.004, layer=0, cast=False)
    rc = rug.V[rug.F].mean(1)
    edge = (rc[:, 0] < -0.41) | (rc[:, 0] > 1.11) | (rc[:, 2] < -0.13) | (rc[:, 2] > 0.73)
    rug.C[edge] = hexc('E7C26A')
    rug.bias = 50.0
    wallc = hexc('EADFCB')
    back = box(6.4, 4.5, 0.1, wallc, cull=False, cast=False, layer=1).xf(T(0, 0, -2.35))
    left = box(0.1, 4.5, 5.8, wallc * 0.93, cull=False, cast=False, layer=1).xf(T(-3.2, 0, 0.6))
    base = merge([box(6.4, 0.12, 0.03, hexc('FFFFFF'), cast=False, layer=1).xf(T(0, 0, -2.29)),
                  box(0.03, 0.12, 5.8, hexc('FFFFFF'), cast=False, layer=1).xf(T(-3.14, 0, 0.6))])
    win = merge([box(1.1, 1.0, 0.05, hexc('FFFFFF'), cast=False, layer=1).xf(T(1.2, 1.1, -2.29)),
                 box(0.95, 0.85, 0.02, hexc('9CC3E6'), cast=False, emit=0.7).xf(T(1.2, 1.175, -2.26)),
                 box(0.04, 0.85, 0.03, hexc('FFFFFF'), cast=False).xf(T(1.2, 1.175, -2.25)),
                 box(0.95, 0.04, 0.03, hexc('FFFFFF'), cast=False).xf(T(1.2, 1.58, -2.25))])
    snow = merge([box(0.95, 0.18, 0.02, hexc('F5F8FB'), cast=False, emit=0.8, layer=1).xf(T(1.2, 1.175, -2.255))])
    frame = merge([box(0.62, 0.48, 0.03, hexc('6E4A2E'), cast=False, layer=1).xf(T(-0.2, 1.5, -2.29)), box(0.52, 0.38, 0.02, hexc('7FB3D5'), cast=False, layer=1).xf(T(-0.2, 1.55, -2.27))])
    hearth = box(1.3, 0.04, 1.0, hexc('8E8A86'), layer=0, cast=False).xf(T(-1.25, 0, -1.65)); hearth.bias = 50.0
    bsk = merge([box(0.62, 0.32, 0.36, hexc('A8753D')).xf(T(-0.15, 0, -1.75))]
                   + [log_round(0.5, 0.075, 0, seed=k).xf(T(-0.15, 0.36 + 0.02 * (k % 2), -1.85 + 0.075 * k)) for k in range(4)])
    st = [(fl, np.eye(4)), (rug, np.eye(4)), (back, np.eye(4)), (left, np.eye(4)), (base, np.eye(4)), (win, np.eye(4)), (snow, np.eye(4)), (frame, np.eye(4))]
    if basket: st += [(hearth, np.eye(4)), (bsk, np.eye(4))]
    _CACHE[key] = dict(static=st)
    return _CACHE[key]

def tree(seed, kind='round'):
    rng = np.random.default_rng(seed)
    if kind == 'round':
        tr = cylinder(0.12, 1.2, 7, hexc('7A5233'))
        cs = [jitter(sphere(rng.uniform(0.6, 0.85), 8, 6, hexc('5DA43F') * rng.uniform(0.85, 1.05)), 0.07, seed + k).xf(T(rng.uniform(-0.3, 0.3), 1.5 + k * 0.45, rng.uniform(-0.3, 0.3))) for k in range(3)]
        return merge([tr] + cs)
    tr = cylinder(0.1, 0.6, 6, hexc('7A5233'))
    cs = [jitter(cylinder(0.9 - k * 0.22, 1.0, 8, hexc('3C7F45') * (1 - 0.05 * k), r2=0.0), 0.06, seed + k).xf(T(0, 0.5 + k * 0.55, 0)) for k in range(3)]
    return merge([tr] + cs)

def yard(season='green'):
    key = 'yard_' + season
    if key in _CACHE: return _CACHE[key]
    gcol = {'green': hexc('78C04A'), 'autumn': hexc('A9B64C'), 'snow': hexc('EEF3F7')}[season]
    gr = quad_grid(-14, 14, -16, 10, 28, 26, gcol, layer=0, cast=False, amt=0.06, seed=3)
    path = box(1.2, 0.01, 6, hexc('CDB68E'), layer=0, cast=False).xf(T(2.6, 0, -4)); path.bias = 50.0
    wall = hexc('F1E3C6')
    house = [box(9, 3.2, 0.4, wall).xf(T(0, 0, -9)), box(0.9, 1.9, 0.05, hexc('8A4B2B')).xf(T(2.6, 0, -8.78)),
             box(1.2, 1.0, 0.05, hexc('8FC1E8'), emit=0.3).xf(T(-1.5, 1.2, -8.78)), box(1.2, 1.0, 0.05, hexc('8FC1E8'), emit=0.3).xf(T(-3.6, 1.2, -8.78)),
             prism([(0, -1.0), (1.6, -0.0), (0, 1.0)], 9.6, hexc('C8553D')).xf(T(0, 3.2, -9.0)),
             box(0.5, 1.2, 0.5, hexc('B9A58A')).xf(T(-2.8, 3.6, -9.2))]
    if season == 'snow':
        house.append(prism([(0.05, -1.03), (1.68, -0.0), (0.05, 1.03)], 9.7, hexc('F7FAFC')).xf(T(0, 3.2, -9.0)))
    fence = []
    for xx in np.arange(-8, 8.1, 1.0): fence.append(box(0.08, 0.9, 0.08, hexc('D6B07A')).xf(T(xx, 0, -6.5)))
    fence += [box(16.2, 0.07, 0.04, hexc('D6B07A')).xf(T(0, 0.35, -6.5)), box(16.2, 0.07, 0.04, hexc('D6B07A')).xf(T(0, 0.7, -6.5))]
    trees = [tree(1).xf(T(-5.5, 0, -5)), tree(2, 'pine').xf(T(5.5, 0, -6)), tree(3).xf(T(6.5, 0, -2)), tree(4, 'pine').xf(T(-7, 0, -1.5)),
             tree(5, 'pine').xf(T(-3.6, 0, -11)), tree(6).xf(T(4.2, 0, -12))]
    if season == 'snow':
        for tm in trees: tm.C = tm.C * 0.6 + 0.4
    _CACHE[key] = dict(static=[(gr, np.eye(4)), (path, np.eye(4)), (merge(house), np.eye(4)), (merge(fence), np.eye(4)), (merge(trees), np.eye(4))])
    return _CACHE[key]

ENV_YARD = dict(sky=(hexc('7EC0F0'), hexc('DFF0FA')), sun=(0.45, 0.8, 0.5), sun_col=(0.78, 0.74, 0.66), sky_amb=(0.52, 0.56, 0.62),
                gnd_amb=(0.34, 0.33, 0.28), fog=(hexc('DFF0FA'), 6, 26, 0.55), shadow=0.32)
ENV_RAIN = dict(sky=(hexc('8C9BAA'), hexc('C9D2DA')), sun=(0.3, 0.9, 0.4), sun_col=(0.42, 0.44, 0.48), sky_amb=(0.55, 0.58, 0.64),
                gnd_amb=(0.3, 0.31, 0.32), fog=(hexc('C9D2DA'), 5, 22, 0.6), shadow=0.18, sky_key='rain')
def env_room(warm):
    pts = [((-1.25, 0.55, -1.2), (1.0, 0.55, 0.2), 0.2 + 1.1 * warm, 1.4 + 1.4 * warm)]
    return dict(bg=(0.1, 0.1, 0.12), sun=(0.35, 0.75, 0.6), sun_col=lerp(np.array((0.5, 0.55, 0.64)), np.array((0.66, 0.58, 0.48)), warm),
                sky_amb=lerp(np.array((0.6, 0.64, 0.74)), np.array((0.7, 0.6, 0.5)), warm), gnd_amb=(0.34, 0.31, 0.3), points=pts, shadow=0.3,
                shadow_col=(0.12, 0.08, 0.08), shadow_box=(-3.15, 3.2, -2.3, 3.5))
