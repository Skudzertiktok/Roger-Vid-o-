"""Épisode : « Tu fermes tes volets en allant te coucher ? Erreur ! » — fermer volets et rideaux dès la tombée de la nuit : jusqu'à 60 %
de déperditions en moins par les fenêtres (ADEME, guide « Un hiver tout confort ») ; rideaux épais (isolants thermiques) au plus près de
la fenêtre, jamais devant le radiateur (ADEME, « bons gestes ») ; le jour, ouvrir en grand au soleil, surtout au sud et à l'ouest (ADEME).
Sources : librairie.ademe.fr (guide-hiver-tout-confort.pdf), agirpourlatransition.ademe.fr (bons gestes chauffage)."""
from epcore import *
from set_bed import outside, bedroom, sashes, env_bed, sleeper, TABLE, RADB, ZW, WX, WW, WY0, WY1
from w_volets import WORDS, VEND, M
from kit import make_K, make_talk, face, card
from PIL import ImageDraw

OFF, TAIL = 0.3, 3.0
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("trois", "gestes,"), "3 GESTES"), (("vingt-trois", "heures :"), "23 H :"), (("soixante", "pour", "cent"), "60 %")]
HL = {"VOLETS", "COUCHER ?", "ERREUR !", "RUE.", "3 GESTES", "TROISIÈME,", "FROID", "FILE", "UN", "NUIT.", "23 H :", "COUCHE.", "60 %",
      "UN,", "DEUX,", "LIT.", "COMMENTAIRE.", "DEUX", "ÉPAIS,", "VITRE.", "JAMAIS", "RADIATEUR,", "TROIS", "GRAND.", "SOLEIL,", "SUD", "L'OUEST,",
      "GRATUIT.", "NUIT,"}
SUBS = build_subs(WORDS, MERGE)

ETS = [w[1] for w in WORDS if w[0] == 'Et']
T_RUE = K("Toute"); T_WIN = K("Une"); T_UN = K("Un"); T_Q = ETS[0]; T_DEUX = K("Deux", 2); T_TROIS = K("Trois", 2); T_CTA = K("Alors")
HOOK = ("VOLETS FERMÉS AU LIT ?", "ERREUR !", T_RUE)
CTA = ("ET TOI : 1 · À LA NUIT", "OU 2 · AU COUCHER ?", T_CTA)

BLUE = (40, 120, 230); HOT = (232, 64, 52); DARK = (30, 30, 40); GRN = (40, 160, 80)
ROG = (0.2, 0, -0.6); CAMP = (0.4, 1.5, 2.6)
WINC = np.array((WX, (WY0 + WY1) / 2, ZW))
CAM_WIDE = ((0.4, 1.6, 2.6), (0.3, 1.2, -1.6), 56)
CAM_WIN = ((WX - 0.1, 1.45, 0.3), (WX, 1.35, ZW), 50)
CAM_WIN2 = ((WX - 0.05, 1.4, -0.1), (WX, 1.35, ZW), 46)

def sub_y(tv):
    return 1330 if (T_UN <= tv < T_Q or T_DEUX <= tv < T_CTA) else 1080

# ---------------------------------------------------------------- volets (dehors) et rideaux (dedans)
_VC = {}
XL, XR = WX - WW / 2, WX + WW / 2
def shutter_mesh(side):
    k = 'sh%d' % side
    if k not in _VC:
        w = WW / 2; c = hexc('4F7896'); c2 = hexc('3E6380'); sg = 1 if side < 0 else -1
        parts = [box(w, WY1 - WY0 + 0.1, 0.035, c).xf(T(sg * w / 2, 0, 0))]
        parts += [box(w - 0.08, 0.025, 0.012, c2).xf(T(sg * w / 2, 0.08 + 0.1 * k2, -0.02)) for k2 in range(12)]
        parts += [box(w - 0.04, 0.025, 0.012, c2).xf(T(sg * w / 2, 0.08 + 0.1 * k2, 0.022)) for k2 in range(12)]
        m = merge(parts); m.cast = False; _VC[k] = m
    return _VC[k]

def shutters(close):
    """close 0 = ouverts (rabattus contre le mur dehors), 1 = fermés."""
    a = (1 - ease(close)) * PI * 0.94
    return [(shutter_mesh(-1), ch(T(XL, WY0 - 0.05, ZW - 0.085), Ry(a))), (shutter_mesh(1), ch(T(XR, WY0 - 0.05, ZW - 0.085), Ry(-a)))]

