"""Vidéo test Blender (30 s) : « Ta porte frotte par terre ? Range le rabot ! » — une bague de paumelle sur chaque axe.
Usage : blender -b -noaudio --python episode_frotte.py -- <dossier> <t0> <t1> [pas=1] [pourcent=67]
Temps des mots : w_frotte.py (même dossier que ce script ou ../frotte). Écrit les images et images.json (plan, points 2D)."""
import bpy, sys, os, math, json
from mathutils import Vector, Matrix
ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI); sys.path.insert(0, os.path.join(ICI, "..", "frotte"))
import roger, decor_porte
from w_frotte import WORDS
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


T_RANGE, T_VRAI, T_BAGUE, T_OUV, T_SOUL, T_HOP = K("Range"), K("vrai"), K("bague"), K("ouvres"), K("soulevez"), K("Hop")
T_GLI, T_REP, T_REM, T_TOU, T_ATT, T_JEU, T_CHEZ = K("glisses"), K("reposes"), K("remonte"), K("touche"), K("Attention"), K("jeu"), K("chez")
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


# ---------------------------------------------------------------- scène
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
dec = decor_porte.construire()
R = roger.construire()
laiton = bpy.data.materials["D_laiton"]
bleu = bpy.data.materials.new("P_rabot"); bleu.use_nodes = True
pb = bleu.node_tree.nodes["Principled BSDF"]; pb.inputs["Base Color"].default_value = (0.1, 0.25, 0.6, 1)
pb.inputs["Metallic"].default_value = 0.6; pb.inputs["Roughness"].default_value = 0.35
hetre = bpy.data.materials["D_chene"]
marque = bpy.data.materials.new("P_rayure"); marque.use_nodes = True
pm = marque.node_tree.nodes["Principled BSDF"]; pm.inputs["Base Color"].default_value = (0.86, 0.72, 0.52, 1); pm.inputs["Roughness"].default_value = 0.9


def objet_vide(nom):
    o = bpy.data.objects.new(nom, None); sc.collection.objects.link(o); return o


# rabot : semelle bleue, poignée et bouton en bois
rabot = objet_vide("rabot")
for nom, loc, dim, m in (("rabot_corps", (0, 0, 0.03), (0.26, 0.075, 0.05), bleu), ("rabot_poignee", (-0.06, 0, 0.085), (0.08, 0.03, 0.07), hetre),
                         ("rabot_bouton", (0.09, 0, 0.075), (0.04, 0.04, 0.045), hetre)):
    o = decor_porte._boite(nom, loc, dim, m, parent=rabot, chanfrein=0.008)
rabot.location = (5, 5, -5)
# bague de paumelle (anneau en laiton)
bpy.ops.mesh.primitive_torus_add(major_radius=0.0115, minor_radius=0.0035, major_segments=40, minor_segments=12)
bague = bpy.context.object; bague.name = "bague"; bague.data.materials.append(laiton)
for p in bague.data.polygons:
    p.use_smooth = True
bague.location = (5, 5, -5)
# rayures du frottement sur le parquet : arc devant la porte
xg = dec["gonds"][0][0]
bpy.ops.mesh.primitive_torus_add(major_radius=0.78, minor_radius=0.006, major_segments=96, minor_segments=6, location=(xg, 1.13, 0.001))
ray = bpy.context.object; ray.name = "rayure"; ray.scale = (1, 1, 0.15); ray.data.materials.append(marque)
# ne garder qu'un quart d'arc (côté couloir)
import bmesh
bm = bmesh.new(); bm.from_mesh(ray.data)
bmesh.ops.delete(bm, geom=[v for v in bm.verts if not (v.co.x > 0.05 and v.co.y < -0.05)], context="VERTS")
bm.to_mesh(ray.data); bm.free()

cam = bpy.data.objects.new("camera", bpy.data.cameras.new("camera")); sc.collection.objects.link(cam); sc.camera = cam
cam.data.sensor_width = 36
w = bpy.data.worlds.new("monde"); sc.world = w; w.use_nodes = True
fond = w.node_tree.nodes["Background"]; fond.inputs[0].default_value = (0.55, 0.6, 0.7, 1); fond.inputs[1].default_value = 0.15
sc.render.engine = "BLENDER_EEVEE"
ee = sc.eevee; ee.taa_render_samples = 8; ee.use_gtao = True; ee.gtao_distance = 0.4; ee.use_soft_shadows = True
ee.use_bloom = True; ee.bloom_intensity = 0.03; ee.shadow_cube_size = "1024"; ee.shadow_cascade_size = "2048"
sc.view_settings.view_transform = "Standard"; sc.view_settings.look = "None"
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1080, 1920, PCT
sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_mode = "RGB"
decor_porte.eclairage(dec, False)
bpy.data.objects["tapis"].hide_render = True          # le tapis cachait le bas de la porte
bague.scale = (1.8, 1.8, 1.8)                           # bague exagérée pour qu'on la voie sur un téléphone

