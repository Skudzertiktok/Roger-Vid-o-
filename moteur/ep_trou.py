"""Épisode : « Un trou de cheville dans ton mur ? Pas de dentifrice ! » — reboucher proprement (état des lieux) :
1 · préparer le trou : retirer la cheville au cutter en tirant doucement, gratter les bords, enlever la poussière ;
2 · enduit de rebouchage sur un petit couteau à enduire, écrasé dans le trou en croix, lissé d'un seul geste en raclant le surplus ;
séchage (temps indiqué sur le pot) ; 3 · ponçage au papier de verre fin (grain 180 environ), chiffon sec ; trou creux : 2e couche fine ;
retouche de peinture au pinceau en tapotant.
Sources : Castorama (réparer un mur en plaques de plâtre / un trou), Bricomarché, mesdepanneurs.fr, PAP et bailfacile (état des lieux)."""
from epcore import *
from set_bed import bedroom, outside, sashes, env_bed, ZW
from set_mur import hole, cheville, paste_blob, patch, cutter, knife, pot, sandpaper, cloth, brush, frame_pic, tube, decor, HP, on_wall
from w_trou import WORDS, VEND, M
from kit import make_K, make_talk, face, card

OFF, TAIL = 0.3, 3.0
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("Trois", "gestes,"), "3 GESTES,"), (("l'état", "des", "lieux,"), "L'ÉTAT DES LIEUX,")]
HL = {"TROU", "CHEVILLE", "MUR ?", "DENTIFRICE !", "FISSURE,", "JAUNIT,", "L'ÉTAT DES LIEUX,", "VOIT.", "3 GESTES,", "DERNIER,", "PERSONNE",
      "PRÉPARES", "CUTTER,", "DOUCEMENT.", "GRATTES", "POUSSIÈRE.", "MALIN", "L'ENDUIT", "REBOUCHAGE.", "COUTEAU", "ÉCRASES", "CROIX.",
      "LISSES", "GESTE,", "SURPLUS.", "REBOUCHES,", "CADRE ?", "ÉCRIS-LE", "SÉCHER.", "PÉPITE", "PONÇAGE.", "FIN,", "LÉGER,", "CHIFFON",
      "RIEN.", "CREUX ?", "COUCHE,", "FINE.", "PEINTURE,", "PINCEAU,", "TAPOTANT.", "COMMENTAIRE !"}
SUBS = build_subs(WORDS, MERGE)

T_DENT = K("dentifrice"); T_CA = K("Ça"); T_JAUN = K("jaunit"); T_ETAT = K("l'état"); T_TROIS = K("Trois"); T_P1 = K("Premier")
T_RETIR = K("retires"); T_PUIS1 = K("Puis"); T_POUS = K("poussière"); T_P2 = K("Deuxième"); T_ECR = K("l'écrases"); T_PUIS2 = K("Puis", 2)
T_Q = K("Alors"); T_SECH = K("On"); T_P3 = K("Troisième"); T_CHIF = K("chiffon"); T_MAIN = K("Et"); T_CREUX = K("Un", 3)
T_FIN = K("Et", 2); T_PEINT = K("peinture"); T_CTA = K("Alors", 2)
HOOK = ("UN TROU DE CHEVILLE", "DANS TON MUR ?", T_TROIS)
CTA = ("1 · JE REBOUCHE", "OU 2 · UN CADRE ?", T_CTA)

BLUE = (40, 120, 230); HOT = (232, 64, 52); DARK = (30, 30, 40); GRN = (40, 160, 80)
ROG = (0.95, 0, -1.55); CAMP = (0.9, 1.5, 1.6)
HX = HP[0]
CAM_CLOSE = ((HX + 0.22, 1.42, ZW + 0.8), (HX + 0.03, 1.33, ZW), 42)
CAM_NEAR = ((HX + 0.14, 1.39, ZW + 0.58), (HX + 0.02, 1.34, ZW), 40)

def sub_y(tv):
    roger = (T_TROIS <= tv < T_P1) or (T_Q <= tv < T_SECH) or (T_MAIN <= tv < T_CREUX) or tv >= T_CTA
    return 1080 if roger else 1300

def scene(extra=()):
    return list(bedroom()) + list(outside()) + sashes(0.0) + decor() + list(extra)

def wide_cam(tv, a, b, k=0.0):
    return cam_lerp((CAMP, (1.2, 1.1, -2.0), 50), ((0.95, 1.5, 1.2 - k), (1.2, 1.15, -2.0), 48), at(tv, a, b))

