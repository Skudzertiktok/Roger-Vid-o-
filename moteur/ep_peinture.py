"""Épisode court (30 s, 12 h) : « Tu laves ton rouleau entre deux couches ? Laisse tomber ! » — on essore le rouleau sur la grille du bac,
on le glisse dans un sac plastique bien fermé, sans air : la peinture ne sèche pas ; deux heures plus tard, le rouleau est souple, on repart.
Ça tient jusqu'au lendemain ; après, on le lave.
Sources : 4murs (« ne nettoyez pas le rouleau entre deux couches, mettez-le dans un sac plastique ou du cellophane »), Castorama (fiche rouleau :
essorer puis sac plastique fermé entre deux couches), Hornbach (sac fermé hermétiquement pour les pauses), Gamma (au-delà de deux jours, nettoyer)."""
from epcore import *
from set_cuisine import kitchen, env_kitchen, TOP, SX, SZ
from w_peinture import WORDS, VEND, M
from kit import make_K, make_talk, face, card

OFF, TAIL = 0.3, 1.2
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("oui", "ou", "non", "!"), "OUI OU NON !"), (("vingt", "minutes"), "20 MINUTES"), (("Deux", "heures"), "2 HEURES"),
         (("sac", "plastique."), "SAC PLASTIQUE."), (("deux", "couches", "?"), "DEUX COUCHES ?")]
HL = {"LAVES", "ROULEAU", "COUCHES ?", "TOMBER !", "20 MINUTES", "L'ÉVIER.", "SAC PLASTIQUE.", "ESSORES", "GRILLE", "SAC,", "FERMES",
      "AIR.", "FRAÎCHE,", "SÈCHE", "2 HEURES", "SOUPLE,", "DIRECT.", "LENDEMAIN.", "LAVES.", "OUI OU NON !"}
SUBS = build_subs(WORDS, MERGE)

T_LT = K("Laisse"); T_FR = K("Franchement"); T_TRUC = K("Le"); T_ESS = K("Tu", 2); T_GL = K("Tu", 3); T_LA = K("Et")
T_2H = K("Deux"); T_SOU = K("souple"); T_CA = K("Ça"); T_APR = K("Après"); T_Q = K("Tu", 4); T_ECR = K("Écris")
HOOK = ("TU LAVES TON ROULEAU", "ENTRE 2 COUCHES ?", T_LT)
CTA = ("TU LE SAVAIS,", "ÇA ?", T_Q)

BLUE = (40, 120, 230); HOT = (232, 64, 52); GRN = (40, 160, 80); DARK = (30, 30, 40)
PAINT = hexc('62B58A')
ZW = -2.30                                  # face du mur du fond du salon
WX0, WX1, WY0, WY1 = -1.75, -0.75, 0.45, 1.65  # zone repeinte
TRAY = np.array((-0.55, 0.0, -1.55))        # bac à peinture au sol
ROG = (0.35, 0, -1.2); CAMP = (0.2, 1.45, 1.9)
CAM_ROG = (((0.4, 1.4, 1.9), (0.35, 1.05, -1.4), 50), ((0.4, 1.38, 1.6), (0.35, 1.07, -1.4), 48))
TAP = np.array((SX, TOP + 0.31, SZ - 0.05))
_C = {}

def _m(k, f):
    if k not in _C: _C[k] = f()
    return _C[k]

def sub_y(tv):
    return 1080 if (T_LT <= tv < T_FR) or (T_TRUC <= tv < T_ESS) or tv >= T_APR else 1320

def env_s():
    return env_room(0.25)

# ---------------------------------------------------------------- accessoires
def roller(M, paint=1.0):
    """Rouleau : manchon horizontal (axe x, centre à l'origine), monture qui descend vers le manche."""
    k = 'rl%.1f' % round(paint, 1)
    col = lerp(hexc('F2EEE4'), PAINT, paint)
    m = _m(k, lambda: merge([cylinder(0.045, 0.2, 12, col).xf(ch(T(-0.1, 0, 0), Rz(-PI / 2))),
                             cylinder(0.006, 0.04, 6, hexc('B8BEC4')).xf(ch(T(0.1, 0, 0), Rz(-PI / 2))),
                             cylinder(0.006, 0.2, 6, hexc('B8BEC4')).xf(T(0.14, -0.2, 0)),
                             cylinder(0.018, 0.16, 8, hexc('E0533D')).xf(T(0.14, -0.36, 0))]))
    return [(m, M)]

