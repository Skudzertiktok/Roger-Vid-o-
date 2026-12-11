"""Épisode : « Il va geler cette nuit, et ton compteur d'eau dort dehors ? » — le compteur est sous la responsabilité de l'abonné ;
plaques de polystyrène (extrudé) sous le couvercle et autour, jamais paille / laine de verre / chiffons qui prennent l'humidité ;
absence : couper l'eau et vider ; pièce non chauffée : hors-gel ; compteur gelé : pas de flamme ni d'eau bouillante, service des eaux.
Sources : SEDIF, Eau de Toulouse Métropole, Veolia (guide gel), règlements de service des eaux."""
from epcore import *
from set_regard import *
from kit import make_K, make_talk, face, card

from w_compteur import WORDS, VEND, M
OFF, TAIL = 0.3, 3.0
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("compteur", "d'eau"), "COMPTEUR D'EAU"), (("Trois", "gestes,"), "3 GESTES"), (("service", "des", "eaux."), "SERVICE DES EAUX"),
         (("laine", "de", "verre"), "LAINE DE VERRE"), (("robinet", "d'arrêt"), "ROBINET D'ARRÊT"), (("hors-gel.",), "HORS-GEL")]
HL = {"GELER", "COMPTEUR D'EAU", "DEHORS ?", "ATTENTION", "GLACE", "ÉCLATER", "FUITE", "TOI", "3 GESTES", "ROGER", "UN", "TROUVE", "REGARD",
      "TROTTOIR", "CAVE", "TOI", "DEUX", "POLYSTYRÈNE", "COUVERCLE", "MORCEAUX", "PAILLE", "LAINE DE VERRE", "CHIFFONS", "HUMIDITÉ", "GÈLE",
      "REFERME", "TROIS", "PARS", "COUPE", "ROBINET D'ARRÊT", "VIDE", "HORS-GEL", "GELÉ", "JAMAIS", "FLAMME", "BOUILLANTE", "SERVICE DES EAUX",
      "EUROS", "FACTURE", "MAISON ?"}
SUBS = build_subs(WORDS, MERGE)

ETS = [w[1] for w in WORDS if w[0] == 'Et']
T_ATT = K("Attention"); T_ROGER = K("Moi"); T_UN = K("Un"); T_DEUX = K("Deux"); T_SUR = K("Surtout"); T_TROIS = K("Trois", 2)
T_GEL = K("Ton"); T_CTA = ETS[-1]
HOOK = ("IL VA GELER CETTE NUIT…", "TON COMPTEUR EST DEHORS ?", T_ATT)
CTA = ("ET TOI, TON COMPTEUR,", "DEHORS OU DEDANS ?", T_CTA)

BLUE = (40, 120, 230); HOT = (232, 64, 52); DARK = (30, 30, 40)
CAM_IN = ((0.9, 1.6, 2.15), (0.9, 0.05, 1.15), 46)
CAM_IN2 = ((0.9, 1.45, 1.95), (0.9, 0.05, 1.2), 44)

def roger_w(tv, p=(0.1, 0, 1.6), point=False, **kw):
    yaw = kw.pop('yaw', face(p, (0.5, 1.5, 5.0), 0.2))
    armR = kw.pop('armR', (0.3, 0.9) if point else (0.3, 0.1))
    items, anc = rog(pos=p, yaw=yaw, armR=armR, elbowR=1.5 if point else 0.0, armL=(0.2, 0.1),
                     mouth=talk(tv), t=tv, **kw)
    items.append((beanie(), ch(anc['head'], T(0, 0.08, 0))))
    return items

def frost(img, a): ov.tint(img, (200, 225, 255), a)

def crack(img, cam, u):
    if u <= 0: return
    from PIL import ImageDraw
    x, y = proj(cam, MET + np.array((0, 0.1, 0))); d = ImageDraw.Draw(img); rng = np.random.default_rng(4)
    pts = [(x - 60, y - 10)]
    for k in range(6): pts.append((pts[-1][0] + 22 + rng.uniform(-6, 6), pts[-1][1] + rng.uniform(-18, 18)))
    n = max(2, int(len(pts) * clamp01(u))); d.line(pts[:n], fill=HOT + (255,), width=9, joint='curve')

# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : regard enneigé la nuit, on soulève le couvercle : compteur givré qui se fend."""
    lid = ease(at(tv, 0.6, 1.4)); ice = at(tv, 1.0, 3.0)
    items = list(facade(1.0)) + regard(lid=lid, ice=ice)
    cam = cam_lerp(((0.9, 1.9, 2.6), (0.9, 0.1, 1.2), 46), CAM_IN2, at(tv, 0, T_ROGER))
    def post(img, cam):
        ov.tint(img, (20, 40, 90), 0.22); ov.snow(img, tv, 0.9)
        if tv >= K("éclater") - 0.2: crack(img, cam, at(tv, K("éclater") - 0.2, K("éclater") + 0.3))
        if tv >= K("fuite") - 0.1: ov.paste(img, ov.pill("ET LA FUITE, C'EST POUR TOI", 48, HOT), W / 2, 330, scale=ov.pop(tv - K("fuite") + 0.1))
        if tv >= K("Trois") - 0.1: ov.paste(img, ov.pill("3 GESTES, CE SOIR", 54, ov.ORANGE), W / 2, 1480, scale=ov.pop(tv - K("Trois") + 0.1))
    return items, cam, ENV_SNOW, post

def S2(tv):
    items = list(facade(1.0)) + regard(lid=0)
    wave = 2.2 + 0.35 * math.sin(tv * 9) if tv < T_ROGER + 0.9 else 0.3
    p = (0.0, 0, 1.6)
    items += roger_w(tv, p, yaw=face(p, (0.3, 1.5, 5.0), 0.0), armR=(wave, 0.1), shiver=1.0, brow=0.3)
    cam = cam_lerp(((0.3, 1.6, 5.8), (0.4, 0.95, 1.0), 46), ((0.3, 1.55, 5.2), (0.4, 1.0, 1.0), 44), at(tv, T_ROGER, T_UN))
    def post(img, cam):
        ov.snow(img, tv, 0.6)
        ov.paste(img, ov.text_img("ROGER T'EXPLIQUE", 90, ov.YEL), W / 2, 330, scale=ov.pop(tv - T_ROGER, 0.2))
    return items, cam, ENV_SNOW, post

def S3(tv):
    """1 · trouve ton compteur : regard, trottoir, cave ; c'est à toi de le protéger."""
    t_dans = K("Dans"); t_prot = K("Le")
    items = list(facade(1.0)) + regard(lid=ease(at(tv, T_UN + 0.2, T_UN + 0.9)))
    items += roger_w(tv, (0.1, 0, 1.75), point=True, brow=0.2)
    cam = cam_lerp(((1.3, 1.9, 5.8), (0.5, 0.8, 1.4), 44), ((1.25, 1.85, 5.4), (0.55, 0.75, 1.4), 42), at(tv, T_UN, T_DEUX))
    def post(img, cam):
        ov.snow(img, tv, 0.5)
        ov.paste(img, ov.pill("1 · TROUVE TON COMPTEUR", 56, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_UN))
        for k, (w_, wd) in enumerate((("REGARD", "regard"), ("TROTTOIR", "trottoir"), ("CAVE", "cave"))):
            if tv >= K(wd) - 0.1: ov.paste(img, ov.pill(w_, 46, BLUE), 220 + k * 320, 1460, scale=ov.pop(tv - K(wd) + 0.1))
        if tv >= t_prot - 0.1: ov.paste(img, ov.pill("LE PROTÉGER = À TOI", 54, HOT), W / 2, 1590, scale=ov.pop(tv - t_prot + 0.1))
    return items, cam, ENV_SNOW, post

def S4(tv):
    """2 · plaques de polystyrène : une sous le couvercle, des morceaux autour."""
    t_une = K("Une"); t_mor = K("morceaux")
    items = list(facade(1.0)) + regard(lid=1.0, plate=at(tv, t_une, t_une + 0.8) if tv < t_mor else 0.0, foam=at(tv, t_mor, t_mor + 1.6))
    items += plate_items(2 if tv < t_une else 1, (1.75, 0, 1.75))
    cam = cam_lerp(CAM_IN, CAM_IN2, at(tv, T_DEUX, T_SUR))
    def post(img, cam):
        ov.paste(img, ov.pill("2 · PLAQUES DE POLYSTYRÈNE", 52, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_DEUX))
        if tv >= t_une - 0.1: ov.paste(img, ov.pill("UNE SOUS LE COUVERCLE", 48, BLUE), W / 2, 1480, scale=ov.pop(tv - t_une + 0.1))
        if tv >= t_mor - 0.1: ov.paste(img, ov.pill("+ DES MORCEAUX AUTOUR", 48, BLUE), W / 2, 1600, scale=ov.pop(tv - t_mor + 0.1))
    return items, cam, ENV_SNOW, post

