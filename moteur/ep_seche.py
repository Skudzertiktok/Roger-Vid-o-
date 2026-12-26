"""Épisode long (62 s, 18 h) : « Ton linge sort encore humide ? Change pas ton sèche-linge ! » — 3 vérifs, 5 minutes :
1 · le filtre à peluches (dans la porte) vidé à chaque cycle ; filtre plein = l'air chaud ne passe plus, la machine tourne pour rien ;
2 · le condenseur (en bas, derrière la trappe) : machine débranchée et froide, sorti, rincé à l'eau tiède, pas de brosse dure, séché avant
de le remettre ; modèle à pompe à chaleur : notice d'abord ;
3 · la pépite : le capteur d'humidité (deux barres en métal dans le tambour) ; l'adoucissant y laisse un film, la machine croit que le
linge est sec et s'arrête trop tôt ; chiffon doux + un peu de vinaigre blanc.
Sources : Bosch (« 6 étapes pour nettoyer votre sèche-linge » : filtre à chaque cycle, condenseur, capteur ; machine froide ; pas de
nettoyage manuel du condenseur des modèles à pompe à chaleur), Siemens (capteur : chiffon doux et un peu de vinaigre blanc ; condenseur
3 à 4 fois par an), Darty SAV (« entretenir mon sèche-linge à condensation »), Spareka (« nettoyer la sonde d'humidité »)."""
from epcore import *
from set_ext import _seg
from w_seche import WORDS, VEND, M
from kit import make_K, make_talk, face, card

OFF, TAIL = 0.3, 1.7
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("oui", "ou", "non ?"), "OUI OU NON ?"), (("oui", "ou", "non."), "OUI OU NON."), (("cinq", "minutes."), "5 MINUTES."),
         (("vinaigre", "blanc,"), "VINAIGRE BLANC,"), (("trop", "tôt."), "TROP TÔT.")]
HL = {"HUMIDE ?", "SÈCHE-LINGE !", "VÉRIFS,", "5 MINUTES.", "TROISIÈME,", "PERSONNE", "FILTRE", "PELUCHES,", "PORTE.", "CHAQUE", "CYCLE.",
      "FOIS !", "PLEIN,", "CHAUD", "RIEN.", "CONDENSEUR,", "TRAPPE.", "SORTI,", "OUI OU NON.", "DÉBRANCHÉE", "FROIDE,", "RINCES", "TIÈDE.",
      "BROSSE", "SÉCHER", "POMPE", "CHALEUR,", "NOTICE.", "MALIN.", "TAMBOUR,", "MÉTAL.", "CAPTEUR", "D'HUMIDITÉ.", "ADOUCISSANT", "FILM", "BRILLENT,", "SEC.",
      "SEC,", "TROP TÔT.", "DOUX,", "VINAIGRE BLANC,", "FROTTES.", "TOUT !", "JAMAIS", "OUI OU NON ?"}
SUBS = build_subs(WORDS, MERGE)

T_CH = K("Change"); T_TR = K("Trois"); T_ET1 = K("Et"); T_PR = K("Premier"); T_TU = K("Tu"); T_UN = K("Un"); T_DEU = K("Deuxième")
T_TOI = K("Toi"); T_ECR = K("Écris"); T_MA = K("Machine"); T_PAS2 = K("Pas", 2); T_SI = K("Si"); T_ET2 = K("Et", 2); T_DANS = K("Dans")
T_CEST = K("C'est"); T_ADO = K("Le"); T_UN2 = K("Un", 2); T_FR = K("Franchement"); T_Q = K("Moi"); T_LIN = K("linge", 2) - 0.25
HOOK = ("TON LINGE SORT", "ENCORE HUMIDE ?", T_TR)
CTA = ("TON CONDENSEUR,", "DÉJÀ SORTI ?", T_Q)

BLUE = (40, 120, 230); HOT = (232, 64, 52); GRN = (40, 160, 80); DARK = (30, 30, 40); GREY = (110, 110, 120)
ZB = -1.05
DX, DZF = 0.55, -0.4                 # sèche-linge : centre x, façade z
DW, DH, DD = 0.6, 0.86, 0.6
DY = 0.5                             # centre du hublot
ROG = (-0.2, 0, 0.05); CAMP = (0.15, 1.45, 3.4)
CAM_ROG = ((CAMP, (0.15, 1.1, -0.3), 52), ((0.12, 1.4, 3.0), (0.12, 1.15, -0.3), 50))
CAM_D = ((DX + 0.25, 1.15, 1.9), (DX, 0.5, DZF), 44)
CAM_DOOR = ((DX + 0.1, 0.75, DZF + 1.25), (DX, 0.48, DZF), 42)
CAM_LOW = ((DX + 0.15, 0.6, DZF + 1.35), (DX, 0.15, DZF + 0.1), 42)
_C = {}
BIAS = {'lint': 0.02, 'film': 0.02, 'cloth': 0.05, 'dro': 0.05, 'bars': 0.01}

def _m(k, f):
    if k not in _C:
        m = f()
        for p, b in BIAS.items():
            if k.startswith(p): m.bias = b
        _C[k] = m
    return _C[k]

