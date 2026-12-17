"""Épisode : « Tu rinces tes assiettes avant le lave-vaisselle ? Erreur ! » — 1 · ne pas prérincer, racler les restes à la poubelle
(un lave-vaisselle consomme 10 à 20 L par cycle selon l'ADEME, via Selectra ; un rinçage au robinet peut en consommer autant ;
Que Choisir : le filtre est là pour retenir les saletés) ; 2 · le filtre au fond de la cuve : sortir le panier du bas, dévisser
le filtre, le rincer à l'eau chaude avec une brosse, au moins une fois par mois (Electro Dépôt : chaque semaine ; ADEME via Selectra :
entretien tous les 1 à 2 mois) ; 3 · les bras de lavage : les déclipser, déboucher les trous (cure-dent), rincer, reclipser."""
from epcore import *
from set_cuisine import kitchen, env_kitchen, ZB, SX, SZ, TOP
from set_lv import *
from w_vaisselle import WORDS, VEND, M
from kit import make_K, make_talk, face, card

OFF, TAIL = 0.3, 3.0
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("dix", "à", "vingt", "litres"), "10 À 20 LITRES")]
HL = {"ERREUR !", "DEUX", "FOIS,", "RIEN.", "MACHINE.", "TROIS", "TROISIÈME,", "PREMIER", "RACLES", "10 À 20 LITRES", "ADEME.", "AUTANT.",
      "COMMENTAIRE.", "DEUXIÈME,", "FILTRE,", "RIZ,", "VERRE,", "GRAS.", "CHAUDE,", "1 FOIS PAR MOIS", "MINIMUM.", "BRAS", "PÉPIN",
      "CURE-DENT,", "NICKEL.", "COMMENTAIRE !"}
SUBS = build_subs(WORDS, MERGE)

T_PAY = K("Tu", 2); T_UN = K("Premier"); T_LV = K("Un"); T_Q = K("Allez"); T_DEUX = K("Deuxième"); T_ATT = K("attends")
T_RIN = K("rinces", 4); T_TROIS = K("troisième", 2) - 0.45; T_CTA = K("Alors")
HOOK = ("TU RINCES AVANT ?", "ERREUR !", T_PAY)
CTA = ("ET TOI : 1 · TU RINCES TOUT", "OU 2 · TU RACLES ?", T_CTA)

BLUE = (40, 120, 230); HOT = (232, 64, 52); DARK = (30, 30, 40); GRN = (40, 160, 80)
ROG = (0.15, 0, 0.35); CAMP = (-0.2, 1.5, 3.3)
CAM_WIDE = ((-0.25, 1.6, 3.9), (-0.3, 1.05, -0.5), 54)
TAP = np.array((SX, TOP + 0.31, SZ - 0.05))
CAM_IN = ((DX, 0.95, 0.35), (DX, 0.12, DZC + 0.05), 46)          # plongée sur le fond de cuve

def sub_y(tv):
    return 1300 if (T_UN <= tv < T_Q or T_DEUX <= tv < T_CTA) else 1080

def scene(rog_kw=None, tv=0.0, dopen=0.0, bout=0.0, plates=True, fl=None, arm_a=0.0, arm_on=True, clog=False, extra=()):
    items = list(kitchen(True)) + tub() + door(dopen) + basket(bout, plates)
    if arm_on: items += arm(arm_a, clog=clog)
    items += filter_(**(fl or {}))
    items += list(extra)
    if rog_kw is not None: items += rog(t=tv, **rog_kw)[0]
    return items

def roger_kw(tv, **kw):
    d = dict(pos=ROG, yaw=face(ROG, CAMP, 0.0), armR=(0.3, 0.9), elbowR=1.5, armL=(0.2, 0.1), brow=0.0, mouth=talk(tv))
    d.update(kw); return d

_D = {}
def sdrop():
    if 'd' not in _D: _D['d'] = sphere(0.009, 6, 4, hexc('5BB6F0'), emit=0.35, cast=False)
    return _D['d']

def tap_water(tv, t0, t1, floor=TOP - 0.15):
    return drops(tv, t0, t1, [TAP + np.array((dx, 0, 0)) for dx in (-0.006, 0, 0.006)], 0.012, 3, g=7.0, floor=floor, mesh=sdrop())

def bubble(img, cx, cy, txt, col, scale=1.0, size=92):
    ov.paste(img, ov.pill(txt, size, col), cx, cy, scale=scale)

