"""Épisode : « Tu lances le four, et paf, tout s'éteint ? » — disjoncteur qui saute : regarder ce qui a sauté (petite manette = surcharge
ou court-circuit sur un circuit ; interrupteur différentiel 30 mA = fuite de courant, appareil abîmé, humidité) ; débrancher avant de réarmer,
rebrancher un par un pour trouver le coupable ; pour le différentiel, baisser les disjoncteurs dessous, le relever, puis réarmer un par un ;
étaler les consommations ; ça ressaute à vide ou plusieurs fois par jour → électricien, ne pas ouvrir le tableau ; jamais les mains mouillées.
Sources : Legrand (FAQ différentiel qui saute, disjoncteur qui saute souvent), Engie, TotalEnergies, Selectra (NF C 15-100)."""
from epcore import *
from set_cuisine import kitchen, sink_doors, siphon, panel, breaker_pos, env_kitchen, oven_glow, kettle, OVEN_X, TOP, PX, PY, PZ, WM_X
from w_disj import WORDS, VEND, M
from kit import make_K, make_talk, face, card

OFF, TAIL = 0.3, 3.0
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("trois", "étapes."), "3 ÉTAPES"), (("dix", "fois,"), "10 FOIS"), (("trente", "milliampères,"), "30 mA"),
         (("un", "par", "un."), "UN PAR UN"), (("une", "par", "une."), "UNE PAR UNE")]
HL = {"FOUR", "PAF", "S'ÉTEINT ?", "10 FOIS", "ROGER !", "ROGER", "COUPABLE", "3 ÉTAPES", "UN", "SAUTÉ", "MANETTE", "SURCHARGE", "COURT-CIRCUIT",
      "DIFFÉRENTIEL", "30 mA", "FUITE", "HUMIDITÉ", "DEUX", "DÉBRANCHE", "RÉARMER", "UN PAR UN", "UNE PAR UNE", "TROIS", "ÉTALE", "TROP",
      "ÉLECTRICIEN", "JAMAIS", "MOUILLÉES", "SAUTER ?"}
SUBS = build_subs(WORDS, MERGE)

ETS = [w[1] for w in WORDS if w[0] == 'Et']; SIS = [w[1] for w in WORDS if w[0] == 'Si']
T_SALUT = K("Salut"); T_UN = K("Un"); T_DEUX = K("Deux"); T_POUR = K("Pour"); T_TROIS = K("Trois")
T_PRO = SIS[2]; T_EAU = ETS[0]; T_CTA = ETS[-1]
HOOK = ("TU LANCES LE FOUR", "ET TOUT S'ÉTEINT ?", T_SALUT)
CTA = ("ET TOI, QUEL APPAREIL", "FAIT TOUT SAUTER ?", T_CTA)

BLUE = (40, 120, 230); HOT = (232, 64, 52); DARK = (30, 30, 40); GRN = (40, 160, 80)
ROG = (0.75, 0, 0.05); CAMP = (0.35, 1.6, 2.9)
ROGP = (-1.55, 0, -0.35)                                   # Roger devant le tableau
CAM_PANEL = ((PX, PY - 0.145, PZ + 1.7), (PX, PY - 0.145, PZ), 40)
CAM_PANEL2 = ((PX + 0.05, PY - 0.145, PZ + 1.55), (PX, PY - 0.145, PZ), 40)

def sub_y(tv):
    return 1330 if (T_UN <= tv < T_DEUX or T_POUR <= tv < T_TROIS or T_PRO <= tv < T_EAU) else 1080

def base(extra=()):
    return list(kitchen()) + sink_doors(0.0) + siphon(0.0, 0.0) + list(extra)

def lev_ring(img, cam, row, k, u, col=HOT, r=48):
    x, y = proj(cam, breaker_pos(row, k)); ov.ring(img, x, y, r if k else r + 20, r + 30, u, col, 10)

# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : four allumé, paf, tout s'éteint."""
    t_p = K("paf"); dark = at(tv, t_p, t_p + 0.08)
    items = base(oven_glow(1 - dark)) + [(kettle(), T(-0.8, TOP, -0.75))]
    cam = cam_lerp(((-0.3, 1.5, 2.3), (0.6, 0.8, -0.7), 56), ((0.0, 1.4, 1.7), (0.8, 0.7, -0.7), 50), at(tv, 0, T_SALUT))
    def post(img, cam):
        if tv >= t_p - 0.05:
            ov.paste(img, ov.text_img("PAF !", 150, ov.YEL), W / 2, 760, scale=ov.pop(tv - t_p + 0.05, 0.2) * (1 - at(tv, t_p + 1.0, t_p + 1.3)))
        if tv >= K("remonter") - 0.1:
            ov.paste(img, ov.pill("NE REMONTE PAS 10 FOIS LA MANETTE", 44, HOT), W / 2, 1480, scale=ov.pop(tv - K("remonter") + 0.1))
    return items, cam, env_kitchen(dark=dark, oven=1 - dark), post

def S2(tv):
    items = base()
    point = tv >= T_SALUT + 0.9
    items += rog(pos=ROG, yaw=face(ROG, CAMP, -0.2), armR=(0.3, 0.9) if point else (2.6, 0.2), elbowR=1.5 if point else 0.0, armL=(0.2, 0.1),
                 brow=0.2, mouth=talk(tv), t=tv)[0]
    cam = cam_lerp((CAMP, (0.4, 1.15, -0.5), 56), ((0.4, 1.6, 2.6), (0.45, 1.15, -0.5), 54), at(tv, T_SALUT, T_UN))
    def post(img, cam):
        if tv >= K("coupable") - 0.2: ov.paste(img, ov.pill("ON TROUVE LE COUPABLE", 56, DARK), W / 2, 1480, scale=ov.pop(tv - K("coupable") + 0.2))
        if tv >= K("étapes") - 0.3: ov.paste(img, ov.text_img("3 ÉTAPES", 130, ov.YEL), W / 2, 330, scale=ov.pop(tv - K("étapes") + 0.3, 0.2))
    return items, cam, env_kitchen(), post

def S3(tv):
    """1 · regarde ce qui a sauté."""
    t_s1, t_s2 = SIS[0], SIS[1]
    lv = {}
    if t_s1 - 0.2 <= tv < t_s2 - 0.1: lv[(0, 3)] = 0.0
    if tv >= t_s2 - 0.1: lv[(1, 0)] = 0.0
    items = base(panel(lv))
    cam = cam_lerp(CAM_PANEL, CAM_PANEL2, at(tv, T_UN, T_DEUX))
    def post(img, cam):
        ov.paste(img, ov.pill("1 · REGARDE CE QUI A SAUTÉ", 52, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_UN))
        if t_s1 - 0.2 <= tv < t_s2 - 0.1:
            lev_ring(img, cam, 0, 3, at(tv, t_s1, t_s1 + 0.6))
            ov.paste(img, ov.pill("UNE PETITE MANETTE EN BAS", 50, DARK), W / 2, 1480, scale=ov.pop(tv - t_s1 + 0.2))
            if tv >= K("surcharge") - 0.2:
                ov.paste(img, ov.pill("SURCHARGE OU COURT-CIRCUIT", 50, HOT), W / 2, 1600, scale=ov.pop(tv - K("surcharge") + 0.2))
        elif tv >= t_s2 - 0.1:
            lev_ring(img, cam, 1, 0, at(tv, t_s2, t_s2 + 0.6), BLUE)
            ov.paste(img, ov.pill("INTERRUPTEUR DIFFÉRENTIEL 30 mA", 46, BLUE), W / 2, 1460, scale=ov.pop(tv - t_s2 + 0.1))
            if tv >= K("fuite") - 0.2:
                rows = [("FUITE DE COURANT", "?", HOT)]
                if tv >= K("abîmé") - 0.2: rows.append(("APPAREIL ABÎMÉ", "?", HOT))
                if tv >= K("l'humidité") - 0.2: rows.append(("HUMIDITÉ", "?", HOT))
                card(img, rows, at(tv, K("fuite") - 0.2, K("fuite") + 0.8), 540, 1660, 800, None, hl=len(rows) - 1, fs=44)
    return items, cam, env_kitchen(), post

