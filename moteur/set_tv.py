"""Décor : coin télé du salon (assets.room sans panier) — meuble bas, télé, box internet, console, barre de son, enceinte,
chargeurs sur une prise murale, multiprise à interrupteur ; voyants de veille rouges (émissifs) qu'on peut éteindre.
Repère : mur du fond z = -2.35, sol y = 0 ; meuble télé centré en x = 0."""
from assets import *

ZW = -2.3
_C = {}
TV_Y = 0.55                                   # bas de l'écran
# positions des voyants (monde) : nom -> point
LEDS = {
    'tv': (0.45, TV_Y + 0.02, ZW + 0.13),
    'box': (-0.62, 0.52, ZW + 0.36),
    'console': (0.62, 0.52, ZW + 0.36),
    'barre': (0.0, 0.5, ZW + 0.42),
    'enceinte': (1.15, 0.62, ZW + 0.31),
    'chargeur': (-1.35, 0.36, ZW + 0.12),
}
STRIP = np.array((0.35, 0.0, ZW + 0.75))     # multiprise posée au sol devant le meuble

def tv_corner():
    if 'st' in _C: return _C['st']
    wood = hexc('8A5A34'); blk = hexc('1C1E22'); wht = hexc('F4F4F2')
    cab = [box(1.9, 0.42, 0.45, wood).xf(T(0, 0.04, ZW + 0.18)), box(1.86, 0.02, 0.02, hexc('6E4628')).xf(T(0, 0.24, ZW + 0.41))]
    cab += [box(0.05, 0.04, 0.05, blk).xf(T(x, 0, ZW + 0.18 + z)) for x in (-0.85, 0.85) for z in (-0.18, 0.18)]
    tv = [box(1.3, 0.75, 0.05, blk).xf(T(0, TV_Y, ZW + 0.08)), box(1.24, 0.69, 0.01, hexc('2A3038')).xf(T(0, TV_Y + 0.03, ZW + 0.106)),
          box(0.3, 0.02, 0.2, blk).xf(T(0, 0.46, ZW + 0.16)), box(0.05, 0.09, 0.04, blk).xf(T(0, 0.46, ZW + 0.1))]
    bx = [box(0.26, 0.05, 0.18, wht).xf(T(-0.62, 0.46, ZW + 0.26))]
    con = [box(0.3, 0.07, 0.22, hexc('E8E8EA')).xf(T(0.62, 0.46, ZW + 0.24)), box(0.28, 0.01, 0.2, blk).xf(T(0.62, 0.53, ZW + 0.24))]
    bar = [box(0.9, 0.06, 0.08, hexc('2B2D31')).xf(T(0, 0.46, ZW + 0.37))]
    spk = [box(0.22, 0.62, 0.22, hexc('3A3C40')).xf(T(1.15, 0, ZW + 0.18)), cylinder(0.07, 0.01, 14, hexc('1A1A1A')).xf(ch(T(1.15, 0.42, ZW + 0.295), Rx(PI / 2))),
           cylinder(0.04, 0.01, 12, hexc('1A1A1A')).xf(ch(T(1.15, 0.2, ZW + 0.295), Rx(PI / 2)))]
    wall = [box(0.09, 0.09, 0.02, wht).xf(T(-1.35, 0.25, ZW - 0.04)), box(0.05, 0.06, 0.07, wht).xf(T(-1.35, 0.27, ZW + 0.02))]
    cable = [box(0.012, 0.012, 0.6, hexc('202020')).xf(T(-1.35, 0.0, ZW + 0.3)), box(0.012, 0.25, 0.012, hexc('202020')).xf(T(-1.35, 0.0, ZW + 0.01))]
    plant = [cylinder(0.12, 0.25, 12, hexc('C46A3A'), r2=0.14).xf(T(-1.15, 0, ZW + 0.3)), sphere(0.22, 9, 6, hexc('4E9A50')).xf(T(-1.15, 0.45, ZW + 0.3))]
    sofa = [box(1.8, 0.42, 0.8, hexc('5B7DB1')).xf(T(0.2, 0, 1.6)), box(1.8, 0.45, 0.2, hexc('4F6E9E')).xf(T(0.2, 0.42, 1.9)),
            box(0.2, 0.25, 0.8, hexc('4F6E9E')).xf(T(-0.7, 0.42, 1.6)), box(0.2, 0.25, 0.8, hexc('4F6E9E')).xf(T(1.1, 0.42, 1.6))]
    lamp = [cylinder(0.12, 0.02, 12, blk).xf(T(1.7, 0, ZW + 0.4)), cylinder(0.015, 1.3, 6, blk).xf(T(1.7, 0, ZW + 0.4)),
            cylinder(0.12, 0.2, 12, hexc('F3E3C0'), r2=0.08).xf(T(1.7, 1.3, ZW + 0.4))]
    st = list(room(False)['static']) + [(merge(cab + tv + bx + con + bar + spk + wall + cable + plant + lamp), np.eye(4)), (merge(sofa), np.eye(4))]
    _C['st'] = st; return st

