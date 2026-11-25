# Raseinių rajono savivaldybė (OSM townhall, game building c2159), from the orthophoto, the LiDAR parts and street photos
# (Mapillary 1644165183274649, Commons "1. Raseiniai, savivaldybė.JPG" by Vilensija, both from the south corner; not kept).
# usage: blender -b --python build_savivaldybe.py -- OUT_DIR   (writes OUT_DIR/savivaldybe_raw.glb; make.sh packs it)
# Frame (metres): X along the long south-west front from its north-west corner (footprint corner 8) to its south corner
# (corner 7, X = 39.74); Y into the building (north-east); Z up from the building's mid-slope ground (spec.y0).
# Plan: main block X 0..39.74, Y 0..12.6, three storeys and a hipped red-brown roof with four wall gables on the front slope;
# entrance block X 39.74..48.47, Y 4.23..12.6, recessed 4.23 m behind the front, four storeys, flat roof, pyramid and flagpole;
# the recess in front of it is the entrance: flat canopy, raised landing, steps to the square, ramp; north-east wing
# X 15.6..26.3, Y 12.6..31.1, hipped roof (faces with no photo are plain, see the report).
import bpy, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from civickit import *

OUT = os.path.abspath(sys.argv[sys.argv.index("--") + 1]); os.makedirs(OUT, exist_ok=True)
FW, FD = 39.74, 12.6            # main block
TX, TY = 48.47, 4.23            # entrance block X FW..TX, Y TY..FD
US = list(range(-20, 56, 5)); NS = list(range(-20, 46, 5))
ROWS = [[-0.76, -0.76, -0.75, -0.74, -0.74, -0.73, -0.72, -0.71, -0.75, -0.80, -0.85, -0.89, -0.94, -0.99, -1.03, -1.08],
        [-0.56, -0.58, -0.58, -0.57, -0.56, -0.55, -0.55, -0.59, -0.64, -0.69, -0.74, -0.79, -0.83, -0.88, -0.93, -0.97],
        [-0.36, -0.39, -0.40, -0.40, -0.39, -0.39, -0.44, -0.49, -0.54, -0.59, -0.63, -0.68, -0.73, -0.77, -0.82, -0.86],
        [-0.16, -0.18, -0.21, -0.22, -0.23, -0.28, -0.33, -0.38, -0.43, -0.48, -0.53, -0.58, -0.62, -0.67, -0.71, -0.76],
        [0.05, 0.02, 0.00, -0.06, -0.13, -0.18, -0.23, -0.28, -0.33, -0.38, -0.42, -0.47, -0.52, -0.56, -0.61, -0.65],
        [0.25, 0.23, 0.17, 0.08, -0.01, -0.07, -0.12, -0.17, -0.22, -0.27, -0.32, -0.37, -0.41, -0.46, -0.50, -0.55],
        [0.47, 0.40, 0.31, 0.23, 0.13, 0.04, -0.02, -0.07, -0.12, -0.17, -0.21, -0.26, -0.31, -0.35, -0.40, -0.44],
        [0.63, 0.55, 0.46, 0.37, 0.28, 0.19, 0.09, 0.03, -0.02, -0.06, -0.11, -0.16, -0.20, -0.25, -0.29, -0.34],
        [0.78, 0.70, 0.61, 0.53, 0.43, 0.34, 0.24, 0.14, 0.09, 0.04, -0.01, -0.05, -0.10, -0.15, -0.19, -0.24],
        [0.94, 0.86, 0.77, 0.68, 0.59, 0.49, 0.39, 0.28, 0.19, 0.14, 0.09, 0.05, 0.00, -0.04, -0.09, -0.13],
        [1.10, 1.02, 0.93, 0.84, 0.75, 0.65, 0.55, 0.44, 0.33, 0.24, 0.20, 0.15, 0.10, 0.06, 0.01, -0.03],
        [1.26, 1.18, 1.09, 1.00, 0.91, 0.81, 0.71, 0.60, 0.49, 0.38, 0.30, 0.25, 0.20, 0.16, 0.11, 0.07],
        [1.43, 1.35, 1.26, 1.17, 1.07, 0.98, 0.87, 0.77, 0.66, 0.54, 0.43, 0.35, 0.30, 0.26, 0.22, 0.19],
        [1.60, 1.52, 1.43, 1.34, 1.24, 1.14, 1.04, 0.94, 0.83, 0.71, 0.59, 0.47, 0.40, 0.36, 0.33, 0.30]]
