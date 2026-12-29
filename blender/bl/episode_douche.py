"""Vidéo Blender (≈ 28 s) : « Arrête de frotter ta paroi ! » — vinaigre blanc + eau chaude, un quart d'heure, éponge douce,
puis la raclette après chaque douche.
Usage : blender -b -noaudio --python episode_douche.py -- <dossier> <t0> <t1> [pas=1] [pourcent=67]
Temps des mots : w_douche.py (dossier ../douche). Écrit les images et images.json (plan, points 2D pour l'habillage)."""
import bpy, sys, os, math, json
from mathutils import Vector
ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI); sys.path.insert(0, os.path.join(ICI, "..", "douche"))
import roger, decor_porte as dp
from w_douche import WORDS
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


T_PRENDS, T_MOITIE, T_VAPO, T_LA, T_LAISSES, T_DISSOUT = K("Prends"), K("Moitié"), K("vaporises"), K("là"), K("laisses"), K("dissout")
T_FROTTER, T_UN, T_RINCES, T_BRILLE, T_APRES, T_RACLETTE, T_BON = (K("Frotter", 2), K("Un", 2), K("rinces"), K("brille"), K("après"),
                                                                   K("raclette"), K("Bon"))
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


# ---------------------------------------------------------------- décor : salle de bain, douche à l'italienne, paroi vitrée
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
M = dp._mat


def carrelage(nom, c1, c2, joint, ech, rangs):
    m = bpy.data.materials.new(nom); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes["Principled BSDF"]; b.inputs["Roughness"].default_value = 0.25
    coord = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping"); mp.inputs["Rotation"].default_value = (math.radians(90), 0, 0)
    nt.links.new(coord.outputs["Object"], mp.inputs["Vector"])
    br = nt.nodes.new("ShaderNodeTexBrick"); br.offset = 0.0; br.inputs["Scale"].default_value = ech
    br.inputs["Brick Width"].default_value = 1.0; br.inputs["Row Height"].default_value = rangs
    br.inputs["Mortar Size"].default_value = 0.012; br.inputs["Mortar Smooth"].default_value = 0.2
    br.inputs["Color1"].default_value = (*c1, 1); br.inputs["Color2"].default_value = (*c2, 1)
    br.inputs["Mortar"].default_value = (*joint, 1)
    nt.links.new(mp.outputs["Vector"], br.inputs["Vector"])
    nt.links.new(br.outputs["Color"], b.inputs["Base Color"])
    bump = nt.nodes.new("ShaderNodeBump"); bump.inputs["Strength"].default_value = 0.25; bump.invert = True
    nt.links.new(br.outputs["Fac"], bump.inputs["Height"]); nt.links.new(bump.outputs["Normal"], b.inputs["Normal"])
    return m


faience = carrelage("S_faience", (0.16, 0.36, 0.44), (0.18, 0.4, 0.48), (0.82, 0.84, 0.84), 6.0, 0.5)
faience_mur = carrelage("S_faience_mur", (0.9, 0.9, 0.88), (0.86, 0.87, 0.86), (0.7, 0.72, 0.72), 4.0, 0.5)
sol_m = carrelage("S_sol", (0.42, 0.4, 0.38), (0.38, 0.36, 0.34), (0.25, 0.25, 0.25), 2.5, 1.0)
chrome = M("S_chrome", (0.9, 0.9, 0.92), 0.08, metal=1.0)
noir = M("S_noir", (0.05, 0.05, 0.06), 0.5)
caoutchouc = M("S_caoutchouc", (0.08, 0.08, 0.09), 0.7)
blanc = M("S_blanc", (0.93, 0.93, 0.92), 0.3)
eponge_j = M("S_eponge_j", (0.98, 0.78, 0.12), 0.95)
eponge_v = M("S_eponge_v", (0.12, 0.5, 0.2), 0.9)
eponge_b = M("S_eponge_b", (0.35, 0.62, 0.95), 0.95)
rouge = M("S_rouge", (0.85, 0.15, 0.12), 0.4)
peau = roger._mat("R_peau", (0.86, 0.58, 0.45), 0.42, sss=0.25)
pull = roger._mat("R_pull", (0.95, 0.66, 0.06), 0.9, bosses=("jean", 160.0, 0.12))
serviette = M("S_serviette", (0.95, 0.45, 0.35), 0.95)