def tray(paint=1.0):
    m = _m('tray', lambda: merge([box(0.36, 0.05, 0.46, hexc('2F6FE0')),
                                  box(0.32, 0.004, 0.18, PAINT, cast=False).xf(T(0, 0.05, 0.12))] +
                                 [box(0.3, 0.006, 0.012, hexc('9DB7E8'), cast=False).xf(T(0, 0.052, -0.18 + 0.035 * k)) for k in range(7)]))
    return [(m, T(*TRAY))]

GRID = TRAY + np.array((0, 0.09, -0.08))     # centre de la grille (manchon posé dessus)

def bag(M, air=1.0, tied=0.0):
    """Sac plastique translucide autour du manchon ; air 1 (gonflé) .. 0 (plaqué)."""
    k = 'bag%.1f' % round(air, 1)
    s = 1.0 + 0.35 * air
    m = _m(k, lambda: merge([box(0.25, 0.1 * s, 0.1 * s, lerp(hexc('E4EDF3'), PAINT, 0.35 * (1 - air)), emit=0.3, cast=False).xf(T(0.0, -0.05 * s, 0))]))
    out = [(m, M)]
    if tied > 0.05:
        out.append((_m('knot', lambda: sphere(0.022, 6, 4, hexc('C8D6E2'), emit=0.3)), ch(M, T(0.17, -0.02, 0), S(tied))))
    return out

def painted(u):
    """Bandes vertes posées par le rouleau sur le mur (u 0..1)."""
    if u <= 0.01: return []
    out = []; nb = 5; bw = (WX1 - WX0) / nb
    for i in range(nb):
        v = clamp01(u * nb - i)
        if v <= 0: break
        h = (WY1 - WY0) * v
        out.append((_m('band', lambda: box(1, 1, 0.004, PAINT, base=True, cast=False)), ch(T(WX0 + (i + 0.5) * bw, WY0, ZW + 0.003), S(bw * 1.02, h, 1))))
    return out

def wall_roll_M(u):
    nb = 5; bw = (WX1 - WX0) / nb
    i = min(nb - 1, int(u * nb)); v = clamp01(u * nb - i)
    return ch(T(WX0 + (i + 0.5) * bw - 0.02, WY0 + (WY1 - WY0) * v, ZW + 0.05), Rx(-0.15))

def tap_water(tv, t0, t1, green=1.0):
    col = lerp(hexc('8FC4EE'), PAINT, green)
    k = 'wd%.1f' % round(green, 1)
    mesh = _m(k, lambda: sphere(0.009, 6, 4, col, emit=0.35, cast=False))
    return drops(tv, t0, t1, [TAP + np.array((dx, 0, 0)) for dx in (-0.006, 0, 0.006)], 0.012, 3, g=7.0, floor=0.72, mesh=mesh)

def salon(extra=(), paint_u=0.0):
    return list(room(False)['static']) + painted(paint_u) + tray() + list(extra)

def rpose(tv, **kw):
    d = dict(pos=ROG, yaw=face(ROG, CAMP, -0.1), armL=(0.2, 0.1), armR=(0.2, 0.1), brow=0.2, mouth=talk(tv), t=tv); d.update(kw); return d

# ---------------------------------------------------------------- plans
CAM_SINK = ((SX + 0.28, TOP + 0.62, SZ + 0.62), (SX, TOP + 0.08, SZ - 0.02), 44)

def S1(tv):
    """Accroche : le rouleau sous le robinet, l'eau verte qui part dans l'évier."""
    sp = tv * 9
    Mr = ch(T(SX - 0.02, TOP + 0.08 + 0.015 * math.sin(sp), SZ + 0.02), Ry(0.5), Rx(0.25 * math.sin(sp)))
    items = list(kitchen()) + roller(Mr, paint=0.7) + tap_water(tv, -1, T_LT + 1, 0.0) + \
        drops(tv, -1, T_LT + 1, [(SX - 0.06, TOP + 0.05, SZ + 0.02), (SX + 0.05, TOP + 0.05, SZ)], 0.05, 5, g=5, floor=0.72,
              mesh=_m('gd', lambda: sphere(0.012, 6, 4, PAINT, emit=0.3, cast=False)))
    cam = cam_lerp(((SX + 0.36, TOP + 0.75, SZ + 0.85), (SX, TOP + 0.05, SZ), 46), CAM_SINK, ease(at(tv, 0, T_LT)))
    return items, cam, env_kitchen(), lambda img, cam: None

