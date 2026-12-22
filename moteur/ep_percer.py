"""Épisode court (30 s) : « De la poussière partout quand tu perces ? » — le post-it plié en gouttière :
le coller juste sous la marque, bande collante en haut, plier le bas vers soi, percer normalement ; la poussière tombe dedans,
rien par terre ; décoller doucement et jeter. Marche aussi avec un bout de ruban de masquage.
Sources : Castorama (« Comment percer selon le matériau » : adhésif de masquage ou feuille repliés sous le trou = gouttière
qui récupère la poussière), Make: (« Use a post-it to catch drill dust »), House Digest, Instructables."""
from epcore import *
from set_bed import bedroom, outside, sashes, env_bed, ZW
from set_percer import mark, hole, postit, gutter_pt, dust_pile, floor_dust, drill_at, dust_fall, HP, PY, PS
from w_percer import WORDS, VEND, M
from kit import make_K, make_talk, face, card

OFF, TAIL = 0.3, 1.2
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("post-it.",), "POST-IT."), (("oui", "ou", "non", "!"), "OUI OU NON !")]
HL = {"POUSSIÈRE", "PARTOUT", "ATTENDS.", "PERSONNE", "POST-IT.", "SOUS", "MARQUE,", "PLIES", "GOUTTIÈRE.", "PERCES", "NORMALEMENT.",
      "DEDANS.", "RIEN", "TERRE,", "CANAPÉ.", "POUBELLE.", "RUBAN", "MASQUAGE.", "CONNAISSAIS,", "OUI OU NON !"}
SUBS = build_subs(WORDS, MERGE)

T_ATT = K("Attends"); T_LE = K("Le"); T_TU = K("Tu"); T_PUIS = K("Puis"); T_ETLA = K("Et"); T_REG = K("Regarde")
T_RIEN = K("Rien"); T_ALA = K("À"); T_HOP = K("hop"); T_CA = K("Ça"); T_Q = K("Tu", 2); T_ECR = K("Écris")
HOOK = ("DE LA POUSSIÈRE", "PARTOUT ?", T_LE)
CTA = ("TU LE CONNAISSAIS,", "CE COUP-LÀ ?", T_Q)

BLUE = (40, 120, 230); HOT = (232, 64, 52); GRN = (40, 160, 80)
ROG = (0.95, 0, -1.55); CAMP = (0.9, 1.5, 1.6)
HX = HP[0]
CAM_CLOSE = ((HX + 0.2, 1.42, ZW + 0.75), (HX + 0.02, 1.32, ZW), 42)
CAM_SIDE = ((HX + 0.42, 1.44, ZW + 0.42), (HX, 1.31, ZW + 0.02), 40)
CAM_SIDE2 = ((HX + 0.5, 1.46, ZW + 0.5), (HX, 1.3, ZW + 0.08), 44)
CAM_ROG = ((CAMP, (1.2, 1.15, -2.0), 50), ((0.95, 1.5, 1.15), (1.2, 1.2, -2.0), 48))

def sub_y(tv):
    roger = (T_ATT <= tv < T_LE) or tv >= T_Q
    return 1080 if roger else 1300

def scene(extra=()):
    return list(bedroom()) + list(outside()) + sashes(0.0) + list(extra)

def rpose(tv, **kw):
    d = dict(pos=ROG, yaw=face(ROG, CAMP, -0.1), armL=(0.2, 0.1), armR=(0.2, 0.1), brow=0.2, mouth=talk(tv), t=tv); d.update(kw); return d

# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : on perce sans rien, la poussière tombe jusqu'au sol, petit tas par terre."""
    items = scene(mark() + hole(at(tv, 0.2, 1.0)) + drill_at(0.01 + 0.03 * at(tv, 0, T_ATT), True, tv) +
                  dust_fall(tv, -1.0, T_ATT, False, 1) + floor_dust(0.4 + 0.6 * at(tv, 0, T_ATT)))
    cam = cam_lerp(((HX + 0.95, 1.45, ZW + 1.2), (HX - 0.05, 1.12, ZW), 50), ((HX + 1.0, 1.05, ZW + 1.45), (HX - 0.05, 0.65, ZW), 56), ease(at(tv, 0, T_ATT)))
    def post(img, cam):
        if tv > 0.8:
            x, y = proj(cam, (HX, 0.02, ZW + 0.18)); ov.ring(img, x, y, 150, 70, at(tv, 0.8, 1.4), HOT)
    return items, cam, env_bed(), post

def S2(tv):
    """Roger : « Attends. »"""
    items = scene(mark() + hole() + floor_dust(1.0)) + rog(**rpose(tv, armR=(0.4, 1.2), elbowR=1.2, brow=0.5))[0]
    cam = cam_lerp(*CAM_ROG, at(tv, T_ATT, T_LE + 0.4))
    return items, cam, env_bed(), lambda img, cam: None

