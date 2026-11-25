# Aivaras's house, Gintaro g. 18 (OSM way 172026768, game building c708), from the owner's street photos (described in the brief;
# not kept). Footprint and LiDAR give size and place: 16.0 m along the street, 17.5 m deep with a 2.9 x 4.8 m notch at the back
# left, roof top 8.5 m, median 6.2 m. The photos give the shape and the rest: dark clinker brick on a red plinth, a terracotta tile
# roof with the ridge along the street, steep (42 degrees) down to a 3.2 m eave over the street side and long and shallow at the back
# (which keeps the LiDAR median), two-storey brick gables, the loggia on the left gable with the low annex at its street end, thujas
# and a mesh fence along Gintaro g., and the drive at the right end past the right gable to a timber carport and shed (the
# orthophoto's slatted roof there). The fence stands 3.6 m in front of the house, not the 8-12 m the photos suggest.
# usage: blender -b --python build_aivaras.py -- OUT_DIR   (writes OUT_DIR/aivhouse_raw.glb; make.sh packs it)
# Frame (metres): X along the street side from footprint corner 0 (left, seen from Gintaro g.) to corner 5; Y into the building;
# Z up from the game's mid-slope ground (spec.y0). The road's centreline runs at Y -8.6 (X -7) to -8.25 (X 23), 5.5 m wide.
# Nodes: building; drive (pavers and mulch, draped onto the ground by the game); door (the right gable's door, origin on its hinge).
import bpy, math, os, random, sys
from mathutils import Matrix, Vector
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "pastas"))
from civickit import *

OUT = os.path.abspath(sys.argv[sys.argv.index("--") + 1]); os.makedirs(OUT, exist_ok=True)
W, D, NX, NY = 16.0, 17.5, 2.9, 12.7          # footprint; the notch is X 0..NX, Y NY..D
GZ = grid_ground(list(range(-15, 36, 5)), list(range(-15, 31, 5)), [   # GY - y0 round the plot, rows Y -15..30, columns X -15..35
    [0.96, 0.86, 0.76, 0.67, 0.62, 0.59, 0.56, 0.53, 0.52, 0.52, 0.52], [0.85, 0.75, 0.65, 0.56, 0.49, 0.46, 0.43, 0.42, 0.41, 0.41, 0.42],
    [0.74, 0.64, 0.54, 0.45, 0.35, 0.32, 0.3, 0.29, 0.29, 0.29, 0.31], [0.63, 0.53, 0.43, 0.34, 0.25, 0.18, 0.16, 0.16, 0.16, 0.17, 0.19],
    [0.52, 0.42, 0.32, 0.23, 0.14, 0.05, 0.02, 0.01, 0.02, 0.03, 0.06], [0.4, 0.31, 0.21, 0.12, 0.03, -0.06, -0.14, -0.14, -0.13, -0.11, -0.08],
    [0.29, 0.19, 0.1, 0.01, -0.08, -0.18, -0.26, -0.3, -0.29, -0.26, -0.23], [0.17, 0.08, -0.01, -0.11, -0.2, -0.29, -0.38, -0.46, -0.45, -0.4, -0.31],
    [0.06, -0.04, -0.13, -0.22, -0.31, -0.4, -0.49, -0.58, -0.56, -0.46, -0.37], [-0.06, -0.15, -0.24, -0.34, -0.43, -0.52, -0.56, -0.57, -0.58, -0.52, -0.42]],
    lambda x: x)
FY = lambda x: -3.9 + (x + 6.8) * 0.0119       # street fence, 4.7 m off the road centreline
ZB, ZF = -1.0, 0.45                            # wall foot, floor
ZR, ZE, ZK = 8.4, 3.2, 4.4                     # ridge, street-side wall plate, back wall plate
KF = 0.9                                       # street slope (42 degrees)
YR = (ZR - ZE) / KF                            # ridge line, 5.8 m back from the street wall
KB = (ZR - ZK) / (D - YR)                      # back slope (19 degrees)
top = lambda y: ZR - (YR - y) * KF if y <= YR else ZR - (y - YR) * KB
EF, EB, GO = -0.55, D + 0.55, 0.6              # eave edges, gable overhang
LY0, LY1, LX, LZ0, LZ1 = 6.4, 9.4, 1.3, 3.0, 5.5   # loggia in the left gable
DY0, DY1, DX = 5.15, 6.25, 14.6                # door in the right gable, vestibule back wall
coll = bpy.context.scene.collection
FRONT = Frame((0, 0, 0), (1, 0, 0), (0, -1, 0))
BACK = Frame((0, D, 0), (1, 0, 0), (0, 1, 0))
LEFT = Frame((0, 0, 0), (0, 1, 0), (-1, 0, 0))
RIGHT = Frame((W, 0, 0), (0, 1, 0), (1, 0, 0))
YX = Frame((0, 0, 0), (0, 1, 0), (1, 0, 0))   # prisms drawn in Y-Z, extruded along X
rnd = random.Random(18)


