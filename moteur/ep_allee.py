"""Épisode : « Tu verses de l'eau chaude sur ton allée gelée ? Erreur ! » — l'eau chaude fait fondre puis regèle (patinoire) ;
1 · déneiger tôt, avant que la neige soit tassée, en poussant à la pelle plutôt qu'en soulevant ; 2 · le sel avec modération (une petite poignée
par m²), il abîme béton, plantes et pattes d'animaux, et n'agit presque plus par grand froid : sable ou gravillons pour l'adhérence ;
3 · trottoir : un arrêté du maire peut obliger les riverains à le déneiger (amende possible, responsabilité civile en cas de chute) ; l'arrêté
est affiché en mairie et souvent sur son site. Sources : service-public.fr / justice.fr (« Faut-il déneiger le trottoir devant son habitation ? »),
pap.fr, paris.fr (neige et verglas), senat.fr (question écrite 2015)."""
from epcore import *
from set_ext import facade, beanie, ENV_SNOW
from w_allee import WORDS, VEND, M
from kit import make_K, make_talk, face, card

OFF, TAIL = 0.3, 3.0
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("dix", "minutes,"), "10 MINUTES"), (("Trois", "gestes,"), "3 GESTES"), (("mètre", "carré"), "M²")]
HL = {"CHAUDE", "GELÉE ?", "ERREUR !", "PATINOIRE.", "3 GESTES", "AMENDE.", "FONDRE", "REGÈLE", "LISSE.", "UN", "TÔT.", "MATIN,", "GLACE.", "POUSSE",
      "PELLE,", "MERCI.", "COMMENTAIRE.", "DEUX", "SEL,", "TROP.", "POIGNÉE", "M²", "BÉTON,", "PLANTES,", "CHIEN.", "FROID,", "SABLE,", "GRAVILLONS,",
      "TROIS", "TROTTOIR", "ARRÊTÉ", "MAIRE", "L'AMENDE,", "RESPONSABILITÉ", "MAIRIE.", "COMMENTAIRE !"}
SUBS = build_subs(WORDS, MERGE)

T_DANS = K("Dans"); T_TR = K("Trois"); T_EAU = K("L'eau"); T_UN = K("Un"); T_Q = K("Et"); T_DEUX = K("Deux"); T_TROIS = K("Trois", 2); T_CTA = K("Alors")
HOOK = ("EAU CHAUDE SUR L'ALLÉE ?", "ERREUR !", T_DANS)
CTA = ("ET CHEZ TOI : 1 · EAU CHAUDE", "OU 2 · LA PELLE ?", T_CTA)

BLUE = (40, 120, 230); HOT = (232, 64, 52); DARK = (30, 30, 40); GRN = (40, 160, 80)
PX_ = -1.6                                     # axe de l'allée (x)
CAMP = (0.6, 1.5, 7.0)

def sub_y(tv):
    return 1330 if (T_EAU <= tv < T_UN or T_DEUX <= tv < T_TROIS) else 1080

# ---------------------------------------------------------------- objets
_C = {}
def _m(k, f):
    if k not in _C: _C[k] = f()
    return _C[k]

def street():
    def f():
        side = box(16, 0.06, 1.4, hexc('D5DBE2'), layer=0, cast=False).xf(T(0, 0, 8.3)); side.bias = 30
        curb = box(16, 0.1, 0.12, hexc('B9C0C8')).xf(T(0, 0, 9.0))
        road = quad_grid(-16, 16, 9.06, 16, 16, 4, hexc('5A6068'), y=0.0, layer=0, cast=False); road.bias = 20
        snowbank = merge([jitter(sphere(1, 9, 5, hexc('F7FAFC')).xf(ch(T(x, 0, 8.3), S(r, r * 0.35, 0.5))), 0.04, k) for k, (x, r) in enumerate([(-4.5, 0.9), (2.5, 1.0), (5.5, 0.8)])])
        return [(side, np.eye(4)), (curb, np.eye(4)), (road, np.eye(4)), (snowbank, np.eye(4))]
    return _m('street', f)

def snow_strip(z0, z1, x=PX_, w=1.0, h=0.08, key='s'):
    if z1 - z0 < 0.02: return []
    k = (key, round(z0, 2), round(z1, 2))
    if k not in _C:
        if len(_C) > 300: [_C.pop(q) for q in list(_C) if isinstance(q, tuple)]
        m = box(w, h, z1 - z0, hexc('F7FAFC')); m.cast = False; _C[k] = m
    return [(_C[k], T(x, 0.0, (z0 + z1) / 2))]

