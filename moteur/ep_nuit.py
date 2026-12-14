"""Épisode : « Tu coupes le chauffage la nuit ? Erreur ! » — la nuit on baisse (16-17 °C en chambre, ADEME), on ne coupe pas (murs froids,
relance à fond le matin) ; chaque degré en moins ≈ 7 % de consommation de chauffage (ADEME, ministère de la Transition écologique) :
21 → 19 °C ≈ 14 % ; programmateur : baisse 30 min avant le coucher, remonte 30 min avant le réveil ; absence de plus de 2 jours : hors-gel.
Sources : ADEME (agirpourlatransition.ademe.fr, infographie thermostat programmable), fiche Plan sobriété (ecologie.gouv.fr)."""
from epcore import *
from set_bed import outside, bedroom, sashes, env_bed, sleeper, TABLE, RADB, ZW
from w_nuit import WORDS, VEND, M
from kit import make_K, make_talk, face, card
from PIL import ImageDraw

OFF, TAIL = 0.3, 3.0
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("trois", "réglages,"), "3 RÉGLAGES"), (("dix-sept", "degrés"), "17 °C"), (("sept", "pour", "cent"), "7 %"),
         (("vingt", "et", "un"), "21"), (("dix-neuf", "degrés"), "19 °C"), (("quatorze", "pour", "cent."), "14 %"),
         (("une", "demi-heure"), "30 MIN"), (("deux", "jours,"), "2 JOURS")]
HL = {"COUPES", "NUIT ?", "ERREUR !", "ROGER.", "3 RÉGLAGES", "TROISIÈME,", "UN", "COUPE", "BAISSE.", "SEIZE", "17 °C", "MURS", "FOND",
      "UN,", "DEUX,", "BAISSES ?", "COMMENTAIRE.", "DEUX", "MOINS,", "7 %", "21", "19 °C", "14 %", "TROIS", "PROGRAMMATEUR.", "30 MIN",
      "CHAUD,", "HORS-GEL.", "2 JOURS", "BAISSE", "REMONTE"}
SUBS = build_subs(WORDS, MERGE)

ETS = [w[1] for w in WORDS if w[0] == 'Et']
T_SALUT = K("Salut"); T_UN = K("Un"); T_SI = K("Si"); T_Q = ETS[0]; T_DEUX = K("Deux"); T_TROIS = K("Trois"); T_ABS = ETS[1]; T_CTA = K("Alors")
HOOK = ("TU COUPES LE CHAUFFAGE", "LA NUIT ? ERREUR !", T_SALUT)
CTA = ("ET TOI : 1 TU COUPES,", "2 TU BAISSES ?", T_CTA)

BLUE = (40, 120, 230); HOT = (232, 64, 52); DARK = (30, 30, 40); GRN = (40, 160, 80)
ROG = (0.2, 0, -0.6); CAMP = (0.4, 1.5, 2.6)
THERMO = np.array((-0.55, 1.45, ZW + 0.04))       # thermostat d'ambiance sur le mur du fond, à gauche de la fenêtre
CAM_WIDE = ((0.4, 1.6, 2.6), (0.1, 1.15, -1.6), 56)
CAM_BED = ((-1.3, 1.6, 0.4), (-2.7, 0.85, -1.5), 48)

_TH = {}
def thermo_mesh():
    if 'm' not in _TH:
        _TH['m'] = merge([box(0.2, 0.13, 0.03, hexc('F4F4F0')), box(0.15, 0.07, 0.01, hexc('1E2A36'), emit=0.6).xf(T(0, 0.04, 0.03))])
    return _TH['m']

def scene(win=0.0, rog_kw=None, sleep=False, tv=0.0):
    items = list(outside()) + list(bedroom()) + sashes(win) + [(thermo_mesh(), T(*THERMO))]
    if sleep: items += sleeper(tv, mouth=0.1)
    if rog_kw is not None: items += rog(t=tv, **rog_kw)[0]
    return items

