"""Épisode long (61-64 s, 18 h) : « Ton joint de baignoire est tout noir ? Le frotte pas ! » — le noir, c'est de la moisissure rentrée dans
le silicone : aucune brosse ne la fera partir, il faut refaire le joint. 1/3 enlever tout l'ancien joint (cutter, il vient en bande, gratter
les restes ; jamais de neuf par-dessus l'ancien). 2/3 nettoyer et laisser bien sécher (le silicone n'accroche pas sur un support mouillé).
3/3 ruban de masquage de chaque côté, silicone sanitaire fongicide, lissage au doigt mouillé d'eau savonneuse, ruban retiré tout de suite :
trait net. Pas d'eau pendant 24 h (voir la cartouche).
Sources : Castorama (« comment faire un joint silicone » : support propre et sec, ruban de masquage, lissage), Espace Aubade (joint moisi à
renouveler, ne pas poser le neuf sur l'ancien), mesdepanneurs.fr (silicone « pièces humides / sanitaire / fongicide »), Bricomarché (extracteur
ou cutter, temps de séchage de la cartouche)."""
from epcore import *
from w_silicone import WORDS, VEND, M
from kit import make_K, make_talk, face, card

OFF, TAIL = 0.3, 1.6
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("blanc", "ou", "noir", "?"), "BLANC OU NOIR ?"), (("blanc", "ou", "noir."), "BLANC OU NOIR."), (("trois", "étapes."), "3 ÉTAPES."),
         (("vingt-quatre", "heures,"), "24 HEURES,"), (("ruban", "de", "masquage,"), "RUBAN DE MASQUAGE,")]
HL = {"JOINT", "NOIR ?", "FROTTE", "PAS !", "MOISISSURE,", "RENTRÉE", "SILICONE.", "AUCUNE", "REFAIRE", "3 ÉTAPES.", "TROISIÈME,", "PRO.",
      "ENLÈVES", "TOUT", "CUTTER,", "BANDE.", "GRATTES.", "JAMAIS", "PAR-DESSUS", "BLANC OU NOIR ?", "BLANC OU NOIR.", "NETTOIES,", "SÉCHER.",
      "MOUILLÉ.", "MALIN", "RUBAN DE MASQUAGE,", "SANITAIRE,", "FONGICIDE.", "DOIGT,", "SAVONNEUSE.", "RETIRES", "PARFAIT,", "DROIT.",
      "24 HEURES,", "CARTOUCHE.", "NOIR,"}
SUBS = build_subs(WORDS, MERGE)

T_LF = K("Le"); T_ATT = K("Attends"); T_NOIR = K("Le", 2); T_IL = K("Il"); T_ET1 = K("Et"); T_P1 = K("Premier"); T_CUT = K("Un")
T_REST = K("Les"); T_JAM = K("Jamais"); T_Q1 = K("Toi"); T_ECR1 = K("Écris"); T_P2 = K("Deuxième"); T_SIL = K("Le", 3); T_P3 = K("Troisième")
T_POS = K("Tu"); T_LIS = K("Tu", 2); T_RET = K("Et", 2); T_RES = K("Résultat"); T_BON = K("Bon"); T_Q = K("Alors"); T_MOI = K("Moi")
HOOK = ("TON JOINT EST", "TOUT NOIR ?", T_LF)
CTA = ("ET CHEZ TOI,", "BLANC OU NOIR ?", T_Q)

BLUE = (40, 120, 230); HOT = (232, 64, 52); GRN = (40, 160, 80); DARK = (30, 30, 40)
ZB = -1.05
TX0, TX1 = -1.0, 0.6               # baignoire (x)
TY = 0.56                          # rebord
ZF = ZB + 0.06                     # face de la faïence
JZ = ZF + 0.01                     # axe du joint
NJ = 40
JX = np.linspace(TX0 + 0.04, TX1 - 0.04, NJ + 1)
JC = 0.5 * (JX[:-1] + JX[1:])
_RNG = np.random.default_rng(7)
DIRT = np.clip(_RNG.uniform(0.45, 1.0, NJ) * (0.6 + 0.4 * np.sin(JC * 7) ** 2), 0, 1)
ROG = (1.15, 0, -0.45); CAMP = (0.6, 1.45, 2.3)
CAM_ROG = (((0.75, 1.42, 2.3), (0.95, 1.05, -0.6), 50), ((0.78, 1.4, 2.0), (0.95, 1.07, -0.6), 48))
MX = -0.2                          # endroit du gros plan
CAM_J = ((MX + 0.22, TY + 0.32, ZF + 0.55), (MX, TY + 0.01, ZF), 40)
CAM_J2 = ((MX + 0.14, TY + 0.22, ZF + 0.38), (MX, TY + 0.01, ZF), 38)
CAM_JL = ((MX + 0.45, TY + 0.4, ZF + 0.95), (MX - 0.1, TY + 0.02, ZF), 44)
_C = {}

