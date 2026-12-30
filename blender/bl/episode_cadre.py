"""Vidéo Blender (≈ 28 s) : « Range ce mètre ! » — le ruban de masquage qui reporte les attaches du cadre sur le mur.
Usage : blender -b -noaudio --python episode_cadre.py -- <dossier> <t0> <t1> [pas=1] [pourcent=67]
Temps des mots : w_cadre.py (dossier ../cadre). Écrit les images et images.json (plan, points 2D pour l'habillage)."""
import bpy, sys, os, math, json
from mathutils import Vector, Matrix
ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI); sys.path.insert(0, os.path.join(ICI, "..", "cadre"))
import roger, decor_porte as dp
from w_cadre import WORDS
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


T_PRENDS, T_COLLES, T_LA, T_CRAYON, T_TROUS = K("Prends"), K("colles"), K("là"), K("crayon"), K("trous")
T_DECOLLES, T_NIVEAU, T_DROIT, T_PLANTES, T_FRANCH = K("décolles"), K("niveau"), K("droit"), K("plantes"), K("Franchement")
T_ARRACHES, T_ACCROCHES, T_PREMIER, T_BON = K("l'arraches"), K("accroches"), K("premier"), K("Bon")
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


# ---------------------------------------------------------------- décor : salon, mur, table
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
M = dp._mat
mur = M("C_mur", (0.80, 0.78, 0.70), 0.85, motif=("enduit",))
parquet = M("C_parquet", (0.6, 0.42, 0.25), 0.5, motif=("parquet", (0.62, 0.44, 0.26), (0.52, 0.35, 0.2)))
plinthe = M("C_plinthe", (0.95, 0.95, 0.93), 0.5)
chene = M("C_chene", (0.55, 0.36, 0.2), 0.45, motif=("bois", (0.58, 0.38, 0.21), (0.45, 0.28, 0.15), 14.0))
moulure = M("C_moulure", (0.12, 0.1, 0.09), 0.35)
passe = M("C_passe", (0.96, 0.95, 0.92), 0.7)
ciel = M("C_ciel", (0.35, 0.62, 0.9), 0.6)
colline = M("C_colline", (0.25, 0.6, 0.3), 0.6)
colline2 = M("C_colline2", (0.15, 0.45, 0.22), 0.6)
soleil = M("C_soleil", (1.0, 0.82, 0.2), 0.5, emission=((1.0, 0.8, 0.2), 0.4))
carton = M("C_carton", (0.55, 0.42, 0.28), 0.9)
laiton = M("C_laiton", (0.85, 0.65, 0.3), 0.3, metal=1.0)
acier = M("C_acier", (0.78, 0.79, 0.8), 0.28, metal=1.0)
ruban_m = M("C_ruban", (0.93, 0.86, 0.62), 0.85)
noir = M("C_trou", (0.03, 0.03, 0.03), 0.9)
jaune = M("C_jaune", (0.98, 0.78, 0.05), 0.4)
noir_mat = M("C_noir", (0.08, 0.08, 0.09), 0.5)
vert = M("C_niveau", (0.2, 0.7, 0.3), 0.4)
fiole = M("C_fiole", (0.75, 0.95, 0.35), 0.15, emission=((0.6, 0.9, 0.2), 0.6))
bulle_m = M("C_bulle", (1.0, 1.0, 1.0), 0.1, emission=((1, 1, 1), 1.5))
rose = M("C_gomme", (0.95, 0.55, 0.6), 0.6)
bois_crayon = M("C_bois_crayon", (0.92, 0.78, 0.55), 0.6)
canape = M("C_canape", (0.25, 0.35, 0.5), 0.9)
peau = roger._mat("R_peau", (0.86, 0.58, 0.45), 0.42, sss=0.25)
pull = roger._mat("R_pull", (0.95, 0.66, 0.06), 0.9, bosses=("jean", 160.0, 0.12))

