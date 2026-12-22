"""Épisode long (62 s, 18 h) : « Ton four est tout noir à l'intérieur ? Range le décapant ! » — bicarbonate, vinaigre et une nuit :
1 · la pâte : four éteint et froid, grilles sorties, 6 cuillères à soupe de bicarbonate + 2 d'eau, pâte épaisse comme du dentifrice,
étalée sur les parois sales, jamais sur les résistances ; on referme, une nuit (au moins 8 à 12 h) ;
2 · le lendemain : éponge humide, le gras part avec la pâte ; traces blanches -> vinaigre blanc (ça mousse), on essuie ;
3 · les grilles : à tremper une nuit dans l'évier, eau chaude + vinaigre blanc, puis un coup d'éponge.
Sources : SeLoger (« nettoyer un four très sale naturellement » : 6 c. à soupe de bicarbonate + 2 c. d'eau, une nuit, éviter les
résistances, vinaigre le lendemain), Brabantia, Kärcher, Samsung (nettoyer son four), consoGlobe (grilles au vinaigre une nuit)."""
from epcore import *
from set_cuisine import kitchen, env_kitchen, water, OVEN_X, TOP, SX, SZ, BY
from set_four import shell, heater, dirt, paste, foam, door, rack, bowl, spoon, bicarb_box, vinegar, sponge, decap, CX0, CX1, CY0, CY1, CZ0, CZ1, FZ
from w_four import WORDS, VEND, M
from kit import make_K, make_talk, face, card

OFF, TAIL = 0.3, 0.9
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("un", "ou", "deux", "!"), "1 OU 2 !"), (("un", "ou", "deux", "?"), "1 OU 2 ?")]
HL = {"FOUR", "NOIR", "DÉCAPANT !", "BICARBONATE,", "VINAIGRE,", "NUIT.", "TROISIÈME,", "PERSONNE", "PÂTE.", "ÉTEINS", "REFROIDIR,", "GRILLES.", "SIX", "SOUPE",
      "DEUX", "D'EAU,", "ÉPAISSE,", "DENTIFRICE.", "SALES,", "JAMAIS", "RÉSISTANCES.", "LIT.", "MOIS,", "1 OU 2 !", "MAGIQUE", "LENDEMAIN",
      "ÉPONGE", "GRAS", "SEUL.", "BLANCHES ?", "VINAIGRE", "MOUSSE,", "PÉTILLE,", "PÉPITE", "TREMPER", "CHAUDE", "BLANC.", "BRILLENT.", "1 OU 2 ?"}
SUBS = build_subs(WORDS, MERGE)

T_RANGE = K("Range"); T_DU = K("Du"); T_TROIS = K("Trois"); T_P1 = K("Premier"); T_SORS = K("sors"); T_SIX = K("Six")
T_DEUX = K("deux"); T_MEL = K("mélanges"); T_PATE = K("Ça"); T_DENT = K("dentifrice"); T_ETAL = K("l'étales"); T_JAM = K("jamais")
T_REF = K("Et"); T_LIT = K("lit"); T_Q = K("Alors"); T_ECR = K("Écris"); T_P2 = K("Deuxième"); T_LEND = K("lendemain")
T_ESS = K("essuies"); T_GRAS = K("gras"); T_IL = K("Il"); T_VIN = K("Un"); T_MOU = K("Ça", 2); T_ESS2 = K("essuies", 2)
T_P3 = K("Troisième"); T_METS = K("mets"); T_UNE = K("Une"); T_LE = K("Le"); T_BRI = K("brillent"); T_FIN = K("Bon"); T_ET2 = K("Et", 2)
HOOK = ("TON FOUR", "TOUT NOIR ?", T_DU)
CTA = ("1 · TOUS LES MOIS", "2 · JAMAIS ?", T_FIN)

