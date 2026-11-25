# Žemaitis monument (V. Grybas, 1934), Žemaičio aikštė, Raseiniai (OSM way 187957583). From four Commons photos (refs/landmarks/squares,
# CREDITS.tsv) and the orthophoto. All stone is white: a low plinth of rough light granite blocks in three courses on a cobble apron,
# a white base tier with a projecting centre block on the front, a pedestal with stepped corner piers, a cornice and the inscription
# panel, and on top a rock with the bear and the standing man in a long open coat, right arm held out forward right, left hand on
# the bear's head. The figure is stylised low polygon; its proportions are scaled off the 2009 photo (pedestal : figure).
# usage: blender -b --python build_zemaitis.py -- OUT_DIR      (writes OUT_DIR/zemaitis_raw.glb; make.sh packs it)
# Frame (metres): X to the viewer's right seen from the front, Y back (towards the municipality), Z up from the ground at the centre.
import bpy, math, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from blendkit import *
from mathutils import Vector, Matrix

OUT = os.path.abspath(sys.argv[sys.argv.index("--") + 1]); os.makedirs(OUT, exist_ok=True)
coll = bpy.context.scene.collection
for o in list(bpy.data.objects): bpy.data.objects.remove(o)

mat("granite", (0.86, 0.85, 0.82), "rough_concrete", 1.2, 0.45)
mat("white", (0.95, 0.94, 0.91), "white_stucco_02", 1.5, 0.2)
mat("figure", (0.96, 0.95, 0.91), "white_stucco_02", 0.8, 0.15)
mat("letters", (0.62, 0.61, 0.58))
mat("cobble", (0.47, 0.44, 0.41), "rough_concrete", 0.6, 0.8)

# ---------------- plinth: rough granite blocks, three courses of 0.3 m, joints left open 1.5 cm ----------------
PW, PD, PH, G = 4.9, 4.3, 0.9, 0.015
for c in range(3):
    z0, z1 = -0.5 if c == 0 else c * 0.3, (c + 1) * 0.3
    off = 0.6 if c % 2 else 0.0
    # long faces (front and back) in blocks about 1.2 m, short faces closed by corner blocks
    xs = [-PW / 2] + [x for x in (-1.8 + off, -0.6 + off, 0.6 + off, 1.8 + off) if -PW / 2 + 0.3 < x < PW / 2 - 0.3] + [PW / 2]
    for i in range(len(xs) - 1):
        for y0, y1 in ((-PD / 2, -PD / 2 + 0.6), (PD / 2 - 0.6, PD / 2)):
            box(WORLD, xs[i] + G, xs[i + 1] - G, y0 + (G if y0 > -PD / 2 else 0), y1 - (G if y1 < PD / 2 else 0), z0, z1 - G, "granite", "plinth%d_%d_%d" % (c, i, y0 > 0))
    ys = [-PD / 2 + 0.6, -0.5 + off / 2, 0.7 + off / 2, PD / 2 - 0.6]
    for j in range(len(ys) - 1):
        for x0, x1 in ((-PW / 2, -PW / 2 + 0.6), (PW / 2 - 0.6, PW / 2)):
            box(WORLD, x0, x1, ys[j] + G, ys[j + 1] - G, z0, z1 - G, "granite", "plinthS%d_%d_%d" % (c, j, x0 > 0))
box(WORLD, -PW / 2 + 0.6, PW / 2 - 0.6, -PD / 2 + 0.6, PD / 2 - 0.6, -0.5, PH - 0.02, "granite", "plinthcore")
# cobble apron round it
A = 0.45
for x0, x1, y0, y1 in ((-PW / 2 - A, PW / 2 + A, -PD / 2 - A, -PD / 2), (-PW / 2 - A, PW / 2 + A, PD / 2, PD / 2 + A),
                       (-PW / 2 - A, -PW / 2, -PD / 2, PD / 2), (PW / 2, PW / 2 + A, -PD / 2, PD / 2)):
    box(WORLD, x0, x1, y0, y1, -0.3, 0.03, "cobble", "apron")

