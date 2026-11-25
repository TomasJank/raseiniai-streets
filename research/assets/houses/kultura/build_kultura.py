# Raseinių rajono kultūros centras (OSM community_centre, game building c171), from the orthophoto, the LiDAR skeleton heights
# and street photos of its south-east and south-west faces (Mapillary 961796256720748, 1790921029021025, 847727804247276; not kept).
# usage: blender -b --python build_kultura.py -- OUT_DIR   (writes OUT_DIR/kultura_raw.glb; make.sh packs it)
# Frame (metres): X along the south-west face from the west end of the car-park front (footprint corner 12) to the south corner
# (corner 11, X = 32.13); Y into the building (north-east); Z up from the building's mid-slope ground (spec.y0). The ground falls
# 2.7 m from the east corner to the north-west porch.
# Plan: white plastered two-storey ring on the whole outline; foyer block on the north-west half; auditorium (14.8 m) and stage
# tower (19.4 m, LiDAR) in the middle; service wing to the south-east street with a loading door and outside steel stairs;
# a one-storey glazed porch on the north-west face (the entrance; no photo of that face: guessed), a one-storey bay with a
# large window on the car park.
import bpy, math, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "savivaldybe"))
from civickit import *
from mathutils import Vector

OUT = os.path.abspath(sys.argv[sys.argv.index("--") + 1]); os.makedirs(OUT, exist_ok=True)
US = list(range(-20, 56, 5)); NS = list(range(-20, 46, 5))
ROWS = [[0.09, -0.02, -0.13, -0.24, -0.39, -0.57, -0.76, -0.94, -1.11, -1.29, -1.46, -1.63, -1.79, -1.95, -2.11, -2.23],
        [0.32, 0.21, 0.10, -0.05, -0.24, -0.43, -0.61, -0.79, -0.97, -1.14, -1.31, -1.48, -1.64, -1.80, -1.96, -2.11],
        [0.56, 0.44, 0.29, 0.09, -0.09, -0.28, -0.46, -0.64, -0.82, -0.99, -1.16, -1.33, -1.50, -1.66, -1.82, -1.97],
        [0.79, 0.62, 0.43, 0.24, 0.05, -0.14, -0.32, -0.50, -0.68, -0.85, -1.02, -1.19, -1.35, -1.51, -1.67, -1.83],
        [0.97, 0.76, 0.57, 0.37, 0.19, 0.00, -0.18, -0.36, -0.54, -0.71, -0.88, -1.05, -1.21, -1.37, -1.53, -1.69],
        [1.12, 0.91, 0.70, 0.51, 0.32, 0.14, -0.05, -0.23, -0.40, -0.58, -0.75, -0.91, -1.08, -1.24, -1.40, -1.55],
        [1.26, 1.05, 0.85, 0.64, 0.45, 0.27, 0.09, -0.09, -0.27, -0.44, -0.61, -0.78, -0.94, -1.10, -1.26, -1.42],
        [1.41, 1.20, 0.99, 0.78, 0.58, 0.40, 0.21, 0.04, -0.14, -0.31, -0.48, -0.65, -0.81, -0.97, -1.13, -1.29],
        [1.54, 1.33, 1.13, 0.92, 0.72, 0.52, 0.34, 0.16, -0.01, -0.19, -0.36, -0.52, -0.69, -0.85, -1.00, -1.13],
        [1.68, 1.47, 1.26, 1.06, 0.86, 0.66, 0.46, 0.29, 0.11, -0.06, -0.23, -0.40, -0.56, -0.72, -0.84, -0.94],
        [1.82, 1.61, 1.40, 1.19, 0.99, 0.79, 0.60, 0.41, 0.23, 0.06, -0.11, -0.28, -0.44, -0.56, -0.66, -0.76],
        [1.95, 1.74, 1.53, 1.33, 1.12, 0.93, 0.73, 0.53, 0.35, 0.17, 0.01, -0.16, -0.28, -0.37, -0.47, -0.57],
        [2.08, 1.87, 1.66, 1.46, 1.26, 1.06, 0.86, 0.66, 0.47, 0.29, 0.12, 0.01, -0.09, -0.18, -0.28, -0.38],
        [2.21, 2.00, 1.79, 1.58, 1.38, 1.18, 0.99, 0.79, 0.60, 0.41, 0.29, 0.20, 0.10, 0.01, -0.09, -0.19]]
GZ = grid_ground(US, NS, ROWS, lambda x: 32.13 - x)
ZB = -2.5
# the outline in the model frame (footprint corners 0..19), without the north-west porch (16-17-18-19) and the car-park bay (12-13-14)
BASE = [(-15.04, 37.93), (-13.18, 40.01), (-5.13, 39.93), (-3.59, 38.33), (12.45, 39.31), (14.7, 37.33), (25.77, 37.37), (26.12, 38.93),
        (36.0, 38.13), (35.15, 24.46), (33.26, 24.34), (32.13, 0), (0, 0), (-12.33, 0), (-14.66, 2.5), (-13.98, 16.15), (-14.2, 25.26)]