def rpose(tv, **kw):
    d = dict(pos=ROG, yaw=face(ROG, CAMP, -0.1), armL=(0.2, 0.1), armR=(0.2, 0.1), brow=0.2, mouth=talk(tv), t=tv); d.update(kw); return d

def dust(tv, t0, t1, seed=2):
    return smoke(tv, t0, t1, HP + np.array((0, -0.01, 0.02)), 10, 0.8, (0, -0.05, 0.12), 0.015, 0.003, 0.008, (0.92, 0.9, 0.85), (0.85, 0.83, 0.8), seed, emit=0.4)

# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : le trou, la cheville ; le tube de dentifrice arrive : croix rouge."""
    items = scene(hole() + cheville(0.0))
    if tv >= T_DENT - 0.3:
        u = ease(at(tv, T_DENT - 0.3, T_DENT + 0.2))
        items.append((tube(), ch(T(HP[0] + 0.12, HP[1] - 0.25 + 0.12 * u, HP[2] + 0.08), Rz(0.5))))
    cam = cam_lerp(((HX + 0.35, 1.45, ZW + 1.15), (HX, 1.32, ZW), 44), CAM_CLOSE, at(tv, 0, T_CA))
    def post(img, cam):
        if tv >= T_DENT:
            ov.paste(img, ov.cross_icon(110), W / 2 + 180, 1350, scale=ov.pop(tv - T_DENT, 0.2))
    return items, cam, env_bed(), post

def S2(tv):
    """Le dentifrice : ça fissure, ça jaunit, ça se voit à l'état des lieux."""
    items = scene(paste_blob(at(tv, T_CA, T_JAUN + 0.4)))
    cam = cam_lerp(CAM_NEAR, ((HX + 0.12, 1.38, ZW + 0.5), (HX + 0.02, 1.34, ZW), 38), at(tv, T_CA, T_TROIS))
    def post(img, cam):
        ys = 1460
        if tv >= T_CA - 0.1: ov.paste(img, ov.pill("ÇA SE FISSURE", 50, HOT), W / 2, ys, scale=ov.pop(tv - T_CA + 0.1))
        if tv >= T_JAUN - 0.1: ov.paste(img, ov.pill("ÇA JAUNIT", 50, HOT), W / 2, ys + 120, scale=ov.pop(tv - T_JAUN + 0.1))
        if tv >= T_ETAT - 0.1: ov.paste(img, ov.pill("ÉTAT DES LIEUX : ÇA SE VOIT", 50, DARK), W / 2, ys + 240, scale=ov.pop(tv - T_ETAT + 0.1))
    return items, cam, env_bed(), post

def S3(tv):
    point = tv >= T_TROIS + 0.6
    items = scene(hole() + cheville(0.0)) + rog(**rpose(tv, armR=(0.3, 0.9) if point else (0.2, 0.1), elbowR=1.5 if point else 0.0, brow=0.3))[0]
    cam = wide_cam(tv, T_TROIS, T_P1)
    def post(img, cam):
        ov.paste(img, ov.text_img("3 GESTES", 130, ov.YEL), W / 2, 330, scale=ov.pop(tv - T_TROIS, 0.2))
        td = K("dernier")
        if tv >= td - 0.2: ov.paste(img, ov.pill("LE 3e : PRESQUE PERSONNE NE LE FAIT", 44, HOT), W / 2, 1520, scale=ov.pop(tv - td + 0.2))
    return items, cam, env_bed(), post

def S4(tv):
    """1 · On retire la cheville au cutter, doucement."""
    out_ = ease(at(tv, K("tirant") - 0.2, T_PUIS1 - 0.1))
    a = ease(at(tv, T_RETIR - 0.3, T_RETIR + 0.4))
    items = scene(hole() + cheville(out_))
    items.append((cutter(), ch(T(HP[0] + 0.14 - 0.08 * a, HP[1] - 0.02, HP[2] + 0.03 + 0.08 * out_ + 0.25 * (1 - a)), Rz(-0.2), Ry(0.3))))
    cam = cam_lerp(CAM_CLOSE, ((HX + 0.3, 1.42, ZW + 0.75), (HX + 0.04, 1.33, ZW), 42), at(tv, T_P1, T_PUIS1))
    def post(img, cam):
        ov.paste(img, ov.pill("1 · PRÉPARE LE TROU", 60, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_P1))
        if tv >= T_RETIR - 0.1: ov.paste(img, ov.pill("CUTTER · ON TIRE DOUCEMENT", 50, DARK), W / 2, 1500, scale=ov.pop(tv - T_RETIR + 0.1))
    return items, cam, env_bed(), post

