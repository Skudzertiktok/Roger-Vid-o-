"""Épisode : « Mal de tête, nausées, toute la famille fatiguée ? » — monoxyde de carbone : entretien annuel par un pro, aérer/ne rien boucher,
pas de barbecue/brasero dedans, groupe électrogène dehors, appoint pas en continu, détecteur aux normes ; symptômes : aérer, arrêter, sortir, 15/18/112.
Sources : Santé publique France, sante.gouv.fr, service-public.fr."""
from epcore import *
from ep_rad import radiator, boiler, thermostat, env_r, BOIL
from w_co import WORDS, VEND, M
from kit import make_K, make_talk, face, card

OFF, TAIL = 0.3, 3.0
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("monoxyde", "de", "carbone."), "MONOXYDE DE CARBONE"), (("trois", "gestes"), "3 GESTES"), (("une", "fois", "par", "an."), "1 FOIS PAR AN"),
         (("dix", "minutes"), "10 MINUTES"), (("cent-douze.",), "112"), (("quinze,",), "15"), (("dix-huit",), "18")]
HL = {"MAL", "TÊTE", "NAUSÉES", "FATIGUÉE", "MONOXYDE DE CARBONE", "ODEUR", "COULEUR", "CENTAINE", "ROGER", "3 GESTES", "PROTÈGENT", "UN",
      "ENTRETENIR", "PROFESSIONNEL", "1 FOIS PAR AN", "RAMONAGE", "JAUNE", "NOIRES", "PRO", "DEUX", "AÈRE", "VENTILE", "10 MINUTES", "JAMAIS",
      "GRILLES", "COUVRE", "BARBECUE", "BRASERO", "DEHORS", "CONTINU", "TROIS", "DÉTECTEUR", "NORMES", "COMPLÈTE", "OUVRE", "ARRÊTE", "SORS", "15", "18",
      "112", "ANNÉE ?"}
SUBS = build_subs(WORDS, MERGE)

ETS = [w[1] for w in WORDS if w[0] == 'Et']
T_CA = K("Ça"); T_ROGER = K("Roger"); T_UN = K("Un", 2); T_DEUX = K("Deux"); T_JAM = K("Jamais"); T_TROIS = K("Trois"); T_SOS = ETS[-2]; T_CTA = ETS[-1]
HOOK = ("MAL DE TÊTE, NAUSÉES ?", "TOUTE LA FAMILLE ?", T_CA)
CTA = ("ET TOI, TA CHAUDIÈRE,", "VÉRIFIÉE CETTE ANNÉE ?", T_CTA)

BLUE = (40, 120, 230); HOT = (232, 64, 52); DARK = (30, 30, 40)
DET = np.array((BOIL[0] + 0.55, 1.55, -2.29))
WINP = np.array((1.2, 1.2, -2.25))

_C = {}
def detector(alarm=False, tv=0.0):
    if 'd' not in _C:
        _C['d'] = merge([box(0.14, 0.2, 0.04, hexc('FAFAFA'), base=False)] + [box(0.09, 0.008, 0.006, hexc('BBBBBB'), base=False).xf(T(0, -0.04 + 0.02 * k, 0.022)) for k in range(4)])
        _C['g'] = box(0.025, 0.025, 0.01, hexc('2EE07A'), base=False, emit=1.0, cast=False)
        _C['r'] = box(0.03, 0.03, 0.01, hexc('FF3030'), base=False, emit=1.0, cast=False)
    led = _C['r'] if (alarm and math.sin(tv * 14) > 0) else _C['g']
    return [(_C['d'], T(*DET)), (led, T(DET[0], DET[1] + 0.07, DET[2] + 0.025))]

def salon(open_win=0.0, det=False, alarm=False, tv=0.0):
    items = list(room(False)['static']) + radiator(warm=0.6) + boiler() + thermostat()
    if open_win > 0:
        sash = box(0.46, 0.82, 0.04, hexc('FFFFFF'), base=False, cast=False)
        items.append((sash, ch(T(0.75, 1.585, -2.24), Ry(-1.1 * open_win), T(0.23, 0, 0))))
    if det: items += detector(alarm, tv)
    return items

def haze(img, amt):
    ov.tint(img, (120, 130, 110), 0.18 * amt)

def fresh_air(img, cam, tv, t0, amt=1.0):
    if tv < t0: return
    for k in range(3):
        ph = ((tv - t0) * 0.7 + k / 3) % 1.0
        x = 1.0 + 0.2 * k
        P = [proj(cam, np.array(p)) for p in ((x, 1.5, -2.2), (x - 0.15, 1.2, -1.6), (x - 0.6, 1.0, -0.9))]
        ov.arrow(img, P, ph, (120, 200, 255), 16, int(230 * amt * (1 - 0.6 * ph)))

# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : Roger se tient la tête, l'air est lourd."""
    p = (0.1, 0, -1.1)
    wob = 0.08 * math.sin(tv * 2.3)
    items = salon()
    items += rog(pos=p, yaw=face(p, (0.3, 1.5, 2.0), 0.0), armL=(0.15, 0.2), armR=(0.3, 2.9), elbowR=1.6, brow=-0.9, sway=wob, tilt=wob,
                 mouth=talk(tv), t=tv)[0]
    cam = cam_lerp(((0.3, 1.55, 1.7), (0.1, 1.2, -1.6), 50), ((0.25, 1.5, 1.0), (0.1, 1.2, -1.6), 46), at(tv, 0, T_ROGER))
    def post(img, cam):
        haze(img, 1.0)
        if tv >= T_CA - 0.1: ov.paste(img, ov.pill("LE MONOXYDE DE CARBONE (CO)", 48, HOT), W / 2, 330, scale=ov.pop(tv - T_CA + 0.1))
        if tv >= K("odeur") - 0.1: ov.paste(img, ov.pill("SANS ODEUR · SANS COULEUR", 48, DARK), W / 2, 1480, scale=ov.pop(tv - K("odeur") + 0.1))
        if tv >= K("centaine") - 0.1: ov.paste(img, ov.pill("≈ 100 DÉCÈS PAR AN EN FRANCE", 46, HOT), W / 2, 1600, scale=ov.pop(tv - K("centaine") + 0.1))
    return items, cam, env_r(heat=0.3), post

def S2(tv):
    p = (0.1, 0, -1.0); c = (0.3, 1.5, 2.0)
    point = tv >= T_ROGER + 1.0
    items = salon()
    items += rog(pos=p, yaw=face(p, c, 0.0), armR=(0.3, 0.9) if point else (0.3, 0.1), elbowR=1.5 if point else 0.0, armL=(0.2, 0.1), brow=0.2, mouth=talk(tv), t=tv)[0]
    cam = cam_lerp(((0.3, 1.6, 1.4), (0.1, 1.15, -1.6), 48), ((0.25, 1.55, 0.8), (0.1, 1.15, -1.6), 46), at(tv, T_ROGER, T_UN))
    def post(img, cam):
        if tv >= T_ROGER + 1.0: ov.paste(img, ov.text_img("3 GESTES", 130, ov.YEL), W / 2, 330, scale=ov.pop(tv - T_ROGER - 1.0, 0.2))
        if tv >= K("protègent") - 0.1: ov.paste(img, ov.pill("QUI PROTÈGENT TA FAMILLE", 50, ov.GREEN), W / 2, 1480, scale=ov.pop(tv - K("protègent") + 0.1))
    return items, cam, env_r(heat=0.3), post

def S3(tv):
    """1 · entretien annuel par un pro + ramonage ; flamme jaune / traces noires → pro."""
    t_ch = K("Chaudière"); t_ram = K("ramonage"); t_fl = K("Une")
    items = salon()
    cam = cam_lerp(((-0.2, 1.35, 0.3), (-0.65, 1.0, -2.1), 48), ((-0.3, 1.25, -0.1), (-0.68, 0.95, -2.1), 44), at(tv, T_UN, T_DEUX))
    def post(img, cam):
        ov.paste(img, ov.pill("1 · ENTRETIEN PAR UN PRO", 56, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_UN))
        if tv < t_fl - 0.2:
            if tv >= t_ch - 0.1:
                rows = [("CHAUDIÈRE", "1×/AN", (30, 150, 90)), ("POÊLE", "1×/AN", (30, 150, 90)), ("CHAUFFE-EAU", "1×/AN", (30, 150, 90))]
                if tv >= t_ram - 0.1: rows.append(("RAMONAGE", "✓", (30, 150, 90)))
                card(img, rows, at(tv, t_ch - 0.1, t_ch + 1.5), 540, 1440, 760, None, hl=len(rows) - 1 if tv >= t_ram - 0.1 else None)
        else:
            x, y = proj(cam, (BOIL[0] + 0.12, BOIL[1] - 0.08, BOIL[2] + 0.16)); ov.glow(img, x, y, 160, (255, 200, 40), 0.6)
            ov.paste(img, ov.pill("FLAMME JAUNE ?", 50, (220, 160, 20)), W / 2, 1460, scale=ov.pop(tv - t_fl + 0.2))
            if tv >= K("noires") - 0.2: ov.paste(img, ov.pill("TRACES NOIRES ?", 50, DARK), W / 2, 1580, scale=ov.pop(tv - K("noires") + 0.2))
            if tv >= K("pro") - 0.3: ov.paste(img, ov.pill("→ UN PRO, VITE", 54, HOT), W / 2, 1700, scale=ov.pop(tv - K("pro") + 0.3))
    return items, cam, env_r(heat=0.3), post

