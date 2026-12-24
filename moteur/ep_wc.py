"""Épisode court (30 s, 12 h) : « Tu frottes tes toilettes comme un fou ? Arrête ! » — le cercle marron au fond de la cuvette, c'est du
tartre, la brosse n'y peut rien ; le soir, un litre de vinaigre blanc chauffé (pas bouilli) versé sur le cercle, on ne tire pas la chasse
de la nuit ; le matin un coup de brosse, le cercle part, on tire la chasse : c'est blanc.
Sources : Espace Aubade (« comment détartrer les WC », vinaigre une nuit), HG (« détartrer des WC »), Darty (« WC entartrés » :
vinaigre chauffé versé dans la cuvette, laisser agir la nuit, brosser, tirer la chasse)."""
from epcore import *
from set_wc import wc_room, abattant, tank_water, bowl_water, lid, flotteur, clapet, valve, ENV_WC, BOWL, TX, TY0, TH, TZ
from set_bed import bottle
from w_wc import WORDS, VEND, M
from kit import make_K, make_talk, face, card

OFF, TAIL = 0.3, 1.2
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("oui", "ou", "non", "!"), "OUI OU NON !"), (("vinaigre", "blanc."), "VINAIGRE BLANC."), (("un", "litre"), "UN LITRE")]
HL = {"FROTTES", "TOILETTES", "FOU ?", "ARRÊTE !", "CERCLE", "TARTRE.", "BROSSE,", "RIEN.", "SOIR,", "VINAIGRE BLANC.", "CHAUFFES,",
      "BOUILLIR.", "UN LITRE", "CERCLE.", "SURTOUT,", "PAS", "CHASSE", "NUIT.", "RONGE", "DORS.", "MATIN,", "REGARDE !", "SEUL.",
      "BLANC.", "OUI OU NON !"}
SUBS = build_subs(WORDS, MERGE)

T_ARR = K("Arrête"); T_CE = K("Ce"); T_ET = K("Et"); T_SOIR = K("Le"); T_CHAUF = K("chauffes"); T_VERS = K("Tu", 3)
T_SURT = K("Et", 2); T_RONGE = K("Le", 2); T_MAT = K("Le", 3); T_REG = K("regarde"); T_FLUSH = K("Tu", 4); T_Q = K("Tu", 5)
T_ECR = K("Écris")
HOOK = ("TU FROTTES", "COMME UN FOU ?", T_ARR)
CTA = ("TU LE SAVAIS,", "ÇA ?", T_Q)

BLUE = (40, 120, 230); HOT = (232, 64, 52); GRN = (40, 160, 80); DARK = (30, 30, 40)
ROG = (0.62, 0, -0.15); CAMP = (0.3, 1.5, 3.0)
CAM_ROG = (((0.35, 1.5, 3.4), (0.5, 1.22, -0.3), 52), ((0.4, 1.48, 3.1), (0.52, 1.24, -0.3), 50))
BZ = BOWL[2]
CAM_B = ((0.0, 1.2, 0.2), (0.0, 0.4, BZ - 0.05), 44)
CAM_B2 = ((0.0, 1.0, 0.05), (0.0, 0.4, BZ - 0.03), 40)
_C = {}

def sub_y(tv):
    return 1080 if (T_ARR <= tv < T_CE) or tv >= T_Q else 1300

def env(night=0.0):
    e = dict(ENV_WC); k = 1 - 0.6 * night
    e['sun_col'] = tuple(np.array(ENV_WC['sun_col']) * k); e['sky_amb'] = tuple(np.array(ENV_WC['sky_amb']) * (1 - 0.5 * night))
    e['points'] = [((0.0, 2.3, 0.8), (1.0, 0.9 - 0.2 * night, 0.78 - 0.3 * night), 1.0 - 0.45 * night, 2.4)]
    return e

def ring(dirt):
    """Cercle de tartre sur la paroi de la cuvette, juste au-dessus de l'eau ; dirt 1 marron .. 0 disparu."""
    if dirt < 0.04: return []
    k = round(dirt, 1)
    if ('r', k) not in _C:
        col = lerp(hexc('F6F4EE'), hexc('8A5A2C'), k)
        n = 30; r = 0.127; parts = []
        for i in range(n):
            a = 2 * PI * i / n; wd = 0.016 + 0.01 * math.sin(i * 2.3) ** 2
            parts.append(box(2 * PI * r / n * 1.2, 0.002, wd, col * (0.88 + 0.12 * math.sin(i * 1.7)), cast=False, emit=0.15)
                         .xf(ch(T(r * math.cos(a), 0, r * math.sin(a)), Ry(-a - PI / 2))))
        m = merge(parts); m.bias = 20.0; m.cull = False
        _C[('r', k)] = m
    return [(_C[('r', k)], ch(T(0, 0.4195, BZ + 0.01), S(1, 1, 1.22)))]

