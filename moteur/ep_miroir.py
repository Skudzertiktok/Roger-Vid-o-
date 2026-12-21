"""Épisode court (30 s) : « Ton miroir plein de buée après la douche ? » — la mousse à raser anti-buée :
avant la douche, un peu de mousse à raser sur un chiffon, une fine couche sur le miroir, puis essuyer au chiffon sec
jusqu'à ce que ça brille ; la moitié traitée reste nette pendant la douche, l'autre s'embue. Effet de quelques jours.
Sources : HG (conseils « nettoyer les miroirs » : mousse sur un chiffon, frotter, retirer au chiffon sec, contre la buée),
Paris Match Belgique (usages de la mousse à raser), Béninwebtv."""
from epcore import *
from set_douche import bath_room, hose, env_bath, head, M_WALL, nozzles_world, HEAD, VAN_X, VAN_TOP, ZB
from set_miroir import glass, fog, smear, can, cloth, foam, GX, GY, GZ, GW, GH, env_mirror, sparkle_pts
from w_miroir import WORDS, VEND, M
from kit import make_K, make_talk, face, card

OFF, TAIL = 0.3, 1.2
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("mousse", "à", "raser"), "MOUSSE À RASER"), (("oui", "ou", "non", "!"), "OUI OU NON !")]
HL = {"MIROIR", "BUÉE", "ATTENDS,", "MOUSSE À RASER", "CHIFFON.", "FINE", "COUCHE", "SEC,", "BRILLE.", "CHAUDE.", "PARTOUT.", "NET !",
      "INVISIBLE,", "N'ACCROCHE", "PLUS.", "JOURS.", "SAVAIS,", "OUI OU NON !"}
SUBS = build_subs(WORDS, MERGE)

T_ATT = K("Attends"); T_AV = K("Avant"); T_MOU = K("mousse"); T_CHIF = K("chiffon"); T_ETA = K("étales"); T_PUIS = K("Puis")
T_SEC = K("sec"); T_BRI = K("brille"); T_ETLA = K("Et"); T_REG = K("Regarde"); T_PART = K("partout"); T_DE = K("De")
T_NET = K("net"); T_LA = K("La"); T_INV = K("invisible"); T_CA = K("Ça"); T_Q = K("Tu", 2); T_ECR = K("Écris")
HOOK = ("TON MIROIR", "PLEIN DE BUÉE ?", T_ATT)
CTA = ("TU LE SAVAIS,", "CE COUP-LÀ ?", T_Q)

BLUE = (40, 120, 230); HOT = (232, 64, 52); DARK = (30, 30, 40); GRN = (40, 160, 80)
ROG = (-0.32, 0, 0.05); CAMP = (-0.6, 1.5, 3.4)
CAM_MIR = ((GX + 0.05, GY - 0.12, GZ + 2.7), (GX, GY - 0.1, GZ), 40)
CAM_MIR2 = ((GX + 0.05, GY - 0.08, GZ + 2.3), (GX, GY - 0.06, GZ), 40)
CAM_ROG = ((CAMP, (-0.55, 1.15, -0.4), 52), ((-0.55, 1.45, 3.0), (-0.55, 1.2, -0.4), 50))

def base(fl=0.0, fr=0.0, extra=()):
    return list(bath_room()) + hose(True) + head(M_WALL, 0.0) + glass() + fog(fl, fr) + list(extra)

def sub_y(tv):
    roger = (T_ATT <= tv < T_AV) or tv >= T_Q
    return 1080 if roger else 1470

def shower(tv, t0, seed=1):
    src = nozzles_world(M_WALL, 0.0)
    if len(src) == 0: return []
    d = (M_WALL @ np.array((0, -1.0, 0, 0)))[:3]; out = []
    for i, s in enumerate(src[::2]):
        for k in range(10):
            age = ((tv - t0) + k * 0.06 + i * 0.017) % 0.6
            p = s + d * 1.2 * age + np.array((0, -4.9 * age * age, 0))
            if p[1] < 0.09: continue
            out.append((DROP, ch(T(*p), S(0.45, 0.9, 0.45))))
    return out

def steam(tv, t0, t1, seed=3):
    return smoke(tv, t0, t1, (0.6, 1.2, ZB + 0.6), 9, 2.2, (-0.45, 0.18, 0.0), 0.25, 0.04, 0.13, (0.96, 0.97, 0.98), (0.9, 0.92, 0.94), seed, emit=0.55)

def halves(img, cam, tv, t0):
    xl, y = proj(cam, (GX - GW / 4, GY + GH / 2 + 0.06, GZ)); xr, _ = proj(cam, (GX + GW / 4, GY + GH / 2 + 0.06, GZ))
    ov.paste(img, ov.pill("AVEC MOUSSE", 38, GRN), xl - 20, y - 10, scale=ov.pop(tv - t0))
    ov.paste(img, ov.pill("SANS RIEN", 38, HOT), xr + 30, y - 10, scale=ov.pop(tv - t0 - 0.2))

# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : la vapeur monte, la buée envahit tout le miroir."""
    u = 0.35 + 0.65 * at(tv, 0, T_ATT - 0.2)
    items = base(u, u, steam(tv, -2.0, T_ATT + 1))
    cam = cam_lerp(((GX + 0.15, GY - 0.15, GZ + 3.0), (GX, GY - 0.1, GZ), 42), CAM_MIR2, at(tv, 0, T_ATT))
    def post(img, cam): pass
    return items, cam, env_mirror(), post

def S2(tv):
    """Roger : « Attends, regarde ça. »"""
    point = tv >= T_ATT + 0.4
    items = base(1.0, 1.0) + rog(pos=ROG, yaw=face(ROG, CAMP, -0.2), armR=(0.3, 0.1), armL=(0.3, 0.9) if point else (0.2, 0.1),
                                elbowL=1.5 if point else 0.0, brow=0.4, mouth=talk(tv), t=tv)[0]
    cam = cam_lerp(*CAM_ROG, at(tv, T_ATT, T_AV))
    def post(img, cam): pass
    return items, cam, env_mirror(), post

def S3(tv):
    """Avant la douche : la bombe de mousse à raser dépose un tas de mousse sur le chiffon."""
    cp = np.array((VAN_X + 0.05, VAN_TOP + 0.01, -0.62))
    u = at(tv, T_MOU - 0.1, T_MOU + 0.8)
    items = base(0.0, 0.0) + cloth(T(*cp)) + foam(T(*(cp + np.array((0, 0.01, 0)))), ease(u))
    items += can(ch(T(cp[0] + 0.1, cp[1] + 0.22, cp[2]), Rz(2.6)))
    cam = cam_lerp(((VAN_X + 0.25, VAN_TOP + 0.55, 0.05), (VAN_X + 0.05, VAN_TOP + 0.02, -0.62), 42),
                   ((VAN_X + 0.2, VAN_TOP + 0.45, -0.05), (VAN_X + 0.05, VAN_TOP + 0.02, -0.62), 40), at(tv, T_AV, T_ETA))
    def post(img, cam):
        ov.paste(img, ov.pill("AVANT LA DOUCHE", 58, BLUE), W / 2, 300, scale=ov.pop(tv - T_AV))
        if tv >= T_MOU - 0.2: ov.paste(img, ov.pill("MOUSSE À RASER", 58, ov.ORANGE), W / 2, 1310, scale=ov.pop(tv - T_MOU + 0.2))
    return items, cam, env_mirror(), post

def S4(tv):
    """Le chiffon étale une fine couche sur la moitié gauche."""
    u = at(tv, T_ETA - 0.1, T_PUIS - 0.2)
    cx = GX - GW / 4 + 0.1 * math.sin(tv * 7); cy = GY + GH / 2 - 0.08 - (GH - 0.14) * u
    items = base(0.0, 0.0, smear(u)) + cloth(ch(T(cx, cy, GZ + 0.04), Rx(PI / 2)))
    cam = cam_lerp(CAM_MIR, CAM_MIR2, at(tv, T_ETA, T_PUIS))
    def post(img, cam):
        ov.paste(img, ov.pill("UNE FINE COUCHE", 58, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_ETA))
    return items, cam, env_mirror(), post

def S5(tv):
    """Chiffon sec : on essuie jusqu'à ce que ça brille (étincelles)."""
    u = at(tv, T_PUIS + 0.2, T_BRI)
    cx = GX - GW / 2 + 0.06 + (GW / 2 - 0.1) * u; cy = GY + 0.15 * math.sin(tv * 8)
    items = base(0.0, 0.0, smear(1.0, u)) + cloth(ch(T(cx, cy, GZ + 0.04), Rx(PI / 2)), 'F2B33D')
    cam = cam_lerp(CAM_MIR2, CAM_MIR2, 0.0)
    def post(img, cam):
        ov.paste(img, ov.pill("CHIFFON SEC", 58, BLUE), W / 2, 300, scale=ov.pop(tv - T_PUIS))
        if tv >= T_BRI - 0.1:
            for k, (x, y) in enumerate(sparkle_pts()):
                px, py = proj(cam, (x, y, GZ + 0.01)); s = ov.pop(tv - T_BRI + 0.1 - 0.1 * k)
                ov.paste(img, ov.text_img("✦", 90, ov.WHITE), px, py, scale=s)
            ov.paste(img, ov.pill("ÇA BRILLE", 58, GRN), W / 2, 1310, scale=ov.pop(tv - T_BRI))
    return items, cam, env_mirror(), post

def S6(tv):
    """La douche bien chaude : eau qui coule, vapeur."""
    items = base(0.0, 0.25 * at(tv, T_ETLA + 0.5, T_REG)) + shower(tv, T_ETLA) + steam(tv, T_ETLA, T_REG + 3, 5)
    cam = cam_lerp(((0.2, 1.5, 2.6), (0.4, 1.25, -0.6), 50), ((0.1, 1.5, 2.3), (0.2, 1.35, -0.7), 48), at(tv, T_ETLA, T_REG))
    def post(img, cam):
        ov.paste(img, ov.pill("DOUCHE BIEN CHAUDE", 58, HOT), W / 2, 300, scale=ov.pop(tv - T_ETLA))
    return items, cam, env_mirror(), post