BLUE = (40, 120, 230); HOT = (232, 64, 52); GRN = (40, 160, 80); NIGHT = (40, 50, 110)
ROG = (0.35, 0, 0.15); CAMP = (-0.15, 1.5, 3.4)
CAM_ROG = ((CAMP, (0.35, 1.15, -0.5), 50), ((-0.1, 1.5, 3.0), (0.35, 1.2, -0.5), 47))
CAM_OVEN = ((OVEN_X + 0.25, 1.15, 0.95), (OVEN_X, 0.42, -0.62), 48)
CAM_IN = ((OVEN_X + 0.12, 0.98, 0.6), (OVEN_X, 0.43, -0.66), 44)
CAM_TOP = ((OVEN_X + 0.2, TOP + 0.7, 0.1), (OVEN_X - 0.08, TOP + 0.04, -0.62), 46)
CAM_SINK = ((SX + 0.08, 1.6, 0.25), (SX, BY + 0.05, SZ), 46)
RACK_OUT = ch(T(OVEN_X - 0.05, TOP + 0.02, -0.68))
RACK_SINK = ch(T(SX, BY + 0.075, SZ), S(1.0, 1, 0.85))

def sub_y(tv):
    roger = (T_TROIS <= tv < T_P1) or (T_Q <= tv < T_P2) or tv >= T_FIN
    return 1080 if roger else 1300

def base(dark=0.0, extra=()):
    return list(kitchen(oven_open=True)) + shell() + list(extra)

def rpose(tv, **kw):
    d = dict(pos=ROG, yaw=face(ROG, CAMP, -0.15), armL=(0.2, 0.1), armR=(0.2, 0.1), brow=0.2, mouth=talk(tv), t=tv); d.update(kw); return d

def step(img, tv, t0, n, txt, col=ov.ORANGE):
    ov.paste(img, ov.pill(f"{n}/3", 64, ov.BLACK), 140, 520, scale=ov.pop(tv - t0))
    ov.paste(img, ov.pill(txt, 58, col), W / 2, 300, scale=ov.pop(tv - t0 - 0.1))

def smoke_out(tv, t0, t1, seed=3):
    return smoke(tv, t0, t1, (OVEN_X, 0.55, FZ + 0.05), 7, 1.4, (0, 0.3, 0.12), 0.06, 0.03, 0.08, (0.35, 0.33, 0.32), (0.6, 0.6, 0.6), seed)

def mist(tv, t0, t1, src, seed=8):
    return smoke(tv, t0, t1, src, 26, 0.5, (0, -0.15, -0.9), 0.04, 0.01, 0.035, (0.92, 0.96, 1.0), (0.96, 0.98, 1.0), seed, emit=0.6)

# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : la porte bascule, le four est noir, une fumée sort ; la bombe de décapant est barrée."""
    o = at(tv, 0.0, 0.7)
    items = base(extra=door(0.25 + 0.75 * o) + dirt(1.0) + heater(0) + smoke_out(tv, -0.6, 1.4))
    if tv >= T_RANGE - 0.3: items += decap(ch(T(OVEN_X + 0.32, TOP + 0.012 - 0.0, -0.55)))
    cam = cam_lerp(((OVEN_X + 0.3, 1.05, 0.85), (OVEN_X, 0.45, -0.62), 50), CAM_IN, ease(at(tv, 0, T_DU)))
    def post(img, cam):
        if tv >= T_RANGE:
            x, y = proj(cam, (OVEN_X + 0.32, TOP + 0.12, -0.55)); ov.paste(img, ov.cross_icon(90), x, y, scale=ov.pop(tv - T_RANGE))
            ov.paste(img, ov.pill("RANGE LE DÉCAPANT", 58, HOT), W / 2, 1480, scale=ov.pop(tv - T_RANGE - 0.1))
    return items, cam, env_kitchen(), post

