"""Épisode : « Ta télé est éteinte ? Faux, elle consomme encore ! » — la veille : jusqu'à 15 % de la consommation d'électricité,
une centaine d'euros par an (ADEME) ; 1 · repérer les voyants le soir, lumière éteinte (télé, box, console, enceinte, chargeurs,
horloge du micro-ondes) ; 2 · multiprise à interrupteur (télé + console + barre de son) : un clic, tout est vraiment coupé ;
3 · la box tourne jour et nuit : l'éteindre en vacances ; jamais le frigo ni le congélateur ; garder la box si téléphone fixe ou alarme.
Sources : ADEME (guide « Réduire sa facture d'électricité », 50 trucs et astuces), Que Choisir, Engie, TotalEnergies, Selectra."""
from epcore import *
from set_tv import tv_corner, screen_on, leds, strip, env_tv, LEDS, STRIP, ZW, TV_Y
from w_veille import WORDS, VEND, M
from kit import make_K, make_talk, face, card

OFF, TAIL = 0.3, 3.0
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("quinze", "pour", "cent"), "15 %"), (("Trois", "gestes,"), "3 GESTES,"), (("Une", "centaine"), "UNE CENTAINE")]
HL = {"TÉLÉ", "ÉTEINTE ?", "FAUX,", "CONSOMME", "ENCORE !", "MAISON", "VEILLE,", "15 %", "FACTURE", "UNE CENTAINE", "D'EUROS", "AN,",
      "3 GESTES,", "PERSONNE", "VOYANTS.", "TOUR.", "ROUGE,", "L'ARGENT", "FILE.", "MALIN", "MULTIPRISE", "INTERRUPTEUR.", "CLIC,",
      "COUPÉ.", "VEILLE ?", "ÉCRIS-LE", "PÉPITE", "BOX", "INTERNET.", "NUIT,", "VACANCES,", "ÉTEINDRE.", "JAMAIS", "FRIGO,",
      "CONGÉLATEUR.", "ALARME", "COMMENTAIRE !"}
SUBS = build_subs(WORDS, MERGE)

T_FAUX = K("Faux"); T_MAISON = K("Et"); T_15 = K("quinze"); T_CENT = K("centaine"); T_TROIS = K("Trois"); T_P1 = K("Premier")
T_SOIR = K("soir"); T_TELE = K("Télé"); T_ARG = K("l'argent"); T_P2 = K("Deuxième"); T_MULTI = K("multiprise"); T_CLIC = K("clic")
T_Q = K("Alors"); T_P3 = K("Troisième"); T_NUIT = K("nuit"); T_VAC = K("vacances"); T_ATT = K("Attention"); T_FRIGO = K("frigo")
T_GARDE = K("garde"); T_CTA = K("Alors", 2)
HOOK = ("TA TÉLÉ EST ÉTEINTE ?", "ELLE CONSOMME ENCORE", T_MAISON)
CTA = ("1 · JE COUPE TOUT", "OU 2 · TOUT EN VEILLE ?", T_CTA)

BLUE = (40, 120, 230); HOT = (232, 64, 52); DARK = (30, 30, 40); GRN = (40, 160, 80)
ROG = (-0.55, 0, -0.9); CAMP = (-0.45, 1.45, 2.4)
NAMES = [("Télé", 'tv', "TÉLÉ"), ("box", 'box', "BOX"), ("console", 'console', "CONSOLE"), ("enceinte", 'enceinte', "ENCEINTE"),
         ("chargeurs", 'chargeur', "CHARGEURS"), ("micro-ondes", None, "MICRO-ONDES")]

def base(night=0.0, on=1.0, sw=True, rog_kw=None, blink=None, which=None, scr=0.0):
    items = list(tv_corner()) + leds(on, which, blink) + strip(sw) + screen_on(scr)
    if rog_kw is not None: items += rog(**rog_kw)[0]
    return items

def dark(img, n):
    if n > 0.02: ov.tint(img, (8, 12, 40), 0.45 * n)

def glows(img, cam, tv, which=None, amt=1.0):
    if amt <= 0.02: return
    for k, p in LEDS.items():
        if which is not None and k not in which: continue
        x, y = proj(cam, p); ov.glow(img, x, y, 56, (255, 40, 40), (0.8 + 0.2 * math.sin(tv * 5 + x)) * amt)