def sub_y(tv):
    return 1080 if (T_CH <= tv < T_TR) or (T_TOI <= tv < T_MA) or (T_ET2 <= tv < T_DANS) or (T_Q <= tv) else 1320

ENV_L = dict(bg=(0.1, 0.1, 0.12), sun=(0.3, 0.8, 0.6), sun_col=(0.5, 0.49, 0.47), sky_amb=(0.6, 0.61, 0.65), gnd_amb=(0.36, 0.35, 0.33),
             points=[((0.3, 2.3, 0.6), (1.0, 0.92, 0.78), 0.7, 2.6)], shadow=0.3, shadow_col=(0.12, 0.1, 0.12), shadow_box=(-2.0, 2.5, -1.0, 3.0))

def env():
    return ENV_L

# ---------------------------------------------------------------- décor : buanderie
def room():
    def f():
        fl = quad_grid(-2.2, 2.6, -1.0, 3.0, 12, 10, hexc('C9C2B5'), layer=0, cast=False, amt=0.03, seed=31)
        c = fl.V[fl.F].mean(1); cx = ((c[:, 0] + 2.2) / 0.4).astype(int) + ((c[:, 2] + 1) / 0.4).astype(int)
        fl.C = fl.C * np.where(cx % 2 == 0, 1.0, 0.9)[:, None]
        kw = dict(cull=False, cast=False, layer=1)
        wl = merge([box(4.8, 3, 0.1, hexc('D9E4D2'), **kw).xf(T(0.2, 0, ZB)), box(0.1, 3, 4, hexc('CCD8C5'), **kw).xf(T(-2.2, 0, 1.0))])
        wl.layer = 1
        shelf = merge([box(1.4, 0.04, 0.3, hexc('B98557')).xf(T(0.3, 1.45, ZB + 0.16)),
                       cylinder(0.06, 0.2, 10, hexc('5FA8E0')).xf(T(-0.1, 1.49, ZB + 0.16)), cylinder(0.05, 0.16, 10, hexc('F2F2F2')).xf(T(0.55, 1.49, ZB + 0.16)),
                       cylinder(0.055, 0.22, 10, hexc('E870A8')).xf(T(0.8, 1.49, ZB + 0.16))])
        wm = merge([box(0.6, 0.86, 0.6, hexc('F4F4F4')).xf(T(-0.15, 0, -0.7)), cylinder(0.2, 0.02, 18, hexc('3A4A5A'), emit=0.2).xf(ch(T(-0.15, 0.48, -0.4), Rx(PI / 2))),
                    cylinder(0.24, 0.02, 18, hexc('D0D0D0')).xf(ch(T(-0.15, 0.48, -0.405), Rx(PI / 2))), box(0.5, 0.08, 0.02, hexc('D6D6D6')).xf(T(-0.15, 0.74, -0.4))])
        basket = merge([cylinder(0.22, 0.32, 12, hexc('6FB7E0'), r2=0.25).xf(T(1.25, 0, -0.35)), jitter(sphere(0.2, 8, 5, hexc('F2F0EA')), 0.12, 4).xf(ch(T(1.25, 0.3, -0.35), S(1, 0.4, 1)))])
        return [(fl, np.eye(4)), (wl, np.eye(4)), (shelf, np.eye(4)), (wm, np.eye(4)), (basket, np.eye(4))]
    return _m('room', f)

def dryer_body():
    def f():
        wh = hexc('E9E9E9'); x0, x1 = DX - DW / 2, DX + DW / 2; zc = DZF - DD / 2
        ho = 0.2                     # demi-côté de l'ouverture carrée derrière le hublot
        parts = [box(0.02, DH, DD, wh).xf(T(x0 + 0.01, 0, zc)), box(0.02, DH, DD, wh).xf(T(x1 - 0.01, 0, zc)),
                 box(DW, 0.02, DD, wh).xf(T(DX, DH - 0.02, zc)), box(DW, 0.02, DD, wh).xf(T(DX, 0, zc)),
                 box(DW, DH, 0.02, hexc('E6E6E6')).xf(T(DX, 0, DZF - DD + 0.01)),
                 # façade autour de l'ouverture
                 box(DW, DH - (DY + ho), 0.02, wh).xf(T(DX, DY + ho, DZF - 0.01)),
                 box(DW, DY - ho - 0.17, 0.02, wh).xf(T(DX, 0.17, DZF - 0.01)),
                 box(DW / 2 - ho, 2 * ho, 0.02, wh).xf(T(x0 + (DW / 2 - ho) / 2, DY - ho, DZF - 0.01)),
                 box(DW / 2 - ho, 2 * ho, 0.02, wh).xf(T(x1 - (DW / 2 - ho) / 2, DY - ho, DZF - 0.01)),
                 # bandeau de commande
                 box(DW - 0.04, 0.09, 0.012, hexc('D9DDE1')).xf(T(DX, DH - 0.12, DZF + 0.002)),
                 box(0.16, 0.05, 0.01, hexc('1E2A33'), emit=0.3).xf(T(DX + 0.12, DH - 0.1, DZF + 0.008)),
                 cylinder(0.035, 0.02, 12, hexc('B9C0C6')).xf(ch(T(DX - 0.15, DH - 0.075, DZF + 0.005), Rx(PI / 2))),
                 # tambour (inox) derrière l'ouverture
                 box(2 * ho, 2 * ho, 0.01, hexc('4E565E')).xf(T(DX, DY - ho, DZF - 0.5)),
                 box(0.01, 2 * ho, 0.48, hexc('6E767E'), cull=False).xf(T(DX - ho, DY - ho, DZF - 0.26)),
                 box(0.01, 2 * ho, 0.48, hexc('6E767E'), cull=False).xf(T(DX + ho, DY - ho, DZF - 0.26)),
                 box(2 * ho, 0.01, 0.48, hexc('7E868D'), cull=False).xf(T(DX, DY - ho, DZF - 0.26)),
                 box(2 * ho, 0.01, 0.48, hexc('5E666E'), cull=False).xf(T(DX, DY + ho, DZF - 0.26))]
        parts += [box(0.03, 0.04, 0.3, hexc('8E969D')).xf(T(DX + dx, DY - ho + 0.01, DZF - 0.3)) for dx in (-0.12, 0.12)]   # aubes
        return merge(parts)
    return [(_m('dryer', f), np.eye(4))]

