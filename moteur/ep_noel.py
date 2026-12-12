"""Épisode : « Ta multiprise de Noël, elle chauffe ? » — guirlandes sans danger : une seule multiprise par prise murale (jamais en cascade),
puissance indiquée (souvent 3 500 W) non dépassée, fiche chaude = on débranche ; guirlandes marquées CE, en bon état, prévues pour l'extérieur
dehors ; éteintes la nuit et en cas d'absence (programmateur) ; sapin naturel loin du radiateur, pied arrosé.
Sources : DGCCRF (economie.gouv.fr, guirlandes électriques), sante.fr (sapin de Noël), Matmut / Groupama (prévention)."""
from epcore import *
from ep_rad import radiator, env_r, RAD_X, RAD_Z
from w_noel import WORDS, VEND, M
from kit import make_K, make_talk, face, card

OFF, TAIL = 0.3, 3.0
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("trois", "mille", "cinq", "cents", "watts:"), "3 500 W"), (("Trois", "règles"), "3 RÈGLES"), (("marquage", "CE"), "MARQUAGE CE")]
HL = {"ROGER !", "MULTIPRISE", "CHAUFFE ?", "FEU", "ROGER", "3 RÈGLES", "UN", "SEULE", "JAMAIS", "CASCADE", "3 500 W", "DÉPASSE", "CHAUD", "DÉBRANCHES",
      "DEUX", "ÉTAT", "MARQUAGE CE", "POUBELLE", "SCOTCH", "L'EXTÉRIEUR", "TROIS", "NUIT", "SORT", "PROGRAMMATEUR", "RADIATEUR", "ARROSE",
      "SEC", "SECONDES", "NUIT ?"}
SUBS = build_subs(WORDS, MERGE)

ETS = [w[1] for w in WORDS if w[0] == 'Et']
T_SALUT = K("Salut"); T_UN = K("Un", 1); T_DEUX = K("Deux"); T_TROIS = K("Trois", 2); T_SAP = K("si"); T_CTA = ETS[-1]
HOOK = ("TA MULTIPRISE", "CHAUFFE ?", T_SALUT)
CTA = ("ET TOI, TES GUIRLANDES,", "ÉTEINTES LA NUIT ?", T_CTA)

BLUE = (40, 120, 230); HOT = (232, 64, 52); DARK = (30, 30, 40); GRN = (40, 160, 80)
TREE = np.array((-1.45, 0.0, -1.55)); TS = 0.85
SOCK = np.array((-0.55, 0.32, -2.29))
MP1 = np.array((-0.55, 0.0, -1.85)); MP2 = np.array((-0.05, 0.0, -1.62))

_C = {}
def _parts():
    if _C: return _C
    _C['tree'] = tree(11, 'pine').xf(S(TS))
    _C['pot'] = merge([cylinder(0.26, 0.32, 10, hexc('B03A2E')), cylinder(0.27, 0.04, 10, hexc('E8C46A')).xf(T(0, 0.3, 0))])
    _C['sock'] = merge([box(0.12, 0.12, 0.02, hexc('F6F6F4'), base=False), box(0.06, 0.02, 0.012, hexc('555555'), base=False).xf(T(0, 0, 0.012))])
    mp = [box(0.42, 0.06, 0.1, hexc('F4F4F2'))] + [cylinder(0.026, 0.008, 10, hexc('CFCFCF')).xf(T(-0.15 + 0.1 * k, 0.06, 0)) for k in range(4)]
    mp.append(box(0.05, 0.03, 0.05, hexc('E03030'), emit=0.6).xf(T(0.18, 0.06, 0)))
    _C['mp'] = merge(mp)
    _C['plug'] = merge([box(0.05, 0.07, 0.05, hexc('2A2A2A')), box(0.02, 0.03, 0.02, hexc('2A2A2A')).xf(T(0, 0.07, 0))])
    _C['wire'] = box(1, 0.015, 0.015, hexc('2E7D32'), base=False, cast=False)
    _C['wirew'] = box(1, 0.016, 0.016, hexc('F2F2F2'), base=False, cast=False)
    cols = ['FF4040', 'FFD040', '40C0FF', '60E060', 'FF80D0']
    _C['bon'] = [sphere(0.035, 6, 5, hexc(c), emit=1.0, cast=False) for c in cols]
    _C['boff'] = sphere(0.032, 6, 5, hexc('6A6A60'), cast=False)
    _C['timer'] = merge([box(0.13, 0.13, 0.07, hexc('F8F8F8'), base=False), cylinder(0.045, 0.02, 14, hexc('3A7BD5')).xf(ch(T(0, 0.0, 0.04), Rx(PI / 2)))])
    _C['can'] = merge([cylinder(0.13, 0.24, 12, hexc('2F8F55')), cylinder(0.025, 0.34, 6, hexc('2F8F55')).xf(ch(T(-0.1, 0.12, 0), Rz(1.0))), box(0.03, 0.18, 0.03, hexc('2F8F55')).xf(T(0.12, 0.2, 0))])
    _C['drop'] = sphere(0.022, 5, 4, hexc('7EC8FF'), emit=0.5, cast=False)
    return _C

