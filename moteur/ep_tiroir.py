"""Épisode court (≈ 28 s, 18 h) : « Arrête de tirer comme un fou ! » — tiroir en bois qui coince : on le sort et on frotte une
vieille bougie sur les coulisses ; la cire bouche les fibres, le bois glisse au lieu d'accrocher ; le tiroir file tout seul. Pas de
savon : avec l'humidité, il fait gonfler le bois.
Sources : mesdepanneurs.fr (« tiroir qui coulisse mal » : frotter les glissières avec une bougie ; le savon risque de faire gonfler le
bois si l'atmosphère est humide), consoGlobe (bougie frottée là où le tiroir frotte contre le meuble), forum (paraffine sur les glissières)."""
from epcore import *
from set_bed import bedroom, outside, sashes, env_bed
from w_tiroir import WORDS, VEND, M
from kit import make_K, make_talk, face, card

OFF, TAIL = 0.3, 1.2
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("oui", "ou", "non", "?"), "OUI OU NON ?"), (("comme", "un", "fou", "!"), "COMME UN FOU !"), (("vieille", "bougie."), "VIEILLE BOUGIE."),
         (("tout", "seul."), "TOUT SEUL.")]
HL = {"ARRÊTE", "TIRER", "COMME UN FOU !", "VIEILLE BOUGIE.", "SORS", "FROTTES", "COULISSES", "LISSE", "BRILLANT.", "CIRE", "FIBRES,", "GLISSE",
      "FILE", "TOUT SEUL.", "FORCER.", "SAVON,", "GONFLER", "COINCE", "OUI OU NON ?"}
SUBS = build_subs(WORDS, MERGE)

T_PRENDS = K("Prends"); T_SORS = K("sors"); T_FROTTES = K("frottes"); T_LA = K("là")
T_CIRE = K("La"); T_REMETS = K("remets"); T_FILE = K("file"); T_PAS = K("pas"); T_BON = K("Bon")
T_OUI = K("Oui", 2)
HOOK = ("ARRÊTE DE TIRER", "COMME UN FOU !", T_PRENDS)
CTA = ("UN TIROIR QUI COINCE ?", "OUI OU NON ?", T_BON)

HOT = (232, 64, 52); GRN = (40, 160, 80); DARK = (30, 30, 40); BRN = (120, 80, 50)
# commode contre le mur du fond, à droite de la fenêtre
CMX, CMZ = 2.05, -2.07            # centre
CW, CH, CD = 0.92, 0.86, 0.44
DY = (0.64, 0.38, 0.12)           # bas des 3 tiroirs
DH = 0.2
ZF = CMZ + CD / 2                 # façade
ROG = (1.2, 0, -1.25); CAMP = (1.3, 1.45, 1.0)
CAM_ROG = (((1.75, 1.45, 1.5), (1.62, 1.05, -1.3), 46), ((1.75, 1.45, 1.25), (1.62, 1.08, -1.3), 44))
_C = {}


def _m(k, f, bias=0.0):
    if k not in _C:
        m = f()
        if bias: m.bias = bias
        _C[k] = m
    return _C[k]


def env():
    return env_bed(0.0, 0.0)


WOOD = hexc('C08A55'); WOOD2 = hexc('A87442'); WOODIN = hexc('D8B282'); RUN = hexc('9C6A3C')


