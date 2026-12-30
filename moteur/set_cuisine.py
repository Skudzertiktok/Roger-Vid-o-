"""Décor : cuisine de Roger — évier sur meuble ouvrant (siphon, seau), four, plaque, lave-linge,
radiateur et tableau électrique (interrupteurs différentiels + disjoncteurs à manettes) sur le mur du fond.
Repère : mur du fond z = -1.05, mur gauche x = -3, sol y = 0."""
from assets import *
from set_ext import _seg

ZB = -1.05                      # mur du fond
TOP = 0.9                       # plan de travail
SX, SZ = 0.0, -0.66             # centre de l'évier
BY = 0.70                       # fond du bac
DRAIN = np.array((SX, BY, SZ))
OVEN_X = 1.15
PX, PY, PZ = -2.25, 1.55, ZB + 0.06     # tableau électrique (face avant ≈ PZ + 0.045)
WM_X = 2.3
_C = {}

def kitchen(dw=False, oven_open=False, wm=True):
    """dw=True : le caisson de gauche (x = -0.8) est remplacé par un lave-vaisselle (set_lv.py).
    oven_open=True : sans le caisson ni la porte du four (fournis par set_four.py, four ouvrable)."""
    key = ('set_dw' if dw else 'set') + ('_o' if oven_open else '') + ('' if wm else '_nowm')
    if key in _C: return _C[key]
    fl = quad_grid(-3, 3.2, -1.0, 3.2, 14, 9, hexc('BFB6A6'), layer=0, cast=False, amt=0.04, seed=41)
    c = fl.V[fl.F].mean(1); cx = ((c[:, 0] + 3) / 0.45).astype(int) + ((c[:, 2] + 1) / 0.45).astype(int)
    fl.C = fl.C * np.where(cx % 2 == 0, 1.0, 0.86)[:, None]
    kw = dict(cull=False, cast=False, layer=1)
    wl = merge([box(6.4, 3, 0.1, hexc('F1E6CF'), **kw).xf(T(0.1, 0, ZB)), box(0.1, 3, 4.4, hexc('E6DAC1'), **kw).xf(T(-3.0, 0, 1.1))])
    wl.layer = 1; wl.cast = False; wl.cull = False
    fai = merge([box(3.2, 0.6, 0.02, hexc('7FB7C9'), cast=False).xf(T(0.3, TOP, ZB + 0.06))] +
                [box(3.2, 0.008, 0.025, hexc('E8F2F5'), cast=False).xf(T(0.3, TOP + y, ZB + 0.065)) for y in (0.15, 0.3, 0.45)] +
                [box(0.008, 0.6, 0.025, hexc('E8F2F5'), cast=False).xf(T(-1.3 + 0.15 * k + 0.0, TOP, ZB + 0.065)) for k in range(22)])
    fai.layer = 1
    door = hexc('3F7F6E'); body = hexc('2F5F52'); wt = hexc('D9C39A')
    # caissons bas (sauf meuble sous évier, traité à part)
    cab = ([] if oven_open else [box(0.85, 0.86, 0.6, body).xf(T(OVEN_X, 0, -0.71))]) + [box(0.86, 0.1, 0.62, body).xf(T(0.0, 0, -0.71))]
    if dw:
        cab += [box(0.12, 0.86, 0.6, body).xf(T(-1.165, 0, -0.71)), box(0.12, 0.86, 0.6, body).xf(T(-0.435, 0, -0.71))]
    else:
        cab += [box(0.85, 0.86, 0.6, body).xf(T(-0.8, 0, -0.71)), box(0.4, 0.62, 0.02, door).xf(T(-1.0, 0.12, -0.4)), box(0.4, 0.62, 0.02, door).xf(T(-0.58, 0.12, -0.4))]
        for x in (-1.0, -0.58): cab.append(box(0.02, 0.12, 0.03, hexc('D0D0D0')).xf(T(x + 0.15, 0.55, -0.385)))
    # plan de travail troué pour le bac
    hw, hd = 0.33, 0.2
    wtop = [box(SX - hw + 1.25, 0.04, 0.64, wt).xf(T((SX - hw - 1.25) / 2, TOP - 0.04, -0.71)),
            box(1.65 - (SX + hw), 0.04, 0.64, wt).xf(T((SX + hw + 1.65) / 2, TOP - 0.04, -0.71)),
            box(2 * hw, 0.04, (SZ - hd) - (-1.03), wt).xf(T(SX, TOP - 0.04, ((SZ - hd) + (-1.03)) / 2)),
            box(2 * hw, 0.04, (-0.39) - (SZ + hd), wt).xf(T(SX, TOP - 0.04, ((-0.39) + (SZ + hd)) / 2))]
    steel = hexc('C7CDD2'); steel2 = hexc('A9B0B6')
    basin = [box(2 * hw, 0.02, 2 * hd, steel2).xf(T(SX, BY - 0.02, SZ)),
             box(2 * hw, TOP - BY, 0.01, steel, cull=False).xf(T(SX, BY, SZ - hd)), box(2 * hw, TOP - BY, 0.01, steel, cull=False).xf(T(SX, BY, SZ + hd)),
             box(0.01, TOP - BY, 2 * hd, steel, cull=False).xf(T(SX - hw, BY, SZ)), box(0.01, TOP - BY, 2 * hd, steel, cull=False).xf(T(SX + hw, BY, SZ)),
             cylinder(0.045, 0.005, 12, hexc('6F767C')).xf(T(SX, BY + 0.001, SZ)),
             cylinder(0.02, 0.005, 8, hexc('6F767C')).xf(ch(T(SX, TOP - 0.06, SZ - hd + 0.012), Rx(PI / 2)))]   # trop-plein
    tap = [cylinder(0.03, 0.06, 10, hexc('D8DCE0')).xf(T(SX, TOP, SZ - hd - 0.1)), cylinder(0.018, 0.3, 8, hexc('D8DCE0')).xf(T(SX, TOP + 0.05, SZ - hd - 0.1)),
           _seg((SX, TOP + 0.35, SZ - hd - 0.1), (SX, TOP + 0.33, SZ - 0.05), 0.018, hexc('D8DCE0')),
           box(0.12, 0.02, 0.025, hexc('D8DCE0')).xf(T(SX + 0.06, TOP + 0.1, SZ - hd - 0.1))]
    # intérieur du meuble sous évier
    inner = [box(0.7, 0.8, 0.02, hexc('1F2A26')).xf(T(SX, 0.08, -1.0)), box(0.7, 0.02, 0.6, hexc('3A3F3C')).xf(T(SX, 0.08, -0.71)),
             box(0.02, 0.8, 0.6, body).xf(T(SX - 0.36, 0.08, -0.71)), box(0.02, 0.8, 0.6, body).xf(T(SX + 0.36, 0.08, -0.71))]
    # four + plaque
    oven = ([] if oven_open else [box(0.66, 0.5, 0.02, hexc('202226')).xf(T(OVEN_X, 0.18, -0.4)), box(0.4, 0.025, 0.03, hexc('C9CDD1')).xf(T(OVEN_X, 0.62, -0.38))]) + \
           [box(0.66, 0.1, 0.02, hexc('C9CDD1')).xf(T(OVEN_X, 0.7, -0.4))]
    oven += [cylinder(0.022, 0.02, 10, hexc('3A3A3A')).xf(ch(T(OVEN_X - 0.2 + 0.13 * k, 0.75, -0.385), Rx(PI / 2))) for k in range(4)]
    hob = [box(0.6, 0.012, 0.5, hexc('1A1A1E')).xf(T(OVEN_X, TOP, -0.7))] + [cylinder(r, 0.004, 16, hexc('3A3A40')).xf(T(OVEN_X + dx, TOP + 0.012, -0.7 + dz))
                                                                              for dx, dz, r in ((-0.14, -0.12, 0.09), (0.14, -0.12, 0.07), (-0.14, 0.12, 0.07), (0.14, 0.12, 0.09))]
    # lave-linge
    wm_on = wm
    wm = [box(0.6, 0.85, 0.6, hexc('F7F7F7')).xf(T(WM_X, 0, -0.71)), cylinder(0.19, 0.02, 18, hexc('3A4A5A'), emit=0.2).xf(ch(T(WM_X, 0.42, -0.4), Rx(PI / 2))),
          cylinder(0.23, 0.02, 18, hexc('D0D0D0')).xf(ch(T(WM_X, 0.42, -0.405), Rx(PI / 2))), box(0.5, 0.08, 0.02, hexc('D6D6D6')).xf(T(WM_X, 0.72, -0.4))]
    # meubles hauts
    up = [box(1.0, 0.6, 0.34, body).xf(T(-0.8, 1.6, ZB + 0.22)), box(0.48, 0.56, 0.02, door).xf(T(-1.04, 1.62, ZB + 0.395)), box(0.48, 0.56, 0.02, door).xf(T(-0.56, 1.62, ZB + 0.395)),
          box(0.9, 0.6, 0.34, body).xf(T(OVEN_X, 1.6, ZB + 0.22)), box(0.86, 0.56, 0.02, door).xf(T(OVEN_X, 1.62, ZB + 0.395))]
    # radiateur sous le tableau
    rad = [box(0.07, 0.5, 0.08, hexc('F1F1EE')).xf(T(-2.25 - 0.36 + 0.09 * k, 0.2, ZB + 0.1)) for k in range(9)]
    # tableau électrique
    pan = [box(0.46, 0.64, 0.06, hexc('8E969E')).xf(T(PX, PY - 0.32, PZ)), box(0.4, 0.008, 0.02, hexc('BDBDBD')).xf(T(PX, PY + 0.01, PZ + 0.035)),
           box(0.4, 0.06, 0.012, hexc('6E767E')).xf(T(PX, PY + 0.2, PZ + 0.032)), box(0.4, 0.06, 0.012, hexc('6E767E')).xf(T(PX, PY - 0.12, PZ + 0.032))]
    # petite fenêtre au-dessus de l'évier (ciel d'hiver)
    win = [box(0.9, 0.7, 0.04, hexc('FFFFFF'), cast=False).xf(T(SX, 1.55, ZB + 0.06)), box(0.78, 0.58, 0.02, hexc('A9CFEA'), cast=False, emit=0.75).xf(T(SX, 1.61, ZB + 0.085)),
           box(0.78, 0.12, 0.02, hexc('F5F8FB'), cast=False, emit=0.85).xf(T(SX, 1.61, ZB + 0.088))]
    st = [(fl, np.eye(4)), (wl, np.eye(4)), (fai, np.eye(4)), (merge(cab), np.eye(4)), (merge(wtop), np.eye(4)), (merge(basin), np.eye(4)),
          (merge(tap), np.eye(4)), (merge(inner), np.eye(4)), (merge(oven), np.eye(4)), (merge(hob), np.eye(4))] + ([(merge(wm), np.eye(4))] if wm_on else []) + [
          (merge(up), np.eye(4)), (merge(rad), np.eye(4)), (merge(pan), np.eye(4)), (merge(win), np.eye(4))]
    _C[key] = st; return st

