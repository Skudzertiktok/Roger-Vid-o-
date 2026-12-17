"""Épisode : « Tu vas changer ton pommeau de douche ? Erreur ! » — il est plein de calcaire, ça se règle à 0 € :
1 · dévisser à la main (chiffon + pince si ça force), tremper dans eau chaude + vinaigre blanc moitié-moitié, environ 1 h
(pas toute la nuit pour un pommeau métallique : le revêtement s'abîme ; Hornbach, Bricomarché, HG, Laforêt) ;
2 · frotter les picots en caoutchouc au pouce ou à la vieille brosse à dents, rincer, revisser ;
3 · rincer le petit filtre à l'entrée du pommeau (sable) ; entretien : un coup de pouce sur les picots chaque semaine."""
from epcore import *
from set_douche import *
from w_douche import WORDS, VEND, M
from kit import make_K, make_talk, face, card
from PIL import ImageDraw

OFF, TAIL = 0.3, 3.0
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("zéro", "euro."), "0 €"), (("moitié", "moitié."), "50 / 50")]
HL = {"ERREUR !", "CALCAIRE.", "0 €", "TROIS", "TROISIÈME,", "BOUCHÉS.", "PREMIER", "DÉVISSES", "VINAIGRE", "50 / 50", "MÉTAL,",
      "COMMENTAIRE.", "DEUXIÈME,", "PICOTS", "POUCE,", "BROSSE", "TOUT", "SEUL.", "FILTRE,", "SABLE.", "CHAQUE", "SEMAINE,", "COMMENTAIRE !"}
SUBS = build_subs(WORDS, MERGE)

T_IL = K("Il"); T_REG = K("Regarde"); T_UN = K("Premier"); T_PL = K("plonges"); T_Q = K("Allez"); T_DEUX = K("Deuxième")
T_RIN = K("rinces"); T_TROIS = K("troisième", 2) - 0.45; T_SEM = K("chaque") - 0.2; T_CTA = K("Alors")
HOOK = ("CHANGER TON POMMEAU ?", "ERREUR !", T_IL)
CTA = ("ET TA DOUCHE : 1 · ÇA COULE", "OU 2 · ÇA CRACHE ?", T_CTA)

BLUE = (40, 120, 230); HOT = (232, 64, 52); DARK = (30, 30, 40); GRN = (40, 160, 80)
ROG = (-0.15, 0, 0.35); CAMP = (0.2, 1.5, 3.3)
CAM_WIDE = ((0.3, 1.6, 4.0), (0.2, 1.1, -0.5), 54)

def sub_y(tv):
    return 1300 if (T_REG <= tv < T_Q or T_DEUX <= tv < T_TROIS or T_SEM <= tv < T_CTA) else 1080

def M_at(tv, t0, t1, A, B, lift=0.25):
    """Trajet du pommeau d'une pose A à une pose B (positions interpolées, petit arc)."""
    u = ease(at(tv, t0, t1))
    pa, pb = A[:3, 3], B[:3, 3]; p = lerp(pa, pb, u); p = p + np.array((0, lift * math.sin(PI * u), 0))
    R = A[:3, :3] if u < 0.5 else B[:3, :3]
    Mx = np.eye(4); Mx[:3, :3] = R; Mx[:3, 3] = p; return Mx

def spray(tv, t0, M, tartre, seed=1, speed=1.3, crooked=0.0):
    """Jets d'eau : une goutte par picot ouvert toutes les ~0,03 s ; crooked > 0 : jets de travers."""
    src = nozzles_world(M, tartre)
    if len(src) == 0: return []
    d = (M @ np.array((0, -1.0, 0, 0)))[:3]
    out = []; rng = np.random.default_rng(seed)
    dev = rng.normal(0, 1, (len(src), 3)) * crooked
    for i, s in enumerate(src):
        v = d * speed + dev[i]
        for k in range(14):
            age = ((tv - t0) + k * 0.045 + i * 0.013) % 0.63
            p = s + v * age + np.array((0, -4.9 * age * age, 0))
            if p[1] < 0.09: continue
            out.append((DROP, ch(T(*p), S(0.45, 0.9, 0.45))))
    return out

