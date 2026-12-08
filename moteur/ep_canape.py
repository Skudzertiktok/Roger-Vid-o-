"""Épisode : « Ton canapé est collé au radiateur ? » — ne rien mettre devant ni sur les radiateurs (ADEME)."""
from epcore import *
from ep_rad import radiator, thermostat, env_r, RAD_X, RAD_Y, RAD_Z, RW_, RH_
from w_canape import WORDS, VEND, M

OFF, TAIL = 0.3, 2.8

def K(word, n=1):
    """Début du n-ième mot `word` (comparaison sans ponctuation ni casse)."""
    c = 0
    for w, s, e in WORDS:
        if w.strip(',.…:;?!') == word:
            c += 1
            if c == n: return s
    raise KeyError(word)

MERGE = [(("cinquantaine", "de", "centimètres"), "≈ 50 CM"), (("trois", "gestes."), "3 GESTES")]
HL = {"CANAPÉ", "RADIATEUR", "CHALEUR", "ROGER", "3 GESTES", "CACHÉ", "COINCÉE", "UN", "DÉGAGE", "≈ 50 CM", "DEUX", "COUVRE", "JAMAIS", "LINGE",
      "L'HUMIDITÉ", "RIDEAUX", "RACCOURCIS-LES", "FENÊTRE", "TROIS", "DÉPOUSSIÈRE-LE", "POUSSIÈRE", "ÉTEINT", "FROID", "BONUS", "RÉFLECTEUR",
      "RIEN", "L'ADEME", "GRATUIT", "SOIR", "MOMENT ?"}
SUBS = build_subs(WORDS, MERGE)

T_ROGER = K("Roger"); T_EXPL = K("Un", 1); T_UN = K("Un", 2); T_DEUX = K("Deux"); T_RID = K("rideaux"); T_TROIS = K("Trois")
T_BONUS = K("Bonus"); T_RIEN = K("Rien")
T_CTA = [w[1] for w in WORDS if w[0] == 'Et'][-1]
HOOK = ("CANAPÉ COLLÉ", "AU RADIATEUR ?", T_ROGER)
CTA = ("ET TOI, QU'EST-CE QUI EST", "COLLÉ À TON RADIATEUR ?", T_CTA)

BLUE = (40, 120, 230); HOT = (232, 64, 52)
RAD_C = np.array((RAD_X, RAD_Y + RH_ / 2, RAD_Z + 0.05))
RAD_TOP = RAD_Y + RH_

def face(p, c, extra=0.0): return math.atan2(c[0] - p[0], c[2] - p[2]) + extra

def talk(tv):
    for w, s, e in WORDS:
        if s <= tv < e: return 0.25 + 0.25 * abs(math.sin(tv * 22))
    return 0.08

# ---------------------------------------------------------------- accessoires
_SOFA = {}
def sofa_mesh():
    if 's' not in _SOFA:
        c = hexc('3F8C8A'); c2 = hexc('357776'); leg = hexc('4A3020')
        parts = [box(1.7, 0.22, 0.8, c2).xf(T(0, 0.12, 0)),                     # socle
                 box(0.75, 0.12, 0.62, c).xf(T(-0.39, 0.34, 0.07)), box(0.75, 0.12, 0.62, c).xf(T(0.39, 0.34, 0.07)),   # assises
                 box(1.7, 0.55, 0.2, c2).xf(T(0, 0.34, -0.3)),                    # dossier
                 box(0.16, 0.3, 0.8, c2).xf(T(-0.85, 0.34, 0)), box(0.16, 0.3, 0.8, c2).xf(T(0.85, 0.34, 0)),         # accoudoirs
                 box(0.5, 0.36, 0.12, hexc('E7C26A')).xf(ch(T(-0.45, 0.48, -0.15), Rx(-0.2))),                        # coussin
                 box(0.5, 0.36, 0.12, hexc('C0504D')).xf(ch(T(0.45, 0.48, -0.15), Rx(-0.2)))]
        for sx in (-0.78, 0.78):
            for sz in (-0.33, 0.33): parts.append(box(0.06, 0.12, 0.06, leg).xf(T(sx, 0.0, sz)))
        _SOFA['s'] = merge(parts)
    return _SOFA['s']

