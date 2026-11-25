# Two ordinary houses on Vilniaus g. in Blender: A = c2467 (salmon timber house with a cream cross-gable), B = c1525 (hipped tile roof).
# usage: blender -b --python build_vil3.py -- OUT_DIR a|b      (writes OUT_DIR/vil3{a,b}_raw.glb and atlas.png; make.sh packs it)
# Frame (metres): X along the street face from its left corner (seen from the street), Y back from the street face, Z up from the
# building's mid-slope ground (spec.y0). Plan and evidence: research/reports/lmvil3.md.
import bpy, bmesh, math, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from blendkit import *
import blendkit

argv = sys.argv[sys.argv.index("--") + 1:]
OUT = os.path.abspath(argv[0]); WHICH = argv[1]; os.makedirs(OUT, exist_ok=True)
ATLAS = int(next((a[6:] for a in argv if a.startswith("atlas=")), 1024))
coll = bpy.context.scene.collection
CUT = {}


def rect(u0, z0, u1, z1):
    return [(u0, z0), (u1, z0), (u1, z1), (u0, z1)]


def ring(F, outer, inner, d0, d1, mat, obj=None):
    A = acc(mat, obj); n = len(outer); P = lambda q, d: F.P(q[0], d, q[1])
    for i in range(n):
        j = (i + 1) % n
        A.face((P(outer[i], d1), P(outer[j], d1), P(inner[j], d1), P(inner[i], d1)))
        A.face((P(inner[i], d0), P(inner[j], d0), P(outer[j], d0), P(outer[i], d0)))
        A.face((P(outer[j], d0), P(outer[j], d1), P(outer[i], d1), P(outer[i], d0)))
        A.face((P(inner[i], d0), P(inner[i], d1), P(inner[j], d1), P(inner[j], d0)))


def opening(F, targets, u0, u1, z0, z1, d0=-0.15, d1=0.3):
    for t in targets: CUT.setdefault(t, []).append((F, u0, u1, d0, d1, z0, z1))


def window(F, targets, c, zs, w, h, glow=False, bars="v", rv=0.12, fw=0.07, sill=True):
    opening(F, targets, c - w / 2, c + w / 2, zs, zs + h, -rv)
    o = rect(c - w / 2, zs, c + w / 2, zs + h); i = rect(c - w / 2 + fw, zs + fw, c + w / 2 - fw, zs + h - fw)
    ring(F, o, i, -rv, -rv + 0.07, "frame")
    box(F, c - w / 2 + fw, c + w / 2 - fw, -rv + 0.02, -rv + 0.035, zs + fw, zs + h - fw, "glow" if glow else "glass", obj="glowglass" if glow else None)
    m = fw * 0.7
    if bars in ("v", "cross"):
        box(F, c - m / 2, c + m / 2, -rv + 0.01, -rv + 0.065, zs + fw, zs + h - fw, "frame")
    if bars in ("h", "cross"):
        zt = zs + h * 0.62
        box(F, c - w / 2 + fw, c + w / 2 - fw, -rv + 0.01, -rv + 0.065, zt - m / 2, zt + m / 2, "frame")
    if sill:
        box(F, c - w / 2 - 0.05, c + w / 2 + 0.05, -rv, 0.06, zs - 0.05, zs, "sill")


def door(F, targets, c, w, h, zs, mat="door", rv=0.1):
    opening(F, targets, c - w / 2, c + w / 2, zs, zs + h, -rv)
    box(F, c - w / 2, c + w / 2, -rv, -rv + 0.05, zs, zs + h, mat)
    ring(F, rect(c - w / 2 - 0.07, zs, c + w / 2 + 0.07, zs + h + 0.07), rect(c - w / 2, zs, c + w / 2, zs + h), -rv, 0.02, "frame")
    box(F, c + w / 2 - 0.2, c + w / 2 - 0.12, -rv - 0.03, -rv, zs + h * 0.45, zs + h * 0.45 + 0.04, "metal")


