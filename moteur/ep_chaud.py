"""Épisode : « Ta chaudière s'est coupée ? » — lire le manomètre, remettre la pression (1 à 1,5 bar à froid), quand appeler un pro."""
from epcore import *
from ep_rad import radiator, boiler, thermostat, purge_key, env_r, BOIL, RAD_X, RAD_Y, RAD_Z, RW_, RH_, SCREW_W
from w_chaud import WORDS, VEND, M

OFF, TAIL = 0.3, 3.0

def K(word, n=1):
    """Début du n-ième mot `word` (sans ponctuation, casse respectée)."""
    c = 0
    for w, s, e in WORDS:
        if w.strip(',.…:;?!') == word:
            c += 1
            if c == n: return s
    raise KeyError(word)

MERGE = [(("trois", "gestes,"), "3 GESTES"), (("un", "bar", "et", "demi."), "1,5 BAR"), (("un", "bar", "et", "demi,"), "1,5 BAR"),
         (("un", "bar,"), "1 BAR"), (("une", "fois", "par", "an."), "1 FOIS PAR AN")]
HL = {"CHAUDIÈRE", "COUPÉE", "FROIDS", "CADRAN", "ROGER", "PRESSION", "3 GESTES", "DÉPANNEUR", "MANOMÈTRE", "1 BAR", "SÉCURITÉ", "UN", "FROID",
      "ÉTEINTE", "1,5 BAR", "NOTICE", "DEUX", "ROBINET", "REMPLISSAGE", "DOUCEMENT", "TROIS", "REFERME", "PURGE", "GARGOUILLE", "NORMAL",
      "ATTENTION", "SEMAINE", "FUITE", "CHAUFFAGISTE", "OBLIGATOIRE", "1 FOIS PAR AN", "MATIN ?"}
SUBS = build_subs(WORDS, MERGE)

T_ROGER = K("Roger"); T_CE = K("Ce"); T_UN = K("Un"); T_DEUX = K("Deux"); T_TROIS = K("Trois"); T_RALL = K("Rallume")
T_ATT = K("Attention"); T_ENT = [w[1] for w in WORDS if w[0] == 'Et'][-2]
T_CTA = [w[1] for w in WORDS if w[0] == 'Et'][-1]
HOOK = ("CHAUDIÈRE COUPÉE ?", "REGARDE CE CADRAN", T_ROGER)
CTA = ("ET TOI, TON AIGUILLE,", "ELLE EST SUR COMBIEN ?", T_CTA)

BLUE = (40, 120, 230); HOT = (232, 64, 52); DARK = (30, 30, 40)
KNOB = np.array((BOIL[0] - 0.05, BOIL[1] - 0.5, BOIL[2] + 0.08))
MANO = np.array((BOIL[0] + 0.12, BOIL[1] - 0.08, BOIL[2] + 0.16))
DISP = np.array((BOIL[0], BOIL[1] + 0.2, BOIL[2] + 0.16))

def face(p, c, extra=0.0): return math.atan2(c[0] - p[0], c[2] - p[2]) + extra

def talk(tv):
    for w, s, e in WORDS:
        if s <= tv < e: return 0.25 + 0.25 * abs(math.sin(tv * 22))
    return 0.08

def base(fill=0.0, err=0.0, rad=None):
    items = list(room(False)['static']) + boiler(fill) + thermostat() + radiator(rad)
    if err > 0:
        col = hexc('E8402F') if err > 0.5 else hexc('2EB872')
        items.append((box(0.3, 0.08, 0.012, col, base=False, emit=0.9), T(*DISP)))
    return items