def wire(a, b, w='wire'):
    a = np.asarray(a, float); b = np.asarray(b, float); d = b - a; L = float(np.linalg.norm(d))
    yaw = math.atan2(-d[2], d[0]); pitch = math.asin(d[1] / max(L, 1e-6))
    return (_parts()[w], ch(T(*((a + b) / 2)), Ry(yaw), Rz(pitch), S(L, 1, 1)))

def bulbs(on=1.0, tv=0.0, blink=True):
    P = _parts(); out = []
    n = 44
    for i in range(n):
        u = i / n; y = 0.55 + u * 1.85
        r = (0.78 * (1 - u) + 0.08) * TS + 0.02; a = u * 6.3 * 3.2
        p = TREE + np.array((r * math.cos(a), y * TS, r * math.sin(a)))
        if p[2] < TREE[2] - 0.35: continue
        lit = on > 0.5 and (not blink or math.sin(tv * 3 + i * 1.7) > -0.6)
        out.append((P['bon'][i % 5] if lit else P['boff'], T(*p)))
    return out

def salon(cascade=False, mp1=True, on=1.0, tv=0.0, timer=False, rad=True, pot=False, plugs=2):
    P = _parts()
    items = list(room(False)['static'])
    if rad: items += radiator(warm=0.6)
    items += [(P['tree'], T(*TREE)), (P['sock'], T(*SOCK))]
    if pot: items.append((P['pot'], T(*TREE)))
    items += bulbs(on, tv)
    if mp1:
        items.append((P['mp'], T(*MP1)))
        items.append(wire(SOCK + (0, -0.02, 0.02), MP1 + (0.21, 0.03, 0), 'wirew'))
        items.append(wire(MP1 + (-0.15, 0.08, 0), TREE + (0.35, 0.5, 0.05)))
        items.append((P['plug'], T(*(MP1 + (-0.15, 0.06, 0)))))
        for k in range(1, plugs):
            items.append((P['plug'], T(*(MP1 + (-0.15 + 0.1 * k, 0.06, 0)))))
    if cascade:
        items.append((P['mp'], ch(T(*MP2), Ry(0.4))))
        items.append(wire(MP1 + (0.05, 0.08, 0), MP2 + (0.15, 0.03, -0.05), 'wirew'))
        items.append((P['plug'], T(*(MP1 + (0.05, 0.06, 0)))))
        for k in range(4): items.append((P['plug'], ch(T(*MP2), Ry(0.4), T(-0.15 + 0.1 * k, 0.06, 0))))
    if timer: items.append((P['timer'], T(*(SOCK + (0, 0, 0.05)))))
    return items

def heat(img, cam, p, tv, amt=1.0):
    x, y = proj(cam, p)
    ov.glow(img, x, y, int(200 + 30 * math.sin(tv * 9)), (255, 70, 20), min(1.0, 0.8 * amt))

def smoke2d(img, cam, p, tv, amt=1.0):
    x, y = proj(cam, p)
    for k in range(5):
        ph = (tv * 0.6 + k / 5) % 1.0
        ov.glow(img, x + 30 * math.sin(tv * 2 + k), y - 260 * ph, int(50 + 70 * ph), (170, 170, 170), min(1.0, 0.55 * amt * (1 - ph)))

