# Maxima XX supermarket, Vilniaus g. 93 (OSM way 187735561, game building c2134), from two Street View photos taken in the car park
# on the diagonal off the east corner (not used or kept) and the orthophoto. No logo artwork: the name is plain blue capital
# lettering with two red X shapes, tenant boxes are plain coloured panels. The entrance is the east corner (X = FW, Y = 0): a lower
# grey box wrapping the south-east and north-east faces, an L-shaped canopy and a glazed shopfront round the corner.
# usage: blender -b --python build_maxima.py -- OUT_DIR      (writes OUT_DIR/maxima_raw.glb and OUT_DIR/atlas.png; make.sh packs it)
# Frame (metres): X along the car-park front from its left corner (seen from the car park), Y back into the store, Z up from the
# building's mid-slope ground (spec.y0). The footprint is 66.58 x 45.14; the ground falls 2.5 m from right to left along the front.
# The north-east face is X = FW, Y 0..FD (Y = metres from the east corner), outside it is +X.
import bpy, math, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from blendkit import *

OUT = os.path.abspath(sys.argv[sys.argv.index("--") + 1]); os.makedirs(OUT, exist_ok=True)
FW, FD = 66.58, 45.14
# the game's ground (GY - y0) measured along the front and along the back wall (tools/q.mjs)
GX = [0, 6, 12, 19, 27, 35, 43, 55, FW]
GFRONT = [-0.79, -0.46, -0.11, 0.34, 0.88, 1.46, 1.72, 1.66, 1.64]
GBACK = [-1.64, -1.38, -1.09, -0.75, -0.39, -0.05, 0.25, 0.66, 0.98]


def lerp_t(xs, ys, x):
    x = min(max(x, xs[0]), xs[-1])
    for i in range(len(xs) - 1):
        if x <= xs[i + 1]:
            t = (x - xs[i]) / (xs[i + 1] - xs[i]); return ys[i] + (ys[i + 1] - ys[i]) * t
    return ys[-1]


def GZ(x, y):
    f, b = lerp_t(GX, GFRONT, x), lerp_t(GX, GBACK, x); t = min(max(y / FD, 0), 1); return f + (b - f) * t


GF = lambda x: GZ(x, 0)
NY, GNE = [0, 10, 20, 30, FD], [1.64, 1.7, 1.72, 1.4, 1.0]   # the ground along the north-east face, 0..4 m out
GN = lambda y: lerp_t(NY, GNE, y)
ZB = -2.4                     # walls start below the lowest corner
ZT = 8.6                      # brown walls' top
XA = 11.0                     # annex X 0..11, roof at 4.4
ZA = 4.4
XG, YG, ZG = 57.0, 9.6, 7.8   # the grey corner box: X 57..FW on the south-east face, Y 0..9.6 on the north-east face, 0.8 m lower
PROUD = 0.3                   # the brown walls stand this far out of the grey box
FRONT = Frame((0, 0, 0), (1, 0, 0), (0, -1, 0))
NE = Frame((FW, 0, 0), (0, 1, 0), (1, 0, 0))      # u = Y along the north-east face from the corner, d out
coll = bpy.context.scene.collection


def wall(a, b, z0, z1, m, obj):
    """vertical face from a to b (plan points), facing to the right of a->b"""
    quad([(a[0], a[1], z0), (b[0], b[1], z0), (b[0], b[1], z1), (a[0], a[1], z1)], m, obj)


# ---------------- materials ----------------
mat("side", (0.74, 0.75, 0.75), "box_profile_metal_sheet", 1.0, 0.8)
mat("annex", (0.8, 0.81, 0.81), "corrugated_iron_02", 2.7, 0.9)


