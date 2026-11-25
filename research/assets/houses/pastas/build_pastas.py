# The post office building, Maironio g. 8 (game building c2683; the OSM node "Raseinių paštas" is inside it), from the orthophoto,
# LiDAR and street photos (Mapillary 2015 panoramas 2873320206215250 / 255203872959894 / 966079834136678, Mapillary 2025-26 dashcam
# 1308208114440138 / 1110984577779945, Commons "2022, Smetonos ąžuolas, Raseiniai.JPG"; see research/reports/lmpost.md).
# usage: blender -b --python build_pastas.py -- OUT_DIR   (writes OUT_DIR/pastas_raw.glb; make.sh packs it)
# Frame (metres): X along the front (north-west face) from its north-east end (footprint corner 1) to its south-west end (corner 0,
# X = 50.2); Y into the building; Z up from the game's mid-slope ground (spec.y0). Seen from the street X runs left to right.
import bpy, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from civickit import *

OUT = os.path.abspath(sys.argv[sys.argv.index("--") + 1]); os.makedirs(OUT, exist_ok=True)
L, D = 50.2, 12.4
US = list(range(-10, 61, 5)); NS = list(range(-15, 26, 5))
ROWS = [[1.38, 1.2, 1.03, 0.85, 0.67, 0.49, 0.32, 0.14, -0.04, -0.22, -0.4, -0.63, -0.84, -1.06, -1.26],
        [1.4, 1.21, 1.03, 0.85, 0.68, 0.5, 0.32, 0.14, -0.04, -0.22, -0.44, -0.66, -0.88, -1.09, -1.3],
        [1.42, 1.23, 1.04, 0.86, 0.68, 0.51, 0.33, 0.15, -0.03, -0.24, -0.47, -0.7, -0.92, -1.14, -1.35],
        [1.45, 1.25, 1.06, 0.87, 0.69, 0.51, 0.33, 0.16, -0.05, -0.28, -0.52, -0.74, -0.97, -1.18, -1.39],
        [1.47, 1.27, 1.08, 0.89, 0.7, 0.52, 0.34, 0.15, -0.09, -0.33, -0.57, -0.79, -1.02, -1.24, -1.45],
        [1.49, 1.29, 1.1, 0.91, 0.72, 0.53, 0.35, 0.1, -0.14, -0.38, -0.62, -0.85, -1.07, -1.29, -1.51],
        [1.51, 1.31, 1.12, 0.92, 0.73, 0.55, 0.31, 0.05, -0.2, -0.44, -0.68, -0.91, -1.14, -1.36, -1.57],
        [1.52, 1.32, 1.13, 0.94, 0.75, 0.52, 0.26, 0, -0.26, -0.51, -0.74, -0.98, -1.2, -1.43, -1.64],
        [1.53, 1.34, 1.14, 0.95, 0.74, 0.47, 0.21, -0.05, -0.31, -0.57, -0.82, -1.05, -1.28, -1.5, -1.72]]
GZ = grid_ground(US, NS, ROWS, lambda x: x)
ZB = -2.0                       # walls start below the lowest corner
FL = [1.6, 4.5, 7.4, 10.3]      # floor levels; roof at ZR, coping to ZR + 0.3 (LiDAR 13.5)
ZR = 13.2
BW = L / 13                     # 13 window bays on the long faces
GX0, GX1, GP = 19.3, L - 0.25, 0.6   # glass curtain wall: X range, how far it stands proud of the wall
GZ0, GZ1 = 1.45, 7.6
coll = bpy.context.scene.collection
FRONT = Frame((0, 0, 0), (1, 0, 0), (0, -1, 0))
CW = Frame((0, -GP, 0), (1, 0, 0), (0, -1, 0))
BACK = Frame((0, D, 0), (1, 0, 0), (0, 1, 0))
NEF = Frame((0, 0, 0), (0, 1, 0), (-1, 0, 0))
SWF = Frame((L, 0, 0), (0, 1, 0), (1, 0, 0))


def joints(nt, col):
    # weathered precast panels: dark joints every 1.45 m up (floor bands) and 3.86 m across, with grime from the noise
    N, Lk = nt.nodes, nt.links.new
    uv = N.new("ShaderNodeUVMap"); uv.uv_map = "TileUV"; su = N.new("ShaderNodeSeparateXYZ"); Lk(uv.outputs[0], su.inputs[0])
    out = col
    for ax, half in (("X", BW / 2), ("Y", 1.45)):
        fr = N.new("ShaderNodeMath"); fr.operation = "PINGPONG"; fr.inputs[1].default_value = half; Lk(su.outputs[ax], fr.inputs[0])
        j = ramp(nt, fr.outputs[0], 0.03, 0.01)
        f = N.new("ShaderNodeMath"); f.operation = "MULTIPLY_ADD"; f.inputs[1].default_value = -0.25; f.inputs[2].default_value = 1.0; Lk(j, f.inputs[0])
        sc = N.new("ShaderNodeVectorMath"); sc.operation = "SCALE"; Lk(out, sc.inputs[0]); Lk(f.outputs[0], sc.inputs["Scale"]); out = sc.outputs[0]
    return mix(nt, ramp(nt, noise(nt, 0.35, 4.0, 0.6), 0.55, 0.8), out, (0.7, 0.68, 0.65), "MULTIPLY")


