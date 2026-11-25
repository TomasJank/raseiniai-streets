# Two ordinary houses on Vilniaus g., Raseiniai, from Mapillary dashcam photos (reference only, not kept) and the orthophoto.
#   c2910: cream plastered three-storey house, gable to the street, dark brown tile roof with solar panels, canopy over the ground floor.
#   c2911: low cream house with a glazed veranda band along the street wall, dark roof (eave 2.7 m, ridge 6.1 m by LiDAR), cream plank dormer.
# usage: blender -b --python build_vil1.py -- c2910|c2911 OUT_DIR      (writes OUT_DIR/<id>_raw.glb and atlas.png; make.sh packs it)
# Frame (metres): X east along the street wall from its west corner, Y back (north) from that wall, Z up from the building's mid-slope
# ground (spec.y0). The game places the model with that frame.
import bpy, bmesh, math, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from blendkit import *

ID = sys.argv[sys.argv.index("--") + 1]
OUT = os.path.abspath(sys.argv[sys.argv.index("--") + 2]); os.makedirs(OUT, exist_ok=True)
coll = bpy.context.scene.collection
QUALITY = 38
CUT = {}


def ring(F, outer, inner, d0, d1, m, obj=None):
    A = acc(m, obj); n = len(outer); P = lambda q, d: F.P(q[0], d, q[1])
    for i in range(n):
        j = (i + 1) % n
        A.face((P(outer[i], d1), P(outer[j], d1), P(inner[j], d1), P(inner[i], d1)))
        A.face((P(inner[i], d0), P(inner[j], d0), P(outer[j], d0), P(outer[i], d0)))
        A.face((P(outer[j], d0), P(outer[j], d1), P(outer[i], d1), P(outer[i], d0)))
        A.face((P(inner[i], d0), P(inner[i], d1), P(inner[j], d1), P(inner[j], d0)))


rect = lambda u0, z0, u1, z1: [(u0, z0), (u1, z0), (u1, z1), (u0, z1)]


def window(F, tgt, c, zs, w, h, bars="cross", rv=0.13, fw=0.07, sill=True, fm="frame"):
    CUT.setdefault(tgt, []).append((F, c - w / 2, c + w / 2, -rv, 0.3, zs, zs + h))
    ring(F, rect(c - w / 2, zs, c + w / 2, zs + h), rect(c - w / 2 + fw, zs + fw, c + w / 2 - fw, zs + h - fw), -rv, -rv + 0.07, fm)
    box(F, c - w / 2 + fw, c + w / 2 - fw, -rv + 0.02, -rv + 0.035, zs + fw, zs + h - fw, "glass")
    m = fw * 0.7
    if bars in ("cross", "v"):
        box(F, c - m / 2, c + m / 2, -rv + 0.01, -rv + 0.065, zs + fw, zs + h - fw, fm)
    if bars in ("cross", "h"):
        zt = zs + h * 0.66
        box(F, c - w / 2 + fw, c + w / 2 - fw, -rv + 0.01, -rv + 0.065, zt - m / 2, zt + m / 2, fm)
    if sill:
        box(F, c - w / 2 - 0.05, c + w / 2 + 0.05, -rv, 0.07, zs - 0.05, zs, "sill")


def door(F, tgt, c, w, h, zs, mt="door"):
    CUT.setdefault(tgt, []).append((F, c - w / 2, c + w / 2, -0.12, 0.3, zs, zs + h))
    box(F, c - w / 2, c + w / 2, -0.12, -0.05, zs, zs + h, mt)
    box(F, c - w / 2 - 0.07, c - w / 2, -0.12, 0.0, zs, zs + h + 0.07, "frame")
    box(F, c + w / 2, c + w / 2 + 0.07, -0.12, 0.0, zs, zs + h + 0.07, "frame")
    box(F, c - w / 2 - 0.07, c + w / 2 + 0.07, -0.12, 0.0, zs + h, zs + h + 0.07, "frame")
    box(F, c + w / 2 - 0.25, c + w / 2 - 0.2, -0.05, 0.0, zs + h * 0.45, zs + h * 0.5, "metal")