PLATE_SINK = ch(T(SX, TOP - 0.08, SZ), Rx(-0.5))

# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : l'assiette sous le robinet qui coule."""
    items = scene(tv=tv, extra=[(dirty_plate(), PLATE_SINK)] + tap_water(tv, -1, tv + 1, TOP - 0.1))
    cam = cam_lerp(((SX + 0.15, TOP + 0.45, SZ + 0.55), (SX, TOP + 0.05, SZ), 50), ((SX + 0.12, TOP + 0.4, SZ + 0.45), (SX, TOP + 0.05, SZ), 48), at(tv, 0, T_PAY))
    def post(img, cam):
        te = K("Erreur")
        if tv >= te - 0.1: ov.paste(img, ov.cross_icon(70), W / 2 + 300, 1480, scale=ov.pop(tv - te + 0.1))
    return items, cam, env_kitchen(), post

def S2(tv):
    """« Tu paies l'eau deux fois » ; sale quand même : pas la machine ; 3 gestes + boucle ouverte."""
    te = K("Et"); tr = K("Trois")
    items = scene(rog_kw=roger_kw(tv, brow=-0.2 if tv < te else 0.3), tv=tv)
    cam = cam_lerp(CAM_WIDE, ((-0.25, 1.55, 3.5), (-0.3, 1.05, -0.5), 52), at(tv, T_PAY, T_UN))
    def post(img, cam):
        if tv < te - 0.2:
            ov.paste(img, ov.text_img("€ L'EAU PAYÉE 2 FOIS", 86, ov.YEL), W / 2, 330, scale=ov.pop(tv - T_PAY, 0.2))
        elif tv < tr - 0.2:
            tm = K("machine")
            bubble(img, W / 2, 1480, "VAISSELLE SALE ?", DARK, ov.pop(tv - te + 0.2), 60)
            if tv >= tm - 0.3: bubble(img, W / 2, 1610, "C'EST PAS LA MACHINE", HOT, ov.pop(tv - tm + 0.3), 54)
        else:
            ov.paste(img, ov.text_img("3 GESTES", 130, ov.YEL), W / 2, 330, scale=ov.pop(tv - tr + 0.2, 0.2))
            t3 = K("troisième")
            if tv >= t3 - 0.2: ov.paste(img, ov.pill("LE 3e : PRESQUE PERSONNE", 52, HOT), W / 2, 1480, scale=ov.pop(tv - t3 + 0.2))
    return items, cam, env_kitchen(), post

TRASH = np.array((0.75, 0.0, 0.05))
def S3(tv):
    """1 · On ne rince plus : on racle les restes à la poubelle avec une fourchette."""
    trc = K("racles"); tfo = K("fourchette")
    P = ch(T(TRASH[0] - 0.05, 0.62, TRASH[2]), Rz(0.6))
    a = (tv - trc) * 9
    ex = [(trash(), T(*TRASH)), (dirty_plate(), P)]
    if tv >= trc - 0.3:
        ex.append((fork(), ch(P, T(0.03 * math.sin(a), 0.03, -0.02), Ry(0.4))))
        ex += drops(tv, trc, T_LV, [(TRASH[0] + 0.02, 0.6, TRASH[2] + dz) for dz in (-0.04, 0, 0.04)], 0.18, 5, g=4.0, floor=0.45, mesh=bits())
    items = scene(tv=tv, extra=ex)
    cam = cam_lerp(((0.55, 1.0, 0.75), (0.72, 0.52, TRASH[2]), 50), ((0.5, 0.95, 0.65), (0.72, 0.52, TRASH[2]), 48), at(tv, T_UN, T_LV))
    def post(img, cam):
        ov.paste(img, ov.pill("1 · ON NE RINCE PLUS", 60, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_UN))
        if tv >= trc - 0.2: bubble(img, W / 2, 1480, "ON RACLE À LA POUBELLE", GRN, ov.pop(tv - trc + 0.2), 56)
        if tv >= tfo - 0.2: ov.paste(img, ov.check_icon(60), W / 2 + 430, 1480, scale=ov.pop(tv - tfo + 0.2))
    return items, cam, env_kitchen(), post