def _m(k, f):
    if k not in _C: _C[k] = f()
    return _C[k]

def sub_y(tv):
    rog_ = (T_ATT <= tv < T_NOIR) or (T_IL <= tv < T_P1) or (T_Q1 <= tv < T_P2) or tv >= T_Q
    return 1080 if rog_ or tv >= T_BON else 1320

def env():
    return dict(bg=(0.1, 0.1, 0.12), sun=(0.5, 0.8, 0.4), sun_col=(0.38, 0.37, 0.36), sky_amb=(0.5, 0.52, 0.56), gnd_amb=(0.34, 0.33, 0.32),
                points=[((0.6, 2.2, 1.2), (1.0, 0.93, 0.8), 0.45, 2.6)], shadow=0.3, shadow_col=(0.12, 0.1, 0.12), shadow_box=(-1.95, 2.5, -1.0, 3.0))

# ---------------------------------------------------------------- décor
def bathroom():
    if 'set' in _C: return _C['set']
    fl = quad_grid(-2.6, 2.6, -1.0, 3.0, 13, 10, hexc('CFC8BC'), layer=0, cast=False, amt=0.03, seed=23)
    c = fl.V[fl.F].mean(1); cx = ((c[:, 0] + 2.6) / 0.4).astype(int) + ((c[:, 2] + 1) / 0.4).astype(int)
    fl.C = fl.C * np.where(cx % 2 == 0, 1.0, 0.9)[:, None]
    kw = dict(cull=False, cast=False, layer=1)
    wl = merge([box(5.2, 3, 0.1, hexc('C9DCE4'), **kw).xf(T(0, 0, ZB)), box(0.1, 3, 4, hexc('BCD0D9'), **kw).xf(T(-2.0, 0, 1.0))])
    wl.layer = 1
    fai = merge([box(TX1 - TX0 + 0.2, 1.4, 0.02, hexc('9FBFCC'), cast=False).xf(T((TX0 + TX1) / 2, TY - 0.02, ZB + 0.05))] +
                [box(TX1 - TX0 + 0.2, 0.006, 0.024, hexc('AFC0C6'), cast=False).xf(T((TX0 + TX1) / 2, y, ZB + 0.052)) for y in np.arange(TY + 0.15, TY + 1.38, 0.15)] +
                [box(0.006, 1.38, 0.024, hexc('AFC0C6'), cast=False).xf(T(x, TY, ZB + 0.052)) for x in np.arange(TX0 - 0.05, TX1 + 0.1, 0.15)])
    tub = merge([box(TX1 - TX0, TY, 0.75, hexc('D8D1C2')).xf(T((TX0 + TX1) / 2, 0, ZF + 0.375)),
                 box(TX1 - TX0 - 0.16, 0.012, 0.6, hexc('DCE6EA'), cast=False).xf(T((TX0 + TX1) / 2, TY - 0.004, ZF + 0.39)),
                 box(TX1 - TX0 + 0.004, 0.08, 0.004, hexc('E6E6E2'), cast=False).xf(T((TX0 + TX1) / 2, TY - 0.08, ZF + 0.752))])
    fai.layer = 1; tub.layer = 1
    chrome = hexc('D5DADF')
    mix = merge([box(0.22, 0.06, 0.06, chrome).xf(T(TX0 + 0.35, TY + 0.25, ZF + 0.03)), cylinder(0.018, 0.14, 8, chrome).xf(ch(T(TX0 + 0.35, TY + 0.28, ZF + 0.03), Rx(PI / 2)))])
    towel = merge([box(0.5, 0.03, 0.03, chrome).xf(T(1.4, 1.25, ZB + 0.12)), box(0.44, 0.6, 0.04, hexc('F2B33D')).xf(T(1.4, 0.68, ZB + 0.12))])
    plant = merge([cylinder(0.08, 0.2, 10, hexc('C9703E'), r2=0.1).xf(T(1.85, 0, -0.75)), jitter(sphere(0.18, 8, 6, hexc('4F9A4A')), 0.1, 3).xf(T(1.85, 0.38, -0.75))])
    bott = merge([cylinder(0.035, 0.16, 10, hexc('6FB7A0')).xf(T(TX1 - 0.12, TY, ZF + 0.08)), cylinder(0.03, 0.12, 10, hexc('E04A3A')).xf(T(TX1 - 0.22, TY, ZF + 0.07))])
    st = [(fl, np.eye(4)), (wl, np.eye(4)), (fai, np.eye(4)), (tub, np.eye(4)), (mix, np.eye(4)), (towel, np.eye(4)), (plant, np.eye(4)), (bott, np.eye(4))]
    _C['set'] = st; return st

