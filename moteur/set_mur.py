"""Accessoires pour reboucher un trou de cheville dans le mur de la chambre (set_bed : mur du fond z = ZW, à droite de la fenêtre) :
trou, cheville, dentifrice jauni, enduit (en relief puis lissé puis peint), cutter, couteau à enduire, pot d'enduit, papier de verre,
chiffon, pinceau, cadre."""
from assets import *
from set_bed import ZW

WALL = hexc('E3EAE6')
HP = np.array((1.5, 1.35, ZW + 0.05))       # centre du trou, sur la face du mur
_C = {}

def _m(k, f):
    if k not in _C: _C[k] = f()
    return _C[k]

def on_wall(dz=0.0):
    return T(HP[0], HP[1], HP[2] + dz)

def hole(open_=1.0):
    """Le trou (disque sombre) et sa collerette de plâtre écaillé."""
    out = []
    if open_ > 0.02:
        out.append((_m('hole', lambda: merge([cylinder(0.016, 0.002, 12, hexc('3A3530'), cast=False)])), ch(on_wall(0.0005), Rx(PI / 2), S(open_, 1, open_))))
        out.append((_m('ring', lambda: merge([cylinder(0.028, 0.001, 14, hexc('CFC8B8'), cast=False)])), ch(on_wall(0.0), Rx(PI / 2), S(open_, 1, open_))))
    return out

def cheville(out_=0.0):
    """Cheville grise qui dépasse ; out_ 0 (en place) .. 1 (sortie de 8 cm)."""
    m = _m('chev', lambda: merge([cylinder(0.008, 0.045, 8, hexc('9AA3AB')), cylinder(0.012, 0.004, 10, hexc('8A939B')).xf(T(0, 0.041, 0))]))
    return [(m, ch(on_wall(0.005 + 0.08 * ease(out_)), Rx(PI / 2), T(0, -0.03, 0)))]

def paste_blob(yel=1.0):
    """Dentifrice jauni et fendu à la place du trou."""
    col = lerp(hexc('F6F7F9'), hexc('E9D9A0'), yel)
    b = merge([sphere(0.032, 10, 6, col).xf(S(1, 1, 0.35))])
    cr = merge([box(0.03, 0.002, 0.003, hexc('9A8A60'), cast=False, base=False).xf(ch(T(0.004, 0.003, 0.008), Rz(0.6))),
                box(0.022, 0.002, 0.003, hexc('9A8A60'), cast=False, base=False).xf(ch(T(-0.006, -0.006, 0.008), Rz(-0.4)))])
    return [(b, on_wall(0.0)), (cr, on_wall(0.0))]

def patch(amount=1.0, proud=1.0, paint=0.0):
    """Enduit : amount (taille), proud (relief 1 = bosse, 0 = à fleur), paint (0 blanc enduit .. 1 couleur du mur)."""
    if amount <= 0.02: return []
    col = lerp(hexc('FCFCF8'), WALL, paint)
    m = box(0.075, 0.075, 0.004, col, base=False, cast=False)
    items = [(m, ch(on_wall(0.002 * proud), S(amount, amount, 1)))]
    if proud > 0.05:
        bump = sphere(0.036, 10, 6, col)
        items.append((bump, ch(on_wall(0.0), S(amount * 0.9, amount * 0.9, 0.25 * proud))))
    return items

def cutter():
    return _m('cut', lambda: merge([box(0.13, 0.026, 0.018, hexc('FFC21A')), box(0.04, 0.012, 0.004, hexc('C9CDD1')).xf(T(-0.085, 0.007, 0))]))

def knife(loaded=0.0):
    k = 'knife%d' % (loaded > 0.5)
    def f():
        p = [box(0.022, 0.11, 0.022, hexc('2F6FB5')).xf(T(0, -0.13, 0)), box(0.06, 0.07, 0.003, hexc('C9CDD1')).xf(T(0, -0.02, 0))]
        if loaded > 0.5: p.append(box(0.045, 0.025, 0.01, hexc('FCFCF8')).xf(T(0, 0.02, 0.006)))
        return merge(p)
    return _m(k, f)

def pot():
    return _m('pot', lambda: merge([cylinder(0.09, 0.13, 16, hexc('F4F4F2')), cylinder(0.092, 0.05, 16, hexc('2F6FB5')).xf(T(0, 0.04, 0)),
                                    cylinder(0.095, 0.015, 16, hexc('2F6FB5')).xf(T(0, 0.13, 0))]))

def sandpaper():
    return _m('sand', lambda: merge([box(0.08, 0.06, 0.012, hexc('C9A46A')), box(0.08, 0.06, 0.01, hexc('E0C68E')).xf(T(0, 0, -0.01))]))

def cloth():
    return _m('cloth', lambda: merge([jitter(box(0.09, 0.07, 0.02, hexc('5FA8D3')), 0.006, 2)]))

def brush(paint=1.0):
    return _m('brush', lambda: merge([box(0.02, 0.12, 0.012, hexc('B98557')).xf(T(0, -0.16, 0)), box(0.026, 0.02, 0.016, hexc('C9CDD1')).xf(T(0, -0.04, 0)),
                                      box(0.024, 0.035, 0.014, hexc('5A4632')).xf(T(0, -0.02, 0)), box(0.024, 0.012, 0.015, WALL).xf(T(0, 0.012, 0))]))

def frame_pic():
    return _m('frm', lambda: merge([box(0.36, 0.28, 0.025, hexc('2F4F6F')), box(0.3, 0.22, 0.01, hexc('F0B36A')).xf(T(0, 0.03, 0.012))]))

def tube():
    return _m('tube', lambda: merge([box(0.16, 0.04, 0.03, hexc('F4F6F8')), box(0.07, 0.041, 0.031, hexc('3A7BD5')).xf(T(0.03, 0, 0)),
                                     cylinder(0.012, 0.02, 8, hexc('E8402F')).xf(ch(T(-0.09, 0.02, 0), Rz(PI / 2)))]))

def decor():
    """Interrupteur à côté du trou (repère d'échelle)."""
    return [(_m('sw', lambda: merge([box(0.085, 0.085, 0.012, hexc('FAFAFA'), base=False), box(0.035, 0.05, 0.01, hexc('E2E2E2'), base=False).xf(T(0, 0, 0.01))])),
             T(HP[0] + 0.16, 1.2, HP[2] + 0.006))]
