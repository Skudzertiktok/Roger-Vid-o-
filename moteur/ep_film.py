"""Épisode court (≈ 28 s, 22 h, sujet de saison) : « Range ce scotch ! » — le film isolant de fenêtre (kit de survitrage) : adhésif double
face sur le pourtour du cadre propre et sec, film posé en partant du haut sans tirer fort, puis tendu au sèche-cheveux tenu à une dizaine
de centimètres (sans coller la buse) : les plis disparaissent ; le film crée une lame d'air devant la vitre ; surtout utile sur du simple
vitrage (déconseillé par les fabricants sur le double vitrage).
Sources : Gamma (« appliquer un film isolant sur les fenêtres »), ohm-energie (« poser un film de survitrage »), JeChange (« film de
survitrage et sèche-cheveux »), fiche tesa Thermo Cover, Castorama (film de survitrage 3M)."""
from epcore import *
from set_bed import *
from set_cire import dryer
from w_film import WORDS, VEND, M
from kit import make_K, make_talk, face, card
from PIL import ImageDraw

OFF, TAIL = 0.3, 1.2
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("dix", "centimètres,"), "10 CM,"), (("double", "face,"), "DOUBLE FACE,"), (("simple", "vitrage"), "SIMPLE VITRAGE"),
         (("simple", "vitrage."), "SIMPLE VITRAGE."), (("Oui", "ou", "non", "?"), "OUI OU NON ?"), (("oui", "ou", "non", "?"), "OUI OU NON ?")]
HL = {"RANGE", "SCOTCH !", "PLIS", "FILM", "ISOLANT", "SÈCHE-CHEVEUX.", "DOUBLE FACE,", "CADRE,", "HAUT,", "FORT.", "10 CM,", "TEND",
      "PLI,", "VITRE.", "LAME", "D'AIR", "MOINS.", "SIMPLE VITRAGE.", "SIMPLE VITRAGE", "OUI OU NON ?"}
SUBS = build_subs(WORDS, MERGE)

T_TON = K("Ton"); T_PRENDS = K("Prends"); T_LE = K("Le"); T_TU = K("Tu"); T_ET = K("Et"); T_PLUS = K("Plus"); T_YA = K("Y'a")
T_CEST = K("C'est"); T_CHEZ = K("Chez"); T_PLIS = K("plis"); T_SECHE = K("sèche-cheveux.") if False else K("sèche-cheveux")
T_DIX = K("dix"); T_TEND = K("tend"); T_VITRE = K("vitre"); T_LAME = K("lame"); T_MOINS = K("moins"); T_OUI = K("Oui")
HOOK = ("RANGE CE", "SCOTCH !", T_TON)
CTA = ("CHEZ TOI, C'EST", "SIMPLE VITRAGE ?", T_CHEZ)

BLUE = (40, 120, 230); HOT = (232, 64, 52); DARK = (30, 30, 40); GRN = (40, 160, 80)
XL, XR = WX - WW / 2 + 0.08, WX + WW / 2 - 0.08
ZF = ZS + 0.04                                   # plan du film (devant le dormant)
ROG = (1.35, 0, -1.4); CAMP = (0.6, 1.5, 1.2)
CAM_WIN = ((WX + 0.1, 1.5, 0.3), (WX, 1.6, ZS), 50)
CAM_WIN2 = ((WX + 0.05, 1.5, 0.1), (WX, 1.6, ZS), 50)
CAM_ROG = ((0.55, 1.5, 1.4), (1.25, 1.38, -1.5), 46)
CAM_ROG2 = ((0.62, 1.48, 1.15), (1.25, 1.4, -1.5), 44)


def sub_y(tv):
    return 1080 if (T_PRENDS <= tv < T_LE or tv >= T_CHEZ) else 1380


def scene(tv, extra=()):
    return list(outside()) + list(bedroom()) + sashes(0.0) + list(extra), env_bed(0.0, 0.0)


def P(cam, x, y, z=ZF):
    return proj(cam, np.array((x, y, z)))