mat("wall", (0.89, 0.88, 0.85), "plaster_grey_04", 2.0, 0.3, extra=joints)
mat("brick", (0.6, 0.43, 0.33), "red_brick_03", 1.2, 0.7)
mat("spandrel", (0.36, 0.3, 0.27))
mat("plinth", (0.42, 0.42, 0.41), "concrete_wall_006", 1.5, 0.5)
mat("roof", (0.36, 0.36, 0.37), "bitumen", 2.0, 0.5)
mat("coping", (0.7, 0.71, 0.71))
mat("wframe", (0.93, 0.93, 0.92))
mat("glass", (0.25, 0.3, 0.35))
mat("glassg", (0.25, 0.3, 0.35))   # the same glass, lit at night
mat("cframe", (0.16, 0.17, 0.19))  # curtain wall frames
mat("cglass", (0.27, 0.34, 0.41))  # curtain wall glass, darker blue-grey
mat("cglassg", (0.3, 0.36, 0.42))   # its shop row, lit at night
mat("door", (0.22, 0.27, 0.32))
mat("board", (0.88, 0.88, 0.87))
mat("stone", (0.58, 0.57, 0.55), "concrete_wall_008", 1.0, 0.6)
mat("field", (0.52, 0.49, 0.45), "concrete_wall_008", 0.6, 0.9)
mat("paving", (0.56, 0.55, 0.53), "rough_concrete", 1.5, 0.5)
mat("rail", (0.72, 0.73, 0.74))
mat("mast", (0.62, 0.63, 0.64))

# ---------------- main block ----------------
box(WORLD, 0, L, 0, D, ZB, ZR, "wall")
box(SWF, -0.01, D + 0.01, 0.0, 0.06, ZB, ZR, "brick", "brickSW")          # brick south-west gable (2015 panorama)
for F, a, b in ((FRONT, -0.01, GX0), (BACK, -0.01, L + 0.01), (NEF, -0.01, D + 0.01)):
    box(F, a, b, -0.02, 0.04, ZB, 0.95, "plinth")
quad([(0.2, 0.2, ZR + 0.01), (L - 0.2, 0.2, ZR + 0.01), (L - 0.2, D - 0.2, ZR + 0.01), (0.2, D - 0.2, ZR + 0.01)], "roof", "roofq")
parapet([(0, 0), (L, 0), (L, D), (0, D)], ZR, 0.32, 0.4, "coping")

# window bays: one wide white window and a dark brown panel per bay (photos of the front; the back repeats it: guess)
LIT = {(2, 1), (3, 1), (7, 2), (8, 3), (11, 2), (1, 3), (10, 1)}


def bays(F, floors, skip=lambda k, r: False, lit=()):
    for k in range(13):
        xs = k * BW
        for r in floors:
            if skip(k, r): continue
            z = FL[r]
            window(F, xs + 0.3, xs + 2.6, z + 0.85, z + 2.4, glass="glassg" if (k, r) in lit else "glass", sill="coping")
            box(F, xs + 2.8, xs + 3.65, 0.0, 0.03, z + 0.62, z + 2.62, "spandrel")


bays(FRONT, (0, 1, 2, 3), skip=lambda k, r: r == 0 and k * BW + 2.6 > GX0 - 0.2, lit=LIT)
bays(BACK, (0, 1, 2, 3), lit={(4, 1), (9, 2), (6, 0)})

# ---------------- glass curtain wall, two storeys, on the south-west part of the front ----------------
box(FRONT, GX0, GX1, 0.0, GP, GZ(30, -1) - 0.4, GZ0, "plinth", "cplinth")
box(FRONT, GX0, GX1, 0.0, GP - 0.04, GZ0, GZ1, "cframe", "cbody")
for z0, z1, m in ((GZ0 + 0.05, 4.35, "cglassg"), (4.75, GZ1 - 0.05, "cglass")):
    face(CW, GX0 + 0.05, GX1 - 0.05, z0, z1, -0.035, m, "q_" + m)
n = round((GX1 - GX0) / 1.5)
for i in range(n + 1):                                                        # mullions
    x = GX0 + i * (GX1 - GX0) / n
    box(CW, x - 0.05, x + 0.05, -0.03, 0.06, GZ0, GZ1, "cframe", "mull")