def S2(tv):
    """Bicarbonate, vinaigre, une nuit : c'est tout."""
    items = base(extra=door(1.0) + dirt(1.0) + bicarb_box(T(OVEN_X - 0.18, TOP + 0.012, -0.62)) + vinegar(T(OVEN_X + 0.08, TOP + 0.012, -0.62)))
    cam = cam_lerp(((OVEN_X + 0.1, TOP + 0.6, 0.45), (OVEN_X - 0.05, TOP + 0.1, -0.62), 46), ((OVEN_X + 0.05, TOP + 0.55, 0.3), (OVEN_X - 0.05, TOP + 0.1, -0.62), 44), at(tv, T_DU, T_TROIS))
    def post(img, cam):
        for k, (w, txt, col) in enumerate((("bicarbonate", "BICARBONATE", BLUE), ("vinaigre", "+ VINAIGRE", BLUE), ("nuit", "+ UNE NUIT", NIGHT))):
            t0 = K(w) - 0.1
            if tv >= t0: ov.paste(img, ov.pill(txt, 60, col), W / 2, 300 + 120 * k, scale=ov.pop(tv - t0))
        if tv >= K("C'est") - 0.1: ov.paste(img, ov.pill("C'EST TOUT", 58, GRN), W / 2, 1480, scale=ov.pop(tv - K("C'est") + 0.1))
    return items, cam, env_kitchen(), post

def S3(tv):
    """Roger annonce les 3 étapes et la pépite."""
    items = base(extra=door(1.0) + dirt(1.0)) + rog(**rpose(tv, armR=(0.4, 1.0), elbowR=1.2, brow=0.4))[0]
    cam = cam_lerp(*CAM_ROG, at(tv, T_TROIS, T_P1))
    def post(img, cam):
        ov.paste(img, ov.pill("3 ÉTAPES", 64, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_TROIS))
        tp = K("presque") - 0.1
        if tv >= tp: ov.paste(img, ov.pill("LA 3e : PRESQUE PERSONNE N'Y PENSE", 42, BLUE), W / 2, 1480, scale=ov.pop(tv - tp))
    return items, cam, env_kitchen(), post

def S4(tv):
    """1/3 la pâte : four éteint et froid, on sort la grille."""
    u = ease(at(tv, T_SORS - 0.1, T_SORS + 0.7))
    rM = T(OVEN_X, 0.452 + 0.05 * u, (CZ0 + CZ1) / 2 + 0.6 * u)
    items = base(extra=door(1.0) + dirt(1.0) + heater(0) + rack(0.0, rM))
    cam = cam_lerp(CAM_OVEN, CAM_IN, at(tv, T_P1, T_SIX))
    def post(img, cam):
        step(img, tv, T_P1, 1, "LA PÂTE")
        tf = K("éteins") - 0.1
        if tv >= tf: ov.paste(img, ov.pill("FOUR ÉTEINT ET FROID", 54, BLUE), W / 2, 1480, scale=ov.pop(tv - tf))
    return items, cam, env_kitchen(), post

def S5(tv):
    """6 cuillères de bicarbonate + 2 cuillères d'eau, on mélange."""
    fill = at(tv, T_SIX, T_SIX + 1.0); wat = at(tv, T_DEUX, T_DEUX + 0.6); mix = at(tv, T_MEL, T_MEL + 0.8)
    a = tv * 6 if mix > 0 else 0.0
    sp = spoon(ch(T(OVEN_X - 0.05 + 0.03 * math.cos(a), TOP + 0.06, -0.62 + 0.03 * math.sin(a)), Rx(0.5), Rz(0.3)))
    items = base(extra=door(1.0) + dirt(1.0) + bowl(fill, 1.0 if mix > 0.6 else 0.0, wat) + sp + bicarb_box(T(OVEN_X - 0.25, TOP + 0.012, -0.62)))
    cam = cam_lerp(CAM_TOP, ((OVEN_X + 0.12, TOP + 0.6, 0.0), (OVEN_X - 0.08, TOP + 0.04, -0.62), 44), at(tv, T_SIX, T_PATE))
    def post(img, cam):
        card(img, [("Bicarbonate", "6 c. à soupe", BLUE), ("Eau", "2 c. à soupe", BLUE)], at(tv, T_SIX, T_SIX + 0.8) if tv < T_DEUX else 1.0, 540, 1530, 900,
             None, hl=0 if tv < T_DEUX else 1)
    return items, cam, env_kitchen(), post