PORCH = [(-13.98, 16.15), (-18.18, 19.17), (-17.29, 23.09), (-14.2, 25.26)]
BAY = [(0, 0), (-4.21, -4.48), (-8.24, -4.38), (-12.33, 0)]
ZR = 7.0            # the ring
coll = bpy.context.scene.collection
CP = Frame((0, 0, 0), (1, 0, 0), (0, 0, 1), (0, 1, 0))     # plan prisms: poly in (X, Y), d = Z


def solid(poly, z0, z1, m, obj=None):
    prism(CP, poly, z0, z1, m, obj)


def area(P):
    return sum(P[i][0] * P[(i + 1) % len(P)][1] - P[(i + 1) % len(P)][0] * P[i][1] for i in range(len(P))) / 2


def edges(P):
    """facade frames for every edge of a plan polygon: u along the edge, d outward, and the edge length"""
    s = 1 if area(P) > 0 else -1; out = []
    for i in range(len(P)):
        a, b = Vector((*P[i], 0)), Vector((*P[(i + 1) % len(P)], 0)); U = (b - a).normalized()
        D = Vector((U.y, -U.x, 0)) * s
        out.append((Frame(a, U, D), (b - a).length, a, b))
    return out


def flat_quad(pts, m, obj, up=True):
    """a horizontal quad facing up (or down)"""
    a = sum(pts[i][0] * pts[(i + 1) % 4][1] - pts[(i + 1) % 4][0] * pts[i][1] for i in range(4))
    quad(pts if (a > 0) == up else pts[::-1], m, obj)


def gz_on(F, u):
    p = F.P(u, 0, 0); return GZ(p.x, p.y)


# ---------------- materials ----------------
mat("wall", (0.9, 0.9, 0.88), "painted_plaster_wall", 2.5, 0.2)
mat("plinth", (0.55, 0.55, 0.54), "concrete_wall_006", 1.5, 0.5)
mat("coping", (0.78, 0.79, 0.8))
mat("roof", (0.42, 0.43, 0.44), "bitumen", 3.0, 0.6)
mat("wframe", (0.32, 0.33, 0.35))
mat("glass", (0.2, 0.26, 0.31))
mat("glassg", (0.2, 0.26, 0.31))
mat("door", (0.26, 0.27, 0.29), "corrugated_iron_02", 1.0, 0.6, rot=math.pi / 2)
mat("steel", (0.42, 0.44, 0.45))
mat("rail", (0.7, 0.71, 0.72))
mat("duct", (0.45, 0.55, 0.66))
mat("plant", (0.66, 0.67, 0.68), "box_profile_metal_sheet", 1.0, 0.5)
mat("canopy", (0.86, 0.86, 0.85))
mat("soffit", (0.6, 0.61, 0.62))
mat("paving", (0.6, 0.59, 0.57), "rough_concrete", 1.5, 0.5)
mat("stone", (0.62, 0.61, 0.59), "concrete_wall_008", 1.0, 0.6)

# ---------------- masses ----------------
MASS = [  # (plan polygon, top, coping height)
    (BASE, ZR),
    ([(-13.9, 2.6), (-4.5, 2.6), (-4.5, 30.0), (-13.9, 30.0)], 9.6),            # foyer block
    ([(-4.5, 5.0), (5.0, 5.0), (5.0, 34.0), (-4.5, 34.0)], 14.8),               # auditorium
    ([(5.0, 3.0), (16.5, 3.0), (16.5, 36.0), (5.0, 36.0)], 11.5),               # side stages round the tower
    ([(5.3, 7.0), (16.2, 7.0), (16.2, 32.0), (5.3, 32.0)], 19.4),               # stage tower
]
for k, (P, top) in enumerate(MASS):
    solid(P, ZB if k == 0 else ZR - 0.5, top, "wall", "m%d" % k)
    parapet(P, top, 0.35, 0.3, "coping")
    solid(P, top + 0.005, top + 0.03, "roof", "r%d" % k)
# thin roof railings on the tower and the auditorium (seen in the street photos)
for P, top in (MASS[4], MASS[2]):
    for F, L, a, b in edges(P):
        beam(F.P(0, -0.15, top + 1.1), F.P(L, -0.15, top + 1.1), 0.05, 0.05, "rail")
        for k in range(int(L / 2.4) + 1):
            p = F.P(k * L / int(L / 2.4), -0.15, 0)
            box(WORLD, p.x - 0.03, p.x + 0.03, p.y - 0.03, p.y + 0.03, top + 0.35, top + 1.1, "rail")
