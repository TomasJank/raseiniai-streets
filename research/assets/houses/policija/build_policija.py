# Raseinių rajono policijos komisariatas (OSM police, game building c2158), from Mapillary street frames and 2015 panoramas
# (refs/landmarks/policija/), the orthophoto and the LiDAR parts in the page. Plain lettering only: "POLICIJA" on the green sign,
# no emblem. Plan and evidence: research/reports/lmpublic.md.
# usage: blender -b --python build_policija.py -- OUT_DIR      (writes OUT_DIR/policija_raw.glb; make.sh packs it)
# Frame (metres): origin footprint corner 4 (the south corner), X along the south-east face (the front, on Maironio g.) to corner 3
# (X = 33.03), Y into the building (north-west), Z up from the spec's mid-slope ground y0. Outside the front is -Y.
import bpy, math, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "savivaldybe"))
from civickit import *

OUT = os.path.abspath(sys.argv[sys.argv.index("--") + 1]); os.makedirs(OUT, exist_ok=True)
FW, FD = 33.03, 13.6            # main wing; north-east end steps out to XE for Y YS..FD
XE, YS = 35.27, 5.82
NX0, NY1 = 19.5, 30.0           # north block X NX0..XE, Y FD..NY1
US = list(range(-20, 56, 5)); NS = list(range(-20, 46, 5))
ROWS = [[-0.96, -0.79, -0.61, -0.43, -0.25, -0.07, 0.16, 0.39, 0.62, 0.85, 1.09, 1.32, 1.55, 1.78, 2.01, 2.24],
        [-1.03, -0.86, -0.68, -0.5, -0.32, -0.14, 0.05, 0.28, 0.51, 0.74, 0.97, 1.21, 1.44, 1.67, 1.9, 2.13],
        [-1.1, -0.93, -0.75, -0.57, -0.39, -0.21, -0.02, 0.18, 0.4, 0.63, 0.86, 1.09, 1.33, 1.56, 1.79, 1.94],
        [-1.17, -1, -0.83, -0.65, -0.47, -0.28, -0.09, 0.1, 0.3, 0.52, 0.75, 0.98, 1.21, 1.45, 1.61, 1.76],
        [-1.25, -1.08, -0.91, -0.73, -0.55, -0.36, -0.17, 0.02, 0.22, 0.42, 0.64, 0.87, 1.1, 1.27, 1.43, 1.58],
        [-1.33, -1.16, -0.99, -0.81, -0.63, -0.44, -0.26, -0.06, 0.13, 0.33, 0.54, 0.76, 0.93, 1.09, 1.25, 1.41],
        [-1.42, -1.25, -1.07, -0.9, -0.72, -0.53, -0.34, -0.15, 0.05, 0.25, 0.45, 0.6, 0.76, 0.92, 1.08, 1.23],
        [-1.51, -1.34, -1.16, -0.99, -0.81, -0.62, -0.43, -0.24, -0.04, 0.15, 0.32, 0.46, 0.6, 0.75, 0.91, 1.06],
        [-1.6, -1.43, -1.26, -1.08, -0.9, -0.71, -0.53, -0.33, -0.14, 0.03, 0.17, 0.32, 0.46, 0.59, 0.74, 0.9],
        [-1.7, -1.53, -1.35, -1.18, -1, -0.81, -0.62, -0.43, -0.26, -0.11, 0.04, 0.18, 0.32, 0.46, 0.59, 0.73],
        [-1.8, -1.63, -1.46, -1.28, -1.1, -0.91, -0.73, -0.55, -0.4, -0.24, -0.09, 0.05, 0.19, 0.33, 0.46, 0.59],
        [-1.9, -1.73, -1.56, -1.38, -1.2, -1.02, -0.84, -0.68, -0.52, -0.37, -0.22, -0.08, 0.06, 0.2, 0.33, 0.46],
        [-2, -1.84, -1.67, -1.49, -1.31, -1.14, -0.97, -0.81, -0.65, -0.49, -0.34, -0.2, -0.06, 0.08, 0.21, 0.34],
        [-2.05, -1.94, -1.78, -1.6, -1.43, -1.26, -1.09, -0.93, -0.77, -0.61, -0.46, -0.32, -0.18, -0.04, 0.09, 0.22]]
