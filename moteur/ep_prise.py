"""Épisode : « Ta prise électrique souffle de l'air froid ? » — l'air froid entre dans le mur, suit les gaines et ressort par les prises
(surtout sur les murs donnant dehors) ; 1 · test du bâton d'encens (la fumée se couche = fuite) ; 2 · couper le courant au tableau et
vérifier avec une lampe qui doit rester éteinte avant de dévisser la plaque ; 3 · joint en mousse pour prise derrière la plaque (quelques
euros), trou de gaine bouché au mastic, jamais de mousse expansive autour des fils ; boîtier fendu ou doute → électricien.
Sources : legrand.fr (Comment isoler une prise de courant ?), jechange.fr (prises sur mur extérieur, boîtier étanche),
mesdepanneurs.fr (air qui passe par les prises), seloger.com (prises, plinthes, trappes)."""
from epcore import *
from set_bed import outside, bedroom, sashes, env_bed, ZW, WX, WW, WY0, WY1
from set_cuisine import kitchen, panel, env_kitchen, PX, PY, PZ
from w_prise import WORDS, VEND, M
from kit import make_K, make_talk, face, card

OFF, TAIL = 0.3, 3.0
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("Trois", "gestes,"), "3 GESTES"), (("quelques", "euros."), "QUELQUES €")]
HL = {"SOUFFLE", "FROID ?", "FROID", "SOUFFLE !", "3 GESTES", "DERNIER,", "GAINES", "PRISES.", "DEHORS.", "UN", "TEST.", "ENCENS,", "COUCHE,", "FUITE.",
      "DEUX", "COURANT", "TABLEAU.", "ÉTEINTE.", "TROIS", "PÉPITE.", "JOINT", "MOUSSE,", "QUELQUES €", "MASTIC,", "JAMAIS", "EXPANSIVE",
      "ÉLECTRICIEN.", "COMMENTAIRE.", "COMMENTAIRE !"}
SUBS = build_subs(WORDS, MERGE)

T_APP = K("Approche"); T_TR = K("Trois"); T_AIR = K("L'air"); T_UN = K("Un"); T_Q = K("Et"); T_DEUX = K("Deux"); T_LAMP = K("Branche")
T_TROIS = K("Trois", 2); T_PRO = K("Si", 2); T_CTA = K("Alors")
HOOK = ("TA PRISE SOUFFLE", "DE L'AIR FROID ?", T_APP)
CTA = ("ET CHEZ TOI : 1 · ÇA SOUFFLE", "OU 2 · RIEN DU TOUT ?", T_CTA)

BLUE = (40, 120, 230); HOT = (232, 64, 52); DARK = (30, 30, 40); GRN = (40, 160, 80)
P = np.array((-0.6, 1.0, ZW + 0.05))              # centre de la prise (face du mur)
ROG = (0.12, 0, ZW + 0.42); CAMP = (0.2, 1.45, 1.4)
CAM_CLOSE = ((P[0] + 0.02, P[1] + 0.04, P[2] + 0.62), (P[0], P[1] - 0.09, P[2]), 40)
CAM_CLOSE2 = ((P[0] - 0.03, P[1] + 0.03, P[2] + 0.5), (P[0], P[1] - 0.08, P[2]), 40)

def sub_y(tv):
    return 1330 if (T_AIR <= tv < T_Q or T_LAMP <= tv < T_PRO or tv < T_APP) else 1080

# ---------------------------------------------------------------- prise, plaque, joint, lampe, encens
_C = {}
def _m(k, f):
    if k not in _C: _C[k] = f()
    return _C[k]

def plate():
    def f():
        w = hexc('FAFAFA')
        parts = [box(0.09, 0.09, 0.012, w).xf(T(0, -0.045, 0)),
                 cylinder(0.031, 0.008, 18, hexc('EDEDED')).xf(ch(T(0, 0, 0.011), Rx(PI / 2)))]
        parts += [cylinder(0.0055, 0.004, 8, hexc('1E1E1E')).xf(ch(T(s * 0.0125, 0, 0.0165), Rx(PI / 2))) for s in (-1, 1)]
        parts += [box(0.006, 0.012, 0.004, hexc('9A9A9A')).xf(T(0, 0.016, 0.017))]
        m = merge(parts); m.cast = False; return m
    return _m('plate', f)

