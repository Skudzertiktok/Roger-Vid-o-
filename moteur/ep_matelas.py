"""Épisode court (≈ 28 s, 12 h) : « Arrête de juste changer les draps ! » — rafraîchir le matelas au bicarbonate de soude :
une fine couche saupoudrée sur tout le matelas, on laisse agir (une bonne heure, plus si on peut), le bicarbonate absorbe
l'humidité et les odeurs, puis on aspire partout avec l'embout brosse (aspirateur à faible puissance).
Sources : Test-Achats (« entretien du matelas » : bicarbonate, au moins 30 min, idéalement plusieurs heures, puis aspirateur),
Vorwerk (« nettoyer en profondeur son matelas »), Mes Dépanneurs (« comment nettoyer un matelas »)."""
from epcore import *
from set_bed import bedroom, outside, sashes, env_bed
from w_matelas import WORDS, VEND, M
from kit import make_K, make_talk, face, card
from PIL import ImageDraw

OFF, TAIL = 0.3, 1.2
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("oui", "ou", "non", "?"), "OUI OU NON ?"), (("Oui", "ou", "non", "?"), "OUI OU NON ?"), (("bicarbonate", "de", "soude."), "BICARBONATE DE SOUDE"),
         (("une", "bonne", "heure."), "UNE BONNE HEURE."), (("trois", "fois", "rien."), "TROIS FOIS RIEN.")]
HL = {"ARRÊTE", "DRAPS !", "MATELAS,", "FRAIS.", "BICARBONATE DE SOUDE", "SAUPOUDRES", "FINE", "COUCHE,", "TRANQUILLE,", "UNE BONNE HEURE.",
      "ABSORBE", "L'HUMIDITÉ", "ODEURS.", "ASPIRATEUR,", "PARTOUT,", "BROSSE.", "PROPRE,", "FRAIS.", "TROIS FOIS RIEN.", "MATELAS ?", "OUI OU NON ?"}
HL |= {h.strip(",.…:;") for h in HL}
SUBS = build_subs(WORDS, MERGE)

T_TON = K("Ton"); T_PR = K("Prends"); T_TU = K("Tu"); T_ET = K("Et"); T_LE = K("Le")
T_AP = K("Après"); T_ET2 = K("Et", 2); T_FR = K("Franchement"); T_BON = K("Bon"); T_OUI = K("Oui")
HOOK = ("ARRÊTE DE JUSTE", "CHANGER LES DRAPS !", T_TON)
CTA = ("TU LE FAIS, TON MATELAS ?", "OUI OU NON ?", T_BON)

BLUE = (40, 120, 230); HOT = (232, 64, 52); GRN = (40, 160, 80); DARK = (30, 30, 40)
MY = 0.512                                  # dessus de la housse du matelas
MX0, MX1 = -3.05, -1.15                     # matelas en x (tête -> pied)
MZ = -1.5                                   # centre en z
ROG = (-0.35, 0, -0.75); CAMP = (0.1, 1.5, 1.6)
CAM_ROG = (((0.0, 1.5, 2.3), (-0.35, 1.12, -0.75), 48), ((0.05, 1.5, 2.05), (-0.35, 1.15, -0.75), 46))
CAM_TOP = ((-1.2, 2.9, 0.2), (-2.1, MY, MZ), 50)
_C = {}


def _m(k, f):
    if k not in _C: _C[k] = f()
    return _C[k]


def room():
    """Chambre sans la couette ni l'oreiller : le matelas est nu."""
    st = list(bedroom())
    st = [it for k, it in enumerate(st) if k != 10]
    def f():
        parts = [box(2.0, 0.012, 1.42, hexc('BFD3E6')).xf(T(-2.1, 0.5, -1.5))]
        parts += [box(0.012, 0.004, 1.38, hexc('9FB6CC')).xf(T(-3.0 + 0.25 * k, 0.511, -1.5)) for k in range(8)]
        parts += [box(1.96, 0.004, 0.012, hexc('9FB6CC')).xf(T(-2.1, 0.511, -1.5 + 0.35 * k)) for k in (-1, 0, 1)]
        m = merge(parts); m.bias = 0.5; return m
    return st + [(_m('housse', f), np.eye(4))]