def slab(F, a0, a1, ze, zr, oh, T, d0, d1, mat="roof", sides=(1, 1)):
    """gable roof: two slabs over the span a0..a1 (a = u of F), eaves at ze, ridge at zr, extruded along F's d from d0 to d1"""
    am = (a0 + a1) / 2; s = (zr - ze) / (am - a0)
    if sides[0]: prism(F, [(a0 - oh, ze - oh * s), (am, zr), (am, zr + T), (a0 - oh, ze - oh * s + T)], d0, d1, mat)
    if sides[1]: prism(F, [(am, zr), (a1 + oh, ze - oh * s), (a1 + oh, ze - oh * s + T), (am, zr + T)], d0, d1, mat)
    prism(F, [(am - 0.22, zr + T - 0.22 * s + 0.02), (am + 0.22, zr + T - 0.22 * s + 0.02), (am, zr + T + 0.08)], d0 - 0.02, d1 + 0.02, "ridge")


def hip(x0, x1, y0, y1, ze, zr, oh, T, mat):
    """hipped roof over the rectangle, same pitch on all four sides (ridge parallel to x)"""
    h = (y1 - y0) / 2; s = (zr - ze) / h; ym = (y0 + y1) / 2; xa, xb = x0 + h, x1 - h; zo = ze - oh * s
    E = [(x0 - oh, y0 - oh), (x1 + oh, y0 - oh), (x1 + oh, y1 + oh), (x0 - oh, y1 + oh)]
    top = [(*E[i], zo + T) for i in range(4)] + [(xa, ym, zr + T), (xb, ym, zr + T)]
    bot = [(*E[i], zo) for i in range(4)] + [(xa, ym, zr), (xb, ym, zr)]
    A = acc(mat)
    for V in (top, bot):
        A.face([V[0], V[1], V[5], V[4]]); A.face([V[1], V[2], V[5]]); A.face([V[2], V[3], V[4], V[5]]); A.face([V[3], V[0], V[4]])
        A = acc("soffit")
    A = acc("fascia")
    for i in range(4):
        j = (i + 1) % 4; A.face([bot[i], bot[j], top[j], top[i]])


def bake_export2(objs, out, glb_name, dense, ground_quad, glow, res, outsize, ao_dist=2.0, tag="bake", margin=0.006):
    """blendkit.bake_export with a smaller exported atlas (outsize px) and WebP quality 80"""
    src = open(blendkit.__file__).read()
    src = src.replace("o.scale(1024, 1024)", "o.scale(%d, %d)" % (outsize, outsize)).replace("export_image_quality=88", "export_image_quality=80")
    ns = dict(blendkit.__dict__); exec(compile(src, "blendkit_patched", "exec"), ns)
    ns["MATS"], ns["IMGS"] = blendkit.MATS, blendkit.IMGS
    ns["bake_export"](objs, out, glb_name, dense, ground_quad, glow, res=res, ao_dist=ao_dist, tag=tag, margin=margin)


