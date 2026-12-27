"""Épisode court (30 s, 22 h, thème saison) : « Ton radiateur chauffe le mur… et la rue ? » — un radiateur collé à un mur qui donne
dehors perd une partie de sa chaleur dans le mur ; un panneau réflecteur (quelques euros) glissé derrière, face brillante vers la pièce,
renvoie cette chaleur dans la pièce. Seulement utile sur un mur extérieur mal isolé ; sur une cloison intérieure, ça ne sert à rien.
Pas de chiffre d'économie (les études citées vont d'environ 4 % à 8,8 % sur mur très mal isolé).
Sources : Hellio (« panneau réfléchissant pour radiateur »), Selectra (« papier aluminium derrière le radiateur »), SeLoger
(« réflecteur de radiateur : gadget ou vrai bon plan ? »), Quelle Énergie (« réflecteur de chaleur »), ConsoGlobe."""
from epcore import *
from ep_rad import radiator, boiler, thermostat, env_r, RAD_X, RAD_Y, RAD_Z, RW_, RH_
from w_reflecteur import WORDS, VEND, M
from kit import make_K, make_talk, face, card

OFF, TAIL = 0.3, 1.2
K = make_K(WORDS); talk = make_talk(WORDS)

MERGE = [(("oui", "ou", "non !"), "OUI OU NON !"), (("panneau", "réflecteur,"), "PANNEAU RÉFLECTEUR,"), (("quelques", "euros."), "QUELQUES EUROS."),
         (("mal", "isolé."), "MAL ISOLÉ.")]
HL = {"RADIATEUR", "MUR…", "RUE ?", "DEHORS,", "CHALEUR", "FILE", "MUR.", "PANNEAU RÉFLECTEUR,", "QUELQUES EUROS.", "GLISSES", "DERRIÈRE",
      "BRILLANTE", "PIÈCE.", "REPART", "SALON,", "JARDIN.", "EXTÉRIEUR", "MAL ISOLÉ.", "CLOISON,", "RIEN.", "DEHORS ?", "OUI OU NON !"}
SUBS = build_subs(WORDS, MERGE)

T_QD = K("Quand"); T_TRUC = K("Le"); T_TU = K("Tu"); T_ET = K("Et"); T_ATT = K("Attention"); T_SUR = K("Sur"); T_Q = K("Ton", 2); T_ECR = K("Écris")
HOOK = ("TON RADIATEUR", "CHAUFFE LA RUE ?", T_QD)
CTA = ("TON RADIATEUR, IL EST", "CONTRE UN MUR EXTÉRIEUR ?", T_Q)

HOT = (232, 64, 52); GRN = (40, 160, 80); DARK = (30, 30, 40); BLUE = (40, 120, 230); SILV = (110, 120, 132)
ROG = (0.35, 0, -1.25); CAMP = (1.25, 1.4, 1.7)
CAM_ROG = (((1.25, 1.4, 1.7), (0.6, 0.95, -1.4), 48), ((1.15, 1.36, 1.4), (0.6, 0.98, -1.4), 46))
PZ = RAD_Z - 0.075                                  # panneau entre le radiateur et le mur
CX = 6.0                                            # vue en coupe (côté), décor à part
WZ0, WZ1 = -0.44, -0.2                              # mur : face extérieure, face intérieure
RZ = -0.11                                          # radiateur (centre) dans la coupe
_C = {}

def _m(k, f, bias=0.0):
    if k not in _C:
        m = f()
        if bias: m.bias = bias
        _C[k] = m
    return _C[k]

def env(heat=0.5):
    return env_r(heat=heat)

ENV_CUT = dict(bg=(0.88, 0.9, 0.93), sun=(0.5, 0.7, 0.3), sun_col=(0.5, 0.5, 0.5), sky_amb=(0.62, 0.62, 0.64), gnd_amb=(0.5, 0.5, 0.5),
               points=[], shadow=0.0, shadow_col=(0.2, 0.2, 0.2), shadow_box=(5, 7, -2, 2))