def film(img, cam, cover=1.0, wrinkle=1.0, smooth_x=None, sheen=0.0, alpha=70):
    """Film transparent dessiné en 2D sur la fenêtre : cover = part posée depuis le haut ; wrinkle = plis (0..1) ;
    smooth_x : les plis disparaissent à gauche de cette abscisse (passage du sèche-cheveux) ; sheen : reflet d'une vitre."""
    if cover <= 0: return
    y_bot = SY1 - (SY1 - SY0) * cover
    poly = [P(cam, XL, SY1), P(cam, XR, SY1), P(cam, XR, y_bot), P(cam, XL, y_bot)]
    lay = Image.new('RGBA', img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    d.polygon(poly, fill=(225, 238, 255, alpha))
    if wrinkle > 0.02:
        rng = np.random.default_rng(12)
        for k in range(26):
            x0 = rng.uniform(XL + 0.05, XR - 0.05); y0 = rng.uniform(SY0 + 0.05, SY1 - 0.05)
            if y0 < y_bot: continue
            w_ = wrinkle
            if smooth_x is not None and x0 < smooth_x: w_ *= 0.0
            elif smooth_x is not None and x0 < smooth_x + 0.12: w_ *= (x0 - smooth_x) / 0.12
            if w_ <= 0.02: continue
            dx, dy = (0.035, 0.025) if k % 2 else (0.03, -0.03)
            pts = [P(cam, x0 + dx * j + 0.012 * (j % 2), y0 + dy * j, ZF + 0.01) for j in range(-2, 3)]
            d.line(pts, fill=(255, 255, 255, int(235 * w_)), width=9, joint='curve')
            d.line([(x + 6, y + 5) for x, y in pts], fill=(120, 140, 170, int(150 * w_)), width=5, joint='curve')
    if sheen > 0:
        a = P(cam, XL + 0.15, SY1 - 0.05); b = P(cam, XL + 0.5, SY1 - 0.05); c = P(cam, XL + 0.05, SY0 + 0.4); e = P(cam, XL - 0.1 + 0.05, SY0 + 0.4)
        d.polygon([a, b, c, e], fill=(255, 255, 255, int(90 * sheen)))
    img.alpha_composite(lay)


def tape_line(img, cam, u, col=(230, 70, 60), width=14):
    pts = [P(cam, XL, SY1), P(cam, XR, SY1), P(cam, XR, SY0), P(cam, XL, SY0), P(cam, XL, SY1)]
    ov.arrow(img, pts, u, col, width, 255) if u < 1 else ImageDraw.Draw(img).line(pts, fill=col + (255,), width=width, joint='curve')


_C3 = {}
def roll():
    if 'roll' not in _C3:
        _C3['roll'] = merge([cylinder(0.09, 0.05, 14, hexc("E8D9A8")).xf(Rx(PI / 2)), cylinder(0.055, 0.052, 12, hexc('B9A06A')).xf(Rx(PI / 2))])
    return _C3['roll']


def kit_box():
    if 'kit' not in _C3:
        _C3['kit'] = merge([box(0.3, 0.2, 0.05, hexc('2F7FD8')), box(0.22, 0.05, 0.052, hexc('FFFFFF'), emit=0.3).xf(T(0, 0.12, 0))])
    return _C3['kit']


# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : le rouleau de scotch court sur le cadre, le plastique fait des plis."""
    u = ease(at(tv, -0.3, T_TON))
    items, env = scene(tv, [(roll(), ch(T(lerp(XL + 0.1, XR - 0.2, u), SY1 + 0.02, ZF + 0.03), Rz(-tv * 6)))])
    cam = cam_lerp(((WX + 0.25, 1.75, -0.15), (WX, 1.6, ZS), 50), ((WX + 0.18, 1.72, -0.05), (WX, 1.6, ZS), 50), u)
    def post(img, cam):
        film(img, cam, 1.0, 1.0)
        ImageDraw.Draw(img).line([P(cam, XL, SY1 + 0.01), P(cam, lerp(XL + 0.1, XR - 0.2, u), SY1 + 0.01)], fill=(232, 214, 160, 255), width=22)
    return items, cam, env, post


def S2(tv):
    """« Ton plastique, il fait des plis partout. »"""
    items, env = scene(tv)
    cam = cam_lerp(CAM_WIN2, CAM_WIN, at(tv, T_TON, T_PRENDS))
    def post(img, cam):
        film(img, cam, 1.0, 1.0)
        ImageDraw.Draw(img).line([P(cam, XL, SY1 + 0.01), P(cam, XR, SY1 + 0.01)], fill=(232, 214, 160, 255), width=22)
        if tv >= T_PLIS - 0.2:
            for k, (x, y) in enumerate(((XL + 0.25, 1.75), (XR - 0.3, 1.35), (XL + 0.45, 1.15))):
                cx, cy = P(cam, x, y); ov.ring(img, cx, cy, 120, 95, at(tv, T_PLIS - 0.2 + 0.15 * k, T_PLIS + 0.2 + 0.15 * k), HOT)
            ov.paste(img, ov.pill("DES PLIS PARTOUT", 60, HOT), W / 2, 1600, scale=ov.pop(tv - T_PLIS + 0.2))
    return items, cam, env, post


def S3(tv):
    """Roger montre le kit de film isolant et le sèche-cheveux."""
    items, env = scene(tv)
    r, anc = rog(pos=ROG, yaw=face(ROG, CAMP, 0.0), armR=(0.3, 1.2), elbowR=1.0, armL=(0.3, 1.2), elbowL=1.0, brow=0.5, mouth=talk(tv), t=tv)
    items += r
    items.append((kit_box(), ch(anc['handL'], T(0, 0.02, 0.06))))
    if tv >= T_SECHE - 0.3: items += dryer(ch(anc['handR'], T(0, 0.12, 0.05), Ry(0.6)), True, tv)
    cam = cam_lerp(CAM_ROG, CAM_ROG2, at(tv, T_PRENDS, T_LE))
    def post(img, cam):
        ov.paste(img, ov.pill("KIT DE FILM ISOLANT", 58, BLUE), W / 2, 300, scale=ov.pop(tv - T_PRENDS - 0.2))
        if tv >= T_SECHE - 0.2: ov.paste(img, ov.pill("+ TON SÈCHE-CHEVEUX", 58, ov.ORANGE), W / 2, 1600, scale=ov.pop(tv - T_SECHE + 0.2))
    return items, cam, env, post


def S4(tv):
    """Le double face tout autour du cadre propre."""
    items, env = scene(tv)
    cam = cam_lerp(CAM_WIN2, ((WX - 0.05, 1.45, 0.2), (WX, 1.6, ZS), 50), at(tv, T_LE, T_TU))
    def post(img, cam):
        tape_line(img, cam, at(tv, T_LE + 0.2, T_TU - 0.3))
        ov.paste(img, ov.pill("DOUBLE FACE TOUT AUTOUR", 56, BLUE), W / 2, 300, scale=ov.pop(tv - T_LE))
        tp = K("propre")
        if tv >= tp - 0.2: ov.paste(img, ov.pill("CADRE PROPRE ET SEC", 56, GRN), W / 2, 1600, scale=ov.pop(tv - tp + 0.2))
    return items, cam, env, post


def S5(tv):
    """Le film posé en partant du haut, sans tirer fort : il reste des plis."""
    items, env = scene(tv)
    cam = cam_lerp(((WX - 0.05, 1.45, 0.2), (WX, 1.6, ZS), 50), CAM_WIN2, at(tv, T_TU, T_ET))
    cov = ease(at(tv, T_TU + 0.3, T_ET - 0.2))
    def post(img, cam):
        tape_line(img, cam, 1.0)
        film(img, cam, cov, 0.8)
        y = SY1 - (SY1 - SY0) * cov; a, b = P(cam, XL, y), P(cam, XR, y)
        ImageDraw.Draw(img).line([a, b], fill=(255, 255, 255, 255), width=8)
        ov.paste(img, ov.pill("EN PARTANT DU HAUT", 58, BLUE), W / 2, 300, scale=ov.pop(tv - T_TU))
        tf = K("fort")
        if tv >= tf - 0.3: ov.paste(img, ov.pill("SANS TIRER FORT", 58, DARK), W / 2, 1600, scale=ov.pop(tv - tf + 0.3))
    return items, cam, env, post


def S6(tv):
    """« Et là, regarde » : le sèche-cheveux à 10 cm, le film se tend, les plis disparaissent."""
    sx = lerp(XL - 0.05, XR + 0.1, ease(at(tv, T_ET + 0.3, T_PLUS)))
    yy = 1.5 + 0.25 * math.sin(tv * 5)
    items, env = scene(tv, dryer(ch(T(sx, yy - 0.04, ZF + 0.12), Ry(PI)), True, tv))
    cam = cam_lerp(CAM_WIN2, ((WX + 0.2, 1.55, 0.05), (WX, 1.62, ZS), 50), at(tv, T_ET, T_PLUS))
    def post(img, cam):
        tape_line(img, cam, 1.0)
        film(img, cam, 1.0, 0.8, smooth_x=sx)
        if tv >= T_DIX - 0.2:
            ov.paste(img, ov.pill("À 10 CM, PAS COLLÉ", 58, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_DIX + 0.2))
        if tv >= T_TEND - 0.2:
            ov.paste(img, ov.pill("IL SE TEND TOUT SEUL", 58, GRN), W / 2, 1600, scale=ov.pop(tv - T_TEND + 0.2))
    return items, cam, env, post


def S7(tv):
    """Preuve : plus un pli, on dirait une vitre."""
    items, env = scene(tv)
    cam = cam_lerp(((WX + 0.2, 1.55, 0.05), (WX, 1.62, ZS), 50), ((WX + 0.12, 1.5, 0.2), (WX, 1.62, ZS), 50), at(tv, T_PLUS, T_YA))
    def post(img, cam):
        tape_line(img, cam, 1.0)
        film(img, cam, 1.0, 0.0, sheen=ease(at(tv, T_PLUS, T_PLUS + 0.6)), alpha=45)
        ov.paste(img, ov.pill("PLUS UN PLI", 64, GRN), W / 2, 300, scale=ov.pop(tv - T_PLUS))
        ov.paste(img, ov.check_icon(80), W / 2 + 330, 300, scale=ov.pop(tv - T_PLUS - 0.2, 0.2))
        if tv >= T_VITRE - 0.3: ov.paste(img, ov.pill("ON DIRAIT UNE VITRE", 58, BLUE), W / 2, 1600, scale=ov.pop(tv - T_VITRE + 0.3))
    return items, cam, env, post


def coupe(img, u, tv):
    """Vue en coupe : vitre | lame d'air | film ; le froid passe moins."""
    if u <= 0: return
    w, h = 820, 700
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, w - 1, h - 1], 40, fill=(255, 255, 255, 240), outline=(0, 0, 0, 255), width=6)
    d.rectangle([60, 120, 300, 600], fill=(170, 210, 255, 255))                  # dehors
    d.rectangle([300, 100, 340, 620], fill=(120, 170, 220, 255))                 # vitre
    d.rectangle([340, 100, 470, 620], fill=(235, 245, 255, 255))                 # lame d'air
    d.rectangle([470, 100, 482, 620], fill=(80, 120, 200, 255))                  # film
    d.rectangle([482, 120, 760, 600], fill=(255, 226, 190, 255))                 # pièce
    f = ov.font(34)
    for txt, x in (("VITRE", 250), ("AIR", 405), ("FILM", 560)):
        l, t_, r, b = d.textbbox((0, 0), txt, font=f); d.text((x - (r - l) / 2, 40), txt, font=f, fill=(30, 30, 40))
    d.text((90, 630), "DEHORS", font=ov.font(32), fill=(40, 90, 160)); d.text((560, 630), "CHEZ TOI", font=ov.font(32), fill=(170, 90, 30))
    for k in range(3):
        y = 220 + 140 * k; ph = ((tv * 0.8) + k / 3) % 1.0
        x1 = 80 + 400 * ph
        d.line([(80, y), (min(x1, 470), y)], fill=(40, 120, 230, 255), width=14)
        if x1 > 470:
            d.line([(482, y), (482 + 0.25 * (x1 - 470), y)], fill=(40, 120, 230, 120), width=8)
    ov.paste(img, im, W / 2, 960, scale=ov.pop(u, 0.2))


