# Gvidas's house, Jurbarko g. 26 (game building c1853, OSM way 187255516), facing Žvyryno g., from the owner's street photo on the
# footprint and the page's LiDAR summary (top 8.7 m, median 4.8 m). The photo decides the looks, the footprint the sizes.
# usage: blender -b --python build_zvyryno2.py -- OUT_DIR   (writes OUT_DIR/gvhouse_raw.glb; make.sh packs it)
# Frame (metres): X along the street front from footprint corner 5 (the south-east front corner, on the left seen from the road)
# towards corner 4, Y into the building, Z up from the game's mid-slope ground (spec.y0). The footprint is all right angles in this
# frame: two-storey main block X 0..10.9 (front 10.5 m deep), the entrance notch X 10.9..12.9 (3.3 m deep), a clad box X 12.9..19.7
# on the front line, the single-storey braced wing X 19.7..29.7 set 3.65 m back, and single-storey flat-roofed parts behind.
import bpy, math, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "pastas"))
from civickit import *

OUT = os.path.abspath(sys.argv[sys.argv.index("--") + 1]); os.makedirs(OUT, exist_ok=True)
US, NS = list(range(-15, 46, 5)), list(range(-25, 41, 5))
ROWS = [[1.71, 1.59, 1.5, 1.4, 1.3, 1.2, 1.1, 1, 0.9, 0.8, 0.69, 0.59, 0.49],
        [1.59, 1.47, 1.36, 1.25, 1.15, 1.05, 0.96, 0.86, 0.75, 0.65, 0.55, 0.44, 0.36],
        [1.47, 1.35, 1.23, 1.12, 1.01, 0.91, 0.81, 0.71, 0.61, 0.51, 0.4, 0.31, 0.22],
        [1.34, 1.22, 1.1, 0.99, 0.88, 0.77, 0.66, 0.56, 0.46, 0.36, 0.26, 0.17, 0.09],
        [1.22, 1.09, 0.97, 0.86, 0.74, 0.63, 0.52, 0.42, 0.32, 0.22, 0.13, 0.04, -0.05],
        [1.09, 0.96, 0.84, 0.72, 0.6, 0.49, 0.38, 0.28, 0.17, 0.07, -0.01, -0.09, -0.18],
        [0.95, 0.82, 0.7, 0.58, 0.46, 0.35, 0.24, 0.13, 0.02, -0.06, -0.15, -0.23, -0.31],
        [0.81, 0.69, 0.56, 0.44, 0.32, 0.2, 0.09, -0.02, -0.12, -0.2, -0.28, -0.36, -0.45],
        [0.67, 0.54, 0.41, 0.29, 0.17, 0.05, -0.07, -0.18, -0.26, -0.34, -0.41, -0.5, -0.58],
        [0.53, 0.4, 0.27, 0.14, 0.02, -0.1, -0.22, -0.32, -0.39, -0.47, -0.55, -0.63, -0.71],
        [0.38, 0.25, 0.12, -0.01, -0.14, -0.26, -0.38, -0.45, -0.52, -0.6, -0.67, -0.75, -0.83],
        [0.23, 0.1, -0.04, -0.17, -0.3, -0.42, -0.52, -0.58, -0.65, -0.73, -0.8, -0.88, -0.96],
        [0.08, -0.06, -0.19, -0.33, -0.46, -0.58, -0.65, -0.71, -0.78, -0.85, -0.93, -1, -1.08],
        [-0.08, -0.22, -0.35, -0.49, -0.62, -0.71, -0.77, -0.84, -0.91, -0.98, -1.05, -1.12, -1.2]]
