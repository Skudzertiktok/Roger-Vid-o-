"""Table de fête dans la cuisine (set_cuisine) : nappe blanche, tache de vin rouge (qui s'étale ou pâlit), verre de vin qui se renverse,
salière et tas de sel, chiffon blanc (qui rougit), verre d'eau froide avec glaçons, bouilloire d'eau chaude."""
from assets import *

TX, TY, TZ = 1.25, 0.76, 0.75        # centre du plateau (dessus)
STAIN = np.array((TX + 0.05, TY + 0.014, TZ + 0.02))
_C = {}

def _m(k, f):
    if k not in _C:
        m = f()
        if m.bias == 0.0: m.bias = 30.0      # accessoires posés sur la nappe : toujours devant elle
        _C[k] = m
    return _C[k]

def table():
    def f():
        wood = hexc('9A6A3E')
        legs = [box(0.05, TY - 0.03, 0.05, wood).xf(T(TX + sx * 0.5, 0, TZ + sz * 0.33)) for sx in (-1, 1) for sz in (-1, 1)]
        top = [box(1.12, 0.03, 0.78, wood).xf(T(TX, TY - 0.045, TZ))]
        cloth = [box(1.2, 0.006, 0.86, hexc('F6F4EE')).xf(T(TX, TY, TZ)), box(1.2, 0.2, 0.006, hexc('EFEDE6'), cull=False).xf(T(TX, TY - 0.19, TZ + 0.43)),
                 box(0.006, 0.2, 0.86, hexc('EAE8E0'), cull=False).xf(T(TX + 0.6, TY - 0.19, TZ)), box(0.006, 0.2, 0.86, hexc('EAE8E0'), cull=False).xf(T(TX - 0.6, TY - 0.19, TZ))]
        plates = [cylinder(0.12, 0.012, 18, hexc('FFFFFF')).xf(T(TX - 0.32, TY + 0.006, TZ + 0.12)), cylinder(0.12, 0.012, 18, hexc('FFFFFF')).xf(T(TX + 0.36, TY + 0.006, TZ - 0.2))]
        deco = [cylinder(0.03, 0.12, 10, hexc('C8553D')).xf(T(TX - 0.3, TY + 0.006, TZ - 0.25)), cylinder(0.008, 0.04, 6, hexc('FFD35A'), emit=0.9).xf(T(TX - 0.3, TY + 0.126, TZ - 0.25))]
        cl = merge(cloth); cl.bias = 20.0
        return merge(legs + top), cl, merge(plates), merge(deco)
    if 'table' not in _C: _C['table'] = f()
    return [(m, np.eye(4)) for m in _C['table']]

def stain(size=1.0, fade=0.0, spread=0.0):
    """Tache de vin : size (0..1), fade 0 (rouge foncé) .. 1 (disparue), spread = étalée (frottée)."""
    if size <= 0.02 or fade >= 0.98: return []
    col = lerp(hexc('7A1030'), hexc('F2E4E6'), fade)
    k = 'st%.2f' % round(fade, 2)
    def _mk():
        mm = merge([sphere(1, 16, 4, col, cast=False, cull=False).xf(S(1, 0.02, 1))] +
                            [sphere(0.3, 8, 3, col, cast=False, cull=False).xf(ch(T(math.cos(a) * 0.95, 0, math.sin(a) * 0.95), S(1, 0.004, 1))) for a in (0.4, 2.2, 3.9, 5.3)])
        mm.bias = 25.0; return mm
    m = _m(k, _mk)
    r = 0.07 * size * (1 + 0.45 * spread)
    return [(m, ch(T(*STAIN), S(r, 1, r * (1 - 0.25 * spread))))]

def salt_pile(u):
    if u <= 0.02: return []
    m = _m('salt', lambda: jitter(sphere(1, 10, 5, hexc('FBFBFB')), 0.04, 5))
    return [(m, ch(T(STAIN[0], STAIN[1], STAIN[2]), S(0.07 * u, 0.025 * u, 0.07 * u)))]

def shaker(M):
    return [(_m('shk', lambda: merge([cylinder(0.025, 0.09, 10, hexc('EAF2F5'), r2=0.022), cylinder(0.024, 0.025, 10, hexc('C9CDD1')).xf(T(0, 0.09, 0))])), M)]

def wine_glass(M, full=1.0):
    out = [(_m('glass', lambda: merge([cylinder(0.035, 0.005, 12, hexc('DDEBF2')), cylinder(0.005, 0.08, 6, hexc('DDEBF2')).xf(T(0, 0.005, 0)),
                                        cylinder(0.025, 0.09, 12, hexc('DDEBF2'), r2=0.04, emit=0.1).xf(T(0, 0.085, 0))])), M)]
    if full > 0.05:
        out.append((_m('wine', lambda: merge([cylinder(0.026, 0.05, 12, hexc('6A0E2A'), r2=0.034)])), ch(M, T(0, 0.088, 0), S(1, full, 1))))
    return out

def splash(tv, t0, t1, src, seed=6):
    """Gouttes de vin qui tombent du verre."""
    out = []; rng = np.random.default_rng(seed); m = _m('wd', lambda: merge([sphere(0.008, 6, 3, hexc('7A1030'), cast=False)]))
    for i in range(int((t1 - t0) * 40)):
        tb = t0 + i / 40; age = tv - tb
        if age < 0: continue
        j = rng.uniform(-1, 1, 3)
        p = np.asarray(src) + np.array((0.25 * age + j[0] * 0.01, 0.4 * age - 4.9 * age * age, j[2] * 0.02))
        if p[1] < TY + 0.01: continue
        out.append((m, T(*p)))
    return out

def rag(M, red=0.0):
    k = 'rag%.1f' % round(red, 1)
    col = lerp(hexc('FFFFFF'), hexc('C04060'), red)
    return [(_m(k, lambda: merge([jitter(box(0.08, 0.025, 0.065, col), 0.04, 2), jitter(box(0.06, 0.015, 0.05, col), 0.04, 3).xf(T(0.008, 0.022, 0))])), M)]

def water_glass(M):
    return [(_m('wg', lambda: merge([cylinder(0.035, 0.11, 12, hexc('DDEBF2'), r2=0.04, emit=0.1), cylinder(0.033, 0.08, 12, hexc('9FD3EE'), r2=0.037, emit=0.25).xf(T(0, 0.005, 0)),
                                      box(0.022, 0.022, 0.022, hexc('F4FBFF'), emit=0.4).xf(ch(T(0.008, 0.075, 0), Ry(0.5))), box(0.02, 0.02, 0.02, hexc('F4FBFF'), emit=0.4).xf(ch(T(-0.01, 0.07, 0.01), Ry(1.1)))])), M)]

def drop_mesh():
    return _m('dropm', lambda: merge([sphere(0.006, 6, 3, hexc('9FD3EE'), emit=0.3, cast=False)]))
