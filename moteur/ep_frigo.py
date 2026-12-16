"""Épisode : « Ton frigo réglé au plus froid ? Erreur ! » — 1 · 4 °C dans le réfrigérateur, −18 °C au congélateur, chaque degré en moins ≈ +5 %
de consommation (brochure ADEME sur l'étiquette énergie du froid ; Selectra, TotalEnergies) ; thermomètre au milieu, lecture le lendemain ;
2 · givre : au-delà de 3 mm, jusqu'à +30 % de consommation (Que Choisir) → dégivrer (vider, débrancher, bassine d'eau chaude, jamais d'objet
pointu) ; 3 · test de la feuille de papier dans la porte : si elle glisse, joint à nettoyer ou changer (consoGlobe, EDF, Engie)."""
from epcore import *
from set_cuisine import kitchen, env_kitchen, ZB, WM_X
from w_frigo import WORDS, VEND, M
from kit import make_K, make_talk, face, card
from PIL import ImageDraw

OFF, TAIL = 0.3, 3.0
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("Trois", "réglages,"), "3 RÉGLAGES"), (("Quatre", "degrés"), "4 °C"), (("moins", "dix-huit"), "−18 °C"), (("cinq", "pour", "cent"), "+5 %"),
         (("trois", "millimètres,"), "3 MM"), (("trente", "pour", "cent"), "+30 %")]
HL = {"FROID ?", "ERREUR !", "RIEN.", "3 RÉGLAGES", "TROISIÈME,", "NUIT,", "L'ANNÉE.", "PLUS", "UN", "TEMPÉRATURE.", "4 °C", "−18 °C", "FROID !", "+5 %",
      "THERMOMÈTRE", "COMMENTAIRE.", "DEUX", "GIVRE.", "3 MM", "MANTEAU,", "+30 %", "DÉGIVRE", "JAMAIS", "COUTEAU !", "TROIS", "FEUILLE.", "GLISSE",
      "FATIGUÉ", "COMMENTAIRE !"}
SUBS = build_subs(WORDS, MERGE)

T_PAY = K("Tu"); T_TURN = K("Le"); T_UN = K("Un"); T_Q = K("Et"); T_DEUX = K("Deux"); T_DEG = K("Alors"); T_TROIS = K("Trois", 2); T_CTA = K("Alors", 2)
HOOK = ("FRIGO AU PLUS FROID ?", "ERREUR !", T_PAY)
CTA = ("ET TON FRIGO : 1 · AU MAX", "OU 2 · AU MILIEU ?", T_CTA)

BLUE = (40, 120, 230); HOT = (232, 64, 52); DARK = (30, 30, 40); GRN = (40, 160, 80)
FX, FW, FH = 2.95, 0.62, 1.82; FZ = -0.4          # frigo : centre x, largeur, hauteur, face avant
ROG = (1.85, 0, 0.35); CAMP = (1.4, 1.5, 3.2)
CAM_WIDE = ((1.55, 1.5, 3.3), (2.35, 1.0, -0.5), 54)

def sub_y(tv):
    return 1330 if (T_UN <= tv < T_Q or T_DEUX <= tv < T_CTA) else 1080

# ---------------------------------------------------------------- frigo
_C = {}
def _m(k, f):
    if k not in _C: _C[k] = f()
    return _C[k]