def brush(M):
    if 'br' not in _C:
        _C['br'] = merge([cylinder(0.012, 0.42, 8, hexc('3F8FE0')).xf(T(0, 0.04, 0)),
                          jitter(sphere(0.045, 8, 6, hexc('F2F2F2')), 0.08, 2).xf(S(1, 1.3, 1)),
                          cylinder(0.02, 0.02, 8, hexc('2E6FD8')).xf(T(0, 0.04, 0))])
    return [(_C['br'], M)]

def brush_scrub(tv, amp=1.0, speed=14):
    a = tv * speed
    p = (0.07 * math.cos(a) * amp, 0.43 + 0.01 * math.sin(a * 2), BZ + 0.09 * math.sin(a) * amp)
    return brush(ch(T(*p), Rz(0.35 * math.cos(a) * amp), Rx(-0.35)))

def bottle_at(tilt=0.0, x=0.3, y=0.62):
    a = 2.0 * ease(tilt)
    return [(bottle(), ch(T(x, y, BZ), Rz(a)))], np.array((x - 0.31 * math.sin(a), y + 0.31 * math.cos(a), BZ))

def base(dirt=1.0, ab=True, extra=()):
    it = list(wc_room()) + tank_water(0.9) + bowl_water() + lid(0) + flotteur(0.9) + clapet(0) + valve(0) + ring(dirt)
    if ab: it += abattant()
    return it + list(extra)

def rpose(tv, **kw):
    d = dict(pos=ROG, yaw=face(ROG, CAMP, -0.25), armL=(0.2, 0.1), armR=(0.2, 0.1), brow=0.2, mouth=talk(tv), t=tv); d.update(kw); return d

SDR = sphere(0.009, 6, 4, hexc('8FC4EE'), emit=0.35, cast=False)
SPK = sphere(0.02, 6, 4, hexc('FFFFFF'), emit=1.0, cast=False)
VD = sphere(0.012, 6, 4, hexc('F3EFD8'), emit=0.4, cast=False)

# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : la brosse frotte comme une folle, le cercle marron reste."""
    items = base(1.0, ab=True, extra=brush_scrub(tv, 1.0, 16))
    cam = cam_lerp(((0.25, 1.35, 0.55), (0.0, 0.42, BZ - 0.05), 48), CAM_B, ease(at(tv, 0, T_ARR)))
    def post(img, cam):
        if tv > 0.7:
            x, y = proj(cam, (0, 0.42, BZ)); ov.ring(img, x, y, 250, 170, at(tv, 0.7, 1.2), HOT)
    return items, cam, env(), post

def S2(tv):
    """Roger : « Arrête ! »"""
    items = base(1.0) + rog(**rpose(tv, armR=(1.4, 1.2), elbowR=0.3, armL=(0.3, 0.2), brow=0.7))[0]
    cam = cam_lerp(*CAM_ROG, at(tv, T_ARR, T_CE + 0.3))
    def post(img, cam):
        ov.paste(img, ov.pill("RANGE LA BROSSE", 60, HOT), W / 2, 1480, scale=ov.pop(tv - T_ARR - 0.1))
    return items, cam, env(), post

def S3(tv):
    """Gros plan sur le cercle : c'est du tartre, la brosse glisse dessus."""
    br = brush_scrub(tv, 0.6, 12) if tv >= T_ET else []
    items = base(1.0, ab=True, extra=br)
    cam = cam_lerp(CAM_B, CAM_B2, at(tv, T_CE, T_SOIR))
    def post(img, cam):
        x, y = proj(cam, (0, 0.42, BZ))
        ov.ring(img, x, y, 260, 180, at(tv, T_CE, T_CE + 0.5), ov.YEL)
        if tv >= K("tartre") - 0.2: ov.paste(img, ov.pill("DU TARTRE", 66, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - K("tartre") + 0.2))
        if tv >= T_ET:
            ov.paste(img, ov.pill("LA BROSSE N'Y PEUT RIEN", 52, HOT), W / 2, 1480, scale=ov.pop(tv - T_ET))
    return items, cam, env(), post