def sink_doors(open_=0.0):
    """Portes du meuble sous évier, 0 fermées, 1 ouvertes (charnières sur les côtés)."""
    if 'door' not in _C:
        _C['door'] = merge([box(0.34, 0.68, 0.02, hexc('3F7F6E')).xf(T(0.17, 0, 0)), box(0.02, 0.12, 0.03, hexc('D0D0D0')).xf(T(0.3, 0.42, 0.02))])
    a = 1.75 * ease(open_); d = _C['door']
    return [(d, ch(T(SX - 0.35, 0.12, -0.39), Ry(-a))), (d, ch(T(SX + 0.35, 0.12, -0.39), Ry(PI + a), T(0, 0, -0.02)))]

def water(level, dirty=1.0):
    """Eau stagnante dans le bac : level 0 (vide) .. 1 (pleine à 15 cm)."""
    if level <= 0.01: return []
    col = lerp(hexc('9FC6DA'), hexc('8C8B6A'), dirty)
    m = box(0.64, 0.004, 0.38, col, emit=0.15, cast=False)
    return [(m, T(SX, BY + 0.15 * level, SZ))]

def grease_film(u):
    """Pastilles de gras à la surface de l'eau."""
    if u <= 0.01: return []
    if 'gr' not in _C:
        rng = np.random.default_rng(5)
        _C['gr'] = [(sphere(1, 6, 4, hexc('E9DFA8'), cast=False), rng.uniform(-0.27, 0.27), rng.uniform(-0.15, 0.15), rng.uniform(0.02, 0.05)) for _ in range(14)]
    return [(m, ch(T(SX + x, BY + 0.152, SZ + z), S(r * u, 0.004, r * u))) for m, x, z, r in _C['gr']]