def panel(img, cx, cy, temp, col, label=None, scale=1.0, w=640):
    """Écran de thermostat : grande température + petite ligne d'état."""
    h = 300 if label else 230
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, w - 1, h - 1], 46, fill=(246, 246, 242, 250), outline=(0, 0, 0, 255), width=7)
    d.rounded_rectangle([26, 24, w - 27, 206], 30, fill=(22, 34, 46, 255))
    fz = 130
    while True:
        f = ov.font(fz); l, t, r, b = d.textbbox((0, 0), temp, font=f)
        if r - l <= w - 90 or fz <= 60: break
        fz -= 6
    d.text((w / 2 - (r - l) / 2 - l, 115 - (b - t) / 2 - t), temp, font=f, fill=col)
    if label:
        fs = 46
        while True:
            f2 = ov.font(fs); l, t, r, b = d.textbbox((0, 0), label, font=f2)
            if r - l <= w - 50 or fs <= 28: break
            fs -= 2
        d.text((w / 2 - (r - l) / 2 - l, 252 - (b - t) / 2 - t), label, font=f2, fill=(30, 30, 30))
    ov.paste(img, im, cx, cy, scale=scale)

def moon(img, x, y, r, a=1.0):
    im = Image.new('RGBA', (2 * r + 8, 2 * r + 8), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.ellipse([4, 4, 2 * r + 4, 2 * r + 4], fill=(255, 236, 160, int(255 * a)))
    d.ellipse([4 + r * 0.55, 4 - r * 0.15, 2 * r + 4 + r * 0.55, 2 * r + 4 - r * 0.15], fill=(0, 0, 0, 0))
    ov.comp(img, im, x - r - 4, y - r - 4)

def timeline(img, u, tv, t_b, t_r, cy=1440):
    """Programme de la nuit : 19 °C → 17 °C (30 min avant le coucher) → 19 °C (30 min avant le réveil)."""
    if u <= 0: return
    w, h = 940, 330
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, w - 1, h - 1], 40, fill=(255, 255, 255, 244), outline=(0, 0, 0, 255), width=6)
    x0, x1, yh, yl = 70, w - 70, 120, 220
    xs = [x0, 250, 330, 610, 690, x1]
    ys = [yh, yh, yl, yl, yh, yh]
    k = clamp01(u)
    n = int(1 + k * (len(xs) - 1)); pts = list(zip(xs[:n], ys[:n]))
    if n < len(xs):
        f = k * (len(xs) - 1) - (n - 1); pts.append((lerp(xs[n - 1], xs[n], f), lerp(ys[n - 1], ys[n], f)))
    d.line(pts, fill=(232, 120, 40), width=12, joint='curve')
    fs = ov.font(40)
    d.text((x0, 40), "19 °C", font=fs, fill=(232, 64, 52)); d.text((400, 240), "17 °C", font=fs, fill=(40, 120, 230))
    if tv >= t_b: d.text((180, 260), "22 H 30", font=ov.font(36), fill=(30, 30, 30))
    if tv >= t_r: d.text((620, 260), "6 H 30", font=ov.font(36), fill=(30, 30, 30)); d.text((x1 - 130, 40), "19 °C", font=fs, fill=(232, 64, 52))
    ov.paste(img, im, W / 2, cy, scale=ov.pop(u, 0.18))

# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : la nuit, Roger éteint le thermostat (OFF)."""
    p = (0.1, 0, -1.8)
    reach = ease(at(tv, 0.1, 0.6))
    items = scene(rog_kw=dict(pos=p, yaw=face(p, THERMO, 0.8), armR=(0.3 + 1.3 * reach, 0.2), elbowR=0.3, armL=(0.2, 0.1), brow=-0.3, mouth=talk(tv)), tv=tv)
    cam = cam_lerp(((-0.75, 1.6, 0.8), (-0.2, 1.15, -2.2), 54), ((-0.7, 1.55, 0.4), (-0.25, 1.2, -2.2), 50), at(tv, 0, T_SALUT))
    def post(img, cam):
        x, y = proj(cam, THERMO); ov.ring(img, x, y, 110, 90, at(tv, 0.2, 0.7), ov.YEL, 12)
        off = tv >= 0.65
        panel(img, W / 2, 1460, "OFF" if off else "19 °C", (150, 160, 170) if off else (255, 170, 80), "CHAUFFAGE COUPÉ" if off else None,
              scale=ov.pop(tv - 0.05))
        if tv >= K("Erreur") - 0.1: ov.paste(img, ov.cross_icon(70), W / 2 + 280, 1360, scale=ov.pop(tv - K("Erreur") + 0.1))
    return items, cam, env_bed(night=1.0), post

def S2(tv):
    point = tv >= T_SALUT + 0.9
    items = scene(rog_kw=dict(pos=ROG, yaw=face(ROG, CAMP, 0.0), armR=(0.3, 0.9) if point else (2.6, 0.2), elbowR=1.5 if point else 0.0,
                              armL=(0.2, 0.1), brow=0.2, mouth=talk(tv)), tv=tv)
    cam = cam_lerp(CAM_WIDE, ((0.4, 1.6, 2.2), (0.1, 1.2, -1.6), 54), at(tv, T_SALUT, T_UN))
    def post(img, cam):
        if tv >= K("réglages") - 0.3: ov.paste(img, ov.text_img("3 RÉGLAGES", 130, ov.YEL), W / 2, 330, scale=ov.pop(tv - K("réglages") + 0.3, 0.2))
        if tv >= K("troisième") - 0.2: ov.paste(img, ov.pill("LE 3e : PRESQUE PERSONNE", 50, HOT), W / 2, 1480, scale=ov.pop(tv - K("troisième") + 0.2))
        if tv >= K("l'utilise") - 0.2: ov.paste(img, ov.pill("NE L'UTILISE", 50, DARK), W / 2, 1600, scale=ov.pop(tv - K("l'utilise") + 0.2))
    return items, cam, env_bed(night=0.6), post

def S3(tv):
    """1 · On baisse, on ne coupe pas : 16-17 °C dans la chambre, Roger dort."""
    t_b = K("baisse"); t_s = K("Seize")
    items = scene(sleep=True, tv=tv)
    cam = cam_lerp(CAM_BED, ((-1.4, 1.55, 0.2), (-2.7, 0.85, -1.5), 45), at(tv, T_UN, T_SI))
    def post(img, cam):
        ov.paste(img, ov.pill("1 · ON BAISSE, ON NE COUPE PAS", 50, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_UN))
        if tv >= t_b - 0.2:
            v = lerp(19, 17, ease(at(tv, t_b, t_b + 1.0)))
            panel(img, W / 2, 1460, f"{v:.0f} °C", (120, 190, 255), "CHAMBRE, LA NUIT", scale=ov.pop(tv - t_b + 0.2))
        if tv >= t_s - 0.2: ov.paste(img, ov.pill("16 À 17 °C : PARFAIT POUR DORMIR", 44, GRN), W / 2, 1700, scale=ov.pop(tv - t_s + 0.2))
        moon(img, 880, 560, 50)
        x, y = proj(cam, (-2.75, 1.05, -1.5)); ov.paste(img, ov.text_img("Z", 70, ov.WHITE), x + 40 + 20 * math.sin(tv * 2), y - 60 - 30 * ((tv * 0.8) % 1), scale=0.8)
    return items, cam, env_bed(night=1.0), post

