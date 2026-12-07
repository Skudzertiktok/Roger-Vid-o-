"""Épisode : « Tu chauffes ta chambre à 22 degrés ? » — la bonne température pièce par pièce (ADEME)."""
from epcore import *
from set_bed import outside, bedroom, sashes, sleeper, HEAD_W, env_bed
from ep_rad import radiator, thermostat, env_r, RAD_X, RAD_Y, RAD_Z, RW_, RH_, THERMO
from w_temp import WORDS, VEND, M

OFF, TAIL = 0.4, 2.8
MERGE = [(("vingt-deux", "degrés"), "22 °C"), (("sept", "pour", "cent"), "7 %"), (("dix-neuf", "degrés."), "19 °C"),
         (("seize", "à", "dix-sept", "degrés."), "16 À 17 °C"), (("vingt", "pour", "cent"), "20 %"), (("dix-neuf", "degrés"), "19 °C")]
HL = {"CHAMBRE", "22 °C", "L'ARGENT", "FENÊTRE", "L'ADEME", "MOINS", "7 %", "FROID", "TEMPÉRATURE", "PIÈCE", "UN", "SALON", "CUISINE", "19 °C",
      "PULL", "DEUX", "NUIT", "16 À 17 °C", "FRAIS", "COUETTE", "TROIS", "SEIZE", "JOURS", "HORS-GEL", "THERMOSTATIQUES", "CHIFFRES", "COMPLÈTEMENT",
      "MURS", "L'HUMIDITÉ", "ROGER", "20 %", "D'ÉCONOMIE", "THERMOSTAT", "COMBIEN ?"}
SUBS = build_subs(WORDS, MERGE)
HOOK = ("22 °C CHEZ TOI ?", "TU JETTES TON ARGENT", M(3.9))
CTA = ("ET TOI, TON THERMOSTAT,", "IL EST RÉGLÉ SUR COMBIEN ?", M(45.28))

BLUE = (40, 120, 230); HOT = (232, 64, 52)
VALVE = np.array((RAD_X - RW_ / 2 - 0.05, RAD_Y + RH_ + 0.02, RAD_Z))

def face(p, c, extra=0.0): return math.atan2(c[0] - p[0], c[2] - p[2]) + extra

def talk(tv):
    for w, s, e in WORDS:
        if s <= tv < e: return 0.25 + 0.25 * abs(math.sin(tv * 22))
    return 0.08

def salon(warm=0.3):
    return list(room(False)['static']) + radiator(warm=warm) + thermostat()

def big_temp(img, txt, col, tv, t0, y=1480, size=150):
    if tv >= t0: ov.paste(img, ov.text_img(txt, size, col), W / 2, y, scale=ov.pop(tv - t0, 0.2))

def euros(img, cam, tv, t0, t1):
    """Billets « € » qui s'envolent par la fenêtre."""
    if tv < t0: return
    tgt = np.array(proj(cam, np.array((1.2, 1.25, -2.3))))
    for k in range(8):
        tb = t0 + k * 0.25
        if tv < tb or tb > t1: continue
        u = clamp01((tv - tb) / 1.1)
        src = np.array((180 + 90 * (k % 4), 1300 - 60 * (k % 3)))
        p = lerp(src, tgt, ease(u)) + np.array((0, -120 * math.sin(PI * u)))
        if u < 1: ov.paste(img, ov.pill("€", 64, ov.GREEN), p[0], p[1], scale=1 - 0.6 * u, alpha=1 - 0.7 * u)

# ---------------------------------------------------------------- plans
def S1(tv):
    items = salon(0.9)
    p = (0.45, 0, -1.5); c = (0.6, 1.5, 1.6)
    items += rog(pos=p, yaw=face(p, c, 0.25), armL=(0.25, 0.1), armR=(0.3, 0.9), elbowR=1.2, brow=0.3, mouth=talk(tv), blush=1.0, t=tv)[0]
    cam = cam_lerp(((0.5, 1.6, 1.4), (0.55, 1.15, -2.0), 50), ((0.5, 1.55, 0.9), (0.55, 1.15, -2.0), 50), at(tv, 0, M(3.9)))
    def post(img, cam):
        ov.readout(img, 300, 1330, "22 °C", HOT)
        x, y = proj(cam, np.array((RAD_X, RAD_Y + 0.3, RAD_Z + 0.1))); ov.glow(img, x, y, 240, (255, 120, 40), 0.55)
        euros(img, cam, tv, M(2.2), M(3.7))
    return items, cam, env_r(heat=1.0), post

