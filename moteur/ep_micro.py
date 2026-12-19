"""Épisode : « Tu frottes ton micro-ondes ? Erreur ! » — la vapeur fait le travail, 0 produit :
1 · bol d'eau (qui va au micro-ondes) + jus d'un demi-citron ou trait de vinaigre blanc, 5 min à pleine puissance ;
2 · ne pas ouvrir : encore quelques minutes porte fermée, la vapeur ramollit les éclaboussures ; bol brûlant ;
3 · sortir le plateau tournant (évier, eau chaude, liquide vaisselle), éponge humide sur les parois ; bonus : joint de porte et plafond ;
astuce pour la suite : couvercle à micro-ondes sur l'assiette.
Sources : Samsung, Midea, Panasonic, Haier (bol d'eau + citron/vinaigre, 3 à 5 min, porte fermée ensuite, bol très chaud),
Action, Coolblue, Test-Achats, Meilleure Innovation."""
from epcore import *
from set_cuisine import kitchen, env_kitchen, SX, SZ, BY, TOP
from set_micro import microwave, sponge, env_mw, plate_parts, MX, MZ, MY, CX, FRONT, INNER
from w_micro import WORDS, VEND, M
from kit import make_K, make_talk, face, card

OFF, TAIL = 0.3, 3.0
K = make_K(WORDS); talk = make_talk(WORDS)

def KB(word, n=1):
    """Début du mot qui précède le n-ième `word`."""
    c = 0
    for i, (w, s, e) in enumerate(WORDS):
        if w.strip(',.…:;?! ') == word:
            c += 1
            if c == n: return WORDS[i - 1][1]
    raise KeyError(word)

MERGE = [(("Cinq", "minutes,"), "5 MINUTES,"), (("cinq", "minutes"), "5 MINUTES"), (("Trois", "gestes,"), "3 GESTES,"),
         (("zéro", "produit,"), "0 PRODUIT,"), (("zéro", "effort."), "0 EFFORT."), (("micro-ondes", "?"), "MICRO-ONDES ?")]
HL = {"FROTTES", "MICRO-ONDES ?", "ERREUR !", "5 MINUTES,", "0 PRODUIT,", "0 EFFORT.", "3 GESTES,", "DERNIER,", "PERSONNE", "BOL", "D'EAU.",
      "CITRON", "VINAIGRE", "BLANC.", "5 MINUTES", "PUISSANCE.", "VAPEUR", "TOUT.", "MALIN", "N'OUVRES", "PAS", "PORTE !", "FERMÉE.",
      "BRÛLANT.", "NICKEL,", "REGARDER ?", "ÉCRIS-LE", "PÉPITE", "PLATEAU", "TOURNANT.", "ÉVIER,", "ÉPONGE", "COUP.", "JOINT", "PLAFOND,",
      "GRAISSE.", "COUVERCLE", "ÉCLABOUSSURES.", "COMMENTAIRE !"}
SUBS = build_subs(WORDS, MERGE)

T_ERR = K("Erreur"); T_CINQ = K("Cinq"); T_TROIS = K("Trois"); T_P1 = K("Premier"); T_CIT = K("demi-citron"); T_VIN = K("vinaigre")
T_ALLEZ = K("Allez"); T_REG = K("regarde"); T_P2 = K("Deuxième"); T_ATT = K("attention"); T_Q = K("Alors"); T_P3 = K("Troisième")
T_EVI = K("l'évier"); T_EP = K("Une"); T_BON = K("Bonus"); T_JOINT = K("joint"); T_PLAF = K("plafond"); T_SUITE = KB("pour")
T_COUV = K("couvercle"); T_CTA = K("Alors", 2)
HOOK = ("TU FROTTES TON", "MICRO-ONDES ?", T_CINQ)
CTA = ("1 · NICKEL", "OU 2 · ON N'OSE PAS ?", T_CTA)

BLUE = (40, 120, 230); HOT = (232, 64, 52); DARK = (30, 30, 40); GRN = (40, 160, 80)
ROG = (0.3, 0, 0.15); CAMP = (-0.15, 1.5, 3.4)
CAM_MW = ((-0.62, 1.22, 0.55), (-0.82, 1.02, -0.8), 48)
CAM_IN = ((-0.74, 1.12, 0.12), (-0.86, 1.02, -0.85), 56)

def steam(tv, t0, t1, out=0.0, seed=4):
    vel = (0.0, 0.10 + 0.15 * out, 0.35 * out)
    return smoke(tv, t0, t1, INNER + np.array((0.05, -0.05, 0.0)), 5, 1.1, vel, 0.08, 0.01, 0.032, (0.97, 0.97, 0.97), (0.86, 0.89, 0.92), seed, emit=0.6)

