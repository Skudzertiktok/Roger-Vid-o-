"""Vidéo Blender (≈ 28 s) : « Arrête de chauffer le plafond ! » — mettre un couvercle sur la casserole : sans couvercle la
chaleur part avec la vapeur ; avec, elle reste dedans, l'eau bout avant l'autre ; jusqu'à 25 % d'énergie en moins à la
cuisson (ADEME).
Usage : blender -b -noaudio --python episode_couvercle.py -- <dossier> <t0> <t1> [pas=1] [pourcent=67]
Temps des mots : w_couvercle.py (dossier ../couvercle). Écrit les images et images_<t0>.json (plan, points 2D pour l'habillage)."""
import bpy, bmesh, sys, os, math, json
from mathutils import Vector
ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI); sys.path.insert(0, os.path.join(ICI, "..", "couvercle"))
import roger, decor_porte as dp
from w_couvercle import WORDS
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


T_METS, T_DEUX, T_SANS, T_ET, T_RES = K("Mets"), K("Deux"), K("Sans"), K("Et"), K("Résultat")
T_ET2, T_FR, T_BON = K("Et", 2), K("Franchement"), K("Bon")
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


# ---------------------------------------------------------------- décor : cuisine, plan de travail, plaque de cuisson
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
M = dp._mat
mur = M("C_mur", (0.82, 0.84, 0.8), 0.85, motif=("enduit",))
credence = M("C_credence", (0.42, 0.58, 0.55), 0.25)
joint = M("C_joint", (0.8, 0.8, 0.76), 0.8)
sol = M("C_sol", (0.42, 0.4, 0.38), 0.6)
meuble = M("C_meuble", (0.2, 0.36, 0.42), 0.5)
poignee = M("C_poignee", (0.75, 0.76, 0.78), 0.3, metal=1.0)
plan_m = M("C_plan", (0.66, 0.48, 0.3), 0.45, motif=("bois", (0.7, 0.52, 0.32), (0.55, 0.38, 0.22), 9.0))
vitro = M("C_vitro", (0.03, 0.03, 0.035), 0.08)
inox = M("C_inox", (0.72, 0.73, 0.75), 0.32, metal=1.0)
inox_f = M("C_inox_fonce", (0.5, 0.51, 0.53), 0.3, metal=1.0)
noir = M("C_noir", (0.05, 0.05, 0.05), 0.5)
anse = M("C_anse", (0.08, 0.08, 0.08), 0.6)
feu_m = M("C_feu", (0.9, 0.2, 0.05), 0.4, emission=((1.0, 0.25, 0.05), 6.0))
eau_m = M("C_eau", (0.55, 0.72, 0.85), 0.05)
bulle_m = M("C_bulle", (0.9, 0.95, 1.0), 0.05)
peau = roger._mat("R_peau", (0.86, 0.58, 0.45), 0.42, sss=0.25)
pull = roger._mat("R_pull", (0.95, 0.66, 0.06), 0.9, bosses=("jean", 160.0, 0.12))
B, CY = dp._boite, dp._cyl

vap_m = bpy.data.materials.new("C_vapeur"); vap_m.use_nodes = True
vb = vap_m.node_tree.nodes["Principled BSDF"]
vb.inputs["Base Color"].default_value = (1, 1, 1, 1); vb.inputs["Roughness"].default_value = 1.0
vb.inputs["Alpha"].default_value = 0.13; vb.inputs["Emission Color"].default_value = (1, 1, 1, 1); vb.inputs["Emission Strength"].default_value = 0.25
vap_m.blend_method = "BLEND"; vap_m.shadow_method = "NONE"

MUR_Y = 0.95
PLAN_Z = 0.9
B("sol", (0, 0, -0.025), (10, 10, 0.05), sol, chanfrein=0)
B("mur_fond", (0, MUR_Y + 0.05, 1.5), (10, 0.1, 3.0), mur, chanfrein=0)
B("credence", (0, MUR_Y - 0.005, PLAN_Z + 0.35), (3.0, 0.01, 0.7), credence, chanfrein=0)
for j in range(1, 7):
    B(f"joint_h{j}", (0, MUR_Y - 0.011, PLAN_Z + 0.1 * j), (3.0, 0.002, 0.004), joint, chanfrein=0)