def curtain_mesh(width, bottom, col):
    k = ('cu', round(width, 2), round(bottom, 2), col)
    if k not in _VC:
        n = 8; sw = width / n; top = 2.32
        parts = [box(sw + 0.01, top - bottom, 0.03, hexc(col) * (1.0 if i % 2 else 0.82)).xf(T(sw * (i + 0.5), bottom, 0.012 * (i % 2))) for i in range(n)]
        m = merge(parts); m.cast = False
        if len(_VC) > 200: _VC.clear()
        _VC[k] = m
    return _VC[k]

def curtains(close, long=False, col='8E2F3A'):
    """close 0 = ouverts (repliés sur les côtés), 1 = fermés ; long = jusqu'au sol (devant le radiateur)."""
    k = ease(close); half = WW / 2 + 0.2; w = lerp(0.24, half, k); bottom = 0.05 if long else WY0 - 0.08; z = ZW + 0.17
    rod = cylinder(0.018, XR - XL + 0.6, 8, hexc('2E2E2E')).xf(ch(T(XL - 0.3, 2.36, z), Rz(-PI / 2)))
    m = curtain_mesh(round(w, 2), bottom, col)
    return [(rod, np.eye(4)), (m, T(XL - 0.2, 0, z)), (m, ch(T(XR + 0.2, 0, z), S(-1, 1, 1)))]

def scene(close_sh=0.0, close_cu=0.0, long=False, rog_kw=None, tv=0.0, sleep=False):
    items = list(outside()) + list(bedroom()) + sashes(0.0) + shutters(close_sh) + curtains(close_cu, long)
    if sleep: items += sleeper(tv, mouth=0.1)
    if rog_kw is not None: items += rog(t=tv, **rog_kw)[0]
    return items

def clock(img, cx, cy, txt, col=(255, 255, 255), scale=1.0):
    im = Image.new('RGBA', (430, 170), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, 429, 169], 40, fill=(22, 34, 46, 240), outline=(0, 0, 0, 255), width=6)
    f = ov.font(104); l, t, r, b = d.textbbox((0, 0), txt, font=f)
    d.text((215 - (r - l) / 2 - l, 85 - (b - t) / 2 - t), txt, font=f, fill=col)
    ov.paste(img, im, cx, cy, scale=scale)

def heat_arrows(img, cam, u, k=1.0):
    """Flèches rouges : la chaleur sort par la vitre (k = proportion qui passe encore)."""
    if u <= 0 or k <= 0.02: return
    for j, dx in enumerate((-0.35, 0.0, 0.35)):
        if j == 1 and k < 0.5: continue
        a = proj(cam, (WX + dx, 1.25 + 0.1 * j, ZW + 0.9)); b = proj(cam, (WX + dx, 1.4 + 0.1 * j, ZW - 0.4))
        ov.arrow(img, [a, b], u, (232, 64, 52), int(18 * (0.5 + 0.5 * k)), int(230 * k))

# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : 23 h, Roger en pyjama ferme enfin les volets ; croix rouge sur « Erreur »."""
    p = (WX - 1.05, 0, ZW + 0.8)
    items = scene(close_sh=at(tv, 0.5, 1.5), rog_kw=dict(pos=p, yaw=face(p, (0.0, 1.5, 1.6), -0.5), armR=(1.3, 0.6), elbowR=0.3, armL=(0.2, 0.1),
                                                         brow=-0.3, mouth=talk(tv)), tv=tv)
    cam = cam_lerp(((-0.15, 1.5, 1.6), (WX - 0.6, 1.3, ZW), 56), ((-0.15, 1.5, 1.3), (WX - 0.6, 1.3, ZW), 52), at(tv, 0, T_RUE))
    def post(img, cam):
        clock(img, W / 2, 1460, "23:00", (255, 190, 90), scale=ov.pop(tv - 0.05))
        te = K("Erreur")
        if tv >= te - 0.1: ov.paste(img, ov.cross_icon(70), W / 2 + 250, 1380, scale=ov.pop(tv - te + 0.1))
    return items, cam, env_bed(night=1.0), post

