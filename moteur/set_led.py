"""Décor : salon (set_tv.tv_corner) + table basse avec des ampoules : LED « poire » à culot E27, LED « flamme » à culot E14,
boîtes d'ampoules ; abat-jour du lampadaire dont la couleur suit la température (kelvins)."""
from assets import *
from set_tv import tv_corner, ZW

TX, TZ, TY = 0.3, 0.45, 0.42          # table basse : centre, dessus à TY
LAMP = np.array((1.7, 1.38, ZW + 0.4))   # centre de l'abat-jour
_C = {}

def table():
    if 'tb' in _C: return _C['tb']
    w = hexc('7A4E30'); w2 = hexc('5A3A22')
    p = [box(1.0, 0.04, 0.55, w).xf(T(TX, TY - 0.04, TZ))] + [box(0.05, TY - 0.04, 0.05, w2).xf(T(TX + x, 0, TZ + z)) for x in (-0.45, 0.45) for z in (-0.23, 0.23)]
    _C['tb'] = merge(p); return _C['tb']

def kelvin_rgb(k):
    """Couleur approximative d'une source à k kelvins (2200 → 6500)."""
    u = clamp01((k - 2200) / 4300)
    warm = np.array((1.0, 0.72, 0.38)); neutral = np.array((1.0, 0.93, 0.82)); cool = np.array((0.8, 0.88, 1.0))
    return lerp(warm, neutral, u / 0.4) if u < 0.4 else lerp(neutral, cool, (u - 0.4) / 0.6)

def bulb(kind='e27', glow=0.0, col=(1.0, 0.85, 0.6)):
    """Ampoule à l'échelle 1,3 : origine = bas du culot. glow 0..1 allume le verre (couleur col)."""
    key = (kind, round(glow, 2), tuple(np.round(col, 2)))
    if key in _C: return _C[key]
    gc = lerp(hexc('F4F4F0'), np.array(col), 0.6 * glow) if glow > 0 else hexc('F4F4F0')
    if kind == 'e27':
        r = 0.0176; parts = [cylinder(r, 0.03, 12, hexc('C9C9C2')).xf(T(0, 0.006, 0)), cylinder(r * 0.6, 0.008, 10, hexc('2A2A2A')).xf(T(0, 0, 0))]
        parts += [cylinder(r + 0.002, 0.003, 12, hexc('A9A9A2')).xf(T(0, 0.01 + 0.007 * k, 0)) for k in range(4)]
        parts += [cylinder(0.02, 0.025, 12, hexc('F2F2F2'), r2=0.024).xf(T(0, 0.036, 0)),
                  sphere(0.04, 14, 10, gc, emit=0.95 * glow).xf(T(0, 0.088, 0))]
    else:
        r = 0.0091; parts = [cylinder(r, 0.026, 10, hexc('C9C9C2')).xf(T(0, 0.004, 0)), cylinder(r * 0.6, 0.006, 8, hexc('2A2A2A'))]
        parts += [cylinder(r + 0.0015, 0.002, 10, hexc('A9A9A2')).xf(T(0, 0.008 + 0.006 * k, 0)) for k in range(4)]
        parts += [cylinder(0.011, 0.016, 10, hexc('F2F2F2'), r2=0.013).xf(T(0, 0.03, 0)),
                  sphere(0.019, 12, 10, gc, emit=0.95 * glow).xf(ch(T(0, 0.068, 0), S(1, 1.6, 1)))]
    _C[key] = merge(parts); return _C[key]

def bulb_box(col):
    key = ('bx',) + tuple(np.round(col, 2))
    if key not in _C:
        _C[key] = merge([box(0.08, 0.12, 0.08, hexc('F6F3EA')), box(0.082, 0.04, 0.082, np.array(col)).xf(T(0, 0.065, 0)),
                         box(0.082, 0.01, 0.082, hexc('2A2A2A')).xf(T(0, 0.11, 0))])
    return _C[key]

def shade(k=2700, on=1.0):
    col = kelvin_rgb(k)
    return [(cylinder(0.125, 0.205, 14, lerp(hexc('F3E3C0'), col, 0.8 * on), r2=0.085, emit=0.9 * on, cast=False), T(LAMP[0], 1.295, LAMP[2]))]

def salon():
    return list(tv_corner()) + [(table(), np.eye(4))]

def env_led(k=2700, on=1.0, dim=0.0):
    from set_tv import env_tv
    e = dict(env_tv(dim))
    col = tuple(kelvin_rgb(k))
    e['points'] = list(e['points']) + [(tuple(LAMP), col, 0.8 * on, 3.2), ((TX, 1.6, TZ), col, 0.2 * on, 2.4)]
    return e