def ice(z0=1.0, z1=3.6, shine=1.0, x=PX_, w=1.0):
    k = ('ice', round(shine, 1), z0, z1)
    if k not in _C:
        m = box(w, 0.012, z1 - z0, lerp(hexc('C9D6E0'), hexc('8CC8EC'), shine), emit=0.15 + 0.3 * shine); m.cast = False; m.bias = 60; _C[k] = m
    return [(_C[k], T(x, 0.0, (z0 + z1) / 2))]

def puddle(r, z=2.3):
    k = ('pud', round(r, 2))
    if k not in _C:
        m = cylinder(r, 0.006, 16, hexc('6FB8E8'), emit=0.4); m.cast = False; m.bias = 70; _C[k] = m
    return [(_C[k], T(PX_, 0.008, z))]

def shovel():
    def f():
        return merge([box(0.5, 0.32, 0.025, hexc('E04A3A')).xf(ch(Rx(-0.35))), cylinder(0.018, 1.15, 7, hexc('8A5A3A')).xf(ch(T(0, 0.12, -0.04), Rx(-0.75))),
                      box(0.14, 0.03, 0.03, hexc('2B2B2B')).xf(ch(T(0, 0.12, -0.04), Rx(-0.75), T(0, 1.15, 0)))])
    return _m('shovel', f)

def pot():
    def f():
        return merge([cylinder(0.12, 0.2, 14, hexc('B8BEC4')), cylinder(0.122, 0.02, 14, hexc('8E969E')).xf(T(0, 0.19, 0)),
                      box(0.2, 0.025, 0.025, hexc('2B2B2B')).xf(T(0.18, 0.14, 0))])
    return _m('pot', f)

def grains(n, col, seed, z0=4.0, z1=6.0, x=PX_):
    k = ('gr', n, seed)
    if k not in _C:
        rng = np.random.default_rng(seed)
        m = merge([box(0.04, 0.02, 0.04, hexc(col)).xf(T(x + rng.uniform(-0.45, 0.45), 0.012, rng.uniform(z0, z1))) for _ in range(n)]); m.cast = False; m.bias = 90; _C[k] = m
    return [(_C[k], np.eye(4))]

def roger_snow(tv, **kw):
    R, anc = rog(t=tv, **kw)
    R.append((beanie(), ch(anc['head'], T(0, 0.08, 0))))
    return R, anc

def paving():
    def f():
        m = box(1.0, 0.006, 7.5, hexc('9AA3AD'), layer=0, cast=False).xf(T(PX_, 0.0, 3.75)); m.bias = 50; return m
    return [(_m('pav', f), np.eye(4))]

def base(tv):
    return list(facade(1.0)) + street() + paving()

# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : Roger verse de l'eau chaude sur l'allée gelée ; vapeur."""
    p = (PX_ + 0.75, 0, 2.2)
    items = base(tv) + ice(shine=0.4) + puddle(0.12 + 0.25 * at(tv, 0.3, 2.0))
    R, anc = roger_snow(tv, pos=p, yaw=face(p, CAMP, -0.7), armR=(0.5, 1.2), elbowR=0.6, armL=(0.4, 1.1), elbowL=0.6, brow=0.3, mouth=talk(tv))
    items += R
    pp = np.array((PX_ + 0.3, 0.95, 2.3))
    items.append((pot(), ch(T(*pp), Rz(1.1))))
    items += drops(tv, 0.0, T_DANS, [(PX_ + 0.12, 0.9, 2.3)], 0.03, 5, g=6.0, floor=0.0, vel=(-0.25, 0, 0))
    items += smoke(tv, 0.0, tv, (PX_, 0.05, 2.3), 8, 1.8, (0.02, 0.35, 0.05), 0.08, 0.04, 0.14, hexc('FFFFFF'), hexc('EEF3F7'), 3, emit=0.6)
    cam = cam_lerp(((0.9, 1.6, 7.0), (-1.1, 1.0, 2.0), 46), ((0.7, 1.55, 6.4), (-1.1, 1.0, 2.0), 44), at(tv, 0, T_DANS))
    def post(img, cam):
        te = K("Erreur")
        if tv >= te - 0.1: ov.paste(img, ov.cross_icon(80), W / 2, 1500, scale=ov.pop(tv - te + 0.1))
    return items, cam, ENV_SNOW, post