ROG = (-0.15, 0, -0.75); CAMP = (0.3, 1.5, 2.0)

# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : la multiprise en cascade chauffe et fume au pied du sapin."""
    items = salon(cascade=True, tv=tv, plugs=4)
    cam = cam_lerp(((0.55, 1.15, 0.9), (-0.75, 0.55, -1.8), 50), ((0.35, 0.9, 0.2), (-0.6, 0.35, -1.8), 46), at(tv, 0, T_SALUT))
    def post(img, cam):
        heat(img, cam, MP2 + (0, 0.05, 0), tv, 1.4); heat(img, cam, MP1 + (0, 0.05, 0), tv, 1.0)
        smoke2d(img, cam, MP2 + (0, 0.1, 0), tv, 1.6); smoke2d(img, cam, MP1 + (0, 0.1, 0), tv + 0.4, 1.2)
        if tv >= K("sapins") - 0.1: ov.paste(img, ov.pill("C'EST COMME ÇA QUE LE SAPIN BRÛLE", 42, HOT), W / 2, 1480, scale=ov.pop(tv - K("sapins") + 0.1))
    return items, cam, env_r(heat=0.4), post

def S2(tv):
    """Roger : 3 règles."""
    items = salon(tv=tv)
    point = tv >= T_SALUT + 0.9
    items += rog(pos=ROG, yaw=face(ROG, CAMP, 0.0), armR=(0.3, 0.9) if point else (2.6, 0.2), elbowR=1.5 if point else 0.0, armL=(0.2, 0.1),
                 brow=0.2, mouth=talk(tv), t=tv)[0]
    cam = cam_lerp(((-0.35, 1.5, 2.1), (-0.5, 1.1, -1.6), 56), ((-0.3, 1.5, 1.7), (-0.45, 1.1, -1.6), 54), at(tv, T_SALUT, T_UN))
    def post(img, cam):
        if tv >= K("règles") - 0.2: ov.paste(img, ov.text_img("3 RÈGLES", 130, ov.YEL), W / 2, 330, scale=ov.pop(tv - K("règles") + 0.2, 0.2))
        if tv >= K("danger") - 0.2: ov.paste(img, ov.pill("POUR DES GUIRLANDES SANS DANGER", 44, GRN), W / 2, 1480, scale=ov.pop(tv - K("danger") + 0.2))
    return items, cam, env_r(heat=0.4), post

def S3(tv):
    """1 · une seule multiprise par prise ; jamais en cascade ; puissance ; fiche chaude."""
    t_jam = K("Jamais"); t_fix = K("regarde"); t_ch = K("Si")
    casc = tv < t_fix
    items = salon(cascade=casc, tv=tv, plugs=2 if not casc else 4)
    cam = cam_lerp(((0.2, 0.85, 0.3), (-0.4, 0.15, -1.85), 46), ((0.05, 0.7, -0.3), (-0.45, 0.12, -1.85), 42), at(tv, T_UN, T_DEUX))
    def post(img, cam):
        ov.paste(img, ov.pill("1 · UNE MULTIPRISE PAR PRISE", 54, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_UN))
        if casc:
            if tv >= t_jam - 0.1:
                x, y = proj(cam, MP2 + (0, 0.05, 0)); ov.paste(img, ov.cross_icon(80), x, y - 120, scale=ov.pop(tv - t_jam + 0.1))
            if tv >= K("cascade") - 0.2: ov.paste(img, ov.pill("EN CASCADE = DANGER", 52, HOT), W / 2, 1480, scale=ov.pop(tv - K("cascade") + 0.2))
        else:
            x, y = proj(cam, MP1 + (0, 0.05, 0)); ov.paste(img, ov.check_icon(70), x, y - 120, scale=ov.pop(tv - t_fix))
            if tv < t_ch - 0.1:
                rows = [("PUISSANCE MAX", "3 500 W", BLUE)]
                if tv >= K("additionne") - 0.1: rows.append(("TES APPAREILS", "≤ 3 500 W", GRN))
                card(img, rows, at(tv, t_fix, t_fix + 1.2), 540, 1460, 880, None, hl=len(rows) - 1)
            else:
                heat(img, cam, MP1 + (-0.15, 0.08, 0), tv, 0.8)
                ov.paste(img, ov.pill("FICHE CHAUDE ? ON DÉBRANCHE", 50, HOT), W / 2, 1480, scale=ov.pop(tv - t_ch + 0.1))
    return items, cam, env_r(heat=0.4), post