ROGER = (0.98, 0.55, 0.0)
TETE = Vector((ROGER[0], ROGER[1], 1.47))
GB, GH = Vector(dec["gonds"][0]), Vector(dec["gonds"][1])


def visee(pos, cible, focale):
    cam.location = pos
    cam.rotation_euler = (Vector(cible) - Vector(pos)).to_track_quat("-Z", "Y").to_euler()
    cam.data.lens = focale


def lacet_vers(p, c): return math.atan2(c[0] - p[0], -(c[1] - p[1]))


def pose_roger(tv, pos=ROGER, **extra):
    tete = extra.pop("tete", (0.0, 0.0, 0.0))
    hoche = 0.05 * math.sin(tv * 7.0) if parle(tv) else 0.0
    lacet = extra.pop("lacet_abs", None)
    if lacet is None:
        lacet = lacet_vers(pos, cam.location) + extra.pop("lacet_plus", 0.0)
    p = dict(pos=pos, lacet=lacet,
             bouche=bouche(tv), paupieres=paupieres(tv), respire=0.5 + 0.5 * math.sin(tv * 2.2), tete=(tete[0] + hoche, tete[1], tete[2]))
    p.update(extra)
    R.poser(**p)


def main_d():
    bpy.context.view_layer.update()
    return bpy.data.objects["Roger_main_d"].matrix_world.copy()


def cache(*objs):
    for o in objs:
        o.location = (5, 5, -5)


