"""Four ouvrable dans la cuisine (set_cuisine, kitchen(oven_open=True)) : caisson, cavité émaillée, saletés brûlées, pâte de
bicarbonate, mousse de vinaigre, résistance du haut, porte qui bascule, grilles (sales/propres), bol + cuillère, boîte de bicarbonate,
vaporisateur de vinaigre, éponge, bombe de décapant."""
from assets import *
from set_cuisine import OVEN_X, TOP

FZ = -0.40                       # face avant du four
CX0, CX1 = OVEN_X - 0.27, OVEN_X + 0.27
CY0, CY1 = 0.22, 0.64
CZ0, CZ1 = -0.88, -0.42          # fond .. ouverture
ENAMEL = hexc('2B2D33')
_C = {}

def _m(k, f):
    if k not in _C: _C[k] = f()
    return _C[k]

def shell():
    def f():
        body = hexc('2F5F52'); kw = dict(cull=False)
        p = [box(0.08, 0.86, 0.6, body).xf(T(OVEN_X - 0.385, 0, -0.71)), box(0.08, 0.86, 0.6, body).xf(T(OVEN_X + 0.385, 0, -0.71)),
             box(0.85, CY0, 0.6, body).xf(T(OVEN_X, 0, -0.71)), box(0.85, 0.86 - CY1, 0.6, body).xf(T(OVEN_X, CY1, -0.71)),
             box(0.7, 0.08, 0.02, hexc('C9CDD1')).xf(T(OVEN_X, CY1 + 0.0, FZ + 0.005))]
        cav = [box(0.56, CY1 - CY0, 0.01, ENAMEL, **kw).xf(T(OVEN_X, CY0, CZ0)),
               box(0.01, CY1 - CY0, CZ1 - CZ0, ENAMEL * 0.85, **kw).xf(T(CX0, CY0, (CZ0 + CZ1) / 2)),
               box(0.01, CY1 - CY0, CZ1 - CZ0, ENAMEL * 0.85, **kw).xf(T(CX1, CY0, (CZ0 + CZ1) / 2)),
               box(0.56, 0.01, CZ1 - CZ0, ENAMEL * 0.75, **kw).xf(T(OVEN_X, CY0, (CZ0 + CZ1) / 2)),
               box(0.56, 0.01, CZ1 - CZ0, ENAMEL * 0.9, **kw).xf(T(OVEN_X, CY1 - 0.01, (CZ0 + CZ1) / 2))]
        cav += [box(0.012, 0.012, CZ1 - CZ0 - 0.04, hexc('6A6E75')).xf(T(x, y, (CZ0 + CZ1) / 2)) for x in (CX0 + 0.01, CX1 - 0.01) for y in (0.33, 0.45)]
        lamp = [box(0.05, 0.05, 0.01, hexc('FFF3C0'), emit=0.8).xf(T(CX1 - 0.04, CY1 - 0.08, CZ0 + 0.01))]
        return merge(p), merge(cav), merge(lamp)
    a, b, c = _m('shell', f)
    return [(a, np.eye(4)), (b, np.eye(4)), (c, np.eye(4))]

def heater(glow=0.0):
    """Résistance du haut (zigzag) ; glow 0..1 (rouge)."""
    col = lerp(hexc('5A5A5E'), hexc('FF4A2A'), glow)
    m = merge([box(0.46, 0.012, 0.012, col, emit=0.9 * glow).xf(T(OVEN_X, CY1 - 0.03, CZ0 + 0.06 + 0.07 * k)) for k in range(5)] +
              [box(0.012, 0.012, 0.07, col, emit=0.9 * glow).xf(T(OVEN_X + (0.23 if k % 2 == 0 else -0.23), CY1 - 0.03, CZ0 + 0.095 + 0.07 * k)) for k in range(4)])
    return [(m, np.eye(4))]

