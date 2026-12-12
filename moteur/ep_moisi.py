"""Épisode : « Des taches noires derrière ton armoire ? » — moisissure : nettoyer protégé (gants, masque, fenêtre ouverte ; vinaigre blanc
coupé d'eau, laisser agir, chiffon à peine humide ; très étendu ou mur mouillé → professionnel) ; décoller les meubles des murs froids
(5 à 10 cm) ; humidité entre 40 et 60 % (hygromètre), aérer 10 min par jour, pas de linge qui sèche dans la chambre ; pont thermique.
Sources : sante.fr (limiter l'humidité), ARS / DREAL (brochures moisissures), Qualitel, ADEME (40-60 %)."""
from epcore import *
from set_bed import outside, bedroom, sashes, env_bed, hygrometer, bottle, TABLE, ZW
from w_moisi import WORDS, VEND, M
from kit import make_K, make_talk, face, card

OFF, TAIL = 0.3, 3.0
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("Trois", "gestes"), "3 GESTES"), (("une", "heure,"), "1 HEURE"), (("cinq", "à", "dix", "centimètres"), "5 À 10 CM"),
         (("quarante", "et", "soixante", "pour", "cent."), "40 À 60 %"), (("dix", "minutes"), "10 MINUTES"), (("pont", "thermique:"), "PONT THERMIQUE")]
HL = {"ROGER !", "TACHES", "NOIRES", "ARMOIRE ?", "MOISISSURE", "REVIENT", "ROGER", "3 GESTES", "UN", "PROTÉGÉ", "GANTS", "MASQUE", "OUVERTE", "VINAIGRE",
      "1 HEURE", "HUMIDE", "ÉTENDU", "MOUILLÉ", "PROFESSIONNEL", "DEUX", "DÉCOLLE", "FROID", "5 À 10 CM", "TROIS", "SURVEILLE", "HYGROMÈTRE",
      "40 À 60 %", "AÈRE", "10 MINUTES", "LINGE", "PONT THERMIQUE", "ISOLATION", "MEUBLE ?"}
SUBS = build_subs(WORDS, MERGE)

ETS = [w[1] for w in WORDS if w[0] == 'Et']
T_SALUT = K("Salut"); T_UN = K("Un"); T_DEUX = K("Deux"); T_TROIS = K("Trois", 2); T_PONT = K("Si", 2); T_CTA = ETS[-1]
HOOK = ("TACHES NOIRES DERRIÈRE", "TON ARMOIRE ?", T_SALUT)
CTA = ("ET TOI, DU MOISI", "DERRIÈRE UN MEUBLE ?", T_CTA)

BLUE = (40, 120, 230); HOT = (232, 64, 52); DARK = (30, 30, 40); GRN = (40, 160, 80)
ARM = np.array((2.2, 0.0, -2.02))          # armoire collée au mur (dos à -2.29)
ARM_OUT = np.array((3.35, 0.0, -1.75))     # tirée sur le côté pour montrer le mur
WALLZ = ZW + 0.05
SPOT_C = np.array((2.2, 1.0, WALLZ))

_C = {}
def _parts():
    if _C: return _C
    wd = hexc('C49A6C'); wd2 = hexc('A97F55')
    _C['arm'] = merge([box(1.0, 2.0, 0.55, wd), box(0.48, 1.86, 0.01, wd2).xf(T(-0.25, 0.08, 0.276)), box(0.48, 1.86, 0.01, wd2).xf(T(0.25, 0.08, 0.276)),
                       box(0.03, 0.18, 0.03, hexc('3A3A3A')).xf(T(-0.04, 0.95, 0.29)), box(0.03, 0.18, 0.03, hexc('3A3A3A')).xf(T(0.04, 0.95, 0.29)),
                       box(1.04, 0.06, 0.58, wd2).xf(T(0, 2.0, 0))])
    rng = np.random.default_rng(21); spots = []
    for k in range(34):
        x = 2.2 + rng.normal(0, 0.28); y = 1.0 + rng.normal(0, 0.45); r = rng.uniform(0.03, 0.1)
        if y < 0.2 or y > 1.95: continue
        spots.append((sphere(1, 7, 5, lerp(hexc('222C22'), hexc('46523A'), rng.uniform()), cast=False), x, y, r, rng.uniform()))
    _C['spots'] = spots
    _C['bottle'] = bottle(); _C['hyg'] = hygrometer()
    _C['mist'] = sphere(1, 6, 5, hexc('DDEFFF'), emit=0.6, cast=False)
    rack = [box(0.04, 0.9, 0.04, hexc('BBBBBB')).xf(T(s * 0.5, 0, z)) for s in (-1, 1) for z in (-0.25, 0.25)]
    rack += [box(1.04, 0.02, 0.02, hexc('BBBBBB')).xf(T(0, 0.9, z)) for z in (-0.25, -0.08, 0.08, 0.25)]
    rack += [box(0.35, 0.45, 0.02, hexc(c)).xf(T(x, 0.47, z)) for x, z, c in ((-0.25, -0.08, '5B8FD6'), (0.2, 0.08, 'E35D5D'), (-0.05, 0.25, 'F2F2F2'))]
    _C['rack'] = merge(rack)
    return _C