def S4(tv):
    """2 · débranche, remonte, rebranche un par un : le coupable fait tout sauter."""
    t_r = K("remonte"); t_rb = K("rebranche-les"); t_c = K("Celui")
    up = at(tv, t_r, t_r + 0.3) * (1 - at(tv, t_c, t_c + 0.1))
    items = base(panel({(0, 3): up}) + oven_glow(at(tv, t_c - 0.5, t_c - 0.3) * (1 - at(tv, t_c, t_c + 0.1))))
    items += [(kettle(), T(-0.8, TOP, -0.75))]
    reach = t_r - 0.4 <= tv < t_r + 0.8
    items += rog(pos=ROGP, yaw=face(ROGP, (PX, 0, PZ), 0.0) if reach else face(ROGP, (-0.7, 0, 2.9), 0.0),
                 armR=(0.35, 1.9) if reach else (0.2, 0.1), elbowR=0.3 if reach else 0.0, armL=(0.2, 0.1), brow=0.2, mouth=talk(tv), t=tv)[0]
    dark = 1 - up if tv < t_r + 0.3 else (at(tv, t_c, t_c + 0.08))
    cam = cam_lerp(((-0.7, 1.6, 2.9), (-1.75, 1.05, -0.7), 52), ((-0.75, 1.6, 2.6), (-1.75, 1.05, -0.7), 50), at(tv, T_DEUX, T_POUR))
    def post(img, cam):
        ov.paste(img, ov.pill("2 · DÉBRANCHE AVANT DE RÉARMER", 50, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_DEUX))
        if tv >= t_rb - 0.2:
            rows = [("BOUILLOIRE", "OK", GRN)]
            if tv >= t_rb + 0.6: rows.append(("GRILLE-PAIN", "OK", GRN))
            if tv >= t_c - 0.4: rows.append(("FOUR", "PAF !", HOT))
            card(img, rows, at(tv, t_rb - 0.2, t_rb + 0.6), 540, 1450, 760, "UN PAR UN", hl=len(rows) - 1)
        elif tv >= K("Débranche") - 0.2:
            ov.paste(img, ov.pill("DÉBRANCHE TOUT LE CIRCUIT", 52, DARK), W / 2, 1480, scale=ov.pop(tv - K("Débranche") + 0.2))
        if tv >= t_c:
            ov.paste(img, ov.pill("LE COUPABLE !", 60, HOT), W / 2, 760, scale=ov.pop(tv - t_c))
    return items, cam, env_kitchen(dark=dark * 0.6), post

def S5(tv):
    """Différentiel : baisser les disjoncteurs, remonter le différentiel, réarmer un par un."""
    t_b = K("baisse"); t_r = K("remonte-le"); t_a = K("réarme-les")
    lv = {(1, 0): at(tv, t_r, t_r + 0.25)}
    for k in range(1, 5):
        lv[(1, k)] = 1.0 - at(tv, t_b + 0.12 * k, t_b + 0.12 * k + 0.2) + at(tv, t_a + 0.35 * k, t_a + 0.35 * k + 0.2)
    if tv < t_b: lv[(1, 0)] = 0.0
    items = base(panel(lv))
    cam = cam_lerp(((PX - 0.035, PY - 0.2, PZ + 1.0), (PX - 0.035, PY - 0.2, PZ), 38), ((PX - 0.035, PY - 0.2, PZ + 0.85), (PX - 0.035, PY - 0.2, PZ), 38), at(tv, T_POUR, T_TROIS))
    def post(img, cam):
        ov.paste(img, ov.pill("SI C'EST LE DIFFÉRENTIEL", 54, BLUE), W / 2, 300, scale=ov.pop(tv - T_POUR))
        steps = [("BAISSE LES PETITES MANETTES", "1", DARK)]
        if tv >= t_r - 0.2: steps.append(("REMONTE LE DIFFÉRENTIEL", "2", BLUE))
        if tv >= t_a - 0.2: steps.append(("RÉARME UNE PAR UNE", "3", GRN))
        if tv >= t_b - 0.2: card(img, steps, at(tv, t_b - 0.2, t_b + 0.6), 540, 1590, 940, None, hl=len(steps) - 1, fs=42)
        if t_r - 0.1 <= tv < t_a: lev_ring(img, cam, 1, 0, at(tv, t_r - 0.1, t_r + 0.4), BLUE)
    return items, cam, env_kitchen(), post