GZ = grid_ground(US, NS, ROWS, lambda x: FW - x)   # the ground was sampled with u = FW - X
ZB = -1.3                       # walls start below the lowest corner
ZE = 10.4                       # main eave; hipped roof to ZR
ZR = 14.2
ZT = 12.8                       # entrance block parapet top; pyramid to ZP
ZP = 16.6
ZL = 0.75                       # entrance landing (six steps up from the square)
ZC = 3.75                       # canopy underside
coll = bpy.context.scene.collection
FRONT = Frame((0, 0, 0), (1, 0, 0), (0, -1, 0))                 # south-west face, out = -Y
BACK = Frame((0, FD, 0), (1, 0, 0), (0, 1, 0))
NWF = Frame((0, 0, 0), (0, 1, 0), (-1, 0, 0))
TSW = Frame((0, TY, 0), (1, 0, 0), (0, -1, 0))                  # entrance block, south-west face (behind the canopy)
TSE = Frame((TX, 0, 0), (0, 1, 0), (1, 0, 0))                   # entrance block, south-east face
MSE = Frame((FW, 0, 0), (0, 1, 0), (1, 0, 0))                   # main block's short south-east end (Y 0..TY)

# ---------------- materials (colours as seen, sRGB) ----------------
def siding(nt, col):
    # horizontal fibre-cement siding: a faint dark joint every 0.3 m on the face's vertical texture coordinate
    N, Lk = nt.nodes, nt.links.new
    uv = N.new("ShaderNodeUVMap"); uv.uv_map = "TileUV"; su = N.new("ShaderNodeSeparateXYZ"); Lk(uv.outputs[0], su.inputs[0])
    fr = N.new("ShaderNodeMath"); fr.operation = "PINGPONG"; fr.inputs[1].default_value = 0.15; Lk(su.outputs["Y"], fr.inputs[0])
    j = ramp(nt, fr.outputs[0], 0.012, 0.004)
    f = N.new("ShaderNodeMath"); f.operation = "MULTIPLY_ADD"; f.inputs[1].default_value = -0.22; f.inputs[2].default_value = 1.0; Lk(j, f.inputs[0])
    sc = N.new("ShaderNodeVectorMath"); sc.operation = "SCALE"; Lk(col, sc.inputs[0]); Lk(f.outputs[0], sc.inputs["Scale"])
    return sc.outputs[0]


def panels(nt, col):
    # large grey panels: dark joints every 1.5 m across and 1.2 m up
    N, Lk = nt.nodes, nt.links.new
    uv = N.new("ShaderNodeUVMap"); uv.uv_map = "TileUV"; su = N.new("ShaderNodeSeparateXYZ"); Lk(uv.outputs[0], su.inputs[0])
    out = col
    for ax, half in (("X", 0.75), ("Y", 0.6)):
        fr = N.new("ShaderNodeMath"); fr.operation = "PINGPONG"; fr.inputs[1].default_value = half; Lk(su.outputs[ax], fr.inputs[0])
        j = ramp(nt, fr.outputs[0], 0.025, 0.008)
        f = N.new("ShaderNodeMath"); f.operation = "MULTIPLY_ADD"; f.inputs[1].default_value = -0.35; f.inputs[2].default_value = 1.0; Lk(j, f.inputs[0])
        sc = N.new("ShaderNodeVectorMath"); sc.operation = "SCALE"; Lk(out, sc.inputs[0]); Lk(f.outputs[0], sc.inputs["Scale"]); out = sc.outputs[0]
    return out