GZ = grid_ground(US, NS, ROWS, lambda x: x)   # GY - y0, sampled in the page (tools/q.mjs)
ZB = -1.6                       # walls start below the lowest ground
ZF = 0.7                        # ground floor at the entrance end
ZP = 12.5                       # main wing parapet top (LiDAR 12.3..12.5 above the ground)
ZN = 8.9                        # north block parapet (LiDAR 8.8)
ZL = 0.55                       # plinth top
ROW = [(1.6, 3.4), (5.2, 7.0), (8.8, 10.6)]   # window rows: ground, first, second floor
coll = bpy.context.scene.collection
FRONT = Frame((0, 0, 0), (1, 0, 0), (0, -1, 0))                 # south-east face, out = -Y
SWF = Frame((0, 0, 0), (0, 1, 0), (-1, 0, 0))                   # south-west end, u = Y, out = -X
NEF = Frame((XE, 0, 0), (0, 1, 0), (1, 0, 0))                   # north-east end of the main wing past the step, out = +X

mat("wall", (0.9, 0.9, 0.87), "plaster_grey_04", 2.0, 0.18)
mat("brownp", (0.42, 0.33, 0.28), "painted_plaster_wall", 1.0, 0.25)   # the brown panels between the windows
mat("dark", (0.33, 0.25, 0.21), "brick_wall_09", 1.5, 0.35)          # dark section of the north-east end (finish guessed)
mat("plinth", (0.4, 0.33, 0.28), "concrete_wall_006", 1.5, 0.4)
mat("wframe", (0.94, 0.94, 0.93))
mat("glass", (0.22, 0.27, 0.31))
mat("glassg", (0.22, 0.27, 0.31))   # the same glass, lit at night
mat("door", (0.18, 0.2, 0.22))
mat("roofm", (0.47, 0.47, 0.46), "bitumen", 3.0, 0.6)               # orthophoto: light grey main roof
mat("roofn", (0.33, 0.34, 0.35), "bitumen", 3.0, 0.6)               # darker north block roof
mat("coping", (0.72, 0.73, 0.73))
mat("unit", (0.8, 0.81, 0.81))
mat("canopy", (0.62, 0.64, 0.65))
mat("soffit", (0.9, 0.9, 0.89))
mat("metal", (0.6, 0.62, 0.63), "box_profile_metal_sheet", 0.5, 0.4)
mat("green", (0.05, 0.42, 0.25))
mat("white", (0.95, 0.95, 0.95))
mat("board", (0.85, 0.85, 0.83))
mat("stone", (0.6, 0.59, 0.57), "concrete_wall_008", 1.0, 0.6)
mat("rail", (0.72, 0.73, 0.74))
mat("pole", (0.92, 0.92, 0.92))
mat("acu", (0.86, 0.87, 0.87))
mat("flag_y", (0.99, 0.73, 0.0)); mat("flag_g", (0.0, 0.42, 0.27)); mat("flag_r", (0.76, 0.15, 0.2))
mat("flag_b", (0.0, 0.2, 0.58)); mat("flag_d", (0.08, 0.16, 0.38))

# ---------------- masses ----------------
ZR, ZNR = ZP - 0.4, ZN - 0.35   # roof levels behind the parapets
OUTL = [(0, 0), (FW, 0), (FW, YS), (XE, YS), (XE, FD), (0, FD)]          # main wing, counter-clockwise from above
NOUT = [(NX0, FD), (XE, FD), (XE, NY1), (NX0, NY1)]


def edges(poly):
    for i in range(len(poly)):
        a, b = poly[i], poly[(i + 1) % len(poly)]; d = (b[0] - a[0], b[1] - a[1]); Ln = math.hypot(*d)
        yield Frame((a[0], a[1], 0), (d[0] / Ln, d[1] / Ln, 0), (d[1] / Ln, -d[0] / Ln, 0)), Ln   # D points out