def door(open_=0.0):
    """Hublot, charnière à gauche (x = DX - 0.24) ; open_ 0 fermé, 1 ouvert à ~100°."""
    def f():
        ring = [box(0.05, 0.035, 0.03, hexc('C9CDD1')).xf(ch(Rz(a), T(0.215, 0, 0))) for a in np.linspace(0, 2 * PI, 22, endpoint=False)]
        return merge(ring + [cylinder(0.19, 0.012, 20, hexc('2E3B47'), emit=0.25).xf(ch(T(0, 0, 0.0), Rx(PI / 2)))])
    Mh = ch(T(DX - 0.24, DY, DZF + 0.02), Ry(-1.75 * ease(open_)), T(0.24, 0, 0))
    return [(_m('door', f), Mh)]

def trap(open_=0.0):
    """Trappe du condenseur (bas de façade), charnière en bas, s'ouvre vers +z."""
    m = _m('trap', lambda: merge([box(DW - 0.04, 0.14, 0.015, hexc('ECECEC')), box(0.12, 0.015, 0.01, hexc('A9B0B6')).xf(T(0, 0.11, 0.01))]))
    return [(m, ch(T(DX, 0.02, DZF + 0.005), Rx(PI / 2 * 0.95 * ease(open_))))]

def condenser(out=0.0, M=None, dirty=1.0):
    k = 'cond%.1f' % round(dirty, 1)
    def f():
        fins = [box(0.004, 0.1, 0.32, hexc('9AA3AA')).xf(T(-0.19 + 0.02 * i, 0.005, 0)) for i in range(20)]
        fl = [box(0.03, 0.008, 0.05, hexc('C8C2B6')).xf(T(-0.17 + 0.05 * i, 0.105, -0.12 + 0.07 * j)) for i in range(8) for j in range(4) if (i * 7 + j * 3) % 5 < 4 * dirty]
        return merge([box(0.42, 0.02, 0.34, hexc('7E878F')), box(0.42, 0.1, 0.02, hexc('3A6FC0')).xf(T(0, 0, 0.17))] + fins + fl)
    if M is None: M = T(DX, 0.03, DZF - 0.2 + 0.42 * ease(out))
    return [(_m(k, f), M)]

def lint_filter(up=0.0, lint=1.0, M=None):
    """Filtre à peluches logé en bas de l'ouverture du hublot ; up 0..1 le sort vers le haut."""
    k = 'lint%.1f' % round(lint, 1)
    def f():
        p = [box(0.22, 0.012, 0.13, hexc('5C6670')), box(0.2, 0.004, 0.11, hexc('9AA3AA')).xf(T(0, 0.012, 0))]
        if lint > 0.05:
            p.append(jitter(box(0.19, 0.01 * lint + 0.002, 0.1, hexc('BDB5A8')), 0.12, 6).xf(T(0, 0.014, 0)))
        p.append(box(0.06, 0.01, 0.03, hexc('5C6670')).xf(T(0, 0.004, -0.075)))
        return merge(p)
    if M is None: M = ch(T(DX, DY - 0.17 + 0.35 * ease(up), DZF + 0.01 + 0.15 * ease(up)), Rx(-PI / 2 + 0.4 * ease(up)))
    return [(_m(k, f), M)]

def bars(film=0.0):
    """Capteur d'humidité : deux barres en métal, en bas à l'avant du tambour."""
    m = _m('bars', lambda: merge([box(0.012, 0.012, 0.09, hexc('E3E7EB'), emit=0.35).xf(T(DX + dx, DY - 0.19, DZF - 0.12)) for dx in (-0.04, 0.04)]))
    out = [(m, np.eye(4))]
    if film > 0.05:
        k = 'film%.1f' % round(film, 1)
        out.append((_m(k, lambda: merge([box(0.018, 0.006, 0.096, lerp(hexc('E3E7EB'), hexc('C9B25A'), film)).xf(T(DX + dx, DY - 0.177, DZF - 0.12)) for dx in (-0.04, 0.04)])), np.eye(4)))
    return out

