# The Lidl on Vilniaus g. (OSM "Lidl", game building c8100), opened 2026, from Mapillary dashcam frames of 2026-10-14 on
# Vilniaus g. (reference only, see research/reports/lmshops.md). No logo: the only lettering is the name in plain capitals.
# usage: blender -b --python build_lidl.py -- OUT_DIR      (writes OUT_DIR/lidl_raw.glb; make.sh packs it)
# Frame (metres): origin the east corner, X along the north-east face (Vilniaus g. side, 26 m out) to the north corner (39.5, 0),
# Y in (south-west), Z up from the game's ground at the origin. Outside the front is -Y; the car park is past X 40 (north-west).
import bpy, math, os, sys
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shopkit import *

OUT = os.path.abspath(sys.argv[sys.argv.index("--") + 1]); os.makedirs(OUT, exist_ok=True)
# the game's ground (GY) relative to the origin: rows Y -14..70 step 4, columns X -12..52 step 4 (tools/q.mjs)
GZ = ground([[0.41, 0.41, 0.41, 0.4, 0.4, 0.39, 0.37, 0.36, 0.34, 0.32, 0.3, 0.29, 0.29, 0.3, 0.3, 0.3, 0.3],
             [0.29, 0.29, 0.29, 0.29, 0.28, 0.27, 0.26, 0.25, 0.23, 0.21, 0.19, 0.17, 0.15, 0.13, 0.13, 0.14, 0.14],
             [0.17, 0.17, 0.17, 0.17, 0.17, 0.16, 0.15, 0.14, 0.13, 0.11, 0.09, 0.07, 0.05, 0.02, -0.01, -0.03, -0.02],
             [0.05, 0.05, 0.06, 0.06, 0.05, 0.05, 0.04, 0.03, 0.02, 0.01, -0.01, -0.03, -0.05, -0.07, -0.1, -0.12, -0.15],
             [-0.07, -0.06, -0.06, -0.06, -0.05, -0.06, -0.06, -0.07, -0.08, -0.09, -0.1, -0.12, -0.14, -0.16, -0.18, -0.21, -0.23],
             [-0.19, -0.18, -0.17, -0.16, -0.16, -0.16, -0.16, -0.17, -0.18, -0.19, -0.2, -0.21, -0.23, -0.25, -0.27, -0.29, -0.31],
             [-0.3, -0.29, -0.28, -0.27, -0.27, -0.26, -0.26, -0.27, -0.27, -0.28, -0.29, -0.3, -0.32, -0.33, -0.35, -0.38, -0.4],
             [-0.41, -0.39, -0.38, -0.37, -0.37, -0.36, -0.36, -0.36, -0.37, -0.37, -0.38, -0.39, -0.4, -0.42, -0.44, -0.46, -0.48],
             [-0.52, -0.5, -0.49, -0.48, -0.47, -0.46, -0.46, -0.46, -0.46, -0.46, -0.47, -0.47, -0.49, -0.5, -0.52, -0.55, -0.57],
             [-0.62, -0.6, -0.59, -0.57, -0.56, -0.56, -0.55, -0.55, -0.55, -0.55, -0.55, -0.56, -0.57, -0.58, -0.61, -0.64, -0.66],
             [-0.72, -0.7, -0.69, -0.67, -0.66, -0.65, -0.64, -0.63, -0.63, -0.63, -0.63, -0.64, -0.64, -0.67, -0.7, -0.73, -0.76],
             [-0.82, -0.8, -0.78, -0.76, -0.75, -0.74, -0.73, -0.72, -0.72, -0.71, -0.71, -0.71, -0.73, -0.76, -0.79, -0.82, -0.85],
             [-0.92, -0.9, -0.88, -0.86, -0.84, -0.83, -0.81, -0.8, -0.8, -0.79, -0.79, -0.79, -0.82, -0.85, -0.89, -0.92, -0.95],
             [-1.02, -0.99, -0.97, -0.95, -0.93, -0.91, -0.9, -0.89, -0.88, -0.87, -0.86, -0.87, -0.91, -0.95, -0.98, -1.02, -1.05],
             [-1.1, -1.08, -1.06, -1.03, -1.01, -0.99, -0.98, -0.96, -0.95, -0.94, -0.94, -0.97, -1.01, -1.04, -1.08, -1.11, -1.15],
             [-1.17, -1.15, -1.13, -1.12, -1.09, -1.07, -1.06, -1.04, -1.03, -1.02, -1.02, -1.06, -1.1, -1.14, -1.18, -1.21, -1.25],
             [-1.24, -1.22, -1.21, -1.19, -1.17, -1.15, -1.13, -1.11, -1.1, -1.09, -1.11, -1.16, -1.2, -1.24, -1.28, -1.32, -1.35],
             [-1.31, -1.3, -1.28, -1.27, -1.25, -1.23, -1.21, -1.19, -1.17, -1.16, -1.21, -1.25, -1.3, -1.34, -1.38, -1.42, -1.46],
             [-1.38, -1.37, -1.36, -1.35, -1.33, -1.31, -1.29, -1.27, -1.25, -1.26, -1.31, -1.35, -1.4, -1.44, -1.49, -1.53, -1.57],
             [-1.46, -1.45, -1.44, -1.43, -1.41, -1.4, -1.38, -1.36, -1.34, -1.38, -1.42, -1.46, -1.5, -1.55, -1.59, -1.63, -1.67],
             [-1.54, -1.53, -1.52, -1.51, -1.5, -1.48, -1.47, -1.45, -1.46, -1.49, -1.53, -1.57, -1.62, -1.66, -1.7, -1.74, -1.79],
             [-1.62, -1.61, -1.6, -1.59, -1.58, -1.57, -1.55, -1.54, -1.57, -1.61, -1.65, -1.69, -1.73, -1.77, -1.81, -1.85, -1.9]],
            -12, -14, 4, 4)

