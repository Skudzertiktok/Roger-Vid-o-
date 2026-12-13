"""Épisode : « Ta chasse d'eau coule en douce toute la nuit ? » — test du colorant (quelques gouttes dans le réservoir, ne pas tirer pendant
30 min, couleur dans la cuvette = fuite ; fuite en filet ≈ 25 L/h, jusqu'à 600 L/jour selon le C.I.EAU) ; couper l'eau au robinet d'arrêt,
vider, ouvrir ; eau dans le trop-plein = flotteur trop haut, à descendre avec sa vis ; joint du clapet entartré → vinaigre blanc, fendu ou mou →
remplacé (quelques euros, emporter l'ancien) ; rouvrir, laisser remplir, refaire le test.
Sources : Centre d'information sur l'eau (cité par JeChange, Travaux.com), Que Choisir (fuites d'eau), Selectra (mécanisme de chasse)."""
from epcore import *
from set_wc import wc_room, abattant, tank_water, bowl_water, lid, flotteur, clapet, valve, dropper, ENV_WC, TX, TY0, TH, TZ, OVF_X, VALVE, CLAPET, BOWL
from set_bed import bottle
from w_chasse import WORDS, VEND, M
from kit import make_K, make_talk, face, card

OFF, TAIL = 0.3, 3.0
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("trois", "étapes."), "3 ÉTAPES"), (("une", "demi-heure."), "30 MINUTES"), (("six", "cents", "litres"), "600 LITRES"),
         (("vinaigre", "blanc."), "VINAIGRE BLANC"), (("quelques", "euros,"), "QUELQUES EUROS"), (("deux", "centimètres"), "2 CM")]
HL = {"CHASSE", "D'EAU", "NUIT ?", "CENTAINES", "D'EUROS", "ROGER !", "ROGER", "3 ÉTAPES", "UN", "COLORANT", "GOUTTES", "30 MINUTES", "COULEUR",
      "CUVETTE", "FUITE", "600 LITRES", "DEUX", "COUPE", "ROBINET", "COUVERCLE", "TROP-PLEIN", "FLOTTEUR", "HAUT", "VIS", "TROIS", "JOINT",
      "CLAPET", "ENTARTRÉ", "VINAIGRE BLANC", "FENDU", "MOU", "QUELQUES EUROS", "MAGASIN", "TEST", "2 CM", "SOIR ?", "COULEUR"}
SUBS = build_subs(WORDS, MERGE)

ETS = [w[1] for w in WORDS if w[0] == 'Et']; SIS = [w[1] for w in WORDS if w[0] == 'Si']; SILS = [w[1] for w in WORDS if w[0] == "S'il"]
T_SALUT = K("Salut"); T_UN = K("Un"); T_CUV = SIS[0]; T_DEUX = K("Deux"); T_OVF = SIS[1]; T_TROIS = K("Trois"); T_RE = K("Rouvre"); T_CTA = ETS[-1]
HOOK = ("TA CHASSE D'EAU COULE", "TOUTE LA NUIT ?", T_SALUT)
CTA = ("ET TOI, TU FAIS", "LE TEST CE SOIR ?", T_CTA)

def sub_y(tv):
    return 1270 if (T_DEUX <= tv < K("tire", 2) - 0.1) or (T_TROIS <= tv < T_RE) else 1080

BLUE = (40, 120, 230); HOT = (232, 64, 52); DARK = (30, 30, 40); GRN = (40, 160, 80)
ROG = (0.65, 0, -0.1); CAMP = (0.3, 1.5, 3.0)
CAM_TANK = ((0.05, 0.88, 0.2), (0.0, 0.62, -0.9), 44)
CAM_BOWL = ((0.0, 1.25, 0.25), (0.0, 0.4, -0.5), 46)

def env(night=0.0):
    e = dict(ENV_WC); k = 1 - 0.55 * night
    e['sun_col'] = tuple(np.array(ENV_WC['sun_col']) * k); e['sky_amb'] = tuple(np.array(ENV_WC['sky_amb']) * (1 - 0.45 * night))
    e['points'] = [((0.0, 2.3, 0.8), (1.0, 0.85 - 0.15 * night, 0.7 - 0.25 * night), 1.0 - 0.4 * night, 2.4)]
    return e

