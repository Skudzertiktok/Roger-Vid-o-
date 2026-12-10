"""Épisode : « Le froid passe sous ta porte d'entrée ? » — test lumière/bougie, boudin, bas de porte (brosse/joint, automatique), grilles d'aération jamais bouchées."""
from epcore import *
from ep_rad import radiator, boiler, thermostat, env_r
from w_porte import WORDS, VEND, M
from kit import make_K, make_talk, face, card
from PIL import ImageDraw

OFF, TAIL = 0.3, 3.0
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("trois", "gestes,"), "3 GESTES"), (("quelques", "euros."), "QUELQUES €"), (("dix", "secondes."), "10 SECONDES")]
HL = {"FROID", "PORTE", "AUTOROUTE", "COURANT", "D'AIR", "ROGER", "3 GESTES", "QUELQUES €", "UN", "TEST", "LUMIÈRE", "BOUGIE", "VACILLE",
      "DEUX", "BOUDIN", "10 SECONDES", "LOCATAIRES", "TROIS", "BROSSE", "JOINT", "MESURE", "COUPE", "FIXE-LE", "FROTTE", "AUTOMATIQUE",
      "ATTENTION", "CHAUDIÈRE", "POÊLE", "JAMAIS", "COUVRE", "SÉCURITÉ", "GRILLES", "D'AÉRATION", "OUVERTES", "PORTE ?"}
SUBS = build_subs(WORDS, MERGE)

T_ROGER = K("Roger"); T_UN = K("Un"); T_DEUX = K("Deux"); T_TROIS = K("Trois"); T_SI2 = K("Si", 2); T_ATT = K("Attention")
T_CTA = [w[1] for w in WORDS if w[0] == 'Et'][-1]
HOOK = ("LE FROID PASSE", "SOUS TA PORTE ?", T_ROGER)
CTA = ("ET TOI, LE FROID PASSE", "SOUS TA PORTE ?", T_CTA)

BLUE = (40, 120, 230); HOT = (232, 64, 52); DARK = (30, 30, 40)
DX, DZ, DW, DH = -2.0, -2.3, 0.9, 2.05
GAP = np.array((DX, 0.012, DZ + 0.06))
GRILLE = np.array((-1.25, 1.9, -2.29))

_C = {}
def door_static():
    if 'd' not in _C:
        fr = hexc('FFFFFF')
        _C['d'] = merge([box(0.08, DH + 0.06, 0.08, fr).xf(T(DX - DW / 2 - 0.04, 0, DZ)), box(0.08, DH + 0.06, 0.08, fr).xf(T(DX + DW / 2 + 0.04, 0, DZ)),
                         box(DW + 0.16, 0.08, 0.08, fr).xf(T(DX, DH, DZ)),
                         box(0.3, 0.02, 0.2, hexc('6E6E6E'), cast=False).xf(T(DX + 0.75, 0, DZ + 0.5))])   # paillasson ? (petit tapis gris)
        leaf = merge([box(DW, DH - 0.03, 0.05, hexc('7A4A2A')).xf(T(0, 0.03, 0)),
                      box(DW * 0.7, 0.7, 0.012, hexc('8C5A36'), base=False).xf(T(0, 1.45, 0.03)), box(DW * 0.7, 0.7, 0.012, hexc('8C5A36'), base=False).xf(T(0, 0.65, 0.03)),
                      sphere(0.035, 6, 5, hexc('D4A84A')).xf(T(DW / 2 - 0.1, 1.0, 0.06))])
        _C['leaf'] = leaf
        _C['light'] = box(DW - 0.02, 0.03, 0.012, hexc('FFF4C8'), base=True, emit=1.0, cast=False)
        L = DW - 0.04
        bou = merge([cylinder(0.055, L, 12, hexc('C0504D')).xf(ch(T(L / 2, 0, 0), Rz(PI / 2)))] +
                    [cylinder(0.059, 0.03, 12, hexc('E7C26A')).xf(ch(T(k * 0.2 - 0.385, 0, 0), Rz(PI / 2))) for k in range(5)])
        _C['boudin'] = bou
        _C['brush'] = merge([box(DW - 0.02, 0.03, 0.02, hexc('9A9A9A')).xf(T(0, 0.022, 0))] + [box(0.006, 0.026, 0.008, hexc('333333'), cast=False).xf(T(-DW / 2 + 0.02 + 0.02 * k, 0.0, 0)) for k in range(44)])
        g = [box(0.32, 0.18, 0.02, hexc('F2F2F2'), base=False)] + [box(0.26, 0.016, 0.012, hexc('7C7C7C'), base=False).xf(T(0, -0.06 + 0.03 * k, 0.012)) for k in range(5)]
        _C['grille'] = merge(g)
        _C['candle'] = merge([cylinder(0.025, 0.12, 10, hexc('F6F1E4')), cylinder(0.04, 0.012, 10, hexc('B88A4A'))])
        _C['flame'] = merge([sphere(0.016, 6, 5, hexc('FFB43A'), emit=1.0, cast=False).xf(T(0, 0.016, 0)), cylinder(0.014, 0.04, 6, hexc('FFE070'), r2=0, emit=1.0, cast=False).xf(T(0, 0.02, 0))])
    return _C