ZR = 7.5        # roof of the hall and the rear strip (LiDAR 7.5 at the front, 9.1 at the back where the ground is 1.6 m lower)
ZW = 6.2        # roof of the loading wing (LiDAR 7.8 over ground 1.6 m down)
ZG = 4.0        # top of the glazing = bottom of the dark fascia (the photos show the two about equally tall)
ZB = -2.4
MAIN = [(0, 0), (39.51, 0), (39.88, 42.31), (33.05, 42.31), (33.12, 57.08), (0.3, 57.1)]
WING = [(-4.98, 51.16), (0.3, 51.18), (0.3, 57.1), (8.16, 57.11), (8.2, 63.95), (-4.91, 63.98)]
NE = Frame((0, 0, 0), (1, 0, 0), (0, -1, 0))                              # the front, u = X, outside -Y
NWv = (Vector((39.88, 42.31)) - Vector((39.51, 0))).normalized()
NW = Frame((39.51, 0, 0), (NWv.x, NWv.y, 0), (NWv.y, -NWv.x, 0))          # the car park face, u from the north corner going in
SE = Frame((0.3, 57.1, 0), (-0.3 / 57.1, -1, 0), (-1, 0, 0))               # the east face, u from the back to the east corner (approx.)
coll = bpy.context.scene.collection

# ---------------- materials ----------------
mat("fascia", (0.2, 0.21, 0.23), extra=stripes((0.21, 0.22, 0.24), (0.12, 0.12, 0.13), 0.3, True, 0.03))     # dark ribbed metal
mat("panel", (0.6, 0.62, 0.63), extra=stripes((0.62, 0.63, 0.64), (0.47, 0.48, 0.5), 1.0, False, 0.01))     # grey sandwich panels (guess)
mat("roofm", (0.66, 0.67, 0.67), "bitumen", 3.0, 0.5)                    # light grey membrane (guess: the orthophoto is older)
mat("coping", (0.3, 0.31, 0.33))
mat("glass", (0.31, 0.35, 0.37))                                         # glazing with the lit shop behind it
mat("frame", (0.17, 0.18, 0.19))
mat("pier", (0.8, 0.8, 0.79))                                            # light grey corner pier and canopy
mat("plinth", (0.45, 0.45, 0.44), "concrete_wall_006", 1.5, 0.5)
mat("board", (0.06, 0.24, 0.6))
mat("yellow", (0.98, 0.84, 0.1))
mat("asphalt", (0.36, 0.36, 0.37), "bitumen", 4.0, 0.4)
mat("pavers", (0.62, 0.61, 0.59), "concrete_wall_006", 1.5, 0.5)
mat("paint", (0.92, 0.92, 0.9))