GZ = grid_ground(US, NS, ROWS, lambda x: x)          # GY - y0, sampled every 5 m round the plot (tools/q.mjs)
HC = lambda x: -12.65 - 0.0896 * (x - 0.6)          # street hedge centre line (the street file's hedge, which this one replaces)
ZB, ZF = -1.8, 0.95                                   # wall bottom; floor, over the front ground (+0.7 at the corner)
MX, MD = 10.87, 10.5                                  # two-storey main block X 0..MX, Y 0..MD
ZE = ZF + 5.6                                         # its wall top
NX1, BX1 = 12.9, 19.68                                # notch X MX..NX1; clad box X NX1..BX1
WY, WY1, WX1 = 3.65, 17.63, 29.7                      # wing front and back, its north-west end
ZT = ZF + 2.65                                        # flat roofs of the single-storey parts
T17 = math.tan(math.radians(17))
FY, FY2, FXR = -1.6, 2.2, 20.0                       # fence: in front of the main block and box, then in front of the wing from X FXR
coll = bpy.context.scene.collection
FRONT = Frame((0, 0, 0), (1, 0, 0), (0, -1, 0))
WFRONT = Frame((0, WY, 0), (1, 0, 0), (0, -1, 0))
LEFT = Frame((0, 0, 0), (0, 1, 0), (-1, 0, 0))
XY = Frame((0, 0, 0), (1, 0, 0), (0, 1, 0))   # prisms drawn in X-Z, extruded along Y
YX = Frame((0, 0, 0), (0, 1, 0), (1, 0, 0))   # prisms drawn in Y-Z, extruded along X


def seams(nt, col):
    # standing seams every 0.5 m down the slope
    N, Lk = nt.nodes, nt.links.new
    uv = N.new("ShaderNodeUVMap"); uv.uv_map = "TileUV"; su = N.new("ShaderNodeSeparateXYZ"); Lk(uv.outputs[0], su.inputs[0])
    fr = N.new("ShaderNodeMath"); fr.operation = "PINGPONG"; fr.inputs[1].default_value = 0.25; Lk(su.outputs["X"], fr.inputs[0])
    c = mix(nt, ramp(nt, fr.outputs[0], 0.03, 0.012), col, (0.42, 0.43, 0.44))
    c = mix(nt, ramp(nt, fr.outputs[0], 0.06, 0.035), c, (0.74, 0.75, 0.76))
    return mix(nt, ramp(nt, noise(nt, 0.6, 3.0, 0.6), 0.5, 0.8), c, (0.9, 0.9, 0.9), "MULTIPLY")


def leaves(cl, ch, scale):
    return lambda nt, col: mix(nt, ramp(nt, noise(nt, scale, 6.0, 0.7), 0.35, 0.68), cl, ch)


def hedge_extra(nt, col):
    # trimmed top and the leaf tips turn reddish
    c = leaves((0.13, 0.27, 0.08), (0.3, 0.47, 0.16), 6)(nt, col)
    g = nt.nodes.new("ShaderNodeNewGeometry"); sp = nt.nodes.new("ShaderNodeSeparateXYZ"); nt.links.new(g.outputs["Normal"], sp.inputs[0])
    c = mix(nt, ramp(nt, sp.outputs["Z"], 0.5, 0.95), c, mix(nt, 0.4, c, (0.45, 0.24, 0.15)))
    return mix(nt, ramp(nt, noise(nt, 14, 4.0, 0.6), 0.6, 0.72), c, mix(nt, 0.35, c, (0.5, 0.25, 0.15)))


mat("render", (0.91, 0.9, 0.88), "plaster_grey_04", 2.0, 0.1)
mat("plinth", (0.6, 0.6, 0.59), "concrete_wall_006", 1.5, 0.4)
mat("roof", (0.6, 0.62, 0.63), extra=seams)
mat("flat", (0.8, 0.81, 0.8), "rough_concrete", 2.0, 0.3)
mat("gutter", (0.66, 0.67, 0.68))
mat("wframe", (0.42, 0.27, 0.16))
mat("sill", (0.7, 0.7, 0.69))
mat("glass", (0.36, 0.43, 0.5))
mat("glassg", (0.36, 0.43, 0.5))
mat("brace", (0.93, 0.92, 0.89), "concrete_wall_006", 1.5, 0.15)
mat("clad", (0.55, 0.57, 0.59), "box_profile_metal_sheet", 1.0, 0.6)
mat("band", (0.86, 0.87, 0.87))
mat("door", (0.27, 0.17, 0.1), "brown_planks_05", 0.8, 0.5, rot=math.pi / 2)
mat("canopy", (0.6, 0.62, 0.63))
mat("fascia", (0.1, 0.3, 0.62))
mat("step", (0.62, 0.61, 0.59), "concrete_wall_008", 1.0, 0.5)
mat("metal", (0.5, 0.51, 0.52))
mat("fence", (0.06, 0.06, 0.07))
mat("pillar", (0.4, 0.44, 0.49), "concrete_wall_008", 0.8, 0.8)
mat("stone", (0.55, 0.55, 0.53), "concrete_wall_008", 0.8, 0.9)
mat("hedge", (1, 1, 1), extra=hedge_extra)
mat("thuja", (0.14, 0.27, 0.12), extra=leaves((0.08, 0.19, 0.08), (0.2, 0.36, 0.15), 5))
mat("white", (0.93, 0.93, 0.92))
mat("black", (0.08, 0.08, 0.09))
mat("orange", (0.92, 0.42, 0.1))
mat("wpanel", (0.92, 0.92, 0.9), "brown_planks_05", 0.6, 0.25, rot=math.pi / 2)