B = dp._boite
B("sol", (0, -0.5, -0.025), (8, 8, 0.05), sol_m, chanfrein=0)
B("mur_douche", (0, 0.92, 1.4), (1.3, 0.06, 2.8), faience, chanfrein=0)          # fond de la douche : faïence bleu canard
B("mur_douche_g", (-0.62, 0.45, 1.4), (0.06, 1.0, 2.8), faience, chanfrein=0)
B("mur_sdb", (1.9, 0.92, 1.4), (2.6, 0.06, 2.8), faience_mur, chanfrein=0)       # reste de la salle de bain
B("receveur", (0, 0.45, 0.02), (1.2, 0.95, 0.04), blanc, chanfrein=0.01)
# robinetterie : barre de douche, pommeau, mitigeur
dp._cyl("barre", (0.0, 0.86, 1.45), 0.012, 1.0, chrome)
dp._cyl("pommeau", (0.0, 0.78, 2.0), 0.09, 0.025, chrome, rot=(math.radians(70), 0, 0))
dp._cyl("bras_pommeau", (0.0, 0.84, 1.96), 0.01, 0.14, chrome, rot=(math.radians(60), 0, 0))
B("mitigeur", (0.0, 0.86, 1.05), (0.22, 0.05, 0.06), chrome, chanfrein=0.02)
# meuble, miroir, serviette (côté salle de bain, derrière Roger)
B("meuble", (1.95, 0.7, 0.42), (1.0, 0.45, 0.84), M("S_meuble", (0.62, 0.45, 0.3), 0.5, motif=("bois", (0.64, 0.47, 0.31), (0.52, 0.36, 0.22), 9.0)), chanfrein=0.01)
B("vasque", (1.95, 0.68, 0.87), (0.6, 0.4, 0.06), blanc, chanfrein=0.02)
B("miroir", (1.95, 0.88, 1.55), (0.8, 0.02, 0.8), M("S_miroir", (0.85, 0.88, 0.9), 0.03, metal=1.0), chanfrein=0.004)
B("serviette", (1.1, 0.86, 1.25), (0.35, 0.05, 0.6), serviette, chanfrein=0.02)
dp._cyl("porte_serviette", (1.1, 0.86, 1.56), 0.01, 0.45, chrome, rot=(0, math.radians(90), 0))

# paroi vitrée : x de -0.55 à 0.55, z de 0.06 à 2.0, plan y = 0 ; profilé chromé
GX0, GX1, GZ0, GZ1 = -0.55, 0.55, 0.06, 2.0
verre = bpy.data.materials.new("S_verre"); verre.use_nodes = True
vb = verre.node_tree.nodes["Principled BSDF"]
vb.inputs["Base Color"].default_value = (0.8, 0.92, 0.95, 1); vb.inputs["Roughness"].default_value = 0.03
vb.inputs["Alpha"].default_value = 0.12; vb.inputs["Specular IOR Level"].default_value = 0.9
verre.blend_method = "BLEND"; verre.shadow_method = "NONE"; verre.use_backface_culling = False
B("verre", ((GX0 + GX1) / 2, 0.0, (GZ0 + GZ1) / 2), (GX1 - GX0, 0.008, GZ1 - GZ0), verre, chanfrein=0)
B("profile_bas", (0, 0, GZ0 - 0.01), (1.12, 0.03, 0.03), chrome, chanfrein=0.004)
B("profile_d", (GX1 + 0.01, 0, (GZ0 + GZ1) / 2), (0.03, 0.03, GZ1 - GZ0 + 0.03), chrome, chanfrein=0.004)
B("profile_g", (GX0 - 0.01, 0, (GZ0 + GZ1) / 2), (0.03, 0.03, GZ1 - GZ0 + 0.03), chrome, chanfrein=0.004)
dp._cyl("barre_stab", (0.0, 0.45, GZ1 + 0.02), 0.01, 0.9, chrome, rot=(math.radians(90), 0, 0))