def S2(tv):
    """Roger : « Laisse tomber ! »"""
    wag = math.sin(tv * 14) * 0.25
    items = salon(paint_u=0.5) + rog(**rpose(tv, armR=(0.5 + wag, 1.3), elbowR=1.2, brow=-0.3))[0]
    cam = cam_lerp(*CAM_ROG, at(tv, T_LT, T_FR + 0.3))
    def post(img, cam):
        ov.paste(img, ov.pill("LAISSE TOMBER !", 62, HOT), W / 2, 1480, scale=ov.pop(tv - T_LT - 0.1))
    return items, cam, env_s(), post

def S3(tv):
    """20 minutes perdues, de la peinture dans l'évier."""
    sp = tv * 9
    Mr = ch(T(SX - 0.02, TOP + 0.08 + 0.015 * math.sin(sp), SZ + 0.02), Ry(0.5), Rx(0.25 * math.sin(sp)))
    items = list(kitchen()) + roller(Mr, paint=0.5) + tap_water(tv, T_FR - 1, T_TRUC + 1, 0.0) + \
        drops(tv, T_FR - 1, T_TRUC + 1, [(SX - 0.06, TOP + 0.05, SZ + 0.02), (SX + 0.05, TOP + 0.05, SZ)], 0.05, 6, g=5, floor=0.72,
              mesh=_m('gd', lambda: sphere(0.012, 6, 4, PAINT, emit=0.3, cast=False)))
    cam = cam_lerp(CAM_SINK, ((SX + 0.2, TOP + 0.5, SZ + 0.45), (SX, TOP + 0.02, SZ - 0.02), 42), at(tv, T_FR, T_TRUC))
    def post(img, cam):
        ov.paste(img, ov.pill("20 MINUTES PERDUES", 58, DARK), W / 2, 300, scale=ov.pop(tv - T_FR - 0.2))
        if tv >= K("peinture") - 0.2:
            ov.paste(img, ov.pill("+ DE LA PEINTURE DANS L'ÉVIER", 48, HOT), W / 2, 1480, scale=ov.pop(tv - K("peinture") + 0.2))
            ov.paste(img, ov.cross_icon(80), 820, 560, scale=ov.pop(tv - K("peinture")))
    return items, cam, env_kitchen(), post

def S4(tv):
    """Roger brandit un sac plastique."""
    it, anc = rog(**rpose(tv, armR=(0.35, 1.5), elbowR=0.6, armL=(0.2, 0.3), brow=0.5))
    hp = anc['handR'][:3, 3]
    items = salon(paint_u=0.5) + it + bag(T(hp[0], hp[1] + 0.06, hp[2] + 0.04), air=1.0)
    cam = cam_lerp(*CAM_ROG, at(tv, T_TRUC - 0.3, T_ESS))
    def post(img, cam):
        ov.paste(img, ov.pill("UN SIMPLE SAC PLASTIQUE", 54, BLUE), W / 2, 1480, scale=ov.pop(tv - T_TRUC - 0.3))
    return items, cam, env_s(), post

CAM_TRAY = ((TRAY[0] + 0.45, 0.95, TRAY[2] + 0.95), (TRAY[0], 0.08, TRAY[2] - 0.04), 44)
CAM_TRAY2 = ((TRAY[0] + 0.35, 0.8, TRAY[2] + 0.78), (TRAY[0], 0.1, TRAY[2] - 0.06), 42)

def S5(tv):
    """On essore le rouleau sur la grille du bac (va-et-vient)."""
    z = 0.07 * math.sin((tv - T_ESS) * 7)
    Mr = ch(T(GRID[0] - 0.05, GRID[1] + 0.005, GRID[2] + z), Rx(-1.0))
    items = salon(paint_u=0.5) + roller(Mr) + \
        drops(tv, T_ESS, T_GL, [GRID + (-0.08, -0.02, 0.05), GRID + (0.0, -0.02, 0.08)], 0.12, 7, g=3, floor=0.055,
              mesh=_m('gd', lambda: sphere(0.012, 6, 4, PAINT, emit=0.3, cast=False)))
    cam = cam_lerp(CAM_TRAY, CAM_TRAY2, at(tv, T_ESS, T_GL))
    def post(img, cam):
        ov.paste(img, ov.pill("ESSORE SUR LA GRILLE", 58, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_ESS))
    return items, cam, env_s(), post