def panel_mesh():
    return _m('panel', lambda: merge([box(RW_ + 0.1, RH_ + 0.1, 0.006, hexc('9FB1C4'), base=False, emit=0.45),
                                      box(RW_ + 0.1, RH_ + 0.1, 0.004, hexc('8C8F93'), base=False).xf(T(0, 0, -0.004))] +
                                     [box(0.06, RH_ + 0.2, 0.002, hexc('FFFFFF'), base=False, emit=0.9).xf(ch(T(-0.25 + 0.3 * k, 0, 0.004), Rz(0.6))) for k in range(2)]), 0.01)

def wall_glow(a):
    """Tache chaude sur le mur derrière le radiateur (vue thermique)."""
    if a < 0.05: return []
    q = int(a * 5)
    return [(_m('glow%d' % q, lambda: merge([box(RW_ + 0.4 - 0.12 * k, RH_ + 0.9 - 0.2 * k, 0.004, lerp(hexc('E9A23B'), hexc('F04A2A'), k / 3) * (0.5 + 0.5 * q / 5),
                                                  base=False, emit=0.5 + 0.12 * k, cast=False).xf(T(0, 0, 0.002 * k)) for k in range(4)])), T(RAD_X, RAD_Y + RH_ / 2 + 0.2, -2.296))]

def base(heat_glow=0.0, panel=None, thermal=False):
    items = list(room(False)['static']) + boiler() + thermostat()
    items += radiator((lambda yn: 0.85 - 0.1 * yn) if thermal else None, warm=0.6)
    items += wall_glow(heat_glow)
    if panel is not None: items.append((panel_mesh(), T(RAD_X, RAD_Y + RH_ / 2 + panel, PZ)))
    return items

def rising(tv, t0, n=10):
    out = []
    for k in range(n):
        ph = (tv * 0.5 + k / n) % 1.0
        out.append((puffm((1.0, 0.62, 0.3), 0.7), ch(T(RAD_X - RW_ / 2 + RW_ * ((k * 0.37) % 1), RAD_Y + RH_ + 0.5 * ph, RAD_Z + 0.08 + 0.15 * ph), S(0.025 * (1 - ph) + 0.005))))
    return out

# ---------------------------------------------------------------- vue en coupe (de côté)
def cut_scene(refl=False, cloison=False, wall_heat=1.0):
    k = 'cut%d%d%d' % (refl, cloison, int(wall_heat * 4))
    def f():
        wh = lerp(hexc('B8B0A4'), hexc('E0602A'), wall_heat * 0.8) if not cloison else hexc('B8B0A4')
        parts = [box(0.6, 1.6, WZ1 - WZ0, wh).xf(T(CX, 0, (WZ0 + WZ1) / 2)),
                 box(0.6, 0.02, 0.9, hexc('C08A55')).xf(T(CX, -0.02, WZ1 + 0.45)),            # parquet (pièce)
                 box(0.02, 1.8, 0.9, hexc('EADFCB'), cast=False).xf(T(CX - 0.3, 0, WZ1 + 0.45))]  # fond pièce
        if cloison:
            parts += [box(0.6, 0.02, 0.9, hexc('C08A55')).xf(T(CX, -0.02, WZ0 - 0.45)), box(0.02, 1.6, 0.9, hexc('EADFCB'), cast=False).xf(T(CX - 0.3, 0, WZ0 - 0.45))]
        else:
            parts += [box(0.6, 0.06, 0.9, hexc('F5F8FB'), emit=0.4).xf(T(CX, -0.06, WZ0 - 0.45)), box(0.02, 1.6, 0.9, hexc('9CC3E6'), cast=False, emit=0.5).xf(T(CX - 0.3, 0, WZ0 - 0.45))]
        rib = [box(0.4, 0.07, 0.09, hexc('F1F1EE')).xf(T(CX + 0.05, 0.2 + 0.08 * j, RZ)) for j in range(7)]
        parts += rib + [box(0.03, 0.2, 0.02, hexc('C98A4B')).xf(T(CX + 0.05, 0.0, RZ))]
        if refl: parts.append(box(0.46, 0.62, 0.008, hexc('DCE3EA'), emit=0.45).xf(T(CX + 0.05, 0.16, WZ1 + 0.012)))
        return merge(parts)
    return [(_m(k, f), np.eye(4))]

