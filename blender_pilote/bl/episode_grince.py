"""Pilote Blender : début de l'épisode « Ta porte grince la nuit ? » (mêmes mots et même voix que la vidéo du 18 déc.).
Usage : blender -b -noaudio --python episode_grince.py -- <dossier> <t0> <t1> [pas=1] [pourcent=67]
Écrit une image par trame (30 i/s) et images.json (plan, points 2D des gonds) pour l'habillage."""
import bpy, sys, os, math, json
from mathutils import Vector
ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI); sys.path.insert(0, os.path.join(ICI, "..", "moteur"))
import roger, decor_porte
from w_grince import WORDS
from bpy_extras.object_utils import world_to_camera_view

argv = sys.argv[sys.argv.index("--") + 1:]
DOSSIER, T0, T1 = argv[0], float(argv[1]), float(argv[2])
PAS = int(argv[3]) if len(argv) > 3 else 1
PCT = int(argv[4]) if len(argv) > 4 else 67
FPS, OFF = 30, 0.3
os.makedirs(DOSSIER, exist_ok=True)


def K(mot, n=1):
    c = 0
    for w, s, e in WORDS:
        if w.strip(",.…:;?! ") == mot:
            c += 1
            if c == n:
                return s
    raise KeyError(mot)


T_REG, T_APP, T_TROIS, T_DER, T_PRES = K("Réglé"), K("appeler"), K("Trois"), K("dernier"), K("presque")
T_P1, T_OUV, T_HAUT, T_BAS, T_P2 = K("Premier"), K("ouvres"), K("haut"), K("bas"), K("Deuxième")

# ---------------------------------------------------------------- outils
def clamp(u): return max(0.0, min(1.0, u))
def lisse(u): u = clamp(u); return u * u * (3 - 2 * u)
def at(tv, a, b): return clamp((tv - a) / (b - a))
def mix(a, b, u): return tuple(x + (y - x) * u for x, y in zip(a, b))


def syllabes(mot):
    v = "aeiouyàâéèêëîïôöùûüœ"; n, avant = 0, False
    for ch in mot.lower():
        est = ch in v
        if est and not avant:
            n += 1
        avant = est
    return max(1, n)


def bouche(tv):
    for w, s, e in WORDS:
        if s - 0.03 <= tv < e:
            n = syllabes(w.strip(",.…:;?! ")); u = (tv - s) / max(0.05, (e - s)) * n
            return 0.2 + 0.7 * abs(math.sin(math.pi * u))
    return 0.04


def paupieres(tv):
    for b in (0.8, 3.5, 6.3, 9.0, 11.7, 14.5):
        if b <= tv < b + 0.16:
            return math.sin(math.pi * (tv - b) / 0.16)
    return 0.0


def parle(tv):
    return any(s <= tv < e for w, s, e in WORDS)


# ---------------------------------------------------------------- scène
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
dec = decor_porte.construire()
R = roger.construire()
cam = bpy.data.objects.new("camera", bpy.data.cameras.new("camera")); sc.collection.objects.link(cam); sc.camera = cam
cam.data.sensor_width = 36
w = bpy.data.worlds.new("monde"); sc.world = w; w.use_nodes = True
fond = w.node_tree.nodes["Background"]
sc.render.engine = "BLENDER_EEVEE"
ee = sc.eevee; ee.taa_render_samples = 8; ee.use_gtao = True; ee.gtao_distance = 0.4; ee.use_soft_shadows = True
ee.use_bloom = True; ee.bloom_intensity = 0.03; ee.shadow_cube_size = "1024"; ee.shadow_cascade_size = "2048"
sc.view_settings.view_transform = "Standard"; sc.view_settings.look = "None"
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1080, 1920, PCT
sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_mode = "RGB"

ROGER = (0.98, 0.55, 0.0)
TETE = Vector((ROGER[0], ROGER[1], 1.47))


def visee(pos, cible, focale):
    cam.location = pos
    cam.rotation_euler = (Vector(cible) - Vector(pos)).to_track_quat("-Z", "Y").to_euler()
    cam.data.lens = focale


def lacet_vers(p, c):
    return math.atan2(c[0] - p[0], -(c[1] - p[1]))


def pose_roger(tv, **extra):
    tete = extra.pop("tete", (0.0, 0.0, 0.0))
    hoche = 0.05 * math.sin(tv * 7.0) if parle(tv) else 0.0
    p = dict(pos=ROGER, lacet=lacet_vers(ROGER, cam.location) + extra.pop("lacet_plus", 0.0),
             bouche=bouche(tv), paupieres=paupieres(tv), respire=0.5 + 0.5 * math.sin(tv * 2.2),
             tete=(tete[0] + hoche, tete[1], tete[2]))
    p.update(extra)
    R.poser(**p)