def entree(boud=0.0, brush=0.0, lift=0.0, grille=False, open_=0.0):
    c = door_static()
    items = list(room(False)['static']) + boiler() + thermostat() + [(c['d'], np.eye(4))]
    items.append((c['leaf'], ch(T(DX - DW / 2, 0, DZ), Ry(-1.2 * open_), T(DW / 2, 0, 0))))
    if brush < 0.5 or lift > 0.5:
        items.append((c['light'], T(DX, 0.0, DZ + 0.03)))
    if boud > 0:
        x = DX + lerp(1.6, 0.0, ease_out(boud)); items.append((c['boudin'], T(x, 0.055, DZ + 0.12)))
    if brush > 0:
        bm = T(DX, lerp(0.25, 0.0, ease_out(brush)), DZ + 0.035) if open_ <= 0.0 else ch(T(DX - DW / 2, 0.03, DZ), Ry(-1.2 * open_), T(DW / 2, 0, 0.035))
        items.append((c['brush'], bm))
    if grille: items.append((c['grille'], T(*GRILLE)))
    return items

def env_e(night=0.0, cold=0.0):
    e = env_r(heat=0.25 * (1 - night), cold=cold)
    if night > 0:
        k = 1 - 0.6 * night
        e['sun_col'] = tuple(np.array(e['sun_col']) * k); e['sky_amb'] = tuple(np.array(e['sky_amb']) * k); e['gnd_amb'] = tuple(np.array(e['gnd_amb']) * k)
        e['points'] = e['points'] + [((DX, 0.05, DZ + 0.15), (1.0, 0.9, 0.65), 0.9 * night, 0.9)]
    return e

def drafts(img, cam, tv, t0, amt=1.0):
    if tv < t0 or amt <= 0.02: return
    for k in range(4):
        ph = ((tv - t0) * 0.8 + k / 4) % 1.0
        x = DX - 0.3 + 0.2 * k
        P = [proj(cam, np.array(p)) for p in ((x, 0.02, DZ + 0.02), (x + 0.05, 0.06, DZ + 0.5), (x + 0.2, 0.25, DZ + 1.2), (x + 0.3, 0.55, DZ + 1.8))]
        ov.arrow(img, P, ph, (120, 190, 255), 15, int(230 * amt * (1 - 0.6 * ph)))

# ---------------------------------------------------------------- plans
def S1(tv):
    p = (-1.05, 0, -1.55)
    items = entree()
    items += rog(pos=p, yaw=face(p, (0.2, 1.5, 2.0), -0.1), shiver=1.0, armL=(0.35, 0.9), armR=(0.35, 0.9), elbowL=1.4, elbowR=1.4, brow=-0.8, mouth=talk(tv), t=tv)[0]
    cam = cam_lerp(((-0.35, 1.05, 1.7), (-1.6, 1.12, -2.2), 56), ((-0.45, 0.95, 1.3), (-1.65, 1.08, -2.2), 54), at(tv, 0, T_ROGER))
    def post(img, cam):
        drafts(img, cam, tv, 0.2, 1.0)
        x, y = proj(cam, GAP); ov.ring(img, x, y, 230, 60, at(tv, 0.4, 1.0), ov.RED, 12)
        if tv >= K("autoroute") - 0.2: ov.paste(img, ov.pill("AUTOROUTE À COURANT D'AIR", 46, BLUE), W / 2, 1500, scale=ov.pop(tv - K("autoroute") + 0.2))
    return items, cam, env_e(cold=0.7), post