def base(**kw):
    return list(kitchen()) + microwave(**kw)

def sub_y(tv):
    roger = (T_CINQ <= tv < T_P1) or (T_Q <= tv < T_P3) or tv >= T_CTA
    return 1080 if roger else 1330

def timer(img, tv, t0, dur, label, y=1620):
    """Compte à rebours accéléré 5:00 → 0:00 sur `dur` secondes."""
    u = at(tv, t0, t0 + dur); s = int(round(300 * (1 - u))); txt = f"{s // 60}:{s % 60:02d}"
    ov.paste(img, ov.pill(label, 46, DARK), W / 2, y - 120, scale=ov.pop(tv - t0))
    ov.paste(img, ov.text_img(txt, 150, (124, 255, 154)), W / 2, y + 20, scale=ov.pop(tv - t0))

# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : intérieur crasseux, une éponge frotte frénétiquement ; « ERREUR ! »."""
    items = base(open_=1.0, dirt=1.0)
    p = INNER + np.array((0.07 * math.sin(tv * 14), 0.05 + 0.02 * math.cos(tv * 9), -0.05))
    items.append((sponge(), ch(T(*p), Rx(PI / 2), Rz(0.3 * math.sin(tv * 14)))))
    cam = cam_lerp(((-0.7, 1.15, 0.35), (-0.85, 1.03, -0.85), 54), CAM_IN, at(tv, 0, T_CINQ))
    def post(img, cam):
        if tv >= T_ERR - 0.1:
            ov.paste(img, ov.cross_icon(110), W / 2, 1520, scale=ov.pop(tv - T_ERR + 0.1, 0.2))
            ov.paste(img, ov.pill("FROTTER = PERDRE SON TEMPS", 48, HOT), W / 2, 1690, scale=ov.pop(tv - T_ERR - 0.2))
    return items, cam, env_kitchen(), post

def S2(tv):
    point = tv >= T_CINQ + 0.6
    items = base(open_=1.0) + rog(pos=ROG, yaw=face(ROG, CAMP, -0.15), armR=(0.3, 0.1), armL=(0.3, 0.9) if point else (0.2, 0.1),
                                  elbowL=1.5 if point else 0.0, brow=0.3, mouth=talk(tv), t=tv)[0]
    cam = cam_lerp((CAMP, (-0.05, 1.15, -0.5), 50), ((-0.2, 1.5, 3.0), (-0.05, 1.15, -0.5), 48), at(tv, T_CINQ, T_P1))
    def post(img, cam):
        ov.paste(img, ov.pill("5 MIN", 64, GRN), W / 2 - 200, 330, scale=ov.pop(tv - T_CINQ))
        if tv >= K("produit") - 0.2: ov.paste(img, ov.pill("0 PRODUIT", 64, BLUE), W / 2 + 170, 330, scale=ov.pop(tv - K("produit") + 0.2))
        if tv >= T_TROIS - 0.1: ov.paste(img, ov.text_img("3 GESTES", 120, ov.YEL), W / 2, 470, scale=ov.pop(tv - T_TROIS + 0.1, 0.2))
        td = K("dernier")
        if tv >= td - 0.2: ov.paste(img, ov.pill("LE 3e : PRESQUE PERSONNE NE LE FAIT", 44, HOT), W / 2, 1520, scale=ov.pop(tv - td + 0.2))
    return items, cam, env_kitchen(), post

def S3(tv):
    """1 · Un bol d'eau + demi-citron ou vinaigre blanc, posé sur le plateau."""
    drop = at(tv, T_CIT - 0.2, T_CIT + 0.4)
    items = base(open_=1.0, lemon=False)
    if drop < 1:
        items.append((plate_parts()['lemon'], T(CX + 0.05, MY + 0.36 - 0.27 * ease(drop), MZ)))
    else:
        items = base(open_=1.0)
    items += steam(tv, 99, 100)
    cam = cam_lerp(CAM_MW, CAM_IN, at(tv, T_P1, T_ALLEZ))
    def post(img, cam):
        ov.paste(img, ov.pill("1 · UN BOL D'EAU", 60, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_P1))
        if tv >= T_CIT - 0.3:
            card(img, [("½ CITRON PRESSÉ", "✓", GRN), ("OU VINAIGRE BLANC", "✓", GRN)], at(tv, T_CIT - 0.3, T_VIN + 0.6), 540, 1580, 780, None, hl=None, fs=50)
    return items, cam, env_kitchen(), post