# ducts and plant between the auditorium and the tower (orthophoto), a hatch on the tower
for x0, x1, y0, y1, z0, z1, m in ((3.5, 6.5, 9, 30, 14.8, 15.8, "duct"), (-3.5, -1, 12, 16, 14.8, 16.2, "plant"), (-3.0, 0.5, 22, 25, 14.8, 15.9, "plant"),
                                  (10, 11.6, 18, 19.6, 19.4, 20.0, "plant"), (24, 27, 10, 13, ZR, ZR + 1.4, "plant"), (22, 25, 28, 31, ZR, ZR + 1.1, "plant")):
    box(WORLD, x0, x1, y0, y1, z0, z1, m)
# the car-park bay (one storey) and the north-west porch (one storey, glazed)
solid(BAY, ZB, 4.7, "wall", "bay"); parapet(BAY, 4.7, 0.3, 0.28, "coping"); solid(BAY, 4.705, 4.73, "roof", "rbay")
solid(PORCH, -1.6, 4.0, "glassg", "porch")
parapet(PORCH, 4.0, 0.45, 0.3, "coping")

# ---------------- facades ----------------
def plinth(P, top=0.45, name="plinth"):
    for F, L, a, b in edges(P):
        if L < 0.6: continue
        g = max(gz_on(F, 0), gz_on(F, L))
        box(F, -0.02, L + 0.02, -0.02, 0.03, ZB, g + top, "plinth", name)


plinth(BASE); plinth(BAY, name="plinth2")
E = edges(BASE)
FR = {i: E[i] for i in range(len(E))}
# south-east face (service wing on the street): a row of tall narrow first-floor windows, a few below, the loading door,
# two outside steel stairs up to first-floor doors
STAIRDOORS = {10: (8.6, 10.2), 8: (9.6, 11.2)}
for idx in (10, 8):                          # edges 33.26,24.34 -> 32.13,0 and 36,38.13 -> 35.15,24.46
    F, L, a, b = FR[idx]
    for k in range(int(L / 2.6)):
        u = 1.3 + k * 2.6
        if STAIRDOORS[idx][0] - 0.5 < u < STAIRDOORS[idx][1] + 0.5: continue
        g = gz_on(F, u)
        window(F, u - 0.4, u + 0.4, g + 4.1, g + 6.0, mull=False, glass="glassg" if k % 4 == 1 else "glass")
F, L, a, b = FR[10]
for u in (3.0, 9.0, 15.0):
    g = gz_on(F, u); window(F, u - 0.6, u + 0.6, g + 1.1, g + 2.5)
g = gz_on(F, 19.5)
box(F, 18.0, 21.4, -0.02, 0.06, g - 0.2, g + 3.6, "door")
box(F, 17.8, 21.6, 0.0, 0.12, g + 3.6, g + 3.85, "wframe")
print("kultura loading door at u", 19.5, "on edge", 10)
STAIRS = []
for idx, u0, dirn in ((10, 5.0, 1), (8, 6.0, 1)):
    F, L, a, b = FR[idx]
    g = gz_on(F, u0 + 4.0); top = g + 3.7; w = 1.1
    box(F, u0 + 3.6, u0 + 5.2, 0.0, w + 0.1, top - 0.12, top, "steel")              # landing at the first-floor door
    box(F, u0 + 3.9, u0 + 4.9, -0.02, 0.06, top, top + 2.1, "door")
    for k in range(12):
        z = g + (k + 1) * 3.7 / 12
        box(F, u0 + k * 0.3, u0 + k * 0.3 + 0.32, 0.05, w, z - 0.06, z, "steel")
    for d in (0.06, w):
        beam(F.P(u0, d, g + 0.9), F.P(u0 + 3.6, d, top + 0.9), 0.05, 0.05, "rail")
        beam(F.P(u0 + 3.6, d, top + 0.9), F.P(u0 + 5.2, d, top + 0.9), 0.05, 0.05, "rail")
        for k in range(4):
            p = F.P(u0 + k * 1.2, d, 0); zz = g + k * 1.2 / 3.6 * 3.7
            box(WORLD, p.x - 0.03, p.x + 0.03, p.y - 0.03, p.y + 0.03, zz, zz + 0.9, "rail")
    for uu in (u0 + 3.6, u0 + 5.2):                                                   # posts under the landing
        p = F.P(uu, w, 0); box(WORLD, p.x - 0.05, p.x + 0.05, p.y - 0.05, p.y + 0.05, g - 0.2, top - 0.12, "steel")
    STAIRS.append((idx, u0, u0 + 5.2, w + 0.1))