def S2(tv):
    p = (-1.0, 0, -1.0); c = (-0.6, 1.5, 2.0)
    point = tv >= T_ROGER + 1.0
    items = entree()
    items += rog(pos=p, yaw=face(p, c, -0.1), armL=(0.3, 0.9) if point else (0.3, 0.1), elbowL=1.5 if point else 0.0, armR=(0.2, 0.1), brow=0.2, mouth=talk(tv), t=tv)[0]
    cam = cam_lerp(((-0.7, 1.6, 1.4), (-1.0, 1.15, -1.6), 48), ((-0.75, 1.55, 0.8), (-1.0, 1.15, -1.6), 46), at(tv, T_ROGER, T_UN))
    def post(img, cam):
        drafts(img, cam, tv, T_ROGER, 0.6)
        if tv >= T_ROGER + 1.0: ov.paste(img, ov.text_img("3 GESTES", 130, ov.YEL), W / 2, 330, scale=ov.pop(tv - T_ROGER - 1.0, 0.2))
        if tv >= K("quelques") - 0.1: ov.paste(img, ov.pill("POUR QUELQUES EUROS", 52, ov.GREEN), W / 2, 1480, scale=ov.pop(tv - K("quelques") + 0.1))
    return items, cam, env_e(cold=0.4), post

def S3(tv):
    """1 · le test : lumière sous la porte le soir, bougie qui vacille."""
    t_soir = K("soir"); t_b = K("bougie"); t_air = K("l'air")
    night = ease(at(tv, t_soir, t_soir + 1.0))
    items = entree()
    if tv >= t_b - 0.3:
        c = door_static(); cx = DX + lerp(0.6, 0.0, ease(at(tv, t_b - 0.3, t_b + 1.2))); cp = (cx, 0.0, DZ + 0.22)
        wob = 0.5 * math.sin(tv * 23) * at(tv, t_b + 0.8, t_b + 1.2) + 0.25 * math.sin(tv * 37)
        items += [(c['candle'], T(*cp)), (c['flame'], ch(T(cp[0], 0.12, cp[2]), Rx(-0.4 - 0.3 * abs(wob)), Rz(wob)))]
    cam = cam_lerp(((-1.55, 0.95, -0.2), (-2.0, 0.35, -2.25), 52), ((-1.6, 0.75, -0.55), (-2.0, 0.25, -2.25), 50), at(tv, T_UN, T_DEUX))
    def post(img, cam):
        if night > 0:
            x, y = proj(cam, GAP); ov.glow(img, x - 120, y, 150, (255, 225, 140), 0.7 * night); ov.glow(img, x + 120, y, 150, (255, 225, 140), 0.7 * night)
        ov.paste(img, ov.pill("1 · FAIS LE TEST", 60, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_UN))
        if tv >= t_soir: ov.paste(img, ov.pill("LE SOIR, LUMIÈRE ÉTEINTE", 46, DARK), W / 2, 410, scale=ov.pop(tv - t_soir))
        if tv >= K("lumière", 2) - 0.1:
            x, y = proj(cam, GAP); ov.ring(img, x, y, 300, 70, at(tv, K("lumière", 2), K("lumière", 2) + 0.5), ov.YEL, 12)
            ov.paste(img, ov.pill("TU VOIS LA LUMIÈRE ?", 48, BLUE), W / 2, 1480, scale=ov.pop(tv - K("lumière", 2) + 0.1))
        if tv >= K("vacille") - 0.1: ov.paste(img, ov.pill("LA FLAMME VACILLE ?", 48, HOT), W / 2, 1600, scale=ov.pop(tv - K("vacille") + 0.1))
        if tv >= t_air - 0.1: ov.paste(img, ov.pill("= L'AIR FROID ENTRE", 50, BLUE), W / 2, 1720, scale=ov.pop(tv - t_air + 0.1))
    return items, cam, env_e(night=night, cold=0.4), post