def leaves(cl, ch, scale):
    return lambda nt, col: mix(nt, ramp(nt, noise(nt, scale, 6.0, 0.7), 0.35, 0.68), cl, ch)


def thuja_col(nt, col):
    # emerald, lighter and yellower in patches, darker in the folds
    c = mix(nt, ramp(nt, noise(nt, 0.35, 2.0, 0.5), 0.3, 0.7), (0.33, 0.46, 0.17), (0.45, 0.56, 0.22))
    return mix(nt, ramp(nt, noise(nt, 7, 5.0, 0.7), 0.42, 0.7), mix(nt, 0.55, c, (0.13, 0.2, 0.08)), c)


def tile_rows(nt, col):
    # a darker band at the foot of each tile row (0.33 m), weathering patches
    N, Lk = nt.nodes, nt.links.new
    uv = N.new("ShaderNodeUVMap"); uv.uv_map = "TileUV"; su = N.new("ShaderNodeSeparateXYZ"); Lk(uv.outputs[0], su.inputs[0])
    fr = N.new("ShaderNodeMath"); fr.operation = "FRACT"; m = N.new("ShaderNodeMath"); m.operation = "MULTIPLY"; m.inputs[1].default_value = 1 / 0.33
    Lk(su.outputs["Y"], m.inputs[0]); Lk(m.outputs[0], fr.inputs[0])
    c = mix(nt, ramp(nt, fr.outputs[0], 0.35, 0.0), col, (0.3, 0.13, 0.09))
    return mix(nt, ramp(nt, noise(nt, 0.5, 3.0, 0.6), 0.55, 0.8), c, (0.5, 0.3, 0.24))


def pavers(nt, col):
    N, Lk = nt.nodes, nt.links.new
    uv = N.new("ShaderNodeUVMap"); uv.uv_map = "TileUV"
    b = N.new("ShaderNodeTexBrick"); Lk(uv.outputs[0], b.inputs["Vector"])
    b.inputs["Color1"].default_value = (*L((0.55, 0.3, 0.22)), 1); b.inputs["Color2"].default_value = (*L((0.6, 0.58, 0.55)), 1)
    b.inputs["Mortar"].default_value = (*L((0.36, 0.34, 0.32)), 1); b.inputs["Scale"].default_value = 1.0
    b.inputs["Mortar Size"].default_value = 0.008; b.inputs["Brick Width"].default_value = 0.2; b.inputs["Row Height"].default_value = 0.1
    b.inputs["Bias"].default_value = -0.2; b.offset = 0.5
    return mix(nt, ramp(nt, noise(nt, 1.5, 3.0, 0.6), 0.4, 0.75), b.outputs["Color"], (0.42, 0.36, 0.32), "MULTIPLY")


def solar(nt, col):
    # cells 0.165 m in a thin silver grid
    N, Lk = nt.nodes, nt.links.new
    uv = N.new("ShaderNodeUVMap"); uv.uv_map = "TileUV"; su = N.new("ShaderNodeSeparateXYZ"); Lk(uv.outputs[0], su.inputs[0])
    c = col
    for k in ("X", "Y"):
        p = N.new("ShaderNodeMath"); p.operation = "PINGPONG"; p.inputs[1].default_value = 0.0825; Lk(su.outputs[k], p.inputs[0])
        c = mix(nt, ramp(nt, p.outputs[0], 0.006, 0.0), c, (0.72, 0.74, 0.78))
    return c


