"""Décor : toilettes de Roger — cuvette, réservoir en coupe (eau, flotteur, trop-plein, clapet et son joint),
robinet d'arrêt, couvercle amovible. Repère : mur du fond z = -1.05, sol y = 0, WC centré en x = 0."""
from assets import *
from set_ext import _seg

ZB = -1.05
TX, TY0, TH, TW, TD = 0.0, 0.44, 0.42, 0.46, 0.2     # réservoir : centre x, bas, hauteur, largeur, profondeur
TZ = ZB + 0.06 + TD / 2                              # centre z du réservoir
BOWL = np.array((0.0, 0.0, -0.5))                    # cuvette (pied)
OVF_X = TX + 0.1                                     # tube de trop-plein
VALVE = np.array((TX - 0.42, 0.22, ZB + 0.1))        # robinet d'arrêt
_C = {}

def wc_room():
    if 'set' in _C: return _C['set']
    fl = quad_grid(-2.5, 2.5, -1.0, 3.0, 12, 10, hexc('D8D4CC'), layer=0, cast=False, amt=0.03, seed=17)
    c = fl.V[fl.F].mean(1); cx = ((c[:, 0] + 2.5) / 0.4).astype(int) + ((c[:, 2] + 1) / 0.4).astype(int)
    fl.C = fl.C * np.where(cx % 2 == 0, 1.0, 0.88)[:, None]
    kw = dict(cull=False, cast=False, layer=1)
    wl = merge([box(5, 3, 0.1, hexc('BFD3E0'), **kw).xf(T(0, 0, ZB)), box(0.1, 3, 4, hexc('B3C8D6'), **kw).xf(T(-1.6, 0, 1.0))])
    wl.layer = 1; wl.cast = False; wl.cull = False
    fai = merge([box(3.2, 1.2, 0.02, hexc('F4F1EA'), cast=False).xf(T(0, 0, ZB + 0.06))] +
                [box(3.2, 0.008, 0.025, hexc('C9C6BE'), cast=False).xf(T(0, y, ZB + 0.065)) for y in (0.3, 0.6, 0.9, 1.2)])
    fai.layer = 1
    wh = hexc('FBFBF8')
    bowl = merge([cylinder(0.12, 0.2, 16, wh, r2=0.15).xf(ch(T(*BOWL), S(1, 1, 1.25))),
                  cylinder(0.15, 0.18, 16, wh, r2=0.215).xf(ch(T(BOWL[0], 0.2, BOWL[2]), S(1, 1, 1.25))),
                  box(0.3, 0.44, 0.24, wh).xf(T(0, 0, ZB + 0.18))])
    seat = merge([cylinder(0.215, 0.03, 18, hexc('F0F0EC')).xf(ch(T(0, 0.38, BOWL[2]), S(1, 1, 1.25))),
                  cylinder(0.17, 0.035, 18, hexc('5F8FB0'), emit=0.25).xf(ch(T(0, 0.38, BOWL[2] + 0.01), S(1, 1, 1.22)))])
    # réservoir en coupe : fond, dos, côtés (face avant ouverte), rebord avant bas
    tk = merge([box(TW, 0.03, TD, wh).xf(T(TX, TY0, TZ)), box(TW, TH, 0.03, wh).xf(T(TX, TY0, TZ - TD / 2)),
                box(0.03, TH, TD, wh).xf(T(TX - TW / 2, TY0, TZ)), box(0.03, TH, TD, wh).xf(T(TX + TW / 2, TY0, TZ)),
                box(TW, 0.04, 0.02, wh).xf(T(TX, TY0, TZ + TD / 2))])
    cut = merge([box(TW + 0.01, 0.012, 0.012, hexc('E04A3A'), cast=False).xf(T(TX, TY0 + TH - 0.006, TZ + TD / 2)),
                 box(0.012, TH, 0.012, hexc('E04A3A'), cast=False).xf(T(TX - TW / 2, TY0, TZ + TD / 2)),
                 box(0.012, TH, 0.012, hexc('E04A3A'), cast=False).xf(T(TX + TW / 2, TY0, TZ + TD / 2))])
    pipe = merge([_seg(VALVE, (VALVE[0], VALVE[1], ZB + 0.06), 0.016, hexc('D8DCE0')),
                  _seg(VALVE + np.array((0, 0.02, 0)), (TX - 0.16, TY0 + 0.02, TZ), 0.012, hexc('B9BEC2')),
                  cylinder(0.03, 0.06, 10, hexc('D8DCE0')).xf(T(*(VALVE - np.array((0, 0.03, 0)))))])
    # tube de trop-plein, vis du flotteur, axe
    ovf = merge([cylinder(0.022, TH - 0.12, 10, hexc('F2F2F2')).xf(T(OVF_X, TY0 + 0.03, TZ)), cylinder(0.026, 0.02, 10, hexc('DADADA')).xf(T(OVF_X, TY0 + TH - 0.1, TZ))])
    inlet = merge([cylinder(0.02, TH - 0.1, 10, hexc('8A8F94')).xf(T(TX - 0.16, TY0 + 0.03, TZ))])
    paper = merge([cylinder(0.06, 0.11, 12, hexc('FFFFFF')).xf(ch(T(0.62, 0.72, ZB + 0.12), Rz(PI / 2), T(0, -0.055, 0))),
                   box(0.03, 0.03, 0.08, hexc('C9C9C9')).xf(T(0.62, 0.71, ZB + 0.09))])
    plant = merge([cylinder(0.07, 0.12, 10, hexc('C9703E'), r2=0.09).xf(T(-1.05, 0.38, -0.85)),
                   jitter(sphere(0.12, 8, 6, hexc('4F9A4A')), 0.1, 3).xf(T(-1.05, 0.58, -0.85))])
    shelf = merge([box(0.5, 0.03, 0.18, hexc('B98557')).xf(T(-1.05, 0.35, -0.9)), box(0.03, 0.35, 0.18, hexc('B98557')).xf(T(-1.3, 0, -0.9)),
                   box(0.03, 0.35, 0.18, hexc('B98557')).xf(T(-0.8, 0, -0.9))])
    st = [(fl, np.eye(4)), (wl, np.eye(4)), (fai, np.eye(4)), (bowl, np.eye(4)), (seat, np.eye(4)), (tk, np.eye(4)), (cut, np.eye(4)),
          (pipe, np.eye(4)), (ovf, np.eye(4)), (inlet, np.eye(4)), (paper, np.eye(4)), (shelf, np.eye(4)), (plant, np.eye(4))]
    _C['set'] = st; return st

