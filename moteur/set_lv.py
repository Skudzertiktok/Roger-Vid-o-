"""Lave-vaisselle encastré dans la cuisine (kitchen(dw=True)) : cuve, porte basculante, panier du bas, bras de lavage,
filtre au fond de la cuve. Centre x = DX, façade z = DZF, fond de cuve y = DY0."""
from assets import *
from set_ext import _seg

DX, DW, DZF, DZB = -0.8, 0.58, -0.41, -1.0
DY0, DH = 0.1, 0.76                    # bas de cuve, hauteur de la porte
DZC = (DZF + DZB) / 2
FILT = np.array((DX, DY0 + 0.01, DZC + 0.02))
ARM_Y = DY0 + 0.1
_C = {}

def _m(k, f):
    if k not in _C: _C[k] = f()
    return _C[k]

def tub():
    def f():
        st = hexc('C9CFD4'); st2 = hexc('AEB5BB')
        d = DZF - DZB
        return merge([box(DW, 0.02, d, st2).xf(T(DX, DY0 - 0.02, DZC)), box(DW, DH, 0.02, st).xf(T(DX, DY0, DZB + 0.01)),
                      box(0.02, DH, d, st, cull=False).xf(T(DX - DW / 2 + 0.01, DY0, DZC)), box(0.02, DH, d, st, cull=False).xf(T(DX + DW / 2 - 0.01, DY0, DZC)),
                      box(DW, 0.02, d, st).xf(T(DX, DY0 + DH - 0.04, DZC)),
                      box(DW, DY0, 0.02, hexc('2A2D30')).xf(T(DX, 0, DZF - 0.02))])          # plinthe
    return [(_m('tub', f), np.eye(4))]

def door(open_=0.0):
    """Porte basculante (charnière en bas, vers +z). 0 fermée, 1 à plat."""
    def f():
        return merge([box(DW, DH, 0.04, hexc('E9ECEE')).xf(T(0, 0, 0.0)), box(DW, 0.08, 0.045, hexc('3A3F44')).xf(T(0, DH - 0.09, 0.0)),
                      box(0.3, 0.025, 0.03, hexc('9AA3AB')).xf(T(0, DH - 0.14, 0.03)),
                      cylinder(0.008, 0.004, 8, hexc('3FD06F'), emit=0.9).xf(ch(T(0.2, DH - 0.05, 0.025), Rx(PI / 2))),
                      box(DW - 0.06, DH - 0.14, 0.01, hexc('C9CFD4')).xf(T(0, 0.03, -0.022))])
    return [(_m('door', f), ch(T(DX, DY0, DZF), Rx(PI / 2 * ease(open_)), T(0, 0, 0.02)))]

def basket(out=0.0, plates=True, dirty=1.0):
    """Panier du bas (fils gris) qui sort de `out` (0..1) vers +z ; quelques assiettes."""
    def f():
        g = hexc('8E979F'); parts = []
        w, d = DW - 0.08, 0.5
        for x in np.linspace(-w / 2, w / 2, 7): parts.append(box(0.008, 0.008, d, g).xf(T(x, 0, 0)))
        for z in np.linspace(-d / 2, d / 2, 7): parts.append(box(w, 0.008, 0.008, g).xf(T(0, 0, z)))
        for x in (-w / 2, w / 2):
            for z in (-d / 2, d / 2): parts.append(box(0.01, 0.12, 0.01, g).xf(T(x, 0, z)))
        parts += [box(w, 0.008, 0.008, g).xf(T(0, 0.12, z)) for z in (-d / 2, d / 2)] + [box(0.008, 0.008, d, g).xf(T(x, 0.12, 0)) for x in (-w / 2, w / 2)]
        return merge(parts)
    def fp():
        return merge([cylinder(0.11, 0.012, 16, hexc('F7F5EF')).xf(ch(T(0, 0.11, -0.15 + 0.07 * k), Rx(PI / 2 - 0.15))) for k in range(5)])
    z = DZC + 0.55 * ease(out); y = DY0 + 0.05
    o = [(_m('basket', f), T(DX, y, z))]
    if plates: o.append((_m('plates', fp), T(DX - 0.08, y, z)))
    return o