def box_hole():
    def f():
        parts = [cylinder(0.034, 0.004, 18, hexc('2A2A2E')).xf(ch(T(0, 0, 0.001), Rx(PI / 2))),
                 box(0.05, 0.05, 0.02, hexc('E6E6E6')).xf(T(0, -0.025, 0.004)),
                 cylinder(0.006, 0.006, 8, hexc('1E1E1E')).xf(ch(T(-0.0125, 0, 0.024), Rx(PI / 2))), cylinder(0.006, 0.006, 8, hexc('1E1E1E')).xf(ch(T(0.0125, 0, 0.024), Rx(PI / 2))),
                 cylinder(0.004, 0.006, 6, hexc('3A6FD0')).xf(ch(T(-0.028, -0.026, 0.002), Rx(PI / 2))), cylinder(0.004, 0.006, 6, hexc('C0392B')).xf(ch(T(-0.018, -0.03, 0.002), Rx(PI / 2)))]
        m = merge(parts); m.cast = False; return m
    return _m('hole', f)

def gasket():
    def f():
        c = hexc('F2F2EA')
        m = merge([box(0.088, 0.016, 0.004, c).xf(T(0, 0.028, 0)), box(0.088, 0.016, 0.004, c).xf(T(0, -0.044, 0)),
                   box(0.016, 0.06, 0.004, c).xf(T(-0.036, -0.03, 0)), box(0.016, 0.06, 0.004, c).xf(T(0.036, -0.03, 0))]); m.cast = False; return m
    return _m('gasket', f)

def mastic():
    return _m('mastic', lambda: jitter(sphere(1, 8, 5, hexc('B9BCC0')), 0.12, 4).xf(S(0.012, 0.01, 0.006)))

def lamp():
    def f():
        m = merge([cylinder(0.06, 0.02, 12, hexc('3A3A3A')), cylinder(0.01, 0.22, 6, hexc('3A3A3A')).xf(T(0, 0.02, 0)),
                   cylinder(0.09, 0.12, 12, hexc('FFE7B0'), r2=0.05).xf(T(0, 0.22, 0))]); return m
    return _m('lamp', f)

def lamp_lit():
    return _m('lamp_lit', lambda: cylinder(0.091, 0.121, 12, hexc('FFE7B0'), r2=0.051, emit=0.9).xf(T(0, 0.22, 0)))

def plug():
    def f():
        m = merge([cylinder(0.022, 0.03, 12, hexc('F4F4F4')).xf(Rx(PI / 2)), cylinder(0.008, 0.25, 6, hexc('F4F4F4')).xf(ch(T(0, -0.005, 0.03), Rz(PI * 0.55)))])
        return m
    return _m('plug', f)

def incense():
    def f():
        return merge([cylinder(0.004, 0.24, 6, hexc('8A5A3A')), cylinder(0.0045, 0.012, 6, hexc('FF6A2A'), emit=1.0).xf(T(0, 0.24, 0))])
    return _m('inc', f)

def socket(open_=0.0, gas=0.0, mas=False):
    """open_ 0 = plaque vissée, 1 = plaque retirée (posée devant) ; gas = joint en place (0..1)."""
    out = [(box_hole(), T(*P))]
    if gas > 0.01: out.append((gasket(), T(P[0], P[1] + 0.0, P[2] + 0.004 + 0.12 * (1 - ease(gas)))))
    if mas: out.append((mastic(), T(P[0] - 0.023, P[1] - 0.028, P[2] + 0.004)))
    u = ease(open_)
    out.append((plate(), ch(T(P[0] + 0.12 * u, P[1] - 0.02 * u, P[2] + 0.004 + 0.16 * u), Ry(-0.5 * u))))
    return out

def scene(rog_kw=None, tv=0.0, **kw):
    items = list(outside()) + list(bedroom()) + sashes(0.0) + socket(**kw)
    if rog_kw is not None: items += rog(t=tv, **rog_kw)[0]
    return items

def cold_air(img, cam, tv, u, k=1.0, n=3):
    """Filets d'air bleus qui sortent de la prise."""
    if u <= 0: return
    for j in range(n):
        ph = (tv * 0.9 + j / n) % 1.0
        a = proj(cam, (P[0] + 0.02 * (j - 1), P[1] + 0.01 * (j - 1), P[2] + 0.02)); b = proj(cam, (P[0] + 0.05 * (j - 1), P[1] - 0.03 + 0.03 * (j - 1), P[2] + 0.14 + 0.1 * ph))
        ov.arrow(img, [a, b], min(1.0, u * (0.4 + ph)), (90, 170, 255), 14, int(210 * k * (1 - 0.5 * ph)))

# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : gros plan sur la prise, l'air froid en sort."""
    items = scene(tv=tv)
    cam = cam_lerp(((P[0] + 0.05, P[1] + 0.05, P[2] + 0.75), (P[0], P[1] - 0.09, P[2]), 40), CAM_CLOSE, at(tv, 0, T_APP))
    def post(img, cam):
        ov.tint(img, (90, 150, 255), 0.1)
        cold_air(img, cam, tv, at(tv, 0.2, 0.8))
        ov.snow(img, tv, 0.25)
    return items, cam, env_bed(night=0.3), post

def S2(tv):
    """« Approche ta main » : Roger tend la main devant la prise, frisson."""
    t_s = K("souffle", 2)
    items = scene(rog_kw=dict(pos=ROG, yaw=face(ROG, CAMP, 0.15), armL=(1.15, 0.25), armR=(0.2, 0.1), brow=0.4 if tv >= t_s else -0.2,
                              mouth=talk(tv), shiver=1.0 if tv >= t_s - 0.2 else 0.0), tv=tv)
    cam = cam_lerp(((-0.3, 1.3, ZW + 3.7), (-0.3, 1.0, ZW), 50), ((-0.3, 1.25, ZW + 3.3), (-0.3, 1.0, ZW), 48), at(tv, T_APP, T_TR))
    def post(img, cam):
        cold_air(img, cam, tv, at(tv, T_APP, T_APP + 0.6), 0.9)
        if tv >= t_s - 0.2: ov.paste(img, ov.pill("OUI, ÇA SOUFFLE !", 64, BLUE), W / 2, 1480, scale=ov.pop(tv - t_s + 0.2))
    return items, cam, env_bed(night=0.3), post

def S3(tv):
    """3 gestes + boucle ouverte."""
    items = scene(rog_kw=dict(pos=ROG, yaw=face(ROG, CAMP, 0.0), armR=(0.3, 0.9), elbowR=1.5, armL=(0.2, 0.1), brow=0.3, mouth=talk(tv)), tv=tv)
    cam = cam_lerp(((0.15, 1.5, ZW + 3.5), (0.2, 1.0, ZW), 52), ((0.15, 1.45, ZW + 3.1), (0.2, 1.05, ZW), 50), at(tv, T_TR, T_AIR))
    def post(img, cam):
        ov.paste(img, ov.text_img("3 GESTES", 130, ov.YEL), W / 2, 330, scale=ov.pop(tv - T_TR, 0.2))
        td = K("dernier")
        if tv >= td - 0.2: ov.paste(img, ov.pill("LE 3e : PRESQUE PERSONNE", 52, HOT), W / 2, 1480, scale=ov.pop(tv - td + 0.2))
        if tv >= td + 0.5: ov.paste(img, ov.pill("NE LE CONNAÎT", 52, DARK), W / 2, 1600, scale=ov.pop(tv - td - 0.5))
    return items, cam, env_bed(night=0.3), post

def S4(tv):
    """Le chemin de l'air : dehors → dans le mur → le long des gaines → la prise."""
    items = scene(tv=tv)
    cam = cam_lerp(((-0.42, 1.45, ZW + 1.9), (-0.45, 1.4, ZW), 56), ((-0.48, 1.4, ZW + 1.6), (-0.5, 1.35, ZW), 54), at(tv, T_AIR, T_UN))
    def post(img, cam):
        u = at(tv, T_AIR + 0.1, K("ressort") + 0.3)
        pts = [proj(cam, p) for p in ((WX - WW / 2 + 0.05, 1.9, ZW + 0.06), (-0.6, 1.95, ZW + 0.06), (-0.6, 1.45, ZW + 0.06), (P[0], P[1] + 0.06, P[2] + 0.02))]
        ov.arrow(img, pts, u, (90, 170, 255), 22, 235)
        if tv >= K("gaines") - 0.3: ov.paste(img, ov.pill("L'AIR SUIT LES GAINES", 54, BLUE), W / 2, 300, scale=ov.pop(tv - K("gaines") + 0.3))
        cold_air(img, cam, tv, at(tv, K("ressort"), K("ressort") + 0.5))
        ts = K("Surtout")
        if tv >= ts - 0.2: ov.paste(img, ov.pill("SURTOUT SUR LES MURS QUI DONNENT DEHORS", 40, DARK), W / 2, 1600, scale=ov.pop(tv - ts + 0.2))
    return items, cam, env_bed(night=0.3), post

