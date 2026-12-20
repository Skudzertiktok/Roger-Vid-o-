"""Roger en 3D pour Blender (bpy) : mascotte chauve, grosse moustache brune, pull jaune, jean bleu.
Construit par le code (aucun fichier externe). `construire()` renvoie un objet Roger dont `poser(**p)` règle la pose
d'une image : position, orientation, buste, tête, bouche, paupières, sourcils et bras."""
import bpy, bmesh, math
from mathutils import Vector, Euler


def _mat(nom, couleur, rug=0.6, sss=0.0, metal=0.0, bosses=None, emission=None):
    if nom in bpy.data.materials:
        return bpy.data.materials[nom]
    m = bpy.data.materials.new(nom); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*couleur, 1)
    b.inputs["Roughness"].default_value = rug
    b.inputs["Metallic"].default_value = metal
    if sss:
        b.inputs["Subsurface Weight"].default_value = sss
        b.inputs["Subsurface Radius"].default_value = (0.9, 0.35, 0.2)
        b.inputs["Subsurface Scale"].default_value = 0.03
    if emission:
        b.inputs["Emission Color"].default_value = (*emission[0], 1); b.inputs["Emission Strength"].default_value = emission[1]
    if bosses:  # (type, échelle, force) : relief procédural (tricot, toile de jean)
        kind, ech, force = bosses
        coord = nt.nodes.new("ShaderNodeTexCoord")
        if kind == "tricot":
            tx = nt.nodes.new("ShaderNodeTexWave"); tx.wave_type = "BANDS"; tx.bands_direction = "Z"
            tx.inputs["Scale"].default_value = ech; tx.inputs["Distortion"].default_value = 2.0
        else:
            tx = nt.nodes.new("ShaderNodeTexNoise"); tx.inputs["Scale"].default_value = ech; tx.inputs["Detail"].default_value = 8
        nt.links.new(coord.outputs["Object"], tx.inputs["Vector"])
        bump = nt.nodes.new("ShaderNodeBump"); bump.inputs["Strength"].default_value = force; bump.inputs["Distance"].default_value = 0.02
        nt.links.new(tx.outputs["Fac"], bump.inputs["Height"]); nt.links.new(bump.outputs["Normal"], b.inputs["Normal"])
    return m


def _lisse(o, niveaux=1):
    for p in o.data.polygons:
        p.use_smooth = True
    if niveaux:
        s = o.modifiers.new("lisse", "SUBSURF"); s.levels = niveaux; s.render_levels = niveaux
    return o


def _sphere(nom, r, m, parent, loc=(0, 0, 0), ech=(1, 1, 1), seg=24, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=seg, ring_count=seg // 2, location=(0, 0, 0))
    o = bpy.context.object; o.name = nom; o.data.materials.append(m)
    o.scale = ech; o.rotation_euler = rot
    o.parent = parent; o.location = loc
    return _lisse(o, 0)


def _capsule(nom, r, long, m, parent, loc=(0, 0, 0), rot=(0, 0, 0), seg=20):
    """Cylindre arrondi le long de -Z (de l'origine vers le bas) : bras, jambes."""
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=long, vertices=seg, location=(0, 0, -long / 2))
    o = bpy.context.object; o.name = nom; o.data.materials.append(m)
    bpy.ops.object.transform_apply(location=True)
    b = o.modifiers.new("arrondi", "BEVEL"); b.width = r * 0.9; b.segments = 5; b.limit_method = "NONE"
    o.parent = parent; o.location = loc; o.rotation_euler = rot
    return _lisse(o, 0)


def _demi_sphere(nom, r, m, parent):
    """Demi-sphère (dôme vers +Z) : paupière qui pivote autour de X devant l'œil."""
    me = bpy.data.meshes.new(nom); bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=12, radius=r)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -1e-4], context="VERTS")
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(nom, me); bpy.context.collection.objects.link(o)
    o.data.materials.append(m); o.parent = parent
    for p in o.data.polygons:
        p.use_smooth = True
    sol = o.modifiers.new("epaisseur", "SOLIDIFY"); sol.thickness = 0.006
    return o


def _vide(nom, parent, loc=(0, 0, 0), rot=(0, 0, 0)):
    o = bpy.data.objects.new(nom, None); bpy.context.collection.objects.link(o)
    o.empty_display_size = 0.05; o.parent = parent; o.location = loc; o.rotation_euler = rot
    return o