def heat(tv, t0, t_refl=99.0, n=260, seed=2, cloison=False):
    """Particules de chaleur : une sur deux part vers le mur ; avec le réflecteur (après t_refl), elle rebondit vers la pièce."""
    rng = np.random.default_rng(seed); out = []
    for i in range(n):
        tb = t0 + i * 0.09; age = tv - tb
        if age < 0 or age > 1.6: continue
        y = rng.uniform(0.22, 0.7); x = CX + 0.05 + rng.uniform(-0.18, 0.18)
        back = (i % 2 == 0)
        v = 0.42
        if not back:
            z = RZ + 0.05 + v * age; col = (1.0, 0.55, 0.2)
        else:
            z = RZ - 0.05 - v * age
            if tb + (RZ - 0.05 - (WZ1 + 0.02)) / v > t_refl or tb >= t_refl:
                zw = WZ1 + 0.02
                if z < zw: z = zw + (zw - z)
                col = (1.0, 0.55, 0.2)
            else:
                col = (1.0, 0.45, 0.15) if z > WZ0 else (0.55, 0.7, 1.0)
        out.append((puffm(col, 0.75), ch(T(x, y + 0.08 * age, z), S(0.045))))
    return out

CAM_C = ((CX + 2.7, 0.7, -0.28), (CX, 0.5, -0.28), 40)
CAM_C2 = ((CX + 2.5, 0.68, -0.28), (CX, 0.5, -0.28), 39)

def cut_post(img, tv, t0, cloison=False):
    ov.paste(img, ov.pill("VUE DE CÔTÉ", 40, DARK), W / 2, 500, scale=ov.pop(tv - t0))
    if not cloison:
        ov.paste(img, ov.pill("DEHORS", 44, BLUE), 800, 600, scale=ov.pop(tv - t0 - 0.2))
        ov.paste(img, ov.pill("SALON", 44, ov.ORANGE), 280, 600, scale=ov.pop(tv - t0 - 0.3))
    else:
        ov.paste(img, ov.pill("CHAMBRE", 44, ov.ORANGE), 800, 600, scale=ov.pop(tv - t0 - 0.2))
        ov.paste(img, ov.pill("SALON", 44, ov.ORANGE), 280, 600, scale=ov.pop(tv - t0 - 0.3))

def rpose(tv, **kw):
    d = dict(pos=ROG, yaw=face(ROG, CAMP, 0.1), armL=(0.2, 0.1), armR=(0.2, 0.1), brow=0.2, mouth=talk(tv), t=tv); d.update(kw); return d

# ---------------------------------------------------------------- plans
def S1(tv):
    """Accroche, vue thermique : le radiateur rouge, le mur derrière qui chauffe, la chaleur qui s'en va."""
    items = base(heat_glow=0.4 + 0.6 * at(tv, 0, 1.2), thermal=True) + rising(tv, 0)
    cam = cam_lerp(((1.5, 1.2, 0.2), (RAD_X, 0.75, -2.3), 46), ((1.42, 1.12, -0.35), (RAD_X, 0.75, -2.3), 44), ease(at(tv, 0, T_QD)))
    def post(img, cam):
        ov.tint(img, (20, 20, 90), 0.28)
        ov.paste(img, ov.pill("CAMÉRA THERMIQUE", 40, DARK), 270, 520, scale=ov.pop(tv - 0.2))
        if tv > 0.8:
            x, y = proj(cam, (RAD_X, RAD_Y + RH_ / 2, -2.29)); ov.ring(img, x, y, 330, 230, at(tv, 0.8, 1.3), HOT)
    return items, cam, env(0.8), post

