"""Vidéo Blender (≈ 28 s) : « Arrête de frotter tes verres ! » — verres à pied ternis par le calcaire : bain de vinaigre blanc tiède,
dix minutes, le voile part tout seul ; rinçage à l'eau claire, torchon qui ne peluche pas. Si le voile reste : verre usé (corrosion).
Usage : blender -b -noaudio --python episode_verres.py -- <dossier> <t0> <t1> [pas=1] [pourcent=67]
Temps des mots : w_verres.py (dossier ../verres). Écrit les images et images_<t0>.json (plan, points 2D pour l'habillage)."""
import bpy, sys, os, math, json
from mathutils import Vector
ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI); sys.path.insert(0, os.path.join(ICI, "..", "verres"))
import roger, decor_porte as dp
from w_verres import WORDS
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


T_CE, T_PRENDS, T_PLONGES, T_ET, T_LE = K("Ce"), K("Prends"), K("Tu"), K("Et"), K("Le")
T_RINCES, T_BRILLENT, T_SI, T_Q = K("Tu", 2), K("Et", 2), K("Si"), K("Et", 3)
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


# ---------------------------------------------------------------- décor : cuisine, plan de travail, guirlande
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
M = dp._mat
mur = M("V_mur", (0.86, 0.82, 0.74), 0.85, motif=("enduit",))
faience = M("V_faience", (0.62, 0.78, 0.82), 0.25)
joint = M("V_joint", (0.92, 0.92, 0.9), 0.6)
sol = M("V_sol", (0.6, 0.42, 0.25), 0.5, motif=("parquet", (0.62, 0.44, 0.26), (0.52, 0.35, 0.2)))
caisson = M("V_caisson", (0.22, 0.42, 0.38), 0.5)
plan_m = M("V_plan", (0.62, 0.45, 0.28), 0.4, motif=("bois", (0.66, 0.48, 0.3), (0.52, 0.36, 0.22), 10.0))
poignee = M("V_poignee", (0.8, 0.8, 0.82), 0.3, metal=1.0)
bassine_m = M("V_bassine", (0.2, 0.55, 0.85), 0.35)
torchon_m = M("V_torchon", (0.85, 0.2, 0.2), 0.9)
torchon2 = M("V_torchon_blanc", (0.95, 0.95, 0.93), 0.9)
bouchon = M("V_bouchon", (0.85, 0.15, 0.12), 0.4)
etiquette = M("V_etiquette", (0.98, 0.97, 0.92), 0.6)
peau = roger._mat("R_peau", (0.86, 0.58, 0.45), 0.42, sss=0.25)
pull = roger._mat("R_pull", (0.95, 0.66, 0.06), 0.9, bosses=("jean", 160.0, 0.12))
B, CY = dp._boite, dp._cyl


def mat_verre(nom, alpha, couleur=(0.92, 0.96, 1.0), rug=0.05):
    m = bpy.data.materials.new(nom); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*couleur, 1); b.inputs["Roughness"].default_value = rug
    b.inputs["Alpha"].default_value = alpha
    try:
        b.inputs["Specular IOR Level"].default_value = 0.9
    except Exception:
        pass
    m.blend_method = "BLEND"; m.shadow_method = "HASHED"; m.show_transparent_back = False
    return m


def voile(m, u):
    """u = 1 : verre terne (voile blanc laiteux) ; u = 0 : verre propre."""
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Alpha"].default_value = 0.22 + 0.56 * u
    c = mix((0.9, 0.95, 1.0), (0.93, 0.93, 0.9), u)
    b.inputs["Base Color"].default_value = (*c, 1)
    b.inputs["Roughness"].default_value = 0.04 + 0.55 * u


MUR_Y = 0.95
PLAN_Z = 0.9
B("sol", (0, 0, -0.025), (10, 10, 0.05), sol, chanfrein=0)
B("mur_fond", (0, MUR_Y + 0.05, 1.5), (10, 0.1, 3.0), mur, chanfrein=0)
B("faience", (0, MUR_Y - 0.006, PLAN_Z + 0.3), (3.2, 0.012, 0.6), faience, chanfrein=0)
for k in range(1, 4):
    B(f"joint_h{k}", (0, MUR_Y - 0.013, PLAN_Z + 0.15 * k), (3.2, 0.003, 0.006), joint, chanfrein=0)