def S5(tv):
    """1 · Le test de l'encens : la fumée se couche = fuite (moment preuve)."""
    tc = K("couche"); sweep = at(tv, K("passe-le"), tc - 0.2)
    x = lerp(P[0] - 0.22, P[0] + 0.0, ease(sweep))
    src = np.array((x, P[1] + 0.03, P[2] + 0.05))
    items = scene(tv=tv)
    items.append((incense(), ch(T(x, P[1] - 0.21, P[2] + 0.05), Rz(-0.1))))
    t0 = T_UN; bend = tv >= tc - 0.4
    vel = (0.0, 0.1, 0.0) if not bend else (0.03, 0.02, 0.16)
    items += smoke(tv, max(t0, tv - 2.0), tv, src, 16, 1.1, vel, 0.006, 0.005, 0.016, hexc('DADADA'), hexc('B8B8B8'), 7, emit=0.5)
    if bend: items += smoke(tv, tc - 0.4, tv, src, 12, 1.0, (0.05, 0.01, 0.2), 0.006, 0.005, 0.016, hexc('DADADA'), hexc('B8B8B8'), 9, emit=0.5)
    cam = cam_lerp(((P[0] + 0.5, P[1] + 0.08, P[2] + 0.55), (P[0] - 0.02, P[1] - 0.04, P[2] + 0.08), 42), ((P[0] + 0.42, P[1] + 0.06, P[2] + 0.48), (P[0] - 0.01, P[1] - 0.04, P[2] + 0.08), 42), at(tv, T_UN, T_Q))
    def post(img, cam):
        ov.paste(img, ov.pill("1 · LE TEST DE L'ENCENS", 56, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_UN))
        if tv >= tc - 0.3:
            ov.paste(img, ov.pill("LA FUMÉE SE COUCHE = FUITE", 54, HOT), W / 2, 1520, scale=ov.pop(tv - tc + 0.3))
            xx, yy = proj(cam, P); ov.ring(img, xx, yy, 150, 150, at(tv, tc - 0.3, tc + 0.3))
    return items, cam, env_bed(night=0.3), post

def S6(tv):
    """Question à commenter."""
    items = scene(rog_kw=dict(pos=ROG, yaw=face(ROG, CAMP, 0.0), armR=(0.3, 0.9), elbowR=1.5, armL=(0.2, 0.1), brow=0.3, mouth=talk(tv)), tv=tv)
    cam = cam_lerp(((0.15, 1.5, ZW + 3.4), (0.2, 1.0, ZW), 52), ((0.15, 1.45, ZW + 3.0), (0.2, 1.05, ZW), 50), at(tv, T_Q, T_DEUX))
    def post(img, cam):
        ov.paste(img, ov.pill("ET CHEZ TOI, ÇA SOUFFLE ?", 54, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_Q))
        card(img, [("1 · OUI", "💨" if False else "ÇA SOUFFLE", BLUE), ("2 · NON", "RIEN", GRN)], at(tv, T_Q + 0.6, T_Q + 1.6), 540, 1440, 760, None, fs=56)
        te = K("Écris-le")
        if tv >= te - 0.2: ov.paste(img, ov.pill("ÉCRIS 1 OU 2 EN COMMENTAIRE", 46, DARK), W / 2, 1680, scale=ov.pop(tv - te + 0.2))
    return items, cam, env_bed(night=0.3), post

def S7(tv):
    """2 · On coupe le courant au tableau (le disjoncteur de la chambre descend)."""
    down = at(tv, K("coupe") + 0.2, K("coupe") + 0.5)
    items = list(kitchen()) + panel({(0, 0): 1.0, (1, 2): 1 - down})
    cam = cam_lerp(((PX + 0.05, PY - 0.1, PZ + 1.2), (PX, PY - 0.1, PZ), 40), ((PX + 0.03, PY - 0.12, PZ + 0.95), (PX, PY - 0.12, PZ), 40), at(tv, T_DEUX, T_LAMP))
    def post(img, cam):
        ov.paste(img, ov.pill("2 · COUPE LE COURANT", 60, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_DEUX))
        if down > 0.5:
            x, y = proj(cam, (PX - 0.15 + 0.045 + 0.047 * 2, PY - 0.19, PZ + 0.07)); ov.ring(img, x, y, 80, 110, at(tv, K("coupe") + 0.5, K("coupe") + 0.9))
            ov.paste(img, ov.pill("DISJONCTEUR DE LA PIÈCE ↓" if False else "LE DISJONCTEUR DE LA PIÈCE", 50, DARK), W / 2, 1480, scale=ov.pop(tv - K("coupe") - 0.5))
    return items, cam, env_kitchen(), post

