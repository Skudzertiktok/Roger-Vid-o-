"""Épisode : « Ton robinet goutte ? Ça te coûte cher. » — un robinet qui goutte ≈ 4 L/h, ≈ 35 m³/an, plus de 100 € par an (ALEC Montpellier,
Paris Habitat, EDF izi, Xpair ; Que Choisir donne 26 à 43 m³ selon le débit) ; 1 · couper l'eau (robinet d'arrêt sous l'évier ou général), ouvrir pour
vider, boucher la bonde ; 2 · robinet à deux poignées : capuchon, poignée, tête dévissée à la clé, joint usé remplacé (quelques centimes) ;
mitigeur : on remplace la cartouche ; 3 · emporter l'ancienne pièce au magasin (même taille), remonter, rouvrir doucement.
Sources : Castorama, Bricomarché (réparer un robinet qui fuit), Que Choisir (fuites d'eau)."""
from epcore import *
from set_cuisine import sink_doors, siphon, env_kitchen, SX, SZ, BY, TOP
from set_robinet import kitchen_notap, tap2, tap1, cloth, valve_under, SPOUT, TZ, HX
from w_goutte import WORDS, VEND, M
from kit import make_K, make_talk, face, card

OFF, TAIL = 0.3, 2.5
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("quatre", "litres"), "4 LITRES"), (("trente-cinq", "mètres", "cubes,"), "35 M³"), (("cent", "euros"), "100 €"),
         (("trois", "étapes,"), "3 ÉTAPES"), (("quelques", "centimes."), "QUELQUES CENTIMES"), (("deux", "poignées,"), "DEUX POIGNÉES")]
HL = {"GOUTTE ?", "CHER.", "ROGER.", "4 LITRES", "35 M³", "100 €", "3 ÉTAPES", "DERNIÈRE,", "UN", "COUPE", "L'EAU.", "VIDER", "CHIFFON,",
      "DEUX POIGNÉES", "MITIGEUR", "DEUX", "CAPUCHON,", "POIGNÉE,", "TÊTE", "CLÉ.", "JOINT", "USÉ.", "QUELQUES CENTIMES", "CARTOUCHE",
      "TROIS", "EMPORTE", "MAGASIN,", "TAILLE.", "DOUCEMENT.", "GOUTTE,", "MERCI.", "PHOTO", "ORDRE.", "MITIGEUR ?"}
SUBS = build_subs(WORDS, MERGE)

ETS = [w[1] for w in WORDS if w[0] == 'Et']
T_SALUT = K("Salut"); T_JE = K("Je"); T_UN = K("Un", 2); T_Q = ETS[0]; T_DEUX = K("Deux"); T_MIX = K("Sur", 2); T_TROIS = K("Trois")
T_PLUS = K("Plus"); T_CTA = K("Alors")
HOOK = ("TON ROBINET GOUTTE ?", "+ DE 100 € PAR AN", T_SALUT)
CTA = ("ET TOI : DEUX POIGNÉES", "OU MITIGEUR ?", T_CTA)

BLUE = (40, 120, 230); HOT = (232, 64, 52); DARK = (30, 30, 40); GRN = (40, 160, 80)
ROG = (0.75, 0, 0.05); CAMP = (0.35, 1.6, 2.9)
CAM_TAP = ((0.12, 1.32, -0.25), (0.0, 1.0, -0.9), 40)
CAM_SINK = ((0.05, 1.6, 0.45), (0.0, 0.8, -0.7), 50)
CAM_UNDER = ((0.35, 0.68, 0.85), (0.1, 0.38, -0.8), 50)
SD = sphere(0.014, 6, 4, hexc('8FC4EE'), emit=0.4, cast=False)

def drip(tv, t0, t1, every=0.55, seed=3):
    return drops(tv, t0, t1, [SPOUT + np.array((0, -0.01, 0))], every, seed, g=5.0, floor=BY + 0.01, mesh=SD)

def base(doors=0.0, extra=(), t2=None, t1=None, rag=False, turn=0.0):
    it = list(kitchen_notap()) + sink_doors(doors) + siphon(0.0, 0.0) + valve_under(turn)
    it += tap1(**t1) if t1 is not None else tap2(**(t2 or {}))
    if rag: it += cloth()
    return it + list(extra)

# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : gros plan sur le bec, une goutte tombe, puis une autre."""
    items = base(extra=drip(tv, -0.3, T_SALUT, 0.45))
    cam = cam_lerp(((0.05, 1.42, -0.05), (0.0, 1.0, -0.85), 44), ((0.04, 1.36, -0.2), (0.0, 1.0, -0.85), 40), at(tv, 0, T_SALUT))
    def post(img, cam):
        x, y = proj(cam, SPOUT); ov.ring(img, x, y + 40, 90, 120, at(tv, 0.2, 0.7), ov.YEL, 12)
        if tv >= K("coûte") - 0.2: ov.paste(img, ov.pill("ÇA TE COÛTE CHER", 58, HOT), W / 2, 1480, scale=ov.pop(tv - K("coûte") + 0.2))
    return items, cam, env_kitchen(), post

def S2(tv):
    """Les chiffres : 4 L/heure, 35 m³/an, plus de 100 €."""
    t_q = K("quatre"); t_t = K("trente-cinq"); t_c = K("cent")
    items = base(extra=drip(tv, T_SALUT - 0.5, T_JE, 0.4, 5))
    cam = cam_lerp(CAM_SINK, ((0.05, 1.5, 0.25), (0.0, 0.85, -0.7), 46), at(tv, T_SALUT, T_JE))
    def post(img, cam):
        if tv >= t_q - 0.2: ov.paste(img, ov.text_img("≈ 4 L / HEURE", 110, ov.WHITE), W / 2, 330, scale=ov.pop(tv - t_q + 0.2, 0.2))
        if tv >= t_t - 0.2: ov.paste(img, ov.text_img("35 M³ PAR AN", 120, ov.YEL), W / 2, 1420, scale=ov.pop(tv - t_t + 0.2, 0.2))
        if tv >= t_c - 0.2: ov.paste(img, ov.pill("+ DE 100 € SUR TA FACTURE", 54, HOT), W / 2, 1600, scale=ov.pop(tv - t_c + 0.2))
        if tv >= t_c:
            for k in range(6):
                u = ((tv - t_c) * 0.8 + k / 6) % 1.0
                ov.paste(img, ov.pill("€", 60, GRN), 160 + 150 * k, 1880 - 180 * u, scale=0.9, alpha=1 - u)
    return items, cam, env_kitchen(), post

def S3(tv):
    point = tv >= T_JE + 0.6
    items = base(extra=drip(tv, T_JE - 0.5, T_UN, 0.5, 7))
    items += rog(pos=ROG, yaw=face(ROG, CAMP, -0.2), armR=(0.3, 0.9) if point else (2.6, 0.2), elbowR=1.5 if point else 0.0, armL=(0.2, 0.1),
                 brow=0.2, mouth=talk(tv), t=tv)[0]
    cam = cam_lerp(((0.6, 1.6, 2.9), (0.7, 1.15, -0.5), 56), ((0.6, 1.6, 2.6), (0.72, 1.15, -0.5), 54), at(tv, T_JE, T_UN))
    def post(img, cam):
        if tv >= K("étapes") - 0.3: ov.paste(img, ov.text_img("3 ÉTAPES", 130, ov.YEL), W / 2, 330, scale=ov.pop(tv - K("étapes") + 0.3, 0.2))
        if tv >= K("dernière") - 0.2: ov.paste(img, ov.pill("LA 3e : PRESQUE PERSONNE", 50, HOT), W / 2, 1480, scale=ov.pop(tv - K("dernière") + 0.2))
        if tv >= K("pense") - 0.2: ov.paste(img, ov.pill("N'Y PENSE", 50, DARK), W / 2, 1600, scale=ov.pop(tv - K("pense") + 0.2))
    return items, cam, env_kitchen(), post