def commode():
    def f():
        parts = [box(CW, 0.04, CD, WOOD2).xf(T(CMX, CH - 0.04, CMZ)), box(0.03, CH - 0.04, CD, WOOD2).xf(T(CMX - CW / 2 + 0.015, 0.0, CMZ)),
                 box(0.03, CH - 0.04, CD, WOOD2).xf(T(CMX + CW / 2 - 0.015, 0.0, CMZ)), box(CW, CH, 0.02, WOOD2 * 0.8).xf(T(CMX, 0, CMZ - CD / 2 + 0.01)),
                 box(CW - 0.06, 0.06, 0.02, WOOD2).xf(T(CMX, 0.0, ZF - 0.01))]
        # traverses entre les tiroirs + intérieur sombre du logement du haut
        for y in DY:
            parts.append(box(CW - 0.06, 0.02, CD - 0.02, WOOD2).xf(T(CMX, y - 0.02, CMZ)))
        parts.append(box(CW - 0.06, DH + 0.02, 0.01, hexc('3A2A1C')).xf(T(CMX, DY[0], CMZ - CD / 2 + 0.03)))
        # deux tiroirs du bas fermés (façade + bouton)
        for y in DY[1:]:
            parts.append(box(CW - 0.07, DH - 0.012, 0.022, WOOD).xf(T(CMX, y + 0.004, ZF + 0.011)))
            parts.append(sphere(0.022, 8, 6, hexc('E9D9B8')).xf(T(CMX, y + DH / 2, ZF + 0.035)))
        # objets posés dessus
        parts += [cylinder(0.07, 0.2, 10, hexc('5E8F6E')).xf(T(CMX - 0.28, CH, CMZ - 0.05)), sphere(0.13, 8, 6, hexc('4F9A55')).xf(T(CMX - 0.28, CH + 0.3, CMZ - 0.05)),
                  box(0.24, 0.3, 0.03, hexc('2F4F6F')).xf(ch(T(CMX + 0.22, CH, CMZ - 0.12), Rx(-0.12)))]
        return merge(parts)
    return [(_m('com', f), np.eye(4))]


def drawer_mesh(shine=0.0):
    """Tiroir du haut ; origine = milieu bas de la façade (face arrière de la façade à z = 0, caisson vers -z).
    Coulisses = les tasseaux sous les côtés ; shine 0..1 = cire passée (plus clair, brillant)."""
    k = int(round(shine * 5))
    def f():
        run = lerp(RUN, hexc('E8D2A8'), k / 5); em = 0.25 * k / 5
        dw = CW - 0.07; depth = CD - 0.04
        p = [box(dw, DH - 0.012, 0.022, WOOD).xf(T(0, 0.004, 0.011)), sphere(0.022, 8, 6, hexc('E9D9B8')).xf(T(0, DH / 2, 0.035)),
             box(0.015, DH - 0.04, depth, WOODIN).xf(T(-dw / 2 + 0.03, 0.02, -depth / 2)), box(0.015, DH - 0.04, depth, WOODIN).xf(T(dw / 2 - 0.03, 0.02, -depth / 2)),
             box(dw - 0.06, 0.012, depth, WOODIN * 0.95).xf(T(0, 0.02, -depth / 2)), box(dw - 0.06, DH - 0.06, 0.015, WOODIN).xf(T(0, 0.02, -depth + 0.008)),
             box(0.03, 0.02, depth, run, emit=em).xf(T(-dw / 2 + 0.03, 0.0, -depth / 2)), box(0.03, 0.02, depth, run, emit=em).xf(T(dw / 2 - 0.03, 0.0, -depth / 2))]
        return merge(p)
    return _m('dr%d' % k, f)


def drawer(open_, shine=0.0, M=None):
    if M is None:
        M = T(CMX, DY[0] + 0.006, ZF + open_)
    return [(drawer_mesh(shine), M)]


def hand(M, col_sleeve=None):
    def f():
        return merge([sphere(0.042, 8, 6, SKIN).xf(S(1.0, 0.8, 1.1)), sphere(0.02, 6, 4, SKIN).xf(T(0.045, 0.01, -0.01)),
                      cylinder(0.034, 0.2, 10, SWEAT).xf(ch(T(0, 0, 0.03), Rx(PI / 2)))])
    return [(_m('hand', f), M)]


def candle(M, wax=0.0):
    def f():
        return merge([cylinder(0.022, 0.16, 10, hexc('F6F1E4')), cylinder(0.0022, 0.02, 4, hexc('2A2622')).xf(T(0, 0.16, 0))])
    return [(_m('cand', f), M)]


def soap(M):
    def f():
        return merge([jitter(sphere(1, 10, 6, hexc('F2A7C0')).xf(S(0.07, 0.03, 0.045)), 0.0, 1)])
    return [(_m('soap', f), M)]