HOLD = TRAY + np.array((0.0, 0.42, 0.12))

def S6(tv):
    """Le rouleau entre dans le sac ; on chasse l'air, on ferme."""
    t_fe = K("fermes"); u_in = ease(at(tv, T_GL + 0.1, T_GL + 0.9))
    air = 1.0 - ease(at(tv, t_fe - 0.1, t_fe + 0.8)); tied = ease(at(tv, K("air") - 0.2, K("air") + 0.3))
    Mr = ch(T(*HOLD), Rx(-0.3))
    Mb = ch(T(HOLD[0] - 0.25 * (1 - u_in), HOLD[1], HOLD[2]), Rx(-0.3))
    items = salon(paint_u=0.5) + roller(Mr) + bag(Mb, air=air, tied=tied)
    cam = cam_lerp(((HOLD[0] + 0.35, HOLD[1] + 0.35, HOLD[2] + 1.15), (HOLD[0] + 0.03, HOLD[1] - 0.12, HOLD[2]), 44),
                   ((HOLD[0] + 0.28, HOLD[1] + 0.3, HOLD[2] + 0.95), (HOLD[0] + 0.03, HOLD[1] - 0.12, HOLD[2]), 42), at(tv, T_GL, T_LA))
    def post(img, cam):
        ov.paste(img, ov.pill("DANS LE SAC", 62, BLUE), W / 2, 300, scale=ov.pop(tv - T_GL))
        if tv >= t_fe - 0.2: ov.paste(img, ov.pill("BIEN FERMÉ, SANS AIR", 56, DARK), W / 2, 1480, scale=ov.pop(tv - t_fe + 0.2))
        if tv >= t_fe:
            x, y = proj(cam, HOLD + (0, -0.05, 0))
            for s in (-1, 1): ov.arrow(img, [(x + s * 260, y), (x + s * 120, y)], ((tv - t_fe) * 1.2) % 1.0, (255, 255, 255), 14, 200)
    return items, cam, env_s(), post

def S7(tv):
    """La peinture reste fraîche dans le sac, posé sur le bac."""
    P0 = GRID + (0, 0.02, 0.04)
    Mr = ch(T(*P0), Rx(-1.0))
    items = salon(paint_u=0.5) + roller(Mr) + bag(Mr, air=0.0, tied=1.0)
    cam = cam_lerp(CAM_TRAY2, ((TRAY[0] + 0.28, 0.68, TRAY[2] + 0.62), (TRAY[0], 0.1, TRAY[2] - 0.06), 40), at(tv, T_LA, T_2H))
    def post(img, cam):
        ov.paste(img, ov.pill("LA PEINTURE RESTE FRAÎCHE", 52, GRN), W / 2, 300, scale=ov.pop(tv - T_LA - 0.1))
        if tv >= K("sèche") - 0.2:
            ov.paste(img, ov.pill("ELLE NE SÈCHE PAS", 56, GRN), W / 2, 1480, scale=ov.pop(tv - K("sèche") + 0.2))
            ov.paste(img, ov.check_icon(80), 820, 560, scale=ov.pop(tv - K("sèche")))
    return items, cam, env_s(), post

def S8(tv):
    """2 heures plus tard : on ressort le rouleau, tout souple, et ça repart sur le mur (preuve)."""
    t_rs = K("ressors"); t_rep = K("repars")
    if tv < t_rep - 0.2:
        out = ease(at(tv, t_rs, t_rs + 0.8))
        Mr = ch(T(GRID[0], GRID[1] + 0.02 + 0.35 * out, GRID[2] + 0.04 + 0.1 * out), Rx(-1.0 * (1 - out)))
        Mb = ch(T(GRID[0] - 0.3 * out, GRID[1] + 0.02, GRID[2] + 0.04), Rx(-1.0), S(1, 1 - 0.5 * out, 1))
        items = salon(paint_u=0.5) + roller(Mr) + bag(Mb, air=0.0, tied=1.0)
        cam = cam_lerp(CAM_TRAY, ((TRAY[0] + 0.25, 0.75, TRAY[2] + 0.7), (TRAY[0], 0.25, TRAY[2] - 0.04), 44), at(tv, T_2H, t_rep))
    else:
        u = 0.5 + 0.5 * at(tv, t_rep - 0.2, T_CA + 0.5)
        items = salon(paint_u=u) + roller(wall_roll_M(u))
        cam = cam_lerp(((-0.85, 1.2, -0.2), (-1.25, 1.12, ZW), 52), ((-0.95, 1.15, -0.4), (-1.25, 1.12, ZW), 50), at(tv, t_rep, T_CA))
    def post(img, cam):
        ov.paste(img, ov.pill("2 HEURES PLUS TARD", 58, DARK), W / 2, 300, scale=ov.pop(tv - T_2H))
        if tv >= T_SOU - 0.2: ov.paste(img, ov.pill("TOUT SOUPLE", 60, GRN), W / 2, 1480, scale=ov.pop(tv - T_SOU + 0.2))
        if tv >= t_rep - 0.1: ov.paste(img, ov.pill("ET TU REPARS DIRECT", 54, ov.ORANGE), W / 2, 1600, scale=ov.pop(tv - t_rep + 0.1))
    return items, cam, env_s(), post