def seg_mesh(col, k, size=0.018):
    key = ('seg', k, tuple(np.round(col, 2)), size)
    return _m(key, lambda: box((JX[1] - JX[0]) * 1.02, size, size, col, cast=False, emit=0.35 if k else 0.0))

def joint(dirty=1.0, cut=None, residue=0.0, new=0.0, new_end=None, smooth=0.0):
    """Ancien joint (dirty 0 blanc .. 1 noir) retiré à gauche de `cut` ; restes `residue` ; nouveau joint posé jusqu'à `new_end`."""
    out = []
    for i in range(NJ):
        x = JC[i]
        if cut is not None and x < cut:
            if residue > 0.02 and (i * 7) % 3 == 0:
                out.append((_m('res', lambda: box(0.012, 0.006, 0.008, hexc('5A5A55'), cast=False)), T(x + 0.01, TY, JZ + 0.002)))
            continue
        d = dirty * DIRT[i]
        col = lerp(hexc('F2F2EE'), hexc('2E3030'), d)
        out.append((seg_mesh(np.round(col, 1), 0), T(x, TY - 0.004, JZ)))
    if new > 0:
        xe = TX1 if new_end is None else new_end
        sz = 0.032 if smooth < 0.5 else 0.028
        col = hexc('FFFFFF') if smooth >= 0.5 else hexc('F4F6F6')
        col = col * 1.0
        for i in range(NJ):
            if JC[i] > xe: break
            out.append((seg_mesh(col, 1, sz), T(JC[i], TY - 0.006, JZ)))
    return out

def tape(wall=1.0, rim=1.0, peel=0.0):
    out = []
    m = _m('tp', lambda: box(1, 0.022, 0.004, hexc('3A7BD5'), cast=False))
    m2 = _m('tp2', lambda: box(1, 0.004, 0.022, hexc('3A7BD5'), cast=False))
    L = (TX1 - TX0 - 0.06)
    if wall > 0 and peel < 1:
        out.append((m, ch(T(TX0 + 0.03 + L * peel + L * wall * (1 - peel) / 2, TY + 0.02, ZF + 0.003), S(L * wall * (1 - peel), 1, 1))))
    if rim > 0 and peel < 1:
        out.append((m2, ch(T(TX0 + 0.03 + L * peel + L * rim * (1 - peel) / 2, TY + 0.002, ZF + 0.035), S(L * rim * (1 - peel), 1, 1))))
    return out

def cutter(M):
    return [(_m('cut', lambda: merge([box(0.03, 0.025, 0.13, hexc('F2C230')), box(0.012, 0.012, 0.04, hexc('C8CDD2')).xf(T(0, 0.006, -0.08))])), M)]

def brush(M):
    return [(_m('br', lambda: merge([box(0.05, 0.03, 0.2, hexc('2E9F6A')), box(0.045, 0.03, 0.06, hexc('F7F7F7')).xf(T(0, -0.03, -0.06))])), M)]

def strip_peel(cut, lift):
    """Bande de joint qui se décolle : segments qui montent depuis `cut` vers la main."""
    out = []
    m = seg_mesh(np.round(lerp(hexc('F2F2EE'), hexc('2E3030'), 0.8), 1), 0)
    for k in range(6):
        u = k / 5
        out.append((m, T(cut - 0.03 * k, TY + 0.01 + lift * (0.012 * k + 0.004 * k * k), JZ + 0.01 * k * lift)))
    return out