def S4(tv):
    """2 · aère 10 min par jour, ne bouche pas les grilles."""
    t_ouv = K("Ouvre"); t_gr = K("grilles")
    ow = ease(at(tv, t_ouv, t_ouv + 0.8))
    items = salon(open_win=ow)
    cam = cam_lerp(((0.9, 1.4, 0.6), (0.9, 1.05, -2.2), 50), ((0.9, 1.35, 0.2), (0.9, 1.0, -2.2), 48), at(tv, T_DEUX, T_JAM))
    def post(img, cam):
        ov.paste(img, ov.pill("2 · AÈRE ET VENTILE", 58, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_DEUX))
        if ow > 0.3: fresh_air(img, cam, tv, t_ouv + 0.5, ow)
        if tv >= K("dix") - 0.1: ov.paste(img, ov.pill("10 MIN PAR JOUR, MÊME L'HIVER", 46, BLUE), W / 2, 1480, scale=ov.pop(tv - K("dix") + 0.1))
        if tv >= t_gr - 0.2: ov.paste(img, ov.pill("GRILLES D'AÉRATION : JAMAIS BOUCHÉES", 40, HOT), W / 2, 1600, scale=ov.pop(tv - t_gr + 0.2))
    return items, cam, env_r(heat=0.2, cold=0.4 * ow), post

def S5(tv):
    """Les interdits : barbecue/brasero dedans, groupe électrogène dedans, appoint en continu."""
    t_gr = K("groupe"); t_app = K("Le")
    p = (0.1, 0, -1.0); c = (0.3, 1.5, 2.0)
    shake = 0.35 * math.sin(tv * 9) * (1 - at(tv, T_JAM + 1.2, T_JAM + 1.6))
    items = salon()
    items += rog(pos=p, yaw=face(p, c, shake), armR=(0.3, 0.9), elbowR=1.5, armL=(0.2, 0.1), brow=-0.6, mouth=talk(tv), t=tv)[0]
    cam = cam_lerp(((0.3, 1.6, 1.3), (0.1, 1.2, -1.6), 48), ((0.25, 1.55, 0.9), (0.1, 1.2, -1.6), 46), at(tv, T_JAM, T_TROIS))
    def post(img, cam):
        ov.paste(img, ov.pill("JAMAIS À L'INTÉRIEUR", 58, HOT), W / 2, 300, scale=ov.pop(tv - T_JAM))
        rows = [("BARBECUE, BRASERO", "DEHORS", BLUE)]
        if tv >= t_gr - 0.1: rows.append(("GROUPE ÉLECTROGÈNE", "DEHORS", BLUE))
        if tv >= t_app - 0.1: rows.append(("APPOINT PÉTROLE", "PAS EN CONTINU", HOT))
        card(img, rows, 1.0, 540, 1440, 1000, None, hl=len(rows) - 1, fs=40)
    return items, cam, env_r(heat=0.3), post

def S6(tv):
    """3 · détecteur de CO aux normes, près des appareils."""
    t_comp = K("Il")
    items = salon(det=True, tv=tv)
    cam = cam_lerp(((0.1, 1.55, -0.3), (-0.3, 1.4, -2.2), 48), ((0.0, 1.55, -0.7), (-0.25, 1.45, -2.2), 44), at(tv, T_TROIS, T_SOS))
    def post(img, cam):
        ov.paste(img, ov.pill("3 · UN DÉTECTEUR DE CO", 56, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_TROIS))
        x, y = proj(cam, DET); ov.ring(img, x, y, 120, 140, at(tv, T_TROIS + 0.5, T_TROIS + 1.0), ov.YEL, 12)
        if tv >= K("normes") - 0.1: ov.paste(img, ov.pill("AUX NORMES · PRÈS DES APPAREILS", 42, DARK), W / 2, 1480, scale=ov.pop(tv - K("normes") + 0.1))
        if tv >= t_comp - 0.1: ov.paste(img, ov.pill("IL NE REMPLACE PAS L'ENTRETIEN", 44, HOT), W / 2, 1600, scale=ov.pop(tv - t_comp + 0.1))
    return items, cam, env_r(heat=0.3), post