def dial(img, cx, cy, r, val, hl=0.0):
    """Manomètre en gros plan : zone verte 1 à 1,5 bar (à froid)."""
    from PIL import ImageDraw
    d = ImageDraw.Draw(img)
    d.ellipse([cx - r - 12, cy - r - 12, cx + r + 12, cy + r + 12], fill=(30, 30, 34, 255))
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(250, 250, 248, 255))
    a0, a1 = 150, 390; ang = lambda v: a0 + (a1 - a0) * v / 4.0
    bb = [cx - r + 20, cy - r + 20, cx + r - 20, cy + r - 20]
    d.arc(bb, ang(0), ang(1), fill=(230, 70, 60, 255), width=24)
    d.arc(bb, ang(1), ang(1.5), fill=(46, 184, 114, 255), width=24 + int(18 * hl))
    d.arc(bb, ang(1.5), ang(2.5), fill=(200, 200, 200, 255), width=24)
    d.arc(bb, ang(2.5), ang(4), fill=(230, 70, 60, 255), width=24)
    for v in (0, 1, 2, 3, 4):
        a = math.radians(ang(v)); tx, ty = cx + (r - 66) * math.cos(a), cy + (r - 66) * math.sin(a)
        f = ov.font(40); l, t, rr, b = d.textbbox((0, 0), str(v), font=f); d.text((tx - (rr - l) / 2, ty - (b - t) / 2 - t), str(v), font=f, fill=(30, 30, 30))
    a = math.radians(ang(val)); d.line([(cx, cy), (cx + (r - 44) * math.cos(a), cy + (r - 44) * math.sin(a))], fill=(20, 20, 20, 255), width=12)
    d.ellipse([cx - 18, cy - 18, cx + 18, cy + 18], fill=(20, 20, 20, 255))
    txt = f"{val:.1f} bar".replace('.', ',')
    ov.paste(img, ov.pill(txt, 50, (46, 184, 114) if 0.98 <= val <= 1.6 else (232, 64, 52)), cx, cy + r + 50)

def flow_pipes(img, cam, tv, strength):
    """Flèches d'eau dans le circuit (chaudière → radiateur)."""
    a = np.array(proj(cam, (BOIL[0] + 0.25, BOIL[1] - 0.6, BOIL[2] + 0.05))); b = np.array(proj(cam, (RAD_X - RW_ / 2, RAD_Y + 0.3, RAD_Z + 0.05)))
    for k in range(3):
        ph = (tv * (0.2 + 0.5 * strength) + k / 3) % 1.0
        pts = [a, lerp(a, b, 0.5) + np.array((0, 120)), b]
        ov.arrow(img, pts, ph, (40, 110, 220), 16, int(230 * (0.35 + 0.65 * strength) * (1 - 0.5 * ph)))

# ---------------------------------------------------------------- plans
def S1(tv):
    p = (0.35, 0, -1.4); c = (0.2, 1.5, 2.0)
    items = base(err=1.0, rad=lambda yn: 0.1)
    items += rog(pos=p, yaw=face(p, c, 0.5), shiver=0.8, armR=(0.35, 0.9), armL=(0.35, 0.9), elbowR=1.4, elbowL=1.4, brow=-0.8, mouth=talk(tv), t=tv)[0]
    cam = cam_lerp(((0.2, 1.35, 1.7), (-0.1, 0.95, -2.0), 52), ((0.05, 1.3, 1.2), (-0.25, 0.98, -2.0), 50), at(tv, 0, T_ROGER))
    def post(img, cam):
        x, y = proj(cam, MANO)
        ov.ring(img, x, y, 90, 90, at(tv, 0.5, 1.0), ov.RED, 12)
        if tv >= 1.2: dial(img, 700, 1380, 165, 0.4)
        if tv >= 1.6: ov.paste(img, ov.pill("RADIATEURS FROIDS", 46, BLUE), W / 2, 500, scale=ov.pop(tv - 1.6))
    return items, cam, env_r(0.0), post

def S2(tv):
    p = (0.4, 0, -1.25); c = (0.3, 1.5, 2.0)
    point = tv >= T_ROGER + 1.0
    items = base(err=1.0, rad=None)
    items += rog(pos=p, yaw=face(p, c, 0.1), armL=(0.3, 0.9) if point else (0.3, 0.1), elbowL=1.5 if point else 0.0, armR=(0.2, 0.1), brow=0.2, mouth=talk(tv), t=tv)[0]
    cam = cam_lerp(((0.4, 1.6, 1.4), (0.1, 1.15, -1.6), 48), ((0.35, 1.55, 0.8), (0.1, 1.15, -1.6), 46), at(tv, T_ROGER, T_CE))
    def post(img, cam):
        if tv >= T_ROGER + 1.0: ov.paste(img, ov.text_img("3 GESTES", 130, ov.YEL), W / 2, 330, scale=ov.pop(tv - T_ROGER - 1.0, 0.2))
        if tv >= T_ROGER + 1.8: ov.paste(img, ov.pill("SANS ATTENDRE LE DÉPANNEUR", 46, ov.GREEN), W / 2, 1480, scale=ov.pop(tv - T_ROGER - 1.8))
    return items, cam, env_r(0.0), post