def hip(x0, x1, y0, y1, zr, m, obj, zb, ze):
    """hip roof solid over a rectangle: flat underside zb, eave edge to ze, ridge zr along the longer side"""
    e = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    A = acc(m, obj); B = [(x, y, zb) for x, y in e]; E = [(x, y, ze) for x, y in e]
    if x1 - x0 >= y1 - y0:
        h = (y1 - y0) / 2; r0, r1 = (x0 + h, y0 + h, zr), (x1 - h, y0 + h, zr)
        tops = ((E[0], E[1], r1, r0), (E[2], E[3], r0, r1), (E[3], E[0], r0), (E[1], E[2], r1))
    else:
        h = (x1 - x0) / 2; r0, r1 = (x0 + h, y0 + h, zr), (x0 + h, y1 - h, zr)
        tops = ((E[0], E[1], r0), (E[1], E[2], r1, r0), (E[2], E[3], r1), (E[3], E[0], r0, r1))
    A.face(B[::-1])
    for i in range(4):
        j = (i + 1) % 4; A.face((B[i], B[j], E[j], E[i]))
    for t in tops: A.face(t)


def sweep(st, m, obj):
    """closed solid through cross-sections st (lists of 3D points, all the same length)"""
    A = acc(m, obj); n = len(st[0]); A.face(st[0][::-1]); A.face(st[-1])
    for a, b in zip(st, st[1:]):
        for i in range(n):
            j = (i + 1) % n; A.face((a[i], a[j], b[j], b[i]))


def ring(x, y, z, r, k=8, j=0.0):
    return [(x + r * (1 + j * math.sin(i * 2.1 + z * 5)) * math.cos(i * 2 * math.pi / k),
             y + r * (1 + j * math.sin(i * 2.1 + z * 5)) * math.sin(i * 2 * math.pi / k), z) for i in range(k)]


def octo(x, y, r, z0, z1, m, obj):
    sweep([ring(x, y, z0, r), ring(x, y, z1, r)], m, obj)


def win(F, u0, u1, z0, z1, nu, nz, glass="glass"):
    """window: brown frame (0.08 rim), blue-grey glass, nu x nz panes, sill"""
    box(F, u0 - 0.08, u1 + 0.08, -0.02, 0.05, z0 - 0.08, z1 + 0.08, "wframe")
    face(F, u0, u1, z0, z1, 0.052, glass, "q_" + glass)
    for i in range(1, nu):
        u = u0 + (u1 - u0) * i / nu; face(F, u - 0.025, u + 0.025, z0, z1, 0.056, "wframe", "q_wframe")
    for i in range(1, nz):
        z = z0 + (z1 - z0) * i / nz; face(F, u0, u1, z - 0.025, z + 0.025, 0.057, "wframe", "q_wframe")
    box(F, u0 - 0.12, u1 + 0.12, -0.02, 0.16, z0 - 0.14, z0 - 0.08, "sill")


# ---------------- main block: two storeys, hip roof (LiDAR top 8.7 m), front bay with a small gable ----------------
box(WORLD, 0, MX, 0, MD, ZB, ZE, "render", "mainw")
for F, a, b in ((FRONT, -0.01, MX), (LEFT, -0.01, MD)):
    box(F, a, b, -0.02, 0.04, ZB, ZF + 0.1, "plinth")
