"""Vidéo Blender (≈ 28 s) : « Arrête de tenir ce clou ! » — la pince à linge qui tient le clou à la place des doigts.
Usage : blender -b -noaudio --python episode_clou.py -- <dossier> <t0> <t1> [pas=1] [pourcent=67]
Temps des mots : w_clou.py (dossier ../clou). Écrit les images et images.json (plan, points 2D pour l'habillage)."""
import bpy, sys, os, math, json
from mathutils import Vector
ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI); sys.path.insert(0, os.path.join(ICI, "..", "clou"))
import roger, decor_porte as dp
from w_clou import WORDS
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
        if w.strip(",.…:;?! ").lower() == mot.lower():
            c += 1
            if c == n:
                return s
    raise KeyError(mot)


T_PRENDS, T_PINCES, T_TIENS, T_LA, T_DOIGTS = K("Prends"), K("pinces"), K("tiens"), K("là"), K("doigts")
T_PREMIER, T_DOUX, T_SI, T_POUCE, T_APRES, T_RETIRES, T_FINIS, T_BON = (K("Premier"), K("doux"), K("si"), K("pouce"),
                                                                       K("Après"), K("retires"), K("finis"), K("Bon"))
FIN = WORDS[-1][2]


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
    for b in (1.1, 4.2, 7.6, 11.3, 14.8, 18.9, 22.4, 26.0, 29.5):
        if b <= tv < b + 0.16:
            return math.sin(math.pi * (tv - b) / 0.16)
    return 0.0


def parle(tv): return any(s <= tv < e for w, s, e in WORDS)


# ---------------------------------------------------------------- décor : atelier, établi, planche
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
M = dp._mat
mur = M("A_mur", (0.78, 0.84, 0.86), 0.85, motif=("enduit",))
sol = M("A_sol", (0.35, 0.34, 0.33), 0.8, motif=("enduit",))
hetre = M("A_hetre", (0.72, 0.52, 0.3), 0.45, motif=("bois", (0.74, 0.54, 0.32), (0.62, 0.42, 0.22), 10.0))
sapin = M("A_sapin", (0.86, 0.7, 0.48), 0.5, motif=("bois", (0.88, 0.72, 0.5), (0.76, 0.58, 0.36), 18.0))
acier = M("A_acier", (0.78, 0.79, 0.8), 0.28, metal=1.0)
acier_sombre = M("A_acier_sombre", (0.25, 0.26, 0.28), 0.35, metal=1.0)
manche = M("A_manche", (0.62, 0.36, 0.16), 0.45, motif=("bois", (0.64, 0.38, 0.17), (0.5, 0.28, 0.12), 25.0))
pince_bois = M("A_pince", (0.93, 0.8, 0.58), 0.55)
peau = roger._mat("R_peau", (0.86, 0.58, 0.45), 0.42, sss=0.25)
pull = roger._mat("R_pull", (0.95, 0.66, 0.06), 0.9, bosses=("jean", 160.0, 0.12))
panneau = M("A_panneau", (0.55, 0.42, 0.28), 0.7)
bidon_r = M("A_bidon_r", (0.75, 0.15, 0.12), 0.4)
bidon_b = M("A_bidon_b", (0.15, 0.35, 0.7), 0.4)

B = dp._boite
B("sol", (0, 0, -0.025), (8, 8, 0.05), sol, chanfrein=0)
B("mur_fond", (0, 1.25, 1.5), (8, 0.1, 3.0), mur, chanfrein=0)
B("etabli_plateau", (0, 0.05, 0.825), (1.8, 0.75, 0.05), hetre, chanfrein=0.01)
for x in (-0.82, 0.82):
    for y in (-0.27, 0.37):
        B(f"etabli_pied_{x}_{y}", (x, y, 0.4), (0.07, 0.07, 0.8), hetre, chanfrein=0.006)
B("etabli_traverse", (0, 0.37, 0.18), (1.7, 0.05, 0.08), hetre, chanfrein=0.006)
B("panneau_outils", (0, 1.19, 1.55), (1.6, 0.02, 0.8), panneau, chanfrein=0.004)
for k, (x, z, dim) in enumerate(((-0.55, 1.6, (0.04, 0.02, 0.45)), (-0.4, 1.62, (0.03, 0.02, 0.38)), (0.45, 1.55, (0.22, 0.02, 0.05)),
                                 (0.6, 1.72, (0.03, 0.02, 0.3)), (-0.15, 1.75, (0.25, 0.02, 0.03)))):
    B(f"outil_mur_{k}", (x, 1.17, z), dim, acier_sombre, chanfrein=0.003)