def S2(tv):
    items = salon(0.6)
    cam = cam_lerp(((0.25, 1.5, -1.1), (0.25, 1.45, -2.3), 44), ((0.25, 1.48, -1.35), (0.25, 1.45, -2.3), 44), at(tv, M(3.9), M(8.6)))
    def post(img, cam):
        x, y = proj(cam, np.array(THERMO))
        ov.readout(img, W / 2, 760, "22 °C" if tv < M(5.3) else "21 °C", HOT if tv < M(5.3) else ov.ORANGE)
        if tv >= M(4.35): ov.paste(img, ov.pill("SELON L'ADEME", 50, BLUE), W / 2, 300, scale=ov.pop(tv - M(4.35)))
        big_temp(img, "- 1 °C", ov.WHITE, tv, M(5.3), 1420, 130)
        if tv >= M(6.72): ov.paste(img, ov.pill("≈ 7 % DE CHAUFFAGE EN MOINS", 50, ov.GREEN), W / 2, 1580, scale=ov.pop(tv - M(6.72)))
    return items, cam, env_r(heat=0.5), post

def S3(tv):
    items = salon(0.4)
    p = (0.7, 0, -1.2); c = (0.6, 1.5, 2.0)
    items += rog(pos=p, yaw=face(p, c), armL=(0.35, 0.1), armR=(0.35, 0.1), brow=0.2, mouth=talk(tv), t=tv)[0]
    cam = cam_lerp(((0.6, 1.7, 2.4), (0.6, 1.1, -1.6), 50), ((0.6, 1.65, 1.9), (0.6, 1.1, -1.6), 50), at(tv, M(8.6), M(13.6)))
    def post(img, cam):
        if tv >= M(9.0): ov.paste(img, ov.pill("PAS BESOIN D'AVOIR FROID", 52, BLUE), W / 2, 300, scale=ov.pop(tv - M(9.0)))
        if tv >= M(11.44): ov.paste(img, ov.pill("LA BONNE TEMPÉRATURE", 50, ov.ORANGE), W / 2, 1480, scale=ov.pop(tv - M(11.44)))
        if tv >= M(12.48): ov.paste(img, ov.pill("DANS LA BONNE PIÈCE", 50, ov.ORANGE), W / 2, 1590, scale=ov.pop(tv - M(12.48)))
        if tv >= M(13.4): ov.paste(img, ov.text_img("3 RÈGLES", 130, ov.YEL), W / 2, 450, scale=ov.pop(tv - M(13.4), 0.2))
    return items, cam, env_r(heat=0.4), post

def S4(tv):
    items = salon(0.5)
    p = (0.55, 0, -1.4); c = (0.5, 1.5, 1.6)
    point = tv >= M(17.9)
    items += rog(pos=p, yaw=face(p, c), armR=(0.3, 0.9) if point else (0.3, 0.1), elbowR=1.6 if point else 0.0, armL=(0.2, 0.1), brow=0.2, mouth=talk(tv), t=tv)[0]
    cam = cam_lerp(((0.4, 1.6, 1.4), (0.5, 1.2, -1.8), 48), ((0.45, 1.55, 0.7), (0.5, 1.2, -1.8), 48), at(tv, M(13.6), M(19.44)))
    def post(img, cam):
        ov.paste(img, ov.pill("1 · SALON ET CUISINE", 54, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - M(13.6)))
        x, y = proj(cam, np.array(THERMO))
        if tv >= M(16.5): ov.readout(img, 300, 1330, "19 °C", ov.GREEN)
        if tv >= M(17.9): ov.paste(img, ov.pill("+ UN PULL = PARFAIT", 54, ov.GREEN), W / 2, 1480, scale=ov.pop(tv - M(17.9)))
    return items, cam, env_r(heat=0.5), post

