"""Épisode : « Ta porte grince la nuit ? » — 1 · trouver le gond qui grince (ouvrir doucement, en haut ou en bas) ; 2 · nettoyer avant
de graisser (chiffon sec : poussière, vieille graisse ; la saleté forme une pâte qui accroche) ; 3 · soulever la porte (ouverte en grand,
à deux, bien droit) pour sortir des gonds, quelques gouttes d'huile tout usage ou spray silicone sur l'axe, reposer, ouvrir-fermer
une dizaine de fois, essuyer l'excédent ; dépannage : savon de Marseille ou mine de crayon (graphite) sur l'axe, effet plus court.
Sources : seloger.com (porte qui grince), mesdepanneurs.fr, prix-pose.com, luko.eu (nettoyer les gonds d'abord, huile, savon, graphite)."""
from epcore import *
from ep_porte import door_static, env_e, room, boiler, thermostat, DX, DZ, DW, DH
from w_grince import WORDS, VEND, M
from kit import make_K, make_talk, face, card
from PIL import ImageDraw

OFF, TAIL = 0.3, 3.0
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("cinq", "minutes,"), "5 MINUTES,"), (("trois", "gestes,"), "3 GESTES,"), (("dix", "fois."), "10 FOIS.")]
HL = {"GRINCE", "NUIT ?", "5 MINUTES,", "3 GESTES,", "DERNIER,", "PERSONNE", "GOND.", "HAUT,", "BAS ?", "NETTOYER", "GRAISSER.",
      "CHIFFON", "SEC", "PÂTE", "UN,", "CHAMBRE,", "DEUX,", "BAIN ?", "ÉCRIS-LE.", "MALIN", "SOULÈVE", "PORTE.", "DEUX,", "HOP,",
      "GONDS.", "L'AXE,", "GOUTTES", "SILICONE.", "10 FOIS.", "BRUIT.", "SAVON", "CRAYON", "DÉPANNE."}
SUBS = build_subs(WORDS, MERGE)

T_REG = K("Réglé"); T_TROIS = K("Trois"); T_P1 = K("Premier"); T_HAUT = K("haut"); T_BAS = K("bas"); T_P2 = K("Deuxième")
T_CHIF = K("chiffon"); T_SIN = K("Sinon"); T_Q = K("Allez"); T_P3 = K("Troisième"); T_GR = K("grand"); T_SOUL = K("soulevez")
T_HOP = K("Hop"); T_AXE = K("l'axe"); T_GOUT = K("gouttes"); T_SPR = K("spray"); T_REP = K("reposes"); T_DIX = K("dix")
T_ESS = K("essuies"); T_BRUIT = K("bruit"); T_SI = K("Et", 2); T_CTA = K("Alors")
HOOK = ("TA PORTE GRINCE", "LA NUIT ?", T_TROIS)
CTA = ("1 · LA CHAMBRE", "OU 2 · SALLE DE BAIN ?", T_CTA)

BLUE = (40, 120, 230); HOT = (232, 64, 52); DARK = (30, 30, 40); GRN = (40, 160, 80)
HX = DX - DW / 2                                     # axe des gonds
HY = (0.28, 1.78)                                    # gond du bas, gond du haut
HZ = DZ + 0.03
HTOP = np.array((HX, HY[1], HZ)); HBOT = np.array((HX, HY[0], HZ))

_H = {}
def hinge_parts():
    if not _H:
        gold = hexc('C9A24A')
        _H['knuckle'] = merge([cylinder(0.018, 0.13, 10, gold)])
        _H['pin'] = merge([cylinder(0.007, 0.15, 8, hexc('9AA0A6'))])
        _H['leafp'] = merge([box(0.05, 0.12, 0.006, gold, base=False).xf(T(0.03, 0.065, 0))])
    return _H

def porte(open_=0.0, lift=0.0, night=False):
    """Entrée de ep_porte, avec gonds visibles : la porte tourne (open_) et peut être soulevée (lift, en m) hors de ses axes."""
    c = door_static(); h = hinge_parts()
    items = list(room(False)['static']) + boiler() + thermostat() + [(c['d'], np.eye(4))]
    L = ch(T(HX, lift, DZ), Ry(-1.2 * open_))
    items.append((c['leaf'], ch(L, T(DW / 2, 0, 0))))
    for y in HY:
        items.append((h['pin'], T(HX, y - 0.075, HZ)))                     # axe fixé au dormant
        items.append((h['knuckle'], ch(L, T(0, y - 0.065, 0.03))))          # nœud du gond, suit la porte
        items.append((h['leafp'], ch(L, T(0, y - 0.065, 0.03))))
    if night: items.append((c['light'], T(DX, 0.0, DZ + 0.03)))
    return items

