"""Épisode long (61-64 s, 18 h) : « Ta cheville tourne dans le vide ? C'est pas la bonne ! » — c'est le mur qui choisit la cheville.
Test : taper du poing (creux = placo). 1/3 placo : pas la petite cheville plastique, une cheville métal à expansion qui s'ouvre derrière la
plaque. 2/3 béton (sonne plein, poussière grise) : foret béton, percussion, cheville nylon. 3/3 brique creuse (poussière rouge, le foret
part dans le vide) : sans percussion, cheville longue pour brique creuse ; pour du lourd, scellement chimique.
Sources : Castorama (« choisir des chevilles » : chevilles selon le support, percussion pour le béton seulement), fiches Leroy Merlin
(chevilles métal à expansion pour plaque de plâtre, chevilles nylon pour mur plein, chevilles brique creuse / scellement chimique avec tamis)."""
from epcore import *
from set_bed import bedroom, outside, sashes, env_bed
from set_cheville import (bench, placo, beton, brique, screw, plug_plastic, plug_molly, plug_nylon, plug_long, hole_disk, drill_on, shelf,
                          dust, O, BX, BY, BZ, HY)
from w_cheville import WORDS, VEND, M
from kit import make_K, make_talk, face, card

OFF, TAIL = 0.3, 1.6
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("scellement", "chimique."), "SCELLEMENT CHIMIQUE."), (("brique", "creuse"), "BRIQUE CREUSE"), (("brique", "creuse."), "BRIQUE CREUSE."),
         (("quel", "mur", "?"), "QUEL MUR ?")]
HL = {"CHEVILLE", "VIDE ?", "BONNE !", "MUR", "CHOISIT.", "TROISIÈME", "PERSONNE", "POING.", "CREUX ?", "PLACO.", "PLACO", "PLASTIQUE,",
      "S'ARRACHE.", "MÉTAL,", "EXPANSION.", "PARAPLUIE.", "BÉTON ?", "BÉTON.", "PLEIN,", "GRISE.", "PERCUSSION,", "NYLON", "BOUGE.",
      "BRIQUE CREUSE.", "BRIQUE CREUSE", "ROUGE,", "VIDE.", "ENLÈVE", "PERCUSSION,", "CASSES", "LONGUE,", "LOURD,", "SCELLEMENT CHIMIQUE.", "QUEL MUR ?"}
SUBS = build_subs(WORDS, MERGE)

T_CEST = K("C'est"); T_ET1 = K("Et"); T_TAPE = K("Tape"); T_P1 = K("Premier"); T_IL = K("Il"); T_SERR = K("serres"); T_Q1 = K("Et", 2)
T_ECR = K("Écris"); T_P2 = K("Deuxième"); T_FORET = K("Foret"); T_ELLE = K("Elle"); T_P3 = K("Troisième"); T_LA = K("La")
T_LA2 = K("Là", 2); T_PRENDS = K("Et", 3); T_POUR = K("Pour"); T_BON = K("Bon"); T_Q = K("Et", 4)
HOOK = ("TA CHEVILLE TOURNE", "DANS LE VIDE ?", T_CEST)
CTA = ("ET TOI,", "C'EST QUEL MUR ?", T_Q)

BLUE = (40, 120, 230); HOT = (232, 64, 52); GRN = (40, 160, 80); DARK = (30, 30, 40); RED = (198, 90, 58); GRAY = (110, 114, 118)
ROG = (0.22, 0, -1.15); CAMP = (1.0, 1.5, 1.4)
CAM_ROG = (((1.05, 1.35, 1.9), (0.55, 0.95, -1.2), 50), ((0.95, 1.32, 1.6), (0.5, 0.98, -1.2), 48))
OM = O(0.0)
CAM_F = ((BX + 0.4, BY + 0.5, BZ + 1.1), (BX + 0.02, BY + HY, BZ - 0.1), 40)
CAM_F2 = ((BX + 0.34, BY + 0.42, BZ + 0.9), (BX + 0.02, BY + HY, BZ - 0.1), 38)
CAM_S = ((BX + 0.85, BY + 0.42, BZ + 0.5), (BX - 0.02, BY + HY, BZ - 0.13), 40)
CAM_S2 = ((BX + 0.66, BY + 0.34, BZ + 0.34), (BX - 0.02, BY + HY, BZ - 0.13), 38)