def S4(tv):
    """2 · guirlandes en bon état, CE, rien de réparé au scotch, extérieur."""
    t_ce = K("Vérifie"); t_fil = K("fil"); t_dh = K("dehors")
    items = salon(tv=tv)
    cam = cam_lerp(((0.3, 1.45, 1.3), (-1.3, 1.05, -1.6), 50), ((0.1, 1.4, 0.8), (-1.35, 1.05, -1.6), 46), at(tv, T_DEUX, T_TROIS))
    def post(img, cam):
        ov.paste(img, ov.pill("2 · DES GUIRLANDES EN BON ÉTAT", 52, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_DEUX))
        rows = []
        if tv >= t_ce - 0.1: rows.append(("MARQUAGE", "CE ✓", GRN))
        if tv >= t_fil - 0.1: rows.append(("FIL ABÎMÉ", "POUBELLE", HOT))
        if tv >= K("scotch") - 0.2: rows.append(("RÉPARÉ AU SCOTCH", "NON", HOT))
        if tv >= t_dh - 0.1: rows.append(("DEHORS", "MODÈLE EXTÉRIEUR", BLUE))
        if rows: card(img, rows, at(tv, t_ce - 0.1, t_ce + 1.2), 540, 1460, 960, None, hl=len(rows) - 1, fs=44)
    return items, cam, env_r(heat=0.4), post

def S5(tv):
    """3 · on éteint la nuit et quand on sort ; programmateur."""
    t_off = K("éteint") + 0.4; t_pr = K("programmateur")
    on = 1.0 if tv < t_off else 0.0
    items = salon(tv=tv, on=on, timer=tv >= t_pr - 0.2)
    cam = cam_lerp(((0.45, 1.35, 1.5), (-0.9, 0.85, -1.8), 54), ((0.35, 1.25, 1.0), (-0.85, 0.75, -1.9), 50), at(tv, T_TROIS, T_SAP))
    def post(img, cam):
        ov.tint(img, (10, 20, 60), 0.18 + 0.25 * at(tv, t_off - 0.3, t_off))
        ov.paste(img, ov.pill("3 · ON ÉTEINT LA NUIT", 58, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_TROIS))
        if tv >= K("sort") - 0.2: ov.paste(img, ov.pill("ET QUAND ON SORT", 52, DARK), W / 2, 1480, scale=ov.pop(tv - K("sort") + 0.2))
        if tv >= t_pr - 0.2:
            x, y = proj(cam, SOCK + (0, 0, 0.05)); ov.ring(img, x, y, 90, 90, at(tv, t_pr - 0.2, t_pr + 0.3), ov.YEL, 10)
            ov.paste(img, ov.pill("UN PROGRAMMATEUR LE FAIT POUR TOI", 42, BLUE), W / 2, 1600, scale=ov.pop(tv - t_pr + 0.2))
    return items, cam, env_r(heat=0.3), post

