"""Établi dans la chambre (set_bed) avec trois échantillons de mur en coupe (placo, béton, brique creuse), chevilles (plastique, métal à
expansion qui s'ouvre en parapluie, nylon, longue pour brique creuse), vis, perceuse, poussière (blanche, grise, rouge), étagère.
Repère local d'un échantillon : face avant en z = 0 (vers la caméra), trou en (0, HY, 0), axe de la cheville vers -z ; échelle ×2 environ."""
from assets import *
from set_percer import drill

BX, BY, BZ = 1.0, 0.8, -1.45           # dessus de l'établi (centre)
HY = 0.15                              # hauteur du trou dans l'échantillon
_C = {}
SK = S(0.6, 0.6, 1.0)                 # échantillons : 0,36 × 0,29 m de face, 0,26 m d'épaisseur

def _m(k, f, bias=0.0):
    if k not in _C:
        m = f()
        if bias: m.bias = bias
        _C[k] = m
    return _C[k]

def O(dx=0.0):
    """Repère de l'échantillon posé sur l'établi (dx = décalage latéral)."""
    return T(BX + dx, BY, BZ)

def _bench():
    m = merge([box(1.9, 0.05, 0.7, hexc('B98557')).xf(T(BX, BY - 0.05, BZ - 0.15))] +
                                  [box(0.06, BY - 0.05, 0.06, hexc('8E6440')).xf(T(BX + sx * 0.88, 0, BZ - 0.15 + sz * 0.3)) for sx in (-1, 1) for sz in (-1, 1)])
    m.layer = 1
    return m

def bench():
    return [(_m('bench', _bench), np.eye(4))]

def placo(M):
    def f():
        plate = box(0.6, 0.48, 0.03, hexc('EFEDE6')).xf(T(0, 0, -0.015))
        paper = box(0.6, 0.48, 0.004, hexc('F8F6EF')).xf(T(0, 0, 0.0))
        rail = merge([box(0.05, 0.48, 0.12, hexc('A9B0B6')).xf(T(-0.27, 0, -0.09))])
        back = box(0.6, 0.48, 0.02, hexc('D8D4CC')).xf(T(0, 0, -0.26))
        return merge([plate, paper, rail, back])
    return [(_m('placo', f), ch(M, SK))]

def beton(M):
    return [(_m('beton', lambda: merge([jitter(box(0.6, 0.48, 0.26, hexc('9A9C9E')), 0.004, 3).xf(T(0, 0, -0.13)),
                                         box(0.6, 0.002, 0.26, hexc('8A8C8E')).xf(T(0, 0.48, -0.13))])), ch(M, SK))]

def brique(M):
    def f():
        c = hexc('C65A3A'); d = hexc('A8452C')
        parts = [box(0.6, 0.48, 0.03, c).xf(T(0, 0, -0.015)), box(0.6, 0.48, 0.03, c).xf(T(0, 0, -0.245)),
                 box(0.6, 0.025, 0.26, c).xf(T(0, 0, -0.13)), box(0.6, 0.025, 0.26, c).xf(T(0, 0.455, -0.13)),
                 box(0.6, 0.48, 0.016, d).xf(T(0, 0, -0.09)), box(0.6, 0.48, 0.016, d).xf(T(0, 0, -0.17)),
                 box(0.6, 0.012, 0.26, d).xf(T(0, 0.15, -0.13)), box(0.6, 0.012, 0.26, d).xf(T(0, 0.33, -0.13))]
        return merge(parts)
    return [(_m('brique', f), ch(M, SK))]

def label(M, col):
    return [(_m('lab' + str(col), lambda: box(0.6, 0.012, 0.04, np.array(col) / 255.0, emit=0.4)), ch(M, T(0, 0.0, 0.025)))]

def _axis(M, z):
    """Point de l'axe du trou à la profondeur z (z < 0 = dans le mur)."""
    return ch(M, T(0, HY, z), Rx(-PI / 2))

def screw(M, z=0.0, turn=0.0, L=0.2):
    m = _m('screw%.2f' % L, lambda: merge([cylinder(0.007, L, 8, hexc('B9BEC4')), cylinder(0.022, 0.012, 12, hexc('D3D7DB')).xf(T(0, -0.012, 0))] +
                                          [box(0.03, 0.002, 0.004, hexc('6A6E72')).xf(T(0, -0.013, 0))]))
    return [(m, ch(_axis(M, z), Ry(turn)))]