def scene(rog_kw=None, tv=0.0, hM=None, tartre=1.0, attached=True, head_on=True, liquid=0.0, extra=()):
    items = list(bath_room()) + hose(head_on) + bowl(liquid)
    if hM is not None: items += head(hM, tartre, attached)
    items += list(extra)
    if rog_kw is not None: items += rog(t=tv, **rog_kw)[0]
    return items

def roger_kw(tv, **kw):
    d = dict(pos=ROG, yaw=face(ROG, CAMP, 0.0), armR=(0.3, 0.9), elbowR=1.5, armL=(0.2, 0.1), brow=0.0, mouth=talk(tv))
    d.update(kw); return d

CAM_HEAD = ((0.78, 1.55, 0.25), (0.9, 1.82, ZB + 0.3), 46)      # sous le pommeau, face aux picots
CAM_HAND = ((-0.95, 1.12, -0.05), (-0.95, 1.12, -0.6), 40)       # pommeau tenu en l'air, face à la caméra

def bubble(img, cx, cy, txt, col, scale=1.0, size=92):
    ov.paste(img, ov.pill(txt, size, col), cx, cy, scale=scale)

# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : la douche crache de travers, picots blancs."""
    items = scene(tv=tv, hM=M_WALL, tartre=0.72, extra=spray(tv, 0, M_WALL, 0.72, crooked=0.7, speed=1.0))
    cam = cam_lerp(((0.62, 1.55, 0.6), (0.9, 1.78, ZB + 0.3), 50), ((0.7, 1.6, 0.4), (0.9, 1.8, ZB + 0.3), 46), at(tv, 0, T_IL))
    def post(img, cam):
        te = K("Erreur")
        if tv >= te - 0.1: ov.paste(img, ov.cross_icon(70), W / 2 + 300, 1480, scale=ov.pop(tv - te + 0.1))
    return items, cam, env_bath(), post

def S2(tv):
    """« Il est pas mort, il est plein de calcaire » ; 0 € ; 3 gestes + boucle ouverte."""
    tz = K("zéro"); tr = K("Trois")
    items = scene(rog_kw=roger_kw(tv, brow=-0.2 if tv < tz else 0.3), tv=tv, hM=M_WALL, tartre=0.72)
    if tv < tz - 0.2:
        cam = cam_lerp(((0.5, 1.6, 1.4), (0.9, 1.75, ZB + 0.3), 46), ((0.55, 1.6, 1.1), (0.9, 1.8, ZB + 0.3), 44), at(tv, T_IL, tz))
    else:
        cam = cam_lerp(CAM_WIDE, ((0.25, 1.5, 3.1), (0.15, 1.15, -0.5), 52), at(tv, tz, T_REG))
    def post(img, cam):
        tc = K("calcaire")
        if tv < tz - 0.2:
            if tv >= tc - 0.2: bubble(img, W / 2, 1480, "PLEIN DE CALCAIRE", HOT, ov.pop(tv - tc + 0.2), 64)
        elif tv < tr - 0.2:
            ov.paste(img, ov.text_img("0 €", 170, ov.YEL), W / 2, 340, scale=ov.pop(tv - tz + 0.2, 0.2))
        else:
            ov.paste(img, ov.text_img("3 GESTES", 130, ov.YEL), W / 2, 330, scale=ov.pop(tv - tr + 0.2, 0.2))
            t3 = K("troisième")
            if tv >= t3 - 0.2: ov.paste(img, ov.pill("LE 3e : PRESQUE PERSONNE", 52, HOT), W / 2, 1480, scale=ov.pop(tv - t3 + 0.2))
    return items, cam, env_bath(), post

def S3(tv):
    """Gros plan des picots : la moitié bouchés (entourés)."""
    items = scene(tv=tv, hM=M_HAND, tartre=0.6, attached=False, head_on=False)
    cam = cam_lerp(((-0.95, 1.12, 0.12), (-0.95, 1.12, -0.6), 40), ((-0.95, 1.12, 0.02), (-0.95, 1.12, -0.6), 40), at(tv, T_REG, T_UN))
    def post(img, cam):
        tm = K("moitié")
        x, y = proj(cam, HAND + np.array((0, 0, 0.02)))
        ov.ring(img, x, y, 250, 250, at(tv, tm - 0.2, tm + 0.5), HOT, 14)
        if tv >= tm - 0.2: bubble(img, W / 2, 1520, "LA MOITIÉ BOUCHÉE", HOT, ov.pop(tv - tm + 0.2), 60)
    return items, cam, env_bath(), post