def S4(tv):
    """Si tu coupes : les murs refroidissent (bleu), et le matin le chauffage tourne à fond."""
    t_m = K("matin"); t_f = K("fond")
    morning = tv >= t_m - 0.2
    items = scene(tv=tv)
    cam = cam_lerp(((1.3, 1.5, 0.6), (0.3, 1.0, -2.3), 50), ((1.1, 1.4, 0.2), (0.5, 0.8, -2.3), 46), at(tv, T_SI, T_Q))
    def post(img, cam):
        if not morning:
            ov.paste(img, ov.pill("SI TU COUPES TOUT…", 54, DARK), W / 2, 300, scale=ov.pop(tv - T_SI))
            k = at(tv, T_SI + 0.3, t_m - 0.3)
            ov.tint(img, (90, 150, 255), 0.22 * k)
            if tv >= K("murs") - 0.2:
                panel(img, W / 2, 1460, f"{lerp(19, 13, ease(k)):.0f} °C", (120, 190, 255), "LES MURS REFROIDISSENT", scale=ov.pop(tv - K("murs") + 0.2))
        else:
            ov.paste(img, ov.pill("LE MATIN : TOUT À RATTRAPER", 50, HOT), W / 2, 300, scale=ov.pop(tv - t_m + 0.2))
            x, y = proj(cam, (RADB[0], 0.45, RADB[2])); ov.glow(img, x, y, 300, (255, 100, 40), 0.55 * at(tv, t_m, t_m + 0.6))
            if tv >= t_f - 0.3: ov.paste(img, ov.text_img("À FOND !", 130, ov.YEL), W / 2, 1460, scale=ov.pop(tv - t_f + 0.3, 0.2))
            if tv >= K("final") - 0.3: ov.paste(img, ov.pill("TU GAGNES BIEN MOINS QUE TU CROIS", 44, DARK), W / 2, 1640, scale=ov.pop(tv - K("final") + 0.3))
    return items, cam, env_bed(night=0.0 if morning else 1.0, warm=1.0 if morning else 0.0), post

def S5(tv):
    """Question à commenter : 1 tu coupes, 2 tu baisses."""
    items = scene(rog_kw=dict(pos=ROG, yaw=face(ROG, CAMP, 0.0), armR=(0.3, 0.9), elbowR=1.5, armL=(0.2, 0.1), brow=0.3, mouth=talk(tv)), tv=tv)
    cam = cam_lerp(((0.3, 1.6, 2.0), (0.2, 1.2, -1.6), 50), ((0.3, 1.6, 1.7), (0.2, 1.25, -1.6), 48), at(tv, T_Q, T_DEUX))
    def post(img, cam):
        ov.paste(img, ov.pill("ET TOI, LA NUIT ?", 60, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_Q))
        rows = [("1 · TU COUPES", "❄", BLUE), ("2 · TU BAISSES", "🌙", GRN)]
        rows = [("1 · TU COUPES", "", BLUE), ("2 · TU BAISSES", "", GRN)]
        card(img, rows, at(tv, T_Q + 0.6, T_Q + 1.6), 540, 1440, 760, None, hl=None, fs=56)
        if tv >= K("Écris-le") - 0.2: ov.paste(img, ov.pill("ÉCRIS 1 OU 2 EN COMMENTAIRE", 46, DARK), W / 2, 1680, scale=ov.pop(tv - K("Écris-le") + 0.2))
    return items, cam, env_bed(night=0.5), post

def S6(tv):
    """2 · Chaque degré en moins ≈ 7 % ; 21 → 19 °C ≈ 14 %."""
    t_p = K("Passe"); t_q = K("quatorze")
    items = scene(tv=tv)
    cam = cam_lerp(((-0.1, 1.55, -0.6), (-0.55, 1.4, -2.3), 40), ((-0.2, 1.5, -0.9), (-0.55, 1.42, -2.3), 36), at(tv, T_DEUX, T_TROIS))
    def post(img, cam):
        ov.paste(img, ov.pill("2 · CHAQUE DEGRÉ COMPTE", 56, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_DEUX))
        if tv < t_p - 0.2:
            if tv >= K("moins") - 0.3: ov.paste(img, ov.text_img("− 1 °C", 130, ov.WHITE), W / 2, 1380, scale=ov.pop(tv - K("moins") + 0.3, 0.2))
            if tv >= K("sept") - 0.2: ov.paste(img, ov.text_img("≈ − 7 % DE CHAUFFAGE", 84, ov.YEL), W / 2, 1540, scale=ov.pop(tv - K("sept") + 0.2, 0.2))
        else:
            v = lerp(21, 19, ease(at(tv, t_p + 0.6, t_p + 1.8)))
            panel(img, W / 2, 1420, f"{v:.0f} °C", (255, 170, 80), "SALON", scale=ov.pop(tv - t_p + 0.2))
            if tv >= t_q - 0.3: ov.paste(img, ov.pill("≈ − 14 % SUR LA FACTURE", 56, GRN), W / 2, 1680, scale=ov.pop(tv - t_q + 0.3))
    return items, cam, env_bed(), post