def apply_cuts(objs):
    for tname, cuts in CUT.items():
        target = next(o for o in objs if o.name == tname)
        cc = bpy.data.collections.new("cut_" + tname)
        for F, u0, u1, d0, d1, z0, z1 in cuts:
            A = Acc(); c = [F.P(u, d, z) for z in (z0, z1) for d in (d0, d1) for u in (u0, u1)]
            for f in ((0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)): A.face([c[i] for i in f])
            me = bpy.data.meshes.new("c"); me.from_pydata(A.v, [], A.f); me.update()
            bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
            cc.objects.link(bpy.data.objects.new("c", me))
        md = target.modifiers.new("cut", "BOOLEAN"); md.operation = "DIFFERENCE"; md.operand_type = "COLLECTION"; md.collection = cc; md.solver = "EXACT"
        bpy.context.view_layer.objects.active = target; bpy.ops.object.modifier_apply(modifier="cut")
        for o in list(cc.objects): bpy.data.objects.remove(o)
        bpy.data.collections.remove(cc)


# ---------------- shared materials ----------------
mat("frame", (0.93, 0.93, 0.9)); mat("glass", (0.2, 0.26, 0.31)); mat("sill", (0.7, 0.7, 0.68)); mat("metal", (0.55, 0.55, 0.56))
mat("gutter", (0.9, 0.9, 0.88)); mat("conc", (0.58, 0.57, 0.55), "concrete_wall_006", 2.0, 0.7)
mat("door", (0.35, 0.22, 0.14)); mat("dark", (0.1, 0.1, 0.11))


def wall_grime(nt, col):
    n = noise(nt, 1.8, 3.0, 0.55)
    return mix(nt, ramp(nt, n, 0.45, 0.75), col, (0.92, 0.92, 0.9), "MULTIPLY")