def gun(M):
    return [(_m('gun', lambda: merge([cylinder(0.025, 0.2, 10, hexc('F7F7F7')).xf(Rz(-PI / 2)), cylinder(0.008, 0.06, 6, hexc('E04A3A'), r2=0.003).xf(ch(T(-0.0, 0, 0), Rz(PI / 2))),
                                       box(0.03, 0.12, 0.02, hexc('3A3F45')).xf(T(0.2, -0.12, 0)), cylinder(0.005, 0.12, 6, hexc('9AA0A6')).xf(ch(T(0.2, 0, 0), Rz(-PI / 2)))])), M)]

def finger(M):
    return [(_m('fg', lambda: merge([cylinder(0.011, 0.09, 8, hexc('F2C2A0')).xf(Rz(-PI / 2)), sphere(0.012, 6, 4, hexc('F2C2A0')).xf(T(0.0, 0, 0)),
                                      jitter(sphere(0.026, 8, 6, hexc('F2C2A0')), 0.02, 3).xf(T(0.1, 0.01, 0))])), M)]

def cloth(M):
    return [(_m('cl', lambda: jitter(box(0.14, 0.02, 0.09, hexc('E86E9A')), 0.01, 4)), M)]

def scene(extra=(), **jk):
    return list(bathroom()) + joint(**jk) + list(extra)

def rpose(tv, **kw):
    d = dict(pos=ROG, yaw=face(ROG, CAMP, -0.1), armL=(0.2, 0.1), armR=(0.2, 0.1), brow=0.2, mouth=talk(tv), t=tv); d.update(kw); return d

def num(img, txt, col, tv, t0):
    ov.paste(img, ov.pill(txt, 60, col), W / 2, 300, scale=ov.pop(tv - t0))

# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : la brosse frotte le joint noir, rien ne change."""
    x = MX + 0.08 * math.sin(tv * 11)
    items = scene(brush(ch(T(x, TY + 0.05, JZ + 0.02), Rx(-0.5))), dirty=1.0)
    cam = cam_lerp(CAM_JL, CAM_J, ease(at(tv, 0, T_LF + 0.6)))
    def post(img, cam):
        if tv > 0.6:
            a = proj(cam, (MX - 0.15, TY, JZ)); b = proj(cam, (MX + 0.15, TY, JZ))
            ov.ring(img, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 300, 120, at(tv, 0.6, 1.1), HOT)
        if tv >= T_LF - 0.05: ov.paste(img, ov.cross_icon(90), 820, 620, scale=ov.pop(tv - T_LF + 0.05))
    return items, cam, env(), post

def S2(tv):
    items = scene(dirty=1.0) + rog(**rpose(tv, armR=(0.4, 1.3), elbowR=1.2, brow=0.4))[0]
    cam = cam_lerp(*CAM_ROG, at(tv, T_ATT, T_NOIR))
    return items, cam, env(), lambda img, cam: None

def S3(tv):
    """Le noir = moisissure dans le silicone ; aucune brosse."""
    t_auc = K("Aucune")
    items = scene(brush(ch(T(MX + 0.25, TY + 0.06, JZ + 0.06), Rx(-0.4), Ry(0.4))) if tv >= t_auc else [], dirty=1.0)
    cam = cam_lerp(CAM_J, CAM_J2, at(tv, T_NOIR, T_IL))
    def post(img, cam):
        ov.paste(img, ov.pill("LE NOIR = MOISISSURE", 58, DARK), W / 2, 300, scale=ov.pop(tv - T_NOIR))
        if tv >= K("rentrée") - 0.2: ov.paste(img, ov.pill("ELLE EST DANS LE SILICONE", 52, HOT), W / 2, 1480, scale=ov.pop(tv - K("rentrée") + 0.2))
        if tv >= t_auc - 0.1:
            ov.paste(img, ov.pill("AUCUNE BROSSE", 56, HOT), W / 2, 1600, scale=ov.pop(tv - t_auc + 0.1))
            ov.paste(img, ov.cross_icon(80), 830, 620, scale=ov.pop(tv - t_auc))
    return items, cam, env(), post