def mold(amt=1.0):
    if amt <= 0.02: return []
    return [(m, ch(T(x, y, WALLZ), S(r * (0.4 + 0.6 * amt) if u < amt + 0.3 else 0.0001, r * (0.4 + 0.6 * amt) if u < amt + 0.3 else 0.0001, 0.004)))
            for m, x, y, r, u in _parts()['spots']]

def scene(arm=ARM, win=0.0, mold_amt=1.0, hyg=False, rack=False):
    P = _parts()
    items = list(outside()) + list(bedroom()) + sashes(win) + mold(mold_amt) + [(P['arm'], T(*arm))]
    if hyg: items.append((P['hyg'], T(TABLE[0] + 0.1, 0.5, TABLE[2] + 0.05)))
    if rack: items.append((P['rack'], ch(T(0.9, 0, -0.6), Ry(0.3))))
    return items

def arm_pos(tv):
    """Tirée sur le côté pendant l'accroche et le nettoyage ; revient à 10 cm du mur sur « décolle »."""
    if tv < T_DEUX + 0.6: return ARM_OUT
    u = ease(at(tv, K("décolle") + 0.2, K("décolle") + 1.4))
    return lerp(ARM_OUT, ARM + np.array((0, 0, 0.1)), u)

ROG = (0.5, 0, -1.0); CAMP = (0.6, 1.5, 2.6)

def air_arrows(img, cam, tv, amt=1.0):
    for k in range(3):
        ph = ((tv * 0.7) + k / 3) % 1.0
        P = [proj(cam, np.array(p)) for p in ((1.55, 0.25 + 0.5 * k, -2.2), (2.2, 0.35 + 0.5 * k, -2.24), (2.85, 0.45 + 0.5 * k, -2.2))]
        ov.arrow(img, P, ph, (120, 200, 255), 14, int(220 * amt * (1 - 0.5 * ph)))

# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : on tire l'armoire, le mur est noir de moisissure."""
    u = ease(at(tv, 0.1, 1.0))
    items = scene(arm=lerp(ARM, ARM_OUT, u))
    cam = cam_lerp(((1.6, 1.35, 0.6), (2.3, 1.0, -2.3), 52), ((1.75, 1.2, -0.1), (2.25, 1.0, -2.3), 46), at(tv, 0, T_SALUT))
    def post(img, cam):
        if tv >= K("moisissure") - 0.1: ov.paste(img, ov.pill("C'EST DE LA MOISISSURE", 54, DARK), W / 2, 1480, scale=ov.pop(tv - K("moisissure") + 0.1))
        if tv >= K("frotter") - 0.2: ov.paste(img, ov.pill("FROTTER NE SUFFIT PAS", 52, HOT), W / 2, 1600, scale=ov.pop(tv - K("frotter") + 0.2))
    return items, cam, env_bed(), post