# couches sur le verre (côté caméra, y = -0.006) : calcaire (taches blanches) et gouttes ; réglées image par image
VAL = {}


def couche(nom, couleur, rug, alpha_max, ech, etire, y):
    m = bpy.data.materials.new(nom); m.use_nodes = True
    nt = m.node_tree; nodes = nt.nodes; L = nt.links
    b = nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (*couleur, 1); b.inputs["Roughness"].default_value = rug
    coord = nodes.new("ShaderNodeTexCoord")
    mp = nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (1.0, 1.0, etire)
    L.new(coord.outputs["Object"], mp.inputs["Vector"])
    nz = nodes.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = ech; nz.inputs["Detail"].default_value = 8.0
    nz.inputs["Roughness"].default_value = 0.62
    L.new(mp.outputs["Vector"], nz.inputs["Vector"])
    seuil = nodes.new("ShaderNodeValue"); seuil.name = "seuil"; seuil.outputs[0].default_value = 0.5
    qte = nodes.new("ShaderNodeValue"); qte.name = "qte"; qte.outputs[0].default_value = 1.0
    coupe = nodes.new("ShaderNodeValue"); coupe.name = "coupe"; coupe.outputs[0].default_value = 99.0
    sub = nodes.new("ShaderNodeMath"); sub.operation = "SUBTRACT"
    L.new(nz.outputs["Fac"], sub.inputs[0]); L.new(seuil.outputs[0], sub.inputs[1])
    mul = nodes.new("ShaderNodeMath"); mul.operation = "MULTIPLY"; mul.use_clamp = True; mul.inputs[1].default_value = 9.0
    L.new(sub.outputs[0], mul.inputs[0])
    m2 = nodes.new("ShaderNodeMath"); m2.operation = "MULTIPLY"; L.new(mul.outputs[0], m2.inputs[0]); L.new(qte.outputs[0], m2.inputs[1])
    # zone nettoyée : au-dessus de « coupe » (z monde ≈ z objet + centre) tout est propre
    sep = nodes.new("ShaderNodeSeparateXYZ"); L.new(coord.outputs["Object"], sep.inputs[0])
    lt = nodes.new("ShaderNodeMath"); lt.operation = "LESS_THAN"; L.new(sep.outputs["Z"], lt.inputs[0]); L.new(coupe.outputs[0], lt.inputs[1])
    m3 = nodes.new("ShaderNodeMath"); m3.operation = "MULTIPLY"; L.new(m2.outputs[0], m3.inputs[0]); L.new(lt.outputs[0], m3.inputs[1])
    m4 = nodes.new("ShaderNodeMath"); m4.operation = "MULTIPLY"; m4.inputs[1].default_value = alpha_max
    L.new(m3.outputs[0], m4.inputs[0]); L.new(m4.outputs[0], b.inputs["Alpha"])
    m.blend_method = "BLEND"; m.shadow_method = "NONE"
    o = B(nom, ((GX0 + GX1) / 2, y, (GZ0 + GZ1) / 2), (GX1 - GX0 - 0.01, 0.001, GZ1 - GZ0 - 0.01), m, chanfrein=0)
    VAL[nom] = {k: nodes[k].outputs[0] for k in ("seuil", "qte", "coupe")}
    return o


CZ = (GZ0 + GZ1) / 2
couche("calcaire", (0.97, 0.97, 0.95), 0.75, 0.92, 7.0, 0.45, -0.006)
couche("gouttes", (0.7, 0.85, 1.0), 0.02, 0.6, 45.0, 0.6, -0.009)


