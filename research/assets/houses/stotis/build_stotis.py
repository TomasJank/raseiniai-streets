# Raseiniai bus station (OSM "Raseinių autobusų stotis", game building c5290) with its platform canopy (OSM building=roof, c7167),
# platforms, bays and forecourt, from two Commons photos by Vilensija (2019, CC BY-SA 3.0; reference only, not used or kept in the
# model) and the orthophoto. No logo: the only lettering is the town name in plain green capitals, as on the building.
# usage: blender -b --python build_stotis.py -- OUT_DIR      (writes OUT_DIR/stotis_raw.glb; make.sh packs it)
# Frame (metres): origin the south corner of c5290, where the box meets the canopy on the bus side. X along the south-east (bus)
# face towards the street, Y in towards the north-west, Z up from the game's ground at the origin. The box is the quad
# (0,0) (20.87,0) (19.79,16.49) (-0.73,14.27); the canopy (-30.42,-0.06) (0,0) (-0.73,14.27) (-30.93,11.08). Outside the
# south-east face is -Y (bays, the bus road at Y -8), the street is past the north-east face at X 28, the bus loop road at Y 17..20.
import bpy, math, os, sys
from mathutils import Vector
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from blendkit import *

OUT = os.path.abspath(sys.argv[sys.argv.index("--") + 1]); os.makedirs(OUT, exist_ok=True)
# the game's ground (GY) on a grid in the frame: rows Y -12..22 step 2, columns X -44..32 step 4 (tools/q.mjs), relative to the origin
G0 = -6.26
GRID = [[-7.01, -6.95, -6.89, -6.82, -6.75, -6.68, -6.6, -6.53, -6.45, -6.36, -6.28, -6.19, -6.1, -6.01, -5.91, -5.81, -5.71, -5.61, -5.51, -5.41],
        [-7.02, -6.96, -6.89, -6.83, -6.76, -6.69, -6.61, -6.54, -6.46, -6.37, -6.29, -6.2, -6.11, -6.02, -5.92, -5.82, -5.72, -5.62, -5.52, -5.42],
        [-7.03, -6.97, -6.9, -6.84, -6.77, -6.7, -6.62, -6.55, -6.47, -6.38, -6.3, -6.21, -6.12, -6.03, -5.93, -5.83, -5.73, -5.63, -5.53, -5.43],
        [-7.03, -6.97, -6.91, -6.85, -6.78, -6.71, -6.63, -6.56, -6.48, -6.39, -6.31, -6.22, -6.13, -6.04, -5.94, -5.85, -5.75, -5.64, -5.54, -5.44],
        [-7.04, -6.98, -6.92, -6.85, -6.79, -6.72, -6.64, -6.57, -6.49, -6.41, -6.32, -6.23, -6.15, -6.05, -5.96, -5.86, -5.76, -5.66, -5.55, -5.45],
        [-7.05, -6.99, -6.93, -6.87, -6.8, -6.73, -6.65, -6.58, -6.5, -6.42, -6.33, -6.25, -6.16, -6.07, -5.97, -5.87, -5.77, -5.67, -5.57, -5.46],
        [-7.06, -7, -6.94, -6.88, -6.81, -6.74, -6.67, -6.59, -6.51, -6.43, -6.35, -6.26, -6.17, -6.08, -5.99, -5.89, -5.79, -5.69, -5.58, -5.47],
        [-7.07, -7.01, -6.95, -6.89, -6.82, -6.75, -6.68, -6.6, -6.53, -6.44, -6.36, -6.28, -6.19, -6.1, -6, -5.9, -5.8, -5.7, -5.6, -5.48],
        [-7.08, -7.03, -6.96, -6.9, -6.83, -6.76, -6.69, -6.62, -6.54, -6.46, -6.38, -6.29, -6.2, -6.11, -6.02, -5.92, -5.82, -5.72, -5.61, -5.49],
        [-7.1, -7.04, -6.98, -6.91, -6.85, -6.78, -6.71, -6.63, -6.55, -6.47, -6.39, -6.31, -6.22, -6.13, -6.03, -5.94, -5.84, -5.74, -5.62, -5.51],
        [-7.11, -7.05, -6.99, -6.93, -6.86, -6.79, -6.72, -6.65, -6.57, -6.49, -6.41, -6.32, -6.23, -6.14, -6.05, -5.95, -5.86, -5.75, -5.63, -5.51],
        [-7.12, -7.06, -7, -6.94, -6.88, -6.81, -6.74, -6.66, -6.58, -6.51, -6.42, -6.34, -6.25, -6.16, -6.07, -5.97, -5.87, -5.76, -5.64, -5.52],
        [-7.14, -7.08, -7.02, -6.96, -6.89, -6.82, -6.75, -6.68, -6.6, -6.52, -6.44, -6.36, -6.27, -6.18, -6.09, -5.99, -5.89, -5.77, -5.65, -5.53],
        [-7.15, -7.09, -7.03, -6.97, -6.91, -6.84, -6.77, -6.69, -6.62, -6.54, -6.46, -6.37, -6.29, -6.2, -6.11, -6.01, -5.91, -5.78, -5.66, -5.54],
        [-7.17, -7.11, -7.05, -6.99, -6.92, -6.86, -6.79, -6.71, -6.64, -6.56, -6.48, -6.39, -6.31, -6.22, -6.13, -6.03, -5.91, -5.79, -5.66, -5.54],
        [-7.19, -7.13, -7.07, -7, -6.94, -6.87, -6.8, -6.73, -6.66, -6.58, -6.5, -6.41, -6.33, -6.24, -6.15, -6.05, -5.92, -5.79, -5.67, -5.55],
        [-7.21, -7.14, -7.08, -7.02, -6.96, -6.89, -6.82, -6.75, -6.67, -6.6, -6.52, -6.43, -6.35, -6.26, -6.17, -6.06, -5.92, -5.79, -5.67, -5.55],
        [-7.23, -7.16, -7.1, -7.04, -6.98, -6.91, -6.84, -6.77, -6.69, -6.62, -6.54, -6.45, -6.37, -6.28, -6.19, -6.06, -5.93, -5.8, -5.67, -5.55]]