def tank_water(level, dye=0.0):
    """Eau du réservoir, level 0..1 (1 = juste sous le haut du trop-plein, >1 = déborde), dye 0..1 (bleu colorant)."""
    if level <= 0.02: return []
    col = lerp(hexc('BFDDEB'), hexc('2F6FE0'), dye)
    h = (TH - 0.12) * min(level, 1.08)
    back = box(TW - 0.04, 1.0, 0.004, col, emit=0.3, cast=False)
    side = box(0.004, 1.0, TD - 0.03, col * 0.9, emit=0.3, cast=False)
    surf = box(TW - 0.04, 0.004, TD - 0.03, lerp(col, np.ones(3), 0.35), emit=0.35, cast=False)
    return [(back, ch(T(TX, TY0 + 0.03, TZ - TD / 2 + 0.02), S(1, h, 1))), (side, ch(T(TX - TW / 2 + 0.02, TY0 + 0.03, TZ), S(1, h, 1))),
            (side, ch(T(TX + TW / 2 - 0.02, TY0 + 0.03, TZ), S(1, h, 1))), (surf, T(TX, TY0 + 0.03 + h, TZ))]

def bowl_water(dye=0.0):
    col = lerp(hexc('5F8FB0'), hexc('2F5FD0'), dye)
    return [(cylinder(0.14, 0.004, 18, col, emit=0.3 + 0.2 * dye, cast=False), ch(T(0, 0.417, BOWL[2] + 0.01), S(1, 1, 1.22)))]

def lid(off=0.0):
    """Couvercle : off 0 en place, 1 posé à côté."""
    if 'lid' not in _C: _C['lid'] = box(TW + 0.03, 0.035, TD + 0.03, hexc('FBFBF8'))
    u = ease(off)
    p = lerp(np.array((TX, TY0 + TH, TZ)), np.array((TX + 0.75, 0.36, -0.75)), u)
    p[1] += 0.35 * math.sin(PI * u)
    return [(_C['lid'], ch(T(*p), Rz(-0.4 * math.sin(PI * u))))]