mat("wall", (0.71, 0.71, 0.71), "plaster_grey_04", 2.0, 0.25, extra=siding)
mat("twall", (0.75, 0.75, 0.75), "plaster_grey_04", 2.0, 0.2, extra=panels)
mat("groove", (0.5, 0.5, 0.52))
mat("plinth", (0.17, 0.17, 0.18), "concrete_wall_006", 1.5, 0.5)
mat("roof", (0.6, 0.27, 0.18), "box_profile_metal_sheet", 0.6, 0.5, rot=math.pi / 2)
mat("trim", (0.58, 0.24, 0.16))
mat("wframe", (0.93, 0.93, 0.92))
mat("glass", (0.24, 0.3, 0.35))
mat("glassg", (0.24, 0.3, 0.35))   # the same glass, lit at night
mat("door", (0.2, 0.25, 0.3))
mat("canopy", (0.33, 0.34, 0.35))
mat("soffit", (0.55, 0.56, 0.57))
mat("stone", (0.62, 0.61, 0.59), "concrete_wall_008", 1.0, 0.7)
mat("paving", (0.56, 0.55, 0.53), "rough_concrete", 1.5, 0.5)
mat("rail", (0.72, 0.73, 0.74))
mat("pole", (0.9, 0.9, 0.9))
mat("pipe", (0.55, 0.23, 0.16))
mat("board", (0.3, 0.32, 0.34))
mat("boardf", (0.85, 0.86, 0.86))
mat("flag_y", (0.99, 0.73, 0.0)); mat("flag_g", (0.0, 0.42, 0.27)); mat("flag_r", (0.76, 0.15, 0.2))
mat("flag_b", (0.0, 0.2, 0.58)); mat("flag_w", (0.94, 0.94, 0.94))

# ---------------- main block ----------------
box(WORLD, 0, FW, 0, FD, ZB, ZE, "wall")
box(WORLD, 0.1, 4.9, FD - 0.2, 13.7, ZB, ZE, "wall", "bump")       # the small step at the north-west end of the back
box(FRONT, -0.01, FW + 0.01, -0.02, 0.03, ZB, 0.45, "plinth", "plinthF")
box(BACK, -0.01, FW + 0.01, -0.02, 0.03, ZB, 0.9, "plinth", "plinthB")
box(NWF, -0.01, FD + 0.01, -0.02, 0.03, ZB, 0.9, "plinth", "plinthE")
# hipped roof: eave at ZE with 0.45 m overhang, ridge along X
o = 0.45; X0, X1, Y0, Y1 = -o, FW + o, -o, FD + o; H = (Y1 - Y0) / 2; s = (ZR - ZE) / H
r0, r1 = X0 + H, X1 - H; ym = (Y0 + Y1) / 2
quad([(X0, Y0, ZE), (X1, Y0, ZE), (r1, ym, ZR), (r0, ym, ZR)], "roof", "roofm")
quad([(X1, Y1, ZE), (X0, Y1, ZE), (r0, ym, ZR), (r1, ym, ZR)], "roof", "roofm")
quad([(X0, Y1, ZE), (X0, Y0, ZE), (r0, ym, ZR)], "roof", "roofm")
quad([(X1, Y0, ZE), (X1, Y1, ZE), (r1, ym, ZR)], "roof", "roofm")
quad([(X0, Y0, ZE - 0.02), (X0, Y1, ZE - 0.02), (X1, Y1, ZE - 0.02), (X1, Y0, ZE - 0.02)], "soffit", "eaves")
for a, b in (((X0, Y0), (X1, Y0)), ((X1, Y1), (X0, Y1)), ((X0, Y1), (X0, Y0)), ((X1, Y0), (X1, Y1))):
    beam((a[0], a[1], ZE - 0.1), (b[0], b[1], ZE - 0.1), 0.22, 0.14, "trim")
beam((r0, ym, ZR + 0.05), (r1, ym, ZR + 0.05), 0.12, 0.2, "trim")
# windows: three storeys, 13 bays of 2.95 m on the front; the back mirrors it (no photo of the back: guess)
ROW = [(0.95, 2.55), (4.25, 5.85), (7.55, 9.15)]
BAYS = [1.55 + k * 2.95 for k in range(13)]
LIT = {(2, 0), (5, 1), (6, 1), (9, 2), (11, 0), (3, 2)}      # windows lit at night (front)
for k, xc in enumerate(BAYS):
    for r, (z0, z1) in enumerate(ROW):
        window(FRONT, xc - 0.62, xc + 0.62, z0, z1, glass="glassg" if (k, r) in LIT else "glass")
        if not (15.0 < xc < 27.0 and r == 0):                     # the wing joins the back here
            window(BACK, xc - 0.62, xc + 0.62, z0, z1, glass="glassg" if (k, r) in {(4, 1), (8, 2)} else "glass")
for yc in (3.2, 9.4):
    for (z0, z1) in ROW:
        window(NWF, yc - 0.62, yc + 0.62, z0, z1)
for (z0, z1) in ROW[1:]:                                             # the main block's short end above the canopy
    window(MSE, 1.55, 2.65, z0, z1)