def creak_waves(img, cam, p, tv, amt):
    """Ondes sonores jaunes autour d'un gond qui grince."""
    if amt <= 0.02: return
    x, y = proj(cam, p)
    lay = Image.new('RGBA', img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    for k in range(3):
        ph = (tv * 1.6 + k / 3) % 1.0; r = 40 + 150 * ph; a = int(255 * amt * (1 - ph))
        d.arc([x - r, y - r, x + r, y + r], -50, 50, fill=(255, 210, 31, a), width=12)
        d.arc([x - r, y - r, x + r, y + r], 130, 230, fill=(255, 210, 31, a), width=12)
    img.alpha_composite(lay)

def disc(size):
    m = Image.new('L', (size, size), 0); ImageDraw.Draw(m).ellipse([0, 0, size - 1, size - 1], fill=255); return m

def hinge_inset(img, u, dirt, wipe, oil=0.0, cx=540, cy=1500, R=240, lifted=False):
    """Loupe sur un gond : nœud doré, axe, crasse noire ; le chiffon passe ; gouttes d'huile sur l'axe."""
    if u <= 0: return
    s = 2 * R; im = Image.new('RGBA', (s, s), (238, 232, 220, 255)); d = ImageDraw.Draw(im)
    d.rectangle([0, 0, s * 0.42, s], fill=(250, 250, 250, 255)); d.rectangle([s * 0.58, 0, s, s], fill=(122, 74, 42, 255))
    gap = s * 0.16 if lifted else 0
    d.rectangle([s * 0.46, s * 0.12, s * 0.54, s * 0.88], fill=(160, 166, 172, 255))                 # axe
    d.rounded_rectangle([s * 0.40, s * 0.50 - gap, s * 0.60, s * 0.86 - gap], 30, fill=(201, 162, 74, 255), outline=(90, 70, 30, 255), width=5)  # nœud haut (porte)
    d.rounded_rectangle([s * 0.40, s * 0.86, s * 0.60, s * 0.98], 20, fill=(190, 152, 66, 255), outline=(90, 70, 30, 255), width=5)
    if lifted: d.rectangle([s * 0.47, s * 0.50, s * 0.53, s * 0.86], fill=(185, 190, 196, 255))
    if dirt > 0:
        a = int(255 * dirt); rng = np.random.default_rng(8)
        for k in range(22):
            x, y = rng.uniform(0.38, 0.62) * s, rng.uniform(0.45, 0.9) * s; r = rng.uniform(5, 15)
            d.ellipse([x - r, y - r, x + r, y + r], fill=(30, 28, 25, a))
    if 0 < wipe < 1:
        y = (wipe * 1.2 - 0.1) * s
        d.rounded_rectangle([s * 0.25, y - 60, s * 0.75, y + 60], 30, fill=(240, 240, 235, 255), outline=(0, 0, 0, 255), width=5)
    if oil > 0:
        for k in range(3):
            ph = (oil * 3 + k / 3) % 1.0; y = s * (0.05 + 0.4 * ph)
            d.ellipse([s * 0.47, y, s * 0.53, y + s * 0.07], fill=(230, 180, 40, 230))
    out = Image.new('RGBA', (s, s), (0, 0, 0, 0)); out.paste(im, (0, 0), disc(s))
    ImageDraw.Draw(out).ellipse([2, 2, s - 3, s - 3], outline=(0, 0, 0, 255), width=10)
    ov.paste(img, out, cx, cy, scale=ov.pop(u, 0.2))

def sub_y(tv):
    return 1180 if (T_P2 <= tv < T_Q or T_P3 <= tv < T_SI) else 1080

CAM_DOOR = ((-1.0, 1.35, 0.9), (-2.1, 1.0, -2.3), 52)
CAM_HINGE = ((-1.9, 1.15, 0.35), (HX + 0.25, 0.95, HZ), 58)
RP = (-1.25, 0, -1.3)

# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : de nuit, la porte s'entrouvre, ondes du grincement sur les gonds."""
    op = 0.25 * (0.5 - 0.5 * math.cos(tv * 1.8))
    items = porte(op, night=True)
    cam = cam_lerp(((-1.2, 1.3, 0.6), (-2.15, 1.0, -2.3), 52), CAM_HINGE, at(tv, 0, T_TROIS))
    def post(img, cam):
        ov.tint(img, (20, 30, 80), 0.28)
        a = abs(math.sin(tv * 1.8))
        creak_waves(img, cam, HTOP, tv, a); creak_waves(img, cam, HBOT, tv + 0.3, a * 0.7)
        if tv >= T_REG - 0.1: ov.paste(img, ov.pill("RÉGLÉ EN 5 MINUTES", 58, GRN), W / 2, 1500, scale=ov.pop(tv - T_REG + 0.1))
        if tv >= K("appeler") - 0.1: ov.paste(img, ov.pill("SANS APPELER PERSONNE", 48, DARK), W / 2, 1620, scale=ov.pop(tv - K("appeler") + 0.1))
    return items, cam, env_e(night=0.6), post

def S2(tv):
    point = tv >= T_TROIS + 1.0
    items = porte(0.0) + rog(pos=RP, yaw=face(RP, (-0.6, 1.5, 2.0), -0.1), armL=(0.3, 0.9) if point else (0.3, 0.1), elbowL=1.5 if point else 0.0,
                             armR=(0.2, 0.1), brow=0.2, mouth=talk(tv), t=tv)[0]
    cam = cam_lerp(((-0.9, 1.6, 1.2), (-1.3, 1.15, -1.8), 48), ((-0.95, 1.55, 0.7), (-1.3, 1.15, -1.8), 46), at(tv, T_TROIS, T_P1))
    def post(img, cam):
        ov.paste(img, ov.text_img("3 GESTES", 130, ov.YEL), W / 2, 330, scale=ov.pop(tv - T_TROIS, 0.2))
        td = K("dernier")
        if tv >= td - 0.2: ov.paste(img, ov.pill("LE 3e : PRESQUE PERSONNE N'OSE", 48, HOT), W / 2, 1500, scale=ov.pop(tv - td + 0.2))
    return items, cam, env_e(), post

def S3(tv):
    """1 · Trouver le bon gond : en haut ? en bas ?"""
    op = 0.3 * ease(at(tv, K("ouvres") - 0.2, K("ouvres") + 1.6))
    items = porte(op)
    cam = cam_lerp(CAM_HINGE, ((-2.0, 1.1, 0.1), (HX + 0.25, 0.92, HZ), 58), at(tv, T_P1, T_P2))
    def post(img, cam):
        ov.paste(img, ov.pill("1 · TROUVE LE BON GOND", 58, ov.ORANGE), W / 2, 1600, scale=ov.pop(tv - T_P1))
        creak_waves(img, cam, HTOP if tv < T_BAS else HBOT, tv, 0.8 * at(tv, K("ouvres"), K("ouvres") + 0.3))
        if tv >= T_HAUT - 0.2:
            x, y = proj(cam, HTOP); ov.ring(img, x, y, 90, 120, at(tv, T_HAUT - 0.2, T_HAUT + 0.3), ov.YEL, 10)
            ov.paste(img, ov.pill("EN HAUT ?", 46, DARK), x + 230, y, scale=ov.pop(tv - T_HAUT + 0.2))
        if tv >= T_BAS - 0.2:
            x, y = proj(cam, HBOT); ov.ring(img, x, y, 90, 120, at(tv, T_BAS - 0.2, T_BAS + 0.3), ov.YEL, 10)
            ov.paste(img, ov.pill("EN BAS ?", 46, DARK), x + 230, y, scale=ov.pop(tv - T_BAS + 0.2))
    return items, cam, env_e(), post

def S4(tv):
    """2 · Nettoyer avant de graisser : loupe sur le gond crasseux, le chiffon nettoie."""
    items = porte(0.3)
    cam = cam_lerp(((-1.9, 1.9, -1.0), (HX, 1.75, HZ), 44), ((-2.0, 1.85, -1.25), (HX, 1.75, HZ), 42), at(tv, T_P2, T_Q))
    wipe = at(tv, T_CHIF + 0.2, T_CHIF + 2.6)
    def post(img, cam):
        ov.paste(img, ov.pill("2 · NETTOIE AVANT DE GRAISSER", 52, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_P2))
        hinge_inset(img, tv - T_P2 - 0.6, 1 - wipe, wipe, cy=1520)
        if tv >= T_CHIF - 0.1 and tv < T_SIN: ov.paste(img, ov.pill("CHIFFON SEC", 52, GRN), W / 2, 1820, scale=ov.pop(tv - T_CHIF + 0.1))
        if tv >= T_SIN - 0.1: ov.paste(img, ov.pill("SINON : UNE PÂTE QUI ACCROCHE", 46, HOT), W / 2, 1820, scale=ov.pop(tv - T_SIN + 0.1))
    return items, cam, env_e(), post

def S5(tv):
    """Question à commenter : 1 · la chambre, 2 · la salle de bain."""
    items = porte(0.0) + rog(pos=RP, yaw=face(RP, (-0.6, 1.5, 2.0), -0.1), armR=(0.3, 0.9), elbowR=1.5, armL=(0.2, 0.1), brow=0.3, mouth=talk(tv), t=tv)[0]
    cam = cam_lerp(((-0.9, 1.6, 1.0), (-1.3, 1.2, -1.8), 48), ((-0.95, 1.6, 0.6), (-1.3, 1.25, -1.8), 46), at(tv, T_Q, T_P3))
    def post(img, cam):
        ov.paste(img, ov.pill("ET TOI, QUELLE PORTE ?", 60, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_Q))
        card(img, [("1 ·", "CHAMBRE", BLUE), ("2 ·", "SALLE DE BAIN", GRN)], at(tv, T_Q + 0.6, T_Q + 1.6), 540, 1440, 760, None, hl=None, fs=56)
        te = K("Écris-le")
        if tv >= te - 0.2: ov.paste(img, ov.pill("ÉCRIS 1 OU 2 EN COMMENTAIRE", 46, DARK), W / 2, 1680, scale=ov.pop(tv - te + 0.2))
    return items, cam, env_e(), post

def S6(tv):
    """3 · On soulève la porte : ouverte en grand, soulevée hors des gonds ; l'axe ; quelques gouttes d'huile."""
    op = 0.3 + 0.5 * ease(at(tv, T_GR - 0.2, T_GR + 0.8)); lift = 0.13 * ease(at(tv, T_SOUL, T_HOP + 0.3))
    items = porte(op, lift)
    cam = cam_lerp(((-0.7, 1.4, 0.8), (-2.2, 0.95, -2.0), 54), ((-1.7, 1.25, -0.7), (HX, 1.2, HZ), 48), at(tv, T_AXE - 0.6, T_AXE))
    def post(img, cam):
        ov.paste(img, ov.pill("3 · ON SOULÈVE LA PORTE", 56, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_P3))
        td = K("deux", 2)
        if tv >= td - 0.2 and tv < T_AXE: ov.paste(img, ov.pill("À DEUX, BIEN DROIT", 50, DARK), W / 2, 1500, scale=ov.pop(tv - td + 0.2))
        if tv >= T_HOP - 0.1 and tv < T_AXE: ov.paste(img, ov.pill("ELLE SORT DE SES GONDS", 48, GRN), W / 2, 1620, scale=ov.pop(tv - T_HOP + 0.1))
        if tv >= T_AXE - 0.1:
            hinge_inset(img, tv - T_AXE + 0.1, 0.0, 0.0, oil=at(tv, T_GOUT, T_GOUT + 2.5) if tv >= T_GOUT else 0.0, cy=1520, lifted=True)
            if tv < T_GOUT: ov.paste(img, ov.pill("L'AXE", 56, ov.YEL, DARK), W / 2, 1820, scale=ov.pop(tv - T_AXE + 0.1))
            else: ov.paste(img, ov.pill("HUILE TOUT USAGE OU SPRAY SILICONE", 42, GRN), W / 2, 1820, scale=ov.pop(tv - T_GOUT))
    return items, cam, env_e(), post

def S7(tv):
    """Reposer la porte, ouvrir-fermer 10 fois, essuyer : plus un bruit."""
    n = at(tv, T_DIX - 0.3, T_BRUIT); op = 0.45 * (0.5 - 0.5 * math.cos(n * 4 * 2 * PI)) if 0 < n < 1 else 0.0
    items = porte(op)
    cam = cam_lerp(CAM_DOOR, ((-1.1, 1.3, 0.5), (-2.1, 1.0, -2.3), 50), at(tv, T_REP, T_SI))
    def post(img, cam):
        ov.paste(img, ov.pill("REPOSE · OUVRE · FERME", 56, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_REP))
        if tv >= T_DIX - 0.3:
            c = min(10, int(n * 10 + 0.999)) if n > 0 else 0
            ov.paste(img, ov.text_img(f"× {c}", 140, ov.YEL), W / 2, 1500, scale=ov.pop(tv - T_DIX + 0.3))
        if tv >= T_BRUIT - 0.3:
            ov.paste(img, ov.pill("PLUS UN BRUIT", 60, GRN), W / 2, 1700, scale=ov.pop(tv - T_BRUIT + 0.3))
            ov.paste(img, ov.check_icon(70), W / 2 + 340, 1700, scale=ov.pop(tv - T_BRUIT))
    return items, cam, env_e(), post

def S8(tv):
    """Dépannage : savon de Marseille ou mine de crayon sur l'axe."""
    items = porte(0.2)
    cam = cam_lerp(((-1.8, 1.3, -0.7), (HX, 1.3, HZ), 46), ((-1.9, 1.25, -0.95), (HX, 1.3, HZ), 44), at(tv, T_SI, T_CTA))
    def post(img, cam):
        ov.paste(img, ov.pill("RIEN SOUS LA MAIN ?", 58, BLUE), W / 2, 300, scale=ov.pop(tv - T_SI))
        ts = K("savon")
        if tv >= ts - 0.2:
            card(img, [("SAVON DE MARSEILLE", "✓", GRN), ("MINE DE CRAYON", "✓", GRN)], at(tv, ts - 0.2, ts + 1.6), 540, 1460, 760, None, hl=None, fs=50)
        tdp = K("dépanne")
        if tv >= tdp - 0.2: ov.paste(img, ov.pill("ÇA DÉPANNE (MOINS LONGTEMPS)", 46, DARK), W / 2, 1720, scale=ov.pop(tv - tdp + 0.2))
    return items, cam, env_e(), post

def S9(tv):
    up = 0.3 + 2.1 * at(tv, T_CTA - 0.4, T_CTA)
    items = porte(0.0) + rog(pos=RP, yaw=face(RP, (-0.6, 1.5, 2.0), -0.1), armR=(up, 0.1), armL=(up, 0.1), brow=0.2,
                             mouth=max(talk(tv), 0.3) if tv < VEND else 0.5, blush=1.0, t=tv)[0]
    cam = cam_lerp(((-0.9, 1.6, 1.3), (-1.3, 1.1, -1.8), 50), ((-0.95, 1.55, 0.9), (-1.3, 1.15, -1.8), 48), at(tv, T_CTA, VEND + TAIL))
    def post(img, cam):
        ov.tint(img, (255, 160, 70), 0.06)
    return items, cam, env_e(), post

SHOTS = [(T_TROIS, S1), (T_P1, S2), (T_P2, S3), (T_Q, S4), (T_P3, S5), (T_REP, S6), (T_SI, S7), (T_CTA, S8), (99, S9)]

def sfx(P):
    for k in range(3): P(aud.creak(0.8), 0.2 + 1.75 * k, 0.35)
    P(aud.ding(), T_REG, 0.5); P(aud.ding(), T_TROIS, 0.6); P(aud.pop(), K("dernier"), 0.4)
    P(aud.pop(), T_P1, 0.5); P(aud.creak(0.8), K("ouvres"), 0.35); P(aud.pop(), T_HAUT, 0.4); P(aud.pop(), T_BAS, 0.4)
    P(aud.pop(), T_P2, 0.5); P(aud.hiss(2.0), T_CHIF + 0.2, 0.25); P(aud.beep(0.12, 700), T_SIN, 0.4)
    P(aud.pop(), T_Q, 0.5); P(aud.pop(), T_Q + 0.6, 0.4); P(aud.pop(), T_Q + 0.75, 0.4); P(aud.pop(), K("Écris-le"), 0.4)
    P(aud.pop(), T_P3, 0.5); P(aud.creak(0.6), T_GR, 0.3); P(aud.riser(1.0), T_SOUL, 0.3); P(aud.thud(0.3, 110), T_HOP, 0.5)
    P(aud.pop(), T_AXE, 0.4); [P(aud.tick(), T_GOUT + 0.5 * k, 0.5) for k in range(3)]; P(aud.hiss(0.8), T_SPR, 0.3)
    P(aud.thud(0.3, 90), T_REP + 0.3, 0.5); [P(aud.tick(), T_DIX + 0.2 * k, 0.4) for k in range(10)]; P(aud.ding(), T_BRUIT, 0.6)
    P(aud.pop(), T_SI, 0.5); P(aud.pop(), K("savon"), 0.4); P(aud.pop(), K("crayon"), 0.4)
    P(aud.pop(), T_CTA, 0.5); P(aud.pop(), T_CTA + 0.3, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_grince')