def S2(tv):
    """10 minutes plus tard : patinoire, Roger glisse."""
    p = (PX_, 0, 2.3); u = tv - T_DANS
    items = base(tv) + ice(shine=1.0)
    R, anc = roger_snow(tv, pos=p, yaw=face(p, CAMP, 0.0) + 0.25 * math.sin(u * 5), armR=(2.3, 0.2), armL=(2.3, 0.2), legR=0.5 * math.sin(u * 6), legL=-0.5 * math.sin(u * 6),
                        lean=-0.15, sway=0.2 * math.sin(u * 5), brow=0.6, mouth=0.6)
    items += R
    cam = cam_lerp(((0.2, 1.5, 7.2), (-1.4, 1.0, 2.0), 46), ((0.0, 1.45, 6.6), (-1.45, 1.0, 2.1), 44), at(tv, T_DANS, T_TR))
    def post(img, cam):
        ov.paste(img, ov.pill("10 MINUTES PLUS TARD…", 56, DARK), W / 2, 300, scale=ov.pop(tv - T_DANS))
        tp = K("patinoire")
        if tv >= tp - 0.3: ov.paste(img, ov.pill("PATINOIRE !", 70, BLUE), W / 2, 1480, scale=ov.pop(tv - tp + 0.3))
        for j, (x, y) in enumerate(((330, 1230), (720, 1290), (560, 1180))):
            ov.glow(img, x, y, 60, (255, 255, 255), 0.5 * (0.5 + 0.5 * math.sin(tv * 6 + j * 2)))
    return items, cam, ENV_SNOW, post

def S3(tv):
    """3 gestes + boucle ouverte (le dernier évite une amende)."""
    p = (PX_ + 1.2, 0, 3.6)
    items = base(tv) + ice(shine=1.0)
    items += roger_snow(tv, pos=p, yaw=face(p, CAMP, 0.0), armR=(0.3, 0.9), elbowR=1.5, armL=(0.2, 0.1), brow=0.3, mouth=talk(tv))[0]
    cam = cam_lerp(((-0.1, 1.5, 8.2), (-0.4, 0.95, 3.6), 44), ((-0.15, 1.45, 7.7), (-0.4, 1.0, 3.6), 42), at(tv, T_TR, T_EAU))
    def post(img, cam):
        ov.paste(img, ov.text_img("3 GESTES", 130, ov.YEL), W / 2, 330, scale=ov.pop(tv - T_TR, 0.2))
        td = K("dernier")
        if tv >= td - 0.2: ov.paste(img, ov.pill("LE 3e T'ÉVITE UNE AMENDE", 52, HOT), W / 2, 1480, scale=ov.pop(tv - td + 0.2))
    return items, cam, ENV_SNOW, post

def S4(tv):
    """L'eau chaude fond la glace puis regèle encore plus lisse."""
    tm = K("Mais"); fr = at(tv, tm, K("lisse") + 0.3)
    items = base(tv) + ice(shine=0.4 + 0.6 * fr)
    if fr < 1: items += puddle(0.45 * (1 - fr) + 0.05)
    if tv < tm: items += smoke(tv, T_EAU, tv, (PX_, 0.05, 2.3), 8, 1.6, (0.02, 0.3, 0.05), 0.08, 0.04, 0.12, hexc('FFFFFF'), hexc('EEF3F7'), 4, emit=0.6)
    cam = cam_lerp(((PX_ + 0.9, 1.1, 3.8), (PX_, 0.0, 2.3), 46), ((PX_ + 0.7, 1.0, 3.4), (PX_, 0.0, 2.3), 44), at(tv, T_EAU, T_UN))
    def post(img, cam):
        if tv < tm - 0.2:
            ov.paste(img, ov.pill("ÇA FOND…", 64, HOT), W / 2, 300, scale=ov.pop(tv - T_EAU))
        else:
            ov.tint(img, (120, 180, 255), 0.12 * fr)
            ov.paste(img, ov.pill("…PUIS ÇA REGÈLE", 64, BLUE), W / 2, 300, scale=ov.pop(tv - tm + 0.2))
            tl = K("lisse")
            if tv >= tl - 0.3: ov.paste(img, ov.pill("ENCORE PLUS LISSE", 60, DARK), W / 2, 1520, scale=ov.pop(tv - tl + 0.3))
            for j, (x, y) in enumerate(((380, 900), (700, 1050), (540, 780))):
                ov.glow(img, x, y, 70, (255, 255, 255), 0.6 * fr * (0.5 + 0.5 * math.sin(tv * 6 + j * 2)))
    return items, cam, ENV_SNOW, post