def sub_y(tv):
    roger = (T_CEST <= tv < T_ET1) or (T_Q1 <= tv < T_P2) or tv >= T_BON
    return 1080 if roger else 1300

def env():
    return env_bed(0.0)

def scene(extra=()):
    return list(bedroom()) + list(outside()) + sashes(0.0) + bench() + list(extra)

def rpose(tv, **kw):
    d = dict(pos=ROG, yaw=face(ROG, CAMP, 0.2), armL=(0.2, 0.1), armR=(0.2, 0.1), brow=0.2, mouth=talk(tv), t=tv); d.update(kw); return d

def tag(img, txt, col, tv, t0, y=300):
    if tv >= t0: ov.paste(img, ov.pill(txt, 60, col), W / 2, y, scale=ov.pop(tv - t0))

def step(img, k, tv, t0):
    if tv >= t0: ov.paste(img, ov.pill(f"{k}/3", 64, DARK), 140, 600, scale=ov.pop(tv - t0))

# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche : la vis tourne, la cheville plastique tourne avec elle dans le placo."""
    sp = tv * 14
    items = scene(placo(OM) + plug_plastic(OM, 0.004 + 0.01 * math.sin(tv * 5), sp) + screw(OM, 0.02 + 0.01 * math.sin(tv * 5), sp))
    cam = cam_lerp(((BX + 0.3, BY + 0.45, BZ + 0.75), (BX, BY + HY, BZ - 0.02), 40), ((BX + 0.22, BY + 0.36, BZ + 0.55), (BX, BY + HY, BZ - 0.02), 36), ease(at(tv, 0, T_CEST)))
    def post(img, cam):
        if tv > 0.6:
            x, y = proj(cam, (BX, BY + HY, BZ)); ov.arrow(img, [(x + 150, y - 80), (x + 40, y - 20)], at(tv, 0.6, 1.0), ov.YEL)
            ov.ring(img, x, y, 130, 130, at(tv, 0.6, 1.0), HOT)
    return items, cam, env(), post

def S2(tv):
    """Roger : « C'est pas la bonne ! C'est ton mur qui choisit. »"""
    items = scene(placo(OM)) + rog(**rpose(tv, armR=(0.6, 1.3), elbowR=0.9, brow=0.6))[0]
    cam = cam_lerp(*CAM_ROG, at(tv, T_CEST, T_ET1))
    def post(img, cam):
        if tv >= K("C'est", 2) - 0.1: ov.paste(img, ov.pill("C'EST TON MUR QUI CHOISIT", 52, ov.ORANGE), W / 2, 1480, scale=ov.pop(tv - K("C'est", 2) + 0.1))
    return items, cam, env(), post

def S3(tv):
    """Boucle ouverte : les trois murs, le 3e avec un point d'interrogation."""
    items = scene(placo(O(-0.45)) + beton(O(0.0)) + brique(O(0.45)))
    cam = cam_lerp(((BX + 0.1, BY + 0.9, BZ + 2.5), (BX, BY + 0.12, BZ - 0.1), 46), ((BX + 0.3, BY + 0.8, BZ + 2.2), (BX + 0.15, BY + 0.12, BZ - 0.1), 44), at(tv, T_ET1, T_TAPE))
    def post(img, cam):
        for k, (dx, txt, col) in enumerate(((-0.45, "PLACO", (120, 120, 120)), (0.0, "BÉTON", GRAY), (0.45, "?", RED))):
            x, y = proj(cam, (BX + dx, BY + 0.42, BZ - 0.1))
            ov.paste(img, ov.pill(txt, 48 if txt != "?" else 70, col), x, y, scale=ov.pop(tv - T_ET1 - 0.2 * k))
        if tv >= K("personne") - 0.2: ov.paste(img, ov.pill("PRESQUE PERSONNE LE RECONNAÎT", 46, HOT), W / 2, 1480, scale=ov.pop(tv - K("personne") + 0.2))
    return items, cam, env(), post