def S4(tv):
    """Moment preuve : 10 à 20 L par cycle (ADEME) ; le rinçage au robinet peut en faire autant (deux jauges)."""
    t10 = K("dix"); tr = K("Un", 2); ta = K("autant")
    ex = tap_water(tv, tr, T_Q + 1, TOP - 0.1) if tv >= tr else []
    items = scene(tv=tv, extra=ex + [(dirty_plate(), PLATE_SINK)])
    cam = cam_lerp(((-0.35, 1.25, 1.6), (-0.4, 0.7, -0.6), 52), ((-0.3, 1.25, 1.4), (-0.35, 0.72, -0.6), 50), at(tv, T_LV, T_Q))
    def post(img, cam):
        ov.paste(img, ov.pill("LAVE-VAISSELLE", 56, BLUE), W / 2 - 230, 300, scale=ov.pop(tv - T_LV))
        lv = at(tv, t10, t10 + 1.5)
        ov.gauge(img, 220, 520, 110, 520, 0.75 * lv, " ", f"{int(10 + 10 * lv)} L" if tv >= t10 else "", (70, 160, 240))
        if tv >= tr - 0.2:
            ov.paste(img, ov.pill("ROBINET", 56, HOT), W / 2 + 230, 300, scale=ov.pop(tv - tr + 0.2))
            rv = at(tv, tr, ta + 0.5)
            ov.gauge(img, 750, 520, 110, 520, 0.75 * rv, " ", f"{int(20 * rv)} L", (232, 90, 70))
        if tv >= ta - 0.2: bubble(img, W / 2, 1480, "AUTANT… POUR RIEN", HOT, ov.pop(tv - ta + 0.2), 60)
        ov.paste(img, ov.pill("ADEME : 10 À 20 L PAR CYCLE", 40, DARK), W / 2, 1640, scale=ov.pop(tv - t10))
    return items, cam, env_kitchen(), post

def S5(tv):
    """Question à commenter."""
    items = scene(rog_kw=roger_kw(tv, brow=0.3), tv=tv)
    cam = cam_lerp(CAM_WIDE, ((-0.25, 1.55, 3.5), (-0.3, 1.05, -0.5), 52), at(tv, T_Q, T_DEUX))
    def post(img, cam):
        ov.paste(img, ov.pill("ET TOI, AVANT LA MACHINE ?", 52, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_Q))
        card(img, [("1 · JE RINCE TOUT", "€€", HOT), ("2 · JE RACLE", "OK", GRN)], at(tv, T_Q + 0.8, T_Q + 1.8), 540, 1440, 760, None, fs=56)
        te = K("Écris-le")
        if tv >= te - 0.2: ov.paste(img, ov.pill("ÉCRIS 1 OU 2 EN COMMENTAIRE", 46, DARK), W / 2, 1680, scale=ov.pop(tv - te + 0.2))
    return items, cam, env_kitchen(), post

def S6(tv):
    """2 · Le filtre : porte ouverte, panier sorti, filtre dévissé : plein de restes."""
    tp = K("panier"); td = K("dévisses")
    items = scene(tv=tv, dopen=at(tv, T_DEUX, T_DEUX + 0.8), bout=at(tv, tp - 0.2, tp + 0.6), plates=False,
                  fl=dict(lift=at(tv, td + 0.3, T_ATT), turn=3.0 * ease(at(tv, td, td + 0.8)), dirty=1.0), arm_on=tv < td)
    if tv < tp:
        cam = cam_lerp(((DX + 0.2, 0.9, 1.0), (DX, 0.4, DZC), 50), ((DX + 0.15, 0.95, 0.8), (DX, 0.35, DZC), 48), at(tv, T_DEUX, tp))
    else:
        cam = cam_lerp(((DX + 0.05, 0.75, 0.25), (DX, 0.12, DZC + 0.02), 46), ((DX + 0.04, 0.6, 0.12), (DX, 0.2, DZC + 0.02), 42), at(tv, tp, T_RIN))
    def post(img, cam):
        ov.paste(img, ov.pill("2 · LE FILTRE", 64, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_DEUX))
        tf = K("filtre")
        if tf - 0.2 <= tv < tp - 0.2: bubble(img, W / 2, 1480, "TOUT AU FOND DE LA CUVE", DARK, ov.pop(tv - tf + 0.2), 54)
        if tp - 0.2 <= tv < T_ATT - 0.2: bubble(img, W / 2, 1480, "PANIER DEHORS, ON DÉVISSE", GRN, ov.pop(tv - tp + 0.2), 54)
        if tv >= T_ATT - 0.2:
            x, y = proj(cam, FILT + np.array((0, 0.23, 0)))
            ov.ring(img, x, y, 230, 230, at(tv, T_ATT - 0.2, T_ATT + 0.4), HOT, 14)
            for k, (w, lab) in enumerate((("riz", "RIZ"), ("verre", "VERRE"), ("gras", "GRAS"))):
                tw = K(w)
                if tv >= tw - 0.2: bubble(img, 230 + 310 * k, 1480, lab, HOT, ov.pop(tv - tw + 0.2), 60)
    return items, cam, env_kitchen(), post