def panel_joints(nt, col):
    # vertical panel joints every 1.2 m (dark 3 cm lines) and faint grain on a flat warm mid brown; vector maths only
    N, Lk = nt.nodes, nt.links.new
    uv = N.new("ShaderNodeUVMap"); uv.uv_map = "TileUV"; su = N.new("ShaderNodeSeparateXYZ"); Lk(uv.outputs[0], su.inputs[0])
    fr = N.new("ShaderNodeMath"); fr.operation = "PINGPONG"; fr.inputs[1].default_value = 0.6; Lk(su.outputs["X"], fr.inputs[0])
    joint = ramp(nt, fr.outputs[0], 0.035, 0.015)
    f1 = N.new("ShaderNodeMath"); f1.operation = "MULTIPLY_ADD"; f1.inputs[1].default_value = -0.65; f1.inputs[2].default_value = 1.0; Lk(joint, f1.inputs[0])
    gr = N.new("ShaderNodeMath"); gr.operation = "MULTIPLY_ADD"; gr.inputs[1].default_value = 0.2; gr.inputs[2].default_value = 0.9; Lk(noise(nt, 2.5, 4.0, 0.6), gr.inputs[0])
    f = N.new("ShaderNodeMath"); f.operation = "MULTIPLY"; Lk(f1.outputs[0], f.inputs[0]); Lk(gr.outputs[0], f.inputs[1])
    sc = N.new("ShaderNodeVectorMath"); sc.operation = "SCALE"; sc.inputs[0].default_value = L((0.6, 0.43, 0.29)); Lk(f.outputs[0], sc.inputs["Scale"])
    return sc.outputs[0]


mat("brown", (1, 1, 1), extra=panel_joints)
mat("anth", (0.3, 0.31, 0.32), "box_profile_metal_sheet", 1.0, 0.6)
mat("roofm", (0.4, 0.41, 0.42), "bitumen", 3.0, 0.7)   # orthophoto roof colour, measured by the roofs step
mat("coping", (0.62, 0.63, 0.64))
mat("plant", (0.7, 0.71, 0.72), "box_profile_metal_sheet", 1.0, 0.5)
mat("canopy", (0.2, 0.21, 0.22))
mat("soffit", (0.36, 0.37, 0.38))
mat("glass", (0.22, 0.28, 0.32))
mat("kglass", (0.3, 0.36, 0.4))
mat("alu", (0.3, 0.31, 0.33))
mat("rolldoor", (0.62, 0.63, 0.64), "corrugated_iron_02", 1.0, 0.8, rot=math.pi / 2)
mat("concrete", (0.6, 0.59, 0.57), "concrete_wall_006", 2.0, 0.8)
mat("steel", (0.45, 0.47, 0.48))
mat("clear", (0.66, 0.74, 0.78))
mat("white", (0.92, 0.92, 0.9))
mat("lgrey", (0.55, 0.56, 0.57), "box_profile_metal_sheet", 1.0, 0.5)
mat("orange", (0.85, 0.33, 0.15))
mat("kgrey", (0.56, 0.58, 0.59))
mat("dark", (0.1, 0.1, 0.11))
mat("atm", (0.55, 0.56, 0.57))
mat("blue", (0.07, 0.24, 0.66))
mat("red", (0.84, 0.12, 0.12))
TEN = [(0.18, 0.55, 0.26), (0.93, 0.93, 0.92), (0.13, 0.13, 0.14), (0.93, 0.93, 0.92), (0.45, 0.2, 0.56), (0.8, 0.13, 0.13)]
for i, c in enumerate(TEN): mat("ten%d" % i, c)

# ---------------- the store ----------------
# main box: back wall, the left wall above the annex, the step down to the grey corner box; the brown walls are their own solids.
# Flat roof at ZT, the corner box's own roof 0.8 m lower
wall((FW, FD), (XA, FD), ZB, ZT, "side", "walls")
wall((XA, FD), (XA, 0), ZA - 0.05, ZT, "side", "walls")
wall((XG, 0), (XG, YG), ZG - 0.2, ZT, "side", "walls")
wall((XG, YG), (FW, YG), ZG - 0.2, ZT, "side", "walls")
quad([(XA, 0, ZT - 0.1), (XG, 0, ZT - 0.1), (XG, FD, ZT - 0.1), (XA, FD, ZT - 0.1)], "roofm", "roof")
quad([(XG, YG, ZT - 0.1), (FW, YG, ZT - 0.1), (FW, FD, ZT - 0.1), (XG, FD, ZT - 0.1)], "roofm", "roof")
quad([(XG, 0, ZG - 0.1), (FW, 0, ZG - 0.1), (FW, YG, ZG - 0.1), (XG, YG, ZG - 0.1)], "roofm", "roof")
for a, b in (((XA, -0.05), (XG, -0.05)), ((XG, 0), (XG, YG)), ((XG, YG), (FW, YG)), ((FW + 0.05, YG), (FW + 0.05, FD)),
             ((FW, FD), (XA, FD)), ((XA, FD), (XA, 0))):
    beam((a[0], a[1], ZT + 0.02), (b[0], b[1], ZT + 0.02), 0.3, 0.45, "coping")