def GZ(x, y):
    fx = min(max((x + 44) / 4, 0), 18.999); fy = min(max((y + 12) / 2, 0), 16.999); i, j = int(fy), int(fx); a, b = fy - i, fx - j
    r = GRID[i][j] * (1 - b) + GRID[i][j + 1] * b; s = GRID[i + 1][j] * (1 - b) + GRID[i + 1][j + 1] * b
    return r * (1 - a) + s * a - G0


ZT = 5.6                       # roof top of the box and the canopy (one flat slab, as in both photos)
ZS = 4.5                       # canopy soffit
ZB = -0.8
BOX = [(0, 0), (20.87, 0), (19.79, 16.49), (-0.73, 14.27)]
CAN = [(-30.42, -0.06), (0, 0), (-0.73, 14.27), (-30.93, 11.08)]
E, NC, W = Vector(BOX[1]), Vector(BOX[2]), Vector(BOX[3])
UNE = (NC - E).normalized(); ONE = Vector((UNE.y, -UNE.x))          # along the north-east face from the east corner, outward
UNW = (W - NC).normalized()
USW = (W - Vector((0, 0))).normalized(); OSW = Vector((-USW.y, USW.x))  # along the south-west face from the origin, outward
LNE = (NC - E).length
# the entrance: a glazed notch in the north corner under the roof slab, 6.6 m along the north-east face and 5 m along the north-west face
P1 = E + UNE * (LNE - 6.6); P2 = NC + UNW * 5.0; Q = P1 + (P2 - NC)
SE = Frame((0, 0, 0), (1, 0, 0), (0, -1, 0))
NEF = Frame((E.x, E.y, 0), (UNE.x, UNE.y, 0), (ONE.x, ONE.y, 0))
SWF = Frame((0, 0, 0), (USW.x, USW.y, 0), (OSW.x, OSW.y, 0))
coll = bpy.context.scene.collection


