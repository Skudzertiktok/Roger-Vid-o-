"""Épisode court (≈ 28 s, 12 h) : « Arrête de peindre direct sur le ruban ! » — bord de peinture net : on pose le ruban de masquage,
puis d'abord une fine couche de la couleur du mur sur le bord du ruban : elle bouche les petits trous sous le ruban, et si ça bave,
ça bave en blanc sur du blanc. On laisse sécher, on passe la nouvelle couleur, on retire le ruban quand c'est encore un peu frais.
Sources : Gamma (« peindre une ligne parfaitement droite » : peinture de la couleur du mur sur le bord du ruban pour sceller le bord ;
« mur bicolore » : fine couche de la première couleur le long du ruban), Bricomarché (fine couche le long du bord = joint étanche),
Se Loger / experts peinture (retirer le ruban quand la peinture est encore légèrement humide)."""
from epcore import *
from w_bordpeint import WORDS, VEND, M
from kit import make_K, make_talk, face, card
from PIL import ImageDraw

OFF, TAIL = 0.3, 1.6
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("oui", "ou", "non", "?"), "OUI OU NON ?"), (("Oui", "ou", "non", "?"), "OUI OU NON ?"), (("petits", "trous"), "PETITS TROUS"),
         (("un", "rasoir !"), "UN RASOIR !"), (("Oui", "ou", "non ?"), "OUI OU NON ?"), (("nouvelle", "couleur."), "NOUVELLE COULEUR.")]
HL = {"ARRÊTE", "RUBAN !", "BAVER", "DESSOUS.", "L'ASTUCE", "PROS", "D'ABORD,", "FINE", "COUCHE", "MUR,", "BORD", "BAVE,", "BLANC,",
      "BLANC.", "BOUCHE", "PETITS TROUS", "SÉCHER,", "NOUVELLE COULEUR.", "RETIRES", "FRAIS.", "NET", "RASOIR !", "UN RASOIR !", "SAVAIS ?", "OUI OU NON ?"}
HL |= {h.strip(",.…:;") for h in HL}
SUBS = build_subs(WORDS, MERGE)

T_CA = K("Ça"); T_AST = K("L'astuce"); T_DAB = K("d'abord"); T_ET = K("Et"); T_CA2 = K("Ça", 2); T_TU = K("Tu")
T_ET2 = K("Et", 2); T_UN = K("Un"); T_AL = K("Alors"); T_OUI = K("Oui")
HOOK = ("ARRÊTE DE PEINDRE", "SUR LE RUBAN !", T_CA)
CTA = ("TU LE SAVAIS ?", "OUI OU NON ?", T_AL)

BLUE = (40, 120, 230); HOT = (232, 64, 52); GRN = (40, 160, 80); DARK = (30, 30, 40)
TEAL = hexc('2E8C8A'); WHITE_W = hexc('FAFAF7'); TAPE = hexc('3F8FE0')
ZW = -2.30                              # face du mur du fond du salon
X0, X1 = -1.9, -0.6                     # zone de travail
Y0, Y1 = 0.35, 1.75
YT = 1.05                               # bord haut du ruban (ligne de séparation)
TW = 0.05                               # largeur du ruban
ROG = (0.35, 0, -1.2); CAMP = (0.2, 1.45, 1.9)
CAM_ROG = (((0.4, 1.4, 1.9), (0.35, 1.05, -1.4), 50), ((0.4, 1.38, 1.6), (0.35, 1.07, -1.4), 48))
_C = {}


def _m(k, f):
    if k not in _C: _C[k] = f()
    return _C[k]


def sub_y(tv):
    return 1080 if (T_AST <= tv < T_DAB) or tv >= T_AL else 1320


def env_s():
    return env_room(0.05)


# ---------------------------------------------------------------- éléments peints sur le mur (boîtes très fines)
BIAS = {'blanc': 0.0, 'teal': 0.5, 'bl': 0.5, 'tape': 1.0, 'flap': 1.2, 'seal': 1.5, 'seal2': 1.5, 'pt': 1.6}