def rpose(tv, **kw):
    d = dict(pos=ROG, yaw=face(ROG, CAMP, -0.15), armL=(0.2, 0.1), armR=(0.2, 0.1), brow=0.2, mouth=talk(tv), t=tv); d.update(kw); return d


def base(extra=()):
    return list(outside()) + list(bedroom()) + sashes(0.0) + commode() + list(extra)


KNOB = np.array((CMX, DY[0] + DH / 2 + 0.006, ZF + 0.035))
CAM_D = ((CMX + 0.75, 1.35, ZF + 2.7), (CMX, 0.6, ZF), 40)
CAM_D2 = ((CMX + 0.65, 1.3, ZF + 2.35), (CMX, 0.6, ZF), 40)
# tiroir sorti, posé sur un côté sur le lit d'à côté ? non : posé à plat sur le tapis devant la commode, retourné (coulisses en l'air)
FLOOR_P = np.array((CMX - 0.1, 0.0, -1.2))
def M_flip():
    return ch(T(FLOOR_P[0], FLOOR_P[1] + DH + 0.006, FLOOR_P[2]), Rz(PI), Ry(PI / 2))
CAM_F = ((FLOOR_P[0] + 0.55, 0.95, FLOOR_P[2] + 1.35), (FLOOR_P[0] + 0.2, 0.18, FLOOR_P[2] + 0.15), 38)
CAM_F2 = ((FLOOR_P[0] + 0.45, 0.8, FLOOR_P[2] + 1.1), (FLOOR_P[0] + 0.2, 0.2, FLOOR_P[2] + 0.2), 36)
CX, CY = 6.0, 1.0                 # vue en coupe des fibres (décor à part)
ENV_CUT = dict(bg=(0.86, 0.88, 0.92), sun=(0.2, 0.6, 0.8), sun_col=(0.45, 0.45, 0.45), sky_amb=(0.6, 0.6, 0.62), gnd_amb=(0.5, 0.5, 0.5),
               points=[], shadow=0.0, shadow_col=(0.2, 0.2, 0.2), shadow_box=(5, 7, -1, 1))


def runner_world(M, s, u):
    """Point du tasseau gauche (s = -1) ou droit (s = 1) du tiroir, à la fraction u de sa longueur, dans le repère monde."""
    dw = CW - 0.07; depth = CD - 0.04
    p = np.array((s * (dw / 2 - 0.03), 0.0, -depth * u, 1.0))
    return (M @ p)[:3]


# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : on tire le tiroir, il coince, ça secoue."""
    j = 0.03 * (0.5 + 0.5 * math.sin(tv * 16)) * (1 - at(tv, T_PRENDS - 0.35, T_PRENDS - 0.1))
    sh = 0.006 * math.sin(tv * 47)
    o = 0.035 + j
    Mh = ch(T(KNOB[0] + sh, KNOB[1] - 0.01, KNOB[2] + o + 0.03), Rx(0.2))
    items = base(drawer(o, 0.0, ch(T(CMX + sh, DY[0] + 0.006, ZF + o), Rz(0.02 * math.sin(tv * 23)))) + hand(Mh))
    cam = cam_lerp(((CMX + 0.55, 1.15, ZF + 1.9), (CMX, 0.68, ZF), 40), CAM_D, ease(at(tv, 0, T_PRENDS)))
    def post(img, cam):
        if tv > 0.5:
            x, y = proj(cam, tuple(KNOB)); ov.ring(img, x, y, 230, 170, at(tv, 0.5, 0.9), HOT)
    return items, cam, env(), post


def S2(tv):
    """Roger sort une vieille bougie."""
    kb = K("vieille")
    up = 0.3 + 1.4 * ease(at(tv, T_PRENDS - 0.1, T_PRENDS + 0.4))
    p, anc = rog(**rpose(tv, armR=(up, 0.5), elbowR=0.9, brow=0.45))
    items = base(drawer(0.035)) + p + candle(ch(T(*anc['handR'][:3, 3]), T(0, 0.04, 0.0), S(2.0)))
    cam = cam_lerp(*CAM_ROG, at(tv, T_PRENDS, T_SORS))
    def post(img, cam):
        if tv >= kb - 0.1:
            ov.paste(img, ov.pill("UNE VIEILLE BOUGIE", 60, GRN), W / 2, 300, scale=ov.pop(tv - kb + 0.1))
    return items, cam, env(), post