B, CY = dp._boite, dp._cyl
MUR_Y = 0.95                                   # face avant du mur
B("sol", (0, 0, -0.025), (10, 10, 0.05), parquet, chanfrein=0)
B("mur_fond", (0, MUR_Y + 0.05, 1.5), (10, 0.1, 3.0), mur, chanfrein=0)
B("plinthe", (0, MUR_Y - 0.01, 0.05), (10, 0.02, 0.1), plinthe, chanfrein=0.003)
B("canape_assise", (-0.3, 0.6, 0.22), (1.6, 0.6, 0.44), canape, chanfrein=0.05)
B("canape_dos", (-0.3, 0.85, 0.55), (1.6, 0.16, 0.5), canape, chanfrein=0.05)
for x in (-1.15, 0.55):
    B(f"canape_bras_{x}", (x, 0.6, 0.38), (0.16, 0.6, 0.3), canape, chanfrein=0.05)
# deuxième cadre déjà accroché (petit) pour le décor
B("deco_cadre", (-1.35, MUR_Y - 0.012, 1.6), (0.3, 0.02, 0.38), moulure, chanfrein=0.004)
B("deco_toile", (-1.35, MUR_Y - 0.023, 1.6), (0.24, 0.005, 0.32), M("C_toile2", (0.85, 0.45, 0.35), 0.7), chanfrein=0)
# table (atelier du plan C/D)
TX = 2.6
B("table", (TX, 0.0, 0.72), (1.1, 0.8, 0.04), chene, chanfrein=0.006)
for x in (-0.5, 0.5):
    for y in (-0.35, 0.35):
        B(f"table_pied_{x}_{y}", (TX + x, y, 0.35), (0.05, 0.05, 0.7), chene, chanfrein=0.004)
TABLE_Z = 0.74


def vide(nom, parent=None):
    o = bpy.data.objects.new(nom, None); sc.collection.objects.link(o); o.parent = parent; return o


# cadre : origine au centre, image vers -Y local, dos vers +Y local ; attaches au dos à z = +ATT_Z
CW, CH, CT = 0.56, 0.44, 0.03
ATT_X, ATT_Z = 0.17, 0.13
cadre = vide("cadre")
for nom, c, d in (("haut", (0, 0, CH / 2 - 0.025), (CW, CT, 0.05)), ("bas", (0, 0, -CH / 2 + 0.025), (CW, CT, 0.05)),
                  ("g", (-CW / 2 + 0.025, 0, 0), (0.05, CT, CH)), ("d", (CW / 2 - 0.025, 0, 0), (0.05, CT, CH))):
    B(f"cadre_{nom}", c, d, moulure, parent=cadre, chanfrein=0.006)
B("cadre_passe", (0, 0.002, 0), (CW - 0.09, 0.006, CH - 0.09), passe, parent=cadre, chanfrein=0)
B("cadre_ciel", (0, -0.002, 0.02), (CW - 0.17, 0.004, CH - 0.2), ciel, parent=cadre, chanfrein=0)
CY("cadre_soleil", (0.09, -0.006, 0.07), 0.035, 0.004, soleil, parent=cadre, rot=(math.radians(90), 0, 0))
bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=(0, 0, 0))
o = bpy.context.object; o.name = "cadre_colline"; o.data.materials.append(colline); o.scale = (0.16, 0.004, 0.08)
o.parent = cadre; o.location = (-0.06, -0.005, -0.08)
bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=(0, 0, 0))
o = bpy.context.object; o.name = "cadre_colline2"; o.data.materials.append(colline2); o.scale = (0.14, 0.004, 0.06)
o.parent = cadre; o.location = (0.1, -0.006, -0.1)
B("cadre_masque_bas", (0, -0.007, -0.12), (CW - 0.17, 0.006, 0.04), passe, parent=cadre, chanfrein=0)
B("cadre_dos", (0, CT / 2 - 0.004, 0), (CW - 0.04, 0.006, CH - 0.04), carton, parent=cadre, chanfrein=0)
for s in (-1, 1):   # attaches : petites plaques en laiton avec un trou
    B(f"cadre_attache_{s}", (s * ATT_X, CT / 2 + 0.001, ATT_Z), (0.03, 0.004, 0.022), laiton, parent=cadre, chanfrein=0.002)
    CY(f"cadre_attache_trou_{s}", (s * ATT_X, CT / 2 + 0.0035, ATT_Z), 0.0055, 0.002, noir, parent=cadre, rot=(math.radians(90), 0, 0))

