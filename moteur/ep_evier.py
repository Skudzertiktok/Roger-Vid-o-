"""Épisode : « Ton évier se vide au ralenti après le repas ? » — déboucher sans plombier : eau très chaude (1 à 2 L, en plusieurs fois),
ventouse (un peu d'eau, trop-plein bouché avec un chiffon mouillé, une dizaine de coups), siphon démonté au-dessus d'un seau (gants),
revissé puis contrôlé ; soude caustique en dernier recours (gants, lunettes, jamais mélangée) ; la graisse de cuisson va à la poubelle.
Sources : Que Choisir (alternatives aux déboucheurs chimiques), Bricomarché, Darty (soude = dernier recours), Test-Achats."""
from epcore import *
from set_cuisine import kitchen, sink_doors, water, grease_film, siphon, bucket, plunger, kettle, pan_grease, trash, paper, env_kitchen, SX, SZ, BY, TOP, OVEN_X
from w_evier import WORDS, VEND, M
from kit import make_K, make_talk, face, card

OFF, TAIL = 0.3, 3.0
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("trois", "étapes,"), "3 ÉTAPES"), (("un", "ou", "deux", "litres"), "1 OU 2 LITRES"), (("une", "dizaine"), "10 FOIS"),
         (("soude", "caustique ?"), "SOUDE CAUSTIQUE ?"), (("trop-plein",), "TROP-PLEIN")]
HL = {"ÉVIER", "RALENTI", "REPAS ?", "STOP", "PRODUIT", "ROGER !", "ROGER", "3 ÉTAPES", "PLOMBIER", "UN", "CHAUDE", "1 OU 2 LITRES", "FONDRE",
      "GRAISSE", "DEUX", "VENTOUSE", "TROP-PLEIN", "POMPE", "10 FOIS", "GAGNÉ", "TROIS", "SIPHON", "SEAU", "GANTS", "DÉVISSE", "FUIT",
      "SOUDE CAUSTIQUE ?", "RECOURS", "LUNETTES", "JAMAIS", "SECRET", "POUBELLE", "FÊTES ?"}
SUBS = build_subs(WORDS, MERGE)

ETS = [w[1] for w in WORDS if w[0] == 'Et']
T_SALUT = K("Salut"); T_UN = K("Un"); T_DEUX = K("Deux"); T_TROIS = K("Trois"); T_SOUDE = ETS[0]; T_SECRET = K("Le"); T_CTA = ETS[-1]
HOOK = ("TON ÉVIER SE VIDE", "AU RALENTI ?", T_SALUT)
CTA = ("ET TOI, ÉVIER BOUCHÉ", "PENDANT LES FÊTES ?", T_CTA)

BLUE = (40, 120, 230); HOT = (232, 64, 52); DARK = (30, 30, 40); GRN = (40, 160, 80)
ROG = (0.75, 0, 0.05); CAMP = (0.35, 1.6, 2.9)
CAM_SINK = ((0.05, 1.6, 0.45), (0.0, 0.76, -0.66), 50)
CAM_UNDER = ((0.3, 0.68, 0.85), (0.0, 0.36, -0.7), 50)

def base(doors=0.0, lvl=0.0, dirty=1.0, gr=0.0, drop=0.0, clog=1.0, extra=()):
    return list(kitchen()) + sink_doors(doors) + water(lvl, dirty) + grease_film(gr) + siphon(drop, clog) + list(extra)

def stream(tv, t0, t1, src, seed):
    return drops(tv, t0, t1, [src], 0.03, seed, g=6.0, floor=BY + 0.02)

def steam(tv, t0, t1, seed=3):
    return smoke(tv, t0, t1, (SX, BY + 0.1, SZ), 4, 1.2, (0, 0.3, 0), 0.06, 0.012, 0.035, (0.95, 0.95, 0.95), (0.85, 0.88, 0.9), seed, emit=0.6)

# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : évier plein d'eau grise et grasse, rien ne descend."""
    items = base(lvl=0.85, gr=1.0)
    items += [(plunger(), ch(T(0.55, TOP, -0.6), Rz(0.25)))]
    cam = cam_lerp(CAM_SINK, ((0.04, 1.42, 0.15), (0.0, 0.76, -0.66), 46), at(tv, 0, T_SALUT))
    def post(img, cam):
        x, y = proj(cam, (SX, BY + 0.13, SZ)); ov.ring(img, x, y, 300, 190, at(tv, 0.2, 0.9), HOT, 14)
        if tv >= K("Stop") - 0.1: ov.paste(img, ov.pill("ÇA NE DESCEND PLUS", 56, DARK), W / 2, 1480, scale=ov.pop(tv - K("Stop") + 0.1))
        if tv >= K("produit") - 0.3:
            ov.paste(img, ov.pill("PAS N'IMPORTE QUEL PRODUIT", 50, HOT), W / 2, 1600, scale=ov.pop(tv - K("produit") + 0.3))
    return items, cam, env_kitchen(), post

def S2(tv):
    items = base(lvl=0.85, gr=1.0)
    point = tv >= T_SALUT + 0.9
    items += rog(pos=ROG, yaw=face(ROG, CAMP, -0.2), armR=(0.3, 0.9) if point else (2.6, 0.2), elbowR=1.5 if point else 0.0, armL=(0.2, 0.1),
                 brow=0.2, mouth=talk(tv), t=tv)[0]
    cam = cam_lerp((CAMP, (0.4, 1.15, -0.5), 56), ((0.4, 1.6, 2.6), (0.45, 1.15, -0.5), 54), at(tv, T_SALUT, T_UN))
    def post(img, cam):
        if tv >= K("étapes") - 0.3: ov.paste(img, ov.text_img("3 ÉTAPES", 130, ov.YEL), W / 2, 330, scale=ov.pop(tv - K("étapes") + 0.3, 0.2))
        if tv >= K("plombier") - 0.2: ov.paste(img, ov.pill("SANS PLOMBIER", 58, GRN), W / 2, 1480, scale=ov.pop(tv - K("plombier") + 0.2))
    return items, cam, env_kitchen(), post

def S3(tv):
    """1 · eau très chaude, en plusieurs fois ; la graisse fond."""
    t_v = K("Verse"); t_f = K("fondre")
    pour = at(tv, t_v - 0.2, t_v + 0.4) * (1 - at(tv, T_DEUX - 0.6, T_DEUX - 0.2))
    kp = np.array((SX - 0.25, TOP + 0.35, SZ + 0.05)); ang = -0.9 * ease(pour)
    items = base(lvl=0.85 - 0.25 * at(tv, t_v, T_DEUX), dirty=1.0 - 0.4 * at(tv, t_f, T_DEUX), gr=1.0 - at(tv, t_f - 0.3, t_f + 1.5))
    items += [(kettle(), ch(T(*kp), Ry(PI / 2), Rx(-ang)))]
    if pour > 0.6:
        sp = kp + np.array((0.13, 0.12 * math.cos(-ang) - 0.05, 0.0))
        items += stream(tv, t_v, T_DEUX - 0.4, sp, 7)
    items += steam(tv, t_v, T_DEUX)
    cam = cam_lerp(((0.45, 1.55, 0.6), (0.0, 0.85, -0.66), 52), ((0.35, 1.5, 0.35), (0.0, 0.82, -0.66), 48), at(tv, T_UN, T_DEUX))
    def post(img, cam):
        ov.paste(img, ov.pill("1 · L'EAU TRÈS CHAUDE", 56, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_UN))
        if tv >= K("litres") - 0.4 and tv < t_f - 0.2:
            ov.paste(img, ov.pill("1 À 2 LITRES, EN PLUSIEURS FOIS", 46, BLUE), W / 2, 1480, scale=ov.pop(tv - K("litres") + 0.4))
        if tv >= t_f - 0.2: ov.paste(img, ov.pill("LA GRAISSE FOND", 58, GRN), W / 2, 1480, scale=ov.pop(tv - t_f + 0.2))
    return items, cam, env_kitchen(), post