def S7(tv):
    """Rinçage du filtre à l'eau chaude + brosse ; 1 fois par mois au minimum."""
    tm = K("mois")
    FM = ch(T(SX, TOP - 0.05, SZ), Rx(0.2))
    a = (tv - T_RIN) * 8
    ex = tap_water(tv, T_RIN, T_TROIS, TOP - 0.05) + [(brush(), ch(T(SX + 0.09 + 0.02 * math.sin(a), TOP + 0.05, SZ + 0.02), Rz(0.5)))]
    ex += smoke(tv, T_RIN, tv, (SX, TOP + 0.05, SZ), 5, 1.2, (0, 0.15, 0.02), 0.03, 0.006, 0.016, hexc('FFFFFF'), hexc('EEF3F6'), 6, emit=0.6)
    items = scene(tv=tv, dopen=1.0, bout=1.0, plates=False, arm_on=False, fl=dict(dirty=1.0 - at(tv, T_RIN + 0.5, tm), at_=FM))
    items += ex
    cam = cam_lerp(((SX + 0.1, TOP + 0.42, SZ + 0.5), (SX, TOP, SZ), 48), ((SX + 0.08, TOP + 0.38, SZ + 0.42), (SX, TOP, SZ), 46), at(tv, T_RIN, T_TROIS))
    def post(img, cam):
        ov.paste(img, ov.pill("2 · ON RINCE LE FILTRE", 58, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_RIN))
        tc = K("chaude")
        if tc - 0.2 <= tv < tm - 0.6: bubble(img, W / 2, 1480, "EAU CHAUDE + BROSSE", GRN, ov.pop(tv - tc + 0.2), 56)
        if tv >= tm - 0.6:
            ov.paste(img, ov.text_img("1 FOIS PAR MOIS", 100, ov.YEL), W / 2, 1480, scale=ov.pop(tv - tm + 0.6, 0.2))
            ov.paste(img, ov.pill("AU MINIMUM", 50, DARK), W / 2, 1620, scale=ov.pop(tv - tm))
    return items, cam, env_kitchen(), post

def S8(tv):
    """3 · Les bras de lavage : on les déclipse, un pépin bouche un trou ; cure-dent ; ça tourne et ça arrose."""
    tdc = K("déclipses"); tpe = K("pépin"); tcd = K("cure-dent"); tn = K("nickel")
    lift = 0.25 * ease(at(tv, tdc, tdc + 0.7))
    spin = (tv - tcd - 1.2) * 9 if tv > tcd + 1.2 else 0.0
    ex = []
    if tcd - 0.2 <= tv < tcd + 1.0:
        ex.append((toothpick(), ch(T(DX + 0.15, ARM_Y + lift + 0.06 - 0.03 * math.sin((tv - tcd) * 12) ** 2, DZC), Rz(0.15))))
    if tv > tcd + 1.2:
        lift = 0.25 * (1 - ease(at(tv, tcd + 0.9, tcd + 1.2)))
    items = scene(tv=tv, dopen=1.0, bout=1.0, plates=False, fl=dict(dirty=0.0), arm_on=False, extra=ex)
    items += arm(spin, y=ARM_Y + lift, clog=tv < tcd + 0.6)
    if tv > tcd + 1.3:
        for k in range(2):
            for sgn in (-1, 1):
                aa = spin + k * 0.0
                p = np.array((DX + sgn * 0.18 * math.cos(aa), ARM_Y + 0.02, DZC - sgn * 0.18 * math.sin(aa)))
                items += drops(tv, tcd + 1.3, tv + 1, [p], 0.03, 11 + k, g=-2.0, floor=-1, mesh=sdrop(), vel=(0, 1.2, 0))[:12]
    cam = cam_lerp(((DX + 0.05, 0.9, 0.2), (DX, ARM_Y + 0.18, DZC + 0.02), 46), ((DX + 0.03, 0.82, 0.1), (DX, ARM_Y + 0.18, DZC + 0.02), 42), at(tv, T_TROIS, T_CTA))
    def post(img, cam):
        ov.paste(img, ov.pill("3 · LES BRAS QUI TOURNENT", 56, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_TROIS))
        if tdc - 0.2 <= tv < tpe - 0.2: bubble(img, W / 2, 1480, "ON DÉCLIPSE, ON REGARDE LES TROUS", DARK, ov.pop(tv - tdc + 0.2), 46)
        if tpe - 0.2 <= tv < tcd - 0.2:
            x, y = proj(cam, (DX + 0.15, ARM_Y + 0.27, DZC))
            ov.ring(img, x, y, 110, 110, at(tv, tpe - 0.2, tpe + 0.4), HOT, 12)
            bubble(img, W / 2, 1480, "UN PÉPIN = PLUS D'EAU EN HAUT", HOT, ov.pop(tv - tpe + 0.2), 48)
        if tcd - 0.2 <= tv < tn - 0.2: bubble(img, W / 2, 1480, "UN CURE-DENT, ET ON RECLIPSE", GRN, ov.pop(tv - tcd + 0.2), 48)
        if tv >= tn - 0.2: ov.paste(img, ov.text_img("VAISSELLE NICKEL !", 100, ov.YEL), W / 2, 1480, scale=ov.pop(tv - tn + 0.2, 0.2))
    return items, cam, env_kitchen(), post