def S2(tv):
    """Vue de côté : une partie de la chaleur file dans le mur, et dehors."""
    items = cut_scene(wall_heat=1.0) + heat(tv, T_QD - 1.2)
    cam = cam_lerp(CAM_C, CAM_C2, at(tv, T_QD, T_TRUC))
    def post(img, cam):
        cut_post(img, tv, T_QD)
        k = K("file") - 0.1
        if tv >= k: ov.paste(img, ov.pill("LA CHALEUR FILE DEHORS", 54, HOT), W / 2, 1480, scale=ov.pop(tv - k))
    return items, cam, ENV_CUT, post

def S3(tv):
    """Le truc : Roger montre un panneau réflecteur, quelques euros."""
    kp = K("panneau")
    up = 0.3 + 0.45 * ease(at(tv, kp - 0.5, kp))
    p, anc = rog(**rpose(tv, armR=(up, 0.8), elbowR=0.6, armL=(up, 0.8), elbowL=0.6, brow=0.4))
    hR = anc['handR'][:3, 3]; hL = anc['handL'][:3, 3]; mid = (hR + hL) / 2
    items = base() + p + ([(panel_mesh(), ch(T(mid[0], mid[1] + 0.05, mid[2] + 0.18), Ry(0.1), S(0.7)))] if tv >= kp - 0.5 else [])
    cam = cam_lerp(*CAM_ROG, at(tv, T_TRUC, T_TU))
    def post(img, cam):
        if tv >= kp - 0.1: ov.paste(img, ov.pill("PANNEAU RÉFLECTEUR", 58, SILV), W / 2, 300, scale=ov.pop(tv - kp + 0.1))
        ke = K("euros") - 0.3
        if tv >= ke: ov.paste(img, ov.pill("QUELQUES €", 64, GRN), W / 2, 1480, scale=ov.pop(tv - ke))
    return items, cam, env(), post

def S4(tv):
    """Tu le glisses derrière le radiateur, face brillante vers la pièce."""
    u = ease(at(tv, T_TU + 0.2, K("radiateur", 2) + 0.4))
    items = base(panel=0.75 * (1 - u))
    cam = cam_lerp(((2.0, 1.25, -0.6), (RAD_X, 0.65, -2.25), 44), ((1.95, 1.2, -0.85), (RAD_X, 0.62, -2.25), 42), at(tv, T_TU, T_ET))
    def post(img, cam):
        ov.paste(img, ov.pill("DERRIÈRE LE RADIATEUR", 54, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - T_TU - 0.1))
        kb = K("brillante") - 0.2
        if tv >= kb: ov.paste(img, ov.pill("BRILLANT CÔTÉ PIÈCE", 56, SILV), W / 2, 1480, scale=ov.pop(tv - kb))
    return items, cam, env(), post

def S5(tv):
    """Preuve, vue de côté : la chaleur rebondit sur le panneau et repart dans le salon ; le mur refroidit."""
    wh = 1.0 - at(tv, T_ET + 0.5, T_ET + 2.5)
    items = cut_scene(refl=True, wall_heat=round(wh * 4) / 4) + heat(tv, T_ET - 1.2, t_refl=T_ET - 1.3, seed=3)
    cam = cam_lerp(CAM_C2, CAM_C, at(tv, T_ET, T_ATT))
    def post(img, cam):
        cut_post(img, tv, T_ET)
        k = K("repart") - 0.1
        if tv >= k:
            ov.paste(img, ov.pill("ELLE REVIENT DANS LA PIÈCE", 50, GRN), W / 2, 1480, scale=ov.pop(tv - k))
            ov.paste(img, ov.check_icon(80), 540, 760, scale=ov.pop(tv - k - 0.2))
    return items, cam, ENV_CUT, post