def tshirt(M, wet=1.0):
    k = 'ts%.1f' % round(wet, 1)
    col = lerp(hexc('E85A4F'), hexc('A8322A'), wet)
    return [(_m(k, lambda: merge([box(0.24, 0.3, 0.02, col), box(0.1, 0.08, 0.02, col).xf(ch(T(-0.15, 0.24, 0), Rz(0.5))), box(0.1, 0.08, 0.02, col).xf(ch(T(0.15, 0.24, 0), Rz(-0.5)))])), M)]

def cloth(M):
    return [(_m('cloth', lambda: jitter(box(0.08, 0.02, 0.06, hexc('5BB0E0')), 0.15, 3)), M)]

def vinegar(M):
    return [(_m('vin', lambda: merge([cylinder(0.04, 0.2, 10, hexc('F2F5F7'), emit=0.2), cylinder(0.02, 0.04, 8, hexc('E04A3A')).xf(T(0, 0.2, 0)),
                                       box(0.06, 0.07, 0.002, hexc('5FA8E0')).xf(T(0, 0.07, 0.041))])), M)]

def softener(M):
    return [(_m('soft', lambda: merge([box(0.1, 0.22, 0.07, hexc('E870A8')), cylinder(0.025, 0.04, 8, hexc('FFFFFF')).xf(T(0.0, 0.22, 0))])), M)]

def brush(M):
    return [(_m('br', lambda: merge([box(0.16, 0.03, 0.04, hexc('8A5A2E')), box(0.15, 0.03, 0.035, hexc('2B2B2B')).xf(T(0, -0.03, 0))])), M)]

def manual(M):
    return [(_m('man', lambda: merge([box(0.16, 0.22, 0.01, hexc('FFFFFF')), box(0.12, 0.02, 0.003, hexc('3A6FC0')).xf(T(0, 0.17, 0.006)),
                                       box(0.12, 0.008, 0.003, hexc('9A9A9A')).xf(T(0, 0.12, 0.006)), box(0.12, 0.008, 0.003, hexc('9A9A9A')).xf(T(0, 0.09, 0.006))])), M)]

def plug(M):
    return [(_m('plug', lambda: merge([box(0.05, 0.06, 0.03, hexc('F2F2F2')), cylinder(0.004, 0.03, 6, hexc('C9A64A')).xf(T(-0.012, 0.06, 0)),
                                        cylinder(0.004, 0.03, 6, hexc('C9A64A')).xf(T(0.012, 0.06, 0)), _seg((0, 0, 0), (0.0, -0.3, 0.1), 0.008, hexc('F2F2F2'))])), M)]

def dripping(tv, t0, t1, src, every=0.12, seed=3, floor=0.0):
    return drops(tv, t0, t1, [src, (src[0] + 0.06, src[1], src[2]), (src[0] - 0.07, src[1], src[2])], every, seed, g=6, floor=floor,
                 mesh=_m('dro', lambda: sphere(0.009, 6, 4, hexc('8FC4EE'), emit=0.45, cast=False)))

def rpose(tv, **kw):
    d = dict(pos=ROG, yaw=face(ROG, CAMP, 0.15), armL=(0.2, 0.1), armR=(0.2, 0.1), brow=0.2, mouth=talk(tv), t=tv); d.update(kw); return d

def base(door_open=0.0, trap_open=0.0, cond_out=0.0, extra=(), lint_up=0.0, lint=1.0, film=0.0, cond=True, show_lint=True):
    it = list(room()) + dryer_body() + door(door_open) + trap(trap_open) + bars(film)
    if cond: it += condenser(cond_out)
    if show_lint: it += lint_filter(lint_up, lint)
    return it + list(extra)

def step_badge(img, n, tv, t0):
    ov.paste(img, ov.pill(f"{n}/3", 64, ov.ORANGE), 150, 520, scale=ov.pop(tv - t0))

# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : le hublot s'ouvre, on sort un t-shirt encore humide qui goutte."""
    u = ease(at(tv, 0.0, 0.5)); pull = ease(at(tv, 0.4, 1.3))
    Mt = ch(T(DX + 0.05 * pull, DY - 0.08 + 0.12 * pull, DZF - 0.15 + 0.3 * pull), Rx(-0.2))
    items = base(door_open=u, extra=tshirt(Mt) + (dripping(tv, 1.0, T_TR, (DX + 0.05, DY + 0.05, DZF + 0.3), floor=0.0) if tv > 0.9 else []) +
                 smoke(tv, 0.2, T_TR, (DX, DY, DZF + 0.1), 5, 1.2, (0, 0.2, 0.05), 0.08, 0.005, 0.015, (0.95, 0.95, 0.97), (0.9, 0.9, 0.92), 4))
    cam = cam_lerp(((DX + 0.35, 1.1, 1.6), (DX, 0.55, DZF), 46), ((DX + 0.2, 0.95, 1.1), (DX + 0.03, 0.6, DZF), 44), ease(at(tv, 0, T_CH)))
    def post(img, cam):
        if tv > 1.0: ov.paste(img, ov.pill("ENCORE HUMIDE", 58, BLUE), W / 2, 1480, scale=ov.pop(tv - 1.0))
    return items, cam, env(), post