def S4(tv):
    """2 · ventouse : un peu d'eau, trop-plein bouché, une dizaine de coups ; ça glougloute."""
    t_r = K("Remplis"); t_b = K("bouche"); t_p = K("pompe"); t_g = K("glougloute")
    drain = at(tv, t_g, t_g + 1.6)
    lvl = 0.6 * (1 - drain)
    pump = 0.0
    if t_p <= tv < t_g: pump = 0.5 + 0.5 * math.sin((tv - t_p) * 2 * PI * 2.2)
    pl = [(plunger(), T(SX + 0.02, BY + 0.03 + 0.07 * pump, SZ))]
    rag = [(box(0.09, 0.02, 0.06, hexc('5B8FD6')), T(SX, TOP - 0.06, SZ - 0.19))] if tv >= t_b - 0.2 else []
    items = base(lvl=lvl, dirty=0.6, gr=0.0) + pl + rag
    cam = cam_lerp(((-0.45, 1.8, 0.75), (0.0, 0.8, -0.66), 50), ((-0.35, 1.75, 0.55), (0.0, 0.8, -0.66), 47), at(tv, T_DEUX, T_TROIS))
    def post(img, cam):
        ov.paste(img, ov.pill("2 · LA VENTOUSE", 58, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_DEUX))
        if tv < t_g - 0.1:
            rows = []
            if tv >= t_r - 0.1: rows.append(("UN PEU D'EAU", "✓", GRN))
            if tv >= t_b - 0.1: rows.append(("TROP-PLEIN BOUCHÉ", "✓", GRN))
            if tv >= t_p - 0.1: rows.append(("POMPE FORT", "×10", HOT))
            if rows: card(img, rows, at(tv, t_r - 0.1, t_r + 1.0), 540, 1450, 880, None, hl=len(rows) - 1, fs=46)
            if tv >= t_b - 0.1:
                x, y = proj(cam, (SX, TOP - 0.05, SZ - 0.19)); ov.ring(img, x, y, 70, 50, at(tv, t_b - 0.1, t_b + 0.5), ov.YEL, 10)
        else:
            if drain > 0.05:
                x, y = proj(cam, (SX, BY + 0.05, SZ)); ov.arrow(img, [(x, y - 120), (x, y - 40), (x, y + 60)], (tv * 1.5) % 1.0, (120, 200, 255), 18)
            if tv >= K("gagné") - 0.2: ov.paste(img, ov.pill("C'EST GAGNÉ !", 64, GRN), W / 2, 1480, scale=ov.pop(tv - K("gagné") + 0.2))
    return items, cam, env_kitchen(), post

def S5(tv):
    """3 · siphon : seau, gants, dévisser, vider, rincer, revisser, contrôler."""
    t_s = K("seau"); t_d = K("dévisse"); t_v = K("Vide-le"); t_rv = K("revisse-le"); t_f = K("fuit")
    drop = at(tv, t_d, t_d + 0.9) * (1 - at(tv, t_rv, t_rv + 0.8))
    clog = 1.0 - at(tv, t_v, t_v + 0.6)
    doors = at(tv, T_TROIS - 0.1, T_TROIS + 0.7)
    flow = []
    if tv >= t_f - 0.6:
        flow = drops(tv, t_f - 0.6, T_SOUDE, [(SX, BY + 0.6, SZ)], 0.05, 9, g=6.0, floor=BY)
    items = base(doors=doors, lvl=0.0, gr=0.0, drop=drop, clog=clog, extra=bucket()) + flow
    cam = cam_lerp(CAM_UNDER, ((0.22, 0.62, 0.6), (0.0, 0.34, -0.7), 46), at(tv, T_TROIS, T_SOUDE))
    def post(img, cam):
        ov.paste(img, ov.pill("3 · LE SIPHON", 58, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_TROIS))
        if tv < t_d - 0.1:
            rows = []
            if tv >= t_s - 0.1: rows.append(("UN SEAU DESSOUS", "✓", GRN))
            if tv >= K("gants") - 0.1: rows.append(("DES GANTS", "✓", GRN))
            if rows: card(img, rows, at(tv, t_s - 0.1, t_s + 1.0), 540, 1480, 820, None, hl=len(rows) - 1)
        elif tv < t_rv - 0.1:
            ov.paste(img, ov.pill("DÉVISSE À LA MAIN", 56, BLUE), W / 2, 1480, scale=ov.pop(tv - t_d + 0.1))
            if tv >= t_v - 0.1:
                ov.paste(img, ov.pill("VIDE + RINCE", 56, GRN), W / 2, 1600, scale=ov.pop(tv - t_v + 0.1))
            elif drop > 0.6:
                x, y = proj(cam, (SX, 0.18, SZ + 0.12)); ov.ring(img, x, y, 110, 80, at(tv, t_d + 0.6, t_d + 1.2), HOT, 10)
        else:
            ov.paste(img, ov.pill("REVISSE BIEN", 56, BLUE), W / 2, 1480, scale=ov.pop(tv - t_rv + 0.1))
            if tv >= t_f - 0.3: ov.paste(img, ov.pill("EAU QUI COULE : PAS DE FUITE ?", 46, GRN), W / 2, 1600, scale=ov.pop(tv - t_f + 0.3))
    return items, cam, env_kitchen(), post

