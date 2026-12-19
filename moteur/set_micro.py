"""Décor : micro-ondes posé sur le plan de travail de la cuisine (set_cuisine), à gauche de l'évier.
Cavité creuse visible porte ouverte, porte à charnière à gauche, plateau tournant, bol d'eau + demi-citron,
éclaboussures sur les parois (qui disparaissent avec l'éponge), éponge, couvercle à micro-ondes."""
from assets import *
from set_cuisine import TOP

MX, MZ = -0.8, -0.80            # centre du micro-ondes (posé sur le plan de travail, y = TOP)
MY = TOP
CX = MX - 0.07                  # centre de la cavité en x
FRONT = MZ + 0.19               # face avant
INNER = np.array((CX, MY + 0.14, MZ))
_C = {}

def _body():
    if 'body' in _C: return _C['body']
    wh = hexc('34383E'); inn = hexc('E4E2DA')
    parts = [box(0.52, 0.02, 0.38, inn).xf(T(MX, MY, MZ)),                       # sol de la cavité
             box(0.52, 0.02, 0.38, wh).xf(T(MX, MY + 0.28, MZ)),                 # dessus
             box(0.02, 0.30, 0.38, wh).xf(T(MX - 0.25, MY, MZ)),                 # côté gauche
             box(0.16, 0.30, 0.38, wh).xf(T(MX + 0.18, MY, MZ)),                 # bloc de commande à droite
             box(0.52, 0.30, 0.02, inn).xf(T(MX, MY, MZ - 0.18)),               # fond
             box(0.13, 0.27, 0.006, hexc('2A2D33')).xf(T(MX + 0.18, MY + 0.015, FRONT + 0.003))]   # façade du bloc
    parts += [cylinder(0.018, 0.01, 10, hexc('C9CDD1')).xf(ch(T(MX + 0.18, MY + 0.07 + 0.05 * k, FRONT + 0.006), Rx(PI / 2))) for k in range(2)]
    parts += [box(0.012, 0.02, 0.012, hexc('3A3A3A')).xf(T(MX + x, MY - 0.02, MZ + z)) for x in (-0.22, 0.22) for z in (-0.15, 0.15)]
    _C['body'] = merge(parts); return _C['body']

def _display():
    if 'disp' not in _C: _C['disp'] = merge([box(0.1, 0.04, 0.004, hexc('7CFF9A'), emit=0.9, cast=False).xf(T(MX + 0.18, MY + 0.21, FRONT + 0.007))])
    return _C['disp']

def _door(on):
    k = 'door_on' if on else 'door_off'
    if k in _C: return _C[k]
    fr = box(0.36, 0.28, 0.02, hexc('34383E')).xf(T(0.18, 0.01, 0.01))
    win = box(0.26, 0.18, 0.006, hexc('FFD98A') if on else hexc('59626C'), emit=0.55 if on else 0.05, cast=False).xf(T(0.16, 0.06, 0.022))
    grid = [box(0.26, 0.003, 0.004, hexc('20242A'), cast=False).xf(T(0.16, 0.06 + 0.03 * j, 0.026)) for j in range(1, 6)]
    hdl = box(0.025, 0.2, 0.03, hexc('C9CDD1')).xf(T(0.335, 0.05, 0.035))
    _C[k] = merge([fr, win, hdl] + grid); return _C[k]

def door_M(open_):
    return ch(T(MX - 0.26, MY + 0.005, FRONT), Ry(-1.9 * ease(open_)))