B("etagere", (0.0, 1.05, 2.1), (1.4, 0.3, 0.03), hetre, chanfrein=0.004)
dp._cyl("bidon_1", (-0.4, 1.05, 2.23), 0.09, 0.22, bidon_r)
dp._cyl("bidon_2", (-0.15, 1.05, 2.21), 0.08, 0.18, bidon_b)
dp._cyl("bocal", (0.35, 1.05, 2.2), 0.06, 0.16, acier)
planche = B("planche", (0.0, 0.0, 0.88), (0.6, 0.22, 0.06), sapin, chanfrein=0.004)
PLANCHE_Z = 0.91


def vide(nom, parent=None):
    o = bpy.data.objects.new(nom, None); sc.collection.objects.link(o); o.parent = parent; return o


# clou (exagéré pour se lire sur un téléphone) : origine = dessous de la tête, pointe vers -Z
L_CLOU = 0.1
clou = vide("clou")
dp._cyl("clou_tige", (0, 0, -L_CLOU / 2), 0.004, L_CLOU, acier, parent=clou, n=16)
dp._cyl("clou_tete", (0, 0, 0.002), 0.011, 0.004, acier, parent=clou, n=24)
bpy.ops.mesh.primitive_cone_add(radius1=0.004, radius2=0.0, depth=0.012, vertices=16, location=(0, 0, -L_CLOU - 0.006), rotation=(math.pi, 0, 0))
pointe = bpy.context.object; pointe.data.materials.append(acier); pointe.parent = clou

# marteau : origine = poignet ; manche vers -X, tête à x = -0.3
marteau = vide("marteau")
dp._cyl("marteau_manche", (-0.15, 0, 0), 0.013, 0.32, manche, parent=marteau, rot=(0, math.radians(90), 0))
B("marteau_tete", (-0.31, 0, 0.0), (0.04, 0.04, 0.14), acier, parent=marteau, chanfrein=0.006)
dp._cyl("marteau_face", (-0.31, 0, -0.072), 0.022, 0.012, acier, parent=marteau)
main_m = roger._sphere("main_marteau", 0.05, peau, marteau, loc=(-0.03, 0, 0), ech=(1.1, 0.9, 1.0))
roger._sphere("main_marteau_pouce", 0.02, peau, marteau, loc=(-0.06, -0.035, 0.02), ech=(1.4, 1, 1))
dp._cyl("manche_pull_m", (0.12, 0, 0.0), 0.05, 0.2, pull, parent=marteau, rot=(0, math.radians(90), 0))

# main qui tient le clou (mauvais geste) : pouce et index qui pincent la tige ; origine = point de pincement
main_c = vide("main_clou")
roger._sphere("main_clou_paume", 0.05, peau, main_c, loc=(0.0, 0.065, 0.01), ech=(1.0, 0.8, 1.0))
for nom, loc, rot in (("index", (-0.012, 0.03, 0.0), (math.radians(90), 0, 0.25)), ("pouce", (0.012, 0.03, -0.004), (math.radians(90), 0, -0.25)),
                      ("majeur", (-0.03, 0.035, -0.012), (math.radians(80), 0, 0.4))):
    bpy.ops.mesh.primitive_cylinder_add(radius=0.012, depth=0.055, vertices=16, location=(0, 0, 0))
    o = bpy.context.object; o.name = f"main_clou_{nom}"; o.data.materials.append(peau); o.rotation_euler = rot
    o.parent = main_c; o.location = loc
    b = o.modifiers.new("b", "BEVEL"); b.width = 0.01; b.segments = 4; b.limit_method = "NONE"
    for p in o.data.polygons:
        p.use_smooth = True
dp._cyl("manche_pull_c", (0.0, 0.16, 0.03), 0.048, 0.16, pull, parent=main_c, rot=(math.radians(80), 0, 0))

# pince à linge : origine = mâchoire (là où passe le clou), corps vers +Y
pince = vide("pince")
for s in (-1, 1):
    B(f"pince_branche_{s}", (s * 0.012, 0.075, 0.0), (0.014, 0.15, 0.024), pince_bois, parent=pince, chanfrein=0.003)