box(WORLD, 0, FW, 0, FD, ZB, ZR, "wall")
box(WORLD, FW - 0.3, XE, YS, FD, ZB, ZR, "wall", "step")
box(WORLD, NX0, XE, FD - 0.3, NY1, ZB, ZNR, "wall", "nblock")
for poly, z0, z1 in ((OUTL, ZR - 0.01, ZP), (NOUT, ZNR - 0.01, ZN)):
    for F, Ln in edges(poly):
        if poly is NOUT and F.o.y == FD and F.U.x > 0.5: continue                            # the side against the main wing
        box(F, -0.01, Ln + 0.01, -0.25, 0.0, z0, z1, "wall", "parapets")
box(WORLD, XE - 0.3, XE + 0.03, 9.0, FD, ZB, ZP + 0.1, "dark")       # dark section of the north-east end
quad([(0, 0, ZR + 0.01), (FW, 0, ZR + 0.01), (FW, FD, ZR + 0.01), (0, FD, ZR + 0.01)], "roofm", "roof")
quad([(FW, YS, ZR + 0.01), (XE, YS, ZR + 0.01), (XE, FD, ZR + 0.01), (FW, FD, ZR + 0.01)], "roofm", "roof")
quad([(NX0, FD, ZNR + 0.01), (XE, FD, ZNR + 0.01), (XE, NY1, ZNR + 0.01), (NX0, NY1, ZNR + 0.01)], "roofn", "nroof")
parapet(OUTL, ZP, 0.12, 0.34, "coping"); parapet(NOUT, ZN, 0.12, 0.34, "coping")
for x, y, w, d, h in ((6.0, 7.0, 1.4, 1.2, 0.9), (13.0, 6.0, 1.0, 1.0, 0.7), (17.5, 9.0, 2.0, 1.4, 1.1), (27.0, 8.0, 1.2, 1.2, 0.8), (25.0, 22.0, 1.5, 1.5, 0.9)):
    z = ZNR if y > FD else ZR
    box(WORLD, x - w / 2, x + w / 2, y - d / 2, y + d / 2, z, z + h, "unit")
# brown plinth on the photographed faces and plain faces alike
for F, u0, u1 in ((FRONT, -0.02, FW + 0.02), (SWF, -0.02, FD + 0.02)):
    box(F, u0, u1, -0.02, 0.03, ZB, ZL, "plinth", "plinths")
for a, b in (((FW, 0), (FW, YS)), ((FW, YS), (XE, YS)), ((XE, YS), (XE, 9.0)), ((XE, FD), (XE, NY1)), ((XE, NY1), (NX0, NY1)), ((NX0, NY1), (NX0, FD)), ((NX0, FD), (0, FD))):
    d = (b[0] - a[0], b[1] - a[1]); L_ = math.hypot(*d); F = Frame((a[0], a[1], 0), (d[0] / L_, d[1] / L_, 0), (d[1] / L_, -d[0] / L_, 0))
    box(F, -0.02, L_ + 0.02, -0.02, 0.03, ZB, ZL, "plinth", "plinths")

# ---------------- south-east face: window bands with brown panels ----------------
W0, WW, BW, NW = 1.57, 1.3, 0.9, 14          # first window, window width, brown panel width, count
XG0, XG1 = 23.5, 32.9                         # glazed entrance zone on the ground floor
LIT = {(2, 1), (5, 2), (9, 1), (11, 2), (12, 0), (7, 0)}
for r, (z0, z1) in enumerate(ROW):
    for k in range(NW):
        x0 = W0 + k * (WW + BW)
        if r == 0 and x0 + WW > XG0: continue
        window(FRONT, x0, x0 + WW, z0, z1, glass="glassg" if (k, r) in LIT else "glass", mull=False)
        box(FRONT, x0 + WW / 2 - 0.03, x0 + WW / 2 + 0.03, 0.02, 0.06, z0, z1, "wframe")
        if k < NW - 1 and not (r == 0 and x0 + WW + BW > XG0):
            box(FRONT, x0 + WW + 0.08, x0 + WW + BW - 0.08, -0.01, 0.03, z0 - 0.1, z1 + 0.1, "brownp")