# ---------------- the building ----------------
slab(MAIN, ZR - 0.06, ZB, "fascia", "hall")
slab(WING, ZW - 0.06, ZB, "fascia", "wing")
# grey panels on the faces nobody photographed, below the fascia line (4 cm proud of the dark cladding)
def shell(poly, z1, m, obj, skip=()):
    """thin wall boxes along a polygon's edges (outside), from below the ground to z1"""
    poly = ccw(poly)
    for i in range(len(poly)):
        if i in skip: continue
        a, b = Vector(poly[i]), Vector(poly[(i + 1) % len(poly)]); d = (b - a).normalized(); n = Vector((d.y, -d.x))
        F = Frame((a.x, a.y, 0), (d.x, d.y, 0), (n.x, n.y, 0)); Ln = (b - a).length
        box(F, -0.04, Ln + 0.04, 0.0, 0.04, ZB + 0.1, z1, m, obj)
        box(F, -0.04, Ln + 0.04, 0.0, 0.07, ZB + 0.1, min(GZ(*a), GZ(*b)) + 0.35, "plinth", "plinth")


cm = ccw(MAIN)
front = [i for i in range(len(cm)) if Vector(cm[i]).length < 0.1][0]          # the edge starting at the east corner (the front)
nw = [i for i in range(len(cm)) if abs(cm[i][0] - 39.51) < 0.01][0]           # the edge starting at the north corner
print("lidl edges", cm, front, nw)
shell(MAIN, ZG, "panel", "panels", skip=(front, nw))
shell(WING, ZW - 1.2, "panel", "panels", skip=())
# the north-west (car park) face: glazing under the canopy, then panels
LNW = (Vector((39.88, 42.31)) - Vector((39.51, 0))).length
box(NW, 14.0, LNW + 0.04, 0.0, 0.04, ZB + 0.1, ZG, "panel", "panels")
box(NW, 14.0, LNW + 0.04, 0.0, 0.07, ZB + 0.1, GZ(39.7, 28) + 0.35, "plinth", "plinth")


def glazing(F, u0, u1, z0, step, doors=None):
    g = min(GZ(*F.P(u0, 0, 0)[:2]), GZ(*F.P(u1, 0, 0)[:2]))
    box(F, u0, u1, 0.0, 0.08, g - 0.3, ZG, "glass")
    box(F, u0, u1, 0.0, 0.12, g - 0.3, GZ(*F.P(u0, 0, 0)[:2]) + 0.12, "frame")                 # sill
    box(F, u0, u1, 0.0, 0.14, ZG - 0.14, ZG, "frame")                                         # head
    box(F, u0, u1, 0.0, 0.12, 2.95, 3.03, "frame")                                            # transom
    n = max(1, round((u1 - u0) / step))
    for k in range(n + 1):
        u = u0 + (u1 - u0) * k / n; box(F, u - 0.04, u + 0.04, 0.0, 0.13, g - 0.3, ZG, "frame")
    if doors:
        a, b = doors; box(F, a, b, 0.0, 0.16, 2.4, 2.55, "frame"); box(F, (a + b) / 2 - 0.03, (a + b) / 2 + 0.03, 0.0, 0.16, g, 2.4, "frame")


