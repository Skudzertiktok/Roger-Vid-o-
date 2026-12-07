"""Décor : chambre avec vraie fenêtre ouvrante (2 battants), lit, chevet, radiateur, VMC, jardin enneigé dehors."""
from assets import *
from assets import _roger_parts

WX, WW, WY0, WY1 = 0.6, 1.3, 0.9, 2.1
ZW = -2.35
SASH_W = (WW - 0.16) / 2
SY0, SY1 = WY0 + 0.08, WY1 - 0.08
ZS = -2.32
HL_X, HR_X = WX - WW / 2 + 0.08, WX + WW / 2 - 0.08
RADB = (WX, 0.16, -2.22)
VMC = (2.35, 2.55, ZW + 0.06)
TABLE = (-2.75, 0.0, -0.35)
GRILLE = (WX, WY1 - 0.13, -2.27)

def _l0(m):
    m.layer = 0; m.cast = False; return m

_C = {}
def outside():
    if 'out' in _C: return _C['out']
    gr = _l0(quad_grid(-16, 16, -18, -2.42, 32, 16, hexc('EEF3F7'), layer=0, cast=False, amt=0.05, seed=3))
    wall = hexc('F1E3C6')
    house = merge([box(9, 3.2, 0.4, wall).xf(T(-1, 0, -13)), box(0.9, 1.9, 0.05, hexc('8A4B2B')).xf(T(1.6, 0, -12.78)),
                   box(1.2, 1.0, 0.05, hexc('8FC1E8'), emit=0.3).xf(T(-2.5, 1.2, -12.78)), box(1.2, 1.0, 0.05, hexc('8FC1E8'), emit=0.3).xf(T(-4.6, 1.2, -12.78)),
                   prism([(0, -1.0), (1.6, -0.0), (0, 1.0)], 9.6, hexc('C8553D')).xf(T(-1, 3.2, -13.0)),
                   prism([(0.05, -1.03), (1.68, -0.0), (0.05, 1.03)], 9.7, hexc('F7FAFC')).xf(T(-1, 3.2, -13.0))])
    fence = [box(0.08, 0.9, 0.08, hexc('D6B07A')).xf(T(xx, 0, -7.5)) for xx in np.arange(-9, 9.1, 1.0)]
    fence += [box(18.2, 0.07, 0.04, hexc('D6B07A')).xf(T(0, 0.35, -7.5)), box(18.2, 0.07, 0.04, hexc('D6B07A')).xf(T(0, 0.7, -7.5))]
    trees = [tree(1).xf(T(-3.5, 0, -6.0)), tree(2, 'pine').xf(T(3.2, 0, -5.2)), tree(3).xf(T(5.5, 0, -9)), tree(4, 'pine').xf(T(-6.5, 0, -9.5)),
             tree(5, 'pine').xf(T(0.8, 0, -10.5)), tree(6).xf(T(-0.8, 0, -4.6))]
    tr = merge(trees); tr.C = tr.C * 0.6 + 0.4
    snowpile = merge([jitter(sphere(1, 9, 5, hexc('F7FAFC')).xf(ch(T(x, 0, z), S(r, r * 0.35, r))), 0.03, k) for k, (x, z, r) in enumerate([(-1.5, -3.4, 0.6), (2.0, -3.6, 0.8), (0.4, -4.0, 0.5)])])
    out = [(gr, np.eye(4))] + [(_l0(m), np.eye(4)) for m in (house, merge(fence), tr, snowpile)]
    _C['out'] = out; return out