def S7(tv):
    """3 · Le programmateur : baisse 30 min avant le coucher, remonte 30 min avant le réveil ; lever au chaud."""
    t_b = K("baisse", 2); t_r = K("remonte"); t_l = K("lèves")
    wake = tv >= t_l - 0.2
    if tv < t_b - 0.4:
        items = scene(tv=tv)
        cam = cam_lerp(((-0.1, 1.55, -0.6), (-0.55, 1.4, -2.3), 40), ((-0.2, 1.5, -0.95), (-0.55, 1.42, -2.3), 36), at(tv, T_TROIS, t_b))
    elif not wake:
        items = scene(sleep=tv >= t_b, tv=tv)
        cam = cam_lerp(CAM_BED, ((-1.4, 1.55, 0.2), (-2.7, 0.85, -1.5), 45), at(tv, t_b, t_l))
    else:
        p = (-0.9, 0, -0.6)
        items = scene(rog_kw=dict(pos=p, yaw=face(p, CAMP, 0.2), armR=(2.4, 0.3), armL=(2.4, 0.3), brow=0.3, mouth=talk(tv), blush=0.6), tv=tv)
        cam = cam_lerp(((0.3, 1.6, 2.5), (-0.6, 1.1, -1.4), 54), ((0.2, 1.6, 2.2), (-0.6, 1.15, -1.4), 52), at(tv, t_l, T_ABS))
    def post(img, cam):
        ov.paste(img, ov.pill("3 · LE PROGRAMMATEUR", 58, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_TROIS))
        if tv < t_b - 0.4:
            panel(img, W / 2, 1460, "AUTO", (120, 220, 140), "MODE PROGRAMMÉ", scale=ov.pop(tv - T_TROIS - 0.3))
        if not wake:
            if tv >= K("seule") - 0.3: ov.paste(img, ov.pill("RÉGLÉ UNE SEULE FOIS", 50, DARK), W / 2, 420, scale=ov.pop(tv - K("seule") + 0.3))
            if K("économies") - 0.3 <= tv < K("baisse", 2) - 0.2: ov.paste(img, ov.pill("IL FAIT LES ÉCONOMIES POUR TOI", 46, GRN), W / 2, 1650, scale=ov.pop(tv - K("économies") + 0.3))
            timeline(img, at(tv, t_b - 0.2, t_r + 2.0), tv, t_b, t_r)
            if tv >= t_b: moon(img, 880, 560, 50, min(1.0, (tv - t_b) * 2))
        else:
            ov.paste(img, ov.pill("RÉVEIL AU CHAUD", 60, GRN), W / 2, 1480, scale=ov.pop(tv - t_l + 0.2))
            ov.paste(img, ov.pill("SANS RIEN TOUCHER", 52, DARK), W / 2, 1600, scale=ov.pop(tv - t_l - 0.4))
            ov.tint(img, (255, 170, 80), 0.06)
    return items, cam, env_bed(night=0.0 if wake else (1.0 if tv >= t_b else 0.4), warm=0.7 if wake else 0.0), post