hip(-0.4, MX + 0.4, -0.4, MD + 0.4, ZE + 2.6, "roof", "mroof", ZE - 0.14, ZE)
BX0, BXB, BD = 2.0, 5.2, 0.35
prism(XY, [(BX0, ZB), (BXB, ZB), (BXB, ZE), ((BX0 + BXB) / 2, ZE + 1.1), (BX0, ZE)], -BD, 0.2, "render", "bay")
prism(XY, [(BX0 - 0.2, ZE - 0.08), ((BX0 + BXB) / 2, ZE + 1.11), (BXB + 0.2, ZE - 0.08), (BXB + 0.2, ZE + 0.05), ((BX0 + BXB) / 2, ZE + 1.24),
           (BX0 - 0.2, ZE + 0.05)], -BD - 0.3, 2.6, "roof", "bayroof")
BAY = Frame((0, -BD, 0), (1, 0, 0), (0, -1, 0))
box(BAY, BX0 - 0.01, BXB + 0.01, -0.02, 0.04, ZB, ZF + 0.1, "plinth")
win(BAY, 2.55, 4.65, ZF + 0.9, ZF + 2.4, 3, 2, "glassg")
win(BAY, 2.55, 4.65, ZF + 3.6, ZF + 5.1, 3, 2)
win(FRONT, 6.4, 7.8, ZF + 4.3, ZF + 5.0, 2, 1)
RM = Frame((MX, 0, 0), (0, 1, 0), (1, 0, 0))
for u in (5.0, 8.0):                                  # small high windows above the wing roof, heads 0.4 m under the eave
    win(RM, u, u + 0.9, ZE - 1.15, ZE - 0.4, 1, 1)
for k, u in enumerate((2.0, 6.6)):
    for r, z in enumerate((ZF + 0.9, ZF + 3.7)):
        win(LEFT, u, u + 1.2, z, z + 1.4, 2, 2, "glassg" if k != r else "glass")
box(WORLD, -0.52, MX + 0.52, -0.52, -0.4, ZE - 0.12, ZE, "gutter")
for x in (0.12, MX - 0.12):
    box(WORLD, x - 0.05, x + 0.05, -0.19, -0.09, GZ(x, 0) - 0.1, ZE - 0.1, "gutter")
box(WORLD, 1.44, 1.76, 5.04, 5.36, ZE + 0.6, ZE + 1.95, "metal", "chim")      # chimney cap on the left slope
box(WORLD, 1.34, 1.86, 4.94, 5.46, ZE + 1.95, ZE + 2.02, "metal", "chimcap")
octo(6.4, 3.5, 0.075, ZE + 1.6, ZE + 2.7, "metal", "flue")                    # thin flue near the top right

# ---------------- single-storey parts behind, flat roofs (white membrane on the orthophoto) ----------------
for i, (x0, x1, y0, y1) in enumerate(((0, MX, MD, 17.12), (20.93, WX1, WY1, 25.1), (3.2, 12.48, 17.12, 36.28),
                                      (12.48, 18.06, 28.28, 36.28), (0.42, 3.2, 25.15, 31.88))):
    box(WORLD, x0, x1, y0, y1, ZB, ZT, "render", "back%d" % i)
    quad([(x0, y0, ZT + 0.01), (x1, y0, ZT + 0.01), (x1, y1, ZT + 0.01), (x0, y1, ZT + 0.01)], "flat", "flatq")