def arm(a=0.0, y=ARM_Y, clog=False):
    """Bras de lavage (tourne autour de y)."""
    def f():
        parts = [box(DW - 0.12, 0.022, 0.05, hexc('9AA3AB'), base=False), cylinder(0.035, 0.03, 10, hexc('7F878F')).xf(T(0, -0.015, 0))]
        parts += [cylinder(0.006, 0.004, 6, hexc('2A2D30')).xf(T(x, 0.011, 0)) for x in np.linspace(-0.2, 0.2, 9) if abs(x) > 0.03]
        return merge(parts)
    o = [(_m('arm', f), ch(T(DX, y, DZC), Ry(a)))]
    if clog: o.append((_m('pep', lambda: sphere(0.011, 6, 4, hexc('E07A2A'), emit=0.3)), ch(T(DX, y, DZC), Ry(a), T(0.15, 0.014, 0))))
    return o

def filter_(lift=0.0, turn=0.0, dirty=1.0, at_=None):
    """Filtre cylindrique au fond de la cuve ; dirty : restes (riz, verre, gras)."""
    def f():
        return merge([cylinder(0.05, 0.1, 14, hexc('B8C0C6')), cylinder(0.075, 0.01, 16, hexc('9AA3AB')).xf(T(0, 0.0, 0)),
                      cylinder(0.02, 0.03, 8, hexc('6F777F')).xf(T(0, 0.1, 0))])
    def fd():
        rng = np.random.default_rng(4); p = []
        for k in range(22):
            a = rng.uniform(0, 6.3); y = rng.uniform(0.01, 0.09); c = rng.choice(['F4F0E0', 'F4F0E0', 'CFE8F0', 'C9A24A'])
            p.append(sphere(rng.uniform(0.006, 0.011), 5, 4, hexc(c), emit=0.25).xf(ch(T(0.052 * math.cos(a), y, 0.052 * math.sin(a)), S(1, 0.7 if c == 'F4F0E0' else 1, 1.6 if c == 'F4F0E0' else 1))))
        return merge(p)
    M = T(*FILT) if at_ is None else at_
    M = ch(M, T(0, 0.18 * ease(lift), 0), Ry(turn))
    o = [(_m('filt', f), M)]
    if dirty > 0.05: o.append((_m('fdirt', fd), ch(M, S(1, 1, 1))))
    return o

def dirty_plate():
    def f():
        rng = np.random.default_rng(6)
        return merge([cylinder(0.12, 0.012, 18, hexc('F7F5EF'))] +
                     [sphere(rng.uniform(0.012, 0.022), 5, 4, hexc(rng.choice(['C8452E', 'E8C24A', '6FA04A'])), emit=0.2).xf(T(rng.uniform(-0.06, 0.06), 0.015, rng.uniform(-0.06, 0.06))) for _ in range(9)])
    return _m('dplate', f)

def bits():
    return _m('bits', lambda: sphere(0.014, 5, 4, hexc('C8452E'), emit=0.2))

def fork():
    return _m('fork', lambda: merge([box(0.012, 0.004, 0.14, hexc('C9CED3')).xf(T(0, 0, 0)),
                                    *[box(0.003, 0.004, 0.05, hexc('C9CED3')).xf(T(x, 0, 0.09)) for x in (-0.009, -0.003, 0.003, 0.009)]]))

def toothpick():
    return _m('pick', lambda: cylinder(0.003, 0.09, 5, hexc('E3C58A')))

def brush():
    return _m('brush', lambda: merge([box(0.03, 0.03, 0.16, hexc('E04A3A')), box(0.028, 0.03, 0.05, hexc('F2E6C8')).xf(T(0, -0.03, 0.06))]))