def bedroom():
    if 'bed' in _C: return _C['bed']
    fl = quad_grid(-3.2, 3.2, -2.3, 3.5, 16, 12, hexc('C9965F'), layer=0, cast=False, amt=0.05, seed=11)
    cx = ((fl.V[fl.F].mean(1)[:, 0] + 3.2) / 0.4).astype(int); fl.C = fl.C * np.where(cx % 2 == 0, 1.0, 0.9)[:, None]
    fl.bias = 5.0
    rug = quad_grid(-1.1, 0.9, -0.5, 1.0, 10, 6, hexc('6F9FD8'), y=0.004, layer=0, cast=False); rug.bias = 50.0
    rc = rug.V[rug.F].mean(1); edge = (rc[:, 0] < -0.9) | (rc[:, 0] > 0.7) | (rc[:, 2] < -0.25) | (rc[:, 2] > 0.75); rug.C[edge] = hexc('F2F2F2')
    wc = hexc('E3EAE6'); kw = dict(cull=False, cast=False, layer=1)
    xl, xr = WX - WW / 2, WX + WW / 2
    walls = merge([box(xl + 3.2, 4.5, 0.1, wc, **kw).xf(T((xl - 3.2) / 2, 0, ZW)), box(3.2 - xr, 4.5, 0.1, wc, **kw).xf(T((xr + 3.2) / 2, 0, ZW)),
                   box(WW, WY0, 0.1, wc, **kw).xf(T(WX, 0, ZW)), box(WW, 4.5 - WY1, 0.1, wc, **kw).xf(T(WX, WY1, ZW))])
    walls.cull = False; walls.layer = 1; walls.cast = False
    left = box(0.1, 4.5, 5.8, wc * 0.92, **kw).xf(T(-3.2, 0, 0.6))
    base = merge([box(6.4, 0.12, 0.03, hexc('FFFFFF'), cast=False, layer=1).xf(T(0, 0, -2.29)), box(0.03, 0.12, 5.8, hexc('FFFFFF'), cast=False, layer=1).xf(T(-3.14, 0, 0.6))])
    base.layer = 1
    fw = hexc('FAFAFA')
    frame = merge([box(0.08, WY1 - WY0, 0.12, fw).xf(T(xl + 0.04, WY0, ZS)), box(0.08, WY1 - WY0, 0.12, fw).xf(T(xr - 0.04, WY0, ZS)),
                   box(WW, 0.08, 0.12, fw).xf(T(WX, WY1 - 0.08, ZS)), box(WW + 0.2, 0.05, 0.26, fw).xf(T(WX, WY0 - 0.05, -2.24))])
    frame.cast = False
    gr = [box(0.7, 0.075, 0.03, hexc('EDEDED')).xf(T(GRILLE[0], GRILLE[1] - 0.04, GRILLE[2]))]
    gr += [box(0.66, 0.009, 0.032, hexc('555555')).xf(T(GRILLE[0], GRILLE[1] - 0.028 + 0.016 * k, GRILLE[2] + 0.002)) for k in range(4)]
    grille = merge(gr); grille.cast = False
    rad = merge([box(0.075, 0.5, 0.08, hexc('F1F1EE')).xf(T(RADB[0] - 0.45 + 0.1 * k, RADB[1], RADB[2])) for k in range(10)]
                + [box(1.0, 0.03, 0.09, hexc('E4E4E0')).xf(T(RADB[0], RADB[1] + 0.5, RADB[2]))]
                + [cylinder(0.016, RADB[1], 7, hexc('C98A4B')).xf(T(RADB[0] + s * 0.52, 0, RADB[2])) for s in (-1, 1)])
    wood = hexc('B98557')
    bed = merge([box(2.1, 0.32, 1.5, wood).xf(T(-2.1, 0, -1.5)), box(2.0, 0.18, 1.42, hexc('F6F6F2')).xf(T(-2.1, 0.32, -1.5)),
                 box(0.08, 1.05, 1.5, wood * 0.9).xf(T(-3.11, 0, -1.5)), box(0.08, 0.6, 1.5, wood * 0.9).xf(T(-1.07, 0, -1.5)),
                 box(0.42, 0.13, 0.9, hexc('FFFFFF')).xf(T(-2.8, 0.5, -1.5))])
    duvet = merge([box(1.6, 0.3, 1.52, hexc('F2C230')).xf(T(-1.85, 0.48, -1.5)), box(0.14, 0.31, 1.54, hexc('FFF7DE')).xf(T(-2.6, 0.48, -1.5)),
                   jitter(sphere(1, 10, 6, hexc('F2C230')).xf(ch(T(-1.95, 0.78, -1.5), S(0.65, 0.12, 0.33))), 0.02, 3)])
    table = merge([box(0.46, 0.5, 0.42, wood).xf(T(TABLE[0], 0, TABLE[2])), box(0.4, 0.004, 0.02, hexc('7A5233')).xf(T(TABLE[0], 0.3, TABLE[2] + 0.212)),
                   cylinder(0.07, 0.03, 10, hexc('3A3A3A')).xf(T(TABLE[0] - 0.12, 0.5, TABLE[2] - 0.08)), cylinder(0.012, 0.25, 6, hexc('3A3A3A')).xf(T(TABLE[0] - 0.12, 0.52, TABLE[2] - 0.08))])
    shade = cylinder(0.13, 0.17, 12, hexc('FFE7B0'), r2=0.08, emit=0.6).xf(T(TABLE[0] - 0.12, 0.74, TABLE[2] - 0.08))
    vmc = merge([cylinder(0.17, 0.03, 16, hexc('F7F7F7')).xf(ch(T(*VMC), Rx(PI / 2))), cylinder(0.11, 0.032, 16, hexc('C9C9C9')).xf(ch(T(VMC[0], VMC[1], VMC[2] + 0.002), Rx(PI / 2))),
                 cylinder(0.05, 0.034, 12, hexc('EDEDED')).xf(ch(T(VMC[0], VMC[1], VMC[2] + 0.004), Rx(PI / 2)))])
    vmc.cast = False
    frm = merge([box(0.55, 0.42, 0.03, hexc('2F4F6F'), cast=False).xf(T(-1.9, 1.55, -2.29)), box(0.47, 0.34, 0.02, hexc('F0B36A'), cast=False).xf(T(-1.9, 1.59, -2.27))])
    frm.layer = 1
    st = [(fl, np.eye(4)), (rug, np.eye(4)), (walls, np.eye(4)), (left, np.eye(4)), (base, np.eye(4)), (frm, np.eye(4)),
          (frame, np.eye(4)), (grille, np.eye(4)), (rad, np.eye(4)), (bed, np.eye(4)), (duvet, np.eye(4)), (table, np.eye(4)), (shade, np.eye(4)), (vmc, np.eye(4))]
    _C['bed'] = st; return st