def S4(tv):
    """5 min à pleine puissance : porte fermée, lumière, plateau qui tourne, puis la vapeur envahit la cavité."""
    shut = at(tv, T_ALLEZ - 0.1, T_ALLEZ + 0.4); on = tv >= T_ALLEZ + 0.4
    view_in = tv >= T_REG - 0.3
    items = base(open_=0.0 if view_in else 1 - shut, on=on and not view_in, spin=tv * 1.6, dirt=1.0)
    if view_in:  # vue « à travers » : porte retirée, cavité pleine de vapeur
        items = list(kitchen()) + [it for it in microwave(open_=1.0, on=False, spin=tv * 1.6, dirt=1.0 - 0.4 * at(tv, T_REG, T_P2))]
        items += steam(tv, T_ALLEZ, T_P2 + 1, 0.0)
    cam = cam_lerp(CAM_MW, ((-0.66, 1.18, 0.35), (-0.84, 1.02, -0.8), 50), at(tv, T_ALLEZ, T_REG)) if not view_in else \
        cam_lerp(CAM_IN, ((-0.76, 1.1, 0.02), (-0.86, 1.02, -0.85), 58), at(tv, T_REG, T_P2))
    def post(img, cam):
        if not view_in:
            if tv >= T_ALLEZ + 0.3: timer(img, tv, T_ALLEZ + 0.3, max(0.8, T_REG - T_ALLEZ - 0.6), "PLEINE PUISSANCE")
        else:
            ov.tint(img, (255, 220, 150), 0.08)
            ov.paste(img, ov.pill("LA VAPEUR DÉCOLLE TOUT", 56, GRN), W / 2, 1550, scale=ov.pop(tv - T_REG + 0.3))
    return items, cam, env_mw(0.0 if view_in else (1.0 if on else 0.0)), post

def S5(tv):
    """2 · Tu n'ouvres pas la porte ! Encore 5 min porte fermée ; bol brûlant."""
    items = base(open_=0.0, on=False, dirt=0.6)
    cam = cam_lerp(((-0.55, 1.2, 0.5), (-0.82, 1.02, -0.8), 48), ((-0.6, 1.18, 0.32), (-0.82, 1.02, -0.8), 50), at(tv, T_P2, T_Q))
    def post(img, cam):
        ov.paste(img, ov.pill("2 · NE L'OUVRE PAS !", 60, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_P2))
        x, y = proj(cam, (MX - 0.06, MY + 0.15, FRONT))
        tn = K("n'ouvres")
        if tv >= tn: ov.paste(img, ov.cross_icon(90), x, y, scale=ov.pop(tv - tn))
        tf = K("fermée")
        if tv >= tf - 0.5 and tv < T_ATT - 0.1: timer(img, tv, tf - 0.5, max(0.8, T_ATT - tf - 0.2), "PORTE FERMÉE", 1620)
        if tv >= T_ATT - 0.1:
            ov.paste(img, ov.pill("ATTENTION : BOL BRÛLANT", 54, HOT), W / 2, 1560, scale=ov.pop(tv - T_ATT + 0.1))
    return items, cam, env_kitchen(), post

def S6(tv):
    """Question à commenter."""
    items = base(open_=0.0) + rog(pos=ROG, yaw=face(ROG, CAMP, -0.15), armR=(0.3, 0.9), elbowR=1.5, armL=(0.2, 0.1), brow=0.3, mouth=talk(tv), t=tv)[0]
    cam = cam_lerp(((-0.1, 1.5, 3.2), (-0.02, 1.15, -0.5), 48), ((-0.1, 1.5, 2.8), (-0.02, 1.2, -0.5), 46), at(tv, T_Q, T_P3))
    def post(img, cam):
        ov.paste(img, ov.pill("ET TOI, TON MICRO-ONDES ?", 58, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_Q))
        card(img, [("1 · NICKEL", "", GRN), ("2 · ON N'OSE PAS REGARDER", "", HOT)], at(tv, T_Q + 0.5, T_Q + 1.6), 540, 1440, 940, None, hl=None, fs=50)
        te = K("Écris-le")
        if tv >= te - 0.2: ov.paste(img, ov.pill("ÉCRIS 1 OU 2 EN COMMENTAIRE", 46, DARK), W / 2, 1680, scale=ov.pop(tv - te + 0.2))
    return items, cam, env_kitchen(), post