def S6(tv):
    """Pâte épaisse comme du dentifrice : la cuillère la soulève."""
    lift = ease(at(tv, T_PATE + 0.2, T_DENT))
    sp = spoon(ch(T(OVEN_X - 0.05, TOP + 0.06 + 0.12 * lift, -0.62), Rx(0.3)))
    blob = [(jitter(sphere(1, 8, 5, hexc('EEEAE0')), 0.05, 9), ch(T(OVEN_X - 0.05, TOP + 0.075 + 0.12 * lift, -0.6), S(0.025, 0.02, 0.03)))] if lift > 0.05 else []
    items = base(extra=door(1.0) + dirt(1.0) + bowl(1.0, 1.0) + sp + blob)
    cam = cam_lerp(((OVEN_X + 0.2, TOP + 0.45, -0.05), (OVEN_X - 0.05, TOP + 0.06, -0.62), 42), ((OVEN_X + 0.25, TOP + 0.35, -0.1), (OVEN_X - 0.05, TOP + 0.12, -0.62), 42), at(tv, T_PATE, T_ETAL))
    def post(img, cam):
        ov.paste(img, ov.pill("PÂTE ÉPAISSE", 60, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_PATE))
        if tv >= T_DENT - 0.2: ov.paste(img, ov.pill("COMME DU DENTIFRICE", 54, BLUE), W / 2, 1480, scale=ov.pop(tv - T_DENT + 0.2))
    return items, cam, env_kitchen(), post

def S7(tv):
    """On l'étale sur les parois sales ; jamais sur les résistances (elles s'allument en rouge, croix)."""
    cov = at(tv, T_ETAL, T_JAM)
    g = 0.8 * at(tv, T_JAM - 0.2, T_JAM + 0.3)
    items = base(extra=door(1.0) + dirt(1.0) + paste(cov) + heater(g))
    cam = cam_lerp(CAM_IN, ((OVEN_X + 0.06, 0.85, 0.4), (OVEN_X, 0.5, -0.72), 44), at(tv, T_ETAL, T_REF))
    def post(img, cam):
        ov.paste(img, ov.pill("SUR LES PAROIS SALES", 56, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_ETAL))
        if tv >= T_JAM - 0.2:
            x, y = proj(cam, (OVEN_X, CY1 - 0.03, (CZ0 + CZ1) / 2)); ov.paste(img, ov.cross_icon(80), x, y + 30, scale=ov.pop(tv - T_JAM + 0.2))
            ov.paste(img, ov.pill("JAMAIS SUR LES RÉSISTANCES", 50, HOT), W / 2, 1480, scale=ov.pop(tv - T_JAM))
    return items, cam, env_kitchen(), post

def S8(tv):
    """On referme, et au lit : la cuisine s'assombrit."""
    c = at(tv, T_REF + 0.1, T_REF + 0.8); dk = at(tv, T_LIT - 0.3, T_LIT + 0.4)
    items = base(extra=door(1.0 - c) + paste(1.0))
    cam = cam_lerp(CAM_OVEN, ((OVEN_X + 0.5, 1.2, 1.2), (OVEN_X, 0.5, -0.6), 50), at(tv, T_REF, T_Q))
    def post(img, cam):
        if tv >= T_LIT - 0.2:
            ov.paste(img, ov.pill("ET AU LIT", 64, NIGHT), W / 2, 300, scale=ov.pop(tv - T_LIT + 0.2))
            ov.paste(img, ov.pill("8 À 12 HEURES", 54, NIGHT), W / 2, 1480, scale=ov.pop(tv - T_LIT))
    return items, cam, env_kitchen(dark=0.8 * dk), post

def S9(tv):
    """Question : tous les mois (1) ou jamais (2) ?"""
    items = base(extra=door(0.0)) + rog(**rpose(tv, armR=(0.3, 0.9), elbowR=1.5, armL=(0.3, 0.1), brow=0.45))[0]
    cam = cam_lerp(*CAM_ROG, at(tv, T_Q, T_P2))
    def post(img, cam):
        u = at(tv, K("laves") - 0.2, K("laves") + 0.6)
        card(img, [("1 · Tous les mois", "", BLUE), ("2 · Jamais", "", HOT)], u, 540, 1450, 800, "Toi, ton four ?", hl=None, fs=56)
        if tv >= T_ECR - 0.1: ov.paste(img, ov.pill("ÉCRIS JUSTE 1 OU 2 !", 58, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_ECR + 0.1))
    return items, cam, env_kitchen(), post