def fridge_body():
    def f():
        wh = hexc('F4F6F8'); inn = hexc('E8F0F6')
        D = 0.58; zc = FZ - D / 2
        parts = [box(0.03, FH, D, wh).xf(T(FX - FW / 2 + 0.015, 0, zc)), box(0.03, FH, D, wh).xf(T(FX + FW / 2 - 0.015, 0, zc)),
                 box(FW, 0.03, D, wh).xf(T(FX, FH - 0.03, zc)), box(FW, 0.04, D, wh).xf(T(FX, 0, zc)),
                 box(FW, 0.06, D, hexc('C9CDD1')).xf(T(FX, 0.6, zc))]
        # intérieur vu porte ouverte
        parts += [box(FW - 0.06, FH - 0.74, 0.02, inn, emit=0.35).xf(T(FX, 0.66, FZ - D + 0.01)),
                  box(FW - 0.06, 0.56, 0.02, hexc('7F9AB0'), emit=0.1).xf(T(FX, 0.04, FZ - D + 0.01))]
        parts += [box(0.16, 0.1, 0.03, hexc(c)).xf(T(FX - 0.15 + 0.17 * k, 0.09, FZ - 0.25)) for k, c in enumerate(('3F7FBF', 'E8B400'))]
        parts += [box(FW - 0.08, 0.012, D - 0.05, hexc('B8D4EA')).xf(T(FX, y, FZ - 0.3)) for y in (0.95, 1.22, 1.5)]
        parts += [box(FW - 0.08, 0.012, D - 0.05, hexc('B8D4EA')).xf(T(FX, 0.32, FZ - 0.3))]
        # quelques aliments
        parts += [cylinder(0.035, 0.2, 8, hexc(c)).xf(T(FX - 0.2 + 0.09 * k, 0.962, FZ - 0.25)) for k, c in enumerate(('3FA34D', 'E8B400', 'D9443A'))]
        parts += [box(0.14, 0.09, 0.03, hexc('F2C230')).xf(T(FX + 0.15, 1.232, FZ - 0.25)), box(0.12, 0.12, 0.03, hexc('6F9FD8')).xf(T(FX - 0.12, 1.232, FZ - 0.25))]
        m = merge(parts); return m
    return _m('body', f)

def door_mesh(h):
    def f():
        c = hexc('F7F9FB')
        return merge([box(FW, h, 0.05, c).xf(T(-FW / 2, 0, 0.0)), box(0.03, h * 0.4, 0.03, hexc('9AA3AD')).xf(T(-FW + 0.06, h * 0.3, 0.05)),
                      box(FW - 0.04, h - 0.04, 0.008, hexc('D6DCE2')).xf(T(-FW / 2, 0.02, -0.004))])
    return _m('door%.2f' % h, f)

def fridge(top=0.0, bot=0.0, frost=0.0, empty=False, paper=None):
    """top / bot : ouverture des portes (0..1) ; frost : épaisseur de givre (0..1) ; paper : (x décalage) feuille pincée dans la porte."""
    out = [(fridge_body(), np.eye(4))]
    out.append((door_mesh(1.14), ch(T(FX + FW / 2, 0.66, FZ), Ry(1.7 * ease(top)))))
    out.append((door_mesh(0.58), ch(T(FX + FW / 2, 0.03, FZ), Ry(1.7 * ease(bot)))))
    if frost > 0.01:
        th = 0.015 + 0.07 * frost; fc = hexc('FFFFFF')
        k = ('frost', round(th, 3))
        m = _m(k, lambda: merge([jitter(box(FW - 0.06, th, 0.5, fc, emit=0.6), 0.05, 1).xf(T(FX, 0.6 - th, FZ - 0.3)),
                                 jitter(box(th, 0.56, 0.5, fc, emit=0.6), 0.05, 2).xf(T(FX - FW / 2 + 0.03 + th / 2, 0.04, FZ - 0.3)),
                                 jitter(box(th, 0.56, 0.5, fc, emit=0.6), 0.05, 3).xf(T(FX + FW / 2 - 0.03 - th / 2, 0.04, FZ - 0.3)),
                                 jitter(box(FW - 0.06, th, 0.5, fc, emit=0.6), 0.05, 4).xf(T(FX, 0.04, FZ - 0.3))]))
        out.append((m, np.eye(4)))
    if paper is not None:
        out.append((_m('paper', lambda: box(0.21, 0.3, 0.003, hexc('FFFFFF'), emit=0.2)), T(FX - FW / 2 - 0.1 + paper, 1.1, FZ + 0.03)))
    return out

def basin():
    return _m('basin', lambda: merge([cylinder(0.14, 0.09, 14, hexc('D9443A'), r2=0.17), cylinder(0.15, 0.005, 14, hexc('9CC8EC'), emit=0.4).xf(T(0, 0.07, 0))]))

def scene(rog_kw=None, tv=0.0, **kw):
    items = list(kitchen()) + fridge(**kw)
    if rog_kw is not None: items += rog(t=tv, **rog_kw)[0]
    return items