for k in range(-10, 11):
    B(f"joint_v{k}", (0.15 * k, MUR_Y - 0.013, PLAN_Z + 0.3), (0.006, 0.003, 0.6), joint, chanfrein=0)
B("caisson", (0, 0.65, PLAN_Z / 2 - 0.02), (3.2, 0.58, PLAN_Z - 0.04), caisson, chanfrein=0.01)
for k in range(-3, 4):
    B(f"porte_joint{k}", (0.45 * k, 0.355, 0.45), (0.006, 0.005, 0.8), M("V_ombre", (0.12, 0.25, 0.22), 0.6), chanfrein=0)
    B(f"poignee{k}", (0.45 * k + 0.08, 0.35, 0.75), (0.1, 0.02, 0.014), poignee, chanfrein=0.003)
B("plan", (0, 0.64, PLAN_Z - 0.02), (3.3, 0.64, 0.04), plan_m, chanfrein=0.006)
# guirlande lumineuse du réveillon, en haut du mur
for k in range(25):
    x = -1.8 + 0.15 * k; z = 1.95 - 0.06 * math.sin(math.pi * ((k % 8) / 8.0))
    col = [(1.0, 0.75, 0.3), (1.0, 0.45, 0.35), (0.5, 0.8, 1.0)][k % 3]
    roger._sphere(f"lampion{k}", 0.018, M(f"V_lampion{k % 3}", col, 0.3, emission=(col, 6.0)), None, loc=(x, MUR_Y - 0.03, z))

# bassine (vinaigre tiède)
BX, BYY = -0.05, 0.62
bpy.ops.mesh.primitive_cone_add(radius1=0.12, radius2=0.155, depth=0.09, vertices=48, end_fill_type="NGON", location=(BX, BYY, PLAN_Z + 0.045))
bass = bpy.context.object; bass.name = "bassine"; bass.data.materials.append(bassine_m)
sol_m = bass.modifiers.new("epaisseur", "SOLIDIFY"); sol_m.thickness = 0.008
bpy.ops.mesh.primitive_cylinder_add(radius=0.143, depth=0.004, vertices=48, location=(BX, BYY, PLAN_Z + 0.07))
liquide = bpy.context.object; liquide.name = "vinaigre"
liq_m = mat_verre("V_liquide", 0.45, (0.95, 0.92, 0.75), 0.02); liquide.data.materials.append(liq_m)
bass_top = bpy.data.objects["bassine"].matrix_world.translation


def vide(nom, parent=None):
    o = bpy.data.objects.new(nom, None); sc.collection.objects.link(o); o.parent = parent; return o


def verre(nom, m):
    """Verre à pied : origine sous le pied ; pied, jambe, calice ouvert."""
    v = vide(nom)
    CY(f"{nom}_pied", (0, 0, 0.003), 0.036, 0.006, m, parent=v)
    CY(f"{nom}_jambe", (0, 0, 0.045), 0.0045, 0.08, m, parent=v, n=16)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.046, segments=32, ring_count=16, location=(0, 0, 0))
    o = bpy.context.object; o.name = f"{nom}_calice"; o.data.materials.append(m)
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="DESELECT"); bpy.ops.object.mode_set(mode="OBJECT")
    for vx in o.data.vertices:
        vx.select = vx.co.z > 0.012
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.delete(type="VERT"); bpy.ops.object.mode_set(mode="OBJECT")
    for p in o.data.polygons:
        p.use_smooth = True
    o.scale = (1.0, 1.0, 1.55); o.parent = v; o.location = (0, 0, 0.085 + 0.046 * 1.55)
    return v


MATS = [mat_verre(f"V_verre{k}", 0.7) for k in range(3)]
VERRES = [verre(f"verre{k}", MATS[k]) for k in range(3)]
VUSE_M = mat_verre("V_verre_use", 0.7); VUSE = verre("verre_use", VUSE_M)

# main + torchon (frotter / essuyer)
main_t = vide("main_torchon")
roger._sphere("main_t_paume", 0.05, peau, main_t, loc=(0, 0, 0), ech=(1.0, 0.9, 1.1))
CY("main_t_manche", (0.13, 0.03, -0.06), 0.048, 0.2, pull, parent=main_t, rot=(0, math.radians(65), 0))
torchon = B("torchon", (-0.035, -0.03, 0.0), (0.08, 0.012, 0.12), torchon_m, parent=main_t, chanfrein=0.004)
for k in range(3):
    B(f"torchon_raie{k}", (-0.035, -0.037, -0.04 + 0.04 * k), (0.081, 0.002, 0.01), torchon2, parent=main_t, chanfrein=0)