def S2(tv):
    """Roger : « Change pas ton sèche-linge ! »"""
    items = base(door_open=1.0) + rog(**rpose(tv, armR=(0.5, 1.45), elbowR=0.3, brow=0.7))[0]
    cam = cam_lerp(*CAM_ROG, at(tv, T_CH, T_TR + 0.3))
    def post(img, cam):
        ov.paste(img, ov.pill("NE LE CHANGE PAS !", 56, HOT), W / 2, 1480, scale=ov.pop(tv - T_CH - 0.1))
    return items, cam, env(), post

def S3(tv):
    """3 vérifs, 5 minutes ; la 3e, presque personne ne la connaît (boucle ouverte)."""
    items = base(door_open=0.0)
    cam = cam_lerp(CAM_D, ((DX + 0.12, 0.9, 1.1), (DX, 0.5, DZF), 44), at(tv, T_TR, T_PR))
    def post(img, cam):
        rows = [("1/3", "", DARK), ("2/3", "", DARK), ("3/3", "?" if tv >= T_ET1 else "", HOT)]
        card(img, rows, at(tv, T_TR, T_TR + 0.8), 540, 800, 560, "3 VÉRIFS · 5 MIN", hl=2 if tv >= T_ET1 else None, fs=56)
        k = K("personne") - 0.2
        if tv >= k: ov.paste(img, ov.pill("PRESQUE PERSONNE LA CONNAÎT", 46, HOT), W / 2, 300, scale=ov.pop(tv - k))
    return items, cam, env(), post

def S4(tv):
    """1/3 : le filtre à peluches, dans la porte (on le sort)."""
    up = ease(at(tv, K("filtre") - 0.1, T_TU - 0.2))
    items = base(door_open=1.0, lint_up=up)
    cam = cam_lerp(CAM_DOOR, ((DX + 0.08, 0.85, DZF + 1.05), (DX, 0.55, DZF), 40), at(tv, T_PR, T_TU))
    def post(img, cam):
        step_badge(img, 1, tv, T_PR)
        ov.paste(img, ov.pill("FILTRE À PELUCHES", 58, DARK), W / 2, 300, scale=ov.pop(tv - T_PR - 0.2))
    return items, cam, env(), post

LM = ch(T(DX, 0.85, DZF + 0.22), Rx(0.5))         # filtre tenu devant le hublot
def S5(tv):
    """À chaque cycle : la couche de peluches s'enlève d'un bloc."""
    lint = 1.0 - ease(at(tv, T_TU + 0.4, T_TU + 1.6))
    peel = ease(at(tv, T_TU + 0.4, T_TU + 1.6))
    felt = [(_m('lint_felt', lambda: jitter(box(0.19, 0.012, 0.1, hexc('BDB5A8')), 0.12, 6)), ch(LM, T(0.05 * peel, 0.016 + 0.12 * peel, -0.02 * peel), Rz(0.5 * peel)))] if peel < 0.98 else []
    items = base(door_open=1.0, show_lint=False, extra=lint_filter(lint=0.0, M=LM) + felt)
    cam = cam_lerp(((DX + 0.06, 1.2, DZF + 1.0), (DX, 0.85, DZF + 0.2), 38), ((DX + 0.05, 1.12, DZF + 0.88), (DX, 0.86, DZF + 0.2), 36), at(tv, T_TU, T_UN))
    def post(img, cam):
        step_badge(img, 1, tv, T_PR)
        ov.paste(img, ov.pill("À CHAQUE CYCLE", 62, GRN), W / 2, 300, scale=ov.pop(tv - T_TU - 0.1))
        k = K("Pas") - 0.1
        if tv >= k:
            ov.paste(img, ov.pill("PAS 1 FOIS PAR MOIS", 54, HOT), W / 2, 1480, scale=ov.pop(tv - k))
    return items, cam, env(), post

def S6(tv):
    """Filtre plein : l'air chaud ne passe plus, la machine tourne pour rien (horloge qui défile)."""
    items = base(door_open=0.0)
    cam = cam_lerp(((DX + 0.25, 1.0, 1.6), (DX, 0.5, DZF), 44), CAM_D, at(tv, T_UN, T_DEU))
    def post(img, cam):
        step_badge(img, 1, tv, T_PR)
        ov.paste(img, ov.pill("FILTRE PLEIN", 62, HOT), W / 2, 300, scale=ov.pop(tv - T_UN))
        x, y = proj(cam, (DX, DY, DZF + 0.02))
        k = K("chaud") - 0.3
        if tv >= k:
            ov.arrow(img, [(x - 300, y - 40), (x - 60, y - 40)], at(tv, k, k + 0.4), (255, 140, 60))
            if tv >= k + 0.5: ov.paste(img, ov.cross_icon(70), x - 20, y - 40, scale=ov.pop(tv - k - 0.5))
        kr = K("tourne") - 0.2
        if tv >= kr:
            hrs = 1 + int(2.9 * at(tv, kr, T_DEU))
            ov.paste(img, ov.pill(f"{hrs} H ET TOUJOURS HUMIDE", 52, BLUE), W / 2, 1480, scale=ov.pop(tv - kr))
    return items, cam, env(), post