def slab(poly, zt, zb, m, obj=None):
    """a solid over a plan polygon (counter-clockwise seen from above); zt/zb numbers or functions of (x, y)"""
    A = acc(m, obj); f = lambda z, p: z(*p) if callable(z) else z
    top = [(p[0], p[1], f(zt, p)) for p in poly]; bot = [(p[0], p[1], f(zb, p)) for p in poly]
    A.face(top); A.face(bot[::-1])
    for i in range(len(poly)):
        j = (i + 1) % len(poly); A.face((bot[i], bot[j], top[j], top[i]))


def ccw(poly):
    s = sum(poly[i][0] * poly[(i + 1) % len(poly)][1] - poly[(i + 1) % len(poly)][0] * poly[i][1] for i in range(len(poly)))
    return poly if s > 0 else poly[::-1]


# ---------------- materials ----------------
def tiles(nt, col):
    # white glazed tiles standing upright in a stretcher bond, thin light grey joints (TileUV: u along the face, v up)
    N, Lk = nt.nodes, nt.links.new
    uv = N.new("ShaderNodeUVMap"); uv.uv_map = "TileUV"
    br = N.new("ShaderNodeTexBrick"); br.offset = 0.5; br.offset_frequency = 1
    br.inputs["Color1"].default_value = (*L((0.93, 0.93, 0.91)), 1); br.inputs["Color2"].default_value = (*L((0.9, 0.9, 0.89)), 1)
    br.inputs["Mortar"].default_value = (*L((0.66, 0.67, 0.67)), 1); br.inputs["Scale"].default_value = 1.0
    br.inputs["Mortar Size"].default_value = 0.012; br.inputs["Brick Width"].default_value = 0.11; br.inputs["Row Height"].default_value = 0.3
    Lk(uv.outputs[0], br.inputs["Vector"]); return br.outputs["Color"]


mat("tile", (1, 1, 1), extra=tiles)
mat("roofm", (0.44, 0.47, 0.5), "bitumen", 3.0, 0.6)       # orthophoto roof: mid blue-grey
mat("coping", (0.24, 0.25, 0.26))
mat("soffit", (0.62, 0.62, 0.6), "concrete_wall_006", 2.0, 0.5)
mat("glass", (0.3, 0.37, 0.41))
mat("curtain", (0.62, 0.64, 0.6))                          # the office windows: light vertical blinds behind the glass
mat("frame", (0.16, 0.17, 0.18))
mat("door", (0.2, 0.21, 0.22))
mat("green", (0.44, 0.75, 0.16))                           # the posts, struts and the town name
mat("board", (0.12, 0.12, 0.13))
mat("white", (0.95, 0.95, 0.94))
mat("led", (0.95, 0.6, 0.15))
mat("paver", (0.66, 0.66, 0.64), "concrete_wall_006", 1.5, 0.6)
mat("kerb", (0.74, 0.74, 0.72))
mat("yellow", (0.92, 0.75, 0.15))
mat("paint", (0.93, 0.93, 0.9))
mat("bench", (0.22, 0.23, 0.24))
mat("orange", (0.93, 0.33, 0.1))
mat("red", (0.8, 0.12, 0.1))
mat("planter", (0.55, 0.52, 0.48), "concrete_wall_006", 1.0, 0.6)
mat("shrub", (0.2, 0.33, 0.16))
mat("unit", (0.7, 0.71, 0.72), "box_profile_metal_sheet", 1.0, 0.5)

# ---------------- the station building (c5290) ----------------
# walls: the footprint less the entrance notch, white tiles to the roof; the roof slab spans the notch
slab(ccw([(0, 0), (20.87, 0), tuple(P1), tuple(Q), tuple(P2), tuple(W)]), ZT - 0.02, ZB, "tile", "box")
ONW = Vector((UNW.y, -UNW.x))
NOTCH = ccw([tuple(P1), tuple(P1 + ONE * 0.6), tuple(NC + ONE * 0.6 + ONW * 0.6), tuple(P2 + ONW * 0.6), tuple(P2), tuple(Q)])
slab(NOTCH, ZT - 0.02, ZT - 1.0, "tile", "notch")
quad([(*p, ZT - 1.01) for p in NOTCH][::-1], "soffit", "soffit")
# the canopy (c7167): one slab with the box's roof line, tiled fascia, concrete soffit
slab(ccw(CAN), ZT - 0.02, ZS, "tile", "canopy")
quad([(*p, ZS - 0.01) for p in ccw(CAN)][::-1], "soffit", "soffit")
ROOF = ccw([(20.87, 0), tuple(P1), tuple(P1 + ONE * 0.6), tuple(NC + ONE * 0.6 + ONW * 0.6), tuple(P2 + ONW * 0.6), tuple(P2), tuple(W), (-30.93, 11.08), (-30.42, -0.06)])
quad([(*p, ZT) for p in ROOF], "roofm", "roof")
for i in range(len(ROOF)):
    a, b = ROOF[i], ROOF[(i + 1) % len(ROOF)]
    beam((a[0], a[1], ZT + 0.03), (b[0], b[1], ZT + 0.03), 0.1, 0.16, "coping")
