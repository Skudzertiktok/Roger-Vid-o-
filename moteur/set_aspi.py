"""Aspirateur traîneau dans le salon (set_tv) : corps rouge à capot ouvrant, sac (gonflé de poussière fine), filtre moteur (mousse) et
filtre de sortie (plissé), flexible, tube, brosse (rouleau à cheveux enroulés), miettes sur le tapis, poubelle, ciseaux, bille,
manche à balai, bouchon de poussière, filtre qui sèche sur un torchon."""
from assets import *

VB = np.array((0.95, 0.0, 0.0))      # corps : centre au sol
BR = np.array((0.05, 0.0, 0.1))      # brosse au sol (usage normal)
HD = BR + np.array((0.32, 0.78, 0.04))   # poignée en haut du tube
NOZ = VB + np.array((-0.2, 0.13, 0.0))   # entrée du flexible sur le corps
RED = hexc('D63A3A'); DRED = hexc('9E2525'); GREY = hexc('B7BCC2'); BLK = hexc('25272B')
_C = {}

def _m(k, f, bias=0.0):
    if k not in _C:
        m = f()
        if bias: m.bias = bias
        _C[k] = m
    return _C[k]

def align(p0, p1):
    """Matrice qui envoie l'axe y (0..1) sur le segment p0 -> p1."""
    p0 = np.asarray(p0, float); p1 = np.asarray(p1, float); d = p1 - p0; L = np.linalg.norm(d); y = d / L
    a = np.array((0, 0, 1.0)) if abs(y[2]) < 0.9 else np.array((1.0, 0, 0))
    x = np.cross(y, a); x /= np.linalg.norm(x); z = np.cross(x, y)
    M = np.eye(4); M[:3, 0] = x; M[:3, 1] = y * L; M[:3, 2] = z; M[:3, 3] = p0
    return M

def rod(p0, p1, r, col, key, seg=8):
    m = _m('rod' + key, lambda: merge([cylinder(r, 1.0, seg, col)]))
    return [(m, align(p0, p1))]

# ---------------------------------------------------------------- corps
def body(lid=0.0, at_=None, yaw=0.0):
    """Corps du traîneau ; lid = ouverture du capot (0..1). Retourne items."""
    P = VB if at_ is None else np.asarray(at_)
    M0 = ch(T(*P), Ry(yaw))
    shell = _m('shell', lambda: merge([
        box(0.42, 0.06, 0.3, DRED).xf(T(0, 0.04, 0)),
        box(0.4, 0.12, 0.02, RED).xf(T(0.0, 0.1, 0.13)), box(0.4, 0.12, 0.02, RED).xf(T(0.0, 0.1, -0.13)),
        box(0.02, 0.12, 0.28, RED).xf(T(-0.19, 0.1, 0)), box(0.02, 0.12, 0.28, RED).xf(T(0.19, 0.1, 0)),
        box(0.38, 0.01, 0.26, hexc('3A3C40')).xf(T(0.0, 0.1, 0)), box(0.012, 0.12, 0.26, hexc('3A3C40')).xf(T(0.06, 0.1, 0)),
        cylinder(0.07, 0.04, 14, BLK).xf(ch(T(0.13, 0.07, 0.15), Rx(PI / 2))), cylinder(0.07, 0.04, 14, BLK).xf(ch(T(0.13, 0.07, -0.19), Rx(PI / 2))),
        cylinder(0.035, 0.05, 10, BLK).xf(ch(T(-0.2, 0.13, 0), Rz(PI / 2))),
        box(0.02, 0.06, 0.14, hexc('3A3C40')).xf(T(0.2, 0.1, 0)),          # grille de sortie (filtre de sortie derrière)
        box(0.06, 0.012, 0.03, hexc('F2C94C')).xf(T(0.12, 0.22, 0.135))]))
    lidm = _m('lid', lambda: merge([box(0.3, 0.05, 0.27, RED * 1.08).xf(T(0.15, 0, 0)), box(0.06, 0.02, 0.08, BLK).xf(T(0.08, 0.05, 0))]))
    out = [(shell, M0), (lidm, ch(M0, T(-0.2, 0.22, 0), Rz(1.6 * ease(lid))))]
    return out