# ruban de masquage : bande, origine au centre ; face visible vers -Y local ; deux trous aux attaches
ruban = vide("ruban")
B("ruban_bande", (0, 0, 0), (0.46, 0.0025, 0.045), ruban_m, parent=ruban, chanfrein=0.0)
trous = []
for s in (-1, 1):
    t = CY(f"ruban_trou_{s}", (s * ATT_X, -0.0016, 0), 0.0095, 0.0012, noir, parent=ruban, rot=(math.radians(90), 0, 0))
    trous.append(t)
# rouleau de ruban (dans la main)
rouleau = vide("rouleau")
bpy.ops.mesh.primitive_torus_add(major_radius=0.045, minor_radius=0.018, location=(0, 0, 0), rotation=(math.radians(90), 0, 0))
o = bpy.context.object; o.name = "rouleau_tore"; o.data.materials.append(ruban_m); o.scale = (1, 1, 1); o.parent = rouleau
for p in o.data.polygons:
    p.use_smooth = True
CY("rouleau_carton", (0, 0, 0), 0.03, 0.036, carton, parent=rouleau, rot=(math.radians(90), 0, 0))

# mètre ruban (mauvais geste) : boîtier jaune + lame
metre = vide("metre")
B("metre_boite", (0, 0, 0), (0.075, 0.035, 0.075), jaune, parent=metre, chanfrein=0.012)
CY("metre_bouton", (0, -0.019, 0.0), 0.016, 0.006, noir_mat, parent=metre, rot=(math.radians(90), 0, 0))
metre.scale = (1.4, 1.4, 1.4)
lame = B("metre_lame", (0, 0, 0.5), (0.022, 0.003, 1.0), jaune, parent=metre, chanfrein=0)
for k in range(10):   # graduations
    B(f"metre_grad_{k}", (0.006, -0.002, 0.1 * k + 0.05), (0.01, 0.001, 0.004), noir_mat, parent=lame, chanfrein=0)
main_metre = vide("main_metre")
roger._sphere("main_metre_paume", 0.05, peau, main_metre, loc=(0.0, 0.0, 0.0), ech=(1.0, 0.9, 1.1))
roger._sphere("main_metre_pouce", 0.02, peau, main_metre, loc=(0.03, -0.04, 0.02), ech=(1.0, 1.4, 1.0))
CY("manche_pull_metre", (0.0, 0.0, -0.14), 0.048, 0.18, pull, parent=main_metre)

# crayon
crayon = vide("crayon")
CY("crayon_corps", (0, 0, 0.09), 0.006, 0.16, jaune, parent=crayon, n=6)
bpy.ops.mesh.primitive_cone_add(radius1=0.006, radius2=0.0012, depth=0.02, vertices=12, location=(0, 0, 0.0))
o = bpy.context.object; o.data.materials.append(bois_crayon); o.parent = crayon; o.rotation_euler = (math.pi, 0, 0); o.location = (0, 0, 0.0)
CY("crayon_gomme", (0, 0, 0.175), 0.0062, 0.015, rose, parent=crayon)
main_crayon = vide("main_crayon")
roger._sphere("main_crayon_paume", 0.045, peau, main_crayon, loc=(0, 0, 0), ech=(1.0, 1.0, 0.9))

# niveau à bulle : origine au centre de la règle
niveau = vide("niveau")
B("niveau_corps", (0, 0, 0), (0.42, 0.03, 0.05), vert, parent=niveau, chanfrein=0.004)
B("niveau_fenetre", (0, -0.016, 0), (0.07, 0.004, 0.026), noir_mat, parent=niveau, chanfrein=0.002)
CY("niveau_fiole", (0, -0.019, 0), 0.008, 0.06, fiole, parent=niveau, rot=(0, math.radians(90), 0), n=16)
bulle = roger._sphere("niveau_bulle", 0.0075, bulle_m, niveau, loc=(0, -0.026, 0), ech=(1.5, 0.6, 0.9))
for s in (-1, 1):
    B(f"niveau_repere_{s}", (s * 0.012, -0.024, 0), (0.002, 0.002, 0.024), noir_mat, parent=niveau, chanfrein=0)