# ---------------- entrance at the north-east end of the front ----------------
g = GZ(28, -1)
box(WORLD, XG0 - 0.3, FW + 0.2, -2.3, 0.0, g - 0.4, ZF, "stone", "landing")               # paved landing, one low step
box(FRONT, XG0, XG1, 0.0, 0.04, ZF, 3.25, "wframe")
for x0, x1 in ((XG0 + 0.12, 25.9), (26.0, 28.4), (28.5, 29.2), (30.4, 31.3)):
    face(FRONT, x0, x1, ZF + 0.1, 3.1, 0.05, "glassg", "q_glassg")
box(FRONT, 29.3, 30.3, 0.04, 0.08, ZF + 0.6, 2.6, "board")                               # notice board
box(FRONT, 31.4, XG1, 0.04, 0.06, ZF, 3.1, "white")                                      # white pier at the corner
for x in (27.2,):
    box(FRONT, x - 0.03, x + 0.03, 0.05, 0.08, ZF, 2.9, "wframe")
box(FRONT, 26.0, 28.4, 0.05, 0.08, 2.85, 2.95, "wframe")
# canopy: thin flat slab with a light metal edge, white underside, no posts
CY = -2.2; CZ = 3.45
box(WORLD, XG0 - 0.2, FW + 0.25, CY, 0.0, CZ, CZ + 0.22, "canopy")
quad([(XG0 - 0.2, CY, CZ - 0.01), (XG0 - 0.2, 0, CZ - 0.01), (FW + 0.25, 0, CZ - 0.01), (FW + 0.25, CY, CZ - 0.01)], "soffit", "csoff")
# ramp handrail at the north-east end of the landing
for y in (-2.1, -0.4):
    box(WORLD, FW + 0.05, FW + 0.1, y - 0.025, y + 0.025, g, ZF + 0.95, "rail")
beam((FW + 0.08, -2.1, ZF + 0.95), (FW + 0.08, -0.4, ZF + 0.95), 0.05, 0.05, "rail")
# the sign: green box, plain white capitals, on the wall above the right half of the canopy
SX0, SX1, SZ0, SZ1 = 28.2, 30.6, 3.9, 4.45
box(FRONT, SX0, SX1, 0.0, 0.16, SZ0, SZ1, "green")
CAP = 0.3
t = text("POLICIJA", (0, 0, 0), 1.0, 0.02, "white", "sign", align="LEFT", bold=0.02)
xs = [v.co.x for v in t.data.vertices]; zs = [v.co.z for v in t.data.vertices]; k = CAP / (max(zs) - min(zs))
x0 = (SX0 + SX1) / 2 - (max(xs) - min(xs)) * k / 2; zc = (SZ0 + SZ1) / 2 - CAP / 2
for v in t.data.vertices: v.co = FRONT.P(x0 + (v.co.x - min(xs)) * k, 0.17 - v.co.y, zc + (v.co.z - min(zs)) * k)
print("policija sign", round(x0, 2), round(x0 + (max(xs) - min(xs)) * k, 2))
# air-conditioning units on the wall above the entrance
for x, z in ((23.9, 4.6), (24.9, 4.6), (25.9, 4.45), (31.6, 4.0)):
    box(FRONT, x - 0.42, x + 0.42, 0.0, 0.32, z, z + 0.62, "acu")