def _moustache(nom, m, parent, cote):
    """Une moitié de moustache : courbe de Bézier épaisse, bout retroussé."""
    cu = bpy.data.curves.new(nom, "CURVE"); cu.dimensions = "3D"
    cu.bevel_depth = 0.045; cu.bevel_resolution = 6; cu.resolution_u = 16
    cu.use_fill_caps = True
    sp = cu.splines.new("BEZIER"); sp.bezier_points.add(3)
    pts = [(0.0, 0, 0.012), (0.075, 0, -0.008), (0.15, 0.02, -0.03), (0.2, 0.05, 0.02)]
    rayons = [1.0, 1.05, 0.75, 0.35]
    for bp, (x, y, z), r in zip(sp.bezier_points, pts, rayons):
        bp.co = (cote * x, y, z); bp.handle_left_type = bp.handle_right_type = "AUTO"; bp.radius = r
    o = bpy.data.objects.new(nom, cu); bpy.context.collection.objects.link(o)
    o.data.materials.append(m); o.parent = parent
    return o


class Roger:
    def __init__(self, racine, o):
        self.racine = racine; self.o = o

    def poser(self, pos=(0, 0, 0), lacet=0.0, buste=0.0, buste_cote=0.0, tete=(0.0, 0.0, 0.0), bouche=0.05,
              paupieres=0.0, sourcils=0.0, bras_g=(0.15, 0.1, 0.1), bras_d=(0.15, 0.1, 0.1), respire=0.0, saut=0.0):
        """pos : (x, y, z) au sol ; lacet : rotation autour de Z (rad, 0 = face à -Y, vers la caméra par défaut).
        tete : (hoche, tourne, penche) en rad. bouche 0 à 1. paupières 0 (ouvertes) à 1 (fermées). sourcils -1 à 1.
        bras_* : (lever vers l'avant, écarter sur le côté, coude plié) en rad. respire : 0 à 1 (gonfle le buste)."""
        o = self.o
        self.racine.location = (pos[0], pos[1], pos[2] + saut)
        self.racine.rotation_euler = (0, 0, lacet)
        o["buste"].rotation_euler = (buste, buste_cote, 0)
        s = 1 + 0.025 * respire; o["corps"].scale = (1.0 * s, 0.82 * s, 1.08)
        o["cou"].rotation_euler = (-tete[0], tete[2], tete[1])
        o["bouche"].scale = (1.0 - 0.15 * bouche, 0.45, 0.15 + 0.85 * bouche)
        o["machoire"].location.z = -0.14 - 0.02 * bouche
        for c in ("g", "d"):
            # paupière : demi-sphère qui descend (rotation autour de X) devant l'œil
            o[f"paupiere_{c}"].rotation_euler = (math.radians(-90 + 180 * paupieres), 0, 0)
            sgn = -1 if c == "g" else 1
            o[f"sourcil_{c}"].location.z = 0.125 + 0.03 * sourcils
            o[f"sourcil_{c}"].rotation_euler = (0, sgn * 0.18 * sourcils, 0)
        for c, (av, cote, coude) in (("g", bras_g), ("d", bras_d)):
            sgn = 1 if c == "g" else -1
            o[f"epaule_{c}"].rotation_euler = (-av, sgn * cote, 0)    # X négatif : le bras monte vers l'avant (Roger regarde -Y)
            o[f"coude_{c}"].rotation_euler = (-coude, 0, 0)