def S4(tv):
    """Le test : Roger tape du poing sur le mur, ça sonne creux = placo."""
    knock = abs(math.sin((tv - T_TAPE) * 7)) if tv < K("Ça") + 0.6 else 0.0
    items = scene(placo(OM)) + rog(**rpose(tv, pos=(BX - 0.45, 0, BZ + 0.22), yaw=0.9, armR=(0.4, 1.2 + 0.25 * knock), elbowR=0.6 + 0.3 * knock, brow=0.4))[0]
    cam = cam_lerp(((BX + 0.4, 1.5, BZ + 3.6), (BX - 0.2, 1.12, BZ), 46), ((BX + 0.35, 1.48, BZ + 3.3), (BX - 0.15, 1.14, BZ), 44), at(tv, T_TAPE, T_P1))
    def post(img, cam):
        tag(img, "TOC TOC", DARK, tv, T_TAPE + 0.3, 1480)
        if tv >= K("creux") - 0.2: ov.paste(img, ov.pill("ÇA SONNE CREUX ?", 56, ov.ORANGE), W / 2, 1590, scale=ov.pop(tv - K("creux") + 0.2))
        if tv >= K("placo") - 0.2: ov.paste(img, ov.pill("= DU PLACO", 66, BLUE), W / 2, 1700, scale=ov.pop(tv - K("placo") + 0.2))
    return items, cam, env(), post

def S5(tv):
    """1/3 placo : la petite cheville plastique s'arrache avec l'étagère."""
    pull = ease(at(tv, K("s'arrache") - 0.4, K("s'arrache") + 0.5))
    items = scene(placo(OM) + plug_plastic(OM, 0.004 + 0.12 * pull) + screw(OM, 0.02 + 0.12 * pull) + shelf(OM, 0.03 + 0.12 * pull, 0.5 * pull, 0.15 * pull))
    cam = cam_lerp(CAM_S, CAM_S2, at(tv, T_P1, T_IL))
    def post(img, cam):
        step(img, 1, tv, T_P1); tag(img, "PLACO", BLUE, tv, T_P1)
        if tv >= K("plastique") - 0.2:
            ov.paste(img, ov.pill("CHEVILLE PLASTIQUE", 56, HOT), W / 2, 1480, scale=ov.pop(tv - K("plastique") + 0.2))
            ov.paste(img, ov.cross_icon(80), 820, 600, scale=ov.pop(tv - K("plastique")))
    return items, cam, env(), post

def S6(tv):
    """La cheville métal à expansion : on serre la vis, les ailettes s'ouvrent derrière la plaque."""
    op = ease(at(tv, T_SERR, K("parapluie")))
    items = scene(placo(OM) + plug_molly(OM, 0.0, op) + screw(OM, 0.02 - 0.01 * op, tv * 10 if T_SERR < tv < K("parapluie") else 0.0, 0.18))
    cam = cam_lerp(CAM_S, ((BX + 0.55, BY + 0.3, BZ + 0.05), (BX - 0.02, BY + HY, BZ - 0.1), 36), at(tv, T_IL, T_Q1))
    def post(img, cam):
        step(img, 1, tv, 0); tag(img, "CHEVILLE MÉTAL", BLUE, tv, T_IL + 0.3)
        if tv >= K("parapluie") - 0.3:
            ov.paste(img, ov.pill("ELLE S'OUVRE DERRIÈRE", 54, GRN), W / 2, 1480, scale=ov.pop(tv - K("parapluie") + 0.3))
            x, y = proj(cam, (BX, BY + HY, BZ - 0.08)); ov.paste(img, ov.check_icon(80), x - 200, y - 220, scale=ov.pop(tv - K("parapluie")))
    return items, cam, env(), post

def S7(tv):
    """Question à commenter : placo ou béton ?"""
    items = scene(placo(O(-0.45)) + beton(O(0.0)) + brique(O(0.45))) + rog(**rpose(tv, armR=(0.3, 0.9), elbowR=1.4, armL=(0.3, 0.9), elbowL=1.4, brow=0.5))[0]
    cam = cam_lerp(*CAM_ROG, at(tv, T_Q1, T_P2))
    def post(img, cam):
        ov.paste(img, ov.text_img("PLACO OU BÉTON ?", 90, ov.YEL), W / 2, 300, scale=ov.pop(tv - T_Q1))
        if tv >= T_ECR - 0.2: ov.paste(img, ov.pill("ÉCRIS TON MUR EN COMMENTAIRE", 46, ov.ORANGE), W / 2, 1480, scale=ov.pop(tv - T_ECR + 0.2))
    return items, cam, env(), post