for a, b in (((XG, 0), (FW, 0)), ((FW, 0), (FW, YG))):
    beam((a[0], a[1], ZG + 0.02), (b[0], b[1], ZG + 0.02), 0.25, 0.35, "coping")
for x, y, w, d, h in ((24, 14, 5, 3, 1.6), (38, 26, 4, 4, 1.3), (52, 18, 3, 2.4, 1.8), (47, 33, 2.4, 2.4, 1.1)):
    box(WORLD, x - w / 2, x + w / 2, y - d / 2, y + d / 2, ZT - 0.1, ZT - 0.1 + h, "plant")
# annex: lower, light grey corrugated, a roller door to the yard
wall((0, 0), (XA, 0), ZB, ZA, "annex", "annexw")
wall((0, FD), (0, 0), ZB, ZA, "annex", "annexw")
wall((XA, FD), (0, FD), ZB, ZA, "annex", "annexw")
quad([(0, 0, ZA - 0.05), (XA, 0, ZA - 0.05), (XA, FD, ZA - 0.05), (0, FD, ZA - 0.05)], "roofm", "annexr")
for a, b in (((0, 0), (XA, 0)), ((0, FD), (0, 0))):
    beam((a[0], a[1], ZA), (b[0], b[1], ZA), 0.25, 0.3, "coping")
box(FRONT, 3.2, 7.2, 0, 0.12, GF(5.2) - 0.2, GF(5.2) + 3.6, "rolldoor")
box(FRONT, 3.0, 7.4, 0, 0.18, GF(5.2) + 3.6, GF(5.2) + 3.85, "alu")
# brown wood-toned walls on both faces, standing PROUD out of the grey corner box
box(FRONT, XA, XG, -0.2, PROUD, ZB, ZT, "brown")
box(NE, YG, FD, -0.2, PROUD, ZB, ZT, "brown")
# the grey corner box: dark anthracite on the south-east face, plain lighter grey on the north-east face
box(WORLD, XG, FW, 0, YG, ZB, ZG, "anth")
box(NE, 0, YG, 0, 0.05, ZB, ZG, "lgrey")
# L-shaped canopy round the corner: south-east face X 48..FW, north-east face Y 0..10.5, 4 m deep, no posts
ZK = 1.66 + 2.8
CP = Frame((0, 0, 0), (1, 0, 0), (0, 0, 1), (0, 1, 0))
L_ = lambda i: [(48 + i, -4 + i), (FW + 4 - i, -4 + i), (FW + 4 - i, 10.5 - i), (FW, 10.5 - i), (FW, 0), (48 + i, 0)]
prism(CP, L_(0), ZK, ZK + 0.55, "canopy")
prism(CP, L_(0.05), ZK - 0.02, ZK, "soffit")


def glaze(F, bays, door, g, d0):
    """glazed shopfront under the canopy on frame F: aluminium posts at bays, sliding doors in bay `door`"""
    box(F, bays[0], bays[-1], d0, d0 + 0.06, g(bays[0]) - 0.3, ZK, "glass")
    for i in range(len(bays) - 1):
        x0, x1 = bays[i], bays[i + 1]; gg = g((x0 + x1) / 2)
        if i != door:
            box(F, x0, x1, d0 - 0.01, d0 + 0.12, gg - 0.3, gg + 0.35, "alu"); box(F, x0, x1, d0 - 0.01, d0 + 0.1, gg + 2.3, gg + 2.38, "alu")
            continue
        box(F, x0, x1, d0 - 0.01, d0 + 0.12, gg - 0.3, gg + 0.05, "alu"); box(F, x0, x1, d0 - 0.01, d0 + 0.12, gg + 2.15, gg + 2.3, "alu")
        xm = (x0 + x1) / 2
        box(F, xm - 0.03, xm + 0.03, d0 - 0.01, d0 + 0.1, gg, gg + 2.15, "alu")
        box(F, xm - 0.45, xm - 0.08, d0 + 0.1, d0 + 0.13, gg + 1.0, gg + 1.05, "steel"); box(F, xm + 0.08, xm + 0.45, d0 + 0.1, d0 + 0.13, gg + 1.0, gg + 1.05, "steel")
    for x in bays:
        box(F, x - 0.05, x + 0.05, d0 - 0.01, d0 + 0.12, g(x) - 0.3, ZK, "alu")