# ---------------- wing: one big 17 degree gable roof, ridge along the street ----------------
RY = 10.4                                             # ridge; the front slope runs 7.15 m from the eave at Y WY - 0.4
zt = lambda y: ZF + 2.9 + (y - WY + 0.4) * T17 if y <= RY else ZF + 2.9 + (RY - WY + 0.4) * T17 - (y - RY) * T17   # roof top surface
DX0, DX1, DY = MX + 0.02, 12.0, WY + 1.6               # the doorway opens into a vestibule 1.6 m deep (the door swings in)
wall = lambda y0: [(y0, ZB), (WY1, ZB), (WY1, zt(WY1) - 0.14), (RY, zt(RY) - 0.14), (y0, zt(y0) - 0.14)]
prism(YX, wall(WY), DX1, WX1, "render", "wingw")
prism(YX, wall(DY), DX0, DX1, "render", "wingw2")
prism(YX, [(WY, ZF + 2.25), (DY, ZF + 2.25), (DY, zt(DY) - 0.14), (WY, zt(WY) - 0.14)], DX0, DX1, "render", "lintel")
box(WORLD, DX0, DX1, WY, DY, ZB, ZF, "step", "vfloor")
prism(YX, [(WY - 0.4, zt(WY - 0.4) - 0.15), (RY, zt(RY) - 0.15), (WY1 + 0.4, zt(WY1 + 0.4) - 0.15), (WY1 + 0.4, zt(WY1 + 0.4)),
           (RY, zt(RY)), (WY - 0.4, zt(WY - 0.4))], MX, WX1 + 0.4, "roof", "wroof")
box(WFRONT, DX1, WX1 + 0.01, -0.02, 0.05, ZB, ZF + 0.15, "plinth")
box(Frame((WX1, 0, 0), (0, 1, 0), (1, 0, 0)), WY - 0.01, 25.11, -0.02, 0.04, ZB, ZF + 0.15, "plinth")
# clad box on the front line at the wing's left end, under a lower 8 degree lean-to that steps down from the wing eave
prism(YX, [(-0.15, ZB), (WY, ZB), (WY, ZF + 2.85), (-0.15, ZF + 2.28)], NX1, BX1, "clad", "box")
prism(YX, [(-0.55, ZF + 2.22), (WY - 0.25, ZF + 2.8), (WY - 0.25, ZF + 2.92), (-0.55, ZF + 2.34)], NX1 - 0.2, BX1 + 0.2, "roof", "kroof")
box(Frame((0, -0.15, 0), (1, 0, 0), (0, -1, 0)), NX1 - 0.02, BX1 + 0.02, 0.0, 0.03, ZF + 1.6, ZF + 1.8, "band", "kband")
box(WORLD, BX1, BX1 + 0.03, -0.18, WY, ZF + 1.6, ZF + 1.8, "band", "kband")
# braced front: off-white relief 0.15 m off the wall, a trapezoid wide at the top (only the outer diagonals), pilasters between
# three 2.2 x 1.7 m windows of 3 x 2 panes
BL, BR = BX1 + 0.01, WX1
box(WFRONT, BL, BR, 0.0, 0.15, ZF + 2.42, ZF + 2.68, "brace", "chord")
beam((BL + 0.2, WY - 0.075, ZF + 2.55), (BL + 1.5, WY - 0.075, ZF + 0.22), 0.35, 0.15, "brace")
beam((BR - 0.2, WY - 0.075, ZF + 2.55), (BR - 1.5, WY - 0.075, ZF + 0.22), 0.35, 0.15, "brace")
W0 = (BL + BR) / 2 - 3.7
for k in range(3):
    a = W0 + k * 2.6
    win(WFRONT, a, a + 2.2, ZF + 0.7, ZF + 2.4, 3, 2, "glassg" if k == 1 else "glass")
    if k: box(WFRONT, a - 0.4, a, 0.0, 0.08, ZF + 0.15, ZF + 2.42, "brace", "pilaster")
win(Frame((WX1, 0, 0), (0, 1, 0), (1, 0, 0)), 8.0, 9.2, ZF + 0.8, ZF + 2.0, 2, 2)
# entrance at the back of the notch between the main block and the box: door, a single-pitch canopy (9 degrees) with a blue
# fascia under the wing eave, two steps
HX = MX + 0.08                                        # door leaf X HX..HX+1, its own node hinged at X HX
box(WORLD, HX, HX + 1.0, WY, WY + 0.05, ZF, ZF + 2.22, "door", "door")
for z0 in (ZF + 1.05, ZF + 1.6):
    box(WFRONT, HX + 0.2, HX + 0.8, 0.0, 0.012, z0, z0 + 0.42, "glass", "door")