def S6(tv):
    """Sapin naturel : loin du radiateur, pied arrosé ; un sapin sec s'enflamme vite."""
    t_ar = K("arrose"); t_sec = K("sec")
    P = _parts()
    items = salon(tv=tv, pot=True)
    if tv >= t_ar - 0.2:
        cp = TREE + (0.45, 0.55, 0.25)
        items.append((P['can'], ch(T(*cp), Rz(0.5))))
        items += drops(tv, t_ar, t_ar + 3.0, [cp + (0.3, -0.05, 0)], 0.07, 4, floor=0.3, mesh=P['drop'], vel=(-0.3, 0, 0))
    cam = cam_lerp(((-0.5, 1.6, 2.8), (-0.75, 0.95, -1.8), 60), ((-0.2, 1.55, 2.6), (-0.4, 0.95, -1.8), 60), at(tv, T_SAP, T_CTA))
    def post(img, cam):
        ov.paste(img, ov.pill("SAPIN NATUREL ?", 58, GRN), W / 2, 300, scale=ov.pop(tv - T_SAP))
        if tv >= K("éloigne-le") - 0.1:
            a = proj(cam, (RAD_X - 0.3, 0.5, RAD_Z + 0.2)); b = proj(cam, (TREE[0] + 0.5, 0.6, TREE[2] + 0.1))
            ov.arrow(img, [a, ((a[0] + b[0]) / 2, a[1] - 60), b], ((tv - K("éloigne-le")) * 0.8) % 1.0, (255, 120, 60), 16, 220)
            ov.paste(img, ov.pill("LOIN DU RADIATEUR", 52, HOT), W / 2, 1480, scale=ov.pop(tv - K("éloigne-le") + 0.1))
        if tv >= t_ar - 0.1: ov.paste(img, ov.pill("ET ARROSE SON PIED", 52, BLUE), W / 2, 1600, scale=ov.pop(tv - t_ar + 0.1))
        if tv >= t_sec - 0.2: ov.paste(img, ov.pill("SAPIN SEC = FEU EN QUELQUES SECONDES", 40, HOT), W / 2, 1720, scale=ov.pop(tv - t_sec + 0.2))
    return items, cam, env_r(heat=0.4), post

def S7(tv):
    up = 0.3 + 2.1 * at(tv, T_CTA - 0.4, T_CTA)
    items = salon(tv=tv)
    items += rog(pos=ROG, yaw=face(ROG, CAMP, 0.0), armR=(up, 0.1), armL=(up, 0.1), brow=0.2, mouth=max(talk(tv), 0.3) if tv < VEND else 0.5, blush=1.0, t=tv)[0]
    cam = cam_lerp(((-0.35, 1.5, 2.1), (-0.5, 1.1, -1.6), 56), ((-0.3, 1.5, 1.8), (-0.45, 1.1, -1.6), 54), at(tv, T_CTA, VEND + TAIL))
    def post(img, cam):
        ov.tint(img, (255, 160, 70), 0.05)
    return items, cam, env_r(heat=0.5), post

SHOTS = [(T_SALUT, S1), (T_UN, S2), (T_DEUX, S3), (T_TROIS, S4), (T_SAP, S5), (T_CTA, S6), (99, S7)]

def sfx(P):
    P(aud.thud(0.5, 60), 0.05, 0.4); P(aud.riser(1.5), 0.2, 0.2)
    for k in range(6): P(aud.beep(0.05, 3200 + 200 * k), 0.4 + 0.35 * k, 0.15)
    P(aud.thud(0.3, 90), K("sapins"), 0.5)
    P(aud.riser(1.0), T_SALUT + 0.2, 0.3); P(aud.ding(), K("règles"), 0.6); P(aud.pop(), K("danger"), 0.4)
    P(aud.pop(), T_UN, 0.5); P(aud.beep(0.12, 600), K("Jamais"), 0.5); P(aud.thud(0.3, 110), K("cascade"), 0.4)
    P(aud.ding(), K("regarde"), 0.5); P(aud.pop(), K("additionne"), 0.4); P(aud.beep(0.12, 600), K("Si"), 0.4)
    P(aud.pop(), T_DEUX, 0.5); P(aud.ding(), K("Vérifie"), 0.5); P(aud.pop(), K("fil"), 0.4); P(aud.pop(), K("scotch"), 0.4); P(aud.pop(), K("dehors"), 0.4)
    P(aud.pop(), T_TROIS, 0.5); P(aud.thud(0.2, 140), K("éteint") + 0.4, 0.5); P(aud.pop(), K("sort"), 0.4); P(aud.ding(), K("programmateur"), 0.5)
    P(aud.pop(), T_SAP, 0.5); P(aud.pop(), K("éloigne-le"), 0.4); P(aud.pop(), K("arrose"), 0.4); P(aud.thud(0.3, 90), K("sec"), 0.5)
    P(aud.pop(), T_CTA, 0.5); P(aud.pop(), T_CTA + 0.3, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_noel')
