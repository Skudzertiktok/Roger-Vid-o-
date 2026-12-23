"""Table en bois dans la cuisine (set_cuisine) : bougeoir et bougie rouge qui coule, flaque de cire sur le bois (molle, puis dure et
givrée, puis en éclats), couteau (à ne pas utiliser), glaçon dans un sachet, vieille carte en plastique, sèche-cheveux, papier absorbant."""
from assets import *

TX, TY, TZ = 1.25, 0.76, 0.75        # centre du plateau (dessus)
WAX = np.array((TX + 0.08, TY + 0.001, TZ + 0.06))
CANDLE = np.array((TX - 0.02, TY, TZ - 0.04))
_C = {}

def _m(k, f, bias=30.0):
    if k not in _C:
        m = f()
        if m.bias == 0.0: m.bias = bias
        _C[k] = m
    return _C[k]

def table():
    def f():
        wood = hexc('A8743F')
        legs = [box(0.05, TY - 0.03, 0.05, wood * 0.9).xf(T(TX + sx * 0.5, 0, TZ + sz * 0.33)) for sx in (-1, 1) for sz in (-1, 1)]
        top = box(1.12, 0.03, 0.78, wood).xf(T(TX, TY - 0.03, TZ))
        planks = [box(1.1, 0.001, 0.004, wood * 0.78, cast=False).xf(T(TX, TY + 0.0003, TZ - 0.39 + 0.13 * k)) for k in range(1, 6)]
        pl = merge(planks); pl.bias = 12.0
        runner = box(0.24, 0.004, 0.7, hexc('2E6B4A')).xf(T(TX - 0.36, TY, TZ)); runner.bias = 12.0
        return merge(legs + [top]), pl, runner
    if 'table' not in _C: _C['table'] = f()
    return [(m, np.eye(4)) for m in _C['table']]

def candle(h=0.16, lit=True, t=0.0):
    out = [(_m('holder', lambda: merge([cylinder(0.05, 0.012, 16, hexc('C9A54A')), cylinder(0.018, 0.05, 10, hexc('C9A54A')).xf(T(0, 0.012, 0)),
                                         cylinder(0.035, 0.01, 14, hexc('D8B85A')).xf(T(0, 0.06, 0))])), T(*CANDLE))]
    out.append((_m('cdl', lambda: merge([cylinder(0.016, 1.0, 12, hexc('B8202E'))])), ch(T(CANDLE[0], CANDLE[1] + 0.07, CANDLE[2]), S(1, h, 1))))
    drip = _m('drip', lambda: merge([box(0.006, 0.05, 0.004, hexc('B8202E')).xf(T(0.012, 0, 0.012)), box(0.005, 0.03, 0.004, hexc('B8202E')).xf(T(-0.014, 0.02, 0.008))]))
    out.append((drip, T(CANDLE[0], CANDLE[1] + 0.07 + h - 0.05, CANDLE[2])))
    if lit:
        fl = 1 + 0.12 * math.sin(t * 17) + 0.06 * math.sin(t * 31)
        out.append((_m('flame', lambda: merge([sphere(0.009, 8, 5, hexc('FFD35A'), emit=1.0, cast=False).xf(S(1, 2.2, 1))])),
                    ch(T(CANDLE[0], CANDLE[1] + 0.07 + h + 0.018, CANDLE[2]), S(1, fl, 1))))
    return out