def S7(tv):
    """Preuve : à droite la buée envahit tout, à gauche le miroir reste net."""
    ur = 0.25 + 0.75 * at(tv, T_REG, T_PART + 0.4)
    items = base(0.0, ur, steam(tv, T_REG - 3, T_LA + 2, 7))
    cam = cam_lerp(CAM_MIR, ((GX, GY - 0.08, GZ + 2.4), (GX, GY - 0.06, GZ), 40), at(tv, T_REG, T_LA))
    def post(img, cam):
        halves(img, cam, tv, T_REG)
        if tv >= T_PART - 0.2:
            xr, yr = proj(cam, (GX + GW / 4, GY, GZ)); ov.paste(img, ov.cross_icon(80), xr, yr + 380, scale=ov.pop(tv - T_PART + 0.2))
        if tv >= T_NET - 0.2:
            xl, yl = proj(cam, (GX - GW / 4, GY, GZ)); ov.paste(img, ov.check_icon(80), xl, yl + 380, scale=ov.pop(tv - T_NET + 0.2))
    return items, cam, env_mirror(), post

def S8(tv):
    """Le film invisible : gros plan sur la moitié nette ; « ça tient plusieurs jours »."""
    items = base(0.0, 1.0)
    cam = cam_lerp(((GX - 0.05, GY - 0.05, GZ + 2.0), (GX - 0.05, GY - 0.03, GZ), 40), ((GX - 0.1, GY - 0.03, GZ + 1.7), (GX - 0.1, GY - 0.02, GZ), 40), at(tv, T_LA, T_Q))
    def post(img, cam):
        if tv >= T_INV - 0.3: ov.paste(img, ov.pill("FILM INVISIBLE", 58, BLUE), W / 2, 300, scale=ov.pop(tv - T_INV + 0.3))
        if tv >= T_CA - 0.1: ov.paste(img, ov.pill("TIENT PLUSIEURS JOURS", 52, GRN), W / 2, 1310, scale=ov.pop(tv - T_CA + 0.1))
    return items, cam, env_mirror(), post

def S9(tv):
    """Question finale."""
    up = 0.3 + 1.9 * at(tv, T_ECR - 0.3, T_ECR + 0.1)
    items = base(0.0, 1.0) + rog(pos=ROG, yaw=face(ROG, CAMP, -0.2), armR=(up, 0.1), armL=(0.3, 0.9), elbowL=1.5, brow=0.35,
                                mouth=max(talk(tv), 0.25) if tv < VEND else 0.5, blush=1.0 if tv > VEND else 0.0, t=tv)[0]
    cam = cam_lerp(*CAM_ROG, at(tv, T_Q, VEND + TAIL))
    def post(img, cam):
        if tv >= T_ECR - 0.2:
            card(img, [("OUI", "", GRN), ("NON", "", HOT)], at(tv, T_ECR - 0.2, T_ECR + 0.6), 540, 1620, 600, None, hl=None, fs=60)
    return items, cam, env_mirror(), post

SHOTS = [(T_ATT, S1), (T_AV, S2), (T_ETA, S3), (T_PUIS, S4), (T_ETLA, S5), (T_REG, S6), (T_LA, S7), (T_Q, S8), (99, S9)]

def H(d): return aud.hiss(max(0.85, d))

def sfx(P):
    P(H(T_ATT), 0.0, 0.22); P(aud.pop(), T_ATT, 0.5)
    P(aud.pop(), T_AV, 0.5); P(H(0.9), T_MOU, 0.45); P(aud.pop(), T_MOU + 0.2, 0.4)
    P(aud.pop(), T_ETA, 0.5); [P(H(0.9), T_ETA + 0.9 * k, 0.12) for k in range(int(max(1, (T_PUIS - T_ETA) / 0.9)))]
    P(aud.pop(), T_PUIS, 0.5); [P(H(0.9), T_PUIS + 0.9 * k, 0.1) for k in range(int(max(1, (T_BRI - T_PUIS) / 0.9)))]
    P(aud.ding(), T_BRI, 0.5)
    P(aud.clunk(), T_ETLA, 0.4); P(aud.rainnoise(max(0.8, T_LA - T_ETLA)), T_ETLA + 0.1, 0.25)
    P(aud.pop(), T_REG, 0.5); P(aud.pop(), T_REG + 0.2, 0.4); P(aud.beep(0.2, 300), T_PART, 0.4); P(aud.ding(), T_NET, 0.5)
    P(aud.pop(), T_INV, 0.4); P(aud.pop(), T_CA, 0.4)
    P(aud.pop(), T_Q, 0.5); P(aud.pop(), T_ECR, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_miroir')