main_niveau = vide("main_niveau")
roger._sphere("main_niveau_paume", 0.05, peau, main_niveau, loc=(0, 0, 0), ech=(1.1, 0.9, 1.0))
CY("manche_pull_niveau", (0.15, 0.0, -0.03), 0.048, 0.2, pull, parent=main_niveau, rot=(0, math.radians(80), 0))

# crochets X (laiton) : origine sur le mur
crochets = []
for s in (-1, 1):
    c = vide(f"crochet_{s}")
    B(f"crochet_plaque_{s}", (0, -0.002, 0.012), (0.018, 0.004, 0.03), laiton, parent=c, chanfrein=0.002)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.008, minor_radius=0.0025, location=(0, 0, 0), rotation=(0, math.radians(90), 0))
    o = bpy.context.object; o.data.materials.append(laiton); o.parent = c; o.location = (0, -0.009, -0.002); o.scale = (1, 1, 1)
    CY(f"crochet_clou_{s}", (0, -0.006, 0.022), 0.0025, 0.012, acier, parent=c, rot=(math.radians(90), 0, 0), n=12)
    c.scale = (1.6, 1.6, 1.6)
    crochets.append(c)

R = roger.construire()
cam = bpy.data.objects.new("camera", bpy.data.cameras.new("camera")); sc.collection.objects.link(cam); sc.camera = cam
cam.data.sensor_width = 36
w = bpy.data.worlds.new("monde"); sc.world = w; w.use_nodes = True
fond = w.node_tree.nodes["Background"]; fond.inputs[0].default_value = (0.6, 0.65, 0.72, 1); fond.inputs[1].default_value = 0.1


def lum(nom, type_, loc, rot, energie, taille, couleur):
    dat = bpy.data.lights.new(nom, type_); dat.energy = energie; dat.color = couleur
    if type_ == "AREA":
        dat.size = taille
    else:
        dat.shadow_soft_size = taille
    o = bpy.data.objects.new(nom, dat); sc.collection.objects.link(o); o.location = loc; o.rotation_euler = rot
    return o


lum("fenetre", "AREA", (-2.2, -2.2, 2.4), (math.radians(60), 0, math.radians(-45)), 90, 2.5, (1.0, 0.95, 0.88))
lum("plafonnier", "AREA", (0.0, -0.3, 2.9), (0, 0, 0), 30, 1.8, (1.0, 0.92, 0.8))
lum("contre", "AREA", (1.8, -1.8, 1.6), (math.radians(70), 0, math.radians(50)), 25, 2.0, (0.85, 0.9, 1.0))
lum("table_lampe", "AREA", (TX, -0.3, 1.8), (math.radians(15), 0, 0), 6, 1.2, (1.0, 0.95, 0.85))

sc.render.engine = "BLENDER_EEVEE"
ee = sc.eevee; ee.taa_render_samples = 8; ee.use_gtao = True; ee.gtao_distance = 0.3; ee.use_soft_shadows = True
ee.use_bloom = True; ee.bloom_intensity = 0.03; ee.shadow_cube_size = "1024"; ee.shadow_cascade_size = "2048"
sc.view_settings.view_transform = "Standard"; sc.view_settings.look = "None"
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1080, 1920, PCT
sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_mode = "RGB"

ROGER = (0.55, 0.42, 0.0)
TETE = Vector((ROGER[0], ROGER[1], 1.47))
CACHE = (5, 5, -5)
FX, FZ = -0.35, 1.45                 # position du cadre au mur (centre, une fois accroché droit)
RZ = FZ + ATT_Z                      # hauteur du ruban (et des crochets) au mur
FRAME_WALL_Y = MUR_Y - CT / 2 - 0.016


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


def cadre_mur(angle=0.0, dz=0.0, dy=0.0):
    """Cadre accroché au mur, image vers la pièce ; angle en rad (penché)."""
    cadre.location = (FX, FRAME_WALL_Y + dy, FZ + dz); cadre.rotation_euler = (0, angle, 0)


def cadre_table():
    """Cadre posé à plat sur la table, dos vers le haut, haut du cadre vers la caméra."""
    cadre.location = (TX, 0.0, TABLE_Z + CT / 2); cadre.rotation_euler = (math.radians(90), 0, 0)