def screen_on(u):
    if u <= 0.01: return []
    return [(box(1.24, 0.69, 0.006, lerp(hexc('2A3038'), hexc('6FB6F0'), u), emit=0.8 * u, cast=False), T(0, TV_Y + 0.03, ZW + 0.113))]

def leds(on=1.0, which=None, blink_t=None):
    """Voyants rouges de veille (et vert de la box qui clignote si blink_t)."""
    if on <= 0.02: return []
    if 'led' not in _C:
        _C['led'] = box(0.022, 0.022, 0.012, hexc('FF2A2A'), emit=1.0, cast=False, base=False)
        _C['ledg'] = box(0.018, 0.018, 0.012, hexc('3AFF6A'), emit=1.0, cast=False, base=False)
    out = []
    for k, p in LEDS.items():
        if which is not None and k not in which: continue
        out.append((_C['led'], ch(T(*p), S(on))))
    if blink_t is not None:
        for j in range(3):
            if math.sin(blink_t * (9 + 3 * j) + j) > -0.2:
                out.append((_C['ledg'], T(-0.69 + 0.04 * j, 0.485, ZW + 0.355)))
    return out

def strip(switch_on=True):
    """Multiprise à interrupteur au sol (3 fiches branchées), interrupteur rouge allumé ou éteint."""
    k = 'strip1' if switch_on else 'strip0'
    if k not in _C:
        x, y, z = STRIP
        b = [box(0.5, 0.05, 0.1, hexc('F4F4F2')).xf(T(x, y, z))]
        b += [box(0.06, 0.06, 0.05, hexc('2A2A2A')).xf(T(x - 0.15 + 0.11 * j, y + 0.05, z)) for j in range(3)]
        b += [box(0.012, 0.012, 0.5, hexc('202020')).xf(T(x - 0.15 + 0.11 * j, y + 0.0, z - 0.3)) for j in range(3)]
        b.append(box(0.06, 0.03, 0.06, hexc('E8402F') if switch_on else hexc('6A2A24'), emit=0.6 if switch_on else 0.0).xf(T(x + 0.19, y + 0.05, z)))
        _C[k] = merge(b)
    return [(_C[k], np.eye(4))]

def env_tv(night=0.0):
    k = 1 - 0.92 * night
    pts = [((0.3, 2.5, 0.8), (1.0, 0.92, 0.8), 0.9 * (1 - night), 3.0)]
    return dict(bg=(0.05, 0.05, 0.08), sun=(0.35, 0.75, 0.6), sun_col=tuple(np.array((0.6, 0.58, 0.55)) * k),
                sky_amb=tuple(np.array((0.66, 0.66, 0.72)) * (1 - 0.85 * night)), gnd_amb=tuple(np.array((0.34, 0.31, 0.3)) * (1 - 0.85 * night)),
                points=pts, shadow=0.3, shadow_col=(0.12, 0.08, 0.08), shadow_box=(-3.15, 3.2, -2.3, 3.5))