def S5(tv):
    items = list(outside()) + list(bedroom()) + sashes(0.0) + sleeper(tv, mouth=0.2, nod=0.03 * math.sin(tv * 2))
    cam = cam_lerp(((-1.55, 2.6, -0.2), (-2.5, 0.9, -1.5), 50), ((-1.6, 2.5, -0.5), (-2.55, 0.9, -1.5), 48), at(tv, M(19.44), M(25.76)))
    def post(img, cam):
        ov.tint(img, (20, 30, 80), 0.18)
        ov.paste(img, ov.pill("2 · LA CHAMBRE, LA NUIT", 52, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - M(19.44)))
        x, y = proj(cam, HEAD_W)
        for k in range(3):
            ph = (tv * 0.6 + k / 3) % 1.0
            ov.paste(img, ov.text_img("Z", 56 + 22 * k, ov.WHITE), x + 140 + 60 * ph + 30 * k, y - 180 - 220 * ph, alpha=1 - ph)
        if tv >= M(21.7): ov.paste(img, ov.text_img("16-17 °C", 120, (120, 190, 255)), W / 2, 1450, scale=ov.pop(tv - M(21.7), 0.2))
        if tv >= M(23.3): ov.paste(img, ov.pill("ON DORT MIEUX AU FRAIS", 50, BLUE), W / 2, 1610, scale=ov.pop(tv - M(23.3)))
    return items, cam, env_bed(night=1.0, warm=0.2), post

def S6(tv):
    items = salon(0.2)
    cam = cam_lerp(((-0.6, 1.7, 1.9), (0.5, 1.0, -1.8), 52), ((-0.3, 1.65, 1.5), (0.6, 1.0, -1.8), 52), at(tv, M(25.76), M(31.98)))
    def post(img, cam):
        ov.paste(img, ov.pill("3 · QUAND TU T'ABSENTES", 52, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - M(25.76)))
        if tv >= M(26.88): ov.paste(img, ov.pill("QUELQUES HEURES", 50, BLUE), 330, 1440, scale=ov.pop(tv - M(26.88)))
        if tv >= M(28.24): ov.paste(img, ov.text_img("16 °C", 96, ov.YEL), 800, 1440, scale=ov.pop(tv - M(28.24)))
        if tv >= M(29.76): ov.paste(img, ov.pill("+ DE 2 JOURS", 50, BLUE), 330, 1600, scale=ov.pop(tv - M(29.76)))
        if tv >= M(31.08): ov.paste(img, ov.text_img("HORS-GEL", 84, (150, 210, 255)), 800, 1600, scale=ov.pop(tv - M(31.08)))
    return items, cam, env_r(heat=0.1), post

def S7(tv):
    items = salon(0.3)
    cam = cam_lerp(((0.95, 1.05, -1.4), (0.68, 0.72, -2.2), 44), ((0.9, 1.0, -1.6), (0.67, 0.72, -2.2), 40), at(tv, M(31.98), M(40.13)))
    def post(img, cam):
        x, y = proj(cam, VALVE)
        if tv < M(35.18):
            ov.paste(img, ov.pill("ROBINET THERMOSTATIQUE", 50, ov.ORANGE), W / 2, 300, scale=ov.pop(tv - M(32.1)))
            ov.ring(img, x, y, 150, 150, at(tv, M(32.4), M(32.9)), ov.YEL, 12)
            if tv >= M(33.76):
                for k, lab in enumerate(("*", "1", "2", "3", "4", "5")):
                    tt = M(33.76) + 0.12 * k
                    if tv >= tt: ov.paste(img, ov.pill(lab, 54, BLUE if lab == "*" else (30, 30, 40)), 170 + k * 148, 1480, scale=ov.pop(tv - tt))
                ov.paste(img, ov.pill("* = HORS-GEL", 46, BLUE), W / 2, 1620, scale=ov.pop(tv - M(34.2)))
        else:
            ov.paste(img, ov.pill("NE LE FERME PAS À FOND", 52, ov.RED), W / 2, 300, scale=ov.pop(tv - M(35.18)))
            ov.paste(img, ov.cross_icon(60), x, y, scale=ov.pop(tv - M(35.6)))
            cold = ease(at(tv, M(37.4), M(38.6))); ov.tint(img, (40, 90, 170), 0.22 * cold)
            if tv >= M(37.8): ov.paste(img, ov.pill("MURS FROIDS", 50, BLUE), 320, 1480, scale=ov.pop(tv - M(37.8)))
            if tv >= M(38.76): ov.paste(img, ov.pill("HUMIDITÉ", 50, (60, 110, 70)), 760, 1480, scale=ov.pop(tv - M(38.76)))
    return items, cam, env_r(heat=0.3), post