def scene(extra=()):
    return room() + list(outside()) + sashes(0.0) + list(extra)


def hand(M_):
    def f():
        m = merge([sphere(0.05, 10, 7, SKIN).xf(S(1.0, 0.85, 1.0)), cylinder(0.055, 0.24, 10, SWEAT).xf(ch(T(0.0, 0.02, 0.0), Rz(-2.2)))]); m.bias = 6.0; return m
    m = _m('hand', f)
    return [(m, M_)]


def sheet(M_, col=hexc('5C8FD6')):
    def f():
        m = merge([box(2.06, 0.01, 1.5, col)]); m.bias = 3.0; return m
    m = _m('sheet%s' % str(col), f)
    return [(m, M_)]


def stains():
    def f():
        p = []
        for k, (x, z, r) in enumerate(((-2.6, -1.75, 0.16), (-1.85, -1.2, 0.12), (-2.25, -1.35, 0.09), (-1.5, -1.8, 0.1))):
            p.append(sphere(1, 10, 6, lerp(hexc('E9DDAE'), hexc('D9C68A'), 0.4 * (k % 2))).xf(ch(T(x, MY + 0.001, z), S(r, 0.002, r * 0.8))))
        m = merge(p); m.bias = 0.8; return m
    return [(_m('stains', f), np.eye(4))]


def powder(x0, x1):
    """Couche de bicarbonate entre x0 et x1 (sur toute la largeur du matelas)."""
    if x1 - x0 < 0.01: return []
    def f():
        m = quad_grid(0.0, 1.0, -0.67, 0.67, 10, 6, hexc('FBFBF8'), y=0.0, cast=False, amt=0.02, seed=5); m.bias = 1.2; return m
    return [(_m('powder', f), ch(T(x0, MY + 0.004, MZ), S(x1 - x0, 1, 1)))]


def bicarb_box():
    def f():
        m = merge([box(0.1, 0.16, 0.06, hexc('F7F7F2')), box(0.102, 0.05, 0.062, hexc('2E6FD8')).xf(T(0, 0.06, 0)), box(0.03, 0.01, 0.02, hexc('D9D9D4')).xf(T(0.02, 0.16, 0))]); m.bias = 6.0; return m
    return _m('bbox', f)


def grains(tv, t0, t1, src, n=26, seed=3):
    """Grains qui tombent de la boîte vers le matelas."""
    if not (t0 <= tv < t1 + 0.4): return []
    def fg():
        m = merge([sphere(0.008, 5, 3, hexc('FFFFFF'))]); m.bias = 6.0; return m
    g = _m('grain', fg)
    rng = np.random.default_rng(seed); out = []
    for k in range(n):
        ph = ((tv - t0) * 2.5 + k / n) % 1.0
        if tv - t0 < ph * 0.4 or tv > t1 and ph > (tv - t1) * 2.5: continue
        dx, dz = rng.uniform(-0.06, 0.06), rng.uniform(-0.05, 0.05)
        out.append((g, T(src[0] + dx, src[1] - (src[1] - MY) * ph * ph, src[2] + dz)))
    return out


def vac(x):
    """Embout brosse de l'aspirateur posé sur le matelas en x, avec le tube qui part vers le pied du lit."""
    def f():
        m = merge([box(0.32, 0.05, 0.1, hexc('3A3C40')).xf(Ry(PI / 2)), box(0.31, 0.012, 0.09, hexc('5A5D62')).xf(ch(Ry(PI / 2), T(0, 0.05, 0))),
                   box(0.33, 0.01, 0.012, hexc('D9C27A')).xf(ch(Ry(PI / 2), T(0, -0.002, 0.045))),
                   cylinder(0.025, 0.9, 10, hexc('B7BCC2')).xf(ch(T(0.02, 0.04, 0), Rz(-1.05)))])
        m.bias = 6.0; return m
    return [(_m('vac', f), T(x, MY + 0.002, MZ))] + hand(T(x + 0.62, MY + 0.44, MZ + 0.08))