if ID == "c2910":
    W, D = 11.25, 16.85
    GZ = lambda x, y: -0.25 + 0.03 * y
    ZF, ZP, ZE = -0.7, 0.2, 8.4
    TH = math.tan(math.radians(34)); ZR = ZE + W / 2 * TH
    OH, GO = 0.5, 0.3
    mat("plaster", (0.96, 0.88, 0.74), "painted_plaster_wall", 1.5, 0.25, extra=wall_grime)
    mat("roof", (0.3, 0.15, 0.12), "clay_roof_tiles_02", 1.1, 0.6)
    mat("canopy", (0.62, 0.62, 0.6), "concrete_wall_006", 2.0, 0.4)
    mat("solar", (0.1, 0.12, 0.18)); mat("solarf", (0.6, 0.6, 0.6))
    FRONT = Frame((0, 0, 0), (1, 0, 0), (0, -1, 0))
    WEST = Frame((0, 0, 0), (0, 1, 0), (-1, 0, 0))
    EAST = Frame((W, D, 0), (0, -1, 0), (1, 0, 0))
    BACK = Frame((W, D, 0), (-1, 0, 0), (0, 1, 0))
    XY = Frame((0, 0, 0), (1, 0, 0), (0, 1, 0))
    prism(XY, [(0, ZF), (W, ZF), (W, ZE), (W / 2, ZR - 0.05), (0, ZE)], 0, D, "plaster", obj="body")
    # plinth band
    for F, a, b in ((FRONT, 0, W), (BACK, 0, W)): box(F, a - 0.02, b + 0.02, -0.02, 0.04, ZF, ZP + 0.35, "conc")
    box(WEST, -0.02, D + 0.02, -0.02, 0.04, ZF, ZP + 0.35, "conc"); box(EAST, -0.02, D + 0.02, -0.02, 0.04, ZF, ZP + 0.35, "conc")
    # roof: two tile slabs, overhanging 0.5 at the eaves and 0.3 at the gables
    t = 0.14
    roof = [(-OH, ZE - OH * TH), (W / 2, ZR), (W + OH, ZE - OH * TH), (W + OH, ZE - OH * TH - t), (W / 2, ZR - t / math.cos(math.atan(TH))), (-OH, ZE - OH * TH - t)]
    prism(XY, roof, -GO, D + GO, "roof", obj="roofs")
    box(XY, W / 2 - 0.12, W / 2 + 0.12, -GO, D + GO, ZR - 0.02, ZR + 0.1, "roof", obj="roofs")
    # gutters
    for x0 in (-OH + 0.05, W + OH - 0.05):
        box(XY, x0 - 0.05, x0 + 0.05, 0, D, ZE - OH * TH - 0.16, ZE - OH * TH - 0.05, "gutter")
    for x0, y0 in ((-0.35, D - 0.4), (W + 0.35, 0.4)):
        box(XY, x0 - 0.04, x0 + 0.04, y0 - 0.04, y0 + 0.04, 0.2, ZE - OH * TH - 0.16, "gutter")
    # solar panels on the west slope, stepped: rows of 1.0 x 1.7 m panels (guess: count and place from the photos)
    ca, sa = math.cos(math.atan(TH)), math.sin(math.atan(TH))
    SW = Frame((0, 0, ZE), (0, 1, 0), (-sa, 0, ca), (ca, 0, sa))
    for v0, ys in ((4.9, range(4, 12)), (3.15, range(4, 9)), (1.4, range(4, 7))):
        for y in ys:
            box(SW, y + 0.03, y + 0.97, 0.0, 0.07, v0, v0 + 1.7, "solar")
    # canopy over the ground floor of the street face, 1.4 m out, two posts
    box(FRONT, -0.3, W + 0.3, -0.05, 1.4, 3.15, 3.3, "canopy")
    box(FRONT, -0.3, W + 0.3, 1.36, 1.4, 3.3, 3.37, "gutter")
    for x in (0.1, W - 0.1): box(FRONT, x - 0.07, x + 0.07, 1.19, 1.33, ZP, 3.15, "frame")
    box(FRONT, -1.2, W + 1.2, 0.05, 2.0, ZF, ZP, "conc")  # entrance slab, wider than the canopy by 0.9 each side (guess: slab)
    # street face: shopfront-style ground floor, three windows per upper row
    window(FRONT, "body", 2.4, 0.95, 3.0, 1.75, bars="v", fm="frame")
    window(FRONT, "body", 5.9, 0.95, 1.4, 1.75, bars="cross")
    door(FRONT, "body", 8.6, 1.1, 2.2, ZP)
    for c in (1.9, 5.6, 9.3):
        window(FRONT, "body", c, 3.85, 1.4, 1.5); window(FRONT, "body", c, 6.5, 1.3, 1.4)
    # west wall (seen in the photos: windows in rows; guess: bay positions)
    for c in (2.2, 5.7, 9.2, 12.7):
        window(WEST, "body", c, 0.95, 1.3, 1.5); window(WEST, "body", c, 3.85, 1.3, 1.5); window(WEST, "body", c, 6.5, 1.3, 1.4)
    # east wall and back: not seen, plain with regular windows (guess)
    for c in (3.0, 8.4, 13.8):
        for z, h in ((0.95, 1.5), (3.85, 1.5), (6.5, 1.4)): window(EAST, "body", c, z, 1.3, h, bars="none", sill=False)
    for c in (2.8, 8.4):
        for z, h in ((0.95, 1.5), (3.85, 1.5), (6.5, 1.4)): window(BACK, "body", c, z, 1.3, h, bars="none", sill=False)
    door(BACK, "body", 5.6 - 1.6, 1.0, 2.1, ZP)
    DENSE = {"roofs": 0.3, "h_solar": 1.5, "h_solarf": 1, "h_frame": 2.5, "h_sill": 2, "h_gutter": 2, "h_door": 2, "h_metal": 2, "h_canopy": 0.8, "body": 0.35}
