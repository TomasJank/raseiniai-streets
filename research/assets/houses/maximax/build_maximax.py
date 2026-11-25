# Maxima X supermarket (OSM "Maxima X", game building c3293), from Mapillary street frames (refs/landmarks/maximax/) and the
# orthophoto. Plain lettering only: "MAXIMA X" in white on the blue band, no logo artwork.
# usage: blender -b --python build_maximax.py -- OUT_DIR      (writes OUT_DIR/maximax_raw.glb; make.sh packs it)
# Frame (metres): origin the north corner, X along the NW face (the front, on the main road) to the west corner (X = FW),
# Y back into the store (towards the SE), Z up from the store's mid-slope ground (spec.y0). Outside the front is -Y.
import bpy, math, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from blendkit import *

OUT = os.path.abspath(sys.argv[sys.argv.index("--") + 1]); os.makedirs(OUT, exist_ok=True)
FW, FD = 21.23, 16.0          # main rectangle; the footprint's SE strip is Y 16..AY for X AX0..AX1
AX0, AX1, AY = -0.1, 15.0, 17.55
GZ = lambda x, y: -0.26 + 0.0147 * x + 0.009 * y   # the game's ground (GY - y0), measured round the store (tools/q.mjs)
ZB = -0.7
ZP, ZT, ZR = 7.2, 8.2, 6.7    # front/NE parapet, SW cladding and the corner panel, roof
ZK = 6.8                      # sand-lime brick wall top (SE)
ZA = 3.6                      # annex
B0, B1 = 2.4, 3.45            # fascia band
XC = FW - 3.4                 # the raised smooth corner panel X XC..FW
XE = 14.4                     # dark entrance zone X XE..FW under the band
TK = 0.25                     # wall/screen thickness for the parapets
FRONT = Frame((0, 0, 0), (1, 0, 0), (0, -1, 0))
coll = bpy.context.scene.collection


def wall(a, b, z0, z1, m, obj):
    """vertical face from a to b (plan points), facing to the right of a->b"""
    quad([(a[0], a[1], z0), (b[0], b[1], z0), (b[0], b[1], z1), (a[0], a[1], z1)], m, obj)


R2 = math.pi / 2
mat("clad", (0.74, 0.76, 0.77), "corrugated_iron_02", 8.0, 1.0, rot=R2)     # horizontal ribs
mat("clad_in", (0.62, 0.63, 0.64))
mat("panel", (0.66, 0.68, 0.7))
mat("dpanel", (0.3, 0.31, 0.33), "box_profile_metal_sheet", 1.2, 0.3)
mat("blue", (0.1, 0.18, 0.5))
mat("soffit", (0.2, 0.22, 0.3))
mat("white", (0.93, 0.93, 0.92))
mat("glass", (0.2, 0.25, 0.28))
mat("alu", (0.62, 0.64, 0.66))
mat("dark", (0.12, 0.12, 0.13))
mat("roofm", (0.42, 0.42, 0.42), "bitumen", 3.0, 0.7)    # orthophoto roof colour
mat("coping", (0.7, 0.71, 0.72))
mat("plant", (0.78, 0.79, 0.8), "box_profile_metal_sheet", 1.0, 0.4)
mat("brick", (0.74, 0.67, 0.55), "whitewashed_brick", 2.0, 0.8)       # sand-lime brick
mat("brick2", (0.8, 0.75, 0.64), "whitewashed_brick", 2.0, 0.6)     # the bricked-up patch, lighter
mat("brick3", (0.56, 0.5, 0.42), "whitewashed_brick", 2.0, 0.8)      # weathered upper course of the taller part
mat("annexw", (0.88, 0.89, 0.88), "corrugated_iron_02", 5.0, 0.6)
mat("fence", (0.62, 0.64, 0.65), "corrugated_iron_02", 6.0, 1.0, rot=R2)
mat("orange", (0.9, 0.42, 0.14))
mat("lgrey", (0.68, 0.7, 0.71))
mat("yellow", (0.92, 0.75, 0.1))
mat("unit", (0.86, 0.87, 0.87))