def siphon(drop=0.0, clog=1.0):
    """Siphon-bouteille sous la bonde ; `drop` le fait descendre (démonté) ; bouchon de gras dedans si clog."""
    if 'sip' not in _C:
        g = hexc('E8E8E4')
        _C['sip_fix'] = merge([cylinder(0.022, BY - 0.52, 10, g).xf(T(SX, 0.52, SZ)),
                               _seg((SX + 0.08, 0.42, SZ), (SX + 0.08, 0.42, -0.99), 0.022, g)])
        _C['sip'] = merge([cylinder(0.06, 0.2, 14, g).xf(T(SX, 0.3, SZ)), cylinder(0.065, 0.04, 14, hexc('D2D2CC')).xf(T(SX, 0.28, SZ)),
                           cylinder(0.064, 0.03, 14, hexc('D2D2CC')).xf(T(SX, 0.47, SZ)),
                           _seg((SX + 0.05, 0.42, SZ), (SX + 0.08, 0.42, SZ), 0.022, g)])
        _C['clog'] = jitter(sphere(1, 8, 6, hexc('B8A67A')), 0.1, 4)
    out = [(_C['sip_fix'], np.eye(4)), (_C['sip'], T(0, -0.16 * ease(drop), 0.12 * ease(drop)))]
    if clog > 0.02 and drop > 0.3:
        out.append((_C['clog'], ch(T(SX, 0.32 - 0.16 * ease(drop), SZ + 0.12 * ease(drop)), S(0.045 * clog))))
    return out