mat("brick", (0.29, 0.19, 0.17), "red_brick_03", 1.3, 1.25)
mat("soldier", (0.28, 0.18, 0.16), "red_brick_03", 0.65, 1.25, rot=math.pi / 2)
mat("plinth", (0.6, 0.27, 0.19), "red_brick_03", 1.3, 1.0)
mat("rbrick", (0.6, 0.27, 0.19), "red_brick_03", 1.0, 1.0)
mat("roof", (0.55, 0.25, 0.16), "roof_tiles", 4.5, 0.6, extra=tile_rows)
mat("ridge", (0.46, 0.2, 0.13))
mat("timber", (0.36, 0.22, 0.13), "brown_planks_05", 1.0, 0.5)
mat("wood", (0.38, 0.23, 0.13), "brown_planks_05", 0.8, 0.5, rot=math.pi / 2)
mat("planks", (0.62, 0.45, 0.3), "brown_planks_05", 1.2, 0.7)
mat("gutter", (0.33, 0.21, 0.14))
mat("wframe", (0.33, 0.2, 0.12))
mat("sill", (0.3, 0.29, 0.28))
mat("glass", (0.3, 0.36, 0.42))
mat("glassg", (0.3, 0.36, 0.42))
mat("blind", (0.9, 0.9, 0.88))
mat("blindg", (0.68, 0.68, 0.67))
mat("door", (0.35, 0.21, 0.12), "brown_planks_05", 0.8, 0.6, rot=math.pi / 2)
mat("render", (0.55, 0.45, 0.36), "plaster_grey_04", 2.0, 0.2)
mat("floor", (0.3, 0.28, 0.27))
mat("step", (0.6, 0.59, 0.57), "concrete_wall_008", 1.0, 0.5)
mat("metal", (0.45, 0.46, 0.47))
mat("dark", (0.2, 0.19, 0.19))
mat("plate", (0.9, 0.9, 0.88))
mat("black", (0.06, 0.06, 0.07))
mat("fence", (0.07, 0.11, 0.08))
mat("fpost", (0.32, 0.21, 0.13))
mat("thuja", (1, 1, 1), extra=thuja_col)
mat("spruce", (0.1, 0.2, 0.1), extra=leaves((0.07, 0.16, 0.08), (0.17, 0.3, 0.14), 3))
mat("bspruce", (0.38, 0.5, 0.52), extra=leaves((0.3, 0.42, 0.45), (0.5, 0.6, 0.62), 3))
mat("bark", (0.3, 0.22, 0.16))
mat("solar", (0.1, 0.13, 0.22), extra=solar)
mat("pavers", (1, 1, 1), extra=pavers)
mat("mulch", (0.27, 0.17, 0.1), extra=leaves((0.2, 0.12, 0.07), (0.34, 0.22, 0.13), 9))


def sweep(st, m, obj):
    """closed solid through cross-sections st (lists of 3D points, all the same length)"""
    A = acc(m, obj); n = len(st[0]); A.face(st[0][::-1]); A.face(st[-1])
    for a, b in zip(st, st[1:]):
        for i in range(n):
            j = (i + 1) % n; A.face((a[i], a[j], b[j], b[i]))


def ring(x, y, z, r, k=8, j=0.0):
    return [(x + r * (1 + j * (rnd.random() * 2 - 1)) * math.cos(i * 2 * math.pi / k),
             y + r * (1 + j * (rnd.random() * 2 - 1)) * math.sin(i * 2 * math.pi / k), z) for i in range(k)]


def win(F, u0, u1, z0, z1, nu, nz, glass="glass", blind=0.45):
    """brown frame, glass with a blind drawn down `blind` of the way, panes, grey sill, a soldier course of brick over it"""
    box(F, u0 - 0.08, u1 + 0.08, -0.02, 0.05, z0 - 0.08, z1 + 0.08, "wframe")
    face(F, u0, u1, z0, z1, 0.052, glass, "q_" + glass)
    if blind: face(F, u0, u1, z1 - (z1 - z0) * blind, z1, 0.054, "blind" if glass == "glass" else "blindg", "q_blind")
    for i in range(1, nu):
        u = u0 + (u1 - u0) * i / nu; face(F, u - 0.03, u + 0.03, z0, z1, 0.057, "wframe", "q_wframe")
    for i in range(1, nz):
        z = z0 + (z1 - z0) * i / nz; face(F, u0, u1, z - 0.03, z + 0.03, 0.058, "wframe", "q_wframe")
    box(F, u0 - 0.12, u1 + 0.12, -0.02, 0.14, z0 - 0.14, z0 - 0.08, "sill")
    box(F, u0 - 0.14, u1 + 0.14, -0.01, 0.025, z1 + 0.09, z1 + 0.33, "soldier")