def _splats():
    if 'spl' in _C: return _C['spl']
    rng = np.random.default_rng(12); cols = [hexc('8A4A2A'), hexc('A0522D'), hexc('7A5A30'), hexc('B5651D')]
    out = []
    for k in range(34):
        s = rng.uniform(0.012, 0.03); c = cols[k % 4]
        face = k % 3
        if face == 0:   # plafond
            m = box(s, 0.003, s * rng.uniform(0.7, 1.4), c, cast=False); p = (CX + rng.uniform(-0.15, 0.15), MY + 0.274, MZ + rng.uniform(-0.15, 0.16))
        elif face == 1: # fond
            m = box(s, s * rng.uniform(0.7, 1.4), 0.003, c, cast=False); p = (CX + rng.uniform(-0.15, 0.15), MY + rng.uniform(0.05, 0.25), MZ - 0.167)
        else:           # côté gauche
            m = box(0.003, s, s * rng.uniform(0.7, 1.4), c, cast=False); p = (MX - 0.238, MY + rng.uniform(0.05, 0.25), MZ + rng.uniform(-0.15, 0.16))
        out.append((m, np.array(p)))
    _C['spl'] = out; return out

def splats(dirt, wipe_x=None):
    """Éclaboussures ; dirt 0..1 ; wipe_x : les taches à gauche de cette abscisse (relative à la cavité, -1..1) sont parties."""
    if dirt <= 0.02: return []
    out = []
    for m, p in _splats():
        if wipe_x is not None and (p[0] - CX) / 0.17 < wipe_x: continue
        out.append((m, ch(T(*p), S(dirt))))
    return out

def plate_parts():
    if 'plate' not in _C:
        _C['plate'] = merge([cylinder(0.14, 0.008, 22, hexc('CFE3EC')), cylinder(0.1, 0.006, 18, hexc('BFD6E0')).xf(T(0, 0.004, 0))])
        _C['bowl'] = merge([cylinder(0.065, 0.07, 16, hexc('FFFFFF'), r2=0.08), cylinder(0.072, 0.003, 16, hexc('8EC7E6'), emit=0.15).xf(T(0, 0.055, 0))])
        _C['lemon'] = merge([sphere(0.03, 8, 5, hexc('FFD83A')).xf(S(1, 0.6, 1))])
        _C['lid'] = merge([sphere(0.13, 14, 7, hexc('BFD3DC')).xf(S(1, 0.55, 1))])
        _C['food'] = merge([cylinder(0.09, 0.01, 14, hexc('FFFFFF')), sphere(0.05, 8, 5, hexc('C8642A')).xf(ch(T(0, 0.01, 0), S(1.2, 0.5, 1)))])
    return _C

def microwave(open_=0.0, on=False, dirt=1.0, wipe_x=None, plate=True, spin=0.0, bowl=True, lemon=True, plate_M=None, lid=False):
    """Items du micro-ondes. spin : angle du plateau ; plate_M : matrice du plateau s'il est sorti (None = dedans)."""
    P = plate_parts()
    items = [(_body(), np.eye(4)), (_door(on), door_M(open_))]
    if on: items.append((_display(), np.eye(4)))
    items += splats(dirt, wipe_x)
    if plate:
        Mp = plate_M if plate_M is not None else ch(T(CX, MY + 0.02, MZ), Ry(spin))
        items.append((P['plate'], Mp))
        if bowl and plate_M is None:
            Mb = ch(Mp, T(0.05, 0.008, 0))
            items.append((P['bowl'], Mb))
            if lemon: items.append((P['lemon'], ch(Mb, T(0.0, 0.06, 0.0))))
        if lid and plate_M is None:
            items.append((P['food'], ch(Mp, T(0, 0.008, 0)))); items.append((P['lid'], ch(Mp, T(0, 0.01, 0))))
    return items

def sponge():
    if 'sp' not in _C:
        _C['sp'] = merge([box(0.09, 0.025, 0.06, hexc('FFD23F')), box(0.09, 0.012, 0.06, hexc('3FA34D')).xf(T(0, 0.025, 0))])
    return _C['sp']

def env_mw(on=0.0, base=None):
    from set_cuisine import env_kitchen
    e = env_kitchen() if base is None else base
    e = dict(e); e['points'] = list(e['points']) + [((CX, MY + 0.2, MZ + 0.05), (1.0, 0.85, 0.5), 0.8 * on, 0.5)]
    return e