def S4(tv):
    """Roger : on refait le joint, 3 étapes, la 3e fait un joint de pro."""
    items = scene(dirty=1.0) + rog(**rpose(tv, armR=(2.4, 0.2) if tv < T_ET1 else (0.4, 1.3), elbowR=0.0 if tv < T_ET1 else 1.2, brow=0.4))[0]
    cam = cam_lerp(*CAM_ROG, at(tv, T_IL, T_P1))
    def post(img, cam):
        if tv >= K("étapes") - 0.3: ov.paste(img, ov.text_img("3 ÉTAPES", 130, ov.YEL), W / 2, 330, scale=ov.pop(tv - K("étapes") + 0.3, 0.2))
        if tv >= T_ET1: ov.paste(img, ov.pill("LA 3e = UN JOINT DE PRO", 52, ov.ORANGE), W / 2, 1480, scale=ov.pop(tv - T_ET1))
    return items, cam, env(), post

def S5(tv):
    """1/3 : on enlève tout l'ancien joint (cutter, bande, restes grattés ; jamais par-dessus)."""
    cut = TX0 + 0.04 + (MX + 0.2 - TX0) * ease(at(tv, T_CUT, T_REST - 0.2))
    if tv < T_CUT:
        items = scene(dirty=1.0)
    elif tv < T_REST:
        items = scene(cutter(ch(T(cut + 0.02, TY + 0.03, JZ + 0.04), Ry(1.3), Rx(-0.5))) + strip_peel(cut, ease(at(tv, K("tires") - 0.2, K("tires") + 0.4))),
                      dirty=1.0, cut=cut, residue=1.0)
    else:
        res = 1.0 - at(tv, K("grattes") - 0.2, T_JAM)
        sx = MX + 0.1 * math.sin(tv * 9)
        items = scene(cutter(ch(T(sx, TY + 0.02, JZ + 0.03), Ry(1.6), Rx(-0.9))) if tv < T_JAM else [], dirty=1.0, cut=MX + 0.2, residue=res)
    cam = cam_lerp(CAM_JL, CAM_J, at(tv, T_P1, T_REST)) if tv < T_REST else cam_lerp(CAM_J, CAM_J2, at(tv, T_REST, T_Q1))
    def post(img, cam):
        num(img, "1/3 · TOUT L'ANCIEN JOINT", ov.ORANGE, tv, T_P1)
        if T_CUT - 0.1 <= tv < T_REST: ov.paste(img, ov.pill("CUTTER : IL VIENT EN BANDE", 50, BLUE), W / 2, 1480, scale=ov.pop(tv - T_CUT + 0.1))
        if T_REST <= tv < T_JAM: ov.paste(img, ov.pill("LES RESTES : ON GRATTE", 52, BLUE), W / 2, 1480, scale=ov.pop(tv - T_REST))
        if tv >= T_JAM - 0.1:
            ov.paste(img, ov.pill("JAMAIS DE NEUF PAR-DESSUS", 50, HOT), W / 2, 1480, scale=ov.pop(tv - T_JAM + 0.1))
            ov.paste(img, ov.cross_icon(80), 830, 620, scale=ov.pop(tv - T_JAM))
    return items, cam, env(), post

def S6(tv):
    """Question : blanc ou noir ?"""
    items = scene(dirty=1.0, cut=MX + 0.2) + rog(**rpose(tv, armR=(0.3, 0.9), elbowR=1.5, brow=0.5))[0]
    cam = cam_lerp(*CAM_ROG, at(tv, T_Q1, T_P2))
    def post(img, cam):
        ov.paste(img, ov.text_img("TES JOINTS :", 96, ov.WHITE), W / 2, 260, scale=ov.pop(tv - T_Q1))
        ov.paste(img, ov.text_img("BLANCS OU NOIRS ?", 96, ov.YEL), W / 2, 380, scale=ov.pop(tv - T_Q1 - 0.3))
        if tv >= T_ECR1 - 0.2:
            card(img, [("BLANC", "", (120, 120, 120)), ("NOIR", "", DARK)], at(tv, T_ECR1 - 0.2, T_ECR1 + 0.6), 540, 1600, 600, None, fs=60)
    return items, cam, env(), post