# roof plant: an air handler and two vents (orthophoto shows small boxes on the box's roof; a guess for the canopy part: none)
box(WORLD, 12.5, 14.3, 7.0, 8.2, ZT, ZT + 0.9, "unit")
for x, y in ((6.0, 9.0), (9.5, 4.0)):
    box(WORLD, x - 0.3, x + 0.3, y - 0.3, y + 0.3, ZT, ZT + 0.5, "unit")

# south-east face (the bus road): three office windows with blinds, two dark doors, the town name in spaced green capitals above
def window(F, u0, u1, z0, z1, g, glass="curtain"):
    box(F, u0 - 0.07, u1 + 0.07, -0.01, 0.04, g + z0 - 0.07, g + z1 + 0.07, "frame")
    box(F, u0, u1, -0.01, 0.05, g + z0, g + z1, glass)
    um = (u0 + u1) / 2; box(F, um - 0.03, um + 0.03, -0.01, 0.07, g + z0, g + z1, "frame")


for u0, u1 in ((4.0, 6.6), (7.4, 9.8), (10.6, 13.0)):
    window(SE, u0, u1, 1.05, 2.25, GZ((u0 + u1) / 2, 0))
for u0 in (14.6, 16.6):
    g = GZ(u0 + 0.5, 0); box(SE, u0, u0 + 1.0, -0.01, 0.05, g - 0.1, g + 2.15, "door")
    box(SE, u0 + 0.82, u0 + 0.9, 0.05, 0.08, g + 1.0, g + 1.05, "white")


def letter(F, ch, uc, zc, cap, d, m, name):
    t = text(ch, (0, 0, 0), 1.0, 0.04, m, name, align="CENTER", bold=0.02)
    xs = [v.co.x for v in t.data.vertices]; zs = [v.co.z for v in t.data.vertices]; k = cap / max(max(zs) - min(zs), 0.4)
    xm, zm = (max(xs) + min(xs)) / 2, (max(zs) + min(zs)) / 2
    for v in t.data.vertices: v.co = F.P(uc + (v.co.x - xm) * k, d - v.co.y, zc + (v.co.z - zm) * k)
    return t


TXT = []
for i, ch in enumerate("RASEINIAI"):
    u = 4.3 + i * 1.08; TXT.append(letter(SE, ch, u, GZ(u, 0) + 3.25, 0.42, 0.04, "green", "se%d" % i))
# north-east face (the street): a dark full-height strip with the name stacked in green, a planter of low shrubs along the wall
us = 7.8; gs = GZ(*(E + UNE * us))
box(NEF, us - 0.32, us + 0.32, -0.01, 0.05, gs - 0.1, ZT - 0.25, "board")
for i, ch in enumerate("RASEINIAI"):
    TXT.append(letter(NEF, ch, us, ZT - 0.75 - i * 0.52, 0.38, 0.06, "green", "ne%d" % i))
for a, b in ((0.6, 7.2), (8.4, 10.2)):
    g = GZ(*(E + UNE * ((a + b) / 2)))
    box(NEF, a, b, 0.0, 0.8, g - 0.1, g + 0.4, "planter")
    for k in range(int((b - a) / 0.7)):
        u = a + 0.35 + k * 0.7; h = 0.25 + 0.2 * ((k * 7) % 3) / 2
        box(NEF, u - 0.33, u + 0.33, 0.12, 0.7, g + 0.4, g + 0.4 + h, "shrub")