def S3(tv):
    t_sous = K("Sous")
    items = base(err=1.0 if tv >= t_sous + 1.5 else 0.0)
    cam = cam_lerp(((-0.3, 1.15, -0.2), (-0.66, 0.95, -2.12), 46), ((-0.4, 1.1, -0.5), (-0.66, 0.93, -2.12), 44), at(tv, T_CE, T_UN))
    def post(img, cam):
        x, y = proj(cam, MANO)
        ov.ring(img, x, y, 85, 85, at(tv, T_CE + 0.1, T_CE + 0.5), ov.YEL, 12)
        ov.paste(img, ov.pill("LE MANOMÈTRE", 56, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_CE))
        if tv < t_sous:
            flow_pipes(img, cam, tv, 1.0)
            if tv >= K("pression", 2) - 0.1: ov.paste(img, ov.pill("PRESSION DE L'EAU DU CHAUFFAGE", 42, BLUE), W / 2, 1500, scale=ov.pop(tv - K("pression", 2) + 0.1))
        else:
            dial(img, 640, 1360, 170, lerp(1.3, 0.6, ease(at(tv, t_sous, t_sous + 0.8))))
            if tv >= t_sous + 1.5: ov.paste(img, ov.pill("CHAUDIÈRE EN SÉCURITÉ", 46, HOT), W / 2, 420, scale=ov.pop(tv - t_sous - 1.5))
    return items, cam, env_r(0.0), post

def S4(tv):
    t_gen = K("En"); t_not = K("notice")
    items = base()
    cam = cam_lerp(((-0.4, 1.1, -0.5), (-0.66, 0.93, -2.12), 44), ((-0.45, 1.05, -0.7), (-0.64, 0.9, -2.12), 42), at(tv, T_UN, T_DEUX))
    def post(img, cam):
        ov.paste(img, ov.pill("1 · LIS-LE À FROID", 56, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_UN))
        if tv >= T_UN + 1.2: ov.paste(img, ov.pill("CHAUDIÈRE ÉTEINTE", 46, DARK), W / 2, 410, scale=ov.pop(tv - T_UN - 1.2))
        dial(img, 640, 1330, 170, 0.6, at(tv, t_gen, t_gen + 0.5))
        if tv >= t_gen: ov.paste(img, ov.pill("BON : 1 À 1,5 BAR", 52, ov.GREEN), W / 2, 530, scale=ov.pop(tv - t_gen))
        if tv >= t_not - 0.2: ov.paste(img, ov.pill("VÉRIFIE DANS TA NOTICE", 44, BLUE), W / 2, 630, scale=ov.pop(tv - t_not + 0.2))
    return items, cam, env_r(0.0), post

def S5(tv):
    t_ouv = K("Ouvre-le"); t_mon = K("monter")
    fill = (PI / 2) * ease(at(tv, t_ouv, t_ouv + 0.6))
    items = base(fill)
    cam = cam_lerp(((-0.35, 0.85, -0.45), (-0.74, 0.42, -2.12), 46), ((-0.42, 0.8, -0.7), (-0.75, 0.4, -2.12), 44), at(tv, T_DEUX, T_TROIS))
    def post(img, cam):
        ov.paste(img, ov.pill("2 · ROBINET DE REMPLISSAGE", 50, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_DEUX))
        x, y = proj(cam, KNOB)
        ov.ring(img, x, y, 80, 80, at(tv, K("robinet") , K("robinet") + 0.4), (60, 140, 255), 12)
        if tv >= t_ouv:
            ov.paste(img, ov.pill("TOUT DOUCEMENT", 50, BLUE), W / 2, 420, scale=ov.pop(tv - t_ouv))
            dial(img, 700, 1340, 170, lerp(0.6, 1.5, ease(at(tv, t_ouv + 0.4, T_TROIS + 0.3))))
            if tv >= t_mon - 0.1: ov.paste(img, ov.pill("L'AIGUILLE MONTE", 46, ov.GREEN), W / 2, 530, scale=ov.pop(tv - t_mon + 0.1))
    return items, cam, env_r(0.0), post

def S6(tv):
    t_ref = K("referme")
    fill = (PI / 2) * (1 - ease(at(tv, t_ref, t_ref + 0.5)))
    items = base(fill)
    cam = cam_lerp(((-0.42, 0.8, -0.7), (-0.75, 0.4, -2.12), 44), ((-0.44, 0.82, -0.78), (-0.74, 0.42, -2.12), 44), at(tv, T_TROIS, T_RALL))
    def post(img, cam):
        ov.paste(img, ov.pill("3 · À 1,5 BAR : REFERME", 52, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_TROIS))
        dial(img, 700, 1340, 170, 1.5, 1.0)
        if tv >= t_ref + 0.5:
            x, y = proj(cam, KNOB); ov.paste(img, ov.check_icon(60), x + 130, y - 120, scale=ov.pop(tv - t_ref - 0.5))
    return items, cam, env_r(0.0), post

