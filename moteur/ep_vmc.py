"""Épisode : « La grille de ta salle de bain est toute grise ? » — nettoyer les bouches de VMC et les entrées d'air."""
from epcore import *
from set_bed import outside, bedroom, sashes, env_bed, GRILLE
from w_vmc import WORDS, VEND, M

OFF, TAIL = 0.3, 2.8

def K(word, n=1):
    """Début du n-ième mot `word` (sans ponctuation, casse respectée)."""
    c = 0
    for w, s, e in WORDS:
        if w.strip(',.…:;?!') == word:
            c += 1
            if c == n: return s
    raise KeyError(word)

MERGE = [(("trois", "à", "six", "mois,"), "3 À 6 MOIS"), (("trois", "gestes."), "3 GESTES")]
HL = {"GRILLE", "GRISE", "ÉTOUFFE", "L'HUMIDITÉ", "ROGER", "3 GESTES", "VMC", "HUMIDE", "ENCRASSÉE", "MOISISSURE", "BUÉE", "ODEURS", "NOIRCISSENT", "UN", "COUPE", "DÉMONTE",
      "DEUX", "LAVE-LA", "SAVONNEUSE", "SÈCHE", "ATTENTION", "CAPTEUR", "SEC", "TROIS", "REMONTE-LA", "MARCHE", "FENÊTRES", "D'AIR", "JAMAIS",
      "SCOTCH", "3 À 6 MOIS", "SAIN", "FOIS ?"}
SUBS = build_subs(WORDS, MERGE)

T_ROGER = K("Roger"); T_EXPL = K("Cette"); T_UN = K("Un"); T_DEUX = K("Deux"); T_ATT = K("Attention"); T_TROIS = K("Trois")
T_ENT = K("fentes"); T_FAIS = K("Fais")
T_CTA = [w[1] for w in WORDS if w[0] == 'Et'][-1]
HOOK = ("GRILLE TOUTE GRISE ?", "TA VMC ÉTOUFFE", T_ROGER)
CTA = ("ET TOI, TA GRILLE DE VMC,", "NETTOYÉE QUAND ?", T_CTA)

BLUE = (40, 120, 230); HOT = (232, 64, 52); GREY = (110, 110, 110)
VB = np.array((-0.25, 2.2, -2.3))          # bouche de VMC (centre), au mur du fond, près du plafond
SINK = np.array((1.0, 0.86, -2.0))

def face(p, c, extra=0.0): return math.atan2(c[0] - p[0], c[2] - p[2]) + extra

def talk(tv):
    for w, s, e in WORDS:
        if s <= tv < e: return 0.25 + 0.25 * abs(math.sin(tv * 22))
    return 0.08

