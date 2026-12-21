"""Décor : bouilloire électrique sur le plan de travail de la cuisine (set_cuisine), à gauche de l'évier.
Vue de dessus couvercle ouvert : le disque du haut montre « l'intérieur » (fond inox), avec des croûtes de calcaire
qui disparaissent (`scale_u`), un niveau de liquide (eau + vinaigre), un couvercle à charnière, un socle avec voyant.
Repère : comme set_cuisine (plan de travail y = TOP)."""
from assets import *
from set_cuisine import TOP
from set_ext import _seg

KX, KZ = -0.75, -0.72          # centre de la bouilloire (posée sur son socle)
R0, HK = 0.11, 0.26            # rayon, hauteur du corps
KY = TOP + 0.025               # bas du corps (au-dessus du socle)
TOPK = KY + HK                 # bord du haut
INNER = np.array((KX, TOPK, KZ))
_C = {}

def _body():
    if 'body' in _C: return _C['body']
    wh = hexc('EDEDED'); inn = hexc('4E555C')
    parts = [cylinder(R0, HK, 22, wh, cap=inn, r2=R0 * 0.86),
             box(0.035, 0.17, 0.05, hexc('2E2E33')).xf(T(0, 0.05, -R0 - 0.02)),                    # poignée
             box(0.035, 0.03, 0.08, hexc('2E2E33')).xf(T(0, 0.2, -R0 + 0.02)),
             box(0.035, 0.03, 0.08, hexc('2E2E33')).xf(T(0, 0.04, -R0 + 0.02)),
             _seg((0, HK - 0.06, R0 * 0.8), (0, HK - 0.005, R0 + 0.06), 0.022, wh),                 # bec
             box(0.06, 0.08, 0.01, hexc('9FD4F0'), emit=0.25, cast=False).xf(T(0.0, 0.06, R0 * 0.93 + 0.005))]   # fenêtre niveau
    _C['body'] = merge(parts); return _C['body']

def _base(on):
    k = ('base', on)
    if k in _C: return _C[k]
    parts = [cylinder(R0 + 0.025, 0.025, 22, hexc('2A2A2E')),
             box(0.02, 0.012, 0.012, hexc('FF5A3A') if on else hexc('5A2A22'), emit=0.95 if on else 0.0, cast=False).xf(T(0, 0.007, R0 + 0.022))]
    _C[k] = merge(parts); return _C[k]

def _lid():
    if 'lid' not in _C:
        _C['lid'] = merge([cylinder(R0 * 0.84, 0.014, 20, hexc('A9AEB3')).xf(T(0, 0, R0 * 0.84)),
                           box(0.05, 0.02, 0.03, hexc('2E2E33')).xf(T(0, 0.014, R0 * 1.4))])
    return _C['lid']

def lid_M(open_):
    """Charnière à l'arrière (côté poignée)."""
    return ch(T(KX, TOPK, KZ - R0 * 0.84), Rx(-2.5 * ease(open_)))

_RK = np.random.default_rng(31)
CRUST = [(r * math.cos(a), r * math.sin(a), s, th) for r, a, s, th in
         zip(_RK.uniform(0.0, 0.082, 46), _RK.uniform(0, 2 * PI, 46), _RK.uniform(0.010, 0.022, 46), _RK.uniform(0.05, 1.0, 46))]

def crust(scale_u=1.0):
    """Croûtes de calcaire sur le fond (vu de dessus) ; scale_u 1 = plein, 0 = propre. Chaque croûte part à son seuil."""
    out = []
    if 'cr' not in _C:
        _C['cr'] = [jitter(sphere(1, 6, 4, hexc(c), emit=0.25), 0.25, k) for k, c in enumerate(('F3EEDF', 'E6DFC8', 'FAF7EC', 'D9D1B8'))]
    for k, (x, z, s, th) in enumerate(CRUST):
        if th > scale_u: continue
        g = min(1.0, (scale_u - th) / 0.12 + 0.3)
        out.append((_C['cr'][k % 4], ch(T(KX + x, TOPK + 0.001, KZ + z), S(s * g, s * 0.45 * g, s * g))))
    return out

def liquid(level, col='CFE6F2'):
    """Liquide vu de dessus (disque légèrement bleu) ; level 0..1 (opacité visuelle)."""
    if level <= 0.02: return []
    k = ('liq', col)
    if k not in _C: _C[k] = cylinder(R0 * 0.87, 0.004, 22, hexc(col), emit=0.35, cast=False)
    return [(_C[k], T(KX, TOPK + 0.004 + 0.012 * level, KZ))]

def bubbles(tv, t0, t1, seed=5):
    """Petites bulles d'ébullition à la surface."""
    if not (t0 <= tv < t1): return []
    if 'bub' not in _C: _C['bub'] = sphere(1, 6, 4, hexc('FFFFFF'), emit=0.6)
    rng = np.random.default_rng(seed); out = []
    for k in range(28):
        ph = rng.uniform(0, 1); per = rng.uniform(0.35, 0.7); u = ((tv - t0) / per + ph) % 1.0
        r = rng.uniform(0, 0.08); a = rng.uniform(0, 2 * PI)
        out.append((_C['bub'], ch(T(KX + r * math.cos(a), TOPK + 0.02, KZ + r * math.sin(a)), S(0.006 + 0.012 * math.sin(PI * u)))))
    return out

def kettle(open_=1.0, on=False, scale_u=1.0, level=0.0, M=None, liq_col='CFE6F2'):
    """Items de la bouilloire. M : matrice du corps (None = posé sur le socle). Le socle reste en place."""
    items = [(_base(on), T(KX, TOP, KZ))]
    Mb = M if M is not None else T(KX, KY, KZ)
    items.append((_body(), Mb))
    if M is None:
        items.append((_lid(), lid_M(open_)))
        items += crust(scale_u)
        items += liquid(level, liq_col)
    return items

def flakes(tv, t0, t1, seed=8):
    """Paillettes de calcaire qui tombent avec l'eau vidée."""
    if 'fl' not in _C: _C['fl'] = sphere(1, 5, 3, hexc('F3EEDF'), emit=0.3)
    return []

def stream(a, b, col='DDEFF7', r=0.012):
    return [(_seg(a, b, r, hexc(col)), np.eye(4))]

def bottle(M):
    """Bouteille de vinaigre blanc (étiquette bleue, bouchon rouge)."""
    if 'vin' not in _C:
        _C['vin'] = merge([cylinder(0.05, 0.24, 12, hexc('F4F1E6'), emit=0.2), cylinder(0.051, 0.09, 12, hexc('2E64C8')).xf(T(0, 0.07, 0)),
                           cylinder(0.022, 0.06, 8, hexc('F4F1E6')).xf(T(0, 0.24, 0)), cylinder(0.024, 0.03, 8, hexc('E04A3A')).xf(T(0, 0.29, 0))])
    return [(_C['vin'], M)]

def sponge():
    if 'sp' not in _C:
        _C['sp'] = merge([box(0.09, 0.025, 0.06, hexc('FFD23F')), box(0.09, 0.012, 0.06, hexc('3FA34D')).xf(T(0, 0.025, 0))])
    return _C['sp']

def env_kettle(on=0.0):
    from set_cuisine import env_kitchen
    e = dict(env_kitchen())
    e['points'] = list(e['points']) + [((KX, TOPK + 0.25, KZ + 0.3), (1.0, 0.96, 0.9), 0.2, 0.8)]
    if on > 0: e['points'].append(((KX, TOP + 0.02, KZ + 0.2), (1.0, 0.4, 0.25), 0.4 * on, 0.4))
    return e