# the entrance notch: glass on both inner faces (doors facing the street), green struts under the slab's outer corner
NQ = Frame((P2.x, P2.y, 0), tuple((Q - P2).normalized()) + (0,), (UNE.x, UNE.y, 0))   # inner face facing north-east, u from P2 to Q
NP = Frame((Q.x, Q.y, 0), tuple((P1 - Q).normalized()) + (0,), (-UNW.x, -UNW.y, 0))   # inner face facing north-west, u from Q to P1
for F, Ln, door in ((NQ, (Q - P2).length, True), (NP, (P1 - Q).length, False)):
    g = GZ(*(Vector(F.o[:2]) + Vector(F.U[:2]) * Ln / 2))
    box(F, 0.05, Ln - 0.05, -0.02, 0.04, g - 0.2, ZT - 1.02, "glass")
    n = max(2, round(Ln / 1.25))
    for k in range(n + 1):
        u = 0.05 + (Ln - 0.1) * k / n; box(F, u - 0.04, u + 0.04, -0.02, 0.08, g - 0.2, ZT - 1.02, "frame")
    box(F, 0.05, Ln - 0.05, -0.02, 0.08, g + 2.3, g + 2.38, "frame")
    if door:
        um = Ln / 2; box(F, um - 1.0, um + 1.0, -0.02, 0.1, g + 2.1, g + 2.3, "frame"); box(F, um - 0.03, um + 0.03, -0.02, 0.1, g - 0.2, g + 2.1, "frame")
print("stotis entrance", [round(v, 2) for v in (P2 + (Q - P2) / 2)])
for f in (0.3, 0.75):
    top = NC + ONE * 0.3 - UNE * (f * 6.6); base = top + UNW * 1.8
    beam((base.x, base.y, GZ(base.x, base.y) - 0.1), (top.x, top.y, ZT - 1.0), 0.22, 0.22, "green")
# south-west face, under the canopy: tiled with a window and a service door on its south-east part, glazed hall wall and doors
# onto the platforms on its north-west part (the far end of the second photo)
g = GZ(-0.3, 4)
window(SWF, 1.4, 3.6, 1.05, 2.25, g)
box(SWF, 4.3, 5.3, -0.01, 0.05, g - 0.1, g + 2.15, "door")
LS = (W - Vector((0, 0))).length
box(SWF, 6.2, LS - 0.4, -0.02, 0.04, g - 0.2, ZS - 0.05, "glass")
for k in range(7):
    u = 6.2 + (LS - 6.6) * k / 6; box(SWF, u - 0.04, u + 0.04, -0.02, 0.08, g - 0.2, ZS - 0.05, "frame")
box(SWF, 6.2, LS - 0.4, -0.02, 0.08, g + 2.35, g + 2.43, "frame")
box(SWF, 9.0, 11.2, -0.02, 0.1, g + 2.15, g + 2.35, "frame"); box(SWF, 10.07, 10.13, -0.02, 0.1, g - 0.2, g + 2.15, "frame")

# ---------------- platforms, posts, bays ----------------
# Departures: the numbered bays 1..6 (south-west to north-east) face the north-west loop road, where the second photo stands and
# where the game's bus stops; the kerb is stepped. Arrivals: the south-east side under the canopy edge ("ATVYKIMO AIKSTELE" in the
# first photo), a plain kerb, entered from the street past the barriers.
CC = Vector((-30.93, 11.08)); EN = (W - CC).normalized(); OUTW = Vector((-EN.y, EN.x)); LN = (W - CC).length
NWF = Frame((W.x, W.y, 0), (-EN.x, -EN.y, 0), (OUTW.x, OUTW.y, 0))     # u from the box's west corner towards the south-west end, d out (NW)
nw = lambda u, d: tuple((W - EN * u + OUTW * d))
NB = 6; BW = LN / NB
UB = [LN - k * BW for k in range(NB + 1)]   # bay k (1..6) runs from u UB[k-1] (its south-west end) to UB[k]
KO, KI = 1.0, 0.2                           # each departure bay's kerb: 1.0 m out at its south-west end, 0.2 m at its north-east end
YS = -0.8                                   # arrivals kerb on the south-east side
PH = 0.14
PLAT = [(0, YS), (-30.42, YS), tuple(CC)]
for k in range(1, NB + 1):
    PLAT += [nw(UB[k - 1], KO), nw(UB[k], KI)]