# ---------------- house: brick walls up into both gables (the left one holds the loggia, the right one the door) ----------------
def gp(y0, y1, z0=ZB):
    p = [(y0, z0), (y1, z0), (y1, top(y1) - 0.22)]
    if y0 < YR < y1: p.append((YR, ZR - 0.25))
    return p + [(y0, top(y0) - 0.22)]
prism(YX, gp(0, LY0), 0, LX, "brick", "wallL1")
prism(YX, gp(LY1, NY), 0, LX, "brick", "wallL2")
box(WORLD, 0, LX, LY0, LY1, ZB, LZ0, "brick", "wallL3")
prism(YX, [(LY0, LZ1), (LY1, LZ1), (LY1, top(LY1) - 0.22), (LY0, top(LY0) - 0.22)], 0, LX, "brick", "wallL4")
prism(YX, gp(0, NY), LX, NX, "brick", "wallM1")
prism(YX, gp(0, D), NX, DX, "brick", "wall")
prism(YX, gp(0, DY0), DX, W, "brick", "wallR1")
prism(YX, gp(DY1, D), DX, W, "brick", "wallR2")
prism(YX, gp(DY0, DY1, ZF + 2.15), DX, W, "brick", "wallR3")
box(WORLD, DX, W - 0.1, DY0, DY1, ZB, ZF, "floor", "vest")
for F, a, b in ((FRONT, -0.03, W + 0.03), (BACK, NX - 0.03, W + 0.03), (Frame((0, NY, 0), (1, 0, 0), (0, 1, 0)), -0.03, NX),
                (Frame((NX, 0, 0), (0, 1, 0), (-1, 0, 0)), NY, D), (LEFT, -0.03, NY + 0.03), (RIGHT, -0.03, DY0), (RIGHT, DY1, D + 0.03)):
    box(F, a, b, -0.01, 0.03, ZB, ZF + 0.1, "plinth")
# roof: tiles over a stained timber layer that shows as soffits and fascias; deep bargeboards on both gables; the left overhang
# carries on over the notch as a porch roof on a post
def slope(y0, y1, d0, d1):
    p = [(y0, top(y0) - d0), (YR, ZR - d0), (y1, top(y1) - d0), (y1, top(y1) - d1), (YR, ZR - d1)]
    return p + [(y0, top(y0) - d1)]
prism(YX, slope(EF, EB, 0, 0.07), -GO, W + GO, "roof", "roof")
prism(YX, slope(EF, EB, 0.07, 0.28), -GO, W + GO, "timber", "rooftim")
for d0, d1 in ((-GO - 0.06, -GO), (W + GO, W + GO + 0.06)):
    prism(YX, slope(EF - 0.06, EB + 0.06, -0.03, 0.45), d0, d1, "timber", "barge")
box(WORLD, -GO, W + GO, YR - 0.13, YR + 0.13, ZR - 0.06, ZR + 0.07, "ridge", "ridge")
box(WORLD, 0.05, 0.25, D - 0.2, D, GZ(0.15, D - 0.1) - 0.2, top(D - 0.1) - 0.3, "wood", "post")
for x0, y0, z1 in ((4.2, YR + 0.5, 9.3), (11.6, YR + 0.4, 9.2)):        # chimneys
    box(WORLD, x0, x0 + 0.62, y0, y0 + 0.62, 6.5, z1, "rbrick", "chim")
    box(WORLD, x0 - 0.06, x0 + 0.68, y0 - 0.06, y0 + 0.68, z1, z1 + 0.07, "step", "chimcap")
# skylights and the snow-guard rail on the street slope
up = Vector((0, 1, KF)).normalized(); nrm = Vector((0, -KF, 1)).normalized()
for x in (4.4, 10.8):
    y = 2.4; S = Frame((x, y, top(y) + 0.01), (1, 0, 0), nrm, up)
    box(S, -0.05, 0.85, 0.0, 0.1, -0.05, 1.25, "dark", "skyl")
    face(S, 0.03, 0.77, 0.03, 1.17, 0.101, "glass", "q_glass")
