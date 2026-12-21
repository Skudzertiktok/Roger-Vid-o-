"""Décor : miroir de la salle de bain (set_douche) — buée qui se forme par moitié, mousse à raser, chiffons.
Moitié gauche du miroir = traitée à la mousse ; moitié droite = sans rien.
Repère : comme set_douche (mur du fond z = -1.05). Verre du miroir : centre (VAN_X, GY, GZ), 0.72 x 0.62."""
from assets import *
from set_douche import VAN_X, VAN_TOP, ZB

GX, GY, GZ = VAN_X, 1.65, ZB + 0.081       # centre du verre (face avant ≈ GZ + 0.004)
GW, GH = 0.72, 0.62
_C = {}

_R = np.random.default_rng(7)
_CELLS = [(i, j, _R.uniform(0, 1)) for i in range(12) for j in range(10)]       # cellules de buée (seuil d'apparition)
_DROPS = [(_R.uniform(-0.34, 0.34), _R.uniform(-0.28, 0.28), _R.uniform(0.004, 0.009), _R.uniform(0, 1)) for _ in range(90)]

def _cell(shade):
    k = ('cell', shade)
    if k not in _C:
        col = hexc('E2E8EC') if shade == 0 else hexc('D3DCE2')
        _C[k] = box(GW / 12 + 0.002, GH / 10 + 0.002, 0.003, col, emit=0.55, cast=False, base=False)
    return _C[k]

def _drop():
    if 'drop' not in _C: _C['drop'] = sphere(1, 6, 4, hexc('F7FBFD'), emit=0.75)
    return _C['drop']

def glass():
    """Verre net qui « reflète » : bleu-gris plus sombre + deux reflets en biais (contraste avec la buée blanche)."""
    if 'gl' not in _C:
        parts = [box(GW, GH, 0.003, hexc('557488'), emit=0.4, cast=False, base=False)]
        for dx, w in ((-0.18, 0.05), (-0.08, 0.025), (0.16, 0.04)):
            parts.append(box(w, GH * 0.9, 0.002, hexc('BFD8E6'), emit=0.6, cast=False, base=False).xf(ch(T(dx, 0, 0.002), Rz(-0.5))))
        m = merge(parts)
        _C['gl'] = m
    if 'fr' not in _C:
        c = hexc('3A3F46'); b = 0.045
        _C['fr'] = merge([box(GW + 2 * b, b, 0.03, c).xf(T(0, GH / 2, 0)), box(GW + 2 * b, b, 0.03, c).xf(T(0, -GH / 2 - b, 0)),
                          box(b, GH, 0.03, c).xf(T(-GW / 2 - b / 2, -GH / 2, 0)), box(b, GH, 0.03, c).xf(T(GW / 2 + b / 2, -GH / 2, 0))])
    return [(_C['gl'], T(GX, GY, GZ + 0.002)), (_C['fr'], T(GX, GY, GZ - 0.008))]

def fog(left=0.0, right=0.0, z_off=0.0):
    """Buée : left/right 0..1 (part de cellules embuées sur chaque moitié), avec gouttelettes quand c'est épais."""
    out = []
    for i, j, th in _CELLS:
        x = GX - GW / 2 + (i + 0.5) * GW / 12; y = GY - GH / 2 + (j + 0.5) * GH / 10
        u = left if i < 6 else right
        if th > u: continue
        out.append((_cell((i + j) % 2), T(x, y, GZ + 0.006 + z_off)))
    for x, y, s, th in _DROPS:
        u = left if x < 0 else right
        if th + 0.35 > u: continue
        out.append((_drop(), ch(T(GX + x, GY + y, GZ + 0.01), S(s, s * 1.4, s * 0.5))))
    return out

def smear(u_cover, u_wipe=0.0):
    """Fine couche de mousse étalée sur la moitié gauche : u_cover (0..1) de haut en bas, essuyée par u_wipe (0..1)."""
    if 'sm' not in _C: _C['sm'] = box(GW / 12 + 0.002, GH / 10 + 0.002, 0.003, hexc('F4F6F2'), emit=0.4, cast=False, base=False)
    out = []
    for i in range(6):
        for j in range(10):
            jj = 9 - j      # de haut en bas
            if jj / 10 >= u_cover: continue
            if (i + 0.5) / 6 < u_wipe * 1.05 and u_wipe > 0: continue
            x = GX - GW / 2 + (i + 0.5) * GW / 12; y = GY - GH / 2 + (j + 0.5) * GH / 10
            out.append((_C['sm'], T(x, y, GZ + 0.007)))
    return out

def can(M):
    """Bombe de mousse à raser (bleu et blanc, buse noire)."""
    if 'can' not in _C:
        _C['can'] = merge([cylinder(0.035, 0.17, 12, hexc('2E64C8')), cylinder(0.036, 0.05, 12, hexc('F2F2F2')).xf(T(0, 0.07, 0)),
                           cylinder(0.03, 0.025, 12, hexc('C9CDD1')).xf(T(0, 0.17, 0)), box(0.02, 0.02, 0.03, hexc('1E1E22')).xf(T(0, 0.19, 0.01))])
    return [(_C['can'], M)]

def cloth(M, col='5BB0E0'):
    k = ('cl', col)
    if k not in _C: _C[k] = merge([box(0.16, 0.012, 0.13, hexc(col))] + [box(0.16, 0.003, 0.01, hexc('FFFFFF'), cast=False).xf(T(0, 0.012, z)) for z in (-0.04, 0.0, 0.04)])
    return [(_C[k], M)]

def foam(M, n=1.0):
    """Petit tas de mousse blanche (sur le chiffon)."""
    if n <= 0.02: return []
    if 'fo' not in _C:
        _C['fo'] = merge([jitter(sphere(0.03, 8, 5, hexc('FFFFFF'), emit=0.45), 0.15, 2).xf(T(dx, 0.02, dz)) for dx, dz in ((0, 0), (0.025, 0.01), (-0.02, 0.015), (0.005, -0.02))])
    return [(_C['fo'], ch(M, S(n)))]

def sparkle_pts():
    return [(GX - 0.22, GY + 0.15), (GX - 0.08, GY - 0.05), (GX - 0.28, GY - 0.18)]

def env_mirror(steam=0.0):
    from set_douche import env_bath
    e = dict(env_bath())
    return e