def S8(tv):
    """2/3 béton : foret béton en percussion, poussière grise."""
    d = 0.08 * at(tv, T_FORET, T_ELLE - 0.3)
    on = T_FORET - 0.2 < tv < T_ELLE - 0.3
    items = scene(beton(OM) + hole_disk(OM, 0.018) + drill_on(OM, d, on, tv, 0.0, 1.0) +
                  (dust(tv, T_FORET, T_ELLE - 0.3, OM, '8E9093', 5) if on else []))
    cam = cam_lerp(CAM_F, CAM_F2, at(tv, T_P2, T_ELLE))
    def post(img, cam):
        step(img, 2, tv, T_P2); tag(img, "BÉTON", GRAY, tv, T_P2)
        if tv >= K("grise") - 0.3: ov.paste(img, ov.pill("SONNE PLEIN · POUSSIÈRE GRISE", 44, GRAY), W / 2, 420, scale=ov.pop(tv - K("grise") + 0.3))
        if tv >= T_FORET: ov.paste(img, ov.pill("FORET BÉTON + PERCUSSION", 52, BLUE), W / 2, 1480, scale=ov.pop(tv - T_FORET))
        if tv >= K("nylon") - 0.2: ov.paste(img, ov.pill("CHEVILLE NYLON", 56, ov.ORANGE), W / 2, 1590, scale=ov.pop(tv - K("nylon") + 0.2))
    return items, cam, env(), post

def S9(tv):
    """La cheville nylon se coince, la vis serre, plus rien ne bouge."""
    ins = ease(at(tv, T_ELLE - 0.1, T_ELLE + 0.6)); ex = at(tv, T_ELLE + 0.5, K("bouge"))
    items = scene(beton(OM) + plug_nylon(OM, 0.12 * (1 - ins), ex) + screw(OM, 0.12 * (1 - ins) + 0.02, tv * 9 if ex < 1 else 0, 0.18) +
                  (shelf(OM, 0.03) if tv >= K("bouge") - 0.3 else []))
    cam = cam_lerp(CAM_S, CAM_S2, at(tv, T_ELLE, T_P3))
    def post(img, cam):
        step(img, 2, tv, 0)
        if tv >= K("bouge") - 0.3:
            ov.paste(img, ov.pill("PLUS RIEN NE BOUGE", 58, GRN), W / 2, 1480, scale=ov.pop(tv - K("bouge") + 0.3))
            ov.paste(img, ov.check_icon(80), 820, 600, scale=ov.pop(tv - K("bouge")))
    return items, cam, env(), post

def S10(tv):
    """3/3 brique creuse : poussière rouge, et le foret part d'un coup dans le vide."""
    plunge = K("vide", 2) - 0.2
    d = 0.03 * at(tv, T_LA - 0.3, plunge) + 0.06 * ease(at(tv, plunge, plunge + 0.2))
    on = T_LA - 0.4 < tv < T_LA2 - 0.2
    items = scene(brique(OM) + hole_disk(OM, 0.018) + drill_on(OM, d, on, tv, 0.0, 1.0) + (dust(tv, T_LA - 0.3, T_LA2 - 0.2, OM, 'C65A3A', 6) if on else []))
    cam = cam_lerp(CAM_F, CAM_S, ease(at(tv, T_LA + 0.2, plunge)))
    def post(img, cam):
        step(img, 3, tv, T_P3); tag(img, "BRIQUE CREUSE", RED, tv, T_P3)
        if tv >= K("rouge") - 0.2: ov.paste(img, ov.pill("POUSSIÈRE ROUGE", 56, RED), W / 2, 420, scale=ov.pop(tv - K("rouge") + 0.2))
        if tv >= plunge: ov.paste(img, ov.pill("LE FORET PART DANS LE VIDE", 48, HOT), W / 2, 1480, scale=ov.pop(tv - plunge))
    return items, cam, env(), post

def S11(tv):
    """Sans percussion, sinon la brique casse."""
    items = scene(brique(OM) + hole_disk(OM, 0.018) + drill_on(OM, 0.09, True, tv, 0.0, 0.0))
    cam = cam_lerp(CAM_F2, CAM_F, at(tv, T_LA2, T_PRENDS))
    def post(img, cam):
        step(img, 3, tv, 0)
        ov.paste(img, ov.pill("SANS PERCUSSION", 62, HOT), W / 2, 300, scale=ov.pop(tv - T_LA2))
        ov.paste(img, ov.cross_icon(70), 820, 600, scale=ov.pop(tv - T_LA2 - 0.2))
        if tv >= K("casses") - 0.2: ov.paste(img, ov.pill("SINON LA BRIQUE CASSE", 54, DARK), W / 2, 1480, scale=ov.pop(tv - K("casses") + 0.2))
    return items, cam, env(), post