dp._cyl("pince_ressort", (0, 0.085, 0.0), 0.006, 0.05, acier, parent=pince, rot=(0, math.radians(90), 0))
dp._cyl("pince_ressort_b", (0, 0.085, 0.0), 0.013, 0.032, acier, parent=pince, rot=(0, math.radians(90), 0), n=24)
# main qui tient le bout de la pince
main_p = vide("main_pince")
roger._sphere("main_pince_paume", 0.05, peau, main_p, loc=(0.0, 0.0, 0.0), ech=(1.0, 1.0, 0.85))
roger._sphere("main_pince_pouce", 0.02, peau, main_p, loc=(0.035, -0.035, 0.01), ech=(1.0, 1.5, 1.0))
dp._cyl("manche_pull_p", (0.0, 0.12, 0.03), 0.048, 0.16, pull, parent=main_p, rot=(math.radians(80), 0, 0))

R = roger.construire()
cam = bpy.data.objects.new("camera", bpy.data.cameras.new("camera")); sc.collection.objects.link(cam); sc.camera = cam
cam.data.sensor_width = 36
w = bpy.data.worlds.new("monde"); sc.world = w; w.use_nodes = True
fond = w.node_tree.nodes["Background"]; fond.inputs[0].default_value = (0.6, 0.65, 0.72, 1); fond.inputs[1].default_value = 0.08


def lum(nom, type_, loc, rot, energie, taille, couleur):
    dat = bpy.data.lights.new(nom, type_); dat.energy = energie; dat.color = couleur
    if type_ == "AREA":
        dat.size = taille
    else:
        dat.shadow_soft_size = taille
    o = bpy.data.objects.new(nom, dat); sc.collection.objects.link(o); o.location = loc; o.rotation_euler = rot
    return o


lum("fenetre", "AREA", (-2.0, -2.0, 2.2), (math.radians(60), 0, math.radians(-45)), 70, 2.5, (1.0, 0.95, 0.88))
lum("plafonnier", "AREA", (0.0, -0.2, 2.9), (0, 0, 0), 22, 1.6, (1.0, 0.92, 0.8))
lum("contre", "AREA", (1.8, -1.8, 1.5), (math.radians(70), 0, math.radians(50)), 18, 2.0, (0.85, 0.9, 1.0))
lum("lampe_etabli", "AREA", (0.3, -0.5, 1.5), (math.radians(35), 0, 0), 4, 0.5, (1.0, 0.85, 0.65))

sc.render.engine = "BLENDER_EEVEE"
ee = sc.eevee; ee.taa_render_samples = 8; ee.use_gtao = True; ee.gtao_distance = 0.3; ee.use_soft_shadows = True
ee.use_bloom = True; ee.bloom_intensity = 0.03; ee.shadow_cube_size = "1024"; ee.shadow_cascade_size = "2048"
sc.view_settings.view_transform = "Standard"; sc.view_settings.look = "None"
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1080, 1920, PCT
sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_mode = "RGB"

ROGER = (0.0, 0.62, 0.0)
TETE = Vector((ROGER[0], ROGER[1], 1.47))
CACHE = (5, 5, -5)


def visee(pos, cible, focale):
    cam.location = pos
    cam.rotation_euler = (Vector(cible) - Vector(pos)).to_track_quat("-Z", "Y").to_euler()
    cam.data.lens = focale


def pose_roger(tv, pos=ROGER, **extra):
    tete = extra.pop("tete", (0.0, 0.0, 0.0))
    hoche = 0.05 * math.sin(tv * 7.0) if parle(tv) else 0.0
    lacet = math.atan2(cam.location[0] - pos[0], -(cam.location[1] - pos[1]))
    p = dict(pos=pos, lacet=lacet, bouche=bouche(tv), paupieres=paupieres(tv), respire=0.5 + 0.5 * math.sin(tv * 2.2),
             tete=(tete[0] + hoche, tete[1], tete[2]))
    p.update(extra)
    R.poser(**p)


def main_d():
    bpy.context.view_layer.update()
    return bpy.data.objects["Roger_main_d"].matrix_world.copy()


def cache(*objs):
    for o in objs:
        o.location = CACHE


def coups(tv, debut, periode, haut, n=99):
    """Angle du marteau (rad) : lever doux puis frappe rapide ; renvoie (angle, impact 0/1 juste après la frappe)."""
    if tv < debut:
        return haut * 0.6, 0.0
    k = int((tv - debut) / periode)
    if k >= n:
        return 0.0, 0.0
    u = (tv - debut) / periode - k
    if u < 0.6:
        return haut * lisse(u / 0.6), 0.0
    if u < 0.75:
        v = (u - 0.6) / 0.15; return haut * (1 - v * v), 0.0
    return 0.0, 1.0


def poser_marteau(angle, tete_clou, dy=0.0):
    marteau.location = Vector((tete_clou.x + 0.31, tete_clou.y + dy, tete_clou.z + 0.078))
    marteau.rotation_euler = (0, angle, 0)