if WHICH == "a":
    # ---- c2467: footprint 13.75 x 9.74 (front = the south-west face, onto Vilniaus g.), ground -0.2 at the front-left corner,
    # rising 0.015 per m to the right and 0.025 per m to the back
    FW, FD = 13.75, 9.74
    GZ = lambda x, y: -0.205 + 0.015 * x + 0.025 * y
    ZF, ZP, ZE = -0.8, 0.12, 2.8      # wall base (below the lowest ground), floor, eave line
    ZR, ZW = 7.0, 5.5                 # main ridge (tall west block), ridge of the front cross-gable
    XW0, XW1 = 4.5, 8.7               # cross-gable on the front wall; the tall block runs x 0..XW1, a low block x XW1..FW
    ZRE = 4.3                         # ridge of the low east block
    mat("salmon", (1.0, 0.76, 0.6), "brown_planks_05", 1.0, 0.2)
    mat("cream", (1.0, 0.9, 0.7), "brown_planks_05", 1.0, 0.3)
    mat("greyboard", (0.8, 0.8, 0.78), "brown_planks_05", 1.0, 0.3)
    mat("roof", (0.38, 0.38, 0.38), "asbestos_sheet_02", 1.8, 0.8)
    mat("ridge", (0.3, 0.3, 0.3), "asbestos_sheet_02", 1.8, 0.5)
    mat("frame", (0.94, 0.94, 0.92))
    mat("sill", (0.75, 0.74, 0.7))
    mat("glass", (0.17, 0.21, 0.25))
    mat("glow", (0.14, 0.16, 0.18))
    mat("door", (0.4, 0.12, 0.09), "brown_planks_05", 0.8, 0.5, rot=math.pi / 2)
    mat("metal", (0.5, 0.5, 0.5))
    mat("pipe", (0.32, 0.2, 0.15))
    mat("chimney", (0.42, 0.26, 0.2), "red_brick", 1.2, 0.6)
    mat("cap", (0.35, 0.35, 0.35))
    mat("concrete", (0.6, 0.59, 0.56), "concrete_wall_006", 1.5, 0.6)
    mat("plinth", (0.7, 0.62, 0.55), "concrete_wall_006", 1.5, 0.4)
    FRONT = Frame((0, 0, 0), (1, 0, 0), (0, -1, 0)); BACK = Frame((FW, FD, 0), (-1, 0, 0), (0, 1, 0))
    WEST = Frame((0, FD, 0), (0, -1, 0), (-1, 0, 0)); EAST = Frame((FW, 0, 0), (0, 1, 0), (1, 0, 0))
    YZ = Frame((0, 0, 0), (0, 1, 0), (1, 0, 0))      # profile in (y, z), extruded along x
    XZ = Frame((0, 0, 0), (1, 0, 0), (0, 1, 0))      # profile in (x, z), extruded along y
    ym = FD / 2
    # bodies: tall west block, low east block, the cross-gable's wall
    prism(YZ, [(0, ZF), (FD, ZF), (FD, ZE), (ym, ZR), (0, ZE)], 0, XW1, "salmon", obj="tall")
    prism(YZ, [(0, ZF), (FD, ZF), (FD, ZE), (ym, ZRE), (0, ZE)], XW1, FW, "salmon", obj="low")
    prism(XZ, [(XW0, ZE - 0.12), (XW1, ZE - 0.12), (XW1, ZE), ((XW0 + XW1) / 2, ZW - 0.05), (XW0, ZE)], -0.04, 0.3, "cream", obj="wing")
    # grey boards on the west gable above the eave line
    prism(Frame((0, 0, 0), (0, 1, 0), (-1, 0, 0)), [(0.02, ZE), (FD - 0.02, ZE), (ym, ZR - 0.03)], 0, 0.04, "greyboard")
    prism(Frame((XW1, 0, 0), (0, 1, 0), (1, 0, 0)), [(0.02, ZE), (FD - 0.02, ZE), (ym, ZR - 0.03)], 0, 0.04, "greyboard")
    # roofs
    slab(YZ, 0, FD, ZE, ZR, 0.3, 0.1, -0.25, XW1 + 0.2)
    slab(XZ, XW0, XW1, ZE, ZW, 0.22, 0.1, -0.4, 3.6)
    slab(YZ, 0, FD, ZE, ZRE, 0.3, 0.1, XW1, FW + 0.2)
    # plinth strips, eave gutter and downpipe on the street face, chimney on the ridge near the west end
    box(FRONT, 0, FW, -0.04, 0.0, ZF + 0.3, ZP + 0.1, "plinth")
    box(WORLD, -0.04, 0.0, 0, FD, ZF + 0.3, ZP + 0.1, "plinth")
    box(WORLD, 1.0, 1.5, ym - 0.25, ym + 0.25, ZR - 0.5, ZR + 1.35, "chimney")
    box(WORLD, 0.93, 1.57, ym - 0.32, ym + 0.32, ZR + 1.35, ZR + 1.43, "cap")
    box(WORLD, -0.25, FW + 0.2, -0.42, -0.3, 2.5, 2.64, "metal")
    box(WORLD, 0.06, 0.16, -0.42, -0.32, ZF + 0.6, 2.55, "pipe")
        # ---- street face: ground windows 1.2 2.8 4.4 | door 6.4 | 8.15 10.9; cross-gable windows 5.7 7.5
    for c in (1.2, 2.8, 4.4, 8.15, 10.9):
        window(FRONT, ["tall" if c < XW1 else "low"], c, ZP + 0.8, 1.15, 1.4, glow=(c == 2.8), bars="v", fw=0.09)
    door(FRONT, ["tall"], 6.4, 0.95, 2.05, ZP)
    box(WORLD, 5.8, 7.0, -0.7, -0.04, ZF + 0.3, ZP - 0.12, "concrete")
    for c in (5.7, 7.5):
        window(FRONT, ["wing"], c, ZE + 0.7, 0.8, 1.25, bars="v", glow=(c == 7.5), rv=0.1, fw=0.08)
    # east end (guess), back (guess)
    window(EAST, ["low"], 4.9, ZP + 0.85, 1.0, 1.25, bars="v")
    for c in (1.8, 4.4, 7.0, 10.9):
        window(BACK, ["tall" if (FW - c) < XW1 else "low"], c, ZP + 0.85, 1.0, 1.25, bars="v")
    ground_c = lambda x, y: GZ(x, y) - 0.03
    DENSE = {"h_roof": 0.8, "tall": 0.3, "low": 0.4, "wing": 1.0, "h_chimney": 1.5, "h_frame": 2.5, "h_glass": 2, "h_door": 2, "h_sill": 2, "h_metal": 2,
             "h_pipe": 2, "h_cap": 2, "h_plinth": 1, "h_concrete": 1, "h_ridge": 0.5, "glowglass": 2}
    ZMAX = ZR
    GLB = "vil3a_raw.glb"