def base(level=0.9, dye=0.0, bdye=0.0, lid_off=0.0, fl_drop=0.0, joint='ok', lift=0.0, turn=0.0, ab=False, extra=()):
    it = list(wc_room()) + tank_water(level, dye) + bowl_water(bdye) + lid(lid_off) + flotteur(level - 0.25 * fl_drop) + clapet(lift, joint) + valve(turn)
    if ab: it += abattant()
    return it + list(extra)

SD = sphere(0.011, 6, 4, hexc('8FC4EE'), emit=0.35, cast=False)
SDB = sphere(0.013, 6, 4, hexc('2F6FE0'), emit=0.35, cast=False)

def trickle(tv, t0, t1, seed=5):
    """Filet d'eau qui coule le long de la cuvette (petites gouttes)."""
    return drops(tv, t0, t1, [(0.0, 0.47, BOWL[2] - 0.2), (0.03, 0.47, BOWL[2] - 0.2)], 0.09, seed, g=3.0, floor=0.418, vel=(0, 0, 0.35), mesh=SD)

# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : la nuit, la chasse coule en douce dans la cuvette."""
    items = base(ab=False) + trickle(tv, 0, T_SALUT)
    cam = cam_lerp(((0.25, 1.35, 0.6), (0.0, 0.45, -0.55), 48), ((0.15, 1.2, 0.35), (0.0, 0.45, -0.55), 44), at(tv, 0, T_SALUT))
    def post(img, cam):
        x, y = proj(cam, (0, 0.42, BOWL[2] - 0.1)); ov.ring(img, x, y, 240, 150, at(tv, 0.2, 0.9), ov.YEL, 12)
        if tv >= K("douce") - 0.2: ov.paste(img, ov.pill("ÇA COULE EN DOUCE", 56, DARK), W / 2, 1480, scale=ov.pop(tv - K("douce") + 0.2))
        if tv >= K("centaines") - 0.3:
            ov.paste(img, ov.pill("DES CENTAINES D'€ PAR AN", 54, HOT), W / 2, 1600, scale=ov.pop(tv - K("centaines") + 0.3))
    return items, cam, env(night=1.0), post

def S2(tv):
    items = base(ab=True) + trickle(tv, T_SALUT, T_UN)
    point = tv >= T_SALUT + 0.9
    items += rog(pos=ROG, yaw=face(ROG, CAMP, -0.2), armR=(0.3, 0.9) if point else (2.6, 0.2), elbowR=1.5 if point else 0.0, armL=(0.2, 0.1),
                 brow=0.2, mouth=talk(tv), t=tv)[0]
    cam = cam_lerp((CAMP, (0.35, 0.95, -0.6), 56), ((0.3, 1.5, 2.7), (0.4, 0.95, -0.6), 54), at(tv, T_SALUT, T_UN))
    def post(img, cam):
        if tv >= K("répare") - 0.2: ov.paste(img, ov.pill("ON LA RÉPARE", 58, GRN), W / 2, 1480, scale=ov.pop(tv - K("répare") + 0.2))
        if tv >= K("étapes") - 0.3: ov.paste(img, ov.text_img("3 ÉTAPES", 130, ov.YEL), W / 2, 330, scale=ov.pop(tv - K("étapes") + 0.3, 0.2))
    return items, cam, env(), post