def flat(key, col, x0, x1, y0, y1, dz):
    """Couche plate sur le mur ; l'ordre d'affichage (tri par profondeur) est forcé par un biais par type de couche."""
    if x1 - x0 < 0.002 or y1 - y0 < 0.001: return []
    def f():
        m = box(1, 1, 0.003, col, base=True, cast=False, emit=0.6 if key in ('blanc', 'seal', 'seal2') else 0.35, layer=1 if key == 'blanc' else 2); m.bias = BIAS.get(key, 0.5); return m
    return [(_m('flat_' + key, f), ch(T((x0 + x1) / 2, y0, ZW + dz), S(x1 - x0, y1 - y0, 1)))]


def wall_panel():
    return flat('blanc', WHITE_W, X0 - 0.1, X1 + 0.1, Y0 - 0.1, Y1 + 0.1, 0.002)


def tape(x_from=X0, x_to=X1):
    """Ruban de masquage sous la ligne YT, présent entre x_from et x_to (le reste est décollé)."""
    out = flat('tape', TAPE, x_from, x_to, YT - TW, YT, 0.008)
    if x_from > X0 + 0.01 and x_from < X1 - 0.01:      # bout décollé, qui se replie vers la caméra
        def ff():
            m = box(1, 1, 0.003, TAPE * 0.92, base=True, cast=False); m.bias = BIAS['flap']; return m
        out.append((_m('flap', ff),
                    ch(T(x_from, YT - TW, ZW + 0.008), Ry(-1.1), S(0.12, TW, 1), T(-0.5, 0, 0))))
    return out


def teal_top(u, x_from=X0):
    """Nouvelle couleur au-dessus de la ligne, peinte de gauche à droite (u 0..1)."""
    x = X0 + (X1 - X0) * u
    return flat('teal', TEAL, x_from, x, YT, Y1, 0.005)


def paint_on_tape(u, col, key, x_from=X0, x_to=X1, h=0.022):
    x = X0 + (X1 - X0) * u
    return flat(key, col, max(X0, x_from), min(x, x_to), YT - h, YT + 0.004, 0.011)


def seal(u, x_to=X1):
    """Couche de la couleur du mur (blanc) sur le bord du ruban."""
    x = X0 + (X1 - X0) * u
    return flat('seal', WHITE_W * 1.02, X0, min(x, x_to), YT - 0.018, YT + 0.01, 0.0105)


def bleed(x_to=X1):
    """Bavures vertes sous la ligne (après un ruban peint directement)."""
    out = []
    rng = np.random.default_rng(4)
    xs = np.cumsum(0.02 + 0.06 * rng.random(40)) + X0
    for k, x in enumerate(xs):
        if x > min(x_to, X1 - 0.02): break
        h = 0.004 + 0.035 * rng.random() ** 2
        w = 0.005 + 0.018 * rng.random()
        out += flat('bl', TEAL, x - w / 2, x + w / 2, YT - h, YT, 0.0045)
    return out


def brush(Mb, col):
    """Pinceau plat (poils vers +y), avec une main sur le manche."""
    k = 'br_%d%d%d' % tuple(int(c * 9) for c in col)
    m = _m(k, lambda: merge([box(0.02, 0.14, 0.014, hexc('B98557')).xf(T(0, -0.2, 0)), box(0.05, 0.03, 0.018, hexc('C9CDD1')).xf(T(0, -0.06, 0)),
                             box(0.048, 0.04, 0.014, hexc('5A4632')).xf(T(0, -0.03, 0)), box(0.048, 0.02, 0.015, col).xf(T(0, 0.0, 0)),
                             sphere(0.04, 10, 7, SKIN).xf(ch(T(0, -0.2, 0.01), S(1.0, 1.3, 0.8)))]))
    m.bias = 3.0
    return [(m, Mb)]


def brush_on_wall(x, y, wob=0.0):
    return ch(T(x, y - 0.006, ZW + 0.018), Rx(-0.75), Rz(0.2 + wob))