# bouteille de vinaigre
bouteille = vide("bouteille")
bm = mat_verre("V_bouteille", 0.55, (0.95, 0.95, 0.9), 0.05)
CY("bouteille_corps", (0, 0, 0.11), 0.042, 0.22, bm, parent=bouteille)
CY("bouteille_liquide", (0, 0, 0.09), 0.038, 0.17, liq_m, parent=bouteille)
CY("bouteille_col", (0, 0, 0.245), 0.016, 0.05, bm, parent=bouteille)
CY("bouteille_bouchon", (0, 0, 0.275), 0.018, 0.02, bouchon, parent=bouteille)
CY("bouteille_etiquette", (0, 0, 0.11), 0.0435, 0.08, etiquette, parent=bouteille)
bouteille.scale = (1.3, 1.3, 1.3)
# main qui tient un verre (plonger / sortir)
main_v = vide("main_verre")
roger._sphere("main_v_paume", 0.045, peau, main_v, loc=(0, 0, 0), ech=(1.0, 1.0, 0.9))
CY("main_v_manche", (0.12, 0.0, 0.05), 0.045, 0.2, pull, parent=main_v, rot=(0, math.radians(-60), 0))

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


lum("fenetre", "AREA", (-2.2, -2.2, 2.4), (math.radians(60), 0, math.radians(-45)), 90, 2.5, (1.0, 0.95, 0.88))
lum("plafonnier", "AREA", (0.0, -0.3, 2.9), (0, 0, 0), 35, 1.8, (1.0, 0.92, 0.8))
lum("contre", "AREA", (1.8, -1.8, 1.6), (math.radians(70), 0, math.radians(50)), 25, 2.0, (0.85, 0.9, 1.0))
lum("reflet", "AREA", (0.6, 0.1, 1.5), (math.radians(60), 0, math.radians(120)), 12, 0.6, (1.0, 1.0, 1.0))

sc.render.engine = "BLENDER_EEVEE"
ee = sc.eevee; ee.taa_render_samples = 8; ee.use_gtao = True; ee.gtao_distance = 0.3; ee.use_soft_shadows = True
ee.use_bloom = True; ee.bloom_intensity = 0.05; ee.shadow_cube_size = "1024"; ee.shadow_cascade_size = "2048"
sc.view_settings.view_transform = "Standard"; sc.view_settings.look = "None"
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1080, 1920, PCT
sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_mode = "RGB"

ROGER = (0.62, 0.05, 0.0)
TETE = Vector((ROGER[0], ROGER[1], 1.47))
CACHE = (5, 5, -5)
GP = [(-0.42, 0.62), (0.3, 0.55), (0.44, 0.7)]        # verres posés sur le plan de travail (x, y)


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


def verres_poses(u_voile=1.0, cacher=()):
    for k, (v, m) in enumerate(zip(VERRES, MATS)):
        v.rotation_euler = (0, 0, 0)
        v.location = CACHE if k in cacher else (GP[k][0], GP[k][1], PLAN_Z)
        voile(m, u_voile)


