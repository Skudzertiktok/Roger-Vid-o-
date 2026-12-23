"""Accessoires pour la vis foirée (mur du fond de la chambre, set_bed) : tasseau en bois vissé au mur, vis à tête cruciforme
abîmée (empreinte arrondie), tournevis, élastique large posé à plat sur la tête, bout de chiffon, copeaux de métal."""
from assets import *
from set_bed import ZW

HP = np.array((1.95, 1.35, ZW + 0.05 + 0.03))   # centre de la tête de vis (face avant du tasseau)
SL = 0.045                                       # longueur de la vis
_C = {}

def _m(k, f):
    if k not in _C: _C[k] = f()
    return _C[k]

def batten():
    """Tasseau en pin vissé au mur (devant le mur, 3 cm d'épaisseur), avec une deuxième vis saine pour comparer."""
    def f():
        wood = hexc('D9B37A')
        b = box(0.7, 0.07, 0.03, wood).xf(T(HP[0], HP[1] - 0.035, ZW + 0.05))
        grain = [box(0.68, 0.003, 0.001, wood * 0.86, base=False, cast=False).xf(T(HP[0], HP[1] - 0.025 + 0.014 * k, HP[2] + 0.0006)) for k in range(4)]
        m = merge([b] + grain); m.bias = -5.0
        return m
    return [(_m('batten', f), np.eye(4))]

def _head(stripped):
    steel = hexc('B9BEC4')
    parts = [cylinder(0.013, 0.004, 16, steel).xf(Rx(PI / 2))]
    dark = hexc('3A3C40')
    if stripped:
        parts.append(cylinder(0.0075, 0.0012, 12, dark, cast=False).xf(ch(T(0, 0, 0.0041), Rx(PI / 2))))
        parts += [box(0.016, 0.004, 0.0012, dark * 1.3, base=False, cast=False).xf(ch(T(0, 0, 0.0044), Rz(a))) for a in (0.2, 1.75)]
    else:
        parts += [box(0.017, 0.0028, 0.0012, dark, base=False, cast=False).xf(ch(T(0, 0, 0.0043), Rz(a))) for a in (0.0, PI / 2)]
    m = merge(parts); m.bias = 10.0
    return m

def screw(out=0.0, rot=0.0, stripped=True, at_=None):
    """Vis : out = sortie (0 = vissée à fond, 1 = sortie de SL), rot = angle (rad)."""
    base = T(*(HP if at_ is None else at_))
    M = ch(base, T(0, 0, out * SL), Rz(rot))
    out_ = [(_m('head%d' % stripped, lambda: _head(stripped)), M)]
    if out > 0.02:
        sh = _m('shank', lambda: merge([cylinder(0.004, SL, 8, hexc('A9AEB4')).xf(ch(T(0, 0, 0), Rx(-PI / 2)))] +
                                        [cylinder(0.0055, 0.0015, 8, hexc('C6CACF')).xf(ch(T(0, 0, -0.006 - 0.0045 * k), Rx(-PI / 2))) for k in range(8)]))
        out_.append((sh, M))
    return out_

def second_screw():
    return screw(0.0, 0.4, False, at_=(HP[0] - 0.25, HP[1], HP[2]))

def driver(M):
    """Tournevis, pointe à l'origine, axe le long de +z (manche derrière)."""
    m = _m('drv', lambda: merge([
        cylinder(0.0032, 0.12, 6, hexc('C9CDD1')).xf(ch(T(0, 0, 0.12), Rx(-PI / 2))),
        cylinder(0.007, 0.006, 4, hexc('C9CDD1'), r2=0.0032).xf(ch(T(0, 0, 0.006), Rx(-PI / 2))),
        cylinder(0.016, 0.1, 10, hexc('E8C21C')).xf(ch(T(0, 0, 0.22), Rx(-PI / 2))),
        cylinder(0.017, 0.02, 10, hexc('2B2D31')).xf(ch(T(0, 0, 0.145), Rx(-PI / 2))),
        cylinder(0.0165, 0.012, 10, hexc('2B2D31')).xf(ch(T(0, 0, 0.232), Rx(-PI / 2)))]))
    return [(m, M)]

def driver_at(press=1.0, rot=0.0, back=0.0, wob=0.0, t=0.0, lift=0.0):
    """Tournevis posé sur la tête ; back = recul (m), wob = ça patine (tremblement)."""
    sh = wob * 0.0025 * math.sin(t * 70)
    z = HP[2] + 0.0045 + 0.004 * (1 - press) + back + lift
    return driver(ch(T(HP[0] + sh, HP[1] + sh * 0.6, z), Rz(rot), Rx(0.03 * wob * math.sin(t * 40))))

def band(M=None, wrap=0.0, col='E2553A'):
    """Élastique large aplati (boucle), posé à plat sur la tête ; wrap = enfoncé dans l'empreinte (0..1)."""
    c = hexc(col)
    def f():
        L, w, th = 0.075, 0.016, 0.0025
        parts = [box(L, w, th, c, base=False, cast=False, cull=False).xf(T(0, 0, 0)),
                 box(L, w, th, c * 0.88, base=False, cast=False, cull=False).xf(T(0, 0, -th))]
        for s in (-1, 1):
            parts.append(cylinder(th, w, 8, c * 0.94).xf(ch(T(s * L / 2, -w / 2, -th / 2), )))
        m = merge(parts); m.bias = 18.0
        return m
    m = _m('band' + col, f)
    if M is None: M = T(HP[0], HP[1], HP[2] + 0.0068)
    return [(m, ch(M, Rz(0.35), S(1, 1, 1 - 0.5 * wrap)))]

def rag(M):
    m = _m('rag', lambda: merge([jitter(box(0.06, 0.05, 0.003, hexc('E9E4D8'), base=False, cull=False), 0.05, 2)]))
    return [(m, M)]

def shavings(u):
    """Petits copeaux brillants autour de la tête (la vis s'abîme)."""
    if u <= 0.02: return []
    m = _m('shv', lambda: merge([sphere(0.0014, 5, 3, hexc('E6EAEE'), emit=0.3, cast=False).xf(T(math.cos(a) * 0.016, math.sin(a) * 0.016, 0.002)) for a in np.linspace(0, 6, 9)]))
    return [(m, ch(T(*HP), S(u)))]

def imprint(M):
    """Empreinte de la croix marquée dans le caoutchouc (vue de face)."""
    m = _m('impr', lambda: merge([box(0.017, 0.0035, 0.0008, hexc('8E2A1C'), base=False, cast=False).xf(Rz(a)) for a in (0.2, 1.75)] +
                                 [cylinder(0.0065, 0.0008, 12, hexc('A8392A'), cast=False).xf(Rx(PI / 2))]))
    m.bias = 22.0
    return [(m, M)]