PLAT += [tuple(W), (0, 0)]
slab(ccw(PLAT), lambda x, y: GZ(x, y) + PH, lambda x, y: GZ(x, y) - 0.2, "paver", "platform")
# pavement along the box's south-east face, to the barriers
slab(ccw([(0, 0), (20.87, 0), (20.87, -1.6), (0, -1.6)]), lambda x, y: GZ(x, y) + 0.1, lambda x, y: GZ(x, y) - 0.2, "paver", "walk")


def strip(a, b, inward, m, w0, w1):
    d = (b - a).normalized(); n = inward
    pa0, pb0, pa1, pb1 = a + n * w0, b + n * w0, a + n * w1, b + n * w1
    pts = [(*pa0, GZ(*pa0) + PH + 0.006), (*pb0, GZ(*pb0) + PH + 0.006), (*pb1, GZ(*pb1) + PH + 0.006), (*pa1, GZ(*pa1) + PH + 0.006)]
    up = (Vector(pts[1]) - Vector(pts[0])).cross(Vector(pts[3]) - Vector(pts[0])).z > 0
    quad(pts if up else pts[::-1], m, "kerbtop")


# the kerbs' top edge in light stone, a yellow warning strip on each departure bay
for k in range(1, NB + 1):
    a, b = Vector(nw(UB[k - 1], KO)), Vector(nw(UB[k], KI)); d = (b - a).normalized(); inw = Vector((d.y, -d.x))
    if inw.dot(OUTW) > 0: inw = -inw
    strip(a, b, inw, "kerb", 0.0, 0.18); strip(a, b, inw, "yellow", 0.35, 0.65)
strip(Vector((-30.42, YS)), Vector((0, YS)), Vector((0, 1)), "kerb", 0.0, 0.18)
# bay markings on the asphalt: a short white divider out from each step of the departure kerb
for k in range(NB + 1):
    for i in range(3):
        d0 = KO + 0.1 + i * 0.5; p0, p1 = Vector(nw(UB[k], d0)), Vector(nw(UB[k], d0 + 0.35)); e = EN * 0.06
        q = [p0 - e, p0 + e, p1 + e, p1 - e]; z = GZ(*p0) + 0.02
        quad([(*v, z) for v in q] if (q[1] - q[0]).cross(q[3] - q[0]) > 0 else [(*v, z) for v in q[::-1]], "paint", "marks")
# Y-shaped green posts, a row near each long edge, arms spread along the canopy; the north-west row carries the bay numbers
POSTS = []


def ypost(F, u, d, g):
    zk = g + 2.4
    box(F, u - 0.17, u + 0.17, d - 0.17, d + 0.17, g - 0.05, zk + 0.2, "green")
    for s in (-1, 1):
        beam(F.P(u, d, zk), F.P(u + s * 1.35, d, ZS + 0.05), 0.3, 0.3, "green", up=tuple(F.D))


for k in range(1, NB + 1):
    uc = (UB[k - 1] + UB[k]) / 2; p = nw(uc, -2.2); g = GZ(*p) + PH
    ypost(NWF, uc, -2.2, g); POSTS.append(tuple(round(v, 2) for v in p))
    box(NWF, uc - 0.25, uc + 0.25, -2.2 + 0.17, -2.2 + 0.22, g + 2.5, g + 3.0, "board")
    TXT.append(letter(NWF, str(k), uc, g + 2.75, 0.34, -2.2 + 0.24, "white", "bay%d" % k))
    xs = -30.42 + (k - 0.5) * 30.42 / NB; g = GZ(xs, 2.2) + PH
    ypost(SE, xs, -2.2, g); POSTS.append((round(xs, 2), 2.2))