# ---------------------------------------------------------------- salle de bain
_C = {}
def bathroom():
    if 'b' in _C: return _C['b']
    kw = dict(cast=False, layer=1)
    fl = quad_grid(-3.2, 3.2, -2.3, 3.5, 20, 18, hexc('D9DDE0'), layer=0, cast=False)
    c = fl.V[fl.F].mean(1); chk = ((np.floor((c[:, 0] + 3.2) / 0.32) + np.floor((c[:, 2] + 2.3) / 0.32)) % 2 == 0)
    fl.C = np.where(chk[:, None], hexc('E9ECEE'), hexc('8FA4B3')); fl.bias = 5.0
    wall = box(6.4, 4.5, 0.1, hexc('BCD3DF'), cull=False, **kw).xf(T(0, 0, -2.35))
    left = box(0.1, 4.5, 5.8, hexc('AFC8D6'), cull=False, **kw).xf(T(-3.2, 0, 0.6))
    tiles = []
    for i in range(32):
        for j in range(8):
            col = hexc('FFFFFF') if (i + j) % 2 else hexc('EEF5F8')
            tiles.append(box(0.19, 0.14, 0.01, col, base=False).xf(T(-3.1 + i * 0.2, 0.08 + j * 0.15, -2.295)))
    tiles = merge(tiles, **kw)
    tub = merge([box(1.8, 0.56, 0.8, hexc('FAFAFA')).xf(T(-2.2, 0, -1.9)), box(1.6, 0.02, 0.6, hexc('A9D4EA'), emit=0.2).xf(T(-2.2, 0.55, -1.9)),
                 cylinder(0.02, 0.3, 7, hexc('C0C0C0')).xf(T(-2.9, 0.55, -2.25)), box(0.04, 0.04, 0.2, hexc('C0C0C0')).xf(T(-2.9, 0.85, -2.15))])
    cab = merge([box(0.9, 0.78, 0.5, hexc('B98557')).xf(T(SINK[0], 0, -2.05)), box(0.96, 0.08, 0.56, hexc('FAFAFA')).xf(T(SINK[0], 0.78, -2.05)),
                 box(0.5, 0.02, 0.32, hexc('BFD7E3')).xf(T(SINK[0], 0.861, -2.02)),
                 cylinder(0.015, 0.2, 7, hexc('C0C0C0')).xf(T(SINK[0], 0.86, -2.24)), box(0.03, 0.03, 0.12, hexc('C0C0C0')).xf(T(SINK[0], 1.04, -2.18))])
    mirror = merge([box(0.8, 0.9, 0.02, hexc('FAFAFA')).xf(T(SINK[0], 1.2, -2.29)), box(0.72, 0.82, 0.02, hexc('B8D2E0'), emit=0.45).xf(T(SINK[0], 1.24, -2.27))], **kw)
    towel = merge([box(0.5, 0.03, 0.05, hexc('C0C0C0')).xf(T(2.2, 1.2, -2.27)), box(0.42, 0.6, 0.03, hexc('F2A65A')).xf(T(2.2, 0.62, -2.25))])
    st = [(fl, np.eye(4)), (wall, np.eye(4)), (left, np.eye(4)), (tiles, np.eye(4)), (tub, np.eye(4)), (cab, np.eye(4)), (mirror, np.eye(4)), (towel, np.eye(4))]
    _C['b'] = st; return st

def bouche_mesh(dirt, sensor=False):
    k = ('bm', round(dirt, 2), sensor)
    if k in _C: return _C[k]
    w = lerp(hexc('F7F7F7'), hexc('8A8780'), dirt); w2 = lerp(hexc('D8D8D8'), hexc('5E5B55'), dirt)
    parts = [cylinder(0.16, 0.03, 18, w), cylinder(0.12, 0.034, 18, w2), cylinder(0.09, 0.036, 16, w), cylinder(0.055, 0.04, 14, w2 * 1.05),
             cylinder(0.035, 0.045, 12, w)]
    if sensor: parts.append(box(0.05, 0.02, 0.03, hexc('2E6FD8'), base=False).xf(T(0.0, 0.05, 0.1)))
    if dirt > 0.1:
        rng = np.random.default_rng(4)
        for i in range(int(22 * dirt)):
            a = rng.uniform(0, 6.28); r = rng.uniform(0.04, 0.15)
            parts.append(sphere(0.012, 5, 4, hexc('6E6B66')).xf(ch(T(r * math.cos(a), 0.045, r * math.sin(a)), S(1.4, 0.5, 1.4))))
    m = merge(parts); _C[k] = m; return m

def bouche(dirt, pos=VB, extra=np.eye(4), sensor=False):
    """Bouche plaquée au mur (axe vers +z)."""
    return [(bouche_mesh(dirt, sensor), ch(T(*pos), extra, Rx(PI / 2), S(1.5)))]

def mold(u):
    if u <= 0.02: return []
    rng = np.random.default_rng(8); parts = []
    for i in range(30):
        a = rng.uniform(0, 6.28); r = rng.uniform(0.32, 0.7); x = VB[0] + r * math.cos(a); y = VB[1] + 0.15 + 0.6 * abs(r * math.sin(a))
        parts.append(sphere(0.03 * u * rng.uniform(0.6, 1.4), 5, 4, hexc('2F3A2E')).xf(ch(T(x, y, -2.29), S(1, 1, 0.2))))
    return [(merge(parts), np.eye(4))]