def bag(fill=1.0, at_=None, M=None, clog=1.0):
    """Sac papier dans le corps (gonflé) ; clog = pellicule grise de poussière fine."""
    col = lerp(hexc('EDE6D3'), hexc('A69D8C'), clog)
    k = 'bag%.1f' % round(clog, 1)
    m = _m(k, lambda: merge([jitter(box(0.2, 0.11, 0.22, col), 0.06, 4), box(0.012, 0.09, 0.12, hexc('F2C94C')).xf(T(-0.1, 0.005, 0))]))
    if M is None: M = ch(T(*(VB if at_ is None else at_)), T(-0.07, 0.105, 0))
    return [(m, ch(M, S(1, 0.6 + 0.4 * fill, 1)))]

def motor_filter(dirty=1.0, M=None):
    col = lerp(hexc('F3F1EA'), hexc('6F6A60'), dirty)
    k = 'mf%.1f' % round(dirty, 1)
    m = _m(k, lambda: merge([box(0.12, 0.012, 0.14, col)]))
    if M is None: M = T(VB[0] + 0.13, VB[1] + 0.165, VB[2])
    return [(m, M)]

def exit_filter(dirty=1.0, M=None):
    """Filtre plissé de sortie (posé à plat, plis selon x)."""
    col = lerp(hexc('F6F6F2'), hexc('7A756C'), dirty)
    k = 'ef%.1f' % round(dirty, 1)
    def f():
        parts = [box(0.16, 0.012, 0.12, hexc('3A3C40'))]
        parts += [box(0.007, 0.02, 0.105, col * (0.92 + 0.08 * (k2 % 2))).xf(T(-0.068 + 0.017 * k2, 0.012, 0)) for k2 in range(9)]
        return merge(parts)
    m = _m(k, f)
    if M is None: M = T(VB[0] + 0.27, VB[1] + 0.06, VB[2])
    return [(m, M)]

# ---------------------------------------------------------------- flexible, tube, brosse
def brush_head(M, hair=1.0, spin=0.0, up=False):
    """Brosse ; M = repère (centre au sol) ; up = retournée (rouleau visible)."""
    shell = _m('bh', lambda: merge([box(0.3, 0.05, 0.1, hexc('3A3C40')), box(0.3, 0.012, 0.1, hexc('5A5D62')).xf(T(0, 0.05, 0)),
                                     cylinder(0.022, 0.06, 10, hexc('3A3C40')).xf(ch(T(0, 0.05, -0.0), Rx(-0.5)))]))
    out = [(shell, M if not up else ch(M, T(0, 0.06, 0), Rz(PI)))]
    if up:
        roll = _m('roll', lambda: merge([cylinder(0.022, 0.26, 10, hexc('E2553A')).xf(ch(T(-0.13, 0, 0), Rz(-PI / 2)))] +
                                        [box(0.004, 0.05, 0.004, hexc('2B2D31')).xf(ch(T(-0.12 + 0.03 * k, 0, 0), Rx(0.5 * k))) for k in range(9)]))
        Mr = ch(M, T(0, 0.065, 0), Rx(spin))
        out.append((roll, Mr))
        if hair > 0.05:
            hm = _m('hair', lambda: merge([cylinder(0.031, 0.022, 10, hexc('3B2618')).xf(ch(T(-0.12 + 0.04 * k, 0, 0), Rz(-PI / 2))) for k in range(7)] +
                                          [box(0.09, 0.005, 0.005, hexc('4A3020')).xf(ch(T(-0.1 + 0.05 * k, 0.03, 0.012), Rz(0.25 * k - 0.4))) for k in range(5)]))
            out.append((hm, ch(Mr, S(1, hair, hair))))
    return out

def hose_pts(p0, p1, sag=0.25, n=9):
    pts = []
    for i in range(n + 1):
        u = i / n; p = p0 + (p1 - p0) * u; p = p.copy(); p[1] -= sag * 4 * u * (1 - u); p[1] = max(p[1], 0.03); pts.append(p)
    return pts