# ---------------- the hall ----------------
# outer faces: front (Y = 0), SW (X = FW), NE (X = 0), the brick SE wall (Y = 16) above the annex
wall((0, 0), (XE, 0), ZB, ZP, "clad", "clad")
wall((XE, 0), (XC, 0), B1, ZP, "clad", "clad")
wall((FW, 0), (FW, FD), ZB, ZT, "clad", "clad")
wall((0, FD), (0, 0), ZB, ZP, "clad", "clad")
wall((FW, FD), (0, FD), ZA - 0.1, ZK, "brick", "brickw")
box(FRONT, XC, FW, 0, 0.05, B1, ZT, "panel")                  # smooth raised panel on the front's west end
box(FRONT, XE, FW, 0, 0.06, ZB, B0, "dpanel")                 # dark entrance zone under the band
# parapet inner faces and tops, the step where the corner panel rises
wall((XC, TK), (0, TK), ZR, ZP, "clad_in", "inner")
wall((TK, TK), (TK, FD), ZR, ZP, "clad_in", "inner")
wall((FW - TK, FD), (FW - TK, 0.0), ZR, ZT, "clad_in", "inner")
wall((FW - TK, TK), (XC, TK), ZP, ZT, "clad_in", "inner")
wall((XC, TK), (XC, -0.05), ZP, ZT, "clad_in", "inner")
wall((FW, FD), (FW - TK, FD), ZK, ZT, "clad_in", "inner")
wall((TK, FD), (0, FD), ZK, ZP, "clad_in", "inner")
quad([(0, 0, ZR), (FW, 0, ZR), (FW, FD, ZR), (0, FD, ZR)], "roofm", "roof")
for a, b, z in (((0, TK / 2), (XC, TK / 2), ZP), ((TK / 2, 0), (TK / 2, FD), ZP), ((XC, TK / 2), (FW, TK / 2), ZT),
                ((FW - TK / 2, 0), (FW - TK / 2, FD), ZT), ((0, FD), (FW, FD), ZK)):
    beam((a[0], a[1], z + 0.05), (b[0], b[1], z + 0.05), 0.1, TK + 0.08, "coping")
for x, y in ((FW, 7.6), (FW, FD)):                              # white trim strips on the SW cladding (mid-way and the south corner)
    box(WORLD, x - 0.01, x + 0.06, y - 0.12, y + 0.12 - (0.12 if y == FD else 0), ZB, ZT, "white")
for x, y, w, d, h in ((10.5, 7.5, 1.6, 1.2, 1.0), (12.5, 9.5, 1.2, 1.2, 0.8), (9.0, 10.5, 2.0, 1.4, 1.2), (13.0, 6.0, 0.9, 0.9, 0.7)):
    box(WORLD, x - w / 2, x + w / 2, y - d / 2, y + d / 2, ZR, ZR + h, "plant")
# taller sand-lime brick part at the east end of the SE side (guess: extent and depth), small window, outdoor unit
box(WORLD, 3.0, 7.5, 12.0, FD, ZK - 0.3, 8.0, "brick")
box(WORLD, 2.95, 7.55, 11.95, FD + 0.05, 8.0, 8.6, "brick3")
box(WORLD, 3.4, 4.1, FD + 0.04, FD + 0.06, 6.9, 7.7, "dark")
box(WORLD, 5.2, 6.4, FD + 0.05, FD + 0.6, 7.0, 7.8, "unit")
box(WORLD, 7.6, 13.6, FD + 0.03, FD + 0.05, 4.4, 6.2, "brick2")                # bricked-up opening

# ---------------- the front ----------------
# blue fascia band, projecting, the whole length; its soffit
box(FRONT, 0, FW, 0, 0.45, B0, B1, "blue")
box(FRONT, 0.05, FW - 0.05, 0.05, 0.42, B0 - 0.02, B0, "soffit")
g = GZ(18, 0)
box(FRONT, 14.9, 17.5, 0.06, 0.1, g + 0.55, g + 2.3, "glass")                   # window
box(FRONT, 17.8, 19.4, 0.06, 0.1, g, g + 2.25, "glass")                         # entrance doors
for x0, x1, z0, z1 in ((14.82, 14.92, g + 0.5, g + 2.36), (17.48, 17.56, g + 0.5, g + 2.36), (14.82, 17.56, g + 0.5, g + 0.58),
                       (14.82, 17.56, g + 2.28, g + 2.36), (17.72, 17.82, g, g + 2.33), (19.38, 19.48, g, g + 2.33),
                       (17.72, 19.48, g + 2.25, g + 2.33), (18.58, 18.64, g, g + 2.25)):
    box(FRONT, x0, x1, 0.06, 0.16, z0, z1, "alu")