prism(YX, [(WY, ZF + 2.62), (2.0, ZF + 2.36), (2.0, ZF + 2.44), (WY, ZF + 2.7)], MX + 0.01, NX1 - 0.01, "canopy", "canopy")
box(WORLD, MX + 0.01, NX1 - 0.01, 1.96, 2.0, ZF + 2.2, ZF + 2.44, "fascia", "fascia")
box(WORLD, MX + 0.05, NX1 - 0.05, 2.5, WY, GZ(11.9, 2.5) - 0.3, ZF - 0.25, "step", "steps")
box(WORLD, MX + 0.05, NX1 - 0.05, 3.05, WY, ZF - 0.55, ZF, "step", "steps2")

# ---------------- plot ----------------


def railing(a, b, g, gate=False):
    """railing from plan point a to b at ground g: rails, bars over the upper two thirds, diamonds below"""
    L = math.hypot(b[0] - a[0], b[1] - a[1]); P = lambda t, z: (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, g + z)
    for z in (0.12, 0.42, 1.02):
        beam(P(0, z), P(1, z), 0.04, 0.04, "fence", obj="fence")
    for t in ((0.03 / L, 1 - 0.03 / L) if gate else ()):
        x, y, _ = P(t, 0); box(WORLD, x - 0.025, x + 0.025, y - 0.025, y + 0.025, g + 0.08, g + 1.08, "fence", "fence")
    n = round(L / 0.13)
    for i in range(1, n):
        x, y, _ = P(i / n, 0); box(WORLD, x - 0.011, x + 0.011, y - 0.011, y + 0.011, g + 0.44, g + 1.0, "fence", "fence")
    n = round(L / 0.3)
    for i in range(n):
        t0, t1 = i / n, (i + 1) / n; tm = (t0 + t1) / 2
        for p, q in (((t0, 0.27), (tm, 0.4)), ((tm, 0.4), (t1, 0.27)), ((t1, 0.27), (tm, 0.14)), ((tm, 0.14), (t0, 0.27))):
            beam(P(*p), P(*q), 0.018, 0.018, "fence", obj="fence")


# fence: blue-grey stone pillars, black railing with a row of diamonds in the lower third; the gate in front of the door stands open
POSTS = [(-1.2, FY), (1.8, FY), (4.8, FY), (7.8, FY), (10.8, FY), (13.0, FY), (15.35, FY), (17.7, FY), (FXR, FY), (FXR, FY2),
         (22.6, FY2), (25.2, FY2), (27.8, FY2), (30.4, FY2)]
for x, y in POSTS:
    g = GZ(x, y)
    box(WORLD, x - 0.19, x + 0.19, y - 0.19, y + 0.19, g - 0.3, g + 1.3, "pillar", "pillar")
    box(WORLD, x - 0.23, x + 0.23, y - 0.23, y + 0.23, g + 1.3, g + 1.36, "pillar", "pcap")
for (ax, ay), (bx, by) in zip(POSTS, POSTS[1:]):
    d = 0.19 / math.hypot(bx - ax, by - ay); a = (ax + (bx - ax) * d, ay + (by - ay) * d); b = (bx - (bx - ax) * d, by - (by - ay) * d)
    g = GZ((ax + bx) / 2, (ay + by) / 2)
    if ax == 10.8:                                    # the gate leaf, swung about 85 degrees into the yard
        L = b[0] - a[0] - 0.06; c, s_ = math.cos(math.radians(85)), math.sin(math.radians(85))
        railing((a[0] + 0.03, FY), (a[0] + 0.03 + L * c, FY + L * s_), g, gate=True)
    else:
        railing(a, b, g)
# black-and-white rubber parking stops on the car-park side of the fence
for c, y in [(u, FY - 0.65) for u in (0.3, 2.8, 5.3, 8.3, 14.2, 16.7)] + [(u, FY2 - 0.65) for u in (21.3, 23.9, 26.5, 29.1)]:
    g = GZ(c, y)
    for i in range(6):
        x = c - 0.9 + i * 0.3
        box(WORLD, x + 0.002, x + 0.298, y - 0.075, y + 0.075, g - 0.02, g + 0.1, "white" if i % 2 else "black", "stopw" if i % 2 else "stopb")