def ruban_sur_cadre(glisse=0.0):
    """Ruban collé au dos du cadre, sur la ligne des attaches ; glisse > 0 : il arrive par la droite."""
    bpy.context.view_layer.update()
    loc = cadre.matrix_world @ Vector((glisse, CT / 2 + 0.0045, ATT_Z))
    ruban.location = loc
    ruban.rotation_euler = (math.radians(-90), 0, 0)      # face visible (-Y local) vers le haut


def ruban_mur(angle=0.0, dy=0.0, dz=0.0):
    ruban.location = (FX, MUR_Y - 0.0015 + dy, RZ + dz); ruban.rotation_euler = (0, angle, 0)


def trous_visibles(u1, u2):
    for t, u in zip(trous, (u1, u2)):
        s = max(0.001, u); t.scale = (s, s, s)


def niveau_sur_ruban(angle, dy=0.0):
    """Niveau posé sur le bord haut du ruban, qui tourne avec lui ; la bulle suit l'angle."""
    c, s_ = math.cos(angle), math.sin(angle)
    off = Vector((0.0, 0.0, 0.0225 + 0.025))
    rot = Vector((off.x * c + off.z * s_, 0, -off.x * s_ + off.z * c))
    niveau.location = Vector((FX, MUR_Y - 0.017 + dy, RZ)) + rot
    niveau.rotation_euler = (0, angle, 0)
    bulle.location = (max(-0.026, min(0.026, -angle * 0.35)), -0.026, 0)
    main_niveau.location = niveau.location + Vector((0.27 * c, -0.03, -0.27 * s_ - 0.01))