def S3(tv):
    """1 · test du colorant : quelques gouttes, couvercle, on attend 30 min sans tirer."""
    t_v = K("Verse"); t_r = K("réservoir"); t_t = K("tire")
    off = at(tv, t_v - 0.6, t_v - 0.1) * (1 - at(tv, t_r + 0.9, t_r + 1.5))
    dye = 0.85 * at(tv, t_v + 0.3, t_r + 0.8)
    dp = np.array((TX + 0.05, TY0 + TH + 0.22, TZ + 0.02))
    ex = []
    if t_v - 0.2 <= tv < t_r + 0.9:
        ex.append((dropper(), ch(T(*dp), Rz(PI))))
        ex += drops(tv, t_v + 0.1, t_r + 0.5, [dp - np.array((0, 0.08, 0))], 0.22, 6, g=5.0, floor=TY0 + 0.25, mesh=SDB)
    items = base(dye=dye, lid_off=off, extra=ex)
    cam = cam_lerp(((0.25, 1.15, 0.45), (0.0, 0.75, -0.9), 46), ((0.2, 1.05, 0.25), (0.0, 0.72, -0.9), 44), at(tv, T_UN, T_CUV))
    def post(img, cam):
        ov.paste(img, ov.pill("1 · LE TEST DU COLORANT", 56, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_UN))
        if t_v - 0.2 <= tv < t_t - 0.2:
            ov.paste(img, ov.pill("QUELQUES GOUTTES", 56, BLUE), W / 2, 1480, scale=ov.pop(tv - t_v + 0.2))
            ov.paste(img, ov.pill("COLORANT ALIMENTAIRE", 48, DARK), W / 2, 1600, scale=ov.pop(tv - t_v - 0.3))
        if tv >= t_t - 0.2:
            ov.paste(img, ov.pill("NE TIRE PAS LA CHASSE", 54, HOT), W / 2, 1480, scale=ov.pop(tv - t_t + 0.2))
            if tv >= K("demi-heure") - 0.6: ov.paste(img, ov.pill("ATTENDS 30 MINUTES", 54, DARK), W / 2, 1600, scale=ov.pop(tv - K("demi-heure") + 0.6))
    return items, cam, env(), post

def S4(tv):
    """La couleur arrive dans la cuvette : fuite ; en filet, jusqu'à 600 L par jour."""
    t_f = K("filet")
    bdye = 0.9 * at(tv, T_CUV + 0.3, T_CUV + 2.0)
    items = base(dye=0.85, bdye=bdye) + trickle(tv, T_CUV, T_DEUX, 8)
    cam = cam_lerp(CAM_BOWL, ((0.0, 1.15, 0.1), (0.0, 0.4, -0.5), 44), at(tv, T_CUV, T_DEUX))
    def post(img, cam):
        if tv < t_f - 0.3:
            ov.paste(img, ov.pill("COULEUR DANS LA CUVETTE ?", 52, BLUE), W / 2, 300, scale=ov.pop(tv - T_CUV))
            if tv >= K("fuite") - 0.2: ov.paste(img, ov.pill("= UNE FUITE", 62, HOT), W / 2, 1480, scale=ov.pop(tv - K("fuite") + 0.2))
        else:
            ov.paste(img, ov.pill("FUITE EN FILET", 56, DARK), W / 2, 300, scale=ov.pop(tv - t_f + 0.3))
            ov.paste(img, ov.text_img("600 L / JOUR", 120, ov.YEL), W / 2, 1480, scale=ov.pop(tv - K("six") + 0.2, 0.2) if tv >= K("six") - 0.2 else 0)
    return items, cam, env(), post