# red-brown downpipes
for x in (0.5, 10.0, 20.6, 31.2, FW - 0.4):
    box(FRONT, x - 0.06, x + 0.06, 0.04, 0.16, GZ(x, 0), ZE - 0.1, "pipe")
# four wall gables on the front slope: the facade rises into a small gable with one window, red-brown verges
GH = 2.75; GW = 1.8
for xc in (3.7, 12.7, 21.7, 30.7):
    prism(FRONT, [(xc - GW, ZE - 0.3), (xc + GW, ZE - 0.3), (xc, ZE + GH)], -5.2, 0.0, "wall")
    za, zl = ZE + GH + 0.18, ZE - 0.2
    for xl in (xc - GW - 0.3, xc + GW + 0.3):
        q = [(xl, -0.35, zl), (xl, 5.6, zl), (xc, 5.6, za), (xc, -0.35, za)]   # faces up and out (see the winding note)
        quad(q if xl > xc else [q[0], q[3], q[2], q[1]], "roof", "groofs")
        beam((xl, -0.4, zl), (xc, -0.4, za), 0.2, 0.1, "trim", up=(0, -1, 0))
    window(FRONT, xc - 0.38, xc + 0.38, ZE + 0.25, ZE + 1.35, mull=False)

# ---------------- entrance block ----------------
box(WORLD, FW - 0.3, TX, TY, FD, ZB, ZT - 0.06, "twall")
parapet([(FW - 0.3, TY), (TX, TY), (TX, FD), (FW - 0.3, FD)], ZT, 0.32, 0.36, "trim")
quad([(FW - 0.2, TY + 0.2, ZT - 0.05), (TX - 0.2, TY + 0.2, ZT - 0.05), (TX - 0.2, FD - 0.2, ZT - 0.05), (FW - 0.2, FD - 0.2, ZT - 0.05)], "roof", "troof")
cx, cy, hb = (FW + TX) / 2 + 0.2, (TY + FD) / 2, 2.7
for (a, b) in (((cx - hb, cy - hb), (cx + hb, cy - hb)), ((cx + hb, cy - hb), (cx + hb, cy + hb)), ((cx + hb, cy + hb), (cx - hb, cy + hb)), ((cx - hb, cy + hb), (cx - hb, cy - hb))):
    quad([(a[0], a[1], ZT - 0.05), (b[0], b[1], ZT - 0.05), (cx, cy, ZP)], "roof", "pyr")
box(WORLD, cx - 0.05, cx + 0.05, cy - 0.05, cy + 0.05, ZP - 0.2, ZP + 3.4, "pole")
for k, m in enumerate(("flag_y", "flag_g", "flag_r")):                  # the national flag on the pyramid
    box(WORLD, cx + 0.06, cx + 1.9, cy - 0.015, cy + 0.015, ZP + 3.3 - (k + 1) * 0.37, ZP + 3.3 - k * 0.37, m)
# vertical groove bands and tall narrow windows (south-east face), a window column on the south-west face above the canopy
for F, u0, u1 in ((TSE, 6.2, 7.0), (TSE, 7.5, 8.3)):
    window(F, u0, u1, ZC + 1.0, ZT - 0.9, mull=False, glass="glassg")
for F, u0 in ((TSE, 4.6), (TSW, FW + 4.2)):
    for k in range(6):
        box(F, u0 + k * 0.16, u0 + k * 0.16 + 0.05, 0.0, 0.02, ZC + 0.6, ZT - 0.4, "groove")
for z0, z1 in ((ZC + 1.0, ZC + 2.6), (ZC + 4.3, ZC + 5.9), (ZC + 7.0, ZT - 0.9)):
    window(TSW, FW + 1.2, FW + 2.6, z0, z1)
for k, yc in enumerate((5.6,)):
    for z0, z1 in ((0.95 + ZL, 2.55 + ZL),):
        window(TSE, yc - 0.6, yc + 0.6, z0, z1)