def env_b(dim=0.0):
    return dict(bg=(0.1, 0.1, 0.12), sun=(0.3, 0.8, 0.55), sun_col=np.array((0.62, 0.64, 0.68)) * (1 - 0.3 * dim),
                sky_amb=np.array((0.56, 0.6, 0.66)) * (1 - 0.3 * dim), gnd_amb=(0.36, 0.36, 0.38),
                points=[((0.0, 2.6, -0.5), (1.0, 0.95, 0.85), 0.5, 2.5)], shadow=0.3, shadow_col=(0.12, 0.1, 0.14), shadow_box=(-3.15, 3.2, -2.3, 3.5))

def flow(img, cam, tv, t0, strength=1.0, n=4):
    """Flèches d'air humide aspiré par la bouche."""
    if tv < t0: return
    tgt = np.array(proj(cam, VB))
    for k in range(n):
        ph = ((tv - t0) * (0.35 + 0.35 * strength) + k / n) % 1.0
        a = 2 * PI * k / n + 0.6
        src = tgt + np.array((320 * math.cos(a), 360 + 200 * math.sin(a)))
        pts = [src, lerp(src, tgt, 0.5) + np.array((40 * math.sin(a), 0)), lerp(src, tgt, 0.85 * strength + 0.1)]
        ov.arrow(img, pts, ph, (40, 110, 220), 16, int(220 * (1 - 0.6 * ph) * (0.4 + 0.6 * strength)))

# ---------------------------------------------------------------- plans
def S1(tv):
    p = (0.55, 0, -1.2); c = (0.2, 1.5, 2.0)
    items = bathroom() + bouche(1.0) + mold(0.7)
    items += rog(pos=p, yaw=face(p, c, -0.5), armL=(0.3, 2.4), elbowL=0.6, armR=(0.2, 0.1), brow=-0.7, nod=-0.25, mouth=talk(tv), t=tv)[0]
    cam = cam_lerp(((0.25, 1.2, 1.5), (0.15, 1.65, -2.2), 56), ((0.2, 1.25, 1.0), (0.1, 1.7, -2.2), 54), at(tv, 0, T_ROGER))
    def post(img, cam):
        x, y = proj(cam, VB)
        ov.ring(img, x, y, 120, 120, at(tv, 0.5, 1.0), ov.RED, 12)
        if tv >= 1.3: ov.paste(img, ov.pill("L'HUMIDITÉ RESTE", 48, BLUE), W / 2, 1470, scale=ov.pop(tv - 1.3))
    return items, cam, env_b(0.2), post

def S2(tv):
    p = (-0.1, 0, -1.0); c = (0.1, 1.5, 2.0)
    point = tv >= T_ROGER + 1.2
    items = bathroom() + bouche(1.0) + mold(0.7)
    items += rog(pos=p, yaw=face(p, c), armR=(0.3, 0.9) if point else (0.3, 0.1), elbowR=1.5 if point else 0.0, armL=(0.2, 0.1), brow=0.2, mouth=talk(tv), t=tv)[0]
    cam = cam_lerp(((0.0, 1.6, 1.3), (-0.05, 1.2, -1.6), 48), ((0.0, 1.55, 0.7), (-0.05, 1.2, -1.6), 46), at(tv, T_ROGER, T_EXPL))
    def post(img, cam):
        if tv >= T_ROGER + 1.2: ov.paste(img, ov.text_img("3 GESTES", 130, ov.YEL), W / 2, 330, scale=ov.pop(tv - T_ROGER - 1.2, 0.2))
        if tv >= T_ROGER + 1.8: ov.paste(img, ov.pill("15 MINUTES · 0 €", 52, ov.GREEN), W / 2, 1480, scale=ov.pop(tv - T_ROGER - 1.8))
    return items, cam, env_b(), post

