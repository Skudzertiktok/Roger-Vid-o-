"""Décor « porte qui grince » pour Blender : couloir avec parquet, murs, plinthes, porte en chêne à panneaux,
gonds en laiton, poignée, applique, tableau. `construire()` renvoie un dict avec la porte (pivot), les points des
gonds et les lumières (jour / nuit)."""
import bpy, math


def _mat(nom, couleur, rug=0.5, metal=0.0, motif=None, emission=None):
    if nom in bpy.data.materials:
        return bpy.data.materials[nom]
    m = bpy.data.materials.new(nom); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*couleur, 1)
    b.inputs["Roughness"].default_value = rug; b.inputs["Metallic"].default_value = metal
    if emission:
        b.inputs["Emission Color"].default_value = (*emission[0], 1); b.inputs["Emission Strength"].default_value = emission[1]
    if motif:
        coord = nt.nodes.new("ShaderNodeTexCoord")
        if motif[0] == "bois":     # veines du bois : bandes ondulées + bruit, deux teintes
            _, c1, c2, ech = motif
            tx = nt.nodes.new("ShaderNodeTexWave"); tx.wave_type = "BANDS"; tx.bands_direction = "X"
            tx.inputs["Scale"].default_value = ech; tx.inputs["Distortion"].default_value = 2.5
            tx.inputs["Detail"].default_value = 3.0; tx.inputs["Detail Scale"].default_value = 1.5
            nt.links.new(coord.outputs["Object"], tx.inputs["Vector"])
            ramp = nt.nodes.new("ShaderNodeValToRGB")
            ramp.color_ramp.elements[0].color = (*c1, 1); ramp.color_ramp.elements[1].color = (*c2, 1)
            nt.links.new(tx.outputs["Fac"], ramp.inputs["Fac"]); nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
            bump = nt.nodes.new("ShaderNodeBump"); bump.inputs["Strength"].default_value = 0.08
            nt.links.new(tx.outputs["Fac"], bump.inputs["Height"]); nt.links.new(bump.outputs["Normal"], b.inputs["Normal"])
        elif motif[0] == "parquet":  # lames de parquet : briques allongées + veines
            _, c1, c2 = motif
            br = nt.nodes.new("ShaderNodeTexBrick"); br.offset = 0.5; br.squash = 1.0
            br.inputs["Scale"].default_value = 1.0; br.inputs["Brick Width"].default_value = 1.2
            br.inputs["Row Height"].default_value = 0.16; br.inputs["Mortar Size"].default_value = 0.004
            br.inputs["Color1"].default_value = (*c1, 1); br.inputs["Color2"].default_value = (*c2, 1)
            br.inputs["Mortar"].default_value = (0.12, 0.07, 0.04, 1)
            nt.links.new(coord.outputs["Object"], br.inputs["Vector"])
            tx = nt.nodes.new("ShaderNodeTexWave"); tx.bands_direction = "X"; tx.inputs["Scale"].default_value = 3.0
            tx.inputs["Distortion"].default_value = 8.0
            nt.links.new(coord.outputs["Object"], tx.inputs["Vector"])
            mix = nt.nodes.new("ShaderNodeMix"); mix.data_type = "RGBA"; mix.blend_type = "MULTIPLY"
            mix.inputs["Factor"].default_value = 0.25
            nt.links.new(br.outputs["Color"], mix.inputs["A"]); nt.links.new(tx.outputs["Color"], mix.inputs["B"])
            nt.links.new(mix.outputs["Result"], b.inputs["Base Color"])
            bump = nt.nodes.new("ShaderNodeBump"); bump.inputs["Strength"].default_value = 0.15
            nt.links.new(br.outputs["Fac"], bump.inputs["Height"]); nt.links.new(bump.outputs["Normal"], b.inputs["Normal"])
        elif motif[0] == "enduit":   # mur peint : léger grain
            tx = nt.nodes.new("ShaderNodeTexNoise"); tx.inputs["Scale"].default_value = 40.0; tx.inputs["Detail"].default_value = 6
            nt.links.new(coord.outputs["Object"], tx.inputs["Vector"])
            bump = nt.nodes.new("ShaderNodeBump"); bump.inputs["Strength"].default_value = 0.05
            nt.links.new(tx.outputs["Fac"], bump.inputs["Height"]); nt.links.new(bump.outputs["Normal"], b.inputs["Normal"])
    return m