for i in range(-10, 11):
    B(f"joint_v{i}", (0.15 * i, MUR_Y - 0.011, PLAN_Z + 0.35), (0.004, 0.002, 0.7), joint, chanfrein=0)
B("plan", (0, 0.62, PLAN_Z - 0.02), (3.0, 0.66, 0.04), plan_m, chanfrein=0.006)
B("meuble_bas", (0, 0.64, (PLAN_Z - 0.04) / 2), (3.0, 0.6, PLAN_Z - 0.04), meuble, chanfrein=0.004)
for k in range(-3, 4):
    B(f"porte_joint{k}", (0.42 * k + 0.21, 0.335, 0.45), (0.006, 0.004, 0.78), noir, chanfrein=0)
    B(f"poignee{k}", (0.42 * k + 0.1, 0.325, 0.78), (0.12, 0.015, 0.015), poignee, chanfrein=0.003)
# meubles hauts et hotte
B("meuble_haut", (0, MUR_Y - 0.17, 2.05), (3.0, 0.34, 0.7), meuble, chanfrein=0.004)
# plaque vitrocéramique + deux foyers
PX0, PX1, PY = -0.42, -0.02, 0.6
B("plaque", (-0.22, PY, PLAN_Z + 0.004), (0.66, 0.52, 0.008), vitro, chanfrein=0.003)
FEUX = []
for k, x in enumerate((PX0, PX1)):
    bpy.ops.mesh.primitive_torus_add(major_radius=0.085, minor_radius=0.006, location=(x, PY, PLAN_Z + 0.009))
    o = bpy.context.object; o.name = f"feu{k}"; o.data.materials.append(feu_m); FEUX.append(o)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.05, minor_radius=0.005, location=(x, PY, PLAN_Z + 0.009))
    o = bpy.context.object; o.name = f"feu{k}b"; o.data.materials.append(feu_m)
# ustensiles au fond
CY("bocal", (0.35, 0.84, PLAN_Z + 0.09), 0.05, 0.18, M("C_bocal", (0.8, 0.5, 0.2), 0.4))
CY("bocal2", (0.47, 0.84, PLAN_Z + 0.07), 0.045, 0.14, M("C_bocal2", (0.3, 0.55, 0.3), 0.4))
B("planche", (0.75, 0.8, PLAN_Z + 0.2), (0.32, 0.02, 0.4), M("C_planche", (0.7, 0.5, 0.3), 0.6), chanfrein=0.01)

R_CAS, H_CAS = 0.1, 0.13


def casserole(nom, x):
    """Casserole ouverte (cylindre creux) posée sur le foyer ; renvoie le niveau d'eau, l'objet eau."""
    me = bpy.data.meshes.new(nom); bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=40, radius1=R_CAS, radius2=R_CAS, depth=H_CAS)
    top = [f for f in bm.faces if f.calc_center_median().z > H_CAS / 2 - 1e-4]
    bmesh.ops.delete(bm, geom=top, context="FACES")
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(nom, me); sc.collection.objects.link(o); o.data.materials.append(inox)
    for p in o.data.polygons:
        p.use_smooth = True
    so = o.modifiers.new("epaisseur", "SOLIDIFY"); so.thickness = 0.004
    o.location = (x, PY, PLAN_Z + 0.008 + H_CAS / 2)
    for s in (-1, 1):
        B(f"{nom}_anse{s}", (x + s * (R_CAS + 0.02), PY, PLAN_Z + 0.008 + H_CAS - 0.025), (0.04, 0.02, 0.015), anse, chanfrein=0.005)
    eau = CY(f"{nom}_eau", (x, PY, PLAN_Z + 0.008 + H_CAS * 0.72), R_CAS - 0.005, 0.004, eau_m, n=40)
    return eau