# ---------------------------------------------------------------- plans (tv = temps de la voix)
def plan(tv):
    """Renvoie (nom, nuit, angle de la porte) et règle caméra et Roger."""
    if tv < T_REG:      # A : la nuit, la porte bouge toute seule et grince ; caméra qui avance vers le gond
        u = at(tv, -OFF, T_REG)
        visee(mix((-0.85, 0.3, 1.66), (-0.7, 0.5, 1.72), lisse(u)), (-0.1, 1.12, 1.72), 36)
        R.poser(pos=(5, 5, -5))                                      # Roger hors champ
        return "A", True, 0.32 * abs(math.sin((tv + OFF) * 1.9))
    if tv < T_APP - 0.1:  # B : Roger en gros plan, sûr de lui (« Réglé en 5 minutes »)
        u = at(tv, T_REG, T_APP)
        visee(mix((ROGER[0] + 0.3, ROGER[1] - 2.0, 1.5), (ROGER[0] + 0.22, ROGER[1] - 1.75, 1.5), lisse(u)), TETE + Vector((0, 0, -0.12)), 45)
        geste = lisse(at(tv, T_REG + 0.1, T_REG + 0.45))
        pose_roger(tv, sourcils=0.4, bras_d=(0.2 + 1.1 * geste, 0.25, 0.2 + 1.2 * geste), tete=(0.0, 0.0, 0.1))
        return "B", False, 0.0
    if tv < T_TROIS:      # C : plan large, Roger à côté de la porte, bras ouverts (« sans appeler personne »)
        u = at(tv, T_APP - 0.1, T_TROIS)
        visee(mix((0.25, -2.6, 1.35), (0.35, -2.35, 1.35), u), (0.45, 0.9, 1.0), 26)
        ouv = lisse(at(tv, T_APP - 0.1, T_APP + 0.3))
        pose_roger(tv, sourcils=0.2, bras_g=(0.5, 0.9 * ouv, 0.5), bras_d=(0.5, 0.9 * ouv, 0.5), lacet_plus=0.0)
        return "C", False, 0.0
    if tv < T_PRES:       # D : plan moyen, Roger lève la main (« 3 gestes »)
        u = at(tv, T_TROIS, T_PRES)
        visee(mix((1.25, -1.55, 1.3), (1.2, -1.35, 1.32), u), (ROGER[0], ROGER[1], 1.12), 34)
        leve = lisse(at(tv, T_TROIS, T_TROIS + 0.35))
        pose_roger(tv, sourcils=0.5, bras_d=(0.2 + 2.3 * leve, 0.2, 0.2 + 0.4 * leve), bras_g=(0.2, 0.15, 0.3), tete=(0.05, 0, -0.05))
        return "D", False, 0.0
    if tv < T_P1:         # E : très gros plan, Roger se penche, sourcils levés (« presque personne n'ose »)
        u = at(tv, T_PRES, T_P1)
        visee(mix((ROGER[0] - 0.1, ROGER[1] - 1.55, 1.36), (ROGER[0] - 0.1, ROGER[1] - 1.35, 1.38), lisse(u)), TETE + Vector((0, 0, -0.1)), 40)
        pose_roger(tv, sourcils=0.9, buste=0.18 * lisse(at(tv, T_PRES, T_PRES + 0.4)), bras_g=(0.9, 0.2, 1.6), tete=(-0.12, 0.0, 0.18))
        return "E", False, 0.0
    if tv < T_HAUT + 0.25:  # F : le gond du haut, la porte s'ouvre doucement (« tu ouvres doucement »)
        u = at(tv, T_P1, T_HAUT + 0.25)
        visee(mix((-0.55, 0.62, 1.86), (-0.5, 0.68, 1.84), u), (-0.1, 1.12, 1.62), 40)   # gond dans le tiers haut
        R.poser(pos=(5, 5, -5))
        return "F", False, 0.55 * lisse(at(tv, T_OUV - 0.1, T_OUV + 1.4))
    # G : la caméra descend du gond du haut au gond du bas (« en haut, ou en bas ? »)
    u = lisse(at(tv, T_HAUT + 0.25, T_BAS - 0.05))
    visee(mix((-0.5, 0.68, 1.84), (-0.55, 0.55, 0.5), u), mix((-0.1, 1.12, 1.62), (-0.1, 1.12, 0.17), u), mix((40,), (36,), u)[0])
    R.poser(pos=(5, 5, -5))
    return "G", False, 0.55


# ---------------------------------------------------------------- rendu
infos = {}
chemin_json = os.path.join(DOSSIER, "images.json")
if os.path.exists(chemin_json):
    infos = json.load(open(chemin_json))
f0, f1 = int(round(T0 * FPS)), int(round(T1 * FPS))
for f in range(f0, f1, PAS):
    t = f / FPS; tv = t - OFF
    nom, nuit, angle = plan(tv)
    decor_porte.eclairage(dec, nuit)
    fond.inputs[0].default_value = (0.05, 0.08, 0.16, 1) if nuit else (0.55, 0.6, 0.7, 1)
    fond.inputs[1].default_value = 0.12 if nuit else 0.15
    dec["pivot"].rotation_euler = (0, 0, -angle)
    bpy.context.view_layer.update()
    gonds = []
    for p in dec["gonds"]:
        v = world_to_camera_view(sc, cam, Vector(p))
        gonds.append([round(v.x * 1080, 1), round((1 - v.y) * 1920, 1), round(v.z, 3)])
    infos[str(f)] = {"plan": nom, "nuit": nuit, "gonds": gonds}
    sc.render.filepath = os.path.join(DOSSIER, f"f_{f:05d}.png")
    bpy.ops.render.render(write_still=True)
    if f % 30 == 0:
        print(f"image {f} (t = {t:.2f} s, plan {nom})", flush=True)
json.dump(infos, open(chemin_json, "w"))
print("fini", flush=True)