def sofa(z):
    """z = position du dos du canapé (dossier collé au radiateur vers -2.05)."""
    return [(sofa_mesh(), T(RAD_X, 0, z + 0.4))]

LAUNDRY_C = ['5B8DEF', 'E25D5D', 'F2F2F2', '7BC67B']
def laundry(u):
    """Linge étendu sur le radiateur ; u = 1 présent, 0 retiré (remonte et disparaît)."""
    if u <= 0.01: return []
    out = []
    for k, cc in enumerate(LAUNDRY_C):
        x = RAD_X - 0.36 + k * 0.24; c = hexc(cc)
        m = merge([box(0.21, 0.012, 0.16, c, base=False).xf(T(0, 0, 0)), box(0.21, 0.4, 0.012, c).xf(T(0, -0.4, 0.075)),
                   box(0.21, 0.25, 0.012, c * 0.9).xf(T(0, -0.25, -0.075))])
        dy = 0.6 * (1 - u)
        out.append((m, ch(T(x, RAD_TOP + 0.02 + dy, RAD_Z), S(1, max(u, 0.05), 1))))
    return out

def curtains(length, open_=0.0):
    """Rideaux devant la fenêtre ; length = hauteur pendue depuis la tringle (1,78 m = jusqu'au sol)."""
    top = 1.78; c = hexc('8E5A9E'); parts = []
    for side in (-1, 1):
        x0 = RAD_X + side * (0.28 + 0.3 * open_)
        for k in range(5):
            dz = 0.025 if k % 2 else -0.0
            parts.append(box(0.1, length, 0.025, c * (0.92 if k % 2 else 1.0), base=False).xf(T(x0 + side * (k - 2) * 0.095, top - length / 2, -2.07 + dz)))
    rod = cylinder(0.015, 1.5, 7, hexc('5A4030')).xf(ch(T(RAD_X - 0.75, top + 0.02, -2.07), Rz(-PI / 2)))
    return [(merge(parts + [rod]), np.eye(4))]

def dust(u):
    """Moutons de poussière sur et entre les éléments ; u = quantité (0..1)."""
    if u <= 0.02: return []
    rng = np.random.default_rng(3); parts = []
    for k in range(40):
        x = RAD_X + rng.uniform(-RW_ / 2 + 0.03, RW_ / 2 - 0.03)
        y = RAD_TOP + 0.02 if k < 22 else RAD_Y + rng.uniform(0.05, RH_ - 0.05)
        z = RAD_Z + rng.uniform(-0.03, 0.05) + (0.0 if k < 22 else 0.03)
        parts.append(sphere(0.013 * (0.6 + rng.uniform(0, 0.8)) * u, 5, 4, hexc('8A8780')).xf(ch(T(x, y, z), S(1.6, 0.6, 1.2))))
    return [(merge(parts), np.eye(4))]

def brush(x):
    m = merge([box(0.18, 0.05, 0.06, hexc('E25D5D'), base=False), box(0.16, 0.06, 0.04, hexc('3A3A3A'), base=False).xf(T(0, -0.05, 0)),
               cylinder(0.012, 0.7, 7, hexc('D4A84A')).xf(ch(T(0, 0.02, 0), Rz(0.5)))])
    return [(m, T(x, RAD_TOP + 0.1, RAD_Z + 0.02))]

def reflector(u):
    if u <= 0.01: return []
    m = box(RW_ + 0.36, RH_ + 0.3, 0.006, hexc('9FB0C0'), base=False, emit=0.2 * u)
    return [(m, ch(T(RAD_X, RAD_Y + RH_ / 2, -2.28), S(1, max(u, 0.02), 1)))]

def salon(warm=0.4):
    return list(room(False)['static']) + radiator(warm=warm) + thermostat()