# trimmed street hedge with a reddish top on the street file's hedge line, gaps where the car-park loop meets the road
HP = [(-0.4, -0.2), (0.4, -0.2), (0.4, 0.95), (0.28, 1.15), (-0.28, 1.15), (-0.4, 0.95)]
for x0, x1 in ((-6.0, -1.15), (2.95, 25.38)):
    xs = [x0 + (x1 - x0) * i / max(1, round((x1 - x0) / 5)) for i in range(max(1, round((x1 - x0) / 5)) + 1)]
    sweep([[(x, HC(x) + dy, GZ(x, HC(x)) + z) for dy, z in HP] for x in xs], "hedge", "hedge")
bx, by = 23.3, HC(23.3) + 1.0                       # a grey boulder at the hedge's foot near its right end
g = GZ(bx, by)
sweep([ring(bx, by, g + z, r, 9, 0.14) for z, r in ((-0.2, 0.48), (0.25, 0.56), (0.55, 0.46), (0.8, 0.26), (0.88, 0.04))], "stone", "boulder")
x, y = 25.15, HC(25.15) + 0.7                       # bollard at the car-park entrance: black, white and orange top
g = GZ(x, y)
for z0, z1, m in ((-0.2, 0.7, "black"), (0.7, 0.8, "white"), (0.8, 0.9, "orange"), (0.9, 0.95, "white")):
    octo(x, y, 0.1, g + z0 + 0.002, g + z1, m, "boll_" + m)
for i in range(21):                                 # thujas along the right (north-west) side, from the road to the house
    y = -15.5 + i * 0.9; h = 3.7 + 0.35 * math.sin(i * 1.7) + 0.2 * math.sin(i * 4.1); g = GZ(31.2, y)
    sweep([ring(31.2, y, g + z, r) for z, r in ((-0.2, 0.48), (0.7, 0.56), (h * 0.5, 0.46), (h * 0.8, 0.28), (h, 0.03))], "thuja", "thuja")
for i in range(9):                                  # white panel fence along the left (south-east) side
    y0, y1 = -1.6 + i * 2.08, -1.6 + (i + 1) * 2.08; g = GZ(-1.2, (y0 + y1) / 2)
    box(WORLD, -1.26, -1.14, y0 - 0.06, y0 + 0.06, g - 0.3, g + 1.75, "white", "wpost")
    box(WORLD, -1.22, -1.18, y0 + 0.06, y1 - 0.06, g + 0.08, g + 1.62, "wpanel", "wpanel")
box(WORLD, -1.26, -1.14, 17.06, 17.18, GZ(-1.2, 17.1) - 0.3, GZ(-1.2, 17.1) + 1.75, "white", "wpost")

# ---------------- objects, atlas, export ----------------
objs = [make("h_" + m, A, m, coll) for m, A in ACC.items()]
objs += [make(n, A, m, coll, closed=n != "flatq" and not n.startswith("q_")) for n, (A, m) in OBJ_ACC.items()]
door = bpy.data.objects["door"]; hinge = Vector((HX, WY + 0.025, ZF))
for v in door.data.vertices: v.co -= hinge
door.location = hinge
DENSE = {"mainw": 0.5, "wingw": 0.5, "mroof": 0.6, "wroof": 0.5, "h_wframe": 1.2, "q_wframe": 1.5, "q_glass": 0.8, "q_glassg": 0.8,
         "h_brace": 1.2, "chord": 1.2, "pilaster": 1.2, "door": 1.5, "canopy": 1.2, "fascia": 2, "fence": 0.5, "flatq": 0.1,
         "back0": 0.3, "back1": 0.3, "back2": 0.25, "back3": 0.25, "back4": 0.3,
         "pillar": 1.0, "pcap": 1.0, "hedge": 0.4, "thuja": 0.35, "h_gutter": 1.0, "chim": 2, "box": 0.8,
         "stopw": 2, "stopb": 2, "wpanel": 0.5, "boulder": 1.2}
GLOW = {"q_glassg": "atlas_glow"}
S = 70
bake_export(objs, OUT, "gvhouse_raw.glb", DENSE, [(x, y, GZ(x, y) - 0.03) for x, y in ((-S, -S), (S, -S), (S, S), (-S, S))],
            GLOW, ao_dist=0.8, keep=("door",), tag="gvhouse", margin=0.007)
print("gvhouse done", OUT)