def S3(tv):
    """Le post-it arrive vers le mur (geste que personne ne connaît)."""
    u = ease(at(tv, T_LE + 0.2, T_TU))
    p0 = np.array((HX + 0.15, PY - 0.05, ZW + 0.45)); p1 = np.array((HX, PY, ZW + 0.06))
    p = lerp(p0, p1, u)
    M_ = ch(T(*p), Ry(0.6 * (1 - u)), Rx(-0.4 * (1 - u)))
    items = scene(mark() + postit(0.0, M_))
    cam = cam_lerp(((HX + 0.3, 1.38, ZW + 0.85), (HX + 0.04, 1.3, ZW + 0.1), 44), CAM_CLOSE, at(tv, T_LE, T_TU))
    def post(img, cam):
        if tv >= K("personne") - 0.1: ov.paste(img, ov.pill("LE GESTE QUE PERSONNE NE CONNAÎT", 44, BLUE), W / 2, 300, scale=ov.pop(tv - K("personne") + 0.1))
        if tv >= K("post-it") - 0.2: ov.paste(img, ov.pill("UN SIMPLE POST-IT", 58, ov.ORANGE), W / 2, 1480, scale=ov.pop(tv - K("post-it") + 0.2))
    return items, cam, env_bed(), post

def S4(tv):
    """Collé juste sous la marque, bande collante en haut."""
    items = scene(mark() + postit(0.0))
    cam = cam_lerp(CAM_CLOSE, ((HX + 0.12, 1.36, ZW + 0.5), (HX + 0.01, 1.31, ZW), 40), at(tv, T_TU, T_PUIS))
    def post(img, cam):
        ov.paste(img, ov.pill("JUSTE SOUS LA MARQUE", 58, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_TU))
        x, y = proj(cam, tuple(HP)); x2, y2 = proj(cam, (HX, PY - 0.004, HP[2]))
        ov.arrow(img, [(x + 150, y - 110), (x + 30, y - 20)], at(tv, T_TU + 0.3, T_TU + 0.8), ov.YEL)
        if tv >= K("bande") - 0.1:
            ov.paste(img, ov.pill("BANDE COLLANTE EN HAUT", 48, BLUE), W / 2, 1480, scale=ov.pop(tv - K("bande") + 0.1))
    return items, cam, env_bed(), post

def S5(tv):
    """On plie le bas vers soi : une petite gouttière (vue de côté)."""
    f = at(tv, T_PUIS + 0.2, K("comme"))
    items = scene(mark() + postit(f))
    cam = cam_lerp(((HX + 0.2, 1.38, ZW + 0.5), (HX + 0.01, 1.31, ZW), 40), CAM_SIDE, at(tv, T_PUIS, T_PUIS + 1.0))
    def post(img, cam):
        ov.paste(img, ov.pill("LE BAS PLIÉ VERS TOI", 58, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_PUIS))
        if tv >= K("gouttière") - 0.2: ov.paste(img, ov.pill("= UNE GOUTTIÈRE", 58, GRN), W / 2, 1480, scale=ov.pop(tv - K("gouttière") + 0.2))
    return items, cam, env_bed(), post

def S6(tv):
    """On perce normalement : la poussière tombe dans le pli."""
    d = at(tv, T_ETLA + 0.3, T_REG + 0.2)
    items = scene(mark() + hole(d) + postit(1.0) + drill_at(0.03 * d, d > 0, tv, back=0.15 * (1 - at(tv, T_ETLA, T_ETLA + 0.3))) +
                  dust_fall(tv, T_ETLA + 0.3, T_REG + 0.4, True, 2) + dust_pile(0.5 * d))
    cam = cam_lerp(CAM_SIDE2, ((HX + 0.42, 1.42, ZW + 0.4), (HX, 1.3, ZW + 0.06), 42), at(tv, T_ETLA, T_REG))
    def post(img, cam):
        ov.paste(img, ov.pill("TU PERCES NORMALEMENT", 58, BLUE), W / 2, 300, scale=ov.pop(tv - T_ETLA))
    return items, cam, env_bed(), post

def S7(tv):
    """Preuve : toute la poussière dans le pli, sol propre."""
    items = scene(mark() + hole() + postit(1.0) + dust_pile(0.5 + 0.5 * at(tv, T_REG, T_REG + 0.6)) +
                  (drill_at(0.0, False, tv, back=0.15 + 0.4 * at(tv, T_REG, T_REG + 0.5)) if tv < T_REG + 0.5 else []))
    cam = cam_lerp(((HX + 0.26, 1.36, ZW + 0.3), (HX, 1.29, ZW + 0.03), 38),
                   ((HX + 0.45, 0.8, ZW + 0.85), (HX, 0.12, ZW + 0.12), 50), ease(at(tv, T_RIEN - 0.3, T_RIEN + 0.6)))
    def post(img, cam):
        if tv < T_RIEN - 0.3:
            g = gutter_pt(1.0); x, y = proj(cam, tuple(g)); ov.ring(img, x, y, 170, 120, at(tv, T_REG, T_REG + 0.5), GRN)
            ov.paste(img, ov.pill("TOUT DEDANS", 58, GRN), W / 2, 1480, scale=ov.pop(tv - T_REG - 0.3))
        else:
            x, y = proj(cam, (HX, 0.02, ZW + 0.18)); ov.paste(img, ov.check_icon(90), x, y - 40, scale=ov.pop(tv - T_RIEN - 0.2))
            ov.paste(img, ov.pill("RIEN PAR TERRE", 58, GRN), W / 2, 300, scale=ov.pop(tv - T_RIEN))
    return items, cam, env_bed(), post