def S3(tv):
    t_enc = K("Encrassée")
    dirty = tv >= t_enc - 0.2
    items = bathroom() + bouche(1.0 if dirty else 0.0) + mold(at(tv, K("moisissure") - 0.3, K("moisissure") + 0.8))
    cam = cam_lerp(((0.1, 1.45, 0.3), (-0.25, 2.1, -2.3), 50), ((0.0, 1.5, -0.1), (-0.25, 2.15, -2.3), 50), at(tv, T_EXPL, T_UN))
    def post(img, cam):
        flow(img, cam, tv, T_EXPL + 0.2, 0.35 if dirty else 1.0)
        if not dirty:
            ov.paste(img, ov.pill("BOUCHE DE VMC", 54, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_EXPL))
            for k, lab in enumerate(("SALLE DE BAIN", "CUISINE", "WC")):
                tt = K("salle", 2) + 0.45 * k
                if tv >= tt: ov.paste(img, ov.pill(lab, 44, BLUE), W / 2, 1430 + 95 * k, scale=ov.pop(tv - tt))
        else:
            ov.paste(img, ov.pill("ENCRASSÉE = ASPIRE MOINS", 50, HOT), W / 2, 300, scale=ov.pop(tv - t_enc + 0.2))
            if tv >= K("moisissure") - 0.1: ov.paste(img, ov.pill("MOISISSURE", 52, (60, 110, 70)), W / 2, 1450, scale=ov.pop(tv - K("moisissure") + 0.1))
            labs = ("BUÉE", "ODEURS", "MURS NOIRS"); n = sum(tv >= K("Résultat") + 0.5 + 0.7 * k for k in range(3))
            if n: ov.paste(img, ov.pill(" · ".join(labs[:n]), 46, (30, 30, 40)), W / 2, 1560, scale=ov.pop(tv - K("Résultat") - 0.5 - 0.7 * (n - 1), 0.1))
    return items, cam, env_b(0.15), post

def S4(tv):
    t_dem = K("démonte"); u = ease(at(tv, t_dem, t_dem + 1.0))
    p = (0.3, 0, -1.7); c = (-0.6, 1.5, 2.0)
    pos = VB + np.array((0, -0.5 * u, 0.45 * u))
    items = bathroom() + bouche(1.0, pos=pos, extra=Rx(-0.6 * u))
    up = 2.6 if tv >= t_dem - 0.3 else 0.3
    items += rog(pos=p, yaw=face(p, c, 0.0), armR=(0.3, up), armL=(0.3, up), elbowR=0.3, elbowL=0.3, brow=0.1, mouth=talk(tv), t=tv)[0]
    cam = cam_lerp(((0.6, 1.5, 1.4), (-0.2, 1.6, -2.0), 52), ((0.5, 1.5, 1.0), (-0.2, 1.65, -2.0), 50), at(tv, T_UN, T_DEUX))
    def post(img, cam):
        ov.paste(img, ov.pill("1 · COUPE LA VMC", 54, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_UN))
        if tv < t_dem: ov.paste(img, ov.pill("OFF", 70, (30, 30, 40)), W / 2, 1480, scale=ov.pop(tv - T_UN - 0.4))
        else:
            ov.paste(img, ov.pill("PUIS DÉMONTE LA BOUCHE", 48, (30, 30, 40)), W / 2, 1450, scale=ov.pop(tv - t_dem))
            if tv >= K("tirant") - 0.1: ov.paste(img, ov.pill("ON TIRE OU ON TOURNE", 46, BLUE), W / 2, 1560, scale=ov.pop(tv - K("tirant") + 0.1))
    return items, cam, env_b(), post

def S5(tv):
    t_r = K("rince"); u = ease(at(tv, T_DEUX + 0.6, t_r + 0.6))
    pos = SINK + np.array((0, 0.05, 0.0))
    items = bathroom() + [(bouche_mesh(1.0 - u), ch(T(*pos), S(1.3)))]
    items += smoke(tv, T_DEUX + 0.4, T_ATT, pos + np.array((0, 0.1, 0)), 6, 1.2, (0, 0.18, 0.05), 0.12, 0.012, 0.03, (0.95, 0.97, 1.0), (0.85, 0.9, 1.0), 21)
    if tv < t_r + 0.6: items += drops(tv, T_DEUX, t_r + 0.6, [(SINK[0], 1.02, -2.12)], 0.06, 5, floor=0.87)
    cam = cam_lerp(((1.0, 1.75, -0.95), (1.0, 0.85, -2.02), 46), ((1.0, 1.65, -1.15), (1.0, 0.86, -2.02), 42), at(tv, T_DEUX, T_ATT))
    def post(img, cam):
        ov.paste(img, ov.pill("2 · EAU TIÈDE + SAVON", 54, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_DEUX))
        if tv >= t_r - 0.1: ov.paste(img, ov.pill("RINCE · LAISSE SÉCHER", 48, BLUE), W / 2, 1460, scale=ov.pop(tv - t_r + 0.1))
        if tv >= t_r + 0.7: x, y = proj(cam, pos); ov.paste(img, ov.check_icon(60), x + 200, y - 200, scale=ov.pop(tv - t_r - 0.7))
    return items, cam, env_b(), post