M_TWIST = lambda a: ch(M_WALL, Ry(a))
def S4(tv):
    """1 · On dévisse à la main ; chiffon + pince si ça force."""
    td = K("dévisses"); tf = K("force"); tp = K("plonges")
    rot = 2.5 * ease(at(tv, td, tf))
    hM = ch(M_TWIST(rot), T(0, -0.03 * at(tv, tf, tp), 0))
    items = scene(tv=tv, hM=hM, tartre=0.6, attached=tv < tf, head_on=True)
    cam = cam_lerp(((0.62, 1.72, 0.35), (0.9, 1.86, ZB + 0.3), 50), ((0.7, 1.76, 0.2), (0.9, 1.86, ZB + 0.3), 46), at(tv, T_UN, tp))
    def post(img, cam):
        ov.paste(img, ov.pill("1 · ON DÉVISSE", 64, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_UN))
        if td - 0.2 <= tv < tf - 0.2:
            x, y = proj(cam, HEAD)
            ov.arrow(img, [(x - 120, y + 120), (x, y + 160), (x + 120, y + 120)], at(tv, td, td + 0.6))
            bubble(img, W / 2, 1480, "À LA MAIN", GRN, ov.pop(tv - td + 0.2), 60)
        if tv >= tf - 0.2: bubble(img, W / 2, 1480, "ÇA FORCE ? CHIFFON + PINCE", DARK, ov.pop(tv - tf + 0.2), 52)
    return items, cam, env_bath(), post

M_BOWL = ch(T(BOWL[0], BOWL[1] + 0.12, BOWL[2]), Rx(PI - 0.5))
def S5(tv):
    """Le bol : eau chaude + vinaigre blanc 50/50 ; le pommeau trempe ; 1 h ; métal : pas toute la nuit (moment preuve : bulles)."""
    tv0 = K("vinaigre"); tm = K("moitié", 2); th = K("heure"); tme = K("métal")
    hM = M_at(tv, T_PL, T_PL + 0.9, ch(M_TWIST(2.5), T(0, -0.03, 0)), M_BOWL, 0.2)
    pour = at(tv, tv0 - 0.3, tm + 0.6)
    vin = ch(T(BOWL[0] + 0.2, BOWL[1] + 0.12 + 0.1 * math.sin(PI * pour), BOWL[2]), Rz(1.9 * math.sin(PI * pour)))
    ex = vinegar(vin) if 0 < pour < 1 else []
    if tv > T_PL + 0.9:
        ex += smoke(tv, T_PL + 0.9, tv, (BOWL[0], BOWL[1] + 0.1, BOWL[2]), 7, 1.0, (0.0, 0.1, 0.0), 0.05, 0.006, 0.012, hexc('FFFFFF'), hexc('F4F0DC'), 4, emit=0.6)
    items = scene(tv=tv, hM=hM, tartre=0.6, attached=False, head_on=False, liquid=0.6 + 0.4 * at(tv, T_PL, tm + 0.5), extra=ex)
    cam = cam_lerp(((-0.4, 1.6, 0.75), (-0.62, 0.98, -0.66), 44), ((-0.45, 1.5, 0.55), (-0.62, 0.98, -0.66), 42), at(tv, T_PL, T_Q))
    def post(img, cam):
        ov.paste(img, ov.pill("1 · ON FAIT TREMPER", 60, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_PL))
        if tv < th - 0.2:
            tb = K("bol")
            if tv >= tb - 0.2: bubble(img, W / 2, 1480, "EAU CHAUDE + VINAIGRE BLANC", GRN, ov.pop(tv - tb + 0.2), 50)
            if tv >= tm - 0.2: ov.paste(img, ov.text_img("50 / 50", 120, ov.YEL), W / 2, 1640, scale=ov.pop(tv - tm + 0.2, 0.2))
        else:
            ov.paste(img, ov.text_img("≈ 1 HEURE", 130, ov.YEL), W / 2, 1480, scale=ov.pop(tv - th + 0.2, 0.2))
            if tv >= tme - 0.2:
                bubble(img, W / 2, 1640, "MÉTAL : PAS TOUTE LA NUIT", HOT, ov.pop(tv - tme + 0.2), 50)
    return items, cam, env_bath(), post