def S4(tv):
    """Le soir : la bouteille de vinaigre blanc, chauffée (vapeur), pas bouillante."""
    u = ease(at(tv, T_SOIR, T_SOIR + 0.6))
    bt, mouth = bottle_at(0.0, 0.3, 0.62 + 0.25 * (1 - u))
    steam = smoke(tv, T_CHAUF - 0.2, T_VERS, mouth + np.array((0, 0.02, 0)), 8, 1.2, (0, 0.18, 0), 0.02, 0.015, 0.05,
                  (0.95, 0.95, 0.95), (0.85, 0.88, 0.9), 7) if tv >= T_CHAUF - 0.2 else []
    items = base(1.0, extra=bt + steam)
    cam = cam_lerp(((0.2, 1.3, 0.75), (0.12, 0.62, BZ), 46), ((0.2, 1.22, 0.6), (0.14, 0.64, BZ), 44), at(tv, T_SOIR, T_VERS))
    def post(img, cam):
        ov.paste(img, ov.pill("LE SOIR", 60, DARK), W / 2, 300, scale=ov.pop(tv - T_SOIR))
        if tv >= K("vinaigre") - 0.2: ov.paste(img, ov.pill("VINAIGRE BLANC", 62, BLUE), W / 2, 420, scale=ov.pop(tv - K("vinaigre") + 0.2))
        if tv >= T_CHAUF - 0.1: ov.paste(img, ov.pill("CHAUD, PAS BOUILLANT", 54, ov.ORANGE), W / 2, 1480, scale=ov.pop(tv - T_CHAUF + 0.1))
    return items, cam, env(0.3), post

def S5(tv):
    """On verse un litre, bien sur le cercle."""
    tl = at(tv, T_VERS, T_VERS + 0.6)
    bt, mouth = bottle_at(tl, 0.3, 0.62)
    st = drops(tv, T_VERS + 0.5, T_SURT, [mouth], 0.03, 3, g=4.0, floor=0.42, mesh=SDR) if tl > 0.8 else []
    items = base(1.0, extra=bt + st)
    cam = cam_lerp(((0.2, 1.05, 0.3), (0.05, 0.5, BZ), 42), CAM_B, at(tv, T_VERS, T_SURT))
    def post(img, cam):
        ov.paste(img, ov.pill("1 LITRE", 66, BLUE), W / 2, 300, scale=ov.pop(tv - K("litre") + 0.2) if tv >= K("litre") - 0.2 else 0)
        if tv >= K("cercle", 2) - 0.2:
            ov.paste(img, ov.pill("BIEN SUR LE CERCLE", 56, ov.ORANGE), W / 2, 1480, scale=ov.pop(tv - K("cercle", 2) + 0.2))
            x, y = proj(cam, (0, 0.42, BZ)); ov.ring(img, x, y, 250, 170, at(tv, K("cercle", 2) - 0.2, K("cercle", 2) + 0.3), ov.YEL)
    return items, cam, env(0.3), post

def S6(tv):
    """La nuit : on ne tire pas la chasse ; le vinaigre ronge le tartre pendant que tu dors (le cercle pâlit)."""
    dirt = 1.0 - 0.45 * at(tv, T_RONGE, T_MAT)
    bub = smoke(tv, T_RONGE, T_MAT, (0, 0.42, BZ), 10, 0.8, (0, 0.04, 0), 0.1, 0.006, 0.012, (0.96, 0.96, 0.9), (0.9, 0.9, 0.86), 11, emit=0.6) if tv >= T_RONGE else []
    items = base(dirt, ab=False, extra=bub)
    cam = cam_lerp(((0.45, 1.3, 0.6), (0.0, 0.55, BZ - 0.2), 48), ((0.3, 1.2, 0.35), (0.0, 0.45, BZ - 0.1), 44), at(tv, T_SURT, T_MAT))
    def post(img, cam):
        ov.tint(img, (20, 30, 70), 0.35)
        ov.paste(img, ov.cross_icon(70), 760, 560, scale=ov.pop(tv - K("chasse") + 0.2) if tv >= K("chasse") - 0.2 else 0)
        ov.paste(img, ov.pill("PAS DE CHASSE", 60, HOT), W / 2, 300, scale=ov.pop(tv - K("pas") + 0.1) if tv >= K("pas") - 0.1 else 0)
        if tv >= K("nuit") - 0.2: ov.paste(img, ov.pill("TOUTE LA NUIT", 60, DARK), W / 2, 1480, scale=ov.pop(tv - K("nuit") + 0.2))
    return items, cam, env(1.0), post

