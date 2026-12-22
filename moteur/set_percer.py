"""Accessoires pour percer sans poussière (mur du fond de la chambre, set_bed) : marque au crayon, post-it plié en gouttière,
perceuse, poussière qui tombe, tas de poussière dans le pli, sol propre ou sale, ruban de masquage."""
from assets import *
from set_bed import ZW

WALL = hexc('E3EAE6')
HP = np.array((1.95, 1.35, ZW + 0.05))       # point à percer, sur la face du mur
PS = 0.076                                  # côté du post-it
PY = HP[1] - 0.018                          # haut du post-it (bande collante)
_C = {}

def _m(k, f):
    if k not in _C: _C[k] = f()
    return _C[k]

def mark(u=1.0):
    """Croix au crayon sur le mur."""
    if u <= 0: return []
    m = _m('mark', lambda: merge([box(0.03, 0.004, 0.001, hexc('4A4A50'), base=False, cast=False).xf(Rz(0.78)),
                                   box(0.03, 0.004, 0.001, hexc('4A4A50'), base=False, cast=False).xf(Rz(-0.78))]))
    return [(m, ch(T(HP[0], HP[1], HP[2] + 0.001), S(u)))]

def hole(u=1.0):
    if u <= 0.02: return []
    m = _m('hole', lambda: merge([cylinder(0.005, 0.002, 10, hexc('2E2A26'), cast=False)]))
    return [(m, ch(T(HP[0], HP[1], HP[2] + 0.0015), Rx(PI / 2), S(u, 1, u)))]

def postit(fold=1.0, M=None, col='FFE033', tape=False):
    """Post-it collé sous la marque : moitié haute à plat, moitié basse relevée vers soi (fold 0..1 -> 0..100°)."""
    c = hexc('F2EEE4') if tape else hexc(col)
    w = PS if not tape else 0.11
    top = _m('pt' + str(tape), lambda: box(w, PS / 2, 0.0015, c, base=False, cast=False, cull=False))
    bot = _m('pb' + str(tape), lambda: box(w, PS / 2, 0.0015, c * 0.95, base=False, cast=False, cull=False))
    base = T(HP[0], PY, HP[2] + 0.002) if M is None else M
    a = 1.75 * ease(fold)
    hinge = ch(base, T(0, -PS / 2, 0))
    return [(top, ch(base, T(0, -PS / 4, 0))), (bot, ch(hinge, Rx(-a), T(0, -PS / 4, 0)))]

def gutter_pt(fold=1.0):
    """Point au fond de la gouttière (pour le tas de poussière)."""
    a = 1.75 * ease(fold)
    return np.array((HP[0], PY - PS / 2 - math.cos(a) * PS / 4 + 0.004, HP[2] + 0.004 + math.sin(a) * PS / 4))

def dust_pile(u):
    if u <= 0.02: return []
    m = _m('pile', lambda: merge([jitter(sphere(0.02, 9, 5, hexc('D9D2C3')), 0.05, 3)]))
    p = gutter_pt(1.0)
    return [(m, ch(T(p[0], p[1], p[2] - 0.006), S(1.2 * u, 0.35 * u, 0.8 * u)))]

def floor_dust(u):
    if u <= 0.02: return []
    m = _m('fd', lambda: merge([jitter(sphere(0.05, 10, 4, hexc('D9D2C3')), 0.06, 5).xf(S(1.6, 0.06, 1))] +
                               [sphere(0.012, 6, 3, hexc('CFC6B5')).xf(ch(T(math.cos(k) * 0.12, 0, 0.05 + math.sin(k) * 0.08), S(1, 0.3, 1))) for k in range(8)]))
    return [(m, ch(T(HP[0], 0.005, ZW + 0.18), S(u)))]

def drill(on=False, t=0.0):
    """Perceuse, axe du foret le long de -z, pointe du foret à l'origine."""
    body = _m('drill', lambda: merge([
        box(0.07, 0.08, 0.2, hexc('2D8A4E')).xf(T(0, -0.04, 0.27)),
        box(0.055, 0.17, 0.065, hexc('2D8A4E')).xf(T(0, -0.21, 0.32)),
        box(0.075, 0.06, 0.11, hexc('26292E')).xf(T(0, -0.27, 0.33)),
        box(0.03, 0.03, 0.02, hexc('26292E')).xf(T(0, -0.09, 0.27)),
        cylinder(0.024, 0.06, 12, hexc('3A3D42')).xf(ch(T(0, 0, 0.17), Rx(-PI / 2))),
        cylinder(0.008, 0.012, 8, hexc('C9CDD1')).xf(ch(T(0, 0, 0.11), Rx(-PI / 2)))]))
    bit = _m('bit', lambda: merge([cylinder(0.003, 0.11, 6, hexc('B8BEC4')).xf(ch(T(0, 0, 0.11), Rx(-PI / 2)))]))
    spin = Rz(t * 40) if on else np.eye(4)
    return [(body, np.eye(4)), (bit, spin)]

def drill_at(depth=0.0, on=False, t=0.0, back=0.0):
    """Perceuse posée sur la marque ; depth = enfoncement (m) ; back = recul."""
    sh = 0.0015 * math.sin(t * 90) if on else 0.0
    M = ch(T(HP[0] + sh, HP[1] + sh, HP[2] - depth + back), Ry(0.0))
    return [(m, ch(M, X)) for m, X in drill(on, t)]

def dust_fall(tv, t0, t1, fold_ok=True, seed=4):
    """Poussière qui sort du trou : dans la gouttière si fold_ok, sinon jusqu'au sol."""
    out = []; rng = np.random.default_rng(seed); n = int((t1 - t0) * 45) + 1
    jit = rng.uniform(-1, 1, (n, 3)); m = _m('dp', lambda: merge([sphere(0.0065, 5, 3, hexc('E8E2D4'), cast=False)]))
    floor = gutter_pt(1.0)[1] if fold_ok else 0.01
    for i in range(n):
        tb = t0 + i / 45; age = tv - tb
        if age < 0 or tb > t1: continue
        p = HP + np.array((jit[i, 0] * 0.008, -4.9 * age * age - 0.004, 0.006 + abs(jit[i, 2]) * 0.01 + 0.03 * age))
        if p[1] < floor: continue
        out.append((m, T(*p)))
    return out
