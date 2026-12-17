"""Décor : salle de bain de Roger — douche (mitigeur, barre, flexible, pommeau à picots), meuble vasque, miroir.
Repère : mur du fond z = -1.05, sol y = 0. Pommeau : `head_mesh(tartre)` (axe +y = col, face à picots vers -y)."""
from assets import *
from set_ext import _seg

ZB = -1.05
MIX = np.array((0.9, 1.0, ZB + 0.09))          # mitigeur
HEAD = np.array((0.9, 1.92, ZB + 0.30))        # pommeau accroché (centre)
M_WALL = ch(T(*HEAD), Rx(-0.62))               # pommeau accroché : face vers le bas et vers la caméra
VAN_X, VAN_TOP, VAN_Z = -0.85, 0.86, -0.78     # meuble vasque
BOWL = np.array((-0.62, VAN_TOP, -0.66))       # bol de vinaigre sur le plan
HAND = np.array((-0.95, 1.12, -0.6))           # pommeau tenu en l'air (face vers la caméra)
M_HAND = ch(T(*HAND), Rx(-PI / 2))
_C = {}

# picots : 3 couronnes + centre
NOZ = [(0.0, 0.0)] + [(r * math.cos(a), r * math.sin(a)) for r, n in ((0.028, 6), (0.052, 12), (0.074, 16))
                       for a in np.linspace(0, 2 * PI, n, endpoint=False) + r * 7]
_RK = np.random.default_rng(12).uniform(0.05, 1.0, len(NOZ))       # seuil d'entartrage de chaque picot