# ---------------------------------------------------------------- plans (tv = temps de la voix)
def plan(tv):
    cache(VUSE)
    voile(VUSE_M, 1.0)
    loin = tv >= T_BRILLENT                  # plans H, I, J : la bassine est rangée
    bass.location = (BX - (0.9 if loin else 0.0), BYY, PLAN_Z + 0.045)
    liquide.location = (BX - (0.9 if loin else 0.0), BYY, PLAN_Z + 0.07)
    if tv < T_CE:              # A : on frotte fort un verre terne avec un torchon (gros plan) ; « Arrête de frotter ! »
        verres_poses(1.0, cacher=(0,))
        v = VERRES[0]; voile(MATS[0], 1.0)
        sec = 0.004 * math.sin(tv * 40)
        v.location = (GP[0][0] + sec, GP[0][1], PLAN_Z); v.rotation_euler = (0, 0.05 * math.sin(tv * 40), 0)
        main_t.location = (GP[0][0] + 0.06 + 0.025 * math.sin(tv * 22), GP[0][1] - 0.06, PLAN_Z + 0.17 + 0.025 * math.cos(tv * 22))
        main_t.rotation_euler = (0, 0.4 * math.sin(tv * 22), 0)
        u = at(tv, -OFF, T_CE)
        visee(mix((GP[0][0] + 0.06, GP[0][1] - 0.6, PLAN_Z + 0.3), (GP[0][0] + 0.05, GP[0][1] - 0.5, PLAN_Z + 0.26), lisse(u)),
              (GP[0][0] + 0.03, GP[0][1], PLAN_Z + 0.13), 30)
        R.poser(pos=CACHE); cache(bouteille, main_v)
        return "A"
    cache(main_t)
    if tv < T_PRENDS:          # B : gros plan sur le voile blanc, la caméra tourne autour
        verres_poses(1.0)
        a = 0.5 * at(tv, T_CE, T_PRENDS) - 0.25
        c = (GP[0][0], GP[0][1], PLAN_Z + 0.15)
        visee((c[0] + 0.42 * math.sin(a), c[1] - 0.42 * math.cos(a), PLAN_Z + 0.27), c, 34)
        R.poser(pos=CACHE); cache(bouteille, main_v)
        return "B"
    if tv < T_PLONGES:         # C : Roger montre la bouteille de vinaigre blanc ; la bassine est prête
        verres_poses(1.0)
        visee((ROGER[0] - 0.1, ROGER[1] - 1.9, 1.3), TETE + Vector((-0.05, 0, -0.32)), 30)
        pose_roger(tv, sourcils=0.6, bras_d=(1.25, 0.15, 1.0), tete=(0.05, 0.0, -0.08))
        Md = main_d(); bouteille.location = Md.translation + Vector((0.0, -0.06, -0.08))
        bouteille.rotation_euler = (0, 0.15 * math.sin(tv * 2), 0)
        cache(main_v)
        return "C"
    R.poser(pos=CACHE); cache(bouteille)
    if tv < T_ET:              # D : les verres descendent dans la bassine, puis on attend dix minutes
        for k, (v, m) in enumerate(zip(VERRES, MATS)):
            voile(m, 1.0)
            dk = lisse(at(tv, T_PLONGES + 0.2 + 0.35 * k, T_PLONGES + 0.8 + 0.35 * k))
            dst = (BX - 0.06 + 0.06 * k, BYY + (0.04 if k == 1 else -0.03), PLAN_Z + 0.01)
            src = (GP[k][0], GP[k][1], PLAN_Z)
            p = mix(src, dst, dk); p = (p[0], p[1], p[2] + 0.12 * math.sin(math.pi * dk))
            v.location = p; v.rotation_euler = (0, 0, 0)
        main_v.location = CACHE
        u = at(tv, T_PLONGES, T_ET)
        visee(mix((BX + 0.1, BYY - 0.62, PLAN_Z + 0.6), (BX + 0.06, BYY - 0.52, PLAN_Z + 0.52), lisse(u)), (BX, BYY, PLAN_Z + 0.08), 30)
        return "D"
    if tv < T_LE:              # E : on sort un verre : le voile part tout seul, sans frotter
        for k, (v, m) in enumerate(zip(VERRES, MATS)):
            v.location = (BX - 0.06 + 0.06 * k, BYY + (0.04 if k == 1 else -0.03), PLAN_Z + 0.01); v.rotation_euler = (0, 0, 0)
            voile(m, 1.0 - lisse(at(tv, T_ET + 0.4, T_LE - 0.2)))
        lev = lisse(at(tv, T_ET, T_ET + 0.6))
        v = VERRES[1]; v.location = (BX, BYY + 0.04 - 0.08 * lev, PLAN_Z + 0.01 + 0.15 * lev)
        v.rotation_euler = (0, 0.12 * math.sin(tv * 2.5) * lev, 0)
        main_v.location = v.location + Vector((0.0, 0.0, 0.03)); main_v.rotation_euler = (0, 0, 0)
        u = at(tv, T_ET, T_LE)
        c = Vector((BX, BYY - 0.01, PLAN_Z + 0.21))
        visee(mix((BX + 0.12, BYY - 0.6, PLAN_Z + 0.32), (BX + 0.08, BYY - 0.46, PLAN_Z + 0.28), lisse(u)), c, 32)
        return "E"
    cache(main_v)
    if tv < T_RINCES:          # F : Roger explique (le vinaigre dissout le calcaire), verres propres à côté
        for k, (v, m) in enumerate(zip(VERRES, MATS)):
            v.location = (GP[k][0] + 0.3, GP[k][1] - 0.05, PLAN_Z); v.rotation_euler = (0, 0, 0); voile(m, 0.0)
        cache(VERRES[1])
        visee((ROGER[0] - 0.15, ROGER[1] - 1.85, 1.35), TETE + Vector((-0.15, 0, -0.3)), 30)
        pose_roger(tv, sourcils=0.5, bras_d=(1.0, 0.3, 0.9), bras_g=(0.4, 0.2, 0.6), tete=(0.0, 0.05, 0.05))
        return "F"
    R.poser(pos=CACHE)
    if tv < T_BRILLENT:        # G : rinçage puis torchon qui ne peluche pas, tout doux
        verres_poses(0.0)
        v = VERRES[0]
        main_t.location = (GP[0][0] + 0.02 * math.sin(tv * 5), GP[0][1] - 0.055, PLAN_Z + 0.16 + 0.015 * math.cos(tv * 5))
        main_t.rotation_euler = (0, 0.2 * math.sin(tv * 5), 0)
        if tv < K("essuies") - 0.2:
            cache(main_t)
        u = at(tv, T_RINCES, T_BRILLENT)
        visee(mix((GP[0][0] + 0.08, GP[0][1] - 0.68, PLAN_Z + 0.3), (GP[0][0] + 0.06, GP[0][1] - 0.6, PLAN_Z + 0.27), lisse(u)),
              (GP[0][0] + 0.03, GP[0][1], PLAN_Z + 0.13), 30)
        return "G"
    cache(main_t)
    if tv < T_SI:              # H : les trois verres brillent pour le réveillon (guirlande derrière)
        for k, (v, m) in enumerate(zip(VERRES, MATS)):
            v.location = (-0.12 + 0.12 * k, 0.6 + (0.04 if k == 1 else 0.0), PLAN_Z); v.rotation_euler = (0, 0, 0); voile(m, 0.0)
        a = 0.35 * at(tv, T_BRILLENT, T_SI) - 0.15
        c = (0.0, 0.62, PLAN_Z + 0.14)
        visee((c[0] + 0.62 * math.sin(a), c[1] - 0.62 * math.cos(a), PLAN_Z + 0.3), c, 30)
        return "H"
    if tv < T_Q:               # I : comparaison : le voile qui reste = verre usé
        verres_poses(0.0, cacher=(1, 2))
        VERRES[0].location = (-0.08, 0.6, PLAN_Z)
        VUSE.location = (0.08, 0.6, PLAN_Z); VUSE.rotation_euler = (0, 0, 0); voile(VUSE_M, 0.75)
        u = at(tv, T_SI, T_Q)
        visee(mix((0.02, 0.0, PLAN_Z + 0.3), (0.01, 0.08, PLAN_Z + 0.28), lisse(u)), (0.0, 0.6, PLAN_Z + 0.13), 30)
        return "I"
    # J : plan large, Roger derrière les verres qui brillent ; la question
    for k, (v, m) in enumerate(zip(VERRES, MATS)):
        v.location = (0.05 + 0.11 * k, 0.42, PLAN_Z); v.rotation_euler = (0, 0, 0); voile(m, 0.0)
    u = at(tv, T_Q, FIN + 1.0)
    visee(mix((0.4, ROGER[1] - 1.9, 1.36), (0.4, ROGER[1] - 1.7, 1.37), lisse(u)), Vector((0.42, 0.5, 1.15)), 29)
    up = at(tv, K("Oui") - 0.3, K("Oui") + 0.1)
    pose_roger(tv, pos=(0.68, 0.05, 0.0), sourcils=0.7, bras_g=(0.9, 0.9, 0.5), bras_d=(0.6 + 0.3 * up, 0.5 + 1.0 * up, 1.2 - 0.6 * up), tete=(0.0, 0.0, 0.12))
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
    for cle, o in (("verre0", VERRES[0]), ("verre1", VERRES[1]), ("verre2", VERRES[2]), ("use", VUSE), ("bassine", bass), ("bouteille", bouteille)):
        p = o.matrix_world.translation.copy() + Vector((0, 0, 0.13 if cle != "bassine" else 0.07))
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