# ---------------- south-west end: porch at the south corner, window pairs further on ----------------
PY0, PY1, PD = 0.5, 3.9, 1.2
gp = GZ(-0.5, 2.0)
box(SWF, PY0, PY1, 0.0, PD, gp - 0.3, 0.15, "stone", "plinths")                         # landing
box(SWF, PY0 + 0.6, PY1 - 0.6, PD, PD + 0.35, gp - 0.3, (gp + 0.15) / 2, "stone", "plinths")   # one step
box(SWF, PY0, PY1, 0.0, PD, 2.7, 3.15, "white")                                          # fascia box
prism(SWF, [(PY0 - 0.15, 3.15), (PY1 + 0.15, 3.15), ((PY0 + PY1) / 2, 3.7)], -0.02, PD + 0.15, "metal", "proof")   # metal roof (hipped in the photo)
box(SWF, 1.7, 2.7, 0.0, 0.05, 0.15, 2.4, "door")
box(SWF, 1.62, 2.78, -0.01, 0.04, 0.15, 2.48, "wframe")
for r, (z0, z1) in enumerate(ROW):
    for y0 in (5.7, 8.0):
        window(SWF, y0, y0 + 1.3, z0, z1, mull=False, glass="glassg" if (r, y0) == (1, 8.0) else "glass")
    box(SWF, 7.08, 7.92, -0.01, 0.03, z0 - 0.1, z1 + 0.1, "brownp")

# ---------------- north-east end past the step: stair windows in four rows ----------------
for z0, z1 in ((1.5, 2.8), (3.8, 6.4), (7.3, 9.7), (10.8, 11.9)):
    for y0 in (6.3, 7.6):
        window(NEF, y0, y0 + 1.1, z0, z1, mull=False)

# ---------------- flagpoles in front of the entrance end (places guessed from the photos' order) ----------------
POLES = [(33.8, -3.0, ("flag_d",)), (36.0, -5.5, ("flag_b",)), (38.2, -8.0, ("flag_y", "flag_g", "flag_r"))]
for x, y, fl in POLES:
    gq = GZ(x, y)
    box(WORLD, x - 0.06, x + 0.06, y - 0.06, y + 0.06, gq - 0.2, gq + 8.0, "pole")
    box(WORLD, x - 0.18, x + 0.18, y - 0.18, y + 0.18, gq - 0.2, gq + 0.2, "stone")
    for k, m in enumerate(fl):
        hg = 1.2 / len(fl)
        box(WORLD, x - 0.015, x + 0.015, y + 0.07, y + 1.9, gq + 7.85 - (k + 1) * hg, gq + 7.85 - k * hg, m)
print("policija poles", [(p[0], p[1]) for p in POLES])

# ---------------- objects, atlas, export ----------------
objs = [make("h_" + m, A, m, coll) for m, A in ACC.items()]
QUADS = {"roof", "nroof", "csoff"}
objs += [make(n, A, m, coll, closed=n not in QUADS and not n.startswith("q_")) for n, (A, m) in OBJ_ACC.items()]
objs.append(bpy.data.objects["sign"])
DENSE = {"roof": 0.12, "nroof": 0.12, "parapets": 0.4, "h_wall": 0.4, "step": 0.4, "nblock": 0.3, "h_dark": 0.5, "h_brownp": 1.0,
         "h_wframe": 1.0, "q_glass": 0.8, "q_glassg": 1.0, "h_coping": 0.6, "plinths": 0.5, "h_unit": 0.5, "h_canopy": 0.8,
         "csoff": 0.5, "h_green": 2.5, "sign": 5, "h_acu": 1.2, "h_board": 1.5, "h_white": 1.2, "h_door": 1.2, "proof": 1.0,
         "landing": 0.5, "h_rail": 1.5, "h_pole": 1.5, "h_stone": 0.8, **{"h_flag_" + c: 3 for c in "ygrbd"}}
GLOW = {"q_glassg": "atlas_glow", "h_glassg": "atlas_glow", "h_green": "atlas_sign", "sign": "atlas_sign"}
S = 70
bake_export(objs, OUT, "policija_raw.glb", DENSE, [(x, y, GZ(x, y) - 0.03) for x, y in ((-S, -S), (S, -S), (S, S), (-S, S))],
            GLOW, ao_dist=3.0, tag="policija", margin=0.007)
print("policija done", OUT)