# ---------------------------------------------------------------- plans (tv = temps de la voix)
def plan(tv):
    """Règle caméra, Roger, porte (angle, hauteur), rabot, bague ; renvoie (nom, angle, levée)."""
    if tv < T_RANGE:          # A : la porte racle le parquet ; caméra au ras du sol
        u = at(tv, -OFF, T_RANGE)
        ang = 0.55 * (0.5 - 0.5 * math.cos((tv + OFF) * 3.2))
        visee(mix((0.95, 0.1, 0.3), (0.85, 0.25, 0.27), lisse(u)), (0.12, 0.95, 0.05), 28)
        R.poser(pos=(5, 5, -5)); cache(rabot, bague)
        return "A", ang, 0.0
    if tv < T_VRAI:           # B : Roger, rabot à la main, le jette (« Range le rabot ! »)
        visee((ROGER[0] + 0.2, ROGER[1] - 2.0, 1.35), TETE + Vector((0, 0, -0.3)), 40)
        jette = at(tv, T_RANGE + 0.25, T_RANGE + 0.55)
        pose_roger(tv, sourcils=-0.5 + 1.2 * jette, bras_d=(0.9 + 1.2 * jette, 0.35, 1.0 - 0.8 * jette), tete=(0.0, 0.0, -0.1))
        if tv < T_RANGE + 0.5:
            M = main_d(); rabot.location = M.translation + Vector((0.0, -0.02, -0.02)); rabot.rotation_euler = (0.2, 0.3, 1.2)
        else:
            dt = tv - (T_RANGE + 0.5); depart = Vector((ROGER[0] + 0.3, ROGER[1] - 0.25, 1.75))
            rabot.location = depart + Vector((1.4 * dt, 0.5 * dt, 2.0 * dt - 4.9 * dt * dt)); rabot.rotation_euler = (dt * 9, dt * 5, 1.2)
        cache(bague)
        return "B", 0.0, 0.0
    if tv < T_OUV:            # C : la bague dans la main de Roger, en très gros plan
        u = at(tv, T_VRAI, T_OUV)
        pose_roger(tv, sourcils=0.6, bras_d=(1.35, 0.0, 1.1), tete=(0.1, 0.0, 0.0))
        M = main_d(); paume = M.translation + Vector((0, -0.1, 0.045))
        bague.location = paume; bague.rotation_euler = (math.radians(70), 0, tv * 2.0)
        cible = (paume + TETE) * 0.5
        visee(mix(cible + Vector((0.15, -1.25, 0.05)), cible + Vector((0.12, -1.05, 0.05)), lisse(u)), cible, 42)
        cache(rabot)
        return "C", 0.0, 0.0
    if tv < T_GLI:            # D : porte ouverte en grand, Roger la soulève (« Hop »)
        u = at(tv, T_OUV, T_GLI)
        ang = 1.35 * lisse(at(tv, T_OUV, T_OUV + 0.8))
        leve = 0.07 * lisse(at(tv, T_HOP - 0.15, T_HOP + 0.15))
        visee(mix((-1.0, -1.35, 1.35), (-0.85, -1.15, 1.32), u), (0.15, 0.7, 0.95), 28)
        pr = (0.42, 0.72, 0.0)
        pose_roger(tv, pos=pr, lacet_abs=-math.pi / 2 + 0.25, bras_g=(1.35, 0.0, 0.35), bras_d=(1.35, 0.0, 0.35), saut=leve * 0.6,
                   sourcils=0.3 + 0.5 * leve / 0.07)
        cache(rabot, bague)
        return "D", ang, leve
    if tv < T_REP:            # E : gros plan sur le gond du bas : la bague descend sur l'axe
        u = at(tv, T_GLI, T_REP)
        axe = GB + Vector((0, 0, -0.06))
        bague.location = axe + Vector((0, 0, 0.18 * (1 - lisse(at(tv, T_GLI + 0.2, T_GLI + 1.0))) + 0.016))
        bague.rotation_euler = (0, 0, tv)
        visee(mix(axe + Vector((-0.12, -0.36, 0.13)), axe + Vector((-0.1, -0.3, 0.11)), u), axe + Vector((0, 0, 0.04)), 55)
        R.poser(pos=(5, 5, -5)); cache(rabot)
        return "E", 0.0, -10.0          # porte sortie de ses gonds (posée hors champ) : on ne voit que l'axe fixe
    if tv < T_ATT:            # F : la porte reposée, remontée de 3 mm ; elle passe sans toucher le sol
        u = at(tv, T_REP, T_ATT)
        ang = 1.35 * (1 - lisse(at(tv, T_REP, T_REP + 0.6))) + 0.5 * (0.5 - 0.5 * math.cos(max(0.0, tv - T_REM) * 3.2))
        visee(mix((0.95, 0.1, 0.3), (0.85, 0.25, 0.27), u), (0.12, 0.95, 0.05), 28)
        R.poser(pos=(5, 5, -5)); cache(rabot, bague)
        return "F", ang, 0.02
    if tv < T_CHEZ:           # G : le jeu en haut de la porte
        u = at(tv, T_ATT, T_CHEZ)
        visee(mix((0.34, 0.42, 2.0), (0.33, 0.52, 2.02), u), (0.32, 1.14, 2.04), 48)
        R.poser(pos=(5, 5, -5)); cache(rabot, bague)
        return "G", 0.0, 0.02
    # H : Roger pose la question
    u = at(tv, T_CHEZ, FIN + 1.0)
    visee(mix((ROGER[0] + 0.25, ROGER[1] - 1.9, 1.48), (ROGER[0] + 0.2, ROGER[1] - 1.65, 1.48), lisse(u)), TETE + Vector((0, 0, -0.12)), 45)
    pose_roger(tv, sourcils=0.7, bras_g=(0.6, 0.6, 1.2), bras_d=(0.6, 0.6, 1.2), tete=(0.0, 0.0, 0.12))
    cache(rabot, bague)
    return "H", 0.0, 0.02


# ---------------------------------------------------------------- rendu
infos = {}
chemin_json = os.path.join(DOSSIER, "images.json")
if os.path.exists(chemin_json):
    infos = json.load(open(chemin_json))
f0, f1 = int(round(T0 * FPS)), int(round(T1 * FPS))
for f in range(f0, f1, PAS):
    t = f / FPS; tv = t - OFF
    nom, angle, leve = plan(tv)
    dec["pivot"].rotation_euler = (0, 0, -angle)
    dec["pivot"].location.z = 0.005 + leve
    bpy.context.view_layer.update()
    pts = {}
    for cle, p in (("gond_bas", GB), ("gond_haut", GH), ("bas_porte", Vector((0.3, 1.13, 0.01 + leve))),
                   ("haut_porte", Vector((0.3, 1.14, 2.035))), ("bague", bague.location.copy())):
        v = world_to_camera_view(sc, cam, p)
        pts[cle] = [round(v.x * 1080, 1), round((1 - v.y) * 1920, 1), round(v.z, 3)]
    infos[str(f)] = {"plan": nom, "points": pts}
    sc.render.filepath = os.path.join(DOSSIER, f"f_{f:05d}.png")
    bpy.ops.render.render(write_still=True)
    if f % 30 == 0:
        print(f"image {f} (t = {t:.2f} s, plan {nom})", flush=True)
json.dump(infos, open(chemin_json, "w"))
print("fini", flush=True)