def bucket(at_=(SX, 0.09, SZ)):
    if 'bk' not in _C:
        _C['bk'] = merge([cylinder(0.13, 0.2, 16, hexc('E2533D'), r2=0.15), cylinder(0.12, 0.005, 14, hexc('6E6A55')).xf(T(0, 0.12, 0))])
    return [(_C['bk'], T(*at_))]

def plunger():
    if 'pl' not in _C:
        _C['pl'] = merge([cylinder(0.08, 0.06, 14, hexc('D93A30'), r2=0.05), cylinder(0.015, 0.5, 8, hexc('B98557')).xf(T(0, 0.05, 0))])
    return _C['pl']

def kettle():
    if 'ke' not in _C:
        _C['ke'] = merge([cylinder(0.09, 0.2, 14, hexc('E9E9E9'), r2=0.07), box(0.03, 0.12, 0.12, hexc('3A3A3A')).xf(T(0, 0.12, -0.08)),
                          _seg((0, 0.06, 0.07), (0, 0.15, 0.16), 0.015, hexc('E9E9E9'))])
    return _C['ke']

def pan_grease():
    if 'pg' not in _C:
        _C['pg'] = merge([cylinder(0.16, 0.05, 16, hexc('B8433A')), cylinder(0.14, 0.004, 14, hexc('F2D65A'), emit=0.5).xf(T(0, 0.045, 0)),
                          _seg((0.16, 0.03, 0), (0.42, 0.06, 0), 0.016, hexc('3A2A20'))])
    return _C['pg']

