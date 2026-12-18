"""Épisode : « Ton linge sent le moisi ? Erreur : c'est ta machine » — les mauvaises odeurs viennent de la machine (résidus d'eau,
de lessive et de peluches) : 1 · joint du hublot (soulever le pli, chiffon + eau chaude savonneuse ; l'essuyer après chaque lavage,
Siemens) ; 2 · bac à lessive (le sortir en appuyant sur le taquet, brosse + eau chaude ; Samsung, Spareka) ; 3 · filtre de vidange
derrière la trappe en bas (serpillière + plat, il reste de l'eau ; cheveux, peluches, pièces ; tous les 6 à 8 semaines selon
Electroménager Compare, 5 à 6 fois par an selon Samsung) ; bonus : hublot et bac entrouverts entre deux lavages pour que ça sèche.
Sources : samsung.com (entretien lave-linge), siemens-home.bsh-group.com (joint de porte), electromenager-compare.com, spareka.fr."""
from epcore import *
from set_cuisine import kitchen, sink_doors, siphon, env_kitchen, TOP, WM_X
from w_odeur import WORDS, VEND, M
from kit import make_K, make_talk, face, card
from ep_linge import hublot, DRUM
from PIL import ImageDraw

OFF, TAIL = 0.3, 3.0
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("trois", "endroits"), "3 ENDROITS"), (("deux", "mois"), "2 MOIS")]
HL = {"MOISI ?", "ERREUR", "MACHINE.", "3 ENDROITS", "TROISIÈME,", "PERSONNE", "JOINT", "HUBLOT.", "SURPRISE.", "NOIR.", "UN,", "FERMÉ,",
      "DEUX,", "OUVERT ?", "ÉCRIS-LE.", "BAC", "LESSIVE.", "TAQUET,", "BROSSE", "RECOINS.", "MALIN", "FILTRE", "VIDANGE.", "TRAPPE,",
      "ATTENDS !", "SERPILLIÈRE", "PLAT,", "CHEVEUX,", "PELUCHES,", "PIÈCES", "2 MOIS", "PARFAIT.", "BONUS", "BONUS :", "ENTROUVERTS", "SÈCHE."}
SUBS = build_subs(WORDS, MERGE)

T_ERR = K("Erreur"); T_TROIS = K("Trois"); T_P1 = K("Premier"); T_SOUL = K("soulèves"); T_SUR = K("surprise"); T_CHIF = K("chiffon")
T_Q = K("Et", 1); T_P2 = K("Deuxième"); T_TIRE = K("tires"); T_BROS = K("brosse"); T_P3 = K("Troisième"); T_TRAP = K("trappe")
T_ATT = K("Attends"); T_DEV = K("dévisses"); T_RINC = K("rinces"); T_MOIS = K("mois"); T_BON = K("Bonus"); T_CTA = K("Alors")
HOOK = ("TON LINGE SENT LE MOISI ?", "ERREUR : C'EST LA MACHINE", T_TROIS)
CTA = ("TON HUBLOT : 1 · FERMÉ", "OU 2 · OUVERT ?", T_CTA)

BLUE = (40, 120, 230); HOT = (232, 64, 52); DARK = (30, 30, 40); GRN = (40, 160, 80); STINK = (120, 170, 60)
ROG = (1.25, 0, 0.15); CAMP = (1.4, 1.6, 2.9)
CAM_WM = ((WM_X - 0.45, 1.0, 1.45), (WM_X, 0.5, -0.4), 46)
CAM_WM2 = ((WM_X - 0.3, 0.9, 1.15), (WM_X, 0.48, -0.4), 44)
CAM_WIDE = ((1.4, 1.6, 2.9), (1.6, 0.9, -0.5), 56)
CAM_LOW = ((WM_X - 0.25, 0.55, 1.05), (WM_X, 0.28, -0.4), 46)
DRAWER = np.array((WM_X - 0.17, 0.77, -0.40))      # bac à lessive : en haut à gauche de la façade
TRAP = np.array((WM_X + 0.19, 0.08, -0.40))         # trappe du filtre : en bas à droite

def sub_y(tv):
    if T_P3 <= tv < T_BON: return 900
    return 1180 if (T_P1 <= tv < T_Q or T_P2 <= tv < T_P3) else 1080

