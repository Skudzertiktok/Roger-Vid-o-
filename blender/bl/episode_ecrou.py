"""Vidéo Blender (≈ 28 s) : « Arrête de forcer ! » — écrou rouillé bloqué : une bonne giclée de dégrippant autour du filetage,
on attend dix minutes en donnant de petits coups de marteau sur les côtés (la vibration fait entrer le produit), puis clé plate
bien calée (pas une pince) et un coup sec : l'écrou se débloque.
Usage : blender -b -noaudio --python episode_ecrou.py -- <dossier> <t0> <t1> [pas=1] [pourcent=67]
Temps des mots : w_ecrou.py (dossier ../ecrou). Écrit les images et images_<t0>.json (plan, points 2D pour l'habillage)."""
import bpy, sys, os, math, json
from mathutils import Vector
ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI); sys.path.insert(0, os.path.join(ICI, "..", "ecrou"))
import roger, decor_porte as dp
from w_ecrou import WORDS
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


T_TU, T_PRENDS, T_TU2, T_ET, T_PEND = K("Tu"), K("Prends"), K("Tu", 2), K("Et"), K("Pendant")
T_CA, T_APRES, T_HOP, T_FR, T_BON = K("Ça"), K("Après"), K("Et", 2), K("Franchement"), K("Bon")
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


# ---------------------------------------------------------------- décor : atelier, établi, panneau à outils
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
M = dp._mat
mur = M("E_mur", (0.78, 0.8, 0.76), 0.85, motif=("enduit",))
panneau = M("E_panneau", (0.62, 0.46, 0.3), 0.7)
trou = M("E_trou", (0.2, 0.14, 0.08), 0.8)
sol = M("E_sol", (0.45, 0.45, 0.46), 0.7)
pieds = M("E_pieds", (0.35, 0.24, 0.14), 0.6)
plan_m = M("E_plan", (0.66, 0.48, 0.3), 0.45, motif=("bois", (0.7, 0.52, 0.32), (0.55, 0.38, 0.22), 9.0))
acier = M("E_acier", (0.72, 0.73, 0.76), 0.28, metal=1.0)
acier_f = M("E_acier_fonce", (0.35, 0.36, 0.38), 0.45, metal=1.0)
manche_r = M("E_manche_rouge", (0.8, 0.12, 0.1), 0.45)
manche_b = M("E_manche_bois", (0.7, 0.5, 0.28), 0.5)
bombe_m = M("E_bombe", (0.1, 0.35, 0.8), 0.3, metal=0.4)
bombe_h = M("E_bombe_haut", (0.95, 0.75, 0.1), 0.35)
bombe_e = M("E_bombe_etiquette", (0.97, 0.97, 0.95), 0.5)
brume = M("E_brume", (0.95, 0.85, 0.55), 0.2, emission=((1.0, 0.9, 0.6), 0.6))
peau = roger._mat("R_peau", (0.86, 0.58, 0.45), 0.42, sss=0.25)
pull = roger._mat("R_pull", (0.95, 0.66, 0.06), 0.9, bosses=("jean", 160.0, 0.12))
B, CY = dp._boite, dp._cyl