def _spots():
    if 'spots' not in _C:
        rng = np.random.default_rng(7); sp = []
        for k in range(15):    # fond
            sp.append(('b', rng.uniform(CX0 + 0.06, CX1 - 0.06), rng.uniform(CY0 + 0.05, CY1 - 0.08), CZ0 + 0.008, rng.uniform(0.045, 0.085)))
        for k in range(9):    # sole
            sp.append(('f', rng.uniform(CX0 + 0.06, CX1 - 0.06), CY0 + 0.008, rng.uniform(CZ0 + 0.06, CZ1 - 0.06), rng.uniform(0.05, 0.09)))
        for k in range(8):    # côtés
            s = CX0 + 0.008 if k % 2 == 0 else CX1 - 0.008
            sp.append(('s', s, rng.uniform(CY0 + 0.05, CY1 - 0.08), rng.uniform(CZ0 + 0.06, CZ1 - 0.06), rng.uniform(0.03, 0.06)))
        _C['spots'] = sp
    return _C['spots']

def _sp_M(kind, x, y, z, r, flat=0.25, grow=1.0):
    if kind == 'b': return ch(T(x, y, z), S(r * grow, r * grow, r * flat))
    if kind == 'f': return ch(T(x, y, z), S(r * grow, r * flat, r * grow))
    return ch(T(x, y, z), S(r * flat, r * grow, r * grow))

def dirt(u=1.0, upto=1.0):
    """Saletés brûlées ; u = 0 (propre) .. 1 ; upto = part des taches encore là (essuyage progressif)."""
    if u <= 0.02: return []
    m = _m('dirt', lambda: jitter(sphere(1, 8, 5, hexc('24160A')), 0.2, 2))
    sp = _spots(); n = int(round(len(sp) * upto))
    return [(m, _sp_M(*s, grow=u)) for s in sp[:n]]

def paste(u=1.0, aged=0.0, upto=1.0, white=False):
    """Pâte de bicarbonate posée sur les taches (u = part couverte) ; aged = brunie par le gras ; white = traces blanches seules."""
    col = lerp(hexc('F4F1E8'), hexc('B79A6A'), aged)
    m = _m('paste%.1f' % aged, lambda: jitter(sphere(1, 8, 5, col), 0.06, 4))
    sp = _spots(); n = int(round(len(sp) * u)); out = []
    for i, s in enumerate(sp[:n]):
        if i >= len(sp) * upto: break
        sc = 0.55 if white else 1.12
        out.append((m, _sp_M(*s, flat=0.32 if not white else 0.12, grow=sc)))
    return out

def foam(tv, t0, u=1.0):
    """Mousse de vinaigre qui pétille sur les traces blanches."""
    if u <= 0.02: return []
    m = _m('foam', lambda: merge([sphere(1, 6, 4, hexc('FFFFFF'), emit=0.25)]))
    out = []
    for i, s in enumerate(_spots()):
        for k in range(3):
            ph = i * 1.7 + k * 2.1; r = s[4] * 0.32 * u * (0.7 + 0.3 * math.sin((tv - t0) * 9 + ph))
            o = np.array((math.cos(ph), math.sin(ph * 1.3), math.sin(ph))) * s[4] * 0.4
            if s[0] == 'b': o[2] = 0.01
            elif s[0] == 'f': o[1] = 0.01
            else: o[0] = 0.01 if s[1] < OVEN_X else -0.01
            out.append((m, ch(T(s[1] + o[0], s[2] + o[1], s[3] + o[2]), S(r))))
    return out

def door(open_=0.0, glow=0.0):
    """Porte vitrée qui bascule vers l'avant (charnière en bas)."""
    m = _m('door', lambda: merge([box(0.66, 0.44, 0.03, hexc('1C1E22')).xf(T(0, 0, 0.015)), box(0.5, 0.28, 0.005, hexc('3A3F48'), emit=0.15).xf(T(0, 0.08, 0.032)),
                                   box(0.4, 0.025, 0.03, hexc('C9CDD1')).xf(T(0, 0.38, 0.05)),
                                   box(0.03, 0.025, 0.03, hexc('C9CDD1')).xf(T(-0.17, 0.38, 0.03)), box(0.03, 0.025, 0.03, hexc('C9CDD1')).xf(T(0.17, 0.38, 0.03))]))
    a = (PI / 2) * ease(open_)
    out = [(m, ch(T(OVEN_X, CY0 - 0.02, FZ), Rx(a)))]
    if glow > 0.01:
        out.append((box(0.5, 0.28, 0.004, hexc('FF8A3A'), emit=0.9 * glow, cast=False), ch(T(OVEN_X, CY0 - 0.02, FZ), Rx(a), T(0, 0.08, 0.036))))
    return out