def S4(tv):
    """1 · Coupe l'eau sous l'évier, ouvre pour vider, chiffon dans la bonde."""
    t_f = K("Ferme"); t_o = K("Ouvre"); t_b = K("bouche")
    under = tv < t_o - 0.1
    if under:
        items = base(doors=at(tv, T_UN, T_UN + 0.6), turn=at(tv, t_f + 0.4, t_f + 1.0))
        cam = cam_lerp(CAM_UNDER, ((0.35, 0.62, 0.6), (0.15, 0.38, -0.8), 46), at(tv, T_UN, t_o))
    else:
        items = base(turn=1.0, rag=tv >= t_b + 0.3, extra=[])
        cam = cam_lerp(CAM_SINK, ((0.05, 1.45, 0.15), (0.0, 0.8, -0.7), 44), at(tv, t_o, T_Q))
    def post(img, cam):
        ov.paste(img, ov.pill("1 · COUPE L'EAU", 60, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_UN))
        rows = []
        if tv >= t_f - 0.1: rows.append(("ROBINET SOUS L'ÉVIER", "✓", GRN))
        if tv >= t_o - 0.1: rows.append(("OUVRE POUR VIDER", "✓", GRN))
        if tv >= t_b - 0.1: rows.append(("CHIFFON DANS LA BONDE", "✓", GRN))
        if rows: card(img, rows, at(tv, t_f - 0.1, t_f + 0.9), 540, 1560, 960, None, hl=len(rows) - 1, fs=44)
        if under and tv >= t_f:
            x, y = proj(cam, (SX + 0.2, 0.35, -0.95)); ov.ring(img, x, y, 110, 110, at(tv, t_f, t_f + 0.6), ov.YEL, 12)
        if tv >= K("général") - 0.3 and under: ov.paste(img, ov.pill("OU LE ROBINET GÉNÉRAL", 46, DARK), W / 2, 420, scale=ov.pop(tv - K("général") + 0.3))
        if not under and tv >= t_b - 0.1: ov.paste(img, ov.pill("POUR NE PAS PERDRE UNE VIS", 46, DARK), W / 2, 420, scale=ov.pop(tv - t_b + 0.1))
    return items, cam, env_kitchen(), post

def S5(tv):
    """Question à commenter : deux poignées ou mitigeur ?"""
    items = base(rag=True)
    items += rog(pos=ROG, yaw=face(ROG, CAMP, -0.2), armR=(0.3, 0.9), elbowR=1.5, armL=(0.2, 0.1), brow=0.3, mouth=talk(tv), t=tv)[0]
    cam = cam_lerp(((0.6, 1.6, 2.4), (0.72, 1.2, -0.5), 52), ((0.6, 1.6, 2.1), (0.72, 1.2, -0.5), 50), at(tv, T_Q, T_DEUX))
    def post(img, cam):
        ov.paste(img, ov.pill("ET TOI, CHEZ TOI ?", 60, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_Q))
        card(img, [("1 · DEUX POIGNÉES", "", BLUE), ("2 · UN MITIGEUR", "", GRN)], at(tv, T_Q + 0.6, T_Q + 1.6), 540, 1440, 800, None, fs=56)
        if tv >= K("Dis-le") - 0.2: ov.paste(img, ov.pill("ÉCRIS 1 OU 2 EN COMMENTAIRE", 46, DARK), W / 2, 1680, scale=ov.pop(tv - K("Dis-le") + 0.2))
    return items, cam, env_kitchen(), post

def S6(tv):
    """2 · Deux poignées : capuchon, poignée, tête à la clé, joint usé → neuf."""
    t_c = K("capuchon"); t_p = K("poignée"); t_h = K("tête"); t_j = K("joint"); t_ch = K("Change")
    t2 = dict(cap=at(tv, t_c, t_c + 0.6), hand=at(tv, t_p, t_p + 0.6), head=at(tv, t_h + 0.2, t_h + 0.9),
              joint_off=at(tv, t_ch, t_ch + 0.5) if tv < t_ch + 0.9 else 1 - at(tv, t_ch + 0.9, t_ch + 1.4), new_joint=tv >= t_ch + 0.9)
    items = base(t2=t2, rag=True)
    z = at(tv, t_j - 0.6, t_j)
    cam = cam_lerp(((0.2, 1.45, -0.05), (0.08, 1.08, -0.9), 42), ((0.3, 1.32, -0.3), (HX + 0.02, 1.13, -0.84), 36), ease(z))
    def post(img, cam):
        ov.paste(img, ov.pill("2 · DEUX POIGNÉES", 60, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_DEUX))
        steps = []
        if tv >= t_c - 0.1: steps.append(("CAPUCHON", "1", DARK))
        if tv >= t_p - 0.1: steps.append(("POIGNÉE", "2", DARK))
        if tv >= t_h - 0.1: steps.append(("TÊTE (À LA CLÉ)", "3", DARK))
        if tv < t_j - 0.3 and steps: card(img, steps, 1.0, 540, 1520, 780, None, hl=len(steps) - 1, fs=46)
        t_ph = K("photo")
        if t_ph - 0.2 <= tv < t_ph + 3.2: ov.paste(img, ov.pill("PHOTO À CHAQUE ÉTAPE", 50, BLUE), W / 2, 420, scale=ov.pop(tv - t_ph + 0.2))
        if tv >= t_j - 0.3:
            x, y = proj(cam, (SX + HX, TOP + 0.09 - 0.06 + 0.22 - 0.012, TZ + 0.12)); ov.ring(img, x, y, 130, 90, at(tv, t_j - 0.3, t_j + 0.3), HOT, 12)
            ov.paste(img, ov.pill("LE JOINT EST USÉ", 56, HOT), W / 2, 1480, scale=ov.pop(tv - t_j + 0.3))
        if tv >= t_ch - 0.1: ov.paste(img, ov.pill("JOINT NEUF : QUELQUES CENTIMES", 46, GRN), W / 2, 1600, scale=ov.pop(tv - t_ch + 0.1))
    return items, cam, env_kitchen(), post