print("kultura stairs", [(i, round(u0, 2), round(u1, 2), w) for i, u0, u1, w in STAIRS])
# south-west face on the car park: mostly blank (photo); a large window near the bay and the bay's big window
F, L, a, b = FR[11]                          # 32.13,0 -> 0,0
for u in (24.0, 27.0):
    g = gz_on(F, u); window(F, u - 1.2, u + 1.2, g + 0.9, g + 3.4)
F, L, a, b = edges(BAY)[1]                   # the bay's south-west face
g = gz_on(F, L / 2); window(F, 0.4, L - 0.4, g + 0.6, g + 3.6, glass="glassg")
for u in (L * 0.25, L * 0.5, L * 0.75):
    box(F, u - 0.04, u + 0.04, 0.05, 0.1, g + 0.6, g + 3.6, "wframe")
# north-west: the foyer's tall windows above the porch, ground-floor windows beside it (guess: no photo of this face)
for idx in (14, 16):
    F, L, a, b = FR[idx]
    for k in range(int(L / 3.0)):
        u = 1.5 + k * 3.0; g = gz_on(F, u)
        window(F, u - 0.9, u + 0.9, g + 1.0, g + 3.0, glass="glassg" if k % 2 else "glass")
NWF = Frame(Vector((-13.9, 2.6, 0)), Vector((0, 1, 0)), Vector((-1, 0, 0)))
for k in range(9):
    u = 1.6 + k * 3.05; g = GZ(-13.9, 2.6 + u)
    window(NWF, u - 1.0, u + 1.0, 7.4, 9.0, glass="glassg" if k % 3 == 1 else "glass")
# porch: mullions on its three outer faces, a flat canopy, three steps down to the plaza
for F, L, a, b in edges(PORCH)[:3]:
    for k in range(int(L / 1.3) + 1):
        u = k * L / int(L / 1.3); g = gz_on(F, u)
        box(F, u - 0.05, u + 0.05, 0.0, 0.08, -1.6, 4.0, "wframe")
    box(F, 0, L, 0.0, 0.08, 2.6, 2.7, "wframe")
pc = [(-13.6, 14.6), (-19.7, 18.6), (-18.7, 24.7), (-13.6, 26.8)]
solid(pc, 3.7, 4.05, "canopy", "pcan")
flat_quad([(x, y, 3.68) for x, y in pc], "soffit", "psoff", up=False)
for F, L, a, b in edges(PORCH)[1:2]:
    gs = gz_on(F, L / 2); top = -0.6
    for k in range(3):
        box(F, -0.6, L + 0.6, k * 0.4, (k + 1) * 0.4, gs - 0.3, top - k * (top - gs) / 3, "stone", "psteps%d" % k)
    flat_quad([F.P(-2.0, 1.2, gs + 0.03), F.P(L + 2.0, 1.2, gs + 0.03), F.P(L + 2.0, 5.0, gs + 0.03), F.P(-2.0, 5.0, gs + 0.03)], "paving", "papron")
print("kultura porch front", [round(v, 2) for v in edges(PORCH)[1][2]], [round(v, 2) for v in edges(PORCH)[1][3]])
# north-east face on the park: two rows of windows (guess: no photo)
for idx in (1, 3, 5, 7):
    F, L, a, b = FR[idx]
    for k in range(int(L / 3.2)):
        u = 1.6 + k * 3.2; g = gz_on(F, u)
        for z0 in (1.0, 4.2):
            window(F, u - 0.7, u + 0.7, g + z0, g + z0 + 1.6, glass="glassg" if (k + int(z0)) % 5 == 0 else "glass")

# ---------------- objects, atlas, export ----------------
objs = [make("h_" + m, A, m, coll) for m, A in ACC.items()]
QUADS = {"psoff", "papron"}
objs += [make(n, A, m, coll, closed=n not in QUADS and not n.startswith("q_")) for n, (A, m) in OBJ_ACC.items()]
DENSE = {"m0": 0.25, "m1": 0.35, "m2": 0.3, "m3": 0.3, "m4": 0.3, "r0": 0.06, "r1": 0.1, "r2": 0.1, "r3": 0.1, "r4": 0.1,
         "h_coping": 0.5, "h_rail": 1.2, "h_wframe": 1.0, "q_glass": 0.8, "q_glassg": 1.0, "h_steel": 1.0, "porch": 0.8,
         "h_door": 1.2, "plinth": 0.4}
GLOW = {"q_glassg": "atlas_glow", "porch": "atlas_glow"}
S = 110
bake_export(objs, OUT, "kultura_raw.glb", DENSE, [(x, y, GZ(x, y) - 0.03) for x, y in ((-S, -S), (S, -S), (S, S), (-S, S))],
            GLOW, ao_dist=3.0, tag="kultura", margin=0.007)
print("kultura done", OUT)