def S5(tv):
    """On gratte les bords, on enlève la poussière."""
    sc = at(tv, T_PUIS1, T_POUS - 0.2)
    items = scene(hole())
    if tv < T_POUS - 0.1:
        ang = tv * 7.0
        items.append((cutter(), ch(T(HP[0] + 0.07 + 0.015 * math.cos(ang), HP[1] + 0.015 * math.sin(ang), HP[2] + 0.02), Rz(-0.3))))
        items += dust(tv, T_PUIS1 + 0.2, T_POUS - 0.2)
    else:
        u = at(tv, T_POUS - 0.1, T_P2 - 0.2)
        items.append((brush(), ch(T(HP[0] + 0.03 * math.sin(tv * 12), HP[1] + 0.005, HP[2] + 0.03), Rz(0.4), Rx(-1.0))))
    cam = cam_lerp(CAM_NEAR, CAM_NEAR, 0.0)
    def post(img, cam):
        ov.paste(img, ov.pill("GRATTE LES BORDS", 54, DARK), W / 2, 1500, scale=ov.pop(tv - T_PUIS1))
        if tv >= T_POUS - 0.1: ov.paste(img, ov.pill("ZÉRO POUSSIÈRE", 54, GRN), W / 2, 1620, scale=ov.pop(tv - T_POUS + 0.1))
    return items, cam, env_bed(), post

def S6(tv):
    """2 · L'enduit de rebouchage, un peu sur le petit couteau."""
    load = tv >= K("prends") + 0.4
    items = scene(hole())
    items.append((pot(), ch(T(HP[0] - 0.13, HP[1] - 0.24, HP[2] + 0.06), S(0.6))))
    u = ease(at(tv, K("prends") + 0.3, T_ECR))
    items.append((knife(1.0 if load else 0.0), ch(T(lerp(HP[0] - 0.16, HP[0] + 0.02, u), lerp(HP[1] - 0.05, HP[1], u), HP[2] + 0.12 - 0.08 * u), Rx(-0.4 * (1 - u)))))
    cam = cam_lerp(((HX + 0.15, 1.38, ZW + 0.9), (HX - 0.05, 1.28, ZW), 44), CAM_CLOSE, at(tv, T_P2, T_ECR))
    def post(img, cam):
        ov.paste(img, ov.pill("2 · ENDUIT DE REBOUCHAGE", 56, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_P2))
        tc = K("couteau")
        if tv >= tc - 0.2: ov.paste(img, ov.pill("PETIT COUTEAU À ENDUIRE", 50, DARK), W / 2, 1500, scale=ov.pop(tv - tc + 0.2))
    return items, cam, env_bed(), post

def S7(tv):
    """On écrase en croix, puis on lisse d'un seul geste : l'enduit est à fleur."""
    cross = at(tv, T_ECR, T_PUIS2); smooth = ease(at(tv, T_PUIS2 + 0.2, T_Q - 0.3))
    items = scene(patch(min(1.0, 0.5 + cross), proud=1.0 - smooth))
    if tv < T_PUIS2:
        ph = (cross * 4) % 1.0; vert = int(cross * 4) % 2 == 0
        d = 0.05 * math.sin(ph * 2 * PI)
        p = (HP[0] + (0 if vert else d), HP[1] + (d if vert else 0), HP[2] + 0.004)
        items.append((knife(0.0), ch(T(*p), Rx(-0.15))))
    else:
        items.append((knife(0.0), ch(T(HP[0] - 0.08 + 0.18 * smooth, HP[1], HP[2] + 0.004), Rz(-0.25), Rx(-0.2))))
    cam = cam_lerp(CAM_NEAR, CAM_NEAR, 0.0)
    def post(img, cam):
        if tv >= T_ECR - 0.1 and tv < T_PUIS2: ov.paste(img, ov.pill("ÉCRASE EN CROIX", 56, DARK), W / 2, 1500, scale=ov.pop(tv - T_ECR + 0.1))
        if tv >= T_PUIS2 - 0.1: ov.paste(img, ov.pill("LISSE D'UN SEUL GESTE", 56, GRN), W / 2, 1500, scale=ov.pop(tv - T_PUIS2 + 0.1))
    return items, cam, env_bed(), post