def roller(Mr, col):
    k = 'rl_%d%d%d' % tuple(int(c * 9) for c in col)
    m = _m(k, lambda: merge([cylinder(0.045, 0.2, 12, col).xf(ch(T(-0.1, 0, 0), Rz(-PI / 2))),
                             cylinder(0.006, 0.04, 6, hexc('B8BEC4')).xf(ch(T(0.1, 0, 0), Rz(-PI / 2))),
                             cylinder(0.006, 0.2, 6, hexc('B8BEC4')).xf(T(0.14, -0.2, 0)),
                             cylinder(0.018, 0.16, 8, hexc('E0533D')).xf(T(0.14, -0.36, 0)),
                             sphere(0.045, 10, 7, SKIN).xf(T(0.14, -0.33, 0.02))]))
    m.bias = 3.0
    return [(m, Mr)]


def salon(extra=()):
    return list(room(False)['static']) + wall_panel() + list(extra)


def rpose(tv, **kw):
    d = dict(pos=ROG, yaw=face(ROG, CAMP, -0.1), armL=(0.2, 0.1), armR=(0.2, 0.1), brow=0.2, mouth=talk(tv), t=tv); d.update(kw); return d


def cam_wall(x, y, d, fov=44, dx=0.15, dy=0.12):
    return ((x + dx, y + dy, ZW + d), (x, y, ZW), fov)