def S10(tv):
    """2/3 le lendemain matin : la porte se rouvre, la pâte a bruni."""
    o = at(tv, T_LEND - 0.3, T_LEND + 0.5)
    items = base(extra=door(o) + paste(1.0, aged=0.8))
    cam = cam_lerp(CAM_OVEN, CAM_IN, at(tv, T_P2, T_ESS))
    def post(img, cam):
        step(img, tv, T_P2, 2, "LE LENDEMAIN MATIN")
        if tv >= K("magique") - 0.1: ov.paste(img, ov.pill("MAGIQUE", 60, GRN), W / 2, 1480, scale=ov.pop(tv - K("magique") + 0.1))
    return items, cam, env_kitchen(dark=0.3 * (1 - at(tv, T_P2, T_LEND))), post

def S11(tv):
    """Éponge humide : la pâte et le gras partent d'un coup (preuve)."""
    w = at(tv, T_ESS, T_IL - 0.3)
    items = base(extra=door(1.0) + paste(1.0, aged=0.8, upto=1 - w) + dirt(1.0, upto=max(0.0, 1 - w * 1.1)) + paste(1.0, white=True, upto=w))
    sp = _sp = None
    ph = tv * 5; items += sponge(ch(T(OVEN_X + 0.15 * math.sin(ph), 0.42 + 0.1 * math.cos(ph * 0.7), CZ0 + 0.06), Rx(PI / 2)))
    cam = cam_lerp(CAM_IN, ((OVEN_X + 0.05, 0.8, 0.35), (OVEN_X, 0.43, -0.75), 42), at(tv, T_ESS, T_IL))
    def post(img, cam):
        ov.paste(img, ov.pill("ÉPONGE HUMIDE", 58, BLUE), W / 2, 300, scale=ov.pop(tv - T_ESS))
        if tv >= T_GRAS - 0.1: ov.paste(img, ov.pill("LE GRAS PART TOUT SEUL", 52, GRN), W / 2, 1480, scale=ov.pop(tv - T_GRAS + 0.1))
    return items, cam, env_kitchen(), post

def S12(tv):
    """Traces blanches : un coup de vinaigre blanc."""
    src = (OVEN_X + 0.05, 0.5, -0.25)
    items = base(extra=door(1.0) + paste(1.0, white=True) + vinegar(ch(T(OVEN_X + 0.2, 0.38, -0.3), Ry(0.5), Rx(-0.35))))
    if tv >= T_VIN + 0.3: items += mist(tv, T_VIN + 0.3, T_MOU, (OVEN_X + 0.18, 0.58, -0.36))
    cam = cam_lerp(((OVEN_X + 0.05, 0.8, 0.35), (OVEN_X, 0.43, -0.75), 42), CAM_IN, at(tv, T_IL, T_MOU))
    def post(img, cam):
        ov.paste(img, ov.pill("TRACES BLANCHES ?", 58, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_IL))
        if tv >= T_VIN - 0.1: ov.paste(img, ov.pill("VINAIGRE BLANC", 58, BLUE), W / 2, 1480, scale=ov.pop(tv - T_VIN + 0.1))
    return items, cam, env_kitchen(), post

def S13(tv):
    """Ça mousse, ça pétille, on essuie : four propre."""
    fz = at(tv, T_MOU, T_MOU + 0.5) * (1 - at(tv, T_ESS2, T_ESS2 + 0.8))
    items = base(extra=door(1.0) + paste(1.0, white=True, upto=1 - at(tv, T_ESS2, T_ESS2 + 0.8)) + foam(tv, T_MOU, fz))
    if tv >= T_ESS2: items += sponge(ch(T(OVEN_X + 0.15 * math.sin(tv * 5), 0.42, CZ0 + 0.06), Rx(PI / 2)))
    cam = cam_lerp(CAM_IN, ((OVEN_X + 0.15, 0.85, 0.35), (OVEN_X, 0.42, -0.7), 48), at(tv, T_MOU, T_P3))
    def post(img, cam):
        ov.paste(img, ov.pill("ÇA MOUSSE !", 60, BLUE), W / 2, 300, scale=ov.pop(tv - T_MOU))
        if tv >= T_ESS2 + 0.8:
            ov.paste(img, ov.check_icon(90), W / 2, 1250, scale=ov.pop(tv - T_ESS2 - 0.8))
            ov.paste(img, ov.pill("TOUT PROPRE", 58, GRN), W / 2, 1480, scale=ov.pop(tv - T_ESS2 - 0.9))
    return items, cam, env_kitchen(), post