box(FRONT, 18.3, 18.55, 0.1, 0.13, g + 0.95, g + 1.0, "alu"); box(FRONT, 18.67, 18.92, 0.1, 0.13, g + 0.95, g + 1.0, "alu")
box(FRONT, 16.85, 17.3, 0.1, 0.11, g + 1.35, g + 1.8, "white")
text("8-22", (17.075, -0.115, g + 1.52), 0.15, 0.004, "dark", "hours")
box(FRONT, 20.25, 20.75, 0.06, 0.09, g + 1.95, g + 2.12, "white")              # address plate
# the name "MAXIMA X" in plain white capitals, one colour, right-aligned near the west end of the band (no logo artwork)
CAP, ZN, DN = 0.62, (B0 + B1) / 2 - 0.31, 0.47
t = text("MAXIMA X", (0, -DN, ZN), 1.0, 0.04, "white", "name", align="LEFT", bold=0.03)
xs = [v.co.x for v in t.data.vertices]; zs = [v.co.z for v in t.data.vertices]; k = CAP / (max(zs) - min(zs))
x0 = 20.8 - (max(xs) - min(xs)) * k
for v in t.data.vertices: v.co = FRONT.P(x0 + (v.co.x - min(xs)) * k, -v.co.y, ZN + (v.co.z - min(zs)) * k)
print("maximax name", round(x0, 2), 20.8)
# parcel lockers against the lower front wall (plain colours, no marks), the orange one with a small roof
g = GZ(11, 0)
box(FRONT, 9.2, 11.8, 0, 0.7, g - 0.1, g + 2.0, "orange")
box(FRONT, 9.1, 11.9, 0, 0.85, g + 2.0, g + 2.1, "lgrey")
box(FRONT, 11.9, 14.0, 0, 0.6, g - 0.1, g + 1.9, "lgrey")
for k in range(4):
    box(FRONT, 9.35 + k * 0.62, 9.85 + k * 0.62, 0.7, 0.72, g + 0.2, g + 1.85, "dark" if k == 1 else "orange")

# ---------------- the SE annex ----------------
# low white sheet annex along the SE side (the footprint strip, plus 0.9 m beyond the step where the photos show it at the south
# corner: a guess on its depth), grey ribbed fence panels in front of its lower part, louvres, outdoor units, bollards
box(WORLD, AX0, AX1, FD - 0.05, AY, ZB, ZA, "annexw")
box(WORLD, AX1 - 0.1, FW - 0.02, FD - 0.05, FD + 0.9, ZB, ZA - 0.2, "annexw")
quad([(AX0, FD, ZA + 0.01), (AX1, FD, ZA + 0.01), (AX1, AY, ZA + 0.01), (AX0, AY, ZA + 0.01)], "white", "annexr")
for x0, x1, y in ((0.5, 9.5, AY), (11.5, AX1, AY), (AX1 + 0.3, FW - 0.4, FD + 0.9)):
    box(WORLD, x0, x1, y, y + 0.05, GZ(x0, y) - 0.2, GZ(x0, y) + 2.1, "fence")
for x, y in ((3.0, AY), (13.0, AY), (17.0, FD + 0.9)):
    box(WORLD, x, x + 0.7, y, y + 0.03, 2.5, 2.95, "dark")
box(WORLD, 7.0, 8.0, AY, AY + 0.45, 2.6, 3.3, "unit")
for x in (9.7, 11.2):
    gy = GZ(x, AY + 0.6)
    for k in range(5):
        box(WORLD, x - 0.09, x + 0.09, AY + 0.51, AY + 0.69, gy - 0.1 + k * 0.24, gy + 0.14 + k * 0.24, "yellow" if k % 2 == 0 else "dark")
print("maximax doors", 18.6, 0)

# ---------------- objects, atlas, export ----------------
objs = [make("h_" + m, A, m, coll) for m, A in ACC.items()]
objs += [make(n, A, m, coll, closed=False) for n, (A, m) in OBJ_ACC.items()]
objs += [bpy.data.objects[n] for n in ("hours", "name")]
DENSE = {"roof": 0.12, "clad": 0.5, "brickw": 0.5, "inner": 0.3, "annexr": 0.3, "h_annexw": 0.5, "h_fence": 0.6, "h_blue": 1.2,
         "name": 4, "hours": 6, "h_white": 2, "h_dark": 2, "h_alu": 2, "h_glass": 1.2, "h_coping": 1,
         "h_panel": 0.8, "h_dpanel": 0.8, "h_orange": 1.2, "h_lgrey": 1.2, "h_yellow": 3, "h_unit": 1.5, "h_brick": 0.6,
         "h_brick2": 0.5, "h_brick3": 0.6, "h_plant": 0.4, "h_soffit": 0.4}
S = 60
bake_export(objs, OUT, "maximax_raw.glb", DENSE, [(x, y, GZ(x, y) - 0.03) for x, y in ((-S, -S), (S, -S), (S, S), (-S, S))],
            {"h_glass": "atlas_glow", "h_blue": "atlas_sign", "name": "atlas_sign"},
            ao_dist=3.0, tag="maximax", margin=0.007)
print("maximax done", OUT)