def rpose(tv, **kw):
    d = dict(pos=ROG, yaw=face(ROG, CAMP, 0.1), armL=(0.2, 0.1), armR=(0.2, 0.1), brow=0.2, mouth=talk(tv), t=tv); d.update(kw); return d

# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : télé éteinte, voyant rouge, zoom ; « Faux ! »."""
    items = base(0.55, which={'tv'})
    cam = cam_lerp(((0.1, 1.1, 0.4), (0.15, 0.85, ZW), 50), ((0.35, 0.8, -1.4), (0.45, 0.6, ZW), 50), at(tv, 0, T_MAISON))
    def post(img, cam):
        dark(img, 0.55); glows(img, cam, tv, {'tv'}, 1.0)
        if tv >= T_FAUX - 0.1:
            ov.paste(img, ov.cross_icon(100), W / 2, 1480, scale=ov.pop(tv - T_FAUX + 0.1, 0.2))
            ov.paste(img, ov.pill("LE VOYANT ROUGE = ÇA CONSOMME", 46, HOT), W / 2, 1660, scale=ov.pop(tv - T_FAUX - 0.3))
    return items, cam, env_tv(0.55), post

def S2(tv):
    """Toute la maison : plan large de nuit, tous les voyants ; 15 %, ~100 €/an."""
    items = base(0.7)
    cam = cam_lerp(((0.2, 1.5, 1.4), (0.0, 0.55, ZW), 56), ((0.1, 1.4, 0.9), (0.0, 0.55, ZW), 54), at(tv, T_MAISON, T_TROIS))
    def post(img, cam):
        dark(img, 0.7); glows(img, cam, tv)
        if tv >= T_15 - 0.2: ov.paste(img, ov.pill("JUSQU'À 15 % DE TA FACTURE", 54, HOT), W / 2, 330, scale=ov.pop(tv - T_15 + 0.2))
        if tv >= T_CENT - 0.2:
            ov.paste(img, ov.text_img("≈ 100 € / AN", 120, ov.YEL), W / 2, 1480, scale=ov.pop(tv - T_CENT + 0.2, 0.2))
            ov.paste(img, ov.pill("SOURCE : ADEME", 40, DARK), W / 2, 1620, scale=ov.pop(tv - T_CENT))
    return items, cam, env_tv(0.7), post

def S3(tv):
    point = tv >= T_TROIS + 0.6
    items = base(0.0, rog_kw=rpose(tv, armR=(0.3, 0.9) if point else (0.2, 0.1), elbowR=1.5 if point else 0.0, brow=0.3))
    cam = cam_lerp((CAMP, (-0.45, 1.0, -1.6), 50), ((-0.45, 1.45, 2.0), (-0.45, 1.05, -1.6), 48), at(tv, T_TROIS, T_P1))
    def post(img, cam):
        ov.paste(img, ov.text_img("3 GESTES", 130, ov.YEL), W / 2, 330, scale=ov.pop(tv - T_TROIS, 0.2))
        td = K("troisième")
        if tv >= td - 0.2: ov.paste(img, ov.pill("LE 3e : PRESQUE PERSONNE N'Y PENSE", 46, HOT), W / 2, 1500, scale=ov.pop(tv - td + 0.2))
    return items, cam, env_tv(0.0), post

def S4(tv):
    """1 · Repère les voyants : lumière éteinte, on fait le tour ; chaque appareil cité est entouré."""
    night = at(tv, T_SOIR - 0.2, T_SOIR + 0.5)
    items = base(0.8 * night, on=1.0)
    cam = cam_lerp(((-0.9, 1.2, 0.3), (-0.6, 0.5, ZW), 52), ((0.9, 1.2, 0.3), (0.6, 0.5, ZW), 52), ease(at(tv, T_TELE - 0.5, T_ARG)))
    def post(img, cam):
        dark(img, 0.8 * night); glows(img, cam, tv, None, night)
        ov.paste(img, ov.pill("1 · REPÈRE LES VOYANTS", 60, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_P1))
        for k, (wd, key, lab) in enumerate(NAMES):
            try: t0 = K(wd.rstrip(','))
            except KeyError: continue
            if tv < t0 - 0.1 or tv >= T_ARG: continue
            if key is not None:
                x, y = proj(cam, LEDS[key]); ov.ring(img, x, y, 70, 70, at(tv, t0 - 0.1, t0 + 0.2), ov.YEL, 8)
            ov.paste(img, ov.pill(lab, 50, DARK), W / 2, 1480 + 0 * k, scale=ov.pop(tv - t0 + 0.1))
        if tv >= T_ARG - 0.2: ov.paste(img, ov.pill("CHAQUE VOYANT = DE L'ARGENT QUI FILE", 44, HOT), W / 2, 1500, scale=ov.pop(tv - T_ARG + 0.2))
    return items, cam, env_tv(0.8 * night), post