def S12(tv):
    """La cheville longue traverse les cloisons de la brique ; pour du lourd, scellement chimique."""
    ins = ease(at(tv, T_PRENDS + 0.2, T_PRENDS + 1.2))
    items = scene(brique(OM) + plug_long(OM, 0.25 * (1 - ins)))
    cam = cam_lerp(CAM_S, ((BX + 0.75, BY + 0.38, BZ + 0.45), (BX - 0.02, BY + HY, BZ - 0.13), 38), at(tv, T_PRENDS, T_BON))
    def post(img, cam):
        step(img, 3, tv, 0)
        if tv >= K("longue") - 0.2: ov.paste(img, ov.pill("CHEVILLE LONGUE", 60, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - K("longue") + 0.2))
        if tv >= K("brique", 3) - 0.1: ov.paste(img, ov.pill("SPÉCIALE BRIQUE CREUSE", 52, RED), W / 2, 420, scale=ov.pop(tv - K("brique", 3) + 0.1))
        if tv >= T_POUR: ov.paste(img, ov.pill("LOURD : SCELLEMENT CHIMIQUE", 48, BLUE), W / 2, 1480, scale=ov.pop(tv - T_POUR))
    return items, cam, env(), post

def S13(tv):
    """Roger donne son mur et repose la question."""
    up = 0.3 + 1.9 * at(tv, T_Q - 0.3, T_Q + 0.1)
    items = scene(placo(O(-0.45)) + beton(O(0.0)) + brique(O(0.45))) + rog(**rpose(tv, armR=(up, 0.1), armL=(0.3, 0.9), elbowL=1.5, brow=0.35,
                                                                                    mouth=max(talk(tv), 0.25) if tv < VEND else 0.5, blush=1.0 if tv > VEND else 0.0))[0]
    cam = cam_lerp(((1.05, 1.6, 2.1), (0.5, 1.32, -1.2), 50), ((0.95, 1.58, 1.8), (0.5, 1.34, -1.2), 48), at(tv, T_BON, VEND + TAIL))
    def post(img, cam):
        if tv < T_Q: ov.paste(img, ov.pill("MOI : BRIQUE CREUSE", 56, RED), W / 2, 1480, scale=ov.pop(tv - T_BON - 0.3))
        if tv >= T_Q + 0.3:
            card(img, [("PLACO", "", BLUE), ("BÉTON", "", GRAY), ("BRIQUE", "", RED)], at(tv, T_Q + 0.3, T_Q + 1.1), 540, 1580, 600, None, hl=None, fs=56)
    return items, cam, env(), post

SHOTS = [(T_CEST, S1), (T_ET1, S2), (T_TAPE, S3), (T_P1, S4), (T_IL, S5), (T_Q1, S6), (T_P2, S7), (T_ELLE, S8), (T_P3, S9),
         (T_LA2, S10), (T_PRENDS, S11), (T_BON, S12), (99, S13)]

def sfx(P):
    for k in range(6): P(aud.tick(), 0.15 + 0.2 * k, 0.4)
    P(aud.pop(), T_CEST, 0.5); P(aud.pop(), K("C'est", 2), 0.4); P(aud.pop(), T_ET1, 0.5)
    for k in range(3): P(aud.clunk(0.3, 140), T_TAPE + 0.3 + 0.25 * k, 0.6)
    P(aud.ding(), K("placo") - 0.1, 0.4); P(aud.pop(), T_P1, 0.5); P(aud.thud(), K("s'arrache"), 0.6)
    P(aud.pop(), T_IL, 0.5); P(aud.ding(), K("parapluie"), 0.5); P(aud.pop(), T_Q1, 0.6); P(aud.pop(), T_ECR, 0.5)
    P(aud.pop(), T_P2, 0.5); P(aud.hiss(1.6), T_FORET, 0.25); P(aud.ding(), K("bouge"), 0.5)
    P(aud.pop(), T_P3, 0.5); P(aud.hiss(1.4), T_LA - 0.3, 0.25); P(aud.thud(), K("vide", 2) - 0.2, 0.5)
    P(aud.pop(), T_LA2, 0.5); P(aud.pop(), T_PRENDS, 0.5); P(aud.pop(), T_POUR, 0.5)
    P(aud.pop(), T_BON, 0.5); P(aud.pop(), T_Q + 0.3, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_cheville')