def S5(tv):
    """Surtout pas : paille, laine de verre, chiffons. Referme le couvercle."""
    t_ref = K("Referme")
    lid = 1 - ease(at(tv, t_ref, t_ref + 0.8))
    items = list(facade(1.0)) + regard(lid=lid, plate=1.0 if lid < 0.5 else 0.0, foam=1.0)
    p = (0.1, 0, 1.75)
    shake = 0.35 * math.sin(tv * 9) * (1 - at(tv, T_SUR + 1.0, T_SUR + 1.4))
    items += roger_w(tv, p, point=True, yaw=face(p, (0.5, 1.5, 5.0), 0.2 + shake), brow=-0.6)
    cam = cam_lerp(((1.3, 1.9, 5.8), (0.5, 0.8, 1.4), 44), ((1.25, 1.85, 5.4), (0.5, 0.8, 1.4), 42), at(tv, T_SUR, T_TROIS))
    def post(img, cam):
        ov.snow(img, tv, 0.5)
        ov.paste(img, ov.pill("SURTOUT PAS :", 60, HOT), W / 2, 300, scale=ov.pop(tv - T_SUR))
        if tv < t_ref - 0.2:
            rows = []
            for w_, wd in (("PAILLE", "paille"), ("LAINE DE VERRE", "laine"), ("VIEUX CHIFFONS", "chiffons")):
                if tv >= K(wd) - 0.1: rows.append((w_, "✗", HOT))
            t_po = K("polystyrène", 2)
            if rows and tv < t_po - 0.1: card(img, rows, 1.0, 480, 1450, 860, None, hl=len(rows) - 1, fs=40)
            if tv >= t_po - 0.1: ov.paste(img, ov.pill("LE POLYSTYRÈNE NE CRAINT PAS L'EAU", 42, ov.GREEN), 500, 1480, scale=ov.pop(tv - t_po + 0.1))
            if tv >= K("l'humidité") - 0.1: ov.paste(img, ov.pill("ÇA PREND L'HUMIDITÉ → ÇA GÈLE", 44, DARK), W / 2, 420, scale=ov.pop(tv - K("l'humidité") + 0.1))
        else:
            ov.paste(img, ov.pill("REFERME BIEN LE COUVERCLE", 50, ov.GREEN), W / 2, 1480, scale=ov.pop(tv - t_ref + 0.2))
    return items, cam, ENV_SNOW, post

def S6(tv):
    """3 · si tu pars : coupe l'eau, vide les tuyaux ; pièce non chauffée : hors-gel."""
    t_cou = K("coupe"); closed = ease(at(tv, t_cou, t_cou + 0.5)); t_dans = K("Dans", 2)
    items = list(cellar()) + valve_lever(closed)
    p = (0.66, 0, -0.32)
    reach = 1.2 if t_cou - 0.4 < tv < t_cou + 1.0 else 0.15
    items += rog(pos=p, yaw=PI + 0.15, armR=(0.05, reach), armL=(0.12, 0.05), brow=0.3, t=tv)[0]
    cam = cam_lerp(((-1.15, 1.5, 2.5), (0.1, 0.85, -0.7), 50), ((-1.05, 1.45, 2.25), (0.1, 0.85, -0.7), 50), at(tv, T_TROIS, T_GEL))
    def post(img, cam):
        ov.paste(img, ov.pill("3 · TU PARS ? COUPE L'EAU", 54, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_TROIS))
        if tv >= t_cou + 0.5:
            x, y = proj(cam, VALVE); ov.ring(img, x, y, 110, 110, at(tv, t_cou + 0.5, t_cou + 0.9), ov.GREEN, 12)
        if tv >= K("vide") - 0.1: ov.paste(img, ov.pill("OUVRE UN ROBINET, VIDE LES TUYAUX", 44, BLUE), W / 2, 1460, scale=ov.pop(tv - K("vide") + 0.1))
        if tv >= t_dans - 0.1: ov.paste(img, ov.pill("PIÈCE NON CHAUFFÉE : HORS-GEL", 44, DARK), W / 2, 1580, scale=ov.pop(tv - t_dans + 0.1))
    return items, cam, ENV_CELLAR, post

