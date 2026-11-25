# Shared pieces for the Blender-built buildings (research/assets/houses/*/build_*.py): mesh accumulators, frames, boxes and
# prisms, procedural materials over the repo's Poly Haven CC0 textures, tile UVs, one-atlas bake (colour x ambient occlusion) and
# GLB export. Taken from vysniu5a/build_house.py (which keeps its own copy and is not changed). Import with sys.path.
import bpy, bmesh, math, os
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.normpath(os.path.join(HERE, "..", "textures", "raw"))
# colours are what the eye should see (sRGB; the game shows the atlas as is); Blender shades in linear
L = lambda c: tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c)


class Acc:
    def __init__(s):
        s.v, s.f, s.m, s.cur = [], [], [], None

    def face(s, pts):
        i = len(s.v); s.v += [tuple(p) for p in pts]; s.f.append(tuple(range(i, i + len(pts)))); s.m.append(s.cur)


class Frame:
    """P(u, d, z) = o + u*U + d*D + z*Zv"""
    def __init__(s, o, U, D, Zv=(0, 0, 1)):
        s.o, s.U, s.D, s.Z = Vector(o), Vector(U).normalized(), Vector(D).normalized(), Vector(Zv).normalized()

    def P(s, u, d, z):
        return s.o + s.U * u + s.D * d + s.Z * z


WORLD = Frame((0, 0, 0), (1, 0, 0), (0, 1, 0))
ACC, OBJ_ACC, MATS, IMGS = {}, {}, {}, {}


def acc(mat, obj=None):
    if obj:
        if obj not in OBJ_ACC: OBJ_ACC[obj] = (Acc(), mat)
        A = OBJ_ACC[obj][0]
    else:
        if mat not in ACC: ACC[mat] = Acc()
        A = ACC[mat]
    A.cur = mat
    return A


def box(F, u0, u1, d0, d1, z0, z1, mat, obj=None):
    A = acc(mat, obj); c = [F.P(u, d, z) for z in (z0, z1) for d in (d0, d1) for u in (u0, u1)]
    for q in ((0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)):
        A.face([c[i] for i in q])


def prism(F, poly, d0, d1, mat, obj=None):
    A = acc(mat, obj); n = len(poly)
    a = [F.P(u, d0, z) for u, z in poly]; b = [F.P(u, d1, z) for u, z in poly]
    A.face(a[::-1]); A.face(b)
    for i in range(n):
        j = (i + 1) % n; A.face((a[i], a[j], b[j], b[i]))


def quad(pts, mat, obj=None):
    """one single-sided face; give the corners counter-clockwise seen from the side it faces"""
    acc(mat, obj).face(pts)


def beam(a, b, w, t, mat, up=(0, 0, 1), obj=None):
    a, b = Vector(a), Vector(b); Ln = (b - a).length; U = (b - a) / Ln
    D = U.cross(Vector(up)).normalized(); Z = D.cross(U).normalized()
    box(Frame(a, U, D, Z), 0, Ln, -t / 2, t / 2, -w / 2, w / 2, mat, obj)


def text(body, loc, size, depth, mat, name, rot=(math.pi / 2, 0, 0), align="CENTER", bold=0.0):
    """text standing on the street side of a wall facing -Y; returns the mesh object (transform applied).
    bold: outline offset in font units, thickens Blender's built-in font (no font file is shipped)"""
    bpy.ops.object.text_add(location=loc, rotation=rot)
    t = bpy.context.object; t.data.body = body; t.data.size = size; t.data.extrude = depth / 2; t.data.align_x = align; t.data.offset = bold
    bpy.ops.object.convert(target="MESH"); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    t.name = name; t.data.materials.clear(); t.data.materials.append(MATS[mat]); return t


# closed=True recalculates normals outward: give it closed solids that do not share faces with each other in one object
# (boxes touching face to face merge into a non-manifold mesh, some normals come out inward and the AO bake goes black)
def make(name, A, mat_name, coll, closed=True):
    me = bpy.data.meshes.new(name); me.from_pydata(A.v, [], A.f); me.update()
    names = list(dict.fromkeys(m or mat_name for m in A.m))
    for n in names: me.materials.append(MATS[n])
    for p, m in zip(me.polygons, A.m): p.material_index = names.index(m or mat_name)
    ob = bpy.data.objects.new(name, me); coll.objects.link(ob)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    if closed: bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    return ob