def S5(tv):
    """2 · Multiprise à interrupteur : un clic, tout est coupé (preuve : les voyants s'éteignent)."""
    off = tv >= T_CLIC + 0.1
    items = base(0.6, on=0.0 if off else 1.0, sw=not off, which={'tv', 'console', 'barre'})
    cam = cam_lerp(((0.6, 0.95, 0.5), (0.35, -0.25, ZW + 0.6), 52), ((0.55, 0.85, 0.25), (0.35, -0.3, ZW + 0.65), 50), at(tv, T_P2, T_Q))
    def post(img, cam):
        dark(img, 0.6)
        ov.paste(img, ov.pill("2 · MULTIPRISE À INTERRUPTEUR", 54, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_P2))
        if not off: glows(img, cam, tv, {'tv', 'console', 'barre'})
        x, y = proj(cam, (STRIP[0] + 0.19, 0.08, STRIP[2]))
        if tv >= T_MULTI: ov.ring(img, x, y, 60, 60, at(tv, T_MULTI, T_MULTI + 0.4), ov.YEL, 8)
        if tv >= K("branches") - 0.1 and not off: ov.paste(img, ov.pill("TÉLÉ + CONSOLE + BARRE DE SON", 46, DARK), W / 2, 1520, scale=ov.pop(tv - K("branches") + 0.1))
        if off:
            ov.paste(img, ov.pill("CLIC : TOUT EST COUPÉ", 58, GRN), W / 2, 1520, scale=ov.pop(tv - T_CLIC - 0.1))
            ov.paste(img, ov.check_icon(70), W / 2, 1680, scale=ov.pop(tv - T_CLIC - 0.3))
    return items, cam, env_tv(0.6), post

def S6(tv):
    items = base(0.0, rog_kw=rpose(tv, armR=(0.3, 0.9), elbowR=1.5, brow=0.3))
    cam = cam_lerp(((-0.4, 1.45, 2.4), (-0.4, 1.1, -1.6), 48), ((-0.4, 1.45, 2.0), (-0.4, 1.15, -1.6), 46), at(tv, T_Q, T_P3))
    def post(img, cam):
        ov.paste(img, ov.pill("ET TOI, LE SOIR ?", 60, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_Q))
        card(img, [("1 · JE COUPE TOUT", "", GRN), ("2 · TOUT RESTE EN VEILLE", "", HOT)], at(tv, T_Q + 0.5, T_Q + 1.6), 540, 1440, 900, None, hl=None, fs=50)
        te = K("Écris-le")
        if tv >= te - 0.2: ov.paste(img, ov.pill("ÉCRIS 1 OU 2 EN COMMENTAIRE", 46, DARK), W / 2, 1680, scale=ov.pop(tv - te + 0.2))
    return items, cam, env_tv(0.0), post

def S7(tv):
    """3 · La box internet : jour et nuit ; en vacances, on l'éteint."""
    off = tv >= T_VAC + 0.6
    items = base(0.3, on=1.0, which=set() if off else {'box'}, blink=None if off else tv)
    cam = cam_lerp(((-0.3, 1.05, -0.95), (-0.62, 0.28, ZW + 0.26), 50), ((-0.35, 1.0, -1.15), (-0.62, 0.26, ZW + 0.26), 48), at(tv, T_P3, T_ATT))
    def post(img, cam):
        ov.paste(img, ov.pill("3 · LA BOX INTERNET", 60, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_P3))
        if tv >= T_NUIT - 0.4 and tv < T_VAC: ov.paste(img, ov.pill("24 H / 24 · MÊME SANS PERSONNE", 48, HOT), W / 2, 1500, scale=ov.pop(tv - T_NUIT + 0.4))
        if tv >= T_VAC - 0.1:
            ov.paste(img, ov.pill("EN VACANCES : ÉTEINS-LA", 56, GRN), W / 2, 1500, scale=ov.pop(tv - T_VAC + 0.1))
            if off: ov.paste(img, ov.check_icon(70), W / 2, 1660, scale=ov.pop(tv - T_VAC - 0.6))
    return items, cam, env_tv(0.3), post