def S9(tv):
    up = 0.3 + 2.1 * at(tv, T_CTA - 0.4, T_CTA)
    items = scene(rog_kw=dict(pos=ROG, yaw=face(ROG, CAMP, 0.0), armR=(up, 0.1), armL=(up, 0.1), brow=0.2,
                              mouth=max(talk(tv), 0.3) if tv < VEND else 0.5, blush=1.0), tv=tv, fl=dict(dirty=0.0))
    cam = cam_lerp(CAM_WIDE, ((-0.25, 1.55, 3.5), (-0.3, 1.05, -0.5), 52), at(tv, T_CTA, VEND + TAIL))
    def post(img, cam):
        ov.tint(img, (255, 160, 70), 0.04)
    return items, cam, env_kitchen(), post

def trash():
    import set_cuisine
    return set_cuisine.trash()

SHOTS = [(T_PAY, S1), (T_UN, S2), (T_LV, S3), (T_Q, S4), (T_DEUX, S5), (T_RIN, S6), (T_TROIS, S7), (T_CTA, S8), (99, S9)]

def sfx(P):
    P(aud.hiss(T_PAY + 0.3), 0.0, 0.3); P(aud.beep(0.12, 700), K("Erreur"), 0.5)
    P(aud.ding(), T_PAY, 0.5); P(aud.pop(), K("Et"), 0.4); P(aud.pop(), K("machine"), 0.4); P(aud.ding(), K("Trois"), 0.5); P(aud.pop(), K("troisième"), 0.4)
    P(aud.pop(), T_UN, 0.5); P(aud.crackle(1.0), K("racles"), 0.3); P(aud.pop(), K("fourchette"), 0.4)
    P(aud.pop(), T_LV, 0.5); P(aud.riser(1.5), K("dix"), 0.25); P(aud.hiss(2.0), K("Un", 2), 0.2); P(aud.pop(), K("autant"), 0.5)
    P(aud.pop(), T_Q, 0.5); P(aud.pop(), T_Q + 0.8, 0.4); P(aud.pop(), T_Q + 0.95, 0.4); P(aud.pop(), K("Écris-le"), 0.4)
    P(aud.pop(), T_DEUX, 0.5); P(aud.creak(0.7), T_DEUX, 0.3); P(aud.whoosh(0.4), K("panier"), 0.4); P(aud.tick(), K("dévisses") + 0.3, 0.5)
    P(aud.ding(), T_ATT, 0.5); P(aud.pop(), K("riz"), 0.4); P(aud.pop(), K("verre"), 0.4); P(aud.pop(), K("gras"), 0.4)
    P(aud.pop(), T_RIN, 0.5); P(aud.hiss(2.5), T_RIN, 0.25); P(aud.ding(), K("mois"), 0.5)
    P(aud.pop(), T_TROIS, 0.5); P(aud.tick(), K("déclipses") + 0.3, 0.5); P(aud.pop(), K("pépin"), 0.4); P(aud.tick(), K("cure-dent") + 0.3, 0.5)
    P(aud.hiss(1.5), K("cure-dent") + 1.3, 0.25); P(aud.ding(), K("nickel"), 0.6)
    P(aud.pop(), T_CTA, 0.5); P(aud.pop(), T_CTA + 0.3, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_vaisselle')