def S8(tv):
    items = salon(0.4)
    p = (0.6, 0, -1.3); c = (0.55, 1.5, 1.6); up = 0.3 + 2.1 * at(tv, M(43.8), M(44.2))
    items += rog(pos=p, yaw=face(p, c), armR=(up, 0.1), armL=(up, 0.1), brow=0.2, mouth=max(talk(tv), 0.3), blush=1.0, t=tv)[0]
    cam = cam_lerp(((0.55, 1.6, 1.3), (0.6, 1.2, -1.6), 48), ((0.55, 1.55, 0.8), (0.6, 1.22, -1.6), 48), at(tv, M(40.13), VEND + TAIL))
    def post(img, cam):
        if M(41.6) <= tv < CTA[2]:
            ov.readout(img, 300, 1460, "22 °C", HOT)
            if tv >= M(42.2):
                ov.paste(img, ov.text_img("→", 110, ov.WHITE), W / 2, 1460, scale=ov.pop(tv - M(42.2)))
                ov.readout(img, 780, 1460, "19 °C", ov.GREEN)
        if M(43.84) <= tv < CTA[2]: ov.paste(img, ov.text_img("≈ - 20 %", 130, ov.GREEN), W / 2, 330, scale=ov.pop(tv - M(43.84), 0.2))
    return items, cam, env_r(heat=0.4), post

SHOTS = [(M(3.9), S1), (M(8.6), S2), (M(13.6), S3), (M(19.44), S4), (M(25.76), S5), (M(31.98), S6), (M(40.13), S7), (99, S8)]

def sfx(P):
    for k in range(8): P(aud.pop(0.1), M(2.2) + k * 0.25, 0.3)
    P(aud.pop(), M(4.35), 0.5); P(aud.beep(0.1, 1800), M(5.3), 0.6); P(aud.thud(0.3, 110), M(5.3), 0.5); P(aud.ding(), M(6.72), 0.5)
    P(aud.pop(), M(9.0), 0.5); P(aud.pop(), M(11.44), 0.5); P(aud.pop(), M(12.48), 0.5); P(aud.riser(1.0), M(13.0), 0.3); P(aud.ding(), M(13.4), 0.6)
    P(aud.pop(), M(13.6), 0.5); P(aud.beep(0.1, 1800), M(16.5), 0.6); P(aud.pop(), M(17.9), 0.5)
    P(aud.pop(), M(19.44), 0.5); P(aud.beep(0.1, 1500), M(21.7), 0.6); P(aud.pop(), M(23.3), 0.5)
    P(aud.pop(), M(25.76), 0.5); P(aud.pop(), M(26.88), 0.4); P(aud.ding(), M(28.24), 0.4); P(aud.pop(), M(29.76), 0.4); P(aud.wind(1.4), M(31.08), 0.4)
    P(aud.pop(), M(32.1), 0.5)
    for k in range(6): P(aud.tick(), M(33.76) + 0.12 * k, 0.7)
    P(aud.pop(), M(34.2), 0.4); P(aud.pop(), M(35.18), 0.5); P(aud.thud(0.3, 120), M(35.6), 0.6); P(aud.wind(2.0), M(37.4), 0.35); P(aud.pop(), M(37.8), 0.4); P(aud.pop(), M(38.76), 0.4)
    P(aud.beep(0.1, 1800), M(41.6), 0.5); P(aud.pop(), M(42.2), 0.4); P(aud.ding(), M(43.84), 0.7)
    P(aud.pop(), CTA[2], 0.5); P(aud.pop(), CTA[2] + 0.3, 0.5); P(aud.pop(), VEND + 0.2, 0.6)

if __name__ == '__main__':
    main('ep_temp')