# front (north-east) face: full-length glazing in 1.25 m bays between a dark east pier and the light grey north-corner pier
box(NE, -0.04, 0.6, 0.0, 0.06, ZB + 0.1, ZG, "fascia", "piers")
glazing(NE, 0.6, 38.7, 0, 1.25)
box(NE, 38.7, 39.6, 0.0, 0.1, ZB + 0.1, ZG, "pier", "piers")
# north-west face: the entrance under the canopy (guess: doors 5.5..8.5 m in; no frame looks at this face)
box(NW, -0.1, 0.6, 0.0, 0.1, ZB + 0.1, ZG, "pier", "piers")
glazing(NW, 0.6, 14.0, 0, 1.4, doors=(5.5, 8.5))
# the roof: membrane, a low parapet with dark coping round the hall and the wing
quad([(*p, ZR - 0.02) for p in ccw(MAIN)], "roofm", "roof")
quad([(*p, ZW - 0.02) for p in ccw(WING)], "roofm", "roof")
for poly, z in ((MAIN, ZR), (WING, ZW)):
    poly = ccw(poly)
    for i in range(len(poly)):
        a, b = poly[i], poly[(i + 1) % len(poly)]
        beam((a[0], a[1], z + 0.12), (b[0], b[1], z + 0.12), 0.28, 0.3, "coping")
# the entrance canopy: a light grey slab past the north corner over the north-west face (seen from both ends of the front;
# depth, length and the two slim posts are guesses)
CAN = [(37.8, -1.4), (45.6, -1.4), (45.6, 14.6), (39.6, 14.6)]
slab(CAN, ZG + 0.62, ZG + 0.02, "pier", "canopy")
POSTS = []
for x, y in ((45.2, -1.0), (45.2, 14.2)):
    g = GZ(x, y); box(WORLD, x - 0.1, x + 0.1, y - 0.1, y + 0.1, g - 0.2, ZG + 0.05, "pier"); POSTS.append((x, y))
print("lidl posts", POSTS)
# the front: a pavement along the glass and one row of parking bays out to the drive (cars stand there in the photos)
slab([(-0.6, -1.6), (39.6, -1.6), (39.6, 0), (-0.6, 0)], lambda x, y: GZ(x, y) + 0.12, lambda x, y: GZ(x, y) - 0.3, "pavers", "apron")
slab([(-0.6, -6.3), (39.6, -6.3), (39.6, -1.6), (-0.6, -1.6)], lambda x, y: GZ(x, y) + 0.03, lambda x, y: GZ(x, y) - 0.3, "asphalt", "apron")
for k in range(16):
    x = 0.5 + k * 2.5; quad([(x - 0.06, -6.0, GZ(x, -6) + 0.045), (x + 0.06, -6.0, GZ(x, -6) + 0.045), (x + 0.06, -1.9, GZ(x, -2) + 0.045), (x - 0.06, -1.9, GZ(x, -2) + 0.045)], "paint", "marks")
# the name: plain yellow capitals on a plain blue board, high on the front near the north corner
TXT = []
box(NE, 33.2, 36.6, 0.06, 0.2, ZG + 0.25, ZR - 0.2, "board")
word(NE, "LIDL", 33.2 + (3.4 - 4 * 0.9 * 0.72) / 2, (ZG + ZR) / 2 + 0.02, 0.9, 0.21, "yellow", "nm", TXT)

# ---------------- objects, atlas, export ----------------
objs = [make("h_" + m, A, m, coll) for m, A in ACC.items()]
objs += [make(n, A, m, coll, closed=n not in ("roof", "marks")) for n, (A, m) in OBJ_ACC.items()]
objs += TXT
DENSE = {"hall": 0.5, "wing": 0.4, "panels": 0.5, "plinth": 0.3, "roof": 0.05, "canopy": 0.4, "piers": 0.6, "apron": 0.08, "marks": 0.6,
         "h_glass": 0.5, "h_frame": 1.0, "h_coping": 0.4, "h_board": 1.5, "h_pier": 0.8, **{t.name: 3.0 for t in TXT}}
GLOW = {"h_glass": "atlas_glow", "h_board": "atlas_glow", **{t.name: "atlas_glow" for t in TXT}}
S = 110
bake_export(objs, OUT, "lidl_raw.glb", DENSE, [(x, y, GZ(x, y) - 0.03) for x, y in ((-S, -S), (S, -S), (S, S), (-S, S))],
            GLOW, ao_dist=3.0, tag="lidl", margin=0.007)
print("lidl done", OUT)