def S7(tv):
    """Symptômes : ouvre tout, arrête, sors, appelle 15 / 18 / 112."""
    t_o = K("Ouvre", 2); t_a = K("arrête"); t_s = K("sors"); t_ap = K("appelle")
    ow = ease(at(tv, t_o, t_o + 0.6))
    items = salon(open_win=ow, det=True, alarm=True, tv=tv)
    cam = cam_lerp(((0.6, 1.5, 1.2), (0.2, 1.15, -2.0), 54), ((0.55, 1.45, 0.8), (0.2, 1.15, -2.0), 52), at(tv, T_SOS, T_CTA))
    def post(img, cam):
        ov.tint(img, (255, 40, 40), 0.08 + 0.05 * (math.sin(tv * 14) > 0))
        ov.paste(img, ov.pill("SYMPTÔMES ?", 60, HOT), W / 2, 300, scale=ov.pop(tv - T_SOS))
        rows = []
        if tv >= t_o - 0.1: rows.append(("1. OUVRE TOUT", "", DARK))
        if tv >= t_a - 0.1: rows.append(("2. ARRÊTE LES APPAREILS", "", DARK))
        if tv >= t_s - 0.1: rows.append(("3. SORS", "", DARK))
        if tv >= t_ap - 0.1: rows.append(("4. APPELLE", "15 · 18 · 112", HOT))
        if rows: card(img, rows, 1.0, 540, 1440, 980, None, hl=len(rows) - 1, fs=44)
    return items, cam, env_r(heat=0.2, cold=0.3 * ow), post

def S8(tv):
    p = (0.1, 0, -1.0); c = (0.3, 1.5, 2.0)
    up = 0.3 + 2.1 * at(tv, T_CTA - 0.4, T_CTA)
    items = salon(det=True, tv=tv)
    items += rog(pos=p, yaw=face(p, c, 0.0), armR=(up, 0.1), armL=(up, 0.1), brow=0.2, mouth=max(talk(tv), 0.3) if tv < VEND else 0.5, blush=1.0, t=tv)[0]
    cam = cam_lerp(((0.3, 1.6, 1.5), (0.1, 1.1, -1.7), 50), ((0.25, 1.55, 1.0), (0.1, 1.15, -1.7), 48), at(tv, T_CTA, VEND + TAIL))
    def post(img, cam):
        ov.tint(img, (255, 160, 70), 0.05)
    return items, cam, env_r(heat=0.5), post

SHOTS = [(T_ROGER, S1), (T_UN, S2), (T_DEUX, S3), (T_JAM, S4), (T_TROIS, S5), (T_SOS, S6), (T_CTA, S7), (99, S8)]

def sfx(P):
    P(aud.thud(0.5, 60), 0.05, 0.4); P(aud.riser(1.5), 0.2, 0.2); P(aud.beep(0.15, 500), K("Ça"), 0.4); P(aud.pop(), K("odeur"), 0.4); P(aud.thud(0.3, 90), K("centaine"), 0.5)
    P(aud.riser(1.0), T_ROGER + 0.2, 0.3); P(aud.ding(), T_ROGER + 1.0, 0.6); P(aud.pop(), K("protègent"), 0.4)
    P(aud.pop(), T_UN, 0.5); [P(aud.pop(), K("Chaudière") + 0.35 * k, 0.35) for k in range(3)]; P(aud.ding(), K("ramonage"), 0.5)
    P(aud.beep(0.12, 700), K("Une"), 0.4); P(aud.pop(), K("noires"), 0.4); P(aud.thud(0.3, 110), K("pro"), 0.5)
    P(aud.pop(), T_DEUX, 0.5); P(aud.creak(0.8), K("Ouvre"), 0.35); P(aud.wind(2.0), K("Ouvre") + 0.4, 0.3); P(aud.pop(), K("dix"), 0.4); P(aud.pop(), K("grilles"), 0.4)
    P(aud.beep(0.12, 600), T_JAM, 0.5); P(aud.pop(), K("groupe"), 0.4); P(aud.pop(), K("Le"), 0.4)
    P(aud.pop(), T_TROIS, 0.5); P(aud.beep(0.06, 2200), T_TROIS + 0.6, 0.4); P(aud.pop(), K("normes"), 0.4); P(aud.pop(), K("Il"), 0.4)
    for k in range(10): P(aud.beep(0.1, 2600), T_SOS + 0.25 * k, 0.25)
    P(aud.pop(), K("Ouvre", 2), 0.4); P(aud.pop(), K("arrête"), 0.4); P(aud.pop(), K("sors"), 0.4); P(aud.ding(), K("appelle"), 0.5)
    P(aud.pop(), T_CTA, 0.5); P(aud.pop(), T_CTA + 0.3, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_co')