def S7(tv):
    """Compteur gelé quand même : ni flamme ni eau bouillante, service des eaux ; 2 plaques à quelques euros."""
    t_jam = K("Jamais"); t_app = K("appelle"); t_2 = K("Deux", 2)
    items = list(facade(1.0)) + regard(lid=1.0, ice=1.0 if tv < t_2 else 0.0, foam=0.0 if tv < t_2 else 1.0)
    cam = cam_lerp(CAM_IN2, CAM_IN, at(tv, T_GEL, T_CTA))
    def post(img, cam):
        if tv < t_2:
            frost(img, 0.12)
            ov.paste(img, ov.pill("COMPTEUR GELÉ ?", 60, BLUE), W / 2, 300, scale=ov.pop(tv - T_GEL))
            rows = []
            if tv >= t_jam - 0.1: rows.append(("FLAMME", "✗", HOT))
            if tv >= K("bouillante") - 0.1: rows.append(("EAU BOUILLANTE", "✗", HOT))
            if tv >= t_app - 0.1: rows.append(("SERVICE DES EAUX", "☎", (30, 150, 90)))
            if rows: card(img, rows, 1.0, 480, 1450, 860, None, hl=len(rows) - 1, fs=40)
        else:
            ov.paste(img, ov.pill("2 PLAQUES ≈ QUELQUES €", 54, ov.GREEN), W / 2, 300, scale=ov.pop(tv - t_2))
            if tv >= K("facture") - 0.3: ov.paste(img, ov.pill("GROSSE FACTURE ÉVITÉE", 52, ov.ORANGE), W / 2, 1480, scale=ov.pop(tv - K("facture") + 0.3))
    return items, cam, ENV_SNOW, post

def S8(tv):
    up = 0.3 + 2.1 * at(tv, T_CTA - 0.4, T_CTA)
    p = (0.0, 0, 1.6)
    items = list(facade(1.0)) + regard(lid=0)
    it, anc = rog(pos=p, yaw=face(p, (0.3, 1.5, 5.0), 0.0), armR=(up, 0.1), armL=(up, 0.1), brow=0.2,
                  mouth=max(talk(tv), 0.3) if tv < VEND else 0.5, blush=1.0, t=tv)
    items += it + [(beanie(), ch(anc['head'], T(0, 0.08, 0)))]
    cam = cam_lerp(((0.3, 1.6, 5.6), (0.2, 1.0, 1.2), 46), ((0.3, 1.55, 5.1), (0.2, 1.05, 1.2), 44), at(tv, T_CTA, VEND + TAIL))
    def post(img, cam):
        ov.snow(img, tv, 0.5); ov.tint(img, (255, 160, 70), 0.05)
    return items, cam, ENV_SNOW, post

SHOTS = [(T_ROGER, S1), (T_UN, S2), (T_DEUX, S3), (T_SUR, S4), (T_TROIS, S5), (T_GEL, S6), (T_CTA, S7), (99, S8)]

def sfx(P):
    P(aud.wind(3.0), 0.0, 0.3); P(aud.creak(0.8), 0.6, 0.4); P(aud.riser(1.5), 1.0, 0.2)
    P(aud.clunk(), K("éclater"), 0.6); P(aud.thud(0.4, 80), K("fuite"), 0.5); P(aud.ding(), K("Trois"), 0.5)
    P(aud.riser(1.0), T_ROGER + 0.1, 0.3); P(aud.ding(), T_ROGER + 0.6, 0.5)
    P(aud.pop(), T_UN, 0.5); P(aud.creak(0.7), T_UN + 0.2, 0.35); [P(aud.pop(), K(w), 0.4) for w in ("regard", "trottoir", "cave")]; P(aud.thud(0.3, 100), K("Le"), 0.5)
    P(aud.pop(), T_DEUX, 0.5); P(aud.clunk(), K("Une") + 0.8, 0.4); [P(aud.clunk(), K("morceaux") + 0.4 * k + 0.3, 0.3) for k in range(4)]
    P(aud.beep(0.12, 600), T_SUR, 0.5); [P(aud.pop(), K(w), 0.4) for w in ("paille", "laine", "chiffons")]; P(aud.pop(), K("l'humidité"), 0.4)
    P(aud.creak(0.8), K("Referme"), 0.4); P(aud.thud(0.3, 90), K("Referme") + 0.8, 0.5)
    P(aud.pop(), T_TROIS, 0.5); P(aud.clunk(), K("coupe") + 0.2, 0.5); P(aud.pop(), K("vide"), 0.4); P(aud.pop(), K("Dans", 2), 0.4)
    P(aud.pop(), T_GEL, 0.5); P(aud.beep(0.12, 600), K("Jamais"), 0.4); P(aud.pop(), K("bouillante"), 0.4); P(aud.ding(), K("appelle"), 0.5)
    P(aud.pop(), K("Deux", 2), 0.5); P(aud.ding(), K("facture"), 0.5)
    P(aud.pop(), T_CTA, 0.5); P(aud.pop(), T_CTA + 0.3, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_compteur')