print("stotis posts", POSTS)
# departure displays hung from the soffit beside the posts of bays 2 and 3 (the photo shows two), facing the bays
for k in (2, 3):
    uc = (UB[k - 1] + UB[k]) / 2 - 1.6; g = GZ(*nw(uc, -2.2))
    box(NWF, uc - 0.55, uc + 0.55, -2.27, -2.13, g + 3.0, g + 3.6, "board")
    box(NWF, uc - 0.5, uc + 0.5, -2.13, -2.11, g + 3.05, g + 3.55, "led")
    for s in (-0.4, 0.4):
        box(NWF, uc + s - 0.02, uc + s + 0.02, -2.22, -2.18, g + 3.6, ZS, "frame")
# benches under the canopy behind the departure posts, facing the bays (none were there before)
BENCH = []
for k in (1, 3, 5):
    u = UB[k]; p = nw(u, -3.4); g = GZ(*p) + PH
    box(NWF, u - 0.9, u + 0.9, -3.62, -3.17, g + 0.42, g + 0.47, "bench")
    box(NWF, u - 0.9, u + 0.9, -3.68, -3.62, g + 0.47, g + 0.88, "bench")
    for s in (-0.75, 0.75):
        box(NWF, u + s - 0.04, u + s + 0.04, -3.6, -3.2, g, g + 0.42, "bench")
    BENCH.append((tuple(round(v, 2) for v in nw(u - 0.9, -3.4)), tuple(round(v, 2) for v in nw(u + 0.9, -3.4))))
print("stotis benches", BENCH)
print("stotis wait", tuple(round(v, 2) for v in nw((UB[1] + UB[2]) / 2 + BW / 2, -5.0)))
# the arrivals sign on a post at the south-east kerb, by the box (plain lettering, as in the first photo)
g = GZ(1.2, -0.95)
box(WORLD, 1.17, 1.23, -0.98, -0.92, g - 0.1, g + 2.25, "frame")
box(WORLD, 0.75, 1.65, -1.0, -0.98, g + 1.75, g + 2.15, "white")
for i, line in enumerate(("ATVYKIMO", "AIKSTELE")):
    t = text(line, (1.2, -1.005, g + 2.0 - i * 0.17), 0.13, 0.004, "board", "arr%d" % i); TXT.append(t)
# the bus road's barriers at its entry from the street, both booms raised as in the photo
for y in (-5.7, -10.3):
    x = 23.6; g = GZ(x, y)
    box(WORLD, x - 0.18, x + 0.18, y - 0.18, y + 0.18, g - 0.1, g + 1.0, "orange")
    for i in range(7):
        box(WORLD, x - 0.05, x + 0.05, y - 0.05, y + 0.05, g + 1.0 + i * 0.5, g + 1.5 + i * 0.5, "red" if i % 2 else "white")

# ---------------- objects, atlas, export ----------------
objs = [make("h_" + m, A, m, coll) for m, A in ACC.items()]
objs += [make(n, A, m, coll, closed=n in ("box", "notch", "canopy", "platform", "walk")) for n, (A, m) in OBJ_ACC.items()]
objs += TXT
DENSE = {"roof": 0.06, "soffit": 0.12, "canopy": 0.45, "box": 0.55, "notch": 0.4, "platform": 0.15, "walk": 0.15, "kerbtop": 0.6, "marks": 1.0,
         "h_green": 0.8, "h_paint": 1.0, "h_frame": 1.2, "h_curtain": 1.0, "h_glass": 0.6, "h_door": 1.0, "h_board": 2.0, "h_led": 2.0,
         "h_white": 2, "h_bench": 1.5, "h_planter": 0.8, "h_shrub": 0.6, "h_orange": 2, "h_red": 2, "h_unit": 0.5, "h_coping": 0.5,
         **{t.name: 3.0 for t in TXT}}
GLOW = {"h_glass": "atlas_glow", "h_curtain": "atlas_glow", "h_led": "atlas_glow"}
S = 90
bake_export(objs, OUT, "stotis_raw.glb", DENSE, [(x, y, GZ(x, y) - 0.03) for x, y in ((-S, -S), (S, -S), (S, S), (-S, S))],
            GLOW, ao_dist=3.0, tag="stotis", margin=0.007)
print("stotis done", OUT)