# ---------------------------------------------------------------- plans (tv = temps de la voix)
def plan(tv):
    for c in crochets:
        c.location = CACHE
    trous_visibles(0, 0)
    rouleau.scale = (1, 1, 1)
    if tv < T_PRENDS:          # A : on mesure au mètre, le cadre penche ; Roger crie « Range ce mètre ! »
        u = at(tv, -OFF, T_PRENDS)
        cadre_mur(math.radians(8 + 1.5 * math.sin(tv * 5)))
        sortie = 0.45 + 0.12 * math.sin(tv * 6.0)
        metre.location = (FX + 0.33, MUR_Y - 0.03, FZ - 0.3); metre.rotation_euler = (0, math.radians(4 + 3 * math.sin(tv * 9)), 0)
        lame.scale = (1, 1, sortie); lame.location = (0, 0, 0.5 * sortie)
        main_metre.location = metre.location + Vector((0.03, -0.05, -0.01)); main_metre.rotation_euler = (0, 0, 0)
        visee(mix((FX + 0.14, MUR_Y - 1.0, FZ + 0.02), (FX + 0.12, MUR_Y - 0.85, FZ), lisse(u)), (FX + 0.1, MUR_Y, FZ - 0.05), 24)
        R.poser(pos=CACHE); cache(ruban, rouleau, crayon, main_crayon, niveau, main_niveau)
        return "A"
    cache(metre, main_metre)
    if tv < T_COLLES:          # B : Roger montre le rouleau de ruban de masquage
        cadre_mur(math.radians(8))
        visee((ROGER[0] + 0.05, ROGER[1] - 1.7, 1.38), TETE + Vector((0.05, 0, -0.22)), 34)
        pose_roger(tv, sourcils=0.6, bras_d=(1.25, 0.15, 1.0), tete=(0.05, 0.0, -0.08))
        Md = main_d(); rouleau.location = Md.translation + Vector((0.0, -0.1, 0.08))
        rouleau.rotation_euler = (0, 0, 0.3 * math.sin(tv * 2)); rouleau.scale = (1.5, 1.5, 1.5)
        cache(ruban, crayon, main_crayon, niveau, main_niveau)
        return "B"
    R.poser(pos=CACHE); cache(rouleau)
    if tv < T_LA:              # C : cadre à plat, dos visible ; la bande arrive sur les deux attaches
        u = at(tv, T_COLLES, T_LA)
        cadre_table()
        g = 0.55 * (1 - lisse(at(tv, T_COLLES, T_COLLES + 1.0)))
        ruban_sur_cadre(g)
        main_crayon.location = ruban.location + Vector((0.25, 0.0, 0.03)); crayon.location = CACHE
        visee(mix((TX + 0.05, -0.62, 1.5), (TX + 0.03, -0.55, 1.42), lisse(u)), (TX, -0.02, TABLE_Z), 22)
        cache(niveau, main_niveau)
        return "C"
    if tv < T_DECOLLES:        # D : coup de crayon : deux trous dans le ruban, pile sur les attaches
        cadre_table(); ruban_sur_cadre(0.0)
        t1, t2 = T_CRAYON + 0.1, T_TROUS - 0.05
        u1 = lisse(at(tv, t1 - 0.05, t1 + 0.15)); u2 = lisse(at(tv, t2 - 0.05, t2 + 0.15))
        trous_visibles(u1, u2)
        bpy.context.view_layer.update()
        p1, p2 = (trous[0].matrix_world.translation.copy(), trous[1].matrix_world.translation.copy())
        if tv < t1 + 0.2:
            cible = p1; appui = at(tv, t1 - 0.3, t1) * (1 - at(tv, t1 + 0.05, t1 + 0.2))
        else:
            v = lisse(at(tv, t1 + 0.2, t2 - 0.2)); cible = p1.lerp(p2, v)
            appui = at(tv, t2 - 0.3, t2) * (1 - at(tv, t2 + 0.05, t2 + 0.25))
        hauteur = 0.05 * (1 - appui) + 0.001
        crayon.location = cible + Vector((0, 0, hauteur + 0.01)); crayon.rotation_euler = (math.radians(-15), 0, 0)
        main_crayon.location = crayon.location + Vector((0.0, 0.03, 0.1))
        u = at(tv, T_LA, T_DECOLLES)
        visee(mix((TX + 0.03, -0.5, 1.32), (TX + 0.02, -0.44, 1.26), lisse(u)), (TX, -0.08, TABLE_Z), 24)
        cache(niveau, main_niveau)
        return "D"
    cache(crayon, main_crayon)
    trous_visibles(1, 1)
    if tv < T_PLANTES:         # E : le ruban passe au mur, un coup de niveau : bien droit
        cadre.location = CACHE
        arrive = lisse(at(tv, T_DECOLLES, T_DECOLLES + 0.8))
        redresse = lisse(at(tv, T_NIVEAU + 0.2, T_DROIT - 0.05))
        ang = math.radians(7) * (1 - redresse)
        ruban_mur(ang, dy=-0.25 * (1 - arrive))
        if tv >= T_NIVEAU - 0.4:
            niveau_sur_ruban(ang, dy=-0.2 * (1 - lisse(at(tv, T_NIVEAU - 0.4, T_NIVEAU + 0.1))))
        else:
            cache(niveau, main_niveau)
        u = at(tv, T_DECOLLES, T_PLANTES)
        visee(mix((FX + 0.06, MUR_Y - 0.7, RZ + 0.08), (FX + 0.04, MUR_Y - 0.6, RZ + 0.06), lisse(u)), (FX, MUR_Y, RZ - 0.01), 24)
        return "E"
    cache(niveau, main_niveau)
    if tv < T_ARRACHES:        # F : les crochets plantés pile dans les trous
        cadre.location = CACHE
        ruban_mur(0.0)
        for k, c in enumerate(crochets):
            tk = T_PLANTES + 0.35 + 0.45 * k
            e = lisse(at(tv, tk - 0.15, tk))
            c.location = (FX + (k * 2 - 1) * ATT_X, MUR_Y - 0.003 - 0.06 * (1 - e), RZ) if tv >= tk - 0.35 else CACHE
        u = at(tv, T_PLANTES, T_ARRACHES)
        if tv < T_FRANCH:
            visee(mix((FX + 0.1, MUR_Y - 0.55, RZ + 0.03), (FX + 0.06, MUR_Y - 0.48, RZ + 0.02), u), (FX, MUR_Y, RZ - 0.005), 23)
        else:
            v = at(tv, T_FRANCH, T_ARRACHES)
            visee(mix((FX - 0.25, MUR_Y - 0.6, RZ + 0.12), (FX - 0.1, MUR_Y - 0.7, RZ + 0.05), lisse(v)), (FX, MUR_Y, RZ - 0.02), 20)
        return "F"
    for k, c in enumerate(crochets):
        c.location = (FX + (k * 2 - 1) * ATT_X, MUR_Y - 0.003, RZ)
    if tv < T_PREMIER:         # G : on arrache le ruban, on accroche : pile droit
        arr = lisse(at(tv, T_ARRACHES, T_ARRACHES + 0.5))
        if arr < 1:
            ruban_mur(math.radians(-25) * arr, dy=-0.18 * arr, dz=0.1 * arr)
        else:
            cache(ruban)
        acc = lisse(at(tv, T_ACCROCHES - 0.1, T_ACCROCHES + 0.6))
        if tv >= T_ACCROCHES - 0.4:
            cadre_mur(0.0, dz=-0.004 + 0.06 * (1 - acc), dy=-0.12 * (1 - acc))
        else:
            cadre.location = CACHE
        u = at(tv, T_ARRACHES, T_PREMIER)
        visee(mix((FX + 0.08, MUR_Y - 1.0, FZ + 0.08), (FX + 0.05, MUR_Y - 1.15, FZ + 0.05), lisse(u)), (FX, MUR_Y, FZ + 0.0), 24)
        R.poser(pos=CACHE)
        return "G"
    cache(ruban)
    cadre_mur(0.0, dz=-0.004)
    # H : plan large, Roger à côté du cadre bien droit ; « Du premier coup ! » puis la question
    u = at(tv, T_PREMIER, FIN + 1.0)
    visee(mix((0.12, ROGER[1] - 2.6, 1.42), (0.12, ROGER[1] - 2.35, 1.43), lisse(u)),
          Vector((0.0, 0.6, 1.3)), 29)
    HP = (0.28, 0.42, 0.0)
    if tv < T_BON:
        pose_roger(tv, pos=HP, sourcils=0.8, bras_g=(2.6, 0.5, 0.3), bras_d=(2.6, 0.5, 0.3), tete=(0.1, 0.0, 0.0),
                   saut=0.06 * abs(math.sin((tv - T_PREMIER) * 7)))
    else:
        pose_roger(tv, pos=HP, sourcils=0.7, bras_g=(0.9, 0.9, 0.5), bras_d=(0.6, 0.6, 1.2), tete=(0.0, 0.0, 0.12))
    return "H"