def sash_mesh(side):
    """side -1 = battant gauche (s'étend en +x local), +1 = droit (en -x)."""
    k = 'sash%d' % side
    if k in _C: return _C[k]
    w, h = SASH_W, SY1 - SY0; c = hexc('FFFFFF'); sg = 1 if side < 0 else -1
    parts = [box(0.06, h, 0.05, c).xf(T(sg * 0.03, SY0, 0)), box(0.06, h, 0.05, c).xf(T(sg * (w - 0.03), SY0, 0)),
             box(w, 0.06, 0.05, c).xf(T(sg * w / 2, SY0, 0)), box(w, 0.06, 0.05, c).xf(T(sg * w / 2, SY1 - 0.06, 0))]
    if side > 0:
        parts += [box(0.03, 0.03, 0.05, hexc('C9CDD2')).xf(T(-w + 0.05, (SY0 + SY1) / 2, 0.04)), box(0.025, 0.14, 0.025, hexc('C9CDD2')).xf(T(-w + 0.05, (SY0 + SY1) / 2 - 0.12, 0.07))]
    m = merge(parts); m.cast = False; _C[k] = m; return m

def sash_M(side, ang):
    """ang 0 = fermé, ~1.55 = grand ouvert vers l'intérieur."""
    hx = HL_X if side < 0 else HR_X
    return ch(T(hx, 0, ZS), Ry(-ang if side < 0 else ang))

def sashes(ang):
    return [(sash_mesh(-1), sash_M(-1, ang)), (sash_mesh(1), sash_M(1, ang))]

def glass_quad(side, ang, inset=0.06):
    sg = 1 if side < 0 else -1; w = SASH_W
    loc = np.array([(sg * inset, SY0 + inset, 0.0), (sg * (w - inset), SY0 + inset, 0.0), (sg * (w - inset), SY1 - inset, 0.0), (sg * inset, SY1 - inset, 0.0)])
    M = sash_M(side, ang)
    return (np.c_[loc, np.ones(4)] @ M.T)[:, :3]

def sleeper(tv, mouth=0.15, nod=0.0):
    """Tête de Roger posée sur l'oreiller, yeux fermés."""
    items, _ = roger(dict(sleep=1.0, mouth=mouth, brow=0.1, nod=nod, t=tv))
    R = _roger_parts(); keep = {id(R['head']), id(R['brow']), id(R['mouth']), id(R['lid'])}
    M = ch(T(-1.25, 0.86, -1.5), Ry(PI / 2), Rx(-PI / 2))
    return [(m, ch(M, X)) for m, X in items if id(m) in keep]