def S7(tv):
    """Mitigeur : on remplace la cartouche."""
    t_ca = K("cartouche")
    items = base(t1=dict(lever=at(tv, T_MIX + 0.4, T_MIX + 1.0), cart=at(tv, t_ca - 0.2, t_ca + 0.6)), rag=True)
    cam = cam_lerp(((0.25, 1.42, -0.15), (0.03, 1.13, -0.92), 42), ((0.22, 1.4, -0.27), (0.04, 1.15, -0.92), 38), at(tv, T_MIX, T_TROIS))
    def post(img, cam):
        ov.paste(img, ov.pill("UN MITIGEUR ?", 60, BLUE), W / 2, 300, scale=ov.pop(tv - T_MIX))
        if tv >= t_ca - 0.2:
            ov.paste(img, ov.pill("ON CHANGE LA CARTOUCHE", 54, GRN), W / 2, 1480, scale=ov.pop(tv - t_ca + 0.2))
            x, y = proj(cam, (SX, TOP + 0.33, TZ + 0.08)); ov.ring(img, x, y, 110, 110, at(tv, t_ca, t_ca + 0.6), ov.YEL, 12)
    return items, cam, env_kitchen(), post

def S8(tv):
    """3 · Emporte l'ancienne pièce au magasin (même taille) ; remonte, rouvre doucement."""
    t_r = K("Remonte"); t_d = K("doucement")
    items = base(t2=dict(cap=1 - at(tv, t_r, t_r + 0.8), hand=1 - at(tv, t_r, t_r + 0.6), head=1 - at(tv, t_r, t_r + 0.5), new_joint=True),
                 rag=tv < t_r, turn=1 - at(tv, t_d - 0.6, t_d))
    items += rog(pos=ROG, yaw=face(ROG, CAMP, -0.2), armR=(1.4, 0.4), elbowR=0.6, armL=(0.2, 0.1), brow=0.3, mouth=talk(tv), t=tv)[0]
    cam = cam_lerp(((0.6, 1.6, 2.5), (0.72, 1.15, -0.5), 52), ((0.6, 1.55, 2.2), (0.72, 1.15, -0.5), 50), at(tv, T_TROIS, T_PLUS))
    def post(img, cam):
        ov.paste(img, ov.pill("3 · EMPORTE L'ANCIENNE PIÈCE", 52, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_TROIS))
        if tv < t_r - 0.1:
            if tv >= K("magasin") - 0.2: ov.paste(img, ov.pill("AU MAGASIN", 56, DARK), W / 2, 1480, scale=ov.pop(tv - K("magasin") + 0.2))
            if tv >= K("taille") - 0.3: ov.paste(img, ov.pill("= EXACTEMENT LA MÊME TAILLE", 48, GRN), W / 2, 1600, scale=ov.pop(tv - K("taille") + 0.3))
        else:
            ov.paste(img, ov.pill("REMONTE TOUT", 56, DARK), W / 2, 1480, scale=ov.pop(tv - t_r + 0.1))
            if tv >= t_d - 0.6: ov.paste(img, ov.pill("ROUVRE L'EAU DOUCEMENT", 52, BLUE), W / 2, 1600, scale=ov.pop(tv - t_d + 0.6))
    return items, cam, env_kitchen(), post