ys = EF + 0.75
for dz in (0.1, 0.2):
    box(WORLD, -GO + 0.2, W + GO - 0.2, ys - 0.02, ys + 0.02, top(ys) + dz, top(ys) + dz + 0.03, "metal", "snow")
for i in range(14):
    x = -GO + 0.4 + i * (W + 2 * GO - 0.8) / 13
    box(WORLD, x - 0.02, x + 0.02, ys - 0.02, ys + 0.02, top(ys) - 0.02, top(ys) + 0.24, "metal", "snowb")
# gutters and downpipes (one by the right gable's street corner, next to the number)
for y0, y1, ye in ((EF - 0.12, EF, EF), (EB, EB + 0.12, EB)):
    box(WORLD, -GO, W + GO, y0, y1, top(ye) - 0.42, top(ye) - 0.29, "gutter")
for x, y in ((0.25, -0.13), (W - 0.25, -0.13), (NX + 0.25, D + 0.05), (W - 0.25, D + 0.05)):
    box(WORLD, x - 0.04, x + 0.04, y, y + 0.08, GZ(x, y), top(EF if y < 0 else EB) - 0.32, "gutter")

# street side: one storey of brick under the big roof, two large windows
for k, u in enumerate((3.3, 10.2)):
    win(FRONT, u, u + 2.3, 0.85, 2.4, 3, 1, "glassg" if k else "glass", blind=0.35)
# left gable: ground-floor window, loggia (slatted railing, door and window behind, brick pilaster), the small window high up
win(LEFT, 7.0, 8.4, 0.95, 2.35, 2, 1)
win(LEFT, 10.3, 11.4, 0.95, 2.35, 1, 1, "glassg")
win(LEFT, 4.95, 5.55, 6.4, 7.05, 1, 1, blind=0)
LB = Frame((LX, 0, 0), (0, 1, 0), (-1, 0, 0))
win(LB, 6.7, 7.7, 3.9, 5.05, 1, 1, "glassg", blind=0.3)
box(LB, 8.0, 8.9, -0.02, 0.05, LZ0 + 0.02, 5.1, "door", "ldoor")
box(LB, 7.92, 8.98, -0.03, 0.02, LZ0, 5.18, "wframe", "ldoorf")
box(WORLD, -0.12, 0.0, LY1, LY1 + 0.45, LZ0 - 0.1, LZ1 + 0.2, "brick", "pilaster")
box(WORLD, -0.06, LX, LY0, LY1, LZ0 - 0.1, LZ0, "step", "lslab")
box(WORLD, -0.04, 0.06, LY0, LY1, 4.0, 4.08, "wood", "rail")
box(WORLD, -0.02, 0.04, LY0, LY1, LZ0 + 0.04, LZ0 + 0.1, "wood", "rail")
n = round((LY1 - LY0) / 0.11)
for i in range(n):
    y = LY0 + 0.03 + i * (LY1 - LY0 - 0.06) / (n - 1)
    box(WORLD, -0.01, 0.02, y - 0.035, y + 0.035, LZ0 + 0.1, 4.0, "wood", "slats")
# low rendered annex with a flat roof at the left gable's street end
AX, AY0, AY1, AZ = -2.6, 0.4, 4.2, 2.75
box(WORLD, AX, 0, AY0, AY1, ZB, AZ, "render", "anx")
box(WORLD, AX - 0.15, 0, AY0 - 0.15, AY1 + 0.15, AZ, AZ + 0.16, "dark", "anxroof")
for F, a, b in ((Frame((AX - 0.15, 0, 0), (0, 1, 0), (-1, 0, 0)), AY0 - 0.16, AY1 + 0.16), (Frame((0, AY0 - 0.15, 0), (1, 0, 0), (0, -1, 0)), AX - 0.16, 0),
                (Frame((0, AY1 + 0.15, 0), (1, 0, 0), (0, 1, 0)), AX - 0.16, 0)):
    box(F, a, b, 0, 0.03, AZ - 0.05, AZ + 0.2, "timber", "fascia")
for F, a, b in ((Frame((AX, 0, 0), (0, 1, 0), (-1, 0, 0)), AY0 - 0.03, AY1 + 0.03), (Frame((0, AY0, 0), (1, 0, 0), (0, -1, 0)), AX - 0.03, 0),
                (Frame((0, AY1, 0), (1, 0, 0), (0, 1, 0)), AX - 0.03, 0)):
    box(F, a, b, -0.01, 0.03, ZB, ZF, "plinth")