def S7(tv):
    """2/3 : on nettoie, on laisse sécher."""
    t_sec = K("sécher"); wipe = tv < t_sec
    cx = -0.1 * math.cos((tv - T_P2) * 5) * 0.8
    extra = cloth(ch(T(MX + cx, TY + 0.03, JZ + 0.03), Rx(-0.3))) if wipe else []
    if wipe:
        extra += [(_m('wet', lambda: box(1, 0.004, 0.05, hexc('9CCBE6'), emit=0.3, cast=False)), ch(T((TX0 + TX1) / 2, TY + 0.001, ZF + 0.03), S(TX1 - TX0 - 0.1, 1, 1)))]
    items = scene(extra, dirty=0.0, cut=TX1 + 1)
    cam = cam_lerp(CAM_JL, CAM_J, at(tv, T_P2, T_P3))
    def post(img, cam):
        num(img, "2/3 · NETTOIE ET SÈCHE", ov.ORANGE, tv, T_P2)
        if tv >= t_sec - 0.2:
            ov.paste(img, ov.pill("BIEN SEC", 60, GRN), W / 2, 1480, scale=ov.pop(tv - t_sec + 0.2))
            ov.paste(img, ov.check_icon(80), 830, 620, scale=ov.pop(tv - t_sec))
        if tv >= T_SIL - 0.1: ov.paste(img, ov.pill("SUR DU MOUILLÉ, ÇA N'ACCROCHE PAS", 42, HOT), W / 2, 1600, scale=ov.pop(tv - T_SIL + 0.1))
    return items, cam, env(), post

def S8(tv):
    """3/3 : ruban de masquage de chaque côté."""
    u1 = ease(at(tv, K("ruban") - 0.2, K("ruban") + 0.8)); u2 = ease(at(tv, K("chaque") - 0.2, K("chaque") + 0.7))
    items = scene(tape(max(u1, 0.001), max(u2, 0.001)), dirty=0.0, cut=TX1 + 1)
    cam = cam_lerp(CAM_JL, CAM_J, at(tv, T_P3, T_POS))
    def post(img, cam):
        num(img, "3/3 · LE TRUC DE PRO", ov.ORANGE, tv, T_P3)
        if tv >= K("ruban") - 0.2: ov.paste(img, ov.pill("RUBAN DE MASQUAGE", 56, BLUE), W / 2, 1480, scale=ov.pop(tv - K("ruban") + 0.2))
        if tv >= K("chaque") - 0.2: ov.paste(img, ov.pill("DE CHAQUE CÔTÉ", 56, BLUE), W / 2, 1600, scale=ov.pop(tv - K("chaque") + 0.2))
    return items, cam, env(), post

def S9(tv):
    """Silicone sanitaire fongicide au pistolet, puis lissage au doigt mouillé."""
    if tv < T_LIS:
        xe = TX0 + 0.04 + (TX1 - TX0 - 0.08) * ease(at(tv, T_POS, T_LIS - 0.1))
        items = scene(tape() + gun(ch(T(xe + 0.03, TY + 0.06, JZ + 0.05), Rz(0.6), Ry(-0.3))), dirty=0.0, cut=TX1 + 1, new=1, new_end=xe)
        cam = cam_lerp(CAM_JL, ((MX + 0.4, TY + 0.38, ZF + 0.85), (MX + 0.05, TY + 0.02, ZF), 44), at(tv, T_POS, T_LIS))
    else:
        xf = TX0 + 0.04 + (TX1 - TX0 - 0.08) * ease(at(tv, T_LIS + 0.2, T_RET - 0.1))
        items = scene(tape() + finger(ch(T(xf, TY + 0.012, JZ + 0.012), Ry(-0.5), Rz(-0.3))), dirty=0.0, cut=TX1 + 1, new=1, smooth=0.0) + \
            [(seg_mesh(hexc('FFFFFF'), 2, 0.03), T(JC[i], TY - 0.006, JZ + 0.002)) for i in range(NJ) if JC[i] < xf]
        cam = cam_lerp(CAM_J, CAM_J2, at(tv, T_LIS, T_RET))
    def post(img, cam):
        if tv < T_LIS:
            ov.paste(img, ov.pill("SILICONE SANITAIRE", 56, BLUE), W / 2, 300, scale=ov.pop(tv - T_POS))
            if tv >= K("fongicide") - 0.3: ov.paste(img, ov.pill("MARQUÉ « FONGICIDE »", 54, GRN), W / 2, 1480, scale=ov.pop(tv - K("fongicide") + 0.3))
        else:
            ov.paste(img, ov.pill("LISSE AU DOIGT", 58, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_LIS))
            if tv >= K("savonneuse") - 0.3: ov.paste(img, ov.pill("MOUILLÉ D'EAU SAVONNEUSE", 50, BLUE), W / 2, 1480, scale=ov.pop(tv - K("savonneuse") + 0.3))
    return items, cam, env(), post