def S6(tv):
    """Soude caustique : dernier recours."""
    items = base(lvl=0.0, gr=0.0)
    items += rog(pos=ROG, yaw=face(ROG, CAMP, -0.2), armR=(0.3, 0.9), elbowR=1.6, armL=(0.3, 0.9), elbowL=1.6, brow=-0.3, mouth=talk(tv), t=tv)[0]
    cam = cam_lerp(((0.6, 1.55, 2.6), (0.7, 1.1, -0.3), 54), ((0.65, 1.55, 2.3), (0.7, 1.1, -0.3), 52), at(tv, T_SOUDE, T_SECRET))
    def post(img, cam):
        ov.paste(img, ov.pill("ET LA SOUDE CAUSTIQUE ?", 54, DARK), W / 2, 300, scale=ov.pop(tv - T_SOUDE))
        if tv >= K("recours") - 0.3:
            rows = [("DERNIER RECOURS", "!", HOT)]
            if tv >= K("lunettes") - 0.3: rows.append(("GANTS + LUNETTES", "✓", GRN))
            if tv >= K("jamais") - 0.1: rows.append(("JAMAIS MÉLANGÉE", "✗", HOT))
            card(img, rows, at(tv, K("recours") - 0.3, K("recours") + 0.8), 540, 1450, 880, None, hl=len(rows) - 1)
    return items, cam, env_kitchen(), post

def S7(tv):
    """Le vrai secret : la graisse de cuisson, essuyée au papier, à la poubelle."""
    t_e = K("l'essuies"); t_p = K("poubelle")
    wipe = at(tv, t_e, t_e + 1.2)
    pp = np.array((OVEN_X - 0.14, TOP + 0.06, -0.58))
    items = base(lvl=0.0, gr=0.0) + [(pan_grease(), ch(T(OVEN_X - 0.14, TOP + 0.012, -0.58), Ry(2.6)))] + [(trash(), T(0.75, 0, -0.1))]
    if t_e - 0.2 <= tv < t_p + 0.6:
        u = at(tv, t_p - 0.3, t_p + 0.4)
        q = lerp(pp + np.array((0.05 * math.sin(tv * 9), 0.03, 0.04 * math.cos(tv * 9))), np.array((0.75, 0.5, -0.1)), ease(u))
        q[1] += 0.3 * math.sin(PI * u)
        items.append((paper(), ch(T(*q), S(0.05))))
    cam = cam_lerp(((1.75, 1.75, 1.0), (0.95, 0.65, -0.45), 50), ((1.65, 1.7, 0.8), (0.95, 0.65, -0.45), 48), at(tv, T_SECRET, T_CTA))
    def post(img, cam):
        ov.paste(img, ov.pill("LE VRAI SECRET : AVANT", 54, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_SECRET))
        if tv >= K("graisse", 2) - 0.2 and tv < t_p - 0.3:
            ov.paste(img, ov.pill("GRAISSE DE CUISSON", 54, DARK), W / 2, 1480, scale=ov.pop(tv - K("graisse", 2) + 0.2))
        if tv >= t_e - 0.1 and tv < t_p - 0.3: ov.paste(img, ov.pill("ESSUIE AVEC UN PAPIER", 52, BLUE), W / 2, 1600, scale=ov.pop(tv - t_e + 0.1))
        if tv >= t_p - 0.3:
            ov.paste(img, ov.pill("→ POUBELLE, PAS L'ÉVIER", 54, GRN), W / 2, 1480, scale=ov.pop(tv - t_p + 0.3))
            x, y = proj(cam, (SX, TOP, SZ)); ov.paste(img, ov.cross_icon(70), x, y - 40, scale=ov.pop(tv - t_p))
    return items, cam, env_kitchen(), post