def bath_room():
    if 'set' in _C: return _C['set']
    fl = quad_grid(-2.6, 2.6, -1.0, 3.0, 13, 10, hexc('CFC8BC'), layer=0, cast=False, amt=0.03, seed=23)
    c = fl.V[fl.F].mean(1); cx = ((c[:, 0] + 2.6) / 0.4).astype(int) + ((c[:, 2] + 1) / 0.4).astype(int)
    fl.C = fl.C * np.where(cx % 2 == 0, 1.0, 0.9)[:, None]
    kw = dict(cull=False, cast=False, layer=1)
    wl = merge([box(5.2, 3, 0.1, hexc('C9DCE4'), **kw).xf(T(0, 0, ZB)), box(0.1, 3, 4, hexc('BCD0D9'), **kw).xf(T(-2.0, 0, 1.0))])
    wl.layer = 1; wl.cast = False; wl.cull = False
    # faïence blanche de la douche (joints gris)
    fai = merge([box(1.3, 2.2, 0.02, hexc('E4E9EA'), cast=False).xf(T(0.9, 0, ZB + 0.06))] +
                [box(1.3, 0.008, 0.025, hexc('BFC3C4'), cast=False).xf(T(0.9, y, ZB + 0.065)) for y in np.arange(0.2, 2.2, 0.2)] +
                [box(0.008, 2.2, 0.025, hexc('BFC3C4'), cast=False).xf(T(0.25 + 0.2 * k + 0.05, 0, ZB + 0.065)) for k in range(7)])
    fai.layer = 1
    tray = merge([box(1.3, 0.08, 1.0, hexc('F4F4F2')).xf(T(0.9, 0, ZB + 0.55)), cylinder(0.04, 0.005, 10, hexc('9AA0A6')).xf(T(0.9, 0.08, ZB + 0.55))])
    glass = box(0.02, 2.0, 0.9, hexc('CFE6F0'), emit=0.35, cast=False).xf(T(0.25, 0.08, ZB + 0.5))
    chrome = hexc('D5DADF')
    mix = merge([box(0.24, 0.07, 0.07, chrome).xf(T(MIX[0], MIX[1] - 0.035, MIX[2])), cylinder(0.035, 0.05, 10, chrome).xf(T(MIX[0] + 0.12, MIX[1] - 0.035, MIX[2] + 0.02)),
                 box(0.05, 0.06, 0.03, hexc('2E64C8')).xf(T(MIX[0] - 0.13, MIX[1] - 0.03, MIX[2] + 0.02))])
    bar = merge([cylinder(0.012, 0.9, 8, chrome).xf(T(HEAD[0] + 0.12, 1.12, ZB + 0.1)),
                 box(0.04, 0.04, 0.06, chrome).xf(T(HEAD[0] + 0.12, 1.1, ZB + 0.09)), box(0.04, 0.04, 0.06, chrome).xf(T(HEAD[0] + 0.12, 2.0, ZB + 0.09)),
                 box(0.06, 0.05, 0.12, hexc('B9BEC3')).xf(T(HEAD[0] + 0.06, 1.8, ZB + 0.15))])
    # meuble vasque + miroir + flacons
    van = merge([box(0.9, VAN_TOP - 0.06, 0.5, hexc('B98557')).xf(T(VAN_X, 0.0, VAN_Z)),
                 box(0.42, 0.66, 0.02, hexc('C99A6A')).xf(T(VAN_X - 0.22, 0.1, VAN_Z + 0.255)), box(0.42, 0.66, 0.02, hexc('C99A6A')).xf(T(VAN_X + 0.22, 0.1, VAN_Z + 0.255)),
                 box(0.94, 0.06, 0.54, hexc('F2F0EA')).xf(T(VAN_X, VAN_TOP - 0.06, VAN_Z)),
                 cylinder(0.17, 0.01, 18, hexc('E2E6E8')).xf(T(VAN_X - 0.1, VAN_TOP, VAN_Z)),
                 cylinder(0.015, 0.18, 8, chrome).xf(T(VAN_X - 0.1, VAN_TOP, VAN_Z - 0.2))])
    mir = merge([box(0.8, 0.7, 0.02, hexc('E8E8E8')).xf(T(VAN_X, 1.3, ZB + 0.06)), box(0.72, 0.62, 0.01, hexc('A9C7D6'), emit=0.5).xf(T(VAN_X, 1.34, ZB + 0.075))])
    bot = merge([cylinder(0.04, 0.2, 10, hexc('F2F2F2')).xf(T(-0.38, VAN_TOP, -0.88)), cylinder(0.041, 0.07, 10, hexc('E04A3A')).xf(T(-0.38, VAN_TOP + 0.06, -0.88)),
                 cylinder(0.018, 0.04, 8, hexc('2E64C8')).xf(T(-0.38, VAN_TOP + 0.2, -0.88)),
                 cylinder(0.035, 0.14, 10, hexc('6FB7A0')).xf(T(-1.2, VAN_TOP, -0.9))])
    towel = merge([box(0.5, 0.03, 0.03, chrome).xf(T(-1.6, 1.25, ZB + 0.12)), box(0.44, 0.6, 0.04, hexc('F2B33D')).xf(T(-1.6, 0.68, ZB + 0.12))])
    plant = merge([cylinder(0.08, 0.2, 10, hexc('C9703E'), r2=0.1).xf(T(1.75, 0, -0.75)), jitter(sphere(0.18, 8, 6, hexc('4F9A4A')), 0.1, 3).xf(T(1.75, 0.38, -0.75))])
    st = [(fl, np.eye(4)), (wl, np.eye(4)), (fai, np.eye(4)), (tray, np.eye(4)), (glass, np.eye(4)), (mix, np.eye(4)), (bar, np.eye(4)),
          (van, np.eye(4)), (mir, np.eye(4)), (bot, np.eye(4)), (towel, np.eye(4)), (plant, np.eye(4))]
    _C['set'] = st; return st

def head_mesh(tartre=1.0, attached=True):
    """Pommeau : tartre 0 (picots noirs, propres) .. 1 (picots blancs bouchés). Origine = centre de la face."""
    q = round(tartre, 1); k = ('head', q, attached)
    if k in _C: return _C[k]
    chrome = hexc('D5DADF')
    parts = [cylinder(0.1, 0.035, 20, chrome).xf(T(0, 0.0, 0)), cylinder(0.088, 0.004, 20, hexc('70767C')).xf(T(0, -0.003, 0)),
             cylinder(0.03, 0.03, 12, chrome, r2=0.018).xf(T(0, 0.035, 0))]
    if attached: parts.append(_seg((0, 0.06, 0), (0, 0.06, -0.2), 0.018, chrome))
    else: parts.append(_seg((0, 0.06, 0), (0, 0.06, -0.12), 0.018, chrome))
    for (x, z), th in zip(NOZ, _RK):
        if th < q:
            parts.append(jitter(sphere(0.011, 6, 4, hexc('F1EAD2'), emit=0.25), 0.1, int(th * 100)).xf(T(x, -0.008, z)))
        else:
            parts.append(cylinder(0.0075, 0.009, 6, hexc('25282B')).xf(T(x, -0.012, z)))
    m = merge(parts); _C[k] = m; return m