def S6(tv):
    t_sec = K("sec")
    pos = SINK + np.array((0, 0.05, 0.0))
    items = bathroom() + [(bouche_mesh(0.0, True), ch(T(*pos), S(1.3)))]
    cam = cam_lerp(((1.0, 1.75, -0.95), (1.0, 0.88, -2.02), 44), ((1.0, 1.7, -1.1), (1.0, 0.88, -2.02), 42), at(tv, T_ATT, T_TROIS))
    def post(img, cam):
        ov.paste(img, ov.pill("ATTENTION", 58, HOT), W / 2, 300, scale=ov.pop(tv - T_ATT))
        x, y = proj(cam, pos + np.array((0, 0.05, 0.1)))
        if tv >= K("capteur") - 0.1:
            ov.ring(img, x, y, 90, 70, at(tv, K("capteur"), K("capteur") + 0.4), ov.YEL, 10)
            ov.paste(img, ov.pill("CAPTEUR D'HUMIDITÉ ?", 48, BLUE), W / 2, 1430, scale=ov.pop(tv - K("capteur") + 0.1))
        if tv >= t_sec - 0.1:
            ov.paste(img, ov.pill("PAS D'EAU : BROSSE À SEC", 48, ov.GREEN), W / 2, 1545, scale=ov.pop(tv - t_sec + 0.1))
    return items, cam, env_b(), post

def S7(tv):
    p = (0.5, 0, -1.2); c = (0.2, 1.5, 2.0)
    items = bathroom() + bouche(0.0)
    items += rog(pos=p, yaw=face(p, c, -0.4), armL=(0.3, 2.4), elbowL=0.6, armR=(0.2, 0.1), brow=0.2, mouth=talk(tv), blush=0.6, t=tv)[0]
    cam = cam_lerp(((0.25, 1.2, 1.5), (0.15, 1.65, -2.2), 56), ((0.2, 1.25, 1.0), (0.1, 1.7, -2.2), 54), at(tv, T_TROIS, T_ENT))
    def post(img, cam):
        ov.paste(img, ov.pill("3 · REMONTE ET RALLUME", 52, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_TROIS))
        if tv >= K("marche") - 0.1:
            flow(img, cam, tv, K("marche"), 1.0)
            ov.paste(img, ov.pill("ON", 70, ov.GREEN), W / 2, 1480, scale=ov.pop(tv - K("marche") + 0.1))
    return items, cam, env_b(), post

def S8(tv):
    items = list(outside()) + list(bedroom()) + sashes(0.0)
    t_tape = K("bouche", 4); t_x = K("scotch")
    if tv >= t_tape:
        items.append((box(0.72, 0.09, 0.01, hexc('D9C27A'), base=False), T(GRILLE[0], GRILLE[1] - 0.045, GRILLE[2] + 0.02)))
    cam = cam_lerp(((0.75, 1.75, -0.6), (0.6, 1.95, -2.3), 46), ((0.72, 1.8, -0.9), (0.6, 1.95, -2.3), 42), at(tv, T_ENT, T_FAIS))
    def post(img, cam):
        x, y = proj(cam, np.array(GRILLE))
        ov.paste(img, ov.pill("ENTRÉES D'AIR", 56, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_ENT))
        if tv < t_tape: ov.ring(img, x, y - 20, 300, 80, at(tv, T_ENT + 0.2, T_ENT + 0.7), ov.YEL, 10)
        if K("d'aspirateur") - 0.1 <= tv < t_tape: ov.paste(img, ov.pill("UN COUP D'ASPIRATEUR", 48, BLUE), W / 2, 1460, scale=ov.pop(tv - K("d'aspirateur") + 0.1))
        if tv >= t_tape:
            ov.paste(img, ov.pill("NE JAMAIS LES BOUCHER", 52, HOT), W / 2, 1460, scale=ov.pop(tv - t_tape))
            if tv >= t_x - 0.1: ov.paste(img, ov.cross_icon(70), x, y - 20, scale=ov.pop(tv - t_x + 0.1))
    return items, cam, env_bed(), post