def S8(tv):
    """Absent plus de 2 jours : mode hors-gel."""
    t_h = K("hors-gel")
    items = scene(tv=tv)
    cam = cam_lerp(((-0.1, 1.55, -0.6), (-0.55, 1.4, -2.3), 40), ((-0.15, 1.5, -0.85), (-0.55, 1.42, -2.3), 37), at(tv, T_ABS, T_CTA))
    def post(img, cam):
        ov.paste(img, ov.pill("BONUS : TU PARS + DE 2 JOURS ?", 48, BLUE), W / 2, 300, scale=ov.pop(tv - T_ABS))
        if tv >= t_h - 0.3: panel(img, W / 2, 1460, "❄ 8 °C" if False else "HORS-GEL", (120, 190, 255), "MODE ABSENCE", scale=ov.pop(tv - t_h + 0.3), w=640)
        ov.snow(img, tv, 0.5)
    return items, cam, env_bed(), post

def S9(tv):
    up = 0.3 + 2.1 * at(tv, T_CTA - 0.4, T_CTA)
    items = scene(rog_kw=dict(pos=ROG, yaw=face(ROG, CAMP, 0.0), armR=(up, 0.1), armL=(up, 0.1), brow=0.2,
                              mouth=max(talk(tv), 0.3) if tv < VEND else 0.5, blush=1.0), tv=tv)
    cam = cam_lerp(CAM_WIDE, ((0.4, 1.6, 2.3), (0.1, 1.2, -1.6), 54), at(tv, T_CTA, VEND + TAIL))
    def post(img, cam):
        ov.tint(img, (255, 160, 70), 0.04)
    return items, cam, env_bed(night=0.5), post

SHOTS = [(T_SALUT, S1), (T_UN, S2), (T_SI, S3), (T_Q, S4), (T_DEUX, S5), (T_TROIS, S6), (T_ABS, S7), (T_CTA, S8), (99, S9)]

def sfx(P):
    P(aud.clunk(0.3, 160), 0.6, 0.5); P(aud.beep(0.12, 400), 0.65, 0.5); P(aud.beep(0.12, 700), K("Erreur"), 0.5)
    P(aud.riser(1.0), T_SALUT + 0.2, 0.3); P(aud.ding(), K("réglages"), 0.6); P(aud.pop(), K("troisième"), 0.4); P(aud.pop(), K("l'utilise"), 0.4)
    P(aud.pop(), T_UN, 0.5); [P(aud.tick(), K("baisse") + 0.2 + 0.25 * k, 0.6) for k in range(2)]; P(aud.ding(), K("Seize"), 0.5)
    P(aud.pop(), T_SI, 0.5); P(aud.wind(2.0), T_SI + 0.4, 0.3); P(aud.thud(0.3, 110), K("matin"), 0.5); P(aud.hiss(1.2), K("fond"), 0.3)
    P(aud.pop(), T_Q, 0.5); P(aud.pop(), T_Q + 0.6, 0.4); P(aud.pop(), T_Q + 0.75, 0.4); P(aud.pop(), K("Écris-le"), 0.4)
    P(aud.pop(), T_DEUX, 0.5); P(aud.pop(), K("moins"), 0.4); P(aud.ding(), K("sept"), 0.5)
    [P(aud.tick(), K("Passe") + 0.7 + 0.5 * k, 0.6) for k in range(2)]; P(aud.ding(), K("quatorze"), 0.6)
    P(aud.pop(), T_TROIS, 0.5); P(aud.pop(), K("seule"), 0.4); P(aud.beep(0.12, 500), K("baisse", 2), 0.4); P(aud.beep(0.12, 800), K("remonte"), 0.4)
    P(aud.ding(), K("lèves"), 0.6)
    P(aud.pop(), T_ABS, 0.5); P(aud.wind(1.5), T_ABS + 0.2, 0.25); P(aud.ding(), K("hors-gel"), 0.5)
    P(aud.pop(), T_CTA, 0.5); P(aud.pop(), T_CTA + 0.3, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_nuit')