def regle(nom, seuil=None, qte=None, coupe_monde=None):
    v = VAL[nom]
    if seuil is not None:
        v["seuil"].default_value = seuil
    if qte is not None:
        v["qte"].default_value = qte
    v["coupe"].default_value = 99.0 if coupe_monde is None else (coupe_monde - CZ)


def vide(nom, parent=None):
    o = bpy.data.objects.new(nom, None); sc.collection.objects.link(o); o.parent = parent; return o


def main_avec_manche(nom, parent, loc_main, rot_manche=(math.radians(90), 0, 0)):
    roger._sphere(f"{nom}_paume", 0.05, peau, parent, loc=loc_main, ech=(1.0, 0.85, 1.0))
    roger._sphere(f"{nom}_pouce", 0.02, peau, parent, loc=(loc_main[0] + 0.04, loc_main[1] + 0.01, loc_main[2] + 0.03), ech=(1.0, 1.0, 1.5))
    dp._cyl(f"{nom}_manche", (loc_main[0] + 0.0, loc_main[1] - 0.11, loc_main[2] - 0.04), 0.05, 0.18, pull, parent=parent, rot=rot_manche)


# éponge : origine = face qui touche le verre (y = 0), corps vers -Y ; face verte (grattoir) contre le verre
eponge = vide("eponge")
B("eponge_vert", (0, -0.008, 0), (0.13, 0.016, 0.085), eponge_v, parent=eponge, chanfrein=0.004)
B("eponge_jaune", (0, -0.038, 0), (0.13, 0.045, 0.085), eponge_j, parent=eponge, chanfrein=0.012)
main_avec_manche("main_ep", eponge, (0.0, -0.09, 0.0))
# éponge douce (bleue, microfibre)
douce = vide("douce")
B("douce_corps", (0, -0.025, 0), (0.14, 0.05, 0.09), eponge_b, parent=douce, chanfrein=0.018)
main_avec_manche("main_do", douce, (0.0, -0.09, 0.0))

# vaporisateur : origine = buse ; corps vers -Z
vapo = vide("vapo")
flacon = bpy.data.materials.new("S_flacon"); flacon.use_nodes = True
fb = flacon.node_tree.nodes["Principled BSDF"]; fb.inputs["Base Color"].default_value = (0.92, 0.95, 0.97, 1)
fb.inputs["Roughness"].default_value = 0.15; fb.inputs["Alpha"].default_value = 0.55; flacon.blend_method = "BLEND"; flacon.shadow_method = "HASHED"
dp._cyl("vapo_corps", (0, 0.06, -0.17), 0.045, 0.2, flacon, parent=vapo)
dp._cyl("vapo_liquide", (0, 0.06, -0.2), 0.04, 0.13, M("S_liquide", (0.85, 0.9, 0.95), 0.1), parent=vapo)
dp._cyl("vapo_col", (0, 0.06, -0.055), 0.02, 0.03, blanc, parent=vapo)
B("vapo_tete", (0, 0.035, -0.02), (0.04, 0.09, 0.05), rouge, parent=vapo, chanfrein=0.008)
B("vapo_gachette", (0, 0.015, -0.06), (0.02, 0.012, 0.05), rouge, parent=vapo, chanfrein=0.004)
bpy.ops.object.text_add(location=(0, 0, 0)); etiq = bpy.context.object; etiq.name = "vapo_etiquette"
etiq.data.body = "VINAIGRE"; etiq.data.size = 0.022; etiq.data.align_x = "CENTER"; etiq.data.extrude = 0.001
etiq.data.materials.append(M("S_etiquette", (0.1, 0.25, 0.6), 0.5)); etiq.parent = vapo
etiq.rotation_euler = (math.radians(90), math.radians(90), 0); etiq.location = (-0.047, 0.06, -0.17)
# brume du jet : cône clair semi-transparent, vers -Y depuis la buse
brume_m = bpy.data.materials.new("S_brume"); brume_m.use_nodes = True
bb = brume_m.node_tree.nodes["Principled BSDF"]; bb.inputs["Base Color"].default_value = (1, 1, 1, 1)
bb.inputs["Alpha"].default_value = 0.28; bb.inputs["Emission Color"].default_value = (1, 1, 1, 1); bb.inputs["Emission Strength"].default_value = 0.4
brume_m.blend_method = "BLEND"; brume_m.shadow_method = "NONE"
bpy.ops.mesh.primitive_cone_add(radius1=0.1, radius2=0.004, depth=0.3, vertices=24, location=(0, 0, 0), rotation=(math.radians(90), 0, 0))
brume = bpy.context.object; brume.name = "brume"; brume.data.materials.append(brume_m)
bpy.ops.object.transform_apply(rotation=True)
for p in brume.data.polygons:
    p.use_smooth = True
