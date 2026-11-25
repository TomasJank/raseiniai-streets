# The IKI shop on Vilniaus g. (OSM "IKI Raseiniai", game building c2181), from Mapillary dashcam frames of 2026-08-07 taken in its
# car park (reference only, see research/reports/lmshops.md). No logo: the name is drawn in plain lettering; tenant signs are left
# out or drawn as plain panels.
# usage: blender -b --python build_iki.py -- OUT_DIR      (writes OUT_DIR/iki_raw.glb; make.sh packs it)
# Frame (metres): origin the east corner, X along the north-east (car park) face to the west end (26.81, 0), Y in (south-west),
# Z up from the game's ground at the origin. Outside the front is -Y. The footprint is the front block X 0..26.8 x Y 0..19.85 and a
# back wing X 12.25..26.95 to Y 31.1; the south-west wing beyond Y 31 is another building (c2222), not drawn here.
import bpy, math, os, sys
from mathutils import Vector
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lidl"))
from shopkit import *

OUT = os.path.abspath(sys.argv[sys.argv.index("--") + 1]); os.makedirs(OUT, exist_ok=True)
# the game's ground relative to the origin (it falls 0.3 m along the front and 0.9 m to the back): GY = a + b*x + c*y fits the
# sampled grid (rows Y -12..36 step 2, columns X -8..32 step 2, tools/q.mjs) to 1 cm
GZ = lambda x, y: -0.012 * x - 0.0285 * y

ZS = 3.0        # top of the grey siding (ground storey)
ZE = 5.4        # eave: top of the beige upper band
ZR = 9.1        # main ridge (LiDAR top 10.6 over the lowest ground, 8.5 median)
DM = 19.85      # depth of the front block
T = (ZR - ZE) / (DM / 2)          # roof slope (about 20 degrees)
XW0, XW1 = 12.25, 26.95           # the back wing
XC = (XW0 + XW1) / 2; ZC = ZE + T * (XW1 - XW0) / 2
YV = DM / 2 + (ZR - ZC) / T        # where the back wing's ridge meets the main roof
ZB = -1.6
FR = Frame((0, 0, 0), (1, 0, 0), (0, -1, 0))                 # the front, u = X, outside -Y
EF = Frame((0, 0, 0), (0, 1, 0), (-1, 0, 0))                 # the east end, u = Y, outside -X
coll = bpy.context.scene.collection

# ---------------- materials ----------------
mat("siding", (0.66, 0.68, 0.7), extra=stripes((0.67, 0.69, 0.71), (0.5, 0.52, 0.54), 0.2, False, 0.07))     # grey lap siding
mat("beige", (0.83, 0.79, 0.7), extra=stripes((0.84, 0.8, 0.71), (0.69, 0.65, 0.57), 0.17, True, 0.1))        # beige ribbed cladding
mat("roofm", (0.6, 0.32, 0.27), extra=stripes((0.6, 0.33, 0.28), (0.46, 0.23, 0.2), 0.12, True, 0.25))       # red-brown corrugated sheet
mat("ridge", (0.5, 0.26, 0.22))
mat("pipe", (0.48, 0.2, 0.17))
mat("brick", (0.52, 0.28, 0.22))
mat("white", (0.93, 0.93, 0.91))
mat("glass", (0.28, 0.32, 0.34))           # shop glass, lit inside
mat("poster", (0.42, 0.52, 0.3))           # the shop's own window posters (green and yellow, plain here)
mat("poster2", (0.84, 0.83, 0.78))
mat("dark", (0.14, 0.15, 0.16))
mat("uglass", (0.27, 0.31, 0.34))          # upper windows
mat("green", (0.12, 0.45, 0.2))
mat("yellow", (0.93, 0.78, 0.22))

# ---------------- walls ----------------
slab([(0, 0), (26.81, 0), (26.874, DM), (0.07, DM)], ZE, ZB, "siding", "front")
slab([(XW0, DM), (26.874, DM), (26.95, 31.1), (12.28, 31.07)], ZE, ZB, "siding", "wing")
GE = Frame((0, 0, 0), (0, 1, 0), (1, 0, 0))                # gable triangles in the Y-Z plane, d = X
prism(GE, [(0, ZE), (DM, ZE), (DM / 2, ZR)], 0.0, 0.3, "beige", "gables")          # east gable, beige like the upper band
prism(GE, [(0, ZE), (DM, ZE), (DM / 2, ZR)], 26.5, 26.84, "siding", "gables")      # west gable against the yellow house
GB = Frame((0, 31.1, 0), (1, 0, 0), (0, -1, 0))
prism(GB, [(XW0, ZE), (XW1, ZE), (XC, ZC)], 0.0, 0.3, "siding", "gables")          # the back wing's gable (no photo: plain)
# the beige upper band on the front and the east end
box(FR, -0.05, 26.81, 0.0, 0.05, ZS, ZE, "beige", "band")
box(EF, 0.0, DM, 0.0, 0.05, ZS, ZE, "beige", "band")
box(FR, -0.05, 26.81, 0.0, 0.08, ZS - 0.06, ZS + 0.04, "white", "band")            # trim between the two