def S7(tv):
    t_purge = K("purge"); t_ch = K("chauffant")
    warm = at(tv, T_RALL + 0.3, T_RALL + 2.0)
    items = base(err=-1 if tv < T_RALL + 0.3 else 0.2) + []
    items = base(err=0.2 if tv >= T_RALL + 0.3 else 0.0, rad=None)
    if tv >= t_purge:
        u = ease_out(at(tv, t_purge, t_purge + 0.4)); rot = (PI * 0.9) * ease(at(tv, t_purge + 0.5, t_purge + 1.1))
        kp = lerp(SCREW_W + np.array((0.25, 0.08, 0.1)), SCREW_W + np.array((0.03, 0, 0)), u)
        items.append((purge_key(), ch(T(*kp), Ry(PI / 2), Rz(rot), S(1.5))))
        items += smoke(tv, t_purge + 1.0, t_purge + 2.4, SCREW_W + np.array((0.04, 0.01, 0.02)), 16, 0.6, (0.35, 0.25, 0.25), 0.01, 0.008, 0.035, (0.95, 0.97, 1.0), (1, 1, 1), 21)
    cam = cam_lerp(((0.6, 1.25, 0.2), (0.4, 0.75, -2.1), 50), ((1.4, 1.05, -0.6), (1.5, 0.6, -2.2), 44), at(tv, t_purge - 0.6, t_purge + 0.4))
    def post(img, cam):
        ov.paste(img, ov.pill("RALLUME", 56, ov.GREEN), W / 2, 300, scale=ov.pop(tv - T_RALL))
        if tv >= t_purge: ov.paste(img, ov.pill("+ PURGE SI ÇA GARGOUILLE", 46, BLUE), W / 2, 410, scale=ov.pop(tv - t_purge))
        if tv >= t_ch - 0.1:
            ov.paste(img, ov.pill("À CHAUD : +0,3 À 0,5 BAR", 46, DARK), W / 2, 1520, scale=ov.pop(tv - t_ch + 0.1))
            if tv >= K("normal") - 0.1: ov.paste(img, ov.pill("C'EST NORMAL", 50, ov.GREEN), W / 2, 1630, scale=ov.pop(tv - K("normal") + 0.1))
        if warm > 0:
            x, y = proj(cam, (RAD_X, RAD_Y + 0.3, RAD_Z + 0.1)); ov.glow(img, x, y, 380, (255, 150, 70), 0.35 * warm)
    return items, cam, env_r(warm), post

def S8(tv):
    t_fuite = K("fuite"); t_chf = K("chauffagiste")
    items = base(err=1.0 if tv >= T_ATT + 0.8 else 0.0)
    if tv >= t_fuite - 0.3:
        items += drops(tv, t_fuite - 0.3, T_ENT + 1, [(BOIL[0] + 0.05, BOIL[1] - 0.98, BOIL[2] + 0.0), (BOIL[0] - 0.15, BOIL[1] - 0.98, BOIL[2])], 0.18, 7, floor=0.01)
        items.append((cylinder(0.18 * ease(at(tv, t_fuite, t_fuite + 1.5)) + 0.001, 0.004, 14, hexc('7FC4F0'), emit=0.3), T(BOIL[0] - 0.05, 0.002, BOIL[2] + 0.05)))
    cam = cam_lerp(((-0.1, 1.1, 0.1), (-0.68, 0.6, -2.1), 48), ((-0.2, 1.0, -0.25), (-0.7, 0.5, -2.1), 46), at(tv, T_ATT, T_ENT))
    def post(img, cam):
        ov.paste(img, ov.pill("ATTENTION", 58, HOT), W / 2, 300, scale=ov.pop(tv - T_ATT))
        if tv >= K("semaine") - 0.2: ov.paste(img, ov.pill("À REMETTRE CHAQUE SEMAINE ?", 44, DARK), W / 2, 410, scale=ov.pop(tv - K("semaine") + 0.2))
        if tv >= t_fuite - 0.1:
            ov.paste(img, ov.pill("= SÛREMENT UNE FUITE", 52, HOT), W / 2, 1500, scale=ov.pop(tv - t_fuite + 0.1))
        if tv >= t_chf - 0.1:
            ov.paste(img, ov.pill("→ APPELLE UN CHAUFFAGISTE", 48, ov.ORANGE), W / 2, 1620, scale=ov.pop(tv - t_chf + 0.1))
    return items, cam, env_r(0.0), post