def S8(tv):
    """Lampe branchée qui reste éteinte, puis la plaque se dévisse."""
    td = K("dévisses"); unplug = at(tv, td - 0.6, td - 0.3)
    items = scene(tv=tv, open_=at(tv, td, td + 0.7))
    if unplug < 1:
        items += [(lamp(), T(P[0] + 0.24, 0.0 + 0.62, P[2] + 0.18)), (plug(), T(P[0], P[1], P[2] + 0.015 + 0.06 * unplug))]
    else:
        items += [(lamp(), T(P[0] + 0.24, 0.62, P[2] + 0.18))]
    # petite console pour poser la lampe
    items.append((_m('shelf', lambda: box(0.5, 0.04, 0.3, hexc('B98557'))), T(P[0] + 0.24, 0.58, P[2] + 0.15)))
    cam = cam_lerp(((P[0] + 0.2, P[1] + 0.05, P[2] + 1.45), (P[0] + 0.12, P[1] - 0.2, P[2]), 46), ((P[0] + 0.12, P[1] + 0.03, P[2] + 1.1), (P[0] + 0.06, P[1] - 0.15, P[2]), 44), at(tv, T_LAMP, T_TROIS))
    def post(img, cam):
        ov.paste(img, ov.pill("2 · VÉRIFIE AVEC UNE LAMPE", 56, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_LAMP))
        te = K("éteinte")
        if te - 0.3 <= tv < td - 0.2:
            ov.paste(img, ov.pill("ELLE RESTE ÉTEINTE = OK", 54, GRN), W / 2, 1520, scale=ov.pop(tv - te + 0.3))
            x, y = proj(cam, (P[0] + 0.24, 0.9, P[2] + 0.18)); ov.paste(img, ov.check_icon(60), x + 120, y, scale=ov.pop(tv - te + 0.3))
        if tv >= td - 0.2: ov.paste(img, ov.pill("LÀ SEULEMENT : TU DÉVISSES", 52, DARK), W / 2, 1520, scale=ov.pop(tv - td + 0.2))
    return items, cam, env_bed(night=0.3), post

def S9(tv):
    """3 · La pépite : joint en mousse derrière la plaque, mastic sur la gaine, jamais de mousse expansive, on revisse."""
    tj = K("joint"); tm = K("mastic"); tr = K("revisses")
    items = scene(tv=tv, open_=1 - at(tv, tr, tr + 0.7), gas=at(tv, tj, tj + 0.6), mas=tv >= tm)
    cam = cam_lerp(CAM_CLOSE, CAM_CLOSE2, at(tv, T_TROIS, T_PRO))
    def post(img, cam):
        ov.paste(img, ov.pill("3 · LA PÉPITE", 64, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_TROIS))
        tq = K("quelques")
        if tj - 0.2 <= tv < tm - 0.3:
            ov.paste(img, ov.pill("JOINT MOUSSE SPÉCIAL PRISE", 54, GRN), W / 2, 1520, scale=ov.pop(tv - tj + 0.2))
            if tv >= tq - 0.2: ov.paste(img, ov.pill("QUELQUES EUROS", 54, DARK), W / 2, 1640, scale=ov.pop(tv - tq + 0.2))
        elif tm - 0.3 <= tv < tr - 0.2:
            x, y = proj(cam, (P[0] - 0.023, P[1] - 0.028, P[2])); ov.ring(img, x, y, 70, 70, at(tv, tm - 0.3, tm + 0.2), GRN)
            ov.paste(img, ov.pill("UN PEU DE MASTIC SUR LA GAINE", 50, GRN), W / 2, 1520, scale=ov.pop(tv - tm + 0.3))
            tx = K("jamais")
            if tv >= tx - 0.2:
                ov.paste(img, ov.pill("JAMAIS DE MOUSSE EXPANSIVE", 50, HOT), W / 2, 1640, scale=ov.pop(tv - tx + 0.2))
                ov.paste(img, ov.cross_icon(50), W / 2 + 400, 1640, scale=ov.pop(tv - tx + 0.2))
        elif tv >= tr - 0.2:
            ov.paste(img, ov.pill("ON REVISSE, ON REMET LE COURANT", 48, DARK), W / 2, 1520, scale=ov.pop(tv - tr + 0.2))
            ov.paste(img, ov.check_icon(60), W / 2, 1660, scale=ov.pop(tv - tr - 0.6))
    return items, cam, env_bed(night=0.3), post