def S7(tv):
    """2/3 : le condenseur, en bas, derrière la trappe (elle s'ouvre)."""
    o = ease(at(tv, K("trappe") - 0.5, K("trappe") + 0.3))
    items = base(trap_open=o)
    cam = cam_lerp(((DX + 0.15, 0.75, DZF + 1.7), (DX, 0.2, DZF), 44), CAM_LOW, at(tv, T_DEU, T_TOI))
    def post(img, cam):
        step_badge(img, 2, tv, T_DEU)
        ov.paste(img, ov.pill("LE CONDENSEUR", 62, DARK), W / 2, 300, scale=ov.pop(tv - T_DEU - 0.1))
        k = K("trappe") - 0.3
        if tv >= k:
            x, y = proj(cam, (DX, 0.1, DZF + 0.02)); ov.ring(img, x, y, 260, 110, at(tv, k, k + 0.5), HOT)
    return items, cam, env(), post

def S8(tv):
    """Question à ~25 s : « Tu l'as déjà sorti, ton condenseur ? Écris juste oui ou non. »"""
    items = base(trap_open=1.0) + rog(**rpose(tv, armR=(0.9, 1.1), elbowR=0.6, brow=0.5, yaw=face(ROG, CAMP, -0.1)))[0]
    cam = cam_lerp(*CAM_ROG, at(tv, T_TOI, T_MA))
    def post(img, cam):
        ov.paste(img, ov.text_img("DÉJÀ SORTI TON", 92, ov.WHITE), W / 2, 250, scale=ov.pop(tv - T_TOI))
        ov.paste(img, ov.text_img("CONDENSEUR ?", 100, ov.YEL), W / 2, 370, scale=ov.pop(tv - T_TOI - 0.3))
        if tv >= T_ECR - 0.2:
            card(img, [("OUI", "", GRN), ("NON", "", HOT)], at(tv, T_ECR - 0.2, T_ECR + 0.6), 540, 1580, 640, "EN COMMENTAIRE", fs=60)
    return items, cam, env(), post

CW = (DX + 0.0, 0.03, DZF + 0.45)           # condenseur sorti, posé devant
def S9(tv):
    """Machine débranchée et froide ; on sort le condenseur, on le rince à l'eau tiède."""
    o = ease(at(tv, K("sors") - 0.3, K("sors") + 0.4))
    k_r = K("rinces") - 0.2; clean = at(tv, k_r + 0.3, T_PAS2)
    if tv < k_r:
        cn = condenser(o)
    else:
        cn = condenser(M=T(*CW), dirty=1.0 - clean) + drops(tv, k_r, T_PAS2, [(CW[0] + dx, 0.45, CW[2] + dz) for dx in (-0.12, 0, 0.12) for dz in (-0.08, 0.08)],
                                                             0.02, 5, g=7, floor=0.14, mesh=_m('dro', lambda: sphere(0.009, 6, 4, hexc('8FC4EE'), emit=0.45, cast=False)))
    items = base(trap_open=1.0, cond=False, extra=cn + plug(T(DX - 0.45, 0.25 + 0.05 * at(tv, T_MA, T_MA + 0.5), DZF + 0.1)))
    cam = cam_lerp(CAM_LOW, ((DX + 0.15, 0.78, DZF + 1.8), (DX, 0.1, DZF + 0.35), 44), at(tv, T_MA, T_PAS2))
    def post(img, cam):
        step_badge(img, 2, tv, T_DEU)
        ov.paste(img, ov.pill("DÉBRANCHÉE + FROIDE", 56, DARK), W / 2, 300, scale=ov.pop(tv - T_MA))
        if tv >= k_r: ov.paste(img, ov.pill("EAU TIÈDE", 62, BLUE), W / 2, 1480, scale=ov.pop(tv - k_r))
    return items, cam, env(), post

def S10(tv):
    """Pas de brosse dure ; on le laisse sécher avant de le remettre."""
    back = ease(at(tv, K("remettre") - 0.6, T_SI - 0.1))
    M = T(CW[0], 0.03, lerp(CW[2], DZF - 0.2, back))
    items = base(trap_open=1.0, cond=False, extra=condenser(M=M, dirty=0.0) +
                 (brush(ch(T(CW[0] + 0.25, 0.3, CW[2] + 0.05), Rz(0.4))) if tv < K("sécher") else []))
    cam = cam_lerp(((DX + 0.15, 0.78, DZF + 1.8), (DX, 0.1, DZF + 0.35), 44), CAM_LOW, at(tv, T_PAS2, T_SI))
    def post(img, cam):
        step_badge(img, 2, tv, T_DEU)
        if tv < K("sécher"):
            ov.paste(img, ov.pill("PAS DE BROSSE DURE", 56, HOT), W / 2, 300, scale=ov.pop(tv - T_PAS2))
            x, y = proj(cam, (CW[0] + 0.25, 0.3, CW[2] + 0.05)); ov.paste(img, ov.cross_icon(70), x, y - 60, scale=ov.pop(tv - T_PAS2 - 0.3))
        else:
            k = K("sécher") - 0.1
            ov.paste(img, ov.pill("SÈCHE AVANT DE REMETTRE", 50, GRN), W / 2, 300, scale=ov.pop(tv - k))
    return items, cam, env(), post