def S5(tv):
    """2 · coupe l'eau (robinet d'arrêt), tire la chasse pour vider, soulève le couvercle."""
    t_f = K("Ferme"); t_t = K("tire"  , 2); t_c = K("couvercle")
    turn = at(tv, t_f + 0.3, t_f + 0.9)
    level = 0.9 * (1 - at(tv, t_t + 0.2, t_t + 1.4))
    lift = at(tv, t_t, t_t + 0.2) * (1 - at(tv, t_t + 1.4, t_t + 1.7))
    off = at(tv, t_c - 0.2, t_c + 0.6)
    items = base(level=max(level, 0.03), dye=0.85, bdye=0.9 * (1 - at(tv, t_t + 0.2, t_t + 1.2)), lid_off=off, lift=lift, turn=turn)
    if tv < t_t - 0.1:
        cam = cam_lerp(((-0.85, 0.8, 0.0), (-0.38, 0.3, -0.95), 46), ((-0.8, 0.75, -0.15), (-0.38, 0.28, -0.95), 44), at(tv, T_DEUX, t_t))
    else:
        cam = cam_lerp(((0.3, 1.3, 0.6), (0.0, 0.62, -0.85), 50), ((0.25, 1.2, 0.4), (0.0, 0.62, -0.85), 48), at(tv, t_t, T_OVF))
    def post(img, cam):
        ov.paste(img, ov.pill("2 · COUPE L'EAU, OUVRE", 56, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_DEUX))
        rows = []
        if tv >= t_f - 0.1: rows.append(("FERME LE ROBINET D'ARRÊT", "✓", GRN))
        if tv >= t_t - 0.1: rows.append(("TIRE LA CHASSE : VIDE", "✓", GRN))
        if tv >= t_c - 0.2: rows.append(("SOULÈVE LE COUVERCLE", "✓", GRN))
        if rows: card(img, rows, at(tv, t_f - 0.1, t_f + 0.9), 540, 1560, 960, None, hl=len(rows) - 1, fs=42)
        if tv < t_t - 0.1 and tv >= t_f:
            x, y = proj(cam, VALVE + np.array((0, 0, 0.05))); ov.ring(img, x, y, 130, 130, at(tv, t_f, t_f + 0.6), ov.YEL, 12)
    return items, cam, env(), post

def S6(tv):
    """Eau dans le trop-plein = flotteur trop haut ; on le descend avec sa vis."""
    t_d = K("descends")
    fix = at(tv, t_d + 0.2, t_d + 1.4)
    level = 1.06 - 0.2 * fix
    ex = []
    if fix < 0.6:
        top = np.array((OVF_X, TY0 + TH - 0.08, TZ))
        ex += drops(tv, T_OVF - 0.2, t_d + 0.9, [top + np.array((0.0, 0.0, 0.0))], 0.07, 4, g=4.0, floor=TY0 + 0.05, mesh=SD)
    items = base(level=level, fl_drop=fix * 0.0, extra=ex, lid_off=1.0)
    cam = cam_lerp(CAM_TANK, ((0.08, 0.82, 0.05), (0.02, 0.66, -0.9), 40), at(tv, T_OVF, T_TROIS))
    def post(img, cam):
        if tv < t_d - 0.2:
            ov.paste(img, ov.pill("L'EAU PASSE PAR LE TROP-PLEIN ?", 46, BLUE), W / 2, 300, scale=ov.pop(tv - T_OVF))
            x, y = proj(cam, (OVF_X, TY0 + TH - 0.08, TZ)); ov.ring(img, x, y, 90, 70, at(tv, T_OVF, T_OVF + 0.6), ov.YEL, 10)
            if tv >= K("flotteur") - 0.2:
                ov.paste(img, ov.pill("FLOTTEUR RÉGLÉ TROP HAUT", 52, HOT), W / 2, 1480, scale=ov.pop(tv - K("flotteur") + 0.2))
                x, y = proj(cam, (TX - 0.16, TY0 + 0.03 + (TH - 0.12) * level, TZ + 0.02)); ov.ring(img, x, y, 90, 70, at(tv, K("flotteur"), K("flotteur") + 0.6), HOT, 10)
        else:
            ov.paste(img, ov.pill("DESCENDS-LE AVEC SA VIS", 52, GRN), W / 2, 300, scale=ov.pop(tv - t_d + 0.2))
            if tv >= K("centimètres") - 0.4:
                ov.paste(img, ov.pill("NIVEAU : ≈ 2 CM SOUS LE TUBE", 50, BLUE), W / 2, 1480, scale=ov.pop(tv - K("centimètres") + 0.4))
            x, y = proj(cam, (TX - 0.16, TY0 + TH - 0.04, TZ + 0.02)); ov.ring(img, x, y, 80, 60, at(tv, t_d, t_d + 0.6), GRN, 10)
            ov.arrow(img, [proj(cam, (TX - 0.24, TY0 + TH - 0.12, TZ + 0.03)), proj(cam, (TX - 0.24, TY0 + TH - 0.2, TZ + 0.03)), proj(cam, (TX - 0.24, TY0 + TH - 0.28, TZ + 0.03))],
                     (tv * 1.3) % 1.0, (80, 220, 120), 14)
    return items, cam, env(), post