def S2(tv):
    items = scene(arm=ARM_OUT)
    point = tv >= T_SALUT + 0.9
    items += rog(pos=ROG, yaw=face(ROG, CAMP, 0.0), armR=(0.3, 0.9) if point else (2.6, 0.2), elbowR=1.5 if point else 0.0, armL=(0.2, 0.1),
                 brow=0.2, mouth=talk(tv), t=tv)[0]
    cam = cam_lerp(((0.6, 1.6, 2.6), (0.55, 1.25, -1.6), 56), ((0.6, 1.6, 2.2), (0.55, 1.25, -1.6), 54), at(tv, T_SALUT, T_UN))
    def post(img, cam):
        if tv >= K("gestes") - 0.2: ov.paste(img, ov.text_img("3 GESTES", 130, ov.YEL), W / 2, 330, scale=ov.pop(tv - K("gestes") + 0.2, 0.2))
        if tv >= K("débarrasser") - 0.2: ov.paste(img, ov.pill("POUR T'EN DÉBARRASSER", 50, GRN), W / 2, 1480, scale=ov.pop(tv - K("débarrasser") + 0.2))
    return items, cam, env_bed(), post

def S3(tv):
    """1 · nettoyer protégé ; vinaigre ; pro si étendu."""
    t_g = K("gants"); t_v = K("vinaigre"); t_va = K("vaporises"); t_es = K("essuies"); t_pro = K("Si", 1)
    win = 1.3 * ease(at(tv, K("fenêtre"), K("fenêtre") + 0.8))
    m_amt = 1.0 - ease(at(tv, t_es, t_es + 1.6))
    P = _parts()
    items = scene(arm=ARM_OUT, win=win, mold_amt=m_amt)
    if t_v - 0.2 <= tv < t_pro:
        bp = np.array((1.75, 1.05 + 0.25 * math.sin(tv * 1.5), -1.75))
        items.append((P['bottle'], ch(T(*bp), Rx(-1.2), Rz(0.0))))
        if t_va <= tv < t_va + 1.6:
            for j in range(10):
                ph = ((tv - t_va) * 2.5 + j / 10) % 1.0
                q = bp + np.array((0.4 * ph + 0.02 * math.sin(j * 7), 0.05 * math.sin(j * 3), -0.5 * ph))
                items.append((P['mist'], ch(T(*q), S(0.03 + 0.05 * ph))))
    cam = cam_lerp(((1.1, 1.4, 0.9), (2.1, 1.0, -2.3), 56), ((1.25, 1.35, 0.4), (2.15, 1.0, -2.3), 52), at(tv, T_UN, T_DEUX))
    def post(img, cam):
        ov.paste(img, ov.pill("1 · ON NETTOIE, PROTÉGÉ", 56, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_UN))
        if tv < t_v - 0.2:
            rows = []
            if tv >= t_g - 0.1: rows.append(("GANTS", "✓", GRN))
            if tv >= K("masque") - 0.1: rows.append(("MASQUE", "✓", GRN))
            if tv >= K("fenêtre") - 0.1: rows.append(("FENÊTRE OUVERTE", "✓", GRN))
            if rows: card(img, rows, at(tv, t_g - 0.1, t_g + 1.0), 540, 1460, 820, None, hl=len(rows) - 1)
        elif tv < t_pro - 0.1:
            rows = [("VINAIGRE BLANC + EAU", "50/50", BLUE)]
            if tv >= K("agir") - 0.1: rows.append(("LAISSE AGIR", "1 H", BLUE))
            if tv >= t_es - 0.1: rows.append(("CHIFFON", "À PEINE HUMIDE", GRN))
            card(img, rows, at(tv, t_v - 0.2, t_v + 1.0), 540, 1460, 960, None, hl=len(rows) - 1, fs=44)
        else:
            ov.paste(img, ov.pill("TRÈS ÉTENDU OU MUR MOUILLÉ ?", 48, DARK), W / 2, 1480, scale=ov.pop(tv - t_pro + 0.1))
            if tv >= K("professionnel") - 0.3: ov.paste(img, ov.pill("→ UN PROFESSIONNEL", 56, HOT), W / 2, 1600, scale=ov.pop(tv - K("professionnel") + 0.3))
    return items, cam, env_bed(), post