def trash():
    if 'tr' not in _C:
        _C['tr'] = merge([cylinder(0.16, 0.45, 14, hexc('9AA3AA')), cylinder(0.165, 0.03, 14, hexc('7B848B')).xf(T(0, 0.45, 0))])
    return _C['tr']

def paper():
    if 'pa' not in _C: _C['pa'] = jitter(sphere(1, 7, 5, hexc('FAFAF2')), 0.15, 2)
    return _C['pa']

# ---------------------------------------------------------------- tableau électrique
# rangée 1 (haut) : différentiel 30 mA (D1) + 4 disjoncteurs ; rangée 2 : D2 + 4 disjoncteurs.
ROWS = (PY + 0.13, PY - 0.19)
def mod_x(k):
    """k = 0 : différentiel (double largeur), 1..4 : disjoncteurs."""
    return PX - 0.15 + (0.0 if k == 0 else 0.045 + 0.047 * k)

def breaker_pos(row, k):
    return np.array((mod_x(k), ROWS[row], PZ + 0.06))

def panel(levers):
    """levers : dict {(row, k): u} avec u = 1 levé (en service), 0 baissé (déclenché). Défaut : tout levé."""
    if 'mods' not in _C:
        _C['dif'] = merge([box(0.088, 0.16, 0.05, hexc('FAFAFA')).xf(T(0, -0.08, 0)), box(0.03, 0.02, 0.012, hexc('2E64C8')).xf(T(0.022, -0.06, 0.03)),
                           box(0.05, 0.02, 0.006, hexc('E8B400')).xf(T(-0.012, 0.045, 0.027))])
        _C['brk'] = merge([box(0.043, 0.16, 0.05, hexc('FAFAFA')).xf(T(0, -0.08, 0)), box(0.03, 0.012, 0.006, hexc('E04A3A')).xf(T(0, 0.05, 0.027))])
        _C['lev_d'] = box(0.05, 0.05, 0.03, hexc('2E64C8'), base=False)
        _C['lev_b'] = box(0.026, 0.05, 0.03, hexc('2B2B2B'), base=False)
        _C['mods'] = True
    out = []
    for row, y in enumerate(ROWS):
        for k in range(5):
            x = mod_x(k); u = levers.get((row, k), 1.0)
            out.append((_C['dif'] if k == 0 else _C['brk'], T(x, y, PZ + 0.03)))
            lv = _C['lev_d'] if k == 0 else _C['lev_b']
            out.append((lv, T(x, y + 0.03 * (2 * u - 1), PZ + 0.07)))
    return out

ENV_KITCHEN = dict(bg=(0.1, 0.1, 0.12), sun=(0.3, 0.8, 0.6), sun_col=(0.52, 0.5, 0.48), sky_amb=(0.62, 0.62, 0.66), gnd_amb=(0.36, 0.34, 0.32),
                   points=[((0.0, 2.4, 0.6), (1.0, 0.9, 0.72), 1.0, 2.6)], shadow=0.3, shadow_col=(0.12, 0.1, 0.1), shadow_box=(-2.95, 3.1, -1.0, 3.2))

def env_kitchen(dark=0.0, oven=0.0):
    e = dict(ENV_KITCHEN)
    k = 1.0 - 0.75 * dark
    e['sun_col'] = tuple(np.array(ENV_KITCHEN['sun_col']) * k); e['sky_amb'] = tuple(np.array(ENV_KITCHEN['sky_amb']) * (1 - 0.6 * dark))
    e['points'] = [((0.0, 2.4, 0.6), (1.0, 0.9, 0.72), 1.0 * (1 - dark), 2.6), ((OVEN_X, 0.45, -0.1), (1.0, 0.55, 0.25), 0.9 * oven, 1.2)]
    return e

def oven_glow(u):
    if u <= 0.01: return []
    return [(box(0.6, 0.44, 0.005, hexc('FF8A3A'), emit=0.9 * u, cast=False), T(OVEN_X, 0.21, -0.385))]