def heat_arrows(img, cam, tv, t0, blocked=0.0, room_side=1.0):
    """Flèches d'air chaud qui montent du radiateur puis partent dans la pièce (ou restent bloquées)."""
    for k in range(3):
        ph = ((tv - t0) * 0.55 + k / 3) % 1.0
        if tv < t0: return
        x = RAD_X - 0.3 + 0.3 * k
        if blocked > 0.5:
            pts = [(x, RAD_TOP + 0.02, RAD_Z + 0.08), (x, RAD_TOP + 0.25, RAD_Z + 0.12), (x + 0.05, RAD_TOP + 0.35, RAD_Z + 0.06)]
            col = (255, 120, 60)
        else:
            pts = [(x, RAD_TOP + 0.02, RAD_Z + 0.08), (x, RAD_TOP + 0.45, RAD_Z + 0.15), (x, RAD_TOP + 0.75, RAD_Z + 0.6 * room_side),
                   (x, RAD_TOP + 0.85, RAD_Z + 1.3 * room_side)]
            col = (255, 150, 60)
        P = [proj(cam, np.array(p)) for p in pts]
        ov.arrow(img, P, ph, col, 14, int(220 * (1 - 0.6 * ph)))

# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : canapé collé au radiateur, Roger grelotte."""
    p = (0.2, 0, -1.15); c = (0.6, 1.5, 2.2)
    items = salon(0.9) + sofa(-2.05)
    items += rog(pos=p, yaw=face(p, c, 0.1), shiver=0.8, armL=(0.35, 0.9), armR=(0.35, 0.9), elbowL=1.4, elbowR=1.4, brow=-0.7, mouth=talk(tv), t=tv)[0]
    cam = cam_lerp(((0.75, 1.55, 2.6), (0.75, 0.85, -1.8), 54), ((0.75, 1.5, 2.1), (0.75, 0.85, -1.8), 52), at(tv, 0, T_ROGER))
    def post(img, cam):
        x, y = proj(cam, RAD_C)
        ov.glow(img, x, y - 40, 200, (255, 90, 30), 0.45)
        if tv >= 1.2: ov.paste(img, ov.pill("IL TE VOLE TA CHALEUR", 50, HOT), W / 2, 1460, scale=ov.pop(tv - 1.2))
    return items, cam, env_r(heat=0.6, cold=0.4), post

def S2(tv):
    """Roger présente : 3 gestes."""
    p = (0.2, 0, -1.0); c = (0.6, 1.5, 2.2)
    items = salon(0.9) + sofa(-2.05)
    point = tv >= T_ROGER + 1.0
    items += rog(pos=p, yaw=face(p, c), armR=(0.3, 0.9) if point else (0.3, 0.1), elbowR=1.5 if point else 0.0, armL=(0.2, 0.1), brow=0.2, mouth=talk(tv), t=tv)[0]
    cam = cam_lerp(((0.3, 1.6, 1.4), (0.3, 1.15, -1.6), 48), ((0.3, 1.55, 0.8), (0.3, 1.15, -1.6), 46), at(tv, T_ROGER, T_EXPL))
    def post(img, cam):
        if tv >= T_ROGER + 1.0: ov.paste(img, ov.text_img("3 GESTES", 130, ov.YEL), W / 2, 330, scale=ov.pop(tv - T_ROGER - 1.0, 0.2))
        if tv >= T_ROGER + 1.6: ov.paste(img, ov.pill("0 € · 10 MINUTES", 52, ov.GREEN), W / 2, 1480, scale=ov.pop(tv - T_ROGER - 1.6))
    return items, cam, env_r(heat=0.6), post

def S3(tv):
    """Explication : l'air chaud tourne… sauf si le radiateur est caché."""
    blocked = tv >= K("caché") - 0.2
    items = salon(0.9) + (sofa(-2.05) if blocked else [])
    cam = cam_lerp(((2.6, 1.5, 0.6), (1.0, 0.7, -1.9), 48), ((2.4, 1.45, 0.3), (1.0, 0.75, -1.9), 46), at(tv, T_EXPL, T_UN))
    def post(img, cam):
        heat_arrows(img, cam, tv, T_EXPL + 0.2, blocked=1.0 if blocked else 0.0)
        if not blocked:
            ov.paste(img, ov.pill("L'AIR CHAUD MONTE ET TOURNE", 46, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_EXPL - 0.2))
        else:
            ov.paste(img, ov.pill("CACHÉ = CHALEUR COINCÉE", 50, HOT), W / 2, 300, scale=ov.pop(tv - K("caché") + 0.2))
            x, y = proj(cam, RAD_C); ov.paste(img, ov.cross_icon(60), x, y - 260, scale=ov.pop(tv - K("caché")))
    return items, cam, env_r(heat=0.7), post