def img(n):
    if n not in IMGS:
        im = bpy.data.images.load(os.path.join(RAW, n, "diff.jpg"))
        px = im.pixels[:]; idx = range(0, len(px), 4 * 97)
        IMGS[n] = (im, sum(L(px[i:i + 3])[0] * 0.3 + L(px[i:i + 3])[1] * 0.59 + L(px[i:i + 3])[2] * 0.11 for i in idx) / len(idx))
    return IMGS[n]


def mat(name, base, tex=None, tile=1.0, k=1.0, rot=0.0, extra=None):
    """base colour, optionally modulated by the luminance of a CC0 texture tiled every `tile` metres in the face plane"""
    m = bpy.data.materials.new(name); nt = m.node_tree; N = nt.nodes; Lk = nt.links.new
    bs = N["Principled BSDF"]; bs.inputs["Roughness"].default_value = 1.0
    if tex:
        im, mean = img(tex)
        uv = N.new("ShaderNodeUVMap"); uv.uv_map = "TileUV"
        mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (1 / tile, 1 / tile, 1); mp.inputs["Rotation"].default_value = (0, 0, rot)
        ti = N.new("ShaderNodeTexImage"); ti.image = im; ti.interpolation = "Cubic"
        Lk(uv.outputs[0], mp.inputs[0]); Lk(mp.outputs[0], ti.inputs[0])
        ma = N.new("ShaderNodeVectorMath"); ma.operation = "MULTIPLY_ADD"
        ma.inputs[1].default_value = (k / mean,) * 3; ma.inputs[2].default_value = (1 - k,) * 3
        bw = N.new("ShaderNodeRGBToBW"); Lk(ti.outputs[0], bw.inputs[0]); Lk(bw.outputs[0], ma.inputs[0])
        mu = N.new("ShaderNodeVectorMath"); mu.operation = "MULTIPLY"; mu.inputs[1].default_value = L(base)
        Lk(ma.outputs[0], mu.inputs[0]); col = mu.outputs[0]
    else:
        rgb = N.new("ShaderNodeRGB"); rgb.outputs[0].default_value = (*L(base), 1); col = rgb.outputs[0]
    if extra: col = extra(nt, col)
    Lk(col, bs.inputs["Base Color"])
    MATS[name] = m
    return m


def mix(nt, fac, a, b, blend="MIX"):
    m = nt.nodes.new("ShaderNodeMix"); m.data_type = "RGBA"; m.blend_type = blend; Lk = nt.links.new
    if isinstance(fac, float): m.inputs["Factor"].default_value = fac
    else: Lk(fac, m.inputs["Factor"])
    for s, v in (("A", a), ("B", b)):
        if isinstance(v, tuple): m.inputs[s].default_value = (*L(v), 1)
        else: Lk(v, m.inputs[s])
    return m.outputs["Result"]


def ramp(nt, src, lo, hi):
    mr = nt.nodes.new("ShaderNodeMapRange"); mr.interpolation_type = "SMOOTHSTEP"
    mr.inputs["From Min"].default_value = lo; mr.inputs["From Max"].default_value = hi
    nt.links.new(src, mr.inputs["Value"]); return mr.outputs["Result"]


def noise(nt, scale, detail=3.0, rough=0.55):
    n = nt.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = scale; n.inputs["Detail"].default_value = detail
    n.inputs["Roughness"].default_value = rough
    tc = nt.nodes.new("ShaderNodeTexCoord"); nt.links.new(tc.outputs["Object"], n.inputs["Vector"])
    return n.outputs["Fac"]


def tile_uv(ob):
    me = ob.data; uv = me.uv_layers.get("TileUV") or me.uv_layers.new(name="TileUV")
    for p in me.polygons:
        n = p.normal
        if abs(n.z) > 0.95: f = lambda c: (c.x, c.y)
        elif abs(n.z) < 0.25:
            t = Vector((-n.y, n.x, 0)).normalized(); f = lambda c, t=t: (c.dot(t), c.z)
        else:
            upv = (Vector((0, 0, 1)) - n * n.z).normalized(); t = upv.cross(n).normalized(); f = lambda c, t=t, u=upv: (c.dot(t), c.dot(u))
        for li in p.loop_indices:
            uv.data[li].uv = f(me.vertices[me.loops[li].vertex_index].co)