box(MSE, 0, TY, -0.02, 0.02, ZB, 0.9, "plinth", "plinthS")
# canopy over the recess, a little beyond the block's corner, no posts
CX0, CX1, CY0 = FW - 0.3, TX + 0.9, -0.7
box(WORLD, CX0, CX1, CY0, TY, ZC + 0.05, ZC + 0.65, "canopy")
quad([(CX0, CY0, ZC + 0.04), (CX0, TY, ZC + 0.04), (CX1, TY, ZC + 0.04), (CX1, CY0, ZC + 0.04)], "soffit", "csoff")
# landing, doors, steps, ramp, railings
box(WORLD, FW, TX, -0.2, TY, -0.8, ZL - 0.02, "stone")
box(WORLD, FW + 0.02, TX - 0.02, -0.2, TY, ZL - 0.01, ZL, "paving", "landing")
DX0, DX1 = 42.3, 45.9
box(TSW, DX0, DX1, 0.0, 0.05, ZL, ZL + 2.6, "wframe")
box(TSW, DX0 + 0.08, DX1 - 0.08, 0.05, 0.07, ZL + 0.02, ZL + 2.52, "glassg")
for x in (DX0 + 0.9, (DX0 + DX1) / 2, DX1 - 0.9):
    box(TSW, x - 0.04, x + 0.04, 0.07, 0.1, ZL, ZL + 2.52, "wframe")
box(TSW, DX0 + 0.08, DX1 - 0.08, 0.07, 0.1, ZL + 2.1, ZL + 2.16, "wframe")
for x in (40.3, 47.4):                                                       # plaques beside the doors (plain)
    box(TSW, x - 0.3, x + 0.3, 0.0, 0.03, ZL + 1.3, ZL + 1.75, "boardf")
SX0, SX1, NST = 41.6, 46.6, 6
for k in range(NST):
    zt = ZL - k * (ZL - GZ(44, -2)) / NST
    box(WORLD, SX0, SX1, -0.2 - (k + 1) * 0.33 + 0.002, -0.2 - k * 0.33, GZ(44, -2) - 0.3, zt, "stone", "steps")
for x in (SX0 - 0.35, SX1):
    box(WORLD, x, x + 0.35, -0.2 - NST * 0.33, -0.2, GZ(44, -2) - 0.3, ZL + 0.25, "stone")
# ramp along the canopy front to the south-east, on a stone wall, with a railing
RX1 = TX + 4.2
for k in range(8):
    xa, xb = SX1 + 0.35 + k * (RX1 - SX1 - 0.35) / 8, SX1 + 0.35 + (k + 1) * (RX1 - SX1 - 0.35) / 8
    za = ZL - (ZL - GZ(RX1, -1)) * (k + 1) / 8
    box(WORLD, xa + 0.002, xb, -1.6, -0.2, GZ(xa, -1) - 0.3, za, "stone", "ramp")
for y in (-1.65, -0.15):
    for x in [SX1 + 0.4 + k * 1.2 for k in range(int((RX1 - SX1) / 1.2) + 1)]:
        zr = ZL - (ZL - GZ(RX1, -1)) * min(max((x - SX1) / (RX1 - SX1), 0), 1)
        box(WORLD, x - 0.025, x + 0.025, y - 0.025, y + 0.025, zr, zr + 1.0, "rail")
    beam((SX1 + 0.35, y, ZL + 1.0), (RX1, y, GZ(RX1, -1) + 1.0), 0.05, 0.05, "rail")
beam((FW + 0.1, -0.15, ZL + 1.0), (SX0 - 0.35, -0.15, ZL + 1.0), 0.05, 0.05, "rail")
beam((TX - 0.05, -0.15, ZL + 1.0), (TX - 0.05, TY - 0.1, ZL + 1.0), 0.05, 0.05, "rail")
# paved apron in front of the steps and three flagpoles on the square side of the front, near the entrance
gq = lambda x, y: GZ(x, y) + 0.03
quad([(38.5, -4.6, gq(38.5, -4.6)), (RX1, -4.6, gq(RX1, -4.6)), (RX1, -1.6, gq(RX1, -1.6)), (38.5, -1.6, gq(38.5, -1.6))], "paving", "apron")
quad([(38.5, -1.6, gq(38.5, -1.6)), (SX0 - 0.35, -1.6, gq(SX0, -1.6)), (SX0 - 0.35, -0.2, gq(SX0, -0.2)), (38.5, -0.2, gq(38.5, -0.2))], "paving", "apron")
POLES = [(31.0, -3.4, ("flag_y", "flag_g", "flag_r")), (33.4, -3.4, ("flag_b",)), (35.8, -3.4, ("flag_g", "flag_w", "flag_g"))]
for x, y, fl in POLES:
    g = GZ(x, y)
    box(WORLD, x - 0.06, x + 0.06, y - 0.06, y + 0.06, g - 0.2, g + 9.0, "pole")
    box(WORLD, x - 0.18, x + 0.18, y - 0.18, y + 0.18, g - 0.2, g + 0.25, "stone")
    for k, m in enumerate(fl):
        hgt = 1.2 / len(fl)
        box(WORLD, x - 0.015, x + 0.015, y + 0.07, y + 1.9, g + 8.85 - (k + 1) * hgt, g + 8.85 - k * hgt, m)