def flotteur(level, drop=0.0):
    """Flotteur sur sa tige, suit le niveau ; `drop` le règle plus bas (vis)."""
    if 'fl' not in _C:
        _C['fl'] = merge([cylinder(0.045, 0.07, 12, hexc('3A3A3A')), cylinder(0.008, 0.2, 6, hexc('8A8A8A')).xf(T(0, 0.06, 0))])
        _C['screw'] = merge([cylinder(0.012, 0.05, 6, hexc('E8C24A')), box(0.04, 0.006, 0.006, hexc('7A6A2A')).xf(T(0, 0.05, 0))])
    y = TY0 + 0.03 + (TH - 0.12) * min(level, 1.08) - 0.035
    return [(_C['fl'], T(TX - 0.16, y, TZ + 0.02)), (_C['screw'], T(TX - 0.16, TY0 + TH - 0.06, TZ + 0.02))]

def clapet(lift=0.0, joint='ok'):
    """Clapet au fond du réservoir ; joint 'tartre' (blanc granuleux), 'fendu' (noir fendu), 'neuf' (vert brillant), 'ok'."""
    if 'cl' not in _C:
        _C['cl'] = merge([cylinder(0.05, 0.04, 14, hexc('E8E8E8')), cylinder(0.012, 0.25, 6, hexc('E8E8E8')).xf(T(0, 0.04, 0))])
        _C['j_ok'] = cylinder(0.064, 0.022, 16, hexc('2B2B2B'))
        _C['j_tartre'] = merge([cylinder(0.064, 0.022, 16, hexc('2B2B2B'))] +
                               [sphere(0.017, 5, 4, hexc('F2EAD0')).xf(T(0.062 * math.cos(a), 0.012, 0.062 * math.sin(a))) for a in np.linspace(0, 6, 13)])
        _C['j_fendu'] = merge([cylinder(0.064, 0.022, 16, hexc('3A2A2A')), box(0.03, 0.03, 0.03, hexc('E04A3A'), emit=0.6).xf(T(0.0, 0, 0.06))])
        _C['j_neuf'] = cylinder(0.064, 0.022, 16, hexc('2FBF6F'), emit=0.35)
    y = TY0 + 0.03 + 0.07 * ease(lift)
    return [(_C['cl'], T(OVF_X - 0.2 + 0.05, y + 0.022, TZ)), (_C['j_' + joint], T(OVF_X - 0.2 + 0.05, y, TZ))]

CLAPET = np.array((OVF_X - 0.15, TY0 + 0.04, TZ))

def valve(turn=0.0):
    if 'vh' not in _C: _C['vh'] = merge([box(0.11, 0.024, 0.024, hexc('E04A3A'), base=False)])
    return [(_C['vh'], ch(T(VALVE[0], VALVE[1], VALVE[2] + 0.05), Rz(turn * PI / 2)))]

def dropper():
    if 'dp' not in _C:
        _C['dp'] = merge([cylinder(0.03, 0.12, 10, hexc('2F6FE0'), emit=0.2), cylinder(0.012, 0.04, 8, hexc('F2F2F2')).xf(T(0, -0.04, 0))])
    return _C['dp']

def joint_loose():
    if 'jl' not in _C: _C['jl'] = cylinder(0.058, 0.012, 16, hexc('2FBF6F'), emit=0.35)
    return _C['jl']

ENV_WC = dict(bg=(0.1, 0.1, 0.12), sun=(0.3, 0.8, 0.6), sun_col=(0.46, 0.46, 0.46), sky_amb=(0.56, 0.58, 0.62), gnd_amb=(0.36, 0.35, 0.34),
              points=[((0.0, 2.3, 0.8), (1.0, 0.92, 0.78), 1.0, 2.4)], shadow=0.3, shadow_col=(0.12, 0.1, 0.12), shadow_box=(-1.55, 2.5, -1.0, 3.0))

def abattant():
    """Abattant relevé contre le réservoir (plans larges seulement : il cache l'intérieur du réservoir)."""
    if 'ab' not in _C: _C['ab'] = cylinder(0.215, 0.03, 18, hexc('F7F7F3')).xf(ch(T(0, 0.65, -0.735), Rx(-PI / 2 + 0.1), S(1, 1, 1.2)))
    return [(_C['ab'], np.eye(4))]