def base(extra=()):
    return list(kitchen()) + sink_doors(0.0) + siphon(0.0, 0.0) + list(extra)

def stink(img, cam, tv, amt, src=DRUM):
    """Trois volutes vertes qui montent du hublot (l'odeur)."""
    if amt <= 0.02: return
    x0, y0 = proj(cam, src)
    lay = Image.new('RGBA', img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    for k in range(3):
        ph = (tv * 0.7 + k / 3) % 1.0; xb = x0 + (k - 1) * 80
        pts = [(xb + 34 * math.sin(6 * s + tv * 3 + k), y0 - 60 - 380 * (ph * 0.5 + s * 0.6)) for s in np.linspace(0, 1, 18)]
        a = int(230 * amt * (1 - ph))
        d.line(pts, fill=STINK + (a,), width=22, joint='curve')
    img.alpha_composite(lay)

def disc(size):
    m = Image.new('L', (size, size), 0); ImageDraw.Draw(m).ellipse([0, 0, size - 1, size - 1], fill=255); return m

def gasket_inset(img, u, dirt, wipe, cx=540, cy=1480, R=250):
    """Loupe sur le pli du joint : caoutchouc gris, eau sale, peluches, points noirs ; le chiffon passe et nettoie."""
    if u <= 0: return
    s = 2 * R; im = Image.new('RGBA', (s, s), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rectangle([0, 0, s, s], fill=(215, 218, 222, 255))
    d.ellipse([-s * 0.6, s * 0.38, s * 1.6, s * 1.7], fill=(70, 74, 80, 255))           # creux du pli
    d.ellipse([-s * 0.5, s * 0.48, s * 1.5, s * 1.7], fill=(150, 154, 160, 255))        # lèvre du joint
    rng = np.random.default_rng(11)
    if dirt > 0:
        a = int(255 * dirt)
        d.ellipse([s * 0.1, s * 0.42, s * 0.9, s * 0.56], fill=(110, 105, 70, int(a * 0.8)))          # eau sale
        for k in range(26):
            x, y = rng.uniform(0.08, 0.92) * s, rng.uniform(0.36, 0.62) * s; r = rng.uniform(6, 18)
            d.ellipse([x - r, y - r, x + r, y + r], fill=(25, 28, 25, a))                              # points noirs
        for k in range(7):
            x, y = rng.uniform(0.15, 0.85) * s, rng.uniform(0.40, 0.55) * s
            d.line([(x, y), (x + 40, y - 12), (x + 70, y + 6)], fill=(170, 160, 200, a), width=9)       # peluches
    if 0 < wipe < 1:
        x = (wipe * 1.3 - 0.15) * s
        d.rounded_rectangle([x - 90, s * 0.30, x + 90, s * 0.66], 30, fill=(70, 150, 230, 255), outline=(0, 0, 0, 255), width=5)
    out = Image.new('RGBA', (s, s), (0, 0, 0, 0)); out.paste(im, (0, 0), disc(s))
    ImageDraw.Draw(out).ellipse([2, 2, s - 3, s - 3], outline=(0, 0, 0, 255), width=10)
    ov.paste(img, out, cx, cy, scale=ov.pop(u, 0.2))

def drawer_2d(img, cam, slide, goo, brush_u=0.0):
    """Bac à lessive dessiné en 2D devant la façade : il sort (slide), traces de lessive (goo), brosse qui frotte."""
    x, y = proj(cam, DRAWER); ex, _ = proj(cam, DRAWER + np.array((0.12, 0, 0))); u = (ex - x) / 0.12   # pixels par mètre
    w, h = 0.22 * u, 0.07 * u; out = slide * 0.28 * u
    lay = Image.new('RGBA', img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    bx0, by0 = x - w / 2, y - h / 2 + out * 0.35
    d.rectangle([bx0 - out * 0.1, by0, bx0 + w - out * 0.1, by0 + h + out * 0.5], fill=(240, 240, 238, 255), outline=(60, 60, 60, 255), width=4)
    if slide > 0.3:
        bot = by0 + h + out * 0.5
        for k in range(3):
            cx0 = bx0 + w * (0.05 + 0.32 * k) - out * 0.1
            d.rectangle([cx0, by0 + h * 0.6, cx0 + w * 0.28, bot - 6], fill=(205, 208, 212, 255), outline=(90, 90, 90, 255), width=3)
            if goo > 0:
                d.rectangle([cx0 + 4, bot - 6 - (bot - by0) * 0.3, cx0 + w * 0.28 - 4, bot - 6], fill=(70, 95, 120, int(255 * goo)))
                d.ellipse([cx0 + 6, by0 + h * 0.8, cx0 + 26, by0 + h * 0.8 + 20], fill=(20, 25, 20, int(255 * goo)))
    if 0 < brush_u < 1:
        bx = bx0 + w * (0.1 + 0.8 * (0.5 + 0.5 * math.sin(brush_u * 30)))
        d.rounded_rectangle([bx - 18, by0 - 140, bx + 18, by0 + h * 0.9], 14, fill=(240, 90, 60, 255), outline=(0, 0, 0, 255), width=4)
    img.alpha_composite(lay)

def trap_2d(img, cam, open_, water, plate):
    """Trappe du filtre en bas à droite, serpillière + plat devant, eau qui coule dans le plat."""
    x, y = proj(cam, TRAP); ex, _ = proj(cam, TRAP + np.array((0.1, 0, 0))); u = (ex - x) / 0.1
    s = 0.13 * u
    lay = Image.new('RGBA', img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    if plate > 0:
        py = y + s * 0.9 + (1 - plate) * 200
        d.rectangle([x - 2.2 * s, py - 0.10 * s, x + 2.2 * s, py + 0.35 * s], fill=(80, 140, 200, int(255 * plate)))          # serpillière
        d.ellipse([x - 1.2 * s, py - 0.25 * s, x + 1.2 * s, py + 0.25 * s], fill=(245, 245, 245, int(255 * plate)), outline=(40, 40, 40, int(255 * plate)), width=4)
        if water > 0:
            d.ellipse([x - 1.0 * s * water, py - 0.18 * s * water, x + 1.0 * s * water, py + 0.18 * s * water], fill=(150, 150, 110, 230))
    d.rectangle([x - s / 2, y - s / 2, x + s / 2, y + s / 2], fill=(60, 60, 64, 255))
    if open_ < 1:
        k = 1 - open_
        d.rectangle([x - s / 2, y - s / 2, x + s / 2, y - s / 2 + s * k], fill=(232, 232, 230, 255), outline=(70, 70, 70, 255), width=3)
    else:
        d.ellipse([x - s * 0.3, y - s * 0.3, x + s * 0.3, y + s * 0.3], fill=(225, 225, 225, 255), outline=(30, 30, 30, 255), width=4)
        d.line([(x - s * 0.22, y), (x + s * 0.22, y)], fill=(30, 30, 30, 255), width=6)
    if 0 < water < 1 and open_ >= 1:
        d.line([(x, y + s * 0.3), (x + 4, y + s * 0.9)], fill=(150, 150, 110, 230), width=10)
    img.alpha_composite(lay)

def filter_inset(img, u, dirt, cx=540, cy=1470, R=240):
    """Loupe sur le filtre dévissé : cylindre blanc ajouré, cheveux, peluches, pièce ; propre après rinçage."""
    if u <= 0: return
    s = 2 * R; im = Image.new('RGBA', (s, s), (40, 60, 80, 255)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([s * 0.15, s * 0.35, s * 0.85, s * 0.65], 40, fill=(236, 236, 232, 255), outline=(60, 60, 60, 255), width=6)
    for k in range(6): d.rectangle([s * (0.22 + 0.1 * k), s * 0.40, s * (0.27 + 0.1 * k), s * 0.60], fill=(170, 170, 170, 255))
    d.rounded_rectangle([s * 0.80, s * 0.30, s * 0.92, s * 0.70], 16, fill=(200, 200, 200, 255), outline=(60, 60, 60, 255), width=6)
    if dirt > 0:
        a = int(255 * dirt); rng = np.random.default_rng(3)
        for k in range(14):
            x0 = rng.uniform(0.18, 0.75) * s; y0 = rng.uniform(0.33, 0.66) * s
            d.line([(x0, y0), (x0 + 60, y0 + rng.uniform(-30, 30)), (x0 + 120, y0 + rng.uniform(-30, 30))], fill=(50, 35, 25, a), width=4)
        for k in range(5):
            x0 = rng.uniform(0.2, 0.7) * s; y0 = rng.uniform(0.36, 0.6) * s
            d.ellipse([x0, y0, x0 + 50, y0 + 34], fill=(190, 180, 205, a))
        d.ellipse([s * 0.42, s * 0.52, s * 0.54, s * 0.64], fill=(212, 170, 70, a), outline=(120, 90, 30, a), width=4)
    out = Image.new('RGBA', (s, s), (0, 0, 0, 0)); out.paste(im, (0, 0), disc(s))
    ImageDraw.Draw(out).ellipse([2, 2, s - 3, s - 3], outline=(0, 0, 0, 255), width=10)
    ov.paste(img, out, cx, cy, scale=ov.pop(u, 0.2))

# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : le hublot qui tourne, l'odeur verte qui monte, croix rouge sur « Erreur »."""
    items = base()
    cam = cam_lerp(CAM_WM, CAM_WM2, at(tv, 0, T_TROIS))
    def post(img, cam):
        hublot(img, cam, 0.7, tv)
        stink(img, cam, tv, 1.0)
        if tv >= T_ERR - 0.1:
            ov.paste(img, ov.pill("PAS LA LESSIVE", 58, HOT), W / 2, 1480, scale=ov.pop(tv - T_ERR + 0.1))
            ov.paste(img, ov.cross_icon(70), W / 2 + 330, 1480, scale=ov.pop(tv - T_ERR))
    return items, cam, env_kitchen(), post

def S2(tv):
    point = tv >= T_TROIS + 1.0
    items = base() + rog(pos=ROG, yaw=face(ROG, CAMP, -0.3), armR=(0.3, 0.9) if point else (2.6, 0.2), elbowR=1.5 if point else 0.0,
                         armL=(0.2, 0.1), brow=0.2, mouth=talk(tv), t=tv)[0]
    cam = cam_lerp(((1.25, 1.45, 2.9), (1.35, 0.95, -0.4), 56), ((1.35, 1.5, 3.0), (1.5, 0.95, -0.4), 56), at(tv, T_TROIS, T_P1))
    def post(img, cam):
        hublot(img, cam, 0.7, tv); stink(img, cam, tv, 0.6)
        ov.paste(img, ov.text_img("3 ENDROITS", 130, ov.YEL), W / 2, 330, scale=ov.pop(tv - T_TROIS, 0.2))
        tt = K("troisième")
        if tv >= tt - 0.2: ov.paste(img, ov.pill("LE 3e : PRESQUE PERSONNE NE L'OUVRE", 46, HOT), W / 2, 1480, scale=ov.pop(tv - tt + 0.2))
    return items, cam, env_kitchen(), post

def S3(tv):
    """1 · Le joint du hublot : loupe sur le pli sale (moment preuve), le chiffon nettoie."""
    items = base()
    cam = cam_lerp(CAM_WM2, ((WM_X - 0.15, 0.8, 0.95), (WM_X, 0.45, -0.4), 42), at(tv, T_P1, T_Q))
    wipe = at(tv, T_CHIF + 0.2, T_CHIF + 2.6)
    def post(img, cam):
        hublot(img, cam, 0.7, tv * 0.3)
        x, y = proj(cam, DRUM + np.array((0, -0.2, 0.02))); ov.ring(img, x, y, 150, 60, at(tv, T_P1 + 0.3, T_P1 + 0.8), ov.YEL, 10)
        ov.paste(img, ov.pill("1 · LE JOINT DU HUBLOT", 60, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_P1))
        if tv >= T_SOUL - 0.2:
            gasket_inset(img, tv - T_SOUL + 0.2, 1 - wipe, wipe, cy=1540)
            if tv >= T_SUR - 0.1 and tv < T_CHIF: ov.paste(img, ov.pill("EAU SALE · PELUCHES · NOIR", 46, DARK), W / 2, 1830, scale=ov.pop(tv - T_SUR + 0.1))
            if tv >= T_CHIF: ov.paste(img, ov.pill("CHIFFON + EAU CHAUDE SAVONNEUSE", 44, GRN), W / 2, 1830, scale=ov.pop(tv - T_CHIF))
    return items, cam, env_kitchen(), post

def S4(tv):
    """Question à commenter : 1 · fermé, 2 · ouvert."""
    items = base() + rog(pos=ROG, yaw=face(ROG, CAMP, -0.1), armR=(0.3, 0.9), elbowR=1.5, armL=(0.2, 0.1), brow=0.3, mouth=talk(tv), t=tv)[0]
    cam = cam_lerp(((1.3, 1.6, 2.3), (1.4, 1.15, -0.4), 50), ((1.3, 1.6, 2.0), (1.4, 1.2, -0.4), 48), at(tv, T_Q, T_P2))
    def post(img, cam):
        hublot(img, cam, 0.7, 0)
        ov.paste(img, ov.pill("ET TOI, APRÈS LA LESSIVE ?", 58, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_Q))
        card(img, [("1 · HUBLOT", "FERMÉ", HOT), ("2 · HUBLOT", "OUVERT", GRN)], at(tv, T_Q + 0.6, T_Q + 1.6), 540, 1440, 760, None, hl=None, fs=56)
        te = K("Écris-le")
        if tv >= te - 0.2: ov.paste(img, ov.pill("ÉCRIS 1 OU 2 EN COMMENTAIRE", 46, DARK), W / 2, 1680, scale=ov.pop(tv - te + 0.2))
    return items, cam, env_kitchen(), post

def S5(tv):
    """2 · Le bac à lessive : il sort, traces de lessive, la brosse frotte."""
    items = base()
    cam = cam_lerp(((WM_X - 0.22, 1.15, 0.95), (WM_X - 0.17, 0.62, -0.4), 40), ((WM_X - 0.17, 1.1, 0.8), (WM_X - 0.17, 0.6, -0.4), 36), at(tv, T_P2, T_P3))
    slide = ease(at(tv, T_TIRE, T_TIRE + 0.8)); br = at(tv, T_BROS, T_BROS + 2.4)
    def post(img, cam):
        hublot(img, cam, 0.7, 0)
        drawer_2d(img, cam, slide, 1 - br, br)
        ov.paste(img, ov.pill("2 · LE BAC À LESSIVE", 60, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_P2))
        tq = K("taquet")
        if tv >= tq - 0.2 and tv < T_BROS: ov.paste(img, ov.pill("APPUIE SUR LE TAQUET → IL SORT", 46, DARK), W / 2, 1560, scale=ov.pop(tv - tq + 0.2))
        if tv >= T_BROS - 0.1: ov.paste(img, ov.pill("BROSSE À DENTS + EAU CHAUDE", 48, GRN), W / 2, 1560, scale=ov.pop(tv - T_BROS + 0.1))
    return items, cam, env_kitchen(), post

def S6(tv):
    """3 · Le filtre de vidange : trappe en bas, serpillière + plat, eau qui sort, loupe sur le filtre plein puis propre."""
    items = base()
    cam = cam_lerp(((WM_X + 0.05, 0.75, 1.25), (WM_X + 0.12, 0.38, -0.4), 46), ((WM_X + 0.15, 0.6, 1.0), (WM_X + 0.17, 0.33, -0.4), 44), at(tv, T_P3, T_DEV))
    op = at(tv, T_TRAP, T_TRAP + 0.5); plate = at(tv, T_ATT + 0.4, T_ATT + 1.2); water = at(tv, T_DEV, T_DEV + 1.5)
    def post(img, cam):
        hublot(img, cam, 0.7, 0)
        trap_2d(img, cam, op, water, plate)
        if tv >= T_TRAP - 0.2 and tv < T_DEV:
            x, y = proj(cam, TRAP); ov.ring(img, x, y, 110, 110, at(tv, T_TRAP - 0.2, T_TRAP + 0.3), ov.YEL, 10)
        ov.paste(img, ov.pill("3 · LE FILTRE DE VIDANGE", 58, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_P3))
        if tv >= T_ATT - 0.1 and tv < T_DEV:
            ov.paste(img, ov.pill("ATTENTION : IL RESTE DE L'EAU", 48, HOT), W / 2, 1520, scale=ov.pop(tv - T_ATT + 0.1))
            if tv >= T_ATT + 0.6: ov.paste(img, ov.pill("SERPILLIÈRE + PLAT", 48, BLUE), W / 2, 1640, scale=ov.pop(tv - T_ATT - 0.6))
        if tv >= T_DEV + 0.3:
            filter_inset(img, tv - T_DEV - 0.3, 1 - at(tv, T_RINC, T_RINC + 0.6), cy=1500)
            if tv >= T_MOIS - 0.3: ov.paste(img, ov.pill("≈ TOUS LES 2 MOIS", 54, GRN), W / 2, 1800, scale=ov.pop(tv - T_MOIS + 0.3))
    return items, cam, env_kitchen(), post

def S7(tv):
    """Bonus : hublot et bac entrouverts entre deux lavages."""
    items = base() + rog(pos=(1.5, 0, -0.15), yaw=face((1.5, 0, -0.15), CAMP, -0.5), armR=(1.4, 0.3), elbowR=0.2,
                         armL=(0.2, 0.1), brow=0.3, mouth=talk(tv), t=tv)[0]
    cam = cam_lerp(((1.55, 1.4, 2.5), (1.65, 0.95, -0.4), 56), ((1.6, 1.35, 2.3), (1.7, 0.95, -0.4), 54), at(tv, T_BON, T_CTA))
    def post(img, cam):
        hublot(img, cam, 0.0, 0)
        x, y = proj(cam, DRUM); ov.glow(img, x, y, 200, (255, 240, 200), 0.3)
        ov.paste(img, ov.pill("BONUS : ENTROUVERTS", 58, BLUE), W / 2, 300, scale=ov.pop(tv - T_BON))
        te = K("entrouverts")
        if tv >= te - 0.2:
            ov.paste(img, ov.pill("HUBLOT + BAC ENTROUVERTS", 50, GRN), W / 2, 1500, scale=ov.pop(tv - te + 0.2))
            ov.paste(img, ov.check_icon(70), W / 2, 1660, scale=ov.pop(tv - te))
    return items, cam, env_kitchen(), post

def S8(tv):
    up = 0.3 + 2.1 * at(tv, T_CTA - 0.4, T_CTA)
    items = base() + rog(pos=ROG, yaw=face(ROG, CAMP, -0.1), armR=(up, 0.1), armL=(up, 0.1), brow=0.2,
                         mouth=max(talk(tv), 0.3) if tv < VEND else 0.5, blush=1.0, t=tv)[0]
    cam = cam_lerp(CAM_WIDE, ((1.4, 1.6, 2.5), (1.5, 1.2, -0.4), 54), at(tv, T_CTA, VEND + TAIL))
    def post(img, cam):
        hublot(img, cam, 0.7, tv * 0.3)
        ov.tint(img, (255, 160, 70), 0.04)
    return items, cam, env_kitchen(), post

SHOTS = [(T_TROIS, S1), (T_P1, S2), (T_Q, S3), (T_P2, S4), (T_P3, S5), (T_BON, S6), (T_CTA, S7), (99, S8)]

def sfx(P):
    P(aud.hiss(1.5), 0.1, 0.15); P(aud.beep(0.12, 700), T_ERR, 0.5)
    P(aud.ding(), T_TROIS, 0.6); P(aud.pop(), K("troisième"), 0.4)
    P(aud.pop(), T_P1, 0.5); P(aud.pop(), T_SOUL, 0.4); P(aud.thud(0.3, 110), T_SUR, 0.4); P(aud.hiss(1.2), T_CHIF + 0.2, 0.25); P(aud.ding(), T_CHIF + 2.6, 0.5)
    P(aud.pop(), T_Q, 0.5); P(aud.pop(), T_Q + 0.6, 0.4); P(aud.pop(), T_Q + 0.75, 0.4); P(aud.pop(), K("Écris-le"), 0.4)
    P(aud.pop(), T_P2, 0.5); P(aud.tick(), K("taquet"), 0.6); P(aud.hiss(1.0), T_TIRE, 0.2); P(aud.hiss(2.0), T_BROS, 0.25)
    P(aud.pop(), T_P3, 0.5); P(aud.tick(), T_TRAP, 0.6); P(aud.thud(0.3, 110), T_ATT, 0.5); P(aud.hiss(1.4), T_DEV, 0.3)
    P(aud.ding(), T_RINC + 0.6, 0.5); P(aud.pop(), T_MOIS, 0.4)
    P(aud.pop(), T_BON, 0.5); P(aud.ding(), K("entrouverts"), 0.5)
    P(aud.pop(), T_CTA, 0.5); P(aud.pop(), T_CTA + 0.3, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_odeur')