def assembly(brush_at=None, run=0.0):
    """Corps + flexible + tube + brosse en position d'aspiration ; run = va-et-vient de la brosse."""
    b = (BR if brush_at is None else np.asarray(brush_at)) + np.array((0, 0, 0.12 * math.sin(run)))
    hd = b + (HD - BR)
    out = brush_head(T(*b))
    out += rod(b + np.array((0, 0.06, 0)), hd, 0.016, GREY, 'tube')
    out += [(_m('grip', lambda: merge([box(0.05, 0.14, 0.05, BLK)])), ch(T(*hd), Rz(-0.4)))]
    pts = hose_pts(hd + np.array((0.03, 0.02, 0)), NOZ, 0.45)
    for i in range(len(pts) - 1): out += rod(pts[i], pts[i + 1], 0.022, hexc('4A4D52'), 'hose', 7)
    return out

# ---------------------------------------------------------------- miettes, accessoires
def crumbs(left=1.0, tv=0.0, suck_t=None, at_=None):
    """Miettes sur le tapis devant la brosse ; si suck_t, elles filent vers la brosse."""
    rng = np.random.default_rng(5); out = []
    m = _m('crumb', lambda: merge([box(0.02, 0.012, 0.016, hexc('F2C060'))]))
    c = BR + np.array((0.0, 0.004, 0.22)) if at_ is None else np.asarray(at_)
    for i in range(26):
        p = c + np.array((rng.uniform(-0.2, 0.2), 0, rng.uniform(-0.12, 0.12)))
        if suck_t is not None:
            age = tv - suck_t - i * 0.02
            if age > 0:
                u = min(1.0, age / 0.25)
                p = lerp(p, BR + np.array((0, 0.03, 0.0)), u * u)
                if u >= 1.0: continue
        elif i / 26 > left: continue
        out.append((m, ch(T(*p), Ry(i * 1.3))))
    return out

def dust_cloud(tv, t0, t1, src, seed=2, n=40):
    """Poussière qui tombe (filtre tapoté)."""
    out = []; rng = np.random.default_rng(seed)
    m = _m('dpart', lambda: merge([sphere(0.006, 5, 3, hexc('8E887C'), cast=False)]))
    for i in range(n):
        tb = t0 + (t1 - t0) * i / n; age = tv - tb
        if age < 0 or age > 0.6: continue
        j = rng.uniform(-1, 1, 3)
        p = np.asarray(src) + np.array((j[0] * 0.06, -1.6 * age - 2 * age * age, j[2] * 0.05))
        out.append((m, T(*p)))
    return out

def trash(at_):
    return [(_m('trash', lambda: merge([cylinder(0.14, 0.34, 14, hexc('5E8F6A'), r2=0.16), cylinder(0.12, 0.01, 14, hexc('2B2D31')).xf(T(0, 0.33, 0))])), T(*at_))]

def scissors(M, open_=0.5):
    bl = _m('blade', lambda: merge([box(0.11, 0.004, 0.012, hexc('C9CDD1')).xf(T(0.055, 0, 0)), cylinder(0.018, 0.006, 10, hexc('E2553A')).xf(T(-0.02, -0.003, 0))]))
    return [(bl, ch(M, Ry(0.25 * open_))), (bl, ch(M, T(0, 0.006, 0), Ry(-0.25 * open_)))]

def marble(p):
    return [(_m('marble', lambda: merge([sphere(0.022, 10, 6, hexc('4FA3E8'), emit=0.3)])), T(*p))]

def plug(p, u=1.0):
    return [(_m('plug', lambda: merge([jitter(sphere(0.016, 8, 5, hexc('7D776B')), 0.15, 3)])), ch(T(*p), S(u)))]

def towel_flat(at_):
    return [(_m('towel', lambda: merge([box(0.34, 0.004, 0.24, hexc('7DB6E0'), cast=False)]), -10.0), T(*at_))]