def bake_export(objs, out, glb_name, dense, ground_quad, glow, res=2048, ao_dist=2.0, keep=(), tag="bake", margin=0.004):
    """objs: every mesh object; dense: name -> texel density factor; ground_quad: 4 corners of an AO-only ground;
    glow: {object name: export material name} for the parts that light up at night; keep: objects exported on their own
    (the rest are joined into the node `building`); margin: UV gap between islands (wider keeps mipmaps from bleeding across)"""
    coll = bpy.context.scene.collection
    for ob in objs: tile_uv(ob)
    for ob in objs:
        me = ob.data; a = me.uv_layers.new(name="AtlasUV"); me.uv_layers.active = a
    for o in bpy.context.view_layer.objects: o.select_set(False)
    for ob in objs: ob.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.004, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    for ob in objs:
        k = dense.get(ob.name)
        if k:
            for d in ob.data.uv_layers["AtlasUV"].data: d.uv = d.uv * k
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.pack_islands(rotate=True, margin=margin)
    bpy.ops.object.mode_set(mode="OBJECT")
    gme = bpy.data.meshes.new("ground"); gme.from_pydata(ground_quad, [], [(0, 1, 2, 3)])
    ground = bpy.data.objects.new("ground", gme); coll.objects.link(ground)
    sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.use_denoising = False
    sc.render.bake.margin = 24; sc.render.bake.margin_type = "EXTEND"
    if not sc.world: sc.world = bpy.data.worlds.new("w")
    sc.world.light_settings.distance = ao_dist
    col_img = bpy.data.images.new("col", res, res, alpha=False)
    ao_img = bpy.data.images.new("ao", res, res, alpha=False); ao_img.colorspace_settings.name = "Non-Color"

    def target(im):
        for m in MATS.values():
            N = m.node_tree.nodes; t = N.get("BAKE") or N.new("ShaderNodeTexImage"); t.name = "BAKE"; t.image = im; N.active = t
    for o in bpy.context.view_layer.objects: o.select_set(False)
    for ob in objs: ob.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    target(col_img); sc.cycles.samples = 4
    bpy.ops.object.bake(type="DIFFUSE", pass_filter={"COLOR"}, margin=24)
    target(ao_img); sc.cycles.samples = 48
    bpy.ops.object.bake(type="AO", margin=24)
    for im, nm in ((col_img, "bake_colour.png"), (ao_img, "bake_ao.png")):
        im.filepath_raw = os.path.join(out, nm); im.file_format = "PNG"; im.save()
    import numpy as np
    c = np.array(col_img.pixels[:], dtype=np.float32).reshape(res, res, 4)
    a = np.array(ao_img.pixels[:], dtype=np.float32).reshape(res, res, 4)[..., :1]
    c[..., :3] *= 0.45 + 0.55 * np.clip(a, 0, 1)
    o = bpy.data.images.new("atlas", res, res, alpha=False); o.pixels[:] = c.ravel(); o.scale(1024, 1024)
    o.filepath_raw = os.path.join(out, "atlas.png"); o.file_format = "PNG"; o.save()
    bpy.data.objects.remove(ground)
    atl = bpy.data.images.load(os.path.join(out, "atlas.png"))

    def flat(name):
        m = bpy.data.materials.new(name); nt = m.node_tree; bs = nt.nodes["Principled BSDF"]; bs.inputs["Roughness"].default_value = 1.0
        t = nt.nodes.new("ShaderNodeTexImage"); t.image = atl; uv = nt.nodes.new("ShaderNodeUVMap"); uv.uv_map = "AtlasUV"
        nt.links.new(uv.outputs[0], t.inputs[0]); nt.links.new(t.outputs[0], bs.inputs["Base Color"]); return m
    out_mats = {"atlas": flat("atlas")}
    for ob in objs:
        mn = glow.get(ob.name, "atlas")
        if mn not in out_mats: out_mats[mn] = flat(mn)
        ob.data.materials.clear(); ob.data.materials.append(out_mats[mn]); ob.data.uv_layers.remove(ob.data.uv_layers["TileUV"])
    for o in bpy.context.view_layer.objects: o.select_set(False)
    static = [o for o in objs if o.name not in keep]
    for o in static: o.select_set(True)
    bpy.context.view_layer.objects.active = static[0]; bpy.ops.object.join(); bpy.context.object.name = "building"
    exp = ["building"] + list(keep)
    for o in bpy.context.view_layer.objects: o.select_set(o.name in exp)
    tri = {n: sum(len(p.vertices) - 2 for p in bpy.data.objects[n].data.polygons) for n in exp}
    print(tag, "tris", sum(tri.values()), tri)
    bpy.ops.export_scene.gltf(filepath=os.path.join(out, glb_name), export_format="GLB", use_selection=True, export_apply=True,
                              export_yup=True, export_image_format="WEBP", export_image_quality=88, export_cameras=False, export_lights=False, export_extras=False)