def S5(tv):
    """1 · Déneiger tôt, en poussant la neige à la pelle (moment preuve : l'allée se dégage)."""
    tpo = K("Pousse"); s = lerp(0.6, 5.6, ease(at(tv, T_UN + 0.3, T_Q - 0.2)))
    items = base(tv) + snow_strip(s, 7.4, h=0.09 if tv < K("tassée") - 0.2 else 0.06)
    items += snow_strip(s, s + 0.25, h=0.16, key='pile')
    p = (PX_, 0, s - 0.75)
    R, anc = roger_snow(tv, pos=p, yaw=0.0, armR=(0.15, 0.9), elbowR=0.4, armL=(0.15, 0.9), elbowL=0.4, lean=0.15, legR=0.3 * math.sin(tv * 7), legL=-0.3 * math.sin(tv * 7), mouth=talk(tv), brow=0.2)
    items += R + [(shovel(), T(PX_, 0.0, s - 0.08))]
    cam = cam_lerp(((PX_ + 1.5, 1.7, s + 3.4), (PX_, 0.6, s - 0.4), 50), ((PX_ + 1.3, 1.6, s + 3.0), (PX_, 0.6, s - 0.4), 48), at(tv, T_UN, T_Q))
    def post(img, cam):
        ov.paste(img, ov.pill("1 · DÉNEIGE TÔT", 64, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_UN))
        tl = K("Le"); tt = K("tassée")
        if tl - 0.2 <= tv < tt - 0.2: ov.paste(img, ov.pill("LE MATIN, AVANT LES PAS", 54, GRN), W / 2, 1480, scale=ov.pop(tv - tl + 0.2))
        elif tt - 0.2 <= tv < tpo - 0.2: ov.paste(img, ov.pill("NEIGE TASSÉE = GLACE", 58, BLUE), W / 2, 1480, scale=ov.pop(tv - tt + 0.2))
        elif tv >= tpo - 0.2:
            ov.paste(img, ov.pill("POUSSE, NE SOULÈVE PAS", 56, GRN), W / 2, 1480, scale=ov.pop(tv - tpo + 0.2))
            tm = K("merci")
            if tv >= tm - 0.3: ov.paste(img, ov.pill("TON DOS DIT MERCI", 50, DARK), W / 2, 1600, scale=ov.pop(tv - tm + 0.3))
    return items, cam, ENV_SNOW, post

def S6(tv):
    """Question à commenter."""
    p = (PX_ + 1.2, 0, 3.6)
    items = base(tv) + ice(shine=0.6) + [(shovel(), ch(T(PX_ + 1.75, 0.0, 3.4), Ry(-0.4)))]
    items += roger_snow(tv, pos=p, yaw=face(p, CAMP, 0.0), armR=(0.3, 0.9), elbowR=1.5, armL=(0.2, 0.1), brow=0.3, mouth=talk(tv))[0]
    cam = cam_lerp(((-0.1, 1.5, 8.2), (-0.4, 0.95, 3.6), 44), ((-0.15, 1.45, 7.7), (-0.4, 1.0, 3.6), 42), at(tv, T_Q, T_DEUX))
    def post(img, cam):
        ov.paste(img, ov.pill("ET TOI, TU FAIS QUOI ?", 56, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_Q))
        card(img, [("1 · L'EAU CHAUDE", "", HOT), ("2 · LA PELLE", "", GRN)], at(tv, T_Q + 0.6, T_Q + 1.6), 540, 1440, 760, None, fs=56)
        te = K("Écris-le")
        if tv >= te - 0.2: ov.paste(img, ov.pill("ÉCRIS 1 OU 2 EN COMMENTAIRE", 46, DARK), W / 2, 1680, scale=ov.pop(tv - te + 0.2))
    return items, cam, ENV_SNOW, post