def coupe(img, u, sealed, teal, cx=540, cy=640, r=260, label=None):
    """Coupe (vue de côté, très agrandie) du ruban collé sur le mur : le mur n'est pas lisse, il reste de petits creux sous le bord
    du ruban ; la couche de la couleur du mur les bouche ; la nouvelle couleur passe par-dessus."""
    if u <= 0: return
    a = int(255 * u)
    lay = Image.new('RGBA', img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(228, 234, 240, int(250 * u)), outline=(255, 255, 255, a), width=10)
    sx = cx - 20; top_t = cy - 60; amp, per = 40, 80
    ys = list(range(cy - r, cy + r + per, per // 2))
    prof = [(sx - (amp if k % 2 else 0), y) for k, y in enumerate(ys)]
    d.polygon([(cx - r, cy - r)] + prof + [(cx - r, cy + r)], fill=(196, 190, 180, a))
    # creux entre le mur bosselé et le ruban, sur les 4 premiers creux sous le bord
    for k, y in enumerate(ys):
        if k % 2 == 0 or y < top_t: continue
        near = y < top_t + 2.5 * per
        col = (70, 62, 58, a)
        if near and sealed > 0.5: col = (250, 250, 247, a)
        elif near and teal > 0.5: col = (46, 140, 138, a)
        d.polygon([(sx, y - per // 2), (sx - amp, y), (sx, y + per // 2)], fill=col)
    d.rectangle([sx, top_t, sx + 34, cy + r], fill=(63, 143, 224, a))           # ruban
    if sealed > 0:
        d.rectangle([sx - 2, cy - r, sx + 10, top_t], fill=(250, 250, 247, a))
        d.rectangle([sx, top_t - 10, sx + 46, top_t], fill=(250, 250, 247, a))
        d.rectangle([sx + 34, top_t, sx + 46, top_t + 80], fill=(250, 250, 247, a))
    if teal > 0:
        o = 12 if sealed > 0 else 0
        d.rectangle([sx + o, cy - r, sx + o + 14, top_t - (10 if sealed else 0)], fill=(46, 140, 138, a))
        d.rectangle([sx + (46 if sealed else 34), top_t - 10, sx + (60 if sealed else 48), top_t + 70], fill=(46, 140, 138, a))
    from PIL import ImageChops
    mk = Image.new('L', img.size, 0); ImageDraw.Draw(mk).ellipse([cx - r, cy - r, cx + r, cy + r], fill=255)
    lay.putalpha(ImageChops.multiply(lay.getchannel('A'), mk))
    ring = Image.new('RGBA', img.size, (0, 0, 0, 0)); ImageDraw.Draw(ring).ellipse([cx - r, cy - r, cx + r, cy + r], outline=(255, 255, 255, a), width=10)
    img.alpha_composite(lay); img.alpha_composite(ring)
    ov.paste(img, ov.text_img("MUR", 50, ov.WHITE), cx - 150, cy - 160, scale=u)
    ov.paste(img, ov.text_img("RUBAN", 50, ov.WHITE), cx + 120, cy + 150, scale=u)
    if label:
        ov.paste(img, ov.pill(label[0], 48, label[1]), cx, cy + r + 10, scale=ov.pop(u, 0.2))


# ---------------------------------------------------------------- plans
XM = -1.25                                  # milieu de la zone


def S1(tv):
    """Accroche : le pinceau vert passe et repasse directement sur le ruban."""
    u = 0.35 + 0.25 * at(tv, 0, T_CA)
    x = X0 + (X1 - X0) * u
    y = YT + 0.02 + 0.03 * math.sin(tv * 11)
    items = salon(tape() + teal_top(u) + paint_on_tape(u, TEAL, 'pt') + brush(brush_on_wall(x - 0.02, y, 0.15 * math.sin(tv * 11)), TEAL))
    cam = cam_lerp(cam_wall(x - 0.14, YT + 0.02, 1.0, 40, 0.15, 0.2), cam_wall(x - 0.1, YT + 0.02, 0.85, 40, 0.12, 0.16), ease(at(tv, 0, T_CA)))
    def post(img, cam):
        if tv > 0.4:
            px, py = proj(cam, (x - 0.08, YT - 0.01, ZW)); ov.ring(img, px, py, 190, 90, at(tv, 0.4, 0.8), HOT, 10)
    return items, cam, env_s(), post


def S2(tv):
    """Ça va baver dessous : on arrache le ruban, les bavures vertes apparaissent."""
    pu = ease(at(tv, T_CA, T_CA + 0.9))
    xf = X0 + (X1 - X0) * pu
    items = salon(tape(xf) + teal_top(1.0) + paint_on_tape(1.0, TEAL, 'pt', x_from=xf) + bleed(xf))
    cam = cam_lerp(cam_wall(XM, YT, 0.9, 44, 0.1, 0.05), cam_wall(XM - 0.1, YT - 0.01, 0.75, 42, 0.08, 0.04), at(tv, T_CA, T_AST))
    def post(img, cam):
        tb = K("baver") - 0.2
        if tv >= tb:
            ov.paste(img, ov.pill("ÇA BAVE DESSOUS !", 62, HOT), W / 2, 1480, scale=ov.pop(tv - tb))
            px, py = proj(cam, (XM - 0.1, YT - 0.015, ZW)); ov.paste(img, ov.cross_icon(70), px + 250, py - 200, scale=ov.pop(tv - tb - 0.1))
    return items, cam, env_s(), post


def S3(tv):
    """Roger, pinceau en main : l'astuce des pros."""
    it, anc = rog(**rpose(tv, armR=(0.35, 1.45), elbowR=0.7, armL=(0.2, 0.3), brow=0.5))
    hp = anc['handR'][:3, 3]
    items = salon(tape() + teal_top(0.0)) + it + brush(ch(T(hp[0], hp[1] + 0.2, hp[2] + 0.03), Rz(0.2)), WHITE_W)
    cam = cam_lerp(*CAM_ROG, at(tv, T_AST, T_DAB + 0.3))
    def post(img, cam):
        ov.paste(img, ov.text_img("L'ASTUCE DES PROS", 96, ov.YEL), W / 2, 300, scale=ov.pop(tv - T_AST, 0.2))
    return items, cam, env_s(), post


def S4(tv):
    """D'abord une fine couche de la couleur du mur (blanc) sur le bord du ruban."""
    u = ease(at(tv, T_DAB + 0.2, T_ET - 0.1))
    x = X0 + 0.05 + (X1 - X0 - 0.1) * u
    items = salon(tape() + seal(u) + brush(brush_on_wall(x, YT + 0.0, 0.08 * math.sin(tv * 9)), WHITE_W))
    cam = cam_lerp(cam_wall(x - 0.12, YT + 0.02, 0.9, 40, 0.12, 0.18), cam_wall(x - 0.1, YT + 0.02, 0.8, 40, 0.1, 0.15), at(tv, T_DAB, T_ET))
    def post(img, cam):
        ov.paste(img, ov.pill("D'ABORD : LA COULEUR DU MUR", 52, DARK), W / 2, 300, scale=ov.pop(tv - T_DAB))
        tb = K("bord") - 0.3
        if tv >= tb: ov.paste(img, ov.pill("SUR LE BORD DU RUBAN", 56, ov.ORANGE), W / 2, 1480, scale=ov.pop(tv - tb))
    return items, cam, env_s(), post


def S5(tv):
    """Et là, regarde : si ça bave, ça bave en blanc sur du blanc (coupe)."""
    items = salon(tape() + seal(1.0))
    cam = cam_lerp(cam_wall(XM, YT, 0.5, 40, 0.1, 0.1), cam_wall(XM, YT, 0.42, 38, 0.08, 0.08), at(tv, T_ET, T_CA2))
    def post(img, cam):
        coupe(img, at(tv, T_ET + 0.1, T_ET + 0.4), 1.0, 0.0, cy=640, r=320)
        tb = K("blanc") - 0.3
        if tv >= tb: ov.paste(img, ov.pill("BLANC SUR BLANC = INVISIBLE", 50, GRN), W / 2, 1480, scale=ov.pop(tv - tb))
    return items, cam, env_s(), post


def S6(tv):
    """Ça bouche les petits trous sous le ruban (coupe en grand)."""
    items = salon(tape() + seal(1.0))
    cam = cam_lerp(cam_wall(XM, YT, 0.42, 38, 0.08, 0.08), cam_wall(XM, YT, 0.4, 38, 0.06, 0.06), at(tv, T_CA2, T_TU))
    def post(img, cam):
        coupe(img, 1.0, 1.0, 0.0, cy=660, r=360)
        tb = K("trous") - 0.4
        if tv >= tb: ov.paste(img, ov.pill("LES TROUS SONT BOUCHÉS", 54, BLUE), W / 2, 1480, scale=ov.pop(tv - tb))
    return items, cam, env_s(), post


def S7(tv):
    """Tu laisses sécher, puis la nouvelle couleur au rouleau."""
    u = ease(at(tv, K("passes") - 0.3, T_ET2 + 0.1))
    x = X0 + 0.1 + (X1 - X0 - 0.2) * u
    y = YT + 0.12 + 0.18 * abs(math.sin((tv - T_TU) * 4))
    items = salon(tape() + seal(1.0) + teal_top(u) + paint_on_tape(u, TEAL, 'pt', h=0.015) + (roller(ch(T(x, y, ZW + 0.05), Rx(-0.15)), TEAL) if tv >= K("passes") - 0.5 else []))
    xc = min(max(x, X0 + 0.25), X1 - 0.25)
    cam = cam_lerp(cam_wall(xc, YT + 0.12, 1.1, 44, 0.15, 0.15), cam_wall(xc, YT + 0.12, 1.0, 44, 0.12, 0.12), at(tv, T_TU, T_ET2))
    def post(img, cam):
        ov.paste(img, ov.pill("TU LAISSES SÉCHER", 58, DARK), W / 2, 300, scale=ov.pop(tv - T_TU))
        tp = K("passes") - 0.3
        if tv >= tp: ov.paste(img, ov.pill("PUIS LA NOUVELLE COULEUR", 52, ov.ORANGE), W / 2, 1480, scale=ov.pop(tv - tp))
    return items, cam, env_s(), post


def S8(tv):
    """Tu retires le ruban quand c'est encore un peu frais : la ligne apparaît, nette."""
    pu = ease(at(tv, T_ET2 + 0.3, T_UN - 0.1))
    xf = X0 + (X1 - X0) * pu
    items = salon(tape(xf) + teal_top(1.0) + flat('seal2', WHITE_W * 1.02, xf, X1, YT - 0.018, YT, 0.0105) +
                  paint_on_tape(1.0, TEAL, 'pt', x_from=xf, h=0.015))
    cam = cam_lerp(cam_wall(X0 + 0.3, YT, 0.7, 42, 0.25, 0.1), cam_wall(XM, YT, 0.62, 42, 0.2, 0.08), at(tv, T_ET2, T_UN))
    def post(img, cam):
        ov.paste(img, ov.pill("TU RETIRES LE RUBAN", 58, DARK), W / 2, 300, scale=ov.pop(tv - T_ET2))
        tf = K("frais") - 0.4
        if tv >= tf: ov.paste(img, ov.pill("ENCORE UN PEU FRAIS", 58, BLUE), W / 2, 1480, scale=ov.pop(tv - tf))
    return items, cam, env_s(), post


def S9(tv):
    """Un trait net comme un rasoir (gros plan qui glisse le long de la ligne, tenu)."""
    items = salon(teal_top(1.0))
    xx = lerp(X0 + 0.25, X1 - 0.35, ease(at(tv, T_UN, T_AL)))
    cam = cam_lerp(cam_wall(xx, YT, 0.36, 38, 0.06, 0.05), cam_wall(xx + 0.05, YT, 0.33, 38, 0.05, 0.04), at(tv, T_UN, T_AL))
    def post(img, cam):
        ov.paste(img, ov.text_img("NET COMME UN RASOIR !", 88, ov.YEL), W / 2, 300, scale=ov.pop(tv - T_UN, 0.2))
        ov.paste(img, ov.check_icon(80), W / 2 + 300, 560, scale=ov.pop(tv - T_UN - 0.3))
    return items, cam, env_s(), post


def S10(tv):
    """Question finale : Roger devant le mur bicolore."""
    up = 0.3 + 1.9 * at(tv, T_OUI - 0.3, T_OUI + 0.1)
    items = salon(teal_top(1.0)) + rog(**rpose(tv, armR=(up, 0.1), armL=(0.3, 0.9), elbowL=1.5, brow=0.35,
                                              mouth=max(talk(tv), 0.25) if tv < VEND else 0.5, blush=1.0 if tv > VEND else 0.0))[0]
    cam = cam_lerp(((0.2, 1.42, 1.9), (0.08, 1.08, -1.6), 52), ((0.2, 1.4, 1.6), (0.08, 1.1, -1.6), 50), at(tv, T_AL, VEND + TAIL))
    def post(img, cam):
        if tv >= T_OUI - 0.2:
            card(img, [("OUI", "", GRN), ("NON", "", HOT)], at(tv, T_OUI - 0.2, T_OUI + 0.6), 540, 1620, 600, None, hl=None, fs=60)
    return items, cam, env_s(), post


SHOTS = [(T_CA, S1), (T_AST, S2), (T_DAB, S3), (T_ET, S4), (T_CA2, S5), (T_TU, S6), (T_ET2, S7), (T_UN, S8), (T_AL, S9), (99, S10)]


def sfx(P_):
    for k in range(int(max(1, T_CA) / 0.28)): P_(aud.whoosh(0.2), 0.05 + 0.28 * k, 0.15)
    P_(aud.creak(0.6), T_CA + 0.1, 0.3); P_(aud.clunk(), K("baver"), 0.5)
    P_(aud.ding(), T_AST + 0.2, 0.45)
    P_(aud.pop(), T_DAB, 0.4); P_(aud.pop(), K("bord") - 0.3, 0.4)
    P_(aud.pop(), T_ET + 0.1, 0.4); P_(aud.ding(), K("blanc") - 0.3, 0.45)
    P_(aud.pop(), K("trous") - 0.4, 0.4)
    P_(aud.tick(), T_TU, 0.5); P_(aud.pop(), K("passes") - 0.3, 0.4)
    P_(aud.creak(0.9), T_ET2 + 0.3, 0.25); P_(aud.pop(), K("frais") - 0.4, 0.4)
    P_(aud.ding(), T_UN, 0.6)
    P_(aud.pop(), T_AL, 0.5); P_(aud.pop(), T_OUI, 0.5); P_(aud.pop(), VEND + 0.2, 0.6)


if __name__ == '__main__':
    main('ep_bordpeint')