# ---------------- white base tier, front centre block standing forward and higher ----------------
box(WORLD, -1.7, 1.7, -1.45, 1.45, PH, 1.6, "white", "base")
box(WORLD, -0.65, 0.65, -1.8, -1.45, PH, 1.7, "white", "basefront")
# ---------------- pedestal: core, stepped corner piers, inscription panel, cornice, top plate ----------------
box(WORLD, -0.85, 0.85, -0.8, 0.8, 1.6, 3.65, "white", "core")
for sx in (-1, 1):
    for sy in (-1, 1):
        box(WORLD, sx * 0.8 - 0.17 + sx * 0.17, sx * 0.8 + 0.17 + sx * 0.17, sy * 0.75 - 0.17 + sy * 0.17, sy * 0.75 + 0.17 + sy * 0.17, 1.6, 3.5, "white", "pier%d%d" % (sx, sy))
        box(WORLD, sx * 0.65 - 0.1, sx * 0.65 + 0.1, sy * 0.95 - 0.06, sy * 0.95 + 0.06, 1.6, 3.6, "white", "fin%d%d" % (sx, sy))
box(WORLD, -0.62, 0.62, -0.84, -0.8, 2.0, 3.45, "white", "panel")
box(WORLD, -1.18, 1.18, -1.1, 1.1, 3.6, 3.82, "white", "cornice")
box(WORLD, -1.0, 1.0, -0.92, 0.92, 3.82, 3.95, "white", "plate")
Z0 = 3.95

def text(body, loc, size, depth, m, name):
    """blendkit.text with the curve resolution down to 1 (letters this small need no smooth curves) and no outline offset"""
    bpy.ops.object.text_add(location=loc, rotation=(math.pi / 2, 0, 0))
    t = bpy.context.object; t.data.body = body; t.data.size = size; t.data.extrude = depth / 2; t.data.align_x = "CENTER"; t.data.resolution_u = 1
    bpy.ops.object.convert(target="MESH"); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    t.name = name; t.data.materials.clear(); t.data.materials.append(MATS[m]); return t


lines = ["AMŽIAIS", "BUDĖJAU", "IR VĖL", "NEPRIKLAUSOMYBĘ", "LAIMĖJAU"]
txt = []
for i, s in enumerate(lines):
    txt.append(text(s, (0, -0.85, 3.27 - i * 0.17), 0.125, 0.02, "letters", "ins%d" % i))
txt.append(text("1918-1933", (0, -0.85, 2.3), 0.1, 0.02, "letters", "ins_date"))
for t in txt:
    w = t.dimensions.x
    if w > 1.16: t.scale.x = 1.16 / w; bpy.context.view_layer.objects.active = t; bpy.ops.object.transform_apply(scale=True)


# ---------------- figure, bear and rock: lofted tubes and ellipsoids ----------------
def tube(name, pts, radii, m, n=10, cap=True):
    """rings of n points round the polyline pts; radii[i] = (ra, rb); ellipse axes a (towards +Y for upright parts) and b = t x a"""
    V, F = [], []
    P = [Vector(p) for p in pts]
    for i, c in enumerate(P):
        t = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized()
        ref = Vector((0, 1, 0)) if abs(t.y) < 0.9 else Vector((1, 0, 0))
        a = (ref - t * t.dot(ref)).normalized(); b = t.cross(a)
        ra, rb = radii[i]
        for k in range(n):
            q = 2 * math.pi * k / n; V.append(c + a * (ra * math.cos(q)) + b * (rb * math.sin(q)))
    for i in range(len(P) - 1):
        for k in range(n):
            F.append((i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k))
    if cap:
        F.append(tuple(range(n))[::-1]); F.append(tuple(range((len(P) - 1) * n, len(P) * n)))
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in V], [], F); me.update()
    me.materials.append(MATS[m]); ob = bpy.data.objects.new(name, me); coll.objects.link(ob)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    OBJS.append(ob); return ob