# ---------------------------------------------------------------- plans (tv = temps de la voix)
ETAT = {"enfonce": 0.0}


def enfonce(tv):
    """Profondeur du clou dans la planche (m) selon l'histoire : posé, petit coup, grands coups."""
    d = 0.012                                   # le clou tient à peine
    if tv >= T_PREMIER:
        d += 0.012 * lisse(at(tv, T_DOUX - 0.1, T_DOUX + 0.2))      # premier coup doux : il tient debout
    if tv >= T_FINIS:
        d += 0.072 * lisse(at(tv, T_FINIS, T_FINIS + 2.2))          # grands coups : à fleur
    return d


def plan(tv):
    d = enfonce(tv)
    base = Vector((0.0, 0.0, PLANCHE_Z))
    clou.location = base + Vector((0, 0, L_CLOU - d)); clou.rotation_euler = (0, 0, 0)
    tc = clou.location.copy()
    milieu = tc + Vector((0, 0, -(L_CLOU - d) * 0.5))
    if tv < T_PRENDS:          # A : les doigts tiennent le clou, le marteau tombe tout près ; Roger crie « Arrête »
        u = at(tv, -OFF, T_PRENDS)
        visee(mix((0.3, -0.42, 1.06), (0.24, -0.34, 1.02), lisse(u)), (0.03, 0.02, 0.985), 42)
        main_c.location = tc + Vector((0, 0, -0.025)); main_c.rotation_euler = (0, 0, 0)
        a, _ = coups(tv, -OFF, 0.55, 1.0, n=2)
        if tv > -OFF + 1.1:                    # 3e frappe arrêtée net à quelques cm des doigts
            a = 0.9 * (1 - lisse(at(tv, -OFF + 1.1, -OFF + 1.35))) + 0.35
        poser_marteau(a, tc)
        R.poser(pos=CACHE); cache(pince, main_p)
        return "A"
    if tv < T_PINCES:          # B : Roger montre la pince à linge
        visee((ROGER[0] + 0.25, ROGER[1] - 1.75, 1.38), TETE + Vector((0.05, 0, -0.25)), 42)
        pose_roger(tv, sourcils=0.6, bras_d=(1.25, 0.15, 1.0), tete=(0.05, 0.0, -0.08))
        Md = main_d(); pince.location = Md.translation + Vector((0.0, -0.09, 0.07)); pince.rotation_euler = (math.radians(70), 0, tv * 0.6)
        pince.scale = (1.6, 1.6, 1.6)
        cache(main_c, main_p); poser_marteau(0.6, Vector(CACHE))
        return "B"
    pince.scale = (1, 1, 1)
    if tv < T_LA:              # C : gros plan, la pince prend le clou au milieu ; la main tient le bout
        u = at(tv, T_PINCES, T_LA)
        glisse = 1 - lisse(at(tv, T_PINCES, T_PINCES + 0.8))
        pince.location = milieu + Vector((0, 0.12 * glisse, 0)); pince.rotation_euler = (0, 0, 0)
        main_p.location = pince.location + Vector((0, 0.165, 0.0))
        visee(mix((0.3, -0.32, 1.05), (0.25, -0.26, 1.01), u), (0.0, 0.07, 0.975), 42)
        R.poser(pos=CACHE); cache(main_c); poser_marteau(0.7, Vector(CACHE))
        return "C"
    pince.location = milieu; pince.rotation_euler = (0, 0, 0)
    main_p.location = pince.location + Vector((0, 0.165, 0.0))
    cache(main_c)
    if tv < T_PREMIER:         # D : plan large, le marteau au-dessus du clou, les doigts loin
        u = at(tv, T_LA, T_PREMIER)
        visee(mix((0.55, -0.72, 1.2), (0.48, -0.64, 1.16), u), (0.05, 0.1, 1.0), 34)
        poser_marteau(0.7 + 0.1 * math.sin(tv * 3), tc)
        R.poser(pos=CACHE)
        return "D"
    if tv < T_SI:              # E : premier coup tout doux
        u = at(tv, T_PREMIER, T_SI)
        visee(mix((0.34, -0.4, 1.0), (0.3, -0.34, 0.98), u), (0.03, 0.04, 0.98), 42)
        if tv < T_DOUX - 0.1:
            a = 0.45 * lisse(at(tv, T_PREMIER, T_DOUX - 0.3))
        elif tv < T_DOUX + 0.05:
            a = 0.45 * (1 - lisse(at(tv, T_DOUX - 0.1, T_DOUX + 0.05)))
        else:
            a = 0.12 * lisse(at(tv, T_DOUX + 0.1, T_DOUX + 0.6))
        poser_marteau(a, tc)
        R.poser(pos=CACHE)
        return "E"
    if tv < T_APRES:           # F : coup raté : le marteau tombe sur la pince, la main ne craint rien
        u = at(tv, T_SI, T_APRES)
        visee(mix((0.42, -0.5, 1.06), (0.37, -0.44, 1.03), u), (0.03, 0.07, 0.98), 40)
        t_rate = T_SI + 0.55
        if tv < t_rate - 0.12:
            a = 0.9 * lisse(at(tv, T_SI, t_rate - 0.2))
        elif tv < t_rate:
            a = 0.9 * (1 - at(tv, t_rate - 0.12, t_rate))
        else:
            a = 0.25 * lisse(at(tv, t_rate + 0.1, t_rate + 0.7))
        cible = Vector((tc.x, tc.y + 0.05, milieu.z + 0.012 - 0.078 + 0.078))
        marteau.location = Vector((cible.x + 0.31, cible.y, milieu.z + 0.012 + 0.078)); marteau.rotation_euler = (0, a, 0)
        choc = at(tv, t_rate, t_rate + 0.12) * (1 - at(tv, t_rate + 0.12, t_rate + 0.4))
        pince.rotation_euler = (-0.25 * choc, 0, 0)
        R.poser(pos=CACHE)
        return "F"
    if tv < T_BON:             # G : on retire la pince, grands coups : le clou à fleur (preuve)
        u = at(tv, T_APRES, T_BON)
        retire = lisse(at(tv, T_RETIRES, T_RETIRES + 0.6))
        pince.location = milieu + Vector((0, 0.25 * retire, 0.08 * retire))
        main_p.location = pince.location + Vector((0, 0.165, 0.0))
        visee(mix((0.48, -0.55, 1.08), (0.36, -0.42, 1.0), lisse(u)), (0.03, 0.04, 0.97), 40)
        if tv < T_FINIS:
            a = 0.6 * lisse(at(tv, T_APRES, T_FINIS))
        else:
            a, _ = coups(tv, T_FINIS - 0.1, 0.45, 1.1, n=5)
        poser_marteau(a, tc)
        R.poser(pos=CACHE)
        return "G"
    # H : Roger pose la question, marteau à la main
    u = at(tv, T_BON, FIN + 1.0)
    cache(pince, main_p)
    visee(mix((ROGER[0] + 0.25, ROGER[1] - 1.85, 1.45), (ROGER[0] + 0.2, ROGER[1] - 1.6, 1.46), lisse(u)), TETE + Vector((0, 0, -0.12)), 45)
    pose_roger(tv, sourcils=0.7, bras_g=(0.6, 0.6, 1.2), bras_d=(0.6, 0.6, 1.2), tete=(0.0, 0.0, 0.12))
    poser_marteau(0.0, Vector(CACHE))
    return "H"