def S14(tv):
    """3/3 la pépite : les grilles (grasses, sur le plan de travail)."""
    items = base(extra=door(0.0) + rack(0.0, RACK_OUT))
    cam = cam_lerp(((OVEN_X + 0.1, TOP + 0.75, -0.05), (OVEN_X - 0.05, TOP, -0.68), 46), ((OVEN_X + 0.05, TOP + 0.55, -0.2), (OVEN_X - 0.05, TOP, -0.68), 44), at(tv, T_P3, T_METS))
    def post(img, cam): step(img, tv, T_P3, 3, "LA PÉPITE : LES GRILLES")
    return items, cam, env_kitchen(), post

def S15(tv):
    """À tremper dans l'évier : eau chaude + vinaigre blanc."""
    lv = at(tv, T_METS, T_METS + 1.2)
    items = base(extra=door(0.0) + rack(0.0, RACK_SINK) + water(0.4 * lv, 0.1) +
                 smoke(tv, T_METS, T_UNE + 1, (SX, BY + 0.12, SZ), 4, 1.0, (0, 0.25, 0), 0.12, 0.015, 0.04, (0.95, 0.96, 0.97), (0.9, 0.92, 0.94), 4))
    cam = cam_lerp(((SX + 0.3, 1.75, 0.5), (SX, BY + 0.05, SZ), 50), CAM_SINK, at(tv, T_METS, T_UNE))
    def post(img, cam):
        ov.paste(img, ov.pill("À TREMPER DANS L'ÉVIER", 54, BLUE), W / 2, 300, scale=ov.pop(tv - T_METS))
        tc = K("chaude") - 0.2
        if tv >= tc: ov.paste(img, ov.pill("EAU CHAUDE + VINAIGRE BLANC", 46, HOT), W / 2, 1480, scale=ov.pop(tv - tc))
    return items, cam, env_kitchen(), post

def S16(tv):
    """Une nuit, elles aussi."""
    items = base(extra=door(0.0) + rack(0.3, RACK_SINK) + water(0.4, 0.3))
    cam = cam_lerp(CAM_SINK, ((SX + 0.08, 1.55, 0.15), (SX, BY + 0.05, SZ), 46), at(tv, T_UNE, T_LE))
    def post(img, cam): ov.paste(img, ov.pill("UNE NUIT, ELLES AUSSI", 56, NIGHT), W / 2, 300, scale=ov.pop(tv - T_UNE))
    return items, cam, env_kitchen(dark=0.8 * at(tv, T_UNE, T_UNE + 0.5) * (1 - at(tv, T_LE - 0.4, T_LE))), post

def S17(tv):
    """Le matin, un coup d'éponge : elles brillent."""
    c = at(tv, T_LE + 0.3, T_BRI)
    items = base(extra=door(0.0) + rack(0.3 + 0.7 * c, RACK_SINK) + water(0.4, 0.2) + sponge(ch(T(SX + 0.2 * math.sin(tv * 4), BY + 0.1, SZ), Ry(0.3))))
    cam = cam_lerp(((SX + 0.08, 1.55, 0.15), (SX, BY + 0.05, SZ), 46), ((SX + 0.05, 1.45, 0.05), (SX, BY + 0.04, SZ), 44), at(tv, T_LE, T_FIN))
    def post(img, cam):
        ov.paste(img, ov.pill("LE MATIN, UN COUP D'ÉPONGE", 50, BLUE), W / 2, 300, scale=ov.pop(tv - T_LE))
        if tv >= T_BRI - 0.1:
            for k, (dx, dz) in enumerate(((-0.15, -0.08), (0.1, 0.05), (0.2, -0.1), (-0.05, 0.12))):
                x, y = proj(cam, (SX + dx, BY + 0.05, SZ + dz)); ov.paste(img, ov.text_img("✦", 90, ov.WHITE), x, y, scale=ov.pop(tv - T_BRI + 0.1 - 0.1 * k))
            ov.paste(img, ov.pill("ELLES BRILLENT", 58, GRN), W / 2, 1480, scale=ov.pop(tv - T_BRI))
    return items, cam, env_kitchen(), post