def S3(tv):
    """Tu sors le tiroir (il vient avec un à-coup), puis tu frottes la bougie sur les coulisses."""
    if tv < T_FROTTES - 0.2:
        u = ease(at(tv, T_SORS - 0.1, T_FROTTES - 0.3))
        o = 0.035 + 0.45 * u
        Mh = ch(T(KNOB[0], KNOB[1] - 0.01, KNOB[2] + o + 0.03), Rx(0.2))
        items = base(drawer(o) + hand(Mh))
        cam = cam_lerp(CAM_D, ((CMX + 0.6, 1.1, ZF + 1.3), (CMX, 0.65, ZF + 0.2), 44), at(tv, T_SORS, T_FROTTES))
        def post(img, cam):
            ov.paste(img, ov.pill("TU SORS LE TIROIR", 58, DARK), W / 2, 300, scale=ov.pop(tv - T_SORS + 0.1))
        return items, cam, env(), post
    Md = M_flip()
    s = 0.5 + 0.5 * math.sin((tv - T_FROTTES) * 9)
    pc = runner_world(Md, -1, 0.15 + 0.7 * s)
    shine = at(tv, T_FROTTES, T_LA + 0.3)
    Mc = ch(T(pc[0], pc[1] + 0.035, pc[2] + 0.01), Rz(-1.35), S(1.4))
    items = base(drawer(0, shine * 0.6, Md) + candle(Mc) + hand(ch(T(pc[0] + 0.02, pc[1] + 0.08, pc[2] - 0.05), Ry(PI * 0.85))))
    cam = cam_lerp(CAM_F, CAM_F2, at(tv, T_FROTTES, T_LA))
    def post(img, cam):
        ov.paste(img, ov.pill("SUR LES COULISSES", 58, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_FROTTES + 0.2))
        a = runner_world(Md, -1, 0.05); b = runner_world(Md, -1, 0.95)
        xa, ya = proj(cam, tuple(a)); xb, yb = proj(cam, tuple(b))
        ov.arrow(img, [(xa, ya - 70), (xb, yb - 70)], at(tv, T_FROTTES, T_FROTTES + 0.5), ov.YEL)
    return items, cam, env(), post


def S4(tv):
    """Et là : le bois devient lisse et brillant (gros plan sur la coulisse cirée)."""
    Md = M_flip()
    pc = runner_world(Md, -1, 0.2 + 0.5 * at(tv, T_LA, T_CIRE))
    items = base(drawer(0, 1.0, Md) + candle(ch(T(pc[0] + 0.05, pc[1] + 0.035, pc[2] + 0.01), Rz(-1.35), S(1.4))))
    mid = runner_world(Md, -1, 0.5)
    cam = cam_lerp(((mid[0] + 0.2, mid[1] + 0.6, mid[2] + 1.05), tuple(mid), 36), ((mid[0] + 0.15, mid[1] + 0.5, mid[2] + 0.85), tuple(mid), 34), at(tv, T_LA, T_CIRE))
    def post(img, cam):
        kl = K("lisse") - 0.1
        for k in range(3):
            q = runner_world(Md, -1, 0.25 + 0.25 * k); x, y = proj(cam, tuple(q))
            ov.glow(img, x, y, 110, (255, 250, 230), 0.55 * at(tv, kl + 0.15 * k, kl + 0.15 * k + 0.3) * (0.7 + 0.3 * math.sin(tv * 6 + k)))
        if tv >= kl:
            ov.paste(img, ov.pill("LISSE ET BRILLANT", 60, GRN), W / 2, 1480, scale=ov.pop(tv - kl))
            ov.paste(img, ov.check_icon(80), W / 2, 330, scale=ov.pop(tv - kl - 0.2))
    return items, cam, env(), post