def S8(tv):
    """Question : 1 · je rebouche, 2 · je cache derrière un cadre."""
    items = scene(patch(1.0, 0.0)) + rog(**rpose(tv, armR=(0.3, 0.9), elbowR=1.5, brow=0.3))[0]
    tcad = K("cadre")
    if tv >= tcad - 0.3:
        u = ease(at(tv, tcad - 0.3, tcad + 0.3))
        items.append((frame_pic(), T(HP[0], HP[1] - 0.12 + 0.6 * (1 - u), HP[2] + 0.02)))
    cam = wide_cam(tv, T_Q, T_SECH, 0.3)
    def post(img, cam):
        ov.paste(img, ov.pill("ET TOI, LES TROUS ?", 60, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_Q))
        card(img, [("1 · JE REBOUCHE", "", GRN), ("2 · UN CADRE DEVANT", "", HOT)], at(tv, T_Q + 0.5, T_Q + 1.6), 540, 1440, 900, None, hl=None, fs=48)
        te = K("Écris-le")
        if tv >= te - 0.2: ov.paste(img, ov.pill("ÉCRIS 1 OU 2 EN COMMENTAIRE", 46, DARK), W / 2, 1680, scale=ov.pop(tv - te + 0.2))
    return items, cam, env_bed(), post

def S9(tv):
    """Séchage."""
    items = scene(patch(1.0, 0.0))
    cam = cam_lerp(CAM_CLOSE, CAM_NEAR, at(tv, T_SECH, T_P3))
    def post(img, cam):
        u = at(tv, T_SECH, T_P3)
        ov.paste(img, ov.pill("SÉCHAGE : LE TEMPS EST SUR LE POT", 46, BLUE), W / 2, 1500, scale=ov.pop(tv - T_SECH))
        ov.paste(img, ov.text_img("⏱" if False else f"{int(u * 24)} H", 120, ov.YEL), W / 2, 1660, scale=ov.pop(tv - T_SECH - 0.2))
    return items, cam, env_bed(), post

def S10(tv):
    """3 · Le ponçage : papier de verre fin, petit coup léger, puis chiffon sec."""
    sand = tv < T_CHIF - 0.1
    items = scene(patch(1.0, 0.0))
    if sand:
        items.append((sandpaper(), T(HP[0] + 0.03 * math.sin(tv * 16), HP[1] + 0.01 * math.cos(tv * 11), HP[2] + 0.012)))
        items += dust(tv, T_P3 + 0.5, T_CHIF - 0.2, seed=5)
    else:
        u = at(tv, T_CHIF - 0.1, T_MAIN)
        items.append((cloth(), T(HP[0] + 0.1 - 0.2 * u, HP[1] + 0.01 * math.sin(tv * 14), HP[2] + 0.02)))
    cam = cam_lerp(CAM_NEAR, CAM_NEAR, 0.0)
    def post(img, cam):
        ov.paste(img, ov.pill("3 · LE PONÇAGE", 60, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_P3))
        tp = K("Papier")
        if tv >= tp - 0.1: ov.paste(img, ov.pill("PAPIER DE VERRE FIN · COUP LÉGER", 46, DARK), W / 2, 1500, scale=ov.pop(tv - tp + 0.1))
        if tv >= T_CHIF - 0.1: ov.paste(img, ov.pill("+ CHIFFON SEC", 52, BLUE), W / 2, 1620, scale=ov.pop(tv - T_CHIF + 0.1))
    return items, cam, env_bed(), post

def S11(tv):
    """La main passe : plus rien (Roger montre le mur lisse)."""
    items = scene(patch(1.0, 0.0)) + rog(**rpose(tv, armR=(0.3, 0.9), elbowR=1.5, brow=0.2))[0]
    cam = wide_cam(tv, T_MAIN, T_CREUX, 0.3)
    def post(img, cam):
        tr = K("rien")
        if tv >= tr - 0.3:
            ov.paste(img, ov.pill("ON NE SENT PLUS RIEN", 56, GRN), W / 2, 1500, scale=ov.pop(tv - tr + 0.3))
            ov.paste(img, ov.check_icon(70), W / 2, 1660, scale=ov.pop(tv - tr))
    return items, cam, env_bed(), post

def S12(tv):
    """Trou creux ? Deuxième couche fine."""
    u = ease(at(tv, K("Deuxième", 2) - 0.2, T_FIN - 0.2))
    items = scene(patch(1.0, 0.4 * (1 - u)))
    items.append((knife(1.0 if u < 0.3 else 0.0), ch(T(HP[0] - 0.08 + 0.18 * u, HP[1], HP[2] + 0.006), Rz(-0.25), Rx(-0.2))))
    cam = cam_lerp(CAM_NEAR, CAM_NEAR, 0.0)
    def post(img, cam):
        ov.paste(img, ov.pill("UN PEU CREUX ?", 56, HOT), W / 2, 1500, scale=ov.pop(tv - T_CREUX))
        td = K("Deuxième", 2)
        if tv >= td - 0.1: ov.paste(img, ov.pill("2e COUCHE, BIEN FINE", 52, DARK), W / 2, 1620, scale=ov.pop(tv - td + 0.1))
    return items, cam, env_bed(), post