def S7(tv):
    """3 · On ouvre, la vapeur sort ; le plateau tournant part à l'évier."""
    op = at(tv, T_P3 - 0.2, T_P3 + 0.6); lift = at(tv, K("sors") , T_EVI)
    if lift <= 0:
        items = base(open_=op, dirt=0.6, bowl=False)
    else:
        a = np.array((CX, MY + 0.02, MZ)); b = np.array((SX, BY + 0.06, SZ)); u = ease(lift)
        p = lerp(a, b, u) + np.array((0, 0.35 * math.sin(PI * u), 0.25 * math.sin(PI * u)))
        items = base(open_=1.0, dirt=0.6, plate_M=ch(T(*p), Rx(0.5 * math.sin(PI * u))))
    items += steam(tv, T_P3 - 0.2, T_P3 + 1.2, 1.0, seed=9)
    if tv >= T_EVI:
        items += drops(tv, T_EVI, T_EP, [(SX, TOP + 0.33, SZ - 0.05)], 0.03, 7, g=6.0, floor=BY + 0.05)
    cam = cam_lerp(CAM_MW, ((-0.35, 1.45, 0.75), (-0.4, 0.92, -0.72), 52), at(tv, K("sors"), T_EVI))
    def post(img, cam):
        ov.paste(img, ov.pill("3 · SORS LE PLATEAU", 60, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_P3))
        if tv >= T_EVI - 0.1: ov.paste(img, ov.pill("EAU CHAUDE + LIQUIDE VAISSELLE", 46, BLUE), W / 2, 1560, scale=ov.pop(tv - T_EVI + 0.1))
    return items, cam, env_kitchen(), post

def S8(tv):
    """L'éponge humide passe sur les parois : les taches partent (preuve)."""
    u = at(tv, T_EP + 0.3, T_BON - 0.3); wx = -1.0 + 2.3 * u
    items = list(kitchen()) + microwave(open_=1.0, dirt=0.6, wipe_x=wx, plate=False)
    p = (CX + 0.17 * wx, MY + 0.12 + 0.08 * math.sin(tv * 9), MZ - 0.05)
    items.append((sponge(), ch(T(*p), Rx(PI / 2))))
    cam = cam_lerp(CAM_IN, ((-0.76, 1.1, 0.05), (-0.86, 1.02, -0.85), 58), at(tv, T_EP, T_BON))
    def post(img, cam):
        ov.paste(img, ov.pill("ÉPONGE HUMIDE", 58, GRN), W / 2, 1520, scale=ov.pop(tv - T_EP))
        tt = K("tout", 2) if len([w for w in WORDS if w[0].strip(',.') == 'tout']) > 1 else T_EP + 2
        if tv >= tt - 0.1: ov.paste(img, ov.pill("TOUT PART D'UN COUP", 52, DARK), W / 2, 1660, scale=ov.pop(tv - tt + 0.1))
    return items, cam, env_kitchen(), post

def S9(tv):
    """Bonus : le joint de la porte et le plafond."""
    items = list(kitchen()) + microwave(open_=1.0, dirt=0.0, plate=False)
    cam = cam_lerp(((-0.5, 1.2, 0.35), (-0.95, 1.05, -0.7), 50), ((-0.55, 1.18, 0.25), (-0.95, 1.05, -0.7), 52), at(tv, T_BON, T_SUITE))
    def post(img, cam):
        ov.paste(img, ov.pill("BONUS", 66, BLUE), W / 2, 300, scale=ov.pop(tv - T_BON))
        if tv >= T_JOINT - 0.2:
            x, y = proj(cam, (MX - 0.26, MY + 0.15, FRONT + 0.02)); ov.ring(img, x, y, 70, 260, at(tv, T_JOINT - 0.2, T_JOINT + 0.3), ov.YEL, 10)
            ov.paste(img, ov.pill("LE JOINT", 46, DARK), x + 200, y - 120, scale=ov.pop(tv - T_JOINT + 0.2))
        if tv >= T_PLAF - 0.2:
            x, y = proj(cam, (CX, MY + 0.275, MZ)); ov.ring(img, x, y, 220, 60, at(tv, T_PLAF - 0.2, T_PLAF + 0.3), ov.YEL, 10)
            ov.paste(img, ov.pill("LE PLAFOND", 46, DARK), W / 2, 1560, scale=ov.pop(tv - T_PLAF + 0.2))
    return items, cam, env_kitchen(), post