def S2(tv):
    """« Toute la soirée, tu chauffes la rue » : volets ouverts à la nuit tombée, la chaleur file."""
    point = tv >= T_RUE + 1.2
    items = scene(rog_kw=dict(pos=ROG, yaw=face(ROG, CAMP, 0.0), armR=(0.3, 0.9) if point else (2.6, 0.2), elbowR=1.5 if point else 0.0,
                              armL=(0.2, 0.1), brow=0.2, mouth=talk(tv)), tv=tv)
    cam = cam_lerp(CAM_WIDE, ((0.4, 1.6, 2.2), (0.3, 1.25, -1.6), 54), at(tv, T_RUE, T_WIN))
    def post(img, cam):
        if tv < K("Trois") - 0.2:
            if tv >= K("rue") - 0.3: ov.paste(img, ov.pill("TU CHAUFFES LA RUE", 60, HOT), W / 2, 1480, scale=ov.pop(tv - K("rue") + 0.3))
        else:
            ov.paste(img, ov.text_img("3 GESTES", 130, ov.YEL), W / 2, 330, scale=ov.pop(tv - K("Trois") + 0.2, 0.2))
            if tv >= K("troisième") - 0.2: ov.paste(img, ov.pill("LE 3e : PRESQUE PERSONNE", 50, HOT), W / 2, 1480, scale=ov.pop(tv - K("troisième") + 0.2))
            if tv >= K("fait") - 0.2: ov.paste(img, ov.pill("NE LE FAIT", 50, DARK), W / 2, 1600, scale=ov.pop(tv - K("fait") + 0.2))
    return items, cam, env_bed(night=0.8), post

def S3(tv):
    """La fenêtre : point le plus froid ; la chaleur file par la vitre."""
    items = scene(tv=tv)
    cam = cam_lerp(CAM_WIN, CAM_WIN2, at(tv, T_WIN, T_UN))
    def post(img, cam):
        ov.tint(img, (90, 150, 255), 0.12)
        ov.paste(img, ov.pill("LE POINT LE PLUS FROID", 56, BLUE), W / 2, 300, scale=ov.pop(tv - T_WIN))
        heat_arrows(img, cam, at(tv, K("file") - 0.3, K("file") + 0.7))
        if tv >= K("file") - 0.3: ov.paste(img, ov.pill("LA CHALEUR FILE PAR LA VITRE", 50, HOT), W / 2, 1480, scale=ov.pop(tv - K("file") + 0.3))
    return items, cam, env_bed(night=1.0), post

def S4(tv):
    """1 · Volets fermés dès la tombée de la nuit : jusqu'à −60 % de pertes par les fenêtres (ADEME) — moment preuve."""
    t_s = K("soleil"); t_sel = K("Selon"); cl = at(tv, t_sel + 0.4, t_sel + 1.6)
    p = (WX - 1.05, 0, ZW + 0.8)
    items = scene(close_sh=cl, close_cu=at(tv, t_sel + 1.4, t_sel + 2.6),
                  rog_kw=dict(pos=p, yaw=face(p, (0.0, 1.5, 1.6), -0.5), armR=(1.3, 0.6), elbowR=0.3, armL=(0.2, 0.1), brow=0.3, mouth=talk(tv)), tv=tv)
    cam = cam_lerp(((-0.15, 1.5, 1.6), (WX - 0.6, 1.3, ZW), 56), ((-0.1, 1.5, 1.3), (WX - 0.6, 1.3, ZW), 52), at(tv, T_UN, T_Q))
    night = at(tv, T_UN, t_s + 0.5)
    def post(img, cam):
        ov.paste(img, ov.pill("1 · FERME DÈS QU'IL FAIT NUIT", 52, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_UN))
        if tv < t_sel - 0.2:
            if tv >= K("Pas") - 0.2: clock(img, W / 2, 1560, "23:00", (150, 160, 170), scale=ov.pop(tv - K("Pas") + 0.2))
            if tv >= K("Pas") - 0.2: ov.paste(img, ov.cross_icon(60), W / 2 + 230, 1490, scale=ov.pop(tv - K("Pas") + 0.2))
            if tv >= t_s - 0.3: ov.paste(img, ov.pill("☀ → 🌙 DÈS LE COUCHER DU SOLEIL" if False else "DÈS LE COUCHER DU SOLEIL", 50, GRN), W / 2, 1730, scale=ov.pop(tv - t_s + 0.3))
        else:
            heat_arrows(img, cam, 1.0, 1 - cl)
            if tv >= K("soixante") - 0.4: ov.paste(img, ov.text_img("JUSQU'À −60 %", 120, ov.YEL), W / 2, 1520, scale=ov.pop(tv - K("soixante") + 0.4, 0.2))
            if tv >= K("perdue") - 0.4: ov.paste(img, ov.pill("DE CHALEUR PERDUE PAR LES FENÊTRES (ADEME)", 38, DARK), W / 2, 1680, scale=ov.pop(tv - K("perdue") + 0.4))
    return items, cam, env_bed(night=night), post

