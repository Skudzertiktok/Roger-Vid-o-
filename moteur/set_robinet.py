"""Décor : robinet mélangeur à deux poignées (vue éclatée : capuchon, poignée, tête, joint) et mitigeur (manette, cartouche),
posés sur l'évier de la cuisine de set_cuisine (dont on retire le mitigeur d'origine)."""
from assets import *
from set_ext import _seg
from set_cuisine import kitchen, SX, SZ, TOP, BY

TZ = SZ - 0.2 - 0.1            # axe du robinet (derrière le bac)
HX = 0.13                      # poignées à ±HX
SPOUT = np.array((SX, TOP + 0.25, SZ - 0.06))    # sortie du bec
CHROME = hexc('D8DCE0'); BRASS = hexc('C9A040'); RUB = hexc('202022')
_C = {}

def kitchen_notap():
    st = kitchen()
    return [it for k, it in enumerate(st) if k != 6]

def _parts():
    if 'p' in _C: return _C['p']
    body = merge([box(0.34, 0.05, 0.07, CHROME).xf(T(SX, TOP, TZ)), cylinder(0.025, 0.12, 10, CHROME).xf(T(SX, TOP + 0.04, TZ)),
                  _seg((SX, TOP + 0.15, TZ), (SX, TOP + 0.3, TZ + 0.12), 0.02, CHROME),
                  _seg((SX, TOP + 0.3, TZ + 0.12), (SPOUT[0], SPOUT[1] + 0.02, SPOUT[2]), 0.02, CHROME)]
                 + [cylinder(0.032, 0.05, 12, CHROME).xf(T(SX + s * HX, TOP + 0.04, TZ)) for s in (-1, 1)])
    head = merge([cylinder(0.022, 0.06, 6, BRASS), cylinder(0.012, 0.05, 8, BRASS).xf(T(0, 0.06, 0))])   # tête (écrou + tige)
    joint = merge([cylinder(0.021, 0.01, 12, hexc('8A7458'))])   # vieux joint usé (brun, aplati)
    handle = merge([cylinder(0.028, 0.05, 10, CHROME)] + [box(0.11, 0.022, 0.022, CHROME).xf(ch(T(0, 0.03, 0), Ry(k * PI / 2))) for k in range(2)])
    caps = [cylinder(0.02, 0.008, 12, hexc('D8382E'), emit=0.2), cylinder(0.02, 0.008, 12, hexc('2E6FD8'), emit=0.2)]
    mix = merge([cylinder(0.035, 0.1, 14, CHROME).xf(T(SX, TOP, TZ)), cylinder(0.03, 0.06, 12, CHROME).xf(T(SX, TOP + 0.1, TZ)),
                 _seg((SX, TOP + 0.12, TZ), (SX, TOP + 0.28, TZ + 0.1), 0.02, CHROME),
                 _seg((SX, TOP + 0.28, TZ + 0.1), (SPOUT[0], SPOUT[1] + 0.02, SPOUT[2]), 0.02, CHROME)])
    lever = merge([cylinder(0.032, 0.035, 12, CHROME), _seg((0, 0.03, 0), (0, 0.05, 0.13), 0.012, CHROME)])
    cart = merge([cylinder(0.026, 0.06, 12, hexc('F2F2EE')), cylinder(0.028, 0.012, 12, BRASS).xf(T(0, 0.06, 0)), cylinder(0.006, 0.03, 6, BRASS).xf(T(0, 0.072, 0))])
    _C['p'] = dict(body=body, head=head, joint=joint, handle=handle, caps=caps, mix=mix, lever=lever, cart=cart)
    return _C['p']

def tap2(cap=0.0, hand=0.0, head=0.0, joint_off=0.0, side=1, new_joint=False):
    """Mélangeur deux poignées ; sur la poignée `side` (1 = droite, eau froide) : cap/hand/head = 0 (en place) .. 1 (enlevé, posé à côté)."""
    P = _parts(); out = [(P['body'], np.eye(4))]
    for s in (-1, 1):
        x = SX + s * HX; y0 = TOP + 0.09
        k = s == side
        hd = ease(head) if k else 0.0; hn = ease(hand) if k else 0.0; cp = ease(cap) if k else 0.0
        # tête et joint au bout (dessous)
        hpos = np.array((x + 0.0 * hd, y0 - 0.06 + 0.22 * hd, TZ + 0.12 * hd))
        out.append((P['head'], T(*hpos)))
        jc = hexc('3A6F3A') if (k and new_joint) else None
        jm = P['joint'] if jc is None else _C.setdefault('jn', cylinder(0.021, 0.012, 12, hexc('121214')))
        out.append((jm, T(hpos[0] + 0.12 * ease(joint_off) * (1 if k else 0), hpos[1] - 0.012 - 0.05 * ease(joint_off) * (1 if k else 0), hpos[2] + 0.06 * ease(joint_off) * (1 if k else 0))))
        # poignée et capuchon
        out.append((P['handle'], T(x + 0.08 * hn * s, y0 + 0.1 * hn, TZ + 0.14 * hn)))
        out.append((P['caps'][0 if s < 0 else 1], T(x + 0.05 * cp * s, y0 + 0.08 + 0.12 * cp, TZ + 0.16 * cp)))
    return out

def tap1(lever=0.0, cart=0.0):
    """Mitigeur : manette enlevée (lever 0..1), cartouche sortie (cart 0..1)."""
    P = _parts(); out = [(P['mix'], np.eye(4))]
    lv = ease(lever); ct = ease(cart)
    out.append((P['cart'], T(SX, TOP + 0.1 + 0.2 * ct, TZ + 0.08 * ct)))
    out.append((P['lever'], T(SX + 0.16 * lv, TOP + 0.16 + 0.2 * lv, TZ)))
    return out

def cloth():
    if 'cl' not in _C: _C['cl'] = jitter(box(0.12, 0.025, 0.1, hexc('E8D06A')), 0.01, 3)
    return [(_C['cl'], T(SX, BY + 0.002, SZ))]

def valve_under(turn=0.0):
    """Robinet d'arrêt sous l'évier (petite manette ronde bleue)."""
    if 'vu' not in _C:
        _C['vu'] = merge([_seg((SX + 0.2, 0.2, -0.98), (SX + 0.2, 0.6, -0.98), 0.012, CHROME)])
        _C['vh'] = merge([cylinder(0.035, 0.015, 10, hexc('2E6FD8')).xf(Rx(PI / 2))])
    return [(_C['vu'], np.eye(4)), (_C['vh'], ch(T(SX + 0.2, 0.35, -0.95), Rz(turn * PI / 2)))]