EAU0 = casserole("cas0", PX0)      # celle sans couvercle (à gauche)
EAU1 = casserole("cas1", PX1)      # celle avec couvercle (à droite)
Z_BORD = PLAN_Z + 0.008 + H_CAS
Z_EAU = PLAN_Z + 0.008 + H_CAS * 0.72


def vide(nom, parent=None):
    o = bpy.data.objects.new(nom, None); sc.collection.objects.link(o); o.parent = parent; return o


# couvercle : pivot au centre du bord
couv = vide("couvercle")
roger._sphere("couv_dome", R_CAS + 0.008, inox, couv, loc=(0, 0, 0), ech=(1, 1, 0.22))
CY("couv_bord", (0, 0, 0.002), R_CAS + 0.01, 0.006, inox_f, parent=couv, n=40)
CY("couv_tige", (0, 0, 0.03), 0.006, 0.02, inox_f, parent=couv, n=12)
roger._sphere("couv_bouton", 0.018, anse, couv, loc=(0, 0, 0.045), ech=(1, 1, 0.7))
main_cv = vide("main_couv", couv); main_cv.location = (0, 0, 0.07)
roger._sphere("main_cv_paume", 0.045, peau, main_cv, loc=(0, 0, 0), ech=(1.1, 1.0, 0.9))
CY("main_cv_manche", (0.08, -0.03, 0.08), 0.046, 0.2, pull, parent=main_cv, rot=(math.radians(25), math.radians(50), 0))

# vapeur : boules transparentes qui montent de la casserole ouverte (et un filet au bord du couvercle)
VAP = [roger._sphere(f"vap{k}", 0.02, vap_m, None, loc=(5, 5, -5), seg=12) for k in range(60)]
FILET = [roger._sphere(f"fil{k}", 0.012, vap_m, None, loc=(5, 5, -5), seg=10) for k in range(8)]
BUL0 = [roger._sphere(f"b0_{k}", 0.006, bulle_m, None, loc=(5, 5, -5), seg=10) for k in range(16)]
BUL1 = [roger._sphere(f"b1_{k}", 0.006, bulle_m, None, loc=(5, 5, -5), seg=10) for k in range(16)]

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


lum("fenetre", "AREA", (-2.2, -2.2, 2.4), (math.radians(60), 0, math.radians(-45)), 70, 2.5, (1.0, 0.95, 0.88))
lum("plafonnier", "AREA", (0.0, -0.3, 2.9), (0, 0, 0), 40, 1.8, (1.0, 0.92, 0.8))
lum("contre", "AREA", (1.8, -1.8, 1.6), (math.radians(70), 0, math.radians(50)), 25, 2.0, (0.85, 0.9, 1.0))
lum("sous_meuble", "AREA", (-0.2, 0.75, 1.65), (0, 0, 0), 20, 1.2, (1.0, 0.9, 0.75))

sc.render.engine = "BLENDER_EEVEE"
ee = sc.eevee; ee.taa_render_samples = 8; ee.use_gtao = True; ee.gtao_distance = 0.3; ee.use_soft_shadows = True
ee.use_bloom = True; ee.bloom_intensity = 0.05; ee.shadow_cube_size = "1024"; ee.shadow_cascade_size = "2048"
sc.view_settings.view_transform = "Standard"; sc.view_settings.look = "None"
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1080, 1920, PCT
sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_mode = "RGB"

ROGER = (0.55, 0.05, 0.0)
TETE = Vector((ROGER[0], ROGER[1], 1.47))
CACHE = (5, 5, -5)
C0 = Vector((PX0, PY, Z_BORD)); C1 = Vector((PX1, PY, Z_BORD))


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


def vapeur(tv, force, haut=1.1, x=PX0):
    """Colonne de vapeur au-dessus de la casserole ouverte : force 0 à 1, haut = hauteur atteinte (m)."""
    for k, v in enumerate(VAP):
        if force <= 0 or k >= int(len(VAP) * force + 0.5):
            v.location = CACHE; continue
        ph = (tv * 0.45 + k / len(VAP) * 1.618) % 1.0
        z = Z_EAU + 0.03 + haut * ph
        r = 0.05 * ph + 0.01
        a = k * 2.4 + tv * 0.8
        v.location = (x + (0.03 + 0.12 * ph) * math.cos(a) + 0.04 * math.sin(tv * 1.3 + k) * ph,
                      PY + (0.03 + 0.08 * ph) * math.sin(a), z)
        s = (0.018 + 0.05 * ph) * (1.0 - 0.6 * max(0, ph - 0.75) / 0.25)
        v.scale = (s / 0.02, s / 0.02, s / 0.02)