HEAD_W = np.array((-2.75, 0.86, -1.5))

def bottle():
    if 'bottle' in _C: return _C['bottle']
    m = merge([cylinder(0.065, 0.24, 10, hexc('5FA8F0'), emit=0.25), cylinder(0.065, 0.03, 10, hexc('FFFFFF')).xf(T(0, 0.12, 0)),
               cylinder(0.065, 0.05, 10, hexc('8CC4F6'), r2=0.03, emit=0.2).xf(T(0, 0.24, 0)), cylinder(0.03, 0.04, 8, hexc('2E6FD8')).xf(T(0, 0.29, 0))])
    _C['bottle'] = m; return m

def hygrometer():
    if 'hyg' in _C: return _C['hyg']
    m = merge([box(0.16, 0.12, 0.05, hexc('FAFAFA')), box(0.13, 0.075, 0.006, hexc('1F2A33'), emit=0.6).xf(T(0, 0.03, 0.026)),
               box(0.12, 0.02, 0.05, hexc('E0E0E0')).xf(T(0, -0.0, 0.01))])
    _C['hyg'] = m; return m

def mold_spots():
    if 'mold' in _C: return _C['mold']
    rng = np.random.default_rng(12); parts = []
    pts = [(WX - WW / 2 - 0.12, WY0 + 0.1), (WX - WW / 2 - 0.18, WY0 + 0.3), (WX - WW / 2 - 0.1, WY1 - 0.1), (WX + WW / 2 + 0.12, WY0 + 0.05),
           (WX + WW / 2 + 0.2, WY0 + 0.22), (WX + WW / 2 + 0.1, WY1 + 0.05), (WX - 0.3, WY1 + 0.12), (WX + 0.25, WY1 + 0.1), (WX + WW / 2 + 0.3, WY0 - 0.15), (WX - WW / 2 - 0.3, WY0 - 0.1)]
    for k, (x, y) in enumerate(pts):
        for j in range(4):
            r = rng.uniform(0.025, 0.06)
            parts.append(sphere(1, 7, 5, lerp(hexc('2B3A2A'), hexc('4A5A3A'), rng.uniform())).xf(ch(T(x + rng.uniform(-0.07, 0.07), y + rng.uniform(-0.07, 0.07), ZW + 0.05), S(r, r, 0.004))))
    _C['mold'] = parts; return parts

def env_bed(night=0.0, warm=0.0):
    day = dict(sky=(hexc('9CC8EC'), hexc('EAF2F8')), sun=(0.35, 0.75, 0.6), sun_col=np.array((0.6, 0.62, 0.66)), sky_amb=np.array((0.62, 0.66, 0.74)),
               gnd_amb=np.array((0.36, 0.34, 0.33)), fog=(hexc('EAF2F8'), 4.5, 18, 0.55))
    e = dict(sky=day['sky'] if night < 0.5 else (hexc('0E1A33'), hexc('2A3B5E')), sky_key='bed%d' % (night > 0.5),
             sun=day['sun'], sun_col=lerp(day['sun_col'], np.array((0.1, 0.13, 0.22)), night) + np.array((0.08, 0.04, 0.0)) * warm,
             sky_amb=lerp(day['sky_amb'], np.array((0.3, 0.35, 0.52)), night), gnd_amb=lerp(day['gnd_amb'], np.array((0.12, 0.12, 0.18)), night),
             fog=(day['fog'][0] if night < 0.5 else hexc('2A3B5E'), 4.5, 18, 0.55),
             points=[((TABLE[0] - 0.12, 0.85, TABLE[2] - 0.08), (1.0, 0.75, 0.45), 0.9 * night, 1.3),
                     ((RADB[0], 0.45, RADB[1] - 1.8), (1.0, 0.55, 0.25), 0.9 * warm, 1.6)],
             shadow=0.28, shadow_col=(0.1, 0.1, 0.16), shadow_box=(-3.15, 3.2, -2.3, 3.5))
    return e