def S4(tv):
    """2 · le boudin de porte."""
    t_pose = K("poses"); t_pas = K("Pas")
    u = at(tv, t_pose, t_pose + 1.0)
    items = entree(boud=max(u, 0.001) if tv >= t_pose else 0.0)
    cam = cam_lerp(((-1.6, 1.15, 0.2), (-2.0, 0.35, -2.25), 50), ((-1.65, 1.0, -0.15), (-2.0, 0.3, -2.25), 48), at(tv, T_DEUX, T_TROIS))
    def post(img, cam):
        ov.paste(img, ov.pill("2 · LE BOUDIN DE PORTE", 56, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_DEUX))
        drafts(img, cam, tv, T_DEUX, 1.0 - u)
        if u >= 1.0:
            x, y = proj(cam, GAP); ov.paste(img, ov.check_icon(60), x + 360, y + 90, scale=ov.pop(tv - t_pose - 1.0))
        if tv >= K("dix") - 0.1: ov.paste(img, ov.pill("RÉGLÉ EN 10 SECONDES", 50, ov.GREEN), W / 2, 410, scale=ov.pop(tv - K("dix") + 0.1))
        if tv >= t_pas - 0.1:
            card(img, [("PAS CHER", "✓", ov.GREEN), ("SANS OUTIL", "✓", ov.GREEN), ("LOCATAIRE", "✓", ov.GREEN)], at(tv, t_pas - 0.1, t_pas + 2.0), 540, 1430, 620)
    return items, cam, env_e(), post

def S5(tv):
    """3 · le bas de porte : brosse ou joint, mesure, coupe, fixe, vérifie."""
    t_mes = K("Mesure"); t_fix = K("fixe-le"); t_ver = K("vérifie")
    b = at(tv, t_fix, t_fix + 0.6)
    items = entree(brush=max(b, 0.001) if tv >= t_fix else 0.0)
    cam = cam_lerp(((-1.6, 0.75, -0.7), (-2.0, 0.25, -2.25), 50), ((-1.65, 0.6, -0.95), (-2.0, 0.2, -2.25), 48), at(tv, T_TROIS, T_SI2))
    def post(img, cam):
        ov.paste(img, ov.pill("3 · LE BAS DE PORTE", 58, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_TROIS))
        if tv >= K("brosse") - 0.1: ov.paste(img, ov.pill("BROSSE OU JOINT", 50, BLUE), W / 2, 410, scale=ov.pop(tv - K("brosse") + 0.1))
        if tv >= K("colle") - 0.1: ov.paste(img, ov.pill("À COLLER OU À VISSER", 46, DARK), W / 2, 520, scale=ov.pop(tv - K("colle") + 0.1))
        if tv >= t_mes - 0.1:
            rows = [("1. MESURE", "", DARK), ("2. COUPE", "", DARK), ("3. FIXE", "", DARK), ("4. ÇA FERME ?", "✓" if tv >= t_ver + 0.6 else "", ov.GREEN)]
            hl = 0 if tv < K("coupe") else (1 if tv < t_fix else (2 if tv < t_ver else 3))
            card(img, rows, at(tv, t_mes - 0.1, t_mes + 2.5), 540, 1440, 640, None, hl=hl)
    return items, cam, env_e(), post

def S6(tv):
    """Porte qui frotte : modèle automatique qui se relève à l'ouverture."""
    op = 0.35 * ease(at(tv, T_SI2 + 1.3, T_SI2 + 2.2)) * (1 - ease(at(tv, T_ATT - 1.2, T_ATT - 0.4)))
    items = entree(brush=1.0, lift=1.0 if op > 0.02 else 0.0, open_=op)
    cam = cam_lerp(((-1.2, 1.0, -0.1), (-2.0, 0.4, -2.25), 54), ((-1.3, 0.85, -0.4), (-2.0, 0.35, -2.25), 52), at(tv, T_SI2, T_ATT))
    def post(img, cam):
        ov.paste(img, ov.pill("PORTE QUI FROTTE ?", 56, HOT), W / 2, 300, scale=ov.pop(tv - T_SI2))
        if tv >= K("automatique") - 0.1: ov.paste(img, ov.pill("→ BAS DE PORTE AUTOMATIQUE", 46, ov.GREEN), W / 2, 410, scale=ov.pop(tv - K("automatique") + 0.1))
        if tv >= K("relève") - 0.1: ov.paste(img, ov.pill("IL SE RELÈVE À L'OUVERTURE", 44, DARK), W / 2, 1480, scale=ov.pop(tv - K("relève") + 0.1))
    return items, cam, env_e(), post