def rpose(tv, **kw):
    d = dict(pos=ROG, yaw=face(ROG, CAMP, 0.15), armL=(0.2, 0.1), armR=(0.2, 0.1), brow=0.2, mouth=talk(tv), t=tv); d.update(kw); return d


def P(cam, x, y, z): return proj(cam, (x, y, z))


def stink(img, cam, u, tv, pts=((-2.6, -1.75), (-1.85, -1.2), (-1.5, -1.8)), col=(120, 170, 60), down=0.0):
    """Lignes d'odeur ondulées qui montent du matelas (down > 0 : elles redescendent, aspirées par la poudre)."""
    if u <= 0: return
    lay = Image.new('RGBA', img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    for k, (x, z) in enumerate(pts):
        for j in (-1, 1):
            q = []
            for s in range(12):
                hy = 0.03 + 0.035 * s
                if down > 0: hy *= (1 - down)
                xx = x + 0.04 * j + 0.025 * math.sin(s * 0.9 + tv * 6 + k)
                q.append(P(cam, xx, MY + hy, z))
            d.line(q, fill=(*col, int(210 * u)), width=9, joint='curve')
    img.alpha_composite(lay)


def drops_in(img, cam, u, tv):
    """Petites gouttes bleues qui descendent dans la poudre (l'humidité absorbée)."""
    if u <= 0: return
    lay = Image.new('RGBA', img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    for k in range(9):
        x = -2.9 + 0.2 * k; z = MZ - 0.4 + 0.1 * (k % 4)
        ph = (tv * 1.2 + k * 0.37) % 1.0
        cx, cy = P(cam, x, MY + 0.25 * (1 - ph), z)
        r = 16
        d.ellipse([cx - r, cy - r * 1.3, cx + r, cy + r], fill=(80, 160, 240, int(230 * u * (1 - ph * 0.6))), outline=(255, 255, 255, int(200 * u)), width=3)
    img.alpha_composite(lay)


def sparkle(img, x, y, r, a):
    if a <= 0: return
    lay = Image.new("RGBA", img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    pts = [(x, y - r), (x + r * 0.22, y - r * 0.22), (x + r, y), (x + r * 0.22, y + r * 0.22), (x, y + r), (x - r * 0.22, y + r * 0.22), (x - r, y), (x - r * 0.22, y - r * 0.22)]
    d.polygon(pts, fill=(255, 255, 255, int(255 * a))); img.alpha_composite(lay)


def clock(img, u, frac, cx=540, cy=1560, txt="1 H"):
    if u <= 0: return
    w = 340
    im = Image.new("RGBA", (w, w), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.ellipse([10, 10, w - 10, w - 10], fill=(255, 255, 255, 245), outline=(0, 0, 0, 255), width=8)
    d.pieslice([40, 40, w - 40, w - 40], -90, -90 + 360 * frac, fill=(255, 210, 31, 255))
    f = ov.font(96); l, t, r, b = d.textbbox((0, 0), txt, font=f)
    d.text((w / 2 - (r - l) / 2 - l, w / 2 - (b - t) / 2 - t), txt, font=f, fill=(30, 30, 30), stroke_width=6, stroke_fill=(255, 255, 255))
    ov.paste(img, im, cx, cy, scale=ov.pop(u, 0.18))


# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : on secoue un drap propre et on le rabat sur le matelas taché, vite fait (le geste « juste les draps »)."""
    u = (tv % 1.1) / 1.1
    lift = 0.35 * math.sin(PI * u) ** 2
    wob = 0.08 * math.sin(tv * 11)
    Ms = ch(T(-2.1 + 0.15 * math.sin(PI * u), MY + 0.01 + lift, MZ), Rz(wob * (lift > 0.02)), Rx(0.05 * math.sin(tv * 7)))
    items = scene(stains() + sheet(Ms) + hand(T(-1.0, MY + 0.1 + lift + 0.1, MZ - 0.55)) + hand(T(-1.0, MY + 0.1 + lift + 0.1, MZ + 0.55)))
    cam = cam_lerp(((-0.3, 1.9, 0.6), (-2.0, MY + 0.15, MZ), 50), ((-0.5, 1.8, 0.3), (-2.0, MY + 0.15, MZ), 48), ease(at(tv, 0, T_TON)))
    def post(img, cam):
        if tv > 0.4: ov.paste(img, ov.pill("DRAPS PROPRES… ET C'EST TOUT ?", 48, HOT), W / 2, 1560, scale=ov.pop(tv - 0.4))
    return items, cam, env_bed(), post


def S2(tv):
    """Le matelas nu, taché : ça sent le renfermé (lignes d'odeur) ; « il a besoin d'un coup de frais »."""
    items = scene(stains())
    cam = cam_lerp(((-0.6, 1.9, 0.2), (-2.1, MY, MZ), 50), ((-0.8, 1.75, -0.05), (-2.1, MY, MZ), 48), at(tv, T_TON, T_PR))
    def post(img, cam):
        stink(img, cam, at(tv, T_TON, T_TON + 0.4), tv)
        tf = K("frais") - 0.3
        if tv >= T_TON + 0.2: ov.paste(img, ov.pill("TON MATELAS", 60, DARK), W / 2, 1480, scale=ov.pop(tv - T_TON - 0.2))
        if tv >= tf: ov.paste(img, ov.pill("UN COUP DE FRAIS", 60, BLUE), W / 2, 1610, scale=ov.pop(tv - tf))
    return items, cam, env_bed(), post


def S3(tv):
    """Roger montre la boîte de bicarbonate de soude."""
    r, anc = rog(**rpose(tv, armR=(0.35, 1.25), elbowR=1.0, brow=0.5))
    items = scene(stains()) + r + [(bicarb_box(), ch(anc['handR'], T(0, 0.0, 0.08), S(1.8, 1.8, 1.8)))]
    cam = cam_lerp(((0.15, 1.5, 2.1), (-0.08, 1.15, -0.75), 46), ((0.17, 1.5, 1.9), (-0.08, 1.18, -0.75), 44), at(tv, T_PR, T_TU))
    def post(img, cam):
        ov.paste(img, ov.pill("BICARBONATE DE SOUDE", 58, BLUE), W / 2, 1520, scale=ov.pop(tv - T_PR - 0.2))
    return items, cam, env_bed(), post


def S4(tv):
    """Tu en saupoudres une fine couche sur tout le matelas (la boîte avance de la tête au pied, la poudre suit)."""
    u = at(tv, T_TU + 0.15, T_ET - 0.1)
    xb = lerp(MX0 + 0.15, MX1 - 0.1, u)
    src = (xb, MY + 0.22, MZ + 0.15 * math.sin(tv * 5))
    Mb = ch(T(*src), Rz(2.2), T(0, -0.08, 0), S(1.6, 1.6, 1.6))
    items = scene(stains() + powder(MX0, max(MX0, xb)) + [(bicarb_box(), Mb)] + hand(ch(T(src[0] - 0.02, src[1] + 0.02, src[2] + 0.05))) +
                  grains(tv, T_TU + 0.15, T_ET - 0.1, (src[0] - 0.08, src[1] - 0.05, src[2])))
    cam = cam_lerp(((-0.4, 2.0, 0.4), (-2.1, MY + 0.1, MZ), 50), ((-0.5, 1.9, 0.2), (-2.05, MY + 0.1, MZ), 48), at(tv, T_TU, T_ET))
    def post(img, cam):
        ov.paste(img, ov.pill("UNE FINE COUCHE", 60, ov.ORANGE), W / 2, 1480, scale=ov.pop(tv - T_TU - 0.2))
        tp = K("tout") - 0.2
        if tv >= tp: ov.paste(img, ov.pill("SUR TOUT LE MATELAS", 56, BLUE), W / 2, 1610, scale=ov.pop(tv - tp))
    return items, cam, env_bed(), post


def S5(tv):
    """Et là, tu le laisses tranquille, une bonne heure : vue de haut, l'horloge tourne, l'odeur commence à redescendre."""
    items = scene(stains() + powder(MX0, MX1))
    cam = cam_lerp(CAM_TOP, ((-1.4, 2.6, -0.05), (-2.1, MY, MZ), 48), at(tv, T_ET, T_LE))
    def post(img, cam):
        stink(img, cam, 1.0 - at(tv, T_ET + 0.3, T_LE), tv, down=at(tv, T_ET + 0.3, T_LE))
        th = K("heure") - 0.6
        if tv >= th - 0.6: clock(img, at(tv, th - 0.6, th - 0.3), at(tv, th - 0.6, T_LE), cy=1560)
        ov.paste(img, ov.pill("ET LÀ… TU LAISSES AGIR", 56, DARK), W / 2, 1300, scale=ov.pop(tv - T_ET))
    return items, cam, env_bed(), post


def S6(tv):
    """Le bicarbonate absorbe l'humidité et les odeurs (gros plan : gouttes et odeurs qui plongent dans la poudre)."""
    items = scene(stains() + powder(MX0, MX1))
    cam = cam_lerp(((-1.2, 1.35, -0.2), (-2.3, MY, MZ), 46), ((-1.3, 1.3, -0.35), (-2.35, MY, MZ), 44), at(tv, T_LE, T_AP))
    def post(img, cam):
        drops_in(img, cam, at(tv, K("l'humidité") - 0.3, K("l'humidité")), tv)
        stink(img, cam, at(tv, K("odeurs") - 0.5, K("odeurs") - 0.2), tv, pts=((-2.55, -1.6), (-2.0, -1.3)), down=0.3 + 0.6 * ((tv * 0.8) % 1.0))
        ov.paste(img, ov.pill("IL ABSORBE", 62, ov.ORANGE), W / 2, 1480, scale=ov.pop(tv - K("absorbe") + 0.2))
        th = K("l'humidité") - 0.2
        if tv >= th: ov.paste(img, ov.pill("L'HUMIDITÉ + LES ODEURS", 54, BLUE), W / 2, 1610, scale=ov.pop(tv - th))
    return items, cam, env_bed(), post


def S7(tv):
    """Un coup d'aspirateur, bien partout, embout brosse : la poudre disparaît derrière la brosse."""
    u = at(tv, T_AP + 0.3, T_ET2 - 0.1)
    xv = lerp(MX0 + 0.1, MX1 - 0.05, u)
    items = scene(powder(xv + 0.06, MX1) + vac(xv))
    cam = cam_lerp(((-0.4, 1.95, 0.4), (-2.1, MY + 0.1, MZ), 50), ((-0.5, 1.85, 0.2), (-2.0, MY + 0.1, MZ), 48), at(tv, T_AP, T_ET2))
    def post(img, cam):
        ov.paste(img, ov.pill("UN COUP D'ASPIRATEUR", 56, DARK), W / 2, 1480, scale=ov.pop(tv - T_AP))
        tb = K("brosse") - 0.4
        if tv >= tb: ov.paste(img, ov.pill("EMBOUT BROSSE", 60, ov.ORANGE), W / 2, 1610, scale=ov.pop(tv - tb))
    return items, cam, env_bed(), post


def S8(tv):
    """Et regarde : tout propre, il sent le frais (matelas net, étincelles) — le résultat tenu."""
    items = scene()
    a = 0.3 * at(tv, T_ET2, T_FR) - 0.15
    c = (-2.1, MY, MZ)
    cv = ((c[0] + 2.2 * math.cos(a) + 0.2, 1.9, c[2] + 2.2 * math.sin(a) + 1.2), c, 50)
    cam = cam_lerp(cv, cv, 0.0)
    def post(img, cam):
        for k, (x, z) in enumerate(((-2.6, -1.75), (-1.85, -1.2), (-2.25, -1.35), (-1.5, -1.8), (-2.8, -1.2))):
            cx, cy = P(cam, x, MY + 0.02, z); sparkle(img, cx, cy, 44, abs(math.sin((tv - T_ET2) * 4 + k * 1.3)))
        tp = K("propre") - 0.2
        if tv >= tp: ov.paste(img, ov.pill("TOUT PROPRE", 64, GRN), W / 2, 1480, scale=ov.pop(tv - tp))
        tf = K("frais", 2) - 0.2
        if tv >= tf:
            ov.paste(img, ov.pill("IL SENT LE FRAIS", 58, BLUE), W / 2, 1610, scale=ov.pop(tv - tf))
            x, y = P(cam, -2.1, MY + 0.35, MZ); ov.paste(img, ov.check_icon(80), x, y - 80, scale=ov.pop(tv - tf))
    return items, cam, env_bed(), post


def S9(tv):
    """Franchement, ça coûte trois fois rien (Roger, carte prix)."""
    r, anc = rog(**rpose(tv, armR=(0.4, 1.1), elbowR=0.7, brow=0.45))
    items = scene() + r
    cam = cam_lerp(*CAM_ROG, at(tv, T_FR, T_BON))
    def post(img, cam):
        t0 = K("coûte") - 0.2
        if tv >= t0: card(img, [("BICARBONATE", "≈ 1 €", GRN), ("PRODUIT CHER", "INUTILE", GRN)], at(tv, t0, t0 + 0.9), 540, 1500, 860, None, fs=54)
    return items, cam, env_bed(), post


def S10(tv):
    """Question finale."""
    up = 0.3 + 1.9 * at(tv, T_OUI - 0.3, T_OUI + 0.1)
    items = scene() + rog(**rpose(tv, armR=(up, 0.1), armL=(0.3, 0.9), elbowL=1.5, brow=0.35,
                                  mouth=max(talk(tv), 0.25) if tv < VEND else 0.5, blush=1.0 if tv > VEND else 0.0))[0]
    cam = cam_lerp(((0.05, 1.5, 2.0), (-0.35, 1.15, -0.75), 46), ((0.05, 1.5, 1.75), (-0.35, 1.17, -0.75), 44), at(tv, T_BON, VEND + TAIL))
    def post(img, cam):
        if tv >= T_OUI - 0.2:
            card(img, [("OUI", "", GRN), ("NON", "", HOT)], at(tv, T_OUI - 0.2, T_OUI + 0.6), 540, 1620, 600, None, hl=None, fs=60)
    return items, cam, env_bed(), post


def sub_y(tv):
    if tv >= T_BON or T_FR <= tv < T_BON or T_PR <= tv < T_TU: return 1080
    if T_ET <= tv < T_LE: return 1080
    return 1300


SHOTS = [(T_TON, S1), (T_PR, S2), (T_TU, S3), (T_ET, S4), (T_LE, S5), (T_AP, S6), (T_ET2, S7), (T_FR, S8), (T_BON, S9), (99, S10)]


def sfx(P_):
    for k in range(int(T_TON / 1.1) + 1): P_(aud.whoosh(0.4), 1.1 * k + 0.2, 0.3)
    P_(aud.pop(), T_TON + 0.2, 0.4); P_(aud.pop(), K("frais") - 0.3, 0.4)
    P_(aud.ding(), T_PR + 0.2, 0.45)
    P_(aud.hiss(max(0.6, T_ET - T_TU - 0.3)), T_TU + 0.15, 0.18)
    for k in range(6): P_(aud.tick(), K("heure") - 0.6 + 0.15 * k, 0.45)
    P_(aud.pop(), K("absorbe"), 0.4); P_(aud.pop(), K("l'humidité"), 0.4)
    P_(aud.hiss(max(0.6, T_ET2 - T_AP - 0.3)), T_AP + 0.3, 0.3); P_(aud.pop(), K("brosse"), 0.4)
    P_(aud.ding(), K("propre"), 0.6); P_(aud.ding(), K("frais", 2), 0.45)
    P_(aud.pop(), K("coûte"), 0.45)
    P_(aud.pop(), T_BON, 0.5); P_(aud.pop(), T_OUI, 0.5); P_(aud.pop(), VEND + 0.2, 0.6)


if __name__ == '__main__':
    main('ep_matelas')