def S10(tv):
    """Preuve : on retire le ruban tout de suite, trait parfait."""
    peel = ease(at(tv, T_RET + 0.3, T_RES - 0.1))
    items = scene(tape(peel=peel), dirty=0.0, cut=TX1 + 1, new=1, smooth=1.0)
    cam = cam_lerp(CAM_J2, CAM_J, at(tv, T_RET, T_BON))
    def post(img, cam):
        ov.paste(img, ov.pill("RUBAN RETIRÉ TOUT DE SUITE", 50, BLUE), W / 2, 300, scale=ov.pop(tv - T_RET))
        if tv >= T_RES - 0.1:
            ov.paste(img, ov.pill("UN TRAIT PARFAIT", 60, GRN), W / 2, 1480, scale=ov.pop(tv - T_RES + 0.1))
            ov.paste(img, ov.check_icon(80), 830, 620, scale=ov.pop(tv - T_RES))
    return items, cam, env(), post

def S11(tv):
    """Pas d'eau pendant 24 h (voir la cartouche)."""
    items = scene(dirty=0.0, cut=TX1 + 1, new=1, smooth=1.0)
    cam = cam_lerp(CAM_JL, CAM_J, at(tv, T_BON, T_Q))
    def post(img, cam):
        card(img, [("PAS D'EAU", "24 H", HOT), ("VOIR", "LA CARTOUCHE", BLUE)], at(tv, T_BON, T_BON + 1.0), 540, 1460, 900, None, fs=48)
    return items, cam, env(), post

def S12(tv):
    up = 0.3 + 1.9 * at(tv, T_MOI - 0.3, T_MOI + 0.1)
    items = scene(dirty=0.0, cut=TX1 + 1, new=1, smooth=1.0) + rog(**rpose(tv, armR=(up, 0.1), armL=(0.3, 0.9), elbowL=1.5, brow=0.35,
                                                                             mouth=max(talk(tv), 0.25) if tv < VEND else 0.5, blush=1.0 if tv > VEND else 0.0))[0]
    cam = cam_lerp(*CAM_ROG, at(tv, T_Q, VEND + TAIL))
    def post(img, cam):
        card(img, [("BLANC", "", (120, 120, 120)), ("NOIR", "MOI !" if tv >= T_MOI else "", DARK)], at(tv, T_Q + 0.3, T_Q + 1.0), 540, 1620, 600, None,
             hl=1 if tv >= T_MOI else None, fs=60)
    return items, cam, env(), post

SHOTS = [(T_ATT, S1), (T_NOIR, S2), (T_IL, S3), (T_P1, S4), (T_Q1, S5), (T_P2, S6), (T_P3, S7), (T_POS, S8), (T_RET, S9), (T_BON, S10),
         (T_Q, S11), (99, S12)]

def sfx(P):
    for k in range(6): P(aud.chop(0.25), 0.1 + 0.25 * k, 0.25)
    P(aud.thud(), T_LF, 0.5); P(aud.pop(), T_ATT, 0.5); P(aud.pop(), T_NOIR, 0.5); P(aud.thud(), K("Aucune"), 0.4)
    P(aud.ding(), K("étapes"), 0.6); P(aud.riser(1.0), T_ET1, 0.3)
    P(aud.pop(), T_P1, 0.5); P(aud.chop(0.3), T_CUT, 0.4); P(aud.chop(0.3), K("tires"), 0.4); P(aud.pop(), T_REST, 0.4); P(aud.thud(), T_JAM, 0.4)
    P(aud.pop(), T_Q1, 0.5); P(aud.pop(), T_ECR1, 0.5)
    P(aud.pop(), T_P2, 0.5); P(aud.ding(), K("sécher"), 0.5); P(aud.pop(), T_P3, 0.5); P(aud.pop(), K("ruban"), 0.4); P(aud.pop(), K("chaque"), 0.4)
    P(aud.pop(), T_POS, 0.5); P(aud.pop(), T_LIS, 0.5); P(aud.pop(), T_RET, 0.5); P(aud.ding(), T_RES, 0.6); P(aud.tick(), T_BON, 0.5)
    P(aud.pop(), T_Q, 0.5); P(aud.ding(), T_MOI, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_silicone')