def filet(tv, force):
    for k, v in enumerate(FILET):
        if force <= 0:
            v.location = CACHE; continue
        ph = (tv * 0.9 + k / len(FILET)) % 1.0
        v.location = (PX1 + R_CAS + 0.01 + 0.03 * ph, PY - 0.02 + 0.01 * math.sin(k), Z_BORD + 0.01 + 0.15 * ph)
        s = force * (0.012 + 0.025 * ph); v.scale = (s / 0.012,) * 3


def bulles(liste, x, tv, force):
    for k, b in enumerate(liste):
        if force <= 0 or k >= int(len(liste) * force + 0.5):
            b.location = CACHE; continue
        ph = (tv * 3.0 + k * 0.37) % 1.0
        a = k * 2.39; rr = (R_CAS - 0.02) * math.sqrt(((k * 0.618) % 1.0))
        b.location = (x + rr * math.cos(a), PY + rr * math.sin(a), Z_EAU + 0.002)
        s = 0.4 + 1.6 * math.sin(math.pi * ph); b.scale = (s, s, 0.6 * s)


def couvercle_pose(z_plus=0.0, danse=0.0, main=False, x=PX1):
    couv.location = (x, PY, Z_BORD + 0.002 + z_plus + danse)
    couv.rotation_euler = (danse * 3, -danse * 2, 0)
    for o in main_cv.children:
        o.hide_render = not main


def cache(*objs):
    for o in objs:
        o.location = CACHE