def S7(tv):
    """3 · joint du clapet : entartré → vinaigre blanc ; fendu ou mou → on le remplace (quelques euros, emporter l'ancien)."""
    t_n = K("nettoie-le"); t_s2 = SILS[1]; t_rp = K("remplace-le"); t_m = K("magasin")
    if tv < t_n + 0.8: joint = 'tartre'
    elif tv < t_s2 - 0.1: joint = 'ok'
    elif tv < t_rp + 0.2: joint = 'fendu'
    else: joint = 'neuf'
    lift = 1.0 if t_s2 - 0.1 <= tv < t_rp + 0.2 else 0.0
    ex = []
    if t_n - 0.3 <= tv < t_n + 1.2:
        bp = CLAPET + np.array((0.12, 0.2 + 0.03 * math.sin(tv * 4), 0.12))
        ex.append((bottle(), ch(T(*bp), Rx(-1.2), Ry(-0.6), S(0.6))))
    items = base(level=0.05, lid_off=1.0, joint=joint, lift=lift, extra=ex)
    cam = cam_lerp(((0.2, 0.9, -0.15), CLAPET - np.array((0, 0.03, 0)), 32), ((0.17, 0.86, -0.25), CLAPET - np.array((0, 0.03, 0)), 30), at(tv, T_TROIS, T_RE))
    def post(img, cam):
        ov.paste(img, ov.pill("3 · LE JOINT DU CLAPET", 56, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_TROIS))
        x, y = proj(cam, CLAPET + np.array((0, 0.0 + 0.07 * lift, 0)))
        if tv < t_s2 - 0.1:
            if tv >= K("entartré") - 0.2: ov.paste(img, ov.pill("ENTARTRÉ ?", 56, DARK), W / 2, 1480, scale=ov.pop(tv - K("entartré") + 0.2))
            if tv >= t_n - 0.2: ov.paste(img, ov.pill("→ VINAIGRE BLANC", 56, BLUE), W / 2, 1600, scale=ov.pop(tv - t_n + 0.2))
            ov.ring(img, x, y, 170, 110, at(tv, T_TROIS + 0.3, T_TROIS + 0.9), ov.YEL, 10)
        else:
            if tv < t_rp + 0.2:
                ov.paste(img, ov.pill("FENDU OU TOUT MOU ?", 56, HOT), W / 2, 1480, scale=ov.pop(tv - t_s2 + 0.1))
                ov.ring(img, x, y, 170, 110, at(tv, t_s2, t_s2 + 0.6), HOT, 10)
            else:
                ov.paste(img, ov.pill("JOINT NEUF : QUELQUES EUROS", 50, GRN), W / 2, 1480, scale=ov.pop(tv - t_rp - 0.2))
                if tv >= K("emporte") - 0.2:
                    ov.paste(img, ov.pill("EMPORTE L'ANCIEN AU MAGASIN", 48, DARK), W / 2, 1600, scale=ov.pop(tv - K("emporte") + 0.2))
    return items, cam, env(), post

def S8(tv):
    """Rouvre l'eau, laisse remplir, refais le test : la cuvette reste claire."""
    t_l = K("laisse"); t_t = K("test", 2)
    turn = 1 - at(tv, T_RE + 0.2, T_RE + 0.8)
    level = 0.05 + 0.8 * at(tv, t_l, t_l + 2.0)
    dye = 0.85 * at(tv, t_t, t_t + 0.8)
    items = base(level=level, dye=dye, lid_off=1.0 - at(tv, t_l + 1.8, t_l + 2.4), joint='neuf', turn=turn, ab=True)
    items += rog(pos=ROG, yaw=face(ROG, CAMP, -0.2), armR=(0.3, 0.9), elbowR=1.5, armL=(0.2, 0.1), brow=0.2, mouth=talk(tv), t=tv)[0]
    cam = cam_lerp(((0.35, 1.5, 2.8), (0.3, 0.8, -0.7), 54), ((0.3, 1.45, 2.5), (0.3, 0.8, -0.7), 52), at(tv, T_RE, T_CTA))
    def post(img, cam):
        ov.paste(img, ov.pill("ROUVRE ET LAISSE REMPLIR", 52, BLUE), W / 2, 300, scale=ov.pop(tv - T_RE))
        if tv >= t_t - 0.3:
            ov.paste(img, ov.pill("REFAIS LE TEST", 60, GRN), W / 2, 1480, scale=ov.pop(tv - t_t + 0.3))
            ov.paste(img, ov.check_icon(70), W / 2, 1620, scale=ov.pop(tv - t_t))
    return items, cam, env(), post

