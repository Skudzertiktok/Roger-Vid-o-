"""Décor : regard de compteur d'eau dans le jardin enneigé (hors-sol, en béton), compteur, couvercle, plaques de polystyrène."""
from set_ext import *
from set_ext import _seg, _hemi

RG = np.array((0.9, 0.0, 1.3))          # centre du regard (au sol)
RW, RD, RH = 0.7, 0.6, 0.34             # largeur, profondeur, hauteur des parois
MET = RG + np.array((0.0, 0.14, 0.0))   # compteur
_C = {}

def regard_box():
    if 'rg' in _C: return _C['rg']
    con = hexc('A9A69E'); t = 0.06
    walls = merge([box(RW, RH, t, con).xf(T(RG[0], 0, RG[2] - RD / 2 + t / 2)), box(RW, RH, t, con).xf(T(RG[0], 0, RG[2] + RD / 2 - t / 2)),
                   box(t, RH, RD, con * 0.95).xf(T(RG[0] - RW / 2 + t / 2, 0, RG[2])), box(t, RH, RD, con * 0.95).xf(T(RG[0] + RW / 2 - t / 2, 0, RG[2])),
                   box(RW - 2 * t, 0.02, RD - 2 * t, hexc('5E584E')).xf(T(RG[0], 0.0, RG[2]))])
    snow = merge([box(RW + 0.04, 0.05, t + 0.02, hexc('F7FAFC')).xf(T(RG[0], RH, RG[2] + s * (RD / 2 - t / 2))) for s in (-1, 1)])
    cu = hexc('C98A4B')
    pipe = merge([_seg((RG[0] - RW / 2, MET[1], RG[2]), (RG[0] - 0.12, MET[1], RG[2]), 0.022, cu), _seg((RG[0] + 0.12, MET[1], RG[2]), (RG[0] + RW / 2, MET[1], RG[2]), 0.022, cu)])
    met = merge([cylinder(0.075, 0.14, 14, hexc('2B5FB8')).xf(ch(T(MET[0], MET[1] - 0.0, MET[2]), Rz(0))).xf(T(0, -0.07, 0)),
                 cylinder(0.08, 0.02, 14, hexc('20488C')).xf(T(MET[0], MET[1] + 0.07, MET[2])),
                 cylinder(0.06, 0.012, 14, hexc('F4F4F4'), emit=0.3).xf(T(MET[0], MET[1] + 0.09, MET[2])),
                 box(0.05, 0.004, 0.012, hexc('222222')).xf(T(MET[0], MET[1] + 0.103, MET[2])),
                 box(0.24, 0.06, 0.06, hexc('2B5FB8'), base=False).xf(T(MET[0], MET[1], MET[2]))])
    _C['rg'] = (walls, snow, pipe, met); return _C['rg']

def regard(lid=0.0, ice=0.0, plate=0.0, foam=0.0):
    """lid 0 fermé, 1 ouvert (posé à côté) ; ice 0..1 givre sur le compteur ; plate : plaque sous le couvercle ; foam : morceaux autour."""
    walls, snow, pipe, met = regard_box()
    items = [(walls, np.eye(4)), (snow, np.eye(4)), (pipe, np.eye(4))]
    m = met
    if ice > 0: m = met.copy(color=lerp(hexc('2B5FB8'), hexc('D8ECF8'), 0.75 * ice))
    items.append((m, np.eye(4)))
    if ice > 0.3:
        items += [(cylinder(0.01, 0.06 + 0.03 * (k % 2), 6, hexc('CFE8F7'), r2=0.0, emit=0.3), ch(T(MET[0] - 0.08 + 0.05 * k, MET[1] - 0.03, MET[2] + 0.04), Rx(PI))) for k in range(4)]
    # couvercle : charnière sur l'arrière
    lidm = merge([box(RW + 0.04, 0.04, RD + 0.04, hexc('8D8A84')), box(RW, 0.03, RD, hexc('F7FAFC')).xf(T(0, 0.04, 0)),
                  box(0.12, 0.02, 0.03, hexc('555555')).xf(T(0, 0.075 - 0.03, RD / 2 - 0.08))])
    ang = -1.9 * ease(lid)
    items.append((lidm, ch(T(RG[0], RH, RG[2] - RD / 2 - 0.02), Rx(ang), T(0, 0, RD / 2 + 0.02))))
    if plate > 0:
        y = RH - 0.06 + 0.6 * (1 - ease(plate))
        items.append((box(RW - 0.14, 0.05, RD - 0.14, hexc('F3F1E8')), T(RG[0], y, RG[2])))
    if foam > 0:
        for k, (dx, dz) in enumerate(((-0.2, 0.12), (0.2, -0.12), (-0.2, -0.13), (0.2, 0.12))):
            u = ease(clamp01(foam * 4 - k))
            if u <= 0: continue
            items.append((box(0.14, 0.14, 0.12, hexc('F3F1E8')), T(RG[0] + dx, 0.02 + 0.5 * (1 - u), RG[2] + dz)))
    return items

def plate_items(n=2, at_=(1.8, 0.0, 1.6)):
    return [(box(0.5, 0.04, 0.4, hexc('F3F1E8')), ch(T(at_[0], 0.0 + 0.045 * k, at_[2]), Ry(0.2 * k))) for k in range(n)]