def S8(tv):
    """Attention : jamais le frigo ni le congélateur ; box gardée si téléphone fixe ou alarme."""
    items = base(0.0)
    cam = cam_lerp(((0.4, 1.4, 1.2), (0.0, 0.7, ZW), 52), ((0.3, 1.35, 0.9), (0.0, 0.7, ZW), 50), at(tv, T_ATT, T_CTA))
    def post(img, cam):
        ov.tint(img, (0, 0, 0), 0.25)
        ov.paste(img, ov.pill("ATTENTION", 64, HOT), W / 2, 300, scale=ov.pop(tv - T_ATT))
        if tv >= T_FRIGO - 0.3:
            card(img, [("FRIGO", "JAMAIS", HOT), ("CONGÉLATEUR", "JAMAIS", HOT)], at(tv, T_FRIGO - 0.3, T_FRIGO + 1.2), 540, 1380, 820, None, hl=None, fs=52)
        if tv >= T_GARDE - 0.2:
            ov.paste(img, ov.pill("BOX ALLUMÉE SI TÉLÉPHONE FIXE OU ALARME", 40, DARK), W / 2, 1660, scale=ov.pop(tv - T_GARDE + 0.2))
    return items, cam, env_tv(0.0), post

def S9(tv):
    up = 0.3 + 2.1 * at(tv, T_CTA - 0.4, T_CTA)
    items = base(0.0, rog_kw=rpose(tv, armR=(up, 0.1), armL=(up, 0.1), mouth=max(talk(tv), 0.3) if tv < VEND else 0.5, blush=1.0))
    cam = cam_lerp((CAMP, (-0.45, 1.05, -1.6), 50), ((-0.45, 1.45, 2.0), (-0.45, 1.1, -1.6), 48), at(tv, T_CTA, VEND + TAIL))
    def post(img, cam):
        ov.tint(img, (255, 160, 70), 0.06)
    return items, cam, env_tv(0.0), post

SHOTS = [(T_MAISON, S1), (T_TROIS, S2), (T_P1, S3), (T_P2, S4), (T_Q, S5), (T_P3, S6), (T_ATT, S7), (T_CTA, S8), (99, S9)]

def sfx(P):
    P(aud.beep(0.1, 1500), 0.15, 0.3); P(aud.beep(0.25, 300), T_FAUX, 0.5); P(aud.pop(), T_FAUX + 0.3, 0.4)
    P(aud.riser(1.0), T_MAISON, 0.25); P(aud.pop(), T_15, 0.5); P(aud.ding(), T_CENT, 0.5)
    P(aud.ding(), T_TROIS, 0.6); P(aud.pop(), K("troisième"), 0.4)
    P(aud.pop(), T_P1, 0.5); P(aud.clunk(), T_SOIR, 0.4)
    for wd, key, lab in NAMES:
        try: P(aud.pop(), K(wd.rstrip(',')), 0.35)
        except KeyError: pass
    P(aud.beep(0.12, 700), T_ARG, 0.4)
    P(aud.pop(), T_P2, 0.5); P(aud.pop(), T_MULTI, 0.4); P(aud.clunk(0.3), T_CLIC + 0.05, 0.7); P(aud.ding(), T_CLIC + 0.3, 0.5)
    P(aud.pop(), T_Q, 0.5); P(aud.pop(), T_Q + 0.5, 0.4); P(aud.pop(), T_Q + 0.65, 0.4); P(aud.pop(), K("Écris-le"), 0.4)
    P(aud.pop(), T_P3, 0.5); [P(aud.tick(), T_P3 + 0.4 + 0.25 * k, 0.3) for k in range(6)]; P(aud.clunk(), T_VAC + 0.5, 0.5); P(aud.ding(), T_VAC + 0.7, 0.4)
    P(aud.beep(0.15, 500), T_ATT, 0.5); P(aud.pop(), T_FRIGO, 0.4); P(aud.pop(), T_GARDE, 0.4)
    P(aud.pop(), T_CTA, 0.5); P(aud.pop(), T_CTA + 0.3, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_veille')