def wax(size=1.0, hard=0.0, gone=0.0, film=0.0):
    """Flaque de cire : size (0..1) ; hard 0 molle et brillante .. 1 dure et givrée ; gone = décollée ; film = voile restant."""
    out = []
    if size > 0.02 and gone < 0.98:
        col = lerp(hexc('C2283A'), hexc('D98A92'), hard)
        k = 'wx%.1f' % round(hard, 1)
        m = _m(k, lambda: merge([jitter(sphere(1, 14, 5, col, emit=0.15 * (1 - hard)), 0.08, 3).xf(S(1, 0.12, 0.8))] +
                                [sphere(0.4, 8, 4, col).xf(ch(T(math.cos(a) * 0.9, 0, math.sin(a) * 0.7), S(1, 0.1, 1))) for a in (0.6, 2.5, 4.4)]))
        r = 0.055 * size
        out.append((m, ch(T(*WAX), S(r, r * (1 - gone), r))))
    if film > 0.02:
        mf = _m('film', lambda: merge([sphere(1, 12, 3, hexc('C9878A'), cast=False).xf(S(1, 0.01, 0.8))]), bias=26.0)
        r = 0.05 * film
        out.append((mf, ch(T(*WAX), S(r, 0.3, r))))
    return out

def flakes(tv, t0, seed=3):
    """Éclats de cire qui sautent quand la carte passe dessous."""
    if tv < t0: return []
    rng = np.random.default_rng(seed); out = []
    m = _m('flk', lambda: merge([box(0.022, 0.004, 0.016, hexc('D98A92'))]))
    for i in range(9):
        v = rng.uniform(-1, 1, 3); age = min(tv - t0, 0.7)
        p = WAX + np.array((0.05 + v[0] * 0.06 * age * 3, 0.006 + 1.2 * age - 2.5 * age * age, v[2] * 0.08 * age * 3))
        p[1] = max(p[1], TY + 0.004)
        out.append((m, ch(T(*p), Ry(v[1] * 3 + age * 4), Rx(age * 5 * v[0]), S(0.6 + 0.4 * abs(v[2])))))
    return out

def knife(M):
    return [(_m('knife', lambda: merge([box(0.14, 0.004, 0.022, hexc('D3D7DB')).xf(T(0.07, 0, 0)), box(0.1, 0.016, 0.022, hexc('3B2A20')).xf(T(-0.05, -0.006, 0))])), M)]

def ice_bag(M, melt=0.0):
    out = [(_m('bag', lambda: merge([jitter(box(0.085, 0.03, 0.075, hexc('BFE3F5'), emit=0.2), 0.05, 5), box(0.085, 0.006, 0.01, hexc('3F8FE0')).xf(T(0, 0.026, -0.038))])), M)]
    out.append((_m('ice', lambda: merge([box(0.035, 0.03, 0.035, hexc('F4FBFF'), emit=0.45).xf(ch(T(-0.018, 0.002, 0.0), Ry(0.4))),
                                          box(0.03, 0.026, 0.03, hexc('F4FBFF'), emit=0.45).xf(ch(T(0.022, 0.002, 0.01), Ry(1.1)))])), ch(M, S(1 - 0.2 * melt))))
    return out

def ice_cube(M):
    return [(_m('ice1', lambda: merge([box(0.035, 0.035, 0.035, hexc('EAF7FF'), emit=0.5)])), M)]

def card_(M):
    return [(_m('card', lambda: merge([box(0.085, 0.002, 0.054, hexc('3F8FE0')), box(0.06, 0.0005, 0.008, hexc('F2C94C')).xf(T(-0.005, 0.002, -0.012))])), M)]

def dryer(M, on=False, t=0.0):
    out = [(_m('dryer', lambda: merge([cylinder(0.04, 0.16, 14, hexc('8A5BD0')).xf(ch(T(0, 0, 0.08), Rx(-PI / 2))),
                                        cylinder(0.026, 0.05, 12, hexc('5A3A90')).xf(ch(T(0, 0, 0.0), Rx(-PI / 2))),
                                        box(0.035, 0.15, 0.04, hexc('8A5BD0')).xf(T(0, -0.15, 0.12))])), M)]
    return out

def towel(M, red=0.0):
    col = lerp(hexc('FFFFFF'), hexc('E7B4B8'), red)
    k = 'tw%.1f' % round(red, 1)
    return [(_m(k, lambda: merge([jitter(box(0.09, 0.02, 0.08, col), 0.05, 2), jitter(box(0.07, 0.014, 0.06, col * 0.97), 0.05, 4).xf(T(0.01, 0.018, 0))])), M)]