else:
    W, D = 9.69, 7.7
    WX0, WX1, WD = 2.71, 7.46, 2.3                      # rear wing, gable N-S
    GZ = lambda x, y: -0.15 + 0.012 * y
    ZF, ZP, ZE = -0.5, 0.2, 2.7
    TH = math.tan(math.radians(42)); ZR = ZE + D / 2 * TH
    OH, GO = 0.45, 0.35
    mat("planks", (0.95, 0.9, 0.78), "painted_plaster_wall", 1.5, 0.25, extra=wall_grime)
    mat("roof", (0.3, 0.27, 0.26), "asbestos_sheet_02", 1.4, 0.6)
    mat("cream", (0.95, 0.92, 0.82), "brown_planks_05", 0.9, 0.3)
    mat("brick", (0.52, 0.26, 0.2), "red_brick", 1.2, 0.5)
    XY = Frame((0, 0, 0), (1, 0, 0), (0, 1, 0))
    FRONT = Frame((0, 0, 0), (1, 0, 0), (0, -1, 0))
    WEST = Frame((0, 0, 0), (0, 1, 0), (-1, 0, 0))
    EAST = Frame((W, D, 0), (0, -1, 0), (1, 0, 0))
    BACK = Frame((W, D, 0), (-1, 0, 0), (0, 1, 0))
    # main body: ridge E-W, gable ends at x = 0 and x = W (u = y, d = x)
    YZ = Frame((0, 0, 0), (0, 1, 0), (1, 0, 0))
    prism(YZ, [(0, ZF), (D, ZF), (D, ZE), (D / 2, ZR - 0.05), (0, ZE)], 0, W, "planks", obj="body")
    # rear wing: ridge N-S
    wz = ZE + (WX1 - WX0) / 2 * TH
    prism(XY, [(WX0, ZF), (WX1, ZF), (WX1, ZE), ((WX0 + WX1) / 2, wz - 0.05), (WX0, ZE)], D - 0.2, D + WD, "planks", obj="wing")
    t = 0.12
    prism(YZ, [(-OH, ZE - OH * TH), (D / 2, ZR), (D + OH, ZE - OH * TH), (D + OH, ZE - OH * TH - t), (D / 2, ZR - t / math.cos(math.atan(TH))), (-OH, ZE - OH * TH - t)], -GO, W + GO, "roof", obj="roofs")
    box(XY, -GO, W + GO, D / 2 - 0.1, D / 2 + 0.1, ZR - 0.02, ZR + 0.08, "roof", obj="roofs")
    xm = (WX0 + WX1) / 2
    prism(XY, [(WX0 - GO, ZE - GO * TH), (xm, wz), (WX1 + GO, ZE - GO * TH), (WX1 + GO, ZE - GO * TH - t), (xm, wz - t / math.cos(math.atan(TH))), (WX0 - GO, ZE - GO * TH - t)], D - 0.1, D + WD + GO, "roof", obj="roofs2")
    # plinth
    box(FRONT, -0.02, W + 0.02, -0.02, 0.04, ZF, ZP + 0.3, "conc"); box(WEST, -0.02, D + 0.02, -0.02, 0.04, ZF, ZP + 0.3, "conc")
    box(EAST, -0.02, D + 0.02, -0.02, 0.04, ZF, ZP + 0.3, "conc"); box(BACK, -0.02, W + 0.02, -0.02, 0.04, ZF, ZP + 0.3, "conc")
    # gutters along the long eaves
    for y0 in (-OH + 0.05, D + OH - 0.05):
        box(XY, -GO, W + GO, y0 - 0.05, y0 + 0.05, ZE - OH * TH - 0.15, ZE - OH * TH - 0.04, "gutter")
    # dormer on the street slope at the west end: cream plank cheeks and front, shed roof
    dx0, dx1, dy0, dy1, dz0, dz1 = 5.9, 8.1, 0.9, 3.1, 3.1, 5.35
    box(XY, dx0, dx1, dy0, dy1, dz0, dz1, "cream", obj="dormer")
    box(XY, dx0 - 0.25, dx1 + 0.25, dy0 - 0.3, dy1, dz1, dz1 + 0.1, "roof", obj="roofs")
    DF = Frame((0, dy0, 0), (1, 0, 0), (0, -1, 0))
    ring(DF, rect(6.4, 3.65, 7.6, 4.95), rect(6.47, 3.72, 7.53, 4.88), -0.02, 0.05, "frame")
    box(DF, 6.47, 7.53, -0.02, 0.0, 3.72, 4.88, "glass"); box(DF, 6.98, 7.02, -0.03, 0.05, 3.72, 4.88, "frame"); box(DF, 6.47, 7.53, -0.03, 0.05, 4.4, 4.44, "frame")
    # street wall (long side): the glazed veranda band along the ground floor (photos: white-framed multi-pane windows), door at the east end
    for c in (1.0, 2.5, 4.0, 5.5, 7.0):
        window(FRONT, "body", c, 0.85, 1.3, 1.4, bars="cross", sill=False)
    door(FRONT, "body", 8.6, 1.0, 2.05, ZP)
    box(FRONT, 8.0, 9.2, 0.02, 1.0, ZF, ZP, "conc"); box(FRONT, 8.0, 9.2, 0.02, 0.5, ZP, ZP + 0.18, "conc")
    # east gable: small window in the triangle and one below (photo: single gable window); west gable and back plain with one window each (guess)
    window(EAST, "body", D / 2, 3.5, 0.7, 0.9, bars="v")
    window(EAST, "body", 2.2, 0.95, 1.1, 1.25); window(EAST, "body", 5.5, 0.95, 1.1, 1.25)
    window(WEST, "body", 3.8, 3.5, 0.7, 0.9, bars="v"); window(WEST, "body", 3.8, 0.95, 1.1, 1.25)
    window(BACK, "body", 2.5, 0.95, 1.1, 1.25); window(BACK, "body", 7.2, 0.95, 1.1, 1.25)
    DENSE = {"roofs": 0.3, "roofs2": 0.3, "h_frame": 2.5, "h_sill": 2, "h_gutter": 2, "h_door": 2, "h_metal": 2, "body": 0.4, "wing": 0.6, "dormer": 1}

# ---------------- objects, cuts, atlas, export ----------------
objs = [make("h_" + m, A, m, coll) for m, A in ACC.items()]
objs += [make(n, A, m, coll, closed=(n not in ("dormer",))) for n, (A, m) in OBJ_ACC.items()]
apply_cuts(objs)
for ob in objs:   # drop faces entirely under the ground
    bm = bmesh.new(); bm.from_mesh(ob.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if max(v.co.z - GZ(v.co.x, v.co.y) for v in f.verts) < -0.03], context="FACES"); bm.to_mesh(ob.data); bm.free()
S = 60
bake_export(objs, OUT, ID + "_raw.glb", DENSE, [(x, y, GZ(x, y) - 0.03) for x, y in ((-S, -S), (S, -S), (S, S), (-S, S))],
            {"h_glass": "atlas_glow"}, ao_dist=2.5, tag=ID, margin=0.005)
# blendkit exports the atlas at WebP quality 88; the page budget (120 KB per house) needs a lighter one
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, ID + "_raw.glb"), export_format="GLB", use_selection=True, export_apply=True,
                          export_yup=True, export_image_format="WEBP", export_image_quality=QUALITY, export_cameras=False, export_lights=False, export_extras=False)
print(ID, "done", OUT)