win(Frame((AX, 0, 0), (0, 1, 0), (-1, 0, 0)), 1.6, 3.0, 1.0, 2.0, 2, 1, blind=0.5)
# right gable, along the drive: a window, the door (vestibule behind it), upper and attic windows, the number by the street corner
win(RIGHT, 2.0, 3.4, 0.95, 2.35, 2, 1)
win(RIGHT, 3.3, 4.5, 3.5, 4.75, 1, 1, "glassg")
win(RIGHT, 9.0, 10.2, 3.4, 4.5, 1, 1)
win(RIGHT, 5.4, 6.0, 6.5, 7.15, 1, 1, blind=0)
for a, b in ((DY0 - 0.08, DY0), (DY1, DY1 + 0.08)):
    box(RIGHT, a, b, -0.02, 0.05, ZF, ZF + 2.23, "wframe", "dframe")
box(RIGHT, DY0 - 0.08, DY1 + 0.08, -0.02, 0.05, ZF + 2.15, ZF + 2.23, "wframe", "dframe")
box(RIGHT, DY0 - 0.25, DY1 + 0.25, -0.02, 0.025, ZF + 2.32, ZF + 2.56, "soldier")
box(WORLD, W, W + 0.8, DY0 - 0.3, DY1 + 0.3, GZ(W + 0.4, 5.7) - 0.3, ZF - 0.01, "step", "step")
box(RIGHT, 0.55, 1.2, -0.01, 0.02, 1.9, 2.3, "plate", "plate")
num = text("18", (W + 0.035, 0.875, 1.99), 0.33, 0.01, "black", "num", rot=(math.pi / 2, 0, math.pi / 2), bold=0.02)
# the door leaf: its own node, origin on the hinge (the back edge, at the bottom); see aivhouse.js for the swing
box(WORLD, W - 0.18, W - 0.12, DY0 + 0.02, DY1 - 0.02, ZF + 0.01, ZF + 2.13, "door", "door")
box(WORLD, W - 0.12, W - 0.07, DY0 + 0.12, DY0 + 0.22, ZF + 1.0, ZF + 1.04, "metal", "door")
box(WORLD, W - 0.12, W - 0.11, DY0 + 0.25, DY1 - 0.25, ZF + 1.35, ZF + 1.9, "glassg", "door")
HINGE = Vector((W - 0.15, DY1 - 0.02, ZF))
# back
for k, (u0, u1) in enumerate(((5.0, 6.4), (8.8, 10.2), (12.6, 14.0))):
    win(BACK, u0, u1, 0.95, 2.35, 2, 1, "glassg" if k == 1 else "glass")

# ---------------- carport and shed at the end of the drive: light-brown horizontal planks, flat roof ----------------
CX0, CX1, CY0, CY1, SY, CZ = 16.6, 22.2, 8.0, 14.5, 11.5, 2.55
for x in (CX0, CX1):
    for y in (CY0, 9.8):
        box(WORLD, x - 0.07, x + 0.07, y - 0.07, y + 0.07, GZ(x, y) - 0.2, CZ, "wood", "cpost")
    box(WORLD, x - 0.08, x + 0.08, CY0 - 0.3, CY1, CZ - 0.2, CZ, "wood", "cbeam")
box(WORLD, CX0 - 0.3, CX1 + 0.3, CY0 - 0.45, CY1 + 0.3, CZ, CZ + 0.12, "dark", "croof")
for F, a, b in ((Frame((0, CY0 - 0.45, 0), (1, 0, 0), (0, -1, 0)), CX0 - 0.31, CX1 + 0.31), (Frame((CX0 - 0.3, 0, 0), (0, 1, 0), (-1, 0, 0)), CY0 - 0.46, CY1 + 0.31),
                (Frame((CX1 + 0.3, 0, 0), (0, 1, 0), (1, 0, 0)), CY0 - 0.46, CY1 + 0.31)):
    box(F, a, b, 0, 0.03, CZ - 0.06, CZ + 0.2, "planks", "cfascia")
box(WORLD, CX0 - 0.07, CX1 + 0.07, SY, CY1, GZ(19.4, 13) - 0.2, CZ, "planks", "shed")
box(Frame((0, SY, 0), (1, 0, 0), (0, -1, 0)), 18.7, 20.1, -0.01, 0.03, GZ(19.4, SY) + 0.02, 2.1, "door", "sdoor")