def S9(tv):
    """Jusqu'au lendemain ; après, on le lave."""
    u = min(1.0, 0.5 + 0.5 * at(tv, K("repars") - 0.2, T_CA + 0.5))
    items = salon(paint_u=u) + roller(wall_roll_M(u)) if tv < T_APR else salon(paint_u=1.0)
    if tv >= T_APR:
        items += rog(**rpose(tv, armR=(0.3, 0.9), elbowR=1.4, brow=0.3))[0]
        cam = cam_lerp(*CAM_ROG, at(tv, T_APR, T_Q))
    else:
        cam = cam_lerp(((-0.95, 1.15, -0.4), (-1.25, 1.12, ZW), 50), ((-0.6, 1.25, 0.2), (-1.1, 1.1, ZW), 54), at(tv, T_CA, T_APR))
    def post(img, cam):
        ov.paste(img, ov.pill("ÇA TIENT JUSQU'AU LENDEMAIN", 50, BLUE), W / 2, 300 if tv < T_APR else 1480, scale=ov.pop(tv - T_CA))
        if tv >= T_APR: ov.paste(img, ov.pill("APRÈS : TU LE LAVES", 54, DARK), W / 2, 1600, scale=ov.pop(tv - T_APR))
    return items, cam, env_s(), post

def S10(tv):
    """Question finale."""
    up = 0.3 + 1.9 * at(tv, T_ECR - 0.3, T_ECR + 0.1)
    items = salon(paint_u=1.0) + rog(**rpose(tv, armR=(up, 0.1), armL=(0.3, 0.9), elbowL=1.5, brow=0.35,
                                           mouth=max(talk(tv), 0.25) if tv < VEND else 0.5, blush=1.0 if tv > VEND else 0.0))[0]
    cam = cam_lerp(*CAM_ROG, at(tv, T_Q, VEND + TAIL))
    def post(img, cam):
        if tv >= T_ECR - 0.2:
            card(img, [("OUI", "", GRN), ("NON", "", HOT)], at(tv, T_ECR - 0.2, T_ECR + 0.6), 540, 1620, 600, None, hl=None, fs=60)
    return items, cam, env_s(), post

SHOTS = [(T_LT, S1), (T_FR, S2), (T_TRUC, S3), (T_ESS, S4), (T_GL, S5), (T_LA, S6), (T_2H, S7), (T_CA, S8), (T_Q, S9), (99, S10)]

def sfx(P):
    P(aud.rainnoise(T_LT + 0.3), 0.0, 0.35)
    P(aud.pop(), T_LT, 0.5); P(aud.rainnoise(T_TRUC - T_FR), T_FR, 0.3); P(aud.thud(), K("peinture"), 0.4)
    P(aud.pop(), T_TRUC, 0.5); P(aud.pop(), T_ESS, 0.5); P(aud.pop(), T_GL, 0.5); P(aud.clunk(), K("fermes"), 0.3)
    P(aud.ding(), K("sèche"), 0.5); P(aud.tick(), T_2H, 0.5); P(aud.ding(), T_SOU, 0.4); P(aud.pop(), K("repars"), 0.5)
    P(aud.pop(), T_CA, 0.5); P(aud.pop(), T_APR, 0.4); P(aud.pop(), T_Q, 0.5); P(aud.pop(), T_ECR, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_peinture')