def S9(tv):
    p = (0.4, 0, -1.25); c = (0.3, 1.5, 2.0)
    up = 0.3 + 2.1 * at(tv, T_CTA - 0.4, T_CTA)
    items = base(err=0.2, rad=None)
    items += rog(pos=p, yaw=face(p, c, 0.1), armR=(up, 0.1), armL=(up, 0.1), brow=0.2, mouth=max(talk(tv), 0.3) if tv < VEND else 0.5, blush=1.0, t=tv)[0]
    cam = cam_lerp(((0.4, 1.6, 1.5), (0.1, 1.1, -1.7), 50), ((0.35, 1.55, 1.0), (0.1, 1.15, -1.7), 48), at(tv, T_ENT, VEND + TAIL))
    def post(img, cam):
        if tv < T_CTA:
            ov.paste(img, ov.pill("ENTRETIEN PAR UN PRO", 52, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_ENT))
            if tv >= K("obligatoire") - 0.1: ov.paste(img, ov.pill("OBLIGATOIRE · 1 FOIS PAR AN", 46, HOT), W / 2, 1490, scale=ov.pop(tv - K("obligatoire") + 0.1))
        x, y = proj(cam, (RAD_X, RAD_Y + 0.3, RAD_Z + 0.1)); ov.glow(img, x, y, 420, (255, 150, 70), 0.4)
        ov.tint(img, (255, 160, 70), 0.05)
    return items, cam, env_r(1.0), post

SHOTS = [(T_ROGER, S1), (T_CE, S2), (T_UN, S3), (T_DEUX, S4), (T_TROIS, S5), (T_RALL, S6), (T_ATT, S7), (T_ENT, S8), (99, S9)]

def sfx(P):
    P(aud.thud(0.3, 110), 0.05, 0.4); P(aud.beep(0.12, 900), 0.3, 0.5); P(aud.beep(0.12, 900), 0.55, 0.5); P(aud.pop(), 1.2, 0.4); P(aud.pop(), 1.6, 0.4)
    P(aud.riser(1.0), T_ROGER + 0.2, 0.3); P(aud.ding(), T_ROGER + 1.0, 0.6); P(aud.pop(), T_ROGER + 1.8, 0.4)
    P(aud.pop(), T_CE, 0.5); P(aud.rainnoise(1.5), T_CE + 0.6, 0.15); P(aud.pop(), K("pression", 2), 0.4)
    P(aud.creak(0.6), K("Sous"), 0.3); P(aud.beep(0.12, 900), K("Sous") + 1.5, 0.5); P(aud.beep(0.12, 900), K("Sous") + 1.75, 0.5)
    P(aud.pop(), T_UN, 0.5); P(aud.pop(), T_UN + 1.2, 0.4); P(aud.ding(), K("En"), 0.5); P(aud.pop(), K("notice"), 0.4)
    P(aud.pop(), T_DEUX, 0.5); P(aud.clunk(), K("Ouvre-le"), 0.5); P(aud.hiss(1.8), K("Ouvre-le") + 0.3, 0.25); P(aud.pop(), K("monter"), 0.4)
    P(aud.pop(), T_TROIS, 0.5); P(aud.clunk(), K("referme"), 0.6); P(aud.ding(), K("referme") + 0.5, 0.5)
    P(aud.pop(), T_RALL, 0.5); P(aud.beep(0.1, 1500), T_RALL + 0.3, 0.4); P(aud.crackle(1.5, 10, 0.3), T_RALL + 0.5, 0.25)
    P(aud.pop(), K("purge"), 0.4); P(aud.hiss(1.2), K("purge") + 1.0, 0.35); P(aud.pop(), K("chauffant"), 0.4); P(aud.ding(), K("normal"), 0.5)
    P(aud.pop(), T_ATT, 0.5); P(aud.beep(0.12, 900), T_ATT + 0.8, 0.4); P(aud.pop(), K("semaine"), 0.4)
    for k in range(8): P(aud.plink(), K("fuite") + 0.18 * k * 2, 0.35)
    P(aud.thud(0.3, 120), K("fuite"), 0.5); P(aud.pop(), K("chauffagiste"), 0.5)
    P(aud.pop(), T_ENT, 0.5); P(aud.ding(), K("obligatoire"), 0.6)
    P(aud.pop(), T_CTA, 0.5); P(aud.pop(), T_CTA + 0.3, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_chaud')