def S6(tv):
    """3 · étale tes consommations."""
    t_f = K("four", 2); t_l = K("lave-linge"); t_rd = K("radiateurs"); t_t = K("trop")
    items = base(oven_glow(at(tv, t_f - 0.2, t_f + 0.2)))
    cam = cam_lerp(((1.3, 1.7, 2.9), (1.75, 0.7, -0.7), 58), ((1.4, 1.65, 2.6), (1.75, 0.7, -0.7), 56), at(tv, T_TROIS, T_PRO))
    def post(img, cam):
        ov.paste(img, ov.pill("3 · ÉTALE TES CONSOMMATIONS", 50, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_TROIS))
        for t0, p3, lab in ((t_f, (OVEN_X, 0.45, -0.38), "FOUR"), (t_l, (WM_X, 0.45, -0.38), "LAVE-LINGE")):
            if tv >= t0 - 0.2:
                x, y = proj(cam, p3); ov.paste(img, ov.pill(lab, 40, DARK), x, y - 90, scale=ov.pop(tv - t0 + 0.2))
        if tv >= t_rd - 0.2: ov.paste(img, ov.pill("+ LES RADIATEURS", 50, DARK), W / 2, 760, scale=ov.pop(tv - t_rd + 0.2))
        if tv >= t_t - 0.2:
            ov.paste(img, ov.pill("EN MÊME TEMPS = TROP POUR 1 CIRCUIT", 42, HOT), W / 2, 1480, scale=ov.pop(tv - t_t + 0.2))
            ov.paste(img, ov.pill("DÉCALE LE LAVE-LINGE", 50, GRN), W / 2, 1600, scale=ov.pop(tv - t_t - 0.6))
    return items, cam, env_kitchen(oven=at(tv, t_f - 0.2, t_f + 0.2)), post

def S7(tv):
    """Ça ressaute à vide ou plusieurs fois par jour : on n'ouvre pas le tableau, électricien."""
    t_o = K("n'ouvres"); t_e = K("électricien")
    blink = 1.0 if (tv * 2.5) % 1.0 < 0.5 else 0.0
    items = base(panel({(0, 2): blink if tv < t_o else 0.0}))
    cam = cam_lerp(((PX + 0.5, PY - 0.1, PZ + 1.4), (PX, PY - 0.05, PZ), 44), ((PX + 0.35, PY - 0.08, PZ + 1.2), (PX, PY - 0.05, PZ), 44), at(tv, T_PRO, T_EAU))
    def post(img, cam):
        ov.paste(img, ov.pill("ÇA RESAUTE À VIDE ?", 54, DARK), W / 2, 300, scale=ov.pop(tv - T_PRO))
        if tv >= K("plusieurs") - 0.2 and tv < t_o - 0.2:
            ov.paste(img, ov.pill("PLUSIEURS FOIS PAR JOUR ?", 50, DARK), W / 2, 1480, scale=ov.pop(tv - K("plusieurs") + 0.2))
        if tv >= t_o - 0.2:
            ov.paste(img, ov.pill("TU N'OUVRES PAS LE TABLEAU", 52, HOT), W / 2, 1480, scale=ov.pop(tv - t_o + 0.2))
            x, y = proj(cam, (PX, PY, PZ + 0.05)); ov.paste(img, ov.cross_icon(80), x + 150, y - 200, scale=ov.pop(tv - t_o))
        if tv >= t_e - 0.4: ov.paste(img, ov.pill("→ UN ÉLECTRICIEN", 60, GRN), W / 2, 1600, scale=ov.pop(tv - t_e + 0.4))
    return items, cam, env_kitchen(), post