def S4(tv):
    """1 · Dégage le devant : le canapé recule."""
    u = ease(at(tv, K("canapé", 2) - 0.2, K("Laisse")))
    zb = -2.05 + 1.1 * u
    p = (0.12, 0, -0.75 + 1.1 * u)
    items = salon(0.9) + sofa(zb)
    items += rog(pos=p, yaw=face(p, (RAD_X, 1, zb + 0.4)), armR=(0.3, 1.2), armL=(0.3, 1.2), lean=0.12, brow=0.0, mouth=talk(tv), t=tv)[0]
    cam = cam_lerp(((1.6, 3.0, 2.4), (0.75, 0.45, -1.2), 56), ((1.5, 2.9, 2.2), (0.75, 0.45, -1.15), 56), at(tv, T_UN, T_DEUX))
    def post(img, cam):
        ov.paste(img, ov.pill("1 · DÉGAGE LE DEVANT", 54, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_UN))
        if tv >= K("buffet") - 0.1:
            for k, lab in enumerate(("CANAPÉ", "BUFFET", "CACHE FERMÉ")):
                tt = K("buffet") - 0.6 + 0.6 * k
                if tv >= tt and tv < K("Laisse"): ov.paste(img, ov.pill(lab, 44, (30, 30, 40)), W / 2, 1420 + 95 * k, scale=ov.pop(tv - tt))
        if tv >= K("Laisse"):
            heat_arrows(img, cam, tv, K("Laisse"))
            a = proj(cam, np.array((RAD_X + 1.0, 0.05, RAD_Z + 0.1))); b = proj(cam, np.array((RAD_X + 1.0, 0.05, zb)))
            ov.arrow(img, [a, b], 1.0, ov.YEL, 12); ov.arrow(img, [b, a], 1.0, ov.YEL, 12)
    return items, cam, env_r(heat=0.7), post

def S5(tv):
    """2 · Ne le couvre jamais : le linge s'envole."""
    t_off = K("perdue") + 0.2
    u = 1.0 - ease(at(tv, t_off, t_off + 0.6))
    p = (2.2, 0, -1.3); c = (0.9, 1.5, 2.2)
    items = salon(0.9) + laundry(u)
    items += rog(pos=p, yaw=face(p, c, -0.2), armL=(0.3, 0.9), elbowL=1.5, armR=(0.2, 0.1), brow=-0.3 if u > 0.5 else 0.3, mouth=talk(tv), t=tv)[0]
    cam = cam_lerp(((1.4, 1.35, 0.9), (1.35, 0.6, -2.1), 46), ((1.4, 1.3, 0.5), (1.35, 0.6, -2.1), 44), at(tv, T_DEUX, T_RID))
    def post(img, cam):
        ov.paste(img, ov.pill("2 · NE LE COUVRE JAMAIS", 52, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_DEUX))
        x, y = proj(cam, RAD_C)
        if K("Le") - 0.1 <= tv < t_off + 0.6:
            ov.paste(img, ov.pill("LINGE = CHALEUR PERDUE", 48, HOT), W / 2, 1450, scale=ov.pop(tv - K("Le") + 0.1))
        if tv >= K("l'humidité") - 0.1:
            ov.paste(img, ov.pill("+ HUMIDITÉ", 48, BLUE), W / 2, 1560, scale=ov.pop(tv - K("l'humidité") + 0.1))
        if tv >= t_off + 0.6: heat_arrows(img, cam, tv, t_off + 0.6)
    return items, cam, env_r(heat=0.7), post