def construire(nom="Roger"):
    peau = _mat("R_peau", (0.86, 0.58, 0.45), 0.42, sss=0.25)
    nez = _mat("R_nez", (0.88, 0.5, 0.42), 0.4, sss=0.25)
    pull = _mat("R_pull", (0.95, 0.66, 0.06), 0.9, bosses=("jean", 160.0, 0.12))
    col = _mat("R_col", (0.93, 0.66, 0.06), 0.85)
    jean = _mat("R_jean", (0.13, 0.25, 0.55), 0.8, bosses=("jean", 180.0, 0.18))
    chaus = _mat("R_chaussure", (0.28, 0.16, 0.08), 0.45)
    poil = _mat("R_moustache", (0.2, 0.09, 0.035), 0.7)
    cheveux = _mat("R_cheveux", (0.32, 0.26, 0.22), 0.8)
    joue = _mat("R_joue", (0.92, 0.48, 0.42), 0.45, sss=0.25)
    blanc = _mat("R_oeil", (0.97, 0.97, 0.97), 0.15)
    noir = _mat("R_pupille", (0.02, 0.02, 0.03), 0.1)
    bouche = _mat("R_bouche", (0.18, 0.03, 0.03), 0.6)
    o = {}
    racine = _vide(nom, None); racine.scale = (0.85, 0.85, 0.85)
    # jambes et chaussures
    for c, x in (("g", -0.12), ("d", 0.12)):
        o[f"jambe_{c}"] = _capsule(f"{nom}_jambe_{c}", 0.1, 0.62, jean, racine, loc=(x, 0, 0.7))
        o[f"chaussure_{c}"] = _sphere(f"{nom}_chaussure_{c}", 0.11, chaus, racine, loc=(x, -0.05, 0.06), ech=(1.0, 1.55, 0.6))
    o["buste"] = _vide(f"{nom}_buste", racine, loc=(0, 0, 0.72))
    o["corps"] = _lisse(_sphere(f"{nom}_corps", 0.34, pull, o["buste"], loc=(0, 0, 0.36), ech=(1.0, 0.82, 1.08), seg=32), 1)
    o["ceinture"] = _sphere(f"{nom}_ceinture", 0.29, jean, o["buste"], loc=(0, 0, 0.08), ech=(1.0, 0.84, 0.36))
    o["col"] = _sphere(f"{nom}_col", 0.15, col, o["buste"], loc=(0, 0, 0.7), ech=(1.0, 1.0, 0.45))
    # tête (pivot au cou)
    o["cou"] = _vide(f"{nom}_cou", o["buste"], loc=(0, 0, 0.72))
    o["tete"] = _lisse(_sphere(f"{nom}_tete", 0.3, peau, o["cou"], loc=(0, 0, 0.3), ech=(1.0, 0.95, 1.06), seg=32), 1)
    t = o["tete"]
    o["nez"] = _sphere(f"{nom}_nez", 0.075, nez, t, loc=(0, -0.29, -0.02), ech=(1.0, 0.9, 0.95))
    for c, x in (("g", -0.29), ("d", 0.29)):
        _sphere(f"{nom}_oreille_{c}", 0.07, peau, t, loc=(x, 0.0, 0.0), ech=(0.45, 0.8, 1.0))
    for c, x in (("g", -0.105), ("d", 0.105)):
        oeil = _sphere(f"{nom}_oeil_{c}", 0.062, blanc, t, loc=(x, -0.255, 0.075), ech=(1.0, 0.6, 1.15))
        _sphere(f"{nom}_pupille_{c}", 0.033, noir, t, loc=(x, -0.29, 0.07), ech=(1.0, 0.5, 1.15))
        _sphere(f"{nom}_reflet_{c}", 0.009, blanc, t, loc=(x + 0.012, -0.305, 0.09))
        piv = _vide(f"{nom}_paupiere_{c}", t, loc=(x, -0.255, 0.075))
        _demi_sphere(f"{nom}_paupiere_{c}_m", 0.076, peau, piv)
        o[f"paupiere_{c}"] = piv
        o[f"sourcil_{c}"] = _sphere(f"{nom}_sourcil_{c}", 0.06, poil, t, loc=(x, -0.27, 0.125), ech=(1.25, 0.35, 0.32))
    o["machoire"] = _vide(f"{nom}_machoire", t, loc=(0, -0.245, -0.14))
    o["bouche"] = _sphere(f"{nom}_bouche", 0.058, bouche, o["machoire"], loc=(0, 0, 0), ech=(1.0, 0.45, 0.12))
    for c, x in (("g", -0.17), ("d", 0.17)):
        _sphere(f"{nom}_joue_{c}", 0.06, joue, t, loc=(x, -0.215, -0.04), ech=(1.0, 0.5, 0.75))

    for c, s in (("g", -1), ("d", 1)):
        mo = _moustache(f"{nom}_moustache_{c}", poil, t, s); mo.location = (0, -0.3, -0.075)
    # bras (pivot à l'épaule, coude au milieu)
    for c, x in (("g", -0.3), ("d", 0.3)):
        sgn = -1 if c == "g" else 1
        ep = _vide(f"{nom}_epaule_{c}", o["buste"], loc=(x, 0, 0.58))
        o[f"epaule_{c}"] = ep
        _sphere(f"{nom}_epaulette_{c}", 0.1, pull, ep, loc=(0, 0, -0.02))
        _capsule(f"{nom}_bras_{c}", 0.09, 0.3, pull, ep)
        co = _vide(f"{nom}_coude_{c}", ep, loc=(0, 0, -0.28)); o[f"coude_{c}"] = co
        _sphere(f"{nom}_coudiere_{c}", 0.088, pull, co)
        _capsule(f"{nom}_avantbras_{c}", 0.082, 0.24, pull, co)
        _sphere(f"{nom}_poignet_{c}", 0.07, col, co, loc=(0, 0, -0.25), ech=(1.0, 1.0, 0.5))
        main = _sphere(f"{nom}_main_{c}", 0.085, peau, co, loc=(0, -0.01, -0.33), ech=(0.9, 0.7, 1.05))
        _sphere(f"{nom}_pouce_{c}", 0.034, peau, main, loc=(sgn * -0.07, -0.045, 0.035), ech=(1.0, 1.0, 1.6))
    return Roger(racine, o)