def S13(tv):
    """Touche de peinture au pinceau, en tapotant : le trou disparaît."""
    pt = ease(at(tv, T_PEINT, T_CTA - 0.4))
    items = scene(patch(1.0, 0.0, pt))
    tap = abs(math.sin(tv * 9))
    items.append((brush(), ch(T(HP[0] + 0.01, HP[1] + 0.03, HP[2] + 0.012 + 0.03 * tap), Rx(-1.2))))
    cam = cam_lerp(CAM_NEAR, CAM_CLOSE, at(tv, T_FIN, T_CTA))
    def post(img, cam):
        ov.paste(img, ov.pill("RETOUCHE PEINTURE", 58, BLUE), W / 2, 300, scale=ov.pop(tv - T_FIN))
        tt = K("tapotant")
        if tv >= tt - 0.2: ov.paste(img, ov.pill("AU PINCEAU, EN TAPOTANT", 52, DARK), W / 2, 1500, scale=ov.pop(tv - tt + 0.2))
    return items, cam, env_bed(), post

def S14(tv):
    up = 0.3 + 2.1 * at(tv, T_CTA - 0.4, T_CTA)
    items = scene(patch(1.0, 0.0, 1.0)) + rog(**rpose(tv, armR=(up, 0.1), armL=(up, 0.1), mouth=max(talk(tv), 0.3) if tv < VEND else 0.5, blush=1.0))[0]
    cam = wide_cam(tv, T_CTA, VEND + TAIL)
    def post(img, cam):
        ov.tint(img, (255, 160, 70), 0.06)
    return items, cam, env_bed(), post

SHOTS = [(T_CA, S1), (T_TROIS, S2), (T_P1, S3), (T_PUIS1, S4), (T_P2, S5), (T_ECR, S6), (T_Q, S7), (T_SECH, S8), (T_P3, S9),
         (T_MAIN, S10), (T_CREUX, S11), (T_FIN, S12), (T_CTA, S13), (99, S14)]

def H(d): return aud.hiss(max(0.85, d))

def sfx(P):
    P(aud.pop(), 0.2, 0.4); P(aud.beep(0.25, 300), T_DENT, 0.5); P(aud.pop(), T_CA, 0.4); P(aud.pop(), T_JAUN, 0.4); P(aud.pop(), T_ETAT, 0.4)
    P(aud.ding(), T_TROIS, 0.6); P(aud.pop(), K("dernier"), 0.4)
    P(aud.pop(), T_P1, 0.5); P(aud.creak(0.4), K("tirant"), 0.3); P(aud.plink(), T_PUIS1 - 0.2, 0.5)
    P(H(max(0.4, T_POUS - T_PUIS1 - 0.3)), T_PUIS1 + 0.2, 0.15); P(H(0.6), T_POUS, 0.12)
    P(aud.pop(), T_P2, 0.5); P(aud.pop(), K("couteau"), 0.4); [P(aud.tick(), T_ECR + 0.3 * k, 0.4) for k in range(4)]
    P(H(0.6), T_PUIS2 + 0.2, 0.2); P(aud.ding(), T_Q - 0.4, 0.35)
    P(aud.pop(), T_Q, 0.5); P(aud.pop(), T_Q + 0.5, 0.4); P(aud.pop(), T_Q + 0.65, 0.4); P(aud.pop(), K("Écris-le"), 0.4)
    P(aud.riser(max(0.5, T_P3 - T_SECH)), T_SECH, 0.25)
    P(aud.pop(), T_P3, 0.5); P(H(max(0.5, T_CHIF - T_P3 - 0.5)), T_P3 + 0.5, 0.2); P(aud.pop(), T_CHIF, 0.4)
    P(aud.ding(), K("rien"), 0.5); P(aud.pop(), T_CREUX, 0.4); P(H(0.5), K("Deuxième", 2), 0.15)
    P(aud.pop(), T_FIN, 0.5); [P(aud.tick(), T_PEINT + 0.35 * k, 0.35) for k in range(5)]
    P(aud.pop(), T_CTA, 0.5); P(aud.pop(), T_CTA + 0.3, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_trou')