def S5(tv):
    """Question à commenter : 1 · à la tombée de la nuit, 2 · en allant au lit."""
    items = scene(close_sh=1.0, close_cu=1.0, rog_kw=dict(pos=ROG, yaw=face(ROG, CAMP, 0.0), armR=(0.3, 0.9), elbowR=1.5, armL=(0.2, 0.1), brow=0.3, mouth=talk(tv)), tv=tv)
    cam = cam_lerp(((0.3, 1.6, 2.0), (0.2, 1.2, -1.6), 50), ((0.3, 1.6, 1.7), (0.2, 1.25, -1.6), 48), at(tv, T_Q, T_DEUX))
    def post(img, cam):
        ov.paste(img, ov.pill("ET TOI, TU LES FERMES QUAND ?", 50, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_Q))
        card(img, [("1 · À LA NUIT", "🌙" if False else "18 H", GRN), ("2 · AU LIT", "23 H", HOT)], at(tv, T_Q + 0.6, T_Q + 1.6), 540, 1440, 760, None, hl=None, fs=56)
        if tv >= K("Écris-le") - 0.2: ov.paste(img, ov.pill("ÉCRIS 1 OU 2 EN COMMENTAIRE", 46, DARK), W / 2, 1680, scale=ov.pop(tv - K("Écris-le") + 0.2))
    return items, cam, env_bed(night=0.55, warm=0.3), post

def S6(tv):
    """2 · Rideaux épais au plus près de la vitre ; jamais devant le radiateur (rideau long qui couvre le radiateur = croix)."""
    t_m = K("Mais"); bad = tv >= t_m - 0.1
    items = scene(close_sh=1.0, close_cu=1.0 if bad else at(tv, T_DEUX + 0.3, T_DEUX + 1.5), long=bad, tv=tv)
    cam = cam_lerp(((WX - 0.5, 1.45, 1.9), (WX, 1.05, ZW), 58), ((WX - 0.4, 1.4, 1.6), (WX, 1.0, ZW), 56), at(tv, T_DEUX, T_TROIS))
    def post(img, cam):
        ov.paste(img, ov.pill("2 · RIDEAUX ÉPAIS", 60, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_DEUX))
        if not bad:
            if tv >= K("vitre", 2) - 0.3: ov.paste(img, ov.pill("AU PLUS PRÈS DE LA VITRE", 52, GRN), W / 2, 1480, scale=ov.pop(tv - K("vitre", 2) + 0.3))
            if tv >= K("couche", 2) - 0.3: ov.paste(img, ov.pill("+ UNE COUCHE D'AIR", 52, DARK), W / 2, 1600, scale=ov.pop(tv - K("couche", 2) + 0.3))
        else:
            x, y = proj(cam, (RADB[0], 0.4, RADB[2] + 0.1)); ov.glow(img, x, y, 260, (255, 90, 40), 0.4)
            ov.paste(img, ov.cross_icon(80), x, y, scale=ov.pop(tv - t_m + 0.1))
            ov.paste(img, ov.pill("JAMAIS DEVANT LE RADIATEUR", 52, HOT), W / 2, 1480, scale=ov.pop(tv - t_m + 0.1))
            if tv >= K("coincée") - 0.3: ov.paste(img, ov.pill("LA CHALEUR RESTE COINCÉE", 50, DARK), W / 2, 1600, scale=ov.pop(tv - K("coincée") + 0.3))
    return items, cam, env_bed(night=1.0), post