# ---------------------------------------------------------------- rendu
infos = {}
chemin_json = os.path.join(DOSSIER, "images.json")
if os.path.exists(chemin_json):
    infos = json.load(open(chemin_json))
f0, f1 = int(round(T0 * FPS)), int(round(T1 * FPS))
for f in range(f0, f1, PAS):
    t = f / FPS; tv = t - OFF
    nom = plan(tv)
    bpy.context.view_layer.update()
    pts = {}
    tete_m = marteau.matrix_world @ Vector((-0.31, 0, -0.07))
    doigts = main_c.matrix_world @ Vector((0, 0.03, 0))
    for cle, p in (("tete_clou", clou.location.copy()), ("marteau", tete_m), ("doigts", doigts),
                   ("main_pince", main_p.location.copy()), ("pince", pince.location.copy())):
        v = world_to_camera_view(sc, cam, p)
        pts[cle] = [round(v.x * 1080, 1), round((1 - v.y) * 1920, 1), round(v.z, 3)]
    infos[str(f)] = {"plan": nom, "points": pts}
    sc.render.filepath = os.path.join(DOSSIER, f"f_{f:05d}.png")
    bpy.ops.render.render(write_still=True)
    if f % 30 == 0:
        print(f"image {f} (t = {t:.2f} s, plan {nom})", flush=True)
    json.dump(infos, open(chemin_json, "w")) if f % 60 == 0 else None
json.dump(infos, open(chemin_json, "w"))
print("fini", flush=True)