def S9(tv):
    p = (-0.1, 0, -1.1); c = (0.2, 1.5, 2.0)
    up = 0.3 + 2.1 * at(tv, K("sain") - 0.3, K("sain") + 0.1)
    items = bathroom() + bouche(0.0)
    items += rog(pos=p, yaw=face(p, c, 0.1), armR=(up, 0.1), armL=(up, 0.1), brow=0.2, mouth=max(talk(tv), 0.3), blush=1.0, t=tv)[0]
    cam = cam_lerp(((0.1, 1.6, 1.6), (0.0, 1.15, -1.8), 52), ((0.1, 1.55, 1.1), (0.0, 1.2, -1.8), 50), at(tv, T_FAIS, VEND + TAIL))
    def post(img, cam):
        if tv < CTA[2]:
            ov.paste(img, ov.pill("TOUS LES 3 À 6 MOIS", 54, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_FAIS))
            if tv >= K("sain") - 0.1: ov.paste(img, ov.pill("AIR SAIN", 54, ov.GREEN), W / 2, 1470, scale=ov.pop(tv - K("sain") + 0.1))
    return items, cam, env_b(), post

SHOTS = [(T_ROGER, S1), (T_EXPL, S2), (T_UN, S3), (T_DEUX, S4), (T_ATT, S5), (T_TROIS, S6), (T_ENT, S7), (T_FAIS, S8), (99, S9)]

def sfx(P):
    P(aud.thud(0.3, 110), 0.05, 0.4); P(aud.pop(), 0.5, 0.4); P(aud.pop(), 1.3, 0.4)
    P(aud.riser(1.0), T_ROGER + 0.2, 0.3); P(aud.ding(), T_ROGER + 1.2, 0.6); P(aud.pop(), T_ROGER + 1.8, 0.4)
    P(aud.wind(1.6), T_EXPL + 0.2, 0.35)
    for k in range(3): P(aud.pop(), K("salle", 2) + 0.45 * k, 0.4)
    P(aud.thud(0.3, 120), K("Encrassée"), 0.6); P(aud.pop(), K("moisissure"), 0.4)
    for k in range(3): P(aud.pop(), K("Résultat") + 0.5 + 0.7 * k, 0.4)
    P(aud.pop(), T_UN, 0.5); P(aud.clunk(), T_UN + 0.4, 0.6); P(aud.creak(), K("démonte"), 0.5); P(aud.pop(), K("tirant"), 0.4)
    P(aud.pop(), T_DEUX, 0.5); P(aud.rainnoise(2.5), T_DEUX + 0.3, 0.25); P(aud.pop(), K("rince"), 0.4); P(aud.ding(), K("rince") + 0.7, 0.5)
    P(aud.pop(), T_ATT, 0.5); P(aud.beep(0.1, 1800), K("capteur"), 0.5); P(aud.pop(), K("sec"), 0.4)
    P(aud.pop(), T_TROIS, 0.5); P(aud.clunk(), K("marche"), 0.5); P(aud.wind(1.5), K("marche") + 0.1, 0.3)
    P(aud.pop(), T_ENT, 0.5); P(aud.hiss(1.2), K("d'aspirateur"), 0.3); P(aud.pop(), K("bouche", 4), 0.5); P(aud.thud(0.3, 120), K("scotch"), 0.6)
    P(aud.pop(), T_FAIS, 0.5); P(aud.ding(), K("sain"), 0.7)
    P(aud.pop(), CTA[2], 0.5); P(aud.pop(), CTA[2] + 0.3, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_vmc')