def S10(tv):
    """Boîtier fendu ou doute → électricien."""
    items = scene(rog_kw=dict(pos=ROG, yaw=face(ROG, CAMP, 0.0), armR=(0.4, 1.2), elbowR=1.2, armL=(0.4, 1.2), elbowL=1.2, brow=-0.3, mouth=talk(tv)), tv=tv)
    cam = cam_lerp(((0.15, 1.5, ZW + 3.6), (0.2, 1.0, ZW), 50), ((0.15, 1.5, ZW + 3.2), (0.2, 1.05, ZW), 48), at(tv, T_PRO, T_CTA))
    def post(img, cam):
        ov.paste(img, ov.pill("BOÎTIER FENDU OU UN DOUTE ?", 54, HOT), W / 2, 1480, scale=ov.pop(tv - T_PRO))
        te = K("électricien")
        if tv >= te - 0.3: ov.paste(img, ov.pill("→ UN ÉLECTRICIEN", 56, DARK), W / 2, 1600, scale=ov.pop(tv - te + 0.3))
    return items, cam, env_bed(night=0.3), post

def S11(tv):
    up = 0.3 + 2.1 * at(tv, T_CTA - 0.4, T_CTA)
    items = scene(rog_kw=dict(pos=ROG, yaw=face(ROG, CAMP, 0.0), armR=(up, 0.1), armL=(up, 0.1), brow=0.2,
                              mouth=max(talk(tv), 0.3) if tv < VEND else 0.5, blush=1.0), tv=tv)
    cam = cam_lerp(((0.15, 1.5, ZW + 3.5), (0.2, 1.0, ZW), 54), ((0.15, 1.45, ZW + 3.1), (0.2, 1.05, ZW), 52), at(tv, T_CTA, VEND + TAIL))
    def post(img, cam):
        ov.tint(img, (255, 160, 70), 0.04)
    return items, cam, env_bed(night=0.2, warm=0.3), post

SHOTS = [(T_APP, S1), (T_TR, S2), (T_AIR, S3), (T_UN, S4), (T_Q, S5), (T_DEUX, S6), (T_LAMP, S7), (T_TROIS, S8), (T_PRO, S9), (T_CTA, S10), (99, S11)]

def sfx(P_):
    P_(aud.wind(1.6), 0.1, 0.45); P_(aud.pop(), T_APP, 0.4); P_(aud.wind(1.2), K("souffle", 2), 0.4)
    P_(aud.ding(), T_TR, 0.6); P_(aud.pop(), K("dernier"), 0.4)
    P_(aud.whoosh(1.0), T_AIR + 0.1, 0.4); P_(aud.pop(), K("gaines"), 0.4); P_(aud.pop(), K("Surtout"), 0.4)
    P_(aud.pop(), T_UN, 0.5); P_(aud.hiss(1.2), K("passe-le"), 0.15); P_(aud.ding(), K("couche"), 0.5)
    P_(aud.pop(), T_Q, 0.5); P_(aud.pop(), T_Q + 0.6, 0.4); P_(aud.pop(), T_Q + 0.75, 0.4); P_(aud.pop(), K("Écris-le"), 0.4)
    P_(aud.pop(), T_DEUX, 0.5); P_(aud.clunk(0.3, 200), K("coupe") + 0.3, 0.7)
    P_(aud.pop(), T_LAMP, 0.5); P_(aud.tick(), K("éteinte"), 0.6); P_(aud.ding(), K("éteinte") + 0.2, 0.4); P_(aud.tick(), K("dévisses"), 0.5)
    P_(aud.pop(), T_TROIS, 0.5); P_(aud.pop(), K("joint"), 0.5); P_(aud.pop(), K("mastic"), 0.4); P_(aud.beep(0.12, 400), K("jamais"), 0.5); P_(aud.tick(), K("revisses"), 0.5)
    P_(aud.pop(), T_PRO, 0.5); P_(aud.pop(), T_CTA, 0.5); P_(aud.pop(), T_CTA + 0.3, 0.5); P_(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_prise')