def _boite(nom, centre, dim, m, parent=None, chanfrein=0.006):
    bpy.ops.mesh.primitive_cube_add(location=(0, 0, 0))
    o = bpy.context.object; o.name = nom
    o.scale = (dim[0] / 2, dim[1] / 2, dim[2] / 2); bpy.ops.object.transform_apply(scale=True)
    o.data.materials.append(m)
    if chanfrein:
        b = o.modifiers.new("chanfrein", "BEVEL"); b.width = chanfrein; b.segments = 3
    o.parent = parent; o.location = centre
    return o


def _cyl(nom, centre, r, h, m, parent=None, rot=(0, 0, 0), n=32):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, vertices=n, location=(0, 0, 0), rotation=rot)
    o = bpy.context.object; o.name = nom; o.data.materials.append(m)
    bpy.ops.object.transform_apply(rotation=True)
    for p in o.data.polygons:
        p.use_smooth = True
    b = o.modifiers.new("chanfrein", "BEVEL"); b.width = min(r * 0.3, 0.004); b.segments = 2
    o.parent = parent; o.location = centre
    return o


def construire():
    parquet = _mat("D_parquet", (0.5, 0.32, 0.18), 0.45, motif=("parquet", (0.52, 0.33, 0.18), (0.44, 0.27, 0.14)))
    mur = _mat("D_mur", (0.86, 0.8, 0.7), 0.85, motif=("enduit",))
    mur2 = _mat("D_mur2", (0.74, 0.82, 0.8), 0.85, motif=("enduit",))
    blanc = _mat("D_blanc", (0.9, 0.9, 0.88), 0.35)
    chene = _mat("D_chene", (0.42, 0.24, 0.12), 0.4, motif=("bois", (0.4, 0.23, 0.11), (0.33, 0.18, 0.085), 14.0))
    laiton = _mat("D_laiton", (0.85, 0.65, 0.3), 0.25, metal=1.0)
    acier = _mat("D_acier", (0.75, 0.76, 0.78), 0.3, metal=1.0)
    cadre = _mat("D_cadre", (0.15, 0.12, 0.1), 0.5)
    toile = _mat("D_toile", (0.25, 0.45, 0.6), 0.7)
    lampe = _mat("D_abat_jour", (1.0, 0.9, 0.7), 0.6, emission=((1.0, 0.75, 0.45), 2.5))
    tapis = _mat("D_tapis", (0.55, 0.12, 0.1), 0.95)
    d = {}
    _boite("sol", (0, 0, -0.025), (8, 8, 0.05), parquet, chanfrein=0)
    _boite("mur_fond", (0, 1.25, 1.5), (8, 0.1, 3.0), mur, chanfrein=0)
    _boite("mur_gauche", (-2.2, -1.5, 1.5), (0.1, 5.5, 3.0), mur2, chanfrein=0)
    _boite("plafond", (0, -1.5, 3.02), (8, 5.6, 0.05), mur, chanfrein=0)
    _boite("plinthe_fond", (0, 1.19, 0.05), (8, 0.025, 0.1), blanc, chanfrein=0.003)
    _boite("plinthe_gauche", (-2.14, -1.5, 0.05), (0.025, 5.5, 0.1), blanc, chanfrein=0.003)
    # porte : ouverture centrée en x = 0.3, gonds à gauche (x = -0.115)
    L, Hh, ep = 0.83, 2.04, 0.04
    xc = 0.3; xg = xc - L / 2
    for nom, c, dim in (("chambranle_g", (xg - 0.04, 1.18, Hh / 2), (0.08, 0.1, Hh)),
                        ("chambranle_d", (xc + L / 2 + 0.04, 1.18, Hh / 2), (0.08, 0.1, Hh)),
                        ("chambranle_h", (xc, 1.18, Hh + 0.04), (L + 0.16, 0.1, 0.08))):
        _boite(nom, c, dim, blanc, chanfrein=0.008)
    _boite("embrasure_fond", (xc, 1.33, Hh / 2), (L, 0.02, Hh), mur2, chanfrein=0)    # pièce sombre derrière
    piv = bpy.data.objects.new("porte_pivot", None); bpy.context.collection.objects.link(piv)
    piv.location = (xg, 1.16, 0.005)   # axe des gonds ; la porte s'ouvre vers le couloir (vers la caméra)
    feuille = _boite("porte", (L / 2, 0, Hh / 2), (L - 0.006, ep, Hh - 0.01), chene, parent=piv, chanfrein=0.006)
    for k, (z0, h) in enumerate(((0.25, 0.75), (1.15, 0.7))):     # deux panneaux moulurés
        _boite(f"panneau_{k}", (L / 2, -ep / 2 - 0.006, z0 + h / 2), (L - 0.22, 0.012, h), chene, parent=piv, chanfrein=0.01)
    _cyl("rosace", (L - 0.08, -ep / 2 - 0.01, 1.0), 0.03, 0.012, laiton, parent=piv, rot=(math.radians(90), 0, 0))
    _cyl("poignee", (L - 0.14, -ep / 2 - 0.045, 1.0), 0.011, 0.13, laiton, parent=piv, rot=(0, math.radians(90), 0))
    _cyl("poignee_tige", (L - 0.08, -ep / 2 - 0.03, 1.0), 0.008, 0.05, laiton, parent=piv, rot=(math.radians(90), 0, 0))
    d["pivot"] = piv
    d["gonds"] = []
    for k, z in enumerate((0.28, 1.78)):
        _cyl(f"gond_noeud_{k}", (0.0, -0.032, z), 0.017, 0.12, laiton, parent=piv)
        _cyl(f"gond_axe_{k}", (xg, 1.128, z - 0.075), 0.007, 0.03, acier)
        _boite(f"gond_aile_{k}", (0.03, -0.024, z), (0.05, 0.004, 0.11), laiton, parent=piv, chanfrein=0.001)
        d["gonds"].append((xg, 1.128, z))
    # applique, tableau, tapis
    _boite("tableau_cadre", (-1.1, 1.19, 1.55), (0.62, 0.03, 0.46), cadre, chanfrein=0.004)
    _boite("tableau_toile", (-1.1, 1.17, 1.55), (0.54, 0.01, 0.38), toile, chanfrein=0)
    _cyl("applique_bras", (1.3, 1.15, 1.95), 0.012, 0.12, laiton, rot=(math.radians(90), 0, 0))
    _cyl("applique_abat_jour", (1.3, 1.08, 1.95), 0.07, 0.13, lampe)
    _boite("tapis", (0.2, 0.2, 0.004), (1.4, 0.9, 0.008), tapis, chanfrein=0.002)
    # lumières : jour (fenêtre hors champ + plafonnier), nuit (lune + lueur chaude sous la porte)
    def lum(nom, type_, loc, rot, energie, taille, couleur):
        dat = bpy.data.lights.new(nom, type_); dat.energy = energie; dat.color = couleur
        if type_ == "AREA":
            dat.size = taille
        else:
            dat.shadow_soft_size = taille
        o = bpy.data.objects.new(nom, dat); bpy.context.collection.objects.link(o)
        o.location = loc; o.rotation_euler = rot
        return o
    d["jour"] = [lum("fenetre", "AREA", (-2.0, -2.2, 2.0), (math.radians(70), 0, math.radians(-55)), 150, 2.5, (1.0, 0.95, 0.88)),
                 lum("plafonnier", "AREA", (0.0, -0.4, 2.95), (0, 0, 0), 45, 1.5, (1.0, 0.9, 0.78)),
                 lum("contre", "AREA", (1.8, -2.4, 1.6), (math.radians(70), 0, math.radians(50)), 30, 2.0, (0.8, 0.88, 1.0)),
                 lum("applique", "POINT", (1.3, 1.02, 1.95), (0, 0, 0), 12, 0.05, (1.0, 0.72, 0.4))]
    d["nuit"] = [lum("lune", "AREA", (-2.0, -2.0, 2.4), (math.radians(65), 0, math.radians(-50)), 70, 2.0, (0.45, 0.6, 1.0)),
                 lum("lueur", "AREA", (xc, 1.6, 0.6), (math.radians(90), 0, 0), 60, 0.8, (1.0, 0.65, 0.3)),
                 lum("veilleuse", "POINT", (1.3, 1.02, 1.95), (0, 0, 0), 6, 0.05, (1.0, 0.72, 0.4))]
    return d


def eclairage(d, nuit):
    for o in d["jour"]:
        o.hide_render = nuit
    for o in d["nuit"]:
        o.hide_render = not nuit