def S10(tv):
    """Pour la suite : un couvercle sur l'assiette."""
    items = list(kitchen()) + microwave(open_=1.0, dirt=0.0, bowl=False, lid=tv >= T_COUV - 0.1, spin=tv * 1.2)
    if tv < T_COUV - 0.1:
        items.append((plate_parts()['food'], T(CX, MY + 0.028, MZ)))
        u = at(tv, T_SUITE, T_COUV - 0.1); items.append((plate_parts()['lid'], T(CX, MY + 0.45 - 0.42 * ease(u), MZ)))
    cam = cam_lerp(CAM_MW, ((-0.7, 1.15, 0.3), (-0.84, 1.0, -0.8), 52), at(tv, T_SUITE, T_CTA))
    def post(img, cam):
        ov.paste(img, ov.pill("POUR LA SUITE", 58, BLUE), W / 2, 300, scale=ov.pop(tv - T_SUITE))
        if tv >= T_COUV - 0.1:
            ov.paste(img, ov.pill("UN COUVERCLE = 0 ÉCLABOUSSURE", 48, GRN), W / 2, 1560, scale=ov.pop(tv - T_COUV + 0.1))
            ov.paste(img, ov.check_icon(70), W / 2, 1720, scale=ov.pop(tv - T_COUV - 0.2))
    return items, cam, env_kitchen(), post

def S11(tv):
    up = 0.3 + 2.1 * at(tv, T_CTA - 0.4, T_CTA)
    items = base(open_=0.0, dirt=0.0) + rog(pos=ROG, yaw=face(ROG, CAMP, -0.15), armR=(up, 0.1), armL=(up, 0.1), brow=0.2,
                                              mouth=max(talk(tv), 0.3) if tv < VEND else 0.5, blush=1.0, t=tv)[0]
    cam = cam_lerp((CAMP, (-0.05, 1.15, -0.5), 50), ((-0.2, 1.5, 3.0), (-0.05, 1.2, -0.5), 48), at(tv, T_CTA, VEND + TAIL))
    def post(img, cam):
        ov.tint(img, (255, 160, 70), 0.06)
    return items, cam, env_kitchen(), post

SHOTS = [(T_CINQ, S1), (T_P1, S2), (T_ALLEZ, S3), (T_P2, S4), (T_Q, S5), (T_P3, S6), (T_EP, S7), (T_BON, S8), (T_SUITE, S9), (T_CTA, S10), (99, S11)]

def H(d): return aud.hiss(max(0.85, d))

def sfx(P):
    for k in range(2): P(H(0.9), 0.1 + 0.9 * k, 0.25)
    P(aud.beep(0.25, 300), T_ERR, 0.5); P(aud.ding(), T_CINQ, 0.5); P(aud.pop(), K("produit"), 0.4); P(aud.pop(), T_TROIS, 0.5); P(aud.pop(), K("dernier"), 0.4)
    P(aud.pop(), T_P1, 0.5); P(aud.plink(), T_CIT + 0.3, 0.6); P(aud.pop(), T_VIN, 0.4)
    P(aud.clunk(), T_ALLEZ + 0.3, 0.6); [P(aud.beep(0.08, 1800), T_ALLEZ + 0.45 + 0.12 * k, 0.3) for k in range(2)]
    P(H(max(1.0, T_P2 - T_REG)), T_REG - 0.3, 0.22); P(aud.ding(), T_REG + 0.2, 0.5)
    P(aud.pop(), T_P2, 0.5); P(aud.beep(0.2, 400), K("n'ouvres"), 0.4); P(aud.beep(0.12, 700), T_ATT, 0.4)
    P(aud.pop(), T_Q, 0.5); P(aud.pop(), T_Q + 0.5, 0.4); P(aud.pop(), T_Q + 0.65, 0.4); P(aud.pop(), K("Écris-le"), 0.4)
    P(aud.pop(), T_P3, 0.5); P(aud.clunk(), T_P3 - 0.1, 0.4); P(H(1.2), T_P3, 0.25); P(aud.rainnoise(max(0.5, T_EP - T_EVI)), T_EVI, 0.15)
    P(aud.pop(), T_EP, 0.5); P(H(max(0.5, T_BON - T_EP - 0.5)), T_EP + 0.3, 0.12); P(aud.ding(), T_BON - 0.4, 0.4)
    P(aud.pop(), T_BON, 0.5); P(aud.pop(), T_JOINT, 0.4); P(aud.pop(), T_PLAF, 0.4)
    P(aud.pop(), T_SUITE, 0.5); P(aud.clunk(), T_COUV, 0.4); P(aud.ding(), T_COUV + 0.2, 0.4)
    P(aud.pop(), T_CTA, 0.5); P(aud.pop(), T_CTA + 0.3, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_micro')
