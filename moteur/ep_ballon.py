"""Épisode : « Ton chauffe-eau goutte par ce petit tuyau ? » — groupe de sécurité (gouttes normales en chauffe, plombier si ça coule
sans arrêt), manœuvre une fois par mois (notices Atlantic, Thermor), 55 à 60 °C au ballon (légionelle, ARS ; arrêté du 30 nov. 2005),
thermostat sous le capot électrique : couper au tableau ou un pro ; entretien complet (vidange, détartrage, anode) tous les 2 à 3 ans par un pro."""
from epcore import *
from set_ballon import *
from w_ballon import WORDS, VEND, M
from kit import make_K, make_talk, face, card

OFF, TAIL = 0.3, 3.0
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("groupe", "de", "sécurité."), "GROUPE DE SÉCURITÉ"), (("Trois", "gestes,"), "3 GESTES"), (("cinq", "minutes"), "5 MINUTES"),
         (("une", "fois", "par", "mois,"), "1 FOIS PAR MOIS"), (("cinquante-cinq",), "55"), (("soixante", "degrés"), "60 °C"),
         (("deux", "ou", "trois", "ans,"), "2 OU 3 ANS")]
HL = {"GOUTTE", "PETIT", "TUYAU ?", "PANIQUE", "PROTÈGE", "3 GESTES", "5 MINUTES", "ROGER", "UN", "GROUPE DE SÉCURITÉ", "FROIDE", "NORMAL",
      "DILATE", "ARRÊT", "PLOMBIER", "DEUX", "1 FOIS PAR MOIS", "MANETTE", "ENTONNOIR", "TARTRE", "BLOQUÉ", "NOTICE", "TROIS", "TEMPÉRATURE",
      "55", "60 °C", "LÉGIONELLE", "GASPILLES", "ENTARTRES", "THERMOSTAT", "CAPOT", "COURANT", "TABLEAU", "PRO", "2 OU 3 ANS", "ENTRETIEN", "COMPLET",
      "LONGTEMPS", "SAINE", "ACTIONNÉE ?"}
SUBS = build_subs(WORDS, MERGE)

ETS = [w[1] for w in WORDS if w[0] == 'Et']
T_PAS = K("Pas"); T_ROGER = K("Moi"); T_UN = K("Un"); T_PEND = K("Pendant"); T_DEUX = K("Deux"); T_TROIS = K("Trois", 2)
T_THERMO = K("Le"); T_TOUS = ETS[-2]; T_CTA = ETS[-1]
HOOK = ("TON CHAUFFE-EAU", "GOUTTE PAR CE TUYAU ?", T_PAS)
CTA = ("ET TOI, TA MANETTE,", "TU L'AS DÉJÀ ACTIONNÉE ?", T_CTA)

BLUE = (40, 120, 230); HOT = (232, 64, 52); DARK = (30, 30, 40)
GS_OUT = np.array((GS[0], GS[1] - 0.2, GS[2]))
TANK_C = np.array((BX, BY0 + 0.55, BZ + BR))

def dripping(tv, t0, t1, every=0.55):
    return drops(tv, t0, t1, [GS_OUT], every, 11, floor=FUN[1] + 0.09)

_S = {}
def stream(u):
    """Filet d'eau continu du groupe de sécurité vers l'entonnoir (u 0..1)."""
    if u <= 0.02: return []
    if 'st' not in _S: _S['st'] = cylinder(0.012, 1.0, 8, hexc('5BB6F0'), emit=0.45, cast=False)
    L = (GS_OUT[1] - FUN[1] - 0.08)
    return [(_S['st'], ch(T(GS_OUT[0], FUN[1] + 0.08, GS_OUT[2]), S(0.5 + 0.5 * u, L, 0.5 + 0.5 * u)))]

def rog_side(tv, point=False, brow=0.2, p=(-0.3, 0, -0.15)):
    return rog(pos=p, yaw=face(p, (0.6, 1.5, 2.2), 0.25), armR=(0.3, 0.9) if point else (0.3, 0.1), elbowR=1.5 if point else 0.0,
               armL=(0.2, 0.1), brow=brow, mouth=talk(tv), t=tv)[0]

CAM_GS = ((0.05, 0.95, 0.75), (GS[0], 0.6, GS[2]), 42)
CAM_GS2 = ((0.1, 0.85, 0.5), (GS[0], 0.58, GS[2]), 40)
CAM_WIDE = ((0.1, 1.5, 3.4), (0.15, 1.0, -0.7), 50)
CAM_WIDE2 = ((0.1, 1.45, 3.0), (0.15, 1.0, -0.7), 48)

# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : le petit tuyau goutte dans l'entonnoir."""
    items = list(laundry()) + lever(0) + dripping(tv, 0.0, 20.0, 0.45)
    cam = cam_lerp(CAM_GS, CAM_GS2, at(tv, 0, T_ROGER))
    def post(img, cam):
        x, y = proj(cam, GS_OUT); ov.ring(img, x, y, 120, 120, at(tv, 0.2, 0.8), HOT, 12)
        if tv >= K("protège") - 0.1: ov.paste(img, ov.pill("C'EST LUI QUI TE PROTÈGE", 50, ov.GREEN), W / 2, 330, scale=ov.pop(tv - K("protège") + 0.1))
        if tv >= K("Trois") - 0.1: ov.paste(img, ov.pill("3 GESTES · 5 MIN PAR MOIS", 50, ov.ORANGE), W / 2, 1480, scale=ov.pop(tv - K("Trois") + 0.1))
    return items, cam, ENV_LAUNDRY, post

def S2(tv):
    items = list(laundry()) + lever(0) + dripping(tv, 0.0, 20.0, 0.45)
    wave = 2.2 + 0.35 * math.sin(tv * 9) if tv < T_ROGER + 0.9 else 0.3
    p = (-0.35, 0, -0.1)
    items += rog(pos=p, yaw=face(p, (0.3, 1.5, 2.6), 0.0), armR=(wave, 0.1), armL=(0.2, 0.1), brow=0.3, mouth=talk(tv), t=tv)[0]
    cam = cam_lerp(CAM_WIDE, CAM_WIDE2, at(tv, T_ROGER, T_UN))
    def post(img, cam):
        ov.paste(img, ov.text_img("ROGER T'EXPLIQUE", 90, ov.YEL), W / 2, 330, scale=ov.pop(tv - T_ROGER, 0.2))
    return items, cam, ENV_LAUNDRY, post

def S3(tv):
    """1 · le groupe de sécurité, sur l'arrivée d'eau froide."""
    items = list(laundry()) + lever(0)
    cam = cam_lerp(((0.25, 1.15, 1.25), (GS[0], 0.75, GS[2]), 46), ((0.15, 1.0, 0.95), (GS[0], 0.7, GS[2]), 44), at(tv, T_UN, T_PEND))
    def post(img, cam):
        ov.paste(img, ov.pill("1 · LE GROUPE DE SÉCURITÉ", 54, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_UN))
        x, y = proj(cam, GS); ov.ring(img, x, y, 130, 150, at(tv, T_UN + 0.3, T_UN + 0.9), ov.YEL, 12)
        if tv >= K("manette") - 0.1:
            x2, y2 = proj(cam, GS + np.array((0.09, 0, 0.07))); ov.ring(img, x2, y2, 70, 50, at(tv, K("manette") - 0.1, K("manette") + 0.3), HOT, 10)
        if tv >= K("froide") - 0.2:
            P = [proj(cam, np.array(p)) for p in ((-0.6, 0.46, BZ + 0.08), (-0.1, 0.46, BZ + 0.08), (GS[0] - 0.05, 0.46, BZ + 0.08))]
            ov.arrow(img, P, (tv - K("froide")) % 1.2 / 1.2, BLUE, 16)
            ov.paste(img, ov.pill("SUR L'ARRIVÉE D'EAU FROIDE", 46, BLUE), W / 2, 1480, scale=ov.pop(tv - K("froide") + 0.2))
    return items, cam, ENV_LAUNDRY, post

def S3b(tv):
    """Quelques gouttes en chauffe : normal. Ça coule sans arrêt : plombier."""
    t_mais = K("Mais"); flow = at(tv, t_mais, t_mais + 0.5)
    items = list(laundry()) + lever(0) + (dripping(tv, T_PEND - 1, T_DEUX, 0.6) if flow < 0.5 else stream(flow))
    cam = cam_lerp(CAM_GS2, CAM_GS, at(tv, T_PEND, T_DEUX))
    def post(img, cam):
        x, y = proj(cam, TANK_C + np.array((0, -0.3, 0)))
        ov.glow(img, x, y - 200, 260, (255, 120, 60), 0.25)
        ov.paste(img, ov.pill("QUELQUES GOUTTES EN CHAUFFE", 48, ov.GREEN), W / 2, 300, scale=ov.pop(tv - T_PEND))
        if tv >= K("normal") - 0.1: ov.paste(img, ov.pill("= NORMAL (L'EAU SE DILATE)", 46, DARK), W / 2, 420, scale=ov.pop(tv - K("normal") + 0.1))
        if tv >= t_mais - 0.1:
            ov.paste(img, ov.pill("ÇA COULE SANS ARRÊT ?", 52, HOT), W / 2, 1480, scale=ov.pop(tv - t_mais + 0.1))
        if tv >= K("plombier") - 0.2: ov.paste(img, ov.pill("→ APPELLE UN PLOMBIER", 52, HOT), W / 2, 1600, scale=ov.pop(tv - K("plombier") + 0.2))
    return items, cam, ENV_LAUNDRY, post