def S9(tv):
    up = 0.3 + 2.1 * at(tv, T_CTA - 0.4, T_CTA)
    items = base(ab=True, joint='neuf')
    items += rog(pos=ROG, yaw=face(ROG, CAMP, -0.2), armR=(up, 0.1), armL=(up, 0.1), brow=0.2, mouth=max(talk(tv), 0.3) if tv < VEND else 0.5, blush=1.0, t=tv)[0]
    cam = cam_lerp((CAMP, (0.4, 0.95, -0.6), 56), ((0.3, 1.5, 2.7), (0.45, 0.95, -0.6), 54), at(tv, T_CTA, VEND + TAIL))
    def post(img, cam):
        ov.tint(img, (255, 160, 70), 0.04)
    return items, cam, env(), post

SHOTS = [(T_SALUT, S1), (T_UN, S2), (T_CUV, S3), (T_DEUX, S4), (T_OVF, S5), (T_TROIS, S6), (T_RE, S7), (T_CTA, S8), (99, S9)]

def sfx(P):
    P(aud.rainnoise(T_SALUT + 0.5), 0.0, 0.18); P(aud.pop(), K("douce"), 0.4); P(aud.beep(0.12, 600), K("centaines"), 0.4)
    P(aud.riser(1.0), T_SALUT + 0.2, 0.3); P(aud.pop(), K("répare"), 0.4); P(aud.ding(), K("étapes"), 0.6)
    P(aud.pop(), T_UN, 0.5); P(aud.clunk(0.3, 160), K("Verse") - 0.4, 0.4)
    for k in range(4): P(aud.plink(), K("Verse") + 0.35 + 0.22 * k, 0.5)
    P(aud.clunk(0.3, 160), K("réservoir") + 1.3, 0.4); P(aud.beep(0.12, 600), K("tire"), 0.4); P(aud.tick(), K("demi-heure"), 0.5)
    P(aud.pop(), T_CUV, 0.5); P(aud.thud(0.3, 110), K("fuite"), 0.5); P(aud.ding(), K("six"), 0.5)
    P(aud.pop(), T_DEUX, 0.5); P(aud.creak(0.6), K("Ferme") + 0.3, 0.4); P(aud.rainnoise(1.6), K("tire", 2) + 0.2, 0.5); P(aud.clunk(0.3, 160), K("couvercle"), 0.4)
    P(aud.pop(), T_OVF, 0.5); P(aud.rainnoise(2.0), T_OVF, 0.25); P(aud.pop(), K("flotteur"), 0.4); P(aud.creak(0.8), K("descends") + 0.2, 0.4); P(aud.ding(), K("descends") + 1.4, 0.5)
    P(aud.pop(), T_TROIS, 0.5); P(aud.pop(), K("entartré"), 0.4); P(aud.hiss(1.0), K("nettoie-le"), 0.3); P(aud.beep(0.12, 600), SILS[1], 0.4)
    P(aud.ding(), K("remplace-le") + 0.2, 0.5); P(aud.pop(), K("emporte"), 0.4)
    P(aud.pop(), T_RE, 0.5); P(aud.rainnoise(2.0), K("laisse"), 0.3); P(aud.ding(), K("test", 2), 0.6)
    P(aud.pop(), T_CTA, 0.5); P(aud.pop(), T_CTA + 0.3, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_chasse')