print("savivaldybe poles", [(p[0], p[1]) for p in POLES])
# low plain sign board on two posts in front of the long front (no lettering, no arms)
g = GZ(26.5, -2.4)
box(WORLD, 25.6, 27.4, -2.45, -2.35, g + 0.5, g + 1.4, "board")
for x in (25.75, 27.25):
    box(WORLD, x - 0.04, x + 0.04, -2.44, -2.36, g - 0.1, g + 0.5, "board")

# ---------------- north-east wing (car-park side, no photo: plain, windows guessed) ----------------
WX0, WX1, WY1, WE, WR = 15.6, 26.3, 31.1, 7.9, 10.6
box(WORLD, WX0, WX1, FD - 0.2, WY1, ZB, WE, "wall")
for F in (Frame((WX0, 0, 0), (0, 1, 0), (-1, 0, 0)), Frame((WX1, 0, 0), (0, 1, 0), (1, 0, 0))):
    for yc in [FD + 2.0 + k * 3.0 for k in range(6)]:
        for z0, z1 in ((1.3, 2.9), (4.6, 6.2)):
            window(F, yc - 0.6, yc + 0.6, z0, z1)
WB = Frame((0, WY1, 0), (1, 0, 0), (0, 1, 0))
for xc in (17.8, 20.95, 24.1):
    for z0, z1 in ((1.3, 2.9), (4.6, 6.2)):
        window(WB, xc - 0.6, xc + 0.6, z0, z1)
o2 = 0.4; a0, a1, b0, b1 = WX0 - o2, WX1 + o2, FD, WY1 + o2; h2 = (a1 - a0) / 2; xm = (a0 + a1) / 2
quad([(a1, b0, WE), (a1, b1, WE), (xm, b1 - h2, WR), (xm, b0, WR)], "roof", "wroof")
quad([(a0, b1, WE), (a0, b0, WE), (xm, b0, WR), (xm, b1 - h2, WR)], "roof", "wroof")
quad([(a1, b1, WE), (a0, b1, WE), (xm, b1 - h2, WR)], "roof", "wroof")
quad([(a0, b0, WE - 0.02), (a0, b1, WE - 0.02), (a1, b1, WE - 0.02), (a1, b0, WE - 0.02)], "soffit", "weaves")
for a, b in (((a0, b0), (a0, b1)), ((a0, b1), (a1, b1)), ((a1, b1), (a1, b0))):
    beam((a[0], a[1], WE - 0.1), (b[0], b[1], WE - 0.1), 0.2, 0.12, "trim")

# ---------------- objects, atlas, export ----------------
objs = [make("h_" + m, A, m, coll) for m, A in ACC.items()]
QUADS = {"roofm", "eaves", "groofs", "pyr", "csoff", "wroof", "weaves", "apron", "troof"}
objs += [make(n, A, m, coll, closed=n not in QUADS and not n.startswith("q_")) for n, (A, m) in OBJ_ACC.items()]
DENSE = {"roofm": 0.12, "wroof": 0.15, "h_wall": 0.35, "h_twall": 0.5, "h_wframe": 1.0, "q_glass": 0.8, "q_glassg": 1.0, "h_glassg": 1.0,
         "h_trim": 0.6, "h_pole": 1.5, "h_rail": 1.5, "h_stone": 0.6, "apron": 0.3, "pyr": 0.4, "h_canopy": 0.6, "csoff": 0.4,
         **{"h_flag_" + c: 3 for c in "ygrbw"}, "h_board": 2, "h_boardf": 3, "h_groove": 1.5}
GLOW = {"h_glassg": "atlas_glow", "q_glassg": "atlas_glow"}
S = 90
bake_export(objs, OUT, "savivaldybe_raw.glb", DENSE, [(x, y, GZ(x, y) - 0.03) for x, y in ((-S, -S), (S, -S), (S, S), (-S, S))],
            GLOW, ao_dist=3.0, tag="savivaldybe", margin=0.007)
print("savivaldybe done", OUT)