def S4(tv):
    """2 · décolle les meubles : 5 à 10 cm du mur."""
    t_l = K("Laisse")
    items = scene(arm=arm_pos(tv), mold_amt=0.0)
    cam = cam_lerp(((4.3, 2.0, 1.0), (2.4, 0.9, -2.1), 52), ((4.1, 1.9, 0.6), (2.3, 0.9, -2.1), 50), at(tv, T_DEUX, T_TROIS))
    def post(img, cam):
        ov.paste(img, ov.pill("2 · DÉCOLLE TES MEUBLES", 56, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_DEUX))
        if tv >= K("froid") - 0.2 and tv < t_l: ov.paste(img, ov.pill("MUR FROID + AIR BLOQUÉ = MOISI", 46, HOT), W / 2, 1480, scale=ov.pop(tv - K("froid") + 0.2))
        if tv >= t_l - 0.1:
            air_arrows(img, cam, tv)
            ov.paste(img, ov.pill("5 À 10 CM DU MUR", 60, BLUE), W / 2, 1480, scale=ov.pop(tv - t_l + 0.1))
    return items, cam, env_bed(), post

def S5(tv):
    """3 · humidité 40-60 % ; aérer ; pas de linge dans la chambre."""
    t_h = K("hygromètre"); t_q = K("quarante"); t_au = K("Au-dessus"); t_li = K("linge")
    win = 1.3 * ease(at(tv, t_au + 0.3, t_au + 1.0))
    items = scene(arm=ARM + np.array((0, 0, 0.1)), mold_amt=0.0, win=win, hyg=True, rack=tv >= t_li - 0.3)
    if tv < t_au:
        cam = cam_lerp(((-1.7, 1.15, 0.9), (-2.65, 0.55, -0.3), 50), ((-1.95, 1.0, 0.5), (-2.65, 0.55, -0.3), 44), at(tv, T_TROIS, t_au))
    else:
        cam = cam_lerp(((0.9, 1.55, 2.0), (0.7, 1.1, -2.0), 58), ((0.85, 1.5, 1.6), (0.7, 1.1, -2.0), 56), at(tv, t_au, T_PONT))
    def post(img, cam):
        ov.paste(img, ov.pill("3 · SURVEILLE L'HUMIDITÉ", 56, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_TROIS))
        if tv < t_au:
            if tv >= t_h - 0.1: ov.paste(img, ov.pill("UN HYGROMÈTRE : QUELQUES EUROS", 46, DARK), W / 2, 1480, scale=ov.pop(tv - t_h + 0.1))
            if tv >= t_q - 0.2:
                ov.gauge(img, 190, 1570, 700, 60, 0.5 * ease(at(tv, t_q - 0.2, t_q + 0.8)) + 0.05, "HUMIDITÉ", "40 À 60 %", GRN)
        else:
            if win > 0.3:
                for k in range(3):
                    ph = (tv * 0.7 + k / 3) % 1.0; x = 0.4 + 0.25 * k
                    Pp = [proj(cam, np.array(p)) for p in ((x, 1.6, -2.3), (x - 0.1, 1.3, -1.6), (x - 0.4, 1.1, -0.9))]
                    ov.arrow(img, Pp, ph, (120, 200, 255), 16, int(220 * (1 - 0.6 * ph)))
            if tv >= K("aère") - 0.1: ov.paste(img, ov.pill("AÈRE 10 MIN PAR JOUR", 54, BLUE), W / 2, 1480, scale=ov.pop(tv - K("aère") + 0.1))
            if tv >= t_li - 0.2:
                ov.paste(img, ov.pill("PAS DE LINGE QUI SÈCHE ICI", 50, HOT), W / 2, 1600, scale=ov.pop(tv - t_li + 0.2))
                x, y = proj(cam, (0.9, 0.5, -0.6)); ov.paste(img, ov.cross_icon(70), x, y - 160, scale=ov.pop(tv - t_li))
    return items, cam, env_bed(), post

