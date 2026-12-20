"""Décor : hotte casquette en inox sous le meuble haut de la cuisine (set_cuisine), au-dessus de la plaque.
Grille métallique (filtre à graisse) amovible sous la hotte, avec loquet ; gras jaune-brun dessus (dirt) ;
filtre à charbon noir derrière la grille ; brosse douce ; poêle qui fume sur la plaque."""
from assets import *
from set_cuisine import TOP, OVEN_X, ZB

HX, HY = OVEN_X, 1.47           # hotte : bas du caisson à HY
HZ = ZB + 0.27                  # centre en z
GZ0 = ZB + 0.12                 # bord arrière de la grille (charnière)
GW, GD = 0.56, 0.36             # grille
GY = HY - 0.004
PAN = np.array((OVEN_X - 0.14, TOP + 0.012, -0.82))
_C = {}

def hood():
    if 'hood' in _C: return _C['hood']
    st = hexc('C9CFD4'); st2 = hexc('9AA2A9')
    parts = [box(0.74, 0.13, 0.54, st).xf(T(HX, HY, HZ)),
             box(0.74, 0.03, 0.02, st2).xf(T(HX, HY, HZ + 0.27)),
             box(0.6, 0.006, 0.4, hexc('8C949A'), cast=False).xf(T(HX, HY - 0.002, GZ0 + GD / 2)),   # creux sombre
             box(0.12, 0.025, 0.012, hexc('2B2B2B')).xf(T(HX + 0.22, HY + 0.05, HZ + 0.278)),        # boutons
             cylinder(0.012, 0.008, 8, hexc('7CFF9A'), emit=0.8, cast=False).xf(ch(T(HX + 0.3, HY + 0.065, HZ + 0.282), Rx(PI / 2)))]
    _C['hood'] = merge(parts); return _C['hood']

def _grille():
    if 'gr' in _C: return _C['gr']
    al = hexc('B9C0C6'); dk = hexc('8D959C')
    parts = [box(GW, 0.012, GD, al).xf(T(0, -0.012, GD / 2))]
    parts += [box(GW - 0.04, 0.004, 0.012, dk, cast=False).xf(T(0, -0.016, 0.03 + 0.03 * k)) for k in range(11)]
    parts += [box(0.07, 0.014, 0.025, hexc('3A3A3A')).xf(T(0, -0.026, GD - 0.02))]     # loquet
    _C['gr'] = merge(parts); return _C['gr']

def _grease():
    if 'gs' in _C: return _C['gs']
    rng = np.random.default_rng(21); cols = [hexc('C89A3A'), hexc('A8752A'), hexc('7A5222'), hexc('D9B04A')]
    out = []
    for k in range(80):
        s = rng.uniform(0.025, 0.07)
        m = box(s, 0.003, s * rng.uniform(0.6, 1.5), cols[k % 4], cast=False)
        out.append((m, np.array((rng.uniform(-0.25, 0.25), -0.0205, rng.uniform(0.03, GD - 0.04)))))
    _C['gs'] = out; return out

def grille_M(drop=0.0, M=None):
    """Matrice de la grille ; drop 0 (en place) → 1 (bascule vers le bas, charnière arrière)."""
    if M is not None: return M
    return ch(T(HX, GY, GZ0), Rx(1.25 * ease(drop)))

def grille(drop=0.0, dirt=1.0, M=None, clean_u=None):
    """clean_u : 0..1, le gras disparaît de l'avant vers l'arrière (brosse)."""
    Mg = grille_M(drop, M); out = [(_grille(), Mg)]
    if dirt > 0.02:
        for m, p in _grease():
            if clean_u is not None and p[2] > GD * (1 - clean_u) - 0.02: continue
            out.append((m, ch(Mg, T(*p), S(dirt, 1, dirt))))
    return out

def charcoal(M=None, new=False):
    k = 'ch_new' if new else 'ch'
    if k not in _C:
        c = hexc('3A3F44') if new else hexc('16171A')
        _C[k] = merge([box(GW - 0.06, 0.02, GD - 0.06, c).xf(T(0, -0.02, 0)), box(GW - 0.02, 0.006, GD - 0.02, hexc('5A5F64')).xf(T(0, -0.022, 0))])
    if M is None: M = T(HX, HY - 0.003, GZ0 + GD / 2)
    return [(_C[k], M)]

def brush():
    if 'br' not in _C:
        _C['br'] = merge([box(0.14, 0.03, 0.05, hexc('2E7DD1')), box(0.13, 0.025, 0.045, hexc('F2E8C8')).xf(T(0, -0.025, 0)),
                          box(0.16, 0.02, 0.03, hexc('2E7DD1')).xf(T(0.13, 0.01, 0))])
    return _C['br']

def frypan():
    if 'fp' not in _C:
        _C['fp'] = merge([cylinder(0.15, 0.05, 18, hexc('2B2B2E'), r2=0.13), cylinder(0.13, 0.004, 16, hexc('D8A23A'), emit=0.3).xf(T(0, 0.03, 0)),
                          box(0.3, 0.02, 0.03, hexc('3A2A20')).xf(T(0.28, 0.035, 0))])
    return _C['fp']