def plug_plastic(M, z=0.0, spin=0.0):
    m = _m('pp', lambda: merge([cylinder(0.017, 0.12, 10, hexc('F4F4F0')), cylinder(0.024, 0.006, 10, hexc('F4F4F0'))] +
                               [box(0.04, 0.008, 0.004, hexc('DDDDD6')).xf(T(0, 0.03 * k, 0)) for k in range(1, 4)]))
    return [(m, ch(_axis(M, z), Ry(spin)))]

def plug_molly(M, z=0.0, open_=0.0):
    """Cheville métal à expansion : douille + 4 ailettes qui s'écartent derrière la plaque (open_ 0..1)."""
    out = [(_m('mol', lambda: merge([cylinder(0.018, 0.04, 10, hexc('C8CDD2')), cylinder(0.03, 0.006, 12, hexc('D8DCE0')),
                                      cylinder(0.018, 0.03, 10, hexc('C8CDD2')).xf(T(0, 0.13, 0))])), _axis(M, z))]
    wing = _m('wing', lambda: box(0.012, 0.09, 0.008, hexc('B4BABF')))
    for k in range(4):
        a = k * PI / 2 + PI / 4
        r = 0.018 + 0.05 * ease(open_)
        L = 0.09 - 0.05 * ease(open_)
        out.append((wing, ch(_axis(M, z), Ry(a), T(r, 0.04 + (0.09 - L) / 2, 0), S(1, L / 0.09, 1))))
    return out

def plug_nylon(M, z=0.0, exp=0.0):
    m = _m('pn%.1f' % round(exp, 1), lambda: merge([cylinder(0.017 + 0.005 * exp, 0.13, 10, hexc('8FB7D9'), r2=0.017 + 0.007 * exp)] +
                                                    [box(0.044 + 0.01 * exp, 0.008, 0.006, hexc('6F9BC4')).xf(T(0, 0.025 * k, 0)) for k in range(1, 5)]))
    return [(m, _axis(M, z))]

def plug_long(M, z=0.0):
    m = _m('pl', lambda: merge([cylinder(0.017, 0.2, 10, hexc('F2C94C')), cylinder(0.025, 0.006, 10, hexc('F2C94C'))] +
                               [box(0.05, 0.01, 0.006, hexc('D9AE30')).xf(T(0, 0.03 * k, 0)) for k in range(1, 7)]))
    return [(m, _axis(M, z))]

def hole_disk(M, r=0.02, col='2E2A26'):
    return [(_m('hd' + col, lambda: cylinder(1.0, 0.002, 12, hexc(col), cast=False), 20.0), ch(M, T(0, HY, 0.003), Rx(PI / 2), S(r, 1, r)))]

def drill_on(M, depth=0.0, on=False, t=0.0, back=0.0, shake=0.0):
    sh = shake * 0.004 * math.sin(t * 90) if on else 0.0
    B = ch(M, T(sh, HY + sh, 0.0 - depth + back), S(1.0))
    return [(m, ch(B, X)) for m, X in drill(on, t)]

def shelf(M, z=0.0, tilt=0.0, drop=0.0):
    m = _m('shelf', lambda: merge([box(0.5, 0.025, 0.2, hexc('D9A86C')).xf(T(0, 0, 0.1)), box(0.04, 0.12, 0.012, hexc('6A6E72')).xf(T(-0.15, -0.1, 0.006)),
                                    box(0.04, 0.12, 0.012, hexc('6A6E72')).xf(T(0.15, -0.1, 0.006)),
                                    cylinder(0.04, 0.12, 10, hexc('3F8FE0')).xf(T(-0.12, 0.025, 0.1)), cylinder(0.035, 0.16, 10, hexc('E04A3A')).xf(T(0.0, 0.025, 0.1)),
                                    box(0.08, 0.14, 0.12, hexc('2FA36B')).xf(T(0.14, 0.025, 0.1))]))
    return [(m, ch(M, T(0, HY + 0.02 - drop, z), Rx(tilt), S(0.55)))]

def dust(tv, t0, t1, M, col='E8E2D4', seed=4, rate=40):
    out = []; rng = np.random.default_rng(seed); n = int((t1 - t0) * rate) + 1
    jit = rng.uniform(-1, 1, (n, 3)); m = _m('du' + col, lambda: merge([sphere(0.009, 5, 3, hexc(col), cast=False)]))
    for i in range(n):
        tb = t0 + i / rate; age = tv - tb
        if age < 0 or tb > t1 or age > 0.6: continue
        p = np.array((jit[i, 0] * 0.03 + 0.06 * age * jit[i, 1], HY - 4.9 * age * age, 0.02 + abs(jit[i, 2]) * 0.03 + 0.12 * age))
        if p[1] < 0.0: continue
        out.append((m, ch(M, T(*p))))
    return out