def S8(tv):
    """On décolle doucement : le post-it part à la poubelle."""
    u = ease(at(tv, T_ALA + 0.3, T_HOP + 0.3))
    M_ = ch(T(HX + 0.25 * u, PY - 0.25 * u * u, HP[2] + 0.002 + 0.25 * u), Rx(-0.8 * u), Rz(0.9 * u))
    pile = merge([jitter(sphere(0.02, 9, 5, hexc('D9D2C3')), 0.05, 3)])
    g = gutter_pt(1.0) - np.array((HX, PY, HP[2] + 0.002))
    items = scene(mark() + hole() + postit(1.0, M_) + [(pile, ch(M_, T(*g), T(0, 0, -0.006), S(1.2, 0.35, 0.8)))])
    cam = cam_lerp(((HX + 0.3, 1.35, ZW + 0.6), (HX + 0.05, 1.25, ZW + 0.05), 42), ((HX + 0.35, 1.3, ZW + 0.75), (HX + 0.1, 1.15, ZW + 0.1), 44), at(tv, T_ALA, T_CA))
    def post(img, cam):
        ov.paste(img, ov.pill("TU DÉCOLLES DOUCEMENT", 54, BLUE), W / 2, 300, scale=ov.pop(tv - T_ALA))
        if tv >= T_HOP - 0.1: ov.paste(img, ov.pill("HOP, À LA POUBELLE", 58, GRN), W / 2, 1480, scale=ov.pop(tv - T_HOP + 0.1))
    return items, cam, env_bed(), post

def S9(tv):
    """Variante : un bout de ruban de masquage plié de la même façon."""
    f = at(tv, T_CA + 0.2, T_CA + 1.2)
    items = scene(mark() + hole() + postit(f, tape=True))
    cam = cam_lerp(((HX + 0.2, 1.38, ZW + 0.55), (HX + 0.01, 1.31, ZW), 40), CAM_SIDE, at(tv, T_CA, T_Q))
    def post(img, cam):
        ov.paste(img, ov.pill("OU DU RUBAN DE MASQUAGE", 54, ov.ORANGE), W / 2, 1480, scale=ov.pop(tv - T_CA - 0.2))
    return items, cam, env_bed(), post

def S10(tv):
    """Question finale."""
    up = 0.3 + 1.9 * at(tv, T_ECR - 0.3, T_ECR + 0.1)
    items = scene(mark() + hole()) + rog(**rpose(tv, armR=(up, 0.1), armL=(0.3, 0.9), elbowL=1.5, brow=0.35,
                                                mouth=max(talk(tv), 0.25) if tv < VEND else 0.5, blush=1.0 if tv > VEND else 0.0))[0]
    cam = cam_lerp(*CAM_ROG, at(tv, T_Q, VEND + TAIL))
    def post(img, cam):
        if tv >= T_ECR - 0.2:
            card(img, [("OUI", "", GRN), ("NON", "", HOT)], at(tv, T_ECR - 0.2, T_ECR + 0.6), 540, 1620, 600, None, hl=None, fs=60)
    return items, cam, env_bed(), post

SHOTS = [(T_ATT, S1), (T_LE, S2), (T_TU, S3), (T_PUIS, S4), (T_ETLA, S5), (T_REG, S6), (T_ALA, S7), (T_CA, S8), (T_Q, S9), (99, S10)]

def sfx(P):
    P(aud.hiss(max(0.85, T_ATT)), 0.0, 0.3); P(aud.pop(), T_ATT, 0.5)
    P(aud.pop(), K("personne"), 0.4); P(aud.pop(), K("post-it"), 0.5)
    P(aud.pop(), T_TU, 0.5); P(aud.clunk(), T_TU + 0.3, 0.3); P(aud.pop(), K("bande"), 0.4)
    P(aud.pop(), T_PUIS, 0.5); P(aud.ding(), K("gouttière"), 0.5)
    P(aud.hiss(max(0.85, T_REG - T_ETLA)), T_ETLA + 0.3, 0.35)
    P(aud.ding(), T_REG + 0.3, 0.5); P(aud.ding(), T_RIEN, 0.5)
    P(aud.pop(), T_ALA, 0.5); P(aud.pop(), T_HOP, 0.5)
    P(aud.pop(), T_CA, 0.5); P(aud.pop(), T_Q, 0.5); P(aud.pop(), T_ECR, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_percer')