for z0, z1 in ((GZ0, GZ0 + 0.08), (3.3, 3.37), (4.35, 4.75), (6.2, 6.27)):    # transoms, floor band
    box(CW, GX0, GX1, -0.03, 0.06, z0, z1, "cframe", "trans")
box(FRONT, GX0 - 0.05, GX1 + 0.05, -0.05, GP + 0.08, GZ1, GZ1 + 0.35, "cframe", "ccap")
# plain boards on the floor band (the real ones carry tenant names: left plain)
for x0, x1 in ((24.2, 27.4), (29.0, 33.0), (38.5, 42.0)):
    box(CW, x0, x1, 0.06, 0.1, 4.4, 4.7, "board")
# entrance doors at the north-east end of the glass
DX0, DX1 = 20.9, 23.3
box(CW, DX0, DX1, -0.01, 0.07, 1.5, 3.85, "cframe", "dframe")
box(CW, DX0 + 0.1, DX1 - 0.1, 0.07, 0.09, 1.55, 3.75, "glassg", "dglass")
box(CW, (DX0 + DX1) / 2 - 0.04, (DX0 + DX1) / 2 + 0.04, 0.09, 0.11, 1.55, 3.75, "cframe", "dframe")

# ---------------- landing, steps, ramp, railings (2022 photo, 2025 frames) ----------------
LX0, LX1, LY = 19.6, 24.6, -2.2       # landing in front of the doors, from the glass (Y -GP) out to LY
ZL = 1.5
box(WORLD, LX0, LX1, LY, -GP + 0.01, GZ(22, -2) - 0.4, ZL, "stone")
SX0, SX1, NST, TR = 20.6, 23.6, 9, 0.3
gs = GZ(22, LY - NST * TR)
for k in range(NST):
    zt = ZL - (k + 1) * (ZL - gs) / (NST + 1)
    box(WORLD, SX0, SX1, LY - (k + 1) * TR + 0.002, LY - k * TR, gs - 0.3, zt, "stone", "steps")
for x in (SX0 - 0.3, SX1):                                                    # cheek walls
    box(WORLD, x, x + 0.3, LY - NST * TR, LY + 0.001, GZ(x, -4) - 0.3, ZL + 0.15, "stone", "cheeks")
RX0, RY0, RY1 = 6.5, -1.95, -0.02   # ramp: from the landing's north-east side down to X RX0, along the front
NR = 10
for k in range(NR):
    xa, xb = LX0 - (k + 1) * (LX0 - RX0) / NR, LX0 - k * (LX0 - RX0) / NR
    za = ZL - (ZL - GZ(RX0, -1.3)) * (k + 0.5) / NR
    box(WORLD, xa, xb - 0.002, RY0, RY1, GZ(xb, -1.3) - 0.4, za, "stone", "ramp")
RAILS = []
def rail(a, b, za, zb):
    beam((a[0], a[1], za + 1.0), (b[0], b[1], zb + 1.0), 0.05, 0.05, "rail")
    n = max(1, int(math.hypot(b[0] - a[0], b[1] - a[1]) / 1.4))
    for i in range(n + 1):
        t = i / n; x, y, z = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, za + (zb - za) * t
        box(WORLD, x - 0.025, x + 0.025, y - 0.025, y + 0.025, z, z + 1.0, "rail")
    RAILS.append((a, b))
rail((RX0, RY0 - 0.03), (LX0, RY0 - 0.03), GZ(RX0, -1.3), ZL)                 # outer ramp rail
rail((RX0, -0.12), (GX0 - 0.1, -0.12), GZ(RX0, -1.3), ZL - 0.05)  # wall-side handrail
rail((LX0, LY + 0.05), (SX0 - 0.3, LY + 0.05), ZL, ZL)                       # landing front, north-east of the steps
rail((SX1 + 0.3, LY + 0.05), (LX1, LY + 0.05), ZL, ZL)
rail((LX1 - 0.05, LY), (LX1 - 0.05, -GP - 0.05), ZL, ZL)
for x in (SX0 - 0.15, SX1 + 0.15):                                           # handrails down the steps
    rail((x, LY), (x, LY - NST * TR), ZL + 0.15, gs)
print("pastas rails", RAILS)

# low fieldstone wall along the pavement, gaps for the ramp foot and the steps
WY = -3.4
for x0, x1 in ((-0.3, 3.5), (6.5, SX0 - 0.3), (SX1 + 0.3, L + 0.3)):
    n = max(1, round((x1 - x0) / 3))
    for i in range(n):
        a, b = x0 + i * (x1 - x0) / n, x0 + (i + 1) * (x1 - x0) / n
        box(WORLD, a, b - 0.002, WY - 0.35, WY, GZ((a + b) / 2, WY) - 0.3, max(GZ(a, WY), GZ(b, WY)) + 0.45, "field", "fwall")