# glass from X 60 round the corner to Y 9; the doors (a guess) on the north-east side next to the corner post
glaze(FRONT, [60, 62.2, 64.4, FW - 0.05], None, GF, 0.02)
glaze(NE, [0.05, 1.0, 4.0, 6.5, 9.0], 1, GN, 0.06)
box(WORLD, FW - 0.1, FW + 0.18, -0.14, 0.1, GF(FW) - 0.3, ZK, "alu")
print("maxima doors", FW, 2.5)
# cash machine and the opening-hours plate on the south-east face of the corner box, just left of the glass
g = GF(57.8)
box(FRONT, 57.4, 58.2, 0, 0.4, g - 0.2, g + 1.9, "atm")
box(FRONT, 57.5, 58.1, 0.4, 0.42, g + 1.15, g + 1.6, "dark")
g = GF(59.5)
box(FRONT, 59.25, 59.75, 0, 0.03, g + 1.3, g + 1.95, "white")
text("7-22", (59.5, -0.035, g + 1.55), 0.17, 0.006, "dark", "hours")
# low orange-red box (crates) against the left brown wall
gb = GF(16.3)
box(FRONT, 13.8, 18.8, PROUD, PROUD + 0.4, gb - 0.3, gb + 1.1, "orange")
# tenant boxes on the upper part of the corner box's south-east face, two rows of three; plain panels, no text
for row, (z0, cols) in enumerate(((6.8, (0, 1, 2)), (5.8, (4, 3, 5)))):
    for k, c in enumerate(cols):
        xc = XG + 1.6 + k * 3.2
        box(FRONT, xc - 1.45, xc + 1.45, 0, 0.2, z0, z0 + 0.8, "ten%d" % c)
# the store name, plain heavy capitals, then the two red X shapes on a white board; on each brown wall
CAP, ZN = 2.6, 5.3


def name(F, x0, x1, nm, d):
    t = text("MAXIMA", (0, -d, ZN), 3.0, 0.16, "blue", nm, align="LEFT", bold=0.045)
    xs = [v.co.x for v in t.data.vertices]; zs = [v.co.z for v in t.data.vertices]
    k = min(CAP / (max(zs) - min(zs)), (x1 - x0) / (max(xs) - min(xs))); x0 += (x1 - x0 - (max(xs) - min(xs)) * k) / 2
    for v in t.data.vertices: v.co = F.P(x0 + (v.co.x - min(xs)) * k, -v.co.y, ZN + (v.co.z - min(zs)) * k)
    print("maxima name", nm, round(x0, 2), round(x0 + (max(xs) - min(xs)) * k, 2), round((max(zs) - min(zs)) * k, 2))


def xx(F, x0, x1, d):
    h = CAP - 0.2; w = min(h * 0.6, (x1 - x0 - 0.9) / 2); xm = (x0 + x1) / 2
    box(F, x0, x1, d - 0.08, d, ZN - 0.25, ZN + CAP + 0.3, "white")
    for xc in (xm - w / 2 - 0.15, xm + w / 2 + 0.15):
        for s in (1, -1):
            beam(F.P(xc - w / 2 * s, d + 0.04, ZN + 0.1), F.P(xc + w / 2 * s, d + 0.04, ZN + h + 0.1), 0.34, 0.1, "red", up=tuple(F.D))


name(FRONT, 29, 44.5, "nameL", PROUD + 0.12)
xx(FRONT, 46, 49.6, PROUD + 0.08)
name(NE, 17.5, 33, "nameR", PROUD + 0.12)
xx(NE, 36.5, 42, PROUD + 0.08)

# ---------------- in front ----------------
# retaining wall where the car park ends and the ground falls toward the annex, steel railing on it, steps at its end
xw, gw = 19.2, GF(19.2)
box(WORLD, xw - 0.15, xw + 0.15, -9.0, -0.65, gw - 1.3, gw + 0.2, "concrete")
for k in range(7):
    y = -0.8 - k * (8.0 / 6)
    box(WORLD, xw - 0.03, xw + 0.03, y - 0.03, y + 0.03, gw + 0.2, gw + 1.2, "steel")