def fibers(wax):
    """Vue en coupe : bois rugueux (pics) ; la cire (blanche) remplit les creux ; wax 0..1."""
    def f():
        rng = np.random.default_rng(4)
        p = [box(1.2, 0.3, 0.1, WOOD2, base=False).xf(T(CX, CY - 0.15, 0)), box(2.2, 1.6, 0.02, hexc('EDE6DA'), cast=False).xf(T(CX, CY - 0.9, -0.12))]
        for k in range(24):
            h = rng.uniform(0.03, 0.07)
            p.append(box(0.035, h, 0.1, WOOD2 * rng.uniform(0.85, 1.05)).xf(ch(T(CX - 0.57 + 0.05 * k, CY, 0), Rz(rng.uniform(-0.3, 0.3)))))
        return merge(p)
    out = [(_m('fib', f), np.eye(4))]
    if wax > 0.01:
        wm = _m('waxl', lambda: box(1.2, 1.0, 0.104, hexc('FFF6DC'), emit=0.25))
        out.append((wm, ch(T(CX, CY, 0), S(1, 0.075 * ease(wax), 1))))
    return out


def S5(tv):
    """La cire bouche les fibres : le bois glisse au lieu d'accrocher (vue en coupe)."""
    wax = at(tv, T_CIRE + 0.3, K("fibres") + 0.3)
    kg = K("glisse")
    ux = (tv - kg) * 0.5 if tv >= kg else 0.0
    items = fibers(wax)
    blk = _m('blk', lambda: box(0.3, 0.12, 0.1, WOODIN))
    shake = 0.0 if tv >= kg else 0.01 * math.sin(tv * 40) * at(tv, T_CIRE, T_CIRE + 0.3)
    items.append((blk, T(CX - 0.3 + ux, CY + 0.075 * ease(wax) + (0.07 if wax < 0.5 else 0.0) + abs(shake), 0)))
    cam = cam_lerp(((CX, CY + 0.05, 2.7), (CX, CY + 0.05, 0.0), 34), ((CX, CY + 0.05, 2.4), (CX, CY + 0.05, 0.0), 32), at(tv, T_CIRE, T_REMETS))
    def post(img, cam):
        ov.paste(img, ov.pill("VUE EN COUPE", 40, DARK), 230, 520, scale=ov.pop(tv - T_CIRE))
        if tv < kg:
            ov.paste(img, ov.pill("LA CIRE BOUCHE LES FIBRES", 52, ov.ORANGE), W / 2, 1480, scale=ov.pop(tv - K("bouche") + 0.1))
        else:
            ov.paste(img, ov.pill("ÇA GLISSE !", 64, GRN), W / 2, 1480, scale=ov.pop(tv - kg))
    return items, cam, ENV_CUT, post


def S6(tv):
    """Tu remets le tiroir… et il file tout seul (preuve), puis il ressort d'un doigt."""
    tf = T_FILE
    if tv < tf - 0.1:
        o = 0.25
    else:
        o = 0.25 * (1 - ease(at(tv, tf - 0.1, tf + 0.35)))
        o += 0.3 * ease(at(tv, tf + 0.9, tf + 1.3))
    extra = []
    if tv < tf + 0.05:
        extra = hand(ch(T(KNOB[0], KNOB[1] - 0.01, KNOB[2] + o + 0.04), Rx(0.2)))
    items = base(drawer(o, 1.0) + extra)
    cam = cam_lerp(CAM_D, CAM_D2, at(tv, T_REMETS, T_PAS))
    def post(img, cam):
        if tv >= tf - 0.05:
            ov.paste(img, ov.text_img("ZOU !", 140, ov.YEL), W / 2, 330, scale=ov.pop(tv - tf + 0.05, 0.15))
            ov.paste(img, ov.pill("IL FILE TOUT SEUL", 60, GRN), W / 2, 1480, scale=ov.pop(tv - tf + 0.05))
    return items, cam, env(), post