# ---------------- plot front on Gintaro g.: mesh fence on brown posts, mulch strip, thujas touching; the drive at the right end ----------------
GL, GR, FX0, FX1 = 16.8, 21.4, -6.8, 23.0       # gate posts, fence ends
POSTS = [[FX0, -4.43, -2.06, 0.31, 2.68, 5.05, 7.42, 9.79, 12.16, 14.48, GL], [GR, FX1]]
for row in POSTS:
    for x in row:
        g, y = GZ(x, FY(x)), FY(x); s = 0.08 if x in (GL, GR) else 0.04
        box(WORLD, x - s, x + s, y - s, y + s, g - 0.3, g + (1.5 if s > 0.05 else 1.42), "wood" if s > 0.05 else "fpost", "gpost" if s > 0.05 else "fpost")
        if s > 0.05: box(WORLD, x - s - 0.02, x + s + 0.02, y - s - 0.02, y + s + 0.02, g + 1.5, g + 1.55, "wood", "gpost")
    for a, b in zip(row, row[1:]):
        a, b = a + 0.06, b - 0.06; g = GZ((a + b) / 2, FY((a + b) / 2))
        for z, d in ((0.06, 0), (0.45, 0.03), (0.9, 0.03), (1.3, 0)):
            beam((a, FY(a) - d, g + z), (b, FY(b) - d, g + z), 0.014, 0.012, "fence", obj="fence")
        n = round((b - a) / 0.2)
        for i in range(n + 1):
            x = a + (b - a) * i / n; y = FY(x)
            box(WORLD, x - 0.005, x + 0.005, y - 0.005, y + 0.005, g + 0.05, g + 1.32, "fence", "fence")
# thujas: tall narrow cones with uneven outlines, each a little different in height, width and stance
x = FX0 + 0.45
while x < GL - 0.9:
    w = rnd.uniform(0.44, 0.58); h = rnd.uniform(3.4, 4.9); cx = x + rnd.uniform(-0.06, 0.06); cy = FY(x) + 0.95 + rnd.uniform(-0.1, 0.1); g = GZ(cx, cy)
    prof = [(-0.2, 0.35), (0.06, 0.8), (0.18, 0.97), (0.32, 1.0), (0.46, 0.92), (0.6, 0.8), (0.72, 0.64), (0.83, 0.46), (0.92, 0.27), (1.0, 0.04)]
    sweep([ring(cx, cy, g + (f * h if f > 0 else f), w * k, 10, 0.0 if f <= 0.12 or f == 1.0 else 0.17) for f, k in prof], "thuja", "thuja")
    x += w * 1.7
# Norway spruces behind the thujas at the left end and beside the drive, a blue spruce by the annex
for x, y, h, r, m in ((-5.2, 8.0, 12.5, 2.1, "spruce"), (25.0, 5.0, 11.0, 2.0, "spruce"), (-4.7, -0.6, 6.5, 1.3, "bspruce")):
    g = GZ(x, y); sweep([ring(x, y, g + z, 0.16 + h * 0.008, 6) for z in (-0.2, h * 0.9)], "bark", "trunk")
    k = 7
    for t in range(k):
        zb = 0.9 + t * (h - 1.2) / k; rr = r * (1 - t / (k + 1.5))
        sweep([ring(x, y, g + zb, rr, 9, 0.12), ring(x, y, g + zb + 0.45, rr * 0.75, 9, 0.12), ring(x, y, g + zb + (h - 1.2) / k * 1.7, 0.05, 9)], m, m)
# ground-mounted solar array behind the carport: two rows of five panels, 30 degrees, facing the road
SX0, SX1, SYF = 22.9, 28.9, 16.0
for x in (SX0 + 0.2, (SX0 + SX1) / 2, SX1 - 0.2):
    for y, z in ((SYF + 0.1, 0.55), (SYF + 1.75, 1.5)):
        box(WORLD, x - 0.03, x + 0.03, y - 0.03, y + 0.03, GZ(x, y) - 0.3, GZ(x, y) + z, "metal", "sframe")
    beam((x, SYF - 0.05, GZ(x, SYF) + 0.55), (x, SYF + 1.95, GZ(x, SYF) + 0.55 + 2.0 * math.tan(math.radians(30))), 0.05, 0.04, "metal", obj="sframe")