def mat_rouille(nom):
    m = bpy.data.materials.new(nom); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    coord = nt.nodes.new("ShaderNodeTexCoord")
    nz = nt.nodes.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 120.0; nz.inputs["Detail"].default_value = 6.0
    nt.links.new(coord.outputs["Object"], nz.inputs["Vector"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (0.42, 0.16, 0.05, 1); ramp.color_ramp.elements[1].color = (0.7, 0.35, 0.12, 1)
    nt.links.new(nz.outputs["Fac"], ramp.inputs["Fac"]); nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    bump = nt.nodes.new("ShaderNodeBump"); bump.inputs["Strength"].default_value = 0.15
    nt.links.new(nz.outputs["Fac"], bump.inputs["Height"]); nt.links.new(bump.outputs["Normal"], b.inputs["Normal"])
    b.inputs["Roughness"].default_value = 0.9; b.inputs["Metallic"].default_value = 0.3
    m["ramp"] = ramp.name
    return m


def mouille(m, u):
    """u = 1 : rouille imbibée de dégrippant (plus sombre, brillante) ; u = 0 : rouille sèche."""
    nt = m.node_tree; b = nt.nodes["Principled BSDF"]; ramp = nt.nodes[m["ramp"]]
    ramp.color_ramp.elements[0].color = (*mix((0.42, 0.16, 0.05), (0.2, 0.08, 0.03), u), 1)
    ramp.color_ramp.elements[1].color = (*mix((0.7, 0.35, 0.12), (0.42, 0.2, 0.08), u), 1)
    b.inputs["Roughness"].default_value = 0.9 - 0.75 * u


MUR_Y = 0.95
PLAN_Z = 0.9
B("sol", (0, 0, -0.025), (10, 10, 0.05), sol, chanfrein=0)
B("mur_fond", (0, MUR_Y + 0.05, 1.5), (10, 0.1, 3.0), mur, chanfrein=0)
B("panneau", (0, MUR_Y - 0.01, PLAN_Z + 0.55), (2.4, 0.02, 0.9), panneau, chanfrein=0.004)
for i in range(-15, 16):
    for j in range(7):
        if (i + j) % 2 == 0:
            CY(f"trou_{i}_{j}", (0.075 * i, MUR_Y - 0.021, PLAN_Z + 0.18 + 0.12 * j), 0.007, 0.004, trou, rot=(math.pi / 2, 0, 0), n=8)
# outils accrochés au panneau
for k, x in enumerate((-0.9, -0.7, -0.5)):
    B(f"tournevis_m{k}", (x, MUR_Y - 0.04, PLAN_Z + 0.75), (0.03, 0.02, 0.12), manche_r, chanfrein=0.006)
    B(f"tournevis_t{k}", (x, MUR_Y - 0.04, PLAN_Z + 0.62), (0.008, 0.008, 0.14), acier, chanfrein=0.002)
B("scie_lame", (0.75, MUR_Y - 0.035, PLAN_Z + 0.62), (0.45, 0.004, 0.11), acier, chanfrein=0.002)
B("scie_poignee", (1.02, MUR_Y - 0.035, PLAN_Z + 0.62), (0.1, 0.03, 0.13), manche_b, chanfrein=0.01)
for k in range(4):
    B(f"cle_murale{k}", (-0.2 + 0.09 * k, MUR_Y - 0.035, PLAN_Z + 0.68), (0.025, 0.006, 0.2 + 0.03 * k), acier, chanfrein=0.004)
# établi
B("plan", (0, 0.62, PLAN_Z - 0.03), (2.6, 0.64, 0.06), plan_m, chanfrein=0.008)
for x in (-1.2, 1.2):
    for y in (0.35, 0.88):
        B(f"pied_{x}_{y}", (x, y, (PLAN_Z - 0.06) / 2), (0.08, 0.08, PLAN_Z - 0.06), pieds, chanfrein=0.006)
B("traverse", (0, 0.88, 0.2), (2.4, 0.05, 0.08), pieds, chanfrein=0.006)

# platine en acier (vieille cornière) avec le boulon qui sort vers la caméra ; l'écrou rouillé dessus
NX, NPY = -0.15, 0.72
NZ = PLAN_Z + 0.26
ROUILLE = mat_rouille("E_rouille")
ROUILLE_P = M("E_peinture", (0.16, 0.26, 0.24), 0.55, metal=0.2)
B("platine", (NX, NPY, PLAN_Z + 0.2), (0.34, 0.02, 0.4), ROUILLE_P, chanfrein=0.004)
B("platine_pied", (NX, NPY - 0.08, PLAN_Z + 0.006), (0.34, 0.16, 0.012), ROUILLE_P, chanfrein=0.003)
for dx in (-0.12, 0.12):
    CY(f"tete_vis{dx}", (NX + dx, NPY - 0.08, PLAN_Z + 0.016), 0.012, 0.008, acier_f, n=16)
CY("boulon", (NX, NPY - 0.05, NZ), 0.011, 0.1, ROUILLE, rot=(math.pi / 2, 0, 0), n=24)
for k in range(9):
    CY(f"filet{k}", (NX, NPY - 0.018 - 0.0095 * k, NZ), 0.0125, 0.0035, ROUILLE, rot=(math.pi / 2, 0, 0), n=20)
EY0 = NPY - 0.024          # écrou serré contre la platine
ecrou = bpy.data.objects.new("ecrou_pivot", None); sc.collection.objects.link(ecrou)
CY("ecrou", (0, 0, 0), 0.025, 0.018, ROUILLE, parent=ecrou, rot=(math.pi / 2, 0, 0), n=6)
CY("ecrou_rondelle", (0, 0.011, 0), 0.03, 0.003, ROUILLE, parent=ecrou, rot=(math.pi / 2, 0, 0), n=24)
for o in bpy.data.objects:
    if o.name == "ecrou":
        for p in o.data.polygons:
            p.use_smooth = False


def vide(nom, parent=None):
    o = bpy.data.objects.new(nom, None); sc.collection.objects.link(o); o.parent = parent; return o


# clé plate : pivot au centre de l'écrou, manche vers le bas (−Z local), tête ouverte autour de l'écrou
cle = vide("cle")
B("cle_tete_g", (-0.034, 0, 0.0), (0.016, 0.01, 0.07), acier, parent=cle, chanfrein=0.003)
B("cle_tete_d", (0.034, 0, 0.0), (0.016, 0.01, 0.07), acier, parent=cle, chanfrein=0.003)
B("cle_tete_fond", (0, 0, -0.04), (0.084, 0.01, 0.022), acier, parent=cle, chanfrein=0.003)
B("cle_manche", (0, 0, -0.13), (0.03, 0.008, 0.16), acier, parent=cle, chanfrein=0.004)
main_c = vide("main_cle", cle); main_c.location = (0, -0.02, -0.18)
roger._sphere("main_c_paume", 0.045, peau, main_c, loc=(0, 0, 0), ech=(1.1, 0.9, 1.0))
CY("main_c_manche", (0.0, -0.02, -0.12), 0.046, 0.2, pull, parent=main_c, rot=(math.radians(20), 0, 0))

# marteau : pivot dans la main, tête au bout du manche (+X local)
marteau = vide("marteau")
CY("marteau_manche", (0.12, 0, 0), 0.012, 0.26, manche_b, parent=marteau, rot=(0, math.pi / 2, 0), n=16)
B("marteau_tete", (0.25, 0, 0), (0.03, 0.03, 0.1), acier_f, parent=marteau, chanfrein=0.004)
roger._sphere("marteau_main", 0.045, peau, marteau, loc=(0.02, 0, 0), ech=(1.0, 1.0, 1.1))
CY("marteau_bras", (-0.09, 0, -0.02), 0.046, 0.2, pull, parent=marteau, rot=(0, math.radians(80), 0))

# bombe de dégrippant + main
bombe = vide("bombe")
CY("bombe_corps", (0, 0, 0.08), 0.032, 0.16, bombe_m, parent=bombe)
CY("bombe_etiq", (0, 0, 0.08), 0.0325, 0.07, bombe_e, parent=bombe)
CY("bombe_dome", (0, 0, 0.17), 0.026, 0.025, bombe_h, parent=bombe)
CY("bombe_buse", (0, -0.012, 0.188), 0.006, 0.012, bombe_h, parent=bombe, rot=(math.pi / 2, 0, 0), n=10)
CY("bombe_paille", (0, -0.06, 0.188), 0.0018, 0.09, M("E_paille", (0.85, 0.1, 0.1), 0.4), parent=bombe, rot=(math.pi / 2, 0, 0), n=6)
roger._sphere("bombe_main", 0.048, peau, bombe, loc=(0.02, 0.01, 0.12), ech=(1.0, 1.0, 1.2))
CY("bombe_bras", (0.13, 0.03, 0.08), 0.046, 0.2, pull, parent=bombe, rot=(0, math.radians(70), 0))
GOUTTES = [roger._sphere(f"brume{k}", 0.004 + 0.0015 * (k % 3), brume, None, loc=(5, 5, -5)) for k in range(18)]
ECLATS = [B(f"eclat{k}", (5, 5, -5), (0.006, 0.004, 0.005), ROUILLE, chanfrein=0) for k in range(10)]

R = roger.construire()
cam = bpy.data.objects.new("camera", bpy.data.cameras.new("camera")); sc.collection.objects.link(cam); sc.camera = cam
cam.data.sensor_width = 36
w = bpy.data.worlds.new("monde"); sc.world = w; w.use_nodes = True
fond = w.node_tree.nodes["Background"]; fond.inputs[0].default_value = (0.6, 0.65, 0.72, 1); fond.inputs[1].default_value = 0.12


def lum(nom, type_, loc, rot, energie, taille, couleur):
    dat = bpy.data.lights.new(nom, type_); dat.energy = energie; dat.color = couleur
    if type_ == "AREA":
        dat.size = taille
    else:
        dat.shadow_soft_size = taille
    o = bpy.data.objects.new(nom, dat); sc.collection.objects.link(o); o.location = loc; o.rotation_euler = rot
    return o


lum("fenetre", "AREA", (-2.2, -2.2, 2.4), (math.radians(60), 0, math.radians(-45)), 95, 2.5, (1.0, 0.95, 0.88))
lum("plafonnier", "AREA", (0.0, -0.3, 2.9), (0, 0, 0), 40, 1.8, (1.0, 0.92, 0.8))
lum("contre", "AREA", (1.8, -1.8, 1.6), (math.radians(70), 0, math.radians(50)), 25, 2.0, (0.85, 0.9, 1.0))
lum("reflet", "AREA", (0.5, 0.1, 1.5), (math.radians(60), 0, math.radians(120)), 14, 0.6, (1.0, 1.0, 1.0))

sc.render.engine = "BLENDER_EEVEE"
ee = sc.eevee; ee.taa_render_samples = 8; ee.use_gtao = True; ee.gtao_distance = 0.3; ee.use_soft_shadows = True
ee.use_bloom = True; ee.bloom_intensity = 0.04; ee.shadow_cube_size = "1024"; ee.shadow_cascade_size = "2048"
sc.view_settings.view_transform = "Standard"; sc.view_settings.look = "None"
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1080, 1920, PCT
sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_mode = "RGB"

ROGER = (0.55, 0.05, 0.0)
TETE = Vector((ROGER[0], ROGER[1], 1.47))
CACHE = (5, 5, -5)
NC = Vector((NX, EY0, NZ))                      # centre de l'écrou serré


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


def ecrou_a(dev=0.0, ang=0.0):
    """dev : dévissage en mètres vers la caméra ; ang : rotation (rad, sens inverse des aiguilles vu de face)."""
    ecrou.location = (NX, EY0 - dev, NZ); ecrou.rotation_euler = (0, ang, 0)


def cle_a(ang, y_off=-0.0):
    cle.location = (NX, EY0 - 0.002 + y_off, NZ); cle.rotation_euler = (0, ang, 0)


def pschitt(tv, t0, t1):
    """Gouttelettes de dégrippant de la paille vers le filetage."""
    bpy.context.view_layer.update()
    buse = bombe.matrix_world @ Vector((0, -0.105, 0.188))
    for k, g in enumerate(GOUTTES):
        ph = ((tv - t0) * 2.2 + k / len(GOUTTES)) % 1.0
        if t0 <= tv < t1:
            dst = NC + Vector((0.025 * math.sin(k * 2.1), -0.01 * math.cos(k), 0.02 * math.cos(k * 1.7)))
            g.location = buse.lerp(dst, ph)
        else:
            g.location = CACHE


def eclats(tv, t0):
    for k, e in enumerate(ECLATS):
        dt = tv - t0 - 0.35 * (k % 5)
        if dt <= 0 or dt > 1.2:
            e.location = CACHE; continue
        x = NX + 0.03 * math.sin(k * 1.9); y = EY0 - 0.02 - 0.03 * (k % 3)
        e.location = (x + 0.04 * dt * math.cos(k), y - 0.03 * dt, NZ - 0.01 - 4.9 * dt * dt)
        e.rotation_euler = (dt * 8 + k, dt * 5, k)
        if e.location.z < PLAN_Z + 0.003:
            e.location.z = PLAN_Z + 0.003


# ---------------------------------------------------------------- plans (tv = temps de la voix)
def plan(tv):
    cache(bombe, marteau); pschitt(tv, -1, -1); eclats(tv, -9)
    mouille(ROUILLE, 0.0)
    if tv < T_TU:               # A : on force comme un fou sur la clé ; rien ne bouge (gros plan qui bouge déjà)
        R.poser(pos=CACHE)
        ecrou_a()
        secousse = 0.06 * math.sin(tv * 30) + 0.04 * math.sin(tv * 47)
        cle_a(-0.35 + secousse)
        u = at(tv, -OFF, T_TU)
        visee(mix((NX + 0.2, NPY - 0.75, NZ + 0.05), (NX + 0.16, NPY - 0.6, NZ + 0.02), lisse(u)), (NX, EY0, NZ - 0.07), 30)
        return "A"
    if tv < T_PRENDS:           # B : gros plan sur l'écrou, ses angles s'arrondissent ; la caméra tourne autour
        R.poser(pos=CACHE); cache(cle)
        ecrou_a()
        a = 0.6 * at(tv, T_TU, T_PRENDS) - 0.3
        c = (NX, EY0, NZ)
        visee((c[0] + 0.34 * math.sin(a), c[1] - 0.34 * math.cos(a), NZ + 0.08), c, 40)
        return "B"
    if tv < T_TU2:              # C : Roger montre la bombe de dégrippant
        ecrou_a(); cache(cle)
        visee((ROGER[0] - 0.1, ROGER[1] - 1.9, 1.3), TETE + Vector((-0.05, 0, -0.32)), 30)
        pose_roger(tv, sourcils=0.6, bras_d=(1.25, 0.15, 1.0), tete=(0.05, 0.0, -0.08))
        Md = main_d(); bombe.location = Md.translation + Vector((-0.02, -0.05, -0.1))
        bombe.rotation_euler = (0, 0, 0.3 + 0.15 * math.sin(tv * 2))
        for o in bombe.children:
            if o.name in ("bombe_main", "bombe_bras"):
                o.hide_render = True
        return "C"
    for o in bombe.children:
        o.hide_render = False
    R.poser(pos=CACHE); cache(cle)
    ecrou_a()
    if tv < T_ET:               # D : pschitt : une bonne giclée tout autour du filetage, la rouille s'imbibe
        t_ps = T_TU2 + 0.3
        bombe.location = (NX + 0.17, EY0 - 0.09, PLAN_Z + 0.003); bombe.rotation_euler = (0, 0, math.radians(-118))
        pschitt(tv, t_ps, T_ET)
        mouille(ROUILLE, lisse(at(tv, t_ps, T_ET)))
        u = at(tv, T_TU2, T_ET)
        visee(mix((NX - 0.2, NPY - 0.5, NZ + 0.1), (NX - 0.16, NPY - 0.42, NZ + 0.08), lisse(u)), (NX + 0.08, EY0 - 0.03, NZ - 0.02), 30)
        return "D"
    mouille(ROUILLE, 1.0)
    if tv < T_PEND:             # E : et là, tu attends dix minutes : l'écrou luisant, la caméra s'approche doucement
        u = at(tv, T_ET, T_PEND)
        visee(mix((NX + 0.1, NPY - 0.32, NZ + 0.06), (NX + 0.05, NPY - 0.22, NZ + 0.03), lisse(u)), (NX, EY0, NZ), 40)
        return "E"
    if tv < T_CA:               # F : petits coups de marteau sur les côtés de l'écrou, tout doucement ; des éclats de rouille tombent
        ph = ((tv - T_PEND) * 2.6) % 1.0
        coup = math.sin(math.pi * ph) ** 2
        marteau.location = (NX + 0.29, EY0 - 0.004, NZ + 0.02)
        marteau.rotation_euler = (0, math.radians(-40 * coup), math.pi)
        eclats(tv, T_PEND + 0.2)
        ecrou_a(0.0, 0.01 * math.sin(tv * 60) * (1 - coup))
        u = at(tv, T_PEND, T_CA)
        visee(mix((NX + 0.05, NPY - 0.55, NZ + 0.1), (NX + 0.08, NPY - 0.5, NZ + 0.09), lisse(u)), (NX + 0.08, EY0, NZ), 30)
        return "F"
    if tv < T_APRES:            # G : Roger explique : la vibration casse la rouille, le produit s'infiltre
        visee((ROGER[0] - 0.15, ROGER[1] - 1.85, 1.35), TETE + Vector((-0.15, 0, -0.3)), 30)
        pose_roger(tv, sourcils=0.5, bras_d=(1.0, 0.3, 0.9 + 0.25 * math.sin(tv * 9)), bras_g=(0.4, 0.2, 0.6), tete=(0.0, 0.05, 0.05))
        return "G"
    R.poser(pos=CACHE)
    if tv < T_HOP:              # H : clé plate bien calée (pas une pince), un coup sec… ça lâche
        t_sec = T_HOP - 0.35
        calage = lisse(at(tv, T_APRES, T_APRES + 0.6))
        ang = 0.9 - 0.9 * lisse(at(tv, t_sec, T_HOP + 0.05))
        cle_a(ang, -0.08 * (1 - calage))
        ecrou_a(0.0, ang - 0.9)
        u = at(tv, T_APRES, T_HOP)
        visee(mix((NX - 0.02, NPY - 0.7, NZ - 0.0), (NX - 0.01, NPY - 0.6, NZ - 0.01), lisse(u)), (NX, EY0, NZ - 0.08), 30)
        return "H"
    cache(cle)
    if tv < T_FR:               # I : l'écrou tourne tout seul et sort du boulon : débloqué !
        u = at(tv, T_HOP, T_FR)
        tours = 3.0 * lisse(u)
        ecrou_a(0.0015 * tours * 6.0, -tours * 2 * math.pi)
        visee(mix((NX + 0.2, NPY - 0.38, NZ + 0.07), (NX + 0.16, NPY - 0.32, NZ + 0.05), lisse(u)), (NX, EY0 - 0.02, NZ), 34)
        return "I"
    ecrou_a(0.027, 0.0)
    # J : plan large, Roger à côté de l'établi ; la question
    u = at(tv, T_FR, FIN + 1.0)
    visee(mix((0.3, ROGER[1] - 1.9, 1.36), (0.32, ROGER[1] - 1.7, 1.37), lisse(u)), Vector((0.45, 0.5, 1.15)), 29)
    up = at(tv, K("Oui") - 0.3, K("Oui") + 0.1)
    pose_roger(tv, pos=(0.62, 0.05, 0.0), sourcils=0.7, bras_g=(0.9, 0.9, 0.5), bras_d=(0.6 + 0.3 * up, 0.5 + 1.0 * up, 1.2 - 0.6 * up), tete=(0.0, 0.0, 0.12))
    return "J"


# ---------------------------------------------------------------- rendu
infos = {}
chemin_json = os.path.join(DOSSIER, f"images_{T0:.2f}.json")
f0, f1 = int(round(T0 * FPS)), int(round(T1 * FPS))
for f in range(f0, f1, PAS):
    t = f / FPS; tv = t - OFF
    nom = plan(tv)
    bpy.context.view_layer.update()
    pts = {}
    for cle_, o in (("ecrou", ecrou), ("bombe", bombe), ("marteau", marteau)):
        p = o.matrix_world.translation.copy()
        v = world_to_camera_view(sc, cam, p)
        pts[cle_] = [round(v.x * 1080, 1), round((1 - v.y) * 1920, 1), round(v.z, 3)]
    infos[str(f)] = {"plan": nom, "points": pts}
    sc.render.filepath = os.path.join(DOSSIER, f"f_{f:05d}.png")
    if not os.path.exists(sc.render.filepath):
        bpy.ops.render.render(write_still=True)
    if f % 30 == 0:
        print(f"image {f} (t = {t:.2f} s, plan {nom})", flush=True)
        json.dump(infos, open(chemin_json, "w"))
json.dump(infos, open(chemin_json, "w"))
print("fini", flush=True)