def S11(tv):
    """Modèle à pompe à chaleur : notice d'abord."""
    u = ease(at(tv, T_SI, T_SI + 0.5))
    items = base(trap_open=1.0 - u, extra=manual(ch(T(DX - 0.05, 0.98 - 0.0 * u, DZF + 0.25 - 0.25 * (1 - u)), Rx(-0.3))))
    cam = cam_lerp(((DX + 0.15, 1.3, DZF + 1.5), (DX, 0.85, DZF + 0.1), 42), ((DX + 0.12, 1.25, DZF + 1.3), (DX - 0.03, 0.9, DZF + 0.2), 40), at(tv, T_SI, T_ET2))
    def post(img, cam):
        step_badge(img, 2, tv, T_DEU)
        ov.paste(img, ov.pill("POMPE À CHALEUR ?", 58, BLUE), W / 2, 300, scale=ov.pop(tv - T_SI))
        k = K("notice") - 0.3
        if tv >= k: ov.paste(img, ov.pill("LIS LA NOTICE D'ABORD", 52, DARK), W / 2, 1480, scale=ov.pop(tv - k))
    return items, cam, env(), post

def S12(tv):
    """Roger : « Et la troisième, c'est là que ça devient malin. »"""
    items = base() + rog(**rpose(tv, armR=(0.9, 1.2), elbowR=0.9, brow=0.6, mouth=talk(tv)))[0]
    cam = cam_lerp(CAM_ROG[1], ((0.12, 1.42, 2.7), (0.12, 1.2, -0.3), 46), at(tv, T_ET2, T_DANS))
    def post(img, cam):
        step_badge(img, 3, tv, T_ET2)
        ov.paste(img, ov.pill("LA PÉPITE", 66, ov.ORANGE), W / 2, 1480, scale=ov.pop(tv - T_ET2 - 0.2))
    return items, cam, env(), post

CAM_IN = ((DX + 0.03, DY + 0.25, DZF + 0.75), (DX, DY - 0.17, DZF - 0.12), 38)
CAM_IN2 = ((DX + 0.03, DY + 0.15, DZF + 0.55), (DX, DY - 0.18, DZF - 0.12), 34)
def S13(tv):
    """3/3 : dans le tambour, deux barres en métal = le capteur d'humidité."""
    items = base(door_open=1.0, show_lint=False, film=0.0)
    cam = cam_lerp(((DX + 0.08, DY + 0.35, DZF + 1.2), (DX, DY - 0.1, DZF - 0.1), 42), CAM_IN, at(tv, T_DANS, T_ADO))
    def post(img, cam):
        step_badge(img, 3, tv, T_ET2)
        k = K("barres") - 0.3
        if tv >= k:
            x, y = proj(cam, (DX, DY - 0.19, DZF - 0.12)); ov.ring(img, x, y, 190, 110, at(tv, k, k + 0.5), HOT)
        if tv >= T_CEST - 0.1: ov.paste(img, ov.pill("CAPTEUR D'HUMIDITÉ", 58, DARK), W / 2, 300, scale=ov.pop(tv - T_CEST + 0.1))
    return items, cam, env(), post

def S14(tv):
    """L'adoucissant laisse un film ; la machine croit que c'est sec et s'arrête trop tôt."""
    f = ease(at(tv, T_ADO + 0.2, T_ADO + 1.2))
    kc = K("croit") - 0.2
    if tv < kc:
        items = base(door_open=1.0, show_lint=False, film=f, extra=softener(ch(T(DX + 0.25, 0.86, DZF + 0.2), Rz(0.3))))
        cam = cam_lerp(CAM_IN, CAM_IN2, at(tv, T_ADO, kc))
    else:
        items = base(door_open=0.0)
        cam = cam_lerp(((DX + 0.1, 0.95, DZF + 0.95), (DX + 0.05, 0.72, DZF), 40), ((DX + 0.1, 0.92, DZF + 0.8), (DX + 0.08, 0.72, DZF), 38), at(tv, kc, T_UN2))
    def post(img, cam):
        step_badge(img, 3, tv, T_ET2)
        if tv < kc:
            ov.paste(img, ov.pill("FILM D'ADOUCISSANT", 56, (200, 90, 150)), W / 2, 300, scale=ov.pop(tv - T_ADO - 0.1))
        else:
            x, y = proj(cam, (DX + 0.12, DH - 0.075, DZF + 0.01))
            ov.paste(img, ov.text_img("SEC", 60, (120, 255, 160)), x, y, scale=ov.pop(tv - kc))
            ov.paste(img, ov.pill("ELLE CROIT QUE C'EST SEC", 50, DARK), W / 2, 300, scale=ov.pop(tv - kc))
            k = K("trop") - 0.2
            if tv >= k: ov.paste(img, ov.pill("STOP TROP TÔT", 60, HOT), W / 2, 1480, scale=ov.pop(tv - k))
    return items, cam, env(), post