g = GZ((SX0 + SX1) / 2, SYF + 1); tl = math.tan(math.radians(30)); s30, c30 = math.sin(math.radians(30)), math.cos(math.radians(30))
for j in range(2):
    for i in range(5):
        x0 = SX0 + i * (SX1 - SX0) / 5 + 0.02; x1 = x0 + (SX1 - SX0) / 5 - 0.04; y0 = SYF + j * 0.99
        P = Frame((0, y0, g + 0.6 + j * 0.99 * tl), (1, 0, 0), (0, -s30, c30), (0, c30, s30))
        box(P, x0, x1, -0.04, 0.0, 0, 1.12, "metal", "spanel")
        face(P, x0 + 0.02, x1 - 0.02, 0.02, 1.1, 0.002, "solar", "q_solar")

# ---------------- drive: pavers from the road edge between the gate posts, past the right gable into the carport; mulch under the thujas ----------------
P = Acc()
def cells(quad, nu, nv, m):
    P.cur = m; (a, b, c, d) = quad
    lerp = lambda p, q, t: (p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t)
    for i in range(nu):
        for j in range(nv):
            pts = [lerp(lerp(a, b, (i + di) / nu), lerp(d, c, (i + di) / nu), (j + dj) / nv) for di, dj in ((0, 0), (1, 0), (1, 1), (0, 1))]
            P.face([(x, y, GZ(x, y) + 0.02) for x, y in pts])
cells([(GL - 0.1, -5.6), (GR + 0.1, -5.6), (GR + 0.1, -0.6), (GL - 0.1, -0.6)], 5, 5, "pavers")
cells([(W, -0.6), (CX1 + 0.1, -0.6), (CX1 + 0.1, SY), (W, SY)], 6, 12, "pavers")
cells([(FX0, FY(FX0) + 0.12), (GL - 0.15, FY(GL - 0.15) + 0.12), (GL - 0.15, FY(GL - 0.15) + 1.6), (FX0, FY(FX0) + 1.6)], 16, 1, "mulch")
OBJ_ACC["drive"] = (P, "pavers")

# ---------------- objects, atlas, export ----------------
objs = [make("h_" + m, A, m, coll) for m, A in ACC.items()]
objs += [make(n, A, m, coll, closed=n != "drive" and not n.startswith("q_")) for n, (A, m) in OBJ_ACC.items()]
objs.append(num)
door = bpy.data.objects["door"]; door.data.transform(Matrix.Translation(-HINGE)); door.location = HINGE
DENSE = {**{k: 1.0 for k in ("wallL1", "wallL2", "wallL3", "wallL4", "wallM1", "wall", "wallR1", "wallR2", "wallR3")},
         "roof": 0.75, "rooftim": 0.3, "barge": 0.3, "h_wframe": 1.3, "q_wframe": 1.5, "q_glass": 0.9, "q_glassg": 0.9, "q_blind": 0.9,
         "h_soldier": 1.2, "h_sill": 1.2, "slats": 1.4, "rail": 1.4, "pilaster": 0.8, "ldoor": 1.4, "door": 1.6, "dframe": 1.4,
         "plate": 3.0, "num": 3.0, "anx": 0.6, "anxroof": 0.3, "fascia": 1.0, "fence": 0.01, "fpost": 0.3, "gpost": 1.2,
         "thuja": 0.4, "spruce": 0.1, "bspruce": 0.12, "trunk": 0.3, "drive": 1.0, "q_solar": 0.8, "spanel": 0.4, "sframe": 0.4,
         "chim": 1.0, "skyl": 1.2, "snow": 0.8, "snowb": 0.8, "h_gutter": 1.0, "cpost": 0.8, "cbeam": 0.8, "croof": 0.3,
         "cfascia": 1.0, "shed": 0.6, "sdoor": 0.8, "h_plinth": 0.7, "vest": 0.3, "post": 0.8}
GLOW = {"q_glassg": "atlas_glow"}
S = 60
bake_export(objs, OUT, "aivhouse_raw.glb", DENSE, [(x, y, GZ(x, y) - 0.03) for x, y in ((-S, -S), (S, -S), (S, S), (-S, S))],
            GLOW, ao_dist=0.8, keep=("drive", "door"), tag="aivhouse", margin=0.006)
print("aivhouse done", OUT)