def S7(tv):
    """3 · Le matin, on rouvre en grand : soleil = chauffage gratuit (sud, ouest)."""
    op = at(tv, T_TROIS + 0.4, T_TROIS + 1.6)
    p = (WX - 0.6, 0, ZW + 0.9)
    items = scene(close_sh=1 - op, close_cu=1 - op, rog_kw=dict(pos=p, yaw=face(p, CAMP, 0.4), armR=(2.4, 0.3), armL=(2.4, 0.3), brow=0.3, mouth=talk(tv), blush=0.6), tv=tv)
    cam = cam_lerp(((0.9, 1.55, 1.6), (WX - 0.3, 1.25, ZW), 54), ((0.8, 1.5, 1.3), (WX - 0.3, 1.25, ZW), 50), at(tv, T_TROIS, T_CTA))
    def post(img, cam):
        ov.paste(img, ov.pill("3 · LE MATIN, ROUVRE EN GRAND", 52, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_TROIS))
        x, y = proj(cam, WINC); ov.glow(img, x, y, 380, (255, 220, 120), 0.35 * op)
        if tv >= K("soleil", 2) - 0.3: ov.paste(img, ov.pill("SOLEIL = CHAUFFAGE GRATUIT", 52, GRN), W / 2, 1480, scale=ov.pop(tv - K("soleil", 2) + 0.3))
        if tv >= K("sud") - 0.3: ov.paste(img, ov.pill("SURTOUT AU SUD ET À L'OUEST", 48, DARK), W / 2, 1600, scale=ov.pop(tv - K("sud") + 0.3))
        ov.tint(img, (255, 200, 110), 0.05 * op)
    return items, cam, env_bed(night=1 - op, warm=0.5 * op), post

def S9(tv):
    up = 0.3 + 2.1 * at(tv, T_CTA - 0.4, T_CTA)
    items = scene(close_sh=0.0, close_cu=0.0, rog_kw=dict(pos=ROG, yaw=face(ROG, CAMP, 0.0), armR=(up, 0.1), armL=(up, 0.1), brow=0.2,
                                                           mouth=max(talk(tv), 0.3) if tv < VEND else 0.5, blush=1.0), tv=tv)
    cam = cam_lerp(CAM_WIDE, ((0.4, 1.6, 2.3), (0.2, 1.2, -1.6), 54), at(tv, T_CTA, VEND + TAIL))
    def post(img, cam):
        ov.tint(img, (255, 160, 70), 0.04)
    return items, cam, env_bed(night=0.0, warm=0.4), post

SHOTS = [(T_RUE, S1), (T_WIN, S2), (T_UN, S3), (T_Q, S4), (T_DEUX, S5), (T_TROIS, S6), (T_CTA, S7), (99, S9)]

def sfx(P):
    P(aud.creak(0.9), 0.7, 0.5); P(aud.clunk(0.3, 160), 1.6, 0.6); P(aud.beep(0.12, 700), K("Erreur"), 0.5)
    P(aud.wind(2.0), T_RUE + 0.1, 0.35); P(aud.ding(), K("Trois"), 0.6); P(aud.pop(), K("troisième"), 0.4); P(aud.pop(), K("fait"), 0.4)
    P(aud.pop(), T_WIN, 0.5); P(aud.wind(1.5), K("file"), 0.3)
    P(aud.pop(), T_UN, 0.5); P(aud.pop(), K("Pas"), 0.4); P(aud.ding(), K("soleil"), 0.4)
    P(aud.creak(0.9), K("Selon") + 0.4, 0.5); P(aud.clunk(0.3, 160), K("Selon") + 1.6, 0.6); P(aud.whoosh(0.8), K("Selon") + 1.5, 0.3); P(aud.ding(), K("soixante"), 0.6)
    P(aud.pop(), T_Q, 0.5); P(aud.pop(), T_Q + 0.6, 0.4); P(aud.pop(), T_Q + 0.75, 0.4); P(aud.pop(), K("Écris-le"), 0.4)
    P(aud.pop(), T_DEUX, 0.5); P(aud.whoosh(0.8), T_DEUX + 0.3, 0.35); P(aud.pop(), K("vitre", 2), 0.4); P(aud.beep(0.12, 400), K("Mais"), 0.5)
    P(aud.pop(), T_TROIS, 0.5); P(aud.creak(0.9), T_TROIS + 0.4, 0.4); P(aud.ding(), K("soleil", 2), 0.6); P(aud.pop(), K("sud"), 0.4)
    P(aud.pop(), T_CTA, 0.5); P(aud.pop(), T_CTA + 0.3, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_volets')