def S7(tv):
    """Attention : grilles d'aération jamais bouchées (chaudière, poêle)."""
    t_gr = K("grilles")
    items = entree(brush=1.0, grille=True)
    cam = cam_lerp(((-0.6, 1.5, 0.3), (-0.95, 1.45, -2.2), 50), ((-0.7, 1.6, -0.2), (-1.05, 1.6, -2.2), 46), at(tv, T_ATT, T_CTA))
    def post(img, cam):
        ov.paste(img, ov.pill("ATTENTION", 60, HOT), W / 2, 300, scale=ov.pop(tv - T_ATT))
        if tv >= K("chaudière") - 0.1: ov.paste(img, ov.pill("CHAUDIÈRE OU POÊLE DANS LA PIÈCE ?", 42, DARK), W / 2, 410, scale=ov.pop(tv - K("chaudière") + 0.1))
        if tv >= t_gr - 0.2:
            x, y = proj(cam, GRILLE); ov.ring(img, x, y, 170, 120, at(tv, t_gr - 0.2, t_gr + 0.4), ov.YEL, 12)
            ov.paste(img, ov.pill("GRILLES D'AÉRATION", 52, ov.ORANGE), W / 2, 1480, scale=ov.pop(tv - t_gr + 0.2))
            ov.paste(img, ov.pill("JAMAIS BOUCHÉES", 52, HOT), W / 2, 1600, scale=ov.pop(tv - t_gr - 0.4))
    return items, cam, env_e(), post

def S8(tv):
    p = (-1.0, 0, -1.0); c = (-0.6, 1.5, 2.0)
    up = 0.3 + 2.1 * at(tv, T_CTA - 0.4, T_CTA)
    items = entree(boud=1.0, brush=1.0, grille=True)
    items += rog(pos=p, yaw=face(p, c, -0.1), armR=(up, 0.1), armL=(up, 0.1), brow=0.2, mouth=max(talk(tv), 0.3) if tv < VEND else 0.5, blush=1.0, t=tv)[0]
    cam = cam_lerp(((-0.7, 1.6, 1.5), (-1.0, 1.1, -1.7), 50), ((-0.75, 1.55, 1.0), (-1.0, 1.15, -1.7), 48), at(tv, T_CTA, VEND + TAIL))
    def post(img, cam):
        ov.tint(img, (255, 160, 70), 0.06)
    return items, cam, env_e(), post

SHOTS = [(T_ROGER, S1), (T_UN, S2), (T_DEUX, S3), (T_TROIS, S4), (T_SI2, S5), (T_ATT, S6), (T_CTA, S7), (99, S8)]

def sfx(P):
    P(aud.wind(3.0), 0.0, 0.45); P(aud.creak(0.8), 0.5, 0.25); P(aud.pop(), K("autoroute") - 0.2, 0.4)
    P(aud.riser(1.0), T_ROGER + 0.2, 0.3); P(aud.ding(), T_ROGER + 1.0, 0.6); P(aud.pop(), K("quelques"), 0.4)
    P(aud.pop(), T_UN, 0.5); P(aud.clunk(), K("éteins"), 0.4); P(aud.pop(), K("lumière", 2), 0.4); P(aud.wind(1.6), K("vacille") - 0.3, 0.3)
    P(aud.pop(), K("vacille"), 0.4); P(aud.beep(0.12, 700), K("l'air"), 0.4)
    P(aud.pop(), T_DEUX, 0.5); P(aud.whoosh(0.4), K("poses"), 0.4); P(aud.thud(0.3, 90), K("poses") + 0.9, 0.5); P(aud.ding(), K("poses") + 1.0, 0.5)
    P(aud.pop(), K("dix"), 0.4); [P(aud.pop(), K("Pas") + 0.3 * k, 0.35) for k in range(3)]
    P(aud.pop(), T_TROIS, 0.5); P(aud.pop(), K("brosse"), 0.4); P(aud.pop(), K("colle"), 0.4)
    P(aud.tick(), K("Mesure"), 0.6); P(aud.chop(0.5), K("coupe"), 0.4); P(aud.clunk(), K("fixe-le") + 0.5, 0.5); P(aud.ding(), K("vérifie") + 0.6, 0.5)
    P(aud.pop(), T_SI2, 0.5); P(aud.creak(0.7), T_SI2 + 1.3, 0.3); P(aud.pop(), K("automatique"), 0.4); P(aud.pop(), K("relève"), 0.4)
    P(aud.pop(), T_ATT, 0.5); P(aud.beep(0.12, 700), T_ATT + 0.2, 0.4); P(aud.pop(), K("chaudière"), 0.4); P(aud.ding(), K("grilles"), 0.5)
    P(aud.pop(), T_CTA, 0.5); P(aud.pop(), T_CTA + 0.3, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_porte')