def S9(tv):
    """Plus une goutte."""
    items = base()
    cam = cam_lerp(((0.05, 1.42, -0.05), (0.0, 1.0, -0.85), 44), ((0.04, 1.38, -0.15), (0.0, 1.0, -0.85), 41), at(tv, T_PLUS, T_CTA))
    def post(img, cam):
        ov.paste(img, ov.pill("PLUS UNE GOUTTE", 62, GRN), W / 2, 1480, scale=ov.pop(tv - T_PLUS))
        ov.paste(img, ov.check_icon(70), W / 2, 1620, scale=ov.pop(tv - T_PLUS - 0.2))
    return items, cam, env_kitchen(), post

def S10(tv):
    up = 0.3 + 2.1 * at(tv, T_CTA - 0.4, T_CTA)
    items = base()
    items += rog(pos=ROG, yaw=face(ROG, CAMP, -0.2), armR=(up, 0.1), armL=(up, 0.1), brow=0.2, mouth=max(talk(tv), 0.3) if tv < VEND else 0.5, blush=1.0, t=tv)[0]
    cam = cam_lerp((CAMP, (0.4, 1.15, -0.5), 56), ((0.4, 1.6, 2.6), (0.45, 1.15, -0.5), 54), at(tv, T_CTA, VEND + TAIL))
    def post(img, cam):
        ov.tint(img, (255, 160, 70), 0.04)
    return items, cam, env_kitchen(), post

SHOTS = [(T_SALUT, S1), (T_JE, S2), (T_UN, S3), (T_Q, S4), (T_DEUX, S5), (T_MIX, S6), (T_TROIS, S7), (T_PLUS, S8), (T_CTA, S9), (99, S10)]

def sfx(P):
    for k in range(int(T_JE / 0.45) + 1): P(aud.plink(), 0.05 + 0.45 * k + 0.2, 0.5)
    P(aud.beep(0.12, 600), K("coûte"), 0.4); P(aud.ding(), K("quatre"), 0.4); P(aud.ding(), K("trente-cinq"), 0.5); P(aud.thud(0.3, 110), K("cent"), 0.5)
    P(aud.riser(1.0), T_JE - 0.8, 0.3); P(aud.ding(), K("étapes"), 0.6); P(aud.pop(), K("dernière"), 0.4); P(aud.pop(), K("pense"), 0.4)
    P(aud.pop(), T_UN, 0.5); P(aud.creak(0.5), T_UN + 0.1, 0.3); P(aud.creak(0.6), K("Ferme") + 0.4, 0.4); P(aud.rainnoise(1.0), K("Ouvre") + 0.2, 0.3); P(aud.pop(), K("bouche") + 0.3, 0.4)
    P(aud.pop(), T_Q, 0.5); P(aud.pop(), T_Q + 0.6, 0.4); P(aud.pop(), T_Q + 0.75, 0.4); P(aud.pop(), K("Dis-le"), 0.4)
    P(aud.pop(), T_DEUX, 0.5); P(aud.tick(), K("capuchon"), 0.6); P(aud.creak(0.5), K("poignée"), 0.3); P(aud.clunk(0.3, 200), K("tête") + 0.2, 0.4)
    P(aud.beep(0.12, 600), K("joint"), 0.4); P(aud.ding(), K("Change") + 0.9, 0.5)
    P(aud.pop(), T_MIX, 0.5); P(aud.clunk(0.3, 200), T_MIX + 0.5, 0.3); P(aud.ding(), K("cartouche"), 0.5)
    P(aud.pop(), T_TROIS, 0.5); P(aud.pop(), K("magasin"), 0.4); P(aud.ding(), K("taille"), 0.4); P(aud.clunk(0.3, 200), K("Remonte") + 0.3, 0.4)
    P(aud.rainnoise(1.2), K("doucement"), 0.25)
    P(aud.ding(), T_PLUS, 0.6)
    P(aud.pop(), T_CTA, 0.5); P(aud.pop(), T_CTA + 0.3, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_goutte')