def S6(tv):
    """Rideaux : trop longs puis raccourcis au-dessus du radiateur."""
    t_cut = K("raccourcis-les")
    L = lerp(1.76, 0.98, ease(at(tv, t_cut, t_cut + 0.8)))
    items = salon(0.9) + curtains(L)
    cam = cam_lerp(((1.0, 1.4, 1.5), (1.2, 0.95, -2.1), 50), ((1.05, 1.35, 1.1), (1.2, 0.95, -2.1), 50), at(tv, T_RID, T_TROIS))
    def post(img, cam):
        ov.paste(img, ov.pill("RIDEAUX TROP LONGS ?", 52, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_RID))
        if tv >= t_cut: ov.paste(img, ov.pill("✂ AU-DESSUS DU RADIATEUR", 48, ov.GREEN), W / 2, 1450, scale=ov.pop(tv - t_cut))
        t_fen = K("fenêtre") - 0.6
        if tv >= K("Sinon"):
            x, y = proj(cam, np.array((RAD_X, RAD_TOP + 0.6, RAD_Z)))
            ov.paste(img, ov.pill("SINON → CONTRE LA VITRE", 46, HOT), W / 2, 1560, scale=ov.pop(tv - K("Sinon")))
        if tv >= t_cut + 0.8: heat_arrows(img, cam, tv, t_cut + 0.8)
    return items, cam, env_r(heat=0.6), post

def S7(tv):
    """3 · Dépoussière-le : brosse qui passe, poussière qui disparaît."""
    t0 = K("brosse") - 0.3; t1 = t0 + 2.4
    u = ease(at(tv, t0, t1))
    items = salon(0.2) + dust(1.0 - u)
    if t0 - 0.3 <= tv < t1 + 0.4: items += brush(RAD_X - 0.45 + 0.9 * (0.5 - 0.5 * math.cos(tv * 6.0)) if tv < t1 else RAD_X + 0.45)
    cam = cam_lerp(((1.55, 1.15, -0.9), (1.2, 0.5, -2.2), 44), ((1.5, 1.05, -1.1), (1.2, 0.5, -2.2), 40), at(tv, T_TROIS, T_BONUS))
    def post(img, cam):
        ov.paste(img, ov.pill("3 · DÉPOUSSIÈRE-LE", 54, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_TROIS))
        x, y = proj(cam, RAD_C)
        if K("poussière") - 0.1 <= tv < t0: ov.ring(img, x, y - 60, 330, 170, at(tv, K("poussière"), K("poussière") + 0.5), ov.YEL, 12)
        if tv >= K("éteint") - 0.1: ov.paste(img, ov.pill("RADIATEUR ÉTEINT ET FROID", 46, BLUE), W / 2, 1460, scale=ov.pop(tv - K("éteint") + 0.1))
        if tv >= t1: ov.paste(img, ov.check_icon(60), x, y - 280, scale=ov.pop(tv - t1))
    return items, cam, env_r(heat=0.1), post

def S8(tv):
    """Bonus : panneau réflecteur derrière, sur mur extérieur."""
    u = ease(at(tv, K("panneau") - 0.2, K("panneau") + 0.6))
    items = salon(0.9) + reflector(u)
    cam = cam_lerp(((1.75, 1.5, 0.9), (1.2, 0.55, -2.25), 42), ((1.65, 1.45, 0.5), (1.2, 0.55, -2.25), 42), at(tv, T_BONUS, T_RIEN))
    def post(img, cam):
        ov.paste(img, ov.pill("BONUS", 60, ov.GREEN), W / 2, 300, scale=ov.pop(tv - T_BONUS))
        if tv >= K("mur") - 0.1: ov.paste(img, ov.pill("MUR EXTÉRIEUR", 48, BLUE), W / 2, 1430, scale=ov.pop(tv - K("mur") + 0.1))
        if tv >= K("panneau") - 0.1: ov.paste(img, ov.pill("PANNEAU RÉFLECTEUR", 48, (30, 30, 40)), W / 2, 1540, scale=ov.pop(tv - K("panneau") + 0.1))
        if tv >= K("renvoie"):
            for k in range(3):
                ph = ((tv - K("renvoie")) * 0.7 + k / 3) % 1.0
                xx = RAD_X - 0.3 + 0.3 * k
                P = [proj(cam, np.array(q)) for q in ((xx, RAD_Y + 0.3, -2.26), (xx, RAD_Y + 0.35, -2.0), (xx, RAD_Y + 0.4, -1.5))]
                ov.arrow(img, P, ph, (255, 150, 60), 14, int(230 * (1 - 0.6 * ph)))
    return items, cam, env_r(heat=0.7), post