main_avec_manche("main_va", vapo, (0.0, 0.08, -0.12), rot_manche=(math.radians(60), 0, 0))

# raclette : origine = lame en caoutchouc (contre le verre), manche vers le bas
raclette = vide("raclette")
B("raclette_lame", (0, -0.006, 0), (0.3, 0.012, 0.03), caoutchouc, parent=raclette, chanfrein=0.003)
B("raclette_tete", (0, -0.022, 0.0), (0.31, 0.025, 0.04), noir, parent=raclette, chanfrein=0.006)
dp._cyl("raclette_manche", (0, -0.04, -0.1), 0.015, 0.18, noir, parent=raclette)
main_avec_manche("main_ra", raclette, (0.0, -0.06, -0.15))

R = roger.construire()
cam = bpy.data.objects.new("camera", bpy.data.cameras.new("camera")); sc.collection.objects.link(cam); sc.camera = cam
cam.data.sensor_width = 36
w = bpy.data.worlds.new("monde"); sc.world = w; w.use_nodes = True
fond = w.node_tree.nodes["Background"]; fond.inputs[0].default_value = (0.7, 0.75, 0.8, 1); fond.inputs[1].default_value = 0.06


def lum(nom, type_, loc, rot, energie, taille, couleur):
    dat = bpy.data.lights.new(nom, type_); dat.energy = energie; dat.color = couleur
    if type_ == "AREA":
        dat.size = taille
    else:
        dat.shadow_soft_size = taille
    o = bpy.data.objects.new(nom, dat); sc.collection.objects.link(o); o.location = loc; o.rotation_euler = rot
    return o


lum("cle", "AREA", (1.4, -2.0, 2.4), (math.radians(55), 0, math.radians(35)), 55, 2.5, (1.0, 0.96, 0.9))
lum("plafonnier", "AREA", (0.5, -0.3, 2.8), (0, 0, 0), 20, 1.5, (1.0, 0.94, 0.85))
lum("douche", "AREA", (0.0, 0.5, 2.6), (0, 0, 0), 15, 0.8, (0.9, 0.95, 1.0))
lum("contre", "AREA", (-1.6, -1.5, 1.6), (math.radians(70), 0, math.radians(-50)), 15, 2.0, (0.85, 0.9, 1.0))

sc.render.engine = "BLENDER_EEVEE"
ee = sc.eevee; ee.taa_render_samples = 8; ee.use_gtao = True; ee.gtao_distance = 0.3; ee.use_soft_shadows = True
ee.use_bloom = True; ee.bloom_intensity = 0.03; ee.shadow_cube_size = "1024"; ee.shadow_cascade_size = "2048"
ee.use_ssr = True
sc.view_settings.view_transform = "Standard"; sc.view_settings.look = "None"
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1080, 1920, PCT
sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_mode = "RGB"

ROGER = (1.05, -0.35, 0.0)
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
    lacet += extra.pop("lacet_plus", 0.0)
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


# ---------------------------------------------------------------- plans (tv = temps de la voix)
def tartre(tv):
    """Seuil du bruit (plus haut = moins de taches) : plein de calcaire, puis il fond sous le vinaigre."""
    s = 0.5
    s += 0.07 * lisse(at(tv, T_LA, T_LAISSES))          # « ça commence à fondre »
    s += 0.05 * lisse(at(tv, T_LAISSES, T_FROTTER))     # le quart d'heure
    return s