print("pastas wall", WY)

# ---------------- north-east end: glazed stair tower and a low glazed porch (2015 panorama, 2022 photo; sizes guessed) ----------------
TW = (-3.2, 0.0, 1.0, 4.4)            # x0, x1, y0, y1
box(WORLD, TW[0], TW[1] + 0.02, TW[2], TW[3], GZ(-1.6, 2.7) - 0.3, 13.0, "mast", "tbody")
for F, a, b in ((Frame((0, TW[2], 0), (1, 0, 0), (0, -1, 0)), TW[0] + 0.1, TW[1] - 0.1),
                (Frame((TW[0], 0, 0), (0, 1, 0), (-1, 0, 0)), TW[2] + 0.1, TW[3] - 0.1),
                (Frame((0, TW[3], 0), (1, 0, 0), (0, 1, 0)), TW[0] + 0.1, TW[1] - 0.1)):
    for z0 in FL:
        face(F, a, b, z0 - 1.2, z0 + 1.75, 0.012, "cglass", "q_tglass")
PW = (-6.0, -3.2, 0.6, 4.8)
pz = GZ(-4.6, 2.7) + 0.15
box(WORLD, PW[0], PW[1], PW[2], PW[3], pz - 0.5, pz + 3.2, "cframe", "pbody")
pf = Frame((0, PW[2], 0), (1, 0, 0), (0, -1, 0))
face(pf, PW[0] + 0.1, PW[1] - 0.1, pz + 0.1, pz + 2.9, 0.012, "glassg", "q_pglass")
face(Frame((PW[0], 0, 0), (0, 1, 0), (-1, 0, 0)), PW[2] + 0.1, PW[3] - 0.1, pz + 0.1, pz + 2.9, 0.012, "glassg", "q_pglass")
box(pf, -5.2, -4.0, 0.0, 0.03, pz, pz + 2.3, "door", "pdoor")
box(WORLD, PW[0] - 0.2, PW[1], PW[2] - 0.2, PW[3] + 0.2, pz + 3.2, pz + 3.45, "coping", "pcap")
box(WORLD, -6.0, -3.2, PW[2] - 1.0, PW[2], GZ(-4.6, 0) - 0.3, pz, "paving", "pstep")

# ---------------- roof: mobile mast near the south-west end, plant boxes (positions guessed) ----------------
mx, my = 44.0, 7.0
box(WORLD, mx - 0.6, mx + 0.6, my - 0.6, my + 0.6, ZR, ZR + 0.5, "coping", "mastbase")
box(WORLD, mx - 0.12, mx + 0.12, my - 0.12, my + 0.12, ZR + 0.5, ZR + 6.8, "mast")
for k in range(3):
    a = k * 2 * math.pi / 3; cx, cy = mx + 0.35 * math.cos(a), my + 0.35 * math.sin(a)
    beam((cx, cy, ZR + 5.0), (cx, cy, ZR + 6.4), 0.3, 0.1, "mast", up=(math.cos(a), math.sin(a), 0))
box(WORLD, 46.0, 47.6, 4.5, 6.0, ZR, ZR + 1.1, "mast", "cab")
for x, y in ((4.0, 4.0), (8.0, 8.5), (25.0, 6.0)):
    box(WORLD, x - 0.6, x + 0.6, y - 0.6, y + 0.6, ZR, ZR + 0.8, "coping", "vent")

# ---------------- objects, atlas, export ----------------
objs = [make("h_" + m, A, m, coll) for m, A in ACC.items()]
QUADS = {"roofq"}
objs += [make(n, A, m, coll, closed=n not in QUADS and not n.startswith("q_")) for n, (A, m) in OBJ_ACC.items()]
DENSE = {"roofq": 0.12, "h_wall": 0.4, "brickSW": 0.5, "h_wframe": 1.0, "q_glass": 0.8, "q_glassg": 1.0, "h_spandrel": 0.8,
         "h_coping": 0.6, "h_rail": 1.5, "h_stone": 0.6, "q_cglass": 0.3, "q_cglassg": 0.3, "mull": 0.8, "trans": 0.8, "h_board": 2,
         "fwall": 0.6, "q_tglass": 0.5, "h_mast": 1.2}
GLOW = {"h_glassg": "atlas_glow", "q_glassg": "atlas_glow", "q_cglassg": "atlas_glow", "dglass": "atlas_glow", "q_pglass": "atlas_glow"}
S = 90
bake_export(objs, OUT, "pastas_raw.glb", DENSE, [(x, y, GZ(x, y) - 0.03) for x, y in ((-S, -S), (S, -S), (S, S), (-S, S))],
            GLOW, ao_dist=3.0, tag="pastas", margin=0.007)
print("pastas done", OUT)