def S6(tv):
    """Question à commenter."""
    items = scene(rog_kw=roger_kw(tv, brow=0.3), tv=tv, hM=M_BOWL, tartre=0.6, attached=False, head_on=False, liquid=1.0)
    cam = cam_lerp(CAM_WIDE, ((0.25, 1.5, 3.1), (0.15, 1.15, -0.5), 52), at(tv, T_Q, T_DEUX))
    def post(img, cam):
        ov.paste(img, ov.pill("ET TA DOUCHE, ELLE FAIT QUOI ?", 50, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_Q))
        card(img, [("1 · ELLE COULE BIEN", "OK", GRN), ("2 · ELLE CRACHE", "ARGH", HOT)], at(tv, T_Q + 0.8, T_Q + 1.8), 540, 1440, 800, None, fs=54)
        te = K("Écris-le")
        if tv >= te - 0.2: ov.paste(img, ov.pill("ÉCRIS 1 OU 2 EN COMMENTAIRE", 46, DARK), W / 2, 1680, scale=ov.pop(tv - te + 0.2))
    return items, cam, env_bath(), post

def S7(tv):
    """2 · Les picots : on frotte au pouce (le calcaire sort), puis à la brosse à dents."""
    tf = K("frottes"); tb = K("brosse"); tc = K("calcaire", 2)
    clean = at(tv, tf, tc + 1.0)
    tar = 0.6 * (1 - clean)
    hM = M_HAND
    ex = []
    if tv >= tf - 0.3:
        a = (tv - tf) * 7.0; r = 0.045
        p = HAND + np.array((r * math.cos(a), r * math.sin(a), 0.05))
        ex += thumb(ch(T(*p), Rx(-0.3)))
        ex += drops(tv, tf, tc + 1.2, [HAND + np.array((x, -0.05, 0.03)) for x in (-0.05, 0, 0.05)], 0.12, 7, g=3.0,
                    mesh=_flake(), vel=(0, 0, 0.05))
    items = scene(tv=tv, hM=hM, tartre=tar, attached=False, head_on=False, liquid=1.0, extra=ex)
    cam = cam_lerp(((-0.95, 1.12, 0.12), (-0.95, 1.12, -0.6), 40), ((-0.95, 1.12, 0.04), (-0.95, 1.12, -0.6), 40), at(tv, T_DEUX, T_RIN))
    def post(img, cam):
        ov.paste(img, ov.pill("2 · LES PICOTS", 64, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_DEUX))
        if tf - 0.2 <= tv < tc - 0.2: bubble(img, W / 2, 1480, "POUCE OU BROSSE À DENTS", GRN, ov.pop(tv - tf + 0.2), 54)
        if tv >= tc - 0.2:
            ov.paste(img, ov.text_img("LE CALCAIRE SORT !", 100, ov.YEL), W / 2, 1480, scale=ov.pop(tv - tc + 0.2, 0.2))
    return items, cam, env_bath(), post

_FL = {}
def _drop_s():
    if 'd' not in _FL: _FL['d'] = sphere(0.007, 6, 4, hexc('5BB6F0'), emit=0.35, cast=False)
    return _FL['d']
def _flake():
    if 'f' not in _FL: _FL['f'] = sphere(0.007, 4, 3, hexc('F1EAD2'), emit=0.4, cast=False)
    return _FL['f']