else:
    # ---- c1525: footprint 13.77 x 10.8, front = the north-east face (onto Vilniaus g.); one storey under a hipped tile roof
    FW, FD = 13.77, 10.8
    GZ = lambda x, y: 0.38 - 0.02 * x - 0.04 * y
    ZF, ZP, ZE, ZR = -0.9, 0.45, 3.1, 5.7
    mat("wall", (0.86, 0.78, 0.62), "painted_plaster_wall", 2.0, 0.7)
    mat("roof", (0.42, 0.2, 0.17), "roof_tiles_14", 1.4, 0.8)
    mat("frame", (0.94, 0.94, 0.92))
    mat("sill", (0.7, 0.68, 0.64))
    mat("glass", (0.17, 0.21, 0.25))
    mat("glow", (0.14, 0.16, 0.18))
    mat("door", (0.35, 0.2, 0.12), "brown_planks_05", 0.8, 0.5, rot=math.pi / 2)
    mat("metal", (0.5, 0.5, 0.5))
    mat("concrete", (0.6, 0.59, 0.56), "concrete_wall_006", 1.5, 0.6)
    mat("plinth", (0.74, 0.7, 0.64), "concrete_wall_006", 1.5, 0.4)
    mat("fascia", (0.9, 0.88, 0.84))
    mat("soffit", (0.8, 0.75, 0.65))
    FRONT = Frame((0, 0, 0), (1, 0, 0), (0, -1, 0)); BACK = Frame((FW, FD, 0), (-1, 0, 0), (0, 1, 0))
    WEST = Frame((0, FD, 0), (0, -1, 0), (-1, 0, 0)); EAST = Frame((FW, 0, 0), (0, 1, 0), (1, 0, 0))
    box(WORLD, 0, FW, 0, FD, ZF, ZE, "wall", obj="body")
    hip(0, FW, 0, FD, ZE, ZR, 0.45, 0.12, "roof")
    for F, L_ in ((FRONT, FW), (BACK, FW), (WEST, FD), (EAST, FD)):
        box(F, 0, L_, -0.03, 0.0, ZF + 0.3, ZP + 0.12, "plinth")
    # windows and door (guess: only the footprint, the hip roof and its colour are measured)
    for c in (1.8, 4.6, 9.4, 12.0):
        window(FRONT, ["body"], c, ZP + 0.9, 1.2, 1.3, bars="cross", glow=(c == 9.4))
    door(FRONT, ["body"], 6.9, 1.0, 2.1, ZP, "door")
    box(WORLD, 6.2, 7.6, -0.8, -0.03, ZF + 0.3, ZP - 0.1, "concrete")
    for c in (2.5, 7.0, 11.0):
        window(BACK, ["body"], c, ZP + 0.9, 1.2, 1.3, bars="cross")
    for c in (2.5, 7.0):
        window(WEST, ["body"], c, ZP + 0.9, 1.2, 1.3, bars="cross")
        window(EAST, ["body"], c + 1.0, ZP + 0.9, 1.2, 1.3, bars="cross")
    box(WORLD, -0.5, FW + 0.5, -0.57, -0.47, ZE - 0.36, ZE - 0.2, "metal")
    DENSE = {"h_roof": 1.3, "body": 0.35, "h_frame": 2.5, "h_glass": 2, "h_door": 2, "h_sill": 2, "h_metal": 2, "h_plinth": 1, "h_concrete": 1,
             "h_fascia": 1, "h_soffit": 0.5, "glowglass": 2}
    ZMAX = ZR
    GLB = "vil3b_raw.glb"