def rack(clean=0.0, M=None):
    """Grille du four ; clean 0 (brune, grasse) .. 1 (brillante)."""
    k = 'rack%.1f' % round(clean, 1)
    def f():
        col = lerp(hexc('4A3320'), hexc('D9DEE3'), clean)
        bars = [box(0.52, 0.008, 0.008, col).xf(T(0, 0, -0.2 + 0.4 * i / 9)) for i in range(10)]
        fr = [box(0.54, 0.01, 0.012, col).xf(T(0, 0, z)) for z in (-0.21, 0.21)] + [box(0.012, 0.01, 0.43, col).xf(T(x, 0, 0)) for x in (-0.27, 0.27)]
        return merge(bars + fr)
    m = _m(k, f)
    if M is None: M = T(OVEN_X, 0.452, (CZ0 + CZ1) / 2)
    return [(m, M)]

def bowl(fill=0.0, mixed=0.0, water=0.0):
    """Bol sur le plan de travail : poudre (fill), eau, puis pâte (mixed)."""
    out = [(_m('bowl', lambda: merge([cylinder(0.09, 0.07, 16, hexc('E9F0F4'), r2=0.12), cylinder(0.06, 0.008, 14, hexc('C9D4DA')).xf(T(0, 0.001, 0))])),
            T(OVEN_X - 0.05, TOP + 0.012, -0.62))]
    if fill > 0.02:
        col = lerp(hexc('FAFAFA'), hexc('EEEAE0'), mixed)
        pile = _m('pile', lambda: jitter(sphere(1, 10, 5, hexc('FAFAFA')), 0.03, 6))
        pst = _m('pst', lambda: jitter(sphere(1, 10, 5, hexc('EEEAE0')), 0.05, 6))
        m = pst if mixed > 0.5 else pile
        out.append((m, ch(T(OVEN_X - 0.05, TOP + 0.05, -0.62), S(0.085 * fill, (0.035 if mixed > 0.5 else 0.045) * fill, 0.085 * fill))))
    if water > 0.02 and mixed < 0.5:
        out.append((box(0.15, 0.003, 0.15, hexc('9FC6DA'), emit=0.2, cast=False), T(OVEN_X - 0.05, TOP + 0.04 + 0.01 * water, -0.62)))
    return out

def spoon(M):
    return [(_m('spoon', lambda: merge([box(0.016, 0.2, 0.01, hexc('C9CDD1')).xf(T(0, 0.02, 0)), sphere(0.025, 8, 4, hexc('C9CDD1')).xf(S(1, 0.4, 1.3))])), M)]

def bicarb_box(M):
    return [(_m('bic', lambda: merge([box(0.11, 0.16, 0.06, hexc('F5F5F5')), box(0.112, 0.06, 0.062, hexc('2F6FB5')).xf(T(0, 0.06, 0)),
                                       box(0.08, 0.02, 0.063, hexc('E8402F')).xf(T(0, 0.12, 0))])), M)]

def vinegar(M):
    """Vaporisateur de vinaigre blanc."""
    return [(_m('vin', lambda: merge([cylinder(0.04, 0.17, 12, hexc('EAF4F8'), emit=0.1), cylinder(0.042, 0.06, 12, hexc('7FC4E8')).xf(T(0, 0.05, 0)),
                                       cylinder(0.018, 0.04, 8, hexc('FFFFFF')).xf(T(0, 0.17, 0)), box(0.03, 0.035, 0.07, hexc('2F6FB5')).xf(T(0, 0.2, 0.02))])), M)]

def sponge(M):
    return [(_m('spg', lambda: merge([box(0.1, 0.03, 0.065, hexc('F4D03F')), box(0.1, 0.012, 0.065, hexc('2E8B57')).xf(T(0, 0.03, 0))])), M)]

def decap(M):
    """Bombe de décapant (à ranger)."""
    return [(_m('dec', lambda: merge([cylinder(0.04, 0.2, 12, hexc('D93A30')), cylinder(0.03, 0.03, 10, hexc('F2F2F2')).xf(T(0, 0.2, 0)),
                                       box(0.06, 0.05, 0.081, hexc('F2C200')).xf(T(0, 0.08, 0))])), M)]