def head(M, tartre=1.0, attached=True):
    return [(head_mesh(tartre, attached), M)]

def nozzles_world(M, tartre=1.0, only_open=True):
    pts = []
    for (x, z), th in zip(NOZ, _RK):
        if only_open and th < tartre: continue
        pts.append((M @ np.array((x, -0.014, z, 1.0)))[:3])
    return np.array(pts) if pts else np.zeros((0, 3))

def hose(head_on=True):
    """Flexible : du mitigeur, boucle vers le bas, remonte au pommeau (ou pend s'il est décroché)."""
    k = ('hose', head_on)
    if k in _C: return [(_C[k], np.eye(4))]
    end = (M_WALL @ np.array((0, 0.06, -0.2, 1.0)))[:3] if head_on else np.array((HEAD[0], 1.55, ZB + 0.16))
    pts = [MIX + np.array((0, -0.06, 0.03)), np.array((0.9, 0.7, ZB + 0.16)), np.array((0.95, 0.55, ZB + 0.18)), np.array((1.02, 0.75, ZB + 0.17)),
           np.array((1.05, 1.3, ZB + 0.15)), end]
    col = hexc('C9CED3')
    m = merge([_seg(a, b, 0.014, col) for a, b in zip(pts, pts[1:])]); _C[k] = m
    return [(m, np.eye(4))]

def bowl(liquid=1.0):
    if 'bowl' not in _C:
        _C['bowl'] = merge([cylinder(0.12, 0.12, 18, hexc('DCEFF6'), r2=0.15, emit=0.25), cylinder(0.13, 0.012, 18, hexc('E9F5FA')).xf(T(0, 0.11, 0))])
        _C['liq'] = cylinder(0.135, 0.004, 18, hexc('E8E2C0'), emit=0.45, cast=False)
    out = [(_C['bowl'], T(*BOWL))]
    if liquid > 0.02: out.append((_C['liq'], T(BOWL[0], BOWL[1] + 0.02 + 0.08 * liquid, BOWL[2])))
    return out

def vinegar(M):
    if 'vin' not in _C:
        _C['vin'] = merge([cylinder(0.045, 0.22, 12, hexc('F4F1E6'), emit=0.2), cylinder(0.046, 0.08, 12, hexc('2E64C8')).xf(T(0, 0.07, 0)),
                           cylinder(0.02, 0.05, 8, hexc('E04A3A')).xf(T(0, 0.22, 0))])
    return [(_C['vin'], M)]

def thumb(M):
    if 'th' not in _C:
        _C['th'] = merge([jitter(sphere(0.03, 8, 6, hexc('F2C2A0')), 0.03, 2).xf(S(1, 1.3, 0.6)), cylinder(0.028, 0.14, 8, hexc('F2C2A0')).xf(ch(T(0.0, 0.0, 0.0), Rz(-0.8)))])
    return [(_C['th'], M)]

def brush(M):
    if 'br' not in _C:
        _C['br'] = merge([box(0.025, 0.012, 0.22, hexc('2E9F6A')), box(0.022, 0.025, 0.05, hexc('F7F7F7')).xf(T(0, -0.025, 0.09))])
    return [(_C['br'], M)]

def filt():
    if 'fi' not in _C:
        rng = np.random.default_rng(3)
        _C['fi'] = merge([cylinder(0.03, 0.008, 14, hexc('E8E8E8')), cylinder(0.024, 0.009, 14, hexc('7F868C'))] +
                         [sphere(0.004, 4, 3, hexc(c)).xf(T(x, 0.01, z)) for c, x, z in
                          zip(rng.choice(['B88A4A', '8A6A3A', 'D2B07A'], 18), rng.uniform(-0.018, 0.018, 18), rng.uniform(-0.018, 0.018, 18))])
    return _C['fi']

ENV_BATH = dict(bg=(0.1, 0.1, 0.12), sun=(0.3, 0.8, 0.6), sun_col=(0.44, 0.44, 0.44), sky_amb=(0.56, 0.58, 0.62), gnd_amb=(0.38, 0.37, 0.36),
                points=[((0.0, 2.4, 0.6), (1.0, 0.93, 0.8), 1.0, 2.6)], shadow=0.3, shadow_col=(0.12, 0.1, 0.12), shadow_box=(-1.95, 2.5, -1.0, 3.0))

def env_bath():
    return ENV_BATH