def S7(tv):
    """Preuve : le matin, un coup de brosse et le cercle part tout seul."""
    dirt = 0.55 * (1 - ease(at(tv, T_REG - 0.2, T_REG + 1.0)))
    br = brush_scrub(tv, 0.7, 10) if tv < T_REG + 1.2 else []
    items = base(dirt, extra=br)
    cam = cam_lerp(CAM_B, CAM_B2, at(tv, T_MAT, T_FLUSH))
    def post(img, cam):
        ov.paste(img, ov.pill("LE MATIN", 60, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_MAT))
        if tv >= T_REG + 0.6:
            ov.paste(img, ov.pill("IL PART TOUT SEUL", 58, GRN), W / 2, 1480, scale=ov.pop(tv - T_REG - 0.6))
            x, y = proj(cam, (0, 0.42, BZ)); ov.paste(img, ov.check_icon(80), x + 260, y - 200, scale=ov.pop(tv - T_REG - 0.7))
    return items, cam, env(), post

def S8(tv):
    """On tire la chasse : tout blanc, ça brille."""
    sw = 1 - at(tv, T_FLUSH + 0.2, T_FLUSH + 1.4)
    items = base(0.0)
    if sw > 0:
        items += drops(tv, T_FLUSH, T_FLUSH + 1.0, [(0.13 * math.cos(a), 0.47, BZ + 0.16 * math.sin(a)) for a in np.linspace(0, 6, 10)],
                       0.02, 5, g=3.0, floor=0.418, mesh=SDR)
    for k in range(5):
        ph = (tv * 1.6 + k * 0.37) % 1.0
        if tv > T_FLUSH + 0.8:
            a = k * 1.3
            items.append((SPK, ch(T(0.17 * math.cos(a), 0.43, BZ + 0.2 * math.sin(a)), S(math.sin(PI * ph) + 0.01))))
    cam = cam_lerp(CAM_B2, ((0.1, 1.15, 0.3), (0.0, 0.4, BZ - 0.03), 44), at(tv, T_FLUSH, T_Q))
    def post(img, cam):
        if tv >= K("blanc", 2) - 0.2:
            ov.paste(img, ov.pill("TOUT BLANC", 66, GRN), W / 2, 1480, scale=ov.pop(tv - K("blanc", 2) + 0.2))
    return items, cam, env(), post

def S9(tv):
    """Question finale."""
    up = 0.3 + 1.9 * at(tv, T_ECR - 0.3, T_ECR + 0.1)
    items = base(0.0) + rog(**rpose(tv, armR=(up, 0.1), armL=(0.3, 0.9), elbowL=1.5, brow=0.35,
                                    mouth=max(talk(tv), 0.25) if tv < VEND else 0.5, blush=1.0 if tv > VEND else 0.0))[0]
    cam = cam_lerp(*CAM_ROG, at(tv, T_Q, VEND + TAIL))
    def post(img, cam):
        if tv >= T_ECR - 0.2:
            card(img, [("OUI", "", GRN), ("NON", "", HOT)], at(tv, T_ECR - 0.2, T_ECR + 0.6), 540, 1620, 600, None, hl=None, fs=60)
    return items, cam, env(), post

SHOTS = [(T_ARR, S1), (T_CE, S2), (T_SOIR, S3), (T_VERS, S4), (T_SURT, S5), (T_MAT, S6), (T_FLUSH, S7), (T_Q, S8), (99, S9)]

def sfx(P):
    for k in range(5): P(aud.chop(0.25), 0.1 + 0.22 * k, 0.25)
    P(aud.pop(), T_ARR, 0.5); P(aud.ding(), K("tartre"), 0.4); P(aud.thud(), T_ET + 0.3, 0.3)
    P(aud.pop(), T_SOIR, 0.5); P(aud.hiss(1.2), T_CHAUF, 0.2); P(aud.pop(), T_VERS, 0.4)
    P(aud.rainnoise(1.5), T_VERS + 0.5, 0.25); P(aud.pop(), T_SURT, 0.5); P(aud.tick(), T_RONGE, 0.4)
    P(aud.pop(), T_MAT, 0.5); P(aud.ding(), T_REG + 0.6, 0.5)
    P(aud.rainnoise(1.4), T_FLUSH + 0.1, 0.4); P(aud.ding(), K("blanc", 2), 0.5)
    P(aud.pop(), T_Q, 0.5); P(aud.pop(), T_ECR, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_wc')