def S8(tv):
    """Pourquoi : une lame d'air devant la vitre, le froid passe moins."""
    items, env = scene(tv)
    cam = cam_lerp(((WX + 0.12, 1.5, 0.2), (WX, 1.62, ZS), 50), CAM_WIN2, at(tv, T_YA, T_CEST))
    def post(img, cam):
        film(img, cam, 1.0, 0.0, sheen=1.0, alpha=45)
        coupe(img, at(tv, T_YA, T_YA + 0.4), tv)
        if tv >= T_LAME - 0.2: ov.paste(img, ov.pill("UNE LAME D'AIR", 60, BLUE), W / 2, 300, scale=ov.pop(tv - T_LAME + 0.2))
        if tv >= T_MOINS - 0.2: ov.paste(img, ov.pill("LE FROID PASSE MOINS", 56, GRN), W / 2, 1600, scale=ov.pop(tv - T_MOINS + 0.2))
    return items, cam, env, post


def S9(tv):
    """Surtout pour le simple vitrage."""
    items, env = scene(tv)
    cam = cam_lerp(CAM_WIN2, ((WX + 0.3, 1.6, 0.5), (WX, 1.45, ZS), 50), at(tv, T_CEST, T_CHEZ))
    def post(img, cam):
        film(img, cam, 1.0, 0.0, sheen=1.0, alpha=45)
        ov.paste(img, ov.pill("SURTOUT : SIMPLE VITRAGE", 58, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_CEST))
        ov.paste(img, ov.pill("DOUBLE VITRAGE : PAS CONSEILLÉ", 46, DARK), W / 2, 1600, scale=ov.pop(tv - T_CEST - 0.4))
    return items, cam, env, post