def S6(tv):
    """Attention : seulement sur un mur extérieur mal isolé (vue de la pièce, panneau en place, neige dehors)."""
    items = base(panel=0.0)
    cam = cam_lerp(((1.1, 1.3, 0.4), (RAD_X, 0.9, -2.25), 46), ((1.12, 1.25, 0.0), (RAD_X, 0.9, -2.25), 44), at(tv, T_ATT, T_SUR))
    def post(img, cam):
        ov.paste(img, ov.pill("ATTENTION", 60, HOT), W / 2, 300, scale=ov.pop(tv - T_ATT - 0.05))
        k = K("extérieur") - 0.2
        if tv >= k:
            ov.paste(img, ov.pill("MUR EXTÉRIEUR MAL ISOLÉ", 52, GRN), W / 2, 1480, scale=ov.pop(tv - k))
            ov.paste(img, ov.check_icon(70), 820, 560, scale=ov.pop(tv - k - 0.2))
    return items, cam, env(), post

def S7(tv):
    """Sur une cloison (pièce chauffée des deux côtés), ça ne sert à rien."""
    items = cut_scene(refl=True, cloison=True, wall_heat=0.0)
    cam = cam_lerp(CAM_C, CAM_C2, at(tv, T_SUR, T_Q))
    def post(img, cam):
        cut_post(img, tv, T_SUR, cloison=True)
        ov.paste(img, ov.pill("CLOISON", 60, DARK), W / 2, 300, scale=ov.pop(tv - T_SUR - 0.05))
        k = K("rien") - 0.2
        if tv >= k:
            x, y = proj(cam, (CX + 0.05, 0.5, WZ1 + 0.012)); ov.paste(img, ov.cross_icon(100), x, y, scale=ov.pop(tv - k))
            ov.paste(img, ov.pill("ÇA SERT À RIEN", 60, HOT), W / 2, 1480, scale=ov.pop(tv - k))
    return items, cam, ENV_CUT, post

def S8(tv):
    """Question finale."""
    up = 0.3 + 1.9 * at(tv, T_ECR - 0.3, T_ECR + 0.1)
    items = base(panel=0.0) + rog(**rpose(tv, armR=(up, 0.1), armL=(0.3, 0.9), elbowL=1.5, brow=0.35, mouth=max(talk(tv), 0.25) if tv < VEND else 0.5,
                                          blush=1.0 if tv > VEND else 0.0))[0]
    cam = cam_lerp(((0.8, 1.4, 1.75), (0.38, 0.95, -1.3), 48), ((0.78, 1.38, 1.5), (0.37, 0.98, -1.3), 46), at(tv, T_Q, VEND + TAIL))
    def post(img, cam):
        if tv >= T_ECR - 0.2:
            card(img, [("OUI", "", GRN), ("NON", "", HOT)], at(tv, T_ECR - 0.2, T_ECR + 0.6), 540, 1620, 600, None, hl=None, fs=60)
    return items, cam, env(), post

def sub_y(tv):
    return 1080 if tv >= T_Q else 1320

SHOTS = [(T_QD, S1), (T_TRUC, S2), (T_TU, S3), (T_ET, S4), (T_ATT, S5), (T_SUR, S6), (T_Q, S7), (99, S8)]

def sfx(P):
    P(aud.wind(1.4), 0.0, 0.25); P(aud.beep(), 0.2, 0.3); P(aud.pop(), T_QD, 0.5); P(aud.whoosh(0.8), K("file") - 0.2, 0.4)
    P(aud.pop(), T_TRUC, 0.5); P(aud.ding(), K("panneau"), 0.3); P(aud.pop(), K("euros"), 0.4)
    P(aud.pop(), T_TU, 0.5); P(aud.clunk(), K("radiateur", 2) + 0.4, 0.4); P(aud.pop(), K("brillante"), 0.4)
    P(aud.pop(), T_ET, 0.5); P(aud.ding(), K("repart"), 0.5)
    P(aud.pop(), T_ATT, 0.5); P(aud.ding(), K("extérieur"), 0.3); P(aud.pop(), T_SUR, 0.5); P(aud.thud(), K("rien"), 0.4)
    P(aud.pop(), T_Q, 0.5); P(aud.pop(), T_ECR, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_reflecteur')