# ---------------- objects, openings, export ----------------
objs = [make("h_" + m, A, m, coll) for m, A in ACC.items() if A.v]
objs += [make(n, A, m, coll) for n, (A, m) in OBJ_ACC.items()]
for tname, cuts in CUT.items():
    target = bpy.data.objects[tname]; cc = bpy.data.collections.new("cut_" + tname)
    for F, u0, u1, d0, d1, z0, z1 in cuts:
        A = Acc(); c = [F.P(u, d, z) for z in (z0, z1) for d in (d0, d1) for u in (u0, u1)]
        for f in ((0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)): A.face([c[i] for i in f])
        me = bpy.data.meshes.new("c"); me.from_pydata(A.v, [], A.f); me.update()
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
        co = bpy.data.objects.new("c", me); cc.objects.link(co)
    md = target.modifiers.new("cut", "BOOLEAN"); md.operation = "DIFFERENCE"; md.operand_type = "COLLECTION"; md.collection = cc; md.solver = "EXACT"
    n0 = len(target.data.polygons); bpy.context.view_layer.objects.active = target; bpy.ops.object.modifier_apply(modifier="cut")
    print("vil3 cut", tname, len(cuts), n0, "->", len(target.data.polygons))
    for co in list(cc.objects): bpy.data.objects.remove(co)
    bpy.data.collections.remove(cc)
for ob in objs:   # faces wholly under the ground only take atlas space
    bm = bmesh.new(); bm.from_mesh(ob.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if max(v.co.z - GZ(v.co.x, v.co.y) for v in f.verts) < -0.03], context="FACES")
    bm.to_mesh(ob.data); bm.free()
for ob in [o for o in objs if not o.data.polygons]:
    objs.remove(ob); bpy.data.objects.remove(ob)
S = 40
glow = {"glowglass": "atlas_glow"}
bake_export2(objs, OUT, GLB, DENSE, [(x, y, GZ(x, y) - 0.03) for x, y in ((-S, -S), (FW + S, -S), (FW + S, FD + S), (-S, FD + S))], glow,
             res=1024, outsize=ATLAS, tag="vil3" + WHICH)
print("vil3 done", WHICH)