def S9(tv):
    """Règle de l'ADEME, Roger content, question finale."""
    p = (0.15, 0, -1.2); c = (0.6, 1.5, 2.2)
    up = 0.3 + 2.1 * at(tv, K("gratuit") - 0.2, K("gratuit") + 0.2)
    items = salon(0.9) + sofa(-0.95)
    items += rog(pos=p, yaw=face(p, c, 0.15), armR=(up, 0.1), armL=(up, 0.1), brow=0.2, mouth=max(talk(tv), 0.3), blush=1.0, t=tv)[0]
    cam = cam_lerp(((0.75, 1.6, 2.4), (0.75, 0.95, -1.7), 54), ((0.7, 1.6, 1.9), (0.7, 1.0, -1.7), 52), at(tv, T_RIEN, VEND + TAIL))
    def post(img, cam):
        if tv < CTA[2]:
            if tv >= T_RIEN: ov.paste(img, ov.pill("RIEN DEVANT LES RADIATEURS", 48, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_RIEN))
            if tv >= K("l'ADEME") - 0.1: ov.paste(img, ov.pill("RÈGLE DE L'ADEME", 46, BLUE), W / 2, 410, scale=ov.pop(tv - K("l'ADEME") + 0.1))
            if tv >= K("gratuit") - 0.1: ov.paste(img, ov.text_img("0 €", 140, ov.GREEN), W / 2, 1470, scale=ov.pop(tv - K("gratuit") + 0.1, 0.2))
        heat_arrows(img, cam, tv, T_RIEN)
    return items, cam, env_r(heat=0.8), post

SHOTS = [(T_ROGER, S1), (T_EXPL, S2), (T_UN, S3), (T_DEUX, S4), (T_RID, S5), (T_TROIS, S6), (T_BONUS, S7), (T_RIEN, S8), (99, S9)]

def sfx(P):
    P(aud.thud(0.3, 110), 0.05, 0.4); P(aud.pop(), 1.2, 0.5)
    P(aud.riser(1.0), T_ROGER + 0.1, 0.3); P(aud.ding(), T_ROGER + 1.0, 0.6); P(aud.pop(), T_ROGER + 1.6, 0.4)
    P(aud.wind(1.4), T_EXPL + 0.2, 0.3); P(aud.thud(0.3, 120), K("caché"), 0.6)
    P(aud.pop(), T_UN, 0.5)
    for k in range(3): P(aud.pop(), K("buffet") - 0.6 + 0.6 * k, 0.4)
    P(aud.creak(), K("canapé", 2), 0.5); P(aud.ding(), K("cinquantaine"), 0.5)
    P(aud.pop(), T_DEUX, 0.5); P(aud.pop(), K("Le"), 0.4); P(aud.whoosh(0.6), K("perdue") + 0.2, 0.6); P(aud.pop(), K("l'humidité"), 0.4)
    P(aud.pop(), T_RID, 0.5); P(aud.chop(0.4), K("raccourcis-les"), 0.5); P(aud.pop(), K("Sinon"), 0.4)
    P(aud.pop(), T_TROIS, 0.5)
    t0 = K("brosse") - 0.3
    P(aud.hiss(2.4) if hasattr(aud, 'hiss') else aud.noise(2.4) * 0.05, t0, 0.2); P(aud.ding(), t0 + 2.4, 0.5); P(aud.pop(), K("éteint"), 0.4)
    P(aud.pop(), T_BONUS, 0.5); P(aud.pop(), K("mur"), 0.4); P(aud.plink(), K("panneau"), 0.6)
    P(aud.pop(), T_RIEN, 0.5); P(aud.pop(), K("l'ADEME"), 0.4); P(aud.ding(), K("gratuit"), 0.7)
    P(aud.pop(), CTA[2], 0.5); P(aud.pop(), CTA[2] + 0.3, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_canape')