# ---------------------------------------------------------------- plans (tv = temps de la voix)
def plan(tv):
    vapeur(tv, 0); filet(tv, 0); bulles(BUL0, PX0, tv, 0); bulles(BUL1, PX1, tv, 0)
    couvercle_pose(main=False)
    if tv < T_METS:             # A : casserole sans couvercle, la vapeur file vers le plafond ; la caméra suit la vapeur
        R.poser(pos=CACHE); cache(couv)
        vapeur(tv, 1.0, 1.3, x=PX1); bulles(BUL1, PX1, tv, 0.8)
        u = lisse(at(tv, -OFF, T_METS))
        visee(mix((PX1 + 0.25, PY - 0.75, Z_BORD + 0.12), (PX1 + 0.2, PY - 0.8, Z_BORD + 0.28), u),
              mix((PX1, PY, Z_BORD + 0.12), (PX1, PY, Z_BORD + 0.4), u), 30)
        return "A"
    if tv < T_DEUX:             # B : une main pose le couvercle, la vapeur s'arrête net
        R.poser(pos=CACHE)
        u = at(tv, T_METS, T_METS + 0.9)
        couvercle_pose(0.22 * (1 - lisse(u)), main=True)
        vapeur(tv, 1.0 - lisse(at(tv, T_METS + 0.7, T_METS + 1.3)), 1.0, x=PX1); bulles(BUL1, PX1, tv, 0.8)
        v = at(tv, T_METS, T_DEUX)
        visee(mix((PX1 + 0.12, PY - 0.55, Z_BORD + 0.2), (PX1 + 0.1, PY - 0.48, Z_BORD + 0.16), lisse(v)), (PX1, PY, Z_BORD + 0.06), 30)
        return "B"
    if tv < T_SANS:             # C : plan large : deux casseroles, même feu ; Roger montre celle avec couvercle
        vapeur(tv, 0.6, 0.5); bulles(BUL0, PX0, tv, 0.3)
        u = at(tv, T_DEUX, T_SANS)
        visee(mix((0.02, -2.2, 1.42), (0.02, -2.0, 1.4), lisse(u)), (0.05, 0.45, 1.05), 30)
        pose_roger(tv, pos=(0.42, 0.12, 0.0), sourcils=0.5, bras_d=(1.1, 0.5, 0.4), bras_g=(0.2, 0.1, 0.2), tete=(0.05, -0.3, 0.0))
        return "C"
    R.poser(pos=CACHE)
    if tv < T_ET:               # D : gros plan casserole ouverte : la chaleur s'envole avec la vapeur
        vapeur(tv, 1.0, 0.9); bulles(BUL0, PX0, tv, 0.35)
        u = at(tv, T_SANS, T_ET)
        visee(mix((PX0 - 0.15, PY - 0.5, Z_BORD + 0.2), (PX0 - 0.12, PY - 0.55, Z_BORD + 0.32), lisse(u)),
              mix((PX0, PY, Z_BORD + 0.1), (PX0, PY, Z_BORD + 0.3), lisse(u)), 30)
        return "D"
    if tv < T_RES:              # E : et là, regarde : avec le couvercle, la chaleur reste dedans (le couvercle frémit déjà)
        bulles(BUL1, PX1, tv, 0.7)
        danse = 0.0015 * max(0.0, math.sin(tv * 23)) * at(tv, T_ET, T_RES)
        couvercle_pose(0, danse)
        filet(tv, 0.5 * at(tv, T_ET + 0.8, T_RES))
        u = at(tv, T_ET, T_RES)
        visee(mix((PX1 + 0.2, PY - 0.45, Z_BORD + 0.16), (PX1 + 0.14, PY - 0.36, Z_BORD + 0.12), lisse(u)), (PX1, PY, Z_BORD + 0.02), 32)
        return "E"
    if tv < T_ET2:              # F : les deux côte à côte : celle avec couvercle bout à gros bouillons, l'autre frémit à peine
        vapeur(tv, 0.55, 0.5); bulles(BUL0, PX0, tv, 0.3)
        danse = 0.004 * max(0.0, math.sin(tv * 31))
        couvercle_pose(0, danse); filet(tv, 1.0)
        u = at(tv, T_RES, T_ET2)
        visee(mix((-0.22, PY - 1.1, Z_BORD + 0.4), (-0.22, PY - 0.98, Z_BORD + 0.36), lisse(u)), (-0.22, PY, Z_BORD + 0.02), 30)
        return "F"
    if tv < T_FR:               # G : Roger explique : jusqu'à 25 % d'énergie en moins
        couvercle_pose(0, 0.003 * max(0.0, math.sin(tv * 31))); filet(tv, 0.8); vapeur(tv, 0.5, 0.5)
        visee((ROGER[0] - 0.15, ROGER[1] - 1.85, 1.35), TETE + Vector((-0.15, 0, -0.3)), 30)
        pose_roger(tv, sourcils=0.6, bras_d=(1.0, 0.3, 0.9 + 0.25 * math.sin(tv * 9)), bras_g=(0.4, 0.2, 0.6), tete=(0.0, 0.05, 0.05))
        return "G"
    if tv < T_BON:              # H : gros plan : le couvercle qui danse, la casserole qui bout
        danse = 0.004 * max(0.0, math.sin(tv * 31))
        couvercle_pose(0, danse); filet(tv, 1.0)
        u = at(tv, T_FR, T_BON)
        a = -0.5 + 0.7 * lisse(u)
        visee((PX1 + 0.42 * math.sin(a), PY - 0.42 * math.cos(a), Z_BORD + 0.14), (PX1, PY, Z_BORD + 0.02), 34)
        return "H"
    # J : plan large, Roger à côté des casseroles ; la question
    couvercle_pose(0, 0.003 * max(0.0, math.sin(tv * 31))); filet(tv, 0.8); vapeur(tv, 0.5, 0.5)
    u = at(tv, T_BON, FIN + 1.0)
    visee(mix((0.25, ROGER[1] - 1.9, 1.36), (0.27, ROGER[1] - 1.7, 1.37), lisse(u)), Vector((0.45, 0.5, 1.15)), 29)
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
    for cle_, p in (("cas0", C0), ("cas1", C1), ("couv", couv.matrix_world.translation.copy())):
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
