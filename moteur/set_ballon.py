"""Décor : buanderie avec chauffe-eau électrique mural, groupe de sécurité, siphon-entonnoir, capot du thermostat."""
from assets import *
from set_ext import _seg, _hemi

BX, BZ, BY0, BH, BR = 0.55, -0.68, 0.98, 1.12, 0.32      # ballon : axe x, z, bas, hauteur, rayon
GS = np.array((BX - 0.12, 0.66, BZ + 0.08))             # groupe de sécurité (corps)
FUN = np.array((BX - 0.12, 0.36, BZ + 0.08))            # entonnoir (siphon)
CAP = np.array((BX, BY0 - 0.02, BZ + 0.1))              # capot du thermostat (dessous du ballon)
_C = {}

def laundry():
    if 'set' in _C: return _C['set']
    fl = quad_grid(-3, 3, -1.0, 3.0, 12, 8, hexc('A8A39A'), layer=0, cast=False, amt=0.05, seed=31)
    cx = ((fl.V[fl.F].mean(1)[:, 0] + 3) / 0.5).astype(int) + ((fl.V[fl.F].mean(1)[:, 2] + 1) / 0.5).astype(int)
    fl.C = fl.C * np.where(cx % 2 == 0, 1.0, 0.9)[:, None]
    wl = merge([box(6, 3, 0.1, hexc('DCE3E6'), cull=False).xf(T(0, 0, -1.05)), box(0.1, 3, 4, hexc('D0D8DB'), cull=False).xf(T(-3, 0, 1.0))]); wl.layer = 1; wl.cast = False
    faience = merge([box(6, 1.2, 0.02, hexc('F3F1EA'), cast=False).xf(T(0, 0, -0.99))] +
                    [box(6, 0.008, 0.025, hexc('C9C6BE'), cast=False).xf(T(0, y, -0.985)) for y in (0.3, 0.6, 0.9, 1.2)]); faience.layer = 1
    cu = hexc('C98A4B')
    # ballon mural
    tank = merge([cylinder(BR, BH, 18, hexc('F4F4F2')).xf(T(BX, BY0, BZ)), _hemi((BR, 0.12, BR), hexc('F4F4F2'), 18).xf(T(BX, BY0 + BH, BZ)),
                  box(0.22, 0.05, 0.02, hexc('2A6FD0')).xf(T(BX, BY0 + BH - 0.25, BZ + BR - 0.005)),
                  box(0.16, 0.03, 0.02, hexc('E04A3A')).xf(T(BX, BY0 + BH - 0.32, BZ + BR - 0.005))]
                 + [box(0.06, 0.08, 0.32, hexc('9A9A9A')).xf(T(BX + s * 0.16, BY0 + BH - 0.1, BZ - BR + 0.02)) for s in (-1, 1)])
    # tuyaux : eau froide (bleu) à gauche, eau chaude (rouge) à droite
    pipes = merge([_seg((BX - 0.12, BY0, BZ + 0.08), (BX - 0.12, GS[1] + 0.08, BZ + 0.08), 0.022, cu),
                   _seg((BX - 0.12, GS[1] - 0.08, BZ + 0.08), (BX - 0.12, GS[1] - 0.2, BZ + 0.08), 0.022, cu),
                   _seg((BX - 0.12, GS[1] - 0.2, BZ + 0.08), (-0.6, GS[1] - 0.2, BZ + 0.08), 0.022, cu),
                   _seg((-0.6, GS[1] - 0.2, BZ + 0.08), (-0.6, GS[1] - 0.2, -0.96), 0.022, cu),
                   _seg((BX + 0.12, BY0, BZ + 0.08), (BX + 0.12, BY0 - 0.25, BZ + 0.08), 0.022, cu),
                   _seg((BX + 0.12, BY0 - 0.25, BZ + 0.08), (1.6, BY0 - 0.25, BZ + 0.08), 0.022, cu),
                   _seg((1.6, BY0 - 0.25, BZ + 0.08), (1.6, BY0 - 0.25, -0.96), 0.022, cu)]
                  + [cylinder(0.03, 0.05, 10, hexc('3A7BE0')).xf(T(BX - 0.12, BY0 - 0.1, BZ + 0.08)),
                     cylinder(0.03, 0.05, 10, hexc('E04A3A')).xf(T(BX + 0.12, BY0 - 0.1, BZ + 0.08))])
    # groupe de sécurité (laiton) + entonnoir blanc + évacuation grise
    gs = merge([cylinder(0.045, 0.16, 12, hexc('C9A23E')).xf(T(GS[0], GS[1] - 0.08, GS[2])),
                box(0.09, 0.07, 0.09, hexc('C9A23E'), base=False).xf(T(GS[0], GS[1], GS[2] + 0.02)),
                cylinder(0.018, 0.12, 8, hexc('B89234')).xf(T(GS[0], GS[1] - 0.2, GS[2]))])
    fun = merge([cylinder(0.05, 0.1, 14, hexc('F2F2F2'), r2=0.085).xf(T(FUN[0], FUN[1], FUN[2])),
                 cylinder(0.03, 0.36, 10, hexc('9EA3A8')).xf(T(FUN[0], 0.0, FUN[2])),
                 _seg((FUN[0], 0.02, FUN[2]), (FUN[0], 0.02, -0.96), 0.03, hexc('9EA3A8'))])
    cap = merge([cylinder(0.14, 0.04, 16, hexc('E2E2DE')).xf(ch(T(CAP[0], CAP[1], CAP[2] - 0.1), Rx(PI))),
                 box(0.1, 0.02, 0.06, hexc('FFD24A')).xf(T(CAP[0], CAP[1] - 0.05, CAP[2] - 0.1))])
    # étagère, panier, lave-linge, tableau électrique à gauche
    WM = -1.6
    wm = merge([box(0.62, 0.86, 0.6, hexc('F7F7F7')).xf(T(WM, 0, -0.68)), cylinder(0.2, 0.02, 16, hexc('3A4A5A'), emit=0.2).xf(ch(T(WM, 0.42, -0.37), Rx(PI / 2))),
                cylinder(0.24, 0.02, 16, hexc('D0D0D0')).xf(ch(T(WM, 0.42, -0.375), Rx(PI / 2))), box(0.5, 0.08, 0.02, hexc('D6D6D6')).xf(T(WM, 0.72, -0.37))])
    panel = merge([box(0.42, 0.56, 0.08, hexc('F2F2F2')).xf(T(-2.4, 1.3, -0.98)), box(0.36, 0.06, 0.02, hexc('3A3A3A')).xf(T(-2.4, 1.62, -0.93)),
                   box(0.36, 0.06, 0.02, hexc('3A3A3A')).xf(T(-2.4, 1.48, -0.93))]
                  + [box(0.03, 0.05, 0.03, hexc('FFFFFF')).xf(T(-2.55 + 0.05 * k, 1.6, -0.92)) for k in range(7)])
    sh = merge([box(0.9, 0.03, 0.3, hexc('B98557')).xf(T(2.2, 1.6, -0.88)), box(0.28, 0.22, 0.26, hexc('5B8DEF')).xf(T(2.0, 1.63, -0.88)),
                box(0.3, 0.18, 0.26, hexc('D9B27C')).xf(T(2.4, 1.63, -0.88)), box(0.5, 0.36, 0.4, hexc('C8A070')).xf(T(2.1, 0, -0.6))])
    st = [(fl, np.eye(4)), (wl, np.eye(4)), (faience, np.eye(4)), (tank, np.eye(4)), (pipes, np.eye(4)), (gs, np.eye(4)), (fun, np.eye(4)),
          (cap, np.eye(4)), (wm, np.eye(4)), (panel, np.eye(4)), (sh, np.eye(4))]
    _C['set'] = st; return st

def lever(open_):
    """Manette rouge du groupe de sécurité : 0 fermée (horizontale), 1 ouverte (relevée)."""
    m = merge([cylinder(0.012, 0.04, 6, hexc('8A8A8A')).xf(Rx(PI / 2)), box(0.16, 0.03, 0.02, hexc('D9443A'), base=False).xf(T(0.07, 0, 0.04))])
    return [(m, ch(T(GS[0], GS[1], GS[2] + 0.065), Rz(0.9 * open_)))]

def thermometer(at_tap=False):
    m = merge([cylinder(0.012, 0.22, 8, hexc('F0F0F0')), cylinder(0.018, 0.08, 8, hexc('E04A3A')).xf(T(0, -0.02, 0))])
    return m

ENV_LAUNDRY = dict(bg=(0.1, 0.1, 0.12), sun=(0.3, 0.8, 0.6), sun_col=(0.5, 0.5, 0.5), sky_amb=(0.6, 0.62, 0.66), gnd_amb=(0.34, 0.33, 0.32),
                   points=[((0.0, 2.5, 0.6), (1.0, 0.9, 0.7), 1.0, 2.4)], shadow=0.3, shadow_col=(0.12, 0.1, 0.1), shadow_box=(-2.95, 3, -0.95, 3))