def S6(tv):
    """Si ça revient au même endroit : pont thermique."""
    t_p = K("pont"); t_v = K("vérifier")
    items = scene(arm=ARM_OUT, mold_amt=0.45 * ease(at(tv, T_PONT, T_PONT + 1.2)))
    cam = cam_lerp(((1.6, 1.35, 0.6), (2.3, 1.0, -2.3), 52), ((1.7, 1.25, 0.1), (2.25, 1.0, -2.3), 48), at(tv, T_PONT, T_CTA))
    def post(img, cam):
        ov.paste(img, ov.pill("ÇA REVIENT AU MÊME ENDROIT ?", 50, DARK), W / 2, 300, scale=ov.pop(tv - T_PONT))
        if tv >= t_p - 0.2:
            x, y = proj(cam, (2.2, 1.0, ZW + 0.06)); ov.glow(img, x, y, 330, (80, 150, 255), 0.55 * at(tv, t_p - 0.2, t_p + 0.6))
            ov.paste(img, ov.pill("PONT THERMIQUE : MUR FROID", 50, BLUE), W / 2, 1480, scale=ov.pop(tv - t_p + 0.2))
        if tv >= t_v - 0.3: ov.paste(img, ov.pill("ISOLATION À FAIRE VÉRIFIER", 50, HOT), W / 2, 1600, scale=ov.pop(tv - t_v + 0.3))
    return items, cam, env_bed(), post

def S7(tv):
    up = 0.3 + 2.1 * at(tv, T_CTA - 0.4, T_CTA)
    items = scene(arm=ARM + np.array((0, 0, 0.1)), mold_amt=0.0)
    items += rog(pos=ROG, yaw=face(ROG, CAMP, 0.0), armR=(up, 0.1), armL=(up, 0.1), brow=0.2, mouth=max(talk(tv), 0.3) if tv < VEND else 0.5, blush=1.0, t=tv)[0]
    cam = cam_lerp(((0.6, 1.6, 2.6), (0.55, 1.25, -1.6), 56), ((0.6, 1.6, 2.3), (0.55, 1.25, -1.6), 54), at(tv, T_CTA, VEND + TAIL))
    def post(img, cam):
        ov.tint(img, (255, 160, 70), 0.04)
    return items, cam, env_bed(), post

SHOTS = [(T_SALUT, S1), (T_UN, S2), (T_DEUX, S3), (T_TROIS, S4), (T_PONT, S5), (T_CTA, S6), (99, S7)]

def sfx(P):
    P(aud.thud(0.5, 60), 0.05, 0.4); P(aud.creak(0.8), 0.15, 0.4); P(aud.thud(0.3, 90), 1.0, 0.4)
    P(aud.pop(), K("moisissure"), 0.4); P(aud.beep(0.12, 600), K("frotter"), 0.4)
    P(aud.riser(1.0), T_SALUT + 0.2, 0.3); P(aud.ding(), K("gestes"), 0.6); P(aud.pop(), K("débarrasser"), 0.4)
    P(aud.pop(), T_UN, 0.5); P(aud.pop(), K("gants"), 0.4); P(aud.pop(), K("masque"), 0.4); P(aud.creak(0.8), K("fenêtre"), 0.35)
    P(aud.pop(), K("vinaigre"), 0.4); P(aud.wind(1.2), K("vaporises"), 0.25); P(aud.pop(), K("agir"), 0.4); P(aud.ding(), K("essuies"), 0.5)
    P(aud.beep(0.12, 600), K("Si", 1), 0.4); P(aud.thud(0.3, 110), K("professionnel"), 0.5)
    P(aud.pop(), T_DEUX, 0.5); P(aud.creak(1.0), K("décolle") + 0.2, 0.4); P(aud.thud(0.3, 90), K("décolle") + 1.4, 0.4); P(aud.ding(), K("Laisse"), 0.5)
    P(aud.pop(), T_TROIS, 0.5); P(aud.beep(0.06, 2200), K("hygromètre"), 0.4); P(aud.ding(), K("quarante"), 0.5)
    P(aud.creak(0.8), K("Au-dessus") + 0.3, 0.35); P(aud.wind(2.0), K("Au-dessus") + 0.7, 0.3); P(aud.pop(), K("aère"), 0.4); P(aud.beep(0.12, 600), K("linge"), 0.4)
    P(aud.pop(), T_PONT, 0.5); P(aud.pop(), K("pont"), 0.4); P(aud.thud(0.3, 110), K("vérifier"), 0.4)
    P(aud.pop(), T_CTA, 0.5); P(aud.pop(), T_CTA + 0.3, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_moisi')