def S8(tv):
    up = 0.3 + 2.1 * at(tv, T_CTA - 0.4, T_CTA)
    items = base(lvl=0.0, gr=0.0)
    items += rog(pos=ROG, yaw=face(ROG, CAMP, -0.2), armR=(up, 0.1), armL=(up, 0.1), brow=0.2, mouth=max(talk(tv), 0.3) if tv < VEND else 0.5, blush=1.0, t=tv)[0]
    cam = cam_lerp((CAMP, (0.45, 1.15, -0.5), 56), ((0.4, 1.6, 2.6), (0.5, 1.15, -0.5), 54), at(tv, T_CTA, VEND + TAIL))
    def post(img, cam):
        ov.tint(img, (255, 160, 70), 0.04)
    return items, cam, env_kitchen(), post

SHOTS = [(T_SALUT, S1), (T_UN, S2), (T_DEUX, S3), (T_TROIS, S4), (T_SOUDE, S5), (T_SECRET, S6), (T_CTA, S7), (99, S8)]

def sfx(P):
    P(aud.plink(), 0.1, 0.5); P(aud.plink(), 0.6, 0.4); P(aud.beep(0.12, 600), K("Stop"), 0.4); P(aud.thud(0.3, 110), K("produit"), 0.4)
    P(aud.riser(1.0), T_SALUT + 0.2, 0.3); P(aud.ding(), K("étapes"), 0.6); P(aud.pop(), K("plombier"), 0.4)
    P(aud.pop(), T_UN, 0.5); P(aud.hiss(2.5), K("Verse"), 0.35); P(aud.ding(), K("fondre"), 0.5)
    P(aud.pop(), T_DEUX, 0.5); P(aud.pop(), K("Remplis"), 0.4); P(aud.pop(), K("bouche"), 0.4)
    for k in range(8): P(aud.clunk(0.25, 90), K("pompe") + k * 0.45, 0.4)
    P(aud.rainnoise(1.5), K("glougloute"), 0.35); P(aud.ding(), K("gagné"), 0.6)
    P(aud.pop(), T_TROIS, 0.5); P(aud.creak(0.8), T_TROIS, 0.35); P(aud.pop(), K("seau"), 0.4); P(aud.pop(), K("gants"), 0.4)
    P(aud.clunk(0.35), K("dévisse") + 0.8, 0.5); P(aud.plink(), K("Vide-le"), 0.5); P(aud.clunk(0.35), K("revisse-le") + 0.7, 0.5); P(aud.ding(), K("fuit"), 0.5)
    P(aud.pop(), T_SOUDE, 0.5); P(aud.beep(0.12, 600), K("recours"), 0.4); P(aud.pop(), K("lunettes"), 0.4); P(aud.thud(0.3, 110), K("jamais"), 0.4)
    P(aud.pop(), T_SECRET, 0.5); P(aud.pop(), K("l'essuies"), 0.4); P(aud.clunk(0.35), K("poubelle"), 0.5); P(aud.ding(), K("poubelle") + 0.3, 0.5)
    P(aud.pop(), T_CTA, 0.5); P(aud.pop(), T_CTA + 0.3, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_evier')