def S8(tv):
    """Jamais les mains mouillées."""
    items = base()
    R, anc = rog(pos=ROG, yaw=face(ROG, CAMP, -0.2), armR=(0.4, 1.2), elbowR=1.2, armL=(0.4, 1.2), elbowL=1.2, brow=-0.4, mouth=talk(tv), t=tv)
    items += R
    for hk in ('handL', 'handR'):
        p = anc[hk][:3, 3]
        items += drops(tv, T_EAU, T_CTA, [p - np.array((0, 0.05, 0))], 0.12, 3 if hk == 'handL' else 4, g=6.0)
    cam = cam_lerp(((0.6, 1.55, 2.7), (0.7, 1.05, -0.3), 52), ((0.65, 1.55, 2.4), (0.7, 1.05, -0.3), 50), at(tv, T_EAU, T_CTA))
    def post(img, cam):
        ov.paste(img, ov.pill("JAMAIS LES MAINS MOUILLÉES", 52, HOT), W / 2, 300, scale=ov.pop(tv - T_EAU))
        ov.paste(img, ov.cross_icon(80), W / 2, 1520, scale=ov.pop(tv - T_EAU - 0.3))
    return items, cam, env_kitchen(), post

def S9(tv):
    up = 0.3 + 2.1 * at(tv, T_CTA - 0.4, T_CTA)
    items = base(oven_glow(0.6))
    items += rog(pos=ROG, yaw=face(ROG, CAMP, -0.2), armR=(up, 0.1), armL=(up, 0.1), brow=0.2, mouth=max(talk(tv), 0.3) if tv < VEND else 0.5, blush=1.0, t=tv)[0]
    cam = cam_lerp((CAMP, (0.45, 1.15, -0.5), 56), ((0.4, 1.6, 2.6), (0.5, 1.15, -0.5), 54), at(tv, T_CTA, VEND + TAIL))
    def post(img, cam):
        ov.tint(img, (255, 160, 70), 0.04)
    return items, cam, env_kitchen(oven=0.6), post

SHOTS = [(T_SALUT, S1), (T_UN, S2), (T_DEUX, S3), (T_POUR, S4), (T_TROIS, S5), (T_PRO, S6), (T_EAU, S7), (T_CTA, S8), (99, S9)]

def sfx(P):
    P(aud.tick(), 0.2, 0.5); P(aud.hiss(1.2), 0.3, 0.15)
    P(aud.clunk(0.35, 70), K("paf"), 0.9); P(aud.thud(0.6, 50), K("paf"), 0.6); P(aud.beep(0.12, 600), K("remonter"), 0.4)
    P(aud.riser(1.0), T_SALUT + 0.2, 0.3); P(aud.pop(), K("coupable"), 0.4); P(aud.ding(), K("étapes"), 0.6)
    P(aud.pop(), T_UN, 0.5); P(aud.clunk(0.25, 120), SIS[0] - 0.2, 0.5); P(aud.pop(), K("surcharge"), 0.4)
    P(aud.clunk(0.25, 120), SIS[1] - 0.1, 0.5); P(aud.pop(), K("fuite"), 0.4); P(aud.pop(), K("abîmé"), 0.4); P(aud.pop(), K("l'humidité"), 0.4)
    P(aud.pop(), T_DEUX, 0.5); P(aud.pop(), K("Débranche"), 0.4); P(aud.clunk(0.25, 140), K("remonte"), 0.6); P(aud.ding(), K("rebranche-les"), 0.4)
    P(aud.ding(), K("rebranche-les") + 0.6, 0.4); P(aud.clunk(0.35, 70), K("Celui"), 0.8)
    P(aud.pop(), T_POUR, 0.5)
    for k in range(1, 5): P(aud.tick(), K("baisse") + 0.12 * k, 0.6); P(aud.tick(), K("réarme-les") + 0.35 * k, 0.6)
    P(aud.clunk(0.25, 140), K("remonte-le"), 0.6)
    P(aud.pop(), T_TROIS, 0.5); P(aud.pop(), K("four", 2), 0.4); P(aud.pop(), K("lave-linge"), 0.4); P(aud.pop(), K("radiateurs"), 0.4); P(aud.thud(0.3, 110), K("trop"), 0.5)
    P(aud.pop(), T_PRO, 0.5); P(aud.beep(0.12, 600), K("n'ouvres"), 0.4); P(aud.ding(), K("électricien"), 0.6)
    P(aud.pop(), T_EAU, 0.5); P(aud.beep(0.12, 600), K("mouillées"), 0.4)
    P(aud.pop(), T_CTA, 0.5); P(aud.pop(), T_CTA + 0.3, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_disj')