def S10(tv):
    """Question finale."""
    items, env = scene(tv)
    up = 0.3 + 1.9 * at(tv, T_OUI - 0.3, T_OUI + 0.1)
    items += rog(pos=ROG, yaw=face(ROG, CAMP, 0.0), armR=(up, 0.1), armL=(0.3, 0.9), elbowL=1.5, brow=0.35,
                 mouth=max(talk(tv), 0.25) if tv < VEND else 0.5, blush=1.0 if tv > VEND else 0.0, t=tv)[0]
    cam = cam_lerp(CAM_ROG, CAM_ROG2, at(tv, T_CHEZ, VEND + TAIL))
    def post(img, cam):
        if tv >= T_OUI - 0.2:
            card(img, [("OUI", "", GRN), ("NON", "", HOT)], at(tv, T_OUI - 0.2, T_OUI + 0.6), 540, 1620, 600, None, hl=None, fs=60)
    return items, cam, env, post


SHOTS = [(T_TON, S1), (T_PRENDS, S2), (T_LE, S3), (T_TU, S4), (T_ET, S5), (T_PLUS, S6), (T_YA, S7), (T_CEST, S8), (T_CHEZ, S9), (99, S10)]


def sfx(P_):
    P_(aud.whoosh(0.4), -0.2, 0.4); P_(aud.beep(0.1, 600), 0.1, 0.35)
    P_(aud.pop(), T_PLIS, 0.5); P_(aud.pop(), T_PLIS + 0.15, 0.4); P_(aud.pop(), T_PLIS + 0.3, 0.4)
    P_(aud.pop(), T_PRENDS + 0.2, 0.5); P_(aud.pop(), T_SECHE, 0.5)
    P_(aud.pop(), T_LE, 0.5); P_(aud.pop(), K("propre"), 0.4)
    P_(aud.pop(), T_TU, 0.5); P_(aud.pop(), K("fort"), 0.4)
    P_(aud.hiss(2.2), T_ET + 0.3, 0.3); P_(aud.pop(), T_DIX, 0.4); P_(aud.ding(), T_TEND, 0.5)
    P_(aud.ding(), T_PLUS, 0.6); P_(aud.pop(), T_VITRE, 0.4)
    P_(aud.pop(), T_YA, 0.5); P_(aud.pop(), T_LAME, 0.4); P_(aud.ding(), T_MOINS, 0.5)
    P_(aud.pop(), T_CEST, 0.5); P_(aud.pop(), T_CHEZ, 0.5); P_(aud.pop(), T_OUI, 0.5); P_(aud.pop(), VEND + 0.2, 0.6)


if __name__ == '__main__':
    main('ep_film')