def S8(tv):
    """Rincer à l'eau claire (gros plan), revisser (le pommeau est au mur)."""
    tr = K("revisses") - 0.15
    if tv < tr:
        ex = drops(tv, T_RIN, tr, [HAND + np.array((x, 0.35, 0.02)) for x in (-0.04, 0, 0.04)], 0.02, 9, g=6.0, floor=0.95, mesh=_drop_s())
        items = scene(tv=tv, hM=M_HAND, tartre=0.0, attached=False, head_on=False, liquid=1.0, extra=ex)
        cam = cam_lerp(((-0.95, 1.15, 0.05), (-0.95, 1.14, -0.6), 44), ((-0.95, 1.15, -0.02), (-0.95, 1.14, -0.6), 44), at(tv, T_RIN, tr))
    else:
        items = scene(tv=tv, hM=M_TWIST(2.5 * (1 - ease(at(tv, tr, tr + 0.6)))), tartre=0.0, liquid=1.0)
        cam = cam_lerp(((0.66, 1.75, 0.3), (0.9, 1.86, ZB + 0.3), 50), ((0.68, 1.75, 0.25), (0.9, 1.86, ZB + 0.3), 48), at(tv, tr, T_TROIS))
    def post(img, cam):
        bubble(img, W / 2, 1480, "RINCE ET REVISSE", GRN, ov.pop(tv - T_RIN), 60)
        if tv >= tr + 0.6: ov.paste(img, ov.check_icon(60), W / 2 + 330, 1480, scale=ov.pop(tv - tr - 0.6))
    return items, cam, env_bath(), post