def S15(tv):
    """Preuve : chiffon doux + vinaigre blanc, on frotte, les barres brillent."""
    t0 = K("frottes") - 0.3
    f = 1.0 - ease(at(tv, t0, T_FR))
    a = (tv - t0) * 9
    cp = (DX + 0.04 * math.sin(a), DY - 0.165, DZF - 0.1 + 0.03 * math.sin(a * 0.5)) if tv >= t0 else (DX + 0.12, DY - 0.1, DZF + 0.12)
    items = base(door_open=1.0, show_lint=False, film=f, extra=cloth(T(*cp)) + vinegar(T(DX + 0.24, 0.86, DZF + 0.22)))
    cam = cam_lerp(CAM_IN, CAM_IN2, at(tv, T_UN2, T_FR))
    def post(img, cam):
        step_badge(img, 3, tv, T_ET2)
        ov.paste(img, ov.pill("CHIFFON DOUX", 58, BLUE), W / 2, 300, scale=ov.pop(tv - T_UN2))
        k = K("vinaigre") - 0.2
        if tv >= k: ov.paste(img, ov.pill("+ UN PEU DE VINAIGRE BLANC", 48, GRN), W / 2, 1480, scale=ov.pop(tv - k))
        if f < 0.3:
            x, y = proj(cam, (DX, DY - 0.18, DZF - 0.12)); ov.glow(img, x, y, 140, (255, 255, 230), 0.5 * (1 - f))
    return items, cam, env(), post

def S16(tv):
    """Franchement, ça change tout : le linge sort sec (t-shirt clair, plus de gouttes), check."""
    pull = ease(at(tv, T_LIN, T_LIN + 0.8))
    Mt = ch(T(DX + 0.05 * pull, DY - 0.08 + 0.12 * pull, DZF - 0.15 + 0.3 * pull), Rx(-0.2))
    items = base(door_open=1.0, extra=tshirt(Mt, wet=0.0))
    cam = cam_lerp(((DX + 0.2, 0.95, 1.1), (DX + 0.03, 0.6, DZF), 44), ((DX + 0.18, 0.95, 0.95), (DX + 0.03, 0.65, DZF), 42), at(tv, T_LIN, T_Q))
    def post(img, cam):
        ov.paste(img, ov.pill("BIEN SEC", 66, GRN), W / 2, 1480, scale=ov.pop(tv - T_LIN - 0.3))
        ov.paste(img, ov.check_icon(80), 820, 560, scale=ov.pop(tv - T_LIN - 0.5))
    return items, cam, env(), post

def S17(tv):
    """Question finale : Roger donne son choix."""
    up = 0.3 + 1.9 * at(tv, K("toi") - 0.3, K("toi") + 0.1) if 'toi' in [w.strip(',.?! ') for w, s, e in WORDS] else 0.3
    items = base(trap_open=1.0) + rog(**rpose(tv, armR=(up, 0.1), armL=(0.3, 0.9), elbowL=1.5, brow=0.35,
                                              mouth=max(talk(tv), 0.25) if tv < VEND else 0.5, blush=1.0 if tv > VEND else 0.0))[0]
    cam = cam_lerp(*CAM_ROG, at(tv, T_Q, VEND + TAIL))
    def post(img, cam):
        k = K("Et", 3) - 0.2
        if tv >= k:
            card(img, [("OUI", "", GRN), ("NON", "", HOT)], at(tv, k, k + 0.6), 540, 1620, 600, None, hl=None, fs=60)
    return items, cam, env(), post

SHOTS = [(T_CH, S1), (T_TR, S2), (T_PR, S3), (T_TU, S4), (T_UN, S5), (T_DEU, S6), (T_TOI, S7), (T_MA, S8), (T_PAS2, S9), (T_SI, S10),
         (T_ET2, S11), (T_DANS, S12), (T_ADO, S13), (T_UN2, S14), (T_LIN, S15), (T_Q, S16), (99, S17)]

def sfx(P):
    P(aud.clunk(), 0.1, 0.4); P(aud.rainnoise(1.5), 1.0, 0.15)
    P(aud.pop(), T_CH, 0.6); P(aud.pop(), T_TR, 0.5); P(aud.ding(), K("personne"), 0.4)
    P(aud.pop(), T_PR, 0.5); P(aud.clunk(), K("filtre"), 0.3); P(aud.pop(), T_TU, 0.4); P(aud.thud(), K("Pas"), 0.4)
    P(aud.pop(), T_UN, 0.4); P(aud.wind(1.2), K("chaud") - 0.3, 0.2)
    for k in range(8): P(aud.tick(), K("tourne") + 0.2 * k, 0.3)
    P(aud.pop(), T_DEU, 0.5); P(aud.clunk(), K("trappe"), 0.4); P(aud.pop(), T_TOI, 0.6); P(aud.pop(), T_ECR, 0.5)
    P(aud.clunk(), K("sors"), 0.4); P(aud.rainnoise(1.6), K("rinces"), 0.3); P(aud.thud(), T_PAS2, 0.4); P(aud.clunk(), K("remettre"), 0.4)
    P(aud.pop(), T_SI, 0.4); P(aud.pop(), T_ET2, 0.6); P(aud.riser(0.8), T_DANS - 0.6, 0.25); P(aud.ding(), K("barres"), 0.4)
    P(aud.pop(), T_ADO, 0.4); P(aud.beep(0.25, 900), K("croit"), 0.4); P(aud.thud(), K("trop"), 0.4)
    P(aud.pop(), T_UN2, 0.4); P(aud.ding(), T_LIN - 0.3, 0.5); P(aud.pop(), T_LIN, 0.5); P(aud.pop(), T_Q, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_seche')