def blob(name, c, r, m, rot=(0, 0, 0), seg=10, rings=7, rough=0.0, seed=1.0):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=rings, radius=1, location=(0, 0, 0))
    ob = bpy.context.object; ob.name = name
    if rough:
        for v in ob.data.vertices:
            p = v.co; h = math.sin(p.x * 7.1 + seed) * math.sin(p.y * 5.3 + 2 * seed) * math.sin(p.z * 6.7 + 3 * seed)
            v.co = p * (1 + rough * h)
    ob.data.transform(Matrix.Diagonal((*r, 1)))
    ob.data.transform(Matrix.Translation(c) @ (Matrix.Rotation(rot[2], 4, "Z") @ Matrix.Rotation(rot[1], 4, "Y") @ Matrix.Rotation(rot[0], 4, "X")))
    ob.data.materials.append(MATS[m]); OBJS.append(ob); return ob


OBJS = []
F = "figure"
# rock under the man's right side (viewer's left) and the slab his left foot stands on
blob("rock", (-0.3, 0.2, Z0 + 0.15), (0.72, 0.62, 0.5), F, rough=0.18, seed=0.7)
blob("rock2", (0.15, -0.35, Z0 + 0.02), (0.55, 0.45, 0.14), F, rough=0.2, seed=2.1)
# bear: body crouched at the man's left (viewer's right) and behind, rising to the head under his left hand; hind end at the back
blob("bearbody", (0.6, 0.25, Z0 + 0.5), (0.38, 0.68, 0.48), F, rot=(0.55, 0, 0.12), rough=0.12, seed=1.3)
blob("bearrump", (0.66, 0.72, Z0 + 0.25), (0.4, 0.38, 0.32), F, rough=0.15, seed=3.3)
blob("bearhead", (0.78, -0.18, Z0 + 1.55), (0.25, 0.27, 0.23), F, rough=0.1, seed=0.2)
blob("bearsnout", (0.82, -0.42, Z0 + 1.5), (0.12, 0.16, 0.11), F)
for sx in (-1, 1):
    blob("bearear%d" % sx, (0.78 + sx * 0.17, -0.12, Z0 + 1.76), (0.07, 0.05, 0.07), F, seg=6, rings=4)
blob("bearpaw", (0.95, -0.35, Z0 + 0.15), (0.14, 0.2, 0.12), F)
# the man: 3.3 m from foot to the top of the head (about 1.8 x life size), left leg forward on the slab, right leg back on the rock
s = 1.83; zf = Z0 + 0.12
hip, waist, chest, sh, neck = zf + 0.95 * s, zf + 1.08 * s, zf + 1.3 * s, zf + 1.46 * s, zf + 1.55 * s
tube("legL", [(0.17, 0.02, hip), (0.3, -0.32, zf + 0.5 * s), (0.33, -0.48, zf + 0.06)], [(0.17, 0.16), (0.11, 0.11), (0.085, 0.085)], F)
tube("legR", [(-0.17, 0.05, hip), (-0.24, 0.12, zf + 0.62 * s), (-0.28, 0.24, Z0 + 0.6)], [(0.17, 0.16), (0.11, 0.11), (0.085, 0.085)], F)
blob("footL", (0.33, -0.56, zf - 0.01), (0.09, 0.17, 0.07), F, seg=8, rings=5)
blob("footR", (-0.28, 0.2, Z0 + 0.58), (0.09, 0.17, 0.07), F, seg=8, rings=5)
tube("torso", [(0, 0.02, hip - 0.1), (0, 0.02, waist), (0, 0.0, chest), (0, 0.02, sh), (0, 0.02, neck)],
     [(0.2, 0.33), (0.18, 0.29), (0.21, 0.35), (0.18, 0.4), (0.08, 0.085)], F)