def filter_inset(img, u, cx=540, cy=1500, r=170):
    if u <= 0: return
    im = Image.new('RGBA', (2 * r + 20, 2 * r + 20), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.ellipse([10, 10, 10 + 2 * r, 10 + 2 * r], fill=(235, 238, 240, 255), outline=(0, 0, 0, 255), width=8)
    c = 10 + r
    for k in range(-5, 6):
        dx = k * r * 0.16; h = math.sqrt(max(0, (r * 0.8) ** 2 - dx * dx))
        d.line([c + dx, c - h, c + dx, c + h], fill=(120, 128, 136), width=5); d.line([c - h, c + dx, c + h, c + dx], fill=(120, 128, 136), width=5)
    rng = np.random.default_rng(8)
    for _ in range(40):
        a = rng.uniform(0, 6.3); rr = r * 0.7 * math.sqrt(rng.uniform(0, 1)); s = rng.uniform(6, 13)
        x, y = c + rr * math.cos(a), c + rr * math.sin(a)
        d.ellipse([x - s, y - s, x + s, y + s], fill=tuple(int(v) for v in rng.choice([(184, 138, 74), (138, 106, 58), (210, 176, 122)])))
    ov.paste(img, im, cx, cy, scale=ov.pop(u, 0.2))

def S9(tv):
    """3 · Le petit filtre à l'entrée du pommeau : plein de sable, on le rince."""
    tfi = K("filtre"); ts = K("sable")
    M_TOP = ch(T(*HAND), Ry(-PI / 2))                 # pommeau de profil : le col part vers la droite
    pull = ease(at(tv, tfi, tfi + 0.8))
    fM = ch(T(HAND[0] + 0.13 + 0.14 * pull, HAND[1] + 0.06, HAND[2]), Rx(PI / 2), S(1.6))
    items = scene(tv=tv, hM=M_TOP, tartre=0.0, attached=False, head_on=False, liquid=1.0, extra=[(filt(), fM)])
    cam = cam_lerp(((-0.78, 1.32, 0.35), (-0.78, 1.14, -0.6), 44), ((-0.78, 1.3, 0.25), (-0.78, 1.14, -0.6), 42), at(tv, T_TROIS, T_SEM))
    def post(img, cam):
        ov.paste(img, ov.pill("3 · LE PETIT FILTRE", 64, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_TROIS))
        tp = K("pommeau", 3)
        if tp - 0.3 <= tv < ts - 0.3: bubble(img, W / 2, 1480, "À L'ENTRÉE DU POMMEAU", DARK, ov.pop(tv - tp + 0.3), 54)
        if tv >= ts - 0.3:
            filter_inset(img, tv - ts + 0.3, W / 2, 1450, 150)
            ov.paste(img, ov.pill("PLEIN DE SABLE : ON RINCE", 50, HOT), W / 2, 1680, scale=ov.pop(tv - ts))
    return items, cam, env_bath(), post

def S10(tv):
    """Preuve + entretien : la douche coule droit ; un coup de pouce chaque semaine."""
    items = scene(tv=tv, hM=M_WALL, tartre=0.0, extra=spray(tv, T_SEM, M_WALL, 0.0, speed=1.4, crooked=0.02))
    cam = cam_lerp(((0.4, 1.3, 1.5), (0.9, 1.3, ZB + 0.35), 54), ((0.45, 1.35, 1.25), (0.9, 1.4, ZB + 0.35), 52), at(tv, T_SEM, T_CTA))
    def post(img, cam):
        ov.paste(img, ov.text_img("ÇA COULE DROIT !", 100, ov.YEL), W / 2, 330, scale=ov.pop(tv - T_SEM, 0.2))
        bubble(img, W / 2, 1480, "CHAQUE SEMAINE : UN COUP DE POUCE", GRN, ov.pop(tv - T_SEM - 0.3), 46)
    return items, cam, env_bath(), post

def S11(tv):
    up = 0.3 + 2.1 * at(tv, T_CTA - 0.4, T_CTA)
    items = scene(rog_kw=dict(pos=ROG, yaw=face(ROG, CAMP, 0.0), armR=(up, 0.1), armL=(up, 0.1), brow=0.2,
                              mouth=max(talk(tv), 0.3) if tv < VEND else 0.5, blush=1.0), tv=tv, hM=M_WALL, tartre=0.0,
                  extra=spray(tv, T_CTA, M_WALL, 0.0, speed=1.4, crooked=0.02))
    cam = cam_lerp(CAM_WIDE, ((0.25, 1.5, 3.1), (0.15, 1.15, -0.5), 52), at(tv, T_CTA, VEND + TAIL))
    def post(img, cam):
        ov.tint(img, (255, 160, 70), 0.04)
    return items, cam, env_bath(), post

SHOTS = [(T_IL, S1), (T_REG, S2), (T_UN, S3), (T_PL, S4), (T_Q, S5), (T_DEUX, S6), (T_RIN, S7), (T_TROIS, S8), (T_SEM, S9), (T_CTA, S10), (99, S11)]

def sfx(P):
    P(aud.hiss(T_IL + 0.3), 0.0, 0.35); P(aud.beep(0.12, 700), K("Erreur"), 0.5)
    P(aud.pop(), K("calcaire"), 0.5); P(aud.ding(), K("zéro"), 0.6); P(aud.ding(), K("Trois"), 0.5); P(aud.pop(), K("troisième"), 0.4)
    P(aud.pop(), K("moitié"), 0.5)
    P(aud.pop(), T_UN, 0.5); P(aud.creak(0.6), K("dévisses"), 0.3); P(aud.tick(), K("dévisses") + 0.4, 0.4); P(aud.pop(), K("force"), 0.4)
    P(aud.pop(), T_PL, 0.5); P(aud.plink(), T_PL + 0.9, 0.6); P(aud.pop(), K("bol"), 0.4); P(aud.hiss(1.0), K("vinaigre"), 0.2); P(aud.ding(), K("heure"), 0.6)
    P(aud.beep(0.12, 400), K("métal"), 0.4)
    P(aud.pop(), T_Q, 0.5); P(aud.pop(), T_Q + 0.8, 0.4); P(aud.pop(), T_Q + 0.95, 0.4); P(aud.pop(), K("Écris-le"), 0.4)
    P(aud.pop(), T_DEUX, 0.5); P(aud.crackle(1.2), K("frottes"), 0.25); P(aud.crackle(1.0), K("brosse"), 0.25); P(aud.ding(), K("calcaire", 2), 0.6)
    P(aud.pop(), T_RIN, 0.5); P(aud.clunk(0.3, 300), K("revisses") + 0.3, 0.5)
    P(aud.pop(), T_TROIS, 0.5); P(aud.tick(), K("filtre"), 0.5); P(aud.pop(), K("sable"), 0.5)
    P(aud.hiss(T_CTA - T_SEM + 2.0), T_SEM, 0.3); P(aud.ding(), T_SEM, 0.6)
    P(aud.pop(), T_CTA, 0.5); P(aud.pop(), T_CTA + 0.3, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_douche')