def S7(tv):
    """Et pas de savon : avec l'humidité, il fait gonfler le bois."""
    kg = K("gonfler")
    sw = 1 + 0.06 * ease(at(tv, kg - 0.2, kg + 0.4))
    Ms = ch(T(CMX - 0.2, CH + 0.03, ZF - 0.12), Ry(0.4))
    items = base(drawer(0.0, 1.0, ch(T(CMX, DY[0] + 0.006, ZF), S(1, sw, 1))) + soap(Ms))
    cam = cam_lerp(((CMX + 0.4, 1.55, ZF + 2.4), (CMX - 0.05, 0.7, ZF), 40), ((CMX + 0.35, 1.5, ZF + 2.1), (CMX - 0.05, 0.7, ZF), 40), at(tv, T_PAS, T_BON))
    def post(img, cam):
        x, y = proj(cam, (CMX - 0.2, CH + 0.06, ZF - 0.12))
        ov.paste(img, ov.cross_icon(90), x, y - 120, scale=ov.pop(tv - T_PAS))
        ov.paste(img, ov.pill("PAS DE SAVON", 62, HOT), W / 2, 300, scale=ov.pop(tv - T_PAS))
        if tv >= kg - 0.2:
            ov.paste(img, ov.pill("HUMIDITÉ = BOIS QUI GONFLE", 50, DARK), W / 2, 1480, scale=ov.pop(tv - kg + 0.2))
    return items, cam, env(), post


def S8(tv):
    """Question finale."""
    up = 0.3 + 1.9 * at(tv, T_OUI - 0.3, T_OUI + 0.1)
    items = base(drawer(0.0, 1.0)) + rog(**rpose(tv, armR=(up, 0.1), armL=(0.3, 0.9), elbowL=1.5, brow=0.35,
                                                 mouth=max(talk(tv), 0.25) if tv < VEND else 0.5, blush=1.0 if tv > VEND else 0.0))[0]
    cam = cam_lerp(((1.3, 1.5, 1.9), (1.22, 1.45, -1.3), 46), ((1.3, 1.5, 1.65), (1.22, 1.45, -1.3), 44), at(tv, T_BON, VEND + TAIL))
    def post(img, cam):
        if tv >= T_OUI - 0.2:
            card(img, [("OUI", "", GRN), ("NON", "", HOT)], at(tv, T_OUI - 0.2, T_OUI + 0.6), 540, 1620, 600, None, hl=None, fs=60)
    return items, cam, env(), post


def sub_y(tv):
    if T_PRENDS <= tv < T_SORS or tv >= T_BON:
        return 1080
    return 1320


SHOTS = [(T_PRENDS, S1), (T_SORS, S2), (T_LA, S3), (T_CIRE, S4), (T_REMETS, S5), (T_PAS, S6), (T_BON, S7), (99, S8)]


def sfx(P):
    for k in range(5): P(aud.clunk(0.2), 0.1 + 0.32 * k, 0.4)
    P(aud.pop(), T_PRENDS, 0.5); P(aud.ding(), K("vieille"), 0.3)
    P(aud.creak(0.6), T_SORS + 0.1, 0.3); P(aud.clunk(), T_FROTTES - 0.3, 0.4)
    for k in range(10): P(aud.tick(), T_FROTTES + 0.11 * k * 2.0, 0.3)
    P(aud.ding(), K("lisse"), 0.4)
    P(aud.pop(), T_CIRE, 0.5); P(aud.whoosh(0.6), K("glisse"), 0.4); P(aud.ding(), K("glisse") + 0.3, 0.3)
    P(aud.whoosh(0.5), T_FILE - 0.1, 0.5); P(aud.thud(0.3, 120), T_FILE + 0.3, 0.4); P(aud.ding(), T_FILE + 0.4, 0.5)
    P(aud.pop(), T_PAS, 0.5); P(aud.pop(), K("gonfler"), 0.4)
    P(aud.pop(), T_BON, 0.5); P(aud.pop(), T_OUI, 0.5); P(aud.pop(), VEND + 0.2, 0.6)


if __name__ == '__main__':
    main('ep_tiroir')