tube("belt", [(0, 0.02, waist - 0.05), (0, 0.02, waist + 0.06)], [(0.2, 0.31), (0.2, 0.31)], F)
# long coat over the shoulders, open at the front, hem below the knee, longer at the back where it falls onto the rock
tube("coat", [(0, 0.08, sh + 0.06), (0, 0.1, chest), (0, 0.14, waist), (0, 0.18, zf + 0.6 * s), (0, 0.22, zf + 0.32 * s)],
     [(0.23, 0.45), (0.25, 0.44), (0.29, 0.44), (0.34, 0.48), (0.37, 0.5)], F, n=12)
tube("coatflap", [(0.5, -0.05, sh - 0.2), (0.6, 0.0, waist), (0.62, 0.05, zf + 0.55 * s)], [(0.12, 0.08), (0.18, 0.08), (0.2, 0.07)], F)
blob("collar", (0, 0.06, sh + 0.08), (0.36, 0.22, 0.09), F)
blob("head", (0, -0.03, neck + 0.2), (0.15, 0.18, 0.2), F, seg=12, rings=8)
blob("hair", (0, 0.02, neck + 0.28), (0.165, 0.19, 0.15), F, seg=12, rings=8)
blob("nose", (0, -0.21, neck + 0.18), (0.03, 0.04, 0.05), F, seg=6, rings=4)
# right arm held out forward right (the figure's right is the viewer's left), slightly raised; left arm down to the bear's head
# the arm points at Swedbank (Dominikonų g. 2A, the owner's request, add_town.py): 70.8 m in front and 17.9 m to the figure's right
# of the monument in the game, 14.2 degrees right of straight ahead; shoulders turn 8 and the head 14 degrees with it
TURN, HEADT = math.radians(-8), math.radians(-14)
d = Vector((-17.887, -70.806, 0)).normalized(); d.z = 0.14; d.normalize()
shR = Matrix.Rotation(TURN, 4, "Z") @ Vector((-0.4, -0.02, sh - 0.05))
el, hd = shR + d * 0.62, shR + d * 1.2
tube("armR", [tuple(shR), tuple(el), tuple(hd)], [(0.13, 0.13), (0.1, 0.1), (0.075, 0.075)], F)
blob("handR", tuple(hd + d * 0.12), (0.11, 0.07, 0.05), F, rot=(0, 0, math.atan2(d.y, d.x)))
shL = Vector((0.4, 0.0, sh - 0.05))
tube("armL", [tuple(shL), (0.55, 0.02, chest - 0.4), (0.68, -0.1, waist - 0.42)], [(0.13, 0.13), (0.1, 0.1), (0.08, 0.08)], F)
blob("handL", (0.72, -0.14, waist - 0.5), (0.08, 0.1, 0.06), F)
for o in OBJS:
    if o.name in ("torso", "collar", "coat", "head", "hair", "nose"):
        o.data.transform(Matrix.Rotation(HEADT if o.name in ("head", "hair", "nose") else TURN, 4, "Z"))
# the sculpture is 1.2 times the first estimate: figure : pedestal is about 1.75 in the 2009 photo
SK = 1.2
for o in OBJS:
    o.data.transform(Matrix.Translation((0, 0, Z0)) @ Matrix.Scale(SK, 4) @ Matrix.Translation((0, 0, -Z0)))
print("zemaitis parts", {o.name: len(o.data.polygons) for o in txt + OBJS})
print("zemaitis top", round(Z0 + (neck + 0.48 - Z0) * SK, 2), "hand", tuple(round(v, 2) for v in hd))

# ---------------- objects, atlas, export ----------------
objs = [make("h_" + m, A, m, coll) for m, A in ACC.items()]
objs += [make(n, A, m, coll, closed=False) for n, (A, m) in OBJ_ACC.items()]
objs += txt + OBJS
DENSE = {**{t.name: 6 for t in txt}, "h_white": 1, "core": 1.4, "panel": 2, **{o.name: 2.2 for o in OBJS}}
S = 30
bake_export(objs, OUT, "zemaitis_raw.glb", DENSE, [(-S, -S, -0.02), (S, -S, -0.02), (S, S, -0.02), (-S, S, -0.02)], {}, ao_dist=1.5, tag="zemaitis", margin=0.007)
print("zemaitis done", OUT)