def S7(tv):
    """2 · Le sel, mais pas trop ; par grand froid : sable ou gravillons."""
    tq = K("Quand"); tsa = K("sable"); ttr = K("Trop")
    items = base(tv) + ice(z0=3.6, z1=6.4, shine=0.5)
    n_salt = int(60 * at(tv, T_DEUX + 0.5, ttr))
    if n_salt > 3: items += grains(n_salt - n_salt % 4, 'FFFFFF', 11, 4.2, 5.8)
    if tv < ttr: items += drops(tv, T_DEUX + 0.4, ttr - 0.4, [(PX_ - 0.2, 0.9, 5.0), (PX_ + 0.2, 0.9, 5.0), (PX_, 0.9, 4.8)], 0.04, 7, g=5.0, mesh=_m('salt', lambda: box(0.02, 0.02, 0.02, hexc('FFFFFF'), base=False)))
    if tv >= tsa - 0.2:
        n_s = int(80 * at(tv, tsa - 0.2, tsa + 1.6))
        if n_s > 3: items += grains(n_s - n_s % 4, 'A07A4A', 13, 4.0, 6.0)
    cam = cam_lerp(((PX_ + 0.8, 1.15, 6.6), (PX_, 0.0, 4.95), 46), ((PX_ + 0.7, 1.05, 6.3), (PX_, 0.0, 4.95), 44), at(tv, T_DEUX, T_TROIS))
    def post(img, cam):
        ov.paste(img, ov.pill("2 · LE SEL, MAIS PAS TROP", 56, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_DEUX))
        tu = K("Une")
        if tu - 0.2 <= tv < ttr - 0.2: ov.paste(img, ov.pill("1 PETITE POIGNÉE PAR M²", 56, GRN), W / 2, 1500, scale=ov.pop(tv - tu + 0.2))
        elif ttr - 0.2 <= tv < tq - 0.2:
            ov.paste(img, ov.pill("TROP DE SEL ABÎME :", 54, HOT), W / 2, 1450, scale=ov.pop(tv - ttr + 0.2))
            for k, (w, lab) in enumerate((("béton", "BÉTON"), ("plantes", "PLANTES"), ("pattes", "PATTES"))):
                t = K(w)
                if tv >= t - 0.2: ov.paste(img, ov.pill(lab, 48, DARK), 230 + 310 * k, 1570, scale=ov.pop(tv - t + 0.2))
        elif tv >= tq - 0.2:
            ov.paste(img, ov.pill("GRAND FROID : LE SEL N'AGIT PLUS", 46, BLUE), W / 2, 1450, scale=ov.pop(tv - tq + 0.2))
            if tv >= tsa - 0.2: ov.paste(img, ov.pill("SABLE OU GRAVILLONS", 56, GRN), W / 2, 1570, scale=ov.pop(tv - tsa + 0.2))
    return items, cam, ENV_SNOW, post

def S8(tv):
    """3 · Le trottoir devant chez toi : arrêté du maire, amende, responsabilité."""
    tdn = K("Dans", 2); tr = K("Regarde"); ts = K("Sinon")
    s = lerp(-3.2, 1.2, ease(at(tv, T_TROIS + 0.3, tr)))
    items = base(tv)
    k = ('side', round(s, 2))
    if k not in _C:
        m = box(3.0 - s, 0.07, 1.3, hexc('F7FAFC')); m.cast = False; _C[k] = m
    items.append((_C[k], T((s + 3.0) / 2, 0.0, 8.3)))
    items += [(_m('sclear', lambda: box(0.3, 0.14, 1.3, hexc('F7FAFC'))), T(s + 0.1, 0.0, 8.3))]
    p = (s - 0.75, 0, 8.3)
    R, anc = roger_snow(tv, pos=p, yaw=PI / 2, armR=(0.15, 0.9), elbowR=0.4, armL=(0.15, 0.9), elbowL=0.4, lean=0.15, legR=0.3 * math.sin(tv * 7), legL=-0.3 * math.sin(tv * 7), mouth=talk(tv))
    items += R + [(shovel(), ch(T(s - 0.05, 0.0, 8.3), Ry(PI / 2)))]
    cam = cam_lerp(((p[0] + 1.6, 1.8, 13.2), (p[0] + 0.3, 0.8, 8.2), 46), ((p[0] + 1.4, 1.7, 12.7), (p[0] + 0.3, 0.8, 8.2), 44), at(tv, T_TROIS, T_CTA))
    def post(img, cam):
        ov.paste(img, ov.pill("3 · LE TROTTOIR DEVANT CHEZ TOI", 50, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_TROIS))
        if tdn - 0.2 <= tv < ts - 0.2:
            card(img, [("DÉNEIGER LE TROTTOIR", "OUI", HOT), ("DEVANT CHEZ SOI", "", DARK)], at(tv, tdn - 0.2, tdn + 0.8), 540, 1470, 860, "ARRÊTÉ DU MAIRE", fs=48)
        elif ts - 0.2 <= tv < tr - 0.2:
            ov.paste(img, ov.pill("SINON : AMENDE", 58, HOT), W / 2, 1450, scale=ov.pop(tv - ts + 0.2))
            tre = K("responsabilité")
            if tv >= tre - 0.2: ov.paste(img, ov.pill("+ TA RESPONSABILITÉ SI CHUTE", 50, DARK), W / 2, 1570, scale=ov.pop(tv - tre + 0.2))
        elif tv >= tr - 0.2:
            ov.paste(img, ov.pill("VÉRIFIE SUR LE SITE DE TA MAIRIE", 50, GRN), W / 2, 1450, scale=ov.pop(tv - tr + 0.2))
    return items, cam, ENV_SNOW, post