def dial(img, cx, cy, val, scale=1.0):
    """Molette du thermostat (1 à 7), aiguille sur `val`."""
    im = Image.new('RGBA', (360, 360), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.ellipse([10, 10, 350, 350], fill=(245, 247, 250, 245), outline=(0, 0, 0, 255), width=8)
    f = ov.font(44)
    for k in range(1, 8):
        a = math.radians(225 - (k - 1) * 45); x = 180 + 125 * math.cos(a); y = 180 - 125 * math.sin(a)
        l, t, r, b = d.textbbox((0, 0), str(k), font=f); d.text((x - (r - l) / 2 - l, y - (b - t) / 2 - t), str(k), font=f, fill=(232, 64, 52) if k == 7 else (40, 40, 50))
    a = math.radians(225 - (val - 1) * 45)
    d.line([180, 180, 180 + 90 * math.cos(a), 180 - 90 * math.sin(a)], fill=(40, 120, 230), width=16); d.ellipse([160, 160, 200, 200], fill=(40, 40, 50))
    ov.paste(img, im, cx, cy, scale=scale)

def bubble(img, cx, cy, txt, col, scale=1.0, size=92):
    ov.paste(img, ov.pill(txt, size, col), cx, cy, scale=scale)

# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : on tourne la molette à fond ; brume froide."""
    items = scene(top=0.85, tv=tv)
    items += smoke(tv, 0.0, tv, (FX - 0.1, 1.3, FZ + 0.05), 6, 2.0, (-0.08, -0.12, 0.25), 0.05, 0.02, 0.09, hexc('F2F8FF'), hexc('DDEBF7'), 3, emit=0.6)
    cam = cam_lerp(((FX - 0.9, 1.45, 1.6), (FX - 0.1, 1.2, FZ), 52), ((FX - 0.8, 1.4, 1.3), (FX - 0.1, 1.2, FZ), 50), at(tv, 0, T_PAY))
    def post(img, cam):
        v = 1 + 6 * ease(at(tv, 0.3, 1.2))
        dial(img, W / 2, 1450, v, scale=ov.pop(tv - 0.1))
        te = K("Erreur")
        if tv >= te - 0.1: ov.paste(img, ov.cross_icon(70), W / 2 + 230, 1300, scale=ov.pop(tv - te + 0.1))
    return items, cam, env_kitchen(), post

def S2(tv):
    """« Tu paies pour rien » + 3 réglages + boucle ouverte."""
    items = scene(rog_kw=dict(pos=ROG, yaw=face(ROG, CAMP, 0.0), armR=(0.3, 0.9), elbowR=1.5, armL=(0.2, 0.1), brow=-0.2, mouth=talk(tv)), tv=tv)
    cam = cam_lerp(CAM_WIDE, ((1.55, 1.5, 3.0), (2.3, 1.05, -0.5), 52), at(tv, T_PAY, T_TURN))
    def post(img, cam):
        tr = K("Trois")
        if tv < tr - 0.2:
            bubble(img, W / 2, 1480, "€ € € POUR RIEN", HOT, ov.pop(tv - T_PAY), 60)
        else:
            ov.paste(img, ov.text_img("3 RÉGLAGES", 130, ov.YEL), W / 2, 330, scale=ov.pop(tv - tr + 0.2, 0.2))
            t3 = K("troisième")
            if tv >= t3 - 0.2: ov.paste(img, ov.pill("LE 3e : PRESQUE PERSONNE", 52, HOT), W / 2, 1480, scale=ov.pop(tv - t3 + 0.2))
            tp = K("pense")
            if tv >= tp - 0.2: ov.paste(img, ov.pill("N'Y PENSE", 52, DARK), W / 2, 1600, scale=ov.pop(tv - tp + 0.2))
    return items, cam, env_kitchen(), post

def S3(tv):
    """Le frigo tourne jour et nuit : un des plus gros consommateurs."""
    items = scene(tv=tv)
    cam = cam_lerp(((FX - 1.2, 1.3, 1.9), (FX, 0.95, FZ), 50), ((FX - 0.9, 1.25, 1.5), (FX, 0.95, FZ), 48), at(tv, T_TURN, T_UN))
    def post(img, cam):
        ov.paste(img, ov.pill("24 H SUR 24, 365 JOURS", 60, BLUE), W / 2, 300, scale=ov.pop(tv - T_TURN))
        tc = K("C'est")
        if tv >= tc - 0.2: ov.paste(img, ov.pill("UN DES APPAREILS QUI CONSOMMENT LE PLUS", 40, DARK), W / 2, 1480, scale=ov.pop(tv - tc + 0.2))
    return items, cam, env_kitchen(), post

def S4(tv):
    """1 · 4 °C au frigo, −18 °C au congélateur ; −1 °C = +5 % (moment preuve)."""
    tq = K("Quatre"); tm = K("moins"); tc = K("Chaque"); tp = K("Pose")
    items = scene(top=at(tv, T_UN + 0.2, T_UN + 0.9), bot=at(tv, tm - 0.4, tm + 0.2) * (1 - at(tv, tc, tc + 0.5)), tv=tv)
    if tv >= tp - 0.3:
        items.append((_m('thermo', lambda: merge([box(0.05, 0.12, 0.012, hexc('FFFFFF')), cylinder(0.006, 0.09, 6, hexc('D9443A'), emit=0.6).xf(T(0, 0.015, 0.008))])), T(FX, 1.24, FZ - 0.2)))
    cam = cam_lerp(((FX - 0.6, 1.2, 1.3), (FX, 0.95, FZ), 50), ((FX - 0.5, 1.15, 1.1), (FX, 0.95, FZ), 48), at(tv, T_UN, T_Q))
    def post(img, cam):
        ov.paste(img, ov.pill("1 · LA BONNE TEMPÉRATURE", 56, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_UN))
        if tv < tc - 0.2:
            if tv >= tq - 0.2: bubble(img, W / 2 - 250, 1480, "FRIGO 4 °C", GRN, ov.pop(tv - tq + 0.2), 50)
            if tv >= tm - 0.2: bubble(img, W / 2 + 200, 1480, "CONGÉL. −18 °C", BLUE, ov.pop(tv - tm + 0.2), 50)
            tpf = K("Pas")
            if tv >= tpf - 0.2: ov.paste(img, ov.pill("PAS PLUS FROID", 56, HOT), W / 2, 1610, scale=ov.pop(tv - tpf + 0.2))
        elif tv < tp - 0.3:
            ov.paste(img, ov.text_img("−1 °C = +5 %", 130, ov.YEL), W / 2, 1480, scale=ov.pop(tv - tc + 0.2, 0.2))
            ov.paste(img, ov.pill("DE CONSOMMATION (ADEME)", 46, DARK), W / 2, 1630, scale=ov.pop(tv - tc - 0.2))
        else:
            x, y = proj(cam, (FX, 1.3, FZ)); ov.readout(img, x + 170, y - 40, "4 °C", (40, 160, 80))
            ov.paste(img, ov.pill("THERMOMÈTRE AU MILIEU", 52, GRN), W / 2, 1480, scale=ov.pop(tv - tp + 0.3))
    return items, cam, env_kitchen(), post

def S5(tv):
    """Question à commenter."""
    items = scene(rog_kw=dict(pos=ROG, yaw=face(ROG, CAMP, 0.0), armR=(0.3, 0.9), elbowR=1.5, armL=(0.2, 0.1), brow=0.3, mouth=talk(tv)), tv=tv)
    cam = cam_lerp(CAM_WIDE, ((1.55, 1.5, 3.0), (2.3, 1.05, -0.5), 52), at(tv, T_Q, T_DEUX))
    def post(img, cam):
        ov.paste(img, ov.pill("ET TON FRIGO, RÉGLÉ COMMENT ?", 50, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_Q))
        card(img, [("1 · AU PLUS FROID", "7", HOT), ("2 · AU MILIEU", "4", GRN)], at(tv, T_Q + 0.6, T_Q + 1.6), 540, 1440, 760, None, fs=56)
        te = K("Écris-le")
        if tv >= te - 0.2: ov.paste(img, ov.pill("ÉCRIS 1 OU 2 EN COMMENTAIRE", 46, DARK), W / 2, 1680, scale=ov.pop(tv - te + 0.2))
    return items, cam, env_kitchen(), post

def S6(tv):
    """2 · Le givre : il s'épaissit ; au-delà de 3 mm, jusqu'à +30 %."""
    tt = K("trois"); t30 = K("trente")
    items = scene(bot=at(tv, T_DEUX, T_DEUX + 0.6), frost=0.2 + 0.8 * at(tv, T_DEUX + 0.5, t30), tv=tv)
    cam = cam_lerp(((FX - 0.15, 0.95, 0.95), (FX, 0.32, FZ), 50), ((FX - 0.1, 0.85, 0.75), (FX, 0.32, FZ), 48), at(tv, T_DEUX, T_DEG))
    def post(img, cam):
        ov.paste(img, ov.pill("2 · LE GIVRE", 64, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_DEUX))
        if tv >= tt - 0.2: bubble(img, W / 2, 1480, "PLUS DE 3 MM ?", BLUE, ov.pop(tv - tt + 0.2), 60)
        if tv >= t30 - 0.3:
            ov.paste(img, ov.text_img("JUSQU'À +30 %", 120, ov.YEL), W / 2, 1640, scale=ov.pop(tv - t30 + 0.3, 0.2))
    return items, cam, env_kitchen(), post

def S7(tv):
    """Dégivrer : vider, débrancher, bassine d'eau chaude, patienter ; jamais de couteau."""
    tb = K("bassine"); tj = K("Jamais")
    melt = at(tv, tb + 0.5, tj)
    items = scene(bot=1.0, frost=1.0 - 0.9 * melt, tv=tv)
    if tv >= tb - 0.3:
        items.append((basin(), T(FX, 0.06, FZ + 0.0)))
        items += smoke(tv, tb, tv, (FX, 0.16, FZ + 0.0), 6, 1.6, (0.0, 0.14, 0.03), 0.04, 0.02, 0.06, hexc('FFFFFF'), hexc('EAF2F8'), 5, emit=0.6)
    cam = cam_lerp(((FX - 0.15, 0.95, 0.95), (FX, 0.32, FZ), 50), ((FX - 0.1, 0.85, 0.75), (FX, 0.32, FZ), 48), at(tv, T_DEG, T_TROIS))
    def post(img, cam):
        ov.paste(img, ov.pill("2 · ON DÉGIVRE", 64, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_DEG))
        steps = [("vide", "VIDE"), ("débranche", "DÉBRANCHE"), ("bassine", "EAU CHAUDE"), ("patiente", "PATIENCE")]
        cur = [(k, w, lab) for k, (w, lab) in enumerate(steps) if tv >= K(w) - 0.2]
        if cur and tv < tj - 0.2:
            k, w, lab = cur[-1]
            ov.paste(img, ov.pill(f"{k + 1}/4 · {lab}", 60, GRN if k < 3 else DARK), W / 2, 1480, scale=ov.pop(tv - K(w) + 0.2))
        if tv >= tj - 0.2:
            ov.paste(img, ov.pill("JAMAIS DE COUTEAU", 60, HOT), W / 2, 1480, scale=ov.pop(tv - tj + 0.2))
            ov.paste(img, ov.cross_icon(60), W / 2 + 360, 1480, scale=ov.pop(tv - tj + 0.2))
    return items, cam, env_kitchen(), post

def S8(tv):
    """3 · Le test de la feuille : porte fermée sur une feuille, on tire ; elle glisse = joint fatigué."""
    tg = K("glisse"); tf = K("Ferme")
    pull = -0.35 * ease(at(tv, tg - 0.3, tg + 0.5))
    items = scene(top=0.25 * (1 - at(tv, tf + 0.2, tf + 0.8)), paper=pull if tv >= tf else None, tv=tv)
    cam = cam_lerp(((FX - 1.3, 1.35, 0.9), (FX - 0.35, 1.2, FZ), 50), ((FX - 1.15, 1.3, 0.75), (FX - 0.35, 1.2, FZ), 48), at(tv, T_TROIS, T_CTA))
    def post(img, cam):
        ov.paste(img, ov.pill("3 · LE TEST DE LA FEUILLE", 56, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_TROIS))
        tt = K("tire")
        if tt - 0.2 <= tv < tg - 0.3: ov.paste(img, ov.pill("FERME LA PORTE ET TIRE", 52, DARK), W / 2, 1480, scale=ov.pop(tv - tt + 0.2))
        if tv >= tg - 0.3:
            ov.paste(img, ov.pill("ELLE GLISSE = JOINT FATIGUÉ", 52, HOT), W / 2, 1480, scale=ov.pop(tv - tg + 0.3))
            tn = K("nettoie")
            if tv >= tn - 0.2: ov.paste(img, ov.pill("ON LE NETTOIE OU ON LE CHANGE", 48, GRN), W / 2, 1600, scale=ov.pop(tv - tn + 0.2))
    return items, cam, env_kitchen(), post

def S9(tv):
    up = 0.3 + 2.1 * at(tv, T_CTA - 0.4, T_CTA)
    items = scene(rog_kw=dict(pos=ROG, yaw=face(ROG, CAMP, 0.0), armR=(up, 0.1), armL=(up, 0.1), brow=0.2,
                              mouth=max(talk(tv), 0.3) if tv < VEND else 0.5, blush=1.0), tv=tv)
    cam = cam_lerp(CAM_WIDE, ((1.55, 1.5, 3.0), (2.3, 1.05, -0.5), 52), at(tv, T_CTA, VEND + TAIL))
    def post(img, cam):
        ov.tint(img, (255, 160, 70), 0.04)
    return items, cam, env_kitchen(), post

SHOTS = [(T_PAY, S1), (T_TURN, S2), (T_UN, S3), (T_Q, S4), (T_DEUX, S5), (T_DEG, S6), (T_TROIS, S7), (T_CTA, S8), (99, S9)]

def sfx(P):
    P(aud.clunk(0.3, 300), 0.4, 0.5); P(aud.tick(), 0.7, 0.5); P(aud.tick(), 1.0, 0.5); P(aud.hiss(1.4), 0.2, 0.25); P(aud.beep(0.12, 700), K("Erreur"), 0.5)
    P(aud.pop(), T_PAY, 0.5); P(aud.ding(), K("Trois"), 0.6); P(aud.pop(), K("troisième"), 0.4); P(aud.pop(), K("pense"), 0.4)
    P(aud.pop(), T_TURN, 0.5); P(aud.pop(), K("C'est"), 0.4)
    P(aud.pop(), T_UN, 0.5); P(aud.creak(0.6), T_UN + 0.2, 0.3); P(aud.pop(), K("Quatre"), 0.4); P(aud.pop(), K("moins"), 0.4); P(aud.ding(), K("Chaque"), 0.6); P(aud.pop(), K("Pose"), 0.4)
    P(aud.pop(), T_Q, 0.5); P(aud.pop(), T_Q + 0.6, 0.4); P(aud.pop(), T_Q + 0.75, 0.4); P(aud.pop(), K("Écris-le"), 0.4)
    P(aud.pop(), T_DEUX, 0.5); P(aud.creak(0.6), T_DEUX, 0.3); P(aud.pop(), K("trois"), 0.4); P(aud.ding(), K("trente"), 0.6)
    P(aud.pop(), T_DEG, 0.5); P(aud.pop(), K("vide"), 0.4); P(aud.pop(), K("débranche"), 0.4); P(aud.pop(), K("bassine"), 0.4); P(aud.hiss(1.5), K("bassine") + 0.2, 0.2); P(aud.beep(0.12, 400), K("Jamais"), 0.5)
    P(aud.pop(), T_TROIS, 0.5); P(aud.clunk(0.3, 250), K("Ferme") + 0.8, 0.5); P(aud.whoosh(0.5), K("glisse"), 0.4); P(aud.pop(), K("nettoie"), 0.4)
    P(aud.pop(), T_CTA, 0.5); P(aud.pop(), T_CTA + 0.3, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_frigo')