def S4(tv):
    """2 · une fois par mois, on actionne la manette : l'eau part dans l'entonnoir."""
    t_act = K("actionne")
    op = ease(at(tv, t_act, t_act + 0.5)) * (1 - ease(at(tv, K("tartre") + 0.8, K("tartre") + 1.3)))
    items = list(laundry()) + lever(op) + stream(op)
    items += rog_side(tv, point=tv >= t_act - 0.3, p=(-0.3, 0, 0.05))
    cam = cam_lerp(((0.55, 1.5, 3.5), (0.1, 0.95, -0.6), 48), ((0.45, 1.45, 3.1), (0.12, 0.9, -0.6), 46), at(tv, T_DEUX, T_TROIS))
    def post(img, cam):
        ov.paste(img, ov.pill("2 · 1 FOIS PAR MOIS", 58, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_DEUX))
        if tv >= t_act - 0.1:
            x, y = proj(cam, GS + np.array((0.09, 0, 0.07))); ov.ring(img, x, y, 70, 60, at(tv, t_act - 0.1, t_act + 0.4), ov.YEL, 10)
        rows = []
        if tv >= t_act - 0.1: rows.append(("ACTIONNE LA MANETTE", "", DARK))
        if tv >= K("tartre") - 0.1: rows.append(("ÇA CHASSE LE TARTRE", "✓", (30, 150, 90)))
        if tv >= K("bloqué") - 0.2: rows.append(("PAS BLOQUÉ ?", "✓", (30, 150, 90)))
        if rows: card(img, rows, 1.0, 480, 1450, 860, None, hl=len(rows) - 1, fs=40)
        if tv >= K("fabricants") - 0.1: ov.paste(img, ov.pill("C'EST DANS LA NOTICE", 46, BLUE), W / 2, 420, scale=ov.pop(tv - K("fabricants") + 0.1))
    return items, cam, ENV_LAUNDRY, post

def temp_card(img, tv):
    rows = []
    t1, t2, t3 = K("Entre"), K("dessous"), K("Au-dessus")
    if tv >= t1 - 0.1: rows.append(("55 À 60 °C", "OK", (30, 150, 90)))
    if tv >= t2 - 0.1: rows.append(("MOINS DE 55 °C", "LÉGIONELLE", HOT))
    if tv >= t3 - 0.1: rows.append(("PLUS DE 60 °C", "GASPI + TARTRE", (220, 130, 20)))
    if rows: card(img, rows, 1.0, 480, 1470, 860, "AU BALLON", hl=len(rows) - 1, fs=40)

def S5(tv):
    """3 · la bonne température : 55 à 60 °C au ballon."""
    items = list(laundry()) + lever(0)
    items += rog_side(tv, point=True, brow=0.4, p=(-0.3, 0, 0.1))
    cam = cam_lerp(((0.5, 1.6, 3.3), (0.0, 1.1, -0.7), 50), ((0.45, 1.55, 2.9), (0.05, 1.1, -0.7), 48), at(tv, T_TROIS, T_THERMO))
    def post(img, cam):
        ov.paste(img, ov.pill("3 · LA BONNE TEMPÉRATURE", 54, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_TROIS))
        x, y = proj(cam, TANK_C); ov.glow(img, x, y, 230, (255, 110, 50), 0.25 + 0.1 * math.sin(tv * 3))
        temp_card(img, tv)
    return items, cam, ENV_LAUNDRY, post