def S9(tv):
    p = (PX_ + 1.2, 0, 3.6)
    up = 0.3 + 2.1 * at(tv, T_CTA - 0.4, T_CTA)
    items = base(tv) + [(shovel(), ch(T(PX_ + 1.75, 0.0, 3.4), Ry(-0.4)))]
    items += roger_snow(tv, pos=p, yaw=face(p, CAMP, 0.0), armR=(up, 0.1), armL=(up, 0.1), brow=0.2, mouth=max(talk(tv), 0.3) if tv < VEND else 0.5, blush=1.0)[0]
    cam = cam_lerp(((-0.1, 1.5, 8.2), (-0.4, 0.95, 3.6), 44), ((-0.15, 1.45, 7.7), (-0.4, 1.0, 3.6), 42), at(tv, T_CTA, VEND + TAIL))
    def post(img, cam):
        ov.snow(img, tv, 0.3)
    return items, cam, ENV_SNOW, post

SHOTS = [(T_DANS, S1), (T_TR, S2), (T_EAU, S3), (T_UN, S4), (T_Q, S5), (T_DEUX, S6), (T_TROIS, S7), (T_CTA, S8), (99, S9)]

def sfx(P):
    P(aud.hiss(2.0), 0.2, 0.35); P(aud.beep(0.12, 700), K("Erreur"), 0.5)
    P(aud.pop(), T_DANS, 0.5); P(aud.whoosh(0.6), T_DANS + 0.3, 0.4); P(aud.whoosh(0.6), T_DANS + 1.0, 0.4); P(aud.ding(), K("patinoire"), 0.5)
    P(aud.ding(), T_TR, 0.6); P(aud.pop(), K("dernier"), 0.4)
    P(aud.hiss(1.5), T_EAU, 0.3); P(aud.pop(), K("Mais"), 0.4); P(aud.plink(), K("lisse"), 0.5)
    P(aud.pop(), T_UN, 0.5)
    for k in range(6): P(aud.chop(0.4), T_UN + 0.6 + 1.6 * k, 0.15)
    P(aud.pop(), K("tassée"), 0.4); P(aud.pop(), K("Pousse"), 0.4); P(aud.ding(), K("merci"), 0.4)
    P(aud.pop(), T_Q, 0.5); P(aud.pop(), T_Q + 0.6, 0.4); P(aud.pop(), T_Q + 0.75, 0.4); P(aud.pop(), K("Écris-le"), 0.4)
    P(aud.pop(), T_DEUX, 0.5); P(aud.crackle(1.5, 30, 0.3), T_DEUX + 0.5, 0.3); P(aud.pop(), K("Une"), 0.4); P(aud.beep(0.12, 400), K("Trop"), 0.5)
    P(aud.pop(), K("béton"), 0.4); P(aud.pop(), K("plantes"), 0.4); P(aud.pop(), K("pattes"), 0.4); P(aud.pop(), K("Quand"), 0.4); P(aud.crackle(1.5, 30, 0.3), K("sable"), 0.3)
    P(aud.pop(), T_TROIS, 0.5)
    for k in range(5): P(aud.chop(0.4), T_TROIS + 0.6 + 1.8 * k, 0.15)
    P(aud.pop(), K("Dans", 2), 0.4); P(aud.beep(0.12, 400), K("Sinon"), 0.5); P(aud.pop(), K("Regarde"), 0.4)
    P(aud.pop(), T_CTA, 0.5); P(aud.pop(), T_CTA + 0.3, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_allee')