def jet(tv, debut, n=3, periode=0.55):
    """Intensité de la brume (0 à 1) pour n pressions à partir de debut."""
    if tv < debut:
        return 0.0
    k = int((tv - debut) / periode)
    if k >= n:
        return 0.0
    u = (tv - debut) / periode - k
    return math.sin(math.pi * clamp(u / 0.5)) if u < 0.5 else 0.0


ETAT = {}


def plan(tv):
    regle("calcaire", seuil=tartre(tv), qte=1.0, coupe_monde=None)
    regle("gouttes", seuil=0.62, qte=0.0, coupe_monde=None)
    cache(eponge, douce, vapo, brume, raclette)
    brume.scale = (1, 1, 1)
    if tv < T_PRENDS:          # A : l'éponge frotte fort la vitre blanche ; Roger crie « Arrête »
        u = at(tv, -OFF, T_PRENDS)
        visee(mix((0.32, -0.95, 1.38), (0.22, -0.72, 1.33), lisse(u)), (0.0, 0.0, 1.3), 38)
        arret = lisse(at(tv, T_PRENDS - 0.5, T_PRENDS - 0.15))
        f = math.sin((tv + OFF) * 22.0) * (1 - arret)
        eponge.location = (0.02 + 0.12 * f, -0.0, 1.3 + 0.04 * math.sin((tv + OFF) * 11.0) * (1 - arret))
        eponge.rotation_euler = (0, 0.15 * f, 0)
        R.poser(pos=CACHE)
        return "A"
    if tv < T_MOITIE:          # B : Roger montre le vaporisateur de vinaigre blanc
        u = at(tv, T_PRENDS, T_MOITIE)
        visee(mix((ROGER[0] + 0.0, ROGER[1] - 2.2, 1.3), (ROGER[0] + 0.05, ROGER[1] - 1.95, 1.3), u), TETE + Vector((0.15, 0, -0.35)), 36)
        pose_roger(tv, sourcils=0.6, bras_d=(1.05, 0.25, 0.55), tete=(0.05, 0.0, -0.06))
        Md = main_d(); vapo.location = Md.translation + Vector((0.0, -0.1, 0.16)); vapo.rotation_euler = (0, 0, math.radians(-90) + 0.25 * math.sin(tv * 2))
        vapo.scale = (1.4, 1.4, 1.4)
        return "B"
    vapo.scale = (1, 1, 1)
    if tv < T_LA:              # C : on vaporise toute la vitre (pressions), gouttes qui apparaissent
        u = at(tv, T_MOITIE, T_LA)
        visee(mix((0.75, -1.2, 1.3), (0.65, -1.05, 1.3), u), (0.05, -0.15, 1.25), 34)
        haut = 1.45 - 0.3 * lisse(at(tv, T_VAPO, T_LA))
        vapo.location = (0.15 + 0.12 * math.sin(tv * 3.0), -0.34, haut)
        vapo.rotation_euler = (0, 0, math.radians(180))
        i = max(jet(tv, T_MOITIE + 0.2, n=2, periode=0.6), jet(tv, T_VAPO, n=5, periode=0.5))
        brume.location = (vapo.location[0], vapo.location[1] + 0.2, haut + 0.0)
        brume.scale = (0.3 + 0.7 * i, 0.3 + 0.7 * i, 0.3 + 0.7 * i) if i > 0.02 else (0.001, 0.001, 0.001)
        regle("gouttes", seuil=0.66 - 0.1 * lisse(at(tv, T_MOITIE + 0.2, T_LA)), qte=1.0)
        R.poser(pos=CACHE)
        return "C"
    if tv < T_LAISSES:         # D : gros plan : les traces blanches fondent
        u = at(tv, T_LA, T_LAISSES)
        visee(mix((0.12, -0.62, 1.22), (0.08, -0.48, 1.2), lisse(u)), (0.0, 0.0, 1.18), 40)
        regle("gouttes", seuil=0.56 + 0.04 * u, qte=1.0)
        R.poser(pos=CACHE)
        return "D"
    if tv < T_FROTTER:         # E : plan large, Roger attend un quart d'heure, bras croisés
        u = at(tv, T_LAISSES, T_FROTTER)
        visee(mix((0.85, -2.6, 1.35), (0.8, -2.35, 1.33), u), (0.72, 0.0, 1.1), 30)
        regle("gouttes", seuil=0.6 + 0.03 * u, qte=1.0)
        pose_roger(tv, lacet_plus=-0.35, sourcils=0.3, bras_g=(0.9, -0.3, 1.9), bras_d=(0.9, -0.3, 1.9), tete=(0.0, -0.25, 0.0))
        return "E"
    if tv < T_UN:              # F : frotter fort avec le côté vert : ça raye
        u = at(tv, T_FROTTER, T_UN)
        visee(mix((0.2, -0.6, 1.18), (0.16, -0.5, 1.16), u), (0.0, 0.0, 1.14), 40)
        f = math.sin(tv * 24.0)
        eponge.location = (0.0 + 0.1 * f, 0.0, 1.15); eponge.rotation_euler = (0, 0.12 * f, 0)
        regle("gouttes", seuil=0.63, qte=1.0)
        R.poser(pos=CACHE)
        return "F"
    if tv < T_APRES:           # G : éponge douce de haut en bas : la vitre redevient nette ; « ça brille »
        u = at(tv, T_UN, T_RINCES + 0.2)
        visee(mix((0.4, -1.45, 1.3), (0.32, -1.25, 1.28), at(tv, T_UN, T_APRES)), (0.0, 0.0, 1.1), 32)
        zc = 1.95 - 1.85 * lisse(u)
        if u < 1.0:
            douce.location = (0.35 * math.sin(tv * 9.0), 0.0, zc - 0.03)
        regle("calcaire", coupe_monde=zc + 0.02)
        regle("gouttes", seuil=0.63, qte=1.0, coupe_monde=zc + 0.02)
        R.poser(pos=CACHE)
        return "G"
    if tv < T_BON:             # H : après la douche, la raclette du haut vers le bas : plus une trace
        u = at(tv, T_RACLETTE - 0.2, T_BON - 0.1)
        regle("calcaire", qte=0.0)
        visee(mix((0.3, -1.3, 1.35), (0.26, -1.15, 1.3), at(tv, T_APRES, T_BON)), (0.0, 0.0, 1.15), 32)
        zc = 1.7 - 1.55 * lisse(u)
        raclette.location = (0.0, 0.0, zc); raclette.rotation_euler = (0, 0, 0)
        regle("gouttes", seuil=0.57, qte=1.0, coupe_monde=zc)
        R.poser(pos=CACHE)
        return "H"
    # I : Roger pose la question, devant la paroi propre
    u = at(tv, T_BON, FIN + 1.0)
    regle("calcaire", qte=0.0)
    visee(mix((ROGER[0] - 0.45, ROGER[1] - 1.75, 1.45), (ROGER[0] - 0.4, ROGER[1] - 1.5, 1.46), lisse(u)), TETE + Vector((-0.12, 0, -0.12)), 40)
    pose_roger(tv, sourcils=0.7, bras_g=(0.6, 0.6, 1.2), bras_d=(0.6, 0.6, 1.2), tete=(0.0, 0.0, 0.12))
    return "I"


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
    for cle, p in (("eponge", eponge.matrix_world.translation.copy()), ("douce", douce.matrix_world.translation.copy()),
                   ("buse", vapo.matrix_world.translation.copy()), ("raclette", raclette.matrix_world.translation.copy()),
                   ("v_hg", Vector((GX0, 0, GZ1))), ("v_hd", Vector((GX1, 0, GZ1))), ("v_bg", Vector((GX0, 0, GZ0))),
                   ("v_bd", Vector((GX1, 0, GZ0))), ("verre", Vector((0, 0, 1.15)))):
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