def S6(tv):
    """Le thermostat sous le capot : couper le courant au tableau, ou un pro ; entretien tous les 2-3 ans."""
    t_cou = K("coupe"); t_pro = K("pro")
    items = list(laundry()) + lever(0)
    if tv < T_TOUS:
        cam = cam_lerp(((0.75, 0.75, 0.9), (CAP[0], 0.95, CAP[2] - 0.1), 44), ((0.7, 0.72, 0.75), (CAP[0], 0.93, CAP[2] - 0.1), 42), at(tv, T_THERMO, T_TOUS))
    else:
        items += rog_side(tv, point=False, brow=0.3, p=(-0.3, 0, 0.1))
        cam = cam_lerp(CAM_WIDE2, CAM_WIDE, at(tv, T_TOUS, T_CTA))
    def post(img, cam):
        if tv < T_TOUS:
            ov.paste(img, ov.pill("LE THERMOSTAT : SOUS LE CAPOT", 46, DARK), W / 2, 300, scale=ov.pop(tv - T_THERMO))
            x, y = proj(cam, CAP + np.array((0, -0.03, -0.1))); ov.ring(img, x, y, 180, 110, at(tv, T_THERMO + 0.2, T_THERMO + 0.8), ov.YEL, 12)
            if tv >= t_cou - 0.1: ov.paste(img, ov.pill("⚡ COUPE LE COURANT AU TABLEAU", 44, HOT), W / 2, 1480, scale=ov.pop(tv - t_cou + 0.1))
            if tv >= t_pro - 0.3: ov.paste(img, ov.pill("OU LAISSE FAIRE UN PRO", 48, BLUE), W / 2, 1600, scale=ov.pop(tv - t_pro + 0.3))
        else:
            ov.paste(img, ov.pill("TOUS LES 2 OU 3 ANS : UN PRO", 48, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_TOUS))
            rows = [("ENTRETIEN COMPLET", "✓", (30, 150, 90))]
            if tv >= K("Résultat") - 0.1: rows.append(("BALLON QUI DURE", "+ LONGTEMPS", (30, 150, 90)))
            if tv >= K("saine") - 0.1: rows.append(("EAU SAINE", "✓", (30, 150, 90)))
            card(img, rows, at(tv, T_TOUS + 0.2, T_TOUS + 1.2) if tv < T_TOUS + 1.2 else 1.0, 480, 1470, 860, None, hl=len(rows) - 1, fs=40)
    return items, cam, ENV_LAUNDRY, post

def S7(tv):
    up = 0.3 + 2.1 * at(tv, T_CTA - 0.4, T_CTA)
    p = (-0.35, 0, -0.1)
    items = list(laundry()) + lever(0)
    items += rog(pos=p, yaw=face(p, (0.3, 1.5, 2.6), 0.0), armR=(up, 0.1), armL=(up, 0.1), brow=0.2,
                 mouth=max(talk(tv), 0.3) if tv < VEND else 0.5, blush=1.0, t=tv)[0]
    cam = cam_lerp(((0.1, 1.55, 3.3), (-0.1, 1.05, -0.7), 50), ((0.05, 1.5, 2.9), (-0.1, 1.1, -0.7), 48), at(tv, T_CTA, VEND + TAIL))
    def post(img, cam):
        ov.tint(img, (255, 160, 70), 0.05)
    return items, cam, ENV_LAUNDRY, post

SHOTS = [(T_ROGER, S1), (T_UN, S2), (T_PEND, S3), (T_DEUX, S3b), (T_TROIS, S4), (T_THERMO, S5), (T_CTA, S6), (99, S7)]

def sfx(P):
    for k in range(int(T_ROGER / 0.45) + 1): P(aud.plink(), 0.45 * k + 0.35, 0.35)
    P(aud.riser(1.2), 0.2, 0.2); P(aud.pop(), K("protège"), 0.4); P(aud.ding(), K("Trois"), 0.5)
    P(aud.riser(1.0), T_ROGER + 0.1, 0.3); P(aud.ding(), T_ROGER + 0.6, 0.5)
    P(aud.pop(), T_UN, 0.5); P(aud.pop(), K("manette"), 0.4); P(aud.pop(), K("froide"), 0.4)
    P(aud.pop(), T_PEND, 0.5); [P(aud.plink(), T_PEND + 0.6 * k, 0.3) for k in range(int((K("Mais") - T_PEND) / 0.6))]
    P(aud.pop(), K("normal"), 0.4); P(aud.hiss(2.0), K("Mais") + 0.2, 0.25); P(aud.thud(0.3, 110), K("plombier"), 0.5)
    P(aud.pop(), T_DEUX, 0.5); P(aud.clunk(), K("actionne"), 0.5); P(aud.hiss(2.6), K("actionne") + 0.3, 0.3)
    P(aud.ding(), K("tartre"), 0.4); P(aud.ding(), K("bloqué"), 0.4); P(aud.pop(), K("fabricants"), 0.4)
    P(aud.pop(), T_TROIS, 0.5); P(aud.pop(), K("Entre"), 0.4); P(aud.beep(0.12, 600), K("dessous"), 0.4); P(aud.pop(), K("Au-dessus"), 0.4)
    P(aud.pop(), T_THERMO, 0.5); P(aud.thud(0.3, 90), K("coupe"), 0.5); P(aud.pop(), K("pro"), 0.4)
    P(aud.pop(), T_TOUS, 0.5); P(aud.ding(), K("Résultat"), 0.5)
    P(aud.pop(), T_CTA, 0.5); P(aud.pop(), T_CTA + 0.3, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_ballon')