def S18(tv):
    """Fin : Roger dit 2… jusqu'à aujourd'hui, et toi ?"""
    up = 0.3 + 1.9 * at(tv, T_ET2 - 0.3, T_ET2 + 0.1)
    items = base(extra=door(0.0)) + rog(**rpose(tv, armR=(up, 0.1), armL=(0.3, 0.9), elbowL=1.5, brow=0.35,
                                             mouth=max(talk(tv), 0.25) if tv < VEND else 0.5, blush=1.0 if tv > VEND else 0.0))[0]
    cam = cam_lerp(*CAM_ROG, at(tv, T_FIN, VEND + TAIL))
    def post(img, cam):
        card(img, [("1 · Tous les mois", "", BLUE), ("2 · Jamais", "", HOT)], at(tv, T_FIN, T_FIN + 0.6), 540, 1620, 800, None,
             hl=1 if tv < T_ET2 else None, fs=56)
    return items, cam, env_kitchen(), post

SHOTS = [(T_DU, S1), (T_TROIS, S2), (T_P1, S3), (T_SIX, S4), (T_PATE, S5), (T_ETAL, S6), (T_REF, S7), (T_Q, S8), (T_P2, S9), (T_ESS, S10),
         (T_IL, S11), (T_MOU, S12), (T_P3, S13), (T_METS, S14), (T_UNE, S15), (T_LE, S16), (T_FIN, S17), (99, S18)]

def sfx(P):
    P(aud.clunk(), 0.05, 0.5); P(aud.hiss(1.2), 0.1, 0.2); P(aud.beep(0.2, 300), T_RANGE + 0.05, 0.4)
    for w in ("bicarbonate", "vinaigre", "nuit"): P(aud.pop(), K(w) - 0.1, 0.5)
    P(aud.ding(), K("C'est"), 0.4); P(aud.pop(), T_TROIS, 0.5); P(aud.pop(), K("presque"), 0.4)
    P(aud.pop(), T_P1, 0.6); P(aud.clunk(), T_SORS, 0.35)
    P(aud.hiss(1.0), T_SIX, 0.25); P(aud.pop(), T_SIX, 0.4); P(aud.pop(), T_DEUX, 0.4); P(aud.hiss(0.9), T_MEL, 0.15)
    P(aud.pop(), T_PATE, 0.5); P(aud.pop(), T_DENT, 0.4)
    P(aud.pop(), T_ETAL, 0.5); P(aud.beep(0.2, 300), T_JAM, 0.4)
    P(aud.clunk(), T_REF + 0.6, 0.5); P(aud.pop(), T_LIT, 0.5)
    P(aud.pop(), T_Q, 0.5); P(aud.pop(), T_ECR, 0.5)
    P(aud.pop(), T_P2, 0.6); P(aud.clunk(), T_LEND, 0.35); P(aud.ding(), K("magique"), 0.4)
    P(aud.pop(), T_ESS, 0.5); P(aud.ding(), T_GRAS, 0.5)
    P(aud.pop(), T_IL, 0.5); P(aud.hiss(0.9), T_VIN + 0.3, 0.3)
    P(aud.hiss(1.4), T_MOU, 0.25); P(aud.ding(), T_ESS2 + 0.8, 0.5)
    P(aud.pop(), T_P3, 0.6); P(aud.rainnoise(1.2), T_METS + 0.1, 0.2); P(aud.pop(), K("chaude"), 0.4)
    P(aud.pop(), T_UNE, 0.5); P(aud.pop(), T_LE, 0.5); P(aud.ding(), T_BRI, 0.5)
    P(aud.pop(), T_FIN, 0.5); P(aud.pop(), T_ET2, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_four')