# ---------------------------------------------------------------- rendu
infos = {}
chemin_json = os.path.join(DOSSIER, f"images_{T0:.2f}.json")
f0, f1 = int(round(T0 * FPS)), int(round(T1 * FPS))
for f in range(f0, f1, PAS):
    t = f / FPS; tv = t - OFF
    nom = plan(tv)
    bpy.context.view_layer.update()
    pts = {}
    for cle, p in (("cadre", cadre.matrix_world.translation.copy()), ("ruban", ruban.matrix_world.translation.copy()),
                   ("trou1", trous[0].matrix_world.translation.copy()), ("trou2", trous[1].matrix_world.translation.copy()),
                   ("bulle", bulle.matrix_world.translation.copy()), ("metre", (metre.matrix_world @ Vector((0, 0, 0.3)))),
                   ("crochet1", crochets[0].matrix_world.translation.copy()), ("crochet2", crochets[1].matrix_world.translation.copy())):
        v = world_to_camera_view(sc, cam, p)
        pts[cle] = [round(v.x * 1080, 1), round((1 - v.y) * 1920, 1), round(v.z, 3)]
    infos[str(f)] = {"plan": nom, "points": pts}
    sc.render.filepath = os.path.join(DOSSIER, f"f_{f:05d}.png")
    if not os.path.exists(sc.render.filepath):
        bpy.ops.render.render(write_still=True)
    if f % 30 == 0:
        print(f"image {f} (t = {t:.2f} s, plan {nom})", flush=True)
        json.dump(infos, open(chemin_json, "w"))
json.dump(infos, open(chemin_json, "w"))
print("fini", flush=True)