for z in (gw + 0.65, gw + 1.2):
    beam((xw, -0.8, z), (xw, -8.8, z), 0.05, 0.05, "steel")
for k in range(4):
    box(WORLD, xw - 2.6, xw + 0.15, -9.0 - (k + 1) * 0.4, -9.0 - k * 0.4, gw - 1.0, gw + 0.2 - k * 0.15, "concrete")
# clear arched trolley shelter out in the car park, towards the far left by the retaining wall
TX0, TX1, TY0, TY1 = 19.8, 22.2, -14.5, -10.5
gt = GF((TX0 + TX1) / 2); xc, R = (TX0 + TX1) / 2, (TX1 - TX0) / 2; zs = gt + 1.05
arc = [(xc - R * math.cos(math.pi * i / 8), zs + R * 0.9 * math.sin(math.pi * i / 8)) for i in range(9)]
for i in range(8):
    (xa_, za), (xb, zb) = arc[i], arc[i + 1]
    beam((xa_, TY0, za), (xb, TY0, zb), 0.05, 0.05, "steel"); beam((xa_, TY1, za), (xb, TY1, zb), 0.05, 0.05, "steel")
    quad([(xa_, TY1, za), (xb, TY1, zb), (xb, TY0, zb), (xa_, TY0, za)], "clear", "shelter")
    quad([(xa_, TY0, za - 0.01), (xb, TY0, zb - 0.01), (xb, TY1, zb - 0.01), (xa_, TY1, za - 0.01)], "clear", "shelter")
for x in (TX0, TX1):
    for y in (TY0, TY1, (TY0 + TY1) / 2):
        box(WORLD, x - 0.03, x + 0.03, y - 0.03, y + 0.03, gt - 0.2, zs, "steel")
    beam((x, TY0, gt + 0.5), (x, TY1, gt + 0.5), 0.05, 0.05, "steel")
# small grey glazed kiosk standing free in the north-east car park, 4 x 4 m, flat roof, 11 to 15 m out from the corner
KX0, KX1, KY0, KY1 = FW + 11, FW + 15, 0.0, 4.0
gk = 1.7
box(WORLD, KX0, KX1, KY0, KY1, gk - 0.3, gk + 0.9, "kgrey")
box(WORLD, KX0 + 0.05, KX1 - 0.05, KY0 + 0.05, KY1 - 0.05, gk + 0.9, gk + 2.35, "kglass")
for x in (KX0 + 0.06, KX1 - 0.06):
    for y in (KY0 + 0.06, KY1 - 0.06):
        box(WORLD, x - 0.05, x + 0.05, y - 0.05, y + 0.05, gk + 0.9, gk + 2.35, "kgrey")
box(WORLD, KX0 - 0.15, KX1 + 0.15, KY0 - 0.15, KY1 + 0.15, gk + 2.35, gk + 2.6, "kgrey")
print("maxima kiosk", round(KX0, 2), round(KX1, 2))

# ---------------- objects, atlas, export ----------------
objs = [make("h_" + m, A, m, coll) for m, A in ACC.items()]
objs += [make(n, A, m, coll, closed=False) for n, (A, m) in OBJ_ACC.items()]
objs += [bpy.data.objects[n] for n in ("hours", "nameL", "nameR")]
DENSE = {"roof": 0.08, "annexr": 0.15, "walls": 0.3, "annexw": 0.6, "h_brown": 0.8, "h_anth": 0.8, "h_blue": 2, "h_red": 2, "nameL": 2.5, "nameR": 2.5,
         "hours": 4, "h_white": 2, "h_dark": 3, "h_atm": 2, "h_steel": 2, "h_alu": 1.5, "h_coping": 1, "h_plant": 0.3,
         **{"h_ten%d" % i: 1.5 for i in range(6)}}
SIGN = {n: "atlas_sign" for n in ("h_blue", "h_red", "nameL", "nameR", *("h_ten%d" % i for i in range(6)))}
S = 140
bake_export(objs, OUT, "maxima_raw.glb", DENSE, [(x, y, GZ(min(max(x, 0), FW), max(y, 0)) - 0.03) for x, y in ((-S, -S), (S, -S), (S, S), (-S, S))],
            {"h_glass": "atlas_glow", "h_kglass": "atlas_glow", **SIGN}, ao_dist=3.0, tag="maxima", margin=0.007)
print("maxima done", OUT)