# ---------------- roof ----------------
OV, OG = 0.45, 0.3
slab([(-OG, -OV), (26.81 + OG, -OV), (26.81 + OG, DM / 2), (-OG, DM / 2)], lambda x, y: ZE + T * y, lambda x, y: ZE + T * y - 0.12, "roofm", "roof")
slab([(-OG, DM / 2), (26.81 + OG, DM / 2), (26.81 + OG, DM + OV), (-OG, DM + OV)], lambda x, y: ZR - T * (y - DM / 2), lambda x, y: ZR - T * (y - DM / 2) - 0.12, "roofm", "roof")
slab([(XC, YV), (XC, 31.1 + OG), (XW0 - OV, 31.1 + OG), (XW0 - OV, YV + XC - XW0 + OV)], lambda x, y: ZC - T * (XC - x), lambda x, y: ZC - T * (XC - x) - 0.12, "roofm", "roof")
slab([(XC, YV), (XW1 + OV, YV + XW1 - XC + OV), (XW1 + OV, 31.1 + OG), (XC, 31.1 + OG)], lambda x, y: ZC - T * (x - XC), lambda x, y: ZC - T * (x - XC) - 0.12, "roofm", "roof")
beam((-OG, DM / 2, ZR + 0.02), (26.81 + OG, DM / 2, ZR + 0.02), 0.14, 0.32, "ridge")
beam((XC, YV, ZC + 0.02), (XC, 31.1 + OG, ZC + 0.02), 0.14, 0.32, "ridge")
# gutters and downpipes (front corners, as in the photos), the chimney near the east end
beam((-OG, -OV + 0.05, ZE - 0.22), (26.81 + OG, -OV + 0.05, ZE - 0.22), 0.13, 0.13, "pipe")
for x in (0.3, 26.45):
    beam((x, -OV + 0.05, ZE - 0.22), (x, -0.12, ZE - 0.6), 0.09, 0.09, "pipe")
    box(WORLD, x - 0.045, x + 0.045, -0.165, -0.075, GZ(x, 0) - 0.05, ZE - 0.6, "pipe")
box(WORLD, 1.3, 1.95, 6.6, 7.25, ZE + T * 6.6 - 0.3, ZR + 0.7, "brick")


# ---------------- the front ----------------
def win(F, u0, u1, z0, z1, m="uglass", split=None, fw=0.08):
    box(F, u0 - fw, u1 + fw, 0.0, 0.06, z0 - fw, z1 + fw, "white")
    box(F, u0, u1, 0.0, 0.08, z0, z1, m)
    for s in (split or ()):
        box(F, s - 0.04, s + 0.04, 0.0, 0.1, z0, z1, "white")


g0 = lambda x: GZ(x, 0)
# a two-pane shop window east of the door (one pane light, one dark: other shops' posters, not drawn)
win(FR, 2.3, 4.7, g0(3) + 0.45, 2.75, "poster2"); win(FR, 4.75, 7.1, g0(6) + 0.45, 2.75, "dark")
# the entrance: double glass door between two side lights, the opening-hours plate above
win(FR, 9.5, 11.2, g0(10) + 0.4, 2.45, "poster"); win(FR, 13.0, 14.7, g0(14) + 0.4, 2.45, "poster")
win(FR, 11.25, 12.95, g0(12) - 0.02, 2.45, "glass", split=(12.1,))
TXT = []
box(FR, 10.9, 13.35, 0.0, 0.1, 2.5, 3.05, "white")
word(FR, "IKI 8-21", 11.19, 2.775, 0.3, 0.12, "green", "hrs", TXT, gap=0.78)
# the name board: white, the name in plain green letters (the real board carries the chain's mark, not drawn)
box(FR, 16.2, 20.4, 0.05, 0.22, 1.5, 4.9, "white")
word(FR, "iki", 16.95, 3.2, 1.75, 0.24, "green", "nm", TXT, gap=0.52)
# a shop window with the shop's posters, four small poster frames, a plain yellow sign panel high up (its tenant name not drawn)
win(FR, 20.6, 23.0, g0(22) + 0.7, 2.6, "poster")
for i in range(4):
    u = 23.35 + i * 0.6; box(FR, u, u + 0.42, 0.0, 0.05, 1.2, 1.95, "poster2")
box(FR, 23.0, 25.5, 0.05, 0.18, 3.75, 4.75, "yellow")
# upper band windows (white frames; the wide ones sit in slanted trim)
for u0, u1 in ((2.3, 3.5), (11.6, 14.8), (20.5, 22.7), (25.75, 26.25)):
    win(FR, u0, u1, 3.5, 5.0, split=((u0 + u1) / 2,) if u1 - u0 > 2 else None)
beam(FR.P(11.0, 0.08, 3.25), FR.P(11.6, 0.08, 4.4), 0.12, 0.06, "white")
beam(FR.P(23.3, 0.08, 3.25), FR.P(22.7, 0.08, 4.4), 0.12, 0.06, "white")
# east end: a narrow window by the front corner and one in the gable (seen at an angle in two frames)
win(EF, 1.2, 2.0, GZ(0, 1.6) + 0.5, 2.5)
win(EF, 9.3, 10.6, 6.0, 7.1)

# ---------------- objects, atlas, export ----------------
objs = [make("h_" + m, A, m, coll) for m, A in ACC.items()]
objs += [make(n, A, m, coll) for n, (A, m) in OBJ_ACC.items()]
objs += TXT
DENSE = {"front": 0.6, "wing": 0.5, "gables": 0.6, "band": 0.7, "roof": 0.35, "h_white": 1.2, "h_glass": 1.0, "h_poster": 1.0,
         "h_poster2": 1.0, "h_dark": 1.0, "h_uglass": 1.0, "h_pipe": 0.8, "h_ridge": 0.5, "h_brick": 1.0, "h_yellow": 1.5,
         **{t.name: 3.0 for t in TXT}}
GLOW = {"h_glass": "atlas_glow", "h_poster": "atlas_glow", **{t.name: "atlas_glow" for t in TXT}}
S = 70
bake_export(objs, OUT, "iki_raw.glb", DENSE, [(x, y, GZ(x, y) - 0.03) for x, y in ((-S, -S), (S, -S), (S, S), (-S, S))],
            GLOW, ao_dist=3.0, tag="iki", margin=0.007)
print("iki done", OUT)
